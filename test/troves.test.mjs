// (1.74) A collection for every subclass (src/sim/troves.js): each way of finding can be won (and lost) in the
// simulation; a meeting ends if its hero changes subclass; tracking, the account's record and the lasting power.
import { World } from '../src/sim/world.js';
import { CONFIG } from '../src/config.js';
import { TROVES, TROVE_SPECS, TROVE_ODDS, TROVE, WAYS, cleanTroves, trovePower, troveItem, ringTurn } from '../src/sim/troves.js';
import { SPECS } from '../src/sim/talents.js';
import { ENEMIES } from '../src/sim/defs.js';
import { cleanShop } from '../src/sim/shop.js';
import { MAPS } from '../src/sim/maps.js';
import { troveTip, trovePrompt, troveWords } from '../src/ui/troves.js';
let pass = 0, fail = 0;
const ok = (c, name, extra = '') => { if (c) pass++; else { fail++; console.log('FAIL ' + name + (extra ? '  ' + extra : '')); } };
const make = (spec, seed = 3) => {
  const w = new World({ seed, mode: 'explore', cls: SPECS[spec].cls, save: { v: 2, level: 60 } });
  w.command({ type: 'chooseSpec', id: spec }); for (let i = 0; i < 4; i++) w.step(CONFIG.TICK);
  w.map = { ...w.map, safe: false, id: 'greenwood' }; w.enemies.length = 0; w.player.autoAttack = false; w.player.invuln = 1e9;
  return w;
};
const switchTo = (w, spec) => { w.player.gold = 1e9; w.command({ type: 'respec' }); w.step(CONFIG.TICK); w.command({ type: 'chooseSpec', id: spec }); w.step(CONFIG.TICK); };
const run = (w, secs) => { const ev = []; for (let i = 0; i < Math.round(secs * 60); i++) { w.step(CONFIG.TICK); ev.push(...w.events); w.events.length = 0; } return ev; };
const tro = (ev, what) => ev.filter((e) => e.type === 'trove' && e.what === what);
const first = (spec, r = 0) => TROVES[spec].items.find((I) => I.rarity === r);
const begin = (w, spec, id) => { const ev0 = w.events.length; const on = w.troveStart(spec, id); const ev = w.events.slice(ev0); w.events.length = 0; return { on, ev }; };
const got = (w, spec, id) => !!w.troveState()[spec].got[id];

{ // the tables
  ok(TROVE_SPECS.length === 11 && !TROVES.sharpshooter && TROVE_SPECS.every((s) => SPECS[s]), 'eleven collections, one for every subclass but the Sharpshooter (hers is the Roost)');
  const methods = new Set(TROVE_SPECS.map((s) => TROVES[s].method)), names = new Set(TROVE_SPECS.map((s) => TROVES[s].name));
  ok(methods.size === 11 && names.size === 11, 'no two share a way of finding, or a name');
  for (const s of TROVE_SPECS) {
    const T = TROVES[s], R = T.items.map((I) => I.rarity).join('');
    ok(T.items.length === 8 && R === '00112234' && T.items.every((I) => I.maps.every((m) => MAPS[m])) && T.items.filter((I) => I.tier >= 3).length === 1 && T.items.find((I) => I.rarity === 4).tier >= 3, `${T.name}: eight, Common to Immortal (the Immortal on Tier III), on real maps`);
    if (T.method === 'edge') ok(T.items.every((I) => ENEMIES[I.beast]), '...every Challenger is a real beast');
  }
  ok(TROVE_ODDS.every((v, i) => i === 0 || v > TROVE_ODDS[i - 1]) && TROVE.signs.every((v, i) => i === 0 || v > TROVE.signs[i - 1]), 'rarer is rarer, and its sign takes longer');
}
{ // the account's record: cleaned, carried in the shop record, and its power only for its own subclass
  const dirty = { berserker: { got: { oldtusk: 2, nope: 1, __proto__: 1 }, track: 'greymane', sign: 9 }, corsair: { pieces: 99, x: { map: 'fen', x: 1, z: 2, id: 'bad' } }, grovekeeper: { seed: { id: 'fern', map: 'ridge', x: 3, z: 4, planted: 1, n: 2 } } };
  const C = cleanTroves(dirty);
  ok(C.berserker.got.oldtusk === 2 && !C.berserker.got.nope && C.berserker.track === 'greymane' && C.berserker.sign === 1, 'cleaned: only real things, the sign at most full');
  ok(C.corsair.pieces === WAYS.map.pieces && C.corsair.x.map === 'fen' && C.corsair.x.id === null && C.grovekeeper.seed.id === 'fern' && C.grovekeeper.seed.planted === true, "...the Corsair's map and the Grovekeeper's seed are kept");
  ok(cleanShop({ troves: dirty }).troves.berserker.got.oldtusk === 2, 'carried in the account\'s shop record');
  const w = make('berserker'), ad0 = w.mods.adPct;
  w.troveState().berserker.got.mountainback = 1; w.recalcStats();
  ok(Math.abs(w.mods.adPct - ad0 - trovePower('berserker', w.troveState().berserker).ad) < 1e-9 && trovePower('berserker', w.troveState().berserker).ad > 0, 'what is found gives its lasting power to its own subclass');
  switchTo(w, 'bulwark'); run(w, 0.1);
  ok(w.player.spec === 'bulwark' && Math.abs(w.mods.adPct - ad0) < 1e-9, '...and not to another');
}
{ // Berserker: a Challenger, felled below half health
  const w = make('berserker'), p = w.player, I = first('berserker');
  const { on, ev } = begin(w, 'berserker', I.id), e = w.enemyById(on.eid);
  ok(on && e && e.trove && e.def === ENEMIES[I.beast] && tro(ev, 'coming').length === 1, 'a Challenger comes, with a warning');
  p.hp = p.stats.maxHp * 0.3; w.hitEnemy(e, 1e12, { source: 'q' }); const ev2 = run(w, 0.2);
  ok(got(w, 'berserker', I.id) && tro(ev2, 'found').length === 1 && !w.troveOn, 'felled below half health: its trophy is yours');
  const v = make('berserker', 5), q = v.player, J = first('berserker', 1), o2 = begin(v, 'berserker', J.id).on;
  q.hp = q.stats.maxHp; v.hitEnemy(v.enemyById(o2.eid), 1e12, { source: 'q' }); const e3 = run(v, 0.2);
  ok(!got(v, 'berserker', J.id) && tro(e3, 'lost').some((x) => x.why === 'above'), 'felled above half: no trophy (a small chest for the fight)');
}
{ // Bulwark: parry the herald's blows
  const w = make('bulwark'), p = w.player, I = first('bulwark');
  const { on } = begin(w, 'bulwark', I.id), e = w.enemyById(on.eid), hp = e.hp;
  w.hitEnemy(e, 1e9, { source: 'q' });
  ok(!e.dead && e.hp > hp * 0.4, 'no blow harms the herald knight');
  for (let i = 0; i < on.need; i++) { p.parryT = 0.2; p.parryAge = 0; w.hitPlayer(10, { parryable: true, src: e }); }
  run(w, 0.1);
  ok(got(w, 'bulwark', I.id), `parried ${on.need} times: it yields the crest`);
}
{ // Samurai: draw at "Now"
  const w = make('samurai'), p = w.player, I = first('samurai');
  const { on } = begin(w, 'samurai', I.id), e = w.enemyById(on.eid);
  p.x = p.px = e.x - 5; p.z = p.pz = e.z;
  let cue = null; for (let i = 0; i < 60 * 6 && !cue; i++) { w.step(CONFIG.TICK); cue = w.events.find((x) => x.type === 'trove' && x.what === 'cue'); w.events.length = 0; }
  ok(cue && on.phase === 'now', 'the master waits, then the moment comes');
  p.cd.q = 0; p.castLock = 0; w.command({ type: 'cast', slot: 'q', x: e.x, z: e.z }); run(w, 0.05);
  ok(got(w, 'samurai', I.id), 'drawn inside the moment: the scroll is yours');
  const v = make('samurai', 9), q = v.player, o2 = begin(v, 'samurai', first('samurai', 1).id).on, e2 = v.enemyById(o2.eid);
  q.x = q.px = e2.x - 5; q.z = q.pz = e2.z; run(v, 0.2);
  q.cd.q = 0; q.castLock = 0; v.command({ type: 'cast', slot: 'q', x: e2.x, z: e2.z }); const ev = run(v, 0.05);
  ok(!got(v, 'samurai', first('samurai', 1).id) && tro(ev, 'lost').some((x) => x.why === 'early'), 'too soon: the master bows and walks on');
}
{ // Windrunner: through every ring in time
  const w = make('windrunner'), p = w.player, I = first('windrunner');
  const { on } = begin(w, 'windrunner', I.id);
  ok(on.rings.length === WAYS.gale.rings[0], 'a trail of rings');
  for (const R of on.rings) { p.x = p.px = R.x; p.z = p.pz = R.z; run(w, 0.05); }
  ok(got(w, 'windrunner', I.id), 'through each ring: the feather falls');
  const v = make('windrunner', 4), q = v.player, o2 = begin(v, 'windrunner', first('windrunner', 1).id).on;
  q.x = q.px = o2.rings[0].x; q.z = q.pz = o2.rings[0].z; run(v, 0.05); q.x = q.px = o2.rings[0].x + 30; const ev = run(v, WAYS.gale.per[1] + 0.3);
  ok(tro(ev, 'lost').length === 1 && !got(v, 'windrunner', first('windrunner', 1).id), 'too slow to the next ring: the gust fades');
}
{ // Assassin: a mark among ordinary foes, finished in time once struck
  const w = make('assassin'), p = w.player, I = first('assassin');
  for (let i = 0; i < 3; i++) { const g = w.spawnEnemy('grunt', { x: p.x + 8 + i, z: p.z, level: 60 }); g.x = g.px = p.x + 8 + i * 2; } run(w, 1.5);
  const { on } = begin(w, 'assassin', I.id), e = w.enemyById(on.mark);
  ok(e && e.troveMark && e.def === ENEMIES.grunt, 'one of the ordinary foes is the mark');
  w.hitEnemy(e, 1, { source: 'q' }); ok(on.hitAt != null && on.t <= WAYS.mark.window[0], 'struck: its clock starts');
  w.hitEnemy(e, 1e12, { source: 'q' }); run(w, 0.1);
  ok(got(w, 'assassin', I.id), 'finished in time: its name in the ledger');
  const v = make('assassin', 6), q = v.player; for (let i = 0; i < 2; i++) { const g = v.spawnEnemy('grunt', { x: q.x + 8, z: q.z + i * 2, level: 60 }); g.x = g.px = q.x + 8; } run(v, 1.5);
  const o2 = begin(v, 'assassin', first('assassin', 1).id).on, e2 = v.enemyById(o2.mark);
  v.hitEnemy(e2, 1, { source: 'q' }); const ev = run(v, WAYS.mark.window[1] + 0.3);
  ok(e2.dead && tro(ev, 'lost').some((x) => x.why === 'slipped'), 'too slow: it slips away');
}
{ // Shadowdancer: the shadow shows it; trade places onto it
  const w = make('shadowdancer'), p = w.player, I = first('shadowdancer');
  const { on } = begin(w, 'shadowdancer', I.id);
  p.x = p.px = on.x - 6; p.z = p.pz = on.z;
  p.cd.w = 0; p.castLock = 0; w.command({ type: 'cast', slot: 'w', x: on.x, z: on.z }); const ev = run(w, 0.3);
  ok(on.seen && tro(ev, 'step').some((x) => x.kind === 'shade'), 'thrown near it, the shadow shows the starglass');
  p.cd.w = 0; p.castLock = 0; w.command({ type: 'cast', slot: 'w', x: on.x, z: on.z }); run(w, 0.2);
  ok(got(w, 'shadowdancer', I.id), 'traded onto it: taken');
}
{ // Pyromancer: ring the brazier with Line of Fire
  const w = make('pyromancer'), I = first('pyromancer');
  const { on } = begin(w, 'pyromancer', I.id);
  const line = [{ x: on.x + 5, z: on.z }, { x: on.x + 8, z: on.z }];
  w.troveFire(line); ok(!got(w, 'pyromancer', I.id), 'a line past it does nothing');
  const ring = []; for (let i = 0; i <= 15; i++) { const a = (i / 15) * 2 * Math.PI * 0.95; ring.push({ x: on.x + Math.cos(a) * 2, z: on.z + Math.sin(a) * 2 }); }
  ok(ringTurn([...ring, ring[0]], on.x, on.z) > 6, 'a ring turns all the way round');
  w.troveFire(ring); run(w, 0.1);
  ok(got(w, 'pyromancer', I.id), 'rung round with fire: the old flame wakes');
}
{ // Frostbinder: Shatter the ice until the blade frees
  const w = make('frostbinder'), I = first('frostbinder', 4); w.worldTier = () => 3;
  const { on } = begin(w, 'frostbinder', I.id), e = w.enemyById(on.eid), hp = e.hp;
  w.hitEnemy(e, 1e9, { source: 'q' }); ok(!e.dead && e.hp >= hp * WAYS.glacier.floor - 1, 'blows only chip the ice');
  for (let i = 0; i < on.need; i++) w.shatterFrost(e);
  run(w, 0.1); ok(got(w, 'frostbinder', I.id), `Shattered ${WAYS.glacier.need[4]} times: the blade is free`);
}
{ // Grovekeeper: a seed, planted, grown by fights, picked
  const w = make('grovekeeper'), p = w.player, C = w.troveOf();
  for (let i = 0; i < 300 && !C.st.seed; i++) { const g = w.spawnEnemy('grunt', { x: p.x + 3, z: p.z, level: 60 }); g.x = g.px = p.x + 3; w.hitEnemy(g, 1e12, { source: 'q' }); w.events.length = 0; }
  const sd = C.st.seed;
  ok(sd && sd.map === 'greenwood' && !sd.planted, 'a fight shakes loose a wild seed');
  p.x = p.px = sd.x; p.z = p.pz = sd.z; run(w, 0.1);
  ok(sd.planted, 'stood on its patch: planted');
  const need = WAYS.grow.kills[troveItem('grovekeeper', sd.id).rarity];
  p.x = p.px = sd.x + 6; run(w, 0.1);
  for (let i = 0; i < need; i++) { const g = w.spawnEnemy('grunt', { x: sd.x + 4, z: sd.z, level: 60 }); g.x = g.px = sd.x + 4; w.hitEnemy(g, 1e12, { source: 'q' }); }
  ok(sd.n >= need, 'fights nearby grow it', `${sd.n}/${need}`);
  p.x = p.px = sd.x; p.z = p.pz = sd.z; run(w, 0.1);
  ok(!C.st.seed && Object.keys(C.st.got).length === 1, 'picked: a bloom for the satchel');
}
{ // Ley Mage: the node, found with the circle
  const w = make('leymage'), p = w.player, I = first('leymage');
  const { on } = begin(w, 'leymage', I.id);
  p.cd.w = 0; p.castLock = 0; w.command({ type: 'cast', slot: 'w', x: p.x, z: p.z }); run(w, 0.2);
  ok(!got(w, 'leymage', I.id), 'a circle drawn far from it finds nothing');
  p.x = p.px = on.x + 1; p.z = p.pz = on.z; p.cd.w = 0; p.castLock = 0; p.ley = null;
  w.command({ type: 'cast', slot: 'w', x: p.x, z: p.z }); run(w, 0.2);
  ok(got(w, 'leymage', I.id), 'drawn on the node: its stone rises');
}
{ // Corsair: three pieces, a map, a dig, the dice
  const w = make('corsair'), p = w.player, C = w.troveOf();
  for (let i = 0; i < 2000 && !C.st.x; i++) { const g = w.spawnEnemy('grunt', { x: p.x + 3, z: p.z, level: 60 }); g.x = g.px = p.x + 3; w.hitEnemy(g, 1e12, { source: 'q' }); w.events.length = 0; }
  ok(C.st.x && C.st.x.map === 'greenwood' && C.st.pieces === 0, 'three pieces make a map with an X');
  p.x = p.px = C.st.x.x; p.z = p.pz = C.st.x.z; p.moveTarget = null; const ev = run(w, WAYS.map.dig + 0.3);
  const dice = tro(ev, 'dice')[0];
  ok(dice && dice.d1 >= 1 && dice.d1 <= 6 && !C.st.x && Object.keys(C.st.got).length === 1, 'dug, and the dice rolled: a coin', dice && `${dice.d1}+${dice.d2}`);
}
{ // robust: a meeting ends when its hero changes subclass; the pin and the sign
  const w = make('berserker'), I = first('berserker');
  begin(w, 'berserker', I.id); switchTo(w, 'bulwark'); const ev = run(w, 0.2).concat(w.events);
  ok(!w.troveOn && tro(ev, 'lost').some((x) => x.why === 'switched') && !w.enemies.some((e) => e.trove && !e.dead), 'changing subclass ends the meeting (and its Challenger leaves)');
  const v = make('bulwark'), J = first('bulwark', 2);
  v.command({ type: 'trove', do: 'track', spec: 'bulwark', id: J.id }); run(v, 0.05);
  ok(v.troveState().bulwark.track === J.id && v.troveHunt().pinned && v.troveHunt().I.id === J.id, 'tracked: pinned');
  v.command({ type: 'trove', do: 'track', spec: 'berserker', id: 'oldtusk' }); run(v, 0.05);
  ok(v.troveState().berserker.track == null, "another subclass's thing cannot be tracked from here");
  v.command({ type: 'trove', do: 'untrack', spec: 'bulwark' }); run(v, 0.05);
  ok(v.troveState().bulwark.track == null && !v.troveHunt().pinned, 'unpinned');
  const s = make('samurai'), K = first('samurai', 3), st = s.troveState().samurai; st.track = K.id; st.sign = 0;
  let n = 0; while (st.sign < 1 && n < 20000) { const g = s.spawnEnemy('grunt', { x: s.player.x + 3, z: s.player.z, level: 60 }); s.hitEnemy(g, 1e12, { source: 'q' }); n++; if (s.troveOn && s.troveOn.id !== K.id) s.troveEnd('time'); s.events.length = 0; }
  ok(s.troveOn && s.troveOn.id === K.id, 'a full meter brings the tracked one for certain', `${n} kills`);
  const h = make('bulwark'); h.map = { ...h.map, safe: true };
  for (let i = 0; i < 400; i++) { const g = h.spawnEnemy('grunt', { x: h.player.x + 3, z: h.player.z, level: 60 }); h.hitEnemy(g, 1e12, { source: 'q' }); }
  ok(!h.troveOn, 'nothing is met in a town');
}
{ // a shared world: another hero, of another subclass, does not end your meeting, and cannot take it
  const w = make('berserker'), I = first('berserker');
  w.addHero(5, { name: 'Friend', cls: 'mage', save: { v: 2, level: 60 } }); w.as(w.heroes.find((h) => h.pid === 5), () => w.command({ type: 'chooseSpec', id: 'pyromancer' })); run(w, 0.2);
  const { on } = begin(w, 'berserker', I.id); run(w, 1);
  ok(w.troveOn === on && on.pid === 0, "another hero's step does not end your meeting");
  const e = w.enemyById(on.eid), friend = w.heroes.find((h) => h.pid === 5);
  w.as(friend, () => w.hitEnemy(e, 1e12, { source: 'q' })); const ev = run(w, 0.2);
  ok(!got(w, 'berserker', I.id) && tro(ev, 'lost').some((x) => x.why === 'taken'), "felled by another hero: it is not yours");
}
{ // finishing a collection: its title
  const { hasTitle } = await import('../src/sim/titles.js');
  const w = make('corsair'), p = w.player, st = w.troveState().corsair;
  ok(!hasTitle(p, 'trove_corsair'), 'no title before all eight');
  for (const I of TROVES.corsair.items) st.got[I.id] = 1;
  ok(hasTitle(p, 'trove_corsair') && !hasTitle(p, 'trove_bulwark') && new Set(TROVE_SPECS.map((s) => TROVES[s].title)).size === 11, 'all eight: its own title (each collection a different one)');
}
{ // (1.74.17) every meeting says what to do as it begins, and how long there is (Ko Ko: "the crest hall random spawn
  // also doesn't say what to do ... no tip like the dragon catching for the sharpshooter")
  const keyOf = (k) => (k === 'Space' ? 'Space' : { w: 'A' }[k] || k);
  for (const spec of TROVE_SPECS) {
    const T = TROVES[spec]; if (T.method === 'map') continue; // (the X is told by its map, and needs no clock)
    const tip = troveTip({ kind: T.method, rarity: 2 }, keyOf);
    ok(tip.length > 40, `${T.name}: a tip says what to do as it begins`, tip);
    if (['parry', 'shade', 'kindle', 'glacier', 'dowse'].includes(T.method)) ok(new RegExp(`${WAYS[T.method].secs} seconds`).test(tip), `${T.name}: ...and how long there is`, tip);
  }
  ok(/flashes white/.test(troveTip({ kind: 'parry', rarity: 0 }, keyOf)) && /SPACE/.test(troveTip({ kind: 'parry', rarity: 0 }, keyOf)), 'the Crest Hall: it says to parry with Space when the herald flashes white');
  const w = make('bulwark'), { on } = begin(w, 'bulwark', first('bulwark').id);
  const P = on && trovePrompt(w, keyOf);
  ok(P && /s left/.test(P.html) && /flashes white/.test(P.html), 'the Crest Hall: while it stands, the line says how to parry and how long is left', P && P.html);
  ok(WAYS.parry.secs >= 60, 'the herald waits a minute');
  const lost = troveWords({ what: 'lost', why: 'time', kind: 'parry', spec: 'bulwark' }, w);
  ok(/Space/.test(lost.hint || '') && /parry/.test(lost.hint || ''), 'when it marches off, it says what to do next time', lost.hint);
}
console.log(`collections: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
