// (2.68.0) The Echo Rift's window, what is on the screen while a run goes on, and its end: the grade and the cards (sim/echorun.js).
import { RUN, GIFTS, WAY, wayAt, doorSpots, flipOf } from '../sim/echorun.js';
import { riftLevel, riftTop, riftOwn, RIFT_LEVELS } from '../sim/endgame.js';
import { goodImg } from './goods.js';

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const ICON = { gold: 'gold', exp: 'exp', ore: 'ore70', sand: 'sand', prism: 'prism', starfire: 'starfire', wishglass: 'wishglass', gild: 'starlit', ward: 'ward', gear: 'gearBox', flame: 'gearBox', alt: 'gearBox' };
const NAME = { gold: 'gold', exp: 'EXP', ore: 'Ore', sand: 'Recasting Sand', prism: 'Dull Prism', starfire: 'Starfire', wishglass: 'Wishglass', gild: 'Gilded Prism', ward: 'Anvil Ward' };
const BEST = new Set(['wishglass', 'gild', 'ward', 'flame']), GOOD = new Set(['prism', 'gear', 'alt', 'starfire']);
// the gifts' signs: a few plain strokes each, in its colour
const SIGN = {
  might: '<path d="M14 34 34 14m0 0v9m0-9h-9M12 28l8 8"/>', swift: '<path d="M10 17h16M7 24h20M12 31h14M29 14l10 10-10 10"/>', mend: '<path d="M24 38C10 28 9 14 18 13c4 0 6 4 6 4s2-4 6-4c9 1 8 15-6 25z"/>',
  still: '<path d="M15 10h18M15 38h18M17 10c0 9 14 9 14 28M31 10c0 9-14 9-14 28"/>', memory: '<path d="m24 9 4 10 11 1-8 7 3 11-10-6-10 6 3-11-8-7 11-1z"/>', vein: '<path d="m24 8 10 10-4 20H18l-4-20zM14 18h20M24 8v30"/>',
  keepers: '<path d="M12 36V20l6 6 6-12 6 12 6-6v16zM12 40h24"/>',
};
export const giftSign = (id) => `<svg viewBox="0 0 48 48" aria-hidden="true">${SIGN[id] || ''}</svg>`;

/** What a card held, in words. */
export const cardSaid = (c) => c.name || `${Number(c.n).toLocaleString('en-US')} ${NAME[c.k] || c.k}`;

export class RunUi {
  /** `send(cmd)`; `cell(item)`: an item's square with its card; `sound`: { flip, turn(best), step }; `now()`: the world. */
  constructor({ send, cell, sound, now, teach, taught }) {
    Object.assign(this, { send, cell, sound, now, teach, taught });
    const make = (id, cls = 'hidden') => { const e = document.createElement('div'); e.id = id; e.className = cls; document.body.appendChild(e); return e; };
    this.panel = make('run-panel'); this.panel.dataset.esc = '1'; this.panel.setAttribute('role', 'dialog'); this.panel.setAttribute('aria-label', 'The Echo Rift');
    this.hud = make('run-hud');
    this.end = make('run-end'); this.end.setAttribute('role', 'dialog'); this.end.setAttribute('aria-label', 'The run is over');
    this.tier = null; this.labels = []; this.shown = '';
  }
  get open() { return !this.panel.classList.contains('hidden'); }
  toggle(on = !this.open) { if (on) this.draw(); this.panel.classList.toggle('hidden', !on); if (on) this.teach(); }
  draw() {
    const w = this.now(), p = w.player, top = riftTop(p), own = Math.min(top, riftOwn(p.level)), rec = p.run || { best: {} };
    if (this.tier == null || this.tier > top) this.tier = own;
    const t = this.tier, b = rec.best && rec.best[t], past = t - RIFT_LEVELS.top; let why = null;
    try { why = w.runWhy(p); } catch (e) { why = null; }
    this.panel.innerHTML = `<button type="button" class="ghost rn-x" data-x>Close <kbd>Esc</kbd></button><div class="rn-art"><h2>The Echo Rift</h2><p>Run through a place that is coming apart. Keep ahead of the dark.</p></div>
      <div class="rn-tier"><button type="button" class="ghost" data-t="-1" aria-label="An easier tier" ${t <= 1 ? 'disabled' : ''}>&minus;</button><div><b>Tier ${t}</b><span>level ${riftLevel(t)}${past > 0 ? `, ${past} past the last` : ''}</span></div><button type="button" class="ghost" data-t="1" aria-label="A harder tier" ${t >= top ? 'disabled' : ''}>+</button>
        <div class="rn-best">${b ? `<i class="rn-g g-${b.g}">${b.g}</i><span>${b.m} marks<small>best time ${clock(b.t)}</small></span>` : '<span class="dim">Not run yet<small>the first time, an Anvil Ward is in the cards</small></span>'}</div></div>
      <ul class="rn-how"><li><b>Four stretches, then a guardian.</b> Clear a lane and its gate opens.</li><li><b>The dark follows.</b> It takes your health while you stand in it.</li><li><b>Choose a door</b> after each stretch. The gift over it is yours.</li><li><b>Your grade turns cards:</b> three for an S, and your shard back.</li></ul>
      <div class="rn-go"><span class="rn-cost">${goodImg('tickets')}<b>1</b> Starglass Shard<small>you have ${p.tickets || 0}</small></span><button type="button" class="primary" data-go ${why ? 'disabled' : ''}>Go in</button></div>${why ? `<p class="rn-why">${esc(why)}</p>` : ''}`;
    this.panel.querySelector('[data-x]').onclick = () => this.toggle(false);
    for (const e of this.panel.querySelectorAll('[data-t]')) e.onclick = () => { this.tier = Math.max(1, Math.min(top, t + Number(e.dataset.t))); this.draw(); };
    this.panel.querySelector('[data-go]').onclick = () => { this.taught(); this.toggle(false); this.send({ type: 'echoRun', do: 'enter', tier: this.tier }); };
  }
  /** Every frame: the way as a line (you, the dark behind you), the glints, and the gifts written over the doors. */
  frame(renderer) {
    const w = this.now(), D = w && w.delve, on = !!(D && D.run && w.map && w.map.id === 'delve' && w.map.run);
    this.hud.classList.toggle('hidden', !on || D.state === 'done');
    if (this.was !== on) { this.was = on; document.body.classList.toggle('in-run', on); } // (2.68.1) no quest list in a run: its Go would only lead out
    const doors = on && D.doors ? D.doors : null, key = doors ? D.room + doors.join() : '';
    if (key !== this.shown) {
      this.shown = key; for (const l of this.labels) l.el.remove(); this.labels = [];
      if (doors) doorSpots(doors.length, flipOf(D.seed + D.room)).forEach((d, i) => { const G = GIFTS[doors[i]], el = document.createElement('div'); el.className = 'run-door'; el.style.setProperty('--gc', G.color); el.innerHTML = `${giftSign(doors[i])}<b>${G.name}</b><span>${G.line}</span>`; document.getElementById('world-ui').appendChild(el); this.labels.push({ el, d }); });
    }
    for (const l of this.labels) { const s = renderer.project(l.d.x, 3.5, l.d.z); l.el.style.transform = `translate(${Math.round(s.x)}px, ${Math.round(s.y)}px) translate(-50%, -100%)`; }
    if (!on || D.state === 'done') return;
    const last = D.room >= RUN.stretches, p = w.player, at = last ? 1 : Math.min(1, wayAt(p.x, p.z, w.map.run.flip) / WAY), dark = last ? 0 : Math.max(0, Math.min(1, (D.dark || 0) / WAY));
    const sig = `${D.room}|${D.glints}|${Object.entries(D.gifts || {}).map((x) => x.join('')).join()}|${p.bossLives}`;
    if (sig !== this.sig) {
      this.sig = sig;
      this.hud.innerHTML = `<div class="rh-steps">${Array.from({ length: RUN.stretches + 1 }, (_, i) => `<i class="${i < D.room ? 'past' : i === D.room ? 'now' : ''}${i === RUN.stretches ? ' boss' : ''}"></i>`).join('')}</div>${last ? '' : '<div class="rh-way"><div class="rh-dark"></div><div class="rh-me"></div></div>'}
        <div class="rh-row"><span class="rh-gl" title="Every ${RUN.glint.per} make you a little faster"><b>${D.glints}</b> ${D.glints === 1 ? 'glint' : 'glints'}</span><span class="rh-lives" title="Lives left">${'<i></i>'.repeat(Math.max(0, Math.min(8, p.bossLives || 0)))}</span>${Object.entries(D.gifts || {}).map(([g, n]) => `<span class="rh-gift" style="--gc:${GIFTS[g].color}" title="${GIFTS[g].name}: ${GIFTS[g].line}">${giftSign(g)}${n > 1 ? `<b>${n}</b>` : ''}</span>`).join('')}<span class="rh-t"></span><button type="button" class="ghost rh-out">Leave</button></div>`;
      const out = this.hud.querySelector('.rh-out'); out.onclick = () => { if (out.dataset.sure) this.send({ type: 'echoRun', do: 'home' }); else { out.dataset.sure = '1'; out.textContent = 'Lose this run?'; } };
    }
    const q = (c) => this.hud.querySelector(c), T = q('.rh-t'), c = clock(D.clock || 0);
    if (T.textContent !== c) T.textContent = c;
    if (!last) { q('.rh-dark').style.width = `${(dark * 100).toFixed(1)}%`; q('.rh-me').style.left = `${(at * 100).toFixed(1)}%`; this.hud.classList.toggle('near', dark > 0 && at - dark < 0.07); }
  }
  /** The run is over: its marks, one after another, then the cards. */
  finish(ev) {
    this.ev = ev; const M = ev.marks, row = (n, v, of, note) => `<div class="re-row"><span>${n}<small>${note}</small></span><b>${v}<i> / ${of}</i></b></div>`;
    this.end.innerHTML = `<div class="re-top"><i class="rn-g g-${M.grade}">${M.grade}</i><div><h2>Tier ${ev.tier} cleared</h2><p>${ev.best ? 'Your best here. ' : ''}${ev.opened ? `Tier ${ev.opened} is open.` : ''}${M.grade === 'S' ? ' Your shard came back.' : ''}</p></div></div>
      <div class="re-marks">${row('Time', M.clock, RUN.marks.clock, clock(ev.secs))}${row('Glints', M.glints, RUN.marks.glints, `${ev.glints} of ${ev.of}`)}${row('Falls', M.falls, RUN.marks.falls, ev.falls ? `${ev.falls}` : 'none')}</div><p class="re-say"></p><div class="re-cards"></div><button type="button" class="primary re-out hidden">Back to Haven</button>`;
    this.end.classList.remove('hidden');
    this.end.querySelector('.re-out').onclick = () => { this.end.classList.add('hidden'); this.send({ type: 'echoRun', do: 'home' }); };
    this.cardKey = ''; this.cards();
  }
  /** The cards as they stand (after each is turned). */
  cards() {
    if (this.end.classList.contains('hidden')) return;
    const r = this.now().player.run || {}, C = r.cards, all = C ? C.all : r.shown, root = this.end.querySelector('.re-cards');
    if (!all) return;
    const left = C ? C.left : 0, key = left + all.map((c) => (c.up ? 1 : 0)).join('');
    if (key === this.cardKey) return;
    this.cardKey = key;
    this.end.querySelector('.re-say').textContent = left ? `Turn ${left} card${left === 1 ? '' : 's'}` : 'What was under the others';
    this.end.querySelector('.re-out').classList.toggle('hidden', left > 0);
    if (!root.children.length) all.forEach((_, i) => { const b = document.createElement('button'); b.type = 'button'; b.className = 're-card'; b.innerHTML = '<span class="rc-in"><span class="rc-back"></span><span class="rc-face"></span></span>'; b.setAttribute('aria-label', `Card ${i + 1}`); b.style.setProperty('--i', i); b.onclick = () => { if (!b.classList.contains('up') && !b.disabled) this.send({ type: 'echoRun', do: 'card', i }); }; root.appendChild(b); });
    all.forEach((c, i) => {
      const b = root.children[i], show = c.up || (!left && c.k); b.disabled = !left;
      if (!show || b.classList.contains('up')) return;
      const f = b.querySelector('.rc-face'), best = BEST.has(c.k);
      b.classList.add('up', best ? 'best' : GOOD.has(c.k) ? 'good' : 'plain'); b.classList.toggle('missed', !c.up);
      if (c.item) { const e = this.cell(c.item); f.append(e); f.insertAdjacentHTML('beforeend', `<b>${esc(c.item.name)}</b><small>${c.k === 'alt' ? `For your ${c.item.alt ? c.item.alt[0].toUpperCase() + c.item.alt.slice(1) : 'others'}, in Storage` : c.k === 'flame' ? 'Better flames' : 'From a boss'}</small>`); }
      else f.innerHTML = `${goodImg(ICON[c.k], 'big')}<b>${c.n >= 1000 ? `${Math.round(c.n / 100) / 10}K` : c.n}</b><small>${NAME[c.k] || c.k}</small>`;
      if (c.up) this.sound.turn(best);
    });
  }
  /** Gone from the run some other way. */
  close() { this.end.classList.add('hidden'); }
}
