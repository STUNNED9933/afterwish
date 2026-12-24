// (2.42.0) What each path makes of its class's own skills (sim/pathkit.js), and the Shadowdancer's shadows: each does what its line says.
import './helpers/legacy-skills.mjs';
import { World } from '../src/sim/world.js';
import { CONFIG } from '../src/config.js';
import { SPECS } from '../src/sim/talents.js';
import { PATH, PATHN } from '../src/sim/pathkit.js';
let pass = 0, fail = 0;
const ok = (c, name, extra = '') => { if (c) pass++; else { fail++; console.log('FAIL ' + name + (extra ? '  ' + extra : '')); } };
const HP = 1e12;
function setup(spec, spots, seed = 5, type = 'grunt') {
  const w = new World({ seed, mode: 'explore', cls: SPECS[spec].cls, save: { v: 2, level: 80 } }), p = w.player;
  w.command({ type: 'chooseSpec', id: spec }); for (let i = 0; i < 4; i++) w.step(CONFIG.TICK);
  w.map.safe = false; w.enemies.length = 0; p.autoAttack = false;
  const foes = spots.map(([dx, dz, hp]) => { const e = w.spawnEnemy(type, { x: p.x + dx, z: p.z + dz, level: p.level }); e.x = e.px = p.x + dx; e.z = e.pz = p.z + dz; e.maxHp = HP; e.hp = hp ?? HP; e.state = 'recover'; e.t = 1e9; e.atkCds = {}; return e; });
  const all = [];
  const run = (secs) => { const evs = []; for (let i = 0; i < Math.round(secs * 60); i++) { w.step(CONFIG.TICK); for (const ev of w.events) { evs.push(ev); all.push(ev); } w.events.length = 0; for (const e of foes) if (!e.dead && e.state !== 'stunned') { e.state = 'recover'; e.t = 1e9; } } return evs; };
  const cast = (slot, x, z, free = false) => { p.cd[slot] = 0; p.castLock = 0; w.command({ type: 'cast', slot, free, x: p.x + x, z: p.z + z }); };
  const again = (slot, x, z) => { p.castLock = 0; w.command({ type: 'cast', slot, x: p.x + x, z: p.z + z }); };
  const took = (e) => (e.dead ? HP : HP - e.hp);
  run(0.05);
  return { w, p, foes, run, cast, again, took, all };
}
const evs = (A, k) => A.all.filter((e) => e.type === 'path' && e.k === k);
const boss = (spec, spots, seed = 5) => { const A = setup(spec, spots, seed, 'boss3'); for (const e of A.foes) { e.state = 'recover'; e.t = 1e9; } A.p.stats.crit = 0; return A; };
const sit = (A) => { for (const e of A.foes) if (!e.dead) { e.state = 'recover'; e.t = 1e9; } };
{ // every word is on a key that has it, short, and no other class's skill carries one
  for (const [spec, P] of Object.entries(PATH)) { const A = setup(spec, [[5, 0]]); for (const slot of Object.keys(P)) { const w = A.w.as(A.w.cur, () => A.w.pathOf(slot)); ok(w === P[slot], `${SPECS[spec].name} ${slot}: ${P[slot].name} is on its key`); ok(P[slot].text.length <= 170, `${P[slot].name}: said shortly`, String(P[slot].text.length)); } }
  // (2.43.0: the Mages have theirs too; 2.42.0 said they had none)
  const N = setup('assassin', [[5, 0]]); ok(!N.w.pathOf('x'), 'the Assassin keeps her Whirl of Blades: nothing on R');
}
{ // Berserker: Red Ground
  const A = setup('berserker', [[2, 0]]); A.cast('x', 2, 0); A.run(0.1); A.again('x', 2, 0); A.run(0.1); const as0 = A.p.stats.as, t0 = A.took(A.foes[0]);
  ok(evs(A, 'ground').length === 1 && A.p.redGround, 'Red Ground: the ground stays open and he is on it');
  A.p.x = A.p.px = A.foes[0].x + 1; A.run(2.1); ok(A.took(A.foes[0]) > t0, 'it bleeds what stands on it');
  A.p.x = A.p.px += 14; A.run(0.1); ok(!A.p.redGround && A.p.stats.as < as0, 'off it, he slows again', `${as0} ${A.p.stats.as}`);
  A.run(4); ok(!A.w.pathGrounds.length, 'and in five seconds it closes');
}
{ // Bulwark: Held Ground
  const A = setup('bulwark', [[2, 0], [-2, 0]]); A.p.reck = 0; A.cast('x', 2, 0); A.run(0.1); A.again('x', 2, 0); A.run(0.05);
  ok(A.p.reck === 2, 'Held Ground: each enemy thrown down is a Reckoning', String(A.p.reck));
  ok(A.w.as(A.w.cur, () => A.w.pathGuard(null)) === 1 - PATHN.dr, 'on it she takes less'); A.p.x = A.p.px += 12; ok(A.w.as(A.w.cur, () => A.w.pathGuard(null)) === 1, 'off it she does not');
}
{ // Samurai: Crossing Line
  const line = (pts) => { const A = setup('samurai', [[3, 0]]), e = A.foes[0]; e.woundT = 0; e.woundN = 0; A.w.as(A.w.cur, () => { A.p.fissure = { slot: 'x', dmg: 10, pts: pts.map(([x, z]) => [e.x + x, e.z + z]), until: A.w.time + 1 }; A.p.x = e.x + pts.at(-1)[0]; A.p.z = e.z + pts.at(-1)[1]; A.w.fissureErupt(); }); return e.woundN; };
  const once = line([[-3, 0], [-1.5, 0], [0, 0], [1.5, 0], [3, 0]]), twice = line([[-3, 0], [0, 0], [3, 0], [3, 1], [0, 0], [-3, 0]]);
  ok(twice === once + 1, 'Crossing Line: a wound for each pass through it', `${once} ${twice}`);
}
{ // the Warriors and something too heavy to lift
  const B = boss('berserker', [[3, 0]]), b0 = Math.atan2(B.p.z - B.foes[0].z, B.p.x - B.foes[0].x); B.cast('c', 3, 0); B.run(0.05); ok(B.p.round && B.p.hideT > 0, 'Round the Giant: he is on his way round, out of reach'); B.run(0.5);
  const b1 = Math.atan2(B.p.z - B.foes[0].z, B.p.x - B.foes[0].x), turn = Math.abs(Math.atan2(Math.sin(b1 - b0), Math.cos(b1 - b0)));
  ok(!B.p.round && turn > 2.6 && B.took(B.foes[0]) > 0, 'and comes out at its back', turn.toFixed(2));
  const W = boss('bulwark', [[3, 0]]); W.p.reck = 0; W.cast('c', 3, 0); W.run(0.05); const e = W.foes[0];
  ok(W.w.as(W.w.cur, () => W.w.pathGuard(e)) === 1 - PATHN.lockDr && W.p.reck === 1, 'Lock Shields: its blow does half and is a Reckoning', String(W.p.reck)); { const t0 = W.took(e); W.cast('z', 3, 0); W.run(0.5); ok(W.took(e) > t0 && W.p.cd.z > 0, 'and she can still strike while they are locked (p.lockT is a grab\'s: the same name silenced her for good)'); } W.run(PATHN.lock + 0.1); ok(W.w.as(W.w.cur, () => W.w.pathGuard(e)) === 1, 'until the lock is over');
  const S = boss('samurai', [[3, 0]]); S.p.cd.q = 5; S.foes[0].woundN = 0; S.cast('c', 3, 0); S.run(0.3); ok(S.foes[0].woundN >= 2 && S.p.x > S.foes[0].x && !(S.p.cd.q > 0), 'Drawn Past: behind it, two wounds, Iai Slash ready', `${S.foes[0].woundN} ${S.p.cd.q}`);
}
{ // Archer: Tripline
  const A = boss('sharpshooter', [[6, 0]]); A.w.as(A.w.cur, () => A.w.tripOne({ slot: 'x', dmg: 10, trip: [] }, A.foes[0])); ok(A.foes[0].wyrm && A.foes[0].wyrm.n === 1, 'Marked Line: a Wyrmmark on what the rope trips');
  const W = setup('windrunner', []); W.w.obstacles = []; W.cast('x', 9, 0); W.run(0.3); W.p.cd.e = 5; const f = W.w.spawnEnemy('grunt', { x: W.p.x + 9, z: W.p.z + 1, level: W.p.level }); f.x = W.p.snare.x; f.z = W.p.snare.z + 2.5; f.hp = f.maxHp = HP; f.state = 'recover'; f.t = 1e9; W.again('x', 9, 0); W.run(0.8);
  ok(evs(W, 'gust').length === 1 && !(W.p.cd.e > 0) && f.hp < HP, 'On the Wind: a gust where she lands, and her roll', `${evs(W, 'gust').length} ${W.p.cd.e} ${HP - f.hp} ${f.state} ${f.x} ${f.z} ${JSON.stringify(evs(W, 'gust'))}`);
  const G = setup('grovekeeper', []); G.w.obstacles = []; G.w.turrets = []; G.cast('x', 9, 0); G.run(0.3); G.again('x', 9, 0); G.run(0.5); ok(G.w.turrets.length === 1, 'Taking Root: a spirit where the arrow stuck', String(G.w.turrets.length));
}
{ // Archer: Bank Shot
  const wall = (A, x, z) => A.w.obstacles.push({ x: A.p.x + x, z: A.p.z + z, r: 1.2, kind: 'rock' });
  const A = setup('sharpshooter', [[-6, 0]]); A.w.obstacles = []; A.p.stats.crit = 0; wall(A, 6, 0); A.all.length = 0; A.cast('c', 6, 0, true); A.run(0.2); ok(A.all.some((e) => e.type === 'damage' && e.crit && e.id === A.foes[0].id), 'Called Angle: struck after a rebound, always a crit');
  const W = setup('windrunner', [[2, 6]]); W.w.obstacles = []; wall(W, 6, 0); const t0 = W.took(W.foes[0]); W.cast('c', 6, 0, true); W.run(0.6); ok(evs(W, 'split').length === 1 && W.took(W.foes[0]) > t0, 'Split Wind: an arrow of the wind at the rebound');
  const G = setup('grovekeeper', [[4, 5]]); G.w.obstacles = []; G.w.turrets = []; G.w.as(G.w.cur, () => G.w.placeTurret(G.p.x + 6, G.p.z)); const id = G.w.turrets[0].id; G.cast('c', 6, 0, true); G.run(0.1); const cast = G.all.find((e) => e.type === 'sig' && e.sig === 'bank' && e.k === 'cast');
  ok(cast && cast.path.length > 1 && evs(G, 'volley').length === 1 && G.w.turrets[0].id === id, 'Through the Grove: it turns off her own spirit, and the spirit looses a volley', cast && String(cast.path.length));
}
{ // Rogue
  const A = setup('assassin', [[6, 0]]); A.cast('c', 6, 0); A.run(0.2); A.p.cd.q = 5; A.again('c', 6, 0); A.run(0.1); ok(A.foes[0].exposedT > 3 && !(A.p.cd.q > 0), 'Left Open: Exposed, and Shadowstrike ready', `${A.foes[0].exposedT} ${A.p.cd.q}`);
  const C = setup('corsair', [[6, 0]]); C.cast('c', 6, 0); C.run(0.2); C.again('c', 6, 0); C.run(0.1); const lit = (C.w.casks || []).filter((c) => c.fuseAt).length, t0 = C.took(C.foes[0]); C.run(0.8); ok(lit === 1 && C.took(C.foes[0]) > t0, 'Parting Gift: a lit cask under what he swapped there', `${lit} ${C.took(C.foes[0]) - t0}`);
  const D = setup('corsair', [[5, 0]]); D.foes[0].state = 'windup'; D.foes[0].t = 5; D.foes[0].atk = { name: 'x', parryable: true }; D.cast('x', 5, 0); D.w.step(CONFIG.TICK); ok(D.p.sureSix, 'Stolen Luck: the dice are loaded'); D.p.castLock = 0; D.p.dash = null; D.all.length = 0; D.cast('q', 5, 0); D.run(0.1); ok(D.all.some((e) => e.type === 'jackpot') && !D.p.sureSix, 'and the next skill is a Jackpot');
}
{ // Mage: the Fan (2.43.0)
  const fan = (A) => A.w.projectiles.filter((q) => !q.dead && q.sig === 'fan');
  const L = setup('leymage', [[-5, 0], [5, 0]]); L.w.as(L.w.cur, () => { L.p.ley = { x: L.p.x, z: L.p.z, r: 4.5, t: 9 }; }); L.run(0.1); const r0 = L.p.reso || 0; L.cast('x', 5, 0); L.run(0.8);
  ok(evs(L, 'turn').length === 1 && L.took(L.foes[0]) > 0 && L.took(L.foes[1]) > 0 && L.p.reso > r0, 'Full Turn: from inside her Circle it strikes in front and behind, and is a Resonance', `${L.took(L.foes[0])} ${L.took(L.foes[1])} ${L.p.reso}`);
  const L2 = setup('leymage', [[-5, 0], [5, 0]]); L2.p.ley = null; L2.cast('x', 5, 0); L2.run(0.8); ok(!evs(L2, 'turn').length && L2.took(L2.foes[0]) === 0, 'outside it, only the way she aims');
  const P = setup('pyromancer', [[9, 0]]); P.cast('x', 6, 0); P.run(0.8); const f0 = fan(P).map((q) => q.x), n = f0.length; P.cast('x', 6, 0); P.run(0.05); ok(n > 0 && evs(P, 'bellows').length === 1 && Math.max(...fan(P).map((q) => q.x)) > Math.max(...f0) + 3, 'Bellows: the next fan blows her fires forward');
  const F = setup('frostbinder', [[7, 0]]); F.cast('x', 7, 0); F.run(0.8); ok(evs(F, 'slip').length >= 1, 'Black Ice: what stands on it slips'); const q = fan(F)[0], ms = F.p.stats.ms; F.p.x = F.p.px = q.x; F.p.z = F.p.pz = q.z; F.run(0.05); ok(F.p.onRime && F.p.stats.ms > ms * 1.1, 'and she runs on it', `${ms} ${F.p.stats.ms}`); F.run(4); ok(!F.p.onRime && Math.abs(F.p.stats.ms - ms) < 0.5, 'until it is gone');
}
{ // Mage: the Sigil
  const close = (A, pts) => { A.cast('c', ...pts[0], true); A.run(0.15); A.again('c', ...pts[1]); A.run(0.15); A.again('c', ...pts[2]); A.run(0.1); };
  const tri = [[2, -4], [8, -4], [5, 5]];
  const L = setup('leymage', [[5, 0]]); L.p.ley = null; close(L, tri); ok(L.p.ley && L.p.ley.t > 5 && evs(L, 'ring').length === 1, 'Drawn Circle: with none standing it draws one'); L.p.cd.c = 0; const r0 = L.p.reso || 0; close(L, tri); ok(L.p.reso >= Math.min(5, r0 + 2), 'closed round it, two Resonance', `${r0} ${L.p.reso}`);
  const lit = setup('pyromancer', [[5, 0]]), dark = setup('pyromancer', [[5, 0]]); for (const A of [lit, dark]) A.p.stats.crit = 0; lit.w.projectiles.push(...[0, 1, 2].map((i) => ({ id: 9000 + i, owner: 'player', kind: 'sig', sig: 'fan', el: 'fire', pid: lit.w.cur.pid, x: lit.p.x + 5, z: lit.p.z + i * 0.5 - 1, px: 0, pz: 0, vx: 0, vz: 0, radius: 0.1, life: 9, next: 99, t: 0, dmg: 0, hit: new Set(), slot: 'x' })));
  close(lit, tri); close(dark, tri); ok(evs(lit, 'kiln').length === 1 && evs(lit, 'kiln')[0].pts.length === 3 && !lit.w.projectiles.some((q) => q.id >= 9000 && !q.dead) && !evs(dark, 'kiln').length, 'Kiln: every fire inside goes up with it');
  const F = setup('frostbinder', [[5, -1]]); close(F, tri); const e = F.foes[0]; ok(F.p.sigilWalls, 'its edges stand'); for (let i = 0; i < 60; i++) { e.x += 0.12; F.w.step(CONFIG.TICK); } const outside = (e.x - F.p.x) > 8.5; ok(!outside, 'Walled In: what is inside stays inside', (e.x - F.p.x).toFixed(1)); F.run(2.5); for (let i = 0; i < 60; i++) { e.x += 0.12; F.w.step(CONFIG.TICK); } ok(e.x - F.p.x > 8.5, 'until they melt');
}
// ------------------------------------------------------------------ (2.44.0) an ultimate worth pressing
{ // Corsair: the die he rolls loads his ship
  const A = boss('corsair', [[6, 0]]); A.w.as ? A.w.as(A.w.cur, () => A.w.enterForm('corsair')) : A.w.enterForm('corsair'); A.run(0.2); sit(A);
  A.cast('q', 6, 0); A.run(1.2); const G = evs(A, 'guns');
  ok(G.length >= 1 && G.every((g) => g.n >= 1 && g.n <= 6), 'Ghost Tide: a skill of his rolls the guns', JSON.stringify(G.map((g) => g.n)));
  const n0 = evs(A, 'guns').length, c0 = A.all.filter((e) => e.type === 'cannons' && e.pts.length === 1).length; A.p.sureSix = 1; A.cast('q', 6, 0); A.run(0.1); const six = evs(A, 'guns').slice(n0);
  ok(six.length === 1 && six[0].n === 6, 'a Jackpot is all six', JSON.stringify(six)); A.run(1);
  ok(A.all.filter((e) => e.type === 'cannons' && e.pts.length === 1).length - c0 >= 6, 'and each is a ball that lands');
  const B = boss('corsair', [[6, 0]]); B.cast('q', 6, 0); B.run(1); ok(!evs(B, 'guns').length, 'on foot he has no ship to load');
}
{ // Grovekeeper: her spirits loose with her Thorn Volley
  const volley = (spirits) => { const A = boss('grovekeeper', [[7, 0]]); A.w.turrets = []; for (let i = 0; i < spirits; i++) { A.cast('q', 1 + i, 2); A.run(0.4); } const n = A.w.turrets.length; A.w.as(A.w.cur, () => A.w.enterForm('grovekeeper')); A.run(0.1); sit(A); A.w.projectiles.length = 0; A.cast('q', 7, 0); A.w.step(CONFIG.TICK); return [n, A.w.projectiles.filter((p) => p.kind === 'shot2' && p.slot === 'q').length]; };
  const [n0, a] = volley(0), [n1, b] = volley(1);
  ok(n0 === 0 && n1 >= 1 && b === a + 2 * n1, 'Thorn Volley: two more from every spirit standing', `${n0}:${a} ${n1}:${b}`);
}
{ // Pyromancer: her fires feed the Phoenix
  const flock = (lit) => { const A = boss('pyromancer', [[8, 0]]); A.w.as(A.w.cur, () => A.w.enterForm('pyromancer')); A.run(0.05); if (lit) A.w.zones.push({ x: A.p.x + 4, z: A.p.z + 3, radius: 2, left: 9, dur: 9, next: 0, tick: 0.5, dmg: 0, burn: 1, slow: 0, slowDur: 0, slot: 'x', tele: null, fire: true, pid: A.w.cur.pid }); let n = 0; const ids = new Set(); for (let i = 0; i < 180; i++) { sit(A); A.w.step(CONFIG.TICK); A.w.events.length = 0; for (const p of A.w.projectiles) if (p.fx === 'feathers' && !ids.has(p.id)) { ids.add(p.id); n++; } } return n; };
  const a = flock(false), b = flock(true); ok(b >= a + 2, 'each fire on the ground gives the Phoenix a feather a second', `${a} ${b}`);
}
{ // no ultimate is worth less than leaving the key alone (the Corsair's was: he dealt 28% more in a fight he never became the Ghost Captain in)
  const { execFileSync } = await import('node:child_process'), dps = (spec, off) => JSON.parse(execFileSync('node', [new URL('./bench-dps.mjs', import.meta.url).pathname, spec], { env: { ...process.env, JSON: '1', AVG: '1', MID: '1', PCT1: '1', LEVEL: '100', RARITY: '4', PLUS: '5', JOB: '1', ENL: '2', SEEDS: '6', SECS: '120', OFF: off } }).toString().split('\n').find((l) => l.startsWith('JSON ')).slice(5)).dps;
  for (const spec of Object.keys(SPECS)) { const w = dps(spec, ''), o = dps(spec, 'r'); ok(w > o * 1.04, `${SPECS[spec].name}: the ultimate is worth pressing`, `${(100 * (w / o - 1)).toFixed(0)}%`); }
}
{ // (2.45.0) what lies on the ground lies on the land: a flat square on a slope was half under the hill
  const { readFileSync } = await import('node:fs'), src = readFileSync(new URL('../src/render/vfx.js', import.meta.url), 'utf8');
  for (const f of ['FAN_FS', 'DISC_FS', 'DECAL_FS']) ok(src.includes(`vertexShader: LAND_VS, fragmentShader: ${f}`), `${f} is laid over the hills`);
  ok(src.includes('vertexShader: flat ? LAND_VS : ARC_VS, fragmentShader: RING_FS'), 'and so is a ring');
  ok(!/PlaneGeometry\(2, 2\)|unitPlane = new THREE\.PlaneGeometry\(1, 1\)/.test(src), 'with points enough inside it to bend');
}
console.log(`path kits: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
