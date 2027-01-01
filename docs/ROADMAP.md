# Engineering Roadmap

Focused milestones for the **Anti-Gra AR Gun Arcade** driven by trigger feel, replayable modes, and locked 60 FPS mobile performance.

## Phase 1 — Core Foundation & Gun Input Pipeline (Current)
- [x] Hexagonal single-codebase architecture (`Core` / `AR` / `Gameplay` / `Platform` / `UI`)
- [x] Pluggable `IGameMode` hub contract for unlimited mini-games
- [x] Zero-alloc core primitives (`FixedPool<T>`, `GameStateMachine`, `GunTriggerProcessor`, `ScoreTracker`)
- [x] Bluetooth HID gun profile schema (`triggerKey`, debounce, fire mode, bore-sight offset)
- [x] Design specs for all 5 game modes ([GAME_MODES.md](GAME_MODES.md))
- [ ] Initialize Unity 6 LTS project locally with AR Foundation 6.x + Input System + URP Render Graph
- [ ] Run EditMode unit tests in Unity Test Runner

## Phase 2 — Gun Feel & First Playable Modes (iOS + Android)
- [ ] Implement `ARFoundationAnchorAdapter` (`Awaitable` anchors) + shared hitscan/muzzle/tracer/SFX pools
- [ ] Build **Zero / Calibrate Sight** screen (bind trigger key + bore-sight offset)
- [ ] Build **Mode 3: Precision Target Range** (fastest validation of trigger latency & accuracy)
- [ ] Build **Mode 1 (Vertical Slice): Scout Drone Waves** (score, combos, weak points, shield pips)
- [ ] Test with real HID gun PCB on baseline iPhone + mid-tier Android (60 FPS, 0 B/frame GC, 0 double-fires)

## Phase 3 — Full Solo Arcade Variety (Hours of Replayability)
- [ ] **Mode 2: Air Fruit Blast** (parabolic arcs, pooled half-mesh juice bursts, bombs, slow-mo frenzy)
- [ ] **Mode 4A: Carnival Balloon Pop** (anchored booth, rising tiers, streak bonuses)
- [ ] **Mode 4B: Bottle Stack Knockdown** (plane-anchored table, rigidbody impulse pyramids, bonus red cans)
- [ ] Expand **Mode 1** with all 5 enemy archetypes, Wave 5 Command Boss, power-ups, and optional **Zombie skin pack**
- [ ] High-score & accuracy persistence per mode, 15-minute thermal soak, manual beta via TestFlight + Play Internal Testing

## Phase 4 — Web Evaluation (Conditional)
- [ ] Implement `Platform/Web` adapters (`WebXRSessionAdapter`, `WebLocalStorage`)
- [ ] Score against [WEB_PARITY_STRATEGY.md](WEB_PARITY_STRATEGY.md)
- [ ] Promote Web **only if** every mandatory parity gate passes

## Phase 5 — Friends AR Laser-Tag (Multiplayer PvP)
- [ ] Pick real-world friend hit-validation tier (QR/AprilTag chest marker + vision, Cloud Anchor arena, or future IR/BLE vest hardware add-on)
- [ ] Add room create/join relay, server-authoritative HP, fire-rate caps, hit-confirm chimes & victim haptics
- [ ] Stress-test outdoors & indoors with 2–4 real phones mounted on guns
