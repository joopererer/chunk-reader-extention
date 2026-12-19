const assert = require('node:assert/strict');
const { existsSync, readFileSync } = require('node:fs');
const { test } = require('node:test');

const PACKAGED_JS_FILES = [
  'background.js',
  'offscreen.js',
  'edge-tts.js',
  'kokoro-tts.js',
  'popup.js',
  'reader.js',
  'pdf-parser.js',
  'history.js',
  'lib/pdf.min.js',
  'lib/pdf.worker.min.js',
  'lib/kokoro/runtime.js',
  'lib/kokoro/ort-wasm-simd-threaded.jsep.js',
  'lib/kokoro/ort-wasm-simd-threaded.js'
];

test('MV3 Blue Argon guard: no packaged JS file references CDN hosts or remote .mjs/.wasm scripts', () => {
  const cdnPattern = /cdn\.jsdelivr\.net|unpkg\.com|esm\.sh/i;
  const remoteMjsOrWasmPattern = /https?:\/\/[^\s'"`<>)]+\.(?:mjs|wasm)(?:\?[^\s'"`<>)]*)?(?=['"`\s)>]|$)/gi;
  const remoteJsScriptPattern = /https?:\/\/[^\s'"`<>)]+\.js(?:\?[^\s'"`<>)]*)?(?=['"`\s)>]|$)/gi;

  for (const file of PACKAGED_JS_FILES) {
    assert.ok(existsSync(file), `expected packaged JS file to exist: ${file}`);
    const content = readFileSync(file, 'utf8');

    const cdnHit = content.match(cdnPattern);
    assert.equal(cdnHit, null, `${file} must not reference remote CDN host: ${cdnHit?.[0]}`);

    const mjsWasmHits = content.match(remoteMjsOrWasmPattern) || [];
    assert.deepEqual(mjsWasmHits, [], `${file} must not reference remote .mjs/.wasm URLs`);

    const jsHits = (content.match(remoteJsScriptPattern) || []).filter(
      url => !/\/transformers\.js$/i.test(url)
    );
    assert.deepEqual(jsHits, [], `${file} must not reference remote .js script URLs`);
  }
});

test('Kokoro offline engine uses bundled local lib/kokoro/ wasmPaths and runtime assets', () => {
  const kokoroSource = readFileSync('kokoro-tts.js', 'utf8');
  assert.match(kokoroSource, /const wasmDir = chrome\.runtime\.getURL\('lib\/kokoro\/'\);/);
  assert.match(kokoroSource, /mjs:\s*wasmDir \+ 'ort-wasm-simd-threaded\.jsep\.js'/);
  assert.match(kokoroSource, /wasm:\s*wasmDir \+ 'ort-wasm-simd-threaded\.jsep\.wasm'/);

  for (const asset of [
    'lib/kokoro/runtime.js',
    'lib/kokoro/ort-wasm-simd-threaded.jsep.js',
    'lib/kokoro/ort-wasm-simd-threaded.jsep.wasm',
    'lib/kokoro/ort-wasm-simd-threaded.js',
    'lib/kokoro/ort-wasm-simd-threaded.wasm'
  ]) {
    assert.ok(existsSync(asset), `missing bundled Kokoro runtime asset: ${asset}`);
  }
});
