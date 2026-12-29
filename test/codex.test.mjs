// (1.77) The Chain Codex (sim/codex.js): every hidden pair goes off when its two skills come one after the other, is
// found once (and kept), is never a follow-up's pair, and finding all four gives the subclass's title.
//   node test/codex.test.mjs
import './helpers/legacy-skills.mjs'; // (skills rework) the old way of opening skills, for checks written before the tree
const repo = new URL('..', import.meta.url).pathname.replace(/\/$/, '');
const { World } = await import(repo + '/src/sim/world.js');
const { CONFIG } = await import(repo + '/src/config.js');
const { SPECS } = await import(repo + '/src/sim/talents.js');
const { CODEX, CODEX_ENTRIES, CODEX_ALL, codexFound, cleanCodex } = await import(repo + '/src/sim/codex.js');
const { FOLLOWS } = await import(repo + '/src/sim/follows.js');
const { hasTitle } = await import(repo + '/src/sim/titles.js');
const { rebirthSave } = await import(repo + '/src/sim/rebirth.js');
const { geared } = await import(repo + '/test/balance.mjs');
let pass = 0, fail = 0;
const ok = (c, name, extra = '') => { if (c) pass++; else { fail++; console.log('FAIL ' + name + (extra ? '  ' + extra : '')); } };

function setup(spec) {
  const cls = SPECS[spec].cls;
  const w = new World({ seed: 11, mode: 'explore', cls, save: geared(cls, 100, 3) });
  const p = w.player;
  for (let i = 0; i < 200; i++) for (const k of ['q', 'w', 'e', 'r', 'z', 'x', 'c'] /* (skills rework) each its own level */) if (p.skillPoints > 0) w.command({ type: 'rankUp', slot: k });
  w.step(CONFIG.TICK);
  w.command({ type: 'chooseSpec', id: spec }); w.step(CONFIG.TICK);
  w.enemies.length = 0;
  const x0 = p.x, z0 = p.z;
  const es = [[3.5, 0], [5, 1.6], [5, -1.6], [7, 0]].map(([dx, dz]) => { const e = w.spawnEnemy('knight', { x: x0 + dx, z: z0 + dz, level: 100 }); e.maxHp = 1e10; e.hp = 5e9; e.aggro = false; e.state = 'recover'; e.t = 1e9; e.atkCd = 1e9; e.hx = dx; e.hz = dz; return e; });
  p.invuln = 1e9;
  const evs = [];
  const run = (secs) => { for (let i = 0; i < Math.round(secs * 60); i++) { for (const e of es) { e.x = e.px = x0 + e.hx; e.z = e.pz = z0 + e.hz; if (e.state !== 'stunned') e.state = 'recover'; e.t = 1e9; } w.step(CONFIG.TICK); evs.push(...w.events); w.events.length = 0; } };
  const cast = (k, secs = 0.5) => {
    for (const kk in p.cd) p.cd[kk] = 0; p.castLock = 0; p.dash = null; p.leap = null;
    const def = w.kit[k], tx = es[0].x, tz = es[0].z;
    if (def && (def.type === 'draw' || def.charge)) { w.command({ type: 'cast', slot: k, x: tx, z: tz, hold: true, free: true }); run(0.2); w.command({ type: 'castUp', slot: k, x: tx, z: tz }); }
    else w.command({ type: 'cast', slot: k, x: tx, z: tz, free: true });
    run(secs);
  };
  return { w, p, es, run, cast, evs };
}

ok(CODEX_ALL === 4 * Object.keys(SPECS).length, 'four for each of the twelve subclasses', String(CODEX_ALL));
for (const spec of Object.keys(CODEX_ENTRIES)) {
  const t = setup(spec);
  for (const E of CODEX_ENTRIES[spec]) {
    ok(!(FOLLOWS[spec] && FOLLOWS[spec][E.then] && FOLLOWS[spec][E.then].after === E.first), `${spec}: ${E.name} is not a follow-up's pair`);
    t.w.projectiles.length = 0; t.p.whirl = null; t.p.sigRe = null; t.p.ley = null; /* (2.90.0) nor a Ley Circle: pressed again it opens */ // (2.88.0: a Volcano still standing from the pair before would only blow its top)
    t.cast(E.first, 0.3); t.cast(E.then, 0.6);
    const fired = t.evs.filter((v) => v.type === 'chain' && v.name === E.name).length, got = t.evs.filter((v) => v.type === 'codexFound' && v.id === E.id).length;
    ok(fired >= 1 && got === 1 && t.p.codex[spec][E.id], `${spec}: ${E.first.toUpperCase()} then ${E.then.toUpperCase()} sets off ${E.name}, and it is found`, `${fired} ${got}`);
    t.evs.length = 0;
    t.run(CODEX.window + 0.5); // (so the next pair's first skill is not the second of another)
  }
  ok(codexFound(t.p, spec) === 4 && hasTitle(t.p, 'codex_' + spec), `${spec}: all four found, and its title`);
  // found once: again it goes off but is not "found" again
  const E = CODEX_ENTRIES[spec][0];
  t.evs.length = 0; t.cast(E.first, 0.3); t.cast(E.then, 0.5);
  ok(t.evs.some((v) => v.type === 'chain' && v.name === E.name) && !t.evs.some((v) => v.type === 'codexFound'), `${spec}: found once; it still goes off`);
}
{
  const t = setup('berserker'), E = CODEX_ENTRIES.berserker[0];
  t.cast(E.first, 0.3); t.run(CODEX.window + 0.3); t.cast(E.then, 0.5);
  ok(!t.evs.some((v) => v.type === 'chain' && v.name === E.name), 'too long between the two: nothing');
  const u = setup('berserker');
  u.w.practice = { god: true };
  u.cast(E.first, 0.3); u.cast(E.then, 0.5);
  ok(u.evs.some((v) => v.type === 'chain' && v.name === E.name) && !(u.p.codex.berserker && u.p.codex.berserker[E.id]), 'in the Practice Yard it goes off but is not found');
  t.p.codex = { berserker: { qe: 1, wq: 1 } };
  const re = rebirthSave(t.w.toSave(), () => null);
  ok(re.codex && re.codex.berserker.qe === 1, 'what was found is kept through rebirth');
  ok(JSON.stringify(cleanCodex({ berserker: { qe: 1, zz: 1 }, nobody: { qe: 1 } })) === JSON.stringify({ berserker: { qe: 1 } }), 'a save is cleaned');
}
console.log(`codex: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
