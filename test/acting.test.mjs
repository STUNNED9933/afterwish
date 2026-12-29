// (2.95.0) Somebody acting on top of a clip that holds a bone still is not folded in half by it (render/acting.js). node test/acting.test.mjs
import * as THREE from 'three';
import { makeActor, ACTS } from '../src/render/acting.js';
let good = 0; const bad = [], ok = (c, w) => { if (c) good++; else bad.push(w); };
for (const moving of [false, true]) for (const act of Object.keys(ACTS)) {
  const npc = new THREE.Group(), g = new THREE.Group(), B = {}; npc.add(g); const bone = (n, to, x, y) => { const b = B[n] = new THREE.Bone(); b.name = n; b.position.set(x, y, 0); to.add(b); return b; };
  const sp = bone('Spine02', g, 0, 1.1), hd = bone('Head', sp, 0, 0.5); for (const [s, k] of [['R', -1], ['L', 1]]) { const u = bone(`${s}_Upperarm`, sp, 0.2 * k, 0.35), f = bone(`${s}_Forearm`, u, 0.05 * k, -0.3); bone(`${s}_Hand`, f, 0, -0.28); }
  const mixer = new THREE.AnimationMixer(g), q0 = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.05, 0, 0)), q1 = moving ? new THREE.Quaternion().setFromEuler(new THREE.Euler(0.09, 0, 0)) : q0;
  mixer.clipAction(new THREE.AnimationClip('idle', 2, Object.keys(B).map((n) => new THREE.QuaternionKeyframeTrack(`${n}.quaternion`, [0, 1, 2], [...q0.toArray(), ...q1.toArray(), ...q0.toArray()])))).play();
  const A = makeActor(npc, { group: g }), up = new THREE.Vector3(), head = () => { g.updateMatrixWorld(true); hd.getWorldQuaternion(new THREE.Quaternion()); return up.set(0, 1, 0).applyQuaternion(hd.getWorldQuaternion(new THREE.Quaternion())).y; };
  A.play(act); let low = 1; for (let i = 0; i < 600; i++) { mixer.update(1 / 60); A.tick(1 / 60); low = Math.min(low, head()); } ok(low > 0.5, `${act} (${moving ? 'moving' : 'still'}): the head stays up, ten seconds in: ${low.toFixed(2)}`);
  A.rest(); for (let i = 0; i < 300; i++) { mixer.update(1 / 60); A.tick(1 / 60); } ok(Math.abs(hd.quaternion.angleTo(q0)) < 0.06 && Math.abs(sp.quaternion.angleTo(q0)) < 0.06 && B.R_Upperarm.quaternion.angleTo(q0) < 0.06, `${act}: and stands as before when it is over`);
}
console.log(`acting: ${good} passed, ${bad.length} failed`); for (const b of bad) console.log('   FAIL ' + b); process.exit(bad.length ? 1 : 0);
