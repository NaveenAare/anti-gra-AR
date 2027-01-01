# Manual Build & Export Guide

No CI/CD pipelines are used here. Builds are produced manually from Unity 6 LTS and uploaded directly when ready.

## One-Time Unity Project Quality Baseline

Before making test builds, verify these settings inside Unity:

- **Scripting Backend:** `IL2CPP` (both iOS & Android)
- **Target Architectures:** `ARM64` only (disable `ARMv7` unless specifically needed)
- **Managed Stripping Level:** `Medium` (verify with a real device build)
- **Active Input Handling:** `Input System Package (New)`
- **Graphics API:**
  - iOS: `Metal`
  - Android: `Vulkan` (with `OpenGLES3` fallback only if targeting older GPUs)
  - Web: `WebGL 2`
- **Texture Compression:** `ASTC` default (6x6 for standard textures, 4x4 for UI/hero assets)
- **Color Space:** `Linear`
- **URP Asset:** Enable **Render Graph**, disable unused post-processing passes (bloom/motion blur/SSAO) on mobile AR
- **Development Build Toggle:** Turn **ON** only when profiling with Unity Profiler / Frame Debugger; always verify final performance and binary size with **OFF** (Release)

## iOS Build (ARKit)

1. Connect a physical iPhone (macOS + Xcode required for final signing & install).
2. Switch Build Profile to **iOS** and verify **ARKit** is checked in *Project Settings > XR Plug-in Management*.
3. Confirm `Camera Usage Description` is filled in *Player Settings > iOS*.
4. Set `Minimum iOS Version` appropriate for your ARKit feature set (e.g., iOS 15/16+).
5. Export Xcode project manually, select your signing team, build to device (`Release` for perf validation).
6. When shipping: *Product > Archive* in Xcode → upload directly to **TestFlight / App Store Connect**.

## Android Build (ARCore)

1. Switch Build Profile to **Android** and verify **ARCore** is checked in *Project Settings > XR Plug-in Management*.
2. Confirm *ARCore* requirement setting (`Required` for pure AR app; `Optional` only if offering a non-AR fallback mode).
3. Ensure `Minimum API Level` satisfies ARCore requirements and `Target API Level` matches current Google Play requirements.
4. Export `.apk` for direct device testing (`adb install -r <file>.apk`), or `.aab` (App Bundle) signed with your local keystore (never commit `.keystore`/`.jks` files).
5. When shipping: upload `.aab` manually to **Google Play Console** (Internal Testing → Production).

## Web Build (Manual — Only After Parity Gate)

1. Switch Build Profile to **Web**.
2. Enable **Brotli** compression and strip engine code.
3. Run the parity benchmark from [WEB_PARITY_STRATEGY.md](WEB_PARITY_STRATEGY.md) on real Android Chrome and iOS Safari devices.
4. Upload the exported static folder manually to any HTTPS static host (see [../web/README.md](../web/README.md) for required headers).

## Pre-Release Sanity Checklist (5 Minutes)

- [ ] `node scripts/validate-repo.mjs` passes
- [ ] Unity EditMode tests pass
- [ ] Fresh install tested on **1 real iPhone + 1 mid-tier Android device**
- [ ] Camera permission prompt, denial, and re-grant verified
- [ ] App background/resume tested during active gameplay
- [ ] 15-minute run checked for steady 60 FPS, zero GC spikes in Profiler, and safe thermals
- [ ] Release build checked with Development flags **OFF**
