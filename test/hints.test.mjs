// (2.66.0) Every tip over the skills is one short line, and the rest is behind its More (ui/hud.js hint). Ko Ko, 26 Dec 2026: "often it is too long and obstructs the player ... try to keep
// the tips short but concise, with the option to expand if needed". Reads main.js: every line of text handed to hud.hint or hintOnce.
import fs from 'node:fs';
import { hintParts } from '../src/ui/hud.js';

let passed = 0, failed = 0;
const ok = (c, what) => { if (c) passed++; else { failed++; console.log('FAIL', what); } };
const MOST = 60; // letters, a name or number counted as eight
const lines = fs.readFileSync(new URL('../src/main.js', import.meta.url), 'utf8').split('\n');
let n = 0;
lines.forEach((l, i) => {
  for (const m of l.matchAll(/(?:hud\.hint|hintOnce)\(/g)) {
    for (const x of l.slice(m.index).matchAll(/'((?:[^'\\]|\\.){12,})'|"((?:[^"\\]|\\.){12,})"|`((?:[^`\\]|\\.){12,})`/g)) {
      const s = x[1] || x[2] || x[3];
      if (/^[ ,)]/.test(s)) continue; // (between two strings, not one)
      n++;
      const lead = hintParts(s.replace(/\\'/g, "'").replace(/<[^>]+>/g, '').replace(/\$\{[^}]*\}/g, 'XXXXXXXX')).lead;
      ok(lead.length <= MOST, `main.js:${i + 1} opens with ${lead.length} letters: "${lead}"`);
    }
  }
});
ok(n > 90, `it reads the tips (${n})`);
{
  const a = hintParts('Red cannot be parried. Walk out of the red area, or dash through with E.');
  ok(a.lead === 'Red cannot be parried' && a.rest.startsWith('Walk out'), 'the first sentence is the line, the rest is behind More');
  ok(hintParts('Nothing in reach.').rest === '' && hintParts('Too far. Get closer.').rest === '', 'what is short is said whole');
}
console.log(`hints: ${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
