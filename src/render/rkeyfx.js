// (2.68.0) What the R key's skills look like (sim/rkeys.js): their moments (rkeyFx, from the game's events) and what stays with the hero while one lasts (RKeyView, each frame): the shield under a
// Bulwark's feet, a Frostbinder's track, the ring that closes on a Samurai, a Ley Mage's stars.
import * as THREE from 'three';
import { RKEY } from '../sim/rkeys.js';

const TAU = Math.PI * 2;
/** Along a line, a step at a time: fn(x, z, how far along 0..1, i). */
const along = (x0, z0, x1, z1, step, fn) => { const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(L / step)); for (let i = 0; i <= n; i++) fn(x0 + ((x1 - x0) * i) / n, z0 + ((z1 - z0) * i) / n, i / n, i); };

export function rkeyFx(R, ev, { band, circ, puff }) {
  const V = R.vfx, k = ev.k, later = (t, f) => R.later(t, f), shake = (v) => { R.shake = Math.max(R.shake || 0, v); };
  if (ev.sig === 'fault') {
    if (k === 'cast') {
      // the crack runs: a seam torn open a stretch at a time, stones thrown up out of it. Ridden, it stops where it was left
      const run = (R.rkFault = { on: true }), n = 9, c = Math.cos(ev.dir), s = Math.sin(ev.dir), st = ev.len / n;
      puff(ev.x, ev.z, 16, { y: 0.3, color: 0x9a8670, speed: 5, up: 5, gravity: 14 }); circ(ev.x, ev.z, 0.4, 2.2, { color: 0xffb070, dur: 0.22 }); shake(0.15);
      for (let i = 0; i < n; i++) later((i * st) / ev.speed, () => {
        if (!run.on) return;
        const x = ev.x + c * st * i, z = ev.z + s * st * i, w = (i % 2 ? 0.35 : -0.35), x1 = x + c * st * 1.12 - s * w, z1 = z + s * st * 1.12 + c * w;
        V.seam({ x0: x, z0: z, x1, z1, width: 1.5, color: 0xfff0c8, color2: 0xff7a24, dur: 0.9, draw: 0.05 });
        for (const o of [-1, 1]) puff(x1 - s * 0.7 * o, z1 + c * 0.7 * o, 4, { y: 0.25, color: i % 2 ? 0x8a7a68 : 0xb09a80, speed: 3.5, up: 6.5, gravity: 16, size: 1.5 });
        shake(0.08);
      });
    } else if (k === 'ride') { if (R.rkFault) R.rkFault.on = false; V.wake({ x0: ev.x, z0: ev.z, x1: ev.tx, z1: ev.tz, y: 0.7, width: 1.5, color: 0xfff0c8, color2: 0xff7a24, dur: 0.35, draw: 0.12 }); }
    else if (k === 'burst') { if (R.rkFault) R.rkFault.on = false; V.impact({ x: ev.x, z: ev.z, radius: ev.radius, color: 0xffb060, color2: 0xff5a10, kind: 'crack', dust: true }); circ(ev.x, ev.z, 0.5, ev.radius * 1.1, { color: 0xffffff, dur: 0.28 }); puff(ev.x, ev.z, ev.rode ? 40 : 28, { y: 0.3, color: 0x9a8670, speed: 8, up: 10, gravity: 16, size: 1.6 }); shake(ev.rode ? 0.5 : 0.32); }
    else if (k === 'after') { if (ev.len) { V.seam({ x0: ev.x, z0: ev.z, x1: ev.x + Math.cos(ev.dir) * ev.len, z1: ev.z + Math.sin(ev.dir) * ev.len, width: ev.width, color: 0xffe0b0, color2: 0xff7a24, dur: 0.7, draw: 0.08 }); along(ev.x, ev.z, ev.x + Math.cos(ev.dir) * ev.len, ev.z + Math.sin(ev.dir) * ev.len, 1.6, (x, z) => puff(x, z, 5, { y: 0.3, color: 0xb09a80, speed: 4, up: 6, gravity: 15 })); } else { V.impact({ x: ev.x, z: ev.z, radius: ev.r, color: 0xffc080, color2: 0xff6a20, kind: 'crack', dust: true }); } shake(0.22); }
  } else if (ev.sig === 'rampage') {
    if (k === 'leap') { circ(ev.x, ev.z, 0.4, 1.9, { color: 0xff6a4a, dur: 0.2 }); puff(ev.x, ev.z, 10, { y: 0.2, color: 0x8a6a5a, speed: 5, up: 3 }); V.wake({ x0: ev.x, z0: ev.z, x1: ev.tx, z1: ev.tz, y: 2.2, width: 0.7 + 0.35 * ev.n, color: 0xffd0b0, color2: 0xff2a18, dur: 0.38, draw: 0.24 }); }
    else if (k === 'land') {
      const n = ev.n, r = ev.radius;
      V.impact({ x: ev.x, z: ev.z, radius: r, color: 0xff6a4a, color2: 0xc01010, kind: 'crack', dust: true }); circ(ev.x, ev.z, 0.5, r * 1.08, { color: n === 3 ? 0xffffff : 0xffb0a0, dur: 0.26 });
      for (let i = 0; i < 3 + n * 2; i++) { const t = (i / (3 + n * 2)) * TAU + n, x = ev.x + Math.cos(t) * r * 0.35, z = ev.z + Math.sin(t) * r * 0.35; V.seam({ x0: x, z0: z, x1: ev.x + Math.cos(t) * r, z1: ev.z + Math.sin(t) * r, width: 0.6 + 0.2 * n, color: 0xffd0a0, color2: 0xff2a10, dur: 0.6 + 0.15 * n, draw: 0.08 }); }
      puff(ev.x, ev.z, 14 + 12 * n, { y: 0.3, color: 0x8a6a5a, speed: 6 + 2 * n, up: 5 + 2 * n, gravity: 16, size: 1.5 }); if (n === 3) puff(ev.x, ev.z, 26, { y: 0.8, color: 0xff3a20, speed: 11, up: 6 }); shake(0.18 + 0.16 * n);
    }
  } else if (ev.sig === 'shield') {
    if (k === 'cast') { circ(ev.x, ev.z, 0.5, 2.4, { color: 0xffe08a, dur: 0.22 }); puff(ev.x, ev.z, 16, { y: 0.2, color: 0xcbb994, speed: 6, up: 3 }); shake(0.14); }
    else if (k === 'ram') { circ(ev.x, ev.z, 0.3, 1.9, { y: 1, color: 0xffffff, dur: 0.18 }); puff(ev.x, ev.z, 14, { y: 0.9, color: 0xffd36a, speed: 8, up: 4 }); shake(0.24); }
    else if (k === 'kick') {
      const x1 = ev.x + Math.cos(ev.dir) * ev.len, z1 = ev.z + Math.sin(ev.dir) * ev.len;
      V.wake({ x0: ev.x, z0: ev.z, x1, z1, y: 0.5, width: ev.width, color: 0xffffff, color2: 0xffb52a, dur: 0.42, draw: 0.16 }); V.seam({ x0: ev.x, z0: ev.z, x1, z1, width: ev.width * 0.7, color: 0xfff2c0, color2: 0xffa020, dur: 0.8, draw: 0.14 });
      (R.rkView || {}).thrown = { x: ev.x, z: ev.z, x1, z1, t: 0, a: ev.dir };
      along(ev.x, ev.z, x1, z1, 1.4, (x, z, q) => later(q * 0.16, () => puff(x, z, 6, { y: 0.3, color: q > 0.9 ? 0xffe08a : 0xb09a80, speed: 5, up: 5, gravity: 14 }))); shake(0.36);
    }
  } else if (ev.sig === 'ice') {
    if (k === 'cast') { circ(ev.x, ev.z, 0.4, 2, { color: 0xdff3ff, dur: 0.22 }); puff(ev.x, ev.z, 14, { y: 0.3, color: 0xeaf8ff, speed: 5, up: 3 }); }
    else if (k === 'shatter' && ev.pts) {
      const P = ev.pts, n = P.length; // (from where she began to her feet, one stretch after another)
      for (let i = 0; i < n; i += 2) later((i / n) * 0.24, () => { V.iceSpikes({ x: P[i][0], z: P[i][1], radius: 1.3, n: 5, dur: 0.75 }); puff(P[i][0], P[i][1], 7, { y: 0.5, color: i % 4 ? 0xffffff : 0xa9dcff, speed: 5, up: 7, gravity: 15 }); });
      circ(ev.x, ev.z, 0.4, 2.6, { color: 0xffffff, dur: 0.25 }); shake(0.34);
    }
  } else if (ev.sig === 'breath') {
    if (k === 'cut' || k === 'perfect') {
      const good = k === 'perfect', c = Math.cos(ev.dir), s = Math.sin(ev.dir), x1 = ev.x + c * ev.len, z1 = ev.z + s * ev.len;
      V.wake({ x0: ev.x - c, z0: ev.z - s, x1, z1, y: 1.05, width: good ? 1.7 : 0.9, color: 0xffffff, color2: good ? 0xff5a7a : 0x9ab0d8, dur: good ? 0.6 : 0.35, draw: 0.07 });
      if (good) {
        band(ev.x, ev.z, ev.dir, ev.len, 0.14, { y: 1.05, color: 0xffffff, dur: 0.7, opacity: 1 }); V.seam({ x0: ev.x, z0: ev.z, x1, z1, width: 0.8, color: 0xffffff, color2: 0xff4a6a, dur: 0.9, draw: 0.07 });
        later(0.14, () => { for (const o of [-1, 1]) V.wake({ x0: ev.x + c * 2 - s * 1.2 * o, z0: ev.z + s * 2 + c * 1.2 * o, x1: x1 - c * 2 + s * 0.4 * o, z1: z1 - s * 2 - c * 0.4 * o, y: 1.3, width: 0.5, color: 0xffffff, color2: 0xff8aa4, dur: 0.4, draw: 0.06 }); along(ev.x, ev.z, x1, z1, 1.1, (x, z) => puff(x, z, 4, { y: 1.1, color: 0xffb0c4, speed: 3, up: 2.5, life: 0.8, gravity: 3, size: 1 })); });
        circ(ev.x, ev.z, 0.3, 3, { color: 0xffffff, dur: 0.22 }); shake(0.42);
      } else shake(0.12);
    }
  } else if (ev.sig === 'flick') { if (k === 'go') V.wake({ x0: ev.x, z0: ev.z, x1: ev.tx, z1: ev.tz, y: 1, width: 0.9, color: 0xe8d8ff, color2: 0x5a2ab0, dur: 0.34, draw: 0.1 }); }
  else if (ev.sig === 'curtain') {
    if (k === 'cast') {
      ev.lines.forEach(([x0, z0, x1, z1], i) => { later(i * 0.03, () => { V.wake({ x0, z0, x1, z1, y: 1 + 0.12 * i, width: i ? 0.8 : 1.4, color: i ? 0xd8b8ff : 0xffffff, color2: i ? 0x6a2ac0 : 0xe05ad0, dur: 0.5, draw: 0.12 }); puff(x1, z1, 8, { y: 1, color: 0xc08aff, speed: 4, up: 3 }); }); });
      circ(ev.tx, ev.tz, 0.4, 2 + 0.4 * (ev.n || 0), { y: 1, color: 0xffd0ff, dur: 0.3 }); puff(ev.tx, ev.tz, 12 + 6 * (ev.n || 0), { y: 1.1, color: 0xffa8f0, speed: 7, up: 3 }); shake(0.14 + 0.08 * (ev.n || 0));
    }
  } else if (ev.sig === 'orrery') {
    if (k === 'cast') { circ(ev.x, ev.z, 0.6, ev.r, { color: 0xc8b0ff, dur: 0.35 }); puff(ev.x, ev.z, 12, { y: 1.1, color: 0xd8c8ff, speed: 4, up: 4 }); }
    else if (k === 'fall') { for (let i = 0; i < ev.n; i++) { const b = ev.ang + (i * TAU) / ev.n, x0 = ev.x + Math.cos(b) * ev.r, z0 = ev.z + Math.sin(b) * ev.r; V.wake({ x0, z0, x1: ev.tx, z1: ev.tz, y: 1.5, width: 0.7, color: 0xffffff, color2: 0x8a5aff, dur: ev.secs + 0.22, draw: ev.secs }); } circ(ev.tx, ev.tz, ev.r, ev.r, { color: 0xb090ff, dur: ev.secs, opacity: 0.6 }); }
    else if (k === 'land') { V.impact({ x: ev.x, z: ev.z, radius: ev.r, color: 0xc8a8ff, color2: 0x5a2aff, kind: 'rune', dust: false }); circ(ev.x, ev.z, 0.4, ev.r * 1.1, { color: 0xffffff, dur: 0.28 }); for (let i = 0; i < 6; i++) { const t = (i * TAU) / 6; band(ev.x, ev.z, t, ev.r * 1.1, 0.16, { y: 0.4, color: 0xeadcff, dur: 0.3 }); } puff(ev.x, ev.z, 20 + 5 * ev.n, { y: 0.6, color: 0xb08aff, speed: 8, up: 8 }); shake(0.3); }
  }
}

/** The shield she rides: a kite of gold, a boss in the middle, lying on the ground with its point forward. */
function shieldGeo() {
  const s = new THREE.Shape(); s.moveTo(1.25, 0); s.quadraticCurveTo(0.35, 0.78, -0.62, 0.72); s.quadraticCurveTo(-0.98, 0.4, -1.0, 0); s.quadraticCurveTo(-0.98, -0.4, -0.62, -0.72); s.quadraticCurveTo(0.35, -0.78, 1.25, 0);
  return new THREE.ExtrudeGeometry(s, { depth: 0.07, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.05, bevelSegments: 2, curveSegments: 10 }).rotateX(-Math.PI / 2);
}

export class RKeyView {
  constructor(R) { this.R = R; this.stars = []; this.dust = 0; }
  make() {
    const add = (m) => { m.frustumCulled = false; m.visible = false; this.R.scene.add(m); return m; };
    this.shield = add(new THREE.Group());
    const gold = new THREE.MeshStandardMaterial({ color: 0xc9962f, metalness: 0.75, roughness: 0.32, emissive: 0x4a2c04, emissiveIntensity: 0.7 }), steel = new THREE.MeshStandardMaterial({ color: 0x5a6478, metalness: 0.7, roughness: 0.42 });
    const rim = new THREE.Mesh(shieldGeo(), gold), face = new THREE.Mesh(shieldGeo(), steel), boss = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 8), gold); face.scale.set(0.82, 1, 0.8); face.position.y = 0.05; boss.position.y = 0.14; boss.scale.y = 0.6; this.shield.add(rim, face, boss); this.shield.scale.setScalar(0.88); this.shield.traverse((o) => { o.castShadow = true; });
    const ringMat = (c) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
    this.ring = add(new THREE.Mesh(new THREE.RingGeometry(0.93, 1, 64).rotateX(-Math.PI / 2), ringMat(0xffffff))); this.mark = add(new THREE.Mesh(new THREE.RingGeometry(0.9, 1, 64).rotateX(-Math.PI / 2), ringMat(0xff7a94)));
    this.iceMat = new THREE.MeshBasicMaterial({ color: 0xbfe8ff, transparent: true, opacity: 0.55, depthWrite: false }); this.iceMat.side = THREE.DoubleSide; this.iceMat.vertexColors = true; this.iceN = 64;
    { const g = new THREE.BufferGeometry(), n = this.iceN, ix = []; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 12), 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 16), 4)); for (let i = 0; i < n - 1; i++) for (let k = 0; k < 3; k++) { const a = i * 4 + k, b = a + 4; ix.push(a, a + 1, b, a + 1, b + 1, b); } g.setIndex(ix); this.track = add(new THREE.Mesh(g, this.iceMat)); this.track.renderOrder = 2; } // one ribbon, clear at its edges
    this.starGeo = new THREE.OctahedronGeometry(0.27, 0).scale(1, 1.7, 1); this.starMat = new THREE.MeshBasicMaterial({ color: 0xf0e6ff }); this.glowMat = new THREE.MeshBasicMaterial({ color: 0x8a5aff, transparent: true, opacity: 0.4, depthWrite: false, blending: THREE.AdditiveBlending }); this.glowGeo = new THREE.SphereGeometry(0.52, 10, 8);
    this.ready = true;
  }
  update(world, dt) {
    const R = this.R, list = world.heroes && world.heroes.length ? world.heroes.map((h) => h.player) : [world.player], any = list.some((p) => p && (p.rk || p.ride)) || this.thrown;
    if (!any && !this.on) return;
    if (!this.ready) this.make();
    this.on = any;
    const at = (p) => (p === world.player && R.hero ? R.hero.group.position : p), V = R.vfx;
    const rider = list.find((p) => p && p.ride && p.ride.k === 'shield'), skater = list.find((p) => p && p.ride && p.ride.k === 'ice'), breath = list.find((p) => p && p.rk && p.rk.k === 'breath'), mage = list.find((p) => p && p.rk && p.rk.k === 'orrery');
    this.dust -= dt; const beat = this.dust <= 0; if (beat) this.dust = 0.045;
    // the shield, under her, or sliding on where it was kicked
    let S = null;
    if (rider) { const g = at(rider), a = rider.ride.a; S = [g.x, g.z, a]; if (beat) { const bx = g.x - Math.cos(a) * 0.9, bz = g.z - Math.sin(a) * 0.9; for (const o of [-1, 1]) R.burst(bx - Math.sin(a) * 0.5 * o, 0.12, bz + Math.cos(a) * 0.5 * o, { count: 2, color: o > 0 ? 0xffd36a : 0xffb040, speed: 2.4, up: 2.2, life: 0.32, size: 0.8 }); } }
    else if (this.thrown) { const T = this.thrown; T.t += dt; const q = Math.min(1, T.t / 0.18); if (T.t > 0.5) this.thrown = null; else S = [T.x + (T.x1 - T.x) * q, T.z + (T.z1 - T.z) * q, T.a]; }
    this.shield.visible = !!S; if (S) { this.shield.position.set(S[0], 0.06, S[1]); this.shield.rotation.y = -S[2]; }
    // her track: a ribbon of ice as wide as it will shatter
    this.track.visible = !!skater;
    if (skater) {
      const g = at(skater), P = skater.ride.pts.concat([[g.x, g.z]]).slice(-this.iceN), pos = this.track.geometry.attributes.position, col = this.track.geometry.attributes.color, W = RKEY.ice.width;
      P.forEach(([x, z], i) => {
        const [ax, az] = P[Math.max(0, i - 1)], [bx, bz] = P[Math.min(P.length - 1, i + 1)], d = Math.hypot(bx - ax, bz - az) || 1, nx = -(bz - az) / d, nz = (bx - ax) / d, last = P.length - 1 - i, end = i === 0 ? 0.35 : last === 0 ? 0.3 : last === 1 ? 0.78 : 1, thin = last === 0 ? 0.25 : last === 1 ? 0.75 : 1; // (2.68.1) it runs out to a point under her: it ended in a straight cut
        [-1, -0.55, 0.55, 1].forEach((o, k) => { pos.setXYZ(i * 4 + k, x + nx * o * W * end, 0.07, z + nz * o * W * end); const mid = k === 1 || k === 2; col.setXYZW(i * 4 + k, mid ? 0.72 : 0.95, mid ? 0.9 : 1, 1, mid ? thin : 0.0); });
      });
      pos.needsUpdate = col.needsUpdate = true; this.track.geometry.setDrawRange(0, Math.max(0, P.length - 1) * 18);
      if (beat) R.burst(g.x, 0.2, g.z, { count: 3, color: 0xeaf8ff, speed: 2.6, up: 2.4, life: 0.4, size: 0.8 });
    }
    // the ring that closes, and the mark it must meet
    this.ring.visible = this.mark.visible = !!breath;
    if (breath) {
      const B = RKEY.breath, t = Math.max(0, world.time - breath.rk.at), q = t / B.close, now = t >= B.close - B.early && t <= B.close + B.late, r = Math.max(1.05, 1.25 + (1 - q) * 3.6), g = at(breath);
      this.ring.position.set(g.x, 0.1, g.z); this.ring.scale.setScalar(r); this.mark.position.set(g.x, 0.09, g.z); this.mark.scale.setScalar(now ? 1.45 : 1.3);
      this.ring.material.color.setHex(now ? 0xffffff : 0xffc0d0); this.ring.material.opacity = t > B.close + B.late ? 0.25 : 0.95; this.mark.material.color.setHex(now ? 0xffe27a : 0xff5a7a); this.mark.material.opacity = now ? 1 : 0.7;
    }
    // her stars
    const n = mage ? mage.rk.n : 0;
    while (this.stars.length < n) { const m = new THREE.Group(); m.add(new THREE.Mesh(this.starGeo, this.starMat), new THREE.Mesh(this.glowGeo, this.glowMat)); R.scene.add(m); this.stars.push(m); }
    this.stars.forEach((m, i) => {
      m.visible = i < n; if (!m.visible) return;
      const K = RKEY.orrery, g = at(mage), b = mage.rk.ang + (i * TAU) / n, x = g.x + Math.cos(b) * K.r, z = g.z + Math.sin(b) * K.r;
      m.position.set(x, 1.1 + 0.18 * Math.sin(R.time * 5 + i * 2), z); m.rotation.y = R.time * 6 + i;
      if (beat && V) R.burst(x, 1.1, z, { count: 1, color: 0xc0a0ff, speed: 0.6, up: 0.6, life: 0.38, size: 0.9, gravity: 0 });
    });
  }
}
