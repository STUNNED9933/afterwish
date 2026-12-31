// (2.93.0) The Grovekeeper's Sentinels (sim/grovework.js). (2.110.0) Thorn-spitting plants, taller than she is (groveplants.js): they break out of the ground, sway, spit the frame a thorn is loosed, and sink back when they are
// done. (They were trees standing like archers, with a bow; Ko Ko: "very ugly and needs new models", and then "non-animal or human plants that attack".)
import * as THREE from 'three';
import { F } from './vfx.js';
import { growPlant, poseSpitter } from './groveplants.js';
function make(R, t) {
  const v = { g: new THREE.Group(), x: t.x, z: t.z, up: 0, a: -(t.facing || 0), at: 3 + (t.id % 7) * 1.7, shot: null, was: false, bright: 0, gone: false, plant: null }; v.g.position.set(t.x, -4, t.z); R.scene.add(v.g);
  growPlant('spitter').then((P) => { if (!P || v.gone) return; v.plant = P; v.g.add(P.group); }); return v;
}
export function syncSentinels(R, world, dt) {
  const S = R.sentinelViews || (R.sentinelViews = new Map()), seen = new Set(), vfx = R.vfx;
  for (const t of world.turrets || []) {
    seen.add(t.id); let v = S.get(t.id); if (!v) S.set(t.id, (v = make(R, t))); if (Math.hypot(t.x - v.x, t.z - v.z) > 0.3) { v.x = t.x; v.z = t.z; v.up = 0; } // (Uproot, Wild Hunt: it comes up where it landed)
    v.up = Math.min(1, v.up + dt / 0.42); v.at += dt; const want = -(t.facing || 0), d = Math.atan2(Math.sin(want - v.a), Math.cos(want - v.a)); v.a += d * Math.min(1, dt * 14); v.g.position.set(t.x, -3.2 * (1 - Math.min(1, v.up / 0.75)) ** 2, t.z); v.g.rotation.y = v.a;
    const shot = t.shotT > 0; if (shot && !v.was) { v.shot = 0; if (vfx) vfx.emit({ x: t.x + Math.cos(-want) * 0.9, y: 2.3, z: t.z + Math.sin(-want) * 0.9, n: 9, frame: F.SPARK ?? F.WISP, color: 0xffe9a0, color2: 0xc8781a, size: 0.4, life: 0.35, dir: -want, cone: 0.7, speed: 8, up: 1 }); } else if (v.shot != null) v.shot += dt; v.was = shot;
    if (v.plant) { poseSpitter(v.plant, v.at, v.shot, v.up); if (t.hurtT > 0) v.bright = 1; v.bright = Math.max(0, v.bright - dt * 5); v.plant.mat.emissiveIntensity = 0.5 * v.bright; }
    if (vfx && Math.random() < 0.04) vfx.emit({ x: t.x + (Math.random() - 0.5) * 1.6, y: 2.4, z: t.z + (Math.random() - 0.5) * 1.6, n: 1, frame: F.WISP, color: 0xffe6a0, color2: 0x9ac04a, size: 0.16, life: 2, up: 0.5, speed: 0.4 });
  }
  for (const [id, v] of S) if (!seen.has(id)) {
    if (v.up > 0 && !v.leaving) { v.leaving = true; if (vfx) vfx.emit({ x: v.x, y: 1.6, z: v.z, n: 30, frame: F.LEAF, color: 0xd8f09a, color2: 0x4a7a2a, size: 0.42, life: 1, speed: 5, up: 4, grav: 5, spread: 1, spin: 7 }); }
    v.up -= dt / 0.32; v.at += dt; if (v.plant) poseSpitter(v.plant, v.at, v.shot, Math.max(0, v.up)); v.g.position.y = -3.2 * (1 - Math.max(0, v.up)) ** 2; if (v.up <= 0) { v.gone = true; R.scene.remove(v.g); if (v.plant) v.plant.free(); S.delete(id); }
  }
}
