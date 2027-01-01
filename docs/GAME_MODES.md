# AR Gun Arcade — Game Modes Design Specification

Anti-Gra AR is a **multi-game AR Gun Arcade Hub**: one AR session, one gun calibration, one shared pool of VFX/audio/UI, and pluggable **`IGameMode` modules** so players can jump between totally different games for hours.

## Shared Core Arcade Loop (All Modes)

- **Instant entry:** Hub shows big high-contrast arcade cards; players can select with **touch OR aim + pull trigger** right inside AR.
- **Persistent stats per mode:** Best score, max combo, accuracy %, best wave/time saved atomically via `ISaveStorage`.
- **Shared Gun Feel:** Bore-sight-aligned hitscan raycaster, muzzle flash pool, tracer pool, pooled pitched SFX, reticle bloom & recoil kick.
- **Zero-reload switching:** `GameHubController` cleanly calls `Exit()` → resets pools → `Enter()` on the next mode while keeping AR tracking warm.

---

## Mode 1 — Swarm Defense (Incoming Drones / Zombies) *(MVP Priority #1)*

**Fantasy:** Enemies spawn in 360° around the player in real space and close in. Shoot them down before they breach your perimeter shield.

> The wave system is theme-swappable via config/prefabs — ship **Rogue Drones** first (clean silhouettes, crisp weak-point cores, cheap mobile shaders), with **AR Zombies** as an alternate skin/pack sharing the exact same AI & hitbox code.

### Enemy Archetypes
| Archetype | HP | Speed | Behavior | Points | Weak Point |
| --- | --- | --- | --- | --- | --- |
| **Scout Drone** | 1 | Fast | Straight weave approach | 100 | Glowing core (`2x`) |
| **Striker Drone** | 2 | Medium | Strafe-stops, telegraph flash before shot | 200 | Eye lens (`2x`) |
| **Shielded Heavy** | 5 | Slow | Front shield absorbs body shots; flank or crack core | 400 | Top vent / core (`2.5x`) |
| **Swarm Mini** | 1 | Very fast | Tight clusters of 4–6; rewards rapid fire/burst | 50 | Body |
| **Command Boss** | 20–40 | Hover | Every 5th wave; 3 glowing weak nodes to break | 1500 | Nodes (`3x`) |

### Wave Progression (Endless Escalating Structure)
- **Wave 1–2 (Onboarding):** Slow Scouts in front 120° arc so players learn aim + trigger rhythm immediately.
- **Wave 3–4 (Spatial Awareness):** Widens to 240°–360° with directional edge-arrows + subtle spatial audio cues so players turn physically with the gun.
- **Wave 5 (Boss Gate):** Command Boss + light Swarm adds; drops **Full Shield Repair** on clear.
- **Wave 6+ (Loop Escalation):** Speed +8%/wave, HP scaling every 3 waves, mixed formations, faster telegraph windows.

### Scoring & Combo Rules
- Base points × **weak-point multiplier (`2x`/`3x`)** × **combo multiplier (`1x` → `2x` → `3x` → `5x`)**.
- Combo increments on every hit within **2.5 s**; resets on timer expiry or missing 2 consecutive shots in Precision bonuses.
- **Power-up orbs** (shoot to collect!): `Overdrive` (FullAuto rapid fire 8 s), `EMP Blast` (stuns/damages nearby wave), `Shield +1`, `Slow-Mo` (0.45× enemy speed 5 s).
- **Win/Loss:** 3–5 Shield pips; breach/enemy hit costs 1 pip with brief red vignette + invulnerability window (1.2 s).

---

## Mode 2 — Air Fruit Blast ("Fruit Ninja With a Gun") *(MVP Priority #2)*

**Fantasy:** Fresh 3D fruits launch along crisp parabolic arcs right in front of you in AR space. Blast them mid-air for juicy combos — **never shoot the spiked bombs!**

### Core Mechanics
- **Launch Zone:** Virtual launcher anchored ~2.0–3.2 m ahead of the player inside a comfortable 70° front arc (safe to play seated or standing!).
- **Fruits:** Watermelon (big, 2-piece burst), Orange, Apple, Pineapple, Golden Starfruit (`5x` rare bonus).
- **Hazards:** Black Fuse Bomb (red spark telegraph) — shooting costs 1 life / instant end in Arcade.
- **Specials:**
  - `Freeze Berry`: 5 s slow-motion for massive multi-fruit trick shots.
  - `Frenzy Melons`: Rapid-fire bonus volley where every shot bursts confetti/juice.
- **Scoring:** 100 base/fruit; **Chain Combo** bonus when blasting 3+ fruits within **1.2 s** (`+100 × chain`).
- **Juice & Performance:** Pre-pooled half-mesh bursts + single-sheet juice splash billboards (zero runtime mesh slicing / zero GC).
- **Sub-modes:** `Classic` (3 misses allowed, bomb = game over) and `Zen 60s` (no bombs, pure high-score speed blasting).

---

## Mode 3 — Precision Target Range (Anchored) *(MVP Priority #3)*

**Fantasy:** Anchor a crisp shooting range directly onto a real wall or open space ahead of you, test raw aim accuracy, and chase personal bests with the physical gun.

### Sub-Drills
1. **Bullseye Classic (10 Shots):** Concentric rings (`10 / 8 / 6 / 4 / 2`), zero time pressure — measures pure bore-sight precision & tightest grouping.
2. **Flick Rush (30 s):** One glowing circle pops at a random offset at a time; hit immediately to spawn the next. Rewards speed + zero wasted shots.
3. **Moving Rail Targets (45 s):** Horizontal/pendulum rail targets at varied distances (2 m, 3.5 m, 5 m) with pop-up penalty hostages (don't shoot!).
- **Stats Shown After Run:** Total score, accuracy %, avg reaction time (`ms`), bullseye count, mean shot-group radius (`cm`).

---

## Mode 4 — Carnival Arcade (Balloon Pop & Bottle Stack) *(MVP Priority #4)*

Two classic fairground favorites built on the same anchored booth frame:

### 4A. Rising Balloon Pop
- Multi-tier colorful balloons drift upward with gentle wind sway inside an anchored carnival arch.
- Color-coded scoring: Red (`50`), Blue (`75`), Gold Fast Runner (`250`), Black Penalty (`-150` / breaks combo).
- **Streak bonus:** Clear 5 in a row without a miss for rapid bonus balloons.
- Lightweight shader-animated squash/stretch + pooled latex pop particles + snappy pop audio.

### 4B. Bottle Stack Knockdown (Physics)
- Anchor a shelf/crate table onto a real **horizontal plane** (table or floor!).
- Pyramids of bottles, tin cans, and exploding red bonus cans stack neatly with primitive capsule/box colliders (awake ≤ 25 rigidbodies).
- Shooting applies a **realistic hit impulse** at the exact ray impact point + upward spin torque so stacks tumble, clatter, and chain-collapse!
- **Limited ammo rounds:** Clear the full stack in as few shots as possible for a **3-Star** rating (shoot bonus TNT/red can for dramatic chain knockdowns).

---

## Mode 5 — Friends AR Laser-Tag (Multiplayer) *(Phase 5 — Post Solo Polish)*

**Fantasy:** Create/join a room with friends in the same physical area, point your real AR gun at them, fire, and drop their HP in real time!

### Honest Technical Architecture (Harder Than Solo — Do After Modes 1–4)
Hit detection on a **real moving human** cannot rely on raw phone GPS (±3–5 m error). Plan a realistic tiered solution:

1. **Networking / Rooms:** Lightweight real-time relay (e.g., Unity Netcode for GameObjects + Relay, or Photon Fusion) — handles room codes, HP sync, hit confirmation, match timer, kill feed.
2. **Player Detection & Hit Validation (Pick Based on Budget):**
   - **Option A — Vision Silhouette + QR/Color Jersey Marker (Best Accuracy / Zero Extra Hardware):** Detect friend torso using lightweight on-device person detection / ARKit Body Tracking (iOS) or simple printed/wearable chest tag (AprilTag/QR/high-contrast jersey). Center aim ray inside target bounding box = candidate hit, verified against server timestamp + friend ID.
   - **Option B — Shared World Anchor + Player Position Sync:** Calibrate everyone to one starting anchor / Cloud Anchor (works indoors for small arenas).
   - **Option C — Physical IR / BLE Beacon Vest Add-on (Hardware Synergy!):** Since you are already building hardware, a tiny IR receiver badge/headband in the future gives arcade-grade zero-latency outdoor laser-tag hits synced over BLE to the app.
3. **Anti-Cheat / UX Basics:** Server-authoritative HP, fire-rate caps, 1.0 s spawn shield, audio hit-confirm chime on shooter + phone vibration/screen flash on victim.

---

## Recommended Build Order

1. **Mode 3 (Target Range)** *or* **Mode 1 (Scout Drones)** first — fastest way to validate gun trigger latency, bore-sight offset, and 60 FPS hitscan feel on real devices.
2. **Mode 2 (Air Fruit Blast)** — huge viral/demo appeal; proves pooled VFX + combos.
3. **Mode 4 (Balloon Pop + Bottle Stack)** — showcases plane anchoring + real physics knockdowns.
4. **Mode 1 Full Polish** — all 5 enemy archetypes, boss wave, Zombie theme pack, power-ups.
5. **Mode 5 (Multiplayer Laser-Tag)** — tackle once solo gun feel, retention, and hardware ergonomics are rock-solid.
