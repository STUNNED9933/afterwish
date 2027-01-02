// (1.73) The opening: a short first few minutes in Haven for a brand-new player, so the game's own key mechanics are
// met one at a time before the road. Ko Ko, 10 December 2026: "making an short opening scene for the game (think aqw)
// to get players introduced to common key mechanics / tutorial for fresh players", and "The opening goal is just to
// help new players get into the game easier".
//
// What AQWorlds and AdventureQuest 3D learned rewriting theirs (docs/design/opening.md): keep it short, teach only
// the basics (moving, fighting, using an item), show the quest arrow, and end with a reason to go on into the world.
//
// It plays in a world of its own on this browser (ui/opening.js runs it; nothing here goes to a server): Haven, but
// with blows that land and no healing in the air, so the lessons are real. Offline, that world simply goes on as the
// hero's. Online, when it is over, the server is asked (the `opening` command) to give the hero what the opening gave:
// the Wishkin, named, and Bram's first weapon.
//
// The beats (each waits until it is done once):
//   1. a little white light at the window: follow it (moving)          2. Bram's first weapon: equip it (gear)
//   3. Bram's practice golem: parry the pale gold blow, step out of the red one (the game's heart)
//   4. a Husk at the fence: fight it, a skill, a potion if hurt; it gets back up (the world's rule)
//   5. the light stays: name it, the Wishkin                          6. Wren and the first quest: the arrow
import { onS, M_TRAINERS, M_GIFTS } from './menderstory.js';
import { ENEMIES } from './defs.js';
import { FIFTH } from './fifth.js';
import { rollItem, RARITIES } from './items.js';
import { YARD, OPENING_PLACES, OPENING_MAP } from './maps.js';
import { NPCS } from './story.js';
import { dHypot, dAtan2, dCos, dSin } from './dmath.js';

// (1.74.27) in Bram's yard now (sim/maps.js YARD), not Haven: Ko Ko, "please make a dedicated tutorial map rather than
// doing it in haven where players might walk away". The yard's gate to Haven stays shut (w.openingLock) until the
// lessons are done; then the light leads out through it, to Wren.
export const OPENING = {
  start: YARD.start, // by home's door
  forge: YARD.bram, // Bram, at his forge
  golem: YARD.golem, // his golem
  gate: YARD.husk, // the fence the Husk comes over
  near: 3.2, // how close counts as "there"
  huskHp: 0.5, // a share of a level-1 Husk's health: two or three blows
  riseAfter: 2.2, // seconds before the Husk gets back up
};
/** The golem's other blow: a stamp with the ground red round it, that no parry turns. */
export const SPAR_RED = { name: 'stomp', shape: 'circle', trigger: 3.6, radius: 3.2, offset: 0, windup: 1.7, recover: 1.4, dmg: 8, parryable: false, lockAt: 0, keepRed: true }; // (2.6.7) red on purpose: Bram teaches what bosses do
/** (2.51.0) Who teaches each path (NPCS ids): a retired fighter of its own kind. Ko Ko, 25 December 2026: "maybe a retired knight/ merc (depending on the subclass) would be better". */
export const TRAINERS = { berserker: 'tr_berserker', bulwark: 'tr_bulwark', samurai: 'tr_samurai', sharpshooter: 'tr_sharpshooter', windrunner: 'tr_windrunner', grovekeeper: 'tr_grovekeeper', assassin: 'tr_assassin', shadowdancer: 'tr_shadowdancer', corsair: 'tr_corsair', pyromancer: 'tr_pyromancer', frostbinder: 'tr_frostbinder', leymage: 'tr_leymage', ...onS(M_TRAINERS) };
/** ...and for a hero with no path yet, the class's first. */
const FIRST = { warrior: 'bulwark', archer: 'sharpshooter', rogue: 'assassin', mage: 'pyromancer', mender: 'whalesinger' };
export const pathOf = (w) => { const p = w && w.player, id = p && (p.path || p.spec); return TRAINERS[id] ? id : FIRST[w && w.cls] || 'bulwark'; };
// each path's first weapon comes from its own teacher (they were Bram's for everyone, then a neighbour's: (2.32.0))
export const GIFT_NAME = {
  berserker: "Tollan's Old Sword",
  bulwark: "A Baker's Old Sword",
  samurai: "Isao's Second Sword",
  sharpshooter: "Brenna's Wall Bow",
  windrunner: "The Courier's Bow",
  grovekeeper: "Una's Ash Bow",
  assassin: "Silas's Cheese Knives",
  shadowdancer: "Harvest Show Knives",
  corsair: "The Admiral's Knives",
  pyromancer: "Thursday Staff",
  frostbinder: "Pass Garrison Staff",
  leymage: "Survey Staff",
  ...onS(M_GIFTS),
};

/**
 * (2.32.0) Where this world's opening stands: its teacher (an NPCS id) and the spots, by the map the hero is on (each
 * class has its own place: maps.js OPENING_PLACES; (2.51.0) each path its own teacher there). `forge` is the teacher's spot, whoever they are.
 */
export function openingSpots(w) {
  const P = OPENING_PLACES[w && w.map && w.map.id] || OPENING_PLACES.yard;
  return { who: P === OPENING_PLACES.yard ? P.who : TRAINERS[pathOf(w)], start: P.start, forge: P.bram, golem: P.golem, gate: P.husk };
}

/** (2.74.0) */
export const npcName = (id) => (NPCS[id] ? NPCS[id].name : '');

/** Make a fresh world the opening's: Haven, but a copy in which blows land and the air does not heal. */
export function openingWorld(w) {
  w.loadMap(OPENING_MAP[w.cls] || 'yard'); // (1.74.27) Bram's yard; (2.32.0) each class's own place
  w.map = { ...w.map, safe: false, opening: true }; // (a copy: the yard is otherwise as quiet as a town)
  { // (2.51.0) the place is the class's; who stands in it is the path's
    const who = openingSpots(w).who, N = NPCS[who];
    if (N) w.obstacles = w.map.obstacles = w.obstacles.map((o) => (o.kind === 'npc' ? { ...o, id: who, name: N.name } : o));
  }
  w.openingLock = true; // its gate shut until the lessons are done (world.js portalShut)
  const p = w.player;
  const S = openingSpots(w);
  p.x = p.px = S.start[0];
  p.z = p.pz = S.start[1];
  p.wishkin = true; // the little light is there from the first moment; it becomes yours, by name, at the end ((1.74.28) a
  // Wisp, the light it is: it was the bunny, which Ko Ko took for the festival's, out of place at level 1 offline)
  p.pet = 'wisp';
  return w;
}

/** (2.73.0) The dream's crowds: a few closing in, then (2.77.0) a crowd close about the hero that one sweep takes, then more with two of the big ones. They fall to whatever a grown hero of any path does to them. */
export const DREAM_WAVES = [{ n: 9, r: 7.5, hp: 3.2, turn: 0.55 }, { n: 14, r: 3.6, hp: 0.9, turn: 0.1 }, { n: 16, r: 7, hp: 3.2, turn: 0.2, big: true }];
/** The skill each path sweeps a crowd with (the slot; most have it on `w`, the A key): test/opening.test.mjs casts it and counts. */
export const dreamArea = (w) => ({ sharpshooter: 'c', grovekeeper: 'z' /* (2.84.0) her hedge: her S takes a while to swell */ })[pathOf(w)] || 'w';
export function dreamFoes(w, wave, from = 0, to = Infinity) { // (2.74.0) from, to: a few of them at a time (each is a body to build)
  const p = w.player, V = DREAM_WAVES[wave], n = V.n;
  for (let i = from; i < Math.min(n, to); i++) {
    const a = (i / n) * 6.28318 + V.turn, r = V.r + (i % 3) * (wave === 1 ? 0.8 : 1.3), big = V.big && i % 8 === 0, at = w.clampToArena(p.x + dCos(a) * r, p.z + dSin(a) * r, 1);
    const e = w.spawnEnemy(big ? 'brute' : 'grunt', { x: at.x, z: at.z, level: 30 });
    if (!e) continue;
    e.x = e.px = at.x; e.z = e.pz = at.z; e.home = null; e.noLoot = true; e.aggro = true;
    e.hp = e.maxHp = Math.max(1, Math.round((p.stats.ad || 100) * (big ? 9 : V.hp * 0.45) /* (2.125.0: more than half, now that the sweeps give way to Q) (2.122.0) a fifth less: a sweep must take half of them on every path */));
  }
}

/** Bram's first weapon for this class: a Fine weapon a little better than the training one, by his name. */
export function giftWeapon(cls, rng = null, path = null) {
  let k = 0.37;
  rng = rng || (() => (k = (k * 9301 + 0.4927) % 1));
  const it = rollItem(rng, 3, { weights: RARITIES.map((_, i) => (i === 1 ? 1 : 0)), slot: 'weapon', cls });
  it.name = GIFT_NAME[path] || GIFT_NAME[FIRST[cls]] || it.name;
  it.gift = 'bram';
  return it;
}
/** Bram gives it: into the bag (the hand already holds the training weapon), to be equipped by the player. */
export function openingGift(w) {
  const p = w.player, it = giftWeapon(w.cls, w.rng, pathOf(w));
  p.bag.push(it);
  w.emit('openingGift', { id: it.id, name: it.name, x: p.x, z: p.z });
  return it;
}

/** The golem, out of Bram's yard (or the one already out), swinging `phase`: 'parry' (pale gold) or 'dodge' (red). */
export function openingSpar(w, phase) {
  let e = w.enemies.find((o) => o.type === 'spar' && !o.dead);
  if (!e) {
    const G = openingSpots(w).golem;
    e = w.spawnEnemy('spar', { x: G[0], z: G[1], level: 1 });
    e.x = e.px = G[0]; e.z = e.pz = G[1];
    e.maxHp = e.hp = 1e9;
  }
  e.def = { ...ENEMIES.spar, attacks: [phase === 'dodge' ? SPAR_RED : ENEMIES.spar.attacks[0]] };
  e.atkCd = Math.min(e.atkCd || 0, 0.8);
  // (1.74.26) Ko Ko: "the enemies to practice parrying (space) do not attack": it waited for the hero to come within
  // reach before it would fight (and he was told to wait for its swing): it comes to him now
  e.aggro = true;
  return e;
}
/** The golem goes back to the yard (it is put away). */
export function openingSparDone(w) {
  for (const e of w.enemies) if (e.type === 'spar' && !e.dead) { e.dead = true; e.gone = true; e.hp = 0; }
}

/** A Husk at the fence by the Greenwood road: a level-1 one, a little weaker, for a first fight. */
export function openingHusk(w) {
  // (1.74.29) Ko Ko: "the first husk takes too long to spawn in the tutorial": it came over the far fence, out of sight,
  // and stood there until the hero went looking. It comes over the fence nearest the hero now (about 8 m off, in view),
  // and comes straight at them.
  const p = w.player, R = (w.map && w.map.radius) || 17;
  let ax = p.x, az = p.z, len = dHypot(ax, az);
  if (len < 0.5) { const F = openingSpots(w).gate; ax = F[0]; az = F[1]; len = dHypot(ax, az) || 1; }
  const off = Math.max(0, Math.min(8, R - 1.5 - len)) || 6; // to the fence, but no further than 8 m
  const at = w.clampToArena(p.x + (ax / len) * off, p.z + (az / len) * off, 1);
  const e = w.spawnEnemy('grunt', { x: at.x, z: at.z, level: 1 });
  e.x = e.px = at.x; e.z = e.pz = at.z;
  e.homeX = at.x; e.homeZ = at.z; e.aggro = true;
  e.maxHp = Math.max(1, Math.round(e.maxHp * OPENING.huskHp)); e.hp = e.maxHp;
  e.drop = 0; e.opening = true;
  return e;
}
/** It gets back up where it fell, and stands there (it does not know what it is doing): the world's rule, seen. */
export function openingRise(w, x, z) {
  const e = w.spawnEnemy('grunt', { x, z, level: 1 });
  e.x = e.px = x; e.z = e.pz = z;
  e.state = 'recover'; e.t = 1e9; e.atkCds = {}; e.calm = true; e.opening = true;
  w.emit('openingRise', { id: e.id, x, z });
  return e;
}
/**
 * (2.50.0) Ko Ko: "tutorial is too boring". The lessons used at once: the fallen one gets up again angry, and two more are over the fence with it.
 * Weak ones (a swing or two each), so that the first pack a player meets falls over in a heap.
 */
export function openingPack(w, at) {
  const p = w.player, out = [];
  for (let i = 0; i < 3; i++) {
    const a = (at ? dAtan2(at.z - p.z, at.x - p.x) : 0) + (i ? (i === 1 ? 0.7 : -0.7) : 0), spot = i || !at ? w.clampToArena(p.x + dCos(a) * 7, p.z + dSin(a) * 7, 1) : at;
    const e = w.spawnEnemy('grunt', { x: spot.x, z: spot.z, level: 1 });
    e.x = e.px = spot.x; e.z = e.pz = spot.z; e.homeX = spot.x; e.homeZ = spot.z; e.aggro = true;
    e.maxHp = Math.max(1, Math.round(e.maxHp * 0.4)); e.hp = e.maxHp; e.dmgMult *= 0.5; e.drop = 0; e.opening = true;
    e.atkCd = 1 + i * 0.8;
    if (!i) w.emit('openingRise', { id: e.id, x: spot.x, z: spot.z });
    out.push(e);
  }
  return out;
}
/** The one that takes the fence with it: a Crusher with the golem's two blows, the pale one and the red, in turn. It cannot be beaten by hand here (openingFlare). */
export function openingBig(w) {
  const p = w.player, R = (w.map && w.map.radius) || 17, F = openingSpots(w).gate, l = dHypot(F[0], F[1]) || 1;
  // out of the hero's side of the yard, in view: toward the fence, no more than 9 m off
  const dx = F[0] / l * (R - 2) - p.x, dz = F[1] / l * (R - 2) - p.z, d = dHypot(dx, dz) || 1, go = Math.min(9, d), at = w.clampToArena(p.x + dx / d * go, p.z + dz / d * go, 1.4);
  const e = w.spawnEnemy('fencebreaker', { x: at.x, z: at.z, level: 1 });
  e.x = e.px = at.x; e.z = e.pz = at.z; e.homeX = at.x; e.homeZ = at.z; e.aggro = true; e.drop = 0; e.opening = true;
  e.floorHp = Math.round(e.maxHp * 0.2); e.atkCd = 1.4;
  w.emit('openingBig', { id: e.id, x: at.x, z: at.z });
  return e;
}
/** What the light does: one great skill of the hero's own class (a 5th Job's, at level 1), and nothing in the yard is left standing. */
export const FLARE = { warrior: 'berserker', archer: 'windrunner', rogue: 'shadowdancer', mage: 'pyromancer', ...onS({ mender: 'dawnwing' }) };
export function openingFlare(w) {
  const p = w.player, spec = FLARE[w.cls] || FLARE.warrior, S = FIFTH[spec], foes = w.enemies.filter((e) => e.opening && !e.dead);
  for (const e of foes) { e.floorHp = 0; e.state = 'stunned'; e.stunT = 9; }
  p.hp = p.stats.maxHp;
  w.emit('openingFlare', { x: p.x, z: p.z, spec, name: S.name, color: S.color, pts: foes.map((e) => [e.x, e.z]) });
  for (const e of foes) w.delayed.push({ t: 0.95, kind: 'openingFall', id: e.id });
}

/** ...and walks off toward the road (it is let go, quietly). */
export function openingLetGo(w) {
  for (const e of w.enemies) if (e.opening && !e.dead) { e.dead = true; e.gone = true; e.hp = 0; }
}

/**
 * The `opening` command (world.js): what the opening gave, given to this hero in its real world (on a server, the
 * server's). Once a hero, and only near the start (it cannot be used later to fetch a weapon): the Wishkin, named,
 * and Bram's weapon. Returns true if it gave anything.
 */
export function openingGrant(w, name, clean) {
  const p = w.player;
  if (!p || p.opening || p.level > 5) return false;
  p.opening = true;
  if (!p.wishkin) { p.wishkin = true; p.pet = 'wisp'; }
  const n = clean ? clean(name) : '';
  if (n) { p.bonds = p.bonds || {}; const b = p.bonds.kin || (p.bonds.kin = { x: 0 }); b.n = n; }
  if (!p.bag.some((i) => i && i.gift === 'bram') && !(p.equipped.weapon && p.equipped.weapon.gift === 'bram')) w.giveItem(giftWeapon(w.cls, w.rng, pathOf(w)));
  w.emit('openingGranted', { name: n });
  return true;
}
