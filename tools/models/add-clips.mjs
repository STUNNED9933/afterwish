// Adds retargeted clips (JSON from the retargeter: { name: { times, rot: { bone: [x,y,z,w,...] }, hipPos } })
// to a rigged GLB, each named "<prefix><name>" (a clip of that name already there is replaced).
//   node tools/models/add-clips.mjs in.glb clips.json out.glb [prefix] [only,these,clips]
// (1.79) Reads and writes the game's meshopt-compressed models as they are (the mesh is left as it was; the new
// rotations are stored as 16-bit quaternions, as gltf-transform optimize stores the rest).
// Run from a folder where @gltf-transform/core, @gltf-transform/extensions and meshoptimizer are installed.
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';
import { readFileSync } from 'node:fs';
await MeshoptDecoder.ready;
await MeshoptEncoder.ready;
const [inp, json, out, prefix = '', only = ''] = process.argv.slice(2);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });
const doc = await io.read(inp);
const root = doc.getRoot();
const buffer = root.listBuffers()[0];
const nodes = new Map(root.listNodes().map((n) => [n.getName(), n]));
const want = only ? only.split(',') : null;
for (const [name, c] of Object.entries(JSON.parse(readFileSync(json, 'utf8')))) {
  if (want && !want.includes(name)) continue;
  for (const a of root.listAnimations()) if (a.getName() === prefix + name) a.dispose();
  const anim = doc.createAnimation(prefix + name);
  const input = doc.createAccessor().setType('SCALAR').setArray(new Float32Array(c.times)).setBuffer(buffer);
  const still = doc.createAccessor().setType('SCALAR').setArray(new Float32Array([0])).setBuffer(buffer);
  let used = false;
  const add = (node, path, type, arr) => {
    // a bone that holds still all through (the twist bones, most of them) needs one key, not one a picture
    const n = type === 'VEC4' ? 4 : 3, one = arr.every((v, i) => Math.abs(v - arr[i % n]) < 2e-4);
    if (one) arr = arr.slice(0, n), used = true;
    const output = doc.createAccessor().setType(type).setArray(new Float32Array(arr)).setBuffer(buffer);
    const s = doc.createAnimationSampler().setInput(one ? still : input).setOutput(output).setInterpolation('LINEAR');
    anim.addSampler(s).addChannel(doc.createAnimationChannel().setTargetNode(node).setTargetPath(path).setSampler(s));
  };
  for (const [bone, q] of Object.entries(c.rot)) if (nodes.has(bone)) add(nodes.get(bone), 'rotation', 'VEC4', q);
  if (c.hipPos && nodes.has('Hip')) add(nodes.get('Hip'), 'translation', 'VEC3', c.hipPos);
  if (!used) still.dispose();
}
const mo = root.listExtensionsUsed().find((e) => e.extensionName === 'EXT_meshopt_compression');
if (mo) mo.setEncoderOptions({ method: 'filter' });
await io.write(out, doc);
console.log(out, root.listAnimations().length, 'clips:', root.listAnimations().map((a) => a.getName()).join(', '));
