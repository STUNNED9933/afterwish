// Skill effects (1.14, docs/design/kits-2.md): real effects instead of flat rectangles and rings.
//
//   Sprites   soft particles from one painted atlas (glow, spark, smoke, flame, snow, feather, petal, shard ...),
//             billboards or streaks stretched along their motion; two instanced draws (glowing and smoky) for all
//   arc       a slash that sweeps across, bright at the edge and fading behind (any colour, any width)
//   ring      a shockwave: a noisy ring that runs out and fades
//   decal     something on the ground (a rune circle, scorch, frost, an ink pool) that comes and goes
//   Ribbon    a trail that follows a moving point (the dragon's body, a kunai's wake, a dash)
//   dragon    a dragon of light that flies to its target, body and all; dragonlet: a small one
//   wings     a phoenix's wings of fire on a hero
//   fireLine  a line of fire on the ground; cyclone; dome; meteor; iceSpikes; inkPool ...
// Nothing here touches the simulation: it only draws what the events say happened. Everything is pooled or
// disposed when it ends, and the busiest pieces (particles) are one draw call each.
import * as THREE from 'three';
import { heightTex, T_HALF, T_SIZE } from './terrain.js';
import { loadProp } from './props.js'; // (1.74.5) the ice spire, for iceSpikes

let SPIRE; // (1.74.5) fetched a moment after the game opens, so the first frost skill already has it
const getSpire = () => { if (SPIRE === undefined) { SPIRE = null; loadProp('icespire').then((P) => { SPIRE = P || false; }); } return SPIRE; };
if (typeof window !== 'undefined' && typeof document !== 'undefined') setTimeout(getSpire, 2500);
// (2.21.0) The ice a skill makes: the spire's own painted ice, lit from inside and a little clear, pale blue where the
// woods' ice is near navy (Ko Ko, 23 December 2026: "i didn't like ... the ice effect"). One material, shared by every
// frost skill (the bursts here, the Glacier and Mirror Ice walls, Deep Freeze's crown); the woods keep their own.
let ICE_MAT = null;
export function skillIce(P) {
  if (!ICE_MAT && P && P.material) {
    ICE_MAT = P.material.clone();
    if (ICE_MAT.color) ICE_MAT.color.set(0xe6f6ff);
    if (ICE_MAT.emissive) { ICE_MAT.emissive.set(0x86d6ff); ICE_MAT.emissiveIntensity = 0.8; if (ICE_MAT.map) ICE_MAT.emissiveMap = ICE_MAT.map; }
    ICE_MAT.transparent = true; ICE_MAT.opacity = 0.9;
    ICE_MAT.userData.shared = true;
  }
  return ICE_MAT || (P && P.material);
}

const rnd = (a = 1) => (Math.random() * 2 - 1) * a;
const lerp = (a, b, k) => a + (b - a) * k;
const easeOut = (k) => 1 - (1 - k) * (1 - k);

// ------------------------------------------------------------------------------------------------ atlas
export const F = { GLOW: 0, SPARK: 1, SMOKE: 2, FLAME: 3, SNOW: 4, FEATHER: 5, PETAL: 6, SHARD: 7, STAR: 8, RING: 9, EMBER: 10, LEAF: 11, BLADE: 12, RUNE: 13, WISP: 14, DOT: 15 };
/** (1.74.31) Each kit's own wake, when the stroke is known to be theirs (the renderer says whose event it is drawing). */
export const SPEC_WAKE = {
  berserker: 'rend', bulwark: 'sun', samurai: 'steel', sharpshooter: 'flame', windrunner: 'gale', grovekeeper: 'leaf',
  assassin: 'ink', shadowdancer: 'star', corsair: 'powder', pyromancer: 'flame', frostbinder: 'frost', whalesinger: 'frost', soulstitcher: 'rend', dawnwing: 'sun', leymage: 'rune',
  warrior: 'steel', archer: 'gale', rogue: 'ink', mage: 'rune', mender: 'sun',
};
/** (1.74.31) The wake a stroke of this colour leaves (VFX.wake): by its hue, or steel for white and grey. */
export function wakeStyle(color) {
  const c = new THREE.Color(color), hsl = { h: 0, s: 0, l: 0 };
  c.getHSL(hsl);
  if (hsl.s < 0.18) return 'steel';
  const h = hsl.h;
  if (h < 0.02 || h >= 0.93) return 'rend';
  if (h < 0.115) return 'flame';
  if (h < 0.19) return 'sun';
  if (h < 0.42) return 'leaf';
  if (h < 0.5) return 'gale';
  if (h < 0.575) return 'frost';
  if (h < 0.7) return 'steel';
  return 'ink';
}
function makeAtlas() {
  const S = 128, N = 4;
  const c = document.createElement('canvas');
  c.width = c.height = S * N;
  const g = c.getContext('2d');
  const cell = (i, draw) => {
    g.save();
    g.translate((i % N) * S, Math.floor(i / N) * S);
    g.beginPath();
    g.rect(0, 0, S, S);
    g.clip();
    draw(g, S);
    g.restore();
  };
  const radial = (g, x, y, r, stops) => {
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    for (const [k, col] of stops) gr.addColorStop(k, col);
    g.fillStyle = gr;
    g.fillRect(0, 0, S, S);
  };
  const blob = (g, x, y, r, a) => {
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, `rgba(255,255,255,${a})`);
    gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr;
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fill();
  };
  cell(F.GLOW, (g) => radial(g, 64, 64, 64, [[0, 'rgba(255,255,255,1)'], [0.25, 'rgba(255,255,255,0.55)'], [1, 'rgba(255,255,255,0)']]));
  cell(F.SPARK, (g) => { radial(g, 64, 64, 60, [[0, 'rgba(255,255,255,1)'], [0.12, 'rgba(255,255,255,0.9)'], [0.4, 'rgba(255,255,255,0.15)'], [1, 'rgba(255,255,255,0)']]); });
  cell(F.SMOKE, (g) => { for (let i = 0; i < 26; i++) blob(g, 64 + rnd(26), 64 + rnd(26), 18 + Math.random() * 26, 0.16); });
  cell(F.FLAME, (g) => {
    for (let i = 0; i < 22; i++) {
      const t = i / 21;
      blob(g, 64 + rnd(10) * (1 - t), 104 - t * 80, 34 * (1 - t * 0.75), 0.22);
    }
    blob(g, 64, 92, 20, 0.6);
  });
  cell(F.SNOW, (g) => {
    g.strokeStyle = 'rgba(255,255,255,0.95)';
    g.lineWidth = 6;
    g.lineCap = 'round';
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2;
      g.beginPath(); g.moveTo(64, 64); g.lineTo(64 + Math.cos(a) * 50, 64 + Math.sin(a) * 50); g.stroke();
      const bx = 64 + Math.cos(a) * 30, by = 64 + Math.sin(a) * 30;
      for (const s of [-0.7, 0.7]) { g.beginPath(); g.moveTo(bx, by); g.lineTo(bx + Math.cos(a + s) * 14, by + Math.sin(a + s) * 14); g.stroke(); }
    }
    blob(g, 64, 64, 20, 0.7);
  });
  cell(F.FEATHER, (g) => {
    g.translate(64, 64); g.rotate(-0.6);
    const gr = g.createLinearGradient(0, -56, 0, 56);
    gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.3, 'rgba(255,255,255,0.95)'); gr.addColorStop(1, 'rgba(255,255,255,0.5)');
    g.fillStyle = gr;
    g.beginPath(); g.moveTo(0, -58); g.quadraticCurveTo(26, -10, 6, 56); g.lineTo(-6, 56); g.quadraticCurveTo(-26, -10, 0, -58); g.fill();
    g.strokeStyle = 'rgba(255,255,255,1)'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, -50); g.lineTo(0, 58); g.stroke();
  });
  cell(F.PETAL, (g) => {
    g.translate(64, 64); g.rotate(0.5);
    const gr = g.createRadialGradient(0, 8, 2, 0, 0, 44);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0.15)');
    g.fillStyle = gr;
    g.beginPath(); g.moveTo(0, -40); g.bezierCurveTo(34, -24, 26, 30, 0, 42); g.bezierCurveTo(-26, 30, -34, -24, 0, -40); g.fill();
  });
  cell(F.SHARD, (g) => {
    g.translate(64, 64);
    const gr = g.createLinearGradient(-30, -50, 30, 50);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.5, 'rgba(255,255,255,0.45)'); gr.addColorStop(1, 'rgba(255,255,255,0.85)');
    g.fillStyle = gr;
    g.beginPath(); g.moveTo(0, -58); g.lineTo(20, -6); g.lineTo(8, 56); g.lineTo(-16, 10); g.closePath(); g.fill();
    g.strokeStyle = 'rgba(255,255,255,1)'; g.lineWidth = 3; g.stroke();
  });
  cell(F.STAR, (g) => {
    radial(g, 64, 64, 40, [[0, 'rgba(255,255,255,1)'], [1, 'rgba(255,255,255,0)']]);
    g.fillStyle = 'rgba(255,255,255,0.95)';
    g.beginPath(); g.moveTo(64, 4); g.quadraticCurveTo(68, 60, 124, 64); g.quadraticCurveTo(68, 68, 64, 124); g.quadraticCurveTo(60, 68, 4, 64); g.quadraticCurveTo(60, 60, 64, 4); g.fill();
  });
  cell(F.RING, (g) => radial(g, 64, 64, 62, [[0, 'rgba(255,255,255,0)'], [0.62, 'rgba(255,255,255,0)'], [0.82, 'rgba(255,255,255,0.9)'], [0.92, 'rgba(255,255,255,0.3)'], [1, 'rgba(255,255,255,0)']]));
  cell(F.EMBER, (g) => { radial(g, 64, 64, 30, [[0, 'rgba(255,255,255,1)'], [0.35, 'rgba(255,255,255,0.6)'], [1, 'rgba(255,255,255,0)']]); });
  cell(F.LEAF, (g) => {
    g.translate(64, 64); g.rotate(-0.4);
    g.fillStyle = 'rgba(255,255,255,0.9)';
    g.beginPath(); g.moveTo(0, -50); g.quadraticCurveTo(34, 0, 0, 50); g.quadraticCurveTo(-34, 0, 0, -50); g.fill();
    g.strokeStyle = 'rgba(255,255,255,1)'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(0, -46); g.lineTo(0, 50); g.stroke();
  });
  cell(F.BLADE, (g) => {
    g.translate(64, 64);
    const gr = g.createLinearGradient(0, -60, 0, 60);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0.5)');
    g.fillStyle = gr;
    g.beginPath(); g.moveTo(0, -60); g.lineTo(12, 10); g.lineTo(0, 30); g.lineTo(-12, 10); g.closePath(); g.fill();
    g.fillRect(-3, 30, 6, 22); g.beginPath(); g.arc(0, 56, 6, 0, Math.PI * 2); g.lineWidth = 3; g.strokeStyle = 'white'; g.stroke();
  });
  cell(F.RUNE, (g) => {
    g.strokeStyle = 'rgba(255,255,255,0.95)'; g.lineWidth = 4;
    g.beginPath(); g.arc(64, 64, 56, 0, Math.PI * 2); g.stroke();
    g.lineWidth = 2; g.beginPath(); g.arc(64, 64, 44, 0, Math.PI * 2); g.stroke();
    for (let k = 0; k < 12; k++) {
      const a = (k / 12) * Math.PI * 2;
      g.save(); g.translate(64 + Math.cos(a) * 50, 64 + Math.sin(a) * 50); g.rotate(a);
      g.beginPath(); g.moveTo(-4, -4); g.lineTo(4, 0); g.lineTo(-4, 4); g.moveTo(0, -5); g.lineTo(0, 5); g.stroke(); g.restore();
    }
    g.beginPath();
    for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI * 2; g.lineTo(64 + Math.cos(a) * 40, 64 + Math.sin(a) * 40); }
    g.closePath(); g.stroke();
  });
  // (2.37.0) a streak of air, thin at both ends with a slow bend in it, lying along the way it flies. It was a wave lying ACROSS it: stretched, every
  // wisp of wind, shadow and ley light was a little white N (seen in stills of the Windrunner's Q, which had hundreds)
  cell(F.WISP, (g) => { for (let i = 0; i <= 40; i++) { const t = i / 40, w = Math.pow(Math.sin(Math.PI * t), 0.8); blob(g, 64 + Math.sin(t * 4.2 - 0.6) * 9, 8 + t * 112, 3 + 9 * w, 0.1 + 0.3 * w); } });
  cell(F.DOT, (g) => radial(g, 64, 64, 22, [[0, 'rgba(255,255,255,1)'], [1, 'rgba(255,255,255,0)']]));
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.generateMipmaps = true;
  return tex;
}

// ------------------------------------------------------------------------------------------------ particles
/** GLSL: the land's height at (x, z), the same field the ground is drawn from. */
export const UP = `uniform sampler2D awHeight;
float awUp(vec2 p) { return texture2D(awHeight, (p + ${T_HALF.toFixed(1)}) / ${T_SIZE.toFixed(1)}).r; }`;
const SPRITE_VS = `
attribute vec3 iPos; attribute vec3 iVel; attribute vec4 iCol; attribute vec4 iMisc;
varying vec2 vUv; varying vec4 vCol; varying vec2 vQ;
${UP}
void main() {
  vec3 at = iPos; at.y += awUp(at.xz);
  vec4 mv = modelViewMatrix * vec4(at, 1.0);
  vec2 c = position.xy; vQ = c;
  float size = iMisc.x, stretch = iMisc.y, frame = iMisc.z, rot = iMisc.w;
  vec2 off;
  if (stretch > 0.0) {
    vec4 mv2 = modelViewMatrix * vec4(at + iVel * 0.06, 1.0);
    vec2 d = mv2.xy - mv.xy;
    float L = length(d);
    d = L > 1e-5 ? d / L : vec2(0.0, 1.0);
    vec2 n = vec2(d.y, -d.x); // (1.74.22) was (-d.y, d.x): that mirrored the quad, its back faced the camera and it was culled, so every streak (stretch > 0) was invisible
    off = n * c.x * size + d * c.y * size * (1.0 + stretch);
  } else {
    float cs = cos(rot), sn = sin(rot);
    off = vec2(c.x * cs - c.y * sn, c.x * sn + c.y * cs) * size;
  }
  mv.xy += off;
  gl_Position = projectionMatrix * mv;
  vec2 cell = vec2(mod(frame, 4.0), floor(frame / 4.0));
  vUv = (cell + vec2(c.x + 0.5, 0.5 - c.y)) / 4.0;
  vUv.y = 1.0 - vUv.y;
  vCol = iCol;
}`;
const KEEP = `
float awKeep(vec3 c) { // how much of the ground a light takes away: little for flame, gold and white, which sand and grass do not spoil; more for violet, teal, blue and crimson
  float m = max(c.r, max(c.g, c.b)); if (m < 1e-4) return 0.0;
  float warm = max(smoothstep(0.05, 0.30, c.g / m), smoothstep(0.030, 0.004, c.b / m)) * smoothstep(0.55, 0.92, c.r / m); // (flame has no blue in it; crimson has)
  return clamp(m * mix(0.62, 0.10, warm), 0.0, 0.76);
}`;
const SPRITE_FS = `
uniform sampler2D map; uniform float add;
varying vec2 vUv; varying vec4 vCol; varying vec2 vQ;
${KEEP}
void main() {
  vec4 t = texture2D(map, vUv);
  vec2 e = 0.5 - abs(vQ); float a = t.a * vCol.a * smoothstep(0.0, 0.07, min(e.x, e.y)); // (2.46.0) nothing reaches the sprite's own edge: a large glow showed as a faint square
  if (a < 0.003) discard;
  if (add > 0.5) { vec3 c = vCol.rgb * t.rgb * a; gl_FragColor = vec4(c, awKeep(c)); } // (2.46.0) HOLD, below
  else gl_FragColor = vec4(vCol.rgb * t.rgb, a);
}`;

class Sprites {
  constructor(scene, atlas, max, additive) {
    this.max = max;
    const base = new THREE.PlaneGeometry(1, 1);
    const g = new THREE.InstancedBufferGeometry();
    g.index = base.index;
    g.setAttribute('position', base.getAttribute('position'));
    this.aPos = new THREE.InstancedBufferAttribute(new Float32Array(max * 3), 3).setUsage(THREE.DynamicDrawUsage);
    this.aVel = new THREE.InstancedBufferAttribute(new Float32Array(max * 3), 3).setUsage(THREE.DynamicDrawUsage);
    this.aCol = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4).setUsage(THREE.DynamicDrawUsage);
    this.aMisc = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4).setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('iPos', this.aPos);
    g.setAttribute('iVel', this.aVel);
    g.setAttribute('iCol', this.aCol);
    g.setAttribute('iMisc', this.aMisc);
    g.instanceCount = 0;
    this.geo = g;
    const mat = new THREE.ShaderMaterial({
      uniforms: { map: { value: atlas }, add: { value: additive ? 1 : 0 }, awHeight: { value: heightTex } },
      vertexShader: SPRITE_VS,
      fragmentShader: SPRITE_FS,
      transparent: true,
      depthWrite: false,
      ...(additive ? HOLD : { blending: THREE.NormalBlending }),
    });
    this.mesh = new THREE.Mesh(g, mat);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = additive ? 8 : 6;
    scene.add(this.mesh);
    this.ps = [];
  }
  add(p) {
    if (this.ps.length >= this.max) this.ps.shift();
    this.ps.push(p);
  }
  update(dt) {
    const ps = this.ps;
    let n = 0;
    const P = this.aPos.array, V = this.aVel.array, C = this.aCol.array, M = this.aMisc.array;
    for (let i = 0; i < ps.length; i++) {
      const p = ps[i];
      // (2.45.0) a glow made anew every frame (a shot in flight) lives a twentieth of a second: under 30 frames a second it was over before it was drawn
      if (p.seen || p.life > dt * 2.2) p.t += SOFT.brief && !p.boss && p.t > 0.22 ? dt * (1 + SOFT.brief * 0.9) : dt;
      p.seen = true;
      if (p.t >= p.life) continue;
      const k = p.t / p.life;
      const dr = Math.max(0, 1 - p.drag * dt);
      p.vx *= dr; p.vy *= dr; p.vz *= dr;
      p.vy -= p.grav * dt;
      if (p.swirl) {
        // round a centre (cyclones, gathering light)
        const dx = p.x - p.cx, dz = p.z - p.cz;
        p.vx += -dz * p.swirl * dt - dx * p.pull * dt;
        p.vz += dx * p.swirl * dt - dz * p.pull * dt;
      }
      p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
      p.rot += p.vr * dt;
      const fade = p.fadeIn > 0 && k < p.fadeIn ? k / p.fadeIn : 1;
      const a = p.a * fade * (1 - Math.pow(k, p.fadePow)) * (p.boss ? 1 : SOFT.u.value);
      P[n * 3] = p.x; P[n * 3 + 1] = p.y; P[n * 3 + 2] = p.z;
      V[n * 3] = p.vx; V[n * 3 + 1] = p.vy; V[n * 3 + 2] = p.vz;
      const r = p.r2 != null ? lerp(p.r, p.r2, k) : p.r, gg = p.r2 != null ? lerp(p.g, p.g2, k) : p.g, b = p.r2 != null ? lerp(p.b, p.b2, k) : p.b;
      C[n * 4] = r; C[n * 4 + 1] = gg; C[n * 4 + 2] = b; C[n * 4 + 3] = a;
      M[n * 4] = lerp(p.s0, p.s1, k); M[n * 4 + 1] = p.stretch; M[n * 4 + 2] = p.frame; M[n * 4 + 3] = p.rot;
      ps[n] = p;
      n++;
    }
    ps.length = n;
    this.geo.instanceCount = n;
    if (n) {
      this.aPos.needsUpdate = this.aVel.needsUpdate = this.aCol.needsUpdate = this.aMisc.needsUpdate = true;
      for (const at of [this.aPos, this.aVel, this.aCol, this.aMisc]) at.addUpdateRange(0, n * at.itemSize);
    }
  }
}

// ------------------------------------------------------------------------------------------------ your own effects, fainter
/**
 * (2.39.0) Ko Ko, 24 Dec: "in maple there is a skill effect opacity setting that players can adjust for boss fights. However i found it annoying to have
 * to always set it up manually before a boss fight and often forget the first time." So it sets itself: while a boss near you is showing a blow, every
 * effect that is not the boss's own is drawn fainter, and comes back after (renderer.js bossHush, the setting `bossFade`). SOFT is how strongly yours are
 * drawn now; what is made while `SOFT.boss` is set (render/bossfx.js) is never touched.
 */
export const SOFT = { u: { value: 1 }, full: { value: 1 }, boss: false, brief: 0 }; // brief (2.121.0): 0 to 1, how thick the crowd round you is: what has had its moment goes sooner (renderer.js)
/** (2.121.0) The effects with a shader of their own (painted pictures, fire, ice) never heard of SOFT. Their colours come weighed by their alpha, so the whole of them is drawn fainter by one number. */
function softly(o) {
  const m = o.isMesh && o.material; if (!m || !m.isShaderMaterial || m.uniforms.uSoft || m.userData.soft || m.blending !== THREE.CustomBlending || m.blendSrc !== THREE.OneFactor) return; m.userData.soft = true;
  const fs = m.fragmentShader, i = fs.lastIndexOf('}'); m.uniforms.uSoft = SOFT.boss ? SOFT.full : SOFT.u; m.fragmentShader = `uniform float uSoft;\n${fs.slice(0, i)} gl_FragColor *= uSoft; ${fs.slice(i)}`; m.needsUpdate = true;
}
/**
 * (2.46.0) Light that keeps its colour. Every glow was plainly added to what lay behind it: violet on sand came out peach, teal came out cream, and on a
 * bright map every class was the same pale gold. A glow now also takes away some of the ground under it, as much as it is bright, so its own colour is what
 * is seen; over dark ground it is what it was.
 */
const HOLD = { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor };
function softMat(o) {
  const fs = o.fragmentShader, i = fs.lastIndexOf('}'), adds = o.blending === THREE.AdditiveBlending;
  return new THREE.ShaderMaterial({ ...o, ...(adds ? HOLD : {}), uniforms: { ...o.uniforms, awHeight: { value: heightTex }, uSoft: SOFT.boss ? SOFT.full : SOFT.u }, fragmentShader: `uniform float uSoft;${adds ? KEEP : ''}\n${fs.slice(0, i)} if (gl_FragColor.a > 0.999) gl_FragColor.rgb *= uSoft; else gl_FragColor.a *= uSoft;${adds ? ' gl_FragColor.rgb *= gl_FragColor.a; gl_FragColor.a = awKeep(gl_FragColor.rgb);' : ''} }` });
}
/** A mark that can darken the ground as well as light it (its colours come already weighed by its alpha), laid on the land. */
const premult = (uniforms, fragmentShader) => softMat({ uniforms, vertexShader: LAND_VS, fragmentShader, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, polygonOffset: true, polygonOffsetFactor: -2 });
/** (2.49.0) A pillar of light on an open cylinder: soft at its sides from wherever it is seen, and thinning upward (it had two hard edges, like a plank of glass). */
export function softBeam(mat) {
  mat.onBeforeCompile = (sh) => {
    sh.vertexShader = 'varying vec3 vBn; varying float vBy;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vBn = normalize(normalMatrix * normal); vBy = uv.y;');
    sh.fragmentShader = 'varying vec3 vBn; varying float vBy;\n' + sh.fragmentShader.replace('#include <opaque_fragment>', 'diffuseColor.a *= pow(abs(normalize(vBn).z), 1.8) * smoothstep(0.0, 0.04, vBy) * (1.0 - smoothstep(0.25, 1.0, vBy)) * 1.5;\n#include <opaque_fragment>');
  };
  mat.customProgramCacheKey = () => 'softbeam';
  mat.side = THREE.DoubleSide;
  return mat;
}
/** The Windrunner's turning wind, for a thing that lasts (sigfx.js): a disc of radius 1; its uT turns it. */
export const windMat = (c1 = 0xf2fffb, c2 = 0x4fd0b4) => premult({ uT: { value: 0 }, uA: { value: 0.9 }, uN: { value: 1 }, uCol: { value: new THREE.Color(c1) }, uCol2: { value: new THREE.Color(c2) } }, WIND_FS);
export const wellMat = (c1 = 0xeadcff, c2 = 0x7a4ae0) => premult({ uT: { value: 0 }, uA: { value: 1 }, uCol: { value: new THREE.Color(c1) }, uCol2: { value: new THREE.Color(c2) } }, WELL_FS);
// ------------------------------------------------------------------------------------------------ shaders
const ARC_VS = `${UP}
varying vec2 vUv; void main() { vUv = uv; vec4 w = modelMatrix * vec4(position, 1.0); w.y += awUp(modelMatrix[3].xz); gl_Position = projectionMatrix * viewMatrix * w; }`; // (one piece, on the land under its middle)
// (2.45.0) what lies on the ground lies on the land: each point is lifted by the land under it. A scorch mark, a shockwave or a disc of light was one
// flat square, so on any slope half of it was under the hill and it looked sliced with a ruler.
const LAND = (up) => `${UP}
varying vec2 vUv;
void main() { vUv = uv; vec4 w = modelMatrix * vec4(position, 1.0); float a = awUp(w.xz); w.y += ${up ? 'max(a, awUp(modelMatrix[3].xz))' : 'a'}; gl_Position = projectionMatrix * viewMatrix * w; }`;
export const LAND_VS = LAND(false);
const OVER_VS = LAND(true); // OVER: a cut at chest height, lifted over a rise and never dropped into a dip
const NOISE = `
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y); }`;
const ARC_FS = `
uniform float uT; uniform float uFade; uniform vec3 uCol; uniform vec3 uCol2; uniform float uSeed; uniform float uTail;
varying vec2 vUv;
${NOISE}
void main() {
  float head = uT * (1.0 + uTail);
  float d = head - vUv.x;
  float lead = smoothstep(-0.02, 0.04, d);
  float tail = 1.0 - smoothstep(0.0, uTail, d);
  float edge = pow(clamp(vUv.y, 0.0, 1.0), 2.2);
  float n = noise(vec2(vUv.x * 9.0 + uSeed, vUv.y * 4.0 - uT * 3.0));
  float a = lead * tail * (0.12 + edge * 1.15) * (0.6 + 0.6 * n) * (1.0 - uFade);
  a *= smoothstep(0.0, 0.08, vUv.x) * (1.0 - smoothstep(0.92, 1.0, vUv.x));
  vec3 c = mix(uCol2, uCol, edge) + vec3(1.0) * pow(edge, 8.0) * lead * tail * 0.8;
  gl_FragColor = vec4(c * a, 1.0);
}`;
// (1.31.1) a sword stroke: a long sliver, sharp at both ends, a white-hot core in a coloured glow; it wipes along
// its length (uT 0..1), then thins and fades (uFade)
const SLASH_FS = `
uniform float uT; uniform float uFade; uniform vec3 uCol; uniform vec3 uCol2; uniform float uSeed;
varying vec2 vUv;
${NOISE}
void main() {
  float u = vUv.x, v = abs(vUv.y * 2.0 - 1.0);
  float shown = smoothstep(uT * 1.15 - 0.15, uT * 1.15 - 0.02, u);
  float taper = pow(sin(3.14159 * u), 0.55);
  float thin = mix(1.0, 0.25, uFade);
  float w = taper * thin;
  float core = 1.0 - smoothstep(0.0, 0.22 * w, v);
  float glow = (1.0 - smoothstep(0.0, w, v)) * 0.55;
  float n = noise(vec2(u * 14.0 + uSeed, uT * 5.0));
  float a = (1.0 - shown) * (core + glow * (0.7 + 0.5 * n)) * (1.0 - uFade);
  vec3 c = mix(uCol2, uCol, core);
  gl_FragColor = vec4(c * a, 1.0);
}`;
// (2.21.0) Ko Ko, 23 December 2026, of a frame from the trailer: "these are some of the effects i am not a big fan off".
// The ring was a wide, evenly lit band cut off hard at its outer edge, with a faint fill inside: a flat translucent hoop
// lying on the ground. It is a shockwave now: one thin bright front, light trailing off behind it toward the centre, a
// soft outer edge, nothing inside; and it fades faster as it spreads. (uThick is how far the light trails, as before.)
const RING_FS = `
uniform float uT; uniform vec3 uCol; uniform float uSeed; uniform float uThick;
varying vec2 vUv;
${NOISE}
void main() {
  vec2 p = vUv * 2.0 - 1.0;
  float r = length(p);
  float ang = atan(p.y, p.x + 1e-4);
  float edge = 0.93;
  float d = edge - r; // behind the front: > 0
  float w = clamp(uThick * 0.3, 0.012, 0.035);
  float front = 1.0 - smoothstep(0.0, w, abs(d));
  float n = noise(vec2(ang * 7.0 + uSeed, r * 5.0 - uT * 4.0));
  float trail = d > 0.0 ? exp(-d / max(0.03, uThick * 1.25)) * (0.35 + 0.65 * n) : 0.0;
  float outer = 1.0 - smoothstep(edge, 0.995, r);
  float fade = (1.0 - uT) * (1.0 - uT * 0.55);
  float a = (front * 0.7 + trail * 0.36) * outer * fade;
  gl_FragColor = vec4(uCol * a, 1.0);
}`;
// (2.21.0) a fan of light on the ground (a cone skill, a cleave landing): where a flat pale wedge with a hard white edge
// was drawn (Ko Ko, 23 December 2026, of one: "not a big fan"). A bright front along its arc, light thinning back toward
// the caster, both straight sides soft, mottled so it is never one even colour.
const FAN_FS = `
uniform float uT; uniform vec3 uCol; uniform float uSeed; uniform float uA; uniform float uHalf; uniform float uInner;
varying vec2 vUv;
${NOISE}
void main() {
  vec2 p = vUv * 2.0 - 1.0;
  float r = length(p);
  float ang = atan(p.y, p.x);
  float side = 1.0 - smoothstep(max(0.02, uHalf - 0.16), uHalf, abs(ang));
  float n = noise(vec2(ang * 6.0 + uSeed, r * 5.0 - uT * 5.0));
  float edge = 0.93, d = edge - r;
  float front = 1.0 - smoothstep(0.0, 0.035, abs(d));
  float body = d > 0.0 ? smoothstep(uInner, uInner + 0.3, r) * (0.06 + 0.5 * exp(-d / 0.3)) * (0.45 + 0.55 * n) : 0.0;
  float outer = 1.0 - smoothstep(edge, 0.995, r);
  float a = (front * 0.75 + body) * side * outer * uA * (1.0 - uT) * (1.0 - uT * 0.4);
  gl_FragColor = vec4(uCol * a, 1.0);
}`;
// (1.69) a disc of light on the ground: a soft, mottled body with a brighter rim, where a flat-coloured disc was drawn
const DISC_FS = `
uniform float uT; uniform vec3 uCol; uniform float uSeed; uniform float uA;
varying vec2 vUv;
${NOISE}
void main() {
  vec2 p = vUv * 2.0 - 1.0;
  float r = length(p);
  float ang = atan(p.y, p.x + 1e-4);
  float n = noise(vec2(ang * 4.0 + uSeed, r * 4.0 - uT * 2.0));
  float n2 = noise(p * 3.2 + uSeed);
  // (2.21.0) no bright rim and no hard edge: light pooled on the ground, densest in the middle, gone by the edge
  float body = smoothstep(1.0, 0.15, r) * (0.45 + 0.55 * n2);
  float rim = (1.0 - smoothstep(0.0, 0.22, abs(r - 0.72))) * (0.4 + 0.6 * n) * 0.25;
  float a = (body + rim) * smoothstep(1.0, 0.86, r) * uA * (1.0 - uT);
  gl_FragColor = vec4(uCol * a, 1.0);
}`;
const DECAL_FS = `
uniform sampler2D map; uniform float uA; uniform vec3 uCol; uniform float uT; uniform float uSwirl; uniform float uGrey;
varying vec2 vUv;
void main() {
  vec2 p = vUv - 0.5;
  float r = length(p);
  float a = atan(p.y, p.x + 1e-4) + uSwirl * uT * (1.0 - r);
  vec2 q = vec2(cos(a), sin(a)) * r + 0.5;
  vec4 t = texture2D(map, q);
  float g = max(t.r, max(t.g, t.b)); vec3 own = mix(uCol * g, vec3(g), smoothstep(0.75, 1.0, min(t.r, t.g) * 1.1)); // (its brightest heart stays white)
  gl_FragColor = vec4(mix(uCol * t.rgb, own, uGrey), t.a * uA);
}`;
const SEAM_FS = `
uniform float uL, uW, uGo, uA, uHeat, uSeed, uBody, uFine; uniform vec3 uCol, uCol2, uDark; varying vec2 vUv;
${NOISE}
float line(float u, float s) { return (noise(vec2(u * 0.8, s)) - 0.5) * 0.9 + (noise(vec2(u * 2.9, s + 7.0)) - 0.5) * 0.34; }
void main() {
  if (vUv.x > uGo) discard;
  float u = vUv.x * uL, v = (vUv.y - 0.5) * 2.0, tip = uGo < 0.999 ? (uGo - vUv.x) * uL : 9.0, cap = smoothstep(0.0, 0.7, u) * smoothstep(0.0, 1.1, uL - u) * smoothstep(0.0, 1.6, tip); // (tip: metres behind its running end, which comes to a point)
  float rag = (0.45 + 0.5 * noise(vec2(u * 1.5, uSeed))) * cap + 0.28 * (noise(vec2(u * 4.5, v * 3.0 + uSeed)) - 0.5);
  float body = 1.0 - smoothstep(rag * 0.78, rag + 0.02, abs(v) + 0.16 * (noise(vec2(u * 13.0, v * 7.0 + uSeed)) - 0.5));
  float a = abs(v - line(u, uSeed)) * uW * 0.5, b = abs(v - line(u * 1.25, uSeed + 3.7)) * uW * 0.5, on = step(0.52, noise(vec2(u * 0.55, uSeed + 11.0)));
  float hot = (exp(-a * uFine) + 0.55 * on * exp(-b * uFine * 1.5)) * cap, glow = (exp(-a * 5.0) * 0.35) * body;
  float front = exp(-tip * 1.3) * (1.0 - smoothstep(0.0, 0.10 + tip * 0.35, abs(v)));
  vec3 c = uDark * body * uBody + (uCol * smoothstep(0.35, 1.0, hot) * 1.3 + uCol2 * (hot * 1.1 + glow) + uCol * front * 1.2) * uHeat;
  gl_FragColor = vec4(c * uA, clamp(body * uBody + (hot * 0.6 + front * 0.5) * uHeat, 0.0, 1.0) * uA);
}`;
// a patch of ground that burns, bleeds or grows for a while: veins running through it, a ragged edge
const PATCH_FS = `
uniform float uR, uA, uT, uSeed; uniform vec3 uCol, uCol2; varying vec2 vUv;
${NOISE}
float ridge(vec2 q) { float n = noise(q) * 0.62 + noise(q * 2.3 + 5.0) * 0.38; return 1.0 - abs(2.0 * n - 1.0); }
void main() {
  vec2 p = (vUv - 0.5) * 2.0; float r = length(p); vec2 d = p / max(r, 1e-3);
  float R = 0.80 + 0.17 * noise(d * 2.6 + uSeed) - 0.07 * noise(d * 8.0 + uSeed), body = 1.0 - smoothstep(R - 0.05, R, r); if (body <= 0.0) discard;
  vec2 q = p * uR * 0.75 + uSeed; float w = noise(q * 0.8 + uT * 0.18) * 0.9;
  float v = pow(ridge(q + vec2(w, -w) + vec2(0.0, uT * 0.10)), 7.0), fine = pow(ridge(q * 2.1 - w), 9.0) * 0.5;
  float rim = smoothstep(R - 0.20, R - 0.03, r) * body, beat = 0.85 + 0.15 * sin(uT * 3.0 + noise(q) * 6.0);
  vec3 c = uCol2 * 0.10 * body + (uCol * smoothstep(0.55, 1.0, v) * 1.1 + uCol2 * (v * 0.75 + fine * 0.7 + rim * 0.26 + 0.04)) * body * beat;
  gl_FragColor = vec4(c * uA, body * uA * (0.46 + 0.3 * v));
}`;
// a turn of air on the ground: brush strokes of it sweeping round, thin at the rim
const WIND_FS = `
uniform float uT, uA, uN; uniform vec3 uCol, uCol2; varying vec2 vUv;
${NOISE}
void main() {
  vec2 p = (vUv - 0.5) * 2.0; float r = length(p); if (r > 1.0) discard;
  float a = atan(p.y, p.x) + 2.4 * r + uT; vec2 d = vec2(cos(a), sin(a));
  float n = noise(d * 1.7 * uN + r * 3.2 * uN) * 0.6 + noise(d * 3.9 * uN - r * 7.0 * uN) * 0.4, s = smoothstep(0.52, 0.80, n) * smoothstep(0.16, 0.5, r) * smoothstep(1.0, 0.80, r);
  float rim = exp(-abs(r - 0.95) * 34.0) * (0.35 + 0.65 * noise(d * 2.3 + 3.0));
  vec3 c = mix(uCol2, uCol, s) * (s * 0.85 + rim * 0.8);
  gl_FragColor = vec4(c * uA, (s * 0.55 + rim * 0.5) * uA);
}`;
// (2.46.0) a hole in the ground with the light running down into it (Undertow): a soft, uneven lip, dark inside
const WELL_FS = `
uniform float uT, uA; uniform vec3 uCol, uCol2; varying vec2 vUv;
${NOISE}
void main() {
  vec2 p = (vUv - 0.5) * 2.0; float r = length(p); if (r > 1.0) discard;
  float a0 = atan(p.y, p.x), a = a0 + 3.2 / (r + 0.35) - uT * 2.0; vec2 d = vec2(cos(a), sin(a)), e = vec2(cos(a0 + uT), sin(a0 + uT));
  float lip = 0.70 + 0.12 * (noise(e * 2.2) - 0.5), hole = smoothstep(lip + 0.10, lip - 0.12, r);
  float s = smoothstep(0.50, 0.82, noise(d * 2.6 + r * 2.0)) * smoothstep(0.05, 0.45, r) * smoothstep(1.0, 0.72, r);
  float glow = exp(-abs(r - lip) * 11.0) * (0.45 + 0.55 * noise(e * 3.1 + 7.0));
  vec3 c = mix(vec3(0.045, 0.012, 0.11), uCol2 * 0.35, r * r) * hole + mix(uCol2, uCol, s) * s * 0.9 + mix(uCol2, uCol, glow * 0.7) * glow;
  gl_FragColor = vec4(c * uA, max(hole * 0.92, max(s * 0.6, glow * 0.6)) * uA * smoothstep(1.0, 0.9, r));
}`;
const RIBBON_VS = `
attribute float aK; varying float vK; varying vec2 vUv;
${UP}
void main() { vK = aK; vUv = uv; vec4 w = modelMatrix * vec4(position, 1.0); w.y += awUp(w.xz); gl_Position = projectionMatrix * viewMatrix * w; }`;
const RIBBON_FS = `
uniform vec3 uCol; uniform vec3 uCol2; uniform float uA; uniform float uTime; uniform float uScales; uniform float uEnds;
varying float vK; varying vec2 vUv;
${NOISE}
void main() {
  float side = abs(vUv.y - 0.5) * 2.0;
  float core = 1.0 - smoothstep(0.0, 1.0, side);
  float a = core * pow(clamp(vK, 0.0, 1.0), 0.7) * uA;
  vec3 c = mix(uCol2, uCol, core * vK);
  if (uScales > 0.5) {
    // a dragon's scales: rows of bright crescents running down the body
    vec2 s = vec2(vUv.x * 60.0, vUv.y * 4.0);
    float sc = fract(s.x + (mod(floor(s.y), 2.0) * 0.5));
    float scale = smoothstep(0.55, 0.95, sc) * (0.6 + 0.4 * noise(s));
    c += vec3(1.0, 0.95, 0.7) * scale * 0.55 * core;
    a *= 0.75 + 0.25 * scale;
  } else {
    a *= 0.7 + 0.5 * noise(vec2(vUv.x * 14.0 - uTime * 6.0, vUv.y * 3.0));
  }
  if (uEnds > 0.5) { float w = 0.10 + 0.08 * noise(vec2(vUv.y * 6.0, uTime)); a *= smoothstep(0.0, w, vUv.x) * smoothstep(1.0, 1.0 - w, vUv.x); } // (2.46.0) a strip on the ground has no cut ends: a short Line of Fire was a rectangle
  gl_FragColor = vec4(c * a, 1.0);
}`;

function decalTexture(kind) {
  const S = 256;
  const c = document.createElement('canvas');
  c.width = c.height = S;
  const g = c.getContext('2d');
  g.translate(S / 2, S / 2);
  if (kind === 'rune') {
    g.strokeStyle = 'rgba(255,255,255,0.95)';
    for (const [r, w] of [[120, 5], [104, 2], [70, 3]]) { g.lineWidth = w; g.beginPath(); g.arc(0, 0, r, 0, Math.PI * 2); g.stroke(); }
    g.lineWidth = 2.5;
    for (let k = 0; k < 24; k++) {
      const a = (k / 24) * Math.PI * 2;
      g.save(); g.rotate(a); g.translate(0, -88);
      g.beginPath(); g.moveTo(-5, -8); g.lineTo(5, -2); g.lineTo(-5, 4); g.moveTo(0, -10); g.lineTo(0, 9); g.stroke(); g.restore();
    }
    g.beginPath();
    for (let k = 0; k <= 8; k++) { const a = (k * 3 / 8) * Math.PI * 2; g.lineTo(Math.cos(a) * 68, Math.sin(a) * 68); }
    g.stroke();
  } else if (kind === 'scorch' || kind === 'frost' || kind === 'crack') {
    const gr = g.createRadialGradient(0, 0, 10, 0, 0, 124);
    gr.addColorStop(0, kind === 'frost' ? 'rgba(255,255,255,0.85)' : 'rgba(255,255,255,0.7)');
    gr.addColorStop(0.6, 'rgba(255,255,255,0.35)');
    gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr;
    g.beginPath(); g.arc(0, 0, 124, 0, Math.PI * 2); g.fill();
    g.strokeStyle = 'rgba(255,255,255,0.95)';
    for (let k = 0; k < 11; k++) {
      let a = (k / 11) * Math.PI * 2 + rnd(0.2), r = 10;
      g.lineWidth = 4;
      g.beginPath(); g.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      while (r < 118) { r += 12 + Math.random() * 14; a += rnd(0.35); g.lineTo(Math.cos(a) * r, Math.sin(a) * r); g.lineWidth = Math.max(1, g.lineWidth - 0.4); }
      g.stroke();
    }
  } else if (kind === 'ink') {
    for (let i = 0; i < 60; i++) {
      const a = Math.random() * Math.PI * 2, r = Math.random() * 70;
      const gr = g.createRadialGradient(Math.cos(a) * r, Math.sin(a) * r, 0, Math.cos(a) * r, Math.sin(a) * r, 40);
      gr.addColorStop(0, 'rgba(255,255,255,0.5)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gr; g.fillRect(-S / 2, -S / 2, S, S);
    }
    g.strokeStyle = 'rgba(255,255,255,0.6)';
    for (let k = 0; k < 9; k++) {
      let a = (k / 9) * Math.PI * 2, r = 60;
      g.lineWidth = 9; g.lineCap = 'round';
      g.beginPath(); g.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      while (r < 122) { r += 10; a += 0.12 + rnd(0.08); g.lineTo(Math.cos(a) * r, Math.sin(a) * r); g.lineWidth *= 0.8; }
      g.stroke();
    }
  } else if (kind === 'sigil') {
    // a crescent eye: the Shadowmark
    g.strokeStyle = 'rgba(255,255,255,1)'; g.lineWidth = 7;
    g.beginPath(); g.ellipse(0, 0, 96, 50, 0, 0, Math.PI * 2); g.stroke();
    g.beginPath(); g.arc(0, 0, 30, 0, Math.PI * 2); g.lineWidth = 5; g.stroke();
    g.beginPath(); g.arc(0, 0, 12, 0, Math.PI * 2); g.fillStyle = 'white'; g.fill();
    g.lineWidth = 3; g.beginPath(); g.arc(0, 0, 118, 0, Math.PI * 2); g.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// ------------------------------------------------------------------------------------------------ ribbon
/** A trail that follows a point: camera-facing (in the air) or flat (on the ground). */
class Ribbon {
  constructor(vfx, { n = 24, width = 0.6, color = 0xffffff, color2 = null, alpha = 1, scales = false, flat = false, taper = true }) {
    this.vfx = vfx;
    this.n = n;
    this.width = width;
    this.flat = flat;
    this.taper = taper;
    this.pts = [];
    const pos = new Float32Array(n * 2 * 3), uv = new Float32Array(n * 2 * 2), kk = new Float32Array(n * 2);
    const idx = [];
    for (let i = 0; i < n - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('aK', new THREE.BufferAttribute(kk, 1).setUsage(THREE.DynamicDrawUsage));
    g.setIndex(idx);
    g.setDrawRange(0, 0);
    this.geo = g;
    const c1 = new THREE.Color(color), c2 = new THREE.Color(color2 == null ? color : color2);
    this.mat = softMat({
      uniforms: { uCol: { value: c1 }, uCol2: { value: c2 }, uA: { value: alpha }, uTime: { value: 0 }, uScales: { value: scales ? 1 : 0 }, uEnds: { value: flat && !taper ? 1 : 0 } },
      vertexShader: RIBBON_VS, fragmentShader: RIBBON_FS, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    });
    this.mesh = new THREE.Mesh(g, this.mat);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 7;
    vfx.scene.add(this.mesh);
    this.alpha = alpha;
  }
  push(x, y, z) {
    const last = this.pts[0];
    if (last && Math.abs(last.x - x) + Math.abs(last.y - y) + Math.abs(last.z - z) < 0.03) return;
    this.pts.unshift({ x, y, z });
    if (this.pts.length > this.n) this.pts.length = this.n;
  }
  draw(time) {
    const pts = this.pts, n = pts.length;
    this.mat.uniforms.uTime.value = time;
    if (n < 2) { this.geo.setDrawRange(0, 0); return; }
    const P = this.geo.attributes.position.array, U = this.geo.attributes.uv.array, K = this.geo.attributes.aK.array;
    const cam = this.vfx.camera.position;
    for (let i = 0; i < n; i++) {
      const p = pts[i], q = pts[Math.min(n - 1, i + 1)], o = pts[Math.max(0, i - 1)];
      let tx = o.x - q.x, ty = o.y - q.y, tz = o.z - q.z;
      let sx, sy, sz;
      if (this.flat) { sx = -tz; sy = 0; sz = tx; } else {
        const vx = cam.x - p.x, vy = cam.y - p.y, vz = cam.z - p.z;
        sx = ty * vz - tz * vy; sy = tz * vx - tx * vz; sz = tx * vy - ty * vx;
      }
      const L = Math.hypot(sx, sy, sz) || 1;
      const k = 1 - i / (n - 1);
      const w = (this.taper ? this.width * (0.15 + 0.85 * Math.sin(Math.min(1, k * 1.2) * Math.PI * 0.5)) : this.width) / L;
      P.set([p.x + sx * w, p.y + sy * w, p.z + sz * w, p.x - sx * w, p.y - sy * w, p.z - sz * w], i * 6);
      U.set([i / (n - 1), 0, i / (n - 1), 1], i * 4);
      K[i * 2] = K[i * 2 + 1] = k;
    }
    this.geo.attributes.position.needsUpdate = this.geo.attributes.uv.needsUpdate = this.geo.attributes.aK.needsUpdate = true;
    this.geo.setDrawRange(0, (n - 1) * 6);
  }
  dispose() {
    this.vfx.scene.remove(this.mesh);
    this.geo.dispose();
    this.mat.dispose();
  }
}

// ------------------------------------------------------------------------------------------------ the dragon
const DG = {};
/** The dragon's parts, made once and shared by every dragon. */
function dragonGeos() {
  if (DG.snout) return DG;
  DG.snout = new THREE.ConeGeometry(0.32, 1.25, 7);
  DG.skull = new THREE.SphereGeometry(0.38, 10, 8);
  DG.jaw = new THREE.ConeGeometry(0.22, 0.95, 6);
  DG.horn = new THREE.ConeGeometry(0.07, 0.9, 5);
  DG.eye = new THREE.SphereGeometry(0.06, 6, 5);
  DG.whisker = new THREE.CylinderGeometry(0.015, 0.005, 1.1, 4);
  DG.spike = new THREE.ConeGeometry(0.05, 0.42, 4);
  DG.eyeMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  return DG;
}
function dragonHead(color, scale) {
  const G = dragonGeos();
  const g = new THREE.Group();
  const gold = new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 1.4, metalness: 0.4, roughness: 0.35, transparent: true });
  const dark = new THREE.MeshStandardMaterial({ color: 0x5a2a00, emissive: color, emissiveIntensity: 0.5, roughness: 0.6, transparent: true });
  const snout = new THREE.Mesh(G.snout, gold);
  snout.rotation.x = Math.PI / 2; snout.position.z = 0.55; snout.scale.set(1, 1, 0.75);
  const skull = new THREE.Mesh(G.skull, gold);
  skull.scale.set(1, 0.8, 1.15);
  const jaw = new THREE.Mesh(G.jaw, dark);
  jaw.rotation.x = Math.PI / 2 + 0.38; jaw.position.set(0, -0.2, 0.42);
  g.add(snout, skull, jaw);
  for (const s of [-1, 1]) {
    const horn = new THREE.Mesh(G.horn, dark);
    horn.position.set(s * 0.2, 0.32, -0.25); horn.rotation.set(-1.0, 0, s * 0.35);
    const eye = new THREE.Mesh(G.eye, G.eyeMat);
    eye.position.set(s * 0.2, 0.12, 0.28);
    const whisker = new THREE.Mesh(G.whisker, gold);
    whisker.position.set(s * 0.28, -0.08, 0.6); whisker.rotation.set(1.25, 0, s * 0.9);
    g.add(horn, eye, whisker);
    for (let i = 0; i < 3; i++) {
      const spike = new THREE.Mesh(G.spike, gold);
      spike.position.set(s * 0.12, 0.28 - i * 0.04, -0.3 - i * 0.18); spike.rotation.set(-1.6, 0, s * 0.5);
      g.add(spike);
    }
  }
  g.scale.setScalar(scale);
  g.userData.mats = [gold, dark];
  return g;
}

// ------------------------------------------------------------------------------------------------ Vfx
/** (2.15.2) The drawn decal that stands in for a painted-only one until its picture has loaded. */
const DECAL_STAND = { twirl: 'sigil', twirl2: 'sigil', stars5: 'rune', stars8: 'rune', starring: 'sun', halo: 'sigil', flare: 'sigil' };

export class Vfx {
  constructor(scene, camera) {
    // (1.14.2) every effect mesh lives under one group, so a map change can sweep them all away
    this.root = new THREE.Group();
    this.root.name = 'vfx';
    const put = this.root.add.bind(this.root); this.root.add = (...l) => { for (const o of l) if (o && o.traverse) o.traverse(softly); return put(...l); }; // (2.121.0) every painted thing stands back with the rest
    scene.add(this.root);
    this.scene = this.root;
    this.camera = camera;
    this.atlas = makeAtlas();
    this.glow = new Sprites(scene, this.atlas, 2600, true);
    this.smoke = new Sprites(scene, this.atlas, 700, false);
    this.items = []; // things with an update(dt) that return false when done
    this.time = 0;
    this.decals = {};
    this.arcGeos = new Map();
    this.tmp = new THREE.Color();
    this.quality = 1;
    this.loadPainted();
  }

  /**
   * (1.16.3) Painted textures (tools/art fx.json, baked to assets/fx): the ground marks (rune circles, the sun-sigil,
   * the shadow mark, cracks, frost, scorch, ink) and some particles (flame, smoke, star, feather, leaf). Until each
   * has come, the drawn one stands in.
   */
  loadPainted() {
    this.painted = {};
    if (typeof document === 'undefined' || (typeof location !== 'undefined' && location.protocol === 'file:')) return;
    const L = new THREE.TextureLoader();
    const DECALS = { rune: 'fx_rune_a', sun: 'fx_rune_b', sigil: 'fx_sigil', crack: 'fx_crack', frost: 'fx_frost', scorch: 'fx_scorch', ink: 'fx_ink',
      // (2.15.2) Kenney's Particle Pack (CC0, ASSETS.md): the summoning circles of a collection's arrival (trovefx.js troveArrive)
      twirl: 'fx_twirl_a', twirl2: 'fx_twirl_b', stars5: 'fx_stars5', stars8: 'fx_stars8', starring: 'fx_starring', halo: 'fx_halo', flare: 'fx_flare' };
    for (const [kind, file] of Object.entries(DECALS)) {
      L.load(`fx/${file}.webp`, (t) => { t.anisotropy = 4; this.painted[kind] = t; }, undefined, () => {});
    }
    const CELLS = { [F.FLAME]: 'fx_flame', [F.SMOKE]: 'fx_smoke', [F.STAR]: 'fx_spark', [F.FEATHER]: 'fx_feather', [F.LEAF]: 'fx_leaf' };
    const canvas = this.atlas && this.atlas.image;
    if (!canvas || !canvas.getContext) return;
    const g = canvas.getContext('2d'), S = canvas.width / 4;
    for (const [cell, file] of Object.entries(CELLS)) {
      const img = new Image();
      img.onload = () => {
        const i = +cell, x = (i % 4) * S, y = Math.floor(i / 4) * S;
        g.clearRect(x, y, S, S);
        g.drawImage(img, x, y, S, S);
        this.atlas.needsUpdate = true;
      };
      img.src = `fx/${file}.webp`;
    }
  }
  setQuality(q) {
    this.quality = q === 'low' ? 0.45 : q === 'medium' ? 0.75 : 1;
  }
  /**
   * (2.45.0) The land's height, for whoever still adds it: nought. Every height an effect is given is ABOVE THE LAND, as a body's is (terrain.js): the
   * shaders here lift each spark, ribbon, ring and mark by the land under it. Three hundred effects gave a plain height and were drawn at sea level, so on
   * a hill they were under the ground, an enemy's shot among them: on a quarter of the land it flew unseen (test/overland.test.mjs keeps it so).
   */
  h() { return 0; }

  /** Particles. o: x y z, n, frame, color (color2: what it turns into), size (size1 at the end), life, speed, up, ... */
  /** (2.112.2) This, with everything it throws fainter and a little smaller by `k` (1: itself): for blows landing on a crowd (renderer.js strikeLine). */
  dimmed(k) {
    if (k >= 0.99) return this; const V = this, s = 0.55 + 0.45 * k, D = this.dimView || (this.dimView = Object.create(this)); D.dimView = null;
    D.emit = (o) => V.emit(o.smoke ? o : { ...o, alpha: (o.alpha == null ? 1 : o.alpha) * k, size: (o.size || 0.4) * s, size1: o.size1 == null ? undefined : o.size1 * s });
    D.ring = (o) => V.ring({ ...o, color: new THREE.Color(o.color == null ? 0xffffff : o.color).multiplyScalar(k) }); return D;
  }
  emit(o) {
    const n = Math.max(1, Math.round((o.n || 1) * (o.always ? 1 : this.quality)));
    const sys = o.smoke ? this.smoke : this.glow;
    const c1 = this.tmp.set(o.color == null ? 0xffffff : o.color);
    const r = c1.r, g = c1.g, b = c1.b;
    let r2 = null, g2 = null, b2 = null;
    if (o.color2 != null) { c1.set(o.color2); r2 = c1.r; g2 = c1.g; b2 = c1.b; }
    for (let i = 0; i < n; i++) {
      let vx, vy, vz;
      const sp = (o.speed || 0) * (0.4 + Math.random() * 0.6);
      if (o.dir != null) {
        const a = o.dir + rnd(o.cone == null ? 0.4 : o.cone);
        vx = Math.cos(a) * sp; vz = Math.sin(a) * sp;
      } else {
        const a = Math.random() * Math.PI * 2;
        vx = Math.cos(a) * sp; vz = Math.sin(a) * sp;
      }
      vy = (o.up || 0) * (0.5 + Math.random() * 0.7) + (o.vy || 0);
      vx += o.vx || 0; vz += o.vz || 0;
      const spread = o.spread || 0;
      const s = (o.size || 0.4) * (0.7 + Math.random() * 0.6);
      // (2.21.0) a large glow is light on the scene, not a white plate over it: the larger it is, the fainter (a glow of
      // 2.4 m or less is as it was; one of 10 m is a third as bright). Ko Ko, 23 December 2026: "not a big fan".
      const top = Math.max(o.size || 0.4, o.size1 || 0), big = (o.frame || 0) === F.GLOW && top > 2.4 ? Math.pow(2.4 / top, 0.75) : 1;
      sys.add({
        x: o.x + rnd(spread), y: (o.y == null ? 1 : o.y) + rnd(o.spreadY == null ? spread * 0.3 : o.spreadY), z: o.z + rnd(spread),
        vx, vy, vz, t: 0, life: (o.life || 0.5) * (0.7 + Math.random() * 0.6), drag: o.drag || 0, grav: o.grav || 0,
        r, g, b, r2, g2, b2, a: (o.alpha == null ? 1 : o.alpha) * big, s0: s, s1: o.size1 == null ? s * 0.2 : o.size1 * (s / (o.size || 0.4)),
        stretch: o.stretch || 0, frame: o.frame || 0, rot: Math.random() * Math.PI * 2, vr: o.spin == null ? rnd(2) : rnd(o.spin),
        boss: SOFT.boss, fadePow: o.fadePow || 1.6, fadeIn: o.fadeIn || 0, swirl: o.swirl || 0, pull: o.pull || 0, cx: o.cx || 0, cz: o.cz || 0,
      });
    }
  }

  // --- shapes on the ground and in the air -------------------------------------------------------
  arcGeo(angle, inner) {
    const key = `${Math.round(angle * 50)}:${Math.round(inner * 50)}`;
    let g = this.arcGeos.get(key);
    if (g) return g;
    const S = 36, pos = [], uv = [], idx = [];
    for (let i = 0; i <= S; i++) {
      const a = -angle / 2 + (angle * i) / S;
      for (const [r, v] of [[inner, 0], [1, 1]]) { pos.push(Math.cos(a) * r, 0, Math.sin(a) * r); uv.push(i / S, v); }
      if (i < S) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
    }
    g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    this.arcGeos.set(key, g);
    return g;
  }
  /**
   * A sweeping slash. x z: centre; dir: where it faces; range; angle; color, color2 (inner); dur; flip: sweep the
   * other way; y: height (tilt: lean it, for an overhead blow); width: how deep the band is (0..1 of range).
   */
  arc({ x, z, y = 0.9, dir = 0, range = 3, angle = 2, color = 0xffffff, color2 = 0x88ccff, dur = 0.32, flip = false, width = 0.42, tilt = 0, tail = 0.6, glowParts = true, hold = false, sweep: sweepAt = 0, fadeAt = 0 }) {
    width = Math.min(1, width);
    const mat = softMat({
      uniforms: { uT: { value: 0 }, uFade: { value: 0 }, uCol: { value: new THREE.Color(color) }, uCol2: { value: new THREE.Color(color2) }, uSeed: { value: Math.random() * 50 }, uTail: { value: tail } },
      vertexShader: OVER_VS, fragmentShader: ARC_FS, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    });
    const mesh = new THREE.Mesh(this.arcGeo(Math.min(Math.PI * 2, angle), 1 - width), mat);
    const base = this.h(x, z);
    mesh.position.set(x, base + y, z);
    mesh.rotation.order = 'YXZ';
    mesh.rotation.y = -dir;
    mesh.rotation.x = tilt;
    mesh.scale.set(range, 1, flip ? -range : range);
    mesh.renderOrder = 9;
    this.scene.add(mesh);
    let t = 0;
    const sweep = sweepAt > 0 ? Math.min(sweepAt, dur * 0.9) : dur * 0.55; // (1.74.21) sweep: how fast the blade crosses, apart from how long its trail stays (Ko Ko: "the slashing speed has to remain fast")
    if (glowParts) {
      // sparks thrown off the edge as it passes
      const c = new THREE.Color(color).getHex();
      for (let i = 0; i < 5; i++) {
        const k = (i + 0.5) / 5, a = dir + (flip ? 1 : -1) * (k - 0.5) * angle * -1;
        this.later(sweep * k, () => this.emit({ x: x + Math.cos(a) * range * 0.95, y: base + y, z: z + Math.sin(a) * range * 0.95, n: 3, frame: F.SPARK, color: c, size: 0.22, life: 0.3, speed: 4, dir: a, cone: 0.6, stretch: 2.2, drag: 3 }));
      }
    }
    this.items.push({ update: (dt) => {
      t += dt;
      // (1.31.1) hold: the head stops at the far end, so the whole crescent stays drawn while it fades
      // (otherwise it is gone the moment the sweep ends)
      mat.uniforms.uT.value = Math.min(1, t / sweep) / (hold ? 1 + tail : 1);
      const f0 = Math.max(sweep, Math.min(fadeAt, dur * 0.95)); // (1.74.21) fadeAt: it stays whole until then, and fades after
      mat.uniforms.uFade.value = Math.max(0, (t - f0) / (dur - f0));
      if (t < dur) return true;
      this.scene.remove(mesh);
      mat.dispose();
      return false;
    } });
    return mesh;
  }
  /**
   * (1.74.31) Ko Ko: "i don't really like these lines as skill effect. can you replace all similar line effects on all
   * classes ... (the replacement should not all be the same)". Every stroke from (x0, z0) to (x1, z1) that was a thin
   * line of light is now a wake: something left along the path, that runs out from the start over draw * dur seconds.
   * Its style, unless the caller names one, follows the stroke's colour, so each kit's reads as its own:
   *   rend   red and orange: the ground split open along it in short cracks, embers rising, sparks at the head
   *   sun    gold: small ripples of light one after another along it, motes of gold rising
   *   leaf   green: leaves blown along it, a soft green glow under them
   *   gale   mint and teal: a gust, streaks of wind running along it across its width, a few feathers
   *   frost  ice blue: frost spread along the ground, snow and glittering shards
   *   steel  white, grey and blue: short crescent blade-wakes along it, turning one way then the other, and sparks
   *   ink    violet and purple: ink splashed along it, dark petals and shards drifting up
   * In the air (y 0.4 or more) the wake is drawn at that height and touches the ground only where the ground is its point.
   */
  /** (2.46.0) A patch of ground alight, bleeding or in leaf for `dur` seconds. */
  patch({ x, z, radius = 3, color = 0xffe08a, color2 = 0xff4a10, dur = 4, alpha = 1 }) {
    const mat = premult({ uR: { value: radius }, uA: { value: 0 }, uT: { value: 0 }, uSeed: { value: Math.random() * 40 }, uCol: { value: new THREE.Color(color) }, uCol2: { value: new THREE.Color(color2) } }, PATCH_FS);
    if (!this.planeGeo) this.planeGeo = new THREE.PlaneGeometry(2, 2, 24, 24).rotateX(-Math.PI / 2);
    const mesh = new THREE.Mesh(this.planeGeo, mat); mesh.position.set(x, 0.06, z); mesh.renderOrder = 5; mesh.frustumCulled = false; this.scene.add(mesh);
    let t = 0;
    this.items.push({ update: (dt) => {
      t += dt; mat.uniforms.uT.value = t; mat.uniforms.uA.value = alpha * Math.min(1, t * 5) * Math.min(1, Math.max(0, dur - t) * 2.5);
      mesh.scale.setScalar(radius * 1.12 * (0.55 + 0.45 * easeOut(Math.min(1, t * 4))));
      if (t < dur) return true; this.scene.remove(mesh); mat.dispose(); return false;
    } });
  }
  /** (2.48.0) A hole of turning light opens in the ground and shuts again: how a monster comes. (It was a black disc in a purple hoop.) */
  well({ x, z, radius = 1.6, dur = 1, color = 0xeadcff, color2 = 0x7a4ae0, stand = null }) { // stand: a direction, for a doorway standing across it
    if ((this.wells || 0) >= 14) return;
    this.wells = (this.wells || 0) + 1;
    if (!this.wellGeo) this.wellGeo = new THREE.PlaneGeometry(1, 1, 16, 16).rotateX(-Math.PI / 2);
    if (stand != null && !this.doorGeo) this.doorGeo = new THREE.PlaneGeometry(0.72, 1, 8, 8).rotateY(Math.PI / 2);
    const mat = wellMat(color, color2), mesh = new THREE.Mesh(stand != null ? this.doorGeo : this.wellGeo, mat); mat.side = THREE.DoubleSide;
    mesh.position.set(x, stand != null ? radius * 0.95 : 0.08, z); mesh.rotation.y = stand != null ? -stand : Math.random() * 6; mesh.renderOrder = stand != null ? 6 : 3; mesh.frustumCulled = false; mesh.scale.set(0.01, 1, 0.01); this.scene.add(mesh);
    let t = 0;
    this.items.push({ update: (dt) => {
      t += dt; const k = Math.min(1, t / dur), open = Math.min(1, t / Math.min(0.35, dur * 0.22)), shut = Math.max(0, 1 - (dur - t) / Math.min(0.5, dur * 0.3)), r = radius * 2.6 * (1 - Math.pow(1 - open, 3)) * (1 - shut * shut);
      mesh.scale.set(Math.max(0.01, r), stand != null ? Math.max(0.01, r) : 1, Math.max(0.01, r)); mat.uniforms.uT.value = t * 1.4; mat.uniforms.uA.value = Math.min(1, open * 1.5) * (1 - shut * 0.5);
      if (k < 1) return true;
      this.scene.remove(mesh); mat.dispose(); this.wells--; return false;
    } });
  }
  /**
   * (2.46.0) One mark along the ground from one point to another: torn earth with fire in the crack, rime, spilled ink, a ley line. It was a stamp of the
   * same picture every metre, and read as beads on a string.
   */
  seam({ x0, z0, x1, z1, width = 1.6, kind = 'rend', color = 0xffffff, color2 = 0xff5a1a, dur = 1.2, draw = 0.12, alpha = 1 }) {
    const L = Math.hypot(x1 - x0, z1 - z0); if (!(L > 0.2)) return;
    const K = { rend: [0x1c0f08, 0.62, 26], frost: [0x7fb8dc, 0.6, 15], ink: [0x0e0618, 0.8, 22], flame: [0x20110a, 0.6, 20], rune: [0x2a1f5a, 0.28, 30] }[kind] || [0x1c0f08, 0.6, 26];
    const mat = softMat({
      uniforms: { uL: { value: L }, uW: { value: width }, uGo: { value: 0 }, uA: { value: 1 }, uHeat: { value: 1 }, uSeed: { value: Math.random() * 40 }, uBody: { value: K[1] }, uFine: { value: K[2] }, uCol: { value: new THREE.Color(color) }, uCol2: { value: new THREE.Color(color2) }, uDark: { value: new THREE.Color(K[0]) } },
      vertexShader: LAND_VS, fragmentShader: SEAM_FS, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, polygonOffset: true, polygonOffsetFactor: -2,
    });
    if (!this.seamGeo) this.seamGeo = new THREE.PlaneGeometry(1, 1, 32, 4).rotateX(-Math.PI / 2).translate(0.5, 0, 0);
    const mesh = new THREE.Mesh(this.seamGeo, mat); mesh.position.set(x0, 0.07, z0); mesh.rotation.y = -Math.atan2(z1 - z0, x1 - x0); mesh.scale.set(L, 1, width * 1.7); mesh.renderOrder = 5; mesh.frustumCulled = false; this.scene.add(mesh);
    let t = 0;
    this.items.push({ update: (dt) => {
      t += dt; const k = Math.min(1, t / dur), U = mat.uniforms;
      U.uGo.value = Math.min(1, t / Math.max(0.01, draw)); U.uHeat.value = kind === 'rune' ? 1 - k * k : Math.pow(1 - k, 1.3); U.uA.value = alpha * Math.min(1, (1 - k) * 3.2);
      if (k < 1) return true; this.scene.remove(mesh); mat.dispose(); return false;
    } });
  }
  wake({ x0, z0, x1, z1, y = 1.05, width = 0.9, color = 0xffffff, color2 = 0x6a8aff, dur = 0.4, draw = 0.3, style = null }) {
    const L = Math.hypot(x1 - x0, z1 - z0);
    if (!(L > 0.05)) return null;
    const dir = Math.atan2(z1 - z0, x1 - x0), ux = (x1 - x0) / L, uz = (z1 - z0) / L, nx = -uz, nz = ux;
    const st = style || (this.wakeOf && SPEC_WAKE[this.wakeOf]) || wakeStyle(color2);
    const air = y >= 0.4, w = Math.max(0.2, width);
    const c1 = new THREE.Color(color).getHex(), c2 = new THREE.Color(color2).getHex();
    const step = st === 'steel' ? Math.max(1.4, L / 6) : st === 'sun' ? Math.max(1.3, L / 9) : Math.max(0.75, L / 16);
    const n = Math.max(1, Math.min(24, Math.round(L / step)));
    const tDraw = Math.max(0.02, dur * draw), SEAM = { rend: 'rend', frost: 'frost', flame: 'flame', ink: 'ink' }[st];
    if (SEAM && !air && this.wakeOf !== 'sharpshooter') this.seam({ x0, z0, x1, z1, width: Math.min(2.6, 0.8 + w * 1.2), kind: SEAM, color: c1, color2: c2, dur: 0.9 + dur, draw: tDraw }); // (2.46.0) her arrows fly: a low one leaves no torn ground
    for (let i = 0; i < n; i++) {
      const k = (i + 0.5) / n, px = x0 + (x1 - x0) * k, pz = z0 + (z1 - z0) * k;
      const side = (i % 2 ? 1 : -1) * w * 0.18;
      this.later(tDraw * k, () => {
        const g = this.h(px, pz), hy = g + (air ? y : 0.25);
        switch (st) {
          case 'rend':
            if (air && i === n - 1) this.decal({ x: px + nx * side, z: pz + nz * side, kind: 'crack', size: Math.min(2.6, 0.9 + w * 1.6), color: c2, dur: 0.7 + dur, alpha: 0.85, spin: 0 });
            this.emit({ x: px, y: hy, z: pz, n: 4, frame: F.EMBER, color: c1, color2: c2, size: 0.22, life: 0.55, speed: 1.6, up: 2.6, spread: w * 0.5, grav: -1 });
            if (i === n - 1) this.emit({ x: px, y: hy, z: pz, n: 8, frame: F.SPARK, color: c1, size: 0.2, life: 0.3, speed: 6, dir, cone: 0.7, stretch: 2 });
            break;
          case 'sun':
            this.ring({ x: px, z: pz, y: air ? y : 0.1, r0: 0.15, r1: Math.min(1.8, 0.5 + w), color: c2, dur: 0.35 + dur * 0.4, thick: 0.12 });
            this.emit({ x: px, y: hy, z: pz, n: 5, frame: i % 2 ? F.STAR : F.DOT, color: c1, color2: c2, size: 0.25, life: 0.8, speed: 0.6, up: 1.8, spread: w * 0.4, drag: 1.5 });
            break;
          case 'leaf':
            this.disc({ x: px, z: pz, y: 0.08, r0: 0.3, r1: Math.min(1.4, 0.4 + w * 0.8), color: c2, dur: 0.5 + dur * 0.5, alpha: 0.35 });
            this.emit({ x: px, y: hy, z: pz, n: 4, frame: F.LEAF, color: c1, color2: c2, size: 0.32, life: 0.9, speed: 2.2, dir, cone: 1.2, up: 1.2, spread: w * 0.4, drag: 1.2, spin: 6, swirl: 1.5, cx: px, cz: pz });
            break;
          case 'gale':
            this.emit({ x: px - ux * 0.6, y: hy, z: pz - uz * 0.6, n: 4, frame: F.WISP, color: c1, color2: c2, size: 0.4, life: 0.45, speed: 9, dir, cone: 0.15, stretch: 3, spread: w * 0.55, spreadY: air ? 0.3 : 0.15, drag: 2 });
            if (i % 3 === 0) this.emit({ x: px, y: hy, z: pz, n: 1, frame: F.FEATHER, color: c1, size: 0.28, life: 0.8, speed: 2, dir, cone: 0.8, up: 0.6, drag: 1, spin: 4 });
            break;
          case 'frost':
            if (air && i === n - 1) this.decal({ x: px, z: pz, kind: 'frost', size: Math.min(2.4, 0.8 + w * 1.4), color: 0xdff6ff, dur: 0.9 + dur, alpha: 0.75 });
            this.emit({ x: px, y: hy, z: pz, n: 3, frame: i % 2 ? F.SNOW : F.SHARD, color: c1, color2: c2, size: 0.22, life: 0.7, speed: 1.2, up: 1.4, spread: w * 0.45, grav: 1.5 });
            break;
          case 'flame':
            if (air && i === n - 1) this.decal({ x: px, z: pz, kind: 'scorch', size: Math.min(2.2, 0.8 + w * 1.2), color: c2, dur: 0.8 + dur, alpha: 0.7, additive: false });
            this.emit({ x: px, y: g + (air ? y : 0.3), z: pz, n: 4, frame: F.FLAME, color: c1, color2: c2, size: 0.5, life: 0.45, speed: 0.6, up: 2.2, spread: w * 0.4, drag: 2 });
            break;
          case 'star':
            this.disc({ x: px, z: pz, y: air ? y : 0.08, r0: 0.2, r1: Math.min(1.2, 0.3 + w * 0.7), color: c2, dur: 0.35 + dur * 0.4, alpha: 0.45 });
            this.emit({ x: px, y: hy, z: pz, n: 4, frame: i % 2 ? F.STAR : F.SHARD, color: c1, color2: c2, size: 0.24, life: 0.6, speed: 2.4, up: 1, spread: w * 0.4, drag: 2.5, spin: 8 });
            break;
          case 'powder':
            this.emit({ x: px, y: g + (air ? y : 0.4), z: pz, n: 2, smoke: true, color: 0x9a9088, size: 0.9, size1: 1.6, life: 1.0, speed: 0.5, up: 0.6, spread: w * 0.3, drag: 1.5, alpha: 0.55 });
            this.emit({ x: px, y: hy, z: pz, n: 3, frame: F.SPARK, color: c1, color2: c2, size: 0.18, life: 0.3, speed: 5, dir, cone: 1.2, stretch: 1.5 });
            break;
          case 'rune':
            if (i % 2 === 0) this.decal({ x: px, z: pz, kind: 'rune', size: Math.min(1.8, 0.7 + w), color: c2, dur: 0.5 + dur, spin: 2.2 * (i % 4 ? 1 : -1), alpha: 0.75 });
            this.emit({ x: px, y: hy, z: pz, n: 2, frame: F.RUNE, color: c1, color2: c2, size: 0.3, life: 0.7, speed: 0.4, up: 1.4, spread: w * 0.35, drag: 1.5 });
            break;
          case 'ink':
            if (air && i === n - 1) this.decal({ x: px + nx * side, z: pz + nz * side, kind: 'ink', size: Math.min(2.2, 0.8 + w * 1.3), color: c2, dur: 0.8 + dur, alpha: 0.8, additive: false });
            this.emit({ x: px, y: hy, z: pz, n: 3, frame: i % 2 ? F.PETAL : F.SHARD, color: c1, color2: c2, size: 0.26, life: 0.8, speed: 1.1, up: 1.6, spread: w * 0.4, drag: 1.2, spin: 5 });
            break;
          default: { // steel
            const flip = i % 2 === 1;
            this.arc({ x: px, z: pz, y: air ? y : 0.35, dir: dir + (flip ? 1 : -1) * 1.25, range: Math.min(1.9, 0.7 + w * 0.9), angle: 1.5, color: c1, color2: c2, dur: 0.22 + dur * 0.25, flip, width: 0.35 });
            this.emit({ x: px, y: hy, z: pz, n: 3, frame: F.SPARK, color: c1, color2: c2, size: 0.18, life: 0.28, speed: 5, dir: dir + (flip ? 1.4 : -1.4), cone: 0.6, stretch: 2 });
          }
        }
      });
    }
    return null;
  }
  /**
   * (1.31.1) A sword stroke from (x0, z0) to (x1, z1). (1.74.31) No longer a line of light: a wake (above), in the
   * style its colour calls for, or the one the caller asks for (style).
   */
  slash(o) { return this.wake(o); }
  /** (1.31.1) The old stroke: a line of light, kept only for the warm-up of its shader (nothing draws it now). */
  slashLine({ x0, z0, x1, z1, y = 1.05, width = 0.9, color = 0xffffff, color2 = 0x6a8aff, dur = 0.4, draw = 0.3 }) {
    const mat = softMat({
      uniforms: { uT: { value: 0 }, uFade: { value: 0 }, uCol: { value: new THREE.Color(color) }, uCol2: { value: new THREE.Color(color2) }, uSeed: { value: Math.random() * 40 } },
      vertexShader: ARC_VS, fragmentShader: SLASH_FS, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    });
    if (!this.slashGeo) this.slashGeo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2).translate(0.5, 0, 0);
    const mesh = new THREE.Mesh(this.slashGeo, mat);
    const len = Math.max(0.1, Math.hypot(x1 - x0, z1 - z0));
    mesh.position.set(x0, Math.max(this.h(x0, z0), this.h(x1, z1)) + y, z0);
    mesh.rotation.y = -Math.atan2(z1 - z0, x1 - x0);
    mesh.scale.set(len, 1, width);
    mesh.renderOrder = 9;
    this.scene.add(mesh);
    let t = 0;
    const dT = dur * draw;
    this.items.push({ update: (dt) => {
      t += dt;
      mat.uniforms.uT.value = Math.min(1, t / dT);
      mat.uniforms.uFade.value = Math.max(0, (t - dT) / (dur - dT));
      if (t < dur) return true;
      this.scene.remove(mesh);
      mat.dispose();
      return false;
    } });
    return mesh;
  }
  /** A shockwave running out from a point. */
  ring({ x, z, y = 0.12, r0 = 0.3, r1 = 4, color = 0xffffff, dur = 0.45, thick = 0.08, flat = true }) {
    if (this.crowded('ring', x, z, Math.max(r0, r1))) return;
    const mat = softMat({
      uniforms: { uT: { value: 0 }, uCol: { value: new THREE.Color(color) }, uSeed: { value: Math.random() * 30 }, uThick: { value: thick } },
      vertexShader: flat ? LAND_VS : ARC_VS, fragmentShader: RING_FS, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    });
    if (!this.planeGeo) this.planeGeo = new THREE.PlaneGeometry(2, 2, 24, 24).rotateX(-Math.PI / 2);
    const mesh = new THREE.Mesh(this.planeGeo, mat);
    mesh.position.set(x, this.h(x, z) + y, z);
    if (!flat) mesh.rotation.x = Math.PI / 2;
    mesh.renderOrder = 9;
    this.scene.add(mesh);
    let t = 0;
    this.items.push({ update: (dt) => {
      t += dt;
      const k = Math.min(1, t / dur);
      mesh.scale.setScalar(lerp(r0, r1, easeOut(k)));
      mat.uniforms.uT.value = k;
      if (k < 1) return true;
      this.scene.remove(mesh);
      mat.dispose();
      return false;
    } });
  }
  /** (2.21.0) A fan of light on the ground, opening from r0 to r1 along `dir` as it fades (`angle`: its whole width). */
  fan({ x, z, y = 0.1, dir = 0, angle = 1.2, inner = 0, r0 = 1, r1 = 3, color = 0xffffff, dur = 0.3, alpha = 0.8 }) {
    if (this.crowded('fan', x, z, Math.max(r0, r1))) return;
    const mat = softMat({
      uniforms: { uT: { value: 0 }, uCol: { value: new THREE.Color(color) }, uSeed: { value: Math.random() * 30 }, uA: { value: alpha }, uHalf: { value: Math.min(Math.PI, angle / 2) }, uInner: { value: Math.max(0, Math.min(0.9, inner)) } },
      vertexShader: LAND_VS, fragmentShader: FAN_FS, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    });
    if (!this.planeGeo) this.planeGeo = new THREE.PlaneGeometry(2, 2, 24, 24).rotateX(-Math.PI / 2);
    const mesh = new THREE.Mesh(this.planeGeo, mat);
    mesh.position.set(x, this.h(x, z) + y, z);
    mesh.rotation.y = -dir;
    mesh.renderOrder = 9;
    this.scene.add(mesh);
    let t = 0;
    this.items.push({ update: (dt) => {
      t += dt;
      const k = Math.min(1, t / dur);
      mesh.scale.setScalar(lerp(r0, r1, easeOut(k)));
      mat.uniforms.uT.value = k;
      if (k < 1) return true;
      this.scene.remove(mesh);
      mat.dispose();
      return false;
    } });
  }
  /**
   * (2.21.0) The crowd rule. A skill that strikes ten enemies standing together asked for ten rings, ten discs and ten
   * (or a hundred) ground pictures of the same size on nearly the same spot in the same instant: from the game's camera
   * a knot of overlapping hoops and a white blot where the effect should be (Ko Ko, 23 December 2026, of such a frame:
   * "these are some of the effects i am not a big fan off"). One is enough: a second of the same kind and much the same
   * size, landing within a fraction of its width of one drawn a moment ago, is not drawn. Apart, or later, it is.
   */
  crowded(kind, x, z, r) {
    const L = this.recent || (this.recent = []), now = this.time;
    while (L.length && now - L[0].t > 0.3) L.shift();
    // a ring lives about a third of a second: a skill that strikes a pack several times a second would keep ten of them
    // on screen for as long as it lasts, so for rings the moment is as long as a ring and the reach a whole radius
    const hold = kind === 'ring' ? 0.3 : 0.16, reach = kind === 'ring' ? 0.95 : 0.62;
    for (const o of L) {
      if (o.kind !== kind || now - o.t > hold) continue;
      const big = Math.max(o.r, r);
      if (Math.abs(o.r - r) <= big * 0.4 && Math.hypot(o.x - x, o.z - z) < Math.max(1.5, big * reach)) return true;
    }
    L.push({ kind, x, z, r, t: now });
    if (L.length > 160) L.shift();
    return false;
  }
  /** (1.69) A soft disc of light on the ground, growing from r0 to r1 as it fades. */
  disc({ x, z, y = 0.1, r0 = 1, r1 = 1, color = 0xffffff, dur = 0.4, alpha = 0.6 }) {
    if (this.crowded('disc', x, z, Math.max(r0, r1))) return;
    const mat = softMat({
      uniforms: { uT: { value: 0 }, uCol: { value: new THREE.Color(color) }, uSeed: { value: Math.random() * 30 }, uA: { value: alpha } },
      vertexShader: LAND_VS, fragmentShader: DISC_FS, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    });
    if (!this.planeGeo) this.planeGeo = new THREE.PlaneGeometry(2, 2, 24, 24).rotateX(-Math.PI / 2);
    const mesh = new THREE.Mesh(this.planeGeo, mat);
    mesh.position.set(x, this.h(x, z) + y, z);
    mesh.renderOrder = 8;
    this.scene.add(mesh);
    let t = 0;
    this.items.push({ update: (dt) => {
      t += dt;
      const k = Math.min(1, t / dur);
      mesh.scale.setScalar(lerp(r0, r1, easeOut(k)));
      mat.uniforms.uT.value = k;
      if (k < 1) return true;
      this.scene.remove(mesh);
      mat.dispose();
      return false;
    } });
  }
  /** A picture on the ground that grows in, holds, and fades (rune circles, scorch, frost, ink). */
  decal({ x, z, kind = 'rune', size = 3, color = 0xffffff, dur = 1, fadeIn = 0.12, spin = 0, swirl = 0, alpha = 0.9, additive = true, follow = null, grow = 1 }) {
    if (!follow && this.crowded('decal:' + kind, x, z, size * 0.5)) return { mesh: null, end: () => {}, update: () => false };
    const painted = this.painted && this.painted[kind];
    if (!painted && DECAL_STAND[kind]) kind = DECAL_STAND[kind]; // (2.15.2) a painted-only kind, not come yet: a drawn one stands in
    if (kind === 'sun' && !painted) kind = 'rune'; // (the drawn stand-in)
    if (painted && kind === 'crack') {
      // the painted cracks glow from inside, in the colour of whoever made them ((2.46.0) the picture is orange, so a Grovekeeper's roots split the ground with fire)
      additive = true;
      const c = new THREE.Color(color), m = Math.max(c.r, c.g, c.b, 1e-3); color = c.multiplyScalar(1 / m).lerp(new THREE.Color(0xffffff), 0.12).getHex();
    }
    if (painted && kind === 'scorch') color = 0x4a3020; // (burnt ground is burnt, whatever burned it)
    if (kind === 'frost') { additive = false; color = new THREE.Color(color).lerp(new THREE.Color(0xdcf0ff), 0.45).getHex(); alpha = Math.min(0.85, alpha * 1.2); } // (2.45.0) rime laid on the ground, not light added to it: ten of them over one another (Absolute Zero) were a plain white sheet
    if (!this.decals[kind]) this.decals[kind] = decalTexture(kind);
    const mat = softMat({
      uniforms: { map: { value: painted || this.decals[kind] }, uA: { value: 0 }, uCol: { value: new THREE.Color(color) }, uT: { value: 0 }, uSwirl: { value: swirl }, uGrey: { value: painted && kind === 'crack' ? 1 : 0 } },
      vertexShader: LAND_VS, fragmentShader: DECAL_FS, transparent: true, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
      polygonOffset: true, polygonOffsetFactor: -2,
    });
    if (!this.unitPlane) this.unitPlane = new THREE.PlaneGeometry(1, 1, 24, 24).rotateX(-Math.PI / 2);
    const mesh = new THREE.Mesh(this.unitPlane, mat);
    mesh.position.set(x, this.h(x, z) + 0.06, z);
    mesh.renderOrder = 5;
    this.scene.add(mesh);
    let t = 0;
    const it = { mesh, end: () => { t = Math.max(t, dur - 0.3); }, update: (dt) => {
      t += dt;
      if (follow) { const f = follow(); if (f) mesh.position.set(f.x, this.h(f.x, f.z) + 0.06, f.z); }
      const k = t / dur;
      const a = Math.min(1, t / fadeIn) * (1 - Math.max(0, (t - (dur - 0.3)) / 0.3));
      mat.uniforms.uA.value = alpha * Math.max(0, a);
      mat.uniforms.uT.value = t;
      mesh.rotation.y += spin * dt;
      mesh.scale.setScalar(size * lerp(grow < 1 ? 1 : 0.7, grow, Math.min(1, t / Math.max(0.01, fadeIn * 2))));
      if (k < 1) return true;
      this.scene.remove(mesh);
      mat.dispose();
      return false;
    } };
    this.items.push(it);
    return it;
  }

  /**
   * (1.74.5) A model pushed up out of the ground, held, and drawn back down: Field of Blades' swords, the Grovekeeper's
   * roots. parts: [{ geo, mat }] (one model's meshes), or name: a prop (props.js). h: its height in metres; sink: how
   * much of it stays under the ground; tilt: its lean (radians) toward dir; flip: upside down.
   */
  riseFrom({ parts = null, name = null, x, z, h = 2, sink = 0, dir = 0, tilt = 0, dur = 0.7, up = 0.12, flip = false }) {
    if (!parts && name) { loadProp(name).then((P) => { if (P) this.riseFrom({ parts: [{ geo: P.geometry, mat: P.material }], x, z, h, sink, dir, tilt, dur, up, flip }); }); return; }
    if (!parts || !parts.length) return;
    let lo = Infinity, hi = -Infinity;
    for (const p of parts) { if (!p.geo.boundingBox) p.geo.computeBoundingBox(); lo = Math.min(lo, p.geo.boundingBox.min.y); hi = Math.max(hi, p.geo.boundingBox.max.y); }
    const k = h / Math.max(0.01, hi - lo), outer = new THREE.Group(), inner = new THREE.Group();
    for (const p of parts) { const m = new THREE.Mesh(p.geo, p.mat); m.castShadow = true; inner.add(m); }
    inner.scale.setScalar(k);
    if (flip) { inner.rotation.x = Math.PI; inner.position.y = hi * k; } else inner.position.y = -lo * k;
    outer.add(inner);
    outer.rotation.order = 'YXZ'; outer.rotation.set(tilt, Math.PI / 2 - dir, 0); // leans toward (cos dir, sin dir)
    const y0 = this.h(x, z);
    outer.position.set(x, y0 - sink - h, z);
    this.scene.add(outer);
    let t = 0;
    this.items.push({ update: (dt) => {
      t += dt;
      const a = Math.min(1, t / up), b = Math.max(0, (t - dur + 0.25) / 0.25);
      outer.position.y = y0 - sink - h * (1 - easeOut(a) * (1 - b * b));
      if (t < dur) return true;
      this.scene.remove(outer); // (the meshes share their model's geometry and material: nothing to free)
      return false;
    } });
  }
  later(t, fn) {
    let w = 0;
    const boss = SOFT.boss; // (2.39.0) what a boss's effect starts later is the boss's too
    this.items.push({ update: (dt) => { w += dt; if (w < t) return true; const was = SOFT.boss; SOFT.boss = boss; try { fn(); } finally { SOFT.boss = was; } return false; } });
  }
  every(dur, gap, fn) {
    let t = 0, n = 0;
    this.items.push({ update: (dt) => { t += dt; while (n * gap <= t && n * gap <= dur) { fn(n, t); n++; } return t < dur; } });
  }
  ribbon(opts) {
    return new Ribbon(this, opts);
  }

  // --- creatures of light ----------------------------------------------------------------------
  /** A dragon of light from (x, z) to (tx, tz): head, scaled body, whiskers of fire; it bursts where it lands. */
  dragon({ x, z, tx, tz, y = 1.3, color = 0xffc23a, color2 = 0xff6a10, speed = 70, scale = 1, onHit = null, sway = 1.2, len = 30, wings = false, streak = false }) {
    const head = dragonHead(color, 0.9 * scale);
    this.scene.add(head);
    const body = this.ribbon({ n: len, width: 0.55 * scale, color, color2, alpha: 1.3, scales: true });
    const mane = this.ribbon({ n: Math.round(len * 0.6), width: 0.25 * scale, color: 0xfff2c0, color2: color, alpha: 0.9 });
    const L = Math.hypot(tx - x, tz - z) || 1;
    const ux = (tx - x) / L, uz = (tz - z) / L, nx = -uz, nz = ux;
    const by = this.h(x, z) + y, ty = this.h(tx, tz) + y;
    const T = L / speed;
    let t = 0, landed = false, after = 0;
    const ph = Math.random() * 6;
    const at = (tt) => {
      const k = Math.min(1, tt / T);
      const s = Math.sin(k * Math.PI * 3 + ph) * sway * scale * Math.sin(k * Math.PI);
      return { px: x + ux * L * k + nx * s, pz: z + uz * L * k + nz * s, py: lerp(by, ty, k) + Math.sin(k * Math.PI * 2 + ph) * 0.35 * scale };
    };
    this.items.push({ update: (dt) => {
      t += dt;
      this.time += 0;
      if (!landed) {
        const a = at(t), b = at(t - 0.02);
        head.position.set(a.px, a.py, a.pz);
        head.lookAt(a.px + (a.px - b.px) * 10, a.py + (a.py - b.py) * 10, a.pz + (a.pz - b.pz) * 10);
        // the body follows the path the head took
        for (let i = 0; i < 3; i++) { const q = at(t - (i / 3) * dt); body.push(q.px, q.py, q.pz); }
        mane.push(a.px, a.py + 0.25 * scale, a.pz);
        if (Math.random() < 0.9 * this.quality) this.emit({ x: a.px, y: a.py, z: a.pz, n: 2, frame: F.EMBER, color: 0xffe59a, color2: color2, size: 0.25 * scale, life: 0.5, speed: 1.2, up: 0.5, grav: -0.5, drag: 2 });
        if (streak) {
          // (1.16.18) speed: long white streaks thrown back off it, a hot glow at its head, the air rippling behind
          const dx = a.px - b.px, dz = a.pz - b.pz, dl = Math.hypot(dx, dz) || 1;
          for (let i = 0; i < 3; i++) this.emit({ x: a.px + rnd(0.6 * scale), y: a.py + rnd(0.5 * scale), z: a.pz + rnd(0.6 * scale), n: 1, frame: F.SPARK, color: 0xffffff, color2: color, size: 0.35 * scale, life: 0.16, vx: -(dx / dl) * 40, vz: -(dz / dl) * 40, stretch: 9, always: true });
          this.emit({ x: a.px, y: a.py, z: a.pz, n: 1, frame: F.GLOW, color: 0xfff2c8, size: 3.2 * scale, life: 0.05, always: true });
        }
        if (wings) {
          // (1.16.16) wings of fire at its shoulders, beating as it flies, and flame streaming off its mane
          const dx = a.px - b.px, dz = a.pz - b.pz, dl = Math.hypot(dx, dz) || 1, wx = -dz / dl, wz = dx / dl;
          const beat = 0.6 + 0.4 * Math.sin(t * 22);
          for (const sd of [-1, 1]) {
            const reach = 1.4 * scale * beat;
            this.emit({ x: a.px - (dx / dl) * 0.6 * scale + wx * sd * reach, y: a.py + 0.35 * scale * beat, z: a.pz - (dz / dl) * 0.6 * scale + wz * sd * reach, n: 1, frame: F.FLAME, color: 0xffd27a, color2, size: 1.0 * scale, size1: 0.15, life: 0.28, vx: wx * sd * 4, vz: wz * sd * 4, up: 1.5, always: true });
          }
          this.emit({ x: a.px, y: a.py + 0.3 * scale, z: a.pz, n: 1, frame: F.FLAME, color: 0xfff0b0, color2: color, size: 0.7 * scale, size1: 0.1, life: 0.35, up: 2, speed: 0.5, always: true });
          this.emit({ x: a.px, y: a.py, z: a.pz, n: 1, frame: F.GLOW, color: color, size: 2.2 * scale, life: 0.05, always: true });
        }
        if (t >= T) {
          landed = true;
          head.visible = false;
          if (onHit) onHit(tx, tz);
          this.dragonBurst(tx, tz, ty, color, color2, scale);
        }
      } else {
        after += dt;
        if (body.pts.length) { body.pts.pop(); body.pts.pop(); }
        if (mane.pts.length) mane.pts.pop();
      }
      body.draw(t);
      mane.draw(t);
      body.mat.uniforms.uA.value = landed ? Math.max(0, 1.3 - after * 4) : 1.3;
      if (landed && (after > 0.4 || !body.pts.length)) {
        body.dispose(); mane.dispose();
        this.scene.remove(head);
        for (const m of head.userData.mats) m.dispose(); // (the shapes are shared)
        return false;
      }
      return true;
    } });
  }
  dragonBurst(x, z, y, color, color2, scale = 1) {
    this.ring({ x, z, r0: 0.4 * scale, r1: 4.2 * scale, color, dur: 0.45, thick: 0.1 });
    this.emit({ x, y, z, n: 26 * scale, frame: F.SPARK, color: 0xfff4c8, color2: color, size: 0.35 * scale, life: 0.5, speed: 10 * scale, up: 3, stretch: 2, drag: 4 });
    this.emit({ x, y, z, n: 10 * scale, frame: F.FLAME, color, color2, size: 1.1 * scale, size1: 0.2, life: 0.6, speed: 3, up: 2, grav: -2 });
    this.emit({ x, y, z, n: 1, frame: F.GLOW, color: 0xffffff, size: 4 * scale, size1: 6 * scale, life: 0.22, always: true });
  }

  /** Phoenix wings of fire, following `anchor()` (the hero's back) until `alive()` says no. */
  wings({ anchor, alive, color = 0xff8a2a, color2 = 0xff2a10 }) {
    const g = new THREE.Group();
    const mats = [];
    const feather = new THREE.PlaneGeometry(0.42, 1.7).translate(0, 0.85, 0);
    const mk = () => {
      const m = softMat({
        uniforms: { map: { value: this.atlas }, uCol: { value: new THREE.Color(color) }, uCol2: { value: new THREE.Color(color2) }, uA: { value: 0 }, uT: { value: 0 } },
        vertexShader: ARC_VS,
        fragmentShader: `uniform sampler2D map; uniform vec3 uCol; uniform vec3 uCol2; uniform float uA; uniform float uT; varying vec2 vUv;
          ${NOISE}
          void main() { vec2 cell = vec2(1.0, 2.0); vec2 q = (cell + vec2(vUv.x, 1.0 - vUv.y)) / 4.0; q.y = 1.0 - q.y;
            vec4 t = texture2D(map, q); float n = noise(vec2(vUv.x * 4.0, vUv.y * 6.0 - uT * 5.0));
            float a = t.a * uA * (0.6 + 0.6 * n) * smoothstep(1.0, 0.6, vUv.y);
            gl_FragColor = vec4(mix(uCol2, uCol, vUv.y + n * 0.3) * a * 1.6, 1.0); }`,
        transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      });
      mats.push(m);
      return m;
    };
    const sides = [];
    for (const s of [-1, 1]) {
      const wing = new THREE.Group();
      for (let i = 0; i < 6; i++) {
        const f = new THREE.Mesh(feather, mk());
        f.rotation.z = s * (-0.3 - i * 0.24);
        f.scale.setScalar(1 - i * 0.07);
        wing.add(f);
      }
      wing.position.set(s * 0.18, 0, 0);
      g.add(wing);
      sides.push({ wing, s });
    }
    this.scene.add(g);
    let t = 0, out = 0;
    this.items.push({ update: (dt) => {
      t += dt;
      const on = alive();
      out = on ? Math.min(1, out + dt * 3) : out - dt * 2.5;
      const a = anchor();
      if (a) { g.position.set(a.x, a.y, a.z); g.rotation.y = a.rot || 0; }
      const flap = Math.sin(t * 7) * 0.35;
      for (const { wing, s } of sides) { wing.rotation.y = s * (0.5 + flap); wing.rotation.x = -0.25; }
      for (const m of mats) { m.uniforms.uA.value = Math.max(0, out); m.uniforms.uT.value = t; }
      if (a && Math.random() < 0.7 * this.quality) this.emit({ x: a.x + rnd(0.9), y: a.y + 0.4 + rnd(0.6), z: a.z + rnd(0.9), n: 1, frame: F.EMBER, color: 0xffd27a, color2: color2, size: 0.18, life: 0.8, up: 1.4, speed: 0.4, grav: -0.6 });
      if (out > 0 || on) return true;
      this.scene.remove(g);
      feather.dispose();
      for (const m of mats) m.dispose();
      return false;
    } });
  }

  /**
   * (2.51.3) The blood oath, taken. Ko Ko, 25 Dec 2026: "the demon icon that pops up is very ugly", and "berserker could use more dramatic effects especially when using
   * that skill that limits his hp". Nothing hangs over his head now. The ground gives way round him in burning cracks, his blood is drawn up out of him, hangs a moment,
   * and comes down again as fire. `big`: the Crimson Fiend's coming, half as large again.
   */
  bloodOath({ x, z, follow = null, big = false }) {
    const S = big ? 1.45 : 1, q = this.quality, at = () => (follow && follow()) || { x, y: 0, z };
    this.ring({ x, z, r0: 5.5 * S, r1: 0.5, color: 0xff2418, dur: 0.24, thick: 0.1 }); // drawn in
    for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2, r = 3.6 * S; this.emit({ x: x + Math.cos(a) * r, y: 0.5, z: z + Math.sin(a) * r, vx: -Math.cos(a) * r * 3.6, vz: -Math.sin(a) * r * 3.6, vy: 2, n: 1, frame: F.SHARD, color: 0xff3a24, color2: 0x7a0006, size: 0.5, size1: 0.15, life: 0.28, spread: 0, spin: 8, always: true }); }
    this.later(0.22, () => {
      const g = at(), n = big ? 9 : 7, turn = Math.random() * Math.PI * 2;
      for (let i = 0; i < n; i++) { const a = turn + i / n * Math.PI * 2 + rnd(0.18), L = (3.4 + Math.random() * 2.2) * S; this.seam({ x0: g.x + Math.cos(a) * 0.5, z0: g.z + Math.sin(a) * 0.5, x1: g.x + Math.cos(a) * L, z1: g.z + Math.sin(a) * L, width: 1.1 * S, color: 0xffd0a0, color2: 0xff1a08, dur: 2.6, draw: 0.16 }); }
      this.patch({ x: g.x, z: g.z, radius: 2.4 * S, color: 0xffb060, color2: 0xd00808, dur: 1.6, alpha: 0.9 });
      this.ring({ x: g.x, z: g.z, r0: 0.5, r1: 6.5 * S, color: 0xff3018, dur: 0.5, thick: 0.13 });
      this.emit({ x: g.x, y: 1.2, z: g.z, n: 1, frame: F.GLOW, color: 0xff3018, size: 2.5 * S, size1: 7 * S, life: 0.3, always: true });
      this.emit({ x: g.x, y: 0.3, z: g.z, n: Math.round(26 * S * q), frame: F.FLAME, color: 0xff6a30, color2: 0x4a0004, size: 1.3 * S, size1: 0.3, life: 0.75, speed: 1.6, up: 9 * S, drag: 1.2, spread: 0.7 });
      this.emit({ x: g.x, y: 1, z: g.z, n: Math.round(24 * S * q), frame: F.SHARD, color: 0xd01014, color2: 0x3a0004, size: 0.42, size1: 0.2, life: 1.25, speed: 4.5, up: 11, grav: 17, spin: 10 });
      this.emit({ x: g.x, y: 0.4, z: g.z, n: Math.round(18 * q), smoke: true, frame: F.SMOKE, color: 0x5a1a14, size: 1.5, life: 1, speed: 6, up: 0.8, drag: 3, alpha: 0.5 });
    });
  }

  /** While the oath holds: fire along the ground at his feet, blood drifting up off him, and every second and a bit a beat that goes out along the ground. */
  oathBurn(x, y, z, t, dt) {
    const q = this.quality;
    this.oathT = (this.oathT || 0) + dt;
    if (this.oathT > 1.15) { this.oathT = 0; this.ring({ x, z, r0: 0.7, r1: 2.6, color: 0xff2a1a, dur: 0.55, thick: 0.1 }); this.patch({ x, z, radius: 1.5, color: 0xff9a50, color2: 0xc00808, dur: 1.5, alpha: 0.6 }); }
    if (Math.random() < 0.85 * q) { const a = Math.random() * Math.PI * 2, r = 0.55 + Math.random() * 0.45; this.emit({ x: x + Math.cos(a) * r, y: 0.1, z: z + Math.sin(a) * r, n: 1, frame: F.FLAME, color: 0xff5a2a, color2: 0x4a0004, size: 0.7, size1: 0.15, life: 0.55, up: 2.6, spread: 0 }); }
    if (Math.random() < 0.4 * q) this.emit({ x: x + rnd(0.5), y: y + 1 + rnd(0.6), z: z + rnd(0.5), n: 1, frame: F.EMBER, color: 0xff4030, color2: 0x7a0006, size: 0.2, life: 1.3, up: 2.2, grav: -1, spread: 0.1 });
    if (Math.random() < 0.12 * q) this.emit({ x: x + rnd(0.4), y: y + 1.6, z: z + rnd(0.4), n: 1, smoke: true, frame: F.SMOKE, color: 0x6a1210, size: 0.8, size1: 1.4, life: 0.9, up: 1.8, alpha: 0.35 });
  }

  /** A line of fire on the ground (Line of Fire, Flamestep): flames along it until it burns out. */
  fireLine({ pts, life = 5, width = 1.5, color = 0xff7a1a, color2 = 0xff2a08 }) {
    pts = pts.map((p) => (Array.isArray(p) ? { x: p[0], z: p[1] } : p)); // ((2.46.0) the callers that gave pairs drew nothing at all)
    const segs = [];
    let total = 0;
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i];
      const L = Math.hypot(b.x - a.x, b.z - a.z);
      if (L > 0.01) { segs.push({ a, b, L, from: total }); total += L; }
    }
    if (!total) return;
    const ground = this.ribbon({ n: Math.min(64, pts.length + 2), width: width * 0.9, color, color2, alpha: 0.9, flat: true, taper: false });
    for (let i = pts.length - 1; i >= 0; i--) ground.push(pts[i].x, this.h(pts[i].x, pts[i].z) + 0.08, pts[i].z);
    const pick = () => {
      const d = Math.random() * total;
      const s = segs.find((g) => d <= g.from + g.L) || segs[segs.length - 1];
      const k = (d - s.from) / s.L;
      return { x: lerp(s.a.x, s.b.x, k) + rnd(width * 0.3), z: lerp(s.a.z, s.b.z, k) + rnd(width * 0.3) };
    };
    // it catches along its length, from the start
    for (let i = 0; i < Math.min(40, total * 3); i++) {
      const p = pick();
      this.emit({ x: p.x, y: this.h(p.x, p.z) + 0.3, z: p.z, n: 2, frame: F.FLAME, color: 0xffe08a, color2: color2, size: 1.0, size1: 0.3, life: 0.6, up: 2.5, speed: 0.4, grav: -2 });
    }
    let t = 0;
    this.items.push({ update: (dt) => {
      t += dt;
      const k = t / life;
      ground.mat.uniforms.uA.value = 0.9 * Math.min(1, t * 5) * (1 - Math.max(0, (k - 0.8) / 0.2));
      ground.draw(t);
      const rate = total * 9 * dt * this.quality;
      for (let i = 0; i < rate; i++) {
        const p = pick();
        this.emit({ x: p.x, y: this.h(p.x, p.z) + 0.25, z: p.z, n: 1, frame: F.FLAME, color: 0xffc04a, color2: color2, size: 0.85 * width, size1: 0.25, life: 0.55, up: 2.2, speed: 0.3, grav: -1.5, always: true });
        if (Math.random() < 0.25) this.emit({ x: p.x, y: this.h(p.x, p.z) + 0.6, z: p.z, n: 1, frame: F.EMBER, color: 0xffd080, size: 0.12, life: 1, up: 2.5, speed: 0.6, grav: -0.4, always: true });
        if (Math.random() < 0.08) this.emit({ x: p.x, y: this.h(p.x, p.z) + 1.2, z: p.z, n: 1, frame: F.SMOKE, smoke: true, color: 0x2a2222, alpha: 0.35, size: 1.2, size1: 2.2, life: 1.4, up: 1.2, always: true });
      }
      if (k < 1) return true;
      ground.dispose();
      return false;
    } });
  }

  /** (2.49.0) Air turning on the ground for `dur` seconds (windMat), swept in and out. */
  airPool({ x, z, radius = 5, dur = 4, color = 0xf2fffb, color2 = 0x4fd0b4, alpha = 0.9 }) {
    if (!this.airGeo) this.airGeo = new THREE.PlaneGeometry(2, 2, 20, 20).rotateX(-Math.PI / 2);
    const mat = windMat(color, color2), mesh = new THREE.Mesh(this.airGeo, mat); mat.uniforms.uN.value = Math.max(1, Math.min(2.6, radius / 5)); // (a wide one has more in it, not larger clouds)
    mesh.position.set(x, 0.09, z); mesh.renderOrder = 4; mesh.frustumCulled = false; mesh.scale.set(0.01, 1, 0.01); this.scene.add(mesh);
    let t = 0;
    this.items.push({ update: (dt) => {
      t += dt; const go = Math.min(1, t / 0.25), r = radius * (1 - Math.pow(1 - go, 3));
      mesh.scale.set(Math.max(0.01, r), 1, Math.max(0.01, r)); mat.uniforms.uT.value = -t * 5; mat.uniforms.uA.value = alpha * go * Math.min(1, Math.max(0, dur - t) / 0.35);
      if (t < dur) return true;
      this.scene.remove(mesh); mat.dispose(); return false;
    } });
  }
  /** (2.49.0) Arrows out of the sky over a wide field, in their hundreds, and they stay where they strike until it is done. */
  arrowField({ x, z, radius = 16, inner = 2.5, n = 260, over = 1.6, stay = 1.1, color = 0xffe2a0 }) {
    const N = Math.max(60, Math.round(n * Math.min(1, this.quality)));
    if (!this.arrowGeo) {
      this.arrowGeo = [new THREE.CylinderGeometry(0.035, 0.035, 1.5, 5).translate(0, 0.75, 0), new THREE.ConeGeometry(0.12, 0.55, 3, 1).rotateX(Math.PI).translate(0, 1.4, 0)]; // shaft (its head is in the ground), and the feathers
      this.arrowMats = [new THREE.MeshStandardMaterial({ color: 0x8a6238, emissive: 0x3a2008, roughness: 0.8 }), new THREE.MeshStandardMaterial({ color: 0xfff0cc, emissive: 0x9a6420, roughness: 0.8 })];
      for (const m of this.arrowMats) m.userData.shared = true;
    }
    const meshes = this.arrowGeo.map((g, i) => { const m = new THREE.InstancedMesh(g, this.arrowMats[i], N); m.frustumCulled = false; this.scene.add(m); return m; }), d = new THREE.Object3D(), end = over + stay + 0.3;
    const A = Array.from({ length: N }, (_, i) => { const a = Math.random() * 6.283, r = inner + Math.pow(Math.random(), 0.72) * (radius - inner); return { x: x + Math.cos(a) * r, z: z + Math.sin(a) * r, at: (i / N) * over + 0.1 + Math.random() * 0.08, tx: -0.22 + rnd(0.12), tz: -0.3 + rnd(0.12), s: 0.85 + Math.random() * 0.4 }; });
    let t = 0;
    this.items.push({ update: (dt) => {
      t += dt; const sink = Math.max(0, (t - (end - 0.3)) / 0.3);
      A.forEach((s, i) => {
        const k = Math.min(1, (t - s.at) / 0.2), up = k < 0 ? 0 : (1 - k) * 15; // (metres still to fall, along its own line)
        d.position.set(s.x - s.tz * up * 0.6, up - 0.2 - sink * 1.6, s.z + s.tx * up * 0.6); d.rotation.set(s.tx, 0, s.tz); d.scale.setScalar(k < 0 ? 0 : s.s); d.updateMatrix();
        for (const m of meshes) m.setMatrixAt(i, d.matrix);
        if (k >= 0 && !s.go) { s.go = true; if (i % 2 === 0) this.emit({ x: s.x - s.tz * 7, y: 12, z: s.z + s.tx * 7, n: 1, frame: F.SPARK, color: 0xfff6dc, color2: color, size: 0.5, size1: 0.4, life: 0.24, vx: s.tz * 34, vy: -56, vz: -s.tx * 34, speed: 0, stretch: 9, always: true }); }
        if (k >= 1 && !s.hit) { s.hit = true; this.emit({ x: s.x, y: 0.15, z: s.z, n: 2, frame: F.SPARK, color: 0xfff6dc, color2: color, size: 0.26, life: 0.3, speed: 3.5, up: 3.5, grav: 12, stretch: 1.6 }); if (i % 3 === 0) this.emit({ x: s.x, y: 0.2, z: s.z, n: 1, frame: F.SMOKE, smoke: true, color: 0xa8906a, alpha: 0.35, size: 0.5, size1: 1.2, life: 0.5, up: 0.5, speed: 0.6 }); }
      });
      for (const m of meshes) m.instanceMatrix.needsUpdate = true;
      if (t < end) return true;
      for (const m of meshes) { this.scene.remove(m); m.dispose(); } return false;
    } });
  }
  /** A storm at a point for a while: streaks spinning round it, drawn inward, leaves and arrows in it. */
  cyclone({ x, z, radius = 5, dur = 4, color = 0xc8ffe8 }) {
    const base = this.h(x, z), few = Math.min(1, radius / 4);
    if (radius >= 2.5) this.airPool({ x, z, radius: radius * 1.05, dur }); // (2.49.0) turning air, not a green plate. // (2.37.0) a little one (on each enemy he pins) is a turn of air, no seal
    let t = 0;
    this.items.push({ update: (dt) => {
      t += dt;
      const n = 14 * dt * 60 * this.quality * 0.35 * few * few;
      for (let i = 0; i < n; i++) {
        const a = Math.random() * Math.PI * 2, r = radius * (0.25 + Math.random() * 0.8), hgt = Math.random() * 4.5;
        const px = x + Math.cos(a) * r * (0.4 + hgt / 7), pz = z + Math.sin(a) * r * (0.4 + hgt / 7);
        this.emit({ x: px, y: base + hgt, z: pz, n: 1, frame: Math.random() < 0.15 ? F.LEAF : F.WISP, color, size: Math.random() < 0.15 ? 0.3 : 0.6, life: 0.7, stretch: 1.5, swirl: 9, pull: 1.2, cx: x, cz: z, vx: -Math.sin(a) * 9, vz: Math.cos(a) * 9, up: 1.5, always: true });
      }
      return t < dur;
    } });
  }

  /**
   * (2.15.2) The Crimson Fiend's Inferno. Ko Ko: "better VFX for the Berserker's Inferno". It was one orange ring as it
   * began. Now a whirl of fire that goes where you go: a burning ring on the ground at its edge, flame tongues streaming
   * round and up it (leaning with the spin), embers flung off, and a dark-red heart at your feet. `follow` gives the
   * centre each frame; it fades out over its last half second.
   */
  firestorm({ x, z, radius = 5.6, dur = 4, follow = null }) {
    const at = () => (follow && follow()) || { x, z };
    const q = Math.max(0.35, this.quality);
    this.decal({ x, z, kind: 'rune', size: radius * 2.15, color: 0xff4a1a, dur, spin: 3.2, alpha: 0.55, follow });
    this.decal({ x, z, kind: 'scorch', size: radius * 1.2, color: 0x5a0a04, dur, spin: -1.5, alpha: 0.5, additive: false, follow });
    let t = 0, spin = 0;
    this.items.push({ update: (dt) => {
      t += dt; spin += dt * 7;
      const c = at(), base = this.h(c.x, c.z), fade = Math.min(1, (dur - t) / 0.5);
      // the edge: flame tongues standing round the rim, turning
      const nRim = Math.round(5 * q * fade);
      for (let i = 0; i < nRim; i++) {
        const a = spin + (i / Math.max(1, nRim)) * Math.PI * 2 + Math.random() * 0.4, r = radius * (0.88 + Math.random() * 0.14);
        this.emit({ x: c.x + Math.cos(a) * r, y: base + 0.3, z: c.z + Math.sin(a) * r, n: 1, frame: F.FLAME, color: 0xffc050, color2: 0xff2a08, size: 1.1, size1: 0.25, life: 0.45, speed: 0.3, up: 4.5 + Math.random() * 2, stretch: 1.4 });
      }
      // the whirl: wisps of fire streaming round and up, pulled in as they rise
      const nW = Math.round(9 * q * fade);
      for (let i = 0; i < nW; i++) {
        const a = Math.random() * Math.PI * 2, hgt = Math.random() * 3.2, r = radius * (0.3 + Math.random() * 0.65) * (1 - hgt / 9);
        this.emit({ x: c.x + Math.cos(a) * r, y: base + 0.4 + hgt, z: c.z + Math.sin(a) * r, n: 1, frame: Math.random() < 0.6 ? F.FLAME : F.WISP, color: Math.random() < 0.5 ? 0xff7a2a : 0xffd27a, color2: 0x8a0a04, size: 0.7, size1: 0.15, life: 0.5, stretch: 1.8, swirl: 11, pull: 1.4, cx: c.x, cz: c.z, vx: -Math.sin(a) * 9, vz: Math.cos(a) * 9, up: 1.5 });
      }
      // embers flung off the rim
      if (Math.random() < 0.6 * q * fade) { const a = Math.random() * Math.PI * 2; this.emit({ x: c.x + Math.cos(a) * radius, y: base + 1, z: c.z + Math.sin(a) * radius, n: 2, frame: F.EMBER, color: 0xffd27a, color2: 0xff5a10, size: 0.18, life: 0.9, speed: 5, up: 4, grav: 6 }); }
      return t < dur;
    } });
  }

  /** A dome of light round a point (Hold the Line, Judgment). */
  dome({ x, z, radius = 8, dur = 5, color = 0xffd36a, follow = null, bright = 1, tall = 0.6 }) {
    const mat = softMat({
      uniforms: { uCol: { value: new THREE.Color(color) }, uA: { value: 0 }, uT: { value: 0 } },
      vertexShader: `${UP}
varying vec3 vN; varying vec3 vV; varying vec2 vUv; void main() { vUv = uv; vec4 w = modelMatrix * vec4(position, 1.0); w.y += awUp(modelMatrix[3].xz); vec4 mv = viewMatrix * w; vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`,
      fragmentShader: `uniform vec3 uCol; uniform float uA; uniform float uT; varying vec3 vN; varying vec3 vV; varying vec2 vUv;
        ${NOISE}
        void main() { float f = pow(clamp(1.0 - abs(dot(vN, vV)), 0.0, 1.0), 3.4) * 0.34; float hex = (step(0.94, fract(vUv.x * 40.0)) + step(0.94, fract(vUv.y * 20.0 - uT * 0.5))) * 0.6; // (2.21.0) a fainter rim and finer lines: it was a bright soap bubble over the whole fight
          float n = noise(vUv * 30.0 + uT); float a = (f * 0.9 + hex * 0.12 * n) * uA; gl_FragColor = vec4(uCol * a, 1.0); }`,
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    });
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), mat);
    mesh.position.set(x, this.h(x, z), z);
    mesh.scale.set(radius, radius * tall, radius);
    this.scene.add(mesh);
    let t = 0;
    this.items.push({ update: (dt) => {
      t += dt;
      if (follow) { const f = follow(); if (f) mesh.position.set(f.x, this.h(f.x, f.z), f.z); }
      mat.uniforms.uT.value = t;
      mat.uniforms.uA.value = bright * Math.min(1, t * 4) * (1 - Math.max(0, (t - (dur - 0.4)) / 0.4));
      if (t < dur) return true;
      this.scene.remove(mesh);
      mesh.geometry.dispose();
      mat.dispose();
      return false;
    } });
  }

  /** A meteor from the sky to (x, z), landing after `delay`. */
  meteor({ x, z, delay = 0.6, radius = 6, color = 0xff8a2a, color2 = 0xff2a10, scale = 1, onLand = null }) {
    const gy = this.h(x, z);
    const sx = x - 9, sy = gy + 22, sz = z - 6;
    const core = new THREE.Mesh(new THREE.IcosahedronGeometry(0.9 * scale, scale > 1.5 ? 4 : 1), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).lerp(new THREE.Color(0xffffff), 0.2) }));
    this.scene.add(core);
    const tail = this.ribbon({ n: 22, width: 1.4 * scale, color, color2, alpha: 1.4 });
    this.decal({ x, z, kind: 'rune', size: radius * 2, color, dur: delay + 0.2, spin: 1.5, alpha: radius > 7 ? 0.3 : 0.8 });
    let t = 0;
    this.items.push({ update: (dt) => {
      t += dt;
      const k = Math.min(1, t / delay);
      const px = lerp(sx, x, k * k), py = lerp(sy, gy + 0.5, k * k), pz = lerp(sz, z, k * k);
      core.position.set(px, py, pz);
      core.rotation.x += dt * 6;
      tail.push(px, py, pz);
      tail.draw(t);
      this.emit({ x: px, y: py, z: pz, n: 2, frame: F.FLAME, color: new THREE.Color(color).lerp(new THREE.Color(0xffffff), 0.3).getHex(), color2, size: 1.2 * scale, size1: 0.3, life: 0.4, speed: 1, always: true });
      if (k < 1) return true;
      this.scene.remove(core);
      core.geometry.dispose();
      core.material.dispose();
      tail.dispose();
      this.impact({ x, z, radius, color, color2 });
      if (onLand) onLand();
      return false;
    } });
  }
  /** A heavy landing: a shockwave, a scorch, rocks and fire or light thrown up. */
  impact({ x, z, radius = 4, color = 0xffb060, color2 = 0xff4a10, kind = 'scorch', dust = true }) {
    const y = this.h(x, z);
    // (1.71.2) Ko Ko: the Bulwark's slams "still look drawn". The two crisp rings that spread from every impact are gone:
    // a soft swell of light on the ground, and a ring of dust thrown outward along it, in their place
    this.disc({ x, z, r0: 0.4, r1: radius * 1.1, color, dur: 0.45, alpha: 0.5 });
    for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2 + Math.random() * 0.3; this.emit({ x: x + Math.cos(a) * 0.5, y: y + 0.25, z: z + Math.sin(a) * 0.5, n: 1, frame: F.SMOKE, smoke: true, color: 0xb8a888, alpha: 0.45, size: 0.9, size1: 2.2, life: 0.7, speed: radius * 2.2, dir: a, cone: 0.15, up: 0.3, drag: 3 }); }
    this.decal({ x, z, kind, size: radius * 1.9, color: color2, dur: 2.2, alpha: 0.75, additive: kind !== 'scorch' });
    this.emit({ x, y: y + 0.5, z, n: 30, frame: F.SPARK, color: 0xfff0c0, color2: color, size: 0.3, life: 0.6, speed: radius * 3, up: 4, grav: 9, stretch: 1.6, drag: 2 });
    this.emit({ x, y: y + 0.6, z, n: 14, frame: F.FLAME, color, color2, size: 1.2, size1: 0.3, life: 0.6, speed: radius * 1.2, up: 2, grav: -1 });
    if (dust) this.emit({ x, y: y + 0.4, z, n: 10, frame: F.SMOKE, smoke: true, color: 0x6a5a4a, alpha: 0.5, size: 1.4, size1: 3, life: 1.2, speed: radius * 0.8, up: 0.8, drag: 2 });
    this.emit({ x, y: y + radius * 0.62, z, n: 1, frame: F.GLOW, color, size: radius * 1.05, size1: radius * 1.5, life: 0.18, always: true }); // (2.81.0) clear of the ground: a larger one at 1 m was cut off by it, a white pane with a straight edge
  }
  /**
   * (2.47.0) Things that come up out of the ground and curl: a grove's thorns, a wyrm's teeth, a kraken's arms. All three were
   * drawn with the Frostbinder's ice (blue crystals in a wood). One bent, tapering stem, in its maker's colours.
   */
  thorns({ x, z, radius = 1.5, n = 5, dur = 1, kind = 'thorn', big = 1 }) {
    const K = { thorn: { c: 0x5a6a2a, e: 0x1c3a08, h: 1.7, w: 0.9, sway: 0, c1: 0xe0ffb0, c2: 0x4a8a1a, f: F.LEAF }, tooth: { c: 0xf0dcae, e: 0x4a2408, h: 1.5, w: 1.2, sway: 0, c1: 0xfff0c0, c2: 0xff8a2a, f: F.EMBER }, arm: { c: 0x2a7a72, e: 0x06302e, h: 4.4, w: 2.4, sway: 0.3, c1: 0xd0fff4, c2: 0x2a9a8a, f: F.DOT } }[kind];
    if (!this.stemGeo) {
      const g = new THREE.ConeGeometry(0.2, 1, 7, 8).translate(0, 0.5, 0), P = g.attributes.position; // bent toward +x as it rises
      for (let i = 0; i < P.count; i++) { const y = P.getY(i); P.setX(i, P.getX(i) + 0.42 * y * y); }
      g.computeVertexNormals(); this.stemGeo = g; this.stemMats = {};
    }
    const mat = this.stemMats[kind] || (this.stemMats[kind] = new THREE.MeshStandardMaterial({ color: K.c, emissive: K.e, roughness: 0.6, metalness: 0 }));
    mat.userData.shared = true;
    const mesh = new THREE.InstancedMesh(this.stemGeo, mat, n), d = new THREE.Object3D(), stems = [];
    mesh.frustumCulled = false; mesh.castShadow = false;
    for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2 + rnd(0.35), r = radius * (0.55 + (i % 2) * 0.35); stems.push({ x: x + Math.cos(a) * r, z: z + Math.sin(a) * r, a: a + Math.PI + rnd(0.3), s: K.h * big * (0.75 + Math.random() * 0.5), at: i * 0.025 }); } // (they close over the middle)
    this.scene.add(mesh);
    this.decal({ x, z, kind: 'crack', size: radius * 2.4, color: K.c2, dur: dur + 0.4, alpha: 0.45 });
    this.emit({ x, y: 0.4, z, n: 12, frame: K.f, color: K.c1, color2: K.c2, size: 0.36, life: 0.8, speed: radius * 2.6, up: 4, grav: 6, drag: 2, spin: 6 });
    this.emit({ x, y: 0.3, z, n: 5, frame: F.SMOKE, smoke: true, color: 0x7a6a54, alpha: 0.4, size: 0.8, size1: 1.8, life: 0.6, speed: radius, drag: 2 });
    let t = 0;
    this.items.push({ update: (dt) => {
      t += dt;
      stems.forEach((s, i) => {
        const k = Math.max(0, Math.min(1, (t - s.at) / 0.13)), up = 1 + 2.7 * Math.pow(k - 1, 3) + 1.7 * Math.pow(k - 1, 2), end = Math.max(0, Math.min(1, (dur + 0.2 - s.at - t) / 0.22));
        d.position.set(s.x, -0.1, s.z); d.rotation.set(Math.sin(t * 6 + i * 1.7) * K.sway, -s.a, 0, 'YXZ');
        d.scale.set(K.w * big * (0.4 + 0.6 * end), Math.max(0.001, s.s * (k > 0 ? up : 0) * end), K.w * big * (0.4 + 0.6 * end));
        d.updateMatrix(); mesh.setMatrixAt(i, d.matrix);
      });
      mesh.instanceMatrix.needsUpdate = true;
      if (t < dur + 0.25) return true;
      this.scene.remove(mesh); mesh.dispose(); return false; // (the shape and the colours are shared: they stay)
    } });
  }
  /** Ice bursting out of the ground round a point (or along a line: to). */
  iceSpikes({ x, z, radius = 3, n = 9, to = null, dur = 1.2 }) {
    // (2.21.0) Ko Ko, 23 December 2026, of a frame from the trailer: "these are some of the effects i am not a big fan
    // off" and "i didn't like ... the ice effect". Every frost skill threw up a scatter of the frost woods' ice spires,
    // each a dark blue clump of many thin spikes, tilted at random: from the game's camera, a patch of blue thistles that
    // sank back into the ground. Now it is one thing happening: the painted frost flower snaps open on the ground, a
    // flash of cold light, shards thrown outward, and a few tall, pale, glowing crystals standing in a crown (leaning out
    // from the middle; along the line for a lance), which break into shards when they go instead of sinking.
    const sp = getSpire();
    if (sp) this.iceMat = skillIce(sp);
    if (!this.spikeGeo) { this.spikeGeo = new THREE.ConeGeometry(0.28, 1.6, 5).translate(0, 0.8, 0); this.spikeMat = new THREE.MeshStandardMaterial({ color: 0xeaf8ff, emissive: 0x7fd4ff, emissiveIntensity: 0.8, transparent: true, opacity: 0.88, roughness: 0.1, flatShading: true }); } // (only until the model has come)
    const y0 = this.h(x, z), spots = [];
    if (to) {
      const L = Math.hypot(to.x - x, to.z - z) || 1, m = Math.max(3, Math.min(9, Math.round(L / 1.5))), dir = Math.atan2(to.z - z, to.x - x);
      for (let i = 0; i < m; i++) { const k = (i + 0.5) / m, side = i % 2 ? 1 : -1; spots.push({ px: lerp(x, to.x, k) - Math.sin(dir) * side * 0.35, pz: lerp(z, to.z, k) + Math.cos(dir) * side * 0.35, lean: dir + side * 1.1, tilt: 0.34, s: 0.85 + (i % 3) * 0.2, delay: k * 0.22 }); }
      for (let i = 0; i < 3; i++) { const k = (i + 0.5) / 3, px = lerp(x, to.x, k), pz = lerp(z, to.z, k); this.later(k * 0.2, () => this.decal({ x: px, z: pz, kind: 'frost', size: Math.max(2.4, Math.min(5, L * 0.42)), color: 0x7cc4f0, dur: dur + 0.5, fadeIn: 0.07, spin: 0.25, alpha: 0.65, grow: 1.12 })); }
    } else {
      const m = Math.max(4, Math.min(8, Math.round(3 + radius * 0.7)));
      for (let i = 0; i < m; i++) { const a = (i / m) * Math.PI * 2 + rnd(0.2), r = radius * (0.5 + (i % 2) * 0.16); spots.push({ px: x + Math.cos(a) * r, pz: z + Math.sin(a) * r, lean: a, tilt: 0.36, s: (0.75 + (i % 3) * 0.2) * Math.min(1.9, 0.75 + radius * 0.16), delay: 0.03 + (i % 2) * 0.05 }); }
      if (radius >= 2.2) spots.push({ px: x, pz: z, lean: 0, tilt: 0, s: Math.min(2.4, 0.9 + radius * 0.2), delay: 0 }); // the tall one in the middle
      // (the flower is frost on the ground, not a sheet of light: blue, part clear, no larger than the skill's own reach)
      this.decal({ x, z, kind: 'frost', size: Math.min(13, radius * 2.1), color: 0x7cc4f0, dur: dur + 0.6, fadeIn: 0.07, spin: 0.22, alpha: radius > 5 ? 0.5 : 0.7, grow: 1.12 });
      this.ring({ x, z, r0: radius * 0.3, r1: radius * 1.2, color: 0x9fdcff, dur: 0.34, thick: 0.1 });
      this.emit({ x, y: y0 + 0.7, z, n: 1, frame: F.GLOW, color: 0xbfe6ff, color2: 0x4fb4ff, size: Math.min(4, radius * 0.8), size1: Math.min(6, radius * 1.2), life: 0.16, alpha: 0.7, always: true });
      this.emit({ x, y: y0 + 0.5, z, n: Math.round(10 + radius * 5), frame: F.SHARD, color: 0xffffff, color2: 0x9fdcff, size: 0.34, life: 0.6, speed: radius * 3.4, up: 5, grav: 13, stretch: 2.2, drag: 1.5 });
      this.emit({ x, y: y0 + 0.4, z, n: Math.round(6 + radius * 2), frame: F.SNOW, color: 0xffffff, color2: 0xbfe8ff, size: 0.4, life: 1, speed: radius * 1.2, up: 3, drag: 2.2, spread: radius * 0.5 });
    }
    const mesh = new THREE.InstancedMesh(sp ? sp.geometry : this.spikeGeo, sp ? this.iceMat : this.spikeMat, spots.length);
    const k0 = sp ? 1.5 / sp.size.y : 1, d = new THREE.Object3D();
    d.rotation.order = 'YXZ';
    for (const s of spots) { s.py = this.h(s.px, s.pz); }
    this.scene.add(mesh);
    let t = 0;
    const back = (k) => { const c = 1.9; return 1 + (c + 1) * Math.pow(k - 1, 3) + c * Math.pow(k - 1, 2); }; // up past its height and back: it lands
    this.items.push({ update: (dt) => {
      t += dt;
      spots.forEach((s, i) => {
        const k = Math.max(0, Math.min(1, (t - s.delay) / 0.16));
        const gone = t > dur - 0.12 + s.delay * 0.3;
        const h = gone ? Math.max(0, 1 - (t - (dur - 0.12 + s.delay * 0.3)) / 0.09) : back(k);
        d.position.set(s.px, s.py - 0.15, s.pz);
        d.rotation.set(0, Math.PI / 2 - s.lean, -s.tilt); // (leaning along `lean`)
        d.scale.set(s.s * k0 * 0.62 * (gone ? h : 1), s.s * k0 * 1.5 * (k > 0 ? h : 0), s.s * k0 * 0.62 * (gone ? h : 1)); // (taller and slimmer than the woods' own: a crystal, not a clump)
        d.updateMatrix();
        mesh.setMatrixAt(i, d.matrix);
        if (k > 0 && !s.up) { s.up = true; this.emit({ x: s.px, y: s.py + 0.4, z: s.pz, n: 3, frame: F.STAR, color: 0xffffff, color2: 0x9fdcff, size: 0.5, size1: 0.1, life: 0.35, speed: 1.5, up: 4, spin: 5, always: true }); }
        if (gone && !s.broke) { s.broke = true; this.emit({ x: s.px, y: s.py + s.s * 0.9, z: s.pz, n: 7, frame: F.SHARD, color: 0xffffff, color2: 0x9fdcff, size: 0.3, life: 0.5, speed: 4, up: 3, grav: 12, stretch: 1.8 }); this.emit({ x: s.px, y: s.py + s.s * 0.8, z: s.pz, n: 1, frame: F.GLOW, color: 0xcfeeff, color2: 0x5fc0ff, size: 1.3, size1: 2, life: 0.14 }); }
      });
      mesh.instanceMatrix.needsUpdate = true;
      if (t < dur + 0.25) return true;
      this.scene.remove(mesh);
      mesh.dispose(); // (both materials are shared: they stay)
      return false;
    } });
  }
  /** Melting into the shadow (or rising out of it): an ink pool, tendrils, smoke. */
  inkPool({ x, z, dur = 1.2, radius = 1.6, follow = null }) {
    const it = this.decal({ x, z, kind: 'ink', size: radius * 2.4, color: 0x2a0a40, dur, swirl: 3, spin: 1.2, alpha: 1, additive: false, follow });
    this.decal({ x, z, kind: 'ink', size: radius * 2.0, color: 0x9a6aff, dur: Math.min(dur, 1), swirl: -3, spin: -2, alpha: 0.55, follow });
    this.emit({ x, y: this.h(x, z) + 0.3, z, n: 16, frame: F.SMOKE, smoke: true, color: 0x120818, alpha: 0.8, size: 0.8, size1: 1.6, life: 0.9, speed: 1.5, up: 1.6, drag: 1.5 });
    this.emit({ x, y: this.h(x, z) + 0.5, z, n: 12, frame: F.WISP, color: 0xb28cff, size: 0.5, life: 0.7, speed: 2, up: 2.5, stretch: 1.5, drag: 1 });
    return it;
  }

  update(dt) {
    this.time += dt;
    if (!(dt >= 0) || !Number.isFinite(dt)) dt = 0;
    // (1.14.2) one effect that throws used to stop every effect, leaving rings frozen on the
    // ground for good; now only that one goes.
    if (this.items.length) {
      // (1.16.4) effects started by an effect as it runs (a dragon's burst, a ring, a delayed dragonlet) go into a fresh
      // list: filtering in place lost them, their meshes left on the ground for good (the rings that never faded)
      const cur = this.items;
      this.items = []; this.wells = 0;
      const keep = [];
      for (const it of cur) {
        try { if (it.update(dt)) keep.push(it); } catch (e) {
          if (!this.warned) { this.warned = true; console.warn('[vfx] an effect failed and was dropped', e); }
        }
      }
      this.items = keep.concat(this.items);
    }
    this.glow.update(dt);
    this.smoke.update(dt);
  }
  /** (1.14.2) Clears every effect (a new map). */
  reset() {
    this.items = []; this.wells = 0;
    for (const c of [...this.root.children]) {
      this.root.remove(c);
      c.traverse?.((o) => { if (o.material && !o.material.isShared) { for (const m of [].concat(o.material)) if (m.type === 'ShaderMaterial') m.dispose(); } });
    }
    for (const sp of [this.glow, this.smoke]) sp.ps.length = 0;
  }
}
