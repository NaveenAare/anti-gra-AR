/**
 * Exact JS mirror of Assets/_Project/Core/Modes/ScoreTracker.cs
 */
export class ScoreTracker {
  constructor(comboWindowSeconds = 2.5) {
    this.comboWindowSeconds = comboWindowSeconds > 0.1 ? comboWindowSeconds : 2.5;
    this.reset();
  }

  reset() {
    this.score = 0;
    this.shotsFired = 0;
    this.hits = 0;
    this.criticalHits = 0;
    this.currentCombo = 0;
    this.maxCombo = 0;
    this.comboTimer = 0;
  }

  get accuracyPercent() {
    return this.shotsFired === 0 ? 0 : (this.hits * 100) / this.shotsFired;
  }

  get comboMultiplier() {
    if (this.currentCombo >= 12) return 5;
    if (this.currentCombo >= 6) return 3;
    if (this.currentCombo >= 3) return 2;
    return 1;
  }

  tick(dt) {
    if (this.currentCombo === 0) return;
    this.comboTimer -= dt;
    if (this.comboTimer <= 0) {
      this.currentCombo = 0;
      this.comboTimer = 0;
    }
  }

  recordShotFired() {
    this.shotsFired++;
  }

  recordHit(basePoints, isCritical = false) {
    this.hits++;
    if (isCritical) this.criticalHits++;
    this.currentCombo++;
    if (this.currentCombo > this.maxCombo) this.maxCombo = this.currentCombo;
    this.comboTimer = this.comboWindowSeconds;
    const critMult = isCritical ? 2 : 1;
    const awarded = basePoints * critMult * this.comboMultiplier;
    this.score += awarded;
    return awarded;
  }

  breakCombo() {
    this.currentCombo = 0;
    this.comboTimer = 0;
  }
}
