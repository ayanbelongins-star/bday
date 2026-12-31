/**
 * Magnetic Cursor-Attracting Neumorphic Buttons
 * - Pulls every button smoothly toward nearby cursor with spring physics
 * - Adds subtle inner label parallax for tactile 3D depth
 * - Tracks live pointer coordinates (--mx, --my) for interactive hover glow
 * - Respects touch devices & prefers-reduced-motion cleanly
 */
export function initMagneticButtons(selector = '.royal-btn, .ghost-btn') {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  if (reduced || !finePointer) return;

  const buttons = Array.from(document.querySelectorAll(selector));
  if (buttons.length === 0) return;

  const state = buttons.map((el) => {
    // Wrap children in .btn-inner once for smooth independent parallax shift
    if (!el.querySelector('.btn-inner')) {
      const inner = document.createElement('span');
      inner.className = 'btn-inner';
      while (el.firstChild) inner.appendChild(el.firstChild);
      el.appendChild(inner);
    }
    return {
      el,
      tx: 0, ty: 0,
      targetX: 0, targetY: 0,
      ix: 0, iy: 0,
      targetIX: 0, targetIY: 0,
    };
  });

  const MAGNET_RADIUS = 115;   // px around button centre where attraction activates
  const MAX_PULL = 14;         // max px outer button moves toward cursor
  const MAX_INNER_PULL = 7;    // subtle extra parallax on text/content

  let mouseX = -9999;
  let mouseY = -9999;
  let active = false;
  let rafId = null;

  function schedule() {
    if (rafId === null) {
      rafId = requestAnimationFrame(tick);
    }
  }

  function tick() {
    rafId = null;
    let moving = false;

    for (const s of state) {
      const rect = s.el.getBoundingClientRect();
      const style = getComputedStyle(s.el);
      const visible = rect.width > 0 && rect.height > 0 && style.visibility !== 'hidden' && style.pointerEvents !== 'none';

      if (active && visible) {
        const cx = rect.left + rect.width * 0.5 - s.tx;
        const cy = rect.top + rect.height * 0.5 - s.ty;
        const dx = mouseX - cx;
        const dy = mouseY - cy;
        const dist = Math.hypot(dx, dy);
        const reach = Math.max(rect.width, rect.height) * 0.5 + MAGNET_RADIUS * 0.58;

        if (dist < reach) {
          const pull = Math.pow(1 - dist / reach, 1.35);
          s.targetX = Math.max(-MAX_PULL, Math.min(MAX_PULL, dx * 0.34 * pull));
          s.targetY = Math.max(-MAX_PULL, Math.min(MAX_PULL, dy * 0.34 * pull));
          s.targetIX = Math.max(-MAX_INNER_PULL, Math.min(MAX_INNER_PULL, dx * 0.16 * pull));
          s.targetIY = Math.max(-MAX_INNER_PULL, Math.min(MAX_INNER_PULL, dy * 0.16 * pull));

          // Interactive cursor-tracking specular spotlight inside button
          const localX = mouseX - rect.left;
          const localY = mouseY - rect.top;
          s.el.style.setProperty('--mx', `${localX.toFixed(1)}px`);
          s.el.style.setProperty('--my', `${localY.toFixed(1)}px`);
        } else {
          s.targetX = 0;
          s.targetY = 0;
          s.targetIX = 0;
          s.targetIY = 0;
        }
      } else {
        s.targetX = 0;
        s.targetY = 0;
        s.targetIX = 0;
        s.targetIY = 0;
      }

      // Smooth spring lerp
      s.tx += (s.targetX - s.tx) * 0.16;
      s.ty += (s.targetY - s.ty) * 0.16;
      s.ix += (s.targetIX - s.ix) * 0.18;
      s.iy += (s.targetIY - s.iy) * 0.18;

      if (Math.abs(s.tx) < 0.04 && Math.abs(s.targetX) === 0) s.tx = 0;
      if (Math.abs(s.ty) < 0.04 && Math.abs(s.targetY) === 0) s.ty = 0;
      if (Math.abs(s.ix) < 0.04 && Math.abs(s.targetIX) === 0) s.ix = 0;
      if (Math.abs(s.iy) < 0.04 && Math.abs(s.targetIY) === 0) s.iy = 0;

      s.el.style.setProperty('--tx', `${s.tx.toFixed(2)}px`);
      s.el.style.setProperty('--ty', `${s.ty.toFixed(2)}px`);
      s.el.style.setProperty('--ix', `${s.ix.toFixed(2)}px`);
      s.el.style.setProperty('--iy', `${s.iy.toFixed(2)}px`);

      if (s.tx !== s.targetX || s.ty !== s.targetY || s.ix !== s.targetIX || s.iy !== s.targetIY) {
        moving = true;
      }
    }

    if (moving) schedule();
  }

  window.addEventListener('pointermove', (e) => {
    mouseX = e.clientX;
    mouseY = e.clientY;
    active = true;
    schedule();
  }, { passive: true });

  window.addEventListener('pointerleave', () => {
    active = false;
    schedule();
  }, { passive: true });

  window.addEventListener('blur', () => {
    active = false;
    schedule();
  }, { passive: true });
}
