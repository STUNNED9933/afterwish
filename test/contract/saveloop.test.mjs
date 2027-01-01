// (2.77.1) What you have is what you find when you come back (saveloop.mjs), and a fight never touches what is not a fight's to touch.
// Why the second: sim/weave.js kept its own note in p.woven, which is where the Loom keeps the threads you have woven. One E in
// the middle of a skill took them all off, and the save kept it so. Any two systems that pick the same name are caught here.
import { run, same } from './saveloop.mjs';
import { World, CLASSES, SPECS, TICK } from './harness.mjs';
import { geared } from '../balance.mjs';
import { rollThread } from '../../src/sim/loom.js';
let pass = 0, fail = 0; const ok = (c, n, x = '') => { if (c) pass++; else { fail++; console.log('FAIL ' + n + '  ' + x); } };
const warn = console.warn; console.warn = () => {};
const long = process.env.SOAK === 'long';
for (let seed = 1; seed <= (long ? 200 : 26); seed++) {
  const x = run({ seed, n: 500 }), lost = x.diff.filter((d) => !/^(ranks\.(fifth|lib)|job\b)/.test(d)); // (a fifth job's skill always works at full rank; `job` is worked out from the quests on loading)
  ok(!lost.length && !x.bad, `seed ${seed} (${x.cls} ${x.level}): saved and read back the same`, [x.bad, ...lost.slice(0, 5)].filter(Boolean).join(' | '));
}
let sd = 11; const r = () => ((sd = (sd * 1664525 + 1013904223) >>> 0) / 4294967296), pick = (a) => a[Math.floor(r() * a.length)];
const KEYS = ['q', 'w', 'e', 'r', 'z', 'x', 'c', 'd', 'f', 'a', 's', 'b1', 'b2', 'b3', 'en1', 'en2', 't', 'fifth', 'lib'];
// what a fight may change: what it pays, what it counts
const PAID = /^(exp|expBank|level|gold|scrap|dust|tickets|keys|dps|bossDps|festival|misc|use|bank|codex|thieves|bag|streak|skillPoints|ap|hyper|milestones|fish|tut|struckDry|struck|skillShards|cacheTokens|eternalEssence|visited|quests|merchantCd|merchantId|bossKills|fieldKills|fieldWait|feat|skein|threads\.[4-9]|threadN)\b/;
for (const lv of long ? [12, 31, 45, 75, 100, 200] : [45, 200]) for (const [spec, S] of Object.entries(SPECS)) {
  if (!CLASSES[S.cls]) continue;
  const s = geared(S.cls, lv, 5); s.threads = [1, 2, 3, 4].map((i) => rollThread(r, i, { floor: 3 })); s.threadN = 4; s.woven = { q: [1], w: [2], e: [3], r: [4] };
  const w = new World({ seed: 5, mode: 'explore', cls: S.cls, save: s, castTimes: true });
  for (const c of [{ type: 'chooseSpec', id: spec }, { type: 'autoTalents' }, { type: 'apAuto' }]) { w.command(c); w.step(TICK); }
  w.loadMap(lv < 60 ? 'keep' : 'spire', null); for (let i = 0; i < 60; i++) w.step(TICK);
  const a = JSON.parse(JSON.stringify(w.toSave()));
  for (let i = 0; i < 60 * 15; i++) {
    const p = w.player; p.hp = p.stats.maxHp; p.mp = 9999;
    if (i % 9 === 0) {
      let e = null, d = 1e9; for (const q of w.enemies) { const k = (q.x - p.x) ** 2 + (q.z - p.z) ** 2; if (!q.dead && k < d) { d = k; e = q; } }
      const k = r(); if (k < 0.15 && e) w.command({ type: 'attack', id: e.id }); else if (k < 0.22) w.command({ type: 'parry' }); else if (k < 0.28) w.command({ type: 'castUp' }); else w.command({ type: 'cast', sure: true, slot: pick(KEYS), x: e ? e.x : p.x + 2, z: e ? e.z : p.z });
      for (const q in p.cd) if (r() < 0.3) p.cd[q] = 0;
    }
    w.step(TICK); w.events.length = 0;
  }
  const odd = same(a, JSON.parse(JSON.stringify(w.toSave()))).filter((d) => !PAID.test(d));
  ok(!odd.length, `${spec} ${lv}: fifteen seconds of fighting changed nothing else`, odd.slice(0, 5).join(' | '));
}
console.warn = warn;
console.log(`saveloop: ${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
