// The Mender's bell-staff, made here (no download, no generator): an ash shaft bound in bronze, its head bent over into a crook with a bronze bell hung in it, and the bell on its own, which
// her skills throw and hang (render/menderfx.js).
import * as THREE from 'three';

let M = null;
const mats = () => M || (M = {
  bronze: new THREE.MeshStandardMaterial({ color: 0xc98a3a, metalness: 0.85, roughness: 0.3, emissive: 0x6a3a08, emissiveIntensity: 0.6, side: THREE.DoubleSide }),
  iron: new THREE.MeshStandardMaterial({ color: 0x3a3238, metalness: 0.7, roughness: 0.5 }),
  wood: new THREE.MeshStandardMaterial({ color: 0x8a6240, metalness: 0, roughness: 0.75, emissive: 0x1c1008, emissiveIntensity: 0.6 }),
  glass: new THREE.MeshStandardMaterial({ color: 0xffe2a0, emissive: 0xffc860, emissiveIntensity: 1.6, roughness: 0.4 }),
});
export const bellMats = () => { const m = mats(); for (const k in m) m[k].userData.shared = true; return m; };

let bellGeo = null, lipGeo = null;
/** A bell of bronze, its lip at y = 0, one metre high. */
export function bellMesh() {
  const m = bellMats();
  if (!bellGeo) {
    const P = [[0, 1], [0.12, 0.985], [0.2, 0.93], [0.25, 0.8], [0.28, 0.6], [0.33, 0.36], [0.42, 0.14], [0.5, 0.02], [0.5, 0], [0.45, 0.01], [0.36, 0.16], [0.27, 0.4]].map(([x, y]) => new THREE.Vector2(x, y));
    bellGeo = new THREE.LatheGeometry(P, 28); lipGeo = new THREE.TorusGeometry(0.12, 0.035, 8, 16).translate(0, 1.08, 0);
    bellGeo.userData.keep = lipGeo.userData.keep = true;
  }
  const g = new THREE.Group(), body = new THREE.Mesh(bellGeo, m.bronze), ring = new THREE.Mesh(lipGeo, m.bronze), clap = new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 8), m.iron);
  clap.position.y = 0.06; g.add(body, ring, clap); g.userData.clap = clap; body.castShadow = true;
  return g;
}

/** The staff, along +Z from the grip at the origin, `scale` the hand's own (rigged.js loadWeapon). */
export function bellStaff(scale = 1) {
  const m = bellMats(), g = new THREE.Group(), g0 = new THREE.Group(), own = { bronze: m.bronze.clone(), wood: m.wood.clone() }; g0.scale.setScalar(1 / scale);
  const add = (geo, mat, at) => { const o = new THREE.Mesh(geo, mat); if (at) o.position.set(...at); o.castShadow = true; g0.add(o); return o; };
  const lo = -0.72, hi = 0.86;
  // shaft and crook in one bent line: up the staff, over and down again
  const pts = [[0, 0, lo], [0.008, 0, -0.3], [-0.006, 0, 0.2], [0.004, 0, 0.6], [0, 0, hi], [0.03, 0, hi + 0.16], [0.14, 0, hi + 0.27], [0.28, 0, hi + 0.25], [0.35, 0, hi + 0.13], [0.31, 0, hi + 0.04]].map((p) => new THREE.Vector3(...p));
  add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, 0.026, 9), own.wood);
  add(new THREE.SphereGeometry(0.036, 10, 8), own.bronze, [0.31, 0, hi + 0.04]);
  for (const z of [lo, -0.1, 0.14, hi - 0.02]) add(new THREE.CylinderGeometry(0.036, 0.036, z === lo ? 0.12 : 0.045, 12).rotateX(Math.PI / 2), own.bronze, [0, 0, z]);
  const bell = bellMesh(); bell.traverse((o) => { if (o.isMesh && o.material === m.bronze) o.material = own.bronze; });
  bell.scale.setScalar(0.25); bell.rotation.x = Math.PI / 2; bell.position.set(0.16, 0, hi - 0.07); g0.add(bell); // (hung from the top of the bend, its mouth down the staff)
  add(new THREE.CylinderGeometry(0.008, 0.008, 0.07, 6).rotateX(Math.PI / 2), m.iron, [0.16, 0, hi + 0.235]);
  g.add(g0); g.userData.mats = [own.bronze, own.wood]; g.userData.bell = bell;
  return g;
}
