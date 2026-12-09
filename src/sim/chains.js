// (1.55) Chain reactions.
//
// Ko Ko, 9 December 2026: "i am heavily invested in chain effect skills as it makes the combat experience so much more
// fun and interesting", and his own example: "when enemy has circling wyrm around them, hitting with another ability
// makes chain reaction, with bigger effects when the skill is deadeye".
//
// The grammar (docs/design/skills-6-chain-reactions.md; studied from games built on it): one skill of a kit leaves a
// PRIMER on an enemy (a wyrm circling it, a burn, a frost, a wound), and each OTHER skill of that kit, striking a primed
// enemy, sets off its own REACTION: a different one for every skill, so the order you press them in is a choice. A
// reaction is its own event with its own name on the screen. Rules that keep it honest:
//   - a reaction's damage is a share of the hit that set it off (it grows with the build, and never by itself);
//   - one reaction per enemy per skill each `icd` seconds (a skill that hits many times does not set off many);
//   - what a reaction strikes cannot set off another (no loops), and a wyrm's own bites set off nothing;
//   - the kit's biggest skill has the biggest reaction.
//
// This file holds the table and the rails; each subclass's reactions are added to REACTIONS as they are built. The
// Sharpshooter's are the first.
import { dHypot } from './dmath.js';

const dist = (ax, az, bx, bz) => dHypot(ax - bx, az - bz);

export const CHAIN = { icd: 1.0 };

/**
 * REACTIONS[subclass] = { primer: its name, when: how an enemy comes to be primed (for tooltips),
 *   by: { slot: { name, text (for the tooltip), ...numbers } } }
 */
export const REACTIONS = {
  sharpshooter: {
    primer: 'Circling Wyrm', primerSlot: 'b1', when: 'an enemy your wyrm is circling',
    by: {
      q: { name: 'Wyrmfire', share: 0.5, reach: 9, most: 3, text: 'the wyrm spits fire at up to 3 other enemies within 9 m, for 50% of the hit each.' },
      b2: { name: 'Dragonfall', share: 0.6, radius: 4, stun: 0.6, text: 'the wyrm dives with the arrow: everything within 4 m takes 60% of the hit and is stunned for 0.6 seconds.' },
      b3: { name: 'Wyrmbrand', marks: 2, more: 2, text: 'the wyrm brands it: 2 Wyrmmarks at once, and the wyrm stays 2 seconds longer.' },
      r: { name: "Wyrm's Roar", share: 0.7, radius: 6, brood: 4, text: 'the wyrm rides the shot and roars: everything within 6 m takes 70% of the hit, and each enemy it strikes gets a wyrm of its own for 4 seconds. The biggest of them.', big: true },
    },
  },
};

/** The reaction a skill sets off for this subclass, or null. */
export const reactionOf = (spec, slot) => (REACTIONS[spec] && REACTIONS[spec].by[slot]) || null;

export const chainMethods = {
  /** Is this enemy primed for this hero's kit (the hero whose turn it is)? Returns what primes it, or null. */
  chainPrimer(e, spec) {
    if (spec === 'sharpshooter') {
      const pid = this.cur.pid;
      for (const pr of this.projectiles) if (!pr.dead && pr.kind === 'sig' && pr.sig === 'hound' && pr.pid === pid && pr.targetId === e.id && dist(pr.x, pr.z, e.x, e.z) <= e.radius + 2.5) return pr; // the one it circles, once it is there
    }
    return null;
  },
  /** Every hit passes here (world.js hitEnemy): a skill striking a primed enemy sets off its reaction. */
  chainStruck(e, dmg, opts) {
    const p = this.player, spec = p && p.spec, R = spec && REACTIONS[spec];
    if (!R || !opts || opts.chainEcho || opts.dot || opts.sigPet || opts.basic || !(dmg > 0)) return;
    const rx = R.by[opts.source];
    if (!rx || !this.abilityUnlocked(opts.source)) return;
    const at = e.chainAt || (e.chainAt = {});
    if (at[opts.source] > this.time) return;
    const prime = this.chainPrimer(e, spec);
    if (!prime) return;
    at[opts.source] = this.time + CHAIN.icd;
    this.delayed.push({ t: 0.08, kind: 'chain', spec, slot: opts.source, pid: this.cur.pid, id: e.id, x: e.x, z: e.z, dmg, primeId: prime.id });
  },
  /** A reaction lands (a moment after the hit that set it off, so the two read as cause and effect). */
  chainDelayed(d) {
    const rx = reactionOf(d.spec, d.slot);
    if (!rx) return;
    const e = this.enemyById(d.id), x = e ? e.x : d.x, z = e ? e.z : d.z;
    const say = (extra = {}) => this.emit('chain', { spec: d.spec, slot: d.slot, name: rx.name, big: !!rx.big, x, z, ...extra });
    if (d.spec === 'sharpshooter') {
      const wyrm = this.projectiles.find((pr) => pr.id === d.primeId && !pr.dead);
      if (d.slot === 'q') {
        const others = this.enemies.filter((o) => !o.dead && o.state !== 'spawn' && o.id !== d.id && dist(o.x, o.z, x, z) <= rx.reach + o.radius).sort((a, b) => dist(a.x, a.z, x, z) - dist(b.x, b.z, x, z)).slice(0, rx.most);
        for (const o of others) this.hitEnemy(o, d.dmg * rx.share, { source: d.slot, chainEcho: true, canCrit: false });
        say({ to: others.map((o) => [o.x, o.z]) });
      } else if (d.slot === 'b2') {
        let n = 0;
        for (const o of this.enemies) { if (o.dead || o.state === 'spawn' || dist(o.x, o.z, x, z) > rx.radius + o.radius) continue; this.hitEnemy(o, d.dmg * rx.share, { source: d.slot, chainEcho: true, canCrit: false }); if (!o.dead && !o.def.boss) this.stun(o, rx.stun); n++; }
        say({ radius: rx.radius, n });
      } else if (d.slot === 'b3') {
        if (e && !e.dead) this.addWyrmmark(e, rx.marks);
        if (wyrm) wyrm.life += rx.more;
        say({});
      } else if (d.slot === 'r') {
        let n = 0;
        for (const o of this.enemies) {
          if (o.dead || o.state === 'spawn' || dist(o.x, o.z, x, z) > rx.radius + o.radius) continue;
          this.hitEnemy(o, d.dmg * rx.share, { source: d.slot, chainEcho: true, canCrit: false });
          n++;
          // a wyrm of its own for each (not the one already circled), biting as the first does, for a little while
          if (!o.dead && o.id !== d.id && wyrm && n <= 6) this.sigShot({ sig: 'hound', fx: 'wyrm', slot: wyrm.slot, dmg: wyrm.dmg * (rx.brood / (wyrm.n * 0.5)), x: o.x, z: o.z, px: o.x, pz: o.z, targetId: o.id, life: rx.brood, tick: 0.25, n: Math.round(rx.brood / 0.5), radius: wyrm.radius, brood: true, fixed: true });
        }
        say({ radius: rx.radius, n });
      }
    }
  },
};
