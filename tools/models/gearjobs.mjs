// (1.71.14) The gear icons' list: every picture an item can have (src/ui/itemicons.js gearKey), the model it is rendered
// from, and the colours it is made of. Ko Ko, 10 December 2026: "can we get non-drawn icons for all the gear?"
//   node tools/models/gearjobs.mjs > /tmp/jobs.json && python3 tools/models/gearicons.py /tmp/jobs.json
// Weapons are laid by the tip, butt and guard the game measured for holding them (src/render/rigged.js WEAPON_MODELS).
import { readFileSync } from 'node:fs';
import { GEAR_MATS } from '../../src/ui/itemicons.js';
const { MAT, TRAINING, IMMORTAL, SET_MAT, IMM_MAT, ETERNAL_MAT } = GEAR_MATS;

const MEASURED = {};
for (const m of readFileSync(new URL('../../src/render/rigged.js', import.meta.url), 'utf8').matchAll(/url: 'models\/(w_[a-z_]+)\.glb', tip: (\[[^\]]*\]), butt: (\[[^\]]*\])([^\n]*?side: (\[[^\]]*\]))?/g)) {
  if (!MEASURED[m[1]]) MEASURED[m[1]] = { tip: JSON.parse(m[2]), butt: JSON.parse(m[3]), ...(m[5] ? { side: JSON.parse(m[5]) } : {}) };
}
// each tier's weapon, by its name (Frostbrand is the ice blade, Sunscar Scimitar the curved one ...)
const WEAPON = {
  warrior: ['w_sword', 'w_sword', 'w_sword_fine', 'w_sword_fine', 'w_icesword', 'w_cutlass', 'w_demonblade', 'w_sword_ancient', 'w_bulsword', 'w_sword_ancient'],
  rogue: ['w_dagger', 'w_dagger', 'w_dagger_fine', 'w_dagger_fine', 'w_kunai', 'w_dagger_ancient', 'w_kunai', 'w_dagger_fine', 'w_asdagger', 'w_dagger_ancient'],
  mage: ['w_staff', 'w_staff', 'w_staff_fine', 'w_leystaff', 'w_froststaff', 'w_firestaff', 'w_staff_ancient', 'w_leystaff', 'w_staff_ancient', 'w_staff_ancient'],
  archer: Array(10).fill('i_bow'),
};
// a set's weapon is its subclass's own
const SET_WEAPON = { bloodbound: 'w_beraxe', wardstone: 'w_bulsword', farsight: 'i_bow', galeborn: 'i_bow', nightcut: 'w_asdagger', veilweave: 'w_katana', ashen: 'w_firestaff', rimeheart: 'w_froststaff' };
const SET_CLS = { bloodbound: 'warrior', wardstone: 'warrior', farsight: 'archer', galeborn: 'archer', nightcut: 'rogue', veilweave: 'rogue', ashen: 'mage', rimeheart: 'mage' };
const ARMOUR = { helm: ['i_helm', { yaw: 0.35, pitch: 0.1 }], chest: ['i_chest', { yaw: 0.4 }], boots: ['i_boots', { yaw: 0.6 }], ring: ['i_ring', { yaw: 0.3, pitch: 0.5, zoom: 0.84 }] };

// models that already look like what they are made of (the ice blade, the fire staff) keep most of their own colours
const OWN = { w_icesword: 0.15, w_froststaff: 0.15, w_firestaff: 0.1, w_beraxe: 0.25, w_edric: 0 };
const dark = (h) => { const n = parseInt(h.slice(1), 16); return ((n >> 16) & 255) + ((n >> 8) & 255) + (n & 255) < 200; };
// tint toward the material, its accent glowing more the finer it is
const look = (mat, glow) => ({ tint: mat.f, by: 0.62, ...(glow > 0 ? { glow: mat.a, glowK: glow + (dark(mat.f) ? 0.12 : 0) } : {}) });
function weapon(model, cls, mat, glow, extra = {}) {
  const o = { ...look(mat, glow), ...(model in OWN ? { by: OWN[model] } : {}), ...extra };
  if (model === 'i_bow') return [model, { ...o, yaw: Math.PI / 2 }];
  const pair = cls === 'rogue' && model !== 'w_katana' && model !== 'w_asdagger'; // (the curved one alone: two made a ring)
  return [model, { ...o, ...(MEASURED[model] || { diag: true }), ...(pair ? { pair: true } : {}), ...(model === 'w_demonblade' ? { glowK: (o.glowK || 0) + 0.25 } : {}) }];
}

const jobs = [];
const add = (key, [model, opts]) => jobs.push([key, model, opts]);
const tierGlow = (t) => (t >= 3 ? 0.1 + 0.03 * (t - 3) : 0);
for (const cls in WEAPON) {
  WEAPON[cls].forEach((model, t) => add(`w_${cls}_${t}`, weapon(model, cls, MAT[t], tierGlow(t))));
  add(`w_${cls}_t`, weapon(WEAPON[cls][0], cls, TRAINING, 0));
}
for (const slot in ARMOUR) for (let t = 0; t < 10; t++) add(`a_${slot}_${t}`, [ARMOUR[slot][0], { ...ARMOUR[slot][1], ...look(MAT[t], tierGlow(t)) }]);
for (const set in SET_MAT) {
  add(`s_${set}_weapon`, weapon(SET_WEAPON[set], SET_CLS[set], SET_MAT[set], 0.12));
  for (const slot in ARMOUR) add(`s_${set}_${slot}`, [ARMOUR[slot][0], { ...ARMOUR[slot][1], ...look(SET_MAT[set], 0.12) }]);
}
// Immortals: gold, each with its own light
const IMM_WEAPONS = { stormcaller: ['w_sword_immortal', 'warrior'], stormstring: ['i_bow', 'archer'], nightfang: ['w_dagger_immortal', 'rogue'], wishfall: ['w_staff_immortal', 'mage'], edric: ['w_edric', 'warrior'] };
const IMM_ARMOUR = { undying: 'helm', unwished: 'helm', retribution: 'chest', sporeheart: 'chest', slipstream: 'boots', oathsignet: 'ring', bluetrim: 'ring', timekeeper: 'ring' };
const IMM_LIGHT = { stormcaller: '#ffe25a', stormstring: '#9fd8ff', wishfall: '#fff2b0', undying: '#fff6d6', retribution: '#ff8a5a', slipstream: '#d6fff0', oathsignet: '#ff6a74', timekeeper: '#8fd6ff' };
// each its own gold, so two Immortal rings are told apart
const IMM_GOLD = { unwished: '#efe3b0', retribution: '#f0a050', sporeheart: '#c8d070', slipstream: '#bfe6c8', oathsignet: '#e07a5a', timekeeper: '#ffe08a' };
const immMat = (k) => { const m = IMM_MAT[k] || IMMORTAL; return { ...m, f: IMM_GOLD[k] || m.f, a: IMM_LIGHT[k] || m.a }; };
for (const k in IMM_WEAPONS) { const [model, cls] = IMM_WEAPONS[k]; add(`imm_${k}`, weapon(model, cls, immMat(k), k === 'edric' ? 0 : 0.2, k === 'edric' ? {} : { by: 0.5 })); }
for (const k in IMM_ARMOUR) { const slot = IMM_ARMOUR[k]; add(`imm_${k}`, [ARMOUR[slot][0], { ...ARMOUR[slot][1], ...look(immMat(k), 0.2) }]); }
// Eternals: white and red
const ET_WEAPON = { warrior: 'w_sword_immortal', archer: 'i_bow', rogue: 'w_dagger_immortal', mage: 'w_staff_immortal' };
for (const cls in ET_WEAPON) add(`et_${cls}`, weapon(ET_WEAPON[cls], cls, ETERNAL_MAT, 0.3, { by: 0.7 }));
for (const slot in ARMOUR) add(`et_${slot}`, [ARMOUR[slot][0], { ...ARMOUR[slot][1], ...look(ETERNAL_MAT, 0.3), by: 0.7 }]);
// (1.71.15) Ko Ko: "make the eternal gear and immortal more unique and look cooler". Each Immortal and Eternal gets touches
// of its own, placed in the picture's own space (the object one unit across, [0.5, 0.5] its top right): other models of
// the game's set (wings, the laurel, the phoenix, a star stone, a dagger) and light (gearicons.html FX).
const GOLD = { tint: '#ffd24a', by: 0.55 }, WHITE = { tint: '#fff0f0', by: 0.35, glow: '#ff3d4f', glowK: 0.12 };
const ET = (more = {}) => ({ rim: '#ff3d4f', rimK: 3.2, ...more, fx: [{ type: 'halo', c: '#ff2038', k: 0.7, r: 1.3 }, ...(more.fx || []), { type: 'motes', c: '#ff7a8a', n: 12, seed: 11, size: 0.045 }] });
const SPECIAL = {
  imm_stormcaller: { rim: '#9fd8ff', rimK: 3, zoom: 1.12, fx: [{ type: 'halo', c: '#6fb8ff', k: 0.5, r: 1.2, t: [0.15, 0.15, -0.8] },
    { type: 'bolt', a: [-0.12, -0.02], b: [0.5, 0.52], c: '#7fc8ff', seed: 3 }, { type: 'bolt', a: [0.08, 0.2], b: [0.36, 0.6], c: '#ffe25a', core: '#fffbe0', seed: 9, branch: 1, w: 0.005 },
    { type: 'motes', c: '#ffe25a', n: 10, box: [-0.1, 0.55, -0.05, 0.55] }, { type: 'glint', c: '#dff2ff', r: 0.35, t: [0.42, 0.44, 0.4] }] },
  imm_stormstring: { rim: '#9fd8ff', rimK: 3, zoom: 1.12, fx: [{ type: 'halo', c: '#6fb8ff', k: 0.45, r: 1.2 },
    { type: 'bolt', a: [-0.52, -0.12], b: [0.56, 0.14], c: '#7fc8ff', seed: 4, jag: 0.08, branch: 1 }, { type: 'glint', c: '#dff2ff', r: 0.32, t: [0.54, 0.14, 0.4] }, { type: 'motes', c: '#ffe25a', n: 8 }] },
  imm_nightfang: { rim: '#b080ff', rimK: 3.4, zoom: 1.12, fx: [{ type: 'halo', c: '#6a2aba', k: 0.75, r: 1.25 },
    { type: 'ring', r: 0.2, w: 0.016, arc: Math.PI * 1.15, rz: 2.3, t: [0, 0.3, -0.3], c: '#c9a8ff', core: '#f4ecff' }, { type: 'motes', c: '#c9a8ff', n: 16, seed: 3, glint: false, size: 0.06 }] },
  imm_wishfall: { rim: '#fff2b0', zoom: 1.12, fx: [{ type: 'halo', c: '#ffd96a', k: 0.5, r: 1.1, t: [0.3, 0.3, -0.8] },
    { type: 'streaks', c: '#fff2b0', dir: [-1, -1], t: [0.4, 0.42], n: 4, len: 0.55, spread: 0.12, th: 0.03 }, { type: 'glint', c: '#fffbe6', r: 0.5, t: [0.4, 0.42, 0.45] }, { type: 'motes', c: '#ffe08a', n: 10, box: [-0.2, 0.55, -0.1, 0.55] }] },
  imm_edric: { rim: '#4a7aff', rimK: 3, fx: [{ type: 'halo', c: '#3a6aff', k: 0.5, r: 1.1 }, { type: 'motes', c: '#8fb0ff', n: 10 }, { type: 'glint', c: '#dfe8ff', r: 0.3, t: [0.43, 0.45, 0.4] }] },
  imm_undying: { zoom: 1.42, add: [{ m: 'fx_laurel', s: 1.18, rx: 1.35, t: [0, 0.04, -0.45], ...GOLD }],
    fx: [{ type: 'rays', c: '#ffe08a', k: 0.4, r: 1.7 }, { type: 'ring', r: 0.22, w: 0.012, rx: 1.25, t: [0, 0.64, 0], c: '#ffe08a', core: '#fffbe6' }, { type: 'motes', c: '#fff2b0', n: 8 }] },
  imm_unwished: { zoom: 1.35, fx: [{ type: 'halo', c: '#ffe8a0', k: 0.4, r: 1.2 }, { type: 'ring', r: 0.2, w: 0.01, arc: Math.PI * 1.25, rx: 1.25, rz: 0.4, t: [-0.04, 0.62, 0], c: '#fff2c0', core: '#ffffff' },
    { type: 'motes', c: '#fff6d6', n: 26, seed: 5, box: [0.15, 0.68, -0.15, 0.62], size: 0.04 }] },
  imm_retribution: { rim: '#ff6a3a', rimK: 3.2, zoom: 1.2, fx: [{ type: 'rays', c: '#ff6a3a', k: 0.85, r: 1.75, n: 12 }, { type: 'halo', c: '#ff8a5a', k: 0.45, r: 1.1 }, { type: 'motes', c: '#ffb070', n: 10, seed: 9 }] },
  imm_sporeheart: { rim: '#8ae0a0', rimK: 3, zoom: 1.2, fx: [{ type: 'halo', c: '#4adf7a', k: 0.5, r: 1.2 }, { type: 'gem', c: '#5aff8a', r: 0.075, t: [0.02, 0.06, 0.55] },
    { type: 'motes', c: '#9aff9a', n: 20, seed: 13, glint: false, size: 0.05, box: [-0.62, 0.62, -0.55, 0.62] }] },
  imm_slipstream: { rim: '#9ff0d8', rimK: 3, zoom: 1.35, add: [{ m: 'fx_wings', s: 0.95, ry: Math.PI / 2, rz: 0.12, t: [0.02, 0.28, -0.4], ...GOLD }],
    fx: [{ type: 'streaks', c: '#d6fff0', dir: [1, 0.08], t: [-0.12, -0.2], n: 6, len: 0.75, spread: 0.6 }, { type: 'motes', c: '#d6fff0', n: 8, glint: false }] },
  imm_oathsignet: { rim: '#ff6a74', rimK: 3, zoom: 1.12, add: [{ m: 'w_dagger', s: 0.85, rx: 0.7, rz: -0.98, t: [0.0, 0.02, 0.12], tint: '#b8a8a0', by: 0.4 }],
    fx: [{ type: 'halo', c: '#ff3a4a', k: 0.55, r: 1.2 }, { type: 'bolt', a: [-0.22, -0.3], b: [0.0, -0.05], c: '#ff4a5a', core: '#ffd0d4', jag: 0.08, branch: 1, seed: 6, w: 0.005 }, { type: 'motes', c: '#ff8a90', n: 8 }] },
  imm_bluetrim: { rim: '#4a7aff', rimK: 3, fx: [{ type: 'halo', c: '#3a6aff', k: 0.55, r: 1.15 }, { type: 'gem', c: '#4a8aff', r: 0.08, t: [0.02, 0.36, 0.45] }, { type: 'motes', c: '#8fb0ff', n: 10 }] },
  imm_timekeeper: { rim: '#8fd6ff', zoom: 1.3, fx: [{ type: 'ring', r: 0.58, w: 0.008, ticks: 12, t: [0, 0, -0.6], c: '#8fd6ff', core: '#e8f8ff', k: 0.4 }, { type: 'halo', c: '#6ac0ff', k: 0.4, r: 1.3 },
    { type: 'motes', c: '#bfe8ff', n: 10 }] },
  et_warrior: ET({ zoom: 1.3, add: [{ m: 'fx_wings', s: 0.62, ry: Math.PI / 2, rz: -Math.PI / 4, t: [-0.2, -0.2, -0.15], ...WHITE }],
    fx: [{ type: 'glint', c: '#ffe0e4', r: 0.38, t: [0.43, 0.45, 0.4] }] }),
  et_archer: ET({ zoom: 1.2, fx: [{ type: 'bolt', a: [-0.52, -0.1], b: [0.6, 0.16], c: '#ff3d4f', core: '#fff0f2', jag: 0, branch: 0, steps: 2, w: 0.008 }, { type: 'glint', c: '#fff0f2', r: 0.42, t: [0.6, 0.16, 0.45] }] }),
  et_rogue: ET({ zoom: 1.15, fx: [{ type: 'glint', c: '#ff8a9a', r: 0.5, t: [0, 0.08, 0.5] }, { type: 'ring', r: 0.36, w: 0.008, arc: Math.PI * 0.9, rz: 0.55, t: [0, -0.05, -0.3], c: '#ff3d4f', core: '#fff0f2' }] }),
  et_mage: ET({ zoom: 1.25, add: [{ m: 'fx_phoenix', s: 0.62, ry: 0.5, t: [0.34, 0.36, 0.15] }], fx: [{ type: 'halo', c: '#ff6a2a', k: 0.5, r: 0.8, t: [0.34, 0.36, -0.4] }] }),
  et_helm: ET({ zoom: 1.4, fx: [{ type: 'rays', c: '#ff3d4f', k: 0.35, r: 1.7 }, { type: 'ring', r: 0.24, w: 0.013, arc: Math.PI * 1.8, rx: 1.25, rz: 0.5, t: [0, 0.64, 0], c: '#ff3d4f', core: '#ffffff' }] }),
  et_chest: ET({ zoom: 1.6, add: [{ m: 'fx_wings', s: 1.45, ry: Math.PI / 2, t: [0, 0.12, -0.6], ...WHITE }],
    fx: [{ type: 'gem', c: '#ff3d4f', r: 0.07, t: [0.02, 0.22, 0.55] }] }),
  et_boots: ET({ zoom: 1.5, add: [{ m: 'fx_wings', s: 1.3, ry: Math.PI / 2, t: [0, 0.2, -0.5], ...WHITE }],
    fx: [{ type: 'streaks', c: '#ff5a6a', dir: [1, 0.08], t: [-0.12, -0.25], n: 4, len: 0.6, spread: 0.5 }] }),
  et_ring: ET({ zoom: 1.45, add: [{ m: 'p_wishstar', s: 0.5, rz: 0, t: [0.01, 0.5, 0.15], tint: '#ff5a6a', by: 0.6, glow: '#ff3d4f', glowK: 0.8 }],
    fx: [{ type: 'rays', c: '#ff3d4f', k: 0.35, r: 1.6 }, { type: 'glint', c: '#fff0f2', r: 0.4, t: [0.02, 0.5, 0.45] }] }),
};
for (const j of jobs) if (SPECIAL[j[0]]) j[2] = { ...j[2], ...SPECIAL[j[0]] };
if (process.argv[2] === '--only') { const pre = process.argv[3].split(','); process.stdout.write(JSON.stringify(jobs.filter((x) => pre.some((p) => x[0].startsWith(p))))); process.exit(0); }

// the game's list of them (src/ui/gearkeys.js), so an item only asks for a picture that was made
if (process.argv[2] === '--keys') {
  const { writeFileSync } = await import('node:fs');
  writeFileSync(new URL('../../src/ui/gearkeys.js', import.meta.url), '// (1.71.14) Written by tools/models/gearjobs.mjs --keys: every gear icon in assets/icons/gear.\nexport const GEAR_KEYS = new Set(' + JSON.stringify(jobs.map((x) => x[0])) + ');\n');
}
process.stdout.write(JSON.stringify(jobs));
