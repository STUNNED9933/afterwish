// (28 Dec 2026) Resonance asked before going in (world.js resAsk), and shown as a bar (ui/resbar.js). Ko Ko: "trying to enter caelum with insufficient resonance should trigger an warning with a bar".
import { World } from '../src/sim/world.js';
import { CONFIG } from '../src/config.js';
import { realmState } from '../src/sim/realm.js';
import { realmHero } from '../src/sim/realmhero.js';
import { MAPS } from '../src/sim/maps.js';
import { resBarHtml, resEffect } from '../src/ui/resbar.js';
let pass = 0, fail = 0; const ok = (c, n, x = '') => { if (c) pass++; else { fail++; console.log('FAIL ' + n + (x ? '  ' + x : '')); } };
const w = new World({ seed: 4, mode: 'explore', cls: 'warrior', save: realmHero({ cls: 'warrior', spec: 'berserker', level: 200 }), realm: realmState() }); const p = w.player, evs = [];
const run = (s) => { for (let i = 0; i < Math.round(s * 60); i++) { p.hp = p.stats.maxHp; w.step(CONFIG.TICK); evs.push(...w.events); w.events.length = 0; } };
const go = (c) => { evs.length = 0; w.command(c); run(0.05); };
ok(w.resNeed('skyroad') === 300 && w.resNeed('zenith') === 480 && w.resNeed('shutdoor') === 300 && w.resNeed('deep6') === 30 && w.resNeed('greenwood') === 0, 'what each land asks, a boss\'s room as its land');
go({ type: 'realm', do: 'res', n: 200 }); ok(w.ember() === 200, 'the Test Realm sets it');
if (!w.caelumOpen('skyroad')) { p.quests = p.quests || {}; p.quests.sky1 = { s: 'active', n: 0 }; }
w.loadMap('town', null); run(0.1);
go({ type: 'travel', to: 'skyroad' }); const a = evs.find((e) => e.type === 'bossDoor');
if (w.resOpen('skyroad')) {
  ok(a && a.res && a.need === 300 && a.have === 200 && w.map.id === 'town', 'short of it: asked first, still in town', JSON.stringify(a));
  go({ type: 'travel', to: 'skyroad', sure: true }); ok(w.map.id === 'skyroad', 'go anyway: gone'); run(1);
  const d = w.map.portals.find((g) => g.door); p.x = p.px = d.x; p.z = p.pz = d.z; w.portalArmed = true; evs.length = 0; run(4); ok(w.map.id === 'shutdoor' && !evs.some((e) => e.type === 'bossDoor' && e.res), 'its boss\'s room asks nothing more', w.map.id);
  ok(w.enemies.length === 1 && w.enemies[0].def.granted && w.enemies[0].bars === 100 && w.enemies[0].ember === 300, 'the Granted, alone in it, as strong as on its road');
  w.loadMap('town', null); go({ type: 'realm', do: 'res', n: 480 }); go({ type: 'travel', to: 'skyroad' }); ok(w.map.id === 'skyroad', 'enough: no question');
} else ok(false, 'the test hero can go to Caelum at all');
ok(/160 short/.test(resBarHtml(320, 480)) && /\+40 to spare/.test(resBarHtml(520, 480)) && /every blow you land is 1/.test(resEffect(100, 480)) && /full strength/.test(resEffect(480, 480)), 'the bar says how short, or how much to spare');
ok(MAPS.skyroad.lair === 'shutdoor', 'the door is on the road');
console.log(`resonance: ${pass} passed, ${fail} failed`); if (fail) process.exit(1);
