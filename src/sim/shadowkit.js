// (2.42.0) The Shadowdancer remade: every step of hers leaves a shadow. Her line has always been "fights from two places at once", and it was one
// shadow, thrown every half minute and left behind by the fight; her dash left none, three of her skills had nothing to do with it, and Eclipse came
// once a minute. Now:
//   Nightstep, Pickpocket and Shadow Swap each leave a shadow where she stood; Cast Shadow puts one where she likes (and she may trade places with it);
//   three stand at once, the oldest going first;
//   every shadow throws with her Q and cuts with her Twin Fangs, as it has always thrown Hanging Blades and Moon Arc;
//   Eclipse calls them in: each rushes from where it stands through the enemy she names and is spent; with three, they meet in a burst.
// So she steps to make them, fights from all of them, and spends them.
import { dHypot, dAtan2, dCos, dSin } from './dmath.js';

const dist = (ax, az, bx, bz) => dHypot(ax - bx, az - bz);

export const DANCE = {
  most: 3, // shadows standing at once
  stay: 9, cast: 15, // seconds: one she stepped out of; one she threw
  fang: 0.5, // Twin Fangs from a shadow, of hers
  gap: 0.14, past: 2.5, width: 2.8, reach: 22, // Eclipse: between one shadow's rush and the next; how far through the enemy they go; how near a shadow must be to come
  each: 0.75, burst: 1.25, burstR: 4.5, hide: 0.7, // each shadow's cut and the burst of three, of the skill's damage; seconds nothing can touch her
};

export const shadowKitMethods = {
  /** Her shadows, oldest first (never the Umbral's own). */
  myShadows() { return this.shadows.filter((s) => s.pid === this.cur.pid && !String(s.src).startsWith('umbral')).sort((a, b) => a.id - b.id); },
  /** She has stepped away from (x, z): a shadow stays there. */
  stepShadow(x, z, facing, force = false) {
    const p = this.player;
    if (!force && (p.spec !== 'shadowdancer' || p.form || p.verdict)) return;
    p.stepN = ((p.stepN || 0) + 1) % 1000;
    this.addShadow('step' + p.stepN, x, z, facing);
    const s = this.shadows[this.shadows.length - 1];
    s.t = s.dur = DANCE.stay + Math.max(0, (this.mods.shadowDur || 6) - 6); // (the talents that lengthen them)
    this.trimShadows();
  },
  trimShadows() {
    const mine = this.myShadows();
    for (let i = 0; i < mine.length - DANCE.most; i++) { const id = mine[i].id; this.shadows = this.shadows.filter((s) => s.id !== id); }
  },
  /** Twin Fangs: every shadow cuts too, from where it stands toward where she aims. */
  shadowFangs(slot, dmg, x, z, range, width) {
    if (this.player.spec !== 'shadowdancer' || this.player.form || this.recasting) return;
    const lanes = [];
    for (const s of this.myShadows()) {
      let a = dAtan2(z - s.z, x - s.x);
      if (!Number.isFinite(a) || dist(x, z, s.x, s.z) < 0.4) a = s.facing || 0;
      s.facing = a; s.throwT = 0.25;
      for (const e of this.sigLaneFoes(s.x, s.z, a, range, width)) this.hitEnemy(e, dmg * DANCE.fang, { source: slot });
      lanes.push([Math.round(s.x * 100) / 100, Math.round(s.z * 100) / 100, Math.round(a * 1000) / 1000]);
    }
    if (lanes.length) this.emit('dancer', { k: 'fangs', slot, x: this.player.x, z: this.player.z, lanes, len: range, width });
  },
  /** Eclipse: every shadow within reach rushes through where she aims, one after another, and is gone. */
  castEclipse(slot, dmg, x, z, a, range) {
    const p = this.player, pid = this.cur.pid;
    let mine = this.myShadows();
    const t = this.enemyNear(x, z, 6, range + 2);
    const tx = t ? t.x : x, tz = t ? t.z : z;
    mine = mine.filter((s) => dist(s.x, s.z, tx, tz) <= DANCE.reach);
    if (!mine.length) { this.stepShadow(p.x, p.z, a, true); mine = this.myShadows().slice(-1); } // none standing: the one she is standing in goes
    p.hideT = Math.max(p.hideT || 0, DANCE.hide);
    const runs = mine.map((s, i) => {
      s.rush = true; s.t = Math.max(s.t, DANCE.gap * mine.length + 0.6);
      this.delayed.push({ t: 0.18 + i * DANCE.gap, kind: 'eclipseRun', id: s.id, slot, dmg, pid, eid: t ? t.id : null, x: tx, z: tz, i, of: mine.length });
      return [Math.round(s.x * 100) / 100, Math.round(s.z * 100) / 100];
    });
    this.emit('dancer', { k: 'eclipse', slot, x: p.x, z: p.z, tx, tz, runs, gap: DANCE.gap, wait: 0.18 });
  },
  /** One shadow's rush, and after the third the burst. */
  eclipseRun(d) {
    const s = this.shadows.find((o) => o.id === d.id), e = d.eid != null ? this.enemyById(d.eid) : null;
    if (e && !e.dead) { d.x = e.x; d.z = e.z; }
    if (s) {
      const a = dAtan2(d.z - s.z, d.x - s.x), dir = Number.isFinite(a) ? a : 0, len = dist(d.x, d.z, s.x, s.z) + DANCE.past;
      for (const o of this.sigLaneFoes(s.x, s.z, dir, len, DANCE.width)) this.hitEnemy(o, d.dmg * DANCE.each, { source: d.slot });
      this.emit('dancer', { k: 'run', slot: d.slot, x: s.x, z: s.z, dir, len, width: DANCE.width, i: d.i });
      this.shadows = this.shadows.filter((o) => o.id !== s.id);
    }
    if (d.i === d.of - 1 && d.of >= DANCE.most) this.delayed.push({ t: 0.2, kind: 'eclipseBurst', slot: d.slot, dmg: d.dmg, pid: d.pid, eid: d.eid, x: d.x, z: d.z });
  },
  eclipseBurst(d) {
    const e = d.eid != null ? this.enemyById(d.eid) : null;
    if (e && !e.dead) { d.x = e.x; d.z = e.z; }
    for (const o of this.enemies) {
      if (o.dead || o.state === 'spawn' || dist(o.x, o.z, d.x, d.z) > DANCE.burstR + o.radius) continue;
      this.hitEnemy(o, d.dmg * DANCE.burst, { source: d.slot, heavy: true });
      if (!o.dead && !o.def.boss && !o.def.dummy) this.stun(o, 0.8);
    }
    this.emit('dancer', { k: 'burst', slot: d.slot, x: d.x, z: d.z, r: DANCE.burstR });
  },
};
