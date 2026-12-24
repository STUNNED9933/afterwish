// (2.37.0) A skill learnt looks like itself, and is never a step down. Ko Ko, 24 Dec: "auto assign does not put point into
// twin fang, after leveling skill ui still shows flying dagger. actually i think twin fang being shoter range than the
// flying dagger makes it a downgrade".
//   node test/ownicons.test.mjs
import { CLASSES } from '../src/sim/classes.js';
import { World } from '../src/sim/world.js';
import { realmHero } from '../src/sim/realmhero.js';
import { SPECS } from '../src/sim/talents.js';
let pass = 0, fail = 0;
const ok = (c, name, extra = '') => { if (c) pass++; else { fail++; console.log('FAIL ' + name + (extra ? '  ' + extra : '')); } };
const family = (n) => n.replace(/ (I|II|III)$/, '');
for (const spec of Object.keys(SPECS)) {
  const cls = SPECS[spec].cls, base = CLASSES[cls].abilities, by = {};
  const add = (icon, name) => { if (icon && name) (by[icon] ||= new Set()).add(family(name)); };
  const hero = (level, sp = spec) => { const m = realmHero({ cls, spec: sp, level, gear: 'typical', story: true, seed: 7 }); return new World({ seed: 1, mode: 'explore', cls, save: m.save || m }); };
  for (const w of [hero(25, null), hero(45), hero(200)]) for (const [s, a] of Object.entries(w.kit)) if (a && a.name) add(a.icon || s, a.name);
  for (const s in base) add(base[s].icon || s, base[s].name);
  // (Cleave and the Bulwark's Cleave are one skill; so are the versions of a main attack)
  const shared = Object.entries(by).filter(([, v]) => v.size > 1).map(([k, v]) => `${k}: ${[...v].join(' / ')}`);
  ok(!shared.length, `${spec}: no two skills wear one icon`, shared.join(' | '));
  const w = hero(100);
  for (const s of ['z', 'x', 'c']) {
    const a = w.kit[s], b = base[s];
    if (!a || !b || a.name === b.name) continue;
    const reach = (k) => k.range || k.radius || 0;
    ok(a.type !== 'line' || reach(a) >= reach(b), `${spec}: ${a.name} reaches at least as far as the ${b.name} it replaces`, `${reach(a)} m, was ${reach(b)} m`);
    const S = w.player.stats;
    ok(a.dmg(S, 100) >= b.dmg(S, 100) * 0.99, `${spec}: ${a.name} strikes at least as hard as ${b.name}`, `${Math.round(a.dmg(S, 100))}, was ${Math.round(b.dmg(S, 100))}`);
  }
  // the first point of a new 2nd Job goes to the skill that changes a key
  const n = hero(45), tree = n.tree(), swaps = tree.filter((t) => t.src === 'spec' && t.kind === 'active' && ['z', 'x', 'c'].includes(t.slot));
  for (const t of tree) if (t.tab === 'j2' && t.kind === 'active') n.player.sk[t.id] = 0;
  const left = n.tabPoints.bind(n); let budget = swaps.length; n.tabPoints = (tab) => (tab === 'j2' ? Math.min(budget, left(tab)) : 0);
  const learn = n.treeLearn.bind(n); n.treeLearn = (id, q) => { const r = learn(id, q); if (r) budget--; return r; };
  n.treeAuto('j2');
  ok(swaps.every((t) => n.treeLevel(t) > 0), `${spec}: Auto Assign learns ${swaps.map((t) => t.name).join(', ')} first`);
}
console.log(`ownicons: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
