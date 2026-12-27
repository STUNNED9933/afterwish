// (2.51.3) Ko Ko, 25 Dec 2026: "even after loading, the game is frozen for a few seconds and so is when skills are cast for the first time".
// A graphics card gets a picture's program ready the first time it is really drawn with, whatever was compiled ahead of it, and on many PCs that takes a tenth
// of a second or more each. So behind the loading screen a double of the hero, in a world of its own that nobody keeps, casts every skill they know (and takes
// their other form, and casts those), and each is drawn a few times. Nothing of it is heard, saved or sent.
import { World } from '../sim/world.js';
import { CONFIG } from '../config.js';

const SLOTS = ['q', 'w', 'e', 'z', 'x', 'c', 'b1', 'b2', 'b3', 'en1', 'en2', 'fifth', 'r'];
const FORM_SLOTS = ['q', 'w', 'e', 'r'];
const copy = (v) => (v == null ? v : JSON.parse(JSON.stringify(v)));

/** What a rehearsal is good for: the same skills need no second one. */
export const rehearsalKey = (world) => {
  const p = world && world.player;
  return p ? [world.cls, p.spec || '', ...SLOTS.map((s) => (world.kit[s] && (world.kit[s].icon || world.kit[s].name)) || '-')].join('|') : '';
};

/**
 * Play it. save: this hero's; draw(world, dt): draw a frame of it; event(ev, world): show one thing that happened; wait(): the next frame;
 * going(): false to stop where it is. Resolves to the number of skills shown.
 */
export async function rehearse({ save, cls, map, at, wear, draw, event, wait, going, late = () => 0, budget = 9000, slots = SLOTS, form = true, foes = null }) {
  const t0 = performance.now();
  // (2.69.0) a shader is got ready off to the side now, so what is on screen is held, and drawn again, until nothing in it is waiting for one
  const settle = async (ms) => { const t = performance.now(); while (late() > 0 && going() && performance.now() - t < ms) { await wait(); draw(w, 0); } };
  const w = new World({ seed: 11, mode: 'explore', cls, save: copy(save) });
  if (map && (!w.map || w.map.id !== map)) w.loadMap(map, null);
  w.enemies.length = 0; w.camps = [];
  const p = w.player;
  Object.assign(p, copy(wear));
  p.x = p.px = at.x; p.z = p.pz = at.z; p.autoAttack = false;
  w.hitPlayer = () => 'miss';
  let shown = 0;
  const step = (n) => { for (let i = 0; i < n; i++) { p.hp = p.stats.maxHp; w.step(CONFIG.TICK); for (const e of w.events) { try { event(e, w); } catch { /* one that will not show is shown as before */ } } w.events.length = 0; } };
  const foe = () => {
    let e = w.enemies.find((x) => !x.dead);
    if (!e) { e = w.spawnEnemy('grunt', { x: at.x + 3, z: at.z, level: Math.max(1, p.level) }); }
    e.maxHp = e.hp = 1e12; e.state = 'chase'; e.x = e.px = p.x + 3; e.z = e.pz = p.z; e.stunT = 0;
    return e;
  };
  const show = async (slot) => {
    if (!w.kit[slot] || w.kit[slot].passive || !going() || performance.now() - t0 > budget) return;
    for (const k in p.cd) p.cd[k] = 0;
    p.mp = (p.stats && p.stats.maxMp) || p.mp; p.gale = 100; if (p.reso != null) p.reso = 100; p.castLock = 0; p.dead = false;
    const e = foe();
    w.castPaid = false;
    try { w.command({ type: 'cast', slot, x: e.x, z: e.z, free: true }); } catch { return; }
    shown++;
    for (const n of [2, 6, 12, 24]) { step(n); draw(w, n / 60); await settle(1200); await wait(); }
  };
  try {
    foe(); step(4); draw(w, 1 / 60); await settle(2500); await wait();
    w.command({ type: 'attack', id: foe().id });
    for (const n of [6, 12, 20]) { step(n); draw(w, n / 60); await settle(1200); await wait(); }
    w.command({ type: 'parry' }); step(3); draw(w, 0.05); await wait();
    if (foes) { for (const k of foes) { const e = w.spawnEnemy(k, { x: p.x + 3, z: p.z + 2, level: Math.max(1, p.level) }); if (e) { e.maxHp = e.hp = 1e12; e.state = 'chase'; } } step(6); for (let i = 0; i < 3; i++) { draw(w, 0.05); await settle(2500); await wait(); } } // (2.74.0) who else will be there
    for (const s of slots) if (s !== 'r') await show(s);
    await show('r');
    step(60); draw(w, 0.2); await wait();
    // the other form (T), a few frames for its body to come, then its own skills
    if (!form) return shown;
    if (p.spec && !p.form && typeof w.enterForm === 'function') { try { w.enterForm(p.spec); } catch { /* no form yet */ } }
    if (p.form) { for (let i = 0; i < 4; i++) { step(4); draw(w, 4 / 60); await wait(); } for (const s of FORM_SLOTS) await show(s); }
  } catch (err) { console.warn('rehearsal', err); }
  return shown;
}
