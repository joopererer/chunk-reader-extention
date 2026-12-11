"""Build ChunkReader release archives from the runtime allowlist."""

import argparse
import json
import subprocess
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile


ROOT = Path(__file__).resolve().parent
RUNTIME_FILES = (
    "manifest.json", "background.js", "offscreen.html", "offscreen.js", "edge-tts.js", "kokoro-tts.js",
    "popup.html", "popup.js", "reader.js", "pdf-parser.js",
    "history.html", "history.js", "lib/pdf.min.js", "lib/pdf.worker.min.js",
    "icons/icon16.png", "icons/icon48.png",
    "icons/icon128.png", "_locales/en/messages.json", "_locales/fr/messages.json",
    "_locales/zh_CN/messages.json",
)
KOKORO_RUNTIME_FILES = (
    "runtime.js", "ort-wasm-simd-threaded.jsep.js", "ort-wasm-simd-threaded.jsep.wasm",
    "ort-wasm-simd-threaded.js", "ort-wasm-simd-threaded.wasm",
    "Kokoro.LICENSE", "Transformers.LICENSE", "ONNX-Runtime.LICENSE",
    "ONNX-Runtime.NOTICES", "Phonemizer.LICENSE",
    "voices/af_heart.bin", "voices/af_bella.bin", "voices/am_adam.bin",
    "voices/am_michael.bin", "voices/bf_emma.bin", "voices/bm_george.bin",
)


def build(archive, manifest, *, kokoro=False):
    with ZipFile(archive, "w", compression=ZIP_DEFLATED) as package:
        names = RUNTIME_FILES + tuple(f"lib/kokoro/{file}" for file in KOKORO_RUNTIME_FILES) if kokoro else RUNTIME_FILES
        for name in names:
            if name == "manifest.json":
                package.writestr(name, json.dumps(manifest, indent=2) + "\n")
            else:
                package.write(ROOT / name, name)
    print(archive)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--version", help="Release tag to check against manifest.json")
    parser.add_argument("--output", type=Path, default=ROOT)
    args = parser.parse_args()
    manifest = json.loads((ROOT / "manifest.json").read_text(encoding="utf-8"))
    version = f"v{manifest['version']}"
    if args.version is not None and args.version != version:
        parser.error(f"release tag {args.version} does not match manifest version {version}")
    args.output.mkdir(parents=True, exist_ok=True)
    subprocess.run(["node", "build-kokoro.mjs"], cwd=ROOT, check=True)
    for name in KOKORO_RUNTIME_FILES:
        asset = ROOT / "lib" / "kokoro" / name
        with asset.open("rb") as stream:
            header = stream.read(64).lstrip()
        if not header or (name.endswith(".wasm") and not header.startswith(b"\x00asm")):
            raise ValueError(f"Invalid Kokoro build artifact: {asset}")
    build(args.output / f"chunk-reader-{version}-chromium.zip", manifest, kokoro=True)

    firefox_manifest = {
        **manifest,
        "background": {"scripts": ["background.js"]},
        "permissions": [
            permission for permission in manifest["permissions"]
            if permission not in {"offscreen", "declarativeNetRequest", "webRequest"}
        ],
        "host_permissions": [pattern for pattern in manifest["host_permissions"] if "api.msedgeservices.com" not in pattern],
    }
    build(args.output / f"chunk-reader-{version}-firefox.xpi", firefox_manifest)


if __name__ == "__main__":
    main()
