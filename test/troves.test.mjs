// (1.74) A collection for every subclass (src/sim/troves.js): each way of finding can be won (and lost) in the
// simulation; a meeting ends if its hero changes subclass; tracking, the account's record and the lasting power.
import './helpers/legacy-skills.mjs'; // (skills rework) the old way of opening skills, for checks written before the tree
import { World } from '../src/sim/world.js';
import { CONFIG } from '../src/config.js';
import { TROVES, TROVE_SPECS, TROVE_ODDS, TROVE, TROVE_BACK, TROVE_STAT, WAYS, cleanTroves, trovePower, troveItem, ringTurn } from '../src/sim/troves.js';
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
  // (1.101) above half it will not fall: it is held at its last breath until the hero is below half (it was: it fell,
  // and the trophy was lost)
  const ch = v.enemyById(o2.eid);
  q.hp = q.stats.maxHp; v.hitEnemy(ch, 1e12, { source: 'q' }); const e3 = run(v, 0.2);
  ok(!ch.dead && ch.hp >= 1 && ch.hp < 2 && v.troveOn === o2 && !tro(e3, 'lost').length && tro(e3, 'step').some((x) => x.kind === 'edge' && x.held), '(1.101) struck down above half: the Challenger does not fall, and the hero is told why');
  q.hp = q.stats.maxHp * 0.4; v.hitEnemy(ch, 5, { source: 'q' }); const e4 = run(v, 0.2);
  ok(ch.dead && got(v, 'berserker', J.id) && tro(e4, 'found').length === 1, '(1.101) below half, the next blow fells it: the trophy is yours');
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
  // (1.101) too soon is not the end: the master waits again (it was: they bowed and walked on)
  ok(!got(v, 'samurai', first('samurai', 1).id) && !tro(ev, 'lost').length && v.troveOn === o2 && o2.phase === 'ready' && tro(ev, 'step').some((x) => x.kind === 'draw' && x.phase === 'early'), '(1.101) drawn too soon: the master steps back and waits again');
  let cue2 = null; for (let i = 0; i < 60 * 6 && !cue2; i++) { v.step(CONFIG.TICK); cue2 = v.events.find((x) => x.type === 'trove' && x.what === 'cue'); v.events.length = 0; }
  // too late is not the end either: the moment passes, and comes again, a little longer
  const w1 = cue2 && cue2.secs; const lateEv = run(v, (w1 || 1) + 0.2);
  ok(cue2 && v.troveOn === o2 && o2.phase === 'ready' && o2.tries === 1 && tro(lateEv, 'step').some((x) => x.kind === 'draw' && x.phase === 'late') && !tro(lateEv, 'lost').length, '(1.101) the moment missed: the master waits again');
  let cue3 = null; for (let i = 0; i < 60 * 6 && !cue3; i++) { v.step(CONFIG.TICK); cue3 = v.events.find((x) => x.type === 'trove' && x.what === 'cue'); v.events.length = 0; }
  ok(cue3 && cue3.secs > w1 * 1.2, '(1.101) and the next moment is a quarter longer', `${w1} -> ${cue3 && cue3.secs}`);
  q.cd.q = 0; q.castLock = 0; q.mp = q.stats.maxMp; q.mpUntil = {}; v.command({ type: 'cast', slot: 'q', x: e2.x, z: e2.z }); run(v, 0.05);
  ok(got(v, 'samurai', first('samurai', 1).id), '(1.101) drawn inside it: the scroll is yours after all');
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
  v.hitEnemy(e2, 1, { source: 'q' });
  ok(o2.t === WAYS.mark.window[1] && WAYS.mark.window[1] === 9, '(1.101) struck: nine seconds to finish it (it was five)');
  o2.t = 1; const ev = run(v, 1.3);
  const lost = tro(ev, 'lost').find((x) => x.why === 'slipped');
  ok(e2.dead && lost, 'too slow: it slips away');
  // (1.101) but it has not gone far
  const bk = v.troveState().assassin.back;
  ok(lost && lost.back === TROVE_BACK.kills && bk && bk.id === o2.id && bk.n === 1 && bk.wait === TROVE_BACK.kills, '(1.101) and it is coming again: after twelve more enemies, counted once missed');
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
  let n = 0; while (st.sign < 1 && n < 20000) { const g = s.spawnEnemy('grunt', { x: s.player.x + 3, z: s.player.z, level: 60 }); s.hitEnemy(g, 1e12, { source: 'q' }); n++; if (s.troveOn && s.troveOn.id !== K.id) { s.troveEnd('time'); st.back = null; } s.events.length = 0; }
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
  // (1.101) a friend may fight beside you, but cannot take it from you (it was: their last blow lost it for you)
  ok(!e.dead && e.hp >= 1 && w.troveOn === on && !tro(ev, 'lost').length, "(1.101) another hero's blow cannot fell it: it is left at its last breath for you");
  w.player.hp = w.player.stats.maxHp * 0.3; w.hitEnemy(e, 5, { source: 'q' }); run(w, 0.2);
  ok(got(w, 'berserker', I.id), '(1.101) and your own blow, below half, takes the trophy');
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
// ---- (1.101) hard to fail: it comes again, easier; never in a crowd; rarer and worth more
{
  ok(TROVE_BACK.kills === 12 && TROVE_BACK.ease === 0.5 && TROVE_BACK.max === 3, 'one that got away comes again after 12 enemies, half again as easy each time, up to three times over');
  ok(TROVE_ODDS.join() === '240,480,900,1400,2400' && TROVE.signs.join() === '150,400,900,1800,3600', '(2.6.10) sooner, by chance and by the meter: the first in a quarter of an hour or less');
  ok(TROVE.gold.join() === '180,420,900,1800,3600' && TROVE.dust.join() === '4,8,16,28,48' && TROVE.sand.join() === '1,2,3,5,8' && TROVE.chest.join() === 'wooden,gilded,gilded,radiant,radiant', 'a find pays three times the gold, twice the Wishdust, Recasting Sand, and a better chest');
  ok(Object.values(TROVE_STAT).every((v) => v.length === 5 && v.every((x, i) => i === 0 || x > v[i - 1])) && TROVE_STAT.ad[0] === 0.008 && TROVE_STAT.ad[4] === 0.048, 'each kind found is worth 1.6 times the lasting power it was');
  { const all = {}; for (const I of TROVES.berserker.items) all[I.id] = 1; const P = trovePower('berserker', { got: all }); ok(P.ad > 0.17 && P.ad < 0.2, '(2.6.10) a whole collection: about a fifth of its stat, with the four and eight milestones (it was 14%)', String(P.ad));
  const half = {}; for (const I of TROVES.berserker.items.slice(0, 4)) half[I.id] = 1; const H = trovePower('berserker', { got: half }), H3 = {}; for (const I of TROVES.berserker.items.slice(0, 3)) H3[I.id] = 1;
  ok(H.ad - trovePower('berserker', { got: H3 }).ad > TROVE_STAT.ad[TROVES.berserker.items[3].rarity] + 0.01, '(2.6.10) the fourth find also brings the halfway milestone'); }
  ok(WAYS.draw.window.every((x) => x >= 0.8) && WAYS.draw.secs === 120 && WAYS.parry.secs === 120 && WAYS.edge.secs === 240 && WAYS.gale.per.every((x) => x >= 3.7) && WAYS.mark.window.every((x) => x >= 6) && WAYS.shade.secs === 120 && WAYS.kindle.secs === 150 && WAYS.glacier.secs === 150 && WAYS.dowse.secs === 150, 'every way has longer clocks and wider windows');
  // it comes again after twelve kills, and easier
  const w = make('bulwark'), p = w.player, I = first('bulwark', 2), st = w.troveState().bulwark;
  const { on } = begin(w, 'bulwark', I.id);
  ok(on.ease === 1 && on.again === 0 && on.need === WAYS.parry.need[2] && on.t === WAYS.parry.secs, 'a first meeting: its way\'s own numbers');
  on.t = 0.05; const lostEv = run(w, 0.2);
  ok(!w.troveOn && tro(lostEv, 'lost').some((x) => x.why === 'time' && x.back === 12) && st.back && st.back.id === I.id && st.back.n === 1 && st.back.wait === 12, 'its clock runs out: it is not gone, it is coming again');
  const kill = () => { const g = w.spawnEnemy('grunt', { x: p.x + 3, z: p.z, level: 60 }); w.hitEnemy(g, 1e12, { source: 'q' }); };
  for (let i = 0; i < 11; i++) kill();
  ok(!w.troveOn && st.back.wait === 1, 'eleven enemies later: not yet');
  kill(); w.events.length = 0;
  const on2 = w.troveOn;
  ok(on2 && on2.id === I.id && on2.again === 1 && on2.ease === 1.5 && on2.need === WAYS.parry.need[2] - 1 && Math.abs(on2.t - WAYS.parry.secs * 1.5) < 0.01, 'the twelfth: it is back, with half again the time and one parry fewer to make');
  on2.t = 0.05; run(w, 0.2);
  ok(st.back.n === 2, 'missed again: counted twice');
  for (let i = 0; i < 12; i++) kill();
  const on3 = w.troveOn;
  ok(on3 && on3.ease === 2 && on3.need === Math.max(1, WAYS.parry.need[2] - 2), 'back again, twice as easy as the first time');
  // walking off is not counted as a miss, but it still comes again
  w.troveEnd('left');
  ok(st.back.n === 2 && st.back.wait === 12, 'a hero who walks off has not missed it: it comes again as easy as it was');
  // won: nothing is owed
  for (let i = 0; i < 12; i++) kill();
  const on4 = w.troveOn, e4 = w.enemyById(on4.eid);
  for (let i = 0; i < on4.need; i++) w.troveParry(e4);
  ok(got(w, 'bulwark', I.id) && !st.back && !w.troveOn, 'won: it is in the collection, and nothing is coming again');
  ok(w.events.some((x) => x.type === 'trove' && x.what === 'found' && x.sand === TROVE.sand[2] && x.gold >= TROVE.gold[2] && x.exp > 0), '(2.6.10) and it pays gold for its level, EXP and its Recasting Sand');
  w.events.length = 0;
  // saved: what is coming again is kept
  const c = cleanTroves({ bulwark: { got: {}, back: { id: I.id, n: 99, wait: 500 }, owed: I.id }, samurai: { back: { id: 'nonsense', n: 1, wait: 3 }, owed: 'nonsense' } });
  ok(c.bulwark.back.id === I.id && c.bulwark.back.n === 3 && c.bulwark.back.wait === 12 && c.bulwark.owed === I.id && !c.samurai.back && !c.samurai.owed, 'what is coming again, and what is held, are saved and made safe');
}
{ // never in a crowd: held while a world event is on or a boss is awake, and the hero is told
  const w = make('samurai'), p = w.player, I = first('samurai'), st = w.troveState().samurai, C = w.troveOf();
  w.happening = { kind: 'breach', state: 'open', ids: [], x: 0, z: 0, r: 10, t: 99 };
  ok(w.troveBusy(), 'a Breach is a crowd');
  w.troveBegin(C, I.id);
  const held = w.events.filter((x) => x.type === 'trove' && x.what === 'held'); w.events.length = 0;
  ok(!w.troveOn && st.owed === I.id && held.length === 1 && held[0].why === 'breach' && held[0].name === I.name, 'due in a Breach: it does not begin; it is held, and the hero is told it is waiting');
  w.troveBegin(C, I.id);
  ok(!w.events.some((x) => x.type === 'trove' && x.what === 'held'), 'said once');
  const tick = (secs) => { const out = []; for (let i = 0; i < secs * 60; i++) { w.time += CONFIG.TICK; w.troveTick(p, CONFIG.TICK); out.push(...w.events); w.events.length = 0; } return out; };
  ok(!tro(tick(2), 'coming').length && !w.troveOn, 'while the Breach lasts it waits');
  w.happening = null;
  const came = tro(tick(0.1), 'coming');
  ok(w.troveOn && w.troveOn.id === I.id && came.length === 1 && !st.owed, 'the Breach over: it begins, with its warning');
  // one already begun: its clock stops in a crowd
  const on = w.troveOn, t0 = on.t;
  // (2.15.4) a duel the hero stands in clears its own ground and its clock runs (Ko Ko: the clock stood at 3:00 for good):
  // the clock stops in a crowd only while the hero is away from the master
  p.x += 60; on.phase = 'wait'; const tw = on.t;
  w.happening = { kind: 'meteor', state: 'falling', ids: [], x: 0, z: 0, r: 10, t: 99 };
  tick(3);
  ok(Math.abs(on.t - tw) < 0.05 && w.troveOn === on, 'a meteor falls during a meeting (the hero away from the master): its clock stops');
  p.x -= 60;
  w.happening = null;
  tick(2);
  ok(on.t < t0 - 1.5, 'and runs again when the crowd is gone');
  // a boss awake is a crowd too
  const boss = w.spawnEnemy('boss', { x: p.x + 30, z: p.z, level: 60 }); boss.aggro = true; boss.state = 'recover'; boss.t = 1e9;
  ok(w.troveBusy(), 'so is a boss awake');
  boss.dead = true;
}

console.log(`collections: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
