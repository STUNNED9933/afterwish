// node swap-walk.mjs in.glb clips.json out.glb : adds the clips, drops ual_Walk, prunes what it left behind
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';
import { readFileSync } from 'node:fs';
await MeshoptDecoder.ready; await MeshoptEncoder.ready;
const [inp, json, out] = process.argv.slice(2);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });
const doc = await io.read(inp);
const root = doc.getRoot();
const buffer = root.listBuffers()[0];
const nodes = new Map(root.listNodes().map((n) => [n.getName(), n]));
const clips = JSON.parse(readFileSync(json, 'utf8'));
for (const a of root.listAnimations()) if (a.getName() === 'ual_Walk' || a.getName() in clips) { const S = a.listSamplers(), A = S.flatMap((s) => [s.getInput(), s.getOutput()]).filter(Boolean); for (const s of S) s.dispose(); a.dispose(); for (const x of new Set(A)) if (!x.listParents().some((p) => p.propertyType === 'AnimationSampler')) x.dispose(); } // (2.126.1) a timeline can be shared with another clip: only what nobody uses any more goes
for (const [name, c] of Object.entries(clips)) {
  const anim = doc.createAnimation(name);
  // (2.127.1) a key goes only if the line between the ones that stay passes within a third of a degree of it (a three-stride run of 120 keys a bone is a third of that), and turns are kept in 16 bits
  const thin = (v, k, tol) => { const at = (i) => v.slice(i * k, i * k + k), n = v.length / k, keep = [0], off = (a, b, x) => { const u = (c.times[x] - c.times[a]) / (c.times[b] - c.times[a]), A = at(a), B = at(b), X = at(x), s = k === 4 && A.reduce((m, y, i) => m + y * B[i], 0) < 0 ? -1 : 1, m = A.map((y, i) => y + (B[i] * s - y) * u); if (k === 3) return Math.hypot(...m.map((y, i) => y - X[i])); const l = Math.hypot(...m); return 114.6 * Math.acos(Math.min(1, Math.abs(m.reduce((q, y, i) => q + (y / l) * X[i], 0)))); }; let a = 0; for (let b = 2; b < n; b++) { let ok = true; for (let x = a + 1; x < b && ok; x++) if (off(a, b, x) > tol) ok = false; if (!ok) { keep.push(b - 1); a = b - 1; } } keep.push(n - 1); return keep; };
  const add = (node, path, type, arr) => {
    const k = path === 'rotation' ? 4 : 3, keep = thin(arr, k, k === 4 ? 0.33 : 0.0015), input = doc.createAccessor().setType('SCALAR').setArray(new Float32Array(keep.map((i) => c.times[i]))).setBuffer(buffer), flat = keep.flatMap((i) => arr.slice(i * k, i * k + k));
    const output = doc.createAccessor().setType(type).setArray(k === 4 ? new Int16Array(flat.map((x) => Math.round(x * 32767))) : new Float32Array(flat)).setNormalized(k === 4).setBuffer(buffer);
    const s = doc.createAnimationSampler().setInput(input).setOutput(output).setInterpolation('LINEAR');
    anim.addSampler(s).addChannel(doc.createAnimationChannel().setTargetNode(node).setTargetPath(path).setSampler(s));
  };
  for (const [bone, q] of Object.entries(c.rot)) if (nodes.has(bone)) add(nodes.get(bone), 'rotation', 'VEC4', q);
  if (c.hipPos && nodes.has('Hip')) add(nodes.get('Hip'), 'translation', 'VEC3', c.hipPos);
}
await io.write(out, doc);
console.log(out, root.listAnimations().map((a) => a.getName()).join(','));
