/**
 * Mode 4 — Carnival Arcade (4A: Rising Balloon Pop, 4B: Bottle Stack Knockdown)
 */
export class CarnivalArcadeMode {
  constructor(ctx) {
    this.ctx = ctx;
    this.id = 'carnival';
    this.title = 'Carnival Arcade';
    this.defaultFireMode = 'semiAuto';
    this.subMode = 'bottles';
    this.reset();
  }

  configure(opts = {}) {
    this.subMode = opts.sub === 'balloons' ? 'balloons' : 'bottles';
  }

  reset() {
    this.balloons = [];
    this.bottles = [];
    this.spawnTimer = 0.25;
    this.timeLeft = 45;
    this.ammo = 10;
    this.stage = 1;
    this.isFinished = false;
    this.bottlesReady = false;
  }

  enter() {
    this.reset();
  }

  buildBottleStack(w, h) {
    this.bottles = [];
    const shelfY = h * 0.7;
    const rows = Math.min(5, 3 + this.stage);
    const bw = 34;
    const bh = 64;
    const gap = 8;

    for (let r = 0; r < rows; r++) {
      const count = rows - r;
      const startX = w * 0.5 - ((count - 1) * (bw + gap)) / 2;
      for (let i = 0; i < count; i++) {
        const isBonus = r === 1 && i === Math.floor(count / 2);
        this.bottles.push({
          x: startX + i * (bw + gap),
          y: shelfY - bh / 2 - r * (bh + 1),
          w: bw,
          h: bh,
          vx: 0,
          vy: 0,
          rot: 0,
          vRot: 0,
          alive: true,
          falling: false,
          bonus: isBonus,
          color: isBonus ? '#ff4d6d' : (r + i) % 2 === 0 ? '#38bdf8' : '#38f2a2',
        });
      }
    }
    this.ammo = Math.max(6, rows + 4);
    this.shelfY = shelfY;
    this.bottlesReady = true;
  }

  tick(dt, w, h) {
    if (this.isFinished) return;
    this.ctx.score.tick(dt);

    if (this.subMode === 'balloons') {
      this.timeLeft -= dt;
      if (this.timeLeft <= 0) {
        this.timeLeft = 0;
        this.isFinished = true;
        return;
      }

      this.spawnTimer -= dt;
      if (this.spawnTimer <= 0) {
        const r = Math.random();
        const type = r > 0.88 ? 'gold' : r < 0.14 ? 'black' : r > 0.5 ? 'blue' : 'red';
        const defs = {
          red: { color: '#ef4444', pts: 50, speed: 95 },
          blue: { color: '#38bdf8', pts: 75, speed: 120 },
          gold: { color: '#ffd166', pts: 250, speed: 190 },
          black: { color: '#1e293b', pts: -150, speed: 105 },
        };
        this.balloons.push({
          type,
          ...defs[type],
          x: 90 + Math.random() * Math.max(120, w - 180),
          y: h + 45,
          r: type === 'gold' ? 28 : 34,
          phase: Math.random() * Math.PI * 2,
        });
        this.spawnTimer = 0.52;
      }

      for (let i = this.balloons.length - 1; i >= 0; i--) {
        const b = this.balloons[i];
        b.phase += dt * 2.4;
        b.y -= b.speed * dt;
        b.x += Math.sin(b.phase) * 28 * dt;
        if (b.y < -60) this.balloons.splice(i, 1);
      }
      return;
    }

    // Bottle stack physics
    if (!this.bottlesReady) this.buildBottleStack(w, h);

    let standing = 0;
    for (const b of this.bottles) {
      if (!b.alive) continue;
      if (!b.falling) {
        standing++;
        continue;
      }

      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.vy += 900 * dt;
      b.rot += b.vRot * dt;

      // Chain-collide falling bottles with standing ones
      for (const o of this.bottles) {
        if (o === b || !o.alive || o.falling) continue;
        if (Math.hypot(b.x - o.x, b.y - o.y) < 44) {
          o.falling = true;
          o.vx = b.vx * 0.65 + (o.x > b.x ? 120 : -120);
          o.vy = -170;
          o.vRot = (o.x > b.x ? 1 : -1) * 5;
          this.ctx.score.recordHit(100, false);
          this.ctx.sound.playGlass();
        }
      }

      if (b.y > h + 90) b.alive = false;
    }

    if (standing === 0 && this.bottles.every((b) => !b.alive || b.y > this.shelfY + 40)) {
      this.ctx.score.score += this.ammo * 150;
      this.ctx.addPopup(w * 0.5, h * 0.35, `STAGE ${this.stage} CLEAR! +${this.ammo * 150}`, '#ffd166');
      this.stage++;
      if (this.stage > 3) {
        this.isFinished = true;
      } else {
        this.buildBottleStack(w, h);
      }
    } else if (this.ammo <= 0 && this.bottles.every((b) => !b.falling || b.y > h + 20) && standing > 0) {
      this.isFinished = true;
    }
  }

  handleShot(ax, ay) {
    this.ctx.score.recordShotFired();

    if (this.subMode === 'balloons') {
      for (let i = this.balloons.length - 1; i >= 0; i--) {
        const b = this.balloons[i];
        if (Math.hypot(ax - b.x, ay - b.y) <= b.r + 8) {
          this.balloons.splice(i, 1);
          if (b.type === 'black') {
            this.ctx.score.score = Math.max(0, this.ctx.score.score - 150);
            this.ctx.score.breakCombo();
            this.ctx.sound.playBoom();
            this.ctx.addPopup(ax, ay - 20, '-150', '#ff4d6d');
          } else {
            const pts = this.ctx.score.recordHit(b.pts, b.type === 'gold');
            this.ctx.sound.playPop();
            this.ctx.spawnBurst(b.x, b.y, b.color, 18);
            this.ctx.addPopup(ax, ay - 20, `+${pts}`, b.color);
          }
          return;
        }
      }
      this.ctx.score.breakCombo();
      return;
    }

    if (this.ammo <= 0) return;
    this.ammo--;

    for (const b of this.bottles) {
      if (!b.alive) continue;
      if (Math.abs(ax - b.x) <= b.w * 0.65 && Math.abs(ay - b.y) <= b.h * 0.6) {
        b.falling = true;
        b.vx = (ax < b.x ? 1 : -1) * 260;
        b.vy = -260;
        b.vRot = (ax < b.x ? 1 : -1) * 8;
        this.ctx.score.recordHit(b.bonus ? 250 : 120, b.bonus);
        this.ctx.sound.playGlass();
        this.ctx.spawnBurst(ax, ay, b.bonus ? '#ff4d6d' : b.color, b.bonus ? 34 : 16);

        if (b.bonus) {
          this.ctx.sound.playBoom();
          this.ctx.shake(11);
          for (const n of this.bottles) {
            if (!n.alive || n === b || n.falling) continue;
            const d = Math.hypot(n.x - b.x, n.y - b.y);
            if (d < 130) {
              n.falling = true;
              n.vx = (n.x >= b.x ? 1 : -1) * (240 - d);
              n.vy = -300;
              n.vRot = (n.x >= b.x ? 1 : -1) * 7;
              this.ctx.score.recordHit(100, false);
            }
          }
          this.ctx.addPopup(b.x, b.y - 30, 'CHAIN BOOM!', '#ffd166');
        }
        return;
      }
    }
  }

  render(c, w, h) {
    if (this.subMode === 'balloons') {
      for (const b of this.balloons) {
        c.save();
        c.translate(b.x, b.y);
        c.strokeStyle = 'rgba(255,255,255,0.45)';
        c.lineWidth = 1.5;
        c.beginPath();
        c.moveTo(0, b.r);
        c.quadraticCurveTo(6, b.r + 22, -4, b.r + 44);
        c.stroke();

        c.fillStyle = b.color;
        c.beginPath();
        c.ellipse(0, 0, b.r * 0.88, b.r, 0, 0, Math.PI * 2);
        c.fill();
        c.fillStyle = 'rgba(255,255,255,0.3)';
        c.beginPath();
        c.ellipse(-b.r * 0.28, -b.r * 0.3, b.r * 0.2, b.r * 0.32, -0.4, 0, Math.PI * 2);
        c.fill();
        if (b.type === 'black') {
          c.strokeStyle = '#ff4d6d';
          c.lineWidth = 2.5;
          c.beginPath();
          c.ellipse(0, 0, b.r * 0.88, b.r, 0, 0, Math.PI * 2);
          c.stroke();
        }
        c.restore();
      }
      return;
    }

    // Anchored wooden crate shelf
    const shelfY = this.shelfY || h * 0.7;
    c.fillStyle = 'rgba(30, 41, 59, 0.88)';
    c.strokeStyle = '#38e8ff';
    c.lineWidth = 2.5;
    c.fillRect(w * 0.5 - 220, shelfY, 440, 18);
    c.strokeRect(w * 0.5 - 220, shelfY, 440, 18);

    for (const b of this.bottles) {
      if (!b.alive) continue;
      c.save();
      c.translate(b.x, b.y);
      c.rotate(b.rot);
      c.fillStyle = b.color;
      c.strokeStyle = 'rgba(255,255,255,0.65)';
      c.lineWidth = 2;
      c.beginPath();
      c.roundRect(-b.w / 2, -b.h / 2 + 12, b.w, b.h - 12, 6);
      c.fill();
      c.stroke();
      // Neck
      c.fillRect(-7, -b.h / 2, 14, 14);
      if (b.bonus) {
        c.fillStyle = '#ffd166';
        c.font = 'bold 12px system-ui';
        c.textAlign = 'center';
        c.fillText('TNT', 0, 12);
      }
      c.restore();
    }
  }

  getHud() {
    if (this.subMode === 'balloons') {
      return {
        metaLabel: 'TIME',
        metaValue: `${Math.ceil(this.timeLeft)}s`,
        lives: '🎈',
        banner: '',
        subBar: 'Gold = 250 pts · Avoid black penalty balloons!',
      };
    }
    return {
      metaLabel: 'STAGE',
      metaValue: `${Math.min(this.stage, 3)}/3`,
      lives: `◉ ${this.ammo}`,
      banner: '',
      subBar: 'Knock down all bottles · Red TNT cans trigger chain collapse!',
    };
  }

  getResult() {
    return {
      tag: `CARNIVAL · ${this.subMode.toUpperCase()}`,
      title: this.subMode === 'bottles' && this.stage > 3 ? '3-Star Clear!' : 'Carnival Done!',
      items: [
        ['SCORE', String(this.ctx.score.score)],
        ['HITS', String(this.ctx.score.hits)],
        ['ACCURACY', `${this.ctx.score.accuracyPercent.toFixed(1)}%`],
        ['MAX COMBO', `x${this.ctx.score.maxCombo}`],
      ],
    };
  }
}
