// (2.54.0) Dimension Step's still point (sim/stillpoint.js), drawn: a cut stone of pale light where the strings meet, at the hero's shoulder or tied down where it was
// set, with the ring it keeps; and each strike, a string drawn tight to everything it cuts.
import * as THREE from 'three';
import { F } from './vfx.js';
import { stillPoints } from '../sim/stillpoint.js';

const VIOLET = 0xb48aff, GOLD = 0xffd9a0;
let stone = null, ringGeo = null;
function geo() {
  if (stone) return stone;
  const s = new THREE.Shape(), n = 8;
  for (let i = 0; i < n; i++) { const r = i % 2 ? 0.17 : i % 4 ? 0.42 : 0.62, a = (i / n) * Math.PI * 2 + Math.PI / 2; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); }
  stone = new THREE.ExtrudeGeometry(s, { depth: 0.08, bevelEnabled: true, bevelThickness: 0.09, bevelSize: 0.05, bevelSegments: 1 });
  stone.translate(0, 0, -0.04);
  ringGeo = new THREE.RingGeometry(0.985, 1, 96); ringGeo.rotateX(-Math.PI / 2);
  return stone;
}
export function syncStill(r, world, dt) {
  const all = (r.stillLights ||= new Map()), list = stillPoints(world);
  if (!all.size && !list.length) return;
  const seen = new Set();
  for (const S of list) {
    seen.add(S.pid);
    let O = all.get(S.pid);
    if (!O) {
      const g = new THREE.Group(), c = new THREE.Color(VIOLET), pale = new THREE.Color(0xb491ff);
      const body = new THREE.Mesh(geo(), new THREE.MeshBasicMaterial({ color: pale, transparent: true, opacity: 0.95 }));
      const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: r.glowTex(), color: c, transparent: true, opacity: 0.6, depthWrite: false, blending: THREE.AdditiveBlending })); halo.scale.setScalar(2.6);
      const ring = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }));
      g.add(body, halo); r.scene.add(g, ring);
      O = { g, body, halo, ring, x: S.x, z: S.z, y: 5, t: Math.random() * 6, hit: 0 };
      all.set(S.pid, O);
    }
    O.t += dt; O.hit = Math.max(0, O.hit - dt * 3);
    const k = Math.min(1, dt * 7), mine = S.pid === (world.selfPid ?? (world.cur && world.cur.pid) ?? 0);
    O.x += (S.x - O.x) * k; O.z += (S.z - O.z) * k; O.y += ((S.hold ? 3.1 : 2.5) + Math.sin(O.t * 1.9) * 0.16 - O.y) * k;
    O.g.position.set(O.x, O.y, O.z);
    O.body.rotation.y = O.t * (S.hold ? 1.7 : 0.9); O.body.scale.setScalar((S.hold ? 1.15 : 0.8) * (1 + O.hit * 0.35));
    O.halo.material.opacity = (mine ? 0.6 : 0.35) * (0.85 + 0.15 * Math.sin(O.t * 2.6)) + O.hit * 0.3;
    const going = Math.min(1, (S.left ?? 9) / 5); O.body.material.opacity = 0.35 + 0.6 * going;
    O.ring.visible = !!S.hold;
    if (S.hold) { O.ring.position.set(O.x, 0.1, O.z); O.ring.scale.setScalar(S.r || 10); O.ring.material.opacity = (mine ? 0.5 : 0.2) * (0.75 + 0.25 * Math.sin(O.t * 2.6)); }
  }
  for (const [pid, O] of all) if (!seen.has(pid)) drop(r, all, pid, O);
}
function drop(r, all, pid, O) {
  r.scene.remove(O.g, O.ring);
  O.body.material.dispose(); O.halo.material.dispose(); O.ring.material.dispose();
  all.delete(pid);
}
/** It strikes: a string to each, drawn tight and let go, and a cut there. */
export function stillStrike(r, V, ev) {
  const O = ev.hold && r.stillLights && r.stillLights.get(ev.hero ?? 0), sx = O ? O.x : ev.x, sy = O ? O.y : 2.6, sz = O ? O.z : ev.z;
  if (O && ev.hold) O.hit = 1;
  if (!ev.hold) { V.ring({ x: ev.x, z: ev.z, r0: 0.8, r1: ev.r || 8, color: ev.again ? GOLD : VIOLET, dur: 0.42, thick: 0.05 }); V.ring({ x: ev.x, z: ev.z, r0: 0.4, r1: (ev.r || 8) * 0.6, color: 0xffffff, dur: 0.3, thick: 0.03 }); } // (2.62.0) Echo: the moment goes out from the enemy it found
  (ev.pts || []).forEach(([x, z], i) => {
    if (!ev.ally || i < 4) { const s = r.addString(sx, sz, x, z, sy, 1.1); s.hold = false; s.fade = ev.again ? 0.2 : 0.32; }
    const a = (i * 2.4 + x) % 3.14, c = Math.cos(a) * 1.5, d = Math.sin(a) * 1.5;
    if (i < 8) V.slashLine({ x0: x - c, z0: z - d, x1: x + c, z1: z + d, y: 1.1, width: 0.5, color: 0xffffff, color2: ev.again ? GOLD : VIOLET, dur: 0.24, draw: 0.05 });
    V.emit({ x, y: 1, z, n: ev.ally ? 2 : 6, frame: F.SPARK, color: 0xffffff, color2: VIOLET, size: 0.34, life: 0.34, speed: 7, up: 2.5, stretch: 2.6, drag: 3.5 });
  });
}
