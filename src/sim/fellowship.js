// Fellowship (1.9.15): your other heroes make this one stronger. For every 25 levels another class on the account
// has reached (Beyond levels count), this hero gets +1% attack and +1% health, up to +8% from each class (level
// 200). Three other classes at 200: +24%. Never in the Weekly Echo. Like Mastery, the account's other classes are
// read from outside: this browser's saves offline (main.js), the account's characters online (net/shards.js).
import { CONFIG } from '../config.js';
export const FELLOW = { per: 25, pct: 0.01, max: 0.08, classes: ['warrior', 'archer', 'rogue', 'mage', ...(CONFIG.MENDER ? ['mender'] : [])] };

/** A class's level as Fellowship counts it: its level, and its Beyond levels past 100. */
export const fellowLevel = (sv) => (sv ? Math.max(1, Math.floor(Number(sv.level) || 1)) + ((sv.level || 0) >= 100 ? Math.max(0, Math.floor(Number(sv.beyond) || 0)) : 0) : 0);

/** The bonus (a fraction: 0.05 is +5%) this class gets from the account's others. */
export function fellowshipBonus(fellows, cls) {
  let t = 0;
  if (fellows) for (const c of FELLOW.classes) if (c !== cls) t += Math.min(FELLOW.max, Math.floor((Number(fellows[c]) || 0) / FELLOW.per) * FELLOW.pct);
  return Math.round(t * 100) / 100;
}

/** Only real classes and sane levels (what a browser sends a server is not trusted). */
export function cleanFellows(v) {
  const out = {};
  if (v && typeof v === 'object') for (const c of FELLOW.classes) if (Number.isFinite(Number(v[c]))) out[c] = Math.max(0, Math.min(200, Math.floor(Number(v[c]))));
  return out;
}
