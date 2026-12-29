// (2.98.0) What an effect asks of the renderer is there, and is something that can be called. (render/warfx.js called R.ghosts(), which is a list: the Samurai's There and Back stopped the frame it was drawn in, once a dash had
// left an afterimage. It needed both to happen, so nothing that tried the skill alone could find it.)   node test/rendercalls.test.mjs
import { readFileSync, readdirSync } from 'node:fs';
let good = 0; const bad = [], dir = new URL('../src/render/', import.meta.url), read = (f) => readFileSync(new URL(f, dir), 'utf8');
const bare = (s) => s.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/(^|[^:'"`\\])\/\/[^\n]*/g, '$1');
const methodsOf = (s) => new Set([...s.matchAll(/^ {2}(?:async |static |get |set )?([A-Za-z_]\w*)\s*\([^\n]*\)\s*\{/gm)].map((m) => m[1]));
const R = bare(read('renderer.js')), V = bare(read('vfx.js')), rm = methodsOf(R), vm = methodsOf(V), given = (s) => new Set([...s.matchAll(/this\.(\w+)\s*=\s*(?:\(|async|\w+\s*=>|function)/g)].map((m) => m[1])), rg = given(R), vg = given(V);
const main = bare(readFileSync(new URL('../src/main.js', import.meta.url), 'utf8')), hung = new Set([...main.matchAll(/renderer\.(\w+)\s*=\s*(?:\(|async|\w+\s*=>|function)/g)].map((m) => m[1]));
for (const f of readdirSync(dir).filter((x) => x.endsWith('.js') && !['renderer.js', 'vfx.js', 'rigged.js', 'emotepose.js'].includes(x)) /* (in the last two R is a right collarbone) */) {
  const s = bare(read(f)); // (the renderer is `R` in these files, and the effects `V`)
  if (/\bR\b\s*[,)]/.test(s)) for (const m of new Set([...s.matchAll(/(?<![\w.])R\.(\w+)\(/g)].map((q) => q[1]))) { if (rm.has(m) || rg.has(m) || hung.has(m) || new RegExp(`(?<![\\w.])R\\.${m}\\s*=\\s*(?!=)`).test(s)) good++; else bad.push(`${f}: R.${m}() is nothing the renderer can do`); }
  if (/V = (?:R|r|this)\.vfx/.test(s) || /\(V,/.test(s)) for (const m of new Set([...s.matchAll(/(?<![\w.])V\.(\w+)\(/g)].map((q) => q[1]))) { if (vm.has(m) || vg.has(m)) good++; else bad.push(`${f}: V.${m}() is no effect there is`); }
}
console.log(`render calls: ${good} passed, ${bad.length} failed`); for (const b of bad) console.log('   FAIL ' + b); process.exit(bad.length || good < 100 ? 1 : 0);
