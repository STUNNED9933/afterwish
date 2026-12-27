// Shards and Wishdust (2.60.0): what Crake gives for them.
//
// Both had lost what they were for. Wishdust paid for reforging a line, which went with the gear rework; shards paid for
// runs of the Echo Ring, which is gone, and left Echo Rifts at one apiece while an hour on Ashen Ridge dropped nine
// hundred of them (and a whole Gauntlet paid thirteen). So: fewer shards from ordinary kills (CONFIG.TICKET_CHANCE,
// TICKET_HEAVY), more from the Gauntlet, the World Boss and events, and a stall that takes both. The Starseal is on it
// because nothing else gave one since Nightmare went.
//
// `week`: how many a hero may trade for each week (0: once, ever). Nothing here is above what the same week's play gives.
import { huntWeek } from './breach.js';
import { useRoom } from './consumables.js';

export const ODDS = [
  { id: 'starseal', cur: 'tickets', cost: 120, week: 2, name: 'Starseal', says: 'Keeps one line of a piece\'s Bonus Lines through the next roll.' },
  { id: 'starfire', cur: 'tickets', cost: 25, week: 4, name: 'Starfire', says: "Rolls a piece's flames again, better than Sand." },
  { id: 'prism', cur: 'tickets', cost: 40, week: 3, name: 'Dull Prism', says: "Rolls a piece's Bonus Lines again, up to Epic." },
  { id: 'ward', cur: 'tickets', cost: 90, week: 1, name: 'Anvil Ward', says: 'Stops one break on the Anvil.' },
  { id: 'token', cur: 'tickets', cost: 200, week: 1, pic: 'bagToken', name: 'Bag Expansion Token', says: 'Opens 8 more slots in your Gear or Use tab, for good.' },
  { id: 'quickglass', cur: 'tickets', cost: 30, week: 3, name: 'Quick Glass', says: "Finishes one of the Wishkeep's orders at once." },
  { id: 'starglass', cur: 'tickets', cost: 1500, week: 0, glow: 'starglass', pic: 'tickets', name: 'Starglass, a weapon glow', says: 'Pale blue, like the slivers. Worn: +4% crit chance.' },
  { id: 'sand', cur: 'dust', cost: 100, week: 10, n: 10, name: '10 Recasting Sand', says: "Rolls a piece's flames again." },
  { id: 'sigil', cur: 'dust', cost: 300, week: 3, name: 'Lucky Star', says: 'For 30 minutes enemies drop half again as much.' },
  { id: 'wishlight', cur: 'dust', cost: 4000, week: 0, glow: 'wishlight', pic: 'dust', name: 'Wishlight, a weapon glow', says: 'Violet, and it glitters. Worn: +5% attack.' },
];
export const ODD_BY_ID = Object.fromEntries(ODDS.map((o) => [o.id, o]));
export const ODD_CUR = { tickets: 'Shards', dust: 'Wishdust' };

/** What a hero has traded for this week, as saved: { w: week, n: { id: count } } (another week's is forgotten). */
export function cleanOdds(raw, week) {
  const n = {};
  if (raw && raw.w === week && raw.n && typeof raw.n === 'object') for (const o of ODDS) { const c = Math.floor(Number(raw.n[o.id]) || 0); if (c > 0) n[o.id] = Math.min(c, o.week || 1); }
  return { w: week, n };
}

export const oddmentMethods = {
  oddWeek() { return this.oddWeekNow != null ? this.oddWeekNow : huntWeek(Date.now()); },
  /** How many of it this hero may still trade for this week. */
  oddLeft(id, p = this.player) {
    const o = ODD_BY_ID[id];
    if (!o) return 0;
    if (o.glow) return (p.glows || []).includes(o.glow) ? 0 : 1;
    return Math.max(0, o.week - (cleanOdds(p.odds, this.oddWeek()).n[id] || 0));
  },
  oddTrade(id) {
    const p = this.player, o = ODD_BY_ID[id];
    if (!o || this.trial || !this.inTown(p) || this.oddLeft(id, p) <= 0) return;
    if ((p[o.cur] || 0) < o.cost) return this.emit('cantAfford');
    if ((id === 'token' || id === 'quickglass') && useRoom(p, id) < 1) return this.emit('useFull', { id });
    p[o.cur] -= o.cost;
    p.odds = cleanOdds(p.odds, this.oddWeek());
    if (!o.glow) p.odds.n[id] = (p.odds.n[id] || 0) + 1;
    if (o.glow) this.unlockGlow(o.glow);
    else if (id === 'starseal') p.starseal = (p.starseal || 0) + 1;
    else if (id === 'prism') this.giveCube('prism', 1, true);
    else if (id === 'token' || id === 'quickglass') this.giveUse(id, 1, true);
    else this.giveMisc(id, o.n || 1);
    this.emit('trophyTraded', { id, name: o.name, hero: this.cur.pid });
  },
};
