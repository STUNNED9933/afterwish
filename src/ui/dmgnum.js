// (2.13.1) Damage numbers, drawn. Ko Ko, 20 December 2026: "the default dmg numbers look too basic right now. The
// different colors are good, could have magic, physical and true dmg with different colors, but the font could be way
// better (think maplestory, with crits having different fonts also)".
//
// Each number is drawn on a small canvas from glyphs made once per style: a round, heavy face for hits (Lilita One), a
// slanted comic face for crits (Bangers), both from Google Fonts (SIL Open Font License, as the game's other fonts are);
// each glyph with a dark outer edge, a light inner edge, a top-to-bottom gradient and a gloss on its upper half, laid
// overlapping like a sticker strip. A crit carries a burst behind its first digit. The colour says the kind of damage:
// physical warm gold, magic violet-blue, true white-pink; each damage skin (sim/dmgskins.js) has its own colours for
// the three, and its own crit. Until the fonts have loaded, the plain text numbers (style.css .float.dmg) stand in.
const HIT_FONT = 'Lilita One', CRIT_FONT = 'Bangers';
const CHARS = '0123456789,.KMB';

/** Each skin: fills [top, bottom] by kind, the crit's fill, the edges, the burst. */
export const NUM_STYLES = {
  classic: { phys: ['#fff4c2', '#ff9420'], magic: ['#f1e6ff', '#8f5bff'], true: ['#ffffff', '#ff6fae'], crit: ['#fff27a', '#ff3a1e'], edge: '#3b1400', inner: '#fff8e8', burst: ['#ff5a1e', '#ffd23a'] },
  ember: { phys: ['#ffe39a', '#ff4a00'], magic: ['#ffd6f2', '#ff2d77'], true: ['#fff6e6', '#ffb070'], crit: ['#ffffff', '#ffb000'], edge: '#4a0b00', inner: '#ffd2a0', burst: ['#ff2a00', '#ffcf40'], glow: 'rgba(255,90,10,0.9)' },
  frost: { phys: ['#ffffff', '#7fd2ff'], magic: ['#f0eaff', '#7f9bff'], true: ['#ffffff', '#c8f4ff'], crit: ['#ffffff', '#3fb6ff'], edge: '#0b3660', inner: '#e8f8ff', burst: ['#7fdcff', '#ffffff'], glow: 'rgba(120,210,255,0.7)' },
  ink: { phys: ['#3a332c', '#0d0a08'], magic: ['#3a2c55', '#120a20'], true: ['#5a2030', '#1a0508'], crit: ['#e8262a', '#8a0a10'], edge: '#f7f0e2', inner: '#3a332c', burst: ['#e8262a', '#f7f0e2'], italic: true },
  candy: { phys: ['#ffd3ea', '#ff7cbc'], magic: ['#d9fff2', '#5fe0b8'], true: ['#fff9c8', '#ffd84a'], crit: ['#ffffff', '#ff5fa8'], edge: '#ffffff', inner: '#ffeef7', burst: ['#ff8fc8', '#fff4a8'], edge2: '#c2467e' },
  star: { phys: ['#fff0b0', '#d6a0ff'], magic: ['#e6f0ff', '#8a6cff'], true: ['#ffffff', '#ffb6f0'], crit: ['#fff6b0', '#ffb000'], edge: '#2a0f4a', inner: '#f0e2ff', burst: ['#a46cff', '#fff3a0'], glow: 'rgba(180,130,255,0.8)' },
  moon: { phys: ['#ffffff', '#b9d4ff'], magic: ['#f4f0ff', '#a9a4ff'], true: ['#ffffff', '#ffe6f4'], crit: ['#ffffff', '#9fd0ff'], edge: '#1a2a5c', inner: '#f4f9ff', burst: ['#6f9dff', '#ffffff'], glow: 'rgba(170,200,255,0.95)', mark: 'moon' },
  sakura: { phys: ['#ffffff', '#ff9ec4'], magic: ['#fdf0ff', '#d58cff'], true: ['#ffffff', '#ffd9a8'], crit: ['#fff3f8', '#ff4f8f'], edge: '#7a1440', inner: '#fff2f7', burst: ['#ff8fb8', '#ffe3ee'], glow: 'rgba(255,150,190,0.7)', mark: 'petal' },
  neon: { phys: ['#ffd9f4', '#ff3fc0'], magic: ['#d6fbff', '#19d8ff'], true: ['#ffffff', '#c9ff4a'], crit: ['#ffffe0', '#ffe600'], edge: '#12041e', inner: '#ffffff', burst: ['#ff2fb0', '#23e0ff'], glow: 'rgba(255,60,200,1)' },
  molten: { phys: ['#fff6c0', '#e79a12'], magic: ['#ffe9d0', '#d8662a'], true: ['#ffffff', '#ffd76a'], crit: ['#ffffff', '#ff8a00'], edge: '#231a16', inner: '#ffe9a0', burst: ['#ff7a00', '#fff2b0'], glow: 'rgba(255,170,40,0.95)', mark: 'crown' },
  pixel: { phys: ['#b9ff9a', '#2bd84a'], magic: ['#9ad8ff', '#2b7cff'], true: ['#ffffff', '#ff8af0'], crit: ['#ffff8a', '#ffb000'], edge: '#062a0a', inner: '#e8ffe0', burst: ['#ffe600', '#ffffff'], blocky: true },
};

let ready = false, asked = false, plain = false;
const atlases = new Map();
/** Start loading the faces (once); the numbers are drawn once they are here. */
export function numbersReady() {
  if (ready) return true;
  if (!asked && typeof document !== 'undefined' && document.fonts && document.fonts.load) {
    asked = true;
    Promise.all([document.fonts.load(`48px "${HIT_FONT}"`), document.fonts.load(`48px "${CRIT_FONT}"`)]).then((f) => { plain = !f.every((x) => x && x.length); ready = true; atlases.clear(); }, () => { plain = true; ready = true; atlases.clear(); }); // (2.72.0) `plain`: the faces could not be had (a network that blocks them): a heavy face every computer has, never no numbers
  }
  return ready;
}

/** One style's glyphs: { canvas, at: { ch: [x, w] }, h, pad }. */
function atlas(skin, kind, crit) {
  const key = skin + '|' + kind + '|' + (crit ? 1 : 0);
  if (atlases.has(key)) return atlases.get(key);
  const S = NUM_STYLES[skin] || NUM_STYLES.classic;
  const size = crit ? 60 : 50, pad = Math.ceil(size * 0.2);
  const face = S.blocky ? `700 ${size}px "Courier New", monospace` : plain ? `900 ${Math.round(size * 0.84)}px "Arial Black", Impact, sans-serif` : `${S.italic && !crit ? 'italic ' : ''}${size}px "${crit ? CRIT_FONT : HIT_FONT}"`;
  const m = document.createElement('canvas').getContext('2d');
  m.font = face;
  const ws = [...CHARS].map((ch) => Math.ceil(m.measureText(ch).width));
  const W = ws.reduce((a, w) => a + w + pad * 2, 0), H = Math.ceil(size * 1.25) + pad * 2;
  const cv = document.createElement('canvas');
  cv.width = W; cv.height = H;
  const g = cv.getContext('2d');
  g.font = face; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.miterLimit = 2;
  const fill = crit ? S.crit : S[kind] || S.phys;
  const at = {};
  let x = 0;
  [...CHARS].forEach((ch, i) => {
    const cx = x + pad, cy = H / 2 + size * 0.04;
    if (S.glow) { g.save(); g.shadowColor = S.glow; g.shadowBlur = size * 0.3; g.fillStyle = S.edge; g.fillText(ch, cx, cy); g.restore(); }
    g.strokeStyle = S.edge2 || S.edge; g.lineWidth = size * (S.blocky ? 0.16 : 0.24); g.strokeText(ch, cx, cy); // the outer edge
    if (S.edge2) { g.strokeStyle = S.edge; g.lineWidth = size * 0.14; g.strokeText(ch, cx, cy); }
    const gr = g.createLinearGradient(0, cy - size * 0.45, 0, cy + size * 0.45);
    gr.addColorStop(0, fill[0]); gr.addColorStop(0.55, fill[1]); gr.addColorStop(1, fill[1]);
    g.strokeStyle = S.inner; g.lineWidth = size * 0.07; g.strokeText(ch, cx, cy); // a light inner edge
    g.fillStyle = gr; g.fillText(ch, cx, cy);
    // a gloss on the upper half
    g.save(); g.beginPath(); g.rect(x, 0, ws[i] + pad * 2, cy - size * 0.05); g.clip();
    g.globalAlpha = S.blocky ? 0.15 : 0.32; g.fillStyle = '#ffffff'; g.fillText(ch, cx, cy); g.restore();
    at[ch] = [x, ws[i] + pad * 2];
    x += ws[i] + pad * 2;
  });
  const A = { canvas: cv, at, h: H, pad, size };
  atlases.set(key, A);
  return A;
}

/** (2.71.0) The crit's shape on the petal skins: a full moon, five blossom petals, or a crown. */
function mark(g, cx, cy, r, S) {
  g.save();
  const gr = g.createRadialGradient(cx, cy, r * 0.1, cx, cy, r);
  gr.addColorStop(0, S.burst[1]); gr.addColorStop(0.75, S.burst[0]); gr.addColorStop(1, S.burst[0]);
  g.fillStyle = gr; g.strokeStyle = S.edge; g.lineWidth = r * 0.09; g.lineJoin = 'round';
  if (S.mark === 'moon') { g.shadowColor = S.glow; g.shadowBlur = r * 0.4; g.beginPath(); g.arc(cx, cy, r * 0.82, 0, Math.PI * 2); g.fill(); g.shadowBlur = 0; g.globalAlpha = 0.18; g.fillStyle = S.edge; for (const [x, y, q] of [[-0.3, -0.2, 0.17], [0.25, 0.1, 0.12], [-0.05, 0.4, 0.14]]) { g.beginPath(); g.arc(cx + x * r, cy + y * r, q * r, 0, Math.PI * 2); g.fill(); } }
  else if (S.mark === 'petal') for (let i = 0; i < 5; i++) { g.save(); g.translate(cx, cy); g.rotate((i / 5) * Math.PI * 2); g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(-r * 0.55, -r * 0.35, -r * 0.35, -r * 0.95, -r * 0.08, -r * 0.92); g.lineTo(0, -r * 0.78); g.lineTo(r * 0.08, -r * 0.92); g.bezierCurveTo(r * 0.35, -r * 0.95, r * 0.55, -r * 0.35, 0, 0); g.closePath(); g.fill(); g.stroke(); g.restore(); }
  else { g.beginPath(); g.moveTo(cx - r * 0.85, cy + r * 0.6); [[-0.95, -0.45], [-0.45, 0.05], [0, -0.85], [0.45, 0.05], [0.95, -0.45], [0.85, 0.6]].forEach(([x, y]) => g.lineTo(cx + x * r, cy + y * r)); g.closePath(); g.fill(); g.stroke(); }
  g.restore();
}

/** A crit's burst: a spiky star behind the first digits. */
function burst(g, cx, cy, r, S) {
  if (S.mark) return mark(g, cx, cy, r, S); // (2.71.0) a shape of its own
  const n = 12;
  g.save();
  const gr = g.createRadialGradient(cx, cy, r * 0.1, cx, cy, r);
  gr.addColorStop(0, S.burst[1]); gr.addColorStop(0.6, S.burst[0]); gr.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = gr; g.beginPath();
  for (let i = 0; i < n * 2; i++) { const a = (i / (n * 2)) * Math.PI * 2 - Math.PI / 2, rr = i % 2 ? r * 0.45 : r; g.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); }
  g.closePath(); g.fill(); g.restore();
}

/**
 * A drawn number: a canvas (shown at `px` high), or null while the faces load. `kind` 'phys' | 'magic' | 'true'.
 */
export function drawNumber(text, { skin = 'classic', kind = 'phys', crit = false, px = 30 } = {}) {
  if (!numbersReady()) return null;
  const A = atlas(skin, kind, crit), S = NUM_STYLES[skin] || NUM_STYLES.classic;
  const chars = [...String(text)].filter((ch) => A.at[ch]);
  if (!chars.length) return null;
  const overlap = A.pad * 2 - A.size * (crit ? 0.1 : 0.07); // (the outer edges just touch: a strip, still readable)
  let W = 0;
  chars.forEach((ch, i) => { W += A.at[ch][1] - (i < chars.length - 1 ? overlap : 0); });
  const lead = crit ? A.size * 0.62 : 0;
  const cv = document.createElement('canvas');
  cv.width = Math.ceil(W + lead); cv.height = A.h;
  const g = cv.getContext('2d');
  if (crit) burst(g, A.size * 0.42, A.h / 2, A.size * 0.5, S); // (the burst before the digits, never under them)
  let x = lead;
  chars.forEach((ch) => { const [sx, sw] = A.at[ch]; g.drawImage(A.canvas, sx, 0, sw, A.h, x, 0, sw, A.h); x += sw - overlap; });
  cv.className = 'dmg-art';
  cv.style.height = px + 'px';
  if (crit) cv.style.transform = 'skewX(-8deg)';
  return cv;
}

/** (2.72.0) The same number painted straight onto a canvas, its middle at x, y and `px` high (ui/dmglines.js): no element, no copy. Returns its width. */
export function paintNumber(g, text, x, y, px, { skin = 'classic', kind = 'phys', crit = false } = {}) {
  if (!numbersReady()) return 0;
  const A = atlas(skin, kind, crit), S = NUM_STYLES[skin] || NUM_STYLES.classic, k = px / A.h, overlap = A.pad * 2 - A.size * (crit ? 0.1 : 0.07), lead = crit ? A.size * 0.62 : 0;
  let W = lead, n = 0;
  for (const ch of text) if (A.at[ch]) { W += A.at[ch][1] - overlap; n++; }
  if (!n) return 0;
  W += overlap;
  let at = x - (W * k) / 2;
  if (crit) { // the burst, kept as a picture (a gradient and a path for every line of a dozen was most of the cost)
    if (!A.burst) { const c = document.createElement('canvas'), s = Math.ceil(A.size * 1.1); c.width = c.height = s; burst(c.getContext('2d'), s / 2, s / 2, A.size * 0.5, S); A.burst = c; }
    const s = A.burst.width * k; g.drawImage(A.burst, at + A.size * 0.42 * k - s / 2, y - s / 2, s, s); at += lead * k;
  }
  for (const ch of text) { const c = A.at[ch]; if (!c) continue; g.drawImage(A.canvas, c[0], 0, c[1], A.h, at, y - (A.h * k) / 2, c[1] * k, px); at += (c[1] - overlap) * k; }
  return W * k;
}
