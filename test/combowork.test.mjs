// (2.104.0) The other paths' combinations (sim/combowork.js). node test/combowork.test.mjs
import { World } from '../src/sim/world.js';
import { CONFIG } from '../src/config.js';
import { realmHero } from '../src/sim/realmhero.js';
import { PATH_COMBOS, MOMENTS } from '../src/sim/combowork.js';
let good = 0; const bad = [], ok = (c, w) => { if (c) good++; else bad.push(w); };
const CLS = { sharpshooter: 'archer', windrunner: 'archer', grovekeeper: 'archer', assassin: 'rogue', shadowdancer: 'rogue', corsair: 'rogue', pyromancer: 'mage', frostbinder: 'mage', leymage: 'mage', whalesinger: 'mender', soulstitcher: 'mender', dawnwing: 'mender' };
const make = (spec) => { const w = new World({ seed: 5, mode: 'explore', cls: CLS[spec], save: realmHero({ cls: CLS[spec], spec, level: 200, gear: 'typical', story: 'done' }) }), p = w.player; w.loadMap('greenwood', 'town'); w.enemies.length = 0; w.camps = []; w.obstacles = []; p.x = p.px = 0; p.z = p.pz = 0; w.manaCost = () => 0; return w; };
const run = (w, s) => { for (let i = 0; i < Math.round(s / CONFIG.TICK); i++) { w.player.hp = w.player.stats.maxHp; w.step(CONFIG.TICK); } };
const foe = (w, x, z) => { const e = w.spawnEnemy('grunt', { x, z, level: 200 }); e.maxHp = e.hp = 1e15; e.noAcquire = true; e.def = { ...e.def, speed: 0 }; e.state = 'recover'; e.t = 1e9; e.x = e.px = x; e.z = e.pz = z; return e; };
const press = (w, slot, x, z) => w.command({ type: 'cast', slot, x, z, free: true });
const seen = (w) => { const out = [], was = w.emit.bind(w); w.emit = (t, o) => { out.push({ type: t, ...(o || {}) }); return was(t, o); }; return out; };
/** Each path's own way in, played as a player would. */
const q3 = (w, x, z) => { for (let i = 0; i < 3; i++) { w.player.cd.q = 0; press(w, 'q', x, z); run(w, 0.5); } };
const open = (w, x, z) => {
  const p = w.player, near = () => w.enemies.filter((e) => !e.dead); switch (p.spec) {
    case 'sharpshooter': q3(w, x, z); break;
    case 'windrunner': press(w, 'e', x, z); run(w, 0.45); break;
    case 'grovekeeper': press(w, 'x', x, z); run(w, 0.8); press(w, 'x', x + 1, z); run(w, 0.4); break;
    case 'assassin': for (const e of near()) { e.state = 'stunned'; e.stunT = 9; } p.cd.q = 0; if (near().length) { press(w, 'q', x, z); run(w, 0.4); } else w.cwLight('back'); break;
    case 'shadowdancer': for (const [i, a] of [[0, 2], [1, -2], [2, 0]]) w.stepShadow(-2, a, 0, true); break;
    case 'corsair': for (let i = 0; i < 3; i++) w.caskPlant({ id: 9000 + i, x: x - 2 + i, z }, 10), p.caskAt = 0; for (const c of w.casks) c.fuseAt = w.time; run(w, 0.3); break;
    case 'pyromancer': if (near().length) for (let i = 0; i < 40 && !(p.cwT > w.time); i++) w.addBurn(near()[0], 1); else w.cwLight('heat'); break;
    case 'frostbinder': if (near().length) w.addFrost(near()[0], 99); else w.cwLight('shatter'); break;
    case 'leymage': w.addStar(5); break;
    case 'whalesinger': w.whaleOf(); p.whale.x = p.x + 2; p.whale.z = p.z; p.whale.hold = 0; run(w, 0.05); break;
    case 'soulstitcher': for (const e of near()) w.sew(e); if (!near().length) p.cwTest = 1; break;
    case 'dawnwing': w.liftAdd ? w.liftAdd(9) : 0; p.lift = 3; p.liftT = w.time + 5; break;
  }
};
for (const [spec, set] of Object.entries(PATH_COMBOS)) for (const slot of Object.keys(set)) {
  const C = set[slot], id = `${spec} ${slot} ${C.name}`, w = make(spec), p = w.player, ev = seen(w);
  ok(w.kit[slot].name.startsWith(C.of), `${id}: the skill is ${C.of} (${w.kit[slot].name})`); ok(!w.comboOf(slot), `${id}: before its moment it is only itself`);
  if (w.kit.x && w.shadows) w.shadows.length = 0;
  const L = [foe(w, 8, -1), foe(w, 9, 0), foe(w, 8.5, 1), foe(w, 5, 6)]; run(w, 0.3); open(w, 8, 0); p.x = p.px = 0; p.z = p.pz = 0; for (const [i, e] of L.entries()) { const [x, z] = [[8, -1], [9, 0], [8.5, 1], [5, 6]][i]; e.x = e.px = x; e.z = e.pz = z; e.kx = e.kz = 0; e.air = 0; }
  if (spec === 'whalesinger') { p.whale.x = 1; p.whale.z = 1; } p.cd[slot] = 0;
  ok(w.comboOf(slot) && w.comboOf(slot).name === C.name, `${id}: in its moment it stands as ${C.name}`);
  ev.length = 0; p.castLock = 0; p.stats.cdReset = 0; /* (the gear's chance to hand a skill back) */ const hp = L.map((e) => e.hp); press(w, slot, -9, 0); run(w, 0.1); // (pointed the other way)
  const S = ev.filter((e) => e.type === 'shieldwork'); ok(S.length === 1 && S[0].name === C.name, `${id}: pressed, it comes out as ${C.name}: ${JSON.stringify(S)}`); ok(!w.comboOf(slot), `${id}: once`); ok(p.cd[slot] > 1.5, `${id}: its own cooldown runs (${p.cd[slot]})`);
  run(w, 2.2); const B = ev.filter((e) => e.type === 'sig' && e.sig === 'cw'); ok(B.length === C.beats.length, `${id}: every beat of it went off (${B.length} of ${C.beats.length})`);
  ok(L.slice(0, 3).every((e, i) => e.hp < hp[i]), `${id}: pointed away from them, it still strikes the group (${L.map((e, i) => Math.round(hp[i] - e.hp)).join()})`);
  ok(w.kit[slot].name.startsWith(C.of), `${id}: and the skill is itself again`); ok(C.text.length < 200 && !/[\u2013\u2014]/.test(C.text), `${id}: its text is short`);
}
{ // the moments: the third Q and not the second; the roll, for 2.5 seconds
  let w = make('sharpshooter'); foe(w, 8, 0); for (let i = 0; i < 2; i++) { w.player.cd.q = 0; press(w, 'q', 8, 0); run(w, 0.5); } ok(!w.comboOf('z'), 'after two of three, nothing is lit'); w.player.cd.q = 0; press(w, 'q', 8, 0); run(w, 0.1); ok(w.comboOf('z'), 'after the third, it is'); run(w, MOMENTS.sharpshooter.win + 0.2); ok(!w.comboOf('z'), 'and three seconds on it is gone');
  w = make('windrunner'); foe(w, 8, 0); press(w, 'e', 4, 0); run(w, 0.2); ok(w.comboOf('c'), 'the roll opens hers'); const cd = w.player.cd.e; w.player.castLock = 0; press(w, 'c', 8, 0); run(w, 0.15); ok(w.player.cd.e < cd - 1.9, `and the next roll is 2 seconds nearer (${cd} to ${w.player.cd.e})`);
}
{ // the thickest of them: three together before one near; a boss counts for three; not a group struck already
  const w = make('sharpshooter'); foe(w, 4, 0); for (const z of [-1, 0, 1]) foe(w, 11, z); let T = w.thickest(0, 0, 14, 4, 4, 0); ok(T.x === 11 && T.n === 3, `three together before the one beside you: ${JSON.stringify(T)}`); T = w.thickest(0, 0, 14, 4, 4, 0, [{ x: 11, z: 0 }]); ok(T.x === 4, 'then the other place'); ok(!w.thickest(0, 0, 2, 1, 4, 0), 'nobody within reach: nobody'); w.enemies.length = 0; ok(!w.thickest(0, 0, 14, 4, 4, 0), 'nobody at all');
}
{ // with nobody there it goes where you point, and nothing breaks
  for (const spec of Object.keys(PATH_COMBOS)) for (const slot of Object.keys(PATH_COMBOS[spec])) { const w = make(spec); open(w, 6, 0); w.player.castLock = 0; let err = null; try { press(w, slot, 6, 0); run(w, 2.5); } catch (e) { err = e; } ok(!err, `${spec} ${slot} with nobody: ${err && err.stack}`); }
}
{ // online: what the server knows, her own screen lights (it is sent no threads, and runs none of this itself)
  const { makeSnapshot, applySnapshot } = await import('../src/net/sync.js');
  for (const spec of Object.keys(PATH_COMBOS)) { const w = make(spec), slot = Object.keys(PATH_COMBOS[spec])[1], f = foe(w, 6, 0); foe(w, 7, 1); foe(w, 7, -1); foe(w, 6, 2); run(w, 0.3); open(w, f.x, f.z); if (spec === 'whalesinger') { w.player.whale.x = w.player.x + 1; w.player.whale.z = w.player.z; } run(w, 0.15); if (!w.comboOf(slot)) w.cwLight(MOMENTS[spec].on);
    const mine = new World({ seed: 6, mode: 'explore', cls: CLS[spec], save: realmHero({ cls: CLS[spec], spec, level: 200, gear: 'typical', story: 'done' }) }); mine.loadMap('greenwood', 'town'); ok(w.comboOf(slot), `${spec}: lit on the server`); applySnapshot(mine, JSON.parse(JSON.stringify(makeSnapshot(w, 0, {}))), 1); ok(mine.comboOf(slot), `${spec}: and lit on her own screen`); }
}
{ // every one has a look, its pictures are there, and its icon is painted
  const { COMBO_LOOK, comboPics } = await import('../src/render/combofx.js'), { PAINTED } = await import('../src/ui/hud.js'), fs = await import('node:fs'), at = (f) => fs.existsSync(new URL('../assets/' + f, import.meta.url));
  for (const [spec, set] of Object.entries(PATH_COMBOS)) { for (const C of Object.values(set)) { ok(COMBO_LOOK[C.name], `${C.name} has a look`); ok(PAINTED.has(C.icon) && at(`icons/${C.icon}.webp`), `${C.name}: its icon is painted`); } for (const n of comboPics(spec)) ok(at(`fx/${n}.webp`), `${spec}: ${n} is there`); }
}
console.log(`the other paths' combinations: ${good} passed, ${bad.length} failed`); for (const b of bad) console.log('   FAIL ' + b); process.exit(bad.length ? 1 : 0);
