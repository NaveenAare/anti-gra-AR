# Anti-Gra AR — Cross-Platform AR Gun Arcade

Single-codebase **AR Gun Arcade** app built for an **external physical gun mount** (Bluetooth HID keyboard PCB sending trigger key signals such as `m`). Targets **native iOS (ARKit)** and **native Android (ARCore)** first, with a strict parity gate before promoting to **Web**.

> Focus: **precise code architecture, ≤ 1 frame trigger-to-muzzle feel, locked 60 FPS mobile AR performance, and hours of replayable gun mini-games**. Builds and deploys are done manually — no CI/CD pipelines.

## Game Arcade Lineup

One shared AR session, one gun calibration, pluggable **`IGameMode`** modules:

| Mode | Concept | Priority |
| --- | --- | --- |
| **Swarm Defense** | Solo 360° waves of Rogue Drones (swappable Zombie skin), weak points, combos, bosses, power-ups | MVP #1 |
| **Air Fruit Blast** | Shoot parabolic 3D fruits mid-air ("Fruit Ninja" with a gun), avoid bombs, slow-mo frenzy | MVP #2 |
| **Precision Target Range** | Anchored shooting rings/bullseyes, flick rush, moving rail drills, shot-group stats | MVP #3 |
| **Carnival Arcade** | Rising Balloon Pop + anchored **physics Bottle Stack knockdown** | MVP #4 |
| **Friends AR Laser-Tag** | Room-based multiplayer PvP shooting real friends & reducing their HP | Phase 5 (post solo polish) |

Full specs: [docs/GAME_MODES.md](docs/GAME_MODES.md) · Hardware gun HID design: [docs/GUN_HARDWARE_AND_INPUT.md](docs/GUN_HARDWARE_AND_INPUT.md)

## Stack Choice

| Layer | Technology | Why |
| --- | --- | --- |
| **Game Engine** | Unity 6 LTS + URP (Render Graph) | Single C# codebase compiling natively to iOS & Android with mature 3D physics, audio, and profiling |
| **AR Layer** | AR Foundation 6.x (`ARKit` + `ARCore`) | Unified tracking, plane anchoring, async `Awaitable` anchors, XR Simulation |
| **Gun Input** | Unity Input System + `GunTriggerProcessor` | Captures Bluetooth HID keystrokes (e.g. `m`) without soft-keyboard popups, adds debounce + Semi/Burst/FullAuto + bore-sight offset |
| **Web (Phase 4)** | Unity WebGL + WebXR / WebAR adapter | Deferred behind [WEB_PARITY_STRATEGY.md](docs/WEB_PARITY_STRATEGY.md) |

## Repository Layout

```text
anti-gra-AR/
├── docs/
│   ├── ARCHITECTURE.md               # Hexagonal single-codebase + pluggable IGameMode hub
│   ├── GUN_HARDWARE_AND_INPUT.md     # HID PCB trigger pipeline, debounce, bore-sight calibration
│   ├── GAME_MODES.md                 # Full game design specs for all 5 AR Gun modes
│   ├── PERFORMANCE_AND_QUALITY.md    # 60 FPS budgets, zero-alloc rules, trigger latency & QA gates
│   ├── PLATFORM_MATRIX.md            # iOS ARKit vs Android ARCore vs Web capability matrix
│   ├── WEB_PARITY_STRATEGY.md        # Go/No-Go gate before shipping Web AR
│   ├── MANUAL_BUILDS.md              # Concise manual build/export checklists
│   ├── ROADMAP.md                    # Engineering milestones
│   └── adr/                          # Architecture Decision Records
├── apps/
│   └── game-unity/
│       ├── Packages/manifest.template.json
│       └── Assets/_Project/
│           ├── Core/                 # Pure state, pooling, GunTriggerProcessor, ScoreTracker, ports
│           ├── AR/                   # AR Foundation 6 adapters (zero-alloc buffers)
│           ├── Gameplay/             # GameBootstrap + GameHubController (mode switcher)
│           ├── Platform/             # HID keyboard gun adapter, mobile services, Web stubs
│           ├── UI/                   # HUD / crosshair / hub cards assembly boundary
│           └── Tests/                # EditMode unit tests (state, pool, trigger, scoring)
├── web/                              # Manual WebGL/WebAR hosting notes
├── schemas/                          # JSON schemas (game config, gun profile, telemetry)
└── scripts/
    └── validate-repo.mjs             # Local zero-dependency repo sanity validator
```

## Quick Start

1. Read [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md), [docs/GUN_HARDWARE_AND_INPUT.md](docs/GUN_HARDWARE_AND_INPUT.md), and [docs/GAME_MODES.md](docs/GAME_MODES.md).
2. Follow [apps/game-unity/README.md](apps/game-unity/README.md) to open the blueprint in Unity 6 LTS with AR Foundation 6.x and Input System.
3. Run the local structure check anytime (requires Node):
   ```bash
   node scripts/validate-repo.mjs
   ```
4. Export and test manually on physical iOS and Android devices paired with your HID gun PCB (see [docs/MANUAL_BUILDS.md](docs/MANUAL_BUILDS.md)).
