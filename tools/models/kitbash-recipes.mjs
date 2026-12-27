// (2.77.5) What each boss is made of (tools/models/kitbash.mjs). Bodies look along +x; +z is their right hand's side; feet at y -1, the top of the head at about +1.
import { open, cut, islands, dye, flat, tube, ball, shard, join, put, rnd, Kit } from './kitbash.mjs';
const arc = (a, b, c, d, n, r0, r1, bow = 1) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n, u = 1 - t; return [0, 1, 2].map((k) => u * u * u * a[k] + 3 * u * u * t * b[k] + 3 * u * t * t * c[k] + t * t * t * d[k]).concat(r0 + (r1 - r0) * t ** bow); });
const lathe = (prof, seg = 28, patch) => tube(prof.map(([y, r]) => [0, y, 0, Math.max(1e-4, r)]), { sides: seg, patch, wraps: 1 });

export const RECIPES = {
  // What Looks Back. "Something vast looks at you." Not one hood but five, on necks as long as a person, and an eye in each: whatever way you go, one of them has turned.
  async lookback(out) {
    const B = await open('b_stillness'), K = new Kit(B), dark = { tint: [0.34, 0.24, 0.5], k: 0.72, bright: 0.72, size: 1024 };
    const hood = cut(B, (p) => p[1] > 0.47), piv = [0.08, 0.5, -0.02], cloth = [0.3, 0.3, 0.45, 0.45], tex = await dye(B.tex, { ...dark, size: 512 }), eye = await flat(214, 176, 255), iris = await flat(30, 6, 60);
    const skirt = cut(B, (p) => p[1] < -0.35);
    K.dye(dark);
    K.hang(put(skirt, { from: [0.05, -1, 0], at: [-0.1, -1, 0], size: [1.75, 1.05, 1.6], turn: [0, 40, 0] }), { bone: 'Hip', key: 'cloth', tex });
    K.hang(put(skirt, { from: [0.05, -1, 0], at: [-0.35, -1, 0], size: [2.1, 0.7, 1.9], turn: [0, 200, 0] }), { bone: 'Hip', key: 'cloth', tex });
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
  // The Walking Cairn. No man of stone: the stones themselves, stacked and walking, with nothing where a face would be.
  async cairnlord(out) {
    const B = await open('e_golem'), K = new Kit(B), R = rnd(77), b = B.bones, tex = await dye((await open('e_crusher')).tex, { tint: [0.62, 0.66, 0.6], k: 0.7, bright: 1.15, size: 512 }), moss = await dye((await open('e_elder_treant')).tex, { size: 512, bright: 0.8 });
    K.drop(() => true); const st = (at, r, sq, bone, seed, turn = [0, 0, 0]) => K.hang(put(ball(r, { rough: 0.95, seed, sq, seg: 9, facet: true, patch: [0.2 + R() * 0.3, 0.2 + R() * 0.3, 0.55, 0.6] }), { at, turn }), { bone, key: 'stone', tex, rough: 0.95 });
    // the trunk: slabs, each a little askew of the one below
    [[-0.12, 0.5, 'Hip', 0.36], [0.08, 0.56, 'Waist', 0.34], [0.3, 0.68, 'Spine01', 0.36], [0.55, 0.78, 'Spine02', 0.38], [0.8, 0.54, 'Spine02', 0.34], [1.0, 0.36, 'NeckTwist01', 0.34], [1.15, 0.24, 'Head', 0.36], [1.27, 0.13, 'Head', 0.5]].forEach(([y, r, bone, h], i) => st([0.08 + (R() - 0.5) * 0.12, y, (R() - 0.5) * 0.12], r, [0.85, h, 1.05], bone, 10 + i, [(R() - 0.5) * 12, R() * 90, (R() - 0.5) * 12]));
    for (const s of ['L', 'R']) { const g = (n) => b[`${s}_${n}`], mid = (p, q, t) => p.map((v, k) => v + (q[k] - v) * t); st(mid(g('Thigh'), g('Calf'), 0.4), 0.27, [0.9, 0.95, 0.9], `${s}_Thigh`, 31); st(mid(g('Calf'), g('Foot'), 0.35), 0.24, [0.9, 1, 0.9], `${s}_Calf`, 33); st(V3(g('Foot'), [0.08, -0.05, 0]), 0.27, [1.3, 0.5, 1], `${s}_Foot`, 35);
      st(V3(g('Upperarm'), [0, 0.08, s === 'R' ? 0.08 : -0.08]), 0.32, [0.9, 0.75, 1], `${s}_Upperarm`, 41); st(mid(g('Upperarm'), g('Forearm'), 0.7), 0.22, [0.85, 1.1, 0.85], `${s}_Upperarm`, 43); st(mid(g('Forearm'), g('Hand'), 0.45), 0.27, [0.95, 1.25, 0.95], `${s}_Forearm`, 45); st(V3(g('Hand'), [0.02, -0.1, 0]), 0.33, [1, 0.8, 0.95], `${s}_Hand`, 47); }
    const canopy = cut(await open('e_elder_treant'), (p) => p[1] > 0.45); K.hang(put(canopy, { from: [0, 0.6, 0], at: [-0.02, 0.86, 0], size: [0.6, 0.28, 0.62] }), { bone: 'Spine02', key: 'moss', tex: moss });
    return K.save('bk_cairnlord', out);
  },
};
const V3 = (a, b) => a.map((v, i) => v + b[i]);
