// (2.77.5) What each boss is made of (tools/models/kitbash.mjs). Bodies look along +x; +z is their right hand's side; feet at y -1, the top of the head at about +1.
import { open, cut, islands, dye, flat, tube, ball, shard, join, put, rnd, Kit } from './kitbash.mjs';
const arc = (a, b, c, d, n, r0, r1, bow = 1) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n, u = 1 - t; return [0, 1, 2].map((k) => u * u * u * a[k] + 3 * u * u * t * b[k] + 3 * u * t * t * c[k] + t * t * t * d[k]).concat(r0 + (r1 - r0) * t ** bow); });
/** A turned shape: [height, radius] pairs, about y. */
const lathe = (prof, seg = 28, P = [0, 0, 1, 1]) => { const o = { pos: [], uv: [], idx: [] }; prof.forEach(([y, r], j) => { for (let i = 0; i <= seg; i++) { const a = (i / seg) * Math.PI * 2; o.pos.push([Math.cos(a) * r, y, Math.sin(a) * r]); o.uv.push([P[0] + (P[2] - P[0]) * Math.abs(((i / seg) * 4) % 2 - 1), P[1] + (P[3] - P[1]) * (j / (prof.length - 1))]); } }); for (let j = 0; j < prof.length - 1; j++) for (let i = 0; i < seg; i++) { const a = j * (seg + 1) + i, b = a + seg + 1; o.idx.push(a, a + 1, b, b, a + 1, b + 1); } return o; };

/**
 * Skinning of our own, for a body whose own rig came out wrong (a foot above its knee, a robe that bends like legs): each corner goes with the bones it is nearest to. segs: [bone, from, to] in the body
 * whose bones they are; hard: how sharply one bone takes over from the next (stone: high, cloth: low).
 */
function nearest(b, segs, hard = 6) {
  const S = segs.map(([bone, f, t, w = 1]) => [bone, typeof f === 'string' ? b[f] : f, typeof t === 'string' ? b[t] : t, w]);
  return (p) => { const o = new Map(); for (const [bone, a, c, w] of S) { const d = c.map((v, i) => v - a[i]), L = d[0] * d[0] + d[1] * d[1] + d[2] * d[2] || 1e-9, t = Math.max(0, Math.min(1, (d[0] * (p[0] - a[0]) + d[1] * (p[1] - a[1]) + d[2] * (p[2] - a[2])) / L)), r = Math.hypot(p[0] - a[0] - d[0] * t, p[1] - a[1] - d[1] * t, p[2] - a[2] - d[2] * t) * w; const v = 1 / (r + 0.02) ** hard; o.set(bone, Math.max(o.get(bone) || 0, v)); } const L = [...o].sort((x, y) => y[1] - x[1]).slice(0, 4), m = L[0][1]; return L.filter(([, v]) => v > m * 0.04); };
}
const RAW = (n) => new URL(`./raw/${n}.glb`, import.meta.url).pathname;
export const RECIPES = {
  // What Looks Back. "Something vast looks at you." Not one hood but five, on necks as long as a person, and an eye in each: whatever way you go, one of them has turned.
  async lookback(out) {
    const B = await open('b_stillness'), K = new Kit(B), dark = { tint: [0.34, 0.24, 0.5], k: 0.72, bright: 0.72, size: 1024 };
    const hood = cut(B, (p) => p[1] > 0.47), piv = [0.08, 0.5, -0.02], cloth = [0.3, 0.3, 0.45, 0.45], tex = await dye(B.tex, { ...dark, size: 512 }), eye = await flat(214, 176, 255), iris = await flat(30, 6, 60);
    const skirt = cut(B, (p) => p[1] < -0.35);
    K.dye(dark);
    K.hang(put(skirt, { from: [0.05, -1, 0], at: [-0.1, -1, 0], size: [1.75, 1.05, 1.6], turn: [0, 40, 0] }), { bone: 'Hip', key: 'cloth', tex });
    K.hang(put(skirt, { from: [0.05, -1, 0], at: [-0.35, -1, 0], size: [2.1, 0.62, 1.9], turn: [0, 200, 0] }), { bone: 'Hip', key: 'cloth', tex });
    K.hang(put(cut(B, (p) => p[1] > -0.5 && p[1] < 0.42 && Math.abs(p[2]) < 0.3), { from: [0.1, 0, 0], at: [-0.16, 0.0, 0], size: [1.5, 1.05, 1.5], turn: [0, 180, 0] }), { bone: 'Spine01', key: 'cloth', tex });
    const heads = [[[-0.02, 1.62, 0.0], 1.35, 0, 24], [[0.3, 1.18, 0.78], 1.02, -24, 18], [[0.3, 1.24, -0.8], 1.02, 24, 18], [[0.62, 0.62, 1.05], 0.8, -34, 6], [[0.62, 0.56, -1.06], 0.8, 34, 6]];
    heads.forEach(([h, s, yaw, bow], i) => {
      const root = [-0.1, 0.3, h[2] * 0.12], skin = (p) => { const t = Math.min(1, Math.max(0, (p[1] - 0.3) / 0.9 + Math.abs(p[2]) * 0.5)); return [['Spine02', 1 - t * 0.7], ['Head', t * 0.7]]; }, back = [h[0] - 0.24 * s, h[1] - 0.02, h[2]];
      const n = arc(root, [-0.62, 0.55, h[2] * 0.5], [-0.65, h[1] + 0.15, h[2] * 0.95], back, 14, 0.17, 0.1 * s);
      K.hang(tube(n, { sides: 9, patch: cloth, rough: 0.22, seed: 5 + i, wraps: 6 }), { skin, key: 'cloth', tex });
      K.hang(put(hood, { from: piv, at: h, size: s, turn: [0, yaw, -bow] }), { skin, key: 'cloth', tex });
      const a = (yaw * Math.PI) / 180, f = [Math.cos(a), 0, -Math.sin(a)], e = [h[0] + f[0] * 0.1 * s, h[1] + 0.2 * s, h[2] + f[2] * 0.1 * s];
      K.hang(put(ball(0.085 * s, { seg: 12, sq: [0.8, 1.15, 1] }), { at: e }), { skin, key: 'eye', tex: eye, glow: [0.95, 0.8, 1.2].map((v) => Math.min(1, v)), rough: 0.3 });
      K.hang(put(ball(0.045 * s, { seg: 10, sq: [0.7, 1.5, 0.55] }), { at: [e[0] + f[0] * 0.045 * s, e[1] - 0.005, e[2] + f[2] * 0.045 * s] }), { skin, key: 'iris', tex: iris, rough: 0.2 });
    });
    const e0 = [0.17, 0.7, -0.02]; K.hang(put(ball(0.085, { seg: 12, sq: [0.8, 1.15, 1] }), { at: e0 }), { bone: 'Head', key: 'eye', tex: eye, glow: [0.95, 0.8, 1], rough: 0.3 }); K.hang(put(ball(0.045, { seg: 10, sq: [0.7, 1.5, 0.55] }), { at: [e0[0] + 0.045, e0[1], e0[2]] }), { bone: 'Head', key: 'iris', tex: iris });
    return K.save('bk_lookback', out);
  },
  // The Walking Cairn. "Ash packed into the gaps between its stones, like mortar. Somebody built that thing." (A body of its own: roster.json bk2_cairn, 65 credits; its rig had its feet above its knees,
  // so it is hung on the golem's bones, and walks as it does.)
  async cairnlord(out) {
    const B = await open('e_golem'), K = new Kit(B), b = B.bones, N = await open(RAW('cairn')), arm = (s, o) => [[`${s}_Upperarm`, `${s}_Upperarm`, `${s}_Forearm`], [`${s}_Forearm`, `${s}_Forearm`, `${s}_Hand`], [`${s}_Hand`, `${s}_Hand`, V3(b[`${s}_Hand`], [0, -0.3, 0])]], leg = (s) => [[`${s}_Thigh`, `${s}_Thigh`, `${s}_Calf`], [`${s}_Calf`, `${s}_Calf`, `${s}_Foot`], [`${s}_Foot`, `${s}_Foot`, V3(b[`${s}_Foot`], [0.25, -0.02, 0])]];
    K.drop(() => true); const M = put(N, { from: [0.02, 0, -0.01], at: [0.1, -1, -0.02], size: [2, 2, 2] });
    K.hang(M, { key: 'stone', rough: 0.95, tex: await dye(N.tex, { size: 1024, bright: 1.05 }), skin: nearest(b, [['Hip', 'Hip', 'Waist'], ['Spine01', 'Waist', 'Spine02'], ['Spine02', 'Spine02', 'NeckTwist01', 0.8], ['Head', 'Head', V3(b.Head, [0, 0.4, 0]), 1.1], ...arm('L'), ...arm('R'), ...leg('L'), ...leg('R')], 9) });
    return K.save('bk_cairnlord', out);
  },
  // The Light That Calls. A drowned lady with a wreck's ribs grown up her back, and the lamp that ships steered by hung out in front of her on a long stalk.
  async far_lampcalls(out) {
    const B = await open('b_undertow'), K = new Kit(B), wood = await dye((await open('b_rootmother')).tex, { tint: [0.42, 0.5, 0.5], k: 0.75, bright: 1.1, size: 512 }), L = await open('b_cinder'), glow = await flat(255, 226, 150), iron = await dye(L.tex, { size: 512, bright: 1.2 });
    K.dye({ tint: [0.3, 0.55, 0.6], k: 0.35, bright: 1.05 }); const rib = [0.25, 0.3, 0.4, 0.5];
    for (let i = 0; i < 6; i++) for (const s of [1, -1]) { const y = 0.62 - i * 0.2, w = 0.95 - i * 0.07, h = 0.72 - i * 0.13; K.hang(tube(arc([-0.12, y, 0], [-0.55, y + 0.25 * h, 0.35 * s], [-0.55, y + h * 1.1, w * s], [0.12 - i * 0.02, y + h * 1.35, w * 0.86 * s], 12, 0.07, 0.012), { sides: 7, patch: rib, rough: 0.25, seed: 3 + i, wraps: 3 }), { bone: i < 3 ? 'Spine02' : 'Waist', key: 'wood', tex: wood }); }
    K.hang(tube(arc([-0.1, 0.75, 0], [-0.24, 0.3, 0], [-0.26, -0.3, 0], [-0.4, -0.9, 0], 12, 0.05, 0.08), { sides: 8, patch: rib, rough: 0.3, seed: 8, wraps: 5 }), { bone: 'Spine01', key: 'wood', tex: wood });
    const skin = (p) => [['Head', 1]]; K.hang(tube(arc([0.02, 0.92, -0.04], [-0.1, 1.75, -0.04], [0.95, 1.95, -0.04], [1.12, 1.12, -0.04], 20, 0.045, 0.014), { sides: 7, patch: rib, rough: 0.2, seed: 21, wraps: 6 }), { skin, key: 'wood', tex: wood });
    K.hang(put(ball(0.15, { sq: [0.9, 1.15, 0.9], seg: 12 }), { at: [1.12, 0.94, -0.04] }), { skin, key: 'lamp', tex: glow, glow: [1, 0.86, 0.5], rough: 0.3 }); for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2, r = 0.16; K.hang(tube(arc([1.12, 1.14, -0.04], [1.12 + Math.cos(a) * r * 1.2, 1.12, -0.04 + Math.sin(a) * r * 1.2], [1.12 + Math.cos(a) * r * 1.2, 0.8, -0.04 + Math.sin(a) * r * 1.2], [1.12, 0.74, -0.04], 8, 0.016, 0.016), { sides: 5, patch: rib }), { skin, key: 'iron', tex: iron }); }
    return K.save('bk_lampcalls', out);
  },
  // Old Sap, the Heartwood. Twice as wide as the Mother of Roots, with a whole tree's crown on its back, and the first wish shining in amber where it has split.
  async far_heartwood(out) {
    const B = await open('b_rootmother'), K = new Kit(B), T = await open('archive/e_elder_treant'), leaf = await dye(T.tex, { hue: -52, sat: 1.25, bright: 1.12, size: 768 }), bark = await dye(B.tex, { tint: [0.62, 0.42, 0.24], k: 0.5, bright: 1.25, size: 512 }), amber = await flat(255, 176, 46), b = B.bones;
    K.dye({ tint: [0.62, 0.42, 0.24], k: 0.5, bright: 1.3 }).bend((p, n) => { const k = /Hip|Pelvis|Waist|Spine|Thigh|Calf|Foot|Toe/.test(n) ? 1.42 : /arm|Hand|Clav/.test(n) ? 1.12 : 1; return [p[0] * k, p[1], p[2] * (k * 0.98)]; });
    const top = cut(T, (p) => p[1] > 0.12); for (const [at, size, turn, bone] of [[[-0.3, 0.95, 0], [1.25, 0.95, 1.25], [0, 0, 0], 'Spine02'], [[-0.35, 1.5, 0.35], 0.85, [10, 70, 0], 'Spine02'], [[-0.4, 1.42, -0.5], 0.78, [-12, 200, 0], 'Spine02'], [[-0.2, 1.95, -0.05], 0.62, [0, 130, 0], 'Spine02']]) K.hang(put(top, { from: [0, 0.4, 0], at, size, turn }), { bone, key: 'leaf', tex: leaf });
    for (const [to, r] of [[[-0.35, 1.5, 0.35], 0.16], [[-0.4, 1.42, -0.5], 0.15], [[-0.2, 1.95, -0.05], 0.13]]) K.hang(tube(arc([-0.15, 0.4, to[2] * 0.3], [-0.45, 0.7, to[2] * 0.6], [-0.4, 1.1, to[2]], to, 10, r * 1.5, r * 0.6), { sides: 8, patch: [0.3, 0.3, 0.45, 0.45], rough: 0.35, seed: 4, wraps: 5 }), { bone: 'Spine02', key: 'bark', tex: bark });
    const R = rnd(12); for (let i = 0; i < 15; i++) { const y = -0.5 + (i / 15) * 1.0, a = (R() - 0.5) * 1.7, r = 0.33; K.hang(put(shard(0.2 + R() * 0.26, 0.05 + R() * 0.03, { seed: i + 2 }), { at: [0.12 + Math.cos(a) * r, y, Math.sin(a) * r * 1.2], turn: [0, (-a * 180) / Math.PI, -70 + R() * 30] }), { bone: y > 0.1 ? 'Spine02' : 'Waist', key: 'amber', tex: amber, glow: [0.95, 0.56, 0.12], rough: 0.2 }); }
    return K.save('bk_heartwood', out);
  },
  // The One Who Calls Your Name. The widow wished to hear him once more, and the moor has been trying everybody's voices ever since: it wears the faces they came out of, her crown, and the old king's
  // calling horn. (A body of its own: roster.json bk2_namecaller, 65 credits; hung on the Stillness's bones, so the robe hangs and the horn stays straight.)
  async far_namecaller(out) {
    const B = await open('b_stillness'), K = new Kit(B), b = B.bones, N = await open(RAW('namecaller')), h0 = N.bones.R_Hand, M = put(N, { from: [0.02, 0, -0.02], at: [0.12, -1, -0.01], size: 2 }), hand = put({ pos: [h0], uv: [[0, 0]], idx: [] }, { from: [0.02, 0, -0.02], at: [0.12, -1, -0.01], size: 2 }).pos[0];
    const body = nearest(b, [['Hip', [0.15, -1, 0], 'Hip', 0.8], ['Waist', 'Hip', 'Spine01', 0.9], ['Spine02', 'Spine01', 'NeckTwist01', 0.85], ['Head', 'NeckTwist01', V3(b.Head, [0, 0.45, 0])], ['L_Upperarm', 'L_Upperarm', 'L_Forearm', 1.25], ['L_Forearm', 'L_Forearm', 'L_Hand', 1.1], ['L_Hand', 'L_Hand', V3(b.L_Hand, [0.05, -0.2, 0])], ['R_Upperarm', 'R_Upperarm', 'R_Forearm', 1.25], ['R_Forearm', 'R_Forearm', 'R_Hand', 1.1], ['R_Hand', 'R_Hand', hand, 1.1]], 4);
const held = (p) => { const x = (p[0] - 0.12) / 2 + 0.02, y = (p[1] + 1) / 2, z = (p[2] + 0.01) / 2 - 0.02; return (Math.abs(x - 0.142) < 0.027 && Math.abs(z - 0.17 - 0.06 * y) < 0.028 && y < 0.82) || (y > 0.75 && z > 0.215); }; // (the staff, and the horn on it)
    K.drop(() => true); K.hang(M, { key: 'caller', rough: 0.9, tex: await dye(N.tex, { size: 1024, bright: 1.12 }), skin: (p) => (held(p) ? [['R_Hand', 1]] : body(p)) });
    return K.save('bk_namecaller', out);
  },
  // The Star-Eater. Black as the shaft it was dug out of, with stars it has not finished yet, and the mouth is where its belly was.
  async far_stareater(out) {
    const B = await open('e_crusher'), K = new Kit(B), M = await open('b_hollowmaw'), b = B.bones, night = await stars(B.tex, 1024), skin = await dye(M.tex, { tint: [0.16, 0.14, 0.26], k: 0.85, bright: 0.8, size: 768 }), hot = await flat(255, 130, 40);
    K.bend((p, n) => (/Spine|Waist|Hip|Pelvis/.test(n) ? [p[0] * 1.35, p[1], p[2] * 1.22] : p)); K.raw = night;
    const face = cut(M, (p, n) => p[1] > -0.12 && p[1] < 0.62 && Math.abs(p[2]) < 0.42 && p[0] > -0.05); K.hang(put(face, { from: [0.2, 0.22, 0], at: [0.42, 0.02, 0], size: [0.95, 1.12, 1.15] }), { skin: (p) => [['Spine01', 0.6], ['Waist', 0.4]], key: 'maw', tex: skin });
    K.hang(put(ball(0.2, { seg: 12, sq: [0.7, 0.9, 1.2] }), { at: [0.38, -0.02, 0] }), { bone: 'Spine01', key: 'hot', tex: hot, glow: [1, 0.45, 0.12] });
    const R = rnd(5), dark = await dye((await open('b_grindstone')).tex, { tint: [0.2, 0.18, 0.3], k: 0.8, size: 512 }); for (let i = 0; i < 17; i++) { const t = i / 16, a = (t - 0.5) * 2.9, big = 0.5 + 0.75 * Math.cos((t - 0.5) * 2.6); K.hang(put(shard(0.55 * big + R() * 0.2, 0.1 + R() * 0.05, { seed: 3 + i, patch: [0.3, 0.3, 0.6, 0.6] }), { at: [-0.3 - R() * 0.12, 0.42 + Math.cos(a) * 0.3, Math.sin(a) * 0.52], turn: [a * 57 * 0.8, 0, 38 + R() * 14] }), { bone: 'Spine02', key: 'spine', tex: dark, rough: 0.4 }); }
    return K.save('bk_stareater', out);
  },
  // King Aurel. "Nothing I love will be lost": it was all kept, in gold, and he was the first thing it kept. The gold has gone on growing: up out of the crown, over the shoulders, down the arms to
  // hands too heavy to close, and it trails behind him with his treasury stuck in it. (Ko Ko, 28 Dec: no furniture that is part of a body. His throne stands in the hall, not on his back.)
  async far_aurel(out) {
    const B = await open('b_hollowcrown'), K = new Kit(B), W = await open('b_weight'), gold = await dye(W.tex, { tint: [1, 0.76, 0.24], k: 0.92, bright: 1.35, size: 512 }), g2 = await dye((await open('e_courtguard')).tex, { size: 512, bright: 1.1 }), b = B.bones, P = [0.42, 0.42, 0.52, 0.52], G = { key: 'gold', tex: g2, metal: 0.45, rough: 0.4 }, R = rnd(9);
    K.dye({ tint: [1, 0.72, 0.22], k: 0.38, bright: 1.12 });
    for (const s of ['L', 'R']) { const h = cut(W, (p, n) => new RegExp(`^${s}_(Hand|Forearm)`).test(n)); K.hang(put(h, { from: W.bones[`${s}_Hand`], at: b[`${s}_Hand`], size: 0.8 }), { bone: `${s}_Hand`, key: 'hand', tex: gold, metal: 0.45, rough: 0.42 }); }
    // the gold, grown: a mantle of it, highest at the back of the neck, in slabs like crystal
    for (let i = 0; i < 26; i++) { const t = i / 25, a = (t - 0.5) * 3.5, back = Math.cos(a), h = 0.26 + 0.62 * Math.max(0, back) ** 1.5 + R() * 0.16; K.hang(put(shard(h, 0.06 + R() * 0.035, { sides: 5, seed: 2 + i, patch: P, butt: 0.3 }), { at: [0.02 - back * 0.27, 0.5 - Math.abs(Math.sin(a)) * 0.05, Math.sin(a) * 0.36], turn: [Math.sin(a) * 42, 0, 14 + back * 16] }), { bone: 'Spine02', ...G }); }
    for (let i = 0; i < 46; i++) { const a = Math.PI + (R() - 0.5) * 2.9, r = 0.32 + R() * 0.55, y = -0.97 + Math.max(0, 0.75 - r) * 0.42 + R() * 0.05; K.hang(put(i % 5 ? ball(0.055 + R() * 0.05, { sq: [1, 0.22, 1], seg: 7 }) : shard(0.2 + R() * 0.22, 0.055, { sides: 5, seed: i, patch: P }), { at: [0.05 + Math.cos(a) * r, y, Math.sin(a) * r], turn: [(R() - 0.5) * 60, 0, (R() - 0.5) * 60] }), { bone: 'Hip', ...G }); }
    return K.save('bk_aurel', out);
  },
  // The Warden of the Last Step. He was the first abbot. Six hundred years on the top step have made him part of the mountain; the beads he counted the climbers on have grown with him, one for everyone he
  // turned back, and the flags are the prayers they left. (The gate he keeps is the gate in the room, not a thing he carries.)
  async far_stairwarden(out) {
    const B = await open('e_golem'), K = new Kit(B), b = B.bones, red = await dye((await open('e_heraldguard')).tex, { tint: [0.72, 0.17, 0.11], k: 0.92, bright: 1.1, size: 512 }), gold = await dye((await open('e_courtguard')).tex, { size: 512 }), cloth = await dye(B.tex, { tint: [0.95, 0.88, 0.72], k: 0.9, bright: 1.5, size: 256 }), P = [0.4, 0.4, 0.55, 0.55];
    K.dye({ tint: [0.76, 0.74, 0.7], k: 0.78, bright: 1.18 }).bend((p, n) => (/arm|Hand|Clav/.test(n) ? [p[0] * 1.15, p[1], p[2] * 1.12] : p));
    const bead = (p, r, bone, k = 'red') => K.hang(put(ball(r, { seg: 12, patch: P }), { at: p }), { bone, key: k, tex: k === 'red' ? red : gold, rough: 0.35, metal: k === 'red' ? 0 : 0.4 });
    for (let i = 0; i < 19; i++) { const a = (i / 19) * Math.PI * 2, f = Math.cos(a), x = f * 0.42 + 0.06, y = 0.54 - Math.max(0, f) ** 1.3 * 0.62 + Math.max(0, -f) * 0.06, z = Math.sin(a) * 0.5; bead([x, y, z], i % 6 === 0 ? 0.135 : 0.105, f > 0.55 ? 'Spine01' : 'Spine02', i % 6 === 0 ? 'gold' : 'red'); }
    bead([0.5, -0.24, 0], 0.14, 'Spine01', 'gold'); K.hang(tube(arc([0.5, -0.34, 0], [0.56, -0.5, 0.03], [0.5, -0.6, -0.03], [0.53, -0.82, 0], 8, 0.055, 0.02), { sides: 7, patch: P }), { bone: 'Spine01', key: 'red', tex: red });
    for (const s of ['L', 'R']) for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2, h = b[`${s}_Hand`], z = h[2] * 1.12; bead([h[0] * 1.15 + Math.cos(a) * 0.2, h[1] + 0.14, z + Math.sin(a) * 0.19], 0.055, `${s}_Forearm`); }
    // three tall flags on his back, each tied to his own spine
    for (const [z, h, lean] of [[0, 1.5, 0], [0.34, 1.25, 13], [-0.34, 1.25, -13]]) { const c = Math.sin((lean * Math.PI) / 180), base = [-0.36, 0.1, z * 0.6], top = [-0.46, 0.1 + h, z * 0.6 + c * h]; K.hang(tube([[...base, 0.028], [...top, 0.02]], { sides: 6, patch: P }), { bone: 'Spine02', key: 'gold', tex: gold }); K.hang(put(flag(0.26, h * 0.62, P), { at: [top[0] - 0.03, top[1] - 0.03, top[2]], turn: [lean, 0, 0] }), { bone: 'Spine02', key: 'cloth', tex: cloth }); K.hang(put(shard(0.2, 0.045, { sides: 4, patch: P }), { at: top }), { bone: 'Spine02', key: 'red', tex: red }); }
    return K.save('bk_stairwarden', out);
  },
  // The Old Want. "It wished to be bigger than the world": what grew, and what was left when the growing went on without it.
  async far_oldwant(out) {
    const B = await open('e_husk'), K = new Kit(B), bone = await dye((await open('e_colossus')).tex, { tint: [0.93, 0.87, 0.72], k: 0.85, bright: 1.1, size: 512 }), eye = await flat(255, 60, 40), b = B.bones, H = b.Head, P = [0.3, 0.3, 0.45, 0.45], BN = { key: 'bone', tex: bone, rough: 0.7 };
    K.dye({ tint: [0.8, 0.7, 0.56], k: 0.55, bright: 1.15 }).bend((p, n) => (/Hand/.test(n) ? b[n] ? b[n].map((c, i) => c + (p[i] - c) * 1.9) : p : /Forearm/.test(n) ? [p[0] * 1.12, p[1], p[2] * 1.1] : p));
    for (let i = 0; i < 7; i++) for (const s of [1, -1]) { const t = i / 6, k = 0.75 + 0.55 * Math.sin((t * 0.8 + 0.2) * Math.PI), y = 0.62 - t * 0.85, x = -0.2 - Math.sin(t * 3) * 0.12; K.hang(tube(arc([x, y, 0.02 * s], [x - 0.55 * k, y + 0.38 * k, 0.45 * k * s], [x - 0.15 * k, y + 0.72 * k, 1.12 * k * s], [x + 0.62 * k, y + 0.3 * k, 0.95 * k * s], 14, 0.075, 0.014), { sides: 8, patch: P, rough: 0.18, seed: 7 + i, wraps: 3 }), { bone: t < 0.55 ? 'Spine02' : 'Waist', ...BN }); }
    const sp = arc([-0.1, 0.7, 0], [-0.55, 0.5, 0], [-0.45, -0.2, 0], [-0.75, -0.75, 0], 16, 0.1, 0.035); sp.forEach((p, i) => { K.hang(put(ball(p[3] * 1.35, { rough: 0.6, seed: i + 3, seg: 7, patch: P }), { at: p.slice(0, 3) }), { bone: i < 8 ? 'Spine02' : 'Waist', ...BN }); K.hang(put(shard(0.3 - i * 0.012, 0.05, { sides: 4, seed: i + 1, patch: P }), { at: p.slice(0, 3), turn: [0, 0, 55 + i * 4] }), { bone: i < 8 ? 'Spine02' : 'Waist', ...BN }); });
    for (const s of [1, -1]) { K.hang(tube(arc([H[0] + 0.06, H[1] + 0.02, H[2] + 0.09 * s], [H[0] + 0.45, H[1] - 0.35, H[2] + 0.4 * s], [H[0] + 1.05, H[1] - 0.05, H[2] + 0.42 * s], [H[0] + 0.98, H[1] + 0.72, H[2] + 0.2 * s], 18, 0.085, 0.012), { sides: 9, patch: P, wraps: 4 }), { bone: 'Head', ...BN }); K.hang(tube(arc([H[0], H[1] + 0.14, H[2] + 0.08 * s], [H[0] - 0.1, H[1] + 0.5, H[2] + 0.5 * s], [H[0] + 0.2, H[1] + 0.35, H[2] + 0.75 * s], [H[0] + 0.42, H[1] + 0.02, H[2] + 0.6 * s], 14, 0.075, 0.012), { sides: 8, patch: P, wraps: 4, rough: 0.12 }), { bone: 'Head', ...BN }); K.hang(put(ball(0.03, { seg: 8 }), { at: [H[0] + 0.12, H[1] + 0.09, H[2] + 0.05 * s] }), { bone: 'Head', key: 'eye', tex: eye, glow: [1, 0.2, 0.12] }); }
    return K.save('bk_oldwant', out);
  },
  // The Seneschal. "He's tall, he's made of thread, and he's holding a staff like it's the most important job under the sun." The key of every door in the Pale Keep hangs round him on threads of his own.
  async seneschal(out) {
    const B = await open('b_herald'), K = new Kit(B), A = await open('b_asker'), white = await dye(A.tex, { tint: [0.93, 0.89, 1], k: 0.75, bright: 1.25, size: 512 }), silver = await dye((await open('e_echo')).tex, { tint: [0.86, 0.84, 1], k: 0.6, bright: 1.3, size: 512 }), thread = await flat(214, 188, 255), P = [0.4, 0.4, 0.55, 0.55], S = { key: 'silver', tex: silver, metal: 0.45, rough: 0.4 };
    K.dye({ tint: [0.93, 0.88, 1], k: 0.78, bright: 1.15 }); const b = B.bones, H = b.Head, h = b.R_Hand; K.drop((p, n) => n === 'Head' && p[1] > H[1] - 0.02); // "His face is thread." A head wound of it, with nothing under
    K.hang(put(ball(0.135, { seg: 14, sq: [0.92, 1.25, 0.86] }), { at: [H[0] + 0.03, H[1] + 0.12, H[2]] }), { bone: 'Head', key: 'white', tex: white }); K.hang(tube(Array.from({ length: 150 }, (_, i) => { const t = i / 149, y = -1 + 2 * t, r = Math.sqrt(Math.max(0, 1 - y * y)) * 0.13 + 0.012, a = t * Math.PI * 2 * 13; return [H[0] + 0.03 + Math.cos(a) * r * 0.94, H[1] + 0.12 + y * 0.168 + Math.sin(a * 0.5) * 0.012, H[2] + Math.sin(a) * r * 0.88, 0.0095]; }), { sides: 5 }), { bone: 'Head', key: 'thread', tex: thread, glow: [0.5, 0.4, 0.8] });
    K.hang(tube([[h[0] + 0.04, h[1] - 0.95, h[2], 0.026], [h[0] + 0.04, h[1] + 0.95, h[2], 0.022]], { sides: 8 }), { bone: 'R_Hand', key: 'white', tex: white }); K.hang(put(ball(0.07, { seg: 10 }), { at: [h[0] + 0.04, h[1] + 0.99, h[2]] }), { bone: 'R_Hand', key: 'silver', tex: silver, metal: 0.45, rough: 0.4 });
    const train = cut(A, (p) => p[1] < 0.12); K.hang(put(train, { from: [0.05, -1, 0], at: [-0.1, -1, 0], size: [1.4, 1.05, 1.35] }), { skin: (p) => [['Hip', 1]], key: 'white', tex: white }); K.hang(put(train, { from: [0.05, -1, 0], at: [-0.42, -1, 0], size: [1.7, 0.7, 1.5], turn: [0, 180, 0] }), { bone: 'Hip', key: 'white', tex: white });
    const c = [-0.26, 0.72, 0], r = 0.86, ring = Array.from({ length: 48 }, (_, i) => { const a = (i / 48) * Math.PI * 2; return [c[0], c[1] + Math.cos(a) * r, c[2] + Math.sin(a) * r, 0.035]; }); K.hang(tube(ring, { sides: 8, patch: P, close: true, wraps: 8 }), { bone: 'Spine02', ...S });
    for (let i = 0; i < 11; i++) { const a = (i / 11) * Math.PI * 2 + 0.28, k = 0.62 + (i % 3) * 0.16; K.hang(put(key(P), { at: [c[0], c[1] + Math.cos(a) * r, c[2] + Math.sin(a) * r], turn: [(a * 180) / Math.PI, 0, 0], size: k }), { bone: 'Spine02', ...S }); }
    for (let i = 0; i < 9; i++) { const a = -1.3 + (i / 8) * 2.6; K.hang(tube(arc([-0.12, 0.4, 0], [-0.3, 0.5, Math.sin(a) * 0.3], [-0.3, 0.7 + Math.cos(a) * 0.4, Math.sin(a) * 0.6], [c[0], c[1] + Math.cos(a) * r, Math.sin(a) * r], 8, 0.008, 0.008), { sides: 4 }), { bone: 'Spine02', key: 'thread', tex: thread, glow: [0.5, 0.4, 0.8] }); }
    return K.save('bk_seneschal', out);
  },
  // The Circle's Keeper. "There's a circle at the north watchtower, with wards around it and someone guarding them." The wards are the stones, and they stand round him by themselves, upright whatever he does.
  async circlekeeper(out) {
    const B = await open('e_shaman'), K = new Kit(B), st = await dye((await open('b_grindstone')).tex, { tint: [0.4, 0.36, 0.48], k: 0.7, bright: 1.1, size: 512 }), rune = await flat(255, 120, 40), P = [0.25, 0.25, 0.5, 0.5]; K.dye({ tint: [0.36, 0.26, 0.5], k: 0.6, bright: 1.05 });
    for (let i = 0; i < 9; i++) { const a = -2.35 + (i / 8) * 4.7, h = 0.9 + 0.42 * Math.cos(a * 0.6), r = 1.02, at = [-0.34 + Math.abs(Math.sin(a * 0.5)) * 0.35, 0.3 + Math.cos(a) * r, Math.sin(a) * r]; const S = put(join(shardBox(h * 0.62, 0.17, i + 4, P)), { at, turn: [(a * 180) / Math.PI, 0, 0] }); K.hang(S, { bone: 'Root', key: 'stone', tex: st, rough: 0.95 }); const T = { at, turn: [(a * 180) / Math.PI, 0, 0] }, G = { bone: 'Root', key: 'rune', tex: rune, glow: [1, 0.42, 0.1] }; for (const [y, z, sy, sz, tr] of [[0.2, -0.035, 0.2, 0.026, 14], [0.2, 0.035, 0.2, 0.026, -14], [0.4, 0, 0.055, 0.055, 45]]) K.hang(put(put(box([0, 0, 1, 1]), { size: [0.014, h * sy, sz === 0.055 ? h * sy : sz], at: [0.1, h * y, z], turn: [tr, 0, 0] }), T), G); }
    return K.save('bk_circlekeeper', out);
  },
  // Marshal Ondra. The only one of the Unbound who still dresses for parade: a hero's height, in plate, her standard on her back.
  async ondra(out) {
    const B = await open('e_answered'), K = new Kit(B), b = B.bones, red = await dye(B.tex, { tint: [0.6, 0.12, 0.12], k: 0.9, bright: 0.95, size: 512 }), steel = await dye((await open('e_edric')).tex, { size: 512 }), fire = await flat(255, 140, 50), P = [0.4, 0.4, 0.55, 0.55];
    K.dye({ tint: [0.42, 0.13, 0.15], k: 0.72, bright: 0.86 }); K.hang(tube([[-0.24, -0.3, 0.12, 0.022], [-0.36, 2.05, 0.12, 0.018]], { sides: 7, patch: P }), { bone: 'Spine02', key: 'steel', tex: steel, metal: 0.4 }); K.hang(tube([[-0.35, 1.92, -0.12, 0.016], [-0.35, 1.92, 0.82, 0.016]], { sides: 6, patch: P }), { bone: 'Spine02', key: 'steel', tex: steel, metal: 0.4 }); K.hang(put(flag(0.72, 1.35, [0.3, 0.3, 0.6, 0.6], 9), { at: [-0.35, 1.9, 0.44] }), { bone: 'Spine02', key: 'red', tex: red }); K.hang(put(shard(0.3, 0.05, { sides: 4, patch: P }), { at: [-0.36, 2.03, 0.12] }), { bone: 'Spine02', key: 'fire', tex: fire, glow: [1, 0.45, 0.12] });
    for (const s of ['L', 'R']) for (let i = 0; i < 3; i++) { const z = s === 'R' ? 1 : -1, u = b[`${s}_Upperarm`]; K.hang(put(shard(0.26 - i * 0.05, 0.055, { sides: 5, seed: i + 2, patch: P }), { at: [u[0] - 0.04 + i * 0.03, u[1] + 0.05 - i * 0.05, u[2] + (0.02 + i * 0.05) * z], turn: [(38 + i * 20) * z, 0, 0] }), { bone: `${s}_Clavicle`, key: 'steel', tex: steel, metal: 0.4 }); }
    const H = b.Head; K.hang(put(plume(0.62), { at: [H[0] - 0.03, H[1] + 0.27, H[2]] }), { bone: 'Head', key: 'red', tex: red });
    return K.save('bk_ondra', out);
  },
  // The one who came out when the breach was opened. "Who shut me in?" The irons are still on it: the collar, the cuffs, what is left of the chains, and the bars it broke, where they went in.
  async breachlord(out) {
    const B = await open('e_colossus'), K = new Kit(B), R = rnd(14), b = B.bones, iron = await dye((await open('b_warden')).tex, { tint: [0.4, 0.36, 0.36], k: 0.7, bright: 1.2, size: 512 }), hot = await flat(255, 120, 40), P = [0.35, 0.35, 0.5, 0.5], on = { key: 'iron', tex: iron, metal: 0.4, rough: 0.55 };
    K.dye({ tint: [0.34, 0.26, 0.24], k: 0.82, bright: 0.95 }); const N = b.NeckTwist01, link = (at, turn, bone, k = 1) => K.hang(put(tube(Array.from({ length: 10 }, (_, q) => { const a = (q / 10) * Math.PI * 2; return [Math.cos(a) * 0.05 * k, Math.sin(a) * 0.08 * k, 0, 0.018 * k]; }), { sides: 5, patch: P, close: true }), { at, turn }), { ...on, bone });
    for (const [y, r] of [[0.0, 0.34], [0.08, 0.32]]) K.hang(tube(Array.from({ length: 22 }, (_, i) => { const a = (i / 22) * Math.PI * 2; return [N[0] + 0.03 + Math.cos(a) * r, N[1] - 0.02 + y + Math.cos(a) * -0.05, N[2] + Math.sin(a) * r, 0.05]; }), { sides: 7, patch: P, close: true }), { ...on, bone: 'Spine02' });
    for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2 + 0.2; K.hang(put(shard(0.24, 0.045, { sides: 4, seed: i + 1, patch: P }), { at: [N[0] + 0.03 + Math.cos(a) * 0.36, N[1] + 0.02 - Math.cos(a) * 0.05, N[2] + Math.sin(a) * 0.36], turn: [Math.sin(a) * 78, 0, -Math.cos(a) * 78] }), { ...on, bone: 'Spine02' }); }
    for (const s of ['L', 'R']) { const h = b[`${s}_Hand`], f = b[`${s}_Forearm`], z1 = Math.sign(h[2]); for (const t of [0.62, 0.8]) { const c = f.map((v, i) => v + (h[i] - v) * t); K.hang(tube(Array.from({ length: 16 }, (_, i) => { const a = (i / 16) * Math.PI * 2; return [c[0] + Math.cos(a) * 0.2, c[1], c[2] + Math.sin(a) * 0.2, 0.05]; }), { sides: 6, patch: P, close: true }), { ...on, bone: `${s}_Forearm` }); } for (let i = 0; i < 6; i++) link([h[0] - 0.12, h[1] + 0.02 - i * 0.115, h[2] + z1 * 0.17], [0, i % 2 ? 90 : 0, 0], `${s}_Forearm`); }
    // the bars that went in and never came out
    for (const [at, turn, L] of [[[-0.18, 0.42, 0.2], [24, 0, 40], 1.05], [[-0.2, 0.36, -0.12], [-16, 0, 52], 0.95], [[-0.16, 0.18, 0.34], [48, 0, 34], 0.8], [[-0.15, 0.14, -0.36], [-52, 0, 30], 0.85], [[-0.22, 0.02, 0.05], [4, 0, 68], 0.7]]) K.hang(put(tube([[0, -0.1, 0, 0.042], [0, L * 0.55, 0, 0.04], [L * 0.12, L, 0.02, 0.014]], { sides: 6, patch: P }), { at, turn }), { ...on, bone: 'Spine02' });
    for (const z of [0.07, -0.07]) K.hang(put(ball(0.024, { seg: 6 }), { at: [b.Head[0] + 0.17, b.Head[1] + 0.12, b.Head[2] + z] }), { bone: 'Head', key: 'hot', tex: hot, glow: [1, 0.45, 0.14] });
    return K.save('bk_breachlord', out);
  },
  // The Ash Mother. "The first wolf they put the ash in, grown huge on it. Every grey wolf is her litter." (A body of its own: roster.json bk2_ashmother, 65 credits. It came standing at an angle, on bones of
  // its own number: it is turned, drawn onto the wolf's joints and hung on the wolf's bones, so it runs, bites and falls as her litter does.)
  async ashmother(out) {
    const B = await open('e_wolf'), K = new Kit(B), b = B.bones, N = await open(RAW('ashmother')), T = (n) => `tripo::${n}`, turn = { from: [0, 0, 0], at: [-0.02, -0.73, 0], size: 2.05, turn: [0, -49, 0] }, M = put(N, turn);
    const at = (n) => put({ pos: [N.bones[n]], uv: [[0, 0]], idx: [] }, turn).pos[0], pairs = [['Spine_0', 'Spine_0'], ['Spine_1', 'Spine_2'], ['Head_0', 'Head_0'], ['Head_2', 'Head_3'], ['0_Right_Limb_0', '0_Right_Limb_0'], ['0_Right_Limb_1', '0_Right_Limb_1'], ['0_Right_Limb_2', '0_Right_Limb_2'], ['0_Right_Limb_3', '0_Right_Limb_3'], ['0_Left_Limb_0', '0_Left_Limb_1'], ['0_Left_Limb_1', '0_Left_Limb_2'], ['0_Left_Limb_2', '0_Left_Limb_3'], ...[0, 1, 2, 3].flatMap((i) => [[`1_Left_Limb_${i}`, `1_Left_Limb_${i}`], [`1_Right_Limb_${i}`, `1_Right_Limb_${i}`]]), ['Tail_0', 'Tail_0']].map(([a, c]) => [at(T(a)), b[T(c)]]); pairs.push([at('bone_13'), b[T('0_Left_Limb_0')]]);
    if (process.env.SHOW) for (const [a, c] of pairs) console.log(a.map((v) => v.toFixed(2)).join(','), '->', c.map((v) => v.toFixed(2)).join(','));
    M.pos = M.pos.map((p) => { let w = 0.6, d = [0, 0, 0]; for (const [a, c] of pairs) { const r = 1 / ((p[0] - a[0]) ** 2 + (p[1] - a[1]) ** 2 + (p[2] - a[2]) ** 2 + 0.006); w += r; for (let k = 0; k < 3; k++) d[k] += r * (c[k] - a[k]); } return p.map((v, k) => v + (k === 2 ? 0.8 : 1) * d[k] / w); }); M.nor = null;
    const limb = (n, z) => [0, 1, 2].map((i) => [T(`${n}_Limb_${i}`), T(`${n}_Limb_${i}`), T(`${n}_Limb_${i + 1}`)]).concat([[T(`${n}_Limb_3`), T(`${n}_Limb_3`), V3(b[T(`${n}_Limb_3`)], [0.14, -0.04, 0])]]);
    K.drop(() => true); K.hang(M, { key: 'ash', rough: 0.95, tex: await dye(N.tex, { size: 1024, bright: 1.15 }), skin: nearest(b, [[T('Spine_0'), T('Tail_0'), T('Spine_0'), 0.8], [T('Spine_1'), T('Spine_0'), T('Spine_2'), 0.75], [T('Spine_3'), T('Spine_2'), T('Head_0'), 0.7], [T('Head_0'), T('Head_0'), T('Head_1'), 0.9], [T('Head_2'), T('Head_1'), V3(b[T('Head_3')], [0.25, -0.05, 0]), 0.9], ...limb('0_Left'), ...limb('0_Right'), ...limb('1_Left'), ...limb('1_Right'), [T('Tail_0'), T('Tail_0'), T('Tail_1')], [T('Tail_2'), T('Tail_1'), V3(b[T('Tail_2')], [-0.2, -0.2, 0])]], 5) });
    const ember = await emberOf(N.tex, 1024); K.parts[K.parts.length - 1].o.glow = [1, 1, 1]; K.parts[K.parts.length - 1].o.glowTex = ember;
    return K.save('bk_ashmother', out);
  },
};
const V3 = (a, b) => a.map((v, i) => v + b[i]);

/** A block, one metre each way, about its middle. */
function box(P) { const c = [[-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1], [-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]].map((v) => v.map((x) => x / 2)), f = [[0, 3, 2, 1], [4, 5, 6, 7], [0, 1, 5, 4], [3, 7, 6, 2], [1, 2, 6, 5], [0, 4, 7, 3]], o = { pos: [], uv: [], idx: [] }; for (const q of f) { const b = o.pos.length; q.forEach((i, k) => { o.pos.push(c[i]); o.uv.push([k === 0 || k === 3 ? P[0] : P[2], k < 2 ? P[1] : P[3]]); }); o.idx.push(b, b + 1, b + 2, b, b + 2, b + 3); } return o; }
/** Cloth hanging from its top edge (w across z, h down), a little blown. */
function flag(w, h, P, n = 7) { const o = { pos: [], uv: [], idx: [] }; for (let j = 0; j <= n; j++) for (let i = 0; i <= 4; i++) { const u = i / 4, v = j / n, cutv = v === 1 ? (i % 2 ? 0.07 : -0.05) : 0; o.pos.push([-0.16 * v * v - 0.05 * Math.sin(v * 7 + u * 3) * v, -h * (v + cutv), (u - 0.5) * w * (1 - 0.06 * Math.sin(v * 5))]); o.uv.push([P[0] + (P[2] - P[0]) * u, P[1] + (P[3] - P[1]) * v]); } for (let j = 0; j < n; j++) for (let i = 0; i < 4; i++) { const a = j * 5 + i; o.idx.push(a, a + 5, a + 1, a + 1, a + 5, a + 6); } return o; }
/** A key hanging from its ring: bow, shaft, bit (about 0.6 long, going up). */
function key(P) { const bow = Array.from({ length: 16 }, (_, i) => { const a = (i / 16) * Math.PI * 2; return [0, 0.1 + Math.cos(a) * 0.085, Math.sin(a) * 0.085, 0.022]; }); return join(tube(bow, { sides: 6, patch: P, close: true }), tube([[0, 0.18, 0, 0.024], [0, 0.62, 0, 0.02]], { sides: 6, patch: P }), put(box(P), { at: [0, 0.55, 0.07], size: [0.03, 0.06, 0.12] }), put(box(P), { at: [0, 0.45, 0.055], size: [0.03, 0.05, 0.09] })); }
/** A standing stone, rough. */
function shardBox(h, w, seed, P) { const R = rnd(seed), B = box(P); B.pos = B.pos.map(([x, y, z]) => [x * w * 0.7 * (0.85 + R() * 0.3), (y + 0.5) * h * (0.92 + R() * 0.14), z * w * 1.5 * (y > 0 ? 0.72 : 1) * (0.88 + R() * 0.24)]); return B; }
/** A crest of hair, front to back. */
function plume(s) { const o = []; for (let i = 0; i < 9; i++) { const t = i / 8; o.push(tube(arc([0.12 - t * 0.2, 0, 0], [0.1 - t * 0.25, 0.3 * s, 0], [-0.3 * s - t * 0.2, 0.55 * s - t * 0.12, 0], [-0.62 * s - t * 0.12, 0.05 - t * 0.35, (i % 3 - 1) * 0.05], 8, 0.03, 0.006), { sides: 5, patch: [0.4, 0.4, 0.5, 0.5] })); } return join(o); }
/** A body's picture made night, with stars in it. */
async function stars(buf, size) { const { default: sharp } = await import('sharp'), d = await dye(buf, { tint: [0.1, 0.09, 0.2], k: 0.9, bright: 0.7, size }), R = rnd(99); let s = ''; for (let i = 0; i < 520; i++) { const r = 0.6 + R() * R() * 3.2, c = R() < 0.2 ? '#ffb070' : R() < 0.4 ? '#b8c8ff' : '#fff'; s += `<circle cx="${(R() * size).toFixed(1)}" cy="${(R() * size).toFixed(1)}" r="${r.toFixed(1)}" fill="${c}" opacity="${(0.4 + R() * 0.6).toFixed(2)}"/>`; } return sharp(d).composite([{ input: Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}">${s}</svg>`) }]).webp({ quality: 88 }).toBuffer(); }

/** A roof beam: half its length, how wide, how thick, how far its ends turn up. */
function sweep(L, w, h, up, P, n = 14) { const o = { pos: [], uv: [], idx: [] }; for (let i = 0; i <= n; i++) { const t = (i / n) * 2 - 1, y = t * t * t * t * up + t * t * up * 0.35, z = t * L; for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1], [-1, -1]]) { o.pos.push([(a * w) / 2, y + (b * h) / 2, z]); o.uv.push([P[0] + (P[2] - P[0]) * (a > 0 ? 1 : 0), P[1] + (P[3] - P[1]) * Math.abs(t)]); } } for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) { const a = i * 5 + k, b = a + 5; o.idx.push(a, a + 1, b, b, a + 1, b + 1); } const e = n * 5; o.idx.push(0, 2, 1, 0, 3, 2, e, e + 1, e + 2, e, e + 2, e + 3); return o; }

/** What of a picture is on fire (its orange), alone on black: the light a body gives of itself. */
async function emberOf(buf, size) { const { default: sharp } = await import('sharp'), { data, info } = await sharp(buf).resize(size, size, { fit: 'fill' }).removeAlpha().raw().toBuffer({ resolveWithObject: true }); for (let i = 0; i < data.length; i += 3) { const r = data[i], g = data[i + 1], b = data[i + 2], hot = Math.max(0, Math.min(1, (r - 150) / 70)) * Math.max(0, Math.min(1, (r - b - 90) / 60)); data[i] = r * hot; data[i + 1] = g * hot * 0.9; data[i + 2] = b * hot * 0.5; } return sharp(data, { raw: { width: info.width, height: info.height, channels: 3 } }).webp({ quality: 80 }).toBuffer(); }
