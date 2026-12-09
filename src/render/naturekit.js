// (1.64) The nature kit: trees, rocks and plants from a free pack (Quaternius's Stylized Nature MegaKit, CC0: ASSETS.md),
// standing in for the shapes the game drew in code. Ko Ko, 9 December 2026: "Can you find and use free tree and other
// terrain models from online. Please replace all drawn objects. Make the maps feel well modeled."
//
// One file holds every model (models/nature_kit.glb, tools/models/nature-kit.mjs), without pictures. The game colours
// each plant by its land, as it always has (biomes.js: a forest's green, the ash lands' grey, snow on a pine), so a
// model arrives as shape only: bark and stone bring their grain as light and dark (nature/*.webp), leaves their cut-out
// outline, and the colour is painted on here, per vertex, from the same options the drawn species took.
// Until the kit has arrived, and for every species it has no model for, the drawn one stands (species.js).
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';

const KIT = { ready: false, models: new Map(), tex: {} };
const TEX = { bark_normal: 1, bark_dead: 1, bark_twisted: 1, rocks: 0, plants: 0, leaf_normal: 0, leaf_pine: 0, leaf_twisted: 0, flowers: 0, mushrooms: 0 }; // 1: tiled
/** Which picture each of the pack's materials uses. */
export const KIT_TEX = { Bark_NormalTree: 'bark_normal', Bark_DeadTree: 'bark_dead', Bark_TwistedTree: 'bark_twisted', Rocks: 'rocks', Leaves: 'plants', Leaves_NormalTree: 'leaf_normal', Leaves_Pine: 'leaf_pine', Leaves_TwistedTree: 'leaf_twisted', Flowers: 'flowers', Mushrooms: 'mushrooms', Grass: 'grass' };
/** (1.69) Models made for this world: models/t_<id>.glb. The ones whose material glows a little by itself. */
export const MADE = ['crystal', 'mushroom', 'ruinwall', 'standingstone', 'basalt', 'obsidian', 'stump', 'log', 'icespire', 'cactus', 'palm', 'pillar', 'totem', 'tombstone', 'cairn'];
export const MADE_GLOW = { Made_crystal: 0.45, Made_icespire: 0.25, Made_obsidian: 0.12, Made_mushroom: 0.18 };
/** The cut-outs (leaves, fronds, petals): drawn from both sides, lit as one soft mass. */
export const KIT_LEAFY = new Set(['Leaves', 'Leaves_NormalTree', 'Leaves_Pine', 'Leaves_TwistedTree', 'Flowers', 'Grass']);

const f32 = (attr, n) => { const a = new Float32Array(attr.count * n); for (let i = 0; i < attr.count; i++) { a[i * n] = attr.getX(i); a[i * n + 1] = attr.getY(i); if (n > 2) a[i * n + 2] = attr.getZ(i); } return new THREE.BufferAttribute(a, n); };

let loading = null;
/** Resolves true once the kit is in (false if it cannot load: the drawn species stay). Safe to call again. */
export function loadKit() {
  if (loading) return loading;
  if (typeof location === 'undefined' || location.protocol === 'file:') return (loading = Promise.resolve(false));
  const loader = new GLTFLoader(); loader.setMeshoptDecoder(MeshoptDecoder);
  const tl = new THREE.TextureLoader();
  const texes = Object.keys(TEX).map((k) => tl.loadAsync(`nature/${k}.webp`).then((t) => {
    t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; t.anisotropy = 4;
    if (TEX[k]) t.wrapS = t.wrapT = THREE.RepeatWrapping;
    KIT.tex[k] = t;
  }));
  // (1.69) and the shapes made for this world (Tripo: ASSETS.md), each a model with its own painting: the ones the
  // pack has nothing like. A missing one is simply not there: its drawn shape stays.
  const made = MADE.map((id) => loader.loadAsync(`models/t_${id}.glb`).then((g) => [id, g], () => [id, null]));
  loading = Promise.all([loader.loadAsync('models/nature_kit.glb'), Promise.all(made), ...texes]).then(([gltf, madeList]) => {
    gltf.scene.updateMatrixWorld(true);
    for (const node of gltf.scene.children) {
      const parts = [];
      node.traverse((o) => {
        if (!o.isMesh) return;
        // out of the file's packed numbers into plain ones, in the model's own place and size
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', f32(o.geometry.attributes.position, 3));
        if (o.geometry.attributes.normal) g.setAttribute('normal', f32(o.geometry.attributes.normal, 3));
        if (o.geometry.attributes.uv) g.setAttribute('uv', f32(o.geometry.attributes.uv, 2));
        if (o.geometry.index) g.setIndex(o.geometry.index.clone());
        g.applyMatrix4(o.matrixWorld);
        if (g.attributes.normal) g.normalizeNormals(); else g.computeVertexNormals(); // (trunks come without: thinned in the kit, smooth here)
        parts.push({ mat: o.material.name, geo: g });
      });
      if (!parts.length) continue;
      // stand it on the ground, its foot at the middle (a tree's foot is its trunk, not the middle of its crown)
      const box = new THREE.Box3();
      for (const p of parts) { p.geo.computeBoundingBox(); box.union(p.geo.boundingBox); }
      const trunk = parts.find((p) => p.mat.startsWith('Bark_')) || null;
      let cx = (box.min.x + box.max.x) / 2, cz = (box.min.z + box.max.z) / 2;
      if (trunk) {
        const P = trunk.geo.attributes.position, lim = box.min.y + (box.max.y - box.min.y) * 0.05; let sx = 0, sz = 0, n = 0;
        for (let i = 0; i < P.count; i++) if (P.getY(i) <= lim) { sx += P.getX(i); sz += P.getZ(i); n++; }
        if (n) { cx = sx / n; cz = sz / n; }
      }
      const h = box.max.y - box.min.y, wide = Math.max(box.max.x - box.min.x, box.max.z - box.min.z);
      const k = 1 / (trunk ? h : wide / 2); // a tree is one unit tall; anything else one unit in radius
      for (const p of parts) {
        p.geo.translate(-cx, -box.min.y, -cz).scale(k, k, k);
        if (KIT_LEAFY.has(p.mat)) {
          // one soft mass, not a hundred flat cards each catching the sun its own way: every leaf is lit as the
          // crown's own surface would be there (out from the crown's middle, and a good deal upward)
          const P = p.geo.attributes.position, N = p.geo.attributes.normal, c = new THREE.Vector3(), v = new THREE.Vector3();
          for (let i = 0; i < P.count; i++) c.add(v.fromBufferAttribute(P, i));
          c.multiplyScalar(1 / P.count);
          for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).sub(c).normalize().multiplyScalar(0.5); v.y += 1.0; v.normalize(); N.setXYZ(i, v.x, v.y, v.z); } // (mostly upward: seen from above with the sun behind it, a crown lit by its sides alone showed its dark half)
        }
        p.geo.computeBoundingBox(); p.geo.computeBoundingSphere();
      }
      KIT.models.set(node.name, { parts, tall: h * k, tree: !!trunk });
    }
    for (const [id, g] of madeList) {
      if (!g) continue;
      g.scene.updateMatrixWorld(true);
      let mesh = null; g.scene.traverse((o) => { if (o.isMesh && !mesh) mesh = o; });
      if (!mesh) continue;
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', f32(mesh.geometry.attributes.position, 3));
      if (mesh.geometry.attributes.normal) geo.setAttribute('normal', f32(mesh.geometry.attributes.normal, 3));
      if (mesh.geometry.attributes.uv) geo.setAttribute('uv', f32(mesh.geometry.attributes.uv, 2));
      if (mesh.geometry.index) geo.setIndex(mesh.geometry.index.clone());
      geo.applyMatrix4(mesh.matrixWorld);
      if (geo.attributes.normal) geo.normalizeNormals(); else geo.computeVertexNormals();
      geo.computeBoundingBox(); const b = geo.boundingBox, h = Math.max(0.001, b.max.y - b.min.y), k = 1 / h; // one unit tall, standing on the ground
      geo.translate(-(b.min.x + b.max.x) / 2, -b.min.y, -(b.min.z + b.max.z) / 2).scale(k, k, k);
      geo.computeBoundingBox(); geo.computeBoundingSphere();
      const name = 'Made_' + id;
      KIT_TEX[name] = 'made_' + id; KIT.tex['made_' + id] = mesh.material.map || null;
      KIT.models.set(name, { parts: [{ mat: name, geo }], tall: 1, wide: Math.max(b.max.x - b.min.x, b.max.z - b.min.z) * k, tree: false, made: true });
    }
    KIT.ready = KIT.models.size > 0;
    return KIT.ready;
  }).catch((e) => { console.warn('[nature kit] not loaded, the drawn scenery stays:', e && e.message); return false; });
  return loading;
}
export const kitReady = () => KIT.ready;
export const kitTexture = (matName) => KIT.tex[KIT_TEX[matName]] || null;

const C = (c) => new THREE.Color(c);
const sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** A model's part, sharing the kit's own points, with colours of its own painted by fn(colour, x, y, z, nx, ny, nz). */
function painted(part, fn) {
  const g = new THREE.BufferGeometry(), src = part.geo;
  for (const k of ['position', 'normal', 'uv']) if (src.attributes[k]) g.setAttribute(k, src.attributes[k]);
  if (src.index) g.setIndex(src.index);
  const P = src.attributes.position, N = src.attributes.normal, arr = new Float32Array(P.count * 3), c = new THREE.Color();
  for (let i = 0; i < P.count; i++) { fn(c, P.getX(i), P.getY(i), P.getZ(i), N.getX(i), N.getY(i), N.getZ(i)); arr[i * 3] = c.r; arr[i * 3 + 1] = c.g; arr[i * 3 + 2] = c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
  g.boundingBox = src.boundingBox; g.boundingSphere = src.boundingSphere;
  return { geo: g, mat: part.mat };
}
// The pictures are a little under white on average (so their light strokes have room): colours are lifted to match.
const LIFT = 1.22;
const variant = (base, n, seed) => `${base}_${(Math.abs(Math.round(seed)) % n) + 1}`;

function tree(model, { bark, leaves = null, snow = 0, ember = null, tall }) {
  const M = KIT.models.get(model); if (!M) return null;
  const b = C(bark).multiplyScalar(LIFT), lo = leaves ? C(leaves[0]).multiplyScalar(LIFT) : null, hi = leaves ? C(leaves[1]).multiplyScalar(LIFT) : null;
  const white = C('#f4f8ff'), glow = ember ? C(ember) : null;
  const layers = M.parts.map((p) => {
    if (p.mat.startsWith('Bark_')) return painted(p, (c, x, y, z, nx, ny) => {
      c.copy(b).multiplyScalar(0.6 + 0.4 * sm(0, 0.22, y)); // darker at the foot, where it meets the ground
      if (snow) c.lerp(white, snow * 0.8 * sm(0.3, 0.9, ny));
      if (glow) c.lerp(glow, 0.55 * sm(0.72, 1, y)); // the ash lands' trees still smoulder at the tips
    });
    return painted(p, (c, x, y, z, nx, ny) => {
      c.copy(lo).lerp(hi, Math.max(0, Math.min(1, 0.15 + 0.6 * sm(-0.2, 0.9, ny) + 0.35 * sm(0.35, 1, y)))); // light on top and outside, deep underneath
      if (snow) c.lerp(white, snow * 0.8 * sm(0.3, 0.95, y) * (0.55 + 0.45 * Math.abs(Math.sin(x * 9.1 + z * 7.3 + y * 5.7)))); // snow lies on the upper boughs, in patches: the needles still show
    });
  });
  return { layers, fit: tall };
}
function rock(model, { stone, top, topAmt, flat }) {
  const M = KIT.models.get(model); if (!M) return null;
  const s = C(stone).multiplyScalar(LIFT), t = top ? C(top).multiplyScalar(LIFT) : null, squash = flat / 0.78;
  return { layers: M.parts.map((p) => painted(p, (c, x, y, z, nx, ny) => { c.copy(s).multiplyScalar(0.66 + 0.34 * sm(0, 0.5, y)); if (t) c.lerp(t, topAmt * sm(0.45, 0.9, ny)); })), fit: 1.02, fitY: 0.86 * squash };
}
function plant(model, { lo, hi, flower = null, size, tall = 0 }) {
  const M = KIT.models.get(model); if (!M) return null;
  const a = C(lo).multiplyScalar(LIFT), b = C(hi).multiplyScalar(LIFT), f = flower ? C(flower).lerp(C('#ffffff'), 0.25) : C('#ffffff');
  return { layers: M.parts.map((p) => painted(p, p.mat === 'Flowers' ? (c) => c.copy(f) : (c, x, y, z, nx, ny) => c.copy(a).lerp(b, Math.max(0, Math.min(1, y / Math.max(0.2, M.tall) * 0.8 + 0.25 * ny))))), fit: tall ? tall / M.tall : size }; // (tall: by its height, for what stands on stems)
}

/** A model made for this world, `tall` metres high, tinted toward the land's colour by `amt` (0: its own painting). */
function madeOne(id, tall, tint, amt) {
  const M = KIT.models.get('Made_' + id); if (!M) return null;
  const t = tint ? C('#ffffff').lerp(C(tint).multiplyScalar(1.6), amt) : C('#ffffff');
  return { layers: M.parts.map((p) => painted(p, (c, x, y) => c.copy(t).multiplyScalar(0.72 + 0.28 * sm(0, 0.35, y)))), fit: tall };
}
/**
 * The kit's stand-in for one of the drawn species (species.js), with the same options, or null if there is none
 * (or the kit is not in yet). { layers: [{ geo, mat }], fit, fitY }: fit scales it to the size the drawn one had.
 */
export function kitSpecies(name, o = {}) {
  if (!KIT.ready) return null;
  switch (name) {
    case 'broadleaf': return tree(variant('CommonTree', 5, o.seed ?? 1), { bark: o.bark ?? '#4a3626', leaves: o.leaves ?? ['#183420', '#3a6438'], tall: 5.2 * (o.size ?? 1) });
    case 'birch': return tree((o.seed ?? 3) % 2 ? 'CommonTree_3' : 'CommonTree_4', { bark: '#cfcabb', leaves: o.leaves ?? ['#36602e', '#6a8a48'], tall: 5.8 });
    case 'pine': return tree(variant('Pine', 5, o.seed ?? 4), { bark: o.bark ?? '#3b2c22', leaves: o.needles ?? ['#16322a', '#30583e'], snow: o.snow ?? 0, tall: 6.0 });
    case 'willow': return tree(variant('TwistedTree', 5, o.seed ?? 5), { bark: o.bark ?? '#2e2a24', leaves: o.leaves ?? ['#22402c', '#6a8a4a'], tall: 5.6 });
    case 'dead': return tree(variant('DeadTree', 5, o.seed ?? 6), { bark: o.bark ?? '#2a2420', ember: o.ember ?? null, tall: 5.0 * (o.tall ?? 1) });
    case 'boulder': return rock(variant('Rock_Medium', 3, o.seed ?? 1), { stone: o.stone ?? '#6a6a72', top: o.top === undefined ? '#5a7a3a' : o.top, topAmt: o.topAmt ?? 0.6, flat: o.flat ?? 0.78 });
    case 'bush': { const l = o.leaves ?? ['#2a4a22', '#5a8a36']; return plant(o.berries ? 'Bush_Common_Flowers' : 'Bush_Common', { lo: l[0], hi: l[1], flower: o.berries ?? null, size: 0.62 }); }
    case 'fern': { const l = o.color ?? ['#2a5a26', '#6aa040']; return plant((o.seed ?? 2) % 2 ? 'Plant_1' : 'Fern_1', { lo: l[0], hi: l[1], size: 0.6 }); }
    case 'flowers': { const cs = o.colors ?? null; return plant((o.seed ?? 3) % 2 ? 'Flower_3_Group' : 'Flower_4_Group', { lo: '#2e5a26', hi: '#6aa040', flower: cs ? cs[(o.seed ?? 3) % cs.length] : null, tall: 0.55 }); }
    // (1.69) the shapes made for this world. `tall` metres high; the land's own colour laid over the model's painting.
    case 'saguaro': return madeOne('cactus', 3.6, o.skin ?? '#4e7a3e', 0.2); // (1.70)
    case 'palm': return madeOne('palm', 5.2, null, 0);
    case 'pillar': return madeOne('pillar', 3.4, o.stone ?? '#7a7884', 0.3);
    case 'totem': return madeOne('totem', 3.1, null, 0);
    case 'tombstone': return madeOne('tombstone', 1.15, o.stone ?? '#6a6a74', 0.3);
    case 'cairn': return madeOne('cairn', 1.7, o.stone ?? '#8a8478', 0.3);
    case 'crystal': return madeOne('crystal', 3.8 * (o.tall ?? 1), o.color ?? '#8fe8ff', 0.55);
    case 'smallCrystals': return madeOne('crystal', 0.75, o.color ?? '#9fe0ff', 0.55);
    case 'iceSpikes': return madeOne('icespire', 2.6, o.ice ?? '#9fd8f0', 0.35);
    case 'glassSpire': return madeOne('icespire', 4.2, o.glass ?? '#ffd890', 0.6);
    case 'basalt': return madeOne('basalt', 4.6 * (o.tall ?? 1), o.stone ?? '#4a505c', 0.35);
    case 'obsidian': return madeOne('obsidian', 4.2, null, 0);
    case 'standingStone': return madeOne('standingstone', 2.7 * (o.tall ?? 1), o.stone ?? '#6a6a70', 0.3);
    case 'ruinWall': return madeOne('ruinwall', 2.6, o.stone ?? '#5a5a66', 0.3);
    case 'stump': return madeOne('stump', 1.0, o.bark ?? '#4a3626', 0.25);
    case 'log': return madeOne('log', 0.62, o.bark ?? '#4a3424', 0.25);
    case 'mushroom': { const M = KIT.models.get('Made_mushroom'); if (!M) return null; const cap = C(o.cap ?? '#4a2456').lerp(C('#ffffff'), 0.25).multiplyScalar(1.5), stem = C('#ffffff'); return { layers: M.parts.map((p) => painted(p, (c, x, y) => c.copy(stem).lerp(cap, sm(0.5, 0.68, y)))), fit: o.h ?? 3.2 }; }
    // (1.68) more of the drawn shapes given to the pack: reeds are its tall grass, lily pads its clover laid on the
    // water, the wind-worn and ice-crusted rocks its boulders in their own colours. (Tried and left drawn: the Hollow's great
    // mushrooms. The pack's mushroom grown to a tree's size came out pale and lost the glowing gills.)
    case 'reeds': { const l = o.color ?? ['#3a4a2a', '#9aa060']; return plant('Grass_Common_Tall', { lo: l[0], hi: l[1], tall: 1.25 }); }
    case 'lilypads': { const M = KIT.models.get((o.seed ?? 6) % 2 ? 'Clover_1' : 'Clover_2'); if (!M) return null; const a = C('#1e4a2a').multiplyScalar(LIFT), b = C('#3a7a40').multiplyScalar(LIFT); return { layers: M.parts.map((p) => painted(p, (c, x, y, z) => c.copy(a).lerp(b, 0.5 + 0.5 * Math.sin(x * 7 + z * 5)))), fit: 0.75, fitY: 0.12 }; }
    case 'windRock': { const r = rock(variant('Rock_Medium', 3, o.seed ?? 10), { stone: o.stone ?? '#5a6270', top: o.top ?? '#8a94a4', topAmt: 0.7, flat: 0.78 }); if (r) { r.fit = 0.95; r.fitY = 1.9; } return r; }
    case 'iceRock': return rock(variant('Rock_Medium', 3, o.seed ?? 5), { stone: '#8aa4b8', top: '#f4faff', topAmt: 0.95, flat: 0.75 });
    case 'mushrooms': { // (1.64.1) the pack's own painted mushrooms, in clusters underfoot
      const M = KIT.models.get((o.seed ?? 1) % 2 ? 'Mushroom_Common' : 'Mushroom_Laetiporus'); if (!M) return null;
      const t = C(o.cap ?? '#ffffff').lerp(C('#ffffff'), 0.5); // the pack's own painted caps, leaning toward the land's colour
      return { layers: M.parts.map((p) => painted(p, (c, x, y) => c.copy(t).multiplyScalar(0.75 + 0.25 * sm(0, 0.3, y)))), fit: 0.32 }; }
    default: return null;
  }
}
