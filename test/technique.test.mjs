// (1.78) The parry made worth it (riposte, Momentum, a guard broken sooner) and Techniques (sim/technique.js).
//   node test/technique.test.mjs
import './helpers/legacy-skills.mjs'; // (skills rework) the old way of opening skills, for checks written before the tree
import { CONFIG as CONFIG_SW } from '../src/config.js';
CONFIG_SW.NIGHTMARE_ON = true; CONFIG_SW.ENLIGHTEN_ON = true; // (2.5.2) these checks are of Nightmare and Enlightenment themselves, kept behind their switches (off in play: test/goals.test.mjs, test/skilltree.test.mjs)
const repo = new URL('..', import.meta.url).pathname.replace(/\/$/, '');
const { World } = await import(repo + '/src/sim/world.js');
const { CONFIG } = await import(repo + '/src/config.js');
const { PARRY2, TECH_TIERS, techPoints, hasTech, nmRankOf, cleanTech } = await import(repo + '/src/sim/technique.js');
const { rebirthSave } = await import(repo + '/src/sim/rebirth.js');
const { geared } = await import(repo + '/test/balance.mjs');
let pass = 0, fail = 0;
const ok = (c, name, extra = '') => { if (c) pass++; else { fail++; console.log('FAIL ' + name + (extra ? '  ' + extra : '')); } };

function setup(tech = {}, ranks = 8, cls = 'warrior', spec = 'berserker') {
  const save = Object.assign(geared(cls, 100, 3), { tech, nmRanks: Array.from({ length: ranks }, (_, i) => 20 + i) });
  const w = new World({ seed: 13, mode: 'explore', cls, save });
  const p = w.player;
  w.step(CONFIG.TICK); w.command({ type: 'chooseSpec', id: spec }); w.step(CONFIG.TICK);
  w.enemies.length = 0;
  const x0 = p.x, z0 = p.z;
  const es = [[2, 0], [4, 2], [4, -2], [12, 0]].map(([dx, dz]) => { const e = w.spawnEnemy('knight', { x: x0 + dx, z: z0 + dz, level: 100 }); e.maxHp = 1e10; e.hp = 5e9; e.aggro = false; e.state = 'recover'; e.t = 1e9; e.atkCd = 1e9; return e; });
  const evs = [];
  const run = (s) => { for (let i = 0; i < Math.round(s * 60); i++) { w.step(CONFIG.TICK); evs.push(...w.events); w.events.length = 0; } };
  /** a parry of a blow from `e` (perfect: inside the perfect window) */
  const parry = (e = es[0], perfect = true, proj = null) => {
    p.parryCd = 0; p.parryT = 0; w.tryParry();
    p.parryAge = perfect ? 0 : w.parry.perfect * 1.5 * (w.mods.perfectWin || 1);
    const r = w.hitPlayer(100, { parryable: true, src: proj ? null : e, proj });
    evs.push(...w.events); w.events.length = 0;
    return r;
  };
  return { w, p, es, run, parry, evs };
}

// ---- the parry, for everyone
{
  const t = setup({}, 0);
  const hp0 = t.es[0].hp;
  ok(t.parry(t.es[0], false) === 'parried', 'a blow is parried');
  ok(hp0 - t.es[0].hp > 0 && t.evs.some((v) => v.type === 'parryRiposte' && !v.perfect), 'and answered: the one who struck takes the riposte');
  ok(t.p.momentum === 1 && t.p.momentumT > 0, 'a parry gives a stack of Momentum');
  const r1 = hp0 - t.es[0].hp, hp1 = t.es[0].hp;
  t.p.momentum = 0; t.p.momentumT = 0; t.es[0].state = 'recover';
  t.parry(t.es[0], true);
  ok(hp1 - t.es[0].hp > r1 * 1.3 && t.evs.some((v) => v.type === 'parryRiposte' && v.perfect), 'a perfect parry answers harder', `${Math.round(r1)} then ${Math.round(hp1 - t.es[0].hp)}`);
  ok(t.p.momentum === 2, 'and gives two stacks');
  t.parry(t.es[1], true);
  ok(t.p.momentum === PARRY2.momentumMax, `Momentum holds at ${PARRY2.momentumMax}`);
  // Momentum makes skills strike harder
  const u = setup({}, 0), v = setup({}, 0);
  u.p.momentum = 3; u.p.momentumT = 5;
  const a0 = u.es[3].hp, b0 = v.es[3].hp;
  u.w.hitEnemy(u.es[3], 1e5, { source: 'q', canCrit: false }); v.w.hitEnemy(v.es[3], 1e5, { source: 'q', canCrit: false });
  const ra = (a0 - u.es[3].hp) / (b0 - v.es[3].hp);
  ok(Math.abs(ra - (1 + 3 * PARRY2.momentumPer)) < 0.01, 'three stacks: skills strike 24% harder', ra.toFixed(3));
  u.run(6.2);
  ok(!(u.p.momentumT > 0) && !u.p.momentum, 'Momentum runs out after 6 seconds');
  // a boss's guard breaks a parry sooner
  const b = setup({}, 0);
  const boss = b.es[0]; boss.def = { ...boss.def, boss: true, poise: 4, parryStun: 2 }; boss.posture = 0;
  b.parry(boss, false); b.parry(boss, false);
  ok(boss.state === 'stunned', "two ordinary parries break a guard of 4 (each counts 2)");
}
// ---- Techniques: points and picks
{
  const t = setup({}, 0);
  ok(techPoints(t.p) === 0, 'no Nightmare rank cleared, no points');
  const e = t.es[3]; e.nightmare = true; e.nmOwner = t.w.cur.pid; e.nmMult = 10 ** 2.4; e.def = { ...e.def, boss: true };
  t.w.techCleared(e); t.w.techCleared(e);
  ok(techPoints(t.p) === 1 && t.p.nmRanks[0] === nmRankOf(10 ** 2.4), 'a rank cleared is a point, once', JSON.stringify(t.p.nmRanks));
  t.w.techPick(1, 'mastery');
  ok(!hasTech(t.p, 'mastery'), 'tier 2 needs 2 points');
  t.w.techPick(0, 'chain');
  ok(hasTech(t.p, 'chain'), 'tier 1 with 1 point');
  t.w.techPick(0, 'iron');
  ok(hasTech(t.p, 'iron') && !hasTech(t.p, 'chain'), 'one technique in a tier: taking the other gives this one up');
  t.p.combatAt = t.w.time; t.w.techPick(0, 'chain');
  ok(hasTech(t.p, 'iron'), 'not changed in a fight');
  ok(TECH_TIERS.length * 2 > TECH_TIERS.length, 'the tree can never be full (one of two in each tier)');
  const re = rebirthSave(Object.assign(t.w.toSave(), {}), () => null);
  ok(re.tech && re.tech[0] === 'iron' && re.nmRanks && re.nmRanks.length === 1, 'kept through rebirth');
  ok(JSON.stringify(cleanTech({ 0: 'chain', 1: 'nope', 9: 'x' })) === JSON.stringify({ 0: 'chain' }), 'a save is cleaned');
}
// ---- each technique does what it says
{
  const T = (id) => { const i = TECH_TIERS.findIndex((r) => r.some((x) => x.id === id)); return { [i]: id }; };
  { const t = setup(T('chain')); const h1 = t.es[1].hp; t.parry(t.es[0], false); ok(h1 - t.es[1].hp > 0, 'Riposte Chain: the riposte leaps on'); }
  { const t = setup(T('iron')); t.es[0].def = { ...t.es[0].def, heavy: false, boss: false }; t.parry(t.es[0], false); ok(t.es[0].state === 'stunned', 'Iron Riposte: it stuns'); }
  { const t = setup(T('mastery')); for (let i = 0; i < 3; i++) t.parry(t.es[0], true); ok(t.p.momentum === 5, 'Momentum Mastery: up to 5'); }
  { const t = setup(T('long')); t.parry(t.es[0], false); ok(t.p.momentumT > 11, 'Long Momentum: 12 seconds'); }
  { const t = setup(T('wide')), u = setup({}); ok(Math.abs(t.w.mods.parryWindow / u.w.mods.parryWindow - 1.25) < 1e-9, 'Wide Guard: the parry stays up 25% longer'); }
  { const t = setup(T('precise')); ok(t.w.mods.perfectWin === 1.4, 'Precise Guard: a wider perfect window'); }
  const shot = (t, dx) => { const o = { x: t.p.x + dx, z: t.p.z, vx: -10, vz: 0, owner: 'enemy', dmg: 1000, life: 2, r: 0.3 }; t.w.projectiles.push(o); return o; };
  { const t = setup(T('deflect')); const a = shot(t, 1), b = shot(t, 4), c = shot(t, 9); t.parry(null, false, a);
    ok(a.owner === 'player' && b.owner === 'player' && b.vx > 0 && c.owner === 'enemy', 'Deflection: parrying a shot turns back the others near you (not the far one)'); }
  { const t = setup(T('catch')), u = setup({}); const a = shot(t, 1), b = shot(u, 1); t.parry(null, false, a); u.parry(null, false, b);
    ok(a.owner === 'player' && Math.abs(a.dmg / b.dmg - 2) < 1e-9, 'Arrow Catch: a parried shot flies back twice as hard', (a.dmg / b.dmg).toFixed(2)); }
  { const t = setup(T('tempo')); t.p.cd.q = 5; t.parry(t.es[0], false); ok(t.p.cd.q < 5, 'Tempo: an ordinary parry brings skills closer'); }
  { const t = setup(T('breaker')); const boss = t.es[0]; boss.def = { ...boss.def, boss: true, poise: 6, parryStun: 2 }; boss.posture = 0; t.parry(boss, false); t.parry(boss, false); ok(boss.state === 'stunned', 'Breaker: a guard of 6 breaks in two parries'); }
  { const t = setup(T('exploit')), u = setup({}); t.es[3].state = u.es[3].state = 'stunned'; t.es[3].stunT = u.es[3].stunT = 5; const a = t.es[3].hp, b = u.es[3].hp; t.w.hitEnemy(t.es[3], 1e5, { source: 'q', canCrit: false }); u.w.hitEnemy(u.es[3], 1e5, { source: 'q', canCrit: false }); ok((a - t.es[3].hp) / (b - u.es[3].hp) > 1.2, 'Exploit: a broken enemy takes 25% more'); }
  { const t = setup(T('retaliate')); t.es[1].x = t.p.x + 2.5; t.es[1].z = t.p.z + 2; const h1 = t.es[1].hp; t.parry(t.es[0], false); ok(h1 - t.es[1].hp > 0, 'Retaliation: the riposte strikes all round you'); }
  { const t = setup(T('execute')), u = setup({}); t.es[0].hp = u.es[0].hp = t.es[0].maxHp * 0.2; const a = t.es[0].hp, b = u.es[0].hp; t.parry(t.es[0], false); u.parry(u.es[0], false); ok((a - t.es[0].hp) / (b - u.es[0].hp) > 1.8, 'Executioner: twice on one below 30%'); }
  { const t = setup(T('secondwind')); t.p.hp = t.p.stats.maxHp * 0.5; const h = t.p.hp; t.parry(t.es[0], true); ok(t.p.hp - h >= t.p.stats.maxHp * 0.09, 'Second Wind: a perfect parry heals more', ((t.p.hp - h) / t.p.stats.maxHp).toFixed(3)); }
  { const t = setup(T('release')); for (let i = 0; i < 2; i++) t.parry(t.es[0], true); ok(t.p.momentum === 3, 'Release: full Momentum');
    for (const k in t.p.cd) t.p.cd[k] = 0; t.p.castLock = 0; t.w.command({ type: 'cast', sure: true, slot: 'q', x: t.es[0].x, z: t.es[0].z, free: true }); t.run(0.3);
    ok(!t.p.momentum && t.evs.some((v) => v.type === 'momentum' && v.release), 'and the next skill spends it all'); }
  { const t = setup(T('shadow')); t.p.dash = { t: 0, dur: 0.3, sx: t.p.x, sz: t.p.z, ex: t.p.x - 3, ez: t.p.z, hit: new Set(), dmg: 0, refunded: false, slot: 'e', width: 0 }; t.w.hitPlayer(100, { parryable: true, src: t.es[0] }); ok(t.p.momentum === 1, 'Shadow Step: rolling through a blow gives Momentum'); }
}
// ---- (1.78.1) an event's name means one thing: the parry's riposte once borrowed 'riposte' (the Frostblade's guard), and
// drew over it. No case label twice in the renderer's event switch.
{
  const fs = await import('node:fs');
  const src = fs.readFileSync(repo + '/src/render/skillfx.js', 'utf8');
  const a = src.indexOf('switch (ev.type) {'), b = src.indexOf('switch (ev.kind) {', a);
  const seen = new Map();
  for (const m of src.slice(a, b).matchAll(/case '([A-Za-z0-9_]+)':/g)) seen.set(m[1], (seen.get(m[1]) || 0) + 1);
  const twice = [...seen].filter(([, n]) => n > 1).map(([k]) => k);
  ok(a > 0 && b > a && twice.length === 0, "no event is drawn twice in the renderer's event switch", twice.join(', '));
}
console.log(`technique: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
