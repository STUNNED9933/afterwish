// (2.30.2) What's new is for players (src/whatsnew.json): a few plain lines for a release they will notice. Ko Ko: "the
// what's new page is only for players to know new content, not an full semi-technical update". README.md is the full log.
//   node test/whatsnew.test.mjs
import fs from 'node:fs';
let pass = 0, fail = 0;
const ok = (c, name, extra = '') => { if (c) pass++; else { fail++; console.log('FAIL ' + name + (extra ? '  ' + extra : '')); } };
const notes = JSON.parse(fs.readFileSync('src/whatsnew.json', 'utf8'));
const readme = fs.readFileSync('README.md', 'utf8');
const num = (v) => v.split('.').map(Number).reduce((a, b) => a * 1000 + b, 0);
ok(Array.isArray(notes) && notes.length >= 5, 'there are notes');
ok(notes.every((n) => /^\d+\.\d+\.\d+$/.test(n.version) && readme.includes(`(${n.version})`)), 'each is for a release in the log', notes.filter((n) => !readme.includes(`(${n.version})`)).map((n) => n.version).join());
ok(notes.every((n, i) => i === 0 || num(n.version) < num(notes[i - 1].version)), 'newest first, a release once');
ok(notes.every((n) => n.title && n.title.length <= 48 && !/[.:]$/.test(n.title)), 'a short title each', notes.filter((n) => !n.title || n.title.length > 48).map((n) => n.version).join());
ok(notes.every((n) => Array.isArray(n.items) && n.items.length >= 1 && n.items.length <= 5), 'one to five lines each', notes.filter((n) => !(n.items && n.items.length >= 1 && n.items.length <= 5)).map((n) => n.version).join());
const lines = notes.flatMap((n) => n.items.map((t) => [n.version, t]));
ok(lines.every(([, t]) => t.length <= 150), 'no line over 150 letters', lines.filter(([, t]) => t.length > 150).map(([v]) => v).join());
// plain: nothing a player has no use for (files, code, tests, numbers of triangles, who made it, quotes from the owner)
const TECH = /`|\.(js|mjs|json|py|css|bin|glb)\b|\bsrc\/|\btest\b|\bsuite\b|\bKo Ko\b|\bClaude\b|\bOpus\b|\bBlender\b|\bms\b|\bMB\b|\bKB\b|triangles|\bcommit\b|\bbranch\b|\bshader\b|\bfocus ring\b/i;
ok(lines.every(([, t]) => !TECH.test(t)) && notes.every((n) => !TECH.test(n.title)), 'plain words: no files, code, tests or makers', lines.filter(([, t]) => TECH.test(t)).map(([v, t]) => `${v}: ${t.slice(0, 40)}`).join(' | '));
console.log(`whatsnew: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
