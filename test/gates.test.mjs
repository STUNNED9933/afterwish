// (1.45) A door the account opened asks each hero for their own strength; and a hero who has just arrived is safe.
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
  const A = make(60); opened(A); const here = A.map.id, ev = go(A, 'glade').find((e) => e.type === 'mapLocked');
  ok(A.map.id === here && ev && ev.lack && ev.lack.level === 100, 'the crack does not take a level 60 hero through, though the account has opened it', JSON.stringify(ev || null).slice(0, 120));
  const B = make(100); opened(B); const cp = heroPower(B), evB = go(B, 'glade').find((e) => e.type === 'mapLocked');
  ok(cp > 0 && cp < GATES.lacuna.cp && B.map.id !== 'glade' && evB && evB.lack && evB.lack.cp === GATES.lacuna.cp && !evB.lack.level, 'nor a level 100 hero without the Combat Power (it says how much, and how much they have)', `${cp} of ${GATES.lacuna.cp}`);
  const keep = GATES.lacuna.cp; GATES.lacuna.cp = cp;
  const C = make(100); opened(C); go(C, 'glade');
  GATES.lacuna.cp = keep;
  ok(C.map.id === 'glade', 'a hero with the level and the power goes through', C.map.id);
  ok(C.player.arriveT > 0, 'and arrives safe');
  const D = make(100); const evD = go(D, 'glade').find((e) => e.type === 'mapLocked');
  ok(D.map.id !== 'glade' && evD && evD.quest, 'an account that has not beaten the four Granted is told so, as before');
  const E = make(40); opened(E); const sky = CAELUM.ids[0], evE = go(E, sky).find((e) => e.type === 'mapLocked');
  ok(E.map.id !== sky && evE && evE.lack && evE.lack.level === 100, 'Caelum opened by the account alone asks this hero for level 100');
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
{ // (1.49) a boss's guard
  const w = make(100), p = w.player; w.map.safe = false;
  const e = w.spawnEnemy('boss', { x: p.x + 3, z: p.z, level: 100 }); e.state = 'recover'; e.t = 1e9; const H = e.maxHp;
  w.hitEnemy(e, H * 50, { source: 'q' });
  ok(!e.dead && Math.abs((H - e.hp) / H - CONFIG.BOSS_GUARD.blow) < 0.005, 'no single blow takes more than 12% of a boss', ((H - e.hp) / H).toFixed(3));
  let secs = 0; while (!e.dead && secs < 120) { for (let i = 0; i < 60; i++) { w.hitEnemy(e, H * 50, { source: 'q' }); if (e.dead) break; w.step(CONFIG.TICK); e.state = 'recover'; e.t = 1e9; p.hp = p.stats.maxHp; } secs++; }
  ok(e.dead && secs >= 14 && secs <= 30, 'and a hero of any strength needs about 20 seconds to bring one down', `${secs} s`);
  const d = w.spawnEnemy('grunt', { x: p.x + 3, z: p.z, level: 100 }); w.hitEnemy(d, d.maxHp * 50, { source: 'q' });
  ok(d.dead, 'an ordinary enemy has no guard');
}
console.log(`gates, arrival, music, cursor: ${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
