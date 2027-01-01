# Performance & Code Quality Standards

This project targets **locked 60 FPS mobile AR** on mid-tier iOS and Android devices with **stable thermals, crisp tracking feel, and zero GC stutter**. Performance is a design constraint, not a final polish pass.

## 1. Frame Budget (60 FPS Target = 16.67 ms/frame)

AR camera passthrough, SLAM tracking, and thermal headroom already consume a large slice of the mobile budget before game code runs. Budget aggressively:

| Subsystem | Max Budget / Frame | Notes |
| --- | --- | --- |
| **AR Camera & Tracking (OS/ARKit/ARCore)** | ~3.5–5.0 ms | Outside our code; minimize extra CPU readbacks (`ARCameraManager` CPU images off unless needed) |
| **Gameplay & Physics (`FixedUpdate` + `Update`)** | **≤ 2.5 ms** | Fixed timestep `1/60s` (`0.0167s`) or `1/50s`, cap `maxDeltaTime` to `0.05s` |
| **UI Layout & HUD Updates** | **≤ 0.5 ms** | No per-frame string formatting or layout rebuilds |
| **Rendering Submission + GPU (URP Render Graph)** | **≤ 6.5 ms** | Leave ~2–3 ms headroom for thermal stability on 10+ minute sessions |
| **Managed GC Allocations (Steady State)** | **0 B/frame** | Zero boxing, zero LINQ, zero closures, zero `new List<>` in ticks |

> If a device cannot sustain 60 FPS thermally, gracefully drop optional visual fidelity (dynamic resolution scale, particle density, shadow distance) before letting frame pacing collapse.

## 2. Hard Scene & Rendering Budgets

| Metric | Mobile Target (60 FPS) | WebGL/WebAR Target |
| --- | --- | --- |
| **Draw calls / batches** | ≤ 80 (aim ≤ 50) | ≤ 60 |
| **SetPass calls** | ≤ 25 | ≤ 20 |
| **Visible triangles** | ≤ 100k | ≤ 60k |
| **Active realtime shadows** | 1 directional light max (blob/contact shadows preferred in AR) | Blob shadows preferred |
| **Texture compression** | ASTC 6x6 (iOS & modern Android) | Basis / KTX2 / ASTC fallback |
| **Texture size cap** | 1024px standard, 2048px hero atlases only | 512–1024px |
| **Shaders** | URP Simple Lit / custom mobile HLSL (half precision where safe) | Same, minimal variants |
| **Active physics rigidbodies** | ≤ 40 awake | ≤ 25 awake |
| **App memory footprint** | ≤ 350 MB resident on mobile | ≤ 256 MB WASM heap |
| **Cold start to interactive AR** | ≤ 3.5 s | ≤ 5.0 s (compressed build) |

## 3. Code Precision Rules (C# / Unity 6)

### Zero-Allocation Hot Paths
- **Banned in `Update`, `FixedUpdate`, `LateUpdate`, and AR callbacks:**
  - `LINQ` (`System.Linq`)
  - String interpolation / concatenation (`$"Score: {score}"`) — update UI only when value changes, or use preallocated `char[]` / `StringBuilder`
  - `GetComponent<T>()`, `FindObjectOfType<T>()`, `Camera.main` — cache references once in `Awake` or inject via `GameBootstrap`
  - Lambdas/closures capturing local variables
  - Allocating `List<T>`, arrays, or `WaitForSeconds` every event/frame — reuse buffers (`_hits.Clear()`) and pools (`FixedPool<T>`)
- **Prefer `struct` DTOs** and `ReadOnlySpan<T>` / `IReadOnlyList<T>` over copying lists across adapter boundaries.
- **Pass `CancellationToken`** into all `Awaitable` / async calls; guard against destroyed objects before touching `Transform` or UI.

### Architecture & Readability Discipline
- **Small, cohesive classes:** one clear responsibility per file, target < 250 lines.
- **Explicit invariants:** validate config bounds and pool capacities at startup; fail loudly in Editor/Development builds, degrade safely in Release builds.
- **No magic numbers:** tune via `GameConfig` / `ScriptableObject` assets validated against [schemas/game-config.schema.json](../schemas/game-config.schema.json).
- **Avoid `SendMessage`, reflection, and runtime string lookups** (`Animator.StringToHash` cached as `static readonly int`).
- **Keep physics honest:** always manipulate `Rigidbody` in `FixedUpdate`; keep colliders primitive (Sphere, Box, Capsule) — never high-poly `MeshCollider` on moving objects.

### AR-Specific Quality Rules
- **Disable unused AR subsystems:** if the game only needs horizontal planes, do not enable vertical planes, face tracking, body tracking, or raw CPU camera image access.
- **Throttle plane/UI churn:** process plane additions/updates/removals from AR Foundation events (not polling every frame) and hide debug plane meshes once gameplay starts.
- **Anchor-relative physics:** spawn gameplay worlds as children of the locked AR anchor so tracking drift corrections don't jitter physics bodies.
- **Occlusion discipline:** enable environment depth/occlusion only on devices where hardware depth or fast estimation keeps frame time inside budget; offer a quality toggle for low-end Android devices.
- **Touch accuracy:** use Unity Input System with a small hit-radius forgiveness around interactive targets so taps feel reliable while moving a phone in AR.
- **Gun trigger latency:** read HID keyboard trigger edge state at the start of `Update` through `GunTriggerProcessor` (ignoring OS key-repeat), trigger muzzle flash/recoil in **≤ 1 frame**, and pre-warm 8–12 pooled `AudioSource` voices for rapid-fire SFX without audio drop or GC spikes.
- **Thermal hygiene:** cap `Application.targetFrameRate = 60`, disable `Screen.sleepTimeout` only while in active AR session (restore on pause/end), and test 15-minute continuous sessions on physical devices.

## 4. Profiling & Quality Verification Gates

Run these manually on **real devices** (never judge performance from the Unity Editor alone):

| Gate | Tool | Pass Criteria |
| --- | --- | --- |
| **1. Unit logic** | Unity Test Runner (EditMode) | 100% pass for state machine, pool, config invariants |
| **2. Repo structure** | `node scripts/validate-repo.mjs` | Zero broken links, valid JSON schemas, clean `.asmdef` boundaries |
| **3. Frame & GC profile** | Unity Profiler (USB Development Build) | Steady 60 FPS, `GC.Alloc = 0 B` in steady-state gameplay frames |
| **4. GPU & Shader check** | Frame Debugger + Xcode GPU Capture / Android GPU Inspector | Draw calls ≤ 80, no unexpected render target blits or full-screen overdraw spikes |
| **5. Memory check** | Unity Memory Profiler | Zero unbounded growth across 10 consecutive `Playing → Ended → ReadyToScan` cycles |
| **6. Thermal soak** | Physical iPhone + mid-tier Android (15 min) | No hard crash, no severe dim/throttle, tracking stays responsive |
| **7. Real-world AR QA** | Bright room, dim room, glossy table, textured floor, walking around anchor | Placement lock within ~2–3 s, clear recovery prompts on tracking loss |
| **8. Edge interrupts** | App backgrounding, incoming call, screen lock, permission revoked & re-granted | Clean pause/resume without frozen physics or black camera |

## 5. Recommended Reference Devices

Keep at least two real test tiers before calling a milestone done:
- **iOS baseline:** older non-Pro iPhone (e.g., iPhone 12/13 class, no LiDAR required) + optional Pro device (LiDAR) to verify both depth modes.
- **Android baseline:** mid-tier Snapdragon/Dimensity ARCore-supported device (not only a flagship) — ARCore performance varies far more across Android hardware than iOS.
