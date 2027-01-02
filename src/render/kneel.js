// (2.125.0) Somebody who cannot go on for now: down on one knee, getting their breath back. Ko Ko, 2 January 2027: "don't let npcs die unless they are dying in the story. there should not be a mismatch between gameplay and story". The locals used to fall
// over as the slain do, and were up and talking a minute later. Posed on top of whatever the body is doing, as acting.js does, so it fits every hero, villager and master: they have one skeleton.
import * as THREE from 'three';
const A = new THREE.Vector3(), B = new THREE.Vector3(), V = new THREE.Vector3(), Q = new THREE.Quaternion(), P = new THREE.Quaternion(), N = new THREE.Quaternion(), ONE = new THREE.Quaternion(), E = new THREE.Euler(), ease = (k) => k * k * (3 - 2 * k);
/** Where each limb points, in the body's own way: x to their left, y up, z ahead. */
const LIMB = [['R_Thigh', 'R_Calf', [-0.1, -1, 0.1]], ['R_Calf', 'R_Foot', [-0.05, -0.1, -1]], ['L_Thigh', 'L_Calf', [0.2, 0.02, 1]], ['L_Calf', 'L_Foot', [0.02, -1, 0.06]], ['L_Upperarm', 'L_Forearm', [0.3, -0.72, 0.62]], ['L_Forearm', 'L_Hand', [-0.35, -0.3, 0.88]], ['R_Upperarm', 'R_Forearm', [-0.42, -0.85, 0.3]], ['R_Forearm', 'R_Hand', [0.12, -0.8, 0.6]]];
export function makeKneel(root, seed = 0) {
  const g = (n) => root.getObjectByName(n), hip = g('Hip'), chest = g('Spine02') || g('Spine01'), head = g('Head'), L = LIMB.map(([a, b, d]) => [g(a), g(b), d]).filter((x) => x[0] && x[1]), was = new Map(); let k = 0, t = seed;
  const turn = (o, d) => { if (!was.has(o)) was.set(o, [new THREE.Quaternion(), new THREE.Quaternion(), false]); const m = was.get(o); if (!m[2]) { m[0].copy(o.quaternion); m[2] = true; } o.parent.getWorldQuaternion(P); o.quaternion.premultiply(P).premultiply(d).premultiply(P.invert()); o.updateMatrixWorld(true); };
  let hipWas = null, hipLeft = null;
  return { get k() { return k; },
    /** After the body's own clip has moved it. `on`: kneeling. */
    tick(dt, on) {
      for (const [o, m] of was) if (m[2]) { if (o.quaternion.equals(m[1])) o.quaternion.copy(m[0]); m[2] = false; } if (hipWas && hip.position.equals(hipLeft)) hip.position.copy(hipWas); hipWas = null; // (a bone whose clip stands still is not written again: what was ours is taken back first)
      k = Math.max(0, Math.min(1, k + (on ? dt / 0.45 : -dt / 0.6))); if (k <= 0 || !hip || L.length < 4) return; t += dt; const w = ease(k), breath = Math.sin(t * 2.7); root.updateMatrixWorld(true); root.getWorldQuaternion(N);
      const at = (o, v) => o.getWorldPosition(v), calf = at(g('L_Calf'), A).distanceTo(at(g('L_Foot'), B)), thigh = at(g('L_Thigh'), A).distanceTo(at(g('L_Calf'), B)), low = at(g('R_Thigh'), A).y - root.getWorldPosition(B).y, want = thigh + calf * 0.14; // (the knee lies on the ground)
      hipWas = hip.position.clone(); at(hip, A); A.y -= (low - want) * w - breath * 0.012 * w; hip.parent.worldToLocal(A); hip.position.copy(A); hip.updateMatrixWorld(true); hipLeft = hip.position.clone();
      const lean = (o, x, y, z) => { if (!o) return; E.set(x * w, y * w, z * w, 'YXZ'); ONE.copy(N).multiply(Q.setFromEuler(E)).multiply(P.copy(N).invert()); turn(o, ONE.clone()); }; lean(chest, 0.42 + 0.05 * breath, 0.1, 0); lean(head, 0.22 + 0.03 * breath, 0, 0.06);
      for (const [o, c, d] of L) { at(o, A); at(c, B); B.sub(A).normalize(); V.set(...d).normalize().applyQuaternion(N); Q.setFromUnitVectors(B, V); ONE.identity().slerp(Q, w); turn(o, ONE.clone()); }
      for (const [o, m] of was) if (m[2]) m[1].copy(o.quaternion);
    } };
}
