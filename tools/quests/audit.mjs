// (2.77.2) Every quest looked at the way a player meets it: can it be done at the level it is offered, and is it worth doing then?
// Ko Ko, 28 December 2026: "please make sure all quests' rewards are worthy and doable at their assigned level."  node tools/quests/audit.mjs [--all]
import { World } from '../../src/sim/world.js';
import { QUESTS, questOpensAt, SIGNS, NPCS } from '../../src/sim/story.js';
import { MAPS } from '../../src/sim/maps.js';
import { ENEMIES, expToNext } from '../../src/sim/defs.js';
import { geared } from '../../test/balance.mjs';
const all = process.argv.includes('--all');
const chain = (id) => { const out = []; for (let q = QUESTS[id] && QUESTS[id].after; q && QUESTS[q] && !out.includes(q); q = QUESTS[q].after) out.push(q); return out; };
const lvOf = (m) => (MAPS[m] && MAPS[m].theme !== 'town' && MAPS[m].level) || 0;
const topOf = (m) => { const s = (MAPS[m].spawns || []).map((x) => x.level || 0); return Math.max(lvOf(m), ...s, 0); };
const spawnMaps = {}; const w0 = new World({ seed: 1, mode: 'explore', cls: 'warrior', save: geared('warrior', 200, 5) });
for (const m in MAPS) { try { w0.loadMap(m, null); for (const s of [...(w0.map.spawns || []), ...w0.enemies]) (spawnMaps[s.type] = spawnMaps[s.type] || new Map()).set(m, Math.min(spawnMaps[s.type]?.get(m) ?? 1e9, s.level || lvOf(m) || 1e9)); } catch { /* a map with needs of its own */ } }
const rows = [], bad = [];
for (const [id, q] of Object.entries(QUESTS)) {
  if (q.retired) continue;
  const G = q.goal || {}, at = questOpensAt(q), w = new World({ seed: 1, mode: 'explore', cls: q.cls || 'warrior', save: { v: 2, cls: q.cls || 'warrior', level: Math.max(1, Math.min(200, q.level)) } });
  const r = w.questReward(id), bar = expToNext(Math.max(1, Math.min(199, q.level))), n = w.questNeed(q);
  const say = (why) => bad.push(`${id} (L${q.level}, ${q.name}): ${why}`);
  // what it waits for
  const late = chain(id).filter((x) => QUESTS[x].level > q.level + 1); if (late.length) say(`waits for ${late.map((x) => `${x} L${QUESTS[x].level}`).join(', ')}`);
  if (G.story && QUESTS[G.story].level > q.level + 1) say(`its goal is a quest of level ${QUESTS[G.story].level}`);
  // where it is done
  let maps = []; if (G.map) maps = [G.map]; else if (G.reach) maps = [G.reach]; else if (G.sign && SIGNS[G.sign]) maps = [SIGNS[G.sign].map]; else if (G.signs) maps = G.signs.map((s) => SIGNS[s] && SIGNS[s].map).filter(Boolean);
  else if (G.enemy && spawnMaps[G.enemy]) maps = [[...spawnMaps[G.enemy]].sort((a, b) => a[1] - b[1])[0][0]]; else if (G.boss) maps = Object.keys(MAPS).filter((m) => MAPS[m].boss === G.boss).slice(0, 1);
  maps = [...new Set(maps)];
  for (const m of maps) { const lv = lvOf(m); if (lv > q.level + 3) say(`sends to ${m}, level ${lv}`); if (lv && q.level < 100 && lv < q.level - 12 && G.kill && G.enemy !== 'edric') say(`${m} is level ${lv}, far below it`); if (MAPS[m] && MAPS[m].unlock && QUESTS[MAPS[m].unlock] && !chain(id).includes(MAPS[m].unlock) && QUESTS[MAPS[m].unlock].level > q.level) say(`${m} is locked behind ${MAPS[m].unlock}`); }
  if (G.enemy && !G.boss && G.enemy !== 'edric' && !spawnMaps[G.enemy]) say(`nothing called ${G.enemy} stands anywhere`);
  if (G.enemy && G.map && spawnMaps[G.enemy] && !spawnMaps[G.enemy].has(G.map)) say(`no ${G.enemy} on ${G.map}`);
  // what it pays: experience as a share of a level, and what else
  const share = r.exp / bar, other = [r.gold && `${r.gold} gold`, r.scrap && `${r.scrap} scrap`, r.keys && `${r.keys} keys`, r.tickets && `${r.tickets} tickets`, r.skill && `${r.skill} skill`, r.dust && `${r.dust} dust`, r.fragments && `${r.fragments} fragments`, r.item != null && `gear ${r.item}`, q.reward && q.reward.glow && 'glow', q.reward && q.reward.unique && 'unique', q.reward && q.reward.keepsake && 'keepsake'].filter(Boolean);
  let pay = '';
  const kills = (G.kill && !G.boss ? n : G.gather ? n / (G.chance || 1) : 0);
  if (kills && maps[0]) {
    try {
      const h = new World({ seed: 3, mode: 'explore', cls: 'warrior', save: geared('warrior', Math.min(200, Math.max(1, q.level)), 3) }); h.loadMap(maps[0], null);
      let es = h.enemies.filter((e) => !e.def.boss && (!G.enemy || e.type === G.enemy)); if (!es.length) es = h.enemies.filter((e) => !e.def.boss);
      const ex = es.reduce((s, e) => s + e.expValue, 0) / es.length, go = es.reduce((s, e) => s + e.goldValue, 0) / es.length;
      pay = `x${(r.exp / (ex * kills)).toFixed(1)} exp x${(r.gold / (go * kills)).toFixed(1)} gold of its kills`;
      if (r.exp < ex * kills * 0.9) say(`its ${Math.round(kills)} kills pay more EXP than it does (${pay})`);
      if (r.gold < go * kills * 1.2) say(`little gold for its kills (${pay})`);
    } catch (e) { say('could not stand on ' + maps[0] + ': ' + e.message); }
  }
  if (r.exp <= 0 && !q.repeat) say('pays no EXP');
  rows.push({ id, pay, level: q.level, at, cat: q.cat || '', goal: Object.keys(G).filter((k) => k !== 'what').map((k) => `${k}:${Array.isArray(G[k]) ? G[k].length : G[k]}`).join(' '), maps: maps.map((m) => `${m}(${lvOf(m)})`).join(','), n, share, gold: r.gold, repeat: !!q.repeat, other: other.join(', ') });
}
rows.sort((a, b) => a.level - b.level);
const pc = (x) => (x * 100).toFixed(x < 0.1 ? 1 : 0) + '%';
if (all) for (const r of rows) console.log(`L${String(r.level).padStart(3)} ${r.id.padEnd(22)} ${r.cat.padEnd(8)} exp ${pc(r.share).padStart(6)}  ${r.goal.padEnd(38)} ${r.maps.padEnd(24)} ${r.other}  ${r.pay}`);
for (const b of bad) console.log('LOOK', b);
console.log(`${rows.length} quests, ${bad.length} to look at`);
