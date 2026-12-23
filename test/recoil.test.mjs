// A creature's body taking a blow (src/render/recoil.js), and the hard rule about it: an attack's wind-up is never bent out of shape.
import * as THREE from 'three';
import { makeRecoil } from '../src/render/recoil.js';
let pass = 0, fail = 0;
const ok = (c, name, extra = '') => { if (c) pass++; else { fail++; console.log('FAIL ' + name + (extra ? '  ' + extra : '')); } };
const DT = 1 / 60;
/** A small skeleton with the names the enemies' have. */
const body = (beast = false) => {
  const bones = {}, b = (n, parent, x, y, z) => { const o = new THREE.Bone(); o.name = n; o.position.set(x, y, z); if (parent) bones[parent].add(o); bones[n] = o; return o; };
  if (beast) { b('triporoot', null, 0, 0.6, 0); b('tripoSpine_0', 'triporoot', 0.2, 0, 0); b('tripoSpine_1', 'tripoSpine_0', 0.2, 0, 0); b('tripoHead_0', 'tripoSpine_1', 0.2, 0.1, 0); } else {
    b('Hip', null, 0, 1, 0); b('Waist', 'Hip', 0, 0.1, 0); b('Spine01', 'Waist', 0, 0.15, 0); b('Spine02', 'Spine01', 0, 0.15, 0); b('NeckTwist01', 'Spine02', 0, 0.15, 0); b('Head', 'NeckTwist01', 0, 0.1, 0);
    for (const [s, z] of [['L', -1], ['R', 1]]) { b(`${s}_Upperarm`, 'Spine02', 0, 0.1, z * 0.2); b(`${s}_Forearm`, `${s}_Upperarm`, 0, -0.3, 0); b(`${s}_Thigh`, 'Hip', 0, -0.05, z * 0.1); b(`${s}_Calf`, `${s}_Thigh`, 0, -0.45, 0); b(`${s}_Foot`, `${s}_Calf`, 0, -0.45, 0); }
  }
  const root = new THREE.Group(), holder = new THREE.Group(), group = new THREE.Group();
  root.add(Object.values(bones)[0]); holder.rotation.y = -Math.PI / 2; holder.add(root); group.add(holder); group.updateMatrixWorld(true);
  const q0 = new Map(Object.values(bones).map((x) => [x, x.quaternion.clone()])), hold0 = holder.quaternion.clone(), hip0 = Object.values(bones)[0].position.clone();
  const off = () => { let m = holder.quaternion.angleTo(hold0); for (const [x, q] of q0) m = Math.max(m, x.quaternion.angleTo(q)); return m; };
  return { bones, holder, group, off, hipOff: () => Object.values(bones)[0].position.distanceTo(hip0), R: makeRecoil(root, holder, 1.9) };
};
const step = (B, n, telling = false, boss = false) => { let most = 0; for (let i = 0; i < n; i++) { B.R.before(); B.R.after(DT, telling, boss); B.group.updateMatrixWorld(true); most = Math.max(most, B.off()); } return most; };
for (const beast of [false, true]) {
  const what = beast ? 'a beast' : 'a body';
  { const B = body(beast); B.R.struck(0, -1, 1); const m = step(B, 20); ok(m > 0.12, `${what} moves when it is struck`, m.toFixed(3)); step(B, 240); B.R.before(); ok(B.off() < 1e-3 && B.hipOff() < 1e-6 && !B.R.live, `${what} comes back to exactly where it was`, B.off().toFixed(5)); }
  { const B = body(beast), C = body(beast); B.R.struck(0, -1, 1); C.R.struck(0, -1, 2); ok(step(C, 20) > step(B, 20) * 1.15, `${what} is thrown further by a heavy blow`); }
  { const B = body(beast); let m = 0; for (let i = 0; i < 60; i++) { B.R.struck(0, -1, 2); m = Math.max(m, step(B, 2)); } ok(m < 1.6, `${what} struck thirty times a second is never bent double`, m.toFixed(2)); }
  { const B = body(beast); B.R.struck(0, -1, 2); step(B, 6); step(B, 6, true); const m = step(B, 1, true); ok(m < 0.02, `${what} winding up: the last blow is gone in a tenth of a second`, m.toFixed(4)); let w = 0; for (let i = 0; i < 40; i++) { B.R.struck(0, -1, 2); w = Math.max(w, step(B, 1, true)); } ok(w < 0.1, `${what} winding up: blows do not bend it`, w.toFixed(4)); }
}
{ const B = body(), C = body(); B.R.struck(0, -1, 2, true); C.R.struck(0, -1, 2); const b = step(B, 30, false, true), c = step(C, 30); ok(b < 0.25 && b < c * 0.4, 'a boss barely stirs', `${b.toFixed(3)} against ${c.toFixed(3)}`); }
{ const B = body(); B.R.struck(0, -1, 1); step(B, 5); const h = new THREE.Vector3(); B.bones.Head.getWorldPosition(h); ok(h.z < -0.05, 'pushed along the blow, not toward whoever struck it', h.z.toFixed(3)); }
console.log(`recoil: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
