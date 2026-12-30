// (2.107.0) How strong each floor is (src/sim/floors.js FLOOR_FIT): every path at the floor's own level, in the gear of that level, an average player's hands (tools/bladefit.mjs play). [the crowd's health, the boss's] are brought to
// where the middle path has the gauge full after AIM[0] seconds and the boss down AIM[1] later. The walls are the same boss, WALL times over.
//   node tools/floorfit.mjs 1,8,15 [--fit]     SPECS=a,b  SEEDS=11,23  UP=0 (levels above the floor's)  SKILL=0.5 (how often they parry or roll in time)  EACH=1
import fs from 'node:fs';
import * as F from '../src/sim/floors.js';
import { SPECS as ALL } from '../src/sim/talents.js';
import { hero, play } from './bladefit.mjs';
const AIM = [125, 45], SEEDS = (process.env.SEEDS || '11,23').split(',').map(Number), WHO = process.env.SPECS ? process.env.SPECS.split(',') : Object.keys(ALL).filter((s) => s !== 'mender'), UP = Number(process.env.UP) || 0, SKILL = Number(process.env.SKILL) || 0.5, FIT = process.argv.includes('--fit');
const med = (a) => { const s = a.slice().sort((x, y) => x - y), n = s.length; return (s[(n - 1) >> 1] + s[n >> 1]) / 2; };
const list = (process.argv.slice(2).find((x) => /^\d/.test(x)) || '1,10,20,30,40,50,60').split(',').flatMap((x) => { const [a, b] = x.split('-').map(Number); return Array.from({ length: (b || a) - a + 1 }, (_, i) => a + i); });
export function one(n) {
  const out = {};
  for (const s of WHO) { const L = SEEDS.map((x) => { const w = hero(s, Math.min(200, F.floorLevel(n) + UP), x); w.realm = { exp: 1, cd: 1, log: [], tot: {} }; w.player.livesMap = null; w.enterFloor(n); return w.delve && play(w, 900, SKILL); }).filter(Boolean); const m = (f) => L.reduce((q, r) => q + f(r), 0) / L.length; out[s] = { rooms: m((r) => r.rooms[0]), boss: m((r) => r.rooms[1]), secs: m((r) => r.secs), falls: m((r) => r.falls), won: L.every((r) => r.won) }; }
  return out;
}
for (const n of list) {
  let R, m, b; const k = F.WALL[F.floorKind(n)];
  for (let r = 0; r < (FIT ? 7 : 1); r++) { R = one(n); m = med(WHO.map((s) => R[s].rooms)); b = med(WHO.map((s) => R[s].boss)) / k; if (!FIT || (Math.abs(m / AIM[0] - 1) < 0.08 && Math.abs(b / AIM[1] - 1) < 0.1)) break; const f = F.floorFit(n).slice(); F.FLOOR_FIT[n] = [Number((f[0] * Math.max(0.12, Math.min(6, (AIM[0] - 45) / Math.max(4, m - 45)))).toPrecision(3)), Number((f[1] * Math.max(0.2, Math.min(6, AIM[1] / b))).toPrecision(3))]; }
  const v = WHO.map((s) => R[s].secs), stars = WHO.map((s) => (R[s].won ? F.floorStars(n, R[s].secs) : 0)), slow = WHO.reduce((q, s) => (R[s].secs > R[q].secs ? s : q)), fast = WHO.reduce((q, s) => (R[s].secs < R[q].secs ? s : q)), T = F.floorTwist(n);
  console.log(`floor ${String(n).padStart(3)} L${F.floorLevel(n)} ${(T ? T.name : F.floorSays(n)).padEnd(18)} ${F.floorBoss(n).padEnd(16)} x${F.floorFit(n).map((q) => q.toFixed(2)).join('/')}  gauge ${m.toFixed(0)}s boss ${(b * k).toFixed(0)}s all ${med(v).toFixed(0)}s | stars ${[0, 1, 2, 3].map((q) => stars.filter((x) => x === q).length).join('/')} | slowest ${slow} ${R[slow].secs.toFixed(0)}s, fastest ${fast} ${R[fast].secs.toFixed(0)}s | falls ${med(WHO.map((s) => R[s].falls)).toFixed(1)}`);
  if (process.env.EACH) console.log('   ' + WHO.map((s) => `${s} ${R[s].rooms.toFixed(0)}+${R[s].boss.toFixed(0)}/${R[s].falls.toFixed(1)}`).join('  '));
}
if (FIT) { const f = new URL('../src/sim/floors.js', import.meta.url).pathname, s = fs.readFileSync(f, 'utf8'), i = s.indexOf('export const FLOOR_FIT'), j = s.indexOf('// @floor-fit-end'); fs.writeFileSync(f, s.slice(0, i) + `export const FLOOR_FIT = { ${Object.entries(F.FLOOR_FIT).sort((a, b) => a[0] - b[0]).map(([k, v]) => `${k}: [${v.join(', ')}]`).join(', ')} };\n` + s.slice(j)); }
