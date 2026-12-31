/**
 * Central Scene Navigation Controller
 * Supports ordered fairytale scenes (0–4), lazy mounting, transition veil,
 * URL hash sync, and lifecycle hooks so future stages plug in cleanly.
 */
export class SceneManager {
  constructor({ veilEl = null, transitionMs = 460 } = {}) {
    this.veilEl = veilEl;
    this.transitionMs = transitionMs;
    this.scenes = [];
    this.sceneMap = new Map();
    this.currentId = null;
    this.isTransitioning = false;
  }

  /**
   * Registers a scene definition in display order.
   * @param {string} id
   * @param {object} config - { title, element, onMount, onEnter, onLeave }
   */
  register(id, config) {
    if (!config?.element) {
      throw new Error(`SceneManager: missing DOM element for scene "${id}"`);
    }
    const entry = {
      id,
      title: config.title || id,
      element: config.element,
      onMount: config.onMount || null,
      onEnter: config.onEnter || null,
      onLeave: config.onLeave || null,
      mounted: false,
    };
    this.scenes.push(entry);
    this.sceneMap.set(id, entry);
    return this;
  }

  get current() {
    return this.currentId ? this.sceneMap.get(this.currentId) : null;
  }

  list() {
    return this.scenes.map((s, index) => ({ id: s.id, title: s.title, index }));
  }

  indexOf(id) {
    return this.scenes.findIndex((s) => s.id === id);
  }

  /**
   * Activates the initial scene without a veil flash.
   */
  start(defaultId) {
    const hashId = window.location.hash.replace(/^#/, '');
    const initialId = this.sceneMap.has(hashId) ? hashId : defaultId;
    const entry = this.sceneMap.get(initialId);
    if (!entry) return;

    this._mountIfNeeded(entry);
    entry.element.classList.add('is-active');
    entry.element.setAttribute('aria-hidden', 'false');
    this.currentId = entry.id;
    entry.onEnter?.({ from: null, scene: entry });
    this._emitChange(null, entry);

    window.addEventListener('hashchange', () => {
      const target = window.location.hash.replace(/^#/, '');
      if (target && target !== this.currentId && this.sceneMap.has(target)) {
        this.goTo(target, { updateHash: false });
      }
    });
  }

  async goTo(targetId, { updateHash = true, useVeil = true } = {}) {
    if (this.isTransitioning || !this.sceneMap.has(targetId) || targetId === this.currentId) {
      return false;
    }

    this.isTransitioning = true;
    const fromEntry = this.current;
    const toEntry = this.sceneMap.get(targetId);

    if (useVeil && this.veilEl) {
      this.veilEl.classList.add('is-visible');
    }

    if (fromEntry) {
      fromEntry.element.classList.add('is-exiting');
      fromEntry.onLeave?.({ to: toEntry, scene: fromEntry });
    }

    await this._wait(useVeil ? Math.round(this.transitionMs * 0.65) : 120);

    if (fromEntry) {
      fromEntry.element.classList.remove('is-active', 'is-exiting');
      fromEntry.element.setAttribute('aria-hidden', 'true');
    }

    this._mountIfNeeded(toEntry);
    toEntry.element.classList.add('is-active');
    toEntry.element.setAttribute('aria-hidden', 'false');
    this.currentId = toEntry.id;

    if (updateHash) {
      history.replaceState(null, '', `#${toEntry.id}`);
    }

    toEntry.onEnter?.({ from: fromEntry, scene: toEntry });
    this._emitChange(fromEntry, toEntry);

    await this._wait(useVeil ? 140 : 60);
    if (useVeil && this.veilEl) {
      this.veilEl.classList.remove('is-visible');
    }

    await this._wait(260);
    this.isTransitioning = false;
    return true;
  }

  next() {
    const idx = this.indexOf(this.currentId);
    if (idx >= 0 && idx < this.scenes.length - 1) {
      return this.goTo(this.scenes[idx + 1].id);
    }
    return Promise.resolve(false);
  }

  prev() {
    const idx = this.indexOf(this.currentId);
    if (idx > 0) {
      return this.goTo(this.scenes[idx - 1].id);
    }
    return Promise.resolve(false);
  }

  _mountIfNeeded(entry) {
    if (!entry.mounted) {
      entry.mounted = true;
      entry.onMount?.(entry);
    }
  }

  _emitChange(from, to) {
    window.dispatchEvent(
      new CustomEvent('scene:change', {
        detail: {
          from: from?.id || null,
          to: to.id,
          index: this.indexOf(to.id),
          total: this.scenes.length,
        },
      })
    );
  }

  _wait(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}
