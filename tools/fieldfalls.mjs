// (2.101.0) Who falls out in the field, and how fast they clear it: each subclass, in the gear a player of the level usually has (sim/ledger.js LEDGER_RUNGS), an average player's hands (test/helpers/avgbot.mjs: a parry one time in two,
// a roll out of a red blow one time in two, a potion under 45%), alone on a map of its level for some minutes. bossttk.mjs is the same for the boss rooms.
//   node tools/fieldfalls.mjs [map:level,map:level...]     SPECS=a,b  MINS=5  SEEDS=11,23
import { World } from '../src/sim/world.js';
import { CONFIG } from '../src/config.js';
import { MAPS } from '../src/sim/maps.js';
import { SPECS as ALL } from '../src/sim/talents.js';
import { LEDGER_RUNGS } from '../src/sim/ledger.js';
import { geared } from '../test/balance.mjs';
import { realmHero } from '../src/sim/realmhero.js';
import { avgBot } from '../test/helpers/avgbot.mjs';
const T = CONFIG.TICK, MINS = Number(process.env.MINS) || 5, SEEDS = (process.env.SEEDS || '11,23').split(',').map(Number), WHO = process.env.SPECS ? process.env.SPECS.split(',') : Object.keys(ALL).filter((s) => s !== 'mender');
const WHERE = ((process.argv[2] || '').includes(':') ? process.argv[2] : 'longnight:61,sporefall:61,skullhollow:150').split(',').map((x) => x.split(':')).map(([m, l]) => [m, Number(l) || MAPS[m].level]);
export function field(spec, map, lv, seed) {
  const cls = ALL[spec].cls, R = LEDGER_RUNGS.reduce((r, x) => (lv >= x.level - 5 ? x : r), LEDGER_RUNGS[0]), save = geared(cls, lv, R.rarity); for (const k in save.equipped) { save.equipped[k].plus = R.plus; save.equipped[k].stars = Math.round(R.plus / 2); }
  const made = process.env.REALM ? realmHero({ cls, spec, level: lv, gear: 'typical', story: true, seed }) : null; // (2.102.0) REALM=1: in a Test Realm hero's gear instead, as tools/playtest/newplayer.py plays
  const w = new World({ seed, mode: 'explore', cls, save: made ? made.save || made : save, castTimes: true }); w.step(T); w.command({ type: 'chooseSpec', id: spec }); w.step(T); w.command({ type: 'autoTalents' }); w.step(T); if (R.job) { w.player.job = { [spec]: 1 }; w.recalcStats(); }
  w.loadMap(map, 'town'); w.botSeed = seed; const p = w.player, by = {}, seen = new Set(), ranged = w.basic.range > 5; let falls = 0, kills = 0, wait = 0, low = 0, target = null, stuck = 0, was = 0;
  for (let t = 0; t < MINS * 3600; t++) {
    if (p.dead) { if (!wait) { falls++; wait = 1; } if (++wait > 300) { p.dead = false; p.hp = p.stats.maxHp; p.state = 'idle'; wait = 0; w.loadMap(map, 'town'); } w.step(T); w.events.length = 0; continue; }
    if (p.hp < p.stats.maxHp * 0.45 && t % 30 === 0) w.command({ type: 'potion' }); if (p.hp < p.stats.maxHp * 0.3) low++;
    if (t % 20 === 0 || !target || target.dead) { let b = 1e9; target = null; for (const e of w.enemies) if (!e.dead && e.state !== 'spawn' && !e.ally && !e.def.boss) { const d = Math.hypot(e.x - p.x, e.z - p.z); if (d < b) { b = d; target = e; } } }
    if (target) {
      const e = w.enemies.find((q) => !q.dead && q.state === 'windup' && q.atk && Math.hypot(q.x - p.x, q.z - p.z) < 7); if (e) { const key = e.id + ':' + Math.round((w.time - e.t) * 10), rem = e.dur - e.t; if (rem < 0.2 && !seen.has(key)) { seen.add(key); if (w._avg && w._avg.rnd() < 0.5) { if (e.atk.parryable && e.atk.shape !== 'shot') w.command({ type: 'parry' }); else if (!(p.cd.e > 0)) w.command({ type: 'cast', slot: 'e', x: p.x - (e.x - p.x), z: p.z - (e.z - p.z) }); } } }
      const d = Math.hypot(target.x - p.x, target.z - p.z) - target.radius; if (t % 10 === 0) { if (d > 14) w.command({ type: 'move', x: target.x, z: target.z }); else avgBot(w, target, d, ranged); }
      if (t % 60 === 0) { const m = Math.hypot(p.x - was, p.z); was = p.x; stuck = Math.abs(m) < 0.01 ? stuck + 1 : 0; }
    }
    const hp0 = p.hp, live = w.enemies.filter((e) => !e.dead); w.step(T); for (const e of live) if (e.dead) kills++; if (hp0 - p.hp > p.stats.maxHp * 0.35) by.big = (by.big || 0) + 1; w.events.length = 0;
  }
  return { falls, kills, low: low / 60, by };
}
if (process.argv[1].endsWith('fieldfalls.mjs') && !/--(fit|part)/.test(process.argv.join(' '))) for (const [m, lv] of WHERE) { console.log(`${m} (map ${MAPS[m].level}), hero ${lv}: falls in ten minutes | kills a minute | seconds a minute under 30% health | blows of a third of the health`);
  for (const s of WHO) { const L = SEEDS.map((x) => field(s, m, lv, x)), a = (f) => L.reduce((n, r) => n + f(r), 0) / L.length; console.log('  ' + s.padEnd(13), (a((r) => r.falls) * 10 / MINS).toFixed(1).padStart(5), (a((r) => r.kills) / MINS).toFixed(1).padStart(7), (a((r) => r.low) / MINS).toFixed(1).padStart(6), (a((r) => r.by.big || 0) / MINS).toFixed(1).padStart(6)); } }
// node tools/fieldfalls.mjs --fit: sim/ledger.js FIELD (what a path deals to ordinary enemies) brought to the middle of the twelve in kills a minute, walking from one to the next as people do. (tools/fieldfit.mjs, before it, timed packs it stood
// beside: the Windrunner dealt double to make up for a slowness that nobody walking about ever saw, and cleared a map half as fast again as anybody.)
if (process.argv.includes('--fit') || process.argv.includes('--part')) {
  const L = await import('../src/sim/ledger.js'), { execFile } = await import('node:child_process'), fs = await import('node:fs'), file = new URL('../src/sim/ledger.js', import.meta.url).pathname, me = process.argv[1];
  const RUNG = { 30: 'keep', 45: 'dunes', 60: 'longnight', 80: 'glassfields', 100: process.env.M100 || 'lampisle', 200: process.env.M200 || 'skyroad' }, lvs = L.FIELD_LEVELS;
  if (process.argv.includes('--part')) { const F = JSON.parse(process.env.FIELD); for (const s in F) L.FIELD[s] = F[s]; const out = {}; for (const s of WHO) out[s] = lvs.map((lv) => SEEDS.reduce((n, x) => n + field(s, RUNG[lv], lv, x).kills, 0) / SEEDS.length / MINS); console.log('PART ' + JSON.stringify(out)); process.exit(0); }
  const F = JSON.parse(JSON.stringify(L.FIELD)), half = [WHO.filter((_, i) => i % 2), WHO.filter((_, i) => !(i % 2))];
  const measure = async () => Object.assign({}, ...(await Promise.all(half.map((h) => new Promise((res) => execFile('node', [me, '--part'], { env: { ...process.env, SPECS: h.join(','), FIELD: JSON.stringify(F) }, maxBuffer: 1e8 }, (_, o) => res(JSON.parse(String(o).split('\n').find((l) => l.startsWith('PART ')).slice(5)))))))));
  const show = (M) => lvs.forEach((lv, i) => console.log(`level ${lv}: ` + WHO.map((s) => `${s.slice(0, 6)} ${M[s][i].toFixed(0)}`).join('  '))), mid = (M, i) => { const o = WHO.map((s) => M[s][i]).sort((a, b) => a - b); return (o[5] + o[6]) / 2; };
  let M = await measure(); show(M); const want = lvs.map((_, i) => mid(M, i));
  for (let r = 0; r < (Number(process.env.ROUNDS) || 3); r++) {
    for (const s of WHO) { const g = lvs.map((lv, i) => Math.log(Math.max(0.5, Math.min(i > 4 ? 1.6 : 2.4, F[s][i] * (want[i] / M[s][i]) ** 0.8)))); F[s] = g.map((v, i) => { const n = [g[i - 1], g[i + 1]].filter((x) => x != null), m = n.reduce((x, y) => x + y, 0) / n.length; return Math.round(Math.exp(v * 0.75 + m * 0.25) * 100) / 100; }); }
    M = await measure(); console.log(`round ${r + 1}`); show(M);
    const s = fs.readFileSync(file, 'utf8'), a = s.indexOf('// @field-table'), b = s.indexOf('// @field-end'); fs.writeFileSync(file, s.slice(0, a) + '// @field-table\nexport const FIELD = {\n' + Object.entries(F).map(([k, v]) => `  ${k}: [${v.join(', ')}],`).join('\n') + '\n};\n' + s.slice(b));
  }
}
