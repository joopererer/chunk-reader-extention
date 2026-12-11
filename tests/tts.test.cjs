const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { webcrypto } = require('node:crypto');
const { test } = require('node:test');
const vm = require('node:vm');

test('Edge v2 signature matches the upstream CS64 and SHA-256 vector', async () => {
  const context = vm.createContext({ crypto: webcrypto, TextEncoder });
  const token = await vm.runInContext(readFileSync('edge-tts.js', 'utf8') + '\nedgeGecToken(1780000000000)', context);
  assert.equal(token, 'FDA8112B8756B195-BA3F4ED428AF8E21948543EAD66D831CEAAFE0A00E5471312ECDDC3C7422E611');
});

test('Edge reports observed handshake codes separately from HTTPS probe codes', async () => {
  const source = readFileSync('edge-tts.js', 'utf8');
  let observed = { status: 403 };
  let probes = 0;
  const context = vm.createContext({
    URL, AbortSignal,
    chrome: { runtime: { async sendMessage() { return observed; } } },
    fetch: async (url, options) => {
      probes++;
      assert.equal(url.protocol, 'https:');
      assert.equal(options.redirect, 'error');
      assert.equal(options.credentials, 'omit');
      return new Response(null, { status: 429 });
    }
  });
  const diagnose = vm.runInContext(source + '\ndiagnoseEdgeHandshake', context);
  const url = new URL('wss://api.msedgeservices.com/tts/cognitiveservices/websocket/v1');
  const signal = new AbortController().signal;
  assert.equal((await diagnose(url, 'fixture', signal)).status, 403);
  assert.equal(probes, 0);
  observed = { error: 'net::ERR_FAILED' };
  const inferred = await diagnose(url, 'fixture', signal);
  assert.equal(inferred.status, 429);
  assert.equal(inferred.diagnostic, true);
  assert.equal(probes, 1);
});

test('Kokoro PCM is converted to a mono 16-bit RIFF file with clamped samples', async () => {
  const source = readFileSync('kokoro-tts.js', 'utf8');
  const audio = vm.runInNewContext(source + '\npcmToWav(new Float32Array([-2, 0, 2]), 24000)', { Blob });
  const wave = Buffer.from(await audio.arrayBuffer());
  assert.equal(audio.type, 'audio/wav');
  assert.equal(wave.toString('ascii', 0, 4), 'RIFF');
  assert.equal(wave.readUInt16LE(22), 1);
  assert.equal(wave.readUInt32LE(24), 24000);
  assert.equal(wave.readUInt32LE(40), 6);
  assert.deepEqual([44, 46, 48].map(offset => wave.readInt16LE(offset)), [-32768, 0, 32767]);
});

test('reader splits plain text at all supported sentence boundaries', () => {
  const source = readFileSync('reader.js', 'utf8');
  const helper = source.match(/  function splitTtsText\(text\) \{[\s\S]+?\n  \}/)?.[0];
  assert.ok(helper);
  const parts = vm.runInNewContext(helper + '\nsplitTtsText("One. Two!? 三。四；五;六！七？\\nEight")');
  assert.deepEqual(Array.from(parts), ['One.', 'Two!?', '三。', '四；', '五;', '六！', '七？', 'Eight']);
});

test('offscreen authenticates synthesis, reuses prefetch and revokes audio when ended', async () => {
  let dispatch;
  const results = [];
  const revoked = [];
  const calls = [];
  const audio = { pause() {}, load() {}, remove() {}, removeAttribute() {}, async play() {} };
  vm.runInNewContext(readFileSync('offscreen.js', 'utf8'), {
    chrome: { runtime: {
      onMessage: { addListener(fn) { dispatch = fn; } },
      async sendMessage(message) { results.push(message); }
    } },
    document: { querySelector: () => ({ cloneNode: () => audio }), body: { append() {} } },
    URL: class extends URL {
      static createObjectURL() { return 'blob:sample'; }
      static revokeObjectURL(url) { revoked.push(url); }
    },
    AbortController, AbortSignal, setTimeout, clearTimeout,
    fetch: async (url, options) => {
      calls.push({ url: String(url), options });
      return new Response('audio', { headers: { 'Content-Type': 'audio/mpeg' } });
    }
  });
  const request = {
    target: 'tts-offscreen', owner: '1:0', session: 'test', index: 0,
    job: { engine: 'openai', text: 'Hello', rate: 1.2, voice: 'nova', model: 'tts-1',
      endpoint: 'https://example.com/v1/audio/speech', apiKey: 'fixture' }
  };
  dispatch({ ...request, type: 'TTS_PREFETCH' }, {});
  dispatch({ ...request, type: 'TTS_PLAY' }, {});
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(calls.length, 1);
  assert.equal(calls[0].options.headers.Authorization, 'Bearer fixture');
  assert.deepEqual(JSON.parse(calls[0].options.body), {
    model: 'tts-1', input: 'Hello', voice: 'nova', speed: 1.2
  });
  audio.onended();
  assert.deepEqual(results.map(result => result.type), ['TTS_STARTED', 'TTS_ENDED']);
  assert.deepEqual(revoked, ['blob:sample']);
});

test('Edge retries one transient synthesis error with the same locked voice', async () => {
  const jobs = [];
  const delays = [];
  const deadlines = [];
  const context = vm.createContext({
    AbortController, clearTimeout,
    AbortSignal: {
      any: signals => AbortSignal.any(signals),
      timeout(ms) { deadlines.push(ms); return AbortSignal.timeout(ms); }
    },
    setTimeout(callback, ms) { delays.push(ms); return setTimeout(callback, 0); },
    chrome: { runtime: { onMessage: { addListener() {} } } },
    async synthesizeEdge(job) {
      jobs.push(job.voice);
      if (jobs.length === 1) throw Object.assign(new Error('Transient'), { status: 503 });
      return 'audio';
    }
  });
  const source = readFileSync('offscreen.js', 'utf8');
  const result = await vm.runInContext(source + '\nsynthesize({engine:"edge",voice:"zh-HK-WanLungNeural"}).promise', context);
  assert.equal(result, 'audio');
  assert.deepEqual(jobs, ['zh-HK-WanLungNeural', 'zh-HK-WanLungNeural']);
  assert.ok(delays.includes(300));
  assert.deepEqual(deadlines, [10000, 10000]);
});

test('Edge Cantonese fallback chooses Cantonese, Taiwanese, then Mandarin voices', () => {
  const reader = readFileSync('reader.js', 'utf8');
  const source = reader.match(/  function cantoneseSystemVoice\(voices\) \{[\s\S]+?\n  \}/)?.[0];
  assert.ok(source);
  const choose = vm.runInNewContext(source + '\ncantoneseSystemVoice');
  const mandarin = { name: 'Mandarin', lang: 'zh-CN' };
  const taiwan = { name: 'Taiwan', lang: 'zh-TW' };
  const sinji = { name: 'Sinji', lang: 'yue-Hant-HK' };
  assert.equal(choose([mandarin, taiwan, sinji]), sinji);
  assert.equal(choose([mandarin, taiwan]), taiwan);
  assert.equal(choose([mandarin]), mandarin);
});
