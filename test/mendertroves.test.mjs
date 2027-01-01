// (2.78.4) The Mender's three collections (sim/mendertroves.js), won the way each says, and nothing left behind.
import './helpers/mender.mjs';
import './helpers/legacy-skills.mjs';
import { World } from '../src/sim/world.js';
import { CONFIG } from '../src/config.js';
import { TROVES, cleanTroves, TROVE_SPECS } from '../src/sim/troves.js';
import { M_WAYS } from '../src/sim/mendertroves.js';
import { trovePrompt, troveTip, troveWords } from '../src/ui/troves.js';
let pass = 0, fail = 0; const ok = (c, n, x = '') => { if (c) pass++; else { fail++; console.log('FAIL ' + n + '  ' + x); } };
const T = CONFIG.TICK, HP = 1e12;
function setup(spec, spots = []) {
  const w = new World({ seed: 5, mode: 'explore', cls: 'mender', save: { v: 2, level: 120 } }), p = w.player;
  w.command({ type: 'chooseSpec', id: spec }); for (let i = 0; i < 4; i++) w.step(T);
  w.goMap('greenwood'); for (let i = 0; i < 20; i++) w.step(T); w.enemies.length = 0; w.obstacles = []; w.happening = null; p.autoAttack = false; p.facing = 0;
  const foes = spots.map(([dx, dz]) => { const e = w.spawnEnemy('grunt', { x: p.x + dx, z: p.z + dz, level: p.level }); e.x = e.px = p.x + dx; e.z = e.pz = p.z + dz; e.maxHp = e.hp = HP; e.state = 'recover'; e.t = 1e9; return e; });
  const all = [], run = (s, each) => { for (let i = 0; i < Math.round(s / T); i++) { each && each(); w.step(T); all.push(...w.events); w.events.length = 0; p.hp = p.stats.maxHp; for (const e of foes) if (!e.dead) { e.state = 'recover'; e.t = 1e9; } } };
  const press = (slot, x, z) => { p.cd[slot] = 0; p.mp = p.stats.maxMp; w.command({ type: 'cast', sure: true, slot, x, z, free: true }); run(T); };
  return { w, p, foes, all, run, press, got: () => w.troveState(p)[spec].got, tr: (what) => all.filter((e) => e.type === 'trove' && e.what === what) };
}
const said = (w) => { const P = trovePrompt(w, (k) => k); return P && !/undefined|NaN/.test(P.html + P.steps.join()); };
ok(TROVE_SPECS.length === 14 && ['whalesinger', 'soulstitcher', 'dawnwing'].every((s) => TROVES[s].items.length === 8 && TROVES[s].items.map((I) => I.rarity).join() === '0,0,1,1,2,2,3,4'), 'three more, eight things each');
for (const s of ['whalesinger', 'soulstitcher', 'dawnwing']) { const ev = { spec: s, id: TROVES[s].items[0].id, kind: TROVES[s].method, rarity: 0, what: 'coming' }; ok(!/undefined/.test(JSON.stringify(troveWords(ev, null)) + troveTip(ev, (k) => k)) && troveTip(ev, (k) => k), `${s}: it says what has come, and what to do`); }
{ // a save from before them has theirs made, and keeps what it had
  const A = setup('dawnwing'), S = A.w.shopOf(A.p), old = cleanTroves(null); for (const s of ['whalesinger', 'soulstitcher', 'dawnwing']) delete old[s]; old.berserker.got.oldtusk = 2; S.troves = old;
  ok(A.w.troveState(A.p).dawnwing && A.w.troveState(A.p).berserker.got.oldtusk === 2, 'an account from before has all it had, and the new ones beside it');
}
{ // the calf: only while it lies between the two of them
  const A = setup('whalesinger'); A.run(1); const on = A.w.troveStart('whalesinger', 'winterclam'); ok(on && on.need === 4 && said(A.w), 'a calf surfaces', JSON.stringify(on));
  const put = (k) => () => { const p = A.p, W = p.whale; if (W) { W.x = p.x + (on.x - p.x) * k; W.z = p.z + (on.z - p.z) * k; } };
  A.run(3, put(0.5)); ok(on.n === 0, 'the whale on this side of it: it hears only one of them', on.n);
  A.run(2, put(1.8)); ok(on.n >= 1 && on.n < 4, 'between them, it listens', on.n); const n = on.n; A.run(2, put(0.4)); ok(on.n === n, 'and what it has heard it keeps', on.n);
  A.run(4, put(1.8)); ok(A.got().winterclam === 1 && !A.w.troveOn && A.tr('found').length === 1, 'then it leaves its shell');
}
{ // the scraps: every carrier sewn at once, and none of them can fall before
  const A = setup('soulstitcher', [[4, 0], [5, 2], [5, -2], [6, 0]]), on = A.w.troveStart('soulstitcher', 'sailcloth'); ok(on && on.ids.length === 3 && said(A.w), 'three enemies carry a scrap', on && on.ids.length);
  const C = on.ids.map((id) => A.foes.find((e) => e.id === id)); for (const e of C) { e.hp = 5; A.w.as(A.w.cur, () => A.w.hitEnemy(e, 1e6, { source: 'basic', raw: true })); } ok(C.every((e) => !e.dead), 'a blow does not kill one that holds a scrap');
  for (const e of C) e.sewT = 0; A.run(0.1); C[0].hp = C[1].hp = C[2].hp = HP;
  A.w.as(A.w.cur, () => { A.w.sew(C[0]); A.w.sew(C[1]); }); A.run(0.1); ok(on.n === 2 && A.w.troveOn, 'two of three: not yet', on.n);
  A.w.as(A.w.cur, () => A.w.sew(C[2])); A.run(0.1); ok(A.got().sailcloth === 1 && !A.w.troveOn, 'all three: it is whole'); ok(A.w.enemies.every((e) => !e.troveScrap && !(e.trove && !e.dead)), 'and nobody carries anything');
}
{ // too few enemies near: more of their kind come; one that is gone hands its scrap on
  const A = setup('soulstitcher', [[4, 0]]), on = A.w.troveStart('soulstitcher', 'queensquilt', A.foes[0]); ok(on && on.ids.length === 4, 'four scraps, and one enemy: three more come', on && on.ids.length);
  const e = A.w.enemyById(on.ids[3]); e.dead = true; e.hp = 0; A.run(1.5); ok(on.ids.length === 4 && !on.ids.includes(e.id), 'one gone: its scrap is on another', on.ids.length);
  A.w.troveEnd('time'); ok(A.w.enemies.every((x) => !x.troveScrap), 'and when it is lost, nobody keeps one');
}
{ // the bell: rung only by somebody coming down with her wings open
  const A = setup('dawnwing', [[3, 0]]), on = A.w.troveStart('dawnwing', 'fogbell'); ok(on && on.need === 2 && said(A.w), 'an old bell stands here');
  A.p.x = A.p.px = on.x - 5; A.p.z = A.p.pz = on.z; A.p.lift = 0; A.press('w', on.x, on.z); A.run(1); ok(on.n === 0 && A.all.some((e) => e.type === 'trove' && e.soft), 'with her wings shut it only hums', on.n);
  for (let k = 0; k < 2 && A.w.troveOn; k++) { A.p.x = A.p.px = on.x - 5; A.p.z = A.p.pz = on.z; A.p.lift = 3; A.p.liftT = A.w.time + 9; A.press('w', on.x, on.z); A.run(1.2); }
  ok(A.got().fogbell === 1 && !A.w.troveOn, 'twice from above, and it is awake', on.n);
}
{ // the ways can be done in the time there is, with the bot's own hands: each path's Q and coming down, pressed as anybody would
  for (const s of ['whalesinger', 'soulstitcher', 'dawnwing']) {
    const A = setup(s, [[5, 0], [6, 2], [6, -2], [7, 0]]), I = TROVES[s].items[3], on = A.w.troveStart(s, I.id, A.foes[0]); let t = 0; const L = M_WAYS[TROVES[s].method].secs;
    while (A.w.troveOn && t < L) { const p = A.p, o = A.w.troveOn; if (s === 'whalesinger') { const d = Math.hypot(o.x - p.x, o.z - p.z) || 1; A.press('q', o.x + (o.x - p.x) / d * 5, o.z + (o.z - p.z) / d * 5); } else if (s === 'soulstitcher') { const e = A.w.enemyById((o.ids || []).find((id) => { const x = A.w.enemyById(id); return x && !A.w.isSewn(x); })) || { x: o.x, z: o.z }; A.press('q', e.x, e.z); } else { const e = A.foes[0]; A.press('q', e.x, e.z); if ((p.lift || 0) > 1) { p.x = p.px = o.x - 6; p.z = p.pz = o.z; A.press('w', o.x, o.z); p.x = p.px = e.x - 2; p.z = p.pz = e.z; } } A.run(0.9); t += 0.92; }
    ok(A.got()[I.id] >= 1, `${s}: won by pressing its keys at it (${t.toFixed(0)} s of ${L})`, JSON.stringify(on).slice(0, 200));
  }
}
console.log(`the Mender's collections: ${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
