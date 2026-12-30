// (1.61) The Sharpshooter's wyrms: met in the wild, worn down, caught, raised and worn. (1.65) The hunt: tracked by sign,
// warned of before they land, boss-size, and fed on Ember Plums.
// Ko Ko's decisions and the whole plan: docs/design/wyrms.md. In short: a wild wyrm cannot die (at 10% of its health it is
// spent: stunned, waiting to be caught); each wyrm changes what her dragon skills do; the Immortal ones live only on
// high World Tiers, and catching all five brings the Eternal; a wyrm's stats are those of a weapon of its rarity; they
// are the account's (kept inside the account's Wishing Shop record, which every path already carries); and the look
// worn is chosen apart from the wyrm equipped.

import { dCos, dSin, dHypot } from './dmath.js';

export const WYRM_RARITY = ['Common', 'Rare', 'Epic', 'Mythic', 'Immortal', 'Eternal'];
export const WYRM_COLOR = ['#c9c2ae', '#5aa8ff', '#b07aff', '#ff8a3a', '#ff4a5c', '#ffd98a'];
/** Attack damage a wyrm of each rarity gives at level 30 (half of it at level 1). */
export const WYRM_AD = [0.03, 0.06, 0.1, 0.15, 0.22, 0.3];
/**
 * (1.65) One wild wyrm for this many kills, by rarity, on ANY map: the base rate. On a wyrm's own maps the rate is
 * WYRM.home times that. Ko Ko: "a smaller chance to spawn everywhere else, with the highest in their dedicated map".
 */
export const WYRM_ODDS = [240, 480, 900, 1400, 2400]; // (2.6.10) as every collection's now (troves.js): sooner (it was 300, 600, 1000, 1500, 2500)
/**
 * spentAt/spentFor: spent at a tenth of its health, for this long. home: how many times likelier on its own maps.
 * signs: the kills' worth of sign that brings the tracked wyrm for certain, by rarity (a kill is 1, a sign-bearer
 * markWorth, each times `home` on its own maps). marks/markEvery: sign-bearers alive at once, and how often one is
 * chosen. warn: seconds of warning before it lands. visit: one caught wyrm comes back for this many kills (a fight,
 * a chest and plums; nothing to catch). hpBy: more health a rarity. size: how many times her own dragon's size.
 */
// (1.101) hard to fail, as the other collections are (sim/troves.js TROVE_BACK): a spent wyrm lies 30 seconds (it was
// 14); one that flies off comes again after `back` more enemies; and none is heralded while a world event is on or a
// boss is awake (it waits, and she is told)
export const WYRM = { back: 12, spentAt: 0.1, spentFor: 30, maxLv: 30, home: 5, signs: [150, 400, 900, 1800, 3600], /* (2.6.10) it was 300, 700, 1500, 3000, 6000 */ markWorth: 10, marks: 3, markEvery: 9, warn: 6, visit: 1200, hpBy: 0.25, size: 2.6 };
/** Ember Plums to raise a wyrm from this level to the next (104 for all thirty). */
export const wyrmPlums = (lv) => 1 + Math.floor(lv / 5);
/** Ember Plums a wild wyrm leaves when it is caught (or, one already hers, when it is calmed). */
export const wyrmGift = (rarity) => 3 + 2 * rarity;

/**
 * fx (what it changes in her dragon skills): bite (+share of her dragon's bite), far (+m of Strafing Fire), leap (+enemies for
 * Wyrmfire), reach (+m for Wyrmfire), slow (reactions slow by this for 2 s), marks (+Wyrmmarks from Wyrmbrand),
 * roar (+m for Wyrm's Roar), brood (+s for the dragonfire it leaves), share (+ to every reaction's share), wide (+m to the bite's reach).
 * maps: where it is met; tier: how far past The Unmade its hunter must have come (endgame.js reachOf; it was a World Tier).
 */
export const WYRMS = [
  { id: 'goldling', name: 'Goldling', rarity: 0, fx: {}, text: 'The dragon she starts with: the base form.', own: true, tint: 0xffffff },
  { id: 'emberling', name: 'Emberling', rarity: 0, fx: { bite: 0.08 }, text: 'Its bites are 8% harder.', maps: ['greenwood', 'fen', 'ridge', 'keep'], tint: 0xff9a5a },
  { id: 'fernwing', name: 'Fernwing', rarity: 0, fx: { far: 3 }, text: 'Strafing Fire flies 3 m further.', maps: ['greenwood', 'fen', 'ridge', 'keep'], tint: 0x9fe07a },
  { id: 'stormwhisker', name: 'Stormwhisker', rarity: 1, fx: { leap: 1 }, text: 'Wyrmfire reaches 1 more enemy.', maps: ['frost', 'dunes', 'hollow'], tint: 0x8fd0ff },
  { id: 'rimefang', name: 'Rimefang', rarity: 1, fx: { slow: 0.25 }, text: 'Her chain reactions slow what they strike by 25% for 2 seconds.', maps: ['frost', 'dunes', 'hollow'], tint: 0xcfefff },
  { id: 'duskcoil', name: 'Duskcoil', rarity: 2, fx: { marks: 1 }, text: 'Wyrmbrand leaves 1 more Wyrmmark.', maps: ['spire', 'maw'], tint: 0x8a6ad0 },
  { id: 'sunmane', name: 'Sunmane', rarity: 2, fx: { roar: 1.5 }, text: "Wyrm's Roar is 1.5 m wider.", maps: ['spire', 'maw'], tint: 0xffd24a },
  { id: 'glasswing', name: 'Glasswing', rarity: 3, fx: { share: 0.1 }, text: "Every chain reaction's share is 10 points higher.", maps: ['sanctum', 'asterfell'], tint: 0xd8fff6 },
  { id: 'nightplume', name: 'Nightplume', rarity: 4, fx: { bite: 0.25, wide: 1 }, text: 'Its bites are 25% harder and reach 1 m further.', maps: ['maw', 'sanctum'], tier: 3, tint: 0x4a3a5a },
  { id: 'dawnsail', name: 'Dawnsail', rarity: 4, fx: { roar: 3, brood: 2 }, text: "Wyrm's Roar is 3 m wider and its dragonfire burns 2 seconds longer.", maps: ['spire', 'dunes'], tier: 3, tint: 0xff9aa8 },
  { id: 'jadeplume', name: 'Jadeplume', rarity: 4, fx: { leap: 2, reach: 3 }, text: 'Wyrmfire reaches 2 more enemies and leaps 3 m further.', maps: ['greenwood', 'fen'], tier: 3, tint: 0x4ad08a },
  { id: 'trine', name: 'Trine', rarity: 4, fx: { bite: 0.15, share: 0.1 }, text: "Three heads: its bites are 15% harder, and every chain reaction's share is 10 points higher.", maps: ['asterfell', 'wilds'], tier: 4, tint: 0xa85ac0 },
  { id: 'starveil', name: 'Starveil', rarity: 4, fx: { far: 6, marks: 2 }, text: 'Strafing Fire flies 6 m further, and Wyrmbrand leaves 2 more Wyrmmarks.', maps: ['frost', 'skyroad'], tier: 4, tint: 0x4a7aff },
  { id: 'evenstar', name: 'The Evenstar Drake', rarity: 5, fx: {}, text: 'All five Immortal wyrms in one: every one of their effects at once.', all: true, tint: 0x2a2440 },
];
export const WYRM_BY_ID = Object.fromEntries(WYRMS.map((w) => [w.id, w]));
export const IMMORTAL_WYRMS = WYRMS.filter((w) => w.rarity === 4).map((w) => w.id);
{ const E = WYRM_BY_ID.evenstar; for (const id of IMMORTAL_WYRMS) for (const [k, v] of Object.entries(WYRM_BY_ID[id].fx)) E.fx[k] = Math.max(E.fx[k] || 0, v); E.fx.bite = 0.25; E.fx.share = 0.1; }

/** The account's wyrms, checked: { caught: [ids], lv: { id: level }, on: id equipped, look: id worn, track, sign, food } */
export function cleanWyrms(s) {
  const caught = [...new Set(['goldling', ...((s && Array.isArray(s.caught) ? s.caught : []).map(String).filter((id) => WYRM_BY_ID[id]))])];
  const lv = {};
  for (const id of caught) lv[id] = Math.max(1, Math.min(WYRM.maxLv, Math.floor(Number(s && s.lv && s.lv[id]) || 1)));
  const on = s && caught.includes(s.on) ? s.on : 'goldling', look = s && caught.includes(s.look) ? s.look : on;
  const track = s && WYRM_BY_ID[s.track] && WYRM_BY_ID[s.track].maps && !caught.includes(s.track) ? s.track : null; // (1.65) the one she is tracking
  const out = { caught, lv, on, look, track, sign: Math.max(0, Math.min(1, Number(s && s.sign) || 0)), food: Math.max(0, Math.floor(Number(s && s.food) || 0)) };
  // (1.101) one that flew off and is coming again; one held until a crowd is over
  if (s && s.back && WYRM_BY_ID[s.back.id] && WYRM_BY_ID[s.back.id].maps) out.back = { id: s.back.id, wait: Math.max(0, Math.min(WYRM.back, Math.floor(Number(s.back.wait) || 0))) };
  if (s && WYRM_BY_ID[s.owed] && WYRM_BY_ID[s.owed].maps) out.owed = s.owed;
  return out;
}
/** The wyrms that can be met at this World Tier and are not yet caught (1.65: on every map, her own maps' first). */
export function wyrmsHere(mapId, tier, state) {
  const all = WYRMS.filter((w) => w.maps && (w.tier || 1) <= tier && !state.caught.includes(w.id));
  return mapId ? [...all.filter((w) => w.maps.includes(mapId)), ...all.filter((w) => !w.maps.includes(mapId))] : all;
}
/** How many times the base rate this wyrm has on this map. */
export const wyrmRate = (W, mapId) => (W && W.maps && W.maps.includes(mapId) ? WYRM.home : 1);

export const wyrmMethods = {
  /** The hero's wyrms (the account's, inside its shop record). */
  wyrmState(p = this.player) {
    const S = this.shopOf(p);
    if (!S.wyrms || !Array.isArray(S.wyrms.caught)) S.wyrms = cleanWyrms(S.wyrms);
    return S.wyrms;
  },
  /** What the equipped wyrm changes in her dragon skills ({} for anyone but a Sharpshooter). */
  wyrmFx(p = this.player) {
    if (!p || p.spec !== 'sharpshooter') return {};
    const W = WYRM_BY_ID[this.wyrmState(p).on];
    return (W && W.fx) || {};
  },
  /** Its attack damage, by rarity and level (recalcStats). */
  wyrmAd(p = this.player) {
    if (!p || p.spec !== 'sharpshooter') return 0;
    const S = this.wyrmState(p), W = WYRM_BY_ID[S.on];
    return W ? WYRM_AD[W.rarity] * (0.5 + (0.5 * ((S.lv[S.on] || 1) - 1)) / (WYRM.maxLv - 1)) : 0;
  },
  /** Whether this hero hunts wyrms here: a Sharpshooter, out in the world. */
  wyrmHunting(p = this.player) {
    return !!(p && p.spec === 'sharpshooter' && this.huntingGround()); // (2.105.0) sim/troves.js: only out on a hunting map
  },
  /** (1.65) The wyrm she is tracking: the one chosen in the Roost, else the first she could meet and has not caught. */
  wyrmTracked(p = this.player) {
    if (!p || p.spec !== 'sharpshooter') return null;
    const S = this.wyrmState(p), tier = this.heroReach ? this.heroReach() : 1;
    const T = WYRM_BY_ID[S.track];
    if (T && T.maps && !S.caught.includes(T.id) && (T.tier || 1) <= tier) return T;
    return wyrmsHere(null, tier, S)[0] || null;
  },
  /** For the Roost and the tracker: { W, sign (0..1), rate (times the base rate here), home (its maps) } or null. */
  wyrmHunt(p = this.player) {
    const W = this.wyrmTracked(p);
    if (!W) return null;
    return { W, sign: this.wyrmState(p).sign || 0, rate: wyrmRate(W, this.map && this.map.id), home: W.maps };
  },
  /** A wild wyrm on this map, or one on its way. */
  wyrmAbout() {
    if (this.wyrmDue && this.wyrmDue.map === (this.map && this.map.id)) return true;
    return this.enemies.some((o) => !o.dead && o.wyrmId);
  },
  /**
   * A kill by a Sharpshooter (1.65). Every kill is sign of the wyrm she tracks (a sign-bearer is worth ten, and gives an
   * Ember Plum); a full meter brings it for certain. Besides that, any wyrm she has not caught may come by chance: the
   * base rate on every map, five times it on its own; and one already hers may come back for a fight.
   */
  wyrmKill(e) {
    const p = this.player;
    if (!this.wyrmHunting(p) || e.wyrmId || e.def.dummy) return;
    const S = this.wyrmState(p), mid = this.map.id, tier = this.heroReach ? this.heroReach() : 1;
    const T = this.wyrmTracked(p);
    if (e.wyrmSign) { S.food = (S.food || 0) + 1; this.emit('wyrmSign', { x: e.x, z: e.z, food: S.food }); }
    if (T) S.sign = Math.min(1, (S.sign || 0) + ((e.wyrmSign ? WYRM.markWorth : 1) * wyrmRate(T, mid)) / WYRM.signs[T.rarity]);
    if (S.sign > 1 - 1e-9) S.sign = 1; // (2.6.10) thirty fifths of a meter is 0.99999...: full is full
    if (e.wyrmSign) this.shopSync(p);
    if (this.wyrmAbout() || S.owed) return;
    // (1.101) one that flew off comes again, before anything new
    if (S.back) {
      S.back.wait = Math.max(0, (S.back.wait || 0) - 1);
      if (S.back.wait <= 0) { const id = S.back.id; S.back = null; this.wyrmBegin(id, p, null, e); }
      return;
    }
    if (T && S.sign >= 1) return void this.wyrmBegin(T.id, p, null, e);
    const r = this.streamRng ? this.rng() : Math.random();
    let acc = 0;
    for (const W of wyrmsHere(mid, tier, S)) { acc += wyrmRate(W, mid) / WYRM_ODDS[W.rarity]; if (r < acc) return void this.wyrmBegin(W.id, p, e); }
    const back = S.caught.filter((id) => WYRM_BY_ID[id].maps);
    if (back.length && r < acc + 1 / WYRM.visit) this.wyrmBegin(back[Math.floor((r - acc) * WYRM.visit * back.length) % back.length], p, e);
  },
  /** (1.101) A wyrm is due: it is heralded, or, in a crowd (a world event, a boss awake), it is held until that is over (wyrmTick). */
  wyrmBegin(id, p = this.player, at = null, like = at) {
    if (!(this.troveBusy && this.troveBusy())) return this.wyrmHerald(id, p, at, like);
    const S = this.wyrmState(p), W = WYRM_BY_ID[id];
    if (!W || S.owed) return null;
    S.owed = id;
    this.emit('wyrmHeld', { id, name: W.name, rarity: W.rarity, why: this.happening ? this.happening.kind : 'boss' });
    return null;
  },
  /** (1.65) The warning: the whole map is told, and a shadow circles where it will land, WYRM.warn seconds before it does. */
  wyrmHerald(id, p = this.player, at = null, like = at) {
    const W = WYRM_BY_ID[id];
    if (!W || this.wyrmAbout()) return null;
    let x = at ? at.x : p.x, z = at ? at.z : p.z;
    if (!at) { // by the meter: a clear spot a few steps from her
      for (let k = 0; k < 8; k++) {
        const a = (p.facing || 0) + (k * Math.PI) / 4, tx = p.x + dCos(a) * 7, tz = p.z + dSin(a) * 7;
        if (dHypot(tx, tz) < (this.radius || 40) - 4 && (!this.navClear || this.navClear(p.x, p.z, tx, tz))) { x = tx; z = tz; break; }
      }
    }
    const owned = this.wyrmState(p).caught.includes(id);
    this.wyrmDue = { id, x, z, at: this.time + WYRM.warn, map: this.map.id, ref: this.wyrmRef(like) };
    this.emit('wyrmComing', { id, name: W.name, rarity: W.rarity, x, z, secs: WYRM.warn, owned });
    return this.wyrmDue;
  },
  /** (1.65) Each step, for a Sharpshooter out in the world: the wyrm on its way lands; sign-bearers are chosen. */
  wyrmTick(p) {
    const D = this.wyrmDue;
    if (D && (!this.map || D.map !== this.map.id)) this.wyrmDue = null;
    else if (D && this.time >= D.at) { this.wyrmDue = null; this.wyrmAppear(D.id, D.x, D.z, D.ref); }
    if (!this.wyrmHunting(p)) return;
    { // (1.101) one held for a crowd is heralded once the crowd is over
      const S = this.wyrmState(p);
      if (S.owed && !this.wyrmAbout() && !p.dead && !(this.troveBusy && this.troveBusy())) { const id = S.owed; S.owed = null; this.wyrmHerald(id, p); }
    }
    if (this.time < (this.wyrmMarkAt || 0)) return;
    this.wyrmMarkAt = this.time + WYRM.markEvery;
    let n = 0; const free = [];
    for (const o of this.enemies) {
      if (o.dead || o.wyrmId || !o.def || o.def.boss || o.def.dummy || o.summoner != null || o.state === 'spawn') continue;
      if (o.wyrmSign) n++; else free.push(o);
    }
    if (n >= WYRM.marks || !free.length) return;
    const r = this.streamRng ? this.rng() : Math.random();
    free[Math.floor(r * free.length) % free.length].wyrmSign = 1;
  },
  /**
   * (1.65) What the wild wyrm is measured against: an ordinary enemy of this map, as it stands here (its level, and
   * whatever the World Tier, the Deep or Caelum did to its health and its blows). The wyrm is that enemy's weight
   * many times over, so it is a boss's fight wherever and whenever it is met.
   */
  wyrmRef(like = null) {
    const fits = (o) => o && o.def && o.def.hp > 0 && o.maxHp > 0 && o.dmgMult > 0 && !o.def.boss && !o.def.dummy && !o.elite && !o.wyrmId && o.summoner == null;
    const o = fits(like) ? like : this.enemies.find((q) => !q.dead && fits(q));
    return o ? { level: o.level, dmgMult: o.dmgMult, per: o.maxHp / o.def.hp } : null;
  },
  wyrmAppear(id, x, z, ref = this.wyrmRef()) {
    const W = WYRM_BY_ID[id];
    if (!W) return null;
    const lvl = ref ? ref.level : Math.max(1, (this.map && this.map.level) || this.player.level);
    const e = this.spawnEnemy('wyrm', { x, z, level: lvl });
    if (!e) return null;
    e.x = e.px = x; e.z = e.pz = z;
    e.wyrmId = id; e.name = `Wild ${W.name}`;
    if (ref) { e.maxHp = e.def.hp * ref.per; e.dmgMult = ref.dmgMult; }
    e.maxHp = e.hp = Math.round(e.maxHp * (1 + W.rarity * WYRM.hpBy));
    e.aggro = true;
    this.emit('wyrmWild', { id, eid: e.id, name: W.name, rarity: W.rarity, x, z, owned: this.wyrmState().caught.includes(id) });
    return e;
  },
  /** (hitEnemy) A wild wyrm never falls: at a tenth of its health it is spent. Returns the damage it may take. */
  wyrmGuard(e, dmg) {
    const floor = e.maxHp * WYRM.spentAt;
    if (e.spentT > 0) return 0;
    if (e.hp - dmg > floor) return dmg;
    const take = Math.max(0, e.hp - floor);
    e.spentT = WYRM.spentFor;
    this.stun(e, WYRM.spentFor);
    this.emit('wyrmSpent', { id: e.wyrmId, eid: e.id, x: e.x, z: e.z, secs: WYRM.spentFor });
    return take;
  },
  /**
   * Strafing Fire aimed at a spent wild wyrm: it is hers (the account's). (1.65) Either way it leaves a chest and Ember
   * Plums where it lay: one she already has is calmed, not caught, and pays the same.
   */
  wyrmCatch(e) {
    const p = this.player, S = this.wyrmState(p), W = WYRM_BY_ID[e.wyrmId];
    if (!W || !(e.spentT > 0) || p.spec !== 'sharpshooter') return false;
    const owned = S.caught.includes(W.id), tracked = this.wyrmTracked(p);
    if (!owned) { S.caught.push(W.id); S.lv[W.id] = 1; if (tracked && tracked.id === W.id) { S.sign = 0; S.track = null; } }
    const plums = wyrmGift(W.rarity);
    S.food = (S.food || 0) + plums;
    e.dead = true; e.hp = 0; e.caught = true;
    if (this.addChestAt && !this.trial) this.addChestAt(e.x, e.z, !owned && W.rarity >= 4 ? 'radiant' : W.rarity >= 2 ? 'gilded' : 'wooden');
    this.emit('wyrmCaught', { id: W.id, eid: e.id, name: W.name, rarity: W.rarity, x: e.x, z: e.z, owned, plums });
    if (!S.caught.includes('evenstar') && IMMORTAL_WYRMS.every((id) => S.caught.includes(id))) { S.caught.push('evenstar'); S.lv.evenstar = 1; this.emit('wyrmCaught', { id: 'evenstar', name: WYRM_BY_ID.evenstar.name, rarity: 5, x: p.x, z: p.z, eternal: true }); }
    this.shopSync(p);
    return true;
  },
  /** A spent wyrm not caught in time flies off. */
  wyrmStep(e, dt) {
    if (!(e.spentT > 0)) return;
    e.spentT -= dt;
    if (e.spentT <= 0 && !e.dead) {
      e.dead = true; e.hp = 0; e.caught = true;
      // (1.101) it has not gone far: for every Sharpshooter here it comes again after WYRM.back more enemies
      for (const h of this.heroes || []) this.as(h, () => { const q = this.player; if (!q || q.spec !== 'sharpshooter') return; const S = this.wyrmState(q); if (WYRM_BY_ID[e.wyrmId] && WYRM_BY_ID[e.wyrmId].maps) { S.back = { id: e.wyrmId, wait: WYRM.back }; if (this.shopSync) this.shopSync(q); } });
      this.emit('wyrmFled', { id: e.wyrmId, x: e.x, z: e.z, back: WYRM.back });
    }
  },
  /** Commands from the Roost: equip, wear a look, feed, track. */
  wyrmCommand(c) {
    const p = this.player, S = this.wyrmState(p);
    // (1.65) Ko Ko: "its looks should change when changing dragon". Equipping one wears it; "Wear look" still picks another after.
    if (c.do === 'equip' && S.caught.includes(c.id)) { S.on = c.id; S.look = c.id; this.recalcStats(); }
    else if (c.do === 'look' && S.caught.includes(c.id)) S.look = c.id;
    else if (c.do === 'feed' && S.caught.includes(c.id) && (S.lv[c.id] || 1) < WYRM.maxLv) {
      // (1.65) Ko Ko: "80 scrap, 8 dust sounds like you are trying to scrap the dragon". It eats Ember Plums now.
      const lv = S.lv[c.id] || 1, need = wyrmPlums(lv);
      if ((S.food || 0) < need) return void this.emit('wyrmShort', { need, have: S.food || 0 });
      S.food -= need; S.lv[c.id] = lv + 1;
      this.recalcStats();
      this.emit('wyrmFed', { id: c.id, lv: lv + 1, x: p.x, z: p.z });
    } else if (c.do === 'track' && WYRM_BY_ID[c.id] && WYRM_BY_ID[c.id].maps && !S.caught.includes(c.id)) {
      // the sign already gathered is kept as kills' worth, not as a share: a Common's full meter is a sliver of an Immortal's
      const was = this.wyrmTracked(p), W = WYRM_BY_ID[c.id];
      if (was && was.id !== W.id) S.sign = Math.min(1, ((S.sign || 0) * WYRM.signs[was.rarity]) / WYRM.signs[W.rarity]);
      S.track = W.id;
    } else if (c.do === 'untrack') S.track = null; // (1.74) unpinned from Focus: back to the first not yet caught
    else return;
    this.shopSync(p);
    this.emit('wyrmChanged', { on: S.on, look: S.look });
  },
};
