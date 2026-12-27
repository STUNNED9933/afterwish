// (2.77.1) How people talk. Ko Ko, 28 December 2026: 'The only issue is the "I\'d" to express i had, which no one uses in the real world.' ("I'd like", "I'd go myself" are would, and fine.)
import { NPCS, QUESTS, MOMENTS, SIGNS } from '../src/sim/story.js';
import { PATH_TALES } from '../src/sim/pathquests.js';
import fs from 'node:fs';
let pass = 0, fail = 0; const ok = (c, n, x = '') => { if (c) pass++; else { fail++; console.log('FAIL ' + n + '  ' + x); } };
const HAD = /\b(?:I|you|he|she|it|we|they|who|that|there)'d (?:(?:just|only|always|never|already|even|almost|really|both|all) )?(?:been|had|got|gone|done|seen|made|lost|left|found|taught|thought|heard|given|taken|forgotten|written|known|bought|brought|built|caught|kept|met|said|told|finished|started|hoped|wished|wanted|asked|used|tried|promised|buried|missed|noticed|turned|walked|worked|lived|died|stopped|decided|assumed|expected|imagined)\b/gi;
const out = [], walk = (x, p) => { if (typeof x === 'string') { for (const m of x.match(HAD) || []) out.push(p + ': ' + m); } else if (x && typeof x === 'object') for (const k in x) walk(x[k], p + '.' + k); };
walk(NPCS, 'npc'); walk(QUESTS, 'quest'); walk(PATH_TALES, 'path'); walk(MOMENTS, 'scene'); walk(SIGNS, 'glimmer');
ok(!out.length, "nobody says I'd for I had", out.slice(0, 12).join(' | '));
const op = fs.readFileSync(new URL('../src/ui/opening.js', import.meta.url), 'utf8').split('const LINES')[1].split('\n};')[0];
ok(!op.match(HAD), 'nor the teachers in the opening', (op.match(HAD) || []).join(' | '));
console.log(`voice: ${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
