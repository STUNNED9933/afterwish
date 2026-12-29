// (2.87.0) The Windrunner's darts and his Slipstream, and the Grovekeeper's Elder (sim/galework.js): air seen by what it carries, and an old tree on his own feet.
import * as THREE from 'three';
import { F } from './vfx.js';
import { gust, burstOfAir } from './windfx.js';
import { loadCreature, makeCreature } from './creatures.js';
import { RIGGED } from './rigged.js';
const PALE = 0xf2fffb, MINT = 0xb6ffe6, TEAL = 0x4fe0c0, MOSS = 0xb8e060, BARK = 0x6a4a2a;
const shake = (R, ev, k) => { if (ev.ally) k *= 0.35; R.shake = Math.max(R.shake || 0, k); };
const swing = (R, ev, move, dur) => { const an = ev.ally ? R.allyAnim && R.allyAnim(ev.hero) : R.heroAnim; if (an && !ev.echo && !ev.auto) { an.move = move; an.swing = 0; an.swingDur = dur; } };
/** Air torn along a path as somebody goes down it: two ribbons that stay a moment, feathers, dust off the ground. */
function wake(V, x, z, tx, tz, secs, { wide = 0.8, y = 1.1, n = 1 } = {}) {
  const dx = tx - x, dz = tz - z, L = Math.hypot(dx, dz) || 1, nx = -dz / L, nz = dx / L, arms = [-1, 1].map((s) => ({ s, rb: V.ribbon({ n: 16, width: 0.5, color: PALE, color2: TEAL, alpha: 1.1 }) })); let t = 0;
  V.items.push({ update: (dt) => {
    t += dt; const k = Math.min(1, t / secs); if (k < 1 || t - dt < secs) { const px = x + dx * k, pz = z + dz * k; for (const A of arms) { const w = Math.sin(k * 7 + A.s) * 0.25 + A.s * wide * (0.35 + 0.65 * Math.sin(k * Math.PI)); A.rb.push(px + nx * w, y + 0.3 * Math.sin(k * 9 + A.s * 1.6), pz + nz * w); } V.emit({ x: px, y, z: pz, n: 3 * n, frame: F.WISP, color: PALE, color2: TEAL, size: 0.6, size1: 0.2, life: 0.35, speed: 3, dir: Math.atan2(dz, dx) + Math.PI, cone: 0.7, stretch: 2.4, spread: 0.4 }); if (Math.random() < 0.8) V.emit({ x: px, y, z: pz, n: 1, frame: F.FEATHER, color: 0xffffff, color2: MINT, size: 0.4, life: 0.9, speed: 2.4, up: 1.4, drag: 1.3, spin: 6, spread: 0.5 }); V.emit({ x: px, y: 0.15, z: pz, n: 1, frame: F.SMOKE, smoke: true, color: 0xd8e8e0, alpha: 0.35, size: 0.7, size1: 1.7, life: 0.5, speed: 1.6, up: 0.5, drag: 2 }); }
    const f = 1 - Math.max(0, (t - secs) / 0.32); for (const A of arms) { A.rb.mat.uniforms.uA.value = 1.1 * f; A.rb.draw(t); } if (f > 0) return true; for (const A of arms) A.rb.dispose(); return false;
  } });
}
export function galeFx(R, ev) {
  const V = R.vfx, { x, z, k } = ev; if (!V) return;
  if (ev.sig === 'winds') {
    if (k === 'dart') {
      swing(R, ev, ev.n % 2 ? 'bolt' : 'cone', 0.16); wake(V, x, z, ev.tx, ev.tz, ev.secs, { wide: 0.7 + 0.12 * ev.n, n: 1 + ev.n * 0.3 }); shake(R, ev, 0.08 + 0.03 * ev.n);
      V.emit({ x, y: 0.9, z, n: 10, frame: F.WISP, color: 0xffffff, color2: MINT, size: 0.7, life: 0.3, speed: 7, dir: ev.dir + Math.PI, cone: 0.9 });
      const mx = (x + ev.tx) / 2, mz = (z + ev.tz) / 2; for (const [tx, tz, at] of ev.pts) V.later(at, () => gust(V, { x: mx, z: mz, dir: Math.atan2(tz - mz, tx - mx), len: Math.max(1.5, Math.hypot(tx - mx, tz - mz)), width: 1, y: 1.25 }));
    } else if (k === 'gust') { burstOfAir(V, { x, z, radius: ev.radius, up: 1.5 }); V.emit({ x, y: 0.4, z, n: 34, frame: F.WISP, color: 0xffffff, color2: TEAL, size: 0.9, size1: 0.2, life: 0.6, speed: ev.radius * 2.2, up: 8, swirl: 5, cx: x, cz: z }); V.emit({ x, y: 1, z, n: 18, frame: F.FEATHER, color: 0xffffff, color2: MINT, size: 0.5, life: 1.2, speed: 6, up: 8, grav: 6, spin: 6 }); shake(R, ev, 0.38); }
  } else if (ev.sig === 'slip') {
    if (k === 'cast') {
      swing(R, ev, 'bolt', 0.24); const len = Math.hypot(ev.tx - x, ev.tz - z), c = Math.cos(ev.dir), s = Math.sin(ev.dir); gust(V, { x, z, dir: ev.dir, len, width: 1.6 }); gust(V, { x, z, dir: ev.dir, len, width: ev.width, big: true, y: 0.9 });
      for (const o of [-0.5, 0.5]) wake(V, x - s * ev.width * o, z + c * ev.width * o, ev.tx, ev.tz, ev.secs, { wide: 0.4, y: 0.7, n: 2 }); // the sides of it shutting on its end
      V.later(ev.secs, () => { V.emit({ x: ev.tx, y: 0.8, z: ev.tz, n: 30, frame: F.WISP, color: 0xffffff, color2: TEAL, size: 0.8, life: 0.5, speed: 0, spread: 3.4, pull: 9, cx: ev.tx, cz: ev.tz }); V.emit({ x: ev.tx, y: 0.2, z: ev.tz, n: 14, frame: F.SMOKE, smoke: true, color: 0xdceae2, alpha: 0.4, size: 0.9, size1: 2.2, life: 0.7, speed: 4, up: 1, drag: 2.4 }); });
      V.every(2.6, 0.09, (i) => { if (i < 3) return; const a = i * 0.9; V.emit({ x: ev.tx + Math.cos(a) * 1.7, y: 0.3 + ((i * 0.37) % 1) * 1.6, z: ev.tz + Math.sin(a) * 1.7, n: 1, frame: i % 4 ? F.WISP : F.FEATHER, color: PALE, color2: MINT, size: 0.45, size1: 0.15, life: 0.6, speed: 5, dir: a + Math.PI / 2, cone: 0.1, up: 1 }); }); // (the wind is still there: press again)
      shake(R, ev, 0.26);
    } else if (k === 'ride') { swing(R, ev, 'dash', 0.2); wake(V, x, z, ev.tx, ev.tz, ev.secs, { wide: 1.1, n: 3 }); wake(V, x, z, ev.tx, ev.tz, ev.secs, { wide: 0.3, y: 1.8, n: 1 }); }
    else if (k === 'land') { burstOfAir(V, { x, z, radius: ev.radius, up: 1.6 }); V.emit({ x, y: 1, z, n: 20, frame: F.FEATHER, color: 0xffffff, color2: MINT, size: 0.55, life: 1.3, speed: 7, up: 9, grav: 6, spin: 6 }); shake(R, ev, 0.42); }
  } else if (ev.sig === 'elder') elderFx(R, ev);
}
// ---- the Elder
const leavesUp = (V, x, z, r, n, up) => V.emit({ x, y: 0.4, z, n, frame: F.LEAF, color: 0xd8f07a, color2: 0x3f8a30, size: 0.42, life: 1.2, speed: r * 1.7, up, grav: 7, drag: 1.1, spin: 7 });
const earth = (V, x, z, r, n) => { V.decal({ x, z, kind: 'scorch', size: r * 1.6, color: 0x2a1c0c, dur: 1.8, alpha: 0.6 }); V.emit({ x, y: 0.3, z, n, frame: F.SMOKE, smoke: true, color: 0x9a8260, alpha: 0.5, size: 1, size1: 2.8, life: 0.8, speed: r * 2.2, up: 1.2, drag: 2.3 }); V.emit({ x, y: 0.4, z, n: Math.round(n * 0.6), frame: F.SHARD, color: BARK, color2: 0x3a2a18, size: 0.34, life: 0.9, speed: r * 1.8, up: 7, grav: 16, spin: 8 }); };
function elderFx(R, ev) {
  const V = R.vfx, { x, z, k } = ev, S = R.elderState || (R.elderState = new Map());
  if (k === 'cast') { swing(R, ev, 'nova', 0.34); earth(V, ev.tx, ev.tz, ev.radius, 26); leavesUp(V, ev.tx, ev.tz, ev.radius, 34, 11); shake(R, ev, 0.5); }
  else if (k === 'lift') S.set(ev.pid, { stomp: 0, secs: ev.secs });
  else if (k === 'stomp') { earth(V, x, z, ev.radius, 14); leavesUp(V, x, z, ev.radius, 12, 5); shake(R, ev, 0.2); }
  else if (k === 'charge') { swing(R, ev, 'heavyCut', 0.3); S.set(ev.pid, { charge: true }); leavesUp(V, x, z, 3, 20, 5); shake(R, ev, 0.3); }
  else if (k === 'root') { if (ev.hard) { const c = Math.cos(ev.dir) * 1.4, s = Math.sin(ev.dir) * 1.4; earth(V, x + c, z + s, ev.radius, 34); leavesUp(V, x + c, z + s, ev.radius, 44, 12); shake(R, ev, 0.6); } else { earth(V, x, z, 2.4, 10); leavesUp(V, x, z, 2.5, 16, 5); } R.elderGone && R.elderGone(x, z); }
}
RIGGED.e_elder_treant = { url: 'models/e_elder_treant.glb', height: 1, turn: -Math.PI / 2, recentre: '*', rootBones: ['Hip', 'Root', 'BoneRoot', 'Pelvis', 'Hips'] }; // (as every creature's: creatures.js)
const SPEC = { model: 'e_elder_treant', height: 3.3, vary: 0x5f8f5a, varyK: 0.38 }, CLIP = { idle: 'idle', walk: 'gait_Walk', run: 'arc_run', jump: 'ual_Jump_Start', land: 'ual_Jump_Land' };
/** The body of it: a holder that follows the projectile (sigfx.js sigShotView). */
export function elderView() {
  const m = new THREE.Object3D(); m.userData.at = null;
  loadCreature(SPEC).then((tpl) => {
    if (!tpl || m.userData.gone) return; const c = makeCreature(tpl, SPEC), mixer = new THREE.AnimationMixer(c.group.children[0]), A = {}; for (const [n, id] of Object.entries(CLIP)) if (tpl.clips[id]) { A[n] = mixer.clipAction(tpl.clips[id]); if (n === 'jump' || n === 'land') { A[n].setLoop(THREE.LoopOnce, 1); A[n].clampWhenFinished = true; } }
    c.group.traverse((o) => { if (o.isMesh) { o.castShadow = true; if (o.geometry) o.geometry.userData.keep = true; } }); m.add(c.group); Object.assign(m.userData, { rig: c, mixer, A, on: null, rise: 0 });
  });
  return m;
}
export function elderStep(R, pr, m, x, z, dt) {
  const U = m.userData, S = R.elderState && R.elderState.get(pr.pid), was = U.at, sp = was && dt > 0 ? Math.hypot(x - was.x, z - was.z) / dt : 0; if (was && sp > 0.4) { const a = Math.atan2(z - was.z, x - was.x), d = Math.atan2(Math.sin(a - (U.a ?? a)), Math.cos(a - (U.a ?? a))); U.a = (U.a ?? a) + d * Math.min(1, dt * 10); } U.at = { x, z };
  if (!U.rig) { m.position.set(x, 0, z); return; }
  U.rise = Math.min(1, U.rise + dt / 0.38); let y = -3.4 * (1 - U.rise) ** 2, want = sp > 9 ? 'run' : sp > 0.5 ? 'walk' : 'idle', ts = sp > 9 ? 1.5 : sp > 0.5 ? 1.1 : 1; if (S && S.stomp != null) { S.stomp += dt; const q = S.stomp / S.secs; if (q < 1) { y += Math.sin(Math.PI * Math.min(1, q)) * 1.25; want = q < 0.7 ? 'jump' : 'land'; ts = 2.4; } else if (S.stomp < S.secs + 0.3) { want = 'land'; ts = 2; } else S.stomp = null; }
  if (U.on !== want && U.A[want]) { const n = U.A[want].reset().play(); if (U.on && U.A[U.on]) n.crossFadeFrom(U.A[U.on], 0.12, false); U.on = want; } if (U.on) U.A[U.on].timeScale = ts; U.mixer.update(dt); m.position.set(x, y, z); m.rotation.y = -(U.a ?? pr.a ?? 0);
  if (R.vfx && sp > 9) { R.vfx.emit({ x, y: 0.3, z, n: 3, frame: F.SMOKE, smoke: true, color: 0x9a8260, alpha: 0.45, size: 1, size1: 2.4, life: 0.6, speed: 2, spread: 1.2 }); R.vfx.emit({ x, y: 1.6, z, n: 2, frame: F.LEAF, color: MOSS, color2: 0x3f8a30, size: 0.4, life: 0.9, speed: 3, up: 1.5, grav: 4, spin: 7, spread: 1 }); }
}
