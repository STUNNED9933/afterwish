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
  from: 10, // (2.17.0) the level a hero joins in at (the First Job): its bar, jobs and button wait until then (it was 5 for the button and 1 for the bar)
};
/**
 * (2.18.0) Lantern Nights: the festival comes back by the calendar, with nobody having to release it. Ko Ko, 22 December
 * 2026: "this game is only fun to grind if it is live service but i plan to going on a hiatus ... i will be stopping
 * development mostly". Frostlight was one window, after which nothing would have happened until the next release; and
 * the stall's limits were written for several events ("a hero's bags are meant to take several events to fill out").
 * So from February 2027 the lights go up again for the first ten days of every month (UTC), and the stall stays four
 * days more. The same bar, jobs, lanterns and stall; each run is an event of its own, so the stall's limits start again
 * (keepsakes bought once stay bought, lanterns left over are kept). Snow falls only in winter's runs.
 *   days   how long a run lasts        stall   how long the stall stays after        first   the first run's first day
 */
export const NIGHTS = { name: 'Lantern Nights', days: 10, stall: 4 * 86400000, first: Date.UTC(2027, 1, 1) };
/** The event of the moment (on, or the next to come): { id, name, start, end, stall, snow }. */
export function festivalAt(ms) {
  if (ms < NIGHTS.first) return { id: FESTIVAL.id, name: FESTIVAL.name, start: FESTIVAL.start, end: FESTIVAL.end, stall: FESTIVAL.stall, snow: true };
  const d = new Date(ms), y = d.getUTCFullYear(), m = d.getUTCMonth(), start = Date.UTC(y, m, 1);
  return { id: `nights-${y}-${String(m + 1).padStart(2, '0')}`, name: NIGHTS.name, start, end: start + NIGHTS.days * 86400000, stall: NIGHTS.stall, snow: m === 11 || m <= 1 };
}
/** Is the festival on? `force` (from the page, for tests) overrides the date. */
export const festivalOn = (ms, force) => { if (force != null) return !!force; const F = festivalAt(ms); return ms >= F.start && ms < F.end; };
export const stallOpen = (ms, force) => { if (force != null) return !!force; const F = festivalAt(ms); return ms >= F.start && ms < F.end + F.stall; };

/**
 * (1.99) How lanterns are earned, as MapleStory's event coins are: a bar that fills as you beat enemies near your own
 * level, and bosses; each time it fills it pays, up to a cap each day. Ko Ko, 13 December 2026: "The event currency
 * can be earned by filling resource bars (via killing mobs in level range and bosses, with more from daily bosses) up
 * to a cap every day (so they don't make out the tokens easily)."
 *   need   points to fill the bar          pay    lanterns each time it fills        cap   lanterns a day from the bar
 *   range  an enemy counts if its level is within this many of the hero's, above or below (MapleStory's 20)
 *   kill, elite, storied   points for an enemy in range (an elite or Storied one gives that many in all)
 *   boss   points for any boss            daily  points for the first time each boss is beaten that day
 * (Before 1.99 lanterns dropped by chance: 6% a kill, one an elite, five a boss, with no cap.)
 */
export const FEST_BAR = { need: 100, pay: 10, cap: 100, range: 20, kill: 1, elite: 5, storied: 10, boss: 25, daily: 100 };
/** Does an enemy of this level fill the bar for a hero of that level? */
export const festInRange = (enemyLevel, heroLevel) => Math.abs((enemyLevel || 1) - (heroLevel || 1)) <= FEST_BAR.range;

/** Today's jobs: each pays once a day (UTC), as soon as it's done. */
export const FEST_DAILY = [
  { id: 'kills', text: 'Beat 60 enemies out in the world', need: 60, kind: 'kill', pay: 12 },
  { id: 'event', text: 'See a meteor, a shrine or a Breach through', need: 1, kind: 'event', pay: 10 },
  { id: 'boss', text: 'Beat a boss', need: 1, kind: 'boss', pay: 10 },
  { id: 'cheer', text: 'Wave, dance or send a sticker', need: 1, kind: 'cheer', pay: 4 },
];

/**
 * The stall. once: a keepsake, bought one time. (1.99) limit: how many a hero may buy in one event (each class's
 * hero has its own count, so a second class can buy its own after the first has bought out). The Bag Expansion Token
 * is among the cheaper things and its limit is low on purpose: a hero's bags are meant to take several events to
 * fill out (26 tokens for the gear tab, 52 for the Use tab).
 */
export const FEST_SHOP = [
  // (1.99) the things with a limit an event, first
  { id: 'token', name: 'Bag Expansion Token', desc: 'Opens 8 more slots in a bag, for good: one for the gear tab, two for the Use tab.', cost: 30, limit: 10, kind: 'use', use: 'token', n: 1 },
  { id: 'sand', name: '5 Recasting Sand', desc: "Rolls a piece's flames again.", cost: 40, limit: 20, kind: 'misc', misc: 'sand', n: 5 },
  { id: 'ward', name: 'Anvil Ward', desc: 'Saves a piece from breaking, once.', cost: 150, limit: 3, kind: 'misc', misc: 'ward', n: 1 },
  // (2.19.0) Ko Ko, 22 December 2026: "could add some ways to refund the points (maybe limited event item)": one a hero, each run
  { id: 'apscroll', name: 'Stat Reset Scroll', desc: 'Every stat point back, to place again, for no gold.', cost: 60, limit: 1, kind: 'misc', misc: 'apScroll', n: 1 },
  { id: 'herb', name: '5 Wishbloom', desc: "A town's potion shop brews it into elixirs.", cost: 15, limit: 20, kind: 'use', use: 'herb', n: 5 },
  { id: 'glow', name: 'Frostlight weapon glow', desc: 'A cold blue shine on your weapon.', cost: 90, once: true, kind: 'glow', glow: 'frostlight' },
  { id: 'title', name: 'Lamplighter title', desc: 'Shown under your name.', cost: 120, once: true, kind: 'title' },
  { id: 'pet', name: 'Snowpal companion', desc: 'A small snowman who follows you about (and fetches).', cost: 100, once: true, kind: 'pet' },
  { id: 'st_snow', name: 'Snowpal sticker', desc: 'A grinning snowman.', cost: 30, once: true, kind: 'sticker', sticker: 'f_snow' },
  { id: 'st_gift', name: 'Gift sticker', desc: 'For you!', cost: 30, once: true, kind: 'sticker', sticker: 'f_gift' },
  { id: 'st_cocoa', name: 'Cocoa sticker', desc: 'Something warm to hold.', cost: 30, once: true, kind: 'sticker', sticker: 'f_cocoa' },
  { id: 'glass', name: '6 Tearglass', desc: 'For the Breach exchange.', cost: 15, kind: 'misc', misc: 'tearglass', n: 6 },
  { id: 'frag', name: '3 Immortal Fragments', desc: 'Toward an Immortal.', cost: 12, kind: 'misc', misc: 'fragment', n: 3 },
  { id: 'dust', name: '60 Wishdust', desc: 'Crake, in Haven, trades it for Sand and Lucky Stars.', cost: 6, kind: 'dust', n: 60 },
];
export const FEST_SHOP_BY_ID = Object.fromEntries(FEST_SHOP.map((s) => [s.id, s]));

/** How many more of a thing with a limit this hero may buy in this event (Infinity: no limit). */
export const festLeft = (f, id) => { const S = FEST_SHOP_BY_ID[id]; return !S || !S.limit ? Infinity : Math.max(0, S.limit - ((f && f.bought && f.bought[id]) || 0)); };

export function cleanFestival(o, ms = FESTIVAL.start) { // (`ms`: the moment, given by the world; no clock is read here)
  const f = o && typeof o === 'object' ? o : {};
  const prog = {};
  for (const d of FEST_DAILY) prog[d.id] = Math.max(0, Math.floor(Number(f.prog && f.prog[d.id]) || 0));
  // (1.99) what has been bought of the things with a limit, in this event (another event starts the counts again)
  const bought = {};
  const eid = festivalAt(ms).id; // (2.18.0) the event of the moment: another run's counts are not this one's
  if (f.eid === eid && f.bought && typeof f.bought === 'object') {
    for (const id in f.bought) { const S = FEST_SHOP_BY_ID[id], n = Math.floor(Number(f.bought[id]) || 0); if (S && S.limit && n > 0) bought[id] = Math.min(S.limit, n); }
  }
  return {
    day: Number.isFinite(f.day) ? f.day : -1,
    prog,
    paid: Array.isArray(f.paid) ? f.paid.filter((id) => FEST_DAILY.some((d) => d.id === id)) : [],
    owned: Array.isArray(f.owned) ? f.owned.filter((id) => FEST_SHOP_BY_ID[id] && FEST_SHOP_BY_ID[id].once) : [],
    // (1.99) the bar: points toward the next fill, lanterns it has paid today, and the bosses beaten today
    bar: Math.max(0, Math.min(FEST_BAR.need - 1, Math.floor(Number(f.bar) || 0))),
    barPaid: Math.max(0, Math.min(FEST_BAR.cap, Math.floor(Number(f.barPaid) || 0))),
    bossDay: Array.isArray(f.bossDay) ? f.bossDay.filter((x) => typeof x === 'string').slice(0, 64) : [],
    eid,
    bought,
  };
}
