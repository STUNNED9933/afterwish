// (23 Dec) Re-proportions a weapon the game already has, keeping its own shape, painting and ends: a shaft slimmer, a head
// or a guard smaller. Ko Ko: "the mage staff look too big and clunky, could you ask opus to fix all the weapon models?"
// The meshes were made in a box, so a 1.9 m staff came out with a shaft as thick as a leg and a head bigger than hers.
//   node tools/models/reshape-weapon.mjs [ids]      reads assets/models/archive/<file>_clunky.glb (made from the model in
//                                                   the game the first time), writes assets/models/<file>.glb
// keys: [t, thick, side, true] at t from butt (0) to tip (1): how much of the thickness and of the width along the guard
// (`side` in WEAPON_MODELS) is kept there, and whether its shape is (1: a head) or it may stretch (0: a shaft, a blade). The ends (tip, butt) stay where they were,
// so WEAPON_MODELS and the gear icons keep working. head: from this t on, widths shrink about the weapon's long axis;
// below it, about the middle of the shaft there (a shaft may bend).
// Needs the glTF-Transform modules (GT=<folder with node_modules>, default /tmp/work/gt): not a game dependency.
import fs from 'node:fs';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
const GT = process.env.GT || '/tmp/work/gt', req = createRequire(GT + '/x.js');
const imp = (m) => import(pathToFileURL(req.resolve(m)).href);
const { NodeIO } = await imp('@gltf-transform/core'), { ALL_EXTENSIONS } = await imp('@gltf-transform/extensions');
const F = await imp('@gltf-transform/functions'), { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } = await imp('meshoptimizer');
const sharp = req('sharp');
const root = new URL('../../', import.meta.url);
const { WEAPON_MODELS } = await import(new URL('src/render/rigged.js', root));
const SPECS = JSON.parse(fs.readFileSync(new URL('tools/models/weapons/reshape.json', root)));
await MeshoptDecoder.ready; await MeshoptEncoder.ready; await MeshoptSimplifier.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });
const sub = (a, b) => a.map((x, k) => x - b[k]), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = (a) => Math.hypot(...a);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (a) => a.map((x) => x / len(a));
const ease = (x) => x * x * (3 - 2 * x);
const only = process.argv.slice(2);
for (const [id, spec] of Object.entries(SPECS)) {
  if (only.length && !only.includes(id)) continue;
  const W = WEAPON_MODELS[id], name = W.url.replace(/^models\/|\.glb$/g, '');
  const now = new URL(`assets/models/${name}.glb`, root), old = new URL(`assets/models/archive/${name}_clunky.glb`, root);
  if (!fs.existsSync(old)) fs.copyFileSync(now, old);
  const doc = await io.read(old.pathname);
  await doc.transform(F.dequantize());
  const L = len(sub(W.tip, W.butt)), u = unit(sub(W.tip, W.butt));
  let e2 = W.side || (Math.abs(u[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]); e2 = unit(e2.map((x, k) => x - u[k] * dot(e2, u)));
  const e1 = cross(e2, u);
  const at = (t, j) => { const K = spec.keys; if (t <= K[0][0]) return K[0][j]; for (let i = 1; i < K.length; i++) if (t <= K[i][0]) return K[i - 1][j] + (K[i][j] - K[i - 1][j]) * ease((t - K[i - 1][0]) / (K[i][0] - K[i - 1][0])); return K[K.length - 1][j]; };
  // the length: where `true` is 1 (a head, a guard) it keeps its shape, as tall as it is wide; the plain stretches between
  // (0) take up what is left, so the whole is as long as before
  const M = 400; let kept = 0, plain = 0; for (let i = 0; i < M; i++) { const t = (i + 0.5) / M, h = at(t, 3); kept += h * Math.sqrt(at(t, 1) * at(t, 2)); plain += 1 - h; }
  const fill = (M - kept) / plain, tall = (t) => at(t, 3) * Math.sqrt(at(t, 1) * at(t, 2)) + (1 - at(t, 3)) * fill;
  const T = [0]; for (let i = 0; i < M; i++) T.push(T[i] + tall((i + 0.5) / M) / M);
  const along = (t) => { if (t <= 0) return t * tall(0); if (t >= 1) return 1 + (t - 1) * tall(1); const x = t * M, i = Math.min(M - 1, Math.floor(x)); return T[i] + (T[i + 1] - T[i]) * (x - i); };
  const prims = [];
  for (const node of doc.getRoot().listNodes()) if (node.getMesh()) for (const p of node.getMesh().listPrimitives()) prims.push([p, node.getWorldMatrix(), node]);
  const mul = (m, v, w) => [0, 1, 2].map((k) => m[k] * v[0] + m[4 + k] * v[1] + m[8 + k] * v[2] + w * m[12 + k]);
  const S = 40, box = Array.from({ length: S }, () => [1e9, -1e9, 1e9, -1e9]);
  const rows = prims.map(([p, m]) => { const a = p.getAttribute('POSITION'), out = []; for (let i = 0; i < a.getCount(); i++) { const q = sub(mul(m, a.getElement(i, []), 1), W.butt), r = [dot(q, u) / L, dot(q, e1), dot(q, e2)]; out.push(r); const b = box[Math.max(0, Math.min(S - 1, Math.floor(r[0] * S)))]; b[0] = Math.min(b[0], r[1]); b[1] = Math.max(b[1], r[1]); b[2] = Math.min(b[2], r[2]); b[3] = Math.max(b[3], r[2]); } return out; });
  // the middle of the shaft, slice by slice (gaps filled, smoothed), faded to the long axis at the head
  const mid = box.map((b, i) => (b[1] > -1e8 ? [i, (b[0] + b[1]) / 2, (b[2] + b[3]) / 2] : null)).filter(Boolean), head = spec.head ?? 0.5;
  const centre = (t) => { const x = t * S - 0.5; let a = [0, 0], w = 0; for (const [i, c1, c2] of mid) { if ((i + 0.5) / S > head) continue; const k = Math.exp(-(((i - x) / 1.6) ** 2)) + 1e-9; a[0] += c1 * k; a[1] += c2 * k; w += k; } const f = 1 - ease(Math.max(0, Math.min(1, (t - head + 0.05) / 0.1))); return w ? [(a[0] / w) * f, (a[1] / w) * f] : [0, 0]; };
  prims.forEach(([p, m, node], n) => {
    const a = p.getAttribute('POSITION'), nor = p.getAttribute('NORMAL'), P = new Float32Array(a.getCount() * 3), N = new Float32Array(a.getCount() * 3);
    rows[n].forEach(([t, x, y], i) => {
      const c = centre(t), k1 = at(t, 1), k2 = at(t, 2), k3 = tall(Math.max(0, Math.min(1, t))), X = c[0] + (x - c[0]) * k1, Y = c[1] + (y - c[1]) * k2, Z = along(t) * L;
      for (let k = 0; k < 3; k++) P[i * 3 + k] = W.butt[k] + u[k] * Z + e1[k] * X + e2[k] * Y;
      if (nor) { const v = mul(m, nor.getElement(i, []), 0), q = [dot(v, u) / k3, dot(v, e1) / k1, dot(v, e2) / k2], g = unit([0, 1, 2].map((k) => u[k] * q[0] + e1[k] * q[1] + e2[k] * q[2])); N.set(g, i * 3); }
    });
    p.setAttribute('POSITION', doc.createAccessor().setType('VEC3').setArray(P).setBuffer(doc.getRoot().listBuffers()[0]));
    if (nor) p.setAttribute('NORMAL', doc.createAccessor().setType('VEC3').setArray(N).setBuffer(doc.getRoot().listBuffers()[0]));
    if (p.getAttribute('TANGENT')) p.setAttribute('TANGENT', null);
    node.setMatrix([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
  });
  if (spec.iron) { // the Fiend's blade came out moss green and yellow; its design (roster.json) is black iron with glowing crimson cracks
    for (const t of doc.getRoot().listTextures()) {
      const { data, info } = await sharp(t.getImage()).removeAlpha().raw().toBuffer({ resolveWithObject: true });
      for (let i = 0; i < data.length; i += info.channels) {
        const r = data[i] / 255, g = data[i + 1] / 255, b = data[i + 2] / 255, hi = Math.max(r, g, b), lo = Math.min(r, g, b), sat = hi ? (hi - lo) / hi : 0;
        const crack = Math.max(0, Math.min(1, (r - g * 1.25) * 4)) * Math.min(1, sat * 1.5), green = Math.max(0, Math.min(1, (Math.min(r, g) - b) * 3)) * (1 - crack), v = hi;
        const iron = [0.10 + 0.20 * v + 0.42 * v ** 4, 0.095 + 0.17 * v - 0.12 * v ** 4, 0.105 + 0.18 * v - 0.12 * v ** 4]; // hotter where it was brightest, at the root of the blade
        const hot = [0.95 * v + 0.05, 0.20 * v ** 2 + 0.04, 0.10 * v ** 2 + 0.03], keep = Math.max(0, 1 - crack - green);
        [r, g, b].forEach((c, k) => { data[i + k] = Math.round(255 * Math.max(0, Math.min(1, c * keep + hot[k] * crack + iron[k] * green))); });
      }
      t.setImage(await sharp(data, { raw: info }).png().toBuffer()).setMimeType('image/png');
    }
  }
  await doc.transform(F.weld(), F.simplify({ simplifier: MeshoptSimplifier, ratio: spec.ratio ?? 0.6, error: 0.002 }), F.prune(), F.textureCompress({ encoder: sharp, targetFormat: 'webp', resize: [512, 512], quality: 82 }), F.meshopt({ encoder: MeshoptEncoder, level: 'high', quantizePosition: 13, quantizeNormal: 8, quantizeTexcoord: 11 }));
  await io.write(now.pathname, doc);
  console.log(id.padEnd(18), name, Math.round(fs.statSync(old).size / 1024) + ' KB ->', Math.round(fs.statSync(now).size / 1024) + ' KB');
}
