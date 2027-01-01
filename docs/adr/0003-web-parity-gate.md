# ADR 0003: Defer Web AR Behind a Strict Quality Parity Gate

- **Status:** Accepted
- **Date:** 2027-01-01

## Context
The goal is to ship on Web **only if it works as great as the native apps**. As of 2026–2027, Android Chrome supports WebXR `immersive-ar`, whereas **iOS/iPadOS Safari still lacks native WebXR support**.

## Decision
Treat native **iOS + Android** as the sole launch targets and keep **Web** behind the explicit Go/No-Go scorecard in [../WEB_PARITY_STRATEGY.md](../WEB_PARITY_STRATEGY.md). Provide clean stubs under `Platform/Web/` now, without adding Web-specific compromises or commercial SDK lock-in before the native game proves itself.

## Consequences
- **Pros:** Zero diluted visuals, tracking compromises, or wasted licensing spend during native MVP/beta; crisp path to evaluate Android Chrome WebXR + iOS App Clip/Quick Look vs. a commercial WebAR SLAM SDK later.
- **Cons:** No instant browser link at initial mobile launch (can optionally ship a non-AR WebGL 3D trailer/preview earlier if desired).
