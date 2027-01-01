// (1.73) Skill-shots aim themselves (src/sim/aim.js): Ko Ko, "all skill-shot skills should auto aim by default unless
// otherwise stated" / "nearest enemy to player or cursor".
// (1.74.15) "enemies near cursor first, then enemies near the player if no enemies near cursor".
import './helpers/legacy-skills.mjs'; // (skills rework) the old way of opening skills, for checks written before the tree
import { World } from '../src/sim/world.js';
import { CONFIG } from '../src/config.js';
import { SPECS } from '../src/sim/talents.js';
import { AIM, FREE_AIM, aimsItself, arriveTime, LEAD } from '../src/sim/aim.js';
import { cleanCommand } from '../src/sim/cmdguard.js';
let pass = 0, fail = 0;
const ok = (c, name, extra = '') => { if (c) pass++; else { fail++; console.log('FAIL ' + name + (extra ? '  ' + extra : '')); } };
const make = (cls, spec, castTimes = false) => { const w = new World({ seed: 7, mode: 'explore', cls, castTimes, save: { v: 2, level: 60 } }); w.command({ type: 'chooseSpec', id: spec }); for (let i = 0; i < 4; i++) w.step(CONFIG.TICK); w.map = { ...w.map, safe: false }; w.enemies.length = 0; w.player.autoAttack = false; return w; };
const run = (w, secs) => { const ev = []; for (let i = 0; i < Math.round(secs * 60); i++) { w.step(CONFIG.TICK); ev.push(...w.events); w.events.length = 0; } return ev; };
const foe = (w, dx, dz) => { const p = w.player, e = w.spawnEnemy('grunt', { x: p.x + dx, z: p.z + dz, level: 60 }); run(w, 1.5); e.x = e.px = p.x + dx; e.z = e.pz = p.z + dz; e.noAcquire = true; return e; };
const near = (a, b) => Math.abs(a - b) < 1e-9;
{ // the rule, on Frost Lance (26 m)
  const w = make('mage', 'frostbinder'), p = w.player, L = w.kit.q;
  ok(L.type === 'lance' && aimsItself(L), 'Frost Lance aims itself');
  ok(w.aimFor('q', p.x + 10, p.z)[2] === null && near(w.aimFor('q', p.x + 10, p.z)[0], p.x + 10), 'with nobody about it goes where you point');
  const a = foe(w, 12, 6), b = foe(w, -5, 0);
  let r = w.aimFor('q', a.x + 2, a.z - 1);
  ok(r[2] === a.id && near(r[0], a.x) && near(r[1], a.z), 'an enemy close to the cursor is the one it goes at (not the one nearer you)');
  r = w.aimFor('q', p.x, p.z + 15);
  ok(r[2] === b.id, 'no enemy by the cursor: the one nearest you', `got ${r[2]} want ${b.id}`);
  b.x = b.px = p.x - 40; a.x = a.px = p.x + 40;
  r = w.aimFor('q', p.x, p.z + 15);
  ok(r[2] === null, 'out of its reach, nobody is aimed at');
  ok(cleanCommand({ type: 'cast', sure: true, slot: 'q', x: 1, z: 2, free: true }), 'a cast aimed by hand gets in at the door');
}
{ // it lands: Flush (2.86.0; it was Piercing Shot), pointed the wrong way, still finds the enemy beside you
  const w = make('archer', 'sharpshooter'), p = w.player, e = foe(w, 0, 7);
  p.cd.z = 0; const hp0 = e.hp;
  w.command({ type: 'cast', sure: true, slot: 'z', x: p.x - 10, z: p.z - 3 }); run(w, 1);
  ok(e.hp < hp0, 'pointed away, a skill-shot still goes at the enemy nearest you', `${hp0} -> ${e.hp}`);
  const v = make('archer', 'sharpshooter'), P = v.player, f = foe(v, 0, 7); P.cd.z = 0; const h0 = f.hp;
  v.command({ type: 'cast', sure: true, slot: 'z', x: P.x - 10, z: P.z - 3, free: true }); run(v, 1);
  ok(f.hp === h0, 'aimed by hand (Settings off), it goes where you pointed');
}
{ // otherwise stated: moving yourself goes where you point
  const w = make('mage', 'frostbinder'), p = w.player; foe(w, 6, 0);
  ok(!aimsItself(w.kit.e) && w.aimFor('e', p.x - 6, p.z)[2] === null, 'Rimestep (a blink) goes where you point, not at an enemy');
}
{ // a cast bar keeps its enemy
  const w = make('mage', 'frostbinder', true), p = w.player;
  const slot = Object.keys(w.kit).find((k) => w.kit[k] && aimsItself(w.kit[k]) && w.castTimeOf(k) > 0 && w.abilityUnlocked(k));
  const e = foe(w, 8, 0); p.cd[slot] = 0; p.castLock = 0;
  w.command({ type: 'cast', sure: true, slot, x: p.x, z: p.z + 12 }); run(w, 1 / 60 * 2);
  ok(p.casting && p.casting.aimId === e.id, `${w.kit[slot].name}: its cast bar remembers the enemy it aimed at`);
}
{ // every kind named as going where you point is a real skill's (a misspelt one would aim itself without anyone knowing)
  const kinds = new Set(); let aimed = 0, free = 0;
  const heroes = [...Object.entries(SPECS).map(([id, S]) => [S.cls, id]), ...[...new Set(Object.values(SPECS).map((S) => S.cls))].map((c) => [c, null])]; // (and each class before its subclass)
  for (const [cls, id] of heroes) {
    const w = new World({ seed: 1, mode: 'explore', cls, save: { v: 2, level: 60 } }); if (id) w.command({ type: 'chooseSpec', id }); w.step(CONFIG.TICK);
    for (const d of Object.values(w.kit)) { if (!d || !d.type) continue; kinds.add(d.type === 'sig' ? d.sig : d.type); if (d.range > 0 && !d.passive) { if (aimsItself(d)) aimed++; else free++; } }
  }
  const missing = [...FREE_AIM].filter((k) => !kinds.has(k));
  ok(!missing.length, 'every hand-aimed kind is a real skill kind', missing.join(','));
  ok(aimed > free && free >= 10, `most aimed skills aim themselves (${aimed} do; ${free} go where you point)`);
  ok(AIM.pick > 0 && AIM.slack >= 0, 'the pick and slack are set');
}
{ // (1.74.15) Ko Ko: "enemies near cursor first, then enemies near the player if no enemies near cursor"
  const w = make('mage', 'frostbinder'), p = w.player, L = w.kit.q, reach = L.range + AIM.slack;
  const far = foe(w, reach + 6, 0), close = foe(w, -4, 0);
  let r = w.aimFor('q', far.x + 1, far.z);
  ok(r[2] === far.id, 'an enemy at the cursor beyond reach is still the one aimed at, not the one nearest you', `got ${r[2]} want ${far.id}, near ${close.id}`);
  ok(r[0] > p.x, '...so the shot goes its way');
  r = w.aimFor('q', p.x, p.z + 20);
  ok(r[2] === close.id, 'with no enemy near the cursor, the one nearest you', `got ${r[2]}`);
  const inR = foe(w, reach - 3, 2);
  r = w.aimFor('q', (far.x + inR.x) / 2 + 0.6, (far.z + inR.z) / 2);
  ok(r[2] === inR.id || r[2] === far.id, 'two enemies by the cursor: one of them, never the one by you', `got ${r[2]}`);
  // the shared picker behind targeted skills: the one pointed at, or none, never a stranger nearer you
  const def = { range: 8 };
  const s = make('rogue', 'assassin'), q = s.player, f2 = foe(s, 14, 0), n2 = foe(s, -3, 0);
  ok(s.foeFor(f2.x, f2.z, 3.5, 8) === null, 'a strike pointed at an enemy out of its reach finds none (it says so), not the one beside you');
  ok(s.foeFor(q.x, q.z + 15, 3.5, 8) === n2, 'pointed at nobody, the strike takes the one nearest you');
  ok(s.foeFor(n2.x + 0.5, n2.z, 3.5, 8) === n2, 'pointed at one in reach, that one');
  ok(s.strikeTargetFor('q', { range: 8 }, f2.x, f2.z) === null && def.range === 8, 'strikeTargetFor follows it');
}
{ // (1.84) a shot leads a running enemy: aimed where it will be when the shot gets there
  const w = make('mage', 'leymage'), p = w.player; // (Ley Bolt: a bolt that flies)
  const slot = Object.keys(w.kit).find((k) => w.kit[k] && w.kit[k].type === 'bolt' && w.abilityUnlocked(k));
  const B = w.kit[slot];
  const e = foe(w, 14, 0);
  const v = 8; // m/s, across your line of fire
  e.px = e.x; e.pz = e.z - v * CONFIG.TICK;
  const r = w.aimFor(slot, e.x, e.z), T = arriveTime(B, Math.hypot(e.x - p.x, e.z - p.z));
  ok(r[2] === e.id && r[1] - e.z > v * T * 0.8 && r[1] - e.z < v * LEAD.time + 0.01, `${B.name} leads it: aimed ${(r[1] - e.z).toFixed(2)} m ahead (it moves ${(v * T).toFixed(2)} m while the shot flies)`);
  // (2.83.0) the Ley Mage has none left; (2.86.0) nor the Sharpshooter: a Windrunner's Headwind
  const w2 = make('archer', 'windrunner'), e2 = foe(w2, 9, 0); e2.px = e2.x; e2.pz = e2.z - v * CONFIG.TICK; const inst = Object.keys(w2.kit).find((k) => w2.kit[k] && ['cone', 'line', 'strike'].includes(w2.kit[k].type) && aimsItself(w2.kit[k]));
  ok(!!inst && near(w2.aimFor(inst, e2.x, e2.z)[1], e2.z), 'an instant skill (a line, a cone, a strike) aims where it stands', inst && w2.kit[inst].name);
  e.px = e.x - 2; e.pz = e.z; // flung 2 m in a step (120 m/s): a blink or a knockback, not running
  const f = w.aimFor(slot, e.x, e.z);
  ok(near(f[0], e.x) && near(f[1], e.z), 'a foe that blinked or was flung is not led');
  // and it lands: the same shot, cast at a foe running across your line, hits it; aimed by hand at where it stood, misses
  const shoot = (free) => {
    const u = make('mage', 'leymage'), q = u.player;
    const g = foe(u, 14, 0);
    g.state = 'stunned'; g.stunT = 1e9; g.maxHp = g.hp = 1e9;
    const step = () => { g.z += v * CONFIG.TICK; };
    for (let i = 0; i < 3; i++) { u.step(CONFIG.TICK); step(); }
    u.p0 = q.cd[slot] = 0;
    u.command({ type: 'cast', sure: true, slot, x: g.x, z: g.z, free });
    for (let i = 0; i < 60; i++) { u.step(CONFIG.TICK); step(); }
    return g.hp < g.maxHp;
  };
  ok(shoot(false), 'auto-aimed, the shot meets the running foe');
  ok(!shoot(true), '(aimed by hand at where it stood, it misses: the lead is what hit)');
}
console.log(`aim: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
