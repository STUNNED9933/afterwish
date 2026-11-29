// (1.5) The coach: each of the core moves taught once, in the moment it first matters, and gone as soon as you do it.
// One lesson on the screen at a time, in the order below; never during a scene, a trial or the Vesper lesson. A lesson
// ignored for a while steps aside and comes back later. What has been learned is kept with the story (story.learned).

/** The lessons, in the order they are taught. `key`: the key or button, shown boxed; `text`: what it does. */
export const LESSONS = [
  { id: 'combo', key: 'Left click', text: 'again and again: a string of four blows. The fourth hits hardest.' },
  { id: 'dodge', key: 'Shift', text: 'A blow is coming: the ring closing on the diamond. Dodge out of it.' },
  { id: 'perfect', key: 'Shift', text: 'just as the ring meets the diamond: a perfect dodge. The world slows for you.' },
  { id: 'counter', key: 'Left click', text: 'now! After a perfect dodge your next blow is a counter, and hits far harder.' },
  { id: 'heavy', key: 'Hold left click', text: 'for a heavy blow. Let go as its ring turns gold: a perfect heavy.' },
  { id: 'skills', key: 'Q E R', text: 'your path\'s skills. Each costs mana (the blue bar). Hold Alt and point at one to read it.' },
  { id: 'phase', key: 'V', text: 'Phasewalk is full: time stops round you, and your path strikes through the other side.' },
  { id: 'web', key: 'P', text: 'You have a technique point to spend: your web of techniques.' },
];
const ORDER = new Map(LESSONS.map((l, i) => [l.id, i]));
/** How long a lesson waits on the screen before it steps aside (s), and how long before it may come back. */
export const COACH = { show: 22, rest: 75, gap: 1.6 };

export class Coach {
  /**
   * @param {object} store where learned lessons are kept (`store.learned`: their ids), saved by `save`
   * @param {(html: string) => void} show puts a lesson on the screen ('' clears it)
   * @param {() => void} save keeps the store
   */
  constructor(store, show, save = () => {}) {
    this.store = store;
    this.show = show;
    this.save = save;
    this.want = new Set(); // offered, waiting their turn
    this.now = null; // { id, t } on the screen
    this.restUntil = new Map(); // id -> time it may come back
    this.gapT = 0;
    this.time = 0;
    this.shown = ''; // what is on the screen
  }

  learned(id) { return !!(this.store.learned && this.store.learned.includes(id)); }
  get count() { return LESSONS.filter((l) => this.learned(l.id)).length; }

  /**
   * The moment for a lesson: it is taught (now, or after the one on the screen), unless already learned. `urgent`:
   * a moment that will not wait (the counter's, straight after a perfect dodge): shown at once, ahead of the rest.
   */
  offer(id, urgent = false) {
    if (!ORDER.has(id) || this.learned(id)) return false;
    if (!urgent && (this.restUntil.get(id) || 0) > this.time) return false;
    if (urgent) {
      if (this.now && this.now.id !== id) this.want.add(this.now.id);
      this.now = { id, t: 0 };
      this.want.delete(id);
      this.gapT = 0;
      return true;
    }
    this.want.add(id);
    return true;
  }

  /** It was done: learned (taught or not), and off the screen if it was there. */
  done(id) {
    if (!ORDER.has(id)) return false;
    this.want.delete(id);
    const was = this.learned(id);
    if (!was) {
      this.store.learned = (this.store.learned || []).concat(id);
      this.save();
    }
    if (this.now && this.now.id === id) { this.now = null; this.gapT = COACH.gap; }
    return !was;
  }

  /** Each frame. `quiet`: a scene, a trial or another lesson has the screen. */
  tick(dt, quiet = false) {
    this.time += dt;
    let html = '';
    if (this.now && !quiet) {
      this.now.t += dt; // (only while it can be seen)
      if (this.now.t >= COACH.show) { this.restUntil.set(this.now.id, this.time + COACH.rest); this.now = null; this.gapT = COACH.gap; }
    }
    if (!this.now && !quiet && (this.gapT -= dt) <= 0 && this.want.size) {
      const id = [...this.want].sort((a, b) => ORDER.get(a) - ORDER.get(b))[0];
      this.want.delete(id);
      if (!this.learned(id)) this.now = { id, t: 0 };
    }
    if (this.now && !quiet) {
      const L = LESSONS[ORDER.get(this.now.id)];
      html = `<i>Lesson</i><b>${L.key}</b> ${L.text}`;
    }
    if (html !== this.shown) { this.shown = html; this.show(html); }
    return this.now ? this.now.id : null;
  }
}
