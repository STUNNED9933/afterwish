// Aiming a skill shot (0.61.2): Deadeye is held, not tapped.
//
// While R is down the Sharpshooter sees where the shot will go: a line on the ground the length of its
// whole range, the same line on the minimap (it reaches far past the edge of the screen), and the enemies
// it would hit, in order. Letting go of R looses it toward the cursor. Right-click or Escape puts the bow
// down without firing.
//
// This only shows the shot. The cast itself is the ordinary one, sent on release, so the server and the
// sim decide what it hits exactly as before. The hit test below copies fireDeadeye (src/sim/world.js).

import { MPK } from '../sim/menderpaths.js';
import { MENDER } from '../sim/mender.js';
import { bankPath, rayHit, bankObstacles, bankAuto, TRIP, BANK, EVO_ARCHER } from '../sim/archerkit.js'; // (2.7.1); (2.8.0) the Evolutions
import { FLAIL } from '../sim/warriorkit.js'; // (2.9.0)
import { VEIL, bowed } from '../sim/veilwork.js'; // (2.82.0)
import { WYRMWORK } from '../sim/wyrmwork.js'; // (2.86.0)
import { GALE, ELDER } from '../sim/galework.js'; // (2.87.0)
import { SKY, GROVE, SNIPE } from '../sim/skywork.js'; // (2.84.0)
import { PRISM } from '../sim/prismwork.js'; // (2.83.0)
import { WELL } from '../sim/wellwork.js'; // (2.83.0)
import { EMBERS } from '../sim/emberwork.js'; // (2.83.0)
import { RIME } from '../sim/rimework.js'; // (2.89.0)
import { HANDS } from '../sim/handwork.js'; // (2.92.0)
import { STARS } from '../sim/starwork.js'; // (2.90.0)
import { POWDER } from '../sim/powderwork.js'; // (2.83.0)
import { DARKS } from '../sim/darkwork.js'; // (2.82.0)
import { STILL } from '../sim/stillwork.js'; // (2.82.0)
import { RED } from '../sim/redwork.js'; // (2.81.0)
import { RKEY } from '../sim/rkeys.js'; // (2.68.0)
import { PICK, SWAP } from '../sim/roguekit.js'; // (2.10.0)
import { SIGIL, inTriangle, triArea } from '../sim/magekit.js'; // (2.11.0)
import { MIRACLES } from '../sim/wishkeep.js';
import { inLane, SIG, curveAt } from '../sim/signature.js'; // (1.36)
import { SIG2 } from '../sim/signature2.js'; // (1.43)
import { DRAGON } from '../sim/dragonkit.js'; // (28 Dec)

/** Abilities that are aimed while held. */
export const HELD_TYPES = new Set(['deadeye']);
const PIERCES = 4; // Deadeye hits up to four enemies on its line (DEADEYE_PIERCE in world.js)

/** Can this slot be aimed right now? (If not, a press just casts, and the usual "not ready" shows.) */
export function canAim(world, slot) {
  try {
    const def = world.kit && world.kit[slot];
    if (!def || !HELD_TYPES.has(def.type)) return false;
    const p = world.player;
    if (!p || p.dead || (p.cd && p.cd[slot] > 0)) return false;
    if (world.abilityUnlocked && !world.abilityUnlocked(slot)) return false;
    return true;
  } catch {
    return false;
  }
}

/**
 * Where a held shot would go, aimed at ground point (gx, gz).
 * @returns {{ x, z, dir, range, width, hits: { e, along }[] } | null}
 */
export function aimPreview(world, slot, gx, gz) {
  const def = world.kit && world.kit[slot];
  const p = world.player;
  if (!def || !p) return null;
  let dir = Math.atan2(gz - p.z, gx - p.x);
  if (!Number.isFinite(dir)) dir = p.facing || 0;
  const range = (def.range || 0) * ((world.mods && world.mods[slot + 'Range']) || 1);
  const perk = world.perkOf && slot === 'r' ? world.perkOf() : null; // (1.16.13) a Blood Pact or Oath Deadeye: far wider, through all
  const all = !!(perk && perk.noChannel) || def.type === 'wyrmshot'; // (1.16.18) a Wyrmshot goes through everything too
  const width = (def.width || 1) * (perk && perk.noChannel ? perk.width || 1 : 1);
  const cos = Math.cos(dir), sin = Math.sin(dir);
  const hits = [];
  for (const e of world.enemies || []) {
    if (e.dead || e.state === 'spawn') continue;
    const rx = e.x - p.x, rz = e.z - p.z;
    const along = rx * cos + rz * sin;
    const r = e.radius || 0.6;
    if (along < -r || along > range + r) continue;
    if (Math.abs(rz * cos - rx * sin) > width / 2 + r) continue;
    hits.push({ e, along });
  }
  hits.sort((a, b) => a.along - b.along);
  return { x: p.x, z: p.z, dir, range, width, hits: all ? hits : hits.slice(0, PIERCES) };
}

// ------------------------------------------------------------------------------------------------ (0.99.4)
// Every other skill, held: its range and the ground it will cover, drawn while the key is down; letting go
// casts it where you aim (as Deadeye does). A tap still casts, the moment the key comes up. As above, this
// only shows; the cast is the ordinary one, so the sim decides what it hits. The shapes are read from each
// skill's own numbers (range, radius, width, angle, with the hero's mods), close enough to aim by.

const SHAPE = {
  cone: 'cone', nova: 'self', dash: 'path', leap: 'circle', line: 'line', barrage: 'target', zone: 'circle', strike: 'target',
  waves: 'line', broadside: 'line', // (2.77.3) great waves out from you, and shells walked along a line: they showed one circle by the cursor
  bolt: 'line', orb: 'circle', meteor: 'circle',
  // (1.14) the new kits
  feed: 'cone', arc: 'cone', combo: 'cone', shot: 'target', chain: 'target', requiem: 'target', verdict: 'target', fan: 'cone', lance: 'line',
  boomerang: 'line', blinkTo: 'path', shadowcast: 'path', cyclone: 'circle', nova2: 'self', riposte: 'self', transform: 'self',
};

/** Is a word to the keep's heroes aimed with this key, in a Night (not a hero's skill)? */
function miracleOf(world, slot) {
  try {
    if (!(world.tide && world.tide.state === 'on' && world.map && world.map.id === 'wishkeep')) return null;
    if (world.keepOwns && !world.keepOwns()) return null;
    const id = Object.keys(MIRACLES).find((m) => MIRACLES[m].key === slot);
    return id ? MIRACLES[id] : null;
  } catch {
    return null;
  }
}

function shapeOf(def) {
  if (!def) return null;
  if (def.type === 'sig') return 'sig'; // (1.36) an indicator of its own parts (sigParts)
  if (def.type === 'hands') return def.hand === 'rake' ? 'cone' : def.hand === 'close' ? 'self' : 'circle'; // (2.92.0) sim/handwork.js
  if (def.noAim) return null; // (1.16.5) nothing to aim (Searing Chain hits all within reach): it goes at once
  if (def.at && def.range && def.radius) return 'circle'; // (2.77.3) a nova set down where you aim, not round you (the giant's Great Fluke, a form's last blow): it showed nothing at all
  if (SHAPE[def.type]) return SHAPE[def.type];
  if (def.type === 'peal') return 'circle'; // (the Mender's Q: pealShape says what each step of it covers)
  if (def.radius && def.range) return 'circle';
  if (def.range) return 'target';
  if (def.radius) return 'self';
  return null; // a buff on yourself: nothing to aim, so a press casts at once
}

/**
 * (1.4.1) The Shadowdancer's E, once Nightstep has left its afterimage: E again trades places with it (cooldown or
 * not). The afterimage it would swap with, or null.
 */
export function swapShadow(world, slot) {
  try {
    const k = world.kit && world.kit[slot];
    const cast = !!(k && k.type === 'shadowcast'); // (1.14) Cast Shadow: W again trades places
    if (!cast && (slot !== 'e' || !(world.mods && world.mods.shadowStep))) return null;
    // (1.4.5) on a server the page's own copy calls you 0, but the afterimages it is sent carry the server's id for
    // you (main.js keeps it as world.selfPid): the swap was never found online
    const pid = world.selfPid != null ? world.selfPid : world.cur ? world.cur.pid : world.player && world.player.pid;
    if (cast) return (world.shadows || []).find((s) => s.pid === pid && s.src === 'cast' && s.swappable) || null;
    return (world.shadows || []).find((s) => s.pid === pid && s.src === 'e' && !s.swapped) || null;
  } catch {
    return null;
  }
}

/**
 * (1.8) What a slot's indicator would show: 'self' for a skill centred on you (a spin, a war cry, an aura you switch
 * on), which needs no aiming; otherwise the aimed shape; null for nothing to show.
 */
export function previewKind(world, slot) {
  try {
    if (miracleOf(world, slot)) return 'circle';
    if (swapShadow(world, slot)) return 'swap';
    const def = world.kit && world.kit[slot];
    return def ? shapeOf(def) : null;
  } catch {
    return null;
  }
}

/** Can this slot be previewed while held (ready, open, and with something to aim)? */
export function canPreview(world, slot) {
  try {
    if (miracleOf(world, slot)) return true;
    if (swapShadow(world, slot)) return true; // (1.4.1) the swap: shown even on cooldown (it does not need it)
    const def = world.kit && world.kit[slot];
    if (!def || HELD_TYPES.has(def.type) || !shapeOf(def)) return false;
    const p = world.player;
    if (!p || p.dead || (p.cd && p.cd[slot] > 0)) return false;
    if (world.abilityUnlocked && !world.abilityUnlocked(slot)) return false;
    return true;
  } catch {
    return false;
  }
}

/**
 * What a held skill would cover, aimed at (gx, gz) from (hx, hz) (where the hero is drawn).
 * @returns {{ shape, hx, hz, dir, range, radius, width, len, angle, tx, tz } | null}
 */
/**
 * (2.77.3) What the Mender's Q will cover, step by step: the sim's own shapes (mender.js castPeal, menderkit.js pealPath). Ko Ko, 28 December 2026: "the whalesinger low level q indicator is wrong. it makes players
 * thin[k] the skill is supposed to hit when it doesn't, also it confuses them why a curve is thrown out rather than a full circle". It drew a full circle round the cursor for a wave thrown before her.
 */
function pealShape(world, def, gx, gz, hx, hz) {
  const p = world.player, n = Math.max(0, (def.qStep || 1) - 1), last = def.qStep === 3, range = def.range || 0;
  let dir = Math.atan2(gz - hz, gx - hx); if (!Number.isFinite(dir)) dir = p.facing || 0;
  const near = (pick, reach) => { let best = null, bd = pick; for (const e of world.enemies || []) { if (e.dead || e.state === 'spawn' || Math.hypot(e.x - p.x, e.z - p.z) - (e.radius || 0) > reach) continue; const d = Math.hypot(e.x - gx, e.z - gz) - (e.radius || 0); if (d < bd) { bd = d; best = e; } } return best; };
  const base = { hx, hz, dir, range, radius: 0, width: 1.2, tx: gx, tz: gz };
  const at = (r) => { const t = near(2.5, range), L = Math.min(range, Math.hypot(gx - hx, gz - hz)); return { ...base, shape: 'circle', radius: r, tx: t ? t.x : hx + Math.cos(dir) * L, tz: t ? t.z : hz + Math.sin(dir) * L }; };
  const line = (len, w) => ({ ...base, shape: 'line', range: len, len, width: w, tx: hx + Math.cos(dir) * len, tz: hz + Math.sin(dir) * len });
  if (def.peal === 'whale') return at(MPK.fluke.r[n]);
  if (def.peal === 'needle' && last && (p.sewIds || []).length) { // it runs the seam (menderkit.js seamRun): from her to the one nearest the cursor, and on through the rest
    const left = p.sewIds.map((id) => world.enemies.find((e) => e.id === id)).filter((e) => e && !e.dead && Math.hypot(e.x - p.x, e.z - p.z) <= MPK.run.reach), parts = []; let ax = gx, az = gz, fx = hx, fz = hz, tx = gx, tz = gz;
    while (left.length && parts.length < MPK.run.most * 2) {
      let b = 0, bd = 1e9; left.forEach((e, i) => { const d = Math.hypot(e.x - ax, e.z - az); if (d < bd) { bd = d; b = i; } }); const e = left.splice(b, 1)[0], L = Math.hypot(e.x - fx, e.z - fz);
      parts.push({ k: 'band', x: fx, z: fz, dir: Math.atan2(e.z - fz, e.x - fx), len: L, w: 0.35, o: 0.7, c: 0xff7a96 }, { k: 'ring', x: e.x, z: e.z, r: (e.radius || 0.6) + 0.4, o: 1, c: 0xffffff }); fx = ax = e.x; fz = az = e.z; tx = e.x; tz = e.z;
    }
    if (parts.length) return { ...base, shape: 'sig', sig: 'needle', parts, tx, tz };
  }
  if (def.peal === 'needle') return line(MPK.needle.len[n], MPK.needle.w[n]);
  if (def.peal === 'lance') {
    const S = MPK.lance, cone = (r, w) => ({ ...base, shape: 'cone', range: r, len: r, angle: w, tx: hx + Math.cos(dir) * r, tz: hz + Math.sin(dir) * r }); // (2.77.5) a thrust, a wide cut, and up from the ground
    return n === 0 ? line(S.len, S.w) : last ? cone(S.rise, S.riseArc) : cone(S.sweep, S.arc);
  }
  if (last) return at(MENDER.peal.last.r);
  const S = MENDER.peal.first; return { ...base, shape: 'cone', range: S.r, len: S.r, angle: S.arc, tx: hx + Math.cos(dir) * S.r, tz: hz + Math.sin(dir) * S.r };
}

export function skillPreview(world, slot, gx, gz, hx, hz) {
  const p = world.player;
  if (!p) return null;
  // (2.77.3) a Q that will lunge first (sim/lunge.js) is shown from where the lunge ends, at whom it goes for: that is what it strikes
  if (slot === 'q' && world.qLungePlan) {
    let L = null; try { L = world.qLungePlan(gx, gz, null); } catch { /* an older world */ }
    if (L) { hx = L.end.x; hz = L.end.z; gx = L.x; gz = L.z; }
  }
  const M = miracleOf(world, slot);
  if (M) return { shape: 'circle', hx, hz, dir: 0, range: 0, radius: M.radius || 3, tx: gx, tz: gz, free: true };
  // (1.4.1) the Shadowdancer's swap: a line to the afterimage, and a ring on it (the camera goes to it: main.js)
  const sw = swapShadow(world, slot);
  if (sw) return { shape: 'swap', hx, hz, dir: Math.atan2(sw.z - hz, sw.x - hx), range: 0, radius: 0.9, width: 0.45, len: Math.hypot(sw.x - hx, sw.z - hz), tx: sw.x, tz: sw.z };
  const def = world.kit && world.kit[slot];
  const shape = shapeOf(def);
  if (!shape) return null;
  if (shape === 'sig' && def.sig === 'sunflash') { const S = MPK.flash, d = Math.atan2(gz - hz, gx - hx) || 0; return { shape: 'cone', hx, hz, dir: d, range: S.r, radius: 0, width: 1.2, angle: S.arc, len: S.r, tx: hx + Math.cos(d) * S.r, tz: hz + Math.sin(d) * S.r }; }
  if (shape === 'sig') return sigParts(world, slot, def, gx, gz, hx, hz);
  // (1.16.2) what makes it reach further right now (the Berserker's Crimson Reach, an Oath), as the cast itself does
  let R = { range: 1, radius: 1 };
  try { if (world.skillReach) R = world.skillReach(slot); } catch { /* an older world */ }
  const m = Object.assign({}, world.mods || {}, { [slot + 'Range']: ((world.mods && world.mods[slot + 'Range']) || 1) * R.range, [slot + 'Radius']: ((world.mods && world.mods[slot + 'Radius']) || 1) * R.radius });
  if (def.hand === 'grasp' && p.iceBall && !p.iceBall.run) { const B = p.iceBall, d = Math.atan2(gz - B.z, gx - B.x) || 0, L = HANDS.ball.len; return { shape: 'line', hx: B.x, hz: B.z, dir: d, range: L, radius: 0, width: HANDS.ball.r * 2, len: L, tx: B.x + Math.cos(d) * L, tz: B.z + Math.sin(d) * L }; } // (2.92.0) the throw, from the ball
  if (def.type === 'peal') return pealShape(world, def, gx, gz, hx, hz);
  if (def.type === 'kunai') {
    // (1.4.1) a kunai: it flies at the enemy nearest the cursor (within its seek) and follows it; a Long Kunai that
    // pierces flies its whole range. The line it takes, and a ring on the one it will chase
    const range = (def.range || 0) * (m[slot + 'Range'] || 1);
    let lock = null, best = def.seek || 0;
    for (const e of world.enemies || []) {
      if (e.dead || e.state === 'spawn' || Math.hypot(e.x - p.x, e.z - p.z) > range) continue;
      const dc = Math.hypot(e.x - gx, e.z - gz);
      if (dc <= best) { best = dc; lock = e; }
    }
    const ax = lock ? lock.x : gx, az = lock ? lock.z : gz;
    let dir = Math.atan2(az - hz, ax - hx);
    if (!Number.isFinite(dir)) dir = p.facing || 0;
    const toLock = lock ? Math.hypot(lock.x - hx, lock.z - hz) : range;
    return { shape: 'line', hx, hz, dir, range, radius: 0, width: (def.width || 1) * (m[slot + 'Radius'] || 1), len: def.pierce > 1 ? range : Math.min(range, toLock), tx: ax, tz: az, lock: lock ? { x: lock.x, z: lock.z, r: (lock.radius || 0.6) + 0.35 } : null };
  }
  if (def.type === 'combo' && def.steps) {
    // (1.16.2) a combo: the next blow's reach and width, and its sweet spot
    const st = def.steps[p.combo && p.combo.slot === slot ? p.combo.n : 0] || def.steps[0];
    const range = st.range * (m[slot + 'Range'] || 1);
    let dir = Math.atan2(gz - hz, gx - hx);
    if (!Number.isFinite(dir)) dir = p.facing || 0;
    return { shape: 'cone', hx, hz, dir, range, radius: 0, width: 1.2, angle: Math.min(Math.PI * 2, st.angle * (m[slot + 'Angle'] || 1)), len: range, tx: hx + Math.cos(dir) * range, tz: hz + Math.sin(dir) * range, sweet: def.sweet ? def.sweet.from : null };
  }
  const range = (def.blink || def.range || 0) * (m[slot + 'Range'] || 1);
  const radius = (def.radius || 0) * (m[slot + 'Radius'] || 1);
  let dir = Math.atan2(gz - hz, gx - hx);
  if (!Number.isFinite(dir)) dir = p.facing || 0;
  const d = Math.hypot(gx - hx, gz - hz);
  const reach = range > 0 ? Math.min(d, range) : d;
  const out = { shape, hx, hz, dir, range, radius, width: def.width || def.line || 1.2, angle: Math.min(Math.PI * 2, (def.angle || 1.6) * (m[slot + 'Angle'] || 1)), tx: hx + Math.cos(dir) * reach, tz: hz + Math.sin(dir) * reach };
  if (shape === 'path') out.len = Math.max(def.minRange || 0, Math.min(range, d));
  if (shape === 'line') out.len = range;
  if (def.type === 'waves') { const st = (def.steps || [])[p.combo && p.combo.slot === slot ? p.combo.n : 0] || {}; out.width = 2 * (st.radius || def.radius) * (m[slot + 'Radius'] || 1); if (out.len) out.len = (st.range || def.range) * (m[slot + 'Range'] || 1); } // (2.91.0)
  if (def.type === 'broadside') { out.width = radius * 2; out.len = reach + radius; }
  if (shape === 'cone') out.len = range;
  if (shape === 'self') [out.tx, out.tz] = [hx, hz];
  return out;
}

/**
 * (1.36) The indicator of a signature skill (sim/signature.js), as parts for render/sigfx.js to draw: what it will
 * do, not only how far it reaches. Each mirrors the sim's own geometry (the same SIG numbers).
 */
const segD = (x, z, ax, az, bx, bz) => { const vx = bx - ax, vz = bz - az, L2 = vx * vx + vz * vz, t = L2 > 1e-6 ? Math.max(0, Math.min(1, ((x - ax) * vx + (z - az) * vz) / L2)) : 0; return Math.hypot(x - (ax + vx * t), z - (az + vz * t)); };
const MENDER_AIM = { lantern: 0xffd890, evensong: 0xffd890, farbell: 0xffd890, spout: 0x8ae8ff, deepcall: 0x8ae8ff, pin: 0xff7a96, cradle: 0xff7a96, noon: 0xffe08a };
export function sigParts(world, slot, def, gx, gz, hx, hz) {
  const p = world.player, S = SIG[def.sig] || SIG2[def.sig] || {}, parts = [];
  const pid = world.selfPid != null ? world.selfPid : world.cur ? world.cur.pid : p && p.pid;
  let dir = Math.atan2(gz - hz, gx - hx);
  if (!Number.isFinite(dir)) dir = p.facing || 0;
  const cos = Math.cos(dir), sin = Math.sin(dir), range = def.range || 0;
  const reach = Math.min(Math.hypot(gx - hx, gz - hz), range), ax = hx + cos * reach, az = hz + sin * reach;
  const band = (x, z, d, len, w, o = 0.16, c, s) => parts.push({ k: 'band', x, z, dir: d, len, w, o, c, s });
  // (1.71.6) one band: since 1.71.5 its shader draws its own edges, a fill that flows outward and its glow; the two extra
  // thin edge bands it used to carry stood as flat sticks (Ko Ko's picture of the fan)
  const lane = (x, z, d, len, w, c) => band(x, z, d, len, w, 0.6, c);
  const ring = (x, z, r, o = 0.85, c) => parts.push({ k: 'ring', x, z, r, o, c });
  const disc = (x, z, r, o = 0.16, c) => parts.push({ k: 'disc', x, z, r, o, c });
  const arrow = (x, z, d, s = 0.8, o = 0.9, c) => parts.push({ k: 'arrow', x, z, dir: d, s, o, c });
  const foes = (world.enemies || []).filter((e) => !e.dead && e.state !== 'spawn');
  switch (def.sig) {
    // ---- (1.43) the twelve of sim/signature2.js
    case 'trance':
      ring(hx, hz, S.radius); disc(hx, hz, S.radius, 0.12); ring(hx, hz, S.close, 0.4);
      break;
    case 'brace': {
      const arcOf = (r, o) => { const n = 9, st = S.arc / n; for (let i = 0; i < n; i++) { const t = dir - S.arc / 2 + i * st; band(hx + Math.cos(t) * r, hz + Math.sin(t) * r, t + st / 2 + Math.PI / 2, 2 * r * Math.sin(st / 2) + 0.03, 0.09, o); } };
      arcOf(S.reach, 1); arcOf(S.cone, 0.6);
      for (const s of [1, -1]) band(hx, hz, dir + (S.arc / 2) * s, S.cone, 0.07, 0.6);
      for (let i = -2; i <= 2; i++) band(hx, hz, dir + (i * S.arc) / 5, S.cone, 1.4, 0.07);
      arrow(hx + cos * S.cone, hz + sin * S.cone, dir, 0.9);
      break;
    }
    case 'wounds':
      ring(hx, hz, S.reach, 0.3);
      for (const e of foes) if (e.woundN > 0) { ring(e.x, e.z, (e.radius || 0.6) + 0.4, 1, 0xffffff); if (e.woundN >= S.max) ring(e.x, e.z, (e.radius || 0.6) + 0.75, 0.9, 0xff5a6a); }
      break;
    case 'draw': {
      const D = p.sigDraw, k = D ? Math.min(1, D.t / S.max) : 0, len = S.range0 + (S.range1 - S.range0) * k;
      lane(hx, hz, dir, len, S.width); band(hx, hz, dir, S.range1, 0.06, 0.4); arrow(hx + cos * len, hz + sin * len, dir, 0.9);
      ring(hx, hz, S.drift, 0.5); // step outside this and it flies
      break;
    }
    case 'stream': { const L = Math.min(S.reach, Math.hypot(ax - hx, az - hz)); ring(hx + cos * L, hz + sin * L, S.radius, 0.7); ring(hx, hz, S.reach, 0.25); break; } // (2.37.0) Kestrel: where he comes down
    case 'uproot': {
      ring(hx, hz, range, 0.3);
      const mine = (world.turrets || []).filter((t) => t.pid === pid);
      mine.forEach((t, i) => { const d = dir + Math.PI + (i * Math.PI * 2) / mine.length, k = mine.length > 1 ? S.ring : 0, tx = ax + Math.cos(d) * k, tz = az + Math.sin(d) * k; band(t.x, t.z, Math.atan2(tz - t.z, tx - t.x), Math.hypot(tx - t.x, tz - t.z), 0.07, 0.6); ring(tx, tz, S.radius, 0.85); disc(tx, tz, S.radius, 0.1); });
      if (!mine.length) ring(ax, az, S.radius, 0.35);
      break;
    }
    case 'winds': { const S = GALE.winds, d = Math.max(S.least, Math.min(S.dart, Math.hypot(gx - hx, gz - hz))), tx = hx + cos * d, tz = hz + sin * d; band(hx, hz, dir, d, 0.12, 0.8, 0xa8f0e0); arrow(tx, tz, dir, 0.9, 0.95, 0xa8f0e0); ring(hx, hz, S.reach, 0.22, 0xa8f0e0); if (p && p.winds && p.winds.n >= S.times - 1) ring(tx, tz, S.r, 1, 0xffffff); break; } // (2.87.0)
    case 'slip': { const S = GALE.slip; if (p && p.slip && world.time < p.slip.until) { band(hx, hz, Math.atan2(p.slip.z - hz, p.slip.x - hx), Math.hypot(p.slip.x - hx, p.slip.z - hz), 0.1, 0.8, 0xffffff); ring(p.slip.x, p.slip.z, S.r, 1, 0xa8f0e0); break; } const d = Math.max(S.least, Math.min(S.len, Math.hypot(gx - hx, gz - hz) + 1)); lane(hx, hz, dir, d, S.width, 0xa8f0e0); ring(hx + cos * d, hz + sin * d, 1.6, 1, 0xffffff); for (const e of foes) if (inLane(e.x, e.z, hx, hz, cos, sin, d + 1, S.width / 2 + (e.radius || 0.6))) ring(e.x, e.z, (e.radius || 0.6) + 0.35, 1, 0xffffff); break; }
    case 'elder': { const S = ELDER, E = (world.projectiles || []).find((q) => q.fx === 'elder' && !q.dead && q.pid === pid); if (E) { const a = Math.atan2(gz - E.z, gx - E.x), d = Math.max(4, Math.min(S.charge, Math.hypot(gx - E.x, gz - E.z))); lane(E.x, E.z, a, d, S.width, 0xb8f08a); ring(E.x + Math.cos(a) * d, E.z + Math.sin(a) * d, S.endR, 1, 0xb8f08a); } else { const d = Math.max(2, Math.min(S.reach, Math.hypot(gx - hx, gz - hz))); ring(hx, hz, S.reach, 0.25, 0xb8f08a); ring(hx + cos * d, hz + sin * d, S.riseR, 1, 0xb8f08a); } break; }
    case 'flush': { const S = WYRMWORK.flush; if (p && p.flush && world.time < p.flush.until) { for (const e of foes) if (p.flush.ids.includes(e.id)) { ring(e.x, e.z, (e.radius || 0.6) + 0.4, 1, 0xffffff); band(hx, hz, Math.atan2(e.z - hz, e.x - hx), Math.hypot(e.x - hx, e.z - hz), 0.08, 0.7, 0xffd25a); } break; } const d = Math.max(2, Math.min(S.reach, Math.hypot(gx - hx, gz - hz))); ring(hx, hz, S.reach, 0.25, 0xffb040); lane(hx, hz, dir, d, S.width, 0xffb040); ring(hx + cos * d, hz + sin * d, S.r, 1, 0xffd25a); for (const e of foes) if (Math.hypot(e.x - hx - cos * d, e.z - hz - sin * d) <= S.r + (e.radius || 0.6)) ring(e.x, e.z, (e.radius || 0.6) + 0.35, 1, 0xffffff); break; } // (2.86.0)
    case 'dline': { const S = WYRMWORK.line; if (p && p.dline && world.time < p.dline.until) { const d = Math.max(2, Math.min(S.reach, Math.hypot(gx - hx, gz - hz))), tx = hx + cos * d, tz = hz + sin * d; ring(hx, hz, S.reach, 0.25, 0xffb040); ring(tx, tz, S.r, 1, 0xffd25a); for (const e of foes) if (p.dline.ids.includes(e.id)) { ring(e.x, e.z, (e.radius || 0.6) + 0.4, 1, 0xffffff); band(e.x, e.z, Math.atan2(tz - e.z, tx - e.x), Math.hypot(tx - e.x, tz - e.z), 0.1, 0.7, 0xffd25a); } break; } lane(hx, hz, dir, S.len, S.width, 0xffb040); arrow(hx + cos * (S.len - 0.5), hz + sin * (S.len - 0.5), dir, 1.1, 0.95, 0xffd25a); for (const e of foes) if (inLane(e.x, e.z, hx, hz, cos, sin, S.len, S.width, e.radius || 0.6)) ring(e.x, e.z, (e.radius || 0.6) + 0.35, 1, 0xffffff); break; }
    case 'dback': { const S = WYRMWORK.back; if (p && p.rk && p.rk.k === 'dragon') { const d = Math.min(S.dive, Math.hypot(gx - hx, gz - hz)); ring(hx, hz, S.dive, 0.25, 0xffb040); ring(hx + cos * d, hz + sin * d, S.r, 1, 0xffd25a); } else ring(hx, hz, S.reach, 0.6, 0xffb040); break; }
    case 'wyrmfire': { const S = WYRMWORK.fire, n = p && p.form && world.time < (p.form.fireUntil || 0) ? (p.form.fireN % 3) + 1 : 1; if (n === 3) lane(hx - cos * 12, hz - sin * 12, dir, 46, 8, 0xffb040); else for (const a of n === 2 ? [dir - S.turn, dir + S.turn] : [dir]) lane(hx, hz, a, S.len, S.width, 0xffb040); break; }
    case 'updraft': { const d = Math.min(SKY.up.reach, Math.hypot(gx - hx, gz - hz)); ring(hx, hz, SKY.up.reach, 0.25, 0xc8ffd8); ring(hx + cos * d, hz + sin * d, SKY.up.r, 1, 0xc8ffd8); break; } // (2.84.0)
    case 'home': { const n = p && p.homeN && world.time < p.homeUntil ? p.homeN : 0, w = SKY.home.width * (n >= SKY.home.most ? 1.9 : 1); lane(hx, hz, dir, SKY.home.len, w, 0xc8ffd8); arrow(hx + cos * SKY.home.len, hz + sin * SKY.home.len, dir, 0.9); ring(hx, hz, SKY.home.catch, 0.5, 0xc8ffd8); break; }
    case 'briar': { const B = p && p.briar, d = Math.max(2, Math.min(GROVE.wall.reach, Math.hypot(gx - hx, gz - hz))), x = B ? B.x : hx + cos * d, z = B ? B.z : hz + sin * d, a = B ? B.a : dir + Math.PI / 2, L = GROVE.wall.len / 2; lane(x - Math.cos(a) * L, z - Math.sin(a) * L, a, L * 2, B ? GROVE.wall.deep + GROVE.wall.near * 2 : GROVE.wall.deep, 0xb8f08a); break; }
    case 'pod': { const P = p && p.pod, d = Math.max(1.5, Math.min(GROVE.pod.reach, Math.hypot(gx - hx, gz - hz))); if (P) ring(P.x, P.z, GROVE.pod.r, 1, 0xb8f08a); else { ring(hx, hz, GROVE.pod.reach, 0.25, 0xb8f08a); ring(hx + cos * d, hz + sin * d, GROVE.pod.r, 1, 0xb8f08a); } break; }
    case 'prism': { const P = p && p.prisms && p.prisms[p.prisms.length - 1]; if (P) { const a = Math.atan2(gz - P.z, gx - P.x); lane(P.x, P.z, a, RIME.icicle.len, RIME.icicle.width, 0xbfe8ff); ring(P.x, P.z, PRISM.near, 0.7, 0xffffff); break; } const d = Math.min(PRISM.reach, Math.max(1.5, Math.hypot(gx - hx, gz - hz))); ring(hx, hz, PRISM.reach, 0.25, 0xbfe8ff); ring(hx + cos * d, hz + sin * d, PRISM.r, 1, 0xbfe8ff); break; } // (2.89.0)
    case 'stars': { const S = STARS.fall, n = Math.max(S.least, (p && p.reso) || 0), d = Math.min(S.reach, Math.hypot(gx - hx, gz - hz)); ring(hx, hz, S.reach, 0.25, 0xc0a0ff); ring(hx + cos * d, hz + sin * d, n >= STARS.most ? S.greatR : S.r, 1, 0xc0a0ff); break; } // (2.90.0)
    case 'upfall': { const S = STARS.up, U = p && p.upfall; if (U) ring(U.x, U.z, S.r, 1, 0xffffff); else { const d = Math.min(S.reach, Math.hypot(gx - hx, gz - hz)); ring(hx, hz, S.reach, 0.25, 0xc0a0ff); ring(hx + cos * d, hz + sin * d, S.r, 1, 0xc0a0ff); } break; }
    case 'wide': ring(hx, hz, p && p.wide ? STARS.wide.pull : STARS.wide.r, 1, 0xc0a0ff); break;
    case 'tie': { const S = STARS.tie; ring(hx, hz, S.reach, 0.25, 0xc0a0ff); let A = null, bd = 1e9; for (const e of foes) { if (e.dead || Math.hypot(e.x - hx, e.z - hz) > S.reach + (e.radius || 0.6)) continue; const d = Math.hypot(e.x - gx, e.z - gz); if (d < bd) { bd = d; A = e; } } if (A) { ring(A.x, A.z, S.r, 0.8, 0xc0a0ff); for (const e of foes) if (e !== A && !e.dead && Math.hypot(e.x - A.x, e.z - A.z) <= S.r + (e.radius || 0.6)) band(e.x, e.z, Math.atan2(A.z - e.z, A.x - e.x), Math.hypot(A.x - e.x, A.z - e.z), 0.08, 0.8, 0xe0d0ff); } break; }
    case 'flash': { const S = RIME.flash, T = p && p.stone; if (T) { lane(T.x, T.z, dir, RIME.block.len, 2, 0xbfe8ff); for (const e of foes) if (!e.dead && e.blockT > world.time) { band(e.x, e.z, dir, RIME.block.len, 0.1, 0.7, 0xeafaff); ring(e.x, e.z, (e.radius || 0.6) + 0.35, 1, 0xffffff); } } else for (const o of [-S.arc / 2, 0, S.arc / 2]) band(hx, hz, dir + o, S.len, 0.1, o ? 0.7 : 0.35, 0xbfe8ff); break; }
    case 'forb': { const S = RIME.orb, O = (world.projectiles || []).find((q) => q.fx === 'forb' && !q.dead && q.pid === pid); if (O) { const d = Math.max(1.5, Math.min(S.throw, Math.hypot(gx - hx, gz - hz))); band(hx, hz, dir, d, 0.1, 0.7, 0xbfe8ff); ring(hx + cos * d, hz + sin * d, S.r, 1, 0xbfe8ff); } else ring(hx, hz, S.seek, 0.6, 0xbfe8ff); break; }
    case 'well': { const d = Math.min(WELL.reach, Math.hypot(gx - hx, gz - hz)), W = p && p.well; ring(hx, hz, WELL.reach, 0.25, 0xc0a0ff); if (W) ring(W.x, W.z, WELL.burst, 1, 0xffffff); else ring(hx + cos * d, hz + sin * d, WELL.r, 1, 0xc0a0ff); break; }
    case 'whirl': { const E = EMBERS.whirl, q = (world.projectiles || []).find((o) => o.fx === 'whirl' && !o.dead && o.pid === pid); if (q) ring(q.x, q.z, q.radius + E.wide, 1, 0xffb050); else { ring(hx + cos * 1.8, hz + sin * 1.8, E.r, 1, 0xffa040); arrow(hx + cos * 5, hz + sin * 5, dir, 0.9); } break; } // (2.88.0)
    case 'torrent': { const T = p && p.torrent, E = EMBERS.torrent, len = T ? E.blastLen : E.len, w = (T ? E.blastArc : E.arc) / 2; for (const o of [-w, 0, w]) band(hx, hz, dir + o, len, 0.1, o ? 0.7 : 0.35, 0xffa040); if (T) { band(hx, hz, dir + Math.PI, E.back, 0.12, 0.8, 0xffffff); arrow(hx - cos * E.back, hz - sin * E.back, dir + Math.PI, 0.9); } break; }
    case 'volcano': { const E = EMBERS.volcano, q = (world.projectiles || []).find((o) => o.fx === 'volcano' && !o.small && !o.dead && o.pid === pid), d = Math.min(E.reach, Math.hypot(gx - hx, gz - hz)); if (q) ring(q.x, q.z, E.topR, 1, 0xffffff); else { ring(hx, hz, E.reach, 0.25, 0xffa040); ring(hx + cos * d, hz + sin * d, E.r, 1, 0xffa040); } break; }
    case 'snap': { ring(hx, hz, EMBERS.snap.reach, 0.25, 0xffa040); for (const e of foes) if (!e.dead && e.burnT > 0 && Math.hypot(e.x - hx, e.z - hz) <= EMBERS.snap.reach + (e.radius || 0.6)) ring(e.x, e.z, (e.radius || 0.6) + 0.4, 1, 0xffb050); break; }
    case 'blastjump': { const E = EMBERS.jump, d = Math.max(E.least, Math.min(E.reach, Math.hypot(gx - hx, gz - hz))); ring(hx, hz, E.r, 0.8, 0xffa040); band(hx, hz, dir, d, 0.1, 0.7, 0xffffff); ring(hx + cos * d, hz + sin * d, E.landR, 1, 0xffa040); break; }
    case 'powder': lane(hx, hz, dir, POWDER.line.len, POWDER.line.width, 0xffb050); for (const c of world.casks || []) if (world.cur && c.pid === world.cur.pid) ring(c.x, c.z, 0.7, 0.8, 0xffb050); break; // (2.83.0)
    case 'gun': { const G = p && p.gun, ox = G ? G.x : hx, oz = G ? G.z : hz, a = Math.atan2(gz - oz, gx - ox), d = Math.min(POWDER.gun.reach, Math.max(1.5, Math.hypot(gx - ox, gz - oz))); if (!G) { ring(hx, hz, 1.1, 1, 0xffb050); ring(hx, hz, POWDER.gun.reach, 0.25, 0xffb050); } else { band(ox, oz, a, d, 0.08, 0.5); ring(ox + Math.cos(a) * d, oz + Math.sin(a) * d, G.left > 1 ? POWDER.gun.r : POWDER.gun.lastR, 1, 0xffb050); } break; }
    case 'coin': { const d = Math.max(2, Math.min(POWDER.coin.reach, Math.hypot(gx - hx, gz - hz))); ring(hx + cos * d, hz + sin * d, POWDER.coin.r, 0.6, 0xffd070); ring(hx + cos * d, hz + sin * d, 0.5, 1, 0xffd070); break; }
    case 'hush': { const d = Math.min(range, Math.hypot(gx - hx, gz - hz)); ring(hx, hz, range, 0.3, 0xb890ff); ring(hx + cos * d, hz + sin * d, DARKS.hush.r, 1, 0xb890ff); break; } // (2.82.0)
    case 'scissor': { const d = Math.max(3, Math.min(VEIL.cross.reach, Math.hypot(gx - hx, gz - hz))), x = hx + cos * d, z = hz + sin * d; ring(x, z, VEIL.cross.r, 1, 0xd8c0ff); const from = [[hx, hz], ...(world.shadows || []).filter((s) => world.cur && s.pid === world.cur.pid).map((s) => [s.x, s.z])]; for (const [ox, oz] of from) for (const o of [-1, 1]) { const P = bowed(ox, oz, x, z, o, 5); for (let i = 1; i < P.length; i++) lane(P[i - 1][0], P[i - 1][1], Math.atan2(P[i][1] - P[i - 1][1], P[i][0] - P[i - 1][0]), Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]), 0.5, 0xb488ff); } break; } // (2.82.0)
    case 'pirouette': ring(hx, hz, VEIL.spin.r, 1, 0xd8c0ff); for (const s of world.shadows || []) if (world.cur && s.pid === world.cur.pid) ring(s.x, s.z, VEIL.spin.r, 0.6, 0x9a78d8); break;
    case 'needles': for (const o of [-1, 0, 1]) lane(hx, hz, dir + o * DARKS.needle.spread, DARKS.needle.len, DARKS.needle.width, 0xd8c0ff); if (p && p.sigRe && p.sigRe.needles) for (const e of foes) if (e.ndl) ring(e.x, e.z, (e.radius || 0.6) + 0.35, 1, 0xffffff); break;
    case 'eclipse': {
      let sh = null, best = 1e9;
      for (const q of world.shadows || []) { if (q.pid !== pid) continue; const d = Math.hypot(q.x - gx, q.z - gz); if (d < best) { best = d; sh = q; } }
      if (sh) { lane(hx, hz, Math.atan2(sh.z - hz, sh.x - hx), Math.hypot(sh.x - hx, sh.z - hz), S.width); ring(sh.x, sh.z, 1.1, 1, 0xffffff); ring(hx, hz, 1.1, 0.7); }
      else { const len = Math.min(S.blink, Math.max(3, Math.hypot(gx - hx, gz - hz))); lane(hx, hz, dir, len, S.width); ring(hx + cos * len, hz + sin * len, 1.1, 1, 0xffffff); ring(hx, hz, 1.1, 0.7); }
      break;
    }
    case 'fan':
      for (let i = 0; i < S.n; i++) { const d = dir + (i / (S.n - 1) - 0.5) * S.arc; band(hx, hz, d, range, S.width, 0.45, 0xff8a2a, 1); ring(hx + Math.cos(d) * range, hz + Math.sin(d) * range, S.patch, 0.7, 0xffb070); }
      break;
    case 'double':
      ring(hx, hz, 1.1, 0.8); ring(hx, hz, 1.7, 0.6);
      break;
    case 'backdraft': {
      ring(hx, hz, range, 0.3);
      let n = 0;
      const draw = (x, z) => { if (n >= S.max) return; n++; band(x, z, Math.atan2(az - z, ax - x), Math.hypot(ax - x, az - z), 0.08, 0.7, 0xffb070); ring(x, z, 0.7, 0.9, 0xffb070); };
      for (const zn of world.zones || []) if ((zn.pid === pid || zn.pid === undefined) && (zn.fire || zn.burn) && zn.left > 0.05) draw(zn.x, zn.z);
      for (const pr of world.projectiles || []) if (!pr.dead && pr.kind === 'sig' && pr.pid === pid && (pr.sig === 'mine' || pr.sig === 'wheel' || pr.sig === 'fan')) draw(pr.x, pr.z);
      const r = S.radius * (1 + S.grow * n);
      ring(ax, az, r); disc(ax, az, r, 0.14);
      break;
    }
    case 'freeze': {
      ring(hx, hz, range, 0.3);
      let A = null, best = 3.5;
      for (const e of foes) { const d = Math.hypot(e.x - ax, e.z - az) - (e.radius || 0.6); if (d < best) { best = d; A = e; } }
      if (!A) { ring(ax, az, 1.2, 0.5); break; }
      ring(A.x, A.z, (A.radius || 0.6) + 0.45, 1, 0xffffff); ring(A.x, A.z, S.radius, 0.45); disc(A.x, A.z, S.radius, 0.07);
      break;
    }
    case 'crescent': {
      const len = Math.max(3, reach), side = -(p.sigSide || -1);
      const c = { sx: hx, sz: hz, cx: hx + cos * len * 0.5 - sin * len * S.bow * side, cz: hz + sin * len * 0.5 + cos * len * S.bow * side, ex: hx + cos * len, ez: hz + sin * len };
      let [qx, qz] = [hx, hz];
      for (let i = 1; i <= 12; i++) { const [x, z] = curveAt(c, i / 12), d = Math.atan2(z - qz, x - qx), l = Math.hypot(x - qx, z - qz); band(qx, qz, d, l, S.radius * 2, 0.1); band(qx, qz, d, l, 0.08, 0.85); if (i === 12) arrow(x, z, d, 0.9); [qx, qz] = [x, z]; }
      ring(c.ex, c.ez, S.burst); disc(c.ex, c.ez, S.burst, 0.14);
      ring(hx, hz, range, 0.3);
      break;
    }
    case 'returning':
      for (let i = 0; i < S.n; i++) { const d = dir + (i / (S.n - 1) - 0.5) * S.arc, ex = hx + Math.cos(d) * S.reach, ez = hz + Math.sin(d) * S.reach; band(hx, hz, d, S.reach, 0.08, 0.7); band(hx, hz, d, S.reach, S.radius * 2, 0.07); ring(ex, ez, S.radius, 0.9); arrow(hx + Math.cos(d) * S.reach * 0.55, hz + Math.sin(d) * S.reach * 0.55, d + Math.PI, 0.5, 0.8); } // (the small arrows point home: they come back)
      break;
    case 'xmark':
      for (const t of [Math.PI / 4, -Math.PI / 4]) lane(ax - Math.cos(dir + t) * S.len / 2, az - Math.sin(dir + t) * S.len / 2, dir + t, S.len, S.width, 0xff8a94);
      ring(ax, az, 0.9, 0.95, 0xffffff); ring(hx, hz, range, 0.3);
      for (const e of foes) if (e.hp <= e.maxHp * S.execute && Math.hypot(e.x - ax, e.z - az) < S.len / 2 + 1) ring(e.x, e.z, (e.radius || 0.6) + 0.35, 1, 0xff4a5c); // who would die to it
      break;
    case 'phantom':
    case 'sheathe': {
      lane(hx, hz, dir, S.dash, S.width);
      ring(hx + cos * S.dash, hz + sin * S.dash, 0.7, 0.95); arrow(hx + cos * (S.dash - 0.9), hz + sin * (S.dash - 0.9), dir, 0.8);
      if (def.sig === 'phantom') { ring(hx, hz, 0.9, 0.9, 0xb49cff); disc(hx, hz, 0.9, 0.2, 0xb49cff); arrow(hx + cos * S.dash * 0.4, hz + sin * S.dash * 0.4, dir, 0.6, 0.8, 0xb49cff); } // where the phantom starts, and that it follows
      else band(hx, hz, dir, S.dash, 0.1, 0.9, 0xffffff);
      break;
    }
    case 'kick': {
      ring(hx, hz, S.reach, 0.4);
      let t = null, best = 1e9;
      for (const e of foes) { if (Math.hypot(e.x - hx, e.z - hz) > S.reach + (e.radius || 0.6)) continue; const d = Math.hypot(e.x - ax, e.z - az); if (d < best) { best = d; t = e; } }
      const ox = t ? t.x : hx + cos * 1.2, oz = t ? t.z : hz + sin * 1.2;
      if (t) ring(t.x, t.z, (t.radius || 0.6) + 0.35, 1, 0xffffff);
      lane(ox, oz, dir, S.fly, S.width, 0xffb48a);
      for (let i = 1; i <= 3; i++) arrow(ox + cos * S.fly * i / 3.3, oz + sin * S.fly * i / 3.3, dir, 0.9, 0.85, 0xffb48a);
      break;
    }
    case 'lifegift': {
      ring(hx, hz, S.radius, 0.9, 0x8fe39a); disc(hx, hz, S.radius, 0.13, 0x8fe39a); ring(hx, hz, S.reach, 0.3, 0x8fe39a);
      let ally = null, best = 1e9;
      for (const h of world.heroes || []) { const q = h.player; if (!q || q === p || q.dead || Math.hypot(q.x - p.x, q.z - p.z) > S.reach) continue; const d = Math.hypot(q.x - gx, q.z - gz); if (d < best) { best = d; ally = q; } }
      if (ally) { const d = Math.atan2(ally.z - hz, ally.x - hx); band(hx, hz, d, Math.hypot(ally.x - hx, ally.z - hz), 0.12, 0.9, 0xd6ffd8); ring(ally.x, ally.z, 1.1, 1, 0xd6ffd8); }
      break;
    }
    case 'leywalk':
      ring(hx, hz, S.radius, 0.9, 0xc9a8ff); disc(hx, hz, S.radius, 0.14, 0xc9a8ff);
      break;
    case 'bounce': {
      lane(hx, hz, dir, range, S.radius * 2, 0xffe08a);
      let first = null, fd = 1e9;
      for (const e of foes) { const rx = e.x - hx, rz = e.z - hz, along = rx * cos + rz * sin, across = Math.abs(-rx * sin + rz * cos); if (along > 0 && along <= range && across <= S.radius + (e.radius || 0.6) && along < fd) { fd = along; first = e; } }
      if (first) { ring(first.x, first.z, (first.radius || 0.6) + 0.35, 1, 0xffffff); ring(first.x, first.z, S.hop, 0.35, 0xffe08a); } // whom it strikes first, and how far it can leap from there
      arrow(hx + cos * (range - 0.8), hz + sin * (range - 0.8), dir, 0.8, 0.9, 0xffe08a);
      break;
    }
    case 'wheel':
      lane(hx, hz, dir, range, S.radius * 2, 0xffb070); ring(hx + cos * range, hz + sin * range, S.burst, 0.9, 0xffb070); disc(hx + cos * range, hz + sin * range, S.burst, 0.14, 0xff8a2a);
      break;
    case 'lane':
      { const L = Math.max(GALE.cross.least, Math.min(GALE.cross.most, Math.hypot(gx - hx, gz - hz) + GALE.cross.past)), n = Math.max(2, Math.round(L / 3.5)); // (2.87.0) as far as you point
        lane(hx, hz, dir, L, S.radius * 2, 0xa8f0e0); ring(hx + cos * L, hz + sin * L, S.burst, 0.9, 0xa8f0e0); for (let i = 1; i <= n; i++) arrow(hx + cos * L * i / (n + 0.4), hz + sin * L * i / (n + 0.4), dir, 0.8, 0.8, 0xa8f0e0); }
      break;
    case 'gyre':
      ring(hx, hz, range, 0.3); ring(ax, az, S.radius, 0.9, 0xa8f0e0); disc(ax, az, S.radius, 0.1, 0xa8f0e0);
      for (let i = 0; i < 5; i++) { const t = (i / 5) * Math.PI * 2; arrow(ax + Math.cos(t) * S.radius * 0.7, az + Math.sin(t) * S.radius * 0.7, t - Math.PI / 2, 0.7, 0.8, 0xa8f0e0); } // round and round: it turns shots back
      for (const e of foes) if (Math.hypot(e.x - ax, e.z - az) <= S.radius + (e.radius || 0.6)) ring(e.x, e.z, (e.radius || 0.6) + 0.35, 1, 0xffffff);
      break;
    case 'totem':
      ring(hx, hz, range, 0.3); ring(ax, az, S.radius, 0.9, 0x8fe39a); disc(ax, az, S.radius, 0.1, 0x8fe39a); ring(ax, az, 0.5, 1, 0xffffff);
      for (const h of world.heroes || []) { const q = h.player; if (q && !q.dead && Math.hypot(q.x - ax, q.z - az) <= S.radius) ring(q === p ? hx : q.x, q === p ? hz : q.z, 1.0, 1, 0xd6ffd8); } // whom it would mend
      for (const e of foes) if (Math.hypot(e.x - ax, e.z - az) <= S.radius + (e.radius || 0.6)) ring(e.x, e.z, (e.radius || 0.6) + 0.35, 0.9, 0xffffff);
      break;
    case 'mine':
      band(hx + cos * S.first, hz + sin * S.first, dir, (S.n - 1) * S.gap, 0.07, 0.7, 0xffb070); // the fuse from one to the next
      for (let i = 0; i < S.n; i++) { const d = S.first + i * S.gap, x = hx + cos * d, z = hz + sin * d; ring(x, z, S.trigger, 0.95, 0xffb070); disc(x, z, S.trigger, 0.2, 0xff8a2a); ring(x, z, S.burst, 0.35, 0xffb070); }
      break;
    case 'tether': {
      ring(hx, hz, range, 0.3);
      let A = null, best = S.seek;
      for (const e of foes) { if (Math.hypot(e.x - hx, e.z - hz) > range + (e.radius || 0.6)) continue; const d = Math.hypot(e.x - ax, e.z - az) - (e.radius || 0.6); if (d < best) { best = d; A = e; } }
      if (!A) { ring(ax, az, S.seek, 0.5, 0xc9a8ff); break; }
      let B = null; best = S.reach;
      for (const e of foes) { if (e === A) continue; const d = Math.hypot(e.x - A.x, e.z - A.z) - (e.radius || 0.6); if (d < best) { best = d; B = e; } }
      ring(A.x, A.z, (A.radius || 0.6) + 0.35, 1, 0xffffff);
      if (B) {
        const fixed = (e) => e.def && (e.def.boss || e.def.heavy || e.def.dummy), mx = fixed(A) ? A.x : fixed(B) ? B.x : (A.x + B.x) / 2, mz = fixed(A) ? A.z : fixed(B) ? B.z : (A.z + B.z) / 2;
        ring(B.x, B.z, (B.radius || 0.6) + 0.35, 1, 0xffffff); band(A.x, A.z, Math.atan2(B.z - A.z, B.x - A.x), Math.hypot(B.x - A.x, B.z - A.z), 0.1, 0.95, 0xc9a8ff);
        ring(mx, mz, S.burst, 0.9, 0xc9a8ff); disc(mx, mz, S.burst, 0.14, 0xc9a8ff); // where they meet
        for (const e of [A, B]) if (!fixed(e)) arrow((e.x + mx) / 2, (e.z + mz) / 2, Math.atan2(mz - e.z, mx - e.x), 0.7, 0.9, 0xc9a8ff);
      } else ring(A.x, A.z, S.reach, 0.3, 0xc9a8ff); // nobody near enough to bind it to
      break;
    }
    case 'gather':
      ring(hx, hz, range, 0.3); ring(ax, az, S.radius, 0.9, 0xffe9a8); disc(ax, az, S.radius, 0.1, 0xffe9a8); ring(ax, az, S.pullTo, 0.9, 0xffffff); disc(ax, az, S.pullTo, 0.3, 0xffe9a8);
      for (let i = 0; i < 6; i++) { const t = (i / 6) * Math.PI * 2; arrow(ax + Math.cos(t) * S.radius * 0.6, az + Math.sin(t) * S.radius * 0.6, t + Math.PI, 0.7, 0.8, 0xffe9a8); } // inward: it draws them in
      for (const e of foes) if (Math.hypot(e.x - ax, e.z - az) <= S.radius + (e.radius || 0.6)) ring(e.x, e.z, (e.radius || 0.6) + 0.35, 1, 0xffffff);
      break;
    case 'anchor': {
      const A = p.sigRe && p.sigRe.slot === slot && p.sigRe.anchor;
      if (A) { // the blade waits: the cut you would make to it
        const d = Math.atan2(A.z - hz, A.x - hx), L = Math.hypot(A.x - hx, A.z - hz);
        lane(hx, hz, d, L, S.width, 0xcfe0ff); band(hx, hz, d, L, 0.1, 0.95, 0xffffff); ring(A.x, A.z, S.burst, 0.95, 0xffffff); disc(A.x, A.z, S.burst, 0.18, 0x9fc0ff); arrow(A.x - Math.cos(d) * 1.0, A.z - Math.sin(d) * 1.0, d, 0.9, 0.95, 0xffffff);
        for (const e of foes) if (inLane(e.x, e.z, hx, hz, Math.cos(d), Math.sin(d), L, S.width, e.radius || 0.6) || Math.hypot(e.x - A.x, e.z - A.z) <= S.burst + (e.radius || 0.6)) ring(e.x, e.z, (e.radius || 0.6) + 0.35, 1, 0xffffff);
        return { shape: 'sig', sig: def.sig, hx, hz, dir: d, range, radius: 0, tx: A.x, tz: A.z, parts };
      }
      ring(hx, hz, range, 0.3); ring(ax, az, S.radius, 0.9, 0xcfe0ff); disc(ax, az, S.radius, 0.14, 0xcfe0ff); ring(ax, az, 0.5, 1, 0xffffff);
      band(hx, hz, dir, reach, 0.06, 0.45, 0xcfe0ff); // (faint: the cut the second press will make)
      break;
    }
    case 'hound': case 'firepass': {
      // (28 Dec) her dragon's line of fire; full grown, it begins behind her and crosses the field
      const G = def.sig === 'firepass' ? { len: DRAGON.great.len, width: DRAGON.great.width, back: DRAGON.great.back } : { len: DRAGON.strafe.len + ((world.wyrmFx && world.wyrmFx(p).far) || 0), width: DRAGON.strafe.width, back: 0 };
      const ox = hx - Math.cos(dir) * G.back, oz = hz - Math.sin(dir) * G.back, L = G.len + G.back;
      lane(ox, oz, dir, L, G.width / 2, 0xffb040); band(ox, oz, dir, L, 0.08, 0.8, 0xfff0c0); arrow(ox + Math.cos(dir) * (L - 0.6), oz + Math.sin(dir) * (L - 0.6), dir, 1.2, 0.95, 0xffd25a);
      for (const e of foes) if (inLane(e.x, e.z, ox, oz, Math.cos(dir), Math.sin(dir), L, G.width / 2, e.radius || 0.6)) ring(e.x, e.z, (e.radius || 0.6) + 0.35, 1, 0xffffff);
      break;
    }
    case 'brand': {
      ring(hx, hz, range, 0.3); ring(ax, az, S.radius, 0.9, 0xbfe8ff); disc(ax, az, S.radius, 0.12, 0xbfe8ff);
      for (let i = 0; i < 3; i++) band(ax - Math.cos((i * Math.PI) / 3) * S.radius, az - Math.sin((i * Math.PI) / 3) * S.radius, (i * Math.PI) / 3, S.radius * 2, 0.06, 0.5, 0xffffff); // a snowflake: it leaves a brand
      let near = null, best = 1e9;
      for (const e of foes) { const d = Math.hypot(e.x - ax, e.z - az); if (d > S.radius + (e.radius || 0.6)) continue; ring(e.x, e.z, (e.radius || 0.6) + 0.35, 1, 0xffffff); if (d < best) { best = d; near = e; } }
      if (near) ring(near.x, near.z, S.burst, 0.4, 0xbfe8ff); // how far its brand would burst when struck
      break;
    }
    case 'plough': {
      const sx = hx + cos * S.start, sz = hz + sin * S.start, ex = sx + cos * range, ez = sz + sin * range, px = -sin, pz = cos;
      lane(sx, sz, dir, range, S.width, 0xa9dcff);
      band(sx - px * S.width / 2, sz - pz * S.width / 2, dir + Math.PI / 2, S.width, 0.35, 0.8, 0xffffff); // the wall where it rises
      band(ex - cos, ez - sin, dir, 1 + S.endDepth, S.width + 1, 0.2, 0xdff3ff); // where it shatters
      for (const o of [-S.width / 4, 0, S.width / 4]) for (let i = 1; i <= 2; i++) arrow(sx + cos * range * i / 2.6 + px * o, sz + sin * range * i / 2.6 + pz * o, dir, 0.8, 0.8, 0xa9dcff);
      for (const e of foes) if (inLane(e.x, e.z, sx, sz, cos, sin, range, S.width, e.radius || 0.6)) ring(e.x, e.z, (e.radius || 0.6) + 0.35, 1, 0xffffff); // whom it would carry
      break;
    }
    // ---- (2.7.1) the Archer's Tripline and Bank Shot (sim/archerkit.js)
    case 'tripline': {
      const S2 = p && p.snare;
      const evo = (id) => !!(world.evoOn && world.evoOn(slot, id));
      if (S2 && evo('stakes')) {
        // (2.8.0) Two Stakes: the next press looses a second arrow, and this is the trap line it will string
        const e = S2.eid != null ? foes.find((f) => f.id === S2.eid) : null, tx = e ? e.x : S2.x, tz = e ? e.z : S2.z;
        const wall = rayHit(world.obstacles, world.radius, hx, hz, cos, sin, TRIP.range), far = wall ? wall.t : TRIP.range, bx = hx + cos * far, bz = hz + sin * far;
        lane(hx, hz, dir, far, TRIP.catch * 2, 0xf0d890);
        band(tx, tz, Math.atan2(bz - tz, bx - tx), Math.hypot(bx - tx, bz - tz), 0.3, 0.95, 0xffe8a0);
        ring(tx, tz, 0.6, 1, 0xffffff); ring(bx, bz, 0.6, 1, 0xffffff);
        break;
      }
      if (S2) {
        // the rope is out: the next press snaps it back, and the arrows say which way
        const e = S2.eid != null ? foes.find((f) => f.id === S2.eid) : null, tx = e ? e.x : S2.x, tz = e ? e.z : S2.z;
        const heavy = e && e.def && (e.def.boss || e.def.heavy || e.def.dummy), d2 = Math.atan2(tz - hz, tx - hx), L = Math.hypot(tx - hx, tz - hz);
        band(hx, hz, d2, L, 0.12, 0.9, 0xf0d890);
        for (let i = 1; i <= 3; i++) arrow(hx + Math.cos(d2) * L * i / 4, hz + Math.sin(d2) * L * i / 4, e && !heavy ? d2 + Math.PI : d2, 0.7, 0.95, 0xf0d890);
        ring(tx, tz, 0.9, 1, 0xffffff);
        break;
      }
      const thru = evo('through'), reachT = thru ? EVO_ARCHER.throughRange : range;
      const wall = rayHit(world.obstacles, world.radius, hx, hz, cos, sin, reachT);
      const far = wall ? wall.t : reachT;
      lane(hx, hz, dir, far, TRIP.catch * 2, 0xf0d890);
      if (thru) { for (const e of foes) { const rx = e.x - hx, rz = e.z - hz, al = rx * cos + rz * sin; if (al >= 0 && al <= far && Math.abs(-rx * sin + rz * cos) <= TRIP.catch + (e.radius || 0.6)) ring(e.x, e.z, (e.radius || 0.6) + 0.35, 1, 0xffffff); } ring(hx + cos * far, hz + sin * far, 0.5, 0.9, 0xffffff); break; } // (2.8.0) Through and Into: everyone on its line, and where it sticks
      let first = null, fd = far;
      for (const e of foes) { const rx = e.x - hx, rz = e.z - hz, along = rx * cos + rz * sin; if (along >= 0 && along <= fd + (e.radius || 0.6) && Math.abs(-rx * sin + rz * cos) <= TRIP.catch + (e.radius || 0.6)) { first = e; fd = along; } }
      if (first) ring(first.x, first.z, (first.radius || 0.6) + 0.35, 1, 0xffffff);
      else ring(hx + cos * far, hz + sin * far, 0.5, 0.9, wall ? 0xffffff : 0xf0d890); // where it will stick
      break;
    }
    // ---- (2.68.0) the R key (sim/rkeys.js): where each will go, or what the second press will reach
    case 'fault': { const S = RKEY.fault, F = p && p.rk; if (F && F.k === 'fault') { ring(F.x, F.z, S.r, 1, 0xffb070); break; } lane(hx, hz, dir, S.len, S.width, 0xffb070); ring(hx + cos * S.len, hz + sin * S.len, S.r, 0.8, 0xffb070); break; }
    case 'rend': { lane(hx, hz, dir, RED.rend.len, RED.rend.width, 0xff6a4a); if (p && p.rend) for (const e of foes) if (p.rend.ids.includes(e.id)) { ring(e.x, e.z, (e.radius || 0.6) + 0.35, 1, 0xffffff); arrow((e.x + hx) / 2, (e.z + hz) / 2, Math.atan2(hz - e.z, hx - e.x), 0.8, 0.9, 0xff8a6a); } break; }
    case 'hang': lane(hx, hz, dir, STILL.hang.len, STILL.hang.burst, 0xdfe8ff); for (const L of (p && p.hang) || []) lane(L.x, L.z, L.a, L.len, STILL.hang.burst, 0xffffff); break; // (2.82.0)
    case 'moon': ring(hx, hz, STILL.moon.r, 0.7, 0xdfe8ff); lane(hx, hz, dir, STILL.moon.len, STILL.moon.width, 0x9fb8e8); break;
    case 'comet': { const d = Math.min(range, Math.hypot(gx - hx, gz - hz)), x = hx + cos * d, z = hz + sin * d, C = p && p.sigRe && p.sigRe.comet; if (C) { ring(C.x, C.z, RED.comet.r, 1, 0xff6a4a); break; } ring(hx, hz, range, 0.3, 0xff6a4a); ring(x, z, 5.4, 1, 0xff6a4a); for (const e of foes) if (Math.hypot(e.x - x, e.z - z) <= 5.4 + (e.radius || 0.6)) ring(e.x, e.z, (e.radius || 0.6) + 0.35, 1, 0xffffff); break; }
    case 'axe': {
      const S = RED.axe, F = p && p.rk && p.rk.k === 'axe' ? p.rk : null, d = Math.min(S.reach, Math.hypot(gx - hx, gz - hz)), x = F ? F.x : hx + cos * d, z = F ? F.z : hz + sin * d;
      if (F) { const a = Math.atan2(z - hz, x - hx); lane(hx, hz, a, Math.hypot(x - hx, z - hz), S.width, 0xff6a4a); ring(x, z, S.burstR, 1, 0xff6a4a); } else { ring(hx, hz, S.reach, 0.3, 0xff6a4a); ring(x, z, S.r, 1, 0xff6a4a); }
      break;
    }
    case 'shield': { const S = RKEY.shield; if (p && p.ride) { lane(hx, hz, dir, S.kick, S.kickWidth, 0xffd36a); break; } lane(hx, hz, dir, S.secs * S.speed * 0.7, S.width * 2, 0xffd36a); for (let i = 1; i <= 3; i++) arrow(hx + cos * i * 3.4, hz + sin * i * 3.4, dir, 0.9, 0.8, 0xffd36a); break; }
    case 'ice': { const S = RKEY.ice; if (p && p.ride) { ring(hx, hz, S.width, 0.8, 0xa9dcff); break; } lane(hx, hz, dir, S.secs * S.speed * 0.7, S.width * 2, 0xa9dcff); for (let i = 1; i <= 3; i++) arrow(hx + cos * i * 3.6, hz + sin * i * 3.6, dir, 0.9, 0.8, 0xa9dcff); break; }
    case 'breath': { const S = RKEY.breath; lane(hx, hz, dir, S.perfectLen, S.width, 0xff8aa4); band(hx, hz, dir, S.len, 0.2, 0.9, 0xffffff); break; }
    case 'curtain': {
      const S = RKEY.curtain; let t = null, best = 1e9;
      for (const e of foes) { if (Math.hypot(e.x - hx, e.z - hz) - (e.radius || 0.6) > S.reach) continue; const d = Math.hypot(e.x - gx, e.z - gz); if (d < best) { best = d; t = e; } }
      const d = Math.min(S.reach, Math.hypot(gx - hx, gz - hz)), tx = t ? t.x : hx + cos * d, tz = t ? t.z : hz + sin * d, pad = (t ? t.radius || 0.6 : 0) + S.beyond;
      ring(hx, hz, S.reach, 0.3, 0xe0a0ff);
      for (const [x, z, w] of [[hx, hz, S.width], ...(world.shadows || []).filter((s) => s.pid === (world.selfPid != null ? world.selfPid : p && p.id || 0)).map((s) => [s.x, s.z, S.width * 0.6])]) { const b = Math.atan2(tz - z, tx - x), L = Math.hypot(tx - x, tz - z) + pad; band(x, z, b, L, w, 0.4, 0xe0a0ff); arrow(x + Math.cos(b) * L, z + Math.sin(b) * L, b, 0.8, 0.9, 0xe0a0ff); }
      if (t) ring(t.x, t.z, (t.radius || 0.6) + 0.4, 1, 0xffffff);
      break;
    }
    case 'orrery': {
      const S = RKEY.orrery; if (!(p && p.rk && p.rk.k === 'orrery')) { ring(hx, hz, S.r, 0.9, 0xb090ff); break; }
      const d = Math.min(S.reach, Math.hypot(gx - hx, gz - hz)); ring(hx + cos * d, hz + sin * d, S.fallR, 1, 0xb090ff); break;
    }
    case 'flail': {
      const F = p && p.flail;
      if (F) { lane(hx, hz, dir, FLAIL.fly + 1.4, 2, 0xffb070); arrow(hx + cos * (FLAIL.fly + 1), hz + sin * (FLAIL.fly + 1), dir, 0.9, 0.9, 0xffb070); break; } // where the throw goes
      ring(hx, hz, FLAIL.reach, 0.4, 0xffb070);
      let t = null, best = 1e9;
      for (const e of foes) { if (Math.hypot(e.x - hx, e.z - hz) > FLAIL.reach + (e.radius || 0.6)) continue; const d = Math.hypot(e.x - gx, e.z - gz); if (d < best) { best = d; t = e; } }
      if (t) { ring(t.x, t.z, (t.radius || 0.6) + 0.4, 1, 0xffffff); ring(hx, hz, FLAIL.r, 0.7, 0xffb070); }
      break;
    }
    // ---- (2.10.0) the Rogue's Pickpocket and Shadow Swap (sim/roguekit.js)
    case 'pick': {
      if (p && p.stolen) { // a blow in hand: whom it will be thrown at
        let t = null, best = 1e9;
        for (const e of foes) { if (Math.hypot(e.x - hx, e.z - hz) > PICK.throwReach + (e.radius || 0.6)) continue; const d = Math.hypot(e.x - gx, e.z - gz); if (d < best) { best = d; t = e; } }
        if (t) { band(hx, hz, Math.atan2(t.z - hz, t.x - hx), Math.hypot(t.x - hx, t.z - hz), 0.5, 0.9, p.stolen.red ? 0xff5a6a : 0xffd36a); ring(t.x, t.z, (t.radius || 0.6) + 0.4, 1, 0xffffff); }
        break;
      }
      ring(hx, hz, PICK.reach, 0.35, 0xb0a0ff);
      let t = null, best = 1e9;
      for (const e of foes) { if (Math.hypot(e.x - hx, e.z - hz) > PICK.reach + (e.radius || 0.6)) continue; const d = Math.hypot(e.x - gx, e.z - gz); if (d < best) { best = d; t = e; } }
      if (t) { const winding = t.state === 'windup'; ring(t.x, t.z, (t.radius || 0.6) + 0.4, 1, winding ? 0xffd36a : 0xffffff); arrow(t.x, t.z, Math.atan2(t.z - hz, t.x - hx), 0.8, 0.9, winding ? 0xffd36a : 0xb0a0ff); } // gold: a blow there to steal
      break;
    }
    case 'swap': {
      const D = p && p.dagger;
      if (D) { const e = D.eid != null ? foes.find((f) => f.id === D.eid) : null, tx = e ? e.x : D.x, tz = e ? e.z : D.z; band(hx, hz, Math.atan2(tz - hz, tx - hx), Math.hypot(tx - hx, tz - hz), 0.15, 0.8, 0xb0a0ff); ring(tx, tz, 0.9, 1, 0xffffff); arrow(tx, tz, Math.atan2(hz - tz, hx - tx), 0.7, 0.9, 0xb0a0ff); break; }
      const wall = rayHit(world.obstacles, world.radius, hx, hz, cos, sin, SWAP.range), far = wall ? wall.t : SWAP.range;
      lane(hx, hz, dir, far, SWAP.catch * 2, 0xb0a0ff);
      let first = null, fd = far;
      for (const e of foes) { const rx = e.x - hx, rz = e.z - hz, al = rx * cos + rz * sin; if (al >= 0 && al <= fd + (e.radius || 0.6) && Math.abs(-rx * sin + rz * cos) <= SWAP.catch + (e.radius || 0.6)) { first = e; fd = al; } }
      if (first) ring(first.x, first.z, (first.radius || 0.6) + 0.35, 1, 0xffffff); else ring(hx + cos * far, hz + sin * far, 0.5, 0.9, 0xb0a0ff);
      break;
    }
    // ---- (2.11.0) the Mage's Threefold Sigil (sim/magekit.js): the corners so far, the next where you aim, and the triangle it would close
    case 'sigil': {
      const S2 = p && p.sigil, col = 0xd8c8ff;
      const dn = Math.hypot(gx - hx, gz - hz), kk = dn > SIGIL.reach ? SIGIL.reach / dn : 1; // the next corner: where you aim, no further than 9 m
      ring(hx, hz, SIGIL.reach, 0.25, col);
      const pts = (S2 ? S2.pts : []).concat([[hx + (gx - hx) * kk, hz + (gz - hz) * kk]]);
      for (const q of pts) ring(q[0], q[1], 0.45, 0.95, col);
      for (let i = 1; i < pts.length; i++) band(pts[i - 1][0], pts[i - 1][1], Math.atan2(pts[i][1] - pts[i - 1][1], pts[i][0] - pts[i - 1][0]), Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]), 0.9, i === pts.length - 1 ? 0.35 : 0.8, col);
      if (pts.length === 3) {
        band(pts[2][0], pts[2][1], Math.atan2(pts[0][1] - pts[2][1], pts[0][0] - pts[2][0]), Math.hypot(pts[0][0] - pts[2][0], pts[0][1] - pts[2][1]), 0.9, 0.35, col);
        const small = triArea(pts[0], pts[1], pts[2]) < SIGIL.small, cx = (pts[0][0] + pts[1][0] + pts[2][0]) / 3, cz = (pts[0][1] + pts[1][1] + pts[2][1]) / 3;
        if (small) ring(cx, cz, SIGIL.burst, 0.6, col);
        for (const e of foes) if (small ? Math.hypot(e.x - cx, e.z - cz) <= SIGIL.burst + (e.radius || 0.6) : inTriangle(e.x, e.z, pts[0], pts[1], pts[2])) ring(e.x, e.z, (e.radius || 0.6) + 0.35, 1, 0xffffff); // whom it would close in
      }
      break;
    }
    case 'bank': {
      const ev = (id) => !!(world.evoOn && world.evoOn(slot, id));
      const obs = bankObstacles(world, ev('armour')), A = bankAuto(obs, world.radius, hx, hz, dir, range, BANK.bounces, foes, gx, gz); // (2.15.4) round what is in the way, worked out for you
      const path = bankPath(obs, world.radius, hx, hz, A.dir, range, BANK.bounces), cols = [0xfff2d0, 0xffe08a, 0xffc04a, 0xff9a3a];
      if (A.auto && A.target) ring(A.target.x, A.target.z, (A.target.radius || 0.6) + 0.7, 0.9, 0xffe08a);
      if (ev('splinter')) for (const g of path) if (g.wall && !g.edge && g.foe == null) ring(g.x1, g.z1, EVO_ARCHER.splinter, 0.6, 0xffe08a); // (2.8.0) where it will splinter
      { const L = path[path.length - 1]; if (ev('home') && L) band(L.x1, L.z1, Math.atan2(hz - L.z1, hx - L.x1), Math.hypot(hx - L.x1, hz - L.z1), BANK.width, 0.25, 0xfff2d0); } // (2.8.0) and its way home
      for (const g of path) {
        const L = Math.hypot(g.x1 - g.x0, g.z1 - g.z0), d2 = Math.atan2(g.z1 - g.z0, g.x1 - g.x0);
        band(g.x0, g.z0, d2, L, BANK.width, g.n ? 0.5 : 0.6, cols[Math.min(3, g.n)]);
        if (g.wall) ring(g.x1, g.z1, 0.45, 1, 0xffffff);
      }
      const last = path[path.length - 1];
      if (last) arrow(last.x1, last.z1, Math.atan2(last.z1 - last.z0, last.x1 - last.x0), 0.8, 0.9, cols[Math.min(3, last.n)]);
      for (const e of foes) if (path.some((g) => segD(e.x, e.z, g.x0, g.z0, g.x1, g.z1) <= BANK.width / 2 + (e.radius || 0.6))) ring(e.x, e.z, (e.radius || 0.6) + 0.35, 1, 0xffffff);
      break;
    }
    case 'hook':
    case 'chain': {
      lane(hx, hz, dir, range, S.radius * 2, def.sig === 'hook' ? 0xe8d9a8 : 0xc8ccd6);
      let first = null, fd = 1e9;
      for (const e of foes) { const rx = e.x - hx, rz = e.z - hz, along = rx * cos + rz * sin, across = Math.abs(-rx * sin + rz * cos); if (along > 0 && along <= range && across <= S.radius + (e.radius || 0.6) && along < fd) { fd = along; first = e; } }
      if (first) ring(first.x, first.z, (first.radius || 0.6) + 0.35, 1, 0xffffff);
      if (def.sig === 'hook') {
        const heavy = first && first.def && (first.def.boss || first.def.heavy || first.def.dummy), L = first ? fd : range;
        // the arrows say which way the rope hauls: the enemy to you, or you to something too heavy
        for (let i = 1; i <= 3; i++) arrow(hx + cos * L * i / 3.6, hz + sin * L * i / 3.6, heavy ? dir : dir + Math.PI, 0.7, first ? 0.95 : 0.45, 0xe8d9a8);
        ring(heavy ? first.x - cos * ((first.radius || 0.6) + 1.2) : hx + cos * 1.6, heavy ? first.z - sin * ((first.radius || 0.6) + 1.2) : hz + sin * 1.6, 0.7, first ? 0.95 : 0.4, 0xe8d9a8); // where the hauled one ends up
      } else if (first) {
        ring(first.x, first.z, S.reach, 0.35, 0xc8ccd6);
        const near = foes.filter((e) => e !== first && Math.hypot(e.x - first.x, e.z - first.z) <= S.reach + (e.radius || 0.6)).sort((a, b) => Math.hypot(a.x - first.x, a.z - first.z) - Math.hypot(b.x - first.x, b.z - first.z) || a.id - b.id).slice(0, S.n);
        for (const e of near) { ring(e.x, e.z, (e.radius || 0.6) + 0.35, 0.95, 0xffe9b0); band(first.x, first.z, Math.atan2(e.z - first.z, e.x - first.x), Math.hypot(e.x - first.x, e.z - first.z), 0.08, 0.8, 0xffe9b0); } // whom it would chain to it
      } else arrow(hx + cos * (range - 0.8), hz + sin * (range - 0.8), dir, 0.8, 0.7, 0xc8ccd6);
      break;
    }
    // ---- the Mender and her paths (sim/mender.js, sim/menderkit.js)
    case 'lantern': case 'evensong': case 'farbell': case 'spout': case 'pin': case 'deepcall': case 'cradle': case 'noon': {
      const r = def.radius || 3, c = MENDER_AIM[def.sig]; if (def.sig === 'cradle' && p && p.cradle) { ring(p.cradle.x, p.cradle.z, p.cradle.r, 1, c); for (let i = 0; i < 6; i++) arrow(p.cradle.x + Math.cos(i * 1.047) * r * 0.7, p.cradle.z + Math.sin(i * 1.047) * r * 0.7, i * 1.047 + Math.PI, 0.7, 0.9, c); break; }
      ring(hx, hz, range, 0.3, c); ring(ax, az, r, 1, c); disc(ax, az, r, 0.13, c); break;
    }
    case 'kindly': lane(hx, hz, dir, range, def.width || 2, 0xffd890); break;
    case 'ripper': lane(hx, hz, dir, range, def.width || 2.4, 0xff7a96); for (const e of foes) if (p.sewIds && p.sewIds.includes(e.id)) ring(e.x, e.z, (e.radius || 0.6) + 0.3, 0.9, 0xff7a96); break;
    case 'tide': lane(hx, hz, dir, MPK.tide.len, MPK.tide.w, 0x8ae8ff); for (let i = 1; i <= 3; i++) arrow(hx + cos * MPK.tide.len * i / 3.4, hz + sin * MPK.tide.len * i / 3.4, dir, 1.3, 0.9, 0x8ae8ff); break;
    case 'whalesong': { const r = def.radius || MPK.song.r; ring(hx, hz, r, 0.9, 0x8ae8ff); disc(hx, hz, r, 0.1, 0x8ae8ff); if (p && p.whale) { ring(p.whale.x, p.whale.z, r, 0.9, 0x8ae8ff); disc(p.whale.x, p.whale.z, r, 0.1, 0x8ae8ff); } break; } // (where the two meet, they sleep)
    case 'whaleride': lane(hx, hz, dir, MPK.ride.secs * MPK.ride.speed * 0.6, MPK.ride.width * 2, 0x8ae8ff); for (let i = 1; i <= 3; i++) arrow(hx + cos * i * 4, hz + sin * i * 4, dir, 1, 0.9, 0x8ae8ff); break;
    case 'bubble': { let t = null, best = 6; for (const h of world.heroes || []) { const q = h.player; if (!q || q === p || q.dead || Math.hypot(q.x - hx, q.z - hz) > range) continue; const d = Math.hypot(q.x - gx, q.z - gz); if (d < best) { best = d; t = q; } } ring(t ? t.x : hx, t ? t.z : hz, 1.3, 1, 0xd8f8ff); break; }
    case 'tight': case 'backstitch': case 'patchwork': { let n = 0; for (const e of foes) if (p && p.sewIds && p.sewIds.includes(e.id)) { n++; ring(e.x, e.z, (e.radius || 0.6) + 0.35, 1, 0xff7a96); const d = Math.atan2(e.z - hz, e.x - hx); band(hx, hz, d, Math.hypot(e.x - hx, e.z - hz), 0.12, 0.8, 0xff9ab0); } if (!n) ring(hx, hz, 8, 0.5, 0xff7a96); break; }
    case 'snatch': { ring(hx, hz, range, 0.3, 0xffe08a); let t = null, best = 1e9; for (const e of foes) { if (Math.hypot(e.x - hx, e.z - hz) - (e.radius || 0.6) > range) continue; const d = Math.hypot(e.x - gx, e.z - gz) - (e.radius || 0.6); if (d < best) { best = d; t = e; } } const L = t ? Math.hypot(t.x - hx, t.z - hz) + MPK.snatch.carry : 8, d = t ? Math.atan2(t.z - hz, t.x - hx) : dir; lane(hx, hz, d, L, 2, 0xffe08a); if (t) ring(t.x, t.z, (t.radius || 0.6) + 0.35, 1, 0xffffff); ring(hx + Math.cos(d) * L, hz + Math.sin(d) * L, MPK.snatch.r, 0.8, 0xffe08a); break; }
    case 'sunwheel': ring(hx, hz, MPK.wheel.r, 0.9, 0xffe08a); disc(hx, hz, MPK.wheel.r, 0.12, 0xffe08a); break;
    case 'rainsong': case 'redstring': case 'mantle': { // (2.77.4) whom it reaches, and what it strikes near her
      const c = def.sig === 'rainsong' ? 0x8ae8ff : def.sig === 'redstring' ? 0xff7a96 : 0xffe08a; ring(hx, hz, def.radius || 14, 0.9, c); disc(hx, hz, 7, 0.14, c); ring(hx, hz, 7, 0.4, c);
      for (const q of world.allies ? world.allies() : []) if (!q.dead && Math.hypot(q.x - hx, q.z - hz) <= (def.radius || 14)) ring(q.x, q.z, 0.9, 1, 0xffffff);
      break;
    }
    case 'secondwind': ring(hx, hz, def.radius || 5, 0.9, 0xfff0c0); disc(hx, hz, def.radius || 5, 0.12, 0xfff0c0); break;
    case 'larksrise': ring(hx, hz, MPK.lark.r, 0.9, 0xffe08a); disc(hx, hz, MPK.lark.r, 0.12, 0xffe08a); break;
    case 'skyfall':
      ring(hx, hz, range, 0.3); ring(ax, az, S.radius, 0.9, 0xffe27a); disc(ax, az, S.radius, 0.1, 0xffe27a); ring(ax, az, S.eye, 1, 0xffffff); disc(ax, az, S.eye, 0.3, 0xffe27a);
      break;
    default:
      break;
  }
  return { shape: 'sig', sig: def.sig, hx, hz, dir, range, radius: 0, tx: ax, tz: az, parts };
}
