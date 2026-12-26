// (2.51.3) No two skills of a hero wear one picture. Ko Ko: "windrunner ulti and w icon are the same. after entering bossing form, q w e skills have the same icons".
// node test/skillicons.test.mjs
import fs from 'node:fs';
import { World } from '../src/sim/world.js';
import { SPECS } from '../src/sim/talents.js';
import { FORMS } from '../src/sim/forms.js';
import { realmHero } from '../src/sim/realmhero.js';
import { PAINTED } from '../src/ui/hud.js';
let good = 0, bad = 0;
const ok = (c, what, more = '') => { if (c) good++; else { bad++; console.log('FAIL', what, more); } };
for (const s of Object.keys(SPECS)) {
  const cls = SPECS[s].cls || SPECS[s].class, w = new World({ mode: 'explore', cls, save: realmHero({ cls, spec: s, level: 200 }) }), at = new Map();
  for (const K of [w.kit, FORMS[s] && FORMS[s].kit]) for (const d of Object.values(K || {})) if (d && d.icon) { if (!at.has(d.icon)) at.set(d.icon, new Set()); at.get(d.icon).add(d.name); }
  const twice = [...at].filter(([, names]) => names.size > 1);
  ok(!twice.length, `${s}: every skill has a picture of its own`, twice.map(([i, n]) => `${i}: ${[...n].join(', ')}`).join('; '));
  const none = [...at.keys()].filter((i) => !(cls === 'mender' && i.startsWith('ph_')) /* (stand-ins while she is closed: ui/phicon.js) */ && (!PAINTED.has(i) || !fs.existsSync(new URL(`../assets/icons/${i}.webp`, import.meta.url))));
  ok(!none.length, `${s}: every picture is painted and there`, none.join(', '));
}
console.log(`skillicons: ${good} passed, ${bad} failed`);
process.exit(bad ? 1 : 0);
