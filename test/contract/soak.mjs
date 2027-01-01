// The soak run: bots that press things at random, for minutes of game time, on every map. Seeded, so a failure
// names the seed and the last commands and can be played again exactly:
//   node test/contract/soak.mjs --seed 17 --map fen [--hostile]
// Two kinds of bot:
//   a player   moves, attacks, casts everything (held and tapped), parries, dodges, drinks, walks through portals;
//   a vandal   sends every command a connected player is allowed to send, with nonsense in it (missing fields, NaN,
//              huge numbers, wrong types). On the server world these arrive from strangers; one must never be able
//              to break a world for the others in it.
// After every second of game time the whole world is checked: nothing threw, no broken number anywhere, the hero
// is somewhere real, and nothing piles up without end.
import { World, CONFIG, MAPS, CLASSES, SPECS, FORMS, TICK, SLOTS, lateSave, badNumber } from './harness.mjs';
import { FRIEND_CMDS } from '../../src/net/cmds.js';
import { readFileSync } from 'node:fs';

// Which fields each command reads, taken from the world's own code (so the vandal aims at what is really there:
// a wrong value in a field the command uses, not just noise in fields it ignores).
const FIELDS = (() => {
  const src = readFileSync(new URL('../../src/sim/world.js', import.meta.url), 'utf8');
  const out = {};
  const parts = src.split(/(?:c\.type === '|case ')(?=[a-zA-Z0-9]+')/);
  for (const part of parts.slice(1)) {
    const m = part.match(/^([a-zA-Z0-9]+)'/);
    if (!m) continue;
    const body = part.slice(0, 1500).split(/\n\s*(?:else if|case |break;)/)[0];
    const f = new Set([...body.matchAll(/\bc\.([a-zA-Z]+)/g)].map((x) => x[1]).filter((k) => k !== 'type'));
    out[m[1]] = [...new Set([...(out[m[1]] || []), ...f])];
  }
  return out;
})();
// values of the right kind and the wrong size: what gets past the door (sim/cmdguard.js) and must still do no harm
const NUMS = [-1, 0, 1, 2, 3, 0.5, -0.5, 7, 40, 1e9, -1e9, 1e15, -1e15, 1e-9, 2 ** 31, 2 ** 53];
const STRS = ['', 'x', 'q', 'w', 'e', 'r', 'd', 'f', 'weapon', 'helm', 'chest', 'boots', 'ring', 'town', 'fen', 'deep6', 'wishkeep', 'warrior', 'mage', 'berserker', 'leymage', 'hp', 'might', 'boss3', 'gold', 'all', '0', '-1', 'null', 'a'.repeat(190)];
const NUMBER_FIELDS = new Set(['x', 'z', 'index', 'n', 'i', 'depth', 'level', 'seen', 'stars', 'amount', 'max', 'facing', 'now']);
const WORD_FIELDS = new Set(['kind', 'spec', 'stat', 'cls', 'dir']);

const lcg = (seed) => { let s = (seed * 2654435761) >>> 0 || 1; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); };
const pick = (r, a) => a[Math.floor(r() * a.length)];
const JUNK = [undefined, null, NaN, Infinity, -Infinity, -1, 0, 1e9, -1e9, 0.5, '', 'x', '__proto__', 'constructor', {}, [], true, 'q', 'weapon', 'town', 3];

export function soak({ seed = 1, map = null, seconds = 60, hostile = false, cls = null } = {}) {
  const r = lcg(seed);
  cls = cls || pick(r, Object.keys(CLASSES));
  const specs = Object.keys(SPECS).filter((s) => SPECS[s].cls === cls);
  const spec = r() < 0.85 ? pick(r, specs) : null;
  map = map || pick(r, Object.keys(MAPS));
  const last = []; let tick = 0, w, p;
  const say = [console.warn, console.error];
  if (hostile) console.warn = console.error = () => {}; // (the door and the shared-world guard say what they turn away; a vandal is turned away all day)
  const send = (c) => { last.push(c); if (last.length > 25) last.shift(); w.command(c); };
  const info = () => ({ seed, map, cls, spec, hostile, tick, last: last.map((c) => JSON.stringify(c, (k, v) => (typeof v === 'number' && !Number.isFinite(v) ? String(v) : v))).join(' ') });
  try {
    w = new World({ seed, mode: 'explore', cls, save: lateSave(cls) });
    p = w.player;
    for (let i = 0; i < 200; i++) for (const k of SLOTS) if (p.skillPoints > 0) w.command({ type: 'rankUp', slot: k });
    w.step(TICK);
    if (spec) { w.command({ type: 'chooseSpec', id: spec }); w.step(TICK); w.command({ type: 'autoTalents' }); w.step(TICK); }
    w.loadMap(map, null);
    const n = Math.round(seconds / TICK);
    const cmds = [...FRIEND_CMDS];
    for (tick = 0; tick < n; tick++) {
      if (hostile && r() < 0.2) {
        // a vandal: any allowed command, each field nonsense or (now and then) something plausible
        const c = { type: pick(r, cmds) };
        // half the time: the fields this command really reads, each of the right kind but any size or meaning
        if (r() < 0.5) {
          for (const f of FIELDS[c.type] || []) {
            if (r() < 0.15) continue; // (or left out)
            c[f] = NUMBER_FIELDS.has(f) ? pick(r, NUMS) : WORD_FIELDS.has(f) ? pick(r, STRS) : pick(r, [pick(r, NUMS), pick(r, STRS), true, false, null, [pick(r, NUMS), pick(r, STRS)], { a: pick(r, NUMS) }, [], {}]);
          }
          if ((c.type === 'move' || c.type === 'attackMove' || r() < 0.2) && r() < 0.8) { c.x = p.x + (r() - 0.5) * 30; c.z = p.z + (r() - 0.5) * 30; }
        } else {
          // the other half: plain nonsense in any field (which the door should turn away)
          for (const f of ['x', 'z', 'id', 'slot', 'index', 'to', 'spec', 'n', 'i', 'kind', 'on', 'tier', 'depth', 'item', 'from', 'text', 'pid', 'key', 'what', 'hold', 'amount', 'stat', 'perk', 'name']) if (r() < 0.35) c[f] = pick(r, JUNK);
          if (r() < 0.3) { c.x = p.x + (r() - 0.5) * 20; c.z = p.z + (r() - 0.5) * 20; }
        }
        send(c);
      }
      if (tick % 12 === 0) {
        // a player
        let near = null, nd = 1e9;
        for (const e of w.enemies) { if (e.dead) continue; const d = Math.hypot(e.x - p.x, e.z - p.z); if (d < nd) { nd = d; near = e; } }
        const at = near && r() < 0.8 ? { x: near.x, z: near.z } : { x: p.x + (r() - 0.5) * 24, z: p.z + (r() - 0.5) * 24 };
        const a = r();
        if (a < 0.22 && near) send({ type: 'attack', id: near.id });
        else if (a < 0.40) send({ type: 'move', x: at.x, z: at.z });
        else if (a < 0.74) send({ type: 'cast', sure: true, slot: pick(r, ['q', 'w', 'e', 'r', 'q', 'w', 'r', 'd', 'f']), x: at.x, z: at.z, ...(r() < 0.3 ? { hold: true } : {}) });
        else if (a < 0.80) send({ type: 'castUp' });
        else if (a < 0.86) send({ type: 'parry' });
        else if (a < 0.90) send({ type: 'dodge', x: at.x, z: at.z });
        else if (a < 0.93) send({ type: 'potion' });
        else if (a < 0.95) send({ type: 'stop' });
        else if (a < 0.97) send({ type: 'attackMove', x: at.x, z: at.z });
        else if (a < 0.985 && w.map && w.map.portals && w.map.portals.length) send({ type: 'travel', to: pick(r, w.map.portals).to });
        else if (FORMS[p.spec] && !p.form && r() < 0.5) w.enterForm(p.spec);
        if (p.hold && r() < 0.5) send({ type: 'aim', x: at.x, z: at.z });
      }
      w.step(TICK);
      w.events.length = 0;
      // nothing a command carries may reach the language's own shared objects (it would spoil every world at once)
      for (const k in {}) { const v = Object.prototype[k]; delete Object.prototype[k]; return { ok: false, why: `a command wrote "${k}" (${typeof v}) onto every object in the program (prototype pollution)`, ...info() }; }
      if (w.gameOver) break;
      if (tick % 60 === 59) {
        const bad = badNumber(w);
        if (bad || !Number.isFinite(p.x)) [console.warn, console.error] = say;
        if (bad) return { ok: false, why: `a broken number: ${bad}`, ...info() };
        if (!Number.isFinite(p.x) || !Number.isFinite(p.z)) return { ok: false, why: `the hero is nowhere (${p.x}, ${p.z})`, ...info() };
        if (w.radius && Math.hypot(p.x, p.z) > w.radius * 3 + 200) return { ok: false, why: `the hero is far outside the map (${p.x.toFixed(0)}, ${p.z.toFixed(0)}; the map's radius is ${w.radius})`, ...info() };
        for (const k of Object.keys(w)) if (Array.isArray(w[k]) && w[k].length > 5000) return { ok: false, why: `world.${k} has piled up to ${w[k].length}`, ...info() };
      }
    }
  } catch (x) {
    [console.warn, console.error] = say;
    return { ok: false, why: `threw: ${x && x.stack ? x.stack.split('\n').slice(0, 4).join(' | ') : x}`, ...info() };
  }
  [console.warn, console.error] = say;
  return { ok: true, ...info() };
}

if (process.argv[1] && process.argv[1].endsWith('soak.mjs')) {
  const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
  const r = soak({ seed: Number(arg('seed', 1)), map: arg('map', null), seconds: Number(arg('seconds', 60)), hostile: process.argv.includes('--hostile'), cls: arg('cls', null) });
  console.log(r.ok ? `ok: ${r.cls}/${r.spec} on ${r.map}, ${r.tick} ticks` : `FAILED at tick ${r.tick} (${r.cls}/${r.spec} on ${r.map}): ${r.why}\n  last commands: ${r.last}`);
  process.exit(r.ok ? 0 : 1);
}
