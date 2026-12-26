// (1.8) Each town its own look: its buildings, its square, what stands in it and what hangs over it. Drawing only:
// where you can walk (the houses, the braziers, the well) is the map's (sim/maps.js), the same in every town.
//
//   Haven (Votum): a refuge under the mountain. Red roofs and timber, iron fire-baskets, a red-roofed well,
//     woodpiles and sacks by the doors, red banners. Smoke and hearths: people who came down with nothing.
//   Sunmere (Lacuna): a sunny guild town. Gold roofs and white walls, the Adventurers' Guild hall, the temple and
//     the records hall where the story puts them, a sun laid in the square's stones, a fountain, lanterns on posts,
//     bunting from house to house, flower beds, market crates and gold and blue banners.
//   The Wishkeep: blue roofs (its halls keep their own colours).
import * as THREE from 'three';
import { CONFIG } from '../config.js';
import { ProxyLight } from './lightpool.js'; // (1.53) a light three does not count (see lightpool.js)
import { loadProps } from './buildings.js';
import { WISHKEEP_HOMES } from '../sim/housefoot.js';
import { TOWN_LAYOUT, pickTownBuildings as pickShared, townPropSpots } from '../sim/townprops.js'; // (1.9.24) solid, so the game lays them out

export const TOWN_STYLES = {
  town: {
    ...TOWN_LAYOUT.town, // (1.9.24) the buildings, props and banners: sim/townprops.js
    well: 'well_red',
    lights: 'fire',
  },
  yard: { ...TOWN_LAYOUT.yard, well: 'well_red', lights: 'fire' }, // (1.74.27) Bram's yard
  // (2.33.0) each class's own first place: its own stones, lights and water, from what the towns already use
  dusk_gate: { ...TOWN_LAYOUT.dusk_gate, well: 'well_red', lights: 'fire', plaza: { shape: 'square', size: 10.5, pattern: 'grid', stone: [212, 224, 30, 42], sat: [6, 12], line: 'rgba(24, 28, 40, 0.65)' } }, // a drill square of dark flags
  net_yard: { ...TOWN_LAYOUT.net_yard, well: 'well_blue', lights: 'lantern', plaza: { shape: 'round', size: 8.5, pattern: 'brick', stone: [196, 210, 36, 50], sat: [10, 18], line: 'rgba(40, 60, 80, 0.5)' } }, // river cobbles
  physic_garden: { ...TOWN_LAYOUT.physic_garden, well: 'fountain', lights: 'lantern', plaza: { shape: 'octagon', size: 9, pattern: 'grid', stone: [96, 118, 40, 54], sat: [10, 18], line: 'rgba(40, 60, 36, 0.5)' }, flowers: [0xb98aff, 0xf6f0f8, 0xf0d040, 0x7ab86a, 0xe88ab0] }, // mossy flags, beds all round
  ...(CONFIG.MENDER ? { bell_yard: { ...TOWN_LAYOUT.bell_yard, well: 'well_red', lights: 'lantern', plaza: { shape: 'round', size: 10, pattern: 'grid', stone: [38, 46, 56, 66], sat: [10, 18], line: 'rgba(80, 84, 70, 0.5)' } } } : {}),
  roll_yard: { ...TOWN_LAYOUT.roll_yard, well: 'well_blue', lights: 'lantern', plaza: { shape: 'square', size: 10, pattern: 'brick', stone: [36, 44, 58, 68], sat: [14, 22], line: 'rgba(110, 76, 40, 0.55)' } }, // pale brick, swept
  sunmere: {
    ...TOWN_LAYOUT.sunmere, // (1.9.24) the buildings, landmarks, props and banners: sim/townprops.js
    well: 'fountain',
    lights: 'lantern',
    // (1.21.1) a square market place, its sandstone laid in rows like bricks, the sun in the middle (not Haven's round one)
    plaza: { shape: 'square', size: 11.5, pattern: 'brick', stone: [34, 40, 56, 66], line: 'rgba(110, 70, 36, 0.6)', sun: true },
    bunting: [0xf0c040, 0x3a7ad8, 0xf6f0e0, 0xd84a3a, 0x5ab870],
    flowers: [0xf0d040, 0xe85a6a, 0xf6f0f8, 0x9a6ad8, 0xf0a040],
  },
  // (1.92) the regions' towns: each on its own land, with its own stones underfoot and its own light
  charwick: { ...TOWN_LAYOUT.charwick, well: 'well_red', lights: 'fire', plaza: { shape: 'round', size: 9.5, pattern: 'grid', stone: [20, 30, 22, 32], sat: [8, 16], line: 'rgba(20, 14, 10, 0.7)' } },
  hearthstead: { ...TOWN_LAYOUT.hearthstead, well: 'well_blue', lights: 'fire', plaza: { shape: 'round', size: 9.5, pattern: 'brick', stone: [205, 215, 58, 70], sat: [10, 18], line: 'rgba(60, 80, 110, 0.5)' } },
  saltgate: { ...TOWN_LAYOUT.saltgate, well: 'well_blue', lights: 'lantern', plaza: { shape: 'square', size: 10.5, pattern: 'brick', stone: [36, 44, 60, 70], line: 'rgba(120, 84, 40, 0.55)' }, bunting: [0xf0c040, 0x2a8ab0, 0xf6f0e0, 0xd8603a] },
  lanternrest: { ...TOWN_LAYOUT.lanternrest, well: 'well_blue', lights: 'lantern', plaza: { shape: 'round', size: 9.5, pattern: 'grid', stone: [150, 170, 26, 36], sat: [12, 22], line: 'rgba(16, 30, 26, 0.7)' } },
  windbreak: { ...TOWN_LAYOUT.windbreak, well: 'well_red', lights: 'fire', plaza: { shape: 'square', size: 10.5, pattern: 'grid', stone: [210, 222, 38, 50], sat: [8, 14], line: 'rgba(30, 36, 50, 0.6)' }, bunting: [0xd8402a, 0xf6f0e0, 0xd8402a, 0xf6f0e0] },
  lastlight: { ...TOWN_LAYOUT.lastlight, well: 'well_blue', lights: 'lantern', plaza: { shape: 'octagon', size: 10.5, pattern: 'grid', stone: [246, 258, 30, 42], sat: [14, 24], line: 'rgba(240, 220, 150, 0.35)' } },
  wishkeep: {
    // (1.21.1) a castle's courtyard: eight-sided, dark slate flags in a grid, a crimson border, and the wish-star laid in
    // gold round the Hearth (not Haven's round cobbles)
    plaza: { shape: 'octagon', size: 11, pattern: 'grid', stone: [218, 232, 26, 36], sat: [10, 18], line: 'rgba(10, 12, 20, 0.75)', star: true, border: 'rgba(150, 34, 44, 0.95)' },
    homes: WISHKEEP_HOMES, // (1.85) sim/housefoot.js, which the game builds its walls from
  },
};
// (level 200) the Far Lands' towns: their square's stones and lights, each its own (farlands.js)
const FAR_PLAZA = {
  brinemark: { well: 'well_blue', lights: 'lantern', plaza: { shape: 'round', size: 9.5, pattern: 'brick', stone: [190, 205, 14, 24], sat: [8, 14], line: 'rgba(20, 30, 40, 0.6)' } },
  sapwell: { well: 'well_red', lights: 'lantern', plaza: { shape: 'round', size: 9.5, pattern: 'grid', stone: [28, 38, 30, 44], sat: [14, 24], line: 'rgba(60, 30, 10, 0.6)' } },
  bellhollow: { well: 'well_blue', lights: 'lantern', plaza: { shape: 'octagon', size: 10, pattern: 'grid', stone: [150, 170, 10, 22], sat: [6, 12], line: 'rgba(20, 30, 26, 0.65)' } },
  lampshaft: { well: 'well_red', lights: 'fire', plaza: { shape: 'square', size: 10.5, pattern: 'grid', stone: [18, 28, 16, 26], sat: [8, 14], line: 'rgba(16, 10, 8, 0.7)' } },
  stiltwater: { well: 'well_blue', lights: 'lantern', plaza: { shape: 'round', size: 9.5, pattern: 'brick', stone: [205, 220, 30, 44], sat: [10, 18], line: 'rgba(40, 60, 90, 0.55)' } },
  tarnish: { well: 'well_red', lights: 'lantern', plaza: { shape: 'square', size: 10.5, pattern: 'brick', stone: [40, 48, 50, 62], sat: [30, 44], line: 'rgba(90, 60, 10, 0.6)' } },
  mistcup: { well: 'well_red', lights: 'lantern', plaza: { shape: 'octagon', size: 10.5, pattern: 'grid', stone: [20, 30, 60, 72], sat: [6, 12], line: 'rgba(120, 30, 20, 0.5)' } },
  ribcamp: { well: 'well_red', lights: 'fire', plaza: { shape: 'round', size: 10, pattern: 'grid', stone: [34, 42, 56, 66], sat: [12, 20], line: 'rgba(80, 50, 20, 0.55)' } },
};
for (const id in FAR_PLAZA) TOWN_STYLES[id] = { ...TOWN_LAYOUT[id], ...FAR_PLAZA[id] };

/** (2.41.0) The squares painted so far: assets/art/plaza/<id>.webp (any other town has Haven's). */
export const PLAZAS = new Set(['town', 'yard', 'dusk_gate', 'net_yard', 'physic_garden', 'roll_yard', 'bell_yard', 'sunmere', 'charwick', 'hearthstead', 'saltgate', 'lanternrest', 'windbreak', 'lastlight', 'brinemark', 'sapwell', 'bellhollow', 'lampshaft', 'stiltwater', 'tarnish', 'mistcup', 'ribcamp']);
export function townStyle(map) {
  return (map && TOWN_STYLES[map.wishkeep ? 'wishkeep' : map.id]) || null;
}

/**
 * Which building each of a town's houses becomes: the story's places first (each the nearest free house to its
 * spot), then the town's set in turn. houses: [{ x, z }]. Returns ids, one a house.
 */
export const pickTownBuildings = pickShared; // (1.9.24) moved to sim/townprops.js

/** A town square's stones, painted: warm sandstone rings, a sun laid in the middle (Sunmere). */
export function plazaTexture(P) {
  const S = 1024, c = S / 2;
  const cv = document.createElement('canvas');
  cv.width = cv.height = S;
  const g = cv.getContext('2d');
  let seed = 19;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const [h0, h1, l0, l1] = P.stone;
  const [s0, s1] = P.sat || [34, 48];
  const stoneCol = () => `hsl(${h0 + rnd() * (h1 - h0)}, ${s0 + rnd() * (s1 - s0)}%, ${l0 + rnd() * (l1 - l0)}%)`;
  g.fillStyle = `hsl(${h0}, ${s0}%, ${l0 - 14}%)`;
  g.fillRect(0, 0, S, S);
  if (P.pattern === 'grid' || P.pattern === 'brick') {
    // (1.21.1) flagstones in a grid (the Wishkeep's courtyard), or long stones in offset rows (Sunmere's market place)
    const w = P.pattern === 'grid' ? S / 14 : S / 18, h = P.pattern === 'grid' ? S / 14 : S / 30;
    for (let y = 0, row = 0; y < S; y += h, row++) {
      const off = P.pattern === 'brick' ? (row % 2) * w * 0.5 : 0;
      for (let x = -w; x < S + w; x += w) {
        g.fillStyle = stoneCol();
        g.fillRect(x + off + 2, y + 2, w - 4, h - 4);
        g.strokeStyle = P.line;
        g.lineWidth = 3;
        g.strokeRect(x + off + 2, y + 2, w - 4, h - 4);
      }
    }
  }
  const rings = P.pattern ? 0 : 10;
  for (let i = rings; i >= 1; i--) {
    const r1 = (i / rings) * c, r0 = ((i - 1) / rings) * c;
    const n = Math.max(6, Math.round(i * 6));
    const off = rnd() * Math.PI;
    for (let k = 0; k < n; k++) {
      const a0 = off + (k / n) * Math.PI * 2, a1 = off + ((k + 1) / n) * Math.PI * 2;
      g.fillStyle = stoneCol();
      g.beginPath();
      g.arc(c, c, r1, a0, a1);
      g.arc(c, c, r0, a1, a0, true);
      g.closePath();
      g.fill();
      g.strokeStyle = P.line;
      g.lineWidth = 3;
      g.stroke();
    }
  }
  if (P.sun) {
    // a sun of gold and terracotta stones, its rays out to the third ring
    g.save();
    g.translate(c, c);
    for (let k = 0; k < 16; k++) {
      g.rotate(Math.PI / 8);
      g.fillStyle = k % 2 ? 'rgba(214, 150, 60, 0.9)' : 'rgba(240, 196, 90, 0.95)';
      g.beginPath();
      g.moveTo(-26, 60);
      g.lineTo(0, k % 2 ? 250 : 320);
      g.lineTo(26, 60);
      g.closePath();
      g.fill();
    }
    g.fillStyle = '#f2c860';
    g.beginPath();
    g.arc(0, 0, 70, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = 'rgba(150, 80, 30, 0.8)';
    g.lineWidth = 6;
    g.stroke();
    g.restore();
    // a terracotta band at the edge (square or round, as the place is)
    g.strokeStyle = 'rgba(170, 82, 50, 0.85)';
    g.lineWidth = 22;
    if (P.shape === 'square') g.strokeRect(14, 14, S - 28, S - 28);
    else { g.beginPath(); g.arc(c, c, c - 14, 0, Math.PI * 2); g.stroke(); }
  }
  if (P.star) {
    // (1.21.1) the wish-star: eight long gold points round the Hearth, crimson between, a ring of white stone
    g.save();
    g.translate(c, c);
    for (let k = 0; k < 16; k++) {
      const long = k % 2 === 0;
      g.fillStyle = long ? 'rgba(232, 196, 104, 0.95)' : 'rgba(160, 40, 52, 0.9)';
      g.beginPath();
      g.moveTo(-30, 120);
      g.lineTo(0, long ? 420 : 280);
      g.lineTo(30, 120);
      g.closePath();
      g.fill();
      g.strokeStyle = 'rgba(40, 24, 10, 0.6)';
      g.lineWidth = 3;
      g.stroke();
      g.rotate(Math.PI / 8);
    }
    g.strokeStyle = 'rgba(236, 230, 214, 0.9)';
    g.lineWidth = 16;
    g.beginPath();
    g.arc(0, 0, 118, 0, Math.PI * 2);
    g.stroke();
    g.restore();
  }
  if (P.border) {
    // a band of crimson stone round the edge of the eight sides
    g.save();
    g.translate(c, c);
    g.strokeStyle = P.border;
    g.lineWidth = 30;
    g.beginPath();
    for (let k = 0; k <= 8; k++) {
      const a = (k / 8) * Math.PI * 2 + Math.PI / 8, r = c - 18;
      if (k) g.lineTo(Math.cos(a) * r, Math.sin(a) * r); else g.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    g.stroke();
    g.strokeStyle = 'rgba(232, 196, 104, 0.8)';
    g.lineWidth = 5;
    g.stroke();
    g.restore();
  }
  for (let i = 0; i < 4000; i++) {
    g.fillStyle = `rgba(${rnd() < 0.5 ? '255,255,255' : '60,30,10'},${0.03 + rnd() * 0.05})`;
    g.fillRect(rnd() * S, rnd() * S, 2, 2);
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/** A lantern on a post (Sunmere's, where Haven has fire-baskets): its light, if `lit`. */
export function lantern(x, z, lit) {
  const g = new THREE.Group();
  const wood = new THREE.MeshStandardMaterial({ color: 0x5a3a22, roughness: 0.9 });
  const iron = new THREE.MeshStandardMaterial({ color: 0x2a2a30, roughness: 0.6, metalness: 0.3 });
  const glass = new THREE.MeshBasicMaterial({ color: 0xffd98a });
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 3.0, 6), wood);
  post.position.y = 1.5;
  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.08, 0.08), iron);
  arm.position.set(0.35, 2.9, 0);
  const box = new THREE.Mesh(new THREE.OctahedronGeometry(0.34), glass);
  box.position.set(0.7, 2.55, 0);
  box.scale.set(1, 1.3, 1);
  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.18, 4).rotateY(Math.PI / 4), new THREE.MeshStandardMaterial({ color: 0xc8a050, roughness: 0.5, metalness: 0.6 }));
  cap.position.set(0.7, 3.06, 0);
  // a flower pot at its foot
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.32, 0.46, 8), new THREE.MeshStandardMaterial({ color: 0xb0583a, roughness: 0.9 }));
  pot.position.y = 0.23;
  const bloom = new THREE.Mesh(new THREE.IcosahedronGeometry(0.42, 0), new THREE.MeshStandardMaterial({ color: 0xe85a6a, roughness: 0.8, flatShading: true }));
  bloom.position.y = 0.6;
  bloom.scale.y = 0.6;
  for (const m of [post, arm, cap, pot]) m.castShadow = true;
  g.add(post, arm, box, cap, pot, bloom);
  g.position.set(x, 0, z);
  g.rotation.y = Math.atan2(x, z) + Math.PI / 2; // the lamp hangs toward the square
  if (lit) {
    const light = new ProxyLight(0xffc870, 60, 18, 1.8);
    light.position.set(0.7, 2.6, 0);
    g.add(light);
  }
  return g;
}

/** Sunmere's fountain, where Haven has its well: a round basin, a column, a bowl and falling water. */
export function fountain(x, z, r) {
  const g = new THREE.Group();
  const stone = new THREE.MeshStandardMaterial({ color: 0xd8c8a4, roughness: 0.9, flatShading: true });
  const water = new THREE.MeshStandardMaterial({ color: 0x4aa8d0, roughness: 0.15, metalness: 0.1, transparent: true, opacity: 0.85 });
  const basin = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.05, r * 1.12, 0.6, 16, 1, true), stone);
  basin.position.y = 0.3;
  const rim = new THREE.Mesh(new THREE.TorusGeometry(r * 1.05, 0.14, 6, 24).rotateX(Math.PI / 2), stone);
  rim.position.y = 0.6;
  const pool = new THREE.Mesh(new THREE.CircleGeometry(r * 1.02, 24).rotateX(-Math.PI / 2), water);
  pool.position.y = 0.46;
  const col = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.28, 1.5, 8), stone);
  col.position.y = 1.1;
  const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.3, 0.3, 12), stone);
  bowl.position.y = 1.9;
  const top = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 6), new THREE.MeshStandardMaterial({ color: 0xf2c860, roughness: 0.4, metalness: 0.5 }));
  top.position.y = 2.2;
  const fall = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.95, 1.4, 16, 1, true), new THREE.MeshBasicMaterial({ color: 0xbfe8ff, transparent: true, opacity: 0.32, side: THREE.DoubleSide, depthWrite: false }));
  fall.position.y = 1.15;
  fall.userData.fall = true;
  for (const m of [basin, rim, col, bowl]) { m.castShadow = true; m.receiveShadow = true; }
  g.add(basin, rim, pool, col, bowl, top, fall);
  g.position.set(x, 0, z);
  g.userData.fall = fall;
  return g;
}

/**
 * Bunting: little flags on sagging strings. segs: [{ a: [x, y, z], b: [x, y, z], sag }].
 */
export function bunting(segs, colors) {
  const tri = new THREE.BufferGeometry();
  tri.setAttribute('position', new THREE.Float32BufferAttribute([-0.24, 0, 0, 0.24, 0, 0, 0, -0.55, 0], 3));
  const per = 10;
  const mesh = new THREE.InstancedMesh(tri, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), segs.length * per);
  const g = new THREE.Group();
  const lineMat = new THREE.LineBasicMaterial({ color: 0x5a4632 });
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1);
  const at = (sg, t) => v.set(sg.a[0] + (sg.b[0] - sg.a[0]) * t, sg.a[1] + (sg.b[1] - sg.a[1]) * t - Math.sin(t * Math.PI) * sg.sag, sg.a[2] + (sg.b[2] - sg.a[2]) * t);
  let k = 0;
  segs.forEach((sg, i) => {
    const pts = [];
    for (let s = 0; s <= 14; s++) pts.push(at(sg, s / 14).clone());
    g.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), lineMat));
    q.setFromAxisAngle(up, Math.atan2(sg.b[0] - sg.a[0], sg.b[2] - sg.a[2]) - Math.PI / 2);
    for (let f = 1; f <= per; f++) {
      mesh.setMatrixAt(k, m4.compose(at(sg, f / (per + 1)), q, one));
      mesh.setColorAt(k, new THREE.Color(colors[(i * 3 + f) % colors.length]));
      k++;
    }
  });
  mesh.count = k;
  g.add(mesh);
  return g;
}

/** Flower beds along the square's edge: small bright blooms, instanced (no shadows: they are tiny). */
export function flowerBeds(radius, colors, gaps) {
  const geo = new THREE.IcosahedronGeometry(0.2, 0);
  const n = 120;
  const mesh = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ roughness: 0.8, flatShading: true }), n);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), s = new THREE.Vector3();
  let seed = 5, k = 0;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < n; i++) {
    const a = rnd() * Math.PI * 2;
    if (gaps.some((ga) => Math.abs(Math.atan2(Math.sin(a - ga), Math.cos(a - ga))) < 0.42)) continue; // the ways in stay clear
    const r = radius + 0.2 + rnd() * 0.7;
    v.set(Math.cos(a) * r, 0.18 + rnd() * 0.1, Math.sin(a) * r);
    const sc = 0.7 + rnd() * 0.7;
    s.set(sc, sc * 0.7, sc);
    mesh.setMatrixAt(k, m4.compose(v, q, s));
    mesh.setColorAt(k, new THREE.Color(colors[Math.floor(rnd() * colors.length)]));
    k++;
  }
  mesh.count = k;
  mesh.receiveShadow = true;
  return mesh;
}

/**
 * KayKit's props by the houses (each town its own: Haven's woodpiles and sacks, Sunmere's market crates) and a
 * banner either side of each landmark's door. Resolves when drawn; `alive()` false: the map changed meanwhile.
 */
export function townProps(g, mapId, houses, smithyAt, alive) {
  return loadProps().then((meshes) => {
    if (!meshes || !alive()) return;
    const list = townPropSpots(mapId, houses, smithyAt); // (1.9.24) the same spots the game makes solid
    const by = new Map();
    for (const p of list) { if (!meshes[p.id]) continue; if (!by.has(p.id)) by.set(p.id, []); by.get(p.id).push(p); }
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), sc = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
    for (const [id, ps] of by) {
      const src = meshes[id];
      const inst = new THREE.InstancedMesh(src.geometry, src.material, ps.length);
      ps.forEach((p, k) => inst.setMatrixAt(k, m4.compose(v.set(p.x, 0, p.z), q.setFromAxisAngle(up, p.rot), sc.setScalar(p.s))));
      inst.castShadow = true;
      inst.receiveShadow = true;
      inst.computeBoundingSphere();
      g.add(inst);
    }
  });
}

/** (1.9.4) The Frostlight Festival: strings of little lights, cold blue, warm white and gold, glowing. */
export function festLights(segs) {
  const per = 12;
  const mesh = new THREE.InstancedMesh(new THREE.SphereGeometry(0.09, 8, 6), new THREE.MeshBasicMaterial({ toneMapped: false }), segs.length * per);
  const g = new THREE.Group();
  const lineMat = new THREE.LineBasicMaterial({ color: 0x2a3440 });
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1);
  const at = (sg, t) => v.set(sg.a[0] + (sg.b[0] - sg.a[0]) * t, sg.a[1] + (sg.b[1] - sg.a[1]) * t - Math.sin(t * Math.PI) * sg.sag, sg.a[2] + (sg.b[2] - sg.a[2]) * t);
  const colors = [new THREE.Color(0x9fe0ff).multiplyScalar(2.2), new THREE.Color(0xfff2d0).multiplyScalar(2.2), new THREE.Color(0xffc860).multiplyScalar(2.2)];
  let k = 0;
  segs.forEach((sg, i) => {
    const pts = [];
    for (let s = 0; s <= 14; s++) pts.push(at(sg, s / 14).clone());
    g.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), lineMat));
    for (let f = 1; f <= per; f++) {
      mesh.setMatrixAt(k, m4.compose(at(sg, f / (per + 1)), q, one));
      mesh.setColorAt(k, colors[(i + f) % colors.length]);
      k++;
    }
  });
  mesh.count = k;
  g.add(mesh);
  return g;
}
