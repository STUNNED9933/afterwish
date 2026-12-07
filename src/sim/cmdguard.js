// Commands at the door (1.31.4). Every command, whoever sent it (your own keys, a friend in your room, a stranger
// on the server world), passes here before the world reads it. A command is turned away whole if anything in it
// could spoil the world it lands in:
//   - a number that isn't a real number (NaN, Infinity): one in a position or a price spreads to everything it touches
//   - a word that names part of the language itself ("__proto__", "constructor", "toString"...): used as a slot or
//     an id it would let a command write onto every object in the program
//   - a field of the wrong kind (a word where a number belongs, or the other way round)
//   - anything oversized or nested too deep to be a real command
// Found by the vandal bot in test/contract/soak.mjs, which keeps trying.

const NUMBERS = new Set(['x', 'z', 'index', 'n', 'i', 'depth', 'level', 'seen', 'stars', 'amount', 'max', 'pid', 'facing', 'now']);
const WORDS = new Set(['type', 'kind', 'spec', 'stat', 'cls', 'dir']); // (a slot or a destination may be a word or a number, by the command)
// what a command cannot do without (a walk with nowhere to go would put the hero nowhere)
const NEEDS = { move: ['x', 'z'], attackMove: ['x', 'z'] };
const MAX_TEXT = 200, MAX_ITEMS = 400, MAX_DEPTH = 4;
const proto = Object.prototype;

function fine(v, depth) {
  if (v === null || v === undefined || typeof v === 'boolean') return true;
  if (typeof v === 'number') return Number.isFinite(v);
  if (typeof v === 'string') return v.length <= MAX_TEXT && !(v in proto);
  if (typeof v !== 'object' || depth >= MAX_DEPTH) return false;
  if (Array.isArray(v)) return v.length <= MAX_ITEMS && v.every((x) => fine(x, depth + 1));
  const p = Object.getPrototypeOf(v);
  if (p !== proto && p !== null) return false; // (plain data only)
  const keys = Object.keys(v);
  if (keys.length > MAX_ITEMS) return false;
  for (const k of keys) if (k in proto || !fine(v[k], depth + 1)) return false;
  return true;
}

/** Whether a command is safe for the world to read. */
export function cleanCommand(c) {
  if (!c || typeof c !== 'object' || Array.isArray(c) || typeof c.type !== 'string') return false;
  if (!fine(c, 0)) return false;
  for (const k of NEEDS[c.type] || []) if (typeof c[k] !== 'number') return false;
  if ((typeof c.x === 'number') !== (typeof c.z === 'number')) return false; // (a place is both of its numbers, or neither)
  for (const k of Object.keys(c)) {
    const v = c[k];
    if (v === null || v === undefined) continue;
    if (NUMBERS.has(k) && typeof v !== 'number') return false;
    if (WORDS.has(k) && typeof v !== 'string') return false;
  }
  return true;
}
