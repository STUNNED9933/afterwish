// (14 Dec 2026) Sigils and Resonance, in Ember's and Animus's place (sim/sigils.js). Ko Ko: "remove animus, instead we can
// have daily missions for arcane force", "same for ember"; one symbol per area, as MapleStory's Arcane Symbols.
import { World } from '../src/sim/world.js';
import { CONFIG } from '../src/config.js';
import { SIGILS, SIGIL_IDS, SIGIL_DAILY, SIGIL_MAX, sigilForce, sigilNext, growSigil, resonance, animusOf, caelumNeed, DEPTH_RES, sigilHeadStart } from '../src/sim/sigils.js';
import { LEVELS_200, animusByLevel } from '../src/sim/levels200.js';
import { DEEP, DEPTH_IDS, CAELUM } from '../src/sim/endgame.js';
import { geared } from './balance.mjs';
let pass = 0, fail = 0;
const ok = (c, name, extra = '') => { if (c) pass++; else { fail++; console.log('FAIL ' + name + (extra ? '  ' + extra : '')); } };

ok(SIGIL_IDS.length === 6 && SIGILS.caelum.maps.length === 4, 'six sigils: one for each Depth, one for Caelum (its four maps)');
ok(DEPTH_IDS.every((d) => DEEP.depths[d].ember === DEPTH_RES[d]), 'each Depth asks its Resonance');
ok(sigilForce(0) === 0 && sigilForce(1) === 30 && sigilForce(SIGIL_MAX) === 220, 'Resonance: 30 at level 1, 220 at 20');
ok(caelumNeed(CAELUM.maps.skyroad.animus) === 300 && caelumNeed(CAELUM.maps.zenith.animus) === 480 && animusOf(300) === 0.25 && animusOf(480) === 1 && animusOf(100) === 0, 'Caelum asks 300 to 480; that much Resonance is the Animus it asked');
{
  const s = { lv: 1, xp: 0 };
  let days = 0;
  while (s.lv < SIGIL_MAX && days < 1000) { growSigil(s, SIGIL_DAILY.gain); days++; }
  ok(s.lv === SIGIL_MAX && days >= 20 && days <= 40, 'a sigil reaches 20 in about a month of daily missions', `${days} days`);
}
{
  const w = new World({ seed: 2, mode: 'explore', cls: 'warrior', save: Object.assign(geared('warrior', 165, 6), { sigV: 1 }) }), p = w.player; // (a hero made since: no head start)
  ok(w.ember() === 0 && !p.sig.deep6, 'no Sigils yet: no Resonance (Ember from level is gone)');
  w.loadMap('deep6', 'town');
  ok(p.sig.deep6 && p.sig.deep6.lv === 1 && w.ember() === 30 && w.events.some((e) => e.type === 'sigilFound'), 'walking into Depth VI finds its Sigil: Resonance 30, what it asks');
  const str0 = p.stats.str;
  for (let i = 0; i < SIGIL_DAILY.kills; i++) w.sigilKill(p);
  ok(p.sig.deep6.lv === 2 && p.sigDay.done.deep6, 'today\'s mission done: the Sigil grows', JSON.stringify(p.sig.deep6));
  ok(p.stats.str > str0, 'and the main stat with it');
  for (let i = 0; i < SIGIL_DAILY.kills; i++) w.sigilKill(p);
  ok(p.sig.deep6.lv === 2 && p.sig.deep6.xp === SIGIL_DAILY.gain - sigilNext(1), 'once a day: more kills today give nothing more');
  p.sigDay.day -= 1;
  for (let i = 0; i < SIGIL_DAILY.kills; i++) w.sigilKill(p);
  ok(p.sig.deep6.lv >= 3, 'a new day: the mission again', JSON.stringify(p.sig.deep6));
  const again = new World({ seed: 2, mode: 'explore', cls: 'warrior', save: JSON.parse(JSON.stringify(w.toSave())) });
  ok(JSON.stringify(again.player.sig) === JSON.stringify(p.sig) && again.ember() === w.ember(), 'kept in the save');
  p.sig = { caelum: { lv: 20, xp: 0 }, deep6: { lv: 20, xp: 0 } }; w.recalcStats();
  ok(resonance(p.sig) === 440 && Math.abs(p.animus - animusOf(440)) < 1e-9, 'Resonance is what Mind-Lock reads now (Animus is gone)', `${p.animus}`);
}
// a hero from before the Sigils keeps every Depth and Caelum map its level had opened (Ember and Animus came from level)
{
  const okAll = [160, 164, 168, 172, 176, 180, 185, 190, 195, 200].every((L) => {
    const r = resonance(sigilHeadStart(L));
    return DEPTH_IDS.every((d) => L < LEVELS_200[DEEP.depths[d].map] || r >= DEPTH_RES[d]) && (L < LEVELS_200.skyroad || r >= caelumNeed(animusByLevel(L)));
  });
  ok(okAll && resonance(sigilHeadStart(159)) === 0, 'head start: what each level had opened before, kept');
  const old = new World({ seed: 2, mode: 'explore', cls: 'mage', save: geared('mage', 190, 6) });
  ok(old.ember() >= caelumNeed(animusByLevel(190)) && old.player.animus >= animusByLevel(190) - 1e-9, 'a level 190 hero from before: its Caelum maps still fair', `${old.ember()} ${old.player.animus}`);
  const again = new World({ seed: 2, mode: 'explore', cls: 'mage', save: Object.assign(JSON.parse(JSON.stringify(old.toSave())), { level: 200 }) });
  ok(JSON.stringify(again.player.sig) === JSON.stringify(old.player.sig), 'given once: a later load gives nothing more');
}
console.log(`sigils: ${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
