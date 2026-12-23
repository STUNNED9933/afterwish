// The stickers: 24 small loops, the same for every hero. Each is { id, name, n (pictures in the loop), hold (how many
// twelfths of a second each stays), key (the picture shown when nothing should move), draw(t, L) }.
// The picture is 256 x 256; the hero stands with their feet at y 240. Everything here is our own; the props are the
// game's (the wish-star, the Wishkin, the Hearth, a red potion, a parry's spark, each class's weapon).
import { INK, TAU, P, F, Li, El, T, clip, shaded, sin, cos, wave, hop, lerp, fr, word, wishStar, glint, heart, drop, puff, wishkin, hero, fresh } from './rig.js';
import { weapon } from './weapons.js';

/** a blink near the end of the loop */
const blink = (t, at = 0.8, w = 0.06) => (Math.abs(t - at) < w ? 0 : 1);
/** a small thing that rises and goes: s from 0, up, and gone at the end */
const rise = (t, ph, x, y, up, draw) => { const u = fr(t + ph); const s = Math.min(1, u * 4) * (u > 0.8 ? (1 - u) * 5 : 1); return s < 0.05 ? '' : draw(x + Math.sin(u * TAU) * 4, y - up * u, s, u); };
const say = (text, t, { y = 224, x = 128, size = 40, fill = '#ffd84a', hi = null, r = 0, k = 1, amp = 5 } = {}) => word(text, x, y, size, fill, { r, hi, each: (i) => ({ y: -amp * Math.max(0, sin(t, k, -i * 0.09)) }) });
const note = (x, y, s, fill, r = 0) => T(P('M-2,10 V-14 L14,-18 V6', 'none', { w: 9 }) + El(-7, 11, 8, 6.4, INK, { s: null, r: -20 }) + El(9, 7, 8, 6.4, INK, { s: null, r: -20 }) + Li('M-2,10 V-13 L14,-17 V6', fill, 3.8) + El(-7, 11, 5, 3.8, fill, { s: null, r: -20 }) + El(9, 7, 5, 3.8, fill, { s: null, r: -20 }), { x, y, s, r });
const potion = (x, y, s, r, level) => T(clip('M-7,-10 H7 V-3 C20,3 19,24 0,24 C-19,24 -20,3 -7,-3Z', F('M-30,-30 H30 V30 H-30Z', '#e6f6ff') + F(`M-30,${24 - 25 * level} H30 V30 H-30Z`, '#f0476a') + F(`M-30,${24 - 25 * level} H30 v3 H-30Z`, '#ff9db0')) + P('M-7,-10 H7 V-3 C20,3 19,24 0,24 C-19,24 -20,3 -7,-3Z', 'none', { w: 4.6 }) + P('M-8,-17 H8 V-10 H-8Z', '#b98352', { w: 4.2 }) + Li('M-10,6 Q-11,12 -7,16', '#fff', 3), { x, y, s, r });

export const SET = [
  { id: 'hello', name: 'Hello', n: 12, key: 3, draw: (t, L) => {
    const a = sin(t, 2);
    return hero(L, { headR: -3 + sin(t) * 3, lean: sin(t) * 1.2, sway: sin(t, 1, -0.12) * 5, sy: 1 + 0.015 * sin(t, 2), face: { eyes: 'open', open: blink(t), mouth: 'laugh', brow: { y: -3 } },
      L: { x: -80 + a * 9, y: -100 - Math.abs(a) * 3, hand: 'open', r: a * 28 - 4, front: true, bend: 0.12, s: 1.25 }, R: { x: 34, y: -32 } }, t)
      + Li(`M22,${82 + a * 3} q-9,8 -9,19 M${36},${66 + a * 2} q-5,3 -8,7`, INK, 5);
  } },
  { id: 'thanks', name: 'Thank you', n: 12, key: 6, draw: (t, L) => {
    const b = wave(t);
    return rise(t, 0, 40, 110, 60, (x, y, s) => wishStar(x, y, s * 0.9)) + rise(t, 0.5, 220, 100, 60, (x, y, s) => wishStar(x, y, s * 0.75, '#ffb3d0'))
      + hero(L, { y: -10, headY: b * 7, headR: sin(t) * 2, sy: 1 - b * 0.03, sway: sin(t, 1, -0.15) * 3, face: { eyes: 'happy', mouth: 'smile', blush: 2, fy: b * 4, brow: { a: -8, y: -2 } }, L: { x: -8, y: -46 + b * 3, front: true, bend: -0.2 }, R: { x: 8, y: -46 + b * 3, front: true, bend: -0.2 } }, t)
      + say('TY!', t, { size: 38, y: 226, hi: '#ff9ec2' });
  } },
  { id: 'laugh', name: 'Laugh', n: 8, key: 2, draw: (t, L) => {
    const h = hop(t, 2);
    const ha = (x, y, ph, r) => { const u = wave(t, 1, ph); return T(word('HA', 0, 0, 30, '#ffd84a'), { x, y: y - u * 10, r, s: 0.72 + 0.4 * u }); };
    return hero(L, { y: 2 - h * 6, scale: 1, sy: 1 + (h - 0.5) * 0.06, sx: 1 - (h - 0.5) * 0.05, headR: sin(t) * 6, headY: -2, lean: -2, sway: sin(t, 2, -0.2) * 5, face: { eyes: 'squeeze', mouth: 'laugh', blush: 2, fy: -4, noBrow: false, brow: { y: -4, a: -6 } }, L: { x: -8, y: -36, front: true, bend: -0.35 }, R: { x: 58, y: -46 - h * 10, bend: -0.2 } }, t)
      + ha(32, 60, 0, -16) + ha(224, 60, 0.5, 14) + drop(56 - h * 5, 122 - h * 6, 0.95, -55) + drop(204 + h * 5, 122 - h * 6, 0.95, 55);
  } },
  { id: 'cry', name: 'Cry', n: 8, key: 2, draw: (t, L) => {
    const stream = (q) => { let s = ''; const d = `M${q * 26 - 8},16 C${q * 28 - 9},34 ${q * 32 - 9},44 ${q * 36 - 10},58 Q${q * 36},66 ${q * 36 + 10},58 C${q * 32 + 9},44 ${q * 28 + 9},34 ${q * 26 + 8},16Z`; for (let i = -1; i < 4; i++) s += Li(`M${q * (28 + i * 3) - 3},${10 + (i + fr(t * 2)) * 16} v7`, '#ffffff', 3.4); return clip(d, F(d, '#6cc6ff') + s) + P(d, 'none', { w: 3.6 }); };
    const spray = (q, ph) => { const u = fr(t + ph); return drop(128 + q * (62 + u * 40), 124 - 70 * u * (1 - u) + u * 66, 0.9 * (u > 0.85 ? (1 - u) * 6.6 : 1), q * (20 + u * 130)); };
    return El(128, 238, 76 + sin(t) * 3, 12, '#8ed4ff', { w: 4.5 }) + El(110, 235, 24, 3.4, '#d9f3ff', { s: null })
      + hero(L, { legs: 'sit', y: -4, headR: sin(t) * 3, headY: Math.abs(sin(t, 2)) * 3, sway: sin(t) * 3, x: sin(t, 2) * 1.2, face: { eyes: 'shut', mouth: 'wail', brow: { a: -20, y: -2 }, on: stream(-1) + stream(1) }, L: { x: -34, y: -28 - Math.abs(sin(t, 2)) * 5 }, R: { x: 34, y: -28 - Math.abs(cos(t, 2)) * 5 } }, t)
      + [0, 0.5].map((p) => spray(-1, p) + spray(1, p + 0.25)).join('');
  } },
  { id: 'angry', name: 'Angry', n: 8, key: 1, draw: (t, L) => {
    const j = sin(t, 2, 0.1) * 2.4; const st = hop(t, 2);
    const flame = (x, y, s, ph) => T(P(`M0,14 C-20,14 -18,-6 -9,-12 Q-9,-4 -4,-4 Q-8,-22 ${4 + sin(t, 2, ph) * 5},-32 Q3,-18 10,-14 Q14,-10 13,-16 C22,-2 18,14 0,14Z`, '#ff7a35', { w: 4.6 }) + F('M0,11 C-9,11 -10,1 -3,-5 Q-1,1 2,-9 C12,1 10,11 0,11Z', '#ffd84a'), { x, y, sx: s, sy: s * (1 + 0.14 * sin(t, 2, ph)), ox: 0 });
    const vein = T(Li('M-3,-12 Q-3,-3 -12,-3 M4,-12 Q4,-3 13,-3 M-3,12 Q-3,4 -12,4 M4,12 Q4,4 13,4', INK, 10) + Li('M-3,-12 Q-3,-3 -12,-3 M4,-12 Q4,-3 13,-3 M-3,12 Q-3,4 -12,4 M4,12 Q4,4 13,4', '#ff3b46', 5.2), { x: 190, y: 56, s: 1.12 + 0.16 * sin(t, 2) });
    const steam = (q, ph) => { const u = fr(t + ph); return puff(128 + q * (84 + u * 24), 116 - u * 26, u < 0.65 ? 0.5 + u * 0.8 : (1 - u) * 2.9 + 0.01, '#fff', { r: q * 20 }); };
    return flame(80, 58, 1.2, 0) + flame(174, 58, 1.15, 0.4) + flame(128, 48, 1.45, 0.7)
      + hero(L, { x: j, scale: 0.98, legs: 'wide', fl: -st * 8, sy: 0.98 + st * 0.03, headY: 3, sway: j, face: { eyes: 'angry', mouth: 'teeth', brow: { a: 20, y: 5 }, skin: '#ff9a7e', skinD: '#ea6a5c', blush: 0 }, L: { x: -44, y: -30 - st * 4, s: 1.15 }, R: { x: 44, y: -34 + st * 4, s: 1.15 } }, t) + vein + steam(-1, 0) + steam(1, 0.5);
  } },
  { id: 'love', name: 'Love', n: 12, key: 3, draw: (t, L) => {
    const b = Math.pow(wave(t, 2), 2);
    const up = (ph, x, s, c) => rise(t, ph, x, 130, 92, (a, y, k) => heart(a, y, k * s, c, { r: sin(t, 1, ph) * 14 }));
    return up(0, 34, 0.85, '#ff86a6') + up(0.35, 226, 0.95, '#ff5a7d') + up(0.65, 212, 0.55, '#ffb3c8') + up(0.75, 48, 0.55, '#ff5a7d')
      + hero(L, { headR: sin(t) * 5, lean: sin(t) * 1.5, sway: sin(t, 1, -0.15) * 5, face: { eyes: 'heart', mouth: 'cat', blush: 2, brow: { y: -5, a: -6 } }, hold: heart(0, -36, 1.5 + b * 0.22), L: { x: -28, y: -36 - b * 2, front: true, bend: -0.3 }, R: { x: 28, y: -36 - b * 2, front: true, bend: -0.3 } }, t);
  } },
  { id: 'shock', name: 'Shocked', n: 8, key: 1, draw: (t, L) => {
    const j = sin(t, 2) * 1.6; let rays = '';
    for (let i = 0; i < 11; i++) { const a = -Math.PI * (0.04 + (i / 10) * 0.92); const r0 = 102 + (i % 2) * 5 + sin(t, 2, i * 0.5) * 3, r1 = r0 + 15; rays += Li(`M${128 + Math.cos(a) * r0},${132 + Math.sin(a) * r0} L${128 + Math.cos(a) * r1},${132 + Math.sin(a) * r1}`, INK, 9.5) + Li(`M${128 + Math.cos(a) * r0},${132 + Math.sin(a) * r0} L${128 + Math.cos(a) * r1},${132 + Math.sin(a) * r1}`, '#ffd84a', 4.6); }
    return rays + hero(L, { scale: 0.98, x: j, headY: -2 + sin(t, 2) * 1.5, legs: 'wide', sway: sin(t, 2) * 3, face: { eyes: 'wide', mouth: 'gasp', brow: { y: -6, a: -10 }, pale: '#bcd2ef', blush: 0 }, L: { x: -45, y: -80, front: true, bend: 0.4 }, R: { x: 45, y: -80, front: true, bend: 0.4 } }, t);
  } },
  { id: 'huh', name: 'Confused', n: 12, key: 3, draw: (t, L) => hero(L, { x: -10, headR: -9 + sin(t) * 3, sway: sin(t, 1, -0.15) * 4, face: { eyes: 'open', open: blink(t, 0.9), lx: 3, ly: -3, mouth: 'wobble', brow: [{ a: -10, y: -6 }, { a: 12, y: 3 }] }, L: { x: -33, y: -32 }, R: { x: 66, y: -148 + sin(t, 3) * 3, front: true, bend: 0.32, r: 20 } }, t)
      + word('?', 216, 72, 74, '#6fb8ff', { r: sin(t) * 14, w: 11, each: () => ({ y: -Math.abs(sin(t)) * 5 }) }) },
  { id: 'sleepy', name: 'Sleepy', n: 12, hold: 2, key: 7, draw: (t, L) => {
    const b = wave(t); const zed = (ph) => rise(t, ph, 188, 92, 66, (x, y, s, u) => word('Z', x + u * 26, y, 20 + 18 * u, '#a9c8ff', { r: 10 - u * 16, w: 8 }));
    return hero(L, { legs: 'sit', y: -9, headR: 6 + b * 4, headY: 4 + b * 5, sy: 1 + (1 - b) * 0.02, sway: b * 3, face: { eyes: 'shut', mouth: 'sleep', fy: 3, brow: { y: 2, a: -6 }, on: T(El(0, 0, 11, 11, '#cdeeff', { w: 3.8 }) + El(-3.5, -4, 3, 2.4, '#fff', { s: null }), { x: 13 + b * 6, y: 29 - b * 1, s: 0.45 + b * 0.75 }) }, hold: wishkin(0, -25 + (1 - b) * 1.5, 0.98, { eyes: 'shut', ear: b * 5 }), L: { x: -25, y: -26, front: true, bend: -0.2 }, R: { x: 25, y: -26, front: true, bend: -0.2 } }, t) + zed(0) + zed(0.5);
  } },
  { id: 'gg', name: 'Good game', n: 12, key: 3, draw: (t, L) => {
    const h = hop(t, 1); const col = ['#ff6d8a', '#6fd0ff', '#ffd84a', '#8be07a', '#c79bff'];
    let c = ''; for (let i = 0; i < 16; i++) { const u = fr(t + i * 0.37); const x = 14 + ((i * 83) % 228); c += T(F('M-5,-3.4 H5 V3.4 H-5Z', col[i % 5]), { x: x + Math.sin(u * 9 + i) * 5, y: 10 + u * 215, r: u * 500 + i * 40, s: 1.5, sy: 1.5 * (0.35 + 0.65 * Math.abs(Math.cos(u * 14 + i))) }); }
    return c + hero(L, { y: -h * 15 + 2, scale: 1, sy: 0.95 + h * 0.07, sx: 1.03 - h * 0.05, legs: h > 0.3 ? 'jump' : 'stand', headR: sin(t) * 3, sway: -h * 6 + 3, face: { eyes: 'happy', mouth: 'laugh', fy: -3, blush: 2, brow: { y: -4 } }, L: { x: -76, y: -116 - h * 6, front: true, bend: 0.1, s: 1.15 }, R: { x: 76, y: -116 - h * 6, front: true, bend: 0.1, s: 1.15 } }, t)
      + say('GG!', t, { size: 54, y: 214, hi: '#ffa34a', amp: 7 });
  } },
  { id: 'sorry', name: 'Sorry', n: 12, key: 5, draw: (t, L) => {
    const b = wave(t);
    return hero(L, { legs: 'kneel', y: -16, headY: b * 11, headR: sin(t, 2) * 1.5, sway: sin(t) * 2, face: { eyes: 'squeeze', mouth: 'wobble', fy: b * 6, blush: 1, brow: { a: -22, y: -1 } }, L: { x: -9, y: -55 + b * 7, front: true, bend: -0.25 }, R: { x: 9, y: -55 + b * 7, front: true, bend: -0.25 } }, t)
      + drop(212, 66 + b * 16, 1.35, 0) + say('SORRY', t, { size: 38, y: 226, fill: '#9fd6ff', amp: 3 });
  } },
  { id: 'think', name: 'Thinking', n: 12, hold: 2, key: 9, draw: (t, L) => {
    const d = (i) => { const u = t * 4 - i; const s = u < 0 ? 0.35 : Math.min(1, 0.35 + u * 1.2); return El(178 + i * 21, 42 - (u >= 0 && u < 0.7 ? 4 : 0), 6.4 * s, 6.4 * s, INK, { s: null }); };
    return hero(L, { x: -18, scale: 1.02, headR: 5 + sin(t) * 2, sway: sin(t, 1, -0.15) * 3, face: { eyes: 'open', open: blink(t, 0.45), lx: 4, ly: -5, mouth: 'flat', fx: 2, brow: [{ a: 10, y: 3 }, { a: -10, y: -6 }] }, L: { x: 12, y: -36, front: true, bend: -0.2 }, R: { x: 22, y: -65 + sin(t, 2) * 1.5, front: true, bend: -0.45, hand: 'fist', r: -14 } }, t)
      + El(176, 92, 5, 5, '#fff', { w: 4 }) + P('M150,48 C146,28 160,18 176,20 C186,10 212,10 220,20 C240,18 252,34 242,48 C248,64 230,72 216,66 C204,74 184,74 176,66 C160,70 148,62 150,48Z', '#ffffff', { w: 5 }) + d(0) + d(1) + d(2);
  } },
  { id: 'cool', name: 'Proud', n: 12, key: 5, draw: (t, L) => {
    const star = 'M0,-21 L6.5,-8 L21,-5.5 L10,4.5 L13,19 L0,11.5 L-13,19 L-10,4.5 L-21,-5.5 L-6.5,-8Z'; const g = t * 90 - 20;
    const lens = (q) => T(clip(star, F(star, '#3b2a5e') + F('M-24,4 L24,-10 V24 H-24Z', '#59408c') + F(`M${g - 26},-26 h9 l-22,52 h-9Z M${g - 11},-26 h4 l-22,52 h-4Z`, '#ffffff')) + P(star, 'none', { w: 9.4 }) + P(star, 'none', { s: '#ffcf3d', w: 4.4 }), { x: q * 27, y: 12, s: 1.06 });
    return hero(L, { headR: -4 + sin(t) * 2.5, headY: sin(t, 2) * 1.2, lean: -1, sway: 4 + sin(t, 1, -0.1) * 5, face: { eyes: 'none', mouth: 'smirk', fy: -3, brow: { y: -7, a: 6 }, on: Li('M-10,8 Q0,3 10,8', '#ffcf3d', 5) + lens(-1) + lens(1) }, L: { x: -28, y: -31, ex: -66, ey: -44 }, R: { x: 28, y: -31, ex: 66, ey: -44 } }, t)
      + '' + wishStar(34, 60, 0.85 + 0.14 * sin(t), '#ffd84a', { r: sin(t) * 10 }) + wishStar(218, 44, 0.65 + 0.14 * cos(t), '#ffd84a', { r: cos(t) * 10 });
  } },
  { id: 'scared', name: 'Scared', n: 8, key: 1, draw: (t, L) => {
    const j = sin(t, 2) * 2.4; const c = L.cloak || L.top, d = L.cloakD || L.topD;
    const out = 'M0,-216 C52,-216 86,-178 85,-116 C85,-70 80,-34 74,-6 Q50,2 26,-4 Q0,3 -26,-4 Q-50,2 -74,-6 C-80,-34 -85,-70 -85,-116 C-86,-178 -52,-216 0,-216Z'; const hole = 'M0,-170 C40,-170 60,-146 59,-108 C57,-72 34,-50 0,-50 C-34,-50 -57,-72 -59,-108 C-60,-146 -40,-170 0,-170Z';
    const ring = `<g fill-rule="evenodd">${F(out + hole, d)}</g>` + clip(out, `<g transform="translate(-6 -7)" fill-rule="evenodd">${F(out + 'M0,-160 C44,-160 66,-136 65,-101 C63,-65 40,-40 0,-40 C-40,-40 -51,-65 -53,-101 C-54,-139 -34,-160 0,-160Z', c)}</g>`) + P(out) + P(hole) + Li('M-46,-40 Q-52,-24 -50,-10 M44,-42 Q52,-26 48,-8 M8,-46 Q2,-26 4,-8', d, 4) + [[-52, -166], [48, -178], [66, -60], [-66, -64], [-20, -28], [26, -24]].map(([x, y], i) => glint(x, y, i % 2 ? 0.42 : 0.55, '#ffe9a0')).join('');
    return T(hero(L, { x: j, scale: 1, face: { eyes: 'wide', lx: sin(t) * 5, mouth: 'wobble', brow: { a: -24, y: -5 }, pale: '#b9c8ee', blush: 0 }, bodyFront: ring, hood: true, L: { x: 0, y: 0, hand: 'none' }, R: { x: 0, y: 0, hand: 'none' } }, t), {})
      + [-1, 1].map((q) => T(El(0, 0, 10.5, 9.5, L.glove || L.skin, { w: 4.8 }) + Li('M-3,-6 V1 M3,-6 V1', INK, 2.8), { x: 128 + j + q * 15, y: 186 + sin(t, 2) })).join('') + drop(38 - j, 78 + 6 * wave(t, 2), 1.15, 14) + drop(222 - j, 92 + 6 * wave(t, 2, 0.5), 1, -14);
  } },
  { id: 'ok', name: 'OK', n: 12, key: 3, draw: (t, L) => {
    const p = Math.max(0, sin(t)); const b = 1 + 0.08 * sin(t);
    return hero(L, { x: -8, y: -4, headR: 5 + sin(t) * 2.5, sway: sin(t, 1, -0.15) * 4, face: { eyes: ['open', 'happy'], mouth: 'grin', blush: 1, brow: [{ y: -4 }, { y: -1, a: -6 }] }, L: { x: -46, y: -38, bend: -0.5 }, R: { x: 68, y: -62 - p * 5, front: true, bend: 0.3, hand: 'thumb', s: 1.85 * b } }, t)
      + wishStar(222, 104, 0.3 + 0.85 * p, '#fff0a0', { r: 20 + t * 360 }) + say('OK!', t, { x: 92, size: 46, y: 222, fill: '#8be07a', hi: '#c6f59a' });
  } },
  { id: 'wow', name: 'Wow', n: 12, key: 4, draw: (t, L) => {
    const u = t; const sx = lerp(-30, 290, u), sy = 52 - Math.sin(u * Math.PI) * 30;
    const trail = F(`M${sx},${sy - 7} Q${sx - 40},${sy - 6 + 6} ${sx - 86},${sy + 20 * (0.5 - u) * -1 + 8} Q${sx - 40},${sy + 6} ${sx},${sy + 7}Z`, '#fff0a8');
    const tw = (x, y, ph, s) => wishStar(x, y, s * Math.max(0.25, wave(t, 2, ph)), '#ffe27a', { w: 4 });
    return trail + wishStar(sx, sy, 1.15, '#ffe27a', { r: u * 360 }) + hero(L, { y: -Math.abs(sin(t, 2)) * 3, headY: -1, headR: sin(t) * 3, sway: sin(t, 1, -0.15) * 4, face: { eyes: 'star', mouth: 'laugh', blush: 2, brow: { y: -8 } }, L: { x: -19, y: -52 + sin(t, 2) * 2.5, front: true, bend: -0.3 }, R: { x: 19, y: -52 - sin(t, 2) * 2.5, front: true, bend: -0.3 } }, t)
      + tw(26, 120, 0, 1) + tw(232, 130, 0.5, 1.1) + tw(40, 190, 0.3, 0.8) + tw(214, 200, 0.75, 0.8);
  } },
  { id: 'pout', name: 'Pout', n: 12, key: 4, draw: (t, L) => {
    const p = wave(t); const u = fr(t + 0.1);
    const cheek = [-1, 1].map((q) => { const w = 60 + p * 6; const d = `M${q * 50},8 C${q * w},12 ${q * (w + 4)},46 ${q * 30},50`; return F(d + ` Q${q * 30},26 ${q * 50},8Z`, L.skin) + Li(d, INK, 5) + El(q * 45, 30, 10, 8, '#ff7f82', { s: null }); }).join('');
    return hero(L, { headR: -7 - p * 2, sway: sin(t) * 3, face: { eyes: 'half', lx: -7, ly: 1, mouth: 'pout', fx: -5, blush: 0, brow: { a: 16, y: 6 }, on: '' }, headOn: cheek, L: { x: 19, y: -42, front: true, ex: -30, ey: -32 }, R: { x: -19, y: -37, front: true, ex: 30, ey: -28 } }, t)
      + (u < 0.8 ? puff(42 - u * 20, 168 - u * 26, u < 0.55 ? 0.6 + u * 0.85 : (0.8 - u) * 4.3 + 0.01) : '') + T(Li('M-8,-7 Q-2,0 -8,7 M4,-9 Q12,0 4,9', INK, 9) + Li('M-8,-7 Q-2,0 -8,7 M4,-9 Q12,0 4,9', '#ff8a8a', 4.4), { x: 214, y: 58, s: 1.1 + p * 0.15, r: -20 });
  } },
  { id: 'bye', name: 'Goodbye', n: 12, key: 3, draw: (t, L) => {
    const a = sin(t, 2); const w = sin(t, 2, 0.1);
    const pack = shaded('M-46,-76 C-56,-60 -56,-34 -48,-20 H48 C56,-34 56,-60 46,-76Z', '#b57a48', '#8a5834', -4, -4) + shaded('M-52,-92 H52 Q60,-84 52,-74 H-52 Q-60,-84 -52,-92Z', '#7fb8d8', '#5a90b4', -3, -4) + El(-53, -83, 7, 9, '#cfe8f4', { w: 4.4 }) + El(53, -83, 7, 9, '#cfe8f4', { w: 4.4 });
    return hero(L, { x: -4, y: -Math.abs(w) * 3 - 6, lean: w * 2, headR: 4 + sin(t) * 2, sway: sin(t, 1, -0.15) * 5, bodyBack: T(pack, { y: 0 }), face: { eyes: 'teary', mouth: 'grin', brow: { a: -18, y: -3 }, on: drop(-41, 34 + fr(t * 1) * 14, 0.62 * Math.min(1, t * 6 + 0.01, (1 - t) * 6.6 + 0.01), 0) }, L: { x: -33, y: -32 }, R: { x: 82 + a * 5, y: -106 - Math.abs(a) * 3, hand: 'open', r: a * 22 + 6, front: true, bend: 0.1, s: 1.25 }, fl: Math.min(0, w * 6), frr: Math.min(0, -w * 6) }, t)
      + say('BYE!', t, { size: 42, y: 224, x: 122, fill: '#ffb3d0', hi: '#ffd9e6' });
  } },
  { id: 'parry', name: 'Parry!', n: 8, key: 1, draw: (t, L) => {
    const hit = Math.exp(-t * 5) * (1 - t); const j = hit * sin(t, 4) * 5; let ray = '';
    for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU + 0.2; const r = (i % 2 ? 34 : 54) * (0.75 + 0.5 * wave(t, 2, i * 0.13) + hit * 0.4); ray += `${i ? 'L' : 'M'}${Math.cos(a - 0.26) * 15},${Math.sin(a - 0.26) * 15} L${Math.cos(a) * r},${Math.sin(a) * r} `; }
    const spark = T(P(ray + 'Z', '#ffb02e', { w: 5 }) + T(F(ray + 'Z', '#fff3b8'), { s: 0.62 }), { x: 44, y: 78, s: 0.86 });
    return hero(L, { x: 14 + j, y: -8, scale: 1, legs: 'wide', lean: 3 + hit * 4, headR: -4, sway: 6 + sin(t) * 4 + hit * 8, face: { eyes: 'angry', mouth: 'grin', lx: -3, brow: { a: 18, y: 4 } }, hold: T(weapon(L), { x: -30, y: -50, r: -34 + hit * 10, s: 1.12 }), L: { x: -34, y: -56, front: true, bend: 0.1 }, R: { x: -20, y: -36, front: true, bend: -0.1 } }, t)
      + spark + say('PARRY!', t, { size: 37, y: 226, fill: '#ffd84a', hi: '#fff0a8', amp: 3 });
  } },
  { id: 'help', name: 'Help!', n: 8, key: 1, draw: (t, L) => {
    const on = fr(t * 2) < 0.6; const bar = P('M66,14 H190 Q198,14 198,22 V26 Q198,34 190,34 H66 Q58,34 58,26 V22 Q58,14 66,14Z', '#4a3a52', { w: 5 }) + F('M65,19 H190 V29 H65Z', '#2a1f33') + F('M65,19 H84 V29 H65Z', on ? '#ff4560' : '#ffb0bb') + F('M65,19 H84 V22 H65Z', '#ffc2cb');
    return bar + hero(L, { x: sin(t) * 2, y: -6, scale: 0.98, headR: sin(t) * 4, lean: sin(t) * 2, sway: sin(t, 1, -0.15) * 4, face: { eyes: 'teary', mouth: 'wail', brow: { a: -22, y: -3 }, pale: '#c8d4ee', blush: 1 }, L: { x: -80, y: -88 + sin(t, 2) * 3, front: true, bend: 0.15, under: potion(-82, -108 + sin(t, 2) * 3, 1.05, sin(t, 2) * 12, 0.12) }, R: { x: 72, y: -84 + sin(t, 2) * 4, hand: 'open', front: true, bend: 0.2, r: 10 } }, t)
      + drop(206, 74 + wave(t, 2) * 8, 1.05, -10) + say('HELP!', t, { size: 42, y: 224, fill: '#ff8093', hi: '#ffb3bd' });
  } },
  { id: 'dance', name: 'Dance', n: 12, key: 3, draw: (t, L) => {
    const a = Math.round(sin(t) * 1e6) / 1e6, b = Math.abs(cos(t)); const nt = (ph, x, c, r) => rise(t, ph, x, 104, 70, (nx, y, s) => note(nx, y, s * 1.05, c, r + sin(t, 1, ph) * 12));
    return nt(0, 30, '#ffb03a', -8) + nt(0.5, 220, '#7ad0ff', 8) + nt(0.75, 40, '#ff86b0', 6)
      + hero(L, { x: a * 11, y: -b * 7, lean: -a * 8, headR: a * 15, headX: -a * 3, sy: 0.96 + b * 0.06, sx: 1.02 - b * 0.03, sway: -a * 12, fl: a > 0.2 ? -a * 12 : 0, frr: a < -0.2 ? a * 12 : 0, face: { eyes: Math.abs(a) > 0.5 ? 'happy' : 'open', mouth: 'laugh', blush: 2, brow: { y: -4 } }, L: { x: a > 0 ? -76 : -46, y: -62 - a * 52, front: a > 0, bend: 0.2, s: 1.1 }, R: { x: a < 0 ? 76 : 46, y: -62 + a * 52, front: a < 0, bend: 0.2, s: 1.1 } }, t);
  } },
  { id: 'go', name: "Let's go", n: 8, key: 1, draw: (t, L) => {
    const h = hop(t, 2); const line = (y, ph, len) => { const u = fr(t + ph); const x = 250 - u * 250; return Li(`M${x},${y} h${len * Math.min(1, 5 * u * (1 - u))}`, INK, 5); };
    return line(64, 0, 34) + line(118, 0.4, 44) + line(172, 0.7, 36) + line(204, 0.2, 28) + hero(L, { x: -6, y: -h * 8 - 4, legs: 'run', lean: -4, headR: -3 + sin(t) * 2, sway: 10 + sin(t, 2) * 4, scale: 1.02, face: { eyes: 'open', mouth: 'laugh', fx: -3, brow: { a: 14, y: 2 } }, L: { x: -72, y: -106 - h * 5, front: true, bend: 0.1, s: 1.1, under: T(weapon(L), { x: -74, y: -108 - h * 5, r: -14 + sin(t, 2) * 5, s: 0.94 }) }, R: { x: 44, y: -44, bend: -0.5 } }, t)
      + say('GO!', t, { x: 160, size: 54, y: 214, fill: '#ffa34a', hi: '#ffd84a', k: 2 });
  } },
  { id: 'afk', name: 'Back soon', n: 12, hold: 1, key: 4, draw: (t, L) => {
    const f = (ph, s, x, y) => T(P(`M0,14 C-18,14 -17,-4 -8,-11 Q-8,-3 -4,-4 Q-8,-20 ${3 + sin(t, 2, ph) * 5},-31 Q2,-16 9,-12 Q12,-9 12,-14 C20,0 17,14 0,14Z`, '#ff7a35', { w: 4.6 / s }) + F('M0,11 C-9,11 -10,1 -3,-5 Q-1,1 2,-9 C12,1 10,11 0,11Z', '#ffd84a'), { x, y, sx: s, sy: s * (1 + 0.12 * sin(t, 2, ph + 0.2)) });
    const log = Li('M178,236 L236,226 M180,226 L234,237', INK, 15) + Li('M178,236 L236,226', '#8a5834', 7) + Li('M180,226 L234,237', '#b57a48', 7);
    const mug = T(shaded('M-12,-12 H12 L10,12 Q0,16 -10,12Z', '#f2e3c6', '#cdb48c', -3, -3, { w: 4.6 }) + El(0, -12, 12, 3.6, '#7a4a2e', { w: 4 }) + Li('M12,-6 Q21,-4 11,6', INK, 4.6), { x: 0, y: -50, s: 1.3 });
    const steam = [0, 0.5].map((ph) => { const u = fr(t + ph); return Li(`M${94 + ph * 14},${188 - u * 26} q-6,-7 0,-14 q6,-7 0,-14`, '#ffffff', 5, { op: Math.sin(u * Math.PI) * 0.9 }); }).join('');
    return hero(L, { x: -26, y: -7, legs: 'sit', scale: 1.02, headR: 3 + sin(t) * 2, headY: 3 + wave(t) * 2, sway: sin(t) * 2, face: { eyes: 'shut', mouth: 'smile', blush: 2, brow: { y: -3, a: -4 } }, hold: mug, L: { x: -20, y: -42, front: true, bend: -0.3 }, R: { x: 20, y: -42, front: true, bend: -0.3 } }, t) + steam
      + log + f(0, 1.35, 207, 216) + word('AFK', 204, 40, 34, '#ffd84a', { each: (i) => ({ y: -4 * Math.max(0, sin(t, 1, -i * 0.1)) }), hi: '#ffb45a' });
  } },
  { id: 'join', name: 'Join me?', n: 12, key: 4, draw: (t, L) => {
    const b = sin(t, 2); const sign = T(Li('M0,20 V38', INK, 15) + Li('M0,20 V38', '#a86f42', 6) + shaded('M-66,-26 L64,-30 Q70,-28 69,-20 L67,20 Q66,27 60,27 L-62,26 Q-69,25 -69,18 L-71,-18 Q-71,-25 -66,-26Z', '#e8bd80', '#c08a52', 0, -6, { w: 5.4 }) + Li('M-54,-13 H-34 M36,17 H54', '#c99a60', 3) + word('JOIN?', 0, 0, 31, '#ffffff', { w: 8, each: (i) => ({ y: -3 * Math.max(0, sin(t, 1, -i * 0.1)) }) }), { y: -30 + b * 2, r: sin(t) * 3 });
    return hero(L, { y: -10, scale: 1.02, headR: sin(t) * 5, headY: -2, sway: sin(t, 1, -0.15) * 5, face: { eyes: 'open', open: blink(t, 0.72), mouth: 'laugh', blush: 2, brow: { y: -6, a: -8 } }, hold: sign, L: { x: -66, y: -34 + b * 2 - sin(t) * 3, grip: true, bend: -0.1 }, R: { x: 66, y: -34 + b * 2 + sin(t) * 3, grip: true, bend: -0.1 } }, t)
      + wishStar(30, 58, 0.8 + 0.2 * b, '#ffd84a', { r: sin(t) * 12 }) + wishStar(226, 58, 0.8 - 0.2 * b, '#ffd84a', { r: -sin(t) * 12 });
  } },
];

/** one picture of a sticker, whole: a margin all round for the white edge it is cut out with (index.js) */
export function picture(S, L, i, size = 256) {
  fresh();
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 256 256">${T(S.draw(i / S.n, L), { s: L.fit || 0.95, ox: 128, oy: L.fit ? 226 : 134 })}</svg>`;
}
