// (2.42.0) The Shadowdancer's shadows, drawn: the cuts they make with her Twin Fangs, and Eclipse, when they rush in one after another.
// The figures themselves are the renderer's (syncShadows): on a rush, the shadow you see is the one that runs.
import { F } from './vfx.js';

const DEEP = 0x5a2aa0, PALE = 0xe2d2ff, INK = 0x9a6cff;

export function dancerFx(R, ev) {
  const V = R.vfx;
  if (!V) return;
  const q = Math.max(0.5, V.quality);
  if (ev.k === 'fangs') {
    // two thin cuts each, crossed at the end of the reach: hers at half her strength, so narrower than her own
    for (const [x, z, a] of ev.lanes) {
      const c = Math.cos(a), s = Math.sin(a), L = ev.len;
      for (const side of [-1, 1]) V.wake({ x0: x - s * 0.45 * side, z0: z + c * 0.45 * side, x1: x + c * L + s * 0.35 * side, z1: z + s * L - c * 0.35 * side, y: 1.1, width: 0.34, color: PALE, color2: DEEP, dur: 0.3, style: 'ink' });
    }
  } else if (ev.k === 'eclipse') {
    // the call: the ground goes dark under every shadow that is coming, and a thin moon closes over the one they come for
    for (const [x, z] of ev.runs) V.ring({ x, z, r0: 1.8, r1: 0.5, color: INK, dur: 0.2, thick: 0.12 });
    V.inkPool({ x: ev.tx, z: ev.tz, dur: ev.wait + ev.gap * ev.runs.length + 0.35, radius: 1.7 });
    V.ring({ x: ev.tx, z: ev.tz, r0: 4.2, r1: 1.2, color: PALE, dur: ev.wait + ev.gap * ev.runs.length, thick: 0.05 });
  } else if (ev.k === 'run') {
    const c = Math.cos(ev.dir), s = Math.sin(ev.dir), x1 = ev.x + c * ev.len, z1 = ev.z + s * ev.len;
    V.wake({ x0: ev.x, z0: ev.z, x1, z1, y: 1.15, width: 1.05, color: PALE, color2: DEEP, dur: 0.42, draw: 0.28, style: 'ink' });
    V.wake({ x0: ev.x, z0: ev.z, x1, z1, y: 0.75, width: 0.2, color: 0xffffff, color2: INK, dur: 0.24, draw: 0.3, style: 'steel' });
    V.emit({ x: x1, y: V.h(x1, z1) + 0.9, z: z1, n: Math.round(10 * q), frame: F.WISP, color: INK, size: 0.55, life: 0.4, speed: 6, dir: ev.dir, cone: 0.6, stretch: 1.8, drag: 2 });
  } else if (ev.k === 'burst') {
    // the three meet: a black moon, its bright rim, and shards thrown out of it
    const y = V.h(ev.x, ev.z);
    V.disc({ x: ev.x, z: ev.z, r0: 0.4, r1: ev.r, color: DEEP, dur: 0.4, alpha: 0.5 });
    V.ring({ x: ev.x, z: ev.z, r0: 0.6, r1: ev.r, color: PALE, dur: 0.36, thick: 0.1 });
    for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI + 0.5, r = ev.r * 0.8; V.wake({ x0: ev.x - Math.cos(a) * r, z0: ev.z - Math.sin(a) * r, x1: ev.x + Math.cos(a) * r, z1: ev.z + Math.sin(a) * r, y: 1.3, width: 0.5, color: 0xffffff, color2: INK, dur: 0.34, draw: 0.2, style: 'steel' }); }
    V.emit({ x: ev.x, y: y + 1.1, z: ev.z, n: Math.round(26 * q), frame: F.SHARD, color: PALE, color2: INK, size: 0.4, life: 0.55, speed: 10, up: 3, stretch: 1.6, drag: 2 });
    V.emit({ x: ev.x, y: y + 0.4, z: ev.z, n: Math.round(12 * q), frame: F.SMOKE, smoke: true, color: 0x120818, alpha: 0.6, size: 1, size1: 2.2, life: 0.8, speed: 3, up: 1.2, drag: 1.5 });
    if (!ev.ally) R.shake = Math.max(R.shake, 0.3);
  }
}
