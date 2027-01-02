// (1.26) The quest trail: where the quest you're following wants you to go next, as a path on the ground.
//
// guideTarget(world, questId) works out a point on the map you're on: the person, glimmer, board, boss or enemy the
// quest wants, if it's here; if not, the portal (or Haven's Waygate) that is the first step of the shortest way to the
// map it's on. guidePath(world, target) is the walk there, round anything solid. Both only read the world.
import { MAPS, mapTier, isTown, TOWN_IDS, starlitFor } from '../sim/maps.js';
import { starlightOf } from '../sim/starlit.js'; // (2.57.0)
import { CONFIG } from '../config.js'; // (1.92) WAY_TOWNS
import { NPCS, SIGNS, QUESTS, QUEST_IDS, questOpensAt, LACUNA_MIGHT, LACUNA_MIGHT_BASE } from '../sim/story.js';
import { ENEMIES } from '../sim/defs.js';
import { caelumNeed } from '../sim/sigils.js';
import { CAELUM, DEEP, NIGHTMARE_TIER, TIERS } from '../sim/endgame.js';
import { BOSS_CP } from '../sim/bosscp.js';
import { LEVELS_200 } from '../sim/levels200.js'; // (level 200)
import { gateLack } from '../sim/gates.js';
import { FAR, FAR_IDS } from '../sim/farlands.js'; // (level 200)
const FAR_TOWNS = FAR_IDS.map((rid) => FAR[rid].town.id);
import { steadyRatings } from '../power.js';

/** Where an enemy (or boss) lives on the road: its boss map first, then by level. */
function enemyMaps(type) {
  return Object.entries(MAPS)
    .filter(([, m]) => !m.safe && (m.boss === type || (m.roster && m.roster[type])))
    .sort(([, a], [, b]) => (a.boss === type ? -1 : 0) - (b.boss === type ? -1 : 0) || (a.level || 0) - (b.level || 0))
    .map(([id]) => id);
}

/** What a quest wants, as places: [{ map, npc | sign | board | enemy | any }], or null if it isn't a place (the Loom...). */
/**
 * (2.61.1) "Finish the side stories of Pip, Bram and Odile": the step of them that comes next, each story from its first errand (Pip's scarf before Pip's second). Go looked
 * at the last quest of each only, and told a newcomer no side story was open while Pip stood there with one. One in hand first, then one to take, then the next to open.
 */
export function storiesStep(world, only = null) {
  const p = world.player, rows = [];
  for (const last of only ? [only] : ['scarf2', 'edric', 'tobin']) {
    let step = null;
    for (let q = last; q && QUESTS[q] && world.questState(q) !== 'done'; q = QUESTS[q].after) step = q;
    if (step) rows.push({ id: step, rank: p.quests[step] ? 0 : world.questOpen(step) ? 1 : 2 });
  }
  return rows.sort((a, b) => a.rank - b.rank || QUESTS[a.id].level - QUESTS[b.id].level)[0] || null;
}

export function questWants(world, id) {
  const q = QUESTS[id], p = world.player, st = p.quests && p.quests[id];
  if (!q) return null;
  if (!st || (q.repeat && st.s === 'done')) {
    // (1.27.2) not taken yet (pinned from the Journal): to whoever gives it, once it's open
    if (!world.questOpen || !world.questOpen(id)) return null;
    const who = world.questTaker ? world.questTaker(q.giver) : q.giver;
    return NPCS[who] ? [{ map: NPCS[who].map || 'town', npc: who }] : null;
  }
  if (st.s === 'done') return null;
  if (st.s === 'ready') {
    const who = world.questTaker ? world.questTaker(q.giver) : q.giver;
    return NPCS[who] ? [{ map: NPCS[who].map || 'town', npc: who }] : null;
  }
  const g = q.goal || {};
  if (g.starlit) { const M = world.map; return [{ map: M && M.starlit && world.starlit().met ? M.id : starlitFor(p.level, starlightOf(p)), any: true, qid: id }]; } // (2.57.0) the Starlit map that suits you
  if (g.stories) { const s = storiesStep(world, g.story); return s && s.rank < 2 ? questWants(world, s.id) : null; }
  if (g.reach) return [{ map: g.reach }];
  if (g.sign) return SIGNS[g.sign] ? [{ map: SIGNS[g.sign].map, sign: g.sign }] : null;
  if (g.signs) return g.signs.filter((s) => SIGNS[s] && !(p.signs || []).includes(s)).map((s) => ({ map: SIGNS[s].map, sign: s }));
  if (g.read) {
    // any glimmer: the nearest unread one here; (1.31.5) with none left here (Haven has three, the first quest wants
    // four), the nearest map up the road that has one, so the trail leads on instead of going dark
    const here = world.map && world.map.id, read = p.signs || [];
    const left = (m) => Object.keys(SIGNS).some((sid) => SIGNS[sid].map === m && !read.includes(sid));
    if (g.map) return [{ map: g.map, sign: '*' }];
    if (here && left(here)) return [{ map: here, sign: '*' }];
    const on = Object.keys(MAPS).filter((m) => m !== here && !MAPS[m].deep && !MAPS[m].lacuna && !MAPS[m].wishkeep && !CAELUM.maps[m] && left(m) && mapReady(world, m) && (MAPS[m].level || 0) <= p.level + 2)
      .sort((a, b) => (MAPS[a].level || 0) - (MAPS[b].level || 0))[0];
    return [{ map: on || here, sign: '*' }];
  }
  if (g.find) return g.find.filter((who) => NPCS[who] && NPCS[who].where && !(st.found || []).includes(who)).map((who) => ({ map: NPCS[who].where, npc: who }));
  if (g.meet === 'odile') return [{ map: 'hollow', npc: 'odile' }];
  if (g.choose === 'scarf') return [{ map: 'greenwood', npc: 'tomashusk' }];
  if (g.nmTrial) return [{ map: 'town', board: 'nightmares' }];
  if (g.spec) {
    // (1.31.2) your class's instructor, by the well; (1.98) with their trial in hand, where the trial leads
    const t = `job2_${world.cls}`;
    return world.questState && world.questState(t) === 'active' && id !== t ? questWants(world, t) : [{ map: 'town', npc: `m_${world.cls}` }];
  }
  if (g.job) {
    // (1.91) Someone by the Well: to the instructor; with their test in hand, where the test leads
    const t = `job1_${world.cls}`;
    return world.questState && world.questState(t) === 'active' && id !== t ? questWants(world, t) : [{ map: 'town', npc: `m_${world.cls}` }];
  }
  if (g.upgrade) { const m = (NPCS[q.giver] && NPCS[q.giver].map) || 'town'; return m === 'town' ? [{ map: m, board: 'anvil' }] : [{ map: m, npc: q.giver || 'bram' }]; } // (1.28) The Anvil: the smith's forge; (2.4) whichever smith gave it; (2.6.3) in Haven, the anvil itself (its own station since 2.5.2)
  if (g.fish) return [{ map: g.map || (NPCS[q.giver] && NPCS[q.giver].map) || 'greenwood', pool: true }]; // (2.4) the angler's: the nearest pool
  if (g.wave) return [{ map: 'town', ring: true }]; // (1.27.1) clear waves: the Echo Ring's stones in Haven
  if (g.ending) return [{ map: 'starwell' }];
  if (g.enemy === 'edric') return [{ map: 'keep', enemy: 'edric' }];
  if (g.boss) return enemyMaps(g.boss).slice(0, 1).map((m) => ({ map: m, enemy: g.boss }));
  if (g.enemy && ENEMIES[g.enemy]) return (g.map ? [g.map] : enemyMaps(g.enemy).slice(0, 2)).map((m) => ({ map: m, enemy: g.enemy, qid: id }));
  if (g.kill && g.map) return [{ map: g.map, any: true, qid: id }]; // (1.80) qid: its twist's leader or thief, first
  return null;
}

const near2 = (p, o) => (o.x - p.x) ** 2 + (o.z - p.z) ** 2;

/** (2.113.3) One enemy with a name of its own (Edric, in Edric's Colours): by the name it was given, or, in the server's world, by the name over its head. Go looked for a kind of enemy called "edric" and led nowhere. */
const isNamed = (e, who) => e.named === who || (typeof e.rare === 'string' && e.rare.toLowerCase().split(' ')[0] === who);
/** The thing a want points at on this map (or null: not here, or not standing now). */
function pointHere(world, w) {
  const p = world.player, M = world.map, obs = (M && M.obstacles) || [];
  if (w.npc) { const o = obs.find((o) => o.kind === 'npc' && o.id === w.npc); return o ? { x: o.x, z: o.z, r: 2.2, npc: w.npc } : null; } // (2.6.3) npc: the beacon stands over them
  if (w.board) { const o = obs.find((o) => o.kind === 'board' && o.id === w.board); return o ? { x: o.x, z: o.z, r: 2.2, board: o.id } : null; } // (2.78.0) board: a walk opens it on arrival
  if (w.ring) { const o = obs.find((o) => o.kind === 'ring'); return o ? { x: o.x, z: o.z, r: (o.pickR || 3) + 0.3 } : null; }
  if (w.pool) { const P = world.pools ? world.pools() : []; const q = P.slice().sort((a, b) => near2(p, a) - near2(p, b))[0]; return q ? (q.bush ? { x: q.bush.x, z: q.bush.z, r: 1.3 } : { x: q.x, z: q.z, r: q.r + 2.5 }) : null; } // (2.4) (2.68.0) into the brush on its bank
  if (w.sign) {
    const read = p.signs || [];
    const s = obs.filter((o) => o.kind === 'sign' && (w.sign === '*' ? !read.includes(o.id) : o.id === w.sign)).sort((a, b) => near2(p, a) - near2(p, b))[0];
    return s ? { x: s.x, z: s.z, r: 1.6, read: s.id } : null; // (2.61.0) read: which, so a guided walk can open it
  }
  if (w.enemy || w.any) {
    // (1.80) a quest's leader or thief, when it is here: the trail leads to it first
    const tw = w.qid && (world.enemies || []).find((e) => !e.dead && (e.qLead === w.qid || e.qThief === w.qid));
    if (tw) return { x: tw.x, z: tw.z, r: (tw.radius || 1) + 7, foe: true };
    const alive = (world.enemies || []).filter((e) => !e.dead && !e.ally && (w.any ? !e.def.summon : e.type === w.enemy || isNamed(e, w.enemy))).sort((a, b) => near2(p, a) - near2(p, b))[0];
    if (alive) return { x: alive.x, z: alive.z, r: (alive.radius || 1) + 7, foe: true }; // (close enough: the fight is yours to see)
    const sp = ((M && M.spawns) || []).filter((s) => w.any || s.type === w.enemy).sort((a, b) => near2(p, a) - near2(p, b))[0]; // its camp, while it's away
    return sp ? { x: sp.x, z: sp.z, r: 4 } : null;
  }
  return null;
}

/**
 * (1.26.1) Is this hero ready for this map: not short of a Caelum map's Animus or a Depth's Ember, and not locked
 * (a quest, a world tier, a Beyond level). The trail never leads into one that isn't (nor through one): a quest
 * there waits, and the trail follows the next one in Focus.
 */
export function mapReady(world, id, res = false /* (28 Dec) go anyway, short of Resonance: the way in warns, with the bar */) {
  const m = MAPS[id], p = world.player;
  if (!m) return false;
  if (world.map && world.map.id === id) return true; // here already
  const C = CAELUM.maps[id];
  if (C && !res && world.ember && world.ember(p) < caelumNeed(C.animus)) return false;
  if (m.deep) {
    const D = DEEP.depths[m.deep];
    if (world.depthOpen && !world.depthOpen(p, m.deep)) return false;
    if (D && !res && world.ember && world.ember(p) < D.ember) return false;
  }
  if (m.unlock && world.questState && world.questState(m.unlock) !== 'done') return false;
  if (m.fromTier && world.northOpen && !world.northOpen(p)) return false; // (1.89) once The Unmade has fallen
  if (m.beyond && (p.beyond || 0) < m.beyond) return false;
  return true;
}

// (1.26.2) The hero's Combat Power, as the HUD shows it: worked out at most once a second (it means recalculating stats)
let cpAt = -1e9, cpWorld = null, cpNow = 0;
export function heroCp(world) {
  const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
  if (world !== cpWorld || now - cpAt > 1000) {
    cpWorld = world;
    cpAt = now;
    try {
      cpNow = steadyRatings(world).cp;
    } catch {
      cpNow = 0;
    }
  }
  return cpNow;
}

/** (1.26.2) What a boss quest asks of the hero to be worth going for: { cp, level } (or null: not a boss quest). */
/** (1.56) This many times a boss's Combat Power: ready for it at any level. */
export const BOSS_CP_OVER = 2;
export function bossNeed(world, questId) {
  const q = QUESTS[questId];
  if (!q || !q.goal || !q.goal.boss || !(questId in BOSS_CP)) return null;
  const t = BOSS_CP[questId];
  const home = Object.keys(MAPS).find((id) => MAPS[id].boss === q.goal.boss); // (1.89) as strong as its own place (it was: the World Tier chosen)
  const tier = Math.min(NIGHTMARE_TIER - 1, Math.max(1, home ? mapTier(home) : 1));
  return { cp: Array.isArray(t) ? t[tier - 1] : t, level: Math.max(1, (q.level || 1) - 3) };
}

/**
 * (1.26.2) Is this hero strong enough for the boss the quest is after: the Combat Power to beat it in about a minute
 * and a half of hitting (test/boss-cp.mjs), and within a few levels of it. Not yet: the trail waits on it (it would be a
 * long fight, and likely a lost one) and follows the next quest; the tracker says what's missing.
 */
export function bossReady(world, questId) {
  const st = world.player.quests && world.player.quests[questId];
  if (!st || st.s === 'ready') return true; // beaten: only to hand in; (1.27.2) not taken yet: only to take it
  const need = bossNeed(world, questId);
  if (!need) return true;
  // (1.56) Ko Ko: "my quest tracker leads me to a different map assuming im too weak for the unmade, but i still was able
  // to kill her very easily". It was the level, not the power: a hero reborn with Eternal gear is level 66 and many
  // times strong enough, and the rule asked for level 97 whatever their power. Power decides: twice the Combat Power
  // the boss asks for is ready at any level (the level still counts for a hero only just strong enough).
  const cp = bossCp(world, questId);
  return cp >= need.cp && (world.player.level >= need.level || cp >= need.cp * BOSS_CP_OVER);
}
/**
 * (level 200) The hero's Combat Power as it counts against this quest's boss. In Lacuna before Vesper a hero is only
 * part of themselves (lacunaMight, f) and its people only f to the 5/8 of theirs, so against a boss there the hero
 * counts as their full power times f to the 3/8 (the asks are measured at full strength, test/boss-cp.mjs).
 */
export function bossCp(world, questId) {
  const cp = heroCp(world), q = QUESTS[questId], g = q && q.goal;
  const lair = g && g.boss && Object.keys(MAPS).find((m) => MAPS[m].boss === g.boss || MAPS[m].lairBoss === g.boss);
  if (!lair || !(MAPS[lair].lacuna || (MAPS[lair].lairOf && MAPS[MAPS[lair].lairOf].lacuna)) || !world.lacunaMight) return cp;
  const p = world.player, done = (id) => world.questState && world.questState(id) === 'done';
  let f = LACUNA_MIGHT_BASE;
  const v = world.questState && world.questState('l_vesper');
  if (p.lacunaSurge || v === 'ready' || v === 'done') f = 1;
  else for (const [id, x] of LACUNA_MIGHT) if (done(id)) { f = x; break; }
  const here = world.map && MAPS[world.map.id] && MAPS[world.map.id].lacuna ? world.lacunaMight() : 1; // what heroCp already took off
  return (cp / Math.max(0.01, here)) * Math.sqrt(Math.sqrt(Math.sqrt(f * f * f)));
}

/**
 * (1.31.5) Is a world tier all that keeps these places shut: { tier, open } (open: the hero has earned that tier,
 * and only has to choose it at Haven's Waygate), or null.
 */
export function tierWait() {
  return null; // (1.89) World Tiers are gone: nothing waits on one (a place past The Unmade waits on The Unmade: mapReady)
}

/** (1.26.1) Why the trail waits on this quest, for the tracker: "Needs 50% Animus" (or null: it doesn't). */
export function notReadyWhy(world, questId) {
  if (!world || !world.map) return null;
  const wants = questWants(world, questId);
  if (!wants || !wants.length) return null;
  const p = world.player;
  if (wants.some((w) => !w.map || mapReady(world, w.map))) {
    if (bossReady(world, questId)) return null;
    // (1.26.2) the map is open, the hero isn't strong enough yet
    const need = bossNeed(world, questId);
    if (p.level < need.level && bossCp(world, questId) >= need.cp) return `Recommended level ${need.level + 3} (you are ${p.level}), or Combat Power ${(need.cp * BOSS_CP_OVER).toLocaleString()} (you have ${heroCp(world).toLocaleString()})`;
    if (p.level < need.level) return `Recommended level ${need.level + 3} (you are ${p.level})`;
    // (2.124.1) said in the same numbers as the Power on the screen: before Vesper a hero in Lacuna is part of themselves, and this line said 1,303,774 beside a Power of 791,517
    const have = Math.round(heroCp(world)), k = have / Math.max(1, bossCp(world, questId)), ask = need.cp * k, r = 10 ** Math.max(0, Math.floor(Math.log10(Math.max(1, ask))) - 2);
    return `Recommended Combat Power ${Math.max(have + 1, Math.ceil(ask / r - 1e-6) * r).toLocaleString()} (you have ${have.toLocaleString()})`;
  }
  // (2.15.0) sealed by the story: say which quest opens it (it said "Needs 180 Ember" for a Depth still sealed)
  const shut = wants.map((w) => w.map).find((m) => m && world.mapReachable && !world.mapReachable(m));
  const opener = shut && world.mapOpener && world.mapOpener(shut);
  if (opener && QUESTS[opener] && world.questState(opener) !== 'done') return `${MAPS[shut].name} opens with "${QUESTS[opener].name}" (the story)`;
  const C = wants.map((w) => CAELUM.maps[w.map]).find(Boolean);
  if (C && world.ember && world.ember(p) < caelumNeed(C.animus)) return `Needs ${caelumNeed(C.animus)} Resonance (you have ${world.ember(p)})`;
  const D = wants.map((w) => MAPS[w.map] && MAPS[w.map].deep && DEEP.depths[MAPS[w.map].deep]).find(Boolean);
  if (D && world.ember && world.ember(p) < D.ember) return `Needs ${D.ember} Resonance (you have ${world.ember(p)})`;
  if (world.northOpen && !world.northOpen(p) && wants.some((w) => MAPS[w.map] && MAPS[w.map].fromTier)) return 'Opens once The Unmade has fallen'; // (1.89; it was: a World Tier)
  return 'Not open to you yet';
}

/**
 * (2.68.0) Why Go cannot take you to this quest now, or null when it can. Ko Ko, 26 December 2026: "players should not be able to press go (maybe grey the button out) to start auto pathing to the
 * place, as they may mistake that as being ready for the content and be disappointed when they get there only to have wasted their time". A quest to hand in can always be walked back.
 */
export function goBlock(world, id) {
  const p = world && world.player, q = QUESTS[id], st = p && p.quests && p.quests[id];
  if (!p || !q || (st && st.s === 'ready')) return null;
  if (st && st.s === 'active') { const g = q.goal || {}; return g.expedition || g.battle || g.spirit || g.weave || g.pattern || g.mend || g.stories ? null : notReadyWhy(world, id); }
  if (world.questOpen(id)) return null;
  if (q.after && world.questState(q.after) !== 'done') return `Opens after "${QUESTS[q.after] ? QUESTS[q.after].name : q.after}"`;
  if (p.level < questOpensAt(q)) return `Opens at level ${questOpensAt(q)} (you are ${p.level})`;
  return 'Not open to you yet';
}

/**
 * (28 Dec) What has to be done first. Ko Ko: "if the player tried to track a quest they have not unlocked, they should be informed that they are not ready and are instead rerouted to
 * another quest to unlock the original one" (it had taken him in circles). The nearest quest on the way to this one that can be done now, following "after" and whatever opens the map its
 * work is on: { id, why } (why: what this one waits for). Null when nothing but a level or strength is missing (no quest unlocks that: the row under it says where to grow), or nothing is.
 */
export function unlockFirst(world, id) {
  const why = goBlock(world, id);
  if (!why) return null;
  const seen = new Set();
  let cur = id;
  while (cur && QUESTS[cur] && !seen.has(cur)) {
    seen.add(cur);
    const q = QUESTS[cur], s = world.questState(cur);
    if (cur !== id && s !== 'done' && !goBlock(world, cur)) return { id: cur, why };
    if (s === 'done') return null;
    if (s !== 'active' && q.after && QUESTS[q.after] && world.questState(q.after) !== 'done') { cur = q.after; continue; }
    if (s !== 'active' && world.player.level < questOpensAt(q)) return null;
    const maps = s === 'active' ? (questWants(world, cur) || []).map((w) => w.map) : world.questGoalMaps(q), shut = maps.find((m) => m && !world.mapReachable(m));
    cur = shut ? world.mapOpener(shut) : null;
  }
  return null;
}

/** Can the Waygate take you to this map now (one you've been to; not the special ones it opens by its own rules). */
export function gateTo(world, id) {
  const m = MAPS[id], p = world.player;
  const dom = m && m.deep && DEEP.depths[m.deep] && DEEP.depths[m.deep].map === id; // (level 200) a Depth's own map: the Waygate's Descend
  if (dom) return !!(world.depthOpen && world.depthOpen(p, m.deep));
  if (m && m.farOpen) return p.level >= m.farOpen || !!(world.mapKnown && world.mapKnown(id)); // (2.107.4: or when a quest in hand sends them there. A letter is handed out two levels early, the Waygate takes them, and Go said it led nowhere) // (level 200) a Far Lands town, by the Waygate at its level
  // (level 200) Lacuna by the Waygate's Lacuna tab (the crack): the Tear Glade, or a map of it already walked, once the
  // four Granted have fallen and the hero has Lacuna's level and Combat Power (world.js travel)
  if (m && m.lacuna && !m.lairOf) return !!(world.lacunaOpen && world.lacunaOpen(p) && !gateLack(world, 'lacuna', p) && (id === 'glade' || (p.visited || []).includes(id))); // (2.17.0) lacunaOpen
  if (m && CAELUM.maps[id]) return !!(world.caelumOpen && world.caelumOpen(id, p)); // (1.26.1) Caelum: by its own rule (the first map once The Sky Road is taken)
  if (CONFIG.WAY_TOWNS && !isTown(id)) return false; // (1.92) the Waygate reaches towns only: the rest is walked
  return !!m && (id === 'town' || ((p.visited || []).includes(id) && !m.deep && !m.lacuna && !m.wishkeep && !m.lairOf)); // (1.38) not into a boss's room: that is through its door
}
const hasGate = (id) => !!MAPS[id] && (MAPS[id].theme === 'town' || !!MAPS[id].wishkeep);

/** (1.32) Does this map have waystones that offer Haven? (The road, the Wilds, Asterfell: not the Deep, Lacuna, Caelum, the keep.) */
function stonesHome(world, id) {
  const m = MAPS[id];
  if (!m || m.safe || m.deep || m.lacuna || m.wishkeep || m.bossOnly || CAELUM.maps[id]) return false;
  return world.map && world.map.id === id ? !!(world.map.waystones && world.map.waystones.length) : true;
}

/** The first step from this map toward one of `goals` (map ids): { portal }, { gate } or (1.32) { stone }, by the fewest hops. */
function firstStep(world, goals, res = false) {
  const here = world.map && world.map.id;
  if (!here || !MAPS[here]) return null;
  const want = new Set(goals);
  // Dijkstra over the maps: a portal is 1, the Waygate (from a town, to a map you know) 1.5
  const dist = new Map([[here, 0]]), first = new Map([[here, null]]), todo = [[0, here]];
  while (todo.length) {
    todo.sort((a, b) => a[0] - b[0]);
    const [d, id] = todo.shift();
    if (d > dist.get(id)) continue;
    if (want.has(id) && id !== here) return first.get(id);
    const edges = (MAPS[id].portals || []).map((g) => [g.to, 1, { portal: g.to }]);
    // (1.32) home by a waystone: every map out in the world has two, and each offers Haven. Three maps on foot to hand
    // a quest in is not the best way home (one map back is still a walk: a little of the road is good for you).
    // (1.92) and each town of the road the hero has walked into: a waystone's list is the Waygate's
    if (stonesHome(world, id)) for (const tn of TOWN_IDS) if (tn !== id && gateTo(world, tn)) edges.push([tn, 1.5, { stone: tn }]);
    if (hasGate(id)) for (const to of new Set([...(world.player.visited || []), ...Object.keys(CAELUM.maps), ...Object.values(DEEP.depths).map((D) => D.map), 'glade', ...FAR_TOWNS])) if (to !== id && gateTo(world, to)) edges.push([to, 1.5, { gate: to }]); // (to anywhere you've been, then on foot)
    for (const [to, c, step] of edges) {
      if (!MAPS[to] || !mapReady(world, to, res)) continue; // (1.26.1) never into a map you aren't ready for
      const nd = d + c;
      if (dist.has(to) && dist.get(to) <= nd) continue;
      dist.set(to, nd);
      first.set(to, id === here ? step : first.get(id));
      todo.push([nd, to]);
    }
  }
  return null;
}

/**
 * Where to walk for this quest, on the map you're on: { x, z, r (close enough), label } or null (nothing to walk to:
 * done, not a place, or no way from here).
 */
export function guideTarget(world, questId) {
  if (world && world.map && world.player && !bossReady(world, questId)) return null; // (1.26.2) not strong enough for its boss yet
  const wants = world && world.map ? questWants(world, questId) : null;
  const t = guideTo(world, wants);
  if (t || !wants || !wants.length || world.mode !== 'explore' || world.trial) return t;
  return null; // (1.89) it led to Haven's Waygate when only a World Tier was in the way: there are none now
}

/** The same, for a list of wants (questWants' shape): e.g. [{ map, npc }] for whoever gives the next quest. */
export function guideTo(world, wants, res = false) {
  if (!world || !world.map || world.mode !== 'explore' || world.trial) return null;
  if (!wants || !wants.length) return null;
  wants = wants.filter((w) => !w.map || mapReady(world, w.map, res)); // (1.26.1) not to what you aren't ready for
  if (!wants.length) return null;
  const here = world.map.id;
  const p = world.player;
  // here: the nearest of what it wants on this map
  let best = null;
  for (const w of wants) {
    if (w.map !== here) continue;
    const pt = pointHere(world, w);
    if (pt && (!best || near2(p, pt) < near2(p, best))) best = pt;
  }
  if (best) return best;
  if (wants.some((w) => w.map === here)) return null; // on its map, but nothing standing to point at (it'll be back)
  const step = firstStep(world, [...new Set(wants.map((w) => w.map).filter(Boolean))], res);
  if (!step) return null;
  if (step.gate) { const g = world.map.waygate; return g ? { x: g.x, z: g.z, r: g.r, gate: step.gate } : null; }
  if (step.stone) {
    // the nearer of this map's waystones: stand on it, and Haven is on its list
    const st = (world.map.waystones || []).slice().sort((a, b) => near2(p, a) - near2(p, b))[0];
    return st ? { x: st.x, z: st.z, r: st.r || 1.5, stone: step.stone === true ? 'town' : step.stone } : null;
  }
  const port = (world.map.portals || []).find((g) => g.to === step.portal);
  return port ? { x: port.x, z: port.z, r: port.r || 2, portal: step.portal } : null;
}

/** The walk to a target: points from the hero to it, round anything solid (a straight line if the grid can't say). */
export function guidePath(world, t) {
  const p = world.player;
  const path = world.navPath ? world.navPath(p.x, p.z, t.x, t.z, 30000) : null;
  return [{ x: p.x, z: p.z }, ...(path && path.length ? path : [{ x: t.x, z: t.z }])];
}

/**
 * (1.29) The next main quest, when none is in hand: { id, at } — `at` 0 if it's open to take now, else the level it
 * opens at (only when a level is all that stands in the way). Null if a main quest is in hand, or the next one waits
 * on something else (a quest, Act III, a Beyond level).
 */
/**
 * (2.6.2) Ko Ko: "the guide does not properly prioritize job advancement quests which is the most important". A job
 * advancement's quest (the First, Second and Third Jobs' trials, the subclass and the First Job's call by the well) in
 * hand, or open to take now: it comes before the story and everything else.
 */
export const isJobQuest = (q) => !!q && !q.repeat && !q.retired && !!(q.first || q.second || q.third || (q.goal && (q.goal.job || q.goal.spec)));
export function jobQuest(world) {
  const p = world.player, qs = p.quests || {};
  if (!world.questOpen) return null;
  for (const id of QUEST_IDS) { const q = QUESTS[id]; if (isJobQuest(q) && qs[id] && qs[id].s !== 'done') return { id, have: true, ready: qs[id].s === 'ready' }; }
  for (const id of QUEST_IDS) { const q = QUESTS[id]; if (isJobQuest(q) && !qs[id] && world.questOpen(id)) return { id, have: false }; }
  return null;
}

export function nextMain(world) {
  const p = world.player, qs = p.quests || {};
  if (!world.questOpen || !world.questState) return null;
  const jq = jobQuest(world); // (2.6.2) a job advancement first
  if (jq) return { id: jq.id, at: 0, job: true, have: jq.have };
  for (const id of QUEST_IDS) {
    const q = QUESTS[id];
    if (q.cat === 'main' && !q.repeat && qs[id] && qs[id].s !== 'done') return null; // one in hand: that's the thing to do
  }
  let wait = null;
  for (const id of QUEST_IDS) {
    const q = QUESTS[id];
    if (q.cat !== 'main' || q.repeat || q.job || q.beyond || q.perTier || qs[id]) continue;
    if (world.questOpen(id)) return { id, at: 0 };
    if (q.after && world.questState(q.after) !== 'done') continue;
    if (q.act3 && !(world.actThreeReady && world.actThreeReady(p))) continue;
    const at = questOpensAt(q);
    if (p.level < at && (!wait || at < wait.at)) wait = { id, at };
  }
  return wait;
}

const IDLE_CATS = new Set(['path', 'origin', 'side', 'story', 'feature', 'special']); // (2.122.0) origin: a class's own first story was never pointed at. Played without the Burning, a Warrior of 4 was told "Grow stronger" until level 8 while the registrar had waited for them since level 1

/**
 * (1.29) Something to do while the main story waits on a level: the side quest nearest the hero's level (one in hand
 * first, else one to take), never above it by more than 2, that the trail can lead to and the hero is ready for.
 * `skip`: tracker keys not to pick ("q:<id>": unpinned by the player, or hidden). Returns a quest id, or null.
 */
export function idlePick(world, skip = []) {
  const p = world.player, qs = p.quests || {};
  let best = null, bestScore = -Infinity;
  for (const id of QUEST_IDS) {
    const q = QUESTS[id];
    if (!q || !IDLE_CATS.has(q.cat) || q.beyond || skip.includes('q:' + id)) continue;
    const st = qs[id];
    const have = !!st && st.s === 'active';
    if (!have && !world.questOpen(id)) continue;
    if (!have && world.questOutgrown && world.questOutgrown(id)) continue; // (2.15.0) not an outgrown errand
    if ((q.level || 1) > p.level + 2) continue;
    const wants = questWants(world, id);
    if (!wants || !wants.length || notReadyWhy(world, id)) continue;
    const score = -Math.abs(p.level - (q.level || 1)) + (have ? 10.5 : 0) + (q.cat === 'path' ? 10.2 : q.cat === 'origin' ? 3 : 0); // one already started counts for ten levels; (2.73.0) and a Path Quest nearly as much: it pays the most EXP
    if (score > bestScore) { best = id; bestScore = score; }
  }
  return best;
}

/** (1.92) How many levels into a side map's range the trail starts sending a hero there to grow. */
export const TRAIN_SIDE = 3;
const trainFrom = (id) => (MAPS[id].level || 1) + (MAPS[id].side ? TRAIN_SIDE : 0);
/** (1.29) No side quest left: the road map that suits the hero's level best, to grow stronger on (or null). */
/** (level 200) A map of the climb this hero can get to: a Depth they have opened, Caelum's by its rule, Lacuna's once walked. */
function climbOpen(world, id) {
  const m = MAPS[id], p = world.player;
  if (m.deep) return !!(world.depthOpen && world.depthOpen(p, m.deep));
  if (CAELUM.maps[id]) return !!(world.caelumOpen && world.caelumOpen(id, p));
  if (m.far) return true; // (level 200) the Far Lands: walked from their town, which the Waygate opens at its level
  return (p.visited || []).includes(id);
}
export function trainMap(world) {
  return trainMaps(world, 1)[0] || null;
}
/** (2.5.1) The `n` maps that suit the hero's level best, best first (the Guide page's hunting grounds). */
export function trainMaps(world, n = 3) {
  const p = world.player;
  const ok = [];
  for (const [id, m] of Object.entries(MAPS)) {
    const climb = LEVELS_200[id] != null && !m.bossOnly && !m.safe; // (level 200) the Deep, Caelum and Lacuna are where 100 to 200 is trained
    if (m.hall || m.bossOnly) continue; // (level 200) a boss's room is no place to train (the Boss Hall's rooms are level 100 to 190)
    if (climb ? !climbOpen(world, id) : m.safe || m.deep || m.lacuna || m.wishkeep || m.unlock || m.fromTier || m.beyond || CAELUM.maps[id]) continue;
    if (m.danger) continue; // (1.88) a danger map is the hero's own idea
    if (m.starlit && starlightOf(p) < m.starlit) continue; // (2.57.0) a Starlit map once you wear what it asks
    // (1.92) never a map above the hero (it was: up to two levels above). The story bot's new heroes were led to train in
    // the Fen at level 8 and died there, three classes of four; and again on the Ridge at 19 and in the Keep at 28.
    // And a region's side map takes over three levels into its range (it was: never a side map): its enemies start
    // higher than the road's, so the second half of a region is spent somewhere new instead of on the same camps
    // growing greyer (the last five levels of every ten took two to three times as long as the first five)
    const from = (m.level || 1) + (m.side ? TRAIN_SIDE : 0);
    if (from > p.level || !mapReady(world, id)) continue;
    ok.push(id);
  }
  return ok.sort((a, b) => trainFrom(b) - trainFrom(a)).slice(0, n);
}

/**
 * (1.37) With no quest to walk to, what can be done next anyway, so there is always a guiding line (Ko Ko, 9 December
 * 2026: "at all times, players should have a guiding line to tell them what they can do next"): the nearest enemy to
 * fight on this map (not a boss: those are a quest's to send you to); where nothing is left to fight, the way on (a
 * portal to a map you are ready for, else the waygate, else a waystone).
 * @returns {{ x, z, r, fight?: true, onward?: string } | null}
 */
export function guideFallback(world) {
  if (!world || !world.map || world.mode !== 'explore' || world.trial || !world.player) return null;
  const p = world.player, M = world.map;
  if (!M.safe) {
    let best = null, bd = 1e18;
    for (const e of world.enemies || []) {
      if (e.dead || e.state === 'spawn' || !e.def || e.def.boss || e.def.dummy || e.tide || e.nmOwner != null) continue;
      const d = near2(p, e);
      if (d < bd) { bd = d; best = e; }
    }
    if (best) return { x: best.x, z: best.z, r: 7, fight: true };
  }
  // (2.14.7) in a town, the way on is the way to where this hero should be training: a level 170 hero in Haven was sent
  // "On to Greenwood Trail" (the only portal), level 1, by the line and by Walk there
  if (M.safe) {
    const tm = trainMap(world);
    const t = tm && tm !== M.id ? guideTo(world, [{ map: tm }]) : null;
    if (t) return { ...t, onward: MAPS[tm].name };
  }
  const ports = (M.portals || []).filter((g) => g.to && mapReady(world, g.to)).sort((a, b) => (MAPS[b.to].level || 0) - (MAPS[a.to].level || 0) || near2(p, a) - near2(p, b));
  const up = ports.find((g) => (MAPS[g.to].level || 0) <= (p.level || 1) + 2 && !MAPS[g.to].safe) || ports[0];
  if (up) return { x: up.x, z: up.z, r: up.r || 2, portal: up.to, onward: MAPS[up.to].name };
  if (M.waygate) return { x: M.waygate.x, z: M.waygate.z, r: M.waygate.r, onward: 'the Waygate' };
  const st = (M.waystones || []).slice().sort((a, b) => near2(p, a) - near2(p, b))[0];
  return st ? { x: st.x, z: st.z, r: st.r || 1.5, onward: 'a waystone' } : null;
}
