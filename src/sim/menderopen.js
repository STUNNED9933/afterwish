// The Mender's place in the game's tables (sim/mender.js; docs/design/mender.md). Until openMender() is called there is no such class anywhere: no save can name it, no server will take one, nothing drops for it.
import { CONFIG } from '../config.js';
import { CLASSES, CLASS_IDS } from './classes.js';
import { MENDER_CLASS } from './mender.js';
import { WEAPONS, CASTER_CLASSES } from './items.js';
import { PIECE as GEAR_NAMES, WEAPON_TYPE, CLASS_TWO, ATK_SP } from './gear.js';
import { CLASS_STATS } from './apstats.js';
import { MANA } from './mana.js';
import { CLASS_PASSIVES, stat as classStat, treeClass } from './skilltree.js';
import { POWER, NOSPEC_POWER } from './balance.js';
import { Q_PACE, Q_WEIGHT } from './weave.js';
import { QSTR_NAMES, QSTR_ICONS } from './qstring.js';
import { NAMES as ETERNAL } from './eternal.js';

let open = false;
export const menderOpen = () => open;
export function openMender() {
  if (open) return;
  open = true;
  const id = 'mender';
  CLASSES[id] = MENDER_CLASS;
  if (!CLASS_IDS.includes(id)) CLASS_IDS.push(id);
  WEAPONS[id] = { type: 'Bell-Staff', main: 'sp', bonus: ['haste', 'hp', 'crit', 'as'], starter: 'Training Bell-Staff',
    names: ['Cracked Handbell', 'Ash Crook', 'Bronze Bell-Staff', 'Runed Crozier', 'Rimewood Bell', 'Sunscar Censer', 'Gloomcap Crook', 'Stormtoll Staff', 'Obsidian Carillon', 'Starstruck Bell'] };
  CASTER_CLASSES.add(id);
  GEAR_NAMES[id] = { helm: 'Hood', chest: 'Vestment', boots: 'Sandals' };
  WEAPON_TYPE[id] = 'Bell-Staff';
  CLASS_TWO[id] = ['int', 'luk'];
  ATK_SP.add(id);
  CLASS_STATS[id] = ['int', 'luk'];
  MANA.cls[id] = 1.5;
  CLASS_PASSIVES[id] = [
    classStat('md_vow', 'j1', 'Steady Hands', 10, { hpPct: 0.01, dmgTaken: 0.004 }, (lv) => `${Math.round(lv)}% more health, and ${Math.round(4 * lv) / 10}% less from every blow.`),
    classStat('md_mastery', 'j1', 'Bell Mastery', 10, { adPct: 0.015 }, (lv) => `${Math.round(15 * lv) / 10}% more spell power.`),
  ];
  treeClass(id, MENDER_CLASS.abilities);
  for (const T of Object.values(POWER)) if (T.base) T.base[id] = T.base.mage * 1.15;
  NOSPEC_POWER.mid[id] = NOSPEC_POWER.mid.mage; NOSPEC_POWER.late[id] = NOSPEC_POWER.late.mage;
  Q_PACE[id] = 0.56; Q_WEIGHT[id] = 1.12;
  QSTR_NAMES[id] = { type: 'peal', names: ['Peal', 'Peal', 'Great Peal'], says: ['a wave of sound before you', 'a second, back across', 'a great ring all round you that throws enemies back and spends your Grace'] };
  QSTR_ICONS.hallowed_ground = ['hallowed_ground', 'hallowed_ground', 'hallowed_ground'];
  ETERNAL.weapon[id] = 'Everbell';
  CONFIG.START_TOWN[id] = 'town';
}
if (CONFIG.MENDER) openMender();
