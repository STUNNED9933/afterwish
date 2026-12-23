// (23 Dec) Lays a body built by tools/models/kit/folk.py on one of the town bodies' own skeletons, so it stands, walks and
// talks with that body's clips: each part is carried from the pose it was built in to the donor's, bone by bone, and
// skinned to the donor's bones of the same place. No picture: the colours are in the corners.
//   node tools/models/rig-folk.mjs <in.json> <donor> <name>      writes assets/models/<name>.glb
// Needs the glTF-Transform modules (GT=<folder with node_modules>, default /tmp/work/gt): not a game dependency.
import fs from 'node:fs';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
const req = createRequire((process.env.GT || '/tmp/work/gt') + '/x.js'), imp = (m) => import(pathToFileURL(req.resolve(m)).href);
const { NodeIO } = await imp('@gltf-transform/core'), { ALL_EXTENSIONS } = await imp('@gltf-transform/extensions'), F = await imp('@gltf-transform/functions'), { MeshoptEncoder, MeshoptDecoder } = await imp('meshoptimizer');
await MeshoptEncoder.ready; await MeshoptDecoder.ready;
const [src, donor, name] = process.argv.slice(2), root = new URL('../../', import.meta.url), J = JSON.parse(fs.readFileSync(src));
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });
const doc = await io.read(new URL(`assets/models/${donor}.glb`, root).pathname);
await doc.transform(F.dequantize());
const R = doc.getRoot(), skin = R.listSkins()[0], ib = skin.getInverseBindMatrices(), joints = skin.listJoints(), node = R.listNodes().find((n) => n.getMesh());
const at = {}; joints.forEach((j, i) => { const m = ib.getElement(i, []), s2 = m[0] ** 2 + m[1] ** 2 + m[2] ** 2; at[j.getName()] = [0, 1, 2].map((k) => -(m[4 * k] * m[12] + m[4 * k + 1] * m[13] + m[4 * k + 2] * m[14]) / s2); });
const idx = Object.fromEntries(joints.map((j, i) => [j.getName(), i]));
const sub = (a, b) => a.map((x, k) => x - b[k]), add = (a, b) => a.map((x, k) => x + b[k]), mul = (a, s) => a.map((x) => x * s), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = (a) => Math.hypot(...a), unit = (a) => mul(a, 1 / len(a)), cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
// the kit's axes (X its left, -Y front, Z up) to the game's bodies (+X front, +Y up, -Z its left)
const turn = (p) => [-p[1], p[2], -p[0]];
const S = (at._h = 2) / J.height; // these bodies are 2 units tall, their feet at -1
const M = (x, y, z) => turn([x, y, z]).map((v) => v * S), WB = J.wide || 1; // (WB: the built body's own breadth)
// where each bone starts and points in the body as built
const own = { hips: [M(0, 0, .93), M(0, 0, 1.03)], spine: [M(0, 0, 1.03), M(0, 0, 1.18)], chest: [M(0, 0, 1.18), M(0, .005, 1.45)], neck: [M(0, .005, 1.45), M(0, 0, 1.53)], head: [M(0, 0, 1.53), M(0, 0, 1.74)] };
for (const [s, k] of [['.L', 1], ['.R', -1]]) Object.assign(own, { ['upperarm' + s]: [M(k * .165, 0, 1.385), M(k * .262, .012, 1.13)], ['forearm' + s]: [M(k * .262, .012, 1.13), M(k * .33, -.03, .905)], ['hand' + s]: [M(k * .33, -.03, .905), M(k * .352, -.04, .83)], ['thigh' + s]: [M(k * .088, 0, .9), M(k * .099, -.008, .49)], ['shin' + s]: [M(k * .099, -.008, .49), M(k * .108, .012, .1)], ['foot' + s]: [M(k * .108, .012, .1), M(k * .125, -.15, .03)] });
// where it is to be carried: a turn (from the bone's own direction to the donor's), a stretch along the bone, and a place
for (const b in own) if (b !== 'head') own[b] = own[b].map(([x, y, z]) => [x * WB, y, z * WB]);
const floor = -1, X = {}, chain = (a, b, stretch = 1) => ({ a, b, stretch });
const body = [at.Hip[0], 0, (at.L_Thigh[2] + at.R_Thigh[2]) / 2];
const lift = (y) => [body[0], floor + y * S, body[2]];
// trunk and legs keep the built body's own heights, so clothes fit; the arms take the donor's angle at the shoulder
X.hips = X.spine = X.chest = X.neck = X.head = { q: [[1, 0, 0], [0, 1, 0], [0, 0, 1]], from: [0, 0, 0], to: [body[0], floor, body[2]] };
const rot = (u, v) => { const c = cross(u, v), d = dot(u, v), k = 1 / (1 + d); return [[c[0] * c[0] * k + d, c[0] * c[1] * k - c[2], c[0] * c[2] * k + c[1]], [c[1] * c[0] * k + c[2], c[1] * c[1] * k + d, c[1] * c[2] * k - c[0]], [c[2] * c[0] * k - c[1], c[2] * c[1] * k + c[0], c[2] * c[2] * k + d]]; };
const app = (m, v) => m.map((r) => dot(r, v)), place = (x, p) => add(app(x.q, sub(p, x.from)), x.to);
for (const s of ['L', 'R']) {
  const k = '.' + s, D = (a, b) => unit(sub(at[`${s}_${b}`], at[`${s}_${a}`]));
  let p = place(X.chest, own['upperarm' + k][0]);
  for (const [bone, a, b] of [['upperarm', 'Upperarm', 'Forearm'], ['forearm', 'Forearm', 'Hand']]) { const O = own[bone + k]; X[bone + k] = { q: rot(unit(sub(O[1], O[0])), D(a, b)), from: O[0], to: p }; p = place(X[bone + k], O[1]); }
  X['hand' + k] = { ...X['forearm' + k], from: own['hand' + k][0], to: p };
  // the legs stand as far apart as the donor's do (seen from the front; its own ankle joints lie behind the heels, so not from the side)
  p = place(X.hips, own['thigh' + k][0]);
  for (const [bone, a, b] of [['thigh', 'Thigh', 'Calf'], ['shin', 'Calf', 'Foot']]) { const O = own[bone + k], v = sub(O[1], O[0]), d = sub(at[`${s}_${b}`], at[`${s}_${a}`]); X[bone + k] = { q: rot(unit(v), unit([v[0], v[1], (d[2] / Math.abs(d[1])) * Math.abs(v[1])])), from: O[0], to: p }; p = place(X[bone + k], O[1]); }
  X['foot' + k] = { ...X.hips, from: own['foot' + k][0], to: [p[0], floor + (own['foot' + k][0][1]), p[2]] };
}
// and the donor's joints are moved to this body's (only where the skin hangs from: the clips turn them as before)
const T = { hips: 'Pelvis', spine: 'Spine01', chest: 'Spine02', neck: 'NeckTwist01', head: 'Head' };
for (const s of ['L', 'R']) Object.assign(T, { ['upperarm.' + s]: s + '_Upperarm', ['forearm.' + s]: s + '_Forearm', ['hand.' + s]: s + '_Hand', ['thigh.' + s]: s + '_Thigh', ['shin.' + s]: s + '_Calf', ['foot.' + s]: s + '_Foot' });
const names = J.bones, JX = names.map((b) => X[b]), JI = names.map((b) => idx[T[b]]);
// the joint each part turns about is the donor's: slide the part so its own joint sits there, or its bends would tear
const slide = {}; for (const b of names) slide[b] = sub(at[T[b]], place(X[b], own[b][0]));
const HOLD = new Set((process.env.HOLD || 'hips,spine,chest,neck,head').split(','));
const arrays = [], buffer = R.listBuffers()[0], acc = (type, arr) => doc.createAccessor().setType(type).setArray(arr).setBuffer(buffer);
const mesh = doc.createMesh(name);
let lo = 1e9;
for (const [mn, P] of Object.entries(J.prims)) {
  const n = P.p.length / 3, pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Uint8Array(n * 4), jt = new Uint8Array(n * 4), wt = new Float32Array(P.w);
  for (let i = 0; i < n; i++) {
    const p = M(P.p[i * 3], P.p[i * 3 + 1], P.p[i * 3 + 2]), q = turn(P.n.slice(i * 3, i * 3 + 3)); let A = [0, 0, 0], B = [0, 0, 0];
    for (let k = 0; k < 4; k++) { const w = P.w[i * 4 + k]; if (!w) continue; const j = P.j[i * 4 + k]; A = add(A, mul(place(JX[j], p), w)); B = add(B, mul(app(JX[j].q, q), w)); jt[i * 4 + k] = JI[j]; }
    pos.set(A, i * 3); nor.set(unit(B), i * 3); lo = Math.min(lo, A[1]);
    for (let k = 0; k < 3; k++) col[i * 4 + k] = Math.round(255 * Math.min(1, Math.max(0, P.c[i * 3 + k]))); col[i * 4 + 3] = 255;
  }
  const mt = J.mats.find((m) => m.name === mn), mat = doc.createMaterial(mn).setBaseColorFactor([1, 1, 1, 1]).setMetallicFactor(mt.metal).setRoughnessFactor(mt.rough);
  mesh.addPrimitive(doc.createPrimitive().setMaterial(mat).setIndices(acc('SCALAR', new Uint32Array(P.i))).setAttribute('POSITION', acc('VEC3', pos)).setAttribute('NORMAL', acc('VEC3', nor)).setAttribute('COLOR_0', acc('VEC4', col).setNormalized(true)).setAttribute('JOINTS_0', acc('VEC4', jt)).setAttribute('WEIGHTS_0', acc('VEC4', wt)));
}
// the skeleton fitted to the body: each joint's rest place moved to this body's joint, its turn kept, so every clip (which
// only turns the joints, and moves the hips) works on it
{
  const want = {}; for (const b of names) want[T[b]] = place(X[b], own[b][0]);
  want.Hip = want.Waist = want.Pelvis;
  for (const s of ['L', 'R']) { const b = 'foot.' + s; want[s + '_ToeBase'] = place(X[b], own[b][1]); want[s + '_Clavicle'] = add(want.Spine02, mul(sub(want[s + '_Upperarm'], want.Spine02), 0.2)); want[s + '_Clavicle'][1] = want[s + '_Upperarm'][1] - 0.02;
    for (const [a, c] of [['Upperarm', 'Forearm'], ['Forearm', 'Hand'], ['Thigh', 'Calf'], ['Calf', 'Foot']]) for (const [t, k] of [['Twist01', 0.33], ['Twist02', 0.66]]) want[`${s}_${a}${t}`] = add(want[`${s}_${a}`], mul(sub(want[`${s}_${c}`], want[`${s}_${a}`]), k)); }
  want.NeckTwist02 = mul(add(want.NeckTwist01, want.Head), 0.5); want.Root = at.Root;
  // world rest matrices of the donor's bind pose (inverse of the inverse bind), with the new places
  const inv = (m) => { const s2 = m[0] ** 2 + m[1] ** 2 + m[2] ** 2, r = []; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) r[i * 4 + j] = m[j * 4 + i] / s2; r[3] = r[7] = r[11] = 0; r[15] = 1; for (let k = 0; k < 3; k++) r[12 + k] = -(m[12] * r[k] + m[13] * r[4 + k] + m[14] * r[8 + k]); return r; };
  const mm = (a, b) => { const o = Array(16).fill(0); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) o[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k]; return o; };
  const parent = new Map(); for (const n of R.listNodes()) for (const c of n.listChildren()) parent.set(c, n);
  const oldW = new Map(), newW = new Map(); joints.forEach((j, i) => { const w = inv(ib.getElement(i, [])); oldW.set(j, w); const v = w.slice(), p = want[j.getName()]; if (p) for (let k = 0; k < 3; k++) v[12 + k] = p[k]; else console.warn('no place for', j.getName()); newW.set(j, v); });
  const moved = new Map();
  joints.forEach((j, i) => {
    const p = parent.get(j); ib.setElement(i, inv(newW.get(j)));
    if (!oldW.has(p)) return;
    const a = mm(inv(oldW.get(p)), oldW.get(j)), b = mm(inv(newW.get(p)), newW.get(j)), t0 = j.getTranslation();
    // the clips' own resting place for the joint (t0) differs a little from the bind pose: keep the difference
    const d = [0, 1, 2].map((k) => b[12 + k] - a[12 + k]); moved.set(j, d); j.setTranslation(add(t0, d));
  });
  for (const an of R.listAnimations()) for (const ch of an.listChannels()) if (ch.getTargetPath() === 'translation' && moved.has(ch.getTargetNode())) { const o = ch.getSampler().getOutput(); if (o.moved) continue; o.moved = 1; const d = moved.get(ch.getTargetNode()), v = []; for (let i = 0; i < o.getCount(); i++) o.setElement(i, add(o.getElement(i, v), d)); }
}
for (const p of node.getMesh().listPrimitives()) p.dispose();
const oldMesh = node.getMesh(); node.setMesh(mesh); oldMesh.dispose();
for (const t of R.listTextures()) t.dispose();
await doc.transform(F.weld(), F.prune(), F.resample(), F.meshopt({ encoder: MeshoptEncoder, level: 'high', quantizePosition: 13, quantizeNormal: 8, quantizeColor: 8 }));
const out = new URL(`assets/models/${name}.glb`, root); await io.write(out.pathname, doc);
console.log(name, 'on', donor, Math.round(fs.statSync(out).size / 1024) + ' KB', Object.values(J.prims).reduce((a, p) => a + p.i.length / 3, 0) + ' triangles', 'lowest', lo.toFixed(3));
