// (1.5) The loading screen, for both worlds. It is in the page's HTML (#boot), so it shows the moment the page opens,
// before any script has run, instead of a blank or frozen picture. The game then fills its bar from real progress
// (models loaded and warmed, the land built) and shows a tip, and lets it go when the world is ready to play; never
// longer than `max`, so a model that will not load cannot hold anyone at the door.

export class Loading {
  /** tips: short lines shown while it fills (one, changing every few seconds). */
  constructor(tips = []) {
    this.el = document.getElementById('boot');
    this.tips = tips;
    this.tipAt = Math.floor(Math.random() * Math.max(1, tips.length));
    this.shownAt = performance.now();
    this.waiting = null;
    if (this.el) this.tip();
  }

  get open() {
    return !!this.el && !this.el.classList.contains('gone');
  }

  tip() {
    const t = this.el && this.el.querySelector('.boot-tip');
    if (!t || !this.tips.length) return;
    t.textContent = this.tips[this.tipAt++ % this.tips.length];
  }

  /** Show it again (a journey: through the crack, to another map): `title` over the bar. */
  show(title = '', prefer = null) {
    if (!this.el) return;
    if (prefer && this.roomOf && !(window.AW_ART || []).some((a) => a.where === prefer)) prefer = this.roomOf(prefer) || prefer; // (29 Dec) a boss's room without a painting of its own: the road its door is on (the way to The Shut Door showed Frostfall)
    // (1.13.5) a new painting each journey (sometimes of where you are going). (1.13.6) But only one per journey: a
    // journey opens it more than once (once to build the map behind it, again until its people are drawn), so while it
    // is still up, fading, or was only just let go, the painting already showing stays
    const fresh = !this.open || this.el.classList.contains('fading') ? performance.now() - (this.hiddenAt || -1e9) > 1500 : false;
    if (fresh && window.awPickArt) window.awPickArt(prefer);
    this.el.classList.remove('gone', 'fading');
    this.shownAt = performance.now();
    this.title(title);
    this.set(0);
    this.tip();
  }

  title(text) {
    const h = this.el && this.el.querySelector('.boot-what');
    if (h) h.textContent = text || 'Loading';
  }

  set(k) {
    const bar = this.el && this.el.querySelector('.boot-bar i');
    if (bar) bar.style.width = `${Math.round(Math.max(0, Math.min(1, k)) * 100)}%`;
  }

  hide() {
    if (!this.el || this.el.classList.contains('gone')) return;
    this.set(1);
    this.el.classList.add('fading');
    this.hiddenAt = performance.now();
    clearTimeout(this.goneT);
    this.goneT = setTimeout(() => this.el.classList.add('gone'), 450);
  }

  /**
   * Fill the bar from `progress()` (0 to 1, polled each frame) and hide once it reaches 1, after at least `min` ms and
   * at most `max`. Resolves when hidden. A second call replaces the first.
   */
  until(progress, { min = 500, max = 15000, stall = 0, title, hold = null } = {}) {
    if (!this.el) return Promise.resolve();
    if (title !== undefined) this.title(title);
    if (this.waiting) this.waiting.cancel();
    const start = performance.now();
    let tipT = start, said = false, shown = 0, cancelled = false, best = -1, movedAt = start;
    return new Promise((resolve) => {
      this.waiting = { cancel: () => { cancelled = true; resolve(); } };
      const tick = () => {
        if (cancelled) return;
        const now = performance.now();
        let k = 0;
        try { k = Math.max(0, Math.min(1, progress())); } catch { k = 0; } // (not ready yet: `max` still lets it go)
        if (k > best + 1e-4) { best = k; movedAt = now; } // (1.106) still moving: a slow line is not a stuck one
        shown += (Math.max(shown, k) - shown) * 0.25; // eased, never going back
        this.set(shown);
        if (now - tipT > 4500) { tipT = now; this.tip(); }
        // (1.106) `stall`: with it, `max` counts only while nothing moves (a first visit on a slow line kept loading past
        // 15 s and the screen let go with the town's people and buildings still drawn); a hard stop at four times max
        // (2.74.0) `hold`: the graphics card is still making the shaders the place is drawn with. Letting go then shows a world with nothing in it (Ko Ko's laptop: a grey page
        // with four lamps), so the screen stays, and after a while says what it is waiting for. Two minutes at most.
        let held = false; try { held = !!hold && now - start < 120000 && hold(); } catch { held = false; }
        if (held) { movedAt = now; if (now - start > 6000 && !said) { said = true; this.title('Getting your graphics card ready. Only the first visit takes this long.'); } }
        const late = held ? false : stall ? now - movedAt >= stall || now - start >= max * 4 : now - start >= max;
        if ((k >= 1 && now - start >= min) || late) {
          this.waiting = null;
          this.hide();
          resolve();
          return;
        }
        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
  }
}

/** The markup and style, the same in both pages (written into each index.html by hand: it must not wait for script). */
export const BOOT_NOTE = 'see #boot in src/index.html and src/lacuna/index.html';
