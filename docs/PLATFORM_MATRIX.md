# Platform Capability Matrix

Reality check across the three target surfaces so design decisions stay grounded in real platform limits (as of 2026–2027).

| Capability | iOS Native (ARKit / AR Foundation 6) | Android Native (ARCore / AR Foundation 6) | Android Chrome (WebXR `immersive-ar`) | iOS Safari (Web) | Desktop Browser (WebGL) |
| --- | --- | --- | --- | --- | --- |
| **6-DoF World Tracking** | Excellent (ARKit) | Good–Excellent (device dependent) | Good (ARCore-backed) | **No native WebXR** — needs 3rd-party SLAM (e.g. 8th Wall) | N/A (3D orbit/WASD preview) |
| **Plane Detection** | Horizontal + Vertical, fast | Horizontal + Vertical, slower on featureless floors | Limited hit-test + planes | Only with 3rd-party SLAM | N/A |
| **Depth / Occlusion** | Best on LiDAR; good ML depth elsewhere | Hardware/Depth API varies by phone | Experimental / uneven | Not natively available | N/A |
| **Lighting Estimation** | Environmental HDR probes | Environmental HDR / ambient | Basic | Limited | Baked / fake probes |
| **Persistent Anchors** | Yes (AR Foundation 6 / ARWorldMap) | Yes (AR Foundation 6 / Cloud Anchors opt-in) | Limited | No native API | N/A |
| **Haptics** | Core Haptics / crisp | Varies by device motor | Vibration API (basic) | Not supported in Safari | N/A |
| **Frame Stability (60 FPS)** | High, predictable thermals | Good on mid-high tier; test thermal throttling | Moderate (browser + GC overhead) | Lower (JS/WASM CV overhead) | High |
| **Instant Distribution** | TestFlight / App Store / App Clip | Play Store / APK | Direct URL (instant) | Direct URL (instant, limited AR) | Direct URL (instant) |
| **Offline Capability** | Full | Full | Cached assets only | Cached assets only | Cached assets only |

## Architectural Takeaway

- **Ship native iOS + Android from one Unity 6 codebase** — highest AR fidelity, predictable 60 FPS, real depth/occlusion, and zero browser limitations.
- **Do not compromise the native game to chase lowest-common-denominator WebAR.** Keep `Core` clean so Web plugs in cleanly later, and only launch Web AR if it clears [WEB_PARITY_STRATEGY.md](WEB_PARITY_STRATEGY.md).
- **For iOS web visitors**, decide later between:
  1. Redirecting to the native App Store / **iOS App Clip** (best AR quality, zero license fee),
  2. Interactive non-AR 3D WebGL preview + **AR Quick Look (`.usdz`)** for viewing models in space, or
  3. A commercial WebAR SLAM SDK (e.g. 8th Wall) **only if** full in-browser AR gameplay on iOS Safari justifies the cost and performance tradeoff.
