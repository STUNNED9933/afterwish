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
const boss = (level = 100) => ({ level });
const fight = (o = {}) => Object.assign({ hits: 20, downs: 0, heavy: 0 }, o);
{
  const w = mk('light'), p = w.player;
  ok(w.featBoss(boss(), fight({ hits: 20 }), 'S', true).rank === 0 && p.feat.score === 20, 'a score under Bronze is kept all the same');
  const r = w.featBoss(boss(), fight({ hits: 7 }), 'S', true);
  ok(r.rank === 2 && p.feat.won.light === 2 && p.glows.includes('month' + ((w.featMonthNow % 12) + 1)) && w.events.filter((e) => e.type === 'featRank').length === 1, 'Silver: its rank, and the month\'s glow', JSON.stringify(r));
  ok(w.featBoss(boss(), fight({ hits: 9 }), 'S', true).best === 7 && w.events.filter((e) => e.type === 'featRank').length === 1, 'a worse fight takes nothing away and gives nothing twice');
  ok(w.featBoss(boss(80), fight({ hits: 0 }), 'S', true) === null && w.featBoss(boss(), fight({ hits: 0 }), 'S', false) === null, 'a boss far below, or out in the open, does not count');
  const q = new World({ seed: 3, mode: 'explore', cls: 'warrior', save: JSON.parse(JSON.stringify(w.toSave())) }).player;
  ok(q.feat.score === 7 && q.feat.won.light === 2 && q.glows.some((g) => g.startsWith('month')), 'saved and loaded');
  w.featMonthNow++;
  ok(w.featNow().score === null && w.player.feat.won.light === 2, 'a new month: a new score, and what was won stays');
  const T = (id) => TITLES.find((t) => t.id === id);
  ok(T('feat_light').ok(p) && !T('feat_light_gold').ok(p), 'the title at Bronze, the starred one only at Gold');
}
{
  const w = mk('streak'), go = (downs) => w.featBoss(boss(), fight({ downs }), 'A', true);
  go(0); go(0); w.featDown(); go(1); ok(w.player.feat.score === 2 && w.player.feat.run === 1, 'Still Standing: a knock-out ends the row, and the best row is kept', JSON.stringify(w.player.feat));
  const d = mk('dry'); d.featBoss(boss(), fight(), 'A', true); ok(d.featBoss(boss(), fight({ pots: 1 }), 'A', true) === null && d.player.feat.score === 1, 'Dry Throat: a fight with a potion in it does not count');
  const c = mk('clean'); c.featBoss(boss(), fight(), 'A', true); c.featBoss(boss(), fight(), 'S', true); ok(c.player.feat.score === 1, 'Clean Hands: grade S only');
  const s = mk('steel'); ok(s.featBoss(boss(), fight({ early: 10, parries: 40 }), 'A', true).rank === 2, 'Steel Answer: the first two minutes, not the whole fight');
  const e = mk('echo'); e.featGauntlet(3, 6); ok(e.player.feat.score === 18 && featRank('echo', 18) === 2, 'Down and Down: all of depth 3');
  const y = mk('light', FEAT.from - 1); ok(y.featBoss(boss(FEAT.from), fight({ hits: 0 }), 'S', true) === null, `not before level ${FEAT.from}`);
}
// ---- looks only
ok(MONTH_GLOWS.length === 12 && Array.from({ length: 12 }, (_, i) => 'month' + (i + 1)).every((id) => GLOWS[id] && !Object.keys(lookStat('glow', id)).length && !Object.keys(ownStat('glow', id)).length), 'twelve glows, and not one gives any strength');
ok(FEAT_IDS.every((id) => !Object.keys(lookStat('title', 'feat_' + id)).length && !Object.keys(ownStat('title', 'feat_' + id + '_gold')).length), 'nor do the titles');
// ---- a spoiled save
ok(JSON.stringify(cleanFeat(null).won) === '{}' && cleanFeat({ month: 'x', score: 'NaN', won: { light: 99, nope: 3 } }).won.light === 3 && !cleanFeat({ won: { nope: 3 } }).won.nope, 'a spoiled record loads');
// ---- the card
for (let i = 0; i < 12; i++) { const h = featCard({ level: 100, feat: { month: M0 + i, score: 5 } }, Date.UTC(2026, 11 + i, 9), [{ name: 'Kestrel', spec: 'samurai', score: 4 }], 'Kestrel'); ok(!/undefined|NaN|null/.test(h) && h.includes('Kestrel') && (h.match(/class="r\d/g) || []).length === 3, 'the card, month ' + i, h.slice(0, 200)); }
ok(/Opens at level/.test(featCard({ level: 20 }, Date.UTC(2026, 11, 9))) && featLine(null) === '', 'below its level it says when it opens');
ok(/Bronze: 15 blows/.test(featRow({ level: 100 }, Date.UTC(2026, 11, 9))) && /Silver: 8/.test(featRow({ level: 100, feat: { month: M0, score: 9 } }, Date.UTC(2026, 11, 9))) && featRow({ level: 20 }) === '', 'one line for the Boss Hall: the next rank');
// ---- the board
{
  const dir = fs.mkdtempSync(os.tmpdir() + '/aw-feat-'), A = new Accounts(dir), m = month('light');
  const add = (id, score, name) => { A.accounts[id] = A.accounts[id] || { id, name }; A.putChar(id, 'samurai', { v: 2, level: 100, cls: 'warrior', path: 'samurai', name, feat: { month: m, score, won: {} } }); };
  add('a', 9, 'Ash'); add('b', 3, 'Birch'); add('a', 5, 'Ash'); add('b', 8, 'Birch');
  ok(A.featTop(m).map((r) => r.name + r.score).join() === 'Birch3,Ash5', 'the board: each account\'s best, fewest blows first', JSON.stringify(A.featTop(m)));
  A.accounts.b.mod = { ban: Date.now() + 1e9 };
  ok(A.featTop(m).length === 1 && A.featTop(m + 1).length === 0, 'not a banned account, nor another month');
  clearTimeout(A.timer); fs.rmSync(dir, { recursive: true, force: true });
}
console.log(`feats: ${n - bad} passed, ${bad} failed`);
process.exit(bad ? 1 : 0);
