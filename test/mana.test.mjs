// (1.100) Mana (sim/mana.js; World.manaCost, manaStep, the cast in castAbility, the mages' shield in takeDamage), and
// the Wishkin's part in it (sim/kin.js: a mend restores mana; stances change only out of a fight). Ko Ko, 13 December
// 2026: "I would like to add mana into the game ... We should also have mana as a new stat, using it as resource for
// defense for mages". He chose: every skill costs mana; the mages' shield is always on.
//   node test/mana.test.mjs
import './helpers/legacy-skills.mjs'; // (skills rework) the old way of opening skills, for checks written before the tree
import { World } from '../src/sim/world.js';
import { CONFIG } from '../src/config.js';
import { MANA, manaPool, maxMana, manaCostOf, hasManaShield, shieldSoak, shieldPer } from '../src/sim/mana.js';
import { KIN } from '../src/sim/kin.js';
import { FETCH, fetchRange } from '../src/sim/companions.js';
import { CLASS_IDS } from '../src/sim/classes.js';
import { SPECS } from '../src/sim/talents.js';
import { FRIEND_CMDS } from '../src/net/cmds.js';
import { geared } from './balance.mjs';
let pass = 0, fail = 0;
const ok = (c, name, extra = '') => { if (c) pass++; else { fail++; console.log('FAIL ' + name + (extra !== '' ? '  ' + extra : '')); } };
const near = (a, b, tol) => Math.abs(a - b) <= tol;
const run = (w, secs = 1 / 60) => { const evs = []; for (let i = 0; i < Math.round(secs * 60); i++) { w.step(CONFIG.TICK); evs.push(...w.events); w.events.length = 0; } return evs; };
const hero = (cls = 'warrior', level = 60, extra = {}, seed = 7) => new World({ seed, mode: 'explore', cls, save: Object.assign(geared(cls, level, 3), { milestones: [10, 20, 30, 40, 50, 60, 70, 80, 90, 100], job1: true, job2: true, job3: true, bag199: true, mana100: true, use: [] }, extra) });
/** Out on a road with nothing on it. */
const field = (w, map = 'hollow', from = 'dunes') => { w.loadMap(map, from); for (const e of w.enemies) e.dead = true; w.enemies.length = 0; w.camps.length = 0; const p = w.player; p.arriveT = 0; p.invuln = 0; run(w); return p; };
const cast = (w, slot, x, z) => { const p = w.player; w.command({ type: 'cast', slot, x: x ?? p.x + 3, z: z ?? p.z }); return run(w, 2 / 60); };

// ---- the stat
ok(manaPool(1) === 60 && manaPool(100) === 60 + 9 * 99 && maxMana('warrior', 1) === 60 && maxMana('mage', 1) === 108 && maxMana('warrior', 100) === 951 && maxMana('mage', 100) === Math.round(951 * 1.8), 'the pool: 60 at level 1 and 9 more a level; a mage has 1.8 times a warrior\'s');
ok(CLASS_IDS.every((c) => MANA.cls[c] >= 1) && MANA.cls.mage > MANA.cls.archer && MANA.cls.archer === MANA.cls.rogue && MANA.cls.rogue > MANA.cls.warrior, 'every class has mana: the mage most, then the archer and the rogue, then the warrior');
ok(hasManaShield('mage') && !hasManaShield('warrior') && !hasManaShield('archer') && !hasManaShield('rogue'), 'the shield is the mages\'');
for (const cls of CLASS_IDS) {
  const w = new World({ seed: 3, mode: 'explore', cls }), p = w.player;
  ok(p.stats.maxMp === maxMana(cls, 1) && p.mp === p.stats.maxMp, `${cls}: a new hero has its mana, full`);
}
{
  const w = hero('archer', 60), p = w.player;
  ok(p.stats.maxMp === maxMana('archer', 60) && p.mp === p.stats.maxMp, 'a hero loaded has its mana, full');
  p.level = 61; w.recalcStats();
  ok(p.stats.maxMp === maxMana('archer', 61), 'and it grows with every level');
}

// ---- what a skill costs
ok(manaCostOf(4, 60) === Math.round(MANA.rate * 4 * manaPool(60)) && manaCostOf(90, 60) === manaCostOf(30, 60) && manaCostOf(0.5, 60) === manaCostOf(2, 60) && manaCostOf(1, 1) === 1, 'a cost comes from the skill\'s cooldown as written (between 2 and 30 seconds of it), and the level\'s pool; never less than 1');
{
  const w = hero('warrior', 60, { spec: 'berserker', enlight: 2, bossKills: { boss: 1 } }), p = field(w);
  const slots = Object.keys(w.kit).filter((k) => w.kit[k] && w.kit[k].cd > 0 && w.abilityUnlocked(k) && !w.kit[k].passive);
  ok(slots.length >= 10 && slots.every((k) => w.manaCost(k) === manaCostOf(w.kit[k].cd, 60) && w.manaCost(k) >= 1), 'every skill of a level 60 Berserker has a cost', slots.map((k) => `${k}:${w.manaCost(k)}`).join(' '));
  const sum = slots.reduce((n, k) => n + w.manaCost(k), 0);
  ok(sum < p.stats.maxMp * 0.5, 'one of each is under half the pool', `${sum} of ${p.stats.maxMp}`);
  // a cast: paid when it goes off
  const b = w.spawnEnemy('golem', { x: p.x + 3, z: p.z, level: 60 }); b.maxHp = b.hp = 1e9; b.dmgMult = 0.0001;
  const m0 = p.mp, c0 = w.manaCost('q');
  let evs = cast(w, 'q', b.x, b.z);
  ok(evs.some((e) => e.type === 'cast' && e.slot === 'q') && near(m0 - p.mp, c0, 0.6) && p.cd.q > 0, 'Q cast: its cost comes off the mana', `${(m0 - p.mp).toFixed(2)} vs ${c0}`);
  // on cooldown: nothing asked, nothing taken
  const m1 = p.mp;
  evs = cast(w, 'q', b.x, b.z);
  ok(!evs.some((e) => e.type === 'noMana') && near(m1, p.mp, 0.5), 'on cooldown: no cast, no cost, no complaint');
  // not enough: refused, and said
  run(w, 1.5); p.cd.q = 0; p.mpUntil = {}; p.mp = c0 - 1; p.combatAt = w.time;
  evs = cast(w, 'q', b.x, b.z);
  const no = evs.find((e) => e.type === 'noMana');
  ok(no && no.slot === 'q' && no.need === c0 && !evs.some((e) => e.type === 'cast' && e.slot === 'q') && p.cd.q === 0, 'not enough mana: the skill is not cast, its cooldown does not start, and the hero is told');
  // a basic attack and the parry are free
  p.mp = 0; p.combatAt = w.time;
  w.command({ type: 'attack', id: b.id }); w.command({ type: 'parry' });
  const hp0 = b.hp;
  run(w, 0.1);
  const parried = p.parryT > 0 || p.parryCd > 0;
  evs = run(w, 1.6);
  ok(b.hp < hp0 && parried && p.mp < p.stats.maxMp * 0.05, 'with no mana a hero still strikes and parries', `${b.hp < hp0} ${parried} ${p.mp.toFixed(1)}`);
  // a skill a kit hands straight back is free until its own cooldown would have ended
  run(w, 1.5); p.mp = p.stats.maxMp; p.cd.q = 0; p.mpUntil = {};
  cast(w, 'q', b.x, b.z);
  const paid = p.stats.maxMp - p.mp;
  run(w, 1.5);
  p.cd.q = 0; // (a reset: the kit's gift)
  const m2 = p.mp;
  evs = cast(w, 'q', b.x, b.z);
  ok(paid > 0 && evs.some((e) => e.type === 'cast' && e.slot === 'q') && near(p.mp, m2, 0.5), 'a skill reset by the kit and cast again at once costs nothing: a hero pays once for one wait');
  run(w, 1.5); p.mpUntil.q = 0; p.cd.q = 0;
  const m3 = p.mp;
  cast(w, 'q', b.x, b.z);
  ok(m3 - p.mp > c0 - 1, 'once that wait is over it costs again');
  // what a skill casts for itself is free
  run(w, 1.5); p.mp = p.stats.maxMp; p.cd.q = 0; p.mpUntil = {};
  w.castAbility('q', b.x, b.z);
  ok(near(p.mp, p.stats.maxMp, 0.01), 'a cast that is not the player\'s own (a shade\'s, a form\'s) costs nothing');
}

// ---- it comes back
{
  const w = hero('rogue', 60), p = field(w), max = p.stats.maxMp;
  p.mp = 0; p.combatAt = w.time;
  run(w, 1);
  ok(near(p.mp / max, MANA.regenFight, 0.004), 'in a fight: 1% of the most a second');
  p.combatAt = w.time - MANA.rest - 1; p.mp = 0;
  run(w, 1);
  ok(near(p.mp / max, MANA.regenRest, 0.01), 'out of a fight: 6% a second');
  p.mp = max * 0.99; run(w, 2);
  ok(p.mp === max, 'never past the most');
  w.loadMap('lanternrest', 'hollow'); run(w, 0.1);
  p.mp = 0; run(w, 1);
  ok(p.mp / max > 0.3, 'in a town: full in three seconds');
  p.dead = true; p.mp = 5; w.manaStep(1);
  ok(p.mp === 5, 'not while knocked out');
  p.dead = false;
}

// ---- the mages' shield
{
  const w = hero('mage', 60, { spec: 'frostbinder' }), p = field(w);
  ok(w.manaShieldOn(p), 'a mage with the First Job has it');
  const max = p.stats.maxMp;
  p.hp = p.stats.maxHp; p.mp = max; p.ward = 0;
  const hp0 = p.hp;
  w.takeDamage(400, null);
  const evs = w.events.filter((e) => e.type === 'manaShield'); w.events.length = 0;
  const lost = hp0 - p.hp, spent = max - p.mp;
  const per = shieldPer(max, p.stats.maxHp);
  ok(near(per, Math.max(2, (1.5 * p.stats.maxHp) / max), 1e-9) && per > 2, '(1.104) a point of mana pays for 1.5% of the most health per 1% of the most mana', per.toFixed(2));
  ok(near(spent * per + lost, 400, 2) && near(spent * per, 400 * MANA.shield.share, 2) && evs.length === 1 && near(evs[0].amount, 200, 2), 'half of a blow is paid in mana, at that rate; the rest is taken', `hp -${lost.toFixed(0)} mana -${spent.toFixed(1)}`);
  // little mana: it pays what it can
  p.hp = p.stats.maxHp; p.mp = 2;
  const hp1 = p.hp;
  w.takeDamage(400, null); w.events.length = 0;
  ok(p.mp === 0 && near(hp1 - p.hp, 400 - 2 * per, 2), 'with little mana left it pays what it has');
  // (1.104) a huge blow takes no more than a tenth of the mana
  p.hp = p.stats.maxHp * 10; p.mp = max;
  w.takeDamage(p.stats.maxHp * 3, null); w.events.length = 0;
  ok(near(max - p.mp, max * MANA.shield.perBlow, 0.5), 'one blow, however hard, takes at most a tenth of the mana', `${Math.round(max - p.mp)} of ${max}`);
  ok(shieldSoak(1e9, 1700, 1700, 400000).cost === 170 && shieldSoak(0, 10, 10, 10).cost === 0 && shieldSoak(100, 0, 10, 10).soak === 0, '...a late hero\'s 1,700 mana is not gone in one boss blow (170 of it at most)');
  p.hp = p.stats.maxHp; p.mp = 0;
  const hp2 = p.hp;
  w.takeDamage(400, null);
  ok(near(hp2 - p.hp, 400, 1) && !w.events.some((e) => e.type === 'manaShield'), 'with none, the blow lands whole');
  w.events.length = 0;
  // Doom is never softened
  p.hp = p.stats.maxHp; p.mp = max;
  const hp3 = p.hp;
  w.takeDamage(300, null, 1);
  ok(near(hp3 - p.hp, 300, 1) && p.mp === max, 'Doom is not softened by it');
  // not before the First Job; not for another class
  const young = new World({ seed: 7, mode: 'explore', cls: 'mage', save: { v: 2, level: 8, job1: false, mana100: true, use: [] } });
  ok(!young.manaShieldOn(), 'a mage without the First Job has no shield yet');
  const war = hero('warrior', 60), q = field(war);
  q.hp = q.stats.maxHp; q.mp = q.stats.maxMp;
  const hp4 = q.hp;
  war.takeDamage(400, null);
  ok(!war.manaShieldOn() && near(hp4 - q.hp, 400, 1) && q.mp === q.stats.maxMp, 'a warrior has none: the blow lands whole and the mana is untouched');
  const ring = new World({ seed: 7, cls: 'mage' });
  ok(ring.mode !== 'explore' && ring.manaShieldOn(), 'in the Ring, where there is no First Job to take, every mage has it');
}

// ---- where mana is not asked for
{
  const w = hero('warrior', 60), p = field(w);
  w.practice = { on: true };
  ok(w.manaFree() && w.manaCost('q') === 0, 'in the Practice Yard skills cost nothing');
  w.practice = null;
  p.possess = { kind: 'statue' };
  ok(w.manaFree(), 'nor as stone or the Seraph');
  p.possess = null;
  ok(!w.manaFree() && w.manaCost('q') > 0, 'out in the world they do');
  // the Ring: mana, and the three draughts restore it
  const ring = new World({ seed: 7, cls: 'archer', save: { v: 2, level: 30 } }), q = ring.player;
  q.hp = 1; q.mp = 0; q.potions = 3;
  ring.command({ type: 'potion' }); ring.command({ type: 'manaPotion' }); run(ring, 0.1);
  ok(ring.draughtMode() && q.potions === 2 && near(q.mp / q.stats.maxMp, MANA.draught, 0.03) && q.hp > q.stats.maxHp * 0.3, 'in the Ring a draught restores 35% of health and of mana; there is no key 2');
  ok(FRIEND_CMDS.has('manaPotion') && FRIEND_CMDS.has('potionSlot'), 'a friend in your world, and a hero on the server, can drink');
}

// ---- how long a full kit lasts
{
  // every skill cast the moment it is back, for a minute and a half, against something that will not fall: a hero who
  // is not a mage has mana for most of a minute, a mage for all of it
  const drain = (cls, spec) => {
    const w = hero(cls, 100, { spec, enlight: 2, bossKills: { boss: 1 } }, 3), p = field(w);
    const b = w.spawnEnemy('golem', { x: p.x + 3, z: p.z, level: 100 }); b.maxHp = b.hp = 1e12; b.dmgMult = 0.0001;
    let r = 7, dry = null; const rnd = () => ((r = (r * 1664525 + 1013904223) >>> 0) / 4294967296);
    for (let t = 0; t < 60 * 90; t++) {
      if (t % 20 === 0) w.command({ type: 'attack', id: b.id });
      for (const k of ['q', 'w', 'e', 'r', 'z', 'x', 'c', 'b1', 'b2', 'b3', 'en1', 'en2']) if (p.cd[k] <= 0 && w.kit[k] && w.abilityUnlocked(k) && rnd() < 0.15) { w.command({ type: 'cast', slot: k, x: b.x, z: b.z }); break; }
      w.step(CONFIG.TICK);
      if (dry == null && w.events.some((e) => e.type === 'noMana')) dry = t / 60;
      w.events.length = 0;
    }
    return { dry, left: p.mp / p.stats.maxMp };
  };
  const out = {};
  for (const id of Object.keys(SPECS)) out[id] = drain(SPECS[id].cls, id);
  const others = Object.keys(SPECS).filter((id) => SPECS[id].cls !== 'mage'), mages = Object.keys(SPECS).filter((id) => SPECS[id].cls === 'mage');
  ok(others.every((id) => out[id].dry == null || out[id].dry >= 35), 'casting everything without pause, no subclass runs dry in the first 35 seconds', others.map((id) => `${id}:${out[id].dry == null ? '-' : out[id].dry.toFixed(0)}`).join(' '));
  // (skills rework) on the 2-minute cycle a kit is paced by its cooldowns, not its mana: most no longer run dry in a minute
  // and a half (a Berserker, who spends blood and mana on Whirlwind, still does). Was: 'and most do within a minute and a half'.
  if (process.env.SHOW) console.log('ran dry at', others.map((id) => `${id}:${out[id].dry == null ? '-' : out[id].dry.toFixed(0)}`).join(' '));
  ok(mages.every((id) => out[id].dry == null && out[id].left > 0.15), 'a mage, with 1.8 times the pool, does not run dry in that time (and has some left for the shield)', mages.map((id) => `${id}:${Math.round(out[id].left * 100)}%`).join(' '));
}

// ---- the Wishkin
{
  ok(KIN.heal.mana === 0.4 && KIN.swapRest === 5 && KIN.move.leash === 18 && FETCH === 16, 'a mend restores 0.4 of its share in mana; stances change 5 seconds out of a fight; an 18 m leash; it fetches from 16 m');
  const w = hero('warrior', 60, { wishkin: true, pet: 'bunny', kin: { lv: 10, stance: 'heal' } }), p = field(w);
  ok(p.kin && p.kin.stance === 'heal' && fetchRange(p) >= 16, 'a hero with its Wishkin out, in Heal');
  // a mend restores mana with the health
  const e = w.spawnEnemy('golem', { x: p.x + 4, z: p.z, level: 60 }); e.maxHp = e.hp = 1e9; e.dmgMult = 0.0001;
  p.hp = p.stats.maxHp * 0.6; p.mp = 0; p.combatAt = w.time; p.kinT = 0; p.mpGot = 0;
  const m0 = p.mp;
  const evs = run(w, 0.5);
  const regen = p.stats.maxMp * MANA.regenFight * 0.5;
  ok(evs.some((x) => x.type === 'kinAct' && x.kind === 'mend') && p.mp - m0 > regen + p.stats.maxMp * 0.01, 'a mend restores mana as well as health', `${(p.mp - m0).toFixed(1)} of ${p.stats.maxMp} (regen alone ${regen.toFixed(1)})`);
  // with nobody hurt, it mends mana alone
  p.hp = p.stats.maxHp; p.mp = p.stats.maxMp * 0.5; p.kinT = 0; p.combatAt = w.time;
  const m1 = p.mp;
  const ev2 = run(w, 0.5);
  ok(ev2.some((x) => x.type === 'kinAct' && x.kind === 'mend' && x.mana) && p.mp - m1 > regen + 1, 'with nobody hurt and your mana down, it mends mana alone');
  p.mp = p.stats.maxMp; p.kinT = 0;
  ok(!run(w, 1).some((x) => x.type === 'kinAct' && x.kind === 'mend'), 'at full health and mana it waits');
  // stances: not in a fight
  p.combatAt = w.time;
  w.command({ type: 'kinStance', stance: 'attack' });
  let s = run(w, 0.1);
  ok(p.kin.stance === 'heal' && s.some((x) => x.type === 'kinBusy' && x.wait === 5), 'in a fight the stance does not change, and the hero is told how long');
  e.dead = true; w.enemies.length = 0;
  p.combatAt = w.time - 4.5;
  w.command({ type: 'kinStance', stance: 'attack' }); run(w, 0.1);
  ok(p.kin.stance === 'heal', 'nor four and a half seconds after one');
  p.combatAt = w.time - 5.1;
  w.command({ type: 'kinStance', stance: 'attack' }); s = run(w, 0.1);
  ok(p.kin.stance === 'attack' && s.some((x) => x.type === 'kinStance'), 'five seconds out of a fight it does');
  // in a town, any time
  w.loadMap('lanternrest', 'hollow'); run(w, 0.1);
  p.combatAt = w.time;
  w.command({ type: 'kinStance', stance: 'guard' }); run(w, 0.1);
  ok(p.kin.stance === 'guard', 'in a town it changes at once');
}

console.log(`mana: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
