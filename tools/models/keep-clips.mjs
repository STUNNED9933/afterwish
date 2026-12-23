// (23 Dec) Leaves only the named clips in a model (a retired hero worn by a townsperson needs no sword moves): smaller to load.
//   node tools/models/keep-clips.mjs <file.glb> <regex>      GT=<folder with the glTF-Transform modules> (default /tmp/work/gt)
import fs from 'node:fs';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
const req = createRequire((process.env.GT || '/tmp/work/gt') + '/x.js'), imp = (m) => import(pathToFileURL(req.resolve(m)).href);
const { NodeIO } = await imp('@gltf-transform/core'), { ALL_EXTENSIONS } = await imp('@gltf-transform/extensions'), F = await imp('@gltf-transform/functions'), { MeshoptEncoder, MeshoptDecoder } = await imp('meshoptimizer');
await MeshoptEncoder.ready; await MeshoptDecoder.ready;
const [file, re] = process.argv.slice(2), was = fs.statSync(file).size, io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });
const doc = await io.read(file), kept = [];
for (const a of doc.getRoot().listAnimations()) if (new RegExp(re).test(a.getName())) kept.push(a.getName()); else { for (const c of a.listChannels()) c.dispose(); for (const s of a.listSamplers()) s.dispose(); a.dispose(); }
await doc.transform(F.prune({ keepAttributes: true, keepIndices: true })); // (still compressed the way it came: the extension stays on)
await io.write(file, doc);
console.log(file, Math.round(was / 1024) + ' KB ->', Math.round(fs.statSync(file).size / 1024) + ' KB', kept.join(' '));
