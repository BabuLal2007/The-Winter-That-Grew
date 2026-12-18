window.WTG = window.WTG || {};

window.WTG.AnimationController = class AnimationController {
  constructor(manifest, loader, defaultAnim) {
    this.manifest = manifest;
    this.loader = loader;
    this.current = defaultAnim;
    this.frameIndex = 0;
    this.elapsed = 0;
    this.locked = false;
    this.onComplete = null;
  }

  play(animName, { force = false, lock = false, onComplete = null } = {}) {
    if (!this.manifest.animations[animName]) return;
    if (this.locked && !force) return;
    if (this.current === animName && !force) return;
    this.current = animName;
    this.frameIndex = 0;
    this.elapsed = 0;
    this.locked = lock;
    this.onComplete = onComplete;
  }

  update(dt) {
    const def = this.manifest.animations[this.current];
    if (!def || !def.frames.length) return;
    const step = 1 / (def.fps || 8);
    this.elapsed += dt;
    while (this.elapsed >= step) {
      this.elapsed -= step;
      if (this.frameIndex + 1 < def.frames.length) {
        this.frameIndex++;
      } else if (def.loop && !this.locked) {
        this.frameIndex = 0;
      } else {
        this.locked = false;
        const cb = this.onComplete;
        this.onComplete = null;
        if (cb) cb();
        break;
      }
    }
  }

  draw(ctx, x, y, scale = 1, flipX = false, alpha = 1, targetHeight = null) {
    const def = this.manifest.animations[this.current];
    if (!def || !def.frames.length) return;
    const path = def.frames[Math.min(this.frameIndex, def.frames.length - 1)];
    const img = this.loader.get(path);
    if (!img) return;

    const effScale = targetHeight ? (targetHeight / Math.max(1, img.height)) : scale;
    const dw = img.width * effScale;
    const dh = img.height * effScale;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(x, y);
    if (flipX) ctx.scale(-1, 1);
    const drawY = def.anchor === "bottom" ? -dh : -dh / 2;
    ctx.drawImage(img, -dw / 2, drawY, dw, dh);
    ctx.restore();
  }
};
