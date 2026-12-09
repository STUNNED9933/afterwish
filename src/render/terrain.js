// (1.8) Hills. Every map's ground rolls a little: drawn only. The game underneath is the same flat field it
// always was (sim/), so where you can walk, what hits you and where an attack lands never change; only the picture
// rises and falls. Research notes: docs/design/elevation.md.
//
// How: one height field per map (a grid of heights a metre apart, over a fixed 256 m square), kept here for the
// camera, the mouse and the bars over heads, and uploaded once as a small texture. Every built-in material's
// vertex shader lifts each vertex by the height under it (three's project_vertex and worldpos_vertex chunks,
// patched once at start-up), so the hero, foes, trees, houses, shadows, spells and the warnings on the ground
// all ride the land together, with nothing to keep in step by hand. The ground's own shading follows the slope.
//
// What stays flat: the middle of every town, around portals, Waygates and waystones, under houses, by water,
// and every arena, rift, keep and sky map. Players can turn hills off (Settings: Hills).
import * as THREE from 'three';

export const T_SIZE = 256; // texels (one a metre)
export const T_HALF = 128; // the field covers -128..128 m on x and z (every map fits; outside it is flat)

const field = new Float32Array(T_SIZE * T_SIZE);
const half = new Uint16Array(T_SIZE * T_SIZE);
export const heightTex = new THREE.DataTexture(half, T_SIZE, T_SIZE, THREE.RedFormat, THREE.HalfFloatType);
heightTex.magFilter = THREE.LinearFilter;
heightTex.minFilter = THREE.LinearFilter;
heightTex.wrapS = heightTex.wrapT = THREE.ClampToEdgeWrapping;
heightTex.generateMipmaps = false;
heightTex.needsUpdate = true;
heightTex.clone = () => heightTex; // every material shares this one (three clones uniform values per material)

let on = true;
let scale = 0.6; // (1.8.5) 'gentle' (the default) or 1 ('full'): Settings › Hills

/** Height of the drawn land at (x, z): bilinear, the same as the GPU's sampling. */
export function heightAt(x, z) {
  if (!on) return 0;
  const fx = x + T_HALF - 0.5, fz = z + T_HALF - 0.5;
  let i = Math.floor(fx), j = Math.floor(fz);
  const tx = fx - i, tz = fz - j;
  const at = (a, b) => field[Math.max(0, Math.min(T_SIZE - 1, b)) * T_SIZE + Math.max(0, Math.min(T_SIZE - 1, a))];
  return (at(i, j) * (1 - tx) + at(i + 1, j) * tx) * (1 - tz) + (at(i, j + 1) * (1 - tx) + at(i + 1, j + 1) * tx) * tz;
}

// GLSL: the same sampling (texel centres at whole metres + 0.5)
const GLSL = /* glsl */ `
#define AW_TERRAIN
uniform sampler2D awHeight;
float awLift(vec2 p) {
  vec2 uv = (p + ${T_HALF.toFixed(1)}) / ${T_SIZE.toFixed(1)};
  return texture2D(awHeight, uv).r;
}
// (1.52.1) a body rides the land as one piece: lifted by the height under its feet (awAnchor), not vertex by vertex
#ifdef AW_ANCHOR
uniform vec2 awAnchor;
#define AW_AT(p) awAnchor
#else
#define AW_AT(p) p
#endif
`;

/**
 * (1.52.1) Ko Ko: "bug with enemy models (become stretched) when walking on elevated ground". Every vertex was lifted
 * by the land under that vertex, so a body standing across a steep edge was pulled apart: its near side on the high
 * ground, its far side on the low. Everything under `root` (the body, what it holds, what it wears) is now lifted by
 * the land under one point, `ref.value` (a Vector2 the owner keeps at the body's feet): it stands as it was made.
 * Safe to call again and again: only what is new under the root is touched. A material another body already owns is
 * copied first. The mark is a plain property and the define lives in the hook, so a later .clone() of one of these
 * materials (which three gives no hook) falls back cleanly to the old way.
 */
export function anchorLift(root, ref) {
  root.traverse((o) => {
    if (!(o.isMesh || o.isPoints || o.isLine) || !o.material) return;
    const one = (m) => {
      if (!m || m.isShaderMaterial || m.isSpriteMaterial || m.awAnchorRef === ref) return m;
      if (m.awAnchorRef) { const c = m.clone(); c.onBeforeCompile = m.awPlain || c.onBeforeCompile; if (m.awPlainKey) c.customProgramCacheKey = m.awPlainKey; m = c; }
      const prev = Object.prototype.hasOwnProperty.call(m, 'onBeforeCompile') ? m.onBeforeCompile : null;
      const prevKey = Object.prototype.hasOwnProperty.call(m, 'customProgramCacheKey') ? m.customProgramCacheKey : null;
      m.awPlain = prev || undefined; m.awPlainKey = prevKey || undefined;
      m.awAnchorRef = ref;
      m.onBeforeCompile = (sh, r) => {
        if (prev) prev(sh, r);
        sh.uniforms.awAnchor = ref;
        sh.vertexShader = '#define AW_ANCHOR\n' + sh.vertexShader;
      };
      m.customProgramCacheKey = () => (prevKey ? prevKey() : 'plain') + '|aw-anchor';
      m.needsUpdate = true;
      return m;
    };
    o.material = Array.isArray(o.material) ? o.material.map(one) : one(o.material);
  });
}

let installed = false;
/** Patch three's shaders once, before anything is drawn. */
export function installTerrain() {
  if (installed) return;
  installed = true;
  const C = THREE.ShaderChunk;
  C.project_vertex = C.project_vertex.replace(
    'mvPosition = modelViewMatrix * mvPosition;',
    `#ifdef AW_TERRAIN
#ifndef AW_NOLIFT
  vec4 awW = modelMatrix * mvPosition;
  awW.y += awLift(AW_AT(awW.xz));
  mvPosition = viewMatrix * awW;
#else
  mvPosition = modelViewMatrix * mvPosition;
#endif
#else
  mvPosition = modelViewMatrix * mvPosition;
#endif`,
  );
  C.worldpos_vertex = C.worldpos_vertex.replace(
    'worldPosition = modelMatrix * worldPosition;',
    `worldPosition = modelMatrix * worldPosition;
#if defined(AW_TERRAIN) && !defined(AW_NOLIFT)
  worldPosition.y += awLift(AW_AT(worldPosition.xz));
#endif`,
  );
  // the ground leans with the land, so hills are lit and shadowed like hills
  C.beginnormal_vertex = C.beginnormal_vertex.replace(
    'vec3 objectNormal = vec3( normal );',
    `vec3 objectNormal = vec3( normal );
#if defined(AW_TERRAIN) && defined(AW_GROUND)
  {
    vec2 awP = (modelMatrix * vec4(position, 1.0)).xz;
    float awDx = awLift(awP + vec2(1.0, 0.0)) - awLift(awP - vec2(1.0, 0.0));
    float awDz = awLift(awP + vec2(0.0, 1.0)) - awLift(awP - vec2(0.0, 1.0));
    objectNormal = normalize(vec3(-awDx * 0.9, 1.0, -awDz * 0.9)); // a little steeper than it is: from above, slopes read by their light
  }
#endif`,
  );
  for (const k of ['basic', 'lambert', 'phong', 'standard', 'physical', 'toon', 'matcap', 'points', 'dashed', 'depth', 'distanceRGBA', 'normal', 'shadow']) {
    const S = THREE.ShaderLib[k];
    if (!S || S.vertexShader.includes('AW_TERRAIN')) continue;
    S.vertexShader = GLSL + S.vertexShader;
    S.uniforms.awHeight = { value: heightTex };
  }
}

// --- the land's shape ----------------------------------------------------------------------------------------

/** Metres of rise for each look (0: flat). */
const AMP = {
  town: 1.2, forest: 2.4, meadow: 1.8, swamp: 0.7, ash: 2.0, keep: 0.8, frost: 2.8, desert: 2.6, fungal: 1.8, storm: 3.0,
  volcano: 2.4, astral: 0, deepash: 1.4, drowned: 0.8, rootdeep: 1.5, choir: 0, caelum: 0, pale: 0, seam: 0, quiet: 0, shattered: 1.8, glass: 1.0,
  // (1.22) Lacuna's: a gentle glade, flat fields, a rolling moor, a ridge, the rest by what they are
  dawnglade: 1.6, farmland: 0.9, moor: 3.2, autumn: 2.8, bluehour: 1.2, regrowth: 1.8, wintercamp: 2.2, aurora: 1.4, velvet: 0, sunkenlib: 0.9, sepia: 0, loosen: 0.6, radiance: 0,
};
/** How the land rolls: 'roll' (round hills), 'ridge' (sharp crests: cliffs, passes), 'dune' (one steep face). */
const SHAPE = { storm: 'ridge', frost: 'ridge', volcano: 'ridge', ash: 'ridge', desert: 'dune', autumn: 'ridge', wintercamp: 'ridge' };

const smooth = (a, b, x) => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
function hashStr(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

/**
 * Shape the land for a map: rolling waves (a handful of long ones and a few shorter), flattened where things stand.
 * look: the map's look (biomes.js lookOf). pools: [{ x, z, r }] (the water). Returns the peak height.
 */
export function shapeTerrain(map, look, pools = []) {
  field.fill(0);
  let amp = AMP[look] ?? 1.2;
  if (!map || map.wishkeep || map.id === 'rift' || map.id === 'delve' || map.id === 'ring' || map.deep || map.caelum) amp = look === 'deepash' || look === 'drowned' || look === 'rootdeep' ? amp : 0;
  if (map && map.verge) amp = 0.8;
  if (map && map.bossOnly) amp *= 0.5; // a boss's ground: gentle, so its warnings read cleanly
  if (map && map.hills) amp *= map.hills; // (a map's own say: Cairnfold is hills by name)
  amp *= scale;
  if (!on || !(amp > 0)) return upload(), 0;
  // waves: long, slow swells and a few shorter ripples, each its own way
  let s = hashStr((map && map.id) || 'x');
  const rnd = () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
  const waves = [];
  for (let k = 0; k < 7; k++) {
    // (1.8.5) long swells; the shorter ripples are fewer, longer and fainter than they were (walking over many small
    // bumps is what makes a moving camera feel seasick)
    const len = k < 3 ? 38 + rnd() * 26 : 26 + rnd() * 12; // wavelength, metres
    const a = rnd() * Math.PI * 2;
    waves.push({ dx: Math.cos(a) * (Math.PI * 2) / len, dz: Math.sin(a) * (Math.PI * 2) / len, ph: rnd() * Math.PI * 2, w: k < 3 ? 1 : 0.15 });
  }
  const wsum = waves.reduce((t, w) => t + w.w, 0);
  const shape = SHAPE[look] || 'roll';
  // what must stand on flat ground: (x, z, r: flat out to here, then rising over `soft` more)
  const flat = [];
  const R = (map && map.radius) || 40;
  const soft = Math.max(1, amp / 1.6); // taller land eases down over longer (never a wall at a portal or a house)
  for (const p of (map && map.portals) || []) flat.push([p.x, p.z, 4, 6]);
  if (map && map.waygate) flat.push([map.waygate.x, map.waygate.z, 4, 6]);
  for (const w of (map && map.waystones) || []) flat.push([w.x, w.z, 2.5, 4]);
  for (const c of (map && map.crossings) || []) flat.push([c.x, c.z, 3, 5]);
  for (const o of (map && map.obstacles) || []) {
    if (o.kind === 'house') flat.push([o.x, o.z, (o.r || 3.4) + 1, 4]);
    else if (o.kind === 'tower' || o.kind === 'well' || o.kind === 'ring' || o.kind === 'crack' || o.kind === 'tellingglass' || o.kind === 'board') flat.push([o.x, o.z, (o.r || 1) + 1.5, 3.5]);
    else if (o.kind === 'chest' || o.kind === 'npc' || o.kind === 'sign' || o.kind === 'shrine') flat.push([o.x, o.z, 1.2, 2.5]);
  }
  for (const p of pools) flat.push([p.x, p.z, (p.r || 3) + 0.5, 4]);
  const townFlat = map && map.theme === 'town' ? 19 : 0; // the town's square and its houses
  const centreFlat = map && map.bossOnly ? R * 0.45 : 0;
  // the open land, before anything is levelled: rolling swells, the square and an arena's middle at 0
  const raw = (x, z) => {
    const d = Math.hypot(x, z);
    let h = 0;
    for (const w of waves) {
      const v = Math.sin(x * w.dx + z * w.dz + w.ph);
      // ridges fold the long swells into smooth crests; dunes lean them, a long back and a steep face
      h += w.w * (w.w === 1 && shape === 'ridge' ? 1 - 2 * v * v : w.w === 1 && shape === 'dune' ? v + 0.3 * Math.sin(2 * (x * w.dx + z * w.dz + w.ph)) : v);
    }
    h = ((h / wsum) * 1.6 + 0.35) * amp; // about -1..1 times amp, more hill than hollow
    if (townFlat) h *= smooth(townFlat, townFlat + 7 * soft, d);
    if (centreFlat) h *= smooth(centreFlat, centreFlat + 8 * soft, d);
    return h;
  };
  // each thing that must stand level gets a terrace at the height of the land where it is (not a pit or a mound)
  for (const f of flat) f[4] = raw(f[0], f[1]);
  for (let j = 0; j < T_SIZE; j++) {
    const z = j - T_HALF + 0.5;
    for (let i = 0; i < T_SIZE; i++) {
      const x = i - T_HALF + 0.5;
      const d = Math.hypot(x, z);
      if (d > R + 60) continue; // far past the edge: flat (and nobody sees it)
      let h = raw(x, z);
      // near several at once: toward their weighted level, as strongly as the nearest asks (no steps between them)
      let ws = 0, wt = 0, kmax = 0;
      for (const f of flat) {
        const dd = Math.hypot(x - f[0], z - f[1]), fs = f[3] * soft;
        if (dd >= f[2] + fs) continue;
        const k = 1 - smooth(f[2], f[2] + fs, dd);
        ws += k;
        wt += k * f[4];
        if (k > kmax) kmax = k;
      }
      if (ws > 0) h += (wt / ws - h) * kmax;
      // past the edge of what you can walk, the land rises a little more: the map sits in a shallow bowl
      const rim = smooth(R - 2, R + 16, d) * amp * 0.8;
      // and far out it settles back down to nothing (the field's own edge)
      field[j * T_SIZE + i] = (h + rim) * (1 - smooth(R + 35, R + 58, d));
    }
  }
  return upload();
}

function upload() {
  let peak = 0;
  for (let k = 0; k < field.length; k++) {
    half[k] = THREE.DataUtils.toHalfFloat(field[k]);
    if (field[k] > peak) peak = field[k];
  }
  heightTex.needsUpdate = true;
  return peak;
}

/**
 * Hills (Settings): 'gentle' (the default), 'full' or 'off' (true and false, from before 1.8.5, are 'gentle' and
 * 'off'). Off: the field is all zero until the next map.
 */
export function setHills(v) {
  const mode = v === true ? 'gentle' : v === false || v == null ? (v == null ? 'gentle' : 'off') : v;
  on = mode !== 'off';
  scale = mode === 'full' ? 1 : 0.6;
  if (!on) {
    field.fill(0);
    upload();
  }
}
export function hillsOn() {
  return on;
}

/**
 * (1.8.5) The lie of the land round (x, z): the height averaged over a wide circle, so the camera rises and falls
 * with the hills, never with each bump under your feet.
 */
export function heightAround(x, z, r = 10) {
  if (!on) return 0;
  let t = heightAt(x, z) * 2, n = 2;
  for (let k = 0; k < 12; k++) {
    const a = (k / 12) * Math.PI * 2;
    t += heightAt(x + Math.cos(a) * r, z + Math.sin(a) * r) + heightAt(x + Math.cos(a) * r * 0.5, z + Math.sin(a) * r * 0.5);
    n += 2;
  }
  return t / n;
}

/**
 * The ground to lift: a disc of radius r, a grid a metre and a bit apart (fine enough that the warnings painted on
 * it never sink into a hollow between its corners). Its material gets AW_GROUND (slope shading).
 */
export function groundGeometry(r, step = 1.25) {
  const n = Math.ceil((2 * r) / step);
  const pos = [], uv = [], idx = [];
  const id = new Int32Array((n + 1) * (n + 1)).fill(-1);
  for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) {
    const x = -r + i * step, z = -r + j * step;
    if (Math.hypot(x, z) > r + step * 1.5) continue;
    id[j * (n + 1) + i] = pos.length / 3;
    pos.push(x, 0, z);
    uv.push(i / n, 1 - j / n);
  }
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const a = id[j * (n + 1) + i], b = id[j * (n + 1) + i + 1], c = id[(j + 1) * (n + 1) + i], d = id[(j + 1) * (n + 1) + i + 1];
    if (a < 0 || b < 0 || c < 0 || d < 0) continue;
    idx.push(a, c, b, b, c, d);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(new Array(pos.length).fill(0).map((_, k) => (k % 3 === 1 ? 1 : 0)), 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}
