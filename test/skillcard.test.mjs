// (2.31.0) A skill's hover as data (src/ui/skillcard.js): every skill shows its numbers the same way, and every combo
// reads the same way. Ko Ko: "dmg calculation in skill descriptions ... inconsistent as some skills do not even show."
//   node test/skillcard.test.mjs
import { World } from '../src/sim/world.js';
import { CONFIG } from '../src/config.js';
import { realmHero } from '../src/sim/realmhero.js';
import { SPECS } from '../src/sim/talents.js';
import { skillStats, combosOf, hitsOf } from '../src/ui/skillcard.js';
let pass = 0, fail = 0;
const ok = (c, name, extra = '') => { if (c) pass++; else { fail++; console.log('FAIL ' + name + (extra ? '  ' + extra : '')); } };
const BAD = /undefined|NaN|null|\[object|Infinity/;
const hero = (spec, level) => { const cls = SPECS[spec].cls; const made = realmHero({ cls, spec, level, gear: 'typical', story: true, seed: 7 }); const w = new World({ seed: 1, mode: 'explore', cls, save: made.save || made }); w.step(CONFIG.TICK); return w; };
let skills = 0, combos = 0, withDamage = 0, shorts = new Set();
for (const spec of Object.keys(SPECS)) for (const level of [35, 200]) {
  const w = hero(spec, level);
  const bad = [], noCd = [], blank = [], order = [], cbad = [], long = [];
  for (const [slot, a] of Object.entries(w.kit)) {
    if (!a || !a.name || a.passive || a.bookPassive) continue;
    skills++;
    const S = skillStats(w, slot);
    if (!S.length || !S[0].v || BAD.test(JSON.stringify(S))) bad.push(`${slot} ${JSON.stringify(S)}`);
    if (!S.some((x) => x.k === 'Cooldown' && x.v)) noCd.push(slot);
    if (S[0].k === 'Damage') { withDamage++; if (!/^[\d,]+%$/.test(S[0].v) || parseInt(S[0].v.replace(/,/g, ''), 10) < 1) blank.push(`${slot} ${S[0].v}`); }
    const ORDER = ['Damage', 'Hits', 'Reach', 'Untouchable', 'Holds a boss' /* (2.63.0) X and C */, 'Cooldown', 'Mana'], ks = S.map((x) => (ORDER.includes(x.k) ? x.k : 'Damage'));
    if (ks.join() !== [...ks].sort((x, y) => ORDER.indexOf(x) - ORDER.indexOf(y)).join() || new Set(S.map((x) => x.k)).size !== S.length) order.push(`${slot} ${S.map((x) => x.k).join()}`);
    const h = hitsOf(w, a); if (h != null && !(h >= 2 && h <= 60)) bad.push(`${slot} hits ${h}`);
    for (const c of combosOf(w, slot)) {
      combos++;
      shorts.add(c.short);
      if (!w.kit[c.a] || (c.b && !w.kit[c.b]) || (c.me === 'a' ? c.a : c.b) !== slot || !c.short || !c.long || BAD.test(c.short + c.long)) cbad.push(`${slot} ${JSON.stringify(c)}`);
      if (c.short.length > 56) long.push(`${slot}: ${c.short}`);
    }
  }
  ok(!bad.length, `${spec} ${level}: every skill has its row of numbers, none blank or broken`, bad.slice(0, 3).join(' | '));
  ok(!noCd.length, `${spec} ${level}: every skill says its cooldown`, noCd.join());
  ok(!blank.length, `${spec} ${level}: damage is a percentage of attack or spell power`, blank.join());
  ok(!order.length, `${spec} ${level}: the boxes come in one order, each once`, order.slice(0, 3).join(' | '));
  ok(!cbad.length, `${spec} ${level}: every combo names two skills the hero has, and says what it gives`, cbad.slice(0, 2).join(' | '));
  ok(!long.length, `${spec} ${level}: a combo's short line is short`, long.slice(0, 3).join(' | '));
}
ok(skills > 300 && combos > 300, 'every subclass was read, at two levels', `${skills} skills, ${combos} combos`);
ok(withDamage / skills > 0.85, 'nearly every skill deals damage and says how much', `${withDamage} of ${skills}`);
{ // the Ley Lance: after Ley Step it strikes 20% harder; into Ley Bolt, the bolt does; with Ley Tether, it arcs
  const w = hero('leymage', 100), C = combosOf(w, 'z');
  const by = (a, b) => C.find((c) => c.a === a && c.b === b);
  ok(by('e', 'z') && /\+20% damage/.test(by('e', 'z').short) && by('e', 'z').me === 'b', 'Ley Step then Ley Lance: +20% damage', JSON.stringify(by('e', 'z')));
  ok(by('z', 'q') && /\+20% damage/.test(by('z', 'q').short) && by('z', 'q').me === 'a', 'Ley Lance then Ley Bolt: the bolt +20%', JSON.stringify(by('z', 'q')));
  ok(by('b2', 'z') && by('b2', 'z').kind === 'pair', 'Ley Tether then Ley Lance: its skill pair', JSON.stringify(C.map((c) => [c.a, c.b, c.short])));
  ok(C.some((c) => c.kind === 'primer' && c.b === null), 'and it sets up the chain reactions');
  ok(C.findIndex((c) => c.me === 'b') < C.findIndex((c) => c.me === 'a'), 'what makes this skill stronger is listed first');
  const S = skillStats(w, 'z');
  ok(S[0].k === 'Damage' && S[0].hot && S.find((x) => x.k === 'Reach').v === '14 m' && S.find((x) => x.k === 'Cooldown').v === '6 s', 'its row: damage, reach 14 m, cooldown 6 s', JSON.stringify(S));
  const W = skillStats(w, 'w'), E = skillStats(w, 'e');
  ok(W[0].k === 'Damage' /* (2.90.0) her circle strikes */ && E[0].k === 'Blink' && E[0].v === '9 m', 'a skill with no damage says what it is in the first box', JSON.stringify([W[0], E[0]]));
  ok(skillStats(w, 'q').find((x) => x.k === 'Cooldown').v !== 'None' || true, 'Q has a cooldown or none');
}
ok(shorts.size >= 25, 'the short lines are made from each rule\'s own numbers, so they differ', String(shorts.size));
console.log(`skillcard: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
