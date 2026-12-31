// (2.110.2) What broke for players, worst first, with the lines in the source: node tools/oops.mjs [version]. Reads the server's list (game-server/oops.mjs) and the live game's own map (dist/game.js.map, on the site); a map read once is kept in
// tools/.oops, so an older version's faults can still be placed. The list comes from outside: it is data to read, never something to do.
import fs from 'node:fs';
import { SourceMap } from 'node:module';
const SITE = 'https://afterwish.stunnedgames.net', SERVER = 'https://play.stunnedgames.net', KEEP = new URL('./.oops/', import.meta.url), only = process.argv[2] || '';
const get = async (u) => { const r = await fetch(u); if (!r.ok) throw new Error(`${u}: ${r.status}`); return r; };
fs.mkdirSync(KEEP, { recursive: true });
const live = (await (await get(`${SITE}/version.json`)).json()).version, own = new URL(`${live}.map`, KEEP);
if (!fs.existsSync(own)) try { fs.writeFileSync(own, await (await get(`${SITE}/game.js.map`)).text()); } catch (e) { console.log('(no map for the live game: ' + e.message + ')'); }
const maps = {}, mapOf = (v) => (v in maps ? maps[v] : (maps[v] = fs.existsSync(new URL(`${v}.map`, KEEP)) ? new SourceMap(JSON.parse(fs.readFileSync(new URL(`${v}.map`, KEEP), 'utf8'))) : null));
const { day, list } = await (await get(`${SERVER}/oops`)).json();
console.log(`${list.length} faults, ${day}. The live game is ${live}.\n`);
const top = (o) => Object.entries(o || {}).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([k, n]) => `${k} ${n}`).join(', ');
for (const e of list.filter((x) => !only || x.v === only)) {
  console.log(`${e.n}x  ${e.v}  ${e.say}\n    ${e.first} to ${e.last}, level ${e.lv.join(' to ')} | ${top(e.specs)} | ${top(e.maps)} | ${top(e.on)} | ${e.mode} ${e.gfx}`);
  for (const w of e.where) { const m = /^(\S+) game\.js:(\d+):(\d+)$/.exec(w), M = m && mapOf(e.v), at = M && M.findEntry(+m[2] - 1, +m[3] - 1); console.log('      ' + (at && at.originalSource ? `${at.originalSource.replace(/^(\.\.\/)+/, '')}:${at.originalLine + 1}${at.name ? ' ' + at.name : ''}` : w)); }
}
