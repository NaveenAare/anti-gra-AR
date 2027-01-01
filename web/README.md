# Web Hosting & Parity Harness (Phase 4 — Manual Upload)

No Web build is committed here yet. This folder documents the minimal static hosting requirements once a WebGL/WebAR export clears [docs/WEB_PARITY_STRATEGY.md](../docs/WEB_PARITY_STRATEGY.md).

## Required Static Host Headers (HTTPS Mandatory)

Mobile camera & WebXR APIs require **HTTPS** (except `localhost`). Configure these headers on whichever static host you manually upload to:

- `Content-Encoding: br` (for `.br` Brotli files exported by Unity)
- `Content-Type: application/wasm` (for `.wasm` / `.wasm.br`)
- `Content-Type: application/javascript` (for `.js` / `.js.br`)
- `Cross-Origin-Opener-Policy: same-origin` (only if multithreaded WASM is enabled)
- `Cross-Origin-Embedder-Policy: require-corp` (only if multithreaded WASM is enabled)
- `Permissions-Policy: camera=(self), xr-spatial-tracking=(self)`

## Manual Upload Checklist

1. Export Unity Web build (Release, Brotli compression, `WebGL 2`).
2. Test on **physical Android Chrome** (WebXR) and **physical iPhone Safari** (intended fallback or 3rd-party SLAM).
3. Verify cold load ≤ 5 s on mobile network, smooth frame pacing, and zero tab reloads across 5 game rounds.
4. Upload the static output folder directly to your host.
