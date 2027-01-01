// (2.77.2) Townspeople who act what they say. Ko Ko, 28 December 2026: "when npcs talk about doing something, we could have an animation
// of them doing the actual thing perhaps as a cutscene a zoom ... if a guard says 'a dragon? where?' they should look around instead
// of players just looking at a dialog box the whole conversation."
//
// Every one of them has the same skeleton (Head, Spine, two arms of three bones), and five or so clips made for standing about. What
// they do in a scene is posed here instead, on top of whichever clip they stand in, so one move works for all of them and a new one
// is a few numbers: which way the head and the chest lean, and where each arm points. Directions are the person's own: x to their
// left, y up, z the way they face. A move eases in, is held or repeats, and eases out when the next one starts.
import * as THREE from 'three';

const ease = (k) => (k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k));
const S = Math.sin;
/** head / chest: [nod down, turn to their left, tilt to their left] in radians; arms: where the upper arm and the forearm point. */
const rest = () => ({ head: [0, 0, 0], chest: [0, 0, 0] });
export const ACTS = {
  listen: () => rest(),
  nod: (t) => ({ head: [t < 1.1 ? 0.28 * Math.max(0, S(t * 11)) : 0, 0, 0], chest: [0.03, 0, 0] }),
  no: (t) => ({ head: [0.12, t < 1.5 ? 0.42 * S(t * 7.5) : 0, 0], chest: [0.05, 0, 0] }),
  down: (t) => ({ head: [0.52 + 0.02 * S(t * 1.4), 0.1, 0], chest: [0.2 + 0.015 * S(t * 1.4), 0, 0] }), // looks at the ground, and stays there
  up: () => ({ head: [-0.4, 0, 0.06], chest: [-0.1, 0, 0] }),
  look: (t) => ({ head: [-0.05, 0.85 * S(t * 1.9), 0], chest: [0, 0.35 * S(t * 1.9 - 0.4), 0] }), // "a dragon? where?"
  lean: () => ({ head: [-0.12, 0, 0], chest: [0.26, 0, 0] }), // towards whoever they are talking to
  laugh: (t) => ({ head: [-0.22 + 0.05 * S(t * 16), 0, 0], chest: [-0.08 + 0.045 * S(t * 16), 0, 0] }),
  sigh: (t) => ({ head: [t < 0.9 ? -0.18 : 0.34, 0, 0], chest: [t < 0.9 ? -0.1 : 0.14, 0, 0] }),
  think: (t) => ({ head: [0.16, -0.18, 0.12], chest: [0.05, 0, 0], RU: [-0.35, -0.85, 0.5], RF: [0.42, 0.8, 0.42 + 0.02 * S(t * 2)] }), // a hand to the chin
  shrug: (t) => { const k = t < 1.3 ? S(Math.min(1, t / 0.35) * 1.57) : 1; return { head: [0, 0, 0.2 * k], chest: [-0.03, 0, 0], RU: [-0.55, -0.75, 0.2], RF: [-0.75, 0.25, 0.65], LU: [0.55, -0.75, 0.2], LF: [0.75, 0.25, 0.65] }; },
  hold: (t) => ({ head: [0.56 + 0.02 * S(t * 1.3), -0.06, 0], chest: [0.12, 0, 0], RU: [-0.28, -0.82, 0.42], RF: [0.12, 0.1, 0.98], LU: [0.28, -0.82, 0.42], LF: [-0.12, 0.1, 0.98] }), // something across both hands, looked at
  show: (t) => ({ head: [0.05, 0, 0], chest: [0.1, 0, 0], RU: [-0.24, -0.62, 0.72], RF: [0.1, 0.24, 0.96], LU: [0.24, -0.62, 0.72], LF: [-0.1, 0.24, 0.96] }), // and held out to somebody
  point: () => ({ head: [-0.02, 0, 0], chest: [0.05, 0.12, 0], RU: [-0.3, -0.12, 0.95], RF: [-0.12, 0.12, 0.98] }),
  // (2.121.0) the children of Haven at their battle (render/havenfolk.js): a stick for a sword, arms up when it is won, and both hands on a drum
  fence: (t) => { const s = S(t * 7.5); return { head: [0.05, 0, 0], chest: [0.1 + 0.1 * s, 0.35 * s, 0], RU: [-0.35, 0.15 - 0.55 * s, 0.75], RF: [0.1, 0.75 - 1.2 * s, 0.75] }; },
  fence2: (t) => { const s = S(t * 7.5 + 2.4); return { head: [-0.08, 0.1, 0], chest: [-0.08, 0.2 * s, 0], RU: [-0.5, 0.25 + 0.15 * s, 0.7], RF: [0.6, 0.65 + 0.2 * s, 0.4], LU: [0.5, 0.1, 0.6], LF: [0.1, 0.8, 0.4] }; },
  cheer: (t) => ({ head: [-0.25, 0, 0.08 * S(t * 9)], chest: [-0.1, 0, 0.05 * S(t * 9)], RU: [-0.5, 0.85, 0.05], RF: [-0.15, 1, 0.1 * S(t * 9)], LU: [0.5, 0.85, 0.05], LF: [0.15, 1, -0.1 * S(t * 9)] }),
  drum: (t) => { const a = S(t * 8), b = S(t * 8 + 3.14); return { head: [0.12 + 0.08 * a, 0, 0], chest: [0.16, 0.1 * a, 0], RU: [-0.3, -0.1 + 0.35 * a, 0.9], RF: [0, 0.35 + 0.7 * a, 0.7], LU: [0.3, -0.1 + 0.35 * b, 0.9], LF: [0, 0.35 + 0.7 * b, 0.7] }; },
  wave: (t) => ({ head: [-0.06, 0, 0.08], chest: [0, 0, 0], RU: [-0.75, 0.35, 0.3], RF: [-0.2 + 0.38 * S(t * 9), 0.95, 0.2] }),
  face: (t) => ({ head: [0.42, 0, 0], chest: [0.22 + 0.02 * S(t * 5), 0, 0], RU: [-0.3, -0.5, 0.8], RF: [0.35, 0.85, 0.05], LU: [0.3, -0.5, 0.8], LF: [-0.35, 0.85, 0.05] }), // hidden in both hands
};
const BONES = { RU: ['R_Upperarm', 'R_Forearm'], RF: ['R_Forearm', 'R_Hand'], LU: ['L_Upperarm', 'L_Forearm'], LF: ['L_Forearm', 'L_Hand'] };
const v = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), q = new THREE.Quaternion(), pq = new THREE.Quaternion(), e = new THREE.Euler(), one = new THREE.Quaternion();

/** Turn a bone by `d`, a turn in the world, whatever its parents are doing. */
function turnBone(o, d) {
  o.parent.getWorldQuaternion(pq);
  o.quaternion.premultiply(pq).premultiply(d).premultiply(pq.invert());
  o.updateMatrixWorld(true);
}

/** One person's acting: `play(name)`, and `tick(dt)` after their own clip has moved them. */
export function makeActor(npc, rig) {
  const root = rig.group, B = (n) => root.getObjectByName(n), head = B('Head'), chest = B('Spine02') || B('Spine01');
  const now = {}, from = {}; // what each part is doing now, and was doing when the act changed
  let act = null, t = 0, k = 0, prop = null, over = false;
  // (2.95.0) three.js writes a bone only when its clip's value for it has changed. Somebody who stands quite still kept the turn of the frame before, and the next one went on top of it: a captain folded in half in the
  // middle of a sentence. So what a bone was before is kept, and put back first if nothing else has moved it since.
  const was = new Map(), keep = (o) => { const m = was.get(o); if (!m) was.set(o, { base: o.quaternion.clone(), left: new THREE.Quaternion(), on: true }); else if (!m.on) { m.base.copy(o.quaternion); m.on = true; } };
  const back = () => { for (const [o, m] of was) if (m.on) { if (o.quaternion.equals(m.left)) o.quaternion.copy(m.base); m.on = false; } }, leave = () => { for (const [o, m] of was) if (m.on) m.left.copy(o.quaternion); };
  const part = (o, d, key, w) => { const c = now[key] || (now[key] = [0, 0, 0]); for (let i = 0; i < 3; i++) c[i] += ((d ? d[i] : 0) - c[i]) * w; return c; };
  return {
    get done() { return over && k <= 0.001; },
    play(name) { if (ACTS[name]) { act = ACTS[name]; t = 0; over = false; } },
    rest() { act = null; over = true; },
    /** Something in their hands (a THREE object, or nothing). */
    carry(o) { if (prop && prop !== o) npc.remove(prop); prop = o || null; if (prop) npc.add(prop); },
    tick(dt) {
      back(); t += dt; k += ((act ? 1 : 0) - k) * Math.min(1, dt * 5); if (!act && k < 0.002) k = 0;
      if (!head || (k === 0 && !prop)) return;
      const P = act ? act(t) : rest(), w = Math.min(1, dt * 7), nq = npc.getWorldQuaternion(new THREE.Quaternion());
      root.updateMatrixWorld(true);
      const lean = (o, d, key) => { const c = part(o, d, key, w); if (!o || Math.abs(c[0]) + Math.abs(c[1]) + Math.abs(c[2]) < 0.002) return; e.set(c[0], c[1], -c[2], 'YXZ'); q.setFromEuler(e); one.copy(nq).multiply(q).multiply(nq.clone().invert()); keep(o); turnBone(o, one); };
      lean(chest, P.chest, 'chest'); lean(head, P.head, 'head');
      for (const key in BONES) {
        const want = P[key], h = now['w' + key] = (now['w' + key] || 0) + ((want ? 1 : 0) - (now['w' + key] || 0)) * Math.min(1, dt * 6);
        if (want) { const d = from[key] || (from[key] = new THREE.Vector3(...want)); d.lerp(v.set(...want), Math.min(1, dt * 8)); }
        if (h < 0.004 || !from[key]) continue;
        const o = B(BONES[key][0]), c = B(BONES[key][1]); if (!o || !c) continue;
        o.getWorldPosition(a); c.getWorldPosition(b); b.sub(a).normalize();
        v.copy(from[key]).normalize().applyQuaternion(nq);
        q.setFromUnitVectors(b, v); one.identity().slerp(q, ease(h)); keep(o); turnBone(o, one);
      }
      leave();
      if (prop) { // across both hands, wherever they are
        const l = B('L_Hand'), r = B('R_Hand'); if (l && r) { l.getWorldPosition(a); r.getWorldPosition(b); npc.worldToLocal(a); npc.worldToLocal(b); prop.position.copy(a).add(b).multiplyScalar(0.5); prop.position.y += 0.05; prop.position.z += 0.05; v.copy(a).sub(b).normalize(); prop.quaternion.setFromUnitVectors(X, v); }
      }
    },
  };
}
const X = new THREE.Vector3(1, 0, 0);
