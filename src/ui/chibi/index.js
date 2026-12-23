// The chibi stickers in the game: a small loop of each hero (23 Dec, Ko Ko: "emotes that are afterwish themed but make
// in cute chibi style ... to express emotions"). They are drawn, not downloaded: set.js writes each picture as SVG, and
// here it becomes a small canvas with a white edge, once, a few at a time and only when asked for (a player near sends
// one, or the picker opens). Sixteen heroes of 24 loops come to about 25 KB (packed) in the game's file; as pictures they were
// 1.4 MB a hero.
import { SET, picture } from './set.js';
import { LOOKS } from './looks.js';

export const CHIBI_SIZE = 160; // px of a kept picture (the picker shows about 64, twice that on a sharp screen)
const BY_ID = Object.fromEntries(SET.map((s) => ['c_' + s.id, s]));
export const isChibi = (id) => !!BY_ID[id];
/** whose chibi: the subclass's own, or the class's */
export const chibiLook = (look, cls) => (LOOKS[look] ? look : LOOKS[cls] ? cls : 'warrior');
const still = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { return false; } };
/** which picture of the loop at `t` seconds (someone who asked for less motion sees one picture, held) */
export function chibiFrame(id, t) {
  const S = BY_ID[id];
  return still() ? S.key : Math.floor((Math.max(0, t) * 12) / (S.hold || 1)) % S.n;
}

// ---- drawing them, a picture at a time ------------------------------------------------------------------------------
const loops = new Map(); // look|id -> { S, frames: [canvas], }, the least used first
const KEEP = 40; // loops kept: the picker's 24 and a crowd's
const queue = [];
let busy = 0;
let scratch = null;
const canvasOf = (n) => { const c = document.createElement('canvas'); c.width = c.height = n; return c; };

/** the drawn picture, cut out: a white edge all round, so it reads on dark ground and on snow */
function cutOut(im, n = CHIBI_SIZE) {
  const r = n * 0.021;
  const out = canvasOf(n), g = out.getContext('2d');
  if (!scratch || scratch.width !== n) scratch = canvasOf(n);
  const s = scratch.getContext('2d');
  s.clearRect(0, 0, n, n);
  s.drawImage(im, 0, 0, n, n); // (the SVG is drawn once, then copied about)
  for (let i = 0; i < 16; i++) g.drawImage(scratch, Math.cos((i / 8) * Math.PI) * r, Math.sin((i / 8) * Math.PI) * r);
  g.globalCompositeOperation = 'source-in';
  g.fillStyle = '#fffdf6';
  g.fillRect(0, 0, n, n);
  g.globalCompositeOperation = 'source-over';
  g.drawImage(scratch, 0, 0);
  return out;
}
/** one picture, drawn: picture i of sticker `id` as hero `look`, n px (the game's own way, and tools/stickers/render.py's) */
export async function drawn(look, id, i, n = CHIBI_SIZE) {
  const url = URL.createObjectURL(new Blob([picture(BY_ID[id], LOOKS[look], i, n)], { type: 'image/svg+xml' }));
  try {
    const im = new Image(n, n);
    im.src = url;
    await im.decode(); // off the page's own thread where the browser can
    return cutOut(im, n);
  } finally { URL.revokeObjectURL(url); }
}
async function make({ loop, i }) {
  try { loop.frames[i] = await drawn(loop.look, 'c_' + loop.S.id, i); } catch { /* a browser that will not: the sticker keeps the pictures it has */ }
}
function pump() {
  while (busy < 4 && queue.length) {
    const job = queue.shift();
    if (job.loop.gone) continue;
    busy++;
    // a breath between pictures, so a full picker never costs the game a frame
    make(job).then(() => new Promise((ok) => setTimeout(ok, 0))).then(() => { busy--; pump(); });
  }
}
/** a loop, asked for (made in the background: its key picture first, the rest behind every other loop's key) */
function loopOf(look, id) {
  const k = look + '|' + id;
  let L = loops.get(k);
  if (L) { loops.delete(k); loops.set(k, L); return L; }
  L = { S: BY_ID[id], look, frames: [], gone: false };
  loops.set(k, L);
  const at = queue.findIndex((q) => !q.key);
  queue.splice(at < 0 ? queue.length : at, 0, { loop: L, i: L.S.key, key: true });
  if (!still()) for (let i = 0; i < L.S.n; i++) if (i !== L.S.key) queue.push({ loop: L, i });
  while (loops.size > KEEP) { const [old, O] = loops.entries().next().value; O.gone = true; loops.delete(old); }
  pump();
  return L;
}
/**
 * The picture of sticker `id` in hero `look` at `t` seconds: a canvas, or null while it is being made. The loop starts
 * once all of it is there; until then its key picture stands.
 */
export function chibiPicture(id, look, t) {
  const L = loopOf(look, id), i = chibiFrame(id, t);
  let whole = true;
  for (let k = 0; k < L.S.n; k++) if (!L.frames[k]) { whole = false; break; }
  return (whole ? L.frames[i] : L.frames[L.S.key]) || null;
}
