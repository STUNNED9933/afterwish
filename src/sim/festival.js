// The Frostlight Festival (1.9.4): a winter event, for a few weeks only. Haven hangs lanterns and the snow comes
// in; out in the world, what you beat drops Frostlight Lanterns, and a few small jobs each day pay more. Spend
// them at the festival stall (the Festival window, from the menu) on things that are only sold while it lasts.
// After it ends the stall stays a week, so nothing earned goes to waste.

export const FESTIVAL = {
  id: 'frostlight',
  name: 'Frostlight Festival',
  start: Date.UTC(2026, 11, 1), // 1 December
  end: Date.UTC(2027, 0, 6), // to the end of 5 January
  stall: 7 * 86400000, // the stall stays open this long after
};
/** Is the festival on? `force` (from the page, for tests) overrides the date. */
export const festivalOn = (ms, force) => (force != null ? !!force : ms >= FESTIVAL.start && ms < FESTIVAL.end);
export const stallOpen = (ms, force) => (force != null ? !!force : ms >= FESTIVAL.start && ms < FESTIVAL.end + FESTIVAL.stall);

/** Lanterns dropped (each a chance, or a sure count). */
export const LANTERN = { kill: 0.06, elite: 1, boss: 5, event: 3, breach: 4 };

/** Today's jobs: each pays once a day (UTC), as soon as it's done. */
export const FEST_DAILY = [
  { id: 'kills', text: 'Beat 60 enemies out in the world', need: 60, kind: 'kill', pay: 12 },
  { id: 'event', text: 'See a meteor, a shrine or a Breach through', need: 1, kind: 'event', pay: 10 },
  { id: 'boss', text: 'Beat a boss', need: 1, kind: 'boss', pay: 10 },
  { id: 'cheer', text: 'Wave, dance or send a sticker', need: 1, kind: 'cheer', pay: 4 },
];

/** The stall. once: a keepsake, bought one time. */
export const FEST_SHOP = [
  { id: 'glow', name: 'Frostlight weapon glow', desc: 'A cold blue shine on your weapon.', cost: 90, once: true, kind: 'glow', glow: 'frostlight' },
  { id: 'title', name: 'Lamplighter title', desc: 'Shown under your name.', cost: 120, once: true, kind: 'title' },
  { id: 'pet', name: 'Snowpal companion', desc: 'A small snowman who follows you about (and fetches).', cost: 100, once: true, kind: 'pet' },
  { id: 'st_snow', name: 'Snowpal sticker', desc: 'A grinning snowman.', cost: 30, once: true, kind: 'sticker', sticker: 'f_snow' },
  { id: 'st_gift', name: 'Gift sticker', desc: 'For you!', cost: 30, once: true, kind: 'sticker', sticker: 'f_gift' },
  { id: 'st_cocoa', name: 'Cocoa sticker', desc: 'Something warm to hold.', cost: 30, once: true, kind: 'sticker', sticker: 'f_cocoa' },
  { id: 'bagtoken', name: 'Bag Token', desc: 'Four more slots in your gear bag, for good.', cost: 60, once: true, kind: 'token', token: 'bag' }, // (1.94)
  { id: 'usetoken', name: 'Use Token', desc: 'Two more slots in your Use tab, for good.', cost: 45, once: true, kind: 'token', token: 'use' }, // (1.94)
  { id: 'glass', name: '6 Tearglass', desc: 'For the Breach exchange.', cost: 15, kind: 'misc', misc: 'tearglass', n: 6 },
  { id: 'frag', name: '3 Immortal Fragments', desc: 'Toward an Immortal.', cost: 12, kind: 'misc', misc: 'fragment', n: 3 },
  { id: 'dust', name: '6 Wishdust', desc: 'For reforging.', cost: 6, kind: 'dust', n: 6 },
];
export const FEST_SHOP_BY_ID = Object.fromEntries(FEST_SHOP.map((s) => [s.id, s]));

export function cleanFestival(o) {
  const f = o && typeof o === 'object' ? o : {};
  const prog = {};
  for (const d of FEST_DAILY) prog[d.id] = Math.max(0, Math.floor(Number(f.prog && f.prog[d.id]) || 0));
  return {
    day: Number.isFinite(f.day) ? f.day : -1,
    prog,
    paid: Array.isArray(f.paid) ? f.paid.filter((id) => FEST_DAILY.some((d) => d.id === id)) : [],
    owned: Array.isArray(f.owned) ? f.owned.filter((id) => FEST_SHOP_BY_ID[id]) : [],
  };
}
