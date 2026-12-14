// (1.82) The Wishkin fights beside you (sim/kin.js): Heal, Attack and Guard stances, its own levels with a choice in
// each stance every five, and a collar, a charm and a bell of its own.
//   node test/kin.test.mjs
import './helpers/legacy-skills.mjs'; // (skills rework) the old way of opening skills, for checks written before the tree
import { World } from '../src/sim/world.js';
import { CONFIG } from '../src/config.js';
import { KIN, kinXpTo, kinNumbers, kinGear, cleanKin, rollKinItem, KIN_PICKS, KIN_TIERS } from '../src/sim/kin.js';
import { rebirthSave } from '../src/sim/rebirth.js';
import { starterWeapon } from '../src/sim/items.js';
import { geared } from './balance.mjs';
let pass = 0, fail = 0;
const ok = (c, name, extra = '') => { if (c) pass++; else { fail++; console.log('FAIL ' + name + (extra ? '  ' + extra : '')); } };

function setup(kin = {}, extra = {}) {
  const save = Object.assign(geared('warrior', 60, 3), { wishkin: true, kin20: true, pet: 'bunny', kin }, extra);
  const w = new World({ seed: 31, mode: 'explore', cls: 'warrior', save });
  for (let i = 0; i < 3; i++) w.step(CONFIG.TICK);
  w.goMap('greenwood', w.map.id);
  for (let i = 0; i < 3; i++) w.step(CONFIG.TICK);
  const p = w.player;
  p.arriveT = 0;
  p.autoAttack = false; // (the hero's own blows are not what is measured)
  w.enemies.length = 0;
  if (p.kin) { p.kin.xp = (kin && kin.xp) || 0; p.kin.lv = (kin && kin.lv) || 1; } // (a Husk downed on the way in counts for nothing here)
  const evs = [];
  const run = (s, keep = null) => { for (let i = 0; i < Math.round(s * 60); i++) { if (keep) keep(); w.step(CONFIG.TICK); evs.push(...w.events); w.events.length = 0; } };
  const foe = (dx = 3, dz = 0, hp = 1e9) => { const e = w.spawnEnemy('grunt', { x: p.x + dx, z: p.z + dz, level: 60 }); e.x = e.px = p.x + dx; e.z = e.pz = p.z + dz; e.maxHp = e.hp = hp; e.aggro = false; e.state = 'recover'; e.t = 1e9; e.atkCd = 1e9; return e; };
  return { w, p, run, foe, evs };
}

// ---- met, saved, cleaned
{
  const t = setup();
  ok(t.p.kin && t.p.kin.lv === 1 && t.p.kin.stance === null, 'a Wishkin starts at level 1, resting');
  t.w.command({ type: 'kinStance', stance: 'next' }); t.w.runCommands();
  ok(t.p.kin.stance === 'heal', 'U goes round: Heal first');
  t.w.command({ type: 'kinStance', stance: 'next' }); t.w.command({ type: 'kinStance', stance: 'next' }); t.w.command({ type: 'kinStance', stance: 'next' }); t.w.runCommands();
  ok(t.p.kin.stance === null, '...Attack, Guard, and back to resting');
  const c = cleanKin({ lv: 99, xp: -4, stance: 'dance', picks: { heal: { 5: 1, 10: 7 } }, gear: { collar: { slot: 'bell', stats: {} } }, bag: [{ slot: 'charm', r: 9, stats: { mend: 999, bogus: 3 } }] });
  ok(c.lv === KIN.maxLv && c.xp === 0 && c.stance === null && c.picks.heal[5] === 1 && c.picks.heal[10] === undefined && !c.gear.collar && c.bag[0].r === 6 && c.bag[0].stats.mend === 60 && !c.bag[0].stats.bogus, 'a save is cleaned');
}
// ---- Heal
{
  const t = setup({ stance: 'heal' });
  t.foe(4);
  t.p.hp = t.p.stats.maxHp * 0.6;
  const h0 = t.p.hp, N = kinNumbers(t.p.kin, t.p.stats.maxHp);
  t.run(N.healEvery + 0.3);
  ok(t.p.hp - h0 >= t.p.stats.maxHp * N.healPct * 0.95, 'Heal: in a fight it mends you every few seconds', `${Math.round(t.p.hp - h0)} of ${Math.round(t.p.stats.maxHp * N.healPct)}`);
  ok(t.evs.some((v) => v.type === 'kinAct' && v.kind === 'mend'), 'and is seen to');
  t.p.hp = t.p.stats.maxHp * 0.2;
  const low = t.p.hp;
  t.run(0.1);
  ok(t.p.hp - low >= t.p.stats.maxHp * N.healPct * KIN.heal.lowMult * 0.95 && t.p.kinLowCd > 0, 'below a third: the big mend at once, then a wait');
  const u = setup({ stance: 'heal' });
  u.foe(4);
  u.run(4);
  ok(!u.evs.some((v) => v.type === 'kinAct' && v.kind === 'mend'), 'nobody hurt: it waits');
  const v = setup({ stance: 'heal' });
  v.p.hp = v.p.stats.maxHp * 0.6; const v0 = v.p.hp;
  v.run(5);
  ok(v.p.hp - v0 < v.p.stats.maxHp * 0.01 + 1e-9 || v.p.hp === v.p.stats.maxHp && false, 'out of a fight it does not mend (your own rest does)', `${v.p.hp - v0}`);
}
// ---- Attack
{
  const t = setup({ stance: 'attack' });
  const e = t.foe(4);
  const N = kinNumbers(t.p.kin, t.p.stats.maxHp);
  t.run(N.hitEvery + 0.3);
  const took = 1e9 - e.hp;
  // the same share of your attack damage, struck by hand through the same door (your damage bonuses count, as for any hit)
  const ref = setup(), re = ref.foe(4);
  ref.w.hitEnemy(re, ref.p.stats.ad * N.hitK, { source: 'kin', canCrit: false, chainEcho: true, sigEcho: true, kin: true });
  const one = 1e9 - re.hp;
  ok(took > 0 && Math.abs(took / one - Math.round(took / one)) < 0.05 && Math.round(took / one) >= 1 && Math.round(took / one) <= 2, 'Attack: it strikes the foe near you for a share of your attack damage, every so often', `${Math.round(took)} vs ${Math.round(one)} a strike`);
  ok(t.evs.some((v) => v.type === 'kinAct' && v.kind === 'strike'), 'and is seen to');
  const u = setup({ stance: 'attack' });
  const near = u.foe(2), mine = u.foe(6, 2);
  u.p.targetId = mine.id;
  u.run(N.hitEvery + 0.3);
  ok(mine.hp < 1e9 && near.hp === 1e9, 'it goes for your target first');
  const far = setup({ stance: 'attack' });
  const f = far.foe(30);
  far.run(3);
  ok(f.hp === 1e9, 'never a foe far from you');
}
// ---- Guard
{
  const t = setup({ stance: 'guard' });
  t.foe(4);
  t.run(0.5);
  const N = kinNumbers(t.p.kin, t.p.stats.maxHp);
  ok(Math.abs(t.p.kinWard - N.ward) < 1, 'Guard: a Ward of its own', `${t.p.kinWard} vs ${N.ward}`);
  t.p.hp = t.p.stats.maxHp; const h0 = t.p.hp;
  const u = setup(); u.foe(4); u.p.hp = u.p.stats.maxHp; const u0 = u.p.hp;
  t.w.takeDamage(1000, null); u.w.takeDamage(1000, null);
  const mine = h0 - t.p.hp, bare = u0 - u.p.hp;
  ok(bare > 0 && Math.abs(mine / bare - (1 - N.share)) < 0.05, `it takes ${Math.round(N.share * 100)}% of a blow`, `${Math.round(mine)} of ${Math.round(bare)}`);
  t.p.hp = 1e12; t.w.takeDamage(t.p.kinWard / N.share + 500, null); // (a blow big enough to break it, on a hero who can take it)
  ok(t.p.kinWard === 0 && t.p.kinBroken > 0 && t.evs.concat(t.w.events).some((v) => v.type === 'kinAct' && v.kind === 'broken'), 'until its Ward breaks');
  t.p.hp = t.p.stats.maxHp; const h1 = t.p.hp; t.w.takeDamage(1000, null);
  ok(Math.abs((h1 - t.p.hp) - bare) < bare * 0.05, 'then it takes nothing while it catches its breath');
  t.run(N.broken + 0.3);
  ok(t.p.kinWard > N.ward * 0.9, 'and is back after', `${t.p.kinWard}`);
}
// ---- (1.83) Guard: foes really chase it
{
  const t = setup({ stance: 'guard' });
  const e = t.foe(5);
  e.aggro = true; e.state = 'chase'; e.t = 0; e.atkCd = 1e9; // (in the fight, not swinging yet)
  t.run(0.6, () => { e.atkCd = 1e9; });
  const p = t.p, pid = t.w.cur.pid;
  const out = p.kinX != null ? Math.hypot(p.kinX - p.x, p.kinZ - p.z) : -1;
  ok(p.kinX != null && out > 0.5 && out <= KIN.guard.step + 0.01, 'in a fight it steps out in front of you', `${out.toFixed(2)} m`);
  ok(Math.hypot(e.x - p.kinX, e.z - p.kinZ) < Math.hypot(e.x - p.x, e.z - p.z), 'between you and the foe');
  ok(e.kinOn === pid, 'and the foe near it turns on it');
  ok(t.evs.some((v) => v.type === 'kinAct' && v.kind === 'call'), 'its call is seen');
  // it chases the Wishkin, not you: step the hero away to the side, the foe still goes for the Wishkin
  const hx = p.x, hz = p.z;
  t.run(1.0, () => { e.atkCd = 1e9; p.x = hx; p.z = hz; });
  ok(Math.hypot(e.x - p.kinX, e.z - p.kinZ) < 2.6, 'it chases the Wishkin', `${Math.hypot(e.x - p.kinX, e.z - p.kinZ).toFixed(2)} m from it`);
  // its blows land on the Ward, not on you
  p.hp = p.stats.maxHp; const h0 = p.hp, w0 = p.kinWard;
  let swung = 0;
  e.atkCd = 0;
  t.run(4, () => { p.x = hx; p.z = hz; if (e.state === 'windup') swung++; });
  ok(swung > 0 && p.kinWard < w0, 'its blows land on the Wishkin\'s Ward', `${Math.round(w0)} -> ${Math.round(p.kinWard)}`);
  ok(p.hp === h0, 'and not on you, standing clear', `${Math.round(h0 - p.hp)} taken`);
  // the whole blow, softened by your armour
  const w1 = p.kinWard, raw = 1000;
  t.w.kinHit(e, raw, 0);
  ok(Math.abs(w1 - p.kinWard - raw * 100 / (100 + p.stats.armor)) < 2, 'the whole blow, after your armour', `${Math.round(w1 - p.kinWard)}`);
}
{
  // standing where its swing lands, you are struck too
  const t = setup({ stance: 'guard' });
  const e = t.foe(4);
  e.aggro = true; e.state = 'chase'; e.atkCd = 1e9;
  t.run(0.5, () => { e.atkCd = 1e9; });
  const p = t.p, b = t.w.cur.kinBody;
  const atk = e.def.attacks.find((a) => a.shape === 'arc');
  e.x = b.x + 1.5; e.z = b.z; e.aim = Math.PI; // facing the Wishkin, from 1.5 m
  p.x = b.x + 0.3; p.z = b.z + 0.4; p.hp = p.stats.maxHp;
  const h0 = p.hp, w0 = p.kinWard;
  t.w.kinDecoy = b; t.w.resolveAttack(e, atk); t.w.kinDecoy = null;
  ok(p.kinWard < w0 && p.hp < h0, 'a swing at the Wishkin still strikes you if you stand in it');
  p.x = b.x - 4; p.z = b.z + 3; p.hp = p.stats.maxHp; const w1 = p.kinWard;
  e.state = 'chase'; t.w.kinDecoy = b; t.w.resolveAttack(e, atk); t.w.kinDecoy = null;
  ok(p.kinWard < w1 && p.hp === p.stats.maxHp, 'and misses you out of it');
}
{
  // a shot loosed at it strikes its Ward
  const t = setup({ stance: 'guard' });
  const e = t.foe(4);
  e.aggro = true; e.state = 'chase'; e.atkCd = 1e9;
  t.run(0.5, () => { e.atkCd = 1e9; });
  const p = t.p, b = t.w.cur.kinBody, w0 = p.kinWard;
  const s = t.w.spawnEnemy('spitter', { x: b.x + 6, z: b.z, level: 60 });
  s.x = s.px = b.x + 6; s.z = s.pz = b.z; s.aggro = true; s.kinOn = t.w.cur.pid; s.kinOnT = 5;
  s.aim = Math.PI; t.w.kinDecoy = b; t.w.resolveAttack(s, s.def.attacks.find((a) => a.shape === 'shot')); t.w.kinDecoy = null;
  p.hp = p.stats.maxHp;
  const hx = p.x, hz = p.z; // (it stands in front of you: the shot meets it first)
  t.run(1, () => { e.atkCd = 1e9; s.atkCd = 1e9; p.x = hx; p.z = hz; });
  ok(p.kinWard < w0 && p.hp === p.stats.maxHp, 'a shot loosed at it strikes its Ward', `${Math.round(w0)} -> ${Math.round(p.kinWard)}`);
}
{
  // when its Ward breaks, it comes back to you and they come for you
  const t = setup({ stance: 'guard' });
  const e = t.foe(4);
  e.aggro = true; e.state = 'chase'; e.atkCd = 1e9;
  t.run(0.5, () => { e.atkCd = 1e9; });
  const p = t.p;
  ok(e.kinOn != null, '(held)');
  t.w.kinHit(e, 1e9, 0);
  ok(p.kinBroken > 0 && p.kinX == null && e.kinOn == null, 'a broken Ward: it comes back to you, and lets them go');
  t.run(0.5, () => { e.atkCd = 1e9; });
  ok(e.kinOn == null && p.kinX == null, 'and holds nothing while it catches its breath');
  t.run(KIN.guard.broken * 1.1, () => { e.atkCd = 1e9; });
  ok(p.kinX != null && e.kinOn != null, 'then it is back out, holding them again');
}
{
  // never a boss; never out of a fight; Resting lets go
  const t = setup({ stance: 'guard' });
  const e = t.foe(4);
  e.def = { ...e.def, boss: true };
  e.aggro = true; e.state = 'chase'; e.atkCd = 1e9;
  t.run(0.5, () => { e.atkCd = 1e9; });
  ok(e.kinOn == null, 'a boss keeps its eyes on you');
  const u = setup({ stance: 'guard' });
  u.run(0.5);
  ok(u.p.kinX == null, 'out of a fight it stays at your side');
  const v = setup({ stance: 'guard' });
  const f = v.foe(4); f.aggro = true; f.state = 'chase'; f.atkCd = 1e9;
  v.run(0.5, () => { f.atkCd = 1e9; });
  v.w.command({ type: 'kinStance', stance: 'heal' }); v.w.runCommands();
  ok(f.kinOn == null && v.p.kinX == null, 'a new stance lets them go');
  const asleep = setup({ stance: 'guard' });
  const g = asleep.foe(4); // a camp foe that has not woken
  g.home = { x: g.x, z: g.z };
  asleep.run(0.5);
  ok(g.kinOn == null, 'it wakes nothing that is not fighting');
}
// ---- (1.84) where it goes: Attack runs to its foe, Heal to whoever it looks after, never far from you
{
  const t = setup({ stance: 'attack' });
  const e = t.foe(7, 2);
  t.run(1.2);
  const p = t.p;
  ok(p.kinX != null && Math.hypot(p.kinX - e.x, p.kinZ - e.z) <= e.radius + KIN.move.bite + 0.05, 'Attack: it runs to its foe', p.kinX == null ? 'not out' : `${Math.hypot(p.kinX - e.x, p.kinZ - e.z).toFixed(2)} m from it`);
  ok(e.hp < e.maxHp && t.evs.some((v) => v.type === 'kinAct' && v.kind === 'strike'), 'and strikes it there');
  const a0 = Math.atan2(p.kinZ - e.z, p.kinX - e.x);
  t.run(1);
  ok(Math.abs(Math.atan2(p.kinZ - e.z, p.kinX - e.x) - a0) > 0.2, 'it circles its foe, not standing still');
  ok(p.kinFX != null && Math.abs(p.kinFX - e.x) < 0.2, 'and faces it');
  e.x = e.px = p.x + 8.5; e.z = e.pz = p.z; // at the edge of its reach from you
  t.run(1);
  ok(Math.hypot(p.kinX - p.x, p.kinZ - p.z) <= KIN.move.leash + 0.01, 'never further than its leash from you');
  t.w.enemies.length = 0;
  t.run(5);
  ok(p.kinX == null, 'the fight over, it comes back to you');
}
{
  const t = setup({ stance: 'heal' });
  const e = t.foe(5);
  t.p.hp = t.p.stats.maxHp * 0.5;
  t.run(1);
  const p = t.p, d = Math.hypot(p.kinX - p.x, p.kinZ - p.z);
  ok(p.kinX != null && Math.abs(d - KIN.move.beside) < 0.3, 'Heal: it hovers beside whoever it looks after', `${d.toFixed(2)} m`);
  ok(Math.hypot(p.kinX - e.x, p.kinZ - e.z) > Math.hypot(p.x - e.x, p.z - e.z), 'on their far side from the foe');
}
// ---- levels
{
  const t = setup({ stance: 'attack' });
  ok(kinXpTo(1) === 25 && Array.from({ length: KIN.maxLv - 1 }, (_, i) => kinXpTo(i + 1)).reduce((a, b) => a + b, 0) < 16000, 'about 14 000 EXP to the top');
  const boss = t.foe(3); boss.def = { ...boss.def, boss: true };
  t.w.kinKill(boss); t.w.kinKill(boss);
  ok(t.p.kin.lv === 2 && t.p.kin.xp === 2 * KIN.xp.boss - kinXpTo(1) && t.evs.concat(t.w.events).some((v) => v.type === 'kinLevel'), 'a boss it sees you down is a lot of EXP (40: two of them, a level and more)', `${t.p.kin.lv} ${t.p.kin.xp}`);
  const r = setup(); r.p.pet = null;
  r.w.kinKill(boss);
  ok(r.p.kin.lv === 1 && r.p.kin.xp === 0, 'nothing while it is not out');
  t.p.kin.lv = 4; t.p.kin.xp = kinXpTo(4) - 1; t.w.events.length = 0;
  t.w.kinKill(t.foe(3));
  ok(t.p.kin.lv === 5 && t.w.events.some((v) => v.type === 'kinLevel' && v.tier === 5), 'level 5: a choice in each stance');
}
// ---- choices
{
  const t = setup({ lv: 20, stance: 'heal' });
  const base = kinNumbers(t.p.kin, t.p.stats.maxHp);
  t.p.combatAt = -99;
  t.w.command({ type: 'kinPick', stance: 'heal', tier: 5, i: 1 }); t.w.runCommands();
  const deep = kinNumbers(t.p.kin, t.p.stats.maxHp);
  ok(Math.abs(deep.healPct / base.healPct - 1.4) < 1e-9 && Math.abs(deep.healEvery / base.healEvery - 1.3) < 1e-9, 'Deep Mend: 40% bigger, 30% less often');
  t.w.command({ type: 'kinPick', stance: 'guard', tier: 5, i: 0 }); t.w.runCommands();
  ok(Math.abs(kinNumbers(t.p.kin, t.p.stats.maxHp).ward / base.ward - 1.4) < 1e-9, 'Thick Fur: a Ward 40% bigger');
  t.w.command({ type: 'kinPick', stance: 'attack', tier: 5, i: 1 }); t.w.runCommands();
  ok(Math.abs(kinNumbers(t.p.kin, t.p.stats.maxHp).hitK / base.hitK - 1.4) < 1e-9, 'Heavy Paws: 40% harder');
  t.p.combatAt = t.w.time; t.w.command({ type: 'kinPick', stance: 'heal', tier: 5, i: 0 }); t.w.runCommands();
  ok(t.p.kin.picks.heal[5] === 1, 'not changed in a fight');
  const low = setup({ lv: 4 }); low.p.combatAt = -99;
  low.w.command({ type: 'kinPick', stance: 'heal', tier: 5, i: 0 }); low.w.runCommands();
  ok(low.p.kin.picks.heal[5] === undefined, 'not before its level');
  ok(KIN_TIERS.every((tt) => ['heal', 'attack', 'guard'].every((s) => KIN_PICKS[s][tt].length === 2)), 'two choices in each stance at 5, 10, 15 and 20');
}
// ---- a few choices at work
{
  // Last Stand
  const t = setup({ lv: 20, stance: 'guard', picks: { guard: { 20: 1 } } });
  t.foe(4); t.run(0.3);
  t.p.hp = 100;
  t.w.takeDamage(5000, null);
  ok(!t.p.dead && t.p.hp > 0 && t.p.kinLast, 'Last Stand: once a map, the blow that would fell you, whole');
  // Thorns
  const u = setup({ lv: 20, stance: 'guard', picks: { guard: { 10: 1 } } });
  const e = u.foe(2); u.run(0.3);
  u.w.takeDamage(2000, e);
  ok(e.hp < 1e9, 'Thorns: the one whose blow it took is struck back');
  // Answer
  const a = setup({ lv: 20, stance: 'attack', picks: { attack: { 20: 0 } } });
  const g = a.foe(1.5);
  let r;
  for (let i = 0; i < 20 && r !== 'parried'; i++) { a.p.parryCd = 0; a.p.parryT = 0; a.w.tryParry(); a.p.parryAge = 0; r = a.w.hitPlayer(10, { parryable: true, src: g }); }
  ok(r === 'parried' && a.w.events.filter((v) => v.type === 'kinAct' && v.kind === 'strike').length >= 3, 'Answer: a parry, and three strikes at once');
  // Harry
  const hh = setup({ lv: 20, stance: 'attack', picks: { attack: { 10: 1 } } }), plain = setup();
  const x = hh.foe(3), y = plain.foe(3);
  hh.w.kinStrike(hh.p, x, 0.0001);
  const x0 = x.hp, y0 = y.hp;
  hh.w.hitEnemy(x, 1e5, { source: 'q', canCrit: false }); plain.w.hitEnemy(y, 1e5, { source: 'q', canCrit: false });
  ok(Math.abs((x0 - x.hp) / (y0 - y.hp) - 1.06) < 0.01, 'Harry: you deal 6% more to the foe it marked');
}
// ---- its gear
{
  let s = 1; const rng = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const pieces = Array.from({ length: 300 }, () => rollKinItem(rng, 60));
  ok(pieces.every((it) => ['collar', 'charm', 'bell'].includes(it.slot) && Object.keys(it.stats).length >= 1 && Object.values(it.stats).every((v) => v >= 1 && v <= 40)), 'gear: a collar, a charm or a bell, each with small numbers');
  ok(pieces.some((it) => it.r >= 4) && pieces.filter((it) => it.r >= 4).length < 40, 'the better ones are rarer');
  const t = setup({ stance: 'attack', bag: [{ slot: 'collar', r: 3, stats: { power: 10 } }] });
  const before = kinNumbers(t.p.kin, t.p.stats.maxHp).hitK;
  t.w.command({ type: 'kinEquip', i: 0 }); t.w.runCommands();
  ok(t.p.kin.gear.collar && !t.p.kin.bag.length && Math.abs(kinNumbers(t.p.kin, t.p.stats.maxHp).hitK / before - 1.1) < 1e-9 && kinGear(t.p.kin).power === 10, 'worn, its numbers count');
  t.w.command({ type: 'kinUnequip', slot: 'collar' }); t.w.runCommands();
  ok(!t.p.kin.gear.collar && t.p.kin.bag.length === 1, 'and taken off');
  const d0 = t.p.dust || 0;
  t.w.command({ type: 'kinDiscard', i: 0 }); t.w.runCommands();
  ok(!t.p.kin.bag.length && (t.p.dust || 0) > d0, 'let go, for a little Wishdust');
  const b = setup({ stance: 'heal' });
  const boss = b.foe(3); boss.def = { ...boss.def, boss: true };
  let drops = 0;
  for (let i = 0; i < 200; i++) { b.p.kin.bag.length = 0; b.w.events.length = 0; b.w.kinKill(boss); if (b.w.events.some((v) => v.type === 'kinDrop')) drops++; }
  ok(drops > 25 && drops < 80, 'a boss drops a piece about one time in four', String(drops));
}
// ---- kept
{
  const t = setup({ lv: 7, xp: 10, stance: 'guard', picks: { guard: { 5: 1 } }, gear: { bell: { slot: 'bell', r: 2, stats: { soak: 3 } } } });
  const again = new World({ seed: 31, mode: 'explore', cls: 'warrior', save: JSON.parse(JSON.stringify(t.w.toSave())) });
  ok(again.player.kin.lv === 7 && again.player.kin.stance === 'guard' && again.player.kin.picks.guard[5] === 1 && again.player.kin.gear.bell, 'saved with the hero');
  const re = rebirthSave(JSON.parse(JSON.stringify(t.w.toSave())), starterWeapon);
  ok(re.kin && re.kin.lv === 7 && re.kin.gear.bell, 'and kept through rebirth');
}
console.log(`kin: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
