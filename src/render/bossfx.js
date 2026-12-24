// (2.39.0) What the bosses' dances look like as they land (sim/dance.js `danceBlow`): each boss's blows in its own stuff, and drawn whole while your own
// effects stand back (vfx.js SOFT).
import * as THREE from 'three';
import { F, SOFT, LAND_VS } from './vfx.js';
import { heightTex } from './terrain.js';
const TAU = Math.PI * 2, rnd = (a, b) => a + Math.random() * (b - a);
/** Each boss's stuff: c (bright), d (deep), the bits it throws, what it leaves on the ground, and whether it is heavy (dust) or light (motes). */
export const STUFF = {
  iron: { c: 0xfff0d0, d: 0xe08a30, bit: F.SPARK, mark: 'crack', dust: 0xb8a890 },
  gold: { c: 0xfff6d0, d: 0xffb020, bit: F.STAR, mark: 'crack', dust: 0xd8c090 },
  spore: { c: 0xe8ffb0, d: 0x7ac030, bit: F.LEAF, mark: 'ink', dust: 0x9aa860 },
  void: { c: 0xf0dcff, d: 0x8a3aff, bit: F.SHARD, mark: 'crack', dust: 0x5a4a80 },
  fire: { c: 0xffe8a0, d: 0xff4a10, bit: F.EMBER, mark: 'scorch', dust: 0x8a6a58 },
  water: { c: 0xe0faff, d: 0x20a0d8, bit: F.DOT, mark: 'frost', dust: 0x88b8c8 },
  frost: { c: 0xffffff, d: 0x70b8ff, bit: F.SHARD, mark: 'frost', dust: 0xc8e0f0 },
  root: { c: 0xe8f0a0, d: 0x7a8a20, bit: F.LEAF, mark: 'crack', dust: 0xa08a60 },
  song: { c: 0xfff0ff, d: 0xe070d0, bit: F.STAR, mark: 'rune', dust: 0xb0a0c0 },
  hush: { c: 0xe8f0ff, d: 0x6a7aa8, bit: F.WISP, mark: 'frost', dust: 0x98a0b8 },
  blood: { c: 0xffd0c0, d: 0xe01830, bit: F.SHARD, mark: 'crack', dust: 0x806060 },
  bone: { c: 0xfffaea, d: 0xc8a878, bit: F.SHARD, mark: 'crack', dust: 0xc8b8a0 },
  stone: { c: 0xf0e4d0, d: 0xa08868, bit: F.SHARD, mark: 'crack', dust: 0xa89880 },
  time: { c: 0xfff4d8, d: 0xd8a24a, bit: F.STAR, mark: 'rune', dust: 0xb8a888 },
  shadow: { c: 0xe0d0ff, d: 0x5a30b0, bit: F.SMOKE, mark: 'ink', dust: 0x403860 },
};
const stuff = (fx) => STUFF[fx] || STUFF.iron;
const wallGeo = () => { const g = new THREE.CylinderGeometry(1, 1, 1, 72, 1, true).translate(0, 0.5, 0), P = g.attributes.position, C = []; for (let i = 0; i < P.count; i++) { const k = 1 - P.getY(i); C.push(k, k, k); } g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); return g; };
const blade = () => new THREE.PlaneGeometry(1, 1, 24, 3).rotateX(-Math.PI / 2).translate(0.5, 0, 0);
/** A cut of light: hottest down its middle, frayed at its edges, running out to a point. uGo: how far along it has been drawn. */
const cutMat = (S) => new THREE.ShaderMaterial({
  uniforms: { uC: { value: new THREE.Color(S.c) }, uD: { value: new THREE.Color(S.d) }, uA: { value: 1 }, uGo: { value: 0 }, uSeed: { value: Math.random() * 40 }, uL: { value: 10 }, awHeight: { value: heightTex } },
  vertexShader: LAND_VS, // (2.45.0) along the land, not through it
  fragmentShader: `uniform vec3 uC, uD; uniform float uA, uGo, uSeed, uL; varying vec2 vUv;
    float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1.0, 0.0)), f.x), mix(h(i + vec2(0.0, 1.0)), h(i + vec2(1.0, 1.0)), f.x), f.y); }
    void main() {
      float x = vUv.x, y = abs(vUv.y - 0.5) * 2.0, w = pow(sin(3.14159 * clamp(x * 0.92 + 0.06, 0.0, 1.0)), 0.45) * smoothstep(1.0, 0.82, x);
      float fray = n(vec2(x * uL * 1.6 + uSeed, vUv.y * 5.0)) * 0.45 + n(vec2(x * uL * 0.5 - uSeed, vUv.y * 2.0)) * 0.3;
      float edge = smoothstep(w, w * 0.25, y + fray * 0.55), core = smoothstep(w * 0.34, 0.0, y + fray * 0.12);
      float on = smoothstep(uGo + 0.02, uGo - 0.12, x);
      vec3 c = uD * edge * 0.85 + uC * core * 1.5;
      gl_FragColor = vec4(c * uA * on, 1.0);
    }`, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
let WALL = null, BLADE = null;
const lit = (color, opacity) => new THREE.MeshBasicMaterial({ color, vertexColors: true, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });

/** A burst out of the ground at a spot. k: how big. */
function erupt(V, S, x, z, k, heavy) {
  V.emit({ x, y: 0.2, z, n: Math.round(5 * k), frame: S.bit, color: S.c, color2: S.d, size: 0.42 * k, size1: 0.08, life: 0.55, speed: 2.6 * k, up: 7 * k, grav: 13, spread: 0.3 * k, spin: 7 });
  if (heavy !== false) V.emit({ x, y: 0.3, z, n: Math.round(2 * k), frame: F.SMOKE, smoke: true, color: S.dust, alpha: 0.42, size: 0.9 * k, size1: 2.4 * k, life: 0.8, speed: 1.4, up: 1.6, drag: 2 });
}
/** R: the renderer; ev: a `danceBlow`; boss: where it stands now (a function), for what goes on turning with it. */
export function bossBlow(R, ev, boss) {
  const V = R.vfx, S = stuff(ev.fx);
  if (!V) return;
  const was = SOFT.boss; SOFT.boss = true;
  try {
    const big = ev.heavy ? 1.35 : 1, ghost = ev.ghost ? 0.7 : 1, c = Math.cos(ev.dir || 0), s = Math.sin(ev.dir || 0);
    if (ev.shape === 'arc') {
      V.arc({ x: ev.x, z: ev.z, y: 1.15, dir: ev.dir, range: ev.range * 1.04, angle: Math.min(TAU, ev.angle + 0.3), color: S.c, color2: S.d, dur: 0.42, width: 0.5, sweep: 0.11, hold: true, tail: 0.8, flip: ev.i % 2 === 1 });
      V.arc({ x: ev.x, z: ev.z, y: 0.6, dir: ev.dir, range: ev.range * 0.8, angle: ev.angle, color: S.d, color2: S.d, dur: 0.3, width: 0.3, sweep: 0.12, glowParts: false });
      for (let i = 0; i < 6; i++) { const a = ev.dir + (i / 5 - 0.5) * ev.angle, r = ev.range * 0.85; V.later(0.02 * i, () => V.emit({ x: ev.x + Math.cos(a) * r, y: 0.7, z: ev.z + Math.sin(a) * r, n: 3, frame: S.bit, color: S.c, color2: S.d, size: 0.34, life: 0.4, speed: 7, dir: a, cone: 0.5, up: 2, grav: 8 })); }
      R.shake = Math.max(R.shake, 0.22 * big);
    } else if (ev.shape === 'circle') {
      const r = ev.radius;
      V.decal({ x: ev.x, z: ev.z, kind: S.mark, size: r * 2.1, color: S.d, dur: 1.6, alpha: 0.9 * ghost });
      V.ring({ x: ev.x, z: ev.z, r0: r * 0.3, r1: r * 1.12, color: S.c, dur: 0.38, thick: 0.13 });
      V.ring({ x: ev.x, z: ev.z, y: 0.6, r0: r * 0.2, r1: r * 0.85, color: S.d, dur: 0.5, thick: 0.1 });
      V.emit({ x: ev.x, y: 1.0, z: ev.z, n: 1, frame: F.GLOW, color: S.c, size: Math.min(5, r), size1: r * 1.3, life: 0.16, alpha: 0.7, always: true });
      const n = Math.round(7 + r * 2); for (let i = 0; i < n; i++) { const a = (i / n) * TAU + rnd(-0.1, 0.1), q = r * rnd(0.55, 0.95); erupt(V, S, ev.x + Math.cos(a) * q, ev.z + Math.sin(a) * q, 0.9 * big * ghost); }
      R.shake = Math.max(R.shake, (r > 5 ? 0.75 : 0.45) * big * ghost);
    } else if (ev.shape === 'ring') {
      const m = (ev.inner + ev.radius) / 2, n = Math.round(14 + m * 1.8);
      for (let i = 0; i < n; i++) { const a = (i / n) * TAU + rnd(-0.08, 0.08), q = rnd(ev.inner + 0.4, Math.min(ev.radius, ev.inner + 7) - 0.4); V.later(rnd(0, 0.08), () => erupt(V, S, ev.x + Math.cos(a) * q, ev.z + Math.sin(a) * q, 1.05, i % 2 === 0)); }
      V.ring({ x: ev.x, z: ev.z, r0: ev.inner, r1: Math.min(ev.radius, ev.inner + 7), color: S.c, dur: 0.4, thick: 0.1 });
      V.ring({ x: ev.x, z: ev.z, r0: ev.inner * 0.98, r1: ev.inner, color: S.d, dur: 0.35, thick: 0.06 });
      R.shake = Math.max(R.shake, 0.4);
    } else if (ev.shape === 'line') {
      const L = ev.length, n = Math.max(4, Math.round(L / 1.5)), w = ev.width;
      streak(R, V, ev.x, ev.z, ev.dir, L, w, S, 0.3, ghost);
      for (let i = 0; i < n; i++) { const k = ((i + 0.5) / n) * L, q = rnd(-0.3, 0.3) * w; V.later(0.012 * i, () => { erupt(V, S, ev.x + c * k - s * q, ev.z + s * k + c * q, Math.min(1.1, 0.45 + w * 0.25) * ghost, i % 2 === 0); }); if (w > 1.2 && i % 2 === 0) V.decal({ x: ev.x + c * k, z: ev.z + s * k, kind: S.mark, size: w * 1.5, color: S.d, dur: 1.1, alpha: 0.75 * ghost }); }
      R.shake = Math.max(R.shake, (w > 2 ? 0.45 : 0.2) * ghost);
    } else if (ev.shape === 'still') {
      // a hush falls over everything: rings coming in to where it stands, and the light going out for a moment
      const p = (boss && boss()) || ev;
      for (let i = 0; i < 3; i++) V.later(i * 0.07, () => V.ring({ x: p.x, z: p.z, r0: 15 - i * 3, r1: 0.6, color: i ? S.d : S.c, dur: 0.5, thick: 0.05 }));
      V.emit({ x: p.x, y: 1.6, z: p.z, n: 1, frame: F.GLOW, color: S.c, size: 7, size1: 1, life: 0.35, alpha: 0.8, always: true });
      R.shake = Math.max(R.shake, 0.12);
    } else if (ev.shape === 'half') {
      // that whole side of the room, all at once
      const side = ev.side || 1, n = 46;
      for (let i = 0; i < n; i++) { const f = rnd(-16, 16), q = side * rnd(0.6, 17); V.later(Math.abs(q) * 0.012, () => erupt(V, S, ev.x + c * f - s * q, ev.z + s * f + c * q, rnd(0.9, 1.5), i % 3 === 0)); }
      streak(R, V, ev.x - c * 18, ev.z - s * 18, ev.dir, 36, 1.1, S, 0.4, 1);
      R.shake = Math.max(R.shake, 0.55);
    } else if (ev.shape === 'wave') {
      WALL ||= wallGeo();
      const m = new THREE.Mesh(WALL, lit(S.d, 0.85)), m2 = new THREE.Mesh(WALL, lit(S.c, 0.9)); m.renderOrder = m2.renderOrder = 9;
      const g = new THREE.Group(); g.add(m, m2); g.position.set(ev.x, V.h(ev.x, ev.z), ev.z); V.scene.add(g);
      let r = ev.inward ? ev.reach : 1.4;
      V.items.push({ update: (dt) => {
        r += (ev.inward ? -1 : 1) * ev.speed * dt;
        const k = ev.inward ? 1 - r / ev.reach : r / ev.reach, fade = ev.inward ? Math.min(1, k * 6 + 0.3) : Math.min(1, (1 - k) * 4), q = Math.max(0.05, r);
        m.scale.set(q, 1.5, q); m2.scale.set(q * 0.985, 0.6, q * 0.985); m.material.opacity = 0.75 * fade; m2.material.opacity = 0.9 * fade;
        const n = Math.max(2, Math.round(q * 0.55));
        const b = SOFT.boss; SOFT.boss = true;
        for (let i = 0; i < n; i++) { const a = Math.random() * TAU; V.emit({ x: ev.x + Math.cos(a) * q, y: 0.35, z: ev.z + Math.sin(a) * q, n: 1, frame: S.bit, color: S.c, color2: S.d, size: 0.34, life: 0.4, speed: 2, dir: a, cone: 0.4, up: 3.4, grav: 8 }); }
        SOFT.boss = b;
        if (ev.inward ? r > 0.3 : r < ev.reach) return true;
        V.scene.remove(g); m.material.dispose(); m2.material.dispose(); return false;
      } });
      R.shake = Math.max(R.shake, 0.18);
    } else if (ev.shape === 'sweep') {
      BLADE ||= blade();
      const g = new THREE.Group(), a = new THREE.Mesh(BLADE, cutMat(S)), up = new THREE.Mesh(BLADE, cutMat(S)); a.scale.set(ev.length, 1, ev.width * 2.2); a.material.uniforms.uGo.value = 1.2; up.material.uniforms.uGo.value = 1.2; a.renderOrder = up.renderOrder = 9;
      up.rotation.x = Math.PI / 2; up.scale.set(ev.length, 1, 1.8); up.position.y = 0.3; g.add(a, up); V.scene.add(g);
      let t = 0;
      V.items.push({ update: (dt) => {
        t += dt;
        const k = Math.min(1, t / ev.over), p = (boss && boss()) || ev, d = ev.dir + ev.turn * k, f = Math.min(1, (1 - k) * 5 + 0.05);
        g.position.set(p.x, V.h(p.x, p.z) + 0.35, p.z); g.rotation.y = -d;
        a.material.uniforms.uA.value = f; up.material.uniforms.uA.value = 0.55 * f; a.material.uniforms.uSeed.value += dt * 9;
        const was2 = SOFT.boss; SOFT.boss = true;
        for (let i = 0; i < 3; i++) { const q = rnd(0.15, 1) * ev.length; V.emit({ x: p.x + Math.cos(d) * q, y: 0.5, z: p.z + Math.sin(d) * q, n: 1, frame: S.bit, color: S.c, color2: S.d, size: 0.3, life: 0.35, speed: 5, dir: d - Math.sign(ev.turn) * 1.57, cone: 0.4, up: 1.5, grav: 6 }); }
        SOFT.boss = was2;
        if (k < 1) return true;
        V.scene.remove(g); for (const m of [a, up]) m.material.dispose(); return false;
      } });
      R.shake = Math.max(R.shake, 0.2);
    }
  } finally { SOFT.boss = was; }
}
/** A long bright cut along the ground, drawn from its start to its end and gone. */
function streak(R, V, x, z, dir, L, w, S, dur, ghost) {
  BLADE ||= blade();
  const a = new THREE.Mesh(BLADE, cutMat(S)), up = new THREE.Mesh(BLADE, cutMat(S)), g = new THREE.Group(); a.renderOrder = up.renderOrder = 9; a.material.uniforms.uL.value = up.material.uniforms.uL.value = L; up.rotation.x = Math.PI / 2; up.position.y = 0.4; g.add(a, up);
  g.position.set(x, V.h(x, z) + 0.25, z); g.rotation.y = -dir; V.scene.add(g);
  let t = 0;
  V.items.push({ update: (dt) => {
    t += dt; const k = Math.min(1, t / dur), go = Math.min(1.2, t / 0.06), f = (1 - k) * (1 - k * k) * ghost;
    for (const m of [a, up]) { m.material.uniforms.uGo.value = go; m.material.uniforms.uA.value = (m === up ? 0.6 : 1.1) * f; }
    a.scale.set(L, 1, w * (1.9 - 0.9 * k)); up.scale.set(L, 1, Math.min(2.6, w * 0.8) * (1 - 0.5 * k));
    if (k < 1) return true;
    V.scene.remove(g); a.material.dispose(); up.material.dispose(); return false;
  } });
}
/** As it gathers itself: motes of its stuff drawn in to the body. */
export function bossGather(R, x, z, fx, secs) {
  const V = R.vfx, S = stuff(fx); if (!V) return;
  const was = SOFT.boss; SOFT.boss = true;
  try { for (let i = 0; i < 10; i++) { const a = Math.random() * TAU, r = rnd(2.4, 4.5), life = Math.min(0.7, secs); V.emit({ x: x + Math.cos(a) * r, y: rnd(0.4, 2.8), z: z + Math.sin(a) * r, n: 1, frame: F.DOT, color: S.d, color2: S.c, size: 0.26, size1: 0.1, life, vx: (-Math.cos(a) * r) / life * 0.9, vz: (-Math.sin(a) * r) / life * 0.9, fadeIn: 0.3 }); } } finally { SOFT.boss = was; }
}
