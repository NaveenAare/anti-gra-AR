# ADR 0001: Unity 6 LTS + AR Foundation 6 as the Single Codebase

- **Status:** Accepted
- **Date:** 2027-01-01

## Context
We want one codebase that compiles into two high-performance native AR apps (**iOS** and **Android**), with a realistic option to bring the experience to **Web** later if web AR quality matches the native apps. Code precision, 60 FPS performance, and tracking quality matter more than tooling complexity.

## Decision
Use **Unity 6 LTS** with **URP (Render Graph)** and **AR Foundation 6.x** (`com.unity.xr.arkit` + `com.unity.xr.arcore`).

## Alternatives Considered
- **Godot 4:** Great open-source engine, but ARKit/ARCore plugin maturity and ecosystem tooling still lag AR Foundation 6 for production mobile AR.
- **Web-first (Three.js / PlayCanvas + Capacitor):** Best instant web reach, but **iOS Safari lacks native WebXR AR**, forcing either a paid 3rd-party SLAM SDK or custom native ARKit bridges anyway, with higher browser GC/thermal overhead.
- **React Native (ViroReact) / Flutter (`ar_flutter_plugin`):** Viable for lightweight AR utilities, weaker for 60 FPS 3D physics, shaders, profiling, and game loop ergonomics.

## Consequences
- **Pros:** Best-in-class ARKit & ARCore parity from one C# codebase; mature Unity Profiler, Frame Debugger, Memory Profiler; async `Awaitable` anchor APIs; Editor XR Simulation speeds iteration.
- **Cons:** Unity Editor license/build size considerations; native WebGL/WebAR requires an adapter layer later (addressed by ADR 0002 & ADR 0003).
