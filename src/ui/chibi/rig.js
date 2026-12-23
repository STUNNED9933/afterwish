// The chibi rig: one body, one face and one set of limbs for every hero in the stickers. A sticker (set.js) gives a
// pose for a moment t (0 to 1, a seamless loop); a look (looks.js) gives the hair, colours and clothes. All of it is
// SVG, written here by hand: no pictures are read.
//
// Two spaces: the BODY, its origin between the feet, up is minus (the head's middle is at -118, about 2.1 heads tall
// in all); and the HEAD, its origin the middle of the face (chin at 54, crown at -72, eyes at 12).
import G from './glyphs.js';

export const INK = '#2b1b2e';
const OW = 5.4; // the outline
export const TAU = Math.PI * 2;
export const sin = (t, k = 1, ph = 0) => Math.sin(TAU * (t * k + ph));
export const cos = (t, k = 1, ph = 0) => Math.cos(TAU * (t * k + ph));
export const lerp = (a, b, k) => a + (b - a) * k;
/** 0 to 1 and back, softly */
export const wave = (t, k = 1, ph = 0) => 0.5 - 0.5 * Math.cos(TAU * (t * k + ph));
/** a bounce: 0 on the floor, 1 at the top, quick off the floor */
export const hop = (t, k = 1, ph = 0) => Math.abs(Math.sin(Math.PI * (t * k + ph)));
/** t within a loop, shifted: 0 to 1 */
export const fr = (t) => ((t % 1) + 1) % 1;

const n = (v) => (typeof v === 'number' ? Math.round(v * 100) / 100 : v);
export const P = (d, fill = 'none', o = {}) => `<path d="${d}" fill="${fill}"${o.s === null ? '' : ` stroke="${o.s || INK}" stroke-width="${o.w ?? OW}" stroke-linejoin="round" stroke-linecap="round"`}${o.op != null ? ` opacity="${n(o.op)}"` : ''}${o.x || ''}/>`;
export const F = (d, fill, o = {}) => P(d, fill, { ...o, s: null }); // flat, no outline
export const Li = (d, col = INK, w = 4, o = {}) => P(d, 'none', { s: col, w, ...o });
export const El = (x, y, rx, ry, fill, o = {}) => `<ellipse cx="${n(x)}" cy="${n(y)}" rx="${n(rx)}" ry="${n(ry)}" fill="${fill}"${o.s === null ? '' : ` stroke="${o.s || INK}" stroke-width="${o.w ?? OW}"`}${o.op != null ? ` opacity="${n(o.op)}"` : ''}${o.r ? ` transform="rotate(${n(o.r)} ${n(x)} ${n(y)})"` : ''}/>`;
export const T = (inner, { x = 0, y = 0, r = 0, s = 1, sx = null, sy = null, ox = 0, oy = 0, op = null } = {}) => `<g transform="translate(${n(x + ox)} ${n(y + oy)}) rotate(${n(r)}) scale(${n(sx ?? s)} ${n(sy ?? s)}) translate(${n(-ox)} ${n(-oy)})"${op != null ? ` opacity="${n(op)}"` : ''}>${inner}</g>`;
let uid = 0;
/** each picture stands alone, so its clip names start again (from 1000: the clothes made once, as looks.js loads, have the names before) */
export const fresh = () => { uid = 1000; };
/** what `inner` draws, only inside the shape d */
export const clip = (d, inner) => { const id = 'c' + ++uid; return `<clipPath id="${id}"><path d="${d}"/></clipPath><g clip-path="url(#${id})">${inner}</g>`; };
/** a flat shape: its fill, a shade inside it (the shape moved by dx, dy leaves the rim dark), its outline on top */
export const shaded = (d, fill, shade, dx = -5, dy = -5, o = {}) => clip(d, F(d, shade || fill) + `<g transform="translate(${dx} ${dy})">${F(d, fill)}</g>` + (o.in || '')) + P(d, 'none', o);

/** a run of hair tufts: points in turn, each joined to the next by a curve that bulges b (a share of its length) */
export function tufts(pts, b = 0.18, close = false) {
  let d = '';
  for (let i = 0; i < pts.length; i++) {
    const [x, y, k = b] = pts[i];
    if (!i) { d += `M${n(x)},${n(y)}`; continue; }
    const [px, py] = pts[i - 1]; const dx = x - px, dy = y - py;
    d += ` Q${n((px + x) / 2 + dy * k)},${n((py + y) / 2 - dx * k)} ${n(x)},${n(y)}`;
  }
  return d + (close ? 'Z' : '');
}

// ---- lettering -----------------------------------------------------------------------------------------------------
/** short words, letter by letter (`each(i)` moves one: {y, r, s}); (x, y) is the middle of the word */
export function word(text, x, y, size, fill = '#ffd34d', { each = null, r = 0, w = 9, gap = 0, hi = null } = {}) {
  const k = size / G.cap; const ws = [...text].map((c) => (c === ' ' ? 200 : G.g[c].w) * k + gap); const all = ws.reduce((a, b) => a + b, 0);
  let at = -all / 2; let a = '', b = '';
  [...text].forEach((c, i) => {
    if (c !== ' ') {
      const m = each ? each(i) : {}; const cx = at + ws[i] / 2; const g = G.g[c];
      const t = `translate(${n(cx + (m.x || 0))} ${n((m.y || 0))}) rotate(${n(m.r || 0)}) scale(${n((m.s ?? 1))}) translate(${n(-ws[i] / 2)} ${n(size / 2)}) scale(${Math.round(k * 1e4) / 1e4} ${-Math.round(k * 1e4) / 1e4})`;
      a += `<path transform="${t}" d="${g.d}" fill="${INK}" stroke="${INK}" stroke-width="${n(w / k)}" stroke-linejoin="round"/>`;
      b += `<path transform="${t}" d="${g.d}" fill="${(hi && i % 2) ? hi : fill}"/>`;
    }
    at += ws[i];
  });
  return `<g transform="translate(${n(x)} ${n(y)}) rotate(${n(r)})">${a}${b}</g>`;
}

// ---- small things from the game's world ----------------------------------------------------------------------------
/** the wish-star: four points, the game's own mark */
export const wishStar = (x, y, s, fill = '#ffe27a', { r = 0, w = 4.5, op = null, ink = INK } = {}) => T(P('M0,-20 Q3.5,-4.5 16,0 Q3.5,4.5 0,20 Q-3.5,4.5 -16,0 Q-3.5,-4.5 0,-20Z', fill, { w: w / s, s: ink }) + F('M-1,-11 Q1,-3 7,-1 Q0,0 -1,-11Z', '#fff'), { x, y, s, r, op });
/** the same, no outline: a glint */
export const glint = (x, y, s, fill = '#fff6c8', o = {}) => T(F('M0,-20 Q2.5,-3 14,0 Q2.5,3 0,20 Q-2.5,3 -14,0 Q-2.5,-3 0,-20Z', fill), { x, y, s, ...o });
export const HEART = 'M0,17 C-26,0 -20,-20 -8,-18 C-3,-17.5 0,-13 0,-10 C0,-13 3,-17.5 8,-18 C20,-20 26,0 0,17Z';
export const heart = (x, y, s, fill = '#ff5a7d', { r = 0, w = 4.8, op = null } = {}) => T(clip(HEART, F(HEART, fill) + El(5, 13, 16, 9, '#e03a63', { s: null })) + El(-9, -9, 4, 2.8, '#fff', { s: null, r: -35 }) + P(HEART, 'none', { w: w / s }), { x, y, s, r, op });
export const drop = (x, y, s = 1, r = 0, fill = '#7fd0ff') => T(P('M0,-11 Q9,2 7,6 A7.5,7.5 0 0 1 -7,6 Q-9,2 0,-11Z', fill, { w: 3.4 / s }) + El(-2.4, 5, 1.8, 3, '#fff', { s: null }), { x, y, s, r });
export const puff = (x, y, s = 1, fill = '#ffffff', { op = null, w = 4, r = 0 } = {}) => T(P('M-14,8 C-24,8 -24,-6 -13,-6 C-12,-17 5,-18 8,-8 C20,-10 22,8 10,8Z', fill, { w: w / s }), { x, y, s, op, r });
/** the Wishkin, small: a round white spirit-bunny with a star on its brow (origin: its middle) */
export function wishkin(x, y, s = 1, { r = 0, eyes = 'dot', ear = 0 } = {}) {
  const e = (q) => T(P('M-6,0 C-10,-14 -8,-30 0,-31 C8,-30 9,-14 6,0Z', '#fffaf2', { w: 4 }) + F('M-2.6,-5 C-4.4,-14 -3,-23 0,-24 C3,-23 4,-14 2.6,-5Z', '#ffc2d2'), { x: q * 9, y: -13, r: q * (14 + ear) });
  const body = 'M0,-17 C20,-17 25,-2 23,9 C21,20 10,22 0,22 C-10,22 -21,20 -23,9 C-25,-2 -20,-17 0,-17Z';
  const ey = eyes === 'shut' ? Li('M-13,3 Q-9.5,6.5 -6,3', INK, 3) + Li('M6,3 Q9.5,6.5 13,3', INK, 3) : El(-9.5, 2.5, 3, 4, INK, { s: null }) + El(9.5, 2.5, 3, 4, INK, { s: null }) + El(-8.6, 1, 1.1, 1.3, '#fff', { s: null }) + El(10.4, 1, 1.1, 1.3, '#fff', { s: null });
  return T(e(-1) + e(1) + shaded(body, '#fffaf2', '#e4d9ec', -4, -5, { w: 4.4 }) + ey + El(-15, 9, 4, 2.6, '#ffb3c4', { s: null }) + El(15, 9, 4, 2.6, '#ffb3c4', { s: null }) + Li('M-3,8 Q-1.5,10.5 0,8 Q1.5,10.5 3,8', INK, 2.4) + glint(0, -9, 0.32, '#f5b93a'), { x, y, s, r });
}

// ---- the face ------------------------------------------------------------------------------------------------------
const EX = 26, EY = 12;
function eye(q, kind, L, { lx = 0, ly = 0, open = 1 } = {}, t = 0) {
  const at = (s) => T(s, { x: q * EX, y: EY, s: 1.12 });
  const lash = L.lash ? Li(`M${q * 12},-7 L${q * 17.5},-11.5`, INK, 4.2) : '';
  if (kind === 'open' && open < 0.3) kind = 'shut';
  switch (kind) {
    case 'open': case 'half': case 'teary': case 'angry': case 'soft': {
      const ry = 16 * open; const o = `M-12.5,0 C-12.5,${-ry * 1.25} 12.5,${-ry * 1.25} 12.5,0 C12.5,${ry * 1.2} -12.5,${ry * 1.2} -12.5,0Z`;
      let s = F(o, '#fff') + clip(o, F('M-14,-20 H14 V-8 Q0,-13 -14,-8Z', '#d9d3e6') + T(El(0, 0, 10, 13.5, L.eyeD, { s: null }) + El(0, 5.5, 7.6, 7.6, L.eye, { s: null }) + El(0, 0.5, 4.4, 6, '#1d1226', { s: null }), { x: lx, y: ly }));
      s += El(-3.6 + lx * 0.6, -6 + ly * 0.5, 4.5, 5, '#fff', { s: null }) + El(4.4 + lx * 0.6, 6 + ly * 0.5, 2.3, 2.3, '#fff', { s: null });
      if (kind === 'teary') s += El(1, 10.5 + sin(t, 2) * 0.7, 9.6, 4.4, '#bfe9ff', { s: null, op: 0.95 }) + El(-5, 9, 2.6, 1.8, '#fff', { s: null });
      if (kind === 'half') { s = clip('M-20,-3 H20 V24 H-20Z', s); s += Li('M-14,-3 H14', INK, 5.4); return at(s + (L.lash ? Li(`M${q * 13},-3 L${q * 18},-6`, INK, 4) : '')); }
      if (kind === 'angry') { s = clip(`M${-q * 20},-1 L${q * 20},-15 V24 H${-q * 20}Z`, s); s += Li(`M${-q * 13.5},0 L${q * 14.5},-11`, INK, 5.6); return at(s); }
      s += Li(`M-13.4,-2 C-12,${-ry * 1.12} 12,${-ry * 1.12} 13.4,-2`, INK, 5.4) + lash;
      return at(s);
    }
    case 'shut': return at(Li('M-12.5,0 Q0,10 12.5,0', INK, 5.2) + (L.lash ? Li(`M${q * 11},2 L${q * 16},5`, INK, 3.6) : ''));
    case 'happy': return at(Li('M-12.5,5 Q0,-13 12.5,5', INK, 5.8) + (L.lash ? Li(`M${q * 12},3.5 L${q * 17},0`, INK, 3.6) : ''));
    case 'squeeze': return at(Li(q < 0 ? 'M-11,-9 L9,0 L-11,9' : 'M11,-9 L-9,0 L11,9', INK, 5.8));
    case 'wide': return at(El(0, 0, 14, 17, '#fff', { w: 4.6 }) + El(lx, ly, 3.4, 4.2, INK, { s: null }));
    case 'star': return at(T(P('M0,-17 L5,-6 L17,-4.5 L8,3.5 L10.5,15.5 L0,9.5 L-10.5,15.5 L-8,3.5 L-17,-4.5 L-5,-6Z', '#ffd84a', { w: 4.4 }) + F('M0,-11 L3,-4 L-6,2 L-10,-2 L-3.5,-3.5Z', '#fff7cf'), { r: sin(t) * 7, s: 1.04 + 0.1 * sin(t, 2) }));
    case 'heart': return at(heart(0, 1, 0.86 + 0.09 * sin(t, 2), '#ff4f78', { w: 4.2 }));
    case 'dot': return at(El(0, 0, 4.6, 6, INK, { s: null }));
    default: return '';
  }
}
function brow(q, L, { a = 0, y = 0, on = true } = {}) { // a: + is cross, - is worried
  if (!on) return '';
  return T(Li('M-10,2 Q0,-4 10,1', L.brow || INK, L.lash ? 4.6 : 6.2), { x: q * (EX + 1), y: EY - 29 + y, r: q * -a, sx: q });
}
function mouth(kind, t) {
  const y = 38; const inside = '#8a2540', tongue = '#ff7f8f';
  const big = (d, tx = 0, ty = 9, trx = 9, try_ = 6, teeth = true) => clip(d, F(d, inside) + El(tx, ty, trx, try_, tongue, { s: null }) + (teeth ? F('M-30,-14 H30 V-3.5 H-30Z', '#fff') : '')) + P(d, 'none', { w: 4.6 });
  const g = {
    smile: () => Li('M-9,-2 Q0,7 9,-2', INK, 4.4),
    cat: () => Li('M-11,-2 Q-6,5 0,-1 Q6,5 11,-2', INK, 4.4),
    grin: () => big('M-15,-5 Q0,-1 15,-5 Q13,13 0,13 Q-13,13 -15,-5Z', 0, 12, 8, 5),
    laugh: () => big('M-19,-7 Q0,-3 19,-7 Q18,17 0,17 Q-18,17 -19,-7Z', 0, 15, 11, 7),
    smirk: () => Li('M-9,1 Q3,6 11,-5', INK, 4.6),
    flat: () => Li('M-8,1 H8', INK, 4.6),
    frown: () => Li('M-9,4 Q0,-6 9,4', INK, 4.6),
    pout: () => P('M-7,3 Q-6,-5 0,-2 Q6,-5 7,3 Q0,-1 -7,3Z', '#e8697c', { w: 4 }),
    wobble: () => Li(`M-13,2 Q-8,${-5 + sin(t, 3) * 1.5} -4,1 T4,1 T13,1`, INK, 4.6),
    wail: () => { const j = 1 + 0.12 * sin(t, 3); return T(big('M-17,8 Q-19,-8 0,-8 Q19,-8 17,8 Q8,3 0,7 Q-8,11 -17,8Z', 0, 7, 11, 5), { sy: j, sx: 2 - j }); },
    o: () => El(0, 3, 5.5, 6.5, inside, { w: 4.4 }),
    gasp: () => T(big('M0,-9 C14,-9 14,17 0,17 C-14,17 -14,-9 0,-9Z', 0, 14, 8, 6, false), { sy: 1 + 0.06 * sin(t, 2) }),
    teeth: () => P('M-15,-5 Q0,-9 15,-5 Q17,8 13,9 Q0,6 -13,9 Q-17,8 -15,-5Z', '#fff', { w: 4.6 }) + Li('M-14,2 L-9,-0.5 L-4.5,2.5 L0,-1 L4.5,2.5 L9,-0.5 L14,2', INK, 2.8),
    sleep: () => El(0, 2, 4.5 + wave(t) * 1.6, 3.8 + wave(t) * 1.8, inside, { w: 4.2 }),
    tongue: () => P('M2,1 Q3,13 9,12 Q14,10 10,-2Z', tongue, { w: 4 }) + Li('M-10,-2 Q1,6 12,-3', INK, 4.6),
  }[kind];
  return g ? T(g(), { x: 0, y }) : '';
}

// ---- the head ------------------------------------------------------------------------------------------------------
const FACE = 'M-55,-10 C-58,24 -42,53 0,55 C42,53 58,24 55,-10 C55,-44 34,-62 0,-62 C-34,-62 -55,-44 -55,-10Z';
function head(L, f, t, under = '', over = '') {
  // the features slide a little on the face as the head turns (fx, fy)
  const fx = f.fx || 0, fy = f.fy || 0;
  const H = L.hairOf(f.sway || 0, t);
  const skin = f.skin || L.skin, sh = f.skinD || L.skinD;
  let s = '';
  for (const q of [-1, 1]) if (!L.noEars) s += P(`M${q * 52},4 C${q * 66},-6 ${q * 70},16 ${q * 54},24Z`, skin, { w: 4.8 });
  s += clip(FACE, F(FACE, skin) + (f.pale ? F('M-70,-70 H70 V2 Q0,14 -70,2Z', f.pale) : '') + T(F(H.front, sh), { x: 0, y: 8 }) + F('M-60,30 C-40,58 40,58 60,30 V70 H-60Z M-60,20 C-46,52 46,52 60,20 C52,48 30,51 0,51 C-30,51 -52,48 -60,20Z', sh)) + P(FACE);
  const ch = f.blush ?? 1;
  let feat = '';
  if (ch) for (const q of [-1, 1]) feat += El(q * 40, 30, 9.5 * (ch > 1 ? 1.25 : 1), 5.8 * (ch > 1 ? 1.3 : 1), ch > 1 ? '#ff6f78' : L.blush || '#ff9c93', { s: null, op: ch > 1 ? 0.95 : 0.8 }) + (ch > 1 ? Li(`M${q * 40 - 5},33 l3,-6 M${q * 40 + 1},33 l3,-6`, '#e2485c', 2.2) : '');
  if (L.freckles) for (const q of [-1, 1]) feat += El(q * 36, 24, 1.6, 1.6, '#d98a62', { s: null }) + El(q * 42, 26, 1.6, 1.6, '#d98a62', { s: null }) + El(q * 32, 28, 1.6, 1.6, '#d98a62', { s: null });
  if (L.plaster) feat += T(P('M-9,-3.6 H9 A3.6,3.6 0 0 1 9,3.6 H-9 A3.6,3.6 0 0 1 -9,-3.6Z', '#f4d9a8', { w: 3 }), { x: 0, y: 24, r: -8, s: 0.78 });
  if (L.scar) feat += Li('M34,-6 L42,28 M32,10 L43,7', '#b5524a', 3);
  if (L.mark) feat += Li('M-46,20 l8,3 M-47,27 l8,1 M46,20 l-8,3 M47,27 l-8,1', L.mark, 3.4);
  feat += mouth(f.mouth || L.rest || 'smile', t);
  const e = f.eyes || 'open'; const [el, er] = Array.isArray(e) ? e : [e, e];
  const eo = { lx: f.lx || 0, ly: f.ly || 0, open: f.open ?? 1 };
  feat += eye(-1, el, L, eo, t) + eye(1, er, L, eo, t);
  const b = f.brow || {}; const [bl, br] = Array.isArray(b) ? b : [b, b];
  const brows = brow(-1, L, bl) + brow(1, L, br);
  s += T(H.front ? hairPiece(H.front, L, H.shine, 5, H.edge) + (H.lines || '') : '', { x: fx * 0.25, y: fy * 0.2 }) + T(H.locks || '', { x: fx * 0.15 });
  s += T(feat + (f.noBrow ? '' : brows) + (f.on || ''), { x: fx, y: fy });
  s += (H.over || '');
  return under + s + over;
}
/** a piece of hair: its colour, a shade along its lower edge, the soft band of light across it */
export function hairPiece(d, L, shine = 'M-52,-34 Q-30,-56 0,-54 Q30,-56 52,-34 Q30,-46 0,-44 Q-30,-46 -52,-34Z', w = OW, edge = null) {
  return clip(d, F(d, L.hairD) + T(F(d, L.hair), { x: 0, y: -7 }) + (shine ? F(shine, L.hairL) : '')) + P(edge || d, 'none', { w });
}

// ---- hands, arms and legs ------------------------------------------------------------------------------------------
function hand(x, y, r, kind, L, q, k = 1) {
  const c = L.glove || L.skin, d = L.glove ? L.gloveD || L.glove : L.skinD;
  const o = { w: 4.6 / k }, w4 = 4.2 / k;
  let s;
  switch (kind) {
    case 'open': { // a palm with four short fingers and a thumb
      const fing = [[-8.5, -9, -28], [-3, -12.5, -8], [3.2, -12.5, 10], [9, -9, 30]].map(([a, b, rr]) => T(P('M-3.6,4 V-6 A3.6,3.6 0 0 1 3.6,-6 V4Z', c, { w: w4 }), { x: a, y: b, r: rr })).join('');
      s = fing + T(P('M-3.8,4 V-5 A3.8,3.8 0 0 1 3.8,-5 V4Z', c, { w: w4 }), { x: -q * 11, y: 1, r: -q * 62 }) + El(0, 0, 11, 10.5, c, { s: null }) + Li('M-9.5,5 Q0,14 9.5,5', INK, w4) + El(0, 1, 6, 5, d, { s: null, op: 0.5 });
      break;
    }
    case 'thumb': s = P('M-5,-6 C-7,-15 -5,-21 0,-21 C6,-21 6,-13 5,-7Z', c, o) + P('M-11,-7 H9 Q13,-6 12,2 Q12,11 4,11 H-6 Q-12,11 -12,3Z', c, o) + Li('M2,-2 H11 M2,4 H10.5', INK, 3.4 / k); break;
    case 'point': s = P('M-4,-7 V-22 A4.4,4.4 0 0 1 4.8,-22 V-7Z', c, o) + P('M-11,-7 H9 Q13,-6 12,2 Q12,11 4,11 H-6 Q-12,11 -12,3Z', c, o) + Li('M-3,-1 V5 M3,-1 V5', INK, 3 / k); break;
    case 'none': s = ''; break;
    default: s = El(0, 0, 10.2, 9.8, c, o) + Li('M-3.5,3.5 Q1,6.5 5,2.5', INK, 2.8 / k);
  }
  return T(s, { x, y, r, s: k });
}
/** an arm from the shoulder to a hand: {x, y, bend, hand, r, front} */
function arm(q, a, L, part = '') {
  const sx = q * 21, sy = -56; const { x, y } = a; const b = (a.bend ?? 0.25) * -q; const mx = a.ex ?? (sx + x) / 2 + (y - sy) * b, my = a.ey ?? (sy + y) / 2 - (x - sx) * b; // (ex, ey): the elbow, when a pose needs it just so
  const HAND = (a.under || '') + hand(x, y, a.r ?? 0, a.hand || 'fist', L, q, a.s || 1); if (part === 'hand') return HAND;
  const dx = x - mx, dy = y - my, len = Math.hypot(dx, dy) || 1; const ux = dx / len, uy = dy / len;
  const d = `M${sx},${sy} Q${n(mx)},${n(my)} ${n(x - ux * 4)},${n(y - uy * 4)}`;
  const deg = (Math.atan2(uy, ux) * 180) / Math.PI;
  const cuff = L.cuff ? T(P('M-7,-9.5 H4 Q6.5,0 4,9.5 H-7 Q-4.5,0 -7,-9.5Z', L.cuff, { w: 4.4 }), { x: x - ux * 13, y: y - uy * 13, r: deg }) : '';
  return Li(d, INK, 20.5) + Li(d, L.sleeve, 11) + Li(d.replace(/^M[^ ]+/, `M${sx - q * 1},${sy + 3}`), L.sleeveD || L.sleeve, 3.4, { op: 0.8, x: ' transform="translate(0 3)"' }) + cuff + (part === 'arm' ? '' : HAND);
}
function leg(q, x, y, L, r = 0, len = 24) {
  const boot = 'M-9,-9 H9 C10,-3 14,0 14,6 Q14,10 9,10 H-9 Q-14,10 -14,6 C-14,0 -10,-3 -9,-9Z';
  return Li(`M${q * 11},-30 L${n(x)},${n(y - 14)}`, INK, 22) + Li(`M${q * 11},-30 L${n(x)},${n(y - 14)}`, L.pants, 12) + T(shaded(boot, L.boot, L.bootD, 0, -5, { w: 4.8 }) + (L.bootTrim ? Li('M-8,-7 H8', L.bootTrim, 3.6) : ''), { x, y: y - 10, r });
}
const legs = {
  stand: (L, p) => leg(-1, -14, p.fl || 0, L, 4) + leg(1, 14, p.frr || 0, L, -4),
  wide: (L, p) => leg(-1, -21, p.fl || 0, L, 6) + leg(1, 21, p.frr || 0, L, -6),
  run: (L) => leg(-1, -22, -8, L, 28) + leg(1, 20, 0, L, -6),
  jump: (L, p) => leg(-1, -22, -8 + (p.fl || 0), L, 32) + leg(1, 22, -8 + (p.frr || 0), L, -32),
  sit: (L) => { // sitting on the ground, the soles towards us
    const sole = (q) => T(P('M-12,10 C-15,-2 -10,-13 0,-13 C10,-13 15,-2 12,10 Q0,15 -12,10Z', L.boot, { w: 4.8 }) + P('M-6.5,6 C-8,-1 -5,-7 0,-7 C5,-7 8,-1 6.5,6 Q0,9 -6.5,6Z', L.bootD, { s: null }), { x: q * 25, y: -12, r: q * 14 });
    return Li('M-12,-22 L-24,-16 M12,-22 L24,-16', INK, 24) + Li('M-12,-22 L-24,-16 M12,-22 L24,-16', L.pants, 14) + sole(-1) + sole(1);
  },
  kneel: (L) => Li('M-13,-16 L-22,-8 M13,-16 L22,-8', INK, 25) + Li('M-13,-16 L-22,-8 M13,-16 L22,-8', L.pants, 15),
};

/**
 * The whole hero. pose: { x, y (the feet), sx, sy (squash), lean, legs, headR, headX, headY, face: {...}, L, R (arms),
 * sway, bodyBack, bodyFront (svg in body space, behind and before him), chest (over the body, under the head),
 * hold (over the head, under the front arms) }
 */
export function hero(L, pose, t) {
  const S = pose.scale || 1.06; const drop0 = pose.legs === 'sit' ? 10 : pose.legs === 'kneel' ? 14 : 0;
  const HY = -118 + (pose.headY || 0); const HX = pose.headX || 0;
  const f = { ...(pose.face || {}), sway: pose.sway || 0 };
  const H = L.hairOf(pose.sway || 0, t);
  const hx = (s) => T(s, { x: HX, y: HY, r: pose.headR || 0, oy: 40 });
  const O = L.outfit(pose, t);
  const lft = { x: -33, y: -30, ...(pose.L || {}) }, rgt = { x: 33, y: -30, ...(pose.R || {}) };
  let s = (pose.bodyBack || '') + (O.back || '') + (pose.hood ? '' : hx(H.back || '')) + (O.neckBack || '');
  s += (legs[pose.legs || 'stand'])(L, pose);
  if (!lft.front && lft.back) s += arm(-1, lft, L); if (!rgt.front && rgt.back) s += arm(1, rgt, L);
  s += O.torso;
  if (!lft.front && !lft.back) s += arm(-1, lft, L, lft.grip ? 'arm' : ''); if (!rgt.front && !rgt.back) s += arm(1, rgt, L, rgt.grip ? 'arm' : ''); // grip: the arm behind what is held, the hand over it
  s += (O.over || '') + (pose.chest || '');
  s += hx((H.mid || '') + head(L, f, t, '', pose.headOn || '')) + (pose.hood ? '' : hx(H.top || ''));
  s += (O.front || '') + (pose.hold || '');
  if (lft.front) s += arm(-1, lft, L); if (rgt.front) s += arm(1, rgt, L);
  if (lft.grip) s += arm(-1, lft, L, 'hand'); if (rgt.grip) s += arm(1, rgt, L, 'hand');
  s += (pose.bodyFront || '');
  return T(T(s, { y: drop0 }), { x: 128 + (pose.x || 0), y: 240 + (pose.y || 0), sx: S * (pose.sx || 1), sy: S * (pose.sy || 1), r: pose.lean || 0 });
}
