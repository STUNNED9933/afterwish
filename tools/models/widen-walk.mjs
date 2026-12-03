// (1.14.2) node tools/models/widen-walk.mjs in.glb out.glb <clip regex> <degrees>: run from /tmp/gt (ESM)
// widen a walk: turn each thigh out a little (in its parent's frame), for the clips named
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';
import * as THREE from 'three';
await MeshoptDecoder.ready; await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });
const [inp, out, clipRe, degS] = process.argv.slice(2);
const deg = +degS || 4;
const doc = await io.read(inp);
const root = doc.getRoot();
const nodes = root.listNodes();
const parentOf = new Map();
for (const n of nodes) for (const c of n.listChildren()) parentOf.set(c, n);
const worldM = (n) => { const m = new THREE.Matrix4().compose(new THREE.Vector3(...n.getTranslation()), new THREE.Quaternion(...n.getRotation()), new THREE.Vector3(...n.getScale())); const p = parentOf.get(n); return p ? worldM(p).multiply(m) : m; };
const wpos = (n) => new THREE.Vector3().setFromMatrixPosition(worldM(n));
const wrot = (n) => { const q = new THREE.Quaternion(); worldM(n).decompose(new THREE.Vector3(), q, new THREE.Vector3()); return q; };
const find = (re) => nodes.find((n) => re.test(n.getName()));
const pelvis = find(/^(Hips|Pelvis)$/i) || find(/hip|pelvis/i);
const legs = [find(/^L_Thigh$/i) || find(/L.*Thigh/i), find(/^R_Thigh$/i) || find(/R.*Thigh/i)];
const feet = [find(/^L_Foot$/i), find(/^R_Foot$/i)];
console.log('bones', legs.map((n) => n && n.getName()), feet.map((n) => n && n.getName()));
const mid = pelvis ? wpos(pelvis) : wpos(legs[0]).add(wpos(legs[1])).multiplyScalar(0.5);
const rots = legs.map((T, i) => {
  const H = wpos(T), F = wpos(feet[i]);
  const L = wpos(T).sub(wpos(legs[1 - i])).normalize(); void mid;
  const down = F.clone().sub(H).normalize();
  const A = new THREE.Vector3().crossVectors(down, L).normalize();
  const qw = new THREE.Quaternion().setFromAxisAngle(A, (deg * Math.PI) / 180);
  const Pw = wrot(parentOf.get(T));
  return Pw.clone().invert().multiply(qw).multiply(Pw); // a turn in the parent's frame
});
let n = 0;
for (const anim of root.listAnimations()) {
  if (!new RegExp(clipRe).test(anim.getName())) continue;
  for (const ch of anim.listChannels()) {
    const i = legs.indexOf(ch.getTargetNode());
    if (i < 0 || ch.getTargetPath() !== 'rotation') continue;
    const out = ch.getSampler().getOutput();
    const src = out.getArray(), a = new Float32Array(src.length);
    for (let k = 0; k < src.length; k++) a[k] = out.getNormalized() ? (src instanceof Int16Array ? Math.max(src[k] / 32767, -1) : src instanceof Int8Array ? Math.max(src[k] / 127, -1) : src instanceof Uint16Array ? src[k] / 65535 : src instanceof Uint8Array ? src[k] / 255 : src[k]) : src[k];
    for (let k = 0; k < a.length; k += 4) {
      const q = rots[i].clone().multiply(new THREE.Quaternion(a[k], a[k + 1], a[k + 2], a[k + 3])).normalize();
      a[k] = q.x; a[k + 1] = q.y; a[k + 2] = q.z; a[k + 3] = q.w;
    }
    const fresh = doc.createAccessor().setType('VEC4').setArray(a).setBuffer(out.getBuffer());
    ch.getSampler().setOutput(fresh); n++;
    console.log('was', src.constructor.name, out.getNormalized());
  }
}
console.log('channels', n);
await io.write(out, doc);
