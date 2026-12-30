// (2.39.0) Boss dances. Ko Ko, 24 Dec 2026: "bosses also should get more attention and resources make them worthy opponents without adding
// difficulty artificially ... i would like bosses to get unique and cool attacks rather than the cookiecutter attacks ... I would like all the
// bosses to become 10x better."
//
// What was wrong, counted: 34 of 36 bosses opened with the same seven moves (a three-cut combo, a slam, a fan of shots, a lunge, a leap), one shape at a
// time with a pause between, and their own moves were the same shapes again. Nothing to learn in one that was not already known from another.
//
// A dance is a string written for one boss (bossdances.js): a timeline of beats, each with where the body goes, what it does with its arms, and
// what lands and when, against one clock, so it has a rhythm that can be learnt and answered. After every dance the boss is open for a moment:
// the opening is earned by reading it, not handed out by a dice roll. Rules every dance keeps (test/bossdances.test.mjs):
//   - the first blow is shown for 0.7 s at least (an average player over a connection can answer it), and each after it for 0.32 s at least;
//   - pale beats can be parried, red ones are moved out of; a dance has some of each, and never red on red with nowhere to stand;
//   - it ends in an opening of 1.2 s at least; every pale beat parried ("answered"), the boss is thrown open for longer, and its Break fills.
//
// The timeline. t: when a beat lands, seconds from the start. tell: how long it is shown before (the marking on the floor fills over it). lock: how
// long before landing it stops following (0.3). blow: what lands:
//   shape 'arc' { range, angle }, 'circle' { radius }, 'ring' { radius, inner }, 'line' { length, width, both: through it, not from it }, 'half' { side: a
//   whole side of the room, across the way it faces }, 'wave' { speed, reach, inward }: a ring that travels, met with a parry or a dash;
//   'still' {}: it finds whoever is moving; 'sweep' { length, width, turn, over }: a line that turns.
//   dmg: a share of the boss's own ordinary blow. parry: pale. from: 'boss' (default), 'hero' (on you), 'mark' (a spot set by a beat before: `mark`).
//   at: [forward, sideways] from there, in metres; turn: added to the way it faces; n, fan: so many of them, spread over `fan` radians; pool.
// step: { to: 'hero' | 'behind' | 'side' | 'back' | 'middle' | 'mark' | 'through', gap, from, over, high }: where it goes, from when (before the beat's
//   landing, in seconds) and how fast; high: a leap that many metres up (nothing touches it over 3 m).
// clip: what the body does, timed so its stroke lands with the blow (render/bossclips.js). echo: { after }: the same blow again from the same place, as
//   an after-image. say: a line. mark: remember this spot.
import { CONFIG } from '../config.js';
import { dCos, dSin, dHypot, dAtan2 } from './dmath.js';
import { DANCES } from './bossdances.js';
import { nightmareBlow, RIFT_LEVELS } from './endgame.js';

const TAU = Math.PI * 2;
const dist = (ax, az, bx, bz) => dHypot(ax - bx, az - bz);
const angDiff = (a, b) => { let d = (a - b) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };
const ease = (k) => (k < 0.5 ? 2 * k * k : 1 - ((-2 * k + 2) * (-2 * k + 2)) / 2);

export const DANCE = { answered: { open: 1.8, brk: 0.3 }, taken: 1.15, half: 26, thick: 1.1, seen: 16 };
/** The old strings every boss shared: a boss with dances leaves them. */
export const SHARED = new Set(['combo1', 'combo2', 'combo3', 'slam', 'fan', 'lunge', 'leap']);
export const dancesOf = (e) => DANCES[e.type] || null;
/** The beats of a dance as they are played: each `n` of them unrolled, and its echoes. */
export function beatsOf(D) {
  if (D.all) return D.all;
  const out = [];
  for (const b of D.beats) out.push(b);
  return (D.all = out);
}
/**
 * (2.67.0) The killing blow. Ko Ko, 26 Dec 2026: "i want some endgame or high difficuly variant bosses to have attacks that can do like 90% of the hp with their most powerful attacks, so
 * actually it will be good for players to stay above those hp thresholds". On Hard, and out in the world from tier V, the heaviest blow of a boss's own dances takes `pct` of a hero's health
 * whatever they wear. Never all of it: at full health nobody falls to one. It is shown for `tell` s at least (the blows after it wait that much longer), marked apart from every other blow, and
 * its dance comes no oftener than every `cd` s. Parried, dashed or walked out of as it always was; a ward or a shield takes its share first.
 */
export const KILLING = { pct: 0.9, tell: 1.35, cd: 24, tier: 5 };
const heavy = (b) => (b.blow && b.blow.shape !== 'still' ? b.blow.dmg || 1 : 0);
/** Which beat of which dance it is, for a boss: the heaviest, the later of equals within a dance. { D, b } */
export function killingBeat(type) {
  let best = null;
  for (const D of DANCES[type] || []) for (const b of D.beats) { const w = heavy(b); if (w && (!best || w > heavy(best.b) || (w === heavy(best.b) && best.D === D))) best = { D, b }; }
  return best;
}
const deadlyD = new Map();
/** A dance as it is danced with the killing blow in it (or as it is, when that blow is not in this one). */
export function deadlyDance(type, D) {
  if (deadlyD.has(D)) return deadlyD.get(D);
  const K = killingBeat(type);
  let out = D;
  if (K && K.D === D) {
    const more = Math.max(0, KILLING.tell - (K.b.tell || 0.6));
    out = { ...D, all: null, cd: Math.max(D.cd || 9, KILLING.cd), beats: D.beats.map((b) => (b === K.b ? { ...b, t: b.t + more, tell: (b.tell || 0.6) + more, killing: true } : b.t >= K.b.t ? { ...b, t: b.t + more } : b)) };
  }
  deadlyD.set(D, out);
  return out;
}
export const danceLength = (D) => Math.max(...D.beats.map((b) => b.t + (b.echo ? b.echo.after : 0)));

/** How long before it lands a red blow that follows you stops following: long enough to walk out of it (heroes walk about 7 m a second), or it could
 *  only ever be dashed out of, however early it was seen. */
export function walkOut(B, lock) {
  if (B.parry || B.steady || !(B.shape === 'circle' || B.shape === 'line' || B.shape === 'arc') || !['hero', 'boss'].includes(B.from || 'boss')) return lock;
  if (B.shape === 'circle' && (B.from || 'boss') === 'boss' && !B.at) return lock;
  const out = B.shape === 'circle' ? B.radius + 0.6 : B.shape === 'line' ? B.width / 2 + 0.6 : Math.min(4.2, B.range * Math.min(1, dSin(Math.min(B.angle, Math.PI) / 2)) * 0.6);
  return Math.max(lock, out / 6.4 + 0.1);
}

export const danceMethods = {
  /** A boss's dance by its name (for checks and films). */
  danceNamed(type, name) { return (DANCES[type] || []).find((D) => D.name === name) || null; },
  /** Which dance now, if any: by phase, reach and rest, the one longest unseen the likeliest. */
  pickDance(e, d) {
    const L = dancesOf(e);
    if (!L || e.mech || e.shiftT > 0) return null;
    const ph = Math.max(e.phase || 1, e.ph || 1, e.p2 ? 2 : 1), cds = e.danceCds || (e.danceCds = {});
    let total = 0;
    const opts = [];
    for (const D of L) {
      if (ph < (D.phase || 1) || d > (D.trigger || 14) || d < (D.min || 0) || cds[D.name] > this.time) continue;
      if (D.after && e.lastDance !== D.after) continue;
      const w = (D.weight || 1) * (D.name === e.lastDance ? 0.15 : 1) * (D.phase === ph && ph > 1 ? 1.6 : 1);
      opts.push([D, w]); total += w;
    }
    if (!opts.length) return null;
    // a new phase opens with the dance it brings
    const fresh = opts.find(([D]) => (D.phase || 1) === ph && ph > 1 && !(e.dancesSeen && e.dancesSeen[D.name]));
    if (fresh) return fresh[0];
    let r = this.rng() * total;
    for (const [D, w] of opts) if ((r -= w) <= 0) return D;
    return opts[opts.length - 1][0];
  },
  /** Does this boss have its killing blow here (KILLING)? */
  deadly(e) { return !this.trial && this.mode === 'explore' && !!(e.lairDiff === 'hard' || e.lairDiff === 'nightmare' || (e.def.boss && this.worldTier() >= KILLING.tier) || (this.delve && this.delve.run && this.delve.tier > RIFT_LEVELS.top) /* (2.68.0) an Echo Rift past the last level */); },
  startDance(e, D) {
    if (this.deadly(e)) D = deadlyDance(e.type, D);
    const p = this.kinDecoy || this.player;
    e.state = 'dance';
    e.atk = null;
    e.t = 0;
    e.dur = danceLength(D);
    e.aim = e.facing = dAtan2(p.z - e.z, p.x - e.x);
    e.lastWind = D.beats[0].tell || 0.8;
    (e.danceCds || (e.danceCds = {}))[D.name] = this.time + (D.cd || 9);
    (e.dancesSeen || (e.dancesSeen = {}))[D.name] = true;
    e.lastDance = D.name;
    e.dance = { D, t: 0, i: 0, clip: 0, step: null, marks: {}, pale: 0, met: 0, hx: p.x, hz: p.z, side: this.rng() < 0.5 ? -1 : 1, ang: e.aim };
    this.lastWindupAt = this.time;
    this.emit('windup', { id: e.id, enemyType: e.type, attack: D.name, parryable: !!(D.beats.find((b) => b.blow) || { blow: {} }).blow.parry, dance: true });
    if (D.say) this.emit('bossLine', { id: e.id, boss: e.type, name: e.def.name, key: D.name, text: D.say, told: false });
    this.emit('danceStart', { id: e.id, name: D.name, title: D.title || null, do: D.do || null, x: e.x, z: e.z });
  },
  /** Over: finished, or broken off (stunned, broken, changing phase). Blows not yet landed go with it when it is broken off. */
  endDance(e, broken = false) {
    const M = e.dance;
    if (M) M.done = true;
    e.dance = null;
    e.high = 0;
    if (!M) return;
    if (broken) { for (const b of this.blows || []) if (b.id === e.id && !b.own) this.dropBlow(b); this.blows = (this.blows || []).filter((b) => !b.done); }
    this.emit('danceEnd', { id: e.id, broken, x: e.x, z: e.z });
  },
  stepDance(e, dt) {
    const M = e.dance;
    if (!M) { e.state = 'chase'; return; }
    const p = this.kinDecoy || this.player, D = M.D, B = beatsOf(D);
    M.t += dt; e.t = M.t;
    if (!M.trail || M.t - M.trailT >= 0.2) { (M.trail || (M.trail = [])).push({ x: p.x, z: p.z }); M.trailT = M.t; }
    e.moving = false;
    // the beats whose telling begins now
    for (; M.i < B.length; M.i++) {
      const b = B[M.i], tell = Math.max(b.tell || 0.6, b.step ? (b.step.from || 0) : 0);
      if (M.t < b.t - tell) break;
      const left = b.t - M.t;
      if (b.clip) this.emit('danceMove', { id: e.id, clip: b.clip, lands: left, hold: b.hold || 0, high: (b.step && b.step.high) || 0, over: (b.step && b.step.over) || 0, fx: b.fx || D.fx || null, ghost: !!b.ghost });
      if (b.say) this.emit('bossLine', { id: e.id, boss: e.type, name: e.def.name, key: D.name, text: b.say, told: false });
      if (b.step) (M.steps || (M.steps = [])).push({ b, s: b.step, begin: b.t - (b.step.from != null ? b.step.from : b.tell || 0.6), over: b.step.over || 0.3, on: false });
      if (b.blow) { const g = this.layBlow(e, b, left, M); if (b.step && ['side', 'behind', 'back', 'star'].includes(b.step.to) && b.blow.star == null && (b.blow.from || 'boss') === 'boss') { const S = M.steps[M.steps.length - 1]; for (const q of this.blows) if (q.once === g.once) { q.go = S; q.lock = Math.min(q.lock, Math.max(0.05, (b.step.from != null ? b.step.from : 0.6) - 0.03)); } } if (b.step && b.step.to === 'on' && b.blow.from === 'hero' && (b.blow.n || 1) === 1) M.steps[M.steps.length - 1].onto = g; }
      if (b.mark) M.marks[b.mark] = { t: b.t };
    }
    // where the body goes
    let turned = false;
    M.going = false;
    if (M.steps) for (const s of M.steps) {
      if (s.done || M.t < s.begin) continue;
      if (!s.on) { s.on = true; s.x0 = e.x; s.z0 = e.z; this.stepGoal(e, M, s, p); }
      M.going = true;
      const k = Math.min(1, (M.t - s.begin) / s.over);
      if ((s.s.to === 'hero' || s.s.to === 'on') && k < 0.55 && s.s.track !== false) this.stepGoal(e, M, s, p); // (it goes where you are, not where you were, for the first half)
      if (s.onto && !s.onto.done && s.onto.x != null) { const c = this.clampToArena(s.onto.x, s.onto.z, e.radius + 0.4); s.x = c.x; s.z = c.z; } // (a leap comes down on its own mark, to the metre)
      const q = ease(k), nx = s.x0 + (s.x - s.x0) * q, nz = s.z0 + (s.z - s.z0) * q;
      if (dist(nx, nz, e.x, e.z) > 0.001) e.moving = !s.s.high;
      e.x = nx; e.z = nz;
      e.high = s.s.high ? s.s.high * 4 * k * (1 - k) : 0;
      if (s.s.face !== 'way') { /* it keeps its eyes on you */ } else if (k < 1) { e.facing = e.aim = dAtan2(s.z - s.z0, s.x - s.x0); turned = true; }
      if (k >= 1) {
        s.done = true; e.high = 0;
        if (s.over <= 0.2 && s.s.to !== 'through' && s.s.face !== 'way') e.facing = e.aim = dAtan2(p.z - e.z, p.x - e.x); // (somewhere else in an instant: it comes out facing you)
        if (s.s.to === 'through') { e.px = e.x; e.pz = e.z; }
      }
    }
    for (const k in M.marks) { const m = M.marks[k]; if (m.x == null && M.t >= m.t) { m.x = e.x; m.z = e.z; } }
    if (!turned) {
      const next = (this.blows || []).find((b) => b.id === e.id && !b.done && b.from === 'boss' && !b.free);
      const locked = next && next.dur - next.t <= next.lock;
      if (!locked) { const a = dAtan2(p.z - e.z, p.x - e.x); if (!(p.x === e.x && p.z === e.z)) e.aim = this.turnTo(e.aim, a, (D.turn || 6) * dt); }
      e.facing = e.aim;
    }
    if (M.t < e.dur) return;
    // the opening: longer when every pale beat of it was answered
    const answered = M.pale > 1 && M.met >= M.pale;
    const crack = M.crack || 0;
    this.endDance(e);
    if (crack > 0) { // its guard broke during it: down, now that it is done
      this.stun(e, crack + (answered ? 1 : 0));
      if (answered && this.bossBreakAdd) this.bossBreakAdd(e, DANCE.answered.brk);
      this.emit('danceOpen', { id: e.id, x: e.x, z: e.z, secs: e.stunT, answered });
      return;
    }
    e.state = 'recover';
    e.t = (D.rest || 1.6) + (answered ? DANCE.answered.open : 0);
    e.vulnT = Math.max(e.vulnT || 0, 0);
    e.openT = e.t;
    e.atkCd = 0.25 + this.rng() * 0.35;
    if (answered) { if (this.bossBreakAdd) this.bossBreakAdd(e, DANCE.answered.brk); }
    this.emit('danceOpen', { id: e.id, x: e.x, z: e.z, secs: e.t, answered });
  },
  turnTo(a, b, most) { const d = angDiff(b, a); return Math.abs(d) <= most ? b : a + Math.sign(d) * most; },
  stepGoal(e, M, s, p) {
    const S = s.s, gap = S.gap != null ? S.gap : 1.4, a = dAtan2(p.z - s.z0, p.x - s.x0), stand = gap + e.radius;
    let x = e.x, z = e.z;
    if (S.to === 'on') { x = p.x; z = p.z; }
    else if (S.to === 'hero') { x = p.x - dCos(a) * stand; z = p.z - dSin(a) * stand; }
    else if (S.to === 'behind') { x = p.x + dCos(a) * stand; z = p.z + dSin(a) * stand; }
    else if (S.to === 'through') { x = p.x + dCos(a) * (S.gap || 5); z = p.z + dSin(a) * (S.gap || 5); }
    else if (S.to === 'side') { const b = a + Math.PI + (S.turn || 1.4) * (S.alt ? (M.side = -M.side) : M.side); x = p.x + dCos(b) * stand; z = p.z + dSin(b) * stand; }
    else if (S.to === 'back') { x = s.x0 - dCos(a) * (S.gap || 5); z = s.z0 - dSin(a) * (S.gap || 5); }
    else if (S.to === 'middle') { const c = this.danceMiddle(e); x = c.x; z = c.z; }
    else if (S.to === 'start') { x = M.hx; z = M.hz; }
    else if (S.to === 'mark') { const m = M.marks[S.mark]; if (m && m.x != null) { x = m.x; z = m.z; } }
    else if (S.to === 'star') { const st = this.starPoint(M, S.i, S.r || 7); x = st.x; z = st.z; }
    const c = this.clampToArena(x, z, e.radius + 0.4);
    s.x = c.x; s.z = c.z;
  },
  /** The middle of its floor: a boss room's own; out on a map, where it lives. */
  danceMiddle(e) { return this.radius <= 28 || !e.home ? { x: 0, z: 0 } : e.home; },
  /** A point of a star drawn round where you stood as the dance began (or its last `star` beat). */
  starPoint(M, i, r) { const a = M.ang + ((i * 2) % 5) * (TAU / 5); return this.clampToArena(M.hx + dCos(a) * r, M.hz + dSin(a) * r, 1); },

  // --- what lands ---------------------------------------------------------------------------------------------------
  /** Show a beat's blow (or its several) and set it to land in `left` seconds. */
  layBlow(e, b, left, M) {
    let first = null;
    const B = b.blow, n = B.n || 1, once = new Set(); // (one beat strikes a hero once, however many of its blows they stand in)
    if (B.parry) M.pale++;
    for (let i = 0; i < n; i++) {
      const turn = (B.turn || 0) + (n > 1 && B.fan ? (i / (n - (B.fan >= TAU - 0.01 ? 0 : 1)) - (B.fan >= TAU - 0.01 ? 0 : 0.5)) * B.fan : 0);
      const g = { id: e.id, group: M, B, from: B.from || 'boss', turn, t: 0, dur: Math.max(0.05, left), lock: walkOut(B, b.lock != null ? b.lock : 0.3), dmg: this.danceDmg(e, B), fx: b.fx || M.D.fx || null, i, n, tell: b.tell || 0.6, killing: !!b.killing, pale: !!B.parry && i === 0, own: !!B.own, once, star: B.star != null ? B.star : null, stay: !!(b.step && b.step.to === 'through') }; // (stay: it goes through you along its own line, which does not go with it)
      if (g.from === 'mark') { const m = M.marks[B.mark]; g.x = m && m.x != null ? m.x : e.x; g.z = m && m.x != null ? m.z : e.z; g.dir = M.ang + turn; }
      this.placeBlow(e, g);
      (this.blows || (this.blows = [])).push(g);
      first ||= g;
      if (b.echo) for (let k = 1; k <= (b.echo.n || 1); k++) this.blows.push({ ...g, tele: null, pale: false, B: { ...B, parry: b.echo.parry ?? B.parry }, follows: g, once: new Set(), t: 0, wait: b.echo.after * k - (b.echo.tell || 0.6), dur: 0, echoTell: b.echo.tell || 0.6, own: true });
    }
    return first;
  },
  danceDmg(e, B) { const A = (e.kitDef || e.def).attackByName, base = A && A.combo1 ? A.combo1.dmg : ((e.kitDef || e.def).attacks[0] || { dmg: 20 }).dmg; return base * (B.dmg || 1) * e.dmgMult; },
  /** Where it stands now: under the hero, off the boss, or fixed. */
  placeBlow(e, g) {
    const B = g.B, p = this.kinDecoy || this.player;
    let ax, az, a;
    if (g.star != null) { const s = this.starPoint(g.group, g.star, B.r || 7), q = this.starPoint(g.group, g.star + 1, B.r || 7); ax = s.x; az = s.z; a = dAtan2(q.z - s.z, q.x - s.x); g.len = dist(s.x, s.z, q.x, q.z); }
    else if (g.from === 'mark') { ax = g.x; az = g.z; a = g.dir; if (g.set) return; g.set = true; }
    else if (g.from === 'last') { const L = g.group.last; ax = L ? L.x : e.x; az = L ? L.z : e.z; a = e.aim + g.turn; } // (where the blow before it came down)
    else if (g.from === 'past') { const L = g.group.trail || [], at = L[Math.max(0, L.length - 1 - 4)] || p; if (g.ox == null) { g.ox = at.x; g.oz = at.z; } ax = g.ox; az = g.oz; a = e.aim; } // (where you stood a second before it was shown)
    else if (g.from === 'start') { ax = g.group.hx; az = g.group.hz; a = g.group.ang + g.turn; }
    else if (g.from === 'middle') { const c = this.danceMiddle(e); ax = c.x; az = c.z; a = g.group.ang + g.turn; }
    else if (g.from === 'hero') { ax = p.x; az = p.z; a = (B.steady ? g.group.ang : dAtan2(p.z - e.z, p.x - e.x)) + g.turn; }
    else {
      ax = e.x; az = e.z; a = (B.steady ? g.group.ang : e.aim) + g.turn;
      const s = g.go;
      if (s && s.on && !s.done) { ax = s.x; az = s.z; if (!B.steady) a = dAtan2(p.z - s.z, p.x - s.x) + g.turn; } // (on its way round you: shown where it will strike from)
    }
    if (B.at) { const [f, s] = B.at, a0 = a - g.turn; const ca = dCos(a0), sa = dSin(a0); ax += ca * f - sa * s; az += sa * f + ca * s; }
    if (B.out) { ax += dCos(a) * B.out; az += dSin(a) * B.out; } // (each of several, off along its own way)
    if (B.spread) { const q = (g.i - (g.n - 1) / 2) * B.spread; ax += -dSin(a) * q; az += dCos(a) * q; } // (each of several, side by side)
    if (B.scatter) { if (g.sx == null) { const r = this.rng() * TAU, q = g.i === 0 ? 0 : 1.5 + this.rng() * B.scatter; g.sx = dCos(r) * q; g.sz = dSin(r) * q; } ax += g.sx; az += g.sz; }
    if (B.shape === 'line' && B.both) { ax -= dCos(a) * (B.length / 2); az -= dSin(a) * (B.length / 2); }
    g.x = ax; g.z = az; g.dir = a;
  },
  blowTele(g) {
    const B = g.B, T = { id: this.nextId++, owner: g.id, dance: true, x: g.x, z: g.z, dir: g.dir, t: 0, dur: g.dur, parryable: !!B.parry, cue: false };
    if (B.shape === 'arc') Object.assign(T, { kind: 'arc', range: B.range, angle: B.angle });
    else if (B.shape === 'circle') Object.assign(T, { kind: 'circle', radius: B.radius, offset: 0 });
    else if (B.shape === 'ring') Object.assign(T, { kind: 'ring', radius: B.radius, inner: B.inner, offset: 0, dance: B.radius > 28 && B.inner < 5 ? 3 : true }); // (3: there is one safe place)
    else if (B.shape === 'line') Object.assign(T, { kind: 'rect', length: g.len || B.length, width: B.width });
    else if (B.shape === 'half') Object.assign(T, { kind: 'rect', length: DANCE.half * 2, width: DANCE.half });
    else if (B.shape === 'still') Object.assign(T, { kind: 'circle', radius: 15, offset: 0, dance: 2 }); // (2: be still)
    else if (B.shape === 'wave') Object.assign(T, { kind: 'ring', radius: B.inward ? B.reach : 2.4, inner: B.inward ? B.reach - 1.2 : 1.4, offset: 0 });
    else if (B.shape === 'sweep') Object.assign(T, { kind: 'rect', length: B.length, width: B.width });
    if (g.killing) { T.killing = true; if (!g.group.warned) { g.group.warned = true; this.emit('killingBlow', { id: g.id, secs: g.tell, parry: !!B.parry, pct: KILLING.pct }); } }
    this.telegraphs.push(T);
    g.tele = T;
    this.teleAt(g);
  },
  teleAt(g) {
    const T = g.tele, B = g.B;
    if (!T) return;
    T.x = g.x; T.z = g.z; T.dir = g.dir;
    if (B.shape === 'half') { const s = (B.side || 1) * (DANCE.half / 2), a = g.dir; T.x = g.x - dCos(a) * DANCE.half - dSin(a) * s; T.z = g.z - dSin(a) * DANCE.half + dCos(a) * s; } // (a strip half the room wide, to one side of the line it faces along)
  },
  dropBlow(b) { b.done = true; if (b.tele) { const T = b.tele; b.tele = null; this.telegraphs = this.telegraphs.filter((x) => x !== T); } },
  stepBlows(dt) {
    if (!this.blows || !this.blows.length) return;
    const was = this.cur;
    for (const g of this.blows) {
      if (g.done) continue;
      const e = this.enemyById(g.id);
      if (!e || e.dead) { this.dropBlow(g); continue; }
      if (g.moving) { this.runBlow(g, e, dt); continue; }
      if (g.follows) {
        // an after-image: once the blow it repeats has landed, the same again from the same place
        if (!g.follows.landed) { if (g.follows.done) this.dropBlow(g); continue; }
        if ((g.wait -= dt) > 0) continue;
        g.x = g.follows.x; g.z = g.follows.z; g.dir = g.follows.dir; g.len = g.follows.len; g.t = 0; g.dur = g.tell = g.echoTell; g.follows = null; g.fixed = true; g.lock = 99;
        this.emit('danceGhost', { id: g.id, x: g.x, z: g.z, dir: g.dir, lands: g.dur, fx: g.fx, clip: null });
      }
      g.t += dt;
      const left = g.dur - g.t;
      if (left > g.tell) continue; // (its body moves first; the floor is marked in its own time)
      const h = this.heroes.reduce((a, b) => (!b.player.dead && (!a || dist(b.player.x, b.player.z, e.x, e.z) < dist(a.player.x, a.player.z, e.x, e.z)) ? b : a), null);
      if (h) this.use(h);
      if (left > g.lock && !g.fixed) this.placeBlow(e, g);
      else if (g.from === 'boss' && !g.fixed && !g.B.free && !g.stay) { const dir = g.dir; this.placeBlow(e, g); g.dir = g.B.at || g.B.out ? g.dir : dir; } // (its aim is set; its feet may still carry it)
      if (!g.tele && g.tell > 0) { this.blowTele(g); g.tele.dur = Math.max(0.05, Math.min(g.tell, left)); g.t0 = g.t; }
      if (g.tele) { this.teleAt(g); g.tele.t = g.t - (g.t0 || 0); g.tele.cue = left <= CONFIG.PARRY_CUE_LEAD; if (g.tele.cue && g.B.parry) e.cue = 1; }
      if (left <= 0) this.landDance(g, e);
    }
    this.use(was);
    this.blows = this.blows.filter((g) => !g.done);
  },
  landDance(g, e) {
    const B = g.B;
    if (g.tele) { const T = g.tele; g.tele = null; this.telegraphs = this.telegraphs.filter((x) => x !== T); }
    e.cue = 0;
    g.landed = true;
    if (g.group && !g.own) g.group.last = { x: g.x, z: g.z };
    this.emit('danceBlow', { id: g.id, shape: B.shape, x: g.x, z: g.z, dir: g.dir, range: B.range, angle: B.angle, radius: B.radius, inner: B.inner, length: g.len || B.length, width: B.width, side: B.side, reach: B.reach, speed: B.speed, inward: !!B.inward, turn: B.sweep, over: B.over, parryable: !!B.parry, fx: g.fx, i: g.i, n: g.n, heavy: (B.dmg || 1) >= 1.4, ghost: !!g.own });
    if (B.shape === 'still') { g.moving = true; g.k = 0; g.struck = new Set(); return; }
    if (B.shape === 'wave' || B.shape === 'sweep') { g.moving = true; g.r = B.inward ? B.reach : e.radius; g.a0 = g.dir; g.k = 0; g.struck = new Set(); return; }
    for (const h of this.heroes) if (!h.player.dead && this.inBlow(g, h.player)) this.danceHits(g, e, h);
    if (this.kinDecoy == null) this.danceKin(g, e);
    if (B.pool) this.addPool(e, g.x, g.z, B.pool);
    g.done = true;
  },
  inBlow(g, q) {
    const B = g.B, dx = q.x - g.x, dz = q.z - g.z, d = dHypot(dx, dz), r = q.radius || 0.4;
    if (B.shape === 'arc') return d <= B.range + r * 0.5 && (d < 0.9 || Math.abs(angDiff(dAtan2(dz, dx), g.dir)) <= B.angle / 2 + 0.12);
    if (B.shape === 'circle') return d <= B.radius + r * 0.4;
    if (B.shape === 'ring') return d > B.inner - r * 0.4 && d <= B.radius + r * 0.4;
    const along = dx * dCos(g.dir) + dz * dSin(g.dir), across = -dx * dSin(g.dir) + dz * dCos(g.dir);
    if (B.shape === 'line') return along > -r && along <= (g.len || B.length) + r && Math.abs(across) <= B.width / 2 + r * 0.4;
    if (B.shape === 'still') return !!(q.dash || q.leap) || dist(q.x, q.z, q.px ?? q.x, q.pz ?? q.z) > 0.012;
    if (B.shape === 'half') return across * (B.side || 1) > -r * 0.2;
    return false;
  },
  /** A ring that travels, a line that turns: it meets each hero once. */
  runBlow(g, e, dt) {
    const B = g.B;
    g.k += dt;
    if (B.shape === 'still') { // (it looks for a tenth of a second, and for as long again as a friend's stop takes to arrive)
      let all = true;
      for (const h of this.heroes) {
        if (h.player.dead || g.struck.has(h.pid)) continue;
        if (!this.inBlow(g, h.player)) { g.struck.add(h.pid); continue; }
        if (g.k >= 0.1 + Math.min(0.4, Math.max(h.lag || 0, h.lagHi || 0))) { g.struck.add(h.pid); this.danceHits(g, e, h); } else all = false;
      }
      if (all) g.done = true;
      return;
    }
    if (B.shape === 'wave') {
      const r0 = g.r; g.r += (B.inward ? -1 : 1) * B.speed * dt;
      const lo = Math.min(r0, g.r) - DANCE.thick / 2, hi = Math.max(r0, g.r) + DANCE.thick / 2;
      for (const h of this.heroes) { const q = h.player, d = dist(q.x, q.z, g.x, g.z); if (!q.dead && !g.struck.has(h.pid) && d >= lo && d <= hi) { g.struck.add(h.pid); this.danceHits(g, e, h); } }
      if (B.inward ? g.r <= 0.4 : g.r >= B.reach) g.done = true;
      return;
    }
    const a0 = g.a0 + B.sweep * Math.min(1, (g.k - dt) / B.over), a1 = g.a0 + B.sweep * Math.min(1, g.k / B.over);
    if (!B.free) { g.x = e.x; g.z = e.z; }
    for (const h of this.heroes) {
      const q = h.player, dx = q.x - g.x, dz = q.z - g.z, d = dHypot(dx, dz);
      if (q.dead || g.struck.has(h.pid) || d > B.length) continue;
      const pad = (B.width / 2 + 0.2) / Math.max(1, d), a = dAtan2(dz, dx), mid = (a0 + a1) / 2;
      if (Math.abs(angDiff(a, mid)) <= Math.abs(a1 - a0) / 2 + pad) { g.struck.add(h.pid); this.danceHits(g, e, h); }
    }
    if (g.k >= B.over) g.done = true;
  },
  danceHits(g, e, h) {
    const B = g.B;
    if (g.once) { if (g.once.has(h.pid)) return; g.once.add(h.pid); }
    const met = () => {
      const M = g.group;
      if (!g.pale || g.counted) return;
      g.counted = true; M.met++;
      this.emit('danceMet', { id: e.id, x: h.player.x, z: h.player.z, n: M.met, of: M.D.beats.filter((b) => b.blow && b.blow.parry).length });
      if (M.done && M.pale > 1 && M.met >= M.pale && e.state === 'recover') { // (a friend's last parry, arriving a moment after the string was done)
        e.t += DANCE.answered.open; e.openT = e.t;
        if (this.bossBreakAdd) this.bossBreakAdd(e, DANCE.answered.brk);
        this.emit('danceOpen', { id: e.id, x: e.x, z: e.z, secs: e.t, answered: true });
      }
    };
    this.as(h, () => {
      const res = this.hitPlayer(g.dmg / (g.n > 1 && B.share ? g.n : 1), { parryable: !!B.parry, src: e, need: e.animusNeed || 0, blowPct: nightmareBlow(g.tell), killing: g.killing ? KILLING.pct : 0, met, reach: B.parry || g.moving ? null : (q) => this.inBlow(g, q) });
      if (res === 'parried') met();
    });
  },
  /** A Guarding Wishkin standing in it. */
  danceKin(g, e) {
    for (const h of this.heroes) { const q = h.player; if (q.dead || !q.kin || q.kin.stance !== 'guard' || q.kinX == null || g.B.shape === 'half') continue; if (this.inBlow(g, { x: q.kinX, z: q.kinZ, radius: 0.6 })) this.as(h, () => this.kinHit && this.kinHit(e, g.dmg, nightmareBlow(g.tell))); }
  },
};
