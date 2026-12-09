// (1.69) The fishing journal's pictures. Ko Ko: "Would like images of fishes to make it more immersive."
// Each fish is drawn here as a small illustration from a few numbers of its own (its colours, how long and how deep it
// is, what sets it apart), so every kind is itself and they all belong to one book. These stand in until painted
// pictures are made (assets/fish/<id>.webp replaces a drawing the day it exists: see fishPicture in main.js).
// [body, belly, fins, length (1 = ordinary), depth (1 = ordinary), what sets it apart]
const ART = {
  mossback: ['#4f7a3a', '#cfe0a8', '#6a9a4a', 0.8, 0.9, ''], brookdart: ['#7fb4d8', '#eef6fb', '#5a8fb8', 1.05, 0.62, 'stripe'],
  lanternfin: ['#c8862a', '#ffe2a0', '#ffc24a', 0.9, 1.0, 'glowfin'], greenwhisker: ['#2f4a2a', '#8fa878', '#3a5a34', 1.3, 1.05, 'whisker'],
  mudskip: ['#7a5a3a', '#d8c4a0', '#8a6a44', 0.75, 0.85, 'bigeye'], reedeel: ['#6a7a3a', '#c8d09a', '#55662e', 1.5, 0.3, 'eel'],
  sporegill: ['#7a4aa8', '#d8b8f0', '#9a6ad0', 0.85, 1.0, 'spots:#5af0e0'], gloomcarp: ['#3a2a52', '#7a6a98', '#4a3866', 1.15, 1.2, 'paleeye'],
  cinderling: ['#3a3634', '#8a8078', '#4a4440', 0.7, 0.9, 'spots:#ff8a2a'], sootscale: ['#1e1c1c', '#4a4644', '#2a2828', 0.95, 1.0, 'scales'],
  embertail: ['#7a1e1a', '#d86a4a', '#ff7a1a', 0.95, 0.95, 'glowtail'], obsidianpike: ['#14121a', '#4a4658', '#24202c', 1.5, 0.5, 'pike'],
  rimeling: ['#bfe6f6', '#f4fcff', '#d8f2fb', 0.7, 0.8, 'clear'], snowperch: ['#dfeaf2', '#ffffff', '#9fc4e0', 0.95, 1.25, 'stripe'],
  frostfin: ['#7fa8d0', '#e8f4ff', '#cfeeff', 0.95, 1.0, 'spiky'], glaciergar: ['#8fb8d8', '#e4f2fb', '#6a98bc', 1.6, 0.48, 'pike'],
  sandloach: ['#c8a870', '#f0e2c0', '#b0905a', 0.85, 0.6, 'spots:#8a6a3a'], sunscale: ['#f0b820', '#fff0a8', '#ffd24a', 0.9, 1.05, 'scales'],
  miragefish: ['#cfe0e8', '#ffffff', '#e8d8f8', 0.95, 0.95, 'double'], dunesturgeon: ['#b89868', '#e8d8b0', '#9a7c50', 1.6, 0.62, 'plates'],
  glimmer: ['#ffe9a8', '#ffffff', '#fff6d0', 0.65, 0.85, 'glow'], nightminnow: ['#1a2452', '#5a6aa8', '#28347a', 0.8, 0.8, 'onestar'],
  cometail: ['#3a3a8a', '#9aa0e8', '#ffffff', 0.95, 0.8, 'comet'], starlitkoi: ['#1c2a6a', '#3a4a9a', '#ffc84a', 1.15, 1.15, 'stars'],
  // (1.70) the one-map fish
  dapplefin: ['#6a8a3a', '#e0e8b0', '#8aa84a', 1.0, 0.95, 'spots:#f0f0c0'], spitgudgeon: ['#5a6a3a', '#b8c890', '#6a7a44', 0.8, 0.8, 'bigeye'],
  ashjack: ['#6a6a70', '#b8b8c0', '#4a4a52', 1.15, 0.8, 'stripe'], wardenbream: ['#8a7a5a', '#e0d4b0', '#a8904a', 1.05, 1.3, 'scales'],
  passchar: ['#5a8ab8', '#ffd0c0', '#ff9a8a', 1.1, 0.85, 'spots:#ffffff'], scarback: ['#a8743a', '#e8cc98', '#8a5a2a', 1.05, 1.0, 'plates'],
  capguppy: ['#8a5ab0', '#e8d0f8', '#ff8ae8', 0.65, 0.9, 'glowfin'], stormfin: ['#4a5a8a', '#c8d4f0', '#ffe27a', 1.0, 0.9, 'spiky'],
  magmagill: ['#3a1a14', '#ff7a2a', '#ff5a14', 0.95, 1.0, 'spots:#ffb04a glowtail'], haloray: ['#2a3a8a', '#9ab0f0', '#fff6d0', 1.25, 1.1, 'onestar glow'],
  shardfin: ['#6ad0e0', '#e8fbff', '#c8f4ff', 0.95, 0.9, 'spiky clear'], asterperch: ['#3a4a9a', '#b8c0f0', '#ffd24a', 0.95, 1.15, 'stars'],
  wishfin: ['#ff9a2a', '#ffe9a8', '#ffd24a', 1.1, 1.0, 'ribbon'], starcarp: ['#0e0c1a', '#2a2440', '#ff5a4a', 1.5, 1.25, 'stars glow'],
};
let uid = 0;
/** An SVG picture of this kind of fish (a string), 240 by 140. */
export function fishSvg(id) {
  const A = ART[id] || ART.mossback, [body, belly, fin, L, D, mark] = A, n = ++uid;
  const cx = 118, cy = 72, rx = 52 * L, ry = 24 * D, x0 = cx - rx, x1 = cx + rx; // nose at x0, tail root at x1
  const has = (m) => mark.includes(m);
  const spot = (mark.match(/spots:(#[0-9a-f]{6})/) || [])[1];
  let out = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 140" class="fish-art"><defs>
<linearGradient id="fw${n}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#12365a"/><stop offset="1" stop-color="#050f1e"/></linearGradient>
<linearGradient id="fb${n}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${body}"/><stop offset="0.55" stop-color="${body}"/><stop offset="1" stop-color="${belly}"/></linearGradient>
<radialGradient id="fg${n}"><stop offset="0" stop-color="${fin}" stop-opacity="0.75"/><stop offset="1" stop-color="${fin}" stop-opacity="0"/></radialGradient></defs>
<rect width="240" height="140" fill="url(#fw${n})"/><path d="M30 0L70 0L40 140L10 140ZM120 0L150 0L135 140L112 140Z" fill="#ffffff" opacity="0.04"/>`;
  for (const [bx, by, br] of [[24, 30, 2.2], [31, 18, 1.4], [208, 44, 1.8], [214, 28, 1.1]]) out += `<circle cx="${bx}" cy="${by}" r="${br}" fill="none" stroke="#cfe8ff" stroke-opacity="0.35"/>`;
  if (has('glow')) out += `<ellipse cx="${cx}" cy="${cy}" rx="${rx * 1.6}" ry="${ry * 2.4}" fill="url(#fg${n})"/>`;
  if (has('double')) out += `<path d="${shape(cx + 9, cy - 5, rx, ry)}" fill="${belly}" opacity="0.22"/>`;
  if (has('eel')) {
    out += `<path d="M${x0} ${cy}C${cx - 30} ${cy - 30} ${cx - 5} ${cy + 30} ${cx + 25} ${cy}S${x1 + 5} ${cy - 22} ${x1 + 22} ${cy + 4}" fill="none" stroke="url(#fb${n})" stroke-width="${ry * 2}" stroke-linecap="round"/><path d="M${x0 + 12} ${cy - 3}C${cx - 24} ${cy - 30} ${cx - 2} ${cy + 26} ${cx + 25} ${cy - 3}" fill="none" stroke="${fin}" stroke-width="2" stroke-dasharray="5 6" opacity="0.7"/>`;
  } else {
    // the tail, the fins behind the body, then the body over them
    const tw = has('ribbon') || has('comet') ? 58 : 26 * Math.sqrt(D), th = ry * (has('ribbon') ? 1.9 : 1.25);
    out += has('ribbon') || has('comet')
      ? `<path d="M${x1 - 6} ${cy}C${x1 + 20} ${cy - th} ${x1 + 44} ${cy - th * 0.2} ${x1 + tw} ${cy - th * 0.9}C${x1 + 40} ${cy} ${x1 + 46} ${cy + th * 0.3} ${x1 + tw - 4} ${cy + th}C${x1 + 30} ${cy + th * 0.5} ${x1 + 14} ${cy + th * 0.7} ${x1 - 6} ${cy}Z" fill="${fin}" opacity="${has('comet') ? 0.95 : 0.85}"/>`
      : `<path d="M${x1 - 8} ${cy}L${x1 + tw} ${cy - th}Q${x1 + tw * 0.55} ${cy} ${x1 + tw} ${cy + th}Z" fill="${fin}"/>`;
    if (has('glowtail') || has('comet')) out += `<circle cx="${x1 + tw * 0.6}" cy="${cy}" r="${th * 1.5}" fill="url(#fg${n})"/>`;
    const spiky = has('spiky') || has('pike');
    out += `<path d="M${cx - rx * 0.25} ${cy - ry * 0.85}${spiky ? `L${cx - rx * 0.1} ${cy - ry * 1.75}L${cx + rx * 0.08} ${cy - ry * 1.1}L${cx + rx * 0.2} ${cy - ry * 1.65}L${cx + rx * 0.36} ${cy - ry * 1.0}L${cx + rx * 0.5} ${cy - ry * 1.4}` : `Q${cx} ${cy - ry * (has('ribbon') ? 2.5 : 1.9)} ${cx + rx * 0.5} ${cy - ry * 1.25}`}L${cx + rx * 0.55} ${cy - ry * 0.6}Z" fill="${fin}" opacity="0.9"/>`;
    out += `<path d="M${cx + rx * 0.15} ${cy + ry * 0.8}Q${cx + rx * 0.3} ${cy + ry * 1.7} ${cx + rx * 0.55} ${cy + ry * 1.2}L${cx + rx * 0.5} ${cy + ry * 0.6}Z" fill="${fin}" opacity="0.8"/>`;
    if (has('glowfin')) out += `<circle cx="${cx + rx * 0.1}" cy="${cy - ry * 1.3}" r="${ry * 1.2}" fill="url(#fg${n})"/>`;
    out += `<path d="${shape(cx, cy, rx, ry, has('pike'))}" fill="url(#fb${n})"${has('clear') ? ' opacity="0.6"' : ''}/>`;
    out += `<path d="${shape(cx, cy, rx, ry, has('pike'))}" fill="none" stroke="#000" stroke-opacity="0.35" stroke-width="1.2"/>`;
    if (has('scales') || has('plates')) for (let i = 0; i < 9; i++) for (let j = -1; j <= 1; j++) out += `<path d="M${cx - rx * 0.45 + i * rx * 0.14} ${cy + j * ry * 0.38 - 4}q5 4 0 8" fill="none" stroke="${has('plates') ? '#3a2e1c' : '#fff'}" stroke-opacity="${has('plates') ? 0.5 : 0.28}" stroke-width="${has('plates') ? 2 : 1}"/>`;
    if (has('stripe')) out += `<path d="M${x0 + rx * 0.5} ${cy - 2}H${x1 - 10}" stroke="#16202c" stroke-opacity="0.6" stroke-width="2.4" stroke-linecap="round"/>`;
    if (spot) for (let i = 0; i < 7; i++) out += `<circle cx="${cx - rx * 0.35 + ((i * 37) % 60) / 60 * rx * 1.1}" cy="${cy - ry * 0.45 + ((i * 23) % 40) / 40 * ry * 0.8}" r="${1.6 + (i % 3)}" fill="${spot}"/>`;
    if (has('stars')) for (let i = 0; i < 14; i++) out += `<circle cx="${cx - rx * 0.55 + ((i * 41) % 90) / 90 * rx * 1.4}" cy="${cy - ry * 0.6 + ((i * 29) % 50) / 50 * ry * 1.1}" r="${0.7 + (i % 3) * 0.5}" fill="#fff"/>`;
    if (has('onestar')) out += `<path d="M${cx} ${cy - 6}l1.6 4.4 4.4 1.6-4.4 1.6-1.6 4.4-1.6-4.4-4.4-1.6 4.4-1.6z" fill="#fff"/>`;
    if (has('whisker')) out += `<path d="M${x0 + 6} ${cy + 4}q-16 6-22 20M${x0 + 8} ${cy + 7}q-8 12-6 26M${x0 + 5} ${cy}q-18-4-26 4" fill="none" stroke="${belly}" stroke-width="1.6" stroke-linecap="round"/>`;
    out += `<path d="M${x0 + rx * 0.42} ${cy - ry * 0.55}q7 ${ry * 0.6} 0 ${ry * 1.15}" fill="none" stroke="#000" stroke-opacity="0.3" stroke-width="1.4"/><path d="M${x0 + rx * 0.5} ${cy + 2}q10 2 15 10q-10 2-15-10z" fill="${fin}" opacity="0.85"/>`;
  }
  const er = has('bigeye') ? 5.2 : 3.4, ex = x0 + (has('eel') ? 9 : rx * 0.24), ey = cy - (has('eel') ? 2 : ry * 0.22);
  out += `<circle cx="${ex}" cy="${ey}" r="${er}" fill="${has('paleeye') ? '#d8d8e8' : '#fffbe8'}"/><circle cx="${ex - 0.6}" cy="${ey}" r="${er * 0.55}" fill="${has('paleeye') ? '#b8b8cc' : '#0c0c14'}"/><circle cx="${ex - 1.4}" cy="${ey - 1.2}" r="${er * 0.2}" fill="#fff"/>`;
  return out + '</svg>';
}
/** A fish's outline: nose at the left, narrowing to the tail root (a pike's nose is long and flat). */
function shape(cx, cy, rx, ry, pike = false) {
  const x0 = cx - rx, x1 = cx + rx;
  return pike
    ? `M${x0 - 10} ${cy + 1}L${x0 + rx * 0.5} ${cy - ry}Q${cx + rx * 0.4} ${cy - ry * 1.15} ${x1} ${cy - ry * 0.3}L${x1} ${cy + ry * 0.3}Q${cx + rx * 0.4} ${cy + ry * 1.15} ${x0 + rx * 0.5} ${cy + ry}Z`
    : `M${x0} ${cy}C${x0 + rx * 0.3} ${cy - ry * 1.25} ${cx + rx * 0.35} ${cy - ry * 1.3} ${x1} ${cy - ry * 0.28}L${x1} ${cy + ry * 0.28}C${cx + rx * 0.35} ${cy + ry * 1.3} ${x0 + rx * 0.3} ${cy + ry * 1.25} ${x0} ${cy}Z`;
}
