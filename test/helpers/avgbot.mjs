// (2.16.0) The bench's average player (test/bench-dps.mjs AVG=1), for fights that are not the bench's: the boss's
// fight lengths (tools/bossttk.mjs) are measured with the same habits the subclasses are evened on. A copy of the
// bench's own (kept the same: change both, or neither).
import { JOB3 } from '../../src/sim/jobs3.js';
import { rotHold } from '../../src/sim/rotation.js';
import { secondPress } from '../balance.mjs';
const AVG = true;
const rotWait = (w, k) => rotHold(w, k);
function avgState(w, ranged) {
  if (!w._avg) {
    let seed = 12345 + (w.botSeed || 0) * 7919; // (a fight's own: set w.botSeed)
    const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
    w._avg = { rnd, ready: {}, ranged, stage: 0, release: 0 };
  }
  return w._avg;
}
// (skills rework) a kit on the 2-minute rotation (sim/rotation.js) is played as it is meant to be: the burst (C) first, and
// the finisher (R) kept for the burst's last 15 seconds, so the rotation ends on it
/** (2.82.0) Moon on Water is kept for a blow: pressed for its cut alone only when none has come for four seconds. */
export const moonKept = (w, k, at) => w.kit[k] && w.kit[k].sig === 'moon' && !(w.time - (at || 0) > 4);
export function avgBot(w, near, nd, ranged) {
  const p = w.player; if (p.moon) return; // (2.82.0) waiting
  if (AVG) {
    const A = avgState(w, ranged);
    // dodging: every 8 seconds, a moment spent moving instead of fighting (1.2 s melee, 0.7 s ranged)
    const ph = w.time % 8, off = ranged ? 0.7 : 1.2;
    if (ph < off) { if (!A.dodging) { A.dodging = true; w.command({ type: 'stop' }); if (p.hold) w.command({ type: 'castUp', slot: p.hold.slot }); } return; }
    A.dodging = false;
  }
  // (2.84.2) and walks back out when the boss has come close (looked at once every second and a half: an average player lets it slip)
  if (ranged && near && nd < 3.5 && !p.form && !p.channel && !(p.channelT > 0) && !p.hold && !p.dash && w.time > (w._avg.off || 0)) { w._avg.off = w.time + 1.5; const a = Math.atan2(p.z - near.z, p.x - near.x), c = w.clampToArena(p.x + Math.cos(a) * 4, p.z + Math.sin(a) * 4, 0.6); w.command({ type: 'move', x: c.x, z: c.z }); w._avg.walk = w.time + 0.55; return; }
  { const k = near ? secondPress(w, p) : null; if (k) w.command({ type: 'cast', slot: k, x: near.x, z: near.z, free: true }); } // (2.86.0) the second half of a skill that has one
  if (w.time < (w._avg.walk || 0)) return;
  if (near && p.targetId !== near.id) w.command({ type: 'attack', id: near.id });
  const ok = (k) => {
    if (!AVG) return true;
    // the reaction: a skill that has just come back is pressed a moment later
    const A = w._avg;
    if (p.cd[k] > 0) { A.ready[k] = null; return false; }
    if (A.ready[k] == null) A.ready[k] = w.time + Math.min(1, -Math.log(1 - A.rnd() * 0.999) * 0.3);
    return w.time >= A.ready[k];
  };
  const aimAt = (k) => {
    // one aimed skill in five goes wide (an auto-aimed one still finds its mark, as it would)
    if (AVG && w._avg.rnd() < 0.2) { const a = Math.atan2(near.z - p.z, near.x - p.x) + Math.PI / 2; return { x: near.x + Math.cos(a) * 6, z: near.z + Math.sin(a) * 6 }; }
    return { x: near.x, z: near.z };
  };
  // (1.74.36) a form's R is its finale and ends the form: a player keeps it for the form's last moment (or lets it go
  // off by itself when the form runs out)
  const finaleWait = (k) => k === 'r' && p.form && w.kit.r && w.kit.r.finale && w.kit.r.type !== 'wyrmshot' && p.form.t > 1.2;
  // (2.84.2) a hero who fights from afar dashes to keep the distance, as any player does: E was aimed at the boss like every other key, so an archer
  // was carried onto it and stood at 2 m, where a drawn bow is weakest (Sharpshooter 255 s against 177 s on the same still boss)
  const keepOff = (k) => { if (!ranged || !w.kit[k] || !(w.kit[k].type === 'dash' || w.kit[k].type === 'blinkTo')) return null; const a = Math.atan2(p.z - near.z, p.x - near.x), t = Math.hypot(p.x - near.x, p.z - near.z) < w.basic.range - 3 ? a : a + (w._avg.rnd() < 0.5 ? 1.75 : -1.75); return { x: p.x + Math.cos(t) * 6, z: p.z + Math.sin(t) * 6 }; };
  const castK = (k, hold = false) => { if (finaleWait(k)) return; const at = keepOff(k) || aimAt(k); w.command({ type: 'cast', slot: k, x: at.x, z: at.z, ...(hold ? { hold: true } : {}) }); if (AVG) w._avg.ready[k] = null; };
  if (p.spec === 'windrunner' && !p.form && (p.gale || 0) >= 150 && ok('r')) castK('r'); // (1.14) the storm when the Gale is full
  // (1.16.18) Dragonsight's Wyrmshot: drawn in full, let go in the Perfect moment; (1.16.24) an average player picks a
  // stage (2 to 5) and lets go a little off the moment (late by about a tenth of a second, give or take 0.15)
  if (p.form && w.kit.r && w.kit.r.type === 'wyrmshot' && near) {
    const C = w.kit.r.charge, step = C.step || C.maxT;
    if (p.hold && p.hold.slot === 'r') {
      if (p.hold.t >= (AVG ? w._avg.release : C.maxT + 0.05)) w.command({ type: 'castUp', slot: 'r' });
      else w.command({ type: 'aim', x: near.x, z: near.z });
    } else if (ok('r')) {
      if (AVG) {
        const A = w._avg, stage = 2 + Math.floor(A.rnd() * 4);
        const g = (A.rnd() + A.rnd() + A.rnd() - 1.5) * 0.3; // (about normal, spread 0.15)
        A.release = Math.max(0.2, stage * step + 0.1 + g);
      }
      castK('r', true);
    }
    for (const k of ['q', 'w']) if (p.cd[k] <= 0 && w.abilityUnlocked(k) && ok(k)) { castK(k); break; }
    // (2.16.0) only Q and W in Dragonsight (91% of her fight) is right: the whole bar there breaks the Wyrmshot chain that
    // keeps it up, and her fight runs 2.5 times as long (146 s to 377 s on the Undertow, tools/dmgaudit.mjs)
    return;
  }
  if (p.quickShots > 0 || p.barrage || p.channelT > 0) return;
  // (1.35) the whole bar: the class skills (z x c) and the subclass's book (b1 b2 b3) too. BOOK=0: Q W E R only, as before.
  // (1.74.38) advanced: the combo's next key first (an average player plays the combo it learned)
  const combo = w.jobOn() && JOB3[w.jobOn()] ? JOB3[w.jobOn()].rot.seq : null, nextK = combo ? combo[p.j3rot && w.time - p.j3rot.at <= 3 ? p.j3rot.i : 0] : null;
  const pri = process.env.BOOK === '0' ? ['w', 'q', 'r', 'e'] : process.env.SLOTS ? process.env.SLOTS.split(',') : (process.env.NOFIFTH ? [] : ['fifth']).concat(w.kit.en2 && w.kit.en2.burstBuff ? ['en2', 'w', 'en1', 'r', 'b1', 'x', 'b2', 'c', 'z', 'q', 'b3', 'e'] : ['w', 'q', 'r', 'en2', 'en1', 'b3', 'b2', 'b1', 'c', 'x', 'z', 'e']); // (skills rework) the 5th Job first, when it is there (NOFIFTH=1: without it) // (1.75) X and C when open (en2 first while X's work stands: an average player plays them as a pair)
  if (near && nd < (ranged ? 12 : 6)) for (const k of (nextK && !process.env.SLOTS ? [nextK, ...pri.filter((s) => s !== nextK)] : pri)) if (w.kit[k] && !w.kit[k].passive && p.cd[k] <= 0 && !finaleWait(k) /* (2.86.0) kept for the form's end: it held up every other key till then */ && w.abilityUnlocked(k) && ok(k) && !moonKept(w, k, w._avg && w._avg.ready[k]) && !(w.kit[k] && w.kit[k].type === 'whiteout' && !(p.form && p.form.meter >= 100)) && !rotWait(w, k)) { castK(k); break; }
}

/** (2.39.0) An average player against a boss's dance (sim/dance.js): one pale blow in two turned, two red ones in three walked out of (from a
 *  third of a second after it is shown), a ring that travels met one time in two, and stood still for a blow that finds whoever moves, three times in
 *  four. Returns true while it is busy getting out of the way. */
export function answerDance(w, b, ranged = false) {
  const hands = w._hands ?? 0.5; // (2.103.3) how often they answer in time: the average player's half, unless a measurement asks for better (tools/floorfit.mjs SKILL)
  const p = w.player, A = avgState(w, ranged), S = A.dance || (A.dance = { seen: new WeakMap(), busy: 0, hold: 0 });
  if (w.time < S.hold) return true;
  if (process.env.WARY === '1' && (p.hp < p.stats.maxHp * 0.9) && (w.blows || []).some((g) => g.killing && !g.done && g.id === b.id && !g.wary && (g.wary = 1 + A.rnd()) < 1.6)) w.command({ type: 'potion' }); // the great blow is called out over a second ahead, and is there to be topped up for: six in ten do
  for (const g of w.blows || []) {
    if (g.done || g.id !== b.id) continue;
    const B = g.B, left = g.dur - g.t;
    let r = S.seen.get(g);
    if (!r) S.seen.set(g, (r = { q: A.rnd(), at: null, did: false }));
    if (r.did) continue;
    if (g.moving) {
      if (B.shape === 'wave') { const d = Math.hypot(p.x - g.x, p.z - g.z), off = B.inward ? g.r - d : d - g.r; if (off > 0 && off < B.speed * 0.14 + 0.6) { r.did = true; if (r.q < hands) w.command({ type: 'parry' }); } }
      continue;
    }
    if (g.follows || left > g.tell) continue;
    if (r.at == null) r.at = w.time;
    if (B.shape === 'still') { if (left < 0.4) { r.did = true; if (r.q < hands + 0.25) { w.command({ type: 'stop' }); S.hold = w.time + left + 0.1; return true; } } continue; }
    if (B.shape === 'wave' || B.shape === 'sweep' || !w.inBlow(g, p)) continue;
    // (2.82.0) Moon on Water: the blow is let come, six times in ten
    if (w.kit.c && w.kit.c.sig === 'moon' && !(p.cd.c > 0) && !p.moon && r.q < 0.6 && left < 0.85) { r.did = true; w.command({ type: 'cast', slot: 'c', x: b.x, z: b.z }); S.hold = w.time + left + 0.08; return true; }
    if (B.parry) { if (left < 0.13) { r.did = true; if (r.q < hands) w.command({ type: 'parry' }); } continue; }
    if (w.time - r.at < 0.33) continue;
    r.did = true;
    if (r.q > hands + 0.17) continue;
    // the nearest place this blow is not, and no other shown one either
    let best = null;
    for (let k = 1; k <= 14 && !best; k++) for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2 + k * 0.2, x = p.x + Math.cos(a) * k * 0.8, z = p.z + Math.sin(a) * k * 0.8;
      const c = w.clampToArena(x, z, 0.6); if (Math.hypot(c.x - x, c.z - z) > 0.5) continue;
      if (w.blows.some((o) => !o.done && !o.moving && !o.follows && o.id === b.id && !o.B.parry && o.B.shape !== 'still' && o.B.shape !== 'sweep' && o.B.shape !== 'wave' && o.dur - o.t < o.tell && w.inBlow(o, { x, z, radius: 0.8 }))) continue;
      best = { x, z }; break;
    }
    if (best && process.env.WARY === '1') { // (2.111.2) too far to walk in the time there is: out of it with E, as anybody would (tools/downs.mjs asks for it; the fits were made without)
      const far = Math.hypot(best.x - p.x, best.z - p.z), k = w.kit.e, out = k && (/^(dash|blink)/.test(k.type || '') || /^(dash|blink)/.test(k.kind || '')) && w.abilityUnlocked('e') && !(p.cd.e > 0);
      if (out && far / Math.max(4, p.stats.ms || 6) > left - 0.05) { w.command({ type: 'cast', slot: 'e', x: best.x + (best.x - p.x) * 0.3, z: best.z + (best.z - p.z) * 0.3 }); S.hold = w.time + 0.25; return true; }
    }
    if (best) { w.command({ type: 'move', x: best.x, z: best.z }); S.hold = w.time + Math.min(left, Math.hypot(best.x - p.x, best.z - p.z) / 6 + 0.05); return true; }
  }
  return false;
}
