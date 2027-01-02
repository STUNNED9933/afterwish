// (2.94.0) What a dream's place has that no town in the waking world has (src/lives/, PLACE.dress). 'bones': a city built in the ribs of a giant: the ribs over the street, and the washing hung between them.
import * as THREE from 'three';
import { heightAt } from './terrain.js'; import { makeTear } from './tearsewn.js';
import { instanceBuilding, placeBuilding } from './buildings.js';
const V3 = THREE.Vector3, TAU = Math.PI * 2, hash = (n) => { const s = Math.sin(n * 127.1 + 3.7) * 43758.5453; return s - Math.floor(s); }, G = {};

/** Old bone: long grain, pits, cracks and weather stains. Its light and dark is its height as well. */
function boneSkin() {
  if (G.skin) return G.skin; const W = 256, H = 512, c = document.createElement('canvas'), x = c.getContext('2d'); c.width = W; c.height = H; x.fillStyle = '#d8d2c4'; x.fillRect(0, 0, W, H); let n = 1; const r = () => hash(n++);
  for (let i = 0; i < 60; i++) { const px = r() * W, py = r() * H, q = 20 + r() * 60, g = x.createRadialGradient(px, py, 0, px, py, q), d = r() < 0.6; g.addColorStop(0, d ? 'rgba(120,98,66,0.28)' : 'rgba(255,250,236,0.35)'); g.addColorStop(1, 'rgba(120,98,66,0)'); x.fillStyle = g; for (const ox of [-W, 0, W]) for (const oy of [-H, 0, H]) { x.setTransform(1, 0, 0, 1, ox, oy); x.fillRect(px - q, py - q, q * 2, q * 2); } } x.setTransform(1, 0, 0, 1, 0, 0);
  for (let i = 0; i < 900; i++) { const px = r() * W, py = r() * H, l = 14 + r() * 90; x.strokeStyle = r() < 0.6 ? `rgba(96,78,52,${0.08 + r() * 0.2})` : `rgba(255,252,240,${0.1 + r() * 0.2})`; x.lineWidth = 0.6 + r() * 1.6; for (const oy of [0, -H]) { x.beginPath(); x.moveTo(px, py + oy); x.quadraticCurveTo(px + (r() - 0.5) * 7, py + l / 2 + oy, px + (r() - 0.5) * 5, py + l + oy); x.stroke(); } }
  for (let i = 0; i < 26; i++) { let px = r() * W, py = r() * H; x.strokeStyle = 'rgba(58,44,28,0.62)'; x.lineWidth = 0.8 + r() * 1.3; x.beginPath(); x.moveTo(px, py); for (let j = 0; j < 9; j++) { px += (r() - 0.5) * 12; py += 6 + r() * 14; x.lineTo(px, py); } x.stroke(); }
  for (let i = 0; i < 420; i++) { x.fillStyle = `rgba(70,54,34,${0.2 + r() * 0.35})`; x.beginPath(); x.ellipse(r() * W, r() * H, 0.6 + r() * 1.5, 1 + r() * 3, 0, 0, TAU); x.fill(); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; const map = t, bump = t.clone(); map.colorSpace = THREE.SRGBColorSpace; bump.colorSpace = THREE.NoColorSpace; return (G.skin = { map, bump });
}
/** One rib: out of the ground, up, and over. Flat as a rib is, thick where it is bent, with the long grain of old bone in it. */
function ribGeometry(high, over, seed) {
  const N = 40, M = 18, C = new THREE.CatmullRomCurve3([new V3(0.6, -1.4, 0), new V3(-0.5, high * 0.24, 0.1), new V3(-0.2, high * 0.55, 0.2), new V3(over * 0.3, high * 0.86, 0.1), new V3(over * 0.68, high, -0.1), new V3(over, high * 0.93, -0.3)]);
  const pos = [], col = [], uv = [], idx = [], P = new V3(), T = new V3(), S = new V3(0, 0, 1), O = new V3(), base = new THREE.Color(0xd9caa6), dark = new THREE.Color(0x8f7a58), c = new THREE.Color();
  for (let i = 0; i <= N; i++) {
    const k = i / N; C.getPointAt(k, P); C.getTangentAt(k, T); O.crossVectors(S, T).normalize(); const r = (0.62 + 0.42 * Math.sin(Math.min(1, k * 1.5) * Math.PI * 0.8) + 0.1 * Math.sin(k * 9 + seed)) * (k > 0.8 ? 1 - ((k - 0.8) / 0.2) ** 2 * 0.72 : 1);
    for (let j = 0; j <= M; j++) { const a = (j / M) * TAU, jj = j % M, groove = 0.14 * Math.exp(-((Math.cos(a) - 1) ** 2) * 9), rough = 0.035 * (hash(jj * 7 + seed) - 0.5) + 0.03 * Math.sin(k * 31 + jj * 2 + seed), q = r * (1 - groove + rough), y = Math.cos(a) * q * 0.62, z = Math.sin(a) * q * 1.12;
      pos.push(P.x + O.x * y, P.y + O.y * y, P.z + O.z * y + z); const w = 0.5 * hash(jj * 3 + seed * 5) + 0.28 * hash(Math.floor(k * 26) * 13 + jj) + (k < 0.16 ? (0.16 - k) * 3.4 : 0) + groove * 2; c.copy(base).lerp(dark, Math.min(0.85, w * 0.62)); col.push(c.r, c.g, c.b); uv.push((j / M) * 2, k * 4 + seed * 0.37); }
  }
  const W = M + 1; for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const a = i * W + j, b = a + 1, d = a + W, e = b + W; idx.push(a, d, b, b, d, e); }
  pos.push(P.x, P.y, P.z); col.push(base.r, base.g, base.b); uv.push(0.5, 0); for (let j = 0; j < M; j++) idx.push(N * W + j, (N + 1) * W, N * W + j + 1);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
/** The washing: a cord with a sag in it, and cloths pegged along it that move in the wind. */
function washing(clock, a, b, sag, n, seed) {
  const g = new THREE.Group(), at = (k) => new V3().lerpVectors(a, b, k).add(new V3(0, -sag * 4 * k * (1 - k), 0)), dir = Math.atan2(-(b.z - a.z), b.x - a.x);
  g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([0, 0.2, 0.4, 0.6, 0.8, 1].map(at)), 30, 0.035, 5), G.cord ||= new THREE.MeshStandardMaterial({ color: 0x6a5638, roughness: 1 })));
  for (let i = 0; i < n; i++) {
    const k = (i + 0.7 + (hash(i + seed) - 0.5) * 0.5) / (n + 0.4), w = 0.7 + hash(i * 3 + seed) * 0.7, h = 0.8 + hash(i * 5 + seed) * 0.9, geo = new THREE.PlaneGeometry(w, h, 6, 8).translate(0, -h / 2, 0), m = new THREE.Mesh(geo, cloth(clock, [0xe8dcc0, 0xa8442e, 0xd9b45a, 0x4f7086, 0xe8dcc0, 0x7a8a52, 0xc87a4a][Math.floor(hash(i * 11 + seed) * 7)]));
    m.position.copy(at(k)); m.rotation.y = dir; m.castShadow = true; g.add(m);
  } return g;
}
function cloth(clock, color) {
  const key = 'c' + color; if (G[key]) return G[key]; const m = new THREE.MeshStandardMaterial({ color, roughness: 0.95, side: THREE.DoubleSide });
  m.onBeforeCompile = (S) => { S.uniforms.uWind = clock; S.vertexShader = S.vertexShader.replace('#include <common>', '#include <common>\nuniform float uWind;').replace('#include <begin_vertex>', '#include <begin_vertex>\nfloat hang = clamp(-position.y / 1.4, 0.0, 1.3); float ph = modelMatrix[3].x * 0.9 + modelMatrix[3].z * 0.6; transformed.z += hang * (0.26 * sin(uWind * 1.7 + ph) + 0.09 * sin(uWind * 4.1 + ph * 2.0 + position.x * 3.0)); transformed.y += hang * hang * 0.05 * sin(uWind * 1.7 + ph + 1.0);'); };
  m.customProgramCacheKey = () => 'dreamcloth'; return (G[key] = m);
}
/** Somebody very small, asleep or shouting: a basket, a blanket tucked in all round, and what can be seen of a face. */
function bundle(clock, [x, z]) {
  const g = new THREE.Group(); g.name = 'dream-baby'; g.position.set(x, 0, z); /* (what is drawn with three.js's own materials is lifted onto the land by render/terrain.js; adding the height here put it under the grass) */ g.rotation.y = 0.5;
  const tex = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; const b = t.clone(); b.colorSpace = THREE.NoColorSpace; return [t, b]; }, mat = ([map, bumpMap], k, o = {}) => new THREE.MeshStandardMaterial({ map, bumpMap, bumpScale: k, roughness: 0.95, side: THREE.DoubleSide, ...o });
  if (!G.wicker) {
    G.wicker = tex(256, 96, (q, w, h) => { q.fillStyle = '#2a1a0c'; q.fillRect(0, 0, w, h); for (let r = 0; r < 6; r++) for (let c = 0; c < 16; c++) { const x0 = c * 16 + (r % 2) * 8, y0 = r * 16, a = q.createLinearGradient(0, y0, 0, y0 + 16), v = hash(r * 31 + c) * 26; a.addColorStop(0, `rgb(${84 + v},${54 + v * 0.8},${26 + v * 0.5})`); a.addColorStop(0.45, `rgb(${168 + v},${120 + v},${64 + v * 0.7})`); a.addColorStop(1, `rgb(${66 + v},${42 + v * 0.7},${20})`); q.fillStyle = a; for (const o of [0, -w]) { q.beginPath(); q.ellipse(x0 + 8 + o, y0 + 8, 9, 6.6, 0, 0, TAU); q.fill(); } } });
    G.wool = tex(256, 256, (q, w, h) => { q.fillStyle = '#a89468'; q.fillRect(0, 0, w, h); for (let i = 0; i < w; i += 32) { q.fillStyle = 'rgba(120,52,46,0.55)'; q.fillRect(i, 0, 7, h); q.fillRect(0, i, w, 7); q.fillStyle = 'rgba(60,70,60,0.35)'; q.fillRect(i + 12, 0, 3, h); q.fillRect(0, i + 12, w, 3); } for (let i = 0; i < 5200; i++) { q.fillStyle = hash(i) < 0.5 ? 'rgba(40,28,14,0.16)' : 'rgba(255,244,214,0.14)'; q.fillRect(hash(i * 3) * w, hash(i * 7) * h, hash(i * 5) < 0.5 ? 3 : 1, hash(i * 5) < 0.5 ? 1 : 3); } });
  }
  const add = (geo, m, px, py, pz) => { const o = new THREE.Mesh(geo, m); o.position.set(px, py, pz); o.castShadow = o.receiveShadow = true; g.add(o); return o; };
  const wick = mat(G.wicker, 4), side = new THREE.LatheGeometry([[0, 0.02], [0.36, 0.02], [0.4, 0.05], [0.47, 0.2], [0.5, 0.36]].map(([r, y]) => new THREE.Vector2(r, y)), 40); add(side, wick, 0, 0, 0).scale.set(1.42, 1, 1); wick.map.repeat.set(2, 1); wick.bumpMap.repeat.set(2, 1);
  const rim = add(new THREE.TorusGeometry(0.5, 0.045, 10, 44).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x5e3c1a, roughness: 0.9, bumpMap: G.wicker[1], bumpScale: 3 }), 0, 0.37, 0); rim.scale.set(1.42, 1, 1);
  const fold = (rx, ry, rz, k, seed) => { const o = new THREE.SphereGeometry(1, 56, 30, 0, TAU, 0, Math.PI * 0.56), P = o.attributes.position, C = [], U = o.attributes.uv; for (let i = 0; i < P.count; i++) { const a = P.getX(i), b = P.getY(i), c = P.getZ(i), w = Math.sin(a * 5.2 + c * 3.1 + seed) * 0.5 + Math.sin(a * 2.3 - c * 6.4 + seed * 2) * 0.35 + Math.sin(a * 11 + c * 4) * 0.15, e = 1 + k * w; P.setXYZ(i, a * rx * (1 + k * 0.2 * w), b * ry * e, c * rz * (1 + k * 0.2 * w)); U.setXY(i, a * 0.9 + 0.5, c * 0.65 + 0.5); const s = 0.62 + 0.3 * (w * 0.5 + 0.5) + 0.12 * b; C.push(s, s, s); } o.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); o.computeVertexNormals(); return o; };
  const wool = mat(G.wool, 1.6, { vertexColors: true }), quilt = add(fold(0.56, 0.2, 0.42, 0.24, 1.3), wool, -0.14, 0.31, 0);
  const pillow = add(fold(0.3, 0.13, 0.36, 0.12, 4), new THREE.MeshStandardMaterial({ color: 0x9c9484, roughness: 1, vertexColors: true }), 0.42, 0.29, 0); pillow.rotation.z = -0.1;
  const skin = new THREE.MeshStandardMaterial({ color: 0xc98c6e, roughness: 0.62 }), head = new THREE.Group(); head.position.set(0.36, 0.46, 0.02); g.add(head); const h = (geo, m, x, y, z, s = [1, 1, 1]) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.scale.set(...s); o.castShadow = true; head.add(o); return o; }, ball = new THREE.SphereGeometry(1, 20, 16), dark = new THREE.MeshStandardMaterial({ color: 0x4a2a1c, roughness: 0.9 });
  h(ball, skin, 0, 0, 0, [0.155, 0.13, 0.145]); h(ball, skin, 0.03, 0, 0.135, [0.03, 0.02, 0.022]); h(ball, skin, 0.03, 0, -0.135, [0.03, 0.02, 0.022]); h(ball, new THREE.MeshStandardMaterial({ color: 0xc4745e, roughness: 0.7 }), -0.045, 0.095, 0.062, [0.032, 0.02, 0.032]); h(ball, new THREE.MeshStandardMaterial({ color: 0xc4745e, roughness: 0.7 }), -0.045, 0.095, -0.062, [0.032, 0.02, 0.032]); h(ball, skin, -0.022, 0.128, 0, [0.018, 0.014, 0.018]);
  for (const s of [-1, 1]) h(ball, dark, 0.02, 0.122, s * 0.055, [0.007, 0.006, 0.024]); h(ball, dark, -0.072, 0.107, 0, [0.012, 0.008, 0.026]); h(ball, dark, 0.075, 0.03, 0, [0.092, 0.108, 0.128]);
  add(new THREE.TorusGeometry(0.2, 0.05, 10, 26, Math.PI).rotateX(-Math.PI / 2).rotateY(Math.PI / 2), wool.clone(), 0.27, 0.43, 0.02).material.vertexColors = false;
  g.scale.setScalar(0.92); quilt.onBeforeRender = () => { quilt.scale.y = 1 + 0.05 * Math.sin(clock.value * 2.3); }; return g;
}
/** Soft noise that repeats, made once (not worked out for every dot of every frame). */
function mistMap() {
  if (!G.mist) { const N = 128, D = new Uint8Array(N * N * 4), at = (x, y, f) => { const gx = (x / N) * f, gy = (y / N) * f, ix = Math.floor(gx), iy = Math.floor(gy), u = gx - ix, v = gy - iy, su = u * u * (3 - 2 * u), sv = v * v * (3 - 2 * v), q = (a, b) => hash(((a % f) + f) % f + (((b % f) + f) % f) * 57 + f * 991); return (q(ix, iy) * (1 - su) + q(ix + 1, iy) * su) * (1 - sv) + (q(ix, iy + 1) * (1 - su) + q(ix + 1, iy + 1) * su) * sv; };
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const v = 255 * (at(x, y, 5) * 0.5 + at(x, y, 11) * 0.3 + at(x, y, 23) * 0.2), k = (y * N + x) * 4; D[k] = D[k + 1] = D[k + 2] = v; D[k + 3] = 255; } G.mist = new THREE.DataTexture(D, N, N); G.mist.wrapS = G.mist.wrapT = THREE.RepeatWrapping; G.mist.minFilter = G.mist.magFilter = THREE.LinearFilter; G.mist.needsUpdate = true; } return G.mist; }
/** Lines of ley in the ground, meeting at a point: light that runs in along them. */
function leyLines(clock, { at, n, len }) {
  const g = new THREE.Group(); mistMap(); for (let i = 0; i < n; i++) { const a = (i / n) * TAU + 0.35 + 0.12 * Math.sin(i * 5), geo = new THREE.PlaneGeometry(len, 1.1, 40, 1).rotateX(-Math.PI / 2).translate(len / 2, 0, 0).rotateY(-a), P = geo.attributes.position; for (let j = 0; j < P.count; j++) { const x = P.getX(j) + at[0], z = P.getZ(j) + at[1]; P.setXYZ(j, x, heightAt(x, z) + 0.05, z); }
    const m = new THREE.Mesh(geo, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uT: clock, uI: { value: i }, uN: { value: G.mist } }, vertexShader: 'varying vec2 vU; void main() { vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: 'uniform float uT, uI; uniform sampler2D uN; varying vec2 vU; void main() { float w = texture2D(uN, vec2(vU.x * 1.6 + uT * 0.09, uI * 0.13)).r, y = abs(vU.y - 0.5 + (w - 0.5) * 0.34) * 2.0, core = exp(-y * y * 60.0), glow = exp(-y * y * 7.0), run = smoothstep(0.42, 0.75, texture2D(uN, vec2(vU.x * 2.4 + uT * 0.22, uI * 0.31 + 0.4)).r), k = smoothstep(1.0, 0.55, vU.x) * smoothstep(0.0, 0.04, vU.x); gl_FragColor = vec4(mix(vec3(0.42, 0.3, 1.0), vec3(0.9, 0.85, 1.0), core), 1.0) * (core * (0.5 + run) + glow * (0.16 + 0.3 * run)) * k; }' })); m.frustumCulled = false; m.renderOrder = 2; g.add(m); } return g;
}
/** A gate of two leaves, standing a hand's width open: planks, iron, and nothing at all to be seen between them. */
function gateDoors(x, z, wide, high) {
  if (!G.wood) { const W = 256, c = document.createElement('canvas'), q = c.getContext('2d'); c.width = c.height = W; let n = 400; const r = () => hash(n++); for (let i = 0; i < 4; i++) { const v = 58 + r() * 22; q.fillStyle = `rgb(${v + 18},${v},${v - 18})`; q.fillRect(i * 64, 0, 64, W); for (let j = 0; j < 90; j++) { q.strokeStyle = `rgba(${r() < 0.6 ? '20,12,6' : '150,116,78'},${0.1 + r() * 0.22})`; q.lineWidth = 0.6 + r() * 1.4; const a = i * 64 + r() * 62; q.beginPath(); q.moveTo(a, 0); q.bezierCurveTo(a + (r() - 0.5) * 8, 80, a + (r() - 0.5) * 8, 170, a + (r() - 0.5) * 5, W); q.stroke(); } q.fillStyle = 'rgba(8,5,3,0.9)'; q.fillRect(i * 64, 0, 3, W); }
    const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.wrapS = map.wrapT = THREE.RepeatWrapping; const bump = map.clone(); bump.colorSpace = THREE.NoColorSpace; G.wood = new THREE.MeshStandardMaterial({ map, bumpMap: bump, bumpScale: 2.5, roughness: 0.92 }); G.iron = new THREE.MeshStandardMaterial({ color: 0x3a3e46, roughness: 0.5, metalness: 0.8 }); }
  const g = new THREE.Group(), lw = wide / 2; g.position.set(x, 0, z + 0.6);
  for (const s of [-1, 1]) { const leaf = new THREE.Group(), add = (geo, m, px, py, pz) => { const o = new THREE.Mesh(geo, m); o.position.set(px, py, pz); o.castShadow = o.receiveShadow = true; leaf.add(o); return o; }; leaf.position.x = s * lw; leaf.rotation.y = -s * 0.13; add(new THREE.BoxGeometry(lw, high, 0.34), G.wood, -s * lw / 2, high / 2, 0);
    for (const y of [0.16, 0.5, 0.84]) { add(new THREE.BoxGeometry(lw * 0.94, 0.3, 0.44), G.iron, -s * lw / 2, high * y, 0); for (let i = 0; i < 5; i++) add(G.stud ||= new THREE.SphereGeometry(0.085, 8, 6), G.iron, -s * lw * (0.12 + i * 0.19), high * y, 0.23); } add(G.ring ||= new THREE.TorusGeometry(0.24, 0.05, 8, 18), G.iron, -s * lw * 0.84, high * 0.36, 0.27); g.add(leaf); }
  return g;
}
/** What is behind the wall: a sea of it, slow and nearly black, that never quite touches the stone. */
function hushSea(clock, { z, deep }) {
  mistMap();
  const g = new THREE.Group(); for (let i = 0; i < 3; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(90, deep).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT: clock, uI: { value: i }, uN: { value: G.mist } }, vertexShader: 'varying vec2 vP; varying vec2 vU; void main() { vU = uv; vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: 'uniform float uT, uI; uniform sampler2D uN; varying vec2 vP; varying vec2 vU; void main() { vec2 q = vP * (0.022 + uI * 0.006) + vec2(uT * 0.008 * (1.0 + uI * 0.5), uT * 0.005); float a = texture2D(uN, q + 0.22 * texture2D(uN, q * 0.7 - uT * 0.006).r).r, k = smoothstep(0.34 + uI * 0.05, 0.66, a); gl_FragColor = vec4(mix(vec3(0.012, 0.012, 0.02), vec3(0.17, 0.18, 0.24), k * k * k * 0.8), (uI < 0.5 ? 0.94 : k * 0.6) * smoothstep(0.0, 0.16, vU.y)); }' }));
    m.position.set(0, 0.25 + i * 1.0, z); m.renderOrder = 3 + i; m.frustumCulled = false; g.add(m); } return g;
}
/** (2.123.0) The sea at night, coming in over the sand: dark water, a line of foam that goes up the beach and back, and broken light lying on it. z: where it reaches at its lowest. */
function surf(clock, { z = 15, deep = 60 }) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(150, deep, 1, 1).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT: clock, uZ: { value: z } }, vertexShader: 'varying vec3 vW; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `uniform float uT, uZ; varying vec3 vW; float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); } float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
      void main() { vec2 p = vW.xz; float edge = uZ + sin(uT * 0.55) * 1.1 + sin(p.x * 0.22 + uT * 0.3) * 0.7 + (n(p * vec2(0.5, 0.2) + uT * 0.1) - 0.5) * 1.6, d = p.y - edge; if (d < 0.0) discard;
        float w = n(p * vec2(0.5, 1.5) + vec2(uT * 0.12, -uT * 0.5)) * 0.6 + n(p * vec2(1.3, 3.1) + vec2(-uT * 0.2, -uT * 0.8)) * 0.4, glint = smoothstep(0.62, 0.86, w) * (0.12 + 0.2 * smoothstep(0.0, 14.0, d));
        float foam = smoothstep(0.55, 0.0, d) * smoothstep(0.3, 0.75, n(p * 3.1 + uT * 0.25) + 0.22 * smoothstep(0.3, 0.0, d)) + smoothstep(0.35, 0.0, abs(d - 3.2 - sin(uT * 0.55 + 1.2) * 0.9 - n(p * 0.35) * 1.6)) * smoothstep(0.45, 0.75, n(p * 2.1 - uT * 0.2)) * 0.6;
        vec3 c = mix(vec3(0.02, 0.05, 0.075), vec3(0.004, 0.012, 0.03), smoothstep(0.0, 9.0, d)) + vec3(0.3, 0.42, 0.6) * glint; c = mix(c, vec3(0.36, 0.44, 0.52), clamp(foam, 0.0, 1.0) * 0.8); gl_FragColor = vec4(c, mix(0.62, 0.97, smoothstep(0.0, 5.0, d))); }` }));
  m.position.set(0, 0.16, z - 5 + deep / 2); m.renderOrder = 2; m.frustumCulled = false; return m;
}
/** (2.123.0) A slipway: big worn stones going down into the water, with the two wooden runs that the boats are dragged up on. */
function slipway({ w, from, to }) {
  if (!G.slip) { const c = document.createElement('canvas'); c.width = c.height = 1024; const x = c.getContext('2d'); let s = 7; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647); x.fillStyle = '#4b5157'; x.fillRect(0, 0, 1024, 1024);
    const rows = []; for (let y = 0; y < 1024;) { let h = 52 + r() * 22; if (1024 - y - h < 50) h = 1024 - y; rows.push([y, h]); y += h; }
    for (const [y, h] of rows) { const cuts = []; for (let q = 0; q < 1024;) { let k = 62 + r() * 78; if (1024 - q - k < 60) k = 1024 - q; cuts.push([q, k]); q += k; } const off = r() * 90;
      for (const [q, k] of cuts) for (const X of [q - off, q - off + 1024]) { const S = s, v = 104 + r() * 40, cx = X + k / 2, cy = y + h / 2; x.fillStyle = `rgb(${v * (0.94 + r() * 0.08) | 0},${v | 0},${v * (0.98 + r() * 0.08) | 0})`; x.beginPath(); for (let i = 0; i <= 14; i++) { const a = (i / 14) * 6.2832, co = Math.cos(a), si = Math.sin(a), m = Math.max(Math.abs(co), Math.abs(si)) ** 0.82; const px = cx + (co / m) * (k / 2 - 3.2) * (0.97 + 0.06 * (i % 14 ? r() : 0.5)), py = cy + (si / m) * (h / 2 - 3.2) * (0.97 + 0.06 * (i % 14 ? r() : 0.5)); if (i) x.lineTo(px, py); else x.moveTo(px, py); } x.fill();
        x.save(); x.clip(); for (let i = 0; i < 26; i++) { x.fillStyle = r() > 0.5 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.08)'; x.beginPath(); x.ellipse(X + r() * k, y + r() * h, 2 + r() * 13, 1.5 + r() * 5, r() * 3, 0, 7); x.fill(); } x.strokeStyle = 'rgba(255,255,255,0.1)'; x.lineWidth = 3; x.beginPath(); x.moveTo(X + 8, y + 5); x.lineTo(X + k - 8, y + 5); x.stroke(); if (r() > 0.72) { x.fillStyle = 'rgba(58,84,58,0.32)'; x.beginPath(); x.ellipse(X + r() * k, y + h - 4, 14 + r() * 22, 5 + r() * 6, 0, 0, 7); x.fill(); } x.restore(); if (X < 0) s = S; } }
    G.slip = new THREE.CanvasTexture(c); G.slip.colorSpace = THREE.SRGBColorSpace; G.slip.wrapT = G.slip.wrapS = THREE.RepeatWrapping; G.slip.anisotropy = 8;
    const d = document.createElement('canvas'); d.width = 64; d.height = 512; const y = d.getContext('2d'); for (let k = 0; k < 2; k++) { const v = 96 + r() * 22; y.fillStyle = '#17110b'; y.fillRect(0, k * 256, 64, 256); y.fillStyle = `rgb(${v * 1.1 | 0},${v * 0.86 | 0},${v * 0.66 | 0})`; y.fillRect(0, k * 256 + 2, 64, 252); for (let i = 0; i < 26; i++) { y.fillStyle = r() > 0.35 ? 'rgba(24,14,6,0.22)' : 'rgba(255,240,214,0.1)'; y.fillRect(r() * 64, k * 256 + 2, 1 + r() * 3, 252); } y.fillStyle = '#26241f'; for (const o of [20, 236]) for (const X of [18, 46]) { y.beginPath(); y.arc(X, k * 256 + o, 4, 0, 7); y.fill(); } } G.run = new THREE.CanvasTexture(d); G.run.colorSpace = THREE.SRGBColorSpace; G.run.wrapT = THREE.RepeatWrapping; G.run.anisotropy = 8; }
  const L = to - from, g = new THREE.Group(), t = G.slip.clone(), q = G.run.clone(); t.needsUpdate = q.needsUpdate = true; t.repeat.set(1, L / w); q.repeat.set(1, L / 6);
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.5, L), new THREE.MeshStandardMaterial({ map: t, roughness: 0.66, metalness: 0 })); m.position.set(0, -0.19, (from + to) / 2); m.receiveShadow = true; g.add(m);
  const wood = new THREE.MeshStandardMaterial({ map: q, roughness: 0.8 }); for (const X of [-0.21, 0.21]) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.3, L), wood); b.position.set(X * w, -0.06, (from + to) / 2); b.receiveShadow = b.castShadow = true; g.add(b); } return g;
}
/** (2.111.0) A ballroom's floor over the paving: polished squares, a gold star let into the middle, and the lamps lying in it. */
function ballFloor(clock, { size = 21, z = 0 }) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size, 1, 1).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ uniforms: { uT: clock }, vertexShader: 'varying vec3 vW; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `uniform float uT; varying vec3 vW; float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); } float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
      void main() { vec2 p = vW.xz, d = vec2(p.x + p.y, p.x - p.y) * 0.5, c = floor(d / 1.05), f = abs(fract(d / 1.05) - 0.5); float odd = mod(c.x + c.y, 2.0), v = n(p * 1.7 + 3.0 * n(p * 0.8)), vein = smoothstep(0.05, 0.0, abs(v - 0.5));
      vec3 a = vec3(0.4, 0.31, 0.24), b = vec3(0.055, 0.035, 0.09), g = vec3(0.8, 0.5, 0.14); vec3 k = mix(a, b, odd) * (0.86 + 0.28 * n(p * 5.0)) * (0.9 + 0.2 * h(c)); k = mix(k, odd > 0.5 ? vec3(0.2, 0.14, 0.27) : vec3(0.26, 0.19, 0.14), vein * 0.5); k *= 1.0 - 0.35 * smoothstep(0.485, 0.5, max(f.x, f.y));
      float r = length(p), t = atan(p.y, p.x), star = 2.1 + 1.7 * pow(abs(cos(t * 4.0)), 6.0), e = 0.035; float gold = max(smoothstep(e, 0.0, abs(r - star) - 0.05), max(smoothstep(e, 0.0, abs(r - 5.6) - 0.06), smoothstep(e, 0.0, abs(r - 5.95) - 0.03))); if (r < star) k = mix(k, vec3(0.1, 0.05, 0.19) * (0.8 + 0.4 * v), 0.75); k = mix(k, g, gold);
      vec3 V = normalize(cameraPosition - vW); float s = 0.0; for (int i = 0; i < 7; i++) { float q = float(i) / 6.0 * 3.14159; vec2 L = vec2(-cos(q) * 6.4, -sin(q) * 6.6 + 0.4); vec2 to = p - L; s += exp(-dot(to, to) * vec2(0.16, 0.16).x) * (0.85 + 0.15 * sin(uT * 7.0 + float(i) * 2.0)); } k *= vec3(0.42, 0.4, 0.5) + vec3(1.0, 0.8, 0.55) * 0.75 * s; k += vec3(1.0, 0.56, 0.2) * s * 0.06; k += vec3(0.5, 0.42, 0.7) * pow(1.0 - max(V.y, 0.0), 3.0) * 0.12;
      gl_FragColor = vec4(k, 1.0);
#include <colorspace_fragment>

      }` })); m.position.set(0, 0.045, z); m.renderOrder = 1; return m;
}
/** (2.111.4) Light coming down from high windows, in shafts, with the dust going slowly round in it. at: [x, z, how wide, lean]. */
function shafts(clock, list) {
  const g = new THREE.Group(), H = 13; for (const [x, z, w, lean = 0.3] of list) { const m = new THREE.Mesh(new THREE.CylinderGeometry(w * 0.34, w, H, 28, 1, true).translate(0, H / 2, 0), G.shaft ||= new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uT: clock }, vertexShader: 'varying vec2 vU; varying vec3 vN; varying vec3 vE; void main() { vU = uv; vN = normalize(normalMatrix * normal); vec4 e = modelViewMatrix * vec4(position, 1.0); vE = normalize(-e.xyz); gl_Position = projectionMatrix * e; }',
    fragmentShader: 'uniform float uT; varying vec2 vU; varying vec3 vN; varying vec3 vE; float h(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); } void main() { float edge = pow(abs(dot(normalize(vN), normalize(vE))), 2.2), k = smoothstep(0.0, 0.3, vU.y) * smoothstep(1.0, 0.45, vU.y); vec2 q = vec2(vU.x * 26.0, vU.y * 12.0 - uT * 0.16), c = floor(q), f = fract(q) - 0.5; f -= (vec2(h(c), h(c + 7.0)) - 0.5) * 0.6; float mote = smoothstep(0.09, 0.0, length(f)) * step(0.72, h(c + 3.0)) * (0.5 + 0.5 * sin(uT * 1.7 + h(c) * 40.0)); gl_FragColor = vec4(vec3(1.0, 0.82, 0.52) * (edge * k * 0.17 + mote * k * 0.7), 1.0);\n#include <colorspace_fragment>\n }' })); m.position.set(x, 0, z); m.rotation.z = lean; m.renderOrder = 6; m.frustumCulled = false; g.add(m); } return g;
}
/** (2.111.0) A tall mirror in a gold frame: dark glass with the lamps going slowly across it. */
function bigMirror(clock, { x, z, rot = 0, w = 3, h = 4.4 }) {
  const g = new THREE.Group(), gold = new THREE.MeshStandardMaterial({ color: 0xc79a3c, metalness: 0.65, roughness: 0.38, emissive: 0x3a2406 }), bar = (a, b, c, px, py, pz = 0) => { const m = new THREE.Mesh(new THREE.BoxGeometry(a, b, c), gold); m.position.set(px, py, pz); m.castShadow = true; g.add(m); };
  bar(0.24, h, 0.3, -w / 2, h / 2 + 0.2); bar(0.24, h, 0.3, w / 2, h / 2 + 0.2); bar(w + 0.5, 0.3, 0.4, 0, 0.2); bar(w + 0.4, 0.3, 0.36, 0, h + 0.3); const top = new THREE.Mesh(new THREE.TorusGeometry(w * 0.3, 0.13, 8, 20, Math.PI), gold); top.position.y = h + 0.4; g.add(top); for (const s of [-1, 1]) { bar(0.3, 0.16, 1.5, s * w * 0.42, 0.08); const k = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 9), gold); k.position.set(s * w / 2, h + 0.6, 0); g.add(k); }
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.1, h), new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { uT: clock }, vertexShader: 'varying vec2 vU; void main() { vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform float uT; varying vec2 vU; void main() { vec3 c = mix(vec3(0.05, 0.06, 0.13), vec3(0.2, 0.19, 0.34), vU.y); float d = vU.x * 0.8 + vU.y * 0.6; c += vec3(0.5, 0.46, 0.62) * (smoothstep(0.05, 0.0, abs(fract(d - uT * 0.03) - 0.5) - 0.03) * 0.35 + smoothstep(0.02, 0.0, abs(fract(d - uT * 0.03) - 0.62)) * 0.25); for (int i = 0; i < 5; i++) { vec2 p = vec2(0.15 + 0.18 * float(i), 0.62 + 0.09 * sin(float(i) * 2.1 + uT * 0.2)); c += vec3(1.0, 0.72, 0.34) * 0.006 / (0.004 + dot(vU - p, vU - p)) * 0.25; } gl_FragColor = vec4(c, 1.0); }' })); glass.position.y = h / 2 + 0.25; g.add(glass);
  g.position.set(x, heightAt(x, z), z); g.rotation.y = rot; return g;
}
/** A lady's glove, off a balcony: it turns over as it comes down, lies there, and is gone. */
export function dropGlove(R, x, z) {
  const g = R.exploreGroup; if (!g) return; if (!G.glove) { const s = new THREE.Shape(); s.moveTo(-0.13, -0.3); s.lineTo(0.13, -0.3); s.lineTo(0.15, 0.06); for (const [a, t] of [[0.13, 0.36], [0.05, 0.42], [-0.03, 0.4], [-0.11, 0.33]]) { s.lineTo(a, t); s.lineTo(a - 0.06, t); s.lineTo(a - 0.065, 0.1); } s.lineTo(-0.27, 0.12); s.lineTo(-0.24, 0.02); s.lineTo(-0.13, -0.06); G.glove = new THREE.ShapeGeometry(s); G.gloveM = new THREE.MeshStandardMaterial({ color: 0xf6efe2, side: THREE.DoubleSide, roughness: 0.8, emissive: 0x4a4438 }); }
  const m = new THREE.Mesh(G.glove, G.gloveM); m.scale.setScalar(0.75); m.castShadow = true; m.frustumCulled = false; g.add(m); let t0 = null; const y0 = heightAt(x, z);
  m.onBeforeRender = () => { const t = R.time; if (t0 === null) t0 = t; const k = (t - t0) / 2.6; if (k > 2.2) { m.visible = false; return; } const f = Math.min(1, k); m.position.set(x + Math.sin(f * 9) * 0.5 * (1 - f), y0 + 0.05 + 6.4 * (1 - f), z + Math.cos(f * 7) * 0.3 * (1 - f)); m.rotation.set(-Math.PI / 2 + (1 - f) * Math.sin(f * 8) * 1.1, 0, f * 5); };
}
/** Called once the map is up; what it adds goes with the map. `ribs`: [x, z, height, how far over]. `lines`: pairs of [x, y, z]. */
export function dressDream(R, D) {
  const g = R.exploreGroup; if (!g || !D) return; const set = new THREE.Group(); set.name = 'dream-set'; if (!G.bone) { const S = boneSkin(); G.bone = new THREE.MeshStandardMaterial({ vertexColors: true, map: S.map, bumpMap: S.bump, bumpScale: 3, roughness: 0.86 }); }
  (D.ribs || []).forEach(([x, z, h, over], i) => { const m = new THREE.Mesh(ribGeometry(h, over, i + 1), G.bone); m.position.set(x, 0, z); m.rotation.y = x > 0 ? Math.PI : 0; m.castShadow = m.receiveShadow = true; set.add(m); });
  (D.lines || []).forEach(([a, b, sag, n], i) => set.add(washing(R.windClock, new V3(...a), new V3(...b), sag, n, i * 17 + 2))); g.add(set);
  if (D.wall) { const W = D.wall, k = W.scale, seg = 4.2, walls = [], towers = [], put = (id, list) => instanceBuilding(id, list).then((m) => { if (m && R.exploreGroup === g) { m.scale.setScalar(k); g.add(m); } }); // (their own size, and the whole of it grown: a wall from before anybody kept count)
    for (const s of [-1, 1]) { const x0 = (W.x || 0) + s * (W.gap + 4.4 * k * 0.5); towers.push({ x: x0 / k, z: W.z / k, rot: 0, len: 4.4 }); for (let x = x0 + s * (2.2 + seg / 2) * k; x > W.from && x < W.to; x += s * seg * k) walls.push({ x: x / k, z: W.z / k, rot: 0, len: seg * 1.04 }); }
    put('wall_straight', walls); put('wall_tower', towers); }
  for (const [x, z, y, k] of D.fires || []) R.dreamFire(x, y, z, k);
  if (D.ball) set.add(ballFloor(R.windClock, D.ball));
  if (D.shafts) set.add(shafts(R.windClock, D.shafts));
  if (D.mirror) set.add(bigMirror(R.windClock, D.mirror));
  if (D.baby) set.add(bundle(R.windClock, D.baby));
  if (D.ley) set.add(leyLines(R.windClock, D.ley));
  if (D.gate) set.add(gateDoors(...D.gate)); if (D.hush) set.add(hushSea(R.windClock, D.hush)); if (D.surf) set.add(surf(R.windClock, D.surf)); if (D.slip) set.add(slipway(D.slip)); if (D.tear) { R.warTear = makeTear(R.windClock, D.tear); set.add(R.warTear); } for (const [id, x, z, rot, w] of D.homes || []) placeBuilding(id, { x, z, rot, fw: w, fd: w }).then((b) => { if (b && set.parent) { b.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true; }); set.add(b); } });
  for (const [key, name, x, z, o] of D.hidden || []) { let h = set.getObjectByName('dream-' + key); if (!h) { h = new THREE.Group(); h.name = 'dream-' + key; set.add(h); } R.placeProp(name, h, { x, z, ...o }); } // (what is only there from some moment on: d.show)
  for (const [name, x, z, o] of D.props || []) R.placeProp(name, g, { x, z, ...o });
}
