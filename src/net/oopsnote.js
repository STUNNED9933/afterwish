// (2.110.2) What an error report holds, made the same by the game (src/oops.js) and by the server (game-server/oops.mjs), which believes nothing it is sent.
// Ko Ko, 31 December 2026, asked whether the game may send an anonymous note when it breaks for a player: "yes sure". Anonymous means just that: what broke and where in the game's own code, the version, and the class, level and map.
// Never a name, an account, an address, a chat line or anything typed: text between quotes goes unless it is a plain word of code, and so do addresses, long numbers and anything that isn't plain letters.
const word = /^[\w$.#-]{1,32}$/;
/** One line of an error, with nothing of a player in it. */
export function cleanSay(s) {
  return String(s == null ? '' : s).slice(0, 600).replace(/[\r\n\t]+/g, ' ').replace(/\S+@\S+/g, '~').replace(/\b(?:https?|wss?|file|blob|data):\S*/gi, '~')
    .replace(/(["'`])(.*?)\1/g, (_, q, t) => (word.test(t) ? `'${t}'` : "'~'")).replace(/\d{6,}/g, '~').replace(/[^\x20-\x7e]/g, '').replace(/\s+/g, ' ').trim().slice(0, 160);
}
const FILE = /(?:^|[/\\(@\s])((?:game|lacuna)\.js|[\w-]+\.m?js)(?:\?[^:\s)]*)?:(\d{1,7}):(\d{1,8})/;
/** Where it broke: the first five places in the game's own code, as `name game.js:12:3456`. Nothing at all when none of it is ours (a browser extension's fault, say). */
export function cleanWhere(stack, own = /^(game|lacuna)\.js$/) {
  const out = [];
  for (const l of String(stack || '').slice(0, 6000).split('\n')) {
    if (/(?:chrome|moz|safari-web)-extension:/i.test(l)) continue;
    const m = FILE.exec(l); if (!m || !own.test(m[1])) continue;
    const f = /^\s*at (?:async )?(?:new )?([\w$.<>]+)[ (]/.exec(l) || /^\s*([\w$.<>/]+)@/.exec(l);
    out.push(`${f && !/[:/]/.test(f[1]) ? f[1].slice(0, 40) : '?'} ${m[1]}:${+m[2]}:${+m[3]}`);
    if (out.length === 5) break;
  }
  return out;
}
const id = (v) => (typeof v === 'string' && /^[\w-]{1,24}$/.test(v) ? v : '');
/** A whole report, cleaned; null when there is nothing in it to go by. */
export function cleanOops(raw, own) {
  if (!raw || typeof raw !== 'object') return null;
  const say = cleanSay(raw.say), where = Array.isArray(raw.where) ? raw.where.slice(0, 5).map((x) => String(x).slice(0, 90)).filter((x) => (own || /^[\w$.<>?]{1,40} (game|lacuna)\.js:\d{1,7}:\d{1,8}$/).test(x)) : [];
  if (!say || !where.length) return null;
  const lv = Math.floor(Number(raw.lv));
  return { v: /^\d{1,3}\.\d{1,4}\.\d{1,4}$/.test(raw.v || '') ? raw.v : '?', say, where, spec: id(raw.spec), lv: lv > 0 && lv <= 999 ? lv : 0, map: id(raw.map), mode: id(raw.mode), on: ['chrome', 'firefox', 'safari', 'edge', 'other', 'server'].includes(raw.on) ? raw.on : 'other', gfx: id(raw.gfx) };
}
/** Two reports are the same fault when they say the same thing in the same place in the same version. */
export const oopsKey = (o) => `${o.v}|${o.say}|${o.where.slice(0, 2).join('|')}`;
