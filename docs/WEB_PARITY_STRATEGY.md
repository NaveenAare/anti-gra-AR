# Web Parity Strategy ("Ship Web Only When It Matches the Apps")

Web is a **Phase 4 promotion target**, not a launch requirement. The goal is simple: never ship a janky browser version that drags down the game's quality bar.

## Hard Reality Check

1. **Android Chrome** supports WebXR `immersive-ar` backed by ARCore — close enough to native for simpler plane-based AR loops, though browser overhead hurts peak thermals and load time.
2. **iOS / iPadOS Safari** still does **not** natively support WebXR (`immersive-ar`) as of 2026. You cannot deliver native-grade WebAR on Safari using standard browser APIs alone.
3. **Unity WebGL** handles non-AR 3D preview well, but AR requires a bridge (`unity-webxr-export` for Android Chrome WebXR, or a third-party WebAR SLAM provider like 8th Wall / Needle / Zappar).

## Go / No-Go Parity Scorecard

Only promote Web AR to public launch if **every mandatory gate passes** on real mobile hardware:

| Gate | Target Threshold | Mandatory? |
| --- | --- | --- |
| **Time to interactive (4G mobile)** | ≤ 5.0 s compressed download + WASM boot | Yes |
| **Steady frame rate (AR active)** | ≥ 50 FPS sustained on mid-tier Android Chrome (60 FPS goal) | Yes |
| **Tracking lock time** | ≤ 4.0 s on a textured horizontal surface | Yes |
| **Anchor drift over 3 minutes** | Visual drift indistinguishable from casual native play | Yes |
| **Memory stability** | ≤ 256 MB WASM heap, no Safari/Chrome tab reloads across 5 rounds | Yes |
| **Input & hit accuracy** | Tap/gesture feel matches native apps without lag spikes | Yes |
| **iOS Safari experience** | Either 3rd-party SLAM passes all gates above, OR intentional clean fallback (App Clip / Quick Look / 3D WebGL preview) — never a broken camera prompt | Yes |
| **Visual parity** | Lighting, shadows, and asset crispness pass side-by-side comparison vs native app | Yes |

## Promotion Paths (Pick One After Native Beta)

### Option A — Android Chrome WebXR + iOS App Clip / Quick Look (Recommended Low-Cost Path)
- Ship native-like browser AR on Android Chrome via `WebXRSessionAdapter`.
- On iOS Safari, show an interactive 3D WebGL preview with a direct CTA to the **iOS App Clip** (instant native ARKit launch, no full install) or **AR Quick Look (`.usdz`)** preview.

### Option B — Full Cross-Browser WebAR via Commercial SLAM SDK
- Adopt a third-party browser SLAM SDK (e.g., 8th Wall) inside `Platform/Web/` behind the existing `IARSessionProvider` / `IARRaycastProvider` interfaces.
- Only worth it if business/reach demands full in-browser AR on iOS Safari and the benchmark passes all scorecard gates above.

### Option C — WebGL 3D Companion Only
- Keep AR exclusive to the native iOS & Android apps where it feels best.
- Export a fast desktop/mobile WebGL build as an interactive demo/trailer using the same `Core` + `Gameplay` code with a simulated tabletop camera rig.

## Code Changes Required When Promoting Web
Because `AntiGraAR.Core` and `AntiGraAR.Gameplay` contain zero AR Foundation references, promoting Web should only require:
1. Implementing the stubs under `apps/game-unity/Assets/_Project/Platform/Web/`.
2. Selecting those adapters inside `GameBootstrap` under `#if UNITY_WEBGL`.
3. Validating assets against the WebGL budgets in [PERFORMANCE_AND_QUALITY.md](PERFORMANCE_AND_QUALITY.md).
4. Serving the manually exported build with Brotli compression and proper MIME/COOP/COEP headers (see [../web/README.md](../web/README.md)).
