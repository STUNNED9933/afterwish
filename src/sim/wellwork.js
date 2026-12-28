// (2.83.0) The Ley Mage, reworked (docs/design/berserker-and-bosses.md, 29 December 2026). One idea: places. What is thrown near a place of hers goes to it.
//
//   Q  Ley Bolt   a bolt; two that go out to either side and cross where she aims; the heavy bolt (two of the three were the same)
//   W  Ley Well   it draws them in and Marks them; for 4 seconds every bolt of hers that passes near bends into it and bursts there, twice; it shuts by itself, or pressed again, the harder the more it has drunk (it was the line that nine paths had)
import { unliftable } from './juggle.js';
import { dAtan2, dCos, dSin, dHypot } from './dmath.js';
const dist = (ax, az, bx, bz) => dHypot(ax - bx, az - bz), r2 = (v) => Math.round(v * 100) / 100;
export const WELL = { reach: 14, r: 5.5, secs: 4.2, every: 0.5, first: 0.45, tick: 0.11, pull: 3.4, near: 5, burst: 3.8, share: 1, again: 0.5, beat: 0.18, shut: 0.55, per: 0.18, most: 6 };
export const BOLTS = {
  names: { type: 'bolt', names: ['Ley Bolt', 'Crossing Bolts', 'Heavy Bolt'], says: ['a bolt', 'two bolts from either side that cross where you aim', 'a heavy bolt that flies further, with twice the burst'] },
  steps: [{ mult: 0.5 }, { mult: 0.56, cross: true }, { mult: 1.58, splashMult: 2.2, rangeMult: 1.2, heavy: true }],
};
export const wellworkMethods = {
  // ---- Q
  /** (world.js 'bolt') Her Q: into the Well if it passes near one, or two that cross. True: done. */
  leyBolt(slot, def, a, x, z, dmg) {
    const p = this.player, W = p.well; if (slot !== 'q' || p.spec !== 'leymage' || !def.qStep) return false; p.facing = a; p.castLock = 0.12;
    if (W) {
      const cs = dCos(a), sn = dSin(a), rx = W.x - p.x, rz = W.z - p.z, u = Math.max(0, Math.min(def.range, rx * cs + rz * sn));
      if (dist(p.x + cs * u, p.z + sn * u, W.x, W.z) <= WELL.near && dHypot(rx, rz) <= def.range + 2) {
        const t = 0.05 + dHypot(rx, rz) / def.speed; W.n = Math.min(WELL.most, (W.n || 0) + 1); this.delayed.push({ t, kind: 'wellBurst', pid: this.cur.pid, slot, x: W.x, z: W.z, dmg, again: true, big: !!def.splashMult && def.qStep === 3 });
        this.emit('cast', { slot, fx: 'wellbolt', x: p.x, z: p.z, dir: a, tx: W.x, tz: W.z, secs: r2(t), step: def.qStep, ley: true }); return true;
      }
    }
    if (!def.cross) return false;
    const d = Math.max(4, Math.min(def.range, dist(x, z, p.x, p.z))), tx = p.x + dCos(a) * d, tz = p.z + dSin(a) * d;
    for (const s of [-1, 1]) { const ox = p.x - dSin(a) * 2.2 * s, oz = p.z + dCos(a) * 2.2 * s, b = dAtan2(tz - oz, tx - ox); this.projectiles.push({ id: this.nextId++, owner: 'player', kind: 'bolt', fx: 'ley', slot, x: ox, z: oz, px: ox, pz: oz, vx: dCos(b) * def.speed, vz: dSin(b) * def.speed, speed: def.speed, radius: 0.5, dmg: dmg * 0.55, splash: (def.splash || 0) * (this.mods.qRadius || 1), splashMult: this.mods.qSplashFull ? 1 : def.splashMult || 0, bleed: this.mods.qBleed || 0, parryable: false, reflected: false, life: def.range / def.speed, dead: false }); }
    this.emit('cast', { slot, fx: 'bolt', x: p.x, z: p.z, dir: a, ley: true }); return true;
  },
  wellBurst(d) {
    for (const e of this.sigRingFoes(d.x, d.z, WELL.burst)) this.hitEnemy(e, d.dmg * (d.again ? WELL.share : WELL.again), { source: d.slot, heavy: d.big });
    this.emit('sig', { k: d.again ? 'drink' : 'echo', slot: 'z', sig: 'well', x: d.x, z: d.z, radius: WELL.burst, big: d.big }); if (d.again) this.delayed.push(Object.assign({}, d, { t: WELL.beat, again: false, done: undefined }));
  },
  // ---- W
  castWell(slot, x, z, a, dmg, say) {
    const p = this.player, d = Math.min(WELL.reach, dist(x, z, p.x, p.z)); if (p.well) this.wellShut(); p.facing = a; p.castLock = 0.12;
    const W = p.well = { slot, dmg, x: r2(p.x + dCos(a) * d), z: r2(p.z + dSin(a) * d), until: this.time + WELL.secs, next: this.time + WELL.every, n: 0 };
    for (const e of this.sigRingFoes(W.x, W.z, WELL.r)) this.hitEnemy(e, dmg * WELL.first, { source: slot }); say('cast', { dir: a, tx: W.x, tz: W.z, radius: WELL.r, secs: WELL.secs });
  },
  wellStep(dt) {
    const p = this.player, W = p.well; if (p.dead) { p.well = null; return; }
    for (const e of this.sigRingFoes(W.x, W.z, WELL.r)) { if (unliftable(e)) continue; const d = dist(e.x, e.z, W.x, W.z); if (d < 0.7) continue; const go = Math.min(d - 0.6, WELL.pull * dt); e.x += ((W.x - e.x) / d) * go; e.z += ((W.z - e.z) / d) * go; }
    if (this.time >= W.next) { W.next += WELL.every; for (const e of this.sigRingFoes(W.x, W.z, WELL.r)) this.hitEnemy(e, W.dmg * WELL.tick, { source: W.slot, sigEcho: true, chainEcho: true }); }
    if (this.time >= W.until) this.wellShut();
  },
  /** Its time is up, or pressed again. */
  wellShut() {
    const p = this.player, W = p.well; if (!W) return true; p.well = null; const k = WELL.shut + WELL.per * W.n;
    for (const e of this.sigRingFoes(W.x, W.z, WELL.burst)) this.hitEnemy(e, W.dmg * k, { source: W.slot, heavy: true });
    this.emit('sig', { k: 'shut', slot: W.slot, sig: 'well', x: W.x, z: W.z, radius: WELL.burst, n: W.n }); return true;
  },
  /** (world.js, a key pressed) */
  wellAgain(slot) { const W = this.player.well; return W && W.slot === slot ? this.wellShut() : false; },
};
