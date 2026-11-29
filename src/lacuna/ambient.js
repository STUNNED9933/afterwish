// (1.5.1) A little life in the land: butterflies over the meadows near you, birds wheeling high overhead, dragonflies
// over Brightwater when you are by the lake. Each kind is one instanced mesh (a draw each); their wings beat by
// squashing the body across (a flat shape seen from anywhere reads as a beat). They are only ever near you.
import * as THREE from 'three';
import { groundAt, LAKE, WATER } from './land.js';

const rnd = Math.random;

function wings(w, h, back = 0) {
  // two wings hinged on a body along z: a butterfly's (round), a bird's (swept)
  const g = new THREE.BufferGeometry();
  const v = [0, 0, h * 0.5, w, 0, h * 0.2 - back, w * 0.7, 0, -h * 0.5 - back, 0, 0, -h * 0.4, -w, 0, h * 0.2 - back, -w * 0.7, 0, -h * 0.5 - back];
  g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
  g.setIndex([0, 1, 2, 0, 2, 3, 0, 3, 5, 0, 5, 4]);
  g.computeVertexNormals();
  return g;
}

export class Ambient {
  constructor(scene, heightAt) {
    this.heightAt = heightAt;
    this.m = new THREE.Matrix4(); this.q = new THREE.Quaternion(); this.e = new THREE.Euler(); this.v = new THREE.Vector3(); this.s = new THREE.Vector3();
    const mat = (o = {}) => new THREE.MeshLambertMaterial({ side: THREE.DoubleSide, ...o });
    // butterflies: white, butter yellow, orange, a pale blue
    this.flies = this.kind(scene, wings(0.11, 0.12), mat(), 22, [0xf4f1e6, 0xf2d55a, 0xe88a3a, 0x9fc4f2]);
    for (const f of this.flies.list) Object.assign(f, { x: 0, z: 0, y: 0, tx: 0, tz: 0, ty: 0.8, t: 0, phase: rnd() * 6, on: false });
    // birds: dark, high, in a loose wheel round a point that drifts
    this.birds = this.kind(scene, wings(0.55, 0.35, 0.18), mat({ color: 0x2a2a30 }), 7, [0x2a2a30]);
    this.wheel = { x: 0, z: 0, a: 0 };
    this.birds.list.forEach((b, i) => Object.assign(b, { r: 14 + rnd() * 16, h: 22 + rnd() * 9, sp: 0.18 + rnd() * 0.1, a: (i / 7) * 6.283, phase: rnd() * 6, glide: rnd() * 4 }));
    // dragonflies: a blue-green flicker over the water
    this.darts = this.kind(scene, wings(0.07, 0.04), mat({ color: 0x4fb8c8, emissive: 0x0a3036 }), 8, [0x4fb8c8]);
    for (const d of this.darts.list) Object.assign(d, { x: LAKE.x, z: LAKE.z, tx: LAKE.x, tz: LAKE.z, t: 0, phase: rnd() * 6 });
  }

  kind(scene, geo, mat, n, colours) {
    const mesh = new THREE.InstancedMesh(geo, mat, n);
    mesh.frustumCulled = false;
    mesh.count = 0;
    const c = new THREE.Color();
    for (let i = 0; i < n; i++) mesh.setColorAt(i, c.setHex(colours[i % colours.length]));
    scene.add(mesh);
    return { mesh, list: Array.from({ length: n }, () => ({})) };
  }

  put(mesh, i, x, y, z, yaw, pitch, beat, size) {
    this.q.setFromEuler(this.e.set(pitch, yaw, 0, 'YXZ'));
    this.m.compose(this.v.set(x, y, z), this.q, this.s.set(size * Math.max(0.08, Math.abs(beat)), size, size));
    mesh.setMatrixAt(i, this.m);
  }

  /** Each frame: `me` is where the hero is; `hidden` (a scene indoors): none of it. */
  update(dt, me, time, hidden = false) {
    for (const k of [this.flies, this.birds, this.darts]) k.mesh.visible = !hidden;
    if (hidden) return;
    // butterflies: where the meadow is, within 20 m of you, wandering from flower to flower
    let n = 0;
    for (const f of this.flies.list) {
      if (!f.on || Math.hypot(f.x - me.x, f.z - me.z) > 24) {
        // (re)born somewhere near, on the meadow (or the glade, or the town's edge)
        const a = rnd() * 6.283, r = 6 + rnd() * 14, x = me.x + Math.cos(a) * r, z = me.z + Math.sin(a) * r;
        const g = groundAt(x, z);
        f.on = g === 'meadow' || g === 'glade';
        if (!f.on) continue;
        Object.assign(f, { x, z, y: 0.6 + rnd(), tx: x, tz: z, ty: 0.7, t: 0 });
      }
      f.t -= dt;
      if (f.t <= 0) { f.t = 1 + rnd() * 2.5; f.tx = f.x + (rnd() - 0.5) * 5; f.tz = f.z + (rnd() - 0.5) * 5; f.ty = 0.35 + rnd() * 1.3; }
      const dx = f.tx - f.x, dz = f.tz - f.z, d = Math.hypot(dx, dz) || 1, sp = Math.min(d, 1.3 * dt);
      f.x += (dx / d) * sp; f.z += (dz / d) * sp; f.y += (f.ty - f.y) * Math.min(1, dt * 1.5);
      const beat = Math.cos(time * 15 + f.phase);
      this.put(this.flies.mesh, n++, f.x, this.heightAt(f.x, f.z) + f.y + Math.sin(time * 6 + f.phase) * 0.06, f.z, Math.atan2(dx, dz), 0.25, beat, 1);
    }
    this.flies.mesh.count = n;
    this.flies.mesh.instanceMatrix.needsUpdate = true;
    // birds: a wheel round a point that drifts after you, slowly
    const W = this.wheel;
    W.x += (me.x + 30 * Math.cos(time * 0.03) - W.x) * Math.min(1, dt * 0.05);
    W.z += (me.z + 30 * Math.sin(time * 0.03) - W.z) * Math.min(1, dt * 0.05);
    n = 0;
    for (const b of this.birds.list) {
      b.a += b.sp * dt;
      const x = W.x + Math.cos(b.a) * b.r, z = W.z + Math.sin(b.a) * b.r;
      const gliding = Math.sin(time * 0.4 + b.glide) > 0.2; // now and then they glide
      const beat = gliding ? 1 : Math.cos(time * 9 + b.phase);
      this.put(this.birds.mesh, n++, x, b.h + Math.sin(time * 0.7 + b.phase) * 0.8, z, -b.a, 0, beat, 1); // (along the wheel)
    }
    this.birds.mesh.count = n;
    this.birds.mesh.instanceMatrix.needsUpdate = true;
    // dragonflies: only when you are by the lake; darting, hovering, darting
    n = 0;
    if (Math.hypot(me.x - LAKE.x, me.z - LAKE.z) < LAKE.r + 35) {
      for (const d of this.darts.list) {
        d.t -= dt;
        if (d.t <= 0) {
          d.t = 0.5 + rnd() * 1.5;
          const a = rnd() * 6.283, r = LAKE.r - 3 - rnd() * 8;
          d.tx = LAKE.x + Math.cos(a) * r; d.tz = LAKE.z + Math.sin(a) * r;
        }
        const dx = d.tx - d.x, dz = d.tz - d.z, dd = Math.hypot(dx, dz) || 1, sp = Math.min(dd, 6 * dt);
        d.x += (dx / dd) * sp; d.z += (dz / dd) * sp;
        this.put(this.darts.mesh, n++, d.x, WATER.y + 0.5 + Math.sin(time * 3 + d.phase) * 0.15, d.z, Math.atan2(dx, dz), 0, Math.cos(time * 40 + d.phase), 1.4);
      }
    }
    this.darts.mesh.count = n;
    this.darts.mesh.instanceMatrix.needsUpdate = true;
  }
}
