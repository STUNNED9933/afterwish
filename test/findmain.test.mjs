// (2.16.8) "Find your main" (src/ui/findmain.js): every path is someone's match, and no path is everyone's.
import { MAIN_QUESTIONS, MAIN_ORDER, findMain, SPEC_RATINGS } from '../src/ui/findmain.js';
import { SPECS } from '../src/sim/talents.js';
let pass = 0, fail = 0;
const ok = (c, name, info = '') => { if (c) pass++; else { fail++; console.log('FAIL ' + name + (info ? '  ' + info : '')); } };
const all = [[]];
// (2.51.0) the first question takes up to three answers: every one alone, and every pair
const N0 = MAIN_QUESTIONS[0].a.length, picks = []; for (let i = 0; i < N0; i++) { picks.push([i]); if (!MAIN_QUESTIONS[0].a[i].none) for (let j = i + 1; j < N0; j++) if (!MAIN_QUESTIONS[0].a[j].none) picks.push([i, j]); }
MAIN_QUESTIONS.forEach((Q, qi) => { const next = []; for (const a of all) for (const c of qi ? Q.a.map((_, i) => i) : picks) next.push([...a, c]); all.splice(0, all.length, ...next); });
const tops = {};
for (const a of all) { const [b] = findMain(a); tops[b] = (tops[b] || 0) + 1; }
for (const id of MAIN_ORDER) ok(tops[id] > 0, `${id} is the match for some answers`, JSON.stringify(tops));
const most = Math.max(...Object.values(tops));
ok(most <= all.length * 0.2, 'no path is the match for over a fifth of all answers', `${most} of ${all.length}`);
ok(MAIN_ORDER.every((id) => SPECS[id]) && Object.keys(SPECS).filter((id) => SPEC_RATINGS[id]).length === MAIN_ORDER.length, 'the paths are the game\'s paths');
for (const Q of MAIN_QUESTIONS) for (const A of Q.a) ok(!A.pts || Object.keys(A.pts).every((id) => SPEC_RATINGS[id]), `"${A.t}" names real paths`);
// (2.51.0) what somebody plays elsewhere, wanted again, with nothing else said, is what they are shown; "the thing I never pick" is never that
const OWN = { ...(SPECS.whalesinger ? { 'The healer': 'whalesinger', 'The controller': 'soulstitcher', 'The battle angel': 'dawnwing' } : {}), 'The tank': 'bulwark', 'The big weapon': 'berserker', 'The swordsman': 'samurai', 'The assassin': 'assassin', 'The combo fighter': 'shadowdancer', 'The archer': 'windrunner', 'The sniper': 'sharpshooter', 'The gunner': 'corsair', 'The fire mage': 'pyromancer', 'The ice mage': 'frostbinder', 'The arcane mage': 'leymage', 'The summoner': 'grovekeeper' };
MAIN_QUESTIONS[0].a.forEach((A, i) => { if (A.none) return; const id = OWN[A.t]; ok(findMain([[i], 0])[0] === id, `${A.t}, again: ${id}`); ok(all.filter((a) => a[0].length === 1 && a[0][0] === i && a[1] === 0).every((a) => findMain(a).includes(id)), `${A.t}, again: ${id} is one of the two shown, whatever else is said`); ok(all.filter((a) => a[0].length === 1 && a[0][0] === i && a[1] === 2).every((a) => findMain(a)[0] !== id), `${A.t}, never again: not ${id}`); });
ok(new Set(Object.values(OWN)).size === MAIN_ORDER.length, 'every path has its own answer to the first question');
ok(MAIN_QUESTIONS[1].skip([[N0 - 1]]) && !MAIN_QUESTIONS[1].skip([[0]]), 'somebody new is not asked whether they want the same again');
ok(findMain([]).length === 2, 'no answers: still two paths');
console.log(`findmain: ${pass} passed, ${fail} failed`);
console.log(JSON.stringify(tops));
if (fail) process.exitCode = 1;
