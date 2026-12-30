// (30 Dec 2026) How strong each floor is (src/sim/floors.js FLOOR_FIT): every path at the floor's own level, in the gear of that level, an average player's hands (tools/bladefit.mjs play). A floor's health is brought to
// where the middle path needs FLOORS.aim of its clock: about half on an ordinary floor, all of it at a small wall, a third more than there is at a big one.
//   node tools/floorfit.mjs 1-10 [--fit]     SPECS=a,b  SEEDS=11,23  UP=0 (levels above the floor's)  SKILL=0.5 (how often they parry or roll in time)
import fs from 'node:fs';
import * as F from '../src/sim/floors.js';
import { SPECS as ALL } from '../src/sim/talents.js';
import { hero, play } from './bladefit.mjs';
const SEEDS = (process.env.SEEDS || '11,23').split(',').map(Number), WHO = process.env.SPECS ? process.env.SPECS.split(',') : Object.keys(ALL).filter((s) => s !== 'mender'), UP = Number(process.env.UP) || 0, SKILL = Number(process.env.SKILL) || 0.5, FIT = process.argv.includes('--fit');
const med = (a) => { const s = a.slice().sort((x, y) => x - y), n = s.length; return (s[(n - 1) >> 1] + s[n >> 1]) / 2; };
const [a, b] = (process.argv.find((x) => /^\d/.test(x) && x !== process.argv[0]) || '1-10').split('-').map(Number), list = Array.from({ length: (b || a) - a + 1 }, (_, i) => a + i);
function one(n) {
  const cap = F.floorLimit(n) * 3, out = {};
  for (const s of WHO) { const L = SEEDS.map((x) => { const w = hero(s, Math.min(200, F.floorLevel(n) + UP), x); w.enterFloor(n); return w.delve && play(w, cap, SKILL); }).filter(Boolean); out[s] = { secs: L.reduce((m, r) => m + (r.won ? r.secs : cap), 0) / L.length, falls: L.reduce((m, r) => m + r.falls, 0) / L.length }; }
  return out;
}
for (const n of list) {
  const lim = F.floorLimit(n), want = lim * F.floorAim(n); let R, m;
  for (let r = 0; r < (FIT ? 4 : 1); r++) { R = one(n); m = med(WHO.map((s) => R[s].secs)); if (!FIT || Math.abs(m / want - 1) < 0.08) break; const f = F.floorFit(n); F.FLOOR_FIT[n] = [Number((f[0] * Math.max(0.15, Math.min(8, want / m)) ** 0.92).toPrecision(3)), f[1]]; }
  const v = WHO.map((s) => R[s].secs), slow = WHO.reduce((q, s) => (R[s].secs > R[q].secs ? s : q)), fast = WHO.reduce((q, s) => (R[s].secs < R[q].secs ? s : q)), stars = WHO.map((s) => F.floorStars(n, R[s].secs)), T = F.floorTwist(n);
  console.log(`floor ${String(n).padStart(2)} L${F.floorLevel(n)} ${(T ? T.name : F.floorBoss(n)).padEnd(18)} x${F.floorFit(n)[0]}  middle ${m.toFixed(0)}s of ${lim} | ${stars.filter((x) => x > 0).length}/${WHO.length} clear it, stars ${[1, 2, 3].map((k) => stars.filter((x) => x === k).length).join('/')} | fastest ${fast} ${(R[fast].secs / m).toFixed(2)} slowest ${slow} ${(R[slow].secs / m).toFixed(2)} | falls ${(WHO.reduce((q, s) => q + R[s].falls, 0) / WHO.length).toFixed(1)}`);
  if (process.env.EACH) console.log('   ' + WHO.map((s) => `${s} ${R[s].secs.toFixed(0)}s/${R[s].falls.toFixed(1)}`).join('  '));
}
if (FIT) { const f = new URL('../src/sim/floors.js', import.meta.url).pathname, s = fs.readFileSync(f, 'utf8'), i = s.indexOf('export const FLOOR_FIT'), j = s.indexOf('// @floor-fit-end'); fs.writeFileSync(f, s.slice(0, i) + `export const FLOOR_FIT = { ${Object.entries(F.FLOOR_FIT).map(([k, v]) => `${k}: [${v.join(', ')}]`).join(', ')} };\n` + s.slice(j)); }
