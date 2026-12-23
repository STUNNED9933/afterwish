// (23 Dec) Dresses a painted body more warmly: the bare skin in a stretch of the trunk becomes a linen shirt, painted into
// its picture and let out from the body a little. The game is wholesome by its house rules; two retired bodies
// (the Marigold Company's) had a bare midriff and a low neckline.
//   node tools/models/cover-skin.mjs <in.glb> <out.glb> <hesper|hesta>
// GT=<folder with the glTF-Transform modules> (default /tmp/work/gt)
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
const req = createRequire((process.env.GT || '/tmp/work/gt') + '/x.js'), imp = (m) => import(pathToFileURL(req.resolve(m)).href);
const { NodeIO } = await imp('@gltf-transform/core'), { ALL_EXTENSIONS } = await imp('@gltf-transform/extensions'), F = await imp('@gltf-transform/functions'), { MeshoptEncoder, MeshoptDecoder } = await imp('meshoptimizer'), sharp = req('sharp');
await MeshoptEncoder.ready; await MeshoptDecoder.ready;
const [src, dst, who] = process.argv.slice(2);
// top: the collar's height at the front, back: at the nape; bottom: the belt; out: how far the cloth stands off the body
const W = { hesper: { top: 0.60, back: 0.62, bottom: 0.02, half: 0.17, out: 0.022, cloth: [0.80, 0.74, 0.62], trim: [0.50, 0.40, 0.28], legs: [0.42, 0.50, 0.62] },
  hesta: { top: 0.575, back: 0.62, bottom: 0.40, half: 0.19, out: 0.012, cloth: [0.93, 0.90, 0.84], trim: [0.80, 0.62, 0.26], fill: true, waist: [0.08, 0.385], bodice: [0.20, 0.34, 0.20], legs: [0.45, 0.45, 0.5], hue: 27 } }[who];
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });
const doc = await io.read(src); await doc.transform(F.dequantize());
const R = doc.getRoot(), mesh = R.listNodes().find((n) => n.getMesh()).getMesh(), names = R.listSkins()[0].listJoints().map((j) => j.getName());
const tex = R.listTextures()[0], { data, info } = await sharp(tex.getImage()).removeAlpha().raw().toBuffer({ resolveWithObject: true }), TW = info.width, TH = info.height;
const orig = Buffer.from(data), cl = (x) => Math.max(0, Math.min(1, x)), sm = (a, b, x) => { const t = cl((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const skinny = (r, g, b) => { const hi = Math.max(r, g, b), lo = Math.min(r, g, b), d = hi - lo; if (hi < 0.42 || r !== hi || d / hi < 0.18) return 0; const h = (60 * (g - b)) / (d || 1); return sm(-8, 2, h) * (1 - sm(27, 32, h)) * (1 - sm(0.72, 0.8, d / hi)); };
for (const prim of mesh.listPrimitives()) {
  const P = prim.getAttribute('POSITION'), U = prim.getAttribute('TEXCOORD_0'), J = prim.getAttribute('JOINTS_0'), K = prim.getAttribute('WEIGHTS_0'), I = prim.getIndices().getArray(), n = P.getCount();
  const pos = [], uv = [], trunk = new Float32Array(n), leg = new Float32Array(n);
  for (let i = 0; i < n; i++) { pos.push(P.getElement(i, [])); uv.push(U.getElement(i, [])); const j = J.getElement(i, []), k = K.getElement(i, []); for (let q = 0; q < 4; q++) if (/Spine|Waist|Pelvis|Hip|Neck|Clavicle/.test(names[j[q]])) trunk[i] += k[q]; else if (/Thigh|Calf/.test(names[j[q]])) leg[i] += k[q]; }
  // how much of a point is the shirt's to cover (by where it is: the trunk, below a collar that dips at the front)
  const inside = (p, t) => { const front = sm(-0.02, 0.08, p[0]), top = W.top * front + W.back * (1 - front); return t < 0.5 || p[1] < W.bottom - 0.03 || Math.abs(p[2]) > W.half + 0.05 ? 0 : 1 - sm(top - 0.004, top + 0.004, p[1]); };
  const hit = new Float32Array(n), cnt = new Float32Array(n);
  for (let t = 0; t < I.length; t += 3) {
    const [a, b, c] = [I[t], I[t + 1], I[t + 2]], A = uv[a], B = uv[b], C = uv[c];
    const px = [A, B, C].map((q) => [q[0] * TW - 0.5, q[1] * TH - 0.5]), area = (px[1][0] - px[0][0]) * (px[2][1] - px[0][1]) - (px[2][0] - px[0][0]) * (px[1][1] - px[0][1]);
    if (Math.abs(area) < 1e-6) continue;
    const x0 = Math.floor(Math.min(...px.map((q) => q[0])) - 1.5), x1 = Math.ceil(Math.max(...px.map((q) => q[0])) + 1.5), y0 = Math.floor(Math.min(...px.map((q) => q[1])) - 1.5), y1 = Math.ceil(Math.max(...px.map((q) => q[1])) + 1.5);
    let got = 0, all = 0;
    for (let y = Math.max(0, y0); y <= Math.min(TH - 1, y1); y++) for (let x = Math.max(0, x0); x <= Math.min(TW - 1, x1); x++) {
      const w1 = ((x - px[0][0]) * (px[2][1] - px[0][1]) - (px[2][0] - px[0][0]) * (y - px[0][1])) / area, w2 = ((px[1][0] - px[0][0]) * (y - px[0][1]) - (x - px[0][0]) * (px[1][1] - px[0][1])) / area, w0 = 1 - w1 - w2;
      const pad = 1.3 / Math.sqrt(Math.abs(area)); if (w0 < -pad || w1 < -pad || w2 < -pad) continue;
      const p = [0, 1, 2].map((k) => pos[a][k] * w0 + pos[b][k] * w1 + pos[c][k] * w2);
      if (W.legs) { const l = sm(0.4, 0.6, leg[a] * w0 + leg[b] * w1 + leg[c] * w2), o = (y * TW + x) * info.channels; const R0 = orig[o], G0 = orig[o + 1], B0 = orig[o + 2]; if (l > 0 && (!W.hue || (R0 >= G0 && G0 >= B0 && (60 * (G0 - B0)) / (R0 - B0 || 1) < W.hue))) for (let k = 0; k < 3; k++) data[o + k] = Math.round(orig[o + k] * (1 - l + l * W.legs[k])); } // (her brown trousers read as bare legs in strong light)
      if (W.waist && p[1] > W.waist[0] && p[1] < W.waist[1] && Math.abs(p[2]) < 0.2 && trunk[a] * w0 + trunk[b] * w1 + trunk[c] * w2 > 0.5) { // her tan leather waist read as bare skin in strong light: a green bodice
        const o = (y * TW + x) * info.channels, [r, g, b2] = [0, 1, 2].map((k) => orig[o + k] / 255), hi = Math.max(r, g, b2), d = hi - Math.min(r, g, b2), h = r === hi && d > 0 ? (60 * (g - b2)) / d : 99;
        if (hi > 0.1 && d / hi > 0.16 && h > -15 && h < 34) for (let k = 0; k < 3; k++) data[o + k] = Math.round(255 * cl(W.bodice[k] * (0.55 + 0.9 * hi)));
        continue;
      }
      const m = inside(p, trunk[a] * w0 + trunk[b] * w1 + trunk[c] * w2); if (!m) continue;
      const o = (y * TW + x) * info.channels, col = [0, 1, 2].map((k) => orig[o + k] / 255), s = cl(skinny(...col) * 1.6) * m; all++; if (s <= 0) continue; got += s;
      const ang = Math.atan2(p[2] - 0.0, p[0] - 0.03), lum = 0.299 * col[0] + 0.587 * col[1] + 0.114 * col[2];
      let shade = 0.90 + 0.10 * Math.sin(ang * 17 + 2.2 * Math.sin(p[1] * 21)) + 0.05 * Math.sin(ang * 37 + p[1] * 60) + 0.35 * (lum - 0.66); // folds, and a little of the light painted there
      const front = sm(-0.02, 0.08, p[0]), top = W.top * front + W.back * (1 - front), collar = sm(top - 0.026, top - 0.022, p[1]), placket = who === 'hesper' ? 0 : 0;
      const base = collar ? W.trim : W.cloth; shade *= 1 - 0.35 * sm(top - 0.034, top - 0.027, p[1]) * (1 - collar);
      for (let k = 0; k < 3; k++) data[o + k] = Math.round(255 * cl(col[k] * (1 - s) + base[k] * shade * s));
    }
    const f = all ? got / all : 0; for (const v of [a, b, c]) { hit[v] += f; cnt[v]++; }
  }
  // the cloth stands off the body: where skin was covered, out along the normal, smoothed over the welded points
  const key = new Map(), id = []; pos.forEach((p, i) => { const k = p.map((x) => Math.round(x * 5000)).join(); if (!key.has(k)) key.set(k, key.size); id.push(key.get(k)); });
  const m = key.size, v = Array.from({ length: m }, () => [0, 0, 0]), nb = Array.from({ length: m }, () => new Set()), N = Array.from({ length: m }, () => [0, 0, 0]); let w = new Float32Array(m); const c = new Float32Array(m);
  pos.forEach((p, i) => { v[id[i]] = p.slice(); w[id[i]] += cnt[i] ? hit[i] / cnt[i] : 0; c[id[i]]++; }); for (let i = 0; i < m; i++) w[i] = cl((w[i] / c[i]) * 1.5);
  for (let t = 0; t < I.length; t += 3) { const q = [id[I[t]], id[I[t + 1]], id[I[t + 2]]]; for (let k = 0; k < 3; k++) { nb[q[k]].add(q[(k + 1) % 3]); nb[q[k]].add(q[(k + 2) % 3]); } const e = [0, 1, 2].map((k) => v[q[1]][k] - v[q[0]][k]), f = [0, 1, 2].map((k) => v[q[2]][k] - v[q[0]][k]), g = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]]; for (const x of q) for (let k = 0; k < 3; k++) N[x][k] += g[k]; }
  for (let r = 0; r < 3; r++) { const o = new Float32Array(m); for (let i = 0; i < m; i++) { let s = w[i], k = 1; for (const j of nb[i]) { s += w[j]; k++; } o[i] = Math.min(w[i] > 0.05 ? 1 : 0.6, s / k); } w = o; }
  if (W.fill) for (let r = 0; r < 60; r++) for (let i = 0; i < m; i++) if (w[i] > 0.25 && v[i][0] > 0) { let s = [0, 0, 0], k = 0; for (const j of nb[i]) { for (let q = 0; q < 3; q++) s[q] += v[j][q]; k++; } const x = s[0] / k; if (x > v[i][0]) v[i][0] += (x - v[i][0]) * 0.9; } // the shirt goes straight across: hollows filled, never pressed in
  for (let i = 0; i < m; i++) { const l = Math.hypot(...N[i]) || 1, waist = who === 'hesper' ? 0.6 + 0.8 * Math.exp(-(((v[i][1] - 0.17) / 0.09) ** 2)) : 1; for (let k = 0; k < 3; k++) v[i][k] += (N[i][k] / l) * W.out * waist * w[i]; }
  pos.forEach((_, i) => P.setElement(i, v[id[i]]));
  const NA = prim.getAttribute('NORMAL'); // the light on it, from its new shape (only where it changed)
  const NN = Array.from({ length: m }, () => [0, 0, 0]); for (let t = 0; t < I.length; t += 3) { const q = [id[I[t]], id[I[t + 1]], id[I[t + 2]]], e = [0, 1, 2].map((k) => v[q[1]][k] - v[q[0]][k]), f = [0, 1, 2].map((k) => v[q[2]][k] - v[q[0]][k]), g = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]]; for (const x of q) for (let k = 0; k < 3; k++) NN[x][k] += g[k]; }
  if (NA) for (let i = 0; i < n; i++) { const z = w[id[i]]; if (z < 0.05) continue; const a = NA.getElement(i, []), l = Math.hypot(...NN[id[i]]) || 1, b = a.map((x, k) => x * (1 - z) + (NN[id[i]][k] / l) * z), L = Math.hypot(...b) || 1; NA.setElement(i, b.map((x) => x / L)); }
  console.log(who, 'covered', w.filter((x) => x > 0.3).length, 'of', m, 'points');
}
tex.setImage(await sharp(data, { raw: info }).webp({ quality: 88 }).toBuffer()).setMimeType('image/webp');
await doc.transform(F.meshopt({ encoder: MeshoptEncoder, level: 'high' }));
await io.write(dst, doc);
