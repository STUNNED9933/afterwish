// (1.9.35) Shown on screen only (not the simulation): a Nightmare boss's rank on its crest.
/**
 * (1.9.35) A Nightmare boss's rank: ten times the power of ten of its health over its tier V self (×1,000 is
 * rank 30, ×10,000 rank 40), and the name of its band. Shown on its crest, so a stronger hero sees a bigger number.
 */
export const NM_RANKS = [
  { at: 0, name: 'Restless', color: '#b48cff', glow: '#7a4cff' },
  { at: 20, name: 'Dread', color: '#ff7a9a', glow: '#d0204a' },
  { at: 30, name: 'Abyssal', color: '#ff5a5a', glow: '#a00818' },
  { at: 40, name: 'Cataclysm', color: '#ffae5a', glow: '#e04a10' },
  { at: 50, name: 'Oblivion', color: '#ffe27a', glow: '#ff9a1a' },
  { at: 60, name: 'Endless', color: '#ffffff', glow: '#ffd36a' },
];
export function nightmareRank(mult) {
  const rank = Math.max(1, Math.round(Math.log10(Math.max(1, mult)) * 10));
  let band = NM_RANKS[0];
  for (const b of NM_RANKS) if (rank >= b.at) band = b;
  const next = NM_RANKS[NM_RANKS.indexOf(band) + 1] || null;
  return { rank, band, next };
}
