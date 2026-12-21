// (2.16.8) "Find your main" (src/ui/findmain.js): every path is someone's match, and no path is everyone's.
import { MAIN_QUESTIONS, MAIN_ORDER, findMain, SPEC_RATINGS } from '../src/ui/findmain.js';
import { SPECS } from '../src/sim/talents.js';
let pass = 0, fail = 0;
const ok = (c, name, info = '') => { if (c) pass++; else { fail++; console.log('FAIL ' + name + (info ? '  ' + info : '')); } };
const all = [[]];
for (const Q of MAIN_QUESTIONS) { const next = []; for (const a of all) for (let i = 0; i < Q.a.length; i++) next.push([...a, i]); all.splice(0, all.length, ...next); }
const tops = {};
for (const a of all) { const [b] = findMain(a); tops[b] = (tops[b] || 0) + 1; }
for (const id of MAIN_ORDER) ok(tops[id] > 0, `${id} is the match for some answers`, JSON.stringify(tops));
const most = Math.max(...Object.values(tops));
ok(most <= all.length * 0.2, 'no path is the match for over a fifth of all answers', `${most} of ${all.length}`);
ok(MAIN_ORDER.every((id) => SPECS[id]) && Object.keys(SPECS).filter((id) => SPEC_RATINGS[id]).length === MAIN_ORDER.length, 'the paths are the game\'s paths');
for (const Q of MAIN_QUESTIONS) for (const A of Q.a) ok(!A.pts || Object.keys(A.pts).every((id) => SPEC_RATINGS[id]), `"${A.t}" names real paths`);
// "Right up close" never ends on a ranged path, "from a safe distance" never on a melee one
const RANGED = ['sharpshooter', 'pyromancer', 'frostbinder', 'leymage', 'grovekeeper'], MELEE = ['berserker', 'bulwark', 'assassin'];
ok(all.filter((a) => a[0] === 0).every((a) => !RANGED.includes(findMain(a)[0])), 'up close: never a ranged match');
ok(all.filter((a) => a[0] === 1).every((a) => !MELEE.includes(findMain(a)[0])), 'from a distance: never a melee match');
ok(findMain([]).length === 2, 'no answers: still two paths');
console.log(`findmain: ${pass} passed, ${fail} failed`);
console.log(JSON.stringify(tops));
if (fail) process.exitCode = 1;
