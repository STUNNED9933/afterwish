// (1.105) The tester's tools (ui/tester.js): what they do to a world, and the mark they leave on the hero.
//   node test/tester.test.mjs
import './helpers/legacy-skills.mjs'; // (skills rework) the old way of opening skills, for checks written before the tree
globalThis.localStorage = { _: {}, getItem(k) { return this._[k] ?? null; }, setItem(k, v) { this._[k] = String(v); } };
const { World } = await import('../src/sim/world.js');
const { QUESTS } = await import('../src/sim/story.js');
const { questTools, heroTools, mainChain, loadSnaps } = await import('../src/ui/tester.js');
let pass = 0, fail = 0;
const ok = (c, name, extra = '') => { if (c) pass++; else { fail++; console.log('FAIL ' + name + (extra !== '' ? '  ' + extra : '')); } };

// the story, in order
const chain = mainChain();
ok(chain.length > 60 && new Set(chain).size === chain.length && chain.every((id) => QUESTS[id] && (QUESTS[id].cat === 'main' || QUESTS[id].cat === 'story')), 'the story: every main and chapter quest once', chain.length);
ok(chain.every((id, i) => !QUESTS[id].after || !chain.includes(QUESTS[id].after) || chain.indexOf(QUESTS[id].after) < i), 'each after the one it follows');
ok(QUESTS[chain[0]].name === 'The Road Out', 'it starts with The Road Out', QUESTS[chain[0]].name);

// quests
{
  const w = new World({ seed: 1, mode: 'explore', cls: 'warrior' });
  const at = questTools.storyTo(w, chain[12]);
  ok(at === 12 && chain.slice(0, 12).every((id) => w.questState(id) === 'done') && chain.slice(12).every((id) => !w.player.quests[id]), 'jump in the story: everything before done, the rest not taken');
  const id = chain[12];
  questTools.start(w, id);
  ok(w.player.quests[id].s === 'active' && w.player.quests[id].n === 0, 'take');
  questTools.ready(w, id);
  ok(w.questState(id) === 'ready', 'ready: hand it in at its giver');
  questTools.done(w, id);
  ok(w.questState(id) === 'done', 'done');
  questTools.reset(w, id);
  ok(!w.player.quests[id], 'reset: as if never offered');
}

// the hero
{
  const w = new World({ seed: 2, mode: 'explore', cls: 'mage' });
  heroTools.level(w, 45);
  ok(w.player.level === 45 && w.player.skillPoints > 0, 'up to a level, earning it (skill points and all)', w.player.level);
  heroTools.jobs(w, 'pyromancer');
  ok(w.player.job1 && w.player.job2 && w.player.spec === 'pyromancer' && !w.player.job3, 'the jobs of that level, and the subclass');
  heroTools.ranks(w);
  ok(w.player.skillPoints === 0, 'skill points spent');
  heroTools.gear(w, 4);
  ok(Object.values(w.player.equipped).every((it) => it && it.rarity === 4 && it.tier === 30), 'a full set of that rarity (by its flames), of the tier that level wears (gear rework)');
  const g = w.player.gold || 0; heroTools.gold(w, 100000);
  ok(w.player.gold === g + 100000, 'gold');
  heroTools.potions(w);
  ok(w.player.use.some((u) => u.id === 'hp3' && u.n >= 50) && w.player.use.some((u) => u.id === 'mp3' && u.n >= 50), 'potions of that level');
  w.player.hp = 1; w.player.mp = 0; heroTools.heal(w);
  ok(w.player.hp === w.player.stats.maxHp && w.player.mp === w.player.stats.maxMp, 'full again');
  heroTools.level(w, 8);
  ok(w.player.level === 8, 'down to a level');
}

// the mark
{
  const w = new World({ seed: 3, mode: 'explore', cls: 'rogue' });
  ok(!w.toSave().testHero, 'a hero is not a test hero');
  w.player.testHero = true;
  const save = JSON.parse(JSON.stringify(w.toSave()));
  ok(save.testHero === true && new World({ seed: 3, mode: 'explore', cls: 'rogue', save }).player.testHero === true, 'the mark is kept in the save');
  ok(!('tester' in save) || save.tester !== true, 'and is not the Playtester title (1.86)');
}
// snapshots are this browser's own
ok(typeof loadSnaps() === 'object', 'snapshots read from this browser (none yet)');
// the server never takes a test hero (net/shards.js join)
{
  const fs = await import('node:fs');
  const src = fs.readFileSync(new URL('../src/net/shards.js', import.meta.url), 'utf8');
  ok(/!hello\.save\.testHero \? hello\.save : null/.test(src), 'the server refuses a test hero\'s save');
}

console.log(`tester: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
