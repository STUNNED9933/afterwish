// (2.102.0) The window people talk in (src/ui/talkmood.js): a mood for everything anybody says, and a painting that is there. node test/talkmood.test.mjs
import { existsSync, readFileSync } from 'node:fs';
import { QUESTS, NPCS } from '../src/sim/story.js';
import { MOODS, PAINTED_FOLK, moodOf, questMood, talkLook } from '../src/ui/talkmood.js';
let good = 0; const bad = [], ok = (c, w) => { if (c) good++; else bad.push(w); };
const src = readFileSync(new URL('../src/ui/talkmood.js', import.meta.url), 'utf8'), css = readFileSync(new URL('../src/style.css', import.meta.url), 'utf8'), said = src.slice(src.indexOf('const SAID = {'), src.indexOf('// What gives each away'));
for (const id of said.matchAll(/(\w+): \{ (?:o|d): /g)) ok(QUESTS[id[1]], `a mood for a quest there is: ${id[1]}`);
for (const m of said.matchAll(/[od]: '(\w+)'/g)) ok(MOODS.includes(m[1]), `a mood there is: ${m[1]}`);
for (const [id, [f]] of Object.entries(PAINTED_FOLK)) { ok(NPCS[id] || id === 'merchant' || id === 'sleepingblade', `painted, and in the game: ${id}`); ok(existsSync(new URL(`../assets/art/${f}.webp`, import.meta.url)), `the painting is there: ${f}`); }
const n = {}; for (const [id, q] of Object.entries(QUESTS)) for (const d of [false, true]) { const m = questMood(id, q, d); ok(MOODS.includes(m), `${id}: ${m}`); n[m] = (n[m] || 0) + 1; }
ok(MOODS.every((m) => n[m] >= 8), `every mood is met with: ${JSON.stringify(n)}`); for (const m of MOODS) ok(m === 'calm' || (css.includes(`#talk[data-mood='${m}'] { --m1`) && css.includes(`#talk[data-mood='${m}'] { --orn`)), `${m} is drawn`);
ok(moodOf('') === 'calm' && moodOf("I'm so sorry. He died, and she was buried there, all alone.") === 'sad' && moodOf('Thank you! Oh, that is wonderful!') === 'glad' && moodOf("I'm afraid this isn't much.") === 'calm', 'words read for what they are');
const Q = (id, state) => ({ id, q: QUESTS[id], state }); ok(talkLook({ who: 'wren', line: 'hello', quests: [Q('calling'), Q('stones', 'ready')] }).mood === 'sad', 'a reward that waits speaks first'); ok(talkLook({ who: 'nobody', line: 'hi', place: 'land_fen', face: true }).bust, 'no painting of their own: the place, and their face before it');
console.log(`talkmood: ${good} passed, ${bad.length} failed`); for (const b of bad) console.log('   FAIL ' + b); process.exit(bad.length ? 1 : 0);
