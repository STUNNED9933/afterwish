// The kit contract: every skill a hero can press does something, on every class, subclass and form, and on every
// skill that can be borrowed. Found from the game's data, so a new kit is checked the day it is added.
//   1. pressing it never throws, and leaves no broken number (NaN) anywhere in the world
//   2. the press is taken: it goes on cooldown, or says so with an event
//   3. something a player could notice follows: damage, movement, a form, a status, a buff, a thing placed
//   4. a skill whose own numbers promise damage hurts a target standing in reach
// A skill that is meant to break one of these is listed in known.json with the reason ("allow"), and one that works
// on what another skill makes names that skill ("pre": cast first, in both worlds; "preForm": cast before she takes her form).
import { readFileSync } from 'node:fs';
import { builds } from './harness.mjs';
import { skillsOf, effect, label } from './kits.mjs';

const known = JSON.parse(readFileSync(new URL('./known.json', import.meta.url), 'utf8')).kits || {};
let pass = 0, fail = 0, skipped = 0; const used = new Set();
const bad = (id, why) => {
  if (known[id] && known[id].allow === why.code) { used.add(id); return; }
  fail++; console.log(`FAIL ${id} (${why.name || ''}): ${why.text}`);
};
for (const b of builds()) for (const s of skillsOf(b)) {
  const id = label(b, s), r = effect(b, s, { pre: (known[id] && known[id].pre) || [], preForm: (known[id] && known[id].preForm) || [] });
  if (known[id] && (known[id].pre || known[id].preForm)) used.add(id);
  if (r.skipped) { skipped++; continue; } // (a passive, or a slot this build has nothing in)
  const before = fail, name = r.name;
  if (r.err) bad(id, { code: 'throws', name, text: `threw ${r.err.stack ? r.err.stack.split('\n').slice(0, 3).join(' | ') : r.err}` });
  else {
    if (r.bad) bad(id, { code: 'nan', name, text: `left a broken number: ${r.bad}` });
    const taken = r.cd > 0 || r.newEvents.length > 0 || r.stateChanged.length > 0 || r.formChanged;
    if (!taken) bad(id, { code: 'ignored', name, text: 'the press did nothing at all (no cooldown, no event, no change)' });
    const noticed = r.dmgGain > 0 || r.movedGain > 0.5 || r.formChanged || r.statusGain || r.stateChanged.length > 0 || r.newEvents.some((e) => e !== 'cast');
    if (taken && !noticed) bad(id, { code: 'empty', name, text: 'it was cast, but nothing a player could notice followed (no damage, movement, form, status, buff or thing placed)' });
    if (r.promised > 0 && !(r.dmgGain > 0)) bad(id, { code: 'nodamage', name, text: `its numbers promise ${Math.round(r.promised)} damage, but a target in reach (2.5 m and 8 m) took none` });
  }
  if (fail === before) pass++;
}
for (const id of Object.keys(known)) if (!used.has(id)) { fail++; console.log(`FAIL known.json lists ${id}, but it no longer needs the exception: remove it`); }
console.log(`kit contract: ${pass} skills pass, ${fail} failed (${skipped} passives and empty slots skipped)`);
process.exit(fail ? 1 : 0);
