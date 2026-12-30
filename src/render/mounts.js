// (2.103.0) Mounts, drawn (sim/mounts.js has the rules). The beast comes running in from behind to the hero's side; the hero climbs on from its left, a foot in the stirrup, a push, the other leg over
// and down into the seat, and rides; climbs off the same way, or leaps off to strike; and it goes. The body's own moves are emotemoves.js (`mountup`, `ride`, `gallop`, `mountdown`); here is
// where the beast is, how high its back stands this moment, and where on the way up the rider has got to. The same for a friend as for oneself: all it needs is { id, s, gal } and where they stand.
import * as THREE from 'three';
import { loadCreature, makeCreature } from './creatures.js';
import { climbAt, CLIMB } from './emotemoves.js';
import { RIDE } from '../sim/mounts.js';
import { F } from './vfx.js';

// up: the seat over the bone of the back; pace: how fast its legs go for the ground it covers; tack: 'rope' (a sack and a bit of rope) or 'saddle'
const WOLF = { back: 'Spine_1', next: 'Spine_2', up: 0.46, pace: 0.62, r: 0.4, len: 0.62 }, HOG = { back: 'Spine_1', next: 'Spine_2', on: 0.32, up: 0.3, pace: 0.7, r: 0.5, len: 0.62 };
export const MOUNT_LOOKS = {
  hog: { ...HOG, spec: { model: 'e_thornhog', height: 1.9, beast: true }, tack: 'rope', cloth: 0x8a7550 },
  wolf: { ...WOLF, spec: { model: 'e_wolf', height: 2.2, beast: true, vary: 0x4a4038, varyK: 0.55 }, tack: 'saddle', cloth: 0x4a5a3a, hem: 0x9a8a6a },
  ashwolf: { ...WOLF, spec: { model: 'e_wolf', height: 2.3, beast: true, tint: 0xff6a20, dark: 0.32, veins: true, glow: [0.2, 0.06, 0.01] }, tack: 'saddle', cloth: 0x2a1614, hem: 0xe07a2a, foot: { frame: F.EMBER, color: 0xffb060, color2: 0xff3a10, up: 1.6, n: 2 } },
  icehog: { ...HOG, spec: { model: 'e_thornhog', height: 2.05, beast: true, tint: 0x7ad0ff, veins: true, glow: [0.03, 0.11, 0.2] }, tack: 'saddle', cloth: 0x1f3f6a, hem: 0xd8eaff, foot: { frame: F.SNOW, color: 0xe8f8ff, color2: 0x7ad0ff, up: 0.9, n: 2 } },
  dawnwolf: { ...WOLF, spec: { model: 'e_wolf', height: 2.4, beast: true, tint: 0xffd070, veins: true, vary: 0xffc24a, varyK: 0.42, glow: [0.34, 0.22, 0.05] }, tack: 'saddle', cloth: 0xf0ead8, hem: 0xe0a83a, foot: { frame: F.STAR, color: 0xfff2c0, color2: 0xffb040, up: 1.1, n: 3 } },
};

/** A saddle: a felt cloth over the back with its hem, a leather seat raised before and behind, the straps and stirrups. `rope`: a folded sack, tied on. Lies along +Z (ahead). */
export function makeSaddle({ r, len, cloth = 0x7a2430, hem = 0xd8b25a, tack }) {
  const g = new THREE.Group(), mat = (c, rough, metal = 0) => new THREE.MeshStandardMaterial({ color: c, roughness: rough, metalness: metal, side: THREE.DoubleSide });
  const bent = (rad, span, L, thick, lift = () => 0, nu = 16, nv = 22) => { // a strip bent over the back: from side to side `span` radians; `lift` raises it along its length
    const pos = [], idx = [], at = (u, v, R) => { const a = (v - 0.5) * span; pos.push(Math.sin(a) * R * 1.02, Math.cos(a) * R + lift(u, v) - rad, (u - 0.5) * L); };
    for (const R of [rad + thick, rad]) for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) at(i / nu, j / nv, R);
    const N = (nu + 1) * (nv + 1), q = (a, b, c, d) => idx.push(a, b, c, b, d, c);
    for (let k = 0; k < 2; k++) for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = k * N + i * (nv + 1) + j; k ? q(a + 1, a, a + nv + 2, a + nv + 1) : q(a, a + 1, a + nv + 1, a + nv + 2); }
    const edge = (f, n) => { for (let i = 0; i < n; i++) { const a = f(i), b = f(i + 1); q(a, b, a + N, b + N); } };
    edge((i) => i * (nv + 1), nu); edge((i) => i * (nv + 1) + nv, nu); edge((j) => j, nv); edge((j) => nu * (nv + 1) + j, nv);
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals(); return geo;
  };
  const add = (geo, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); g.add(o); return o; };
  if (tack === 'rope') {
    const sack = mat(cloth, 1), rope = mat(0xb89a62, 0.95);
    add(bent(r + 0.015, 2.0, len * 1.05, 0.05, (u, v) => 0.018 * Math.sin(u * 9 + v * 5) + 0.012 * Math.sin(v * 21)), sack);
    for (const z of [-0.16, 0.2]) add(bent(r + 0.075, 3.6, 0.035, 0.022, (u, v) => 0.006 * Math.sin(v * 60)), rope, 0, 0.004, z);
  } else {
    const felt = mat(cloth, 0.95), edge = mat(hem, 0.6, 0.35), hide = mat(0x4a2a18, 0.62), dark = mat(0x2e1a10, 0.7), iron = mat(0xb8b0a0, 0.4, 0.8);
    add(bent(r + 0.02, 2.5, len * 1.5, 0.02), felt); add(bent(r + 0.012, 2.6, len * 1.6, 0.02), edge);
    const seat = (u, v) => { const c = Math.max(0, Math.cos((v - 0.5) * 2.4)), e = Math.abs(u - 0.5) * 2; return c * (0.03 + 0.085 * e ** 3 * (u > 0.5 ? 1.15 : 1)); };
    add(bent(r + 0.085, 1.0, len * 0.84, 0.04, seat), hide); add(bent(r + 0.05, 1.95, len * 0.4, 0.028), dark);
    for (const s of [-1, 1]) { add(new THREE.BoxGeometry(0.018, 0.34, 0.045), dark, s * (r + 0.075), -r - 0.05, 0.07); const ring = add(new THREE.TorusGeometry(0.075, 0.014, 6, 14), iron, s * (r + 0.075), -r - 0.27, 0.07); ring.scale.y = 1.15; }
  }
  g.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });
  return g;
}
const sm = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x)), v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), HERO = 1.9;

export class Mounts {
  constructor(R) { this.R = R; this.all = new Map(); }
  /** Before the rig is posed: what the body does ('posed:…'), or null when nobody rides. */
  act(key, mnt, moving, dt) {
    let M = this.all.get(key);
    if (mnt && (!M || M.id !== mnt.id || (M.s === 'gone' && mnt.s !== 'gone'))) { if (M) this.drop(key); M = this.make(key, mnt.id, mnt.s); }
    if (!M) return null;
    const s = mnt ? mnt.s : M.s === 'gone' || M.s === 'down' ? 'gone' : 'leap';
    if (s !== M.s && !(M.s === 'gone' || M.s === 'leap') ) { M.s = s; M.t = 0; if (s === 'leap') M.from = M.seat || 0; } else M.t += dt;
    if (!mnt) return null;
    if (M.s === 'up' && M.t < RIDE.come && moving) return null; // (2.104.0) still walking: it runs in beside them
    return M.s === 'up' ? 'posed:mountup' : M.s === 'down' ? 'posed:mountdown' : moving ? 'posed:gallop' : 'posed:ride';
  }
  make(key, id, s) {
    const D = MOUNT_LOOKS[id] || MOUNT_LOOKS.hog, M = { id, D, g: new THREE.Group(), c: null, s, t: 0, k: 0, sad: null }; this.all.set(key, M); this.R.scene.add(M.g);
    loadCreature(D.spec).then((tpl) => {
      if (!tpl || this.all.get(key) !== M) return;
      M.c = makeCreature(tpl, D.spec); M.g.add(M.c.group);
      M.g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.frustumCulled = false; } if (o.name && o.name.endsWith(D.back)) M.b1 = o; if (o.name && o.name.endsWith(D.next)) M.b2 = o; });
      M.sad = makeSaddle(D); this.R.scene.add(M.sad); M.mats = [...(M.c.mats || [])]; M.sad.traverse((o) => { if (o.isMesh) M.mats.push(o.material); });
    });
    return M;
  }
  drop(key) { const M = this.all.get(key); if (!M) return; this.R.scene.remove(M.g); if (M.sad) { this.R.scene.remove(M.sad); M.sad.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } }); } this.all.delete(key); }
  /**
   * After the rig is posed: the beast where it is, and the rider's group `g` on it (its feet's place is x, z on the ground, turned by `ry`). hip: the rider's Hip bone.
   */
  place(key, { g, hip, x, z, ry, moving, speed, gal, height = HERO }, dt) {
    const M = this.all.get(key); if (!M) return;
    const D = M.D, fx = Math.sin(ry), fz = Math.cos(ry), rx = -fz, rz = fx; // ahead, and to the right
    let ahead = 0, side = 0, run = moving ? speed : 0, fade = 1, u = 1;
    if (M.s === 'up') {
      const c = Math.min(1, M.t / RIDE.come), e = 1 - (1 - c) ** 2; ahead = -12 * (1 - e); run = c < 1 ? 22 * (1 - c) + 3 : 0; if (c >= 0.97) run = 0; fade = sm(c / 0.25);
      side = CLIMB.side * height; u = Math.max(0, Math.min(1, (M.t - RIDE.come) / RIDE.up)); M.k = 1;
    } else if (M.s === 'on') { M.k = Math.max(0, M.k - dt / 0.35); side = CLIMB.side * height * sm(M.k); u = 1; } else if (M.s === 'down') { M.k = Math.min(1, M.t / 0.22); side = CLIMB.side * height * sm(M.k); u = 1 - Math.min(1, M.t / RIDE.down); } else { // it goes: ahead, and is gone
      if (!M.end) M.end = { x: M.g.position.x, z: M.g.position.z, fx, fz, ry, v: Math.max(5, M.v || 0) };
      const E = M.end; E.v = Math.min(15, E.v + 18 * dt); E.x += E.fx * E.v * dt; E.z += E.fz * E.v * dt; run = E.v; fade = 1 - sm((M.t - 0.25) / 0.55); if (M.t > 0.85) { this.drop(key); if (g && M.from) g.position.y = Math.max(g.position.y, 0); return; }
    }
    M.v = run;
    if (M.end) { M.g.position.set(M.end.x, 0, M.end.z); M.g.rotation.y = M.end.ry; } else { M.g.position.set(x + fx * ahead + rx * side, 0, z + fz * ahead + rz * side); M.g.rotation.y = ry; }
    let seat = 0.55;
    if (M.c) {
      M.c.update(dt, { moving: run > 0.5, speed: run * D.pace });
      for (const m of M.mats) { const on = fade < 0.995; if (m.transparent !== on && !m.userData.wasT) { m.transparent = on; m.needsUpdate = true; } m.opacity = fade; }
      M.g.updateMatrixWorld(true);
      if (M.b1) {
        M.b1.getWorldPosition(v1); (M.b2 || M.b1).getWorldPosition(v2);
        const far = Math.hypot(v2.x - v1.x, v2.z - v1.z), tilt = far > 0.05 ? Math.atan2(v2.y - v1.y, far) * Math.sign((v2.x - v1.x) * Math.sin(M.g.rotation.y) + (v2.z - v1.z) * Math.cos(M.g.rotation.y) || 1) : 0;
        if (D.on) { const f = D.on; v1.x += Math.sin(M.g.rotation.y) * f; v1.z += Math.cos(M.g.rotation.y) * f; } // (a little ahead of the bone: over the withers)
        M.sad.position.set(v1.x, v1.y + D.up - 0.14, v1.z); M.sad.rotation.set(-tilt * 0.6, M.g.rotation.y, 0, 'YXZ'); M.sad.visible = true;
        M.back = { x: v1.x, y: v1.y + D.up, z: v1.z };
      }
    }
    if (run > 4 && this.R.vfx && (M.dust = (M.dust || 0) - dt) <= 0) { // its feet: a little earth for a plain one, and for the others whatever they are made of
      M.dust = 0.07; const a = M.g.rotation.y, q = M.g.position, o = (M.foot = -(M.foot || 1)) * 0.28, X = q.x + Math.cos(a) * o - Math.sin(a) * 0.7, Z = q.z - Math.sin(a) * o - Math.cos(a) * 0.7;
      if (D.foot) this.R.vfx.emit({ x: X, y: 0.15, z: Z, n: D.foot.n, frame: D.foot.frame, color: D.foot.color, color2: D.foot.color2, speed: 1.1, vy: D.foot.up, size: 0.16, life: 0.7 }); else this.R.vfx.emit({ x: X, y: 0.1, z: Z, n: 1, frame: F.SMOKE, smoke: true, color: 0x9a8a6a, speed: 0.5, vy: 0.5, size: 0.34, life: 0.5, alpha: 0.35 });
    }
    if (!g) return;
    if (M.s === 'leap') { const k = Math.min(1, M.t / 0.24); g.position.y += (M.from || 0) * (1 - k * k) + 0.35 * Math.sin(Math.PI * k); return; } // down off its back, the blow already on its way
    if (M.s === 'gone' || !M.back) return;
    // the rider: from the ground at its side to the seat, by the way the climb goes; the seat is where the hips meet the back
    if (hip) { g.updateMatrixWorld(true); hip.getWorldPosition(v2); const want = M.back.y - (v2.y - g.position.y); if (M.s === 'on' || M.seat == null) M.seat = M.seat == null ? want : M.seat + (want - M.seat) * Math.min(1, dt * 30); seat = M.seat; }
    const A = climbAt(u), a = A.side / CLIMB.side, y = (A.up / CLIMB.up) * seat, bx = M.back.x - (M.g.position.x), bz = M.back.z - (M.g.position.z), sx = M.g.position.x + bx * a, sz = M.g.position.z + bz * a;
    const gx = x + (sx - x) * a, gz = z + (sz - z) * a;
    g.position.x = M.s === 'on' ? sx : gx; g.position.z = M.s === 'on' ? sz : gz; g.position.y += y;
  }
}
