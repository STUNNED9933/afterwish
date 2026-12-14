// (1.73) Big pop-ups cannot be dismissed in their first second (src/ui/popguard.js).
import './helpers/legacy-skills.mjs'; // (skills rework) the old way of opening skills, for checks written before the tree
import { readFileSync } from 'node:fs';
import { popFresh, popTooSoon, POP_GRACE_MS } from '../src/ui/popguard.js';
let pass = 0, fail = 0;
const ok = (c, name) => { if (c) pass++; else { fail++; console.log('FAIL ' + name); } };
const el = () => { const s = new Set(); return { classList: { add: (c) => s.add(c), remove: (c) => s.delete(c), contains: (c) => s.has(c) } }; };
const a = el();
ok(!popTooSoon(a) && !popTooSoon(null), 'a pop-up never shown can be dismissed');
popFresh(a);
ok(popTooSoon(a) && a.classList.contains('pop-young') && POP_GRACE_MS === 1000, 'just shown: one second before it can be dismissed');
a._bornAt -= POP_GRACE_MS + 1;
ok(!popTooSoon(a), 'after a second it can be');
clearTimeout(a._youngT);
const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8'), hud = readFileSync(new URL('../src/ui/hud.js', import.meta.url), 'utf8'), css = readFileSync(new URL('../src/style.css', import.meta.url), 'utf8');
ok(/closest\(POP_SEL\)[^\n]*\n\s*if \(!el \|\| popTooSoon\(el\)\) return;/.test(main), 'clicking a pop-up away waits for its first second');
ok((main.match(/popFresh\(/g) || []).length >= 4 && (hud.match(/popFresh\(/g) || []).length >= 2, 'the catch card, the wyrm prompt, story lines, the augment picks, the banners and a boss line are all guarded');
ok(/popTooSoon\(root\)\) applyNow\(\{ type: 'augment'/.test(main) && /popTooSoon\(\$\('augment-cards'\)\)\) return true;/.test(main), 'augments cannot be clicked or keyed in their first second');
ok(/\.pop-young[^{]*\{ pointer-events: none !important; \}/.test(css), 'while young, clicks go through to the game');
console.log(`pop guard: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
