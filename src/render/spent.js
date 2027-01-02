// (2.127.1) What a fight takes out of somebody. Ko Ko, 2 January 2027: "the npcs do not seem convincing that they are alive ... laughing right away after defeating the enemies with no signs of recovery". Everybody who fights beside the hero tires as they swing and
// run. When nothing is left to fight they look round to see if it is really over; they bend over their knees, or wipe their forehead, or stand with a hand on the hip and their face to the sky; they look for whoever is nearest to them; and their breath goes on coming hard
// for some seconds after. Posed on top of the body's own clip, as kneel.js is. ui/battle.js waits for it before anybody smiles (`breathLeft`).
import * as THREE from 'three';
const A = new THREE.Vector3(), B = new THREE.Vector3(), V = new THREE.Vector3(), Q = new THREE.Quaternion(), P = new THREE.Quaternion(), N = new THREE.Quaternion(), ONE = new THREE.Quaternion(), E = new THREE.Euler(), AHEAD = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI / 2), ease = (k) => k * k * (3 - 2 * k), clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), bump = (t, a, b, soft) => ease(clamp((t - a) / soft)) * (1 - ease(clamp((t - b + soft) / soft)));
/** How each of them gets their breath back (one person, one habit): how far the back bends, where the head goes, and where the left arm points (x to their left, y up, z ahead); the right holds the weapon and hangs. */
const WAYS = [
  { id: 'knees', bend: 0.66, head: -0.1, arm: [[0.1, -0.86, 0.5], [-0.08, -0.93, 0.34]] },
  { id: 'brow', bend: 0.14, head: 0.16, arm: [[0.5, 0.1, 0.86], [-0.82, 0.52, 0.1]], wipe: true },
  { id: 'sky', bend: -0.04, head: -0.42, arm: [[0.66, -0.74, -0.1], [-0.72, -0.5, 0.3]] },
];
export const TIRE = { swing: 0.11, run: 0.035, rest: 0.085, look: 0.9, hold: 2.7 }; // (a blow, a second of running, a second of standing; seconds of looking round, and of getting their breath)
export function makeSpent(root, seed = 0) {
  const g = (n) => root.getObjectByName(n), waist = g('Waist') || g('Spine01'), chest = g('Spine02'), neck = g('NeckTwist01'), head = g('Head'), cl = [g('L_Clavicle'), g('R_Clavicle')], up = g('L_Upperarm'), fore = g('L_Forearm'), hand = g('L_Hand'), rup = g('R_Upperarm'), was = new Map();
  let effort = 0, still = 99, breath = seed * 7, full = 0; const way = WAYS[Math.abs(Math.round(seed)) % WAYS.length]; let yaw = 0, soft = 0;
  const turn = (o, d) => { if (!was.has(o)) was.set(o, [new THREE.Quaternion(), new THREE.Quaternion(), false]); const m = was.get(o); if (!m[2]) { m[0].copy(o.quaternion); m[2] = true; } o.parent.getWorldQuaternion(P); o.quaternion.premultiply(P).premultiply(d).premultiply(P.invert()); o.updateMatrixWorld(true); };
  const lean = (o, x, y, z) => { if (!o) return; E.set(x, y, z, 'YXZ'); ONE.copy(N).multiply(Q.setFromEuler(E)).multiply(P.copy(N).invert()); turn(o, ONE.clone()); };
  const point = (o, c, d, w) => { if (!o || !c || w < 0.01) return; o.getWorldPosition(A); c.getWorldPosition(B); B.sub(A).normalize(); V.set(...d).normalize().applyQuaternion(N); Q.setFromUnitVectors(B, V); ONE.identity().slerp(Q, w); turn(o, ONE.clone()); };
  return {
    get effort() { return effort; },
    /** Seconds until they have their breath back enough to smile. */
    get breathLeft() { return full > 0.25 ? Math.max(0, TIRE.look + TIRE.hold * clamp(full * 1.3) - still) : 0; },
    /** After the body's own clip has moved it. s: { busy (fighting, or struck down), swing (a blow begins), run, acting (a gesture of its own), friend: [x, z] or null, x, z, facing } */
    tick(dt, s) {
      for (const [o, m] of was) if (m[2]) { if (o.quaternion.equals(m[1])) o.quaternion.copy(m[0]); m[2] = false; }
      if (s.swing) effort = Math.min(1, effort + TIRE.swing); if (s.run) effort = Math.min(1, effort + TIRE.run * dt); else if (!s.busy) effort = Math.max(0, effort - TIRE.rest * dt * (still > 4 ? 1.5 : 1));
      if (s.busy || s.swing) { still = 0; full = effort; } else still += dt;
      const on = !s.busy && !s.run && !s.acting && effort > 0.02; soft = clamp(soft + (on ? dt / 0.5 : -dt / 0.3)); breath += dt * (4.2 + 8 * effort); // (from a hard pant to a resting breath)
      if (soft <= 0 && effort < 0.05) return; const k = ease(soft), e = clamp(full * 1.3), T = TIRE.look + TIRE.hold * e; root.updateMatrixWorld(true); root.getWorldQuaternion(N).multiply(AHEAD); // (the bodies are made looking along x)
      const look = k * e * bump(still, 0.1, TIRE.look + 0.35, 0.3), bent = k * e * bump(still, TIRE.look, T, 0.55), after = k * bump(still, T - 0.35, T + 2.6, 0.5), b = Math.sin(breath), heave = (0.25 + 0.75 * effort) * (soft > 0 ? 1 : 0.5) * clamp(effort * 3);
      // the eyes: over the field one way and the other, and then to whoever is beside them
      let want = look * 0.85 * Math.sin((still - 0.1) * 5.2 + (seed % 2 ? Math.PI : 0)); if (s.friend && after > 0.01) { const a = Math.atan2(s.friend[1] - s.z, s.friend[0] - s.x), d = Math.atan2(Math.sin(s.facing - a), Math.cos(s.facing - a)); want += after * clamp(d, -1.15, 1.15); } yaw += (want - yaw) * (1 - Math.exp(-dt * 9));
      lean(waist, way.bend * bent + 0.03 * heave * b, 0, 0); lean(chest, 0.06 * e * k + 0.05 * heave * b, yaw * 0.25, 0); for (const c of cl) if (c) lean(c, 0, 0, (c === cl[0] ? 1 : -1) * 0.07 * heave * (b * 0.5 + 0.5)); // (the shoulders go up and down with it)
      lean(neck, way.head * 0.5 * bent - way.bend * 0.25 * bent, yaw * 0.3, 0); lean(head, way.head * 0.6 * bent - 0.04 * heave * b, yaw * 0.5, 0);
      if (bent > 0.01) { const w = way.wipe ? [[way.arm[0][0], way.arm[0][1], way.arm[0][2]], [way.arm[1][0] + 0.35 * Math.sin(still * 4.4), way.arm[1][1], way.arm[1][2]]] : way.arm; point(up, fore, w[0], bent); point(fore, hand, w[1], bent); if (way.id === 'knees') point(rup, g('R_Forearm'), [-0.16, -0.95, 0.28], bent * 0.7); }
      for (const [o, m] of was) if (m[2]) m[1].copy(o.quaternion);
    },
  };
}
