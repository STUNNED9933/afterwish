// (1.5.1) Limbs that keep out of bodies. A clip made for one body, played on another (a different build, a sword
// in the hand, a pose held by hand), can put a hand inside a chest or a blade through a thigh. Each frame, after the
// animation: a hand inside its own torso is reached back out to the torso's surface (two-bone IK on that arm), and a
// held blade that passes through its owner's torso or legs is turned clear about the grip. `check()` reports what
// is still wrong (the story bot logs it), so what slips through is found by a run, not by a player.
//
// Every humanoid here shares one rig (Tripo's): Waist, Spine01/02, NeckTwist01, Upperarm/Forearm/Hand, Thigh/Calf.
import * as THREE from 'three';

const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _d = new THREE.Vector3(), _e = new THREE.Vector3();
const _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _id = new THREE.Quaternion();

/** The bones a guard needs (null if this is not a humanoid of the shared rig). */
export function limbsOf(root) {
  const g = (n) => root.getObjectByName(n);
  const L = {
    waist: g('Waist') || g('Pelvis'), chest: g('Spine02') || g('Spine01'), neck: g('NeckTwist01') || g('Head'),
    arm: { L: { upper: g('L_Upperarm'), fore: g('L_Forearm'), hand: g('L_Hand') }, R: { upper: g('R_Upperarm'), fore: g('R_Forearm'), hand: g('R_Hand') } },
    leg: { L: { thigh: g('L_Thigh'), calf: g('L_Calf'), foot: g('L_Foot') }, R: { thigh: g('R_Thigh'), calf: g('R_Calf'), foot: g('R_Foot') } },
    w: { L: 0, R: 0 }, // how far each arm is being held out (eased, so a correction never snaps)
    bladeW: 0,
  };
  if (!L.waist || !L.neck || !L.arm.L.hand || !L.arm.R.hand || !L.arm.L.upper || !L.arm.R.upper) return null;
  return L;
}

/**
 * The torso, now (world space): a column from the waist to the neck, its cross-section an ellipse (wider across
 * the shoulders than front to back). `side` runs from the right shoulder to the left, `front` the way the chest faces.
 */
function torso(L, T = {}) {
  L.waist.getWorldPosition(T.lo || (T.lo = new THREE.Vector3()));
  L.neck.getWorldPosition(T.hi || (T.hi = new THREE.Vector3()));
  const ls = L.arm.L.upper.getWorldPosition(_a), rs = L.arm.R.upper.getWorldPosition(_b);
  const up = (T.up || (T.up = new THREE.Vector3())).copy(T.hi).sub(T.lo);
  T.len = up.length() || 1;
  up.divideScalar(T.len);
  const side = (T.side || (T.side = new THREE.Vector3())).copy(ls).sub(rs);
  const half = side.length() / 2 || 0.15;
  side.projectOnPlane(up).normalize();
  (T.front || (T.front = new THREE.Vector3())).crossVectors(side, up).normalize(); // (right-handed: side x up is forward)
  T.a = half * 0.6; // across
  T.b = half * 0.42; // front to back
  return T;
}

/** Where p is in the torso's frame: { h (0 waist .. 1 neck), s, f, k (< 1: inside) }. */
function inTorso(T, p, out = {}) {
  _c.copy(p).sub(T.lo);
  out.h = _c.dot(T.up) / T.len;
  out.s = _c.dot(T.side);
  out.f = _c.dot(T.front);
  out.k = Math.hypot(out.s / T.a, out.f / T.b);
  return out;
}

const T0 = {}, at = {};
/** (tests) the guard can be switched off, to see what it does */
export const GUARD = { on: true };

/** The palm (a little past the wrist, along the forearm). */
function palm(arm, out) {
  arm.hand.getWorldPosition(out);
  arm.fore.getWorldPosition(_d);
  return out.add(_e.copy(out).sub(_d).normalize().multiplyScalar(0.06));
}

/** Two-bone reach: the arm's hand to `target` (world), by weight w. */
export function reachArm(arm, target, w) {
  if (!arm.upper || !arm.fore || w <= 0.001) return;
  arm.upper.updateWorldMatrix(true, true);
  const S = arm.upper.getWorldPosition(new THREE.Vector3()), E = arm.fore.getWorldPosition(new THREE.Vector3()), W = arm.hand.getWorldPosition(new THREE.Vector3());
  const a = S.distanceTo(E), b = E.distanceTo(W);
  const toT = target.clone().sub(S);
  const d = Math.min(a + b - 0.001, Math.max(Math.abs(a - b) + 0.001, toT.length()));
  toT.normalize();
  const pole = E.clone().sub(S).projectOnPlane(toT);
  if (pole.lengthSq() < 1e-8) pole.set(0, -1, 0).projectOnPlane(toT);
  pole.normalize();
  const cosA = (a * a + d * d - b * b) / (2 * a * d), sinA = Math.sqrt(Math.max(0, 1 - cosA * cosA));
  const E2 = S.clone().addScaledVector(toT, a * cosA).addScaledVector(pole, a * sinA);
  const turn = (bone, from, to) => {
    _q.setFromUnitVectors(from.normalize(), to.normalize()).slerp(_id, 1 - w);
    const wq = bone.getWorldQuaternion(_q2).premultiply(_q);
    const pq = bone.parent.getWorldQuaternion(new THREE.Quaternion()).invert();
    bone.quaternion.copy(pq.multiply(wq));
    bone.updateMatrixWorld(true);
  };
  turn(arm.upper, E.clone().sub(S), E2.clone().sub(S));
  const E3 = arm.fore.getWorldPosition(new THREE.Vector3()), W3 = arm.hand.getWorldPosition(new THREE.Vector3());
  turn(arm.fore, W3.sub(E3), target.clone().sub(E3));
}

/**
 * Each frame, after the animation: a hand inside the torso is reached out to just past its surface (eased in and
 * out, so it never snaps). `skip`: an arm being placed by someone else this frame (a sword being drawn).
 */
export function keepHandsOut(L, dt, skip = null) {
  if (!GUARD.on) return;
  L.waist.updateWorldMatrix(true, true);
  const T = torso(L, T0);
  for (const side of ['L', 'R']) {
    if (side === skip || skip === 'both') { L.w[side] = 0; continue; }
    const arm = L.arm[side];
    const p = palm(arm, new THREE.Vector3());
    inTorso(T, p, at);
    const inside = at.h > -0.05 && at.h < 1.0 && at.k < 1.12;
    L.w[side] = Math.max(0, Math.min(1, L.w[side] + (inside ? dt * 10 : -dt * 4)));
    if (L.w[side] <= 0.001 || !inside) continue;
    // out along its own direction from the column (or forward, if it is dead centre), to 1.2x the surface
    let s = at.s, f = at.f;
    if (Math.hypot(s / T.a, f / T.b) < 0.05) { s = 0; f = T.b; }
    const k = 1.2 / Math.max(0.05, Math.hypot(s / T.a, f / T.b));
    const target = T.lo.clone().addScaledVector(T.up, at.h * T.len).addScaledVector(T.side, s * k).addScaledVector(T.front, f * k);
    // the wrist goes where the palm should be, less the palm's own reach
    target.sub(_e.copy(p).sub(arm.hand.getWorldPosition(_a)));
    reachArm(arm, target, L.w[side]);
  }
}

/** Points along a held blade (world): from `from` along `dir` for `len` metres, n of them. */
function along(from, dir, len, n, out = []) {
  for (let i = 0; i < n; i++) (out[i] || (out[i] = new THREE.Vector3())).copy(from).addScaledVector(dir, len * (0.18 + (0.82 * i) / (n - 1)));
  out.length = n;
  return out;
}

const PTS = [];

/** Whether a point is inside a leg (a capsule from the thigh to the knee to the ankle). */
function inLeg(leg, p, r) {
  if (!leg.thigh || !leg.calf) return false;
  const seg = (a, b) => {
    const ab = _d.copy(b).sub(a), t = Math.max(0, Math.min(1, _e.copy(p).sub(a).dot(ab) / (ab.lengthSq() || 1)));
    return _e.copy(a).addScaledVector(ab, t).distanceTo(p) < r;
  };
  const A = leg.thigh.getWorldPosition(new THREE.Vector3()), B = leg.calf.getWorldPosition(new THREE.Vector3());
  const C = leg.foot ? leg.foot.getWorldPosition(new THREE.Vector3()) : B;
  return seg(A, B) || seg(B, C);
}

/** How many of a blade's points are inside its owner (torso or legs). */
function bladeHits(L, T, from, dir, len) {
  const r = T.a * 0.55;
  let n = 0;
  for (const p of along(from, dir, len, 7, PTS)) {
    inTorso(T, p, at);
    if ((at.h > -0.25 && at.h < 1.05 && at.k < 1) || inLeg(L.leg.L, p, r) || inLeg(L.leg.R, p, r)) n++;
  }
  return n;
}

/**
 * A held blade (its object `w`, its length `len`, along its local `axis`): if it passes through its owner, it is
 * turned about the grip, the least that clears it (eased). Returns how far it was turned (radians).
 */
export function keepBladeOut(L, w, len, axis, dt) {
  if (!GUARD.on) return 0;
  L.waist.updateWorldMatrix(true, true);
  const T = torso(L, T0);
  w.updateWorldMatrix(true, false);
  const from = w.getWorldPosition(new THREE.Vector3());
  const dir = axis.clone().applyQuaternion(w.getWorldQuaternion(new THREE.Quaternion())).normalize();
  const hits = bladeHits(L, T, from, dir, len);
  let best = 0;
  if (hits) {
    // away from the body: from the torso's column out through the grip
    inTorso(T, from, at);
    const away = new THREE.Vector3().addScaledVector(T.side, at.s).addScaledVector(T.front, Math.max(at.f, T.b * 0.5)).normalize();
    const pivot = new THREE.Vector3().crossVectors(dir, away);
    if (pivot.lengthSq() < 1e-6) pivot.copy(T.up);
    pivot.normalize();
    for (const ang of [0.15, 0.3, 0.45, 0.6, 0.8, 1.0]) {
      const d2 = dir.clone().applyAxisAngle(pivot, ang);
      if (!bladeHits(L, T, from, d2, len)) { best = ang; break; }
    }
    if (!best) best = 1.0;
    L.bladePivot = pivot;
  }
  L.bladeW += ((best || 0) - L.bladeW) * Math.min(1, dt * 14);
  if (L.bladeW > 0.002 && L.bladePivot) {
    _q.setFromAxisAngle(L.bladePivot, L.bladeW);
    const wq = w.getWorldQuaternion(_q2).premultiply(_q);
    const pq = w.parent.getWorldQuaternion(new THREE.Quaternion()).invert();
    w.quaternion.copy(pq.multiply(wq));
    w.updateMatrixWorld(true);
  }
  return best;
}

/**
 * What is still wrong with this body now (for the bot): ['hand L in torso', 'blade in body', ...]. `others`: other
 * bodies' guards, for a blade through someone else.
 */
export function check(L, blade = null) {
  const out = [];
  L.waist.updateWorldMatrix(true, true);
  const T = torso(L, {});
  for (const side of ['L', 'R']) {
    const p = palm(L.arm[side], new THREE.Vector3());
    inTorso(T, p, at);
    if (at.h > 0 && at.h < 0.95 && at.k < 0.85) out.push(`hand ${side} in torso`);
  }
  if (blade) {
    blade.w.updateWorldMatrix(true, false);
    const from = blade.w.getWorldPosition(new THREE.Vector3());
    const dir = blade.axis.clone().applyQuaternion(blade.w.getWorldQuaternion(new THREE.Quaternion())).normalize();
    if (bladeHits(L, T, from, dir, blade.len) >= 2) out.push('blade through body');
  }
  return out;
}

/** (tests) Where each palm is against the torso now: { L: { h, k }, R: { h, k }, a, b }. */
export function probe(L) {
  L.waist.updateWorldMatrix(true, true);
  const T = torso(L, {});
  const out = { a: +T.a.toFixed(3), b: +T.b.toFixed(3) };
  for (const side of ['L', 'R']) { const r = inTorso(T, palm(L.arm[side], new THREE.Vector3()), {}); out[side] = { h: +r.h.toFixed(2), k: +r.k.toFixed(2), s: +r.s.toFixed(3), f: +r.f.toFixed(3) }; }
  return out;
}

/** (1.5.1) `p` (world), moved out to just past the torso's surface if it is inside (a hand's path round the body). */
export function outside(L, p, margin = 1.15) {
  L.waist.updateWorldMatrix(true, true);
  const T = torso(L, T0);
  const r = inTorso(T, p, {});
  if (r.h < -0.1 || r.h > 1.0 || r.k >= margin) return p;
  let s = r.s, f = r.f;
  if (Math.hypot(s / T.a, f / T.b) < 0.05) { s = 0; f = T.b; }
  const k = margin / Math.max(0.05, Math.hypot(s / T.a, f / T.b));
  return p.copy(T.lo).addScaledVector(T.up, r.h * T.len).addScaledVector(T.side, s * k).addScaledVector(T.front, Math.max(f * k, r.f));
}
