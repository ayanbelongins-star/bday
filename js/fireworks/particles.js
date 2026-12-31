/**
 * Optimized Canvas 2D Particle System for Cinematic Fireworks
 * Handles glowing sparks with velocity trails, falling golden glitter,
 * subtle twinkling night-sky stars, and automatic cleanup of expired particles.
 */

export class StarfieldLayer {
  constructor() {
    this.stars = [];
  }

  seed(width, height) {
    const area = Math.max(width * height, 360 * 640);
    const scale = Math.min(1.6, Math.max(0.7, area / (1280 * 720)));
    const count = Math.round(210 * scale);
    const tints = ['255, 250, 234', '224, 236, 255', '250, 218, 238', '255, 240, 200'];

    this.stars = Array.from({ length: count }, () => ({
      x: Math.random() * width,
      y: Math.random() * height * 0.86, // keep above horizon silhouette
      r: 0.45 + Math.random() * 1.45,
      baseAlpha: 0.2 + Math.random() * 0.72,
      speed: 0.65 + Math.random() * 1.9,
      phase: Math.random() * Math.PI * 2,
      cross: Math.random() > 0.9,
      rgb: tints[Math.floor(Math.random() * tints.length)],
    }));
  }

  draw(ctx, time, visibility) {
    if (visibility <= 0.005) return;
    ctx.save();
    for (const s of this.stars) {
      const tw = 0.48 + 0.52 * Math.sin(time * s.speed + s.phase);
      const a = s.baseAlpha * tw * visibility;
      if (a < 0.02) continue;

      ctx.fillStyle = `rgba(${s.rgb}, ${a.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();

      if (s.cross && tw > 0.78) {
        const len = s.r * 3.6 * tw;
        ctx.strokeStyle = `rgba(${s.rgb}, ${(a * 0.65).toFixed(3)})`;
        ctx.lineWidth = 0.75;
        ctx.beginPath();
        ctx.moveTo(s.x - len, s.y);
        ctx.lineTo(s.x + len, s.y);
        ctx.moveTo(s.x, s.y - len);
        ctx.lineTo(s.x, s.y + len);
        ctx.stroke();
      }
    }
    ctx.restore();
  }
}

export class ParticleSystem {
  constructor(maxParticles = 2400) {
    this.maxParticles = maxParticles;
    this.particles = [];
    this.ambientGlitter = [];
    this.flowerSparkles = [];
  }

  /**
   * Emits luminous twinkling 5-petal flower sparkles blossoming outward around text.
   */
  addFlowerSparkle(x, y, { vx = 0, vy = 0, size = 6, rgb = '255, 226, 152', maxLife = 2.8 } = {}) {
    if (this.flowerSparkles.length > 180) this.flowerSparkles.shift();
    this.flowerSparkles.push({
      x, y, vx, vy, size, rgb,
      life: 0,
      maxLife,
      rot: Math.random() * Math.PI * 2,
      vrot: (Math.random() - 0.5) * 2.1,
      phase: Math.random() * Math.PI * 2,
    });
  }

  add(p) {
    if (this.particles.length >= this.maxParticles) {
      // Drop oldest spark to keep frame rate silky-smooth on mobile
      this.particles.shift();
    }
    this.particles.push(p);
  }

  addAmbientGlitter(x, y, rgb, size = 1.6) {
    if (this.ambientGlitter.length > 260) this.ambientGlitter.shift();
    this.ambientGlitter.push({
      x,
      y,
      vx: (Math.random() - 0.5) * 14,
      vy: 14 + Math.random() * 24,
      size,
      life: 0,
      maxLife: 2.2 + Math.random() * 2.2,
      phase: Math.random() * Math.PI * 2,
      rgb,
    });
  }

  clear() {
    this.particles.length = 0;
    this.ambientGlitter.length = 0;
    this.flowerSparkles.length = 0;
  }

  get activeCount() {
    return this.particles.length + this.ambientGlitter.length + this.flowerSparkles.length;
  }

  update(dt, time, onSecondaryBurst) {
    // Active firework burst particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        if (p.secondary && onSecondaryBurst) {
          onSecondaryBurst(p.x, p.y, p.rgb);
        }
        this.particles.splice(i, 1);
        continue;
      }

      // Record trail history for long sparkling tails
      if (p.trailLen > 0) {
        p.trail.push([p.x, p.y]);
        if (p.trail.length > p.trailLen) p.trail.shift();
      }

      // Realistic air drag & gentle gravity fall
      const dragFactor = Math.pow(p.drag, dt * 60);
      p.vx *= dragFactor;
      p.vy *= dragFactor;
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;

      // Occasional falling glitter shed by golden willow trails
      if (p.glitter && Math.random() < dt * 1.6) {
        this.addAmbientGlitter(p.x, p.y, p.rgb, 1.0 + Math.random() * 1.2);
      }
    }

    // Lingering falling glitter & light dust
    for (let i = this.ambientGlitter.length - 1; i >= 0; i--) {
      const g = this.ambientGlitter[i];
      g.life += dt;
      if (g.life >= g.maxLife) {
        this.ambientGlitter.splice(i, 1);
        continue;
      }
      g.x += (g.vx + Math.sin(time * 2.2 + g.phase) * 8) * dt;
      g.y += g.vy * dt;
    }

    // Blooming flower sparkles around the centered birthday reveal
    for (let i = this.flowerSparkles.length - 1; i >= 0; i--) {
      const f = this.flowerSparkles[i];
      f.life += dt;
      if (f.life >= f.maxLife) {
        this.flowerSparkles.splice(i, 1);
        continue;
      }
      const drag = Math.pow(0.965, dt * 60);
      f.vx *= drag;
      f.vy *= drag;
      f.vy += 12 * dt;
      f.x += f.vx * dt;
      f.y += f.vy * dt;
      f.rot += f.vrot * dt;
    }
  }

  draw(ctx, time) {
    if (this.particles.length === 0 && this.ambientGlitter.length === 0) return;

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = 'round';

    // Draw sparks & silky golden trails
    for (const p of this.particles) {
      const progress = p.life / p.maxLife;
      const fade = Math.pow(1 - progress, p.fadeExp);
      const twinkle = p.strobe
        ? (0.35 + 0.65 * Math.abs(Math.sin(time * 18 + p.phase)))
        : (0.86 + 0.14 * Math.sin(time * 12 + p.phase));
      const alpha = Math.max(0, fade * twinkle * p.alpha);
      if (alpha < 0.015) continue;

      if (p.trail.length > 1) {
        ctx.beginPath();
        ctx.moveTo(p.trail[0][0], p.trail[0][1]);
        for (let k = 1; k < p.trail.length; k++) {
          ctx.lineTo(p.trail[k][0], p.trail[k][1]);
        }
        ctx.lineTo(p.x, p.y);
        ctx.strokeStyle = `rgba(${p.rgb}, ${(alpha * 0.56).toFixed(3)})`;
        ctx.lineWidth = Math.max(0.75, p.size * 0.85 * (1 - progress * 0.35));
        ctx.stroke();
      }

      // Bright luminous ember head
      const coreR = p.size * (0.55 + (1 - progress) * 0.55);
      ctx.fillStyle = `rgba(${p.rgb}, ${alpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, coreR, 0, Math.PI * 2);
      ctx.fill();

      // White-hot inner tip during first half of burst
      if (progress < 0.45 && p.size >= 1.8) {
        ctx.fillStyle = `rgba(255, 252, 240, ${(alpha * 0.65).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, coreR * 0.42, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Draw drifting golden glitter flecks
    for (const g of this.ambientGlitter) {
      const t = 1 - g.life / g.maxLife;
      const shimmer = 0.3 + 0.7 * Math.pow(0.5 + 0.5 * Math.sin(time * 9 + g.phase), 2);
      const a = t * shimmer * 0.72;
      if (a < 0.02) continue;

      ctx.fillStyle = `rgba(${g.rgb}, ${a.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(g.x, g.y, g.size * (0.5 + 0.5 * t), 0, Math.PI * 2);
      ctx.fill();
    }

    // Draw glowing 5-petal flower sparkles that unveil the birthday title
    for (const f of this.flowerSparkles) {
      const progress = f.life / f.maxLife;
      const fadeIn = Math.min(1, progress / 0.16);
      const fadeOut = Math.pow(1 - progress, 1.35);
      const twinkle = 0.65 + 0.35 * Math.sin(time * 8 + f.phase);
      const a = fadeIn * fadeOut * twinkle * 0.92;
      if (a < 0.02) continue;

      const s = f.size * (0.65 + 0.55 * fadeIn) * (0.7 + 0.3 * (1 - progress));
      ctx.save();
      ctx.translate(f.x, f.y);
      ctx.rotate(f.rot);

      // Soft outer halo behind each blossom
      const halo = ctx.createRadialGradient(0, 0, 0, 0, 0, s * 2.2);
      halo.addColorStop(0, `rgba(${f.rgb}, ${(a * 0.55).toFixed(3)})`);
      halo.addColorStop(1, `rgba(${f.rgb}, 0)`);
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(0, 0, s * 2.2, 0, Math.PI * 2);
      ctx.fill();

      // Five delicate glowing flower petals
      ctx.fillStyle = `rgba(${f.rgb}, ${a.toFixed(3)})`;
      for (let k = 0; k < 5; k++) {
        const ang = (k / 5) * Math.PI * 2;
        ctx.save();
        ctx.rotate(ang);
        ctx.beginPath();
        ctx.ellipse(0, -s * 0.62, s * 0.34, s * 0.58, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Bright sparkling pearl core
      ctx.fillStyle = `rgba(255, 253, 240, ${Math.min(1, a * 1.15).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.28, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    ctx.restore();
  }
}
