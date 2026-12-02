// Lacuna (Chapter 2): the land's simulation.
//
// Players walk the land; beasts live in its chunks. A beast only thinks when a player is near (within WAKE):
// everywhere else it sleeps, where it stands, and costs nothing. Each step only looks at the beasts whose home
// chunk is next to a player's, so a land with a thousand beasts and one player steps a handful of them.
//
// (phase 2) Combat: health and mana, the two classes of the opening (Berserker, Sharpshooter), arrows, beasts
// that fight back, die and come back, heroes who go down and get up again at Sunmere's gate. A hero's strength
// comes from the Dimension Link: the Eternal gear they owned in Votum (each slot counted once, at its highest
// level across their classes), which multiplies their health and damage; beasts are tuned for level 10 in
// every slot. Deterministic (sim/dmath.js only, one seeded rng): the server and a browser agree.
import { makeRng } from '../sim/rng.js';
import { levelHp, levelDmg, MAX_LEVEL } from './levels.js';
import { compile, valid } from './tree.js';

// (0.99.37) a hero's talents: a number from the web (0 if none), and whether a keystone is taken
// (1.1) and their gear (loot.js), read the same way
const M = (p, k) => (p ? ((p.web && p.web.mods[k]) || 0) + ((p.gear && p.gear.mods[k]) || 0) + ((p.memMods && p.memMods[k]) || 0) : 0); // (1.5) and the Link's Memories
const KEY = (p, k) => !!(p && ((p.web && p.web.keys.has(k)) || (p.gear && p.gear.keys.has(k))));
import { gearMods, cleanWorn, dropsFor, ELITE, NAMED, NAMES, BOSSES, BOSS_EVERY, BOSS_FIRST, RIFT, RIFT_AT, RIFT_FOES, riftScale } from './loot.js';
/** (1.1) A beast's body radius (an elite or a boss is bigger). */
const WIND = 0.4; // (1.1.2) a beast's wind-up before each blow (seconds)
const rad = (b) => (b.def && b.def.r) || BEASTS[b.type].r;
import { dHypot, dAtan2, dCos, dSin } from '../sim/dmath.js';
import { Land, LAND, CHUNKS, BEASTS, chunkOf, TOWN , trainingPosts, heightAt, WATER, inLake } from './land.js';
/** (1.5.1) Swimming: how fast (of a run), and what can be done in the water (a dash, nothing else). */
export const SWIM = { speed: 0.55, acts: ['D'] };
import { memoryShare, memoryPerks, MEMORY_MAX } from './memory.js';

export const TICK = 1 / 30;
export const WAKE = 48; // a beast this close to a player is awake
export const SPEED = { walk: 1.8, run: 5.6, sprint: 8.2 };
const PLAYER_R = 0.4;
const SWIPE_REACH = 1.9;
export const GATE = { x: TOWN.x + 2, z: TOWN.z + TOWN.r + 6 }; // Sunmere's south gate: where heroes arrive and get up again

// ---- the Dimension Link: Eternal levels -> strength
export const LINK_SLOTS = ['weapon', 'helm', 'chest', 'boots', 'ring'];
/** How much the Link gives: each slot up to level 10 in full, past it a third as much (0 to 85). */
export function linkPower(levels) {
  let s = 0;
  for (const slot of LINK_SLOTS) {
    const l = Math.max(0, Math.min(30, Math.floor((levels && levels[slot]) || 0)));
    s += l <= 10 ? l : 10 + (l - 10) * 0.35;
  }
  return s;
}
/** Health and damage multiplier: 1 with no Eternal gear, 3 at level 10 in every slot, 4.4 at 30. */
export const linkMult = (power) => 1 + power * 0.04;
/** The levels a hero brings, from the saves of every class they have played (best of each slot). */
export function linkFrom(saves) {
  const out = {};
  for (const s of saves || []) {
    if (!s) continue;
    for (const slot of LINK_SLOTS) {
      const it = (s.equipped && s.equipped[slot] && s.equipped[slot].eternal && s.equipped[slot]) || (s.eternals && s.eternals[slot]);
      if (it && it.eternal) out[slot] = Math.max(out[slot] || 0, Math.min(30, it.level || 1));
    }
  }
  return out;
}

// ---- the two classes of the opening (working names; numbers to be tuned by playing)
// (0.99.21) Each keeps the feel of its class before Lacuna (Afterwish's Warrior and Archer, their Berserker and
// Sharpshooter paths), rebuilt round mana. The Berserker has little and pays the rest in blood; his blows win it
// back. The Sharpshooter has plenty, breathes it back standing still, and pours it into one shot.
/** (1.3.2) A heavy blow let go within `perfect` seconds of its ring filling: `perfectMult` times harder (and staggers longer). */
export const PERFECT_HEAVY = { perfect: 0.25, perfectMult: 1.3 };
export const KITS = {
  // (0.99.23) before he has a weapon: a small boy's fists, and nothing else
  novice: {
    name: 'Unarmed', hp: 150, dmg: 8, mp: 30, regen: 3,
    passive: 'No weapon yet, and no skills: only your fists. (Rowan will hand you a blade.)',
    basic: { name: 'Punch', every: 0.55, range: 1.7, arc: 1.6, mult: 1.0,
      // (1.3) a string of four: jab, cross, jab, and a hook that knocks them back a step
      combo: [{ mult: 1.0, t: 0.85 }, { mult: 1.0, t: 0.85 }, { mult: 1.1, t: 0.85 }, { mult: 1.7, t: 1.2, arc: 2.2, stagger: 0.3 }] },
    heavy: { name: 'Haymaker', charge: 0.3, full: 0.8, mult: [1.4, 2.2], range: 2.0, arc: 2.0, stagger: 0.4, step: 0.8, ...PERFECT_HEAVY },
    counter: { name: 'Counter', mult: 2.5, range: 2.4, arc: 2.4, dash: 2.0 },
    plunge: { name: 'Pounce', mult: 1.5, radius: 2.2, fall: 20, stun: 0.3 },
  },
  warrior: {
    name: 'Berserker', hp: 340, dmg: 20, mp: 60, regen: 2.5,
    passive: 'Blood Price: short of mana, a skill takes the rest from your health (never below a tenth). Battle Rhythm: every beast your Cleave hits gives back 3 mana. Bloodied (under half health): +25% damage, 20% faster blows, and your hits heal you.',
    blood: { perMana: 0.006, floor: 0.1 }, // one mana short costs 0.6% of your health
    rhythm: { mana: 3, most: 9 },
    bloodied: { below: 0.5, dmg: 0.25, haste: 0.2, leech: 0.08 },
    basic: { name: 'Cleave', every: 0.72, range: 2.9, arc: 1.9, mult: 1.4,
      // (1.3) a string of four cuts, each its own (across, back, a thrust that steps in, and a wide finisher that
      // staggers); a pause of a moment and it starts again. The string as a whole hits harder than the old Cleave.
      combo: [
        { mult: 1.1, t: 0.78 },
        { mult: 1.2, t: 0.78 },
        { mult: 1.5, t: 0.85, arc: 1.1, range: 3.7, step: 1.2 },
        { mult: 2.4, t: 1.2, arc: 2.8, range: 3.3, stagger: 0.4 },
      ] },
    heavy: { name: 'Sundering Blow', charge: 0.35, full: 0.9, mult: [1.8, 3.2], range: 3.4, arc: 2.4, stagger: 0.6, step: 1.4, ...PERFECT_HEAVY },
    counter: { name: 'Riposte', mult: 3.4, range: 3.8, arc: 2.8, dash: 3.2 },
    plunge: { name: 'Falling Cut', mult: 2.0, radius: 2.8, fall: 22, stun: 0.4 },
    Q: { id: 'skyfall', name: 'Skyfall', mana: 25, cd: 8, range: 12, radius: 3.6, mult: 2.2, time: 0.55, stun: 1, text: 'Leap where you look and crash down, stunning what is under you for a second.' },
    E: { id: 'whirl', name: 'Whirlwind', mana: 10, beat: 6, cd: 6, radius: 3.2, every: 0.3, most: 4, mult: 0.6, manaText: '10, then 6 a beat', text: 'Hold to spin, cutting everything round you every beat; you can keep running. Each beat costs mana (or blood). Let go to stop.' },
    R: { id: 'oath', name: 'Crimson Oath', mana: 0, cd: 3, to: 0.4, cap: 0.49, leech: 0.25, roar: 3.6, mult: 1.5, manaText: 'a toggle: costs blood', text: 'A toggle. Cut yourself down to 40% health with a roar that hurts everything near: the blood you lose becomes mana. While it lasts you are always Bloodied, your hits heal a quarter of what they deal, and nothing lifts you above 49%. Press again to end it.' },
  },
  archer: {
    name: 'Sharpshooter', hp: 260, dmg: 20, mp: 120, regen: 6,
    passive: 'Long Watch: +4% damage for every metre past the first two (up to +40%). Steady Aim: every third Shot is a crit (double damage) and gives back 5 mana. Steady breath: standing still, mana comes back two and a half times as fast. Hold right-click to look down the scope.',
    longWatch: { per: 0.04, from: 2, most: 0.4 },
    steadyAim: { every: 3, mult: 2, mana: 5 },
    still: { after: 0.8, regen: 2.5 },
    basic: { name: 'Shot', every: 0.55, speed: 70, range: 45, mult: 1.0,
      // (1.3) a string of four: two Shots, a pair at once, and one that flies on through
      combo: [{ mult: 1.0, t: 0.9 }, { mult: 1.0, t: 0.9 }, { mult: 0.75, t: 1.0, pair: true }, { mult: 1.9, t: 1.25, pierce: true }] },
    heavy: { name: 'Charged Shot', charge: 0.35, full: 1.0, mult: [1.6, 3.2], speed: 110, ...PERFECT_HEAVY },
    counter: { name: 'Fan of Arrows', mult: 1.5, fan: 3, spread: 0.13 },
    Q: { id: 'ricochet', name: 'Ricochet', mana: 18, cd: 5, speed: 55, range: 40, mult: 1.0, bounces: 3, reach: 10, text: 'An arrow that glances from the beast it hits to the next within 10 m, and the next: up to four beasts. It glances off trees and rocks too (toward a beast, if one is near on that side): bank it round cover.' },
    E: { id: 'roll', name: 'Evasive Roll', mana: 12, cd: 6, dist: 6.5, time: 0.36, haste: 0.5, hasteFor: 3, text: 'Roll away (the way you move, or back): nothing can hit you mid-roll. Then shoot 50% faster for 3 s.' },
    R: { id: 'deadeye', name: 'Deadeye', mana: 30, cd: 16, draw: 0.5, pour: 40, pourFor: 1.5, mult: 5, perMana: 0.1, speed: 140, range: 80, falloff: [1, 0.7, 0.5], mark: 0.2, markFor: 5, pin: 1.5, manaText: '30, and more while you hold', text: 'Hold to draw: the longer you hold (up to 2 s), the more mana you pour into the arrow, each point +10% damage. Let go to loose it through up to three beasts: the second is Marked (takes 20% more for 5 s), the third Pinned (stunned 1.5 s).' },
  },
};
export const LACUNA_CLASSES = Object.keys(KITS);
/** (1.3) What a hero can ask for: a blow, the three skills, a heavy blow (H: down starts the charge, up lets it go), a dodge (D). */
export const ACTS = new Set(['basic', 'Q', 'E', 'R', 'H', 'D', 'V']);
/**
 * (1.3.2) Phasewalk: through the Dimension Link, half a step into the other side, where time runs slow. A gauge
 * (0 to `max`) fills only from fighting well: a perfect dodge, a counter, a perfect release, the last blow of a full
 * string. Full, V: for `time` seconds (your own) you move, strike, dodge and recover `haste` times as fast as the
 * world. Alone, the page slows the world to match (so it looks like time slowing); together nobody can slow the
 * server's world, so you are simply that much faster in it. Opened in the fight with Vesper, when the Link wakes.
 */
// (1.4.2) and the world round you is held in time: every beast within `hold.r` m of a Phasewalker all but stops
// (a great one, a world boss or a story foe, is only slowed), for everyone, alone or together; the walker himself is
// a little faster. `time` is now the world's seconds, the same alone and together.
// (1.4.2, rework) an ultimate: the gauge fills from every blow that lands and every dodge, and far more from playing
// well. V, full: time stops round you, your path strikes through the other side (a rift torn through everything
// held; arrows falling from rifts), and the damage dealt to what is held is kept, then bursts out (x`burst`) the
// moment time lets go of it.
export const PHASE = {
  max: 100, time: 5, haste: 1.5, burst: 1.3,
  hold: { r: 150, beast: 0.03, great: 0.2 }, // (1.4.3) everything in sight (150 m: as far as the land is drawn)
  gain: { hit: 2.5, hitEvery: 0.12, dodge: 6, perfect: 25, counter: 15, perfectHeavy: 18, finisher: 8 },
  strike: {
    warrior: { name: 'Rift Rend', at: 0.3, len: 16, w: 3.2, mult: 7 },
    archer: { name: 'Falling Tears', at: 0.3, volleys: 6, every: 0.32, mult: 1.4, most: 10, reach: 40 },
    novice: { name: 'Shatterfist', at: 0.3, r: 6, mult: 4 },
  },
};
const CALM = 6; // seconds without a fight before health comes back
// (1.2.1) Patience: a beast that cannot get at whoever it is after (they are far off, or it has been drawn well away
// from where they pulled it) gives up over PATIENCE seconds, with a bar to show it, instead of turning for home at once.
// It is measured from where it was pulled, not from its home, so a beast met at the edge of its ground does not
// reset the moment the fight starts. Hard stop: its leash again (up to HOME_MOST more) past its leash from home.
export const PATIENCE = 6;
/**
 * (1.3) The dodge (Shift, both paths): a quick dash the way you move (or back), untouchable while it lasts. Timed
 * just before a blow lands (a beast's swing within `perfect` seconds, or a world boss's slam about to fall on you), it
 * is a perfect dodge: the attacker staggers, a little mana comes back, and your next attack within `counterFor` is a
 * counter (much stronger). In a solo game the world slows a moment as well (the page does that).
 */
export const DODGE = { dist: 3.6, time: 0.26, guard: 0.28, cd: 0.55, perfect: 0.32, counterFor: 1.5, stagger: 0.9, mana: 0.08 };
/**
 * (1.5.1) Using the land. A heavy blow or the last of a string knocks a beast back (`heavy` m at a full charge,
 * `hook` for the string's last blow; `speed` m/s); knocked into something solid (a tree, a rock, a wall, a barrel) it
 * is slammed: hurt again (`mult` of a blow) and stunned (`stun` s). A Charged Shot drawn past `at` of its charge
 * pins a beast that stands within `near` m of something solid, for `time` s. Never a world boss, never a post.
 */
export const KNOCK = { speed: 11, heavy: 2.8, hook: 1.4, mult: 1.1, stun: 1.3 };
export const PIN = { at: 0.85, near: 1.0, time: 1.8 };
/** (1.5.2) A wolf that notices you howls: up to `most` of its pack within `r` m come too. */
export const PACK = { r: 12, most: 2 };
/**
 * (1.5.2) A move of their own. A Thornhog paws the ground (a lane is marked: `warn` s), then charges `dist` m along
 * it at `speed`: anyone in it is hurt (`mult` of a bite) unless rolling or in the air; if a tree or a rock stops it,
 * it is dazed (`daze` s). A Cairn Golem, close in, raises its arms (a ring is marked round it: `warn` s) and stamps:
 * everyone in the ring is hurt unless out of it, rolling or in the air. Never story beasts with their own numbers.
 */
export const MOVES = {
  hog: { charge: { every: 7, first: 2.5, min: 4.5, max: 12, warn: 0.85, speed: 14, dist: 12, w: 1.5, mult: 1.5, daze: 1.6 } },
  golem: { slam: { every: 9, first: 4, r: 3.4, warn: 1.1, mult: 1.3 } },
};
export const HOME_MOST = 40;
const hardLeash = (def) => def.leash + Math.min(def.leash + 10, HOME_MOST);
const RESPAWN = 45; // a beast comes back this long after it falls (if nobody is standing on its home)
const DOWN = 6; // seconds a hero is down
const REACH_UP = 2.6; // (1.5) how far above or below a blow can still reach (a roof is out of a wolf's reach)
const STEP_DOWN = 0.6; // (1.5) the most the ground may drop under a step and still be walked down, not fallen
export const JUMP = { up: 6.4, gravity: 21 }; // about a metre high, two thirds of a second in the air
/**
 * (0.99.35) Moving well, for those who want to: all of it optional (walk and jump as before and none of it matters).
 *  - momentum: speed above your stride is kept a moment on landing, then bleeds away (friction)
 *  - bunny hop: jump again within `hopWindow` of landing (or press it just before: `buffer`) and keep your speed,
 *    a little more each time (`hopGain`), up to `hopCap` times a run
 *  - slide (C, running): a burst along the ground (`slideBoost`), and jumping out of it flings you (`slideJumpGain`)
 *  - in the air: one double jump; kick off a tree, a rock or a wall (`kicks` before you land), which gives it back
 *  - rocks can be stood on
 *  - the Berserker's Skyfall bounce: jump as it lands (`bounceWindow`) and go up high; the Sharpshooter's recoil: a
 *    Shot fired down in mid-air throws you up and back, once a jump
 * Speeds are in runs (SPEED.run); none of it is faster than `cap` runs.
 */
export const MOVE = {
  accel: 70, airAccel: 16, friction: 6, buffer: 0.12, hopWindow: 0.14, hopGain: 1.07, hopCap: 1.7,
  slideBoost: 1.45, slideDur: 0.7, slideCd: 0.5, slideDrag: 2.6, slideJumpUp: 0.9, slideJumpGain: 1.2,
  doubleUp: 0.85, kickUp: 1.0, kickOut: 6, kicks: 3, bounceUp: 1.6, bounceWindow: 0.28, recoilUp: 1.15, recoilBack: 6, cap: 2.0,
};

export class LandWorld {
  constructor({ seed = LAND.seed, flat = false } = {}) {
    this.seed = seed;
    this.land = new Land(seed, { flat });
    this.rng = makeRng(seed ^ 0x5bd1e995);
    this.time = 0;
    this.players = new Map(); // pid -> player
    this.beasts = [];
    this.byChunk = Array.from({ length: CHUNKS * CHUNKS }, () => []); // beasts by home chunk
    this.allies = new Map(); // (1.5.16) the page's own companions (the Iron Hounds, beside you): beasts may turn on them; they take no harm
    this.chasing = new Set(); // (1.2.1) beasts chasing or going home, stepped even when their home chunk is not
    this.shots = []; // arrows in the air
    this.shotId = 0;
    this.events = [];
    this.stats = { awake: 0, looked: 0, active: 0 };
    this.lootRng = makeRng(seed ^ 0x10075eed); // (1.1) drops and elites: their own rng, so the rest of the land is as it was
    this.rifts = new Map(); // (1.1) pid -> an Ash Rift under way
    this.land.all(); // 64 chunks: a few milliseconds, and every beast's home is known from the start
    for (const ch of this.land.chunks) {
      for (const s of ch.spawns) {
        const def = BEASTS[s.type];
        const b = { id: this.beasts.length + 1, type: s.type, x: s.x, z: s.z, hx: s.x, hz: s.z, facing: this.rng() * 6.283, state: 'idle', t: this.rng() * 4, tx: s.x, tz: s.z, swipeT: 0, awake: false, hp: def.hp, maxHp: def.hp, dead: false, diedAt: 0, target: 0, chunk: ch.cz * CHUNKS + ch.cx };
        this.beasts.push(b);
        this.byChunk[b.chunk].push(b);
        this.promote(b);
      }
    }
    // (0.99.21) the training ground's posts: beasts that stand still, never strike back and never fall
    for (const t of trainingPosts()) {
      const { cx, cz } = chunkOf(t.x, t.z);
      const b = { id: this.beasts.length + 1, type: 'dummy', x: t.x, z: t.z, hx: t.x, hz: t.z, facing: Math.PI, state: 'idle', t: 0, tx: t.x, tz: t.z, swipeT: 0, awake: false, hp: BEASTS.dummy.hp, maxHp: BEASTS.dummy.hp, dead: false, diedAt: 0, target: 0, chunk: cz * CHUNKS + cx, ring: t.ring, hitAt: -99 };
      this.beasts.push(b);
      this.byChunk[b.chunk].push(b);
    }
    // (1.1) the world bosses: one for each wild ground, where it is wildest (the spawn of its kind furthest from town)
    this.bosses = [];
    for (const type of Object.keys(BOSSES)) {
      const far = this.beasts.filter((q) => q.type === type && !q.rank).sort((p, q) => dHypot(q.hx - TOWN.x, q.hz - TOWN.z) - dHypot(p.hx - TOWN.x, p.hz - TOWN.z))[0];
      if (!far) continue;
      // the beast whose home it takes is gone for good (it stood at the boss's feet)
      far.gone = true; far.dead = true;
      this.byChunk[far.chunk].splice(this.byChunk[far.chunk].indexOf(far), 1);
      const B = BOSSES[type], def = BEASTS[type];
      const { cx, cz } = chunkOf(far.hx, far.hz);
      const b = { id: this.beasts.length + 1, type, x: far.hx, z: far.hz, hx: far.hx, hz: far.hz, facing: 0, state: 'idle', t: 0, tx: far.hx, tz: far.hz, swipeT: 0, awake: false, dead: true, diedAt: 0, backAt: BOSS_FIRST, target: 0, chunk: cz * CHUNKS + cx, rank: 3, name: B.name, size: B.size, def: { ...def, name: B.name, hp: def.hp * B.hp, dmg: def.dmg * B.dmg, xp: def.xp * B.xp, r: def.r * B.size * 0.8, leash: 45, aggro: 16, every: def.every * 1.15 }, slamT: 3 };
      b.hp = b.maxHp = b.def.hp;
      this.beasts.push(b);
      this.byChunk[b.chunk].push(b);
      this.bosses.push(b);
    }
  }

  /**
   * (0.99.26) A story beast: one of the land's own (of `type`) taken from wherever it is and set down at (x, z), whole,
   * with `extra` laid on it (story: a name for the quest to count it by; def: its own numbers; ward; hidden).
   */
  borrowBeast(type, x, z, extra = {}) {
    const b = this.beasts.filter((q) => q.type === type && !q.story && !q.rift && q.rank !== 3 && !q.gone).sort((p, q) => dHypot(q.x - x, q.z - z) - dHypot(p.x - x, p.z - z))[0];
    if (!b) return null;
    const list = this.byChunk[b.chunk];
    list.splice(list.indexOf(b), 1);
    Object.assign(b, { dead: false, x, z, hx: x, hz: z, state: 'idle', target: 0, awake: false, swipeT: 1, stunUntil: 0, markUntil: 0, rank: 0, name: undefined, size: undefined, lv: 0, rift: undefined, def: undefined }, extra);
    b.maxHp = b.hp = (extra.def && extra.def.hp) || BEASTS[type].hp;
    b.chunk = chunkOf(x, z).i;
    this.byChunk[b.chunk].push(b);
    return b;
  }

  /** (1.5.15) Beasts on the chase pushed apart by their own sizes, the pair's overlap shared (in id order: the same everywhere). */
  spread() {
    const c = [];
    for (const b of this.beasts) if (!b.dead && b.state === 'chase' && b.type !== 'dummy' && !b.held) c.push(b);
    if (c.length < 2) return;
    for (let i = 0; i < c.length; i++) {
      const a = c[i], ra = (BEASTS[a.type].r || 0.6) * (a.size || 1);
      for (let j = i + 1; j < c.length; j++) {
        const b = c[j], rb = (BEASTS[b.type].r || 0.6) * (b.size || 1), want = (ra + rb) * 0.9;
        const dx = b.x - a.x, dz = b.z - a.z;
        if (Math.abs(dx) > want || Math.abs(dz) > want) continue;
        let d = dHypot(dx, dz), ux, uz;
        if (d < 1e-4) { const t = (a.id * 2.399) % 6.283; ux = dCos(t); uz = dSin(t); d = 0; } else { ux = dx / d; uz = dz / d; }
        if (d >= want) continue;
        const k = (want - d) / 2, wa = a.rank === 3 ? 0.1 : 1, wb = b.rank === 3 ? 0.1 : 1; // (a world boss barely moves)
        a.x -= ux * k * wa; a.z -= uz * k * wa;
        b.x += ux * k * wb; b.z += uz * k * wb;
      }
    }
  }

  /** A player arrives (by default at Sunmere's south gate). */
  addPlayer(pid, at = GATE, { cls = 'warrior', link = null, linked = false, vigour = 1, level = 1, phaseOn = false, memory = 0 } = {}) {
    const p = { pid, x: at.x, z: at.z, facing: -Math.PI / 2, mx: 0, mz: 0, pace: 'run', moving: false, speed: 0, cls: KITS[cls] ? cls : 'warrior', link: link || {}, linked: !!linked, vigour: Math.max(0.5, Math.min(1, vigour)), acts: [], y: 0, vy: 0, cd: { Q: 0, E: 0, R: 0 }, basicT: 0, dead: false, downT: 0, oath: false, guard: 0, calm: 99, burst: 0, leap: null, roll: null, whirl: null, draw: null, shotN: 0, still: 0, hasteT: 0, vx: 0, vz: 0, g: 0, landT: 1, jumpBuf: 0, air2: false, kicks: 0, recoil: false, slide: null, slideCd: 0, slamAt: -9, level: Math.max(1, Math.min(MAX_LEVEL, Math.floor(level) || 1)), phaseOn: !!phaseOn, phase: 0, phaseT: 0 };
    p.swim = false; // (1.5.1) a player can swim (the lake is no wall to him)
    this.land.pushOut(p, PLAYER_R);
    p.y = p.g = this.land.groundAt(p.x, p.z, 0); // (1.5) on the ground where he stands (hills: it is not always 0)
    this.players.set(pid, p);
    this.setMemory(pid, memory); // (1.5) the Link's Memories (and the fit they give)
    this.refit(p, true);
    return p;
  }

  removePlayer(pid) {
    this.players.delete(pid);
  }

  /** Health, mana and damage from class and Link (keeping how full they were). */
  refit(p, full = false) {
    // (0.99.22) the Link sleeps until the story wakes it: until then Eternal gear lends nothing here
    // (1.5) and only as much of it as he remembers: his Memories lend a share of his peak (a tenth at first, all of it at the end)
    const kit = KITS[p.cls], power = p.linked ? linkPower(p.link) * memoryShare(p.memory || 0) : 0;
    const hpK = full || !p.maxHp ? 1 : p.hp / p.maxHp, mpK = full || !p.maxMp ? 1 : p.mp / p.maxMp;
    p.mult = linkMult(power);
    p.maxHp = Math.round(kit.hp * p.mult * (p.vigour ?? 1) * levelHp(p.level || 1) * Math.max(0.3, 1 + M(p, 'hp'))); // (0.99.24) weak when he arrives; stronger day by day; (0.99.36) and by level; (0.99.37) talents
    p.maxMp = Math.round((kit.mp + power * 0.6) * (1 + M(p, 'mana'))); // ((1.5.15) Blood Magic keeps your mana now)
    p.hp = Math.max(1, Math.round(p.maxHp * hpK));
    p.mp = p.maxMp * mpK;
  }

  setClass(pid, cls) {
    const p = this.players.get(pid);
    if (!p || !KITS[cls] || p.cls === cls) return;
    p.cls = cls;
    p.cd = { Q: 0, E: 0, R: 0 };
    p.leap = p.roll = p.whirl = p.draw = null;
    p.oath = false;
    p.hasteT = 0;
    p.shotN = 0;
    this.refit(p);
  }

  /** (0.99.24) How strong the hero has grown (0.5 just through the tear, 1 once he has his strength back). */
  /**
   * (0.99.37) A hero's talents: the nodes of the web they have taken (checked: joined up from their path's start, no
   * more than their level allows; a set that is not is refused, and they have none).
   */
  setWeb(pid, ids) {
    const p = this.players.get(pid);
    if (!p) return false;
    const list = Array.isArray(ids) ? ids.filter((i) => Number.isInteger(i)).slice(0, 80) : [];
    const ok = valid(list, p.cls, p.level || 1);
    p.web = ok && list.length ? compile(list) : null;
    p.webIds = ok ? list : [];
    this.refit(p);
    return ok;
  }

  /** (0.99.36) A hero's level (health and might). */
  setLevel(pid, L) {
    const p = this.players.get(pid);
    if (!p) return;
    p.level = Math.max(1, Math.min(MAX_LEVEL, Math.floor(+L) || 1));
    if (p.wornRaw) { this.setGear(pid, p.wornRaw); return; } // (1.1) gear that waited for the level
    this.refit(p);
  }

  setVigour(pid, v) {
    const p = this.players.get(pid);
    if (!p) return;
    p.vigour = Math.max(0.5, Math.min(1, +v || 1));
    this.refit(p);
  }

  setLink(pid, link) {
    const p = this.players.get(pid);
    if (!p) return;
    p.link = link || {};
    this.refit(p);
  }

  /** (1.5) How many of his Memories are back (0 to MEMORY_MAX): a share of his peak, and the Link's perks. */
  setMemory(pid, m) {
    const p = this.players.get(pid);
    if (!p) return;
    p.memory = Math.max(0, Math.min(MEMORY_MAX, m | 0));
    p.mem = memoryPerks(p.memory);
    p.memMods = { critMult: p.mem.critMult };
    this.refit(p);
  }

  /** What a player wants: a direction on the ground (mx, mz; length up to 1) and a pace. */
  input(pid, { mx = 0, mz = 0, pace = 'run' } = {}) {
    const p = this.players.get(pid);
    if (!p) return;
    const len = dHypot(mx, mz);
    p.mx = len > 1 ? mx / len : mx;
    p.mz = len > 1 ? mz / len : mz;
    p.pace = SPEED[pace] ? pace : 'run';
  }

  /**
   * A blow or a skill (k: 'basic', 'Q', 'E', 'R'), aimed at the point (ax, az) on the ground. `up`: the key was
   * let go (a held skill, Whirlwind or Deadeye, ends or looses).
   */
  act(pid, k, ax, az, up = false, down = false) {
    const p = this.players.get(pid);
    if (!p || p.acts.length >= 6 || !ACTS.has(k)) return;
    p.acts.push({ k, ax, az, up: !!up, down: !!down });
  }

  /** (0.99.25) Where a drawn Deadeye points now: it follows the aim (the scope, the crosshair) until it is loosed. */
  aim(pid, ax, az) {
    const p = this.players.get(pid);
    if (p && p.charge) return this.aimCharge(p, ax, az); // (1.3) a heavy blow being charged
    if (!p || !p.draw || !Number.isFinite(ax) || !Number.isFinite(az)) return;
    const dx = ax - p.x, dz = az - p.z, d = dHypot(dx, dz);
    if (!(d > 0.01)) return;
    p.draw.dx = dx / d;
    p.draw.dz = dz / d;
    p.facing = dAtan2(dz, dx);
  }

  /** Could this hero pay `cost` mana now (a Berserker may pay what he lacks in blood)? */
  canPay(p, cost) {
    if (KEY(p, 'bloodMagic') && p.mp < cost) return p.hp - (cost - p.mp) >= p.maxHp * 0.1; // (1.5.15) Blood Magic: short of mana, the rest from health (never below a tenth)
    if (p.mp >= cost) return true;
    if (p.cls !== 'warrior') return false;
    const B = KITS.warrior.blood;
    return p.hp - (cost - p.mp) * B.perMana * p.maxHp >= p.maxHp * B.floor;
  }

  /** Pay `cost` mana (or, for a Berserker, what he lacks in blood). False if it cannot be paid. */
  pay(p, cost) {
    if (!this.canPay(p, cost)) return false;
    if (KEY(p, 'bloodMagic') && p.mp < cost) { const short = cost - p.mp; p.mp = 0; p.hp -= short; if (short > 0) this.emit('blood', { pid: p.pid, n: Math.round(short), x: p.x, z: p.z }); return true; }
    if (p.mp >= cost) { p.mp -= cost; return true; }
    const blood = Math.round((cost - p.mp) * KITS.warrior.blood.perMana * p.maxHp);
    p.mp = 0;
    p.hp -= blood;
    this.emit('blood', { pid: p.pid, n: blood, x: p.x, z: p.z });
    return true;
  }

  /** Bloodied (a Berserker under half health, or under his Oath). */
  bloodied(p) {
    return p.cls === 'warrior' && (p.oath || p.hp < p.maxHp * KITS.warrior.bloodied.below);
  }

  /** The most health a hero may have now (a Berserker under his Oath: 49%). */
  hpCap(p) {
    return p.oath ? Math.floor(p.maxHp * KITS.warrior.R.cap) : p.maxHp;
  }

  /**
   * Space. (0.99.35) Remembered a moment (`MOVE.buffer`): from the ground a hop (or a bunny hop, a slide-jump, a
   * Skyfall bounce); in the air a wall kick or the double jump; just before landing, a hop the instant you land.
   * Nothing can be dodged by it.
   */
  jump(pid) {
    const p = this.players.get(pid);
    if (!p || p.dead || p.roll) return false;
    p.jumpBuf = MOVE.buffer;
    if (p.leap) return true; // remembered for the landing: the Skyfall bounce
    this.tryJump(p);
    return true;
  }

  /** (0.99.35) C: a slide, running, on the ground. */
  slide(pid) {
    const p = this.players.get(pid);
    if (!p || p.dead || p.leap || p.roll || p.draw || (p.whirl && !KEY(p, 'dervish')) || p.slide || p.slideCd > 0) return false;
    if (p.y > p.g + 0.01 || p.vy > 0) return false;
    const run = SPEED.run, sp = dHypot(p.vx, p.vz);
    if (sp < run * 0.7) return false;
    const k = Math.max(sp, run * MOVE.slideBoost) / sp;
    p.vx *= k; p.vz *= k;
    p.slide = { t: MOVE.slideDur };
    this.emit('cast', { pid: p.pid, skill: 'slide', x: p.x, z: p.z, dur: MOVE.slideDur });
    return true;
  }

  /** (0.99.35) Speed over the ground, held to the cap. */
  capSpeed(p, most = (MOVE.cap + Math.max(0, M(p, 'move'))) * SPEED.run) {
    const sp = dHypot(p.vx, p.vz);
    if (sp > most) { p.vx *= most / sp; p.vz *= most / sp; }
  }

  /** (0.99.35) A remembered jump, if it can go now. */
  tryJump(p) {
    if (!(p.jumpBuf > 0) || p.dead || p.leap || p.roll || p.swim) return; // (1.5.1) no jumping out of deep water
    const run = SPEED.run, U = JUMP.up * (1 + M(p, 'jump')); // (0.99.37) talents: higher
    const ground = p.y <= p.g + 0.01 && p.vy <= 0;
    let kind = null;
    if (ground) {
      const sp = dHypot(p.vx, p.vz);
      if (p.slide) {
        kind = 'slideJump';
        p.vy = U * MOVE.slideJumpUp;
        p.vx *= MOVE.slideJumpGain; p.vz *= MOVE.slideJumpGain;
        p.slide = null;
        p.slideCd = MOVE.slideCd;
      } else if (p.cls === 'warrior' && this.time - p.slamAt <= MOVE.bounceWindow) {
        kind = 'bounce';
        p.vy = U * MOVE.bounceUp;
      } else if (p.landT <= MOVE.hopWindow && sp > run * 0.9) { // ((1.5.15) Unbreakable hops again)
        kind = 'bhop';
        p.vy = U;
        const k = Math.min(sp * MOVE.hopGain, run * (MOVE.hopCap + M(p, 'hopCap'))) / sp;
        if (k > 1) { p.vx *= k; p.vz *= k; }
      } else {
        kind = 'jump';
        p.vy = U;
      }
      p.air2 = false; p.kicks = 0; p.recoil = false;
    } else {
      // near the ground and falling: keep it for the landing (a bunny hop); just off it, rising: not yet
      if (p.vy < 0 && p.y - p.g < 0.4) return;
      if (p.vy > 0 && p.y - p.g < 0.15) return;
      const wall = p.kicks < MOVE.kicks + M(p, 'kicks') ? this.land.wallAt(p.x, p.z, p.y, PLAYER_R) : null;
      if (wall) {
        kind = 'kick';
        // off the wall: out from it, keeping the speed along it
        const along = p.vx * -wall.nz + p.vz * wall.nx;
        p.vx = wall.nx * MOVE.kickOut + -wall.nz * along;
        p.vz = wall.nz * MOVE.kickOut + wall.nx * along;
        p.vy = U * MOVE.kickUp;
        p.kicks++;
        p.air2 = false; // a kick gives the double jump back
        p.facing = dAtan2(p.vz, p.vx);
      } else if (!p.air2 || (KEY(p, 'featherfall') && p.air2 === true)) {
        // (0.99.37) Featherfall: a third jump
        kind = 'jump2';
        p.vy = U * MOVE.doubleUp;
        p.air2 = p.air2 ? 2 : true;
      } else return;
    }
    this.capSpeed(p);
    p.jumpBuf = 0;
    this.emit('cast', { pid: p.pid, skill: kind === 'bhop' || kind === 'jump' ? 'jump' : kind, x: p.x, z: p.z, bhop: kind === 'bhop' ? 1 : 0 });
  }

  /** Could this blow or skill go now (for the browser, to show it ready, and not to send what would be refused)? */
  ready(p, k) {
    if (!p || p.dead || p.leap || p.roll || p.draw) return false;
    if (p.swim && !SWIM.acts.includes(k)) return false; // (1.5.1) swimming: a dash, and nothing else
    if (k === 'basic') return p.basicT <= 0 && !p.whirl && !p.charge;
    if (k === 'D') return p.dodgeCd <= 0 || p.dodgeCd === undefined;
    if (k === 'V') return !!p.phaseOn && p.phase >= PHASE.max && !(p.phaseT > 0);
    if (k === 'H') return !!KITS[p.cls].heavy && !p.whirl && !p.charge && !p.plunge;
    const s = KITS[p.cls][k];
    return !!s && p.cd[k] <= 0 && this.canPay(p, s.mana) && !p.whirl;
  }

  step(dt = TICK) {
    this.time += dt;
    for (const p of this.players.values()) {
      // (1.3.2) in a Phasewalk, everything of yours runs `haste` times as fast as the world
      const pdt = p.phaseT > 0 ? dt * PHASE.haste : dt;
      this.stepPlayer(p, pdt);
      if (p.phaseT > 0 && (p.phaseT -= dt) <= 0) { p.phaseT = 0; this.emit('cast', { pid: p.pid, skill: 'phaseEnd', x: p.x, z: p.z }); }
    }
    // (1.4.2) who is Phasewalking, and so holding the world round them still
    const holders = [];
    for (const p of this.players.values()) if (p.phaseT > 0 && !p.dead) holders.push(p);
    this.stepShots(dt);
    if (this.noBeasts) return; // (online, in a browser) the server runs the beasts
    for (const b of this.bosses) if (b.dead && this.time >= b.backAt) this.revive(b); // (1.1) a world boss, back
    if (this.rifts.size) this.stepRifts(dt);
    // Which chunks are live: each player's and the ones round it (WAKE is under a chunk across).
    const live = new Set();
    for (const p of this.players.values()) {
      const { cx, cz } = chunkOf(p.x, p.z);
      for (let dz = -1; dz <= 1; dz++)
        for (let dx = -1; dx <= 1; dx++) {
          const x = cx + dx, z = cz + dz;
          if (x >= 0 && z >= 0 && x < CHUNKS && z < CHUNKS) live.add(z * CHUNKS + x);
        }
    }
    let awake = 0, looked = 0;
    for (const i of live) {
      for (const b of this.byChunk[i]) {
        looked++;
        if (b.dead) {
          if (b.rank !== 3 && this.time - b.diedAt >= RESPAWN && !this.someoneNear(b.hx, b.hz, 25)) this.revive(b);
          continue;
        }
        const near = this.nearest(b);
        b.awake = (!!near && near.d < WAKE) || b.state === 'chase'; // (1.4.2) a chaser with nobody to see (all in scenes) still gives up
        if (!b.awake) { this.letGo(b); continue; }
        awake++;
        this.think(b, near || { p: null, d: Infinity }, dt * this.holdOf(b, holders));
      }
    }
    // (1.2.1) a beast drawn out of the chunks round you (its home is further off) still chases, and gives up, and goes
    // home: it used to stand where it was, mid-chase, until you came back
    for (const b of this.chasing) {
      if (b.dead || b.state === 'idle') { this.chasing.delete(b); continue; }
      if (live.has(b.chunk)) continue;
      const near = this.nearest(b);
      b.awake = true;
      awake++;
      this.think(b, near || { p: null, d: Infinity }, dt * this.holdOf(b, holders));
    }
    // (1.5.15) beasts on the chase keep apart (two wolves of a pack ran into one spot and stood inside each other)
    this.spread();
    // (1.4.2) the Phasewalk's own blows, once what they strike is held
    for (const p of holders) if (p.phaseStrike) this.phaseStrike(p, dt);
    this.stats = { awake, looked, active: live.size };
  }

  stepPlayer(p, dt) {
    p.basicT -= dt;
    p.cd.Q -= dt; p.cd.E -= dt; p.cd.R -= dt;
    p.guard -= dt;
    p.calm += dt;
    p.dodgeCd = (p.dodgeCd || 0) - dt;
    p.counterT = (p.counterT || 0) - dt;
    if (p.charge) { p.charge.t += dt; if (p.charge.t > (KITS[p.cls].heavy ? KITS[p.cls].heavy.full : 1) + 1.2) this.heavy(p); } // (1.3) held too long: it goes
    p.hasteT -= dt;
    if (p.dead) {
      p.downT -= dt;
      p.acts.length = 0;
      if (p.downT <= 0) {
        p.dead = false;
        p.y = p.vy = 0;
        p.hp = p.maxHp;
        p.mp = p.maxMp;
        p.x = GATE.x; p.z = GATE.z;
        p.leap = p.roll = p.whirl = p.draw = p.charge = null;
        p.plunge = false;
        p.oath = false;
        this.land.pushOut(p, PLAYER_R);
        this.emit('up', { pid: p.pid, x: p.x, z: p.z });
      }
      return;
    }
    // mana back: the Berserker little (his blows win it), the Sharpshooter more, and more again standing still
    const kit = KITS[p.cls];
    p.still = p.moving || p.leap || p.roll || p.whirl ? 0 : p.still + dt;
    const breath = kit.still && p.still >= kit.still.after ? kit.still.regen : 1;
    p.mp = Math.min(p.maxMp, p.mp + kit.regen * breath * (1 + M(p, 'regen')) * dt);
    p.jumpBuf -= dt;
    p.slideCd -= dt;
    if (!p.driven) this.fall(p, dt);
    if (p.calm > CALM && p.hp < this.hpCap(p)) p.hp = Math.min(this.hpCap(p), p.hp + p.maxHp * 0.05 * (1 + M(p, 'life')) * dt);
    // Walking (moves made by the browser itself, on the server, are taken as they come: see room.js)
    if (!p.driven && !p.leap && !p.roll) this.walk(p, dt);
    else if (!p.driven) { p.vx = p.vz = 0; p.slide = null; }
    if (p.faceT > 0) p.faceT -= dt;
    for (const a of p.acts.splice(0)) this.doAct(p, a);
    // What is under way
    if (p.leap) {
      const L = p.leap;
      L.t += dt;
      const k = Math.min(1, L.t / L.dur);
      if (!p.driven) { p.x = L.fx + (L.tx - L.fx) * k; p.z = L.fz + (L.tz - L.fz) * k; }
      if (k >= 1) {
        p.leap = null;
        if (!p.driven) { p.x = L.tx; p.z = L.tz; this.land.pushOut(p, PLAYER_R); }
        const s = KITS.warrior.Q;
        p.slamAt = this.time; // (0.99.35) jump now: the bounce
        p.vx = p.vz = 0;
        this.tryJump(p);
        this.emit('slam', { pid: p.pid, x: L.tx, z: L.tz, r: s.radius });
        this.area(p, L.tx, L.tz, s.radius * (1 + M(p, 'area')), s.mult, s.stun);
      }
    }
    if (p.roll) {
      const R = p.roll;
      R.t += dt;
      const k = Math.min(1, R.t / R.dur);
      if (!p.driven) { p.x = R.fx + (R.tx - R.fx) * k; p.z = R.fz + (R.tz - R.fz) * k; this.land.pushOut(p, PLAYER_R); }
      if (k >= 1) {
        p.roll = null;
        if (R.strike) this.strike(p, R.strike); // (1.3) a counter's dash ends in its cut
      }
    }
    if (p.whirl) {
      // (0.99.21) held: a beat every 0.3 s, each after the first paid for (mana or blood), until let go (two beats
      // at least), three seconds, or nothing left to pay with
      const W = p.whirl, s = KITS.warrior.E;
      W.t += dt;
      W.next -= dt;
      if (W.next <= 0) {
        const done = (!W.held && W.beats >= 2) || W.t > s.most;
        const free = KEY(p, 'dervish') && W.t <= 1; // (0.99.37) Dervish: the first second is free
        if (done || (W.beats > 0 && !free && !this.pay(p, s.beat * (1 - Math.min(0.6, M(p, 'whirlCost')))))) this.endWhirl(p);
        else {
          W.next += s.every;
          W.beats++;
          this.area(p, p.x, p.z, s.radius * (1 + M(p, 'area')), s.mult); // (Whirlwind spends; only Cleave wins mana back)
        }
      }
    }
    if (p.draw) {
      // (0.99.21) drawn for half a second, then every moment held pours more mana in (up to 1.5 s more)
      const D = p.draw, s = KITS.archer.R;
      D.t += dt;
      if (D.t > s.draw && D.held && D.t <= s.draw + s.pourFor) {
        const more = Math.min(p.mp, s.pour * (1 + M(p, 'pour')) * dt);
        p.mp -= more;
        D.poured += more;
      }
      if ((D.t >= s.draw && !D.held) || D.t >= s.draw + s.pourFor) {
        this.shoot(p, D.dx, D.dz, s.speed, s.range, s.mult + s.perMana * D.poured, true, 'deadeye');
        this.emit('cast', { pid: p.pid, skill: 'loose', x: p.x, z: p.z, poured: Math.round(D.poured) });
        p.draw = null;
      }
    }
  }

  /**
   * (0.99.35) Feet: under gravity when off the ground (the land, or the top of a rock); landing starts the bunny-hop
   * clock; walking off a rock's edge, you fall.
   */
  fall(p, dt) {
    // (1.5.1) in the lake, past where he can wade: he floats at the surface, and the water is his ground
    const floatY = WATER.y - WATER.float;
    const swim = !p.dead && inLake(p.x, p.z) && this.land.heightAt(p.x, p.z) < floatY;
    if (swim !== p.swim) {
      p.swim = swim;
      this.emit('swim', { pid: p.pid, on: swim ? 1 : 0, x: p.x, z: p.z });
      if (swim) { p.slide = null; p.charge = null; p.whirl = null; p.draw = null; } // (nothing of that in the water)
    }
    const air = p.y > (swim ? Math.max(p.g, floatY) : p.g) + 0.005 || p.vy > 0;
    if (air) {
      p.vy -= JUMP.gravity * dt;
      p.y += p.vy * dt;
      p.g = this.land.groundAt(p.x, p.z, p.y); if (swim) p.g = Math.max(p.g, floatY);
      if (p.y <= p.g) {
        p.y = p.g; p.vy = 0; p.landT = 0; p.kicks = 0; p.air2 = false; p.recoil = false;
        if (p.plunge) {
          // (1.3) a plunge lands: everything round you is hurt and shaken
          p.plunge = false;
          const P = KITS[p.cls].plunge;
          this.emit('slam', { pid: p.pid, x: p.x, z: p.z, r: P.radius, kind: 'plunge' });
          this.area(p, p.x, p.z, P.radius * (1 + M(p, 'area')), P.mult, P.stun);
        }
        this.tryJump(p); // pressed just before landing: away again at once
      }
    } else {
      p.landT += dt;
      p.g = this.land.groundAt(p.x, p.z, p.y); if (swim) p.g = Math.max(p.g, floatY);
      // (1.5) down a slope you stay on your feet (the ground meets you); off an edge (a roof, a big rock) you fall
      if (p.g < p.y - STEP_DOWN) { p.vy = 0; } // walked off an edge: falling next step
      else p.y = p.g;
      this.tryJump(p);
    }
  }

  /**
   * (0.99.35) Moving: speed kept as a velocity. On the ground you reach your stride almost at once (so it feels as
   * before), and anything faster bleeds off once you have been down a moment; sliding, you glide and steer a
   * little; in the air you steer, but cannot gain speed by it.
   */
  walk(p, dt) {
    const len = Math.min(1, dHypot(p.mx, p.mz));
    // (0.99.21) a Whirlwind keeps running, a drawn bow creeps; (0.99.24) and a weak boy is slower
    const slow = (p.draw ? 0.45 : p.charge ? 0.5 : p.whirl ? 0.8 : 1) * (0.7 + 0.3 * (p.vigour ?? 1));
    const stride = SPEED[p.pace] * slow * Math.max(0.5, 1 + M(p, 'move')) * (p.swim ? SWIM.speed : 1); // (0.99.37) talents: faster; (1.5.1) slower swimming
    const wx = len > 0.05 ? (p.mx / dHypot(p.mx, p.mz)) * stride * len : 0, wz = len > 0.05 ? (p.mz / dHypot(p.mx, p.mz)) * stride * len : 0;
    const ground = p.y <= p.g + 0.01 && p.vy <= 0;
    let sp = dHypot(p.vx, p.vz);
    if (p.slide) {
      p.slide.t -= dt;
      const drag = Math.max(0, sp - MOVE.slideDrag * dt);
      if (len > 0.05 && sp > 0.01) {
        // steer, gently
        const k = Math.min(1, dt * 3), nx = p.vx / sp + (wx / (stride || 1) - p.vx / sp) * k, nz = p.vz / sp + (wz / (stride || 1) - p.vz / sp) * k, n = dHypot(nx, nz) || 1;
        p.vx = (nx / n) * drag; p.vz = (nz / n) * drag;
      } else if (sp > 0) { p.vx *= drag / sp; p.vz *= drag / sp; }
      if (p.slide.t <= 0 || drag < SPEED.run * 0.5 || !ground) { p.slide = null; p.slideCd = MOVE.slideCd; }
    } else if (ground) {
      if (sp > stride + 0.05 && len > 0.05 && p.landT > MOVE.hopWindow) {
        // faster than your stride: steer, and lose the extra
        const ns = Math.max(stride, sp - MOVE.friction * (KEY(p, 'momentum') ? 0.5 : 1) * dt), k = Math.min(1, dt * 10); // (0.99.37) Momentum: kept longer
        const nx = p.vx / sp + (wx / stride - p.vx / sp) * k, nz = p.vz / sp + (wz / stride - p.vz / sp) * k, n = dHypot(nx, nz) || 1;
        p.vx = (nx / n) * ns; p.vz = (nz / n) * ns;
      } else if (sp > stride + 0.05 && len > 0.05) {
        // just landed: the speed is kept (the bunny hop's moment)
      } else {
        const ex = wx - p.vx, ez = wz - p.vz, e = dHypot(ex, ez), step = MOVE.accel * dt;
        if (e <= step) { p.vx = wx; p.vz = wz; } else { p.vx += (ex / e) * step; p.vz += (ez / e) * step; }
      }
    } else if (len > 0.05) {
      // the air: steer toward where you are pushing, never faster than you were (or your stride)
      const most = Math.max(sp, stride);
      p.vx += (wx / stride) * MOVE.airAccel * dt;
      p.vz += (wz / stride) * MOVE.airAccel * dt;
      const n = dHypot(p.vx, p.vz);
      if (n > most) { p.vx *= most / n; p.vz *= most / n; }
    }
    sp = dHypot(p.vx, p.vz);
    p.moving = sp > 0.3 || len > 0.05;
    p.speed = sp;
    if (sp > 0.001) {
      p.x += p.vx * dt;
      p.z += p.vz * dt;
      // (0.99.27) not mid-swing; (1.3.2) nor charging a heavy blow: it faces where it is aimed (walking back, it
      // turned to its feet one moment and its aim the next, every frame: the jitter)
      if (!p.draw && !p.charge && !(p.faceT > 0)) p.facing = len > 0.05 ? dAtan2(p.mz, p.mx) : dAtan2(p.vz, p.vx);
      if (this.land.pushOut(p, PLAYER_R) && p.y <= p.g + 0.01) {
        // ran into something: lose the speed into it
        const back = dHypot(p.vx, p.vz);
        if (back > stride) { p.vx *= stride / back; p.vz *= stride / back; }
      }
    }
  }

  endWhirl(p) {
    p.whirl = null;
    p.cd.E = KITS.warrior.E.cd * (1 - Math.min(0.4, M(p, 'cdr')));
    this.emit('cast', { pid: p.pid, skill: 'whirlEnd', x: p.x, z: p.z });
  }

  /** Battle Rhythm: mana back for the beasts a Cleave hit. */
  rhythm(p, hits) {
    if (p.cls !== 'warrior' || !hits) return;
    const R = KITS.warrior.rhythm;
    p.mp = Math.min(p.maxMp, p.mp + Math.min(R.most, hits * R.mana));
  }

  doAct(p, { k, ax, az, up, down }) {
    if (up) {
      // a held skill let go: the spin winds down, the arrow flies (once drawn)
      if (k === 'E' && p.whirl) p.whirl.held = false;
      if (k === 'R' && p.draw) { p.draw.held = false; if (ax || az) this.aim(p.pid, ax, az); } // loosed where it points now
      if (k === 'H' && p.charge) { if (ax || az) this.aimCharge(p, ax, az); this.heavy(p); } // (1.3) a heavy blow let go
      return;
    }
    if (k === 'D') return this.dodge(p, ax, az);
    if (k === 'V') return this.phasewalk(p);
    if (k === 'H') {
      // (1.3) the heavy blow's charge begins (the blow itself goes when the button is let go)
      if (!this.ready(p, 'H')) return;
      p.charge = { t: 0, dx: dCos(p.facing), dz: dSin(p.facing) };
      this.aimCharge(p, ax, az);
      p.calm = 0;
      this.emit('cast', { pid: p.pid, skill: 'charge', x: p.x, z: p.z, full: KITS[p.cls].heavy.full });
      return;
    }
    if (k === 'R' && p.cls === 'warrior' && p.oath && p.cd.R <= 0 && !p.dead) {
      // the Oath ended (a toggle)
      p.oath = false;
      p.cd.R = KITS.warrior.R.cd;
      this.emit('cast', { pid: p.pid, skill: 'oathEnd', x: p.x, z: p.z });
      return;
    }
    if (!this.ready(p, k)) return;
    let dx = ax - p.x, dz = az - p.z;
    const d = dHypot(dx, dz);
    if (!(d > 0.01)) { dx = dCos(p.facing); dz = dSin(p.facing); } else { dx /= d; dz /= d; }
    const kit = KITS[p.cls];
    p.calm = 0;
    if (k === 'basic') {
      // faster when Bloodied (Berserker) or just after a roll (Sharpshooter)
      const haste = 1 + (this.bloodied(p) ? KITS.warrior.bloodied.haste : 0) + (p.hasteT > 0 ? KITS.archer.E.haste : 0);
      const melee = p.cls === 'warrior' || p.cls === 'novice';
      // (1.3) just after a perfect dodge: the counter
      if (p.counterT > 0 && kit.counter) return this.counter(p, dx, dz, haste);
      // (1.3) in the air (a sword or fists): a plunge, straight down onto what is below
      if (melee && kit.plunge && p.y > p.g + 0.6 && !p.plunge && !p.driven) {
        p.plunge = true;
        p.vy = -kit.plunge.fall;
        p.vx *= 0.3; p.vz *= 0.3;
        p.facing = dAtan2(dz, dx);
        p.basicT = 0.4;
        p.combo = -1;
        this.emit('cast', { pid: p.pid, skill: 'plunge', x: p.x, z: p.z, f: p.facing });
        return;
      }
      // (1.3) the next blow of the string (or the first, after a pause)
      const C = kit.basic.combo || [{ mult: 1, t: 1 }];
      const n = this.time - (p.comboAt ?? -9) <= (p.comboEvery || 0) + 0.75 ? ((p.combo ?? -1) + 1) % C.length : 0;
      const c = C[n];
      const every = (kit.basic.every * c.t) / (haste * Math.max(0.4, 1 + M(p, 'aspd'))); // (0.99.37) talents: attack speed
      p.combo = n; p.comboAt = this.time; p.comboEvery = every;
      if (n === C.length - 1) this.addPhase(p, PHASE.gain.finisher);
      p.basicT = every;
      p.facing = dAtan2(dz, dx);
      p.faceT = Math.min(0.45, every * 0.8); // (0.99.27) he turns to the cut and holds it while it lands
      const arc = c.arc ?? kit.basic.arc, range = c.range ?? kit.basic.range;
      this.emit('cast', melee ? { pid: p.pid, skill: 'basic', x: p.x, z: p.z, every, f: p.facing, arc, r: range, n } : { pid: p.pid, skill: 'basic', x: p.x, z: p.z, every, n });
      if (melee) {
        if (c.step) this.lunge(p, dx, dz, c.step, 0.12);
        const hit = this.cleave(p, dx, dz, { mult: c.mult, arc, range, stagger: c.stagger, knock: n === C.length - 1 ? KNOCK.hook : 0 });
        if (p.cls === 'warrior') this.rhythm(p, hit);
      } else {
        // Steady Aim: every third Shot a crit, and a little mana back
        const A = kit.steadyAim;
        p.shotN++;
        // (0.99.37) Patience: not every third Shot, but any after a second without shooting
        const crit = p.shotN % A.every === 0 || (KEY(p, 'patience') && this.time - (p.lastShot ?? -9) >= 1); // (1.5.15) Patience adds, takes nothing away
        p.lastShot = this.time;
        if (crit) p.mp = Math.min(p.maxMp, p.mp + A.mana);
        // (1.3) the string: a pair at the third, one that flies on through at the fourth
        const cm = c.mult * (crit ? A.mult : 1);
        if (c.pair) for (const sgn of [-1, 1]) { const a = sgn * 0.05, co = dCos(a), sn = dSin(a); this.shoot(p, dx * co - dz * sn, dx * sn + dz * co, kit.basic.speed, kit.basic.range, cm, false, 'arrow', { crit }); }
        else this.shoot(p, dx, dz, kit.basic.speed * (c.pierce ? 1.3 : 1), kit.basic.range, cm, !!c.pierce, c.pierce ? 'pierce' : 'arrow', { crit, ...(c.pierce ? { hit: [] } : {}) });
        // (0.99.37) talents: split arrows, either side, a third as strong
        for (let f = 1; f <= M(p, 'fork'); f++) for (const sgn of [-1, 1]) {
          const a = sgn * 0.2 * f, c = dCos(a), sn = dSin(a);
          this.shoot(p, dx * c - dz * sn, dx * sn + dz * c, kit.basic.speed, kit.basic.range, (kit.basic.mult / 3) * (crit ? A.mult : 1), false, 'arrow', { crit });
        }
        // (0.99.35) the recoil: a Shot down from the air throws you up and back (once a jump)
        if (down && !p.recoil && p.y > p.g + 0.3 && !p.driven) {
          p.recoil = true;
          p.vy = Math.max(p.vy, JUMP.up * MOVE.recoilUp);
          p.vx -= dx * MOVE.recoilBack; p.vz -= dz * MOVE.recoilBack;
          this.capSpeed(p);
          this.emit('cast', { pid: p.pid, skill: 'recoil', x: p.x, z: p.z });
        }
      }
      return;
    }
    const s = kit[k];
    if (!this.pay(p, s.mana)) return;
    if (s.id !== 'whirl') p.cd[k] = s.cd * (1 - Math.min(0.4, M(p, 'cdr'))); // (a Whirlwind's cooldown starts when it ends; (0.99.37) talents: faster)
    if (s.id !== 'roll') { p.facing = dAtan2(dz, dx); p.faceT = 0.4; }
    if (s.id === 'skyfall') {
      const far = Math.min(s.range, d);
      const t = { x: p.x + dx * far, z: p.z + dz * far };
      this.land.pushOut(t, PLAYER_R);
      p.leap = { fx: p.x, fz: p.z, tx: t.x, tz: t.z, t: 0, dur: s.time };
      p.burst += dHypot(t.x - p.x, t.z - p.z) + 2;
      this.emit('cast', { pid: p.pid, skill: 'leap', x: p.x, z: p.z, tx: t.x, tz: t.z, dur: s.time });
    } else if (s.id === 'whirl') {
      p.whirl = { next: 0.05, beats: 0, t: 0, held: true };
      this.emit('cast', { pid: p.pid, skill: 'whirl', x: p.x, z: p.z, dur: s.most });
    } else if (s.id === 'oath') {
      // cut down to 40%: the blood becomes mana; a roar round him
      const to = Math.floor(p.maxHp * s.to);
      const lost = Math.max(0, p.hp - to);
      p.hp = Math.min(p.hp, to);
      p.mp = Math.min(p.maxMp, p.mp + lost / (KITS.warrior.blood.perMana * p.maxHp));
      p.oath = true;
      if (lost > 0) this.emit('blood', { pid: p.pid, n: lost, x: p.x, z: p.z });
      this.emit('cast', { pid: p.pid, skill: 'oath', x: p.x, z: p.z });
      this.area(p, p.x, p.z, s.roar, s.mult);
    } else if (s.id === 'ricochet') {
      this.shoot(p, dx, dz, s.speed, s.range, s.mult, false, 'arrow', { bounce: s.bounces + M(p, 'bounce') });
      this.emit('cast', { pid: p.pid, skill: 'ricochet', x: p.x, z: p.z });
    } else if (s.id === 'roll') {
      // the way you are moving; standing still, back away from where you look
      let rx = p.mx, rz = p.mz;
      const m = dHypot(rx, rz);
      if (m > 0.1) { rx /= m; rz /= m; } else { rx = -dx; rz = -dz; }
      const dist = s.dist * (1 + M(p, 'rollFar')); // (0.99.37) talents: further
      const t = { x: p.x + rx * dist, z: p.z + rz * dist };
      this.land.pushOut(t, PLAYER_R);
      p.roll = { fx: p.x, fz: p.z, tx: t.x, tz: t.z, t: 0, dur: s.time };
      p.guard = s.time;
      p.hasteT = s.time + s.hasteFor;
      p.burst += dist + 1;
      this.emit('cast', { pid: p.pid, skill: 'roll', x: p.x, z: p.z, tx: t.x, tz: t.z, dur: s.time });
    } else if (s.id === 'deadeye') {
      p.draw = { t: 0, dx, dz, poured: 0, held: true };
      this.emit('cast', { pid: p.pid, skill: 'deadeye', x: p.x, z: p.z, dur: s.draw + s.pourFor });
    }
  }

  /** How hard this hero hits now: the Link, and (Berserker) Bloodied. */
  might(p, kind = '') {
    let m = KITS[p.cls].dmg * p.mult * (p.surge || 1) * levelDmg(p.level || 1); // (0.99.26) the Link's first waking, in the story; (0.99.36) a level's might
    if (this.bloodied(p)) m *= 1 + KITS.warrior.bloodied.dmg + M(p, 'bloodDmg');
    if (!p.web && !p.gear) return m;
    // (0.99.37) talents
    const airborne = p.y > (p.g || 0) + 0.05;
    let more = M(p, 'dmg') + (kind === 'melee' ? M(p, 'melee') : kind === 'proj' ? M(p, 'proj') : 0) + (airborne ? M(p, 'air') : 0) + (p.still >= 0.6 ? M(p, 'stillDmg') : 0);
    if (KEY(p, 'skyborn')) more += airborne ? 0.45 : 0; // (1.5.15) the ground costs nothing
    if (KEY(p, 'momentum')) more += p.still >= 0.6 ? 0 : Math.min(0.4, Math.max(0, (dHypot(p.vx || 0, p.vz || 0) / SPEED.run - 1) * 0.5));
    return m * Math.max(0.2, 1 + more);
  }

  /** A cut in front (a sword's, or a fist's). o: (1.3) { mult, arc, range, stagger } in place of the basic's own. */
  cleave(p, dx, dz, o = {}) {
    const s = KITS[p.cls].basic; // a sword's cut, or (unarmed) a punch
    const range = (o.range ?? s.range) * (1 + M(p, 'area') * 0.5); // (0.99.37) talents: wider, further
    const cosHalf = dCos(Math.min(Math.PI * 0.95, ((o.arc ?? s.arc) * (1 + M(p, 'cleaveArc'))) / 2));
    let n = 0;
    for (const b of this.beastsNear(p.x, p.z, range + 1.2)) {
      const ex = b.x - p.x, ez = b.z - p.z, d = dHypot(ex, ez);
      if (d > range + rad(b)) continue;
      if (d > 0.5 && (ex * dx + ez * dz) / d < cosHalf) continue;
      if (this.heightGap(p, b) > REACH_UP) continue; // (1.5) a blade does not reach a beast far below a roof
      this.hurt(b, p, this.might(p, 'melee') * (o.mult ?? s.mult));
      if (o.stagger && !b.dead && !BEASTS[b.type].post && b.rank !== 3) { b.stunUntil = Math.max(b.stunUntil || 0, this.time + o.stagger); b.wind = false; }
      // (1.5.1) knocked back (away from the blow), to be slammed into whatever is behind it
      if (o.knock > 0 && !b.dead && !BEASTS[b.type].post && b.rank !== 3 && !b.held) {
        const k = o.knock / (b.size || 1), ux = d > 0.05 ? ex / d : dx, uz = d > 0.05 ? ez / d : dz;
        b.kb = { vx: ux * KNOCK.speed, vz: uz * KNOCK.speed, t: k / KNOCK.speed, pid: p.pid, dmg: this.might(p, 'melee') * KNOCK.mult };
      }
      n++;
    }
    return n;
  }

  /** (1.3) A short step forward with a blow (no guard): the thrust of a string, a heavy blow. */
  lunge(p, dx, dz, dist, dur, strike = null) {
    if (p.driven) { if (strike) this.strike(p, strike); return; }
    const t = { x: p.x + dx * dist, z: p.z + dz * dist };
    this.land.pushOut(t, PLAYER_R);
    p.roll = { fx: p.x, fz: p.z, tx: t.x, tz: t.z, t: 0, dur, strike };
  }

  /** (1.3) A blow at the end of a dash (a counter): a cut in front, or (the Sharpshooter's) a fan of arrows. */
  strike(p, o) {
    if (o.fan) {
      const C = KITS[p.cls].counter;
      for (let i = 0; i < C.fan; i++) {
        const a = (i - (C.fan - 1) / 2) * C.spread, co = dCos(a), sn = dSin(a);
        this.shoot(p, o.dx * co - o.dz * sn, o.dx * sn + o.dz * co, KITS[p.cls].basic.speed * 1.3, KITS[p.cls].basic.range, C.mult, true, 'pierce', { hit: [] });
      }
      return;
    }
    const hit = this.cleave(p, o.dx, o.dz, o);
    if (p.cls === 'warrior') this.rhythm(p, hit);
  }

  /** (1.3) Where a heavy blow being charged points. */
  aimCharge(p, ax, az) {
    if (!p.charge || !Number.isFinite(ax) || !Number.isFinite(az)) return;
    const dx = ax - p.x, dz = az - p.z, d = dHypot(dx, dz);
    if (!(d > 0.01)) return;
    p.charge.dx = dx / d; p.charge.dz = dz / d;
    p.facing = dAtan2(p.charge.dz, p.charge.dx);
  }

  /** (1.3) The heavy blow goes: stronger the longer it was held (from `charge` to `full` seconds). Too short: nothing. */
  heavy(p) {
    const C = p.charge, H = KITS[p.cls].heavy;
    p.charge = null;
    if (!C || !H || p.dead) return;
    if (C.t < H.charge) { this.emit('cast', { pid: p.pid, skill: 'chargeEnd', x: p.x, z: p.z }); return; }
    const k = Math.min(1, (C.t - H.charge) / Math.max(0.01, H.full - H.charge));
    // (1.3.2) let go just as the ring fills (within `perfect` seconds of it): a perfect release, harder still
    const perfect = C.t >= H.full && C.t <= H.full + H.perfect;
    const mult = (H.mult[0] + (H.mult[1] - H.mult[0]) * k) * (perfect ? H.perfectMult : 1);
    if (perfect) this.addPhase(p, PHASE.gain.perfectHeavy);
    p.facing = dAtan2(C.dz, C.dx);
    p.faceT = 0.5;
    p.basicT = 0.5;
    p.combo = -1;
    p.calm = 0;
    this.emit('cast', { pid: p.pid, skill: 'heavy', x: p.x, z: p.z, f: p.facing, k: Math.round(k * 100) / 100, arc: H.arc, r: H.range, perfect: perfect ? 1 : 0 });
    if (p.cls === 'archer') {
      this.shoot(p, C.dx, C.dz, H.speed, KITS.archer.basic.range * 1.3, mult, true, 'heavy', { hit: [], pin: k >= PIN.at });
      return;
    }
    const o = { dx: C.dx, dz: C.dz, mult, arc: H.arc, range: H.range, stagger: H.stagger * (0.5 + 0.5 * k) * (perfect ? 1.6 : 1), knock: KNOCK.heavy * (0.4 + 0.6 * k) * (perfect ? 1.25 : 1) };
    if (H.step) this.lunge(p, C.dx, C.dz, H.step * k, 0.16, o);
    else this.strike(p, o);
  }

  /** (1.3.2) Fill the Phasewalk gauge (once it is open to this hero). */
  addPhase(p, n) {
    if (!p.phaseOn || p.phaseT > 0) return;
    const was = p.phase;
    p.phase = Math.min(PHASE.max, p.phase + n * ((p.mem && p.mem.phaseFill) || 1)); // (1.5) a Memory: it fills faster
    if (was < PHASE.max && p.phase >= PHASE.max) this.emit('cast', { pid: p.pid, skill: 'phaseFull', x: p.x, z: p.z });
  }
  /** (1.3.2) V with the gauge full: the Phasewalk begins. */
  phasewalk(p) {
    if (p.dead || !this.ready(p, 'V')) return;
    p.phase = 0;
    p.phaseT = PHASE.time + ((p.mem && p.mem.phaseTime) || 0); // (1.5) a Memory: a second longer
    p.phaseStrike = { t: 0 }; // (1.4.2) and a beat later, the path's own blow
    p.calm = 0;
    this.emit('cast', { pid: p.pid, skill: 'phase', x: p.x, z: p.z, t: PHASE.time });
  }
  /** (1.4.2) How fast time runs for beast `b` (1, or nearly still inside a Phasewalker's reach); sets b.held. */
  holdOf(b, holders) {
    const H = PHASE.hold;
    for (const p of holders) {
      const dx = b.x - p.x, dz = b.z - p.z;
      if (dx * dx + dz * dz > H.r * H.r) continue;
      b.held = true;
      return b.story || b.rank === 3 ? H.great : H.beast;
    }
    this.letGo(b); // (held a moment ago: everything kept lands now)
    return 1;
  }
  /** (1.4.2) Time lets go of `b`: everything dealt to it while it was held lands at once, `burst` times over. */
  letGo(b) {
    const was = b.held;
    b.held = false;
    if (!was || !b.stored || b.dead) { b.stored = 0; return; }
    const by = this.players.get(b.storedBy) || { pid: b.storedBy, cls: 'warrior', hp: 1, maxHp: 1, calm: 0, mult: 1 };
    const n = Math.round(b.stored * PHASE.burst * ((by.mem && by.mem.burst) || 1)); // (1.5) Who You Were: twice over
    b.stored = 0;
    this.emit('rupture', { id: b.id, pid: by.pid, dmg: n, x: b.x, z: b.z });
    this.hurt(b, by, n, 0, false);
  }
  /** (1.4.2) The Phasewalk's own blow, by path, a beat after time stops (so what it hits is already held). */
  phaseStrike(p, dt) {
    const S = p.phaseStrike;
    S.t += dt;
    const K = PHASE.strike[p.cls] || PHASE.strike.novice;
    if (S.t < K.at) return;
    if (p.cls === 'warrior') {
      // a rift torn straight through the other side, along his facing: everything in the band
      const fx = dCos(p.facing), fz = dSin(p.facing), hw = K.w / 2;
      for (const b of this.beastsNear(p.x + fx * K.len / 2, p.z + fz * K.len / 2, K.len / 2 + K.w)) {
        const rx = b.x - p.x, rz = b.z - p.z, along = rx * fx + rz * fz, side = Math.abs(rx * -fz + rz * fx);
        if (along < -1 || along > K.len + rad(b) || side > hw + rad(b)) continue;
        this.hurt(b, p, this.might(p, 'melee') * K.mult * ((p.mem && p.mem.strike) || 1));
      }
      this.emit('cast', { pid: p.pid, skill: 'rend', x: p.x, z: p.z, f: p.facing, len: K.len, w: K.w });
      p.phaseStrike = null;
    } else if (p.cls === 'archer') {
      // arrows out of rifts in the air, on everything held near her, volley after volley
      if (S.t < K.at + (S.n || 0) * K.every) return;
      S.n = (S.n || 0) + 1;
      const hit = [];
      // (1.4.3) the nearest held ones within reach (the hold itself now reaches everything in sight)
      const near = this.beastsNear(p.x, p.z, K.reach).filter((b) => b.held && !b.dead).sort((a, b) => dHypot(a.x - p.x, a.z - p.z) - dHypot(b.x - p.x, b.z - p.z)).slice(0, K.most);
      for (const b of near) {
        this.hurt(b, p, this.might(p, 'proj') * K.mult * ((p.mem && p.mem.strike) || 1), 1);
        hit.push(b.id);
      }
      this.emit('cast', { pid: p.pid, skill: 'tears', x: p.x, z: p.z, ids: hit, n: S.n });
      if (S.n >= K.volleys) p.phaseStrike = null;
    } else {
      this.area(p, p.x, p.z, K.r, K.mult);
      this.emit('cast', { pid: p.pid, skill: 'shatter', x: p.x, z: p.z, r: K.r });
      p.phaseStrike = null;
    }
  }
  /** (1.3.2) The Phasewalk opened to this hero (the Link woke, in the fight with Vesper). */
  openPhase(pid, full = false) {
    const p = this.players.get(pid);
    if (!p) return;
    p.phaseOn = true;
    if (full) p.phase = PHASE.max;
  }

  /** (1.3) A counter, just after a perfect dodge: a dash in and a great cut, or a fan of arrows that fly on through. */
  counter(p, dx, dz, haste) {
    const C = KITS[p.cls].counter;
    p.counterT = 0;
    this.addPhase(p, PHASE.gain.counter);
    p.combo = -1;
    p.basicT = (KITS[p.cls].basic.every * 1.1) / haste;
    p.facing = dAtan2(dz, dx);
    p.faceT = 0.5;
    this.emit('cast', { pid: p.pid, skill: 'counter', x: p.x, z: p.z, f: p.facing, arc: C.arc || 0, r: C.range || 0, dur: C.dash ? 0.2 : 0 });
    const o = C.fan ? { fan: true, dx, dz } : { dx, dz, mult: C.mult, arc: C.arc, range: C.range, stagger: 0.6 };
    if (C.dash) this.lunge(p, dx, dz, C.dash, 0.2, o);
    else this.strike(p, o);
  }

  /**
   * (1.3) The dodge (see DODGE). Perfect when a beast's swing at you would land within DODGE.perfect seconds, or a world
   * boss's slam is about to fall where you stand.
   */
  dodge(p, ax, az) {
    if (p.dead || p.leap || p.roll || p.draw || !this.ready(p, 'D')) return;
    if (p.whirl) this.endWhirl(p);
    if (p.charge) p.charge = null;
    let rx = p.mx, rz = p.mz;
    const m = dHypot(rx, rz);
    if (m > 0.1) { rx /= m; rz /= m; } else { rx = -dCos(p.facing); rz = -dSin(p.facing); }
    const t = { x: p.x + rx * DODGE.dist, z: p.z + rz * DODGE.dist };
    this.land.pushOut(t, PLAYER_R);
    // perfect?
    let perfect = null;
    for (const b of this.beastsNear(p.x, p.z, 10)) {
      if (b.dead || b.state !== 'chase' || b.target !== p.pid) continue;
      const soon = b.wind && b.swipeT <= DODGE.perfect && dHypot(b.x - p.x, b.z - p.z) < SWIPE_REACH + (b.def || BEASTS[b.type]).r + 1.2;
      const slam = b.tele && b.tele.at - this.time <= DODGE.perfect + 0.15 && dHypot(p.x - b.tele.x, p.z - b.tele.z) <= BOSSES[b.type].slam.r + 0.5;
      if (soon || slam) { perfect = b; break; }
    }
    p.roll = { fx: p.x, fz: p.z, tx: t.x, tz: t.z, t: 0, dur: DODGE.time };
    p.facing = dAtan2(rz, rx); // (he rolls the way he goes)
    p.guard = Math.max(p.guard, DODGE.guard + (perfect ? 0.25 : 0));
    p.dodgeCd = DODGE.cd;
    p.burst += DODGE.dist + 1;
    p.calm = 0;
    this.addPhase(p, PHASE.gain.dodge); // (1.4.2) every dodge, a little
    if (perfect) {
      this.addPhase(p, PHASE.gain.perfect);
      if (M(p, 'surgeDmg')) p.surgeUntil = this.time + 4; // (1.5.1) Afterimage: harder for a moment
      p.counterT = DODGE.counterFor;
      p.mp = Math.min(p.maxMp, p.mp + p.maxMp * DODGE.mana);
      if (perfect.rank !== 3 && !BEASTS[perfect.type].post) { perfect.wind = false; perfect.swipeT = (perfect.def || BEASTS[perfect.type]).every; perfect.stunUntil = Math.max(perfect.stunUntil || 0, this.time + DODGE.stagger); }
    }
    this.emit('cast', { pid: p.pid, skill: 'dodge', x: p.x, z: p.z, tx: t.x, tz: t.z, dur: DODGE.time, perfect: perfect ? 1 : 0, id: perfect ? perfect.id : 0 });
  }

  /** Everything within r of (x, z) is hurt (and stunned for `stun` seconds); how many. */
  area(p, x, z, r, mult, stun = 0) {
    let n = 0;
    for (const b of this.beastsNear(x, z, r + 1.2)) {
      if (dHypot(b.x - x, b.z - z) > r + rad(b)) continue;
      this.hurt(b, p, this.might(p, 'melee') * mult);
      if (stun && !b.dead) b.stunUntil = Math.max(b.stunUntil || 0, this.time + stun * (1 + M(p, 'skyStun')));
      n++;
    }
    return n;
  }

  /** An arrow. extra: { crit, bounce (glances on that many times) }. Its damage grows with the distance flown (Long Watch). */
  shoot(p, dx, dz, speed, range, mult, pierce, kind, extra = {}, from = null) {
    const id = ++this.shotId;
    const ox = from ? from.x : p.x + dx * 0.7, oz = from ? from.z : p.z + dz * 0.7;
    // (0.99.37) talents: a chance to fly on through (pierce), further (Eagle Eye)
    if (!pierce && M(p, 'pierce') && this.rng() < M(p, 'pierce')) { pierce = true; extra = { ...extra, hit: extra.hit || [] }; }
    if (KEY(p, 'eagleEye')) range *= 1.5;
    const sh = { id, by: p.pid, x: ox, z: oz, ox: p.x, oz: p.z, dx, dz, speed, left: range, dmg: (extra.dmg ?? this.might(p, 'proj') * mult), pierce, hit: pierce || extra.bounce ? [...(extra.hit || [])] : null, kind, crit: !!extra.crit, bounce: extra.bounce || 0, n: 0, pin: !!extra.pin };
    this.shots.push(sh);
    this.emit('shot', { id, pid: p.pid, x: sh.x, z: sh.z, dx, dz, speed, range, kind });
  }

  stepShots(dt) {
    for (let i = this.shots.length - 1; i >= 0; i--) {
      const s = this.shots[i];
      const step = Math.min(s.left, s.speed * dt);
      const x1 = s.x + s.dx * step, z1 = s.z + s.dz * step;
      let stop = false;
      if (!this.noBeasts) {
        // the first beast the arrow's path crosses this step (a deadeye goes on through)
        let best = null, bt = 2;
        for (const b of this.beastsNear((s.x + x1) / 2, (s.z + z1) / 2, step / 2 + 2)) {
          if (s.hit && s.hit.includes(b.id)) continue;
          const t = segHit(s.x, s.z, x1, z1, b.x, b.z, rad(b) + 0.08); // (0.99.27) was +0.25: hits that looked like misses
          if (t !== null && t < bt) { bt = t; best = b; }
        }
        if (best) {
          const p = this.players.get(s.by) || { pid: s.by, cls: 'archer', hp: 1, maxHp: 1, calm: 0, mult: 1 };
          // Long Watch: further flown, harder it lands
          const L = KITS.archer.longWatch;
          const far = dHypot(best.x - s.ox, best.z - s.oz);
          const lw = KEY(p, 'eagleEye') ? 2 : 1; // (0.99.37) Eagle Eye: Long Watch twice as strong
          let dmg = s.dmg * (1 + lw * Math.min(L.most, L.per * Math.max(0, far - L.from)));
          if (s.kind === 'deadeye') dmg *= KITS.archer.R.falloff[s.n] || 0; // through up to three: full, 70%, 50%
          this.hurt(best, p, dmg, s.id, s.crit);
          // (1.5.1) a full Charged Shot pins a beast against whatever solid is at its back
          if (s.pin && !best.dead && best.rank !== 3 && !BEASTS[best.type].post && this.solidBy(best, PIN.near)) {
            best.stunUntil = Math.max(best.stunUntil || 0, this.time + PIN.time);
            best.wind = false;
            this.emit('pin', { id: best.id, pid: s.by, x: best.x, z: best.z, t: PIN.time });
          }
          if (s.kind === 'deadeye' && !best.dead) {
            // the second is Marked (20% more from everything after), the third Pinned
            const R = KITS.archer.R;
            if (s.n === 1) best.markUntil = this.time + R.markFor * (1 + M(p, 'markLen'));
            if (s.n === 2) best.stunUntil = Math.max(best.stunUntil || 0, this.time + R.pin);
          }
          s.n++;
          if (s.pierce) { s.hit.push(best.id); if (s.kind === 'deadeye' && s.n >= KITS.archer.R.falloff.length) stop = true; }
          else stop = true;
          if (s.bounce > 0) {
            // Ricochet: on to the nearest beast within reach it has not hit yet
            s.hit.push(best.id);
            const reach = KITS.archer.Q.reach;
            let next = null, nd = reach;
            for (const b of this.beastsNear(best.x, best.z, reach)) {
              if (b === best || s.hit.includes(b.id)) continue;
              const d = dHypot(b.x - best.x, b.z - best.z);
              if (d < nd) { nd = d; next = b; }
            }
            if (next && this.players.has(s.by)) {
              const ex = (next.x - best.x) / nd, ez = (next.z - best.z) / nd;
              this.shoot(p, ex, ez, s.speed, reach + 2, 0, false, 'arrow', { dmg: s.dmg, bounce: s.bounce - 1, hit: s.hit }, { x: best.x + ex * (rad(best) + 0.3), z: best.z + ez * (rad(best) + 0.3) });
            }
          }
        }
      }
      // trees and rocks stop arrows (houses do not, yet); (1.5.1) a Ricochet glances off them instead: off the
      // surface (as light off a mirror), or toward a beast within reach on that side, and on with one bounce fewer
      if (!stop) for (const o of this.land.near((s.x + x1) / 2, (s.z + z1) / 2, step / 2 + 1.5)) {
        if (o.shape !== 'circle' || o.kind === 'water') continue;
        const t = segHit(s.x, s.z, x1, z1, o.x, o.z, o.r);
        if (t === null) continue;
        stop = true;
        const p = this.players.get(s.by);
        if (s.bounce > 0 && p) {
          // where it meets the trunk: back from the nearest point of its line by as much as the circle is deep there
          const cx = s.x + (x1 - s.x) * t, cz = s.z + (z1 - s.z) * t, q = dHypot(cx - o.x, cz - o.z);
          const back = Math.sqrt(Math.max(0, o.r * o.r - q * q));
          const hx = cx - s.dx * back, hz = cz - s.dz * back;
          let nx = hx - o.x, nz = hz - o.z;
          const nl = dHypot(nx, nz) || 1;
          nx /= nl; nz /= nl;
          const dot = s.dx * nx + s.dz * nz;
          let ox = s.dx - 2 * dot * nx, oz = s.dz - 2 * dot * nz;
          const reach = KITS.archer.Q.reach;
          let aim = null, ad = reach;
          for (const b of this.beastsNear(hx, hz, reach)) {
            if (s.hit && s.hit.includes(b.id)) continue;
            const ex = b.x - hx, ez = b.z - hz, d = dHypot(ex, ez);
            if (d < ad && d > 0.1 && (ex * nx + ez * nz) / d > 0.2) { ad = d; aim = { ex: ex / d, ez: ez / d }; }
          }
          if (aim) { ox = aim.ex; oz = aim.ez; }
          this.emit('glance', { pid: s.by, x: hx, z: hz });
          this.shoot(p, ox, oz, s.speed, reach + 6, 0, false, 'arrow', { dmg: s.dmg, bounce: s.bounce - 1, hit: s.hit || [] }, { x: hx + nx * 0.25, z: hz + nz * 0.25 });
        }
        break;
      }
      s.x = x1; s.z = z1; s.left -= step;
      if (stop || s.left <= 0) this.shots.splice(i, 1);
    }
  }

  /** (1.2.1) Is a chasing beast unable to get at its quarry (far off, or drawn past its leash from where it was pulled)? */
  straying(b) {
    const def = b.def || BEASTS[b.type], p = b.target && this.players.get(b.target);
    if (!p) return true;
    return dHypot(p.x - b.x, p.z - b.z) > def.aggro * 2.2 || (b.ax !== undefined && dHypot(b.x - b.ax, b.z - b.az) > def.leash);
  }

  /** Living beasts whose home chunk is near (x, z) (they never stray more than a leash from home). */
  /** (1.5) How far a hero's feet are above (or below) the ground a beast stands on. */
  heightGap(p, b) {
    return Math.abs((p.y || 0) - this.land.heightAt(b.x, b.z));
  }

  beastsNear(x, z, r) {
    const out = [];
    const k0 = chunkOf(x - r - 32 - HOME_MOST, z - r - 32 - HOME_MOST), k1 = chunkOf(x + r + 32 + HOME_MOST, z + r + 32 + HOME_MOST); // (1.2.1) a beast may stray HOME_MOST further
    for (let cz = k0.cz; cz <= k1.cz; cz++)
      for (let cx = k0.cx; cx <= k1.cx; cx++)
        for (const b of this.byChunk[cz * CHUNKS + cx]) if (!b.dead && Math.abs(b.x - x) <= r + 1 && Math.abs(b.z - z) <= r + 1) out.push(b);
    return out;
  }

  hurt(b, p, dmg, shot = 0, crit = false) {
    if (b.dead) return;
    // (0.99.37) talents: a chance to strike critically, and harder crits
    if (p.web || p.gear) {
      if (!crit && M(p, 'crit') && this.rng() < M(p, 'crit')) { crit = true; dmg *= 1.5; }
      if (crit) dmg *= 1 + M(p, 'critMult');
    }
    // (1.5.1) the passives of Hallowed and Unforgotten gear
    if (p.gear) {
      if (M(p, 'execute') && b.hp < b.maxHp / 3) dmg *= 1 + M(p, 'execute');
      if (M(p, 'opener') && b.hp >= b.maxHp) dmg *= 1 + M(p, 'opener');
      if (M(p, 'surgeDmg') && (p.surgeUntil || 0) > this.time) dmg *= 1 + M(p, 'surgeDmg');
      if (M(p, 'bigGame') && b.rank) dmg *= 1 + M(p, 'bigGame');
    }
    if (b.markUntil > this.time) dmg *= 1 + KITS.archer.R.mark; // Marked by a Deadeye
    if (b.ward) dmg *= b.ward; // (0.99.26) a foe far beyond you: your blows barely mark him
    const n = Math.max(1, Math.round(dmg));
    // (1.4.2) every blow that lands fills the Phasewalk a little (a few times a second at most: a Whirlwind through
    // a pack is not a full gauge)
    if (this.players.has(p.pid) && !(p.phaseT > 0) && this.time - (p.phaseHitAt ?? -9) >= PHASE.gain.hitEvery && !BEASTS[b.type].post) { p.phaseHitAt = this.time; this.addPhase(p, PHASE.gain.hit); }
    // (1.4.2) held in time: the blow is kept, not felt, until time lets go of it (then it all lands at once, and more)
    if (b.held && !BEASTS[b.type].post) {
      b.stored = (b.stored || 0) + n;
      b.storedBy = p.pid;
      p.calm = 0;
      b.hitAt = this.time;
      this.emit('hit', { id: b.id, pid: p.pid, dmg: n, x: b.x, z: b.z, shot, hp: Math.max(0, b.hp) / b.maxHp, crit: crit ? 1 : 0, stored: 1 });
      return;
    }
    b.hp -= n;
    p.calm = 0;
    if (BEASTS[b.type].post) b.hp = Math.max(1, b.hp); // a training post takes any blow, and stands
    b.hitAt = this.time;
    this.emit('hit', { id: b.id, pid: p.pid, dmg: n, x: b.x, z: b.z, shot, hp: Math.max(0, b.hp) / b.maxHp, crit: crit ? 1 : 0 });
    // (1.5.1) Echoing Blow (Hallowed and Unforgotten gear): every fifth blow lands twice
    if (p.gear && M(p, 'echo') && !this._echoing && this.players.has(p.pid) && !BEASTS[b.type].post && b.hp > 0) {
      p.echoN = (p.echoN || 0) + 1;
      if (p.echoN % 5 === 0) { this._echoing = true; this.hurt(b, p, dmg * M(p, 'echo'), shot); this._echoing = false; }
    }
    // a Bloodied Berserker heals by hitting (a quarter under his Oath, never above 49% then)
    if (this.players.has(p.pid) && M(p, 'leech') && !p.dead) p.hp = Math.min(this.hpCap(p), p.hp + n * M(p, 'leech')); // (0.99.37) talents
    if (this.players.has(p.pid) && this.bloodied(p) && !p.dead) {
      const leech = p.oath ? KITS.warrior.R.leech * (1 + M(p, 'oathLeech')) : KITS.warrior.bloodied.leech;
      const cap = this.hpCap(p);
      if (p.hp < cap) p.hp = Math.min(cap, p.hp + n * leech);
    }
    if (b.hp <= 0) {
      b.dead = true;
      b.awake = false;
      b.moving = false;
      b.diedAt = this.time;
      this.emit('die', { id: b.id, pid: p.pid, x: b.x, z: b.z, kind: b.type, xp: Math.round((b.def && b.def.xp) || BEASTS[b.type].xp), story: b.story || '', rank: b.rank || 0, name: b.name || '', rift: b.rift ? 1 : 0 });
      if (b.rank === 3) b.backAt = this.time + BOSS_EVERY;
      if (this.players.has(p.pid)) this.loot(b, p); // (1.1) what it drops
      return;
    }
    // struck from afar, it comes for whoever struck it
    if (b.state === 'chase' && b.target === p.pid && !this.straying(b)) b.pat = Math.min(1, (b.pat ?? 1) + 0.4); // (1.2.1) a fight in reach keeps it keen
    if (b.state !== 'chase' && this.players.has(p.pid) && !BEASTS[b.type].post) {
      b.state = 'chase';
      b.target = p.pid;
      b.ax = b.x; b.az = b.z; b.pat = 1; this.chasing.add(b); // (1.2.1) where it was pulled
      this.wake(b, p);
      this.emit('aggro', { id: b.id, pid: p.pid, x: b.x, z: b.z });
      this.pack(b, p); // (1.5.2)
    }
  }

  revive(b) {
    b.dead = false;
    // (0.99.30) a story's beast (an ashen wolf, a contract's quarry) comes back as an ordinary one of its kind
    if (b.story || b.rift) { b.story = undefined; b.def = undefined; b.job = undefined; b.look = undefined; b.ward = null; b.hidden = false; b.maxHp = BEASTS[b.type].hp; b.rift = undefined; b.size = undefined; b.name = undefined; b.rank = 0; }
    if (b.rank === 3) { b.lv = 0; b.maxHp = b.def.hp; b.slamT = 3; b.tele = null; }
    else this.promote(b); // (1.1) an elite, now and then
    b.hp = b.maxHp;
    b.x = b.hx; b.z = b.hz;
    b.state = 'idle';
    b.target = 0;
    this.emit('back', { id: b.id, x: b.x, z: b.z });
    if (b.rank === 3) this.emit('boss', { id: b.id, name: b.name, kind: b.type, at: { x: b.hx, z: b.hz } }); // (no x: everyone hears)
  }

  /**
   * (1.1) Now and then a beast is born an elite (Ash-touched: tougher, bigger, better loot) or, rarely, a rare named
   * one. Its numbers are set again for the level of whoever wakes it (see wake).
   */
  promote(b) {
    if (b.story || b.rank === 3 || BEASTS[b.type].post) return;
    b.rank = 0; b.def = undefined; b.name = undefined; b.size = undefined; b.lv = 0;
    b.maxHp = BEASTS[b.type].hp;
    const r = this.lootRng();
    if (r >= ELITE.chance) return;
    const named = r < ELITE.named, K = named ? NAMED : ELITE, def = BEASTS[b.type];
    b.rank = named ? 2 : 1;
    b.size = K.size;
    b.name = named ? NAMES[b.type][Math.floor(this.lootRng() * NAMES[b.type].length)] : `Ash-touched ${def.name}`;
    b.def = { ...def, name: b.name, hp: def.hp * K.hp, dmg: def.dmg * K.dmg, xp: def.xp * K.xp, r: def.r * K.size, aggro: def.aggro * 1.2 };
    b.maxHp = b.hp = Math.round(b.def.hp);
  }

  /** (1.1) An elite, a named beast or a boss, waking for someone: as tough as they are strong (their level). */
  /** (1.5.2) A wolf that notices you howls: up to PACK.most of its pack within PACK.r m come with it. */
  pack(b, p) {
    if (b.type !== 'wolf' || b.story || b.rift) return;
    let n = 0;
    for (const q of this.beastsNear(b.x, b.z, PACK.r)) {
      if (n >= PACK.most || q === b || q.dead || q.type !== 'wolf' || q.story || q.state !== 'idle' || dHypot(q.x - b.x, q.z - b.z) > PACK.r) continue;
      q.state = 'chase'; q.target = p.pid; q.ax = q.x; q.az = q.z; q.pat = 1; this.chasing.add(q);
      this.wake(q, p);
      this.emit('aggro', { id: q.id, pid: p.pid, x: q.x, z: q.z });
      n++;
    }
    if (n) this.emit('howl', { id: b.id, x: b.x, z: b.z, n });
  }

  wake(b, p) {
    if (!b.rank || b.story || b.lv) return;
    const L = Math.max(1, p.level || 1), base = b.rank === 3 ? BOSSES[b.type] : b.rank === 2 ? NAMED : ELITE, def = BEASTS[b.type];
    // (a level's damage is +2%, its health +4%: so beasts keep pace, taking as many blows and dealing as many)
    const hp = Math.round(def.hp * base.hp * (1 + 0.02 * (L - 1)) * (1 + 0.04 * (L - 1)) * (b.rank === 3 ? 1 + 0.5 * Math.max(0, this.playersNear(b.x, b.z, 40) - 1) : 1));
    const k = b.hp / b.maxHp;
    b.lv = L;
    b.def = { ...b.def, dmg: def.dmg * base.dmg * (1 + 0.04 * (L - 1)), hp };
    b.maxHp = hp; b.hp = Math.max(1, Math.round(hp * k));
  }

  playersNear(x, z, r) {
    let n = 0;
    for (const p of this.players.values()) if (!p.dead && dHypot(p.x - x, p.z - z) < r) n++;
    return n;
  }

  /** (1.1) A hero's gear: what the page says they wear, checked (only what could have dropped for their level). */
  setGear(pid, worn) {
    const p = this.players.get(pid);
    if (!p) return {};
    p.wornRaw = worn;
    const clean = cleanWorn(worn, p.level || 1);
    p.worn = clean;
    p.gear = Object.keys(clean).length ? gearMods(clean) : null;
    this.refit(p);
    return clean;
  }

  /** (1.1) What falls from something killed: items rolled for each who earned them (their own loot, their own level). */
  loot(b, killer) {
    const rank = b.rift ? null : b.rank || 0;
    if (rank === null || b.story) return;
    const who = rank === 3 ? [...this.players.values()].filter((p) => !p.dead && dHypot(p.x - b.x, p.z - b.z) < 35) : [killer];
    for (const p of who) for (const item of dropsFor(rank, this.lootRng, p.level || 1)) this.emit('loot', { pid: p.pid, x: b.x, z: b.z, item, from: b.name || '' });
  }

  // ---- (1.1) the Ash Rift: waves of the Unbound at the circle under the watchtower, a chest at the end
  /** Open a rift for `pid` at `tier` (they must be at the circle, and not in one already). */
  openRift(pid, tier) {
    const p = this.players.get(pid);
    tier = Math.max(1, Math.min(RIFT.most, Math.floor(+tier) || 1));
    if (!p || p.dead || this.rifts.has(pid) || dHypot(p.x - RIFT_AT.x, p.z - RIFT_AT.z) > 8) return false;
    for (const R of this.rifts.values()) if (R.alive) return false; // one at a time (others can join in)
    this.rifts.set(pid, { pid, tier, wave: 0, foes: [], t: 0, gap: 2, alive: true, lv: Math.max(1, p.level || 1) });
    this.emit('rift', { pid, tier, wave: 0, left: 0, time: RIFT.time });
    return true;
  }

  stepRifts(dt) {
    for (const R of this.rifts.values()) {
      const p = this.players.get(R.pid);
      R.t += dt;
      const fail = !p || p.dead || dHypot(p.x - RIFT_AT.x, p.z - RIFT_AT.z) > RIFT.reach || R.t > RIFT.time;
      if (fail) { this.endRift(R, false); continue; }
      const left = R.foes.filter((b) => !b.dead && b.rift === R.pid);
      if (left.length) continue;
      if (R.wave >= RIFT.waves) { this.endRift(R, true); continue; }
      R.gap -= dt;
      if (R.gap > 0) continue;
      R.gap = 3;
      R.wave++;
      R.foes = this.riftWave(R);
      this.emit('rift', { pid: R.pid, tier: R.tier, wave: R.wave, left: R.foes.length, time: Math.max(0, Math.round(RIFT.time - R.t)) });
    }
  }

  /** A wave: thralls, then acolytes among them, and at the last a Rift Warden. */
  riftWave(R) {
    const sc = riftScale(R.tier), L = R.lv, out = [];
    const kinds = [];
    const n = 3 + R.wave + Math.floor(R.tier / 4);
    for (let k = 0; k < n; k++) kinds.push(R.wave >= 3 && k < Math.floor(R.wave / 2) ? 'acolyte' : 'thrall');
    if (R.wave === RIFT.waves) kinds.push('warden');
    kinds.forEach((kind, k) => {
      const F = RIFT_FOES[kind], a = (k / kinds.length) * 6.283 + R.wave;
      const def = { ...F.def, hp: Math.round(F.def.hp * sc.hp * (1 + 0.02 * (L - 1)) * (1 + 0.04 * (L - 1))), dmg: F.def.dmg * sc.dmg * (1 + 0.04 * (L - 1)), xp: Math.round(F.def.xp * (1 + 0.1 * (R.tier - 1))) };
      const b = this.borrowBeast(F.type, RIFT_AT.x + dCos(a) * 9, RIFT_AT.z + dSin(a) * 9, { story: '', rift: R.pid, look: F.look, def, rank: kind === 'warden' ? 2 : 0, name: kind === 'warden' ? 'Rift Warden' : undefined, size: F.size, lv: L, state: 'chase', target: R.pid, awake: true });
      if (b) out.push(b);
    });
    return out;
  }

  endRift(R, ok) {
    this.rifts.delete(R.pid);
    for (const b of R.foes) if (!b.dead) { b.dead = true; b.diedAt = this.time; b.awake = false; this.emit('fade', { id: b.id, x: b.x, z: b.z }); }
    this.emit('riftEnd', { pid: R.pid, ok: ok ? 1 : 0, tier: R.tier, x: RIFT_AT.x, z: RIFT_AT.z });
    if (!ok) return;
    // the chest: for everyone who stood in it
    for (const p of this.players.values()) {
      if (p.dead || dHypot(p.x - RIFT_AT.x, p.z - RIFT_AT.z) > RIFT.reach) continue;
      for (const item of dropsFor('rift', this.lootRng, p.level || 1, R.tier)) this.emit('loot', { pid: p.pid, x: RIFT_AT.x, z: RIFT_AT.z, item, from: `Ash Rift, tier ${R.tier}` });
    }
  }

  someoneNear(x, z, r) {
    for (const p of this.players.values()) if (dHypot(p.x - x, p.z - z) < r) return true;
    return false;
  }

  /** (1.5.16) Where a companion stands now (the page calls this every frame); null takes it away. */
  setAlly(id, x, z) {
    if (x == null) this.allies.delete(id);
    else { const a = this.allies.get(id); if (a) { a.x = x; a.z = z; a.at = this.time; } else this.allies.set(id, { id, x, z, at: this.time }); }
  }
  /** (1.5.16) A companion's blow landed on b: it may turn on them. */
  drawn(b, id) { if (b && this.allies.has(id)) { b.drawnBy = id; b.allyT = Math.min(b.allyT ?? 0, 0.3); } }
  /** (1.5.16) Which companion b goes for (none: the hero it chases). Rethought every few seconds, not every tick, so it
   *  does not dither between two of them. */
  allyFor(b, d, dt) {
    for (const a of this.allies.values()) if (this.time - a.at > 0.5) this.allies.delete(a.id); // (not told of lately: gone)
    if (!this.allies.size || b.rank === 3 || b.state !== 'chase') { b.allyId = null; return null; }
    if (b.allyId && !this.allies.has(b.allyId)) b.allyId = null;
    b.allyT = (b.allyT ?? 0) - dt;
    if (b.allyT <= 0) {
      b.allyT = 2.5 + this.rng() * 1.5;
      let best = null, bd = d - 1.2; // the hero still, unless a Hound is clearly nearer
      for (const a of this.allies.values()) { const da = dHypot(a.x - b.x, a.z - b.z); if (da < 5 && da < bd) { bd = da; best = a.id; } }
      if (b.drawnBy && this.allies.has(b.drawnBy) && dHypot(this.allies.get(b.drawnBy).x - b.x, this.allies.get(b.drawnBy).z - b.z) < 7 && this.rng() < 0.55) best = b.drawnBy;
      b.drawnBy = null;
      b.allyId = best;
    }
    return b.allyId ? this.allies.get(b.allyId) : null;
  }

  /** The nearest standing player to a beast, and how far. */
  nearest(b) {
    let best = null, bd = Infinity;
    for (const p of this.players.values()) {
      if (p.dead || (p.scene && !b.story)) continue; // (1.4.2) in a scene: the land's beasts leave him be (its own foes do not)
      const d = dHypot(p.x - b.x, p.z - b.z);
      if (d < bd) { bd = d; best = p; }
    }
    return best ? { p: best, d: bd } : null;
  }

  think(b, near, dt) {
    const def = b.def || BEASTS[b.type]; // (0.99.26) a story beast may carry its own numbers
    if (b.kb) { this.knocked(b, def, dt); return; } // (1.5.1) flying back from a blow
    if (b.stunUntil > this.time) { b.moving = false; b.ch = null; b.gs = null; return; } // (0.99.21) stunned (Skyfall) or Pinned (Deadeye); (1.5.2) a charge or stamp broken off
    if (def.post) {
      // a training post: still; whole again a few seconds after the last blow
      b.moving = false;
      if (this.time - b.hitAt > 3) b.hp = b.maxHp;
      return;
    }
    // whoever it is after (struck by them), else the nearest
    let p = near.p, d = near.d;
    const t = b.target && this.players.get(b.target);
    if (b.state === 'chase' && t && !t.dead) { p = t; d = dHypot(t.x - b.x, t.z - b.z); }
    const fromHome = dHypot(b.x - b.hx, b.z - b.hz);
    if (b.rift) { const t2 = this.players.get(b.rift); if (t2 && !t2.dead && b.state !== 'chase') { b.state = 'chase'; b.target = b.rift; this.chasing.add(b); } } // (1.1) a rift's foes come for whoever opened it
    else if (b.state === 'chase') {
      // (1.2.1) gone (fallen), or far past its own ground: home at once. Otherwise its patience runs down while it
      // cannot get at you, and fills again while it can
      if (b.ax === undefined) { b.ax = b.x; b.az = b.z; b.pat = 1; }
      if (!p || p.dead || (p.scene && !b.story) || fromHome > hardLeash(def)) b.pat = 0; // (1.4.2) a scene began: it goes home
      else if (d > def.aggro * 2.2 || dHypot(b.x - b.ax, b.z - b.az) > def.leash) b.pat = (b.pat ?? 1) - dt / PATIENCE;
      else b.pat = Math.min(1, (b.pat ?? 1) + dt * 0.5);
      if (fromHome > hardLeash(def) - 15) b.pat = Math.min(b.pat, (hardLeash(def) - fromHome) / 15); // nearing the hard stop: the bar shows it
      if (b.pat <= 0) { b.state = 'return'; b.target = 0; b.pat = 1; }
    }
    if (b.state === 'return' && fromHome < 2) { b.state = 'idle'; b.t = 1 + this.rng() * 3; if (b.lv && b.rank) { b.lv = 0; b.def = { ...b.def, hp: b.def.hp }; } b.hp = b.maxHp; b.tele = null; }
    if (b.rank === 3 && b.state === 'chase') this.bossSlam(b, p, dt); // (1.1) a world boss's great blow
    // (1.5.2) a Thornhog's charge, a Cairn Golem's stamp: each in the middle of it does nothing else
    if (b.ch) { this.charging(b, def, dt); return; }
    if (b.gs) { this.stamping(b, def); return; }
    if (b.state === 'chase' && p && b.rank !== 3 && !b.story && MOVES[b.type] && this.heightGap(p, b) <= REACH_UP && !b.held) {
      const M2 = MOVES[b.type];
      if (M2.charge) {
        const C = M2.charge;
        b.chT = (b.chT ?? C.first) - dt;
        if (b.chT <= 0 && d > C.min && d < C.max) {
          const ux = (p.x - b.x) / d, uz = (p.z - b.z) / d;
          b.chT = C.every;
          b.ch = { dx: ux, dz: uz, t: -C.warn, left: C.dist, hit: [] };
          b.facing = dAtan2(uz, ux);
          b.moving = false;
          this.emit('lane', { id: b.id, x: b.x, z: b.z, f: b.facing, len: C.dist, w: C.w, warn: C.warn });
          return;
        }
      }
      if (M2.slam) {
        const S = M2.slam;
        b.gsT = (b.gsT ?? S.first) - dt;
        if (b.gsT <= 0 && d < S.r + 0.6) {
          b.gsT = S.every;
          b.gs = { at: this.time + S.warn };
          b.moving = false;
          b.wind = false;
          this.emit('tele', { id: b.id, x: b.x, z: b.z, r: S.r, warn: S.warn });
          return;
        }
      }
    }
    if (b.state === 'idle' && d < def.aggro && fromHome < def.leash * 0.8) {
      b.state = 'chase';
      b.target = p.pid;
      b.ax = b.x; b.az = b.z; b.pat = 1; this.chasing.add(b); // (1.2.1) where it was pulled
      this.wake(b, p);
      this.emit('aggro', { id: b.id, pid: p.pid, x: b.x, z: b.z });
      this.pack(b, p); // (1.5.2)
    }
    let tx = b.x, tz = b.z, speed = 0;
    const ally = b.state === 'chase' ? this.allyFor(b, d, dt) : null; // (1.5.16) a Hound it has turned on
    if (b.state === 'chase' && ally) {
      const da = dHypot(ally.x - b.x, ally.z - b.z);
      tx = ally.x; tz = ally.z; speed = def.speed;
      b.swipeT -= dt;
      const reach = SWIPE_REACH + def.r + 0.3 + (b.inReach ? 0.45 : 0);
      b.inReach = da < reach;
      if (!b.inReach) b.wind = false;
      if (b.inReach) {
        speed = 0;
        b.facing = dAtan2(ally.z - b.z, ally.x - b.x);
        if (!b.wind && b.swipeT <= WIND) { b.wind = true; b.swipeT = Math.max(b.swipeT, WIND); this.emit('wind', { id: b.id, x: b.x, z: b.z, t: WIND }); }
        if (b.wind && b.swipeT <= 0) {
          b.wind = false;
          b.swipeT = def.every;
          b.pat = 1;
          this.emit('swipe', { id: b.id, ally: ally.id, dmg: 0, x: b.x, z: b.z }); // (the Hounds take it on a shield, a blade, a step back)
        }
      }
    } else if (b.state === 'chase') {
      tx = p.x; tz = p.z; speed = def.speed;
      b.swipeT -= dt;
      // (0.99.32) in reach, it stays put until you are clearly out of it again: it used to step in and stop on
      // alternate beats as you edged about, and its body flickered between walking and standing (a violent shake)
      const reach = SWIPE_REACH + def.r + (b.inReach ? 0.45 : 0);
      b.inReach = d < reach && this.heightGap(p, b) <= REACH_UP; // (1.5) up on a roof, out of its reach (it loses patience)
      if (!b.inReach) b.wind = false; // (1.1.2) out of reach mid-swing: the blow is lost (step away from it!)
      if (b.inReach) {
        speed = 0;
        b.facing = dAtan2(p.z - b.z, p.x - b.x);
        // (1.1.2) every blow is wound up first, for WIND seconds, and said so (the body draws back, and you can see it
        // coming): a beast that arrives with its blow ready still winds up
        if (!b.wind && b.swipeT <= WIND) { b.wind = true; b.swipeT = Math.max(b.swipeT, WIND); this.emit('wind', { id: b.id, x: b.x, z: b.z, t: WIND }); }
        if (b.wind && b.swipeT <= 0) {
          b.wind = false;
          b.swipeT = def.every;
          const dodged = p.guard > 0 || p.spared; // (1.1.4) spared: in a scene, nothing hurts (the page sets it)
          if (!dodged) {
            p.hp -= def.dmg * (1 - Math.min(0.6, M(p, 'armour'))); // (0.99.37) talents: less taken
            p.calm = 0;
          }
          this.emit('swipe', { id: b.id, pid: p.pid, dmg: dodged ? 0 : Math.round(def.dmg), x: b.x, z: b.z });
          b.pat = 1; // (1.2.1) it got at you
          if (p.hp <= 0 && !p.dead) {
            p.hp = 0;
            p.dead = true;
            p.downT = DOWN;
            p.leap = p.roll = p.whirl = p.draw = null;
            this.emit('down', { pid: p.pid, x: p.x, z: p.z, by: b.id });
          }
        }
      }
    } else if (b.state === 'return') {
      tx = b.hx; tz = b.hz; speed = def.speed * 0.8;
    } else {
      // Idle: stand a while, then amble to somewhere near home.
      b.t -= dt;
      if (b.t <= 0) {
        const a = this.rng() * 6.283, r = 1 + this.rng() * 6;
        b.tx = b.hx + dCos(a) * r;
        b.tz = b.hz + dSin(a) * r;
        b.t = 3 + this.rng() * 5;
      }
      tx = b.tx; tz = b.tz; speed = 1.3;
    }
    let dx = tx - b.x, dz = tz - b.z;
    const len = dHypot(dx, dz);
    b.moving = speed > 0 && len > 0.3;
    if (b.moving) {
      // (0.99.33) held up by a tree or a rock (it pushes it straight back), it goes round instead: off to one
      // side for a moment, then on
      if (b.detourT > 0) {
        b.detourT -= dt;
        const c = dCos(b.detour), s = dSin(b.detour);
        const rx = dx * c - dz * s, rz = dx * s + dz * c;
        dx = rx; dz = rz;
      }
      const step = Math.min(len, speed * dt);
      const ox = b.x, oz = b.z;
      b.x += (dx / len) * step;
      b.z += (dz / len) * step;
      b.facing = dAtan2(dz, dx);
      this.land.pushOut(b, def.r);
      const made = ((b.x - ox) * dx + (b.z - oz) * dz) / (len * step || 1);
      if (made < 0.35 && !(b.detourT > 0)) { b.detour = (b.id % 2 ? 1 : -1) * 1.1; b.detourT = 0.8; }
    }
  }

  /** (1.5.2) A Thornhog's charge: the wind-up (a lane marked), then straight along it. */
  charging(b, def, dt) {
    const K = b.ch, C = MOVES.hog.charge;
    b.moving = false;
    if (K.t < 0) { K.t += dt; return; }
    const step = Math.min(K.left, C.speed * dt), wx = b.x + K.dx * step, wz = b.z + K.dz * step;
    b.x = wx; b.z = wz;
    b.moving = true;
    for (const q of this.players.values()) {
      if (q.dead || K.hit.includes(q.pid) || dHypot(q.x - b.x, q.z - b.z) > def.r + 0.55 || q.y - (q.g || 0) > 0.6 || q.roll || q.guard > 0) continue;
      K.hit.push(q.pid);
      this.harm(q, def.dmg * C.mult, b);
    }
    this.land.pushOut(b, def.r);
    K.left -= step;
    const stopped = dHypot(b.x - wx, b.z - wz) > step * 0.45;
    if (stopped && this.solidBy(b, 0.35)) {
      // into a tree or a rock: dazed (a moment to punish it)
      b.ch = null;
      b.stunUntil = Math.max(b.stunUntil || 0, this.time + C.daze);
      this.emit('wallSlam', { id: b.id, pid: 0, x: b.x, z: b.z, self: 1 }); // (1.12.1) its own name: as 'slam' it was taken for a skill's slam
      return;
    }
    if (K.left <= 0 || stopped) b.ch = null;
  }

  /** (1.5.2) A Cairn Golem's stamp: arms up (a ring marked), then down. */
  stamping(b, def) {
    b.moving = false;
    if (this.time < b.gs.at) return;
    b.gs = null;
    const S = MOVES.golem.slam;
    this.emit('crash', { id: b.id, x: b.x, z: b.z, r: S.r });
    for (const q of this.players.values()) {
      if (q.dead || dHypot(q.x - b.x, q.z - b.z) > S.r || q.y - (q.g || 0) > 0.6 || q.roll || q.guard > 0) continue;
      this.harm(q, def.dmg * S.mult, b);
    }
  }

  /** (1.5.1) A beast knocked back: it slides, and if something solid stops it, it is slammed. */
  knocked(b, def, dt) {
    const K = b.kb;
    b.moving = false;
    const step = Math.min(dt, K.t);
    const wx = b.x + K.vx * step, wz = b.z + K.vz * step;
    b.x = wx; b.z = wz;
    this.land.pushOut(b, def.r);
    K.t -= step;
    const stopped = dHypot(b.x - wx, b.z - wz) > dHypot(K.vx, K.vz) * step * 0.45;
    if (stopped && this.solidBy(b, 0.35)) {
      b.kb = null;
      const p = this.players.get(K.pid);
      if (p) this.hurt(b, p, K.dmg);
      if (!b.dead) { b.stunUntil = Math.max(b.stunUntil || 0, this.time + KNOCK.stun); b.wind = false; }
      this.emit('wallSlam', { id: b.id, pid: K.pid, x: b.x, z: b.z });
      return;
    }
    if (K.t <= 0 || stopped) b.kb = null;
  }

  /** (1.5.1) Whether something solid (not water) stands within `gap` m of a beast's edge. */
  solidBy(b, gap) {
    const r = rad(b);
    for (const o of this.land.near(b.x, b.z, r + gap + 0.5)) {
      if (o.kind === 'water') continue;
      if (o.shape === 'box') {
        const c = dCos(o.rot), sn = dSin(o.rot), dx = b.x - o.x, dz = b.z - o.z;
        const lx = dx * c + dz * sn, lz = -dx * sn + dz * c;
        const ex = Math.max(0, Math.abs(lx) - o.hw), ez = Math.max(0, Math.abs(lz) - o.hd);
        if (dHypot(ex, ez) < r + gap) return true;
      } else if (dHypot(b.x - o.x, b.z - o.z) < o.r + r + gap) return true;
    }
    return false;
  }

  /**
   * (1.1) A world boss, every few seconds, marks where it will strike (a ring on the ground, seen at once) and strikes a
   * moment later: everyone in it is hurt hard, unless they are out of it, rolling, or in the air (jump it!).
   */
  bossSlam(b, p, dt) {
    const S = BOSSES[b.type].slam;
    if (b.tele) {
      if (this.time < b.tele.at) return;
      const T = b.tele;
      b.tele = null;
      this.emit('crash', { id: b.id, x: T.x, z: T.z, r: S.r });
      for (const q of this.players.values()) {
        if (q.dead || dHypot(q.x - T.x, q.z - T.z) > S.r || q.y - (q.g || 0) > 0.6 || q.roll || q.guard > 0) continue; // (1.5.2) in the air above the ground there (on a hill, q.y alone said 'jumping')
        this.harm(q, b.def.dmg * S.dmg, b);
      }
      return;
    }
    b.slamT -= dt;
    if (b.slamT > 0) return;
    b.slamT = S.every;
    b.tele = { x: p.x, z: p.z, at: this.time + S.warn };
    this.emit('tele', { id: b.id, x: p.x, z: p.z, r: S.r, warn: S.warn });
  }

  /** A blow on a hero from a beast (armour taken off), and their going down. */
  harm(p, dmg, b) {
    if (p.spared) return;
    p.hp -= dmg * (1 - Math.min(0.6, M(p, 'armour')));
    p.calm = 0;
    this.emit('swipe', { id: b.id, pid: p.pid, dmg: Math.round(dmg), x: b.x, z: b.z, big: 1 });
    if (p.hp <= 0 && !p.dead) {
      p.hp = 0;
      p.dead = true;
      p.downT = DOWN;
      p.leap = p.roll = p.whirl = p.draw = null;
      this.emit('down', { pid: p.pid, x: p.x, z: p.z, by: b.id });
    }
  }

  emit(type, data) {
    this.events.push({ type, t: this.time, ...data });
    if (this.events.length > 400) this.events.splice(0, this.events.length - 400);
  }
}

/** Where along the segment (x0, z0)-(x1, z1) (0 to 1) it first comes within r of (cx, cz), or null. */
export function segHit(x0, z0, x1, z1, cx, cz, r) {
  const dx = x1 - x0, dz = z1 - z0;
  const len2 = dx * dx + dz * dz;
  let t = len2 > 0 ? ((cx - x0) * dx + (cz - z0) * dz) / len2 : 0;
  t = Math.max(0, Math.min(1, t));
  const px = x0 + dx * t - cx, pz = z0 + dz * t - cz;
  return px * px + pz * pz <= r * r ? t : null;
}
