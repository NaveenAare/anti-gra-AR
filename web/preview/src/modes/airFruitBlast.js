/**
 * Mode 2 — Air Fruit Blast ("Fruit Ninja With a Gun")
 * Parabolic 3D-perspective arcs, bombs, Freeze Berry, Frenzy Melons, Classic & Zen 60s.
 */
const FRUITS = [
  { name: 'watermelon', r: 44, color: '#22c55e', inner: '#ff4d6d', pts: 100 },
  { name: 'orange', r: 34, color: '#fb923c', inner: '#fed7aa', pts: 100 },
  { name: 'apple', r: 32, color: '#ef4444', inner: '#fef3c7', pts: 100 },
  { name: 'pineapple', r: 40, color: '#facc15', inner: '#fde047', pts: 120 },
  { name: 'starfruit', r: 34, color: '#fde047', inner: '#ffffff', pts: 500, bonus: true },
];

export class AirFruitBlastMode {
  constructor(ctx) {
    this.ctx = ctx;
    this.id = 'fruit';
    this.title = 'Air Fruit Blast';
    this.defaultFireMode = 'semiAuto';
    this.subMode = 'classic';
    this.reset();
  }

  configure(opts = {}) {
    this.subMode = opts.sub === 'zen' ? 'zen' : 'classic';
  }

  reset() {
    this.entities = [];
    this.halves = [];
    this.lives = 3;
    this.timeLeft = 60;
    this.spawnTimer = 0.6;
    this.freezeTimer = 0;
    this.chainCount = 0;
    this.chainTimer = 0;
    this.bannerText = '';
    this.bannerTimer = 0;
    this.isFinished = false;
  }

  enter() {
    this.reset();
    this.bannerText = this.subMode === 'zen' ? 'ZEN 60s — NO BOMBS!' : 'CLASSIC — AVOID BOMBS!';
    this.bannerTimer = 1.8;
  }

  spawnVolley(w, h) {
    const count = Math.floor(2 + Math.random() * 3);
    for (let i = 0; i < count; i++) {
      const isBomb = this.subMode === 'classic' && Math.random() < 0.19;
      const isFreeze = !isBomb && Math.random() < 0.08;
      const isStar = !isBomb && !isFreeze && Math.random() < 0.07;

      let spec;
      if (isBomb) spec = { name: 'bomb', r: 36, color: '#1e293b', inner: '#ff4d6d', pts: 0, bomb: true };
      else if (isFreeze) spec = { name: 'freeze', r: 35, color: '#38e8ff', inner: '#e0f2fe', pts: 150, freeze: true };
      else if (isStar) spec = FRUITS[4];
      else spec = FRUITS[Math.floor(Math.random() * 4)];

      const x = w * (0.2 + Math.random() * 0.6);
      const targetPeakY = h * (0.16 + Math.random() * 0.28);
      const g = 560;
      const vy = -Math.sqrt(2 * g * Math.max(120, h + 40 - targetPeakY));
      const vx = ((w * 0.5 - x) * 0.45) + (Math.random() - 0.5) * 180;

      this.entities.push({
        ...spec,
        x,
        y: h + 38,
        vx,
        vy,
        g,
        rot: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 4.5,
      });
    }
  }

  tick(dt, w, h) {
    if (this.isFinished) return;

    this.ctx.score.tick(dt);
    if (this.bannerTimer > 0) this.bannerTimer -= dt;
    if (this.chainTimer > 0) {
      this.chainTimer -= dt;
      if (this.chainTimer <= 0) this.chainCount = 0;
    }

    if (this.freezeTimer > 0) this.freezeTimer = Math.max(0, this.freezeTimer - dt);
    const scale = this.freezeTimer > 0 ? 0.42 : 1.0;

    if (this.subMode === 'zen') {
      this.timeLeft -= dt;
      if (this.timeLeft <= 0) {
        this.timeLeft = 0;
        this.isFinished = true;
        return;
      }
    }

    this.spawnTimer -= dt * scale;
    if (this.spawnTimer <= 0) {
      this.spawnVolley(w, h);
      this.spawnTimer = 1.65 + Math.random() * 0.9;
    }

    for (let i = this.entities.length - 1; i >= 0; i--) {
      const e = this.entities[i];
      e.x += e.vx * dt * scale;
      e.y += e.vy * dt * scale;
      e.vy += e.g * dt * scale;
      e.rot += e.vRot * dt * scale;

      if (e.y > h + 90 && e.vy > 0) {
        this.entities.splice(i, 1);
        if (this.subMode === 'classic' && !e.bomb && !e.freeze) {
          this.lives--;
          this.ctx.score.breakCombo();
          if (this.lives <= 0) {
            this.isFinished = true;
            return;
          }
        }
      }
    }

    for (let i = this.halves.length - 1; i >= 0; i--) {
      const hObj = this.halves[i];
      hObj.x += hObj.vx * dt;
      hObj.y += hObj.vy * dt;
      hObj.vy += 680 * dt;
      hObj.rot += hObj.vRot * dt;
      hObj.life -= dt;
      if (hObj.life <= 0) this.halves.splice(i, 1);
    }
  }

  handleShot(ax, ay) {
    this.ctx.score.recordShotFired();

    for (let i = this.entities.length - 1; i >= 0; i--) {
      const e = this.entities[i];
      if (Math.hypot(ax - e.x, ay - e.y) <= e.r + 10) {
        this.entities.splice(i, 1);

        if (e.bomb) {
          this.ctx.sound.playBoom();
          this.ctx.shake(16);
          this.ctx.spawnBurst(e.x, e.y, '#ff4d6d', 40);
          this.ctx.addPopup(e.x, e.y - 20, 'BOOM!', '#ff4d6d');
          this.isFinished = true;
          return;
        }

        if (e.freeze) {
          this.freezeTimer = 5;
          this.bannerText = '❄ FREEZE SLOW-MO 5s!';
          this.bannerTimer = 1.6;
        }

        this.chainCount++;
        this.chainTimer = 1.2;
        const awarded = this.ctx.score.recordHit(e.pts, Boolean(e.bonus));
        let bonus = 0;
        if (this.chainCount >= 3) {
          bonus = this.chainCount * 50;
          this.ctx.score.score += bonus;
        }

        this.ctx.sound.playPop();
        this.ctx.spawnBurst(e.x, e.y, e.inner, 20);
        this.ctx.addPopup(
          e.x,
          e.y - 24,
          bonus ? `+${awarded} · ${this.chainCount}x CHAIN!` : `+${awarded}`,
          e.bonus ? '#fde047' : '#38f2a2'
        );

        // Two flying split halves
        for (const dir of [-1, 1]) {
          this.halves.push({
            x: e.x,
            y: e.y,
            vx: e.vx + dir * (110 + Math.random() * 60),
            vy: e.vy - 90,
            rot: e.rot,
            vRot: dir * 6,
            r: e.r,
            color: e.color,
            inner: e.inner,
            dir,
            life: 1.1,
          });
        }
        return;
      }
    }
  }

  render(c, w, h) {
    for (const hObj of this.halves) {
      c.save();
      c.globalAlpha = Math.max(0, hObj.life);
      c.translate(hObj.x, hObj.y);
      c.rotate(hObj.rot);
      c.fillStyle = hObj.color;
      c.beginPath();
      c.arc(0, 0, hObj.r, hObj.dir > 0 ? 0 : Math.PI, hObj.dir > 0 ? Math.PI : Math.PI * 2);
      c.closePath();
      c.fill();
      c.fillStyle = hObj.inner;
      c.beginPath();
      c.arc(0, 0, hObj.r * 0.78, hObj.dir > 0 ? 0 : Math.PI, hObj.dir > 0 ? Math.PI : Math.PI * 2);
      c.closePath();
      c.fill();
      c.restore();
    }

    for (const e of this.entities) {
      c.save();
      c.translate(e.x, e.y);
      c.rotate(e.rot);
      if (e.bomb) {
        c.fillStyle = '#111827';
        c.strokeStyle = '#ff4d6d';
        c.lineWidth = 3;
        c.beginPath();
        c.arc(0, 0, e.r, 0, Math.PI * 2);
        c.fill();
        c.stroke();
        c.fillStyle = '#ff4d6d';
        c.font = 'bold 26px system-ui';
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.fillText('💣', 0, 2);
      } else {
        c.fillStyle = e.color;
        c.beginPath();
        c.arc(0, 0, e.r, 0, Math.PI * 2);
        c.fill();
        c.strokeStyle = 'rgba(255,255,255,0.45)';
        c.lineWidth = 3;
        c.beginPath();
        c.arc(-e.r * 0.25, -e.r * 0.25, e.r * 0.28, 0, Math.PI * 2);
        c.stroke();
        if (e.freeze) {
          c.fillStyle = '#03111d';
          c.font = 'bold 22px system-ui';
          c.textAlign = 'center';
          c.textBaseline = 'middle';
          c.fillText('❄', 0, 1);
        } else if (e.bonus) {
          c.fillStyle = '#78350f';
          c.font = 'bold 22px system-ui';
          c.textAlign = 'center';
          c.textBaseline = 'middle';
          c.fillText('★', 0, 1);
        }
      }
      c.restore();
    }

    if (this.freezeTimer > 0) {
      c.strokeStyle = 'rgba(56,232,255,0.48)';
      c.lineWidth = 10;
      c.strokeRect(5, 5, w - 10, h - 10);
    }
  }

  getHud() {
    return {
      metaLabel: this.subMode === 'zen' ? 'TIME' : 'CHAIN',
      metaValue: this.subMode === 'zen' ? `${Math.ceil(this.timeLeft)}s` : `${this.chainCount}`,
      lives: this.subMode === 'classic' ? '❤'.repeat(Math.max(0, this.lives)) : 'ZEN',
      banner: this.bannerTimer > 0 ? this.bannerText : '',
      subBar: this.subMode === 'zen' ? 'Blast fast — chain 3+ in 1.2s for bonus!' : 'Avoid bombs · Shoot ❄ Freeze Berry for slow-mo',
    };
  }

  getResult() {
    return {
      tag: `AIR FRUIT BLAST · ${this.subMode.toUpperCase()}`,
      title: this.lives <= 0 && this.subMode === 'classic' ? 'Round Over!' : 'Juice Master!',
      items: [
        ['SCORE', String(this.ctx.score.score)],
        ['FRUITS HIT', String(this.ctx.score.hits)],
        ['ACCURACY', `${this.ctx.score.accuracyPercent.toFixed(1)}%`],
        ['MAX COMBO', `x${this.ctx.score.maxCombo}`],
      ],
    };
  }
}
