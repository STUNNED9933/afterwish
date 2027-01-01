// Landmark models made with Tripo (0.41): Haven's cottages, Asterfell's houses, the stone
// arches over every portal and the Keep's ruined towers. Each loads once, is turned into one
// geometry standing on the ground (centred, its long side along x, its front toward -z), and
// is then drawn as instances. Until it arrives (or when it cannot load) the hand-built
// version stays.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';

// turn: radians about y to put the long side along x and the front toward -z.
import { GLIMMER_PROPS } from './glimmerprops.js';
export const PROPS = {
  ...Object.fromEntries(GLIMMER_PROPS.map((k) => ['g_' + k, { url: `models/g_${k}.glb`, turn: 0 }])), cairn: { url: 'models/t_cairn.glb', turn: 0 }, stump: { url: 'models/t_stump.glb', turn: 0 }, log: { url: 'models/t_log.glb', turn: 0 }, tombstone: { url: 'models/t_tombstone.glb', turn: 0 }, pillar: { url: 'models/t_pillar.glb', turn: 0 }, mushroom: { url: 'models/t_mushroom.glb', turn: 0 }, statue: { url: 'models/k_statue.glb', turn: 0 }, hogstand: { url: 'models/e_thornhog.glb', turn: 0, merge: true }, // (2.112.1) what the glimmers stand as (glimmerprops.js)
  // (1.68) what a dropped piece of gear looks like, by its slot (made with Tripo: ASSETS.md)
  // (1.71) the last things the game still drew in code (Ko Ko, 10 December 2026: "remove all the drawn objects remaining")
  tpcircle: { url: 'models/t_tpcircle.glb', turn: 0 }, mine: { url: 'models/t_mine.glb', turn: 0 }, wheat: { url: 'models/t_wheat.glb', turn: 0 },
  scarecrow: { url: 'models/t_scarecrow.glb', turn: 0 }, waystone: { url: 'models/t_waystone.glb', turn: 0 }, bridge: { url: 'models/t_bridge.glb', turn: 0 },
  chest: { url: 'models/kk_chest.glb', turn: 0, merge: true }, // (2.15.4) Ko Ko: "chests look a little deformed": KayKit's (CC0; ASSETS.md) in place of the generated one (archived)
  // (2.41.0: these two had slid into the comment above in 2.15.4, and the towns' lamps were the drawn black pillars again)
  beehive: { url: 'models/t_beehive.glb', turn: 0 }, lantern: { url: 'models/t_lantern.glb', turn: 0 },
  banner: { url: 'models/t_banner.glb', turn: 0 },
  rabbit1: { url: 'models/aw_rabbit_1.glb', turn: 0 }, rabbit2: { url: 'models/aw_rabbit_2.glb', turn: 0 }, rabbit3: { url: 'models/aw_rabbit_3.glb', turn: 0 }, rabbit4: { url: 'models/aw_rabbit_4.glb', turn: 0 }, rabbit5: { url: 'models/aw_rabbit_5.glb', turn: 0 }, rabbit6: { url: 'models/aw_rabbit_6.glb', turn: 0 }, rabbit7: { url: 'models/aw_rabbit_7.glb', turn: 0 }, // (2.42.0) the snow rabbits (tools/models/snowrabbits.py)
  ghostship: { url: 'models/ghostship.glb', turn: 0 }, // (2.44.0) the Ghost Captain's ship (render/ghostship.js)
  hearth: { url: 'models/t_hearth.glb', turn: 0 }, // (1.71.2) the Wishkeep's Hearth
  // (1.71.7) from Quaternius's Fantasy Props MegaKit (CC0, ASSETS.md), each made one mesh on one atlas by tools/assets/compose.py
  lamp: { url: 'models/aw_lamp.glb', turn: 0, paint: 'props' }, firepit: { url: 'models/aw_firepit.glb', turn: 0, paint: 'props' }, fountain: { url: 'models/aw_fountain.glb', turn: 0, paint: 'props' }, stormbell: { url: 'models/aw_stormbell.glb', turn: 0, paint: 'props' }, // (2.119.0)
  // (2.41.0) the towns' own (tools/models/props.py)
  dummy: { url: 'models/q_dummy.glb', turn: 0 }, herbstall: { url: 'models/aw_stall.glb', turn: 0, paint: 'props' },
  bench: { url: 'models/aw_bench.glb', turn: 0, paint: 'props' }, // (1.71.8) the Wishkeep plaza's benches
  chain_axe: { url: 'models/w_beraxe.glb', turn: 0 }, // (2.81.0) the Berserker's, on its chain (redfx.js)
  shield: { url: 'models/q_heater.glb', turn: 0 }, // (1.74.24) Lucian Pavel's CC0 heater shield, engraved steel in the Bulwark's dark steel and gold (1.74.17's KayKit one is in the archive; Ko Ko: "more sharp and with more details")
  kunai: { url: 'models/w_kunai.glb', turn: 0 }, dagger: { url: 'models/w_dagger.glb', turn: 0 }, icespire: { url: 'models/t_icespire.glb', turn: 0 }, swordrise: { url: 'models/w_sword_fine.glb', turn: 0 }, // (1.74.5) what signature skills throw and raise (sigfx.js)
  board: { url: 'models/q_board.glb', turn: 0 }, plinth: { url: 'models/q_plinth.glb', turn: 0 }, glassbase: { url: 'models/q_glassbase.glb', turn: 0 }, // (1.71.8) the notice boards, the Seraph's plinth, the Telling Glass's foot
  standingstone: { url: 'models/t_standingstone.glb', turn: 0 }, crystal: { url: 'models/t_crystal.glb', turn: 0 }, // (1.71.8) the Echo Ring's and the altars' stones, the ring's star-glass
  dock: { url: 'models/t_dock.glb', turn: 0 }, // (1.70) a pier at a fishing lake (the square jetty of 1.69 read as a table: retired)
  fruittree: { url: 'models/t_fruittree.glb', turn: 0 }, // (1.70) the Wishkeep's orchard
  item_ring: { url: 'models/i_ring.glb', turn: 0 }, item_bow: { url: 'models/i_bow.glb', turn: 0 }, // (1.70)
  item_helm: { url: 'models/i_helm.glb', turn: 0 },
  item_chest: { url: 'models/i_chest.glb', turn: 0 },
  item_boots: { url: 'models/i_boots.glb', turn: 0 },
  cottage: { url: 'models/env_cottage.glb', turn: 0 },
  asterhouse: { url: 'models/env_asterhouse.glb', turn: Math.PI / 2 },
  waygate: { url: 'models/env_waygate.glb', turn: Math.PI / 2 },
  tower: { url: 'models/env_tower.glb', turn: 0 },
  // the Deep's landmarks (0.54)
  ashspire: { url: 'models/env_ashspire.glb', turn: 0 },
  drownedarch: { url: 'models/env_drownedarch.glb', turn: 0 },
  rootheart: { url: 'models/env_rootheart.glb', turn: 0 },
  glasspillar: { url: 'models/env_glasspillar.glb', turn: 0 },
  stillstone: { url: 'models/env_stillstone.glb', turn: 0 },
  // Caelum's (0.64), one for each map
  skygate: { url: 'models/env_skygate.glb', turn: 0 },
  courtpillar: { url: 'models/env_courtpillar.glb', turn: 0 },
  wantaltar: { url: 'models/env_wantaltar.glb', turn: 0 },
  zenithspire: { url: 'models/env_zenithspire.glb', turn: 0 },
  // (1.31.3) the Grovekeeper's Sylvan Spirit: a living sapling drawing a bow, planted where she calls it (its bow toward +x)
  sylvan: { url: 'models/p_sylvan_spirit.glb', turn: 0 },
  grovespitter: { url: 'models/p_grove_spitter.glb', turn: 0 }, groveelder: { url: 'models/p_grove_elder.glb', turn: 0 }, // (2.110.0) her two plants (groveplants.js)
  grovebow: { url: 'models/w_bow_grove.glb', turn: 0 }, // (2.93.0) a Sentinel's bow (sentinels.js)
  // (1.36.2) the Sharpshooter's guard dragon: a small golden dragon reared in an S, its head toward +x
  guardDragon: { url: 'models/p_guard_dragon.glb', turn: 0 },
  // (1.59) the same dragon laid out straight, so the game can bend it along the path it flies (renderer.js wyrmBend)
  dragonStar: { url: 'models/p_dragon_star.glb', turn: 0 }, // (2.81.0) hers, as Ko Ko chose it: a dragon and no worm
  // (1.62) the six winged wyrms (docs/design/wyrms.md): each laid out straight with its wings spread flat, so the game
  // can bend the body along its flight and beat the wings (renderer.js wyrmBody, wyrmBend)
  wyrm_nightplume: { url: 'models/p_wyrm_nightplume.glb', turn: 0 },
  wyrm_dawnsail: { url: 'models/p_wyrm_dawnsail.glb', turn: 0 },
  wyrm_jadeplume: { url: 'models/p_wyrm_jadeplume.glb', turn: 0 },
  wyrm_trine: { url: 'models/p_wyrm_trine.glb', turn: 0 },
  wyrm_starveil: { url: 'models/p_wyrm_starveil.glb', turn: 0 },
  wyrm_evenstar: { url: 'models/p_wyrm_evenstar.glb', turn: 0 },
};

import { paintMat } from './buildings.js';
import { trackLoad } from './loadstats.js'; // (1.106) the loading screen waits for it
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
/** (1.71.7) Packed positions and normals (small whole numbers scaled by the node) as plain numbers. */
function unpack(geometry) {
  for (const k of ['position', 'normal']) {
    const a = geometry.attributes[k];
    if (!a || a.array instanceof Float32Array) continue;
    const f = new Float32Array(a.count * a.itemSize);
    for (let i = 0; i < a.count; i++) for (let c = 0; c < a.itemSize; c++) f[i * a.itemSize + c] = a.getComponent(i, c);
    geometry.setAttribute(k, new THREE.BufferAttribute(f, a.itemSize));
  }
  return geometry;
}
const loader = new GLTFLoader();
loader.setMeshoptDecoder(MeshoptDecoder);
const cache = new Map();

/** { geometry, material, size: Vector3 } for a prop, or null if it cannot load. */
export function loadProp(name) {
  const P = PROPS[name];
  if (!P) return Promise.resolve(null);
  if (typeof location !== 'undefined' && location.protocol === 'file:') return Promise.resolve(null);
  if (!cache.has(name)) {
    cache.set(
      name,
      trackLoad(loader.loadAsync(P.url), 'prop ' + name).then(
        (gltf) => {
          gltf.scene.updateMatrixWorld(true);
          let mesh = null;
          const all = [];
          gltf.scene.traverse((o) => { if (o.isMesh) { all.push(o); if (!mesh) mesh = o; } });
          if (!mesh) return null;
          let geometry = mesh.geometry.clone();
          // (2.15.4) a model in parts (a chest and its lid) made one: each part moved into place, then joined
          if (P.merge && all.length > 1) {
            const parts = all.map((o) => { const g = unpack(o.geometry.clone()); g.applyMatrix4(o.matrixWorld); return g; });
            const keys = Object.keys(parts[0].attributes);
            for (const g of parts) for (const k of Object.keys(g.attributes)) if (!keys.includes(k)) g.deleteAttribute(k);
            geometry = mergeGeometries(parts.map((g) => (g.index ? g.toNonIndexed() : g))) || geometry;
            mesh = { geometry, material: mesh.material, matrixWorld: new THREE.Matrix4() };
          }
          // (1.71.7) a packed model's positions and normals can be stored as small whole numbers scaled by its node
          // (quantised, -1..1); moved into place as they are, anything beyond 1 m from the middle was clipped to it, and
          // a model taller than 2 m came out in spikes. Unpack them to plain numbers first.
          for (const k of ['position', 'normal']) {
            const a = geometry.attributes[k];
            if (!a || a.array instanceof Float32Array) continue;
            const f = new Float32Array(a.count * a.itemSize);
            for (let i = 0; i < a.count; i++) for (let c = 0; c < a.itemSize; c++) f[i * a.itemSize + c] = a.getComponent(i, c);
            geometry.setAttribute(k, new THREE.BufferAttribute(f, a.itemSize));
          }
          geometry.applyMatrix4(mesh.matrixWorld);
          geometry.rotateY(P.turn);
          geometry.computeBoundingBox();
          const b = geometry.boundingBox;
          geometry.translate(-(b.min.x + b.max.x) / 2, -b.min.y, -(b.min.z + b.max.z) / 2);
          geometry.computeBoundingBox();
          geometry.computeBoundingSphere();
          const size = new THREE.Vector3();
          geometry.boundingBox.getSize(size);
          const material = P.paint ? paintMat(P.paint) : mesh.material; // (2.40.0) ours share the towns' paint
          material.roughness = Math.max(material.roughness ?? 1, 0.75);
          material.metalness = 0;
          // (1.74.8) one model serves every place it stands: a group freed when its thing goes (renderer.disposeGroup:
          // a world event's shrine, a skill's thrown shield) must not free the model's shape or pictures with it
          geometry.userData.keep = true;
          for (const k of ['map', 'normalMap', 'emissiveMap', 'roughnessMap', 'metalnessMap', 'aoMap']) if (material[k]) material[k].userData.keep = true;
          return { geometry, material, size };
        },
        () => null,
      ),
    );
  }
  return cache.get(name);
}

/**
 * Instances of a prop. list: [{ x, z, rot, sx, sy, sz }] where sx/sy/sz are the size wanted
 * in metres (sy optional: then height follows the footprint). Returns a Promise of the mesh.
 */
export function propInstances(name, list, { shadow = true } = {}) {
  return loadProp(name).then((p) => {
    if (!p || !list.length) return null;
    const mesh = new THREE.InstancedMesh(p.geometry, p.material, list.length);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), s = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
    list.forEach((it, i) => {
      const kx = it.sx / p.size.x, kz = it.sz / p.size.z;
      const ky = it.sy ? it.sy / p.size.y : (kx + kz) / 2;
      m.compose(v.set(it.x, it.y || 0, it.z), q.setFromAxisAngle(up, it.rot || 0), s.set(kx, ky, kz));
      mesh.setMatrixAt(i, m);
    });
    mesh.castShadow = shadow;
    mesh.receiveShadow = true;
    mesh.computeBoundingSphere();
    return mesh;
  });
}
