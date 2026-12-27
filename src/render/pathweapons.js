// (2.77.5) What the Mender's paths fight with, made here (no download, no generator), as bellstaff.js is. Ko Ko, 28 December 2026: "Dawnwing also should use a spear just like her character portrait (currently
// holding a stick with a bell, soulstitcher also needs a more appropriate weapon)". The spear is the one in her portrait: a long leaf of golden glass, two small wings where it meets a white shaft. The needle is
// the Soulstitcher's own trade made as long as she is: bright steel, an eye with red thread through it, and the thread wound down the grip.
import * as THREE from 'three';
const Z = (geo) => geo.rotateX(Math.PI / 2); // (what is made standing up lies along +Z, from the grip at the origin)
/** A blade with a ridge down each face: half its outline (out from the middle, along +Z), `t` thick at the ridge. */
function blade(P, t) {
  const v = [], ix = [], n = P.length; for (const [w, z] of P) v.push(-w, 0, z, 0, t * Math.min(1, w * 14), z, w, 0, z, 0, -t * Math.min(1, w * 14), z);
  for (let i = 0; i < n - 1; i++) for (let k = 0; k < 4; k++) { const a = i * 4 + k, b = i * 4 + ((k + 1) % 4), c = a + 4, d = b + 4; ix.push(a, c, b, b, c, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setIndex(ix); const f = g.toNonIndexed(); f.computeVertexNormals(); return f; // (flat faces: a cut edge)
}
const feather = (len, w) => { const s = new THREE.Shape(); s.moveTo(0, 0); s.bezierCurveTo(len * 0.25, w, len * 0.75, w * 0.9, len, w * 0.1); s.bezierCurveTo(len * 0.7, -w * 0.35, len * 0.25, -w * 0.3, 0, 0); return new THREE.ExtrudeGeometry(s, { depth: 0.008, bevelEnabled: true, bevelThickness: 0.005, bevelSize: 0.006, bevelSegments: 1, curveSegments: 7 }).translate(0, 0, -0.004); };
const mat = (o) => new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, ...o });
function build(scale, fill) {
  const g = new THREE.Group(), g0 = new THREE.Group(), mats = []; g0.scale.setScalar(1 / scale); g.add(g0);
  const add = (geo, m, at, rot) => { const o = new THREE.Mesh(geo, m); if (at) o.position.set(...at); if (rot) o.rotation.set(...rot); o.castShadow = true; g0.add(o); if (!mats.includes(m)) mats.push(m); return o; };
  g.userData.lit = fill(add); g.userData.mats = mats; return g;
}
export const SPEAR = { length: 2.5, grip: 0.42 }, NEEDLE = { length: 1.9, grip: 0.34 };
export function dawnSpear(scale = 1) {
  return build(scale, (add) => {
    const white = mat({ color: 0xf4eee2, roughness: 0.42, metalness: 0.15, emissive: 0x4a3c20, emissiveIntensity: 0.25 }), gold = mat({ color: 0xf0b848, roughness: 0.26, metalness: 0.9, emissive: 0x8a5208, emissiveIntensity: 0.5 }), glass = mat({ color: 0xffe9b0, roughness: 0.12, metalness: 0.35, emissive: 0xffb428, emissiveIntensity: 1.15 }), leather = mat({ color: 0x6a4426, roughness: 0.85 });
    const lo = -SPEAR.length * SPEAR.grip, hi = lo + SPEAR.length, neck = hi - 0.62;
    add(Z(new THREE.CylinderGeometry(0.021, 0.025, neck - lo - 0.1, 12)), white, [0, 0, (neck + lo + 0.1) / 2]);
    add(Z(new THREE.CylinderGeometry(0.029, 0.029, 0.36, 12)), leather, [0, 0, 0]);
    for (const z of [-0.2, 0.2, neck - 0.3, neck - 0.08, lo + 0.26]) add(Z(new THREE.CylinderGeometry(0.035, 0.035, 0.03, 14)), gold, [0, 0, z]);
    add(Z(new THREE.CylinderGeometry(0.05, 0.028, 0.13, 8)), gold, [0, 0, neck - 0.01]);
    add(blade([[0.024, 0], [0.05, 0.05], [0.088, 0.17], [0.078, 0.31], [0.046, 0.48], [0, 0.62]], 0.03), glass, [0, 0, neck + 0.04]);
    add(blade([[0.024, 0], [0.036, 0.06], [0.022, 0.18], [0, 0.26]], 0.02), gold, [0, 0, lo + 0.2], [0, Math.PI, 0]); // (the foot is a point too)
    for (const s of [1, -1]) [[0.27, 0.05, 1.12], [0.23, 0.045, 0.78], [0.17, 0.038, 0.45]].forEach(([L, w, a]) => { const f = add(feather(L, w), gold, [0, 0, neck - 0.02]); f.rotation.set(Math.PI / 2, 0, 0); f.rotation.order = 'YXZ'; f.quaternion.setFromEuler(new THREE.Euler(0, 0, 0)); const m = new THREE.Matrix4().makeBasis(new THREE.Vector3(s * Math.cos(a), 0, Math.sin(a)), new THREE.Vector3(-s * Math.sin(a), 0, Math.cos(a)), new THREE.Vector3(0, -s, 0)); f.quaternion.setFromRotationMatrix(m); });
    return [glass];
  });
}
export function greatNeedle(scale = 1) {
  return build(scale, (add) => {
    const steel = mat({ color: 0xdfe4ee, roughness: 0.18, metalness: 0.95, emissive: 0x2a3040, emissiveIntensity: 0.4 }), silk = mat({ color: 0xc81e3c, roughness: 0.6, emissive: 0x8a0a20, emissiveIntensity: 0.55 }), dark = mat({ color: 0x2a2230, roughness: 0.5, metalness: 0.5 });
    const lo = -NEEDLE.length * NEEDLE.grip, hi = lo + NEEDLE.length;
    add(Z(new THREE.LatheGeometry([[0, 0], [0.02, 0.01], [0.027, 0.2], [0.026, 0.9], [0.018, NEEDLE.length - 0.5], [0.0005, NEEDLE.length - 0.24]].map(([x, y]) => new THREE.Vector2(x, y)), 14)), steel, [0, 0, lo + 0.24]);
    { const s = new THREE.Shape(); s.absellipse(0, 0, 0.052, 0.15, 0, Math.PI * 2); const h = new THREE.Path(); h.absellipse(0, 0, 0.026, 0.105, 0, Math.PI * 2, true); s.holes.push(h); add(new THREE.ExtrudeGeometry(s, { depth: 0.022, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.008, bevelSegments: 2, curveSegments: 20 }).translate(0, 0, -0.011).rotateX(Math.PI / 2), steel, [0, 0, lo + 0.14]); } // the eye
    const turns = 15, pts = []; for (let i = 0; i <= turns * 12; i++) { const a = (i / 12) * Math.PI * 2, z = -0.2 + (0.42 * i) / (turns * 12); pts.push(new THREE.Vector3(Math.cos(a) * 0.033, Math.sin(a) * 0.033, z)); }
    add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 260, 0.0135, 5), silk); // the thread, wound for a grip
    for (const z of [-0.22, 0.24]) add(Z(new THREE.CylinderGeometry(0.04, 0.04, 0.026, 14)), dark, [0, 0, z]);
    for (const [x, d] of [[0.09, 0.5], [-0.05, 0.36]]) add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0, 0, lo + 0.14], [x * 0.7, 0.02, lo + 0.02], [x, 0, lo - d * 0.5], [x * 0.5, -0.03, lo - d]].map((p) => new THREE.Vector3(...p))), 18, 0.008, 5), silk); // and what is left of it, hanging from the eye
    void hi; return [silk];
  });
}
