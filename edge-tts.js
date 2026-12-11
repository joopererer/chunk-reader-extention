'use strict';

const EDGE_CLIENT_KEY = '6A5AA1D4EAFF4E9FB37E23D68491D6F4';
const EDGE_GEC_VERSION = '2-155.0.4283.45';
const EDGE_URL = 'wss://api.msedgeservices.com/tts/cognitiveservices/websocket/v1';

const hexBytes = bytes => Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('').toUpperCase();
const swapHalves = value => (value << 16) | (value >>> 16);

function edgeChecksum(message, digest) {
  const keys = [digest.getUint32(0, true) | 1, digest.getUint32(4, true) | 1];
  const padded = new Uint8Array(Math.ceil(message.length / 8) * 8);
  padded.set(message);
  const words = new DataView(padded.buffer);
  const multipliers = [
    [0xCF98B111, 0x87085B9F, 0x12CEB96D, 0x257E1D83],
    [0xA27416F5, 0xD38396FF, 0x7C932B89, 0xBFA49F69]
  ];
  const shuffle = [[0xEF0569FB, 0x76F50F34, 0xC3EFEA97], [0xC31713DB, 0x1881CE3C, 0x35BD1EC9]];
  let state = 0;
  let stateSum = 0;
  let last = 0;
  let shuffleSum = 0;
  for (let offset = 0; offset < padded.byteLength; offset += 4) {
    const side = (offset >>> 2) & 1;
    const word = words.getUint32(offset, true);
    const keyedWord = Math.imul(word, keys[side]);
    const [a, b, c] = shuffle[side];
    const shuffled = Math.imul(swapHalves(keyedWord + Math.imul(swapHalves(word), a)), b);
    last = (shuffled + Math.imul(swapHalves(shuffled), c)) | 0;
    shuffleSum = (shuffleSum + last) | 0;
    state = Math.imul(state, keys[side]) + keyedWord;
    for (const factor of multipliers[side]) state = Math.imul(swapHalves(state), factor);
    stateSum = (stateSum + state) | 0;
  }
  const result = new DataView(new ArrayBuffer(8));
  result.setUint32(0, last ^ state, true);
  result.setUint32(4, shuffleSum ^ stateSum, true);
  return new Uint8Array(result.buffer);
}

// Protocol test vectors and checksum definition: rany2/edge-tts#492.
async function edgeGecToken(now = Date.now()) {
  const seconds = BigInt(Math.floor(now / 1000)) + 11644473600n;
  const ticks = (seconds - seconds % 300n) * 10000000n;
  const salt = 'Copyright (C) Microsoft Corporation. All rights reserved.';
  const input = new TextEncoder().encode(salt + ticks + EDGE_CLIENT_KEY);
  const digest = await crypto.subtle.digest('SHA-256', input);
  return `${hexBytes(edgeChecksum(input, new DataView(digest)))}-${hexBytes(new Uint8Array(digest))}`;
}

function edgeXml(value) {
  const entities = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' };
  return value.replace(/[&<>"']/g, character => entities[character]).replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g, ' ');
}

async function diagnoseEdgeHandshake(url, id, signal) {
  const observed = await chrome.runtime.sendMessage({
    target: 'tts-background', type: 'EDGE_HANDSHAKE_STATUS', connectionId: id
  }).catch(() => ({})) || {};
  if (observed.status) return observed;

  // Chromium can suppress the HTTP response for a rejected upgrade.
  // A separate HTTPS probe can identify endpoint restrictions without sending article text.
  const probe = new URL(url);
  probe.protocol = 'https:';
  try {
    const response = await fetch(probe, {
      signal: AbortSignal.any([signal, AbortSignal.timeout(1200)]),
      cache: 'no-store', credentials: 'omit', redirect: 'error'
    });
    void response.body?.cancel().catch(() => {});
    if ([403, 429].includes(response.status)) return { status: response.status, diagnostic: true };
  } catch {
    // Keep the browser's observed transport error when the probe cannot connect.
  }
  return observed;
}

async function synthesizeEdge(job, signal) {
  if (!/^[a-z]{2}-[A-Z]{2}-[a-zA-Z]+Neural$/.test(job.voice)) throw new Error('Unsupported Edge voice');
  const token = await edgeGecToken();
  signal.throwIfAborted();
  const id = crypto.randomUUID().replaceAll('-', '').toUpperCase();
  const url = new URL(EDGE_URL);
  url.search = new URLSearchParams({
    'Ocp-Apim-Subscription-Key': EDGE_CLIENT_KEY,
    'Sec-MS-GEC-Version': /^2-\d+(?:\.\d+){3}$/.test(job.gecVersion) ? job.gecVersion : EDGE_GEC_VERSION,
    'Sec-MS-GEC': token,
    ConnectionId: id
  });
  const config = JSON.stringify({ context: { synthesis: { audio: {
    metadataoptions: { sentenceBoundaryEnabled: false, wordBoundaryEnabled: false },
    outputFormat: 'audio-24khz-48kbitrate-mono-mp3'
  } } } });
  const percent = Math.round((job.rate - 1) * 100);
  const rate = `${percent >= 0 ? '+' : ''}${percent}%`;
  const locale = job.voice.split('-').slice(0, 2).join('-');
  const xml = `<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xml:lang="${locale}"><voice name="${job.voice}"><prosody rate="${rate}">${edgeXml(job.text)}</prosody></voice></speak>`;
  return new Promise((resolve, reject) => {
    const socket = new WebSocket(url);
    const frames = [];
    socket.binaryType = 'arraybuffer';
    const finish = error => {
      signal.removeEventListener('abort', abort);
      socket.onopen = socket.onmessage = socket.onerror = socket.onclose = null;
      socket.close();
      if (error || !frames.length) reject(error || new Error('Empty Edge audio'));
      else resolve(new Blob(frames, { type: 'audio/mpeg' }));
    };
    const abort = () => finish(signal.reason);
    signal.addEventListener('abort', abort, { once: true });
    socket.onopen = () => {
      const timestamp = new Date().toISOString();
      socket.send(`X-Timestamp:${timestamp}\r\nContent-Type:application/json; charset=utf-8\r\nPath:speech.config\r\n\r\n${config}`);
      socket.send(`X-Timestamp:${timestamp}\r\nX-RequestId:${id}\r\nContent-Type:application/ssml+xml\r\nPath:ssml\r\n\r\n${xml}`);
    };
    const failed = async () => {
      socket.onerror = socket.onclose = null;
      const { status, error: transportError, diagnostic } = await diagnoseEdgeHandshake(url, id, signal);
      if (signal.aborted) return;
      const error = new Error(status ? `Edge HTTP ${status}` : transportError || 'Edge WebSocket failed before audio arrived');
      error.status = status;
      error.diagnostic = diagnostic;
      finish(error);
    };
    socket.onerror = socket.onclose = failed;
    socket.onmessage = ({ data }) => {
      if (typeof data === 'string') {
        if (/^Path:\s*turn\.end\r?$/im.test(data.split('\r\n\r\n')[0])) finish();
      } else if (data.byteLength > 2) {
        const offset = 2 + new DataView(data).getUint16(0);
        if (offset >= data.byteLength) return;
        const headers = new TextDecoder().decode(new Uint8Array(data, 2, offset - 2));
        if (/^Path:\s*audio\r?$/im.test(headers)) frames.push(data.slice(offset));
      }
    };
  });
}
