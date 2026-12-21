// (2.18.0) The chat filter and the name rule (src/net/modtext.js).
import { maskText, nameOk, plain } from '../src/net/modtext.js';
let pass = 0, fail = 0;
const ok = (c, name, info = '') => { if (c) pass++; else { fail++; console.log('FAIL ' + name + (info !== '' ? '  ' + info : '')); } };
const rot = (s) => s.replace(/[a-z]/g, (c) => String.fromCharCode(((c.charCodeAt(0) - 97 + 13) % 26) + 97));
const F = rot('shpx'), S = rot('fuvg'), N = rot('avttre'); // (the words under test, kept in rot13 as the list is)
ok(maskText('gg wp, nice parry').hits === 0 && maskText('gg wp, nice parry').text === 'gg wp, nice parry', 'ordinary chat passes untouched');
ok(maskText(`what the ${F}`).text === 'what the ****' && maskText(`what the ${F}`).hits === 1, 'a listed word is starred');
ok(maskText(`${F.toUpperCase()}!!!`).hits === 1 && maskText(`${F[0]}${F[1]}${F[1]}${F[1]}${F.slice(2)}`).hits === 1, 'in capitals, with marks, or stretched');
ok(maskText(`${S.replace('i', '1').replace('s', '$')}`).hits === 1, 'letters dressed as digits and symbols are read');
ok(maskText(F.split('').join(' ')).hits === 1 && !/[a-z]/i.test(maskText(F.split('').join(' ')).text.replace(/\s/g, '').replace(/\*/g, '')), 'letters spelled apart are read as the word');
ok(maskText(`you ${N}s`).hits === 1 && maskText(`x${N}x`).hits === 1, 'a slur is caught inside a longer word');
for (const w of ['assassin', 'Scunthorpe', 'cockatrice', 'Dickens', 'classic', 'grape', 'raccoon', 'therapist', 'Pakistan', 'analysis', 'cocktail', 'shitake mushrooms', 'I pass the bass', 'skyscraper', 'spicy', 'document', 'title', 'sextant'])
  ok(maskText(w).hits === 0, `"${w}" passes`, maskText(w).text);
ok(maskText('join discord.gg/abc123 now').text === 'join [link] now' && maskText('see https://example.com/x?y=1').link, 'links are taken out');
ok(maskText('v2.17.0 is out, 3.5 dps').hits === 0 && !maskText('v2.17.0 is out, 3.5 dps').link, 'numbers with dots are not links');
ok(nameOk('Stun') && nameOk('Ko Ko') && nameOk('Assassin') && nameOk('Hancock') && nameOk('Titania') && nameOk('Sussex'), 'ordinary names are fine');
ok(!nameOk(F) && !nameOk(`x${F}x`) && !nameOk(`${N}99`) && !nameOk(`${F[0]} ${F[1]} ${F[2]} ${F[3]}`.replace(/ /g, '_')) && !nameOk(S.replace('i', '1')), 'a listed word in a name is refused, however it is dressed');
ok(plain('L33T h4x0r!') === 'leethaxori', 'plain(): what a word is meant as', plain('L33T h4x0r!'));
console.log(`modtext: ${pass} passed, ${fail} failed`);
if (fail) process.exitCode = 1;
