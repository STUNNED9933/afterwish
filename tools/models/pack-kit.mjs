// (23 Dec) Packs a model built with the mesh kit (tools/models/kit) for the game: welded, quantized, meshopt-compressed.
//   node tools/models/pack-kit.mjs <in.glb> <name> [id]     writes assets/models/<name>.glb
// id: a WEAPON_MODELS entry whose ends (tip, butt, side) the model is laid along, so the entry need not change: the model
// is built with its butt at the lowest Y, its tip at the highest and its guard along X.
// Needs the glTF-Transform modules (GT=<folder with node_modules>, default /tmp/work/gt): not a game dependency.
import fs from 'node:fs';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
const req = createRequire((process.env.GT || '/tmp/work/gt') + '/x.js'), imp = (m) => import(pathToFileURL(req.resolve(m)).href);
const { NodeIO } = await imp('@gltf-transform/core'), { ALL_EXTENSIONS } = await imp('@gltf-transform/extensions'), F = await imp('@gltf-transform/functions'), { MeshoptEncoder, MeshoptDecoder } = await imp('meshoptimizer');
await MeshoptEncoder.ready;
const [src, name, id] = process.argv.slice(2), root = new URL('../../', import.meta.url);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });
const doc = await io.read(src);
if (id) {
  const { WEAPON_MODELS } = await import(new URL('src/render/rigged.js', root)), W = WEAPON_MODELS[id];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], ax = W.tip.map((x, k) => x - W.butt[k]), L = Math.hypot(...ax), Y = ax.map((x) => x / L);
  let X = W.side.map((x, k) => x - Y[k] * dot(W.side, Y)); const l = Math.hypot(...X); X = X.map((x) => x / l);
  const Z = [X[1] * Y[2] - X[2] * Y[1], X[2] * Y[0] - X[0] * Y[2], X[0] * Y[1] - X[1] * Y[0]];
  for (const n of doc.getRoot().listNodes()) if (n.getMesh()) for (const p of n.getMesh().listPrimitives()) {
    const a = p.getAttribute('POSITION'), N = p.getAttribute('NORMAL'), v = [];
    let lo = 1e9, hi = -1e9; for (const q of n.getMesh().listPrimitives()) { const b = q.getAttribute('POSITION'); if (b.done) continue; for (let i = 0; i < b.getCount(); i++) { b.getElement(i, v); lo = Math.min(lo, v[1]); hi = Math.max(hi, v[1]); } }
    n.ends = n.ends || [lo, hi];
    const [y0, y1] = n.ends, s = L / (y1 - y0);
    for (let i = 0; i < a.getCount(); i++) { a.getElement(i, v); const q = [v[0] * s, (v[1] - y0) * s, v[2] * s]; a.setElement(i, [0, 1, 2].map((k) => W.butt[k] + X[k] * q[0] + Y[k] * q[1] + Z[k] * q[2])); N.getElement(i, v); N.setElement(i, [0, 1, 2].map((k) => X[k] * v[0] + Y[k] * v[1] + Z[k] * v[2])); }
  }
}
await doc.transform(F.weld(), F.prune(), F.meshopt({ encoder: MeshoptEncoder, level: 'high', quantizePosition: 13, quantizeNormal: 8, quantizeColor: 8 }));
const out = new URL(`assets/models/${name}.glb`, root);
await io.write(out.pathname, doc);
console.log(name, Math.round(fs.statSync(src).size / 1024) + ' KB ->', Math.round(fs.statSync(out).size / 1024) + ' KB');
