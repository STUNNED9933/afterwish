// (1.26.2) The Combat Power each quest boss asks for: enough to beat it in about BOSS_CP.ttk seconds of standing and
// hitting (a real fight, with moving and dodging, takes longer). Run: node test/boss-cp.mjs [--write]
//  1. A ladder of heroes, every class, from level 40 in Common gear to level 30 Eternals with Job Advancement: each one's
//     Combat Power (as the game shows it) and how hard it hits a boss that stands still (20 s of attacks and skills).
//  2. Damage per second from Combat Power, through the ladder's rungs (the middle of the four classes on each).
//  3. Each quest boss's health where it stands (on every world tier, for the ones the tiers change), and the Combat
//     Power whose damage per second takes it down in that time. --write puts the table in src/sim/bosscp.js.
import { writeFileSync } from 'node:fs';
import { World } from '../src/sim/world.js';
import { CONFIG } from '../src/config.js';
import { MAPS } from '../src/sim/maps.js';
import { QUESTS } from '../src/sim/story.js';
import { SPECS } from '../src/sim/talents.js';
import { CAELUM } from '../src/sim/endgame.js';
import { rollEternal, fillSlots } from '../src/sim/eternal.js';
import { steadyRatings } from '../src/power.js';
import { geared } from './balance.mjs';

const TTK = 60; // (1.27: a minute, as the road's bosses are now sized: ROAD_BOSS_CAP)
const CLASSES = ['warrior', 'archer', 'rogue', 'mage'];
function late(cls, plus) {
  const s = geared(cls, 100, 6);
  for (const k in s.equipped) { s.equipped[k].plus = plus; s.equipped[k].stars = Math.round(plus / 2); }
  // (level 200) Wishborne is gone: the ladder's late heroes are plain level 100 (Hyper Stats come from levels past 100)
  return s;
}
function eternal(cls, lv) {
  const s = late(cls, 10);
  let k = 0.31;
  const rng = () => (k = (k * 9301 + 0.4927) % 1);
  for (const slot of ['weapon', 'helm', 'chest', 'boots', 'ring']) {
    const it = rollEternal(() => 0.7, 100, slot, cls);
    it.level = lv;
    fillSlots(it, rng);
    for (const ps of it.passives || []) ps.q = 0.7;
    s.equipped[slot] = it;
  }
  return s;
}
const LADDER = [
  ['L40 Common', (c) => geared(c, 40, 0)], ['L40 Uncommon', (c) => geared(c, 40, 1)], ['L40 Rare', (c) => geared(c, 40, 2)], ['L40 Epic', (c) => geared(c, 40, 3)], ['L70 Rare', (c) => geared(c, 70, 2)], ['L70 Epic', (c) => geared(c, 70, 3)],
  ['L100 Epic', (c) => geared(c, 100, 3)], ['L100 Legendary', (c) => geared(c, 100, 4)], ['L100 Mythic', (c) => geared(c, 100, 5)], ['L100 Immortal', (c) => geared(c, 100, 6)],
  ['Immortal +10', (c) => late(c, 10)], ['Eternal 10', (c) => eternal(c, 10)], ['Eternal 30', (c) => eternal(c, 30)], ['Eternal 30 + Job', (c) => eternal(c, 30), true],
];

function heroFrom(cls, save, job) {
  const w = new World({ seed: 3, mode: 'explore', cls, save: Object.assign(save, { tierMax: 5, worldTier: 5 }) });
  const p = w.player;
  for (let i = 0; i < 200; i++) for (const k of ['q', 'w', 'e', 'r', 'z', 'x', 'c'] /* (skills rework) each its own level */) if (p.skillPoints > 0) w.command({ type: 'rankUp', slot: k });
  w.step(CONFIG.TICK);
  if (p.level >= CONFIG.SPEC_LEVEL) {
    const spec = Object.keys(SPECS).find((s) => SPECS[s].cls === cls);
    w.command({ type: 'chooseSpec', id: spec }); w.step(CONFIG.TICK); w.command({ type: 'autoTalents' }); w.step(CONFIG.TICK);
    if (job) { p.job = { [spec]: 1 }; w.recalcStats(); }
  }
  return w;
}
/** Damage per second on a boss that stands still: 20 s of attacks and every skill as it comes back. */
function dpsOf(w) {
  const p = w.player;
  w.loadMap('cradle', null);
  const boss = w.enemies.find((e) => e.type === 'boss3');
  for (const o of w.enemies) if (o !== boss) { o.x = o.px = p.x + 300; o.z = o.pz = p.z + 300; o.state = 'recover'; o.t = 1e9; }
  const ranged = w.basic.range > 5;
  boss.hp = boss.maxHp = 1e18;
  w.enemyDefence = () => 0; // (level 200) damage before Defence: each boss's own is counted in the table
  boss.level = p.level; // (no level gap: the curve is of power alone)
  let t = 0, dealt = 0;
  while (t < 20) {
    boss.x = boss.px = p.x + (ranged ? 7 : 2.5); boss.z = boss.pz = p.z; boss.state = 'recover'; boss.t = 1e9;
    if (p.targetId !== boss.id) w.command({ type: 'attack', id: boss.id });
    // (1.35.3) the whole bar: the class skills and the subclass's book too (it pressed Q W E R only)
    for (const k of ['r', 'q', 'w', 'b3', 'b2', 'b1', 'c', 'x', 'z', 'e']) if (w.kit[k] && !w.kit[k].passive && p.cd[k] <= 0 && w.abilityUnlocked(k)) { w.command({ type: 'cast', slot: k, x: boss.x, z: boss.z }); break; }
    w.step(CONFIG.TICK); t += CONFIG.TICK;
    for (const ev of w.events) if (ev.type === 'damage' && ev.who === 'enemy' && ev.id === boss.id) dealt += ev.amount || 0;
    w.events.length = 0;
    p.hp = p.stats.maxHp;
  }
  return dealt / t;
}

// 1. the ladder
const rungs = [];
const med = (xs) => { const v = [...xs].sort((a, b) => a - b); return v.length % 2 ? v[(v.length - 1) / 2] : Math.sqrt(v[v.length / 2 - 1] * v[v.length / 2]); };
for (const [name, mk, job] of LADDER) {
  const row = [], cps = [], dpss = [];
  for (const cls of CLASSES) {
    const w = heroFrom(cls, mk(cls), job);
    const cp = steadyRatings(w).cp;
    const dps = dpsOf(w);
    cps.push(cp); dpss.push(dps);
    row.push(`${cls} ${cp.toExponential(2)} cp ${dps.toExponential(2)} dps`);
  }
  rungs.push([med(cps), med(dpss)]);
  console.log(name.padEnd(18), row.join('  '));
}
// 2. damage per second from Combat Power: the rungs' middles (median of the four classes), joined up log to log
// (kept rising: a rung that hits less than the one below takes its damage), straight on past either end
for (let i = 1; i < rungs.length; i++) rungs[i][1] = Math.max(rungs[i][1], rungs[i - 1][1] * 1.01);
rungs.sort((a, b) => a[0] - b[0]);
// (level 200) two rungs at one Combat Power (the Job adds damage, not power): keep the one that hits harder
for (let i = rungs.length - 1; i > 0; i--) if (rungs[i][0] <= rungs[i - 1][0] * 1.001) { rungs[i - 1][1] = Math.max(rungs[i - 1][1], rungs[i][1]); rungs.splice(i, 1); }
console.log('\nrungs (CP, DPS):', rungs.map(([c, d]) => `${c.toExponential(2)}:${d.toExponential(2)}`).join('  '));
const cpFor = (dps) => {
  const L = rungs.map(([c, d]) => [Math.log(c), Math.log(d)]), y = Math.log(dps);
  let i = L.findIndex((r) => r[1] >= y);
  if (i === 0) return rungs[0][0]; // (level 200) never below the ladder's first rung: no guessing past what was measured
  if (i < 0) i = L.length - 1;
  const [x0, y0] = L[i - 1], [x1, y1] = L[i];
  return Math.exp(x0 + ((y - y0) * (x1 - x0)) / (y1 - y0));
};

// 3. the bosses
const bossMap = (type) => Object.keys(MAPS).find((id) => MAPS[id].boss === type) || Object.keys(CAELUM.maps).find((id) => CAELUM.maps[id].boss === type);
const REF_DEF = 0; // (level 200) the ladder is measured with no Defence (dpsOf)
const table = {};
for (const [id, q] of Object.entries(QUESTS)) {
  const type = q.goal && q.goal.boss;
  if (!type) continue;
  const map = bossMap(type);
  if (!map) continue;
  const byTier = [];
  for (const tier of [1, 2, 3, 4, 5]) {
    const w = new World({ seed: 7, mode: 'explore', cls: 'warrior', save: Object.assign(geared('warrior', 100, 3), { worldTier: tier, tierMax: tier, quests: { l_vesper: { s: 'done', n: 1 } } }) }); // (level 200) Lacuna's at full strength (guide.js bossCp)
    w.loadMap(MAPS[map].lair || map, null);
    const e = w.enemies.find((x) => x.type === type);
    // (level 200) health as it is behind its Defence, against the boss the ladder hit (The Unmade, in the cradle)
    const eff = e ? (e.maxHp * (1 - REF_DEF)) / Math.max(0.1, 1 - w.enemyDefence(e)) : 0;
    const cp = e ? cpFor(eff / TTK) : null;
    byTier.push(cp ? +cp.toPrecision(2) : null);
  }
  table[id] = byTier.every((v) => v === byTier[0]) ? byTier[0] : byTier;
  console.log(id.padEnd(13), type.padEnd(13), map.padEnd(12), JSON.stringify(table[id]));
}
if (process.argv.includes('--write')) {
  writeFileSync(new URL('../src/sim/bosscp.js', import.meta.url), `// (1.26.2) The Combat Power each quest boss asks for (written by test/boss-cp.mjs: don't edit by hand, run it again).
// Enough to beat the boss in about ${TTK} s of standing and hitting, by a fit of damage per second against Combat Power
// over a ladder of heroes, from level 40 in Common gear to level 30 Eternals. One number, or one for each world tier I to V.
export const BOSS_CP = ${JSON.stringify(table, null, 1).replace(/\n\s*/g, ' ')};
export const BOSS_CP_TTK = ${TTK};
`);
  console.log('written: src/sim/bosscp.js');
}
