// (1.74.38) Job Advancement v3's effects (sim/jobs3.js emits 'jobFx' with these kinds). Particles, light and rings
// only: no drawn lines (Ko Ko, 11 December 2026: "i don't really like these lines as skill effect").
import * as THREE from 'three';
import { F } from './vfx.js';

const rnd = (a = 1) => (Math.random() * 2 - 1) * a;

/** A bolt of particles flying from (x, z) to (tx, tz) in `T` seconds, bursting where it lands. */
function fly(V, x, z, tx, tz, { T = 0.18, y = 1.1, arc = 0.8, frame = F.STAR, c1 = 0xffffff, c2 = 0xffc040, size = 0.55, n = 2, burst = 8 } = {}) {
  let t = 0;
  V.items.push({ update: (dt) => {
    t += dt;
    const k = Math.min(1, t / T);
    V.emit({ x: x + (tx - x) * k, y: y + Math.sin(k * Math.PI) * arc, z: z + (tz - z) * k, n, frame, color: c1, color2: c2, size, size1: size * 0.3, life: 0.2, always: true });
    if (k >= 1) {
      V.emit({ x: tx, y, z: tz, n: burst, frame: F.SPARK, color: c1, color2: c2, size: 0.3, life: 0.3, speed: 5, drag: 3 });
      V.emit({ x: tx, y, z: tz, n: 1, frame: F.GLOW, color: c2, size: 2, life: 0.15, always: true });
      return false;
    }
    return true;
  } });
}
/** A burst on the ground: a ring out to r, and particles thrown out with it. */
function burst(V, x, z, r, { c1 = 0xffffff, c2 = 0xffc040, frame = F.SPARK, n = 24, thick = 0.14, dur = 0.38, up = 2, glow = true } = {}) {
  V.ring({ x, z, r0: 0.4, r1: r, color: c1, dur, thick });
  V.emit({ x, y: 0.6, z, n, frame, color: c1, color2: c2, size: 0.4, life: 0.5, speed: r * 2.2, up, drag: 2 });
  if (glow) V.emit({ x, y: 1, z, n: 1, frame: F.GLOW, color: c2, size: r * 1.2, life: 0.2, always: true });
}
/** A lasting lane along a segment (a trail of blood, a lane of wind or ice, a Ley Line): particles along it for `secs`. */
function lane(V, ev, { frame, c1, c2, size = 0.5, up = 0.6, rate = 26, y = 0.25, decal = null }) {
  const { x, z, ex, ez } = ev, w = ev.w || 2, secs = ev.secs || 3, len = Math.hypot(ex - x, ez - z) || 0.01;
  const nx = -(ez - z) / len, nz = (ex - x) / len;
  if (decal) {
    const n = Math.max(1, Math.round(len / (w * 0.9)));
    for (let i = 0; i <= n; i++) { const k = i / n; V.decal({ x: x + (ex - x) * k, z: z + (ez - z) * k, kind: decal, size: w * 1.25, color: c2, dur: secs, alpha: 0.55, spin: 0.2 * (i % 2 ? 1 : -1) }); }
  }
  let t = 0, acc = 0;
  V.items.push({ update: (dt) => {
    t += dt; acc += dt * rate * (V.quality || 1);
    while (acc >= 1) {
      acc -= 1;
      const k = Math.random(), s = rnd(w / 2);
      V.emit({ x: x + (ex - x) * k + nx * s, y, z: z + (ez - z) * k + nz * s, n: 1, frame, color: c1, color2: c2, size, size1: size * 0.3, life: 0.7, up, always: true });
    }
    return t < secs;
  } });
}
/** A lasting pool on the ground (Blood Pool, the sun). */
function pool(V, x, z, r, secs, { c1, c2, frame, kind = 'rune', up = 1.2, rate = 14 }) {
  V.decal({ x, z, kind, size: r * 2, color: c2, dur: secs, alpha: 0.6, spin: 0.4 });
  let t = 0, acc = 0;
  V.items.push({ update: (dt) => {
    t += dt; acc += dt * rate * (V.quality || 1);
    while (acc >= 1) { acc -= 1; const a = Math.random() * Math.PI * 2, d = Math.sqrt(Math.random()) * r; V.emit({ x: x + Math.cos(a) * d, y: 0.2, z: z + Math.sin(a) * d, n: 1, frame, color: c1, color2: c2, size: 0.45, life: 0.8, up, always: true }); }
    return t < secs;
  } });
}
const fan = (V, x, z, pts, o) => { for (const [px, pz] of pts || []) fly(V, x, z, px, pz, o); };

export function job3Fx(r, ev) {
  const V = r.vfx, x = ev.x, z = ev.z;
  switch (ev.kind) {
    // ---- the patches on the ground
    case 'bloodTide': lane(V, ev, { frame: F.EMBER, c1: 0xff4a3a, c2: 0x6a0808, size: 0.4, up: 0.3, decal: 'ink' }); return true;
    case 'windLane': lane(V, ev, { frame: F.LEAF, c1: 0xe8fff6, c2: 0x6affc8, size: 0.55, up: 0.2, rate: 34, y: 0.8 }); return true;
    case 'frozenLane': lane(V, ev, { frame: F.SNOW, c1: 0xffffff, c2: 0x9adfff, size: 0.45, up: 0.5, decal: 'frost' }); return true;
    case 'leyLine': lane(V, ev, { frame: F.RUNE, c1: 0xd8d0ff, c2: 0x7a6aff, size: 0.5, up: 0.8, decal: 'rune' }); return true;
    case 'bloodPool': pool(V, x, z, ev.r || 2.4, ev.secs || 4, { c1: 0xff5a4a, c2: 0x8a0a0a, frame: F.EMBER, kind: 'ink' }); V.emit({ x, y: 1, z, n: 18, frame: F.SPARK, color: 0xff6a5a, color2: 0x8a0a0a, size: 0.3, life: 0.4, speed: 6, up: 2 }); return true;
    case 'sun':
      pool(V, x, z, ev.r || 4.5, ev.secs || 5, { c1: 0xffe08a, c2: 0xff6a10, frame: F.FLAME, kind: 'sun', up: 2, rate: 30 });
      V.emit({ x, y: 1.6, z, n: 1, frame: F.GLOW, color: 0xffc040, size: 6, life: 0.3, always: true });
      return true;
    // ---- the combos' finishers
    case 'redRequiem':
      burst(V, x, z, ev.r || 9, { c1: 0xff6a5a, c2: 0xa00a0a, frame: F.EMBER, n: 40 });
      V.decal({ x, z, kind: 'crack', size: 7, color: 0x5a0606, dur: 2, alpha: 0.7, additive: false });
      for (const [px, pz] of ev.pts || []) { V.ring({ x: px, z: pz, r0: 0.2, r1: 2.2, color: 0xff3a2a, dur: 0.35, thick: 0.16 }); V.emit({ x: px, y: 1, z: pz, n: 14, frame: F.EMBER, color: 0xff6a5a, color2: 0x8a0a0a, size: 0.35, life: 0.5, speed: 6, up: 3 }); }
      r.shake = Math.max(r.shake, 0.4);
      return true;
    case 'dawnfall':
      r.flash(r.geo('jobBeam', () => new THREE.CylinderGeometry(0.9, 1.2, 24, 16, 1, true).translate(0, 12, 0)), { x, z, y: 0, color: 0xffe08a, dur: 0.6, opacity: 0.9, sx: 2.4, sz: 2.4 });
      burst(V, x, z, ev.r || 6, { c1: 0xfff6d0, c2: 0xffc040, frame: F.STAR, n: 36 });
      V.decal({ x, z, kind: 'sun', size: (ev.r || 6) * 2, color: 0xffd870, dur: 1.2, alpha: 0.6, spin: 1 });
      r.shake = Math.max(r.shake, 0.3);
      return true;
    case 'thousandCuts':
      V.emit({ x, y: 1.2, z, n: 1, frame: F.GLOW, color: 0xffffff, size: 14, life: 0.12, always: true });
      for (const [px, pz] of ev.pts || []) {
        const a = Math.random() * Math.PI;
        V.wake({ x0: px - Math.cos(a) * 1.6, z0: pz - Math.sin(a) * 1.6, x1: px + Math.cos(a) * 1.6, z1: pz + Math.sin(a) * 1.6, style: 'steel', dur: 0.3 });
      }
      r.shake = Math.max(r.shake, 0.35);
      return true;
    case 'skyWyrmCall': V.decal({ x, z, kind: 'sigil', size: 4, color: 0xffc23a, dur: 0.55, spin: 5, alpha: 0.85 }); return true;
    case 'skyWyrm':
      V.dragon({ x: x - 6, z: z - 26, tx: x, tz: z, scale: 0.9 });
      V.later(0.35, () => { burst(V, x, z, ev.r || 3, { c1: 0xffe08a, c2: 0xff6a10, frame: F.FLAME, n: 30 }); V.impact({ x, z, radius: 3 }); r.shake = Math.max(r.shake, 0.35); });
      return true;
    case 'twinWyrm': V.dragon({ x, z, tx: x + Math.cos(ev.dir) * ev.len, tz: z + Math.sin(ev.dir) * ev.len, color: 0xffe08a, color2: 0xff8a2a, scale: 0.8 }); return true;
    case 'eyeOfGale':
      V.cyclone({ x, z, radius: 3, dur: 0.6 });
      fan(V, x, z, ev.pts, { frame: F.FEATHER, c1: 0xe8fff6, c2: 0x6affc8, T: 0.22, arc: 1.6 });
      return true;
    case 'wildHunt':
      for (const [tx, tz, ex, ez] of ev.pts || []) { fly(V, tx, tz, ex, ez, { frame: F.LEAF, c1: 0xcaffb0, c2: 0x3aa020, T: 0.3, arc: 2.2, n: 3 }); V.later(0.3, () => burst(V, ex, ez, 3, { c1: 0xd8ffc0, c2: 0x3aa020, frame: F.LEAF, n: 18 })); }
      return true;
    case 'blossomCall': V.decal({ x, z, kind: 'sigil', size: 3, color: 0xc070ff, dur: 0.4, spin: -5, alpha: 0.8 }); return true;
    case 'nightBlossom':
      for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; fly(V, x, z, x + Math.cos(a) * (ev.r || 5), z + Math.sin(a) * (ev.r || 5), { frame: F.BLADE, c1: 0xf0d0ff, c2: 0x8a2aa0, T: 0.16, arc: 0.2, burst: 3 }); }
      V.emit({ x, y: 1, z, n: 20, frame: F.PETAL, color: 0xe0b0ff, color2: 0x4a0a6a, size: 0.45, life: 0.8, speed: 4, up: 1 });
      return true;
    case 'mirrorDance': for (const [px, pz] of ev.pts || []) fly(V, px, pz, x, z, { frame: F.STAR, c1: 0xffffff, c2: 0xff4a5a, T: 0.16, arc: 0.4 }); V.later(0.17, () => burst(V, x, z, 2.5, { c1: 0xffe0e6, c2: 0xff4a5a, frame: F.STAR, n: 20 })); return true;
    case 'broadsideLuck': V.emit({ x, y: 2.4, z, n: 16, frame: F.STAR, color: 0xffe08a, color2: 0x5ad8b0, size: 0.4, life: 0.7, speed: 4, up: 3 }); return true;
    case 'firestorm':
      V.fireLine({ pts: Array.from({ length: 17 }, (_, i) => ({ x: x + Math.cos((i / 16) * Math.PI * 2) * (ev.r || 5), z: z + Math.sin((i / 16) * Math.PI * 2) * (ev.r || 5) })), life: 1.4, width: 1.2 });
      burst(V, x, z, ev.r || 5, { c1: 0xffe08a, c2: 0xff3a08, frame: F.FLAME, n: 30, up: 3 });
      return true;
    case 'iceWall': {
      const n = Math.max(3, Math.round((ev.len || 26) / 3));
      for (let i = 1; i <= n; i++) { const k = i / n; V.later(k * 0.25, () => V.iceSpikes({ x: x + Math.cos(ev.dir) * ev.len * k, z: z + Math.sin(ev.dir) * ev.len * k, radius: 1.6, n: 5, dur: 2 })); }
      return true;
    }
    case 'leyStorm': {
      let t = 0;
      const secs = ev.secs || 4;
      V.items.push({ update: (dt) => {
        t += dt;
        const g = r.hero ? r.hero.group.position : { x, z };
        for (let i = 0; i < 3; i++) { const a = t * 4 + (i / 3) * Math.PI * 2; V.emit({ x: g.x + Math.cos(a) * 1.4, y: 1.4, z: g.z + Math.sin(a) * 1.4, n: 1, frame: F.RUNE, color: 0xe0d8ff, color2: 0x7a6aff, size: 0.5, life: 0.1, always: true }); }
        return t < secs;
      } });
      return true;
    }
    case 'stormBolt': fly(V, x, z, ev.ex, ev.ez, { frame: F.RUNE, c1: 0xe0d8ff, c2: 0x7a6aff, T: 0.12, arc: 0.6, y: 1.4 }); return true;
    // ---- chain reactions
    case 'dawnMark': V.decal({ x, z, kind: 'sun', size: 2.4, color: 0xffd870, dur: 4, alpha: 0.7, spin: 1.2 }); return true;
    case 'dawnPillar':
      r.flash(r.geo('jobBeam', () => new THREE.CylinderGeometry(0.9, 1.2, 24, 16, 1, true).translate(0, 12, 0)), { x, z, y: 0, color: 0xffe08a, dur: 0.45, opacity: 0.85 });
      V.emit({ x, y: 0.6, z, n: 14, frame: F.STAR, color: 0xffffff, color2: 0xffc23a, size: 0.35, life: 0.5, speed: 5, up: 4 });
      return true;
    case 'steelPetals': burst(V, x, z, ev.r || 4, { c1: 0xf0f4ff, c2: 0x9aa4c0, frame: F.PETAL, n: 30, up: 1 }); return true;
    case 'dragonDarts': fan(V, x, z, ev.pts, { frame: F.FLAME, c1: 0xffe08a, c2: 0xff6a10, T: 0.2, arc: 1.4 }); return true;
    case 'windpin': V.cyclone({ x, z, radius: 1.4, dur: 0.6 }); V.emit({ x, y: 1, z, n: 12, frame: F.FEATHER, color: 0xe8fff6, color2: 0x6affc8, size: 0.5, life: 0.6, speed: 3, up: 1 }); return true;
    case 'thornburst': burst(V, x, z, ev.r || 4, { c1: 0xcaffb0, c2: 0x2a7a10, frame: F.LEAF, n: 28 }); V.decal({ x, z, kind: 'rune', size: (ev.r || 4) * 1.8, color: 0x3aa020, dur: 0.8, alpha: 0.6, spin: 2 }); return true;
    case 'shardMark': fan(V, x, z, ev.pts, { frame: F.SHARD, c1: 0xffffff, c2: 0xff4a5a, T: 0.12, arc: 0.3, n: 1, burst: 4 }); return true;
    case 'firePillar':
      r.flash(r.geo('jobFireBeam', () => new THREE.CylinderGeometry(0.7, 1.1, 10, 14, 1, true).translate(0, 5, 0)), { x, z, y: 0, color: 0xff8a2a, dur: 0.5, opacity: 0.85 });
      burst(V, x, z, ev.r || 3, { c1: 0xffe08a, c2: 0xff3a08, frame: F.FLAME, n: 22, up: 5 });
      return true;
    case 'deepFreeze': V.iceSpikes({ x, z, radius: ev.r || 4, n: 10, dur: 1.2 }); burst(V, x, z, ev.r || 4, { c1: 0xffffff, c2: 0x9adfff, frame: F.SNOW, n: 20, glow: false }); return true;
    case 'splitBolt': fan(V, x, z, ev.pts, { frame: F.RUNE, c1: 0xe0d8ff, c2: 0x7a6aff, T: 0.14, arc: 0.5 }); return true;
    case 'blackFlower': V.inkPool({ x, z, dur: 2, radius: ev.r || 5 }); V.emit({ x, y: 0.8, z, n: 24, frame: F.PETAL, color: 0x4a2a5a, color2: 0x0a000a, size: 0.5, life: 1, speed: 3, up: 1.5 }); return true;
    // ---- the key perks
    case 'rootingSong': for (const [px, pz] of ev.pts || []) { V.decal({ x: px, z: pz, kind: 'rune', size: (ev.r || 5) * 2, color: 0x3aa020, dur: 1.5, alpha: 0.5, spin: 1 }); V.emit({ x: px, y: 0.3, z: pz, n: 16, frame: F.LEAF, color: 0xcaffb0, color2: 0x2a7a10, size: 0.45, life: 0.9, speed: 4, up: 0.5 }); } return true;
    case 'kunaiThrow': fly(V, x, z, ev.ex, ev.ez, { frame: F.STAR, c1: 0xffffff, c2: 0xff4a5a, T: 0.14, arc: 0.3 }); return true;
    case 'leapingFlame': burst(V, x, z, ev.r || 3, { c1: 0xffe08a, c2: 0xff3a08, frame: F.FLAME, n: 22, up: 3 }); burst(V, ev.ex, ev.ez, ev.r || 3, { c1: 0xffe08a, c2: 0xff3a08, frame: F.FLAME, n: 22, up: 3 }); return true;
    case 'echoStep': V.wake({ x0: x, z0: z, x1: ev.ex, z1: ev.ez, style: 'steel', dur: 0.45, width: 1.4 }); V.emit({ x: ev.ex, y: 1, z: ev.ez, n: 12, frame: F.PETAL, color: 0xf0f4ff, color2: 0x9aa4c0, size: 0.4, life: 0.6, speed: 3 }); return true;
    case 'partingShot': fly(V, x, z, ev.ex, ev.ez, { frame: F.FLAME, c1: 0xffe08a, c2: 0xff8a2a, T: 0.16, arc: 0.5 }); return true;
    case 'galeRing': burst(V, x, z, ev.r || 5, { c1: 0xe8fff6, c2: 0x6affc8, frame: F.FEATHER, n: 36, up: 1 }); V.cyclone({ x, z, radius: ev.r || 5, dur: 0.5 }); return true;
    case 'jackpotVolley': fan(V, x, z, ev.pts, { frame: F.SPARK, c1: 0xfff0c0, c2: 0x5ad8b0, T: 0.1, arc: 0.2, n: 3 }); V.emit({ x, y: 1.6, z, n: 14, frame: F.STAR, color: 0xffe08a, color2: 0x5ad8b0, size: 0.4, life: 0.6, speed: 4, up: 2 }); return true;
    case 'marchingFire': V.emit({ x, y: 0.8, z, n: 30, frame: F.FLAME, color: 0xffe08a, color2: 0xff3a08, size: 0.8, life: 0.6, speed: 4, up: 3 }); return true;
    case 'orbShards': fan(V, x, z, ev.pts, { frame: F.SHARD, c1: 0xffffff, c2: 0x9adfff, T: 0.16, arc: 0.6, n: 2 }); return true;
    case 'leyPulse': burst(V, x, z, ev.r || 5, { c1: 0xe0d8ff, c2: 0x7a6aff, frame: F.RUNE, n: 30 }); V.decal({ x, z, kind: 'rune', size: (ev.r || 5) * 2, color: 0x9a8aff, dur: 0.6, alpha: 0.7, spin: -3 }); return true;
    case 'crossfire': V.wake({ x0: x, z0: z, x1: ev.ex, z1: ev.ez, style: 'star', dur: 0.4, width: 1.2 }); return true;
    case 'curveArrows': fan(V, x, z, ev.pts, { frame: F.FEATHER, c1: 0xe8fff6, c2: 0x6affc8, T: 0.14, arc: 1.2, n: 1, burst: 4 }); return true;
    // ---- the awakened ultimates
    case 'oathbreaker': {
      const L = ev.len || 10, a = ev.dir || 0, k = ev.k || 1;
      let t = 0;
      V.items.push({ update: (dt) => {
        t += dt;
        const f = Math.min(1, t / 0.3), cx = x + Math.cos(a) * L * f, cz = z + Math.sin(a) * L * f, w = 2 + L * f * 0.3;
        for (let i = 0; i < 6; i++) { const s = rnd(w); V.emit({ x: cx - Math.sin(a) * s, y: 0.4 + Math.random() * 1.6, z: cz + Math.cos(a) * s, n: 1, frame: F.EMBER, color: 0xff6a5a, color2: 0x8a0a0a, size: 0.5 + 0.2 * k, life: 0.4, up: 1, always: true }); }
        return t < 0.3;
      } });
      V.arc({ x, z, dir: a, range: L * 0.6, angle: 1.4, color: 0xff6a5a, color2: 0x5a0606, dur: 0.35, width: 0.6 });
      r.shake = Math.max(r.shake, 0.15 + 0.12 * k);
      return true;
    }
    case 'broadside':
      for (let i = 0; i < 6; i++) V.later(i * 0.06, () => V.impact({ x: x + rnd(ev.r * 0.6 || 5), z: z + rnd(ev.r * 0.6 || 5), radius: 2.4, color: 0xb0ffe0, color2: 0x2a8a6a, kind: 'scorch' }));
      r.shake = Math.max(r.shake, 0.4);
      return true;
    case 'secondStar': V.meteor({ x, z, delay: 0.5, radius: ev.r || 6, color: 0xc0b0ff, color2: 0x5a3aff, onLand: () => { r.shake = Math.max(r.shake, 0.5); } }); return true;
    case 'saintMemory':
      for (const [px, pz] of ev.pts || []) for (let i = 0; i < Math.min(3, ev.n || 1); i++) { const a = Math.random() * Math.PI; V.later(i * 0.06, () => V.wake({ x0: px - Math.cos(a) * 2, z0: pz - Math.sin(a) * 2, x1: px + Math.cos(a) * 2, z1: pz + Math.sin(a) * 2, style: 'sun', dur: 0.32 })); }
      r.shake = Math.max(r.shake, 0.45);
      return true;
    case 'sapling': V.emit({ x, y: 0.2, z, n: 10, frame: F.LEAF, color: 0xcaffb0, color2: 0x3aa020, size: 0.4, life: 0.7, speed: 1.5, up: 1.5 }); V.decal({ x, z, kind: 'rune', size: 1.4, color: 0x3aa020, dur: 3, alpha: 0.5, spin: 0.5 }); return true;
    case 'saplingsWake': for (const [px, pz] of ev.pts || []) burst(V, px, pz, 1.6, { c1: 0xcaffb0, c2: 0x3aa020, frame: F.LEAF, n: 14, glow: false }); return true;
    case 'mirror': V.emit({ x, y: 1.2, z, n: 8, frame: F.SHARD, color: 0xffffff, color2: 0x9adfff, size: 0.5, life: 1.6, speed: 0.4 }); return true;
    case 'mirrorsBreak': for (const [px, pz] of ev.pts || []) { V.wake({ x0: px - 1.8, z0: pz, x1: px + 1.8, z1: pz, style: 'frost', dur: 0.35 }); V.emit({ x: px, y: 1.2, z: pz, n: 12, frame: F.SHARD, color: 0xffffff, color2: 0x9adfff, size: 0.4, life: 0.5, speed: 5 }); } return true;
    case 'galeStep': V.emit({ x, y: 0.8, z, n: 20, frame: F.FEATHER, color: 0xe8fff6, color2: 0x6affc8, size: 0.55, life: 0.6, speed: 3, up: 1 }); V.ring({ x: ev.ex, z: ev.ez, r0: 0.3, r1: 2.4, color: 0x9affd8, dur: 0.3 }); return true;
    case 'earlyRise': V.inkPool({ x, z, dur: 0.8, radius: 1.6 }); fan(V, x, z, ev.pts, { frame: F.STAR, c1: 0xffffff, c2: 0xff4a5a, T: 0.14, arc: 0.4 }); return true;
    case 'bastionStrike': burst(V, x, z, ev.r || 8, { c1: 0xfff6d0, c2: 0xffc040, frame: F.STAR, n: 40 }); r.shake = Math.max(r.shake, 0.35); return true;
    case 'shieldBreak': V.emit({ x, y: 1.2, z, n: 16, frame: F.SHARD, color: 0xfff6d0, color2: 0xffc040, size: 0.35, life: 0.5, speed: 5 }); return true;
    default: return false;
  }
}
