// Whole-body posing for blows and casts (author.js underneath). common-moves.js wideStance sets a stance and leaves it:
// only the arms then move. Here every part has its own track over the move: the feet are planted at points on the
// ground (leg IK), the hips shift, drop, turn and tip over them, the waist and chest wind up against the hips and unwind
// a beat later, the head stays on the target, and the hands follow paths through the air. So a move can be written as
// it is acted: wind back, strike with the whole body, hold, come out of it.
//
// Everything is in heights of the model, in its own frame: [forward, up, right] with the ground under the hips at rest
// as the origin. Turns are degrees: yaw and twist + to the left, lean + back.
import * as THREE from 'three';
import { FWD, UP, RIGHT } from './bodypose.js';
import { track } from './track.js';

export { track };
const IDLE = ['idle', 1.0], CALM = ['idl_Idle_Loop', 1.0]; // the character's own idle, for anything not posed here

const at = (v, t, d) => (v === undefined ? d : typeof v === 'function' ? v(t) : Array.isArray(v) && Array.isArray(v[0]) ? track(v, t) : v);
const deg = (r) => (r * 180) / Math.PI;
const flat = (v) => { v.y = 0; return v.normalize(); };

/** A point of the model's frame, [forward, up, right] heights from the ground under the hips at rest. */
export function point(P, [f, u, r]) {
  return P.origin.clone().addScaledVector(FWD, f * P.H).addScaledVector(UP, u * P.H).addScaledVector(RIGHT, r * P.H);
}

/** Turn a hand so its fingers point along `fingers` and its palm faces `palm` (both [f, u, r]), by share w. */
function setHand(P, side, fingers, palm, w = 1) {
  const f = new THREE.Vector3(fingers[0], fingers[1], fingers[2]).normalize(), p = new THREE.Vector3(palm[0], palm[1], palm[2]);
  p.addScaledVector(f, -p.dot(f)).normalize();
  // at rest (a T-pose) the fingers point out to the side and the palm faces down
  const f0 = new THREE.Vector3(0, 0, side === 'L' ? -1 : 1), p0 = new THREE.Vector3(0, -1, 0);
  const basis = (a, b) => new THREE.Matrix4().makeBasis(a, b, new THREE.Vector3().crossVectors(a, b));
  const turn = new THREE.Quaternion().setFromRotationMatrix(basis(f, p).multiply(basis(f0, p0).transpose()));
  const b = P.bone(`${side}_Hand`);
  const want = b.parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(turn.multiply(P.bindTurn(`${side}_Hand`)));
  b.quaternion.slerp(want, w);
  b.updateMatrixWorld(true);
}

/**
 * Turn a hand about its forearm (and cock the wrist a little) so the blade in its fist points along dir. A held blade
 * comes out of the thumb's side of the fist (rigged.js forwardGrip).
 */
function aimBlade(P, side, dir) {
  const b = new THREE.Vector3(...dir).normalize();
  const fore = P.pos(`${side}_Hand`).sub(P.pos(`${side}_Forearm`)).normalize();
  let along = b.dot(fore); // a wrist cocks only so far: the blade never folds back along the arm, nor runs straight on from it
  if (Math.abs(along) > 0.8) { b.addScaledVector(fore, Math.sign(along) * 0.8 - along).normalize(); along = b.dot(fore); }
  const f = fore.clone().addScaledVector(b, -along).normalize();
  const p = side === 'R' ? new THREE.Vector3().crossVectors(b, f) : new THREE.Vector3().crossVectors(f, b);
  setHand(P, side, f.toArray(), p.toArray(), 1);
}

/**
 * Pose the whole body at time t. s, every value a constant or keys [[t, value], ...]:
 *   hip [f, u, r] (from standing), yaw, pitch (- forward), roll; lean (waist, - forward), twist (chest against hips), bend (sideways, + right)
 *   tall: 0 to 1, the hips set as high as the straighter leg allows at that (hip's own height is then not read)
 *   lf, rf: each foot [f, r, lift]; lfYaw, rfYaw (+ out); lfHeel, rfHeel: the heel raised, degrees (minus: the toes); kneeL, kneeR: which way a knee points, degrees out
 *   lh, rh: each hand [f, u, r]; lElbow, rElbow: the way each elbow points; palmL / palmR: { fingers, palm, w }
 *   bladeL / bladeR: which way the blade in that hand points; spin: the whole body turned on the spot, degrees
 *   arms: a function (P, t) that places the arms itself, once the body is posed
 *   look: how high the eyes are (degrees), face: how much the head keeps to the target (0..1)
 */
export function pose(P, t, s) {
  const BASE = P.clips.has('idle') ? IDLE : P.clips.has('idl_Idle_Loop') ? CALM : null;
  P.reset(BASE, true);
  if (!P.origin) {
    const h = P.pos('Hip');
    P.origin = h.clone();
    P.origin.y = P.ground0;
    if (P.clips.has('idl_Idle_Loop')) P.reset(CALM, true); // (the idle the game plays, for the feet; some bodies' own idle stands on one)
    // the foot that stands flattest on the ground in the character's own idle: how high its toe sits, and how its foot slopes
    // (a heeled boot's foot points down as it stands flat)
    const n = P.pos('L_ToeBase').y <= P.pos('R_ToeBase').y ? 'L' : 'R';
    const d = (k) => P.pos(`${k}_ToeBase`).sub(P.pos(`${k}_Foot`));
    P.toeUp = Math.max(P.ground0, P.pos(`${n}_ToeBase`).y); // (rigged.js lifts a clip that stands its feet in the ground)
    P.footLen = (d('L').length() + d('R').length()) / 2;
    P.footSlope = deg(Math.asin(d(n).normalize().y));
    P.reset(BASE, true);
  }
  P.hips(at(s.hip, t, [0, 0, 0]));
  P.rot('Hip', UP, at(s.yaw, t, 0));
  P.rot('Hip', flat(P.axis('Hip', RIGHT)), at(s.pitch, t, 0));
  P.rot('Hip', P.axis('Hip', FWD), at(s.roll, t, 0));
  const legs = [['L', 'lf', -1], ['R', 'rf', 1]].map(([n, key, sign]) => {
    const [f, r, up = 0] = at(s[key], t, [0, 0.05 * sign, 0]);
    const yaw = at(s[`${key}Yaw`], t, 12), heel = at(s[`${key}Heel`], t, 0);
    const a = (-sign * yaw * Math.PI) / 180; // + turns the toes out
    const dir = new THREE.Vector3(Math.cos(a), 0, -Math.sin(a));
    const down = ((P.footSlope - heel) * Math.PI) / 180, base = (P.footSlope * Math.PI) / 180;
    const ankle = point(P, [f, 0, r]);
    ankle.y = P.toeUp + up * P.H - P.footLen * Math.sin(heel < 0 ? base : down); // the ball of the foot stays where it is as the heel comes up (or the heel, as the toes do: a minus)
    if (heel > 0) ankle.addScaledVector(dir, P.footLen * (Math.cos(base) - Math.cos(down)));
    return { n, sign, a, dir, down, ankle };
  });
  // (2.66.0) tall: how nearly straight the straighter leg is (1: straight), and the hips are as high as that puts them, over wherever the feet are. Hips set by hand from a fighting
  // idle never got up out of it, and a dance was a squat
  const tall = at(s.tall, t, 0);
  if (tall) {
    let up = Infinity;
    for (const L of legs) {
      const h = P.pos(`${L.n}_Thigh`), k = P.pos(`${L.n}_Calf`), f = P.pos(`${L.n}_Foot`), len = (h.distanceTo(k) + k.distanceTo(f)) * tall, flat2 = (h.x - L.ankle.x) ** 2 + (h.z - L.ankle.z) ** 2;
      up = Math.min(up, L.ankle.y + Math.sqrt(Math.max(0.01, len * len - flat2)) - h.y);
    }
    P.hips([0, up / P.H, 0]);
  }
  for (const { n, sign, a, dir, down, ankle } of legs) {
    const k = a - (sign * at(s[`knee${n}`], t, 0) * Math.PI) / 180;
    const knee = P.pos(`${n}_Thigh`).lerp(ankle, 0.5).addScaledVector(new THREE.Vector3(Math.cos(k), 0, -Math.sin(k)), 0.5 * P.H);
    P.step(n, ankle, knee);
    P.aim(`${n}_Foot`, `${n}_ToeBase`, dir.clone().multiplyScalar(Math.cos(down)).addScaledVector(UP, Math.sin(down)));
  }
  P.rot('Waist', P.axis('Waist', RIGHT), at(s.lean, t, 0) * 0.6);
  P.rot('Spine01', P.axis('Spine01', RIGHT), at(s.lean, t, 0) * 0.4);
  const tw = at(s.twist, t, 0), bend = at(s.bend, t, 0);
  P.rot('Waist', P.axis('Waist', UP), tw * 0.25).rot('Spine01', P.axis('Spine01', UP), tw * 0.4).rot('Spine02', P.axis('Spine02', UP), tw * 0.35);
  P.rot('Waist', P.axis('Waist', FWD), bend * 0.5).rot('Spine01', P.axis('Spine01', FWD), bend * 0.5);
  // the head: turned back to the target from wherever the chest has gone
  const face = at(s.face, t, 1), look = at(s.look, t, -4);
  for (const [n, share] of [['NeckTwist01', 0.5], ['Head', 1]]) {
    const f = P.axis('Head', FWD);
    P.rot(n, UP, Math.max(-60, Math.min(60, deg(Math.atan2(f.z, f.x)) * face)) * share);
    const g = P.axis('Head', FWD);
    P.rot(n, flat(P.axis('Head', RIGHT)), Math.max(-40, Math.min(40, look - deg(Math.asin(Math.max(-1, Math.min(1, g.y)))))) * share * face);
  }
  if (s.arms) s.arms(P, t); // (arms that are placed from where the body has got to: a bow and its string)
  for (const [n, key, sign] of [['L', 'lh', -1], ['R', 'rh', 1]]) {
    if (s[key]) {
      const S = P.pos(`${n}_Upperarm`), e = at(s[`${n === 'L' ? 'l' : 'r'}Elbow`], t, [-0.3, -0.5, sign * 0.8]);
      P.reach(n, point(P, at(s[key], t)), S.clone().addScaledVector(FWD, e[0] * P.H).addScaledVector(UP, e[1] * P.H).addScaledVector(RIGHT, e[2] * P.H));
    }
    const h = s[`palm${n}`];
    if (h) setHand(P, n, at(h.fingers, t), at(h.palm, t), at(h.w, t, 1));
    const b = s[`blade${n}`];
    if (b) aimBlade(P, n, at(b, t));
  }
  P.rot('Hip', UP, at(s.spin, t, 0)); // a turn on the spot: everything goes round over the hips
}
