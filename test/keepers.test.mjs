// (2.77.2) A storage keeper in every town (src/sim/keepers.js): there, alone in their spot, and able to be walked up to.
import { World } from '../src/sim/world.js';
import { NPCS } from '../src/sim/story.js';
import { TOWN_IDS } from '../src/sim/maps.js';
import { KEEPERS } from '../src/sim/keepers.js';
let pass = 0, fail = 0; const ok = (c, n, x = '') => { if (c) pass++; else { fail++; console.log('FAIL ' + n + '  ' + x); } };
const names = Object.values(KEEPERS).map((k) => k.name.split(' ')[0]);
ok(names.join() === [...names].sort().join() && new Set(names.map((n) => n[0])).size === names.length, 'named in order, a letter each', names.join());
for (const town of [...TOWN_IDS, 'sunmere']) {
  const id = 'sk_' + town, K = NPCS[id]; ok(!!K && K.storage, `${town}: a keeper`); if (!K) continue;
  const w = new World({ seed: 1, mode: 'explore', cls: 'archer', save: { v: 2, cls: 'archer', level: 200 } }); w.loadMap(town, null);
  const [x, z] = K.at, near = w.obstacles.filter((o) => o.id !== id).map((o) => ({ o, d: Math.hypot(o.x - x, o.z - z) - (o.shape === 'box' ? Math.hypot(o.hw || 0, o.hd || 0) : o.r || 0) - 0.6 })).sort((a, b) => a.d - b.d)[0];
  ok(w.obstacles.some((o) => o.kind === 'npc' && o.id === id), `${town}: standing there`); ok(near.d > 0.5, `${town}: room around them`, `${near.o.kind} ${near.o.id || ''} ${near.d.toFixed(2)}`);
  const p = w.player; w.command({ type: 'move', x, z: z + 1.4 }); for (let i = 0; i < 60 * 9; i++) w.step(1 / 60);
  ok(Math.hypot(p.x - x, p.z - z) < 2.4, `${town}: a hero gets to them from the arrival point`, `${p.x.toFixed(1)}, ${p.z.toFixed(1)}`);
  ok(w.inTown(p), `${town}: storage works here`);
  p.bag.push({ id: 'z1', name: 'Test', slot: 'ring', rv: 5, tier: 10, ilvl: 10, rarity: 1 }); const k = p.bag.length - 1; w.command({ type: 'stashPut', index: k }); w.step(1 / 60); ok(p.stash && p.stash.items.some((it) => it.id === 'z1'), `${town}: a piece goes in`);
}
console.log(`keepers: ${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
