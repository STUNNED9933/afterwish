// The Whalesinger's whale (sim/menderkit.js), made here: no download and no generator. One smooth body with its throat pleats, long flippers and broad flukes, painted with a night sky along the
// back, a pale belly and a rim of light, and swum by the shader: a slow wave runs down it from head to tail, and a slap throws the whole tail.
import * as THREE from 'three';

const N = 34, M = 26, LEN = 3.7;
const mix = (a, b, t) => a + (b - a) * t, sst = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const curve = (P) => (t) => { let i = 1; while (i < P.length - 1 && t > P[i][0]) i++; const [a, va] = P[i - 1], [b, vb] = P[i]; return mix(va, vb, sst(a, b, t)); };
// half-widths, heights above and below the middle line, from the chin (0) to the root of the flukes (1)
const WIDE = curve([[0, 0.02], [0.05, 0.24], [0.16, 0.42], [0.32, 0.52], [0.5, 0.45], [0.7, 0.25], [0.88, 0.10], [1, 0.07]]);
const TOP = curve([[0, 0.02], [0.05, 0.11], [0.16, 0.22], [0.34, 0.36], [0.5, 0.36], [0.66, 0.25], [0.86, 0.11], [1, 0.045]]);
const LOW = curve([[0, 0.02], [0.05, 0.22], [0.16, 0.44], [0.32, 0.5], [0.5, 0.36], [0.7, 0.21], [0.88, 0.10], [1, 0.045]]);

function build() {
  const pos = [], col = [], idx = [], belly = [];
  const push = (x, y, z, b) => { pos.push(x, y, z); belly.push(b); return pos.length / 3 - 1; };
  for (let i = 0; i <= N; i++) {
    const t = i / N, x = LEN * (0.42 - t), w = WIDE(t), hi = TOP(t), lo = LOW(t);
    for (let j = 0; j < M; j++) {
      const a = (j / M) * Math.PI * 2, s = Math.sin(a), c = Math.cos(a), under = s < 0 ? -s : 0, pleat = under > 0.25 && t > 0.03 && t < 0.52 ? 1 - 0.045 * (0.5 + 0.5 * Math.cos(a * 26)) * sst(0.25, 0.6, under) * (1 - sst(0.4, 0.52, t)) : 1;
      const k = Math.sign(c) * Math.pow(Math.abs(c), 0.86);
      push(x, (s > 0 ? hi * Math.pow(s, 0.9) : -lo * Math.pow(-s, 0.92)) * pleat, w * k * pleat, sst(0.05, 0.55, under) * (1 - 0.65 * sst(0.55, 0.95, t)));
    }
  }
  for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const a = i * M + j, b = i * M + ((j + 1) % M), c = a + M, d = b + M; idx.push(a, b, c, b, d, c); }
  { const c0 = push(LEN * 0.425, -0.03, 0, 0.6); for (let j = 0; j < M; j++) idx.push(c0, (j + 1) % M, j); }
  // a thin leaf: along a bent line, wide in the middle, with a little thickness
  const leaf = (P, W, th, sweep, side, b) => {
    const n = 14, base = pos.length / 3;
    for (let i = 0; i <= n; i++) { const t = i / n, o = [0, 1, 2].map((q) => { const u = 1 - t; return u * u * P[0][q] + 2 * u * t * P[1][q] + t * t * P[2][q]; }), w = W * Math.pow(Math.sin(Math.min(1, 0.16 + t * 0.84) * Math.PI), 0.72) + 0.004, h = th * (1 - t) + 0.004;
      push(o[0] + w * (0.5 + sweep), o[1], o[2], b); push(o[0] + w * 0.1 * sweep, o[1] + h, o[2], b * 0.3); push(o[0] - w * (0.5 - sweep), o[1], o[2], b); push(o[0] + w * 0.1 * sweep, o[1] - h, o[2], b + 0.35); }
    for (let i = 0; i < n; i++) for (let j = 0; j < 4; j++) { const a = base + i * 4 + j, q = base + i * 4 + ((j + 1) % 4), c = a + 4, d = q + 4; if (side > 0) idx.push(a, c, q, q, c, d); else idx.push(a, q, c, q, d, c); }
  };
  for (const s of [-1, 1]) {
    leaf([[LEN * 0.17, -0.2, s * 0.42], [LEN * 0.08, -0.42, s * 1.0], [-LEN * 0.12, -0.34, s * 1.5]], 0.42, 0.05, 0, s, 0.35); // the flippers
    leaf([[-LEN * 0.56, 0, s * 0.03], [-LEN * 0.60, 0.02, s * 0.42], [-LEN * 0.76, 0.04, s * 0.98]], 0.52, 0.04, 0.05, s, 0.1); // the flukes
  }
  leaf([[-LEN * 0.20, 0.27, 0], [-LEN * 0.23, 0.42, 0], [-LEN * 0.29, 0.5, 0]], 0.26, 0.03, 0, 1, 0); // the little fin on its back
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('belly', new THREE.Float32BufferAttribute(belly, 1)); g.setIndex(idx); g.computeVertexNormals(); g.userData.keep = true;
  void col; return g;
}
let GEO = null;
const VERT = `attribute float belly; uniform float uT, uSlap, uDive; varying vec3 vN, vV, vP; varying float vB;
void main() { vec3 p = position; float tail = clamp((0.9 - p.x) / 3.6, 0.0, 1.0), w = tail * tail;
  float s = sin(uT * 2.3 - tail * 3.4) * 0.30 * w + sin(uT * 2.3) * 0.03; float sl = uSlap * 1.15 * w; p.y += s + sl;
  float side = abs(position.z); if (side > 0.5 && position.x > -0.9) p.y += sin(uT * 1.6 + 0.8) * 0.16 * (side - 0.5); if (position.x < -1.9) p.y -= (side * side) * (0.10 + cos(uT * 2.3 - 3.4) * 0.16 - uSlap * 0.25);
  vec4 mv = modelViewMatrix * vec4(p, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); vP = position; vB = belly; gl_Position = projectionMatrix * mv; }`;
const FRAG = `uniform float uT, uA, uGlow; uniform vec3 uTint; varying vec3 vN, vV, vP; varying float vB;
float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
void main() { vec3 n = normalize(vN); float rim = pow(1.0 - abs(dot(n, vV)), 2.2), up = n.y * 0.5 + 0.5;
  vec3 back = mix(vec3(0.03, 0.11, 0.24), vec3(0.09, 0.30, 0.50), up), under = vec3(0.62, 0.88, 0.96), c = mix(back, under * (0.62 + 0.38 * up), clamp(vB, 0.0, 1.0));
  vec2 q = vP.xz * 7.0 + vP.y * 3.0, id = floor(q); float r = h(id); vec2 o = fract(q) - 0.5 - (vec2(h(id + 3.1), h(id + 7.7)) - 0.5) * 0.6; float star = smoothstep(0.16, 0.0, length(o)) * step(0.72, r) * (0.55 + 0.45 * sin(uT * 2.0 + r * 40.0)) * (1.0 - clamp(vB * 2.0, 0.0, 1.0));
  c += star * vec3(0.75, 0.95, 1.0) * 0.9; float eye = smoothstep(0.075, 0.05, length(vec2(vP.x - 1.02, vP.y + 0.10))) * step(0.3, abs(vP.z)); c = mix(c, vec3(0.01, 0.03, 0.06), eye);
  c += uTint * rim * (0.8 + uGlow); c += uTint * uGlow * 0.12; c = pow(max(c, vec3(0.0)), vec3(1.55)); gl_FragColor = vec4(c, uA * mix(0.94, 1.0, rim)); }`;
/** A whale: a group whose nose is along +Z (as the heroes face), with step(dt, { slap, alpha, glow }). */
export function makeWhale() {
  GEO ||= build();
  const U = { uT: { value: Math.random() * 6 }, uA: { value: 1 }, uSlap: { value: 0 }, uDive: { value: 0 }, uGlow: { value: 0 }, uTint: { value: new THREE.Color(0x7ae0ff) } };
  const m = new THREE.ShaderMaterial({ uniforms: U, vertexShader: VERT, fragmentShader: FRAG, transparent: true, side: THREE.DoubleSide }); m.forceSinglePass = false; // (its far side first, then the near one over it)
  const g = new THREE.Group(), tilt = new THREE.Group(), body = new THREE.Mesh(GEO, m); body.rotation.y = -Math.PI / 2; body.frustumCulled = false; tilt.add(body); g.add(tilt);
  g.userData = { U, tilt, body, slap: 9, big: 1, y: 0 };
  return g;
}
export const dropWhale = (g) => { if (g.parent) g.parent.remove(g); g.userData.body.material.dispose(); };
