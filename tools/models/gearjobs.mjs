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
// the game's list of them (src/ui/gearkeys.js), so an item only asks for a picture that was made
if (process.argv[2] === '--keys') {
  const { writeFileSync } = await import('node:fs');
  writeFileSync(new URL('../../src/ui/gearkeys.js', import.meta.url), '// (1.71.14) Written by tools/models/gearjobs.mjs --keys: every gear icon in assets/icons/gear.\nexport const GEAR_KEYS = new Set(' + JSON.stringify(jobs.map((x) => x[0])) + ');\n');
}
process.stdout.write(JSON.stringify(jobs));
