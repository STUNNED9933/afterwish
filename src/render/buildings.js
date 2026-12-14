// (0.99.3) Buildings from KayKit's Medieval Hexagon Pack (Kay Lousberg, CC0), packed by tools/models/kaykit.mjs
// into models/kk_<id>.glb. Each map's houses get their own mix (a tavern, a forge, a chapel, mills...) instead of
// one cottage repeated; the keep's halls each get a building of their own, and its mines a mine.
// The models face +z (their door); placed, they face the way the hand-built house they replace did (-z).
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';

import { trackLoad } from './loadstats.js'; // (1.106)
const loader = new GLTFLoader();
loader.setMeshoptDecoder(MeshoptDecoder);
const cache = new Map();

/** (1.5.1) KayKit's props (tools/models/kaykit_props.py): { id: mesh } (one mesh each, sharing one texture), or null. */
let propsP = null;
export function loadProps() {
  if (typeof location !== 'undefined' && location.protocol === 'file:') return Promise.resolve(null);
  return (propsP = propsP || trackLoad(loader.loadAsync('models/kk_props.glb'), 'kk props').then((gltf) => {
    const out = {};
    gltf.scene.traverse((o) => { if (o.isMesh) out[o.name] = o; });
    return out;
  }, () => null));
}

/** { scene, size } for a building (its footprint centred, standing on y = 0), or null if it cannot load. */
export function loadBuilding(id) {
  if (typeof location !== 'undefined' && location.protocol === 'file:') return Promise.resolve(null);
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
