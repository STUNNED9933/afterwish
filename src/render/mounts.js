// (a first look, not in the game) A hero on a mount: the beast under them, and how high its back is this moment. The rider's body is posed by emotemoves.js (`ride`, `gallop`).
import * as THREE from 'three';
import { loadCreature, makeCreature } from './creatures.js';

export const MOUNTS = {
  wolf: { spec: { model: 'e_wolf', height: 2.2, beast: true }, back: 'Spine_1', up: 0.46, saddle: { r: 0.4, len: 0.62, y: 0.02 }, on: 0.0, pace: 0.62 },
};
/** A saddle: a felt cloth over the back, a leather seat on it with its front and back raised, a girth. Lies along +Z (ahead). `cloth`: the cloth's colour. */
export function makeSaddle({ r, len }, cloth = 0x7a2430) {
  const g = new THREE.Group(), mat = (c, rough, metal = 0) => new THREE.MeshStandardMaterial({ color: c, roughness: rough, metalness: metal, side: THREE.DoubleSide });
  const felt = mat(cloth, 0.95), hem = mat(0xd8b25a, 0.6, 0.35), hide = mat(0x4a2a18, 0.62), dark = mat(0x2e1a10, 0.7);
  // a strip bent over the back: from side to side `span` radians, bulging down the flanks; `lift(u)` raises it along its length
  const bent = (rad, span, L, thick, lift = () => 0, nu = 16, nv = 22) => {
    const pos = [], idx = [], at = (u, v, R) => { const a = (v - 0.5) * span, x = Math.sin(a) * R * 1.02, y = Math.cos(a) * R + lift(u, v) - rad; pos.push(x, y, (u - 0.5) * L); };
    for (const R of [rad + thick, rad]) for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) at(i / nu, j / nv, R);
    const N = (nu + 1) * (nv + 1), q = (a, b, c, d) => idx.push(a, b, c, b, d, c);
    for (let k = 0; k < 2; k++) for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = k * N + i * (nv + 1) + j; k ? q(a + 1, a, a + nv + 2, a + nv + 1) : q(a, a + 1, a + nv + 1, a + nv + 2); }
    const edge = (f, n) => { for (let i = 0; i < n; i++) { const a = f(i), b = f(i + 1); q(a, b, a + N, b + N); } };
    edge((i) => i * (nv + 1), nu); edge((i) => i * (nv + 1) + nv, nu); edge((j) => j, nv); edge((j) => nu * (nv + 1) + j, nv);
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals(); return geo;
  };
  g.add(new THREE.Mesh(bent(r + 0.02, 2.5, len * 1.5, 0.02), felt), new THREE.Mesh(bent(r + 0.012, 2.6, len * 1.6, 0.02), hem));
  const seat = (u, v) => { const c = Math.max(0, Math.cos((v - 0.5) * 2.4)), e = Math.abs(u - 0.5) * 2; return c * (0.03 + 0.13 * e ** 3 * (u > 0.5 ? 1.15 : 1)); };
  g.add(new THREE.Mesh(bent(r + 0.05, 1.7, len, 0.035, seat), hide), new THREE.Mesh(bent(r + 0.035, 2.2, len * 0.42, 0.03), dark));
  g.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });
  return g;
}
export class Mounts {
  constructor(R) { this.R = R; this.all = new Map(); }
  /** Every frame, for one rider: { x, z, facing, moving, speed }. Returns where the back is ({ y, roll, pitch }), or null while it loads. */
  sync(key, id, at, dt) {
    let M = this.all.get(key);
    if (M && M.id !== id) { this.R.scene.remove(M.g); if (M.sad) this.R.scene.remove(M.sad); this.all.delete(key); M = null; }
    if (!id) return null;
    const D = MOUNTS[id];
    if (!M) {
      M = { id, g: new THREE.Group(), c: null, v: new THREE.Vector3(), y: 0 }; this.all.set(key, M); this.R.scene.add(M.g);
      loadCreature(D.spec).then((tpl) => { if (!tpl) return; M.c = makeCreature(tpl, D.spec); M.g.add(M.c.group); M.g.traverse((o) => { if (o.isMesh) o.castShadow = true; if (o.name && o.name.endsWith(D.back)) M.bone = o; }); });
    }
    if (!M.c) return null;
    M.g.position.set(at.x, 0, at.z); M.g.rotation.y = at.facing;
    M.c.update(dt, { moving: at.moving, speed: at.speed * D.pace });
    M.g.updateMatrixWorld(true);
    if (!M.bone) return null;
    M.bone.getWorldPosition(M.v);
    if (D.saddle) {
      if (!M.sad) { M.sad = makeSaddle(D.saddle, D.cloth); this.R.scene.add(M.sad); M.b2 = null; M.g.traverse((o) => { if (o.name && o.name.endsWith('Spine_2')) M.b2 = o; }); M.w = new THREE.Vector3(); }
      const w = M.b2 ? M.b2.getWorldPosition(M.w) : M.w.copy(M.v), run = Math.hypot(w.x - M.v.x, w.z - M.v.z), tilt = run > 0.05 ? Math.atan2(w.y - M.v.y, run) : 0;
      M.sad.position.set(M.v.x, M.v.y + D.up + D.saddle.y - 0.16, M.v.z); M.sad.rotation.set(-tilt * 0.6, at.facing, 0, 'YXZ');
    }
    return { x: M.v.x, z: M.v.z, y: M.v.y + D.up };
  }
}
