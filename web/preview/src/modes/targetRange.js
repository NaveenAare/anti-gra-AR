/**
 * Mode 3 — Precision Target Range (Anchored)
 * Sub-drills: Bullseye 10-Shot, Flick Rush 30s, Moving Rail 45s.
 */
export class TargetRangeMode {
  constructor(ctx) {
    this.ctx = ctx;
    this.id = 'range';
    this.title = 'Target Range';
    this.defaultFireMode = 'semiAuto';
    this.subMode = 'bullseye';
    this.reset();
  }

  configure(opts = {}) {
    if (opts.sub === 'flick' || opts.sub === 'rail') this.subMode = opts.sub;
    else this.subMode = 'bullseye';
  }

  reset() {
    this.shotsRemaining = 10;
    this.timeLeft = this.subMode === 'flick' ? 30 : 45;
    this.targets = [];
    this.decals = [];
    this.reactionsMs = [];
    this.offsets = [];
    this.isFinished = false;
  }

  enter() {
    this.reset();
  }

  ensureTargets(w, h) {
    if (this.subMode === 'bullseye' && this.targets.length === 0) {
      this.targets.push({ x: w * 0.5, y: h * 0.48, r: Math.min(w, h) * 0.24, bornAt: performance.now() });
    } else if (this.subMode === 'flick' && this.targets.length === 0) {
      this.targets.push({
        x: 130 + Math.random() * Math.max(120, w - 260),
        y: 150 + Math.random() * Math.max(120, h - 290),
        r: 48,
        bornAt: performance.now(),
      });
    } else if (this.subMode === 'rail' && this.targets.length < 3) {
      for (let i = this.targets.length; i < 3; i++) {
        const laneY = h * (0.3 + i * 0.2);
        this.targets.push({
          x: w * (0.25 + i * 0.25),
          y: laneY,
          r: 44 - i * 4,
          vx: (i % 2 === 0 ? 1 : -1) * (120 + i * 55),
          penalty: i === 2 && Math.random() < 0.45,
          bornAt: performance.now(),
        });
      }
    }
  }

  tick(dt, w, h) {
    if (this.isFinished) return;
    this.ctx.score.tick(dt);
    this.ensureTargets(w, h);

    if (this.subMode === 'bullseye') {
      this.targets[0].x = w * 0.5;
      this.targets[0].y = h * 0.48;
      this.targets[0].r = Math.min(w, h) * 0.24;
      return;
    }

    this.timeLeft -= dt;
    if (this.timeLeft <= 0) {
      this.timeLeft = 0;
      this.isFinished = true;
      return;
    }

    if (this.subMode === 'rail') {
      for (const t of this.targets) {
        t.x += t.vx * dt;
        if (t.x < 90 || t.x > w - 90) t.vx *= -1;
      }
    }
  }

  handleShot(ax, ay) {
    this.ctx.score.recordShotFired();

    let hit = false;
    for (let i = this.targets.length - 1; i >= 0; i--) {
      const t = this.targets[i];
      const dx = ax - t.x;
      const dy = ay - t.y;
      const dist = Math.hypot(dx, dy);
      if (dist <= t.r) {
        hit = true;
        if (t.penalty) {
          this.ctx.score.score = Math.max(0, this.ctx.score.score - 20);
          this.ctx.score.breakCombo();
          this.ctx.sound.playBoom();
          this.ctx.addPopup(ax, ay - 20, 'PENALTY -20', '#ff4d6d');
          this.targets.splice(i, 1);
          break;
        }

        const ratio = dist / t.r;
        const pts = ratio < 0.2 ? 10 : ratio < 0.4 ? 8 : ratio < 0.6 ? 6 : ratio < 0.8 ? 4 : 2;
        const isBull = pts === 10;
        this.ctx.score.recordHit(pts, isBull);
        this.ctx.sound.playHit(isBull);
        this.ctx.spawnBurst(ax, ay, isBull ? '#ffd166' : '#38e8ff', isBull ? 18 : 10);
        this.ctx.addPopup(ax, ay - 20, isBull ? 'BULLSEYE +10!' : `+${pts}`, isBull ? '#ffd166' : '#38e8ff');
        this.reactionsMs.push(performance.now() - t.bornAt);
        this.offsets.push({ dx, dy });

        if (this.subMode === 'bullseye') {
          this.decals.push({ dx, dy });
        } else {
          this.targets.splice(i, 1);
        }
        break;
      }
    }

    if (!hit) {
      this.ctx.score.breakCombo();
    }

    if (this.subMode === 'bullseye') {
      this.shotsRemaining--;
      if (this.shotsRemaining <= 0) {
        this.isFinished = true;
      }
    }
  }

  render(c, w, h) {
    // Anchored range rail guides
    if (this.subMode === 'rail') {
      c.strokeStyle = 'rgba(118,214,255,0.22)';
      c.lineWidth = 4;
      for (let i = 0; i < 3; i++) {
        const y = h * (0.3 + i * 0.2);
        c.beginPath();
        c.moveTo(60, y);
        c.lineTo(w - 60, y);
        c.stroke();
      }
    }

    for (const t of this.targets) {
      c.save();
      c.translate(t.x, t.y);
      if (t.penalty) {
        c.fillStyle = '#1f2937';
        c.strokeStyle = '#ff4d6d';
        c.lineWidth = 4;
        c.beginPath();
        c.arc(0, 0, t.r, 0, Math.PI * 2);
        c.fill();
        c.stroke();
        c.fillStyle = '#ff4d6d';
        c.font = 'bold 26px system-ui';
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.fillText('✕', 0, 1);
      } else {
        const rings = [
          { scale: 1.0, color: '#1e293b' },
          { scale: 0.8, color: '#e2e8f0' },
          { scale: 0.6, color: '#38bdf8' },
          { scale: 0.4, color: '#fb7185' },
          { scale: 0.2, color: '#ffd166' },
        ];
        for (const ring of rings) {
          c.fillStyle = ring.color;
          c.beginPath();
          c.arc(0, 0, t.r * ring.scale, 0, Math.PI * 2);
          c.fill();
        }
      }
      c.restore();
    }

    if (this.subMode === 'bullseye' && this.targets[0]) {
      const t = this.targets[0];
      for (const d of this.decals) {
        c.fillStyle = '#070b14';
        c.strokeStyle = '#38f2a2';
        c.lineWidth = 2;
        c.beginPath();
        c.arc(t.x + d.dx, t.y + d.dy, 5.5, 0, Math.PI * 2);
        c.fill();
        c.stroke();
      }
    }
  }

  getHud() {
    return {
      metaLabel: this.subMode === 'bullseye' ? 'SHOTS LEFT' : 'TIME',
      metaValue: this.subMode === 'bullseye' ? String(this.shotsRemaining) : `${Math.ceil(this.timeLeft)}s`,
      lives: `◎ ${this.ctx.score.criticalHits}`,
      banner: '',
      subBar: this.subMode === 'bullseye' ? 'Center yellow ring = 10 pts · Check bore-sight grouping!' : this.subMode === 'rail' ? 'Avoid red ✕ penalty targets' : 'Snap to glowing target immediately',
    };
  }

  getResult() {
    const avgReact = this.reactionsMs.length
      ? `${Math.round(this.reactionsMs.reduce((a, b) => a + b, 0) / this.reactionsMs.length)} ms`
      : '—';
    let groupRadius = '—';
    if (this.offsets.length >= 2) {
      const meanX = this.offsets.reduce((s, o) => s + o.dx, 0) / this.offsets.length;
      const meanY = this.offsets.reduce((s, o) => s + o.dy, 0) / this.offsets.length;
      const avgDist = this.offsets.reduce((s, o) => s + Math.hypot(o.dx - meanX, o.dy - meanY), 0) / this.offsets.length;
      groupRadius = `${(avgDist * 0.18).toFixed(1)} cm`;
    }
    return {
      tag: `TARGET RANGE · ${this.subMode.toUpperCase()}`,
      title: 'Drill Complete!',
      items: [
        ['SCORE', String(this.ctx.score.score)],
        ['BULLSEYES', String(this.ctx.score.criticalHits)],
        ['ACCURACY', `${this.ctx.score.accuracyPercent.toFixed(1)}%`],
        ['AVG REACTION', avgReact],
        ['GROUP RADIUS', groupRadius],
        ['MAX COMBO', `x${this.ctx.score.maxCombo}`],
      ],
    };
  }
}
