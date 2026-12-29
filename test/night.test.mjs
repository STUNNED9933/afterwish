// (2.102.0) The night every hero begins with (sim/asked.js): what is said there, and what of it is kept.    node test/night.test.mjs
import { World } from '../src/sim/world.js';
import { SPECS } from '../src/sim/talents.js';
import { NPCS } from '../src/sim/story.js';
import { FRIEND_CMDS } from '../src/net/cmds.js';
import { ASKED, VOICE, WAKES, WREN_HEARS, cleanAsked } from '../src/sim/asked.js';
let pass = 0, fail = 0; const ok = (c, n, x = '') => { if (c) pass++; else { fail++; console.log('FAIL ' + n + '  ' + x); } };
ok(Object.keys(SPECS).every((s) => WAKES[s]) && new Set(Object.values(WAKES)).size === Object.keys(SPECS).length, 'every path wakes up with something of its own', Object.keys(SPECS).filter((s) => !WAKES[s]).join());
ok(VOICE.choices.map((c) => c[0]).join() === ASKED.join() && ASKED.every((a) => VOICE.answer[a].length === 2 && WREN_HEARS[a].length >= 2), 'whatever is asked for has an answer, and Elder Wren has words for it');
const all = [...VOICE.first, ...Object.values(VOICE.answer).flat(), VOICE.last, VOICE.dark, ...Object.values(WAKES), ...Object.values(WREN_HEARS).flat().map((l) => l[1])];
for (const t of all) { ok(t.length <= 210, 'a line can be read in one look', t); ok(!/[—–]/.test(t), 'no dashes', t); ok(!/\b(I|he|she|they|you|we)'d\b/i.test(t), "nobody says I'd", t); }
ok(Object.values(WREN_HEARS).flat().every((l) => l[0] === '' || NPCS[l[0]]), 'everybody who speaks is somebody');
ok(!/machine|\bgod\b|\bqueen\b|maren|\bwish(es|ed)?\b/i.test(all.join(' ')), 'it gives nothing away');
const make = (save) => new World({ seed: 1, mode: 'explore', cls: 'warrior', save }), say = (w, id) => { w.command({ type: 'asked', id }); w.step(1 / 60); };
{ const w = make(); ok(!w.player.asked, 'nobody has been asked yet'); say(w, 'everything'); ok(!w.player.asked, 'nonsense is not kept'); say(w, 'them'); ok(w.player.asked === 'them', 'what was asked for is kept'); say(w, 'live'); ok(w.player.asked === 'them', '...once, and never changed');
  const s = JSON.parse(JSON.stringify(w.toSave ? w.toSave() : w.exportSave ? w.exportSave() : w.save())), v = make(s); ok(v.player.asked === 'them', 'it is in the save'); delete s.asked; ok(make(s).player.asked === undefined, 'an old save has none, and loads'); }
ok(FRIEND_CMDS.has('asked') && cleanAsked('x') === undefined, 'the server takes it from a player');
console.log(`night: ${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
