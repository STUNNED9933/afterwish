// (1.74.38) Job Advancement v3's effects (sim/jobs3.js emits 'jobFx' with these kinds). Particles, light and rings
// only: no drawn lines (Ko Ko, 11 December 2026: "i don't really like these lines as skill effect").
import * as THREE from 'three';
import { F } from './vfx.js';

const rnd = (a = 1) => (Math.random() * 2 - 1) * a;

/** A bolt of particles flying from (x, z) to (tx, tz) in `T` seconds, bursting where it lands. */
export function fly(V, x, z, tx, tz, { T = 0.18, y = 1.1, arc = 0.8, frame = F.STAR, c1 = 0xffffff, c2 = 0xffc040, size = 0.55, n = 2, burst = 8 } = {}) {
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
    V.seam({ x0: x, z0: z, x1: ex, z1: ez, width: w, kind: decal, color: c1, color2: c2, dur: secs, draw: 0.15 }); // (2.46.0) one mark, not a row of stamps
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
  if (kind === 'rune' && (frame === F.RUNE || frame === F.STAR)) V.decal({ x, z, kind, size: r * 2, color: c2, dur: secs, alpha: 0.6, spin: 0.4 }); else V.patch({ x, z, radius: r, color: c1, color2: c2, dur: secs }); // (2.46.0) ground alight: it was the sun's picture, a flat orange disc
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
    case 'afterstrike': { // (2.5.0) the Afterstrike (sim/jobs.js AFTERSTRIKE): a ring of its colour where it lands, then its own look
      const c = ev.color || 0xffffff, R = ev.r || 3;
      V.ring({ x, z, r0: 0.3, r1: R, color: c, dur: 0.35, thick: 0.1 });
      // the three it took over keep the look they had (render/skillfx.js)
      if (ev.fx === 'pillar' || ev.fx === 'fang' || ev.fx === 'shards') { ev.kind = ev.fx === 'pillar' ? 'pillar' : ev.fx === 'fang' ? 'twinFang' : 'starfall'; return false; }
      const look = {
        crescent: { frame: F.EMBER, c1: 0xffb0a0, c2: c, n: 26, up: 1 },
        ring: { frame: F.STAR, c1: 0xffffff, c2: c, n: 30, up: 3 },
        petals: { frame: F.PETAL, c1: 0xf0f4ff, c2: 0x9aa4c0, n: 30, up: 1 },
        gust: { frame: F.LEAF, c1: 0xe8fff6, c2: c, n: 24, up: 1.5 },
        thorns: { frame: F.LEAF, c1: 0xc8ffb0, c2: 0x2a6a1a, n: 26, up: 4 },
        shot: { frame: F.SPARK, c1: 0xffe08a, c2: c, n: 28, up: 2 },
        flame: { frame: F.EMBER, c1: 0xffe080, c2: c, n: 30, up: 3 },
        frost: { frame: F.SNOW, c1: 0xffffff, c2: c, n: 28, up: 2 },
        rune: { frame: F.RUNE, c1: 0xe0d8ff, c2: c, n: 24, up: 2 },
      }[ev.fx] || { frame: F.SPARK, c1: 0xffffff, c2: c, n: 24, up: 2 };
      burst(V, x, z, R, look);
      if (ev.fx === 'crescent' || ev.fx === 'gust') V.arc({ x, z, dir: ev.dir || 0, range: R, angle: 2.2, color: look.c1, color2: c, dur: 0.25, width: 0.4 });
      if (ev.fx === 'shot') V.decal({ x, z, kind: 'scorch', size: R * 1.2, color: 0x1a2a2a, dur: 0.6, alpha: 0.5 });
      return true;
    }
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
      r.flash(r.geo('jobBeam', () => new THREE.CylinderGeometry(0.9, 1.2, 24, 16, 1, true).translate(0, 12, 0)), { x, z, y: 0, color: 0xc98a2a, dur: 0.45, opacity: 0.34, sx: 1.1, sz: 1.1 }); // (2.80.0) a shaft of light, not a wall of white: it hid the fight, and it comes often now
      burst(V, x, z, ev.r || 6, { c1: 0xffe0a0, c2: 0xffb030, frame: F.STAR, n: 20 });
      V.decal({ x, z, kind: 'sun', size: (ev.r || 6) * 1.6, color: 0xc98a2a, dur: 0.8, alpha: 0.4, spin: 1 });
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
    case 'mirrorDance': for (const [px, pz] of ev.pts || []) fly(V, px, pz, x, z, { frame: F.STAR, c1: 0xffffff, c2: 0x9a6cff, T: 0.16, arc: 0.4 }); V.later(0.17, () => burst(V, x, z, 2.5, { c1: 0xffe0e6, c2: 0x9a6cff, frame: F.STAR, n: 20 })); return true;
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
    case 'dawnMark': V.decal({ x, z, kind: 'sun', size: 1.7, color: 0xc99040, dur: 3, alpha: 0.4, spin: 1.2 }); return true;
    case 'dawnPillar': // (2.80.0) a thin shaft and rising sparks, four of them at a time: with a pack marked it was a wall of white
      if ((r.dawnAt || -9) > r.time || r.dawnAt == null || r.time - r.dawnAt > 0.2) { r.dawnAt = r.time; r.dawnN = 0; }
      if (r.dawnN++ < 4) r.flash(r.geo('jobBeam', () => new THREE.CylinderGeometry(0.9, 1.2, 24, 16, 1, true).translate(0, 12, 0)), { x, z, y: 0, color: 0xa8701c, dur: 0.3, opacity: 0.35, sx: 0.3, sz: 0.3 });
      V.emit({ x, y: 0.3, z, n: 5, frame: F.SPARK, color: 0xfff0c0, color2: 0xffa42a, size: 0.3, life: 0.45, speed: 1.5, up: 9, drag: 1, stretch: 2.4 });
      return true;
    case 'steelPetals': burst(V, x, z, ev.r || 4, { c1: 0xf0f4ff, c2: 0x9aa4c0, frame: F.PETAL, n: 30, up: 1 }); return true;
    case 'dragonDarts': fan(V, x, z, ev.pts, { frame: F.FLAME, c1: 0xffe08a, c2: 0xff6a10, T: 0.2, arc: 1.4 }); return true;
    case 'windpin': V.cyclone({ x, z, radius: 1.4, dur: 0.6 }); V.emit({ x, y: 1, z, n: 12, frame: F.FEATHER, color: 0xe8fff6, color2: 0x6affc8, size: 0.5, life: 0.6, speed: 3, up: 1 }); return true;
    case 'thornburst': burst(V, x, z, ev.r || 4, { c1: 0xcaffb0, c2: 0x2a7a10, frame: F.LEAF, n: 28 }); V.decal({ x, z, kind: 'rune', size: (ev.r || 4) * 1.8, color: 0x3aa020, dur: 0.8, alpha: 0.6, spin: 2 }); return true;
    case 'shardMark': fan(V, x, z, ev.pts, { frame: F.SHARD, c1: 0xffffff, c2: 0x9a6cff, T: 0.12, arc: 0.3, n: 1, burst: 4 }); return true;
    case 'firePillar':
      r.flash(r.geo('jobFireBeam', () => new THREE.CylinderGeometry(0.7, 1.1, 10, 14, 1, true).translate(0, 5, 0)), { x, z, y: 0, color: 0xff8a2a, dur: 0.5, opacity: 0.85 });
      burst(V, x, z, ev.r || 3, { c1: 0xffe08a, c2: 0xff3a08, frame: F.FLAME, n: 22, up: 5 });
      return true;
    case 'deepFreeze': V.iceSpikes({ x, z, radius: ev.r || 4, n: 10, dur: 1.2 }); burst(V, x, z, ev.r || 4, { c1: 0xffffff, c2: 0x9adfff, frame: F.SNOW, n: 20, glow: false }); return true;
    case 'splitBolt': fan(V, x, z, ev.pts, { frame: F.RUNE, c1: 0xe0d8ff, c2: 0x7a6aff, T: 0.14, arc: 0.5 }); return true;
    case 'blackFlower': V.inkPool({ x, z, dur: 2, radius: ev.r || 5 }); V.emit({ x, y: 0.8, z, n: 24, frame: F.PETAL, color: 0x4a2a5a, color2: 0x0a000a, size: 0.5, life: 1, speed: 3, up: 1.5 }); return true;
    // ---- the key perks
    case 'rootingSong': for (const [px, pz] of ev.pts || []) { V.decal({ x: px, z: pz, kind: 'rune', size: (ev.r || 5) * 2, color: 0x3aa020, dur: 1.5, alpha: 0.5, spin: 1 }); V.emit({ x: px, y: 0.3, z: pz, n: 16, frame: F.LEAF, color: 0xcaffb0, color2: 0x2a7a10, size: 0.45, life: 0.9, speed: 4, up: 0.5 }); } return true;
    case 'kunaiThrow': fly(V, x, z, ev.ex, ev.ez, { frame: F.STAR, c1: 0xffffff, c2: 0x9a6cff, T: 0.14, arc: 0.3 }); return true;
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
    case 'earlyRise': V.inkPool({ x, z, dur: 0.8, radius: 1.6 }); fan(V, x, z, ev.pts, { frame: F.STAR, c1: 0xffffff, c2: 0x9a6cff, T: 0.14, arc: 0.4 }); return true;
    case 'bastionStrike': burst(V, x, z, ev.r || 8, { c1: 0xfff6d0, c2: 0xffc040, frame: F.STAR, n: 40 }); r.shake = Math.max(r.shake, 0.35); return true;
    case 'shieldBreak': V.emit({ x, y: 1.2, z, n: 16, frame: F.SHARD, color: 0xfff6d0, color2: 0xffc040, size: 0.35, life: 0.5, speed: 5 }); return true;
    default: return false;
  }
}

// ---------------------------------------------------------------- (1.75) the X and C of Enlightenment (sim/enlight.js)
/** Where an enemy stands now (its view), or null once it is gone. */
const enemyAt = (r, id) => () => { const v = r.views && r.views.get(id); return v && v.model ? v.model.group.position : null; };
/** A lasting thing on the ground: `fn(t)` each frame for `secs`, or until the simulation says its zone has ended. */
function lasting(r, id, secs, fn) {
  const V = r.vfx, ended = r.enlEnded || (r.enlEnded = new Set());
  let t = 0;
  V.items.push({ update: (dt) => { t += dt; if (id != null && ended.has(id)) return false; fn(t, dt); return t < secs; } });
}
/** A mark that rides an enemy for `secs`: a sigil at its feet and motes over it. */
function riding(r, id, secs, { kind = 'sigil', c1, c2, frame = F.GLOW, size = 2.6 }) {
  const V = r.vfx, at = enemyAt(r, id);
  const g0 = at();
  if (!g0) return;
  V.decal({ x: g0.x, z: g0.z, kind, size, color: c2, dur: secs, spin: 1.4, alpha: 0.8, follow: at });
  lasting(r, null, secs, (t) => { const g = at(); if (!g) return; if (Math.random() < 0.4 * (V.quality || 1)) V.emit({ x: g.x + rnd(0.5), y: 2.6 + rnd(0.3), z: g.z + rnd(0.5), n: 1, frame, color: c1, color2: c2, size: 0.35, life: 0.5, up: 0.6, always: true }); });
}

/** (2.63.0) X's guard in each subclass's own colours and stuff: [light, deep, particle, how a wave looks]. */
export const GUARD_LOOK = {
  berserker: [0xff7a5a, 0x9a0a0a, F.EMBER, 'cut'], bulwark: [0xfff0c0, 0xffb830, F.STAR, 'sun'], samurai: [0xf4f7ff, 0x8a9ac8, F.BLADE, 'cuts'],
  sharpshooter: [0xffe08a, 0xff6a10, F.EMBER, 'ring'], windrunner: [0xd6fff0, 0x5ad0a8, F.FEATHER, 'cut'], grovekeeper: [0xd8ffb0, 0x4a9a3a, F.LEAF, 'thorn'],
  assassin: [0xd8c0ff, 0x5a2a9a, F.SHARD, 'cuts'], shadowdancer: [0xe0c8ff, 0x6a3ac0, F.WISP, 'cut'], corsair: [0xffd890, 0xd05a1a, F.SPARK, 'blast'],
  pyromancer: [0xffc070, 0xff4a10, F.FLAME, 'blast'], frostbinder: [0xf0fbff, 0x7ac8ff, F.SNOW, 'ice'], whalesinger: [0xe0fbff, 0x4ab8e0, F.DOT, 'ring'], soulstitcher: [0xffd0d8, 0xc03058, F.WISP, 'cut'], dawnwing: [0xfff6d0, 0xffb030, F.FEATHER, 'sun'], leymage: [0xd8d0ff, 0x7a5aff, F.RUNE, 'ring'],
};
/** Where the hero an event is about stands, as it moves. */
const heroOf = (r, ev) => { const a = () => (r.allyAt && ev.hero !== undefined ? r.allyAt(ev.hero) : null); return a() ? () => a() || { x: ev.x, z: ev.z } : () => (r.hero ? r.hero.group.position : { x: ev.x, z: ev.z }); };

/** (2.63.0) C's bind: chains of light round what it holds, for as long as it holds. */
export function boundFx(r, ev) {
  const V = r.vfx, [c1, c2] = GUARD_LOOK[ev.spec] || GUARD_LOOK.samurai, at = enemyAt(r, ev.id), big = ev.type === 'bossBound', S = big ? 3.2 : 1.5;
  V.decal({ x: ev.x, z: ev.z, kind: 'sigil', size: S * 2, color: c2, dur: ev.secs, spin: -1.6, alpha: 0.95, follow: at });
  lasting(r, null, ev.secs, (t) => { // two rings of links, going round it opposite ways
    const g = at(); if (!g) return;
    for (let i = 0; i < (big ? 4 : 1); i++) { const w = i % 2 ? 1 : -1, a = t * 5 * w + i * 1.571; V.emit({ x: g.x + Math.cos(a) * S * 0.55, y: (i < 2 ? 0.9 : 2.1) + Math.sin(a * 2) * 0.25, z: g.z + Math.sin(a) * S * 0.55, n: 1, frame: F.RING, color: c1, color2: c2, size: big ? 0.55 : 0.35, life: 0.28, always: true }); }
  });
  if (big) { V.ring({ x: ev.x, z: ev.z, r0: 7, r1: 1.4, color: c1, dur: 0.35, thick: 0.12 }); r.shake = Math.max(r.shake, 0.35); }
  return true;
}

export function enlFx(r, ev) {
  const V = r.vfx, x = ev.x, z = ev.z;
  if (ev.kind === 'guard' || ev.kind === 'guardWave' || ev.kind === 'guardEnd') {
    const [c1, c2, frame, look] = GUARD_LOOK[ev.spec] || GUARD_LOOK.samurai, at = heroOf(r, ev); // (drawn with what every other skill is drawn with)
    if (ev.kind === 'guard') { // a small dome on the hero for as long as nothing can touch them, and a ring on the ground
      // (2.77.3) Ko Ko, 28 December 2026: "while x skill untouchable effect is up, it should have better visuals to show that she is immune to being attacked": a bright shell to over the head, light running round it, and
      // (main.js 'dodge') every blow that comes breaks on it in plain sight
      V.dome({ x, z, radius: 1.75, dur: ev.secs, color: c1, follow: at, bright: 2.6, tall: 1.5 });
      let next = 0; lasting(r, null, ev.secs, (t) => {
        if (t < next) return; next = t + (ev.spec === 'soulstitcher' ? 0.06 : 0.11); const g = at(), i = Math.round(t / 0.06);
        if (ev.spec === 'soulstitcher') V.arc({ x: g.x, z: g.z, y: 0.25 + (i % 7) * 0.33, dir: t * 9 + i * 0.9, range: 1.15 + 0.25 * Math.sin(((i % 7) / 6) * Math.PI), angle: 4.4, color: 0xffffff, color2: 0xe03060, dur: 0.34, width: 0.2, tail: 0.9, tilt: i % 2 ? 0.16 : -0.16 }); // (wound up in her own thread)
        else V.arc({ x: g.x, z: g.z, y: 0.4 + (i % 3) * 0.75, dir: t * 6 + (i % 3) * 2.1, range: 1.6, angle: 1.7, color: 0xffffff, color2: c1, dur: 0.26, width: 0.14, tail: 0.9, tilt: 0.12 });
      });
      V.decal({ x, z, kind: 'rune', size: 4.4, color: c2, dur: ev.secs, spin: 1.2, alpha: 0.85, follow: at });
      lasting(r, null, ev.secs, () => { if (Math.random() > 0.6 * (V.quality || 1)) return; const g = at(), a = Math.random() * 6.283; V.emit({ x: g.x + Math.cos(a) * 1.7, y: 0.3, z: g.z + Math.sin(a) * 1.7, n: 1, frame, color: c1, color2: c2, size: 0.4, life: 0.7, up: 2.2, always: true }); });
      burst(V, x, z, 3, { c1, c2, frame, n: 26, up: 3 });
      if (!(r.allyAt && ev.hero !== undefined && r.allyAt(ev.hero))) r.shake = Math.max(r.shake, 0.25); // (your own only)
      return true;
    }
    if (ev.kind === 'guardEnd') { V.ring({ x, z, r0: 2, r1: 0.4, color: c1, dur: 0.25, thick: 0.1 }); return true; }
    const R = ev.r || 8, k = (ev.n || 0) * 0.9;
    V.ring({ x, z, r0: 1, r1: R, color: c1, dur: 0.42, thick: 0.1 });
    V.emit({ x, y: 0.7, z, n: 16, frame, color: c1, color2: c2, size: 0.5, life: 0.5, speed: R * 2, up: 1, drag: 1.6 });
    if (look === 'cut' || look === 'cuts') {
      for (let i = 0; i < (look === 'cuts' ? 3 : 2); i++) V.arc({ x, z, y: 0.7 + i * 0.35, dir: k + i * 2.1, range: R * (0.95 - i * 0.18), angle: 2.7, color: c1, color2: c2, dur: 0.34, flip: i % 2 === 1, width: 0.36, tilt: i ? 0.25 : 0 });
      // cuts that keep coming all round until the next wave: the blade is everywhere at once
      const N = Math.round((look === 'cuts' ? (ev.spec === 'samurai' ? 11 : 8) : 5) * (0.5 + 0.5 * (V.quality || 1)));
      for (let i = 0; i < N; i++) V.later(0.04 + (i / N) * 0.44, () => {
        const h = at(), a = k * 2.7 + i * 2.4, d = R * (0.22 + 0.6 * Math.abs(Math.sin(i * 1.9 + k))), px = h.x + Math.cos(a) * d, pz = h.z + Math.sin(a) * d;
        V.arc({ x: px, z: pz, y: 0.5 + (i % 3) * 0.55, dir: a + 1.4 + (i % 2) * 2, range: 2.6 + (i % 4) * 0.5, angle: 2.3, color: 0xffffff, color2: c2, dur: 0.24, flip: i % 2 === 1, width: 0.5, tilt: (i % 3) * 0.35 });
        V.emit({ x: px, y: 1, z: pz, n: 2, frame, color: c1, color2: c2, size: 0.35, life: 0.35, speed: 6, drag: 2 });
      });
    } else if (look === 'ice') V.iceSpikes({ x, z, radius: R * 0.8, n: 8, dur: 0.7 });
    else if (look === 'thorn') V.thorns({ x, z, radius: R * 0.7, n: 8, dur: 0.6, kind: 'thorn' });
    else if (look === 'sun') V.decal({ x, z, kind: 'sun', size: R * 1.7, color: c2, dur: 0.45, alpha: 0.7, spin: 1 });
    else if (look === 'blast') for (let i = 0; i < 3; i++) { const a = k + i * 2.094; V.emit({ x: x + Math.cos(a) * R * 0.55, y: 0.8, z: z + Math.sin(a) * R * 0.55, n: 9, frame, color: c1, color2: c2, size: 0.8, life: 0.4, speed: 4, up: 2.5 }); }
    else V.decal({ x, z, kind: 'sigil', size: R * 1.5, color: c2, dur: 0.45, alpha: 0.7, spin: 2 });
    return true;
  }
  const hero = () => (r.hero ? r.hero.group.position : { x, z });
  switch (ev.kind) {
    case 'zoneEnd': (r.enlEnded || (r.enlEnded = new Set())).add(ev.id); return true;
    // ---- Berserker
    case 'tether':
      for (const id of ev.ids || []) {
        const at = enemyAt(r, id);
        lasting(r, null, ev.secs || 6, () => {
          const g = at(), h = hero();
          if (!g || Math.random() > 0.55 * (V.quality || 1)) return;
          const k = Math.random();
          V.emit({ x: h.x + (g.x - h.x) * k, y: 1.2 + Math.sin(k * Math.PI) * 0.6, z: h.z + (g.z - h.z) * k, n: 1, frame: F.EMBER, color: 0xff4a3a, color2: 0x6a0808, size: 0.35, life: 0.35, always: true });
        });
        riding(r, id, ev.secs || 6, { kind: 'ink', c1: 0xff5a4a, c2: 0x8a0a0a, frame: F.EMBER, size: 2.2 });
      }
      burst(V, x, z, 3, { c1: 0xff6a5a, c2: 0x8a0a0a, frame: F.EMBER, n: 20 });
      return true;
    case 'rush': V.wake({ x0: x, z0: z, x1: ev.ex, z1: ev.ez, style: 'rend', dur: 0.4, width: 1.6 }); return true;
    case 'slam': burst(V, x, z, ev.r || 6, { c1: 0xff6a5a, c2: 0xa00a0a, frame: F.EMBER, n: 36, up: 3 }); V.decal({ x, z, kind: 'crack', size: 9, color: 0x4a0606, dur: 2, alpha: 0.7, additive: false }); r.shake = Math.max(r.shake, 0.45); return true;
    // ---- Bulwark
    case 'sunwall': {
      const a = ev.dir || 0, ox = -Math.sin(a), oz = Math.cos(a), hw = ev.hw || 4.5;
      lasting(r, ev.id, ev.secs || 6, () => {
        for (let i = 0; i < 3; i++) { const s = rnd(hw); V.emit({ x: x + ox * s, y: 0.2 + Math.random() * 2.6, z: z + oz * s, n: 1, frame: i ? F.GLOW : F.STAR, color: 0xfff6d0, color2: 0xffc040, size: i ? 0.9 : 0.35, life: 0.35, up: 1.2, always: true }); }
      });
      for (let i = -4; i <= 4; i++) V.decal({ x: x + ox * i, z: z + oz * i, kind: 'sun', size: 1.6, color: 0xffd870, dur: ev.secs || 6, alpha: 0.55, spin: 0.5 });
      return true;
    }
    case 'bell':
      V.dome({ x, z, radius: (ev.r || 7) * 0.5, dur: 0.6, color: 0xffd36a });
      burst(V, x, z, ev.r || 7, { c1: 0xfff6d0, c2: 0xffc040, frame: F.STAR, n: 40 });
      r.shake = Math.max(r.shake, 0.35);
      return true;
    case 'toll': V.ring({ x, z, r0: 0.3, r1: 2.4, color: 0xffe08a, dur: 0.35, thick: 0.14 }); V.emit({ x, y: 2.2, z, n: 10, frame: F.STAR, color: 0xffffff, color2: 0xffc040, size: 0.35, life: 0.5, speed: 3 }); return true;
    case 'wallWave': return true;
    case 'waveStep': burst(V, x, z, 3, { c1: 0xfff6d0, c2: 0xffc040, frame: F.STAR, n: 16, glow: false }); return true;
    // ---- Samurai
    case 'stance': lasting(r, null, ev.secs || 3, () => { const h = hero(); V.emit({ x: h.x + rnd(0.6), y: 1 + Math.random(), z: h.z + rnd(0.6), n: 1, frame: F.PETAL, color: 0xf0f4ff, color2: 0x9aa4c0, size: 0.3, life: 0.4, always: true }); }); V.ring({ x, z, r0: 1.6, r1: 1.4, color: 0xf0f4ff, dur: 1, thick: 0.06 }); return true;
    case 'counter': // (2.63.0) Mirror Stance's last cut
      V.emit({ x, y: 1.2, z, n: 1, frame: F.GLOW, color: 0xffffff, size: 10, life: 0.12, always: true });
      for (let i = 0; i < 3; i++) { const a = Math.random() * Math.PI; const L = (ev.r || 6) * 0.95; V.wake({ x0: x - Math.cos(a) * L, z0: z - Math.sin(a) * L, x1: x + Math.cos(a) * L, z1: z + Math.sin(a) * L, style: 'steel', dur: 0.36, width: 1.4 }); }
      r.shake = Math.max(r.shake, 0.4);
      return true;
    case 'stanceCut': V.arc({ x, z, dir: ev.dir || 0, range: 5, angle: 1.4, color: 0xf0f4ff, color2: 0x6a7aa0, dur: 0.3, width: 0.5 }); return true;
    case 'blossoms': V.wake({ x0: x, z0: z, x1: ev.ex, z1: ev.ez, style: 'steel', dur: 0.4, width: 1.6 }); V.emit({ x: ev.ex, y: 1, z: ev.ez, n: 16, frame: F.PETAL, color: 0xffd0e0, color2: 0xc07090, size: 0.45, life: 0.9, speed: 3, up: 1 }); return true;
    case 'petals': for (const [px, pz] of ev.pts || []) { V.emit({ x: px, y: 3.2, z: pz, n: 14, frame: F.PETAL, color: 0xffd0e0, color2: 0xc07090, size: 0.5, life: 0.9, speed: 1.5, up: -2, grav: 1 }); V.ring({ x: px, z: pz, r0: 0.3, r1: 1.6, color: 0xffd0e0, dur: 0.3 }); } return true;
    // ---- Sharpshooter
    case 'snare': lasting(r, ev.id, ev.secs || 8, () => { if (Math.random() < 0.2) V.emit({ x: x + rnd(1.2), y: 0.3, z: z + rnd(1.2), n: 1, frame: F.EMBER, color: 0xffc23a, color2: 0x8a3a08, size: 0.3, life: 0.6, up: 0.6, always: true }); }); V.decal({ x, z, kind: 'sigil', size: 3.6, color: 0xffb040, dur: ev.secs || 8, alpha: 0.6, spin: 0.6 }); return true;
    case 'snareShut': (r.enlEnded || (r.enlEnded = new Set())); V.thorns({ x, z, radius: 1.7, n: 7, dur: 1.4, kind: 'tooth' }); burst(V, x, z, 2.5, { c1: 0xffe08a, c2: 0xff8a2a, frame: F.SPARK, n: 18 }); return true;
    case 'lance': V.dragon({ x, z, tx: ev.ex, tz: ev.ez, scale: ev.thin ? 0.5 : 0.8, color: 0xffe08a, color2: 0xff6a10 }); return true;
    case 'erupt': burst(V, x, z, ev.r || 3, { c1: 0xffe08a, c2: 0xff3a08, frame: F.FLAME, n: 22, up: 4 }); return true;
    // ---- Windrunner
    case 'road':
      if (ev.trail) { // (2.16.8) Tailwind Trail: the gust that carries her, then feathers streaming off her heels while she runs
        V.wake({ x0: x, z0: z, x1: ev.ex, z1: ev.ez, style: 'rend', dur: 0.35, width: 1.4 });
        let lx = null, lz = null;
        lasting(r, ev.id, ev.secs || 8, () => {
          const h = hero(); if (!h) return;
          const moved = lx == null ? 0 : Math.hypot(h.x - lx, h.z - lz); lx = h.x; lz = h.z;
          if (moved < 0.02 || Math.random() > 0.9 * (V.quality || 1)) return;
          for (let i = 0; i < 2; i++) V.emit({ x: h.x + rnd(0.7), y: 0.5 + Math.random() * 0.6, z: h.z + rnd(0.7), n: 1, frame: F.FEATHER, color: 0xe8fff6, color2: 0x6affc8, size: 0.5, size1: 0.15, life: 1.1, up: 0.25, always: true });
        });
        return true;
      }
      lane(V, { x, z, ex: ev.ex, ez: ev.ez, w: ev.w || 3, secs: ev.secs || 6 }, { frame: F.FEATHER, c1: 0xe8fff6, c2: 0x6affc8, size: 0.5, up: 0.3, rate: 30, y: 0.4 }); return true;
    case 'roadArrow': fly(V, x, z, ev.ex, ev.ez, { frame: F.FEATHER, c1: 0xe8fff6, c2: 0x6affc8, T: 0.12, arc: 0.5, n: 1, burst: 4 }); return true;
    case 'storm': V.cyclone({ x, z, radius: ev.r || 5, dur: ev.secs || 5 }); return true;
    case 'stormBolt': V.emit({ x, y: 5, z, n: 1, frame: F.GLOW, color: 0xc8ffff, size: 2.4, life: 0.12, always: true }); V.emit({ x, y: 1, z, n: 10, frame: F.SPARK, color: 0xffffff, color2: 0x6affc8, size: 0.3, life: 0.3, speed: 6 }); return true;
    // ---- Grovekeeper
    case 'seeds':
      for (const [px, pz, id] of ev.pts || []) { fly(V, x, z, px, pz, { frame: F.LEAF, c1: 0xcaffb0, c2: 0x3aa020, T: 0.25, arc: 1.6, n: 1, burst: 3 }); lasting(r, id, ev.secs || 10, () => { if (Math.random() < 0.12) V.emit({ x: px + rnd(0.3), y: 0.25, z: pz + rnd(0.3), n: 1, frame: F.LEAF, color: 0xcaffb0, color2: 0x3aa020, size: 0.3, life: 0.8, up: 0.5, always: true }); }); V.decal({ x: px, z: pz, kind: 'rune', size: 1.2, color: 0x3aa020, dur: ev.secs || 10, alpha: 0.5, spin: 0.8 }); }
      return true;
    case 'sprout': burst(V, x, z, ev.r || 3, { c1: 0xcaffb0, c2: 0x2a7a10, frame: F.LEAF, n: 24 }); V.thorns({ x, z, radius: 1.5, n: 6, dur: 1.1 }); return true;
    case 'worldroot': burst(V, x, z, ev.r || 7, { c1: 0xd8ffc0, c2: 0x3a7a20, frame: F.LEAF, n: 40, up: 3 }); V.decal({ x, z, kind: 'crack', size: (ev.r || 7) * 1.6, color: 0x2a3a10, dur: 2.5, alpha: 0.7, additive: false }); r.shake = Math.max(r.shake, 0.4); return true;
    case 'volley': fly(V, x, z, ev.ex, ev.ez, { frame: F.LEAF, c1: 0xcaffb0, c2: 0x3aa020, T: 0.18, arc: 1.2, n: 2 }); return true;
    // ---- Assassin
    case 'brand': riding(r, ev.id, ev.secs || 6, { kind: 'sigil', c1: 0xe0a0ff, c2: 0x4a0a6a, frame: F.GLOW, size: 3 }); return true;
    case 'brandBurst': V.inkPool({ x, z, dur: 1, radius: ev.r || 4 }); burst(V, x, z, ev.r || 4, { c1: 0xe0a0ff, c2: 0x4a0a6a, frame: F.SPARK, n: 30 }); r.shake = Math.max(r.shake, 0.3); return true;
    case 'waltzStep': V.inkPool({ x: ev.ex, z: ev.ez, dur: 0.4, radius: 0.8 }); V.arc({ x: ev.ex, z: ev.ez, dir: Math.atan2(ev.tz - ev.ez, ev.tx - ev.ex), range: 2.2, angle: 1.5, color: 0xe0a0ff, color2: 0x2a0838, dur: 0.2, width: 0.35 }); return true;
    case 'waltzHome': V.inkPool({ x, z, dur: 0.6, radius: 1.2 }); return true;
    // ---- Shadowdancer
    case 'puppet': V.inkPool({ x, z, dur: ev.secs || 8, radius: 1 }); lasting(r, null, ev.secs || 8, () => { if (Math.random() < 0.3) V.emit({ x: x + rnd(0.3), y: 0.4 + Math.random() * 1.6, z: z + rnd(0.3), n: 1, frame: F.SMOKE, color: 0x2a1a3a, color2: 0x000000, size: 0.6, life: 0.6, up: 0.6, smoke: true, always: true }); }); return true;
    case 'puppetThrow': if (!ev.ally) r.puppetThrow = { dir: Math.atan2(ev.ez - z, ev.ex - x), t: 0.45 }; fly(V, x, z, ev.ex, ev.ez, { frame: F.STAR, c1: 0xffffff, c2: 0x9a6cff, T: 0.14, arc: 0.3, n: ev.n || 1 }); return true;
    case 'gate': { // (2.48.0) two doorways of dark light, where she goes in and where she and her shadows come out (it was a mark on the ground)
      const [sx, sz] = (ev.pts || [])[0] || [x, z], dir = Math.atan2(z - sz, x - sx);
      V.well({ x: sx, z: sz, radius: 1.5, dur: 0.7, stand: dir }); V.well({ x, z, radius: 2.1, dur: 1.3, stand: dir }); V.well({ x, z, radius: 2.4, dur: 1.1 });
      for (const [px, pz] of ev.pts || []) { V.inkPool({ x: px, z: pz, dur: 0.5, radius: 0.9 }); V.wake({ x0: px, z0: pz, x1: x, z1: z, y: 1.05, width: 0.7, color: 0xe2d2ff, color2: 0x5a2aa0, dur: 0.4, draw: 0.3, style: 'ink' }); }
      V.emit({ x, y: 1.4, z, n: 22, frame: F.WISP, color: 0xe2d2ff, color2: 0x6a2ae0, size: 0.6, life: 0.6, speed: 6, up: 1, drag: 2, stretch: 1.6 });
      return true;
    }
    // ---- Corsair
    case 'keg': fly(V, x, z, ev.ex, ev.ez, { frame: F.SMOKE, c1: 0x8a6a4a, c2: 0x3a2a1a, T: 0.35, arc: 0.1, y: 0.4, n: 1, burst: 3 }); V.decal({ x: ev.ex, z: ev.ez, kind: 'scorch', size: 1.8, color: 0x2a1a0a, dur: ev.secs || 10, alpha: 0.6, additive: false }); lasting(r, ev.id, ev.secs || 10, () => { if (Math.random() < 0.25) V.emit({ x: ev.ex, y: 1, z: ev.ez, n: 1, frame: F.SPARK, color: 0xffe08a, color2: 0xff6a10, size: 0.2, life: 0.3, up: 2, always: true }); }); return true;
    case 'kegBlow': (r.enlEnded || (r.enlEnded = new Set())); V.impact({ x, z, radius: ev.r || 6, color: 0xffb060, color2: 0xff4a10 }); burst(V, x, z, ev.r || 6, { c1: 0xffe08a, c2: 0xff3a08, frame: F.FLAME, n: 44, up: 5 }); r.shake = Math.max(r.shake, 0.6); return true;
    case 'kraken':
      for (const [px, pz] of ev.pts || []) { V.thorns({ x: px, z: pz, radius: 1.8, n: 5, dur: 1.3, kind: 'arm' }); V.emit({ x: px, y: 0.4, z: pz, n: 16, frame: F.SMOKE, color: 0x2a8a6a, color2: 0x0a2a20, size: 0.7, life: 0.8, speed: 2, up: 3, smoke: true }); }
      r.shake = Math.max(r.shake, 0.35);
      return true;
    case 'slam2': burst(V, x, z, 2.2, { c1: 0xb0ffe0, c2: 0x2a8a6a, frame: F.SPARK, n: 16, glow: false }); return true;
    case 'hurl': fly(V, x, z, ev.ex, ev.ez, { frame: F.SMOKE, c1: 0x8a6a4a, c2: 0x3a2a1a, T: 0.4, arc: 4, n: 2, burst: 6 }); V.later(0.4, () => { V.impact({ x: ev.ex, z: ev.ez, radius: ev.keg ? 6 : 3 }); r.shake = Math.max(r.shake, ev.keg ? 0.5 : 0.25); }); return true;
    // ---- Pyromancer
    case 'seed': riding(r, ev.id, ev.secs || 8, { kind: 'sun', c1: 0xffe08a, c2: 0xff6a10, frame: F.EMBER, size: 2.4 }); return true;
    case 'seedFlare': burst(V, x, z, 2.5, { c1: 0xffe08a, c2: 0xff3a08, frame: F.FLAME, n: 14, glow: false }); return true;
    case 'seedErupt': V.impact({ x, z, radius: ev.r || 5 }); burst(V, x, z, ev.r || 5, { c1: 0xffe08a, c2: 0xff3a08, frame: F.FLAME, n: 36, up: 5 }); r.shake = Math.max(r.shake, 0.45); return true;
    case 'sunfall': V.meteor({ x, z, delay: ev.delay || 0.7, radius: ev.r || 6, color: 0xffd060, color2: 0xff3a08, scale: 1.3 }); return true;
    case 'sunLand': pool(V, x, z, ev.r || 6, ev.secs || 4, { c1: 0xffe08a, c2: 0xff4a10, frame: F.FLAME, kind: 'scorch', up: 2, rate: 26 }); r.shake = Math.max(r.shake, 0.5); return true;
    // ---- Frostbinder
    case 'dome': V.dome({ x, z, radius: ev.r || 5, dur: ev.secs || 5, color: 0xbfeeff }); lasting(r, ev.id, ev.secs || 5, () => { if (Math.random() < 0.4) V.emit({ x: x + rnd(ev.r || 5), y: 0.3 + Math.random() * 3, z: z + rnd(ev.r || 5), n: 1, frame: F.SNOW, color: 0xffffff, color2: 0x9adfff, size: 0.35, life: 0.8, always: true }); }); return true;
    case 'zeroGather': V.ring({ x, z, r0: ev.r || 8, r1: 0.5, color: 0xbfeeff, dur: ev.delay || 0.5, thick: 0.1 }); V.emit({ x, y: 1, z, n: 24, frame: F.SNOW, color: 0xffffff, color2: 0x9adfff, size: 0.4, life: 0.5, speed: -6 }); return true;
    case 'zero': V.iceSpikes({ x, z, radius: ev.r || 8, n: 18, dur: 1.6 }); burst(V, x, z, ev.r || 8, { c1: 0xffffff, c2: 0x9adfff, frame: F.SNOW, n: 40 }); r.shake = Math.max(r.shake, 0.45); return true;
    case 'domeShatter': V.iceSpikes({ x, z, radius: ev.r || 5, n: 12, dur: 1.2 }); fan(V, x, z, ev.pts, { frame: F.SHARD, c1: 0xffffff, c2: 0x9adfff, T: 0.18, arc: 0.6, n: 2 }); return true;
    // ---- Ley Mage
    case 'anchor': V.well({ x, z, radius: 1.1, dur: ev.secs || 10 }); // (2.49.0) a door kept open for her
       lasting(r, null, ev.secs || 10, () => { if (Math.random() < 0.3) V.emit({ x: x + rnd(1), y: 0.3, z: z + rnd(1), n: 1, frame: F.RUNE, color: 0xd8d0ff, color2: 0x7a6aff, size: 0.4, life: 0.8, up: 1.2, always: true }); }); return true;
    case 'anchorBack': burst(V, x, z, ev.r || 4, { c1: 0xe0d8ff, c2: 0x7a6aff, frame: F.RUNE, n: 20 }); burst(V, ev.ex, ev.ez, ev.r || 4, { c1: 0xe0d8ff, c2: 0x7a6aff, frame: F.RUNE, n: 20 }); return true;
    case 'converge': // (2.49.0) the beams its words speak of, each burnt along the ground as it comes in (they were a few small runes in flight)
      V.ring({ x, z, r0: 3.6, r1: 0.6, color: 0xb49cff, dur: ev.delay || 0.4, thick: 0.08 });
      for (const [px, pz] of ev.pts || []) {
        V.emit({ x: px, y: 1, z: pz, n: 1, frame: F.GLOW, color: 0xf0e6ff, color2: 0x7a4ae0, size: 1.2, size1: 2.4, life: ev.delay || 0.4, always: true });
        V.later((ev.delay || 0.4) * 0.6, () => { V.seam({ x0: px, z0: pz, x1: x, z1: z, width: 1.5, kind: 'rune', color: 0xf0e6ff, color2: 0x6a3ae0, dur: 1.3, draw: 0.12 }); V.wake({ x0: px, z0: pz, x1: x, z1: z, y: 1.1, width: 0.9, color: 0xffffff, color2: 0x7a4ae0, dur: 0.45, draw: 0.25, style: 'star' }); });
      }
      return true;
    case 'convergeBurst': V.well({ x, z, radius: (ev.r || 4) * 0.62, dur: 0.9 }); burst(V, x, z, ev.r || 4, { c1: 0xe0d8ff, c2: 0x7a6aff, frame: F.RUNE, n: 34 }); V.decal({ x, z, kind: 'rune', size: (ev.r || 4) * 2, color: 0x9a8aff, dur: 0.8, alpha: 0.8, spin: -3 }); r.shake = Math.max(r.shake, 0.35); return true;
    default: return false;
  }
}

// ---------------------------------------------------------------- (1.76) Skill Awakenings (sim/awaken.js)
const AW_COL = { whalesinger: [0xe0fbff, 0x4ab8e0, F.DOT], soulstitcher: [0xffd0d8, 0xc03058, F.WISP], dawnwing: [0xfff6d0, 0xffb030, F.FEATHER], berserker: [0xff6a5a, 0x8a0a0a, F.EMBER], bulwark: [0xfff6d0, 0xffc040, F.STAR], samurai: [0xf0f4ff, 0x9aa4c0, F.PETAL], sharpshooter: [0xffe08a, 0xff6a10, F.FLAME], windrunner: [0xe8fff6, 0x6affc8, F.FEATHER], grovekeeper: [0xcaffb0, 0x3aa020, F.LEAF], assassin: [0xe0a0ff, 0x4a0a6a, F.SPARK], shadowdancer: [0xe2d2ff, 0x9a6cff, F.STAR] /* (2.42.0) hers is the violet of her shadows; it was red */, corsair: [0xb0ffe0, 0x2a8a6a, F.SPARK], pyromancer: [0xffe08a, 0xff3a08, F.FLAME], frostbinder: [0xffffff, 0x9adfff, F.SNOW], leymage: [0xe0d8ff, 0x7a6aff, F.RUNE] };
export function awFx(r, ev) {
  const V = r.vfx, x = ev.x, z = ev.z, [c1, c2, fr] = AW_COL[ev.spec] || [0xd8f4ff, 0x8fe6ff, F.GLOW];
  switch (ev.kind) {
    case 'pull': V.ring({ x, z, r0: ev.r || 6, r1: 0.6, color: 0xd8f4ff, dur: 0.35, thick: 0.12 }); V.emit({ x, y: 0.8, z, n: 20, frame: F.SMOKE, color: 0xd8e8ff, color2: 0x405070, size: 0.6, life: 0.4, speed: -(ev.r || 6) * 2, smoke: true }); return true;
    case 'guard': V.emit({ x, y: 1.2, z, n: 16, frame: F.GLOW, color: 0xd8f4ff, color2: 0x8fe6ff, size: 0.4, life: 0.6, speed: 2, up: 1 }); V.ring({ x, z, r0: 0.4, r1: 1.8, color: 0x8fe6ff, dur: 0.4 }); return true;
    case 'carry': V.wake({ x0: x, z0: z, x1: ev.ex, z1: ev.ez, style: 'steel', dur: 0.4, width: 1.8 }); return true;
    case 'afterCall': V.decal({ x, z, kind: 'sigil', size: (ev.r || 4) * 1.4, color: 0x8fe6ff, dur: ev.delay || 0.5, spin: 4, alpha: 0.7 }); return true;
    case 'after': burst(V, x, z, ev.r || 4, { c1, c2, frame: fr, n: 26 }); return true;
    case 'open': riding(r, ev.id, ev.secs || 4, { kind: 'rune', c1: 0xd8f4ff, c2: 0x8fe6ff, frame: F.GLOW, size: 2 }); return true;
    case 'opened': V.emit({ x, y: 1.4, z, n: 12, frame: F.SHARD, color: 0xffffff, color2: 0x8fe6ff, size: 0.35, life: 0.35, speed: 6 }); return true;
    case 'field': if (ev.spec === 'shadowdancer') { // (2.42.0) Deep Shadow: the ground goes dark, as it says (it was a flat red disc, like a boss's warning)
      const R = ev.r || 3, secs = ev.secs || 4;
      V.decal({ x, z, kind: 'ink', size: R * 2.1, color: 0x180a28, dur: secs, spin: 0.25, alpha: 0.62, additive: false }); V.decal({ x, z, kind: 'ink', size: R * 1.7, color: 0x6a40b8, dur: secs, spin: -0.4, alpha: 0.28 });
      V.every(secs, 0.16, () => { const a = Math.random() * 6.283, d = Math.sqrt(Math.random()) * R; V.emit({ x: x + Math.cos(a) * d, y: 0.2, z: z + Math.sin(a) * d, n: 1, frame: F.WISP, color: 0xb28cff, size: 0.4, life: 0.8, up: 1 }); });
      return true;
    }
      pool(V, x, z, ev.r || 3, ev.secs || 4, { c1, c2, frame: fr, kind: 'rune', up: 0.6, rate: 10 }); return true;
    case 'trail': lane(V, { x, z, ex: ev.ex, ez: ev.ez, w: ev.w || 2.4, secs: ev.secs || 3 }, { frame: fr, c1, c2, size: 0.45, up: 0.6, rate: 24 }); return true;
    case 'pathCut': V.wake({ x0: x, z0: z, x1: ev.ex, z1: ev.ez, style: 'star', dur: 0.35, width: 1.4 }); return true;
    case 'spiritBurst': for (const [px, pz] of ev.pts || []) burst(V, px, pz, ev.r || 3, { c1: 0xcaffb0, c2: 0x2a7a10, frame: F.LEAF, n: 16, glow: false }); return true;
    case 'spread': fan(V, x, z, ev.pts, { frame: fr, c1, c2, T: 0.14, arc: 0.6, n: 2 }); return true;
    case 'refund': V.emit({ x, y: 1.6, z, n: 10, frame: F.STAR, color: 0xffffff, color2: 0x8fe6ff, size: 0.35, life: 0.5, speed: 3, up: 2 }); return true;
    case 'formGuard': burst(V, x, z, ev.r || 10, { c1: 0xfff6d0, c2: 0xffc040, frame: F.STAR, n: 30 }); return true;
    case 'formShadows': for (const [px, pz] of ev.pts || []) burst(V, px, pz, ev.r || 3, { c1: 0xffffff, c2: 0x9a6cff, frame: F.STAR, n: 18 }); return true;
    case 'formBurst': burst(V, x, z, ev.r || 7, { c1, c2, frame: fr, n: 40, up: 3 }); r.shake = Math.max(r.shake, 0.35); return true;
    case 'echo': V.emit({ x, y: 1.2, z, n: 8, frame: F.GLOW, color: 0xd8f4ff, size: 0.5, life: 0.25, speed: 2 }); return true;
    default: return false;
  }
}

// ---------------------------------------------------------------- (1.77) the Chain Codex (sim/codex.js)
export function codexFx(r, ev) {
  const V = r.vfx, x = ev.x, z = ev.z, [c1, c2, fr] = AW_COL[ev.spec] || [0xffe9b0, 0xffb040, F.STAR];
  switch (ev.kind) {
    case 'spread': fan(V, x, z, ev.pts, { frame: fr, c1, c2, T: 0.14, arc: 0.7, n: 2 }); return true;
    case 'volley': for (const [sx, sz, ex, ez] of ev.pts || []) fly(V, sx, sz, ex, ez, { frame: F.LEAF, c1: 0xcaffb0, c2: 0x3aa020, T: 0.18, arc: 1.2, n: 2 }); return true;
    case 'burst': case 'nova': burst(V, x, z, ev.r || 4, { c1, c2, frame: fr, n: 28 }); V.decal({ x, z, kind: 'sigil', size: (ev.r || 4) * 1.6, color: 0xffe9b0, dur: 0.6, spin: 3, alpha: 0.6 }); return true;
    case 'pull': V.ring({ x, z, r0: ev.r || 7, r1: 0.6, color: c1, dur: 0.35, thick: 0.12 }); return true;
    case 'guard': V.ring({ x, z, r0: 0.4, r1: 2, color: 0xffe9b0, dur: 0.4 }); V.emit({ x, y: 1.2, z, n: 14, frame: F.GLOW, color: 0xfff6d0, color2: 0xffc040, size: 0.4, life: 0.6, speed: 2, up: 1 }); return true;
    case 'haste': V.emit({ x, y: 1.4, z, n: 12, frame: F.STAR, color: 0xffffff, color2: 0xffe9b0, size: 0.35, life: 0.5, speed: 3, up: 2 }); return true;
    case 'prime': V.ring({ x, z, r0: 0.4, r1: ev.r || 5, color: c1, dur: 0.4, thick: 0.1 }); return true;
    case 'echo': case 'spiritVolley': return true;
    default: return false;
  }
}

// ---------------------------------------------------------------- (1.78) the riposte and Momentum (sim/technique.js)
export function riposteFx(r, ev) {
  const V = r.vfx, x = ev.x, z = ev.z;
  if (ev.ally) return true;
  if (r.heroAnim) r.heroAnim.move = 'riposteCut'; // (1.79) the cut out of the guard (a sword body's own; rigged.js)
  V.wake({ x0: ev.fx, z0: ev.fz, x1: x, z1: z, style: ev.perfect ? 'sun' : 'steel', dur: 0.3, width: ev.perfect ? 1.8 : 1.3 });
  V.emit({ x, y: 1.3, z, n: ev.perfect ? 36 : 20, frame: F.SPARK, color: 0xffffff, color2: ev.perfect ? 0xffc040 : 0x9fe8ff, size: 0.4, life: 0.4, speed: ev.perfect ? 12 : 8, up: 3, drag: 2 });
  V.emit({ x, y: 1.3, z, n: 1, frame: F.GLOW, color: ev.perfect ? 0xffe08a : 0xd8f4ff, size: ev.perfect ? 6 : 4, life: 0.15, always: true });
  for (const [px, pz] of ev.pts || []) fly(V, x, z, px, pz, { frame: F.SPARK, c1: 0xffffff, c2: 0x9fe8ff, T: 0.1, arc: 0.3, n: 2 });
  if (ev.wide) V.ring({ x: ev.fx, z: ev.fz, r0: 0.4, r1: 4, color: 0xd8f4ff, dur: 0.3, thick: 0.14 });
  r.hitStop = Math.max(r.hitStop || 0, ev.perfect ? 0.09 : 0.06);
  r.shake = Math.max(r.shake, ev.perfect ? 0.5 : 0.3);
  return true;
}
export function momentumFx(r, ev) {
  const V = r.vfx;
  if (ev.ally || !r.hero) return true;
  const g = r.hero.group.position;
  if (ev.release) { V.ring({ x: g.x, z: g.z, r0: 0.4, r1: 3.2, color: 0xffe08a, dur: 0.35, thick: 0.16 }); V.emit({ x: g.x, y: 1.4, z: g.z, n: 24, frame: F.STAR, color: 0xffffff, color2: 0xffc040, size: 0.4, life: 0.5, speed: 6, up: 2 }); return true; }
  if (ev.n > 0) V.emit({ x: g.x, y: 2.4, z: g.z, n: 4 + ev.n * 3, frame: F.STAR, color: 0xffffff, color2: 0x9fe8ff, size: 0.3, life: 0.45, speed: 2.5, up: 1.5 });
  return true;
}

// ---------------------------------------------------------------- (1.82) the Wishkin at work (sim/kin.js)
export function kinFx(r, ev) {
  const V = r.vfx;
  const v = r.petViews && (r.petViews.get(ev.pid) || r.petViews.get('me'));
  const at = v && v.pet && v.pet.group ? v.pet.group.position : { x: ev.x, z: ev.z, y: 0.6 };
  const px = at.x, pz = at.z;
  switch (ev.kind) {
    case 'strike':
      fly(V, px, pz, ev.tx, ev.tz, { T: 0.14, y: 0.7, arc: 0.6, frame: F.STAR, c1: 0xffffff, c2: 0xffd6ec, size: 0.45, n: 2, burst: 6 });
      break;
    case 'pounce':
      fly(V, px, pz, ev.tx, ev.tz, { T: 0.16, y: 0.9, arc: 1.2, frame: F.STAR, c1: 0xffffff, c2: 0xffb0d0, size: 0.6, n: 3, burst: 10 });
      burst(V, ev.tx, ev.tz, 3, { c1: 0xffffff, c2: 0xffb0d0, n: 20, thick: 0.12, dur: 0.32 });
      for (const [x, z] of ev.pts || []) V.emit({ x, y: 1, z, n: 6, frame: F.SPARK, color: 0xffffff, color2: 0xffb0d0, size: 0.3, life: 0.35, speed: 4, up: 2 });
      break;
    case 'mend':
    case 'bigmend':
      fly(V, px, pz, ev.tx, ev.tz, { T: 0.22, y: 0.8, arc: 1, frame: F.STAR, c1: 0xffffff, c2: 0x8affb0, size: ev.kind === 'bigmend' ? 0.7 : 0.45, n: ev.kind === 'bigmend' ? 4 : 2, burst: 0 });
      V.emit({ x: ev.tx, y: 1.2, z: ev.tz, n: ev.kind === 'bigmend' ? 26 : 12, frame: F.STAR, color: 0xffffff, color2: 0x8affb0, size: 0.35, life: 0.6, speed: 1.6, up: 2.4 });
      if (ev.kind === 'bigmend') V.ring({ x: ev.tx, z: ev.tz, r0: 0.4, r1: 2.6, color: 0x8affb0, dur: 0.4, thick: 0.14 });
      break;
    case 'soak':
      V.ring({ x: px, z: pz, r0: 0.2, r1: 1.1, color: 0x9fd8ff, dur: 0.22, thick: 0.1 });
      V.emit({ x: px, y: 0.6, z: pz, n: 5, frame: F.SPARK, color: 0xffffff, color2: 0x9fd8ff, size: 0.25, life: 0.25, speed: 3, up: 1 });
      break;
    case 'broken':
      V.emit({ x: px, y: 0.6, z: pz, n: 22, frame: F.SPARK, color: 0xffffff, color2: 0x6fb8ff, size: 0.35, life: 0.45, speed: 6, up: 2 });
      break;
    case 'ward':
      V.ring({ x: px, z: pz, r0: 1.4, r1: 0.4, color: 0x9fd8ff, dur: 0.35, thick: 0.12 });
      break;
    case 'toll':
      V.ring({ x: ev.x, z: ev.z, r0: 0.6, r1: ev.r || 5, color: 0xfff0b0, dur: 0.45, thick: 0.12 });
      break;
    case 'call':
      // (1.83) it calls the foes near it: a rose ring out from it, and a bright chirp of light over it
      V.ring({ x: px, z: pz, r0: 0.5, r1: ev.r || 7, color: 0xff9ad0, dur: 0.5, thick: 0.14 });
      V.emit({ x: px, y: (at.y || 0.6) + 0.4, z: pz, n: 10, frame: F.STAR, color: 0xffffff, color2: 0xff9ad0, size: 0.35, life: 0.45, speed: 2.2, up: 2.2 });
      break;
    case 'last':
      V.ring({ x: ev.x, z: ev.z, r0: 0.3, r1: 3, color: 0xffd860, dur: 0.5, thick: 0.18 });
      V.emit({ x: ev.x, y: 1.3, z: ev.z, n: 30, frame: F.STAR, color: 0xffffff, color2: 0xffd860, size: 0.45, life: 0.6, speed: 5, up: 3 });
      break;
  }
  return true;
}
