'use strict';

const KOKORO_ID = 'onnx-community/Kokoro-82M-v1.0-ONNX';
const KOKORO_ORIGIN = 'https://huggingface.co';
const KOKORO_FILES = ['config.json', 'tokenizer.json', 'tokenizer_config.json', 'onnx/model_quantized.onnx'];
const KOKORO_CACHE = 'chunkreader-kokoro-82m-v1.0-q8';
const KOKORO_READY_KEY = 'https://huggingface.co/' + KOKORO_ID + '/chunkreader-cache-manifest';
const KOKORO_ESTIMATE = 92400000;
const kokoroSubscribers = new Map();
let kokoroDownload;
let kokoroDeletion;
let kokoroState;
let kokoroModel;
let kokoroDevice;
let kokoroWork = Promise.resolve();

const kokoroFileUrl = file => `${KOKORO_ORIGIN}/${KOKORO_ID}/resolve/main/${file}`;

async function kokoroStatus() {
  if (kokoroState) return kokoroState;
  const index = await caches.match(KOKORO_READY_KEY, { cacheName: KOKORO_CACHE });
  if (!index) return { phase: 'missing', revision: performance.timeOrigin };
  const { bytes } = await index.json();
  return { phase: 'ready', bytes, revision: performance.timeOrigin };
}

function publishKokoroStatus(status) {
  kokoroState = { ...status, revision: performance.timeOrigin + performance.now() };
  for (const route of kokoroSubscribers.values()) {
    chrome.runtime.sendMessage({
      target: 'tts-background', type: 'KOKORO_UPDATE', route, status: kokoroState
    }).catch(() => {});
  }
}

function kokoroMirror(value) {
  const url = new URL(value || KOKORO_ORIGIN);
  const loopback = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
  if ((url.protocol !== 'https:' && !(url.protocol === 'http:' && loopback))
    || url.username || url.password || url.search || url.hash) throw new Error('Invalid model mirror');
  return url.href.replace(/\/+$/, '');
}

function startKokoroDownload(mirror) {
  if (kokoroDownload || kokoroDeletion) return;
  const origin = kokoroMirror(mirror);
  const controller = new AbortController();
  const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(300000)]);
  const previous = kokoroStatus();
  publishKokoroStatus({ phase: 'downloading', bytes: 0, total: KOKORO_ESTIMATE });
  const task = async () => {
    let writing = false;
    try {
      const current = await previous;
      signal.throwIfAborted();
      if (current.phase === 'ready') {
        publishKokoroStatus(current);
        return;
      }
      const { env } = await importKokoroRuntime();
      env.allowRemoteModels = true;
      env.allowLocalModels = false;
      env.useBrowserCache = true;
      env.remoteHost = origin + '/';
      signal.throwIfAborted();
      writing = true;
      await caches.delete(KOKORO_CACHE);
      const cache = await caches.open(KOKORO_CACHE);
      let bytes = 0;
      let total = KOKORO_ESTIMATE;
      let lastUpdate = 0;
      for (const file of KOKORO_FILES) {
        const response = await fetch(`${origin}/${KOKORO_ID}/resolve/main/${file}`, {
          signal, credentials: 'omit', cache: 'no-store'
        });
        if (!response.ok) throw new Error(`${file}: HTTP ${response.status} from ${new URL(origin).host}`);
        if (!response.body) throw new Error(`${file}: Empty download response`);
        const length = Number(response.headers.get('Content-Length'));
        const limit = file.endsWith('.onnx') ? 110_000_000 : 1_000_000;
        if (length > limit) throw new Error('Unexpected model asset size');
        if (file.endsWith('.onnx') && length) total = bytes + length;
        let fileBytes = 0;
        const reader = response.body.getReader();
        const chunks = [];
        try {
          for (;;) {
            signal.throwIfAborted();
            const { done, value: chunk } = await reader.read();
            if (done) break;
            fileBytes += chunk.byteLength;
            bytes += chunk.byteLength;
            if (fileBytes > limit) throw new Error('Unexpected model asset size');
            const now = Date.now();
            if (now - lastUpdate >= 180) {
              publishKokoroStatus({ phase: 'downloading', bytes, total: Math.max(total, bytes) });
              lastUpdate = now;
            }
            chunks.push(chunk);
          }
        } catch (error) {
          await reader.cancel().catch(() => {});
          throw new Error(`${file}: ${error.message}`, { cause: error });
        } finally {
          reader.releaseLock();
        }
        if (!fileBytes) throw new Error('Empty model asset');
        const type = file.endsWith('.onnx') ? 'application/octet-stream' : 'application/json';
        await cache.put(kokoroFileUrl(file), new Response(new Blob(chunks, { type })));
      }
      signal.throwIfAborted();
      await cache.put(KOKORO_READY_KEY, Response.json({ bytes }));
      signal.throwIfAborted();
      publishKokoroStatus({ phase: 'ready', bytes });
      void enqueueKokoro(prepareKokoro).catch(error => console.warn('[ChunkReader] Kokoro warm-up failed', error));
    } catch (error) {
      if (writing) await caches.delete(KOKORO_CACHE).catch(() => {});
      if (!kokoroDeletion) publishKokoroStatus(controller.signal.aborted
        ? { phase: 'missing' } : { phase: 'error', error: error.message });
    } finally {
      kokoroDownload = null;
    }
  };
  kokoroDownload = { controller, promise: task() };
}

function deleteKokoro() {
  if (kokoroDeletion) return kokoroDeletion;
  const download = kokoroDownload;
  download?.controller.abort();
  publishKokoroStatus({ phase: 'deleting' });
  kokoroDeletion = (async () => {
    await download?.promise;
    await kokoroWork.catch(() => {});
    await kokoroModel?.model.dispose();
    kokoroModel = null;
    kokoroDevice = null;
    await caches.delete(KOKORO_CACHE);
    publishKokoroStatus({ phase: 'missing' });
  })().catch(error => publishKokoroStatus({ phase: 'error', error: error.message })).finally(() => { kokoroDeletion = null; });
  return kokoroDeletion;
}

function importKokoroRuntime(wasmFallback = false) {
  const url = chrome.runtime.getURL('lib/kokoro/runtime.js') + (wasmFallback ? '?backend=wasm' : '');
  return import(url).catch(error => {
    throw new Error(`lib/kokoro/runtime.js: ${error.message}`, { cause: error });
  });
}

async function loadKokoro(device, wasmFallback = false) {
  const { KokoroTTS, env } = await importKokoroRuntime(wasmFallback);
  env.allowLocalModels = true;
  env.allowRemoteModels = false;
  env.localModelPath = chrome.runtime.getURL('lib/kokoro/');
  env.useBrowserCache = false;
  env.remoteHost = KOKORO_ORIGIN + '/';
  env.useCustomCache = true;
  env.customCache = {
    match: key => caches.match(key, { cacheName: KOKORO_CACHE }),
    put: async () => {}
  };
  const wasmDir = chrome.runtime.getURL('lib/kokoro/');
  env.backends.onnx.wasm.wasmPaths = {
    mjs: wasmDir + 'ort-wasm-simd-threaded.jsep.js',
    wasm: wasmDir + 'ort-wasm-simd-threaded.jsep.wasm'
  };
  env.backends.onnx.wasm.numThreads = 1;
  env.backends.onnx.wasm.proxy = false;
  return KokoroTTS.from_pretrained(KOKORO_ID, { dtype: 'q8', device });
}

function pcmToWav(samples, sampleRate) {
  const wave = new DataView(new ArrayBuffer(44 + samples.length * 2));
  const ascii = (offset, text) => Array.from(text).forEach((character, i) => wave.setUint8(offset + i, character.charCodeAt(0)));
  ascii(0, 'RIFF');
  wave.setUint32(4, wave.byteLength - 8, true);
  ascii(8, 'WAVEfmt ');
  wave.setUint32(16, 16, true);
  wave.setUint16(20, 1, true);
  wave.setUint16(22, 1, true);
  wave.setUint32(24, sampleRate, true);
  wave.setUint32(28, sampleRate * 2, true);
  wave.setUint16(32, 2, true);
  wave.setUint16(34, 16, true);
  ascii(36, 'data');
  wave.setUint32(40, samples.length * 2, true);
  for (let i = 0; i < samples.length; i++) {
    const sample = Math.max(-1, Math.min(1, samples[i]));
    wave.setInt16(44 + i * 2, sample * (sample < 0 ? 32768 : 32767), true);
  }
  return new Blob([wave.buffer], { type: 'audio/wav' });
}

function enqueueKokoro(task) {
  const work = kokoroWork.catch(() => {}).then(task);
  kokoroWork = work;
  return work;
}

async function prepareKokoro() {
  if (kokoroModel) return kokoroModel;
  if ((await kokoroStatus()).phase !== 'ready') throw new Error('Download Kokoro before reading');
  for (const file of KOKORO_FILES) {
    if (!await caches.match(kokoroFileUrl(file), { cacheName: KOKORO_CACHE })) {
      throw new Error(`Missing cached Kokoro file: ${file}`);
    }
  }
  const pendingAdapter = navigator.gpu?.requestAdapter();
  const adapter = pendingAdapter && await abortable(() => pendingAdapter, AbortSignal.timeout(2000)).catch(() => null);
  const software = adapter?.isFallbackAdapter || adapter?.info?.isFallbackAdapter
    || /swiftshader|llvmpipe|software/i.test(adapter?.info?.architecture || '');
  if (adapter && !software) {
    const loading = loadKokoro('webgpu');
    try {
      kokoroModel = await abortable(() => loading, AbortSignal.timeout(9000));
      kokoroDevice = 'webgpu';
      return kokoroModel;
    } catch (gpuError) {
      console.warn('[ChunkReader] Kokoro WebGPU initialization failed', gpuError);
      void loading.then(model => model.model.dispose()).catch(() => {});
      kokoroModel = await loadKokoroWasm(gpuError);
      return kokoroModel;
    }
  }
  kokoroModel = await loadKokoro('wasm');
  kokoroDevice = 'wasm';
  return kokoroModel;
}

async function loadKokoroWasm(gpuError) {
  try {
    const model = await loadKokoro('wasm', true);
    kokoroDevice = 'wasm';
    return model;
  } catch (wasmError) {
    console.error('[ChunkReader] Kokoro WASM initialization failed', wasmError);
    throw new AggregateError([gpuError, wasmError], `WebGPU: ${gpuError.message}. WASM: ${wasmError.message}`);
  }
}

function synthesizeKokoro(job, signal) {
  if (kokoroDeletion) return Promise.reject(new Error('Model is being deleted'));
  return enqueueKokoro(async () => {
    signal.throwIfAborted();
    const generate = model => model.generate(job.text, { voice: job.voice, speed: job.rate });
    let model = await prepareKokoro();
    signal.throwIfAborted();
    let audio;
    const usingGpu = kokoroDevice === 'webgpu';
    const synthesis = generate(model);
    try {
      audio = usingGpu ? await abortable(() => synthesis, AbortSignal.timeout(6500)) : await synthesis;
    } catch (gpuError) {
      if (!usingGpu) throw gpuError;
      console.warn('[ChunkReader] Kokoro WebGPU synthesis failed', gpuError);
      const oldModel = model;
      void synthesis.catch(() => {}).then(() => oldModel.model.dispose()).catch(() => {});
      kokoroModel = null;
      signal.throwIfAborted();
      model = kokoroModel = await loadKokoroWasm(gpuError);
      try {
        audio = await generate(model);
      } catch (wasmError) {
        console.error('[ChunkReader] Kokoro WASM synthesis failed', wasmError);
        throw new AggregateError([gpuError, wasmError], `WebGPU: ${gpuError.message}. WASM: ${wasmError.message}`);
      }
    }
    signal.throwIfAborted();
    return pcmToWav(audio.audio, audio.sampling_rate);
  });
}
