# Engineering Roadmap

Focused milestones driven by code quality, AR tracking feel, and real-device performance.

## Phase 1 — Foundation & Core Architecture (Current)
- [x] Hexagonal single-codebase architecture (`Core` / `AR` / `Gameplay` / `Platform` / `UI`)
- [x] Compile-time `.asmdef` dependency enforcement
- [x] Zero-alloc core primitives (`FixedPool<T>`, `GameStateMachine`, reusable AR buffers)
- [x] Shared config & telemetry JSON schemas
- [ ] Initialize Unity 6 LTS project locally with AR Foundation 6.x + URP Render Graph
- [ ] Validate `GameStateMachine` and `FixedPool<T>` in Unity EditMode Test Runner

## Phase 2 — Vertical Slice on Real Hardware (iOS + Android)
- [ ] Implement `ARFoundationAnchorAdapter` using async `Awaitable` APIs
- [ ] Wire touch placement + visual reticle + plane scan onboarding UI
- [ ] Build the core game loop inside anchor-local coordinates (primitive colliders, pooled entities)
- [ ] Add lighting estimation + lightweight contact/blob shadows for grounded AR feel
- [ ] Profile on baseline iPhone + mid-tier Android (target: locked 60 FPS, 0 B/frame GC)

## Phase 3 — Polish, Resilience & Native Release
- [ ] Robust edge-case UX: tracking loss recovery, permission denied/retry, `NeedsInstall` for ARCore
- [ ] Audio & Core Haptics / Android haptic tuning
- [ ] 15-minute thermal soak & 10-cycle memory leak audit on both platforms
- [ ] Manual beta distribution via TestFlight + Google Play Internal Testing
- [ ] Store polish and manual public release (iOS App Store + Google Play)

## Phase 4 — Web Evaluation (Conditional)
- [ ] Implement `Platform/Web` adapters (`WebXRSessionAdapter`, `WebLocalStorage`)
- [ ] Evaluate Android Chrome WebXR + iOS Safari strategy (App Clip / Quick Look vs 3rd-party SLAM)
- [ ] Score against [WEB_PARITY_STRATEGY.md](WEB_PARITY_STRATEGY.md)
- [ ] Promote Web **only if** every mandatory parity gate passes
