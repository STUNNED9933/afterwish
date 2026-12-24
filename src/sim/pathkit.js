// (2.42.0) What each path makes of its class's own skills. The R and S keys (slots x and c) were the same for all three subclasses of a
// class: a Berserker and a Bulwark tore the same ground, an Assassin and a Corsair picked the same pocket. Each path now does something with
// them that only it could, and that asks something of the player: where the line is drawn, what is stood on, what is behind the arrow.
//
//   Warrior   Earthsplitter   Berserker: the ground stays red, bleeds what stands on it, and quickens him while he does
//                             Bulwark: the ground is held: she and her friends on it take less, and each enemy thrown down is a Reckoning
//                             Samurai: each time the line passes through an enemy it opens a wound: carve back and forth
//             Flail Swing, on something too heavy to lift
//                             Berserker: swings himself round it instead, cutting, and comes out at its back
//                             Bulwark: locks shields with it: for a moment its blows are taken on the shield, and counted
//                             Samurai: draws past it: two wounds, and Iai Slash is ready
//   Archer    Tripline        Sharpshooter: what the rope trips carries a Wyrmmark
//                             Windrunner: pulled to her arrow she arrives with the wind: a gust round her, and Evasive Roll ready
//                             Grovekeeper: an arrow that sticks in the ground takes root: snapped, a Sylvan Spirit stands there
//             Bank Shot       Sharpshooter: from its first rebound on it always crits
//                             Windrunner: at each rebound the wind splits off an arrow of its own at the nearest enemy
//                             Grovekeeper: it rebounds off her Sylvan Spirits too, and each it touches looses a volley
//   Rogue     Pickpocket      Assassin keeps her Whirl; the Shadowdancer's step leaves a shadow (sim/shadowkit.js)
//                             Corsair: a blow stolen loads the dice: his next Q, W, E or R is a sure Jackpot
//             Shadow Swap     Assassin: what she trades places with is Exposed, and Shadowstrike is ready
//                             Corsair: he leaves a lit cask where he stood, with whatever he swapped there standing on it
//   Mage      the Fan         Pyromancer: it blows her fires on the ground forward, and each flares as it goes
//   (2.43.0)                  Frostbinder: she runs on her own rime, and what steps on it slips
//                             Ley Mage: from inside her Ley Circle it goes all the way round her
//             the Sigil       Pyromancer: every fire of hers inside the triangle goes up with it
//                             Frostbinder: its edges stand as walls of ice
//                             Ley Mage: closed round her Ley Circle it gives Resonance; with none drawn, it draws one
import { dHypot, dAtan2, dCos, dSin } from './dmath.js';

const dist = (ax, az, bx, bz) => dHypot(ax - bx, az - bz);
const segDist = (x, z, ax, az, bx, bz) => {
  const vx = bx - ax, vz = bz - az, L2 = vx * vx + vz * vz;
  const t = L2 > 1e-6 ? Math.max(0, Math.min(1, ((x - ax) * vx + (z - az) * vz) / L2)) : 0;
  return dHypot(x - (ax + vx * t), z - (az + vz * t));
};
const r1 = (v) => Math.round(v * 10) / 10;
const triHas = (x, z, [A, B, C]) => { const s = (P, Q) => (Q[0] - P[0]) * (z - P[1]) - (Q[1] - P[1]) * (x - P[0]), a = s(A, B), b = s(B, C), c = s(C, A); return (a >= 0 && b >= 0 && c >= 0) || (a <= 0 && b <= 0 && c <= 0); };

export const PATHN = {
  ground: 5, tick: 0.5, bleed: 0.12, quick: 0.25, dr: 0.25, wide: 1.8, still: 3, // seconds, the bleed's beat and share, attack speed, less taken
  round: 3, roundCut: 0.55, roundTime: 0.36, lock: 2.5, lockDr: 0.5, lockAt: 0.6, // Flail Swing on a giant
  gustR: 4, gust: 0.6, split: 0.35, splitR: 9, spiritVolley: 0.3, spiritR: 14, // the Archers
  expose: 4, fuse: 0.55, lit: 1.2, // the Rogues
  blow: 5, flare: 0.2, flareR: 2, rimeMs: 0.3, slip: 0.6, slipAgain: 3, ribbons: 10, kiln: 0.15, kilnMost: 6, reso: 2, circleR: 3.4, circleFor: 7, // the Mages
};

/** What the tooltip says, by subclass and slot. */
export const PATH = {
  berserker: {
    x: { name: 'Red Ground', text: 'The torn ground stays open for 5 seconds. Enemies on it bleed, and while you stand on it you attack 25% faster.' },
    c: { name: 'Round the Giant', text: 'On something too heavy to lift, you swing yourself: round it with three cuts, coming out at its back. Nothing touches you on the way.' },
  },
  bulwark: {
    x: { name: 'Held Ground', text: 'The torn ground is yours for 5 seconds: you and friends standing on it take 25% less damage. Every enemy it throws down is a stack of Reckoning, a boss two.' },
    c: { name: 'Lock Shields', text: 'On something too heavy to lift, you lock shields with it: for 2.5 seconds its blows do half, and each one is a stack of Reckoning.' },
  },
  samurai: {
    x: { name: 'Crossing Line', text: 'The line opens a wound each time it passes through an enemy, up to 3. Carve back and forth.' },
    c: { name: 'Drawn Past', text: 'On something too heavy to lift, you draw past it instead: two Open Wounds, and Iai Slash is ready.' },
  },
  sharpshooter: {
    x: { name: 'Marked Line', text: 'Every enemy the rope trips takes a Wyrmmark.' },
    c: { name: 'Called Angle', text: 'From its first rebound on, the arrow always crits.' },
  },
  windrunner: {
    x: { name: 'On the Wind', text: 'Pulled to your arrow, you arrive with a gust that strikes everything within 4 m, and Evasive Roll is ready.' },
    c: { name: 'Split Wind', text: 'At each rebound the wind splits off an arrow of its own at the nearest enemy within 9 m (35%).' },
  },
  grovekeeper: {
    x: { name: 'Taking Root', text: 'Snap the rope while the arrow is in the ground and a Sylvan Spirit grows where it stuck.' },
    c: { name: 'Through the Grove', text: 'It rebounds off your Sylvan Spirits too, and each one it touches looses three thorns at the nearest enemy.' },
  },
  pyromancer: {
    x: { name: 'Bellows', text: 'It blows your fires on the ground 5 m forward. Each flares as it goes, striking and burning what it passes.' },
    c: { name: 'Kiln', text: 'Every fire of yours inside the triangle goes up with it: 15% harder for each, up to six.' },
  },
  frostbinder: {
    x: { name: 'Black Ice', text: 'You run 30% faster on your own rime. An enemy that steps on it slips (a boss is only slowed).' },
    c: { name: 'Walled In', text: 'The edges stand as walls of ice while they last. Nothing smaller than a boss gets through them, either way.' },
  },
  leymage: {
    x: { name: 'Full Turn', text: 'Cast from inside your Ley Circle, it goes all the way round you and builds a Resonance.' },
    c: { name: 'Drawn Circle', text: 'Close it round the middle of your Ley Circle for 2 Resonance. With no circle standing, it draws one there for 7 seconds.' },
  },
  assassin: {
    c: { name: 'Left Open', text: 'Whatever you trade places with is Exposed for 4 seconds, and Shadowstrike is ready.' },
  },
  corsair: {
    x: { name: 'Stolen Luck', text: 'Steal a blow and the dice are loaded: your next Q, W, E or R is a sure Jackpot.' },
    c: { name: 'Parting Gift', text: 'You leave a lit powder cask where you stood, with whatever you swapped there standing on it.' },
  },
};

export const pathKitMethods = {
  /** This hero's path's word on the skill at `slot` (the class's own skill, not one a path replaced or another's borrowed), or null. */
  pathOf(slot) {
    const p = this.player, P = p && PATH[p.spec] && PATH[p.spec][slot], def = this.kit && this.kit[slot];
    return P && def && def.sig && ({ x: ['fissure', 'tripline', 'pick', 'fan'], c: ['flail', 'bank', 'swap', 'sigil'] }[slot] || []).includes(def.sig) ? P : null;
  },

  // ---- Warrior: Earthsplitter
  /** The fissure has erupted along `pts` (one point: round it), having struck `hit`. */
  pathErupt(F, pts, hit) {
    const p = this.player, spec = p.spec, pid = this.cur.pid;
    if (!this.pathOf('x')) return;
    if (spec === 'samurai') {
      if (F.after) return;
      for (const e of hit) {
        if (e.dead) continue;
        let n = 0, inside = false; // each pass of the line through it (standing still: one)
        if (pts.length > 1) for (const [x, z] of pts) { const on = dist(x, z, e.x, e.z) <= e.radius + 0.9; if (on && !inside) n++; inside = on; }
        this.openWounds(e, Math.max(1, Math.min(3, n)));
      }
      return;
    }
    if (spec === 'bulwark') { let n = 0; for (const e of hit) n += e.def.boss ? 2 : 1; if (n && !F.after) this.addReckoning(n); }
    if ((spec === 'berserker' || spec === 'bulwark') && !F.after) {
      const list = (this.pathGrounds || (this.pathGrounds = [])).filter((G) => G.pid !== pid || G.kind !== spec); // one each
      list.push({ pid, kind: spec, pts, r: pts.length > 1 ? PATHN.wide : PATHN.still, until: this.time + PATHN.ground, next: this.time + PATHN.tick, dmg: F.dmg, slot: F.slot });
      this.pathGrounds = list;
      this.emit('path', { k: 'ground', spec, x: pts[0][0], z: pts[0][1], pts, r: pts.length > 1 ? PATHN.wide : PATHN.still, secs: PATHN.ground });
    }
  },
  onGround(G, x, z, pad = 0) {
    if (G.pts.length < 2) return dist(x, z, G.pts[0][0], G.pts[0][1]) <= G.r + pad;
    for (let i = 1; i < G.pts.length; i++) if (segDist(x, z, G.pts[i - 1][0], G.pts[i - 1][1], G.pts[i][0], G.pts[i][1]) <= G.r + pad) return true;
    return false;
  },
  /** (each step of a hero's) their ground: it bleeds what is on it, and quickens a Berserker who stands on it. */
  pathGroundTick() {
    const p = this.player, pid = this.cur.pid;
    this.pathGrounds = this.pathGrounds.filter((G) => G.until > this.time);
    let on = false;
    for (const G of this.pathGrounds) {
      if (G.pid !== pid) continue;
      if (G.kind !== 'berserker') continue;
      if (!p.dead && this.onGround(G, p.x, p.z, p.radius)) on = true;
      if (this.time < G.next) continue;
      G.next += PATHN.tick;
      for (const e of this.enemies) if (!e.dead && e.state !== 'spawn' && this.onGround(G, e.x, e.z, e.radius)) this.hitEnemy(e, G.dmg * PATHN.bleed, { source: G.slot, dot: true, canCrit: false });
    }
    if (on !== !!p.redGround) { p.redGround = on || undefined; this.recalcStats(); }
  },
  /** (hitPlayer) What a Bulwark's ground, and shields locked, take off a blow. */
  pathGuard(src) {
    const p = this.player;
    let k = 1;
    if (this.pathGrounds && this.pathGrounds.length && this.pathGrounds.some((G) => { const h = G.kind === 'bulwark' && G.until > this.time && this.heroByPid(G.pid); return h && this.sameSide(h, this.cur) && this.onGround(G, p.x, p.z, p.radius); })) k *= 1 - PATHN.dr;
    if (p.shieldLockT > this.time && src && src.id === p.shieldLockId) { k *= 1 - PATHN.lockDr; this.addReckoning(1); this.emit('path', { k: 'held', spec: 'bulwark', x: p.x, z: p.z, id: src.id }); }
    return k;
  },

  // ---- Warrior: Flail Swing on something too heavy to lift
  /** True when the path has its own answer (the plain heave is not struck then). */
  pathHeave(slot, t, dmg) {
    const p = this.player, spec = p.spec;
    if (!this.pathOf(slot)) return false;
    const a = dAtan2(t.z - p.z, t.x - p.x), stand = t.radius + p.radius + 0.5;
    if (spec === 'bulwark') {
      this.hitEnemy(t, dmg * 1.4, { source: slot, heavy: true });
      p.shieldLockT = this.time + PATHN.lock; p.shieldLockId = t.id;
      this.emit('path', { k: 'lock', spec, x: p.x, z: p.z, tx: t.x, tz: t.z, id: t.id, secs: PATHN.lock });
      return true;
    }
    if (spec === 'berserker') {
      // round it: half a turn about its middle, a cut at each sixth of the way
      const side = (p.roundSide = -(p.roundSide || -1)), from = a + Math.PI;
      p.round = { slot, id: t.id, dmg, t: 0, n: 0, from, side, r: stand };
      p.hideT = Math.max(p.hideT || 0, PATHN.roundTime + 0.1);
      p.moveTarget = null; p.castLock = PATHN.roundTime;
      const pts = []; for (let i = 0; i <= 8; i++) { const b = from + side * Math.PI * (i / 8); pts.push([r1(t.x + dCos(b) * stand), r1(t.z + dSin(b) * stand)]); }
      this.emit('path', { k: 'round', spec, x: p.x, z: p.z, id: t.id, pts, secs: PATHN.roundTime });
      return true;
    }
    if (spec === 'samurai') {
      const fx = p.x, fz = p.z, end = this.clampToArena(t.x + dCos(a) * stand, t.z + dSin(a) * stand, p.radius);
      p.dash = { t: 0, dur: 0.14, sx: p.x, sz: p.z, ex: end.x, ez: end.z, hit: new Set(), dmg: 0, refunded: true, slot, frost: 0, deflect: false, width: 0, empower: null };
      p.moveTarget = null; p.facing = a;
      this.hitEnemy(t, dmg * 1.4, { source: slot, heavy: true });
      this.openWounds(t, 2);
      p.cd.q = 0;
      this.emit('path', { k: 'draw', spec, x: fx, z: fz, tx: end.x, tz: end.z, id: t.id });
      return true;
    }
    return false;
  },
  /** (each step) a Berserker on his way round. */
  pathRoundTick(dt) {
    const p = this.player, R = p.round, t = this.enemyById(R.id);
    if (!t || t.dead || p.dead) { p.round = undefined; p.castLock = 0; return; }
    R.t += dt;
    const k = Math.min(1, R.t / PATHN.roundTime), b = R.from + R.side * Math.PI * k, at = this.clampToArena(t.x + dCos(b) * R.r, t.z + dSin(b) * R.r, p.radius);
    p.x = at.x; p.z = at.z; p.facing = dAtan2(t.z - p.z, t.x - p.x);
    while (R.n < PATHN.round && k >= (R.n + 0.5) / PATHN.round) { R.n++; this.hitEnemy(t, R.dmg * PATHN.roundCut, { source: R.slot, heavy: R.n === PATHN.round }); }
    if (k >= 1) { p.round = undefined; p.castLock = 0; if (this.pushOut) this.pushOut(p, p.radius); }
  },
  /** (Samurai) n Open Wounds on it. */
  openWounds(e, n) {
    if (e.dead) return;
    const pid = this.cur.pid, had = e.woundT > 0 && e.woundPid === pid ? e.woundN || 0 : 0;
    e.woundN = Math.min(5, had + n); e.woundT = 8; e.woundPid = pid;
    this.emit('path', { k: 'wound', spec: 'samurai', x: e.x, z: e.z, id: e.id, n });
  },

  // ---- Archer
  /** Bank Shot has flown its path. */
  pathBank(slot, dmg, path) {
    const p = this.player, pid = this.cur.pid;
    if (!this.pathOf(slot)) return;
    if (p.spec === 'windrunner') {
      const shots = [];
      for (const g of path) {
        if (!g.wall || g.n >= 3) continue;
        const t = this.nearestTo(g.x1, g.z1, PATHN.splitR);
        if (!t) continue;
        shots.push([r1(g.x1), r1(g.z1), r1(t.x), r1(t.z)]);
        this.delayed.push({ t: 0.12 + g.n * 0.08, kind: 'pathShot', pid, id: t.id, slot, dmg: dmg * PATHN.split });
      }
      if (shots.length) this.emit('path', { k: 'split', spec: 'windrunner', x: p.x, z: p.z, shots });
    } else if (p.spec === 'grovekeeper') {
      const shots = [];
      for (const g of path) {
        const S = g.spirit != null && this.turrets.find((o) => o.id === g.spirit);
        if (!S) continue;
        const t = this.nearestTo(S.x, S.z, PATHN.spiritR, true);
        if (!t) continue;
        S.facing = dAtan2(t.z - S.z, t.x - S.x); S.shotT = 0.2;
        for (let i = 0; i < 3; i++) this.delayed.push({ t: 0.1 + i * 0.09 + g.n * 0.08, kind: 'pathShot', pid, id: t.id, slot, dmg: dmg * PATHN.spiritVolley });
        shots.push([r1(S.x), r1(S.z), r1(t.x), r1(t.z)]);
      }
      if (shots.length) this.emit('path', { k: 'volley', spec: 'grovekeeper', x: p.x, z: p.z, shots });
    }
  },
  pathShot(d) { const e = this.enemyById(d.id); if (e && !e.dead) this.hitEnemy(e, d.dmg, { source: d.slot }); },
  nearestTo(x, z, reach, bossFirst = false) {
    let t = null, best = 1e9;
    for (const e of this.enemies) {
      if (e.dead || e.state === 'spawn' || e.ally) continue;
      const d = dist(e.x, e.z, x, z) - e.radius;
      if (d > reach) continue;
      const k = d - (bossFirst && e.def.boss ? 1000 : 0);
      if (k < best) { best = k; t = e; }
    }
    return t;
  },
  /** Tripline snapped back. `ground`: the arrow was in the ground, wood or stone; the hero is being pulled to (x, z). */
  pathSnap(slot, dmg, x, z, ground) {
    const p = this.player, pid = this.cur.pid;
    if (!this.pathOf(slot)) return;
    if (p.spec === 'windrunner') this.delayed.push({ t: (p.dash && p.dash.dur) || 0.1, kind: 'pathGust', pid, slot, dmg });
    else if (p.spec === 'grovekeeper' && ground && !p.form) { this.placeTurret(x, z); this.emit('cast', { slot, fx: 'turret', x, z, noMove: true }); }
  },
  pathGust(d) {
    const p = this.player;
    if (p.dead) return;
    for (const e of this.sigRingFoes(p.x, p.z, PATHN.gustR)) this.hitEnemy(e, d.dmg * PATHN.gust, { source: d.slot });
    p.cd.e = 0;
    this.emit('path', { k: 'gust', spec: 'windrunner', x: p.x, z: p.z, r: PATHN.gustR });
  },

  // ---- Mage (2.43.0)
  /** The Fan, about to sweep toward `a`: { n, arc } of it, once the path has had its say. */
  pathFan(slot, dmg, a, range, n, arc) {
    const p = this.player, pid = this.cur.pid;
    if (!this.pathOf(slot)) return { n, arc };
    if (p.spec === 'leymage' && p.inLey) {
      p.reso = Math.min(this.mods.leyMax || 5, (p.reso || 0) + 1);
      this.emit('path', { k: 'turn', spec: 'leymage', x: p.x, z: p.z, r: range });
      return { n: PATHN.ribbons, arc: (Math.PI * 2 * (PATHN.ribbons - 1)) / PATHN.ribbons };
    }
    if (p.spec === 'pyromancer') {
      const cos = dCos(a), sin = dSin(a), pts = [], half = arc / 2 + 0.35;
      const ahead = (o) => { const dx = o.x - p.x, dz = o.z - p.z, d = dHypot(dx, dz); if (!(d <= range + 2)) return false; const t = dAtan2(dz, dx) - a; return d < 1.5 || Math.abs(dAtan2(dSin(t), dCos(t))) <= half; };
      const blow = (o) => {
        const x = o.x, z = o.z, at = this.clampToArena(x + cos * PATHN.blow, z + sin * PATHN.blow, 0.5);
        o.x = at.x; o.z = at.z; if (o.px != null) { o.px = at.x; o.pz = at.z; } if (o.tele) { o.tele.x = at.x; o.tele.z = at.z; }
        for (const e of this.enemies) if (!e.dead && e.state !== 'spawn' && segDist(e.x, e.z, x, z, at.x, at.z) <= PATHN.flareR + e.radius) { this.hitEnemy(e, dmg * PATHN.flare, { source: slot }); if (!e.dead) this.addBurn(e, 1); }
        pts.push([r1(x), r1(z), r1(at.x), r1(at.z)]);
      };
      for (const zn of this.zones) if (zn.pid === pid && (zn.fire || zn.burn) && zn.left > 0.2 && Number.isFinite(zn.x) && !zn.segs && pts.length < 10 && ahead(zn)) blow(zn);
      for (const pr of this.projectiles) if (!pr.dead && pr.kind === 'sig' && pr.pid === pid && (pr.sig === 'mine' || (pr.sig === 'fan' && pr.el === 'fire')) && pts.length < 10 && ahead(pr)) blow(pr);
      if (pts.length) this.emit('path', { k: 'bellows', spec: 'pyromancer', x: p.x, z: p.z, pts });
    }
    return { n, arc };
  },
  /** (each step, a Frostbinder's) her rime under her feet, and under theirs. */
  pathRimeTick() {
    const p = this.player, pid = this.cur.pid;
    let on = false;
    if (this.pathOf('x')) for (const pr of this.projectiles) {
      if (pr.dead || pr.kind !== 'sig' || pr.sig !== 'fan' || pr.el !== 'ice' || pr.pid !== pid) continue;
      if (!on && !p.dead && dist(pr.x, pr.z, p.x, p.z) <= pr.radius + p.radius) on = true;
      for (const e of this.enemies) {
        if (e.dead || e.state === 'spawn' || e.slipAt > this.time || dist(e.x, e.z, pr.x, pr.z) > pr.radius) continue;
        e.slipAt = this.time + PATHN.slipAgain;
        if (e.def.boss || e.def.dummy) { e.slowT = Math.max(e.slowT || 0, 1); e.slow = Math.max(e.slow || 0, 0.4); } else this.stun(e, PATHN.slip);
        this.emit('path', { k: 'slip', spec: 'frostbinder', x: e.x, z: e.z, id: e.id });
      }
    }
    if (on !== !!p.onRime) { p.onRime = on || undefined; this.recalcStats(); }
  },
  /** The third sigil is set (pts: the triangle; mid: its middle; small: all on one spot). Returns how much harder it erupts. */
  pathClose(slot, pts, x, z, small) {
    const p = this.player, pid = this.cur.pid;
    if (!this.pathOf(slot)) return 1;
    const inside = (o) => (small ? dist(o.x, o.z, x, z) <= 3 : triHas(o.x, o.z, pts));
    if (p.spec === 'pyromancer') {
      const used = [];
      for (const zn of this.zones) if (used.length < PATHN.kilnMost && zn.pid === pid && (zn.fire || zn.burn) && zn.left > 0.05 && Number.isFinite(zn.x) && !zn.segs && inside(zn)) { used.push([r1(zn.x), r1(zn.z)]); zn.left = 0.02; }
      for (const pr of this.projectiles) if (used.length < PATHN.kilnMost && !pr.dead && pr.kind === 'sig' && pr.pid === pid && (pr.sig === 'mine' || (pr.sig === 'fan' && pr.el === 'fire')) && inside(pr)) { used.push([r1(pr.x), r1(pr.z)]); pr.dead = true; }
      if (used.length) this.emit('path', { k: 'kiln', spec: 'pyromancer', x: r1(x), z: r1(z), pts: used });
      return 1 + PATHN.kiln * used.length;
    }
    if (p.spec === 'leymage') {
      const L = p.ley && p.ley.t > 0 ? p.ley : null;
      if (L && inside(L)) { p.reso = Math.min(this.mods.leyMax || 5, (p.reso || 0) + PATHN.reso); this.emit('path', { k: 'ring', spec: 'leymage', x: L.x, z: L.z, r: L.r }); }
      else if (!L) { p.ley = { x: r1(x), z: r1(z), r: PATHN.circleR, t: PATHN.circleFor }; this.emit('path', { k: 'ring', spec: 'leymage', x: r1(x), z: r1(z), r: PATHN.circleR }); }
    }
    return 1;
  },
  /** (each step while they stand) A Frostbinder's edges: whoever is on one side of a wall stays there. */
  pathWalls(W) {
    if (this.player.spec !== 'frostbinder') return;
    const side = W.side || (W.side = {}), [A, B, C] = W.pts;
    for (const e of this.enemies) {
      if (e.dead || e.state === 'spawn' || e.def.boss || e.def.dummy) continue;
      [[A, B], [B, C], [C, A]].forEach(([u, v], i) => {
        const dx = v[0] - u[0], dz = v[1] - u[1], L = dHypot(dx, dz) || 1, nx = -dz / L, nz = dx / L;
        const off = (e.x - u[0]) * nx + (e.z - u[1]) * nz, along = ((e.x - u[0]) * dx + (e.z - u[1]) * dz) / L, key = e.id + ':' + i;
        if (along < -0.2 || along > L + 0.2) { side[key] = 0; return; }
        const s = side[key] || (side[key] = off >= 0 ? 1 : -1), keep = 0.35 + e.radius;
        if (off * s < keep) { const at = this.clampToArena(e.x + nx * s * (keep - off * s), e.z + nz * s * (keep - off * s), e.radius); e.x = at.x; e.z = at.z; }
      });
    }
  },

  // ---- Rogue
  /** Shadow Swap, traded: from (fx, fz); `e` the enemy traded with, or null. */
  pathSwap(slot, dmg, fx, fz, e) {
    const p = this.player;
    if (!this.pathOf(slot)) return;
    if (p.spec === 'assassin') {
      if (!e || e.dead) return;
      e.exposedT = Math.max(e.exposedT || 0, PATHN.expose); e.exposedPid = this.cur.pid;
      p.cd.q = 0;
      this.emit('path', { k: 'open', spec: 'assassin', x: e.x, z: e.z, id: e.id });
    } else if (p.spec === 'corsair') {
      const c = { id: this.nextId++, x: fx, z: fz, dmg: dmg * PATHN.lit, until: this.time + 3, pid: this.cur.pid, fuseAt: this.time + PATHN.fuse };
      (this.casks || (this.casks = [])).push(c);
      this.emit('cask', { k: 'plant', id: c.id, x: fx, z: fz, secs: 3, lit: true });
    }
  },
};
