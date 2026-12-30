// (1.93) Region logs: what there is to do in each region, counted, with something for finishing it.
//
// Ko Ko, 12 December 2026: "player have worth while goals ... you may take reference to other games (can mainly be
// maplestory)". A region has a town, a road or two, a side map, a danger map, glimmers, its people's quests and
// a boss (three have one in a room of its own; (1.95) the other four a field boss on the side map): all of it was there (1.88, 1.92) and nothing said how much of it a hero had done. A log
// reads what the hero has done (never changes it) and lists it; a finished log pays once and gives a title that
// other players see (sim/titles.js).
//
//   regionLog(p, rid)   the lines: [{ id, name, have, need, done, next }]
//   regionDone(p, rid)  every line done
//   REGION_PRIZE[rid]   what finishing it gives: { title, name (the title's words), sand, gold }
//
// The danger map is part of the log on purpose: it is ten or twenty levels above the rest of its region, so a log is
// finished by coming back stronger, the way an old map is come back to.
import { MAPS } from './maps.js';
import { REGIONS, REGION_IDS, REGION_TOWN, regionBand } from './regions.js';
import { QUESTS, NPCS, SIGNS, questOpensAt } from './story.js';
import { ENEMIES } from './defs.js';
import { FIELD_BOSSES, fieldOf, elderOf, fieldLevel, fieldBeaten } from './fieldboss.js'; // (1.95); (1.97) elders

/** What finishing a region's log gives. `name`: the title's words. */
export const REGION_PRIZE = {
  greenwood: { title: 'log_greenwood', name: 'Greenwood Wayfarer', sand: 6, gold: 1500 },
  marches: { title: 'log_marches', name: "Charwick's Own", sand: 10, gold: 3000 },
  frostfall: { title: 'log_frostfall', name: 'Hearth-Guest', sand: 12, gold: 4000 },
  sunscar: { title: 'log_sunscar', name: 'Of Good Account', sand: 14, gold: 5000 },
  gloomcap: { title: 'log_gloomcap', name: 'Wick-Blessed', sand: 16, gold: 6000 },
  stormspire: { title: 'log_stormspire', name: 'Fair-Winded', sand: 18, gold: 7000 },
  starfall: { title: 'log_starfall', name: 'Watch-Keeper', sand: 20, gold: 8000 },
  // (level 200) the Far Lands (farlands.js)
  saltmere: { title: 'log_saltmere', name: 'Light-Keeper', sand: 22, gold: 20000 },
  amberwood: { title: 'log_amberwood', name: 'Sap-Friend', sand: 22, gold: 20000 },
  veilmoor: { title: 'log_veilmoor', name: 'Bell-Walker', sand: 22, gold: 20000 },
  ironroot: { title: 'log_ironroot', name: 'Lamp-Bearer', sand: 26, gold: 30000 },
  mirrorlake: { title: 'log_mirrorlake', name: 'The One Who Chose', sand: 26, gold: 30000 },
  gildedruin: { title: 'log_gildedruin', name: 'Gold-Gloved', sand: 26, gold: 30000 },
  highcloud: { title: 'log_highcloud', name: 'Stair-Climber', sand: 30, gold: 40000 },
  bonefields: { title: 'log_bonefields', name: 'Fire-Guest', sand: 30, gold: 40000 },
};
/** (level 200) The mountain road's seven, and the Far Lands' eight: each set finished gives one more title. */
export const ROAD_REGIONS = REGION_IDS.filter((r) => !REGIONS[r].far);
export const FAR_REGIONS = REGION_IDS.filter((r) => REGIONS[r].far);
/** Every log finished: one more title, and an Anvil Ward. */
export const ALL_REGIONS_PRIZE = { title: 'log_votum', name: 'Wayfarer of Votum', sand: 30, gold: 15000, ward: 1 };
/** (level 200) Every Far Lands log finished. */
export const ALL_FAR_PRIZE = { title: 'log_farlands', name: 'Walker of the Far Lands', sand: 50, gold: 60000, ward: 2 };

const later = (m) => !!(m.unlock || m.fromTier); // opens after The Unmade: not part of the climb's log
const roadQuest = (q) => q && !q.retired && !q.repeat && !q.cls && !q.job && !q.act3 && !q.ch2 && !q.beyond && !q.perTier;

/** What a region's log is made of (the same for every hero). */
function partsOf(rid) {
  const R = REGIONS[rid], ids = Object.keys(R.maps), town = REGION_TOWN[rid];
  const walk = ids.filter((id) => { const m = MAPS[id]; return m && !m.safe && !m.bossOnly && !m.danger && !m.starlit && !later(m); });
  const danger = ids.filter((id) => MAPS[id] && MAPS[id].danger && !later(MAPS[id]));
  const bosses = ids.filter((id) => MAPS[id] && MAPS[id].bossOnly && MAPS[id].boss && !later(MAPS[id])).map((id) => MAPS[id].boss);
  const signs = Object.keys(SIGNS).filter((s) => ids.includes(SIGNS[s].map) && MAPS[SIGNS[s].map] && !MAPS[SIGNS[s].map].starlit /* (2.57.0) never a Starlit map's: it is off the road */ && !later(MAPS[SIGNS[s].map]) && !SIGNS[s].errand);
  // the town's people's quests; Haven's four give quests for the whole road, so the Greenwood's are Haven's below the
  // level the next region starts at
  const band = regionBand(rid), top = band ? band[1] : 19;
  const quests = Object.keys(QUESTS).filter((id) => {
    const q = QUESTS[id], who = NPCS[q.giver];
    if (!roadQuest(q) || !who) return false;
    return town === 'town' ? (who.map || 'town') === 'town' && (q.level || 0) <= top && q.cat !== 'feature' : who.map === town;
  });
  const field = fieldOf(rid) ? [fieldOf(rid)] : []; // (1.95) the region's field boss, where it has one
  const elder = elderOf(rid) ? [elderOf(rid)] : []; // (1.97) the elder on its danger map
  return { town, walk, danger, bosses, signs, quests, field, elder };
}
const PARTS = {};
for (const rid of REGION_IDS) PARTS[rid] = partsOf(rid);
export const regionParts = (rid) => PARTS[rid];

const nameOf = (id) => (MAPS[id] ? MAPS[id].name : id);

/** A region's log for this hero: its lines, each counted. */
export function regionLog(p, rid) {
  const P = PARTS[rid];
  if (!P || !p) return [];
  const seen = p.visited || [], read = p.signs || [], qs = p.quests || {}, kills = p.bossKills || {};
  const out = [];
  const add = (id, name, list, has, nextOf) => {
    if (!list.length) return;
    const have = list.filter(has).length, miss = list.find((x) => !has(x));
    out.push({ id, name, have, need: list.length, done: have >= list.length, next: miss != null ? nextOf(miss) : 'Done.' });
  };
  add('town', `Find ${nameOf(P.town)}`, [P.town], (id) => id === 'town' || seen.includes(id), (id) => `Walk into ${nameOf(id)}: its way in is on the region's map.`);
  add('walk', 'Walk every road and side map', P.walk, (id) => seen.includes(id), (id) => `Not yet walked: ${nameOf(id)}.`);
  add('quests', `Finish the work ${P.town === 'town' ? "Haven's people have here" : `${nameOf(P.town)}'s people have`}`, P.quests, (id) => qs[id] && qs[id].s === 'done', (id) => `Next: "${QUESTS[id].name}", from ${NPCS[QUESTS[id].giver].name}${(p.level || 1) < questOpensAt(QUESTS[id]) ? ` (opens at level ${questOpensAt(QUESTS[id])})` : ''}.`);
  add('signs', 'Read every glimmer', P.signs, (id) => read.includes(id), (id) => `One unread in ${nameOf(SIGNS[id].map)}.`);
  add('boss', P.bosses.length > 1 ? 'Beat its bosses' : `Beat ${P.bosses[0] && ENEMIES[P.bosses[0]] ? ENEMIES[P.bosses[0]].name : 'its boss'}`, P.bosses, (b) => kills[b] > 0, (b) => `${ENEMIES[b] ? ENEMIES[b].name : b} still stands.`);
  add('field', P.field.length ? `Beat ${FIELD_BOSSES[P.field[0]].name}` : '', P.field, (id) => fieldBeaten(p, id), (id) => `It walks ${nameOf(FIELD_BOSSES[id].map)}, at the far end (level ${fieldLevel(id)}). ${FIELD_BOSSES[id].say}`); // (1.95)
  add('danger', 'Set foot on its danger map', P.danger, (id) => seen.includes(id), (id) => `${nameOf(id)}: levels ${MAPS[id].level} to ${MAPS[id].level + (MAPS[id].levelSpan || 0)}. Come back stronger.`);
  // (1.97) and the elder that waits on it: the line a hero comes back for, twenty levels on
  add('elder', `Beat ${P.elder.length ? FIELD_BOSSES[P.elder[0]].name : 'its elder'}`, P.elder, (id) => fieldBeaten(p, id), (id) => `It waits at the far end of ${nameOf(FIELD_BOSSES[id].map)}, level ${fieldLevel(id)}. Come back stronger.`);
  return out;
}

/** Lines done, and lines in all. */
export function regionCount(p, rid) {
  const L = regionLog(p, rid);
  return { have: L.filter((x) => x.done).length, need: L.length };
}

export function regionDone(p, rid) {
  const L = regionLog(p, rid);
  return L.length > 0 && L.every((x) => x.done);
}

/** Logs this hero has been paid for. */
export const regionsPaid = (p) => (p && p.regionsDone) || [];
