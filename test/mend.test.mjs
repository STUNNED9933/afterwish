// (1.104) Lifesteal is gone. In its place: a skill's small chance to restore health (a mage's, mana too) in
// sim/mend.js, an Oath's set drain (sim/borrowed.js), and the old Lifesteal lines on gear made into other stats.
//   node test/mend.test.mjs
import './helpers/legacy-skills.mjs'; // (skills rework) the old way of opening skills, for checks written before the tree
import { World } from '../src/sim/world.js';
import { CONFIG } from '../src/config.js';
import { CLASS_MEND, SPEC_MEND, JOB_MEND, GATE, mendFor, mendsOf, mendRoll, mendText, MEND_MORE } from '../src/sim/mend.js';
import { CLASSES } from '../src/sim/classes.js';
import { SPECS } from '../src/sim/talents.js';
import { STATS, STAT_KEYS, BONUS_STATS, ENCHANT_POOL, migrateItem, unLifesteal, unLifestealImprint, LIFESTEAL_TO, statRange, rollItem, LEGACY_ROLL } from '../src/sim/items.js';
import { AUGMENTS } from '../src/sim/augments.js';
import { OATH, BLOOD_PACT } from '../src/sim/borrowed.js';
import { makeRng } from '../src/sim/rng.js';
import { geared } from './balance.mjs';
let pass = 0, fail = 0;
const ok = (c, name, extra = '') => { if (c) pass++; else { fail++; console.log('FAIL ' + name + (extra !== '' ? '  ' + extra : '')); } };

// ---- the stat is gone
ok(!('lifesteal' in STATS) && !STAT_KEYS.includes('lifesteal'), 'no Lifesteal stat');
ok(Object.values(BONUS_STATS).every((l) => !l.includes('lifesteal')) && !(ENCHANT_POOL || []).includes('lifesteal'), 'no piece rolls it, and no enchant');
{
  const rng = makeRng(3);
  let seen = 0;
  for (let i = 0; i < 2000; i++) { const it = rollItem(rng, 1 + (i % 100), { slot: ['weapon', 'helm', 'chest', 'boots', 'ring'][i % 5], cls: ['warrior', 'archer', 'rogue', 'mage'][i % 4] }); if ('lifesteal' in it.stats) seen++; if (it.rv !== 5) seen += 1000; } // (gear rework) every new piece is of the new model
  ok(seen === 0, '2000 new pieces: none has Lifesteal, and every one is minted as it is now (rv 5: the gear rework)', seen);
}
ok(AUGMENTS.h_leech && !/lifesteal/i.test(AUGMENTS.h_leech.desc) && AUGMENTS.h_leech.name === 'Second Wind', 'the Bloodthirst augment (its id kept for old saves) is Second Wind now');

// ---- old gear made over (the old migration, as the save converters still run it: LEGACY_ROLL)
{
  LEGACY_ROLL.on = true;
  const old = { id: 'x', name: 'Old Helm', slot: 'helm', rarity: 3, ilvl: 50, stats: { armor: 40, lifesteal: 3, crit: 4 }, plus: 2, rv: 2, enchantKey: 'lifesteal' };
  migrateItem(old);
  const keys = Object.keys(old.stats);
  ok(!('lifesteal' in old.stats) && keys.join() === 'armor,as,crit' && old.rv === 4 && old.ls104 === 3, 'a helm\'s Lifesteal line becomes Attack Speed, in the same place, and what it was is kept', JSON.stringify(old));
  const { lo, hi } = statRange(old, 'as');
  ok(old.stats.as >= lo && old.stats.as <= hi && old.enchantKey === 'as', '...a roll inside the new stat\'s range, and a reforge to it goes with it', `${old.stats.as} in ${lo}..${hi}`);
  const again = JSON.stringify(old);
  migrateItem(old); unLifesteal(old);
  ok(JSON.stringify(old) === again, '...safe to run twice');
  for (const slot of ['weapon', 'helm', 'chest', 'boots', 'ring']) {
    const it = migrateItem({ slot, rarity: 2, ilvl: 30, stats: { [LIFESTEAL_TO[slot]]: 5, lifesteal: 2 }, rv: 2 });
    ok(!('lifesteal' in it.stats) && Object.keys(it.stats).length === 2, `a ${slot} that already has its stat gets another`, JSON.stringify(it.stats));
  }
  const imp = unLifestealImprint({ slot: 'boots', lines: [['ms', 0.5], ['lifesteal', 0.8]], enchantKey: 'lifesteal' });
  ok(imp.lines.map((l) => l[0]).join() === 'ms,armor' && imp.lines[1][1] === 0.8 && imp.enchantKey === 'armor', 'an Imprint\'s line too, its quality kept', JSON.stringify(imp));
  LEGACY_ROLL.on = false;
  // a whole save, through the World (gear rework: every piece made into the new model, which has no Lifesteal)
  const save = geared('warrior', 60, 3);
  save.equipped.ring.stats.lifesteal = 4; save.equipped.ring.rv = 2;
  save.bag = [{ id: 'b', name: 'Bag Ring', slot: 'ring', rarity: 2, ilvl: 40, stats: { lifesteal: 3 }, rv: 2 }];
  save.imprints = [{ slot: 'chest', lines: [['lifesteal', 0.5]] }];
  const w = new World({ seed: 1, mode: 'explore', cls: 'warrior', save });
  const p = w.player;
  ok(!('lifesteal' in p.equipped.ring.stats) && !('lifesteal' in p.bag[0].stats) && p.imprints[0].lines[0][0] === 'crit' && !('lifesteal' in p.stats), 'a save loads with every Lifesteal line made over (worn, in the bag, Imprints) and no stat left');
}

// ---- the mends
{
  const kits = { ...Object.fromEntries(Object.entries(CLASSES).map(([c, d]) => [c, d.kit || d.abilities])), ...Object.fromEntries(Object.entries(SPECS).map(([s, d]) => [s, d.kit])) };
  for (const [cls, m] of Object.entries(CLASS_MEND)) for (const k in m) ok(kits[cls] && kits[cls][k], `${cls}'s mend is on a skill it has (${k})`);
  for (const [spec, m] of Object.entries(SPEC_MEND)) for (const k in m) ok(SPECS[spec] && ((kits[spec] && kits[spec][k]) || kits[SPECS[spec].cls][k]), `${spec}'s mend is on a skill it has (${k})`);
  ok(Object.keys(SPECS).every((s) => SPEC_MEND[s]), 'every subclass has one', Object.keys(SPECS).filter((s) => !SPEC_MEND[s]).join());
  const all = [...Object.values(CLASS_MEND), ...Object.values(SPEC_MEND)].flatMap((m) => Object.values(m));
  ok(all.every((m) => m.chance > 0 && m.chance <= 0.25 && (m.hp || 0) <= 0.04 && (m.mp || 0) <= 0.04 && (m.hp || m.mp)), 'each a small chance (at most 25%) of a small share (at most 4%)');
  ok(Object.keys(SPECS).filter((s) => SPECS[s].cls === 'mage').every((s) => Object.values(SPEC_MEND[s]).some((m) => m.mp > 0)) && Object.values(CLASS_MEND.mage).some((m) => m.mp > 0), 'every mage (and a mage with no subclass) has a skill that restores mana');
  ok(['warrior', 'archer', 'rogue'].every((c) => [CLASS_MEND[c], ...Object.keys(SPECS).filter((s) => SPECS[s].cls === c).map((s) => SPEC_MEND[s])].every((m) => Object.values(m).every((x) => !x.mp))), '...and nobody else\'s restores mana');
  const a = mendFor('warrior', 'berserker', 'q', false), b = mendFor('warrior', 'berserker', 'q', true);
  ok(b.job && Math.abs(b.chance - a.chance - JOB_MEND.chance) < 1e-9 && Math.abs(b.hp - a.hp - JOB_MEND.more * MEND_MORE) < 1e-6, 'after Job Advancement (the mastery) a subclass\'s mend lands more often and restores more');
  ok(!mendFor('warrior', 'berserker', 'r') && mendFor('warrior', null, 'q') && mendFor('warrior', 'berserker', 'q') !== CLASS_MEND.warrior.q, 'a subclass\'s own mend takes its key\'s place; a key with none has none');
  ok(mendsOf('mage', 'frostbinder').map((m) => m.key).join() === 'q,w,z' && mendText(SPEC_MEND.frostbinder.w) === 'a 15% chance to restore 2% of your most health and 2% of your most mana', 'the list for the Passives panel, and its words', mendText(SPEC_MEND.frostbinder.w));
  // the roll's own stream: the same in, the same out, and about as often as it says
  ok(mendRoll(100, 0, 'q', 1) === mendRoll(100, 0, 'q', 1) && mendRoll(100, 0, 'q', 1) !== mendRoll(101, 0, 'q', 1), 'a roll is the same for the same step, and changes with it');
  let hits = 0;
  for (let i = 0; i < 20000; i++) if (mendRoll(i * 7, i % 3, 'qwe'[i % 3], i) < 0.15) hits++;
  ok(Math.abs(hits / 20000 - 0.15) < 0.01, 'a 15% chance comes up about 15% of the time', (hits / 200).toFixed(1) + '%');
}

// ---- in a fight
{
  const make = () => {
    const w = new World({ seed: 4, mode: 'explore', cls: 'mage', save: geared('mage', 40, 2) });
    w.loadMap('frost', 'keep'); for (const e of w.enemies) e.dead = true; w.enemies.length = 0;
    const p = w.player;
    const e = w.spawnEnemy('grunt', { x: p.x + 3, z: p.z, level: 40 }); e.hp = e.maxHp = 1e12; e.state = 'recover'; e.t = 1e9;
    return { w, p, e };
  };
  const { w, p, e } = make();
  const twin = make(); twin.w.mendHit = () => {}; // the same world, with no mends at all
  let mends = 0, hpGot = 0, mpGot = 0, rolls = 0;
  for (let i = 0; i < 3000; i++) {
    p.hp = p.stats.maxHp * 0.5; p.mp = p.stats.maxMp * 0.5;
    w.time += 0.05;
    w.hitEnemy(e, 100, { source: 'q', canCrit: false });
    for (const ev of w.events) if (ev.type === 'mend') { mends++; hpGot += ev.hp; mpGot += ev.mp; }
    w.events.length = 0;
    twin.p.hp = p.stats.maxHp * 0.5; twin.w.time += 0.05; twin.w.hitEnemy(twin.e, 100, { source: 'q', canCrit: false }); twin.w.events.length = 0;
  }
  rolls = Math.floor((3000 * 0.05) / GATE);
  const want = CLASS_MEND.mage.q;
  ok(mpGot > 0 && hpGot === 0, 'Fire Bolt (a mage with no subclass) restores mana, not health');
  ok(Math.abs(mends / rolls - want.chance) < 0.06, `...on about ${want.chance * 100}% of its rolls, and rolls no more than once every ${GATE} s`, `${mends} of ${rolls}`);
  ok(Math.abs(mpGot / mends - p.stats.maxMp * want.mp * MEND_MORE) <= 1, '...each one the share it says (MEND_MORE times the table: gear rework)', `${Math.round(mpGot / mends)} vs ${Math.round(p.stats.maxMp * want.mp * MEND_MORE)}`);
  ok(w.rng() === twin.w.rng(), 'and the world\'s own rng is where it would have been without them');
  // a basic attack, damage over time, and an echo never roll
  w.events.length = 0;
  for (let i = 0; i < 400; i++) { w.time += 1; p.mp = 1; w.hitEnemy(e, 100, { basic: true, source: 'q' }); w.hitEnemy(e, 100, { dot: true, source: 'q' }); w.hitEnemy(e, 100, { echo: true, source: 'q' }); }
  ok(!w.events.some((ev) => ev.type === 'mend'), 'a basic attack, damage over time and an echo never mend');
  // Second Wind
  w.mods.mendPlus = 0.05; let m2 = 0;
  for (let i = 0; i < 3000; i++) { p.mp = 1; w.time += 0.65; w.hitEnemy(e, 100, { source: 'q', canCrit: false }); for (const ev of w.events) if (ev.type === 'mend') m2++; w.events.length = 0; }
  ok(Math.abs(m2 / 3000 - (want.chance + 0.05)) < 0.025, 'Second Wind: 5 points more', (m2 / 30).toFixed(1) + '%');
}

// ---- an Oath drains a set share
// (2.15.0) two fifths (three tenths of that from an ability), at most 7% of health a second (Ko Ko: "crimson oath too strong, esp the survivability")
ok(OATH.drain === 0.4 && OATH.abilityShare === 0.3 && OATH.perSec === 0.07 && BLOOD_PACT.drain === 0.2 && !('leech' in OATH) && !('leechFloor' in BLOOD_PACT), 'an Oath drains two fifths of a basic attack (three tenths of that from an ability, 7% of health a second at most); the Blood Pact a fifth');
ok(CONFIG.ENEMY_DMG === 1.2 && CONFIG.POTION_COOLDOWN_BOSS === 15 && !('LIFESTEAL_CAP' in CONFIG), 'enemies hit 1.2 times (it was 1.5), a boss fight\'s potion wait is 15 s (it was 30), and the lifesteal settings are gone');

console.log(`mend: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
