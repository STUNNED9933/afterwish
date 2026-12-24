// (2.37.0) The Windrunner's wind. Ko Ko, 24 Dec: "his q projectile effect is also bad". It was the plain yellow streak every Archer's line
// skill has. Wind is seen by what it carries and by what turns in it: a shot of it is a tight corkscrew of air with feathers in its wake, and
// a twister is a body of air you can see turning, with leaves and dust in it.
import * as THREE from 'three';
import { F, UP } from './vfx.js';
import { heightTex } from './terrain.js'; // (2.45.0)

const PALE = 0xf2fffb, TEAL = 0x4fe0c0, MINT = 0xb6ffe6;

/** A shot of wind from (x, z) along dir: thin and quick, or (big) the headwind: a front of air across its whole width. */
export function gust(V, { x, z, dir, len = 13, width = 2, big = false, y = 1.15 }) {
  const c = Math.cos(dir), s = Math.sin(dir), nx = -s, nz = c, q = Math.max(0.5, V.quality), T = big ? 0.3 : 0.15, R = big ? width * 0.42 : 0.34;
  const at = (k, a, r) => ({ x: x + c * len * k + nx * Math.cos(a) * r, z: z + s * len * k + nz * Math.cos(a) * r, y: V.h(x + c * len * k, z + s * len * k) + y + Math.sin(a) * r * 0.75 });
  // two ribbons of air wound round its path, and the head of it
  const arms = [0, Math.PI].map((ph) => ({ ph, rb: V.ribbon({ n: big ? 26 : 18, width: big ? 0.62 : 0.3, color: PALE, color2: TEAL, alpha: big ? 1.1 : 1.3 }) }));
  const core = big ? null : V.ribbon({ n: 9, width: 0.26, color: 0xffffff, color2: MINT, alpha: 1.6 });
  V.ring({ x: x + c * 0.9, z: z + s * 0.9, y: y + 0.05, r0: 0.2, r1: big ? 2.4 : 1.0, color: MINT, dur: big ? 0.32 : 0.2, thick: 0.1, flat: false });
  let t = 0, last = 0;
  V.items.push({ update: (dt) => {
    t += dt;
    const k = Math.min(1, t / T);
    for (let j = 1; j <= 3; j++) { const kk = last + (k - last) * (j / 3); for (const A of arms) { const p = at(kk, A.ph + kk * (big ? 9 : 15), R * (big ? 0.55 + 0.45 * kk : 1)); if (kk < 1) A.rb.push(p.x, p.y, p.z); } if (core && kk < 1) { const p = at(kk, 0, 0); core.push(p.x, p.y, p.z); } }
    const f = 1 - Math.max(0, (t - T) / (big ? 0.34 : 0.22));
    for (const A of arms) { A.rb.mat.uniforms.uA.value = (big ? 1.1 : 1.3) * f; A.rb.draw(t); }
    if (core) { core.mat.uniforms.uA.value = 1.6 * f; core.draw(t); }
    if (k < 1 || last < 1) {
      const n = Math.round((big ? 9 : 3) * q), hx = x + c * len * k, hz = z + s * len * k, g = V.h(hx, hz);
      V.emit({ x: hx, y: g + y, z: hz, n, frame: F.WISP, color: PALE, color2: TEAL, size: big ? 0.95 : 0.55, size1: 0.2, life: big ? 0.42 : 0.26, speed: big ? 7 : 5, dir, cone: 0.25, stretch: 3, spread: big ? width * 0.45 : 0.2, spreadY: big ? 0.8 : 0.15, drag: 3 });
      if (big) V.emit({ x: hx, y: g + 0.25, z: hz, n: Math.round(3 * q), frame: F.SMOKE, smoke: true, color: 0xcfe0d8, alpha: 0.4, size: 0.9, size1: 1.9, life: 0.6, speed: 4, dir, cone: 0.7, spread: width * 0.45, up: 0.6, drag: 2.5 });
      if (Math.random() < (big ? 0.9 : 0.45)) V.emit({ x: hx, y: g + y, z: hz, n: 1, frame: Math.random() < 0.6 ? F.FEATHER : F.LEAF, color: 0xeafff6, size: 0.34, life: 0.9, speed: 3.5, dir, cone: 0.9, up: 1, drag: 1.4, spin: 7, spread: 0.3 });
    }
    last = k;
    if (f > 0) return true;
    for (const A of arms) A.rb.dispose(); if (core) core.dispose();
    return false;
  } });
  // where it blows itself out
  V.later(T, () => { const ex = x + c * len, ez = z + s * len; V.emit({ x: ex, y: V.h(ex, ez) + y, z: ez, n: Math.round((big ? 16 : 6) * q), frame: F.WISP, color: PALE, color2: TEAL, size: 0.5, life: 0.35, speed: big ? 8 : 5, dir, cone: 1.3, stretch: 2, drag: 4 }); });
}

const FUNNEL_V = UP + '\nvarying vec2 vUv; varying float vF; uniform float uT; void main() { vUv = uv; vec3 p = position; float w = uv.y * uv.y; p.x += sin(uT * 5.0 + uv.y * 4.0) * 0.22 * w; p.z += cos(uT * 4.3 + uv.y * 3.4) * 0.22 * w; vec4 w4 = modelMatrix * vec4(p, 1.0); w4.y += awUp(modelMatrix[3].xz); vec4 mv = viewMatrix * w4; vec3 n = normalize(normalMatrix * normal); vF = abs(dot(n, normalize(-mv.xyz))); gl_Position = projectionMatrix * mv; }';
const FUNNEL_F = `uniform vec3 uCol; uniform vec3 uCol2; uniform float uA; uniform float uT; uniform float uS; varying vec2 vUv; varying float vF;
  float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1.0, 0.0)), f.x), mix(h(i + vec2(0.0, 1.0)), h(i + vec2(1.0, 1.0)), f.x), f.y); }
  void main() {
    // bands wound round it, climbing as it turns (the noise repeats round the seam: sampled on a circle)
    float a = (vUv.x + vUv.y * 1.35 - uT * uS) * 6.2832; vec2 c = vec2(cos(a), sin(a));
    float b = n(c * 1.6 + vec2(vUv.y * 7.0 - uT * 1.5, 3.0)) * 0.6 + n(c * 3.6 + vec2(vUv.y * 15.0, uT * 2.0)) * 0.4;
    float band = smoothstep(0.47, 0.74, b), foot = smoothstep(0.0, 0.10, vUv.y), top = 1.0 - smoothstep(0.62, 1.0, vUv.y);
    float al = (band * 0.62 + 0.07) * foot * top * (0.35 + 0.65 * vF) * uA;
    gl_FragColor = vec4(mix(uCol2, uCol, band) * al, al * 0.55); }`;
let funnelGeo = null;
/** The body of a twister: two skins of turning air, one inside the other. follow(): { x, z } where it is, or null when it is gone. */
export function twister(V, { follow, radius = 2.7, height = 5.2 }) {
  if (!funnelGeo) {
    const pts = []; for (let i = 0; i <= 14; i++) { const k = i / 14; pts.push(new THREE.Vector2(0.26 + 0.74 * Math.pow(k, 1.5) + 0.10 * Math.exp(-k * 14), k)); }
    funnelGeo = new THREE.LatheGeometry(pts, 40);
  }
  const g = new THREE.Group(), mats = [];
  for (const [r, h, sp] of [[1, 1, 1.15], [0.62, 1.08, 1.75]]) {
    const mat = new THREE.ShaderMaterial({ uniforms: { uCol: { value: new THREE.Color(PALE) }, uCol2: { value: new THREE.Color(0x2fae98) }, uA: { value: 0 }, uT: { value: Math.random() * 9 }, uS: { value: sp }, awHeight: { value: heightTex } }, vertexShader: FUNNEL_V, fragmentShader: FUNNEL_F, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor });
    const m = new THREE.Mesh(funnelGeo, mat); m.scale.set(radius * r, height * h, radius * r); m.frustumCulled = false; g.add(m); mats.push(mat);
  }
  V.scene.add(g);
  let t = 0, gone = 0, at = follow() || { x: 0, z: 0 };
  V.items.push({ update: (dt) => {
    t += dt;
    const f = gone ? null : follow(); if (f) at = { x: f.x, z: f.z }; else gone += dt;
    const a = Math.min(1, t * 6) * Math.max(0, 1 - gone / 0.28), base = V.h(at.x, at.z), q = Math.max(0.5, V.quality);
    g.position.set(at.x, base, at.z); const sc = 1 + gone * 2.2; g.scale.set(sc, 1 - gone * 0.9, sc);
    for (const m of mats) { m.uniforms.uT.value += dt; m.uniforms.uA.value = a * 1.25; }
    if (!gone) {
      // dust off the ground, leaves going round, air drawn in at its foot
      const k = dt * 60 * q;
      for (let i = 0; i < 1.6 * k; i++) { const th = Math.random() * 6.283, r = radius * (0.55 + Math.random() * 0.5); V.emit({ x: at.x + Math.cos(th) * r, y: base + 0.2, z: at.z + Math.sin(th) * r, n: 1, frame: F.SMOKE, smoke: true, color: 0xc9d8cc, alpha: 0.4, size: 0.7, size1: 1.7, life: 0.55, vx: -Math.sin(th) * 8, vz: Math.cos(th) * 8, up: 1.2, drag: 2 }); }
      for (let i = 0; i < 2.2 * k; i++) { const th = Math.random() * 6.283, hgt = 0.4 + Math.random() * height * 0.8, r = radius * (0.3 + 0.7 * Math.pow(hgt / height, 1.4)); V.emit({ x: at.x + Math.cos(th) * r, y: base + hgt, z: at.z + Math.sin(th) * r, n: 1, frame: Math.random() < 0.35 ? F.LEAF : F.WISP, color: PALE, color2: TEAL, size: 0.5, size1: 0.25, life: 0.4, stretch: 1.8, vx: -Math.sin(th) * 12, vz: Math.cos(th) * 12, up: 2.4, swirl: 9, pull: 2, cx: at.x, cz: at.z, spin: 6 }); }
    }
    if (gone < 0.28) return true;
    V.scene.remove(g); for (const m of mats) m.dispose();
    return false;
  } });
}
/** It lets go: a ring of air driven out along the ground, and what it carried. */
export function burstOfAir(V, { x, z, radius = 4, up = 1 }) {
  const y = V.h(x, z), q = Math.max(0.5, V.quality);
  V.ring({ x, z, y: 0.12, r0: 0.4, r1: radius, color: MINT, dur: 0.38, thick: 0.16 });
  V.ring({ x, z, y: 0.7, r0: 0.3, r1: radius * 0.7, color: PALE, dur: 0.28, thick: 0.1 });
  V.emit({ x, y: y + 0.3, z, n: Math.round(26 * q), frame: F.SMOKE, smoke: true, color: 0xcfe0d8, alpha: 0.5, size: 0.9, size1: 2.2, life: 0.65, speed: radius * 2.6, up: 0.8 * up, drag: 3.2, spreadY: 0.1 });
  V.emit({ x, y: y + 0.6, z, n: Math.round(13 * q), frame: F.WISP, color: 0xcff5ea, color2: TEAL, size: 0.6, size1: 0.2, life: 0.45, speed: radius * 3.4, up: 1.6 * up, stretch: 3, drag: 3.5 });
  V.emit({ x, y: y + 0.8, z, n: Math.round(9 * q), frame: F.FEATHER, color: 0xf4fffa, size: 0.4, life: 1.3, speed: radius * 1.4, up: 3.4 * up, grav: 3, drag: 1.6, spin: 7 });
}
/** An arrow loosed downward in flight: from up where he hangs to the enemy under him. */
export function diveArrow(V, { x, z, tx, tz, y = 4.2 }) {
  const rb = V.ribbon({ n: 8, width: 0.2, color: 0xffffff, color2: TEAL, alpha: 1.6 }), y0 = V.h(x, z) + y, y1 = V.h(tx, tz) + 0.7, T = 0.11; let t = 0;
  V.items.push({ update: (dt) => {
    t += dt; const k = Math.min(1, t / T); rb.push(x + (tx - x) * k, y0 + (y1 - y0) * k, z + (tz - z) * k);
    rb.mat.uniforms.uA.value = 1.6 * (1 - Math.max(0, (t - T) / 0.16)); rb.draw(t);
    if (t < T + 0.16) return true; rb.dispose(); return false;
  } });
  V.later(T, () => { V.emit({ x: tx, y: y1, z: tz, n: 6, frame: F.SPARK, color: PALE, color2: TEAL, size: 0.24, life: 0.25, speed: 6, up: 2, drag: 3, stretch: 1.5 }); V.ring({ x: tx, z: tz, y: 0.1, r0: 0.1, r1: 0.9, color: MINT, dur: 0.2, thick: 0.14 }); });
}
