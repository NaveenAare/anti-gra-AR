const TIME_EPSILON = 1e-6;

/**
 * Exact JS mirror of Assets/_Project/Core/GunTriggerProcessor.cs
 * Filters mechanical switch bounce and ignores OS keyboard auto-repeat.
 */
export class GunTriggerProcessor {
  constructor(debounceSeconds = 0.025, fireRateRps = 8, fireMode = 'semiAuto', burstCount = 3) {
    this.debounceSeconds = Math.max(0, debounceSeconds);
    this.configureFireMode(fireMode, fireRateRps, burstCount);
    this.reset();
    this.rejectedBounces = 0;
  }

  configureFireMode(fireMode, fireRateRps, burstCount = 3) {
    this.fireMode = fireMode;
    const clampedRps = Math.min(20, Math.max(1, fireRateRps));
    this.shotIntervalSeconds = 1.0 / clampedRps;
    this.burstTargetCount = Math.min(5, Math.max(2, burstCount));
    this.burstShotsRemaining = 0;
  }

  setDebounceSeconds(debounceSeconds) {
    this.debounceSeconds = Math.max(0, debounceSeconds);
  }

  evaluate(rawPressed, nowSeconds) {
    let justPressed = false;

    if (rawPressed !== this.stablePressed) {
      if (nowSeconds - this.lastStateChangeTime + TIME_EPSILON >= this.debounceSeconds) {
        this.stablePressed = rawPressed;
        this.lastStateChangeTime = nowSeconds;
        justPressed = this.stablePressed;
      } else {
        this.rejectedBounces++;
      }
    }

    const cooldownReady = nowSeconds + TIME_EPSILON >= this.nextAllowedShotTime;

    if (this.fireMode === 'semiAuto') {
      if (justPressed && cooldownReady) {
        this.nextAllowedShotTime = nowSeconds + this.shotIntervalSeconds;
        return true;
      }
      return false;
    }

    if (this.fireMode === 'burst') {
      if (justPressed && this.burstShotsRemaining === 0 && cooldownReady) {
        this.burstShotsRemaining = this.burstTargetCount;
      }
      if (this.burstShotsRemaining > 0 && cooldownReady) {
        this.burstShotsRemaining--;
        this.nextAllowedShotTime = nowSeconds + this.shotIntervalSeconds;
        return true;
      }
      return false;
    }

    if (this.fireMode === 'fullAuto') {
      if (this.stablePressed && cooldownReady) {
        this.nextAllowedShotTime = nowSeconds + this.shotIntervalSeconds;
        return true;
      }
      return false;
    }

    return false;
  }

  reset() {
    this.stablePressed = false;
    this.burstShotsRemaining = 0;
    this.lastStateChangeTime = -Infinity;
    this.nextAllowedShotTime = -Infinity;
  }
}
