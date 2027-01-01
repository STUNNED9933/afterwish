// Shared set-up for the contract checks: a late-game hero of any class, subclass and form, facing a boss that
// stands still and cannot die, on an empty map. Everything here is found from the game's own data (CLASSES, SPECS,
// FORMS), so a new class, subclass or form is covered the day it is added, with no new test code.
import { World } from '../../src/sim/world.js';
import { CONFIG } from '../../src/config.js';
import { MAPS } from '../../src/sim/maps.js';
import { CLASSES } from '../../src/sim/classes.js';
import { SPECS } from '../../src/sim/talents.js';
import { FORMS } from '../../src/sim/forms.js';
import { geared } from '../balance.mjs';
export { World, CONFIG, MAPS, CLASSES, SPECS, FORMS };

export const TICK = CONFIG.TICK;
export const SLOTS = ['q', 'w', 'e', 'r'];

/** Every way a hero can be built: each class bare, each subclass, each subclass in its form. */
export function builds() {
  const out = [];
  for (const cls of Object.keys(CLASSES)) {
    out.push({ cls, spec: null, form: false, name: cls });
    for (const [spec, s] of Object.entries(SPECS)) if (s.cls === cls) {
      out.push({ cls, spec, form: false, name: `${cls}/${spec}` });
      if (FORMS[spec]) out.push({ cls, spec, form: true, name: `${cls}/${spec}/form` });
    }
  }
  return out;
}

export function lateSave(cls) {
  const s = geared(cls, 100, 6);
  for (const k in s.equipped) { s.equipped[k].plus = 10; s.equipped[k].stars = 5; }
  s.wish = 120; s.wishPts = 0; s.wishStats = { might: 50, swift: 40, keen: 30 };
  s.tierMax = 5; s.worldTier = 5;
  return s;
}

/** A level-100 hero of this build on an empty map, every skill ranked up and ready. */
export function hero({ cls, spec, form }, seed = 3, { preForm = [] } = {}) {
  const w = new World({ seed, mode: 'explore', cls, save: lateSave(cls) });
  const p = w.player;
  for (let i = 0; i < 200; i++) for (const k of SLOTS) if (p.skillPoints > 0) w.command({ type: 'rankUp', slot: k });
  w.step(TICK);
  if (w.tree()) { w.command({ type: 'autoTalents' }); w.step(TICK); } // (skills rework) on the skill page by job: every skill learnt (Z X C too)
  if (spec) { w.command({ type: 'chooseSpec', id: spec }); w.step(TICK); w.command({ type: 'autoTalents' }); w.step(TICK); }
  w.loadMap('spire', MAPS.spire.portals[0].to);
  for (const e of w.enemies) e.dead = true;
  w.enemies = [];
  // (what she sets down before changing: the Grovekeeper's spirits, which her form's skills work on)
  for (const k of form ? preForm : []) { p.cd[k] = 0; p.castLock = 0; w.command({ type: 'cast', sure: true, slot: k, x: p.x + 3, z: p.z }); for (let i = 0; i < 20; i++) w.step(TICK); }
  if (form) { if (!p.form) w.enterForm(spec); if (p.form) { p.form.t = 1e6; p.form.dur = 1e6; } }
  for (const k of Object.keys(p.cd)) p.cd[k] = 0;
  p.castLock = 0;
  return w;
}

/** A boss that stands still, never attacks and has more health than anything can take off. */
export function target(w, dist) {
  const p = w.player;
  const e = w.spawnEnemy('boss3', { x: p.x + dist, z: p.z, level: 100 });
  e.x = e.px = p.x + dist; e.z = e.pz = p.z;
  e.hp = e.maxHp = 1e15; e.state = 'recover'; e.t = 1e9; e.atkCds = {};
  return e;
}

/** Every number reachable from the world's moving parts must be a real number. Returns the first that isn't. */
export function badNumber(w) {
  const seen = new Set();
  const walk = (o, path, depth) => {
    if (o === null || typeof o !== 'object' || seen.has(o) || depth > 4) return null;
    seen.add(o);
    for (const k of Object.keys(o)) {
      const v = o[k];
      if (typeof v === 'number') { if (Number.isNaN(v)) return `${path}.${k} is NaN`; }
      else if (v && typeof v === 'object' && !(v instanceof Map) && !(v instanceof Set)) { const r = walk(v, `${path}.${k}`, depth + 1); if (r) return r; }
    }
    return null;
  };
  return walk(w.player, 'player', 0)
    || w.enemies.map((e, i) => walk(e, `enemies[${i}:${e.type}]`, 1)).find(Boolean)
    || (w.projectiles || []).map((e, i) => walk(e, `projectiles[${i}]`, 2)).find(Boolean) || null;
}
