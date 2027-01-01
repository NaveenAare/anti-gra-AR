# ADR 0002: Hexagonal AR Adapters & Compile-Time Assembly Boundaries

- **Status:** Accepted
- **Date:** 2027-01-01

## Context
AR SDKs evolve rapidly (ARKit, ARCore, AR Foundation major versions, and potential WebXR or third-party WebAR SLAM SDKs). If gameplay scripts directly call `ARRaycastManager`, `ARPlaneManager`, or platform-specific APIs, porting to Web or swapping an AR subsystem becomes a rewrite and introduces hidden allocations and `#if` clutter.

## Decision
Isolate all AR and OS integrations behind narrow interfaces in `AntiGraAR.Core`, enforced by Unity `.asmdef` assembly definitions:
- `AntiGraAR.Core` holds zero references to AR Foundation, ARKit, ARCore, or Web packages.
- `AntiGraAR.AR` implements AR interfaces with reusable preallocated buffers (zero per-frame GC).
- `AntiGraAR.Platform` isolates haptics, local storage, and telemetry sinks.
- `AntiGraAR.Gameplay` acts as the single composition root (`GameBootstrap`).

## Consequences
- **Pros:** Pure game logic is unit-testable in EditMode without physical devices; switching AR backends (e.g., adding WebXR later) leaves gameplay code untouched; zero-allocation boundaries are easy to audit.
- **Cons:** Small upfront boilerplate for interfaces and adapter wrappers (minimal runtime overhead since calls happen once per system/event, not per entity).
