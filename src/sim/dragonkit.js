// (28 Dec 2026) The Sharpshooter's dragon, a companion. Ko Ko: "not making use of the dragon and not good enough dragon attacks. bossing form is also hard to trigger for mobbing"; "it should be a companion that fight along sider
// her". It was a key: there for six seconds in ten, and all that her other skills do with it (chains.js REACTIONS) waited for it to be circling that very enemy. Now it never leaves. An arrow is an order: it goes for whatever she
// struck last and bites everything round it; she stops shooting, and it comes home to her shoulder. D sends it down a line in fire. All that it strikes feeds its Hunger, and when that is full, R calls it to its full size
// (Dragonsight, forms.js), when she chooses: three Wyrmmarks on ONE enemy never came in a pack, where every arrow marks somebody else. She is never a dragon herself.
// The dragon is one of her projectiles (kind 'sig', sig 'hound', keep: true), so that a friend online sees it as she does; the dragonfire of Wyrm's Roar is the same thing without `keep`, drawn as fire (signature.js, render/sigfx.js).
import { dCos, dSin } from './dmath.js';

export const DRAGON = {
  tick: 0.5, radius: 3, speed: 30, leash: 34, loyal: 4, // how often it bites, how far round, how fast it flies, how far from her it goes, how long it fights on after her last arrow
  hop: 9, // what it circled has fallen: the next one within this
  bites: 9, // each bite is D's damage over this (12 at first: all her dragon did by itself was a fifteenth of her damage)
  mark: 0.12, // harder for each Wyrmmark on what it bites
  every: 3, // every third bite leaves one on the enemy it circles
  strafe: { len: 18, width: 4.6, speed: 38 }, // D: the line of fire
  great: { radius: 5, bite: 1.6, len: 38, width: 9, speed: 62, back: 15 }, // at its full size (Dragonsight): its reach, its bite, and Q's pass across the field, begun `back` metres behind her
  hunger: { max: 100, bite: 1.15, strafe: 2.4, answer: 1.6, boss: 3.6, most: 5 }, // what an enemy bitten, one passed over in fire, and one struck by an answer to her skills each feed it; a boss counts for more; `most` enemies count at once
};
const dist = (ax, az, bx, bz) => Math.sqrt((ax - bx) * (ax - bx) + (az - bz) * (az - bz));
const isBoss = (e) => !!(e.def && (e.def.boss || e.def.dummy)) || !!e.bars;

export const dragonMethods = {
  /** Her dragon (the hero whose turn it is, or `pid`'s), or null while it is only at her shoulder in a town. */
  dragonOf(pid = this.cur.pid) { return this.projectiles.find((q) => q.keep && !q.dead && q.sig === 'hound' && q.pid === pid) || null; },

  dragonCome(p) { return this.sigShot({ sig: 'hound', fx: 'dragon', keep: true, slot: 'b1', x: p.x, z: p.z, px: p.x, pz: p.z, targetId: null, home: true, life: 9, tick: DRAGON.tick, n: DRAGON.bites, radius: DRAGON.radius, dmg: 0, bites: 0 }); },

  /** Each step, for a Sharpshooter: her dragon is there, as strong as D is now. */
  dragonTick(p) {
    if (p.spec !== 'sharpshooter') return;
    const on = !p.dead && !(this.map && this.map.safe) && this.abilityUnlocked('b1') && this.kit && this.kit.b1 && this.kit.b1.sig === 'hound';
    if (!on) { const pr = this.dragonOf(); if (pr) pr.dead = true; return; }
    const pr = this.dragonOf() || this.dragonCome(p);
    const fx = this.wyrmFx ? this.wyrmFx(p) : {}, big = !!(p.form && p.form.id === 'sharpshooter');
    pr.life = 9;
    pr.big = big;
    pr.radius = (big ? DRAGON.great.radius : DRAGON.radius) + (fx.wide || 0);
    pr.dmg = this.abilityDamage('b1') * (1 + (fx.bite || 0)) * (big ? DRAGON.great.bite : 1);
  },

  /** What it does this step (signature.js stepSig hands it over). */
  dragonStep(pr, dt) {
    const own = this.heroByPid(pr.pid), p = own ? own.player : this.player;
    if (!own || !p || p.dead) { pr.dead = true; return; }
    if (pr.run) { this.dragonRun(pr, dt); return; }
    // an arrow is an order: whoever she struck last, for a while after it
    let t = null;
    if (this.time - (p.lastHitAt ?? -99) <= DRAGON.loyal) {
      t = p.lastHitId != null ? this.enemyById(p.lastHitId) : null;
      if (!t || t.dead || t.state === 'spawn') {
        let best = DRAGON.hop; t = null;
        for (const e of this.enemies) { if (e.dead || e.state === 'spawn' || e.ally) continue; const d = dist(e.x, e.z, pr.x, pr.z) - e.radius; if (d < best) { best = d; t = e; } }
        if (t) p.lastHitId = t.id;
      }
      if (t && dist(t.x, t.z, p.x, p.z) > DRAGON.leash) t = null;
    }
    pr.targetId = t ? t.id : null;
    const go = DRAGON.speed * (pr.big ? 2 : 1) * dt, tx = t ? t.x : p.x, tz = t ? t.z : p.z, d = dist(tx, tz, pr.x, pr.z);
    if (d > 60) { pr.x = pr.px = p.x; pr.z = pr.pz = p.z; } // (she was carried far off)
    else if (d <= go) { pr.x = tx; pr.z = tz; } else { pr.x += ((tx - pr.x) / d) * go; pr.z += ((tz - pr.z) / d) * go; }
    pr.home = !t && dist(p.x, p.z, pr.x, pr.z) < 0.6;
    if ((pr.tick -= dt) > 0) return;
    pr.tick = DRAGON.tick;
    if (!t || dist(t.x, t.z, pr.x, pr.z) > pr.radius + t.radius) return;
    let n = 0, fed = 0;
    for (const e of this.sigRingFoes(pr.x, pr.z, pr.radius)) {
      const m = e.wyrm && e.wyrm.pid === pr.pid && e.wyrm.t > this.time ? e.wyrm.n : 0;
      this.hitEnemy(e, (pr.dmg / DRAGON.bites) * (1 + DRAGON.mark * m), { source: pr.slot, sigPet: true });
      if (n++ < DRAGON.hunger.most) fed += isBoss(e) ? DRAGON.hunger.boss : 1;
    }
    if (!n) return;
    if (!t.dead && (pr.bites = (pr.bites || 0) + 1) % DRAGON.every === 0) this.addWyrmmark(t, 1);
    this.dragonFeed(p, fed * DRAGON.hunger.bite);
    this.emit('sig', { k: 'bite', slot: pr.slot, sig: 'hound', x: pr.x, z: pr.z, n, big: pr.big || undefined });
  },

  /** Sent down a line in fire, from (x, z) along `a`: everything within `width` is struck once, as it is passed. */
  dragonSend(slot, dmg, { x, z, a, len, width, speed, loud }) {
    const pr = this.dragonOf() || this.dragonCome(this.player);
    pr.run = { x, z, a, len, width, speed, d: 0, dmg, slot, hit: new Set(), n: 0 };
    pr.x = pr.px = x; pr.z = pr.pz = z; pr.home = false;
    this.emit('sig', { k: 'strafe', slot, sig: 'hound', x, z, dir: a, len, width, secs: len / speed, big: !!loud || undefined });
    return true;
  },
  dragonRun(pr, dt) {
    const R = pr.run, c = dCos(R.a), s = dSin(R.a), own = this.heroByPid(pr.pid), p = own.player;
    R.d = Math.min(R.len, R.d + R.speed * dt);
    pr.x = R.x + c * R.d; pr.z = R.z + s * R.d;
    let fed = 0;
    for (const e of this.enemies) {
      if (e.dead || e.state === 'spawn' || e.ally || R.hit.has(e.id)) continue;
      const ex = e.x - R.x, ez = e.z - R.z, along = ex * c + ez * s;
      if (along < -e.radius || along > R.d + e.radius || Math.abs(ez * c - ex * s) > R.width / 2 + e.radius) continue;
      R.hit.add(e.id);
      if (R.n++ < DRAGON.hunger.most * 2) fed += isBoss(e) ? DRAGON.hunger.boss : 1;
      this.hitEnemy(e, R.dmg, { source: R.slot });
      if (!e.dead) { this.addWyrmmark(e, 1); p.lastHitId = e.id; }
    }
    if (fed) this.dragonFeed(p, fed * DRAGON.hunger.strafe);
    if (R.d >= R.len) { pr.run = null; pr.tick = 0.2; }
  },

  /** Its Hunger. Full: R wakes it (world.js). None while it is full grown, nor while it rests after. */
  dragonFeed(p, n) {
    if (p.spec !== 'sharpshooter' || p.form || p.formRestT > 0 || p.dead || !(n > 0)) return;
    const was = p.hunger || 0;
    p.hunger = Math.min(DRAGON.hunger.max, was + n);
    if (was < DRAGON.hunger.max && p.hunger >= DRAGON.hunger.max) this.emit('hungerFull', { x: p.x, z: p.z });
  },
  /** R, with its Hunger full. */
  dragonWake(slot) {
    const p = this.player;
    if (slot !== 'r' || this.recasting || p.spec !== 'sharpshooter' || p.form || p.dead || !((p.hunger || 0) >= DRAGON.hunger.max) || !this.abilityUnlocked('r')) return false;
    p.castLock = 0.3;
    if (!this.enterForm('sharpshooter')) return false;
    p.hunger = 0;
    this.emit('cast', { slot, fx: 'transform', spec: 'sharpshooter', x: p.x, z: p.z, noMove: true });
    return true;
  },
};
