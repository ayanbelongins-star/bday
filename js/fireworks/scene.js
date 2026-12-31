import { StarfieldLayer, ParticleSystem } from './particles.js';
import { FireworkLauncher } from './launcher.js';

/**
 * Choreographed Night Sky with Fireworks Scene Controller
 *
 * Timeline:
 *  0.0s — Deep midnight sky settles; stars gently fade in
 *  1.2s — Soft moon glow & atmospheric clouds illuminate
 *  2.4s — First delicate small golden firework launches
 *  4.3s – 15.6s — Rich symmetrical waves (gold, pink, purple, blue, white)
 * 16.4s – 18.8s — Grand synchronized finale of large bursts & golden weeping willows
 * 19.6s – 22.8s — Finale settles into serene floating golden particles & twinkling stars
 * 22.8s+ — Birthday message gracefully reveals through the drifting golden light
 * 25.0s+ — Discreet replay & navigation controls fade in
 */
export class NightSkyFireworksScene {
  constructor({ sceneEl, canvasEl, horizonGlowEl }) {
    this.sceneEl = sceneEl;
    this.canvas = canvasEl;
    this.ctx = canvasEl ? canvasEl.getContext('2d') : null;
    this.horizonGlowEl = horizonGlowEl;
    this.reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    this.stars = new StarfieldLayer();
    this.particles = new ParticleSystem(3200);
    this.launcher = new FireworkLauncher(this.particles);

    this.width = 0;
    this.height = 0;
    this.running = false;
    this.rafId = null;
    this.lastTime = 0;
    this.elapsed = 0;
    this.starVisibility = 0;
    this.fired = new Set();
    this.cues = this._buildChoreography();
    this.lingeringSpawned = false;
    this.flowerBloomSpawned = false;

    this._onResize = () => this.resize();
    this.resize();
    window.addEventListener('resize', this._onResize, { passive: true });
  }

  _buildChoreography() {
    // Rich, balanced symmetrical choreography spanning left, center, and right sky zones
    return [
      // First small golden firework greeting
      { t: 2.4, run: (l, w, h) => l.launch(w, h, { nx: 0.5, ny: 0.31, palette: 'gold', style: 'chrysanthemum', scale: 0.74, duration: 1.05 }) },

      // Act I — Graceful symmetrical opening pairs
      { t: 4.3, run: (l, w, h) => l.launchPair(w, h, { offset: 0.24, ny: 0.30, palette: 'pink', style: 'chrysanthemum', scale: 0.94, duration: 1.04 }) },
      { t: 5.9, run: (l, w, h) => l.launch(w, h, { nx: 0.5, ny: 0.22, palette: 'white', style: 'doubleRing', scale: 1.02, duration: 1.1 }) },
      { t: 7.1, run: (l, w, h) => l.launchPair(w, h, { offset: 0.31, ny: 0.27, palette: 'purple', style: 'chrysanthemum', scale: 1.0, duration: 1.06 }) },
      { t: 8.4, run: (l, w, h) => l.launchPair(w, h, { offset: 0.16, ny: 0.34, palette: 'gold', style: 'chrysanthemum', scale: 0.88, duration: 0.98 }) },

      // Act II — Colourful layered waves across left, center, and right
      { t: 9.8, run: (l, w, h) => {
        l.launch(w, h, { nx: 0.19, ny: 0.31, palette: 'blue', style: 'chrysanthemum', scale: 0.98, duration: 1.02 });
        l.launch(w, h, { nx: 0.81, ny: 0.30, palette: 'blue', style: 'chrysanthemum', scale: 0.98, duration: 1.06 });
      } },
      { t: 10.45, run: (l, w, h) => l.launch(w, h, { nx: 0.5, ny: 0.21, palette: 'gold', style: 'willow', scale: 1.14, duration: 1.18 }) },
      { t: 11.9, run: (l, w, h) => l.launchPair(w, h, { offset: 0.24, ny: 0.25, palette: 'pink', style: 'doubleRing', scale: 1.0, duration: 1.04 }) },
      { t: 13.1, run: (l, w, h) => {
        l.launchPair(w, h, { offset: 0.34, ny: 0.33, palette: 'white', style: 'chrysanthemum', scale: 0.92, duration: 1.0 });
        l.launch(w, h, { nx: 0.5, ny: 0.24, palette: 'purple', style: 'doubleRing', scale: 1.08, duration: 1.08 });
      } },
      { t: 14.5, run: (l, w, h) => l.launchPair(w, h, { offset: 0.20, ny: 0.24, palette: 'blue', style: 'doubleRing', scale: 0.98, duration: 1.05 }) },
      { t: 15.2, run: (l, w, h) => l.launchPair(w, h, { offset: 0.36, ny: 0.29, palette: 'pink', style: 'chrysanthemum', scale: 0.96, duration: 1.02 }) },

      // Act III — Grand synchronized finale
      { t: 16.4, run: (l, w, h) => {
        l.launchPair(w, h, { offset: 0.33, ny: 0.26, palette: 'purple', style: 'chrysanthemum', scale: 1.08, duration: 1.04 });
        l.launchPair(w, h, { offset: 0.16, ny: 0.33, palette: 'blue', style: 'doubleRing', scale: 0.92, duration: 0.98 });
      } },
      { t: 17.2, run: (l, w, h) => {
        l.launch(w, h, { nx: 0.5, ny: 0.19, palette: 'gold', style: 'willow', scale: 1.28, duration: 1.18 });
        l.launchPair(w, h, { offset: 0.26, ny: 0.22, palette: 'white', style: 'chrysanthemum', scale: 0.96, duration: 1.12 });
      } },
      { t: 18.2, run: (l, w, h) => {
        l.launchPair(w, h, { offset: 0.32, ny: 0.28, palette: 'gold', style: 'willow', scale: 1.06, duration: 1.1 });
        l.launchPair(w, h, { offset: 0.18, ny: 0.21, palette: 'pink', style: 'doubleRing', scale: 0.96, duration: 1.05 });
        l.launch(w, h, { nx: 0.5, ny: 0.25, palette: 'gold', style: 'willow', scale: 1.18, duration: 1.16 });
      } },
    ];
  }

  resize() {
    if (!this.canvas || !this.ctx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.canvas.width = Math.floor(this.width * dpr);
    this.canvas.height = Math.floor(this.height * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.stars.seed(this.width, this.height);
  }

  start() {
    if (!this.canvas || !this.ctx) return;
    this.stop();
    this.particles.clear();
    this.launcher.clear();
    this.fired.clear();
    this.elapsed = 0;
    this.starVisibility = 0;
    this.lingeringSpawned = false;
    this.flowerBloomSpawned = false;
    this.sceneEl?.classList.remove('is-sky-ready', 'is-moon-ready', 'is-caption-visible', 'is-message-visible', 'is-controls-visible');

    // Trigger sky reveal gently
    requestAnimationFrame(() => {
      this.sceneEl?.classList.add('is-sky-ready');
    });

    if (this.reducedMotion) {
      // Static serene starry sky + caption without rapid flashing motion
      this.starVisibility = 1;
      this.sceneEl?.classList.add('is-moon-ready', 'is-caption-visible', 'is-message-visible', 'is-controls-visible');
      this.ctx.clearRect(0, 0, this.width, this.height);
      this.stars.draw(this.ctx, 0, 1);
      return;
    }

    this.running = true;
    this.lastTime = performance.now();
    const tick = (now) => {
      if (!this.running) return;
      const dt = Math.min(0.045, Math.max(0.001, (now - this.lastTime) * 0.001));
      this.lastTime = now;
      this.elapsed += dt;
      this._step(dt, now * 0.001);
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  replay() {
    this.start();
  }

  stop() {
    this.running = false;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.particles.clear();
    this.launcher.clear();
    if (this.horizonGlowEl) this.horizonGlowEl.style.opacity = '0';
  }

  destroy() {
    this.stop();
    window.removeEventListener('resize', this._onResize);
  }

  _spawnLingeringGold(count = 42) {
    for (let i = 0; i < count; i++) {
      this.particles.addAmbientGlitter(
        this.width * (0.12 + Math.random() * 0.76),
        this.height * (0.14 + Math.random() * 0.56),
        i % 3 === 0 ? '255, 246, 214' : '255, 216, 132',
        1.1 + Math.random() * 1.6
      );
    }
  }

  /**
   * Blooms shimmering flower sparkles outward right behind "HAPPIEST BIRTHDAY VANII".
   */
  _spawnFlowerSparkleReveal() {
    const cx = this.width * 0.5;
    const cy = this.height * 0.42;
    const palette = ['255, 224, 152', '255, 198, 222', '255, 248, 228', '224, 194, 255'];
    const total = 54;
    for (let i = 0; i < total; i++) {
      const ang = (Math.PI * 2 * i) / total + (Math.random() - 0.5) * 0.28;
      const spreadX = 48 + Math.random() * Math.min(280, this.width * 0.34);
      const spreadY = 26 + Math.random() * 110;
      this.particles.addFlowerSparkle(
        cx + (Math.random() - 0.5) * 40,
        cy + (Math.random() - 0.5) * 20,
        {
          vx: Math.cos(ang) * spreadX,
          vy: Math.sin(ang) * spreadY - 12,
          size: 4.5 + Math.random() * 5.2,
          rgb: palette[i % palette.length],
          maxLife: 2.8 + Math.random() * 1.4,
        }
      );
    }
  }

  _step(dt, time) {
    // 1. Stars appear gradually (0s -> 2.2s)
    this.starVisibility = Math.min(1, this.elapsed / 2.2);

    // 2. Moon & atmospheric clouds reveal gently
    if (this.elapsed >= 1.15 && !this.sceneEl?.classList.contains('is-moon-ready')) {
      this.sceneEl?.classList.add('is-moon-ready');
    }

    // 3. Fire choreographed balanced cues
    for (let i = 0; i < this.cues.length; i++) {
      if (!this.fired.has(i) && this.elapsed >= this.cues[i].t) {
        this.fired.add(i);
        this.cues[i].run(this.launcher, this.width, this.height);
      }
    }

    // 4. After final explosion fades, gently suspend a delicate drift of golden floating particles
    if (this.elapsed >= 20.6 && !this.lingeringSpawned) {
      this.lingeringSpawned = true;
      this._spawnLingeringGold(44);
    }
    if (this.elapsed >= 22.0 && Math.random() < dt * 3.8) {
      this.particles.addAmbientGlitter(
        this.width * (0.14 + Math.random() * 0.72),
        this.height * (0.16 + Math.random() * 0.48),
        Math.random() > 0.35 ? '255, 224, 148' : '255, 248, 220',
        1.0 + Math.random() * 1.35
      );
    }

    // 5. Burst luminous flower sparkles right at centre as "HAPPIEST BIRTHDAY VANII" emerges
    if (this.elapsed >= 22.2 && !this.flowerBloomSpawned) {
      this.flowerBloomSpawned = true;
      this._spawnFlowerSparkleReveal();
    }

    // 6. Reveal sparkling headline emerging right out of the flower sparkles
    if (this.elapsed >= 22.6 && !this.sceneEl?.classList.contains('is-caption-visible')) {
      this.sceneEl?.classList.add('is-caption-visible');
    }

    // 7. Gentle continuous trickle of tiny glowing flowers drifting around the wish
    if (this.elapsed >= 23.8 && Math.random() < dt * 2.2) {
      const tints = ['255, 224, 152', '255, 200, 224', '255, 248, 226'];
      this.particles.addFlowerSparkle(
        this.width * (0.16 + Math.random() * 0.68),
        this.height * (0.28 + Math.random() * 0.34),
        {
          vx: (Math.random() - 0.5) * 26,
          vy: 6 + Math.random() * 16,
          size: 3.4 + Math.random() * 3.0,
          rgb: tints[Math.floor(Math.random() * tints.length)],
          maxLife: 2.6 + Math.random() * 1.2,
        }
      );
    }

    // 8. Two–three lines below, gently reveal the full heartfelt message with glowing SIRIUS
    if (this.elapsed >= 24.4 && !this.sceneEl?.classList.contains('is-message-visible')) {
      this.sceneEl?.classList.add('is-message-visible');
    }

    // 9. Reveal discreet controls gracefully right after the full message appears
    if (this.elapsed >= 26.8 && !this.sceneEl?.classList.contains('is-controls-visible')) {
      this.sceneEl?.classList.add('is-controls-visible');
    }

    // Update launches & particle physics with secondary crackles
    this.launcher.update(dt, this.width, this.height);
    this.particles.update(dt, time, (x, y, rgb) => {
      this.launcher.spawnSecondaryBurst(x, y, rgb);
    });

    // Subtle soft horizon light reflection synchronized with bursts
    if (this.horizonGlowEl) {
      this.horizonGlowEl.style.opacity = this.launcher.ambientGlow.toFixed(3);
    }

    // Clear with clean transparency so the rich CSS midnight-blue gradient shines through
    this.ctx.clearRect(0, 0, this.width, this.height);
    this.stars.draw(this.ctx, time, this.starVisibility);
    this.launcher.draw(this.ctx);
    this.particles.draw(this.ctx, time);
  }
}
