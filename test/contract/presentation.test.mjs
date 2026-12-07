// The presentation contract: whatever the simulation can do, the player can see.
//   1. every effect a cast names is drawn (render/skillfx.js, or the renderer's own older ones)
//   2. every kind of event the simulation raises is used by the client somewhere
//   3. every enemy has a model, every hero build its look, every model its file, every skill its icon
// The casts are gathered by pressing every skill of every build (as the kit contract does), so a new skill is checked
// the day it is added. What is known to be missing is listed in known.json with the reason, and comes off the list
// when it is made (the check says so).
import { readFileSync, existsSync } from 'node:fs';
import { casts, drawnEffects, events } from './presentation.mjs';
import { builds, hero, SLOTS } from './harness.mjs';
import { ENEMIES } from '../../src/sim/defs.js';
import { CREATURES } from '../../src/render/creatures.js';
import { RIGGED, heroLook } from '../../src/render/rigged.js';
import { ICONS, PAINTED } from '../../src/ui/hud.js';

const known = JSON.parse(readFileSync(new URL('./known.json', import.meta.url), 'utf8'));
const asset = (p) => existsSync(new URL('../../assets/' + p, import.meta.url));
const src = (p) => readFileSync(new URL('../../' + p, import.meta.url), 'utf8');
let pass = 0, fail = 0;
const check = (name, ok, detail = '') => { if (ok) pass++; else { fail++; console.log('FAIL', name, detail); } };
/** Everything in `found` must be on the `listed` list, and nothing on the list may have stopped being true. */
function ratchet(what, found, listed, say) {
  for (const [k, v] of found) if (!listed[k]) { fail++; console.log(`FAIL ${what}: ${say(k, v)}`); } else pass++;
  for (const k of Object.keys(listed)) if (!found.has(k)) { fail++; console.log(`FAIL ${what}: known.json lists "${k}", but it is no longer missing: take it off the list`); }
}

// 1. effects
const drawn = drawnEffects(), all = casts();
const undrawn = new Map();
for (const c of all) if (!drawn.has(c.fx)) undrawn.set(c.fx, [...(undrawn.get(c.fx) || []), `${c.name} (${c.id})`]);
check(`effects: ${new Set(all.map((c) => c.fx)).size} effect names from ${all.length} casts were gathered`, all.length > 100);
ratchet('effect', undrawn, known.effects || {}, (fx, who) => `a cast names the effect "${fx}" and nothing draws it: ${[...new Set(who)].slice(0, 3).join(', ')}`);

// 2. events
const { emitted, handled, mentioned } = events();
const silent = new Map([...emitted].filter((k) => !handled.has(k) && !mentioned(k)).map((k) => [k, true]));
check(`events: ${emitted.size} kinds of event are raised`, emitted.size > 300);
ratchet('event', silent, known.silentEvents || {}, (k) => `the simulation raises "${k}" and no part of the client uses it (no sight, sound or message)`);

// 3. models, looks, files, icons
const builders = new Set([...src('src/render/models.js').match(/const BUILDERS = \{([^}]*)\}/)[1].matchAll(/([a-zA-Z0-9_]+):/g)].map((m) => m[1]));
for (const [type, def] of Object.entries(ENEMIES)) {
  const c = CREATURES[type];
  if (c) check(`enemy ${type}: its model ${c.model} is known and its file is there`, !!RIGGED[c.model] && asset(RIGGED[c.model].url), RIGGED[c.model] ? RIGGED[c.model].url : 'no entry in RIGGED');
  else check(`enemy ${type}: has a model (it would be drawn as the plain grunt)`, builders.has(def.model || type));
}
for (const [id, r] of Object.entries(RIGGED)) if (r.url) check(`model ${id}: file ${r.url}`, asset(r.url));
const hud = src('src/ui/hud.js');
const aliasSrc = hud.slice(hud.indexOf('const ALIAS = {'), hud.indexOf('};', hud.indexOf('const ALIAS = {')));
const alias = Object.fromEntries([...aliasSrc.matchAll(/([a-z_0-9]+): '([a-z_0-9]+)'/g)].map((m) => [m[1], m[2]]));
for (const p of PAINTED) check(`icon ${p}: its painting is there`, asset(`icons/${p}.webp`));
for (const b of builds()) {
  const look = 'hero_' + heroLook(b.cls, b.spec, false, null, b.form ? b.spec : null);
  check(`${b.name}: its look ${look} is known and its file is there`, !!RIGGED[look] && asset(RIGGED[look].url));
  const w = hero(b);
  for (const s of SLOTS) {
    const d = w.kit[s];
    if (!d) continue;
    const ic = d.icon || s;
    check(`${b.name}:${s} ${d.name}: has an icon of its own ("${ic}")`, PAINTED.has(ic) || !!(ICONS[ic] || ICONS[alias[ic]]));
    check(`${b.name}:${s} ${d.name}: has a name and a description`, typeof d.name === 'string' && d.name.length > 1 && typeof d.desc === 'string' && d.desc.length > 10, d.desc);
  }
}
console.log(`presentation contract: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
