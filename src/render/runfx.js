// (2.68.0) The Echo Rift as it is seen (sim/echorun.js): the dark coming along the way behind you, the glints, the gates, and the doors at a stretch's end. The walls between the lanes are the
// place's own rocks (buildRunRoom sets them out; the renderer draws them as it draws any).
import * as THREE from 'three';
import { heightTex, heightAt, T_SIZE } from './terrain.js';
import { loadProp } from './props.js';
import { F } from './vfx.js';
import { RUN, GIFTS, wayAt, wayPoint, glintsOf, doorSpots, barsOf } from '../sim/echorun.js';

const HALF = T_SIZE / 2; // (terrain.js: a texel a metre)
const DARK_VS = `attribute float aWay; uniform sampler2D awHeight; varying float vWay; varying vec2 vP;
void main() { vWay = aWay; vP = position.xz; vec4 w = modelMatrix * vec4(position, 1.0); w.y += texture2D(awHeight, (w.xz + SIZE_H) / SIZE).r; gl_Position = projectionMatrix * viewMatrix * w; }`;
const DARK_FS = `uniform float uAt; uniform float uT; varying float vWay; varying vec2 vP;
float h2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float n2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1.0, 0.0)), f.x), mix(h2(i + vec2(0.0, 1.0)), h2(i + vec2(1.0, 1.0)), f.x), f.y); }
float fbm(vec2 p) { return n2(p) * 0.55 + n2(p * 2.1 + 7.3) * 0.28 + n2(p * 4.3 - 3.1) * 0.17; }
void main() {
  float n = fbm(vP * 0.42 + vec2(uT * 0.12, -uT * 0.09)), d = uAt - vWay + (n - 0.5) * 5.0;
  if (d < -2.4) discard;
  // ahead of it the ground cracks and glows; at its edge a white-violet line; behind, nothing, with a few far lights turning in it
  float crack = smoothstep(0.045, 0.0, abs(fbm(vP * 1.1) - 0.5)) * smoothstep(-2.4, 0.0, d);
  float edge = exp(-abs(d) * 2.6), inside = smoothstep(-0.1, 0.7, d);
  float deep = fbm(vP * 0.16 + uT * 0.03), star = step(0.9965, h2(floor(vP * 3.2))) * (0.5 + 0.5 * sin(uT * 1.7 + vP.x * 9.0));
  vec3 voidC = mix(vec3(0.008, 0.004, 0.022), vec3(0.085, 0.028, 0.17), deep * deep * 1.5) + vec3(0.75, 0.68, 1.0) * star * smoothstep(1.0, 4.0, d);
  vec3 c = mix(vec3(0.62, 0.32, 1.0), voidC, inside) + vec3(0.95, 0.86, 1.0) * edge * 0.9 + vec3(0.5, 0.2, 0.95) * exp(-max(d, 0.0) * 0.9) * 0.35;
  float a = max(inside * 0.97, max(edge * 0.95, crack * 0.8));
  gl_FragColor = vec4(c, clamp(a, 0.0, 1.0));
}`;

export class RunView {
  constructor(scene, vfx) { this.scene = scene; this.vfx = vfx; this.g = null; this.key = ''; }
  clear() { if (!this.g) return; this.scene.remove(this.g); this.g.traverse((o) => { if (o.userData.own) { o.geometry.dispose(); o.material.dispose(); } }); this.g = null; this.key = ''; this.glints = null; this.doorsUp = null; }
  build(map) {
    this.clear();
    const R = map.run, g = (this.g = new THREE.Group());
    this.key = R.seed; this.run = R; this.scene.add(g);
    this.gates = []; this.t = 0; this.doorsUp = null; this.shown = '';
    if (R.last) return;
    // the dark: a sheet over the whole ground that knows how far along the way each of its points is
    const geo = new THREE.PlaneGeometry(RUN.R * 2, RUN.R * 2, 110, 110).rotateX(-Math.PI / 2), P = geo.attributes.position, A = new Float32Array(P.count);
    for (let i = 0; i < P.count; i++) A[i] = wayAt(P.getX(i), P.getZ(i), R.flip);
    geo.setAttribute('aWay', new THREE.BufferAttribute(A, 1));
    this.dark = new THREE.Mesh(geo, new THREE.ShaderMaterial({ uniforms: { uAt: { value: -99 }, uT: { value: 0 }, awHeight: { value: heightTex } }, vertexShader: DARK_VS.replace(/SIZE_H/g, HALF.toFixed(1)).replace(/SIZE/g, (HALF * 2).toFixed(1)), fragmentShader: DARK_FS, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5 }));
    this.dark.position.y = 0.05; this.dark.userData.own = true; this.dark.renderOrder = 4; this.dark.frustumCulled = false; this.dark.visible = false;
    g.add(this.dark);
    // the glints: small cut crystals, turning
    const at = glintsOf(R.seed), key = this.key;
    this.at = at;
    loadProp('crystal').then((M) => {
      if (!M || this.key !== key) return;
      const mat = M.material.clone(); if (mat.color) mat.color.set(0xdff4ff); if (mat.emissive) { mat.emissive.set(0x8fdcff); mat.emissiveIntensity = 1.5; }
      const I = new THREE.InstancedMesh(M.geometry, mat, at.length); I.frustumCulled = false; this.sc = 0.62 / Math.max(0.01, M.size.y); this.glints = I; g.add(I);
      for (const ob of map.obstacles) if (ob.kind === 'riftgate') this.gate(ob, M);
    });
  }
  /** A gate: the same crystal, tall and close together, until it opens and they sink. */
  gate(ob, M) {
    const n = Math.floor((ob.hw * 2) / 1.05), mat = M.material.clone(); if (mat.color) mat.color.set(0xb79cff); if (mat.emissive) { mat.emissive.set(0x7a4cff); mat.emissiveIntensity = 0.9; }
    const I = new THREE.InstancedMesh(M.geometry, mat, n), m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), s = new THREE.Vector3(); let seed = 5;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < n; i++) { const x = ob.x - ob.hw + (i + 0.5) * 1.05, h = (1.9 + rnd() * 1.1) / Math.max(0.01, M.size.y); e.set((rnd() - 0.5) * 0.24, rnd() * 6, (rnd() - 0.5) * 0.24); m.compose(v.set(x, heightAt(x, ob.z) - 0.1, ob.z + (rnd() - 0.5) * 0.5), q.setFromEuler(e), s.set(h * 0.95, h, h * 0.95)); I.setMatrixAt(i, m); }
    I.castShadow = true; I.frustumCulled = false; this.g.add(I); this.gates.push({ id: ob.id, I, ob, open: 0 });
  }
  door(d, id) {
    const key = this.key, g = new THREE.Group(), c = new THREE.Color(GIFTS[id].color), y = heightAt(d.x, d.z); g.position.set(d.x, y, d.z); this.g.add(g);
    loadProp('waystone').then((M) => {
      if (!M || this.key !== key) return;
      const mat = M.material.clone(); if (mat.emissive) { mat.emissive.copy(c); mat.emissiveIntensity = 0.5; }
      for (const z of [-1.75, 1.75]) { const m = new THREE.Mesh(M.geometry, mat); m.scale.setScalar(2.7 / Math.max(0.01, M.size.y)); m.position.z = z; m.castShadow = true; g.add(m); }
    });
    return { d, c, id };
  }
  /** Every frame. `D`: the run. */
  step(world, dt) {
    const map = world.map, D = world.delve;
    if (!map || !map.run || !D || !D.run) { if (this.g) this.clear(); return; }
    if (this.key !== map.run.seed || !this.g) this.build(map);
    if (map.run.last) return;
    const V = this.vfx, flip = map.run.flip; this.t += dt;
    // online the dark is told ten times a second: carried on between
    const on = D.dark > -50, speed = ((RUN.stretches * 0 + 1) / RUN.over[Math.min(3, D.room)]) * 230;
    if (!on) this.front = null; else { this.front = this.front == null ? D.dark : this.front + speed * dt; this.front += (D.dark - this.front) * Math.min(1, dt * 4); }
    this.dark.visible = on;
    if (on) {
      const u = this.dark.material.uniforms; u.uAt.value = this.front; u.uT.value = this.t;
      for (let i = 0; i < 2; i++) if (Math.random() < dt * 34) { const p = wayPoint(this.front - Math.random() * 1.5, (Math.random() - 0.5) * 14, flip), y = heightAt(p.x, p.z); V.emit({ x: p.x, y: y + 0.4, z: p.z, n: 1, smoke: true, frame: F.SMOKE, color: 0x140820, alpha: 0.75, size: 1.7, size1: 3.4, life: 1.5, speed: 0.6, up: 1.5 }); if (i) V.emit({ x: p.x, y: y + 0.2, z: p.z, n: 2, frame: F.EMBER, color: 0xe6d4ff, color2: 0x7a3aff, size: 0.2, size1: 0.02, life: 1.1, speed: 1.4, up: 3 }); }
    }
    if (this.glints) {
      const I = this.glints, m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), s = new THREE.Vector3();
      this.at.forEach((a, i) => { const gone = D.got && D.got[i] === '1', k = gone ? 0 : this.sc * (1 + 0.08 * Math.sin(this.t * 3 + i)); e.set(0.3, this.t * 1.8 + i * 0.7, 0); m.compose(v.set(a.x, heightAt(a.x, a.z) + 0.55 + 0.12 * Math.sin(this.t * 2.4 + i * 0.6), a.z), q.setFromEuler(e), s.set(k, k, k)); I.setMatrixAt(i, m); });
      I.instanceMatrix.needsUpdate = true;
    }
    for (const G of this.gates) {
      const shut = map.obstacles.some((o) => o.id === G.id);
      if (!shut) { if (!G.open) for (let i = 0; i < 16; i++) V.emit({ x: G.ob.x + (i / 15 - 0.5) * G.ob.hw * 2, y: 0.8, z: G.ob.z, n: 5, frame: F.SHARD, color: 0xf0e6ff, color2: 0x7a4cff, size: 0.32, life: 0.9, speed: 4, up: 4, grav: 9 }); G.open = Math.min(1, G.open + dt * 1.6); G.I.position.y = -3.4 * G.open * G.open; G.I.visible = G.open < 1; }
    }
    const doors = D.doors ? D.doors.join() : '';
    if (doors !== this.shown) { this.shown = doors; this.doorsUp = D.doors ? doorSpots(D.doors.length, flip).map((d, i) => this.door(d, D.doors[i])) : null; }
    if (this.doorsUp) for (const o of this.doorsUp) if (Math.random() < dt * 30) { const y = heightAt(o.d.x, o.d.z); V.emit({ x: o.d.x, y: y + 0.1, z: o.d.z + (Math.random() - 0.5) * 2.8, n: 1, frame: F.GLOW, color: o.c.getHex(), size: 0.55, size1: 0.1, life: 1.2, up: 2.2, alpha: 0.7 }); V.emit({ x: o.d.x, y: y + 0.1, z: o.d.z + (Math.random() - 0.5) * 2.8, n: 1, frame: F.SPARK, color: 0xffffff, color2: o.c.getHex(), size: 0.16, life: 1, up: 3.2 }); }
  }
  /** A floor that has just struck: stone thrown up along it. */
  bar(ev) {
    const V = this.vfx;
    for (let i = 0; i < 9; i++) { const z = ev.z + (i / 8 - 0.5) * ev.len, y = heightAt(ev.x, z); V.emit({ x: ev.x, y: y + 0.2, z, n: 5, frame: F.SHARD, color: 0xf0e6ff, color2: 0x7a4cff, size: 0.3, life: 0.7, speed: 2.2, up: 7, grav: 14, spread: 1.4 }); V.emit({ x: ev.x, y: y + 0.2, z, n: 1, smoke: true, frame: F.SMOKE, color: 0x4a3a5c, alpha: 0.5, size: 1.3, size1: 2.6, life: 0.8, up: 1.4, speed: 1 }); }
    V.decal({ x: ev.x, z: ev.z, kind: 'crack', size: ev.w * 1.5, color: 0x5a2ab0, dur: 0.9, alpha: 0.8 });
  }
}
