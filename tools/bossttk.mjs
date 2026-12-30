// (2.16.0) How long each boss with a room of its own takes a hero of its level, in the gear such a player usually has,
// played as an average player would (sim/ledger.js's rungs, the bench's habits: skills a moment late, a parry one time
// in two, dodging now and then), with Bossing 2.0 on (lives, the Break, the mechanics: the bot steps into the light
// and hits through a channel or the wards as a player would). Reports the fight's length and the lives used.
//   node tools/bossttk.mjs [boss,boss...]      SPECS=berserker,pyromancer  MAX=600 (seconds)
import { World } from '../src/sim/world.js';
import { CONFIG } from '../src/config.js';
import { MAPS } from '../src/sim/maps.js';
import { ENEMIES } from '../src/sim/defs.js';
import { SPECS as ALL } from '../src/sim/talents.js';
import { LEDGER_RUNGS } from '../src/sim/ledger.js';
import { BOSS_MECH, LIVES, BOSS_TARGET, BOSS_GROUP, BOSS_TUNE } from '../src/sim/bossing.js';
import fs from 'node:fs';
import { geared } from '../test/balance.mjs';
import { avgBot, answerDance } from '../test/helpers/avgbot.mjs'; // (the bench's average player: what the subclasses are evened on)
const T = CONFIG.TICK, MAX = Number(process.env.MAX) || 600;
const pickSpecs = (process.env.SPECS || 'berserker,sharpshooter,assassin,pyromancer').split(',');
const rooms = Object.entries(MAPS).filter(([id, m]) => m.bossOnly && m.boss && ENEMIES[m.boss] && !['starwell', 'tear', 'lastmoment', 'holding', 'throne'].includes(id));
const arg = process.argv.slice(2).find((a) => !a.startsWith('--'));
const want = arg ? arg.split(',') : null;
function gearFor(lv) {
  const R = LEDGER_RUNGS;
  let r = R[0];
  for (const x of R) if (lv >= x.level - 5) r = x;
  return r;
}
const LV = {};
function bossLevel(mapId) {
  if (LV[mapId] != null) return LV[mapId];
  const w = new World({ seed: 1, mode: 'explore', cls: 'warrior', save: geared('warrior', 1, 0) });
  w.loadMap(mapId, 'town');
  const b = w.enemies.find((e) => e.def.boss && !e.dead);
  return (LV[mapId] = b ? b.level : 0);
}
export function fight(spec, mapId, opts = {}) {
  const M = MAPS[mapId], cls = ALL[spec].cls;
  const lv = Math.min(200, opts.level || bossLevel(mapId) || M.level); // the boss's own level (the Warden is 40, in a room off a level-30 map)
  const R = gearFor(lv);
  const save = opts.save || geared(cls, lv, R.rarity); // (opts.save: a hero of one's own, e.g. the Test Realm's)
  if (!opts.save) for (const k in save.equipped) { save.equipped[k].plus = R.plus; save.equipped[k].stars = Math.round(R.plus / 2); }
  const w = new World({ seed: opts.seed || 11, mode: 'explore', cls, save, castTimes: opts.castTimes ?? process.env.CAST === '1' }); // (CAST=1: with cast times, as the game plays)
  w.step(T);
  w.command({ type: 'chooseSpec', id: spec }); w.step(T); w.command({ type: 'autoTalents' }); w.step(T);
  if (R.job && !opts.save) { w.player.job = { [spec]: 1 }; w.recalcStats(); }
  if (process.env.ENL && lv >= 100 && !opts.save) { w.player.enlight = Number(process.env.ENL); w.recalcStats(); for (let i = 0; i < 12; i++) for (const k of ['en1', 'en2']) w.command({ type: 'rankUp', slot: k }); w.step(T); } // (2.84.0) ENL=2: with X and C, as a hero of that level has them
  w.loadMap(mapId, 'town');
  for (let i = 0; i < 30; i++) w.step(T);
  const b = w.enemies.find((e) => e.def.boss && !e.dead && e.type === M.boss) || w.enemies.find((e) => e.def.boss && !e.dead);
  if (!b) return null;
  if (b.lairHold) { if (opts.diff && opts.diff !== 'normal') { w.realm = { exp: 1, cd: 1, log: [], tot: {} }; w.lairPick(opts.diff); w.realm = null; } else w.lairPick('normal'); } // (opts.diff: easy, hard, nightmare, open or not)
  if (b.offerT > 0) return null;
  const p = w.player;
  p.x = p.px = b.x - 7; p.z = p.pz = b.z;
  w.botSeed = opts.seed || 0;
  const ranged = w.basic.range > 5, seen = new Set();
  const bx = b.x, bz = b.z;
  let t = 0;
  for (; t < MAX * 60 && !b.dead; t++) {
    if (opts.freeze) { b.x = b.px = bx; b.z = b.pz = bz; b.state = 'recover'; b.t = 1e9; }
    if (p.dead) { w.step(T); w.events.length = 0; if (w.map.id !== mapId) break; continue; }
    if (p.hp < p.stats.maxHp * 0.45 && t % 30 === 0) w.command({ type: 'potion' });
    const S = b.mech;
    // into the light, as a player would (a moment late)
    if (S && S.kind === 'haven' && S.t > 0.8 && Math.hypot(S.x - p.x, S.z - p.z) > S.safe * 0.6) { if (t % 10 === 0) w.command({ type: 'move', x: S.x, z: S.z }); w.step(T); w.events.length = 0; continue; }
    // (2.17.0) Her light (the Weight: world.js checkLights): its shield breaks when a hero has stood in the pool for two
    // seconds. Walk into it, as a player would; before, the bot never did, and the fight stopped at 75% for good
    if (b.lightShield && Math.hypot(b.lightShield.x - p.x, b.lightShield.z - p.z) > b.lightShield.r * 0.5) { if (t % 10 === 0) w.command({ type: 'move', x: b.lightShield.x, z: b.lightShield.z }); w.step(T); w.events.length = 0; continue; }
    let target = b;
    if (S && S.kind === 'ward') { const ward = S.ids.map((id) => w.enemyById(id)).find((x) => x && !x.dead); if (ward) target = ward; }
    // the boss's wind-ups: a parry one time in two, a roll out of a red one one time in two
    if (b.state === 'windup' && b.atk) {
      const key = b.id + ':' + Math.round((w.time - b.t) * 10), rem = b.dur - b.t;
      if (w.kit.c && w.kit.c.sig === 'moon' && !(p.cd.c > 0) && !p.moon && rem < 0.7 && !seen.has('m' + key)) { seen.add('m' + key); if (w._avg && w._avg.rnd() < 0.6) { seen.add(key); w.command({ type: 'cast', slot: 'c', x: b.x, z: b.z }); } } // (2.82.0)
      if (rem < 0.2 && !seen.has(key)) { seen.add(key); if (w._avg && w._avg.rnd() < 0.5) { if (b.atk.parryable && b.atk.shape !== 'shot') w.command({ type: 'parry' }); else if (!(p.cd.e > 0)) w.command({ type: 'cast', slot: 'e', x: p.x - (b.x - p.x), z: p.z - (b.z - p.z) }); } }
    }
    // (2.16.8) a doom mark under the hero: out of it, three times in four (an average player; it hits for a share of
    // health whatever the boss's damage, so a bot standing in every one fell in any long endgame fight)
    { const f = (w.falls || []).find((x) => x.doom && x.t >= 0 && x.t < x.dur && x.x != null && !seen.has('f' + x.tele?.id) && Math.hypot(x.x - p.x, x.z - p.z) < x.r + 0.6);
      if (f) { seen.add('f' + f.tele?.id); if (!w._avg || w._avg.rnd() < 0.75) { const a = Math.atan2(p.z - f.z, p.x - f.x) || 0; w.command({ type: 'move', x: f.x + Math.cos(a) * (f.r + 2.5), z: f.z + Math.sin(a) * (f.r + 2.5) }); for (let i = 0; i < 40 && !b.dead; i++) { w.step(T); w.events.length = 0; t++; } continue; } } }
    // (2.16.8) stuck (the boss unhurt for 6 s, the hero alive and near): step round it, as a player would. Two
    // pathfinders could stand 3 m apart either side of a pillar for minutes, and the fight read as lost
    if (b.hp < (b._lastHp ?? Infinity) - 1) { b._lastHp = b.hp; b._hurtAt = t; }
    if (t - (b._hurtAt ?? 0) > 360 && t % 120 === 0) { const a = (t / 120) * 2.1; w.command({ type: 'move', x: b.x + Math.cos(a) * 5, z: b.z + Math.sin(a) * 5 }); w.step(T); w.events.length = 0; continue; }
    if (b.dance || (w.blows && w.blows.length)) { if (answerDance(w, b, ranged)) { w.step(T); w.events.length = 0; continue; } } // (2.39.0)
    if (t % 10 === 0) avgBot(w, target, Math.hypot(target.x - p.x, target.z - p.z) - target.radius, ranged);
    w.step(T); w.events.length = 0;
  }
  return { secs: t / 60, dead: b.dead, left: b.dead ? 0 : b.hp / b.maxHp, downs: LIVES.n - (p.livesMap === mapId ? p.bossLives : LIVES.n), breaks: b.brkN || 0, mechs: b.mechDone || 0, level: lv, rarity: R.rarity, plus: R.plus };
}
function medianOf(a) { const s = a.slice().sort((x, y) => x - y), n = s.length; return n ? (s[(n - 1) >> 1] + s[n >> 1]) / 2 : 0; }
function measureBoss(id) {
  const out = [];
  for (const spec of pickSpecs) for (const seed of (process.env.SEEDS || '11,23').split(',').map(Number)) { const r = fight(spec, id, { seed }); if (r) out.push(r); }
  // a fight not won counts as twice the limit (it is far too long)
  return { secs: medianOf(out.map((r) => (r.dead ? r.secs : MAX * 2))), downs: out.reduce((a, r) => a + r.downs, 0) / Math.max(1, out.length), n: out.length, lost: out.filter((r) => !r.dead).length };
}
function writeTune() {
  const file = new URL('../src/sim/bossing.js', import.meta.url).pathname, src = fs.readFileSync(file, 'utf8');
  const a = src.indexOf('// @boss-tune ('), b = src.indexOf('// @boss-tune-end');
  const body = '// @boss-tune (tools/bossttk.mjs --fit rewrites from here to the end marker): type -> [health, damage]\nexport const BOSS_TUNE = {\n' + Object.entries(BOSS_TUNE).map(([k, v]) => `  ${k}: [${v.map((x) => Number(x.toFixed(3))).join(', ')}],`).join('\n') + '\n};\n';
  fs.writeFileSync(file, src.slice(0, a) + body + src.slice(b));
}
// (2.16.0) the Echo Gauntlet's first floor: each boss of its pool, at the hero's own level (two levels), fitted to its
// floor's length (G_TUNE in sim/gauntlet.js)
export function gfight(spec, type, lv, seed = 11, even = false) { // (`even`: the World Boss's bar, tools/glow.mjs)
  const cls = ALL[spec].cls, R = gearFor(lv);
  const save = geared(cls, lv, R.rarity);
  for (const k in save.equipped) { save.equipped[k].plus = R.plus; save.equipped[k].stars = Math.round(R.plus / 2); }
  const w = new World({ seed, mode: 'explore', cls, save });
  w.step(T); w.command({ type: 'chooseSpec', id: spec }); w.step(T); w.command({ type: 'autoTalents' }); w.step(T);
  if (R.job) { w.player.job = { [spec]: 1 }; w.recalcStats(); }
  w.loadMap('gauntlet', 'town'); w.step(T);
  w.gRun = { even, plan: { week: 0, floors: [type], mods: [] }, floor: 0, at: w.time, next: 0, phase: 'rest', bossId: null, floorAt: 0, until: w.time + 3600, splits: [] };
  w.gauntletFloor();
  const b = w.enemies.find((e) => e.gauntlet && !e.dead), p = w.player;
  p.x = p.px = b.x - 7; p.z = p.pz = b.z;
  w.botSeed = seed;
  const ranged = w.basic.range > 5;
  let t = 0;
  for (; t < MAX * 60 && !b.dead; t++) {
    if (p.dead) { w.step(T); w.events.length = 0; if (w.map.id !== 'gauntlet') break; continue; }
    if (p.hp < p.stats.maxHp * 0.45 && t % 30 === 0) w.command({ type: 'potion' });
    const S = b.mech;
    if (S && S.kind === 'haven' && S.t > 0.8 && Math.hypot(S.x - p.x, S.z - p.z) > S.safe * 0.6) { if (t % 10 === 0) w.command({ type: 'move', x: S.x, z: S.z }); w.step(T); w.events.length = 0; continue; }
    let target = b;
    if (S && S.kind === 'ward') { const ward = S.ids.map((id) => w.enemyById(id)).find((x) => x && !x.dead); if (ward) target = ward; }
    if (b.dance || (w.blows && w.blows.length)) { if (answerDance(w, b, ranged)) { w.step(T); w.events.length = 0; continue; } } // (2.39.0)
    if (t % 10 === 0) avgBot(w, target, Math.hypot(target.x - p.x, target.z - p.z) - target.radius, ranged);
    w.step(T); w.events.length = 0;
  }
  return { secs: t / 60, dead: b.dead };
}
if (process.argv[1] && process.argv[1].endsWith('bossttk.mjs') && process.argv.includes('--gauntlet')) {
  const { G_TUNE, G_POOL, GAUNTLET } = await import('../src/sim/gauntlet.js');
  const file = new URL('../src/sim/gauntlet.js', import.meta.url).pathname;
  for (let round = 0; round < 4; round++) {
    let worst = 0;
    for (const type of G_POOL) {
      const runs = [];
      for (const spec of pickSpecs) for (const lv of [100, 170]) { const r = gfight(spec, type, lv); runs.push(r.dead ? r.secs : MAX * 2); }
      const secs = medianOf(runs), k = Math.max(0.05, Math.min(20, GAUNTLET.floorSecs / Math.max(1, secs)));
      const T0 = G_TUNE[type] || [1, 1];
      G_TUNE[type] = [T0[0] * Math.pow(k, round < 2 ? 1 : 0.8), T0[1]];
      worst = Math.max(worst, Math.abs(Math.log(k)));
      console.log(`round ${round + 1} ${type.padEnd(16)} ${secs.toFixed(0).padStart(4)} s of ${GAUNTLET.floorSecs} -> health x${G_TUNE[type][0].toFixed(3)}`);
    }
    const src = fs.readFileSync(file, 'utf8'), a = src.indexOf('// @g-tune ('), b = src.indexOf('// @g-tune-end');
    fs.writeFileSync(file, src.slice(0, a) + '// @g-tune (tools/bossttk.mjs --gauntlet rewrites from here to the end marker): type -> [health, damage]\nexport const G_TUNE = {\n' + Object.entries(G_TUNE).map(([k, v]) => `  ${k}: [${v.map((x) => Number(x.toFixed(3))).join(', ')}],`).join('\n') + '\n};\n' + src.slice(b));
    if (worst < Math.log(1.15)) break;
  }
} else if (process.argv[1] && process.argv[1].endsWith('bossttk.mjs') && process.argv.includes('--check')) {
  // (2.16.0) one measuring pass, nothing rewritten: each fitted boss against its target
  let off = 0;
  for (const [id, M] of rooms.filter(([id, M]) => BOSS_GROUP[M.boss] && (!want || want.includes(id) || want.includes(M.boss)))) {
    const tgt = BOSS_TARGET[BOSS_GROUP[M.boss]], r = measureBoss(id), k = r.secs / tgt;
    if (k > 1.25 || k < 0.8) off++;
    console.log(`${M.boss.padEnd(16)} ${r.secs.toFixed(0).padStart(4)} s of ${tgt} (${k > 1.25 || k < 0.8 ? 'OFF' : 'ok '}), downs ${r.downs.toFixed(1)}, not won ${r.lost} of ${r.n}`);
  }
  console.log(`${off} off by more than 25%`);
} else if (process.argv[1] && process.argv[1].endsWith('bossttk.mjs') && process.argv.includes('--fit')) {
  // fit each boss's health (and damage, when an average hero falls too often) to its group's target
  const ids = rooms.filter(([id, M]) => BOSS_GROUP[M.boss] && (!want || want.includes(id) || want.includes(M.boss)));
  for (let round = 0; round < 4; round++) {
    let worst = 0;
    for (const [id, M] of ids) {
      const tgt = BOSS_TARGET[BOSS_GROUP[M.boss]], r = measureBoss(id);
      const T0 = BOSS_TUNE[M.boss] || [1, 1];
      const k = Math.max(0.05, Math.min(20, tgt / Math.max(1, r.secs)));
      const dmg = r.downs > 2 ? T0[1] * 0.8 : r.downs < 0.25 && T0[1] < 1 ? Math.min(1, T0[1] * 1.1) : T0[1];
      BOSS_TUNE[M.boss] = [T0[0] * Math.pow(k, round < 2 ? 1 : 0.8), dmg];
      worst = Math.max(worst, Math.abs(Math.log(k)));
      console.log(`round ${round + 1} ${M.boss.padEnd(16)} ${r.secs.toFixed(0).padStart(4)} s of ${tgt}, downs ${r.downs.toFixed(1)} -> health x${BOSS_TUNE[M.boss][0].toFixed(3)} damage x${BOSS_TUNE[M.boss][1].toFixed(2)}`);
    }
    writeTune();
    if (worst < Math.log(1.12)) break;
  }
} else if (process.argv[1] && process.argv[1].endsWith('bossttk.mjs')) {
  for (const [id, M] of rooms) {
    if (want && !want.includes(id) && !want.includes(M.boss)) continue;
    const row = [];
    for (const spec of pickSpecs) { const r = fight(spec, id); row.push(r ? `${spec.slice(0, 5)} ${r.dead ? (r.secs / 60).toFixed(1) + 'm' : 'NO ' + Math.round(r.left * 100) + '%'}${r.downs ? ' d' + r.downs : ''}` : `${spec.slice(0, 5)} -`); }
    console.log(`${(ENEMIES[M.boss].name || M.boss).slice(0, 26).padEnd(26)} lv ${String(M.level).padStart(3)} ${BOSS_MECH[M.boss] ? BOSS_MECH[M.boss].kind.padEnd(7) : '-'.padEnd(7)} | ${row.join(' | ')}`);
  }
}
