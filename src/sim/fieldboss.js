// (1.95) Field bosses: a great named enemy on a region's side map, for the regions with no boss of their own.
//
// Ko Ko, 12 December 2026: "please make sure the game progression is good, player have worth while goals, and you may
// take reference to other games (can mainly be maplestory)". The road to 100 has three bosses (the Warden at 38, the
// Gardener at 68, The Unmade at 98) and four regions with none: the Greenwood, Frostfall, Sunscar and Stormspire.
// MapleStory's maps have an area boss walking them, which anyone there can join in on. Each of those four regions
// gets one, on its side map (which the trail leads to in the second half of the region's levels): something to
// find, to fight together on a shared road, and to cross off the region's log.
//
// A field boss is an ordinary enemy of its kind made great (FIELD), with a name, one modifier and a Storied
// enemy's spoils, standing at the far end of its map. It is not a boss as the game counts bosses (no room, no
// Nightmare, no cinematic): nothing about the story's bosses changes. It comes back for a hero once that hero has
// beaten FIELD.kills more enemies, so it cannot be farmed by walking in and out.
import { MAPS } from './maps.js';

export const FIELD = {
  hp: 16, // times an ordinary enemy's health (an elite is 2.6, a Storied enemy 5)
  dmg: 1.2, // (level 200) 1.35 before gear was toned down: fights run 10 to 20% longer, so a blow is a little lighter
  scale: 1.75,
  reward: 25, // EXP and gold, times an ordinary enemy's
  kills: 60, // enemies a hero beats before it comes back for them
  rarity: 4, // its sure piece of gear: Mythic, of its level
  sand: 3, // times what a Storied enemy leaves
};

/**
 * (1.97) An elder: the field boss of a danger map. A danger map is ten to thirty levels above the rest of its region
 * and had nothing on it to come back for but its enemies; each one's own words already said something was there
 * ("Something there likes it that way"). Greater than a field boss in every way, and it gives an Ancient piece and
 * a Wishbloom Elixir ((1.100) it was a Greater Health Potion).
 */
export const ELDER = { hp: 24, dmg: 1.15, /* (level 200) 1.3: lighter with FIELD's */ scale: 2.1, reward: 40, kills: 60, rarity: 5, sand: 5, greater: 1 };
/** What a field boss is made with: an elder's numbers, or a field boss's. */
export const fieldKind = (id) => { const F = FIELD_BOSSES[id], K = F && F.elder ? ELDER : FIELD; return F && F.hp ? { ...K, hp: F.hp } : K; };

export const FIELD_BOSSES = {
  mossback: { name: 'Old Mossback', region: 'greenwood', map: 'thistledown', type: 'grunt', affix: null, say: 'A Husk that has stood in the meadow so long the moss took it for a stone.' },
  whitehowl: { name: 'The White Howl', region: 'frostfall', map: 'tarn', type: 'wolf', affix: 'frostbound', say: 'The wolf the pack on the Pass answers to. It comes down to the tarn to drink.' },
  glassmother: { name: 'The Glass Mother', region: 'sunscar', map: 'glassflats', type: 'scarab', affix: 'shielded', say: 'The scarabs nest under the glass. This is what they nest around.' },
  stormcrown: { name: 'Stormcrown', region: 'stormspire', map: 'thunderhead', type: 'wraith', affix: 'swift', say: 'A wraith that wears the lightning the way the shelf does.' },
  // (1.97) the elders, one on each danger map. `hp`: its own multiple (a golem has five times a wraith's health to
  // start with), set so a hero of its level fights it for about two minutes
  heartwood: { name: 'The Heartwood', elder: true, region: 'greenwood', map: 'oldgrowth', type: 'brute', hp: 20, affix: 'vampiric', say: 'What the oldest tree grew round. Nothing that went in to cut it came back out.' },
  unquenched: { name: 'The Unquenched', elder: true, region: 'marches', map: 'smoulder', type: 'golem', hp: 11, affix: 'volatile', say: 'The ground behind the Keep never went out. This is the part of it that walks.' },
  longwatcher: { name: 'The Long Watcher', elder: true, region: 'frostfall', map: 'longnight', type: 'wraith', hp: 28, affix: 'frostbound', say: 'Past the last cairn the sun does not come up. This is what likes it that way.' },
  glassvoice: { name: 'The Voice in the Glass', elder: true, region: 'sunscar', map: 'singingsands', type: 'scarab', hp: 15, affix: 'reflective', say: 'The wind over the glass sounds like voices. This one knows your name.' },
  firstcap: { name: 'The First Cap', elder: true, region: 'gloomcap', map: 'motherbed', type: 'golem', hp: 6, affix: 'shielded', say: 'Every cap in the Hollow is one growth. It started here, round this.' },
  drownedcaptain: { name: 'The Drowned Captain', elder: true, region: 'stormspire', map: 'drownedstair', type: 'knight', hp: 15, affix: 'shielded', say: 'The stair is flooded to the third landing. The captain of its guard never left the fourth.' },
};
export const FIELD_IDS = Object.keys(FIELD_BOSSES);
/** The field boss of a map (or null). */
export const fieldOn = (mapId) => FIELD_IDS.find((id) => FIELD_BOSSES[id].map === mapId) || null;
/** The field boss of a region, on its side map (or null). */
export const fieldOf = (region) => FIELD_IDS.find((id) => FIELD_BOSSES[id].region === region && !FIELD_BOSSES[id].elder) || null;
/** (1.97) The elder of a region, on its danger map (or null). */
export const elderOf = (region) => FIELD_IDS.find((id) => FIELD_BOSSES[id].region === region && FIELD_BOSSES[id].elder) || null;
/** Its level: the top of its map's range. */
export const fieldLevel = (id) => { const m = MAPS[FIELD_BOSSES[id].map]; return (m.level || 1) + (m.levelSpan || 0); };
/** Has this hero beaten it? How many more enemies before it comes back for them? */
/** (1.97) The elders, and how many this hero has beaten. All six: the title Came Back Stronger. */
export const ELDER_IDS = Object.keys(FIELD_BOSSES).filter((id) => FIELD_BOSSES[id].elder);
export const ELDER_TITLE = { id: 'elders', name: 'Came Back Stronger' };
export const eldersBeaten = (p) => ELDER_IDS.filter((id) => p && p.fieldKills && p.fieldKills[id] > 0).length;
export const fieldBeaten = (p, id) => ((p && p.fieldKills && p.fieldKills[id]) || 0) > 0;
export const fieldWait = (p, id) => Math.max(0, (p && p.fieldWait && p.fieldWait[id]) || 0);
