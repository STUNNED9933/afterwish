// (18 Dec) One skinned draw for the visible armour. The heroes' bind poses face +X,
// +Y up, +Z right. Fit in that space, before any animation or world scaling.
import * as THREE from 'three';
import { RARITIES } from '../sim/items.js';
import { WEAR_SLOTS } from '../sim/appearance.js';

const metal = {
  1: [0x684637, 0xd3ab73], 10: [0x246056, 0xe2c17c], 30: [0x475574, 0xcad4dd],
  50: [0x508da9, 0xe1faff], 70: [0x673967, 0xe3aa75], 90: [0x39376a, 0xffdb9a],
  100: [0x166878, 0x9bf4e7], 120: [0x402958, 0xd5a4ff], 140: [0x697cb8, 0xffebc5],
  160: [0x742635, 0xff9945], 180: [0x857057, 0xffed98], 200: [0x35365e, 0xffdc8c],
};
const V = THREE.Vector3;
const measurements = new WeakMap();

function measure(body) {
  if (measurements.has(body.geometry)) return measurements.get(body.geometry);
  const bones = {};
  body.skeleton.bones.forEach((b, i) => {
    bones[b.name] = { i, p: new V().setFromMatrixPosition(body.skeleton.boneInverses[i].clone().invert()) };
  });
  if (!bones.Head || !bones.Spine02) return null;
  const pos = body.geometry.attributes.position, head = bones.Head.p, chest = bones.Spine02.p;
  const brow = new THREE.Box3(), v = new V();
  let front = chest.x;
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i).applyMatrix4(body.bindMatrix);
    if (v.y > head.y + .113 && v.y < head.y + .185 && v.x > head.x - .19 && Math.abs(v.z - head.z) < .18) brow.expandByPoint(v);
    if (Math.abs(v.y - chest.y) < .105 && Math.abs(v.z - chest.z) < .125) front = Math.max(front, v.x);
  }
  const fit = { bones, brow, front };
  measurements.set(body.geometry, fit);
  return fit;
}

// Strips follow an elliptical cross section. Each row specifies height, depth,
// half width, finish and optionally a V-shaped dip at the centre of the plate.
export function makeWearables(body, codes) {
  const fit = measure(body);
  if (!fit) return null;
  const { bones, brow, front } = fit;
  const xyz = [], indices = [], weights = [], colors = [], faces = [];
  let paint, detail;
  function vertex(v, bone, finish, shade = 1, other = bone, blend = 0) {
    const index = xyz.length / 3;
    xyz.push(v.x, v.y, v.z);
    indices.push(bone.i, other.i, 0, 0);
    weights.push(1 - blend, blend, 0, 0);
    const c = paint[finish];
    colors.push(c.r * shade, c.g * shade, c.b * shade);
    return index;
  }
  function band(bone, center, rows, arc = Math.PI, slope = 0, secondary = bone, blend = 0) {
    const steps = arc === Math.PI ? 20 : 12;
    for (let j = 0; j < rows.length; j++) {
      const [y, x, z, finish, dip = 0] = rows[j];
      for (let k = 0; k <= steps; k++) {
        const t = (2 * k / steps - 1) * arc, side = Math.sin(t) * z;
        const p = new V(Math.cos(t) * x, y - dip * Math.max(0, 1 - Math.abs(t)) + side * slope, side).add(center);
        const a = vertex(p, bone, finish, .78 + .22 * Math.cos(t), secondary, blend);
        if (j && k) {
          const b = a - steps - 1;
          faces.push(b - 1, a - 1, a, b - 1, a, b);
        }
      }
    }
  }
  // Faceted inset stones, raised bosses and swept leaves. The crest has a
  // ridge along the centre and a darker reverse for the rear view.
  function crest(bone, center, w, h, depth, finish, sweep = 0) {
    const a = vertex(center.clone().add(new V(depth, 0, 0)), bone, finish, 1.65);
    vertex(center.clone().add(new V(-depth, 0, 0)), bone, finish, .45);
    for (const [y, z, shade] of [[h, sweep, 1.35], [0, w, .85], [-h, -sweep * .35, .45], [0, -w, .65]]) {
      vertex(center.clone().add(new V(0, y, z)), bone, finish, shade);
    }
    for (let k = 0; k < 4; k++) {
      const b = a + 2 + k, c = a + 2 + (k + 1) % 4;
      faces.push(a, b, c, a + 1, c, b);
    }
  }
  function jewel(bone, p, r) {
    crest(bone, p, r, r * 1.4, r * .47, 1);
    crest(bone, p.clone().add(new V(r * .38, 0, 0)), r * .63, r * .95, r * .48, 2);
  }

  for (let i = 0; i < WEAR_SLOTS.length; i++) {
    const code = codes[i];
    if (!code) continue;
    const tier = code >> 5, boss = !!(code & 8);
    const [base, edge] = metal[tier] || metal[1];
    paint = [new THREE.Color(base), new THREE.Color(edge), new THREE.Color(RARITIES[code & 7]?.color || edge).multiplyScalar(1.6)];
    detail = boss || tier >= 160 ? 2 : tier >= 50 ? 1 : 0;
    switch (WEAR_SLOTS[i]) {
      case 'helm': {
        if (brow.isEmpty()) break;
        const bone = bones.Head, p = brow.getCenter(new V());
        p.y += .024;
        // Ignore quivers, braids and hood tails behind the skull.
        p.z = bone.p.z;
        p.x = Math.max(p.x, brow.max.x - .175);
        const rx = (brow.max.x - p.x) + .012, rz = Math.min(.161, (brow.max.z - brow.min.z) * .5) + .009;
        band(bone, p, [[-.035, rx, rz, 1, .018], [-.026, rx + .004, rz + .004, 1, .018],
          [-.018, rx, rz, 0, .018], [.014, rx, rz, 0], [.021, rx + .005, rz + .005, 1], [.032, rx, rz, 1]]);
        jewel(bone, p.clone().add(new V(rx + .005, .004, 0)), .041);
        for (const s of [-1, 1]) {
          for (let n = 0; n <= detail; n++) {
            const leaf = p.clone().add(new V(rx * (.62 - n * .29), .027 + n * .01, s * rz * (.78 + n * .11)));
            crest(bone, leaf, .036, .052 + detail * .016, .025, n === 1 ? 0 : 1, s * .058);
          }
        }
        break;
      }
      case 'chest': {
        const bone = bones.Spine02, p = bone.p, x = Math.max(.117, front - p.x + .023);
        band(bone, p, [[-.075, x * .84, .14, 1, .053 + detail * .015], [-.061, x * .94, .151, 1, .051 + detail * .015],
          [-.043, x, .16, 0, .045 + detail * .015], [.033, x + .004, .18, 0, .039], [.057, x + .01, .187, 1, .044],
          [.073, x + .01, .19, 1, .044], [.087, x, .178, 0, .037], [.102, x * .9, .16, 1, .029]], 1.38);
        jewel(bone, p.clone().add(new V(x + .017, .015, 0)), .043 + detail * .004);
        if (detail) for (const s of [-1, 1]) {
          crest(bone, p.clone().add(new V(x - .002, .015, s * .076)), .019, .051, .018, 1, s * .05);
        }
        for (const [side, sign] of [['L', -1], ['R', 1]]) {
          const arm = bones[side + '_Upperarm'], shoulder = bones[side + '_Clavicle'];
          if (!arm || !shoulder) continue;
          const center = arm.p.clone().add(new V(0, -.005, sign * .038));
          // (23 Dec) three plates lapped down the arm, closer to it: one round dome as wide as the head read as a ball on
          // each shoulder (Ko Ko's own eye for "too big and clunky" on the staffs, turned on the armour)
          const r = .097 + detail * .004, q = r * .95, t = r * .82;
          band(arm, center, [[-.074, r - .004, r - .004, 1], [-.064, r + .009, r + .009, 1], [-.053, r + .004, r + .004, 0], [-.020, q, q, 0],
            [-.019, q + .011, q + .011, 1], [-.009, q + .008, q + .008, 1], [.000, q, q, 0], [.032, t, t, 0],
            [.033, t + .011, t + .011, 1], [.043, t + .007, t + .007, 1], [.051, t - .002, t - .002, 0], [.080, r * .52, r * .55, 0], [.096, .002, .002, 0]],
            Math.PI, -sign * .3, shoulder, .66);
        }
        break;
      }
      case 'boots':
        for (const side of ['L', 'R']) {
          const calf = bones[side + '_Calf'], foot = bones[side + '_Foot'];
          if (!calf || !foot) continue;
          const p = calf.p.clone().lerp(foot.p, .57), h = (calf.p.y - foot.p.y) * .32;
          // (23 Dec) shaped to the shin and drawn in at the knee: as wide as a bucket before
          band(calf, p, [[-h, .080, .066, 1], [-h + .02, .085, .071, 1], [-h + .035, .080, .066, 0],
            [.000, .100, .080, 0], [.018, .107, .087, 1], [.030, .103, .083, 0],
            [h - .05, .106, .087, 0, -.040], [h - .03, .113, .092, 1, -.043], [h - .012, .108, .088, 1, -.043]], 2.4);
          if (detail) crest(calf, p.clone().add(new V(.103, .004, 0)), .014, .098, .01, 1);
          jewel(calf, p.clone().add(new V(.106, h - .052, 0)), .022 + .004 * detail);
        }
        break;
      case 'ring': {
        // The rigs have a closed fist with no finger joints. Seat the signet
        // at the base of the left hand so it stays visible beside the weapon.
        const hand = bones.L_Hand, arm = bones.L_Forearm;
        if (!hand || !arm) break;
        const p = hand.p.clone().lerp(arm.p, .09);
        const q = new THREE.Quaternion().setFromUnitVectors(new V(0, 1, 0), arm.p.clone().sub(hand.p).normalize());
        const start = xyz.length;
        band(hand, new V(), [[-.02, .062, .062, 1], [-.012, .069, .069, 1], [0, .068, .068, 0], [.012, .069, .069, 1], [.02, .062, .062, 1]]);
        jewel(hand, new V(.068, 0, 0), .026);
        for (let n = start; n < xyz.length; n += 3) new V().fromArray(xyz, n).applyQuaternion(q).add(p).toArray(xyz, n);
        break;
      }
    }
  }
  if (!faces.length) return null;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(xyz, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(indices, 4));
  g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(weights, 4));
  g.setIndex(faces);
  g.computeVertexNormals();
  const mesh = new THREE.SkinnedMesh(g, new THREE.MeshStandardMaterial({
    vertexColors: true, metalness: .28, roughness: .43, side: THREE.DoubleSide,
  }));
  mesh.name = 'Equipped armour';
  mesh.bind(body.skeleton, new THREE.Matrix4());
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.boundingSphere = body.boundingSphere?.clone() || null;
  return mesh;
}
