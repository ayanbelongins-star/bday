/**
 * Read-Only Garden -> Night Sky Transition Controller
 *
 * Waits for the untouched ./floating-flower-garden/ iframe sequence to finish:
 *   SPIRAL_TIME (7.0s) + RISE_TIME (3.5s) = 10.5s
 * plus a serene 5.5s admiration window (16.0s total after load), then
 * gradually darkens the garden into a starry midnight-blue sky (2.6s)
 * before switching seamlessly to the Night Sky with Fireworks scene.
 *
 * Does NOT modify any file or code inside floating-flower-garden/.
 */
export class GardenNightTransition {
  constructor({ iframeEl, veilEl, manager, targetSceneId = 'fireworks', holdMs = 16000, fadeMs = 2600 }) {
    this.iframeEl = iframeEl;
    this.veilEl = veilEl;
    this.manager = manager;
    this.targetSceneId = targetSceneId;
    this.holdMs = holdMs;
    this.fadeMs = fadeMs;
    this.active = false;
    this.transitioning = false;
    this.holdTimer = null;
    this.fadeTimer = null;
    this._onLoad = () => this._scheduleAfterLoad();
  }

  enter() {
    this.cancel();
    this.active = true;
    if (!this.iframeEl) return;

    this.iframeEl.removeEventListener('load', this._onLoad);
    // If iframe is already loaded from a previous visit, start the timer immediately;
    // otherwise wait for its load event so slow connections never cut the garden short.
    if (this.iframeEl.dataset.loaded === 'true') {
      this._scheduleAfterLoad();
    } else {
      this.iframeEl.addEventListener('load', this._onLoad, { once: true });
    }
  }

  markLoaded() {
    if (this.iframeEl) this.iframeEl.dataset.loaded = 'true';
  }

  /**
   * Triggers the exact same gradual darkening transition immediately (e.g. clicking Next).
   */
  triggerNow() {
    if (!this.active || this.transitioning) return;
    this._clearTimers();
    this._beginGradualDarken();
  }

  cancel() {
    this.active = false;
    this.transitioning = false;
    this._clearTimers();
    this.iframeEl?.removeEventListener('load', this._onLoad);
    this.veilEl?.classList.remove('is-darkening');
  }

  _scheduleAfterLoad() {
    this.markLoaded();
    if (!this.active) return;
    this._clearTimers();
    this.holdTimer = setTimeout(() => {
      this._beginGradualDarken();
    }, this.holdMs);
  }

  _beginGradualDarken() {
    if (!this.active || this.transitioning) return;
    this.transitioning = true;
    this.veilEl?.classList.add('is-darkening');

    this.fadeTimer = setTimeout(() => {
      if (!this.active) return;
      this.manager.goTo(this.targetSceneId, { useVeil: false });
      setTimeout(() => {
        this.veilEl?.classList.remove('is-darkening');
        this.transitioning = false;
      }, 450);
    }, this.fadeMs);
  }

  _clearTimers() {
    if (this.holdTimer !== null) {
      clearTimeout(this.holdTimer);
      this.holdTimer = null;
    }
    if (this.fadeTimer !== null) {
      clearTimeout(this.fadeTimer);
      this.fadeTimer = null;
    }
  }
}
