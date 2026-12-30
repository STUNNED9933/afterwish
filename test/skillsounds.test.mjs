// (2.38.0) Every skill has a sound of its own, that is there, and no two of a kit are the same (src/skillsounds.js).
//   node test/skillsounds.test.mjs
import fs from 'node:fs';
import { World } from '../src/sim/world.js';
import { realmHero } from '../src/sim/realmhero.js';
import { SPECS } from '../src/sim/talents.js';
import { FORMS } from '../src/sim/forms.js';
import { VOICE, FORM_VOICE, STRUCK, SKILLS, bare, soundOf, takesOf } from '../src/skillsounds.js';
let pass = 0, fail = 0;
const ok = (c, name, extra = '') => { if (c) pass++; else { fail++; console.log('FAIL ' + name + (extra ? '  ' + extra : '')); } };
const there = (n) => { for (let i = 1; i <= takesOf(n); i++) if (!fs.existsSync(new URL(`../assets/sfx/${n}${i}.mp3`, import.meta.url))) return false; return true; };
for (const spec of Object.keys(SPECS)) {
  const cls = SPECS[spec].cls, kits = [];
  for (const level of [25, 200]) { const m = realmHero({ cls, spec: level > 30 ? spec : null, level, gear: 'typical', story: true, seed: 7 }); kits.push(Object.entries(new World({ seed: 1, mode: 'explore', cls, save: m.save || m }).kit).filter(([k, a]) => a && a.name && !a.passive && !a.bookPassive && !/^p\d/.test(k)).map(([, a]) => bare(a.name))); }
  if (FORMS[spec]) kits.push(Object.values(FORMS[spec].kit || {}).map((a) => bare(a.name)));
  for (const kit of kits) {
    const none = kit.filter((n) => !soundOf(n)); ok(!none.length, `${spec}: every skill has its sound`, none.join(', '));
    const by = {}; for (const n of new Set(kit)) { const S = SKILLS[n]; if (S) (by[`${S[0]} ${S[2] || 1}`] ||= []).push(n); }
    const same = Object.values(by).filter((v) => v.length > 1); ok(!same.length, `${spec}: no two of its skills sound the same`, same.map((v) => v.join(' = ')).join(' | '));
  }
  ok(VOICE[spec] && VOICE[spec].slice(0, 2).every(there), `${spec}: its weapon has a voice`);
}
ok(new Set(Object.keys(SPECS).map((s) => VOICE[s].join())).size === Object.keys(SPECS).length, 'twelve paths, twelve voices');
for (const [n, S] of Object.entries(SKILLS)) for (const c of S.slice(0, 2)) if (c) ok(there(c), `${n}: ${c} is there`);
for (const v of Object.values(FORM_VOICE)) ok(v.slice(0, 2).every(there), `a form's voice: ${v}`);
for (const [k, [c, n]] of Object.entries(STRUCK)) ok(fs.existsSync(new URL(`../assets/sfx/${c}${n}.mp3`, import.meta.url)), `struck ${k}: ${c}`);
// (2.107.0) every clip asked for by name is there: the star's voice in the opening ('s_heart') and a gallop's wind ('s_wind') were asked for without their number, and nothing played
{ const have = new Set(fs.readdirSync(new URL('../assets/sfx', import.meta.url)).map((f) => f.replace(/\.\w+$/, ''))), main = fs.readFileSync(new URL('../src/main.js', import.meta.url), 'utf8'); for (const m of main.matchAll(/sfx\.clip\('([\w-]+)'/g)) ok(have.has(m[1]), `the clip "${m[1]}" is there`); }
console.log(`skillsounds: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
