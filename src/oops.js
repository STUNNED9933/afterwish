// (2.110.2) When the game breaks for a player, it tells us what broke (net/oopsnote.js says what goes in a report, and what never does). Each fault goes once a visit, eight at most, and only from the live game; Settings has the switch.
import { cleanSay, cleanWhere, cleanOops, oopsKey } from './net/oopsnote.js';
export const OOPS = { most: 8 };
const browser = (ua) => (/Firefox\//.test(ua) ? 'firefox' : /Edg\//.test(ua) ? 'edge' : /Chrome\//.test(ua) ? 'chrome' : /Safari\//.test(ua) ? 'safari' : 'other');
/** `send(report)`: how it goes; `about()`: { v, spec, lv, map, mode, gfx }; `on()`: may it. Returns the function that takes an error. */
export function makeOops({ send, about, on, ua = '' }) {
  const seen = new Set();
  return (err, more = '') => {
    try {
      if (seen.size >= OOPS.most || !on()) return null;
      const where = cleanWhere((err && err.stack) || more); if (!where.length) return null;
      let a = {}; try { a = about() || {}; } catch { /* half made: what broke is enough */ }
      const o = cleanOops({ ...a, on: browser(ua), say: cleanSay(err && err.message !== undefined ? `${err.name || 'Error'}: ${err.message}` : err), where }); if (!o) return null;
      const k = oopsKey(o); if (seen.has(k)) return null; seen.add(k); send(o); return o;
    } catch { return null; } // a report must never be the thing that breaks
  };
}
