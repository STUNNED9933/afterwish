// (2.38.0) The Ember Road: what a Burning hero climbs by. Ko Ko, 24 Dec 2026: "it should have a road map with rewards to help boost
// leveling. then it should give these use items (in maple they are chests) that gives a non-upgradable burning gear"; "they also can
// choose to make the character burning or not during character creation last step"; "i also don't want to punish new players for
// selecting the wrong class to burn blindly by having a reimbursement system if they don't like the first class they chose."
//
//   - Twelve stops from level 1 to 150. A stop reached is claimed on the road's own page (the ember by the level badge): it puts its
//     goods in the Use tab. Nothing lapses: a stop passed can be claimed any time after, even when the Burning is over.
//   - Ember Chests, opened from the Use tab (or on the page), hold the Kindled gear of kindled.js: the weapon first, then the helm and
//     chest, the boots and ring; the later ones forge the whole set again a rarity up. The set still grows with every level between.
//   - Ember Draughts: 50% more EXP for a quarter of an hour, counted only while out in the world.
//   - The last stop leaves something that does not fade: a weapon of the hero's own, and a title.
//   - Carrying the flame: a hero made while another of the account's burns may take its Burning over (sim/chars.js carryFlame). The one
//     before stops burning and keeps its levels; the new one climbs six levels at a time to where it stood, then three.
// A hero who burned before this came (kindledGiven, no road) keeps the whole set it was given, and can claim every stop it has passed.
import { CONFIG } from '../config.js';
import { USE, useAdd, useCount, useRoom, useTake, sizeFor } from './consumables.js';
import { rollItem, RARITIES } from './items.js';
import { isTown } from './maps.js';

export const EMBER_CHEST = {
  ember1: { slots: ['weapon'], grade: 1 },
  ember2: { slots: ['helm', 'chest'], grade: 1 },
  ember3: { slots: ['boots', 'ring'], grade: 1 },
  ember4: { slots: null, grade: 2 },
  ember5: { slots: null, grade: 3 },
  ember6: { slots: null, grade: 4 },
};
/** The rarity of each grade (index into RARITIES: Rare, Epic, Mythic, Ancient). */
export const EMBER_GRADE = [2, 2, 3, 4, 5];
export const DRAUGHT = { exp: 0.5, secs: 900, most: 3600 };
/** The road. at: the level; gives: [[a kind of the Use tab, how many]...] ('hp', 'mp': the size of the hero's level); keep: what does not fade. */
export const ROAD = [
  { at: 1, gives: [['ember1', 1]], says: 'A weapon that levels with you' },
  { at: 10, gives: [['ember2', 1], ['hp', 20]], says: 'A helm and a chestpiece' },
  { at: 20, gives: [['ember3', 1], ['draught', 1]], says: 'Boots and a ring: the set is whole' },
  { at: 30, gives: [['ember4', 1], ['mp', 20]], says: 'The whole set forged again as Epic' },
  { at: 45, gives: [['draught', 2], ['elixir', 5]], says: 'Faster still' },
  { at: 60, gives: [['ember5', 1], ['draught', 1]], says: 'The whole set forged again as Mythic' },
  { at: 75, gives: [['draught', 2], ['elixir', 10]], says: 'Faster still' },
  { at: 90, gives: [['token', 1], ['wishing', 5]], says: 'Room for what you find' },
  { at: 100, res: 10, gives: [['ember6', 1], ['draught', 2]], says: 'The set forged again as Ancient, and Resonance to keep' },
  { at: 120, res: 10, gives: [['draught', 3], ['wishing', 5]], says: 'Resonance to keep, for the Deep and Caelum' },
  { at: 135, res: 10, gives: [['draught', 2], ['wishing', 10]], says: 'More Resonance: your own gear should be ready soon' },
  { at: 150, res: 10, gives: [['wishing', 10]], keep: { rarity: 4, title: 'emberborn' }, says: 'A Mythic weapon, Resonance and a title, all to keep' },
];
export const ROAD_AT = Object.fromEntries(ROAD.map((R) => [R.at, R]));
/**
 * (2.78.3) Resonance a Burning hero has from the road, for good. Ko Ko, 28 December 2026: "burning characters should get free arcane force just like maple (maybe not from titles as in maple, the temp buffs from titles
 * always made me stop playing the character after the buffs ended)". So it is the hero's own: it does not fade with the Burning, and a stop claimed before this came counts.
 */
export const roadRes = (p) => (p && p.ember && Array.isArray(p.ember.got) ? ROAD.reduce((n, R) => n + (R.res && p.ember.got.includes(R.at) ? R.res : 0), 0) : 0);
/** Is this hero on the road (burning now, or was)? */
export const onRoad = (p) => !!(p && (p.burning || p.ember));
/** The stops this hero may claim now. */
export const roadReady = (p) => (onRoad(p) ? ROAD.filter((R) => p.level >= R.at && !(p.ember && p.ember.got.includes(R.at))) : []);
/** What a stop gives this hero, in kinds of the Use tab. */
export const roadGoods = (R, level) => R.gives.map(([id, n]) => [id === 'hp' || id === 'mp' ? sizeFor(id, level) : id, n]);
/** A saved road made safe; undefined for a hero with none. */
export function cleanEmber(e) {
  if (!e || typeof e !== 'object') return undefined;
  return { got: [...new Set((Array.isArray(e.got) ? e.got : []).filter((x) => ROAD_AT[x]))], grade: Math.max(0, Math.min(9, Math.floor(Number(e.grade) || 0))), slots: (Array.isArray(e.slots) ? e.slots : []).filter((s) => ['weapon', 'helm', 'chest', 'boots', 'ring'].includes(s)) };
}
/** How many levels come with one earned: CONFIG.BURNING.extra, or `carried` up to where the hero whose flame this was stood. */
/** (2.122.0) Is this hero's flame lit yet? An account's first hero carries it unlit to CONFIG.BURNING.first. */
export const burnLit = (p) => !!p.burning && !(p.level < (p.burnFrom || 0));
export const burnExtra = (p) => (!burnLit(p) || p.level + 1 >= CONFIG.BURNING.until ? 0 : p.burnTo > p.level + 1 ? CONFIG.BURNING.carried : CONFIG.BURNING.extra);

export const emberMethods = {
  /** Claim a stop of the road: its goods into the Use tab. */
  emberClaim(at) {
    const p = this.player, R = ROAD_AT[at];
    if (!R || this.trial || this.realm || !roadReady(p).includes(R)) return;
    const goods = roadGoods(R, p.level);
    // (all of it, or none: a stop is claimed once, so nothing of it may be lost to a full bag)
    const slots = goods.filter(([id, n]) => useRoom(p, id) < n);
    const free = goods.filter(([id]) => !(p.use || []).some((s) => s.id === id && s.n + 20 <= USE[id].stack)).length;
    if (slots.length || useRoom(p, 'ember1') < free) return this.emit('useFull', { id: goods[0][0] });
    if (!p.ember) p.ember = { got: [], grade: p.kindledGiven ? 9 : 0, slots: [] }; // (9: a set given whole before the road was laid, its rarity its level's)
    p.ember.got.push(R.at);
    for (const [id, n] of goods) useAdd(p, id, n);
    let item = null;
    if (R.keep) {
      item = rollItem(this.streamRng('ember', R.at), Math.max(p.level, R.at), { weights: RARITIES.map((_, i) => (i === R.keep.rarity ? 1 : 0)), minRarity: R.keep.rarity, slot: 'weapon', cls: this.cls });
      this.giveItem(item);
    }
    if (R.res) this.recalcStats(); // (what it asks of Mind-Lock, sim/sigils.js animusOf)
    this.emit('emberClaimed', { at: R.at, goods, item, title: R.keep ? R.keep.title : null, res: R.res || 0 });
  },

  /** Open an Ember Chest from the Use tab. */
  emberOpen(id) {
    const p = this.player, C = EMBER_CHEST[id];
    if (!C || this.trial || this.realm || useCount(p, id) < 1) return;
    if (!p.burning || p.level >= CONFIG.BURNING.until) { // (the Burning is over: the gear would fade in the hand. Its worth in elixirs instead)
      useTake(p, id, 1); useAdd(p, 'elixir', 5);
      return this.emit('emberOpened', { id, spent: true, n: 5 });
    }
    useTake(p, id, 1);
    p.ember = p.ember || { got: [], grade: p.kindledGiven ? 9 : 0, slots: [] };
    p.kindledGiven = true;
    p.ember.grade = Math.max(p.ember.grade, C.grade);
    const items = this.kindleGear(C.slots || (['weapon', 'helm', 'chest', 'boots', 'ring']));
    this.emit('emberOpened', { id, items, level: p.level });
  },

  /** Drink an Ember Draught. */
  emberDrink() {
    const p = this.player;
    if (this.trial || this.realm || useCount(p, 'draught') < 1) return;
    if ((p.emberLeft || 0) + DRAUGHT.secs > DRAUGHT.most) return this.emit('emberFull', {});
    useTake(p, 'draught', 1);
    p.emberLeft = (p.emberLeft || 0) + DRAUGHT.secs;
    this.emit('emberDrunk', { left: p.emberLeft });
  },
  /** A draught runs down only out in the world, awake. */
  emberTick(dt) {
    const p = this.player;
    if (!(p.emberLeft > 0) || p.dead || !this.map || isTown(this.map.id)) return;
    p.emberLeft = Math.max(0, p.emberLeft - dt);
    if (!p.emberLeft) this.emit('emberOut', {});
  },
};
