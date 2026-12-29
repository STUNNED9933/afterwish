// (2.93.0) The Grovekeeper's Sentinels (sim/grovework.js): old trees that stand like archers, as tall as a house, with a bow to match. They rise out of the ground, watch, draw when she strikes, and sink back when they are done. The Elder's own body (galefx.js), in the colours of a birch.
import * as THREE from 'three';
import { F } from './vfx.js';
import { loadCreature, makeCreature } from './creatures.js';
import { loadProp } from './props.js';
const SPEC = { model: 'e_elder_treant', height: 3.1, vary: 0xa8bc84, varyK: 0.42 }, CLIP = { idle: 'idle', draw: 'arc_power', hit: 'hit' }, V = new THREE.Vector3(), M = new THREE.Matrix4();
function make(R, t) {
  const v = { g: new THREE.Group(), x: t.x, z: t.z, up: 0, a: -(t.facing || 0), on: null, A: {}, mixer: null, bow: null, hand: null, shot: false, bright: 0, gone: false, mats: [] }; v.g.position.set(t.x, -4, t.z); R.scene.add(v.g);
  loadCreature(SPEC).then((tpl) => { if (!tpl || v.gone) return; const c = makeCreature(tpl, SPEC); v.mixer = new THREE.AnimationMixer(c.group.children[0]); for (const [n, id] of Object.entries(CLIP)) if (tpl.clips[id]) { v.A[n] = v.mixer.clipAction(tpl.clips[id]); if (n !== 'idle') { v.A[n].setLoop(THREE.LoopOnce, 1); v.A[n].clampWhenFinished = true; } } c.group.traverse((o) => { if (o.isMesh) { o.castShadow = true; if (o.geometry) o.geometry.userData.keep = true; if (o.material && o.material.emissive) { o.material = o.material.clone(); v.mats.push(o.material); } } if (o.name === 'L_Hand') v.hand = o; }); v.body = c.group; v.g.add(c.group); });
  loadProp('grovebow').then((P) => { if (!P || !P.geometry || v.gone) return; const m = new THREE.Mesh(P.geometry, P.material), h = new THREE.Group(); m.scale.setScalar(2.7 / Math.max(0.01, P.size.y)); m.rotation.y = Math.PI / 2; m.position.y = -1.35; m.castShadow = true; h.add(m); v.bow = h; v.g.add(h); }); return v;
}
const play = (v, n, ts = 1) => { if (v.on === n && n === 'idle') return; const a = v.A[n]; if (!a) return; a.reset().play(); a.timeScale = ts; if (v.on && v.on !== n && v.A[v.on]) a.crossFadeFrom(v.A[v.on], 0.1, false); v.on = n; };
export function syncSentinels(R, world, dt) {
  const S = R.sentinelViews || (R.sentinelViews = new Map()), seen = new Set(), vfx = R.vfx;
  for (const t of world.turrets || []) {
    seen.add(t.id); let v = S.get(t.id); if (!v) S.set(t.id, (v = make(R, t))); if (Math.hypot(t.x - v.x, t.z - v.z) > 0.3) { v.x = t.x; v.z = t.z; v.up = 0; } // (Uproot, Wild Hunt: it comes up where it landed)
    v.up = Math.min(1, v.up + dt / 0.3); const want = -(t.facing || 0), d = Math.atan2(Math.sin(want - v.a), Math.cos(want - v.a)); v.a += d * Math.min(1, dt * 14); v.g.position.set(t.x, -3.6 * (1 - v.up) ** 2, t.z); v.g.rotation.y = v.a;
    const shot = t.shotT > 0; if (shot && !v.shot) { play(v, 'draw', 2.6); v.back = 0.55; } v.shot = shot; if (v.back > 0 && (v.back -= dt) <= 0) play(v, 'idle'); if (!v.on && v.A.idle) play(v, 'idle'); if (v.mixer) v.mixer.update(dt);
    if (t.hurtT > 0) v.bright = 1; v.bright = Math.max(0, v.bright - dt * 5); for (const m of v.mats) { m.emissive.setHex(0xe8ffc0); m.emissiveIntensity = 0.5 * v.bright; }
    if (v.bow) { if (v.hand) { v.hand.updateWorldMatrix(true, false); M.copy(v.g.matrixWorld).invert().multiply(v.hand.matrixWorld); V.setFromMatrixPosition(M); v.bow.position.copy(V); } v.bow.visible = v.up > 0.3; }
    if (vfx && Math.random() < 0.05) vfx.emit({ x: t.x + (Math.random() - 0.5) * 2, y: 3, z: t.z + (Math.random() - 0.5) * 2, n: 1, frame: F.LEAF, color: 0xd8f09a, color2: 0x6a8a3a, size: 0.3, life: 1.8, up: -0.4, speed: 0.4, grav: 0.8, spin: 3 });
  }
  for (const [id, v] of S) if (!seen.has(id)) { if (v.up > 0 && !v.leaving) { v.leaving = true; if (vfx) vfx.emit({ x: v.x, y: 1.6, z: v.z, n: 30, frame: F.LEAF, color: 0xd8f09a, color2: 0x4a7a2a, size: 0.42, life: 1, speed: 5, up: 4, grav: 5, spread: 1, spin: 7 }); } v.up -= dt / 0.28; v.g.position.y = -3.6 * (1 - Math.max(0, v.up)) ** 2; if (v.up <= 0) { v.gone = true; R.scene.remove(v.g); for (const m of v.mats) m.dispose(); S.delete(id); } }
}
