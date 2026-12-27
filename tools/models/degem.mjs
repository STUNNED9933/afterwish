// (2.77.2) Takes the stone off the clasp at her throat. Ko Ko, 28 December 2026: "The female model also has this weird arrow poking out from between her neck and chest that changes color with her eye
// colors". The brooch's stone was given the eyes' colour and stood straight out of the cravat. Its triangles are made into nothing in place, so no other number in the file moves.   node tools/models/degem.mjs
import fs from 'node:fs';
const file = 'assets/models/avatars.bin', b = fs.readFileSync(file), base = 4 + b.readUInt32LE(0), P = JSON.parse(b.subarray(4, base).toString('utf8')).f;
let n = 0;
for (let t = 0; t < P.count; t += 3) {
  const at = base + P.index + t * 2, v = [0, 2, 4].map((o) => b.readUInt16LE(at + o));
  if (!v.every((i) => b[base + P.colors + i * 4 + 3] === 3 && b.readInt16LE(base + P.pos + i * 6 + 2) / 16000 > -0.1)) continue;
  b.writeUInt16LE(v[0], at + 2); b.writeUInt16LE(v[0], at + 4); n++;
}
fs.writeFileSync(file, b); console.log(n, 'triangles gone');
