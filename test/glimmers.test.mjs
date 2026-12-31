// (2.112.0) Reading a glimmer (src/ui/glimmer.js, glimmerwords.js): each has its picture and its plain line, and the words are sorted right.    node test/glimmers.test.mjs
import '../src/sim/world.js';
import { SIGNS, SIGN_IDS, NPCS } from '../src/sim/story.js';
import { GLIMMER_WORDS, GLIMMER_PEOPLE } from '../src/ui/glimmerwords.js';
import { GLIMMER_KINDS, glimmerParts, glimmerPeople, glimmerHtml, glimmerOn } from '../src/ui/glimmer.js';
import fs from 'node:fs';
let pass = 0; const bad = [], ok = (c, n) => (c ? pass++ : bad.push(n));
for (const id of SIGN_IDS) {
  const W = GLIMMER_WORDS[id]; ok(W && GLIMMER_KINDS.includes(W[0]), `${id}: has a picture of its own`); if (!W) continue;
  ok(W[1].length >= 15 && W[1].length <= 95 && /[.]$/.test(W[1]), `${id}: in one plain line`); ok(!/[–—]/.test(W[1]) && !/\b(I|he|she|they|you|we|it)'d\b/i.test(W[1]) && !/n't\b/.test(W[1].replace(/ don't/, '')), `${id}: said plainly: ${W[1]}`);
  for (const t of [SIGNS[id].text, SIGNS[id].after].filter(Boolean)) {
    const P = glimmerParts(t); ok(P.map((p) => p.text.join('')).join('') === t.split(/\n+/).map((x) => x.trim()).filter(Boolean).join(''), `${id}: nothing of it is lost`);
    const h = glimmerHtml(id, t, { face: (f) => `portraits/${f}.webp` }); ok(!/undefined|null/.test(h.body + h.who), `${id}: no holes`); ok((h.body.match(/<p/g) || []).length === (h.body.match(/<\/p>/g) || []).length, `${id}: whole`);
  }
}
ok(Object.keys(GLIMMER_WORDS).every((k) => SIGNS[k]), 'no line for one that is gone');
for (const [n, [f]] of Object.entries(GLIMMER_PEOPLE)) ok(!f || (NPCS[f] || f === 'vesper') && fs.existsSync(new URL(`../assets/portraits/${f}.webp`, import.meta.url)), `${n}: has the face it says`);
{ const P = glimmerParts(SIGNS.green2.text); ok(P[0].on && P[0].text.length === 3 && !P[1].on, 'the letter, whole and signed, and then what you think'); ok(glimmerPeople('green2', SIGNS.green2.text).map((x) => x.name).sort().join() === 'Pip,Tomas', 'who is in it'); ok(glimmerOn('green2') === 'paper' && glimmerOn('well') === 'air', 'on paper'); }
ok(!glimmerPeople('sm_t1', SIGNS.sm_t1.text).some((p) => p.name === 'Tobin'), 'a harbour man called Tobin is not the doctor');
{ // (2.113.0) what each stands as in the world: Ko Ko, "the glimmer models is not accurate"
  const { glimmerStand, GLIMMER_OWN, STANDS } = await import('../src/render/glimmerprops.js'), src = fs.readFileSync(new URL('../src/render/props.js', import.meta.url), 'utf8'); let shard = 0;
  for (const id of SIGN_IDS) { if (SIGNS[id].rabbit) continue; const S = glimmerStand(id); if (!S) { shard++; continue; } ok(S.h > 0 || S.w > 0, `${id}: has a size`); ok(S.p.startsWith('g_') ? fs.existsSync(new URL(`../assets/models/${S.p}.glb`, import.meta.url)) : new RegExp(`\\b${S.p}: \\{ url`).test(src), `${id}: ${S.p} is there`); }
  ok(shard <= 30, `only what cannot stand on the ground keeps the shard (${shard})`); ok(Object.entries(GLIMMER_OWN).every(([k, v]) => SIGNS[k] && v in STANDS), 'every one named is there');
}
// a face nobody painted yet is a flat grey picture with no see-through edge: four Menders had one (Ko Ko: "piers has no character profile when talking to him")
for (const f of fs.readdirSync(new URL('../assets/portraits/', import.meta.url))) { if (!f.endsWith('.webp') || /^(avatar|head)-/.test(f)) continue; const b = fs.readFileSync(new URL('../assets/portraits/' + f, import.meta.url)), k = b.toString('latin1', 12, 16); ok(k === 'VP8L' || (k === 'VP8X' && (b[20] & 16)), `${f}: a real picture of somebody`); }
console.log(`glimmers: ${pass} passed, ${bad.length} failed`); for (const b of bad.slice(0, 30)) console.log('   FAIL ' + b); process.exit(bad.length ? 1 : 0);
