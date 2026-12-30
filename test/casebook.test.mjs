// Tests for the Casebook (src/ui/casebook.js) and the rules that feed it.
// Run with: node test/casebook.test.mjs (part of npm test).
import './helpers/legacy-skills.mjs'; // (skills rework) the old way of opening skills, for checks written before the tree
import * as C from '../src/ui/casebook.js';
import { ENEMIES } from '../src/sim/defs.js';
import { World } from '../src/sim/world.js';

let pass = 0, failed = 0;
function check(name, ok, info = '') {
  if (ok) pass++;
  else failed++;
  console.log((ok ? 'PASS ' : 'FAIL ') + name + (info !== '' ? '  ' + info : ''));
}

// Every page exists, is complete, and draws without holes in both views.
const holes = [];
for (const id of C.CASE_IDS) {
  if (!ENEMIES[id]) { holes.push(id + ': no enemy'); continue; }
  const b = C.freshBook();
  b.kills[id] = C.KEPT;
  b.falls[id] = 9;
  b.rem[id] = 1;
  b.old = 1;
  for (const detail of [false, true]) {
    const html = C.pageHtml(b, id, detail, []);
    if (/undefined|NaN|\[object/.test(html)) holes.push(`${id} (${detail ? 'detailed' : 'simple'})`);
  }
  const seenOnly = C.freshBook();
  seenOnly.seen[id] = 1;
  seenOnly.falls[id] = 9;
  if (/undefined|NaN/.test(C.pageHtml(seenOnly, id, true, []))) holes.push(id + ' (seen)');
  if (/undefined/.test(C.pageHtml(C.freshBook(), id, true, ['greenwood']))) holes.push(id + ' (unknown)');
}
check('every page is written and draws cleanly', !holes.length, holes.join(', '));
check('every enemy on the road has a page', ['grunt', 'spitter', 'brute', 'stalker', 'imp', 'knight', 'wolf', 'shaman', 'scarab', 'golem', 'sporecap', 'wraith', 'glassbound', 'courtguard', 'wishling', 'ashwalker', 'unnamed', 'rootbound', 'echo', 'hush', 'boss', 'boss2', 'boss3', 'herald', 'asker', 'cinder', 'undertow', 'rootmother', 'choir', 'stillness'].every((t) => C.CASE_IDS.includes(t)));

// Unlocking
{
  const b = C.freshBook();
  check('an unknown enemy says it is not met, and its name is kept', /Not met yet/.test(C.pageHtml(b, 'grunt', false, [])) && !C.pageHtml(b, 'grunt', false, []).includes(ENEMIES.grunt.name)); // (2.59.0: it was "???")
  check('the first kill opens a page', C.note(b, 'kill', 'grunt') !== '' && b.kills.grunt === 1 && /Villagers/.test(C.pageHtml(b, 'grunt', false, [])));
  check('a second kill says nothing new', C.note(b, 'kill', 'grunt') === '');
  check('the second note waits for KEPT kills', !/neighbour/.test(C.pageHtml(b, 'grunt', true, [])) && /2 of 25/.test(C.pageHtml(b, 'grunt', true, [])));
  for (let i = 2; i < C.KEPT - 1; i++) C.note(b, 'kill', 'grunt');
  check('...and says so when it opens', /more to say/.test(C.note(b, 'kill', 'grunt')) && /neighbour/.test(C.pageHtml(b, 'grunt', true, [])));
  check('the simple view leaves the second note and the moves out', !/neighbour|Its moves/.test(C.pageHtml(b, 'grunt', false, [])));
  check('the Herald\'s guards count as Court Guards', C.note(b, 'kill', 'heraldguard') !== '' && b.kills.courtguard === 1);
  check('things outside the book are ignored', C.note(b, 'kill', 'wishstar') === '' && !b.kills.wishstar);

  check('seeing a boss adds it', C.note(b, 'seen', 'asker') !== '' && /waiting a long time/.test(C.pageHtml(b, 'asker', false, [])));
  check('seeing it again does not', C.note(b, 'seen', 'asker') === '');
  check('no hint before it beats you', !/Odile's thoughts/.test(C.pageHtml(b, 'asker', true, [])));
  const lines = [1, 2, 3, 4, 5, 6, 7].map(() => C.note(b, 'fall', 'asker'));
  check('hints open after 1, 3 and 6 falls', lines.map((l) => (l ? 1 : 0)).join('') === '1010010', lines.join('|'));
  const simple = C.pageHtml(b, 'asker', false, []);
  const full = C.pageHtml(b, 'asker', true, []);
  check('the simple view shows only the newest hint', /remembers every wish/.test(simple) && !/nothing can hurt it/.test(simple));
  check('the detailed view shows every hint', /nothing can hurt it/.test(full) && /remembers every wish/.test(full));
  check('the trick stays hidden until it is beaten', !/8% harder|\+30% damage/.test(full));
  C.note(b, 'kill', 'asker');
  const won = C.pageHtml(b, 'asker', true, []);
  check('beating it opens the whole page', /8% harder/.test(won) && /Its moves/.test(won) && /Unasked/.test(won));
  check('falls after a win add no hints', C.note(b, 'fall', 'asker') === '' && b.falls.asker === 8);

  C.note(b, 'kill', 'boss');
  check('a Remnant note waits for a Remnant', !/Mirrored Oath/.test(C.pageHtml(b, 'boss', true, [])));
  check('...and opens with one', /Remnant/.test(C.note(b, 'kill', 'boss', { remnant: 1 })) && /Mirrored Oath/.test(C.pageHtml(b, 'boss', true, [])));
  check('unread pages are counted', b.unread > 5);
  const list = C.listHtml(b, 'asker', []);
  check('the list counts what is laid to rest', list.rested === 4 && list.total === C.CASE_IDS.length, `${list.rested}`);
  check('an old record is repaired', C.freshBook({ kills: { grunt: 3 } }).seen && C.freshBook(null).kills);
}

// The rules: a fallen hero says which boss it was fighting.
{
  const w = new World({ seed: 8, mode: 'explore' });
  w.loadMap('wardengate', 'keep');
  const p = w.player;
  const boss = w.enemies.find((e) => e.type === 'boss');
  check('the Keep has its Warden', !!boss);
  if (boss) {
    p.x = boss.x + 3;
    p.z = boss.z;
    w.events = [];
    w.takeDamage(p.hp + 99999, boss, false);
    const ev = w.events.find((e) => e.type === 'playerDown');
    check('falling to the Warden names it', ev && ev.foe === 'boss', JSON.stringify(ev));
    const w2 = new World({ seed: 8, mode: 'explore' });
    w2.loadMap('greenwood', 'town');
    w2.events = [];
    w2.takeDamage(w2.player.hp + 99999, null, false);
    const ev2 = w2.events.find((e) => e.type === 'playerDown');
    check('falling with no boss about names none', ev2 && !ev2.foe, JSON.stringify(ev2));
  }
}

// (0.56.4) Glimmers (signs) are read once per account: a new world knows them, and a rebirth keeps them.
{
  const { rebirthSave } = await import('../src/sim/rebirth.js');
  const w = new World({ seed: 5, mode: 'explore', signs: ['haven1', 'green2', 'nonsense'] });
  check('a hero knows every glimmer its account has read', w.player.signs.includes('haven1') && w.player.signs.includes('green2') && !w.player.signs.includes('nonsense'));
  w.addHero(7, { name: 'Friend', cls: 'mage', signs: ['fen1'] });
  check('so does a friend joining, with their own account\'s', w.heroByPid(7).player.signs.join() === 'fen1');
  const old = w.toSave();
  const next = rebirthSave(Object.assign(old, { level: 100, signs: ['haven1', 'fen2'] }), () => null);
  check('a rebirth keeps what the road remembers', next.signs.join() === 'haven1,fen2');
}

// (0.57.5) Quest EXP: a quest's share of a level, times CONFIG.QUEST_EXP (1.92: a half; it was 4), measured at your
// level (up to 10 above it)
{
  const { QUESTS } = await import('../src/sim/story.js');
  const { expToNext, steady } = await import('../src/sim/defs.js');
  const { CONFIG } = await import('../src/config.js');
  const w = new World({ seed: 9, mode: 'explore' });
  const id = Object.keys(QUESTS).find((k) => QUESTS[k].reward && QUESTS[k].reward.exp === 1 && QUESTS[k].level >= 20 && QUESTS[k].level <= 80);
  const q = QUESTS[id];
  w.player.level = q.level;
  check('a quest on time pays its share of its level (1.92: half a level for a full share)', CONFIG.QUEST_EXP === 0.5 && w.questReward(id).exp === Math.round(expToNext(q.level) * CONFIG.QUEST_EXP * steady(w.player, 'quest')) && steady({ level: 60, burning: true }, 'quest') === 1 && steady({ level: 60 }, 'quest') === 0.5 /* (2.108.0) half of that from about 30 to 100, unless burning */, `${id}`);
  w.player.level = q.level + 6;
  check('handed in late, it is measured at your level', w.questReward(id).exp === Math.round(expToNext(q.level + 6) * CONFIG.QUEST_EXP * steady(w.player, 'quest')));
  w.player.level = q.level + 30;
  check('...up to ten levels above the quest', w.questReward(id).exp === Math.round(expToNext(Math.min(q.level + CONFIG.QUEST_EXP_LATE, 99)) * CONFIG.QUEST_EXP));
}


// (0.61.2) The detailed page says what each enemy leaves, worked out from the game's own tables.
{
  const b = C.freshBook();
  for (const id of C.CASE_IDS) b.kills[id] = 30;
  const bad = [];
  for (const id of C.CASE_IDS) for (const tier of [1, 3, 5]) {
    const html = C.pageHtml(b, id, true, [], { tier, luck: tier === 5 ? 0.2 : 0 });
    if (!html.includes('What it leaves') || /undefined|NaN|Infinity/.test(html)) bad.push(id + '@' + tier);
  }
  check('every detailed page says what it leaves, on every tier', bad.length === 0, bad.join(', '));
  check('...and the simple view does not', !C.pageHtml(b, 'grunt', false, [], { tier: 1 }).includes('What it leaves'));
  const sums = [C.rarityOdds({ ilvl: 1 }), C.rarityOdds({ ilvl: 100, minRarity: 3, luck: 0.2 }), C.rarityOdds({ weights: [0, 0, 0, 0, 55, 40, 5], luck: 0.12 })].map((o) => o.reduce((a, x) => a + x, 0));
  check('rarity odds add up to 100%', sums.every((x) => Math.abs(x - 1) < 1e-9), sums.join(', '));
  const t4 = C.rarityOdds({ ilvl: 100, minRarity: 3 });
  check('a world tier floor leaves nothing below it', t4[0] === 0 && t4[1] === 0 && t4[2] === 0 && t4[3] > 0.5);
  const lucky = C.rarityOdds({ weights: [0, 0, 0, 0, 55, 40, 5], luck: 0.2 });
  check('Lucky Star lifts a step, never past Ancient into Immortal', Math.abs(lucky[6] - 0.05) < 1e-9 && lucky[5] > 0.4);
  const unmade = C.spoilsHtml(b, 'boss3', { tier: 1 });
  check('the Unmade: an Immortal on the first kill, 5% after', /first one <span[^>]*>Immortal<\/span> for certain/.test(unmade) && /Immortal 5%/.test(unmade), unmade.slice(0, 200));
  check('a Remnant\'s Immortal is not named until you have met it', !unmade.includes('Unwished') && (b.rem.boss3 = 1, C.spoilsHtml(b, 'boss3', {}).includes('The Unwished Crown')));
  check('the Deep is always read as Peril V', /Peril V/.test(C.spoilsHtml(b, 'ashwalker', { tier: 1 })));
  check('a summoned shade leaves nothing', /Nothing/.test(C.spoilsHtml(b, 'oathshade', {})));
  check('a grunt drops gear a fifth of the time on tier I', /Gear<\/th><td>20% of kills/.test(C.spoilsHtml(b, 'grunt', { tier: 1 })));
}

console.log(`\n${pass} passed, ${failed} failed`);
if (failed) process.exit(1);
