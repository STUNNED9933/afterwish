// node tools/models/reskin-torso.mjs in.glb out.glb [inflate]: the torso skinned to the spine (it was on the upper arms, the head and even the
// thighs, so it caved in whenever the arms moved). Bind-pose joint heights set the spine blend; the shoulders take the
// clavicles; the arms, neck, head and hips keep their own weights (faded in at the edges).
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dequantize, quantize, reorder } from '@gltf-transform/functions';
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';
await MeshoptDecoder.ready; await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });
const [src, dst, inflS] = process.argv.slice(2);
const infl = +(inflS || 0);
const doc = await io.read(src);
await doc.transform(dequantize());
const sk = doc.getRoot().listSkins()[0], ibm = sk.getInverseBindMatrices();
const names = sk.listJoints().map((j) => j.getName());
const inv = (m) => { const [a,b,c,,d,e,f,,g,h,i,,x,y,z] = m; const A=e*i-f*h, B=-(d*i-f*g), C=d*h-e*g, det=a*A+b*B+c*C; const r=[A,-(b*i-c*h),b*f-c*e,B,a*i-c*g,-(a*f-c*d),C,-(a*h-b*g),a*e-b*d].map(v=>v/det); return [-(r[0]*x+r[3]*y+r[6]*z), -(r[1]*x+r[4]*y+r[7]*z), -(r[2]*x+r[5]*y+r[8]*z)]; };
const J = {}; const mm = [];
for (const n of ['Waist', 'Spine01', 'Spine02', 'NeckTwist01', 'L_Clavicle', 'R_Clavicle', 'L_Upperarm', 'R_Upperarm']) { const k = names.indexOf(n); ibm.getElement(k, mm); J[n] = { k, p: inv(mm) }; }
const sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const cz = J.Spine02.p[2];
const r = (Math.abs(J.L_Upperarm.p[2] - cz) + Math.abs(J.R_Upperarm.p[2] - cz)) / 2;
const yW = J.Waist.p[1], y1 = J.Spine01.p[1], y2 = J.Spine02.p[1], yN = J.NeckTwist01.p[1];
const side = (dz) => (Math.sign(J.L_Upperarm.p[2] - cz) === Math.sign(dz) ? 'L' : 'R');
const ideal = (y, dz) => {
  const w = {};
  if (y < y1) { const t = sm(yW, y1, y); w.Waist = 1 - t; w.Spine01 = t; }
  else if (y < y2) { const t = (y - y1) / (y2 - y1); w.Spine01 = 1 - t; w.Spine02 = t; }
  else { w.Spine02 = 1; }
  const c = 0.75 * sm(0.3 * r, 0.95 * r, Math.abs(dz)) * sm(y2 + 0.3 * (yN - y2), yN, y); // the shoulders ride the clavicles
  if (c > 0) { for (const k in w) w[k] *= 1 - c; w[side(dz) + '_Clavicle'] = c; }
  return w;
};
let changed = 0;
for (const m of doc.getRoot().listMeshes()) for (const p of m.listPrimitives()) {
  const P = p.getAttribute('POSITION'), N = p.getAttribute('NORMAL'), JA = p.getAttribute('JOINTS_0'), WA = p.getAttribute('WEIGHTS_0');
  if (!JA || !WA) continue;
  const a = [], n = [], j = [], w = [];
  for (let i = 0; i < P.getCount(); i++) {
    P.getElement(i, a);
    const y = a[1], dz = a[2] - cz;
    const f = sm(yW - 0.01, yW + 0.05, y) * (1 - sm(yN - 0.02, yN + 0.04, y)) * (1 - sm(0.72 * r, 1.02 * r, Math.abs(dz)));
    if (f <= 0.001) continue;
    JA.getElement(i, j); WA.getElement(i, w);
    const mix = {};
    for (let c = 0; c < 4; c++) if (w[c] > 0) mix[j[c]] = (mix[j[c]] || 0) + w[c] * (1 - f);
    for (const [nm, v] of Object.entries(ideal(y, dz))) mix[J[nm].k] = (mix[J[nm].k] || 0) + v * f;
    const top = Object.entries(mix).sort((x, y2_) => y2_[1] - x[1]).slice(0, 4);
    const s = top.reduce((q, e) => q + e[1], 0);
    const jj = [0, 0, 0, 0], ww = [0, 0, 0, 0];
    top.forEach(([k, v], c) => { jj[c] = +k; ww[c] = v / s; });
    JA.setElement(i, jj); WA.setElement(i, ww); changed++;
    if (infl && N) { N.getElement(i, n); const o = infl * f * sm(yW, y1, y) * (1 - sm(yN - 0.06, yN, y)); P.setElement(i, [a[0] + n[0] * o, a[1] + n[1] * o, a[2] + n[2] * o]); }
  }
}
console.log('reskinned', changed, 'vertices; shoulder r', r.toFixed(3), 'y', [yW, y1, y2, yN].map((v) => v.toFixed(3)).join(' '));
await doc.transform(reorder({ encoder: MeshoptEncoder }), quantize());
await io.write(dst, doc);
