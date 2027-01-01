# Gun Hardware & HID Input Architecture

Anti-Gra AR is built around a **physical AR gun mount** containing a **Bluetooth HID keyboard PCB** (for example, pressing the trigger emits character `m`, and future hardware revisions may emit additional keys for reload, weapon switch, or menu).

Because OS keyboard handling on iOS and Android was designed for typing — not rapid-fire arcade triggers — the app routes all hardware signals through a strict, zero-allocation **trigger processing pipeline**.

## Signal Flow

```mermaid
flowchart LR
    PCB["Physical Trigger Switch\n(Gun HID Keyboard PCB)"] --> BT["OS Bluetooth HID\n(e.g. key 'm')"]
    BT --> ADP["HidKeyboardGunInputAdapter\n(Unity Input System)"]
    TOUCH["On-Screen Touch Fallback\n(No-Gun / Debug Mode)"] --> ADP
    ADP --> PROC["GunTriggerProcessor\n(Debounce + Fire Mode Clock)"]
    PROC --> HUB["GameHubController\n(Bore-Sight Aim Ray + Audio/Haptics)"]
    HUB --> MODE["Active IGameMode\n(Drones / Fruits / Range / Bottles / etc.)"]
```

## Critical Real-World Quirks Handled

### 1. Trigger Switch Bounce (Double-Firing)
Cheap tactile/micro switches inside hardware guns mechanically bounce for 5–20 ms when pulled or released.
- **Fix:** `GunTriggerProcessor` enforces a configurable `debounceSeconds` window (default **0.025 s / 25 ms**) per press/release transition so one real pull produces exactly one trigger event.

### 2. OS Keyboard Auto-Repeat Is Untrusted
Holding a keyboard key causes iOS/Android to emit fake repeated key-downs at OS-specific intervals (often delayed 400 ms then repeating unevenly).
- **Fix:** Ignore OS key-repeat entirely; read true **is-pressed edge state** and drive `SemiAuto`, `Burst`, and `FullAuto` exclusively from our own deterministic `fireRateRps` clock.

### 3. Soft Keyboard Pop-Up Prevention
- Never keep a `TMP_InputField` or native text field focused during gameplay.
- Read HID keys directly through Unity's **New Input System** (`Keyboard.current`), never `Input.inputString` or hidden text boxes.

### 4. Physical-to-Screen Bore-Sight Alignment
When a phone mounts above/inside a plastic gun body, the physical front sight rarely aligns dead-center with the phone's rear camera optical axis.
- **Fix:** Expose a persisted `boreSightOffsetViewport` `(x, y)` (clamped to `[-0.15, 0.15]`) applied to every shot ray:
  `aimViewportPoint = (0.5f + offset.x, 0.5f + offset.y)`.
- Provide a 10-second **Zero / Calibrate Sight** screen where the player aligns the physical gun at a target, pulls the trigger, and locks the offset.

### 5. Configurable Multi-Revision PCB Profiles
Future hardware revisions might map trigger to a different key or add extra buttons. All mappings conform to [schemas/gun-profile.schema.json](../schemas/gun-profile.schema.json):

| Action | Default Key | Purpose |
| --- | --- | --- |
| **Trigger (Primary Fire)** | `m` | Fires active weapon / confirms calibration |
| **Reload / Alt Action** *(optional)* | `r` | Manual reload or slow-mo ability |
| **Mode / Pause** *(optional)* | `p` | Opens hub menu without reaching for the screen |
| **Next Weapon** *(optional)* | `n` | Cycles weapon / fire mode |

Include a **Bind Trigger** utility ("Pull trigger now...") so third-party or DIY Bluetooth gun controllers work out of the box too.

### 6. Touch Fallback Mode
If no HID keyboard is connected (or during quick testing without the gun mount), players can seamlessly tap an on-screen trigger zone feeding the exact same `GunTriggerProcessor`.

## Latency & Feel Targets

| Metric | Target | Notes |
| --- | --- | --- |
| **Trigger edge → muzzle flash / recoil** | **≤ 1 frame** (16.7 ms at 60 FPS) | Trigger polled at top of gameplay `Update` before hit FX |
| **Hit detection** | Hitscan primary | Instant crisp hit registration; tracer lines animate visually |
| **Audio shot feedback** | Pooled `AudioSource` voices | Pre-warmed 8–12 voices with slight pitch jitter (±4%) |
| **Recoil & hit-stop** | Camera/reticle kick + 20–40 ms target hit-stop | Never freeze the whole AR tracking camera — kick only the virtual weapon/reticle |
| **Hardware pairing check** | Live status indicator in Hub | Shows "Gun Connected" / "Tap Fallback Active" clearly |

## Hardware QA Checklist (Test With Real Gun PCB)

- [ ] Rapid-tap trigger 20 times fast on both **iPhone** and **Android** — verify 20 clean shots, 0 double-fires, 0 missed pulls.
- [ ] Hold trigger down for 3 seconds in `SemiAuto` — verify **exactly 1 shot** (no OS key repeat leak).
- [ ] Hold trigger down for 3 seconds in `FullAuto` — verify smooth even cadence matching `fireRateRps`.
- [ ] Power-cycle gun Bluetooth mid-game — verify game pauses gracefully or switches to touch fallback without crashing, and resumes automatically on reconnect.
- [ ] Verify no iOS/Android soft keyboard ever pops up during play.
