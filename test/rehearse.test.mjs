// (2.51.3) The rehearsal behind the loading screen: every path's double casts everything it knows, nothing throws, and the real hero is not touched.
// node test/rehearse.test.mjs
import { World } from '../src/sim/world.js';
import { SPECS } from '../src/sim/talents.js';
import { realmHero } from '../src/sim/realmhero.js';
import { rehearse, rehearsalKey } from '../src/ui/rehearse.js';
let good = 0, bad = 0;
const ok = (c, what, more = '') => { if (c) good++; else { bad++; console.log('FAIL', what, more); } };
const warn = []; const was = console.warn; console.warn = (...a) => warn.push(a.map((x) => (x && x.stack) || x).join(' ').slice(0, 400));
for (const s of Object.keys(SPECS)) {
  for (const level of [25, 200]) {
    warn.length = 0;
    const cls = SPECS[s].cls || SPECS[s].class, w = new World({ seed: 4, mode: 'explore', cls, save: realmHero({ cls, spec: s, level }) });
    w.loadMap('greenwood', 'town');
    const before = JSON.stringify(w.toSave()), key = rehearsalKey(w);
    let draws = 0; const kinds = new Set();
    const n = await rehearse({ save: w.toSave(), cls, map: 'greenwood', at: { x: w.player.x, z: w.player.z }, wear: { equipped: w.player.equipped, appearance: w.player.appearance }, draw: () => draws++, event: (e) => kinds.add(e.type), wait: async () => {}, going: () => true, budget: 1e9 });
    ok(!warn.length, `${s} ${level}: nothing throws`, warn[0]);
    ok(n >= (level > 100 ? 12 : 4) && draws >= n * 4, `${s} ${level}: every skill is shown`, `${n} skills, ${draws} frames, ${kinds.size} kinds of event`);
    ok(JSON.stringify(w.toSave()) === before && rehearsalKey(w) === key, `${s} ${level}: the hero is untouched`);
  }
}
console.warn = was;
console.log(`rehearse: ${good} passed, ${bad} failed`);
process.exit(bad ? 1 : 0);
