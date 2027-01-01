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
   - Enable **XR Simulation** under Standalone / PC (enables full 3D room scanning inside the Editor without physical phones!)
5. Follow the quality baseline in [../../docs/MANUAL_BUILDS.md](../../docs/MANUAL_BUILDS.md) (`IL2CPP`, `ARM64`, `Metal`/`Vulkan`, `ASTC`, URP Render Graph).
6. Run the EditMode tests via *Window > General > Test Runner > EditMode*.

## Fast PC Testing With XR Simulation (No Phone Build Needed)

Unity 6 includes **XR Simulation**, allowing you to test the complete AR environment scanning and gun mechanics right inside the Editor on your computer:
1. Go to **Window > XR > AR Foundation > XR Environment**.
2. Select a simulated room environment (e.g., Living Room or Office).
3. Connect your **Bluetooth HID gun PCB** to your computer. It pairs as a standard Bluetooth keyboard and sends key `m`.
4. Hit **Play** in Unity:
   - Unity's XR Simulation automatically scans the simulated room's floor and furniture using AR Foundation.
   - Use WASD + Mouse to move and look around the room.
   - 3D Drones spawn in 360° around you in spatial physical coordinates.
   - Pull your physical gun trigger (`m` key) to shoot down drones, test the debounce filter, and verify weak-point hits!

## Web vs Native AR Reality Check

| Target | Environment Scanning & Tracking | Physical Gun Trigger |
| --- | --- | --- |
| **iOS Native App (ARKit)** | Native Apple SLAM (detects floors, tables, walls) | Bluetooth HID keyboard (`m` key) |
| **Android Native App (ARCore)** | Native Google SLAM (detects floors, tables, walls) | Bluetooth HID keyboard (`m` key) |
| **PC Unity Editor (XR Simulation)** | Simulated 3D room environment scanning | Bluetooth HID keyboard (`m` key) |
| **Desktop Web Browser** | **No native SLAM** (camera is 2D only; cannot detect surfaces) | Web keyboard event (`m` key) |
| **Android Chrome (WebXR)** | WebXR `immersive-ar` (limited ARCore SLAM) | Web keyboard event (`m` key) |
| **iOS Safari (Web)** | **Unsupported** (Apple blocks WebXR AR in Safari) | Web keyboard event (`m` key) |

> **Conclusion:** Unity 6 is the only unified codebase that compiles to native iOS ARKit and native Android ARCore with true environment scanning, while providing XR Simulation on PC for fast zero-deploy testing.

## Assembly Graph

- `AntiGraAR.Core` → *(no dependencies)*
- `AntiGraAR.AR` → `AntiGraAR.Core`, `Unity.XR.ARFoundation`, `Unity.XR.ARSubsystems`
- `AntiGraAR.Platform` → `AntiGraAR.Core`, `Unity.InputSystem`
- `AntiGraAR.UI` → `AntiGraAR.Core`
- `AntiGraAR.Gameplay` → `AntiGraAR.Core`, `AntiGraAR.AR`, `AntiGraAR.Platform`, `AntiGraAR.UI`
- `AntiGraAR.Tests.EditMode` → `AntiGraAR.Core` (Editor only)
- `AntiGraAR.Tests.PlayMode` → `AntiGraAR.Core`, `AntiGraAR.Gameplay`

> Note: When opening inside Unity, Unity automatically generates `.meta` files for every script and `.asmdef`. Commit those `.meta` files once generated so GUID references stay stable.
