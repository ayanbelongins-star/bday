/**
 * Firework Launch & Explosion Engine
 * Creates realistic curved launches, golden sparkling ascent trails,
 * circular chrysanthemum bursts, golden weeping willows, double rings,
 * and smaller secondary crackle explosions using a curated royal palette.
 */

export const FIREWORK_PALETTES = {
  gold: { primary: '255, 224, 146', secondary: '255, 248, 222', glow: '255, 206, 120' },
  pink: { primary: '255, 166, 208', secondary: '255, 232, 244', glow: '240, 120, 182' },
  purple: { primary: '204, 152, 255', secondary: '242, 224, 255', glow: '164, 98, 244' },
  blue: { primary: '132, 188, 255', secondary: '226, 242, 255', glow: '84, 146, 255' },
  white: { primary: '255, 252, 244', secondary: '255, 226, 164', glow: '230, 238, 255' },
};

export class FireworkLauncher {
  constructor(particleSystem, { onFlash } = {}) {
    this.ps = particleSystem;
    this.onFlash = onFlash || null;
    this.rockets = [];
    this.ambientGlow = 0;
  }

  clear() {
    this.rockets.length = 0;
    this.ambientGlow = 0;
  }

  get activeCount() {
    return this.rockets.length;
  }

  /**
   * Launches a shell toward normalized screen coordinates (nx, ny)
   * so composition remains balanced on both mobile and desktop screens.
   */
  launch(width, height, {
    nx = 0.5,
    ny = 0.3,
    palette = 'gold',
    style = 'chrysanthemum',
    scale = 1.0,
    duration = 1.05,
  } = {}) {
    const startX = width * (nx + (Math.random() - 0.5) * 0.04);
    const startY = height * 0.96;
    const targetX = width * nx;
    const targetY = height * ny;
    const pal = FIREWORK_PALETTES[palette] || FIREWORK_PALETTES.gold;

    // Exact ballistic launch velocity reaching (targetX, targetY) in `duration`
    const gravity = Math.max(140, height * 0.28);
    const vx = (targetX - startX) / duration;
    const vy = (targetY - startY - 0.5 * gravity * duration * duration) / duration;

    this.rockets.push({
      x: startX,
      y: startY,
      vx,
      vy,
      gravity,
      age: 0,
      duration,
      palette: pal,
      style,
      scale,
      trail: [],
    });
  }

  /**
   * Launches a balanced symmetrical left + right pair around center.
   */
  launchPair(width, height, { offset = 0.24, ny = 0.3, palette = 'pink', style = 'chrysanthemum', scale = 1.0, duration = 1.05 } = {}) {
    this.launch(width, height, { nx: 0.5 - offset, ny, palette, style, scale, duration });
    this.launch(width, height, { nx: 0.5 + offset, ny: ny + 0.015, palette, style, scale, duration: duration + 0.04 });
  }

  update(dt, width, height) {
    // Decay horizon reflection glow softly
    this.ambientGlow = Math.max(0, this.ambientGlow - dt * 0.9);

    for (let i = this.rockets.length - 1; i >= 0; i--) {
      const r = this.rockets[i];
      r.age += dt;
      r.trail.push([r.x, r.y]);
      if (r.trail.length > 14) r.trail.shift();

      r.vy += r.gravity * dt;
      r.x += r.vx * dt;
      r.y += r.vy * dt;

      // Golden sparkling ascent trail specks
      if (Math.random() < dt * 28) {
        this.ps.addAmbientGlitter(r.x + (Math.random() - 0.5) * 3, r.y + 4, r.palette.secondary, 0.95 + Math.random() * 0.8);
      }

      if (r.age >= r.duration || r.vy >= 24) {
        this.explode(r, width, height);
        this.rockets.splice(i, 1);
      }
    }
  }

  explode(rocket, width, height) {
    const baseSize = Math.min(width, height);
    const speedBase = Math.max(92, baseSize * 0.255) * rocket.scale;
    const { x, y, palette, style } = rocket;

    this.ambientGlow = Math.min(1, this.ambientGlow + 0.38 * rocket.scale);
    this.onFlash?.(palette.glow, 0.22 * rocket.scale);

    if (style === 'willow') {
      // Grand golden weeping willow with long trailing sparkles & falling glitter
      const count = Math.round(78 * Math.min(1.25, rocket.scale));
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.1;
        const speed = speedBase * (0.58 + Math.random() * 0.52);
        this.ps.add({
          x, y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          gravity: 112,
          drag: 0.968,
          size: 1.9 + Math.random() * 1.1,
          life: 0,
          maxLife: 2.35 + Math.random() * 0.95,
          fadeExp: 1.35,
          alpha: 0.95,
          rgb: i % 4 === 0 ? palette.secondary : palette.primary,
          trail: [],
          trailLen: 14,
          glitter: i % 3 === 0,
          strobe: i % 9 === 0,
          secondary: false,
          phase: Math.random() * Math.PI * 2,
        });
      }
      return;
    }

    if (style === 'doubleRing') {
      // Outer symmetrical ring + inner contrasting jewel ring
      const outerCount = 54;
      const innerCount = 28;
      for (let i = 0; i < outerCount; i++) {
        const angle = (Math.PI * 2 * i) / outerCount;
        const speed = speedBase * (0.94 + Math.random() * 0.08);
        this.ps.add({
          x, y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          gravity: 68,
          drag: 0.972,
          size: 2.1,
          life: 0,
          maxLife: 1.7 + Math.random() * 0.35,
          fadeExp: 1.4,
          alpha: 0.98,
          rgb: palette.primary,
          trail: [],
          trailLen: 10,
          glitter: i % 4 === 0,
          strobe: false,
          secondary: i % 9 === 0,
          phase: Math.random() * Math.PI * 2,
        });
      }
      for (let i = 0; i < innerCount; i++) {
        const angle = (Math.PI * 2 * i) / innerCount + 0.11;
        const speed = speedBase * 0.48;
        this.ps.add({
          x, y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          gravity: 64,
          drag: 0.968,
          size: 1.85,
          life: 0,
          maxLife: 1.45 + Math.random() * 0.28,
          fadeExp: 1.45,
          alpha: 0.95,
          rgb: palette.secondary,
          trail: [],
          trailLen: 7,
          glitter: false,
          strobe: i % 4 === 0,
          secondary: false,
          phase: Math.random() * Math.PI * 2,
        });
      }
      return;
    }

    // Classic circular chrysanthemum burst with subtle secondary crackles
    const count = Math.round(68 * Math.min(1.25, rocket.scale));
    for (let i = 0; i < count; i++) {
      const ring = i < count * 0.68 ? 1.0 : 0.62;
      const angle = (Math.PI * 2 * i) / (i < count * 0.68 ? count * 0.68 : count * 0.32) + (Math.random() - 0.5) * 0.12;
      const speed = speedBase * ring * (0.86 + Math.random() * 0.22);
      this.ps.add({
        x, y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        gravity: 72,
        drag: 0.971,
        size: 1.7 + Math.random() * 1.15,
        life: 0,
        maxLife: 1.55 + Math.random() * 0.55,
        fadeExp: 1.42,
        alpha: 0.96,
        rgb: i % 3 === 0 ? palette.secondary : palette.primary,
        trail: [],
        trailLen: 9,
        glitter: i % 5 === 0,
        strobe: i % 11 === 0,
        secondary: ring === 1.0 && i % 10 === 0,
        phase: Math.random() * Math.PI * 2,
      });
    }
  }

  /**
   * Smaller secondary sparkle burst triggered at the tip of selected shells.
   */
  spawnSecondaryBurst(x, y, rgb) {
    const count = 12;
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.25;
      const speed = 28 + Math.random() * 38;
      this.ps.add({
        x, y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        gravity: 54,
        drag: 0.955,
        size: 1.15 + Math.random() * 0.65,
        life: 0,
        maxLife: 0.55 + Math.random() * 0.35,
        fadeExp: 1.6,
        alpha: 0.85,
        rgb,
        trail: [],
        trailLen: 4,
        glitter: false,
        strobe: true,
        secondary: false,
        phase: Math.random() * Math.PI * 2,
      });
    }
  }

  draw(ctx) {
    if (this.rockets.length === 0) return;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = 'round';

    for (const r of this.rockets) {
      if (r.trail.length > 1) {
        ctx.beginPath();
        ctx.moveTo(r.trail[0][0], r.trail[0][1]);
        for (let i = 1; i < r.trail.length; i++) {
          ctx.lineTo(r.trail[i][0], r.trail[i][1]);
        }
        ctx.lineTo(r.x, r.y);
        ctx.strokeStyle = 'rgba(255, 224, 152, 0.72)';
        ctx.lineWidth = 2.0;
        ctx.stroke();
      }

      ctx.fillStyle = 'rgba(255, 250, 228, 0.96)';
      ctx.beginPath();
      ctx.arc(r.x, r.y, 2.3, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }
}
