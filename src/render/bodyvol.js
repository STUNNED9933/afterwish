// (1.23) The body as volumes, so nothing passes through it: each torso and thigh bone's own skin (the vertices that
// bone moves most, near its line: not the skirts and coat tails that hang off it), in that bone's own space, cut into
// slices along it, each slice's outline the convex hull of its vertices. Read once per model (in the bind pose, so
// it holds whatever the clips do), then asked each frame how deep a point is.
//
// rigged.js uses it to keep the arms and the weapons out of the body (an arm swinging through the hip, a blade pulled
// through the thigh as he stops, a reach across the chest to sheathe); tools/bodycheck uses it to find what still does.
import * as THREE from 'three';

export const SLICES = 6;
/** (the body checker turns the clearing off to see what it saves) */
export const clearing = { on: true };
const TORSO = /^(pelvis|hips?|waist|spine\d*)$/i;
const THIGH = /(^|_)(thigh|upleg)(twist\d*)?$/i; // (a thigh's twist bones carry much of its skin)

/** Convex hull (2D, monotone chain) of [[u, w], ...]. */
function hull(pts) {
  const p = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  if (p.length < 3) return p;
  const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lo = [], up = [];
  for (const q of p) { while (lo.length >= 2 && cross(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q); }
  for (let i = p.length - 1; i >= 0; i--) { const q = p[i]; while (up.length >= 2 && cross(up[up.length - 2], up[up.length - 1], q) <= 0) up.pop(); up.push(q); }
  return lo.slice(0, -1).concat(up.slice(0, -1));
}

/** How deep a 2D point is in a convex outline round its centre c: under 1 inside it, 0 at the centre. */
function depth2(poly, c, u, w) {
  if (poly.length < 3) return Infinity;
  const du = u - c[0], dw = w - c[1];
  if (Math.abs(du) + Math.abs(dw) < 1e-9) return 0;
  let s = Infinity;
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length];
    const eu = b[0] - a[0], ew = b[1] - a[1];
    const den = du * ew - dw * eu;
    if (Math.abs(den) < 1e-12) continue;
    const t = ((a[0] - c[0]) * ew - (a[1] - c[1]) * eu) / den;
    const k = ((a[0] - c[0]) * dw - (a[1] - c[1]) * du) / den;
    if (t > 0 && k >= -1e-6 && k <= 1 + 1e-6) s = Math.min(s, t);
  }
  return s === Infinity ? Infinity : 1 / s;
}

const shapes = new WeakMap(); // a model's scene -> its parts, by bone name (made once)

/** A model's body parts, in their bones' own spaces (made once per loaded model; any copy of it can use them). */
export function bodyShapes(scene) {
  if (shapes.has(scene)) return shapes.get(scene);
  const byBone = new Map();
  scene.updateMatrixWorld(true);
  scene.traverse((m) => {
    if (!m.isSkinnedMesh) return;
    const g = m.geometry, pos = g.attributes.position, si = g.attributes.skinIndex, sw = g.attributes.skinWeight;
    if (!pos || !si || !sw) return;
    const v = new THREE.Vector3();
    const step = Math.max(1, Math.floor(pos.count / 6000));
    for (let i = 0; i < pos.count; i += step) {
      let best = -1, bw = 0;
      for (let k = 0; k < 4; k++) { const w = sw.getComponent(i, k); if (w > bw) { bw = w; best = si.getComponent(i, k); } }
      const bone = m.skeleton.bones[best];
      if (!bone || bw < 0.35 || !(TORSO.test(bone.name) || THIGH.test(bone.name))) continue;
      v.fromBufferAttribute(pos, i).applyMatrix4(m.bindMatrix).applyMatrix4(m.skeleton.boneInverses[best]); // in the bone's own space
      if (!byBone.has(bone.name)) byBone.set(bone.name, { bone, pts: [] });
      byBone.get(bone.name).pts.push(v.clone());
    }
  });
  const out = [];
  for (const [name, { bone, pts: all }] of byBone) {
    if (all.length < 30) continue;
    const child = bone.children.find((c) => c.isBone);
    const axis = child && child.position.lengthSq() > 1e-10 ? child.position.clone().normalize() : new THREE.Vector3(0, 1, 0);
    const e1 = new THREE.Vector3(1, 0, 0);
    if (Math.abs(e1.dot(axis)) > 0.9) e1.set(0, 0, 1);
    e1.addScaledVector(axis, -e1.dot(axis)).normalize();
    const e2 = new THREE.Vector3().crossVectors(axis, e1);
    // the body, not what hangs off it: only the vertices within 1.6 times their middle distance from the bone's line
    const rad = (p) => Math.hypot(p.dot(e1), p.dot(e2));
    const rs = all.map(rad).sort((a, b) => a - b), rMid = rs[Math.floor(rs.length / 2)];
    const pts = all.filter((p) => rad(p) < 1.6 * rMid);
    const ts = pts.map((p) => p.dot(axis)).sort((a, b) => a - b);
    const t0 = ts[Math.floor(ts.length * 0.04)], t1 = ts[Math.floor(ts.length * 0.96)];
    if (!(t1 > t0)) continue;
    const slices = [];
    for (let s = 0; s < SLICES; s++) {
      const a = t0 + ((t1 - t0) * s) / SLICES, b = t0 + ((t1 - t0) * (s + 1)) / SLICES;
      const uv = pts.filter((p) => { const t = p.dot(axis); return t >= a && t < b; }).map((p) => [p.dot(e1), p.dot(e2)]);
      if (uv.length < 8) { slices.push(null); continue; }
      const poly = hull(uv);
      const c = poly.reduce((acc, q) => [acc[0] + q[0] / poly.length, acc[1] + q[1] / poly.length], [0, 0]);
      slices.push({ poly, c });
    }
    out.push({ name, axis, e1, e2, t0, t1, slices, part: TORSO.test(name) ? 'torso' : 'leg' });
  }
  shapes.set(scene, out);
  return out;
}

/** The parts on one copy of a model (its own bones), each able to say how deep a world point is in it. */
export function bodyOf(scene, root) {
  const vols = [];
  for (const sh of bodyShapes(scene)) {
    const bone = root.getObjectByName(sh.name);
    if (bone) vols.push({ ...sh, bone, inv: new THREE.Matrix4(), frame: -1 });
  }
  return vols;
}

const lp = new THREE.Vector3();
let frameNo = 0;
/** A new frame: the bones have moved (each part reads its bone again when next asked). */
export const nextFrame = () => { frameNo++; };
/** How deep a world point is in a part: under 1 inside its skin, 0 at its middle, Infinity outside its length. */
export function depthIn(vol, pW) {
  if (vol.frame !== frameNo) { vol.inv.copy(vol.bone.matrixWorld).invert(); vol.frame = frameNo; }
  lp.copy(pW).applyMatrix4(vol.inv);
  const t = lp.dot(vol.axis);
  if (t < vol.t0 || t >= vol.t1) return Infinity;
  const sl = vol.slices[Math.min(SLICES - 1, Math.floor(((t - vol.t0) / (vol.t1 - vol.t0)) * SLICES))];
  if (!sl) return Infinity;
  return depth2(sl.poly, sl.c, lp.dot(vol.e1), lp.dot(vol.e2));
}
/** The shallowest a point is in any part (Infinity: in none). */
export function depthAll(vols, pW) {
  let d = Infinity;
  for (const v of vols) { const x = depthIn(v, pW); if (x < d) d = x; }
  return d;
}
/** The world point on a part's line nearest a world point (to push away from). */
export function axisPoint(vol, pW, out) {
  depthIn(vol, pW); // (its bone, read for this frame)
  lp.copy(pW).applyMatrix4(vol.inv);
  const t = lp.dot(vol.axis);
  return out.copy(vol.axis).multiplyScalar(t).applyMatrix4(vol.bone.matrixWorld);
}
