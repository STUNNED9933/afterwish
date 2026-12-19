// Run from a scratch directory at the repository root after installing glTF Transform and meshoptimizer there.
// Reads source models and writes extracted texture copies only in the current scratch directory.
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder } from 'meshoptimizer';
import fs from 'node:fs/promises';
import path from 'node:path';

await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder });
const modelRoot = path.resolve(process.argv[2] || '../assets/models');
for (const cls of ['archer', 'rogue', 'mage']) {
  const doc = await io.read(path.join(modelRoot, `${cls}_p.glb`));
  const root = doc.getRoot();
  console.log(cls, 'meshes', root.listMeshes().length, 'textures', root.listTextures().length, 'skins', root.listSkins().length);
  let i = 0;
  for (const texture of root.listTextures()) {
    const data = texture.getImage(), mime = texture.getMimeType();
    if (!data) continue;
    const ext = mime === 'image/webp' ? 'webp' : mime === 'image/png' ? 'png' : 'bin';
    const name = `${cls}-texture-${i++}.${ext}`;
    await fs.writeFile(name, data);
    console.log(' ', name, mime, data.byteLength, 'size', texture.getSize());
  }
}
