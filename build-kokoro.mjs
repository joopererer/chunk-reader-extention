import { build } from 'esbuild';
import { copyFile, mkdir, readFile } from 'node:fs/promises';
import { resolve } from 'node:path';

const output = resolve('lib/kokoro');
const voices = ['af_heart', 'af_bella', 'am_adam', 'am_michael', 'bf_emma', 'bm_george'];
await mkdir(resolve(output, 'voices'), { recursive: true });

await build({
  stdin: {
    contents: 'export { KokoroTTS } from "kokoro-js"; export { env } from "@huggingface/transformers";',
    resolveDir: process.cwd()
  },
  outfile: resolve(output, 'runtime.js'),
  bundle: true,
  platform: 'browser',
  format: 'esm',
  minify: true,
  legalComments: 'eof',
  plugins: [{
    name: 'local-kokoro-voices',
    setup(plugin) {
      plugin.onLoad({ filter: /kokoro-js[\\/]dist[\\/]kokoro\.js$/ }, async ({ path }) => {
        const source = await readFile(path, 'utf8');
        const upstream = 'const a=`https://huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX/resolve/main/voices/';
        const start = source.indexOf(upstream);
        const end = source.indexOf('return n}(e)', start);
        if (start < 0 || end < 0) throw new Error('Review the Kokoro voice loader before upgrading it');
        const local = 'const voice=await fetch(new URL(`./voices/${e}.bin`,import.meta.url));'
          + 'if(!voice.ok)throw new Error("Missing bundled Kokoro voice");return await voice.arrayBuffer()';
        return { contents: source.slice(0, start) + local + source.slice(end + 'return n'.length) };
      });
      plugin.onLoad({ filter: /@huggingface[\\/]transformers[\\/].*\.js$/ }, async ({ path }) => {
        const source = await readFile(path, 'utf8');
        if (!source.includes('cdn.jsdelivr.net')) return null;
        const pattern = /`https:\/\/cdn\.jsdelivr\.net\/npm\/@huggingface\/transformers@\$\{[^}]+\}\/dist\/`/g;
        if (!pattern.test(source)) {
          throw new Error(`Review @huggingface/transformers CDN wasmPaths before upgrading: ${path}`);
        }
        return { contents: source.replace(pattern, 'new URL("./", import.meta.url).href') };
      });
    }
  }]
});

const builtRuntime = await readFile(resolve(output, 'runtime.js'), 'utf8');
if (/cdn\.jsdelivr\.net|unpkg\.com|esm\.sh/i.test(builtRuntime)) {
  throw new Error('Built lib/kokoro/runtime.js must not contain remote CDN URLs');
}

for (const voice of voices) {
  await copyFile(`node_modules/kokoro-js/voices/${voice}.bin`, resolve(output, 'voices', `${voice}.bin`));
}
for (const asset of ['ort-wasm-simd-threaded.jsep.mjs', 'ort-wasm-simd-threaded.jsep.wasm',
  'ort-wasm-simd-threaded.mjs', 'ort-wasm-simd-threaded.wasm']) {
  // Chrome's extension resource loader recognizes .js as a JavaScript MIME type.
  await copyFile(`node_modules/onnxruntime-web/dist/${asset}`, resolve(output, asset.replace(/\.mjs$/, '.js')));
}
for (const [module, name] of [
  ['kokoro-js', 'Kokoro'], ['@huggingface/transformers', 'Transformers'],
  ['phonemizer', 'Phonemizer']
]) {
  await copyFile(`node_modules/${module}/LICENSE`, resolve(output, `${name}.LICENSE`));
}
for (const notice of ['ONNX-Runtime.LICENSE', 'ONNX-Runtime.NOTICES']) {
  await copyFile(`licenses/${notice}`, resolve(output, notice));
}
