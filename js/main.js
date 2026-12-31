import { FairytaleParticles } from './particles.js';
import { SceneManager } from './scene-manager.js';
import { registerScenes } from './scenes.js';
import { initMagneticButtons } from './magnetic-buttons.js';

function init() {
  const canvas = document.getElementById('ambient-canvas');
  const veil = document.getElementById('transition-veil');

  const particles = new FairytaleParticles(canvas);
  particles.start();

  const scenes = new SceneManager({ veilEl: veil, transitionMs: 460 });
  registerScenes(scenes, { particles });
  scenes.start('welcome');

  // Sculpted magnetic attraction + cursor-tracking hover glow on all buttons
  initMagneticButtons();

  // Keyboard navigation helper for desktop testing (does not interfere with buttons/inputs)
  window.addEventListener('keydown', (e) => {
    if (e.target.closest('input, textarea, iframe')) return;
    if (e.key === 'ArrowRight') scenes.next();
    else if (e.key === 'ArrowLeft') scenes.prev();
  });

  // Expose lightweight debug/extension handle for upcoming stages
  window.birthdayApp = { scenes, particles };
}

init();
