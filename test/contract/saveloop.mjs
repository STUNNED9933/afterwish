// The save loop: what a player has must be what they find when they come back.
// A hero of each class at many levels does a great many things at once (every command a connected player may send,
// aimed at things they really have: bag places, item names, maps, quests, stats), then is saved, written to text, and
// read again. Everything saved must read back the same, and the hero built from it must have the same strength.
//   node test/contract/saveloop.mjs --seed 4 [--n 400] [--say]
import { World, CONFIG, MAPS, CLASSES, SPECS, TICK, badNumber } from './harness.mjs';
import { geared } from '../balance.mjs';
import { FRIEND_CMDS } from '../../src/net/cmds.js';
import { rollItem, SLOTS as GEAR, STAT_KEYS } from '../../src/sim/items.js';
import { QUESTS } from '../../src/sim/story.js';
import { readFileSync } from 'node:fs';

const FIELDS = (() => {
  const src = readFileSync(new URL('../../src/sim/world.js', import.meta.url), 'utf8'), out = {};
  for (const part of src.split(/(?:c\.type === '|case ')(?=[a-zA-Z0-9]+')/).slice(1)) {
    const m = part.match(/^([a-zA-Z0-9]+)'/); if (!m) continue;
    const body = part.slice(0, 1500).split(/\n\s*(?:else if|case |break;)/)[0];
    out[m[1]] = [...new Set([...(out[m[1]] || []), ...[...body.matchAll(/\bc\.([a-zA-Z]+)/g)].map((x) => x[1]).filter((k) => k !== 'type')])];
  }
  return out;
})();
const lcg = (seed) => { let s = (seed * 2654435761) >>> 0 || 1; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); };
const pick = (r, a) => a[Math.floor(r() * a.length)];
/** Every word the game's own data uses as a name: found in the hero and the tables, so a new system is tried the day it is added. */
const WORDS = (() => { const s = new Set(); for (const f of ['world.js', 'use.js', 'fishing.js', 'cosmetics.js', 'goods.js', 'kin.js', 'loom.js', 'cubes.js', 'apstats.js', 'hyper.js', 'keep.js']) { let t = ''; try { t = readFileSync(new URL('../../src/sim/' + f, import.meta.url), 'utf8'); } catch { continue; } for (const m of t.matchAll(/'([a-zA-Z][a-zA-Z0-9_]{1,18})'/g)) s.add(m[1]); } return [...s]; })();

/** What a thing is worth, in a list of [name, amount], to see what a command made out of nothing. */
export const wealth = (p) => ({ gold: p.gold || 0, scrap: p.scrap || 0, dust: p.dust || 0, tickets: p.tickets || 0, keys: p.keys || 0, bag: p.bag.length, essence: p.eternalEssence || 0, wishglass: p.wishglass || 0, exp: 0, level: p.level });

export const same = (a, b, path = '') => {
  if (a === b) return [];
  if (typeof a === 'number' && typeof b === 'number') return Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(a)) ? [] : [`${path}: ${a} came back ${b}`];
  if (!a || !b || typeof a !== 'object' || typeof b !== 'object') return [`${path}: ${JSON.stringify(a)?.slice(0, 90)} came back ${JSON.stringify(b)?.slice(0, 90)}`];
  const out = []; for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) out.push(...same(a[k], b[k], path ? path + '.' + k : k)); return out;
};

export function run({ seed = 1, n = 400, cls = null, level = null, say = false } = {}) {
  const r = lcg(seed); cls = cls || pick(r, Object.keys(CLASSES)); level = level || pick(r, [1, 6, 12, 22, 31, 45, 62, 80, 100, 121, 145, 170, 200]);
  const base = geared(cls, level, Math.min(6, 1 + Math.floor(r() * 6)));
  const rng = lcg(seed + 99);
  for (let i = 0; i < 24; i++) base.bag.push(rollItem(rng, Math.max(1, level - Math.floor(r() * 12)), { slot: pick(r, GEAR), cls: r() < 0.8 ? cls : pick(r, Object.keys(CLASSES)) }));
  Object.assign(base, { gold: 5e6, scrap: 50000, dust: 5000, tickets: 200, keys: 30, wishglass: 300, cubes: { red: 20, black: 20 }, eternalEssence: 500, skillShards: 50, visited: Object.keys(MAPS).slice(0, 40), quests: Object.fromEntries(Object.entries(QUESTS).filter(([, q]) => q.level <= level && r() < 0.7).map(([k]) => [k, { s: 'done' }])) });
  const w = new World({ seed, mode: 'explore', cls, save: base }), p0 = w.player; p0.gold = 5e6;
  const specs = Object.keys(SPECS).filter((s) => SPECS[s].cls === cls);
  if (level >= 30) { w.command({ type: 'chooseSpec', id: pick(r, specs) }); w.step(TICK); w.command({ type: 'autoTalents' }); w.step(TICK); }
  w.loadMap('town', null); w.step(TICK);
  const cmds = [...FRIEND_CMDS].filter((c) => !['move', 'travel', 'warp'].includes(c)), gains = {}, log = [];
  for (let i = 0; i < n; i++) {
    const p = w.player, c = { type: pick(r, cmds) };
    const ids = () => pick(r, [() => pick(r, Object.keys(QUESTS)), () => pick(r, specs), () => pick(r, WORDS), () => pick(r, WORDS), () => pick(r, WORDS), () => (pick(r, p.bag) || {}).id, () => (pick(r, p.bag) || {}).name, () => (pick(r, p.use || []) || {}).id])();
    for (const f of FIELDS[c.type] || []) {
      if (r() < 0.08) continue;
      if (['index', 'i'].includes(f)) c[f] = Math.floor(r() * Math.max(1, p.bag.length));
      else if (f === 'slot') c[f] = pick(r, [...GEAR, 'q', 'w', 'e', 'r', 'z', 'x', 'c', 0, 1, 2, 3]);
      else if (['tier', 'n', 'level', 'depth', 'stars', 'amount', 'startWave'].includes(f)) c[f] = pick(r, [0, 1, 1, 2, 3, 5, 10]);
      else if (f === 'stat') c[f] = pick(r, STAT_KEYS);
      else if (['on', 'yes', 'sure', 'all'].includes(f)) c[f] = r() < 0.5;
      else if (f === 'x' || f === 'z') c[f] = p[f] + (r() - 0.5) * 6;
      else c[f] = r() < 0.7 ? ids() : pick(r, [0, 1, 2, 3, true]);
    }
    const a = wealth(p); w.command(c); w.step(TICK); const b = wealth(w.player);
    for (const k in a) if (b[k] > a[k]) (gains[c.type] = gains[c.type] || {})[k] = Math.max(gains[c.type][k] || 0, b[k] - a[k]);
    if (say) log.push(JSON.stringify(c));
    w.events.length = 0;
    if (w.map.id !== 'town' || w.mode !== 'explore') { if (w.mode !== 'explore') break; w.loadMap('town', null); w.step(TICK); }
  }
  for (let i = 0; i < 90; i++) w.step(TICK);
  const s1 = JSON.parse(JSON.stringify(w.toSave())), w2 = new World({ seed: seed + 1, mode: 'explore', cls: s1.cls, save: JSON.parse(JSON.stringify(s1)) });
  w2.player.gold = w.player.gold;
  const s2 = JSON.parse(JSON.stringify(w2.toSave()));
  return { seed, cls, level, diff: same(s1, s2), stats: same(w.player.stats, w2.player.stats), bad: badNumber(w), gains, w, w2, s1, s2, log };
}

if (process.argv[1] && process.argv[1].endsWith('saveloop.mjs')) {
  const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
  const x = run({ seed: Number(arg('seed', 1)), n: Number(arg('n', 400)), say: process.argv.includes('--say') });
  console.log(x.cls, x.level, x.diff.slice(0, 20), 'stats:', x.stats.slice(0, 8), x.bad || ''); if (process.argv.includes('--say')) console.log(x.log.join('\n'));
}
