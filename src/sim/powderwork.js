// (2.83.0) The Corsair, reworked (docs/design/berserker-and-bosses.md, 29 December 2026). One idea: powder everywhere, then one spark.
//
//   Q  Flintlock Shot   a shot; two from the hip at the two nearest, a cask under each; and the blunderbuss, a wide blast that sets off every cask it reaches (it was one shot, over and over)
//   W  Powder Line      poured along the ground where she aims; a shot, a cask, a cannonball or a second press lights it, and the fire runs along it to every cask beside it (it was the line that nine paths had)
//   S  Deck Gun         set down where she stands; it fires at once where she aims, and again at each press, three rounds, the last the great one (it was the Assassin's Shadow Swap)
//   D  Coin Toss        a coin in the air where she aims; the next Q goes to it and rings off to everybody round it, sure crits. Heads, and it rings twice (it was a second hook: E is one)
// E, R, A, F, Z, X, C, T stay.
import { dAtan2, dCos, dSin, dHypot } from './dmath.js';
const dist = (ax, az, bx, bz) => dHypot(ax - bx, az - bz), r2 = (v) => Math.round(v * 100) / 100;
export const DICE = { dur: 10, as: 0.25, crit: 25, dmg: 0.3 };
export const POWDER = {
  hip: { share: 0.5 },
  blast: { len: 15, angle: 0.8, close: 5, more: 0.3, reach: 1.2 },
  line: { len: 12, width: 2.2, secs: 2, pour: 0.3, burn: 1.05, slow: 0.3, run: 0.4, near: 2.4, parts: 6 },
  gun: { secs: 8, rounds: 3, idle: 1.5, reach: 16, r: 3.4, gap: 0.32, fly: 0.3, hit: 0.55, last: 1.1, lastR: 4.2, near: 1 },
  reroll: 2,
  coin: { reach: 10, up: 0.18, secs: 3, r: 9, most: 7, own: 0.8, again: 0.6, beat: 0.18, fall: 0.35, fallR: 3 },
};
export const PISTOLS = {
  names: { type: 'shot', names: ['Flintlock Shot', 'From the Hip', 'Blunderbuss'], says: ['a shot that leaves a powder cask', 'both pistols, at the two enemies nearest, and a cask under each', 'a wide blast 15 m long that sets off every cask it reaches, a third harder up close'] },
  steps: [{ mult: 0.5 }, { mult: 0.56, hip: true }, { mult: 1.58, blast: true, heavy: true, range: POWDER.blast.len }],
};
export const powderworkMethods = {
  // ---- Q
  /** (forms.js 'shot') What this press of Q does when it is not a plain shot. True: done. */
  pistolStep(slot, def, dmg, x, z, t) {
    const p = this.player, H = POWDER.hip, B = POWDER.blast; if (slot !== 'q' || !(def.hip || def.blast)) return false;
    const a = dAtan2(t.z - p.z, t.x - p.x), twice = this.mods.qTwice && !this.recasting ? 2 : 1; p.facing = a; p.castLock = 0.16;
    if (def.hip) {
      let o = null, bd = 1e9; for (const e of this.enemies) { if (e === t || e.dead || e.state === 'spawn' || e.ally) continue; const d = dist(e.x, e.z, p.x, p.z); if (d <= def.range && d < bd) { bd = d; o = e; } }
      const two = [t, o || t]; for (const [i, e] of two.entries()) for (let n = 0; n < twice; n++) this.shot2(p, dAtan2(e.z - p.z, e.x - p.x) + (o ? 0 : i ? 0.05 : -0.05) + n * 0.06, def, dmg * H.share, slot, { targetId: e.id });
      this.emit('cast', { slot, fx: 'hip_shot', x: p.x, z: p.z, dir: a, dir2: o ? r2(dAtan2(o.z - p.z, o.x - p.x)) : undefined, tx: t.x, tz: t.z, id: t.id }); return true;
    }
    this.bussBlast(slot, dmg, p.x, p.z, a); if (twice > 1) this.delayed.push({ t: 0.16, kind: 'bussBlast', pid: this.cur.pid, slot, dmg, a }); // (Dread Captain: Loaded Chamber) the other barrel
    return true;
  },
  bussBlast(slot, dmg, x, z, a, echo) {
    const p = this.player, B = POWDER.blast; let n = 0; const from = [x, z];
    for (const e of this.enemies) {
      if (e.dead || e.state === 'spawn' || e.ally) continue; const d = dist(e.x, e.z, x, z); if (d > B.len + e.radius) continue;
      let q = dAtan2(e.z - z, e.x - x) - a; while (q > Math.PI) q -= 2 * Math.PI; while (q < -Math.PI) q += 2 * Math.PI;
      if (Math.abs(q) > B.angle / 2 + e.radius / Math.max(1, d)) continue; n++; this.hitEnemy(e, dmg * (d <= B.close + e.radius ? 1 + B.more : 1), { source: slot, heavy: true });
    }
    for (const c of this.casks || []) if (c.pid === this.cur.pid && !c.fuseAt && dist(c.x, c.z, x, z) <= B.len + B.reach) { let q = dAtan2(c.z - z, c.x - x) - a; while (q > Math.PI) q -= 2 * Math.PI; while (q < -Math.PI) q += 2 * Math.PI; if (Math.abs(q) <= B.angle / 2 + 0.2 || dist(c.x, c.z, x, z) < 2) c.fuseAt = this.time + 0.06 + dist(c.x, c.z, x, z) * 0.012; }
    this.powderSpark(x + dCos(a) * 4, z + dSin(a) * 4, 4); p.castLock = Math.max(p.castLock || 0, 0.18);
    this.emit('cast', { slot, fx: 'blunderbuss', x: from[0], z: from[1], dir: a, range: B.len, angle: B.angle, hits: n });
  },
  // ---- W
  castPowder(slot, x, z, a, dmg, say) {
    const p = this.player, S = POWDER.line; if (p.powder) this.powderLight(); p.facing = a; p.castLock = 0.12;
    const L = { slot, dmg, x: r2(p.x), z: r2(p.z), a, until: this.time + S.secs, from: this.time + 0.12 }, ids = [];
    for (const e of this.sigLaneFoes(L.x, L.z, a, S.len, S.width)) { ids.push(e.id); this.hitEnemy(e, dmg * S.pour, { source: slot, sigEcho: true, chainEcho: true }); if (e.dead) continue; e.slowT = Math.max(e.slowT || 0, 2); e.slow = Math.max(e.slow || 0, S.slow); }
    p.powder = L; say('cast', { dir: a, len: S.len, width: S.width, secs: S.secs, ids });
  },
  /** Something burns at (x, z), r round: her powder catches. */
  powderSpark(x, z, r = 1) {
    const P = this.player && this.player.powder; if (!P || this.time < P.from) return; const S = POWDER.line, c = dCos(P.a), s = dSin(P.a), u = Math.max(0, Math.min(S.len, (x - P.x) * c + (z - P.z) * s));
    if (dist(x, z, P.x + c * u, P.z + s * u) <= S.width / 2 + r) this.powderLight(u);
  },
  /** The fire runs from where it was lit (her end, at a press) both ways along the line. */
  powderLight(at = 0) {
    const p = this.player, P = p.powder, S = POWDER.line; if (!P) return true; p.powder = null;
    const burnt = [], bit = S.len / S.parts; for (let i = 0; i < S.parts; i++) { const m = (i + 0.5) * bit; this.delayed.push({ t: 0.02 + (Math.abs(m - at) / S.len) * S.run, kind: 'powderFire', pid: this.cur.pid, slot: P.slot, dmg: P.dmg * S.burn, x: P.x + dCos(P.a) * i * bit, z: P.z + dSin(P.a) * i * bit, a: P.a, len: bit, burnt }); }
    this.emit('sig', { k: 'light', slot: P.slot, sig: 'powder', x: P.x, z: P.z, dir: P.a, len: S.len, at: r2(at), run: S.run, width: S.width }); return true;
  },
  powderFire(d) {
    const S = POWDER.line; for (const e of this.sigLaneFoes(d.x, d.z, d.a, d.len, S.width)) if (!d.burnt.includes(e.id)) { d.burnt.push(e.id); this.hitEnemy(e, d.dmg, { source: d.slot, heavy: true }); }
    const mx = d.x + dCos(d.a) * d.len * 0.5, mz = d.z + dSin(d.a) * d.len * 0.5; for (const c of this.casks || []) if (c.pid === this.cur.pid && !c.fuseAt && dist(c.x, c.z, mx, mz) <= S.near) c.fuseAt = this.time + 0.05;
  },
  // ---- S
  castGun(slot, a, dmg, say, tx, tz) {
    const p = this.player, S = POWDER.gun, x = r2(p.x), z = r2(p.z); p.castLock = 0.1;
    p.gun = { slot, dmg, x, z, a, left: S.rounds, until: this.time + S.secs, next: this.time + 0.2, first: [tx, tz] }; say('cast', { dir: a, secs: S.secs, left: S.rounds });
  },
  /** Pressed again: a round, where she aims. */
  gunFire(x, z) {
    const p = this.player, G = p.gun, S = POWDER.gun; if (!G) { return false; } if (this.time < G.next) return true;
    const a = dAtan2(z - G.z, x - G.x), L = Math.min(S.reach, Math.max(1.5, dist(x, z, G.x, G.z))), tx = r2(G.x + dCos(a) * L), tz = r2(G.z + dSin(a) * L), last = --G.left <= 0; G.next = this.time + S.gap; G.a = a;
    this.delayed.push({ t: S.fly, kind: 'deckBall', pid: this.cur.pid, slot: G.slot, x: tx, z: tz, fx: G.x, fz: G.z, dmg: G.dmg * (last ? S.last : S.hit), r: last ? S.lastR : S.r, last });
    this.emit('sig', { k: 'fire', slot: G.slot, sig: 'gun', x: G.x, z: G.z, tx, tz, dir: r2(a), secs: S.fly, radius: last ? S.lastR : S.r, left: G.left, last });
    if (last) { const at = [G.x, G.z]; p.gun = null; if (this.evoOn(G.slot, 'back')) this.wayBack(G.slot, at[0], at[1]); } // (2nd Job)
    return true;
  },
  deckBall(d) {
    let best = null; for (const e of this.sigRingFoes(d.x, d.z, d.r)) { this.hitEnemy(e, d.dmg, { source: d.slot, heavy: d.last }); if (!e.dead && (!best || e.maxHp > best.maxHp)) best = e; }
    if (d.last && best && this.evoOn(d.slot, 'mark')) this.markSure(best); // (3rd Job)
    for (const c of this.casks || []) if (c.pid === this.cur.pid && !c.fuseAt && dist(c.x, c.z, d.x, d.z) <= d.r + POWDER.gun.near) c.fuseAt = this.time + 0.05;
    this.powderSpark(d.x, d.z, d.r); this.emit('sig', { k: 'land', slot: d.slot, sig: 'gun', x: d.x, z: d.z, radius: d.r, last: d.last });
  },
  // ---- D
  castCoin(slot, x, z, a, dmg, say) {
    const p = this.player, S = POWDER.coin, L = Math.min(S.reach, Math.max(2, dist(x, z, p.x, p.z))), tx = r2(p.x + dCos(a) * L), tz = r2(p.z + dSin(a) * L); p.facing = a; p.castLock = 0.08;
    p.coin = { slot, dmg, x: tx, z: tz, heads: this.rng() < 0.5, from: this.time + S.up, until: this.time + S.up + S.secs }; say('cast', { dir: a, tx, tz, up: S.up, secs: S.up + S.secs, radius: S.r });
  },
  /** (forms.js 'shot', before anything else) A coin in the air: this Q is for it. */
  coinShot(slot, dmg) {
    const p = this.player, C = p.coin, S = POWDER.coin; if (!C || slot !== 'q' || this.time < C.from || this.recasting) return false; p.coin = null;
    p.facing = dAtan2(C.z - p.z, C.x - p.x); p.castLock = 0.16; this.coinRing({ slot, dmg, x: C.x, z: C.z, own: C.dmg, from: C.slot }, 1);
    if (C.heads) this.delayed.push({ t: S.beat, kind: 'coinRing', pid: this.cur.pid, slot, dmg, x: C.x, z: C.z, own: C.dmg, from: C.slot }); else if (p.cd[C.slot] > 0) p.cd[C.slot] *= 0.5;
    this.sigLuck(); this.emit('cast', { slot, fx: 'coin_shot', x: p.x, z: p.z, dir: p.facing, tx: C.x, tz: C.z, heads: C.heads }); this.emit('chain', { spec: 'corsair', name: C.heads ? 'Heads: twice!' : 'Tails: back in half the time', x: C.x, z: C.z, radius: 1.4 }); return true;
  },
  coinRing(d, first) {
    const S = POWDER.coin, k = first ? 1 : S.again, L = this.sigRingFoes(d.x, d.z, S.r).sort((a, b) => dist(a.x, a.z, d.x, d.z) - dist(b.x, b.z, d.x, d.z)).slice(0, S.most), pts = [];
    for (const e of L) { pts.push([r2(e.x), r2(e.z)]); this.hitEnemy(e, d.own * S.own * k, { source: d.from, forceCrit: true }); if (!e.dead) this.hitEnemy(e, d.dmg * k, { source: d.slot, forceCrit: true }); }
    this.emit('sig', { k: 'ring', slot: d.from, sig: 'coin', x: d.x, z: d.z, pts, first: !!first });
  },
  // ---- A
  /** Loaded Dice: a roll, and what it brings. Pressed again within 2 seconds: once more, and that one stays. */
  rollDice(slot, again) {
    const p = this.player, roll = this.job3Dice(1 + Math.floor(this.rng() * 6)), dur = DICE.dur + (this.mods.wDuration || 0), as = roll <= 2 || roll === 6, crit = roll === 3 || roll === 4 || roll === 6, more = roll >= 5; // (1.74.38) Broadside Luck, Jackpot Volley (sim/jobs3.js)
    if (again) { p.rushT = 0; p.rushAs = 0; }
    p.diceT = dur; p.diceCrit = crit ? DICE.crit : 0; p.diceDmg = more ? DICE.dmg : 0;
    if (as) { p.rushAs = Math.max(p.rushT > 0 ? p.rushAs || 0 : 0, DICE.as); p.rushT = Math.max(p.rushT || 0, dur); }
    if (as || again) this.recalcStats();
    p.reroll = again || roll === 6 ? null : { slot, until: this.time + POWDER.reroll };
    const what = roll === 6 ? 'all three' : as ? `${Math.round(DICE.as * 100)}% faster attacks` : crit ? `+${DICE.crit}% crit` : `${Math.round(DICE.dmg * 100)}% more damage`;
    this.emit('dice', { x: p.x, z: p.z, roll, what, again: !!again }); this.emit('buff', { name: `Dice: ${roll} · ${what}`, x: p.x, z: p.z }); return true;
  },
  /** (world.js, a key pressed) What of hers stands on this key already. */
  powderAgain(slot, x, z) {
    const p = this.player;
    if (p.powder && p.powder.slot === slot) return this.powderLight();
    if (p.gun && p.gun.slot === slot) return this.gunFire(x, z);
    if (p.reroll && p.reroll.slot === slot) { const go = this.time <= p.reroll.until; p.reroll = null; if (go) return this.rollDice(slot, true); }
    return false;
  },
  // ---- each step
  powderStep() {
    const p = this.player; if (p.dead) { p.powder = p.gun = p.coin = null; return; }
    if (p.powder && this.time >= p.powder.until) this.powderLight();
    const G = p.gun, C = p.coin; if (G && G.first && this.time >= G.next) { const [fx, fz] = G.first; G.first = null; this.gunFire(fx, fz); } // the first goes where she aimed as she set it down
    if (p.gun && p.gun === G && this.time >= Math.min(G.next + POWDER.gun.idle, G.until - POWDER.gun.gap * G.left) && this.time >= G.next) { // what she does not fire, it fires at whoever is nearest
      let t = null, bd = 1e9; for (const e of this.enemies) { if (e.dead || e.state === 'spawn' || e.ally) continue; const d = dist(e.x, e.z, G.x, G.z); if (d < bd && d <= POWDER.gun.reach + 2) { bd = d; t = e; } }
      if (t) this.gunFire(t.x, t.z); else if (this.time >= G.until) { p.gun = null; this.emit('sig', { k: 'gone', slot: G.slot, sig: 'gun', x: G.x, z: G.z }); }
    }
    if (C && this.time >= C.until) { p.coin = null; for (const e of this.sigRingFoes(C.x, C.z, POWDER.coin.fallR)) this.hitEnemy(e, C.dmg * POWDER.coin.fall, { source: C.slot }); this.emit('sig', { k: 'fall', slot: C.slot, sig: 'coin', x: C.x, z: C.z }); }
  },
};
