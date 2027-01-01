/**
 * Mode 1 — Swarm Defense (Rogue Drones / AR Zombies skin toggle)
 * Implements archetypes from docs/GAME_MODES.md:
 * Scout, Striker, Shielded Heavy, Swarm Mini, Wave-5 Command Boss + Power-up Orbs.
 */
export class SwarmDefenseMode {
  constructor(ctx) {
    this.ctx = ctx;
    this.id = 'swarm';
    this.title = 'Swarm Defense';
    this.defaultFireMode = 'semiAuto';
    this.skin = 'drones';
    this.reset();
  }

  configure(opts = {}) {
    this.skin = opts.skin === 'zombies' ? 'zombies' : 'drones';
  }

  reset() {
    this.wave = 1;
    this.lives = 4;
    this.enemies = [];
    this.powerups = [];
    this.spawnQueue = [];
    this.spawnTimer = 0.4;
    this.overdriveTimer = 0;
    this.slowMoTimer = 0;
    this.invulnTimer = 0;
    this.bannerTimer = 0;
    this.bannerText = '';
    this.isFinished = false;
    this.damageFlash = 0;
    this.kills = 0;
    this.queueWave(1);
  }

  enter() {
    this.reset();
    this.showBanner(`WAVE 1 — ${this.skin === 'zombies' ? 'ZOMBIE HORDE' : 'SCOUT DRONES'}`, 2.0);
  }

  showBanner(text, duration = 1.8) {
    this.bannerText = text;
    this.bannerTimer = duration;
  }

  queueWave(waveNum) {
    this.wave = waveNum;
    this.spawnQueue = [];

    if (waveNum % 5 === 0) {
      this.spawnQueue.push({ type: 'boss', delay: 0.6 });
      for (let i = 0; i < 4; i++) {
        this.spawnQueue.push({ type: 'mini', delay: 1.1 });
      }
      this.showBanner(`WAVE ${waveNum} — COMMAND BOSS!`, 2.4);
      return;
    }

    const total = 4 + waveNum * 2;
    for (let i = 0; i < total; i++) {
      const r = Math.random();
      let type = 'scout';
      if (waveNum >= 3 && r > 0.78) type = 'heavy';
      else if (waveNum >= 2 && r > 0.52) type = 'striker';
      else if (waveNum >= 2 && r < 0.2) type = 'mini';
      this.spawnQueue.push({ type, delay: Math.max(0.45, 1.25 - waveNum * 0.08) });
    }

    if (waveNum > 1) {
      this.showBanner(`WAVE ${waveNum}`, 1.5);
    }
  }

  spawnEnemy(type, w, h) {
    const scale = 1 + Math.floor((this.wave - 1) / 3) * 0.25;
    const speedBoost = 1 + (this.wave - 1) * 0.08;
    const isGyro = this.ctx.isGyroActive;
    const xSpan = isGyro ? w * 2.6 : Math.max(120, w - 180);
    const x = isGyro ? (w * 0.5 + (Math.random() - 0.5) * xSpan) : (90 + Math.random() * xSpan);
    const y = 100 + Math.random() * Math.max(120, h * 0.5);

    const defs = {
      scout: { hp: 1, points: 100, radius: 42, speed: 0.14, color: '#38e8ff', core: '#ff4d6d', shield: 0 },
      striker: { hp: 2, points: 200, radius: 46, speed: 0.11, color: '#ff9f1c', core: '#fff176', shield: 0 },
      heavy: { hp: 5, points: 400, radius: 56, speed: 0.075, color: '#a855f7', core: '#38f2a2', shield: 2 },
      mini: { hp: 1, points: 50, radius: 30, speed: 0.2, color: '#4ade80', core: '#ffef5a', shield: 0 },
      boss: { hp: 18 + this.wave, points: 1500, radius: 92, speed: 0.03, color: '#ff3864', core: '#ffd166', shield: 0 },
    };

    const d = defs[type] || defs.scout;
    const enemy = {
      type,
      x,
      y,
      baseX: x,
      baseY: y,
      depth: 0.28 + Math.random() * 0.08, // grows toward 1.0 = breach!
      hp: Math.ceil(d.hp * (type === 'boss' ? 1 : scale)),
      maxHp: Math.ceil(d.hp * (type === 'boss' ? 1 : scale)),
      shield: d.shield,
      points: d.points,
      radius: d.radius,
      speed: d.speed * speedBoost,
      color: d.color,
      core: d.core,
      phase: Math.random() * Math.PI * 2,
      hitFlash: 0,
      nodes: type === 'boss'
        ? [
            { ox: -0.58, oy: -0.1, alive: true },
            { ox: 0.58, oy: -0.1, alive: true },
            { ox: 0, oy: 0.45, alive: true },
          ]
        : null,
    };

    this.enemies.push(enemy);
  }

  maybeSpawnPowerup(x, y) {
    if (Math.random() > 0.22 || this.powerups.length >= 2) return;
    const kinds = ['overdrive', 'slowmo', 'emp', 'shield'];
    const kind = kinds[Math.floor(Math.random() * kinds.length)];
    this.powerups.push({ kind, x, y, life: 7.5, vy: -18 });
  }

  tick(dt, w, h) {
    if (this.isFinished) return;

    this.ctx.score.tick(dt);
    if (this.bannerTimer > 0) this.bannerTimer -= dt;
    if (this.damageFlash > 0) this.damageFlash = Math.max(0, this.damageFlash - dt * 2.5);
    if (this.invulnTimer > 0) this.invulnTimer = Math.max(0, this.invulnTimer - dt);

    if (this.overdriveTimer > 0) {
      this.overdriveTimer = Math.max(0, this.overdriveTimer - dt);
      this.ctx.setTemporaryFireMode(this.overdriveTimer > 0 ? 'fullAuto' : null);
    }

    if (this.slowMoTimer > 0) {
      this.slowMoTimer = Math.max(0, this.slowMoTimer - dt);
    }

    const timeScale = this.slowMoTimer > 0 ? 0.45 : 1.0;

    // Spawn wave units
    if (this.spawnQueue.length > 0) {
      this.spawnTimer -= dt;
      if (this.spawnTimer <= 0) {
        const next = this.spawnQueue.shift();
        this.spawnEnemy(next.type, w, h);
        this.spawnTimer = next.delay;
      }
    } else if (this.enemies.length === 0) {
      if (this.wave % 5 === 0) {
        this.lives = Math.min(5, this.lives + 1);
      }
      this.queueWave(this.wave + 1);
    }

    // Update enemies approaching player
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      e.phase += dt * (e.type === 'striker' ? 2.8 : 1.9) * timeScale;
      if (e.hitFlash > 0) e.hitFlash = Math.max(0, e.hitFlash - dt * 5);

      e.depth += e.speed * dt * timeScale;
      const sway = e.type === 'boss' ? Math.sin(e.phase * 0.7) * 140 : Math.sin(e.phase) * (e.type === 'mini' ? 68 : 44);
      const bob = Math.cos(e.phase * 1.3) * 18;
      e.x = Math.min(w - 50, Math.max(50, e.baseX + sway));
      e.y = Math.min(h - 90, Math.max(95, e.baseY + bob + (e.depth - 0.3) * 90));

      if (e.depth >= 1.05) {
        this.enemies.splice(i, 1);
        if (this.invulnTimer <= 0) {
          this.lives--;
          this.damageFlash = 1;
          this.invulnTimer = 1.2;
          this.ctx.score.breakCombo();
          this.ctx.sound.playBoom();
          this.ctx.shake(14);
          this.showBanner('PERIMETER BREACH!', 1.1);
          if (this.lives <= 0) {
            this.isFinished = true;
            this.ctx.setTemporaryFireMode(null);
            return;
          }
        }
      }
    }

    // Update powerups
    for (let i = this.powerups.length - 1; i >= 0; i--) {
      const p = this.powerups[i];
      p.life -= dt;
      p.y += p.vy * dt * 0.4;
      if (p.life <= 0) this.powerups.splice(i, 1);
    }
  }

  handleShot(ax, ay) {
    this.ctx.score.recordShotFired();

    // Check powerup orbs first
    for (let i = this.powerups.length - 1; i >= 0; i--) {
      const p = this.powerups[i];
      if (Math.hypot(ax - p.x, ay - p.y) <= 34) {
        this.activatePowerup(p);
        this.powerups.splice(i, 1);
        return;
      }
    }

    // Hit closest/frontmost enemy under crosshair
    let bestIdx = -1;
    let bestDepth = -1;
    let hitCrit = false;
    let hitNode = null;

    for (let i = 0; i < this.enemies.length; i++) {
      const e = this.enemies[i];
      const r = e.radius * (0.55 + e.depth * 0.72);
      const dist = Math.hypot(ax - e.x, ay - e.y);

      if (e.type === 'boss' && e.nodes) {
        for (const n of e.nodes) {
          if (!n.alive) continue;
          const nx = e.x + n.ox * r;
          const ny = e.y + n.oy * r;
          if (Math.hypot(ax - nx, ay - ny) <= r * 0.28 && e.depth > bestDepth) {
            bestIdx = i;
            bestDepth = e.depth;
            hitCrit = true;
            hitNode = n;
          }
        }
      }

      if (dist <= r && e.depth > bestDepth) {
        bestIdx = i;
        bestDepth = e.depth;
        hitNode = null;
        // Glowing core weak point check
        const coreY = this.skin === 'zombies' ? e.y - r * 0.34 : e.y;
        hitCrit = Math.hypot(ax - e.x, ay - coreY) <= r * 0.38;
      }
    }

    if (bestIdx === -1) return;

    const target = this.enemies[bestIdx];
    target.hitFlash = 1;

    if (target.shield > 0 && !hitCrit) {
      target.shield--;
      this.ctx.spawnBurst(ax, ay, '#a855f7', 10);
      this.ctx.sound.playHit(false);
      this.ctx.addPopup(ax, ay - 22, 'SHIELD', '#d8b4fe');
      return;
    }

    let dmg = hitCrit ? 2 : 1;
    if (hitNode) {
      hitNode.alive = false;
      dmg = 5;
      this.ctx.spawnBurst(ax, ay, '#ffd166', 22);
    }

    target.hp -= dmg;
    this.ctx.sound.playHit(hitCrit);
    this.ctx.spawnBurst(ax, ay, hitCrit ? '#ffd166' : target.color, hitCrit ? 18 : 10);
    this.ctx.triggerHitStop(hitCrit ? 0.025 : 0.012);

    if (target.hp <= 0) {
      const awarded = this.ctx.score.recordHit(target.points, hitCrit);
      this.ctx.addPopup(target.x, target.y - 26, `+${awarded}${hitCrit ? ' CRIT!' : ''}`, hitCrit ? '#ffd166' : '#38f2a2');
      this.ctx.spawnBurst(target.x, target.y, target.color, target.type === 'boss' ? 42 : 22);
      if (target.type === 'boss') {
        this.ctx.sound.playBoom();
        this.ctx.shake(12);
        this.showBanner('BOSS DESTROYED! +SHIELD', 2.0);
      }
      this.maybeSpawnPowerup(target.x, target.y);
      this.enemies.splice(bestIdx, 1);
      this.kills++;
    } else {
      const awarded = this.ctx.score.recordHit(25, hitCrit);
      this.ctx.addPopup(ax, ay - 18, hitCrit ? `CRIT +${awarded}` : `-${dmg}`, hitCrit ? '#ffd166' : '#eef6ff');
    }
  }

  activatePowerup(p) {
    this.ctx.sound.playHit(true);
    this.ctx.spawnBurst(p.x, p.y, '#38f2a2', 20);
    if (p.kind === 'overdrive') {
      this.overdriveTimer = 8;
      this.ctx.setTemporaryFireMode('fullAuto');
      this.showBanner('OVERDRIVE — FULL AUTO 8s!', 1.8);
    } else if (p.kind === 'slowmo') {
      this.slowMoTimer = 5;
      this.showBanner('SLOW-MO ACTIVE 5s!', 1.8);
    } else if (p.kind === 'shield') {
      this.lives = Math.min(5, this.lives + 1);
      this.showBanner('SHIELD +1!', 1.5);
    } else if (p.kind === 'emp') {
      this.showBanner('EMP BLAST!', 1.5);
      this.ctx.sound.playBoom();
      for (let i = this.enemies.length - 1; i >= 0; i--) {
        const e = this.enemies[i];
        e.hp -= 3;
        e.hitFlash = 1;
        this.ctx.spawnBurst(e.x, e.y, '#38e8ff', 12);
        if (e.hp <= 0) {
          this.ctx.score.recordHit(e.points, false);
          this.enemies.splice(i, 1);
          this.kills++;
        }
      }
    }
  }

  render(c, w, h) {
    // Draw enemies back-to-front
    const sorted = [...this.enemies].sort((a, b) => a.depth - b.depth);
    for (const e of sorted) {
      const r = e.radius * (0.55 + e.depth * 0.72);
      c.save();
      c.translate(e.x, e.y);

      // Soft AR drop shadow ring
      c.fillStyle = 'rgba(0,0,0,0.28)';
      c.beginPath();
      c.ellipse(0, r * 1.15, r * 0.72, r * 0.16, 0, 0, Math.PI * 2);
      c.fill();

      if (this.skin === 'zombies') {
        this.drawZombie(c, e, r);
      } else {
        this.drawDrone(c, e, r);
      }

      // Shield arc
      if (e.shield > 0) {
        c.strokeStyle = 'rgba(192,132,252,0.88)';
        c.lineWidth = 4;
        c.beginPath();
        c.arc(0, 0, r * 1.12, -Math.PI * 0.8, -Math.PI * 0.2);
        c.stroke();
      }

      // Health bar for multi-HP enemies
      if (e.maxHp > 1) {
        const bw = r * 1.3;
        c.fillStyle = 'rgba(0,0,0,0.6)';
        c.fillRect(-bw / 2, -r * 1.28, bw, 7);
        c.fillStyle = e.type === 'boss' ? '#ffd166' : '#38f2a2';
        c.fillRect(-bw / 2 + 1, -r * 1.28 + 1, (bw - 2) * Math.max(0, e.hp / e.maxHp), 5);
      }

      // Proximity danger ring
      if (e.depth > 0.78) {
        c.strokeStyle = `rgba(255,77,109,${(e.depth - 0.75) * 3})`;
        c.lineWidth = 3;
        c.beginPath();
        c.arc(0, 0, r * 1.22, 0, Math.PI * 2);
        c.stroke();
      }

      c.restore();
    }

    // Power-up orbs
    for (const p of this.powerups) {
      const labels = { overdrive: '⚡ AUTO', slowmo: '❄ SLOW', emp: '💥 EMP', shield: '🛡 +1' };
      c.save();
      c.translate(p.x, p.y);
      c.fillStyle = 'rgba(10, 24, 38, 0.85)';
      c.strokeStyle = '#38f2a2';
      c.lineWidth = 2.5;
      c.beginPath();
      c.arc(0, 0, 29, 0, Math.PI * 2);
      c.fill();
      c.stroke();
      c.fillStyle = '#38f2a2';
      c.font = 'bold 10px system-ui';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText(labels[p.kind] || p.kind, 0, 1);
      c.restore();
    }

    if (this.damageFlash > 0) {
      c.fillStyle = `rgba(255, 40, 80, ${this.damageFlash * 0.35})`;
      c.fillRect(0, 0, w, h);
    }

    if (this.slowMoTimer > 0) {
      c.strokeStyle = 'rgba(56,232,255,0.45)';
      c.lineWidth = 10;
      c.strokeRect(5, 5, w - 10, h - 10);
    }
  }

  drawDrone(c, e, r) {
    // Wing struts
    c.strokeStyle = e.hitFlash > 0 ? '#ffffff' : e.color;
    c.lineWidth = Math.max(3, r * 0.1);
    c.beginPath();
    c.moveTo(-r * 1.05, 0);
    c.lineTo(r * 1.05, 0);
    c.stroke();

    // Rotor rings
    for (const dir of [-1, 1]) {
      c.beginPath();
      c.arc(dir * r * 0.92, -r * 0.14, r * 0.3, 0, Math.PI * 2);
      c.fillStyle = 'rgba(56,232,255,0.16)';
      c.fill();
      c.stroke();
    }

    // Core chassis
    c.fillStyle = e.hitFlash > 0 ? '#ffffff' : '#101b30';
    c.strokeStyle = e.color;
    c.lineWidth = 3;
    c.beginPath();
    c.arc(0, 0, r * 0.68, 0, Math.PI * 2);
    c.fill();
    c.stroke();

    // Weak-point glowing eye (2x crit)
    c.fillStyle = e.core;
    c.beginPath();
    c.arc(0, 0, r * 0.28, 0, Math.PI * 2);
    c.fill();

    // Boss nodes
    if (e.nodes) {
      for (const n of e.nodes) {
        if (!n.alive) continue;
        c.fillStyle = '#ffd166';
        c.beginPath();
        c.arc(n.ox * r, n.oy * r, r * 0.2, 0, Math.PI * 2);
        c.fill();
      }
    }
  }

  drawZombie(c, e, r) {
    // Torso
    c.fillStyle = e.hitFlash > 0 ? '#ffffff' : '#2d4a3a';
    c.strokeStyle = '#6ee7b7';
    c.lineWidth = 2.5;
    c.beginPath();
    c.roundRect(-r * 0.45, -r * 0.05, r * 0.9, r * 0.95, r * 0.2);
    c.fill();
    c.stroke();

    // Head (2x crit weak point)
    c.fillStyle = e.hitFlash > 0 ? '#fff' : '#86efac';
    c.beginPath();
    c.arc(0, -r * 0.34, r * 0.36, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = '#14532d';
    c.stroke();

    // Glowing eyes
    c.fillStyle = '#ff4d6d';
    c.beginPath();
    c.arc(-r * 0.12, -r * 0.36, r * 0.07, 0, Math.PI * 2);
    c.arc(r * 0.12, -r * 0.36, r * 0.07, 0, Math.PI * 2);
    c.fill();

    // Boss nodes
    if (e.nodes) {
      for (const n of e.nodes) {
        if (!n.alive) continue;
        c.fillStyle = '#ffd166';
        c.beginPath();
        c.arc(n.ox * r, n.oy * r, r * 0.18, 0, Math.PI * 2);
        c.fill();
      }
    }
  }

  getHud() {
    const buffs = [];
    if (this.overdriveTimer > 0) buffs.push(`AUTO ${this.overdriveTimer.toFixed(1)}s`);
    if (this.slowMoTimer > 0) buffs.push(`SLOW ${this.slowMoTimer.toFixed(1)}s`);
    return {
      metaLabel: 'WAVE',
      metaValue: String(this.wave),
      lives: '🛡'.repeat(Math.max(0, this.lives)),
      banner: this.bannerTimer > 0 ? this.bannerText : '',
      subBar: buffs.length ? buffs.join(' · ') : `Shoot glowing core for 2× CRIT · Kills: ${this.kills}`,
    };
  }

  getResult() {
    return {
      tag: `SWARM DEFENSE · ${this.skin.toUpperCase()}`,
      title: `Reached Wave ${this.wave}!`,
      items: [
        ['SCORE', String(this.ctx.score.score)],
        ['WAVE', String(this.wave)],
        ['KILLS', String(this.kills)],
        ['ACCURACY', `${this.ctx.score.accuracyPercent.toFixed(1)}%`],
        ['MAX COMBO', `x${this.ctx.score.maxCombo}`],
        ['CRITS', String(this.ctx.score.criticalHits)],
      ],
    };
  }
}
