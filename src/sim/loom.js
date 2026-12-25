// (1.10) Chapter 2, Act II: the Loom (docs/design/chapter-2-act-ii.md).
//  - Lengthening the Step: Dimension Step levels, paid in Skeins. Each level adds seconds of your own measured boss
//    damage to every Step (12 at level 0, 21 at 50, 30 at 100, never more: 1.71.1), and some levels change how it works.
//  - Threads: technique remembered, woven onto a skill (Q W E R), Common to Eternal. Unravel the ones you won't use
//    into Skeins.
// Pure rules and numbers: no world state here (world.js applies them). Deterministic: no Math.pow/log at run time
// (the sim must give the same answer in every browser), so the tables are worked out once, below, with plain loops.

/** Rarity names and colours are the gear's (items.js RARITIES); 7 is Eternal. */
export const THREAD_RARITY_MAX = 7;

export const STEP = {
  // (2.54.0) `base`, `per` and `cap` are how long its still point lasts now, in seconds (sim/stillpoint.js): 45 at level 0, 120 at 100. What follows is what they were.
  // (1.71.1) Ko Ko: "dimension step is also way too strong, can you make it max 30 seconds worth of dps?". It was 30 s at
  // level 0 and 480 s at 50 (930 at 100). Now 12 s at level 0, rising to 30 at 100, and no Step ever does more than 30 s
  // of your boss damage (cap), whatever Kindle or Twice add: they bring you to the cap sooner.
  // (2.62.0) and shorter again, set down and on a cooldown: 20 to 35. `echo`: how often Echo answers a blow, at level 0 and at 100
  base: 20, // seconds the still point stays, at level 0
  per: 0.0075, // and this much more of it for each level (level 100: 35 s)
  cap: 35, // the longest
  echo: [4, 2.5],
  max: 100, // the most there is (the story's cap is lower until Chapter 2 ends)
  capBy: [['l2_seneschal', 20], ['l2_regent', 50], ['l3_maelis', 75], ['l4_letgo', 100]], // the cap, by Chapter 2's story (Act III: 75; Act IV: 100)
  costBase: 15, // Skeins for level 1 is 15 * 1.1; each level after costs 10% more (rounded)
  costGrow: 1.1, costGrowLate: 1.04,
  milestones: [
    { at: 10, id: 'quick', name: 'Quickened', desc: "Still's cooldown is 20% shorter" },
    { at: 20, id: 'reach', name: 'Long Strings', desc: 'both modes reach 2 m further' },
    { at: 30, id: 'held', name: 'The Held Moment', desc: 'what either mode strikes is slowed by 30% (never a boss)' },
    { at: 40, id: 'quick2', name: 'Quickened Again', desc: "Still's cooldown is shorter again: a third off in all" },
    { at: 50, id: 'all', name: 'A Thousand Strings', desc: 'both reach 3 m further still, and strike eight more at once' },
    { at: 60, id: 'after', name: 'Afterstep', desc: 'for 4 s after you set Still down, your skills come back 50% faster' }, // (1.11) Act III
    { at: 75, id: 'twice', name: 'Twice', desc: 'both strike twice (the second time at 40%)' },
    { at: 90, id: 'breath', name: 'Held Breath', desc: 'as Still goes out, a quarter of its cooldown goes with it' }, // (Act IV)
    { at: 100, id: 'shared', name: 'Shared', desc: "setting Still down takes a quarter off every ally's cooldown within 20 m" },
  ],
};

// cost of each level, worked out once with a loop (no Math.pow in the sim)
const COSTS = [0];
{
  let c = STEP.costBase;
  for (let lv = 1; lv <= STEP.max; lv++) {
    c *= lv > 75 ? 1 : lv > 50 ? STEP.costGrowLate : STEP.costGrow; // (1.11.7) past 50, gentler: 10% a level made 50 to 75 cost 190,000 (about 32 hours); (Act IV) past 75, the same each
    COSTS.push(Math.round(c));
  }
}
/** Skeins to go from `lv - 1` to `lv`. */
export const stepCost = (lv) => COSTS[Math.max(1, Math.min(STEP.max, lv))];
/** How long the still point stays at this level, in seconds. */
export const stepSecs = (lv) => Math.min(STEP.cap, Math.round(STEP.base * (1 + STEP.per * Math.max(0, Math.min(STEP.max, lv || 0))) * 100) / 100);
/** (2.62.0) Seconds between Echo's answers at this level. */
export const echoSecs = (lv) => Math.round((STEP.echo[0] + (STEP.echo[1] - STEP.echo[0]) * (Math.max(0, Math.min(STEP.max, lv || 0)) / STEP.max)) * 1000) / 1000;
/** (1.12.8) For reading: 192, 30.5 (the sum itself can come out as 191.99999999999997). */
export const stepSecsText = (lv) => String(Math.round(stepSecs(lv) * 10) / 10);
/** Has this level reached the milestone `id`? */
export const stepHas = (lv, id) => STEP.milestones.some((m) => m.id === id && (lv || 0) >= m.at);
/** How much faster it comes back at this level. */
export const stepGauge = (lv) => 1 + (stepHas(lv, 'quick') ? 0.25 : 0) + (stepHas(lv, 'quick2') ? 0.25 : 0);

/** The Loom's cap and sockets, by Act II's story (kept through rebirths: see cleanLoom). */
export const LOOM_SOCKETS = [['l2_seneschal', 1], ['l2_ink', 2], ['l2_regent', 3], ['l4_first', 4]]; // (Act IV) a fourth after the First Through // (1.10.2) the first with the Loom itself: The Loom's quest is to weave one

/** Thread kinds: `from` the lowest rarity it comes in; `v` its value by rarity (Common..Eternal; null below `from`). */
export const THREADS = {
  keen: { name: 'Keen', from: 0, unit: '%', v: [6, 8, 11, 14, 18, 23, 30, 40], desc: (x) => `+${x}% damage` },
  swift: { name: 'Swift', from: 0, unit: '%', v: [3, 4, 5, 6, 8, 10, 12, 15], desc: (x) => `−${x}% cooldown` },
  wide: { name: 'Wide', from: 0, unit: '%', v: [5, 7, 9, 12, 15, 19, 24, 30], desc: (x) => `+${x}% reach and size` },
  sure: { name: 'Sure', from: 0, unit: '', v: [3, 4, 6, 8, 10, 13, 16, 20], desc: (x) => `+${x} crit chance` },
  kindle: { name: 'Kindle', from: 2, unit: '%', v: [null, null, 10, 14, 18, 24, 30, 38], desc: (x) => `its hits bring Still back sooner: ${x / 100} s each, twice a second at most` },
  echo: { name: 'Echo', from: 3, unit: '%', v: [null, null, null, 10, 13, 17, 22, 28], desc: (x) => `${x}% of its hits repeat at 40%, half a second later` },
  ruin: { name: 'Ruin', from: 4, unit: '%', v: [null, null, null, null, 15, 20, 27, 36], desc: (x) => `+${x}% against bosses and elites` },
  sever: { name: 'Sever', from: 6, unit: '', v: [null, null, null, null, null, null, 10, 15], desc: (x) => `each hit frays a boss: +2% damage from you a stack, up to ${x} stacks` },
};
export const THREAD_IDS = Object.keys(THREADS);
/** What a thread unravels into, by rarity. */
export const UNRAVEL = [5, 10, 20, 40, 80, 160, 320, 640];
export const THREAD_BAG = 60;
/** Echo's repeat: how much of the hit, and how long after. */
export const ECHO = { share: 0.4, delay: 0.5 };
/** Sever: per stack, from this hero. */
export const FRAY = 0.02;

/** A thread kind's value at a rarity, with its roll (0.85..1.15), rounded as shown. Sever is a stack count (no roll). */
export function threadValue(k, r, v = 1) {
  const T = THREADS[k];
  const base = T && T.v[Math.max(0, Math.min(THREAD_RARITY_MAX, r))];
  if (base == null) return 0;
  if (k === 'sever') return base;
  return Math.round(base * v * 10) / 10;
}

/** Can a kind come at this rarity? */
export const kindAt = (k, r) => THREADS[k] && THREADS[k].v[r] != null;

/**
 * Roll a thread. `rng` the world's; `floor` the lowest rarity; `weights` by rarity (from `floor` up). An Eternal
 * thread carries a second kind (`k2`), a double weave.
 */
export function rollThread(rng, id, { floor = 0, weights = [50, 28, 14, 6, 1.6, 0.4, 0, 0] } = {}) {
  let total = 0;
  for (let r = floor; r <= THREAD_RARITY_MAX; r++) total += weights[r] || 0;
  let x = rng() * total, r = floor;
  for (let q = floor; q <= THREAD_RARITY_MAX; q++) {
    x -= weights[q] || 0;
    if (x < 0) { r = q; break; }
    r = q;
  }
  const kinds = THREAD_IDS.filter((k) => kindAt(k, r));
  const k = kinds[Math.floor(rng() * kinds.length)];
  const t = { id, k, r, v: Math.round((0.85 + rng() * 0.3) * 100) / 100 };
  if (r === THREAD_RARITY_MAX) {
    const rest = kinds.filter((x) => x !== k);
    t.k2 = rest[Math.floor(rng() * rest.length)];
  }
  return t;
}

/** Where threads come from, and how good. */
export const THREAD_DROP = {
  mob: { chance: 0.06, weights: [50, 28, 14, 6, 1.6, 0.4, 0, 0] },
  elite: { chance: 0.35, weights: [0, 40, 34, 16, 7, 3, 0, 0] },
  boss: { chance: 1, floor: 2, weights: [0, 0, 50, 30, 12, 4, 4, 0] }, // the Seneschal
  regent: { chance: 1, floor: 3, weights: [0, 0, 0, 40, 26, 17, 15, 2] },
  nightmare: { chance: 0.35, floor: 3, weights: [0, 0, 0, 60, 24, 10.4, 5, 0.6] },
};
/** Skeins: from Act II's foes (1 to 3, now and then), its bosses, Nightmare bosses (once the Loom is open). */
export const SKEIN_DROP = { mob: { chance: 0.3, min: 1, max: 3 }, elite: 8, boss: 80, regent: 200, nightmare: 60, loose: 150 };

/** A hero's Loom, made safe from a save. */
export function cleanLoom(save) {
  const p = save || {};
  const threads = [];
  const seen = new Set();
  for (const t of Array.isArray(p.threads) ? p.threads : []) {
    if (!t || typeof t !== 'object' || !THREADS[t.k]) continue;
    const id = Math.floor(Number(t.id));
    const r = Math.max(0, Math.min(THREAD_RARITY_MAX, Math.floor(Number(t.r) || 0)));
    if (!Number.isFinite(id) || seen.has(id) || !kindAt(t.k, r)) continue;
    seen.add(id);
    const c = { id, k: t.k, r, v: Math.max(0.85, Math.min(1.15, Number(t.v) || 1)) };
    if (r === THREAD_RARITY_MAX && THREADS[t.k2] && t.k2 !== t.k) c.k2 = t.k2;
    if (t.lock) c.lock = true;
    threads.push(c);
    if (threads.length >= THREAD_BAG) break;
  }
  const loom = p.loom && typeof p.loom === 'object' ? p.loom : {};
  const sockets = Math.max(0, Math.min(4, Math.floor(Number(loom.sockets) || 0))); // (Act IV: up to four)
  const woven = { q: [], w: [], e: [], r: [] };
  const used = new Set();
  for (const s of Object.keys(woven)) {
    for (const id of Array.isArray(p.woven && p.woven[s]) ? p.woven[s] : []) {
      if (woven[s].length >= sockets || used.has(id) || !seen.has(id)) continue;
      used.add(id);
      woven[s].push(id);
    }
  }
  return {
    stepLv: Math.max(0, Math.min(STEP.max, Math.floor(Number(p.stepLv) || 0))),
    skein: Math.max(0, Math.floor(Number(p.skein) || 0)),
    threads,
    woven,
    threadN: Math.max(threads.reduce((m, t) => Math.max(m, t.id + 1), 0), Math.floor(Number(p.threadN) || 0)),
    mends: Math.max(0, Math.floor(Number(p.mends) || 0)), // (1.12.5) threads mended, ever
    loomAutoAt: p.loomAutoAt == null || !(Number(p.loomAutoAt) >= 0) ? null : Math.min(5, Math.floor(Number(p.loomAutoAt))), // (1.13.8) auto-unravel up to this rarity
    loomKeep: Array.isArray(p.loomKeep) ? [...new Set(p.loomKeep.map((r) => Math.floor(Number(r))).filter((r) => r >= 0 && r <= 7))] : [], // (1.13.8) never unravel these (in bulk or automatically)
    loom: { open: !!loom.open, sockets, cap: Math.max(0, Math.min(STEP.max, Math.floor(Number(loom.cap) || 0))) },
  };
}

/** What every woven thread adds, per skill: { q: { keen, swift, wide, sure, kindle, echo, ruin, sever }, ... }. */
export function wovenSums(p) {
  const out = {};
  const byId = new Map((p.threads || []).map((t) => [t.id, t]));
  for (const s of ['q', 'w', 'e', 'r']) {
    const sum = {};
    for (const id of (p.woven && p.woven[s]) || []) {
      const t = byId.get(id);
      if (!t) continue;
      for (const k of t.k2 ? [t.k, t.k2] : [t.k]) {
        const x = threadValue(k, t.r, t.v);
        sum[k] = k === 'sever' ? Math.max(sum[k] || 0, x) : (sum[k] || 0) + x;
      }
    }
    out[s] = sum;
  }
  return out;
}

/** A thread's name as shown: "Mythic Keen Thread", an Eternal's "Eternal Keen-and-Echo Thread". */
export function threadName(t, rarityName) {
  return `${rarityName} ${THREADS[t.k].name}${t.k2 ? `-and-${THREADS[t.k2].name}` : ''} Thread`;
}

// =========================================================================================
// (1.11) Chapter 2, Act III (docs/design/chapter-2-act-iii.md): Patterns and Mending
// =========================================================================================

/**
 * Patterns: set bonuses. A kind counts once for each skill with at least one thread of it woven (an Eternal's second
 * kind too): on 2 skills, its 2-pattern; on all 4, its 4-pattern as well.
 */
export const PATTERNS = {
  keen: { two: '+5% damage (all of it)', four: '+15% damage to bosses' },
  swift: { two: '−5% cooldowns (all four skills)', four: 'each skill you use takes 0.3 s off the others\' cooldowns' },
  wide: { two: '+8% reach and size (all four skills)', four: 'your skill hits slow for 1 s (20%)' },
  sure: { two: '+5 crit chance', four: '+25% crit damage' },
  kindle: { two: "Still's cooldown is 13% shorter", four: 'Still stays 25% longer, and Echo strikes 25% harder' },
  echo: { two: 'echoes repeat at 55% (not 40%)', four: 'an echo can echo once more' },
  ruin: { two: '+8% against elites and bosses', four: 'bosses below 30% health take +20%' },
  sever: { two: '+5 most stacks', four: 'a fray never fades while the fight lasts' },
};
/** How many skills carry each kind: { keen: 2, echo: 1, ... }. */
export function patternCounts(p) {
  const byId = new Map((p.threads || []).map((t) => [t.id, t]));
  const out = {};
  for (const s of ['q', 'w', 'e', 'r']) {
    const kinds = new Set();
    for (const id of (p.woven && p.woven[s]) || []) {
      const t = byId.get(id);
      if (!t) continue;
      kinds.add(t.k);
      if (t.k2) kinds.add(t.k2);
    }
    for (const k of kinds) out[k] = (out[k] || 0) + 1;
  }
  return out;
}
/** The patterns on: { keen: 2, echo: 4, ... } (2 or 4). */
export function patternsOn(p) {
  const c = patternCounts(p), on = {};
  for (const k in c) if (c[k] >= 2) on[k] = c[k] >= 4 ? 4 : 2;
  return on;
}

/** Mending: three of a rarity (Common to Ancient) and these Skeins make one of the next. */
export const MEND = [20, 40, 80, 160, 320, 640, 2000];
export const MEND_MAX = 5; // Ancient + Ancient + Ancient → Immortal
/** (1.13.8) Eternal Mending: three Immortal threads and 2,000 Skeins make an Eternal (two kinds in one). It opens with
 * Act IV's The Fourth Thread: a long grind for power, and a reason to keep Immortals rather than unravel them. */
export const MEND_ETERNAL_QUEST = 'l4_fourth';
export const mendTop = (quests) => { const st = quests && quests[MEND_ETERNAL_QUEST]; return st && ['active', 'ready', 'done'].includes(st.s) ? 6 : MEND_MAX; };
