// (2.107.0) An average player's hands on a floor of the Sleeping Blade (test/helpers/avgbot.mjs): tools/floorfit.mjs and tools/floorstart.mjs use it. (It was taken away with the old halls it was first written for, and floorfit.mjs did not start: 2.113.1)
import { World } from '../src/sim/world.js';
import { CONFIG } from '../src/config.js';
import { SPECS as ALL } from '../src/sim/talents.js';
import { LEDGER_RUNGS } from '../src/sim/ledger.js';
import { geared } from '../test/balance.mjs';
import { avgBot, answerDance } from '../test/helpers/avgbot.mjs';
const T = CONFIG.TICK;
export function hero(spec, lv, seed) {
  const cls = ALL[spec].cls, R = LEDGER_RUNGS.reduce((r, x) => (lv >= x.level - 5 ? x : r), LEDGER_RUNGS[0]), save = geared(cls, lv, R.rarity); for (const k in save.equipped) { save.equipped[k].plus = R.plus; save.equipped[k].stars = Math.round(R.plus / 2); }
  const w = new World({ seed, mode: 'explore', cls, save, castTimes: true }); w.step(T); w.command({ type: 'chooseSpec', id: spec }); w.step(T); w.command({ type: 'autoTalents' }); w.step(T); if (R.job) { w.player.job = { [spec]: 1 }; w.recalcStats(); }
  const p = w.player; w.step(T); w.botSeed = seed; return w;
}
/** (2.107.0) The nearest room nobody has walked into, by the ways between (a strong one counts as nearer: it fills the gauge). */
export function nextRoom(w) {
  const P = w.map.dun, D = w.delve, p = w.player; let me = P.rooms.reduce((b, r, i) => (Math.hypot(r.x - p.x, r.z - p.z) < Math.hypot(P.rooms[b].x - p.x, P.rooms[b].z - p.z) ? i : b), 0); const far = { [me]: 0 }, q = [me];
  while (q.length) { const a = q.shift(); for (const [x, y] of P.links) { const o = x === a ? y : y === a ? x : -1; if (o >= 0 && far[o] === undefined) { far[o] = far[a] + 1; q.push(o); } } }
  let best = null, bs = 1e9; for (const k in far) if (Number(k) && D.plan[k].at < 0) { const s = far[k] - (P.rooms[k].kind === 'strong' ? 0.6 : 0); if (s < bs) { bs = s; best = P.rooms[k]; } } return best;
}
/** An average player's hands on the run this hero is in, until it is over: seconds in each hall, and falls. */
export function play(w, max, skill = 0.5) {
  w._hands = skill;
  const p = w.player, D = w.delve, ranged = w.basic.range > 5, seen = new Set(), rooms = [0, 0, 0, 0, 0]; let falls = 0, down = false, target = null, last = 1e18, lastAt = 0;
  for (let t = 0; t < max * 60 && w.delve && D.state !== 'done'; t++) {
    D.limit = 1e9; if (p.bossLives != null) p.bossLives = 3; if (D.state === 'fight' || D.state === 'boss') rooms[D.room] += T; else lastAt = t;
    if (p.dead) { if (!down) { falls++; down = true; } w.step(T); w.events.length = 0; continue; } down = false;
    if (p.hp < p.stats.maxHp * 0.45 && t % 30 === 0) w.command({ type: 'potion' });
    if (t % 20 === 0 || !target || target.dead) { let b = 1e9; target = null; for (const e of w.enemies) if (!e.dead && e.realm && e.state !== 'spawn') { const d = Math.hypot(e.x - p.x, e.z - p.z); if (d < b) { b = d; target = e; } } }
    const left = w.enemies.reduce((n, e) => n + (e.realm && !e.dead ? e.hp : 0), 0); if (left < last - 1 || left > last * 1.5) lastAt = t; last = left;
    if (!target && D.state === 'fight' && w.map.dun) { if (t % 20 === 0) { const r = nextRoom(w); if (r) w.command({ type: 'move', x: r.x, z: r.z }); } } // (2.107.0) a floor: on to the next room
    else if (target) {
      const b = target, S2 = b.mech; let gone = false;
      if (S2 && S2.kind === 'haven' && S2.t > 0.8 && Math.hypot(S2.x - p.x, S2.z - p.z) > S2.safe * 0.6) { if (t % 10 === 0) w.command({ type: 'move', x: S2.x, z: S2.z }); gone = true; }
      const f = (w.falls || []).find((x) => x.doom && x.t >= 0 && x.t < x.dur && x.x != null && Math.hypot(x.x - p.x, x.z - p.z) < x.r + 0.6); if (!gone && f && (seen.has('f' + f.tele?.id) || !w._avg || w._avg.rnd() < 0.75)) { seen.add('f' + f.tele?.id); const a = Math.atan2(p.z - f.z, p.x - f.x) || 0; if (t % 8 === 0) w.command({ type: 'move', x: f.x + Math.cos(a) * (f.r + 2.5), z: f.z + Math.sin(a) * (f.r + 2.5) }); gone = true; }
      const e = w.enemies.find((q) => !q.dead && q.state === 'windup' && q.atk && Math.hypot(q.x - p.x, q.z - p.z) < 7 + q.radius); if (e) { const key = e.id + ':' + Math.round((w.time - e.t) * 10), rem = e.dur - e.t; if (rem < 0.2 && !seen.has(key)) { seen.add(key); if (w._avg && w._avg.rnd() < skill) { if (e.atk.parryable && e.atk.shape !== 'shot') w.command({ type: 'parry' }); else if (!(p.cd.e > 0)) w.command({ type: 'cast', slot: 'e', x: p.x - (e.x - p.x), z: p.z - (e.z - p.z) }); } } }
      if (!gone && (b.dance || (w.blows && w.blows.length)) && b.def.boss && answerDance(w, b, ranged)) gone = true;
      if (!gone && t - lastAt > 360 && t % 120 === 0) { const a = (t / 120) * 2.1; w.command({ type: 'move', x: b.x + Math.cos(a) * 5, z: b.z + Math.sin(a) * 5 }); gone = true; }
      if (!gone && t % 10 === 0) { const d = Math.hypot(b.x - p.x, b.z - p.z) - b.radius; if (d > 14) w.command({ type: 'move', x: b.x, z: b.z }); else avgBot(w, b, d, ranged); }
    }
    w.step(T); w.events.length = 0;
  }
  return { secs: rooms.reduce((a, b) => a + b, 0), rooms, falls, won: D.state === 'done', boss: D.boss };
}
const med = (a) => { const s = a.slice().sort((x, y) => x - y), n = s.length; return (s[(n - 1) >> 1] + s[n >> 1]) / 2; };
