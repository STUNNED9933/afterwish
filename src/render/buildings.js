// (0.99.3) Buildings from KayKit's Medieval Hexagon Pack (Kay Lousberg, CC0), packed by tools/models/kaykit.mjs
// into models/kk_<id>.glb. Each map's houses get their own mix (a tavern, a forge, a chapel, mills...) instead of
// one cottage repeated; the keep's halls each get a building of their own, and its mines a mine.
// The models face +z (their door); placed, they face the way the hand-built house they replace did (-z).
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';

import { seeThrough } from './biomes.js';
import { trackLoad } from './loadstats.js'; // (1.106)
const loader = new GLTFLoader();
loader.setMeshoptDecoder(MeshoptDecoder);
const cache = new Map();

/** (1.5.1; our own since 2.40.0: tools/models/props.py) the towns' props: { id: mesh } (one mesh each, sharing one painted sheet), or null. */
let propsP = null;
export function loadProps() {
  if (typeof location !== 'undefined' && location.protocol === 'file:') return Promise.resolve(null);
  return (propsP = propsP || trackLoad(loader.loadAsync('models/aw_props.glb'), 'props').then((gltf) => {
    const out = {};
    gltf.scene.traverse((o) => { if (o.isMesh) {
        // (stored packed, as small whole numbers its node scales: made plain, for they are drawn as instances)
        o.updateWorldMatrix(true, false);
        for (const k of ['position', 'normal']) {
          const a = o.geometry.attributes[k], f = new Float32Array(a.count * 3);
          for (let i = 0; i < a.count; i++) for (let c = 0; c < 3; c++) f[i * 3 + c] = a.getComponent(i, c);
          o.geometry.setAttribute(k, new THREE.BufferAttribute(f, 3));
        }
        o.geometry.applyMatrix4(o.matrixWorld);
        o.geometry.computeBoundingBox(); o.geometry.computeBoundingSphere();
        o.material = paintMat('props'); out[o.name] = o;
      }
    });
    return out;
  }, () => null));
}

/**
 * (2.40.0) Our own (tools/models/houses.py, modelled for this game). Ko Ko: "environment assets/houses do not fit": the pack's were smooth flat-coloured
 * toys beside painted heroes and a painted ground. Each shape is one model; its paint (plaster, timber, stone, and a roof in one of four colours) is
 * shared by them all, laid on from pictures in brush strokes, with the shade already in the corners as vertex colour. ext: the ground it is given, metres;
 * flue: where its smoke comes from.
 */
export const OURS = {
  home_a: { ext: [5.5, 4.7], h: 6.9, flue: [1.15, 6.7, -1.2] }, home_b: { ext: [5.5, 4.7], h: 6.8, flue: [1.65, 6.7, -0.55] },
  tavern: { ext: [5.5, 4.7], h: 8.4, flue: [1.3, 8.2, -1.2] }, blacksmith: { ext: [5.5, 4.7], h: 6.3, flue: [1.6, 6.1, -1.3] },
  tower_a: { ext: [5.5, 4.7], h: 9.1 }, tower_b: { ext: [5.5, 4.7], h: 12.4 }, barracks: { ext: [5.5, 4.7], h: 7.9, flue: [-1.2, 7.8, -0.7] }, archeryrange: { ext: [5.5, 4.7], h: 6.1, flue: [-1.7, 6.0, -0.9] },
  lumbermill: { ext: [5.5, 4.7], h: 5.3 }, watermill: { ext: [5.5, 4.7], h: 7.1, flue: [-1.6, 7.0, -0.8] }, castle: { ext: [9.5, 8.7], h: 11.6 }, wall_straight: { ext: [4.2, 0.9], h: 3.6 }, wall_tower: { ext: [4.4, 4.4], h: 8.3 },
  church: { ext: [5.5, 4.7], h: 10.1 }, mine: { ext: [5.5, 4.7], h: 5.0 }, windmill: { ext: [5.5, 4.7], h: 7.9 }, market: { ext: [5.5, 4.7], h: 4.3 }, well: { ext: [3.1, 2.6], h: 3.4 },
};
const LIFT = 1 / 0.72; // (houses.py keeps its shade to 1: brought back here)
const SHUTTER = { red: 0x5f9a9a, blue: 0xd8b070, green: 0xb86a50, yellow: 0x6a86b8 };
/** How much snow lies on the towns' roofs (0 none, 1 the Frostlight Festival's): renderer.js setMap. */
export const SNOW = { value: 0 };
/** Snow, where a face looks up: thick on the sills and the ridge, thin and broken down a steep roof, so that its tiles still show. */
function snowed(m, thin = false) { // thin: on a barrel or a crate, a dusting (their lids are flat, and went all white)
  seeThrough(m); // (2.40.0) a roof between you and your hero thins out, as a tree's crown always did
  const see = m.onBeforeCompile;
  m.onBeforeCompile = (sh, r) => {
    see(sh, r);
    sh.uniforms.uSnow = SNOW;
    sh.vertexShader = 'varying vec4 vSnow;\n' + sh.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
      {
        mat4 snM = modelMatrix;
#ifdef USE_INSTANCING
        snM = modelMatrix * instanceMatrix;
#endif
        vSnow = vec4((snM * vec4(transformed, 1.0)).xyz, normalize(mat3(snM) * objectNormal).y);
      }`);
    sh.fragmentShader = `uniform float uSnow; varying vec4 vSnow;
      float snH(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
      float snN(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(mix(snH(i), snH(i + vec3(1,0,0)), f.x), mix(snH(i + vec3(0,1,0)), snH(i + vec3(1,1,0)), f.x), f.y), mix(mix(snH(i + vec3(0,0,1)), snH(i + vec3(1,0,1)), f.x), mix(snH(i + vec3(0,1,1)), snH(i + vec3(1,1,1)), f.x), f.y), f.z); }
      ` + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      if (uSnow > 0.0) {
        float n = snN(vSnow.xyz * 1.1) * 0.62 + snN(vSnow.xyz * 3.7) * 0.38;
        float k = smoothstep(${thin ? '0.70, 0.78' : '0.57, 0.66'}, min(vSnow.w, 0.78) * 0.56 + n * 0.50) * step(0.2, vSnow.w) * uSnow;
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.60, 0.66, 0.78) * (0.60 + 0.40 * min(1.0, vColor.r * 1.5)), k);
      }`);
  };
  m.customProgramCacheKey = () => thin ? 'awSee|dusted' : 'awSee|snowed';
}
const texs = new Map(), mats = new Map();
function paint(name) {
  if (!texs.has(name)) { const t = new THREE.TextureLoader().load(`models/aw/${name}.webp`); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.flipY = name !== 'props'; /* (a sheet, laid as the model file says; the rest repeat) */ t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; texs.set(name, t); }
  return texs.get(name);
}
export function paintMat(name, colour) {
  const key = name === 'roof' || name === 'cloth' ? `${name}_${colour}` : name;
  if (mats.has(key)) return mats.get(key);
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, metalness: 0 });
  m.name = key;
  if (name === 'plaster' || name === 'props' || name === 'timber' || name === 'stone') m.map = paint(name);
  else if (name === 'roof') { m.map = paint(key); m.color.set(colour === 'red' ? 0xd2b8ae : 0xe4e0da); }
  else if (name === 'cloth') { m.map = paint('timber'); m.color.set(SHUTTER[colour] || SHUTTER.red).multiplyScalar(2.6); }
  else if (name === 'glass') { m.color.set(0xffc070); m.emissive.set(0xff9a3c); m.emissiveIntensity = 0.9; m.roughness = 0.4; }
  else if (name === 'iron') { m.color.set(0x3a3840); m.roughness = 0.55; m.metalness = 0.3; }
  m.color.multiplyScalar(LIFT);
  if (name !== 'glass') snowed(m, name === 'props');
  mats.set(key, m);
  return m;
}
const oursOf = (id) => { const m = /^(.*?)(?:_(red|blue|green|yellow))?$/.exec(id); return m && OURS[m[1]] ? { shape: m[1], colour: m[2] || 'red', ...OURS[m[1]] } : null; };
const shapes = new Map();
/** On Low and Very low: the same buildings with a quarter of the triangles (aw_ and awl_). Set before a map is built (renderer.js). */
export const LITE = { on: false };
function loadOurs(O) {
  const file = (LITE.on ? 'awl_' : 'aw_') + O.shape;
  if (!shapes.has(file)) shapes.set(file, trackLoad(loader.loadAsync(`models/${file}.glb`), file));
  return shapes.get(file).then((gltf) => {
    const scene = gltf.scene.clone(true);
    scene.traverse((o) => { if (o.isMesh) { o.material = paintMat(o.material.name, O.colour); o.castShadow = o.material.name !== 'leaf'; o.receiveShadow = true; } });
    const wrap = new THREE.Group();
    wrap.add(scene);
    return { scene: wrap, size: new THREE.Vector3(O.ext[0], O.h, O.ext[1]), flue: O.flue };
  }, () => null);
}

/** { scene, size } for a building (its footprint centred, standing on y = 0), or null if it cannot load. */
export function loadBuilding(id) {
  if (typeof location !== 'undefined' && location.protocol === 'file:') return Promise.resolve(null);
  const O = oursOf(id);
  if (O) { const k = id + (LITE.on ? ':l' : ''); if (!cache.has(k)) cache.set(k, loadOurs(O)); return cache.get(k); }
  if (!cache.has(id)) {
    cache.set(
      id,
      trackLoad(loader.loadAsync(`models/kk_${id}.glb`), 'kk ' + id).then(
        (gltf) => {
          const scene = gltf.scene;
          scene.updateMatrixWorld(true);
          const box = new THREE.Box3().setFromObject(scene);
          const size = box.getSize(new THREE.Vector3());
          const wrap = new THREE.Group();
          scene.position.set(-(box.min.x + box.max.x) / 2, -box.min.y, -(box.min.z + box.max.z) / 2);
          wrap.add(scene);
          scene.traverse((o) => {
            if (!o.isMesh) return;
            o.castShadow = true;
            o.receiveShadow = true;
            const m = o.material;
            if (m) {
              m.roughness = Math.max(m.roughness ?? 1, 0.7);
              m.metalness = 0;
            }
          });
          return { scene: wrap, size };
        },
        () => null,
      ),
    );
  }
  return cache.get(id);
}

const tinted = new Map();
/** A material washed toward one colour (Asterfell's sandstone, the drowned city's green), shared per colour. */
function tintOf(mat, color) {
  const key = mat.uuid + ':' + color;
  if (!tinted.has(key)) {
    const m = mat.clone();
    const c = new THREE.Color(color);
    m.onBeforeCompile = (sh) => {
      sh.uniforms.uTint = { value: c };
      sh.fragmentShader = 'uniform vec3 uTint;\n' + sh.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n  diffuseColor.rgb = mix(vec3(dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114))), diffuseColor.rgb, 0.22) * uTint * 1.35;');
    };
    m.customProgramCacheKey = () => 'tint' + color;
    tinted.set(key, m);
  }
  return tinted.get(key);
}

/**
 * A building in a footprint: `fw` by `fd` metres (along its local x and z), as large as fits inside it.
 * at: { x, z, rot } (rot: the same turn the hand-built house had, about y). Optional: tint, scale (extra), lift.
 * Resolves to the placed group (not yet added to anything), or null.
 */
export function placeBuilding(id, { x, z, rot = 0, fw, fd, tint = null, scale = 1, turn = Math.PI }) {
  return loadBuilding(id).then((b) => {
    if (!b) return null;
    const sx = turn % Math.PI ? b.size.z : b.size.x, sz = turn % Math.PI ? b.size.x : b.size.z;
    const k = Math.min(fw / sx, fd / sz) * scale;
    const inner = b.scene.clone(true);
    if (tint != null) inner.traverse((o) => { if (o.isMesh) o.material = tintOf(o.material, tint); });
    inner.rotation.y = turn;
    inner.scale.setScalar(k);
    const g = new THREE.Group();
    g.add(inner);
    g.position.set(x, 0, z);
    g.rotation.y = rot;
    g.userData.height = b.size.y * k;
    if (b.flue) { const q = new THREE.Vector3(...b.flue).multiplyScalar(k).applyAxisAngle(new THREE.Vector3(0, 1, 0), turn + rot); g.userData.flue = { x: x + q.x, y: q.y, z: z + q.z }; } // (2.40.0) smoke from the chimney, not the middle of the roof
    return g;
  });
}

/**
 * (1.85) Tooling: a building's size and the footprint of its walls (what stands from knee to head height once placed:
 * below the eaves, above the steps), in its own units, for sim/housefoot.js's table (tools/measure-buildings.py).
 */
export { TOWN_SET, KEEP_HOMES, KEEP_HALLS, CITY_SET } from '../sim/housefoot.js'; // (1.85) the game chooses houses' buildings now

export function measureBuilding(id) {
  return loadBuilding(id).then((b) => {
    if (!b) return null;
    b.scene.updateMatrixWorld(true);
    const v = new THREE.Vector3(), lo = 0.07, hi = 0.4; // (in its own units: placed, a building is about 4 to 5.5 times this, so knee to head height)
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    b.scene.traverse((o) => {
      if (!o.isMesh || !o.geometry || !o.geometry.attributes.position) return;
      const P = o.geometry.attributes.position;
      for (let i = 0; i < P.count; i++) {
        v.set(P.getX(i), P.getY(i), P.getZ(i)).applyMatrix4(o.matrixWorld);
        if (v.y < lo || v.y > hi) continue;
        x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x); z0 = Math.min(z0, v.z); z1 = Math.max(z1, v.z);
      }
    });
    const r = (n) => Math.round(n * 1000) / 1000;
    return { s: [r(b.size.x), r(b.size.z)], w: [r(x1 - x0), r(z1 - z0)] };
  });
}

/**
 * (1.9.33) Many copies of one building, drawn as instances (a kingdom's wall): list of { x, z, rot, len } (len: how
 * long along its local x, metres; its height follows). Resolves to a group, or null.
 */
export function instanceBuilding(id, list) {
  return loadBuilding(id).then((b) => {
    if (!b || !list.length) return null;
    const g = new THREE.Group();
    b.scene.updateMatrixWorld(true);
    const meshes = [];
    b.scene.traverse((o) => { if (o.isMesh) meshes.push(o); });
    const place = new THREE.Matrix4(), out = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), pos = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
    for (const m of meshes) {
      const inst = new THREE.InstancedMesh(m.geometry, m.material, list.length);
      inst.castShadow = inst.receiveShadow = true;
      inst.frustumCulled = false; // (a ring round the whole map)
      list.forEach((L, i) => {
        const k = (L.len || b.size.x) / b.size.x;
        q.setFromAxisAngle(up, L.rot || 0);
        pos.set(L.x, 0, L.z);
        sc.set(k, k, k);
        place.compose(pos, q, sc);
        out.multiplyMatrices(place, m.matrixWorld);
        inst.setMatrixAt(i, out);
      });
      inst.instanceMatrix.needsUpdate = true;
      g.add(inst);
    }
    g.userData.size = b.size;
    return g;
  });
}

// Which building each house becomes, map by map (cycled in order of the map's houses).
