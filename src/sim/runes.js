// (2.77.4) Runes. Ko Ko, 28 Dec 2026: "runes that doubles exp should not show up in the boss room, only in mobbing areas. Additionally the runes should have unique effects
// ... (have 1 that boost dmg, 1 that does AOE, poison area, random lazer, lower cds for non-ultimate skills to a few seconds etc.). The runes also should take time to channel
// so players don't pick it up by mistake", and "the runes' special effect apart from the common exp boost should end the moment the player leaves the same room/map, to prevent
// players from cheesing bosses with some of the rune buffs."
// - Every rune gives the EXP (surprises.js EVENTS.rune: it goes with you from map to map) and one power of its own for `secs`.
// - Its power stays on the map it came from, and does nothing to a boss.
// - It is taken by being in its ring for most of a second, moving, fighting or not (2.108.0; it asked for two and a half seconds standing still). One a hero, then none for RUNE.wait.
import { dHypot } from './dmath.js';
import { EVENTS } from './surprises.js';
export const RUNE = { hold: 0.8 /* (2.108.0) Ko Ko: "rune takes too long to take": it was two and a half seconds standing still, broken by any blow. Still a moment, for his earlier "so players don't pick it up by mistake": running straight across the ring takes less */, secs: 60, wait: 600, keep: 3, keepLong: 5 };
export const RUNES = {
  might: { name: 'Rune of Might', color: 0xff8a3a, more: 0.5, icon: 'hs_att', short: 'Everything you hit takes 50% more', text: 'every blow lands half again as hard' },
  storm: { name: 'Rune of Storms', color: 0x7ab8ff, every: 1.4, r: 10, n: 8, ad: 4.5, icon: 'spark_lance', short: 'Lightning strikes whatever is near you', text: 'lightning finds everything near you' },
  blight: { name: 'Rune of Blight', color: 0x9adf3a, every: 0.5, r: 13, ad: 1.3, icon: 'strangling_roots', short: 'Poison ground around the rune: fight there', text: 'the ground round the rune turns to poison' },
  lances: { name: 'Rune of Lances', color: 0xf07ad8, every: 0.9, r: 18, w: 1.7, len: 26, ad: 5.5, icon: 'ley_meeting', short: 'Beams of light cut whatever is near you', text: 'beams of light cut through whatever is near you' },
  haste: { name: 'Rune of Echoes', color: 0x7dffd8, icon: 'hs_haste', short: `Your skills come back in ${RUNE.keep} seconds`, text: `every skill but your greatest comes back in ${RUNE.keep} seconds` },
};
export const RUNE_IDS = Object.keys(RUNES);
export const RUNE_LONG = 300; // a skill with a wait this long is a class's greatest, and no rune hurries it

export const runeMethods = {
  /** The rune standing on this map: who is in its ring, and how far along they are. */
  stepRune(ev, dt, near) {
    ev.t -= dt;
    let best = 0;
    for (const h of near(ev.r)) {
      const p = h.player, still = !(p.runeWait > 0); // (moving, striking or neither)
      p.runeHold = still ? (p.runeHold || 0) + dt : 0;
      if (p.runeHold > best) best = p.runeHold;
      if (p.runeHold < RUNE.hold) continue;
      return this.takeRune(ev, near);
    }
    for (const h of this.heroes) if (h.player.runeHold > 0 && dHypot(h.player.x - ev.x, h.player.z - ev.z) > ev.r) h.player.runeHold = 0;
    ev.k = best / RUNE.hold;
    if (ev.t <= 0 && !best) { this.emit('eventFail', { kind: 'rune', faded: true }); this.happening = null; }
  },
  takeRune(ev, near) {
    const R = EVENTS.rune, K = RUNES[ev.rune] ? ev.rune : 'might';
    for (const h of near(R.share)) {
      if (h.player.runeWait > 0) continue;
      this.as(h, (p) => {
        p.runeLeft = R.secs; p.runeWait = RUNE.wait; p.runeHold = 0;
        p.rune = { k: K, t: RUNE.secs, map: this.map.id, x: ev.x, z: ev.z, next: 0.2, n: 0 };
        this.emit('runeTaken', { secs: R.secs, more: Math.round(R.exp * 100), rune: K, power: RUNE.secs, hero: h.pid, x: ev.x, z: ev.z });
      });
    }
    this.happening = null;
  },
  /** A blow while a rune's power is on (never on a boss). */
  runeBlow(e) { const U = this.player.rune; return U && U.k === 'might' && !e.def.boss ? 1 + RUNES.might.more : 1; },
  /** Each step of a hero's rune: gone the moment they are on another map. */
  runePower(dt) {
    const p = this.player, U = p.rune;
    if (!U) return;
    const D = RUNES[U.k];
    if (!D || !this.map || U.map !== this.map.id || (U.t -= dt) <= 0) { p.rune = null; this.emit('runeOver', { rune: U.k, left: this.map && U.map !== this.map.id }); return; }
    if (p.dead) return;
    if (U.k === 'haste') {
      for (const s in p.cd) { const def = this.kit[s]; if (!def || def.cd >= RUNE_LONG) continue; const most = def.ult || def.cd >= 60 ? RUNE.keepLong : RUNE.keep; if (p.cd[s] > most) p.cd[s] = most; }
      return;
    }
    if (!D.every || (U.next -= dt) > 0) return;
    U.next += D.every; U.n++;
    const foes = (x, z, r) => this.enemies.filter((e) => !e.dead && e.state !== 'spawn' && !e.def.boss && !e.ally && dHypot(e.x - x, e.z - z) <= r + e.radius);
    const hit = (e, ad) => this.hitEnemy(e, p.stats.ad * ad, { source: 'rune', canCrit: false, dot: U.k === 'blight' });
    if (U.k === 'blight') { for (const e of foes(U.x, U.z, D.r)) hit(e, D.ad); return; }
    const L = foes(p.x, p.z, D.r).sort((a, b) => dHypot(a.x - p.x, a.z - p.z) - dHypot(b.x - p.x, b.z - p.z) || a.id - b.id);
    if (!L.length) { U.next = 0.2; return; }
    if (U.k === 'storm') {
      const pts = L.slice(0, D.n).map((e) => [e.x, e.z]);
      this.emit('runeFx', { rune: 'storm', pts, x: p.x, z: p.z });
      for (const e of L.slice(0, D.n)) hit(e, D.ad);
    } else if (U.k === 'lances') {
      // a beam through one of them, from a side of its own each time
      const a = L[Math.floor(this.streamRng('rune', this.ticks)() * L.length)], b = L.length > 1 ? L[(L.indexOf(a) + 1 + (U.n % (L.length - 1))) % L.length] : { x: p.x, z: p.z };
      const d = dHypot(b.x - a.x, b.z - a.z) || 1, ux = d > 0.05 ? (b.x - a.x) / d : 1, uz = d > 0.05 ? (b.z - a.z) / d : 0, h = D.len / 2;
      this.emit('runeFx', { rune: 'lances', x: a.x - ux * h, z: a.z - uz * h, ex: a.x + ux * h, ez: a.z + uz * h, w: D.w });
      for (const e of foes(a.x, a.z, h)) { const dx = e.x - a.x, dz = e.z - a.z; if (Math.abs(dx * uz - dz * ux) <= D.w + e.radius) hit(e, D.ad); }
    }
  },
};
