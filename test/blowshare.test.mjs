// (2.113.0) An ordinary blow takes about the same part of a hero's health all the way up from 160: the Deep and Caelum were 2 to 8%, and the first maps of Lacuna 19 to 41%.
import { blowShare, middle } from '../tools/blowshare.mjs';
let ok = 0, bad = 0; const t = (c, m) => { if (c) ok++; else { bad++; console.log('FAIL', m); } };
for (const r of blowShare(160)) { const m = middle(r); t(m >= 0.06 && m <= 0.24, `${r.id} (${r.level}): ${(m * 100).toFixed(0)}% a blow, wanted 6 to 24`); for (const [k, v] of Object.entries(r.by)) t(v <= 0.34, `${r.id}: ${k} takes ${(v * 100).toFixed(0)}% in one blow`); }
console.log(`blowshare: ${ok} passed, ${bad} failed`); if (bad) process.exitCode = 1;
