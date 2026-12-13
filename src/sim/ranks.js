// Ranks (1.21): every player wears one, from the moment they start, and it only rises in server play. It comes from the
// Nightmare Board alone: the most Eternity Essence any of the account's heroes has taken from one Nightmare boss. An
// account wears its highest (the class it came from is shown beside it), so a player on a weaker class is plain to see.
//
// The ladder rises tenfold a rank. Numbers are always written out in full
// (10,000,000, never 10M): the size of the number is half the feel.

/**
 * at: the Essence that reaches it. color: its name tag's colour. group: its band on the rank table.
 * glow: a soft light behind its name (the higher ranks). trail: the light it may leave as it moves (rank rewards).
 */
export const RANKS = [
  { id: 'bronze', name: 'Bronze Third Rate', at: 0, color: 0xd08a52, group: 'Rates' },
  { id: 'silver', name: 'Silver Second Rate', at: 10, color: 0xd4dce8, group: 'Rates' },
  { id: 'gold', name: 'Gold First Rate', at: 100, color: 0xffcf4a, group: 'Rates' },
  { id: 'plat', name: 'Platinum Early Peak', at: 1000, color: 0x7ff0e0, group: 'Peak', glow: true, trail: 'peak' },
  { id: 'emerald', name: 'Emerald True Peak', at: 10000, color: 0x3fe08a, group: 'Peak', glow: true, trail: 'peak' },
  { id: 'diamond', name: 'Diamond Ultimate Peak', at: 100000, color: 0x9fdcff, group: 'Peak', glow: true, trail: 'peak' },
  { id: 'smlow', name: 'Lower Supreme Master', at: 1000000, color: 0xc89aff, group: 'Supreme', glow: true, trail: 'supreme' },
  { id: 'smmid', name: 'Middle Supreme Master', at: 10000000, color: 0xb06cff, group: 'Supreme', glow: true, trail: 'supreme' },
  { id: 'smhigh', name: 'Higher Supreme Master', at: 100000000, color: 0xff6ad0, group: 'Supreme', glow: true, trail: 'supreme' },
  { id: 'unrivaled', name: 'Unrivaled Lonsdaleite', at: 1000000000, color: 0xffffff, group: 'Unrivaled', glow: true, trail: 'unrivaled' },
];
/**
 * (level 200) The board's score: a fight's Eternity Essence times this (Ko Ko, 13 December 2026: "you can reset the
 * nightmare board"). With gear toned down, a first Nightmare win pays about 0.01 Essence and a hero in Eternal 30
 * about 10,000: as a score, about 100 and 100,000,000, so the ladder above rises tenfold a rank from Silver at 10.
 */
export const BOARD_SCORE = 10000;
/** (level 200) Where the game's Nightmare fights sit on the board: a first win, and a hero at the top of today's gear. */
export const BOARD_SPAN = { early: 100, late: 100000000 };
/** (level 200) The board's season: a new one starts it again (the records before are kept aside, not shown). */
export const BOARD_SEASON = 2;
/** (level 200) Rows on a page of the board. */
export const BOARD_PAGE = 10;
export const RANK_BY_ID = Object.fromEntries(RANKS.map((R, i) => [R.id, { ...R, i }]));
/** The most a Nightmare Board score can be (a little past the top rank, so it can be reached and held). */
export const RANK_SCORE_CAP = 1e12;

/** The rank of an Essence score (index into RANKS). */
export function rankIndex(ess) {
  const e = Number(ess) || 0;
  let i = 0;
  while (i + 1 < RANKS.length && e >= RANKS[i + 1].at) i++;
  return i;
}
/** The rank of an Essence score, with where it sits: { ...rank, i, next (or null), toNext (Essence still to go) }. */
export function rankOf(ess) {
  const i = rankIndex(ess);
  const next = RANKS[i + 1] || null;
  return { ...RANKS[i], i, next, toNext: next ? Math.max(0, next.at - (Number(ess) || 0)) : 0 };
}
/** A number written out in full, grouped by thousands (10,000,000); up to 2 decimals below 100, none above. */
export function fmtEss(n) {
  const v = Number(n) || 0;
  return v.toLocaleString('en-US', { maximumFractionDigits: v < 100 ? 2 : 0 });
}
/** A rank's colour as CSS. */
export const rankCss = (R) => '#' + (R ? R.color : RANKS[0].color).toString(16).padStart(6, '0');

/**
 * An account's rank from its board records ({ cls: { ess } }): the best of them, the class it came from, and the
 * score (and rank) of the class being played now, when that is a different one.
 */
export function accountRank(board, cls = '') {
  let best = 0, bestCls = '';
  for (const [c, r] of Object.entries(board || {})) {
    const e = Number(r && r.ess) || 0;
    if (e > best) { best = e; bestCls = c; }
  }
  const here = cls && board && board[cls] ? Number(board[cls].ess) || 0 : 0;
  return { ess: best, cls: bestCls, here, hereCls: cls };
}
