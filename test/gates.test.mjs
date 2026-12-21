// (1.45) A door the account opened asks each hero for their own strength; and a hero who has just arrived is safe.
import './helpers/legacy-skills.mjs'; // (skills rework) the old way of opening skills, for checks written before the tree
import { World } from '../src/sim/world.js';
import { CONFIG } from '../src/config.js';
import { CAELUM } from '../src/sim/endgame.js';
import { GATES, ARRIVE, heroPower } from '../src/sim/gates.js';
import { PIECES, LOUDNESS, pieceGain } from '../src/music/recorded.js';
import { cursorCss, cursorSvg, CURSOR_STYLES, CURSOR_SIZES, CURSOR_COLORS, CURSOR_KINDS } from '../src/ui/cursor.js';
let pass = 0, fail = 0;
const ok = (c, name, extra = '') => { if (c) pass++; else { fail++; console.log('FAIL ' + name + (extra ? '  ' + extra : '')); } };
const make = (level) => { const w = new World({ seed: 3, mode: 'explore', cls: 'mage', save: { v: 2, level } }); for (let i = 0; i < 3; i++) w.step(CONFIG.TICK); w.events.length = 0; return w; };
const opened = (w) => { const p = w.player; p.bossKills = p.bossKills || {}; for (const id of CAELUM.ids) p.bossKills[CAELUM.maps[id].boss] = 1; }; // the account has beaten the four Granted
const go = (w, to) => { w.command({ type: 'travel', to }); const evs = []; for (let i = 0; i < 3; i++) { w.step(CONFIG.TICK); evs.push(...w.events); w.events.length = 0; } return evs; };
{
  // (level 200) Lacuna is 200 and up, Caelum 180 and up (sim/levels200.js): each door asks for its own level
  const LL = GATES.lacuna.level, CL = GATES.caelum.level;
  const A = make(60); opened(A); const here = A.map.id, ev = go(A, 'glade').find((e) => e.type === 'mapLocked');
  // (2.17.0) Lacuna is the climb from 176 to 200 now (Ko Ko, 22 December 2026: "perhaps lacuna can come before caelum"): the
  // crack asks for 176 where it asked for 200, and Caelum, the end of the climb, for 198 where it asked for 180
  ok(A.map.id === here && ev && ev.lack && ev.lack.level === LL && LL === 176, 'the crack does not take a level 60 hero through, though the account has opened it (it asks for 176)', JSON.stringify(ev || null).slice(0, 120));
  const B = make(LL); opened(B); const cp = heroPower(B), evB = go(B, 'glade').find((e) => e.type === 'mapLocked');
  ok(cp > 0 && cp < GATES.lacuna.cp && B.map.id !== 'glade' && evB && evB.lack && evB.lack.cp === GATES.lacuna.cp && !evB.lack.level, 'nor a hero of that level without the Combat Power (it says how much, and how much they have)', `${cp} of ${GATES.lacuna.cp}`);
  const keep = GATES.lacuna.cp; GATES.lacuna.cp = cp;
  const C = make(LL); opened(C); go(C, 'glade');
  GATES.lacuna.cp = keep;
  ok(C.map.id === 'glade', 'a hero with the level and the power goes through', C.map.id);
  ok(C.player.arriveT > 0, 'and arrives safe');
  const D = make(LL); const evD = go(D, 'glade').find((e) => e.type === 'mapLocked');
  ok(D.map.id !== 'glade' && evD && evD.quest, 'an account that has not beaten the four Granted is told so, as before');
  const E = make(40); opened(E); const sky = CAELUM.ids[0], evE = go(E, sky).find((e) => e.type === 'mapLocked');
  ok(E.map.id !== sky && evE && evE.lack && evE.lack.level === CL && CL === 198, 'Caelum opened by the account alone asks this hero for its level (198: two below its maps)');
  const F = make(CL); opened(F); const evF = go(F, sky).find((e) => e.type === 'mapLocked');
  ok(F.map.id !== sky && evF && evF.lack && evF.lack.cp === GATES.caelum.cp && GATES.caelum.cp >= 300000, 'and for Combat Power: half of what its first Granted asks (1.52; level 200: the table measured again)', String(GATES.caelum.cp));
}
{ // safe on arrival
  const w = make(60), p = w.player;
  w.goMap('greenwood', 'town'); for (let i = 0; i < 6; i++) w.step(CONFIG.TICK);
  const h0 = p.hp, r0 = w.hitPlayer(50, { parryable: false, src: { x: p.x + 2, z: p.z } });
  ok(!w.map.safe && p.arriveT > ARRIVE.min && r0 === 'dodged' && p.hp === h0, 'just arrived on a map that fights, nothing can hurt the hero', `${r0} ${p.arriveT}`);
  w.command({ type: 'move', x: p.x + 3, z: p.z }); for (let i = 0; i < 30; i++) w.step(CONFIG.TICK);
  ok(p.arriveT > 0 && w.hitPlayer(50, { parryable: false, src: { x: p.x + 2, z: p.z } }) === 'dodged', 'not for its first 2 seconds, whatever they do');
  for (let i = 0; i < Math.round((ARRIVE.min + ARRIVE.tail) * 60); i++) w.step(CONFIG.TICK);
  const h1 = p.hp, r1 = w.hitPlayer(50, { parryable: false, src: { x: p.x + 2, z: p.z } });
  ok(!(p.arriveT > 0) && r1 !== 'dodged' && h1 > 0, 'once they have moved and the 2 seconds are over, it ends', `${r1} ${p.arriveT}`);
  const v = make(60), q = v.player; v.goMap('greenwood', 'town'); for (let i = 0; i < Math.round((ARRIVE.max + 0.2) * 60); i++) v.step(CONFIG.TICK);
  ok(!(q.arriveT > 0), 'and it ends by itself after 8 seconds');
  const t = make(60); t.goMap('greenwood', 'town'); for (let i = 0; i < 3; i++) t.step(CONFIG.TICK); t.goMap('town', 'greenwood'); for (let i = 0; i < 3; i++) t.step(CONFIG.TICK);
  ok(t.map.safe && !(t.player.arriveT > 0), 'a safe place needs none');
}
{ // music: every piece has its measured loudness, and none is played louder than the level they share
  const bad = Object.entries(PIECES).filter(([, p]) => !(p.lufs < -10 && p.lufs > -30)).map(([k]) => k);
  const out = Object.keys(PIECES).map((k) => PIECES[k].lufs + 20 * Math.log10(pieceGain(k)));
  ok(bad.length === 0 && Math.max(...out) - Math.min(...out) < 0.6 && Math.max(...out) <= LOUDNESS + 0.01, 'every piece of music is played at one loudness (within 0.6 LU)', `${bad.join(',')} ${(Math.max(...out) - Math.min(...out)).toFixed(2)}`);
}
{ // the cursor
  let n = 0, badc = [];
  for (const style of Object.keys(CURSOR_STYLES)) for (const size of Object.keys(CURSOR_SIZES)) for (const color of Object.keys(CURSOR_COLORS)) for (const kind of CURSOR_KINDS) {
    const css = cursorCss({ style, size, color }, kind); n++;
    if (style === 'system' ? !/^[a-z]+$/.test(css) : !(css.startsWith('url("data:image/svg+xml,') && /\) \d+ \d+, [a-z]+$/.test(css) && css.length < 6000)) badc.push(`${style}/${size}/${color}/${kind}`);
  }
  const s = cursorSvg({ style: 'ring', size: 'large', color: 'gold' });
  ok(badc.length === 0 && n >= 600 && s.px === 44 && s.svg.includes('#0b0d12') && s.svg.includes('#ffd25a'), 'every cursor choice makes a cursor: a bright shape with a dark edge, and a fallback', badc.slice(0, 3).join(' '));
  const pics = CURSOR_KINDS.map((k) => cursorSvg({}, k).svg);
  ok(new Set(pics).size === CURSOR_KINDS.length && cursorSvg({}, 'foe').svg.includes('#ff4a3a') && cursorCss({}).includes(' 3 2, default'), 'the pointer, the scope, the sword, the speech bubble and the two eyes are six different pictures (an arrow by default, its point at the tip)');
}
{ // (1.52) no hard guard on bosses
  const w = make(100), p = w.player; w.map.safe = false;
  const e = w.spawnEnemy('boss', { x: p.x + 3, z: p.z, level: 100 }); const H = e.maxHp;
  w.hitEnemy(e, H * 50, { source: 'q' });
  ok(e.dead && !('BOSS_GUARD' in CONFIG), 'a boss has no guard: a blow big enough ends it (1.52, Ko Ko: no hard guards)');
}
{ // (1.52.1) a rebirth does not shut what the four Granted opened
  const { lifeOfSave } = await import('../src/sim/wishkeep.js');
  const { rebirthSave } = await import('../src/sim/rebirth.js');
  const w = make(100), p = w.player;
  for (const id of CAELUM.ids) { p.bossKills[CAELUM.maps[id].boss] = 1; p.eternalFirsts.push(CAELUM.maps[id].boss); }
  ok(w.caelumAll(p) && lifeOfSave(w.toSave()).caelum, 'all four Granted beaten: Caelum is open for the account');
  const sv = rebirthSave(w.toSave(), () => null, null, null);
  const w2 = new World({ seed: 5, mode: 'explore', cls: sv.cls, save: sv });
  ok(!(w2.player.bossKills.fiat > 0) && w2.caelumAll(w2.player) && lifeOfSave(sv).caelum, 'and it stays open after that hero is reborn (1.52.1: the count of bosses starts again, the record of the Granted does not)');
}
console.log(`gates, arrival, music, cursor: ${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
