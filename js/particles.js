/**
 * Ambient Starfield & Floating Champagne-Gold Dust Particles
 * Lightweight, high-DPI Canvas 2D layer with sparkle burst support on button tap.
 */
export class FairytaleParticles {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.width = 0;
    this.height = 0;
    this.dpr = 1;
    this.stars = [];
    this.dust = [];
    this.bursts = [];
    this.rafId = null;
    this.running = false;
    this.lastTime = 0;

    this._onResize = () => this.resize();
    this.resize();
    this._seed();
    window.addEventListener('resize', this._onResize, { passive: true });
  }

  resize() {
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.canvas.width = Math.floor(this.width * this.dpr);
    this.canvas.height = Math.floor(this.height * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
  }

  _seed() {
    const area = Math.max(this.width * this.height, 360 * 640);
    const scale = Math.min(1.5, Math.max(0.65, area / (1280 * 720)));
    const starCount = Math.round(78 * scale);
    const dustCount = Math.round(44 * scale);

    this.stars = Array.from({ length: starCount }, () => ({
      x: Math.random() * this.width,
      y: Math.random() * this.height,
      r: 0.6 + Math.random() * 1.45,
      baseAlpha: 0.25 + Math.random() * 0.55,
      speed: 0.6 + Math.random() * 1.5,
      phase: Math.random() * Math.PI * 2,
      sparkle: Math.random() > 0.84,
      hue: Math.random() > 0.35 ? '253, 240, 200' : '244, 198, 224',
    }));

    this.dust = Array.from({ length: dustCount }, () => this._createDust(true));
  }

  _createDust(randomY = false) {
    const goldPalette = ['253, 238, 190', '230, 193, 103', '244, 177, 207'];
    return {
      x: Math.random() * this.width,
      y: randomY ? Math.random() * this.height : this.height + 16,
      r: 1.0 + Math.random() * 2.4,
      vy: 10 + Math.random() * 18,
      drift: 6 + Math.random() * 14,
      phase: Math.random() * Math.PI * 2,
      alpha: 0.22 + Math.random() * 0.52,
      rgb: goldPalette[Math.floor(Math.random() * goldPalette.length)],
    };
  }

  /**
   * Emits a subtle golden sparkle burst from a screen coordinate (e.g. Welcome CTA).
   */
  emitBurst(x, y, count = 26) {
    if (this.reducedMotion) return;
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.35;
      const speed = 55 + Math.random() * 140;
      this.bursts.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 20,
        r: 1.4 + Math.random() * 2.4,
        life: 0,
        maxLife: 0.65 + Math.random() * 0.55,
        rgb: Math.random() > 0.28 ? '253, 240, 200' : '244, 177, 207',
      });
    }
  }

  start() {
    if (this.running) return;
    this.running = true;
    this.lastTime = performance.now();
    if (this.reducedMotion) {
      this._render(this.lastTime * 0.001, 0);
      return;
    }
    const tick = (now) => {
      if (!this.running) return;
      const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTime) * 0.001));
      this.lastTime = now;
      this._render(now * 0.001, dt);
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  stop() {
    this.running = false;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  destroy() {
    this.stop();
    window.removeEventListener('resize', this._onResize);
  }

  _drawStarCross(ctx, x, y, size, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.strokeStyle = color;
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(-size, 0);
    ctx.lineTo(size, 0);
    ctx.moveTo(0, -size);
    ctx.lineTo(0, size);
    ctx.stroke();
    ctx.restore();
  }

  _render(time, dt) {
    const { ctx, width, height } = this;
    ctx.clearRect(0, 0, width, height);

    // Subtle twinkling stars
    for (const s of this.stars) {
      const tw = 0.55 + 0.45 * Math.sin(time * s.speed + s.phase);
      const alpha = s.baseAlpha * tw;
      ctx.fillStyle = `rgba(${s.hue}, ${alpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();

      if (s.sparkle && tw > 0.72) {
        this._drawStarCross(ctx, s.x, s.y, s.r * 3.4 * tw, `rgba(${s.hue}, ${(alpha * 0.72).toFixed(3)})`);
      }
    }

    // Floating champagne-gold dust particles
    for (let i = 0; i < this.dust.length; i++) {
      const p = this.dust[i];
      if (dt > 0) {
        p.y -= p.vy * dt;
        p.x += Math.sin(time * 0.65 + p.phase) * p.drift * dt;
        if (p.y < -18 || p.x < -24 || p.x > width + 24) {
          this.dust[i] = this._createDust(false);
          continue;
        }
      }

      const fadeEdge = Math.min(1, p.y / 90, (height - p.y) / 90);
      const glow = 0.65 + 0.35 * Math.sin(time * 1.4 + p.phase);
      const a = Math.max(0, p.alpha * fadeEdge * glow);

      const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 3.2);
      grad.addColorStop(0, `rgba(${p.rgb}, ${a.toFixed(3)})`);
      grad.addColorStop(0.45, `rgba(${p.rgb}, ${(a * 0.32).toFixed(3)})`);
      grad.addColorStop(1, `rgba(${p.rgb}, 0)`);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r * 3.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Interactive transition sparkle bursts
    for (let i = this.bursts.length - 1; i >= 0; i--) {
      const b = this.bursts[i];
      b.life += dt;
      if (b.life >= b.maxLife) {
        this.bursts.splice(i, 1);
        continue;
      }
      b.vx *= 0.96;
      b.vy *= 0.96;
      b.x += b.vx * dt;
      b.y += b.vy * dt;

      const t = 1 - b.life / b.maxLife;
      const r = b.r * (0.5 + t * 0.8);
      ctx.fillStyle = `rgba(${b.rgb}, ${(t * 0.9).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(b.x, b.y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}
