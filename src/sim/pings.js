// (2.65.0) Pings. Ko Ko: "i was wondering if we can add a pinging system in the game ... visible to other players during party boss raids on bosses ... or simply with party members
// the player has formed. it would be great for communication and also to have hype moments ... after you make an impressive play like clutching up the boss fight when they're down".
// Nine things to say without typing, and a plain "look here". A ping sticks to a foe, to a hero or to the ground (ui/pings.js draws them). In a room of its own (a boss, a rift, a
// party's copy) everyone there sees it; on a shared road or in a town, the pinger's party alone (world.mates). The knocked out may ping: they have the best view of a clutch.

/** What each is called on the wheel, its colour, and where it is on the wheel (0 is up, clockwise). */
export const PINGS = {
  look: { name: 'Look here', color: '#8fd3ff' },
  danger: { name: 'Danger', color: '#ff5a4a', at: 0 },
  focus: { name: 'Hit this', color: '#ff9436', at: 1 },
  burst: { name: 'Burst now', color: '#b76bff', at: 2 }, // (2.66.0) starts a count of three (PING.count)
  coming: { name: 'On my way', color: '#5fd0ff', at: 3 },
  ready: { name: 'Ready', color: '#7de08a', at: 4 },
  help: { name: 'Help', color: '#ffd84a', at: 5 },
  wait: { name: 'Wait', color: '#d9e0f0', at: 6 },
  what: { name: '?', color: '#ffe36a', at: 7 },
  nice: { name: 'Nice', color: '#ff9fd0', at: 8 },
};
export const PING_WHEEL = Object.keys(PINGS).filter((k) => PINGS[k].at != null).sort((a, b) => PINGS[a].at - PINGS[b].at);
/** `most` in a burst, one back every `back` seconds; for `hype` seconds after a clutch, one back every `hypeBack`. `reach`: metres. `alone`: how long the last one up must have been so.
 *  `count`: a Burst's seconds, `again`: how long before another count can start (the sign alone goes out until then). */
export const PING = { most: 8, back: 0.9, hype: 10, hypeBack: 0.3, reach: 90, alone: 2, count: 3, again: 6 };

export const pingMethods = {
  /** The acting hero pings: `kind`, at a foe (`e`), a hero (`h`, their pid) or a place (`x`, `z`). True if it went out. */
  sendPing(c) {
    const h = this.cur, p = this.player, K = Object.hasOwn(PINGS, c.kind) ? PINGS[c.kind] : null;
    if (!h || !K) return false;
    const to = this.mates(h);
    let x = Number(c.x), z = Number(c.z), e, who;
    if (c.h != null) { const o = to.find((o) => o.pid === c.h); if (!o) return false; who = o.pid; x = o.player.x; z = o.player.z; }
    else if (c.e != null) { const o = this.enemies.find((o) => o.id === c.e && !o.dead); if (o) { e = o.id; x = o.x; z = o.z; } }
    if (!Number.isFinite(x) || !Number.isFinite(z)) return false;
    if (Math.abs(x - p.x) > PING.reach || Math.abs(z - p.z) > PING.reach) return false;
    if (!this.pingPay()) return false;
    // (2.66.0) Ko Ko: "there should a burst now/ all in ping for teams ... usually want to time their burst together". So it counts: three, two, one, for everyone it reaches, and
    // one count at a time. It says when, and does nothing else.
    let count;
    if (c.kind === 'burst' && !to.some((o) => this.time < (o.burstTill || 0))) { count = PING.count; for (const o of to) o.burstTill = this.time + PING.again; }
    for (const o of to) this.emit('ping', { hero: o.pid, from: h.pid, kind: c.kind, x: Math.round(x * 10) / 10, z: Math.round(z * 10) / 10, e, h: who, count });
    return true;
  },
  /** The allowance: kept on the hero here (never on the save), filled again as time goes by. True if one may go out. */
  pingPay() {
    const h = this.cur, back = this.time < (this.hypeTill || 0) ? PING.hypeBack : PING.back;
    const left = h.pingAt == null ? PING.most : Math.min(PING.most, h.pingN + (this.time - h.pingAt) / back);
    h.pingAt = this.time;
    if (left < 1) { h.pingN = left; this.emit('pingWait', {}); return false; }
    h.pingN = left - 1;
    return true;
  },
  /** (2.66.0) Alt + click a skill: your party reads its name and how long it has left, so a burst can be planned round it. */
  sendPingSkill(c) {
    const h = this.cur, p = this.player, slot = String(c.slot), kit = this.kit;
    const def = h && kit && Object.hasOwn(kit, slot) ? kit[slot] : null;
    if (!def || !def.name || def.passive || !this.abilityUnlocked(slot) || !this.pingPay()) return false;
    const left = Math.max(0, Math.ceil((p.cd && p.cd[slot]) || 0));
    for (const o of this.mates(h)) this.emit('pingSkill', { hero: o.pid, from: h.pid, name: def.name, left });
    return true;
  },
  /** Who is the only one up, of two or more in this room: looked at when anyone falls or rises. */
  loneWatch() {
    const up = this.heroes.length > 1 && !this.shared ? this.heroes.filter((h) => !h.player.dead) : [];
    if (up.length !== 1) this.lone = null;
    else if (!this.lone || this.lone.pid !== up[0].pid) this.lone = { pid: up[0].pid, at: this.time };
  },
  /** A boss has fallen: if one hero had been the last up for a while, everyone is told, and pings come freely for a moment. */
  clutchCheck(e) {
    this.loneWatch();
    const L = this.lone;
    this.lone = null;
    if (!L || this.time - L.at < PING.alone) return;
    this.hypeTill = this.time + PING.hype;
    const h = this.heroes.find((o) => o.pid === L.pid);
    this.emit('clutch', { pid: L.pid, boss: e.def.name, secs: Math.round(this.time - L.at), x: h.player.x, z: h.player.z });
  },
};
