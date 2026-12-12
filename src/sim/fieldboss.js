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
  dmg: 1.35,
  scale: 1.75,
  reward: 25, // EXP and gold, times an ordinary enemy's
  kills: 60, // enemies a hero beats before it comes back for them
  rarity: 4, // its sure piece of gear: Mythic, of its level
  sand: 3, // times what a Storied enemy leaves
};

export const FIELD_BOSSES = {
  mossback: { name: 'Old Mossback', region: 'greenwood', map: 'thistledown', type: 'grunt', affix: null, say: 'A Husk that has stood in the meadow so long the moss took it for a stone.' },
  whitehowl: { name: 'The White Howl', region: 'frostfall', map: 'tarn', type: 'wolf', affix: 'frostbound', say: 'The wolf the pack on the Pass answers to. It comes down to the tarn to drink.' },
  glassmother: { name: 'The Glass Mother', region: 'sunscar', map: 'glassflats', type: 'scarab', affix: 'shielded', say: 'The scarabs nest under the glass. This is what they nest around.' },
  stormcrown: { name: 'Stormcrown', region: 'stormspire', map: 'thunderhead', type: 'wraith', affix: 'swift', say: 'A wraith that wears the lightning the way the shelf does.' },
};
export const FIELD_IDS = Object.keys(FIELD_BOSSES);
/** The field boss of a map (or null). */
export const fieldOn = (mapId) => FIELD_IDS.find((id) => FIELD_BOSSES[id].map === mapId) || null;
/** The field boss of a region (or null). */
export const fieldOf = (region) => FIELD_IDS.find((id) => FIELD_BOSSES[id].region === region) || null;
/** Its level: the top of its map's range. */
export const fieldLevel = (id) => { const m = MAPS[FIELD_BOSSES[id].map]; return (m.level || 1) + (m.levelSpan || 0); };
/** Has this hero beaten it? How many more enemies before it comes back for them? */
export const fieldBeaten = (p, id) => ((p && p.fieldKills && p.fieldKills[id]) || 0) > 0;
export const fieldWait = (p, id) => Math.max(0, (p && p.fieldWait && p.fieldWait[id]) || 0);
