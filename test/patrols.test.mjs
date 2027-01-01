// (2.115.0) The watch at work on the roads (sim/patrols.js): always fighting, always slower than you, never in your way.  node test/patrols.test.mjs
import { World } from '../src/sim/world.js';
import { CONFIG } from '../src/config.js';
import { MAPS } from '../src/sim/maps.js';
import { PATROL, PATROLS, patrolRow, patrolFrom } from '../src/sim/patrols.js';
import { bandOf } from '../src/sim/battles.js';
import { realmHero } from '../src/sim/realmhero.js';
import { avgBot } from './helpers/avgbot.mjs';
import { existsSync } from 'node:fs';
let bad = 0, n = 0; const ok = (c, what, got = '') => { n++; if (!c) { bad++; console.log('FAIL', what, got); } }; const T = CONFIG.TICK;
const at = (m, level, cls = 'warrior', seed = 3) => { const w = new World({ seed, mode: 'explore', cls, save: realmHero({ cls, level, seed }) }); w.goMap(m, 'town'); w._hands = 0.5; return w; };
for (const [m, P] of Object.entries(PATROLS)) {
  ok(MAPS[m] && !MAPS[m].safe, `${m}: a road`); const lv = (MAPS[m].level || 1) + 2;
  for (const kind of ['idle', 'saw', 'many', 'after', 'later']) for (const [who, text] of P[kind] || []) ok(P.band.some((b) => b.id === who) && text.length <= 100 && !/[—–]/.test(text), `${m}: a remark by somebody there, short enough for a bubble`, text);
  if (P.cloth === undefined) /* ((2.122.0) the other lands' people only ever speak in a bubble) */ for (const b of P.band) ok(existsSync(new URL(`../assets/portraits/bt_${b.id}.webp`, import.meta.url)), `${m}: ${b.name} is one we know`);
  // left to themselves for two minutes, with you looking on from the brush
  { const w = at(m, lv), D = w.patrol, p = w.player; ok(D && bandOf(w).length === P.band.length, `${m}: they are there`); let felled = 0, dmg = 0, low = 1; const g0 = p.gold, e0 = p.exp, lv0 = p.level, hp0 = p.stats.maxHp;
    for (let i = 0; i < 7200; i++) { const f = D.band[0]; p.x = p.px = f.x + 20; p.z = p.pz = f.z; p.hp = p.stats.maxHp; p.hidden = true; p.autoAcquire = false; p.targetId = null; /* (his own hands still) */ const was = D.felled.length; w.step(T); felled += Math.max(0, D.felled.length - was); for (const ev of w.events) if (ev.type === 'damage' && ev.troop) dmg += ev.amount; w.events.length = 0; for (const q of D.band) low = Math.min(low, q.hp / q.maxHp); }
    ok(dmg > 0 && felled >= 4 && felled <= 24, `${m}: they fell some, and take their time over it`, `${felled} in two minutes`); ok(low >= 0.25, `${m}: nobody is beaten`, low); ok(p.gold === g0 && p.exp === e0 && p.level === lv0 && hp0 > 0, `${m}: and what they fell pays you nothing`, `${p.gold - g0} gold, ${p.exp - e0} exp, level ${lv0} ${p.level}`); }
  // beside you: an average player's hands
  for (const cls of ['warrior', 'mage']) { const w = at(m, lv, cls), D = w.patrol, p = w.player; let mine = 0, theirs = 0; const said = [];
    for (let i = 0; i < 5400; i++) { if (i % 10 === 0) { let b = null, bd = 1e9; for (const e of w.enemies) if (!e.dead && e.state !== 'spawn') { const d = Math.hypot(e.x - p.x, e.z - p.z) + Math.hypot(e.x - D.band[0].x, e.z - D.band[0].z) * 0.5; if (d < bd) { bd = d; b = e; } } if (b) { const d = Math.hypot(b.x - p.x, b.z - p.z) - b.radius; if (d > 14) w.command({ type: 'move', x: b.x, z: b.z }); else avgBot(w, b, d, w.basic.range > 5); } if (p.hp < p.stats.maxHp * 0.4) p.hp = p.stats.maxHp; } const was = D.felled.length; w.step(T); theirs += Math.max(0, D.felled.length - was); for (const ev of w.events) { if (ev.type === 'death') mine++; if (ev.type === 'bandBark') said.push([w.time, ev.text]); } w.events.length = 0; }
    mine -= theirs; ok(mine >= 15 && mine >= theirs * 4, `${m}, ${cls}: you do many times what they do`, `${mine} ${theirs}`); ok(said.length >= 2, `${m}, ${cls}: and they say so`, said.length); ok(said.every((s, i) => !i || s[0] - said[i - 1][0] >= PATROL.bark - 0.1), `${m}, ${cls}: but not all the time`); }
  { const w = at(m, lv), D = w.patrol, p = w.player, [cx, cz] = D.round[0]; for (const e of w.enemies) if (Math.hypot(e.x - cx, e.z - cz) < 9) e.aggro = true; let on = 0; for (let i = 0; i < 240; i++) { p.x = p.px = cx; p.z = p.pz = cz - 12; p.hp = p.stats.maxHp; p.autoAcquire = false; p.targetId = null; w.step(T); w.events.length = 0; on = Math.max(on, w.enemies.filter((e) => e.war && !e.dead).length); } ok(on >= 1, `${m}: a camp that has noticed you from afar: they step in`, on); }
  { const w = at(m, lv), D = w.patrol; for (let i = 0; i < 300; i++) w.step(T); const e = w.enemies.find((x) => x.war && !x.dead); if (e) { const p = w.player; p.x = p.px = e.x + 1.5; p.z = p.pz = e.z; w.hitEnemy(e, 1, {}); w.step(T); w.step(T); ok(!e.warVs && e.aggro, `${m}: one you strike is yours from then on`, `${e.warVs} ${e.aggro}`); } else ok(false, `${m}: they are on somebody within five seconds`); { const row = patrolRow(D), back = patrolFrom(m, JSON.parse(JSON.stringify(row))); ok(JSON.stringify(row).length < 90 && back.band.every((f, i) => f.name === D.band[i].name && Math.abs(f.x - D.band[i].x) < 0.02 && Math.abs(f.hp / f.maxHp - D.band[i].hp / D.band[i].maxHp) < 0.01), `${m}: another screen can show them, for a few bytes`, JSON.stringify(row)); } w.goMap('town', m); ok(!w.patrol, `${m}: and they stay on their road`); }
}
console.log(`${n - bad} passed, ${bad} failed`); process.exit(bad ? 1 : 0);
