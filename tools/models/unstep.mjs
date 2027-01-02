// (2.126.1) Takes the stairs out of a body's animation clips. An early tool had thinned the clips and filled the gaps again by HOLDING the last key instead of
// drawing a line to the next: a knee stood still for 70 to 130 ms and then turned 54 degrees in a thirtieth of a second, and every body the clips were copied to
// had it too (Ko Ko, 2 January 2027: "this walking animation is very bad"). The key a jump arrives at is a true one; the held ones before it are not. So the held
// keys go, a smooth curve is drawn through the true ones, and the clip is thinned again, properly.
//   NODE_PATH=... node tools/models/unstep.mjs [--check] a.glb b.glb ...     (in place; --check only counts)      MODE=start|mid|end (which end of a hold is true: start)
import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions'; import * as F from '@gltf-transform/functions'; import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer'; import fs from 'node:fs'; import { trueKeys } from './stairs.mjs';
await MeshoptDecoder.ready; await MeshoptEncoder.ready; const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });
const args = process.argv.slice(2), check = args.includes('--check'), MODE = process.env.MODE || 'start', FPS = 30;
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3], ang = (a, b) => 2 * Math.acos(Math.min(1, Math.abs(dot(a, b)))) * 57.2958, len = (a) => Math.hypot(...a);
/** A smooth curve through the keys (Catmull-Rom by component, on turns made to agree in sign; the loop closed if it is one), at FPS. */
function curve(T, V, loop, unit) {
  const n = T.length, k = V[0].length; if (unit) for (let i = 1; i < n; i++) if (dot(V[i - 1], V[i]) < 0) V[i] = V[i].map((x) => -x);
  const M = V.map((v, i) => v.map((_, c) => { let a = i - 1, b = i + 1, ta, tb, va, vb; if (a < 0) { if (!loop) return (V[1][c] - v[c]) / (T[1] - T[0]); a = n - 2; ta = T[a] - T[n - 1] + T[0]; } else ta = T[a]; if (b > n - 1) { if (!loop) return (v[c] - V[n - 2][c]) / (T[n - 1] - T[n - 2]); b = 1; tb = T[1] - T[0] + T[n - 1]; } else tb = T[b]; const sg = unit && dot(V[a], v) < 0 ? -1 : 1, sh = unit && dot(V[b], v) < 0 ? -1 : 1; va = V[a][c] * sg; vb = V[b][c] * sh; const s0 = (v[c] - va) / (T[i] - ta), s1 = (vb - v[c]) / (tb - T[i]); if (!(Number.isFinite(s0) && Number.isFinite(s1))) return 0; const h0 = T[i] - ta, h1 = tb - T[i], m = (s0 * h1 + s1 * h0) / (h0 + h1); return s0 * s1 <= 0 ? m * 0.25 : Math.sign(m) * Math.min(Math.abs(m), 3 * Math.min(Math.abs(s0), Math.abs(s1))); }));
  const end = T[n - 1], N = Math.max(1, Math.round((end - T[0]) * FPS)), t = [], out = []; let i = 0;
  for (let f = 0; f <= N; f++) { const x = f === N ? end : T[0] + ((end - T[0]) * f) / N; while (i < n - 2 && T[i + 1] < x) i++; const h = T[i + 1] - T[i], u = (x - T[i]) / h, a = (1 + 2 * u) * (1 - u) ** 2, b = u * (1 - u) ** 2, c = u * u * (3 - 2 * u), d = u * u * (u - 1); let v = V[i].map((p, q) => a * p + b * h * M[i][q] + c * V[i + 1][q] + d * h * M[i + 1][q]); if (unit) { const l = len(v); v = v.map((p) => p / l); } t.push(x); out.push(v); }
  return { t, out, k };
}
/** Thinned again: a key goes only if the line between its neighbours that stay passes within `tol` of it. */
function thin(t, V, dist, tol, unit) {
  const keep = [0]; let a = 0; const at = (i, j, x) => { const u = (t[x] - t[i]) / (t[j] - t[i]), s = unit && dot(V[i], V[j]) < 0 ? -1 : 1; let v = V[i].map((p, q) => p + (V[j][q] * s - p) * u); if (unit) { const l = len(v); v = v.map((p) => p / l); } return v; };
  for (let j = 2; j < t.length; j++) { let ok = true; for (let x = a + 1; x < j && ok; x++) if (dist(at(a, j, x), V[x]) > tol) ok = false; if (!ok) { keep.push(j - 1); a = j - 1; } } if (t.length > 1) keep.push(t.length - 1); return keep;
}
const euc = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
for (const f of args.filter((a) => !a.startsWith('--'))) {
  const doc = await io.read(f), buf = doc.getRoot().listBuffers()[0], R = [], was = fs.statSync(f).size; let fixed = 0, clips = 0;
  for (const a of doc.getRoot().listAnimations()) {
    if (a.getName() === 'gait_Walk') continue; let held = 0, all = 0; const S = []; 
    for (const c of a.listChannels()) { const s = c.getSampler(), p = c.getTargetPath(), o = s.getOutput(); if (!o || (p !== 'rotation' && p !== 'translation') || s.getInterpolation() !== 'LINEAR' || o.getCount() < 3) continue; const T = [], V = []; for (let i = 0; i < o.getCount(); i++) { T.push(s.getInput().getScalar(i)); V.push(o.getElement(i, [])); } const rot = p === 'rotation'; if (rot) for (let i = 0; i < V.length; i++) { const l = len(V[i]) || 1; V[i] = V[i].map((x) => x / l); } let span = 1; if (!rot) { const q = [0, 1, 2].map((k) => Math.max(...V.map((v) => v[k])) - Math.min(...V.map((v) => v[k]))); span = Math.hypot(...q); if (span < 1e-6) continue; } const D = rot ? ang : (x, y) => euc(x, y) / span; const K = trueKeys(T, V, D, rot ? 1.0 : 0.012, rot ? 2.2 : 0.04, MODE, /run|jog|dash/i.test(a.getName()) ? 0.4 : undefined /* (nobody stands still in the middle of a run) */); held += K.held; all += T.length; S.push({ s, rot, T, V, K, D, span }); }
    if (held < all * 0.04 || all < 30) continue; clips++; fixed += held; R.push(`${a.getName()} ${((100 * held) / all).toFixed(0)}%`); if (check) continue;
    for (const { s, rot, T, V, K, D } of S) { const t = T.filter((_, i) => K.keep[i]), v = V.filter((_, i) => K.keep[i]); if (t.length < 2) continue; const loop = D(v[0], v[v.length - 1]) < (rot ? 3 : 0.06), C = curve(t, v.map((x) => [...x]), loop, rot), k = thin(C.t, C.out, D, rot ? 0.25 : 0.004, rot);
      const In = doc.createAccessor().setType('SCALAR').setArray(new Float32Array(k.map((i) => C.t[i]))).setBuffer(buf); let arr, norm = false; if (rot) { arr = new Int16Array(k.length * 4); norm = true; k.forEach((i, x) => C.out[i].forEach((q, y) => { arr[x * 4 + y] = Math.round(Math.max(-1, Math.min(1, q)) * 32767); })); } else { arr = new Float32Array(k.length * 3); k.forEach((i, x) => C.out[i].forEach((q, y) => { arr[x * 3 + y] = q; })); }
      s.setInput(In).setOutput(doc.createAccessor().setType(rot ? 'VEC4' : 'VEC3').setArray(arr).setNormalized(norm).setBuffer(buf)); }
  }
  if (clips && !check) { await doc.transform(F.dedup({ propertyTypes: ['Accessor'] }), F.prune({ keepLeaves: true, keepAttributes: true, keepExtras: true })); await io.write(f, doc); }
  console.log(f.split('/').pop().padEnd(26), clips, 'clips', fixed, 'held keys', check ? '' : `${(was / 1024).toFixed(0)} -> ${(fs.statSync(f).size / 1024).toFixed(0)} KB`, process.env.SHOW ? R.join(', ') : '');
}
