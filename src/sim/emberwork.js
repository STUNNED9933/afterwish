// (2.83.0) The Pyromancer, reworked (docs/design/berserker-and-bosses.md, 29 December 2026). One idea: fire that gathers, and then all goes up at once.
//
//   Q  Searing Chain   a lash to everybody; a ring of fire that rolls out through everybody; and everything that is burning goes up where it stands (it was the same lash, over and over)
//   W  Firefly         a small thing of fire that goes from one to the next by itself, a burn more at each; press again and it goes off where it is, the harder the more it has bitten (it was the line that nine paths had)
import { dAtan2, dHypot } from './dmath.js';
const dist = (ax, az, bx, bz) => dHypot(ax - bx, az - bz), r2 = (v) => Math.round(v * 100) / 100;
export const EMBERS = {
  ring: { speed: 34 },
  pyre: { reach: 15, r: 3.2, splash: 0.3 },
  fly: { reach: 14, near: 5, hop: 8, every: 0.32, most: 7, bite: 0.3, r: 3.6, base: 0.35, per: 0.13 },
};
export const LASHES = {
  names: { type: 'chain', names: ['Searing Chain', 'Rolling Fire', 'All Goes Up'], says: ['a lash of fire to everybody near', 'a ring of fire that rolls out through everybody', 'everything burning within 15 m goes up where it stands, and burns whoever is beside it'] },
  steps: [{ mult: 0.5 }, { mult: 0.56, roll: true }, { mult: 1.58, pyre: true, heavy: true, range: EMBERS.pyre.reach }],
};
export const emberworkMethods = {
  // ---- Q
  /** (forms.js 'chain') The second and the third press of her Q. True: done. */
  lashStep(slot, def, dmg, burn) {
    const p = this.player, P = EMBERS.pyre; if (slot !== 'q' || !(def.roll || def.pyre)) return false;
    const all = this.enemies.filter((e) => !e.dead && e.state !== 'spawn' && !e.ally && dist(e.x, e.z, p.x, p.z) - e.radius <= def.range), hot = def.pyre ? all.filter((e) => e.burnT > 0) : all, L = hot.length ? hot : all.filter((e) => dist(e.x, e.z, p.x, p.z) - e.radius <= 12);
    if (!L.length) { this.emit('noTarget', { slot, x: p.x, z: p.z }); p.cd[slot] = 0; return true; }
    const heat = (e) => 1 + (def.perStack || 0) * Math.min(e.burnT > 0 ? e.burnStacks || 0 : 0, 60); p.castLock = 0.14;
    for (const [i, e] of L.entries()) this.delayed.push({ t: def.roll ? 0.03 + dist(e.x, e.z, p.x, p.z) / EMBERS.ring.speed : 0.1 + 0.012 * (i % 8), kind: 'chainHit', pid: this.cur.pid, id: e.id, dmg: dmg * heat(e), slot, burn });
    if (def.pyre) this.delayed.push({ t: 0.12, kind: 'pyreRound', pid: this.cur.pid, slot, dmg: dmg * P.splash, pts: L.map((e) => [e.x, e.z, e.id]) });
    this.emit('cast', { slot, fx: def.roll ? 'rollfire' : 'allup', x: p.x, z: p.z, range: def.range, pts: def.pyre ? L.map((e) => [r2(e.x), r2(e.z)]) : undefined, radius: P.r }); return true;
  },
  /** Whoever stands beside one that goes up is burnt too (once, however many go up round it). */
  pyreRound(d) {
    for (const e of this.enemies) if (!e.dead && e.state !== 'spawn' && !e.ally && d.pts.some(([x, z, id]) => id !== e.id && dist(e.x, e.z, x, z) <= EMBERS.pyre.r + e.radius)) this.hitEnemy(e, d.dmg, { source: d.slot, sigEcho: true, chainEcho: true, canCrit: false });
  },
  // ---- W
  castFly(slot, x, z, a, dmg, say) {
    const p = this.player, S = EMBERS.fly; if (p.fly) this.flyBurst(); let t = null, bd = 1e9; p.facing = a; p.castLock = 0.1;
    for (const e of this.enemies) { if (e.dead || e.state === 'spawn' || e.ally || dist(e.x, e.z, p.x, p.z) > S.reach + e.radius) continue; const d = dist(e.x, e.z, x, z); if (d < bd) { bd = d; t = e; } }
    p.fly = { slot, dmg, x: r2(p.x), z: r2(p.z), to: t ? t.id : 0, n: 0, next: this.time + (t ? 0.12 + dist(t.x, t.z, p.x, p.z) / 40 : 0.3) }; say('cast', { dir: a, to: t ? t.id : undefined, tx: t ? r2(t.x) : r2(x), tz: t ? r2(t.z) : r2(z), secs: r2(p.fly.next - this.time) });
  },
  flyStep() {
    const p = this.player, F = p.fly, S = EMBERS.fly; if (p.dead) { p.fly = null; return; } if (this.time < F.next) return;
    const e = this.enemyById(F.to); if (e && !e.dead) { F.x = r2(e.x); F.z = r2(e.z); F.n++; this.hitEnemy(e, F.dmg * S.bite, { source: F.slot }); if (!e.dead) this.addBurn(e, 1 + F.n * 0.5); } else if (!F.to) { this.flyBurst(); return; }
    if (F.n >= S.most) { this.flyBurst(); return; }
    let t = null, bs = 1e9; for (const o of this.enemies) { if (o.dead || o.state === 'spawn' || o.ally) continue; const d = dist(o.x, o.z, F.x, F.z); if (d > S.hop + o.radius) continue; const s = d * 0.4 + (o.burnT > 0 ? o.burnStacks || 0 : 0) * 0.5 + (o.id === F.to ? 30 : 0); if (s < bs) { bs = s; t = o; } }
    if (!t) { this.flyBurst(); return; }
    F.to = t.id; F.next = this.time + S.every; this.emit('sig', { k: 'hop', slot: F.slot, sig: 'firefly', x: F.x, z: F.z, tx: r2(t.x), tz: r2(t.z), to: t.id, secs: S.every, n: F.n });
  },
  /** Pressed again, or it has bitten enough: it goes off where it is. */
  flyBurst() {
    const p = this.player, F = p.fly, S = EMBERS.fly; if (!F) return true; p.fly = null; const at = F.n ? this.enemyById(F.to) : null, x = at && !at.dead ? r2(at.x) : F.x, z = at && !at.dead ? r2(at.z) : F.z;
    for (const e of this.sigRingFoes(x, z, S.r)) { this.hitEnemy(e, F.dmg * (S.base + S.per * F.n), { source: F.slot, heavy: true }); if (!e.dead) this.addBurn(e, 1 + F.n * 0.5); }
    this.emit('sig', { k: 'burst', slot: F.slot, sig: 'firefly', x, z, radius: S.r, n: F.n }); return true;
  },
  /** (world.js, a key pressed) */
  emberAgain(slot) { const F = this.player.fly; return F && F.slot === slot ? this.flyBurst() : false; },
};
