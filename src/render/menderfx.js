// How the Mender's skills look (sim/mender.js; docs/design/mender.md): sound seen as light. Warm white and gold: a wave of it out from the bell, motes that fly to whoever is mended,
// a bell of bronze where hers has been thrown or hung, a lantern set down on the ground.
import * as THREE from 'three';
import { F } from './vfx.js';
import { bellMesh, bellMats } from './bellstaff.js';

const TAU = Math.PI * 2, WARM = 0xfff3d0, GOLD = 0xffc04a, DEEP = 0xe07a1a;

function lanternMesh() {
  const { iron, bronze, glass } = bellMats();
  const g = new THREE.Group(), post = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.05, 1.15, 8).translate(0, 0.57, 0), iron), foot = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 0.09, 10).translate(0, 0.045, 0), bronze);
  const lamp = new THREE.Group(), core = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.16, 0.3, 6), glass), cap = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.18, 6).translate(0, 0.25, 0), bronze), base = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.17, 0.06, 6).translate(0, -0.18, 0), bronze);
  for (let i = 0; i < 6; i++) { const a = (i * TAU) / 6, bar = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.32, 5), iron); bar.position.set(Math.cos(a) * 0.175, 0, Math.sin(a) * 0.175); lamp.add(bar); }
  lamp.add(core, cap, base); lamp.position.y = 1.34; g.add(post, foot, lamp); g.userData.lamp = lamp;
  return g;
}

/** (sigfx.js sigShotView) a lantern or the hung bell. */
export function menderShot(R, pr) {
  const hub = new THREE.Mesh(R.geo('menderhub', () => new THREE.BufferGeometry()), new THREE.MeshBasicMaterial({ visible: false })); // (a mesh, as the renderer takes a thrown thing away as one)
  const it = pr.fx === 'evensong' ? bellMesh() : lanternMesh();
  hub.add(it); hub.userData.it = it; hub.userData.t0 = R.time;
  return hub;
}
/** (sigfx.js sigShotStep) each frame. */
export function menderShotStep(R, pr, m) {
  const it = m.userData.it, t = R.time - m.userData.t0, V = R.vfx, song = pr.fx === 'evensong', up = Math.min(1, t / 0.3), left = (pr.life ?? 1), out = Math.min(1, Math.max(0, left / 0.25));
  m.position.set(pr.x, 0, pr.z);
  if (song) {
    const k = m.userData.toll ? R.time - m.userData.toll : 9, sw = Math.sin(k * 7) * 0.5 * Math.exp(-k * 2.2);
    it.position.y = 2.1 + 0.9 * up; it.scale.setScalar(1.7 * up * out + 0.001); it.rotation.z = sw; it.userData.clap.position.x = -sw * 0.35;
    if (Math.random() < 0.5) V.emit({ x: pr.x, y: 2.7, z: pr.z, n: 1, frame: F.STAR, color: WARM, color2: GOLD, size: 0.3, life: 0.9, speed: 0.7, up: 0.5, spread: 0.8 });
  } else {
    it.scale.setScalar((0.6 + 0.5 * up) * out + 0.001); it.rotation.y = pr.id; it.userData.lamp.rotation.z = Math.sin(R.time * 2 + pr.id) * 0.06;
    if (Math.random() < 0.3) V.emit({ x: pr.x, y: 1.4, z: pr.z, n: 1, frame: F.GLOW, color: WARM, color2: GOLD, size: 0.22, life: 1.1, speed: 0.35, up: 0.7, spread: 0.3 });
  }
}

/** Sound as light: a soft wall of motes running out from the bell, over `arc` round `dir` (all round when there is none). */
function peal(V, x, z, r, dir, arc, { n = 26, dur = 0.34, c1 = WARM, c2 = GOLD, y = 1, size = 0.5 } = {}) {
  const wide = arc || TAU;
  for (let i = 0; i < n; i++) {
    const a = arc ? dir - wide / 2 + (wide * (i + 0.5)) / n : (i * TAU) / n;
    V.emit({ x: x + Math.cos(a) * 0.7, y, z: z + Math.sin(a) * 0.7, n: 1, frame: F.GLOW, color: c1, color2: c2, size, size1: size * 1.7, life: dur, speed: r / dur, dir: a, cone: 0.02, alpha: 0.75, drag: 0.6, spread: 0.08 });
    if (i % 2 === 0) V.emit({ x: x + Math.cos(a) * 0.9, y: y + 0.2, z: z + Math.sin(a) * 0.9, n: 1, frame: F.STAR, color: 0xffffff, color2: c2, size: size * 0.8, life: dur * 1.5, speed: (r / dur) * 0.8, dir: a, cone: 0.1, up: 0.8, spread: 0.2 });
  }
}
/** The wave itself: a soft rim of light running out over the ground, and a fainter one behind it, as sound goes. */
function wave(R, x, z, r, { dir = 0, arc = 0, color = GOLD, dur = 0.42, alpha = 0.9, from = 0.2 } = {}) {
  const V = R.vfx;
  for (const [t, k, a] of [[0, 1, 1], [0.09, 0.86, 0.55]]) R.later(t, () => { if (arc) V.fan({ x, z, y: 0.16, dir, angle: arc, inner: 0.72, r0: r * (from + 0.05), r1: r * k, color, dur, alpha: alpha * a }); else V.ring({ x, z, y: 0.16, r0: r * from, r1: r * k, color, dur, thick: 0.16 * a }); });
}
/** Motes that fly from one place to another, rising between. */
function fly(R, x0, z0, x1, z1, n = 5) {
  const V = R.vfx, T = 0.32;
  for (let i = 0; i < n; i++) R.later(i * 0.035, () => {
    for (let j = 0; j <= 7; j++) R.later((j / 7) * T, () => { const k = j / 7, s = Math.sin(k * Math.PI); V.emit({ x: x0 + (x1 - x0) * k + s * Math.sin(i * 2.4) * 0.6, y: 1.1 + s * 1.1, z: z0 + (z1 - z0) * k + s * Math.cos(i * 2.4) * 0.6, n: 1, frame: F.STAR, color: 0xffffff, color2: GOLD, size: 0.34, life: 0.3 }); });
  });
}

/** A skill's moments ('sig' events). */
export function menderSig(R, ev) {
  const V = R.vfx, k = ev.k, shake = (v) => { R.shake = Math.max(R.shake || 0, v); };
  if (ev.sig === 'peal') {
    const g = Math.max(0, Math.min(1, ((ev.grace || 1) - 1) / 1.5));
    // (2.77.3) Ko Ko: "i think the q is lacking a little somewhere for additional satisfaction": everybody it strikes rings. A star of light on each, one after another as the wave goes through them, and on the
    // third a stroke of light down on whom it was meant for, before the ring goes out from them
    const rung = (L, big) => (L || []).slice().sort((a, b) => Math.hypot(a[0] - ev.x, a[1] - ev.z) - Math.hypot(b[0] - ev.x, b[1] - ev.z)).forEach(([x, z], i) => R.later(0.02 + i * 0.03, () => {
      V.emit({ x, y: 1.3, z, n: big ? 8 : 5, frame: F.STAR, color: 0xffffff, color2: GOLD, size: big ? 0.62 : 0.44, size1: 0.1, life: 0.4, speed: big ? 6 : 4.2, up: big ? 5 : 2.4, grav: 9 }); V.ring({ x, z, y: 0.9, r0: 0.25, r1: big ? 1.7 : 1.15, color: WARM, dur: 0.26, thick: 0.2 });
      if (big) V.emit({ x, y: 0.4, z, n: 4, frame: F.GLOW, color: 0xffffff, color2: GOLD, size: 0.8, size1: 0.2, life: 0.34, speed: 0.3, up: 11, stretch: 2.5 });
    }));
    if (k === 'ring') { wave(R, ev.x, ev.z, ev.r, { dir: ev.dir, arc: ev.arc, dur: 0.26, from: 0.5 }); /* (the blow is already felt: the wave is on them at once) */ peal(V, ev.x, ev.z, ev.r, ev.dir, ev.arc, { n: 18, dur: 0.2 }); rung(ev.pts, false); if (ev.n) shake(0.06); }
    else {
      if (ev.fx != null && Math.hypot(ev.fx - ev.x, ev.fz - ev.z) > 1.5) V.wake({ x0: ev.fx, z0: ev.fz, x1: ev.x, z1: ev.z, y: 1.2, width: 0.9, color: 0xffffff, color2: GOLD, dur: 0.3, draw: 0.06 });
      V.emit({ x: ev.x, y: 5.5, z: ev.z, n: 6, frame: F.GLOW, color: 0xffffff, color2: GOLD, size: 1.2, size1: 0.3, life: 0.22, speed: 0.2, up: -24, stretch: 4, spread: 0.35 }); V.impact({ x: ev.x, z: ev.z, radius: ev.r * 0.5, color: GOLD, color2: DEEP, kind: 'crack' }); rung(ev.pts, true);
      peal(V, ev.x, ev.z, ev.r, 0, 0, { n: 32, size: 0.42 + 0.35 * g, dur: 0.38 }); wave(R, ev.x, ev.z, ev.r, { color: WARM, dur: 0.5 });
      if (g > 0.05) { R.later(0.07, () => peal(V, ev.x, ev.z, ev.r * 1.05, 0, 0, { n: 30 + Math.round(30 * g), size: 0.7 + 0.5 * g, c1: 0xffffff, c2: DEEP, dur: 0.42, y: 1.5 })); V.emit({ x: ev.x, y: 1.4, z: ev.z, n: 10 + Math.round(36 * g), frame: F.STAR, color: 0xffffff, color2: GOLD, size: 0.6, life: 0.7, speed: 8, up: 5, grav: 9 }); }
      shake(0.14 + 0.3 * g);
    }
  } else if (ev.sig === 'lantern') {
    if (k === 'cast') { V.emit({ x: ev.tx, y: 0.5, z: ev.tz, n: 18, frame: F.STAR, color: 0xffffff, color2: GOLD, size: 0.4, life: 0.6, speed: 3, up: 3 }); V.decal({ x: ev.tx, z: ev.tz, kind: 'rune', size: ev.r * 2, color: GOLD, dur: ev.secs, alpha: 0.2, spin: 0.15 }); }
    else if (k === 'toll') { wave(R, ev.x, ev.z, ev.r, { dur: 0.5, alpha: 0.6 }); peal(V, ev.x, ev.z, ev.r, 0, 0, { n: 12, size: 0.35, dur: 0.4, y: 0.7 }); if (ev.n || ev.mended) V.emit({ x: ev.x, y: 1.5, z: ev.z, n: 8, frame: F.STAR, color: 0xffffff, color2: GOLD, size: 0.35, life: 0.5, speed: 2, up: 2 }); }
  } else if (ev.sig === 'farbell') {
    if (k === 'cast') menderBell(R, ev);
    else if (k === 'land') { peal(V, ev.x, ev.z, ev.r, 0, 0, { n: 22 }); V.impact({ x: ev.x, z: ev.z, radius: ev.r * 0.8, color: GOLD, color2: DEEP, kind: 'crack', dust: true }); shake(0.16); }
    else if (k === 'go') {
      V.wake({ x0: ev.fx, z0: ev.fz, x1: ev.x, z1: ev.z, y: 1.1, width: 1.1, color: 0xffffff, color2: GOLD, dur: 0.45, draw: 0.12 }); if (R.menderBells) for (const b of R.menderBells) if (b.pid === (ev.pid ?? ev.hero ?? 0)) b.until = 0;
      peal(V, ev.x, ev.z, ev.r, 0, 0, { n: 30, size: 0.65 }); wave(R, ev.x, ev.z, ev.r * 1.1, { color: WARM }); shake(0.3);
    }
  } else if (ev.sig === 'kindly') {
    const beam = (x0, z0, x1, z1, w, dur) => { V.wake({ x0, z0, x1, z1, y: 1.1, width: w, color: 0xffffff, color2: GOLD, dur, draw: 0.14 }); const L = Math.hypot(x1 - x0, z1 - z0), n = Math.round(L / 1.1); for (let i = 0; i <= n; i++) R.later((i / n) * 0.14, () => V.emit({ x: x0 + ((x1 - x0) * i) / n, y: 1.1, z: z0 + ((z1 - z0) * i) / n, n: 2, frame: F.STAR, color: 0xffffff, color2: GOLD, size: 0.4, life: 0.5, speed: 2, up: 1.5, spread: 0.5 })); };
    if (k === 'cast') beam(ev.x, ev.z, ev.x + Math.cos(ev.dir) * ev.len, ev.z + Math.sin(ev.dir) * ev.len, 1.5, 0.45);
    else if (k === 'home') { beam(ev.x, ev.z, ev.tx, ev.tz, 1, 0.4); if (ev.n) V.emit({ x: ev.tx, y: 1.2, z: ev.tz, n: 8 + 4 * ev.n, frame: F.STAR, color: 0xffffff, color2: GOLD, size: 0.4, life: 0.6, speed: 2.5, up: 3 }); }
  } else if (ev.sig === 'secondwind') {
    peal(V, ev.x, ev.z, ev.r, 0, 0, { n: 24, size: 0.45, c1: 0xffffff, c2: 0xbfe6ff, dur: 0.3 }); V.airPool({ x: ev.x, z: ev.z, radius: ev.r, dur: 0.7, color: 0xffffff, color2: 0xffd890 });
    V.emit({ x: ev.x, y: 0.4, z: ev.z, n: 26, frame: F.GLOW, color: 0xffffff, color2: 0xcfe8ff, size: 0.5, size1: 1, life: 0.6, speed: 9, up: 2, alpha: 0.6 }); shake(0.2);
  } else if (ev.sig === 'evensong') {
    if (k === 'cast') { V.decal({ x: ev.tx, z: ev.tz, kind: 'rune', size: ev.r * 2, color: GOLD, dur: ev.secs + 0.3, alpha: 0.22, spin: 0.2 }); V.emit({ x: ev.tx, y: 2.8, z: ev.tz, n: 34, frame: F.STAR, color: 0xffffff, color2: GOLD, size: 0.6, life: 0.9, speed: 5, up: 2 }); shake(0.22); }
    else if (k === 'toll') {
      peal(V, ev.x, ev.z, ev.r, 0, 0, { n: 34, size: 0.5, dur: 0.5, y: 0.9 }); wave(R, ev.x, ev.z, ev.r, { dur: 0.7 }); shake(0.16);
      for (const m of R.projViews ? R.projViews.values() : []) if (m.userData && m.userData.sig === 'evensong' && Math.hypot(m.position.x - ev.x, m.position.z - ev.z) < 0.6) m.userData.toll = R.time;
    }
  }
}
/** The thrown bell: up and over to where it lands, then hanging there until it is followed or gone. */
function menderBell(R, ev) {
  const it = bellMesh(); it.scale.setScalar(0.85); R.scene.add(it);
  (R.menderBells = R.menderBells || []).push({ it, pid: ev.pid ?? ev.hero ?? 0, x0: ev.x, z0: ev.z, x1: ev.tx, z1: ev.tz, t0: R.time, fly: ev.secs, until: R.time + ev.secs + ev.hang });
}
/** (renderer.js, each frame) the thrown bells. */
export function menderBells(R) {
  const L = R.menderBells; if (!L || !L.length) return;
  for (let i = L.length - 1; i >= 0; i--) {
    const b = L[i], t = R.time - b.t0, k = Math.min(1, t / b.fly), left = b.until - R.time;
    if (left <= 0) { R.scene.remove(b.it); L.splice(i, 1); R.vfx.emit({ x: b.x1, y: 1.4, z: b.z1, n: 14, frame: F.STAR, color: 0xffffff, color2: GOLD, size: 0.4, life: 0.5, speed: 3, up: 2 }); continue; }
    const sw = k < 1 ? t * 9 : Math.sin((t - b.fly) * 7) * 0.5 * Math.exp(-(t - b.fly) * 1.4);
    b.it.position.set(b.x0 + (b.x1 - b.x0) * k, 1 + Math.sin(k * Math.PI) * 2.2 + (k >= 1 ? 0.06 * Math.sin(R.time * 3) : 0), b.z0 + (b.z1 - b.z0) * k); b.it.rotation.z = sw; b.it.scale.setScalar(0.85 * Math.min(1, left / 0.2));
    if (k < 1) R.vfx.emit({ x: b.it.position.x, y: b.it.position.y + 0.4, z: b.it.position.z, n: 1, frame: F.GLOW, color: WARM, color2: GOLD, size: 0.6, life: 0.3, alpha: 0.6 });
  }
}
/** 'mender' events: who is mended, Grace full, spent, a halo gone. */
export function menderFx(R, ev) {
  const V = R.vfx;
  if (ev.k === 'mend') { if (ev.self) V.emit({ x: ev.x, y: 0.5, z: ev.z, n: 7, frame: F.STAR, color: 0xffffff, color2: 0x9af0a0, size: 0.34, life: 0.7, speed: 0.8, up: 2.6, spread: 0.5 }); else { fly(R, ev.fx, ev.fz, ev.x, ev.z); R.later(0.34, () => V.emit({ x: ev.x, y: 0.6, z: ev.z, n: 14, frame: F.STAR, color: 0xffffff, color2: 0x9af0a0, size: 0.4, life: 0.8, speed: 1, up: 2.8, spread: 0.5 })); } }
  else if (ev.k === 'lift') V.wake({ x0: ev.x, z0: ev.z, x1: ev.tx, z1: ev.tz, y: 0.9, width: 1, color: 0xffffff, color2: GOLD, dur: 0.4, draw: 0.18 });
  else if (ev.k === 'full') V.emit({ x: ev.x, y: 1.2, z: ev.z, n: 26, frame: F.STAR, color: 0xffffff, color2: GOLD, size: 0.5, life: 0.8, speed: 2.4, up: 3.4, spread: 0.6 });
  else if (ev.k === 'haloOff') V.emit({ x: ev.x, y: 1.2, z: ev.z, n: 16, frame: F.GLOW, color: 0xffffff, color2: 0xffd890, size: 0.35, life: 0.4, speed: 5, up: 1 });
}
