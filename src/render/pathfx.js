// (2.42.0) What each path makes of its class's own skills, drawn (sim/pathkit.js).
import { F } from './vfx.js';

const RED = 0xff3a2a, DARK = 0x6a0a08, GOLD = 0xffd070, STEEL = 0xe8ecff, WIND = 0xe8fff6, TEAL = 0x4fe0c0, LEAF = 0xcaffb0;

/** Marks along a torn line for `secs`: `each(x, z)` a few times a second at a random spot on it. */
function along(V, pts, r, secs, gap, each) {
  const segs = []; let total = 0;
  for (let i = 1; i < pts.length; i++) { const [ax, az] = pts[i - 1], [bx, bz] = pts[i], L = Math.hypot(bx - ax, bz - az); if (L > 0.01) { segs.push([ax, az, bx, bz, L, total]); total += L; } }
  V.every(secs, gap, () => {
    let x = pts[0][0], z = pts[0][1];
    if (total) { const d = Math.random() * total, s = segs.find((g) => d <= g[5] + g[4]) || segs[segs.length - 1], k = (d - s[5]) / s[4]; x = s[0] + (s[2] - s[0]) * k; z = s[1] + (s[3] - s[1]) * k; }
    const a = Math.random() * 6.283, q = Math.sqrt(Math.random()) * r;
    each(x + Math.cos(a) * q, z + Math.sin(a) * q);
  });
}

export function pathFx(R, ev) {
  const V = R.vfx;
  if (!V) return;
  const q = Math.max(0.5, V.quality);
  switch (ev.k) {
    case 'ground': {
      const red = ev.spec === 'berserker', pts = ev.pts, secs = ev.secs;
      // the crack itself, lit from below: a decal every metre and a half, and what rises from it
      let lx = 1e9, lz = 1e9;
      for (const [x, z] of pts) {
        if (Math.hypot(x - lx, z - lz) < 1.5) continue; lx = x; lz = z;
        V.decal({ x, z, kind: 'crack', size: pts.length > 1 ? 3.6 : ev.r * 2, color: red ? 0x3a0604 : 0x3a2c10, dur: secs, alpha: 0.75, additive: false });
        V.decal({ x, z, kind: 'crack', size: pts.length > 1 ? 3.2 : ev.r * 1.8, color: red ? RED : GOLD, dur: secs, alpha: red ? 0.75 : 0.6 });
      }
      const many = Math.max(1, pts.length / 6);
      if (red) along(V, pts, ev.r * 0.7, secs, 0.07 / many / q, (x, z) => V.emit({ x, y: V.h(x, z) + 0.15, z, n: 1, frame: F.EMBER, color: 0xff7a5a, color2: DARK, size: 0.3, life: 0.8, up: 1.8, speed: 0.3 }));
      else along(V, pts, ev.r * 0.7, secs, 0.08 / many / q, (x, z) => V.emit({ x, y: V.h(x, z) + 0.15, z, n: 1, frame: F.STAR, color: 0xfff2c0, color2: GOLD, size: 0.28, life: 0.9, up: 1.2, speed: 0.1 }));
      break;
    }
    case 'round': {
      const p = ev.pts;
      for (let i = 1; i < p.length; i++) V.later((i / p.length) * ev.secs, () => V.wake({ x0: p[i - 1][0], z0: p[i - 1][1], x1: p[i][0], z1: p[i][1], y: 1.1, width: 0.9, color: 0xffd0c0, color2: RED, dur: 0.4, style: 'rend' }));
      break;
    }
    case 'lock':
      V.ring({ x: ev.tx, z: ev.tz, r0: 0.5, r1: 2.6, color: GOLD, dur: 0.3, thick: 0.1 });
      V.dome({ x: ev.x, z: ev.z, radius: 1.7, dur: ev.secs, color: GOLD, follow: R.hero && !ev.ally ? () => R.hero.group.position : null });
      V.emit({ x: (ev.x + ev.tx) / 2, y: V.h(ev.x, ev.z) + 1.2, z: (ev.z + ev.tz) / 2, n: Math.round(16 * q), frame: F.SPARK, color: 0xfff2c0, color2: GOLD, size: 0.3, life: 0.35, speed: 8, stretch: 2 });
      if (!ev.ally) R.shake = Math.max(R.shake, 0.3);
      break;
    case 'held': V.emit({ x: ev.x, y: V.h(ev.x, ev.z) + 1.3, z: ev.z, n: Math.round(12 * q), frame: F.STAR, color: 0xffffff, color2: GOLD, size: 0.35, life: 0.35, speed: 5 }); break;
    case 'draw': V.wake({ x0: ev.x, z0: ev.z, x1: ev.tx, z1: ev.tz, y: 1.15, width: 0.55, color: 0xffffff, color2: STEEL, dur: 0.45, draw: 0.2, style: 'steel' }); break;
    case 'wound':
      for (let i = 0; i < Math.min(3, ev.n); i++) { const a = 0.7 + i * 1.05, L = 1.5; V.later(i * 0.05, () => V.wake({ x0: ev.x - Math.cos(a) * L, z0: ev.z - Math.sin(a) * L, x1: ev.x + Math.cos(a) * L, z1: ev.z + Math.sin(a) * L, y: 1.2, width: 0.28, color: 0xffffff, color2: 0xff5a6a, dur: 0.3, draw: 0.2, style: 'steel' })); }
      break;
    case 'gust':
      V.ring({ x: ev.x, z: ev.z, r0: 0.5, r1: ev.r, color: TEAL, dur: 0.35, thick: 0.12 });
      V.emit({ x: ev.x, y: V.h(ev.x, ev.z) + 0.8, z: ev.z, n: Math.round(22 * q), frame: F.WISP, color: WIND, color2: TEAL, size: 0.7, life: 0.4, speed: 10, stretch: 2.4, drag: 2 });
      V.emit({ x: ev.x, y: V.h(ev.x, ev.z) + 1, z: ev.z, n: 6, frame: F.FEATHER, color: 0xffffff, size: 0.35, life: 0.9, speed: 4, up: 2, drag: 1.5 });
      break;
    case 'split':
      ev.shots.forEach(([x, z, tx, tz], i) => V.later(0.02 + i * 0.08, () => V.wake({ x0: x, z0: z, x1: tx, z1: tz, y: 1.2, width: 0.4, color: WIND, color2: TEAL, dur: 0.32, draw: 0.35, style: 'gale' })));
      break;
    case 'volley':
      ev.shots.forEach(([x, z, tx, tz], i) => { V.ring({ x, z, r0: 0.3, r1: 1.5, color: LEAF, dur: 0.3, thick: 0.14 }); for (let j = 0; j < 3; j++) V.later(0.02 + j * 0.09 + i * 0.05, () => V.wake({ x0: x, z0: z, x1: tx + (j - 1) * 0.35, z1: tz, y: 1.3, width: 0.26, color: LEAF, color2: 0x3aa020, dur: 0.28, draw: 0.35, style: 'leaf' })); });
      break;
    case 'open': V.ring({ x: ev.x, z: ev.z, r0: 2.2, r1: 0.7, color: 0xe0a0ff, dur: 0.3, thick: 0.12 }); V.emit({ x: ev.x, y: V.h(ev.x, ev.z) + 1.2, z: ev.z, n: Math.round(10 * q), frame: F.SPARK, color: 0xffd0ff, color2: 0x8a2ab0, size: 0.3, life: 0.35, speed: 6 }); break;
    case 'luck': V.emit({ x: ev.x, y: V.h(ev.x, ev.z) + 2, z: ev.z, n: Math.round(14 * q), frame: F.STAR, color: 0xffffff, color2: 0xffd24a, size: 0.4, life: 0.6, speed: 3, up: 3, grav: 4 }); break;
    case 'bellows':
      for (const [x, z, tx, tz] of ev.pts) { V.fireLine({ pts: [{ x, z }, { x: tx, z: tz }], life: 0.45, width: 1.3 }); V.ring({ x: tx, z: tz, r0: 0.4, r1: 2, color: 0xffb060, dur: 0.3, thick: 0.12 }); }
      break;
    case 'kiln':
      for (const [x, z] of ev.pts) V.wake({ x0: x, z0: z, x1: ev.x, z1: ev.z, y: 0.7, width: 0.6, color: 0xffe08a, color2: 0xff4a10, dur: 0.4, draw: 0.5, style: 'flame' });
      V.emit({ x: ev.x, y: V.h(ev.x, ev.z) + 0.5, z: ev.z, n: Math.round((10 + ev.pts.length * 5) * q), frame: F.FLAME, color: 0xffe08a, color2: 0xff3a08, size: 1.2, size1: 0.3, life: 0.6, speed: 4, up: 5 });
      break;
    case 'slip': V.emit({ x: ev.x, y: V.h(ev.x, ev.z) + 0.3, z: ev.z, n: Math.round(9 * q), frame: F.SNOW, color: 0xeaffff, color2: 0x9adfff, size: 0.3, life: 0.45, speed: 4, up: 1.5 }); break;
    case 'turn': V.ring({ x: ev.x, z: ev.z, r0: 0.6, r1: ev.r, color: 0x9a8aff, dur: 0.45, thick: 0.08 }); break;
    case 'ring': V.decal({ x: ev.x, z: ev.z, kind: 'rune', size: ev.r * 2.2, color: 0x9a8aff, dur: 0.8, spin: 2, alpha: 0.85 }); V.emit({ x: ev.x, y: V.h(ev.x, ev.z) + 0.6, z: ev.z, n: Math.round(16 * q), frame: F.RUNE, color: 0xe0d8ff, color2: 0x7a6aff, size: 0.4, life: 0.7, up: 2.5, speed: 1.5, spread: ev.r * 0.6 }); break;
    default:
  }
}
