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
import { loadProps } from './buildings.js';

export const TOWN_STYLES = {
  town: {
    set: ['tavern_red', 'home_a_red', 'church_red', 'home_b_red', 'windmill_red', 'home_a_green'],
    smithy: 'blacksmith_red',
    well: 'well_red',
    lights: 'fire',
    props: [['lumber', 'sack'], ['barrel', 'barrel', 'sack'], ['crate', 'barrow'], ['lumber', 'crate_s'], ['sack', 'sack', 'barrel'], ['crate_open', 'barrel']],
    flags: ['flag_red'],
  },
  sunmere: {
    set: ['home_a_yellow', 'tavern_yellow', 'home_b_yellow', 'market_yellow', 'blacksmith_yellow', 'windmill_yellow', 'home_a_yellow', 'home_b_yellow'],
    // the story's places, each the house nearest where its sign stands (story.js SIGNS)
    landmarks: [{ at: [7.8, -2.2], id: 'barracks_yellow', name: 'guild' }, { at: [-10.4, 3.6], id: 'church_yellow', name: 'temple' }, { at: [2.8, -10.2], id: 'tower_b_yellow', name: 'records' }],
    well: 'fountain',
    lights: 'lantern',
    plaza: { stone: [34, 40, 56, 66], line: 'rgba(110, 70, 36, 0.6)', sun: true },
    props: [['crate', 'crate_s'], ['barrel', 'crate_bs'], ['crate_long', 'sack'], ['crate_open', 'barrel'], ['sack', 'crate_s', 'crate_s']],
    flags: ['flag_yellow', 'flag_blue'],
    bunting: [0xf0c040, 0x3a7ad8, 0xf6f0e0, 0xd84a3a, 0x5ab870],
    flowers: [0xf0d040, 0xe85a6a, 0xf6f0f8, 0x9a6ad8, 0xf0a040],
  },
  wishkeep: {
    homes: ['home_a_blue', 'home_b_blue', 'tavern_blue', 'windmill_blue', 'lumbermill_blue', 'home_a_green', 'watermill_blue', 'market_blue'],
  },
};

export function townStyle(map) {
  return (map && TOWN_STYLES[map.wishkeep ? 'wishkeep' : map.id]) || null;
}

/**
 * Which building each of a town's houses becomes: the story's places first (each the nearest free house to its
 * spot), then the town's set in turn. houses: [{ x, z }]. Returns ids, one a house.
 */
export function pickTownBuildings(style, houses, smithyAt = null) {
  const out = new Array(houses.length).fill(null);
  const near = (x, z) => {
    let best = -1, bd = 1e9;
    houses.forEach((h, i) => {
      if (out[i]) return;
      const d = Math.hypot(h.x - x, h.z - z);
      if (d < bd) { bd = d; best = i; }
    });
    return best;
  };
  for (const lm of style.landmarks || []) {
    const i = near(lm.at[0], lm.at[1]);
    if (i >= 0) out[i] = lm.id;
  }
  if (smithyAt && style.smithy) {
    const i = near(smithyAt[0], smithyAt[1]);
    if (i >= 0) out[i] = style.smithy;
  }
  let k = 0;
  for (let i = 0; i < out.length; i++) if (!out[i]) out[i] = style.set[k++ % style.set.length];
  return out;
}

/** A town square's stones, painted: warm sandstone rings, a sun laid in the middle (Sunmere). */
export function plazaTexture(P) {
  const S = 1024, c = S / 2;
  const cv = document.createElement('canvas');
  cv.width = cv.height = S;
  const g = cv.getContext('2d');
  let seed = 19;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const [h0, h1, l0, l1] = P.stone;
  g.fillStyle = `hsl(${h0}, 30%, ${l0 - 14}%)`;
  g.fillRect(0, 0, S, S);
  const rings = 10;
  for (let i = rings; i >= 1; i--) {
    const r1 = (i / rings) * c, r0 = ((i - 1) / rings) * c;
    const n = Math.max(6, Math.round(i * 6));
    const off = rnd() * Math.PI;
    for (let k = 0; k < n; k++) {
      const a0 = off + (k / n) * Math.PI * 2, a1 = off + ((k + 1) / n) * Math.PI * 2;
      g.fillStyle = `hsl(${h0 + rnd() * (h1 - h0)}, ${34 + rnd() * 14}%, ${l0 + rnd() * (l1 - l0)}%)`;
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
    // a terracotta band at the edge
    g.strokeStyle = 'rgba(170, 82, 50, 0.85)';
    g.lineWidth = 22;
    g.beginPath();
    g.arc(c, c, c - 14, 0, Math.PI * 2);
    g.stroke();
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
    const light = new THREE.PointLight(0xffc870, 60, 18, 1.8);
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
export function townProps(g, style, houses, landmarkIdx, alive) {
  return loadProps().then((meshes) => {
    if (!meshes || !alive()) return;
    const SC = 3.4;
    const R = { barrel: 0.45, crate: 0.5, crate_s: 0.32, crate_bs: 0.32, crate_long: 0.6, crate_open: 0.55, sack: 0.3, lumber: 1.1, barrow: 0.7 };
    const list = [];
    houses.forEach((h, i) => {
      const a = Math.atan2(h.z, h.x), tx = -Math.sin(a), tz = Math.cos(a), ix = -Math.cos(a), iz = -Math.sin(a);
      if (landmarkIdx.has(i)) {
        // banners either side of the door (the door faces the square)
        const flags = style.flags || ['flag_red'];
        for (const sd of [-1, 1]) list.push({ id: flags[(i + (sd > 0 ? 1 : 0)) % flags.length], x: h.x + ix * (h.hd + 0.9) + tx * sd * (h.hw + 0.3), z: h.z + iz * (h.hd + 0.9) + tz * sd * (h.hw + 0.3), rot: a + Math.PI / 2, s: 2.6 });
        return;
      }
      const set = style.props[i % style.props.length];
      const side = i % 2 ? 1 : -1;
      set.forEach((id, k) => {
        const along = h.hw + 0.6 + (R[id] || 0.4) * SC * 0.6, back = (k - (set.length - 1) / 2) * 1.1;
        list.push({ id, x: h.x + tx * side * along + ix * back, z: h.z + tz * side * along + iz * back, rot: a + k * 0.7 + i, s: SC });
      });
    });
    const by = new Map();
    for (const p of list) { if (!meshes[p.id]) continue; if (!by.has(p.id)) by.set(p.id, []); by.get(p.id).push(p); }
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), sc = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
    for (const [id, ps] of by) {
      const src = meshes[id];
      const inst = new THREE.InstancedMesh(src.geometry, new THREE.MeshLambertMaterial({ map: src.material.map || null }), ps.length);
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
