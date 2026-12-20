// (1.43) Twelve more signature skills: one for each subclass, in place of the last book skills that were only shapes
// (three cuts in a turn, five arrows in a fan, eight knives to the compass). Each is built on its kit's own rule
// (docs/design/skills-4-league-study.md, section 5), and each has two halves: something to set up and a moment to
// cash it in. Ko Ko, 9 December 2026: "Every skill still needs to be better. More creative."
//
// They run on signature.js's rails: `castSig` falls through to `castSig2`; what flies is a projectile of kind 'sig'
// (`stepSig2`); what lands later is a delayed job (`sigDelayed2`); a second press while `player.sigRe.two` stands is
// `sigRecast2`; what a hero holds open (a trance, a brace, a drawn bow) is stepped by `stepSigHero2`.
import { dAtan2, dCos, dSin, dHypot } from './dmath.js';
import { MAGE_UP } from './magekit.js'; // (2.13.3) Flame Fan's job upgrades

const dist = (ax, az, bx, bz) => dHypot(ax - bx, az - bz);
const TAU = Math.PI * 2;
const angGap = (a, b) => { let d = Math.abs(a - b) % TAU; if (d > Math.PI) d = TAU - d; return d; };
const r2 = (x) => Math.round(x * 100) / 100;

export const SIG2 = {
  // Berserker, Blood Frenzy (Battle Trance until 1.69): a trance that takes his pain and burns his health for it; everything round him is struck, and waking gives part of it back.
  // (1.69) Blood Frenzy, in Battle Trance's place. Ko Ko: "a circle ring in berserker battle trance [i also don't really
  // like this skill can be replaced]". The trance stood still and ticked. The frenzy is fed by fighting: every blow he
  // lands in it costs `cost` of his health and is a stack (`max`, one each `icd` seconds); ended, he leaps up to `leap`
  // metres and comes down on everything within `close`, `per` harder for each stack. About what the trance dealt
  // over its six seconds, in one blow, where he chooses.
  trance: { lasts: 6, cost: 0.02, floor: 0.12, max: 12, icd: 0.3, per: 0.2, close: 5.2, closeShare: 0.9, back: 0.25, leap: 9, leapDur: 0.24, radius: 5.2, roar: 4.6, roarShare: 0.2 },
  // Bulwark, Brace: a wall held the way he aims. It stops shots and blows from that side, and lets go of all it stopped.
  brace: { dr: 0.4, lasts: 2.4, arc: 2.3, reach: 3.4, per: 0.25, max: 8, cone: 7.5, shove: 4, stun: 0.7 },
  // Samurai, Quiet Sheath: every cut leaves an Open Wound that does nothing until the blade goes home.
  wounds: { max: 5, lasts: 8, delay: 0.5, share: 0.3, reach: 20, stun: 1.2, missing: 1.5 }, // (1.74.22) missing: how much more the opening wound takes for the health a non-boss has lost (at none left, 1 + missing)
  // Sharpshooter, Long Draw: the longer she holds the bow drawn, the further and harder. A step looses it.
  // (2.15.0) Ko Ko: "long draw should fire rapidly as it is a long cool down, as the current visual indicators show rather
  // than only doing dmg on the final shot, it should also follow the cursor rather than shooting fixed direction. it
  // should also only be cancelled by clicking z again." While drawn she looses a quick arrow every `every` s down the
  // line she points (each `rapid` of the damage, and growing with the draw), walking slowly; Z again looses the great
  // shot (mult0 to mult1). Held past max + hold, the full shot goes by itself.
  draw: { max: 2, hold: 1.5, range0: 10, range1: 26, mult0: 0.5, mult1: 1.8, width: 1.2, mark: 0.12, recoil0: 1.5, recoil1: 6, every: 0.18, rapid0: 0.1, rapid1: 0.2, rapidW: 0.6 },
  // Windrunner, Slipstream: his next roll leaves a current behind; a roll begun in the current is free.
  stream: { armed: 6, lasts: 4, width: 2.6, gale: 20, shots: 3, share: 0.5, seek: 14 },
  // Grovekeeper, Uproot: every spirit leaps to where she aims and roots again.
  uproot: { flight: 0.45, ring: 2.2, radius: 3.2, share: 0.55, mend: 0.25 },
  // Assassin, Hush: a thrown knife that cuts short what its mark was doing and lays it Open.
  hush: { speed: 36, radius: 0.75, open: 5, stun: 1 },
  // Shadowdancer, Eclipse: he and his shadow trade places, and the line between them is cut.
  eclipse: { width: 2.6, blink: 8, daze: 0.6 },
  // Corsair, Double or Nothing: her next skill is cast twice. On a one, only once, and it comes back in half the time.
  double: { lasts: 6, delay: 0.4 },
  // Pyromancer, Backdraft: all her fire on the ground rushes to one spot and goes up.
  backdraft: { delay: 0.45, radius: 4.2, per: 0.35, max: 6, grow: 0.1, burns: 2, seek: 40 },
  // Frostbinder, Deep Freeze: a block of ice round one enemy. It keeps half of what strikes it and her skills glance off it.
  freeze: { base: 1.4, per: 0.4, max: 3.4, boss: 0.5, store: 0.5, storeCap: 0.2, again: 8, radius: 4.4, echo: 0.5, seek: 9, gap: 0.15 },
  // (2.15.4) Samurai, Hundred Moons (Z, a minute's wait): `cuts` crossings of everything within `radius` over `dur`
  // seconds while nothing reaches him, each `share` of the skill; the last stuns `stun` and opens every wound.
  moons: { radius: 9, dur: 1.2, cuts: 8, share: 0.22, stun: 1 }, // (share: the Z slot's damage is scaled to its minute; eight of these about what Quiet Sheath opened there)
  // Ley Mage, Second Circle: a small circle, and a line of ley between it and the first (or herself).
  circle2: { r: 3, lasts: 8, every: 0.5, width: 1.6, share: 0.16 },
};

// (1.45) The Mage's Flame Fan (a class skill, sim/classskills.js): no longer one flat cone. Five tongues of fire sweep
// out one after another; each burns what is on its line and leaves a small fire where it ends, for 3 seconds.
SIG2.fan = { n: 5, arc: 1.3, gap: 0.06, width: 1.3, share: 0.42, burns: 1, patch: 1.7, lasts: 3, every: 0.5, patchShare: 0.08 };

export const sig2Methods = {
  castSig2(slot, def, x, z, a, dmg, range, ax, az, say) {
    const p = this.player, S = SIG2[def.sig], cos = dCos(a), sin = dSin(a), pid = this.cur.pid;
    switch (def.sig) {
      case 'trance':
        p.sigTrance = { slot, dmg, t: S.lasts, spent: 0, hurt: 0, stacks: 0, at: 0 };
        for (const e of this.sigRingFoes(p.x, p.z, S.roar)) this.hitEnemy(e, dmg * S.roarShare, { source: slot }); // it wakes with a roar: a blow of its own, so it is felt at once
        p.sigRe = { slot, until: this.time + S.lasts + 0.2, two: 'trance' };
        say('cast', { radius: S.radius });
        break;
      case 'brace':
        p.sigBrace = { slot, dmg, a, t: S.lasts, stored: 0, next: 0 };
        p.sigRe = { slot, until: this.time + S.lasts + 0.2, two: 'brace' };
        p.castLock = 0.1;
        say('cast', { arc: S.arc, reach: S.reach });
        break;
      case 'wounds':
        // (1.74.26) Ko Ko: "z skill should also not cast if there are no nearby enemies to hit (no enemies with any stacks of
        // wound)": nothing of his to open within reach, no cast (and the cooldown back, as Uproot does)
        if (!this.enemies.some((e) => !e.dead && e.woundT > 0 && e.woundN > 0 && e.woundPid === pid && dist(e.x, e.z, p.x, p.z) <= S.reach)) { p.cd[slot] = 0.3; this.emit('noTarget', { slot, x: p.x, z: p.z, why: 'wounds' }); break; }
        p.castLock = S.delay;
        this.delayed.push({ t: S.delay, kind: 'sig', sig: 'wounds', slot, dmg, pid });
        say('cast', { delay: S.delay });
        break;
      case 'moons': {
        if (!this.sigRingFoes(p.x, p.z, S.radius).length) { p.cd[slot] = 0.3; this.emit('noTarget', { slot, x: p.x, z: p.z }); break; }
        p.sigMoonsT = S.dur; // nothing reaches him (World.incomingFor) while the moons cross
        p.moveTarget = null; p.dash = null;
        p.castLock = S.dur;
        for (let i = 0; i < S.cuts; i++) this.delayed.push({ t: ((i + 1) * S.dur) / S.cuts, kind: 'sig', sig: 'moons', slot, dmg, pid, i, x: r2(p.x), z: r2(p.z), last: i === S.cuts - 1 });
        say('cast', { radius: S.radius, dur: S.dur, cuts: S.cuts });
        break;
      }
      case 'draw':
        p.sigDraw = { slot, dmg, a, t: 0, next: 0, sx: p.x, sz: p.z };
        p.sigRe = { slot, until: this.time + S.max + S.hold + 0.2, two: 'draw' }; // (2.15.0) Z again, any time while it is drawn
        p.moveTarget = null;
        p.castLock = 0.1;
        say('cast', { max: S.max });
        break;
      case 'stream':
        p.sigStreamT = S.armed;
        p.castLock = 0;
        say('mark', { secs: S.armed });
        break;
      case 'uproot': {
        const mine = this.turrets.filter((t) => t.pid === pid);
        if (!mine.length) { p.cd[slot] = 0.5; this.emit('noTarget', { slot, x: p.x, z: p.z }); break; }
        const pts = [];
        mine.forEach((t, i) => {
          const d = a + Math.PI + (i * TAU) / mine.length, k = mine.length > 1 ? S.ring : 0;
          const to = this.clampToArena(ax + dCos(d) * k, az + dSin(d) * k, 0.6);
          pts.push([r2(t.x), r2(t.z), r2(to.x), r2(to.z)]);
          this.delayed.push({ t: S.flight, kind: 'sig', sig: 'uproot', slot, dmg, pid, id: t.id, x: r2(to.x), z: r2(to.z) });
        });
        say('cast', { tx: ax, tz: az, pts, flight: S.flight });
        break;
      }
      case 'hush':
        this.sigShot({ sig: 'hush', fx: 'knife', slot, dmg, a, vx: cos * S.speed, vz: sin * S.speed, life: range / S.speed, radius: S.radius });
        say('cast', { len: range });
        break;
      case 'eclipse': {
        let sh = null, best = 1e9;
        for (const s of this.shadows) { if (s.pid !== pid) continue; const d = dist(s.x, s.z, x, z); if (d < best) { best = d; sh = s; } }
        const fx = p.x, fz = p.z;
        let to;
        if (sh) { to = { x: sh.x, z: sh.z }; sh.x = fx; sh.z = fz; } // trade places
        else { to = this.clampToArena(fx + cos * Math.min(S.blink, Math.max(3, dist(x, z, fx, fz))), fz + sin * Math.min(S.blink, Math.max(3, dist(x, z, fx, fz))), p.radius); this.addShadow('eclipse', fx, fz, a); } // none standing: he leaves one where he was
        p.x = p.px = to.x; p.z = p.pz = to.z; p.moveTarget = null; p.dash = null;
        const len = dist(to.x, to.z, fx, fz), d = dAtan2(to.z - fz, to.x - fx);
        let n = 0;
        for (const e of this.sigLaneFoes(fx, fz, d, len, S.width)) { this.hitEnemy(e, dmg, { source: slot }); if (!e.dead && !e.def.boss && !e.def.dummy) this.stun(e, S.daze); n++; }
        p.facing = d + Math.PI;
        say('strike', { x: fx, z: fz, tx: to.x, tz: to.z, dir: d, len, n, made: !sh });
        break;
      }
      case 'double':
        p.sigDouble = { slot, t: S.lasts };
        p.castLock = 0;
        say('mark', { secs: S.lasts });
        break;
      case 'backdraft': {
        // every fire of hers on the ground: burning zones, cinders not yet set off, a wheel still rolling
        const pts = [];
        for (const zn of this.zones) if (zn.pid === pid && (zn.fire || zn.burn) && zn.left > 0.05 && pts.length < S.max && dist(zn.x, zn.z, ax, az) <= S.seek) { pts.push([r2(zn.x), r2(zn.z)]); zn.left = 0.02; }
        for (const pr of this.projectiles) if (!pr.dead && pr.kind === 'sig' && pr.pid === pid && (pr.sig === 'mine' || pr.sig === 'wheel' || (pr.sig === 'fan' && pr.el === 'fire')) && pts.length < S.max && dist(pr.x, pr.z, ax, az) <= S.seek) { pts.push([r2(pr.x), r2(pr.z)]); pr.dead = true; }
        if (p.sigRe && !this.projectiles.some((q) => q.id === p.sigRe.id && !q.dead)) p.sigRe = p.sigRe.id != null ? null : p.sigRe;
        this.delayed.push({ t: S.delay, kind: 'sig', sig: 'backdraft', slot, dmg, pid, x: ax, z: az, n: pts.length });
        say('mark', { tx: ax, tz: az, delay: S.delay, radius: S.radius * (1 + S.grow * pts.length), pts });
        break;
      }
      case 'freeze': {
        const e = this.freezeTarget(slot, def, x, z);
        // (1.73) Ko Ko: "the skill itself is bugged as it currently does nothing when i tested on training dummies": a
        // dummy was turned away as if nobody were there. It freezes now like anything else (the dummy only stands still).
        if (!e || e.iceLock > this.time) { p.cd[slot] = 0.5; this.emit('noTarget', { slot, x: p.x, z: p.z, thawing: !!(e && e.iceLock > this.time) }); break; } // (1.49) the same enemy cannot be frozen again for a while (SIG2.freeze.again)
        const stacks = e.frostT > 0 ? e.frostStacks || 0 : 0;
        const secs = Math.min(S.max, S.base + S.per * stacks) * (e.def.boss ? S.boss : 1);
        this.hitEnemy(e, dmg * 0.4, { source: slot });
        if (e.dead) break;
        e.frostStacks = 0; e.frostT = 0; e.frostLock = Math.max(e.frostLock || 0, secs);
        e.iceT = secs; e.iceLock = this.time + secs + S.again;
        { const old = (p.sigIce = p.sigIce || []).find((q) => q.id === e.id && !q.done); if (old) { old.t = Math.max(old.t, secs); old.dmg = dmg; } else p.sigIce.push({ id: e.id, t: secs, dmg, slot, stored: 0, echoAt: 0, x: e.x, z: e.z }); } // (1.49) one block for an enemy: a second cast keeps it standing
        if (!e.def.boss) this.stun(e, secs);
        say('cast', { tx: e.x, tz: e.z, id: e.id, secs, stacks });
        break;
      }
      case 'fan': {
        const side = (p.sigFanSide = -(p.sigFanSide || -1)); // it sweeps the other way each time
        for (let i = 0; i < S.n; i++) this.delayed.push({ t: i * S.gap, kind: 'sig', sig: 'fan', slot, dmg, pid, el: def.element || 'fire', own: !!def.element, a: a + side * (i / (S.n - 1) - 0.5) * S.arc, len: range, x: p.x, z: p.z });
        // (2.13.3) Firestorm (3rd Job): a moment later the five come again, sweeping back the other way
        if (this.evoOn && this.evoOn(slot, 'firestorm')) for (let i = 0; i < S.n; i++) this.delayed.push({ t: MAGE_UP.twice + i * S.gap, kind: 'sig', sig: 'fan', slot, dmg, pid, el: def.element || 'fire', own: !!def.element, a: a - side * (i / (S.n - 1) - 0.5) * S.arc, len: range, x: p.x, z: p.z });
        say('cast', { arc: S.arc, len: range });
        break;
      }
      case 'circle2':
        p.ley2 = { x: r2(ax), z: r2(az), r: S.r, t: S.lasts, slot, dmg, next: S.every };
        say('cast', { tx: p.ley2.x, tz: p.ley2.z, radius: S.r, lasts: S.lasts });
        break;
      default:
        break;
    }
  },

  /** A second press on something held open. */
  sigRecast2(slot, re, x, z) {
    const p = this.player;
    p.sigRe = null;
    if (re.two === 'trance' && p.sigTrance) { this.sigTranceEnd(x, z); return true; }
    if (re.two === 'brace' && p.sigBrace) { this.sigBraceRelease(); return true; }
    if (re.two === 'draw' && p.sigDraw) { const a = dAtan2(z - p.z, x - p.x); if (Number.isFinite(a) && dist(x, z, p.x, p.z) > 0.3) p.sigDraw.a = a; this.sigLoose(); return true; }
    return false;
  },
  /** (1.69) A blow landed in the frenzy: it costs him, and it is a stack. */
  sigFrenzyHit(e) {
    const p = this.player, V = p.sigTrance, S = SIG2.trance;
    if (!V || this.time < V.at || V.stacks >= S.max) return;
    V.at = this.time + S.icd; V.stacks++;
    const cost = Math.min(p.stats.maxHp * S.cost, Math.max(0, p.hp - p.stats.maxHp * S.floor));
    if (cost >= 1) { p.hp -= cost; V.spent += cost; }
    this.emit('sig', { k: 'beat', slot: V.slot, sig: 'trance', x: e.x, z: e.z, n: V.stacks, max: S.max, cost: Math.round(cost) });
  },
  /** The frenzy ends: with somewhere to go (a second press), a leap there first; then the fall. */
  sigTranceEnd(x = null, z = null) {
    const p = this.player, V = p.sigTrance, S = SIG2.trance;
    p.sigTrance = null;
    if (!V || p.dead) return;
    const d = x == null ? 0 : dist(x, z, p.x, p.z);
    if (d > 1.2) {
      const k = Math.min(1, S.leap / d), end = this.clampToArena(p.x + (x - p.x) * k, p.z + (z - p.z) * k, p.radius);
      p.facing = dAtan2(end.z - p.z, end.x - p.x);
      p.dash = { t: 0, dur: S.leapDur, sx: p.x, sz: p.z, ex: end.x, ez: end.z, hit: new Set(), dmg: 0, refunded: true, slot: V.slot, frost: 0, deflect: false, width: 0.1, empower: null };
      p.moveTarget = null; p.castLock = S.leapDur + 0.12;
      p.sigFall = { at: this.time + S.leapDur, V };
      this.emit('sig', { k: 'cast', slot: V.slot, sig: 'trance', x: p.x, z: p.z, tx: end.x, tz: end.z, leap: true });
    } else this.sigFallNow(V);
  },
  sigFallNow(V) {
    const p = this.player, S = SIG2.trance;
    p.sigFall = null;
    if (!V || p.dead) return;
    let n = 0;
    for (const e of this.sigRingFoes(p.x, p.z, S.close)) { this.hitEnemy(e, V.dmg * S.closeShare * (1 + S.per * V.stacks), { source: V.slot }); n++; }
    const back = Math.min(V.spent, V.spent * S.back * n);
    if (back >= 1) this.healPlayer(back, true);
    this.sigBlood(n);
    this.debtOpen(p, V.spent + (V.hurt || 0)); // (1.67) Blood Debt: what the frenzy took, for Send Off to pay
    this.emit('sig', { k: 'burst', slot: V.slot, sig: 'trance', x: p.x, z: p.z, radius: S.close, n, back: Math.round(back), stacks: V.stacks });
  },
  /** Does his braced wall stop what comes from (sx, sz)? */
  sigBraceStops(src, proj) {
    const p = this.player, B = p.sigBrace, S = SIG2.brace, from = proj && Number.isFinite(proj.x) ? proj : src;
    if (!B || !from || !Number.isFinite(from.x) || !Number.isFinite(from.z)) return false;
    if (dist(from.x, from.z, p.x, p.z) > 0.4 && angGap(dAtan2(from.z - p.z, from.x - p.x), B.a) > S.arc / 2) return false;
    B.stored = Math.min(S.max, B.stored + 1);
    this.emit('sig', { k: 'hop', slot: B.slot, sig: 'brace', x: p.x + dCos(B.a) * 1.4, z: p.z + dSin(B.a) * 1.4, stored: B.stored });
    return true;
  },
  sigBraceRelease() {
    const p = this.player, B = p.sigBrace, S = SIG2.brace;
    p.sigBrace = null;
    if (!B || p.dead) return;
    const mult = 1 + S.per * B.stored, cos = dCos(B.a), sin = dSin(B.a);
    let n = 0;
    for (const e of this.enemies) {
      if (e.dead || e.state === 'spawn') continue;
      const d = dist(e.x, e.z, p.x, p.z);
      if (d > S.cone + e.radius || (d > e.radius + 0.8 && angGap(dAtan2(e.z - p.z, e.x - p.x), B.a) > S.arc / 2)) continue;
      this.hitEnemy(e, B.dmg * mult, { source: B.slot });
      this.sigTaunt(e, 3);
      n++;
      if (e.dead || e.def.boss || e.def.heavy || e.def.dummy) continue;
      this.stun(e, S.stun);
      const to = this.clampToArena(e.x + cos * S.shove, e.z + sin * S.shove, e.radius);
      (this.sigPulled = this.sigPulled || []).push({ id: e.id, pid: this.cur.pid, slot: B.slot, tx: to.x, tz: to.z, stop: 0.2 });
    }
    p.facing = B.a;
    this.emit('sig', { k: 'strike', slot: B.slot, sig: 'brace', x: p.x, z: p.z, dir: B.a, arc: S.arc, radius: S.cone, stored: B.stored, n });
  },
  sigLoose() {
    const p = this.player, D = p.sigDraw, S = SIG2.draw;
    p.sigDraw = null;
    if (p.sigRe && p.sigRe.two === 'draw') p.sigRe = null;
    if (!D || p.dead) return;
    const k = Math.min(1, D.t / S.max), len = S.range0 + (S.range1 - S.range0) * k, mult = S.mult0 + (S.mult1 - S.mult0) * k;
    let n = 0;
    for (const e of this.sigLaneFoes(p.x, p.z, D.a, len, S.width)) {
      const marks = e.wyrm && e.wyrm.pid === this.cur.pid && e.wyrm.t > this.time ? e.wyrm.n : 0;
      this.hitEnemy(e, D.dmg * mult * (1 + S.mark * marks), { source: D.slot, ...(k >= 1 ? { forceCrit: true } : {}) }); // the marks stay where they are
      n++;
    }
    p.facing = D.a;
    this.sigRecoil(D.a, S.recoil0 + (S.recoil1 - S.recoil0) * k, D.slot, 'draw'); // (1.44) the bow throws her back, further the fuller the draw
    this.emit('sig', { k: 'strike', slot: D.slot, sig: 'draw', x: p.x, z: p.z, dir: D.a, len, full: k >= 1, n, w: S.width });
  },
  /** The Windrunner rolled: a current left behind (if Slipstream is armed), or a free roll (if he began in one). */
  sigRolled(sx, sz, ex, ez, roll) {
    const p = this.player, S = SIG2.stream;
    const C = p.sigStream;
    if (C && !C.used && this.sigInStream(C, sx, sz)) {
      C.used = true;
      if (roll === 'dodge') p.dodgeCd = 0; else p.cd[roll] = 0;
      this.sigGale(S.gale);
      // and an arrow for each of the three nearest
      const near = this.enemies.filter((e) => !e.dead && e.state !== 'spawn' && dist(e.x, e.z, sx, sz) <= S.seek).sort((a, b) => dist(a.x, a.z, sx, sz) - dist(b.x, b.z, sx, sz) || a.id - b.id).slice(0, S.shots);
      for (const e of near) this.hitEnemy(e, C.dmg * S.share, { source: C.slot });
      this.emit('sig', { k: 'strike', slot: C.slot, sig: 'stream', x: sx, z: sz, pts: near.map((e) => [r2(e.x), r2(e.z)]) });
      return;
    }
    if (p.sigStreamT > 0) {
      p.sigStreamT = 0;
      const def = this.kit.b1 && this.kit.b1.sig === 'stream' ? 'b1' : ['b2', 'b3'].find((k) => this.kit[k] && this.kit[k].sig === 'stream') || 'b1';
      p.sigStream = { sx: r2(sx), sz: r2(sz), ex: r2(ex), ez: r2(ez), t: S.lasts, used: false, slot: def, dmg: this.abilityDamage(def) };
      this.emit('sig', { k: 'cast', slot: def, sig: 'stream', x: sx, z: sz, tx: ex, tz: ez, w: S.width, lasts: S.lasts });
    }
  },
  sigInStream(C, x, z) {
    const S = SIG2.stream, len = dist(C.ex, C.ez, C.sx, C.sz) || 1, cos = (C.ex - C.sx) / len, sin = (C.ez - C.sz) / len;
    const f = (x - C.sx) * cos + (z - C.sz) * sin, s = Math.abs((z - C.sz) * cos - (x - C.sx) * sin);
    return f >= -1.5 && f <= len + 1.5 && s <= S.width / 2 + 0.5; // generous: it is wind, not a line to stand on
  },
  /** (hook in hitEnemy) A cut that leaves an Open Wound; a blow on a block of ice. */
  sigStruck2(e, dmg, opts) {
    const p = this.player;
    if (p.sigWoundsOn && !opts.dot && !opts.sigEcho && !opts.sigPet && !opts.wound && !e.dead) {
      const S = SIG2.wounds, mine = e.woundPid === this.cur.pid && e.woundT > 0;
      e.woundN = Math.min(S.max, (mine ? e.woundN || 0 : 0) + 1);
      e.woundT = S.lasts; e.woundPid = this.cur.pid;
    }
    if (e.iceT > 0 && p.sigIce && !opts.sigEcho && !opts.dot) {
      const I = p.sigIce.find((q) => q.id === e.id), S = SIG2.freeze;
      if (!I) return;
      I.stored = Math.min(I.stored + dmg * S.store, e.maxHp * S.storeCap); // (1.49) and never more than a fifth of its health
      if (this.time < I.echoAt || opts.source === 'shatter') return;
      I.echoAt = this.time + S.gap;
      // her skill glances off the ice into the nearest other enemy
      let to = null, best = S.seek;
      for (const o of this.enemies) { if (o === e || o.dead || o.state === 'spawn') continue; const d = dist(o.x, o.z, e.x, e.z) - o.radius; if (d < best) { best = d; to = o; } }
      if (!to) return;
      this.delayed.push({ t: 0.12, kind: 'sig', sig: 'freeze', echo: true, id: to.id, dmg: dmg * S.echo, slot: I.slot, pid: this.cur.pid });
      this.emit('sig', { k: 'hop', slot: I.slot, sig: 'freeze', x: e.x, z: e.z, tx: to.x, tz: to.z });
    }
  },
  sigIceBreak(I) {
    const S = SIG2.freeze, e = this.enemyById(I.id), x = e ? e.x : I.x, z = e ? e.z : I.z;
    if (e && !e.dead) e.iceT = 0;
    let n = 0;
    // (1.49) what the ice kept is given back as it was taken (raw): it had every bonus in it already. Before, it went
    // through them all a second time, and at Eternal gear the Frostbinder's damage ran away without end (test/bench-burst.mjs).
    for (const o of this.sigRingFoes(x, z, S.radius)) { this.hitEnemy(o, I.dmg * 0.6, { source: I.slot, sigEcho: true }); if (!o.dead && I.stored > 0) this.hitEnemy(o, I.stored, { source: I.slot, raw: true, canCrit: false, sigEcho: true }); if (!o.dead && o !== e) this.addFrost(o, 2); n++; }
    this.emit('sig', { k: 'burst', slot: I.slot, sig: 'freeze', x, z, radius: S.radius, n });
  },

  sigDelayed2(d) {
    const p = this.player;
    if (d.sig === 'moons') {
      const S = SIG2.moons, foes = this.sigRingFoes(d.x, d.z, S.radius);
      for (const e of foes) this.hitEnemy(e, d.dmg * S.share, { source: d.slot });
      this.emit('sig', { k: d.last ? 'burst' : 'cut', slot: d.slot, sig: 'moons', x: d.x, z: d.z, radius: S.radius, i: d.i, n: foes.length, dir: r2((d.i * 2.39996) % (Math.PI * 2)) });
      if (d.last) {
        for (const e of foes) if (!e.dead && !e.def.dummy) { if (e.def.boss) { if (this.staggerBoss) this.staggerBoss(e, 0.3); } else this.stun(e, S.stun); }
        p.sigMoonsT = 0;
        if (this.enemies.some((e) => !e.dead && e.woundT > 0 && e.woundN > 0 && e.woundPid === d.pid)) this.delayed.push({ t: 0.01, kind: 'sig', sig: 'wounds', slot: d.slot, dmg: d.dmg * 0.6, pid: d.pid });
        this.sigIai();
      }
      return;
    }
    if (d.sig === 'wounds') {
      const S = SIG2.wounds, pts = [];
      let most = 0;
      for (const e of this.enemies) {
        if (e.dead || !(e.woundT > 0) || !(e.woundN > 0) || e.woundPid !== d.pid || dist(e.x, e.z, p.x, p.z) > S.reach) continue;
        const n = e.woundN;
        e.woundN = 0; e.woundT = 0;
        pts.push([r2(e.x), r2(e.z), n]);
        most = Math.max(most, n);
        // (1.74.22) Ko Ko: "Sheath should also deal missing health damage (only on non-boss enemies)"
        const lost = e.def.boss || e.def.dummy ? 0 : Math.max(0, Math.min(1, 1 - e.hp / Math.max(1, e.maxHp)));
        this.hitEnemy(e, d.dmg * S.share * n * (1 + S.missing * lost), { source: d.slot, wound: true });
        if (n >= S.max && !e.dead && !e.def.boss && !e.def.dummy) this.stun(e, S.stun);
      }
      if (pts.length) this.sigIai();
      this.emit('sig', { k: 'after', slot: d.slot, sig: 'wounds', x: p.x, z: p.z, pts, n: pts.length, most });
    } else if (d.sig === 'uproot') {
      const S = SIG2.uproot, t = this.turrets.find((q) => q.id === d.id);
      if (!t) return;
      t.x = d.x; t.z = d.z; t.next = 0.15;
      t.hp = Math.min(t.maxHp, t.hp + t.maxHp * S.mend);
      let n = 0;
      for (const e of this.sigRingFoes(d.x, d.z, S.radius)) { this.hitEnemy(e, d.dmg * S.share, { source: d.slot }); n++; }
      this.emit('sig', { k: 'land', slot: d.slot, sig: 'uproot', x: d.x, z: d.z, radius: S.radius, n });
    } else if (d.sig === 'fan') {
      const S = SIG2.fan, ex = d.x + dCos(d.a) * d.len, ez = d.z + dSin(d.a) * d.len;
      let n = 0;
      for (const e of this.sigLaneFoes(d.x, d.z, d.a, d.len, S.width)) { this.hitEnemy(e, d.dmg * S.share, { source: d.slot }); if (!e.dead && !d.own) this.addBurn(e, S.burns); n++; } // (1.51) a subclass's own fan feeds its rule through its element (world.js)
      const to = this.clampToArena(ex, ez, 0.4);
      this.sigShot({ sig: 'fan', fx: d.el === 'fire' ? 'ember' : 'patch', el: d.el, slot: d.slot, dmg: d.dmg, x: to.x, z: to.z, px: to.x, pz: to.z, life: S.lasts, radius: S.patch, next: S.every, creep: (this.evoOn && this.evoOn(d.slot, 'wildfire')) || undefined }); // (2.13.3) creep: Wildfire
      this.emit('sig', { k: 'tongue', el: d.el, slot: d.slot, sig: 'fan', x: d.x, z: d.z, dir: d.a, len: d.len, tx: to.x, tz: to.z, radius: S.patch, lasts: S.lasts, n });
    } else if (d.sig === 'backdraft') {
      const S = SIG2.backdraft, r = S.radius * (1 + S.grow * d.n);
      let n = 0;
      for (const e of this.sigRingFoes(d.x, d.z, r)) { this.hitEnemy(e, d.dmg * (1 + S.per * d.n), { source: d.slot }); if (!e.dead) this.addBurn(e, S.burns + d.n); n++; }
      this.emit('sig', { k: 'burst', slot: d.slot, sig: 'backdraft', x: d.x, z: d.z, radius: r, fires: d.n, n });
    } else if (d.sig === 'freeze' && d.echo) {
      const e = this.enemyById(d.id);
      if (e && !e.dead) this.hitEnemy(e, d.dmg, { source: d.slot, raw: true, canCrit: false, sigEcho: true });
    } else if (d.sig === 'double') {
      // the second cast, free: no cooldown asked and none set, the dice not thrown again
      const keep = { cd: p.cd[d.slot2], lock: p.castLock, emp: p.empowerT, re: this.recasting };
      if (p.dead) return;
      p.cd[d.slot2] = 0; p.castLock = 0; p.empowerT = 0; p.dash = null;
      this.recasting = 1; this.sigEchoing = true;
      try { this.castAbility0(d.slot2, d.x, d.z); } finally { this.recasting = keep.re; this.sigEchoing = false; p.cd[d.slot2] = keep.cd; p.empowerT = keep.emp; }
      this.emit('sig', { k: 'after', slot: d.slot, sig: 'double', x: p.x, z: p.z, roll: d.roll });
    }
  },

  /** (hook in castAbility) A skill of hers went off while Double or Nothing was armed. */
  sigDoubled(slot, x, z) {
    const p = this.player, D = p.sigDouble, S = SIG2.double;
    if (!D || slot === D.slot || this.sigEchoing || this.recasting) return;
    const def = this.kit[slot];
    if (!def || def.passive || def.toggle || def.sig === 'double') return;
    p.sigDouble = null;
    const roll = 1 + Math.floor(this.rng() * 6);
    if (roll === 1) {
      p.cd[slot] *= 0.5;
      this.emit('sig', { k: 'miss', slot: D.slot, sig: 'double', x: p.x, z: p.z, roll, of: slot });
      return;
    }
    this.delayed.push({ t: S.delay, kind: 'sig', sig: 'double', slot: D.slot, slot2: slot, x, z, roll, pid: this.cur.pid });
    this.emit('sig', { k: 'hop', slot: D.slot, sig: 'double', x: p.x, z: p.z, roll, of: slot });
  },

  stepSigHero2(p, dt) {
    if (p.dead) { p.sigFall = null; p.sigTrance = p.sigBrace = p.sigDraw = p.sigDouble = p.sigStream = p.ley2 = p.sigHeavy = p.sigLink = null; p.sigStreamT = 0; }
    const Hv = p.sigHeavy;
    if (Hv && (Hv.t -= dt) <= 0) {
      // (1.44) a heavy blow: the wind-up is over and it goes; or its recovery is
      p.sigHeavy = null;
      const def = this.kit[Hv.slot];
      if (Hv.phase === 'wind' && def && def.heavy) {
        p.castLock = 0;
        let a = dAtan2(Hv.z - p.z, Hv.x - p.x);
        if (!Number.isFinite(a)) a = p.facing;
        this.sigHeavyGo = true;
        try { this.castSig(Hv.slot, def, Hv.x, Hv.z, a, Hv.dmg, Hv.range); } finally { this.sigHeavyGo = false; }
      }
    }
    if (((this.ticks || 0) + (this.cur.pid || 0)) % 60 === 0 || p.sigWoundsOn === undefined) p.sigWoundsOn = !!(p.spec === 'samurai' && ['b1', 'b2', 'b3'].some((k) => this.kit[k] && this.kit[k].sig === 'wounds' && this.abilityUnlocked(k)));
    const V = p.sigTrance;
    if (V && (V.t -= dt) <= 0) this.sigTranceEnd(); // (1.69) run out: it ends where he stands
    if (p.sigFall && this.time >= p.sigFall.at) this.sigFallNow(p.sigFall.V);
    const B = p.sigBrace;
    if (B) {
      const S = SIG2.brace;
      B.t -= dt; B.next -= dt;
      for (const pr of this.projectiles) {
        if (pr.dead || pr.owner !== 'enemy' || dist(pr.x, pr.z, p.x, p.z) > S.reach + (pr.radius || 0.3) || angGap(dAtan2(pr.z - p.z, pr.x - p.x), B.a) > S.arc / 2) continue;
        pr.dead = true;
        B.stored = Math.min(S.max, B.stored + 1);
        this.emit('sig', { k: 'hop', slot: B.slot, sig: 'brace', x: pr.x, z: pr.z, stored: B.stored });
      }
      if (B.next <= 0) { B.next += 0.25; this.emit('sig', { k: 'hold', slot: B.slot, sig: 'brace', x: p.x, z: p.z, dir: B.a, arc: S.arc, radius: S.reach, stored: B.stored }); }
      if (B.t <= 0) this.sigBraceRelease();
    }
    const D = p.sigDraw;
    if (D) {
      const S = SIG2.draw;
      D.t += dt; D.next -= dt;
      if (D.next <= 0) { D.next += 0.2; const k = Math.min(1, D.t / S.max); this.emit('sig', { k: 'hold', slot: D.slot, sig: 'draw', x: p.x, z: p.z, dir: D.a, len: S.range0 + (S.range1 - S.range0) * k, full: k >= 1, w: S.width }); }
      // (2.15.0) quick arrows while it is drawn, down the line she points now
      D.shot = (D.shot ?? S.every) - dt;
      if (D.shot <= 0) {
        D.shot += S.every;
        const k = Math.min(1, D.t / S.max), len = S.range0 + (S.range1 - S.range0) * k, mult = S.rapid0 + (S.rapid1 - S.rapid0) * k;
        let n = 0;
        for (const e of this.sigLaneFoes(p.x, p.z, D.a, len, S.rapidW)) {
          const marks = e.wyrm && e.wyrm.pid === this.cur.pid && e.wyrm.t > this.time ? e.wyrm.n : 0;
          this.hitEnemy(e, D.dmg * mult * (1 + S.mark * marks), { source: D.slot });
          if (++n >= 3) break; // a quick arrow goes through three
        }
        p.facing = D.a;
        this.emit('sig', { k: 'shot', slot: D.slot, sig: 'draw', x: p.x, z: p.z, dir: D.a, len, n });
      }
      if (D.t >= S.max + S.hold) this.sigLoose(); // held full a long while: the great shot goes by itself
    }
    if (p.sigStreamT > 0) p.sigStreamT -= dt;
    if (p.sigStream && (p.sigStream.t -= dt) <= 0) p.sigStream = null;
    if (p.sigDouble && (p.sigDouble.t -= dt) <= 0) p.sigDouble = null;
    if (p.sigIce && p.sigIce.length) {
      for (const I of p.sigIce) {
        const e = this.enemyById(I.id);
        if (e && !e.dead) { I.x = e.x; I.z = e.z; }
        I.t -= dt;
        if (I.t <= 0 || !e || e.dead) { I.done = true; this.sigIceBreak(I); }
      }
      p.sigIce = p.sigIce.filter((I) => !I.done);
    }
    const H = p.sigHush;
    if (H) {
      const e = this.enemyById(H.id);
      if (this.time > H.until) p.sigHush = null;
      else if (!e || e.dead) { p.sigHush = null; p.cd[H.slot] = 0; this.emit('sig', { k: 'ready', slot: H.slot, sig: 'hush', x: p.x, z: p.z }); }
    }
    const L = p.ley2;
    if (L) {
      const S = SIG2.circle2;
      L.t -= dt; L.next -= dt;
      if (L.t <= 0 || p.spec !== 'leymage') p.ley2 = null;
      else if (L.next <= 0) {
        L.next += S.every;
        // the line of ley: from the first circle if one stands, from herself if not
        const fx = p.ley ? p.ley.x : p.x, fz = p.ley ? p.ley.z : p.z, len = dist(L.x, L.z, fx, fz);
        let n = 0;
        if (len > 0.5) for (const e of this.sigLaneFoes(fx, fz, dAtan2(L.z - fz, L.x - fx), len, S.width)) { this.hitEnemy(e, L.dmg * S.share, { source: L.slot }); n++; }
        this.emit('sig', { k: 'beat', slot: L.slot, sig: 'circle2', x: fx, z: fz, tx: L.x, tz: L.z, n, w: S.width, radius: S.r });
      }
    }
  },

  stepSig2(pr, dt) {
    pr.px = pr.x; pr.pz = pr.z;
    pr.t += dt;
    if (pr.sig === 'hush') {
      const S = SIG2.hush, p = this.player;
      pr.x += pr.vx * dt; pr.z += pr.vz * dt;
      pr.life -= dt;
      for (const e of this.enemies) {
        if (e.dead || e.state === 'spawn' || dist(e.x, e.z, pr.x, pr.z) > pr.radius + e.radius) continue;
        pr.dead = true;
        this.hitEnemy(e, pr.dmg, { source: pr.slot });
        if (!e.dead) {
          e.exposedT = Math.max(e.exposedT || 0, S.open); e.exposedPid = this.cur.pid;
          if (!e.def.boss && !e.def.dummy) this.stun(e, S.stun); // whatever it was doing is cut short
          p.sigHush = { id: e.id, until: this.time + S.open, slot: pr.slot };
        } else { p.cd[pr.slot] = 0; this.emit('sig', { k: 'ready', slot: pr.slot, sig: 'hush', x: p.x, z: p.z }); }
        this.emit('sig', { k: 'hop', slot: pr.slot, sig: 'hush', x: e.x, z: e.z, id: e.id, secs: S.open });
        break;
      }
      if (pr.life <= 0) pr.dead = true;
    } else if (pr.sig === 'fan') {
      // a small fire left where a tongue ended
      const S = SIG2.fan;
      pr.life -= dt; pr.next -= dt;
      if (pr.creep) { // (2.13.3) Wildfire (2nd Job): the fire creeps toward the nearest enemy
        let t = null, best = MAGE_UP.creepR;
        for (const e of this.enemies) { if (e.dead || e.state === 'spawn') continue; const d = dHypot(e.x - pr.x, e.z - pr.z); if (d < best) { best = d; t = e; } }
        if (t && best > 0.4) { const go = Math.min(best, MAGE_UP.creep * dt), at = this.clampToArena(pr.x + ((t.x - pr.x) / best) * go, pr.z + ((t.z - pr.z) / best) * go, 0.5); pr.px = pr.x; pr.pz = pr.z; pr.x = at.x; pr.z = at.z; }
      }
      if (pr.next <= 0) { pr.next += S.every; for (const e of this.sigRingFoes(pr.x, pr.z, pr.radius)) { this.hitEnemy(e, pr.dmg * S.patchShare, { source: pr.slot, dot: true }); if (e.dead) continue; if (pr.el === 'ice') this.addFrost(e, 1); else if (pr.el !== 'ley') this.addBurn(e, 1); } } // (1.51) rime adds Hoarfrost, fire burns, ley only hurts
      if (pr.life <= 0) pr.dead = true;
    }
  },
};
