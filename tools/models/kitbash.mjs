// (2.77.5) A boss's body made out of the bodies we have. Ko Ko, 28 December 2026: "Please make sure all bosses have a different models and especially unique silhouettes", and of paying for
// new ones: "i am down if you have already studied alternatives and that the alternatives are not good enough". This is the alternative.
//   node tools/models/kitbash.mjs <name|all> [outdir]        (needs @gltf-transform/{core,extensions,functions}@4, meshoptimizer, sharp: NODE_PATH or run beside them)
// Every body from the same maker stands the same way (y up, looking along +x) on the same bones, so a piece of one (the arms on the Weight's back, a crown, a cloak) can be cut out by the bones
// it hangs on or by where it is, moved, turned and scaled, and hung on a bone of another. Shapes that no body has (a ring, a long neck, a slab) are made here and painted with a scrap of a real one's
// picture. The bones and the moves of the body underneath are not touched, so everything it could do it still does. The recipes are in tools/models/kitbash-recipes.mjs.
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dequantize, meshopt, textureCompress, prune, dedup, weld } from '@gltf-transform/functions';
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';
import sharp from 'sharp'; import path from 'node:path'; import fs from 'node:fs'; import { pathToFileURL } from 'node:url';
await MeshoptDecoder.ready; await MeshoptEncoder.ready;
const HERE = process.env.REPO || path.resolve(new URL('../..', import.meta.url).pathname);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });
const mul = (m, v) => [m[0] * v[0] + m[4] * v[1] + m[8] * v[2] + m[12], m[1] * v[0] + m[5] * v[1] + m[9] * v[2] + m[13], m[2] * v[0] + m[6] * v[1] + m[10] * v[2] + m[14]];
const inv4 = (a) => { const o = new Array(16), b = []; const [a00,a01,a02,a03,a10,a11,a12,a13,a20,a21,a22,a23,a30,a31,a32,a33] = a; b[0]=a00*a11-a01*a10;b[1]=a00*a12-a02*a10;b[2]=a00*a13-a03*a10;b[3]=a01*a12-a02*a11;b[4]=a01*a13-a03*a11;b[5]=a02*a13-a03*a12;b[6]=a20*a31-a21*a30;b[7]=a20*a32-a22*a30;b[8]=a20*a33-a23*a30;b[9]=a21*a32-a22*a31;b[10]=a21*a33-a23*a31;b[11]=a22*a33-a23*a32; const d=1/(b[0]*b[11]-b[1]*b[10]+b[2]*b[9]+b[3]*b[8]-b[4]*b[7]+b[5]*b[6]);
  o[0]=(a11*b[11]-a12*b[10]+a13*b[9])*d;o[1]=(a02*b[10]-a01*b[11]-a03*b[9])*d;o[2]=(a31*b[5]-a32*b[4]+a33*b[3])*d;o[3]=(a22*b[4]-a21*b[5]-a23*b[3])*d;o[4]=(a12*b[8]-a10*b[11]-a13*b[7])*d;o[5]=(a00*b[11]-a02*b[8]+a03*b[7])*d;o[6]=(a32*b[2]-a30*b[5]-a33*b[1])*d;o[7]=(a20*b[5]-a22*b[2]+a23*b[1])*d;o[8]=(a10*b[10]-a11*b[8]+a13*b[6])*d;o[9]=(a01*b[8]-a00*b[10]-a03*b[6])*d;o[10]=(a30*b[4]-a31*b[2]+a33*b[0])*d;o[11]=(a21*b[2]-a20*b[4]-a23*b[0])*d;o[12]=(a11*b[7]-a10*b[9]-a12*b[6])*d;o[13]=(a00*b[9]-a01*b[7]+a02*b[6])*d;o[14]=(a31*b[1]-a30*b[3]-a32*b[0])*d;o[15]=(a20*b[3]-a21*b[1]+a22*b[0])*d; return o; };
const rotM = ([x, y, z] = [0, 0, 0]) => { const [a, b, c] = [x, y, z].map((d) => d * Math.PI / 180), ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b), cc = Math.cos(c), sc = Math.sin(c); return [cb * cc, sa * sb * cc - ca * sc, ca * sb * cc + sa * sc, cb * sc, sa * sb * sc + ca * cc, ca * sb * sc - sa * cc, -sb, sa * cb, ca * cb]; };
const rot = (R, v) => [R[0] * v[0] + R[1] * v[1] + R[2] * v[2], R[3] * v[0] + R[4] * v[1] + R[5] * v[2], R[6] * v[0] + R[7] * v[1] + R[8] * v[2]];
const V = { add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mul: (a, k) => [a[0] * k, a[1] * k, a[2] * k], len: (a) => Math.hypot(...a), nrm: (a) => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]] };

const cache = new Map();
/** A body, opened: { doc, pos, nor, uv, joints (names), weights, idx, bones: { name: [x,y,z] where it is, in the pose it was made }, tex }. */
export async function open(name) {
  if (cache.has(name)) return cache.get(name);
  const file = name.includes('/') ? name : `${HERE}/assets/models/${name}.glb`, doc = await io.read(file); await doc.transform(dequantize());
  const root = doc.getRoot(), skin = root.listSkins()[0], names = skin ? skin.listJoints().map((j) => j.getName()) : [], ibm = skin && skin.getInverseBindMatrices(), bones = {}; const m = [];
  names.forEach((n, i) => { ibm.getElement(i, m); const w = inv4(m); bones[n] = [w[12], w[13], w[14]]; });
  const prim = root.listMeshes()[0].listPrimitives()[0], g = (s) => { const a = prim.getAttribute(s); if (!a) return null; const o = [], t = []; for (let i = 0; i < a.getCount(); i++) { a.getElement(i, t); o.push([...t]); } return o; };
  const mat = prim.getMaterial(), T = mat && mat.getBaseColorTexture();
  const B = { name, doc, skin, names, bones, prim, pos: g('POSITION'), nor: g('NORMAL'), uv: g('TEXCOORD_0'), J: g('JOINTS_0'), W: g('WEIGHTS_0'), idx: [...prim.getIndices().getArray()], tex: T && Buffer.from(T.getImage()), mat };
  B.top = B.W ? B.W.map((w, i) => { let k = 0; for (let q = 1; q < 4; q++) if (w[q] > w[k]) k = q; return names[B.J[i][k]]; }) : null;
  B.box = [0, 1, 2].map((k) => [Math.min(...B.pos.map((p) => p[k])), Math.max(...B.pos.map((p) => p[k]))]);
  cache.set(name, B); return B;
}
/** The pieces of a body (or of a picked part) that are not joined to each other, biggest first: how a crown is told from the head under it. */
export function islands(P) {
  const key = (p) => p.map((v) => Math.round(v * 2000)).join(','), id = new Map(), par = [], find = (a) => { while (par[a] !== a) a = par[a] = par[par[a]]; return a; };
  const v = P.pos.map((p) => { const k = key(p); if (!id.has(k)) { id.set(k, par.length); par.push(par.length); } return id.get(k); });
  for (let i = 0; i < P.idx.length; i += 3) { const a = find(v[P.idx[i]]); par[find(v[P.idx[i + 1]])] = a; par[find(v[P.idx[i + 2]])] = a; }
  const by = new Map(); for (let i = 0; i < P.idx.length; i += 3) { const r = find(v[P.idx[i]]); if (!by.has(r)) by.set(r, []); by.get(r).push(P.idx[i], P.idx[i + 1], P.idx[i + 2]); }
  return [...by.values()].sort((a, b) => b.length - a.length).map((idx) => ({ ...P, idx }));
}
/** Cut out of a body every triangle whose corners `keep(p: [x, y, z], bone, i)` all agree to. */
export const cut = (B, keep) => { const ok = B.pos.map((p, i) => !!keep(p, B.top ? B.top[i] : '', i)); const idx = []; for (let i = 0; i < B.idx.length; i += 3) if (ok[B.idx[i]] && ok[B.idx[i + 1]] && ok[B.idx[i + 2]]) idx.push(B.idx[i], B.idx[i + 1], B.idx[i + 2]); return { ...B, idx }; };
/** A picture changed: hue (deg), sat, bright, tint [r,g,b 0-1] and how much, size. */
export async function dye(buf, { hue = 0, sat = 1, bright = 1, tint = null, k = 0.5, size = 1024, invert = false, curve = 1 } = {}) {
  let im = sharp(buf).resize(size, size, { fit: 'fill' }).removeAlpha(); if (hue || sat !== 1 || bright !== 1) im = im.modulate({ hue: Math.round(hue), saturation: sat, brightness: bright });
  if (tint || invert || curve !== 1) { const { data, info } = await im.raw().toBuffer({ resolveWithObject: true }); for (let i = 0; i < data.length; i += 3) { let r = data[i] / 255, g = data[i + 1] / 255, b = data[i + 2] / 255; if (curve !== 1) { r = r ** curve; g = g ** curve; b = b ** curve; } if (tint) { const l = Math.min(1, (r * 0.35 + g * 0.5 + b * 0.15) * 1.5); r += (tint[0] * l - r) * k; g += (tint[1] * l - g) * k; b += (tint[2] * l - b) * k; } data[i] = r * 255; data[i + 1] = g * 255; data[i + 2] = b * 255; } im = sharp(data, { raw: { width: info.width, height: info.height, channels: 3 } }); }
  return im.webp({ quality: 84 }).toBuffer();
}
export const flat = (...cols) => sharp({ create: { width: 8, height: 8, channels: 3, background: { r: cols[0], g: cols[1], b: cols[2] } } }).png().toBuffer();

// ------------------------------------------------------------------ shapes of our own: { pos, uv, idx }, flat-lit edges where asked
/** A tube along points (each [x, y, z, radius]); `flatten` squashes it; its picture is one patch [u0, v0, u1, v1] of the body's. */
export function tube(pts, { sides = 10, patch = [0, 0, 1, 1], close = false, rough = 0, seed = 1, wraps = 2 } = {}) {
  const pos = [], uv = [], idx = [], R = rnd(seed), n = pts.length; let up = [0, 0, 1];
  for (let i = 0; i < n; i++) { const a = pts[close ? (i - 1 + n) % n : Math.max(0, i - 1)], b = pts[close ? (i + 1) % n : Math.min(n - 1, i + 1)], t = V.nrm(V.sub(b, a)); if (Math.abs(V.nrm(V.cross(t, up))[0] + 1) < 1e-9) up = [1, 0, 0]; let s = V.cross(t, up); if (V.len(s) < 0.05) s = V.cross(t, [1, 0, 0]); s = V.nrm(s); up = V.nrm(V.cross(s, t));
    for (let k = 0; k <= sides; k++) { const q = (k / sides) * Math.PI * 2, r = pts[i][3] * (1 + (rough ? (k === sides ? 0 : (R() - 0.5) * rough) : 0)); pos.push(V.add(pts[i].slice(0, 3), V.add(V.mul(s, Math.cos(q) * r), V.mul(up, Math.sin(q) * r)))); const u = Math.abs(((k / sides) * 2) % 2 - 1), v = Math.abs(((i / (n - 1)) * wraps) % 2 - 1); uv.push([patch[0] + (patch[2] - patch[0]) * u, patch[1] + (patch[3] - patch[1]) * v]); }
    if (rough) pos[pos.length - 1] = [...pos[pos.length - 1 - sides]]; }
  const m = close ? n : n - 1; for (let i = 0; i < m; i++) for (let k = 0; k < sides; k++) { const a = i * (sides + 1) + k, b = ((i + 1) % n) * (sides + 1) + k; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  return { pos, uv, idx };
}
export const rnd = (s) => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
/** A ball (or a boulder, with `rough`), `sq`: [x, y, z] stretch. */
export function ball(r, { sq = [1, 1, 1], rough = 0, seed = 3, seg = 14, patch = [0, 0, 1, 1], facet = false } = {}) {
  const R = rnd(seed), pos = [], uv = [], idx = [], N = []; for (let i = 0; i < 9; i++) N.push([V.nrm([R() - 0.5, R() - 0.5, R() - 0.5]), 0.72 + R() * 0.25]);
  for (let i = 0; i <= seg; i++) for (let k = 0; k <= seg * 1.5; k++) { const a = (i / seg) * Math.PI, b = (k / (seg * 1.5)) * Math.PI * 2, d = [Math.sin(a) * Math.cos(b), Math.cos(a), Math.sin(a) * Math.sin(b)]; let q = 1; if (rough) for (const [n, c] of N) { const h = d[0] * n[0] + d[1] * n[1] + d[2] * n[2]; if (h > c * (1 - rough * 0.4)) q = Math.min(q, (c * (1 - rough * 0.4)) / h); }
    pos.push([d[0] * r * q * sq[0], d[1] * r * q * sq[1], d[2] * r * q * sq[2]]); uv.push([patch[0] + (patch[2] - patch[0]) * Math.abs(((k / (seg * 1.5)) * 2) % 2 - 1), patch[1] + (patch[3] - patch[1]) * (i / seg)]); }
  const w = Math.floor(seg * 1.5) + 1; for (let i = 0; i < seg; i++) for (let k = 0; k < w - 1; k++) { const a = i * w + k, b = a + w; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  return facet ? sharpen({ pos, uv, idx }) : { pos, uv, idx };
}
/** Every triangle its own corners: hard edges, as cut stone and glass have. */
export const sharpen = (P) => { const pos = [], uv = [], idx = []; for (const i of P.idx) { idx.push(pos.length); pos.push(P.pos[i]); uv.push(P.uv[i]); } return { pos, uv, idx }; };
/** A cut shard: a long crystal or blade, point up. */
export const shard = (h, w, { sides = 5, seed = 1, patch = [0, 0, 1, 1], butt = 0.25, flatK = 1 } = {}) => { const R = rnd(seed), ring = (y, r) => Array.from({ length: sides }, (_, i) => { const a = (i / sides) * Math.PI * 2 + 0.3; return [Math.cos(a) * r * (0.8 + R() * 0.4), y, Math.sin(a) * r * flatK * (0.8 + R() * 0.4)]; }), A = ring(0, w * 0.55), B = ring(h * butt, w), pos = [...A, ...B, [0, h, 0], [0, -h * 0.04, 0]], idx = [], n = sides; for (let i = 0; i < n; i++) { const j = (i + 1) % n; idx.push(i, n + i, j, j, n + i, n + j, n + i, 2 * n, n + j, i, j, 2 * n + 1); } return sharpen({ pos, uv: pos.map((p, i) => [patch[0] + (patch[2] - patch[0]) * ((i % n) / n), patch[1] + (patch[3] - patch[1]) * (1 - p[1] / h)]), idx }); };
/** Shapes put together into one. */
export const join = (...S) => { const o = { pos: [], uv: [], idx: [] }; for (const s of S.flat()) { const b = o.pos.length; o.pos.push(...s.pos); o.uv.push(...s.uv); o.idx.push(...s.idx.map((i) => i + b)); } return o; };
/** A shape moved: scale (a number or [x, y, z]), then turned (degrees about x, y, z), then moved. */
export const put = (P, { at = [0, 0, 0], turn = [0, 0, 0], size = 1, from = [0, 0, 0] } = {}) => { const M = rotM(turn), s = Array.isArray(size) ? size : [size, size, size], mir = s[0] * s[1] * s[2] < 0; const f = (p) => V.add(rot(M, [(p[0] - from[0]) * s[0], (p[1] - from[1]) * s[1], (p[2] - from[2]) * s[2]]), at); const n = (p) => V.nrm(rot(M, [p[0] / s[0], p[1] / s[1], p[2] / s[2]])); return { ...P, pos: P.pos.map(f), nor: P.nor ? P.nor.map(n) : null, idx: mir ? P.idx.flatMap((_, i, a) => (i % 3 ? [] : [a[i], a[i + 2], a[i + 1]])) : P.idx }; };
const normals = (P) => { const n = P.pos.map(() => [0, 0, 0]); for (let i = 0; i < P.idx.length; i += 3) { const [a, b, c] = [P.idx[i], P.idx[i + 1], P.idx[i + 2]], f = V.cross(V.sub(P.pos[b], P.pos[a]), V.sub(P.pos[c], P.pos[a])); for (const q of [a, b, c]) n[q] = V.add(n[q], f); } return n.map(V.nrm); };

/**
 * A body being built. new Kit(await open('b_stillness')), then .bend(fn) to move its own skin, .drop(keep) to take some of it away, .hang(part, { bone | weights, tex, glow, rough, metal }) to put more on
 * it, .dye(opts), and .save(name).
 */
export class Kit {
  constructor(B) { this.B = B; this.keepIdx = [...B.idx]; this.parts = []; this.dyed = null; this.bones = B.bones; }
  bend(f) { this.B = { ...this.B, pos: this.B.pos.map((p, i) => f([...p], this.B.top[i], i)) }; return this; }
  /** (raw: a picture of its own in place of the dyed one) */
  drop(gone) { const g = this.B.pos.map((p, i) => gone(p, this.B.top[i], i)); this.keepIdx = this.keepIdx.flatMap((_, i, a) => (i % 3 ? [] : g[a[i]] && g[a[i + 1]] && g[a[i + 2]] ? [] : [a[i], a[i + 1], a[i + 2]])); return this; }
  dye(o) { this.dyed = o; return this; }
  /** bone: the one it hangs on (or follow: true: the bones its corners had in the body it came from; or skin: (p) => [[bone, share], ...]). */
  hang(P, o) { this.parts.push({ P, o }); return this; }
  async save(name, outdir = `${HERE}/assets/models`) {
    const { doc, prim, names, mat } = this.B, buf = doc.getRoot().listBuffers()[0], mesh = doc.getRoot().listMeshes()[0]; const need = new Set(this.keepIdx), map = new Map(); let c = 0; for (const i of need) map.set(i, c++);
    const acc = (arr, type, A) => doc.createAccessor().setType(type).setArray(new A(arr.flat())).setBuffer(buf);
    const order = [...need], B = this.B, nn = B.pos === cache.get(B.name).pos ? B.nor : normals(B);
    prim.setAttribute('POSITION', acc(order.map((i) => B.pos[i]), 'VEC3', Float32Array)).setAttribute('NORMAL', acc(order.map((i) => nn[i]), 'VEC3', Float32Array)).setAttribute('TEXCOORD_0', acc(order.map((i) => B.uv[i]), 'VEC2', Float32Array)).setAttribute('JOINTS_0', acc(order.map((i) => B.J[i]), 'VEC4', Uint16Array)).setAttribute('WEIGHTS_0', acc(order.map((i) => B.W[i]), 'VEC4', Float32Array));
    for (const s of prim.listSemantics()) if (!['POSITION', 'NORMAL', 'TEXCOORD_0', 'JOINTS_0', 'WEIGHTS_0'].includes(s)) prim.setAttribute(s, null);
    prim.setIndices(doc.createAccessor().setType('SCALAR').setArray(new Uint32Array(this.keepIdx.map((i) => map.get(i)))).setBuffer(buf));
    if (!this.keepIdx.length) mesh.removePrimitive(prim); // (nothing of the old body is left)
    if (mat) mat.setNormalTexture(null); if (this.raw) mat.getBaseColorTexture().setImage(new Uint8Array(this.raw)).setMimeType('image/webp'); else if (this.dyed && B.tex) mat.getBaseColorTexture().setImage(await dye(B.tex, this.dyed)).setMimeType('image/webp');
    const groups = new Map(); let n = 0; const at = (b) => { const k = names.indexOf(b); if (k < 0) throw new Error(`${name}: no bone ${b}`); return k; };
    for (const { P, o } of this.parts) { // (everything of one material is one piece to draw)
      const use = [...new Set(P.idx)], m2 = new Map(use.map((i, k) => [i, k])), nr = P.nor || normals(P), key = o.key || `${n++}`, G = groups.get(key) || { o, P, pos: [], nor: [], uv: [], J: [], W: [], idx: [] }; groups.set(key, G); const base = G.pos.length;
      for (const i of use) { let s = o.skin ? o.skin(P.pos[i], i) : o.follow ? P.W[i].map((w, q) => [P.names[P.J[i][q]], w]).filter(([b, w]) => w > 0 && names.includes(b)) : [[o.bone, 1]]; if (!s.length) s = [[o.bone || 'Spine02', 1]]; s = s.slice(0, 4); const t = s.reduce((a, [, w]) => a + w, 0) || 1, j = [0, 0, 0, 0], w = [0, 0, 0, 0]; s.forEach(([b, x], q) => { j[q] = at(b); w[q] = x / t; }); G.J.push(j); G.W.push(w); G.pos.push(P.pos[i]); G.nor.push(nr[i]); G.uv.push(P.uv[i]); }
      for (const i of P.idx) G.idx.push(base + m2.get(i));
    }
    for (const [key, { o, P, pos, nor, uv, J, W, idx }] of groups) {
      const img = o.tex || (P.tex ? await dye(P.tex, o.dye || { size: 512 }) : await flat(...(o.color || [128, 128, 128]))), T = doc.createTexture(key).setImage(new Uint8Array(img)).setMimeType(sniff(img)), M = doc.createMaterial(`kit_${key}`).setBaseColorTexture(T).setRoughnessFactor(o.rough ?? 0.85).setMetallicFactor(o.metal ?? 0).setDoubleSided(true); if (o.glow) M.setEmissiveFactor(o.glow).setEmissiveTexture(o.glowTex ? doc.createTexture(key + '_glow').setImage(new Uint8Array(o.glowTex)).setMimeType(sniff(o.glowTex)) : T);
      mesh.addPrimitive(doc.createPrimitive().setMaterial(M).setAttribute('POSITION', acc(pos, 'VEC3', Float32Array)).setAttribute('NORMAL', acc(nor, 'VEC3', Float32Array)).setAttribute('TEXCOORD_0', acc(uv, 'VEC2', Float32Array)).setAttribute('JOINTS_0', acc(J, 'VEC4', Uint16Array)).setAttribute('WEIGHTS_0', acc(W, 'VEC4', Float32Array)).setIndices(doc.createAccessor().setType('SCALAR').setArray(new Uint32Array(idx)).setBuffer(buf)));
    }
    const ys = [...(this.keepIdx.length ? order.map((i) => B.pos[i][1]) : []), ...[...groups.values()].flatMap((G) => G.pos.map((p) => p[1]))], tall = ys.reduce((a, b) => Math.max(a, b), -9) - ys.reduce((a, b) => Math.min(a, b), 9);
    await doc.transform(prune({ keepAttributes: false }), dedup(), textureCompress({ encoder: sharp, targetFormat: 'webp', quality: 82, resize: [1024, 1024] }), meshopt({ encoder: MeshoptEncoder, level: 'high' }));
    fs.mkdirSync(outdir, { recursive: true }); await io.write(`${outdir}/${name}.glb`, doc); cache.delete(B.name); // (the opened body was changed: open it again for the next)
    const kb = Math.round(fs.statSync(`${outdir}/${name}.glb`).size / 1024); console.log(name, kb + ' KB', 'stands', (tall / 2).toFixed(2), 'times as tall as the body in it'); return kb;
  }
}
const sniff = (b) => (b[0] === 0x89 ? 'image/png' : b[0] === 0xff ? 'image/jpeg' : 'image/webp');
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) (async () => { // (not awaited: the recipes import this file)
  const { RECIPES } = await import(pathToFileURL(process.env.RECIPES || path.join(HERE, 'tools/models/kitbash-recipes.mjs')).href), [who, out] = process.argv.slice(2);
  for (const k of who === 'all' ? Object.keys(RECIPES) : who.split(',')) { try { await RECIPES[k](out); } catch (e) { console.log('FAILED', k, e.stack.split('\n').slice(0, 4).join(' | ')); process.exitCode = 1; } }
})();
