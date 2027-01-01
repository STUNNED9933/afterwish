// (2.115.2) Where the cards at the top of the screen end, for what would otherwise lie over them (Multi Kill, a quest's count). Seen in every long run of tools/playtest/newplayer.py: Multi Kill over a hunt's steps, a count over a Storied enemy's name.
const CARDS = ['#trove-prompt.on', '#banner.show.rare', '#rune-card:not(.hidden)', '#boss-box:not(.hidden)', '#battle:not(.hidden) .bt-hud'];
/** Pixels from the top, or 0 when nothing is there. `also`: more to stay clear of. */
export function underCards(also = []) {
  let b = 0; const H = innerHeight; for (const s of [...CARDS, ...also]) for (const e of document.querySelectorAll(s)) { const r = e.getBoundingClientRect(); if (r.height > 4 && r.top < H * 0.35) b = Math.max(b, r.bottom); }
  return b ? Math.round(Math.min(b + 12, H * 0.36)) : 0;
}
