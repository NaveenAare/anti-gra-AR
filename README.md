# Anti-Gra AR

Single-codebase cross-platform AR game targeting **native iOS (ARKit)** and **native Android (ARCore)** first, with a clean promotion path to **Web** once web AR quality matches the native apps.

> Focus: **precise code architecture, deterministic runtime quality, and locked 60 FPS mobile AR performance**. Builds and deployments are done manually — no CI/CD pipelines.

## Stack Choice

| Layer | Technology | Why |
| --- | --- | --- |
| **Game Engine** | Unity 6 LTS + URP (Render Graph) | Single C# codebase compiling natively to iOS & Android with mature mobile 3D rendering, physics, audio, and profiling |
| **AR Layer** | AR Foundation 6.x (`ARKit` + `ARCore`) | Unified API over Apple ARKit and Google ARCore, async `Awaitable` anchors, persistent anchors, XR Simulation |
| **Input** | Unity Input System (`TrackedPoseDriver`) | Unified touch + AR pose input across mobile and desktop preview |
| **Web (Phase 4)** | Unity WebGL + WebXR / WebAR adapter | Deferred behind a strict parity gate (see [WEB_PARITY_STRATEGY.md](docs/WEB_PARITY_STRATEGY.md)) |

## Repository Layout

```text
anti-gra-AR/
├── docs/
│   ├── ARCHITECTURE.md               # Layered hexagonal architecture & assembly rules
│   ├── PERFORMANCE_AND_QUALITY.md    # 60 FPS budgets, zero-alloc rules, profiling & QA gates
│   ├── PLATFORM_MATRIX.md            # iOS ARKit vs Android ARCore vs Web capability matrix
│   ├── WEB_PARITY_STRATEGY.md        # Go/No-Go gate before shipping Web AR
│   ├── MANUAL_BUILDS.md              # Concise manual build/export checklists
│   ├── ROADMAP.md                    # Engineering milestones
│   └── adr/                          # Architecture Decision Records
├── apps/
│   └── game-unity/
│       ├── Packages/manifest.template.json
│       └── Assets/_Project/
│           ├── Core/                 # Pure game state, config, pooling, AR/platform interfaces
│           ├── AR/                   # AR Foundation 6 adapters (zero-alloc buffers)
│           ├── Gameplay/             # Composition root & game loop wiring
│           ├── Platform/             # Thin mobile & Web stub implementations
│           ├── UI/                   # HUD / menus assembly boundary
│           └── Tests/                # EditMode & PlayMode test assemblies
├── web/                              # Manual WebGL/WebAR hosting notes & parity checks
├── schemas/                          # Shared JSON schemas (config & telemetry)
└── scripts/
    └── validate-repo.mjs             # Local zero-dependency repo sanity validator
```

## Quick Start

1. Read [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) and [docs/PERFORMANCE_AND_QUALITY.md](docs/PERFORMANCE_AND_QUALITY.md) first.
2. Follow [apps/game-unity/README.md](apps/game-unity/README.md) to initialize the Unity 6 LTS project and pin AR Foundation 6.x packages from `manifest.template.json`.
3. Test locally inside the Unity Editor using **AR Foundation XR Simulation**, then deploy manually to physical iOS and Android devices (see [docs/MANUAL_BUILDS.md](docs/MANUAL_BUILDS.md)).
4. Run the local structure check anytime (requires Node):
   ```bash
   node scripts/validate-repo.mjs
   ```

## Platform Status

| Target | Tracking Backend | Status |
| --- | --- | --- |
| **iOS App** | ARKit via AR Foundation 6 | Primary target |
| **Android App** | ARCore via AR Foundation 6 | Primary target |
| **Android Chrome Web** | WebXR (`immersive-ar`) | Gated by [Web Parity Strategy](docs/WEB_PARITY_STRATEGY.md) |
| **iOS Safari Web** | No native WebXR in 2026 | Requires 3rd-party SLAM SDK (e.g. 8th Wall) or Quick Look / App Clip fallback |
| **Desktop Web** | WebGL 3D preview | Optional non-AR companion build |
