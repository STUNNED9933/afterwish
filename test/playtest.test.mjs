// (1.86) The playtest: the Feedback button (what it takes, how often), one line in the log for each visit, the
// Playtester title for every hero that joins, and the report that reads it all back.
//   node test/playtest.test.mjs
import './helpers/legacy-skills.mjs'; // (skills rework) the old way of opening skills, for checks written before the tree
import './helpers/waygate.mjs'; // (1.92) these checks travel to fields by the Waygate, as they were written
import { ServerWorld, FEEDBACK } from '../src/net/shards.js';
import { NET_VERSION } from '../src/net/sync.js';
import { geared } from './balance.mjs';
import { titleOf, TITLE_BY_ID } from '../src/sim/titles.js';
import { report } from '../tools/playtest-report.mjs';
let pass = 0, fail = 0;
const ok = (c, name, extra = '') => { if (c) pass++; else { fail++; console.log('FAIL ' + name + (extra ? '  ' + extra : '')); } };

const logs = [];
const inbox = new Map();
const sw = new ServerWorld({ send: (c, m) => inbox.get(c).push(m), passcode: 'p', seed: 3, playtest: true, onLog: (kind, data) => logs.push({ kind, data }) });
const conn = (n) => { const c = { n }; inbox.set(c, []); return c; };
const last = (c, t) => [...inbox.get(c)].reverse().find((m) => m.t === t);
const a = conn('a');
sw.message(a, { t: 'hello', v: NET_VERSION, pass: 'p', name: 'Tess', cls: 'mage', save: geared('mage', 12, 1), gold: 10, tickets: 1 });
const pl = [...sw.players.values()][0];
const hero = () => { const w = pl.copy.world, h = w.heroByPid(pl.pid); return h === w.cur ? w.player : h.player; };
ok(last(a, 'welcome') && last(a, 'welcome').playtest === true, 'the welcome says it is a playtest (the Feedback button shows)');
ok(hero().tester === true, 'a hero that joins the playtest is a Playtester');
hero().title = 'playtester';
ok(TITLE_BY_ID.playtester && titleOf(hero()) === 'Playtester', 'and can wear the title');
for (let i = 0; i < 30; i++) sw.tick();

// the Feedback button
sw.message(a, { t: 'feedback', kind: 'confusing', text: 'I did not know where the forge was.', ctx: { fps: 58.6, w: 1280, h: 800, gfx: 'high', ua: 'test', quest: 'bram_scrap' } });
const fb = logs.find((l) => l.kind === 'feedback');
ok(last(a, 'feedback').ok && fb && fb.data.text === 'I did not know where the forge was.' && fb.data.kind === 'confusing' && fb.data.cls === 'mage' && fb.data.map === 'town' && fb.data.level === 12 && fb.data.fps === 59 && fb.data.quest === 'bram_scrap', 'feedback is saved with where the hero is and how the game was running', JSON.stringify(fb && fb.data));
sw.message(a, { t: 'feedback', kind: 'bug', text: 'Another one right away' });
ok(last(a, 'feedback').ok === false && logs.filter((l) => l.kind === 'feedback').length === 1, `one at a time (${FEEDBACK.gap} s apart)`);
pl.feedbackAt = 0;
sw.message(a, { t: 'feedback', kind: 'nonsense', text: 'x'.repeat(5000) });
const fb2 = logs.filter((l) => l.kind === 'feedback')[1];
ok(fb2 && fb2.data.kind === 'idea' && fb2.data.text.length === FEEDBACK.len, 'an unknown kind is an idea, and a long one is cut to length');
pl.feedbackAt = 0;
sw.message(a, { t: 'feedback', kind: 'bug', text: ' ' });
ok(last(a, 'feedback').ok === false && logs.filter((l) => l.kind === 'feedback').length === 2, 'an empty one is not sent');

// a visit, logged when it ends
hero().visited.push('greenwood');
sw.message(a, { t: 'cmd', cmd: { type: 'travel', to: 'greenwood' } });
for (let i = 0; i < 30; i++) sw.tick();
const w = pl.copy.world;
w.as(w.heroByPid(pl.pid), () => w.emit('playerDeath', { foe: 'Grunt' }));
for (let i = 0; i < 2; i++) sw.tick();
sw.leave(a, true);
const ses = logs.find((l) => l.kind === 'session');
ok(ses && ses.data.name === 'Tess' && ses.data.cls === 'mage' && ses.data.lvlFrom === 12 && ses.data.maps.includes('town') && ses.data.maps.includes('greenwood') && ses.data.quitMap === 'greenwood' && ses.data.deaths.Grunt === 1 && ses.data.mins >= 0, 'a visit is one line: how long, how far, where, what felled them', JSON.stringify(ses && ses.data));

// not a playtest: no title, no log
const plain = new ServerWorld({ send: () => {}, passcode: 'p', seed: 4 });
const b = {};
plain.message(b, { t: 'hello', v: NET_VERSION, pass: 'p', name: 'Q', cls: 'warrior', save: geared('warrior', 5, 1), gold: 1, tickets: 1 });
const pq = [...plain.players.values()][0], wq = pq.copy.world, hq = wq.heroByPid(pq.pid);
ok(!(hq === wq.cur ? wq.player : hq.player).tester, 'a server that is not a playtest gives no title');

// the report
const md = report([ses.data, Object.assign({}, ses.data, { name: 'Ann', acct: 'x', mins: 3, lvlTo: 25, quitMap: 'town', open: ['bram_scrap'] })], logs.filter((l) => l.kind === 'feedback').map((l) => l.data));
ok(/2 visits by 2 testers/.test(md) && /Where visits ended/.test(md) && /greenwood: 1/.test(md) && /bram_scrap: 1/.test(md) && /Grunt: 2/.test(md) && /### Confusing \(1\)/.test(md) && /forge was/.test(md), 'the report reads it back: visits, where they ended, open quests, deaths, what they said');
console.log(`playtest: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
