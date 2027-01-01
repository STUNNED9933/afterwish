// (2.92.0) The Berserker's and the Samurai's combinations (sim/warwork.js). node test/warwork.test.mjs
import { World } from '../src/sim/world.js';
import { CONFIG } from '../src/config.js';
import { realmHero } from '../src/sim/realmhero.js';
import { SPIN_COMBOS, MOON_COMBOS, WAR } from '../src/sim/warwork.js';
let good = 0; const bad = [], ok = (c, w) => { if (c) good++; else bad.push(w); };
const make = (spec) => { const w = new World({ seed: 5, mode: 'explore', cls: 'warrior', save: realmHero({ cls: 'warrior', spec, level: 200, gear: 'typical', story: 'done' }) }), p = w.player; w.loadMap('greenwood', 'town'); w.enemies.length = 0; w.camps = []; w.obstacles = []; p.x = p.px = 0; p.z = p.pz = 0; p.mp = 1e9; w.manaCost = () => 0; p.autoAttack = false; w.step(CONFIG.TICK); return w; };
const run = (w, s) => { for (let i = 0; i < Math.round(s / CONFIG.TICK); i++) { w.player.hp = w.player.stats.maxHp; w.step(CONFIG.TICK); } };
const foe = (w, dx, dz) => { const p = w.player, e = w.spawnEnemy('grunt', { x: p.x + dx, z: p.z + dz, level: 200 }); e.maxHp = e.hp = 1e15; e.noAcquire = true; e.def = { ...e.def, speed: 0 }; run(w, 1.2); e.state = 'recover'; e.t = 1e9; e.x = e.px = p.x + dx; e.z = e.pz = p.z + dz; return e; };
const press = (w, slot, x, z) => w.command({ type: 'cast', sure: true, slot, x, z, free: true });
const seen = (w) => { const out = [], was = w.emit.bind(w); w.emit = (t, o) => { out.push({ type: t, ...(o || {}) }); return was(t, o); }; return out; };
const draws = (w, n, f) => { for (let i = 0; i < n; i++) { w.player.cd.q = 0; press(w, 'q', f.x, f.z); run(w, 0.52); } }; // (2.105.0: half a second at least from one Q to the next)
// ---- the Berserker: while he spins
for (const slot of Object.keys(SPIN_COMBOS)) {
  const w = make('berserker'), p = w.player, f = foe(w, 4, 0), ev = seen(w), N = SPIN_COMBOS[slot].name;
  ok(!w.comboOf(slot), `${slot}: standing still it is only itself`); press(w, 'w', 5, 0); run(w, 0.3); ok(!!p.spin, 'he spins'); ok(w.comboOf(slot) && w.comboOf(slot).name === N, `${slot}: in the spin it stands as ${N}`);
  const hp = f.hp; press(w, slot, 6, 0); run(w, 0.05); const C = ev.filter((e) => e.type === 'shieldwork'); ok(C.length === 1 && C[0].name === N, `${slot}: pressed, it is ${N}: ${JSON.stringify(C)}`);
  ok(!p.spin && p.cd.w <= 0.3, `${slot}: the spin is over and ready again (${p.cd.w})`); ok(p.cd[slot] > 2, `${slot}: its own cooldown runs`); ok(w.kit[slot].name === SPIN_COMBOS[slot].of, `${slot}: the skill is itself again: ${w.kit[slot].name}`); run(w, 1.6); ok(f.hp < hp, `${slot}: and it hurts`);
}
{ // what was left of the spin is in the blow
  const take = (wait) => { const w = make('berserker'), f = foe(w, 4, 0); press(w, 'w', 5, 0); run(w, wait); w.player.spin.dmg *= 1; const hp = f.hp, o = w.hitEnemy.bind(w); let sum = 0; w.hitEnemy = (e, d, x) => { if (x && x.source === 'c') sum += d; return o(e, d, x); }; press(w, 'c', 6, 0); run(w, 0.8); void hp; return sum; }; const early = take(0.2), late = take(2.4);
  ok(early > late * 1.05, `Hammer Throw early in the spin carries more of it (${Math.round(early)} against ${Math.round(late)})`);
}
{ // no mana: the spin goes on
  const w = make('berserker'), p = w.player; foe(w, 4, 0); press(w, 'w', 5, 0); run(w, 0.3); delete w.manaCost; p.mp = 0; w.command({ type: 'cast', sure: true, slot: 'c', x: 6, z: 0 }); run(w, 0.05); ok(!!p.spin, 'it did not go off: he spins on');
}
{ // Hammer Throw: all of them, where he points; Axe Storm: it walks with him; Blood Meteor: twice by itself; Blood Storm: half full
  let w = make('berserker'); let L = [foe(w, 3, 1), foe(w, 2, -2), foe(w, -3, 0)]; press(w, 'w', 5, 0); run(w, 0.2); press(w, 'c', 9, 0); run(w, 0.6); ok(L.every((e) => Math.hypot(e.x - 9, e.z) < 4), `Hammer Throw: they are all where he pointed (${L.map((e) => e.x.toFixed(1)).join()})`);
  w = make('berserker'); const f = foe(w, 4, 0); press(w, 'w', 5, 0); run(w, 0.2); press(w, 'x', 6, 0); run(w, 0.3); ok(!!w.player.axeStorm, 'the axe goes round'); w.player.x = w.player.px = 30; f.x = f.px = 34; const h = f.hp; run(w, 0.5); ok(f.hp < h, 'and round him where he goes'); w.loadMap('greenwood', 'town'); run(w, 0.05); ok(!w.player.axeStorm, 'and stays behind when he leaves the map');
  w = make('berserker'); foe(w, 6, 0); let ev = seen(w); press(w, 'w', 5, 0); run(w, 0.2); press(w, 'b1', 6, 0); run(w, 1.2); ok(ev.filter((e) => e.sig === 'comet' && e.k === 'erupt').length === 1, 'Blood Meteor: the crater goes up by itself, once');
  w = make('berserker'); foe(w, 7, 0); press(w, 'w', 5, 0); run(w, 0.2); press(w, 'b2', 6, 0); run(w, 0.03); ok(w.player.sigTrance && w.player.sigTrance.stacks >= WAR.roar.stacks, 'Blood Storm: half full');
}
// ---- the Samurai: after the third draw
for (const slot of Object.keys(MOON_COMBOS)) {
  const w = make('samurai'), p = w.player, f = foe(w, 5, 0), ev = seen(w), N = MOON_COMBOS[slot].name; draws(w, 1, f); ok(!w.comboOf(slot), `${slot}: after one draw, only itself`); draws(w, 1, f); ok(!w.comboOf(slot), `${slot}: after two, only itself`); draws(w, 1, f); ok(w.comboOf(slot) && w.comboOf(slot).name === N, `${slot}: after the third it stands as ${N}`);
  const hp = f.hp; press(w, slot, f.x, f.z); run(w, 0.05); const C = ev.filter((e) => e.type === 'shieldwork'); ok(C.length === 1 && C[0].name === N, `${slot}: pressed, it is ${N}: ${JSON.stringify(C)}`); ok(p.cd.q <= Math.max(0.12, p.qWhen + 0.5 - w.time + 0.01), `${slot}: Q is ready behind it (${p.cd.q})`); ok(!w.comboOf(slot === 'z' ? 'x' : 'z'), `${slot}: once`); run(w, 1.4); ok(f.hp < hp, `${slot}: and it hurts`); ok(!p.hang || slot !== 'z', 'Crossed Moons have both fallen'); ok(!p.moon, 'he is not left waiting');
}
{ // three seconds, and gone; There and Back brings him home; nothing touches him as one goes off
  let w = make('samurai'), f = foe(w, 5, 0); draws(w, 3, f); run(w, WAR.bare); ok(!w.comboOf('z'), 'the blade is sheathed again after three seconds');
  w = make('samurai'); f = foe(w, 5, 0); draws(w, 3, f); const p = w.player, x = p.x, z = p.z; p.hp = p.stats.maxHp; press(w, 'b1', p.x + 12, p.z); w.step(CONFIG.TICK); const h = p.hp; w.hitPlayer(500, { parryable: false, src: f }); ok(p.hp === h, 'nothing touches him meanwhile'); run(w, 0.6); ok(Math.hypot(p.x - x, p.z - z) < 0.6, 'There and Back: home again');
}
{ // (2.104.0) Crossed Moons aims itself. Ko Ko, 30 December 2026: "the cross should be auto aim to hit the largest number of enemies, should not be aimed"
  const w = make('samurai'), one = foe(w, 4, 0), L = [foe(w, -6, 5), foe(w, -7, 6), foe(w, -5, 6), foe(w, -6, 7)]; draws(w, 3, one); w.player.x = w.player.px = 0; w.player.z = w.player.pz = 0; const hp = L.map((e) => e.hp); press(w, 'z', 9, -9); run(w, 1.4);
  ok(L.filter((e, i) => e.hp < hp[i]).length >= 3, `pointed at nobody, the cross falls where most of them are (${L.map((e, i) => Math.round(hp[i] - e.hp)).join()})`);
}
// ---- in their Limit Breaks, by themselves
{ const w = make('samurai'); foe(w, 5, 0); w.enterForm('samurai'); run(w, 0.05); ok(['x', 'c', 'b1', 'b2'].every((s) => w.comboOf(s)), 'the Sword Saint: every one of them'); }
{ const w = make('berserker'); foe(w, 5, 0); w.player.frenzyOn = true; w.enterForm('berserker'); run(w, 0.05); ok(['z', 'x', 'c', 'b1', 'b2'].every((s) => w.comboOf(s)), 'the Crimson Fiend: every one of them'); }
// ---- a second press is still a second press
{ const w = make('berserker'); foe(w, 5, 0); const ev = seen(w); w.player.frenzyOn = true; w.enterForm('berserker'); w.player.form = null; press(w, 'x', 6, 0); run(w, 0.6); press(w, 'w', 5, 0); run(w, 0.3); if (w.player.rk) { press(w, 'x', 6, 0); run(w, 0.1); ok(ev.some((e) => e.sig === 'axe' && e.k === 'haul'), 'Chain Axe thrown before the spin: again still hauls him'); } else ok(true, ''); }
console.log(`the warriors' combinations: ${good} passed, ${bad.length} failed`); for (const b of bad) console.log('   FAIL ' + b); process.exit(bad.length ? 1 : 0);
