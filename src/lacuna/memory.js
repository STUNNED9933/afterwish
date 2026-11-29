// (1.5) The Dimension Link, as a power of its own: Memories.
//
// The hero who beat the Granted fell through the crack in Haven and woke in Lacuna as a boy with no memory. He is
// strong by nature, but the other side works differently and most of what he was is out of reach. What he was is
// his PEAK: the strength of the account's heroes in the first world (their Eternal gear, read as the Link's power).
// As he lives through Lacuna, MEMORIES come back, each returning a larger share of that peak and a perk of the Link,
// until at the end he stands at his peak again: nothing he earned there is lost, only waiting.
//
// It runs both ways: what he becomes in Lacuna (his level and the Memories he has back) strengthens every hero on
// the account in the first world (ECHO).
//
// Plain data and functions: the page, the Lacuna server and the first world's sim all read it.

/** The Memories, in order. `share`: how much of his peak the Link lends at this one. `needs(s)`: whether it is back. */
export const MEMORIES = [
  { id: 'tear', name: 'The Tear', share: 0.1, perk: 'A tenth of who you were. Enough to stand up.', needs: () => true },
  { id: 'link', name: 'The Link Wakes', share: 0.22, perk: 'Phasewalk: time stops round you (V).', needs: (s) => s.vesper === 'dead' || !!s.phase },
  { id: 'name', name: 'A Name, Almost', share: 0.35, perk: 'Phasewalk fills 20% faster.', needs: (s) => past(s, 'report') },
  { id: 'keep', name: 'The White Keep', share: 0.5, perk: 'Phasewalk lasts a second longer.', needs: (s) => past(s, 'act2') },
  { id: 'star', name: 'The Star That Answered', share: 0.66, perk: '+20% critical damage.', needs: (s) => s.level >= 30 },
  { id: 'granted', name: 'The Granted', share: 0.83, perk: 'Your path\'s Phasewalk strike hits half again as hard.', needs: (s) => s.level >= 45 && (s.rift || 0) >= 10 },
  { id: 'peak', name: 'Who You Were', share: 1, perk: 'All of it: your full strength, and what time keeps bursts out twice over.', needs: (s) => s.level >= 60 && (s.rift || 0) >= 20 },
];
export const MEMORY_MAX = MEMORIES.length - 1;

// the story's stages in order (kept here so the server, which has no story, can rank them)
const ORDER = ['new', 'stumble', 'rescued', 'waking', 'days', 'crystal', 'path', 'ambush', 'hunt', 'asking', 'mourning', 'contracts', 'report', 'invitation', 'tower', 'wards', 'act2'];
const past = (s, stage) => ORDER.indexOf(s.stage || 'new') >= ORDER.indexOf(stage);

/** How many Memories are back (0 to MEMORY_MAX): each needs the ones before it. s: { stage, vesper, phase, level, rift }. */
export function memoryOf(s) {
  let m = 0;
  for (let i = 1; i < MEMORIES.length; i++) {
    if (!MEMORIES[i].needs(s || {})) break;
    m = i;
  }
  return m;
}

/** The most a level allows (the server's check on what a page claims: a level-5 hero cannot have Who You Were). */
export function memoryCap(level) {
  return level >= 60 ? 6 : level >= 45 ? 5 : level >= 30 ? 4 : 3;
}

/** The share of his peak the Link lends at Memory `m`. */
export const memoryShare = (m) => MEMORIES[Math.max(0, Math.min(MEMORY_MAX, m | 0))].share;

/** The perks, as numbers the Lacuna sim reads. */
export function memoryPerks(m) {
  m = Math.max(0, Math.min(MEMORY_MAX, m | 0));
  return {
    phaseFill: m >= 2 ? 1.2 : 1,
    phaseTime: m >= 3 ? 1 : 0,
    critMult: m >= 4 ? 0.2 : 0,
    strike: m >= 5 ? 1.5 : 1,
    burst: m >= 6 ? 2 : 1,
  };
}

/**
 * (1.5) The echo in the first world: what Lacuna gives every hero there. +0.5% health and power for each of his
 * levels (60 at most: +30%), and +2% for each Memory back (+12%).
 */
export function echoOf(e) {
  if (!e || typeof e !== 'object') return 0;
  const level = Math.max(0, Math.min(60, Math.floor(Number(e.level) || 0)));
  const mem = Math.max(0, Math.min(Math.min(MEMORY_MAX, memoryCap(level)), Math.floor(Number(e.memory) || 0)));
  return level * 0.005 + mem * 0.02;
}
