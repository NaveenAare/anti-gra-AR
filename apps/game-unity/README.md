# Unity 6 LTS Project Blueprint (`apps/game-unity`)

This folder holds the **architecture skeleton** — clean `.asmdef` assembly boundaries, zero-allocation Core primitives, AR Foundation 6 adapter contracts, and EditMode tests.

It intentionally omits generated Unity binary folders (`Library/`, `Temp/`, `ProjectSettings/`).

## Bootstrap Steps in Unity Hub

1. Install **Unity 6 LTS** with build modules:
   - **iOS Build Support** (on macOS for final Xcode signing)
   - **Android Build Support** (SDK, NDK, OpenJDK included)
   - *(Optional later)* **Web Build Support**
2. Create a new **Universal 3D (URP)** project pointing to a local workspace (or merge `Assets/_Project/` into this directory).
3. Install these packages via *Window > Package Manager* (see [`Packages/manifest.template.json`](Packages/manifest.template.json)):
   - `com.unity.xr.arfoundation` (`6.x`, matching your Unity 6 LTS release)
   - `com.unity.xr.arkit` (`6.x`)
   - `com.unity.xr.arcore` (`6.x`)
   - `com.unity.xr.management` (`4.7.x`)
   - `com.unity.inputsystem`
   - `com.unity.test-framework`
4. Configure *Project Settings > XR Plug-in Management*:
   - Enable **ARKit** under iOS
   - Enable **ARCore** under Android
   - *(Recommended for fast iteration)* Enable **XR Simulation** under Standalone/Editor
5. Follow the quality baseline in [../../docs/MANUAL_BUILDS.md](../../docs/MANUAL_BUILDS.md) (`IL2CPP`, `ARM64`, `Metal`/`Vulkan`, `ASTC`, URP Render Graph).
6. Run the EditMode tests via *Window > General > Test Runner > EditMode*.

## Assembly Graph

- `AntiGraAR.Core` → *(no dependencies)*
- `AntiGraAR.AR` → `AntiGraAR.Core`, `Unity.XR.ARFoundation`, `Unity.XR.ARSubsystems`
- `AntiGraAR.Platform` → `AntiGraAR.Core`, `Unity.InputSystem`
- `AntiGraAR.UI` → `AntiGraAR.Core`
- `AntiGraAR.Gameplay` → `AntiGraAR.Core`, `AntiGraAR.AR`, `AntiGraAR.Platform`, `AntiGraAR.UI`
- `AntiGraAR.Tests.EditMode` → `AntiGraAR.Core` (Editor only)
- `AntiGraAR.Tests.PlayMode` → `AntiGraAR.Core`, `AntiGraAR.Gameplay`

> Note: When opening inside Unity, Unity automatically generates `.meta` files for every script and `.asmdef`. Commit those `.meta` files once generated so GUID references stay stable.
