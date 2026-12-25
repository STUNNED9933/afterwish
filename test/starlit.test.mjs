// (2.57.0) Starlight and the Starlit maps (sim/starlit.js, farlands.js `star`): one in each of the Far Lands, off the road; what a hero's upgrades do there; the quest that
// shows it; and the Guide's "Get stronger". Ko Ko: "clear damage-reduction steps below requirement, more EXP / thicker packs at or above it".
import './helpers/legacy-skills.mjs';
import { STARLIT, starlightOf, starlitScale, starlitSteps } from '../src/sim/starlit.js';
import { MAPS, STARLIT_IDS, starlitFor, buildMap, sharedRoad } from '../src/sim/maps.js';
import { SLOTS, MAX_PLUS } from '../src/sim/items.js';
import { FAR, FAR_IDS } from '../src/sim/farlands.js';
import { regionOf, regionBand, mapKind, REGIONS } from '../src/sim/regions.js';
import { ENEMIES } from '../src/sim/defs.js';
import { QUESTS } from '../src/sim/story.js';
import { World } from '../src/sim/world.js';
import { realmHero } from '../src/sim/realmhero.js';
import { strongerSteps, wallPlus, guidePage } from '../src/ui/guidepage.js';
import { trainMaps, questWants } from '../src/ui/guide.js';
import { CONFIG } from '../src/config.js';
let pass = 0, fail = 0;
const ok = (c, name, extra = '') => { if (c) pass++; else { fail++; console.log('FAIL ' + name + (extra !== '' ? '  ' + extra : '')); } };

// ---- the rule
ok(STARLIT.max === SLOTS.length * MAX_PLUS, 'Starlight runs to every slot at the highest upgrade');
ok(starlightOf({ equipped: { weapon: { plus: 7 }, helm: { plus: 3 }, ring: null } }) === 10 && starlightOf({}) === 0 && starlightOf(null) === 0, 'it is the upgrades on what is worn, added up');
{
  const at = (h) => starlitScale(h, 40);
  ok(at(40).met && at(40).dealt === 1 && at(40).taken === 1 && at(40).exp === 1.5, 'with what a map asks: blows land whole, and each enemy pays half again');
  ok(at(50).dealt === 1.1 && at(49).dealt === 1, 'ten more than it asks: a tenth harder');
  let was = 0, wasT = 9; const seen = new Set();
  for (let h = 0; h <= 60; h++) { const s = at(h); if (s.dealt < was || s.taken > wasT) ok(false, `more Starlight is never worse (at ${h})`); was = s.dealt; wasT = s.taken; seen.add(s.dealt); }
  ok(seen.size === STARLIT.steps.length + 1, 'in plain steps', [...seen].join());
  ok(at(39).exp === 1 && at(39).next === 40 && at(20).dealt === 0.35 && at(0).dealt === 0.15, 'short of it: no more EXP than anywhere, and it says where the next step is');
  for (let h = 0; h < 50; h++) { const s = at(h); if (!(s.next > h && at(s.next).dealt > s.dealt)) ok(false, `the next step named is one (at ${h})`, s.next); }
  ok(starlitSteps(40).map((r) => r.from).join() === '50,40,36,30,20,0', "the card's steps are the rule's", starlitSteps(40).map((r) => r.from).join());
  ok(starlitScale(0, 0).dealt === 1 && starlitScale(0, undefined).exp === 1, 'anywhere else it does nothing');
}
// ---- the maps
ok(STARLIT_IDS.length === 8 && FAR_IDS.every((r) => STARLIT_IDS.filter((id) => regionOf(id) === r).length === 1), 'one in each of the Far Lands');
for (const id of STARLIT_IDS) {
  const M = MAPS[id], base = MAPS[M.portals[0].to], built = buildMap(id);
  ok(M.portals.length === 1 && base && base.portals.some((g) => g.to === id) && Math.abs(base.level - M.level) <= 5, `${M.name}: a way in off ${base && base.name}, and back`);
  ok(mapKind(id) === 'starlit' && sharedRoad(id) && built.starlit === M.starlit && built.spawns.length > 20 && Object.keys(M.roster).every((t) => ENEMIES[t]), `${M.name}: its own kind of map, shared, with thicker packs`);
  ok(M.level >= 100 && M.starlit <= 60 && M.level >= regionBand(regionOf(id))[0], `${M.name}: from level 100, and asks what the anvil gives in reason`);
  ok(!Object.values(QUESTS).some((q) => q.goal && (q.goal.map === id || q.goal.reach === id)), `${M.name}: no quest needs it`);
}
{ const L = [...STARLIT_IDS].sort((a, b) => MAPS[a].level - MAPS[b].level).map((id) => MAPS[id].starlit); ok(L.every((x, i) => !i || x >= L[i - 1]), 'the higher the level, the more it asks', L.join()); }
ok(starlitFor(108, 0) === 'nightorchard' && starlitFor(130, 45) === 'secondsky' && starlitFor(130, 41) === 'starseam' && MAPS[starlitFor(200, 100)].starlit === 55, 'the one that suits a hero is the highest they are ready for');
// ---- in the world
const make = (lv, plus) => { const s = realmHero({ cls: 'mage', spec: 'leymage', level: lv, gear: 'typical', story: 'done' }); for (const k of SLOTS) if (s.equipped[k]) s.equipped[k].plus = plus; return s; };
const hitOf = (plus, map) => {
  const w = new World({ seed: 9, mode: 'explore', cls: 'mage', save: make(112, plus) }); w.loadMap(map, 'start');
  const p = w.player, e = w.enemies.find((x) => !x.dead && !x.elite); w.events.length = 0;
  const hp = (e.hp = e.maxHp = 1e12);
  w.hitEnemy(e, 1e6, { source: 'q', canCrit: false });
  return { w, dealt: hp - e.hp, p, e };
};
{
  const near = (a, b) => Math.abs(a / b - 1) < 0.02;
  const s = (plus) => starlitScale(plus * 5, MAPS.lowstars.starlit);
  const a = hitOf(6, 'lowstars'), b = hitOf(3, 'lowstars'), c = hitOf(8, 'lowstars'), d = hitOf(6, 'gullcry');
  ok(a.w.starlit().met && a.w.starlit().exp === 1.5 && d.w.starlit().exp === 1, 'at 30 of 30 the map is open to them; elsewhere nothing changes');
  ok(near(a.dealt / b.dealt, s(6).dealt / s(3).dealt) && near(c.dealt / a.dealt, 1.1), 'the same blow lands as the steps say', [a.dealt, b.dealt, c.dealt].map(Math.round).join());
  const exp = (plus) => { const { w, e } = hitOf(plus, 'lowstars'); let got = 0; const g = w.gainExp; w.gainExp = function (n) { got += n; return g.call(this, n); }; e.hp = 1; w.hitEnemy(e, 1e9, { source: 'q', canCrit: false }); return got; };
  ok(near(exp(6) / exp(5), 1.5), 'and each kill pays half again', (exp(6) / exp(5)).toFixed(3));
}
// ---- its quest, and the Guide
{
  const Q = QUESTS.starlight, w = new World({ seed: 4, mode: 'explore', cls: 'mage', save: make(112, 6) });
  ok(Q && Q.giver === 'bram' && Q.cat === 'feature' && Q.twist && QUESTS.expedition.cat === 'feature', "Bram's quest opens it, as new content");
  w.player.quests.starlight = { s: 'active', n: 0 };
  ok(questWants(w, 'starlight')[0].map === 'lowstars', 'it leads to the one that suits you', JSON.stringify(questWants(w, 'starlight')));
  w.loadMap('lowstars', 'start'); w.questEvent('kill', w.enemies[0]); ok(w.player.quests.starlight.n === 1, 'a kill there counts');
  for (const k of SLOTS) w.player.equipped[k].plus = 0;
  w.questEvent('kill', w.enemies[1]); ok(w.player.quests.starlight.n === 1, 'not short of the Starlight');
  ok(!trainMaps(w, 9).includes('lowstars'), 'the Guide does not send you to level where you are short');
  const S = strongerSteps(w, 9);
  ok(S.some((x) => x.id === 'plus') && S.some((x) => x.id === 'starlit') && guidePage(w).stronger.length > 0, 'and says what to do about it', S.map((x) => x.id).join());
  for (const k of SLOTS) w.player.equipped[k].plus = 6;
  ok(trainMaps(w, 9).includes('lowstars') && !strongerSteps(w, 9).some((x) => x.id === 'plus'), 'once done, it does');
}
ok(wallPlus(59) === 0 && wallPlus(60) >= 1 && wallPlus(100) === 5 && wallPlus(200) === 10, 'nothing is asked of gear before 60, then more as the levels go');
void CONFIG; void REGIONS; void FAR;
console.log(`starlit: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
