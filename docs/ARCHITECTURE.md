# System Architecture

Anti-Gra AR uses a **hexagonal (ports & adapters) single-codebase architecture** inside Unity 6 LTS paired with a **pluggable mini-game hub (`IGameMode`)**. All game rules, trigger debouncing, scoring, pooling, and tuning contracts stay strictly isolated from ARKit, ARCore, HID keyboard APIs, and future WebAR SDKs.

## High-Level Component Diagram

```mermaid
flowchart TB
    subgraph Hardware["External Hardware"]
        GUN["AR Gun Mount\n(Bluetooth HID PCB, e.g. 'm')"]
    end

    subgraph Targets["Build Targets (Manual Exports)"]
        IOS["iOS App (ARKit)"]
        AND["Android App (ARCore)"]
        WEB["Web Build (WebGL / WebAR — Gated)"]
    end

    subgraph Composition["Gameplay (Hub & Composition Root)"]
        BOOT["GameBootstrap"]
        HUB["GameHubController\n(Shared AR + Gun + Audio + Pools)"]
        MODES["Pluggable IGameMode Modules:\nDrones/Zombies · Air Fruit · Target Range\nBalloon/Bottles · Future Laser-Tag"]
    end

    subgraph Core["AntiGraAR.Core (Zero AR/Platform SDK Dependencies)"]
        STATE["GameStateMachine"]
        TRIG["GunTriggerProcessor\n(Debounce + Semi/Burst/Auto)"]
        SCORE["ScoreTracker\n(Combos & Accuracy)"]
        CFG["GameConfig & GunProfile"]
        POOL["FixedPool&lt;T&gt;"]
        PORTS["Interfaces: IARSessionProvider, IARRaycastProvider,\nIARPlaneProvider, IAnchorProvider, IGunInputProvider,\nIGameMode, IHapticsService, ISaveStorage, ITelemetryService"]
    end

    subgraph UI["AntiGraAR.UI"]
        HUD["HUD / Bore-Sight Reticle / Hub Cards"]
    end

    subgraph Adapters["Thin Platform Adapters"]
        ARF["AntiGraAR.AR\n(AR Foundation 6: ARKit & ARCore)"]
        HID["AntiGraAR.Platform.Input\n(HidKeyboardGunInputAdapter)"]
        MOB["AntiGraAR.Platform.Mobile\n(Haptics, LocalFileSaveStorage)"]
        WEBSTUB["AntiGraAR.Platform.Web\n(WebXR / LocalStorage Stubs)"]
    end

    GUN --> HID
    HID --> PORTS
    HUD --> Core
    BOOT --> HUB
    HUB --> MODES
    MODES --> Core
    BOOT --> ARF
    BOOT --> HID
    BOOT --> MOB
    BOOT -. "Only when Web Gate passes" .-> WEBSTUB
    ARF --> PORTS
    MOB --> PORTS
    WEBSTUB --> PORTS
    ARF --> IOS
    ARF --> AND
    WEBSTUB -.-> WEB
```

## Assembly Dependency Rules

Unity `.asmdef` files enforce architecture boundaries at compile time — violations fail immediately in the Editor instead of rotting over time.

```mermaid
flowchart LR
    Core["AntiGraAR.Core"]
    AR["AntiGraAR.AR"]
    Platform["AntiGraAR.Platform"]
    UI["AntiGraAR.UI"]
    Gameplay["AntiGraAR.Gameplay"]
    Tests["AntiGraAR.Tests.EditMode"]

    AR --> Core
    Platform --> Core
    UI --> Core
    Gameplay --> Core
    Gameplay --> AR
    Gameplay --> Platform
    Gameplay --> UI
    Tests --> Core
```

### Hard Rules

1. **`AntiGraAR.Core` references zero external packages and zero platform assemblies.** It may use built-in `UnityEngine` value types (`Vector3`, `Quaternion`, `Pose`) so hot paths stay zero-copy and SIMD-friendly, but never `ARFoundation`, `ARKit`, `ARCore`, or Web APIs.
2. **Only `AntiGraAR.AR` talks to `Unity.XR.ARFoundation`.** Replacing AR Foundation or adding a WebAR SLAM adapter later never touches gameplay logic.
3. **Only `AntiGraAR.Platform` talks to OS/browser services** (haptics, file persistence, telemetry sinks).
4. **Only `AntiGraAR.Gameplay` wires concrete implementations to interfaces** (`GameBootstrap`). Avoid scattered singletons and static service locators.
5. **No `#if UNITY_IOS` / `#if UNITY_ANDROID` / `#if UNITY_WEBGL` inside gameplay systems.** Restrict platform directives strictly to `GameBootstrap` and `Platform/` adapters.

## Runtime AR Lifecycle & State Machine

```mermaid
stateDiagram-v2
    [*] --> Booting
    Booting --> CheckingSupport: Config loaded & pools warmed
    CheckingSupport --> ReadyToScan: Tracking supported
    CheckingSupport --> Unsupported: No AR capability
    ReadyToScan --> Scanning: Session started
    Scanning --> Placing: Valid plane hit detected
    Placing --> Playing: Anchor locked & scene spawned
    Playing --> Paused: App backgrounded / user pause
    Paused --> Scanning: Tracking lost on resume
    Paused --> Playing: Tracking still healthy
    Playing --> Scanning: Extended tracking loss
    Playing --> Ended: Round complete
    Ended --> ReadyToScan: Replay (reuses pooled entities)
    Unsupported --> [*]
```

## Core Design Principles

### 1. Deterministic Zero-Alloc Simulation Loop
- Preallocate entity pools (`FixedPool<T>`), raycast hit buffers, and plane snapshot arrays during `Booting` / `Scanning`.
- Gameplay ticks (`Update` / `FixedUpdate`) allocate **0 B/frame** of managed memory under steady state.
- Separate fixed-step physics/rules (`FixedUpdate`) from interpolated rendering & AR pose sampling (`Update` / `LateUpdate`).

### 2. Async Operations Without Legacy Coroutine Leaks
- Use Unity 6 `Awaitable` / `CancellationToken` for asynchronous AR tasks (e.g., anchor creation, availability checks, save I/O) instead of fire-and-forget coroutines.
- Every async call started in a session must cancel cleanly when leaving `Playing` or disabling the component.

### 3. Tracking-Resilient World Coordinates
- Never leave active gameplay objects floating in raw session coordinates across long sessions.
- Attach level roots to an AR anchor returned by `IAnchorProvider`, keeping gameplay physics in the **anchor's local space** so tracking drift corrections move the whole arena smoothly without breaking collisions or velocities.

### 4. Data-Driven Tuning
- Gameplay constants (session duration, spawn caps, frame-budget targets, pool sizes) live in `GameConfig`, validated against [schemas/game-config.schema.json](../schemas/game-config.schema.json).
- Tuning changes never require rewriting adapter code.

### 5. Web Readiness Without Premature Complexity
- Keep all shader, asset, and memory choices mobile-first (URP, ETC2/ASTC-friendly, low draw calls).
- Do not build Web-specific workarounds inside the core loop today; only implement the `Platform/Web` adapters once the native apps hit quality targets and the Web parity check in [WEB_PARITY_STRATEGY.md](WEB_PARITY_STRATEGY.md) passes.

## Failure Mode Handling

| Condition | Expected Behavior |
| --- | --- |
| Camera permission denied | Transition to clear explanation UI with retry/settings action; no crash or busy loop |
| ARCore not installed / outdated | Handle `NeedsInstall` gracefully via `IARSessionProvider` |
| Poor lighting / featureless wall | Prompt user to move phone slowly toward a textured surface; dim/pause placement reticle |
| Tracking lost mid-round | Freeze physics clock (`Paused`), keep anchor reference intact, auto-resume when tracking recovers |
| Thermal throttling detected | Step down optional VFX (particles, shadow distance, dynamic resolution scale) before frame drops hit input feel |
| Anchor creation fails | Fall back cleanly to retryable `Placing` state with user feedback; never leak half-spawned entities |
