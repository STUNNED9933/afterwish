// (14 Dec 2026) A subclass is chosen at the class's instructor; another, later, for a Job Change Token bought there for gold.
// Ko Ko: "the UI to select job should also active when the player asks to swap character, and when swapping it will
// cost a job change token which is bought for a good amount of gold (just like maple) for explorer classes".
import { World } from '../src/sim/world.js';
import { CONFIG } from '../src/config.js';
import { treeFor } from '../src/sim/skilltree.js';
import { geared } from './balance.mjs';
let pass = 0, fail = 0;
const ok = (c, name, extra = '') => { if (c) pass++; else { fail++; console.log('FAIL ' + name + (extra ? '  ' + extra : '')); } };
const step = (w, c) => { w.command(c); w.step(CONFIG.TICK); };

const w = new World({ seed: 4, mode: 'explore', cls: 'rogue', save: Object.assign(geared('rogue', 120, 5), { job1: true }) }), p = w.player;
step(w, { type: 'autoTalents', tab: 'j1' });
const j1 = new Set(treeFor('rogue', null).map((t) => t.id));
const j1Talents = Object.keys(p.talents).filter((k) => j1.has(k)).length;
step(w, { type: 'chooseSpec', id: 'assassin' });
ok(p.spec === 'assassin' && Object.keys(p.talents).filter((k) => j1.has(k)).length === j1Talents, 'choosing a subclass keeps the 1st Job\'s passives');
step(w, { type: 'autoTalents' });
p.job = { assassin: 1 };
step(w, { type: 'changeSpec', id: 'corsair' });
ok(p.spec === 'assassin' && w.events.some((e) => e.type === 'jobTokenNeed'), 'no token: no change');
p.gold = 0;
step(w, { type: 'buyJobToken' });
ok(!(p.misc.jobToken > 0), 'no gold: no token');
p.gold = w.jobTokenCost() + 5;
step(w, { type: 'buyJobToken' });
ok(p.misc.jobToken === 1 && p.gold === 5 && w.jobTokenCost() === CONFIG.JOB_TOKEN_GOLD * 120, 'a Job Change Token: a good deal of gold by level (300,000 at 120)');
const sk1 = JSON.stringify(Object.fromEntries(Object.entries(p.sk).filter(([k]) => j1.has(k))));
step(w, { type: 'changeSpec', id: 'corsair' });
ok(p.spec === 'corsair' && !p.misc.jobToken, 'with one: another path of the class, and the token is used');
ok(JSON.stringify(Object.fromEntries(Object.entries(p.sk).filter(([k]) => j1.has(k)))) === sk1, 'the 1st Job\'s skills stay as they were');
ok(!Object.keys(p.talents).some((k) => k.startsWith('as_')) && ['j2', 'j3', 'j4'].every((t) => w.tabPoints(t) === 0 || w.tree().filter((x) => x.tab === t).every((x) => w.treeBlock(x))), 'the rest learnt again on the new path, every job\'s points spent', JSON.stringify(['j2', 'j3', 'j4'].map((t) => w.tabPoints(t))));
ok(p.job.corsair === 1, 'its Job Advancement comes with it');
p.misc.jobToken = 1;
step(w, { type: 'changeSpec', id: 'pyromancer' });
ok(p.spec === 'corsair' && p.misc.jobToken === 1, 'never a path of another class');
console.log(`job change: ${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
