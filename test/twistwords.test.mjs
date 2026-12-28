// (2.78.0) "Say It Quietly · undefined" stood over a new hero's first path quests: every kind of twist a quest has needs its word where its count is shown (main.js, questTwist).
import fs from 'node:fs';
import { QUESTS } from '../src/sim/story.js';
let pass = 0, fail = 0; const ok = (c, n) => { if (c) pass++; else { fail++; console.log('FAIL ' + n); } };
const src = fs.readFileSync(new URL('../src/main.js', import.meta.url), 'utf8'), line = src.split('\n').find((l) => l.includes("const word = { parry: 'Parried'"));
ok(line, 'the line with the words is there');
for (const k of new Set(Object.values(QUESTS).filter((q) => q.twist).map((q) => q.twist.kind))) ok(new RegExp(`\\b${k}: `).test(line || ''), `a word for "${k}"`);
console.log(`twistwords: ${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
