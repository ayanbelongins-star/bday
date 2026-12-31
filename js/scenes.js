import { RoyalCastle3D } from './castle3d.js';
import { NightSkyFireworksScene } from './fireworks/scene.js';
import { GardenNightTransition } from './garden-transition.js';

/**
 * Scene Registry for the Royal Fairytale Birthday Surprise
 *
 * Scene 0:  welcome         — Royal floral palace double doors (precise 3D inward swing)
 * Scene 0b: castle-vista    — Interactive 3D fairytale castle (click/touch drag & zoom)
 * Scene 1:  photo-frame     — Placeholder stub (Stage 2)
 * Scene 2:  floating-garden — Isolated read-only host for ./floating-flower-garden/
 * Scene 3:  castle-entrance — Placeholder stub (upcoming)
 * Scene 4:  fireworks       — Placeholder stub (upcoming)
 */
export function registerScenes(manager, { particles }) {
  const ambientCanvas = document.getElementById('ambient-canvas');
  const gardenOverlay = document.getElementById('garden-nav-overlay');
  const gardenFrame = document.getElementById('floating-garden-frame');
  const gardenNightVeil = document.getElementById('garden-night-veil');
  const doorScene = document.getElementById('scene-welcome');
  const castleHost = document.getElementById('castle-3d-host');
  const castleDragHint = document.getElementById('castle-drag-hint');
  const fireworksSceneEl = document.getElementById('scene-fireworks');
  const fireworksCanvas = document.getElementById('fw-canvas');
  const fireworksHorizonGlow = document.getElementById('fw-horizon-glow');

  const castle3D = new RoyalCastle3D(castleHost);
  castle3D.onFirstInteract = () => {
    castleDragHint?.classList.add('is-hidden');
  };

  const fireworks = new NightSkyFireworksScene({
    sceneEl: fireworksSceneEl,
    canvasEl: fireworksCanvas,
    horizonGlowEl: fireworksHorizonGlow,
  });

  const gardenToNight = new GardenNightTransition({
    iframeEl: gardenFrame,
    veilEl: gardenNightVeil,
    manager,
    targetSceneId: 'fireworks',
    holdMs: 16000,   // 7s spiral + 3.5s portrait rise + 5.5s calm viewing window
    fadeMs: 2600,    // gradual darkening into midnight-blue starry sky
  });

  let doorAnimating = false;
  let doorTimers = [];

  function clearDoorTimers() {
    doorTimers.forEach((id) => clearTimeout(id));
    doorTimers = [];
  }

  function resetDoorState() {
    clearDoorTimers();
    doorAnimating = false;
    doorScene?.classList.remove('is-knocking', 'is-cracking', 'is-opening', 'is-open', 'is-zooming');
  }

  function spawnRipple(x, y) {
    const ring = document.createElement('span');
    ring.className = 'door-ripple';
    ring.style.left = `${x}px`;
    ring.style.top = `${y}px`;
    document.body.appendChild(ring);
    ring.addEventListener('animationend', () => ring.remove(), { once: true });
  }

  function openRoyalDoors(clientX, clientY) {
    if (doorAnimating || !doorScene) return;
    doorAnimating = true;

    const rect = doorScene.getBoundingClientRect();
    const x = typeof clientX === 'number' ? clientX : rect.left + rect.width * 0.5;
    const y = typeof clientY === 'number' ? clientY : rect.top + rect.height * 0.56;

    // 1. Tactile tap feedback + ripple ring + sparkle burst
    spawnRipple(x, y);
    particles.emitBurst(x, y, 34);
    doorScene.classList.add('is-knocking');

    // 2. Precise crack-open beat: doors separate inward ±18° showing golden seam edge
    doorTimers.push(setTimeout(() => {
      doorScene.classList.remove('is-knocking');
      doorScene.classList.add('is-cracking');
      particles.emitBurst(rect.left + rect.width * 0.5, rect.top + rect.height * 0.52, 24);
    }, 180));

    // 3. Full inward 3D swing to ±88° tucked cleanly inside the marble jambs
    doorTimers.push(setTimeout(() => {
      doorScene.classList.remove('is-cracking');
      doorScene.classList.add('is-opening');
    }, 620));

    // 4. Glide forward through the wide-open archway once the doors settle
    doorTimers.push(setTimeout(() => {
      doorScene.classList.add('is-zooming');
    }, 2400));

    // 5. Transition seamlessly into the interactive 3D castle scene
    doorTimers.push(setTimeout(() => {
      doorScene.classList.add('is-open');
      manager.goTo('castle-vista', { useVeil: false });
    }, 3450));
  }

  // Scene 0: Royal Floral Palace Door landing page
  manager.register('welcome', {
    title: 'Welcome to Your 20s',
    element: doorScene,
    onEnter: () => {
      resetDoorState();
      castle3D.stop();
      ambientCanvas?.classList.remove('is-dimmed');
      document.title = 'Welcome to Your 20s ✨';
    },
    onLeave: () => {
      clearDoorTimers();
      doorAnimating = false;
    },
  });

  // Scene 0b: Interactive 3D Magnificent Castle (orbit + zoom)
  manager.register('castle-vista', {
    title: 'The Royal Castle',
    element: document.getElementById('scene-castle-vista'),
    onMount: () => {
      castle3D.mount();
    },
    onEnter: () => {
      ambientCanvas?.classList.add('is-dimmed');
      castle3D.resetView();
      castle3D.start();
      document.title = 'Welcome to Your 20s · Royal Castle';
    },
    onLeave: () => {
      castle3D.stop();
    },
  });

  // Scene 1: Standing birthday photo frame (Stage 2 placeholder)
  manager.register('photo-frame', {
    title: 'Standing Birthday Photo Frame',
    element: document.getElementById('scene-photo-frame'),
    onEnter: () => {
      ambientCanvas?.classList.remove('is-dimmed');
      document.title = 'Royal Portrait · Birthday Surprise';
    },
  });

  // Scene 2: Existing floating flower garden (100% read-only iframe mount)
  manager.register('floating-garden', {
    title: 'Floating Flower Garden',
    element: document.getElementById('scene-floating-garden'),
    onMount: () => {
      if (gardenFrame && !gardenFrame.getAttribute('src')) {
        gardenFrame.setAttribute('src', gardenFrame.dataset.src);
      }
    },
    onEnter: () => {
      ambientCanvas?.classList.add('is-dimmed');
      gardenOverlay?.classList.add('is-visible');
      gardenToNight.enter();
      document.title = 'Floating Flower Garden · Birthday Surprise';
    },
    onLeave: () => {
      gardenToNight.cancel();
      gardenOverlay?.classList.remove('is-visible');
    },
  });

  // Scene 3: Castle entrance (upcoming placeholder)
  manager.register('castle-entrance', {
    title: 'Castle Entrance',
    element: document.getElementById('scene-castle-entrance'),
    onEnter: () => {
      ambientCanvas?.classList.remove('is-dimmed');
      document.title = 'Castle Entrance · Birthday Surprise';
    },
  });

  // Scene 4: Night sky and fireworks (launches immediately after the Floating Garden)
  manager.register('fireworks', {
    title: 'Night Sky & Fireworks',
    element: fireworksSceneEl,
    onEnter: () => {
      ambientCanvas?.classList.add('is-dimmed');
      fireworks.start();
      document.title = 'Happy 20th Birthday ✨';
    },
    onLeave: () => {
      fireworks.stop();
    },
  });

  // Gradual garden-to-night trigger from the garden overlay button
  const gardenNextBtn = document.getElementById('btn-garden-to-fireworks');
  if (gardenNextBtn) {
    gardenNextBtn.addEventListener('click', () => {
      gardenToNight.triggerNow();
    });
  }

  // Replay fireworks finale cleanly
  const replayFireworksBtn = document.getElementById('btn-replay-fireworks');
  if (replayFireworksBtn) {
    replayFireworksBtn.addEventListener('click', () => {
      fireworks.replay();
    });
  }

  // Click / tap / Enter / Space anywhere on the floral door opens it in 3D
  if (doorScene) {
    doorScene.addEventListener('click', (e) => {
      openRoyalDoors(e.clientX, e.clientY);
    });
    doorScene.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        openRoyalDoors();
      }
    });
  }

  // Castle CTA advances into Scene 1 (Standing Birthday Photo Frame)
  const enterBtn = document.getElementById('btn-enter-world');
  if (enterBtn) {
    enterBtn.addEventListener('click', () => {
      const rect = enterBtn.getBoundingClientRect();
      particles.emitBurst(rect.left + rect.width / 2, rect.top + rect.height / 2, 30);
      manager.goTo('photo-frame');
    });
  }

  // Generic declarative navigation buttons
  document.querySelectorAll('[data-nav], [data-go]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = btn.getAttribute('data-go');
      const action = btn.getAttribute('data-nav');
      if (target) manager.goTo(target);
      else if (action === 'next') manager.next();
      else if (action === 'prev') manager.prev();
    });
  });
}
