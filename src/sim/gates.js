// (1.45) What a hero must be to go through a door the account has opened. Ko Ko, 9 December 2026: "crack in the air
// (portal to bring to lacuna) should not allow players to walk through unless they are strong enough (level 100,
// enough combat power) even if other characters in the account are strong enough ... Make this a consistent rule
// for all unlockable maps."
//
// The rule: the account's progress shows a hero the door; the hero's own strength takes them through it.
//   Lacuna (the crack, and the Waygate to its maps): its first map's level (176), and half the Combat Power its first boss asks for.
//   Caelum (from below, by the stair or the Waygate): two below its maps (198), and half the Combat Power its first Granted asks for.
// (The Deep already asks each hero for their own tier and Ember. The Wishkeep and the Verge are the account's home
// and its crossroads, with nothing in them that fights unasked: every hero may stand there.)
import { CONFIG } from '../config.js';
import { BOSS_CP } from './bosscp.js';
import { LEVELS_200 } from './levels200.js'; // (level 200)
import { steadyRatings } from '../power.js';

// (level 200) to two figures (it was to the nearest 100,000: the gates are smaller numbers now)
const round = (x) => { let k = 1; while (x >= 100 * k) k *= 10; return Math.round(x / k) * k; }; // whole-number steps: no Math.log10 in the simulation
export const GATES = {
  lacuna: { level: LEVELS_200.glade, cp: round(Math.min(BOSS_CP.l_cairn, BOSS_CP.l_vesper) * 0.5) },
  // (1.52) Ko Ko: "Caelum unlock conditions need to add combat power and level requirements (it is even harder than
  // the deep's final boss)": level 100 and half the Combat Power its first Granted asks for, for every hero going up
  // from below (one already in Caelum may move about it).
  // (2.17.0) Caelum is the end of the climb (its maps are level 200): it opens two levels below them, as every place
  // on the climb does, so the last levels can be made up there (it was 180)
  caelum: { level: LEVELS_200.skyroad - 2, cp: round(BOSS_CP.sky1 * 0.5) },
};

/** Its Combat Power as the HUD shows it (0 if it cannot be worked out). */
export function heroPower(world) {
  try { return steadyRatings(world).cp || 0; } catch { return 0; }
}

/**
 * (2.17.0) Nobody loses a door. A hero who took The Sky Road while Caelum stood at 180 goes up by the gate as it was
 * then (level 180, half of what its first Granted asked: 800,000), not the new one (198). What is up there is level
 * 200 now, so they will want Lacuna's levels first; the way stays theirs.
 */
export const CAELUM_GATE_WAS = { level: 180, cp: 800000 };
const gateFor = (key, p) => (key === 'caelum' && p && p.quests && p.quests.sky1 ? CAELUM_GATE_WAS : GATES[key]);

/** What this hero still lacks for a gate: null (through), or { level, cp, have } to tell them. */
export function gateLack(world, key, p = world.player) {
  const G = gateFor(key, p);
  if (!G || world.trial) return null;
  const have = G.cp > 0 ? heroPower(world) : 0;
  if (p.level >= G.level && have >= G.cp) return null;
  return { level: p.level < G.level ? G.level : 0, cp: have < G.cp ? G.cp : 0, have };
}

/** How long a hero is safe after arriving on a map, at least and at most (seconds): see `arriveHero`. */
export const ARRIVE = { min: 2, max: 8, tail: 0.6 };
