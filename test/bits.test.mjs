// (2.62.0) A line of facts in pieces: what each piece is, its picture, and that the line can be read back as it was written. node test/bits.test.mjs
import { bitsOf, bitIcon } from '../src/ui/bits.js';
import { GOODS } from '../src/ui/goods.js';
let good = 0; const bad = [], ok = (c, w) => { if (c) good++; else bad.push(w); };
const LINES = ['Level 140 sword · a boss\'s · gear score 16556', 'Raise it to Eternal · 200,000 Faith and 15,000 Wishstone, 120 Sigils', 'Arms your heroes. Level 3 of 3. 33,219 Faith · 26,555 Wishstone · 769 Sigils', ' · Floor 3 of 6 · 3:20 left', 'Passive · ',
  'The keep held. +1,200 Faith, +30 Wishstone.', 'Nothing to say here.', 'It takes 20 Faith and a little patience', 'Break down · +30 Wishstone', '3 Dull Prisms and 2 Wishglass', 'Build it · 120 Faith → 2.4 Wishstone an hour', 'A · 5 Faith → x · B'];
for (const l of LINES) ok(bitsOf(l).map((b) => b.t + b.dot).join('') === l, `reads back: ${l} -> ${JSON.stringify(bitsOf(l))}`);
const show = (l) => bitsOf(l).filter((b) => !b.plain && b.t).map((b) => b.t);
ok(show(LINES[0]).length === 3, 'level, whose, and score are three');
ok(show(LINES[1]).join('|') === 'Raise it to Eternal|200,000 Faith|15,000 Wishstone|120 Sigils', show(LINES[1]).join('|'));
ok(show(LINES[2]).join('|') === '33,219 Faith|26,555 Wishstone|769 Sigils', show(LINES[2]).join('|'));
ok(show(LINES[5]).join('|') === '+1,200 Faith|+30 Wishstone', show(LINES[5]).join('|'));
ok(show('Reward: 3,179,947 EXP · 141,440 gold').join('|') === '3,179,947 EXP|141,440 gold', show('Reward: 3,179,947 EXP · 141,440 gold').join('|'));
ok(bitsOf(LINES[7]).length === 1, 'one price in a sentence is left in it');
for (const [t, g] of [['200,000 Faith', 'faith'], ['15,000 Wishstone', 'wishstone'], ['120 Sigils', 'keepSigil'], ['2 Dull Prisms', 'prism'], ['5 shards', 'tickets'], ['300 scrap', 'scrap'], ['1.2M gold', 'gold'], ['10 Eternal Fragments', 'eternalFragment'], ['Level 3', ''], ['gear score 100', '']]) ok(bitIcon(t) === g && (!g || GOODS.has(g)), `${t}: ${bitIcon(t)}`);
for (const b of bad) console.log('FAIL', b);
console.log(`bits: ${good} passed, ${bad.length} failed`); process.exit(bad.length ? 1 : 0);
