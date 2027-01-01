// (2.77.5) Painted effects: a picture in the world for a moment, lying on the air or standing to the camera, that is drawn on (along, round, or up from the ground), and breaks up as it goes. Ko Ko, 26 and
// 28 December 2026: "no more drawn effects"; "dawnwing has the same ugly drawn effects that i really wants to avoid". The pictures are ours (assets/fx/dw_*.webp, painted for the game: ASSETS.md).
import * as THREE from 'three';
import { heightAt } from './terrain.js';
import { SOFT } from './vfx.js';
const TEX = new Map(), LOADER = new THREE.TextureLoader();
export function paint(name) {
  if (!TEX.has(name)) { const t = LOADER.load(`fx/${name}.webp`, (q) => { q.userData.ready = true; }); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.userData = { keep: true }; TEX.set(name, t); }
  return TEX.get(name);
}
export const DAWN = ['dw_burst', 'dw_glint', 'dw_pillar', 'dw_rise', 'dw_spear', 'dw_sweep', 'dw_thrust', 'dw_wheel', 'dw_wing'];
const VS = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
// uIn: how much of it has been drawn on (0 to 1); uOut: how far gone (0 to 1): the thin parts go first, in patches. Its own light over whatever is behind, so it shows on snow as it does at night.
const FS = `uniform sampler2D uMap; uniform float uIn, uOut, uA, uGlow, uWay, uSeed; uniform vec3 uTint, uEdge; varying vec2 vUv;
float h(vec2 p) { return fract(sin(dot(p, vec2(12.9, 78.2)) + uSeed) * 43758.5); } float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
void main() { vec4 t = texture2D(uMap, vUv); vec2 c = vUv - 0.5; float w = uWay < 0.5 ? 0.0 : uWay < 1.5 ? vUv.x : uWay < 2.5 ? vUv.y : uWay < 3.5 ? fract(atan(c.y, c.x) / 6.28318 + 0.5) : uWay < 4.5 ? length(c) * 1.6 : 1.0 - vUv.y;
  float on = uWay < 0.5 ? 1.0 : smoothstep(w - 0.12, w, uIn * 1.14), lum = dot(t.rgb, vec3(0.4, 0.4, 0.2)) * t.a, noise = n(vUv * 7.0) * 0.6 + n(vUv * 17.0) * 0.4, gone = uOut <= 0.0 ? 1.0 : smoothstep(uOut * 1.35 - 0.3, uOut * 1.35, noise * 0.55 + lum * 0.75), edge = uOut <= 0.0 ? 0.0 : (1.0 - gone) * gone * 2.0;
  if (uWay > 3.5 && uWay < 4.5) gone *= smoothstep(uOut * 0.95 - 0.35, uOut * 0.95, w + noise * 0.25); // (a burst opens from the middle: whoever is under it is seen again at once)
  float a = t.a * on * gone * uA; vec3 col = (t.rgb * uTint * mix(0.92, 0.66, smoothstep(0.55, 0.98, lum)) + uEdge * edge * 0.8) * a * uGlow; gl_FragColor = vec4(col, a * 0.8); }`;
const WAY = { none: 0, along: 1, up: 2, round: 3, out: 4, down: 5 };
export function paintMat(name, { way = 'none', tint = 0xffffff, glow = 1.15, edge = 0xffbf59 } = {}) {
  return new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    uniforms: { uMap: { value: paint(name) }, uIn: { value: way === 'none' ? 1 : 0 }, uOut: { value: 0 }, uA: { value: 1 }, uGlow: { value: glow }, uWay: { value: WAY[way] || 0 }, uSeed: { value: Math.random() * 9 }, uTint: { value: new THREE.Color(tint) }, uEdge: { value: new THREE.Color().setHex(edge, THREE.LinearSRGBColorSpace) } }, vertexShader: VS, fragmentShader: FS });
}
let UNIT = null; const unit = () => (UNIT ||= Object.assign(new THREE.PlaneGeometry(1, 1), { userData: { keep: true } }));
const ease = (t) => 1 - (1 - t) * (1 - t) * (1 - t);
/** (2.78.0) A picture as wide as the screen lies over the hills, not through them (the Frostbinder's flower lost its far half in a slope). */
function lay(m, g, o, s) {
  m.userData.laid = true; const P = m.geometry.attributes.position, c = Math.cos(g.rotation.y), n = Math.sin(g.rotation.y), up = o.lift ?? 0.12;
  for (let i = 0; i < P.count; i++) { const x = P.getX(i) * o.w * s, z = -P.getY(i) * (o.flip ? -1 : 1) * o.h * s, wx = g.position.x + x * c + z * n, wz = g.position.z - x * n + z * c; P.setZ(i, heightAt(wx, wz) + up - g.position.y); } P.needsUpdate = true;
}
/**
 * One picture. o: { x, z, y, w, h (metres), dur, draw (s it takes to come), way, tint, glow, alpha, out (when it starts to go, as a share of dur),
 *   dir (a flat one: which way its +x looks), spin (rad/s), flip (mirrored across its length), grow: [from, to], move: [dx, dz], rise: [y0, y1] (metres it travels in `draw`), follow: () => ({x, z}), stand: true (faces the camera), feet: true (h goes up from y), tip: true (upside down), lean }
 */
export function sprite(V, name, o) {
  const m = new THREE.Mesh(o.drape ? new THREE.PlaneGeometry(1, 1, 20, 20) : unit(), paintMat(name, o)), g = new THREE.Group(), U = m.material.uniforms, dur = o.dur ?? 0.4, draw = o.draw ?? 0.08, out = o.out ?? 0.45, A = o.alpha ?? 1, y = o.y ?? 1, [g0, g1] = o.grow || [1, 1], boss = SOFT.boss; let t = -(o.wait || 0), spin = 0;
  g.add(m); m.renderOrder = o.order ?? 7; m.frustumCulled = false; g.visible = false; V.scene.add(g);
  if (o.stand) { if (o.feet) m.position.y = 0.5; if (o.tip) m.rotation.z = Math.PI; else if (o.lean) m.rotation.z = o.lean; } else { m.rotation.x = -Math.PI / 2; if (o.flip) m.scale.y = -1; }
  const step = (dt) => {
    t += SOFT.brief && !boss && t > draw + 0.12 ? dt * (1 + SOFT.brief * 0.8) : dt; if (o.stop && o.stop()) t = Math.max(t, dur); /* (2.82.0) called off */ if (t < 0) return true; if (t >= dur) { V.scene.remove(g); m.material.dispose(); if (o.drape) m.geometry.dispose(); return false; }
    const a = Math.min(1, t / draw), k = t / dur, e = ease(a), f = o.follow ? o.follow() : null, s = g0 + (g1 - g0) * ease(k); g.visible = true; U.uIn.value = U.uWay.value ? e : 1; U.uOut.value = k < out ? 0 : (k - out) / (1 - out); U.uA.value = A * (U.uWay.value ? 1 : Math.min(1, a * 1.4));
    const mv = o.move ? ease(k) : 0, r = o.rise ? o.rise[0] + (o.rise[1] - o.rise[0]) * (o.fall ? a * a : e) : 0; g.position.set((f ? f.x : o.x) + (o.move ? o.move[0] * mv : 0), y + r, (f ? f.z : o.z) + (o.move ? o.move[1] * mv : 0)); if (o.land) g.position.y += heightAt(g.position.x, g.position.z); // (2.83.0) these pictures have a shader of their own: nothing else lifts them over the hills
    if (o.stand) { const C = V.camera; if (C) g.rotation.y = Math.atan2(C.position.x - g.position.x, C.position.z - g.position.z); g.scale.set(o.w * s, o.h * s, 1); } else { spin += (o.spin || 0) * dt; g.rotation.y = -(o.dir || 0) + spin; g.scale.set(o.w * s, 1, o.h * s); if (o.drape && (o.spin || o.move || o.grow || !m.userData.laid)) lay(m, g, o, s); }
    return true;
  };
  V.items.push({ update: step }); return g;
}

/** (2.83.0) The same, its `y` counted from the ground under it (V.h is always 0: the land is added by the shaders of everything else, sparks and models; a picture made with V.h alone stood at sea level, half in a hill). */
export const onLand = (V, name, o) => sprite(V, name, { land: true, ...o });

/**
 * Her wings: two of them, each a picture on a hinge at her back, opening with how high she is (sim/menderkit.js LIFT) and beating as she goes. `at`: { x, y, z, yaw }.
 */
export class Wings {
  constructor(scene) {
    this.g = new THREE.Group(); this.s = 0; this.t = Math.random() * 9; this.open = 0; this.flash = 0;
    this.w = [1, -1].map((side) => {
      const geo = new THREE.PlaneGeometry(1, 1.28, 6, 1), P = geo.attributes.position, uv = geo.attributes.uv; for (let i = 0; i < P.count; i++) { const u = P.getX(i) + 0.5; P.setX(i, u * side); P.setY(i, P.getY(i) + 0.56); P.setZ(i, -0.34 * u * u); uv.setX(i, 0.5 + 0.5 * u); } geo.computeVertexNormals(); // (half the picture each, curved back)
      const m = new THREE.Mesh(geo, paintMat('dw_wing', { glow: 1.1 })), hinge = new THREE.Group(); m.renderOrder = 5; m.frustumCulled = false; hinge.add(m); this.g.add(hinge); hinge.position.x = 0.07 * side; return { m, hinge, side };
    });
    scene.add(this.g);
  }
  update(at, lift, dt, { fast = false, hide = false, form = false, cam = null } = {}) {
    this.t += dt; const want = hide ? 0 : form ? 2.1 : [0.86, 1.1, 1.36, 1.66][Math.max(0, Math.min(3, lift | 0))]; if (want > this.want + 0.05) this.flash = 1; this.want = want; this.s += (want - this.s) * Math.min(1, dt * 9); this.flash = Math.max(0, this.flash - dt * 2.4);
    this.g.visible = this.s > 0.05; if (!this.g.visible) return; const beat = Math.sin(this.t * (fast ? 11 : 2.6)) * (fast ? 0.34 : 0.11), high = Math.max(0, lift) / 3;
    this.g.position.set(at.x - Math.sin(at.yaw) * 0.2, at.y, at.z - Math.cos(at.yaw) * 0.2); this.g.rotation.set(0, at.yaw, 0); this.g.scale.setScalar(this.s * (1 + 0.16 * this.flash));
    // (2.103.0) laid back when she faces us and upright when her back is to us: at one angle for both they were edge-on from behind, and gone
    const cx = cam ? cam.x - at.x : 0, cz = cam ? cam.z - at.z : 0, behind = cam ? -(Math.sin(at.yaw) * cx + Math.cos(at.yaw) * cz) / (Math.hypot(cx, cz) || 1) : 0, tilt = -0.42 + 0.47 * behind;
    for (const w of this.w) { w.hinge.rotation.set(tilt, w.side * (0.16 - beat), w.side * (0.05 + 0.2 * high + beat * 0.5)); /* (laid back, so both are seen from above whichever way she faces) */ const U = w.m.material.uniforms; U.uA.value = 0.62 + 0.38 * Math.max(high, form ? 1 : 0, this.flash); U.uGlow.value = 1 + 0.35 * high + 0.9 * this.flash; }
  }
  drop() { this.g.removeFromParent(); for (const w of this.w) { w.m.geometry.dispose(); w.m.material.dispose(); } }
}
