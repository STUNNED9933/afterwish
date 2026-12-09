// (1.61) The Sharpshooter's wyrms: met in the wild, worn down, caught, raised and worn.
// Ko Ko's decisions and the whole plan: docs/design/wyrms.md. In short: a wild wyrm cannot die (at 10% of its health it is
// spent: stunned, waiting to be caught); each wyrm changes what her dragon skills do; the Immortal ones live only on
// high World Tiers, and catching all five brings the Eternal; a wyrm's stats are those of a weapon of its rarity; they
// are the account's (kept inside the account's Wishing Shop record, which every path already carries); and the look
// worn is chosen apart from the wyrm equipped.

export const WYRM_RARITY = ['Common', 'Rare', 'Epic', 'Mythic', 'Immortal', 'Eternal'];
export const WYRM_COLOR = ['#c9c2ae', '#5aa8ff', '#b07aff', '#ff8a3a', '#ff4a5c', '#ffd98a'];
/** Attack damage a wyrm of each rarity gives at level 30 (half of it at level 1). */
export const WYRM_AD = [0.03, 0.06, 0.1, 0.15, 0.22, 0.3];
/** One wild wyrm for this many kills, by rarity (the drop table the Roost shows). */
export const WYRM_ODDS = [60, 150, 300, 600, 1500];
export const WYRM = { spentAt: 0.1, spentFor: 12, maxLv: 30, feed: { scrap: 40, dust: 4 }, hp: 9, tint: null };

/**
 * fx (what it changes in her dragon skills): bite (+share of Circling Wyrm's bite), lasts (+s), leap (+enemies for
 * Wyrmfire), reach (+m for Wyrmfire), slow (reactions slow by this for 2 s), marks (+Wyrmmarks from Wyrmbrand),
 * roar (+m for Wyrm's Roar), brood (+s for its brood), share (+ to every reaction's share), wide (+m to the bite's reach).
 * maps: where it is met; tier: from this World Tier.
 */
export const WYRMS = [
  { id: 'goldling', name: 'Goldling', rarity: 0, fx: {}, text: 'The dragon she starts with: the base form.', own: true, tint: 0xffffff },
  { id: 'emberling', name: 'Emberling', rarity: 0, fx: { bite: 0.08 }, text: 'Its bites are 8% harder.', maps: ['greenwood', 'fen', 'ridge', 'keep'], tint: 0xff9a5a },
  { id: 'fernwing', name: 'Fernwing', rarity: 0, fx: { lasts: 1 }, text: 'Circling Wyrm lasts 1 second longer.', maps: ['greenwood', 'fen', 'ridge', 'keep'], tint: 0x9fe07a },
  { id: 'stormwhisker', name: 'Stormwhisker', rarity: 1, fx: { leap: 1 }, text: 'Wyrmfire reaches 1 more enemy.', maps: ['frost', 'dunes', 'hollow'], tint: 0x8fd0ff },
  { id: 'rimefang', name: 'Rimefang', rarity: 1, fx: { slow: 0.25 }, text: 'Her chain reactions slow what they strike by 25% for 2 seconds.', maps: ['frost', 'dunes', 'hollow'], tint: 0xcfefff },
  { id: 'duskcoil', name: 'Duskcoil', rarity: 2, fx: { marks: 1 }, text: 'Wyrmbrand leaves 1 more Wyrmmark.', maps: ['spire', 'maw'], tint: 0x8a6ad0 },
  { id: 'sunmane', name: 'Sunmane', rarity: 2, fx: { roar: 1.5 }, text: "Wyrm's Roar is 1.5 m wider.", maps: ['spire', 'maw'], tint: 0xffd24a },
  { id: 'glasswing', name: 'Glasswing', rarity: 3, fx: { share: 0.1 }, text: "Every chain reaction's share is 10 points higher.", maps: ['sanctum', 'asterfell'], tint: 0xd8fff6 },
  { id: 'nightplume', name: 'Nightplume', rarity: 4, fx: { bite: 0.25, wide: 1 }, text: 'Its bites are 25% harder and reach 1 m further.', maps: ['maw', 'sanctum'], tier: 3, tint: 0x4a3a5a },
  { id: 'dawnsail', name: 'Dawnsail', rarity: 4, fx: { roar: 3, brood: 2 }, text: "Wyrm's Roar is 3 m wider and its brood lasts 2 seconds longer.", maps: ['spire', 'dunes'], tier: 3, tint: 0xff9aa8 },
  { id: 'jadeplume', name: 'Jadeplume', rarity: 4, fx: { leap: 2, reach: 3 }, text: 'Wyrmfire reaches 2 more enemies and leaps 3 m further.', maps: ['greenwood', 'fen'], tier: 3, tint: 0x4ad08a },
  { id: 'trine', name: 'Trine', rarity: 4, fx: { bite: 0.15, share: 0.1 }, text: "Three heads: its bites are 15% harder, and every chain reaction's share is 10 points higher.", maps: ['asterfell', 'wilds'], tier: 4, tint: 0xa85ac0 },
  { id: 'starveil', name: 'Starveil', rarity: 4, fx: { lasts: 3, marks: 2 }, text: 'Circling Wyrm lasts 3 seconds longer, and Wyrmbrand leaves 2 more Wyrmmarks.', maps: ['frost', 'skyroad'], tier: 4, tint: 0x4a7aff },
  { id: 'evenstar', name: 'The Evenstar Drake', rarity: 5, fx: {}, text: 'All five Immortal wyrms in one: every one of their effects at once.', all: true, tint: 0x2a2440 },
];
export const WYRM_BY_ID = Object.fromEntries(WYRMS.map((w) => [w.id, w]));
export const IMMORTAL_WYRMS = WYRMS.filter((w) => w.rarity === 4).map((w) => w.id);
{ const E = WYRM_BY_ID.evenstar; for (const id of IMMORTAL_WYRMS) for (const [k, v] of Object.entries(WYRM_BY_ID[id].fx)) E.fx[k] = Math.max(E.fx[k] || 0, v); E.fx.bite = 0.25; E.fx.share = 0.1; }

/** The account's wyrms, checked: { caught: [ids], lv: { id: level }, on: id equipped, look: id worn, kills } */
export function cleanWyrms(s) {
  const caught = [...new Set(['goldling', ...((s && Array.isArray(s.caught) ? s.caught : []).map(String).filter((id) => WYRM_BY_ID[id]))])];
  const lv = {};
  for (const id of caught) lv[id] = Math.max(1, Math.min(WYRM.maxLv, Math.floor(Number(s && s.lv && s.lv[id]) || 1)));
  const on = s && caught.includes(s.on) ? s.on : 'goldling', look = s && caught.includes(s.look) ? s.look : on;
  return { caught, lv, on, look };
}
/** The wyrms that can be met on this map at this World Tier and are not yet caught. */
export function wyrmsHere(mapId, tier, state) {
  return WYRMS.filter((w) => w.maps && w.maps.includes(mapId) && (w.tier || 1) <= tier && !state.caught.includes(w.id));
}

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
  /** A kill by a Sharpshooter: now and then, a wild wyrm is drawn out (never two on a map; never one already caught). */
  wyrmKill(e) {
    const p = this.player;
    if (!p || p.spec !== 'sharpshooter' || this.mode !== 'explore' || this.trial || !this.map || this.map.safe || e.wyrmId || e.def.dummy) return;
    if (this.enemies.some((o) => !o.dead && o.wyrmId)) return;
    const S = this.wyrmState(p), here = wyrmsHere(this.map.id, this.worldTier ? this.worldTier() : 1, S);
    if (!here.length) return;
    const r = this.streamRng ? this.rng() : Math.random();
    let acc = 0;
    for (const W of here) { acc += 1 / (WYRM_ODDS[W.rarity] * here.filter((x) => x.rarity === W.rarity).length); if (r < acc) return void this.wyrmAppear(W.id, e.x, e.z); }
  },
  wyrmAppear(id, x, z) {
    const W = WYRM_BY_ID[id];
    if (!W) return null;
    const lvl = Math.max(1, (this.map && this.map.level) || this.player.level);
    const e = this.spawnEnemy('wyrm', { x, z, level: lvl });
    if (!e) return null;
    e.x = e.px = x; e.z = e.pz = z;
    e.wyrmId = id; e.name = `Wild ${W.name}`;
    e.maxHp = e.hp = e.maxHp * (1 + W.rarity * 0.6);
    this.emit('wyrmWild', { id, name: W.name, rarity: W.rarity, x, z });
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
  /** Circling Wyrm cast on a spent wild wyrm: it is hers (the account's). */
  wyrmCatch(e) {
    const p = this.player, S = this.wyrmState(p), W = WYRM_BY_ID[e.wyrmId];
    if (!W || !(e.spentT > 0) || p.spec !== 'sharpshooter') return false;
    if (!S.caught.includes(W.id)) { S.caught.push(W.id); S.lv[W.id] = 1; }
    e.dead = true; e.hp = 0; e.caught = true;
    this.emit('wyrmCaught', { id: W.id, name: W.name, rarity: W.rarity, x: e.x, z: e.z });
    if (!S.caught.includes('evenstar') && IMMORTAL_WYRMS.every((id) => S.caught.includes(id))) { S.caught.push('evenstar'); S.lv.evenstar = 1; this.emit('wyrmCaught', { id: 'evenstar', name: WYRM_BY_ID.evenstar.name, rarity: 5, x: p.x, z: p.z, eternal: true }); }
    this.shopSync(p);
    return true;
  },
  /** A spent wyrm not caught in time flies off. */
  wyrmStep(e, dt) {
    if (!(e.spentT > 0)) return;
    e.spentT -= dt;
    if (e.spentT <= 0 && !e.dead) { e.dead = true; e.hp = 0; e.caught = true; this.emit('wyrmFled', { id: e.wyrmId, x: e.x, z: e.z }); }
  },
  /** Commands from the Roost: equip, wear a look, feed. */
  wyrmCommand(c) {
    const p = this.player, S = this.wyrmState(p);
    if (c.do === 'equip' && S.caught.includes(c.id)) { S.on = c.id; if (!S.caught.includes(S.look)) S.look = c.id; this.recalcStats(); }
    else if (c.do === 'look' && S.caught.includes(c.id)) S.look = c.id;
    else if (c.do === 'feed' && S.caught.includes(c.id) && (S.lv[c.id] || 1) < WYRM.maxLv) {
      const lv = S.lv[c.id] || 1, scrap = WYRM.feed.scrap * lv, dust = WYRM.feed.dust * lv;
      if ((p.scrap || 0) < scrap || (p.dust || 0) < dust) return void this.emit('wyrmShort', { scrap, dust });
      p.scrap -= scrap; p.dust -= dust; S.lv[c.id] = lv + 1;
      this.recalcStats();
    } else return;
    this.shopSync(p);
    this.emit('wyrmChanged', { on: S.on, look: S.look });
  },
};
