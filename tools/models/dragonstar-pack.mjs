// (2.81.0) The Sharpshooter's dragon, posed in flight (p_dragon_star): node tools/models/dragonstar-pack.mjs fly.glb picture.webp out.glb
import fs from 'node:fs'; import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS, EXTTextureWebP } from '@gltf-transform/extensions'; import * as F from '@gltf-transform/functions'; import { MeshoptEncoder, MeshoptDecoder, MeshoptSimplifier } from 'meshoptimizer';
await MeshoptEncoder.ready; const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });
const [src, pic, out] = process.argv.slice(2), d = await io.read(src); d.createExtension(EXTTextureWebP).setRequired(true);
for (const t of d.getRoot().listTextures()) t.setImage(new Uint8Array(fs.readFileSync(pic))).setMimeType('image/webp');
for (const m of d.getRoot().listMaterials()) m.setDoubleSided(true).setMetallicFactor(0).setRoughnessFactor(0.85);
await d.transform(F.weld(), F.simplify({ simplifier: MeshoptSimplifier, ratio: 0.72, error: 0.002 }), F.prune(), F.dedup(), F.meshopt({ encoder: MeshoptEncoder, level: 'high' }));
await io.write(out, d); console.log(fs.statSync(out).size, d.getRoot().listMeshes()[0].listPrimitives()[0].getIndices().getCount() / 3);
