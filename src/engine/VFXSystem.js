window.WTG = window.WTG || {};

window.WTG.VFXSystem = class VFXSystem {
  constructor(manifest, loader) {
    this.manifest = manifest;
    this.loader = loader;
    this.particles = [];
    this.spriteEffects = [];
    this.decals = [];
    this.rings = [];
    this.snowflakes = [];
    this._initSnow(110);
  }

  _initSnow(count) {
    this.snowflakes = [];
    for (let i = 0; i < count; i++) {
      this.snowflakes.push({
        x: Math.random() * 1920,
        y: Math.random() * 1080,
        r: 1.4 + Math.random() * 3.0,
        vy: 35 + Math.random() * 55,
        vx: -18 - Math.random() * 25,
        alpha: 0.35 + Math.random() * 0.55,
        phase: Math.random() * Math.PI * 2
      });
    }
  }

  spawnBloomPulse(x, y) {
    this.rings.push({ x, y, r: 20, maxR: 250, color: "#A3CE49", life: 0, dur: 0.85 });
    this.spawnAnimEffect("vfx_nature_burst", x, y - 40, 0.38);
    this.decals.push({ path: this.manifest.vfx.bloom_elems[1], x, y: y - 4, scale: 0.42, life: 0, dur: 0.9 });
    this._spawnParticles(x, y - 20, 26, "#A3CE49", "#6AE0D9");
  }

  spawnMemoryEcho(x, y) {
    this.rings.push({ x, y, r: 16, maxR: 280, color: "#E5A823", life: 0, dur: 1.0 });
    this.spawnAnimEffect("vfx_memory_burst", x, y - 55, 0.40);
    this.decals.push({ path: this.manifest.vfx.memory_elems[4], x, y, scale: 0.45, life: 0, dur: 1.1 });
    this._spawnParticles(x, y - 35, 24, "#E5A823", "#FFF5D6");
  }

  spawnRootConnection(x, y) {
    this.rings.push({ x, y, r: 14, maxR: 210, color: "#1E6B58", life: 0, dur: 0.9 });
    this.decals.push({ path: this.manifest.vfx.root_elems[2], x, y: y - 6, scale: 0.42, life: 0, dur: 1.1 });
    this._spawnParticles(x, y - 10, 22, "#1E6B58", "#A3CE49");
  }

  spawnCorruptionWave(x, y) {
    this.rings.push({ x, y, r: 22, maxR: 290, color: "#B663E6", life: 0, dur: 0.9 });
    this.decals.push({ path: this.manifest.vfx.corruption_elems[1], x, y: y - 8, scale: 0.48, life: 0, dur: 1.0 });
    this._spawnParticles(x, y - 25, 24, "#5D2B8A", "#B663E6");
  }

  spawnAnimEffect(animName, x, y, scale = 0.4) {
    const def = this.manifest.animations[animName];
    if (!def) return;
    this.spriteEffects.push({
      animName, x, y, scale, frame: 0, elapsed: 0, fps: def.fps || 9
    });
  }

  _spawnParticles(x, y, count, c1, c2) {
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 40 + Math.random() * 140;
      this.particles.push({
        x, y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 35,
        r: 2 + Math.random() * 4,
        color: i % 2 === 0 ? c1 : c2,
        life: 0,
        dur: 0.6 + Math.random() * 0.6
      });
    }
  }

  update(dt, viewW, viewH, restorationRatio = 0, quality = "high") {
    const density = quality === "low" ? 0.35 : quality === "medium" ? 0.65 : 1.0;
    const activeCount = Math.floor(this.snowflakes.length * density * (1 - restorationRatio * 0.72));
    for (let i = 0; i < activeCount; i++) {
      const s = this.snowflakes[i];
      s.phase += dt * 1.5;
      s.x += (s.vx + Math.sin(s.phase) * 14) * dt;
      s.y += s.vy * dt;
      if (s.y > viewH + 10) { s.y = -10; s.x = Math.random() * viewW; }
      if (s.x < -10) s.x = viewW + 10;
    }

    for (let i = this.rings.length - 1; i >= 0; i--) {
      this.rings[i].life += dt;
      if (this.rings[i].life >= this.rings[i].dur) this.rings.splice(i, 1);
    }

    for (let i = this.decals.length - 1; i >= 0; i--) {
      this.decals[i].life += dt;
      if (this.decals[i].life >= this.decals[i].dur) this.decals.splice(i, 1);
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 45 * dt;
      if (p.life >= p.dur) this.particles.splice(i, 1);
    }

    for (let i = this.spriteEffects.length - 1; i >= 0; i--) {
      const se = this.spriteEffects[i];
      const def = this.manifest.animations[se.animName];
      if (!def) { this.spriteEffects.splice(i, 1); continue; }
      se.elapsed += dt;
      const step = 1 / se.fps;
      while (se.elapsed >= step) {
        se.elapsed -= step;
        se.frame++;
      }
      if (se.frame >= def.frames.length) this.spriteEffects.splice(i, 1);
    }
  }

  drawWorldVFX(ctx, camX) {
    for (const d of this.decals) {
      const img = this.loader.get(d.path);
      if (!img) continue;
      const t = d.life / d.dur;
      const sc = d.scale * (0.75 + t * 0.45);
      const dw = img.width * sc;
      const dh = img.height * sc;
      ctx.save();
      ctx.globalAlpha = Math.sin(Math.min(1, t) * Math.PI) * 0.85;
      ctx.globalCompositeOperation = "screen";
      ctx.drawImage(img, d.x - camX - dw / 2, d.y - dh / 2, dw, dh);
      ctx.restore();
    }

    for (const r of this.rings) {
      const t = r.life / r.dur;
      const rad = r.r + (r.maxR - r.r) * t;
      ctx.save();
      ctx.globalAlpha = (1 - t) * 0.78;
      ctx.strokeStyle = r.color;
      ctx.lineWidth = 4 * (1 - t) + 1.5;
      ctx.beginPath();
      ctx.ellipse(r.x - camX, r.y, rad, rad * 0.42, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    for (const se of this.spriteEffects) {
      const def = this.manifest.animations[se.animName];
      const img = this.loader.get(def.frames[se.frame]);
      if (!img) continue;
      const dw = img.width * se.scale;
      const dh = img.height * se.scale;
      ctx.save();
      ctx.globalCompositeOperation = "screen";
      ctx.drawImage(img, se.x - camX - dw / 2, se.y - dh / 2, dw, dh);
      ctx.restore();
    }

    for (const p of this.particles) {
      const a = 1 - p.life / p.dur;
      ctx.save();
      ctx.globalAlpha = a;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x - camX, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  drawWeather(ctx, restorationRatio = 0, quality = "high", isUnderground = false) {
    if (isUnderground) return;
    const density = quality === "low" ? 0.35 : quality === "medium" ? 0.65 : 1.0;
    const activeCount = Math.floor(this.snowflakes.length * density * (1 - restorationRatio * 0.72));
    ctx.save();
    for (let i = 0; i < activeCount; i++) {
      const s = this.snowflakes[i];
      ctx.globalAlpha = s.alpha * (1 - restorationRatio * 0.4);
      ctx.fillStyle = restorationRatio > 0.7 ? "#FFF5D6" : "#E6F4FF";
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
};
