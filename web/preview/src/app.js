import { GunTriggerProcessor } from './core/gunTriggerProcessor.js';
import { ScoreTracker } from './core/scoreTracker.js';
import { SoundEngine } from './core/soundEngine.js';
import { SwarmDefenseMode } from './modes/swarmDefense.js';
import { AirFruitBlastMode } from './modes/airFruitBlast.js';
import { TargetRangeMode } from './modes/targetRange.js';
import { CarnivalArcadeMode } from './modes/carnivalArcade.js';

const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const video = document.getElementById('cameraBg');

const ui = {
  hubBtn: document.getElementById('hubBtn'),
  hubOverlay: document.getElementById('hubOverlay'),
  hudOverlay: document.getElementById('hudOverlay'),
  hudScore: document.getElementById('hudScore'),
  hudCombo: document.getElementById('hudCombo'),
  hudMetaLabel: document.getElementById('hudMetaLabel'),
  hudMeta: document.getElementById('hudMeta'),
  hudBanner: document.getElementById('hudBanner'),
  hudLives: document.getElementById('hudLives'),
  hudAcc: document.getElementById('hudAcc'),
  hudFireMode: document.getElementById('hudFireMode'),
  modeSubBar: document.getElementById('modeSubBar'),
  diagRaw: document.getElementById('diagRaw'),
  diagFired: document.getElementById('diagFired'),
  diagBounce: document.getElementById('diagBounce'),
  diagKey: document.getElementById('diagKey'),
  heroKey: document.getElementById('heroKey'),
  gunBadge: document.getElementById('gunBadge'),
  fpsBadge: document.getElementById('fpsBadge'),
  gyroBtn: document.getElementById('gyroBtn'),
  recenterBtn: document.getElementById('recenterBtn'),
  cameraBtn: document.getElementById('cameraBtn'),
  soundBtn: document.getElementById('soundBtn'),
  calibBtn: document.getElementById('calibBtn'),
  touchFireBtn: document.getElementById('touchFireBtn'),
  resultModal: document.getElementById('resultModal'),
  resModeTag: document.getElementById('resModeTag'),
  resTitle: document.getElementById('resTitle'),
  resStats: document.getElementById('resStats'),
  resReplayBtn: document.getElementById('resReplayBtn'),
  resHubBtn: document.getElementById('resHubBtn'),
  calibModal: document.getElementById('calibModal'),
  calibKeyLabel: document.getElementById('calibKeyLabel'),
  bindKeyBtn: document.getElementById('bindKeyBtn'),
  debounceSlider: document.getElementById('debounceSlider'),
  debounceVal: document.getElementById('debounceVal'),
  rpsSlider: document.getElementById('rpsSlider'),
  rpsVal: document.getElementById('rpsVal'),
  offsetXSlider: document.getElementById('offsetXSlider'),
  offsetXVal: document.getElementById('offsetXVal'),
  offsetYSlider: document.getElementById('offsetYSlider'),
  offsetYVal: document.getElementById('offsetYVal'),
  calibPulse: document.getElementById('calibPulse'),
  calibResetBtn: document.getElementById('calibResetBtn'),
  calibCloseBtn: document.getElementById('calibCloseBtn'),
};

const gunProfile = {
  triggerKey: 'm',
  debounceMs: 25,
  fireMode: 'semiAuto',
  fireRateRps: 8,
  burstCount: 3,
  offsetX: 0,
  offsetY: 0,
};

const score = new ScoreTracker(2.5);
const sound = new SoundEngine();
let trigger = new GunTriggerProcessor(0.025, 8, 'semiAuto', 3);
let tempFireMode = null;

// Shared VFX pools
const particles = [];
const popups = [];
const tracers = [];
let muzzleFlash = 0;
let recoilKick = 0;
let screenShake = 0;
let hitStopTimer = 0;

// Input state
let width = window.innerWidth;
let height = window.innerHeight;
let aimX = width * 0.5;
let aimY = height * 0.5;
let rawKeyHeld = false;
let pointerHeld = false;
let touchBtnHeld = false;
let waitingForBind = false;
let rawPressCount = 0;
let firedCount = 0;
let cameraStream = null;
let lastLaunch = null;

// Gyro AR Motion Aiming state
let isGyroActive = false;
let baseAlpha = null;
let baseBeta = null;
let currentAlpha = 0;
let currentBeta = 0;
let camShiftX = 0;
let camShiftY = 0;
let targetCamShiftX = 0;
let targetCamShiftY = 0;

const modeContext = {
  score,
  sound,
  get isGyroActive() { return isGyroActive; },
  spawnBurst(x, y, color, count = 14) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 90 + Math.random() * 260;
      particles.push({
        x, y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 40,
        r: 2.5 + Math.random() * 4,
        color,
        life: 0.42 + Math.random() * 0.35,
        maxLife: 0.77,
      });
    }
  },
  addPopup(x, y, text, color = '#fff') {
    popups.push({ x, y, text, color, life: 0.9 });
  },
  shake(amount) {
    screenShake = Math.max(screenShake, amount);
  },
  triggerHitStop(seconds) {
    hitStopTimer = Math.max(hitStopTimer, seconds);
  },
  setTemporaryFireMode(mode) {
    tempFireMode = mode;
    const effective = tempFireMode || gunProfile.fireMode;
    trigger.configureFireMode(effective, gunProfile.fireRateRps, gunProfile.burstCount);
  },
};

const modes = {
  swarm: new SwarmDefenseMode(modeContext),
  fruit: new AirFruitBlastMode(modeContext),
  range: new TargetRangeMode(modeContext),
  carnival: new CarnivalArcadeMode(modeContext),
};

let activeMode = null;

function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  width = window.innerWidth;
  height = window.innerHeight;
  canvas.width = Math.floor(width * dpr);
  canvas.height = Math.floor(height * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
window.addEventListener('resize', resize);
resize();

function getCalibratedAim() {
  const baseX = isGyroActive ? width * 0.5 : aimX;
  const baseY = isGyroActive ? height * 0.5 : aimY;
  return {
    x: baseX + gunProfile.offsetX * width,
    y: baseY + gunProfile.offsetY * height,
  };
}

function updateKeyLabels() {
  const upper = gunProfile.triggerKey.toUpperCase();
  ui.gunBadge.innerHTML = `TRIGGER: <b>${upper}</b>`;
  ui.diagKey.textContent = upper;
  ui.heroKey.textContent = upper;
  ui.calibKeyLabel.textContent = upper;
}

function launchMode(modeId, options = {}) {
  sound.unlock();
  lastLaunch = { modeId, options };
  const mode = modes[modeId];
  if (!mode) return;
  mode.configure(options);
  score.reset();
  tempFireMode = null;
  trigger.reset();
  trigger.configureFireMode(gunProfile.fireMode, gunProfile.fireRateRps, gunProfile.burstCount);
  particles.length = 0;
  popups.length = 0;
  tracers.length = 0;
  rawPressCount = 0;
  firedCount = 0;
  trigger.rejectedBounces = 0;
  activeMode = mode;
  activeMode.enter();

  ui.hubOverlay.classList.add('hidden');
  ui.resultModal.classList.add('hidden');
  ui.hudOverlay.classList.remove('hidden');
  ui.hubBtn.classList.remove('hidden');
}

function backToHub() {
  activeMode = null;
  tempFireMode = null;
  ui.hudOverlay.classList.add('hidden');
  ui.resultModal.classList.add('hidden');
  ui.hubBtn.classList.add('hidden');
  ui.hubOverlay.classList.remove('hidden');
}

function showResult(result) {
  ui.resModeTag.textContent = result.tag;
  ui.resTitle.textContent = result.title;
  ui.resStats.innerHTML = result.items
    .map(([k, v]) => `<div class="res-item"><span>${k}</span><strong>${v}</strong></div>`)
    .join('');
  ui.resultModal.classList.remove('hidden');
}

// Mode card chip selection & launch
document.querySelectorAll('.mode-card').forEach((card) => {
  card.querySelectorAll('.chip-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      card.querySelectorAll('.chip-btn').forEach((b) => b.classList.remove('selected'));
      btn.classList.add('selected');
    });
  });

  card.querySelector('.play-btn').addEventListener('click', () => {
    const modeId = card.dataset.mode;
    const selected = card.querySelector('.chip-btn.selected');
    const opts = selected ? { ...selected.dataset } : {};
    launchMode(modeId, opts);
  });
});

ui.hubBtn.addEventListener('click', backToHub);
ui.resHubBtn.addEventListener('click', backToHub);
ui.resReplayBtn.addEventListener('click', () => {
  if (lastLaunch) launchMode(lastLaunch.modeId, lastLaunch.options);
});

// Sound toggle
ui.soundBtn.addEventListener('click', () => {
  sound.unlock();
  sound.enabled = !sound.enabled;
  ui.soundBtn.classList.toggle('active', sound.enabled);
  ui.soundBtn.textContent = sound.enabled ? '🔊 SFX' : '🔇 MUTE';
});

async function enableCamera() {
  if (cameraStream) return true;
  try {
    cameraStream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: { ideal: 'environment' } },
      audio: false,
    });
    video.srcObject = cameraStream;
    video.classList.add('active');
    ui.cameraBtn.classList.add('active');
    ui.cameraBtn.textContent = '📷 LIVE AR';
    return true;
  } catch (err) {
    console.warn('Camera failed:', err);
    ui.cameraBtn.textContent = 'NO CAM';
    setTimeout(() => { ui.cameraBtn.textContent = '📷 AR CAM'; }, 1600);
    return false;
  }
}

// Camera toggle
ui.cameraBtn.addEventListener('click', async () => {
  if (cameraStream) {
    cameraStream.getTracks().forEach((t) => t.stop());
    cameraStream = null;
    video.classList.remove('active');
    ui.cameraBtn.classList.remove('active');
    ui.cameraBtn.textContent = '📷 AR CAM';
    return;
  }
  await enableCamera();
});

// Gyroscope DeviceOrientation listener
function handleOrientation(e) {
  if (e.alpha == null || e.beta == null) return;
  currentAlpha = e.alpha;
  currentBeta = e.beta;
  if (baseAlpha === null) {
    baseAlpha = currentAlpha;
    baseBeta = currentBeta;
  }

  let deltaYaw = currentAlpha - baseAlpha;
  while (deltaYaw > 180) deltaYaw -= 360;
  while (deltaYaw < -180) deltaYaw += 360;

  let deltaPitch = currentBeta - baseBeta;

  const angle = (screen.orientation && screen.orientation.angle) || window.orientation || 0;
  if (angle === 90) {
    const temp = deltaYaw;
    deltaYaw = deltaPitch;
    deltaPitch = -temp;
  } else if (angle === 270 || angle === -90) {
    const temp = deltaYaw;
    deltaYaw = -deltaPitch;
    deltaPitch = temp;
  }

  // 1 degree ≈ viewport / 55
  const pxPerDeg = Math.max(width, height) / 55;
  targetCamShiftX = deltaYaw * pxPerDeg;
  targetCamShiftY = -deltaPitch * pxPerDeg;
}

function recenterGyro() {
  baseAlpha = currentAlpha;
  baseBeta = currentBeta;
  targetCamShiftX = 0;
  targetCamShiftY = 0;
  camShiftX = 0;
  camShiftY = 0;
  sound.playHit(true);
}

ui.recenterBtn.addEventListener('click', recenterGyro);

ui.gyroBtn.addEventListener('click', async () => {
  sound.unlock();
  if (isGyroActive) {
    isGyroActive = false;
    window.removeEventListener('deviceorientation', handleOrientation, true);
    ui.gyroBtn.classList.remove('active');
    ui.gyroBtn.textContent = '🎯 GYRO AIM';
    ui.recenterBtn.classList.add('hidden');
    targetCamShiftX = 0;
    targetCamShiftY = 0;
    camShiftX = 0;
    camShiftY = 0;
    return;
  }

  if (typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function') {
    try {
      const state = await DeviceOrientationEvent.requestPermission();
      if (state !== 'granted') {
        alert('Motion permission denied. Enable motion sensors in device settings to use Gyro Aiming.');
        return;
      }
    } catch (err) {
      console.warn('Gyro request error:', err);
    }
  }

  window.addEventListener('deviceorientation', handleOrientation, true);
  isGyroActive = true;
  baseAlpha = null;
  ui.gyroBtn.classList.add('active');
  ui.gyroBtn.textContent = '🎯 GYRO ACTIVE';
  ui.recenterBtn.classList.remove('hidden');

  if (!cameraStream) {
    enableCamera();
  }
});

// Calibration modal
ui.calibBtn.addEventListener('click', () => {
  sound.unlock();
  ui.calibModal.classList.remove('hidden');
});
ui.calibCloseBtn.addEventListener('click', () => {
  waitingForBind = false;
  ui.bindKeyBtn.textContent = 'PULL / PRESS TO BIND';
  ui.calibModal.classList.add('hidden');
});
ui.bindKeyBtn.addEventListener('click', () => {
  waitingForBind = true;
  ui.bindKeyBtn.textContent = 'WAITING FOR KEY…';
});

ui.calibModal.querySelectorAll('[data-fire]').forEach((btn) => {
  btn.addEventListener('click', () => {
    ui.calibModal.querySelectorAll('[data-fire]').forEach((b) => b.classList.remove('selected'));
    btn.classList.add('selected');
    gunProfile.fireMode = btn.dataset.fire;
    trigger.configureFireMode(tempFireMode || gunProfile.fireMode, gunProfile.fireRateRps, gunProfile.burstCount);
  });
});

ui.debounceSlider.addEventListener('input', () => {
  gunProfile.debounceMs = Number(ui.debounceSlider.value);
  ui.debounceVal.textContent = String(gunProfile.debounceMs);
  trigger.setDebounceSeconds(gunProfile.debounceMs / 1000);
});
ui.rpsSlider.addEventListener('input', () => {
  gunProfile.fireRateRps = Number(ui.rpsSlider.value);
  ui.rpsVal.textContent = String(gunProfile.fireRateRps);
  trigger.configureFireMode(tempFireMode || gunProfile.fireMode, gunProfile.fireRateRps, gunProfile.burstCount);
});
ui.offsetXSlider.addEventListener('input', () => {
  gunProfile.offsetX = Number(ui.offsetXSlider.value);
  ui.offsetXVal.textContent = gunProfile.offsetX.toFixed(2);
});
ui.offsetYSlider.addEventListener('input', () => {
  gunProfile.offsetY = Number(ui.offsetYSlider.value);
  ui.offsetYVal.textContent = gunProfile.offsetY.toFixed(2);
});
ui.calibResetBtn.addEventListener('click', () => {
  gunProfile.triggerKey = 'm';
  gunProfile.debounceMs = 25;
  gunProfile.fireMode = 'semiAuto';
  gunProfile.fireRateRps = 8;
  gunProfile.offsetX = 0;
  gunProfile.offsetY = 0;
  ui.debounceSlider.value = '25';
  ui.debounceVal.textContent = '25';
  ui.rpsSlider.value = '8';
  ui.rpsVal.textContent = '8';
  ui.offsetXSlider.value = '0';
  ui.offsetXVal.textContent = '0.00';
  ui.offsetYSlider.value = '0';
  ui.offsetYVal.textContent = '0.00';
  ui.calibModal.querySelectorAll('[data-fire]').forEach((b) => {
    b.classList.toggle('selected', b.dataset.fire === 'semiAuto');
  });
  trigger = new GunTriggerProcessor(0.025, 8, 'semiAuto', 3);
  updateKeyLabels();
});

// Pointer & touch aim / trigger fallback
canvas.addEventListener('pointermove', (e) => {
  aimX = e.clientX;
  aimY = e.clientY;
});
canvas.addEventListener('pointerdown', (e) => {
  if (!activeMode || !ui.calibModal.classList.contains('hidden')) return;
  sound.unlock();
  aimX = e.clientX;
  aimY = e.clientY;
  pointerHeld = true;
  rawPressCount++;
});
window.addEventListener('pointerup', () => { pointerHeld = false; });

ui.touchFireBtn.addEventListener('pointerdown', (e) => {
  e.stopPropagation();
  sound.unlock();
  touchBtnHeld = true;
  rawPressCount++;
});
window.addEventListener('pointerup', () => { touchBtnHeld = false; });

// HID Keyboard PCB listener (ignores OS e.repeat!)
window.addEventListener('keydown', (e) => {
  const key = e.key.toLowerCase();
  if (waitingForBind) {
    e.preventDefault();
    gunProfile.triggerKey = key;
    waitingForBind = false;
    ui.bindKeyBtn.textContent = 'PULL / PRESS TO BIND';
    updateKeyLabels();
    return;
  }

  if (key === gunProfile.triggerKey) {
    e.preventDefault();
    sound.unlock();
    if (!e.repeat) {
      rawPressCount++;
      rawKeyHeld = true;
    }
  } else if (key === 'p' && activeMode) {
    backToHub();
  }
});

window.addEventListener('keyup', (e) => {
  if (e.key.toLowerCase() === gunProfile.triggerKey) {
    rawKeyHeld = false;
  }
});

// Simulated AR room backdrop (used when live camera is off)
function drawSimulatedARRoom(c, w, h, now) {
  const grad = c.createRadialGradient(w * 0.5, h * 0.42, 40, w * 0.5, h * 0.5, Math.max(w, h) * 0.72);
  grad.addColorStop(0, '#13243b');
  grad.addColorStop(0.55, '#0b1424');
  grad.addColorStop(1, '#050811');
  c.fillStyle = grad;
  c.fillRect(0, 0, w, h);

  // Subtle parallax perspective AR floor grid anchored to aim
  const px = (aimX / w - 0.5) * -45;
  const horizon = h * 0.58;
  c.strokeStyle = 'rgba(56, 232, 255, 0.14)';
  c.lineWidth = 1;

  for (let i = -8; i <= 8; i++) {
    c.beginPath();
    c.moveTo(w * 0.5 + px + i * 28, horizon);
    c.lineTo(w * 0.5 + px * 2.1 + i * 165, h + 10);
    c.stroke();
  }

  const scroll = (now * 0.08) % 1;
  for (let i = 0; i < 8; i++) {
    const t = (i + scroll) / 8;
    const y = horizon + Math.pow(t, 1.85) * (h - horizon + 20);
    c.beginPath();
    c.moveTo(0, y);
    c.lineTo(w, y);
    c.stroke();
  }

  // Horizon scanline accent
  c.strokeStyle = 'rgba(56, 232, 255, 0.25)';
  c.beginPath();
  c.moveTo(0, horizon);
  c.lineTo(w, horizon);
  c.stroke();
}

function drawReticle(c, x, y) {
  const bloom = 16 + recoilKick * 16;
  c.save();
  c.translate(x, y);

  // Outer tactical ring
  c.strokeStyle = muzzleFlash > 0 ? '#ffd166' : 'rgba(56, 232, 255, 0.9)';
  c.lineWidth = 2;
  c.beginPath();
  c.arc(0, 0, bloom, 0, Math.PI * 2);
  c.stroke();

  // Cross ticks
  const inner = 7 + recoilKick * 8;
  const outer = bloom + 9;
  c.beginPath();
  c.moveTo(-outer, 0); c.lineTo(-inner, 0);
  c.moveTo(inner, 0); c.lineTo(outer, 0);
  c.moveTo(0, -outer); c.lineTo(0, -inner);
  c.moveTo(0, inner); c.lineTo(0, outer);
  c.stroke();

  // Center bore-sight dot
  c.fillStyle = muzzleFlash > 0 ? '#fff' : '#ff4d6d';
  c.beginPath();
  c.arc(0, 0, 2.8, 0, Math.PI * 2);
  c.fill();

  // Muzzle flash burst
  if (muzzleFlash > 0) {
    c.fillStyle = `rgba(255, 224, 120, ${muzzleFlash * 0.7})`;
    c.beginPath();
    c.arc(0, 0, 26 * muzzleFlash, 0, Math.PI * 2);
    c.fill();
  }
  c.restore();
}

function drawEdgeTargetIndicators(c, enemies, shiftX, shiftY, w, h) {
  const marginX = 26;
  const marginY = 64;
  for (const e of enemies) {
    const sx = e.x + shiftX;
    const sy = e.y + shiftY;
    if (sx < marginX || sx > w - marginX || sy < marginY || sy > h - marginY) {
      const cx = w * 0.5;
      const cy = h * 0.5;
      const angle = Math.atan2(sy - cy, sx - cx);
      const edgeX = Math.min(w - marginX, Math.max(marginX, cx + Math.cos(angle) * (w * 0.44)));
      const edgeY = Math.min(h - marginY, Math.max(marginY, cy + Math.sin(angle) * (h * 0.42)));

      c.save();
      c.translate(edgeX, edgeY);
      c.rotate(angle);
      c.fillStyle = e.color || '#38e8ff';
      c.strokeStyle = '#ffffff';
      c.lineWidth = 1.5;
      c.beginPath();
      c.moveTo(12, 0);
      c.lineTo(-7, -7);
      c.lineTo(-3, 0);
      c.lineTo(-7, 7);
      c.closePath();
      c.fill();
      c.stroke();
      c.restore();
    }
  }
}

let lastTime = performance.now();
let fpsFrames = 0;
let fpsAccum = 0;

function frame(nowMs) {
  const rawDt = Math.min(0.05, (nowMs - lastTime) / 1000);
  lastTime = nowMs;
  const nowSec = nowMs / 1000;

  fpsFrames++;
  fpsAccum += rawDt;
  if (fpsAccum >= 0.5) {
    ui.fpsBadge.textContent = `${Math.round(fpsFrames / fpsAccum)} FPS`;
    fpsFrames = 0;
    fpsAccum = 0;
  }

  // Smooth camera orientation shift when gyro is active
  if (isGyroActive) {
    camShiftX += (targetCamShiftX - camShiftX) * Math.min(1, rawDt * 18);
    camShiftY += (targetCamShiftY - camShiftY) * Math.min(1, rawDt * 18);
  } else {
    camShiftX = 0;
    camShiftY = 0;
  }

  // Trigger evaluation runs even in Calibration modal for live PCB testing
  const rawHeld = rawKeyHeld || pointerHeld || touchBtnHeld;
  const didFire = trigger.evaluate(rawHeld, nowSec);

  if (!ui.calibModal.classList.contains('hidden')) {
    if (didFire) {
      sound.playShot(false);
      ui.calibPulse.textContent = 'SHOT FIRED!';
      ui.calibPulse.classList.add('fire');
      setTimeout(() => {
        ui.calibPulse.textContent = 'READY';
        ui.calibPulse.classList.remove('fire');
      }, 90);
    }
  } else if (activeMode && didFire) {
    const aim = getCalibratedAim();
    firedCount++;
    muzzleFlash = 1;
    recoilKick = 1;
    screenShake = Math.max(screenShake, 4.5);
    sound.playShot((tempFireMode || gunProfile.fireMode) === 'fullAuto');
    tracers.push({ x1: width * 0.5, y1: height + 10, x2: aim.x, y2: aim.y, life: 0.09 });

    // In Gyro AR mode, aim is on screen center, but targets live in shifted world space
    const worldAimX = aim.x - camShiftX;
    const worldAimY = aim.y - camShiftY;
    activeMode.handleShot(worldAimX, worldAimY);
  }

  // Decay feel effects
  muzzleFlash = Math.max(0, muzzleFlash - rawDt * 12);
  recoilKick = Math.max(0, recoilKick - rawDt * 9);
  screenShake = Math.max(0, screenShake - rawDt * 35);

  const simDt = hitStopTimer > 0 ? (hitStopTimer = Math.max(0, hitStopTimer - rawDt), rawDt * 0.25) : rawDt;

  // Render backdrop
  ctx.clearRect(0, 0, width, height);
  if (!cameraStream) {
    drawSimulatedARRoom(ctx, width, height, nowSec);
  } else {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.08)';
    ctx.fillRect(0, 0, width, height);
  }

  ctx.save();
  if (screenShake > 0.2) {
    ctx.translate((Math.random() - 0.5) * screenShake, (Math.random() - 0.5) * screenShake);
  }

  // Shift coordinates by camera gyro heading
  ctx.save();
  ctx.translate(camShiftX, camShiftY);

  if (activeMode && ui.resultModal.classList.contains('hidden')) {
    activeMode.tick(simDt, width, height);
    activeMode.render(ctx, width, height);

    if (activeMode.isFinished) {
      showResult(activeMode.getResult());
    }

    const hud = activeMode.getHud();
    ui.hudScore.textContent = String(score.score);
    ui.hudCombo.textContent = `x${score.comboMultiplier}`;
    ui.hudMetaLabel.textContent = hud.metaLabel;
    ui.hudMeta.textContent = hud.metaValue;
    ui.hudLives.textContent = hud.lives;
    ui.hudAcc.textContent = `${Math.round(score.accuracyPercent)}%`;
    ui.hudFireMode.textContent = (tempFireMode || gunProfile.fireMode).toUpperCase().replace('AUTO', '');
    ui.modeSubBar.textContent = hud.subBar;
    if (hud.banner) {
      ui.hudBanner.textContent = hud.banner;
      ui.hudBanner.classList.remove('hidden');
    } else {
      ui.hudBanner.classList.add('hidden');
    }
    ui.diagRaw.textContent = String(rawPressCount);
    ui.diagFired.textContent = String(firedCount);
    ui.diagBounce.textContent = String(trigger.rejectedBounces);
  }

  // Tracers
  for (let i = tracers.length - 1; i >= 0; i--) {
    const tr = tracers[i];
    tr.life -= rawDt;
    if (tr.life <= 0) { tracers.splice(i, 1); continue; }
    ctx.strokeStyle = `rgba(255, 224, 120, ${tr.life / 0.09})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(tr.x1, tr.y1);
    ctx.lineTo(tr.x2, tr.y2);
    ctx.stroke();
  }

  // Particles
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.life -= rawDt;
    if (p.life <= 0) { particles.splice(i, 1); continue; }
    p.x += p.vx * rawDt;
    p.y += p.vy * rawDt;
    p.vy += 420 * rawDt;
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  // Floating popups
  for (let i = popups.length - 1; i >= 0; i--) {
    const pop = popups[i];
    pop.life -= rawDt;
    if (pop.life <= 0) { popups.splice(i, 1); continue; }
    pop.y -= 42 * rawDt;
    ctx.globalAlpha = Math.max(0, pop.life);
    ctx.fillStyle = pop.color;
    ctx.font = '900 18px system-ui';
    ctx.textAlign = 'center';
    ctx.fillText(pop.text, pop.x, pop.y);
    ctx.globalAlpha = 1;
  }

  ctx.restore(); // restores world camShift

  // Edge tactical indicators pointing to off-screen targets
  if (isGyroActive && activeMode && activeMode.enemies) {
    drawEdgeTargetIndicators(ctx, activeMode.enemies, camShiftX, camShiftY, width, height);
  }

  ctx.restore(); // restores screenShake

  if (activeMode) {
    const aim = getCalibratedAim();
    drawReticle(ctx, aim.x, aim.y);
  }

  requestAnimationFrame(frame);
}

updateKeyLabels();
requestAnimationFrame(frame);
