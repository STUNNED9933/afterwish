// (2.39.0) The bosses' own dances (sim/dance.js, sim/bossdances.js). Ko Ko, 24 Dec: "i would like bosses to get unique and cool attacks rather than
// the cookiecutter attacks", "worthy opponents without adding difficutly artificially". What every one of them promises a player:
import { World } from '../src/sim/world.js';
import { CONFIG } from '../src/config.js';
import { ENEMIES } from '../src/sim/defs.js';
import { DANCES } from '../src/sim/bossdances.js';
import { SHARED, danceLength } from '../src/sim/dance.js';
import { BOSS_CLIPS } from '../src/render/bossclips.js';
import { STUFF } from '../src/render/bossfx.js';
import { BOSS_SOUND } from '../src/audio.js';
import { existsSync } from 'node:fs';
import { geared } from './balance.mjs';
const T = CONFIG.TICK, SHOW = process.argv.includes('--show');
let pass = 0, fail = 0;
const ok = (n, c, d = '') => { if (c) pass++; else { fail++; console.log('FAIL', n, d); } };
const room = (type, D, seed = 5, still = true) => {
  const w = new World({ seed, mode: 'explore', cls: 'warrior', save: Object.assign(geared('warrior', 100, 5), { spec: 'berserker' }) });
  w.loadMap('greenwood', 'town'); for (let i = 0; i < 30; i++) w.step(T);
  const p = w.player; w.enemies = []; p.x = p.px = 0; p.z = p.pz = 0;
  const e = w.spawnEnemy(type, { x: 6, z: 1, level: 100 }); e.state = 'chase'; e.aggro = true; e.home = null; e.maxHp = e.hp = 1e12; e.ph = e.phase = D ? D.phase || 1 : 1; p.stats.maxHp = p.hp = 1e9;
  for (let i = 0; i < 3; i++) w.step(T); w.events.length = 0;
  return { w, p, e };
};

// 1. every boss has its own, and no two are alike
const names = new Map(), shapes = new Map(), titles = new Map();
const bosses = Object.entries(ENEMIES).filter(([, d]) => d.boss && !d.dummy).map(([k]) => k);
const without = bosses.filter((k) => !DANCES[k]);
if (SHOW) console.log('bosses with no dance:', without.join(' '));
for (const k of Object.keys(DANCES)) ok(`${k} is a boss there is`, !!ENEMIES[k]);
ok('every boss that fights with its hands dances', without.every((k) => ['unblinking'].includes(k) || !(ENEMIES[k].attacks || []).some((a) => a.name === 'combo1')), without.filter((k) => (ENEMIES[k].attacks || []).some((a) => a.name === 'combo1')).join(' '));
for (const [type, L] of Object.entries(DANCES)) {
  ok(`${type}: at least three`, L.length >= 3, String(L.length));
  ok(`${type}: one of them it keeps for later in the fight`, L.some((D) => D.phase > 1));
  ok(`${type}: two it can open with`, L.filter((D) => !D.phase || D.phase === 1).length >= 2);
  for (const D of L) {
    const id = `${type}:${D.name}`, B = D.beats.slice().sort((a, b) => a.t - b.t), blows = B.filter((b) => b.blow);
    ok(`${id} has a title of its own`, D.title && !titles.has(D.title), `${D.title} (${titles.get(D.title)})`); titles.set(D.title, id);
    ok(`${id}: a name no other has`, !names.has(D.name) || SHOW, `${names.get(D.name)}`); names.set(D.name, id);
    const sig = blows.map((b) => `${b.blow.shape}${b.blow.n || 1}${(b.blow.from || 'b')[0]}@${b.t.toFixed(1)}`).join(' ');
    ok(`${id}: a string no other boss has`, !shapes.has(sig), `the same as ${shapes.get(sig)}`); shapes.set(sig, id);
    ok(`${id}: no shared move's name`, !SHARED.has(D.name));
    ok(`${id}: its first blow is shown for 0.7 s`, blows[0].tell >= 0.7, String(blows[0].tell));
    ok(`${id}: every blow is shown for 0.32 s`, blows.every((b) => b.tell >= 0.32), blows.filter((b) => b.tell < 0.32).map((b) => b.t).join(' '));
    ok(`${id}: it leaves an opening of 1.2 s`, (D.rest || 1.6) >= 1.2);
    ok(`${id}: it can be watched through (under 9 s)`, danceLength(D) <= 9, danceLength(D).toFixed(1));
    ok(`${id}: beats are in order`, D.beats.every((b, i) => !i || b.t >= D.beats[i - 1].t - 0.001));
    ok(`${id}: its stuff is drawn and heard`, !!STUFF[D.fx] && !!BOSS_SOUND[D.fx], D.fx);
    ok(`${id}: its body has every move`, D.beats.every((b) => !b.clip || BOSS_CLIPS[b.clip]), D.beats.filter((b) => b.clip && !BOSS_CLIPS[b.clip]).map((b) => b.clip).join(' '));
    ok(`${id}: a leap is seen coming (0.4 s)`, D.beats.every((b) => !b.step || b.step.to !== 'on' || b.tell >= 0.55), '');
    if (D.beats.some((b) => b.blow && b.blow.shape === 'still')) ok(`${id}: what cannot be seen is said (be still)`, !!D.do);
  }
}
for (const [k, S] of Object.entries(BOSS_SOUND)) for (const L of [S.cut, S.land, S.run]) for (const c of L) ok(`sound ${k}: ${c}`, existsSync(new URL(`../assets/sfx/${c}.mp3`, import.meta.url)));

// 2. each plays through, all of it lands, nothing is left behind, and there is always somewhere to be
const worst = [];
for (const [type, L] of Object.entries(DANCES)) for (const D of L) {
  const id = `${type}:${D.name}`, { w, p, e } = room(type, D);
  w.startDance(e, D);
  let t = 0, blows = 0, err = null, tight = 9;
  const seen = new Set();
  try {
    while ((e.state === 'dance' || (w.blows && w.blows.length)) && t < 20) {
      w.step(T); t += T; p.hp = 1e9; e.hp = 1e12;
      for (const ev of w.events) if (ev.type === 'danceBlow') blows++;
      w.events.length = 0;
      // the red ones about to land together: how far to the nearest ground none of them reaches, against how far a hero can walk in what is left
      const red = (w.blows || []).filter((g) => !g.done && !g.moving && !g.follows && g.tele && !g.B.parry && !['wave', 'sweep', 'still'].includes(g.B.shape));
      for (const g of red) {
        if (seen.has(g) || g.dur - g.t > g.lock) continue; // (measured as it stops following)
        const set = red.filter((o) => Math.abs(o.dur - o.t - (g.dur - g.t)) < 0.08); for (const o of set) seen.add(o);
        if (!set.some((o) => w.inBlow(o, p))) continue;
        let best = 99; for (let r = 0.4; r <= 14 && best > 90; r += 0.4) for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2, x = p.x + Math.cos(a) * r, z = p.z + Math.sin(a) * r; if (!set.some((o) => w.inBlow(o, { x, z, radius: 0.4 }))) { best = r; break; } }
        // what follows you is walked out of from when it stops; what is fixed, from when it was shown (after a third of a second's thought)
        const moves = g.from === 'hero' || (g.from === 'boss' && !g.B.steady && g.B.shape !== 'circle' && g.B.shape !== 'ring');
        const time = moves ? Math.max(g.lock, 0) : Math.max(0, g.tell - 0.3), need = best / Math.max(0.05, time);
        if (tight === 9 || need > tight.need) tight = { need, best, time, shape: g.B.shape, t: e.dance ? e.dance.t : t };
      }
    }
  } catch (x) { err = x.stack.split('\n').slice(0, 3).join(' '); }
  const want = D.beats.reduce((n, b) => n + (b.blow ? (b.blow.n || 1) * (1 + (b.echo ? b.echo.n || 1 : 0)) : 0), 0);
  ok(`${id} plays through`, !err && t < 19.9, err || t.toFixed(1));
  ok(`${id}: every blow of it lands`, blows === want, `${blows} of ${want}`);
  ok(`${id}: nothing is left on the ground`, !w.telegraphs.some((q) => q.dance));
  if (tight !== 9) worst.push({ id, ...tight });
}
worst.sort((a, b) => b.need - a.need);
if (SHOW) for (const q of worst.slice(0, 40)) console.log(q.id.padEnd(30), q.shape, `at ${q.t.toFixed(2)}`, `${q.best.toFixed(1)} m in ${q.time.toFixed(2)} s: ${q.need.toFixed(1)} m/s`);
ok('every red blow can be walked out of (7.6 m a second at the most; a dash is never the only answer)', worst.every((q) => q.need <= 7.65), worst.filter((q) => q.need > 7.65).map((q) => `${q.id}@${q.t.toFixed(2)} ${q.need.toFixed(1)}`).join(', '));

// 3. the same seed, the same fight; and it uses them
for (const type of ['boss', 'regent', 'clockless']) {
  const run = () => { const { w, p, e } = room(type, null, 9); let s = ''; const danced = new Set(); for (let i = 0; i < 60 * 40; i++) { w.step(T); p.hp = 1e9; e.hp = 1e12; for (const ev of w.events) if (ev.type === 'danceStart') danced.add(ev.name); w.events.length = 0; if (i % 60 === 0) s += `${e.x.toFixed(4)},${e.z.toFixed(4)},${e.state};`; } return [s, danced.size]; };
  const [a, n] = run(), [b] = run();
  ok(`${type}: the same seed plays the same`, a === b); ok(`${type}: it dances in a fight`, n >= 2, String(n));
}
// 4. turned aside, all of it: thrown open for longer
{
  const D = DANCES.boss[0], { w, p, e } = room('boss', D); w.startDance(e, D);
  // (its guard is kept from breaking first: that is an opening of its own)
  let open = 0, ans = false;
  for (let i = 0; i < 60 * 9 && !open; i++) {
    for (const g of w.blows || []) if (!g.done && !g.moving && g.B.parry && g.dur - g.t < 0.09 && w.inBlow(g, p)) { p.cd && (p.cd.parry = 0); p.parryCd = 0; w.command({ type: 'parry' }); }
    e.posture = 0; w.step(T); p.hp = 1e9; for (const ev of w.events) if (ev.type === 'danceOpen') { open = ev.secs; ans = ev.answered; } w.events.length = 0;
  }
  ok('a string answered in full throws it open', ans && open > (D.rest || 1.6) + 1.5, `${open} ${ans}`);
}
// 5. broken off, it takes what had not landed with it
{ const D = DANCES.boss[0], { w, e } = room('boss', D); w.startDance(e, D); for (let i = 0; i < 40; i++) w.step(T); w.endDance(e, true); ok('broken off, nothing of it is left', !w.telegraphs.some((q) => q.dance) && !(w.blows || []).some((g) => !g.own)); }
// 6. online, a friend is judged by the ground on their own screen: 0.2 s away, they step out (or stop) just in time there, and it arrives here late
{
  const far = (beat, act, lagT = 12) => {
    const w = new World({ seed: 37, mode: 'explore', save: Object.assign(geared('warrior', 100, 5), { spec: 'berserker' }) });
    w.travelHook = () => {}; w.loadMap('greenwood', 'town'); w.enemies = [];
    const me = w.heroes[0], p = me.player, pid = me.pid || 0; p.x = p.px = 0; p.z = p.pz = 0;
    const e = w.spawnEnemy('boss', { x: 9, z: 0, level: 100 }); e.home = null; e.aggro = true; e.maxHp = e.hp = 1e12; p.stats.maxHp = p.hp = 1e9;
    const D = { name: 'probe', title: 'probe', rest: 5, fx: 'iron', beats: [{ t: 2, tell: 1.2, lock: 1.2, blow: beat }] };
    for (let i = 0; i < 8; i++) { w.command({ type: 'stop', pid, seen: w.ticks - lagT }); w.step(T); }
    w.startDance(e, D); let hurt = 0;
    for (let i = 0; i < 190; i++) { const at = e.dance ? e.dance.t : 9; act(w, p, pid, at, w.ticks - lagT); const hp = p.hp; w.step(T); if (p.hp < hp) hurt++; p.hp = 1e9; w.events.length = 0; }
    return hurt;
  };
  const disc = { shape: 'circle', radius: 3, from: 'hero' };
  // (their feet start 0.36 s before it lands on this clock, and 3.2 m at 7 m a second takes 0.45 s: out of it 0.1 s after it lands here, in time there)
  const once = (when, cmd) => { let done = false; return (w, p, pid, at, seen) => { if (!done && at >= when) { done = true; w.command({ ...cmd, pid, seen }); } }; };
  ok('online: walked out of it in time on your own screen, it misses', far(disc, once(1.66, { type: 'move', x: 0, z: 8 })) === 0);
  ok('online: standing in it, it lands', far(disc, () => {}) === 1);
  ok('online: walking out far too late, it lands', far(disc, once(1.98, { type: 'move', x: 0, z: 8 })) === 1);
  const run = (stopAt) => { let i = 0, stopped = false; return (w, p, pid, at, seen) => { if (at >= stopAt) { if (!stopped) { stopped = true; w.command({ type: 'stop', pid, seen }); } } else if (i++ % 20 === 0) w.command({ type: 'move', x: 0, z: Math.floor(i / 20) % 2 ? 9 : -9, pid, seen }); }; };
  ok('online: stopped in time on your own screen, "be still" passes over', far({ shape: 'still' }, run(2.1)) === 0);
  ok('online: still running, it finds you', far({ shape: 'still' }, run(99)) === 1);
}
console.log(`boss dances: ${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
