// (2.105.0) The hidden combos are gone (sim/codex.js): none goes off, nothing in the game speaks of them, and nothing a hero had found is lost. node test/codex.test.mjs
import fs from 'node:fs';
import { World } from '../src/sim/world.js';
import { CONFIG } from '../src/config.js';
import { realmHero } from '../src/sim/realmhero.js';
import { SPECS } from '../src/sim/talents.js';
import { CODEX_ENTRIES } from '../src/sim/codex.js';
import { titlesShown } from '../src/sim/titles.js';
let good = 0; const bad = [], ok = (c, w) => { if (c) good++; else bad.push(w); };
for (const [spec, L] of Object.entries(CODEX_ENTRIES)) {
  const cls = SPECS[spec].cls, found = Object.fromEntries(L.map((E) => [E.id, 1])), w = new World({ seed: 5, mode: 'explore', cls, save: Object.assign(realmHero({ cls, spec, level: 200, gear: 'typical', story: 'done' }), { codex: { [spec]: found } }) }), p = w.player; let n = 0; const was = w.emit.bind(w); w.emit = (t, o) => { if (/^codex/.test(t) || (t === 'chain' && o && o.slot === 'codex')) n++; return was(t, o); };
  for (const E of L) { w.codexCast(E.first, 4, 0, { x: 0, z: 0 }); w.codexCast(E.then, 4, 0, { x: 0, z: 0 }); w.step(CONFIG.TICK); } ok(n === 0, `${spec}: none goes off`);
  ok(JSON.stringify(w.toSave().codex) === JSON.stringify({ [spec]: found }), `${spec}: what was found is still in the save`); ok(titlesShown(p).some((T) => T.id === 'codex_' + spec), `${spec}: a title won is kept`); p.codex = {}; ok(!titlesShown(p).some((T) => T.id.startsWith('codex')), `${spec}: and none is offered`);
}
for (const f of ['src/index.html', 'src/main.js', 'src/ui/goals.js']) ok(!/idden combos/.test(fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8').replace(/^\s*\/\/.*$/gm, '').replace("Hidden combo: ", '')), `${f}: nothing speaks of them`);
console.log(`the hidden combos, gone: ${good} passed, ${bad.length} failed`); for (const b of bad) console.log('   FAIL ' + b); process.exit(bad.length ? 1 : 0);
