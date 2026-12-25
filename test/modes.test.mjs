// (2.56.0) Every window the game opens by name is one it has. Two of the Tutorials page's "Try it" buttons and the Loom quests' Go asked for 'inventory', which is 'gear': everything
// closed and nothing opened.
import fs from 'node:fs';
const src = fs.readFileSync(new URL('../src/main.js', import.meta.url), 'utf8'), html = fs.readFileSync(new URL('../src/index.html', import.meta.url), 'utf8');
const shown = src.match(/for \(const id of \[([^\]]+)\]\) \$\(id\)\.classList\.toggle\('hidden', mode !== id\)/);
const known = new Set([...(shown ? [...shown[1].matchAll(/'(\w+)'/g)].map((m) => m[1]) : []), 'play', 'gear', 'talk', 'watch']);
let bad = 0;
const asked = new Set([...src.matchAll(/(?:setMode|panel)\('(\w+)'\)/g)].map((m) => m[1]));
for (const m of asked) if (!known.has(m)) { bad++; console.log(`FAIL setMode('${m}'): there is no such window`); }
for (const id of known) if (!['play', 'gear', 'watch'].includes(id) && !html.includes(`id="${id}"`)) { bad++; console.log(`FAIL the window '${id}' is not in the page`); }
// and every element the code reaches for by a fixed id is in the page, or is made by the code
const made = new Set([...src.matchAll(/\.id = '([\w-]+)'/g), ...src.matchAll(/id="([\w-]+)"/g), ...src.matchAll(/miniPop\('([\w-]+)'/g)].map((m) => m[1]));
for (const f of fs.readdirSync(new URL('../src/ui/', import.meta.url))) if (f.endsWith('.js')) { const t = fs.readFileSync(new URL('../src/ui/' + f, import.meta.url), 'utf8'); for (const m of [...t.matchAll(/\.id = '([\w-]+)'/g), ...t.matchAll(/id="([\w-]+)"/g)]) made.add(m[1]); }
for (const id of new Set([...src.matchAll(/\$\('([\w-]+)'\)\.(?:addEventListener|classList|textContent|innerHTML|click)/g)].map((m) => m[1]))) if (!html.includes(`id="${id}"`) && !made.has(id)) { bad++; console.log(`FAIL $('${id}') is nowhere in the page`); }
console.log(`modes: ${asked.size} windows asked for, ${bad} wrong`);
process.exit(bad ? 1 : 0);
