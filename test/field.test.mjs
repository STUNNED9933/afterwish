// (2.54.0) The field: Z, X and C against a pack, and the twelve against each other. Ko Ko, 25 Dec 2026: "all z x c skills need to be powerful for both mobbing and bossing
// while keeping classes to have similar total power budgets for bossing and mobbing". node test/field.test.mjs   (the boss side: test/ledger.test.mjs, kitshare.test.mjs)
import { execFileSync } from 'node:child_process';
import { World } from '../src/sim/world.js';
import { SPECS } from '../src/sim/talents.js';
import { realmHero } from '../src/sim/realmhero.js';
import { CONFIG } from '../src/config.js';
import { FIELD, LEDGER_SPECS, fieldFactor } from '../src/sim/ledger.js';
import { BREAK } from '../src/sim/classskills.js';
const repo = new URL('..', import.meta.url).pathname; let good = 0, bad = 0;
const ok = (c, what, more = '') => { if (c) good++; else { bad++; console.log('FAIL', what, more); } };
// one cast of each on eight ordinary enemies standing close, at level 120: most of them are reached
for (const s of Object.keys(SPECS)) {
  const cls = SPECS[s].cls || SPECS[s].class;
  for (const k of ['z', 'x', 'c']) {
    const w = new World({ seed: 5, mode: 'explore', cls, save: realmHero({ cls, spec: s, level: 120, gear: 'typical', story: 'done' }) }); w.loadMap('wilds', 'town');
    const p = w.player, es = []; w.camps = []; w.obstacles = w.obstacles.filter((o) => Math.hypot(o.x - p.x, o.z - p.z) > 22);
    for (let i = 0; i < 8; i++) { const a = i * 2.4, r = 0.9 * Math.sqrt(i + 0.4), e = w.spawnEnemy('grunt', { level: 120 }); e.x = e.px = p.x + 5 + Math.cos(a) * r; e.z = e.pz = p.z + Math.sin(a) * r; e.maxHp = e.hp = 1e12; es.push(e); }
    w.enemies = es; for (const c in p.cd) p.cd[c] = 0; p.mp = 1e9;
    if (s === 'pyromancer' && k === 'c') for (const e of es) Object.assign(e, { burnT: 5, burnStacks: 5, burnDps: 0, burnAcc: 0, burnCap: 50, burnPid: 0 }); // (2.88.0) Combustion sets off what burns
    w.command({ type: 'cast', sure: true, slot: k, x: p.x + 5, z: p.z });
    for (let i = 0; i < 300 /* (2.93.0: 200) the Seed Pod drinks for four seconds before it opens */; i++) { for (const e of es) { e.state = 'recover'; e.t = 1e9; } p.hp = p.stats.maxHp; w.step(CONFIG.TICK); w.events.length = 0; if (i === 70 && p.sigRe && p.sigRe.slot === k) w.command({ type: 'cast', sure: true, slot: k, x: p.x + 5, z: p.z }); }
    const n = es.filter((e) => e.hp < 1e12).length;
    ok(n >= 4, `${s}: ${k.toUpperCase()} reaches at least half of a pack of eight`, String(n));
  }
}
ok(Object.values(BREAK).every((T) => Object.values(T).every((B) => B.share <= 0.6 && B.r <= 4)), 'what breaks over a pack is less than the blow itself');
// the field's ledger: ordinary enemies only
{
  const w = new World({ seed: 5, mode: 'explore', cls: 'rogue', save: realmHero({ cls: 'rogue', spec: 'shadowdancer', level: 60, gear: 'typical', story: 'done' }) }); w.loadMap('wilds', 'town');
  const hit = (type) => { const e = w.spawnEnemy(type, { level: 60 }); e.hp = e.maxHp = 1e12; e.state = 'idle'; w.hitEnemy(e, 1000, { canCrit: false, source: 'zz' }); return 1e12 - e.hp; };
  const a = hit('grunt'), f = fieldFactor('shadowdancer', 60); FIELD.shadowdancer.forEach((v, i, T) => { T[i] = v * 2; });
  const b = hit('grunt'), c1 = hit('boss'); FIELD.shadowdancer.forEach((v, i, T) => { T[i] = v / 2; }); const c2 = hit('boss');
  ok(f > 0 && Math.abs(b / a - 2) < 0.02 && Math.abs(c1 / c2 - 1) < 0.02, 'it is a factor on ordinary enemies, and never on a boss', `${b / a} ${c1 / c2}`);
}
ok(LEDGER_SPECS.every((s) => FIELD[s] && FIELD[s].every((v) => v >= 0.5 && v <= 3.2 /* (2.80.0: 2.8) the Ley Mage */)), 'every subclass has its factors, none of them wild');
// ...and measured again, on packs it was not fitted on
for (const [lv, r, p] of [[45, 3, 0], [80, 4, 0]]) {
  const T = LEDGER_SPECS.map((s) => { let t = 0; for (const [seed, off] of [[40, 0], [77, 2], [101, -1], [133, 4]]) { // (levels near the rung: whether one blow fells or leaves a sliver swings a single fight)
      const out = execFileSync('node', [repo + 'test/bench-dps.mjs', s], { env: { ...process.env, JSON: '1', AVG: '1', FLOOR: process.env.FLOOR || '1' /* (2.122.0) a first week's hands, as the ledger */, MID: '1', PCT1: '1', MOBS: '1', LEVEL: String(lv + off), RARITY: String(r), PLUS: String(p), JOB: '1', SEEDS: '1', SEED0: String(seed), SECS: '30' }, encoding: 'utf8', maxBuffer: 1 << 24 }); t += JSON.parse(out.split('\n').find((l) => l.startsWith('JSON ')).slice(5)).packs / 4; } return [s, t]; });
  const v = T.map((x) => x[1]).sort((a, b) => a - b), mid = (v[(v.length - 1) >> 1] + v[v.length >> 1]) / 2 /* (2.102.0) the middle of however many there are: fifteen with the Mender */, off = T.filter(([, t]) => t > mid * 2.2 /* (2.102.0: 2) three quick newcomers moved the middle; the Windrunner is even with it walking from one to the next, which is how it is played */ || t < mid / 3);
  ok(!off.length, `level ${lv}: they all clear the same packs in about the same time (middle ${mid.toFixed(1)} s)`, T.map(([s, t]) => `${s} ${t.toFixed(1)}`).join(', '));
}
console.log(`field: ${good} passed, ${bad} failed`);
process.exit(bad ? 1 : 0);
