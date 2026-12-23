// node tools/stickers/sheet.mjs <look,look|all> <out.html> [size] [frame|key] [background] [ids]   every sticker of a look on one page, to look at
import { LOOKS } from '../../src/ui/chibi/looks.js'; import { SET, picture } from '../../src/ui/chibi/set.js'; import { writeFileSync } from 'node:fs';
const [, , which, out, size = 200, at = 'key', bg = '#7f8a99', ids] = process.argv; let o = `<body style="margin:0;background:${bg};line-height:0">`;
for (const k of which === 'all' ? Object.keys(LOOKS) : which.split(',')) for (const S of SET.filter((s) => !ids || ids.split(',').includes(s.id))) for (const f of at === 'loop' ? [...Array(S.n).keys()] : [at === 'key' ? S.key : Number(at) % S.n]) o += `<img width="${size}" height="${size}" src="data:image/svg+xml;base64,${Buffer.from(picture(S, LOOKS[k], f, size)).toString('base64')}">`; // (each on its own, as in the game: the clip names repeat)
writeFileSync(out, o);
