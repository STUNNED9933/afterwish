// A boss fight on its own: a hero of a level and gear, played as the journey bot plays (attacks, skills as they come
// back, parries some of what can be parried, walks out of some of what cannot), against one map's boss.
//   node test/contract/duel.mjs <map> <level> <rarity> [parry 0..1] [seeds]
import { World, CONFIG, MAPS, TICK } from './harness.mjs';
import { SPECS } from '../../src/sim/talents.js';
import { geared } from '../balance.mjs';

export function duel({ cls, spec, map, level, rarity = 2, parry = 0.5, seed = 1, maxSeconds = 240 }) {
  const w = new World({ seed, mode: 'explore', cls, save: geared(cls, level, rarity, seed) });
  const p = w.player;
  let r = (seed * 2654435761) >>> 0;
  const rnd = () => ((r = (Math.imul(r, 1664525) + 1013904223) >>> 0) / 4294967296);
  for (let i = 0; i < 60; i++) for (const k of ['q', 'w', 'e', 'r']) if (p.skillPoints > 0 && w.kit[k] && w.abilityUnlocked(k)) w.command({ type: 'rankUp', slot: k });
  w.step(TICK);
  if (spec && level >= CONFIG.SPEC_LEVEL) { w.command({ type: 'chooseSpec', id: spec }); w.step(TICK); w.command({ type: 'autoTalents' }); w.step(TICK); }
  const room = MAPS[map].lair || map; // (1.38) the boss is in its own room
  w.loadMap(room, room === map ? MAPS[map].portals[0].to : map);
  const sp = w.map.spawns.find((s) => s.type === MAPS[room].boss);
  const boss = w.enemies.find((e) => e.type === MAPS[room].boss);
  for (const o of w.enemies) if (o !== boss) o.dead = true;
  p.x = p.px = sp.x + 8; p.z = p.pz = sp.z; p.hp = p.stats.maxHp;
  const hp0 = boss.maxHp, out = { win: false, t: 0, hpLeft: 1, parried: 0, taken: {}, potions: 0, heroHp: p.stats.maxHp, bossHp: hp0, bossLevel: boss.level };
  let evadeUntil = 0; const judged = new Map();
  for (let i = 0; i < maxSeconds * 60; i++) {
    for (const o of w.enemies) if (o !== boss && !o.dead && !o.def.summon && o.summoner == null) o.dead = true;
    if (i % 6 === 0 && !p.dead) {
      let evading = w.ticks < evadeUntil;
      if (!evading && boss.state === 'windup' && boss.atk) {
        const key = w.ticks - Math.round(boss.t * 60);
        if (!judged.has(key)) judged.set(key, rnd());
        const a = boss.atk;
        if (!a.parryable && a.shape === 'circle') {
          const f = boss.facing || 0, cx = boss.x + Math.cos(f) * (a.offset || 0), cz = boss.z + Math.sin(f) * (a.offset || 0), rr = (a.radius || 3) + 0.6, d = Math.hypot(p.x - cx, p.z - cz);
          if (d <= rr && judged.get(key) < 0.5 + 0.45 * parry) { const ux = d > 0.01 ? (p.x - cx) / d : 1, uz = d > 0.01 ? (p.z - cz) / d : 0; w.command({ type: 'move', x: cx + ux * (rr + 1.5), z: cz + uz * (rr + 1.5) }); evadeUntil = w.ticks + Math.round((boss.dur - boss.t) * 60) + 6; evading = true; }
        } else if (a.parryable && boss.cue && p.parryT <= 0 && boss.dur - boss.t < 0.22 && judged.get(key) < parry) w.command({ type: 'parry' });
      }
      if (!evading) {
        if (p.targetId !== boss.id) w.command({ type: 'attack', id: boss.id });
        for (const k of ['r', 'b3', 'b2', 'b1', 'q', 'w', 'e', 'c', 'x', 'z']) if (p.cd[k] <= 0 && w.kit[k] && !w.kit[k].passive && w.abilityUnlocked(k) && rnd() < 0.5) { w.command({ type: 'cast', sure: true, slot: k, x: boss.x, z: boss.z }); break; }
      }
      if (p.hp < p.stats.maxHp * 0.4 && p.potions > 0 && !(p.potionCd > 0)) { w.command({ type: 'potion' }); out.potions++; }
    }
    w.step(TICK);
    for (const ev of w.events) {
      if (ev.type === 'damage' && ev.who === 'player') { const k = (boss.atk && boss.atk.name) || 'other'; out.taken[k] = (out.taken[k] || 0) + ev.amount; }
      if (ev.type === 'parry' || ev.type === 'perfectParry' || ev.type === 'parried') out.parried++;
    }
    w.events.length = 0;
    if (boss.dead) { out.win = true; break; }
    if (p.dead) break;
    out.t = i / 60;
  }
  out.hpLeft = boss.dead ? 0 : boss.hp / hp0;
  return out;
}

if (process.argv[1] && process.argv[1].endsWith('duel.mjs')) {
  const [map = 'keep', level = '38', rarity = '2', parry = '0.5', seeds = '8'] = process.argv.slice(2);
  for (const [spec, S] of Object.entries(SPECS)) {
    const rs = [];
    for (let s = 1; s <= Number(seeds); s++) rs.push(duel({ cls: S.cls, spec, map, level: Number(level), rarity: Number(rarity), parry: Number(parry), seed: s }));
    const wins = rs.filter((x) => x.win), avg = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0);
    const taken = {}; for (const x of rs) for (const k in x.taken) taken[k] = (taken[k] || 0) + x.taken[k];
    const tot = Object.values(taken).reduce((a, b) => a + b, 0) || 1;
    console.log(`${spec.padEnd(13)} wins ${wins.length}/${rs.length}  fight ${avg(rs.map((x) => x.t)).toFixed(0)} s  boss hp left when lost ${Math.round(avg(rs.filter((x) => !x.win).map((x) => x.hpLeft)) * 100)}%  hero hp ${rs[0].heroHp} boss hp ${Math.round(rs[0].bossHp)} (L${rs[0].bossLevel})  hurt by ${Object.entries(taken).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([k, v]) => `${k} ${Math.round(v / tot * 100)}%`).join(', ')}`);
  }
}
