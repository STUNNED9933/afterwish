// (1.67) Three of the skills picked from the atlas (docs/design/skills-7-atlas-picks.md), built as reworks of skills the
// kits already have: Ko Ko, 9 December 2026, "you can begin on the reworked skill too". Each is a thing to do with a
// skill, not a number on it (P3), and each costs something to use well (P4).
//
//   Blood Debt (Berserker): the health Blood Frenzy takes (Battle Trance, until 1.69), by its own cost and by every blow that lands on him in it, is
//     banked. For ten seconds after the trance, Send Off pays it: the kick is that much harder.
//   Afterimage (Samurai): Sheathed Cut leaves a still image of him where the cut began. His next skill that strikes
//     is cut a second time by the image, from where it stands, through everything between.
//   Powder Casks (Corsair): a pistol shot leaves a cask at the feet of what it strikes. The third cask sets off the
//     first, and a cask going off sets off its neighbours.
import { dAtan2, dHypot } from './dmath.js';

export const REWORK = {
  debt: { per: 0.075, cap: 12, holds: 10 }, // (2.85.0) +7.5% of the kick for each stack of the frenzy, up to 12 of them (it was the health it took)
  image: { lasts: 5, share: 0.5, width: 1.8, past: 2 },
  cask: { max: 6, lasts: 9, icd: 0.3, share: 0.8, radius: 3, link: 6.5, fuse: 0.22 },
};
const SKILL_SLOTS = new Set(['q', 'w', 'e', 'r', 'z', 'x', 'c', 'b1', 'b2', 'b3']);

export const reworkMethods = {
  // ---- Blood Debt
  /** The frenzy ends: its stacks are owed. */
  debtOpen(p, stacks) {
    const D = REWORK.debt, pct = Math.min(D.cap, stacks || 0);
    if (!(pct >= 1)) return;
    p.bloodDebt = { pct, until: this.time + D.holds };
    this.emit('primed', { spec: 'berserker', name: `Blood Debt +${Math.round(pct * D.per * 100)}%`, id: 0, x: p.x, z: p.z });
  },
  /** Send Off pays it: how much harder the kick is (0 with nothing owed). */
  debtPay(p) {
    const B = p.bloodDebt;
    p.bloodDebt = null;
    if (!B || this.time > B.until) return 0;
    const more = B.pct * REWORK.debt.per;
    this.emit('chain', { spec: 'berserker', name: `Debt paid +${Math.round(more * 100)}%`, x: p.x, z: p.z, radius: 2.6, big: more >= 0.5 });
    return more;
  },
  // ---- Afterimage
  imageLeave(p, x, z, slot) {
    p.afterimage = { x, z, until: this.time + REWORK.image.lasts, slot };
    this.emit('afterimage', { x, z, secs: REWORK.image.lasts, facing: p.facing, pid: this.cur ? this.cur.pid : 0 });
  },
  /** (hitEnemy) His next skill that strikes: the image cuts from where it stands, through everything on the way. */
  imageCut(e, dmg, opts) {
    const p = this.player, A = p.afterimage, I = REWORK.image;
    if (!A) return;
    if (this.time > A.until) { p.afterimage = null; return; }
    if (opts.source === A.slot || !SKILL_SLOTS.has(opts.source) || opts.sigEcho || opts.chainEcho || opts.dot || opts.basic || opts.sigPet) return;
    p.afterimage = null;
    const a = dAtan2(e.z - A.z, e.x - A.x), len = dHypot(e.x - A.x, e.z - A.z) + I.past;
    const struck = this.sigLaneFoes(A.x, A.z, a, len, I.width);
    if (!struck.includes(e) && !e.dead) struck.push(e);
    for (const o of struck) this.hitEnemy(o, dmg * I.share, { source: A.slot, sigEcho: true, chainEcho: true, canCrit: false, raw: true });
    this.emit('chain', { spec: 'samurai', name: 'Afterimage', x: A.x, z: A.z, radius: 1.6, to: [[e.x, e.z]] });
    this.emit('afterimage', { gone: true, pid: this.cur ? this.cur.pid : 0 });
  },
  // ---- Powder Casks
  /** (hitEnemy) A pistol shot leaves a cask; the third sets off the oldest. */
  caskPlant(e, dmg) {
    const p = this.player, C = REWORK.cask, pid = this.cur ? this.cur.pid : 0;
    if (p.qHitN === 3 && this.qHeavyUntil > this.time && !p.form) return; // (2.83.0) the blunderbuss lights them; it leaves none
    if (this.time < (p.caskAt || 0) && p.caskOn === e.id) return;
    p.caskAt = this.time + C.icd; p.caskOn = e.id; // (2.83.0) one under each it strikes
    const list = this.casks || (this.casks = []);
    const c = { id: this.nextId++, x: e.x, z: e.z, dmg, until: this.time + C.lasts, pid, fuseAt: 0 };
    list.push(c);
    this.emit('cask', { k: 'plant', id: c.id, x: c.x, z: c.z, secs: C.lasts });
    const mine = list.filter((o) => o.pid === pid && !o.fuseAt);
    if (mine.length >= C.max) mine[0].fuseAt = this.time + C.fuse;
  },
  /** Each step, for a Corsair: fuses run down, old casks go out. */
  caskTick() {
    const list = this.casks;
    if (!list || !list.length) return;
    const pid = this.cur ? this.cur.pid : 0, C = REWORK.cask;
    for (let i = list.length - 1; i >= 0; i--) {
      const c = list[i];
      if (c.pid === pid && c.fuseAt && this.time >= c.fuseAt) {
        list.splice(i, 1);
        for (const o of this.sigRingFoes(c.x, c.z, C.radius)) this.hitEnemy(o, c.dmg * C.share, { source: 'q', sigEcho: true, chainEcho: true, canCrit: false, raw: true });
        if (this.player.powder) this.powderSpark(c.x, c.z, C.radius); // (2.83.0)
        this.cwCask(); // (2.104.0) sim/combowork.js
        this.emit('cask', { k: 'boom', id: c.id, x: c.x, z: c.z, radius: C.radius });
        if (this.enlZones && this.enlZones.length) for (const K of this.enlMine('keg')) if (dHypot(K.x - c.x, K.z - c.z) <= 9) this.enlKegBlow(K); // (1.75) Powder Keg
        const link = this.mods.job === 'corsair' ? 9 : C.link; // (1.74.38) Dread Captain: Powder Trail
        for (const o of list) if (o.pid === pid && !o.fuseAt && dHypot(o.x - c.x, o.z - c.z) <= link) o.fuseAt = this.time + C.fuse; // its neighbours go next
      } else if (this.time >= c.until + (c.pid === pid ? 0 : 5) && !c.fuseAt) {
        list.splice(i, 1);
        this.emit('cask', { k: 'gone', id: c.id });
      }
    }
  },
  /** (hitEnemy) The hooks above, in one place. */
  reworkStruck(e, dmg, opts) {
    const p = this.player;
    if (p.sigTrance && !opts.dot && !opts.sigEcho && !opts.chainEcho && !opts.sigPet && opts.source !== p.sigTrance.slot) this.sigFrenzyHit(e); // (1.69) Blood Frenzy: a blow landed
    if (p.afterimage) this.imageCut(e, dmg, opts);
    if (!opts.source) return;
    if (p.powder && opts.source === 'q' && !opts.dot) this.powderSpark(e.x, e.z, 1); // (2.83.0)
    if (p.spec === 'corsair' && opts.source === 'q' && !opts.sigEcho && !opts.chainEcho && !opts.dot && this.abilityUnlocked('q')) this.caskPlant(e, dmg);
  },
};
