// (1.0) The ways between maps, drawn.
//  - buildBeacon: an ordinary exit, as in MapleStory: a ring of light on the ground, a soft column rising from it,
//    rings drifting up the column and motes of light climbing; brighter and quicker while it carries you off.
//  - buildWayDown: the Verge's way to the Deep: (1.9.52) a whirlpool in the ground, violet arms into a black middle,
//    shards of black stone leaning over it, motes drawn in and down.
//  - buildWayUp: the Verge's way to Caelum: (1.9.52) a column of light from a gold sigil, a white stair winding up
//    round it, a halo turning at its head, motes climbing.
//  - buildCrack: the crack in the air: (0.99.22) a black wound taller than a door, a pale rim, lightning and
//    dark tendrils off it, scorched ground and ash
// Each returns { group, anim(dt, time, k) } (k: 0 at rest, rising to 1 while it is taking you).
import * as THREE from 'three';
import { ProxyLight } from './lightpool.js'; // (1.53) a light three does not count (see lightpool.js)
import { softDot } from './environment.js'; // (2.44.0) points are hard squares without a picture
import { propInstances } from './props.js'; // eslint-disable-line no-unused-vars

const add = (color, opacity) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending });

/** A column whose light fades out toward the top (an open tube with vertex colours). */
function fadeTube(r0, r1, h) {
  const geo = new THREE.CylinderGeometry(r1, r0, h, 40, 6, true).translate(0, h / 2, 0);
  const pos = geo.attributes.position, col = [];
  for (let i = 0; i < pos.count; i++) {
    // clamped: float rounding puts the top ring a hair above h, and a negative base gives NaN, which the bloom
    // pass spreads into black blocks across the screen (0.99.7)
    const k = Math.pow(Math.min(1, Math.max(0, 1 - pos.getY(i) / h)), 1.6);
    col.push(k, k, k);
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return geo;
}

// (1.8) `other`: a way into the other world (the Verge and Lacuna): violet, not the road's pale blue
export function buildBeacon(ringGeo, other = false) {
  const C = other ? [0xc6a6ff, 0x8a4ad8, 0x9a5ae8, 0xe0c8ff, 0xd8c0ff, 0xf2e8ff] : [0x9fdcff, 0x5fb8ff, 0x6fc4ff, 0xbfe6ff, 0xbfe8ff, 0xeaf8ff];
  const group = new THREE.Group();
  const pad = new THREE.Mesh(ringGeo, add(C[0], 0.55));
  pad.position.y = 0.12; // (2.44.0) 0.05 sank into a rise in the ground at Ashen Ridge
  const glow = new THREE.Mesh(new THREE.CircleGeometry(1, 40).rotateX(-Math.PI / 2), add(C[1], 0.12));
  glow.position.y = 0.1;
  const colMat = add(C[2], 0.2);
  colMat.vertexColors = true;
  const column = new THREE.Mesh(fadeTube(1.25, 1.0, 3.6), colMat);
  const coreMat = add(C[3], 0.16);
  coreMat.vertexColors = true;
  const core = new THREE.Mesh(fadeTube(0.22, 0.12, 2.4), coreMat);
  const rings = [];
  const ringShape = new THREE.RingGeometry(0.94, 1.04, 48).rotateX(-Math.PI / 2);
  for (let i = 0; i < 3; i++) {
    const m = new THREE.Mesh(ringShape, add(C[4], 0.7));
    m.userData.phase = i / 3;
    rings.push(m);
  }
  const motes = [];
  const moteGeo = new THREE.IcosahedronGeometry(0.045, 1);
  for (let i = 0; i < 14; i++) {
    const m = new THREE.Mesh(moteGeo, add(C[5], 0.9));
    const a = (i / 14) * Math.PI * 2;
    m.userData = { a, r: 0.35 + ((i * 37) % 10) / 14, phase: ((i * 53) % 14) / 14, speed: 0.22 + ((i * 17) % 7) / 40 };
    motes.push(m);
  }
  group.add(glow, pad, column, core, ...rings, ...motes);
  return { group, pad, glow, column, core, rings, motes };
}

/** Animate a beacon (k: how far it has got with taking you, 0 to 1). */
export function animBeacon(v, dt, time, k) {
  const r = v.gate ? v.gate.r : 2;
  v.pad.scale.setScalar(r * (1 - 0.35 * k) * (1 + Math.sin(time * 2.4) * 0.03));
  v.glow.scale.setScalar(r * 1.05);
  v.glow.material.opacity = 0.1 + 0.25 * k;
  v.column.scale.set(r / 2, 1 + 0.25 * k, r / 2);
  v.column.material.opacity = 0.18 + Math.sin(time * 2) * 0.04 + 0.35 * k;
  v.core.material.opacity = 0.14 + 0.4 * k;
  v.pad.material.opacity = 0.5 + 0.35 * k;
  v.column.rotation.y += dt * 0.4;
  const pace = 0.45 + 1.6 * k;
  for (const m of v.rings) {
    const t = (m.userData.phase + time * pace * 0.5) % 1;
    m.position.y = 0.15 + t * 3.2;
    m.scale.setScalar((r / 2) * (1.05 - 0.25 * t));
    m.material.opacity = (1 - t) * (0.45 + 0.4 * k);
  }
  for (const m of v.motes) {
    const u = m.userData, t = (u.phase + time * u.speed * (1 + 2 * k)) % 1;
    const a = u.a + time * 0.6;
    m.position.set(Math.cos(a) * u.r * (r / 2), 0.1 + t * 3.6, Math.sin(a) * u.r * (r / 2));
    m.material.opacity = Math.sin(t * Math.PI) * 0.9;
    m.rotation.y += dt * 3;
  }
}

// (1.9.52) Shaders for the Verge's two ways, drawn flat on the ground so they read from the camera above.
const DISC_VERT = 'varying vec2 vUv; void main() { vUv = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
/** A whirlpool sinking into the ground: violet arms spiralling into a black middle. */
const VORTEX_FRAG = `
varying vec2 vUv; uniform float uTime, uK;
void main() {
  float r = length(vUv); if (r > 1.0) discard;
  float a = atan(vUv.y, vUv.x);
  float spin = uTime * (0.9 + 2.5 * uK);
  float arms = sin(5.0 * a + 9.0 * log(max(r, 0.02)) + spin * 3.0);
  float arms2 = sin(3.0 * a - 6.0 * log(max(r, 0.02)) + spin * 1.7);
  float band = smoothstep(0.15, 1.0, arms) * 0.75 + smoothstep(0.4, 1.0, arms2) * 0.35;
  float rim = smoothstep(1.0, 0.82, r);
  float deep = smoothstep(0.05, 0.75, r);            // black in the middle
  vec3 col = mix(vec3(0.02, 0.0, 0.05), vec3(0.36, 0.14, 0.78), band * deep);
  col += vec3(0.85, 0.6, 1.0) * pow(max(band * deep, 0.0), 3.0) * (0.6 + 0.8 * uK);
  col += vec3(0.6, 0.35, 1.0) * smoothstep(0.86, 0.97, r) * smoothstep(1.0, 0.97, r) * (0.8 + 0.4 * sin(uTime * 2.0));
  gl_FragColor = vec4(col, rim * (0.55 + 0.45 * (1.0 - deep) + 0.35 * band));
}`;
/** A ring of gold on the ground: three circles, turning rune-ticks between them, rays from the middle. */
const SIGIL_FRAG = `
varying vec2 vUv; uniform float uTime, uK;
float ring(float r, float at, float w) { return smoothstep(w, 0.0, abs(r - at)); }
void main() {
  float r = length(vUv); if (r > 1.0) discard;
  float a = atan(vUv.y, vUv.x) / 6.2831853 + 0.5;
  float g = ring(r, 0.96, 0.025) + ring(r, 0.8, 0.018) + ring(r, 0.42, 0.02) * 0.8;
  float ticks = step(0.55, fract(a * 36.0 + uTime * 0.12)) * step(0.83, r) * step(r, 0.93);
  float runes = step(0.7, fract(a * 12.0 - uTime * 0.2)) * step(0.48, r) * step(r, 0.74) * step(0.35, fract(r * 9.0));
  float rays = pow(max(0.0, sin(a * 6.2831853 * 8.0 + uTime * 0.6)), 12.0) * smoothstep(0.42, 0.1, r);
  float core = smoothstep(0.45, 0.0, r) * 0.45;
  float v = g + ticks * 0.8 + runes * 0.55 + rays * 0.6 + core;
  vec3 col = mix(vec3(0.86, 0.6, 0.16), vec3(1.0, 0.92, 0.62), clamp(core * 2.0 + rays + uK, 0.0, 1.0));
  gl_FragColor = vec4(col, clamp(v * (0.8 + 0.2 * sin(uTime * 1.5)) * (0.9 + 0.5 * uK), 0.0, 1.0));
}`;
const discMat = (frag, blending) => new THREE.ShaderMaterial({ vertexShader: DISC_VERT, fragmentShader: frag, uniforms: { uTime: { value: 0 }, uK: { value: 0 } }, transparent: true, depthWrite: false, blending });

/** Motes: points we move ourselves each frame (cheap, and no allocation). */
function motes(n, color, size) {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({ color, size: size * 1.7, map: softDot(), transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true }));
  pts.frustumCulled = false;
  return pts;
}

/**
 * (1.9.52) The way to the Deep: a whirlpool in the ground. Violet arms spiral into a black middle; broken shards of
 * black stone ring it, leaning in and slowly sinking and rising; motes of violet are drawn in and down; a ring of
 * runes burns round the rim. (Drawn flat, so it reads from above: the old arch looked like a doorway lying down.)
 */
export function buildWayDown(ringGeo) {
  const group = new THREE.Group();
  const R = 2.3;
  const lip = new THREE.Mesh(new THREE.TorusGeometry(R, 0.22, 8, 48).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x1c1726, roughness: 0.95, emissive: 0x1a0638, emissiveIntensity: 0.6 }));
  lip.position.y = 0.06;
  lip.receiveShadow = true;
  const vortex = new THREE.Mesh(new THREE.CircleGeometry(R, 64).rotateX(-Math.PI / 2), discMat(VORTEX_FRAG, THREE.NormalBlending));
  vortex.position.y = 0.08;
  const glow = new THREE.Mesh(new THREE.CircleGeometry(R * 1.55, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x14062a, transparent: true, opacity: 0.4, depthWrite: false })); // a bruise on the ground
  glow.position.y = 0.03;
  const runes = new THREE.Mesh(ringGeo, add(0x7a3ce0, 0.55));
  runes.scale.setScalar(R + 0.45);
  runes.position.y = 0.05;
  group.add(glow, vortex, lip, runes);
  // shards of black glass and stone, leaning in over the pit
  const shardMat = new THREE.MeshStandardMaterial({ color: 0x1a1424, roughness: 0.4, metalness: 0.3, emissive: 0x4a1a90, emissiveIntensity: 0.35, flatShading: true });
  const shards = [];
  for (let i = 0; i < 7; i++) {
    const h = 1.1 + ((i * 37) % 7) * 0.18;
    const m = new THREE.Mesh(new THREE.ConeGeometry(0.22 + (i % 3) * 0.06, h, 4), shardMat);
    const a = (i / 7) * Math.PI * 2 + 0.3;
    const pivot = new THREE.Group();
    pivot.position.set(Math.cos(a) * (R + 0.25), 0, Math.sin(a) * (R + 0.25));
    pivot.rotation.y = -a;
    m.position.y = h / 2;
    m.castShadow = true;
    pivot.add(m);
    pivot.userData = { lean: 0.35 + (i % 3) * 0.1, ph: i * 1.7 };
    pivot.rotation.z = pivot.userData.lean;
    group.add(pivot);
    shards.push(pivot);
  }
  // motes spiralling in and down
  const N = 70, mt = motes(N, 0xc9a6ff, 0.14);
  const seeds = [];
  for (let i = 0; i < N; i++) seeds.push({ a: (i * 2.399) % 6.283, t: (i / N) });
  group.add(mt);
  const light = new ProxyLight(0x8a4cff, 1.4, 7, 2);
  light.position.y = 0.8;
  group.add(light);
  return {
    group,
    anim(dt, time, k) {
      vortex.material.uniforms.uTime.value = time;
      vortex.material.uniforms.uK.value = k;
      runes.rotation.y -= dt * (0.15 + k);
      runes.material.opacity = 0.35 + 0.2 * Math.sin(time * 2.1) + 0.3 * k;
      for (const p of shards) {
        p.rotation.z = p.userData.lean + Math.sin(time * 0.8 + p.userData.ph) * 0.06 + k * 0.3;
        p.position.y = Math.sin(time * 0.9 + p.userData.ph) * 0.08 - k * 0.3;
      }
      const pos = mt.geometry.attributes.position.array, sp = 0.18 + 0.6 * k;
      for (let i = 0; i < N; i++) {
        const s = seeds[i];
        const t = (s.t + time * sp) % 1; // 0 at the rim, 1 gone
        const r = (R + 0.6) * (1 - t), a = s.a + t * 5.5 + time * 0.3;
        pos[i * 3] = Math.cos(a) * r;
        pos[i * 3 + 1] = 0.9 * (1 - t) * (1 - t) + 0.12 - t * 0.4;
        pos[i * 3 + 2] = Math.sin(a) * r;
      }
      mt.geometry.attributes.position.needsUpdate = true;
      light.intensity = 1.2 + 0.4 * Math.sin(time * 1.6) + 1.5 * k;
    },
  };
}

/**
 * (1.9.52) The way to Caelum: a column of light rising from a ring of gold. White steps wind up round the column in a
 * spiral, each drifting a little; a halo turns at its head; motes of light climb it. (From above: a gold sigil, a
 * bright core, and a stair turning round it.)
 */
export function buildWayUp(ringGeo) {
  const group = new THREE.Group();
  const R = 2.1;
  const floor = new THREE.Mesh(new THREE.CircleGeometry(R + 0.3, 64).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xe8e0d0, roughness: 0.8 })); // pale stone under the sigil, so its gold reads
  floor.position.y = 0.05;
  floor.receiveShadow = true;
  const rimStone = new THREE.Mesh(new THREE.TorusGeometry(R + 0.3, 0.1, 6, 64).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xd9c08a, roughness: 0.4, metalness: 0.5 }));
  rimStone.position.y = 0.06;
  const sigil = new THREE.Mesh(new THREE.CircleGeometry(R, 64).rotateX(-Math.PI / 2), discMat(SIGIL_FRAG, THREE.NormalBlending));
  sigil.position.y = 0.07;
  const pad = new THREE.Mesh(new THREE.CylinderGeometry(R * 0.5, R * 0.56, 0.16, 32), new THREE.MeshStandardMaterial({ color: 0xf2ece0, roughness: 0.6, emissive: 0xffe0a0, emissiveIntensity: 0.15 }));
  pad.position.y = 0.08;
  pad.receiveShadow = true;
  const colMat = add(0xffe6b0, 0.22);
  colMat.vertexColors = true;
  const column = new THREE.Mesh(fadeTube(0.75, 0.45, 7), colMat);
  const core = new THREE.Mesh(fadeTube(0.22, 0.08, 8), (() => { const m = add(0xfff6e0, 0.3); m.vertexColors = true; return m; })());
  group.add(floor, rimStone, sigil, pad, column, core);
  // a stair winding up round the column
  const stone = new THREE.MeshStandardMaterial({ color: 0xf6f0e4, roughness: 0.55, emissive: 0xffe6b0, emissiveIntensity: 0.12 });
  const goldM = new THREE.MeshStandardMaterial({ color: 0xe9c46a, roughness: 0.3, metalness: 0.7, emissive: 0x7a5410, emissiveIntensity: 0.5 });
  const steps = [];
  const STEPS = 8;
  for (let i = 0; i < STEPS; i++) {
    const st = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.1, 0.8), stone); // long side out from the column
    const edge = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.03, 0.82), goldM);
    edge.position.set(0.2, 0.06, 0);
    st.add(edge);
    st.castShadow = true;
    const a = i * 0.8, y = 0.5 + i * 0.5, r = 1.35;
    st.position.set(Math.cos(a) * r, y, Math.sin(a) * r);
    st.rotation.y = -a;
    st.userData = { y, a };
    group.add(st);
    steps.push(st);
  }
  const halo = new THREE.Mesh(new THREE.TorusGeometry(1.05, 0.07, 10, 56).rotateX(-Math.PI / 2), goldM);
  halo.position.y = 4.6;
  const haloGlow = new THREE.Mesh(new THREE.RingGeometry(0.9, 1.5, 56).rotateX(-Math.PI / 2), add(0xffe6a8, 0.22));
  haloGlow.position.y = 4.6;
  group.add(halo, haloGlow);
  const N = 60, mt = motes(N, 0xfff2cc, 0.12);
  const seeds = [];
  for (let i = 0; i < N; i++) seeds.push({ a: (i * 2.399) % 6.283, r: 0.3 + ((i * 7) % 10) / 10 * 1.4, t: i / N });
  group.add(mt);
  const light = new ProxyLight(0xffd98a, 1.3, 8, 2);
  light.position.y = 1.5;
  group.add(light);
  return {
    group,
    anim(dt, time, k) {
      sigil.material.uniforms.uTime.value = time;
      sigil.material.uniforms.uK.value = k;
      sigil.rotation.y += dt * 0.05;
      column.material.opacity = 0.18 + 0.05 * Math.sin(time * 1.7) + 0.4 * k;
      core.material.opacity = 0.25 + 0.08 * Math.sin(time * 2.3) + 0.4 * k;
      steps.forEach((st, i) => { st.position.y = st.userData.y + Math.sin(time * 1.2 + i * 0.7) * 0.06; });
      halo.position.y = haloGlow.position.y = 4.6 + Math.sin(time * 1.1) * 0.12;
      halo.rotation.y += dt * (0.3 + 2 * k);
      haloGlow.material.opacity = 0.18 + 0.1 * Math.sin(time * 1.9) + 0.4 * k;
      const pos = mt.geometry.attributes.position.array, sp = 0.12 + 0.5 * k;
      for (let i = 0; i < N; i++) {
        const s = seeds[i];
        const t = (s.t + time * sp) % 1;
        const a = s.a + time * 0.4 + t * 2;
        pos[i * 3] = Math.cos(a) * s.r * (1 - 0.6 * t);
        pos[i * 3 + 1] = 0.2 + t * 5.5;
        pos[i * 3 + 2] = Math.sin(a) * s.r * (1 - 0.6 * t);
      }
      mt.geometry.attributes.position.needsUpdate = true;
      light.intensity = 1.1 + 0.3 * Math.sin(time * 1.4) + 1.5 * k;
    },
  };
}

/** The crack in the air: a jagged tear of light, taller than a door; shards turn slowly round it. */
export function buildCrack(o) {
  // (0.99.22) a wound in the air, not a light: a black void with a thin pale-violet rim, lightning crawling off it,
  // dark tendrils clawing out from its edges, scorched ground beneath and ash drifting up
  const group = new THREE.Group();
  group.position.set(o.x, 0, o.z);
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const tear = (w, h, jag) => {
    // a long thin lens, ragged on both sides, narrower at the top and bottom than in the middle
    const pts = [];
    const n = 22;
    for (let i = 0; i <= n; i++) {
      const t = i / n, y = 0.35 + t * h, x = Math.pow(Math.sin(t * Math.PI), 1.4) * w * (0.6 + rnd() * jag);
      pts.push(new THREE.Vector2(x, y));
    }
    for (let i = n; i >= 0; i--) {
      const t = i / n, y = 0.35 + t * h, x = Math.pow(Math.sin(t * Math.PI), 1.4) * w * (0.6 + rnd() * jag);
      pts.push(new THREE.Vector2(-x, y));
    }
    return new THREE.ShapeGeometry(new THREE.Shape(pts));
  };
  const dark = (color, opacity) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide });
  const haze = new THREE.Mesh(tear(1.5, 5.0, 0.5), dark(0x14051f, 0.55)); // a bruise in the air round it
  haze.position.y = -0.3;
  const rim = new THREE.Mesh(tear(0.5, 4.4, 0.7), add(0xc6a6ff, 0.55)); // the thin pale edge
  rim.position.y = -0.12;
  const rim2 = new THREE.Mesh(tear(0.8, 4.7, 0.8), add(0x6a2aa8, 0.3));
  rim2.position.y = -0.22;
  const voidM = new THREE.Mesh(tear(0.4, 4.2, 0.55), new THREE.MeshBasicMaterial({ color: 0x030106, side: THREE.DoubleSide })); // the hole itself
  // stars far inside the void (a few points, slowly turning)
  const starGeo = new THREE.BufferGeometry();
  const sp = [];
  for (let i = 0; i < 26; i++) sp.push((rnd() - 0.5) * 0.4, 0.9 + rnd() * 3.4, (rnd() - 0.5) * 0.02);
  starGeo.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3));
  const stars = new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xd8c8ff, size: 0.09, map: softDot(), transparent: true, opacity: 0.8, depthWrite: false, blending: THREE.AdditiveBlending }));
  const face = new THREE.Group();
  face.add(haze, rim2, rim, voidM, stars);
  for (const m of [haze, rim2, rim, voidM, stars]) m.renderOrder = 2;
  const back = face.clone();
  back.rotation.y = Math.PI / 2; // seen from any side
  // tendrils: dark curling roots reaching out of its edges
  const tendrils = [];
  const tMat = new THREE.MeshLambertMaterial({ color: 0x120a18, emissive: 0x1a0626 });
  for (let i = 0; i < 9; i++) {
    const side = i % 2 ? 1 : -1, y0 = 0.9 + rnd() * 3.2, reach = 1.1 + rnd() * 1.6;
    const pts = [];
    for (let k = 0; k <= 6; k++) {
      const t = k / 6;
      pts.push(new THREE.Vector3(side * (0.15 + t * reach), y0 + Math.sin(t * 3 + i) * 0.35 * t - t * t * 0.6, Math.sin(t * 4 + i * 2) * 0.3 * t));
    }
    const geo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 18, 0.045, 5, false);
    // taper toward the tip
    const pos = geo.attributes.position;
    for (let v = 0; v < pos.count; v++) {
      const seg = Math.floor(v / 6) / 18;
      const c = new THREE.Vector3().fromBufferAttribute(pos, v);
      const p0 = new THREE.CatmullRomCurve3(pts).getPoint(Math.min(1, seg));
      c.sub(p0).multiplyScalar(1.4 - seg * 1.2).add(p0);
      pos.setXYZ(v, c.x, c.y, c.z);
    }
    const m = new THREE.Mesh(geo, tMat);
    m.userData = { phase: rnd() * 6.283, y0, side };
    m.rotation.y = (i % 4) * (Math.PI / 4) + (i > 4 ? Math.PI / 2 : 0);
    tendrils.push(m);
  }
  // lightning: jagged bolts off the rim, remade every moment
  const boltGeo = new THREE.BufferGeometry();
  const BOLTS = 4, SEGS = 7;
  boltGeo.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(BOLTS * SEGS * 2 * 3), 3));
  const bolts = new THREE.LineSegments(boltGeo, new THREE.LineBasicMaterial({ color: 0xe6dcff, transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending }));
  const remake = () => {
    const a = boltGeo.attributes.position.array;
    let o = 0;
    for (let b = 0; b < BOLTS; b++) {
      let x = (rnd() - 0.5) * 0.4, y = 0.8 + rnd() * 3.6, z = (rnd() - 0.5) * 0.4;
      const dir = rnd() * Math.PI * 2, out = 0.18 + rnd() * 0.22;
      for (let s2 = 0; s2 < SEGS; s2++) {
        const nx = x + Math.cos(dir) * out + (rnd() - 0.5) * 0.25, ny = y + (rnd() - 0.6) * 0.35, nz = z + Math.sin(dir) * out + (rnd() - 0.5) * 0.25;
        a[o++] = x; a[o++] = y; a[o++] = z; a[o++] = nx; a[o++] = ny; a[o++] = nz;
        x = nx; y = ny; z = nz;
      }
    }
    boltGeo.attributes.position.needsUpdate = true;
  };
  remake();
  // scorched ground, and ash rising
  const scorch = new THREE.Mesh(new THREE.CircleGeometry(2.2, 32).rotateX(-Math.PI / 2), dark(0x0a0410, 0.55));
  scorch.position.y = 0.04;
  const ashGeo = new THREE.BufferGeometry();
  const ASH = 40, ap = new Float32Array(ASH * 3), av = [];
  for (let i = 0; i < ASH; i++) { ap[i * 3] = (rnd() - 0.5) * 2.4; ap[i * 3 + 1] = rnd() * 5; ap[i * 3 + 2] = (rnd() - 0.5) * 2.4; av.push(0.2 + rnd() * 0.5); }
  ashGeo.setAttribute('position', new THREE.Float32BufferAttribute(ap, 3));
  const ash = new THREE.Points(ashGeo, new THREE.PointsMaterial({ color: 0x2a1a36, size: 0.12, map: softDot(), transparent: true, opacity: 0.8, depthWrite: false }));
  // (1.5) open (the Granted have fallen): the other side's sky shows through, sunlit, and a warm light spills out
  const sky = new THREE.Mesh(tear(0.36, 4.0, 0.5), new THREE.MeshBasicMaterial({ color: 0xbfe0f2, side: THREE.DoubleSide }));
  sky.position.set(0, 0.1, 0.004);
  const sun = new THREE.Mesh(tear(0.9, 4.6, 0.6), add(0xffd98a, 0.0));
  sun.position.set(0, -0.15, 0.008);
  for (const m of [sky, sun]) { m.renderOrder = 3; m.visible = false; }
  face.add(sky, sun);
  const skyB = sky.clone(), sunB = sun.clone();
  back.add(skyB, sunB);
  let open = false;
  group.add(face, back, ...tendrils, bolts, scorch, ash);
  let boltT = 0;
  return {
    group,
    /** (1.5) open: the crack lets you through to Lacuna */
    setOpen(on) {
      if (open === !!on) return;
      open = !!on;
      for (const m of [sky, sun, skyB, sunB]) m.visible = open;
      rim.material.color.setHex(open ? 0xe2c8ff : 0xc6a6ff); // (1.8) violet either way: a way into the other world
    },
    anim(dt, time) {
      // the rim breathes and stutters; lightning comes in bursts
      const flick = 0.75 + 0.25 * Math.sin(time * 11.7) * Math.sin(time * 4.3);
      rim.material.opacity = 0.5 * flick;
      rim2.material.opacity = 0.22 + 0.1 * Math.sin(time * 1.7);
      haze.material.opacity = 0.5 + 0.08 * Math.sin(time * 0.9);
      face.rotation.y = Math.sin(time * 0.3) * 0.12;
      back.rotation.y = Math.PI / 2 + Math.sin(time * 0.3) * 0.12;
      stars.rotation.y += dt * 0.2;
      if (open) sun.material.opacity = 0.32 + 0.1 * Math.sin(time * 1.3);
      boltT -= dt;
      if (boltT <= 0) { remake(); boltT = 0.06 + rnd() * 0.18; bolts.visible = rnd() > 0.25; }
      bolts.material.opacity = 0.6 + rnd() * 0.4;
      for (const m of tendrils) {
        const u = m.userData;
        m.rotation.z = Math.sin(time * 0.8 + u.phase) * 0.12 * u.side;
        m.rotation.x = Math.sin(time * 0.6 + u.phase * 2) * 0.1;
        m.scale.setScalar(0.92 + Math.sin(time * 0.7 + u.phase) * 0.08);
      }
      const p = ashGeo.attributes.position.array;
      for (let i = 0; i < ASH; i++) {
        p[i * 3 + 1] += av[i] * dt;
        p[i * 3] += Math.sin(time + i) * dt * 0.1;
        if (p[i * 3 + 1] > 5.5) p[i * 3 + 1] = 0.1;
      }
      ashGeo.attributes.position.needsUpdate = true;
    },
  };
}
