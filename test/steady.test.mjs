// (2.69.1) Automatic graphics: src/ui/steady.js. node test/steady.test.mjs
import { makeSteady, SHARP } from '../src/ui/steady.js';
let good = 0, bad = 0;
const ok = (c, n, more = '') => { if (c) good++; else { bad++; console.log('FAIL', n, more); } };
/** `secs` of play where a frame takes base + pixels * k ms, never under the screen's `hz`. */
const play = (G, secs, base, k, hz = 60, log = []) => { let t = 0; while (t < secs) { const ms = Math.max(1000 / hz, base + k * G.sharp * G.sharp), r = G.frame(ms / 1000); if (r) log.push([+t.toFixed(1), r, G.sharp]); t += ms / 1000; } return log; };
{ const G = makeSteady(), L = play(G, 120, 6, 8); ok(!L.length && G.sharp === 1, 'a card with room to spare is left alone', JSON.stringify(L)); }
{ const G = makeSteady(), L = play(G, 40, 6, 14); ok(G.sharp < 1 && G.sharp >= 0.75 && !L.some((x) => x[1] === 'level'), 'a little slow: a little less sharp, and no level taken', JSON.stringify(L)); play(G, 120, 4, 6); ok(G.sharp === 1, 'and sharp again once the fight is over', String(G.sharp)); }
{ const G = makeSteady(), L = play(G, 60, 2, 8, 30); ok(G.sharp === 1 && !L.some((x) => x[1] === 'level'), 'a screen that shows 30 a second: the picture is given back, no level taken', JSON.stringify(L)); }
{ const G = makeSteady(), L = play(G, 60, 40, 1); ok(G.sharp === 1 && !L.some((x) => x[1] === 'level'), 'a slow processor: fewer pixels do nothing, so none are taken', JSON.stringify(L)); }
{ const G = makeSteady(), L = play(G, 60, 6, 90); ok(L.filter((x) => x[1] === 'level').length >= 1, 'a weak card goes down a level when the least sharp is not enough', JSON.stringify(L)); }
{ const G = makeSteady(), L = play(G, 600, 6, 11.6); ok(L.length <= 20, 'on the edge it does not flicker up and down', `${L.length} changes in ten minutes`); }
ok(SHARP[SHARP.length - 1] >= 0.6, 'never a blur');
console.log(`steady: ${good} passed, ${bad} failed`);
process.exit(bad ? 1 : 0);
