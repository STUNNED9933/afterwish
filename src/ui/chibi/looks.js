// The cast: each class's hero as the game paints them (assets/portraits/class), small. A look is its colours, its hair
// (paths in the head's space, `sw` swings what hangs) and its clothes (the body's space). Shapes are shared; what makes
// each one themself is the hair, one thing they wear, and their colours.
import { INK, P, F, Li, El, T, clip, shaded, tufts, hairPiece, wishStar } from './rig.js';

// ---- hair ----------------------------------------------------------------------------------------------------------
// fringes: the crown's edge first, then the points of the fringe back along the brow
const CROWN = 'M-63,16 C-72,-30 -52,-74 0,-74 C52,-74 72,-30 63,16';
const fringe = (pts, b = 0.16) => { const edge = tufts([[63, 16], ...pts, [-63, 16]], b); return { front: CROWN + edge.replace(/^M[^ ]+/, '') + 'Z', edge }; };
const FR = {
  messy: fringe([[52, -12], [44, 3], [30, -20], [20, -1], [6, -25], [-8, 0], [-22, -22], [-36, 4], [-50, -14]]),
  tousled: fringe([[54, -16], [40, -2], [26, -26], [8, -6], [2, -28], [-20, 2], [-30, -20], [-46, 6], [-54, -10]]),
  part: fringe([[56, -6], [46, -14], [16, -46], [6, -22], [2, -44], [-22, -12], [-46, -2], [-56, -2]], 0.2),
  sweep: fringe([[57, -4], [44, -22], [22, -40], [2, -8], [-6, -22], [-30, 2], [-40, -10], [-52, 8]], 0.2),
  bob: fringe([[56, 0], [48, -10], [34, -4], [24, -18], [8, -4], [-4, -20], [-20, -3], [-34, -16], [-48, 0], [-56, -4]], 0.12),
  curtain: fringe([[58, 2], [50, -6], [30, -30], [4, -48], [-30, -30], [-50, -6], [-58, 2]], 0.14),
  swept: fringe([[54, -22], [36, -38], [16, -34], [-6, -40], [-14, -18], [-28, -34], [-44, -10], [-54, -18]], 0.16),
};
const BACK = {
  spiky: tufts([[-52, 38], [-72, 30, 0.1], [-65, 14], [-81, 0, 0.14], [-70, -16], [-79, -38, 0.14], [-60, -50], [-54, -73, 0.12], [-34, -70], [-18, -87, 0.12], [0, -75], [20, -85, 0.12], [34, -70], [55, -71, 0.12], [60, -50], [79, -36, 0.14], [70, -14], [81, 4, 0.14], [65, 16], [72, 32, 0.1], [52, 38]], 0.14, true),
  shag: tufts([[-48, 36], [-70, 36, 0.12], [-65, 20], [-79, 12, 0.14], [-70, -4], [-76, -24, 0.14], [-62, -46], [-62, -66, 0.12], [-34, -74], [-24, -88, 0.12], [4, -80], [30, -83, 0.12], [44, -68], [66, -58, 0.12], [68, -28], [79, -14, 0.14], [70, 4], [78, 20, 0.14], [64, 22], [70, 38, 0.12], [48, 36]], 0.13, true),
  neat: tufts([[-46, 44], [-72, 26, 0.16], [-74, -30, 0.14], [-40, -76, 0.2], [0, -84, 0.12], [40, -76, 0.12], [74, -30, 0.2], [72, 26, 0.14], [46, 44, 0.16]], 0.1, true),
  bob: tufts([[-40, 54], [-62, 52, 0.1], [-80, 30, 0.2], [-74, -34, 0.12], [-38, -78, 0.18], [0, -85, 0.1], [38, -78, 0.1], [74, -34, 0.18], [80, 30, 0.12], [62, 52, 0.2], [40, 54, 0.1]], 0.1, true),
};
/** long hair falling behind the body to y = len, its ends swinging */
const longBack = (len, sw, wide = 78, wild = false) => tufts([[-68, -30], [-wide, len * 0.4, -0.1], [-wide + 4 + sw * 0.7, len * 0.8, -0.08], [-wide + 26 + sw, len, 0.1], [-34 + sw, len - 14, wild ? 0.3 : 0.1], [-16 + sw, len + 4, 0.1], [0 + sw, len - 12, 0.1], [18 + sw, len + 4, 0.1], [36 + sw, len - 14, 0.1], [wide - 26 + sw, len, 0.1], [wide - 4 + sw * 0.7, len * 0.8, 0.1], [wide, len * 0.4, -0.08], [68, -30, -0.1]], 0.1, true);
/** a tail of hair from (x, y), its tip off by (dx, dy) */
const tail = (x, y, dx, dy, w) => `M${x - w * 0.4},${y - w * 0.3} C${x + dx * 0.25 + w * 0.5},${y - w * 1.2} ${x + dx * 1.1 + w * 0.6},${y + dy * 0.3} ${x + dx},${y + dy} C${x + dx * 0.85},${y + dy * 0.86} ${x + dx * 0.72},${y + dy * 0.9} ${x + dx * 0.62},${y + dy * 0.98} C${x + dx * 0.62},${y + dy * 0.6} ${x + dx * 0.4},${y + dy * 0.2} ${x},${y + w * 0.6}Z`;
/** a braid: links hanging from (x, y) towards (dx, dy) */
function braid(L, x, y, dx, dy, k = 5, size = 12, tie = '#f2c860') {
  let s = ''; const at = (i) => { const u = i / k; return [x + dx * u + Math.sin(u * 3) * 5 * Math.sign(dx || 1), y + dy * u]; };
  const [ex, ey] = at(k); s += T(P('M-6,-3 Q-9,10 0,17 Q9,10 6,-3Z', L.hair, { w: 4.6 }), { x: ex, y: ey, r: -dx * 0.3 });
  for (let i = k - 1; i >= 0; i--) { const [bx, by] = at(i); const z = size * (1 - i * 0.07); s += T(shaded(`M0,${-z * 0.8} C${z * 1.1},${-z * 0.9} ${z * 1.05},${z * 0.5} 0,${z * 0.95} C${-z * 1.05},${z * 0.5} ${-z * 1.1},${-z * 0.9} 0,${-z * 0.8}Z`, L.hair, L.hairD, -2, -3, { w: 4.6 }) + Li(`M0,${-z * 0.6} Q${i % 2 ? 4 : -4},0 0,${z * 0.5}`, L.hairD, 2.4), { x: bx, y: by, r: i % 2 ? 14 : -14 }); }
  return s + T(P('M-7,-3.5 H7 V3.5 H-7Z', tie, { w: 3.8 }), { x: ex, y: ey - 4, r: -dx * 0.3 });
}
// behind the head: the hair's own colour above, darker where it falls behind the neck (one silhouette with the fringe)
const back = (L, d, split = 6) => clip(d, F(d, L.hairB || L.hairD) + F(`M-140,-140 H140 V${split} Q110,${split + 14} 78,${split - 2} Q0,${split + 20} -78,${split - 2} Q-110,${split + 14} -140,${split}Z`, L.hair)) + P(d);
const lock = (L, q, len = 34, w = 11, sw = 0) => hairPiece(`M${q * 63},-14 C${q * 72},4 ${q * 70},${len * 0.6} ${q * 60 + sw * 0.5},${len} C${q * 55},${len * 0.6} ${q * (62 - w)},8 ${q * 53},-10Z`, L, null, 4.8);
/** a few strokes where the hair parts and falls */
const strands = (L, k) => Li(['M-6,-70 Q-14,-60 -14,-50 M20,-68 Q30,-60 32,-50 M-40,-58 Q-50,-46 -52,-34 M56,-46 Q62,-34 62,-22', 'M-10,-72 Q-30,-62 -38,-46 M-4,-72 Q22,-64 32,-48 M-56,-40 Q-62,-28 -62,-14 M56,-38 Q62,-26 61,-12', 'M12,-72 Q-18,-66 -36,-44 M18,-72 Q34,-62 42,-44 M-56,-42 Q-64,-26 -63,-10'][k], L.hairD, 3.6);
/** two or three loose hairs on the crown */
const ahoge = (L, x = 4, r = 0) => T(P('M-5,4 C-6,-12 4,-20 16,-18 C8,-14 7,-6 6,4Z', L.hair, { w: 4.8 }), { x, y: -73, r });

// ---- clothes -------------------------------------------------------------------------------------------------------
const TORSO = 'M-20,-70 C-27,-58 -26,-44 -31,-21 Q0,-11 31,-21 C26,-44 27,-58 20,-70Z';
const LONG = 'M-20,-70 C-27,-58 -27,-44 -37,-13 Q-18,-6 0,-9 Q18,-6 37,-13 C27,-44 27,-58 20,-70Z';
const belt = (c, buckle = '#f2c860', y = -36) => P(`M-29,${y} Q0,${y + 8} 29,${y} L30,${y + 8} Q0,${y + 16} -30,${y + 8}Z`, c, { w: 4 }) + P(`M-6,${y + 2.5} H6 V${y + 14} H-6Z`, buckle, { w: 3.6 });
const plate = (L, q, c = '#c9d2e0', d = '#8e9ab2', trim = null) => T(shaded('M-15,8 C-17,-9 -4,-15 6,-12 C15,-9 17,2 14,9 Q0,3 -15,8Z', c, d, q * -2, -4, { w: 4.8 }) + (trim ? Li('M-12,5 Q0,0 12,5', trim, 3) : '') + F('M-7,-5 Q-2,-10 4,-9 Q-2,-6 -5,-1Z', '#fff'), { x: q * 24, y: -58, r: q * 14, sx: q });
const scarf = (c, d, sw = 0, tailSide = 1) => ({
  back: T(P(`M0,-64 C${tailSide * 22},-66 ${tailSide * 46},${-60 + sw * 0.5} ${tailSide * 62},${-44 + sw} L${tailSide * 54},${-34 + sw} L${tailSide * 60},${-24 + sw} C${tailSide * 40},${-34 + sw * 0.6} ${tailSide * 20},-46 0,-48Z`, d, { w: 5 })),
  neck: shaded('M-29,-66 C-32,-52 -18,-46 0,-46 C18,-46 32,-52 29,-66 C14,-58 -14,-58 -29,-66Z', c, d, 0, -5, { w: 5 }) + Li('M-14,-54 Q0,-50 12,-53', d, 3),
});
const cape = (c, d, sw = 0, len = -8) => shaded(tufts([[-20, -68], [-44 + sw * 0.4, len, 0.06], [-24 + sw * 0.6, len - 5, -0.1], [0 + sw * 0.6, len + 2, -0.1], [24 + sw * 0.6, len - 5, -0.1], [44 + sw * 0.4, len, -0.1], [20, -68, 0.06]], 0.1, true), d, d, 0, 0) + '';
const fold = (c) => Li('M-14,-30 Q-17,-22 -18,-17 M14,-30 Q17,-22 18,-17', c, 3);

const OUTFIT = {
  /** a tunic, a belt, a shoulder plate or two */
  tunic: (L) => (p) => {
    const sw = (p.sway || 0); const sc = L.scarf ? scarf(L.scarf, L.scarfD, sw, L.scarfSide || 1) : null;
    let torso = shaded(TORSO, L.top, L.topD, -4, -4, { in: (L.chest || '') + fold(L.topD) }) + belt(L.belt, L.buckle);
    return { back: (L.cape ? cape(L.cape, L.capeD || L.cape, sw) : '') + (sc ? sc.back : ''), torso, over: (L.plates || []).map((q) => plate(L, q, L.plate, L.plateD, L.plateT)).join('') + (sc ? sc.neck : '') + (L.collar || '') };
  },
  /** a long coat, open over a shirt */
  coat: (L) => (p) => {
    const sw = (p.sway || 0); const sc = L.scarf ? scarf(L.scarf, L.scarfD, sw, L.scarfSide || 1) : null;
    const shirt = F('M-9,-72 L9,-72 L7,-38 L12,-4 H-12 L-7,-38Z', L.shirt) + F('M0,-72 L9,-72 L7,-38 L12,-4 H2Z', L.shirtD || L.shirt);
    const trim = Li('M-9,-70 L-7,-38 L-13,-6 M9,-70 L7,-38 L13,-6', INK, 7.5) + Li('M-9,-70 L-7,-38 L-13,-6 M9,-70 L7,-38 L13,-6', L.trim, 3.6);
    let torso = shaded(LONG, L.top, L.topD, -4, -3, { in: shirt + trim + Li('M-38,-15 Q-18,-8 0,-11 Q18,-8 38,-15', L.trim, 4) }) + (L.belt ? belt(L.belt, L.buckle, -39) : '');
    return { back: (L.cape ? cape(L.cape, L.capeD || L.cape, sw) : '') + (sc ? sc.back : ''), torso, over: (L.plates || []).map((q) => plate(L, q, L.plate, L.plateD, L.plateT)).join('') + (sc ? sc.neck : L.ruff ? P('M-11,-68 Q-13,-54 -5,-55 Q0,-46 5,-55 Q13,-54 11,-68Z', L.ruff, { w: 4 }) + (L.gem ? P('M0,-60 l5,5 l-5,6 l-5,-6Z', L.gem, { w: 3.4 }) : '') : '') + (L.collar || '') };
  },
};
const hoodDown = (c, d) => shaded('M-36,-72 C-46,-52 -24,-42 0,-43 C24,-42 46,-52 36,-72 C16,-60 -16,-60 -36,-72Z', c, d, 0, -6, { w: 5 });
const fur = (c, d) => shaded(tufts([[-36, -74], [-48, -62, 0.3], [-40, -52, 0.3], [-26, -46, 0.3], [-12, -42, 0.3], [0, -46, 0.3], [12, -42, 0.3], [26, -46, 0.3], [40, -52, 0.3], [48, -62, 0.3], [36, -74, 0.3]].reverse(), 0.3, true), c, d, 0, -5, { w: 5 });

// ---- what they wear on their heads ----------------------------------------------------------------------------------
const gem = (x, y, c, k = 1) => T(P('M0,-9 L7,0 L0,10 L-7,0Z', c, { w: 4 / k }) + F('M0,-6 L4,-0.5 L-3,0Z', '#fff'), { x, y, s: k });
const leaf = (x, y, r, c = '#7ecb6a', d = '#3f8a49', k = 1) => T(P('M0,0 C4,-14 20,-20 30,-14 C28,-2 14,6 0,0Z', c, { w: 4.4 / k }) + Li('M3,-1 L20,-10', d, 2.8), { x, y, r, s: k });
const hoodUp = (c, d) => ({
  back: shaded('M0,-98 C34,-100 84,-66 84,-4 C84,30 66,56 40,62 H-40 C-66,56 -84,30 -84,-4 C-84,-66 -34,-100 0,-98Z', d, d, 0, 0),
  rim: `<g fill-rule="evenodd">${F('M0,-98 C34,-100 84,-66 84,-4 C84,30 66,56 40,62 C58,40 64,16 61,-6 C58,-42 34,-62 0,-62 C-34,-62 -58,-42 -61,-6 C-64,16 -58,40 -40,62 C-66,56 -84,30 -84,-4 C-84,-66 -34,-100 0,-98Z', c)}</g>` + F('M70,-34 C82,0 78,40 44,60 C64,36 70,6 62,-24Z', d) + P('M0,-98 C34,-100 84,-66 84,-4 C84,30 66,56 40,62 C58,40 64,16 61,-6 C58,-42 34,-62 0,-62 C-34,-62 -58,-42 -61,-6 C-64,16 -58,40 -40,62 C-66,56 -84,30 -84,-4 C-84,-66 -34,-100 0,-98Z') + Li('M-8,-88 Q0,-80 0,-68', d, 4),
});
const tricorn = (c, d, trim, plume) => P('M34,-86 C52,-122 92,-116 96,-84 C88,-94 76,-90 72,-78 C62,-88 48,-84 44,-70Z', plume, { w: 5 }) + Li('M44,-80 Q62,-104 84,-100', '#fff', 3, { op: 0.55 })
  + shaded('M-44,-62 C-42,-96 -16,-104 0,-104 C16,-104 42,-96 44,-62Z', c, d, -4, -4) + shaded('M-88,-52 C-78,-78 -36,-66 0,-82 C36,-66 78,-78 88,-52 C58,-42 30,-46 0,-46 C-30,-46 -58,-42 -88,-52Z', c, d, 0, -6) + Li('M-78,-56 C-66,-68 -34,-60 0,-73 C34,-60 66,-68 78,-56', trim, 4.4);
const antlers = (c) => [-1, 1].map((q) => T(Li('M0,0 C6,-14 8,-24 26,-34 M8,-15 C4,-24 6,-30 4,-38 M17,-28 C26,-26 32,-26 40,-20', INK, 13) + Li('M0,0 C6,-14 8,-24 26,-34 M8,-15 C4,-24 6,-30 4,-38 M17,-28 C26,-26 32,-26 40,-20', c, 5.6), { x: q * 26, y: -66, sx: q, sy: 0.92 })).join('');
const headband = (c, d, sw) => P('M-61,-14 Q0,-46 61,-14 L62,-3 Q0,-35 -62,-3Z', c, { w: 4.6 });

const SKIN = { fair: { skin: '#ffe3cd', skinD: '#f3b99c', blush: '#ff9a94' }, warm: { skin: '#fbd3ae', skinD: '#e6a37c', blush: '#fb8d7e' }, pale: { skin: '#ffece2', skinD: '#eebfb8', blush: '#ffa3aa' }, tan: { skin: '#eeb98c', skinD: '#cf8a62', blush: '#ee7f6a' } };

/** a look: colours in, functions bound to it */
function look(o) {
  const L = { ...SKIN[o.tone || 'fair'], ...o };
  L.hairOf = (sw, t) => o.hair_(L, sw, t);
  L.outfit = OUTFIT[o.wear || 'tunic'](L);
  return L;
}

export const LOOKS = {
  // the Warrior: brown hair every way, steel on one shoulder, a red scarf over teal, a plaster on his nose
  warrior: look({
    name: 'Warrior', weapon: 'sword', tone: 'warm', hair: '#8a5530', hairD: '#5e3523', hairL: '#c98a50', hairB: '#6b3d26', hairDD: '#4b2a1f', brow: '#4b2a1f', eye: '#e59a3c', eyeD: '#7a3f1c', plaster: true,
    top: '#2f9c93', topD: '#1f6d6f', belt: '#6b4230', scarf: '#e2473f', scarfD: '#a92b35', plates: [-1, 1], plate: '#d3dbe8', plateD: '#94a0b8', sleeve: '#4a5468', sleeveD: '#363d50', cuff: '#d3dbe8', glove: '#8d9bb8', gloveD: '#66738f', pants: '#4b4358', boot: '#aab4c8', bootD: '#78839c',
    hair_: (L, sw, t) => ({ back: back(L, BACK.spiky), ...FR.messy, lines: strands(L, 0), top: '' }),
  }),
  // the Rogue: black hair, a charcoal hood thrown back, a grin that knows something
  rogue: look({
    name: 'Rogue', rest: 'smirk', weapon: 'dagger', tone: 'fair', hair: '#4f4969', hairD: '#353050', hairL: '#8c84b0', hairB: '#3b3553', hairDD: '#262136', brow: '#262136', eye: '#a98ae8', eyeD: '#4b3585',
    top: '#6d6790', topD: '#4d4869', belt: '#3a2c38', buckle: '#d9dce8', sleeve: '#5c567a', sleeveD: '#443f5e', cuff: '#9a6fe0', pants: '#3f3a4e', boot: '#4f4860', bootD: '#383246', cape: '#4a4560', capeD: '#4a4560',
    chest: Li('M-24,-66 L22,-26', '#8b6648', 7), collar: hoodDown('#6a6484', '#4a4560'),
    hair_: (L, sw) => ({ back: back(L, BACK.shag), ...FR.tousled, lines: strands(L, 1), over: P('M-58,22 a4,4 0 1 0 0.1,0Z', '#f0f3fa', { w: 3 }), top: '' }),
  }),
  // the Archer: red hair in a braid over her shoulder, a leaf in it, a green hood, freckles
  archer: look({
    name: 'Archer', weapon: 'bow', tone: 'fair', lash: true, freckles: true, hair: '#e0683a', hairD: '#ab3f2a', hairL: '#ffa56a', hairB: '#bb4a2c', hairDD: '#8a3024', brow: '#8a3024', eye: '#6cc06a', eyeD: '#2a6a4a',
    top: '#8a6242', topD: '#66452f', belt: '#4d3226', sleeve: '#f6ecd6', sleeveD: '#d8c5a4', cuff: '#7a4e34', pants: '#5b5144', boot: '#7a4e34', bootD: '#573524', cape: '#3f7d49', capeD: '#3f7d49', cloak: '#56a05c', cloakD: '#3a7446',
    chest: Li('M-18,-68 L-4,-40 M-18,-54 L6,-56', '#f2d9a0', 3), collar: hoodDown('#56a05c', '#3a7446'),
    hair_: (L, sw) => ({ back: back(L, BACK.neat), ...FR.sweep, lines: strands(L, 1), locks: lock(L, 1, 34, 11, sw) + lock(L, -1, 24, 10, sw), top: braid(L, 56, 34, 6 + sw * 1.2, 60, 5, 13) + T(P('M0,0 C4,-14 20,-20 30,-14 C28,-2 14,6 0,0Z', '#7ecb6a', { w: 4.4 }) + Li('M3,-1 L20,-10', '#3f8a49', 2.8), { x: 34, y: -46, r: 8 + sw * 0.5 }) }),
  }),
  // the Mage: silver hair in a high tail, a wish-star pin, a blue coat edged in gold
  mage: look({
    name: 'Mage', weapon: 'staff', tone: 'pale', lash: true, hair: '#dfe6f6', hairD: '#a9b4d8', hairL: '#ffffff', hairB: '#b9c4e4', hairDD: '#93a0c8', brow: '#7884ac', eye: '#4fa8f0', eyeD: '#1f4fa0',
    wear: 'coat', top: '#3566c8', topD: '#23479a', trim: '#f2c860', shirt: '#ffffff', shirtD: '#dbe2f2', ruff: '#ffffff', gem: '#5ac8ff', belt: '#5a4038', sleeve: '#3566c8', sleeveD: '#23479a', cuff: '#f2c860', pants: '#3a3f5c', boot: '#6a4a3c', bootD: '#4b3329',
    hair_: (L, sw) => ({ back: shaded(tail(26, -62, 54 + sw * 1.2, 122, 26), L.hair, L.hairD, 4, -4) + back(L, BACK.neat), ...FR.part, lines: strands(L, 2), locks: lock(L, 1, 46, 12, sw) + lock(L, -1, 46, 12, sw), top: wishStar(38, -54, 0.86, '#ffd84a', { r: 14 }) }),
  }),

  // ---- the Warrior's three ----
  // the Berserker: wild dark red hair, a scar, bare arms, black and a red sash
  berserker: look({
    name: 'Berserker', weapon: 'greatsword', tone: 'tan', scar: true, hair: '#b5303a', hairD: '#7a1d30', hairL: '#f0685c', hairB: '#8a2234', hairDD: '#5e1628', brow: '#5a1526', eye: '#ff7a3c', eyeD: '#99201f',
    top: '#4a4356', topD: '#332d40', belt: '#c8323c', buckle: '#d9a441', sleeve: '#eeb98c', sleeveD: '#cf8a62', cuff: '#3d3546', pants: '#3f3a4e', boot: '#5a4a50', bootD: '#3d3138', wc: '#8d8aa0', wd: '#c8323c', wg: '#c8323c', cloak: '#b5303a', cloakD: '#7a1d30',
    chest: Li('M20,-68 L-24,-24', '#c8323c', 7),
    hair_: (L, sw) => ({ back: back(L, tufts([[-58, 48], [-76, 60, 0.12], [-74, 40], [-92, 32, 0.14], [-76, 12], [-90, -14, 0.14], [-68, -34], [-74, -62, 0.12], [-44, -66], [-30, -90, 0.12], [-4, -76], [16, -92, 0.12], [32, -72], [60, -74, 0.12], [64, -46], [88, -36, 0.14], [75, -8], [92, 14, 0.14], [74, 28], [84, 54, 0.12], [58, 48], [40, 74 + sw * 0.2, 0.1], [26, 60], [0, 76, 0.1], [-26, 60], [-42, 74, 0.1]], 0.14, true), 24), ...FR.messy, lines: strands(L, 0) }),
  }),
  // the Bulwark: gold hair braided round her head, white steel edged in gold, a great shield
  bulwark: look({
    name: 'Bulwark', weapon: 'shield', tone: 'fair', lash: true, hair: '#f0c765', hairD: '#c78f3c', hairL: '#fff0b0', hairB: '#d9a64c', hairDD: '#b07c34', brow: '#a8742e', eye: '#5aa8e8', eyeD: '#28589c',
    top: '#eef1f8', topD: '#b9c2d6', belt: '#4a6aa8', plates: [-1, 1], plate: '#ffffff', plateD: '#b4bed4', plateT: '#f2c04a', sleeve: '#6f7f9f', sleeveD: '#55637f', cuff: '#f2c04a', glove: '#d8dfec', gloveD: '#a4afc6', pants: '#4d5a7a', boot: '#d8dfec', bootD: '#98a4be', bootTrim: '#f2c04a', cloak: '#5a7fc4', cloakD: '#41609c',
    chest: P('M0,-64 L10,-52 L0,-38 L-10,-52Z', '#f2c04a', { w: 3.6 }), collar: P('M-20,-70 Q0,-56 20,-70 L22,-58 Q0,-46 -22,-58Z', '#ffffff', { w: 4.6 }),
    hair_: (L, sw) => ({ back: back(L, BACK.neat), ...FR.curtain, locks: lock(L, 1, 36, 11, sw) + lock(L, -1, 36, 11, sw), top: [-3, -2, -1, 0, 1, 2, 3].map((i) => T(shaded('M-11,4 C-13,-10 9,-14 12,-2 C13,9 -8,13 -11,4Z', L.hair, L.hairD, -2, -3, { w: 4.4 }) + Li('M-5,2 Q0,-6 7,-3', L.hairD, 2.4), { x: i * 19.5, y: -71 + i * i * 3.7, r: i * 15 })).join('') }),
  }),
  // the Samurai: black hair tied high, a white haori over navy
  samurai: look({
    name: 'Samurai', fit: 0.92, weapon: 'katana', rest: 'flat', tone: 'fair', hair: '#3f4260', hairD: '#282a42', hairL: '#7d86b4', hairB: '#2f3150', hairDD: '#20223a', brow: '#20223a', eye: '#6a86d8', eyeD: '#2c3a78',
    wear: 'coat', top: '#f4f6fc', topD: '#c3cbe0', trim: '#4a5cae', shirt: '#36427e', shirtD: '#283264', belt: '#5a6cc4', buckle: '#e8edf8', sleeve: '#f4f6fc', sleeveD: '#c3cbe0', cuff: '#4a5cae', pants: '#36427e', boot: '#4b4a66', bootD: '#33324a', cloak: '#4a5cae', cloakD: '#36427e',
    hair_: (L, sw) => ({ back: shaded(tufts([[4, -70], [-8, -92, 0.3], [18, -99, 0.3], [48 + sw, -88, 0.24], [80 + sw * 1.4, -44, 0.2], [62 + sw, -58, 0.1], [60 + sw, -36, 0.1], [40, -62, 0.1], [24, -66]], 0.2, true), L.hair, L.hairD, 3, -4) + back(L, BACK.shag), ...FR.part, lines: strands(L, 2), locks: lock(L, 1, 40, 9, sw) + lock(L, -1, 40, 9, sw), top: T(P('M-12,-5 Q0,1 13,-5 L12,6 Q0,12 -11,6Z', '#5a6cc4', { w: 4.4 }), { x: 14, y: -74, r: 10 }) }),
  }),

  // ---- the Rogue's three ----
  // the Assassin: the hood up, violet eyes, a long scarf
  assassin: look({
    name: 'Assassin', fit: 0.91, rest: 'smirk', weapon: 'dagger', tone: 'pale', hair: '#443c5e', hairD: '#2c2642', hairL: '#7a6ea6', hairB: '#352e4c', hairDD: '#241f38', brow: '#241f38', eye: '#c27dff', eyeD: '#5f249e', noEars: true,
    top: '#544a72', topD: '#3a3252', belt: '#a43a5c', buckle: '#d9dce8', scarf: '#8250cc', scarfD: '#5c3399', sleeve: '#4c4368', sleeveD: '#383052', cuff: '#8250cc', pants: '#383350', boot: '#4a4262', bootD: '#332c48', wg: '#c0325c', cloak: '#6a5a96', cloakD: '#4a3e70',
    hair_: (L, sw) => { const H = hoodUp('#6a5e90', '#463c66'); return { back: H.back, ...FR.tousled, top: H.rim }; },
  }),
  // the Shadowdancer: a silver bob, one thin plait, violet and black
  shadowdancer: look({
    name: 'Shadowdancer', weapon: 'dagger', tone: 'pale', lash: true, hair: '#d9d6f2', hairD: '#a59cd0', hairL: '#ffffff', hairB: '#b4acdc', hairDD: '#8f86c0', brow: '#8076b0', eye: '#8f7aff', eyeD: '#43319c',
    top: '#4d3f86', topD: '#352a62', belt: '#9a6ff0', buckle: '#f0e6ff', sleeve: '#4d3f86', sleeveD: '#352a62', cuff: '#9a6ff0', pants: '#3a3258', boot: '#4b3f78', bootD: '#33295a', wg: '#9a6ff0', cloak: '#6b56b8', cloakD: '#4d3f86', scarf: '#6b56b8', scarfD: '#4a3a88', scarfSide: -1,
    hair_: (L, sw) => ({ back: back(L, BACK.bob, 20), ...FR.bob, lines: strands(L, 1), locks: lock(L, 1, 44, 13, sw * 0.6) + lock(L, -1, 44, 13, sw * 0.6), top: braid(L, 66, 42, 10 + sw * 1.4, 48, 5, 8, '#9a6ff0') + gem(50, -34, '#9a6ff0', 0.9) }),
  }),
  // the Corsair: a tricorn with a teal plume, black curls, a teal coat
  corsair: look({
    name: 'Corsair', fit: 0.88, rest: 'smirk', weapon: 'pistol', tone: 'warm', lash: true, hair: '#4a3f52', hairD: '#30283a', hairL: '#8a7690', hairB: '#382f42', hairDD: '#282030', brow: '#282030', eye: '#e0a044', eyeD: '#7c4418',
    wear: 'coat', top: '#1f8f8c', topD: '#14625f', trim: '#f2c860', shirt: '#ffffff', shirtD: '#dfe0ea', ruff: '#ffffff', belt: '#d2404a', sleeve: '#1f8f8c', sleeveD: '#14625f', cuff: '#f2c860', pants: '#54404a', boot: '#6b4838', bootD: '#4a3028',
    hair_: (L, sw) => ({ back: back(L, longBack(88, sw * 0.8, 80, true), 24), ...FR.sweep, locks: lock(L, 1, 54, 13, sw) + lock(L, -1, 54, 13, sw), over: P('M-60,24 a6,6 0 1 0 0.1,0Z', '#f2c860', { w: 3.4 }), top: T(tricorn('#5a4a58', '#3f3340', '#f2c860', '#3cc0b4'), { sx: 0.95, sy: 0.84, y: -2 }) }),
  }),

  // ---- the Archer's three ----
  // the Sharpshooter: a red plait tied high, scale on one shoulder
  sharpshooter: look({
    name: 'Sharpshooter', weapon: 'bow', tone: 'warm', lash: true, hair: '#cc3b44', hairD: '#8e2336', hairL: '#ff8a7a', hairB: '#a52b3c', hairDD: '#701a2c', brow: '#701a2c', eye: '#ff9a3c', eyeD: '#a03a18',
    top: '#c23440', topD: '#8a2034', belt: '#4d3226', plates: [1], plate: '#e8643c', plateD: '#a8362c', plateT: '#f2c860', sleeve: '#fbd3ae', sleeveD: '#e6a37c', cuff: '#a8303c', pants: '#54343c', boot: '#7c3a34', bootD: '#562428', wc: '#d2453c', wg: '#ffb03a', cloak: '#c23440', cloakD: '#8a2034',
    collar: P('M-20,-70 Q0,-56 20,-70 L22,-57 Q0,-46 -22,-57Z', '#c23440', { w: 4.6 }) + Li('M-17,-59 Q0,-50 17,-59', '#f2c860', 3),
    hair_: (L, sw) => ({ back: braid(L, 34, -72, 50 + sw * 1.2, 104, 7, 15) + back(L, BACK.neat), ...FR.tousled, lines: strands(L, 2), locks: lock(L, 1, 34, 9, sw) + lock(L, -1, 34, 9, sw), top: P('M14,-84 Q30,-92 42,-78 L34,-66 Q26,-76 12,-74Z', '#f2c860', { w: 4.4 }), over: P('M59,24 l5,9 l-5,8 l-5,-8Z', '#ffb03a', { w: 3.2 }) }),
  }),
  // the Windrunner: hair the green of a pale sea, a long white scarf the wind has hold of
  windrunner: look({
    name: 'Windrunner', weapon: 'bow', tone: 'fair', hair: '#9cc9b4', hairD: '#6a9a8c', hairL: '#dcf4e4', hairB: '#7bab9a', hairDD: '#588678', brow: '#4e7a6e', eye: '#4fc4b0', eyeD: '#1f6e70',
    top: '#f4f8f6', topD: '#c2d6d4', belt: '#7a9aa0', buckle: '#e8f4f0', scarf: '#ffffff', scarfD: '#c4dcdc', sleeve: '#ffe3cd', sleeveD: '#f3b99c', cuff: '#d8c49a', pants: '#dfe8e6', boot: '#8aa4a4', bootD: '#64807f', wc: '#e6f2ea', wg: '#4fc4b0', cloak: '#6cc0b0', cloakD: '#4a9488',
    chest: Li('M-22,-66 L14,-24', '#5ab4b8', 6),
    hair_: (L, sw) => ({ back: back(L, tufts([[-48, 38], [-68, 34, 0.1], [-64, 16], [-78, 8, 0.14], [-70, -10], [-72, -40, 0.14], [-52, -60], [-34, -80, 0.12], [-14, -74], [14, -92, 0.12], [22, -76], [56, -88, 0.12], [50, -64], [84, -58, 0.12], [68, -36], [90, -18, 0.12], [70, -4], [84, 18, 0.12], [64, 20], [70, 36, 0.12], [48, 38]], 0.13, true)), ...FR.swept, lines: strands(L, 2) }),
  }),
  // the Grovekeeper: long brown hair with leaves in it, small antlers of green light
  grovekeeper: look({
    name: 'Grovekeeper', fit: 0.88, weapon: 'bow', tone: 'warm', lash: true, hair: '#8a6244', hairD: '#5f4030', hairL: '#c39a68', hairB: '#6e4a34', hairDD: '#4d3326', brow: '#4d3326', eye: '#8ed05a', eyeD: '#3a7434',
    top: '#5c8a48', topD: '#406434', belt: '#6b4a30', buckle: '#b8e07a', sleeve: '#6f9c56', sleeveD: '#4c7440', cuff: '#7a5638', pants: '#5b5040', boot: '#7a5638', bootD: '#563a26', cape: '#3f6b3c', capeD: '#3f6b3c', wc: '#8a6a44', wg: '#a8f070',
    chest: Li('M-9,-66 L0,-46 L9,-66', '#b8e07a', 3.4), collar: leaf(-20, -56, 150, '#8ed05a', '#4c8a3c', 0.9) + leaf(20, -56, -10, '#8ed05a', '#4c8a3c', 0.9),
    hair_: (L, sw) => ({ back: back(L, longBack(92, sw * 0.8, 80, true), 26), ...FR.curtain, lines: strands(L, 1), locks: lock(L, 1, 58, 13, sw) + lock(L, -1, 58, 13, sw), top: antlers('#b6f47e') + leaf(30, -58, 4, '#8ed05a', '#4c8a3c', 0.95) + leaf(-32, -58, -112, '#8ed05a', '#4c8a3c', 0.95) + El(0, -66, 6.5, 6.5, '#fff2c0', { w: 4 }) }),
  }),

  // ---- the Mage's three ----
  // the Pyromancer: long pale hair with a red tie, a red coat, embers
  pyromancer: look({
    name: 'Pyromancer', weapon: 'staff', tone: 'pale', lash: true, hair: '#f3ead9', hairD: '#d2ae98', hairL: '#ffffff', hairB: '#dcbfa8', hairDD: '#bb937e', brow: '#a87c68', eye: '#ff6a3c', eyeD: '#a01f1c',
    wear: 'coat', top: '#d23a34', topD: '#94222c', trim: '#f2c04a', shirt: '#4a2c38', shirtD: '#38202c', belt: '#4a2c38', sleeve: '#d23a34', sleeveD: '#94222c', cuff: '#f2c04a', pants: '#4a2c38', boot: '#5c3238', bootD: '#3f2028', wg: '#ff8a2e', wgd: '#e0402a',
    collar: P('M-22,-72 Q-26,-54 -10,-54 L0,-62 L10,-54 Q26,-54 22,-72 Q0,-60 -22,-72Z', '#94222c', { w: 4.6 }) + gem(0, -52, '#ff8a2e', 0.8),
    hair_: (L, sw) => ({ back: back(L, longBack(100, sw, 80), 30), ...FR.part, lines: strands(L, 2), locks: lock(L, 1, 56, 12, sw) + lock(L, -1, 56, 12, sw), top: T(P('M0,12 C-16,12 -15,-3 -7,-9 Q-7,-2 -3,-3 Q-6,-16 3,-25 Q3,-12 9,-9 C17,0 14,12 0,12Z', '#ff7a35', { w: 4.6 }) + F('M0,9 C-8,9 -8,1 -2,-4 Q0,1 2,-7 C10,1 8,9 0,9Z', '#ffd84a'), { x: 40, y: -56, r: 18 }) }),
  }),
  // the Frostbinder: hair of ice blue, white fur at his collar
  frostbinder: look({
    name: 'Frostbinder', weapon: 'sword', tone: 'pale', hair: '#a9dcfa', hairD: '#6fa8dc', hairL: '#f2fcff', hairB: '#84bce8', hairDD: '#5a90c8', brow: '#4c7cb4', eye: '#5ac0ff', eyeD: '#2360b4',
    wear: 'coat', top: '#f2f7ff', topD: '#b8cbe8', trim: '#6aa6e8', shirt: '#2f4f94', shirtD: '#243e78', belt: '#2f4f94', buckle: '#dff2ff', sleeve: '#f2f7ff', sleeveD: '#b8cbe8', cuff: '#6aa6e8', glove: '#dbe8fb', gloveD: '#a9c0e2', pants: '#2f4272', boot: '#3c5a98', bootD: '#2a4274', wc: '#d6f4ff', wd: '#6cc0f4', wg: '#6cc0f4', collar: fur('#ffffff', '#c8d8f0'), cloak: '#7ab4ec', cloakD: '#5288c8',
    hair_: (L, sw) => ({ back: back(L, BACK.spiky), ...FR.tousled, lines: strands(L, 0) }),
  }),
  // the Mender and her three (stand-ins until they are drawn: docs/design/mender.md)
  mender: look({
    name: 'Mender', weapon: 'staff', tone: 'fair', lash: true, hair: '#c89a5a', hairD: '#8a6236', hairL: '#f0cf94', hairB: '#8a6236', hairDD: '#8a6236', brow: '#8a6236', eye: '#3a9a88', eyeD: '#c4b494',
    wear: 'coat', top: '#f0e6d2', topD: '#c4b494', trim: '#3a9a88', shirt: '#f4ead8', shirtD: '#d8c8ac', belt: '#c4b494', buckle: '#3a9a88', sleeve: '#f0e6d2', sleeveD: '#c4b494', cuff: '#3a9a88', pants: '#6a5648', boot: '#7a5a44', bootD: '#58402f', wg: '#ffe0a0', wgd: '#c4b494',
    hair_: (L, sw) => ({ back: back(L, longBack(88, sw, 74), 26), ...FR.curtain, lines: strands(L, 1), locks: lock(L, 1, 46, 11, sw) + lock(L, -1, 46, 11, sw) }),
  }),
  whalesinger: look({
    name: 'Whalesinger', weapon: 'staff', tone: 'fair', lash: true, hair: '#dfe8f0', hairD: '#9ab0c4', hairL: '#ffffff', hairB: '#9ab0c4', hairDD: '#9ab0c4', brow: '#9ab0c4', eye: '#3aa8d8', eyeD: '#1c5474',
    wear: 'coat', top: '#2f7ea8', topD: '#1c5474', trim: '#d8f4ff', shirt: '#f4ead8', shirtD: '#d8c8ac', belt: '#1c5474', buckle: '#d8f4ff', sleeve: '#2f7ea8', sleeveD: '#1c5474', cuff: '#d8f4ff', pants: '#6a5648', boot: '#7a5a44', bootD: '#58402f', wg: '#8ae8ff', wgd: '#1c5474',
    hair_: (L, sw) => ({ back: back(L, longBack(88, sw, 74), 26), ...FR.curtain, lines: strands(L, 1), locks: lock(L, 1, 46, 11, sw) + lock(L, -1, 46, 11, sw) }),
  }),
  soulstitcher: look({
    name: 'Soulstitcher', weapon: 'staff', tone: 'fair', lash: true, hair: '#5a3a3a', hairD: '#3a2224', hairL: '#a07068', hairB: '#3a2224', hairDD: '#3a2224', brow: '#3a2224', eye: '#d0405e', eyeD: '#74203a',
    wear: 'coat', top: '#b03a54', topD: '#74203a', trim: '#f4e4d8', shirt: '#f4ead8', shirtD: '#d8c8ac', belt: '#74203a', buckle: '#f4e4d8', sleeve: '#b03a54', sleeveD: '#74203a', cuff: '#f4e4d8', pants: '#6a5648', boot: '#7a5a44', bootD: '#58402f', wg: '#ff8aa4', wgd: '#74203a',
    hair_: (L, sw) => ({ back: back(L, longBack(88, sw, 74), 26), ...FR.curtain, lines: strands(L, 1), locks: lock(L, 1, 46, 11, sw) + lock(L, -1, 46, 11, sw) }),
  }),
  dawnwing: look({
    name: 'Dawnwing', weapon: 'staff', tone: 'fair', lash: true, hair: '#f4d080', hairD: '#c0903c', hairL: '#fff4cc', hairB: '#c0903c', hairDD: '#c0903c', brow: '#c0903c', eye: '#e09020', eyeD: '#d0b880',
    wear: 'coat', top: '#f4ecd8', topD: '#d0b880', trim: '#e8a030', shirt: '#f4ead8', shirtD: '#d8c8ac', belt: '#d0b880', buckle: '#e8a030', sleeve: '#f4ecd8', sleeveD: '#d0b880', cuff: '#e8a030', pants: '#6a5648', boot: '#7a5a44', bootD: '#58402f', wg: '#ffe08a', wgd: '#d0b880',
    hair_: (L, sw) => ({ back: back(L, longBack(88, sw, 74), 26), ...FR.curtain, lines: strands(L, 1), locks: lock(L, 1, 46, 11, sw) + lock(L, -1, 46, 11, sw) }),
  }),
  // the Ley Mage: a dark plait, a violet stone on her brow
  leymage: look({
    name: 'Ley Mage', weapon: 'staff', tone: 'fair', lash: true, hair: '#5a4678', hairD: '#3c2e56', hairL: '#a184d0', hairB: '#453562', hairDD: '#30244a', brow: '#30244a', eye: '#d07aff', eyeD: '#6a249c',
    wear: 'coat', top: '#8a4cc8', topD: '#5e2f94', trim: '#e6b8ff', shirt: '#3e2c5c', shirtD: '#302048', belt: '#3e2c5c', buckle: '#e6b8ff', sleeve: '#8a4cc8', sleeveD: '#5e2f94', cuff: '#e6b8ff', pants: '#3e2c5c', boot: '#57407c', bootD: '#3c2a5c', wc: '#cfa0f4', wg: '#f0c0ff', wgd: '#a050f0', wd: '#6a4a90',
    collar: P('M-24,-74 Q-28,-54 -9,-52 L0,-60 L9,-52 Q28,-54 24,-74 Q0,-60 -24,-74Z', '#5e2f94', { w: 4.6 }),
    hair_: (L, sw) => ({ back: back(L, BACK.neat), ...FR.curtain, lines: strands(L, 1), locks: lock(L, 1, 38, 11, sw) + lock(L, -1, 30, 10, sw), top: braid(L, -58, 34, -8 + sw * 1.2, 62, 5, 13, '#e6b8ff') + Li('M-40,-46 Q0,-34 40,-46', INK, 7.5) + Li('M-40,-46 Q0,-34 40,-46', '#e6b8ff', 3) + gem(0, -36, '#d07aff', 1.05) }),
  }),
};
