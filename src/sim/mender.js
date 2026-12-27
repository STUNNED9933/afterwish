// The Mender: a fifth class (docs/design/mender.md). Ko Ko, 26 December 2026: "please add the heal class with their 3 sub classes. they should be unique and fun to play, even solo."
//
// Not in the game yet: nothing here is reached until `openMender()` (sim/menderopen.js) puts the class in the tables, which the game does only when CONFIG.MENDER is on, and the tests by hand.
//
// What makes one fun alone is one rule: a mend is never wasted. Whatever goes past full health is kept as Grace, and the next Peal's last ring spends it as damage. And no skill
// is aimed at a health bar: every mend comes of striking or crossing something, and goes to whoever near is hurt most, the Mender among them.
//
//   Q Peal         three swings of the bell: two waves of sound before her, then a great ring round whom she strikes, that spends Grace
//   W Lantern      a light set down: it strikes what comes near once a second, and mends one who stands in it
//   E Lift         a gliding step: what it crosses is struck, and each enemy or friend crossed is a mend
//   R Farbell      the bell is thrown and rings where it lands; press again and you are where it is, and it rings again
//   A Kindly Light a beam out through everything in a line, and back again a moment later, mending for what it struck
//   S Second Wind  a burst round you: enemies thrown back, and a halo (a small shield) for everyone near, larger for each one struck
//   T Evensong     the bell hung in the air, tolling: it strikes, slows and mends
import { dAtan2, dCos, dSin, dHypot } from './dmath.js';

const dist = (ax, az, bx, bz) => dHypot(ax - bx, az - bz), r2 = (v) => Math.round(v * 100) / 100;

/** Every mend is a share of the mended hero's most health. */
export const MENDER = {
  grace: { max: 0.3, keep: 10, fade: 0.05, power: 5 }, // kept up to 30% of her health, whole for `keep` seconds, then fading by `fade` a second; each share of it spent adds `power` times itself to the ring (all of it: 2.5 times)
  cap: 0.08, // what one Mender can mend in one hero, a second (the rest is Grace)
  reach: 14, // how far a mend finds a friend
  peal: { mend: 0.012, first: { r: 6.5, arc: 1.7 }, last: { r: 6.4 }, shove: 0.8, lift: 0.45 },
  lantern: { secs: 6, r: 3.4, every: 1, share: 0.42, mend: 0.012, most: 2 },
  lift: { mend: 0.02, most: 3 },
  farbell: { speed: 26, hang: 3, r: 3.2, land: 0.55, again: 1, mend: 0.03, stun: 0.5 },
  light: { width: 1.7, back: 0.5, out: 0.6, home: 0.5, mend: 0.01, most: 4 },
  wind: { r: 5, knock: 15, halo: 0.05, each: 0.01, most: 0.12, secs: 6 },
  song: { secs: 6, r: 7, every: 1, share: 0.2, slow: 0.35, mend: 0.025 },
};

const pct = (v) => `${Math.round(v * 1000) / 10}%`;
const M = MENDER;
/** The class, as sim/classes.js has the others. */
export const MENDER_CLASS = {
  id: 'mender',
  name: 'Mender',
  role: 'Mid range · mends as it fights',
  blurb: 'A bell-staff, and light that strikes one way and mends the other. No mend is wasted: at full health it becomes Grace, and Grace goes into the next blow.',
  stats: { hp: 0.95, ad: 1.24, as: 0.9, armor: 0.8, ms: 1.06, crit: 0, haste: 15 },
  basic: { range: 7, mult: 0.7, shot: 'spark', speed: 40 },
  passive: { name: 'Grace', desc: `Your mends go to whoever near you is hurt most. What goes past full health is kept as Grace, up to ${pct(M.grace.max)} of your health, for ${M.grace.keep} seconds: the last ring of your next Peal spends it all, up to ${1 + M.grace.max * M.grace.power} times as hard.` },
  abilities: {
    q: {
      key: 'Q', name: 'Peal', type: 'peal', icon: 'md_peal', unlock: 1, cd: 3, range: M.peal.first.r, radius: M.peal.first.r,
      dmg: (s, lvl) => 1.8 * s.ad + 22 + 6 * lvl,
      desc: `Swing the bell: a wave of sound strikes everything before you, up to ${M.peal.first.r} m. The third is a great ring round the enemy you strike (or where you aim, up to 7.5 m away), ${M.peal.last.r} m wide each way, that lifts them off their feet and spends your Grace. Each ring that strikes something mends ${pct(M.peal.mend)}.`,
    },
    z: {
      name: 'Lantern Seed', type: 'sig', sig: 'lantern', icon: 'md_lantern_seed', unlock: 2, cd: 7, range: 12, radius: M.lantern.r, rankOf: 'q',
      dmg: (s, lvl) => 1.5 * s.ad + 14 + 5 * lvl,
      desc: `Set a light down where you aim (up to 12 m) for ${M.lantern.secs} seconds. Once a second it strikes everything within ${M.lantern.r} m of it and mends whoever stands in it ${pct(M.lantern.mend)}. You can keep ${M.lantern.most}.`,
    },
    e: {
      key: 'E', name: 'Lift', type: 'dash', icon: 'md_lift', unlock: 3, cd: 6, range: 7.5, minRange: 3, duration: 0.2, width: 2.4,
      dmg: (s, lvl) => 0.7 * s.ad + 9 + 3.5 * lvl,
      desc: `Glide 7.5 m toward your cursor, striking what you pass. Everyone you pass, enemy or friend, is a mend of ${pct(M.lift.mend)} (up to ${M.lift.most}).`,
    },
    x: {
      name: 'Farbell', type: 'sig', sig: 'farbell', icon: 'md_farbell', unlock: 10, cd: 8, range: 11, radius: M.farbell.r, rankOf: 'e',
      dmg: (s, lvl) => 1.5 * s.ad + 16 + 5.5 * lvl,
      desc: `Throw your bell to where you aim (up to 11 m): it rings as it lands, striking everything within ${M.farbell.r} m, and hangs there for ${M.farbell.hang} seconds. Press again and you are where it is: it rings again, harder, stuns, and mends ${pct(M.farbell.mend)}.`,
    },
    w: {
      key: 'W', name: 'Kindly Light', type: 'sig', sig: 'kindly', icon: 'md_kindly_light', unlock: 10, cd: 6, range: 14, width: M.light.width * 2,
      dmg: (s, lvl) => 1.9 * s.ad + 20 + 6.5 * lvl,
      desc: `A beam through everything in a 14 m line. Half a second later it comes home along the same line, striking again, and mends ${pct(M.light.mend)} for each enemy it struck on the way out (up to ${M.light.most}).`,
    },
    c: {
      name: 'Second Wind', type: 'sig', sig: 'secondwind', icon: 'md_second_wind', unlock: 18, cd: 13, range: 0, radius: M.wind.r, rankOf: 'w',
      dmg: (s, lvl) => 1.3 * s.ad + 20 + 6 * lvl,
      desc: `A burst of air, ${M.wind.r} m round you: enemies are struck and thrown back, and you and every friend near get a halo for ${M.wind.secs} seconds that takes the next ${pct(M.wind.halo)} of their health in blows, and ${pct(M.wind.each)} more for each enemy struck (up to ${pct(M.wind.most)}).`,
    },
    r: {
      key: 'R', name: 'Evensong', type: 'sig', sig: 'evensong', icon: 'md_evensong', unlock: 6, cd: 40, range: 10, radius: M.song.r,
      dmg: (s, lvl) => 4.2 * s.ad + 80 + 19 * lvl,
      desc: `Hang your bell in the air where you aim (up to 10 m). For ${M.song.secs} seconds it tolls once a second: everything within ${M.song.r} m is struck and slowed by ${pct(M.song.slow)}, and everyone hurt within reach of it is mended ${pct(M.song.mend)}.`,
    },
  },
};

export const menderMethods = {
  // ---------------------------------------------------------------- mending
  /** The heroes of this one's own side who stand within r of (x, z), this one first. */
  menderNear(x, z, r) {
    const me = this.cur;
    return this.mates(me).filter((h) => !h.player.dead && dist(h.player.x, h.player.z, x, z) <= r).sort((a, b) => (b === me) - (a === me) || a.pid - b.pid);
  },
  /** Mend hero h by `share` of their most health. What does not fit (they are full, or past the cap a second) is Grace for the one who mends. Returns what was mended, a share. */
  mendHero(h, share) {
    const me = this.cur, hp = h.player, t = this.time, book = hp.mendedBy || (hp.mendedBy = {}), b = book[me.pid] || (book[me.pid] = { n: 0, at: t });
    b.n = Math.max(0, b.n - (t - b.at) * M.cap); b.at = t;
    const top = hp.stats.maxHp, want = Math.min(share, Math.max(0, M.cap - b.n), Math.max(0, 1 - hp.hp / top));
    if (want > 0.0005) {
      b.n += want;
      const before = hp.hp;
      this.as(h, () => this.healPlayer(top * want, false));
      if (hp.hp > before) this.emit('mender', { k: 'mend', x: hp.x, z: hp.z, fx: me.player.x, fz: me.player.z, pid: h.pid, amount: Math.round(hp.hp - before), self: h === me || undefined });
    }
    if (share - want > 0.0005) this.graceAdd(share - want);
    return want;
  },
  /** A mend for whoever is hurt most within reach of (x, z): the Mender when nobody is. */
  mendWorst(share, x = this.player.x, z = this.player.z, r = M.reach) {
    if (this.player.dead || !(share > 0)) return 0;
    let to = this.cur, low = this.player.hp / this.player.stats.maxHp;
    for (const h of this.menderNear(x, z, r)) { const f = h.player.hp / h.player.stats.maxHp; if (f < low - 1e-9) { low = f; to = h; } }
    return this.mendHero(to, share);
  },
  graceAdd(share) {
    const p = this.player, was = p.grace || 0;
    if (this.cls !== 'mender' || p.dead) return;
    p.grace = Math.min(M.grace.max, was + share); p.graceAt = this.time;
    if (was < M.grace.max && p.grace >= M.grace.max) this.emit('mender', { k: 'full', x: p.x, z: p.z, pid: this.cur.pid });
  },
  /** The Grace there is, spent: what it multiplies a blow by. */
  graceSpend() {
    const p = this.player, g = p.grace || 0;
    if (!(g > 0)) return 1;
    p.grace = 0;
    this.emit('mender', { k: 'spend', x: p.x, z: p.z, share: r2(g / M.grace.max), pid: this.cur.pid });
    return 1 + g * M.grace.power;
  },
  /** A halo takes blows before health does (world.js hurtPlayer). Returns what is left of the blow. */
  haloSoak(dmg) {
    const p = this.player;
    if (!(p.halo > 0) || !(dmg > 0)) return dmg;
    const took = Math.min(p.halo, dmg);
    p.halo -= took;
    if (p.halo <= 0.5) { p.halo = 0; this.emit('mender', { k: 'haloOff', x: p.x, z: p.z, pid: this.cur.pid }); }
    return dmg - took;
  },
  /** (stepSigHero) every hero, every step: a halo runs out, Grace fades. */
  menderTick(dt) {
    const p = this.player;
    if (p.halo > 0 && (p.dead || this.time > p.haloUntil)) p.halo = 0;
    if (p.grace > 0 && (p.dead || this.time - (p.graceAt || 0) > M.grace.keep)) p.grace = p.dead ? 0 : Math.max(0, p.grace - M.grace.fade * dt);
  },

  // ---------------------------------------------------------------- the skills
  /** Q, the step of its string it stands on (sim/qstring.js): a wave before her, and the third a ring all round her. */
  castPeal(slot, def, a, dmg, x, z) {
    const p = this.player, last = def.qStep === 3, S = last ? M.peal.last : M.peal.first;
    if (def.peal) { // a path's own shape of it (sim/menderkit.js), with the same three beats and the same Grace
      p.facing = a; p.castLock = def.lock ?? 0.1;
      const P = this.pealPath(slot, def, x, z, a, dmg), grace = last && P.foes.length ? this.graceSpend() : 1;
      for (const e of P.foes) { this.hitEnemy(e, dmg * grace, { source: slot, heavy: last || undefined }); if (last && def.peal === 'whale') this.menderShove(e, P.at[0], P.at[1], M.peal.shove * 9); }
      if (P.foes.length || P.run) this.mendWorst(M.peal.mend);
      this.emit('sig', { slot, ...P.o, n: P.run || P.foes.length, grace: r2(grace), ...(def.peal === 'whale' ? { pts: this.menderPts(P.foes) } : {}) });
      return;
    }
    p.facing = a; p.castLock = def.lock ?? 0.1;
    // (2.77.3) Ko Ko, 28 December 2026: "the 3rd q should deal dmg from the locked on target, not from the player as the indicator locks onto the enemy (allowing players to reach enemies beyond the q range)"
    const T = last ? this.enemyNear(x, z, 2.5, def.range) : null, k0 = Math.min(1, def.range / Math.max(0.01, dist(x, z, p.x, p.z))), cx = T ? T.x : last ? p.x + (x - p.x) * k0 : p.x, cz = T ? T.z : last ? p.z + (z - p.z) * k0 : p.z;
    const foes = last ? this.sigRingFoes(cx, cz, S.r) : this.sigRingFoes(p.x, p.z, S.r).filter((e) => { const d = dist(e.x, e.z, p.x, p.z); if (d <= e.radius + p.radius + 0.4) return true; const b = dAtan2(e.z - p.z, e.x - p.x) - a; return Math.abs(dAtan2(dSin(b), dCos(b))) <= S.arc / 2; });
    const grace = last && foes.length ? this.graceSpend() : 1;
    for (const e of foes) {
      this.hitEnemy(e, dmg * grace, { source: slot, heavy: last || undefined });
      if (last) { this.menderShove(e, p.x, p.z, M.peal.shove * 5); if (!e.dead && !e.def.boss && !e.def.dummy) this.launch(e, M.peal.lift); }
    }
    if (foes.length) this.mendWorst(M.peal.mend);
    this.emit('sig', { k: last ? 'great' : 'ring', slot, sig: 'peal', x: r2(cx), z: r2(cz), dir: a, r: S.r, arc: last ? undefined : S.arc, n: foes.length, grace: r2(grace), pts: this.menderPts(foes), ...(last ? { fx: r2(p.x), fz: r2(p.z) } : {}) });
  },
  /** Where those struck stood, for the picture (a crowd's first ten). */
  menderPts(foes) { return foes.slice(0, 10).map((e) => [r2(e.x), r2(e.z)]); },
  menderShove(e, x, z, v) {
    if (e.dead || e.def.boss || e.def.heavy || e.def.dummy) return;
    const d = dist(e.x, e.z, x, z) || 1;
    e.kx = ((e.x - x) / d) * v; e.kz = ((e.z - z) / d) * v;
  },
  /** (castAbility, once E went off) who she glides past: each a mend. */
  liftPast(x0, z0) {
    const D = this.player.dash;
    if (this.cls !== 'mender' || !D || D.slot !== 'e') return;
    const L = dist(D.ex, D.ez, x0, z0), a = dAtan2(D.ez - z0, D.ex - x0), c = dCos(a), s = dSin(a), w = (this.kit.e.width || 2.4) / 2 + 0.6;
    let n = this.sigLaneFoes(x0, z0, a, L, w * 2).length;
    for (const h of this.mates()) { if (h === this.cur || h.player.dead) continue; const dx = h.player.x - x0, dz = h.player.z - z0, t = dx * c + dz * s; if (t > -1 && t < L + 1 && Math.abs(dz * c - dx * s) <= w + 1) n++; }
    n = Math.min(M.lift.most, n);
    if (n) { this.mendWorst(M.lift.mend * n); this.emit('mender', { k: 'lift', x: x0, z: z0, tx: D.ex, tz: D.ez, n, pid: this.cur.pid }); }
  },
  /** (castSig1) W, R, A, S and T. */
  castMender(slot, def, x, z, a, dmg, range, ax, az, say) {
    const p = this.player, pid = this.cur.pid, c = dCos(a), s = dSin(a);
    p.castLock = def.lock ?? 0.14;
    if (def.sig === 'lantern') {
      const mine = this.projectiles.filter((o) => o.sig === 'lantern' && !o.dead && o.pid === pid);
      while (mine.length >= M.lantern.most) mine.shift().dead = true;
      this.sigShot({ sig: 'lantern', fx: 'lantern', slot, dmg, x: ax, z: az, px: ax, pz: az, life: M.lantern.secs + 0.1, next: 0.15, radius: M.lantern.r });
      say('cast', { tx: ax, tz: az, r: M.lantern.r, secs: M.lantern.secs });
    } else if (def.sig === 'farbell') {
      const to = this.clampToArena(ax, az, p.radius), fly = Math.max(0.12, dist(to.x, to.z, p.x, p.z) / M.farbell.speed);
      this.delayed.push({ t: fly, kind: 'mender', k: 'land', pid, slot, dmg, x: to.x, z: to.z });
      p.farbell = { x: r2(to.x), z: r2(to.z), at: this.time + fly };
      p.sigRe = { slot, until: this.time + fly + M.farbell.hang, farbell: true, dmg };
      say('cast', { tx: to.x, tz: to.z, secs: fly, hang: M.farbell.hang, r: M.farbell.r });
    } else if (def.sig === 'kindly') {
      const foes = this.sigLaneFoes(p.x, p.z, a, range, M.light.width);
      for (const e of foes) this.hitEnemy(e, dmg * M.light.out, { source: slot });
      this.delayed.push({ t: M.light.back, kind: 'mender', k: 'home', pid, slot, dmg, x: p.x + c * range, z: p.z + s * range, n: foes.length, a, len: range });
      say('cast', { len: range, width: M.light.width, n: foes.length, secs: M.light.back });
    } else if (def.sig === 'secondwind') {
      const foes = this.menderWindFoes(); // (round her, and on a path wherever her whale or her thread is: sim/menderkit.js)
      for (const e of foes) { this.hitEnemy(e, dmg, { source: slot }); if (dist(e.x, e.z, p.x, p.z) <= M.wind.r + e.radius) this.menderShove(e, p.x, p.z, M.wind.knock); }
      const share = Math.min(M.wind.most, M.wind.halo + M.wind.each * foes.length), to = this.menderNear(p.x, p.z, M.wind.r + 3);
      for (const h of to) { const q = h.player; q.halo = Math.max(q.halo || 0, q.stats.maxHp * share); q.haloMax = q.halo; q.haloUntil = this.time + M.wind.secs; }
      say('cast', { r: M.wind.r, n: foes.length, to: to.map((h) => h.pid) }); this.menderWindEnd(slot, foes, dmg); // sim/menderkit.js
    } else if (def.sig === 'evensong') {
      const S = M.song;
      this.sigShot({ sig: 'evensong', fx: 'evensong', slot, dmg, x: ax, z: az, px: ax, pz: az, life: S.secs + 0.1, next: 0.35, radius: S.r });
      say('cast', { tx: ax, tz: az, r: S.r, secs: S.secs });
    }
  },
  /** (sigRecast) Farbell, again: she is where it is. */
  farbellGo(slot) {
    const p = this.player, F = p.farbell, re = p.sigRe;
    if (!F) return false;
    if (this.time < F.at) return true; // still in the air: the press waits for nothing
    p.sigRe = null; p.farbell = null;
    const ox = p.x, oz = p.z;
    p.x = p.px = F.x; p.z = p.pz = F.z; p.moveTarget = null; p.dash = null; p.castLock = 0.08;
    const foes = this.sigRingFoes(p.x, p.z, M.farbell.r);
    for (const e of foes) { this.hitEnemy(e, re.dmg * M.farbell.again, { source: slot, heavy: true }); if (!e.dead && !e.def.boss && !e.def.heavy && !e.def.dummy) this.stun(e, M.farbell.stun); }
    this.mendWorst(M.farbell.mend);
    this.emit('sig', { k: 'go', slot, sig: 'farbell', x: p.x, z: p.z, fx: ox, fz: oz, r: M.farbell.r, n: foes.length }); this.menderXEnd(slot, p.x, p.z, re.dmg);
    return true;
  },
  /** (delayed) the bell lands; the light comes home. */
  menderDelayed(d) {
    const p = this.player;
    if (d.k !== 'land' && d.k !== 'home') return this.menderPathDelayed(d); // sim/menderkit.js
    if (d.k === 'land') {
      const foes = this.sigRingFoes(d.x, d.z, M.farbell.r);
      for (const e of foes) this.hitEnemy(e, d.dmg * M.farbell.land, { source: d.slot });
      this.emit('sig', { k: 'land', slot: d.slot, sig: 'farbell', x: d.x, z: d.z, r: M.farbell.r, n: foes.length });
    } else if (d.k === 'home') {
      if (p.dead) return;
      const a = dAtan2(p.z - d.z, p.x - d.x), len = dist(p.x, p.z, d.x, d.z), foes = this.sigLaneFoes(d.x, d.z, a, len, M.light.width); // (home is wherever she is by now)
      for (const e of foes) this.hitEnemy(e, d.dmg * M.light.home, { source: d.slot });
      if (d.n) this.mendWorst(M.light.mend * Math.min(M.light.most, d.n));
      this.emit('sig', { k: 'home', slot: d.slot, sig: 'kindly', x: d.x, z: d.z, tx: p.x, tz: p.z, width: M.light.width, n: d.n });
    }
  },
  /** (stepSig) a lantern on the ground, the bell in the air: a beat a second. */
  stepMenderShot(pr, dt) {
    pr.px = pr.x; pr.pz = pr.z; pr.t += dt;
    if ((pr.next -= dt) > 0) return;
    const song = pr.sig === 'evensong', S = song ? M.song : M.lantern;
    if (pr.t >= S.secs) return; // (its last beat is behind it)
    pr.next += S.every;
    const foes = this.sigRingFoes(pr.x, pr.z, S.r);
    for (const e of foes) {
      this.hitEnemy(e, pr.dmg * S.share, { source: pr.slot });
      if (song && !e.dead) { e.slowT = Math.max(e.slowT || 0, 1.2); e.slow = Math.max(e.slow || 0, S.slow); }
    }
    let n = 0;
    for (const h of this.menderNear(pr.x, pr.z, S.r)) if (this.mendHero(h, S.mend) > 0) n++;
    this.emit('sig', { k: 'toll', slot: pr.slot, sig: pr.sig, x: pr.x, z: pr.z, r: S.r, n: foes.length, mended: n });
  },
};
