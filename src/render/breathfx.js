// (2.47.0) The last breaths, drawn (sim/lastbreath.js): what some monsters leave behind as they fall. Each kind of thing has
// a shape of its own, so it is told at a glance (a burst goes out, a lure comes in, a gust and a dew come to you), and each
// monster its own colours and its own bits: spores, embers, quills, coins.
import { F } from './vfx.js';
import { fly } from './job3fx.js';

// c1: the light in it, c2: its colour, f: what flies, heavy: it falls back down
const LOOK = {
  sick: { c1: 0xe6ff9a, c2: 0x6aa81a, f: F.DOT, heavy: 1 }, ember: { c1: 0xffe0a0, c2: 0xff4a10, f: F.FLAME }, frost: { c1: 0xf4fcff, c2: 0x5ab8f0, f: F.SNOW },
  spore: { c1: 0xffd8f0, c2: 0xb04a9a, f: F.PETAL }, violet: { c1: 0xf0e0ff, c2: 0x7a3ae0, f: F.STAR }, wish: { c1: 0xfffbe6, c2: 0xffc84a, f: F.STAR },
  thorn: { c1: 0xf0ffd0, c2: 0x5a8a2a, f: F.BLADE, heavy: 1 }, ink: { c1: 0xc8a8ff, c2: 0x3a1a6a, f: F.PETAL }, sand: { c1: 0xfff0c8, c2: 0xc89a4a, f: F.WISP },
  gold: { c1: 0xfff4c0, c2: 0xf0a820, f: F.SPARK, heavy: 1 }, feather: { c1: 0xffffff, c2: 0xa8dcf0, f: F.FEATHER }, water: { c1: 0xe8ffff, c2: 0x2a9ad0, f: F.DOT, heavy: 1 },
  honey: { c1: 0xffeaa0, c2: 0xe08a10, f: F.DOT, heavy: 1 }, lamp: { c1: 0xfff8d8, c2: 0x7ae0a0, f: F.GLOW }, glass: { c1: 0xffffff, c2: 0x8ab8f0, f: F.SHARD, heavy: 1 },
  storm: { c1: 0xffffff, c2: 0x6a9aff, f: F.SPARK }, bone: { c1: 0xfffaea, c2: 0xc0ac84, f: F.SHARD, heavy: 1 },
};

export function breathFx(R, ev) {
  const V = R.vfx;
  if (!V) return;
  const L = LOOK[ev.fx] || LOOK.wish, { c1, c2, f } = L, x = ev.x, z = ev.z, some = V.quality;
  const hero = () => (!ev.ally && R.hero ? R.hero.group.position : null);
  switch (ev.k) {
    case 'swell': // it draws itself together, a moment before
      V.emit({ x, y: 0.8, z, n: 1, frame: F.GLOW, color: c1, color2: c2, size: 0.6, size1: ev.kind === 'burst' ? 2.4 : 1.2, life: ev.dur, alpha: 0.9, always: true });
      if (ev.kind === 'burst') V.emit({ x, y: 0.7, z, n: 10, frame: f, color: c1, color2: c2, size: 0.34, life: ev.dur, spread: 1.6, pull: 9, cx: x, cz: z });
      break;
    case 'burst':
      V.patch({ x, z, radius: ev.r * 0.8, color: c1, color2: c2, dur: 0.7, alpha: 0.9 });
      V.ring({ x, z, r0: 0.6, r1: ev.r, color: c1, dur: 0.3, thick: 0.2 });
      V.emit({ x, y: 0.8, z, n: 1, frame: F.GLOW, color: c1, color2: c2, size: 2.4, size1: 4.6, life: 0.2, alpha: 1, always: true });
      V.emit({ x, y: 0.9, z, n: 22, frame: f, color: c1, color2: c2, size: 0.85, size1: 0.3, life: 0.65, speed: ev.r * 3, up: L.heavy ? 7 : 3, grav: L.heavy ? 15 : 0, drag: 2, spin: 6 });
      V.emit({ x, y: 0.8, z, n: 14, frame: F.SPARK, color: 0xffffff, color2: c2, size: 0.4, life: 0.3, speed: ev.r * 5, up: 2, drag: 3, stretch: 2.4 });
      V.emit({ x, y: 0.5, z, n: 7, frame: F.SMOKE, smoke: true, color: c2, alpha: 0.5, size: 1.3, size1: 3, life: 0.7, speed: ev.r * 1.5, up: 1, drag: 2.4 });
      break;
    case 'spark':
      V.emit({ x, y: 1, z, n: 10, frame: F.SPARK, color: c1, color2: c2, size: 0.4, life: 0.3, speed: 7, stretch: 2 });
      for (const [tx, tz] of ev.pts) bolt(V, x, z, tx, tz, c1, c2, f);
      break;
    case 'lure':
      V.ring({ x, z, r0: 6, r1: 0.6, color: c2, dur: 0.45, thick: 0.1 });
      V.emit({ x, y: 1, z, n: 1, frame: F.GLOW, color: c1, color2: c2, size: 0.8, size1: 1.6, life: 1.3, up: 0.8, alpha: 0.9, always: true });
      for (const [tx, tz] of ev.pts) V.emit({ x: tx, y: 0.8, z: tz, n: 4, frame: F.WISP, color: c1, color2: c2, size: 0.45, life: 0.4, dir: Math.atan2(z - tz, x - tx), cone: 0.12, speed: 14, stretch: 3 });
      break;
    case 'gust':
      fly(V, x, z, ev.tx, ev.tz, { T: 0.22, frame: f, c1, c2, n: 2, size: 0.4, arc: 1.4, burst: 0 });
      V.every(1, 0.07, () => { const h = hero(); if (h) V.emit({ x: h.x, y: 0.35, z: h.z, n: 1, frame: Math.random() < 0.35 ? f : F.WISP, color: c1, color2: c2, size: 0.34, life: 0.45, spread: 0.5, speed: 0.8, up: 0.6, spin: 3 }); });
      break;
    case 'dew':
      for (let i = 0; i < 3; i++) V.later(i * 0.06, () => { const h = hero(); fly(V, x, z, h ? h.x : ev.tx, h ? h.z : ev.tz, { T: 0.3, frame: f, c1, c2, n: 1, size: 0.42, arc: 2 + i * 0.5, burst: 4 }); });
      break;
    default:
  }
}

/** A crooked spark from one to the next: a few short strokes, each a little off the line. */
function bolt(V, x0, z0, x1, z1, c1, c2, f) {
  const d = Math.hypot(x1 - x0, z1 - z0), n = Math.max(2, Math.min(6, Math.round(d / 1.3))), nx = -(z1 - z0) / (d || 1), nz = (x1 - x0) / (d || 1);
  let px = x0, pz = z0;
  for (let i = 1; i <= n; i++) {
    const k = i / n, off = i === n ? 0 : (Math.random() - 0.5) * 1.1, qx = x0 + (x1 - x0) * k + nx * off, qz = z0 + (z1 - z0) * k + nz * off, dir = Math.atan2(qz - pz, qx - px), len = Math.hypot(qx - px, qz - pz);
    for (let j = 0; j < 4; j++) { const m = (j + 0.5) / 4; V.emit({ x: px + (qx - px) * m, y: 1, z: pz + (qz - pz) * m, n: 1, frame: F.SPARK, color: c1, color2: c2, size: 0.42, size1: 0.2, life: 0.22, dir, cone: 0, speed: len * 1.2, stretch: 3, always: true }); }
    px = qx; pz = qz;
  }
  V.emit({ x: x1, y: 1, z: z1, n: 8, frame: f, color: c1, color2: c2, size: 0.34, life: 0.35, speed: 5, drag: 2, spin: 6 });
}
