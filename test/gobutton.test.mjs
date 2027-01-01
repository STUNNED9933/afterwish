// (2.55.0) The Go button of every quest. Ko Ko, 25 December 2026: "the go button for the expedition quest is wrong and not helpful. can you check that all the auto pathing is
// correct when clicking go?" Every quest a hero can hold, held at about its level, from Haven and from where it is given: Go leads, map by map, to where its work is (or to whoever
// takes it back), or opens the window it is done in, or says what the hero is short of. Never nothing, never round in a circle. node test/gobutton.test.mjs
import fs from 'node:fs';
import { World } from '../src/sim/world.js';
import { QUESTS, NPCS, questOpensAt } from '../src/sim/story.js';
import { MAPS } from '../src/sim/maps.js';
import { CONFIG } from '../src/config.js';
import { GATES } from '../src/sim/gates.js';
import { realmHero } from '../src/sim/realmhero.js';
import { storiesStep, guideTo, guideTarget, questWants, notReadyWhy } from '../src/ui/guide.js';
const main = fs.readFileSync(new URL('../src/main.js', import.meta.url), 'utf8'), from = main.indexOf('function questWindow('), body = main.slice(from, main.indexOf('let goFor', from));
const WINDOWS = ['expedition', 'battle' /* (2.114.0) Go takes you there */, 'spirit', 'weave', 'pattern', 'mend', 'stories'];
let good = 0; const bad = [], ok = (c, w) => { if (c) good++; else bad.push(w); };
for (const k of WINDOWS) ok(body.includes(`g.${k}`), `a quest to ${k} opens its window`);
const LACUNA_AT = GATES.lacuna.level; // (nobody is in Lacuna below its gate's level)
const GONE = (q) => (q.goal.nmTrial && !CONFIG.NIGHTMARE_ON) || q.goal.wave; // (closed doors: Nightmare, the Echo Ring. Nobody is given these)
const SPEC = { warrior: 'samurai', archer: 'sharpshooter', rogue: 'corsair', mage: 'leymage' };
for (const early of [false, true]) for (const id of Object.keys(QUESTS)) { // (2.107.4: and at the first level it is offered, not only six past it. The Far Lands' letters, two levels early, led nowhere)
  const q = QUESTS[id]; if (!q.goal || GONE(q)) continue;
  const cls = Object.keys(SPEC).find((c) => id.endsWith('_' + c)) || (q.cls && [].concat(q.cls)[0]) || 'warrior', level = early ? Math.max(1, Math.min(200, Math.max(questOpensAt(q), NPCS[q.giver] && MAPS[NPCS[q.giver].map] && MAPS[NPCS[q.giver].map].lacuna ? LACUNA_AT : 0))) : Math.max(5, Math.min(200, (q.level || 1) + 6));
  const w = new World({ seed: 3, mode: 'explore', cls, save: realmHero({ cls, spec: SPEC[cls], level, gear: 'typical', story: 'done' }) }), p = w.player;
  if (q.path) { if (p.spec) p.spec = q.path; p.path = q.path; } // (2.73.0) a Path Quest: on that path
  if (early) for (let a = q.after; a && QUESTS[a]; a = QUESTS[a].after) p.quests[a] = { s: 'done', n: 1 }; // (what comes before it has been done, or it would not be offered)
  for (const state of ['active', 'ready']) for (const start of ['town', (NPCS[q.giver] && NPCS[q.giver].map) || 'town']) {
    if (!MAPS[start] || (state === 'active' && q.goal.reach === start)) continue; // (to reach where you stand is done already)
    w.loadMap(start, 'town'); w.step(CONFIG.TICK); p.quests[id] = { s: state, n: 0 }; p.visited = [...new Set(['town', start, (NPCS[q.giver] && NPCS[q.giver].map) || 'town'])]; /* (whoever gives it has been met) */ p.hp = p.stats.maxHp;
    const seen = [w.map.id]; let end = 'walked forty maps';
    for (let k = 0; k < 40; k++) {
      const t = guideTarget(w, id);
      if (!t) { const why = notReadyWhy(w, id); end = why ? '' : state === 'active' && WINDOWS.some((g) => q.goal[g]) ? '' : `nothing to follow on ${w.map.id}`; break; } // (2.113.3: Edric was let off here, and Go led nowhere on his map)
      const to = t.portal || t.gate || (t.stone === true ? 'town' : t.stone);
      if (!to) { end = (questWants(w, id) || []).some((x) => x.map === w.map.id) ? '' : `it ends on ${w.map.id}, where nothing of it is`; break; }
      if (seen.includes(to)) { end = `round in a circle: ${seen.join(' > ')} > ${to}`; break; }
      seen.push(to); w.loadMap(to, w.map.id); if (!p.visited.includes(to)) p.visited.push(to); w.step(CONFIG.TICK);
      if (!p.quests[id] || p.quests[id].s !== state) { end = ''; break; } // (getting there was the quest)
      if (w.map.id !== to) { end = `turned back from ${to}`; break; }
    }
    ok(!end, `${id} (${state}, level ${level}, from ${start}): ${end}`); delete p.quests[id];
  }
}
// (2.107.5) and not taken yet: at the first level it is offered, Go leads from Haven to whoever has it
for (const id of Object.keys(QUESTS)) {
  const q = QUESTS[id]; if (!q.goal || GONE(q) || q.path || q.repeat) continue; const cls = Object.keys(SPEC).find((c) => id.endsWith('_' + c)) || (q.cls && [].concat(q.cls)[0]) || 'warrior', at = NPCS[q.giver]; if (!at || !MAPS[at.map || 'town'] || MAPS[at.map || 'town'].lacuna || MAPS[at.map || 'town'].wishkeep) continue;
  const w = new World({ seed: 3, mode: 'explore', cls, save: realmHero({ cls, spec: SPEC[cls], level: Math.max(1, Math.min(200, questOpensAt(q))), gear: 'typical', story: 'done' }) }), p = w.player; for (let a = q.after; a && QUESTS[a]; a = QUESTS[a].after) p.quests[a] = { s: 'done', n: 1 }; delete p.quests[id]; w.loadMap('town', 'town'); w.step(CONFIG.TICK); p.visited = ['town']; if (!w.questOpen(id)) continue;
  const to = at.map || 'town', seen = ['town']; let end = 'walked forty maps'; for (let k = 0; k < 40; k++) { if (w.map.id === to) { end = ''; break; } const t = guideTo(w, [{ map: to, npc: q.giver }]), next = t && (t.portal || t.gate || (t.stone === true ? 'town' : t.stone)); if (!next) { end = `nothing to follow on ${w.map.id}`; break; } if (seen.includes(next)) { end = 'round in a circle'; break; } seen.push(next); w.loadMap(next, w.map.id); if (!p.visited.includes(next)) p.visited.push(next); w.step(CONFIG.TICK); }
  ok(!end, `${id} (not taken, level ${p.level}): to ${q.giver} in ${to}: ${end}`);
}
// (2.61.1) Haven Grows: Go leads to the step of the side stories that comes next, from the first errand on
{
  const w = new World({ seed: 3, mode: 'explore', cls: 'mage', save: realmHero({ cls: 'mage', spec: 'leymage', level: 25, gear: 'typical' }) }), p = w.player;
  w.loadMap('town', 'town'); p.quests = { road: { s: 'done' }, havengrows: { s: 'active', n: 0 } }; p.level = 25;
  const s = storiesStep(w); ok(s && s.id === 'scarf' && s.rank === 1, `Pip's first errand is the next step: ${JSON.stringify(s)}`);
  ok(!!guideTarget(w, 'havengrows'), 'and the line on the ground leads to him');
  p.quests.scarf = { s: 'done' }; p.quests.scarf2 = { s: 'done' }; const n = storiesStep(w); ok(n && n.id === 'knights', `then Bram's, for a later level: ${JSON.stringify(n)}`);
}
for (const b of bad) console.log('FAIL', b);
console.log(`gobutton: ${good} passed, ${bad.length} failed`);
process.exit(bad.length ? 1 : 0);
