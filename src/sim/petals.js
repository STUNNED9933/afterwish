// (2.71.0) Moonpetals: the premium currency. Ko Ko, 27 December 2026: "i want to add premium currency into the game" and "add rewards for players who find bugs".
//
// The lines it does not cross (AGENTS.md: no power for money, no real money in chance systems):
//   - Petals buy looks (damage skins to begin with), at a printed price, each owned for good by the account. Never gold, gear, Wish Tokens, a wish, a cube or anything that makes a hero stronger.
//   - They cannot be given, traded or turned into anything else. Nobody can buy petals yet: taking payments is Ko Ko's decision (docs/design/petals.md), and until then the only source is a confirmed bug report.
//   - The wallet lives with the ACCOUNT on the server (game-server/accounts.mjs) and nowhere in a hero's save. The browser only ever shows it.
import { DMG_SKINS } from './dmgskins.js';

export const PETAL = { name: 'Moonpetal', many: 'Moonpetals' };
export const petalText = (n) => `${Number(n || 0).toLocaleString('en-US')} ${n === 1 ? PETAL.name : PETAL.many}`;

/** What the shop sells for petals: every damage skin that has a price. id: what is bought; ref: the skin. */
export const PETAL_SHOP = DMG_SKINS.filter((s) => s.petals > 0).map((s) => ({ id: 'skin:' + s.id, kind: 'skin', ref: s.id, name: s.name, price: s.petals }));
export const petalItem = (id) => PETAL_SHOP.find((x) => x.id === id) || null;

/** How the owner marks a report, and what it pays. Only the first report of a bug is paid (`known` pays nothing). */
export const BUG_MARKS = {
  open: { name: 'Waiting to be read', pays: 0 },
  small: { name: 'Confirmed: small', short: 'Small', pays: 50, how: 'A typo, a wrong picture, something out of place.' },
  real: { name: 'Confirmed', short: 'Real', pays: 150, how: 'Something that does not work as it should.' },
  serious: { name: 'Confirmed: serious', short: 'Serious', pays: 400, how: 'It stops play, or loses something of yours.' },
  critical: { name: 'Confirmed: critical', short: 'Critical', pays: 1000, how: 'A way to get gold, gear or power for nothing, or to harm other players.' },
  known: { name: 'Known already', short: 'Known', pays: 0 },
  no: { name: 'Not a bug', short: 'Not a bug', pays: 0 },
};
export const BUG_IDS = Object.keys(BUG_MARKS);
export const bugPaid = (as) => (Object.hasOwn(BUG_MARKS, as) ? BUG_MARKS[as].pays : 0);
/** The price of the cheapest thing petals buy, to say what a reward is worth. */
export const cheapest = () => PETAL_SHOP.reduce((a, x) => (!a || x.price < a.price ? x : a), null);

const whole = (v) => Math.max(0, Math.min(1e9, Math.floor(Number(v) || 0)));
/** A wallet, cleaned. `free`: earned; `paid`: bought (kept apart, so a refund can be worked out); `own`: what was bought with them; `log`: the last changes; `refs`: what has been paid already. */
export function cleanPetals(w) {
  const o = w && typeof w === 'object' ? w : {};
  return {
    free: whole(o.free), paid: whole(o.paid),
    own: Array.isArray(o.own) ? [...new Set(o.own.filter((x) => typeof x === 'string'))].slice(0, 400) : [],
    log: Array.isArray(o.log) ? o.log.slice(-60) : [],
    bugs: whole(o.bugs), // confirmed bugs: the first gives the Bug Catcher title
  };
}
export const petalsIn = (w) => (w ? (w.free || 0) + (w.paid || 0) : 0);
