// (1.64) Builds the nature kit: the chosen models of a CC0 nature pack in one small file, their pictures left out
// (the game supplies its own tintable copies: tools/models/nature-textures.py).
//   node nature-kit.mjs <folder of .gltf> <out.glb> <Model_1,Model_2,...>
// Each model keeps its name (on its mesh) and its materials' names; the game finds both by name (render/naturekit.js).
// Needs @gltf-transform/core, /extensions, /functions and meshoptimizer where it runs (see tools/models/README).
import { NodeIO, Document } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { mergeDocuments, prune, dedup, weld, quantize, meshopt, unpartition, weldPrimitive, simplifyPrimitive } from '@gltf-transform/functions';
import { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer';
const [dir, out, list] = process.argv.slice(2);
await MeshoptDecoder.ready; await MeshoptEncoder.ready; await MeshoptSimplifier.ready;
// Trunks and branches are most of a tree's triangles (4,000 to 7,000) and are seen from far above. Their faces are
// made flat, each with corners of its own, so nothing could be merged; with the made normals dropped (the game
// works smooth ones out again as it loads: naturekit.js) the corners join and the trunk can be thinned to about a
// third. Leaves are flat cards and stay as made (a card that loses a corner is a hole in the crown).
const THIN = /^Bark_/, KEEP = Number(process.env.KEEP || 0.34);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });
const kit = new Document();
kit.createBuffer();
let tris = 0;
for (const name of list.split(',')) {
  const doc = await io.read(`${dir}/${name}.gltf`);
  const root = doc.getRoot();
  for (const m of root.listMaterials()) { m.setBaseColorTexture(null).setNormalTexture(null).setOcclusionTexture(null).setMetallicRoughnessTexture(null).setEmissiveTexture(null); }
  for (const t of root.listTextures()) t.dispose();
  for (const mesh of root.listMeshes()) {
    mesh.setName(name);
    for (const p of mesh.listPrimitives()) if (THIN.test(p.getMaterial().getName())) { p.setAttribute('NORMAL', null); weldPrimitive(p, {}); simplifyPrimitive(p, { simplifier: MeshoptSimplifier, ratio: KEEP, error: 0.02 }); }
    for (const p of mesh.listPrimitives()) { const ix = p.getIndices(); tris += (ix ? ix.getCount() : p.getAttribute('POSITION').getCount()) / 3; for (const s of p.listSemantics()) if (!['POSITION', 'NORMAL', 'TEXCOORD_0'].includes(s)) p.setAttribute(s, null); }
  }
  for (const n of root.listNodes()) if (n.getMesh()) n.setName(name);
  mergeDocuments(kit, doc);
}
const root = kit.getRoot();
// one scene, one buffer; materials of the same name are one material
const scene = root.listScenes()[0];
for (const s of root.listScenes().slice(1)) { for (const n of s.listChildren()) scene.addChild(n); s.dispose(); }
const byName = new Map();
for (const m of root.listMaterials()) {
  const first = byName.get(m.getName());
  if (!first) { byName.set(m.getName(), m); continue; }
  for (const mesh of root.listMeshes()) for (const p of mesh.listPrimitives()) if (p.getMaterial() === m) p.setMaterial(first);
  m.dispose();
}
await kit.transform(unpartition(), weld(), dedup(), prune({ keepAttributes: true }) /* (the picture coordinates look unused to it: the pictures are the game's own) */, quantize({ pattern: /^(POSITION|NORMAL)$/, quantizePosition: 14, quantizeNormal: 10 }) /* (bark is tiled: its picture coordinates run past 0..1 and stay as numbers) */, meshopt({ encoder: MeshoptEncoder, level: 'medium' }));
await io.write(out, kit);
console.log(`${list.split(',').length} models, ${Math.round(tris)} triangles, materials: ${[...byName.keys()].join(', ')}`);
