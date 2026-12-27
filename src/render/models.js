// Characters built from simple shapes. No art files are needed, which keeps the
// whole game in a single small download. Swap these for real models later.
//
// Every builder returns { group, mats, parts } where:
//   group - the THREE.Group to add to the scene (model faces +Z)
//   mats  - materials whose emissive colour is driven by game state (flashes)
//   parts - named pieces the animator moves (weapon pivot, legs ...)
import * as THREE from 'three';
import { loadProp } from './props.js'; // (1.71.7) the training dummy's model
import { loadFx, splitWings } from './champion.js'; // (1.74.9) the eyelets' wings
import { ENEMIES } from '../sim/defs.js';
import { addRim } from './environment.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

// Every character material gets a soft edge light (0.34), so heroes and enemies read on dark ground.
// Smooth shading with rounded edges (0.34) instead of sharp, flat-shaded boxes.
const mat = (color, o = {}) => addRim(new THREE.MeshStandardMaterial({ color, roughness: 0.72, metalness: 0.08, ...o }));

function mesh(geo, material, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geo, material);
  m.position.set(x, y, z);
  m.castShadow = true;
  return m;
}
// Rounded boxes, shared between models of the same size (cheap to build when enemies spawn).
const boxCache = new Map();
function roundedBox(w, h, d) {
  const key = `${w.toFixed(3)},${h.toFixed(3)},${d.toFixed(3)}`;
  let g = boxCache.get(key);
  if (!g) {
    g = new RoundedBoxGeometry(w, h, d, 2, Math.min(w, h, d) * 0.22);
    g.userData.keep = true; // shared: never disposed with one model
    boxCache.set(key, g);
  }
  return g;
}
const box = (w, h, d, material, x, y, z) => mesh(roundedBox(w, h, d), material, x, y, z);
const cyl = (rt, rb, h, material, x, y, z, seg = 8) => mesh(new THREE.CylinderGeometry(rt, rb, h, seg), material, x, y, z);
const ball = (r, material, x, y, z) => mesh(new THREE.IcosahedronGeometry(r, 1), material, x, y, z);
const cone = (r, h, material, x, y, z, seg = 6) => mesh(new THREE.ConeGeometry(r, h, seg), material, x, y, z);

function finish(group, mats, parts) {
  // Stun stars: three small shapes that orbit the head while an enemy is stunned.
  return { group, mats, parts };
}

function addStunStars(group, height) {
  const stars = new THREE.Group();
  const m = new THREE.MeshBasicMaterial({ color: 0xffe27a });
  for (let i = 0; i < 3; i++) {
    const s = new THREE.Mesh(new THREE.OctahedronGeometry(0.14), m);
    const a = (i / 3) * Math.PI * 2;
    s.position.set(Math.cos(a) * 0.55, 0, Math.sin(a) * 0.55);
    stars.add(s);
  }
  stars.position.y = height + 0.35;
  stars.visible = false;
  group.add(stars);
  return stars;
}

// ---------------------------------------------------------------------------
const HERO_LOOK = {
  warrior: { cloth: 0x2d6e8e, cape: 0x8e2f3c },
  archer: { cloth: 0x3f7a4a, cape: 0x5a4a2a },
  rogue: { cloth: 0x4a3a66, cape: 0x1c1826 },
  mage: { cloth: 0x3a4fa8, cape: 0x6a2a8a },
};

/** @param cls  'warrior' | 'archer' | 'rogue' | 'mage': changes colours and the weapon in hand */
export function buildHero(cls = 'warrior') {
  const look = HERO_LOOK[cls] || HERO_LOOK.warrior;
  const g = new THREE.Group();
  const cloth = mat(look.cloth);
  const dark = mat(0x1b2636);
  const skin = mat(0xe6b592);
  const trim = mat(0xd9c9a3, { metalness: 0.5, roughness: 0.4 });
  const cape = mat(look.cape, { side: THREE.DoubleSide });
  const wood = mat(0x6b4a2e);
  const steel = mat(0xe8f1f8, { metalness: 0.85, roughness: 0.22, emissive: 0x7fd8ff, emissiveIntensity: 0.25 });

  const body = new THREE.Group();
  g.add(body);
  const legL = box(0.24, 0.72, 0.28, dark, -0.19, 0.36, 0);
  const legR = box(0.24, 0.72, 0.28, dark, 0.19, 0.36, 0);
  body.add(legL, legR);
  body.add(cyl(0.34, 0.44, 0.85, cloth, 0, 1.12, 0));
  body.add(box(0.8, 0.1, 0.5, trim, 0, 0.74, 0));
  body.add(box(1.08, 0.2, 0.46, trim, 0, 1.5, 0));
  body.add(ball(0.26, skin, 0, 1.84, 0));
  const helm = mesh(new THREE.SphereGeometry(0.3, 8, 5, 0, Math.PI * 2, 0, Math.PI / 2), dark, 0, 1.88, -0.02);
  body.add(helm);
  body.add(box(0.06, 0.2, 0.5, trim, 0, 2.14, -0.02));
  const capeMesh = box(0.78, 1.15, 0.05, cape, 0, 1.0, -0.32);
  capeMesh.rotation.x = 0.16;
  body.add(capeMesh);
  body.add(box(0.2, 0.68, 0.22, cloth, -0.6, 1.14, 0));

  // Sword arm: a pivot at the shoulder so one rotation swings arm + blade.
  const arm = new THREE.Group();
  arm.position.set(0.6, 1.4, 0);
  arm.rotation.order = 'YXZ';
  arm.add(box(0.2, 0.2, 0.62, cloth, 0, 0, 0.26));
  if (cls === 'archer') {
    // Bow: a half ring standing upright in the hand, with a glowing string.
    const bow = mesh(new THREE.TorusGeometry(0.78, 0.05, 5, 14, Math.PI).rotateX(Math.PI / 2).rotateZ(Math.PI / 2), wood, 0, 0, 0.62);
    arm.add(bow);
    arm.add(box(0.03, 1.56, 0.03, steel, 0, 0, 0.62));
  } else if (cls === 'rogue') {
    // Two short daggers.
    arm.add(box(0.3, 0.08, 0.08, trim, 0, 0, 0.6));
    arm.add(box(0.07, 0.14, 0.75, steel, 0, 0, 1.0));
    body.add(box(0.07, 0.14, 0.7, steel, -0.6, 0.9, 0.42));
  } else if (cls === 'mage') {
    // Staff with a glowing orb, and a pointed hat.
    arm.add(box(0.08, 0.08, 2.0, wood, 0, 0, 0.8));
    arm.add(ball(0.2, steel, 0, 0, 1.9));
    body.add(cone(0.36, 0.7, cloth, 0, 2.3, -0.02));
  } else {
    arm.add(box(0.42, 0.1, 0.1, trim, 0, 0, 0.6));
    arm.add(box(0.07, 0.16, 1.5, steel, 0, 0, 1.38));
  }
  body.add(arm);

  // Parry guard: a curved pane of light held in front of the hero.
  const guardMat = new THREE.MeshBasicMaterial({ color: 0x9fe8ff, transparent: true, opacity: 0, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false });
  const guard = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.25, 1.7, 20, 1, true, -0.95, 1.9), guardMat);
  guard.position.y = 1.15;
  g.add(guard);

  return finish(g, [cloth, dark, skin, trim, cape], { body, legL, legR, arm, guard, guardMat, steel });
}

// ---------------------------------------------------------------------------
function buildGrunt() {
  const g = new THREE.Group();
  const hide = mat(0x7a4a58);
  const bone = mat(0xd8cdb8);
  const dark = mat(0x3a2530);
  const legL = box(0.26, 0.6, 0.3, dark, -0.22, 0.3, 0);
  const legR = box(0.26, 0.6, 0.3, dark, 0.22, 0.3, 0);
  const body = new THREE.Group();
  body.add(box(0.95, 0.85, 0.6, hide, 0, 1.0, 0));
  body.add(box(0.6, 0.45, 0.5, hide, 0, 1.6, 0.08));
  const hornL = cone(0.1, 0.4, bone, -0.26, 1.95, 0.05);
  hornL.rotation.z = 0.5;
  const hornR = cone(0.1, 0.4, bone, 0.26, 1.95, 0.05);
  hornR.rotation.z = -0.5;
  body.add(hornL, hornR);
  body.add(box(0.12, 0.08, 0.05, new THREE.MeshBasicMaterial({ color: 0xffd27a }), -0.14, 1.66, 0.34));
  body.add(box(0.12, 0.08, 0.05, new THREE.MeshBasicMaterial({ color: 0xffd27a }), 0.14, 1.66, 0.34));
  body.add(box(0.22, 0.6, 0.24, hide, -0.6, 1.0, 0.05));
  const arm = new THREE.Group();
  arm.position.set(0.6, 1.3, 0);
  arm.add(box(0.22, 0.24, 0.6, hide, 0, 0, 0.25));
  arm.add(cyl(0.07, 0.07, 1.0, dark, 0, 0, 0.9));
  arm.children[1].rotation.x = Math.PI / 2;
  arm.add(box(0.3, 0.3, 0.45, bone, 0, 0, 1.4));
  body.add(arm);
  g.add(legL, legR, body);
  return finish(g, [hide, dark, bone], { body, legL, legR, arm, stars: addStunStars(g, 2.1) });
}

function buildSpitter() {
  const g = new THREE.Group();
  const robe = mat(0x3f6b55);
  const dark = mat(0x1f3329);
  const glow = new THREE.MeshStandardMaterial({ color: 0xc8ff9a, emissive: 0x9dff5a, emissiveIntensity: 1.6, flatShading: true });
  const body = new THREE.Group();
  body.add(cone(0.55, 1.5, robe, 0, 0.75, 0, 7));
  body.add(ball(0.26, dark, 0, 1.62, 0));
  body.add(cone(0.3, 0.5, robe, 0, 1.95, -0.04, 6));
  const orb = ball(0.2, glow, 0, 1.25, 0.55);
  const arm = new THREE.Group();
  arm.position.set(0, 1.25, 0);
  arm.add(orb);
  orb.position.set(0, 0, 0.55);
  body.add(arm);
  g.add(body);
  return finish(g, [robe, dark], { body, arm, orb, stars: addStunStars(g, 2.1) });
}

function buildBrute() {
  const g = new THREE.Group();
  const stone = mat(0x55586a);
  const dark = mat(0x2b2d3a);
  const ember = new THREE.MeshStandardMaterial({ color: 0xffb070, emissive: 0xff7a2a, emissiveIntensity: 1.2, flatShading: true });
  const legL = box(0.45, 0.8, 0.5, dark, -0.4, 0.4, 0);
  const legR = box(0.45, 0.8, 0.5, dark, 0.4, 0.4, 0);
  const body = new THREE.Group();
  body.add(box(1.7, 1.2, 1.0, stone, 0, 1.45, 0));
  body.add(box(0.7, 0.5, 0.6, stone, 0, 2.3, 0.15));
  body.add(box(0.36, 0.08, 0.05, ember, 0, 2.34, 0.46));
  body.add(box(0.6, 0.6, 0.7, dark, -1.1, 1.75, 0));
  body.add(box(0.36, 0.9, 0.4, stone, -1.1, 1.0, 0.1));
  const arm = new THREE.Group();
  arm.position.set(1.1, 1.85, 0);
  arm.add(box(0.6, 0.6, 0.7, dark, 0, 0, 0));
  arm.add(box(0.36, 0.4, 0.95, stone, 0, 0, 0.6));
  arm.add(cyl(0.1, 0.1, 1.4, dark, 0, 0, 1.5));
  arm.children[2].rotation.x = Math.PI / 2;
  arm.add(box(0.75, 0.75, 0.6, stone, 0, 0, 2.2));
  arm.add(box(0.5, 0.5, 0.64, ember, 0, 0, 2.2));
  body.add(arm);
  g.add(legL, legR, body);
  return finish(g, [stone, dark], { body, legL, legR, arm, stars: addStunStars(g, 2.8) });
}

function buildStalker() {
  const g = new THREE.Group();
  const shell = mat(0x6d2a36);
  const dark = mat(0x26141a);
  const eye = new THREE.MeshBasicMaterial({ color: 0xff5566 });
  const body = new THREE.Group();
  const hull = cone(0.55, 1.9, shell, 0, 0.7, 0.1, 5);
  hull.rotation.x = Math.PI / 2;
  body.add(hull);
  body.add(box(0.9, 0.3, 0.8, dark, 0, 0.55, -0.5));
  body.add(box(0.1, 0.1, 0.05, eye, -0.16, 0.86, 0.72));
  body.add(box(0.1, 0.1, 0.05, eye, 0.16, 0.86, 0.72));
  const fin = cone(0.18, 0.8, dark, 0, 1.25, -0.2, 4);
  body.add(fin);
  const legL = box(0.16, 0.5, 0.9, dark, -0.5, 0.25, 0);
  const legR = box(0.16, 0.5, 0.9, dark, 0.5, 0.25, 0);
  g.add(body, legL, legR);
  return finish(g, [shell, dark], { body, legL, legR, stars: addStunStars(g, 1.6) });
}

function buildBoss() {
  const g = new THREE.Group();
  const plate = mat(0x2d3044, { metalness: 0.5, roughness: 0.45 });
  const gold = mat(0xc9a55a, { metalness: 0.7, roughness: 0.35 });
  const dark = mat(0x15161f);
  const core = new THREE.MeshStandardMaterial({ color: 0xffc27a, emissive: 0xff8a3a, emissiveIntensity: 1.5, flatShading: true });
  const blade = mat(0xb8bfd0, { metalness: 0.8, roughness: 0.3, emissive: 0xff8a3a, emissiveIntensity: 0.25 });
  const legL = box(0.5, 1.2, 0.55, plate, -0.45, 0.6, 0);
  const legR = box(0.5, 1.2, 0.55, plate, 0.45, 0.6, 0);
  const body = new THREE.Group();
  body.add(cyl(0.75, 0.6, 1.3, plate, 0, 1.85, 0));
  body.add(box(0.4, 0.4, 0.1, core, 0, 1.95, 0.66));
  body.add(box(2.3, 0.4, 0.8, gold, 0, 2.6, 0));
  body.add(box(0.6, 0.6, 0.6, dark, 0, 3.05, 0.05));
  body.add(box(0.44, 0.08, 0.05, core, 0, 3.08, 0.36));
  for (let i = -1; i <= 1; i++) body.add(cone(0.1, 0.45, gold, i * 0.2, 3.55, 0.05, 4));
  const capeMesh = box(1.7, 2.3, 0.08, mat(0x4a1a24), 0, 1.5, -0.55);
  capeMesh.rotation.x = 0.14;
  body.add(capeMesh);
  body.add(box(0.4, 1.3, 0.45, plate, -1.15, 1.85, 0));
  const arm = new THREE.Group();
  arm.position.set(1.15, 2.4, 0);
  arm.add(box(0.4, 0.45, 1.0, plate, 0, 0, 0.4));
  arm.add(box(0.8, 0.14, 0.14, gold, 0, 0, 1.0));
  arm.add(box(0.16, 0.4, 3.0, blade, 0, 0, 2.55));
  body.add(arm);
  g.add(legL, legR, body);
  return finish(g, [plate, gold, dark], { body, legL, legR, arm, stars: addStunStars(g, 3.9) });
}

/** A townsperson: robe, head, hair, and a little trim. They stand still, so no moving parts. */
export function buildNpc(look) {
  const g = new THREE.Group();
  const robe = mat(look.robe);
  const trim = mat(look.trim);
  const skin = mat(0xd9a57e);
  const hair = mat(look.hair);
  g.add(cyl(0.3, 0.52, 1.25, robe, 0, 0.63, 0, 7));
  g.add(cyl(0.34, 0.34, 0.12, trim, 0, 1.2, 0, 7)); // collar
  g.add(box(0.16, 0.5, 0.16, robe, -0.38, 0.95, 0.05), box(0.16, 0.5, 0.16, robe, 0.38, 0.95, 0.05));
  g.add(ball(0.25, skin, 0, 1.5, 0));
  g.add(ball(0.27, hair, 0, 1.56, -0.06));
  g.scale.setScalar(look.scale || 1);
  return g;
}

/**
 * A glimmer (0.56.4; the code still calls them signs): a sliver of the fallen star, caught where it fell,
 * that remembers what it saw. A shard of light turning over a faint ring on the ground; the renderer
 * bobs it and dims it once the account has read it (see renderer syncGlimmers).
 */
let glimmerGeo = null;
export function buildGlimmer() {
  const g = new THREE.Group();
  const shardMat = new THREE.MeshStandardMaterial({ color: 0xfff4d6, emissive: 0xffd88a, emissiveIntensity: 1.6, roughness: 0.25, metalness: 0.1, transparent: true, opacity: 0.95 });
  const shard = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0).scale(1, 1.9, 1), shardMat);
  shard.position.y = 1.35;
  const coreMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false });
  const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.13, 0).scale(1, 1.9, 1), coreMat);
  shard.add(core);
  const haloMat = new THREE.MeshBasicMaterial({ color: 0xffd88a, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  const halo = new THREE.Mesh(new THREE.RingGeometry(0.55, 0.9, 28).rotateX(-Math.PI / 2), haloMat);
  halo.position.y = 0.05;
  const glowMat = new THREE.MeshBasicMaterial({ color: 0xffe2a0, transparent: true, opacity: 0.18, blending: THREE.AdditiveBlending, depthWrite: false });
  const glow = new THREE.Mesh(new THREE.SphereGeometry(0.6, 12, 8), glowMat);
  glow.position.y = 1.35;
  g.add(shard, halo, glow);
  g.userData.glimmer = { shard, halo, glow, shardMat, coreMat, haloMat, glowMat };
  // (1.74.7) Ko Ko: "no more drawn models". The shard was an octahedron; it is the world's own crystal now (t_crystal),
  // carved and painted, lit gold from within. The renderer still turns, bobs and dims it (syncGlimmers) through the same
  // material, so a read glimmer still fades. The drawn shard only shows if the model cannot load.
  loadProp('crystal').then((P) => {
    if (!P) return;
    // (2.77.1) one crystal for every glimmer: each had a copy of its own, three to six more on the graphics card for every map walked into, and none of them ever let go
    if (!glimmerGeo) { const k = 1.15 / Math.max(0.01, P.size.y); glimmerGeo = P.geometry.clone(); glimmerGeo.scale(k, k, k); glimmerGeo.translate(0, -0.575, 0); glimmerGeo.userData.keep = true; }
    shard.geometry.dispose(); core.geometry.dispose(); shard.geometry = glimmerGeo;
    shardMat.map = P.material.map; shardMat.emissiveMap = P.material.map; shardMat.color.set(0xfff0c8); shardMat.needsUpdate = true;
    core.visible = false;
  });
  return g;
}

/** A signpost with a board (no longer placed on maps: they are glimmers now, 0.56.4). */
export function buildSign() {
  const g = new THREE.Group();
  const wood = mat(0x6a4a30);
  const board = mat(0xb9966a);
  g.add(cyl(0.09, 0.11, 1.5, wood, 0, 0.75, 0, 6));
  const b = box(1.1, 0.62, 0.1, board, 0, 1.45, 0.02);
  g.add(b);
  for (let i = 0; i < 3; i++) g.add(box(0.7 - i * 0.12, 0.05, 0.02, wood, -0.05 * i, 1.6 - i * 0.14, 0.08));
  return g;
}

/**
 * The bounty board in Haven (0.33): two posts, a wide board and pinned notes. (1.71.8) Ko Ko: "no more drawn models": a
 * roofed notice board joined from Quaternius's two CC0 kits (beams, planks and a lean-to roof from the Medieval Village
 * MegaKit, rolled bounties from the Fantasy Props MegaKit: tools/assets/compose.py), so from above you see its roof and not
 * a thin beam. dark: the Nightmare Board's black wood and crimson glow. The drawn board only shows if it cannot load.
 */
export function buildBoard({ dark = false } = {}) {
  const g = new THREE.Group();
  const drawn = new THREE.Group(); // (only shown if the model cannot load)
  const wood = mat(0x5e412a);
  drawn.add(cyl(0.1, 0.12, 2.2, wood, -0.85, 1.1, 0, 6), cyl(0.1, 0.12, 2.2, wood, 0.85, 1.1, 0, 6));
  drawn.add(box(2.0, 1.15, 0.12, mat(0xa4825a), 0, 1.5, 0));
  drawn.add(box(2.2, 0.14, 0.4, wood, 0, 2.2, 0));
  const paper = [0xf1e6c8, 0xe9dbb6, 0xf6eedb];
  for (let i = 0; i < 3; i++) drawn.add(box(0.48, 0.62, 0.02, mat(paper[i]), -0.6 + i * 0.6, 1.52 - (i % 2) * 0.08, 0.08));
  drawn.add(box(0.12, 0.12, 0.04, mat(0xc0392b), -0.6, 1.8, 0.1), box(0.12, 0.12, 0.04, mat(0xc0392b), 0, 1.72, 0.1), box(0.12, 0.12, 0.04, mat(0xc0392b), 0.6, 1.8, 0.1));
  g.add(drawn);
  loadProp('board').then((P) => {
    if (!P) return;
    let mm = P.material.clone();
    mm.color = new THREE.Color(0.8, 0.68, 0.56); // (the village kit's wood is pale beside the town's: weathered a little)
    if (dark) {
      mm.color = new THREE.Color(0x5a5060);
      mm.emissive = new THREE.Color(0x8a1030);
      mm.emissiveIntensity = 0.35;
    }
    const b = new THREE.Mesh(P.geometry, mm);
    b.scale.setScalar(2.3 / Math.max(0.01, P.size.y)); // as tall as the drawn board
    b.castShadow = b.receiveShadow = true;
    g.add(b);
    drawn.visible = false;
  });
  return g;
}

/** (2.5.2) The anvil, by Bram's forge: a dark iron anvil on an oak stump, a hammer resting on it, coals glowing at its foot. */
export function buildAnvil() {
  const g = new THREE.Group();
  const oak = mat(0x6a4a30), iron = mat(0x3a3c44, { metalness: 0.6, roughness: 0.45 }), coal = mat(0x2a1a14, { emissive: new THREE.Color(0xff5a1a), emissiveIntensity: 0.9 });
  g.add(cyl(0.5, 0.58, 0.7, oak, 0, 0.35, 0, 10));
  g.add(box(0.5, 0.22, 0.42, iron, 0, 0.81, 0), box(0.34, 0.2, 0.3, iron, 0, 0.98, 0), box(1.1, 0.22, 0.44, iron, 0.05, 1.18, 0));
  g.add(cyl(0.02, 0.16, 0.36, iron, 0.74, 1.18, 0, 6).rotateZ(Math.PI / 2));
  g.add(box(0.08, 0.08, 0.6, mat(0x5a3a22), -0.2, 1.33, 0.12), box(0.2, 0.14, 0.14, iron, -0.2, 1.37, -0.2));
  for (let i = 0; i < 5; i++) g.add(box(0.16, 0.1, 0.14, coal, -0.7 + (i % 3) * 0.16, 0.05, 0.5 - Math.floor(i / 3) * 0.16));
  return g;
}

/** A boss's altar (0.33): a low ring of standing stones round a rune, where a Remnant Sigil calls the Remnant. */
export function buildAltar(color = 0x4b4655, low = false) {
  const g = new THREE.Group();
  const stone = mat(color);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    // (1.9.38) low: a boss's altar, where the stones would be in the fight's way: ankle-high, stepped over
    const h = (0.7 + (i % 2) * 0.25) * (low ? 0.4 : 1);
    const b = box(0.32, h, 0.32, stone, Math.cos(a) * 2.4, h / 2 + 0.05, Math.sin(a) * 2.4);
    g.add(b);
    // (1.71.8) Ko Ko: "no more drawn models": our weathered standing stone (Tripo, ASSETS.md) in its place, the altar's
    // colour washed over it; the box only shows if it cannot load
    loadProp('standingstone').then((P) => {
      if (!P) return;
      const mm = P.material.clone();
      mm.color = new THREE.Color(1, 1, 1).lerp(new THREE.Color(color), 0.45);
      const s = new THREE.Mesh(P.geometry, mm);
      s.scale.setScalar((h + 0.1) / Math.max(0.01, P.size.y));
      s.position.set(Math.cos(a) * 2.4, 0, Math.sin(a) * 2.4);
      s.rotation.y = Math.PI / 2 - a;
      s.castShadow = s.receiveShadow = true;
      g.add(s);
      b.visible = false;
    });
  }
  const rune = new THREE.Mesh(new THREE.RingGeometry(1.5, 1.75, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xc8a2ff, transparent: true, opacity: 0.55 }));
  rune.position.y = 0.04;
  g.add(rune);
  g.userData.rune = rune;
  return g;
}

/** (0.98) An eyeball: white, an iris of `iris`, a black pupil, a glow; looking down its +Z. */
function eyeball(r, iris, glow = 0) {
  const g = new THREE.Group();
  const white = new THREE.MeshStandardMaterial({ color: 0xfff8ee, roughness: 0.35, emissive: 0x6a5a40, emissiveIntensity: 0.35 });
  const ir = new THREE.MeshStandardMaterial({ color: iris, emissive: iris, emissiveIntensity: 0.9, roughness: 0.3 });
  const pupil = new THREE.MeshBasicMaterial({ color: 0x080404 });
  g.add(new THREE.Mesh(new THREE.SphereGeometry(r, 24, 16), white));
  const i = new THREE.Mesh(new THREE.SphereGeometry(r * 0.52, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.42), ir);
  i.rotation.x = Math.PI / 2;
  i.position.z = r * 0.5;
  const p = new THREE.Mesh(new THREE.SphereGeometry(r * 0.26, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.4), pupil);
  p.rotation.x = Math.PI / 2;
  p.position.z = r * 0.78;
  g.add(i, p);
  if (glow) {
    const halo = new THREE.Mesh(new THREE.TorusGeometry(r * 1.25, r * 0.06, 8, 40), new THREE.MeshBasicMaterial({ color: glow, transparent: true, opacity: 0.85 }));
    g.add(halo);
    g.userData.halo = halo;
  }
  return { g, mats: [white, ir] };
}
/**
 * (0.98) The Unblinking: a great eye in a crown of gold blades, ringed by two turning wheels of lesser eyes,
 * hanging in the air (the trial's own; the renderer turns its wheels and lets it bob).
 */
function buildWatcher() {
  const g = new THREE.Group();
  const body = new THREE.Group();
  body.position.y = 3.4;
  const big = eyeball(1.15, 0xffb030, 0xffe08a);
  body.add(big.g);
  const gold = new THREE.MeshStandardMaterial({ color: 0xffd26a, metalness: 0.8, roughness: 0.3, emissive: 0x6a4a10, emissiveIntensity: 0.4 });
  const blades = [];
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const blade = new THREE.Mesh(new THREE.ConeGeometry(0.16, 1.3, 6), gold);
    blade.position.set(Math.cos(a) * 1.75, Math.sin(a) * 1.75, -0.2);
    blade.rotation.z = a - Math.PI / 2;
    body.add(blade);
    blades.push(blade);
  }
  // (1.74.9) Ko Ko: "no more drawn models". Its crown of gold blades is ten real swords (the fine sword's model, gilded
  // and glowing), points outward from the eye; the drawn cones only until they have come.
  loadProp('swordrise').then((P) => {
    if (!P) return;
    const sm = P.material.clone();
    sm.color = new THREE.Color(0xffd26a); sm.metalness = 0.75; sm.roughness = 0.3;
    if (sm.emissive) { sm.emissive.set(0x8a5a10); sm.emissiveIntensity = 0.55; }
    const k = 1.55 / Math.max(0.01, P.size.y);
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      const s = new THREE.Mesh(P.geometry, sm);
      s.scale.setScalar(k);
      s.rotation.z = a + Math.PI / 2; // its hilt toward the eye, its point out (the model's point is at its foot)
      s.position.set(Math.cos(a) * 2.75, Math.sin(a) * 2.75, -0.2);
      s.castShadow = true;
      body.add(s);
    }
    for (const b of blades) b.visible = false;
  });
  const wheels = [];
  for (const [n, R, tilt] of [[8, 2.9, 0.35], [6, 3.8, -0.5]]) {
    const w = new THREE.Group();
    w.rotation.x = Math.PI / 2 + tilt;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const e = eyeball(0.36, 0xffc040);
      e.g.position.set(Math.cos(a) * R, Math.sin(a) * R, 0);
      e.g.rotation.x = -Math.PI / 2 - tilt; // looking out, roughly forward
      w.add(e.g);
    }
    // (1.74.9) the wheel itself is light (a ring of gold glow), not a hoop of metal: the eyes are what is there
    const rim = new THREE.Mesh(new THREE.TorusGeometry(R, 0.06, 6, 64), new THREE.MeshBasicMaterial({ color: 0xffd98a, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false }));
    w.add(rim);
    body.add(w);
    wheels.push(w);
  }
  g.add(body);
  return finish(g, [gold, ...big.mats], { body, wheels, halo: big.g.userData.halo, stars: addStunStars(g, 5.4) });
}
/** (0.98) An Eyelet: one eye with little wings of gold, flying low. */
function buildEyelet() {
  const g = new THREE.Group();
  const body = new THREE.Group();
  body.position.y = 1.5;
  const e = eyeball(0.42, 0xffa030, 0xffd070);
  body.add(e.g);
  const gold = new THREE.MeshStandardMaterial({ color: 0xffd26a, metalness: 0.7, roughness: 0.35 });
  const wings = [];
  for (const s of [-1, 1]) {
    const w = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.9, 4), gold);
    w.rotation.z = s * Math.PI / 2;
    w.position.set(s * 0.75, 0.1, -0.1);
    body.add(w);
    wings.push(w);
  }
  // (1.74.9) Ko Ko: "no more drawn models". Real wings (the Champion's wings model, gilded), each on its own hinge so
  // they beat (renderer: wings.halves); the drawn cones only until they have come.
  loadFx('fx_wings').then((sc) => {
    if (!sc) return;
    const halves = splitWings(sc, 2.3, new THREE.Color(0xffd26a), 0.35);
    for (const w of wings) w.visible = false;
    wings.length = 0;
    for (const h of halves) { h.position.set(0, 0.05, -0.22); body.add(h); wings.push(h); }
    wings.halves = true;
  });
  g.add(body);
  return finish(g, [gold, ...e.mats], { body, wings, stars: addStunStars(g, 2.2) });
}
/**
 * (1.15) The Wishkeep's training dummy. (1.71.7) Ko Ko: "no more drawn models": a sack-headed straw dummy on a post from
 * Quaternius's Fantasy Props MegaKit (CC0), standing in its own body so it rocks on its foot when struck or stunned. The
 * drawn straw man below is only what shows if the model cannot load (a page opened from disk).
 */
function buildDummy() {
  const g = new THREE.Group();
  const real = new THREE.Group(); // (1.71.7) the model rocks as one piece, from its foot
  const skin = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85 }); // its own, so a hit flashes only this one
  const drawn = new THREE.Group();
  g.add(real, drawn);
  const wood = new THREE.MeshStandardMaterial({ color: 0x7a5232, roughness: 0.9 });
  const straw = new THREE.MeshStandardMaterial({ color: 0xd8b25a, roughness: 1 });
  const cloth = new THREE.MeshStandardMaterial({ color: 0xc9b48a, roughness: 0.95 });
  const paint = new THREE.MeshStandardMaterial({ color: 0xb8322a, roughness: 0.8 });
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 2.3, 8), wood);
  post.position.y = 1.15;
  drawn.add(post);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.6, 0.18, 10), wood);
  base.position.y = 0.09;
  drawn.add(base);
  const body = new THREE.Group();
  body.position.y = 1.45;
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.38, 0.55, 4, 10), cloth);
  body.add(torso);
  const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 1.7, 6), wood);
  arm.rotation.z = Math.PI / 2;
  arm.position.y = 0.3;
  body.add(arm);
  for (const sx of [-1, 1]) {
    const tuft = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.3, 6), straw);
    tuft.rotation.z = (sx * Math.PI) / 2;
    tuft.position.set(sx * 0.95, 0.3, 0);
    body.add(tuft);
  }
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.27, 12, 10), cloth);
  head.position.y = 0.82;
  body.add(head);
  const hat = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.32, 8), straw);
  hat.position.y = 1.1;
  body.add(hat);
  for (const [r, m, z] of [[0.3, paint, 0.39], [0.2, cloth, 0.395], [0.1, paint, 0.4]]) {
    const ring = new THREE.Mesh(new THREE.CircleGeometry(r, 20), m);
    ring.position.set(0, 0.05, z);
    body.add(ring);
  }
  drawn.add(body);
  loadProp('dummy').then((P) => {
    if (!P) return;
    skin.copy(P.material);
    skin.needsUpdate = true;
    const m = new THREE.Mesh(P.geometry, skin);
    m.scale.setScalar(2.3 / Math.max(0.01, P.size.y)); // the dummy's height in defs (2.3 m)
    m.castShadow = m.receiveShadow = true;
    real.add(m);
    drawn.visible = false;
  });
  return finish(g, [skin, cloth, wood, straw, paint], { body: real, stars: addStunStars(g, 2.6) });
}
const BUILDERS = { dummy: buildDummy, grunt: buildGrunt, spitter: buildSpitter, brute: buildBrute, stalker: buildStalker, boss: buildBoss, watcher: buildWatcher, eyelet: buildEyelet };

/**
 * Build the model for an enemy type. Later enemies reuse one of the five body
 * shapes (def.model) with their own colours and size (def.look).
 */
export function buildEnemy(type) {
  const def = ENEMIES[type] || {};
  const built = (BUILDERS[def.model || type] || buildGrunt)();
  const look = def.look;
  if (!look) return built;
  (look.colors || []).forEach((c, i) => built.mats[i] && built.mats[i].color.set(c));
  // The renderer animates group.scale (spawning, dying), so the size goes on an inner group.
  const inner = built.group;
  inner.scale.setScalar(look.scale || 1);
  const group = new THREE.Group();
  group.add(inner);
  return { ...built, group };
}
