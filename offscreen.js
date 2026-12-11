'use strict';

const TIMEOUT = 8000;
const cache = new Map();
const players = new Map();

async function synthesizeOpenAI(job, signal) {
  const url = new URL(job.endpoint);
  const loopback = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
  if ((url.protocol !== 'https:' && !(url.protocol === 'http:' && loopback)) || url.username || url.password) {
    throw new Error('Invalid speech endpoint');
  }
  const headers = { 'Content-Type': 'application/json' };
  if (job.apiKey) headers.Authorization = `Bearer ${job.apiKey}`;
  const response = await fetch(url, {
    method: 'POST', headers, signal, credentials: 'omit', redirect: 'error',
    body: JSON.stringify({ model: job.model, input: job.text, voice: job.voice, speed: job.rate })
  });
  if (!response.ok) throw new Error('Speech endpoint failed');
  const blob = await response.blob();
  if (!blob.size) throw new Error('Empty speech response');
  return blob;
}

function abortable(task, signal) {
  signal.throwIfAborted();
  let onAbort;
  const aborted = new Promise((_, reject) => {
    onAbort = () => reject(signal.reason);
    signal.addEventListener('abort', onAbort, { once: true });
  });
  return Promise.race([Promise.resolve().then(task), aborted])
    .finally(() => signal.removeEventListener('abort', onAbort));
}

async function synthesizeWithRetry(job, signal) {
  const synth = job.engine === 'edge' ? synthesizeEdge
    : job.engine === 'kokoro' ? synthesizeKokoro : synthesizeOpenAI;
  const duration = job.engine === 'edge' ? 10000 : job.engine === 'kokoro' ? 60000 : TIMEOUT;
  const attempt = () => {
    const deadline = AbortSignal.any([signal, AbortSignal.timeout(duration)]);
    return abortable(() => synth(job, deadline), deadline);
  };
  try {
    return await attempt();
  } catch (error) {
    if (job.engine !== 'edge' || signal.aborted || (error.status >= 400 && error.status < 500 && error.status !== 408)) {
      throw error;
    }
    let timer;
    try {
      await abortable(() => new Promise(resolve => { timer = setTimeout(resolve, 300); }), signal);
    } finally {
      clearTimeout(timer);
    }
    return attempt();
  }
}

function synthesize(job) {
  const controller = new AbortController();
  const promise = synthesizeWithRetry(job, controller.signal);
  return { promise, abort: () => controller.abort() };
}

function release(player) {
  if (!player) return;
  player.request.abort();
  player.audio.onended = player.audio.onerror = null;
  player.audio.pause();
  player.audio.removeAttribute('src');
  player.audio.load();
  player.audio.remove();
  if (player.url) URL.revokeObjectURL(player.url);
  players.delete(player.owner);
}

function report(player, type, error) {
  if (players.get(player.owner) !== player) return;
  if (type !== 'TTS_STARTED') release(player);
  const { owner, route, session, index } = player;
  chrome.runtime.sendMessage({
    target: 'tts-background', type, owner, route, session, index,
    status: error?.status, diagnostic: error?.diagnostic, error: error?.message
  }).catch(() => {});
}

async function startAudio(player) {
  if (!player.url || player.paused || players.get(player.owner) !== player) return;
  try {
    await player.audio.play();
    if (!player.started) {
      player.started = true;
      report(player, 'TTS_STARTED');
    }
  } catch (error) {
    if (!player.paused) report(player, 'TTS_ERROR', error);
  }
}

async function play(message, request) {
  release(players.get(message.owner));
  const { owner, route, session, index } = message;
  const audio = document.querySelector('audio').cloneNode();
  document.body.append(audio);
  const player = { owner, route, session, index, audio, request, paused: false, engine: message.job.engine };
  players.set(owner, player);
  audio.onended = () => report(player, 'TTS_ENDED');
  audio.onerror = () => report(player, 'TTS_ERROR', audio.error);
  try {
    const blob = await request.promise;
    if (players.get(owner) !== player) return;
    player.url = URL.createObjectURL(blob);
    audio.src = player.url;
    await startAudio(player);
  } catch (error) {
    report(player, 'TTS_ERROR', error);
  }
}

chrome.runtime.onMessage.addListener((message, _sender, respond) => {
  if (message.target !== 'tts-offscreen') return;
  const { type, owner, session, index, job } = message;
  if (type.startsWith('KOKORO_')) {
    if (type === 'KOKORO_UNSUBSCRIBE') {
      kokoroSubscribers.delete(owner);
      respond({ ok: true });
      return;
    }
    kokoroSubscribers.set(owner, message.route);
    try {
      if (type === 'KOKORO_DOWNLOAD') startKokoroDownload(message.mirror);
      if (type === 'KOKORO_CANCEL') kokoroDownload?.controller.abort();
      if (type === 'KOKORO_DELETE') {
        for (const player of players.values()) {
          if (player.engine === 'kokoro') report(player, 'TTS_ERROR');
        }
        for (const [id, entry] of cache) {
          if (entry.engine !== 'kokoro') continue;
          entry.request.abort();
          cache.delete(id);
        }
        void deleteKokoro();
      }
    } catch (error) {
      respond({ ok: false, error: error.message });
      return;
    }
    kokoroStatus().then(status => respond({ ok: true, status }), error => respond({ ok: false, error: error.message }));
    return true;
  }
  const key = JSON.stringify([owner, session, index]);
  const player = players.get(owner);
  if (type === 'TTS_PLAY') {
    const request = cache.get(key)?.request || synthesize(job);
    cache.delete(key);
    void play(message, request);
  } else if (type === 'TTS_PREFETCH' && !cache.has(key)) {
    if (cache.size >= 5) {
      const oldest = cache.keys().next().value;
      cache.get(oldest).request.abort();
      cache.delete(oldest);
    }
    const request = synthesize(job);
    const entry = { owner, session, request, engine: job.engine };
    cache.set(key, entry);
    request.promise.catch(() => {
      if (job.engine !== 'edge' && cache.get(key) === entry) cache.delete(key);
    });
  } else if (type === 'TTS_STOP' || type === 'TTS_STOP_TAB') {
    if (type === 'TTS_STOP_TAB') {
      for (const [id, route] of kokoroSubscribers) {
        if (route.tabId === message.tabId) kokoroSubscribers.delete(id);
      }
    }
    const matches = item => type === 'TTS_STOP_TAB'
      ? item.owner.startsWith(`${message.tabId}:`)
      : item.owner === owner && item.session === session;
    for (const active of players.values()) {
      if (matches(active)) release(active);
    }
    for (const [id, entry] of cache) {
      if (!matches(entry)) continue;
      entry.request.abort();
      cache.delete(id);
    }
  } else if (player?.session === session && type === 'TTS_PAUSE') {
    player.paused = true;
    player.audio.pause();
  } else if (player?.session === session && type === 'TTS_RESUME') {
    player.paused = false;
    void startAudio(player);
  }
  respond?.({ ok: true });
});
