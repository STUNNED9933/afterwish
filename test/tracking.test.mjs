// (28 Dec 2026) A quest asked for before it is open. Ko Ko: "last time i tried to track a quest not unlocked yet it took me in circles, please make sure if the player tried to track a quest
// they have not unlocked, they should be informed that they are not ready and are instead rerouted to another quest to unlock the original one". For every quest of the game, at several points
// of the story: what comes first is a quest that can be done now, and doing it, and the next, opens the one asked for (or comes to a level, which is said). node test/tracking.test.mjs
import fs from 'node:fs';
import { World } from '../src/sim/world.js';
import { QUESTS } from '../src/sim/story.js';
import { MAPS } from '../src/sim/maps.js';
import { CONFIG } from '../src/config.js';
import { realmHero } from '../src/sim/realmhero.js';
import { goBlock, unlockFirst, guideTo, mapReady } from '../src/ui/guide.js';
let good = 0; const bad = [], ok = (c, w) => { if (c) good++; else bad.push(w); };
const make = (level, story) => { const w = new World({ seed: 3, mode: 'explore', cls: 'warrior', save: realmHero({ cls: 'warrior', spec: 'berserker', level, gear: 'typical', story }) }); w.step(CONFIG.TICK); return w; };
let rerouted = 0;
for (const level of [12, 60, 130, 200]) {
  const w = make(level, 'none'), p = w.player, was = JSON.stringify(p.quests || {});
  for (const id of Object.keys(QUESTS)) {
    if (QUESTS[id].retired) continue;
    p.quests = JSON.parse(was); const steps = [];
    for (let k = 0; k < 120; k++) {
      const F = unlockFirst(w, id); if (!F) break;
      if (k === 0) rerouted++;
      if (F.id === id || steps.includes(F.id)) { steps.push(F.id); ok(false, `${id} at ${level}: round in a circle ${steps.slice(-4).join(' > ')}`); break; }
      if (goBlock(w, F.id)) { ok(false, `${id} at ${level}: sent to ${F.id}, which is not open either`); break; }
      if (!F.why) { ok(false, `${id} at ${level}: no reason said`); break; }
      steps.push(F.id); p.quests[F.id] = { s: 'done' };
    }
    ok(steps.length < 119, `${id} at ${level}: never opens`);
  }
}
ok(rerouted > 100, `many quests are asked for before they are open: ${rerouted}`);
{ // Caelum's maps, in order, short of Resonance: the walk goes on from the last one reached, to the next one's gate
  const w = make(200, 'done'), p = w.player; p.quests.sky1 = { s: 'active', n: 0 }; p.visited = ['town', 'verge', 'skyroad']; w.realm = { res: 310 };
  w.loadMap('skyroad', 'town'); w.step(CONFIG.TICK);
  ok(!mapReady(w, 'answers') && mapReady(w, 'answers', true), 'short of Resonance a quest does not lead there, a place asked for does');
  const t = guideTo(w, [{ map: 'answers' }], true); ok(t && t.portal === 'answers', `from the Sky Road, its far portal: ${JSON.stringify(t)}`);
  const d = guideTo(w, [{ map: 'shutdoor' }], true); ok(d && d.portal === 'shutdoor', `and its boss, by the door: ${JSON.stringify(d)}`);
  w.loadMap('town', 'town'); w.step(CONFIG.TICK); const h = guideTo(w, [{ map: 'wants' }], true); ok(h && h.gate === 'skyroad', `from Haven: the last map reached, then on foot: ${JSON.stringify(h)}`);
}
{ const main = fs.readFileSync(new URL('../src/main.js', import.meta.url), 'utf8'); ok(/Tracking next quest/.test(main) && /function reroute\(/.test(main), 'the quest being followed is named, pinned'); void MAPS; }
for (const b of bad.slice(0, 40)) console.log('FAIL', b);
console.log(`tracking: ${good} passed, ${bad.length} failed`);
process.exit(bad.length ? 1 : 0);
