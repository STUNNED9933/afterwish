import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions'; import { meshopt, weld, dedup, prune } from '@gltf-transform/functions'; import { MeshoptEncoder, MeshoptDecoder } from 'meshoptimizer'; import fs from 'node:fs';
await MeshoptEncoder.ready; const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });
// node pack-prop.mjs in.glb sheet.webp|- out.glb   (-: painted with the towns' own sheet, render/props.js paint: 'props')
const d = await io.read(process.argv[2]), own = process.argv[3] !== '-'; const t = own ? d.createTexture('sheet').setMimeType('image/webp').setImage(fs.readFileSync(process.argv[3])) : null;
(await import('@gltf-transform/extensions')).EXTTextureWebP; if (own) d.createExtension((await import('@gltf-transform/extensions')).EXTTextureWebP).setRequired(true);
for (const m of d.getRoot().listMaterials()) (t ? m.setBaseColorTexture(t) : m).setBaseColorFactor([1, 1, 1, 1]).setRoughnessFactor(0.85).setMetallicFactor(0);
await d.transform(dedup(), weld(), prune({ keepAttributes: true }), meshopt({ encoder: MeshoptEncoder, level: 'medium' })); await io.write(process.argv[4], d); console.log(fs.statSync(process.argv[4]).size);
