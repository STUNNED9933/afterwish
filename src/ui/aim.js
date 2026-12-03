// Aiming a skill shot (0.61.2): Deadeye is held, not tapped.
//
// While R is down the Sharpshooter sees where the shot will go: a line on the ground the length of its
// whole range, the same line on the minimap (it reaches far past the edge of the screen), and the enemies
// it would hit, in order. Letting go of R looses it toward the cursor. Right-click or Escape puts the bow
// down without firing.
//
// This only shows the shot. The cast itself is the ordinary one, sent on release, so the server and the
// sim decide what it hits exactly as before. The hit test below copies fireDeadeye (src/sim/world.js).

import { MIRACLES, INCARNATE } from '../sim/wishkeep.js';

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
  bolt: 'line', orb: 'circle', meteor: 'circle', seraphLaser: 'line', seraphChoir: 'target', seraphRain: 'circle', seraphBeam: 'circle',
  // (1.14) the new kits
  feed: 'cone', arc: 'cone', combo: 'cone', shot: 'target', chain: 'target', requiem: 'target', verdict: 'target', fan: 'cone', lance: 'line',
  boomerang: 'line', blinkTo: 'path', shadowcast: 'path', cyclone: 'circle', nova2: 'self', riposte: 'self', transform: 'self',
};

/** Is a Night's god aiming a miracle with this key (not a hero's skill)? */
function miracleOf(world, slot) {
  try {
    if (!(world.tide && world.tide.state === 'on' && world.map && world.map.id === 'wishkeep')) return null;
    if (world.inField && world.inField()) return null;
    if (world.keepOwns && !world.keepOwns()) return null;
    if (slot === INCARNATE.key) return { radius: INCARNATE.land.r, cd: 0 };
    const id = Object.keys(MIRACLES).find((m) => MIRACLES[m].key === slot);
    return id ? MIRACLES[id] : null;
  } catch {
    return null;
  }
}

function shapeOf(def) {
  if (!def) return null;
  if (def.noAim) return null; // (1.16.5) nothing to aim (Searing Chain hits all within reach): it goes at once
  if (def.blink) return 'circle'; // the Seraph's wings and halo: they go to where you aim
  if (SHAPE[def.type]) return SHAPE[def.type];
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
    if (miracleOf(world, slot)) return !(world.tide.chan != null) && slot !== INCARNATE.key;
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
export function skillPreview(world, slot, gx, gz, hx, hz) {
  const p = world.player;
  if (!p) return null;
  const M = miracleOf(world, slot);
  if (M) return { shape: 'circle', hx, hz, dir: 0, range: 0, radius: M.radius || 3, tx: gx, tz: gz, free: true };
  // (1.4.1) the Shadowdancer's swap: a line to the afterimage, and a ring on it (the camera goes to it: main.js)
  const sw = swapShadow(world, slot);
  if (sw) return { shape: 'swap', hx, hz, dir: Math.atan2(sw.z - hz, sw.x - hx), range: 0, radius: 0.9, width: 0.45, len: Math.hypot(sw.x - hx, sw.z - hz), tx: sw.x, tz: sw.z };
  const def = world.kit && world.kit[slot];
  const shape = shapeOf(def);
  if (!shape) return null;
  // (1.16.2) what makes it reach further right now (the Berserker's Crimson Reach, an Oath), as the cast itself does
  let R = { range: 1, radius: 1 };
  try { if (world.skillReach) R = world.skillReach(slot); } catch { /* an older world */ }
  const m = Object.assign({}, world.mods || {}, { [slot + 'Range']: ((world.mods && world.mods[slot + 'Range']) || 1) * R.range, [slot + 'Radius']: ((world.mods && world.mods[slot + 'Radius']) || 1) * R.radius });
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
  if (shape === 'cone') out.len = range;
  if (shape === 'self') [out.tx, out.tz] = [hx, hz];
  return out;
}
