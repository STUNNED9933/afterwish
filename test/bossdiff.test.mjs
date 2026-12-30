// (2.107.0) The Bosses window's fights (sim/bossdiff.js, ui/bosses.js): the list, the way in, the four difficulties, what opens what, and what each pays and how often.
import fs from 'node:fs';
import { World } from '../src/sim/world.js';
import { CONFIG } from '../src/config.js';
import { MAPS, LAIRS } from '../src/sim/maps.js';
import { ENEMIES } from '../src/sim/defs.js';
import { BOSS_HALL } from '../src/sim/bosshall.js';
import { BOSS_DIFF, BOSS_DIFF_IDS, BOSS_READY, bossBook, diffBeaten, diffLevel, diffPaid, diffRaw, diffShut } from '../src/sim/bossdiff.js';
import { bossesHtml, doorHtml, payOf } from '../src/ui/bosses.js';
import { GOODS } from '../src/ui/goods.js';
let pass = 0, fail = 0; const ok = (c, name, extra = '') => { if (c) pass++; else { fail++; console.log('FAIL ' + name + (extra !== '' ? '  ' + extra : '')); } };
const run = (w, s) => { const evs = []; for (let i = 0; i < Math.round(s * 60); i++) { w.player.hp = w.player.stats.maxHp; w.step(CONFIG.TICK); evs.push(...w.events); w.events.length = 0; } return evs; };
const hero = (o = {}) => { const w = new World({ seed: 5, mode: 'explore', cls: 'warrior', save: Object.assign({ v: 2, level: 60, bossKills: {} }, o) }); run(w, 0.2); w.goMap('town', null); run(w, 0.2); return w; };
const boss = (w) => w.enemies.find((e) => e.def.boss && !e.dead);

const B = bossBook();
{ // the list
  ok(B.length === Object.keys(LAIRS).length + Object.keys(BOSS_HALL).length, 'every lair and every Boss Hall boss is in it', B.length); ok(new Set(B.map((b) => b.key)).size === B.length, 'each once');
  ok(B.every((b, i) => !i || b.level >= B[i - 1].level), 'easiest first'); ok([1, 2, 3, 4, 5, 6].every((t) => B.filter((b) => b.tier === t).length >= 2), 'no shelf stands empty', [1, 2, 3, 4, 5, 6].map((t) => B.filter((b) => b.tier === t).length).join(' '));
  for (const b of B) { ok(fs.existsSync(new URL(`../assets/portraits/boss_${b.type}.webp`, import.meta.url)), `${b.type}: a face`); for (const d of BOSS_DIFF_IDS) for (const [id, words] of payOf(b, d)) ok(GOODS.has(id) && words.length < 48 && !/undefined|NaN/.test(words), `${b.type} ${d}: a picture and words for "${words}"`, id); }
  for (const b of B.filter((x) => !x.hall)) { const w = hero(); w.goMap(b.room, b.map); run(w, 0.2); const e = boss(w); ok(e && e.type === b.type && Math.abs(Math.min(200, e.level) - b.level) <= 1, `${b.room}: the level it says is the level it is`, e && `${e.level} ${b.level}`); }
}
{ // what opens what
  const w = hero(); ok(w.bossWhy('wardengate', 'normal') === 'unfound', 'a door nobody has found: not from the window'); w.command({ type: 'bossEnter', key: 'wardengate', diff: 'normal' }); const ev = run(w, 0.3); ok(ev.some((e) => e.type === 'hallRefused' && e.why === 'unfound') && w.map.id === 'town', '...and it says so');
  w.player.visited.push('keep'); ok(w.bossWhy('wardengate', 'easy') === null && w.bossWhy('wardengate', 'normal') === null, 'found: Easy and Normal are open'); ok(w.bossWhy('wardengate', 'hard') === 'normalFirst' && w.bossWhy('wardengate', 'nightmare') === 'hardFirst', 'Hard asks for Normal, Nightmare for Hard');
  w.player.bossBest = { 'boss:easy': { t: 50, g: 'S', n: 1 } }; w.player.bossKills = { boss: 1 }; ok(!diffBeaten(w.player, 'boss', 'normal') && diffShut(w.player, 'boss', 'hard') === 'normal', 'Easy does not open Hard'); w.player.bossBest = {}; ok(diffBeaten(w.player, 'boss', 'normal'), 'a boss beaten before there were four counts as Normal');
  w.player.bossBest = { 'boss:hard': { t: 90, g: 'A', n: 1 } }; ok(w.bossWhy('wardengate', 'nightmare') === null, 'Hard beaten: Nightmare is open'); const low = hero({ level: 12 }); low.player.visited.push('keep'); ok(low.bossWhy('wardengate', 'easy') === 'level', 'far too low a level: no'); ok(w.bossWhy('nowhere', 'easy') === 'unknown' && w.bossWhy('wardengate', 'brutal') === 'unknown', 'nonsense is refused');
}
const enter = (w, diff) => { w.command({ type: 'bossEnter', key: 'wardengate', diff }); const a = run(w, 1); a.push({ held: boss(w) && boss(w).lairHold && a.some((x) => x.type === 'lairCome') && !a.some((x) => x.type === 'lairReady') }); w.command({ type: 'bossReady' }); a.push(...run(w, 0.5)); const e = boss(w); return { e, a }; };
{ // in by the window: its room, a breath, and it begins as chosen
  const base = (() => { const w = hero(); w.player.visited.push('keep'); const { e } = enter(w, 'normal'); return e.maxHp; })();
  for (const d of BOSS_DIFF_IDS) { const w = hero({ bossKills: { boss: 2 } }); w.player.bossBest = { boss: { t: 90, g: 'A', n: 1 }, 'boss:hard': { t: 90, g: 'A', n: 1 } }; const { e, a } = enter(w, d); ok(w.map.id === 'wardengate' && e && e.lairHold && a.some((x) => x.type === 'lairReady' && x.diff === d && x.secs === BOSS_READY) && !a.some((x) => x.type === 'lairChoice'), `${d}: in its room, and it is not asked twice`); ok(a.some((x) => x.held), `${d}: it waits for the room to be seen`);
    run(w, BOSS_READY); ok(!e.lairHold && e.lairDiff === d && Math.abs(e.maxHp / base - BOSS_DIFF[d].hp) < 0.01, `${d}: begins, with its own health`, e.maxHp / base); }
  ok(BOSS_DIFF_IDS.every((d, i, L) => !i || (BOSS_DIFF[d].hp > BOSS_DIFF[L[i - 1]].hp && BOSS_DIFF[d].dmg > BOSS_DIFF[L[i - 1]].dmg && BOSS_DIFF[d].up > BOSS_DIFF[L[i - 1]].up)), 'each harder than the one before'); ok(diffLevel(200, 'nightmare') === 200 && diffRaw(200, 'nightmare') > 200 && diffLevel(1, 'easy') === 1, 'levels stay in range');
}
{ // the pay: Easy and Normal share a day, Hard has its own, Nightmare its week
  const w = hero({ level: 60, bossKills: { boss: 2 } }), p = w.player; p.bossBest = { boss: { t: 90, g: 'A', n: 1 }, 'boss:hard': { t: 90, g: 'A', n: 1 } }; const prisms = () => Object.values(p.sealed || {}).reduce((a, n) => a + n, 0); const got = {};
  const kill = (d) => { w.goMap('town', null); run(w, 0.3); for (const k in w.campDown || {}) w.campDown[k] = 0; const { e } = enter(w, d); run(w, BOSS_READY + 0.5); const a0 = prisms(); if (!e || e.lairDiff !== d) return ok(false, `${d}: did not start`, e && e.lairDiff); w.hitEnemy(e, e.maxHp * 50, {}); for (let i = 0; i < 40 && !e.dead; i++) { run(w, 0.5); w.hitEnemy(e, e.maxHp * 50, {}); } const ev = run(w, 3); got[d] = prisms() - a0; ok(e.dead, `${d}: it falls`, `${e.hp}/${e.maxHp}`); return ev; };
  ok(!BOSS_DIFF_IDS.some((d) => diffPaid(p, 'boss', d)), 'nothing had yet'); kill('normal'); ok(diffPaid(p, 'boss', 'normal') && diffPaid(p, 'boss', 'easy') && !diffPaid(p, 'boss', 'hard'), 'Normal takes the day\'s one, Easy with it'); kill('hard'); ok(diffPaid(p, 'boss', 'hard') && !diffPaid(p, 'boss', 'nightmare'), 'Hard has its own'); kill('nightmare'); ok(diffPaid(p, 'boss', 'nightmare') && p.bossBest['boss:nightmare'], 'Nightmare its week, and it is written down'); ok(got.nightmare > got.hard && got.hard > got.normal, 'the harder, the more Sealed Prisms', JSON.stringify(got));
  const n = kill('nightmare'); ok(got.nightmare === 0 && n, 'a second Nightmare in the week pays nothing more', got.nightmare); p.bossDay.day -= 1; ok(!diffPaid(p, 'boss', 'normal') && !diffPaid(p, 'boss', 'hard'), 'the next day pays again'); const old = JSON.parse(JSON.stringify(w.toSave())); const w2 = new World({ seed: 3, mode: 'explore', cls: 'warrior', save: old }); ok(w2.player.bossBest['boss:nightmare'], 'and it is kept');
}
{ // the window and the door stone, as words
  const w = hero({ level: 100, bossKills: { boss: 1 } }), img = () => '<img>'; for (const b of B) for (const d of BOSS_DIFF_IDS) for (const all of [true, false]) { const h = bossesHtml({ key: b.key, diff: d }, { world: w, all, week: 1, bounty: 'boss', img }); if (/undefined|NaN|null/.test(h.replace(/data-[a-z]+="[^"]*"/g, ''))) ok(false, `${b.key} ${d}: words missing`, (h.match(/.{40}(undefined|NaN|null).{20}/) || [])[0]); if (!all && b.type !== 'boss' && !w.player.visited.includes(b.map) && !b.hall && h.includes(ENEMIES[b.type].name)) ok(false, `${b.key}: named before it is found`); }
  const h = bossesHtml({ key: 'cradle', diff: 'normal' }, { world: w, all: false, week: 1, bounty: null, img }); ok(h.includes('data-walk="cradle"') && !h.includes('data-go='), 'a door not found: the button walks there'); ok((h.match(/data-boss=/g) || []).length === B.length && (h.match(/data-diff=/g) || []).length === 4, 'every boss, four difficulties');
  const s = doorHtml(w.player, 'boss', 40, (d) => diffShut(w.player, 'boss', d)); ok((s.match(/<button/g) || []).length === 4 && (s.match(/disabled/g) || []).length === 1, 'the door stone: four, and Nightmare shut until Hard falls');
  const { S = {} } = { S: { key: '', diff: 'odd' } }; bossesHtml(S, { world: w, all: false, week: 1, img }); ok(S.key && S.diff === 'normal', 'opened with nothing chosen, it chooses');
}
console.log(`bossdiff: ${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
