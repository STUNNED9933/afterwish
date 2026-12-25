// (2.65.0) Pings. Ko Ko: "i was wondering if we can add a pinging system in the game ... visible to other players during party boss raids on bosses ... or simply with party members
// the player has formed. it would be great for communication and also to have hype moments ... after you make an impressive play like clutching up the boss fight when they're down".
// Eight things to say without typing, and a plain "look here". A ping sticks to a foe, to a hero or to the ground (ui/pings.js draws them). In a room of its own (a boss, a rift, a
// party's copy) everyone there sees it; on a shared road or in a town, the pinger's party alone (world.mates). The knocked out may ping: they have the best view of a clutch.

/** What each says (`says`: the word under it), its colour, and where it is on the wheel (0 is up, clockwise). */
export const PINGS = {
  look: { name: 'Look here', says: 'Look', color: '#8fd3ff' },
  danger: { name: 'Danger', says: 'Danger', color: '#ff5a4a', at: 0 },
  focus: { name: 'Hit this', says: 'Hit this', color: '#ffa23a', at: 1 },
  coming: { name: 'On my way', says: 'On my way', color: '#5fd0ff', at: 2 },
  ready: { name: 'Ready', says: 'Ready', color: '#7de08a', at: 3 },
  help: { name: 'Help', says: 'Help', color: '#ffd84a', at: 4 },
  wait: { name: 'Wait', says: 'Wait', color: '#c9a6ff', at: 5 },
  what: { name: '?', says: '?', color: '#ffe36a', at: 6 },
  nice: { name: 'Nice', says: 'Nice', color: '#ff9fd0', at: 7 },
};
export const PING_WHEEL = Object.keys(PINGS).filter((k) => PINGS[k].at != null).sort((a, b) => PINGS[a].at - PINGS[b].at);
/** `most` in a burst, one back every `back` seconds; for `hype` seconds after a clutch, one back every `hypeBack`. `reach`: metres. `alone`: how long the last one up must have been so. */
export const PING = { most: 5, back: 1.5, hype: 10, hypeBack: 0.35, reach: 90, alone: 2 };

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
    // the allowance: kept on the hero here (never on the save), filled again as time goes by
    const back = this.time < (this.hypeTill || 0) ? PING.hypeBack : PING.back;
    const left = h.pingAt == null ? PING.most : Math.min(PING.most, h.pingN + (this.time - h.pingAt) / back);
    h.pingAt = this.time;
    if (left < 1) { h.pingN = left; this.emit('pingWait', {}); return false; }
    h.pingN = left - 1;
    for (const o of to) this.emit('ping', { hero: o.pid, from: h.pid, kind: c.kind, x: Math.round(x * 10) / 10, z: Math.round(z * 10) / 10, e, h: who });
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
