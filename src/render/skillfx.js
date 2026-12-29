// Every skill's look (1.14): what the renderer draws for each cast and each skill event, with the effects in
// vfx.js. skillFx() answers true for what it drew, and the renderer then skips its old flat shapes for it.
// shotFx() draws the 1.14 shots (and the old ones) as they fly; formFx() the bossing forms on the hero.
import { palmRide } from './handfx.js'; // (2.92.0)
import { formQCast, formQLand, galeFrontStep } from './formqfx.js'; // (2.92.0)
import { skyStar } from './starfx.js'; // (2.90.0)
import { stompFx } from './shieldfx.js';
import { wellBoltFx, spearFx } from './prismfx.js'; // (2.83.0)
import { brandFx, boom } from './emberfx.js'; // (2.88.0)
import { hipFx, blunderFx, coinShotFx } from './powderfx.js'; // (2.83.0)
import { bothBladesFx, lotusFx } from './nightfx.js'; // (2.82.0)
import { oneLineFx } from './hangfx.js'; // (2.82.0)
import { redBlow, redBurst, hellrushFx } from './redfx.js'; // (2.81.0)
import { PATH_CAST, sunThrust, alightRing } from './menderpathfx.js';
import * as THREE from 'three';
import { shipFires } from './ghostship.js'; // (2.44.0)
import { groveThorn } from './greatgrove.js'; // (2.45.0)
import { F } from './vfx.js';
import { gust, burstOfAir } from './windfx.js';
import { stillStrike } from './stillfx.js'; // (2.54.0) Dimension Step's still point
import { FLARE } from '../sim/opening.js';
import { warmFifth } from './fifthpaint.js';
import { fifthCall, fifthWave } from './fifthfx.js'; // (2.21.0) the 5th Job skills, seen
import { job3Fx, enlFx, boundFx, awFx, codexFx, riposteFx, momentumFx, kinFx } from './job3fx.js'; // (1.74.38); (1.75) enlFx
import { kitSpecies, kitTexture } from './naturekit.js'; // (1.74.5) the Grovekeeper's roots

// (1.74.5) A bare tree of the nature kit, painted dark, most of it under the ground: what shows is its crown of
// clawing branches, which is what roots bursting up look like. Its materials made once (the kit's bark grain).
const ROOT_MATS = new Map();
function rootParts(seed) {
  const sp = kitSpecies('dead', { seed, bark: '#3a2a1c' });
  if (!sp) return null;
  return sp.layers.map((L) => {
    if (!ROOT_MATS.has(L.mat)) ROOT_MATS.set(L.mat, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, metalness: 0, map: kitTexture(L.mat) }));
    return { geo: L.geo, mat: ROOT_MATS.get(L.mat) };
  });
}

const rnd = (a = 1) => (Math.random() * 2 - 1) * a;

/** Colours by subclass (and class, for the base kits). */
const HUE = {
  warrior: [0xe8f4ff, 0x7ab8ff], berserker: [0xff3a2a, 0x7a0a10], bulwark: [0xffe08a, 0xd08a20],
  archer: [0xfff0b0, 0xd0a040], sharpshooter: [0xffc23a, 0xff6a10], windrunner: [0xc8ffe8, 0x40c890],
  rogue: [0xd8c0ff, 0x7a4adf], assassin: [0xc070ff, 0xff2a5a], shadowdancer: [0xd8e4ff, 0x5a4adf],
  mage: [0xbfe6ff, 0x5a8aff], pyromancer: [0xffa040, 0xff2a08], frostbinder: [0xd8f6ff, 0x5ab8ff],
  samurai: [0xffffff, 0x9ab8ff], grovekeeper: [0xc8ffb0, 0x3a9a4a], whalesinger: [0xd8f8ff, 0x3aa8d8], soulstitcher: [0xffc0cc, 0xc03058], dawnwing: [0xfff0b8, 0xffa830], mender: [0xfff2d0, 0x5ab8a8], leymage: [0xe0d8ff, 0x7a5aff], corsair: [0xffe0a0, 0x5ad8b0], // (1.31)
};
const hueOf = (r, ev) => {
  const spec = ev.ally ? (r.allyViews.get(ev.hero) || {}).spec : r.heroSpec;
  const cls = ev.ally ? (r.allyViews.get(ev.hero) || {}).cls : r.heroCls;
  return HUE[spec] || HUE[cls] || HUE.warrior;
};

/** Where the caster stands now (the model), else the event's own place. */
/**
 * (1.71.3) Ko Ko: "better slashing effects needed for bulwalk attacks, especially bossing form q" and "bulwark q and w still
 * leave the out of place circle on the floor". A slash as light, not a shape: along the blade's path, point by point as
 * it passes, a soft glow, painted sparks thrown along the swing (stretched into streaks), and a few torn off outward;
 * at the end, a flare. Held at blade height, so it reads as a swing in the air, not a mark on the floor.
 */
/**
 * (1.74.21) A blade trail made of light, not drawn (Ko Ko: "please make sure nothing is drawn, with proper effects";
 * before that, of the glowing dots: "the ball trail rather than a slashing trail"). Along the edge of the swing, in the
 * order the blade crosses it (in `sweep` seconds, fast whatever the wind-up), streaks of light are laid down so close
 * together that they run into one stroke: a white blade-shaped core, a wider coloured glow round it, both stretched
 * along the way the blade moves; fainter glow further in, where the flat of the blade passed; sparks thrown off the edge.
 * `turn`: +1 if the swing turns with the angle, -1 against it. `vertical`: the swing stands on its edge (a rising cut):
 * the same, in the upright plane through `dir`, rising from below the ground to over the head.
 */
function bladeTrail(V, { x, z, y = 1.05, dir, range, angle, turn = 1, sweep = 0.08, c1 = 0xffd98a, c2 = 0xffa82a, heavy = 1, life = 0.26, vertical = false }) {
  // (1.74.22) Ko Ko: "the bulwark q still doesn't look sharp (still got the round balls)". Every streak in the game
  // had been invisible (vfx.js drew a stretched sprite mirrored, and its back was culled), so only the round glows
  // were ever seen. Now the stroke is streaks: blade-shaped slivers laid along the edge, each stretched the way the
  // blade moves, so they join into one sharp line; a thin stretched glow round it; sparks thrown off.
  const arcLen = range * angle, N = Math.max(12, Math.min(80, Math.round(arcLen * 3.4))), base = V.h(x, z);
  const at = (k, rr) => {
    const t = (k - 0.5) * angle;
    if (!vertical) { const a = dir + turn * t, tan = a + turn * Math.PI / 2; return { px: x + Math.cos(a) * rr, py: base + y, pz: z + Math.sin(a) * rr, vx: Math.cos(tan), vy: 0, vz: Math.sin(tan), tan }; }
    const fwd = Math.cos(t) * rr, up = Math.sin(t) * rr, hs = -Math.sin(t); // rising: low in front, then up over the head
    return { px: x + Math.cos(dir) * fwd, py: base + y + up, pz: z + Math.sin(dir) * fwd, vx: Math.cos(dir) * hs, vy: Math.cos(t), vz: Math.sin(dir) * hs, tan: dir };
  };
  const mv = (E, sp) => ({ speed: 0, vx: E.vx * sp, vy: E.vy * sp, vz: E.vz * sp, up: 0 });
  for (let i = 0; i < N; i++) {
    const k = (i + 0.5) / N;
    V.later(sweep * k, () => {
      const E = at(k, range * 0.97), B = at(k, range * 0.93);
      V.emit({ x: E.px, y: E.py, z: E.pz, n: 1, frame: F.BLADE, color: 0xffffff, color2: c1, size: 0.42 * heavy, size1: 0.16 * heavy, life, ...mv(E, 2), stretch: 6, fadePow: 2.5, spin: 0, always: true });
      V.emit({ x: B.px, y: B.py, z: B.pz, n: 1, frame: F.GLOW, color: c1, color2: c2, size: 0.8 * heavy, size1: 0.35 * heavy, alpha: 0.6, life: life * 1.3, ...mv(B, 1.5), stretch: 4, fadePow: 2, spin: 0, always: true });
      if (i % 3 === 0) V.emit({ x: E.px, y: E.py, z: E.pz, n: 2, frame: F.SPARK, color: 0xfff6dc, color2: c2, size: 0.14 * heavy, life: 0.3, speed: 11 * heavy, ...(vertical ? { up: 7 } : { dir: E.tan, cone: 0.35, up: 0.8 }), drag: 5, stretch: 4 });
    });
  }
}

/** (1.71.3) a swing of light; (1.74.21) a blade trail (bladeTrail) wherever this was used (the Bulwark's bash, ...). */
function sweepFx(r, V, { x, z, dir, range, angle, c1, c2, n = 16, dur = 0.22, flip = null, y = 1.05, heavy = 1 }) {
  const turn = flip == null ? ((r.swingFlip = !r.swingFlip) ? 1 : -1) : flip ? 1 : -1;
  bladeTrail(V, { x, z, y, dir, range, angle, turn, c1, c2, heavy, sweep: 0.08 });
}

/**
 * (1.74.21) The Aegis's Dawnbreaker, three blows, each heavier. Ko Ko: "her q still has the ball trail rather than a
 * slashing trail (bossing form q)", "make the bulwark bossing form leave a trail on the sweet spots", and "leave a
 * ground slashing trail at the sweet spot (fades quickly after a while)". The blade trail; then, through the middle of
 * the sweet spot (the outer band, where it hits hardest and stuns), a gash of light laid along the ground as the blade
 * crosses it, whole for most of a second and then gone quickly (fadePow), with embers lifting off it.
 */
function aegisBladeFx(r, V, ev, x, z, heavy, c1, c2) {
  const turn = (r.swingFlip = !r.swingFlip) ? -1 : 1, dir = ev.dir, range = ev.range, angle = ev.angle, sweep = 0.07 + 0.01 * heavy;
  bladeTrail(V, { x, z, dir, range, angle, turn, sweep, c1, c2, heavy: 0.9 + 0.25 * heavy });
  if (!(ev.sweet > 0)) return;
  const mid = range * (1 + ev.sweet) / 2, N = Math.max(12, Math.min(90, Math.round(mid * angle * 4.5)));
  for (let i = 0; i < N; i++) {
    const k = (i + 0.5) / N, a = dir + turn * (k - 0.5) * angle, px = x + Math.cos(a) * mid, pz = z + Math.sin(a) * mid, tan = a + turn * Math.PI / 2;
    V.later(sweep * k, () => {
      const gy = V.h(px, pz) + 0.08;
      V.emit({ x: px, y: gy, z: pz, n: 1, frame: F.GLOW, color: 0xffffff, color2: 0xffb030, size: 0.6, size1: 0.45, life: 0.95, fadePow: 6, always: true });
      V.emit({ x: px, y: gy, z: pz, n: 1, frame: F.GLOW, color: 0xffc04a, color2: 0xff6a10, size: 1.5, size1: 1.2, alpha: 0.45, life: 0.95, fadePow: 6, always: true });
      if (i % 3 === 0) V.emit({ x: px, y: gy + 0.1, z: pz, n: 1, frame: F.EMBER, color: 0xffd27a, color2: 0xff5a10, size: 0.12, life: 0.9, up: 1.4, speed: 0.3, drag: 0.5 });
    });
  }
}
/** (1.74.17) The Bulwark's Cleave; (1.74.21) a blade trail of light that crosses in 0.08 s (Ko Ko: "the slashing is
 *  super slow now which feels weak ... the slashing speed has to remain fast"), whatever the wind-up before it. */
function heavySweepFx(r, V, ev, x, z) {
  bladeTrail(V, { x, z, dir: ev.dir, range: ev.range, angle: ev.angle, turn: (r.swingFlip = !r.swingFlip) ? -1 : 1, c1: 0xffd98a, c2: 0xffa82a, heavy: 1.15, sweep: 0.08 });
}
/** (1.74.17) The Bulwark's Rising Cut: a cut that rises out of the ground in front of her; (1.74.21) of light, not drawn
 *  (no crescent, no crack painted on the floor): the blade trail stood on its edge, stones and dust thrown up where it
 *  leaves the ground, sparks raining back. */
function risingCutFx(r, V, ev, x, z) {
  const dir = ev.dir, range = ev.range, R = Math.min(4.5, range * 0.55), back = Math.max(0, range * 0.55 - R * 0.8), ax = x + Math.cos(dir) * back, az = z + Math.sin(dir) * back;
  bladeTrail(V, { x: ax, z: az, y: 1.6, dir, range: R, angle: 2.2, vertical: true, c1: 0xfff2c8, c2: 0xffa82a, heavy: 1.2, sweep: 0.08 });
  const fx = ax + Math.cos(dir) * R * 0.75, fz = az + Math.sin(dir) * R * 0.75;
  const gy = V.h(fx, fz);
  V.emit({ x: fx, y: gy + 0.2, z: fz, n: 12, frame: F.SHARD, color: 0x8a7458, color2: 0x4a3a2a, size: 0.22, life: 0.8, speed: 4, dir, cone: 1.4, up: 9, grav: 18, drag: 0.5, spin: 8 });
  V.emit({ x: fx, y: gy + 0.3, z: fz, n: 14, frame: F.SPARK, color: 0xfff2c8, color2: 0xff9a2a, size: 0.26, life: 0.6, speed: 5, dir, cone: 1.2, up: 9, grav: 16, drag: 1, stretch: 2 });
  V.emit({ x: fx, y: gy + 0.3, z: fz, n: 8, frame: F.SMOKE, smoke: true, color: 0x8a7a62, alpha: 0.4, size: 1.1, size1: 2.6, life: 0.9, speed: 2.2, up: 1.2, drag: 2 });
}

function casterAt(r, ev) {
  const v = ev.ally ? r.allyViews.get(ev.hero) : null;
  const g = v ? v.model && v.model.group : r.hero && r.hero.group;
  return g ? { x: g.position.x, y: g.position.y, z: g.position.z, rot: g.rotation.y } : { x: ev.x, y: 0, z: ev.z, rot: 0 };
}

/**
 * (2.72.0) The archers' Q, three different shots. Ko Ko: "I also feel archer's q1-q3 should have more animation variants, with q3 looking the most powerful." One: a needle, there and gone. Two: a pair,
 * loosed to either side and crossing at the mark. Three: the bow drawn hard and one great arrow, rings of force left standing in the air behind it. Gold for an Archer, dragon fire for the
 * Sharpshooter, green for the Grovekeeper, wind for the Windrunner.
 */
const ARROWS = { archer: [0xffffff, 0xffe6a0, 0xe0a030, 1], sharpshooter: [0xfff6d8, 0xffb030, 0xff4a10, 3], windrunner: [0xf4fffa, 0x9af0d8, 0x40b8b0, 14], grovekeeper: [0xf6ffd8, 0x9ae050, 0x2f8a28, 11] };
function flyer(V, path, { width, color, color2, alpha = 1.5, t0 = 0, fly = 0.1, fade = 0.2, n = 12 }) {
  const rb = V.ribbon({ n, width, color, color2, alpha }); let t = -t0, at = 0;
  V.items.push({ update: (dt) => {
    t += dt; if (t < 0) return true;
    const k = Math.min(1, t / fly), m = k > at ? Math.max(1, Math.ceil((k - at) * (n - 1))) : 0; // (every bend of its way, however few frames there are)
    for (let i = 1; i <= m; i++) { const q = path(at + ((k - at) * i) / m); rb.push(q[0], q[1] + V.h(q[0], q[2]), q[2]); }
    at = Math.max(at, k);
    rb.mat.uniforms.uA.value = alpha * (1 - Math.max(0, (t - fly) / fade)); rb.draw(t);
    if (t < fly + fade) return true; rb.dispose(); return false;
  } });
}
function arrowString(V, r, ev, { x, z, swing, shake }) {
  const who = (ev.ally ? null : r.heroPath) || 'archer', [c0, c1, c2, bit] = ARROWS[who] || ARROWS.archer, dx = Math.cos(ev.dir), dz = Math.sin(ev.dir), R = ev.range, step = ev.step;
  const at = (d, side = 0) => [x + dx * d - dz * side, z + dz * d + dx * side], sx = x + dx * 0.9, sz = z + dz * 0.9;
  if (step === 1) {
    swing(0.16, 'shotA');
    flyer(V, (k) => { const [a, b] = at(0.9 + (R - 0.9) * k); return [a, 1.2, b]; }, { width: 0.2, color: c0, color2: c1, alpha: 2, fly: 0.07, fade: 0.12 });
    V.emit({ x: sx, y: 1.25, z: sz, n: 5, frame: F.SPARK, color: c0, color2: c1, size: 0.32, size1: 0.1, life: 0.16, speed: 11, dir: ev.dir, cone: 0.3, drag: 5, stretch: 2.6 });
    V.emit({ x: x + dx * R, y: 1.2, z: z + dz * R, n: 5, frame: bit, color: c1, color2: c2, size: 0.3, life: 0.3, speed: 4, up: 1.5, drag: 3 });
  } else if (step === 2) {
    swing(0.26, 'shotB');
    const w = Math.max(1.3, (ev.width || 1.3) * 0.95);
    for (const s of [-1, 1]) flyer(V, (k) => { const [a, b] = at(0.8 + (R - 0.8) * k, s * w * Math.sin(Math.PI * 2 * Math.min(1, k * 1.02)) * (k < 0.5 ? 1 : 0.8)); return [a, 1.25 + 0.25 * Math.sin(Math.PI * k), b]; }, { width: 0.3, color: c0, color2: s > 0 ? c1 : c2, alpha: 1.9, fly: 0.15, fade: 0.2, n: 18, t0: s > 0 ? 0.03 : 0 });
    for (const s of [-0.5, 0.5]) V.emit({ x: sx, y: 1.3, z: sz, n: 5, frame: F.SPARK, color: c0, color2: c1, size: 0.34, size1: 0.1, life: 0.2, speed: 10, dir: ev.dir + s, cone: 0.25, drag: 5, stretch: 2.4 });
    V.later(0.08, () => { const [a, b] = at(R * 0.5); V.ring({ x: a, z: b, y: 1.25, r0: 0.15, r1: 1.3, color: c1, dur: 0.2, thick: 0.18, flat: false }); V.emit({ x: a, y: 1.25, z: b, n: 1, frame: F.STAR, color: c0, size: 2, size1: 0.3, life: 0.16, spin: 8, always: true }); V.emit({ x: a, y: 1.25, z: b, n: 8, frame: bit, color: c1, color2: c2, size: 0.4, life: 0.35, speed: 5, up: 2, drag: 3 }); });
  } else {
    swing(0.3, 'shotC');
    V.emit({ x: sx, y: 1.3, z: sz, n: 1, frame: F.GLOW, color: c1, size: 3, size1: 4.6, life: 0.2, alpha: 0.9, always: true });
    V.emit({ x: sx, y: 1.3, z: sz, n: 1, frame: F.STAR, color: c0, size: 3.4, size1: 0.4, life: 0.2, spin: 7, always: true });
    V.ring({ x: sx, z: sz, y: 0.12, r0: 0.4, r1: 3.6, color: c1, dur: 0.34, thick: 0.16 });
    V.emit({ x: sx, y: 1.2, z: sz, n: 24, frame: bit, color: c1, color2: c2, size: 0.95, size1: 0.2, life: 0.42, speed: 14, dir: ev.dir, cone: 0.42, drag: 3 });
    V.emit({ x, y: 0.2, z, n: 10, frame: F.SMOKE, smoke: true, color: 0xb8ac98, alpha: 0.45, size: 0.8, size1: 1.8, life: 0.5, speed: 5, dir: ev.dir + Math.PI, cone: 1.1, up: 0.6, drag: 3 });
    const straight = (o) => (k) => { const [a, b] = at(0.6 + (R - 0.6) * k, o); return [a, 1.3, b]; };
    flyer(V, straight(0), { width: Math.min(1.5, (ev.width || 1.9) * 0.62), color: c1, color2: c2, alpha: 2, fly: 0.1, fade: 0.34 });
    flyer(V, straight(0), { width: 0.42, color: c0, color2: c0, alpha: 2.6, fly: 0.08, fade: 0.24 });
    const turn = (s) => (k) => { const p = k * 15 + (s > 0 ? 0 : Math.PI), w = 0.62 * (1 - 0.3 * k), [a, b] = at(0.8 + (R - 0.8) * k, Math.cos(p) * w); return [a, 1.3 + Math.sin(p) * w, b]; };
    for (const s of [-1, 1]) flyer(V, turn(s), { width: 0.16, color: c0, color2: c1, alpha: 1.6, fly: 0.16, fade: 0.34, n: 30 });
    for (let i = 1; i <= 5; i++) { const q = i / 5.4; V.later(q * 0.1, () => { const [a, b] = at(R * q); V.ring({ x: a, z: b, y: 1.3, r0: 0.3, r1: 1.5 + q * 0.9, color: i % 2 ? c1 : c0, dur: 0.32, thick: 0.13, flat: false }); V.emit({ x: a, y: 0.3, z: b, n: 3, frame: bit, color: c1, color2: c2, size: 0.55, life: 0.5, speed: 3.5, up: 2.6, drag: 2 }); }); }
    V.later(0.1, () => { const [a, b] = at(R); V.emit({ x: a, y: 1.2, z: b, n: 16, frame: F.SPARK, color: c0, color2: c2, size: 0.4, life: 0.4, speed: 11, up: 3, drag: 3, stretch: 2.4 }); V.ring({ x: a, z: b, y: 1.2, r0: 0.3, r1: 2.8, color: c1, dur: 0.3, thick: 0.2, flat: false }); });
    shake(0.42);
  }
  return true;
}

export function skillFx(r, ev, world, an, fx) {
  const V = r.vfx;
  if (!V) return false;
  const [c1, c2] = hueOf(r, ev);
  const x = ev.x, z = ev.z;
  const swing = (dur = 0.2, move = null) => {
    an.swing = 0;
    an.swingDur = dur;
    if (move && !ev.echo && !ev.noMove) an.move = move;
  };
  const shake = (s) => { if (!ev.echo) r.shake = Math.max(r.shake, s); };
  if (formQCast(r, ev, fx)) return true; // (2.92.0) formqfx.js
  switch (fx) {
    case 'wellbolt': wellBoltFx(r, ev); return true; // (2.83.0) prismfx.js
    case 'brand': case 'crossfire': case 'comet': brandFx(r, ev); return true; // (2.88.0) emberfx.js
    case 'hip_shot': hipFx(r, ev); return true; // (2.83.0) powderfx.js
    case 'blunderbuss': blunderFx(r, ev); return true;
    case 'coin_shot': coinShotFx(r, ev); return true;
    case 'night_cross': bothBladesFx(r, ev); return true; // (2.82.0) nightfx.js
    case 'lotus': lotusFx(r, ev); return true;
    case 'still_line': oneLineFx(r, ev); return true; // (2.82.0) hangfx.js
    case 'red_cut': case 'red_back': case 'red_sunder': return redBlow(r, ev, fx); // (2.81.0) redfx.js
    // ---------------------------------------------------------------- blades
    case 'cone': {
      swing(0.2, 'cone');
      if (ev.fire) {
        V.arc({ x, z, dir: ev.dir, range: ev.range, angle: ev.angle, color: 0xffb040, color2: 0xff3a08, dur: 0.45, width: 0.9, tail: 0.8 });
        for (let i = 0; i < 14; i++) {
          const a = ev.dir + rnd(ev.angle * 0.45), d = ev.range * (0.2 + Math.random() * 0.8);
          V.emit({ x: x + Math.cos(a) * d, y: 0.8, z: z + Math.sin(a) * d, n: 2, frame: F.FLAME, color: 0xffd060, color2: 0xff2a08, size: 1.1, size1: 0.3, life: 0.6, up: 2, speed: 2, dir: a, grav: -1.5 });
        }
        V.decal({ x: x + Math.cos(ev.dir) * ev.range * 0.5, z: z + Math.sin(ev.dir) * ev.range * 0.5, kind: 'scorch', size: ev.range, color: 0x401008, dur: 3, alpha: 0.6, additive: false });
        shake(0.3);
        return true;
      }
      const berserk = r.heroSpec === 'berserker' && !ev.ally;
      if ((r.heroSpec === 'bulwark' && !ev.ally) || (ev.ally && (r.allyViews.get(ev.hero) || {}).spec === 'bulwark')) {
        // (1.74.17) Ko Ko: "her q slashes' effect are not good enough (currently only dotted spheres, same with her r)".
        // The heavy blows of a heavy kit: Cleave a broad crescent of gold light swept at blade height, Rising Cut a
        // steep one torn up out of the ground. Sparks fly off the edge; no glowing dots.
        if (ev.slot === 'x') risingCutFx(r, V, ev, x, z); else heavySweepFx(r, V, ev, x, z);
        shake(ev.slot === 'x' ? 0.32 : 0.28);
        return true;
      }
      V.arc({ x, z, dir: ev.dir, range: ev.range, angle: ev.angle, color: ev.echo ? 0xffe2a0 : berserk ? 0xff5a4a : c1, color2: ev.echo ? 0xc08020 : berserk ? 0x700810 : c2, dur: 0.3, flip: (r.swingFlip = !r.swingFlip) });
      V.emit({ x: x + Math.cos(ev.dir) * ev.range * 0.6, y: 0.4, z: z + Math.sin(ev.dir) * ev.range * 0.6, n: 5, frame: F.SMOKE, smoke: true, color: 0x8a7a6a, alpha: 0.35, size: 0.8, size1: 1.6, life: 0.6, speed: 2, dir: ev.dir, drag: 3 });
      shake(0.22);
      return true;
    }
    case 'hellcleave1':
    case 'hellcleave2':
    case 'hellcleave3': {
      // (2.15.4) Hellcleave's three blows, each its own swing and wider than the last: a rising cut, a backhand, an
      // overhead blow that splits the ground (Ko Ko: "different animations for each chain")
      const k = fx === 'hellcleave1' ? 0 : fx === 'hellcleave2' ? 1 : 2;
      swing(0.2, ['rendCut', 'riposteCut', 'heavyCut'][k]);
      V.arc({ x, z, dir: ev.dir, range: ev.range, angle: ev.angle, color: 0xff7a2a, color2: 0x8a1000, dur: 0.3 + k * 0.04, width: 0.45 + k * 0.15, flip: k === 1 });
      V.emit({ x: x + Math.cos(ev.dir) * ev.range * 0.7, y: 1, z: z + Math.sin(ev.dir) * ev.range * 0.7, n: 10 + k * 8, frame: F.FLAME, color: 0xffa040, color2: 0x400000, size: 0.6 + k * 0.2, size1: 0.1, life: 0.45, speed: 4 + k * 2, dir: ev.dir, cone: 1, up: 2 });
      if (k === 2) {
        V.impact({ x: x + Math.cos(ev.dir) * ev.range * 0.55, z: z + Math.sin(ev.dir) * ev.range * 0.55, radius: 2.6, color: 0xff5a1a, color2: 0x5a0008, kind: 'crack' });
        V.decal({ x: x + Math.cos(ev.dir) * ev.range * 0.5, z: z + Math.sin(ev.dir) * ev.range * 0.5, kind: 'scorch', size: ev.range * 0.9, color: 0x401008, dur: 2.5, alpha: 0.6, additive: false });
      }
      shake(0.2 + k * 0.12);
      return true;
    }
    case 'bloodletter':
    case 'hellcleave': {
      swing(0.2, fx === 'bloodletter' ? 'heavyCut' : 'cone'); // (1.79) Bloodletter: UAL2's overhead cut driven down
      const hell = fx === 'hellcleave';
      V.arc({ x, z, dir: ev.dir, range: ev.range, angle: ev.angle, color: hell ? 0xff7a2a : 0xff3a3a, color2: hell ? 0x8a1000 : 0x5a0008, dur: 0.34, width: 0.55, flip: (r.swingFlip = !r.swingFlip) });
      V.emit({ x: x + Math.cos(ev.dir) * ev.range * 0.7, y: 1, z: z + Math.sin(ev.dir) * ev.range * 0.7, n: hell ? 16 : 12, frame: hell ? F.FLAME : F.DOT, color: hell ? 0xffa040 : 0xff2a2a, color2: 0x400000, size: hell ? 0.7 : 0.22, life: 0.6, speed: 6, dir: ev.dir, cone: ev.angle * 0.5, up: 2, grav: hell ? -1 : 9 });
      if (ev.spin) V.ring({ x, z, r0: 1, r1: 5.5, color: 0xff2a2a, dur: 0.4 });
      shake(hell ? 0.35 : 0.25);
      return true;
    }
    case 'bash': {
      swing(0.18, 'cone');
      // (1.71.3) a swing of light, and no ring on the floor
      sweepFx(r, V, { x, z, dir: ev.dir, range: ev.range, angle: ev.angle, c1: 0xfff2c8, c2: 0xc08020, n: 12, dur: 0.18 });
      const fx2 = x + Math.cos(ev.dir) * ev.range * 0.6, fz = z + Math.sin(ev.dir) * ev.range * 0.6;
      V.emit({ x: fx2, y: 1, z: fz, n: 18, frame: F.SPARK, color: 0xfff2c8, color2: 0xffb030, size: 0.25, life: 0.4, speed: 9, dir: ev.dir, cone: 1, stretch: 2, up: 2, drag: 3 });
      shake(0.35);
      return true;
    }
    case 'reap':
    case 'zero':
    case 'rime1':
    case 'rime2':
    case 'rime3':
    case 'aegis1':
    case 'aegis2':
    case 'aegis3':
    case 'wingbeat':
    case 'arc': {
      const look = {
        reap: [0xd080ff, 0x5a0020, 0.6, 0.38], zero: [0xeaffff, 0x3a8aff, 0.85, 0.6], rime1: [0xeaffff, 0x5ab8ff, 0.4, 0.26], rime2: [0xeaffff, 0x5ab8ff, 0.4, 0.26],
        rime3: [0xffffff, 0x7ad0ff, 0.9, 0.3], wingbeat: [0xffd060, 0xff3a08, 0.9, 0.42], arc: [c1, c2, 0.5, 0.3],
        aegis1: [0xfff4c8, 0xffb83a, 0.55, 0.26], aegis2: [0xffffff, 0xffd36a, 0.7, 0.24], aegis3: [0xffffff, 0xffc23a, 1.1, 0.34], // (1.16) Dawnbreaker
      }[fx];
      swing(0.2, fx === 'wingbeat' ? 'orb' : fx === 'reap' ? 'reap1' : 'cone'); // (1.24) the Reaper's first cut, clockwise
      if (fx === 'aegis1' || fx === 'aegis2' || fx === 'aegis3') {
        // (1.74.21) Ko Ko: "her q still has the ball trail rather than a slashing trail (bossing form q)" and "make the
        // bulwark bossing form leave a trail on the sweet spots". A blade trail, heavier with each blow, and the sweet
        // spot (the outer band of the swing, where it hits hardest and stuns) left burning on the ground a moment.
        aegisBladeFx(r, V, ev, x, z, fx === 'aegis3' ? 1.5 : fx === 'aegis2' ? 1.2 : 1, look[0], look[1]);
      } else V.arc({ x, z, dir: ev.dir, range: ev.range, angle: ev.angle, color: look[0], color2: look[1], dur: look[3], width: look[2], flip: fx === 'rime2' ? true : fx === 'rime1' || fx === 'reap' ? false : (r.swingFlip = !r.swingFlip), tilt: fx === 'rime2' ? 0.4 : 0 });
      if (fx === 'reap') {
        V.arc({ x, z, y: 1.05, dir: ev.dir, range: ev.range * 0.82, angle: ev.angle * 0.9, color: 0xff3a6a, color2: 0x200010, dur: 0.42, width: 0.25, flip: false });
        V.emit({ x, y: 1, z, n: 22, frame: F.WISP, color: 0xb070ff, size: 0.6, life: 0.6, speed: 8, up: 1, stretch: 1.2, drag: 2 });
        shake(0.35);
      } else if (fx === 'zero') {
        V.iceSpikes({ x, z, to: { x: x + Math.cos(ev.dir) * ev.range, z: z + Math.sin(ev.dir) * ev.range }, n: 16, dur: 1.6 });
        V.emit({ x, y: 1, z, n: 40, frame: F.SNOW, color: 0xffffff, size: 0.3, life: 1.2, speed: 14, dir: ev.dir, cone: ev.angle * 0.5, up: 1, drag: 2 });
        shake(0.5);
      } else if (fx === 'aegis1') {
        // a rising sweep: light thrown up off the edge
        V.emit({ x, y: 0.8, z, n: 16, frame: F.SPARK, color: 0xfff4c8, color2: 0xffb83a, size: 0.3, life: 0.5, speed: 9, dir: ev.dir, cone: ev.angle * 0.5, up: 5, grav: 8, stretch: 1.6 });
      } else if (fx === 'aegis2') {
        // a shield-edge cut: a second, crossing arc and a flash of gold
        V.emit({ x, y: 1.2, z, n: 1, frame: F.GLOW, color: 0xffd36a, size: 3, size1: 4.5, life: 0.18, always: true });
        shake(0.2);
      } else if (fx === 'aegis3') {
        // the great overhead blow: it lands far ahead in a column of light
        const lx = x + Math.cos(ev.dir) * ev.range * 0.7, lz = z + Math.sin(ev.dir) * ev.range * 0.7;
        V.impact({ x: lx, z: lz, radius: 3.4, color: 0xffe08a, color2: 0xffb83a, kind: 'crack', dust: true }); // (1.71.3) cracked ground, not the ringed sun
        V.emit({ x: lx, y: 0.3, z: lz, n: 24, frame: F.GLOW, color: 0xfff4c8, color2: 0xffb030, size: 0.45, size1: 0.1, life: 0.8, speed: 1, spread: 1.2, up: 10, drag: 0.5 });
        V.emit({ x: lx, y: 2, z: lz, n: 1, frame: F.GLOW, color: 0xfff4c8, size: 4, size1: 6, life: 0.25, always: true });
        shake(0.55);
      } else if (fx === 'rime2') {
        // (1.16.6) a rising cross-cut: a second crescent across the first, and snow thrown up
        V.arc({ x, z, y: 1.4, dir: ev.dir, range: ev.range * 0.92, angle: ev.angle * 0.85, color: 0xffffff, color2: 0x7ad0ff, dur: 0.24, width: 0.5, flip: true, tilt: -0.6 });
        V.emit({ x, y: 0.6, z, n: 26, frame: F.SNOW, color: 0xffffff, size: 0.28, life: 0.9, speed: 9, dir: ev.dir, cone: ev.angle * 0.5, up: 6, grav: 7, drag: 2 });
      } else if (fx === 'rime3') {
        // (1.16.6) the lunge: a road of ice spikes driven far ahead
        V.iceSpikes({ x: x + Math.cos(ev.dir) * 1.5, z: z + Math.sin(ev.dir) * 1.5, to: { x: x + Math.cos(ev.dir) * ev.range, z: z + Math.sin(ev.dir) * ev.range }, n: 22, dur: 1.4 });
        shake(0.35);
        V.emit({ x, y: 1, z, n: 18, frame: F.PETAL, color: 0xe8f6ff, color2: 0x9ad8ff, size: 0.25, life: 0.9, speed: 12, dir: ev.dir, cone: 0.3, up: 0.5, drag: 3, spin: 6 });
      } else if (fx === 'rime1' || fx === 'rime2') {
        V.emit({ x: x + Math.cos(ev.dir) * 2, y: 1, z: z + Math.sin(ev.dir) * 2, n: 10, frame: F.PETAL, color: 0xf0fbff, size: 0.2, life: 0.8, speed: 5, up: 1, drag: 2, spin: 6 });
      } else if (fx === 'wingbeat') {
        for (let i = 0; i < 16; i++) {
          const a = ev.dir + rnd(ev.angle * 0.5);
          V.emit({ x, y: 1.2, z, n: 1, frame: F.FLAME, color: 0xffd060, color2: 0xff2a08, size: 1.1, size1: 0.4, life: 0.5, speed: 16, dir: a, cone: 0.05, drag: 3, up: 0.5 });
        }
        V.emit({ x, y: 1.4, z, n: 8, frame: F.FEATHER, color: 0xffb040, size: 0.4, life: 0.8, speed: 9, dir: ev.dir, cone: ev.angle * 0.5, drag: 2, spin: 5 });
        shake(0.3);
      }
      return true;
    }
    case 'nova': {
      if (ev.slot === 'w' && ((r.heroSpec === 'bulwark' && !ev.ally) || (ev.ally && (r.allyViews.get(ev.hero) || {}).spec === 'bulwark'))) { stompFx(r, ev); return true; } // (2.80.0) her shield's rim into the ground
      an.spin = 1;
      if (ev.pull) {
        V.ring({ x, z, r0: ev.radius * 1.1, r1: 0.5, color: 0xb99cff, dur: 0.38 });
        V.emit({ x, y: 0.6, z, n: 24, frame: F.WISP, color: 0xd2c2ff, size: 0.5, life: 0.45, swirl: 0, pull: 8, cx: x, cz: z, speed: 0, spread: ev.radius * 0.8, stretch: 1 });
        shake(0.28);
        return true;
      }
      const isRogue = (ev.ally ? (r.allyViews.get(ev.hero) || {}).cls : r.heroCls) === 'rogue';
      V.arc({ x, z, dir: Math.random() * 6, range: ev.radius, angle: Math.PI * 2, color: c1, color2: c2, dur: 0.32, width: 0.35, tail: 0.9 });
      V.ring({ x, z, r0: 0.6, r1: ev.radius * 1.1, color: c1, dur: 0.42 });
      if (isRogue) for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; V.emit({ x, y: 1, z, n: 1, frame: F.BLADE, color: c1, size: 0.45, life: ev.radius / 18, speed: 18, dir: a, cone: 0, stretch: 0.5, spin: 0, always: true }); }
      V.emit({ x, y: 0.4, z, n: 12, frame: F.SMOKE, smoke: true, color: 0x9a9080, alpha: 0.35, size: 0.9, size1: 1.8, life: 0.6, speed: ev.radius * 2, drag: 3 });
      shake(0.26);
      return true;
    }
    case 'spin': {
      an.spin = 1;
      V.ring({ x, z, r0: 0.5, r1: ev.radius, color: r.heroSpec === 'berserker' ? 0xff4a3a : c1, dur: 0.35 });
      return false; // (the spin itself is drawn beat by beat: spinTick)
    }
    case 'strike': {
      swing(0.14);
      const col = ev.execute ? 0xff4a5c : ev.exposed ? 0xffe27a : 0xdff4ff;
      for (const s of [-1, 1]) V.arc({ x: x - 1.1, z: z + s * 0.8, y: 1.1, dir: -s * 0.7, range: 2.2, angle: 1.1, color: col, color2: 0x6a3adf, dur: 0.24, width: 0.3, tilt: 1.2 });
      V.emit({ x, y: 1.2, z, n: ev.exposed ? 22 : 12, frame: F.SPARK, color: col, size: 0.25, life: 0.35, speed: 9, up: 3, stretch: 2, drag: 3 });
      if (ev.execute) V.emit({ x, y: 1, z, n: 14, frame: F.DOT, color: 0xff2a3a, size: 0.2, life: 0.6, speed: 6, up: 3, grav: 10 });
      if (ev.exposed) shake(0.3);
      return true;
    }
    // ---------------------------------------------------------------- movement
    case 'dash':
    case 'flamestep':
    case 'wyrmstep':
    case 'rimestep':
    case 'castShadow': {
      const ex = ev.ex == null ? x : ev.ex, ez = ev.ez == null ? z : ev.ez;
      if (ev.hell) { hellrushFx(r, ev, ex, ez); swing(0.2, 'dash'); return true; } // (2.81.0)
      const L = Math.hypot(ex - x, ez - z) || 1;
      const dir = Math.atan2(ez - z, ex - x);
      const col = { flamestep: 0xffa040, wyrmstep: 0xffc23a, rimestep: 0xd8f6ff, castShadow: 0x8a6aff }[fx] || c1;
      if (fx === 'castShadow') {
        // the shadow flung forward: ink along the way, a pool where it lands
        V.every(0.18, 0.02, (i) => { const k = i / 9; V.emit({ x: x + (ex - x) * k, y: 0.9, z: z + (ez - z) * k, n: 3, frame: F.SMOKE, smoke: true, color: 0x120818, alpha: 0.6, size: 0.7, size1: 0.2, life: 0.4, speed: 0.5 }); });
        V.inkPool({ x: ex, z: ez, dur: 0.8, radius: 1.1 });
        return true;
      }
      for (let i = 0; i < L * 4; i++) {
        const k = i / (L * 4);
        V.emit({ x: x + (ex - x) * k + rnd(0.3), y: 0.4 + Math.random() * 1.2, z: z + (ez - z) * k + rnd(0.3), n: 1, frame: fx === 'rimestep' ? F.SNOW : fx === 'wyrmstep' ? F.STAR : fx === 'flamestep' ? F.FLAME : F.SPARK, color: col, color2: c2, size: fx === 'flamestep' ? 0.6 : 0.25, life: 0.35, speed: 0.5, vx: Math.cos(dir) * 6, vz: Math.sin(dir) * 6, stretch: fx === 'flamestep' ? 0 : 3, drag: 6, always: true });
      }
      V.emit({ x, y: 0.3, z, n: 8, frame: F.SMOKE, smoke: true, color: 0x8a8070, alpha: 0.4, size: 0.7, size1: 1.4, life: 0.5, speed: 2, drag: 3 });
      V.emit({ x: ex, y: 1, z: ez, n: 14, frame: F.SPARK, color: col, size: 0.25, life: 0.3, speed: 7, up: 2, stretch: 2, drag: 4 });
      if (fx === 'wyrmstep') V.ring({ x: ex, z: ez, r0: 0.4, r1: 2.6, color: 0xffc23a, dur: 0.35 });
      if (fx !== 'dash') r.afterimage && r.afterimage(x, z, dir);
      return fx !== 'dash' || true;
    }
    case 'leap':
      V.emit({ x, y: 0.3, z, n: 14, frame: F.SMOKE, smoke: true, color: 0x8a8070, alpha: 0.45, size: 0.8, size1: 1.8, life: 0.7, speed: 3, up: 1, drag: 3 });
      V.decal({ x: ev.ex, z: ev.ez, kind: 'rune', size: 4, color: c1, dur: 0.6, spin: 3, alpha: 0.6 });
      return true;
    // ---------------------------------------------------------------- arrows and spells
    // (1.70) each subclass's first class skill, in a look of its own (sim/classskills.js)
    case 'z_rend': case 'z_bash': case 'z_draw': case 'z_pierce': case 'z_gale': case 'z_thorn': case 'z_needle': case 'z_fangs': case 'z_pistol': case 'z_ember': case 'z_ley': case 'z_sun': case 'z_stitch': {
      swing(0.2, fx === 'z_pistol' ? 'shot' : fx === 'z_pierce' || fx === 'z_gale' ? 'bolt' : fx === 'z_rend' ? 'rendCut' : fx === 'z_bash' ? 'shieldBash' : 'line'); // (1.79) Rend and Shield Bash: moves of their own
      const dx = Math.cos(ev.dir), dz = Math.sin(ev.dir), ex = x + dx * ev.range, ez = z + dz * ev.range, w = ev.width || 1, px = -dz, pz = dx;
      const cut = (o, a = 0, len = 1, off = 0, opt = {}) => { const c = Math.cos(ev.dir + a), s2 = Math.sin(ev.dir + a); V.slash({ x0: x + px * off, z0: z + pz * off, x1: x + px * off + c * ev.range * len, z1: z + pz * off + s2 * ev.range * len, y: 1.1, width: o.w, color: o.c, color2: o.c2, dur: o.dur || 0.32, draw: o.draw || 0.14, ...opt }); };
      const bits = (frame, color, n = 10, at = 1) => V.emit({ x: x + dx * ev.range * at, y: 1.1, z: z + dz * ev.range * at, n, frame, color, size: 0.26, life: 0.45, speed: 6, up: 2, drag: 3 });
      try {
        if (fx === 'z_rend') { for (const a of [-0.2, 0, 0.2]) cut({ w: 0.9, c: 0xffd0c0, c2: 0xc01a10 }, a, 1, a * 3); bits(F.EMBER, 0xff4a2a, 14, 0.8); }
        // (1.71.2) no drawn streak: the shield's blow is a burst of gold sparks and dust thrown forward, a cracked painted ground
        else if (fx === 'z_bash') { V.emit({ x: x + dx * 0.8, y: 1, z: z + dz * 0.8, n: 22, frame: F.SPARK, color: 0xfff6d0, color2: 0xffb42a, size: 0.3, life: 0.45, speed: 14, dir: ev.dir, cone: 0.45, up: 2, drag: 3, stretch: 1.5 }); V.emit({ x: x + dx, y: 0.5, z: z + dz, n: 10, frame: F.SMOKE, smoke: true, color: 0xa89878, alpha: 0.45, size: 1, size1: 2.4, life: 0.8, speed: 9, dir: ev.dir, cone: 0.5, up: 0.4, drag: 3 }); V.impact({ x: x + dx * ev.range * 0.75, z: z + dz * ev.range * 0.75, radius: w * 0.6, color: 0xffe9a8, color2: 0xffb42a, kind: 'crack', dust: true }); r.shake = Math.max(r.shake || 0, 0.25); }
        else if (fx === 'z_draw') { cut({ w: 0.45, c: 0xffffff, c2: 0x9fc0ff, dur: 0.22, draw: 0.05 }); V.later(0.09, () => cut({ w: 0.9, c: 0xdfe8ff, c2: 0x6a8aff, dur: 0.4, draw: 0.02 })); bits(F.BLADE, 0xdfe8ff, 6); }
        else if (fx === 'z_pierce') { V.dragon({ x, z, tx: ex, tz: ez, y: 1.3, color: 0xffd24a, color2: 0xff8a1e, speed: 90, scale: 0.3, len: 8 }); cut({ w: 0.3, c: 0xfff2c0, c2: 0xffb42a, dur: 0.25, draw: 0.08 }); bits(F.SPARK, 0xffe9a8, 10); }
        else if (fx === 'z_gale') { for (const o of [-0.35, 0.35]) cut({ w: 0.6, c: 0xeafff4, c2: 0x5ad0b0, dur: 0.4, draw: 0.08 }, 0, 1, o * w); for (const at of [0.35, 0.7, 1]) bits(F.FEATHER, 0xdfffee, 5, at); }
        else if (fx === 'z_thorn') { cut({ w: 0.8, c: 0xd8ffb0, c2: 0x3a8a2a, dur: 0.4, draw: 0.08 }, 0.06); cut({ w: 0.4, c: 0x9ad04a, c2: 0x2a5a1a, dur: 0.45, draw: 0.11 }, -0.06); for (const at of [0.4, 0.75, 1]) bits(F.LEAF, 0x7ac04a, 5, at); }
        else if (fx === 'z_needle') { cut({ w: 0.22, c: 0xe8d8ff, c2: 0x5a2a8a, dur: 0.2, draw: 0.04 }); V.inkPool({ x: ex, z: ez, dur: 0.7, radius: 0.9 }); bits(F.WISP, 0x9a6ad0, 6); }
        else if (fx === 'z_sun') { sunThrust(r, x, z, ex, ez, ev.width); for (const at of [0.4, 0.75, 1]) bits(F.FEATHER, 0xffe6a0, 3, at); bits(F.SPARK, 0xffd060, 10); }
        else if (fx === 'z_stitch') { for (const o of [-0.42, -0.14, 0.14, 0.42]) cut({ w: 0.2, c: 0xffffff, c2: 0xff3a62, dur: 0.34, draw: 0.05 + Math.abs(o) * 0.1 }, 0, 1 - Math.abs(o) * 0.12, o * w); bits(F.WISP, 0xff8aa4, 10); }
        else if (fx === 'z_fangs') { cut({ w: 0.55, c: 0xf0d8ff, c2: 0x8a3ad0 }, -0.16, 1.02, w * 0.5); cut({ w: 0.55, c: 0xf0d8ff, c2: 0x8a3ad0 }, 0.16, 1.02, -w * 0.5); bits(F.BLADE, 0xd8b0ff, 8, 0.55); }
        else if (fx === 'z_pistol') { V.emit({ x: x + dx * 0.9, y: 1.25, z: z + dz * 0.9, n: 8, frame: F.FLAME, color: 0xffd08a, size: 0.4, life: 0.18, speed: 5, drag: 6 }); V.emit({ x: x + dx * 1.1, y: 1.3, z: z + dz * 1.1, n: 6, frame: F.SMOKE, smoke: true, color: 0x9a9088, alpha: 0.5, size: 0.5, size1: 1.2, life: 0.7, speed: 1.5, up: 1 }); cut({ w: 0.18, c: 0xfff2c0, c2: 0xff8a2a, dur: 0.16, draw: 0.03 }); bits(F.SPARK, 0xffc04a, 10); }
        else if (fx === 'z_ember') { cut({ w: 0.7, c: 0xffe2a0, c2: 0xff4a10, dur: 0.35 }); V.fireLine({ pts: [[x + dx, z + dz], [ex, ez]], life: 0.9, width: 0.7 }); bits(F.EMBER, 0xff7a1a, 12); }
        else { cut({ w: 0.55, c: 0xf0e0ff, c2: 0x7a4ae0, dur: 0.35 }); V.decal({ x: ex, z: ez, kind: 'rune', size: 2.4, color: 0xc8a4ff, dur: 0.7, spin: 2 }); V.decal({ x: x + dx * ev.range * 0.5, z: z + dz * ev.range * 0.5, kind: 'sigil', size: 1.6, color: 0x9a6aff, dur: 0.5, spin: -2 }); bits(F.RUNE, 0xc8a4ff, 6); }
      } catch { /* an effect is never worth a frame */ }
      return true;
    }
    case 'headwind': // (2.37.0) the Windrunner's string: two quick shots of wind, then the headwind itself
      swing(0.2, 'line');
      gust(V, { x: x + Math.cos(ev.dir) * 0.7, z: z + Math.sin(ev.dir) * 0.7, dir: ev.dir, len: ev.range - 0.7, width: ev.width || 2, big: (ev.step || 3) === 3 });
      if ((ev.step || 3) === 3) r.shake = Math.max(r.shake, 0.16);
      return true;
    case 'line':
      if (ev.step) return arrowString(V, r, ev, { x, z, swing, shake });
    // falls through
    case 'frostlance': {
      swing(0.2, fx === 'line' ? 'line' : 'bolt');
      if (ev.big) spearFx(r, ev); // (2.83.0) the Glacier Spear: prismfx.js
      const ice = fx === 'frostlance';
      const ex = x + Math.cos(ev.dir) * ev.range, ez = z + Math.sin(ev.dir) * ev.range;
      // (2.27) no taller than this however wide the skill: at 3.2 m wide it was a sheet of white from the ground to over his head, cut off flat by the ground, for three pictures (the spikes show the width)
      const rb = V.ribbon({ n: 10, width: ice ? Math.min(0.75, (ev.width || 1) * 0.7) : (ev.width || 1) * 0.45, color: ice ? 0xeaffff : 0xfff2c0, color2: ice ? 0x3a8aff : 0xd09020, alpha: 1.5 });
      let t = 0;
      V.items.push({ update: (dt) => {
        t += dt;
        const k = Math.min(1, t / 0.12);
        rb.push(x + (ex - x) * k, 1.1 + V.h(x, z), z + (ez - z) * k);
        rb.mat.uniforms.uA.value = 1.5 * (1 - Math.max(0, (t - 0.12) / 0.25));
        rb.draw(t);
        if (t < 0.37) return true;
        rb.dispose();
        return false;
      } });
      if (ice) V.iceSpikes({ x, z, to: { x: ex, z: ez }, n: Math.round(ev.range / 1.6), dur: 0.9 });
      V.emit({ x: ex, y: 1.1, z: ez, n: 10, frame: ice ? F.SHARD : F.SPARK, color: ice ? 0xeaffff : 0xfff2c0, size: 0.25, life: 0.4, speed: 6, up: 2, drag: 3 });
      return true;
    }
    case 'deadeye': {
      an.swing = 0;
      an.swingDur = 0.32;
      const tx = ev.hit ? ev.tx : x + Math.cos(ev.dir) * ev.range, tz = ev.hit ? ev.tz : z + Math.sin(ev.dir) * ev.range;
      const sx = x + Math.cos(ev.dir) * 0.9, sz = z + Math.sin(ev.dir) * 0.9;
      V.emit({ x: sx, y: 1.2, z: sz, n: 1, frame: F.GLOW, color: 0xfff0c0, size: 2.5, size1: 4, life: 0.2, always: true });
      V.ring({ x: sx, z: sz, r0: 0.3, r1: 2.6, color: 0xffd27a, dur: 0.3, flat: false });
      V.dragon({ x: sx, z: sz, tx, tz, speed: 190, scale: ev.echo ? 0.9 : 1.7, len: 46, sway: 0.25, wings: !ev.echo, streak: true }); // (1.16.18) far faster and bigger
      V.emit({ x: sx, y: 1.3, z: sz, n: 30, frame: F.FLAME, color: 0xffe08a, color2: 0xff4a10, size: 1.2, size1: 0.2, life: 0.45, speed: 14, dir: ev.dir, cone: 0.4, drag: 3 });
      shake(0.6);
      return true;
    }
    case 'wyrmshot': {
      // (1.16.18) Dragonsight's great shot: a dragon that crosses the whole line in a blink, a seam of fire left along
      // it, rings of force thrown off as it goes; drawn in full it is bigger, Perfect it burns white-gold
      const k = ev.k || 0, big = !!ev.full, pf = !!ev.perfect;
      if (an && !ev.echo) an.move = 'loose'; // (1.16.19) the arrow goes: the draw let go
      const sx = x + Math.cos(ev.dir) * 0.9, sz = z + Math.sin(ev.dir) * 0.9;
      const stg = ev.stage || 0;
      const sc = (1.1 + Math.min(5, stg) * 0.38 + (pf ? 0.3 : 0)) * (ev.echo ? 0.6 : 1); // (1.16.19) bigger with every stage drawn
      const col = pf ? 0xfff4d0 : 0xffc040, col2 = pf ? 0xffb020 : 0xff3a08;
      V.dragon({ x: sx, z: sz, tx: ev.ex, tz: ev.ez, y: 1.7, speed: 210, scale: sc, len: big ? 56 : 34, sway: 0.2, color: col, color2: col2, wings: true, streak: true });
      const seam = V.ribbon({ n: 8, width: (ev.width || 2.6) * 0.45, color: col, color2: col2, alpha: big ? 1.8 : 1.1 });
      for (let i = 0; i <= 6; i++) { const q = i / 6, px = sx + (ev.ex - sx) * q, pz = sz + (ev.ez - sz) * q; seam.push(px, 1.4 + V.h(px, pz), pz); }
      let st = 0;
      V.items.push({ update: (dt) => { st += dt; seam.mat.uniforms.uA.value = (big ? 1.8 : 1.1) * Math.max(0, 1 - st / 0.6); seam.draw(st); if (st < 0.6) return true; seam.dispose(); return false; } });
      V.emit({ x: sx, y: 1.5, z: sz, n: 1, frame: F.GLOW, color: col, size: big ? 4.5 : 2.8, size1: big ? 7 : 4, life: 0.25, always: true });
      V.emit({ x: sx, y: 1.5, z: sz, n: big ? 46 : 20, frame: F.FLAME, color: 0xffe08a, color2: col2, size: big ? 1.8 : 1.1, size1: 0.2, life: 0.5, speed: 16, dir: ev.dir, cone: 0.5, drag: 3 });
      V.ring({ x: sx, z: sz, r0: 0.6, r1: big ? 7 : 3.5, color: col, dur: 0.45, thick: 0.2 });
      if (big) for (let i = 1; i <= 4; i++) { const q = i / 5; V.later(q * 0.2, () => V.ring({ x: sx + (ev.ex - sx) * q, z: sz + (ev.ez - sz) * q, r0: 0.5, r1: 3.2, color: col, dur: 0.35, thick: 0.12, flat: false })); }
      for (const [hx, hz] of ev.hits || []) V.later(0.05, () => V.emit({ x: hx, y: 1.3, z: hz, n: big ? 24 : 10, frame: F.SPARK, color: 0xfff4c8, color2: col, size: 0.35, life: 0.45, speed: 12, up: 3, stretch: 3, drag: 3 }));
      shake(Math.min(1, 0.2 + stg * 0.15 + (pf ? 0.15 : 0)));
      return true;
    }
    case 'aim':
      V.emit({ x: x + Math.cos(ev.dir) * 0.8, y: 1.3, z: z + Math.sin(ev.dir) * 0.8, n: 20, frame: F.STAR, color: 0xffe9a0, size: 0.2, life: (ev.channel || 0.5) * 0.9, speed: 0, swirl: 0, pull: 6, cx: x, cz: z, spread: 1.5 });
      return false;
    case 'focus':
      V.decal({ x, z, kind: 'rune', size: 3.4, color: 0xffe2a0, dur: 1, spin: -2, alpha: 0.7 });
      V.emit({ x, y: 1.4, z, n: 18, frame: F.STAR, color: 0xffe9b0, size: 0.2, life: 0.6, spread: 2.2, pull: 9, cx: x, cz: z });
      return true;
    // ---------------------------------------------------------------- (1.31) the new subclasses
    case 'iaidash': {
      // (1.31.1) the Samurai's dash-cut: a low lunge through the target, a streak of light left along the path, then the
      // cut lands as he goes by: a crescent through the target (a second crossing it, after Crescent Moon; five from
      // five angles as the Sword Saint), each with its own quick slash, and the steel's glint
      swing(0.14, 'iai');
      const sx = x, sz = z, ex = ev.ex ?? x, ez = ev.ez ?? z, tx = ev.tx ?? ex, tz = ev.tz ?? ez;
      const ang = Math.atan2(ez - sz, ex - sx), len = Math.max(0.5, Math.hypot(ex - sx, ez - sz));
      const saint = !!ev.saint, c1 = saint ? 0xeaf2ff : 0xffffff, c2 = saint ? 0x8ab0ff : 0x6a8aff;
      // the streak he leaves: a white-hot core and a wide blue glow, sparks shed all along it
      V.slash({ x0: sx, z0: sz, x1: ex, z1: ez, y: 1.0, width: 1.7, color: c1, color2: c2, dur: 0.5, draw: (ev.dur || 0.14) / 0.5 });
      for (let k = 0; k <= 8; k++) {
        const u = k / 8;
        V.later(u * (ev.dur || 0.14), () => V.emit({ x: sx + Math.cos(ang) * len * u, y: 1.1, z: sz + Math.sin(ang) * len * u, n: 4, frame: F.STAR, color: 0xffffff, color2: c2, size: 0.4, life: 0.5, speed: 2, up: 0.8, drag: 3 }));
      }
      const n = ev.cuts || 1, gap = ev.gap || 0.08, d0 = ev.dur || 0.14;
      for (let i = 0; i < n; i++) {
        V.later(d0 * 0.8 + i * gap, () => {
          // each cut a crescent swept through the target, from its own angle and lean
          const dir = ang + Math.PI / 2 + (n === 1 ? 0.35 : n === 2 ? (i ? -0.8 : 0.8) : (i * Math.PI) / n + 0.25);
          const R = saint ? 3.6 : 3.2, tilt = (i % 2 ? 1 : -1) * (0.45 + 0.18 * i);
          const ox = tx - Math.cos(dir) * R * 0.85, oz = tz - Math.sin(dir) * R * 0.85;
          // a wide blue glow, then the bright edge over it, swept through the target and left hanging a moment as it
          // fades; a sharp stroke across the target along the blade's path
          V.arc({ x: ox, z: oz, y: 1.08, dir, range: R, angle: 2.4, color: c2, color2: 0x2a3aaa, dur: 0.45, width: 0.95, tilt, flip: i % 2 === 1, tail: 1.2, hold: true, glowParts: false });
          V.arc({ x: ox, z: oz, y: 1.1, dir, range: R, angle: 2.4, color: c1, color2: c2, dur: 0.4, width: saint ? 0.42 : 0.36, tilt, flip: i % 2 === 1, tail: 1.2, hold: true });
          const ca = Math.cos(dir + Math.PI / 2), sa = Math.sin(dir + Math.PI / 2), L = saint ? 3.4 : 2.9;
          V.slash({ x0: tx - ca * L, z0: tz - sa * L, x1: tx + ca * L, z1: tz + sa * L, y: 1.12, width: 0.8, color: 0xffffff, color2: c2, dur: 0.32, draw: 0.25 });
          V.ring({ x: tx, z: tz, y: 1.1, r0: 0.3, r1: 1.8, color: c1, dur: 0.22, thick: 0.1 });
          V.emit({ x: tx, y: 1.1, z: tz, n: saint ? 14 : 12, frame: F.STAR, color: 0xffffff, color2: c2, size: 0.45, life: 0.45, speed: 8, up: 2, drag: 3 });
          if (i > 0 && !ev.echo) { an.move = i % 2 ? 'iaiB' : 'iaiA'; an.swing = 0; an.swingDur = 0.1; }
          if (i === n - 1) r.shake = Math.max(r.shake, saint ? 0.28 : ev.hit ? 0.14 : 0.06);
        });
      }
      return true;
    }
    case 'leyfracture': {
      // (1.31.3) the Ley Ascendant's W: a thrust of the staff, and the ground by the cursor splits along its lines
      swing(0.3, 'bolt');
      const R = ev.radius || 5;
      V.impact({ x, z, radius: R, color: 0xc8a8ff, color2: 0x6a3aff, kind: 'crack', dust: false });
      V.ring({ x, z, y: 0.15, r0: 0.4, r1: R, color: 0xb090ff, dur: 0.45, thick: 0.12 });
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * Math.PI * 2 + Math.random() * 0.4, d = R * (0.3 + Math.random() * 0.6);
        V.later(i * 0.025, () => V.slash({ x0: x, z0: z, x1: x + Math.cos(a) * d, z1: z + Math.sin(a) * d, y: 0.12, width: 0.7, color: 0xffffff, color2: 0x8a5aff, dur: 0.5, draw: 0.2 }));
      }
      V.emit({ x, y: 0.4, z, n: 22, frame: F.STAR, color: 0xe8dcff, color2: 0x8a5aff, size: 0.45, life: 0.7, speed: 5, up: 7, drag: 2, grav: 6 });
      shake(0.2);
      return true;
    }
    case 'roots': {
      // (1.31.3) the Grovekeeper's form's R: roots burst up by the cursor
      swing(0.3, 'zone');
      const R = ev.radius || 6;
      V.impact({ x, z, radius: R, color: 0xa8ff88, color2: 0x3a8a2a, kind: 'crack', dust: true });
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * Math.PI * 2 + Math.random() * 0.5, d = R * (0.25 + Math.random() * 0.65);
        const parts = rootParts(i % 5);
        if (parts) { V.later(0.05 + Math.random() * 0.2, () => V.riseFrom({ parts, x: x + Math.cos(a) * d, z: z + Math.sin(a) * d, h: 4.2, sink: 2.0 + Math.random() * 0.6, dir: a, tilt: 0.35, dur: 1.2, up: 0.14 })); continue; }
        V.later(0.05 + Math.random() * 0.2, () => r.flash(r.geo('rootSpike', () => new THREE.ConeGeometry(0.28, 2.2, 5).translate(0, 1.1, 0)), { x: x + Math.cos(a) * d, z: z + Math.sin(a) * d, y: 0, dir: a, color: 0x6a4a2a, dur: 0.7, opacity: 0.95, additive: false }));
      }
      V.emit({ x, y: 0.6, z, n: 20, frame: F.STAR, color: 0xc8ffa8, color2: 0x4aa83a, size: 0.4, life: 0.8, speed: 4, up: 5, drag: 2, grav: 4 });
      shake(0.25);
      return true;
    }
    case 'allcannons': {
      // (1.31.3) the Ghost Captain's R: every gun at once, shells falling across the area
      swing(0.25, 'order');
      const R = ev.radius || 9;
      for (const [px, pz] of (ev.pts || []).slice(0, 10)) V.impact({ x: px, z: pz, radius: 1.8, color: 0xffd08a, color2: 0x5affd8, kind: 'scorch', dust: true }); // (2.77.3) a shell on whoever it hurts, as it hurts them; the rest fall after
      for (let i = 0; i < (ev.pts && ev.pts.length ? 7 : 12); i++) {
        const a = Math.random() * Math.PI * 2, d = R * Math.sqrt(Math.random());
        const px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d;
        V.later(i * 0.04, () => { V.impact({ x: px, z: pz, radius: 2, color: 0xffd08a, color2: 0x5affd8, kind: 'scorch', dust: true }); });
      }
      shake(0.4);
      return true;
    }
    case 'iaimoon': {
      // (1.31.1) Crescent Moon: a full ring of steel round him, and the crescent it throws (drawn as it flies)
      swing(0.24, 'moonSpin');
      V.arc({ x, z, y: 1.0, dir: ev.dir || 0, range: ev.radius || 4, angle: Math.PI * 2, color: 0x7a9aff, color2: 0x2a3aaa, dur: 0.42, width: 0.8, tail: 1.2, hold: true, glowParts: false });
      V.arc({ x, z, y: 1.02, dir: ev.dir || 0, range: ev.radius || 4, angle: Math.PI * 2, color: 0xffffff, color2: 0x7a9aff, dur: 0.38, width: 0.3, tail: 1.2, hold: true });
      V.later(0.08, () => V.arc({ x, z, y: 1.15, dir: (ev.dir || 0) + 1, range: (ev.radius || 4) * 0.85, angle: Math.PI * 2, color: 0xdfe8ff, color2: 0x4a6aff, dur: 0.26, width: 0.3, tail: 0.9, flip: true }));
      V.emit({ x, y: 1, z, n: 14, frame: F.STAR, color: 0xffffff, color2: 0x8aa8ff, size: 0.3, life: 0.4, speed: 7, up: 1, drag: 3 });
      shake(0.12);
      return true;
    }
    case 'iai': {
      // the Samurai's cut: a thin bright line through the target, the steel's glint along it, each cut a beat apart
      swing(0.12, 'cone');
      for (const c of ev.cuts || []) {
        const L = c.len || 7, ca = Math.cos(c.a), sa = Math.sin(c.a);
        const x0 = c.x - ca * L / 2, z0 = c.z - sa * L / 2;
        V.later(c.at || 0, () => {
          V.slash({ x0, z0, x1: x0 + ca * L, z1: z0 + sa * L, y: 1.02, width: 0.9, color: 0xffffff, color2: ev.saint ? 0x8ab0ff : 0x6a8aff, dur: 0.32, draw: 0.25 });
          V.emit({ x: c.x, y: 1, z: c.z, n: 6, frame: F.STAR, color: 0xffffff, color2: 0x9ab8ff, size: 0.3, life: 0.35, speed: 5, up: 1, drag: 3 });
        });
      }
      shake(ev.saint ? 0.25 : 0.12);
      return true;
    }
    case 'bladerise': {
      swing(0.2, 'bladeStab');
      V.ring({ x, z, r0: 0.3, r1: 3, color: 0xd8e8ff, dur: 0.35, thick: 0.15 });
      for (const [px, pz, n] of ev.pts || []) {
        for (let k = 0; k < n; k++) V.later((ev.delay || 0.25) + k * 0.14, () => {
          // a sword out of the ground, point first, and the earth cracking round it. (1.74.5) A real sword (the fine
          // sword's model, its hilt kept under the earth) with light along it, where a box of light stood.
          V.riseFrom({ name: 'swordrise', x: px + (k - 1) * 0.35, z: pz, h: 2.9, sink: 0.55, flip: true, dir: k * 2.1, tilt: (k - 1) * 0.18, dur: 0.6, up: 0.08 });
          V.emit({ x: px + (k - 1) * 0.35, y: 1.3, z: pz, n: 1, frame: F.GLOW, color: 0xeaf2ff, size: 2.4, size1: 1.2, life: 0.25, alpha: 0.7 });
          V.emit({ x: px + (k - 1) * 0.35, y: 1.6, z: pz, n: 6, frame: F.SPARK, color: 0xffffff, color2: 0x9ab8ff, size: 0.25, life: 0.35, speed: 2, up: 5, grav: 8, stretch: 1.4 });
          V.impact({ x: px, z: pz, radius: 1.6, color: 0xeaf2ff, color2: 0x7a9aff, kind: 'crack', dust: true });
        });
      }
      shake(0.25);
      return true;
    }
    case 'screenslash': {
      // Heaven Splitter: the field is cut; one great line across the view, a white flash, then every enemy cut
      swing(0.3, 'iaiB');
      V.later(Math.max(0, (ev.delay || 0.35) - 0.1), () => { if (!ev.echo) { an.move = 'iaiA'; an.swing = 0; } });
      V.later(ev.delay || 0.35, () => {
        // one great stroke across the whole view, a fainter echo under it, then every enemy cut in a cross
        const a = -0.35, L = 70, ca = Math.cos(a), sa = Math.sin(a);
        V.slash({ x0: x - ca * L / 2, z0: z - sa * L / 2, x1: x + ca * L / 2, z1: z + sa * L / 2, y: 1.5, width: 4.5, color: 0xffffff, color2: 0x8ab0ff, dur: 0.7, draw: 0.18 });
        V.later(0.06, () => V.slash({ x0: x - ca * L / 2, z0: z - sa * L / 2 + 1.2, x1: x + ca * L / 2, z1: z + sa * L / 2 + 1.2, y: 1.45, width: 1.6, color: 0xdfe8ff, color2: 0x4a6aff, dur: 0.55, draw: 0.2 }));
        for (const [px, pz] of ev.pts || []) {
          const b = Math.random() * Math.PI * 2;
          V.arc({ x: px - Math.cos(b) * 2, z: pz - Math.sin(b) * 2, y: 1.1, dir: b, range: 2.4, angle: 2.2, color: 0xffffff, color2: 0x8ab0ff, dur: 0.4, width: 0.4, tilt: Math.random() - 0.5, tail: 1.2, hold: true });
          const cb = Math.cos(b + 1.2) * 1.6, sb = Math.sin(b + 1.2) * 1.6;
          V.slash({ x0: px - cb, z0: pz - sb, x1: px + cb, z1: pz + sb, y: 1.12, width: 0.6, color: 0xffffff, color2: 0x8ab0ff, dur: 0.3, draw: 0.3 });
          V.emit({ x: px, y: 1.1, z: pz, n: 5, frame: F.STAR, color: 0xffffff, color2: 0x8ab0ff, size: 0.3, life: 0.4, speed: 5, up: 1.5, drag: 3 });
        }
        r.shake = Math.max(r.shake, 0.7);
      });
      return true;
    }
    case 'turret':
      // a Sylvan Spirit answers: leaves and green light where it comes
      V.ring({ x, z, r0: 0.2, r1: 1.6, color: 0x9affb0, dur: 0.5, thick: 0.12 });
      V.emit({ x, y: 0.8, z, n: 16, frame: F.LEAF, color: 0xbfffc8, color2: 0x3a9a4a, size: 0.35, life: 0.9, speed: 3, up: 3, grav: 2, spin: 4 });
      return true;
    case 'overclock':
      for (const [px, pz] of ev.pts || []) {
        V.ring({ x: px, z: pz, r0: 0.3, r1: 1.4, color: 0xc8ffd0, dur: 0.6, thick: 0.1 });
        V.emit({ x: px, y: 1.6, z: pz, n: 8, frame: F.STAR, color: 0xffffff, color2: 0x7ad860, size: 0.3, life: 0.8, speed: 1.5, up: 1.5 });
      }
      return true;
    case 'leycircle':
      V.ring({ x, z, r0: 0.5, r1: ev.radius || 4.5, color: 0xb8a8ff, dur: 0.6, thick: 0.14 });
      V.emit({ x, y: 0.3, z, n: 24, frame: F.STAR, color: 0xe0d8ff, color2: 0x7a5aff, size: 0.3, life: 1, speed: 3, up: 2, spread: (ev.radius || 4.5) * 0.6 });
      return true;
    // (1.31.4) the casts that had no effect of their own (found by test/contract/presentation.test.mjs)
    case 'shot': {
      // Flintlock Shot: a flash at the muzzle, sparks down the barrel's line, a puff of powder smoke
      swing(0.18);
      const at = casterAt(r, ev), d = ev.dir || 0, mx = at.x + Math.cos(d) * 0.9, mz = at.z + Math.sin(d) * 0.9;
      V.emit({ x: mx, y: 1.3, z: mz, n: 1, frame: F.GLOW, color: 0xffe0a0, size: 2.4, life: 0.09, always: true });
      V.emit({ x: mx, y: 1.3, z: mz, n: 12, frame: F.SPARK, color: 0xffd080, color2: 0xff6a20, size: 0.25, life: 0.2, speed: 10, dir: d, cone: 0.35, stretch: 3, drag: 4 });
      V.emit({ x: mx, y: 1.35, z: mz, n: 5, frame: F.SMOKE, smoke: true, color: 0x9a9aa2, alpha: 0.5, size: 0.5, size1: 1.4, life: 0.7, speed: 1.2, up: 0.8 });
      shake(0.08);
      return true;
    }
    case 'fan': {
      swing(0.2);
      const at = casterAt(r, ev), d = ev.dir || 0, n = Math.max(1, ev.count || 5), sp = ev.spread || 0.6;
      const spec = ev.ally ? (r.allyViews.get(ev.hero) || {}).spec : r.heroSpec;
      if (spec === 'grovekeeper') {
        // Thorn Volley: thorns and leaves torn loose in a fan, a green breath of wind behind them
        V.emit({ x: at.x, y: 1.3, z: at.z, n: 22, frame: F.LEAF, color: 0xc8ffa0, color2: 0x3a6a20, size: 0.4, life: 0.6, speed: 9, dir: d, cone: sp * 0.6, up: 1.5, grav: 3, spin: 6, drag: 2 });
        V.emit({ x: at.x + Math.cos(d) * 0.8, y: 1.3, z: at.z + Math.sin(d) * 0.8, n: 10, frame: F.SPARK, color: 0xe0ffc8, color2: 0x3a9a4a, size: 0.3, life: 0.25, speed: 12, dir: d, cone: sp * 0.5, stretch: 3, drag: 3 });
        V.ring({ x: at.x, z: at.z, r0: 0.4, r1: 2.2, color: 0x9ad870, dur: 0.3 });
      } else {
        // Fan the Hammer: one flash for each shot, fanned across the spread, and the smoke of all of them
        for (let i = 0; i < n; i++) {
          const a = d + (n > 1 ? i / (n - 1) - 0.5 : 0) * sp;
          V.later(i * 0.03, () => {
            const mx = at.x + Math.cos(a) * 0.9, mz = at.z + Math.sin(a) * 0.9;
            V.emit({ x: mx, y: 1.3, z: mz, n: 1, frame: F.GLOW, color: 0xffe0a0, size: 1.8, life: 0.07, always: true });
            V.emit({ x: mx, y: 1.3, z: mz, n: 5, frame: F.SPARK, color: 0xffd080, color2: 0xff6a20, size: 0.22, life: 0.18, speed: 10, dir: a, cone: 0.25, stretch: 3, drag: 4 });
          });
        }
        V.emit({ x: at.x + Math.cos(d) * 0.9, y: 1.4, z: at.z + Math.sin(d) * 0.9, n: 8, frame: F.SMOKE, smoke: true, color: 0x9a9aa2, alpha: 0.5, size: 0.6, size1: 1.6, life: 0.8, speed: 1.5, up: 0.8 });
        shake(0.12);
      }
      return true;
    }
    case 'blink': {
      // Ley Step: she folds out of one place and into another: runes where she left and where she lands, a thread between
      const ex = ev.ex == null ? x : ev.ex, ez = ev.ez == null ? z : ev.ez, L = Math.hypot(ex - x, ez - z) || 1, dir = Math.atan2(ez - z, ex - x);
      V.ring({ x, z, r0: 1.4, r1: 0.2, color: c2, dur: 0.25 });
      V.emit({ x, y: 1.1, z, n: 12, frame: F.RUNE, color: c1, color2: c2, size: 0.4, life: 0.5, speed: 1.5, up: 1.5, spin: 3 });
      for (let i = 0; i < L * 3; i++) { const k = i / (L * 3); V.emit({ x: x + (ex - x) * k + rnd(0.2), y: 0.6 + Math.random(), z: z + (ez - z) * k + rnd(0.2), n: 1, frame: F.WISP, color: c1, color2: c2, size: 0.35, life: 0.35, speed: 0.4, vx: Math.cos(dir) * 5, vz: Math.sin(dir) * 5, drag: 4 }); }
      V.ring({ x: ex, z: ez, r0: 0.3, r1: 2.2, color: c1, dur: 0.35 });
      V.emit({ x: ex, y: 1, z: ez, n: 16, frame: F.STAR, color: c1, color2: c2, size: 0.3, life: 0.4, speed: 6, up: 2, drag: 4 });
      r.afterimage && r.afterimage(x, z, dir);
      return true;
    }
    case 'grapple': {
      swing(0.15, 'line');
      const len = Math.hypot(ev.ex - x, ev.ez - z), a = Math.atan2(ev.ez - z, ev.ex - x);
      r.flash(r.rectGeo(), { x, z, y: 1.1, dir: a, color: 0x8a6a4a, sx: len, sz: 0.08, dur: 0.3, opacity: 1, additive: false });
      V.emit({ x: ev.ex, y: 1, z: ev.ez, n: 6, frame: F.SMOKE, smoke: true, color: 0x8a7a6a, alpha: 0.4, size: 0.6, size1: 1.2, life: 0.5, speed: 1 });
      return true;
    }
    case 'broadside': {
      // the ship's guns: puffs of smoke off to the side, then the balls land one after another
      shake(0.2);
      (ev.pts || []).forEach(([px, pz], i) => V.later(0.25 + i * (ev.gap || 0.12), () => {
        V.impact({ x: px, z: pz, radius: ev.radius || 2.6, color: 0xffc070, color2: 0x5a3a20, kind: 'scorch' });
        if (ev.radius > 4) { boom(V, px, pz, ev.radius * 0.72, { tall: 1.2, dur: 0.8 }); V.emit({ x: px, y: 1, z: pz, n: 40, frame: F.SPARK, color: 0xffe0a0, color2: 0xff7a20, size: 0.4, life: 0.7, speed: ev.radius * 4, up: 8, grav: 12, stretch: 2 }); r.shake = Math.max(r.shake, ev.ally ? 0.2 : 0.55); } // (2.92.0) the Ghost Captain's third
        V.emit({ x: px, y: 0.6, z: pz, n: 10, frame: F.SMOKE, smoke: true, color: 0x6a6a72, alpha: 0.5, size: 1, size1: 2.4, life: 1, speed: 2, up: 2 });
        r.shake = Math.max(r.shake, 0.18);
      }));
      return true;
    }
    case 'thornstorm':
      // the Elder Treant bursts: a storm of thorns and leaves flung out all round
      V.ring({ x, z, r0: 1, r1: ev.radius || 9, color: 0x9ad870, dur: 0.6, thick: 0.25 });
      V.emit({ x, y: 1.5, z, n: 60, frame: F.LEAF, color: 0xc8ffa0, color2: 0x3a6a20, size: 0.5, life: 1.1, speed: (ev.radius || 9) * 1.6, up: 4, grav: 4, drag: 1, spin: 6 });
      V.decal({ x, z, kind: 'scorch', size: (ev.radius || 9) * 1.6, color: 0x203a10, dur: 3, alpha: 0.5, additive: false });
      shake(0.6);
      return true;
    case 'ricochet': {
      if (!ev.noMove) swing(0.18, 'ricochet');
      // (1.30) in Dragonsight: bigger dragons, a burst of fire at each strike; the Gaze's three dragonlings
      const big = !!ev.big, sc = big ? 0.6 : 0.35;
      for (let k = 0; k < (ev.n || 1); k++) {
        let t = k * (ev.gap || 0.12);
        for (let i = 1; i < ev.pts.length; i++) {
          const [x0, z0] = ev.pts[i - 1], [x1, z1] = ev.pts[i];
          const len = Math.hypot(x1 - x0, z1 - z0);
          const sway = ev.n > 1 ? 0.4 + k * 0.5 : 0.4;
          V.later(t, () => V.dragon({ x: x0, z: z0, tx: x1, tz: z1, speed: ev.speed || 42, scale: sc, len: big ? 14 : 10, sway, ...(big ? { color: 0xffa83a, color2: 0xff3a08 } : {}) }));
          t += len / (ev.speed || 40);
          if (big && ev.n == null) V.later(t, () => V.emit({ x: x1, y: 1, z: z1, n: 14, frame: F.FLAME, color: 0xffd060, color2: 0xff2a08, size: 1, size1: 0.2, life: 0.45, speed: 4, up: 3 }));
        }
      }
      return true;
    }
    case 'barrage':
      swing(0.12);
      return true;
    case 'zone':
      V.decal({ x, z, kind: 'sun', size: (ev.radius || 4) * 2.1, color: 0xfff0b0, dur: 3.4, spin: 0.6, alpha: 0.55 });
      return false;
    case 'meteor': {
      swing(0.22);
      if (ev.ley) { skyStar(r, ev); return true; } // (2.90.0) starfx.js
      const ley = !!ev.ley, fire = !ley && (r.heroCls === 'mage' && !(world.mods && world.mods.frostMax > 0)) || ev.ally;
      V.meteor({ x, z, delay: ev.delay || 0.6, radius: ev.radius || 6, color: ley ? 0xb89aff : fire ? 0xff8a2a : 0x9ad8ff, color2: ley ? 0x5a2aff : fire ? 0xff2a10 : 0x3a6aff });
      return true;
    }
    case 'bolt':
    case 'orb':
    case 'kunai':
      swing(0.22);
      { const at = casterAt(r, ev); V.emit({ x: at.x + Math.cos(ev.dir || 0) * 0.7, y: 1.3, z: at.z + Math.sin(ev.dir || 0) * 0.7, n: 8, frame: F.SPARK, color: c1, size: 0.25, life: 0.25, speed: 5, dir: ev.dir, cone: 0.8, stretch: 1.5 }); }
      return true;
    case 'chain': {
      swing(0.2, 'bolt');
      const pts = ev.pts || [];
      for (let i = 1; i < pts.length; i++) {
        const [x0, z0] = pts[i - 1], [x1, z1] = pts[i];
        V.later((ev.gap || 0.06) * (i - 1), () => {
          // a lash of fire, jagged
          const rb = V.ribbon({ n: 9, width: 0.55, color: 0xffd060, color2: 0xff2a08, alpha: 1.6, taper: false });
          for (let k = 8; k >= 0; k--) { const u = k / 8; rb.push(x0 + (x1 - x0) * u + (k % 8 ? rnd(0.35) : 0), 1.1 + V.h(x0, z0) + (k % 8 ? rnd(0.3) : 0), z0 + (z1 - z0) * u + (k % 8 ? rnd(0.35) : 0)); }
          let t = 0;
          V.items.push({ update: (dt) => { t += dt; rb.mat.uniforms.uA.value = 1.6 * (1 - t / 0.3); rb.draw(t); if (t < 0.3) return true; rb.dispose(); return false; } });
          V.emit({ x: x1, y: 1.1, z: z1, n: 10, frame: F.FLAME, color: 0xffd060, color2: 0xff2a08, size: 0.8, size1: 0.2, life: 0.45, speed: 3, up: 2, grav: -1 });
        });
      }
      return true;
    }
    case 'sunwave': { // (1.16.5; 2.91.0) off the wing that throws it: right, left, both
      const n = ev.step || 0, a = ev.dir || 0, B = ev.ally ? r.birds && r.birds.get(ev.hero) : r.phoenix, W = (B && B.wrists && B.wrists()) || [], pts = n === 2 ? W : W.length ? [W[n]] : [];
      for (const w of pts) for (let i = 0; i < 14; i++) V.emit({ x: w.x + rnd(0.8), y: 1.6 + rnd(1), z: w.z + rnd(0.8), n: 1, frame: i % 2 ? F.FLAME : F.FEATHER, color: 0xffd060, color2: 0xff2a08, size: i % 2 ? 1.5 : 0.5, size1: 0.2, life: 0.5, dir: a, cone: 0.6, speed: 13, up: 2, drag: 1.5, spin: 6 });
      V.emit({ x: x + Math.cos(a) * 2, y: 1.5, z: z + Math.sin(a) * 2, n: 1, frame: F.GLOW, color: 0xffa040, size: n === 2 ? 6 : 3, life: 0.14, always: true });
      if (n === 2) { V.decal({ x: x + Math.cos(a) * 2, z: z + Math.sin(a) * 2, kind: 'scorch', size: 7, color: 0xff5a10, dur: 1.4, alpha: 0.6 }); V.disc({ x, z, r0: 1, r1: 7, color: 0xff7a20, dur: 0.35, alpha: 0.35 }); }
      shake(n === 2 ? 0.45 : 0.16);
      return true;
    }
    case 'whiteout': {
      // (1.16.13) Whiteout: she is gone into a burst of snow and white light
      V.emit({ x, y: 1.2, z, n: 1, frame: F.GLOW, color: 0xffffff, size: 5, size1: 9, life: 0.35, always: true });
      V.emit({ x, y: 0.8, z, n: 40, frame: F.SNOW, color: 0xffffff, size: 0.35, life: 1.1, speed: 9, up: 4, drag: 2, swirl: 2, cx: x, cz: z });
      V.ring({ x, z, r0: 0.5, r1: 7, color: 0xdff6ff, dur: 0.45, thick: 0.2 });
      r.shake = Math.max(r.shake, 0.3);
      return true;
    }
    case 'zero2': {
      // (1.16.6) Absolute Zero, called: the sword raised in a column of cold light, a great circle of winter opening
      // round her, snow drawn up into the sky
      const R = ev.radius || 34, d = ev.delay || 1.1;
      V.decal({ x, z, kind: 'rune', size: R * 2, color: 0x9ad8ff, dur: d + 0.6, fadeIn: d * 0.7, spin: 0.6, alpha: 0.75, grow: 1.05 });
      V.decal({ x, z, kind: 'sun', size: 7, color: 0x8accff, dur: d + 0.4, fadeIn: 0.2, spin: -2, alpha: 0.45 });
      V.every(d, 0.03, () => { V.emit({ x: x + rnd(1.2), y: 0.5, z: z + rnd(1.2), n: 2, frame: F.SPARK, color: 0xffffff, color2: 0x7ad0ff, size: 0.4, life: 0.6, vx: 0, vz: 0, up: 22, stretch: 4, always: true }); V.emit({ x: x + rnd(R * 0.6), y: 0.4, z: z + rnd(R * 0.6), n: 2, frame: F.SNOW, color: 0xffffff, size: 0.3, life: 1, swirl: 3, cx: x, cz: z, up: 2.5 }); });
      V.emit({ x, y: 3, z, n: 1, frame: F.GLOW, color: 0xbfeaff, size: 6, size1: 10, life: d, always: true });
      r.shake = Math.max(r.shake, 0.25);
      return true;
    }
    case 'kindle':
      // (1.16.4) Kindle: the coals breathed on, fire round the bow
      V.ring({ x, z, r0: 0.4, r1: 3.2, color: 0xffc060, dur: 0.4, thick: 0.14 });
      V.emit({ x, y: 1.2, z, n: 24, frame: F.FLAME, color: 0xffd27a, color2: 0xff3a08, size: 0.9, size1: 0.1, life: 0.6, speed: 4, up: 3 });
      V.emit({ x, y: 1.3, z, n: 1, frame: F.GLOW, color: 0xffb040, size: 3.5, size1: 5, life: 0.3, always: true });
      return true;
    case 'gaze':
      // (1.16.4) Dragon's Gaze: a line of gold from her to it
      if (ev.tx != null) for (let i = 0; i <= 10; i++) { const k = i / 10; V.emit({ x: x + (ev.tx - x) * k, y: 1.4, z: z + (ev.tz - z) * k, n: 1, frame: F.SPARK, color: 0xffd27a, size: 0.35, life: 0.35, speed: 0.5, always: true }); }
      return true;
    case 'wingbeat2':
      // (1.16) Wingbeat: a sheet of flame from where you were to where you land
      swing(0.2, 'orb');
      V.emit({ x, y: 1.3, z, n: 1, frame: F.GLOW, color: 0xffb040, size: 3, size1: 4, life: 0.25, always: true });
      if (ev.ex != null) for (let i = 0; i <= 8; i++) { const k = i / 8; V.emit({ x: x + (ev.ex - x) * k, y: 1.2, z: z + (ev.ez - z) * k, n: 3, frame: F.FLAME, color: 0xffd060, color2: 0xff2a08, size: 1.1, size1: 0.2, life: 0.5, speed: 2, up: 1.5 }); }
      return true;
    case 'draw':
      swing(0.3, 'cone');
      return true;
    case 'dragonfire':
      an.move = 'barrage';
      V.emit({ x, y: 1.3, z, n: 1, frame: F.GLOW, color: 0xffb040, size: 2, size1: 3, life: 0.3, always: true });
      return true;
    case 'wyrmfang':
      swing(0.18, 'line');
      return true;
    case 'tempest':
      swing(0.12, 'barrage');
      V.emit({ x, y: 1.3, z, n: 22, frame: F.WISP, color: 0xc8ffe8, size: 0.5, life: 0.5, speed: 12, dir: ev.dir, cone: (ev.spread || 1.2) * 0.6, stretch: 2, drag: 3 });
      return true;
    case 'cyclone':
      an.move = 'zone';
      V.cyclone({ x, z, radius: ev.radius || 5, dur: ev.dur || 4 });
      return true;
    case 'icedouble':
      // (1.16.6) an ice double dancing out beside her: a pale figure of light, snow spun off it
      V.emit({ x, y: 1.2, z, n: 1, frame: F.GLOW, color: 0xbfeaff, size: 2.6, life: 0.06, always: true });
      V.emit({ x, y: 1.1, z, n: 2, frame: F.WISP, color: 0xeaffff, color2: 0x5ab8ff, size: 0.8, size1: 0.2, life: 0.35, speed: 1, up: 0.8, always: true });
      if (Math.random() < 0.5) V.arc({ x, z, dir: Math.random() * 6.28, range: 2.4, angle: Math.PI * 1.5, color: 0xeaffff, color2: 0x5ab8ff, dur: 0.18, width: 0.3, glowParts: false });
      return true;
    case 'firetrail':
      // (1.16.5) a Flamestep trail's running head
      V.emit({ x, y: 0.6, z, n: 2, frame: F.FLAME, color: 0xffd060, color2: 0xff2a08, size: 1.1, size1: 0.2, life: 0.35, up: 2, always: true });
      V.emit({ x, y: 0.7, z, n: 1, frame: F.GLOW, color: 0xff8a30, size: 2.2, life: 0.08, always: true });
      return true;
    case 'feathers':
      swing(0.18, 'bolt');
      return true;
    case 'kunaistorm':
      swing(0.12, 'kunai');
      return true;
    case 'umbralcut':
    case 'umbralcut2': {
      // (1.23) Shadow Cut: a stroke of black and crimson, from you (or a shadow) out to its reach; (1.24) two of them, a
      // clockwise cut and one back the other way, each with its crescent
      const two = fx === 'umbralcut2';
      if (!ev.echo) swing(0.16, two ? 'umbralcut2' : 'umbralcut');
      V.arc({ x, z, dir: ev.dir, range: Math.min(ev.range, 6), angle: 2.8, color: 0xff5a6a, color2: 0x1a0410, dur: 0.3, width: 0.5, flip: two });
      V.arc({ x, z, y: 1.15, dir: ev.dir, range: Math.min(ev.range, 6) * 0.8, angle: 2.4, color: 0xffd0d8, color2: 0x3a0818, dur: 0.24, width: 0.18, flip: two, tilt: two ? -0.35 : 0.35 });
      const ex = x + Math.cos(ev.dir) * ev.range, ez = z + Math.sin(ev.dir) * ev.range;
      const rb = V.ribbon({ n: 10, width: (ev.width || 2) * 0.45, color: 0xff3a4a, color2: 0x1a0410, alpha: ev.echo ? 0.9 : 1.6 }); // (1.24) as wide as it cuts
      let t = 0;
      V.items.push({ update: (dt) => {
        t += dt;
        const k = Math.min(1, t / 0.08);
        rb.push(x + (ex - x) * k, 1.05 + V.h(x, z), z + (ez - z) * k);
        rb.mat.uniforms.uA.value = (ev.echo ? 0.9 : 1.6) * (1 - Math.max(0, (t - 0.08) / 0.3));
        rb.draw(t);
        if (t < 0.38) return true;
        rb.dispose();
        return false;
      } });
      V.every(0.1, 0.02, (i) => { const k = i / 5; V.emit({ x: x + (ex - x) * k, y: 0.9, z: z + (ez - z) * k, n: 2, frame: F.SMOKE, smoke: true, color: 0x14060e, alpha: 0.5, size: 0.6, size1: 1.2, life: 0.45, speed: 0.6 }); });
      V.emit({ x: ex, y: 1.0, z: ez, n: 10, frame: F.SPARK, color: 0xff5a6a, size: 0.22, life: 0.3, speed: 6, up: 1, drag: 3 });
      shake(0.18);
      return true;
    }
    case 'umbralshadows': {
      // (1.23) Gathering Dark: ink wells up behind each of the nearest enemies, and a shadow stands out of it
      for (const [px, pz] of ev.pts || []) {
        V.inkPool({ x: px, z: pz, dur: 0.9, radius: 1.2 });
        V.emit({ x: px, y: 0.6, z: pz, n: 12, frame: F.SMOKE, smoke: true, color: 0x14060e, alpha: 0.6, size: 0.5, size1: 1.4, life: 0.6, up: 2.5, speed: 1 });
      }
      return true;
    }
    case 'umbralblink': {
      // (1.23) Umbral Blink: gone in a puff of ink, there in another; the katana's edge lit for the next blow
      const ex = ev.ex == null ? x : ev.ex, ez = ev.ez == null ? z : ev.ez;
      V.inkPool({ x, z, dur: 0.6, radius: 0.9 });
      V.emit({ x, y: 1, z, n: 14, frame: F.SMOKE, smoke: true, color: 0x14060e, alpha: 0.6, size: 0.6, size1: 1.4, life: 0.5, up: 1.5, speed: 1.5 });
      V.emit({ x: ex, y: 1, z: ez, n: 16, frame: F.SPARK, color: 0xff3a4a, size: 0.24, life: 0.35, speed: 6, up: 2, stretch: 2, drag: 4 });
      V.ring({ x: ex, z: ez, r0: 0.3, r1: 2.2, color: 0xff3a4a, dur: 0.3 });
      return true;
    }
    case 'scythe':
      swing(0.22, 'cone');
      return true;
    // ---------------------------------------------------------------- bursts that end a form
    case 'flukefall': case 'whalefall': case 'unravel': case 'highmorning': PATH_CAST[fx](r, ev); shake(fx === 'flukefall' ? 0.25 : 0.7); return true; // render/menderpathfx.js
    case 'judgment': {
      an.move = 'leap';
      V.later(0.05, () => {
        // (1.71.2) no drawn ring: a soft swell of light, the painted sun, and a column of light motes rising
        V.disc({ x, z, r0: 1, r1: ev.radius * 1.1, color: 0xffe08a, dur: 0.6, alpha: 0.55 });
        V.decal({ x, z, kind: 'crack', size: ev.radius * 1.6, color: 0xffd36a, dur: 1.6, alpha: 0.7 }); // (1.71.3) not the ringed sun
        V.emit({ x, y: 0.4, z, n: 36, frame: F.GLOW, color: 0xfff4c8, color2: 0xffb030, size: 0.5, size1: 0.1, life: 1.1, speed: 1.2, spread: 1.6, up: 9, drag: 0.5 });
        V.emit({ x, y: 6, z, n: 1, frame: F.GLOW, color: 0xffffff, size: 3, size1: 14, life: 0.35, always: true });
        for (let i = 0; i < 40; i++) { const a = Math.random() * Math.PI * 2, d = Math.random() * ev.radius; V.emit({ x: x + Math.cos(a) * d, y: 0.2, z: z + Math.sin(a) * d, n: 1, frame: F.SPARK, color: 0xfff2c8, color2: 0xffb030, size: 0.3, life: 0.8, up: 9, stretch: 3, drag: 1 }); }
      });
      shake(0.6);
      return true;
    }
    case 'harvest': {
      swing(0.3, 'cone');
      V.arc({ x, z, dir: Math.random() * 6, range: ev.radius, angle: Math.PI * 2, color: 0xe08aff, color2: 0x6a0020, dur: 0.55, width: 0.5, tail: 1 });
      V.arc({ x, z, y: 1.2, dir: Math.random() * 6, range: ev.radius * 0.75, angle: Math.PI * 2, color: 0xff3a6a, color2: 0x200010, dur: 0.5, width: 0.3, tail: 1, flip: true });
      V.ring({ x, z, r0: 1, r1: ev.radius * 1.1, color: 0xc070ff, dur: 0.55 });
      V.emit({ x, y: 1, z, n: 40, frame: F.WISP, color: 0xd8b0ff, size: 0.6, life: 0.9, speed: 2, spread: ev.radius * 0.8, pull: 6, cx: x, cz: z, up: 2 });
      // (1.16.10) what was stored is reaped: a scythe-stroke of violet over every enemy it falls on, souls drawn up
      (ev.pts || []).forEach(([px, pz], i) => V.later(0.03 * (i % 12), () => {
        V.arc({ x: px, z: pz, dir: Math.random() * 6.28, range: 2.6, angle: 2.4, color: 0xffffff, color2: 0xb040ff, dur: 0.3, width: 0.45, glowParts: false });
        V.decal({ x: px, z: pz, kind: 'sigil', size: 3, color: 0xc070ff, dur: 0.9, spin: 3, alpha: 0.8 });
        V.emit({ x: px, y: 1, z: pz, n: 10, frame: F.WISP, color: 0xe0c0ff, color2: 0x6a20a0, size: 0.5, life: 0.9, speed: 1, up: 5 });
      }));
      shake(0.55);
      return true;
    }
    case 'reapBack':
      // (1.16.10) Reaping Arc's second cut, back the other way (1.24: anticlockwise, with its own stroke)
      swing(0.2, 'reap2');
      V.arc({ x, z, dir: ev.dir, range: ev.range, angle: ev.angle, color: 0xd080ff, color2: 0x5a0020, dur: 0.36, width: 0.6, flip: true });
      V.arc({ x, z, y: 1.05, dir: ev.dir, range: ev.range * 0.82, angle: ev.angle * 0.9, color: 0xff3a6a, color2: 0x200010, dur: 0.4, width: 0.25, flip: true });
      shake(0.3);
      return true;
    case 'rebirth': {
      an.move = 'meteor';
      V.impact({ x, z, radius: ev.radius || 9, color: 0xffa040, color2: 0xff2a08 });
      { const R = ev.radius || 9; boom(V, x, z, R * 0.62, { tall: 1.3, dur: 0.95 }); for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2 + 0.2; boom(V, x + Math.cos(a) * R * 0.68, z + Math.sin(a) * R * 0.68, R * 0.34, { wait: 0.05 + 0.015 * i, quiet: true, tall: 1.2 }); } } // (2.88.0)
      V.emit({ x, y: 1.5, z, n: 30, frame: F.FEATHER, color: 0xffd060, color2: 0xff3a08, size: 0.6, life: 1, speed: 16, up: 4, drag: 2, spin: 4 });
      shake(0.6);
      return true;
    }
    case 'eclipse': {
      an.move = 'strike';
      for (const c of ev.centres || [{ x, z }]) {
        V.ring({ x: c.x, z: c.z, r0: 0.4, r1: (ev.radius || 5) * 1.1, color: 0x9a8aff, dur: 0.5, thick: 0.15 });
        V.inkPool({ x: c.x, z: c.z, dur: 0.9, radius: (ev.radius || 5) * 0.5 });
        V.emit({ x: c.x, y: 1.4, z: c.z, n: 1, frame: F.RING, color: 0xd8e4ff, size: 2, size1: 6, life: 0.4, always: true });
      }
      shake(0.5);
      return true;
    }
    case 'riposte':
      V.decal({ x, z, kind: 'rune', size: 3.2, color: 0x9ad8ff, dur: ev.dur || 0.9, spin: -4, alpha: 0.7 });
      V.emit({ x, y: 1.2, z, n: 16, frame: F.SNOW, color: 0xffffff, size: 0.2, life: ev.dur || 0.9, swirl: 6, cx: x, cz: z, spread: 1.6, speed: 0 });
      an.move = 'cone';
      return true;
    case 'requiem':
      return true;
    case 'verdict':
      return true;
    case 'transform':
      return true; // (formOn draws it)
    case 'frenzy': // (2.51.3) Crimson Oath, taken
      V.bloodOath({ x, z, follow: ev.ally ? null : () => r.hero && r.hero.group.position });
      an.spin = 0;
      shake(0.55);
      return true;
    case 'bastion':
      an.spin = 1;
      V.ring({ x, z, r0: ev.radius, r1: 0.8, color: 0xffd27a, dur: 0.45 });
      V.dome({ x, z, radius: ev.radius || 8, dur: 5, color: 0xffd36a, follow: ev.ally ? null : () => r.hero && r.hero.group.position });
      shake(0.35);
      return true;
    case 'hurricane':
      V.cyclone({ x, z, radius: 4, dur: 0.8 });
      return true;
  }
  return false;
}

/** Skill events other than casts. Returns true when drawn. */
export function skillEvent(r, ev, world) {
  const V = r.vfx;
  if (!V) return false;
  switch (ev.type) {
    case 'jobFx':
      jobFx(r, ev);
      return true;
    case 'bound': case 'bossBound': // (2.63.0) C holds it (render/job3fx.js)
      return boundFx(r, ev);
    case 'enlFx':
      enlFx(r, ev); // (1.75) the X and C of Enlightenment (render/job3fx.js)
      return true;
    case 'spiritRoom': { // (2.21.0) the Spirit Realm: a hall opens round the heroes (the tear they came by, closing)
      const p = world && world.player;
      if (p) {
        V.decal({ x: p.x, z: p.z, kind: 'starring', size: 6, color: 0x8fe8ff, dur: 1.2, spin: -1.6, alpha: 0.6 });
        V.ring({ x: p.x, z: p.z, r0: 9, r1: 0.6, color: 0x8fe8ff, dur: 0.5, thick: 0.1 });
        V.emit({ x: p.x, y: 0.4, z: p.z, n: 18, frame: F.WISP, color: 0xdff8ff, color2: 0x5fb8ff, size: 0.5, life: 0.9, speed: 2.5, up: 3.5, drag: 1.5, spread: 1.2 });
      }
      return false;
    }
    case 'spiritClear': { // the hall falls quiet: its light goes up
      const p = world && world.player;
      if (p) V.emit({ x: p.x, y: 0.3, z: p.z, n: 26, frame: F.WISP, color: 0xdff8ff, color2: 0x5fb8ff, size: 0.5, life: 1.2, speed: 1.2, up: 5, drag: 1, spread: 7 });
      return false;
    }
    case 'spiritEnd': {
      const p = world && world.player;
      if (p && ev.won) {
        V.decal({ x: p.x, z: p.z, kind: 'sun', size: 9, color: 0xffe066, dur: 1.6, spin: 0.8, alpha: 0.7 });
        V.ring({ x: p.x, z: p.z, r0: 0.6, r1: 14, color: 0xffe066, dur: 0.7, thick: 0.1 });
        V.emit({ x: p.x, y: 1.2, z: p.z, n: 40, frame: F.STAR, color: 0xffffff, color2: 0xffe066, size: 0.4, life: 1.1, speed: 8, up: 8, drag: 2, grav: 6 });
      }
      return false;
    }
    case 'openingBig': { // (2.50.0) through the fence: planks, dust and a jolt
      V.emit({ x: ev.x, y: 1.2, z: ev.z, n: 34, frame: F.SHARD, color: 0xd8a870, color2: 0x6a4424, size: 0.7, size1: 0.4, life: 1.1, speed: 9, up: 9, grav: 16, spin: 9, always: true });
      V.emit({ x: ev.x, y: 0.4, z: ev.z, n: 16, frame: F.SMOKE, smoke: true, color: 0xc8b088, alpha: 0.5, size: 1.4, size1: 3.6, life: 1.2, speed: 4, up: 1.4, drag: 2 });
      V.decal({ x: ev.x, z: ev.z, kind: 'crack', size: 7, color: 0xe0a860, dur: 2.4, alpha: 0.8 });
      V.ring({ x: ev.x, z: ev.z, r0: 0.6, r1: 7, color: 0xffe0b0, dur: 0.45, thick: 0.12 });
      r.shake = Math.max(r.shake || 0, 0.9);
      return true;
    }
    case 'openingLit': { // the little light, filling
      const p = world.player; warmFifth(FLARE[world.cls] || FLARE.warrior); // (2.77.5) what it is about to do, painted
      V.every(5, 0.09, () => V.emit({ x: p.x + (Math.random() - 0.5) * 7, y: 0.3 + Math.random() * 2, z: p.z + (Math.random() - 0.5) * 7, n: 1, frame: F.GLOW, color: 0xfff6d0, color2: 0xffd070, size: 0.5, size1: 0.1, life: 0.8, speed: 0.4, up: 3, always: true }));
      V.decal({ x: p.x, z: p.z, kind: 'sun', size: 5, color: 0xffe8a0, dur: 3, spin: 1.2 });
      return true;
    }
    case 'openingFlare': { // a 5th Job's skill, at level 1: what this hero will be
      const E = { ...ev, hero: undefined };
      fifthCall(r, V, E, world.player);
      V.later(0.5, () => fifthWave(r, V, { ...E, n: 0, of: 2 }, rootParts)); V.later(0.92, () => fifthWave(r, V, { ...E, n: 1, of: 2 }, rootParts));
      return true;
    }
    case 'fifthCall':
      // (skills rework) the 5th Job called; (2.21.0) a great circle, a column of light and a wave across the whole field
      fifthCall(r, V, ev, casterAt(r, ev)); // (render/fifthfx.js)
      return true;
    case 'fifthWave':
      // a wave of it: every enemy on the map struck, each subclass its own way, rippling out from the hero (2.21.0)
      fifthWave(r, V, ev, rootParts);
      return true;
    case 'skillBreak': { // (2.54.0) a Z, X or C breaking over those beside what it struck (sim/classskills.js BREAK)
      const c = { berserker: 0xff7a5a, bulwark: 0xffd98a, samurai: 0xb8d0ff, sharpshooter: 0xffd27a, windrunner: 0xa8ffe4, grovekeeper: 0xb8f08a, assassin: 0xc890ff, shadowdancer: 0xb488ff, corsair: 0x7ae8cc }[ev.spec] || 0xfff0d0;
      V.ring({ x: ev.x, z: ev.z, r0: 0.4, r1: ev.r, color: c, dur: 0.28, thick: 0.12 });
      V.emit({ x: ev.x, y: 0.7, z: ev.z, n: 9, frame: F.SPARK, color: 0xffffff, color2: c, size: 0.36, life: 0.3, speed: 11, up: 1.5, stretch: 3, drag: 4 });
      return true;
    }
    case 'stillStrike': stillStrike(r, V, ev); return true; // (2.54.0) render/stillfx.js
case 'stepMode': V.ring({ x: ev.x, z: ev.z, r0: 3, r1: 0.5, color: 0xc8a4ff, dur: 0.35, thick: 0.06 }); return true;
    case 'stillGone': V.emit({ x: ev.x, y: 2.6, z: ev.z, n: 18, frame: F.SPARK, color: 0xffffff, color2: 0xb48aff, size: 0.35, life: 0.7, speed: 4, up: 3, drag: 2.5 }); return true;
    case 'awFx':
      awFx(r, ev); // (1.76) Skill Awakenings (render/job3fx.js)
      return true;
    case 'codexFx':
      codexFx(r, ev); // (1.77) the Chain Codex (render/job3fx.js)
      return true;
    case 'parryRiposte':
      riposteFx(r, ev); // (1.78) the parry answered (render/job3fx.js; 'riposte' is the Frostblade's guard)
      return true;
    case 'kinAct':
      kinFx(r, ev); // (1.82) the Wishkin at work (render/job3fx.js)
      return true;
    case 'momentum':
      momentumFx(r, ev); // (1.78)
      return true;
    // (1.31.4) combat events that had no sight of their own (found by test/contract/presentation.test.mjs)
    case 'shotHit': {
      // a shot spent on its last mark: a small burst where it struck
      const [c1, c2] = hueOf(r, ev);
      V.emit({ x: ev.x, y: 1.2, z: ev.z, n: 8, frame: F.SPARK, color: c1, color2: c2, size: 0.25, life: 0.22, speed: 6, up: 1.5, stretch: 2, drag: 4 });
      return true;
    }
    case 'shotTurn': {
      // a thrown blade turning for home: a glint at the turn
      const [c1] = hueOf(r, ev);
      V.emit({ x: ev.x, y: 1.2, z: ev.z, n: 1, frame: F.STAR, color: c1, size: 1.2, life: 0.2, always: true });
      V.ring({ x: ev.x, z: ev.z, r0: 0.2, r1: 1.2, color: c1, dur: 0.2 });
      return true;
    }
    case 'empowerSpent': {
      // the Umbral's gathered strength let go into this blow
      const [c1, c2] = hueOf(r, ev);
      V.emit({ x: ev.x, y: 1.2, z: ev.z, n: 14, frame: F.SPARK, color: c1, color2: c2, size: 0.3, life: 0.3, speed: 7, up: 2, stretch: 3, drag: 4 });
      V.ring({ x: ev.x, z: ev.z, r0: 0.3, r1: 1.8, color: c2, dur: 0.25 });
      return true;
    }
    case 'rush':
    case 'slipstream': {
      // quickened after a dash: wind streaming off the hero for a moment
      const at = casterAt(r, ev), [c1] = hueOf(r, ev);
      V.emit({ x: at.x, y: 1, z: at.z, n: 12, frame: F.WISP, color: c1, size: 0.5, life: 0.5, speed: 3, up: 1.5, drag: 2 });
      V.ring({ x: at.x, z: at.z, r0: 0.4, r1: 1.8, color: c1, dur: 0.3 });
      return true;
    }
    case 'wardUp':
      // the Arcane Ward whole again: a soft ring closing round her
      V.ring({ x: ev.x, z: ev.z, r0: 1.8, r1: 0.7, color: 0xbfe6ff, dur: 0.4 });
      V.emit({ x: ev.x, y: 1, z: ev.z, n: 6, frame: F.RUNE, color: 0xbfe6ff, color2: 0x5a8aff, size: 0.3, life: 0.5, speed: 0.8, up: 1.2 });
      return true;
    // (1.31) the new subclasses' running effects
    case 'turretShot': {
      // a spirit's arrow: a quick green streak to its mark
      const a = Math.atan2(ev.tz - ev.z, ev.tx - ev.x), len = Math.hypot(ev.tx - ev.x, ev.tz - ev.z);
      r.flash(r.rectGeo(), { x: ev.x, z: ev.z, y: 1.3, dir: a, color: 0xb8ffc0, sx: len, sz: 0.14, dur: 0.14, opacity: 0.9 });
      return true;
    }
    case 'turretDown':
      if (!ev.quiet) V.emit({ x: ev.x, y: 1, z: ev.z, n: 18, frame: F.LEAF, color: 0xc8ffa0, color2: 0x3a6a20, size: 0.4, life: 0.8, speed: 6, up: 3, grav: 4, spin: 5 });
      V.emit({ x: ev.x, y: 1.2, z: ev.z, n: 10, frame: F.WISP, color: 0xd8ffe0, size: 0.6, life: 0.7, speed: 1.5, up: 2 });
      return true;
    case 'mechFire':
      for (const [px, pz] of ev.pts || []) {
        if (groveThorn(r, ev.ally ? ev.hero : 'me', px, pz)) continue; // (2.45.0) from the crown of her tree
        const a = Math.atan2(pz - ev.z, px - ev.x), len = Math.hypot(px - ev.x, pz - ev.z);
        r.flash(r.rectGeo(), { x: ev.x, z: ev.z, y: 2.2, dir: a, color: 0xa8e870, sx: len, sz: 0.18, dur: 0.12, opacity: 0.9 });
      }
      return true;
    case 'mechHit':
      V.emit({ x: ev.x, y: 1.8, z: ev.z, n: 4, frame: F.LEAF, color: 0x8a6a3a, size: 0.3, life: 0.5, speed: 3, up: 2, grav: 4 });
      return true;
    case 'cannons':
      for (const [px, pz] of ev.pts || []) {
        shipFires(r, ev.ally ? ev.hero : 'me', px, pz); // (2.44.0) from a gun of his ship
        V.impact({ x: px, z: pz, radius: ev.radius || 2.5, color: 0x9affe0, color2: 0x205a4a, kind: 'scorch' });
        V.emit({ x: px, y: 0.6, z: pz, n: 6, frame: F.WISP, color: 0xbfffe8, size: 0.8, life: 0.6, speed: 2, up: 2 });
      }
      return true;
    case 'dice':
      if (r.heroAnim && !ev.ally) r.heroAnim.move = 'toss'; // (a die flicked up and caught: she stood still for it)
      V.emit({ x: ev.x, y: 2.4, z: ev.z, n: ev.roll === 6 ? 24 : 10, frame: F.STAR, color: ev.roll === 6 ? 0xffe070 : 0xffffff, color2: 0xffa030, size: 0.35, life: 0.9, speed: 3, up: 3, grav: 3 });
      return true;
    case 'jackpot':
      V.ring({ x: ev.x, z: ev.z, r0: 0.5, r1: 3, color: 0xffd860, dur: 0.5, thick: 0.15 });
      V.emit({ x: ev.x, y: 2, z: ev.z, n: 30, frame: F.STAR, color: 0xfff0a0, color2: 0xffa020, size: 0.4, life: 1, speed: 5, up: 5, grav: 5 });
      return true;
    case 'resonance':
      V.emit({ x: ev.x, y: 1.4, z: ev.z, n: 6 + ev.n * 2, frame: F.STAR, color: 0xe0d8ff, color2: 0x7a5aff, size: 0.3, life: 0.7, speed: 2, up: 2 });
      if (ev.n >= ev.max) V.ring({ x: ev.x, z: ev.z, r0: 0.5, r1: 2.5, color: 0xb8a8ff, dur: 0.5, thick: 0.12 });
      return true;
    case 'jobAdvanced': {
      // (1.24) Job Advancement: a column of the job's light from the sky onto you, rings rolling out, sparks thrown up
      // and its colour raining down after
      const c = ev.color || 0xffffff;
      const x = ev.x, z = ev.z;
      const col = r.flash(r.geo('jobPillar', () => new THREE.CylinderGeometry(1.1, 1.6, 30, 24, 1, true).translate(0, 15, 0)), { x, z, y: 0, color: c, dur: 2.4, opacity: 0.85 });
      if (col) col.renderOrder = 4;
      r.flash(r.geo('jobCore', () => new THREE.CylinderGeometry(0.35, 0.5, 30, 12, 1, true).translate(0, 15, 0)), { x, z, y: 0, color: 0xffffff, dur: 1.6, opacity: 1 });
      for (let i = 0; i < 4; i++) V.later(i * 0.25, () => V.ring({ x, z, r0: 0.5, r1: 4 + i * 2.5, color: i % 2 ? 0xffffff : c, dur: 0.7, thick: 0.12 }));
      V.decal({ x, z, kind: 'sigil', size: 7, color: c, dur: 3.2, spin: 1.2, alpha: 0.9 });
      V.emit({ x, y: 0.5, z, n: 60, frame: F.STAR, color: 0xffffff, color2: c, size: 0.45, life: 1.4, speed: 9, up: 9, grav: 6, drag: 1 });
      V.every(2.4, 0.05, () => V.emit({ x: x + rnd(2.4), y: 9 + Math.random() * 4, z: z + rnd(2.4), n: 2, frame: F.SPARK, color: c, color2: 0xffffff, size: 0.35, life: 1.2, up: -7, grav: 1, stretch: 3 }));
      r.shake = Math.max(r.shake, 0.5);
      return true;
    }
    case 'potStar': {
      // (1.17) a Potential's falling star: a streak down from the sky, a flash and a ring where it lands
      const h = 9;
      for (let i = 0; i < 14; i++) { const k = i / 14; V.emit({ x: ev.x - 2 + 2 * k, y: h * (1 - k) + 0.5, z: ev.z - 1 + k, n: 1, frame: F.SPARK, color: 0xfff6c8, color2: 0x7affd8, size: 0.5 - 0.02 * i, life: 0.35, speed: 0.4, stretch: 3 }); }
      V.ring({ x: ev.x, z: ev.z, r0: 0.3, r1: 2.6, color: 0x7affd8, dur: 0.4 });
      V.emit({ x: ev.x, y: 0.6, z: ev.z, n: 16, frame: F.SPARK, color: 0xfffbe0, color2: 0x7affd8, size: 0.35, life: 0.5, speed: 5, up: 2 });
      return true;
    }
    case 'potBurst': {
      // (1.17) a Potential's parry burst
      V.ring({ x: ev.x, z: ev.z, r0: 0.5, r1: ev.radius || 5, color: 0xffb84a, dur: 0.35 });
      V.ring({ x: ev.x, z: ev.z, r0: 0.3, r1: (ev.radius || 5) * 0.7, color: 0xfff2c8, dur: 0.25, thick: 0.05 });
      return true;
    }
    case 'fx2': { if (ev.fx === 'alight') { alightRing(r, ev); return true; }
      const [c1] = hueOf(r, ev);
      if (ev.fx === 'aegischarge') {
        V.dome({ x: ev.x, z: ev.z, radius: 1.6, dur: ev.dur + 0.2, color: 0xffd36a, follow: ev.ally ? null : () => r.hero && r.hero.group.position });
        V.every(ev.dur, 0.03, () => { const p = r.hero.group.position; V.emit({ x: p.x, y: 1, z: p.z, n: 3, frame: F.SPARK, color: 0xfff2c8, color2: 0xffb030, size: 0.3, life: 0.4, speed: 2, stretch: 2 }); });
      } else if (ev.fx === 'deathstride') {
        V.inkPool({ x: ev.x, z: ev.z, dur: 0.6, radius: 1 });
        V.inkPool({ x: ev.ex, z: ev.ez, dur: 0.9, radius: 1 });
        const L = Math.hypot(ev.ex - ev.x, ev.ez - ev.z);
        for (let i = 0; i < L * 3; i++) { const k = i / (L * 3); V.emit({ x: ev.x + (ev.ex - ev.x) * k, y: 0.9, z: ev.z + (ev.ez - ev.z) * k, n: 1, frame: F.WISP, color: 0xb070ff, size: 0.6, life: 0.5, speed: 0.5, stretch: 1 }); }
      } else if (ev.fx === 'palmride') { palmRide(r, ev); // (2.92.0) handfx.js
      } else if (ev.fx === 'waltz') {
        V.every(ev.dur, 0.05, (i) => { const p = r.hero.group.position; V.arc({ x: p.x, z: p.z, dir: i * 1.7, range: 2.6, angle: Math.PI * 1.4, color: 0xeaffff, color2: 0x5ab8ff, dur: 0.25, width: 0.4, glowParts: false }); V.emit({ x: p.x, y: 1, z: p.z, n: 4, frame: F.PETAL, color: 0xf0fbff, size: 0.2, life: 0.8, speed: 4, up: 1, spin: 6 }); });
      } else if (ev.fx === 'inferno') {
        // (2.15.2) a whirl of fire that runs with you (vfx.js firestorm), on a ring that bursts out as it lights
        V.ring({ x: ev.x, z: ev.z, r0: 1, r1: ev.radius || 5.5, color: 0xff7a2a, dur: 0.4, thick: 0.16 });
        V.ring({ x: ev.x, z: ev.z, r0: 0.5, r1: (ev.radius || 5.5) * 0.6, color: 0xffe0a0, dur: 0.3, thick: 0.08 });
        V.emit({ x: ev.x, y: 0.6, z: ev.z, n: 22, frame: F.FLAME, color: 0xffd060, color2: 0xff2a08, size: 1.2, size1: 0.2, life: 0.55, speed: 6, up: 3 });
        V.firestorm({ x: ev.x, z: ev.z, radius: ev.radius || 5.6, dur: ev.dur || 4, follow: ev.ally ? null : () => r.hero && r.hero.group.position });
        r.shake = Math.max(r.shake, 0.3);
      } else if (ev.fx === 'demonleap' || ev.fx === 'phoenixdive') {
        const fire = ev.fx === 'phoenixdive';
        V.emit({ x: ev.x, y: 0.5, z: ev.z, n: 20, frame: F.FLAME, color: fire ? 0xffc040 : 0xff4a2a, color2: fire ? 0xff2a08 : 0x400000, size: 0.9, size1: 0.2, life: 0.6, up: 4, speed: 3 });
        V.decal({ x: ev.ex, z: ev.ez, kind: 'rune', size: (ev.radius || 4.5) * 2, color: fire ? 0xffa040 : 0xff3a2a, dur: (ev.dur || 0.4) + 0.2, spin: 4, alpha: fire ? 0.7 : 0.36 });
        if (fire && r.phoenix && r.phoenix.dive) r.phoenix.dive(ev.dur || 0.9); // (1.16.5) the bird climbs, folds and dives
        if (fire) {
          // (1.16) the dive: a comet of fire along its arc, feathers shed behind it
          const d = ev.dur || 0.4;
          V.every(d, 0.02, (i, t) => { const k = Math.min(1, t / d); const x = ev.x + (ev.ex - ev.x) * k, z = ev.z + (ev.ez - ev.z) * k, y = 0.6 + Math.sin(k * Math.PI) * 3.2; V.emit({ x, y, z, n: 3, frame: F.FLAME, color: 0xffd060, color2: 0xff2a08, size: 1.2, size1: 0.2, life: 0.45, speed: 1.5, up: 0.5 }); if (i % 3 === 0) V.emit({ x, y, z, n: 1, frame: F.FEATHER, color: 0xffd060, color2: 0xff3a08, size: 0.5, life: 0.9, speed: 2, up: -1, spin: 4 }); });
        }
      }
      return true;
    }
    case 'impact':
      if (formQLand(r, ev)) return true; // (2.92.0)
      if (ev.kind === 'demonleap') { redBurst(r, ev, ev.x, ev.z, ev.radius || 5.4, true); return true; } // (2.81.0)
      if (ev.kind === 'phoenixdive') {
        // (1.16) it lands as a sun: a pillar of flame, a ring of fire racing out, embers raining back down
        const R = ev.radius || 5;
        V.impact({ x: ev.x, z: ev.z, radius: R, color: 0xffb040, color2: 0xff2a08 });
        boom(V, ev.x, ev.z, R * 0.85, { tall: 1.35, dur: 0.8 }); // (2.88.0) not a drawn ring
        V.emit({ x: ev.x, y: 0.5, z: ev.z, n: 26, frame: F.FLAME, color: 0xfff0a0, color2: 0xff3a08, size: 1.6, size1: 0.3, life: 0.8, speed: 1.2, up: 9, grav: -2 });
        V.emit({ x: ev.x, y: 1, z: ev.z, n: 24, frame: F.FEATHER, color: 0xffd060, color2: 0xff3a08, size: 0.55, life: 1.3, speed: 12, up: 6, grav: 5, drag: 2, spin: 5 });
        V.later(0.35, () => V.emit({ x: ev.x, y: 6, z: ev.z, n: 30, frame: F.EMBER, color: 0xffd27a, color2: 0xff5a10, size: 0.2, life: 1.2, speed: R * 0.8, up: -1, grav: 4, spread: R * 0.6 }));
        V.decal({ x: ev.x, z: ev.z, kind: 'scorch', size: R * 2.2, color: 0x401008, dur: 4, alpha: 0.6, additive: false });
        r.shake = Math.max(r.shake, 0.6);
        return true;
      }
      if (ev.kind === 'cannon') return true; // (1.31) a broadside's ball: drawn by the broadside cast itself
      if (ev.kind === 'downburst') {
        // (1.30) the Stormborne's Downburst: a column of air slamming down, a ring of wind racing out
        const R = ev.radius || 5.5;
        V.impact({ x: ev.x, z: ev.z, radius: R, color: 0xe8fff4, color2: 0x7ad8c0, kind: 'crack' });
        V.ring({ x: ev.x, z: ev.z, r0: 0.5, r1: R * 1.3, color: 0xd8fff0, dur: 0.5, thick: 0.22 });
        V.emit({ x: ev.x, y: 6, z: ev.z, n: 26, frame: F.WISP, color: 0xeafff6, color2: 0x8ad8c8, size: 0.9, size1: 0.3, life: 0.45, speed: 4, up: -14, spread: R * 0.4, stretch: 2 });
        V.emit({ x: ev.x, y: 0.6, z: ev.z, n: 28, frame: F.WISP, color: 0xd8fff0, size: 0.6, life: 0.6, speed: R * 2.4, up: 1, drag: 3, stretch: 2 });
        r.shake = Math.max(r.shake, 0.4);
        return true;
      }
      if (ev.kind === 'kestrel') { burstOfAir(V, { x: ev.x, z: ev.z, radius: ev.radius || 4, up: 1.2 }); r.shake = Math.max(r.shake, 0.3); return true; } // (2.37.0)
      if (ev.kind === 'shieldslam') return false; // (2.80.0) shieldfx.js
      if (ev.kind === 'skyfall' && !ev.seraph) { V.impact({ x: ev.x, z: ev.z, radius: ev.radius || 4, color: 0xbfe6ff, color2: 0x5a8aff, kind: 'crack' }); r.shake = Math.max(r.shake, 0.45); return false; }
      return false;
    case 'spinTick': {
      const berserk = r.heroSpec === 'berserker';
      V.arc({ x: ev.x, z: ev.z, dir: Math.random() * 6, range: ev.radius, angle: Math.PI * 1.6, color: ev.fire ? 0xffa040 : berserk ? 0xff4a3a : 0xe8f4ff, color2: ev.fire ? 0xff2a08 : berserk ? 0x5a0008 : 0x7ab8ff, dur: 0.26, width: 0.35, tail: 0.9, glowParts: false });
      if (ev.fire) V.emit({ x: ev.x, y: 0.6, z: ev.z, n: 8, frame: F.FLAME, color: 0xffb040, color2: 0xff2a08, size: 0.8, size1: 0.2, life: 0.5, spread: ev.radius * 0.7, up: 2 });
      return true;
    }
    case 'spinFed':
    case 'spinPrimed':
      V.ring({ x: ev.x, z: ev.z, r0: 0.4, r1: 3, color: 0xff2a2a, dur: 0.35, flat: false });
      V.emit({ x: ev.x, y: 1.2, z: ev.z, n: 14, frame: F.DOT, color: 0xff3a3a, size: 0.18, life: 0.6, speed: 5, up: 3, grav: 8 });
      return true;
    case 'strike': {
      // (1.14) an enemy's blow landing: a real slash, a shockwave, the ground cracking, a beam of force
      if (ev.ally) return false;
      const v = r.views && r.views.get(ev.id);
      if (v) v.strikeT = 0.25;
      const col = ev.parryable ? 0xffe8c0 : 0xff3a2a;
      const tint = r.fxColorOf ? r.fxColorOf(ev.fx) : null;
      const c2 = tint || (ev.parryable ? 0xc08020 : 0x6a0008);
      if (ev.shape === 'arc') {
        V.arc({ x: ev.x, z: ev.z, dir: ev.dir, range: ev.range, angle: ev.angle, color: tint && !ev.parryable ? tint : col, color2: c2, dur: 0.3, width: 0.5, flip: (r.swingFlip = !r.swingFlip) });
        V.emit({ x: ev.x + Math.cos(ev.dir) * ev.range * 0.7, y: 0.4, z: ev.z + Math.sin(ev.dir) * ev.range * 0.7, n: 6, frame: F.SMOKE, smoke: true, color: 0x6a5a4a, alpha: 0.4, size: 0.9, size1: 1.8, life: 0.6, speed: 2, drag: 3 });
      } else if (ev.shape === 'ring') {
        V.ring({ x: ev.x, z: ev.z, r0: ev.inner, r1: ev.radius * 1.15, color: tint || col, dur: 0.45, thick: 0.14 });
        V.decal({ x: ev.x, z: ev.z, kind: 'crack', size: ev.radius * 2.2, color: tint || 0x3a1010, dur: 1.6, alpha: 0.6, additive: false });
        for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2, rr = (ev.inner + ev.radius) / 2; V.emit({ x: ev.x + Math.cos(a) * rr, y: 0.3, z: ev.z + Math.sin(a) * rr, n: 2, frame: F.SMOKE, smoke: true, color: 0x7a6a5a, alpha: 0.5, size: 0.8, size1: 1.6, life: 0.7, up: 2.5, speed: 1.5 }); }
        r.shake = Math.max(r.shake, 0.35);
      } else if (ev.shape === 'beam') {
        const ex = ev.x + Math.cos(ev.dir) * ev.length, ez = ev.z + Math.sin(ev.dir) * ev.length;
        const rb = V.ribbon({ n: 2, width: (ev.width || 2) * 0.6, color: 0xffffff, color2: tint || col, alpha: 1.6, taper: false, flat: true });
        rb.push(ex, V.h(ex, ez) + 0.25, ez); rb.push(ev.x, V.h(ev.x, ev.z) + 0.25, ev.z);
        let t = 0;
        V.items.push({ update: (dt) => { t += dt; rb.mat.uniforms.uA.value = 1.6 * (1 - t / 0.45); rb.draw(t); if (t < 0.45) return true; rb.dispose(); return false; } });
        for (let i = 0; i < 12; i++) { const k = (i + 0.5) / 12 * ev.length; V.emit({ x: ev.x + Math.cos(ev.dir) * k, y: 0.4, z: ev.z + Math.sin(ev.dir) * k, n: 2, frame: F.SPARK, color: tint || col, size: 0.3, life: 0.5, up: 6, stretch: 2, drag: 1 }); }
        r.shake = Math.max(r.shake, 0.3);
      } else if (ev.shape === 'circle') {
        V.impact({ x: ev.x, z: ev.z, radius: ev.radius, color: tint || col, color2: tint || 0x5a1010, kind: 'crack' });
        r.shake = Math.max(r.shake, ev.radius > 5 ? 0.6 : 0.3);
      } else return false;
      return true;
    }
    case 'formOn':
      formBurst(r, ev, true);
      return true;
    case 'chargeStart': {
      // (1.16.19) a Wyrmshot drawn: she draws the bow back, slowly, and holds it
      const def = world.kit && world.kit[ev.slot];
      const an = ev.ally ? r.allyAnim && r.allyAnim(ev.hero) : r.heroAnim;
      if (def && def.type === 'wyrmshot' && an) an.move = 'drawHold';
      return false;
    }
    case 'borrowed':
      // (1.16.13) the Blood Pact taken up: the same blood sigil as the Crimson Fiend's rises over you
      if (ev.spec === 'berserker' && !ev.ally && r.hero) V.bloodOath({ x: r.hero.group.position.x, z: r.hero.group.position.z, follow: () => r.hero && r.hero.group.position }); // (2.51.3)
      return false;
    case 'formOff':
      formBurst(r, ev, false);
      return true;
    case 'shadowSink':
      V.inkPool({ x: ev.x, z: ev.z, dur: (ev.dur || 0.3) + 3.4, radius: 1.5, follow: ev.ally ? null : () => r.hero && r.hero.group.position });
      r.sinkAt = performance.now();
      return true;
    case 'shadowRise':
      V.inkPool({ x: ev.x, z: ev.z, dur: 0.9, radius: 1.4 });
      V.emit({ x: ev.x, y: 1, z: ev.z, n: 20, frame: F.WISP, color: ev.kind === 'assassin' ? 0xc070ff : 0xb8c8ff, size: 0.6, life: 0.7, speed: 4, up: 4, stretch: 1.5 });
      return true;
    case 'whiteoutCut': {
      // (1.16.17) an Iai cut: she is drawn through the line in a streak of white, and a heartbeat later the cut itself
      // opens along all of it, a long flat blade of light, with ice thrown up where it ran
      const dir = ev.dir, len = ev.len || 18;
      const mx = (ev.x + ev.ex) / 2, mz = (ev.z + ev.ez) / 2;
      // her sword moves with every cut: a lunge, then a great cleave, by turns
      const an = ev.ally ? r.allyAnim && r.allyAnim(ev.hero) : r.heroAnim;
      if (an) an.move = ev.n % 2 ? 'dash' : 'cone';
      const rb = V.ribbon({ n: 8, width: 0.7, color: 0xffffff, color2: 0x5ab8ff, alpha: 1.6 });
      for (let i = 0; i <= 6; i++) { const k = i / 6, px = ev.x + (ev.ex - ev.x) * k, pz = ev.z + (ev.ez - ev.z) * k; rb.push(px, 1.1 + V.h(px, pz), pz); }
      let t = 0;
      V.items.push({ update: (dt) => { t += dt; rb.mat.uniforms.uA.value = 1.6 * (1 - t / 0.35); rb.draw(t); if (t < 0.35) return true; rb.dispose(); return false; } });
      if (r.afterimage) r.afterimage(ev.x, ev.z, dir);
      V.later(0.07, () => {
        // the cut: a wide flat crescent the length of the line, and a thin white seam along it
        const seam = V.ribbon({ n: 8, width: 0.28, color: 0xffffff, color2: 0xbfeaff, alpha: 2 });
        for (let i = 0; i <= 6; i++) { const k = i / 6, px = ev.x + (ev.ex - ev.x) * k, pz = ev.z + (ev.ez - ev.z) * k; seam.push(px, 1.15 + V.h(px, pz), pz); }
        let st = 0;
        V.items.push({ update: (dt) => { st += dt; seam.mat.uniforms.uA.value = 2 * (1 - st / 0.3); seam.draw(st); if (st < 0.3) return true; seam.dispose(); return false; } });
        V.arc({ x: mx, z: mz, y: 1.15, dir: dir + Math.PI / 2, range: 2.6, angle: 2.8, color: 0xffffff, color2: 0x7ad0ff, dur: 0.22, width: 0.25, glowParts: false });
        V.iceSpikes({ x: ev.x + Math.cos(dir) * 1.5, z: ev.z + Math.sin(dir) * 1.5, to: { x: ev.ex, z: ev.ez }, n: 16, dur: 0.8 });
        for (let i = 1; i <= 6; i++) V.emit({ x: ev.x + (ev.ex - ev.x) * i / 6, y: 0.7, z: ev.z + (ev.ez - ev.z) * i / 6, n: 4, frame: F.SNOW, color: 0xffffff, size: 0.28, life: 0.7, speed: 5, up: 4, drag: 2 });
        V.emit({ x: mx, y: 1.2, z: mz, n: 1, frame: F.GLOW, color: 0xdff6ff, size: 5, size1: 8, life: 0.2, always: true });
        r.shake = Math.max(r.shake, ev.last ? 0.6 : 0.28);
      });
      return true;
    }
    case 'reapEcho': {
      // (1.16.23) the Reaper's swing, resonating: rings of violet ripple out along the air to the enemy, and a ghost
      // of the scythe cuts it where it stands
      const d = Math.hypot(ev.x - ev.fx, ev.z - ev.fz) || 1;
      for (let i = 1; i <= 3; i++) {
        const k = i / 4;
        V.later(k * 0.08, () => V.ring({ x: ev.fx + (ev.x - ev.fx) * k, z: ev.fz + (ev.z - ev.fz) * k, y: 1.1, r0: 0.3, r1: 1.2, color: 0xb070ff, dur: 0.22, thick: 0.12, flat: false }));
      }
      V.later(0.1, () => {
        V.arc({ x: ev.x - Math.cos(ev.dir) * 1.4, z: ev.z - Math.sin(ev.dir) * 1.4, y: 1.1, dir: ev.dir, range: 2.6, angle: 2.0, color: 0xd8a0ff, color2: 0x400030, dur: 0.24, width: 0.4, flip: (r.echoFlip = !r.echoFlip), glowParts: false });
        V.ring({ x: ev.x, z: ev.z, r0: 0.4, r1: 2.2, color: 0x9a5cff, dur: 0.3, thick: 0.1 });
        V.emit({ x: ev.x, y: 1.2, z: ev.z, n: 6, frame: F.WISP, color: 0xd8b0ff, color2: 0x5a2a9a, size: 0.4, life: 0.4, speed: 2, up: 1.2 });
      });
      void d;
      return true;
    }
    case 'whiteoutFull':
      // (1.16.13) Whiteout is ready: a cold flash round her
      V.ring({ x: ev.x, z: ev.z, r0: 0.6, r1: 3.2, color: 0xffffff, dur: 0.5, thick: 0.18 });
      V.emit({ x: ev.x, y: 1.4, z: ev.z, n: 22, frame: F.STAR, color: 0xffffff, color2: 0x8ad0ff, size: 0.3, life: 0.7, speed: 5, up: 3, drag: 2 });
      return true;
    case 'requiemCut': {
      // a violet afterimage streaks in and cuts
      const dir = Math.atan2(ev.z - ev.tz, ev.x - ev.tx);
      V.arc({ x: ev.x, z: ev.z, y: 1.1, dir: dir + Math.PI, range: 2.6, angle: 1.6, color: ev.last ? 0xff3a6a : 0xd080ff, color2: 0x30001a, dur: 0.3, width: 0.35, tilt: (ev.n % 2 ? 1 : -1) * 0.9 });
      const rb = V.ribbon({ n: 6, width: 0.5, color: 0xc070ff, color2: 0x200030, alpha: 1.4 });
      rb.push(ev.fx, 1.1 + V.h(ev.fx, ev.fz), ev.fz); rb.push(ev.tx, 1.1 + V.h(ev.tx, ev.tz), ev.tz);
      let t = 0;
      V.items.push({ update: (dt) => { t += dt; rb.mat.uniforms.uA.value = 1.4 * (1 - t / 0.25); rb.draw(t); if (t < 0.25) return true; rb.dispose(); return false; } });
      if (r.afterimage) r.afterimage(ev.tx, ev.tz, Math.atan2(ev.z - ev.tz, ev.x - ev.tx));
      V.emit({ x: ev.x, y: 1.2, z: ev.z, n: ev.last ? 30 : 14, frame: F.SPARK, color: 0xf0d0ff, color2: 0xff3a6a, size: 0.3, life: 0.4, speed: 10, up: 3, stretch: 2, drag: 3 });
      r.shake = Math.max(r.shake, ev.last ? 0.5 : 0.25);
      return true;
    }
    case 'wyrmmark':
      { const e = world.enemies && world.enemies.find((o) => o.id === ev.id); V.decal({ x: ev.x, z: ev.z, kind: 'sun', size: 1.5 + ev.n * 0.35, color: 0xffc23a, dur: 0.7, spin: 3, alpha: 0.55, follow: e ? () => (e.dead ? null : e) : null }); } // (28 Dec) under its feet as it walks, smaller and shorter: her dragon marks a whole line at once
      V.emit({ x: ev.x, y: 2.6, z: ev.z, n: 6 * ev.n, frame: F.STAR, color: 0xffd27a, size: 0.3, life: 0.8, speed: 1.5, up: 1, spread: 0.4 });
      return true;
    case 'mark':
      if (ev.kind === 'gaze') {
        // (1.16.4) Dragon's Gaze: the dragon's eye over the one it is fixed on
        const e = world.enemies && world.enemies.find((o) => o.id === ev.id);
        V.decal({ x: ev.x, z: ev.z, kind: 'sun', size: 3.6, color: 0xffb040, dur: ev.dur || 8, spin: 1.2, alpha: 0.85, follow: e ? () => (e.dead ? null : e) : null });
        return true;
      }
      if (ev.kind === 'shadowmark') {
        const e = world.enemies && world.enemies.find((o) => o.id === ev.id);
        V.decal({ x: ev.x, z: ev.z, kind: 'sigil', size: 3, color: 0xb8a0ff, dur: 3.4, spin: 0.8, alpha: 0.85, follow: e ? () => (e.dead ? null : e) : null });
        return true;
      }
      return false;
    case 'markPop':
      V.ring({ x: ev.x, z: ev.z, r0: 0.4, r1: 4, color: 0xb8a0ff, dur: 0.5, thick: 0.15 });
      V.emit({ x: ev.x, y: 1.4, z: ev.z, n: 30, frame: F.STAR, color: 0xffffff, color2: 0x8a6aff, size: 0.35, life: 0.7, speed: 9, up: 3, drag: 2 });
      r.shake = Math.max(r.shake, 0.4);
      return false;
    case 'fireLine':
      V.fireLine({ pts: ev.pts, life: ev.life || 5, width: ev.width || 1.5 });
      return true;
    case 'drawLine': {
      const [a, b] = ev.pts;
      if (a && b) V.emit({ x: b.x, y: V.h(b.x, b.z) + 0.3, z: b.z, n: 3, frame: F.FLAME, color: 0xffd060, color2: 0xff3a08, size: 0.6, size1: 0.2, life: 0.4, up: 1.5, always: true });
      return true;
    }
    case 'fissure': {
      // (1.16.6) Rimestep's fissure: the ground cracks open with cold light, frost creeping out, then it bursts
      const R = ev.radius || 3.8, d = ev.delay || 1.1;
      V.decal({ x: ev.x, z: ev.z, kind: 'crack', size: R * 1.6, color: 0x9ad8ff, dur: d + 0.25, fadeIn: 0.25, alpha: 0.9, grow: 1.25 });
      V.decal({ x: ev.x, z: ev.z, kind: 'frost', size: R * 2, color: 0xbfeaff, dur: d + 0.4, fadeIn: 0.5, alpha: 0.55 });
      V.emit({ x: ev.x, y: 0.4, z: ev.z, n: 10, frame: F.SNOW, color: 0xffffff, size: 0.2, life: d, spread: R * 0.4, up: 1.2 });
      V.later(d * 0.6, () => V.emit({ x: ev.x, y: 0.3, z: ev.z, n: 1, frame: F.GLOW, color: 0x8ad0ff, size: R * 1.8, size1: R * 2.4, life: d * 0.4, always: true }));
      return true;
    }
    case 'iceDouble':
      if (r.afterimage) r.afterimage(ev.x, ev.z, ev.facing || 0);
      V.decal({ x: ev.x, z: ev.z, kind: 'frost', size: 2.4, color: 0x9ad8ff, dur: (ev.delay || 1) + 0.3, alpha: 0.7 });
      V.emit({ x: ev.x, y: 1, z: ev.z, n: 12, frame: F.SNOW, color: 0xffffff, size: 0.2, life: ev.delay || 1, spread: 0.6, swirl: 4, cx: ev.x, cz: ev.z });
      return true;
    case 'decoyBurst':
      V.iceSpikes({ x: ev.x, z: ev.z, radius: ev.radius || 3.8, n: 12 });
      V.ring({ x: ev.x, z: ev.z, r0: 0.4, r1: (ev.radius || 3.8) * 1.1, color: 0xbfeaff, dur: 0.4 });
      V.emit({ x: ev.x, y: 1, z: ev.z, n: 24, frame: F.SHARD, color: 0xeaffff, size: 0.3, life: 0.7, speed: 8, up: 4, grav: 10 });
      return true;
    case 'riposte':
      V.arc({ x: ev.x, z: ev.z, dir: Math.random() * 6, range: ev.radius || 5, angle: Math.PI * 2, color: 0xffffff, color2: 0x5ab8ff, dur: 0.45, width: 0.5, tail: 1 });
      V.iceSpikes({ x: ev.x, z: ev.z, radius: ev.radius || 5, n: 14 });
      r.shake = Math.max(r.shake, 0.45);
      return true;
    case 'frostShatter':
      V.emit({ x: ev.x, y: 1.2, z: ev.z, n: 18, frame: F.SHARD, color: 0xeaffff, color2: 0x7ad0ff, size: 0.3, life: 0.7, speed: 7, up: 4, grav: 10, spin: 8 });
      V.ring({ x: ev.x, z: ev.z, r0: 0.3, r1: ev.radius || 3, color: 0xbfeaff, dur: 0.35 });
      return false;
    case 'wingBurst': {
      // (1.16) Wingbeat lands: the wind of the wings throws fire outward in a ring
      const R = ev.radius || 6;
      V.ring({ x: ev.x, z: ev.z, r0: 0.6, r1: R * 1.1, color: 0xffc060, dur: 0.45, thick: 0.2 });
      for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; V.emit({ x: ev.x + Math.cos(a), y: 0.9, z: ev.z + Math.sin(a), n: 2, frame: F.FLAME, color: 0xffd060, color2: 0xff2a08, size: 0.9, size1: 0.2, life: 0.5, vx: Math.cos(a) * R * 2.2, vz: Math.sin(a) * R * 2.2, drag: 2, stretch: 1.2 }); }
      V.emit({ x: ev.x, y: 1.4, z: ev.z, n: 1, frame: F.GLOW, color: 0xffd060, size: R * 1.2, size1: R * 1.8, life: 0.25, always: true });
      V.wings && V.wings({ anchor: () => ({ x: ev.x, y: 1.6, z: ev.z }), alive: (() => { let t = 0; return (dt) => (t += dt || 0.016) < 0.5; })(), scale: 1.4 });
      r.shake = Math.max(r.shake, 0.35);
      return true;
    }
    case 'featherBurst':
      // (1.16) a Sunfeather bursts on its enemy
      V.emit({ x: ev.x, y: 1.1, z: ev.z, n: 1, frame: F.GLOW, color: 0xffc060, size: (ev.radius || 2.5) * 1.4, size1: (ev.radius || 2.5) * 2, life: 0.18, always: true });
      V.emit({ x: ev.x, y: 1, z: ev.z, n: 8, frame: F.FLAME, color: 0xffd060, color2: 0xff2a08, size: 0.7, size1: 0.1, life: 0.45, speed: 5, up: 2 });
      V.emit({ x: ev.x, y: 1, z: ev.z, n: 3, frame: F.FEATHER, color: 0xffd060, color2: 0xff3a08, size: 0.4, life: 0.8, speed: 4, up: 3, grav: 4, spin: 5 });
      return true;
    case 'kindleBurst':
      // (1.16.4) a great dragon bursts over everything round what it struck
      V.impact({ x: ev.x, z: ev.z, radius: ev.radius || 4, color: 0xffc060, color2: 0xff3a08 });
      r.shake = Math.max(r.shake, 0.3);
      return true;
    case 'zeroFall': {
      // (1.16.6) the ice falls on everything: a white flash, a ring of winter racing out, a spear of ice on each enemy
      const R = ev.radius || 34;
      V.ring({ x: ev.x, z: ev.z, r0: 1, r1: R, color: 0xeaffff, dur: 0.7, thick: 0.05 });
      V.ring({ x: ev.x, z: ev.z, r0: 0.5, r1: R * 0.6, color: 0x7ad0ff, dur: 0.5, thick: 0.1 });
      V.emit({ x: ev.x, y: 4, z: ev.z, n: 1, frame: F.GLOW, color: 0xffffff, size: R * 1.2, size1: R * 1.6, life: 0.35, always: true });
      V.decal({ x: ev.x, z: ev.z, kind: 'frost', size: R * 1.6, color: 0xbfeaff, dur: 3, alpha: 0.6, fadeIn: 0.1 });
      (ev.pts || []).forEach(([px, pz], i) => {
        V.later(0.02 * (i % 10), () => {
          V.emit({ x: px, y: 14, z: pz, n: 1, frame: F.SPARK, color: 0xffffff, color2: 0x7ad0ff, size: 1.2, life: 0.18, vx: 0, vz: 0, up: -70, stretch: 7, always: true });
          V.iceSpikes({ x: px, z: pz, radius: 2.2, n: 7, dur: 1.4 });
          V.emit({ x: px, y: 1, z: pz, n: 10, frame: F.SHARD, color: 0xeaffff, size: 0.3, life: 0.7, speed: 7, up: 4, grav: 10 });
        });
      });
      for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2, rr = R * (0.3 + Math.random() * 0.6); V.iceSpikes({ x: ev.x + Math.cos(a) * rr, z: ev.z + Math.sin(a) * rr, radius: 2.5, n: 6, dur: 1.4 }); }
      r.shake = Math.max(r.shake, 0.85);
      return true;
    }
    case 'sweetSpot':
      // (1.16) the sweet spot: a bright star where the blow caught it right
      V.emit({ x: ev.x, y: 1.4, z: ev.z, n: 1, frame: F.STAR, color: 0xffffff, color2: 0xffd36a, size: 1.4, size1: 0.2, life: 0.35, always: true });
      V.emit({ x: ev.x, y: 1.4, z: ev.z, n: 10, frame: F.SPARK, color: 0xfff4c8, size: 0.25, life: 0.4, speed: 7, stretch: 1.5 });
      return true;
    case 'galeFull':
      V.ring({ x: ev.x, z: ev.z, r0: 0.4, r1: 3.5, color: 0xc8ffe8, dur: 0.5 });
      V.emit({ x: ev.x, y: 1.2, z: ev.z, n: 24, frame: F.LEAF, color: 0xc8ffe8, size: 0.25, life: 0.9, swirl: 7, cx: ev.x, cz: ev.z, spread: 1.5, up: 1.5 });
      return true;
    case 'shadowSwap':
      V.inkPool({ x: ev.x, z: ev.z, dur: 0.6, radius: 1 });
      V.inkPool({ x: ev.fx, z: ev.fz, dur: 0.6, radius: 1 });
      return false;
    case 'reflect':
      V.emit({ x: ev.x, y: 1.2, z: ev.z, n: 8, frame: F.SNOW, color: 0xeaffff, size: 0.25, life: 0.4, speed: 5, stretch: 1 });
      return false;
  }
  return false;
}

/** Becoming the form (or leaving it): a burst in the form's own colours, and what it wears. */
function formBurst(r, ev, on) {
  const V = r.vfx;
  const x = ev.x, z = ev.z;
  const look = {
    berserker: [0xff3a2a, 0x400000, F.FLAME], bulwark: [0xffe08a, 0xc08020, F.STAR], sharpshooter: [0xffc23a, 0xff6a10, F.STAR], windrunner: [0xc8ffe8, 0x40c890, F.LEAF],
    assassin: [0xc070ff, 0xff2a5a, F.WISP], shadowdancer: [0xd8e4ff, 0x5a4adf, F.STAR], pyromancer: [0xffb040, 0xff2a08, F.FEATHER], frostbinder: [0xeaffff, 0x5ab8ff, F.PETAL],
    samurai: [0xf0f6ff, 0x4a78d8, F.PETAL], grovekeeper: [0xe0ffa0, 0x4a9a3a, F.LEAF], whalesinger: [0xd8f8ff, 0x3aa8d8, F.DOT], soulstitcher: [0xffc0cc, 0xc03058, F.WISP], dawnwing: [0xfff0b8, 0xffa830, F.FEATHER], leymage: [0xd8c0ff, 0x7a4ae0, F.RUNE], corsair: [0xb8ffe8, 0x2a9a80, F.WISP], // (2.45.0) the four who came later shared one white burst
  }[ev.spec] || [0xffffff, 0x8888ff, F.STAR];
  const [c1, c2, part] = look;
  V.ring({ x, z, r0: 0.5, r1: on ? 6 : 3, color: c1, dur: 0.6, thick: 0.14 });
  V.emit({ x, y: 1.2, z, n: on ? 40 : 16, frame: part, color: c1, color2: c2, size: 0.4, life: 1, speed: on ? 9 : 4, up: 4, drag: 2, spin: 5 });
  V.emit({ x, y: 1.3, z, n: 1, frame: F.GLOW, color: c1, size: 3, size1: on ? 8 : 4, life: 0.35, always: true });
  if (!on) return;
  V.decal({ x, z, kind: 'rune', size: 5.4, color: new THREE.Color(c1).lerp(new THREE.Color(c2), 0.45).getHex(), dur: 1.4, spin: 2, alpha: 0.55 }); // (2.45.0) in its own colour, and less of it: on bright sand it was a white plate
  r.shake = Math.max(r.shake, 0.45);
  const follow = () => r.hero && r.hero.group.position;
  if (ev.spec === 'berserker') {
    V.bloodOath({ x, z, follow: ev.ally ? null : follow, big: true }); // (2.51.3) it was a demon's face over his head
  }
  if (ev.spec === 'pyromancer') {
    if (!(r.phoenix && r.phoenix.ready)) V.wings({ anchor: () => { const p = r.hero && r.hero.group.position; return p ? { x: p.x, y: p.y + 1.25, z: p.z, rot: r.hero.group.rotation.y + (r.heroTurn || 0) } : null; }, alive: () => !!(r.formNow === 'pyromancer') && !r.phoenixOn }); // (1.16) until the Phoenix's body has come
  }
  if (ev.spec === 'sharpshooter') V.dragon({ x: x - 6, z: z - 4, tx: x + 6, tz: z + 4, speed: 30, scale: 0.8, sway: 2, len: 30 });
  void follow;
}

/**
 * (1.24) The advanced subclasses' effects (world.js jobOnHit, runJobDelayed, wildfire, shatterFrost).
 */
function jobFx(r, ev) {
  if (job3Fx(r, ev)) return; // (1.74.38) Job Advancement v3 (render/job3fx.js)
  const V = r.vfx, x = ev.x, z = ev.z;
  switch (ev.kind) {
    case 'pillarCall':
      // where a pillar of light is about to fall: a gold sigil, closing
      V.decal({ x, z, kind: 'sigil', size: 3.2, color: 0xffd060, dur: 0.4, spin: 4, alpha: 0.8 });
      return;
    case 'pillar': {
      // Pillars of Dawn: a pillar of light from the sky
      r.flash(r.geo('jobBeam', () => new THREE.CylinderGeometry(0.9, 1.2, 24, 16, 1, true).translate(0, 12, 0)), { x, z, y: 0, color: 0xffe08a, dur: 0.55, opacity: 0.9 });
      r.flash(r.geo('jobBeamCore', () => new THREE.CylinderGeometry(0.3, 0.4, 24, 10, 1, true).translate(0, 12, 0)), { x, z, y: 0, color: 0xffffff, dur: 0.35, opacity: 1 });
      V.ring({ x, z, r0: 0.4, r1: 3.2, color: 0xffd060, dur: 0.4, thick: 0.1 });
      V.emit({ x, y: 0.6, z, n: 18, frame: F.STAR, color: 0xffffff, color2: 0xffc23a, size: 0.35, life: 0.6, speed: 6, up: 5, drag: 2 });
      return;
    }
    case 'squall': {
      // Squall: a whirlwind running out ahead, leaves and light spun up in it
      const L = ev.len || 16, a = ev.dir || 0;
      let t = 0;
      const T = 0.45;
      V.items.push({ update: (dt) => {
        t += dt;
        const k = Math.min(1, t / T), cx = x + Math.cos(a) * L * k, cz = z + Math.sin(a) * L * k;
        for (let i = 0; i < 8; i++) {
          const ang = Math.random() * Math.PI * 2, y = 0.2 + Math.random() * 3.4, rr = 0.3 + y * 0.4;
          V.emit({ x: cx + Math.cos(ang) * rr, y, z: cz + Math.sin(ang) * rr, n: 1, frame: i % 3 ? F.WISP : F.LEAF, color: 0xe8fff6, color2: 0x6affc8, size: 0.7, life: 0.4, speed: 1, spin: 6, always: true });
        }
        if (t >= T) V.ring({ x: cx, z: cz, r0: 0.4, r1: 2.6, color: 0x9affd8, dur: 0.35 });
        return t < T;
      } });
      V.ring({ x, z, r0: 0.3, r1: 1.8, color: 0x9affd8, dur: 0.3 });
      return;
    }
    case 'twinFang': {
      // Twin Fang: a shadow of you strikes from the far side
      const a = (ev.dir || 0) + Math.PI;
      V.inkPool({ x: x + Math.cos(ev.dir || 0) * 1.2, z: z + Math.sin(ev.dir || 0) * 1.2, dur: 0.5, radius: 0.8 });
      V.arc({ x: x + Math.cos(ev.dir || 0) * 1.4, z: z + Math.sin(ev.dir || 0) * 1.4, dir: a, range: 2.4, angle: 1.6, color: 0xe0a0ff, color2: 0x2a0838, dur: 0.25, width: 0.35 });
      V.emit({ x, y: 1.1, z, n: 12, frame: F.SPARK, color: 0xffd0ff, color2: 0x8a2aa0, size: 0.25, life: 0.3, speed: 6, up: 1, drag: 3 });
      return;
    }
    case 'deathMark':
      // Last Verse: the Death Mark, a violet sigil turning on it
      V.decal({ x, z, kind: 'sigil', size: 3.6, color: 0xc070ff, dur: 0.9, spin: -3, alpha: 0.9 });
      return;
    case 'deathBurst':
      V.ring({ x, z, r0: 0.3, r1: 3.4, color: 0xe0a0ff, dur: 0.35, thick: 0.14 });
      V.emit({ x, y: 1.1, z, n: 26, frame: F.SPARK, color: 0xffd0ff, color2: 0x6a1a8a, size: 0.3, life: 0.45, speed: 8, up: 2, drag: 2 });
      V.emit({ x, y: 1.1, z, n: 1, frame: F.GLOW, color: 0xb060ff, size: 5, life: 0.2, always: true });
      r.shake = Math.max(r.shake, 0.2);
      return;
    case 'starfall': {
      // Starfall: the kunai bursts, three shards of starglass flying out to where they strike
      V.emit({ x, y: 1.1, z, n: 14, frame: F.STAR, color: 0xffffff, color2: 0x9a6cff, size: 0.45, life: 0.4, speed: 6, drag: 3 });
      V.emit({ x, y: 1.1, z, n: 1, frame: F.GLOW, color: 0xffd0d8, size: 3, life: 0.15, always: true });
      for (const [px, pz] of ev.pts || []) {
        let t = 0;
        V.items.push({ update: (dt) => {
          t += dt;
          const k = Math.min(1, t / 0.16);
          V.emit({ x: x + (px - x) * k, y: 1.1 + Math.sin(k * Math.PI) * 1.2, z: z + (pz - z) * k, n: 2, frame: F.STAR, color: 0xfff0f4, color2: 0x9a6cff, size: 0.6, size1: 0.2, life: 0.18, always: true });
          if (k >= 1) { V.emit({ x: px, y: 1, z: pz, n: 8, frame: F.SPARK, color: 0xd8c4ff, color2: 0x9a6cff, size: 0.3, life: 0.3, speed: 5 }); V.emit({ x: px, y: 1, z: pz, n: 1, frame: F.GLOW, color: 0xff6a7a, size: 2.2, life: 0.15, always: true }); return false; }
          return true;
        } });
      }
      return;
    }
    case 'sunderWave':
      // Sunder Wave: Cleave's cone again, rolling out in gold (a sheet of light along the ground, and the arc over it)
      // (1.74.21) a second sweep of the blade, the other way, in paler gold: the same trail of light as Cleave (no fan
      // on the ground, no burst of stars, nothing drawn)
      r.swingFlip = !r.swingFlip;
      bladeTrail(V, { x, z, y: 0.95, dir: ev.dir, range: ev.range, angle: ev.angle, turn: r.swingFlip ? -1 : 1, c1: 0xfff2c8, c2: 0xd08a20, heavy: 1, sweep: 0.08 });
      r.shake = Math.max(r.shake, 0.18);
      return;
    case 'dawnRing':
      // Dawnbreak: the ring of light Whirlwind leaves, filling in
      V.decal({ x, z, kind: 'rune', size: (ev.r || 4) * 2, color: (ev.r || 4) > 7 ? 0x9a6a20 : 0xc99a40, dur: 0.55, alpha: (ev.r || 4) > 7 ? 0.35 : 0.5, spin: 1.5 }); // (2.80.0) Dawnquake's is 11 m: it was a yellow floor
      V.ring({ x, z, r0: ev.r || 4, r1: (ev.r || 4) * 0.98, color: 0xfff0b0, dur: 0.5, thick: 0.08 });
      return;
    case 'dawnBurst':
      V.ring({ x, z, r0: 0.5, r1: (ev.r || 4) * 1.1, color: 0xffdf9a, dur: 0.35, thick: 0.08 });
      V.emit({ x, y: 0.5, z, n: 20, frame: F.STAR, color: 0xffffff, color2: 0xffc040, size: 0.35, life: 0.5, speed: (ev.r || 4) * 2, up: 2, drag: 2 });
      r.shake = Math.max(r.shake, 0.15);
      return;
    case 'wildfire':
      // Wildfire: the fire at its height bursts out of it
      V.ring({ x, z, r0: 0.4, r1: ev.r || 4.5, color: 0xffb040, dur: 0.4, thick: 0.18 });
      V.decal({ x, z, kind: 'scorch', size: (ev.r || 4.5) * 2, color: 0x401008, dur: 2, alpha: 0.5, additive: false });
      for (let i = 0; i < 24; i++) {
        const a = (i / 24) * Math.PI * 2;
        V.emit({ x: x + Math.cos(a) * 0.6, y: 0.6, z: z + Math.sin(a) * 0.6, n: 1, frame: F.FLAME, color: 0xffe080, color2: 0xff2a08, size: 1.3, size1: 0.2, life: 0.5, speed: (ev.r || 4.5) * 1.8, dir: a, up: 1.5, drag: 1.5, always: true });
      }
      V.emit({ x, y: 1, z, n: 1, frame: F.GLOW, color: 0xffa040, size: 7, life: 0.25, always: true });
      return;
    case 'glacier':
      // Glacial Shatter: a ring of ice spikes breaking out of the ground
      V.iceSpikes({ x, z, radius: ev.r || 4, n: 12, dur: 1.1 });
      V.ring({ x, z, r0: 0.5, r1: (ev.r || 4) * 1.05, color: 0xdff6ff, dur: 0.35, thick: 0.12 });
      return;
  }
}

/**
 * (1.24) An advanced hero's mark: two motes of its job's colour circling slowly at the shoulders, and for the Bloodsworn
 * while Bloodied, the Blood Moon over its head. Called every frame (formAura).
 */
const JOB_COLOR = { berserker: 0xff3a2a, bulwark: 0xffd870, sharpshooter: 0xffc23a, windrunner: 0x9affd8, assassin: 0xd080ff, shadowdancer: 0xff4a5a, pyromancer: 0xffa030, frostbinder: 0xbfeeff, samurai: 0xe8e8f4, grovekeeper: 0x7ad860, whalesinger: 0x6ad8f0, soulstitcher: 0xe05a7a, dawnwing: 0xffd070, leymage: 0x9a8aff, corsair: 0x5ad8b0 };
function jobAura(r, world) {
  const V = r.vfx, p = world.player;
  const spec = p && p.spec && p.job && p.job[p.spec] ? p.spec : null;
  if (!spec || !r.hero || p.dead) return;
  const g = r.hero.group.position, c = JOB_COLOR[spec] || 0xffffff;
  const t = r.time || 0;
  for (let i = 0; i < 2; i++) {
    const a = t * 1.6 + i * Math.PI;
    V.emit({ x: g.x + Math.cos(a) * 0.75, y: g.y + 1.5 + Math.sin(t * 2 + i) * 0.15, z: g.z + Math.sin(a) * 0.75, n: 1, frame: F.GLOW, color: c, size: 0.35, life: 0.06, always: true });
  }
  if (Math.random() < 0.15 * V.quality) V.emit({ x: g.x + rnd(0.5), y: g.y + 0.3, z: g.z + rnd(0.5), n: 1, frame: F.STAR, color: c, size: 0.14, life: 0.9, up: 1.2 });
  if (spec === 'berserker' && p.frenzyOn) {
    // (1.74.38) Oathbreaker: a red moon over you while Crimson Oath burns, growing to its full size at 20 seconds (as the
    // wave turning it off will be); it was Blood Moon's, while Bloodied
    const k = Math.min(1, Math.max(0, (world.time || 0) - (p.j3oathAt ?? world.time)) / 20);
    V.emit({ x: g.x, y: g.y + 3.3, z: g.z, n: 1, frame: F.GLOW, color: 0xff2a1a, size: 0.6 + 1.4 * k + 0.15 * Math.sin(t * 4), life: 0.06, always: true });
    V.emit({ x: g.x, y: g.y + 3.3, z: g.z, n: 1, frame: F.GLOW, color: 0xffb0a0, size: 0.7, life: 0.06, always: true });
    if (Math.random() < 0.3) V.emit({ x: g.x + rnd(0.4), y: g.y + 3.1, z: g.z + rnd(0.4), n: 1, frame: F.EMBER, color: 0xff3a2a, size: 0.14, life: 1.1, up: -1.2, grav: 0.5 });
  }
}

/** While a form lasts: what drifts off the hero (embers, petals, smoke, wind...). Called every frame. */
/** (1.14.2) Dragonfire, held: a gold reticle on the enemy it is pouring into, and its reach round you. */
function holdMarks(r, world) {
  const V = r.vfx, p = world.player, h = p && p.hold;
  const def = h && world.kit && world.kit[h.slot];
  const on = !!(h && h.type === 'stream' && !p.dead);
  const e = on && h.target != null && world.enemies ? world.enemies.find((o) => o.id === h.target && !o.dead) : null;
  const want = e ? e.id : null;
  if (r.holdMark && r.holdMark.id !== want) { r.holdMark.it.end(); r.holdMark = null; }
  if (want != null && !r.holdMark) r.holdMark = { id: want, it: V.decal({ x: e.x, z: e.z, kind: 'sigil', size: 2.2 + (e.radius || 0.6) * 1.6, color: 0xffc23a, dur: 9999, spin: 1.6, alpha: 0.9, follow: () => world.enemies.find((o) => o.id === want && !o.dead) || null }) };
  if (on && !r.holdRing) r.holdRing = V.decal({ x: p.x, z: p.z, kind: 'rune', size: ((def && def.range) || 17) * 2, color: 0xff9a30, dur: 9999, alpha: 0.08, spin: 0.15, follow: () => (r.hero ? r.hero.group.position : null) });
  if (!on && r.holdRing) { r.holdRing.end(); r.holdRing = null; }
  // (1.16) a Whirlwind winding up: a ring at your feet grows to where it will reach, brightening when full
  if (h && h.type === 'charge' && def && def.type === 'wyrmshot' && r.hero && !p.dead) {
    // (1.16.19) a Wyrmshot being drawn, stage by stage: fire spirals in to a point at the bow, more and brighter each
    // stage (gold, orange, crimson, violet, white), a ring round her and a rising chime as each stage is reached, a
    // pip of light over her bow per stage, and the bright Perfect moment after each
    const C = def.charge, t = h.t || 0, step = C.step || C.maxT;
    const stage = Math.min(C.stages || 1, Math.floor(t / step + 1e-6));
    const frac = stage >= (C.stages || 1) ? 1 : (t - stage * step) / step;
    const COLS = [0xffb040, 0xffd060, 0xff8a2a, 0xff3a3a, 0xc070ff, 0xffffff];
    const col = COLS[Math.min(COLS.length - 1, stage + 1)], colNow = COLS[stage];
    const g = r.hero.group.position, a = p.facing || 0;
    const bx = g.x + Math.cos(a) * 1.1, bz = g.z + Math.sin(a) * 1.1, by = 1.4;
    const inPerfect = stage >= 1 && t - stage * step <= C.perfect + 0.1;
    const q = V.quality;
    // the spiral: fire drawn in from a ring that tightens as the stage fills
    const n = Math.round((1 + stage * 1.5) * (0.5 + q));
    for (let i = 0; i < n; i++) {
      const ang = Math.random() * Math.PI * 2, rr = 0.6 + (1 - frac) * (1.4 + stage * 0.3);
      V.emit({ x: bx + Math.cos(ang) * rr, y: by + Math.sin(ang * 1.3) * rr * 0.5, z: bz + Math.sin(ang) * rr, n: 1, frame: i % 3 ? F.FLAME : F.SPARK, color: col, color2: 0xff3a08, size: 0.25 + stage * 0.08, size1: 0.05, life: 0.22, pull: 9 + stage * 2, cx: bx, cz: bz, stretch: i % 3 ? 0 : 2, always: i === 0 });
    }
    // embers rising off her, more each stage
    if (stage > 0 && Math.random() < 0.3 * stage * q) V.emit({ x: g.x + rnd(0.6), y: 0.3, z: g.z + rnd(0.6), n: 1, frame: F.EMBER, color: colNow, size: 0.18, life: 0.9, up: 2.5, speed: 0.3 });
    // the point at the bow
    V.emit({ x: bx, y: by, z: bz, n: 1, frame: F.GLOW, color: inPerfect ? 0xffffff : col, size: 0.9 + stage * 0.55 + frac * 0.5 + (inPerfect ? 2 : 0), life: 0.05, always: true });
    // the stage pips over her bow
    for (let i = 0; i < (C.stages || 1); i++) {
      const lit = i < stage;
      V.emit({ x: g.x + Math.cos(a + Math.PI / 2) * (i - 2) * 0.32, y: 2.7, z: g.z + Math.sin(a + Math.PI / 2) * (i - 2) * 0.32, n: 1, frame: F.DOT, color: lit ? COLS[i + 1] : 0x4a3a30, size: lit ? 0.32 : 0.18, life: 0.05, always: true });
    }
    if (stage < (r.wsStage || 0) || t < 0.05) r.wsStage = 0; // (on the renderer, not the hold: online the hold is new every snapshot)
    if (stage > (r.wsStage || 0)) {
      r.wsStage = stage;
      V.ring({ x: g.x, z: g.z, r0: 0.4, r1: 1.8 + stage * 0.5, color: colNow, dur: 0.3, thick: 0.05 + stage * 0.01 });
      V.emit({ x: bx, y: by, z: bz, n: 10 + stage * 6, frame: F.STAR, color: 0xffffff, color2: colNow, size: 0.3, life: 0.45, speed: 5 + stage, up: 1.5, drag: 3 });
      if (stage >= (C.stages || 1)) V.emit({ x: g.x, y: 1.2, z: g.z, n: 1, frame: F.GLOW, color: 0xffffff, size: 4, size1: 7, life: 0.3, always: true });
      r.shake = Math.max(r.shake, 0.06 + stage * 0.04);
      if (r.onPerfectCue) r.onPerfectCue(stage);
    }
    return;
  }
  if (h && h.type === 'charge' && def && def.charge && r.hero && !p.dead) {
    const k = Math.min(1, (h.t || 0) / def.charge.maxT);
    const R = (def.radius || 4) * ((world.mods && world.mods.wRadius) || 1) * (1 + (def.charge.r1 - 1) * k);
    const g = r.hero.group.position;
    r.chargeTick = (r.chargeTick || 0) + 1;
    if (r.chargeTick % 4 === 0) V.ring({ x: g.x, z: g.z, r0: R * 0.96, r1: R, color: k >= 1 ? 0xfff4c8 : 0xffb83a, dur: 0.2, thick: k >= 1 ? 0.06 : 0.035 });
    if (Math.random() < 0.5) { const a = Math.random() * Math.PI * 2; V.emit({ x: g.x + Math.cos(a) * R, y: 0.4, z: g.z + Math.sin(a) * R, n: 1, frame: F.SPARK, color: 0xffd36a, size: 0.22, life: 0.35, vx: -Math.cos(a) * R * 2, vz: -Math.sin(a) * R * 2, stretch: 2 }); }
  }
}

export function formAura(r, world, dt) {
  const V = r.vfx;
  const p = world.player;
  if (V && p) holdMarks(r, world);
  if (V && p) jobAura(r, world); // (1.24)
  const id = p && p.form && p.form.id;
  r.formNow = id || null;
  if (r.windRing && id !== 'windrunner') { r.windRing.end(); r.windRing = null; } // (1.16)
  if (!V || !id || !r.hero) return;
  const g = r.hero.group.position;
  const q = V.quality;
  if (Math.random() > 0.55 * q) return;
  const at = { x: g.x + rnd(0.5), y: g.y + 0.4 + Math.random() * 1.6, z: g.z + rnd(0.5) };
  switch (id) {
    case 'berserker': V.emit({ ...at, n: 1, frame: F.FLAME, color: 0xff4a2a, color2: 0x300000, size: 0.45, life: 0.6, up: 1.8, grav: -0.5 }); if (Math.random() < 0.3) V.emit({ ...at, n: 1, frame: F.SMOKE, smoke: true, color: 0x1a0606, alpha: 0.5, size: 0.6, size1: 1.2, life: 0.9, up: 1 }); break;
    case 'bulwark': V.emit({ ...at, n: 1, frame: F.STAR, color: 0xffe08a, size: 0.18, life: 0.8, up: 1.2 }); break;
    case 'sharpshooter': V.emit({ ...at, n: 1, frame: F.EMBER, color: 0xffc23a, color2: 0xff6a10, size: 0.16, life: 0.9, up: 1.4, speed: 0.4 }); break;
    case 'windrunner': {
      // (1.16) she is the wind: a living whirlwind where she stands, leaves and light spun up in it
      for (let i = 0; i < 3; i++) {
        const a = Math.random() * Math.PI * 2, rr = 0.4 + Math.random() * 1.4, y = 0.2 + Math.random() * 3.2;
        V.emit({ x: g.x + Math.cos(a) * rr * (0.4 + y * 0.25), y, z: g.z + Math.sin(a) * rr * (0.4 + y * 0.25), n: 1, frame: i === 0 && Math.random() < 0.4 ? F.LEAF : F.WISP, color: 0xd8fff0, color2: 0x6affc8, size: 0.35 + y * 0.12, life: 0.6, swirl: 9, cx: g.x, cz: g.z, up: 2.2, stretch: 1.4, always: i === 0 });
      }
      if (!r.windRing || r.windRing.done) r.windRing = V.decal({ x: g.x, z: g.z, kind: 'rune', size: 5, color: 0x6affc8, dur: 9999, alpha: 0.35, spin: 3, follow: () => (r.hero && world.player.form && world.player.form.id === 'windrunner' ? r.hero.group.position : null) });
      break;
    }
    case 'assassin': V.emit({ ...at, n: 1, frame: F.SMOKE, smoke: true, color: 0x140820, alpha: 0.55, size: 0.5, size1: 1.1, life: 0.9, up: 0.8 }); if (Math.random() < 0.4) V.emit({ ...at, n: 1, frame: F.WISP, color: 0xc070ff, size: 0.3, life: 0.6, up: 1 }); break;
    case 'shadowdancer': V.emit({ ...at, n: 1, frame: F.STAR, color: 0xd8e4ff, size: 0.14, life: 0.9, up: 0.6 }); if (Math.random() < 0.3) V.emit({ ...at, n: 1, frame: F.SMOKE, smoke: true, color: 0x0a0818, alpha: 0.45, size: 0.5, size1: 1, life: 0.8, up: 0.6 }); break;
    case 'pyromancer': {
      // (1.16.5) the Phoenix: fire streaming off its wingtips, embers falling from it
      const tips = r.phoenix && r.phoenix.tips && r.phoenix.tips();
      if (tips) {
        for (const tp of tips) V.emit({ x: tp.x, y: tp.y, z: tp.z, n: 2, frame: F.FLAME, color: 0xffd060, color2: 0xff2a08, size: 0.9, size1: 0.1, life: 0.5, speed: 0.6, up: 0.4, always: true });
        const c = r.phoenix.group.position;
        V.emit({ x: c.x + rnd(1.2), y: c.y - 0.3, z: c.z + rnd(1.2), n: 1, frame: F.EMBER, color: 0xffd27a, color2: 0xff5a10, size: 0.2, life: 0.9, up: -1.2, grav: 2 });
        if (Math.random() < 0.3) V.emit({ x: c.x, y: c.y, z: c.z, n: 1, frame: F.GLOW, color: 0xff8a30, size: 4.5, life: 0.12, always: true });
      } else V.emit({ ...at, n: 1, frame: F.FLAME, color: 0xffc040, color2: 0xff2a08, size: 0.5, life: 0.5, up: 2 });
      break;
    }
    case 'whalesinger': V.emit({ ...at, n: 1, frame: F.DOT, color: 0xe8fbff, color2: 0x4ab8e0, size: 0.16, life: 1.3, up: 0.9, speed: 0.4 }); break;
    case 'soulstitcher': V.emit({ ...at, n: 1, frame: F.WISP, color: 0xffd0d8, color2: 0xd03a5a, size: 0.2, life: 1.2, up: 0.3, speed: 0.6 }); break;
    case 'dawnwing': V.emit({ ...at, n: 1, frame: F.FEATHER, color: 0xfff8e0, color2: 0xffc050, size: 0.22, life: 1.5, up: -0.2, speed: 0.4, spin: 2 }); break;
    case 'frostbinder': V.emit({ ...at, n: 1, frame: Math.random() < 0.5 ? F.PETAL : F.SNOW, color: 0xf0fbff, color2: 0x9ad8ff, size: 0.16, life: 1.4, up: -0.3, speed: 0.4, spin: 3 }); break;
  }
}

/** A shot in flight, drawn as what it is. Returns true to hide the old ball. */
export function shotFx(r, pr, m) {
  const V = r.vfx;
  if (!V) return false;
  const x = m.position.x, y = m.position.y, z = m.position.z;
  // (1.16.4) online a shot comes without its velocity: from where it was a tick ago
  let vx = pr.vx, vz = pr.vz;
  if (!(Number.isFinite(vx) && Number.isFinite(vz)) || (vx === 0 && vz === 0)) {
    const dx = (pr.x ?? 0) - (pr.px ?? pr.x ?? 0), dz = (pr.z ?? 0) - (pr.pz ?? pr.z ?? 0);
    vx = Number.isFinite(dx) ? dx * 60 : 0;
    vz = Number.isFinite(dz) ? dz * 60 : 0;
  }
  const sp = Math.hypot(vx, vz) || 1;
  const q = V.quality;
  const seen = m.userData.seen = (m.userData.seen || 0) + 1;
  if (!pr.kind) {
    // an enemy's shot: a glowing core in its warning colour, white at the heart, a streak behind it, and a wake of
    // what it is made of; a boss's (a big one) bigger, with a ring round it
    const col = m.userData.want || 0xff3030;
    const r = Math.max(0.3, pr.radius || 0.4) * (pr.reflected ? 1.2 : 1);
    V.emit({ x, y, z, n: 1, frame: F.GLOW, color: col, size: r * 4.2, life: 0.05, always: true });
    V.emit({ x, y, z, n: 1, frame: F.DOT, color: 0xffffff, size: r * 1.6, life: 0.05, always: true });
    V.emit({ x, y, z, n: 1, frame: F.SPARK, color: col, size: r * 1.4, life: 0.12, vx: vx * 0.5, vz: vz * 0.5, stretch: 3, always: true });
    if (r > 0.6) V.emit({ x, y, z, n: 1, frame: F.RING, color: col, size: r * 3.6 + Math.sin(seen * 0.5) * 0.3, life: 0.05, always: true });
    if (Math.random() < 0.6 * q) V.emit({ x, y, z, n: 1, frame: m.userData.trailCol ? F.SMOKE : F.EMBER, smoke: false, color: m.userData.trailCol || col, size: r * 0.9, size1: 0.1, life: 0.4, speed: 0.6, up: 0.3, drag: 2 });
    return true;
  }
  switch (pr.kind === 'shot2' ? pr.fx : pr.kind) {
    case 'fragment': // (2.13.3) a burning piece of Meteor rolling out
      V.emit({ x, y: 0.6, z, n: 1, frame: F.GLOW, color: 0xff7a20, size: 2.2, life: 0.05, always: true });
      V.emit({ x, y: 0.6, z, n: 1, frame: F.DOT, color: 0xfff0c0, size: 0.8, life: 0.05, always: true });
      if (Math.random() < 0.8 * q) V.emit({ x, y: 0.5, z, n: 1, frame: F.EMBER, color: 0xff5a10, size: 0.5, life: 0.5, speed: 1.2 });
      if (Math.random() < 0.4 * q) V.emit({ x, y: 0.4, z, n: 1, frame: F.SMOKE, color: 0x3a2a20, size: 1.2, life: 0.7, speed: 0.4 });
      return true;
    case 'arrow':
      V.emit({ x, y, z, n: 1, frame: F.SPARK, color: pr.gale ? 0xc8ffe8 : 0xfff0c0, size: 0.22, life: 0.07, vx: vx * 0.5, vz: vz * 0.5, stretch: 5, always: true });
      return true;
    case 'spark':
      V.emit({ x, y, z, n: 1, frame: F.GLOW, color: pr.ice ? 0x9fe6ff : 0x9fd0ff, size: 0.6, life: 0.06, always: true });
      if (Math.random() < 0.6 * q) V.emit({ x, y, z, n: 1, frame: F.SPARK, color: 0xd8ecff, size: 0.15, life: 0.25, speed: 0.5 });
      return true;
    case 'bolt':
      if (pr.ice) {
        V.emit({ x, y, z, n: 1, frame: F.SHARD, color: 0xeaffff, size: 0.9, life: 0.05, always: true });
        V.emit({ x, y, z, n: 2, frame: F.SNOW, color: 0xbfeaff, size: 0.25, life: 0.4, speed: 1, drag: 2 });
      } else {
        V.emit({ x, y, z, n: 1, frame: F.GLOW, color: 0xffd08a, size: 1.4, life: 0.05, always: true });
        V.emit({ x, y, z, n: 3, frame: F.FLAME, color: 0xffc050, color2: 0xff2a08, size: 0.9, size1: 0.2, life: 0.35, speed: 0.8, vx: -vx * 0.08, vz: -vz * 0.08, up: 0.6, grav: -1 });
      }
      return true;
    case 'orb':
      V.emit({ x, y, z, n: 1, frame: F.GLOW, color: 0xbfeaff, size: 3.2, life: 0.05, always: true });
      V.emit({ x, y, z, n: 1, frame: F.SNOW, color: 0xffffff, size: 1.4, life: 0.05, always: true });
      V.emit({ x, y, z, n: 3, frame: F.SHARD, color: 0xe8fbff, size: 0.25, life: 0.6, speed: 3, swirl: 10, cx: x, cz: z, drag: 1 });
      return true;
    case 'mote':
      V.emit({ x, y, z, n: 1, frame: F.STAR, color: 0xfff3b0, size: 0.6, life: 0.05, always: true });
      if (Math.random() < 0.5) V.emit({ x, y, z, n: 1, frame: F.DOT, color: 0xfff3b0, size: 0.2, life: 0.4 });
      return true;
    case 'kunai':
      V.emit({ x, y, z, n: 1, frame: F.SPARK, color: 0xe4d6ff, size: 0.18, life: 0.08, vx: vx * 0.4, vz: vz * 0.4, stretch: 4, always: true });
      if (pr.kind === 'shot2') {
          m.rotation.set(0, Math.atan2(vx, vz), 0);
        return false;
      }
      return false;
    case 'crescent': {
      // a blade of red light: a glow along its edge, embers and smoke torn off behind it
      const fiend = r.heroSpec === 'berserker' && r.formNow === 'berserker';
      const w = Math.max(0.6, (pr.radius || 0.8) * 1.25);
      const nx = -vz / sp, nz = vx / sp;
      for (const s of [-1, 0, 1]) V.emit({ x: x + nx * w * 0.8 * s, y: 1, z: z + nz * w * 0.8 * s, n: 1, frame: F.SPARK, color: s ? 0xff3a2a : 0xffd0b0, size: s ? 0.35 : 0.5, life: 0.06, vx: vx * 0.3, vz: vz * 0.3, stretch: 2, always: true });
      if (Math.random() < 0.8 * q) V.emit({ x: x + nx * w * rnd(0.8), y: 1, z: z + nz * w * rnd(0.8), n: 1, frame: fiend ? F.FLAME : F.EMBER, color: fiend ? 0xff7a2a : 0xff4a3a, color2: 0x300000, size: fiend ? 0.6 : 0.2, life: 0.4, speed: 0.6, up: 0.6, grav: -0.5 });
      if (Math.random() < 0.25 * q) V.emit({ x, y: 1, z, n: 1, frame: F.SMOKE, smoke: true, color: 0x2a0808, alpha: 0.4, size: 0.6, size1: 1.2, life: 0.6, up: 0.5 });
      if (m.material && !m.userData.lit) { m.userData.lit = true; if (m.material.blending !== undefined) { m.material.blending = 2; m.material.color && m.material.color.set(0xff5a4a); m.material.needsUpdate = true; } }
      return false;
    }
    case 'wyrmfang':
      if (seen === 1) V.dragon({ x, z, tx: x + (vx / sp) * 16, tz: z + (vz / sp) * 16, speed: sp, scale: 0.45, len: 14, sway: 0.3 });
      return true;
    case 'wyrmburst':
    case 'wyrmburst2': {
      // (1.14.2) Dragonfire: one dragon every half second, not a spray; (1.16.4) a big one, and Kindled a great one
      const big = pr.fx === 'wyrmburst2';
      if (seen === 1) {
        // (1.16.16) a true dragon, not a snake: twice the size, wings of fire beating at its shoulders, a mane of flame,
        // and a blast of fire and a ring of light at the bow as it leaves
        const sc = big ? 2.3 : 1.65;
        const dir = Math.atan2(vz, vx);
        V.dragon({ x, z, y: 1.9, tx: x + (vx / sp) * 18, tz: z + (vz / sp) * 18, speed: sp, scale: sc, len: big ? 44 : 34, sway: big ? 1.0 : 0.75, color: big ? 0xffd060 : 0xffb040, color2: big ? 0xff2a08 : 0xff3a08, wings: true });
        V.emit({ x, y: 1.5, z, n: 1, frame: F.GLOW, color: 0xffc060, size: big ? 8 : 6, size1: big ? 12 : 9, life: 0.3, always: true });
        V.emit({ x, y: 1.5, z, n: big ? 40 : 26, frame: F.FLAME, color: 0xffd27a, color2: 0xff3a08, size: big ? 1.8 : 1.3, size1: 0.2, life: 0.55, speed: 13, dir, cone: 0.55, drag: 3 });
        V.emit({ x, y: 1.5, z, n: big ? 26 : 16, frame: F.EMBER, color: 0xffd27a, color2: 0xff5a10, size: 0.3, life: 0.7, speed: 10, dir, cone: 0.7, drag: 3 });
        V.ring({ x, z, r0: 0.6, r1: big ? 5.5 : 4, color: 0xffb040, dur: 0.4, thick: 0.16 });
        r.shake = Math.max(r.shake, big ? 0.4 : 0.18);
      }
      return true;
    }
    case 'dragonlet':
      if (seen === 1) {
        const t = pr.targetId != null && r.enemyViews && r.enemyViews.get ? null : null;
        void t;
        V.dragon({ x, z, tx: x + (vx / sp) * 14, tz: z + (vz / sp) * 14, speed: sp, scale: 0.28, len: 8, sway: 0.6, color: 0xffa040, color2: 0xff3a08 });
      }
      return true;
    case 'icedouble':
      // (1.16.6) an ice double dancing out beside her: a pale figure of light, snow spun off it
      V.emit({ x, y: 1.2, z, n: 1, frame: F.GLOW, color: 0xbfeaff, size: 2.6, life: 0.06, always: true });
      V.emit({ x, y: 1.1, z, n: 2, frame: F.WISP, color: 0xeaffff, color2: 0x5ab8ff, size: 0.8, size1: 0.2, life: 0.35, speed: 1, up: 0.8, always: true });
      if (Math.random() < 0.5) V.arc({ x, z, dir: Math.random() * 6.28, range: 2.4, angle: Math.PI * 1.5, color: 0xeaffff, color2: 0x5ab8ff, dur: 0.18, width: 0.3, glowParts: false });
      return true;
    case 'sunwave': {
      // (1.16.5) a great wave of fire rolling forward: flames along its whole width, bright at its crest
      const len = Math.hypot(vx, vz) || 1, nx = -vz / len, nz = vx / len;
      const W = (pr.radius || 3);
      for (let i = 0; i < 4; i++) { // (2.91.0) the feathers are phoenix.js's: the fire they leave in the air behind them, no two alike
        const k = rnd(1), bend = (1 - k * k) * 1.5 - 1.4 - Math.random();
        V.emit({ x: x + nx * W * k + (vx / len) * bend, y: 1 + rnd(0.5), z: z + nz * W * k + (vz / len) * bend, n: 1, frame: F.FLAME, color: 0xffd060, color2: 0xff2a08, size: 0.9 + Math.random() * 0.7, size1: 0.15, life: 0.3 + Math.random() * 0.2, speed: 0.8, up: 1.8, always: i === 0 });
      }
      V.emit({ x, y: 1.1, z, n: 1, frame: F.GLOW, color: 0xffa040, size: W * 2.6, life: 0.08, always: true });
      if (Math.random() < 0.7 * q) V.emit({ x: x + nx * W * rnd(1), y: 0.5, z: z + nz * W * rnd(1), n: 1, frame: F.EMBER, color: 0xffd27a, color2: 0xff5a10, size: 0.22, life: 0.6, up: 1.5, speed: 1 });
      return true;
    }
    case 'galefront': galeFrontStep(r, pr, x, z); return true; // (2.92.0) formqfx.js
    // (2.92.0) the shots of a fan were pale balls: a ley lance is a lance of light, a thorn is a thorn, a bullet is a bright line
    case 'ley': V.emit({ x, y, z, n: 1, frame: F.SPARK, color: 0xffffff, color2: 0x9a6aff, size: 0.75, life: 0.1, vx: vx * 0.4, vz: vz * 0.4, stretch: 5, always: true }); V.emit({ x, y, z, n: 1, frame: F.GLOW, color: 0x9a6aff, size: 1.7, life: 0.05, always: true }); if (Math.random() < 0.7 * q) V.emit({ x, y, z, n: 1, frame: F.STAR, color: 0xe0d0ff, color2: 0x7a4aff, size: 0.3, life: 0.4, speed: 1, drag: 2, spin: 5 }); return true;
    case 'thorndart': V.emit({ x, y, z, n: 1, frame: F.WISP, color: 0xd8ff9a, color2: 0x4a8a2a, size: 0.85, life: 0.09, vx: vx * 0.5, vz: vz * 0.5, stretch: 4, always: true }); V.emit({ x, y, z, n: 1, frame: F.GLOW, color: 0x8ad050, size: 0.9, life: 0.05, always: true }); if (Math.random() < 0.5 * q) V.emit({ x, y, z, n: 1, frame: F.LEAF, color: 0xc8ff90, color2: 0x3a7a2a, size: 0.28, life: 0.5, speed: 1.4, grav: 3, spin: 8 }); return true;
    case 'shot': V.emit({ x, y, z, n: 1, frame: F.SPARK, color: 0xfff4c8, color2: 0xffa030, size: 0.42, life: 0.07, vx: vx * 0.5, vz: vz * 0.5, stretch: 6, always: true }); V.emit({ x, y, z, n: 1, frame: F.GLOW, color: 0xffb050, size: 0.7, life: 0.05, always: true }); return true;
    case 'sunbird': { // (2.91.0) the bird itself is phoenix.js's: the fire that pours off it, and the ground alight under it
      const len = Math.hypot(vx, vz) || 1, nx = -vz / len, nz = vx / len, W = pr.radius || 4.4;
      for (let i = 0; i < 5; i++) { const k = rnd(1); V.emit({ x: x + nx * W * k - (vx / len) * Math.abs(k) * 1.4, y: 1.5 + rnd(0.5), z: z + nz * W * k - (vz / len) * Math.abs(k) * 1.4, n: 1, frame: F.FLAME, color: 0xffd060, color2: 0xff2a08, size: 1.5, size1: 0.2, life: 0.45, speed: 0.8, up: 1.6, always: i < 2 }); }
      V.emit({ x: x + nx * W * rnd(0.8), y: 0.4, z: z + nz * W * rnd(0.8), n: 1, frame: F.EMBER, color: 0xffd27a, color2: 0xff5a10, size: 0.26, life: 0.8, up: 2, speed: 1.5 });
      if (Math.random() < 0.4) V.decal({ x, z, kind: 'scorch', size: W * 1.2, color: 0xff5a10, dur: 0.9, alpha: 0.4 });
      return true;
    }
    case 'firetrail':
      // (1.16.5) a Flamestep trail's running head
      V.emit({ x, y: 0.6, z, n: 2, frame: F.FLAME, color: 0xffd060, color2: 0xff2a08, size: 1.1, size1: 0.2, life: 0.35, up: 2, always: true });
      V.emit({ x, y: 0.7, z, n: 1, frame: F.GLOW, color: 0xff8a30, size: 2.2, life: 0.08, always: true });
      return true;
    case 'feathers':
      V.emit({ x, y, z, n: 1, frame: F.FEATHER, color: 0xffd060, size: 0.8, life: 0.05, always: true });
      V.emit({ x, y, z, n: 2, frame: F.FLAME, color: 0xffb040, color2: 0xff2a08, size: 0.5, size1: 0.1, life: 0.3, speed: 0.6, up: 0.4 });
      return true;
    case 'tempest':
      V.emit({ x, y, z, n: 1, frame: F.WISP, color: 0xc8ffe8, size: 0.5, life: 0.12, vx: vx * 0.4, vz: vz * 0.4, stretch: 3, always: true });
      return true;
    case 'kunaistorm':
      // (1.14.2) easy to see in flight: a bright blade with a violet tail; (1.16.8) the blade itself shown, as a kunai's is
      V.emit({ x, y, z, n: 1, frame: F.SPARK, color: 0xffffff, color2: 0xb8c8ff, size: 0.42, life: 0.1, vx: vx * 0.15, vz: vz * 0.15, stretch: 7, always: true });
      V.emit({ x, y, z, n: 1, frame: F.WISP, color: 0x9a7aff, size: 0.35, size1: 0.1, life: 0.22, speed: 0.2, always: true });
      if (!m.userData.blade) { m.scale.set(0.45, 0.45, 2.4); m.userData.blade = true; }
      m.rotation.set(0, Math.atan2(vx, vz), 0);
      return false;
    case 'scythe': {
      // a wheel of shadow
      V.arc({ x, z, y: 1.1, dir: seen * 0.9, range: 2, angle: Math.PI * 1.2, color: 0xd080ff, color2: 0x30001a, dur: 0.16, width: 0.35, glowParts: false, tail: 0.6 });
      return true;
    }
  }
  return false;
}
