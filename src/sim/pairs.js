// (2.15.2) Skill pairs: one per subclass, a skill that leaves a mark and another that does something new to what bears it.
//
// Ko Ko, 20 Dec 2026: "Cross-skill interactions like Tahm Kench's Q into R" (one per subclass, twelve). Follow-ups
// (sim/follows.js) answer what you pressed before and chain reactions (sim/chains.js) what kind of enemy you strike;
// both change numbers. A pair changes what the second skill DOES: Shield Bash throws a dented enemy into the others,
// Deep Freeze shatters a chilled one, Ley Lance arcs along a tether. The mark is drawn round the enemy in the
// subclass's colour while it lasts (`MARK` seconds), so you can see what is ready (P8).
//
// A pair: `from` and `to` are slots, with the skill's name there (a slot still holding the class's own skill, before
// the subclass's is learnt on the tree, pairs with nothing). What the `to` skill does to a marked enemy, once each (the
// mark is spent): more: that much harder;  crit: a sure crit;  stun: seconds;  launch: seconds in the air;  push: metres
// away from you (what it is thrown into is stunned `ram` seconds);  pull: to you;  slow: [by, seconds];  heal: a share
// of your health;  refund: [slot, share of its cooldown];  mana: share of the `to` skill's mana back. Once a cast, round
// the first marked enemy: burst: { share, radius };  leap: { share, most, reach };  echo: { share, delay } (struck again).
// Bosses, heavy enemies and dummies are never stunned, thrown or lifted: they take the damage only (P2: no % health).
import { PACE } from './pace.js';
import { on, M_PAIRS } from './menderpaths.js';
import { dHypot } from './dmath.js';
import { unliftable } from './juggle.js';

const dist = (ax, az, bx, bz) => dHypot(ax - bx, az - bz);

export const MARK = 6;

export const PAIRS = {
  // (2.15.4) Ko Ko: "berserker's a skill pull is too strong on cast, make it multiple small pulls from start to end". The
  // wound is not spent: every beat of the spin on it is harder and drags it a little nearer (`keep`, `drag` metres a beat)
  berserker: { from: ['z', 'Rend'], to: ['w', 'Whirlwind'], name: 'Tear Open', mark: 'Open Wound', colour: 0xff3b30, more: 0.3, keep: true, drag: 0.7, text: 'Rend leaves an Open Wound; every beat of Whirlwind on it is 30% harder and drags it a little nearer, so a wounded pack is gathered as you spin. Your blows on a wound may mend you.' },
  bulwark: { from: ['b1', 'Shield Toss'], to: ['z', 'Shield Bash'], name: 'Ram', mark: 'Staggered', colour: 0x7fb8ff, more: 0.5, stun: 1.4, push: 5, ram: 0.9, text: 'Shield Toss staggers what it strikes; Shield Bash on a staggered enemy throws it 5 m (50% harder, stunned 1.4 s), and whatever it is thrown into is stunned too.' },
  // (2.15.4) the Samurai's pair is Quiet Sheath and the wounds every cut leaves (Ko Ko: "i think the quiet sheath is already a
  // good enough skill pair which pairs with the marks"); Severance is gone
  sharpshooter: { from: ['x', 'Dragonline'], to: ['z', 'Flush'], name: 'Pinned', mark: 'Chained', colour: 0xffd24a, more: 0.6, stun: 1.5, refund: ['z', 0.5], text: 'Dragonline chains what it goes through; Flush over a chained enemy pins it (1.5 s, 60% harder) and comes back half its cooldown.' },
  windrunner: { from: ['b2', 'Crosswind'], to: ['z', 'Updraft'], name: 'Skyward', mark: 'Buffeted', colour: 0x8ff0e0, more: 0.4, launch: 1.1, leap: { share: 0.5, most: 2, reach: 6 }, text: 'Crosswind buffets what it strikes; Updraft under a buffeted enemy throws it higher (40% harder) and the gust carries on to the two nearest.' },
  grovekeeper: { from: ['z', 'Briar Wall'], to: ['b1', 'Heartwood'], name: 'Overgrowth', mark: 'Thorned', colour: 0x7ad65a, more: 0.5, stun: 1.6, burst: { share: 0.5, radius: 3.5 }, text: 'Briar Wall leaves thorns; Heartwood roots a thorned enemy fast (1.6 s, 50% harder) and the thorns burst into everything within 3.5 m.' },
  assassin: { from: ['z', 'Black Needle'], to: ['b3', "Death's Cross"], name: 'Venom Bloom', mark: 'Envenomed', colour: 0x9bff4a, more: 0.8, burst: { share: 0.5, radius: 3 }, text: "Black Needle envenoms; Death's Cross on an envenomed enemy is 80% harder and the venom bursts into everything within 3 m." },
  shadowdancer: { from: ['b1', 'Hanging Blades'], to: ['z', 'Twin Fangs'], name: 'Cut the Cord', mark: 'Hung Blade', colour: 0xb07cff, more: 0.3, slow: [0.5, 2], echo: { share: 0.7, delay: 0.3 }, text: 'Hanging Blades leaves a blade over what it strikes; Twin Fangs cuts the cord: it falls a moment later for 70% more, and they are slowed by half for 2 s.' },
  corsair: { from: ['b1', 'Coin Toss'], to: ['z', 'Powder Line'], name: 'Money to Burn', mark: 'Gilded', colour: 0xffc840, more: 0.6, stun: 0.8, refund: ['b1', 0.35], text: 'Coin Toss gilds everybody the coin rings off to; the fire of Powder Line burns a gilded enemy 60% harder, stuns it 0.8 s and takes a third off the coin\'s cooldown.' },
  pyromancer: { from: ['z', 'Fire Whirl'], to: ['b2', 'Backdraft'], name: 'Flashover', mark: 'Kindled', colour: 0xff6a20, more: 0.3, burst: { share: 0.8, radius: 4 }, text: 'Fire Whirl kindles what it reaches; Backdraft on a kindled enemy explodes: 80% of the blow to everything within 4 m.' },
  frostbinder: { from: ['z', 'Flash Freeze'], to: ['b1', 'Deep Freeze'], name: 'Chilled Through', mark: 'Chilled', colour: 0x9fd8ff, more: 0.5, stun: 1.8, burst: { share: 0.4, radius: 3 }, text: 'Flash Freeze chills what it reaches; Deep Freeze on a chilled enemy freezes it solid at once (1.8 s, 50% harder) and shards fly into everything within 3 m.' },
  leymage: { from: ['b2', 'Ley Tether'], to: ['z', 'Ley Well'], name: 'Ley Arc', mark: 'Tethered', colour: 0x60a0ff, more: 0.3, leap: { share: 0.6, most: 3, reach: 8 }, mana: 0.5, text: 'Ley Tether ties what it strikes; Ley Well under a tethered enemy arcs on to the three nearest (60% each) and gives back half its mana.' },
  ...on(M_PAIRS), // (the Mender: menderpaths.js, only while it is open)
};
export const PAIR_SPECS = Object.keys(PAIRS);

/** The pair a slot of a subclass opens ('from') or pays off ('to'), if that slot holds the pair's skill now. */
export function pairRole(spec, slot, kit) {
  const P = PAIRS[spec];
  if (!P || !slot || !kit || !kit[slot]) return null;
  const name = kit[slot].name || '';
  if (P.from[0] === slot && name.startsWith(P.from[1])) return 'from';
  if (P.to[0] === slot && name.startsWith(P.to[1])) return 'to';
  return null;
}

const usable = (opts) => opts && opts.source && !opts.pairEcho && !opts.dot && !opts.chainEcho && !opts.sigPet && !opts.basic;

export const pairMethods = {
  /** Before a hit is settled: the `to` skill on a marked enemy is harder (and may be a sure crit). */
  pairBefore(e, opts) {
    const p = this.player;
    if (!p || !p.spec || !usable(opts) || !(e.pairT > 0) || e.pairPid !== this.cur.pid) return 1;
    if (pairRole(p.spec, opts.source, this.kit) !== 'to') return 1;
    const P = PAIRS[p.spec];
    opts.pairGo = true;
    if (P.crit) opts.forceCrit = true;
    return 1 + (P.more || 0);
  },
  /** After a hit: the `from` skill marks; the `to` skill spends the mark and does its thing. */
  pairStruck(e, dmg, opts) {
    const p = this.player, spec = p && p.spec, P = spec && PAIRS[spec];
    if (!P || !usable(opts) || !(dmg > 0)) return;
    const pid = this.cur ? this.cur.pid : 0;
    if (opts.pairGo) {
      opts.pairGo = false;
      if (P.keep) { // (2.15.4) the Berserker's: every beat, a little
        if (!e.dead && !unliftable(e) && P.drag) {
          const dd = Math.max(0.01, dist(e.x, e.z, p.x, p.z)), go = Math.min(P.drag, Math.max(0, dd - (e.radius + 1)));
          e.x -= ((e.x - p.x) / dd) * go; e.z -= ((e.z - p.z) / dd) * go;
        }
        if (!(e.pairShown > this.time - 2.5)) { e.pairShown = this.time; this.emit('pair', { spec, name: P.name, id: e.id, x: e.x, z: e.z, colour: P.colour, soft: true }); }
        return;
      }
      e.pairT = 0;
      const boss = unliftable(e);
      if (!e.dead && !boss) {
        if (P.stun) this.stun(e, P.stun);
        if (P.launch && !(e.airT > 0)) this.launch(e, P.launch);
        if (P.slow) { e.slowT = Math.max(e.slowT || 0, P.slow[1]); e.slow = Math.max(e.slow || 0, P.slow[0]); }
        if (P.pull || P.push) {
          const dd = Math.max(0.01, dist(e.x, e.z, p.x, p.z));
          const gap = P.pull ? -Math.max(0, dd - (e.radius + 1.2)) : P.push; // (knockback slows at 9/s)
          e.kx = ((e.x - p.x) / dd) * gap * 9; e.kz = ((e.z - p.z) / dd) * gap * 9;
          if (P.ram) e.pairRam = { until: this.time + 0.7, stun: P.ram, hit: [] };
        }
      }
      if (P.heal && !p.dead) this.healPlayer(p.stats.maxHp * P.heal, true);
      if (P.refund && p.cd && p.cd[P.refund[0]] > 0 && !(p.pairRefundAt >= this.time - 0.2)) { p.pairRefundAt = this.time; this.cdShave(P.refund[0], p.cd[P.refund[0]] * P.refund[1]); }
      if (P.mana && !(p.pairManaAt >= this.time - 0.2) && this.kit[opts.source]) { p.pairManaAt = this.time; const cost = this.manaCost ? this.manaCost(opts.source) : this.kit[opts.source].mana || 0; p.mana = Math.min(p.stats.maxMana || p.mana, p.mana + cost * P.mana); }
      if ((P.burst || P.leap || P.echo) && !(p.pairOnceAt >= this.time - 0.15)) {
        p.pairOnceAt = this.time;
        this.delayed.push({ t: P.echo ? P.echo.delay : 0.1, kind: 'pair', spec, slot: opts.source, pid, id: e.id, x: e.x, z: e.z, dmg });
      }
      this.emit('pair', { spec, name: P.name, id: e.id, x: e.x, z: e.z, colour: P.colour, boss: boss || undefined });
      return;
    }
    if (pairRole(spec, opts.source, this.kit) === 'from' && !e.dead && !(p.level < PACE.pairs && this.paced && this.paced()) /* (2.111.1) */) {
      const fresh = !(e.pairT > 0 && e.pairPid === pid);
      e.pairT = MARK; e.pairPid = pid; e.pairK = PAIR_SPECS.indexOf(spec);
      if (fresh) this.emit('pairMark', { spec, mark: P.mark, id: e.id, x: e.x, z: e.z });
    }
  },
  /** The once-a-cast blow of a pair: a burst round the first enemy, a leap on to the nearest, or the same one again. */
  pairDelayed(d) {
    const P = PAIRS[d.spec];
    if (!P) return;
    const e = this.enemyById(d.id), x = e ? e.x : d.x, z = e ? e.z : d.z, live = (o) => !o.dead && o.state !== 'spawn';
    const opts = { source: d.slot, pairEcho: true, canCrit: false };
    let n = 0, to;
    if (P.echo && e && live(e)) { this.hitEnemy(e, d.dmg * P.echo.share, opts); n = 1; }
    if (P.burst) for (const o of this.enemies) { if (!live(o) || o.id === d.id || dist(o.x, o.z, x, z) > P.burst.radius + o.radius) continue; this.hitEnemy(o, d.dmg * P.burst.share, opts); n++; }
    if (P.leap) {
      const others = this.enemies.filter((o) => live(o) && o.id !== d.id && dist(o.x, o.z, x, z) <= P.leap.reach + o.radius).sort((a, b) => dist(a.x, a.z, x, z) - dist(b.x, b.z, x, z)).slice(0, P.leap.most);
      for (const o of others) { this.hitEnemy(o, d.dmg * P.leap.share, opts); if (P.launch && !o.dead && !unliftable(o) && !(o.airT > 0)) this.launch(o, P.launch * 0.6); n++; }
      to = others.map((o) => [o.x, o.z]);
    }
    this.emit('pair', { spec: d.spec, name: P.name, again: true, x, z, n, colour: P.colour, ...(P.burst ? { radius: P.burst.radius } : {}), ...(to ? { to } : {}) });
  },
  /** A thrown enemy (Ram): what it flies into is stunned. Run each step while any is in flight. */
  pairRams() {
    for (const e of this.enemies) {
      const R = e.pairRam;
      if (!R) continue;
      if (e.dead || this.time > R.until) { e.pairRam = null; continue; }
      for (const o of this.enemies) {
        if (o === e || o.dead || R.hit.includes(o.id) || unliftable(o) || dist(o.x, o.z, e.x, e.z) > e.radius + o.radius + 0.3) continue;
        R.hit.push(o.id); this.stun(o, R.stun);
        this.emit('pair', { spec: 'bulwark', name: 'Crash', again: true, x: o.x, z: o.z, n: 1, colour: PAIRS.bulwark.colour, radius: 1.5 });
      }
    }
  },
};
