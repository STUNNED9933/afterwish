// (1.31) node tools/models/widen-arms.mjs in.glb out.glb <clip regex> <degrees>: run from /tmp/gt (ESM)
// Hold the arms further out from the body (for a broad model on a slim one's clips, like the Elder Treant): each upper
// arm turned out by the same angle in every clip named, in its parent's frame (as widen-walk.mjs turns the thighs).
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';
import * as THREE from 'three';
await MeshoptDecoder.ready; await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });
const [inp, out, clipRe, degS] = process.argv.slice(2);
const deg = +degS || 20;
const doc = await io.read(inp);
const root = doc.getRoot();
const nodes = root.listNodes();
const parentOf = new Map();
for (const n of nodes) for (const c of n.listChildren()) parentOf.set(c, n);
const worldM = (n) => { const m = new THREE.Matrix4().compose(new THREE.Vector3(...n.getTranslation()), new THREE.Quaternion(...n.getRotation()), new THREE.Vector3(...n.getScale())); const p = parentOf.get(n); return p ? worldM(p).multiply(m) : m; };
const wpos = (n) => new THREE.Vector3().setFromMatrixPosition(worldM(n));
const wrot = (n) => { const q = new THREE.Quaternion(); worldM(n).decompose(new THREE.Vector3(), q, new THREE.Vector3()); return q; };
const find = (re) => nodes.find((n) => re.test(n.getName()));
const arms = [find(/^L_Upperarm$/i) || find(/L.*Upper.?arm/i), find(/^R_Upperarm$/i) || find(/R.*Upper.?arm/i)];
console.log('bones', arms.map((n) => n && n.getName()));
const rots = arms.map((U, i) => {
  const outward = wpos(U).sub(wpos(arms[1 - i])).setY(0).normalize(); // away from the other shoulder
  const down = new THREE.Vector3(0, -1, 0);
  const A = new THREE.Vector3().crossVectors(down, outward).normalize(); // turning "down" toward "out"
  const qw = new THREE.Quaternion().setFromAxisAngle(A, (deg * Math.PI) / 180);
  const Pw = wrot(parentOf.get(U));
  return Pw.clone().invert().multiply(qw).multiply(Pw);
});
let n = 0;
for (const anim of root.listAnimations()) {
  if (!new RegExp(clipRe).test(anim.getName())) continue;
  for (const ch of anim.listChannels()) {
    const i = arms.indexOf(ch.getTargetNode());
    if (i < 0 || ch.getTargetPath() !== 'rotation') continue;
    const o = ch.getSampler().getOutput();
    const src = o.getArray(), a = new Float32Array(src.length);
    for (let k = 0; k < src.length; k++) a[k] = o.getNormalized() ? (src instanceof Int16Array ? Math.max(src[k] / 32767, -1) : src instanceof Int8Array ? Math.max(src[k] / 127, -1) : src instanceof Uint16Array ? src[k] / 65535 : src instanceof Uint8Array ? src[k] / 255 : src[k]) : src[k];
    for (let k = 0; k < a.length; k += 4) {
      const q = rots[i].clone().multiply(new THREE.Quaternion(a[k], a[k + 1], a[k + 2], a[k + 3])).normalize();
      a[k] = q.x; a[k + 1] = q.y; a[k + 2] = q.z; a[k + 3] = q.w;
    }
    ch.getSampler().setOutput(doc.createAccessor().setType('VEC4').setArray(a).setBuffer(o.getBuffer()));
    n++;
  }
}
console.log('channels', n);
await io.write(out, doc);
