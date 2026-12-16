// (1.74.25) Goals: every long chase in one place, and one clear next goal (P5).
//
// Ko Ko, 11 December 2026: "I noticed there is still a lack of worthy goals for players to chase in the game. At least
// after hitting lv 100 ... hard for players to track and chase completion". The chases were all there, each in its own
// window (the Journal's Collection, the fishing journal, the subclass's collection, the Breach board, Job Advancement);
// nothing said how far along each one was, or which to go after next. This reads them (never changes them):
//
//   goalsFor(world)       every goal: { id, group, name, have, need, done, next, open }
//   nextGoal(world, pin)  the one to show on the tracker: the pinned goal if it is open and not done, else the first
//                         open, unfinished goal in LADDER order (from level 100; the story leads before that)
//
// `next` is one plain sentence: what to do for the next step. Only what code can count goes here (P11); a goal whose
// system is closed to this hero (no subclass yet, Nightmare not open) is `open: false` and is listed, greyed, with
// what opens it.
import { BOOK_LEVELS } from '../sim/skillbook.js';
import { JOBS, JOB_LEVEL } from '../sim/jobs.js';
import { MAX_TIER, NIGHTMARE_TIER, reachOf } from '../sim/endgame.js';
import { STICKERS, hasSticker } from '../sim/emotes.js';
import { TITLES, stickerShown } from '../sim/titles.js';
import { CONFIG } from '../config.js';
import { COMPANIONS } from '../sim/companions.js';
import { GLOWS } from '../sim/cosmetics.js';
import { FISHES } from '../sim/fishing.js';
import { TROVES } from '../sim/troves.js';
import { WYRMS } from '../sim/wyrms.js';
import { HUNT, huntWeek, huntsFor } from '../sim/breach.js';
import { ENEMIES } from '../sim/defs.js';
import { ENLIGHTEN, enlightOf, nextEnlighten } from '../sim/enlight.js'; // (1.75)
import { AWAKEN, FEAT, awakenCount } from '../sim/awaken.js'; // (1.76)
import { CODEX_ENTRIES, codexFound } from '../sim/codex.js'; // (1.77)
import { TECH_TIERS, techPoints } from '../sim/technique.js'; // (1.78)
import { FIELD_BOSSES, ELDER_IDS, ELDER_TITLE, fieldLevel } from '../sim/fieldboss.js'; // (1.97) the elders
import { MAPS } from '../sim/maps.js';
import { MILESTONES, nextMilestone, milestonesHad, milestoneSays } from '../sim/milestones.js'; // (1.93)
import { REGION_PRIZE, regionLog } from '../sim/regionlog.js'; // (1.93)
import { REGIONS, REGION_IDS, regionBand } from '../sim/regions.js';

export const GOAL_GROUPS = [
  { id: 'grow', name: 'Grow', note: 'Your hero: levels, skills and how far you have come' },
  { id: 'explore', name: 'Explore', note: 'A log for each region of Votum: what there is to do there, and a title for doing all of it' }, // (1.93)
  { id: 'hunt', name: 'Hunt', note: 'The hardest fights, and how far into them you have gone' },
  { id: 'collect', name: 'Collect', note: 'Everything there is to find and keep' },
];
/** The order the tracker offers them in, from level 100, when you have pinned none. */
export const LADDER = ['job', 'tier', 'nightmare', 'hunts', 'nmBosses', 'breach', 'trove', 'titles', 'stickers', 'glows', 'companions', 'fish', 'enlight', 'awaken', 'codex', 'techniques'];
/** (2.5.0) The goals only Nightmare gave: left out while it is off (CONFIG.NIGHTMARE_ON). */
const NM_GOALS = new Set(['nightmare', 'hunts', 'nmBosses', 'techniques']);
// (2.5.2) Enlightenment is gone too: X and C come with their job
export const GOAL_FROM = 100; // below this the main story is the next goal

const bossName = (t) => (ENEMIES[t] ? ENEMIES[t].name : t);
const WARLORD_EVERY = 10;

/** Every goal, for this hero now. */
export function goalsFor(world) {
  const p = world && world.player;
  if (!p) return [];
  const out = [];
  const add = (g) => { if ((!CONFIG.NIGHTMARE_ON && NM_GOALS.has(g.id)) || (!CONFIG.ENLIGHTEN_ON && g.id === 'enlight')) return; out.push({ open: true, ...g, done: g.done ?? g.have >= g.need }); }; // (2.5.0) Nightmare's are gone
  const lv = p.level || 1;

  // ---- Grow
  { // (1.93) level milestones: a gift at every tenth level, said beforehand
    const M = nextMilestone(p);
    add({ id: 'milestone', group: 'grow', name: 'Level milestones', have: milestonesHad(p), need: MILESTONES.length,
      next: M ? `Level ${M.level}${M.job ? `, the ${M.job}` : ''}: ${milestoneSays(M)} (you are ${lv}).` : 'Every one.' });
  }
  // ---- Explore (1.93): a region's log, open once the hero is near its levels or has set foot in it
  for (const rid of REGION_IDS) {
    const L = regionLog(p, rid), Z = REGION_PRIZE[rid], band = regionBand(rid);
    if (!L.length || !Z) continue;
    const here = Object.keys(REGIONS[rid].maps).some((id) => id !== 'town' && (p.visited || []).includes(id));
    if (REGIONS[rid].far && !here && lv < band[0] - 10) continue; // (level 200) the Far Lands' logs: shown from ten levels short of them
    const open = rid === 'greenwood' || here || (band && lv >= band[0] - 2);
    const paid = (p.regionsDone || []).includes(rid), miss = L.find((x) => !x.done);
    add({ id: 'log_' + rid, group: 'explore', name: REGIONS[rid].name, have: L.filter((x) => x.done).length, need: L.length, done: paid || !miss, open,
      next: !open ? `Levels ${band[0]} to ${band[1]}.` : miss ? `${miss.name} (${miss.have} of ${miss.need}). ${miss.next} Finishing the log: the title ${Z.name}, ${Z.sand} Recasting Sand and ${Z.gold.toLocaleString('en-US')} gold.` : `Done: the title ${Z.name} is yours (the emote wheel).` });
  }
  { // (1.97) the elders: one on each danger map, twenty to thirty levels above the region it is in
    const left = ELDER_IDS.filter((id) => !(p.fieldKills && p.fieldKills[id] > 0)), nx = left[0] && FIELD_BOSSES[left[0]];
    add({ id: 'elders', group: 'explore', name: 'The elders', have: ELDER_IDS.length - left.length, need: ELDER_IDS.length, open: lv >= 30 || left.length < ELDER_IDS.length,
      next: lv < 30 && left.length === ELDER_IDS.length ? 'On the danger maps. The first is level 38.' : nx ? `${nx.name}, at the far end of ${MAPS[nx.map].name} (level ${fieldLevel(left[0])}). All ${ELDER_IDS.length}: the title ${ELDER_TITLE.name}.` : `Done: the title ${ELDER_TITLE.name} is yours (the emote wheel).` });
  }
  const pages = Object.values(BOOK_LEVELS).filter((l) => lv >= l).length, nextPage = Object.values(BOOK_LEVELS).find((l) => lv < l);
  add({ id: 'book', group: 'grow', name: 'Skill book', have: pages, need: 3, next: nextPage ? `All three pages open with your subclass, at level ${nextPage}: the Second Job (you are ${lv}).` : 'All three pages are open.' });
  { // (1.75) Enlightenment: X and C
    const n = enlightOf(p), nx = nextEnlighten(p);
    add({ id: 'enlight', group: 'grow', name: 'Enlightenment (X and C)', have: n, need: ENLIGHTEN.length,
      next: !nx ? 'Done: X and C are yours.' : `${nx.E.name}: ${nx.level ? `level ${nx.E.level} reached` : `reach level ${nx.E.level} (you are ${lv})`}, ${nx.boss ? `${nx.E.bossName} beaten` : `beat ${nx.E.bossName}`}${nx.trial ? '' : ", and pass Hush's trial in Lanternrest (the Third Job)"}.` }); // (1.98) the trial
  }
  if (!(p.spec && AWAKEN[p.spec])) add({ id: 'awaken', group: 'grow', name: 'Skill Awakenings', have: 0, need: 4, open: false, next: 'Choose a subclass first.' });
  else { // (1.76) the subclass's Skill Awakenings
    const slots = ['q', 'w', 'e', 'r'], doneN = slots.filter((k) => awakenCount(p, p.spec, k) >= FEAT[k].n).length;
    const near = slots.filter((k) => awakenCount(p, p.spec, k) < FEAT[k].n).sort((a, b) => awakenCount(p, p.spec, b) / FEAT[b].n - awakenCount(p, p.spec, a) / FEAT[a].n)[0];
    const kname = (k) => (world.kit && world.kit[k] ? world.kit[k].name : k.toUpperCase());
    add({ id: 'awaken', group: 'grow', name: 'Skill Awakenings', have: doneN, need: slots.length,
      next: !near ? 'Done: all four awakened.' : `${AWAKEN[p.spec][near].name}: ${FEAT[near].say(FEAT[near].n, kname(near))} (${awakenCount(p, p.spec, near).toLocaleString()} of ${FEAT[near].n.toLocaleString()}).` });
  }
  if (!(p.spec && CODEX_ENTRIES[p.spec])) add({ id: 'codex', group: 'collect', name: 'Chain Codex', have: 0, need: 4, open: false, next: 'Choose a subclass first.' });
  else { // (1.77) the Chain Codex
    const L = CODEX_ENTRIES[p.spec], n = codexFound(p, p.spec), miss = L.find((E) => !(p.codex && p.codex[p.spec] && p.codex[p.spec][E.id]));
    add({ id: 'codex', group: 'collect', name: 'Chain Codex', have: n, need: L.length, next: miss ? `A hint: "${miss.hint}" (the Journal's Codex page has them all).` : 'Done: every entry for this subclass found.' });
  }
  { // (1.78) Techniques: a point for every Nightmare rank cleared; one technique in each tier
    const pts = techPoints(p), taken = TECH_TIERS.filter((T, i) => p.tech && p.tech[i]).length;
    const free = TECH_TIERS.findIndex((T, i) => pts >= i + 1 && !(p.tech && p.tech[i]));
    const best = (p.nmRanks || []).length ? Math.max(...p.nmRanks) : 0;
    add({ id: 'techniques', group: 'grow', name: 'Techniques', have: taken, need: TECH_TIERS.length, open: (p.tierMax || 1) >= NIGHTMARE_TIER,
      next: free >= 0 ? `Tier ${free + 1} is open: take a Technique in the Talents window (L).` : `Beat a Nightmare boss at a rank you haven't cleared for a point${best ? ` (your highest: rank ${best})` : ''}.` });
  }
  const J = p.spec && JOBS[p.spec];
  if (!J) add({ id: 'job', group: 'grow', name: 'Job Advancement', have: 0, need: 1, open: false, next: 'Choose a subclass first.' });
  else {
    const advanced = !!(p.job && p.job[p.spec]);
    add({
      id: 'job', group: 'grow', name: `Job Advancement: ${J.name}`, have: advanced ? JOB_LEVEL : Math.min(lv, JOB_LEVEL), need: JOB_LEVEL, done: advanced, open: true, // (2.5.0) nothing to unlock: the levels to 200 are the way
      next: advanced ? 'Done.' : `With the 5th Job, at level ${JOB_LEVEL} (you are ${lv}).`, // (2.5.0) no trial
    });
  }
  // (1.89) World Tiers are gone: what was "reach World Tier V" is the way past The Unmade, boss by boss
  const tm = reachOf(p);
  const STEPS = ['', `Beat ${bossName('boss3')}, at the top of the road.`, `Beat ${bossName('herald')}, in Asterfell.`, `Beat ${bossName('asker')}, in the Starwell.`, `Beat ${bossName('cinder')} in the Deep, or one of Caelum's Granted.`];
  add({ id: 'tier', group: 'grow', name: 'The way past The Unmade', have: tm, need: MAX_TIER, next: tm >= MAX_TIER ? 'Done.' : STEPS[tm] });
  const nmOpen = (p.tierMax || 1) >= NIGHTMARE_TIER;
  const unmade = !!(p.bossKills && p.bossKills.boss3 > 0) || !!p.unmadeOnV || (p.tierMax || 1) >= 2;
  add({ id: 'nightmare', group: 'grow', name: 'Nightmare', have: nmOpen ? 1 : 0, need: 1, open: unmade, next: nmOpen ? 'Open.' : unmade ? `Beat ${bossName('stillness')} to open it.` : `Beat ${bossName('boss3')}, and ${bossName('stillness')}.` });

  // ---- Hunt
  const wk = huntWeek(Date.now()), hunted = p.hunts && p.hunts.week === wk ? p.hunts.done : [];
  const left = huntsFor(wk).filter((t) => !hunted.includes(t));
  add({ id: 'hunts', group: 'hunt', name: "This week's Nightmare hunts", have: Math.min(HUNT.n, hunted.length), need: HUNT.n, open: nmOpen, next: !nmOpen ? 'Nightmare opens them.' : left.length ? `Beat ${left.map(bossName).join(', ')} on Nightmare (${HUNT.pay} Tearglass each). New ones on Monday.` : 'All done this week. New ones on Monday.' });
  const nmB = STICKERS.filter((S) => S.boss), beaten = (S) => (p.nightmareKills && p.nightmareKills[S.boss] > 0) || hasSticker(p, S.id);
  const nmNext = nmB.find((S) => !beaten(S));
  add({ id: 'nmBosses', group: 'hunt', name: 'Bosses beaten on Nightmare', have: nmB.filter(beaten).length, need: nmB.length, open: nmOpen, next: !nmOpen ? 'Nightmare opens them.' : nmNext ? `Next: ${bossName(nmNext.boss)} (each leaves a sticker).` : 'Every one.' });
  const best = (p.breach && p.breach.best) || 0, lord = (Math.floor(best / WARLORD_EVERY) + 1) * WARLORD_EVERY;
  add({ id: 'breach', group: 'hunt', name: 'Breach: the next Warlord', have: best % WARLORD_EVERY, need: WARLORD_EVERY, done: false, open: tm >= 2, next: tm < 2 ? 'Breaches open once The Unmade has fallen.' : `Best sealed: level ${best}. A Warlord waits at level ${lord}.` });

  // ---- Collect
  const T = p.spec && TROVES[p.spec];
  if (T) {
    const st = world.troveState ? world.troveState(p)[p.spec] : null, got = (st && st.got) || {};
    const miss = T.items.find((I) => !got[I.id]);
    add({ id: 'trove', group: 'collect', name: T.name, have: T.items.filter((I) => got[I.id]).length, need: T.items.length, next: miss ? `Next: ${miss.name}. Its trail is in the tracker (U for the collection).` : 'Complete.' });
  }
  if (p.spec === 'sharpshooter' && world.wyrmState) {
    // the Sharpshooter's collection is the Roost's wyrms
    const caught = new Set((world.wyrmState(p).caught || []).map((c) => (typeof c === 'string' ? c : c && c.id)));
    const miss = WYRMS.find((W) => !caught.has(W.id) && W.maps) || WYRMS.find((W) => !caught.has(W.id));
    add({ id: 'trove', group: 'collect', name: 'The Roost', have: WYRMS.filter((W) => caught.has(W.id)).length, need: WYRMS.length, next: miss ? `Next: ${miss.name}. Its trail is in the tracker.` : 'Every wyrm.' });
  }
  const own = (list, ok) => { const n = list.filter(ok).length; return { have: n, need: list.length, miss: list.find((x) => !ok(x)) }; };
  const ti = own(TITLES, (t) => t.ok(p));
  add({ id: 'titles', group: 'collect', name: 'Titles', have: ti.have, need: ti.need, next: ti.miss ? `Next: ${ti.miss.name}. ${ti.miss.how}` : 'Every one.' });
  const stk = own(STICKERS.filter((S) => !S.free && !S.festival && stickerShown(S, hasSticker(p, S.id))), (S) => hasSticker(p, S.id));
  add({ id: 'stickers', group: 'collect', name: 'Stickers', have: stk.have, need: stk.need, next: stk.miss ? `Next: ${stk.miss.name}. ${stk.miss.boss ? `Beat ${bossName(stk.miss.boss)} on Nightmare.` : stk.miss.breach ? `Seal a level ${stk.miss.breach} Breach.` : ''}`.trim() : 'Every one.' });
  const gl = own(Object.entries(GLOWS), ([id]) => (p.glows || []).includes(id));
  add({ id: 'glows', group: 'collect', name: 'Weapon glows', have: gl.have, need: gl.need, next: gl.miss ? `Next: ${gl.miss[1].name}. ${gl.miss[1].how || ''}`.trim() : 'Every one.' });
  const co = own(COMPANIONS, (C) => !!p.wishkin && C.ok(p));
  add({ id: 'companions', group: 'collect', name: 'Wishkin shapes', have: co.have, need: co.need, open: !!p.wishkin, next: !p.wishkin ? "Meet the Wishkin first (Pip's Special Quest)." : co.miss ? `Next: ${co.miss.name}. ${co.miss.how}` : 'Every one.' });
  const fishN = Object.keys((p.fish && p.fish.caught) || {}).length;
  add({ id: 'fish', group: 'collect', name: 'Fishing journal', have: fishN, need: FISHES.length, next: fishN < FISHES.length ? 'Each kind lives in its own water: the fishing journal says where.' : 'Every kind.' });
  return out;
}

/** The goal to show on the tracker: the pinned one (open, not done), else the ladder's first; null below GOAL_FROM unpinned. */
export function nextGoal(world, pinned = null) {
  const all = goalsFor(world), p = world && world.player;
  const live = (g) => g && g.open && !g.done;
  const pin = pinned && all.find((g) => g.id === pinned);
  if (live(pin)) return pin;
  if (!p || (p.level || 1) < GOAL_FROM) return null;
  for (const id of LADDER) { const g = all.find((x) => x.id === id); if (live(g)) return g; }
  return null;
}
