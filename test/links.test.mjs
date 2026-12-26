// (14 Dec 2026) Link Skills, in Mastery's place (sim/links.js). Ko Ko: "Make the mastery another pop-up page from the skills
// tab (mastery will have skill slots, make each mastery be much weaker like link skills in maple)"; passive links only,
// one per subclass, MapleStory's strengths and 12 slots.
import { World } from '../src/sim/world.js';
import { CONFIG } from '../src/config.js';
import { LINKS, LINK_IDS, LINK_SLOTS, linkLevel, linksAvailable, linksOfSave, cleanLinks } from '../src/sim/links.js';
import { SPECS } from '../src/sim/talents.js';
import { geared } from './balance.mjs';
let pass = 0, fail = 0;
const ok = (c, name, extra = '') => { if (c) pass++; else { fail++; console.log('FAIL ' + name + (extra ? '  ' + extra : '')); } };

ok(LINK_IDS.length === Object.keys(SPECS).length && LINK_IDS.every((id) => SPECS[id] && LINKS[id].cls === SPECS[id].cls), 'a link for each of the twelve subclasses, each of its own class');
ok(LINK_SLOTS === 12, 'twelve slots, as MapleStory has');
ok(linkLevel(59) === 0 && linkLevel(60) === 1 && linkLevel(100) === 2 && linkLevel(199) === 2 && linkLevel(200) === 3, 'link levels at 60, 100 and 200');
ok(LINKS.sharpshooter.fx[0][0] === 'crit' && LINKS.sharpshooter.fx[0][1][2] === 15 && LINKS.grovekeeper.fx[0][0] === 'exp', "MapleStory's kind of strength: 15% crit chance at level 3; one for EXP");
ok(JSON.stringify(linksOfSave({ spec: 'bulwark', level: 80 })) === '{"bulwark":80}' && JSON.stringify(cleanLinks({ bulwark: 999, nope: 5, samurai: -3 })) === '{"bulwark":200}', 'a hero from before: its subclass at its level; what is sent is cleaned');
{
  const lives = { warrior: { links: { berserker: 200, samurai: 40 } }, rogue: { links: { assassin: 120, sharpshooter: 200 } } };
  const av = linksAvailable(lives, 'rogue');
  ok(av.berserker === 3 && !av.samurai && av.assassin === 2 && !av.sharpshooter, '(15 Dec) any other character lends its link, its own class too; only from level 60; a subclass only its own class', JSON.stringify(av));
}
{
  const save = geared('archer', 120, 5);
  const w = new World({ seed: 1, mode: 'explore', cls: 'archer', save }), p = w.player;
  w.command({ type: 'chooseSpec', id: 'windrunner' }); w.step(CONFIG.TICK);
  ok(p.links.windrunner === 120, 'a hero keeps the best level reached as its subclass', JSON.stringify(p.links));
  ok(w.borrowable().length === 0, 'nothing is borrowed onto D and F any more');
  const crit0 = w.mods.crit, dmg0 = w.mods.hyperDmg || 0;
  p.lives = { archer: { links: { sharpshooter: 200 } }, warrior: { links: { berserker: 200, bulwark: 70 } }, rogue: { links: { shadowdancer: 100 } }, mage: { links: { leymage: 59 } } };
  w.recalcStats();
  ok(w.linkSlotted().length === 4 && w.linkSlotted().includes('sharpshooter') && !w.linkSlotted().includes('leymage'), 'until chosen, every link there is counts (another archer\'s too; not under 60)', JSON.stringify(w.linkSlotted()));
  ok(Math.abs((w.mods.hyperDmg || 0) - dmg0 - 0.15) < 1e-9, 'Battle Fervour at level 3: 15% damage', `${dmg0} -> ${w.mods.hyperDmg}`);
  w.command({ type: 'linkSet', id: 'berserker', on: false }); w.step(CONFIG.TICK);
  ok(!w.linkSlotted().includes('berserker') && Math.abs((w.mods.hyperDmg || 0) - dmg0) < 1e-9, 'taken out, it gives nothing');
  w.command({ type: 'linkSet', id: 'samurai', on: true }); w.step(CONFIG.TICK);
  ok(!w.linkSlotted().includes('samurai'), 'a link nobody has opened cannot be slotted');
  w.command({ type: 'linkSet', id: 'berserker', on: true }); w.step(CONFIG.TICK);
  const again = new World({ seed: 1, mode: 'explore', cls: 'archer', save: JSON.parse(JSON.stringify(w.toSave())) });
  again.player.lives = p.lives; again.recalcStats();
  ok(JSON.stringify(again.linkSlotted().slice().sort()) === JSON.stringify(w.linkSlotted().slice().sort()) && again.player.links.windrunner === 120, 'slots and the record kept in the save', JSON.stringify(again.linkSlotted()));
  ok(w.mods.crit > crit0 - 1e-9, 'another archer\'s Steady Sight counts here (15 Dec: links from other characters)');
}
console.log(`links: ${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
