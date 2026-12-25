// (2.65.0) Pings on the screen (the rules: sim/pings.js). Two parts:
//   PingWheel   Alt + click, or the wheel button, on a foe, a hero or the ground. A tap is "Look"; held (or dragged), the eight open round the pointer and letting go sends
//               the one it is on. Esc or a right-click puts it away.
//   PingLayer   the marks themselves. One on a foe or a hero moves with them; one off the screen sits at its edge with an arrow. "?" and "Nice" on a hero stand over their
//               head with no frame, side by side, so four friends asking "?" at once are four "?"s.
import { PINGS, PING_WHEEL } from '../sim/pings.js';

/** How many of your own went out, and how many of those off the wheel (the tutorial waits on them). */
export const pingsMade = { n: 0, wheel: 0 };

const LIFE = { look: 3.2, danger: 4, focus: 4.5, coming: 3.5, ready: 3.5, help: 5, wait: 4, what: 3.4, nice: 3.4 };
const LOUD = new Set(['what', 'nice']); // over a hero: no frame, bigger
const ROW = 7; // side by side on one target, at most
const G = (d, more = '') => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/>${more}</svg>`;
export const PING_ICONS = {
  look: G('M2.5 12C5 7.6 8.300 5.500 12 5.500S19 7.600 21.500 12C19 16.400 15.700 18.500 12 18.500S5 16.400 2.500 12z', '<circle class="f" cx="12" cy="12" r="3"/>'),
  danger: G('M12 3.500L22 20.500H2z', '<path d="M12 9.500v5M12 17.300v.4"/>'),
  focus: G('M12 2.500v5M12 16.500v5M2.500 12h5M16.500 12h5', '<circle cx="12" cy="12" r="6.500"/><circle class="f" cx="12" cy="12" r="1.800"/>'),
  coming: G('M4 6l6 6-6 6M12.500 6l6 6-6 6'),
  ready: G('M4.500 12.500l5 5L19.500 6.500'),
  help: G('M9 3.500h6V9h5.500v6H15v5.500H9V15H3.500V9H9z'),
  wait: G('M6 3.500h12M6 20.500h12M7.500 3.500c0 5 9 6 9 8.500s-9 3.500-9 8.500M16.500 3.500c0 5-9 6-9 8.500s9 3.500 9 8.500'),
  what: '<b>?</b>',
  nice: G('M12 2.800l2.700 6 6.500.700-4.900 4.300 1.400 6.400L12 16.900l-5.700 3.300 1.400-6.400L2.800 9.500l6.500-.7z'),
};

export class PingLayer {
  constructor(root) {
    this.root = root;
    this.list = [];
    this.n = 0;
  }
  /** `ev`: the sim's 'ping'. `who`: the pinger's name ('You' for your own). Returns how many of its kind stand on that target now (for the sound). */
  add(ev, who) {
    const K = PINGS[ev.kind];
    if (!K) return 0;
    const key = ev.h != null ? `h${ev.h}` : ev.e != null ? `e${ev.e}` : `g${ev.from}`; // the ground: one mark a player
    const loud = ev.h != null && LOUD.has(ev.kind);
    // the same player, the same target: a "?" on a hero is added to the row; anything else takes the place of their last
    if (!loud) for (const m of this.list) if (m.key === key && m.from === ev.from && !m.loud) this.end(m);
    const el = document.createElement('div');
    el.className = `ping k-${ev.kind}${loud ? ' loud' : ''}`;
    el.style.setProperty('--pc', K.color);
    el.innerHTML = `<div class="pg-in"><i>${PING_ICONS[ev.kind]}</i></div><span class="pg-who"></span><s class="pg-arrow"></s>`;
    el.querySelector('.pg-who').textContent = loud ? who : `${who}: ${K.says}`;
    if (loud) el.style.setProperty('--tilt', `${[-9, 7, -4, 11, -12, 5, 9][this.n++ % 7]}deg`);
    this.root.appendChild(el);
    const m = { el, arrow: el.querySelector('.pg-arrow'), key, from: ev.from, kind: ev.kind, h: ev.h, e: ev.e, x: ev.x, z: ev.z, y: 0.4, loud, life: LIFE[ev.kind] || 4, color: K.color };
    this.list.push(m);
    const row = this.list.filter((o) => o.key === key && o.loud && !o.gone);
    if (row.length > ROW) this.end(row[0]);
    return this.list.filter((o) => o.key === key && o.kind === ev.kind && !o.gone).length;
  }
  end(m) { m.gone = true; m.el.remove(); }
  clear() { for (const m of this.list) m.el.remove(); this.list = []; }
  /** Every frame: where each one's target is now, and where that is on the screen. */
  update(world, renderer, dt, me) {
    if (!this.list.length) return;
    const allies = world.allies ? world.allies() : [], W = renderer.width, H = renderer.height, p = world.player;
    const L = 90, R = W > 1000 ? W - 390 : W - 90; // the edge marks keep off the minimap and the quests (the right-hand column)
    this.list = this.list.filter((m) => {
      m.life -= dt;
      if (m.life <= 0 || m.gone) { m.el.remove(); return false; }
      return true;
    });
    const rows = new Map();
    for (const m of this.list) if (m.h != null) rows.set(m.key, (rows.get(m.key) || 0) + 1);
    const at = new Map();
    for (const m of this.list) {
      if (m.h != null) {
        const o = m.h === me ? p : allies.find((a) => a.pid === m.h);
        if (o) { m.x = o.x; m.z = o.z; }
        m.y = m.loud ? 3.1 : 2.7;
      } else if (m.e != null) {
        const e = world.enemies.find((o) => o.id === m.e);
        if (e && !e.dead) { m.x = e.x; m.z = e.z; m.y = Math.min(6, 1.7 + (e.radius || 0.6) * 1.5); }
      }
      const s = renderer.project(m.x, m.y, m.z), top = 110, low = H - 190; // (clear of the boss's bar, and of the skills)
      let x = s.x, y = s.y;
      const foot = m.e != null || m.h != null ? renderer.project(m.x, 0.5, m.z) : s;
      const off = !foot.visible || foot.x < 20 || foot.x > W - 20 || foot.y < 40 || foot.y > H - 40;
      if (off) {
        // along the line from the hero, onto a box just inside the screen
        const h = renderer.project(p.x, 1, p.z);
        let dx = foot.x - h.x, dy = foot.y - h.y;
        if (!foot.visible) { dx = -dx; dy = -dy; }
        const kx = dx > 0 ? (R - h.x) / dx : dx < 0 ? (L - h.x) / dx : Infinity, ky = dy > 0 ? (low - h.y) / dy : dy < 0 ? (top - h.y) / dy : Infinity;
        const t = Math.max(0, Math.min(kx, ky));
        x = h.x + dx * t; y = h.y + dy * t;
        m.arrow.style.transform = `rotate(${Math.atan2(dy, dx)}rad) translateX(30px)`;
      } else {
        y = Math.max(top, y); // (a tall boss: its mark is not lost over the top)
        if (m.h != null) { const n = rows.get(m.key), i = at.get(m.key) || 0; at.set(m.key, i + 1); x += (i - (n - 1) / 2) * 58; }
      }
      if (m.off !== off) { m.off = off; m.el.classList.toggle('edge', off); }
      const fade = m.life < 0.35;
      if (m.fade !== fade) { m.fade = fade; m.el.classList.toggle('out', fade); }
      m.el.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`;
    }
  }
  /** On the minimap: a dot in its colour, with a ring going out from it. */
  drawMap(g, X, Y) {
    const w = (performance.now() / 900) % 1;
    for (const m of this.list) {
      const x = X(m.x), y = Y(m.z);
      g.globalAlpha = 1 - w; g.strokeStyle = m.color; g.lineWidth = 2;
      g.beginPath(); g.arc(x, y, 3 + 9 * w, 0, 7); g.stroke();
      g.globalAlpha = 1; g.fillStyle = m.color;
      g.beginPath(); g.arc(x, y, 3, 0, 7); g.fill();
    }
  }
}

export class PingWheel {
  /** `send(kind, target)`; `aim(x, y)`: what is under the pointer ({ e } | { h } | nothing, with x, z and a name). */
  constructor(root, { send, aim, sound }) {
    this.send = send; this.aim = aim; this.sound = sound || (() => {});
    this.on = null;
    const el = this.el = document.createElement('div');
    el.id = 'ping-wheel';
    el.className = 'hidden';
    el.innerHTML = `<div class="pw-hub"><b></b><small></small></div>${PING_WHEEL.map((k, i) => `<div class="pw-one k-${k}" data-k="${k}" style="--a:${i * 45}deg;--pc:${PINGS[k].color}"><i>${PING_ICONS[k]}</i><em>${k === 'what' ? '' : PINGS[k].name}</em></div>`).join('')}`;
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
    const kind = d < 26 ? 'look' : PING_WHEEL[(Math.round((Math.atan2(dx, -dy) * 180) / Math.PI / 45) + 8) % 8];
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
