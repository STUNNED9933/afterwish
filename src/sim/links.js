// Link Skills (14 December 2026), in Mastery's place. Ko Ko: "Make the mastery another pop-up page from the skills tab
// (mastery will have skill slots, make each mastery be much weaker like link skills in maple)"; then: passive links only
// (the skills borrowed onto D and F are gone), one link per subclass, as strong as MapleStory's ("some maplestory link
// skills give 15% crit rate (lv 3 link skill) which feels really good and motivates player to push to lv 210 ... Some
// even give exp bonus"), and as many slots as MapleStory's (12).
//
// Each subclass has one link. A hero of another class on the account who has reached level 60 as that subclass gives
// it at level 1, 100 at level 2, 200 at level 3 (MapleStory's 70, 120 and 210). Respecs keep what a subclass reached
// (`p.links`, the best level as each). A link is put in one of the slots to count; a hero's own class gives none.
//
// Only data and pure helpers; the World applies them (recalcMods) and slots them (linkSet).
import { CONFIG } from '../config.js';
import { on, M_LINES } from './menderpaths.js';
import { HYPER } from './hyper.js';

export const LINK_LEVELS = [60, 100, 200];
export const LINK_SLOTS = 12;
export const LINK_CLASSES = ['warrior', 'archer', 'rogue', 'mage', ...(CONFIG.MENDER ? ['mender'] : [])];

/** Each subclass's link: its name, and what it gives at link levels 1, 2 and 3 (in Hyper Stats' units, sim/hyper.js). */
export const LINKS = {
  berserker: { cls: 'warrior', name: 'Battle Fervour', fx: [['dmg', [5, 10, 15]]] },
  bulwark: { cls: 'warrior', name: 'Iron Oath', fx: [['hp', [10, 15, 20]], ['guard', [3, 6, 9]]] },
  samurai: { cls: 'warrior', name: 'Clean Cut', fx: [['ied', [5, 10, 15]]] },
  sharpshooter: { cls: 'archer', name: 'Steady Sight', fx: [['crit', [5, 10, 15]]] },
  windrunner: { cls: 'archer', name: 'Tailwind', fx: [['haste', [5, 10, 15]]] },
  grovekeeper: { cls: 'archer', name: 'Green Bounty', fx: [['exp', [10, 15, 20]]] },
  assassin: { cls: 'rogue', name: 'Mark for Death', fx: [['boss', [5, 10, 15]]] },
  shadowdancer: { cls: 'rogue', name: 'Second Shadow', fx: [['critDmg', [2, 4, 6]]] },
  corsair: { cls: 'rogue', name: "Fortune's Wink", fx: [['crit', [3, 6, 9]], ['exp', [3, 6, 9]]] },
  pyromancer: { cls: 'mage', name: 'Kindled Mind', fx: [['att', [3, 6, 9]]] },
  frostbinder: { cls: 'mage', name: 'Cold Focus', fx: [['mp', [10, 20, 30]], ['guard', [2, 4, 6]]] },
  leymage: { cls: 'mage', name: 'Ley Insight', fx: [['haste', [3, 6, 9]], ['dmg', [2, 4, 6]]] },
  ...on(M_LINES.links), // (the Mender: menderpaths.js, only while it is open)
};
export const LINK_IDS = Object.keys(LINKS);

/** A link's level from the best level reached as its subclass: 0 (none yet) to 3. */
export const linkLevel = (best) => LINK_LEVELS.filter((L) => (Number(best) || 0) >= L).length;

/** Words for what a link gives at a level (1 to 3). */
export function linkText(id, lv) {
  const L = LINKS[id];
  if (!L || lv < 1) return '';
  return L.fx.map(([k, v]) => `+${v[lv - 1]}${HYPER[k].unit.replace(' (spell power for a mage)', '')}`).join(', ');
}

/**
 * The links this hero may slot: every subclass the account's other characters have taken to level 60, at its level.
 * `lives`: the account's other heroes ({ cls: { links: { spec: best level } } }, from main.js offline, net/shards.js online).
 */
export function linksAvailable(lives, ownCls) {
  const out = {};
  if (!lives || typeof lives !== 'object') return out;
  for (const c of LINK_CLASSES) {
    if (!lives[c] || !lives[c].links) continue; // (15 Dec) any class: the record is every other character's (the one played is left out of it)
    for (const [spec, best] of Object.entries(lives[c].links)) {
      const lv = LINKS[spec] && LINKS[spec].cls === c ? linkLevel(best) : 0;
      if (lv > 0) out[spec] = lv;
    }
  }
  return out;
}

/** Apply the slotted links (each at its level) onto the World's mods. */
export function applyLinks(m, slotted, avail) {
  for (const id of slotted || []) {
    const lv = avail[id];
    if (!lv || !LINKS[id]) continue;
    for (const [k, v] of LINKS[id].fx) HYPER[k].apply(m, v[lv - 1]);
  }
}

/** A save's best levels by subclass, cleaned: known subclasses, whole levels 1 to 200 (what a browser sends is not trusted). */
export function cleanLinks(raw) {
  const out = {};
  if (raw && typeof raw === 'object') for (const id of LINK_IDS) { const n = Math.floor(Number(raw[id]) || 0); if (n > 0) out[id] = Math.min(200, n); }
  return out;
}
/** A save's link record (a hero from before it: its subclass at its level). */
export const linksOfSave = (sv) => cleanLinks(sv && (sv.links || (sv.spec ? { [sv.spec]: sv.level } : null)));
/** A save's slotted links, cleaned: known, no repeats, at most LINK_SLOTS. */
export const cleanSlotted = (raw) => (Array.isArray(raw) ? [...new Set(raw.filter((id) => LINKS[id]))].slice(0, LINK_SLOTS) : null);
