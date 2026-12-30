// How the Mender's three paths look (sim/menderkit.js; docs/design/mender.md): the whale that swims beside a Whalesinger, the red thread between everything a Soulstitcher has sewn, and a Dawnwing's wings, spear and falling light (painted: render/paintfx.js); and each of their skills' moments ('sig' and 'mender' events). Everything here is drawn by the game: no downloads, no generated models.
import * as THREE from 'three';
import { F } from './vfx.js';
import { makeWhale, dropWhale } from './whale.js';
import { heightAt } from './terrain.js'; // (what is drawn by a shader of its own is not lifted over the hills by itself)
import { MPK } from '../sim/menderpaths.js';
import { sprite, paintMat, Wings, paint, DAWN } from './paintfx.js'; // (2.77.5)
/** A flat thing laid over the hills: its corners moved to the ground under them. */
function drape(geo, m, up) { const g = geo.clone(), P = g.attributes.position, v = new THREE.Vector3(); m.updateMatrix(); for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(m.matrix); P.setY(i, (heightAt(v.x, v.z) + up - m.position.y) / m.scale.y); } g.userData.keep = false; m.geometry = g; return m; }

const TAU = Math.PI * 2, SEA = 0x6adcff, FOAM = 0xe8fcff, DEEP = 0x1a78b8, RED = 0xff3a62, SILK = 0xffd6de, WINE = 0x9a1838, SUN = 0xffc648, DAY = 0xfff4cc, EMBER = 0xff8a20;
export const PATH_SIGS = new Set(['rainsong', 'redstring', 'mantle', 'fluke', 'whalesong', 'spout', 'whaleride', 'deepcall', 'bubble', 'tide', 'needle', 'tight', 'pin', 'cradle', 'backstitch', 'patchwork', 'ripper', 'lance', 'snatch', 'sunflash', 'sunwheel', 'larksrise', 'noon', 'heldbreath', 'cocoon', 'foldedwings', 'leviathan', 'redthread', 'highnoon']);
const add = (o) => ({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, ...o });

// ---------------------------------------------------------------- small things to draw with
/** Water thrown up where something comes down or up. */
function splash(R, x, z, r, k = 1) {
  const V = R.vfx, n = Math.round((14 + r * 7) * k);
  V.ring({ x, z, y: 0.14, r0: r * 0.25, r1: r * 1.05, color: FOAM, dur: 0.42, thick: 0.16 }); R.later(0.08, () => V.ring({ x, z, y: 0.12, r0: r * 0.2, r1: r * 0.85, color: SEA, dur: 0.5, thick: 0.1 }));
  for (let i = 0; i < n; i++) { const a = (i / n) * TAU + Math.random() * 0.3, d = r * (0.55 + Math.random() * 0.4); V.emit({ x: x + Math.cos(a) * d, y: 0.2, z: z + Math.sin(a) * d, n: 1, frame: F.DOT, color: 0xffffff, color2: SEA, size: 0.26 + 0.22 * Math.random(), size1: 0.08, life: 0.5 + 0.35 * Math.random(), speed: 1.6, dir: a, cone: 0.4, up: (5.5 + 5 * Math.random()) * (0.75 + 0.1 * r), grav: 18, stretch: 0.7 }); }
  V.emit({ x, y: 0.4, z, n: Math.round(8 * k), frame: F.SMOKE, color: FOAM, color2: 0x9ad8f0, size: r * 0.34, size1: r * 0.8, life: 0.5, speed: r * 1.1, up: 1.6, alpha: 0.34 });
}
/** Feathers, drifting down. */
const feathers = (V, x, z, n, r = 1.2, y = 1.6) => V.emit({ x, y, z, n, frame: F.FEATHER, color: 0xffffff, color2: 0xffe6a0, size: 0.4, life: 1.1, speed: 2.4, up: 1.6, grav: 3, drag: 2, spin: 4, spread: r });
/** A burst of day, painted: feathers and light thrown out from under her. */
function dawn(R, x, z, r, k = 1) {
  const V = R.vfx, y = heightAt(x, z); sprite(V, 'dw_burst', { x, z, y: y + 0.16, w: r * 2.5, h: r * 2.5, dir: Math.random() * TAU, spin: 0.35, dur: 0.62 * Math.max(0.85, k * 0.9), draw: 0.1, way: 'out', grow: [0.72, 1.08], out: 0.22, glow: 0.72, alpha: 0.9 });
  feathers(V, x, z, Math.round(9 * k), r * 0.5);
}
/** A spear of light coming down point first, and what it does to the ground. h: how tall. */
function falling(R, x, z, h = 4, r = 2.4, { wait = 0, glow = 1.25, burst = true, stay = 0.42 } = {}) {
  const V = R.vfx, y = heightAt(x, z); sprite(V, 'dw_spear', { x, z, y: y - h * 0.06, w: h * 0.47, h, stand: true, feet: true, tip: true, wait, dur: 0.13 + stay, draw: 0.13, rise: [h * 1.5, 0], fall: true, out: 0.42, glow, order: 8 });
  if (burst) R.later(wait + 0.12, () => { sprite(V, 'dw_burst', { x, z, y: y + 0.14, w: r * 2.3, h: r * 2.3, dir: Math.random() * TAU, dur: 0.44, draw: 0.08, way: 'out', grow: [0.7, 1.05], out: 0.2, glow: 0.72, alpha: 0.85 }); feathers(V, x, z, 3, r * 0.4); });
}
/** Painted wings folding round somebody: the shield she leaves on them. */
const under = (R, x, z, k = 1, follow = null) => sprite(R.vfx, 'dw_wing', { x, z, y: heightAt(x, z) + 1.25, w: 3.4 * k, h: 2.2 * k, stand: true, dur: 0.85, draw: 0.14, grow: [1.5, 0.86], out: 0.42, glow: 1.2, follow, order: 9 });
/** A thread shot from one place to another. */
const thread = (V, x0, z0, x1, z1, { w = 0.13, dur = 0.45, draw = 0.07, y = 1.1 } = {}) => { V.slashLine({ x0, z0, x1, z1, y, width: w * 3.2, color: RED, color2: WINE, dur, draw }); V.slashLine({ x0, z0, x1, z1, y: y + 0.02, width: w, color: 0xffffff, color2: SILK, dur: dur * 0.8, draw }); };
/** A stitch: a small bright cross where the needle has gone through. */
const stitch = (V, x, z, s = 0.6) => { for (const a of [0.8, -0.8]) V.slashLine({ x0: x - Math.cos(a) * s, z0: z - Math.sin(a) * s, x1: x + Math.cos(a) * s, z1: z + Math.sin(a) * s, y: 1.25, width: 0.16, color: 0xffffff, color2: RED, dur: 0.3, draw: 0.08 }); };

const VUV = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';

// ---------------------------------------------------------------- the seam: a ribbon that faces the camera, hung between everything sewn
const LINKS = 44, SEG = 10;
class Seam {
  constructor(R) {
    const n = LINKS * (SEG + 1) * 2, g = new THREE.BufferGeometry(), ix = []; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2).setUsage(THREE.DynamicDrawUsage));
    for (let l = 0; l < LINKS; l++) for (let i = 0; i < SEG; i++) { const a = (l * (SEG + 1) + i) * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } g.setIndex(ix); g.userData.keep = true;
    this.U = { uT: { value: 0 } };
    this.m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: this.U, vertexShader: VUV, fragmentShader: 'uniform float uT; varying vec2 vUv; void main() { float s = abs(vUv.y - 0.5) * 2.0, core = 1.0 - smoothstep(0.10, 0.34, s), glow = pow(1.0 - s, 2.0), tw = 0.75 + 0.25 * sin(vUv.x * 30.0), p = pow(max(0.0, sin(vUv.x * 3.1416 * 0.7 - uT * 5.0)), 14.0); vec3 c = mix(vec3(0.95, 0.10, 0.28), vec3(1.0, 0.82, 0.86) * tw, core) + p * vec3(0.5); gl_FragColor = vec4(c, max(core * 0.95, glow * (0.32 + 0.5 * p))); }' }));
    this.m.frustumCulled = false; this.m.renderOrder = 6; R.scene.add(this.m); this.n = 0;
  }
  begin(t) { this.n = 0; this.U.uT.value = t; }
  link(a, b, cam, w = 0.17) {
    if (this.n >= LINKS) return; const P = this.m.geometry.attributes.position, Q = this.m.geometry.attributes.uv, L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), sag = Math.min(0.5, 0.05 * L), at = [0, 0, 0], dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2]; let k = this.n++ * (SEG + 1) * 2;
    for (let i = 0; i <= SEG; i++) {
      const t = i / SEG; at[0] = a[0] + dx * t; at[1] = a[1] + dy * t - sag * 4 * t * (1 - t); at[2] = a[2] + dz * t; const vx = cam.x - at[0], vy = cam.y - at[1], vz = cam.z - at[2]; let nx = dy * vz - dz * vy, ny = dz * vx - dx * vz, nz = dx * vy - dy * vx; const q = (w * 0.5) / (Math.hypot(nx, ny, nz) || 1); nx *= q; ny *= q; nz *= q;
      P.setXYZ(k, at[0] + nx, at[1] + ny, at[2] + nz); Q.setXY(k++, t * L * 0.5, 0); P.setXYZ(k, at[0] - nx, at[1] - ny, at[2] - nz); Q.setXY(k++, t * L * 0.5, 1);
    }
  }
  end() { this.m.visible = this.n > 0; if (this.n) { this.m.geometry.attributes.position.needsUpdate = this.m.geometry.attributes.uv.needsUpdate = true; this.m.geometry.setDrawRange(0, this.n * SEG * 6); } }
}

// ---------------------------------------------------------------- things that stand in the world for a while
const BUBBLE = 'varying vec3 vN, vV; uniform float uT, uA; void main() { float f = 1.0 - abs(dot(normalize(vN), normalize(vV))); vec3 c = 0.5 + 0.5 * cos(vec3(0.0, 2.1, 4.2) + f * 7.0 + uT + vN.y * 3.0); gl_FragColor = vec4(mix(vec3(0.75, 0.95, 1.0), c, 0.35), uA * (0.10 + 0.85 * pow(f, 2.2))); }', NV = 'varying vec3 vN, vV; void main() { vec4 p = modelViewMatrix * vec4(position, 1.0); vN = normalMatrix * normal; vV = -p.xyz; gl_Position = projectionMatrix * p; }';
let GEOS = null;
const geos = () => GEOS || (GEOS = (() => {
  const web = []; for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; web.push(Math.cos(a) * 0.04, 0, Math.sin(a) * 0.04, Math.cos(a), 0, Math.sin(a)); } // spokes, then rings that sag between them
  for (const r of [0.24, 0.42, 0.6, 0.8, 1]) for (let i = 0; i < 12; i++) for (let k = 0; k < 4; k++) { const f = (j) => { const t = j / 4, a = ((i + t) / 12) * TAU, q = r * (1 - 0.10 * Math.sin(t * Math.PI)); web.push(Math.cos(a) * q, 0, Math.sin(a) * q); }; f(k); f(k + 1); }
  const G = { web: new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(web, 3)), ball: new THREE.SphereGeometry(1, 28, 18), pin: new THREE.CylinderGeometry(0.075, 0.012, 2.9, 10).translate(0, 1.35, 0), eye: new THREE.TorusGeometry(0.17, 0.045, 8, 20).scale(0.7, 1.5, 1).translate(0, 2.95, 0), wall: null };
  { const n = 28, h = 10, P = [], U = [], I = []; for (let i = 0; i <= n; i++) for (let j = 0; j <= h; j++) { const s = i / n - 0.5, t = j / h, edge = 1 - Math.pow(Math.abs(s) * 2, 4), y = 2.5 * t * (0.4 + 0.6 * edge), x = -1.7 + 2.0 * Math.pow(t, 1.4) + 0.75 * Math.pow(t, 4) - Math.abs(s) * 1.1; P.push(x, y * (1 - 0.18 * Math.pow(t, 6)), s); U.push(i / n, t); } for (let i = 0; i < n; i++) for (let j = 0; j < h; j++) { const a = i * (h + 1) + j; I.push(a, a + h + 1, a + 1, a + 1, a + h + 1, a + h + 2); } G.wall = new THREE.BufferGeometry(); G.wall.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); G.wall.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); G.wall.setIndex(I); }
  for (const g of Object.values(G)) g.userData.keep = true; return G;
})());
const POOL = 'uniform float uT, uA; varying vec2 vUv; void main() { vec2 p = vUv * 2.0 - 1.0; float r = length(p), a = atan(p.y, p.x), s = a * 3.0 + 6.0 / (r + 0.22) - uT * 4.5, arm = pow(0.5 + 0.5 * sin(s), 3.0), fine = pow(0.5 + 0.5 * sin(s * 2.0 + r * 9.0), 6.0), e = smoothstep(1.0, 0.82, r); vec3 c = mix(vec3(0.01, 0.07, 0.16), vec3(0.08, 0.42, 0.66), smoothstep(0.0, 0.9, r)) + vec3(0.55, 0.92, 1.0) * (arm * 0.55 + fine * 0.35) * smoothstep(0.08, 0.5, r); float rim = smoothstep(0.80, 0.90, r) * smoothstep(1.0, 0.92, r); c += rim * vec3(0.30, 0.45, 0.50); c = pow(c, vec3(1.7)); gl_FragColor = vec4(c, uA * e * (0.50 + 0.28 * arm)); }';
const WALL = 'uniform float uT, uA; varying vec2 vUv; void main() { float t = vUv.y, e = 1.0 - pow(abs(vUv.x - 0.5) * 2.0, 6.0), st = pow(0.5 + 0.5 * sin(vUv.x * 60.0 + sin(vUv.x * 13.0) * 4.0 + t * 7.0 - uT * 9.0), 3.0), foam = smoothstep(0.72, 1.0, t + 0.10 * sin(vUv.x * 40.0 + uT * 12.0)) + smoothstep(0.12, 0.0, t); vec3 c = mix(vec3(0.03, 0.22, 0.42), vec3(0.20, 0.72, 0.92), t) + st * vec3(0.25, 0.5, 0.55) * 0.6; c = mix(c, vec3(0.93, 1.0, 1.0), clamp(foam, 0.0, 1.0)); c = pow(c, vec3(1.6)); gl_FragColor = vec4(c, uA * e * (0.62 + 0.3 * foam)); }';

/** (sigfx.js sigShotView) the pool, the wave, the pin. */
export const isPathShot = (fx) => fx === 'deepcall' || fx === 'tide' || fx === 'pin';
export function pathShot(R, pr) {
  const G = geos(), hub = new THREE.Mesh(R.geo('menderhub', () => new THREE.BufferGeometry()), new THREE.MeshBasicMaterial({ visible: false })), U = { uT: { value: 0 }, uA: { value: 0 } }; let it;
  if (pr.fx === 'deepcall') { it = new THREE.Mesh(R.geo('menderpool', () => new THREE.RingGeometry(0.001, 1, 56, 7).rotateX(-Math.PI / 2)), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: U, vertexShader: VUV, fragmentShader: POOL })); it.scale.set(MPK.deep.r * 1.08, 1, MPK.deep.r * 1.08); it.position.set(pr.x, 0, pr.z); drape(it.geometry, it, 0.08); it.position.set(0, 0, 0); it.renderOrder = 2; }
  else if (pr.fx === 'tide') { it = new THREE.Mesh(G.wall, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: U, vertexShader: VUV, fragmentShader: WALL })); it.scale.set(1, 1, MPK.tide.w); it.renderOrder = 4; }
  else { it = new THREE.Group(); const steel = new THREE.MeshStandardMaterial({ color: 0xe8e4ee, metalness: 0.85, roughness: 0.22, emissive: 0xc03058, emissiveIntensity: 0.35 }); const a = new THREE.Mesh(G.pin, steel), b = new THREE.Mesh(G.eye, steel); a.castShadow = true; it.add(a, b); it.rotation.z = 0.14; }
  hub.add(it); hub.userData.it = it; hub.userData.U = U; hub.userData.t0 = R.time; hub.userData.path = pr.fx; return hub;
}
export function pathShotStep(R, pr, m) {
  const D = m.userData, t = R.time - D.t0, V = R.vfx, out = Math.min(1, Math.max(0, (pr.life ?? 1) / 0.3)), up = Math.min(1, t / 0.25); m.position.set(pr.x, pr.fx === 'tide' ? heightAt(pr.x, pr.z) : 0, pr.z); D.U.uT.value = R.time; D.U.uA.value = up * (pr.fx === 'tide' ? 0.9 : out);
  if (pr.fx === 'deepcall') { if (Math.random() < 0.7) { const a = Math.random() * TAU, d = MPK.deep.r * (0.5 + 0.5 * Math.random()); V.emit({ x: pr.x + Math.cos(a) * d, y: 0.25, z: pr.z + Math.sin(a) * d, n: 1, frame: F.DOT, color: FOAM, color2: SEA, size: 0.34, size1: 0.08, life: 0.8, vx: -Math.cos(a) * d * 0.9 - Math.sin(a) * 4, vz: -Math.sin(a) * d * 0.9 + Math.cos(a) * 4, up: 0.8, alpha: 0.9 }); } }
  else if (pr.fx === 'tide') {
    const dx = pr.x - (D.lx ?? pr.x), dz = pr.z - (D.lz ?? pr.z); if (Math.hypot(dx, dz) > 0.001) D.dir = Math.atan2(dz, dx); D.lx = pr.x; D.lz = pr.z; const a = D.dir ?? 0; D.it.rotation.y = -a; D.it.scale.y = 0.35 + 0.65 * up;
    for (let i = 0; i < 3; i++) { const s = (Math.random() - 0.5) * MPK.tide.w, x = pr.x - Math.sin(a) * s, z = pr.z + Math.cos(a) * s; V.emit({ x: x + Math.cos(a) * 0.5, y: i ? 0.2 : 2.2, z: z + Math.sin(a) * 0.5, n: 1, frame: i === 2 ? F.SMOKE : F.DOT, color: 0xffffff, color2: SEA, size: i === 2 ? 0.8 : 0.42, size1: i === 2 ? 1.5 : 0.1, life: 0.5, speed: 5, dir: a, cone: 0.9, up: 2.5 + 2 * Math.random(), grav: 13, alpha: i === 2 ? 0.35 : 1 }); }
  } else { const k = Math.min(1, t / 0.14); D.it.position.y = 7 * (1 - k) * (1 - k); D.it.scale.setScalar(out * 0.98 + 0.001); D.it.rotation.x = k >= 1 ? 0.09 * Math.sin((t - 0.14) * 46) * Math.exp(-(t - 0.14) * 8) : 0; }
}

// ---------------------------------------------------------------- the view: what is there from moment to moment
/** (2.103.0) Where her back is, this frame: the bone between the shoulders. They hung at a height that was written down, which was her waist, and stayed there while she leaned or leapt. */
const backAt = new THREE.Vector3();
function backOf(w, g) {
  if (!w.bone || w.boneOf !== g || !isUnder(w.bone, g)) { w.bone = null; w.boneOf = g; g.traverse((o) => { if (!w.bone && o.isBone && /Spine0?2$/.test(o.name) && shown(o, g)) w.bone = o; }); }
  return w.bone ? w.bone.getWorldPosition(backAt) : null;
}
const isUnder = (o, g) => { for (let q = o; q; q = q.parent) if (q === g) return true; return false; };
const shown = (o, g) => { for (let q = o; q && q !== g; q = q.parent) if (!q.visible) return false; return true; };
export class MenderPathView {
  constructor(R) { this.R = R; this.whales = new Map(); this.wings = new Map(); this.wheels = new Map(); this.webs = new Map(); this.bubbles = new Map(); this.beat = 0; }
  update(world, dt) {
    const R = this.R, me = world.player, allies = world.allies ? world.allies() : [], pid = world.cur ? world.cur.pid : 0, who = [];
    if (me) who.push({ pid, p: me, x: R.hero ? R.hero.group.position.x : me.x, z: R.hero ? R.hero.group.position.z : me.z, whale: me.whale, big: me.form && me.form.id === 'whalesinger', ids: me.sewIds, ride: me.ride && me.ride.k === 'whale', wheel: me.sunwheel, web: me.cradle, bubble: me.bubble && me.halo > 0, rain: me.rain, mantle: me.mantle, red: me.redT > world.time ? me.redBy : null, form: me.form && me.form.id, dead: me.dead, dawn: me.spec === 'dawnwing', rides: !!me.mnt, lift: me.lift || 0, fast: !!(me.dash || me.leap), hid: me.hideT > 0, g: R.hero && R.hero.group });
    for (const a of allies) if (a.whale || a.sewIds || a.wheel || a.bubble || a.rain || a.mantle || a.red != null || a.spec === 'dawnwing') who.push({ pid: a.pid, x: a.x, z: a.z, whale: a.whale, big: a.form === 'whalesinger', ids: a.sewIds, ride: a.ridden, wheel: a.wheel, bubble: a.bubble, rain: a.rain, mantle: a.mantle, red: a.red ?? null, form: a.form, dead: a.dead, dawn: a.spec === 'dawnwing', rides: !!a.mnt, lift: a.lift || 0, fast: !!(a.dash || a.leap), hid: a.hide, g: (R.allyViews && R.allyViews.get(a.pid) && R.allyViews.get(a.pid).model || {}).group });
    if (!who.some((h) => h.whale || h.ids || h.wheel || h.web || h.bubble || h.rain || h.mantle || h.red != null || h.dawn) && !this.whales.size && !this.wings.size && !this.wheels.size && !this.webs.size && !this.bubbles.size) { if (this.seam) this.seam.m.visible = false; return; }
    this.beat -= dt; const beat = this.beat <= 0; if (beat) this.beat = 0.05;
    // the whales
    const seen = new Set();
    for (const h of who) if (h.whale && !h.dead && !(world.map && world.map.alone) /* (2.102.0) in her own past she had not met it */) {
      seen.add(h.pid); let g = this.whales.get(h.pid); if (!g) { g = makeWhale(); g.position.set(h.whale.x, 1.7, h.whale.z); R.scene.add(g); this.whales.set(h.pid, g); splash(R, h.whale.x, h.whale.z, 1.6, 0.7); g.userData.in = 0; }
      const D = g.userData, U = D.U, under = h.whale.under > world.time, k = 1 - Math.exp(-dt * 11), wx = h.ride ? h.x : h.whale.x, wz = h.ride ? h.z : h.whale.z; D.in = Math.min(1, D.in + dt * 2); U.uT.value += dt * (h.ride ? 1.8 : 1); D.slap += dt;
      g.position.x += (wx - g.position.x) * (h.ride ? 1 : k); g.position.z += (wz - g.position.z) * (h.ride ? 1 : k);
      D.big += ((h.big ? 1.75 : 1) - D.big) * Math.min(1, dt * 4); const want = under ? -2.8 : h.ride ? 0.55 : 1.75 + 0.45 * (D.big - 1) + 0.16 * Math.sin(R.time * 1.4); let jump = 0;
      if (D.jump != null) { D.jump += dt / 0.7; if (D.jump >= 1) { D.jump = null; splash(R, g.position.x, g.position.z, 4.4, 1); R.shake = Math.max(R.shake || 0, 0.3); } else jump = Math.sin(D.jump * Math.PI) * 3.4; }
      D.rise = Math.max(0, (D.rise || 0) - dt); D.y += (want - D.y) * Math.min(1, dt * (D.rise ? 30 : under ? 5 : 7)); g.position.y = D.y + jump + heightAt(g.position.x, g.position.z); g.visible = D.y > -2.6;
      const ry = Math.PI / 2 - h.whale.a, dr = Math.atan2(Math.sin(ry - g.rotation.y), Math.cos(ry - g.rotation.y)); g.rotation.y += dr * Math.min(1, dt * 7); D.tilt.rotation.z = Math.max(-0.5, Math.min(0.5, -dr * 0.7));
      const s = D.slap, sl = s < 0.16 ? s / 0.16 : s < 0.28 ? 1 - (s - 0.16) / 0.12 * 1.7 : s < 0.6 ? -0.7 * (1 - (s - 0.28) / 0.32) : 0; U.uSlap.value = sl; D.tilt.rotation.x = (D.jump != null ? -Math.cos(D.jump * Math.PI) * 0.9 : 0) + sl * 0.22 + (under ? 0.7 : 0);
      g.scale.setScalar(D.big * (0.4 + 0.6 * D.in) * 0.92); U.uGlow.value = Math.max(h.big ? 0.35 : 0, (D.glow = Math.max(0, (D.glow || 0) - dt * 2.2))); U.uA.value = D.in * 0.96;
      if (beat && !under && Math.random() < 0.5) R.vfx.emit({ x: g.position.x + (Math.random() - 0.5) * 1.6, y: D.y - 0.4, z: g.position.z + (Math.random() - 0.5) * 1.6, n: 1, frame: F.DOT, color: FOAM, color2: SEA, size: 0.2, life: 1, up: -0.6, speed: 0.3, alpha: 0.8 });
      if (h.ride && beat) { const a = h.whale.a; for (const o of [-1, 1]) R.vfx.emit({ x: h.x - Math.sin(a) * o * 0.9, y: 0.2, z: h.z + Math.cos(a) * o * 0.9, n: 2, frame: F.DOT, color: 0xffffff, color2: SEA, size: 0.5, size1: 0.1, life: 0.5, speed: 5, dir: a + Math.PI + o * -0.9, cone: 0.5, up: 5, grav: 15 }); }
    }
    for (const [id, g] of this.whales) if (!seen.has(id)) { dropWhale(g); this.whales.delete(id); }
    // the seam
    if (who.some((h) => h.ids || (h.red != null && h.red !== h.pid))) {
      const S = this.seam || (this.seam = new Seam(R)), cam = R.camera.position; S.begin(R.time);
      for (const h of who) if (h.ids && !h.dead) {
        const P = h.ids.map((id) => world.enemies.find((e) => e.id === id)).filter((e) => e && !e.dead).map((e) => { const v = R.views.get(e.id), g = v && v.model && v.model.group; return [g ? g.position.x : e.x, 0.75 + 0.55 * Math.min(3, e.radius || 0.5) + heightAt(e.x, e.z), g ? g.position.z : e.z]; });
        let at = [h.x, 1.15 + heightAt(h.x, h.z), h.z]; const left = P.slice(); let first = true; // (from her hand to the nearest, and on from each to the nearest left)
        while (left.length) { let b = 0, best = 1e9; left.forEach((q, i) => { const d = Math.hypot(q[0] - at[0], q[2] - at[2]); if (d < best) { best = d; b = i; } }); const q = left.splice(b, 1)[0]; if (best < 26) S.link(at, q, cam, first ? 0.10 : 0.19); at = q; first = false; }
      }
      // (2.77.4) her red string, from her wrist to each friend's
      for (const h of who) if (h.red != null && h.red !== h.pid && !h.dead) { const o = who.find((q) => q.pid === h.red); if (o) S.link([o.x, 1.2 + heightAt(o.x, o.z), o.z], [h.x, 1.2 + heightAt(h.x, h.z), h.z], cam, 0.15); }
      S.end();
    } else if (this.seam) this.seam.m.visible = false;
    // a Dawnwing's wings: always there, and wider the higher she is
    for (const h of who) {
      let w = this.wings.get(h.pid); if (!h.dawn || !h.g) { if (w) { w.drop(); this.wings.delete(h.pid); } continue; }
      if (!w) { DAWN.forEach(paint); w = new Wings(R.scene); this.wings.set(h.pid, w); } if (w.g.parent !== R.scene) R.scene.add(w.g);
      const P = h.g.position, B = backOf(w, h.g); w.update({ x: B ? B.x : P.x, y: B ? B.y + 0.1 : P.y + 1.6, z: B ? B.z : P.z, yaw: h.g.rotation.y }, h.lift, dt, { fast: h.fast || !!(h.p && h.p.moveTarget && h.form), hide: h.dead || h.hid || h.rides /* (2.103.0) folded away in the saddle */ || !h.g.visible, form: h.form === 'dawnwing', cam: R.camera.position });
      if (beat && h.lift >= 3 && !h.hid && Math.random() < 0.3) R.vfx.emit({ x: P.x, y: P.y + 1.5, z: P.z, n: 1, frame: F.FEATHER, color: 0xffffff, color2: SUN, size: 0.3, life: 1, speed: 0.9, up: 0.5, grav: 1.4, spin: 3, spread: 0.8 });
      // the spear wheeling round her
      let q = this.wheels.get(h.pid); if (h.wheel && !h.dead) {
        if (!q) { q = new THREE.Group(); const flat = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), a = new THREE.Mesh(flat, paintMat('dw_wheel', { glow: 0.7 })), b = new THREE.Mesh(flat, paintMat('dw_sweep', { glow: 0.85 })), c = new THREE.Mesh(flat, b.material); a.scale.set(2.3, 1, 2.3); b.scale.set(2.5, 1, 2.5); c.scale.set(-2.5, 1, -2.5); b.position.y = 0.05; c.position.y = 0.05; for (const m of [a, b, c]) { m.renderOrder = 6; q.add(m); } R.scene.add(q); this.wheels.set(h.pid, q); q.userData.t = 0; }
        q.userData.t += dt; const k = Math.min(1, q.userData.t / 0.2), r = MPK.wheel.r; q.position.set(P.x, P.y + 0.95, P.z); q.scale.set(r * k, 1, r * k); q.children[0].material.uniforms.uA.value = 0.7; q.children[0].rotation.y = R.time * 5; q.children[1].rotation.y = q.children[2].rotation.y = R.time * 13;
      } else if (q) { R.scene.remove(q); q.children[0].geometry.dispose(); q.children.forEach((m) => m.material.dispose()); this.wheels.delete(h.pid); }
    }
    for (const M of [this.wings, this.wheels]) for (const [id, w] of M) if (!who.some((h) => h.pid === id)) { if (w.drop) w.drop(); else { R.scene.remove(w); w.children[0].geometry.dispose(); w.children.forEach((m) => m.material.dispose()); } M.delete(id); }
    // the web, the bubble, the wings that turn
    for (const h of who) {
      if (h.dead) { /* nothing on the fallen */ } else {
        if (h.rain && beat) for (let i = 0; i < 3; i++) { const a = Math.random() * TAU, d = Math.sqrt(Math.random()) * 1.7, x = h.x + Math.cos(a) * d, z = h.z + Math.sin(a) * d; R.vfx.emit({ x, y: 4.6 + Math.random(), z, n: 1, frame: F.DOT, color: 0xffffff, color2: SEA, size: 0.26, size1: 0.12, life: 0.34, up: -14, speed: 0.1, stretch: 3.4, alpha: 0.9 }); if (i === 0) R.vfx.ring({ x, z, y: 0.08, r0: 0.05, r1: 0.5, color: FOAM, dur: 0.3, thick: 0.12 }); }
        if (h.red != null && beat && Math.random() < 0.6) { const a = R.time * 5 + h.pid, x = h.x + Math.cos(a) * 0.75, z = h.z + Math.sin(a) * 0.75; R.vfx.emit({ x, y: 0.5 + 0.9 * (0.5 + 0.5 * Math.sin(R.time * 3)), z, n: 1, frame: F.WISP, color: SILK, color2: RED, size: 0.34, life: 0.45, up: 1.2, speed: 0.3 }); }
        if (h.mantle && beat && (h.mantleT = Math.random()) < 0.22) R.vfx.emit({ x: h.x + (Math.random() - 0.5) * 2, y: 1.9, z: h.z + (Math.random() - 0.5) * 2, n: 1, frame: F.FEATHER, color: 0xffffff, color2: SUN, size: 0.34, life: 0.9, up: -0.4, speed: 0.4, spin: 3 });
      }
      const W = h.web; let g = this.webs.get(h.pid);
      if (W) { if (!g) { g = new THREE.Group(); const G = geos(), a = new THREE.LineSegments(G.web, new THREE.LineBasicMaterial(add({ color: 0xff8aa2, opacity: 0.95 }))), b = new THREE.LineSegments(G.web, new THREE.LineBasicMaterial(add({ color: RED, opacity: 0.55 }))); b.position.y = 0.28; b.scale.setScalar(0.985); g.add(a, b); g.userData.t = 0; R.scene.add(g); this.webs.set(h.pid, g); } g.userData.t += dt; const k = Math.min(1, g.userData.t / 0.22); g.position.set(W.x, 0.14, W.z); g.scale.set(W.r * k, 1, W.r * k); g.rotation.y = 0.12 * Math.sin(R.time * 2.2); if (beat) { const a = Math.random() * TAU; R.vfx.emit({ x: W.x + Math.cos(a) * W.r, y: 0.3, z: W.z + Math.sin(a) * W.r, n: 1, frame: F.WISP, color: SILK, color2: RED, size: 0.4, life: 0.5, up: 1.2 }); } }
      else if (g) { R.scene.remove(g); g.children.forEach((c) => c.material.dispose()); this.webs.delete(h.pid); }
      let b = this.bubbles.get(h.pid); if (h.bubble) { if (!b) { b = new THREE.Mesh(geos().ball, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT: { value: 0 }, uA: { value: 0 } }, vertexShader: NV, fragmentShader: BUBBLE })); b.renderOrder = 7; R.scene.add(b); this.bubbles.set(h.pid, b); } const U = b.material.uniforms; U.uT.value = R.time; U.uA.value = Math.min(1, U.uA.value + dt * 5); b.position.set(h.x, 1.05 + heightAt(h.x, h.z), h.z); b.scale.set(1.25 + 0.03 * Math.sin(R.time * 5), 1.32 + 0.03 * Math.cos(R.time * 5), 1.25 + 0.03 * Math.sin(R.time * 5)); } else if (b) { R.scene.remove(b); b.material.dispose(); this.bubbles.delete(h.pid); }
    }
    for (const M of [this.webs, this.bubbles]) for (const [id, g] of M) if (!who.some((h) => h.pid === id)) { R.scene.remove(g); M.delete(id); }
  }
}
const view = (R) => R.menderPaths || (R.menderPaths = new MenderPathView(R));
const whaleOf = (R, ev) => view(R).whales.get(ev.pid ?? ev.hero ?? 0) || (view(R).whales.size === 1 ? [...view(R).whales.values()][0] : null);

/** 'mender' events of the paths. */
export function menderPathEv(R, ev) {
  const V = R.vfx, k = ev.k;
  if (k === 'climb') { feathers(V, ev.x, ev.z, 2 + ev.n, 0.5, 1.4); if (ev.full) sprite(V, 'dw_glint', { x: ev.x, z: ev.z, y: heightAt(ev.x, ev.z) + 2.1, w: 3.2, h: 3.2, stand: true, dur: 0.4, draw: 0.06, grow: [0.4, 1.1], out: 0.3, glow: 1.5, order: 9 }); }
  else if (k === 'under') { for (const [x, z] of ev.to || []) under(R, x, z, 0.8 + 0.12 * ev.n); }
  else if (k === 'spear') { falling(R, ev.x, ev.z, ev.big ? 7 : 4.4, ev.r * (ev.big ? 1 : 0.8)); R.shake = Math.max(R.shake || 0, ev.big ? 0.22 : 0.08); }
  else if (k === 'answer') { dawn(R, ev.x, ev.z, ev.r, 0.9); R.shake = Math.max(R.shake || 0, 0.14); }
  else if (k === 'rush') { // under where it was, and up where it is wanted, in the time it takes to look
    const g = whaleOf(R, ev); splash(R, ev.fx, ev.fz, 2.6, 0.7); if (g) { const D = g.userData; g.position.set(ev.x, -3, ev.z); D.y = -3; D.rise = 0.3; D.jump = ev.up ? 0.12 : 0.5; D.glow = 1.6; } R.later(0.06, () => splash(R, ev.x, ev.z, ev.r * 0.8, 1.5)); V.impact({ x: ev.x, z: ev.z, radius: ev.r * 0.7, color: SEA, color2: DEEP, kind: 'crack' }); R.shake = Math.max(R.shake || 0, 0.35);
  }
  else if (k === 'slap' || k === 'breach') { const g = whaleOf(R, ev); if (g) { if (k === 'breach') g.userData.jump = 0; else g.userData.slap = 0; } R.later(k === 'breach' ? 0.7 : 0.2, () => splash(R, ev.x, ev.z, ev.r * 0.8, k === 'breach' ? 0.3 : 0.6)); }
  else if (k === 'echo') { // sound between the two of them: rings that run along the line, both ways, with the light bent round it
    const g = whaleOf(R, ev), dx = ev.tx - ev.x, dz = ev.tz - ev.z, L = Math.hypot(dx, dz) || 1, a = Math.atan2(dz, dx), n = Math.max(3, Math.round(L / 1.4)); if (g) g.userData.glow = 1;
    V.wake({ x0: ev.x, z0: ev.z, x1: ev.tx, z1: ev.tz, y: 1, width: 1.5, color: FOAM, color2: SEA, dur: 0.42, draw: 0.12 });
    for (let i = 0; i <= n; i++) R.later(0.12 * (i / n), () => { const x = ev.x + (dx * i) / n, z = ev.z + (dz * i) / n; V.fan({ x: x - Math.cos(a) * 1.2, z: z - Math.sin(a) * 1.2, y: 0.18, dir: a, angle: 1.5, inner: 0.8, r0: 0.8, r1: 2.1, color: ev.n ? FOAM : SEA, dur: 0.34, alpha: ev.n ? 0.85 : 0.4 }); });
  } else if (k === 'slip') V.wake({ x0: ev.x, z0: ev.z, x1: ev.tx, z1: ev.tz, y: 0.8, width: 1.7, color: FOAM, color2: SEA, dur: 0.6, draw: 0.24 });
  else if (k === 'sew') { stitch(V, ev.x, ev.z, 0.7); V.emit({ x: ev.x, y: 1.2, z: ev.z, n: 5, frame: F.WISP, color: SILK, color2: RED, size: 0.34, life: 0.45, speed: 3, up: 1 }); }
  else if (k === 'seam') for (const [x, z] of ev.to || []) { V.emit({ x, y: 1.1, z, n: 3, frame: F.SPARK, color: 0xffffff, color2: RED, size: 0.36, life: 0.28, speed: 5, stretch: 2 }); V.slashLine({ x0: ev.x, z0: ev.z, x1: x, z1: z, y: 1.1, width: 0.34, color: 0xffffff, color2: RED, dur: 0.2, draw: 0.09 }); }
}

/** A skill's moments ('sig' events). */
export function menderPathSig(R, ev) {
  const V = R.vfx, k = ev.k, s = ev.sig, shake = (v) => { if (!ev.ally) R.shake = Math.max(R.shake || 0, v); }, c = Math.cos(ev.dir || 0), n = Math.sin(ev.dir || 0);
  const dome = (col, col2, frame) => { V.emit({ x: ev.x, y: 1, z: ev.z, n: 26, frame, color: 0xffffff, color2: col, size: 0.5, life: 0.7, speed: 5, up: 3, drag: 3, spin: 3 }); V.ring({ x: ev.x, z: ev.z, r0: 0.5, r1: 4, color: col2, dur: 0.4, thick: 0.12 }); };
  switch (s) {
    // (2.77.4) S, each path's own
    case 'rainsong': { const g = whaleOf(R, ev); if (g) { g.userData.glow = 2; if (!ev.again) g.userData.jump = 0.1; } splash(R, ev.x, ev.z, 5.5, ev.again ? 0.6 : 1.1); for (let i = 0; i < 3 && !ev.again; i++) R.later(i * 0.12, () => V.ring({ x: ev.x, z: ev.z, y: 0.2, r0: 1, r1: ev.r * (1 - i * 0.12), color: i % 2 ? SEA : FOAM, dur: 0.7, thick: 0.035 })); for (const [x, z] of ev.at || []) V.emit({ x, y: 4.5, z, n: 16, frame: F.DOT, color: 0xffffff, color2: SEA, size: 0.34, life: 0.36, up: -13, speed: 0.3, stretch: 3, spread: 1.4 }); shake(0.16); break; }
    case 'redstring': { for (const [x, z] of ev.at || []) { if (Math.hypot(x - ev.x, z - ev.z) > 0.6) thread(V, ev.x, ev.z, x, z, { w: 0.24, dur: 0.6, draw: 0.12 }); V.ring({ x, z, y: 0.5, r0: 1.7, r1: 0.6, color: RED, dur: 0.35, thick: 0.16 }); V.emit({ x, y: 1.1, z, n: 10, frame: F.WISP, color: SILK, color2: RED, size: 0.44, life: 0.6, speed: 2.6, up: 3 }); } for (const [x, z] of ev.pts || []) { thread(V, ev.x, ev.z, x, z, { w: 0.14, dur: 0.35 }); stitch(V, x, z, 0.8); } shake(0.16); break; }
    case 'mantle': if (k === 'pop') { sprite(V, 'dw_wing', { x: ev.x, z: ev.z, y: 1.3, w: 4.4, h: 2.8, stand: true, dur: 0.5, draw: 0.06, grow: [0.6, 1.5], out: 0.2, glow: 1.3, order: 9 }); dawn(R, ev.x, ev.z, ev.r, 0.7); shake(0.12); } else { for (const [x, z] of ev.at || []) { under(R, x, z, 1.25); R.later(0.16, () => under(R, x, z, 1)); feathers(V, x, z, 9, 1.3, 2); } dawn(R, ev.x, ev.z, 7, 1); shake(0.16); } break;
    // ------------------------------------------------ Whalesinger
    case 'fluke': { const g = whaleOf(R, ev); if (g) { g.userData.slap = 0; g.userData.glow = 0.7; } splash(R, ev.x, ev.z, ev.r, k === 'great' ? 1.5 : 0.9); if (k === 'great') { V.impact({ x: ev.x, z: ev.z, radius: ev.r * 0.7, color: SEA, color2: DEEP, kind: 'crack' }); shake(0.3); } else shake(0.1); break; }
    case 'whalesong': for (const [x, z] of [[ev.x, ev.z], [ev.wx, ev.wz]]) for (let i = 0; i < 4; i++) R.later(i * 0.1, () => V.ring({ x, z, y: 0.15 + i * 0.05, r0: 0.6, r1: ev.r * (1 - i * 0.13), color: i % 2 ? SEA : FOAM, dur: 0.6, thick: 0.055 })); { const g = whaleOf(R, ev); if (g) g.userData.glow = 1.6; } if (ev.asleep) R.later(0.2, () => V.emit({ x: (ev.x + ev.wx) / 2, y: 1.8, z: (ev.z + ev.wz) / 2, n: 14, frame: F.NOTE ?? F.STAR, color: 0xffffff, color2: 0xa0c8ff, size: 0.5, life: 1.2, speed: 1.4, up: 1.4, spread: 1.8 })); break;
    case 'spout': if (k === 'cast') V.ring({ x: ev.tx, z: ev.tz, r0: ev.r, r1: ev.r * 0.3, color: SEA, dur: ev.secs, thick: 0.08 }); else { splash(R, ev.x, ev.z, ev.r, 1); V.emit({ x: ev.x, y: 0.2, z: ev.z, n: 34, frame: F.DOT, color: 0xffffff, color2: SEA, size: 0.42, size1: 0.12, life: 0.85, speed: 1.6, up: 15, grav: 20, stretch: 1.1, spread: 0.7 }); V.emit({ x: ev.x, y: 1.6, z: ev.z, n: 8, frame: F.SMOKE, color: FOAM, color2: 0xa8e0f4, size: 1.2, size1: 2.2, life: 0.7, speed: 1.2, up: 4, alpha: 0.4 }); shake(0.14); } break;
    case 'whaleride': if (k === 'cast') splash(R, ev.x, ev.z, 2.4, 0.9); else if (k === 'ram') splash(R, ev.x, ev.z, 1.6, 0.5); else if (k === 'off') { splash(R, ev.tx, ev.tz, ev.r, 1.4); shake(0.28); } break;
    case 'deepcall': if (k === 'cast') splash(R, ev.tx, ev.tz, ev.r * 0.7, 1); else if (k === 'rise') { const g = whaleOf(R, ev); if (g) g.userData.jump = 0.12; splash(R, ev.x, ev.z, ev.r, 1.7); shake(0.36); } break;
    case 'bubble': if (k === 'cast') V.ring({ x: ev.tx, z: ev.tz, r0: 2.4, r1: 0.9, color: FOAM, dur: 0.3, thick: 0.1 }); else { if (ev.fx !== ev.x) V.wake({ x0: ev.fx, z0: ev.fz, x1: ev.x, z1: ev.z, y: 1.1, width: 1.1, color: FOAM, color2: SEA, dur: 0.35, draw: 0.1 }); V.emit({ x: ev.x, y: 1.1, z: ev.z, n: 30, frame: F.DOT, color: 0xffffff, color2: SEA, size: 0.4, size1: 0.1, life: 0.5, speed: 11, up: 3, drag: 2, grav: 8 }); V.ring({ x: ev.x, z: ev.z, y: 0.5, r0: 1, r1: ev.r, color: FOAM, dur: 0.3, thick: 0.1 }); shake(0.12); } break;
    case 'tide': if (k === 'break') { const w = ev.width / 2; for (let i = -2; i <= 2; i++) splash(R, ev.x - n * i * w * 0.45, ev.z + c * i * w * 0.45, 2, 0.5); shake(0.2); } break;
    case 'leviathan': if (k === 'cast') { V.ring({ x: ev.tx, z: ev.tz, r0: ev.r * 1.1, r1: ev.r * 0.2, color: SEA, dur: ev.secs, thick: 0.07 }); const g = whaleOf(R, ev); if (g) { g.userData.jump = 0.5; g.userData.glow = 2; } } else { splash(R, ev.x, ev.z, ev.r, ev.again ? 1.2 : 2); V.impact({ x: ev.x, z: ev.z, radius: ev.r * 0.8, color: SEA, color2: DEEP, kind: 'crack' }); shake(ev.again ? 0.4 : 0.6); } break;
    case 'heldbreath': dome(SEA, FOAM, F.DOT); break;
    // ------------------------------------------------ Soulstitcher
    case 'needle': if (k === 'run') { thread(V, ev.x, ev.z, ev.x + c * 1.6, ev.z + n * 1.6, { w: 0.3, dur: 0.2 }); V.emit({ x: ev.x, y: 1.3, z: ev.z, n: 8, frame: F.WISP, color: SILK, color2: RED, size: 0.5, life: 0.35, speed: 3, up: 1.5 }); break; }
      if (k === 'through') { // it is through this one, and the thread snaps tight behind it
        const dx = ev.x - ev.fx, dz = ev.z - ev.fz, L = Math.hypot(dx, dz) || 1, ux = dx / L, uz = dz / L, w = 0.26 + 0.03 * Math.min(6, ev.i);
        thread(V, ev.fx, ev.fz, ev.x + ux * 1.1, ev.z + uz * 1.1, { w, dur: 0.42, draw: 0.05 }); stitch(V, ev.x, ev.z, 0.8 + 0.08 * ev.i);
        V.emit({ x: ev.x, y: 1.2, z: ev.z, n: 7, frame: F.SPARK, color: 0xffffff, color2: RED, size: 0.42, life: 0.26, speed: 10, dir: Math.atan2(uz, ux), cone: 0.5, stretch: 2.4 }); shake(ev.last ? 0.24 : 0.08);
        if (ev.last) { V.ring({ x: ev.x, z: ev.z, y: 0.6, r0: 0.3, r1: 2.6, color: RED, dur: 0.32, thick: 0.2 }); V.emit({ x: ev.x, y: 1.3, z: ev.z, n: 12, frame: F.STAR, color: 0xffffff, color2: RED, size: 0.55, life: 0.45, speed: 6, up: 2, grav: 6 }); }
        break;
      }
      { const L = ev.len, x1 = ev.x + c * L, z1 = ev.z + n * L, big = k === 'great'; thread(V, ev.x + c * 0.6, ev.z + n * 0.6, x1, z1, { w: big ? 0.3 : 0.14, dur: big ? 0.55 : 0.4 }); if (big) for (const o of [-0.7, 0.7]) thread(V, ev.x + c * 0.6, ev.z + n * 0.6, x1 - n * o, z1 + c * o, { w: 0.1, dur: 0.45 }); V.emit({ x: x1, y: 1.1, z: z1, n: 6, frame: F.SPARK, color: 0xffffff, color2: RED, size: 0.4, life: 0.25, speed: 7, dir: ev.dir, cone: 0.6, stretch: 2 }); for (const [x, z] of ev.pts || []) stitch(V, x, z, big ? 0.95 : 0.65); if (big) shake(0.14); break; }
    case 'tight': for (const [x, z] of ev.pts || []) { thread(V, x, z, ev.tx ?? ev.x, ev.tz ?? ev.z, { w: 0.2, dur: 0.4 }); thread(V, ev.x, ev.z, x, z, { w: 0.09, dur: 0.3 }); stitch(V, x, z, 0.8); } if (ev.tx != null) R.later(0.22, () => { V.ring({ x: ev.tx, z: ev.tz, r0: 3, r1: 0.4, color: RED, dur: 0.26, thick: 0.13 }); V.emit({ x: ev.tx, y: 1.1, z: ev.tz, n: 16, frame: F.WISP, color: SILK, color2: RED, size: 0.5, life: 0.45, speed: 6, up: 2, drag: 3 }); }); shake(0.18); break;
    case 'pin': if (k === 'cast') R.later(0.14, () => { V.ring({ x: ev.tx, z: ev.tz, r0: 0.3, r1: ev.r, color: RED, dur: 0.35, thick: 0.1 }); V.decal({ x: ev.tx, z: ev.tz, kind: 'crack', size: 2.4, color: 0xff6a88, dur: 1.4, alpha: 0.7 }); shake(0.12); }); else for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU + R.time; thread(V, ev.x, ev.z, ev.x + Math.cos(a) * ev.r, ev.z + Math.sin(a) * ev.r, { w: 0.08, dur: 0.35, y: 0.5 }); } break;
    case 'cradle': if (k === 'close') { if (ev.from) { thread(V, ev.from[0], ev.from[1], ev.x, ev.z, { w: 0.34, dur: 0.45, draw: 0.05 }); V.emit({ x: ev.from[0], y: 1, z: ev.from[1], n: 12, frame: F.WISP, color: SILK, color2: RED, size: 0.45, life: 0.4, speed: 4 }); } for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; thread(V, ev.x + Math.cos(a) * ev.r, ev.z + Math.sin(a) * ev.r, ev.x, ev.z, { w: 0.14, dur: 0.32 }); } V.ring({ x: ev.x, z: ev.z, r0: ev.r, r1: 0.4, color: RED, dur: 0.24, thick: 0.14 }); shake(0.26); } else for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; thread(V, ev.x, ev.z, ev.tx + Math.cos(a) * ev.r, ev.tz + Math.sin(a) * ev.r, { w: 0.07, dur: 0.3 }); } break;
    case 'backstitch': for (const [x, z] of ev.pts || []) for (let i = 0; i < 4; i++) R.later(i * 0.045, () => { const a = i * 1.7; V.slashLine({ x0: x - Math.cos(a) * 1.2, z0: z - Math.sin(a) * 1.2, x1: x + Math.cos(a) * 1.2, z1: z + Math.sin(a) * 1.2, y: 0.8 + i * 0.25, width: 0.2, color: 0xffffff, color2: RED, dur: 0.24, draw: 0.07 }); }); shake(0.16); break;
    case 'patchwork': for (const [x, z] of ev.pts || []) { V.emit({ x, y: 1.2, z, n: 8, frame: F.WISP, color: SILK, color2: RED, size: 0.4, life: 0.5, speed: 4, up: 2 }); for (let i = 0; i <= 6; i++) R.later(0.05 + i * 0.05, () => { const q = i / 6; V.emit({ x: x + (ev.x - x) * q, y: 1.1 + Math.sin(q * Math.PI) * 1.1, z: z + (ev.z - z) * q, n: 1, frame: F.STAR, color: 0xffffff, color2: 0xff8aa4, size: 0.42, life: 0.3 }); }); } V.ring({ x: ev.x, z: ev.z, r0: 2.6, r1: 0.8, color: SILK, dur: 0.45, thick: 0.08 }); break;
    case 'ripper': { const x1 = ev.x + c * ev.len, z1 = ev.z + n * ev.len; V.seam({ x0: ev.x, z0: ev.z, x1, z1, width: ev.width, kind: 'rend', color: 0xffffff, color2: RED, dur: 1, draw: 0.09 }); V.slashLine({ x0: ev.x, z0: ev.z, x1, z1, y: 1.1, width: 1.0, color: 0xffffff, color2: RED, dur: 0.35, draw: 0.07 }); shake(0.34); break; }
    case 'cocoon': dome(RED, SILK, F.WISP); for (let i = 0; i < 5; i++) R.later(i * 0.05, () => V.ring({ x: ev.x, z: ev.z, y: 0.3 + i * 0.35, r0: 1.7, r1: 1.0, color: SILK, dur: 0.5, thick: 0.05 })); break;
    case 'redthread': if (k === 'cast') { thread(V, ev.x, ev.z, ev.tx, ev.tz, { w: 0.3, dur: 0.7, draw: 0.2 }); V.ring({ x: ev.tx, z: ev.tz, r0: ev.r, r1: 0.4, color: RED, dur: ev.secs, thick: 0.07 }); } else { for (let i = 0; i < 14; i++) { const a = (i / 14) * TAU + 0.2; thread(V, ev.x, ev.z, ev.x + Math.cos(a) * ev.r, ev.z + Math.sin(a) * ev.r, { w: 0.16, dur: 0.5 }); } V.impact({ x: ev.x, z: ev.z, radius: ev.r * 0.8, color: 0xff8aa4, color2: WINE, kind: 'crack' }); shake(0.5); } break;
    // ------------------------------------------------ Dawnwing
    case 'lance': {
      const at = heightAt(ev.x, ev.z);
      if (k === 'thrust') { const L = ev.len + 1.4; sprite(V, 'dw_thrust', { x: ev.x + c * (L / 2 - 0.7), z: ev.z + n * (L / 2 - 0.7), y: at + 1.12, w: L, h: 2.5, dir: ev.dir, move: [c * 0.9, n * 0.9], dur: 0.3, draw: 0.07, way: 'along', out: 0.34, glow: 1.35 }); V.emit({ x: ev.x + c * ev.len, y: 1.1, z: ev.z + n * ev.len, n: 6, frame: F.FEATHER, color: 0xffffff, color2: SUN, size: 0.34, life: 0.5, speed: 6, dir: ev.dir, cone: 0.8, spin: 6 }); }
      else if (k === 'sweep') { sprite(V, 'dw_sweep', { x: ev.x, z: ev.z, y: at + 1, w: ev.r * 2.5, h: ev.r * 2.5, dir: ev.dir + Math.PI, spin: -2.2, dur: 0.36, draw: 0.13, way: 'round', out: 0.42, glow: 1, grow: [0.94, 1.06] }); shake(0.08); }
      else { const x = ev.x + c * 2.2, z = ev.z + n * 2.2, y = heightAt(x, z); sprite(V, 'dw_rise', { x, z, y: y - 0.2, w: 3.1, h: 6.6, stand: true, feet: true, dur: 0.56, draw: 0.13, way: 'up', out: 0.36, glow: 1.4, order: 8 }); for (const o of [-1, 1]) sprite(V, 'dw_rise', { x: x - n * 1.7 * o, z: z + c * 1.7 * o, y: y - 0.2, w: 1.9, h: 4, stand: true, feet: true, wait: 0.05, dur: 0.46, draw: 0.13, way: 'up', out: 0.3 }); sprite(V, 'dw_burst', { x, z, y: y + 0.14, w: 5, h: 5, dir: ev.dir, dur: 0.42, draw: 0.08, way: 'out', out: 0.2, glow: 0.6, alpha: 0.7 }); feathers(V, x, z, 9, 1.4, 1); shake(0.2); }
    } break;
    case 'sunflash': { const y = heightAt(ev.x, ev.z), x = ev.x + c * 1.3, z = ev.z + n * 1.3; sprite(V, 'dw_glint', { x, z, y: y + 1.5, w: 6.5, h: 6.5, stand: true, dur: 0.34, draw: 0.05, grow: [0.35, 1.15], out: 0.25, glow: 1.7, order: 9 }); sprite(V, 'dw_pillar', { x: ev.x + c * ev.r * 0.55, z: ev.z + n * ev.r * 0.55, y: y + 0.6, w: 2 * ev.r * Math.sin(ev.arc / 2) * 0.72, h: ev.r * 1.05, dir: ev.dir + Math.PI / 2, dur: 0.4, draw: 0.1, way: 'down', out: 0.35, glow: 1.2 }); for (const [px, pz] of ev.pts || []) sprite(V, 'dw_glint', { x: px, z: pz, y: heightAt(px, pz) + 1.5, w: 2.2, h: 2.2, stand: true, wait: 0.05, dur: 0.4, draw: 0.05, grow: [0.5, 1.1], out: 0.3, order: 9 }); } break;
    case 'snatch': if (k === 'cast') { const L = Math.hypot(ev.tx - ev.x, ev.tz - ev.z) || 1, a = Math.atan2(ev.tz - ev.z, ev.tx - ev.x); sprite(V, 'dw_thrust', { x: (ev.x + ev.tx) / 2, z: (ev.z + ev.tz) / 2, y: heightAt(ev.x, ev.z) + 1.2, w: L + 2, h: 3.4, dir: a, dur: 0.46, draw: 0.16, way: 'along', out: 0.4, glow: 1.3 }); feathers(V, ev.x, ev.z, 7, 0.7); } else { falling(R, ev.x, ev.z, 4.6, ev.r); dawn(R, ev.x, ev.z, ev.r, 0.8); shake(0.22); } break;
    case 'sunwheel': feathers(V, ev.x, ev.z, 10, 1.5); if (k === 'cast') sprite(V, 'dw_sweep', { x: ev.x, z: ev.z, y: 1, w: ev.r * 2.7, h: ev.r * 2.7, spin: 9, dur: 0.4, draw: 0.1, way: 'round', out: 0.4, glow: 1.3 }); break;
    case 'larksrise': {
      if (k === 'cast') { const y = heightAt(ev.x, ev.z); dawn(R, ev.x, ev.z, ev.r, 1); sprite(V, 'dw_rise', { x: ev.x, z: ev.z, y: y - 0.2, w: 3.6, h: 7.6, stand: true, feet: true, dur: 0.7, draw: 0.16, way: 'up', out: 0.4, glow: 1.4, order: 8 }); for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU + 0.4, d = ev.r * 0.66, x = ev.x + Math.cos(a) * d, z = ev.z + Math.sin(a) * d; sprite(V, 'dw_rise', { x, z, y: heightAt(x, z) - 0.2, w: 1.9, h: 4.2, stand: true, feet: true, wait: 0.03 * i, dur: 0.55, draw: 0.14, way: 'up', out: 0.35 }); } shake(0.24); }
      else if (k === 'run') { const P = ev.pts && ev.pts.length ? ev.pts : [[ev.x, ev.z]], n1 = ev.i || 0, q = P[n1 % P.length], a = n1 * 2.4 + 0.5, L = 8; sprite(V, 'dw_thrust', { x: (ev.x + q[0]) / 2, z: (ev.z + q[1]) / 2, y: 2.3 + 0.2 * (n1 % 2), w: L, h: 2.7, dir: a, move: [Math.cos(a) * 1.2, Math.sin(a) * 1.2], dur: 0.28, draw: 0.07, way: 'along', out: 0.35, glow: 1.4 }); shake(0.08); }
    } break;
    case 'noon': if (k === 'cast') { sprite(V, 'dw_rise', { x: ev.x, z: ev.z, y: heightAt(ev.x, ev.z) - 0.2, w: 3.4, h: 9, stand: true, feet: true, dur: 0.5, draw: 0.12, way: 'up', out: 0.35, glow: 1.4 }); feathers(V, ev.x, ev.z, 9, 0.8); sprite(V, 'dw_wheel', { x: ev.tx, z: ev.tz, y: heightAt(ev.tx, ev.tz) + 0.15, w: ev.r * 2.3, h: ev.r * 2.3, spin: 2.4, dur: ev.secs + 0.05, draw: 0.2, grow: [1.12, 0.86], out: 0.85, alpha: 0.7, glow: 0.9 }); } else { falling(R, ev.x, ev.z, 9, ev.r, { stay: 0.6, burst: false }); sprite(V, 'dw_pillar', { x: ev.x, z: ev.z, y: heightAt(ev.x, ev.z) - 0.4, w: ev.r * 0.95, h: ev.r * 1.7, stand: true, feet: true, dur: 0.85, draw: 0.1, way: 'down', out: 0.4, glow: 1.1 }); dawn(R, ev.x, ev.z, ev.r, 1.5); V.decal({ x: ev.x, z: ev.z, kind: 'crack', size: ev.r * 1.5, color: SUN, dur: 1.4, alpha: 0.6 }); shake(0.5); } break;
    case 'foldedwings': { const at = () => { const h = view(R).wings.get(ev.pid ?? ev.hero ?? 0); return h ? { x: h.g.position.x, z: h.g.position.z } : { x: ev.x, z: ev.z }; }, y = heightAt(ev.x, ev.z); for (let i = 0; i < 3; i++) sprite(V, 'dw_wing', { x: ev.x, z: ev.z, y: y + 1.35, w: 4.6 - i * 0.5, h: 3 - i * 0.3, stand: true, wait: i * 0.1, dur: 1.5, draw: 0.2, grow: [1.4, 0.8], out: 0.7, glow: 1.25, follow: at, order: 9 }); sprite(V, 'dw_wheel', { x: ev.x, z: ev.z, y: y + 0.3, w: 7, h: 7, spin: 3, dur: 1.6, draw: 0.2, out: 0.7, follow: at }); feathers(V, ev.x, ev.z, 16, 1.4); } break;
    case 'highnoon': if (k === 'cast') sprite(V, 'dw_wheel', { x: ev.tx, z: ev.tz, y: heightAt(ev.tx, ev.tz) + 0.15, w: ev.r * 2.3, h: ev.r * 2.3, spin: 4, dur: ev.secs + 0.1, draw: 0.12, grow: [1.15, 0.7], out: 0.8, alpha: 0.75 }); else { falling(R, ev.x, ev.z, ev.again ? 10 : 14, ev.r, { stay: 0.75, burst: false, glow: 1.4 }); sprite(V, 'dw_pillar', { x: ev.x, z: ev.z, y: heightAt(ev.x, ev.z) - 0.4, w: ev.r * 1.3, h: ev.r * 2.3, stand: true, feet: true, dur: 1, draw: 0.1, way: 'down', out: 0.4 }); dawn(R, ev.x, ev.z, ev.r, ev.again ? 1 : 1.5); shake(ev.again ? 0.35 : 0.55); } break;
    default: break;
  }
}
/** The four that a plain cast draws (casts of type 'nova2' in the forms: `fx`, and Alight's landing). */
export const PATH_CAST = {
  // (2.102.0) the Limit Breaks' second and third Q
  flukeback: (R, ev) => { const g = whaleOf(R, ev); if (g) { g.userData.slap = 0; g.userData.glow = 1; } for (let i = -2; i <= 2; i++) R.later(0.035 * (i + 2), () => splash(R, ev.x + i * ev.radius * 0.38, ev.z + (i % 2) * 0.8, ev.radius * 0.5, 1)); R.vfx.ring({ x: ev.x, z: ev.z, y: 0.2, r0: ev.radius, r1: 1, color: FOAM, dur: 0.4, thick: 0.08 }); },
  wholesea: (R, ev) => { const g = whaleOf(R, ev); if (g) { g.userData.jump = 0.2; g.userData.glow = 2; } for (let i = 0; i < 3; i++) R.later(i * 0.09, () => R.vfx.ring({ x: ev.x, z: ev.z, y: 0.2 + i * 0.1, r0: ev.radius * (1 - i * 0.2), r1: 0.8, color: i % 2 ? SEA : FOAM, dur: 0.3, thick: 0.07 })); R.later(0.28, () => { splash(R, ev.x, ev.z, ev.radius, 2.2); for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; splash(R, ev.x + Math.cos(a) * ev.radius * 0.6, ev.z + Math.sin(a) * ev.radius * 0.6, ev.radius * 0.4, 1); } R.vfx.impact({ x: ev.x, z: ev.z, radius: ev.radius * 0.8, color: SEA, color2: DEEP, kind: 'crack' }); }); },
  thousand: (R, ev) => { const V = R.vfx; for (let i = 0; i < 16; i++) R.later(0.02 * i, () => { const a = i * 2.4, d = ev.radius * Math.sqrt((i + 0.5) / 16), x = ev.x + Math.cos(a) * d, z = ev.z + Math.sin(a) * d; V.slashLine({ x0: x - 0.7, z0: z - 0.5, x1: x + 0.1, z1: z + 0.1, y: 1.6, width: 0.16, color: 0xffffff, color2: RED, dur: 0.22, draw: 0.05 }); stitch(V, x, z, 0.8); }); R.later(0.26, () => { for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU, b = a + 2.2; thread(V, ev.x + Math.cos(a) * ev.radius, ev.z + Math.sin(a) * ev.radius, ev.x + Math.cos(b) * ev.radius, ev.z + Math.sin(b) * ev.radius, { w: 0.2, dur: 0.5 }); } V.impact({ x: ev.x, z: ev.z, radius: ev.radius * 0.6, color: 0xff8aa4, color2: WINE, kind: 'crack' }); }); },
  widenoon: (R, ev) => { sprite(R.vfx, 'dw_sweep', { x: ev.x, z: ev.z, y: heightAt(ev.x, ev.z) + 1, w: ev.radius * 2.6, h: ev.radius * 2.6, spin: -5, dur: 0.42, draw: 0.14, way: 'round', out: 0.42, glow: 1.35, grow: [0.92, 1.08] }); feathers(R.vfx, ev.x, ev.z, 10, 1.4); },
  noonspear: (R, ev) => { feathers(R.vfx, ev.x, ev.z, 5, 1); sprite(R.vfx, 'dw_wheel', { x: ev.x, z: ev.z, y: heightAt(ev.x, ev.z) + 0.15, w: ev.radius * 2.2, h: ev.radius * 2.2, spin: 4, dur: 0.34, draw: 0.08, grow: [1.12, 0.8], out: 0.8, alpha: 0.75 }); R.later(0.26, () => { falling(R, ev.x, ev.z, 11, ev.radius, { stay: 0.5, burst: true, glow: 1.4 }); dawn(R, ev.x, ev.z, ev.radius, 1.2); }); },
  flukefall: (R, ev) => { splash(R, ev.x, ev.z, ev.radius, 1.6); const g = whaleOf(R, ev); if (g) g.userData.slap = 0; }, whalefall: (R, ev) => { splash(R, ev.x, ev.z, ev.radius, 2.4); R.vfx.impact({ x: ev.x, z: ev.z, radius: ev.radius * 0.8, color: SEA, color2: DEEP, kind: 'crack' }); const g = whaleOf(R, ev); if (g) { g.position.set(ev.x, 5, ev.z); g.userData.jump = 0.55; } /* (it stays: menderkit.js) */ }, unravel: (R, ev) => { for (let i = 0; i < 18; i++) { const a = (i / 18) * TAU; thread(R.vfx, ev.x + Math.cos(a) * ev.radius, ev.z + Math.sin(a) * ev.radius, ev.x - Math.cos(a) * ev.radius * 0.4, ev.z - Math.sin(a) * ev.radius * 0.4, { w: 0.2, dur: 0.6 }); } R.vfx.impact({ x: ev.x, z: ev.z, radius: ev.radius * 0.8, color: 0xff8aa4, color2: WINE, kind: 'crack' }); }, highmorning: (R, ev) => { falling(R, ev.x, ev.z, 13, ev.radius, { stay: 0.8, burst: false, glow: 1.4 }); dawn(R, ev.x, ev.z, ev.radius, 1.6); for (let i = 0; i < 9; i++) { const a = i * 2.4, d = ev.radius * (0.35 + 0.055 * i); falling(R, ev.x + Math.cos(a) * d, ev.z + Math.sin(a) * d, 5.5, 2.6, { wait: 0.06 + i * 0.045 }); } }, alight: (R, ev) => { falling(R, ev.x, ev.z, 5.4, ev.radius, { burst: false, stay: 0.5 }); dawn(R, ev.x, ev.z, ev.radius, 1.1); sprite(R.vfx, 'dw_pillar', { x: ev.x, z: ev.z, y: heightAt(ev.x, ev.z) - 0.3, w: ev.radius * 0.8, h: ev.radius * 1.5, stand: true, feet: true, dur: 0.6, draw: 0.08, way: 'down', out: 0.35 }); }};

/** (skillfx.js z_sun) the Morning's thrust: the whole length of it. */
export function sunThrust(R, x, z, ex, ez, w = 4) { const L = Math.hypot(ex - x, ez - z) || 1, d = Math.atan2(ez - z, ex - x); for (const [o, k] of [[0, 1.5], [-0.28, 0.8], [0.28, 0.8]]) sprite(R.vfx, 'dw_thrust', { x: (x + ex) / 2 - Math.sin(d) * w * o, z: (z + ez) / 2 + Math.cos(d) * w * o, y: 1.15, w: (L + 1.5) * (o ? 0.8 : 1), h: w * k, dir: d, move: [Math.cos(d), Math.sin(d)], wait: o ? 0.04 : 0, dur: 0.36, draw: 0.09, way: 'along', out: 0.38, glow: 1.35 }); }

/** (skillfx.js 'fx2') where Alight is coming down: the wheel of feathers, closing in. */
export const alightRing = (R, ev) => { feathers(R.vfx, ev.x, ev.z, 7, 0.8); sprite(R.vfx, 'dw_wheel', { x: ev.ex, z: ev.ez, y: heightAt(ev.ex, ev.ez) + 0.15, w: ev.radius * 2.3, h: ev.radius * 2.3, spin: 3, dur: ev.dur + 0.06, draw: 0.1, grow: [1.12, 0.8], out: 0.86, alpha: 0.7, glow: 0.85 }); };
