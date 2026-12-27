// (2.64.0) The Feat of the Month: src/sim/feats.js, its card, its board. node test/feats.test.mjs
import fs from 'node:fs'; import os from 'node:os';
import { World } from '../src/sim/world.js';
import { FEATS, FEAT_IDS, FEAT, featOf, featRank, featBetter, cleanFeat, monthOf, monthEnds, MONTH_GLOWS } from '../src/sim/feats.js';
import { GLOWS } from '../src/sim/cosmetics.js';
import { TITLES } from '../src/sim/titles.js';
import { lookStat, ownStat } from '../src/sim/shop.js';
import { featCard, featLine, featRow } from '../src/ui/featcard.js';
import { AccountStore as Accounts } from '../game-server/accounts.mjs';
let bad = 0, n = 0;
const ok = (c, name, x = '') => { n++; if (!c) { bad++; console.log('FAIL ' + name, x); } };
const M0 = monthOf(Date.parse('2026-12-26T00:00:00Z'));
// ---- the calendar
const run = Array.from({ length: 240 }, (_, i) => featOf(M0 + i).id);
ok(run.every((id, i) => i === 0 || id !== run[i - 1]), 'never the same feat two months running, for twenty years');
ok(FEAT_IDS.every((id) => run.filter((x) => x === id).length >= 30), 'and each comes about as often as the others');
ok(monthEnds(M0) === Date.UTC(2027, 0, 1) && monthOf(Date.UTC(2027, 0, 1)) === M0 + 1 && monthOf(Date.UTC(2027, 0, 1) - 1) === M0, 'December ends as January begins');
ok(!FEAT_IDS.some((id) => /class|subclass|main/i.test(FEATS[id].says)), 'none asks for a class');
// ---- ranks
for (const id of FEAT_IDS) { const r = FEATS[id].ranks; ok(r.length === 3 && featBetter(id, r[1], r[0]) && featBetter(id, r[2], r[1]) && r.every((v, i) => featRank(id, v) === i + 1), `${id}: three ranks, each harder than the last`); }
ok(featRank('light', null) === 0 && featRank('light', 0) === 3 && featRank('light', 99) === 0 && featRank('dry', 0) === 0, 'no score, no rank');
// ---- a hero
const month = (id) => { let m = M0; while (featOf(m).id !== id) m++; return m; };
const mk = (id, level = 100) => { const w = new World({ seed: 3, mode: 'explore', cls: 'warrior', save: { v: 2, level } }); w.featMonthNow = month(id); return w; };
const boss = (gauntlet = true) => ({ level: 100, gauntlet });
const enter = (w) => { w.player.gEnter = { week: 1, depth: 1 }; w.player.gFeat = null; return w; }; // (2.77.4) it is done in the Gauntlet: a run begins
const fight = (o = {}) => Object.assign({ hits: 20, downs: 0, heavy: 0 }, o);
{
  const w = mk('light'), p = w.player, go = (hits) => { enter(w); let r; for (let i = 0; i < 6; i++) r = w.featBoss(boss(), fight({ hits }), 'S', true); return r; };
  const r0 = go(12); ok(r0.score === 72 && r0.sofar === 6 && p.feat.score === null, 'the blows of a run add up, and count once all six are down', JSON.stringify(r0));
  w.featGauntlet(1, 6); ok(p.feat.score === 72 && !p.feat.won.light, 'a score under Bronze is kept all the same');
  go(4); w.featGauntlet(1, 6); ok(p.feat.score === 24 && p.feat.won.light === 2 && p.glows.includes('month' + ((w.featMonthNow % 12) + 1)) && w.events.filter((e) => e.type === 'featRank').length === 1, 'Silver: its rank, and the month\'s glow', JSON.stringify(p.feat));
  go(5); w.featGauntlet(1, 6); ok(p.feat.score === 24 && w.events.filter((e) => e.type === 'featRank').length === 1, 'a worse run takes nothing away and gives nothing twice');
  enter(w); w.featBoss(boss(), fight({ hits: 0 }), 'S', true); w.featGauntlet(1, 1); ok(p.feat.score === 24, 'a run that stops half way does not count');
  ok(w.featBoss(boss(false), fight({ hits: 0 }), 'S', true) === null && w.featBoss(boss(), fight({ hits: 0 }), 'S', false) === null, 'a boss anywhere else does not count: there is no easy one to go to');
  const q = new World({ seed: 3, mode: 'explore', cls: 'warrior', save: JSON.parse(JSON.stringify(w.toSave())) }).player;
  ok(q.feat.score === 24 && q.feat.won.light === 2 && q.glows.some((g) => g.startsWith('month')), 'saved and loaded');
  w.featMonthNow++;
  ok(w.featNow().score === null && w.player.feat.won.light === 2, 'a new month: a new score, and what was won stays');
  const T = (id) => TITLES.find((t) => t.id === id);
  ok(T('feat_light').ok(p) && !T('feat_light_gold').ok(p), 'the title at Bronze, the starred one only at Gold');
}
{
  const w = enter(mk('streak')), go = (downs) => w.featBoss(boss(), fight({ downs }), 'A', true);
  go(0); go(0); w.featDown(); go(1); ok(w.player.feat.score === 2 && w.player.feat.run === 1, 'Still Standing: a knock-out ends the row, and the best row is kept', JSON.stringify(w.player.feat));
  const d = enter(mk('dry')); d.featBoss(boss(), fight(), 'A', true); d.featBoss(boss(), fight({ pots: 1 }), 'A', true); d.featBoss(boss(), fight(), 'A', true); ok(d.player.feat.score === 1, 'Dry Throat: the first potion of a run ends the count');
  const c = enter(mk('clean')); c.featBoss(boss(), fight(), 'A', true); c.featBoss(boss(), fight(), 'S', true); ok(c.player.feat.score === 1, 'Clean Hands: grade S only');
  const s = enter(mk('steel')); for (let i = 0; i < 5; i++) s.featBoss(boss(), fight({ early: 10, parries: 40 }), 'A', true); ok(s.player.feat.score === 50 && s.player.feat.won.steel === 2, 'Steel Answer: the first two minutes of each, not the whole fight');
  const old = new World({ seed: 3, mode: 'explore', cls: 'warrior', save: { v: 2, level: 100, feat: { month: month('light'), score: 2, won: { light: 3 } } } }); old.featMonthNow = month('light'); ok(old.featNow().score === null && old.player.feat.won.light === 3, 'a score from before is put away, and what it won is kept');
  const e = mk('echo'); e.featGauntlet(3, 6); ok(e.player.feat.score === 18 && featRank('echo', 18) === 2, 'Down and Down: all of depth 3');
  const y = enter(mk('light', FEAT.from - 1)); ok(y.featBoss(boss(), fight({ hits: 0 }), 'S', true) === null, `not before level ${FEAT.from}`);
}
// ---- looks only
ok(MONTH_GLOWS.length === 12 && Array.from({ length: 12 }, (_, i) => 'month' + (i + 1)).every((id) => GLOWS[id] && !Object.keys(lookStat('glow', id)).length && !Object.keys(ownStat('glow', id)).length), 'twelve glows, and not one gives any strength');
ok(FEAT_IDS.every((id) => !Object.keys(lookStat('title', 'feat_' + id)).length && !Object.keys(ownStat('title', 'feat_' + id + '_gold')).length), 'nor do the titles');
// ---- a spoiled save
ok(JSON.stringify(cleanFeat(null).won) === '{}' && cleanFeat({ month: 'x', score: 'NaN', won: { light: 99, nope: 3 } }).won.light === 3 && !cleanFeat({ won: { nope: 3 } }).won.nope, 'a spoiled record loads');
// ---- the card
for (let i = 0; i < 12; i++) { const h = featCard({ level: 100, feat: { v: FEAT.v, month: M0 + i, score: 5 } }, Date.UTC(2026, 11 + i, 9), [{ name: 'Kestrel', spec: 'samurai', score: 4 }], 'Kestrel'); ok(!/undefined|NaN|null/.test(h) && h.includes('Kestrel') && (h.match(/class="r\d/g) || []).length === 3, 'the card, month ' + i, h.slice(0, 200)); }
ok(/Opens at level/.test(featCard({ level: 20 }, Date.UTC(2026, 11, 9))) && featLine(null) === '', 'below its level it says when it opens');
ok(/Bronze: 60 blows/.test(featRow({ level: 100 }, Date.UTC(2026, 11, 9))) && /Silver: 30/.test(featRow({ level: 100, feat: { v: FEAT.v, month: M0, score: 50 } }, Date.UTC(2026, 11, 9))) && featRow({ level: 20 }) === '', 'one line for the Boss Hall: the next rank');
// ---- the board
{
  const dir = fs.mkdtempSync(os.tmpdir() + '/aw-feat-'), A = new Accounts(dir), m = month('light');
  const add = (id, score, name) => { A.accounts[id] = A.accounts[id] || { id, name }; A.putChar(id, 'samurai', { v: 2, level: 100, cls: 'warrior', path: 'samurai', name, feat: { v: FEAT.v, month: m, score, won: {} } }); };
  add('a', 9, 'Ash'); add('b', 3, 'Birch'); add('a', 5, 'Ash'); add('b', 8, 'Birch');
  ok(A.featTop(m).map((r) => r.name + r.score).join() === 'Birch3,Ash5', 'the board: each account\'s best, fewest blows first', JSON.stringify(A.featTop(m)));
  A.accounts.b.mod = { ban: Date.now() + 1e9 };
  ok(A.featTop(m).length === 1 && A.featTop(m + 1).length === 0, 'not a banned account, nor another month');
  clearTimeout(A.timer); fs.rmSync(dir, { recursive: true, force: true });
}
console.log(`feats: ${n - bad} passed, ${bad} failed`);
process.exit(bad ? 1 : 0);
