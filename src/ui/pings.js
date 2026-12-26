// (2.65.0) Pings on the screen (the rules: sim/pings.js). Two parts:
//   PingWheel   Alt + click, or the wheel button, on a foe, a hero or the ground. A tap is "Look"; held (or dragged), the nine open round the pointer and letting go sends
//               the one it is on. Esc or a right-click puts it away.
//   PingLayer   the marks themselves. (2.66.0) Ko Ko, 26 Dec 2026: "the icon too small, and also there should be no background for the pings. Also i want the pings to linger for a
//               few seconds so players can stack the pings ... the ping on the real map should not have a label (like hit this) and just exist as the icon, instead the info of
//               who pinged and what the ping is can be in the chat". So: a big bare sign, standing in a light of its own on the ground (render/pingfx.js). Every ping is a sign of
//               its own and none takes another's place: on a foe or a hero they stand in rows over it, on one spot of ground they pile up. One off the screen sits at its edge
//               with an arrow. What each says is one line of chat (`pingSays`).
import { PINGS, PING_WHEEL } from '../sim/pings.js';

/** How many of your own went out, and how many of those off the wheel (the tutorial waits on them). */
export const pingsMade = { n: 0, wheel: 0 };

export const PING_LIFE = 5; // seconds, all of them: long enough to pile more on
const MOST = 40; // on the screen at once
const ROW = 6, ROWS = 3; // over one target: side by side, then a row above; the oldest goes first
const HEAP = [[0, 0], [0.42, -0.2], [-0.42, -0.24], [0.16, -0.5], [-0.24, -0.56], [0.56, -0.62], [-0.6, -0.7], [0.06, -0.92]]; // on one spot of ground, in sizes of a sign

// Each sign is its shape twice: a dark edge under it, so it reads on snow and in a fire alike, then its colour with the lit side paler. (No frame, no plate.)
const SIGN = (d, lit = '', o = {}) => `<svg viewBox="0 0 48 48" aria-hidden="true"><g class="u">${d}</g><g class="c">${d}</g>${lit ? `<g class="l">${lit}</g>` : ''}</svg>`;
const P = (d) => `<path fill-rule="evenodd" d="${d}"/>`;
export const PING_ICONS = {
  // a star of four points, the lowest drawn long: here
  look: SIGN(P('M24 3l5.500 12.500L42 20l-12.500 4.500L24 46l-5.500-21.500L6 20l12.500-4.500zM24 16l-4 4 4 4 4-4z'), P('M24 3l-5.500 12.500L6 20h14l4-4z')),
  danger: SIGN(P('M24 3.500L46 43H2zM21 17l1.300 13h3.400L27 17zM24 33a3 3 0 100 6 3 3 0 000-6z'), P('M24 3.500L2 43l9-4.500L24 13z')),
  // a sword, point down on what it is over
  focus: SIGN(P('M20 1h8v3l-1.500 2v5l12-3 3 5-10.500 4.500V34L24 47l-7-13V17.500L6.500 13l3-5 12 3V6L20 4z'), P('M20 1h4v46l-7-13V17.500L6.500 13l1.500-2.500L21.500 14V6L20 4z')),
  // a star breaking open: every blade out at once
  burst: SIGN(P('M24 1l4.500 12.500L40 7l-6.500 11.500L47 24l-13.500 5.500L40 41l-11.500-6.500L24 47l-4.500-12.500L8 41l6.500-11.500L1 24l13.500-5.500L8 7l11.500 6.500zM24 18.500L18.500 24l5.500 5.500 5.500-5.500z'), P('M24 1v17.500L18.500 24H1l13.500-5.500L8 7l11.500 6.500zM40 7l-6.500 11.500L28.500 13.500z')),
  coming: SIGN(P('M4 7h10l13 17-13 17H4l11-17zM22 7h10l13 17-13 17H22l11-17z'), P('M4 7h10l13 17h-6L10 10zM22 7h10l13 17h-6L28 10z')),
  ready: SIGN(P('M3 25l8-8 9 9L37 8l8 8-25 26z'), P('M3 25l8-8 9 9L37 8l3 3-20 21-9-9-5 5z')),
  help: SIGN(P('M17 3h14v14h14v14H31v14H17V31H3V17h14z'), P('M17 3h14l-4 4h-6v14H7l-4 4v-8h14z')),
  wait: SIGN(P('M9 3h30v6h-3c0 8-7 10-8 15 1 5 8 7 8 15h3v6H9v-6h3c0-8 7-10 8-15-1-5-8-7-8-15H9zM18 12c1 4 5 5 6 8 1-3 5-4 6-8z'), P('M9 3h30v3H9zM12 9h3c0 7 6 9 8 15-2 2-3 2-3 0-1-5-8-7-8-15z')),
  what: `<svg viewBox="0 0 48 48" class="line" aria-hidden="true"><g class="u"><path d="M13 15.500C13 4.500 35 4 35 15.500 35 23 24.500 23 24.500 32"/><circle cx="24.500" cy="42" r="4.600"/></g><g class="c"><path d="M13 15.500C13 4.500 35 4 35 15.500 35 23 24.500 23 24.500 32"/><circle cx="24.500" cy="42" r="4.600"/></g></svg>`,
  nice: SIGN(P('M24 2.500l6.400 13.600 14.900 1.900-10.900 10.300 2.800 14.700L24 35.700 10.800 43l2.800-14.700L2.700 18l14.900-1.900z'), P('M24 2.500V25L2.700 18l14.900-1.900z')),
};

/** The same sign as a picture, for the minimap (made once each). */
const pics = new Map();
function pic(kind) {
  if (!pics.has(kind)) {
    const i = new Image(), c = PINGS[kind].color;
    i.src = `data:image/svg+xml,${encodeURIComponent(PING_ICONS[kind].replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" ').replace('<g ', `<style>.u{fill:#0b0d16;stroke:#0b0d16;stroke-width:7;stroke-linejoin:round}.c{fill:${c}}.l{fill:#fff;opacity:.35}.line path{fill:none;stroke-width:8;stroke-linecap:round}.line .u path{stroke-width:15}.line .c path{stroke:${c}}</style><g `))}`;
    pics.set(kind, i);
  }
  return pics.get(kind);
}

/** What a ping is in the chat, after the pinger's name: { said, to } (`to`: who or what it is on, or ''). */
export function pingSays(kind, target, self) {
  const on = target || '';
  const t = {
    look: on ? ['points at ', on] : ['points something out', ''],
    danger: on ? ['warns of danger from ', on] : ['warns of danger', ''],
    focus: on ? ['calls to attack ', on] : ['calls to attack here', ''],
    burst: on ? ['calls a burst on ', on] : ['calls a burst', ''],
    coming: on ? ['is on the way to ', on] : ['is on the way', ''],
    ready: ['is ready', ''],
    help: on && !self ? ['calls for help for ', on] : ['needs help', ''],
    wait: ['says to wait', ''],
    what: on ? ['pings ? on ', on] : ['pings ?', ''],
    nice: on ? ['cheers for ', on] : ['says nice', ''],
  }[kind];
  return t ? { said: t[0], to: t[1] } : null;
}

export class PingLayer {
  /** `lights`: () => render/pingfx.js PingLights, or nothing. */
  constructor(root, lights = () => null) {
    this.root = root;
    this.lights = lights;
    this.list = [];
    this.n = 0;
  }
  /** `ev`: the sim's 'ping'. Returns how many of its kind stand on that target now (each one more rings higher). */
  add(ev) {
    const K = PINGS[ev.kind];
    if (!K) return 0;
    const near = ev.h == null && ev.e == null ? this.list.find((o) => !o.gone && o.ground && Math.abs(o.x - ev.x) < 1.6 && Math.abs(o.z - ev.z) < 1.6) : null;
    const key = ev.h != null ? `h${ev.h}` : ev.e != null ? `e${ev.e}` : near ? near.key : `g${this.n}`;
    const el = document.createElement('div');
    el.className = `ping k-${ev.kind}`;
    el.style.setProperty('--pc', K.color);
    el.innerHTML = `<div class="pg-in"><i>${PING_ICONS[ev.kind]}</i></div><s class="pg-arrow"></s>`;
    el.style.setProperty('--tilt', `${[-7, 6, -3, 9, -9, 4, 7][this.n % 7]}deg`);
    this.n++;
    this.root.appendChild(el);
    const same = this.list.filter((o) => o.key === key && !o.gone);
    const m = { el, arrow: el.querySelector('.pg-arrow'), key, from: ev.from, kind: ev.kind, h: ev.h, e: ev.e, x: ev.x, z: ev.z, y: 0.35, ground: ev.h == null && ev.e == null, r: 1.5, life: PING_LIFE, color: K.color, i: same.length };
    if (near) { m.x = near.x; m.z = near.z; let i = 0; while (same.some((o) => o.i === i)) i++; m.i = i; } // the first free place in the pile
    // one light a target: another ping on it is another burst of the same light
    const L = this.lights(), lit = same.find((o) => o.light);
    if (L) { if (lit) { m.light = lit.light; lit.light = null; L.hit(m.light, K.color); } else m.light = L.take(K.color, m.r); }
    this.list.push(m);
    if (same.length >= ROW * ROWS) this.end(same[0]);
    const all = this.list.filter((o) => !o.gone);
    if (all.length > MOST) this.end(all[0]);
    return this.list.filter((o) => o.key === key && o.kind === ev.kind && !o.gone).length;
  }
  end(m) {
    if (m.gone) return;
    m.gone = true;
    m.el.remove();
    if (!m.light) return;
    const heir = this.list.find((o) => o !== m && !o.gone && o.key === m.key && !o.light), L = this.lights();
    if (heir) heir.light = m.light; else if (L) L.give(m.light);
    m.light = null;
  }
  clear() { const L = this.lights(); for (const m of this.list) { m.el.remove(); if (m.light && L) L.give(m.light); } this.list = []; }
  /** Every frame: where each one's target is now, and where that is on the screen. */
  update(world, renderer, dt, me) {
    if (!this.list.length) return;
    const allies = world.allies ? world.allies() : [], W = renderer.width, H = renderer.height, p = world.player, LT = this.lights();
    const L = 90, R = W > 1000 ? W - 390 : W - 90; // the edge marks keep off the minimap and the quests (the right-hand column)
    const size = Math.max(54, Math.min(112, H * 0.088));
    if (this.size !== size) { this.size = size; this.root.style.setProperty('--ps', `${size}px`); }
    for (const m of this.list) { m.life -= dt; if (m.life <= 0) this.end(m); }
    this.list = this.list.filter((m) => !m.gone);
    const rows = new Map();
    for (const m of this.list) if (!m.ground) rows.set(m.key, (rows.get(m.key) || 0) + 1);
    const at = new Map();
    for (const m of this.list) {
      if (m.h != null) {
        const o = m.h === me ? p : allies.find((a) => a.pid === m.h);
        if (o) { m.x = o.x; m.z = o.z; }
        m.y = 2.9;
      } else if (m.e != null) {
        const e = world.enemies.find((o) => o.id === m.e);
        if (e && !e.dead) { m.x = e.x; m.z = e.z; m.y = Math.min(6, 1.7 + (e.radius || 0.6) * 1.5); m.r = Math.min(5, 1.1 + (e.radius || 0.6) * 1.35); }
      }
      if (m.light && LT) { m.light.scale.setScalar(m.r); LT.place(m.light, m.x, m.z, dt, Math.min(1, m.life / 0.5)); }
      const s = renderer.project(m.x, m.y, m.z), top = 96 + size, low = H - 190; // (clear of the boss's bar, and of the skills)
      let x = s.x, y = s.y;
      const foot = m.ground ? s : renderer.project(m.x, 0.5, m.z);
      const off = !foot.visible || foot.x < 20 || foot.x > W - 20 || foot.y < 40 || foot.y > H - 40;
      if (off) {
        // along the line from the hero, onto a box just inside the screen
        const h = renderer.project(p.x, 1, p.z);
        let dx = foot.x - h.x, dy = foot.y - h.y;
        if (!foot.visible) { dx = -dx; dy = -dy; }
        const kx = dx > 0 ? (R - h.x) / dx : dx < 0 ? (L - h.x) / dx : Infinity, ky = dy > 0 ? (low - h.y) / dy : dy < 0 ? (top - h.y) / dy : Infinity;
        const t = Math.max(0, Math.min(kx, ky));
        x = h.x + dx * t; y = h.y + dy * t;
        m.arrow.style.transform = `rotate(${Math.atan2(dy, dx)}rad) translateX(${Math.round(size * 0.5)}px)`;
      } else if (m.ground) {
        const o = HEAP[m.i % HEAP.length];
        x += o[0] * size; y += o[1] * size;
      } else {
        // in rows over it, the newest last; a full row is closed up in the middle
        const n = rows.get(m.key), i = at.get(m.key) || 0, r = Math.floor(i / ROW), wide = Math.min(ROW, n - r * ROW);
        at.set(m.key, i + 1);
        y = Math.max(top + Math.floor((n - 1) / ROW) * size * 0.8, y); // (a tall boss: its marks are not lost over the top)
        x += (i % ROW - (wide - 1) / 2) * size * 0.72; y -= r * size * 0.8;
      }
      if (m.off !== off) { m.off = off; m.el.classList.toggle('edge', off); }
      const fade = m.life < 0.35;
      if (m.fade !== fade) { m.fade = fade; m.el.classList.toggle('out', fade); }
      m.el.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`;
    }
  }
  /** On the minimap: the sign itself, small, in a breath of its own light. */
  drawMap(g, X, Y) {
    for (const m of this.list) {
      const x = X(m.x), y = Y(m.z), w = ((PING_LIFE - m.life) * 0.9) % 1, i = pic(m.kind);
      const halo = g.createRadialGradient(x, y, 0, x, y, 6 + 12 * w);
      halo.addColorStop(0, `${m.color}00`); halo.addColorStop(0.72, `${m.color}${Math.round(150 * (1 - w)).toString(16).padStart(2, '0')}`); halo.addColorStop(1, `${m.color}00`);
      g.fillStyle = halo; g.beginPath(); g.arc(x, y, 6 + 12 * w, 0, 7); g.fill();
      if (i.complete && i.naturalWidth) g.drawImage(i, x - 8, y - 8, 16, 16);
    }
  }
}

const STEP = 360 / PING_WHEEL.length;
export class PingWheel {
  /** `send(kind, target)`; `aim(x, y)`: what is under the pointer ({ e } | { h } | nothing, with x, z and a name). */
  constructor(root, { send, aim, sound }) {
    this.send = send; this.aim = aim; this.sound = sound || (() => {});
    this.on = null;
    const el = this.el = document.createElement('div');
    el.id = 'ping-wheel';
    el.className = 'hidden';
    el.innerHTML = `<div class="pw-hub"><b></b><small></small></div>${PING_WHEEL.map((k, i) => `<div class="pw-one k-${k}" data-k="${k}" style="--a:${i * STEP}deg;--pc:${PINGS[k].color}"><i>${PING_ICONS[k]}</i><em>${k === 'what' ? 'What?' : PINGS[k].name}</em></div>`).join('')}`;
    root.appendChild(el);
    window.addEventListener('mousemove', (e) => { if (this.on) this.move(e.clientX, e.clientY); });
    window.addEventListener('mouseup', (e) => { if (this.on && e.button === this.on.button) { e.preventDefault(); this.move(e.clientX, e.clientY); this.done(true); } }, true);
    window.addEventListener('mousedown', (e) => { if (this.on && e.button !== this.on.button) { e.preventDefault(); e.stopImmediatePropagation(); this.done(false); } }, true);
    window.addEventListener('keydown', (e) => { if (this.on && e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); this.done(false); } }, true);
    window.addEventListener('blur', () => this.done(false));
  }
  start(x, y, button, target) {
    this.done(false);
    const t = target || this.aim(x, y);
    if (!t) return;
    this.on = { x, y, button, target: t, kind: 'look', timer: setTimeout(() => this.open(), 170) };
  }
  open() {
    const o = this.on;
    if (!o || o.open) return;
    o.open = true;
    clearTimeout(o.timer);
    const R = 150, x = Math.max(R, Math.min(window.innerWidth - R, o.x)), y = Math.max(R, Math.min(window.innerHeight - R, o.y));
    this.el.style.left = `${x}px`; this.el.style.top = `${y}px`;
    this.el.classList.remove('hidden');
    this.show();
  }
  move(x, y) {
    const o = this.on, dx = x - o.x, dy = y - o.y, d = Math.hypot(dx, dy);
    if (d > 16) this.open();
    const kind = d < 26 ? 'look' : PING_WHEEL[(Math.round((Math.atan2(dx, -dy) * 180) / Math.PI / STEP) + PING_WHEEL.length) % PING_WHEEL.length];
    if (kind === o.kind) return;
    o.kind = kind;
    if (o.open) { this.show(); this.sound(); }
  }
  show() {
    const o = this.on;
    for (const b of this.el.querySelectorAll('.pw-one')) b.classList.toggle('on', b.dataset.k === o.kind);
    this.el.querySelector('.pw-hub b').textContent = PINGS[o.kind].name;
    this.el.querySelector('.pw-hub small').textContent = o.target.name || '';
    this.el.style.setProperty('--hub', PINGS[o.kind].color);
  }
  done(go) {
    const o = this.on;
    if (!o) return;
    this.on = null;
    clearTimeout(o.timer);
    this.el.classList.add('hidden');
    if (go) this.send(o.kind, o.target);
  }
}
