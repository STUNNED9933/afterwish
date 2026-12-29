// The shapes of the world (0.41): every kind of tree, rock and ground cover, built from code.
// Each species returns up to three geometries that share one set of materials per map:
//   solid: matte, vertex-coloured (bark, stone, leaves)
//   gloss: shiny (ice, obsidian, crystal, wet caps)
//   glow:  unlit and bright (embers, gills, runes, star-glass)
// Sizes: a "tree" is drawn for scale 1 (the simulation's circle is 0.55 * scale), a "rock" for
// radius 1 (scaled by the rock's own radius), so nothing you bump into moves or changes size.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { lumpy, paint, makeRnd, noise3 } from './environment.js';

const col = (c) => new THREE.Color(c);

/** Ready a geometry for merging: no uvs, not indexed, with normals. */
function prep(g) {
  if (g.attributes.uv) g.deleteAttribute('uv');
  if (g.attributes.uv1) g.deleteAttribute('uv1');
  if (g.index) g = g.toNonIndexed();
  if (!g.attributes.normal) g.computeVertexNormals();
  return g;
}
/** Paint a whole part one colour, darker toward its own base (soft contact shadow). */
function tint(g, color, { ao = 0.35, top = null, topAmt = 0.6, aoFrom = null, aoTo = null } = {}) {
  g = prep(g);
  return paint(g, color, top, { ao, topAmt, aoFrom, aoTo });
}
/** Paint with a per-vertex function (x, y, z, nx, ny, nz) -> THREE.Color. */
function paintBy(g, fn) {
  g = prep(g);
  const p = g.attributes.position, n = g.attributes.normal;
  const arr = new Float32Array(p.count * 3);
  const c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    fn(c, p.getX(i), p.getY(i), p.getZ(i), n.getX(i), n.getY(i), n.getZ(i));
    arr[i * 3] = c.r; arr[i * 3 + 1] = c.g; arr[i * 3 + 2] = c.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
  return g;
}
const merge = (list) => {
  const parts = list.filter(Boolean).map((g) => {
    const out = prep(g);
    // every part must carry the same attributes
    for (const k of Object.keys(out.attributes)) if (!['position', 'normal', 'color'].includes(k)) out.deleteAttribute(k);
    return out;
  });
  return parts.length ? mergeGeometries(parts) : null;
};
/** A bent cylinder from a to b (a branch, a stem). */
function limb(r0, r1, a, b, seg = 7) {
  const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b);
  const len = va.distanceTo(vb);
  const g = new THREE.CylinderGeometry(r1, r0, len, seg, 2, false);
  g.translate(0, len / 2, 0);
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), vb.clone().sub(va).normalize());
  g.applyQuaternion(q);
  g.translate(va.x, va.y, va.z);
  return g;
}
/** A soft clump of leaves: a lumpy, slightly flattened ball. */
function clump(r, x, y, z, seed, detail = 1) {
  let g = new THREE.IcosahedronGeometry(r, detail).scale(1, 0.78, 1);
  g = lumpy(g, r * 0.22, 2.4 / r, seed);
  g.translate(x, y, z);
  return g;
}
/** A trunk with roots, dark at the base. */
function trunkGeo(h, r0, r1, color, seed = 2, lean = 0) {
  let t = new THREE.CylinderGeometry(r1, r0, h, 9, 4).translate(0, h / 2, 0);
  if (lean) {
    const p = t.attributes.position;
    for (let i = 0; i < p.count; i++) { const y = p.getY(i); p.setX(i, p.getX(i) + lean * (y / h) ** 2); }
  }
  const roots = [0, 1, 2, 3].map((i) => new THREE.ConeGeometry(r0 * 0.45, r0 * 1.7, 5).rotateZ(Math.PI / 2.5).translate(r0 * 0.75, r0 * 0.3, 0).rotateY((i / 4) * Math.PI * 2 + seed));
  const g = lumpy(merge([t, ...roots]), 0.04, 3.1, seed);
  return tint(g, color, { ao: 0.55 });
}

// =====================================================================================
// Trees (scale 1: footprint about 0.55)
// =====================================================================================
export const TREES = {
  /** Round, layered broadleaf (an oak). leaves: [dark, light] */
  broadleaf({ bark = '#4a3626', leaves = ['#183420', '#3a6438'], seed = 1, size = 1 } = {}) {
    const rnd = makeRnd(seed * 977 + 13);
    const trunk = trunkGeo(2.4 * size, 0.36, 0.2, bark, seed);
    const br = [];
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2 + rnd();
      br.push(limb(0.13, 0.06, [0, 1.8 * size, 0], [Math.cos(a) * 0.9 * size, 2.8 * size, Math.sin(a) * 0.9 * size], 5));
    }
    const branches = tint(merge(br), bark, { ao: 0.2 });
    const cl = [];
    const n = 6 + Math.floor(rnd() * 3);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + rnd() * 0.6;
      const d = i === 0 ? 0 : 0.6 + rnd() * 0.55;
      const y = (i === 0 ? 3.9 : 2.9 + rnd() * 0.9) * size;
      cl.push(clump((0.75 + rnd() * 0.45) * size, Math.cos(a) * d * size, y, Math.sin(a) * d * size, seed + i));
    }
    const lo = col(leaves[0]), hi = col(leaves[1]);
    const crown = paintBy(merge(cl), (c, x, y, z, nx, ny) => {
      const k = Math.max(0, Math.min(1, (y - 2.2 * size) / (2.6 * size)));
      c.copy(lo).lerp(hi, 0.1 + 0.45 * k + 0.3 * Math.max(0, ny) + 0.18 * noise3(x * 2.3, y * 2.3, z * 2.3));
    });
    return { solid: merge([trunk, branches, crown]) };
  },
  /** A slim pale birch with a light, airy crown. */
  birch({ leaves = ['#36602e', '#6a8a48'], seed = 3 } = {}) {
    const rnd = makeRnd(seed * 31 + 7);
    let t = new THREE.CylinderGeometry(0.13, 0.24, 3.6, 8, 8).translate(0, 1.8, 0);
    t = paintBy(lumpy(t, 0.02, 4, seed), (c, x, y) => {
      const band = Math.sin(y * 9 + Math.sin(y * 3.1) * 2) > 0.82 ? 0.25 : 0.88;
      c.setRGB(band, band, band * 0.96).multiplyScalar(0.55 + 0.45 * Math.min(1, y / 1.5));
    });
    const cl = [];
    for (let i = 0; i < 5; i++) {
      const a = rnd() * Math.PI * 2, d = 0.25 + rnd() * 0.4;
      cl.push(clump(0.55 + rnd() * 0.3, Math.cos(a) * d, 3.0 + rnd() * 1.4, Math.sin(a) * d, seed + i * 5));
    }
    const lo = col(leaves[0]), hi = col(leaves[1]);
    const crown = paintBy(merge(cl), (c, x, y, z, nx, ny) => c.copy(lo).lerp(hi, 0.35 + 0.5 * Math.max(0, ny) + 0.1 * noise3(x * 3, y * 3, z * 3)));
    return { solid: merge([t, crown]) };
  },
  /** A pine: tiers of drooping cones. snow: how much snow lies on the tiers (0..1). */
  pine({ bark = '#3b2c22', needles = ['#16322a', '#30583e'], snow = 0, seed = 4, tiers = 4 } = {}) {
    const trunk = trunkGeo(1.6, 0.3, 0.18, bark, seed);
    const list = [];
    for (let i = 0; i < tiers; i++) {
      const k = i / (tiers - 1);
      const r = 1.75 - k * 1.15, h = 1.9 - k * 0.5, y = 1.6 + k * 2.9;
      let cone = new THREE.ConeGeometry(r, h, 12, 3, true).translate(0, y + h * 0.35, 0).rotateY(i * 0.7);
      // droop: pull the hem down a little between "branches"
      const p = cone.attributes.position;
      for (let v = 0; v < p.count; v++) {
        const ang = Math.atan2(p.getZ(v), p.getX(v));
        const rr = Math.hypot(p.getX(v), p.getZ(v)) / r;
        p.setY(v, p.getY(v) - Math.max(0, rr - 0.6) * (0.25 + 0.2 * Math.sin(ang * 7 + i)));
      }
      list.push(cone);
    }
    list.push(new THREE.ConeGeometry(0.35, 0.9, 8).translate(0, 1.6 + 2.9 + 1.2, 0));
    const lo = col(needles[0]), hi = col(needles[1]), white = col('#f2f8ff');
    const crown = paintBy(lumpy(merge(list), 0.12, 2.2, seed), (c, x, y, z, nx, ny) => {
      c.copy(lo).lerp(hi, Math.min(1, 0.2 + (y - 1.5) / 5 + 0.15 * noise3(x * 3, y * 3, z * 3)));
      if (snow) c.lerp(white, Math.min(1, Math.max(0, ny - 0.15) * 1.6 * snow + (noise3(x * 5, y * 5, z * 5) > 0.55 ? 0.3 * snow : 0)));
    });
    return { solid: merge([trunk, crown]) };
  },
  /** A weeping willow: a broad, low canopy whose fringe hangs down to the ground. */
  willow({ bark = '#2e2a24', leaves = ['#22402c', '#6a8a4a'], seed = 5 } = {}) {
    const rnd = makeRnd(seed * 53 + 1);
    const trunk = trunkGeo(2.6, 0.42, 0.24, bark, seed, 0.4);
    const cl = [clump(1.15, 0.4, 3.6, 0, seed, 1)];
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + rnd() * 0.4;
      cl.push(clump(0.8 + rnd() * 0.25, 0.4 + Math.cos(a) * 1.05, 3.15 + rnd() * 0.3, Math.sin(a) * 1.05, seed + i));
    }
    const strands = [];
    const n = 40;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + rnd() * 0.15;
      const r = 1.55 + rnd() * 0.35, len = 1.3 + rnd() * 1.3;
      // hanging curtains along the rim, wide enough to read from above as a ragged fringe
      strands.push(new THREE.PlaneGeometry(0.42, len, 1, 3).translate(0, -len / 2 + 0.1, 0).rotateY(-a + Math.PI / 2).translate(0.4 + Math.cos(a) * r, 3.25, Math.sin(a) * r));
    }
    const lo = col(leaves[0]), hi = col(leaves[1]);
    const crown = paintBy(merge([...cl, ...strands]), (c, x, y, z, nx, ny) => c.copy(lo).lerp(hi, Math.min(1, Math.max(0, (y - 1.2) / 3.2) + 0.2 * Math.max(0, ny) + 0.12 * noise3(x * 3, y * 3, z * 3))));
    return { solid: merge([trunk, crown]) };
  },
  /** A dead or burnt tree: bare, twisting branches. ember: glowing cracks (burnt). */
  dead({ bark = '#2a2420', ember = null, seed = 6, tall = 1 } = {}) {
    const rnd = makeRnd(seed * 71 + 9);
    const parts = [trunkGeo(2.2 * tall, 0.34, 0.16, bark, seed, 0.25)];
    const tips = [];
    const grow = (from, dir, len, r, depth) => {
      const to = [from[0] + dir[0] * len, from[1] + dir[1] * len, from[2] + dir[2] * len];
      parts.push(tint(limb(r, r * 0.6, from, to, 5), bark, { ao: 0.1 }));
      if (depth <= 0) { tips.push(to); return; }
      const k = 1 + Math.floor(rnd() * 2);
      for (let i = 0; i <= k; i++) {
        const a = rnd() * Math.PI * 2;
        const nd = [dir[0] * 0.6 + Math.cos(a) * 0.55, dir[1] * 0.7 + 0.35, dir[2] * 0.6 + Math.sin(a) * 0.55];
        const l = Math.hypot(...nd);
        grow(to, nd.map((v) => v / l), len * (0.55 + rnd() * 0.2), r * 0.6, depth - 1);
      }
    };
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2 + rnd();
      const d = [Math.cos(a) * 0.55, 0.8, Math.sin(a) * 0.55];
      const l = Math.hypot(...d);
      grow([0, (1.5 + rnd() * 0.5) * tall, 0], d.map((v) => v / l), 1.1 * tall, 0.13, 2);
    }
    parts.push(tint(limb(0.15, 0.05, [0, 2.1 * tall, 0], [0.1, 3.4 * tall, -0.1], 5), bark, { ao: 0.1 }));
    const out = { solid: merge(parts) };
    if (ember) {
      // glowing splits in the bark, low on the trunk
      const g = [];
      for (let i = 0; i < 5; i++) {
        const a = rnd() * Math.PI * 2, y = 0.2 + rnd() * 1.2;
        g.push(new THREE.BoxGeometry(0.04, 0.35 + rnd() * 0.3, 0.04).rotateZ((rnd() - 0.5) * 0.6).translate(Math.cos(a) * 0.3, y, Math.sin(a) * 0.3));
      }
      out.glow = tint(merge(g), ember, { ao: 0 });
    }
    return out;
  },
  /** A giant mushroom: a curved stem, a wide spotted cap, glowing gills underneath. */
  mushroom({ cap = '#4a2456', stem = '#cfc4b2', gills = '#e86ad8', spots = '#e8d8f0', seed = 7, h = 3.2, w = 1.9 } = {}) {
    const rnd = makeRnd(seed * 13 + 3);
    const bend = (rnd() - 0.5) * 0.6;
    let st = new THREE.CylinderGeometry(0.28, 0.42, h, 10, 6).translate(0, h / 2, 0);
    const p = st.attributes.position;
    for (let i = 0; i < p.count; i++) { const y = p.getY(i) / h; p.setX(i, p.getX(i) + bend * Math.sin(y * Math.PI * 0.8)); }
    const stemG = tint(lumpy(st, 0.03, 4, seed), stem, { ao: 0.5 });
    const top = [bend * 0.95, h, 0];
    let capG = new THREE.SphereGeometry(w, 20, 8, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.55, 1);
    capG = lumpy(capG, 0.08, 1.6, seed);
    capG.translate(top[0], top[1] - 0.05, top[2]);
    const cc = col(cap), edge = col(cap).multiplyScalar(0.55);
    capG = paintBy(capG, (c, x, y) => c.copy(edge).lerp(cc, Math.min(1, (y - top[1]) / (w * 0.4) + 0.2)));
    const dots = [];
    for (let i = 0; i < 9; i++) {
      const a = rnd() * Math.PI * 2, rr = rnd() * 0.8;
      const yy = Math.sqrt(Math.max(0, 1 - rr * rr)) * w * 0.55;
      dots.push(new THREE.SphereGeometry(0.1 + rnd() * 0.12, 6, 3).scale(1, 0.4, 1).translate(top[0] + Math.cos(a) * rr * w, top[1] + yy - 0.02, top[2] + Math.sin(a) * rr * w));
    }
    const under = new THREE.RingGeometry(0.3, w * 0.97, 22, 1).rotateX(Math.PI / 2).translate(top[0], top[1] - 0.04, top[2]);
    return { solid: merge([stemG, capG]), gloss: tint(merge(dots), spots, { ao: 0 }), glow: tint(under, gills, { ao: 0 }) };
  },
  /** A saguaro: a ribbed column with arms that turn upward. */
  saguaro({ skin = '#4e7a3e', seed = 8 } = {}) {
    const rnd = makeRnd(seed * 19 + 5);
    const rib = (g, r) => {
      const p = g.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const a = Math.atan2(p.getZ(i), p.getX(i));
        const k = 1 + 0.09 * Math.cos(a * 10);
        p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k);
      }
      return g;
    };
    const parts = [rib(new THREE.CapsuleGeometry(0.42, 3.6, 4, 20).translate(0, 2.2, 0), 0.42)];
    const arms = 1 + Math.floor(rnd() * 2.5);
    for (let i = 0; i < arms; i++) {
      const a = (i / arms) * Math.PI * 2 + rnd();
      const y = 1.6 + rnd() * 1.3, out = 0.75 + rnd() * 0.2, up = 0.9 + rnd() * 0.9;
      const dx = Math.cos(a), dz = Math.sin(a);
      parts.push(rib(new THREE.CapsuleGeometry(0.24, out, 3, 12).rotateZ(Math.PI / 2).translate(out / 2, 0, 0).rotateY(-a).translate(0, y, 0), 0.24));
      parts.push(rib(new THREE.CapsuleGeometry(0.25, up, 3, 12).translate(dx * out, y + up / 2, dz * out), 0.25));
    }
    const base = col(skin), light = col(skin).offsetHSL(0.02, 0.05, 0.12);
    const g = paintBy(merge(parts), (c, x, y, z, nx, ny, nz) => {
      const a = Math.atan2(z, x);
      c.copy(base).lerp(light, 0.5 + 0.5 * Math.cos(a * 10)).multiplyScalar(0.6 + 0.4 * Math.min(1, y / 1.2));
    });
    return { solid: g };
  },
  /** Basalt columns: a cluster of hexagonal stone pillars. */
  basalt({ stone = '#4a505c', top = '#7a8494', seed = 9, tall = 1 } = {}) {
    const rnd = makeRnd(seed * 41 + 11);
    const parts = [];
    const n = 4 + Math.floor(rnd() * 3);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + rnd() * 0.5, d = i === 0 ? 0 : 0.42 + rnd() * 0.18;
      const h = (i === 0 ? 4.6 : 1.4 + rnd() * 3.2) * tall;
      const r = 0.3 + rnd() * 0.08;
      parts.push(new THREE.CylinderGeometry(r, r * 1.04, h, 6, 1).rotateY(rnd()).translate(Math.cos(a) * d, h / 2, Math.sin(a) * d));
    }
    const s = col(stone), t = col(top);
    return { solid: paintBy(merge(parts), (c, x, y, z, nx, ny) => c.copy(s).lerp(t, ny > 0.9 ? 0.8 : 0.1 * noise3(x * 4, y * 2, z * 4) + 0.08).multiplyScalar(0.55 + 0.45 * Math.min(1, y / 2))) };
  },
  /** Obsidian: tall black glassy shards with molten seams at the foot. */
  obsidian({ glass = '#14101a', seam = '#ff6a1a', seed = 10 } = {}) {
    const rnd = makeRnd(seed * 23 + 17);
    const parts = [];
    for (let i = 0; i < 3; i++) {
      const h = (i === 0 ? 4.2 : 1.8 + rnd() * 1.6);
      const g = new THREE.ConeGeometry(0.42 - i * 0.07, h, 4 + (i % 2), 1).translate(0, h / 2, 0).rotateZ((i ? 1 : 0) * (rnd() - 0.5) * 0.7).rotateY(rnd() * 3);
      g.translate(i ? (rnd() - 0.5) * 0.7 : 0, 0, i ? (rnd() - 0.5) * 0.7 : 0);
      parts.push(g);
    }
    const gl = col(glass);
    const solid = paintBy(merge(parts), (c, x, y, z, nx, ny) => c.copy(gl).multiplyScalar(0.8 + 0.6 * Math.abs(nx)));
    const glow = tint(new THREE.TorusGeometry(0.42, 0.05, 4, 10).rotateX(Math.PI / 2).translate(0, 0.06, 0), seam, { ao: 0 });
    return { gloss: solid, glow };
  },
  /** A crystal cluster: hexagonal prisms with points. */
  crystal({ color = '#8fe8ff', core = '#d8f8ff', seed = 11, tall = 1 } = {}) {
    const rnd = makeRnd(seed * 29 + 3);
    const parts = [];
    const n = 4 + Math.floor(rnd() * 2);
    for (let i = 0; i < n; i++) {
      const h = (i === 0 ? 3.8 : 1.2 + rnd() * 1.8) * tall, r = i === 0 ? 0.42 : 0.18 + rnd() * 0.14;
      const body = new THREE.CylinderGeometry(r, r * 0.9, h, 6, 1).translate(0, h / 2, 0);
      const tip = new THREE.ConeGeometry(r, r * 2.2, 6, 1).translate(0, h + r * 1.1, 0);
      const g = merge([body, tip]);
      const a = rnd() * Math.PI * 2, d = i === 0 ? 0 : 0.35 + rnd() * 0.2;
      g.rotateZ(i ? (0.25 + rnd() * 0.35) * (rnd() < 0.5 ? -1 : 1) : 0).rotateY(a).translate(Math.cos(a) * d, 0, Math.sin(a) * d);
      parts.push(g);
    }
    const c0 = col(color), c1 = col(core);
    return { gloss: paintBy(merge(parts), (c, x, y) => c.copy(c0).lerp(c1, Math.min(1, y / (4.4 * tall)))) };
  },
  /** A broken stone column: fluted shaft snapped off, a drum fallen beside it. */
  pillar({ stone = '#7a7884', moss = '#4a5a3a', seed = 12 } = {}) {
    const rnd = makeRnd(seed * 61 + 5);
    const h = 2.4 + rnd() * 1.6;
    const flute = (g) => {
      const p = g.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const a = Math.atan2(p.getZ(i), p.getX(i)), k = 1 - 0.05 * Math.max(0, Math.cos(a * 12));
        p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k);
        if (p.getY(i) > h - 0.05) p.setY(i, p.getY(i) + (noise3(p.getX(i) * 4, 0, p.getZ(i) * 4) - 0.2) * 0.45);
      }
      return g;
    };
    const shaft = flute(new THREE.CylinderGeometry(0.42, 0.46, h, 24, 6).translate(0, h / 2, 0));
    const base = new THREE.CylinderGeometry(0.62, 0.66, 0.35, 12).translate(0, 0.17, 0);
    const plinth = new THREE.BoxGeometry(1.3, 0.22, 1.3).translate(0, 0.06, 0);
    const drum = flute(new THREE.CylinderGeometry(0.4, 0.4, 0.7, 16, 1)).rotateZ(Math.PI / 2).rotateY(rnd() * 3).translate(0.9, 0.38, 0.5);
    const s = col(stone), m = col(moss);
    return { solid: paintBy(merge([shaft, base, plinth, drum]), (c, x, y, z, nx, ny) => c.copy(s).multiplyScalar(0.6 + 0.4 * Math.min(1, y / 1.2) + 0.12 * noise3(x * 3, y * 3, z * 3)).lerp(m, ny > 0.5 ? 0.45 : y < 0.4 ? 0.35 : 0)) };
  },
  /** Ice spikes jutting from the snow. */
  iceSpikes({ ice = '#9fd8f0', seed = 13 } = {}) {
    return TREES.crystal({ color: ice, core: '#f0fbff', seed, tall: 0.8 });
  },
  /** A spire of gold star-glass on a sandstone foot (Asterfell). */
  glassSpire({ glass = '#ffd890', stone = '#c4a476', seed = 14 } = {}) {
    const c = TREES.crystal({ color: glass, core: '#fff6dc', seed, tall: 1.15 });
    const foot = tint(lumpy(new THREE.CylinderGeometry(0.7, 0.85, 0.5, 8, 1).translate(0, 0.25, 0), 0.05, 3, seed), stone, { ao: 0.4 });
    return { solid: foot, gloss: c.gloss };
  },
  /** A palm-like date tree for the city's courtyards. */
  palm({ bark = '#8a6a44', fronds = ['#4a6a2a', '#9ab048'], seed = 15 } = {}) {
    const rnd = makeRnd(seed * 37 + 1);
    const segs = [];
    const lean = (rnd() - 0.5) * 0.9;
    for (let i = 0; i < 7; i++) {
      const y0 = i * 0.62, y1 = y0 + 0.66;
      segs.push(limb(0.26 - i * 0.015, 0.22 - i * 0.015, [lean * (y0 / 4.3) ** 2, y0, 0], [lean * (y1 / 4.3) ** 2, y1, 0], 7));
    }
    const trunk = tint(merge(segs), bark, { ao: 0.5 });
    const top = [lean, 4.4, 0];
    const fr = [];
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + rnd() * 0.3;
      const leaf = new THREE.PlaneGeometry(0.5, 2.2, 1, 4).translate(0, 1.1, 0);
      const p = leaf.attributes.position;
      for (let v = 0; v < p.count; v++) { const y = p.getY(v); p.setZ(v, -0.4 * (y / 2.2) ** 2 * 2.2); p.setX(v, p.getX(v) * (1 - y / 2.6)); }
      leaf.rotateX(-1.05).rotateY(a).translate(...top);
      fr.push(leaf);
    }
    const lo = col(fronds[0]), hi = col(fronds[1]);
    const crown = paintBy(merge(fr), (c, x, y) => c.copy(lo).lerp(hi, Math.min(1, Math.max(0, (y - 3.4) / 1.2))));
    return { solid: merge([trunk, crown]) };
  },
  // (1.22) Lacuna's own: the Unbound's war totem: a pole and crossbar, grey cloth hung in strips, a red sash, a skull
  totem({ wood = '#3a2e24', cloth = '#8a8680', sash = '#a8282a', bone = '#e0d8c4', seed = 16 } = {}) {
    const rnd = makeRnd(seed * 17 + 3);
    const pole = tint(lumpy(new THREE.CylinderGeometry(0.09, 0.13, 3.4, 7, 4).translate(0, 1.7, 0), 0.02, 4, seed), wood, { ao: 0.5 });
    const bar = tint(new THREE.CylinderGeometry(0.06, 0.06, 1.5, 6).rotateZ(Math.PI / 2).translate(0, 2.9, 0), wood, { ao: 0.2 });
    const strips = [], red = [];
    for (let i = 0; i < 6; i++) {
      const x = -0.65 + i * 0.26, h = 0.8 + rnd() * 0.7;
      const st = new THREE.PlaneGeometry(0.16, h, 1, 3).translate(x, 2.88 - h / 2, 0.02);
      const pz = st.attributes.position;
      for (let v = 0; v < pz.count; v++) pz.setZ(v, 0.02 + 0.06 * Math.sin(pz.getY(v) * 3 + i));
      (i === 2 ? red : strips).push(st);
    }
    const skull = tint(lumpy(new THREE.SphereGeometry(0.17, 8, 6).scale(1, 0.85, 1.15).translate(0, 3.15, 0.05), 0.02, 6, seed), bone, { ao: 0.3 });
    return { solid: merge([pole, bar, skull, tint(merge(strips), cloth, { ao: 0.4 }), tint(merge(red), sash, { ao: 0.2 })]) };
  },
};

// =====================================================================================
// Rocks (radius 1)
// =====================================================================================
export const ROCKS = {
  /** A lumpy boulder with something settled on top (moss, snow, ash, sand). */
  boulder({ stone = '#6a6a72', top = '#5a7a3a', topAmt = 0.6, seed = 1, flat = 0.78 } = {}) {
    let g = new THREE.IcosahedronGeometry(1, 2).scale(1, flat, 1);
    g = lumpy(g, 0.22, 1.6 + (seed % 3) * 0.4, seed * 3.1 + 1);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) if (p.getY(i) < -0.35) p.setY(i, -0.35 + (p.getY(i) + 0.35) * 0.25);
    g.translate(0, 0.3, 0);
    g.computeVertexNormals();
    const s = col(stone), t = top ? col(top) : null;
    return { solid: paintBy(g, (c, x, y, z, nx, ny) => {
      c.copy(s).multiplyScalar(0.62 + 0.38 * Math.min(1, (y + 0.1) / 1) + 0.12 * noise3(x * 3, y * 3, z * 3));
      if (t) c.lerp(t, Math.max(0, Math.min(1, (ny - 0.3) * 1.7 + 0.25 * noise3(x * 5, y * 5, z * 5))) * topAmt);
    }) };
  },
  /** A layered sandstone outcrop with a flat top (a little mesa). */
  mesa({ bands = ['#b07848', '#c89460', '#9a6438'], top = '#d8b078', seed = 2 } = {}) {
    const rnd = makeRnd(seed * 17 + 5);
    const parts = [];
    let y = 0;
    const n = 4;
    for (let i = 0; i < n; i++) {
      const h = 0.35 + rnd() * 0.25, r = 1 - i * 0.12 + rnd() * 0.08;
      parts.push(lumpy(new THREE.CylinderGeometry(r * 0.94, r, h, 11, 1).translate(0, y + h / 2, 0), 0.08, 2, seed + i));
      y += h;
    }
    const B = bands.map(col), T = col(top);
    const g = paintBy(merge(parts), (c, x, yy, z, nx, ny) => {
      const k = Math.floor((yy / y) * 7 + noise3(x * 2, 0, z * 2) * 0.6);
      c.copy(B[((k % 3) + 3) % 3]).multiplyScalar(0.7 + 0.3 * Math.min(1, yy / 0.6));
      if (ny > 0.85) c.lerp(T, 0.7);
    });
    return { solid: g };
  },
  /** A broken piece of castle wall: courses of cut stone, the top ragged. */
  ruinWall({ stone = '#5a5a66', mortar = '#2e2e36', moss = '#3a4a30', seed = 3 } = {}) {
    const rnd = makeRnd(seed * 43 + 7);
    const parts = [];
    const len = 2.2, courses = 6;
    for (let row = 0; row < courses; row++) {
      const y = row * 0.42;
      const cut = len * (0.55 + 0.45 * Math.cos((row / courses) * 1.4)) * (0.8 + rnd() * 0.4); // ragged top
      let x = -len / 2 + (row % 2 ? 0.25 : 0);
      while (x < -len / 2 + cut) {
        const w = 0.45 + rnd() * 0.25;
        parts.push(new THREE.BoxGeometry(w - 0.04, 0.38, 0.62).translate(x + w / 2, y + 0.2, (rnd() - 0.5) * 0.05).rotateY((rnd() - 0.5) * 0.03));
        x += w;
      }
    }
    for (let i = 0; i < 4; i++) parts.push(new THREE.BoxGeometry(0.35 + rnd() * 0.2, 0.3, 0.35).rotateY(rnd() * 3).rotateZ((rnd() - 0.5) * 0.4).translate((rnd() - 0.5) * 2.2, 0.12, 0.55 + rnd() * 0.4));
    const g = merge(parts);
    const s = col(stone), m = col(moss), d = col(mortar);
    return { solid: paintBy(g, (c, x, y, z, nx, ny) => {
      c.copy(s).multiplyScalar(0.7 + 0.3 * Math.min(1, y / 1.5) + 0.15 * noise3(x * 6, y * 6, z * 6));
      if (ny > 0.7) c.lerp(m, 0.55);
      if (Math.abs(ny) < 0.2 && Math.abs(noise3(x * 9, y * 9, z * 9)) < 0.04) c.lerp(d, 0.5);
    }) };
  },
  /** A dark lava rock with glowing veins. */
  lavaRock({ stone = '#2a1e1c', vein = '#ff5a14', seed = 4 } = {}) {
    const b = ROCKS.boulder({ stone, top: '#4a3430', topAmt: 0.4, seed, flat: 0.7 });
    const rnd = makeRnd(seed * 11 + 3);
    const veins = [];
    for (let i = 0; i < 4; i++) {
      const a = rnd() * Math.PI * 2;
      veins.push(new THREE.BoxGeometry(0.05, 0.05, 0.9 + rnd() * 0.5).rotateY(a).translate(Math.cos(a + 1.57) * 0.82, 0.12 + rnd() * 0.3, Math.sin(a + 1.57) * 0.82));
    }
    return { solid: b.solid, glow: tint(merge(veins), vein, { ao: 0 }) };
  },
  /** An ice-crusted boulder: pale stone under snow, glassy blue patches. */
  iceRock({ seed = 5 } = {}) {
    const b = ROCKS.boulder({ stone: '#8aa4b8', top: '#f4faff', topAmt: 0.95, seed, flat: 0.75 });
    let ice = new THREE.IcosahedronGeometry(0.55, 1).scale(1, 1.4, 0.8);
    ice = lumpy(ice, 0.1, 2, seed).translate(0.62, 0.35, 0.2);
    return { solid: b.solid, gloss: tint(ice, '#9ad8f4', { ao: 0.2 }) };
  },
  /** A boulder grown over with small glowing mushrooms. */
  fungusRock({ stone = '#3a2e4a', cap = '#c060ff', seed = 6 } = {}) {
    const b = ROCKS.boulder({ stone, top: '#5a3a6a', topAmt: 0.6, seed });
    const rnd = makeRnd(seed * 7 + 1);
    const caps = [], stems = [];
    for (let i = 0; i < 7; i++) {
      const a = rnd() * Math.PI * 2, d = 0.35 + rnd() * 0.6, h = 0.15 + rnd() * 0.25;
      const x = Math.cos(a) * d, z = Math.sin(a) * d, y = 0.3 + Math.sqrt(Math.max(0, 1 - d * d)) * 0.62;
      stems.push(new THREE.CylinderGeometry(0.03, 0.04, h, 5).translate(x, y + h / 2, z));
      caps.push(new THREE.SphereGeometry(0.09 + rnd() * 0.08, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2).translate(x, y + h, z));
    }
    return { solid: merge([b.solid, tint(merge(stems), '#d8d0c0', { ao: 0.2 })]), glow: tint(merge(caps), cap, { ao: 0 }) };
  },
  /** A big old stump with roots and a ring of shelf fungus. */
  stump({ bark = '#4a3626', wood = '#a07a50', seed = 7 } = {}) {
    const trunk = new THREE.CylinderGeometry(0.75, 0.95, 0.9, 14, 2).translate(0, 0.45, 0);
    const p = trunk.attributes.position;
    for (let i = 0; i < p.count; i++) if (p.getY(i) > 0.85) p.setY(i, 0.9 + noise3(p.getX(i) * 3, 0, p.getZ(i) * 3) * 0.25);
    const roots = [0, 1, 2, 3, 4].map((i) => new THREE.ConeGeometry(0.28, 1.1, 5).rotateZ(Math.PI / 2.3).translate(0.85, 0.15, 0).rotateY((i / 5) * Math.PI * 2 + seed));
    const b = col(bark), w = col(wood);
    const g = paintBy(lumpy(merge([trunk, ...roots]), 0.05, 3, seed), (c, x, y, z, nx, ny) => {
      c.copy(b).multiplyScalar(0.6 + 0.4 * Math.min(1, y / 0.8));
      if (ny > 0.75 && y > 0.7) c.copy(w).multiplyScalar(0.85 + 0.15 * Math.sin(Math.hypot(x, z) * 30));
    });
    return { solid: g };
  },
  /** A rock floating over a small standing stone, a crystal on top (the Sanctum). */
  floating({ stone = '#3a3a6a', crystal = '#9fe0ff', seed = 8 } = {}) {
    const rnd = makeRnd(seed * 5 + 1);
    let isle = new THREE.ConeGeometry(0.95, 1.4, 9, 3).rotateX(Math.PI).translate(0, 1.6, 0);
    const topD = new THREE.CylinderGeometry(0.95, 0.95, 0.25, 9).translate(0, 2.4, 0);
    isle = lumpy(merge([isle, topD]), 0.12, 2, seed);
    const stub = lumpy(new THREE.CylinderGeometry(0.35, 0.6, 0.6, 7).translate(0, 0.3, 0), 0.08, 3, seed + 2);
    const s = col(stone);
    const solid = paintBy(merge([isle, stub]), (c, x, y, z, nx, ny) => c.copy(s).multiplyScalar(0.55 + 0.5 * Math.max(0, ny) + 0.1 * noise3(x * 4, y * 4, z * 4)));
    const cr = TREES.crystal({ color: crystal, seed: seed + 3, tall: 0.35 }).gloss.translate((rnd() - 0.5) * 0.4, 2.5, (rnd() - 0.5) * 0.4);
    return { solid, gloss: cr };
  },
  /** Sandstone ruins of the city: column drums and a carved block. */
  cityRubble({ stone = '#c4a476', dark = '#8a6a48', seed = 9 } = {}) {
    const rnd = makeRnd(seed * 3 + 11);
    const parts = [new THREE.BoxGeometry(1.4, 0.9, 1.0).rotateY(rnd()).translate(-0.2, 0.45, 0)];
    for (let i = 0; i < 3; i++) parts.push(new THREE.CylinderGeometry(0.38, 0.38, 0.6, 14).rotateZ(i ? Math.PI / 2 : 0).rotateY(rnd() * 3).translate((rnd() - 0.3) * 1.3, i ? 0.38 : 1.2, (rnd() - 0.5) * 1.2));
    const s = col(stone), d = col(dark);
    return { solid: paintBy(lumpy(merge(parts), 0.03, 4, seed), (c, x, y, z, nx, ny) => c.copy(d).lerp(s, 0.4 + 0.6 * Math.min(1, y / 0.8) + 0.12 * noise3(x * 5, y * 5, z * 5))) };
  },
  /** A wind-carved storm rock: tall, leaning, grooved. */
  windRock({ stone = '#5a6270', top = '#8a94a4', seed = 10 } = {}) {
    let g = new THREE.CylinderGeometry(0.55, 1, 2.2, 10, 8).translate(0, 1.1, 0);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i);
      p.setX(i, p.getX(i) + y * y * 0.12);
      const k = 1 + 0.12 * Math.sin(y * 5 + seed);
      p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k);
    }
    g = lumpy(g, 0.12, 1.8, seed);
    const s = col(stone), t = col(top);
    return { solid: paintBy(g, (c, x, y, z, nx, ny) => c.copy(s).lerp(t, Math.max(0, ny) * 0.7).multiplyScalar(0.6 + 0.4 * Math.min(1, y / 1.2) + 0.1 * Math.sin(y * 10))) };
  },
  // --- (1.22) Lacuna's own --------------------------------------------------------------------------------
  /** A standing stone: a tall rough slab, a rune cut down its face that glows (an ash-ward, a broken circle's). */
  standingStone({ stone = '#6a6a70', rune = '#7ad8ff', seed = 11, tall = 1, lean = 0.08 } = {}) {
    const rnd = makeRnd(seed * 13 + 5);
    const h = (2.2 + rnd() * 0.9) * tall;
    let g = new THREE.BoxGeometry(0.75, h, 0.4, 2, 6, 2).translate(0, h / 2, 0);
    g = lumpy(g, 0.06, 2.2, seed);
    g.rotateZ((rnd() - 0.5) * lean * 2).rotateX((rnd() - 0.5) * lean);
    const solid = paintBy(g, (c, x, y, z) => c.set(stone).multiplyScalar(0.55 + 0.45 * Math.min(1, y / (h * 0.6)) + 0.08 * noise3(x * 5, y * 3, z * 5)));
    const marks = [];
    for (let k = 0; k < 4; k++) marks.push(new THREE.BoxGeometry(0.06 + rnd() * 0.12, 0.05, 0.02).translate((rnd() - 0.5) * 0.25, h * (0.3 + k * 0.15), 0.21));
    marks.push(new THREE.BoxGeometry(0.04, h * 0.5, 0.02).translate(0, h * 0.5, 0.21));
    const glow = merge(marks);
    glow.rotateZ(0).applyMatrix4(new THREE.Matrix4());
    return { solid, glow: tint(glow, rune, { ao: 0 }) };
  },
  /** A cairn: flat stones stacked by hand, smaller toward the top. */
  cairn({ stone = '#8a8478', moss = '#6a7a3a', seed = 12 } = {}) {
    const rnd = makeRnd(seed * 7 + 9);
    const parts = [];
    let y = 0, r = 0.85;
    for (let k = 0; k < 5; k++) {
      const h = r * (0.42 + rnd() * 0.12);
      parts.push(lumpy(new THREE.SphereGeometry(r, 9, 6).scale(1, h / r, 0.85 + rnd() * 0.2).rotateY(rnd() * 3).translate((rnd() - 0.5) * 0.1, y + h * 0.8, (rnd() - 0.5) * 0.1), 0.05, 3, seed + k));
      y += h * 1.5;
      r *= 0.74;
    }
    const st = col(stone), ms = col(moss);
    return { solid: paintBy(merge(parts), (c, x, yy, z, nx, ny) => c.copy(st).lerp(ms, ny > 0.7 && noise3(x * 4, yy * 4, z * 4) > 0.1 ? 0.55 : 0).multiplyScalar(0.6 + 0.4 * Math.min(1, yy / 1.2))) };
  },
  /** A hide tent of the Unbound: a low cone on poles, a band of red at the hem. */
  tent({ hide = '#7a6e62', trim = '#9a2a26', seed = 13 } = {}) {
    const rnd = makeRnd(seed * 5 + 3);
    const body = lumpy(new THREE.ConeGeometry(1, 1.9, 7, 3, true).translate(0, 0.95, 0), 0.05, 2, seed);
    const flap = new THREE.PlaneGeometry(0.5, 0.9).translate(0, 0.45, 0).rotateY(rnd() * 6).translate(0, 0, 0);
    const hem = new THREE.CylinderGeometry(0.97, 1.0, 0.16, 7, 1, true).translate(0, 0.1, 0);
    const poles = [];
    for (let k = 0; k < 4; k++) { const a = (k / 4) * 6.28 + rnd(); poles.push(limb(0.03, 0.02, [Math.cos(a) * 0.12, 1.6, Math.sin(a) * 0.12], [Math.cos(a) * 0.32, 2.4, Math.sin(a) * 0.32], 4)); }
    return { solid: merge([paintBy(body, (c, x, y) => c.set(hide).multiplyScalar(0.62 + 0.38 * Math.min(1, y / 1.4))), tint(flap, '#3a302a', { ao: 0.2 }), tint(hem, trim, { ao: 0.2 }), tint(merge(poles), '#4a3a2a', { ao: 0.1 })]) };
  },
  /** A bookcase fallen half over under the lake: shelves of swollen books. */
  shelf({ wood = '#3a2a1e', seed = 14 } = {}) {
    const rnd = makeRnd(seed * 3 + 11);
    const frame = [new THREE.BoxGeometry(1.6, 0.1, 0.5).translate(0, 2.2, 0), new THREE.BoxGeometry(0.1, 2.2, 0.5).translate(-0.8, 1.1, 0), new THREE.BoxGeometry(0.1, 2.2, 0.5).translate(0.8, 1.1, 0)];
    for (let k = 0; k < 4; k++) frame.push(new THREE.BoxGeometry(1.6, 0.06, 0.48).translate(0, 0.05 + k * 0.55, 0));
    const books = [], C = ['#6a2a24', '#2a4a5a', '#5a4a24', '#3a5a3a', '#7a6a4a', '#4a3060'];
    for (let k = 0; k < 4; k++) {
      let x = -0.72;
      while (x < 0.68) {
        const w = 0.07 + rnd() * 0.08, h = 0.3 + rnd() * 0.16;
        if (rnd() > 0.15) books.push(paintBy(new THREE.BoxGeometry(w, h, 0.34).rotateZ((rnd() - 0.5) * 0.25).translate(x + w / 2, 0.08 + k * 0.55 + h / 2, 0), (c) => c.set(C[Math.floor(rnd() * C.length)]).multiplyScalar(0.7)));
        x += w + 0.01;
      }
    }
    const g = merge([tint(merge(frame), wood, { ao: 0.35 }), ...books]).rotateX(-0.12 - rnd() * 0.12).rotateZ((rnd() - 0.5) * 0.2);
    return { solid: g };
  },
  /** A haystack: a round stack of golden hay, a little shaggy. */
  haystack({ hay = '#c8a050', seed = 15 } = {}) {
    let g = new THREE.SphereGeometry(1, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.62).scale(0.95, 1.3, 0.95);
    g = lumpy(g, 0.08, 4, seed);
    return { solid: paintBy(g, (c, x, y, z) => c.set(hay).multiplyScalar(0.62 + 0.38 * Math.min(1, y / 1.1) + 0.1 * noise3(x * 9, y * 9, z * 9))) };
  },
  /** A ring of brass half in the ground, toothed like a clock's wheel: time, stopped (the Last Moment). */
  gearRing({ brass = '#c8a050', seed = 16 } = {}) {
    const rnd = makeRnd(seed * 9 + 1);
    const ring = new THREE.TorusGeometry(0.85, 0.11, 6, 28);
    const teeth = [];
    for (let k = 0; k < 18; k++) { const a = (k / 18) * Math.PI * 2; teeth.push(new THREE.BoxGeometry(0.12, 0.18, 0.16).translate(0, 0.98, 0).rotateZ(a)); }
    const spokes = [0, 1, 2].map((k) => new THREE.BoxGeometry(0.07, 1.6, 0.07).rotateZ((k / 3) * Math.PI));
    const g = merge([ring, ...teeth, ...spokes]).rotateX(-Math.PI / 2 + 0.5 + rnd() * 0.6).rotateY(rnd() * 6).translate(0, 0.35, 0);
    return { gloss: tint(g, brass, { ao: 0.2 }) };
  },
};

// =====================================================================================
// Ground cover (decor, not solid: walk right through it). Unit size.
// =====================================================================================
export const DECOR = {
  bush({ leaves = ['#2a4a22', '#5a8a36'], seed = 1, berries = null } = {}) {
    const rnd = makeRnd(seed * 7 + 2);
    const cl = [];
    for (let i = 0; i < 4; i++) cl.push(clump(0.35 + rnd() * 0.2, (rnd() - 0.5) * 0.6, 0.25 + rnd() * 0.15, (rnd() - 0.5) * 0.6, seed + i, 1));
    const lo = col(leaves[0]), hi = col(leaves[1]);
    const out = { solid: paintBy(merge(cl), (c, x, y, z, nx, ny) => c.copy(lo).lerp(hi, Math.min(1, y / 0.6 + 0.2 * ny))) };
    if (berries) {
      const b = [];
      for (let i = 0; i < 6; i++) { const a = rnd() * 6.28; b.push(new THREE.SphereGeometry(0.05, 5, 3).translate(Math.cos(a) * 0.4, 0.35 + rnd() * 0.2, Math.sin(a) * 0.4)); }
      out.gloss = tint(merge(b), berries, { ao: 0 });
    }
    return out;
  },
  fern({ color = ['#2a5a26', '#6aa040'], seed = 2 } = {}) {
    const fr = [];
    for (let i = 0; i < 7; i++) {
      const leaf = new THREE.PlaneGeometry(0.16, 0.8, 1, 3).translate(0, 0.4, 0);
      const p = leaf.attributes.position;
      for (let v = 0; v < p.count; v++) { const y = p.getY(v); p.setZ(v, -0.3 * (y / 0.8) ** 2); }
      leaf.rotateX(-0.7).rotateY((i / 7) * Math.PI * 2 + seed);
      fr.push(leaf);
    }
    const lo = col(color[0]), hi = col(color[1]);
    return { solid: paintBy(merge(fr), (c, x, y) => c.copy(lo).lerp(hi, Math.min(1, y / 0.45))) };
  },
  flowers({ colors = ['#ffd84a', '#ff7aa8', '#ffffff', '#a88aff'], seed = 3 } = {}) {
    const rnd = makeRnd(seed * 13 + 5);
    const stems = [], heads = [];
    const C = colors.map(col);
    for (let i = 0; i < 9; i++) {
      const x = (rnd() - 0.5) * 0.9, z = (rnd() - 0.5) * 0.9, h = 0.2 + rnd() * 0.2;
      stems.push(new THREE.CylinderGeometry(0.012, 0.015, h, 3).translate(x, h / 2, z));
      const hd = new THREE.IcosahedronGeometry(0.055, 0).translate(x, h, z);
      heads.push(paintBy(hd, (c) => c.copy(C[i % C.length])));
    }
    return { solid: merge([tint(merge(stems), '#3a6a2a', { ao: 0.3 }), ...heads]) };
  },
  log({ bark = '#4a3424', wood = '#9a7450', seed = 4 } = {}) {
    const g = new THREE.CylinderGeometry(0.22, 0.26, 2.2, 10, 3).rotateZ(Math.PI / 2).translate(0, 0.2, 0);
    const b = col(bark), w = col(wood);
    return { solid: paintBy(lumpy(g, 0.03, 4, seed), (c, x, y, z, nx) => c.copy(Math.abs(nx) > 0.9 ? w : b).multiplyScalar(0.7 + 0.3 * Math.min(1, y / 0.35))) };
  },
  reeds({ color = ['#3a4a2a', '#9aa060'], seed = 5 } = {}) {
    const rnd = makeRnd(seed * 3 + 9);
    const r = [], heads = [];
    for (let i = 0; i < 9; i++) {
      const x = (rnd() - 0.5) * 0.5, z = (rnd() - 0.5) * 0.5, h = 0.9 + rnd() * 0.8;
      r.push(new THREE.ConeGeometry(0.025, h, 3).translate(x, h / 2, z).rotateZ((rnd() - 0.5) * 0.2));
      if (i % 3 === 0) heads.push(new THREE.CapsuleGeometry(0.045, 0.18, 2, 5).translate(x, h * 0.85, z));
    }
    const lo = col(color[0]), hi = col(color[1]);
    return { solid: merge([paintBy(merge(r), (c, x, y) => c.copy(lo).lerp(hi, Math.min(1, y / 1.4))), tint(merge(heads), '#5a3a22', { ao: 0 })]) };
  },
  lilypads({ seed = 6 } = {}) {
    const rnd = makeRnd(seed * 5 + 3);
    const p = [], fl = [];
    for (let i = 0; i < 4; i++) {
      const r = 0.18 + rnd() * 0.15, x = (rnd() - 0.5) * 1.2, z = (rnd() - 0.5) * 1.2;
      p.push(new THREE.CircleGeometry(r, 9, 0.3, Math.PI * 2 - 0.4).rotateX(-Math.PI / 2).translate(x, 0.04, z));
      if (i === 0) fl.push(new THREE.ConeGeometry(0.07, 0.1, 6).rotateX(Math.PI).translate(x, 0.1, z));
    }
    return { solid: merge([tint(merge(p), '#3a6a32', { ao: 0 }), tint(merge(fl), '#ffd0e8', { ao: 0 })]) };
  },
  bones({ seed = 7 } = {}) {
    const rnd = makeRnd(seed * 9 + 1);
    const parts = [new THREE.SphereGeometry(0.16, 8, 6).scale(1, 0.85, 1.2).translate(0, 0.12, 0)];
    for (let i = 0; i < 4; i++) parts.push(new THREE.CapsuleGeometry(0.03, 0.5, 2, 5).rotateZ(Math.PI / 2).rotateY(rnd() * 3).translate((rnd() - 0.5) * 0.8, 0.04, (rnd() - 0.5) * 0.8));
    for (let i = 0; i < 4; i++) parts.push(new THREE.TorusGeometry(0.22 - i * 0.03, 0.02, 3, 8, Math.PI).rotateY(1.57).translate(0.55, 0.03, -0.2 + i * 0.12));
    return { solid: tint(merge(parts), '#e8dcc0', { ao: 0.25 }) };
  },
  embers({ seed = 8 } = {}) {
    // a fire that has burned down: (2.44.0) charred lumps greyed with ash on top, and the heat showing between them (it was eight bright orange dice)
    const rnd = makeRnd(seed * 3 + 1);
    const s = [], hot = new THREE.CircleGeometry(0.44, 14).rotateX(-Math.PI / 2).translate(0, 0.025, 0), hp = hot.attributes.position;
    for (let i = 1; i < hp.count; i++) { const k = 0.7 + 0.45 * noise3(hp.getX(i) * 5 + seed, 1.7, hp.getZ(i) * 5); hp.setX(i, hp.getX(i) * k); hp.setZ(i, hp.getZ(i) * k); }
    for (let i = 0; i < 13; i++) {
      const a = i * 2.4 + rnd() * 0.5, r = 0.07 + 0.36 * Math.sqrt(i / 13), k = 0.075 + rnd() * 0.06, long = i % 4 === 0 ? 2.1 : 1.2;
      s.push(new THREE.IcosahedronGeometry(k, 1).scale(long, 0.75, 0.95).rotateY(rnd() * 6).translate(Math.cos(a) * r, 0.03 + rnd() * 0.02, Math.sin(a) * r));
    }
    const ash = new THREE.Color('#8a827c'), coal = new THREE.Color('#1c1614'), core = new THREE.Color('#ff9a3c'), rim = new THREE.Color('#6a1804');
    return {
      solid: paintBy(merge(s), (c, x, y, z) => c.copy(coal).lerp(ash, Math.max(0, Math.min(1, (y - 0.07) * 14)) * (0.35 + 0.5 * noise3(x * 14, y * 14, z * 14)))),
      glow: paintBy(hot, (c, x, y, z) => c.copy(core).lerp(rim, Math.min(1, Math.hypot(x, z) / 0.4 + 0.25 * noise3(x * 9, 3, z * 9)))),
    };
  },
  smallCrystals({ color = '#9fe0ff', seed = 9 } = {}) {
    const c = TREES.crystal({ color, seed, tall: 0.18 });
    return { gloss: c.gloss.scale(0.6, 1, 0.6) };
  },
  tombstone({ stone = '#6a6a74', seed = 10 } = {}) {
    const rnd = makeRnd(seed * 7 + 1);
    const top = new THREE.CylinderGeometry(0.3, 0.3, 0.14, 12, 1, false, 0, Math.PI).rotateX(Math.PI / 2).rotateZ(Math.PI / 2).rotateY(Math.PI / 2).translate(0, 0.75, 0);
    const slab = new THREE.BoxGeometry(0.6, 0.75, 0.14).translate(0, 0.37, 0);
    const g = merge([slab, top]).rotateZ((rnd() - 0.5) * 0.3).rotateX((rnd() - 0.5) * 0.25);
    return { solid: paintBy(g, (c, x, y, z) => c.set(stone).multiplyScalar(0.6 + 0.4 * Math.min(1, y / 0.7) + 0.1 * noise3(x * 8, y * 8, z * 8))) };
  },
  snowDrift({ seed = 11 } = {}) {
    let g = new THREE.SphereGeometry(1, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2).scale(0.9, 0.16, 0.5);
    g = lumpy(g, 0.05, 2, seed);
    return { solid: tint(g, '#c8d8e6', { ao: 0.3 }) };
  },
  /** (1.64.1) A few small mushrooms at a tree's foot (the kit has painted ones: naturekit.js; these are the drawn stand-in). */
  mushrooms({ cap = '#c8743a', seed = 14 } = {}) {
    const rnd = makeRnd(seed * 5 + 3);
    const st = [], cp = [];
    for (let i = 0; i < 4; i++) {
      const x = (rnd() - 0.5) * 0.5, z = (rnd() - 0.5) * 0.5, h = 0.12 + rnd() * 0.2;
      st.push(new THREE.CylinderGeometry(0.03, 0.04, h, 5).translate(x, h / 2, z));
      cp.push(new THREE.SphereGeometry(0.08 + rnd() * 0.07, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.6, 1).translate(x, h, z));
    }
    return { solid: merge([tint(merge(st), '#e0d8c8', { ao: 0.2 }), tint(merge(cp), cap, { ao: 0.1, top: '#f0e0c8', topAmt: 0.15 })]) };
  },
  sporeCaps({ cap = '#ff8ae8', seed = 12 } = {}) {
    const rnd = makeRnd(seed * 3 + 5);
    const st = [], cp = [];
    for (let i = 0; i < 5; i++) {
      const x = (rnd() - 0.5) * 0.6, z = (rnd() - 0.5) * 0.6, h = 0.2 + rnd() * 0.35;
      st.push(new THREE.CylinderGeometry(0.03, 0.045, h, 5).translate(x, h / 2, z));
      cp.push(new THREE.SphereGeometry(0.08 + rnd() * 0.09, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.7, 1).translate(x, h, z));
    }
    return { solid: tint(merge(st), '#e0d8c8', { ao: 0.2 }), glow: tint(merge(cp), cap, { ao: 0 }) };
  },
  pottery({ seed = 13 } = {}) {
    const rnd = makeRnd(seed * 3 + 7);
    const parts = [];
    for (let i = 0; i < 3; i++) {
      const pts = [];
      const h = 0.35 + rnd() * 0.25;
      for (let k = 0; k <= 8; k++) { const t = k / 8; pts.push(new THREE.Vector2(0.06 + Math.sin(t * Math.PI) * (0.13 + rnd() * 0.02) + (t > 0.9 ? 0.03 : 0), t * h)); }
      parts.push(new THREE.LatheGeometry(pts, 10).translate((rnd() - 0.5) * 0.6, 0, (rnd() - 0.5) * 0.6));
    }
    return { solid: tint(merge(parts), '#b8784a', { ao: 0.4 }) };
  },
  ashPile({ seed = 14 } = {}) {
    let g = new THREE.SphereGeometry(1, 10, 5, 0, Math.PI * 2, 0, Math.PI / 2).scale(0.55, 0.12, 0.45);
    g = lumpy(g, 0.05, 2.5, seed);
    return { solid: tint(g, '#5e5852', { ao: 0.25 }) };
  },
  // --- (1.22) Lacuna's own --------------------------------------------------------------------------------
  /** Wheat: a sheaf of golden stalks with heavy heads (Brightwater's fields). */
  wheat({ color = ['#a8843a', '#f0d070'], seed = 17 } = {}) {
    const rnd = makeRnd(seed * 11 + 3);
    const st = [], hd = [];
    for (let i = 0; i < 16; i++) {
      const x = (rnd() - 0.5) * 1.5, z = (rnd() - 0.5) * 1.5, h = 0.6 + rnd() * 0.4, lean = (rnd() - 0.5) * 0.3;
      st.push(new THREE.CylinderGeometry(0.012, 0.018, h, 3, 1).translate(0, h / 2, 0).rotateZ(-lean).translate(x, 0, z)); // (light: a field has hundreds)
      hd.push(new THREE.ConeGeometry(0.07, 0.3, 4, 1).rotateX(Math.PI).translate(x + lean * h, h + 0.12, z)); // (heads big enough to read from above)
    }
    const lo = col(color[0]), hi = col(color[1]);
    return { solid: merge([paintBy(merge(st), (c, x, y) => c.copy(lo).lerp(hi, Math.min(1, y / 0.8))), tint(merge(hd), color[1], { ao: 0 })]) };
  },
  /** Heather: low rounded mounds of tiny purple flowers on dark stems (Cairnfold's moor). */
  heather({ colors = ['#6a3a7a', '#b070c8'], seed = 18 } = {}) {
    const rnd = makeRnd(seed * 5 + 13);
    const cl = [];
    for (let i = 0; i < 5; i++) cl.push(clump(0.22 + rnd() * 0.14, (rnd() - 0.5) * 0.9, 0.1, (rnd() - 0.5) * 0.9, seed + i, 0)); // (light: the moor is covered in it)
    const lo = col(colors[0]), hi = col(colors[1]);
    return { solid: paintBy(merge(cl), (c, x, y, z, nx, ny) => c.copy(lo).lerp(hi, Math.max(0, ny) * 0.8 + 0.25 * noise3(x * 9, y * 9, z * 9))) };
  },
  /** Fallen leaves in a drift (the Watchtower's autumn). */
  leafPile({ colors = ['#a8361a', '#f0a030'], seed = 19 } = {}) {
    // (2.87.1) leaves, each one of them, lying as they fell: a smooth lump of leaf colour looked like a bean
    const rnd = makeRnd(seed * 5 + 3), L = [];
    for (let k = 0; k < 26; k++) { const a = rnd() * 6.283, r = Math.sqrt(rnd()) * 0.95, w = 0.1 + rnd() * 0.08; L.push(new THREE.CircleGeometry(w, 5).scale(1.35, 0.8, 1).rotateX(-Math.PI / 2 + (rnd() - 0.5) * 0.7).rotateY(rnd() * 6.283).translate(Math.cos(a) * r, 0.03 + 0.09 * (1 - r) * rnd(), Math.sin(a) * r * 0.8)); }
    const lo = col(colors[0]), hi = col(colors[1]);
    return { solid: paintBy(merge(L), (c, x, y, z) => c.copy(lo).lerp(hi, 0.5 + 0.5 * noise3(x * 5, y * 5, z * 5))) };
  },
  /** Pages lying where the lake let them fall (the Drowned Archive). */
  pages({ seed = 20 } = {}) {
    const rnd = makeRnd(seed * 3 + 1);
    const ps = [];
    for (let i = 0; i < 5; i++) ps.push(new THREE.PlaneGeometry(0.22, 0.3).rotateX(-Math.PI / 2 + (rnd() - 0.5) * 0.4).rotateY(rnd() * 6).translate((rnd() - 0.5) * 0.8, 0.03 + i * 0.004, (rnd() - 0.5) * 0.8));
    return { solid: tint(merge(ps), '#e8e0c8', { ao: 0 }) };
  },
  /** Kelp: tall wavering ribbons (the Drowned Archive). */
  kelp({ color = ['#1a4a32', '#5aa060'], seed = 21 } = {}) {
    const rnd = makeRnd(seed * 7 + 2);
    const rb = [];
    for (let i = 0; i < 5; i++) {
      const h = 1.2 + rnd() * 1.4, x = (rnd() - 0.5) * 0.5, z = (rnd() - 0.5) * 0.5;
      const g = new THREE.PlaneGeometry(0.14, h, 1, 8).translate(0, h / 2, 0);
      const p = g.attributes.position;
      for (let v = 0; v < p.count; v++) { const y = p.getY(v); p.setX(v, p.getX(v) + 0.12 * Math.sin(y * 2.4 + i)); p.setZ(v, 0.08 * Math.cos(y * 1.8 + i)); }
      rb.push(g.rotateY(rnd() * 6).translate(x, 0, z));
    }
    const lo = col(color[0]), hi = col(color[1]);
    return { solid: paintBy(merge(rb), (c, x, y) => c.copy(lo).lerp(hi, Math.min(1, y / 2))) };
  },
};
