// (1.93) Level milestones: something waiting at every tenth level.
//
// Ko Ko, 12 December 2026: "please make sure the game progression is good, player have worth while goals ... to ensure
// players look forward to playing the game." With the climb timed at about six hours (1.92), a ten of levels is 15 to
// 50 minutes of play, and four of the ten tens had nothing at their end (the job advancements are at 10, 30, 60 and
// 100). Now every tenth level gives a gift, said beforehand (the Goals window, the level-up banner from five levels
// out), so there is always a next thing to reach and you know what it is.
//
// A milestone gives, once a hero:
//   - a piece of gear of your level for your weakest slot, of a set rarity (an Immortal at the job levels 30, 60, 100)
//   - Recasting Sand (1.90: every stat reroll takes some, and a new hero has none)
//   - gold
//   - at 50 and 100, an Anvil Ward; at 30, 60 and 100, a title (sim/titles.js)
//   - (1.99) at 30, 60 and 100 (the Second, Third and Fourth Job), a Bag Expansion Token: MapleStory gives bag
//     slots on job advancement, and these three are the only tokens outside a limited-time event's shop
// Only data and small pure helpers; the giving is World.milestoneGive.

/** rarity: 4 Mythic, 5 Ancient, 6 Immortal (sim/items.js RARITIES). */
export const MILESTONES = [
  { level: 10, rarity: 4, sand: 2, gold: 600, job: 'First Job' },
  { level: 20, rarity: 4, sand: 4, gold: 1200 },
  { level: 30, rarity: 6, sand: 6, gold: 1800, job: 'Second Job', title: 'roadworn', token: 1 },
  { level: 40, rarity: 5, sand: 8, gold: 2400 },
  { level: 50, rarity: 5, sand: 10, gold: 3000, ward: 1 },
  { level: 60, rarity: 6, sand: 12, gold: 3600, job: 'Third Job', title: 'fartravelled', token: 1 },
  { level: 70, rarity: 5, sand: 14, gold: 4200 },
  { level: 80, rarity: 5, sand: 16, gold: 4800 },
  { level: 90, rarity: 5, sand: 18, gold: 5400 },
  { level: 100, rarity: 6, sand: 20, gold: 6000, ward: 1, job: 'Fourth Job', title: 'hundredfold', token: 1 },
  // (2.17.0) and on to 200. Ko Ko, 22 December 2026: "can you fix the progression?" The second hundred levels are the
  // long half of the climb and had nothing at their tens: a hero past 100 had "Every one." on the Goals page for a
  // hundred levels. Ancient for the weakest slot while the Far Lands and the Deep are the road (an Immortal at 150, half
  // way), Immortals from 180 where Lacuna asks for them, and the 5th Job's at 200 with a title.
  { level: 110, rarity: 5, sand: 22, gold: 7000 },
  { level: 120, rarity: 5, sand: 24, gold: 8000 },
  { level: 130, rarity: 5, sand: 26, gold: 9000 },
  { level: 140, rarity: 5, sand: 28, gold: 10000 },
  { level: 150, rarity: 6, sand: 30, gold: 12000, ward: 1 },
  { level: 160, rarity: 5, sand: 32, gold: 13000 },
  { level: 170, rarity: 5, sand: 34, gold: 14000 },
  { level: 180, rarity: 6, sand: 36, gold: 16000 },
  { level: 190, rarity: 6, sand: 38, gold: 18000 },
  { level: 200, rarity: 6, sand: 40, gold: 25000, ward: 1, job: 'Fifth Job', title: 'twohundredfold' },
];
/** (2.17.0) The milestones past 100 that a hero's level is past but that it has not had (they were added after it
 *  passed them): owed their Sand, gold and Wards, not the gear, as milestonesOwed gives a hero from before milestones.
 *  Only the new ones: the first ten keep the rule they had. */
export const MILESTONES_NEW_FROM = 110;
export function milestonesMissed(p) {
  const had = (p && p.milestones) || [], past = MILESTONES.filter((M) => M.level >= MILESTONES_NEW_FROM && M.level <= ((p && p.level) || 1) && !had.includes(M.level));
  return { had: past.map((M) => M.level), sand: past.reduce((s, M) => s + M.sand, 0), gold: past.reduce((s, M) => s + M.gold, 0), ward: past.reduce((s, M) => s + (M.ward || 0), 0), token: past.reduce((s, M) => s + (M.token || 0), 0) };
}
export const MILESTONE_AT = {};
for (const M of MILESTONES) MILESTONE_AT[M.level] = M;

const RARITY_WORD = { 4: 'a Mythic', 5: 'an Ancient', 6: 'an Immortal' };

/** The next milestone this hero has not had (or null: all ten). */
export function nextMilestone(p) {
  const had = (p && p.milestones) || [];
  return MILESTONES.find((M) => !had.includes(M.level)) || null;
}

/** How many this hero has had. */
export const milestonesHad = (p) => MILESTONES.filter((M) => ((p && p.milestones) || []).includes(M.level)).length;

/** One plain sentence: what a milestone gives. */
export function milestoneSays(M) {
  const parts = [`${RARITY_WORD[M.rarity]} piece for your weakest slot`, `${M.sand} Recasting Sand`, `${M.gold.toLocaleString('en-US')} gold`];
  if (M.ward) parts.push(M.ward > 1 ? `${M.ward} Anvil Wards` : 'an Anvil Ward');
  if (M.token) parts.push('a Bag Expansion Token'); // (1.99)
  if (M.title) parts.push('a title');
  return parts.slice(0, -1).join(', ') + ' and ' + parts[parts.length - 1];
}

/**
 * A hero made before milestones (a save with no list): the ones its level is already past count as had, and it is
 * owed their Sand, gold and Wards (not the gear: a level 20 piece is no gift at level 80).
 * @returns {{ had: number[], sand: number, gold: number, ward: number, token: number }}
 */
export function milestonesOwed(level) {
  const past = MILESTONES.filter((M) => M.level <= (level || 1));
  return { had: past.map((M) => M.level), sand: past.reduce((s, M) => s + M.sand, 0), gold: past.reduce((s, M) => s + M.gold, 0), ward: past.reduce((s, M) => s + (M.ward || 0), 0), token: past.reduce((s, M) => s + (M.token || 0), 0) };
}
