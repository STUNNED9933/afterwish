// (2.5.1) The Guide (U), MapleStory's guide: one page that says what to do next for your level, and takes you there.
// Ko Ko: "Need a dedicated guide page like maple, than crowding the journal ... Guides should support the goal of
// players, which is to level and reach job advancements, and beat bosses to get rewarded for their efforts", and
// "optimize the guide so players (especially returning players) are not overwhelmed". So: one next step at the top,
// then the next job, three places to level, three bosses to beat, and the quests that fit the level. Nothing else.
import { MAPS } from '../sim/maps.js';
import { QUESTS, QUEST_IDS, NPCS } from '../sim/story.js';
import { ENEMIES } from '../sim/defs.js';
import { TABS } from '../sim/skilltree.js';
import { townOf } from '../sim/regions.js';
import { nextMain, idlePick, trainMaps, gateTo, questWants, notReadyWhy, mapReady, jobQuest } from './guide.js';

const STORY = new Set(['main']);
const SIDE = new Set(['side', 'story', 'feature', 'special']);
/** How far below the hero a quest still counts as "for your level". */
export const QUEST_BAND = 12;

const bossName = (t) => (ENEMIES[t] ? ENEMIES[t].name : t);
const mapName = (id) => (MAPS[id] ? MAPS[id].name : id);
/** Where to stand to reach a map by the Waygate: the map itself, or (for a boss's room) the map with its door. */
const doorOf = (id) => (MAPS[id] && MAPS[id].lairOf ? MAPS[id].lairOf : id);

/** The job ladder: the job held now, the next, and how far along. */
export function jobStep(world) {
  const p = world.player, lv = p.level || 1;
  const jobs = TABS.map(([id, name, at]) => ({ id, name, at }));
  const held = jobs.filter((j) => lv >= j.at).pop() || null;
  const next = jobs.find((j) => lv < j.at) || null;
  const from = held ? held.at : 1;
  return { held, next, lv, pct: next ? Math.max(0, Math.min(1, (lv - from) / Math.max(1, next.at - from))) : 1 };
}

/** The one thing to do next: the main quest in hand or open, else the best quest for the level, else a map to level on. */
export function nextStep(world) {
  const p = world.player, qs = p.quests || {};
  const jq = jobQuest(world); // (2.6.2) a job advancement before anything
  if (jq) return { kind: 'quest', id: jq.id, main: true, job: true, take: !jq.have, ready: !!jq.ready };
  for (const id of QUEST_IDS) if (STORY.has(QUESTS[id].cat) && !QUESTS[id].repeat && qs[id] && qs[id].s !== 'done') return { kind: 'quest', id, main: true, ready: qs[id].s === 'ready' };
  const nm = nextMain(world);
  if (nm && !nm.at) return { kind: 'quest', id: nm.id, main: true, take: true };
  const pick = idlePick(world);
  if (pick) return { kind: 'quest', id: pick, take: !qs[pick], ready: !!qs[pick] && qs[pick].s === 'ready', wait: nm ? nm.at : 0 };
  const m = trainMaps(world, 1)[0];
  return m ? { kind: 'train', map: m, wait: nm ? nm.at : 0 } : null;
}

/** Bosses to beat: the ones near the level not yet beaten (the first win pays most), else the strongest beaten, again. */
export function bossSteps(world, n = 3) {
  const p = world.player, kills = p.bossKills || {};
  const all = [];
  for (const [id, M] of Object.entries(MAPS)) {
    if (!M.boss || !ENEMIES[M.boss] || M.hall || M.lacuna || M.deep) continue;
    const lv = M.level || 1;
    if (lv > p.level + 5) continue;
    const door = doorOf(id);
    if (!MAPS[door] || (!mapReady(world, door) && !gateTo(world, door))) continue;
    all.push({ map: id, door, boss: M.boss, name: bossName(M.boss), level: lv, beaten: (kills[M.boss] || 0) > 0 });
  }
  const fresh = all.filter((b) => !b.beaten).sort((a, b) => b.level - a.level);
  const again = all.filter((b) => b.beaten).sort((a, b) => b.level - a.level);
  return [...fresh, ...again].slice(0, n);
}

/** The quests for this level, in hand first, then open to take: none far below or above it. */
export function questSteps(world, n = 5) {
  const p = world.player, qs = p.quests || {};
  const out = [];
  for (const id of QUEST_IDS) {
    const q = QUESTS[id], st = qs[id];
    if (!q || q.retired || q.repeat || !(SIDE.has(q.cat) || STORY.has(q.cat))) continue;
    const have = !!st && st.s !== 'done';
    if (!have && !(world.questOpen && world.questOpen(id))) continue;
    const lv = q.level || 1;
    if (lv > p.level + 2 || (!have && lv < p.level - QUEST_BAND)) continue;
    const wants = questWants(world, id);
    out.push({ id, name: q.name, level: lv, main: STORY.has(q.cat), have, ready: have && st.s === 'ready', blocked: !!(wants && wants.length && notReadyWhy(world, id)), giver: q.giver && NPCS[q.giver] ? NPCS[q.giver].name : '' });
  }
  return out.sort((a, b) => (b.ready - a.ready) || (b.main - a.main) || (b.have - a.have) || Math.abs(p.level - a.level) - Math.abs(p.level - b.level)).slice(0, n);
}

/**
 * Where the Waygate takes you for a map: the map itself if it can, else its region's town (opened by level: maps.js
 * farOpen), from where the trail walks you on. Null if neither.
 */
export function goFor(world, id) {
  const door = doorOf(id);
  if (gateTo(world, door)) return door;
  const t = townOf(door);
  return t && t !== door && MAPS[t] && gateTo(world, t) ? t : null;
}

/** Everything the page shows. `go`: where the Waygate would take the hero for it (a map, its town, or null). */
export function guidePage(world) {
  const p = world.player;
  const step = nextStep(world);
  if (step && step.kind === 'train') step.go = goFor(world, step.map);
  const maps = trainMaps(world, 3).map((id) => ({ id, name: mapName(id), level: MAPS[id].level || 1, go: goFor(world, id), here: world.map && world.map.id === id }));
  return { level: p.level, job: jobStep(world), step, maps, bosses: bossSteps(world).map((b) => ({ ...b, go: goFor(world, b.map), doorName: mapName(b.door) })), quests: questSteps(world) };
}
