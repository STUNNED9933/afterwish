// (1.36) Signature skills: the subclass's own Z X C skills, each with a mechanic of its own instead of a shape made of
// lines and rings. Ko Ko, 9 December 2026: "now the skills are not unique enough. More variations in skills will be
// good, with different indicators (add details to indicators like league skills)", with examples to take ideas from
// and not to copy: a shot that flies in a crescent, a dash whose phantom follows it, an X that executes and can be
// cast again, a heal paid for in your own health, a kick that sends one enemy through the rest, blades that hang in
// the air and come back, a dive under the ground.
//
// A signature skill is a kit entry with `type: 'sig'` and `sig: <kind>` (data in SIG below; the skills themselves in
// sim/skillbook.js). `castSig` starts it; what flies is an ordinary projectile of kind 'sig' (so a server world sends
// it to everyone as it sends any shot; `fx` names its look) stepped by `stepSig`; what lands later is a delayed job
// (`sigDelayed`); a second press while `player.sigRe` stands is `sigRecast`. Every one emits `sig` events for the
// renderer (render/sigfx.js) and has its own aim indicator (ui/aim.js, `sigParts`).
import { RED } from './redwork.js';
import { RKEY } from './rkeys.js'; // (2.86.0)
import { GALE } from './galework.js'; // (2.87.0)
import { RIME } from './rimework.js'; // (2.89.0)
import { SW_SIGS } from './shieldwork.js';
import { WAR_SIGS } from './warwork.js'; // (2.92.0)
import { dAtan2, dCos, dSin, dHypot } from './dmath.js';
import { GATHER } from './gather.js'; // (2.106.0)
import { FORM } from './forms.js';
import { LEY } from './newkits.js';
import { DRAGON } from './dragonkit.js';
import { SIG2 } from './signature2.js';
import { unliftable } from './juggle.js';

const dist = (ax, az, bx, bz) => dHypot(ax - bx, az - bz);

// (1.42) Each signature skill obeys its kit's rule (docs/design/skills-4-league-study.md, section 4, rule 1: "It names
// its kit's rule"). What each feeds or spends, in one place:
export const BIND = {
  burnMine: 2, burnWheel: 1, burnBurst: 2, // Pyromancer: burns from each cinder, each beat of the wheel, its burst
  frostBrand: 1, frostTouch: 1, // Frostbinder: Hoarfrost from the brand itself and the wall's touch (their bursts already gave 2)
  wyrmEvery: 3, breathDelay: 0.25, // Sharpshooter: a Wyrmmark with every third bite; under Steady Breath, Skyfall lands at once and crits
  leyErupt: 1.3, // Ley Mage: Undertow (Ley Walk) breaks the ground a third wider and harder inside her Circle; Ley Tether builds Resonance per enemy bound
  spiritFast: 1.2, spiritMend: 0.05, giftMend: 0.3, // Grovekeeper: Heartwood quickens and mends her spirits; Sap Gift mends those near her
  shadowShare: 0.5, // Shadowdancer: his shadows throw the blades and the crescent too, at half strength
  openFor: 4, openExecute: 0.35, // Assassin: the phantom leaves what it passes Exposed; Death's Cross kills the Exposed from 35%
  bloodBack: 0.015, // Berserker: while Enraged (2.85.0; it was 3% below half health), 1.5% of his health back for every enemy a signature skill strikes
  taunt: 2, tauntCall: 3, // Bulwark: the shield and the call make them look at him
  galeLane: 2, galeTurn: 6, // Windrunner: Gale from every enemy his lane cuts, and from every shot his wind turns back
  luck: 3, // Corsair: a hook that catches or a chain that binds brings Loaded Dice back 3 seconds sooner
};

// (1.44) Flow: chains, cancels and recoil. `window`: how long a chain stays open after the first skill; `chainCd`: what
// is left of the second skill's cooldown; `cancel`: how much harder a skill hits when it cuts a heavy blow's recovery;
// `feint`: what is left of a heavy blow's cooldown when a dash calls it off in the wind-up.
const MOVERS = new Set(['dash', 'blink', 'blinkTo', 'leystep', 'grapple', 'iaidash']);
export const FLOW = { window: 3, cancel: 1.2, feint: 0.3, recoilDur: 0.22, steady: 1.12 }; // (2.56.0) steady: what Tempo came to in a real fight, on every skill now
// (1.51) The chain route through every kit (docs/design/skills-5-maple-combos.md): the mover into the first skill, the
// first skill into the book's first, the second into the book's second. From there the book's own chains go on.
export const BASE_LINKS = [['e', 'q'], ['q', 'b1'], ['w', 'b2']];
export const baseLinked = (from, to) => BASE_LINKS.some(([a, b]) => a === from && b === to);

export const SIG = {
  comet: RED.comet, // (2.81.0) sim/redwork.js
  crescent: { bow: 0.5, speed: 16, radius: 1.3, burst: 2.6, burstShare: 0.6 }, // a curved flight, a burst where it ends
  returning: { n: 5, arc: 1.5, reach: 9, speed: 18, hang: 0.7, radius: 0.9, out: 0.9, back: 1.3, each: 0.5 }, // out, hang, home; (1.74.34) each: one blade's share (all five up close: 2.5 times the old single cut)
  xmark: { delay: 0.55, len: 9, width: 1.7, execute: 0.25, boss: 1.5 }, // an X that executes; a kill readies it again
  phantom: { dash: 7, dur: 0.16, width: 1.6, after: 0.9, stun: 1, first: 0.45 }, // you dash; your phantom follows
  kick: { reach: 3.6, fly: 9, speed: 24, width: 2.2, stun: 1, through: 0.8, crash: 0.25 }, // one enemy sent flying; whatever it collides with is struck, and it is hurt again by each crash
  lifegift: { cost: 0.12, give: 2, reach: 12, radius: 5 }, // your health for an ally's; briars lash out round you
  // (1.56) Ko Ko: "laywalk should sink into the ground (actually change the model, like shadowdancer ulti), last longer,
  // pass through terrains, and can be recast early to pop out earlier": 3 seconds (it was 1.5), through anything solid
  leywalk: { dur: 3, radius: 4.8, speed: 1.6, // under the ground, untouchable and fast; again (or at the end): erupt
    // (2.34.0) Undertow. Ko Ko, 24 Dec 2026: "she should sink into another dimension while the skill is held, and come out
    // dealing massive damage". The Breach grows with the time spent under: from what it was (a tap) to `hi` times as
    // hard and `grow` times as wide after the full `dur`. Linear, so every length of hold is worth about what the casts
    // it replaced would have dealt to one enemy (she casts nothing while under: world.js cast), and far more to a crowd. `minUnder`:
    // the least time under before letting go of the key surfaces (a quick tap stays under, as it always did).
    // `hi` 6, by the ledger (test/ledger.test.mjs, an average player on a boss): with nothing cast from under, 6 leaves
    // her at 106% of the middle subclass (8 put her at 108%, and at 114% while she could still cast from under).
    hi: 6, grow: 1.5, minUnder: 0.25 },
  bounce: { speed: 34, hops: 3, hop: 8, fall: 0.8, radius: 0.9, back: 0.6 }, // a shield from foe to foe, then home, cutting what is in its way back
  wheel: { speed: 9, tick: 0.2, radius: 1.8, burst: 4, tickShare: 0.08, burstShare: 0.7 }, // rolls and burns; again: bursts
  sheathe: { dash: 8, dur: 0.14, width: 1.8, after: 0.75, first: 0.25 }, // a cut through; the wound opens as the blade is put away
  // (2.37.0) a twister: how far, how wide, how fast, a cut every tick (n: how many the damage is shared over), how fast it whirls what it has
  // (turns in radians a second, at `ring` m), how many it can lift, how long a heavy thing holds it, then the burst: its share, reach and fling
  lane: { len: 14, radius: 2.7, speed: 8.5, tick: 0.2, n: 9, turn: 7.5, ring: 1.5, most: 10, linger: 1.1, end: 0.35, burst: 3.6, fling: 3.5 },
  // (2.15.4) Ko Ko: "Skyfall could improve": it lands sooner, pins what is in its bullseye, and breaks into a rain of `rain`
  // arrows round it (`ring` m out, each `rainR` wide, `rainShare` of the blow), falling one after another
  skyfall: { delay: 0.8, radius: 4, eye: 1.3, eyeMult: 2, pin: 0.8, rain: 6, ring: 3.2, rainR: 1.7, rainShare: 0.35, rainGap: 0.07 },
  // (1.36.3) the second wave
  brand: { radius: 3.6, close: 0.4, lasts: 6, first: 0.45, slow: 0.4, slowDur: 2.5, burst: 3.2, burstShare: 0.9, freeze: 1.2 }, // a mark; your next hit on it shatters it
  plough: { width: 7, speed: 11, start: 1.5, depth: 1.2, touch: 0.45, end: 0.75, endDepth: 3.2, freeze: 1.5 }, // a wall that slides and carries what is before it
  hook: { speed: 32, radius: 0.85, pull: 34, stun: 0.9 }, // the first enemy caught is hauled to your feet (a boss hauls you)
  chain: { speed: 26, radius: 1.0, reach: 9.5, n: 7, lasts: 5, others: 0.5, share: 0.25, slow: 0.3, drag: 1 }, // enemies chained together share what they take
  // (1.39) the third wave
  gather: { delay: 0.45, radius: 6, pullTo: 1.4, speed: 30, stun: 0.8 }, // everything round a spot is drawn to its middle
  anchor: { radius: 2.2, first: 0.4, lasts: 4, width: 2, burst: 2.6, burstShare: 0.5 }, // a blade left in the ground; again: you are there, having cut all between
  hound: { tick: 0.5, radius: 3, speed: 22, seek: 5, leash: 26 }, // (28 Dec) her dragon's own numbers are in dragonkit.js; these are a brood wyrm's (Wyrm's Roar), and how near D's aim a spent wild one must be // a small wyrm circles whatever you struck last, biting all near it
  // (1.40) the fourth wave
  gyre: { radius: 5, lasts: 4.5, tick: 0.5, slow: 0.3 }, // a turning wind on the ground: enemy shots that enter it are sent back
  totem: { lasts: 8, tick: 1, radius: 6, heal: 0.025, root: 1.2 }, // a sapling: mends heroes near it, lashes enemies, roots each of them once
  mine: { n: 4, first: 3, gap: 3, arm: 0.6, trigger: 1.4, burst: 2.6, share: 0.6, chain: 3.6, fuse: 0.15, lasts: 8 }, // a row of cinders: one set off sets off the next
  tether: { seek: 5, reach: 9, speed: 30, stun: 1, alone: 1.5, meet: 0.35, burst: 3, burstShare: 0.5 }, // two enemies bound by a ley line and pulled into each other
};

/** Is (ex, ez) inside the lane that starts at (ox, oz), runs `len` along `dir` and is `width` across (plus `pad`)? */
export function inLane(ex, ez, ox, oz, cos, sin, len, width, pad = 0) {
  const rx = ex - ox, rz = ez - oz, along = rx * cos + rz * sin, across = -rx * sin + rz * cos;
  return along >= -pad && along <= len + pad && (across < 0 ? -across : across) <= width / 2 + pad;
}
/** A point `k` of the way along the curve from (sx,sz) to (ex,ez) bowed through (cx,cz). */
export function curveAt(s, k) {
  const u = 1 - k;
  return [u * u * s.sx + 2 * u * k * s.cx + k * k * s.ex, u * u * s.sz + 2 * u * k * s.cz + k * k * s.ez];
}

export const sigMethods = {
  // (1.42) each kit's rule, fed by its signature skills (only for the subclass whose rule it is)
  sigBlood(n = 1) { const p = this.player; if (p.spec === 'berserker' && p.bloodied && n > 0 && !p.dead) this.healPlayer(p.stats.maxHp * BIND.bloodBack * n, true); },
  sigTaunt(e, secs) { if (this.player.spec === 'bulwark' && e && !e.dead && !e.def.dummy) { e.tauntPid = this.cur.pid; e.tauntT = Math.max(e.tauntT || 0, secs); e.tauntVuln = this.mods.tauntVuln || 0; } },
  /** (2.87.0) how fast the Gale fills: a third faster with the 3rd Job's Second Wind. */
  galeRate() { return this.jobOn && this.jobOn() === 'windrunner' ? 1.33 : 1; },
  sigGale(n) { const p = this.player; if (p.spec !== 'windrunner' || p.form || !(n > 0) || (p.gale || 0) >= FORM.galeMax) return; p.gale = Math.min(FORM.galeMax, (p.gale || 0) + n * this.galeRate()); if (p.gale >= FORM.galeMax) this.emit('galeFull', { x: p.x, z: p.z }); },
  sigLuck() { const p = this.player; if (p.spec === 'corsair' && p.cd.w > 0) this.cdShave('w', BIND.luck); },
  sigIai() { const p = this.player; if (p.spec === 'samurai' && p.cd.q > 0) { p.cd.q = 0; this.emit('sig', { k: 'ready', slot: 'q', sig: 'sheathe', x: p.x, z: p.z }); } },
  /** Every living enemy in a lane; `skip` leaves one out. */
  sigLaneFoes(ox, oz, dir, len, width, skip = null) {
    const cos = dCos(dir), sin = dSin(dir), out = [];
    for (const e of this.enemies) if (e !== skip && !e.dead && e.state !== 'spawn' && inLane(e.x, e.z, ox, oz, cos, sin, len, width, e.radius)) out.push(e);
    return out;
  },
  sigRingFoes(x, z, r) {
    const out = [];
    for (const e of this.enemies) if (!e.dead && e.state !== 'spawn' && dist(e.x, e.z, x, z) <= r + e.radius) out.push(e);
    return out;
  },
  sigShot(o) {
    const p = this.player;
    const pr = { id: this.nextId++, owner: 'player', kind: 'sig', pid: this.cur.pid, x: p.x, z: p.z, px: p.x, pz: p.z, vx: 0, vz: 0, radius: 0.9, parryable: false, reflected: false, life: 12, dead: false, t: 0, hit: new Set(), ...o };
    this.projectiles.push(pr);
    return pr;
  },

  /** Cast a signature skill at (x, z): `a` the way to it, `dmg` its whole damage, `range` its reach. */
  castSig(slot, def, x, z, a, dmg, range) {
    const p = this.player, H = def.heavy, flow = this.sigFlowing || 0;
    this.sigFlowing = 0;
    if (H && !this.sigHeavyGo && flow !== 2) {
      // (1.44) a heavy blow: wound up first, where everyone can see it. (A chain skips this: `flow` 2.)
      p.sigHeavy = { phase: 'wind', slot, x, z, dmg, range, t: H.wind };
      p.castLock = H.wind + 0.05; p.facing = a; p.moveTarget = null;
      this.emit('sig', { k: 'wind', slot, sig: def.sig, x: p.x, z: p.z, dir: a, len: Math.min(range || 6, 9), secs: H.wind });
      return;
    }
    this.castSig1(slot, def, x, z, a, H ? dmg * H.mult : dmg, range);
    p.sigLink = { slot, until: this.time + FLOW.window }; // (1.44) what it chains into may follow at once
    if (H) { p.castLock = H.recover; p.sigHeavy = { phase: 'recover', slot, t: H.recover }; }
    if (def.recoil) this.sigRecoil(a, def.recoil, slot, def.sig);
  },
  /** (1.44) The blow throws the hero back the way they did not aim: aimed behind, it is a leap forward. */
  /**
   * (2.77.5) A step in with the blow: up to `metres`, and short of whoever is in front. Ko Ko, 28 Dec 2026: "the subclass version should be an upgrade of the base class ... the ones we should watch out for ...
   * are primiarly the mobility tools": a Warrior's Lunge carried him forward, and a Berserker's Rend and a Bulwark's Shield Bash, in its place, did not.
   */
  strideIn(a, metres, slot, width = 2) {
    const p = this.player, c = dCos(a), s = dSin(a); let far = metres; if (p.dead || p.dash || p.leap || p.rootT > 0 || p.sigWalk) return;
    for (const e of this.enemies) { if (e.dead || e.state === 'spawn' || e.ally) continue; const x = e.x - p.x, z = e.z - p.z, along = x * c + z * s; if (along < 0 || Math.abs(z * c - x * s) > width / 2 + e.radius) continue; far = Math.min(far, along - e.radius - p.radius - 0.4); }
    if (far < 0.4) return;
    const to = this.clampToArena(p.x + c * far, p.z + s * far, p.radius);
    p.dash = { t: 0, dur: Math.max(0.08, far / 30), sx: p.x, sz: p.z, ex: to.x, ez: to.z, hit: new Set(), dmg: 0, refunded: true, slot: 'recoil', width: 0, stride: true }; p.moveTarget = null;
  },
  sigRecoil(a, metres, slot, sig) {
    const p = this.player, to = this.clampToArena(p.x - dCos(a) * metres, p.z - dSin(a) * metres, p.radius);
    if (p.dead || p.sigWalk || dist(to.x, to.z, p.x, p.z) < 0.3) return;
    p.dash = { t: 0, dur: FLOW.recoilDur, sx: p.x, sz: p.z, ex: to.x, ez: to.z, hit: new Set(), dmg: 0, refunded: true, slot: 'recoil', width: 0 };
    p.moveTarget = null;
    this.emit('sig', { k: 'recoil', slot, sig, x: p.x, z: p.z, tx: to.x, tz: to.z });
  },
  /**
   * (1.44) May this press cut in? 1: it cuts a heavy blow's recovery short (and hits harder for it). 2: it is the next
   * link of a chain (no pause, no wind-up, and it comes back sooner). 0: neither. A dash or blink pressed in a
   * wind-up calls the blow off and returns most of its cooldown.
   */
  sigFlow(slot, def) {
    const p = this.player, H = p.sigHeavy;
    if (p.dead || p.cd[slot] > 0 || !this.abilityUnlocked(slot) || (H && H.slot === slot)) return 0;
    if (H && H.phase === 'wind') {
      if (slot !== 'e' && !MOVERS.has(def.type)) return 0; // committed: only the kit's own way out (its E) calls it off
      p.cd[H.slot] = this.abilityCooldown(H.slot) * FLOW.feint;
      p.sigHeavy = null; p.castLock = 0;
      this.emit('sig', { k: 'feint', slot: H.slot, sig: (this.kit[H.slot] || {}).sig, x: p.x, z: p.z });
      return 0;
    }
    let f = 0;
    if (p.sigLink && this.time <= p.sigLink.until && ((def.linkFrom && def.linkFrom.includes(p.sigLink.slot)) || baseLinked(p.sigLink.slot, slot))) f = 2;
    else if (H && H.phase === 'recover') f = 1;
    if (f) { p.castLock = 0; if (f === 2) p.sigLink = null; if (H) p.sigHeavy = null; }
    return f;
  },
  castSig1(slot, def, x, z, a, dmg, range) {
    const p = this.player, S = SIG[def.sig], cos = dCos(a), sin = dSin(a);
    const reach = Math.min(dist(x, z, p.x, p.z), range), ax = p.x + cos * reach, az = p.z + sin * reach; // the cursor's spot, no further than it reaches
    p.facing = a;
    p.castLock = def.lock ?? 0.16;
    const say = (k, o = {}) => this.emit('sig', { k, slot, sig: def.sig, x: p.x, z: p.z, dir: a, ...o });
    switch (def.sig) {
      case 'crescent': {
        // from you to where you aim, bowed out to one side (the side changes each time), cutting all it passes
        const len = Math.max(3, reach), ex = p.x + cos * len, ez = p.z + sin * len;
        const side = (p.sigSide = -(p.sigSide || -1));
        const cx = p.x + cos * len * 0.5 - sin * len * S.bow * side, cz = p.z + sin * len * 0.5 + cos * len * S.bow * side;
        this.sigShot({ sig: 'crescent', fx: 'moon', slot, dmg, sx: p.x, sz: p.z, cx, cz, ex, ez, dur: (len * (1 + S.bow * 0.6)) / S.speed, radius: S.radius });
        say('cast', { tx: ex, tz: ez, cx, cz });
        // (1.42) the Shadowdancer's shadows throw it too, bowed the other way, so the crescents cross on the target
        if (p.spec === 'shadowdancer') for (const sh of this.shadows) {
          if (sh.pid !== this.cur.pid) continue;
          const L2 = Math.max(3, dist(ex, ez, sh.x, sh.z)), a2 = dAtan2(ez - sh.z, ex - sh.x), c2 = dCos(a2), s2 = dSin(a2);
          const qx = sh.x + c2 * L2 * 0.5 + s2 * L2 * S.bow * side, qz = sh.z + s2 * L2 * 0.5 - c2 * L2 * S.bow * side;
          this.sigShot({ sig: 'crescent', fx: 'moon', slot, dmg: dmg * BIND.shadowShare, x: sh.x, z: sh.z, px: sh.x, pz: sh.z, sx: sh.x, sz: sh.z, cx: qx, cz: qz, ex, ez, dur: (L2 * (1 + S.bow * 0.6)) / S.speed, radius: S.radius });
        }
        break;
      }
      case 'returning': {
        // a fan of blades: out, a moment hanging in the air, then home to wherever you are
        // (1.74.34) Ko Ko: "i would like shadowdancer's hanging blade to be able to hit multiple times (each blade as one
        // damage instance), making it feel good to hit at very close range". Each blade cuts on its own now (its own
        // record of who it has cut, out and home), at S.each of the skill's damage: one blade far off, all five up close.
        for (let i = 0; i < S.n; i++) {
          const d = a + (i / (S.n - 1) - 0.5) * S.arc;
          this.sigShot({ sig: 'returning', fx: 'chakram', slot, haul: p.spec === 'shadowdancer', dmg: dmg * S.each, phase: 'out', ex: p.x + dCos(d) * S.reach, ez: p.z + dSin(d) * S.reach, hang: S.hang, hit: new Set(), hitBack: new Set(), radius: S.radius });
        }
        // (1.42) and each of his shadows throws a fan of its own (they come home to him)
        if (p.spec === 'shadowdancer') for (const sh of this.shadows) {
          if (sh.pid !== this.cur.pid) continue;
          // (a shadow's fan still cuts each enemy once, out and once home: with four or five shadows standing, blade by blade
          // would be twenty-five cuts each way)
          const o2 = new Set(), b2 = new Set(), a2 = dAtan2(az - sh.z, ax - sh.x);
          for (let i = 0; i < S.n; i++) { const d = (Number.isFinite(a2) ? a2 : a) + (i / (S.n - 1) - 0.5) * S.arc; this.sigShot({ sig: 'returning', fx: 'chakram', slot, haul: true, dmg: dmg * BIND.shadowShare, x: sh.x, z: sh.z, px: sh.x, pz: sh.z, phase: 'out', ex: sh.x + dCos(d) * S.reach, ez: sh.z + dSin(d) * S.reach, hang: S.hang, hit: o2, hitBack: b2, radius: S.radius }); }
        }
        say('cast');
        break;
      }
      case 'xmark':
        this.delayed.push({ t: S.delay, kind: 'sig', sig: 'xmark', slot, x: ax, z: az, a, dmg, pid: this.cur.pid });
        say('mark', { tx: ax, tz: az, delay: S.delay });
        break;
      case 'phantom':
      case 'sheathe': {
        if (def.sig === 'phantom' && p.spec === 'assassin') p.evadeT = Math.max(p.evadeT || 0, 0.45); // (2.16.8) There and Back: Slip (world.js SLIP)
        // a dash through them; then your phantom makes the same run (stunning), or the wound opens as the blade is put away
        const end = this.clampToArena(p.x + cos * S.dash, p.z + sin * S.dash, p.radius);
        const ids = this.sigLaneFoes(p.x, p.z, a, dist(end.x, end.z, p.x, p.z), S.width).map((e) => e.id);
        p.dash = { t: 0, dur: S.dur, sx: p.x, sz: p.z, ex: end.x, ez: end.z, hit: new Set(), dmg: dmg * S.first, refunded: true, slot, frost: 0, deflect: false, width: S.width, empower: null };
        p.moveTarget = null;
        this.delayed.push({ t: S.after, kind: 'sig', sig: def.sig, slot, sx: p.x, sz: p.z, ex: end.x, ez: end.z, a, dmg: dmg * (1 - S.first), ids, pid: this.cur.pid });
        if (p.spec === 'samurai') this.imageLeave(p, p.x, p.z, slot); // (1.67) Afterimage: a still image where the cut began
        say('cast', { tx: end.x, tz: end.z, after: S.after });
        break;
      }
      case 'kick': {
        const kd = dmg * (1 + this.debtPay(p)); // (1.67) Blood Debt: what the trance took makes this kick harder
        // the nearest enemy in front of you is kicked the way you aim; all it flies through are struck and thrown down
        let t = null, best = 1e9;
        for (const e of this.sigRingFoes(p.x, p.z, S.reach)) { const d = dist(e.x, e.z, ax, az); if (d < best) { best = d; t = e; } }
        const ox = t ? t.x : p.x + cos * 1.2, oz = t ? t.z : p.z + sin * 1.2;
        let flies = false;
        if (t) {
          this.hitEnemy(t, kd, { source: slot });
          if (!t.dead && !t.def.boss) {
            // (1.36.2) it truly flies: a body thrown down the lane, step by step (stepSigHero), striking whatever it
            // collides with on the way. Ko Ko: "Send off needs to actually send the enemy flying back and damaging
            // collided units along the way."
            flies = true;
            this.stun(t, S.stun + S.fly / S.speed);
            t.kx = t.kz = 0;
            (this.sigThrown = this.sigThrown || []).push({ id: t.id, pid: this.cur.pid, cos, sin, left: S.fly, dmg: kd, slot, hit: new Set([t.id]) });
          }
        }
        // a boss stands its ground (and with no one to kick, the blow itself goes down the lane): struck at once
        if (!flies) for (const e of this.sigLaneFoes(ox, oz, a, S.fly, S.width, t)) {
          this.hitEnemy(e, kd * S.through, { source: slot });
          if (!e.dead && !e.def.boss) this.stun(e, S.stun);
        }
        say('cast', { tx: ox, tz: oz, len: S.fly, id: t ? t.id : null, flies });
        break;
      }
      case 'lifegift': {
        // the briars round you lash out; and the ally nearest where you aim is given a share of your health, doubled
        for (const e of this.sigRingFoes(p.x, p.z, S.radius)) this.hitEnemy(e, dmg, { source: slot });
        for (const tr of this.turrets || []) if (tr.pid === this.cur.pid && dist(tr.x, tr.z, p.x, p.z) <= S.radius) tr.hp = Math.min(tr.maxHp, tr.hp + tr.maxHp * BIND.giftMend); // (1.42) the sap mends her spirits near her
        const me = this.cur;
        let ally = null, best = 1e9;
        for (const h of this.heroes) {
          if (h === me || h.player.dead || dist(h.player.x, h.player.z, p.x, p.z) > S.reach) continue;
          const d = dist(h.player.x, h.player.z, x, z);
          if (d < best) { best = d; ally = h; }
        }
        let given = 0;
        if (ally && p.hp > 2) {
          given = Math.min(p.hp - 1, Math.round(p.hp * S.cost));
          p.hp -= given;
          const hx = ally.player.x, hz = ally.player.z;
          this.use(ally); this.healPlayer(given * S.give, true); this.use(me);
          say('gift', { tx: hx, tz: hz, amount: Math.round(given * S.give), cost: given, radius: S.radius });
        } else say('cast', { radius: S.radius });
        break;
      }
      case 'leywalk':
        // under the ground: untouchable and fast for a moment; press again (or wait) and the ground breaks where you stand
        p.sigWalk = { slot, t: S.dur, dur: S.dur, dmg, radius: S.radius, at: this.time };
        p.hideT = Math.max(p.hideT || 0, S.dur);
        p.sigRe = { slot, until: this.time + S.dur + 0.05 };
        p.castLock = 0;
        say('sink', { dur: S.dur, radius: S.radius });
        break;
      case 'bounce':
        this.sigShot({ sig: 'bounce', fx: 'shield', slot, dmg, dmg0: dmg, vx: cos * S.speed, vz: sin * S.speed, left: range, hops: S.hops, radius: S.radius });
        say('cast');
        break;
      case 'wheel': {
        const pr = this.sigShot({ sig: 'wheel', fx: 'wheel', slot, dmg, vx: cos * S.speed, vz: sin * S.speed, left: range, tick: 0, radius: S.radius });
        p.sigRe = { slot, until: this.time + range / S.speed, id: pr.id };
        say('cast', { len: range });
        break;
      }
      case 'lane':
        this.sigShot({ sig: 'lane', fx: 'twister', slot, dmg, x: p.x + dCos(a) * 1.4, z: p.z + dSin(a) * 1.4, px: p.x, pz: p.z, a, radius: S.radius, left: Math.max(GALE.cross.least, Math.min(GALE.cross.most, dist(x, z, p.x, p.z) + GALE.cross.past)) - 1.4, linger: S.linger, life: 6, tick: 0, held: [], spin: 0 }); { const pr = this.projectiles[this.projectiles.length - 1]; pr.speed = pr.left / GALE.cross.secs; } // (2.87.0) Ko Ko: as far as he points, and as long about it near or far
        say('cast', { len: S.len, radius: S.radius });
        break;
      case 'skyfall': {
        // (1.42) under Steady Breath the arrow is already falling: it lands at once, and it crits (the breath is spent)
        const breath = p.spec === 'sharpshooter' && ((p.empowerT > 0 && p.empowerCrit) || (p.breathCrit && p.breathCrit.slot === slot && this.time < p.breathCrit.until)); // (2.15.4) the breath now spent on it as it was cast
        if (breath) { p.empowerT = 0; p.empowerCrit = false; }
        const wait = breath ? BIND.breathDelay : S.delay;
        this.delayed.push({ t: wait, kind: 'sig', sig: 'skyfall', slot, x: ax, z: az, a, dmg, pid: this.cur.pid, crit: breath });
        say('mark', { tx: ax, tz: az, delay: wait, radius: S.radius, eye: S.eye, breath });
        break;
      }
      case 'brand':
        // (1.45) icicles stand round the circle, then fly into each other: the rime lands when they meet
        this.delayed.push({ t: S.close, kind: 'sig', sig: 'brand', close: true, x: ax, z: az, dmg, slot, pid: this.cur.pid });
        say('mark', { tx: ax, tz: az, radius: S.radius, delay: S.close });
        break;
      case 'plough':
        this.sigShot({ sig: 'plough', fx: 'glacier', slot, dmg, x: p.x + cos * S.start, z: p.z + sin * S.start, px: p.x + cos * (S.start - 1), pz: p.z + sin * (S.start - 1), a, left: range, radius: S.width / 2 });
        say('cast', { len: range, width: S.width });
        break;
      case 'gather':
        this.delayed.push({ t: S.delay, kind: 'sig', sig: 'gather', slot, x: ax, z: az, dmg, pid: this.cur.pid });
        say('mark', { tx: ax, tz: az, delay: S.delay, radius: S.radius });
        break;
      case 'anchor':
        // the blade goes into the ground there (a small cut round it) and waits; a second press takes you to it
        for (const e of this.sigRingFoes(ax, az, S.radius)) this.hitEnemy(e, dmg * S.first, { source: slot });
        if (p.spec === 'samurai') this.drawIn(ax, az, GATHER.samurai.r, slot, { stop: 0.4 }); // (2.106.0) the ground leans toward the blade (sim/gather.js)
        p.sigRe = { slot, until: this.time + S.lasts, anchor: { x: ax, z: az }, dmg };
        say('mark', { tx: ax, tz: az, radius: S.radius, lasts: S.lasts });
        break;
      case 'hound': {
        // (28 Dec) her dragon goes down the line she aims, in fire (dragonkit.js); on a spent wild wyrm, it is the catch
        let t = null, best = S.seek;
        for (const e of this.enemies) { if (e.dead || e.state === 'spawn') continue; const d = dist(e.x, e.z, ax, az) - e.radius; if (d < best) { best = d; t = e; } }
        if (t && t.wyrmId && t.spentT > 0 && this.wyrmCatch(t)) { say('cast', { tx: t.x, tz: t.z }); break; } // (1.61) on a spent wild wyrm: the catch
        const fx = this.wyrmFx ? this.wyrmFx(p) : {};
        if ((p.hunger || 0) >= DRAGON.hunger.max && !p.form) { const G = DRAGON.great; p.hunger = 0; this.dragonSend(slot, dmg * G.fed, { x: p.x - cos * G.back, z: p.z - sin * G.back, a, len: G.len + G.back, width: G.width, speed: G.speed, loud: true }); break; } // (2.86.0) fed full: across the whole field
        this.dragonSend(slot, dmg, { x: p.x, z: p.z, a, len: DRAGON.strafe.len + (fx.far || 0), width: DRAGON.strafe.width, speed: DRAGON.strafe.speed });
        break;
      }
      case 'firepass': {
        // (28 Dec) Dragonsight's Q: full grown, it crosses the whole field through where she aims, from behind her
        const G = DRAGON.great;
        this.dragonSend(slot, dmg, { x: p.x - cos * G.back, z: p.z - sin * G.back, a, len: G.len + G.back, width: G.width, speed: G.speed, loud: true });
        if (def.kindle) p.kindle = { ...def.kindle };
        break;
      }
      case 'gyre':
      case 'totem':
        this.sigShot({ sig: def.sig, fx: def.sig === 'gyre' ? 'gyre' : 'sapling', slot, dmg, x: ax, z: az, px: ax, pz: az, life: S.lasts, tick: 0.25, n: Math.round(S.lasts / S.tick), radius: S.radius });
        say('cast', { tx: ax, tz: az, radius: S.radius, lasts: S.lasts });
        break;
      case 'mine': {
        // a row of cinders laid away from you; each arms a moment after the one before it
        const grp = this.nextId++;
        for (let i = 0; i < S.n; i++) {
          const d = S.first + i * S.gap, mx = p.x + cos * d, mz = p.z + sin * d;
          this.sigShot({ sig: 'mine', fx: 'ember', slot, dmg, x: mx, z: mz, px: mx, pz: mz, life: S.lasts, arm: S.arm + i * 0.08, grp, radius: S.trigger });
        }
        say('cast', { len: S.first + (S.n - 1) * S.gap });
        break;
      }
      case 'tether': {
        // the enemy nearest where you aim, and the one nearest to it: bound together and pulled into each other
        let A = null, best = S.seek;
        for (const e of this.enemies) { if (e.dead || e.state === 'spawn' || dist(e.x, e.z, p.x, p.z) > range + e.radius) continue; const d = dist(e.x, e.z, ax, az) - e.radius; if (d < best) { best = d; A = e; } }
        if (!A) { say('miss', { tx: ax, tz: az }); break; }
        let B = null; best = S.reach;
        for (const e of this.enemies) { if (e === A || e.dead || e.state === 'spawn') continue; const d = dist(e.x, e.z, A.x, A.z) - e.radius; if (d < best) { best = d; B = e; } }
        const a0 = { x: A.x, z: A.z }, b0 = B ? { x: B.x, z: B.z } : null;
        this.hitEnemy(A, dmg, { source: slot });
        if (B) this.hitEnemy(B, dmg, { source: slot });
        const fixed = (e) => e.def.boss || e.def.heavy || e.def.dummy;
        if (B && !A.dead && !B.dead) {
          // they meet in the middle (one that cannot be moved stays, and the other comes to it)
          const mx = fixed(A) ? A.x : fixed(B) ? B.x : (A.x + B.x) / 2, mz = fixed(A) ? A.z : fixed(B) ? B.z : (A.z + B.z) / 2;
          for (const e of [A, B]) {
            if (fixed(e)) continue;
            this.stun(e, S.stun + dist(e.x, e.z, mx, mz) / S.speed);
            e.kx = e.kz = 0;
            const o = e === A ? B : A;
            (this.sigPulled = this.sigPulled || []).push({ id: e.id, pid: this.cur.pid, slot, tx: mx, tz: mz, stop: fixed(o) ? o.radius + e.radius + 0.15 : 0.7 });
          }
          this.delayed.push({ t: S.meet, kind: 'sig', sig: 'tether', slot, x: mx, z: mz, dmg, pid: this.cur.pid });
        } else if (!A.dead && !fixed(A)) this.stun(A, S.alone); // nothing to bind it to: held where it stands
        say('cast', { tx: a0.x, tz: a0.z, bx: b0 ? b0.x : null, bz: b0 ? b0.z : null, pair: !!B });
        break;
      }
      case 'hook':
      case 'chain':
        this.sigShot({ sig: def.sig, fx: def.sig === 'hook' ? 'hook' : 'chainshot', slot, dmg, vx: cos * S.speed, vz: sin * S.speed, left: range, radius: S.radius });
        say('cast', { len: range });
        break;
      case 'rainsong': case 'redstring': case 'mantle':
      case 'whalesong': case 'spout': case 'whaleride': case 'deepcall': case 'bubble': case 'tide': case 'tight': case 'pin': case 'cradle': case 'backstitch': case 'patchwork': case 'ripper':
      case 'snatch': case 'sunflash': case 'sunwheel': case 'larksrise': case 'noon': this.castMenderPath(slot, def, x, z, a, dmg, range, ax, az, say); break; // sim/menderkit.js
      case 'lantern': case 'farbell': case 'kindly': case 'secondwind': case 'evensong': this.castMender(slot, def, x, z, a, dmg, range, ax, az, say); break; // sim/mender.js
      case 'tripline': this.castTripline(slot, def, x, z, a, dmg, range, say); break; // (2.7.1) the Archer's R (sim/archerkit.js)
      case 'rend': this.castRend(slot, def, x, z, a, dmg, say); break; // (2.81.0) sim/redwork.js
      case 'winds': this.castWinds(slot, x, z, a, dmg, say); break; // (2.87.0) sim/galework.js
      case 'slip': this.castSlip(slot, x, z, a, dmg, say); break;
      case 'elder': this.castElder(slot, x, z, a, dmg, say); break;
      case 'flush': this.castFlush(slot, x, z, a, dmg, say); break; // (2.86.0) sim/wyrmwork.js
      case 'dline': this.castLine(slot, x, z, a, dmg, say); break;
      case 'dback': this.castBack(slot, a, dmg, RKEY.dragon.secs, say); break;
      case 'wyrmfire': this.castWyrmfire(slot, x, z, a, dmg, say); break;
      case 'updraft': this.castUpdraft(slot, x, z, a, dmg, say); break; // (2.84.0) sim/skywork.js
      case 'home': this.castHome(slot, x, z, a, dmg, say); break;
      case 'briar': this.castBriar(slot, x, z, a, dmg, say); break;
      case 'pod': this.castPod(slot, x, z, a, dmg, say); break;
      case 'prism': this.castPrism(slot, x, z, a, dmg, say); break; // (2.83.0) sim/prismwork.js
      case 'well': this.castWell(slot, x, z, a, dmg, say); break; // (2.83.0) sim/wellwork.js
      case 'stars': this.castStars(slot, x, z, a, dmg, say); break; // (2.90.0) sim/starwork.js
      case 'upfall': this.castUp(slot, x, z, a, dmg, say); break;
      case 'wide': this.castWide(slot, a, dmg, say); break;
      case 'tie': this.castTie(slot, x, z, a, dmg, say); break;
      case 'flash': this.castFlash(slot, x, z, a, dmg, say); break; // (2.89.0) sim/rimework.js
      case 'forb': this.castForb(slot, x, z, a, dmg, say); break;
      case 'whirl': this.castWhirl(slot, x, z, a, dmg, say); break; // (2.88.0) sim/emberwork.js
      case 'torrent': this.castTorrent(slot, x, z, a, dmg, say); break;
      case 'volcano': this.castVolcano(slot, x, z, a, dmg, say); break;
      case 'snap': this.castSnap(slot, x, z, a, dmg, say); break;
      case 'blastjump': this.castBlastJump(slot, x, z, a, dmg, say); break;
      case 'powder': this.castPowder(slot, x, z, a, dmg, say); break; // (2.83.0) sim/powderwork.js
      case 'gun': this.castGun(slot, a, dmg, say, x, z); break;
      case 'coin': this.castCoin(slot, x, z, a, dmg, say); break;
      case 'scissor': this.castScissor(slot, x, z, a, dmg, say); break; // (2.82.0) sim/veilwork.js
      case 'pirouette': this.castSpin(slot, dmg, say); break;
      case 'needles': this.castNeedles(slot, x, z, a, dmg, say); break; // (2.82.0) sim/darkwork.js
      case 'hang': this.castHang(slot, x, z, a, dmg, say); break; // (2.82.0) sim/stillwork.js
      case 'moon': this.castMoon(slot, x, z, a, dmg, say); break;
      case 'comet': this.castComet(slot, def, x, z, a, dmg, range); break;
      case 'axe': this.castAxe(slot, x, z, a, dmg, say); break;
      case 'fault': case 'shield': case 'ice': case 'breath': case 'curtain': case 'orrery': this.castRKey(def.sig, slot, def, x, z, a, dmg, range, say); break; // (2.68.0) the R key, path by path (sim/rkeys.js)
      case 'pick': this.castPick(slot, def, x, z, a, dmg, range, say); break; // (2.10.0) the Rogue's R (sim/roguekit.js)
      case 'sigil': this.castSigil(slot, def, x, z, a, dmg, range, say); break; // (2.11.0) the Mage's S (sim/magekit.js)
      case 'swap': this.castSwap(slot, def, x, z, a, dmg, range, say); break; // (2.10.0) the Rogue's S
      case 'flail': this.castFlail(slot, def, x, z, a, dmg, range, say); break; // (2.9.0) the Warrior's S
      case 'bank': this.castBankShot(slot, def, x, z, a, dmg, range, say); break; // (2.7.1) the Archer's S
      default:
        if (def.sig === 'maw') { this.castMaw(slot, x, z, a, dmg, say); break; } // (2.93.0) sim/grovework.js
        if (WAR_SIGS.has(def.sig)) { this.castWarwork(slot, def, x, z, a, dmg, say); break; } // (2.92.0) sim/warwork.js
        if (SW_SIGS.has(def.sig)) { this.castShieldwork(slot, def, dmg, say); break; } // (2.80.0) sim/shieldwork.js
        if (SIG2[def.sig]) this.castSig2(slot, def, x, z, a, dmg, range, ax, az, say); // (1.43) sim/signature2.js
        break;
    }
  },

  /**
   * (1.36.3) An enemy carrying a signature mark was just hit for `dmg` (World.hitEnemy): a Rime Brand shatters at the
   * next hit that is not the brand's own; enemies chained together share what one of them takes. Both land as
   * delayed jobs, a moment later, so no hit is struck from inside another.
   */
  sigStruck(e, dmg, opts) {
    if (e.brandT > 0 && e.brand && !opts.noBrand && !opts.dot) {
      e.brandT = 0;
      this.delayed.push({ t: 0.06, kind: 'sig', sig: 'brand', slot: e.brand.slot, pid: e.brand.pid, id: e.id, x: e.x, z: e.z, dmg: e.brand.dmg });
    }
    if (e.linkT > 0 && !opts.sigEcho && !opts.chainEcho) { // (1.62) what a chain reaction strikes is not shared along the chain again
      const ids = [];
      for (const o of this.enemies) if (o !== e && !o.dead && o.linkT > 0 && o.linkG === e.linkG) ids.push(o.id);
      if (!ids.length) return;
      this.delayed.push({ t: 0, kind: 'sig', sig: 'chain', pid: this.cur.pid, ids, dmg: dmg * SIG.chain.share, dot: !!opts.dot });
      if (e.hp <= 0 && !e.def.dummy) { e.linkT = 0; this.delayed.push({ t: 0.05, kind: 'sig', sig: 'chain', drag: true, pid: this.cur.pid, ids, x: e.x, z: e.z }); } // one falls: the rest are dragged down
    }
  },
  /** An enemy on the hook: hauled to the feet of the one who threw it. */
  stepSigPulled(dt) {
    const S = SIG.hook, mine = this.cur.pid, p = this.player;
    for (const T of this.sigPulled) {
      if (T.pid !== mine || T.done) continue;
      const e = this.enemyById(T.id);
      if (!e || p.dead || (T.t = (T.t || 0) + dt) > 1.2) { T.done = true; continue; }
      // (1.39) to the hero's feet (the hook), or to a spot on the ground (Dawn's Call: `tx`, `tz`, `stop`)
      const spot = T.tx != null, gx = spot ? T.tx : p.x, gz = spot ? T.tz : p.z;
      const d = dist(e.x, e.z, gx, gz) || 1, go = Math.min(d - (spot ? T.stop : e.radius + p.radius + 0.7), (T.speed || (spot ? SIG.gather.speed : S.pull)) * dt);
      if (go <= 0.01) { T.done = true; if (!spot) this.emit('sig', { k: 'land', slot: T.slot, sig: 'hook', x: e.x, z: e.z }); continue; }
      e.x += ((gx - e.x) / d) * go; e.z += ((gz - e.z) / d) * go; e.kx = e.kz = 0;
    }
    this.sigPulled = this.sigPulled.filter((T) => !T.done);
  },

  /** A second press while the first is still at work (`player.sigRe`): the wheel bursts, the walker surfaces. */
  sigRecast(slot, x, z) {
    const p = this.player, re = p.sigRe;
    if (!re || re.slot !== slot || this.time > re.until) return false;
    if (re.spin) return this.pirouetteEnd(); // (2.82.0) sim/veilwork.js
    if (re.needles) return this.needlesOut(re); // (2.82.0) sim/darkwork.js
    if (re.moon) return this.moonOut(); // (2.82.0) sim/stillwork.js
    if (re.comet) return this.cometErupt(re);
    if (re.rend) return this.rendBack(); // (2.81.0) Rend: torn back
    if (re.snare) return this.triplineRecast(slot, x, z); // (2.7.1) Tripline: snapped back (sim/archerkit.js)
    if (re.farbell) return this.farbellGo(slot); // sim/mender.js
    if (re.cradle) return this.cradleClose(true); // sim/menderkit.js
    if (re.rk) return this.rkAgain(slot, x, z); // (2.68.0) the R key's second press (sim/rkeys.js)
    if (re.stolen) return this.pickThrow(slot, x, z); // (2.10.0) Pickpocket: the stolen blow thrown (sim/roguekit.js)
    if (re.sigil) return this.sigilNext(slot, x, z); // (2.11.0) Threefold Sigil: the next corner (sim/magekit.js)
    if (re.dagger) return this.swapNow(slot); // (2.10.0) Shadow Swap: places traded
    if (re.back) return this.swapHome(slot); // (2.13.2) Swap Back
    if (re.rip) return this.ripKnives(slot); // (2.13.2) Fan of Knives: ripped back
    if (re.flail) return this.flailThrow(x, z); // (2.9.0) Flail Swing: let go
    if (re.two) return this.sigRecast2(slot, re, x, z); // (1.43)
    if (p.sigWalk) { this.sigErupt(); return true; }
    if (re.anchor) {
      // to the waiting blade in one cut: everything between is struck, and the ground round the blade bursts
      const S = SIG.anchor, A = re.anchor, sx = p.x, sz = p.z, len = dist(A.x, A.z, sx, sz), a = dAtan2(A.z - sz, A.x - sx);
      p.sigRe = null;
      const seen = new Set();
      for (const e of this.sigLaneFoes(sx, sz, a, len, S.width)) { seen.add(e.id); this.hitEnemy(e, re.dmg, { source: slot }); }
      for (const e of this.sigRingFoes(A.x, A.z, S.burst)) this.hitEnemy(e, re.dmg * (seen.has(e.id) ? S.burstShare : 1), { source: slot });
      const to = this.clampToArena(A.x, A.z, p.radius);
      p.x = p.px = to.x; p.z = p.pz = to.z; p.facing = a; p.moveTarget = null; p.dash = null;
      if (seen.size) this.sigIai(); // (1.42) a cut that found someone readies Iai Slash
      if (p.spec === 'samurai') this.imageLeave(p, sx, sz, slot); // (2.15.4) Afterimage: where the cut to the blade began (Sheathed Cut, which left it, is gone)
      this.emit('sig', { k: 'strike', slot, sig: 'anchor', x: sx, z: sz, tx: to.x, tz: to.z, dir: a, radius: S.burst });
      return true;
    }
    const pr = re.id != null && this.projectiles.find((q) => q.id === re.id && !q.dead);
    p.sigRe = null;
    if (pr && pr.sig === 'wheel') { this.sigWheelBurst(pr, true); return true; }
    return false;
  },
  /** (2.34.0) The sink's key let go: surface now, if she has been under long enough to have meant to hold it. */
  sigSurface(slot) {
    const p = this.player, W = p.sigWalk;
    if (!W || (slot && slot !== W.slot) || (W.dur || SIG.leywalk.dur) - W.t < SIG.leywalk.minUnder) return false;
    this.sigErupt();
    return true;
  },
  sigErupt() {
    const p = this.player, W = p.sigWalk;
    if (!W) return;
    p.sigWalk = null; p.sigRe = null;
    p.hideT = Math.min(p.hideT || 0, 0.05);
    this.pushOut(p, p.radius); // (1.56) up out of whatever it passed under
    const ley = p.spec === 'leymage' && p.inLey ? BIND.leyErupt : 1; // (1.42) surfacing inside her Circle: a third wider and harder
    // (2.34.0) follow-ups count from the Breach, not from the sinking: its own ("the walk under a tether") still holds when
    // she comes up, however long she stayed, and what follows it ("the Cataclysm called as you surface") has its
    // whole window from here (both ran out during a full three seconds under)
    { const f = p.fus && p.fus[W.slot]; if (f && W.at != null && f.until >= W.at) f.until = Math.max(f.until, this.time + 0.1);
      if (p.fuPrev && p.fuPrev.slot === W.slot) p.fuPrev.at = this.time; }
    // (2.34.0) the longer under, the bigger the Breach (0 at a tap, 1 after the whole time)
    const S = SIG.leywalk, k = Math.max(0, Math.min(1, ((W.dur || S.dur) - Math.max(0, W.t)) / (W.dur || S.dur)));
    const hard = 1 + (S.hi - 1) * k, wide = 1 + (S.grow - 1) * k;
    for (const e of this.sigRingFoes(p.x, p.z, W.radius * wide * ley)) this.hitEnemy(e, W.dmg * hard * ley, { source: W.slot });
    this.emit('sig', { k: 'erupt', slot: W.slot, sig: 'leywalk', x: p.x, z: p.z, radius: W.radius * wide * ley, ley: ley > 1, power: k });
  },
  sigWheelBurst(pr, early) {
    const S = SIG.wheel, B = this.sunSize(pr), R = S.burst + B.r; // (2.88.0) wider and harder for each it took along
    pr.dead = true;
    for (const e of this.sigRingFoes(pr.x, pr.z, R)) { this.hitEnemy(e, pr.dmg * S.burstShare * B.k, { source: pr.slot, heavy: true }); if (!e.dead) { this.addBurn(e, BIND.burnBurst); this.launch(e, 1); } }
    this.emit('sig', { k: 'burst', slot: pr.slot, sig: 'wheel', x: pr.x, z: pr.z, radius: R, early: !!early, n: (pr.took || []).length });
    const p = this.player;
    if (p.sigRe && p.sigRe.id === pr.id) p.sigRe = null;
  },
  /** A kicked enemy in flight: it moves down its lane; every enemy it collides with is struck and thrown down, and the crash hurts the one flying too. */
  stepSigThrown(dt) {
    const S = SIG.kick, mine = this.cur.pid;
    for (const T of this.sigThrown) {
      if (T.pid !== mine || T.done) continue;
      const e = this.enemyById(T.id);
      if (!e || e.dead) { T.done = true; continue; }
      const go = Math.min(T.left, S.speed * dt);
      const to = this.clampToArena(e.x + T.cos * go, e.z + T.sin * go, e.radius);
      const moved = dist(to.x, to.z, e.x, e.z);
      e.x = to.x; e.z = to.z;
      T.left -= go;
      for (const o of this.enemies) {
        if (o === e || o.dead || o.state === 'spawn' || T.hit.has(o.id) || dist(o.x, o.z, e.x, e.z) > o.radius + e.radius + 0.35) continue;
        T.hit.add(o.id);
        this.hitEnemy(o, T.dmg * S.through, { source: T.slot });
        if (!o.dead && !o.def.boss) this.stun(o, S.stun);
        if (!e.dead) this.hitEnemy(e, T.dmg * S.crash, { source: T.slot });
        this.sigBlood(1); // (1.42) Bloodied, he drinks from every crash
        this.emit('sig', { k: 'crash', slot: T.slot, sig: 'kick', x: o.x, z: o.z });
      }
      if (T.left <= 0.01 || moved < go * 0.5) {
        T.done = true; this.emit('sig', { k: 'land', slot: T.slot, sig: 'kick', x: e.x, z: e.z, wall: moved < go * 0.5 });
        if (T.crash && this.flailCrash) this.flailCrash(e, T); // (2.13.0) Flail Swing's Crash Landing (sim/warriorkit.js)
      } // (it stops at the end of its flight, or against a wall)
    }
    this.sigThrown = this.sigThrown.filter((T) => !T.done);
  },
  /** Each step, for the hero: the walk under the ground runs out. */
  stepSigHero(p, dt) {
    if (p.halo > 0 || p.grace > 0) this.menderTick(dt); // sim/mender.js
    if (this.cls === 'mender' || p.bubble || p.rain || p.mantle || p.redT > 0) this.menderPathTick(dt); // sim/menderkit.js
    if (this.sigThrown && this.sigThrown.length) this.stepSigThrown(dt);
    if (this.sigPulled && this.sigPulled.length) this.stepSigPulled(dt);
    if (p.sigWalk && (p.dead || (p.sigWalk.t -= dt) <= 0)) { if (p.dead) { p.sigWalk = null; p.sigRe = null; } else this.sigErupt(); }
    if (p.sigRe && this.time > p.sigRe.until) p.sigRe = null;
    this.stepSigHero2(p, dt); // (1.43)
  },

  /** What lands later: the X, the phantom's run, the sheathed blade's wound, the arrow from the sky. */
  sigDelayed(d) {
    if (SIG2[d.sig]) return this.sigDelayed2(d); // (1.43)
    const S = SIG[d.sig], p = this.player;
    if (d.sig === 'xmark') {
      const seen = new Set();
      let kills = 0;
      for (const turn of [Math.PI / 4, -Math.PI / 4]) {
        const dir = d.a + turn, cos = dCos(dir), sin = dSin(dir);
        for (const e of this.sigLaneFoes(d.x - cos * S.len / 2, d.z - sin * S.len / 2, dir, S.len, S.width)) {
          if (seen.has(e.id)) continue;
          seen.add(e.id);
          const open = p && p.spec === 'assassin' && e.exposedT > 0 && e.exposedPid === this.cur.pid; // (1.42) an Exposed enemy dies to it from higher
          const low = e.hp <= e.maxHp * (open ? BIND.openExecute : S.execute);
          this.hitEnemy(e, low && e.def.boss ? d.dmg * S.boss : d.dmg, { source: d.slot });
          // (2.38.0) the kill itself, whatever the kit's own factor (it was a blow of four times what was left, which the ledger could weaken below a kill)
          if (low && !e.def.boss && !e.dead) this.hitEnemy(e, Math.max(1, e.hp + (e.shield || 0)), { source: d.slot, raw: true, canCrit: false, execute: true });
          if (e.dead) kills++;
        }
      }
      if (kills > 0 && p && !p.dead) p.cd[d.slot] = 0; // a kill readies it again
      this.emit('sig', { k: 'strike', slot: d.slot, sig: 'xmark', x: d.x, z: d.z, dir: d.a, len: S.len, width: S.width, kills });
    } else if (d.sig === 'phantom' || d.sig === 'sheathe') {
      let n = 0;
      if (d.sig === 'phantom') {
        // (1.41.1) the phantom comes to HIM, wherever he has gone since, not to where the dash ended (Ko Ko: "assassin's
        // there and back should return to him not where his dash ends"): everything between its start and him is cut
        if (p && !p.dead) { d.ex = p.x; d.ez = p.z; d.a = dAtan2(p.z - d.sz, p.x - d.sx); }
        for (const e of this.sigLaneFoes(d.sx, d.sz, d.a, dist(d.ex, d.ez, d.sx, d.sz), S.width)) { this.hitEnemy(e, d.dmg, { source: d.slot }); if (!e.dead && !e.def.boss) this.stun(e, S.stun); if (!e.dead && p && p.spec === 'assassin') { e.exposedT = Math.max(e.exposedT || 0, BIND.openFor); e.exposedPid = this.cur.pid; } n++; } // (1.42) what the phantom passes is Exposed: an Opening
      } else {
        for (const id of d.ids) { const e = this.enemyById(id); if (e && !e.dead) { this.hitEnemy(e, d.dmg, { source: d.slot }); this.emit('sig', { k: 'wound', slot: d.slot, sig: 'sheathe', x: e.x, z: e.z, id: e.id }); n++; } }
      }
      if (d.sig === 'sheathe' && n > 0) this.sigIai(); // (1.42) the blade home and a wound opened: Iai Slash is ready again
      this.emit('sig', { k: 'after', slot: d.slot, sig: d.sig, x: d.sx, z: d.sz, tx: d.ex, tz: d.ez, dir: d.a, n });
    } else if (d.sig === 'skyfall') {
      if (d.rain != null) { // one of the rain's arrows
        for (const e of this.sigRingFoes(d.x, d.z, S.rainR)) this.hitEnemy(e, d.dmg * S.rainShare, { source: d.slot });
        this.emit('sig', { k: 'rain', slot: d.slot, sig: 'skyfall', x: d.x, z: d.z, radius: S.rainR });
        return;
      }
      for (const e of this.sigRingFoes(d.x, d.z, S.radius)) {
        const eye = dist(e.x, e.z, d.x, d.z) <= S.eye + e.radius;
        this.hitEnemy(e, d.dmg * (eye ? S.eyeMult : 1), { source: d.slot, ...(d.crit ? { forceCrit: true } : {}) });
        if (eye && !e.dead && !e.def.boss && !e.def.dummy) this.stun(e, S.pin); // pinned where it stood
      }
      this.emit('sig', { k: 'land', slot: d.slot, sig: 'skyfall', x: d.x, z: d.z, radius: S.radius, eye: S.eye });
      for (let i = 0; i < S.rain; i++) {
        const t = d.a + (i * Math.PI * 2) / S.rain;
        this.delayed.push({ t: 0.12 + i * S.rainGap, kind: 'sig', sig: 'skyfall', slot: d.slot, x: Math.round((d.x + dCos(t) * S.ring) * 100) / 100, z: Math.round((d.z + dSin(t) * S.ring) * 100) / 100, dmg: d.dmg, pid: d.pid, rain: i });
      }
    } else if (d.sig === 'brand') {
      if (d.close) {
        // (2.89.0) jaws of ice: what they shut on is struck, and frozen (it was a brand, which the next hit set off)
        this.drawIn(d.x, d.z, GATHER.frostbinder.r, d.slot); // (2.106.0) they open wider than they bite (sim/gather.js)
        let n = 0; for (const e of this.sigRingFoes(d.x, d.z, S.radius)) { this.hitEnemy(e, d.dmg * RIME.jaw.share, { source: d.slot, heavy: true }); if (e.dead) continue; this.addFrost(e, 3); this.iceBlock(e, RIME.jaw.freeze, d.slot); n++; }
        this.emit('sig', { k: 'close', slot: d.slot, sig: 'brand', x: d.x, z: d.z, radius: S.radius, n });
        return;
      }
      // the brand shatters where its bearer stands now: a burst of ice, and everything in it frozen
      const b = this.enemyById(d.id), x = b ? b.x : d.x, z = b ? b.z : d.z;
      let n = 0;
      for (const e of this.sigRingFoes(x, z, S.burst)) {
        this.hitEnemy(e, d.dmg * S.burstShare, { source: d.slot, noBrand: true });
        if (e.dead) continue;
        if (!e.def.boss) this.stun(e, S.freeze);
        this.addFrost(e, 2);
        n++;
      }
      this.emit('sig', { k: 'burst', slot: d.slot, sig: 'brand', x, z, radius: S.burst, n });
    } else if (d.sig === 'tether') {
      for (const e of this.sigRingFoes(d.x, d.z, S.burst)) this.hitEnemy(e, d.dmg * S.burstShare, { source: d.slot });
      this.emit('sig', { k: 'meet', slot: d.slot, sig: 'tether', x: d.x, z: d.z, radius: S.burst });
    } else if (d.sig === 'gather') {
      // everything round the spot is struck and drawn to its middle (a boss is struck and stands)
      let n = 0;
      for (const e of this.sigRingFoes(d.x, d.z, S.radius)) {
        this.hitEnemy(e, d.dmg, { source: d.slot });
        this.sigTaunt(e, BIND.tauntCall); // (1.42) the call is his: what it gathers looks at him (a boss too)
        if (e.dead || e.def.boss || e.def.heavy || e.def.dummy) continue;
        this.stun(e, S.stun + dist(e.x, e.z, d.x, d.z) / S.speed);
        e.kx = e.kz = 0;
        (this.sigPulled = this.sigPulled || []).push({ id: e.id, pid: this.cur.pid, slot: d.slot, tx: d.x, tz: d.z, stop: S.pullTo * (0.5 + (n % 3) * 0.3) });
        n++;
      }
      this.emit('sig', { k: 'pull', slot: d.slot, sig: 'gather', x: d.x, z: d.z, radius: S.radius, n });
    } else if (d.sig === 'chain') {
      for (const id of d.ids) {
        const o = this.enemyById(id);
        if (!o) continue;
        if (d.drag) { if (!o.def.boss) this.stun(o, S.drag); } else this.hitEnemy(o, d.dmg, { source: 'link', raw: true, canCrit: false, sigEcho: true, noBrand: true, dot: d.dot });
      }
      if (d.drag) this.emit('sig', { k: 'drag', sig: 'chain', x: d.x, z: d.z, ids: d.ids });
    }
  },

  /** One step of something a signature skill put in the air (or on the ground). */
  stepSig(pr, dt) {
    if (SIG2[pr.sig]) return this.stepSig2(pr, dt); // (1.43)
    if (pr.sig === 'lantern' || pr.sig === 'evensong') return this.stepMenderShot(pr, dt); // sim/mender.js
    if (pr.sig === 'deepcall' || pr.sig === 'tide' || pr.sig === 'pin') return this.stepMenderPath(pr, dt); // sim/menderkit.js
    const S = SIG[pr.sig];
    pr.px = pr.x; pr.pz = pr.z;
    pr.t += dt;
    const strike = (set, dmg) => {
      for (const e of this.enemies) {
        if (e.dead || e.state === 'spawn' || set.has(e.id) || dist(e.x, e.z, pr.x, pr.z) > pr.radius + e.radius) continue;
        set.add(e.id);
        this.hitEnemy(e, dmg, { source: pr.slot });
      }
    };
    if (pr.sig === 'crescent') {
      const k = Math.min(1, pr.t / pr.dur);
      [pr.x, pr.z] = curveAt(pr, k);
      strike(pr.hit, pr.dmg);
      if (k >= 1) {
        pr.dead = true;
        for (const e of this.sigRingFoes(pr.x, pr.z, S.burst)) this.hitEnemy(e, pr.dmg * S.burstShare, { source: pr.slot });
        this.emit('sig', { k: 'burst', slot: pr.slot, sig: 'crescent', x: pr.x, z: pr.z, radius: S.burst });
      }
    } else if (pr.sig === 'returning') {
      if (pr.phase === 'out') {
        const d = dist(pr.ex, pr.ez, pr.x, pr.z), go = S.speed * dt;
        if (d <= go) { pr.x = pr.ex; pr.z = pr.ez; pr.phase = 'hang'; } else { pr.x += ((pr.ex - pr.x) / d) * go; pr.z += ((pr.ez - pr.z) / d) * go; }
        strike(pr.hit, pr.dmg * S.out);
      } else if (pr.phase === 'hang') {
        if ((pr.hang -= dt) <= 0) pr.phase = 'back';
      } else {
        const h = this.heroByPid(pr.pid), hp = h ? h.player : this.player;
        const d = dist(hp.x, hp.z, pr.x, pr.z), go = S.speed * 1.2 * dt;
        if (d <= Math.max(0.8, go)) pr.dead = true; else { const dx = ((hp.x - pr.x) / d) * go, dz = ((hp.z - pr.z) / d) * go; if (pr.haul) this.bladeHaul(pr, hp, dx, dz); pr.x += dx; pr.z += dz; } // (2.106.0) sim/gather.js: they come home with what they cut
        strike(pr.hitBack, pr.dmg * S.back);
      }
    } else if (pr.sig === 'bounce') {
      if (pr.home) {
        const h = this.heroByPid(pr.pid), hp = h ? h.player : this.player;
        const d = dist(hp.x, hp.z, pr.x, pr.z), go = S.speed * 1.2 * dt;
        if (d <= Math.max(0.9, go)) { pr.dead = true; this.emit('sig', { k: 'catch', slot: pr.slot, sig: 'bounce', x: hp.x, z: hp.z }); } else { pr.x += ((hp.x - pr.x) / d) * go; pr.z += ((hp.z - pr.z) / d) * go; }
        // (1.36.1) and whatever stands in its way home is struck again (Ko Ko: "needs to deal damage to enemies it hit
        // on its way back (that's the point of the returning)"): everyone once, those it struck going out included
        if (!pr.hitBack) pr.hitBack = new Set();
        if (!pr.dead) strike(pr.hitBack, pr.dmg0 * S.back);
        return;
      }
      const t = pr.targetId != null ? this.enemyById(pr.targetId) : null;
      if (pr.targetId != null && (!t || t.dead)) pr.targetId = null;
      if (t && !t.dead) { const d = dist(t.x, t.z, pr.x, pr.z) || 1; pr.vx = ((t.x - pr.x) / d) * S.speed; pr.vz = ((t.z - pr.z) / d) * S.speed; }
      pr.x += pr.vx * dt; pr.z += pr.vz * dt;
      pr.left -= S.speed * dt;
      let struck = null;
      for (const e of this.enemies) { if (e.dead || e.state === 'spawn' || pr.hit.has(e.id) || dist(e.x, e.z, pr.x, pr.z) > pr.radius + e.radius) continue; struck = e; break; }
      if (struck) {
        pr.hit.add(struck.id);
        this.hitEnemy(struck, pr.dmg, { source: pr.slot });
        this.sigTaunt(struck, BIND.taunt); // (1.42) whatever his shield strikes looks at him
        this.emit('sig', { k: 'hop', slot: pr.slot, sig: 'bounce', x: struck.x, z: struck.z });
        pr.dmg *= S.fall;
        let next = null, best = S.hop;
        if (pr.hops > 0) for (const e of this.enemies) { if (e.dead || e.state === 'spawn' || pr.hit.has(e.id)) continue; const d = dist(e.x, e.z, struck.x, struck.z); if (d <= best) { best = d; next = e; } }
        pr.hops--;
        if (next) { pr.targetId = next.id; pr.left = S.hop + 2; } else pr.home = true;
      } else if (pr.left <= 0) pr.home = true;
    } else if (pr.sig === 'wheel') {
      pr.x += pr.vx * dt; pr.z += pr.vz * dt;
      pr.left -= S.speed * dt;
      this.sunTake(pr); // (2.88.0) sim/emberwork.js
      if ((pr.tick -= dt) <= 0) { pr.tick = S.tick; for (const e of this.sigRingFoes(pr.x, pr.z, pr.radius)) { this.hitEnemy(e, pr.dmg * S.tickShare, { source: pr.slot }); if (!e.dead) this.addBurn(e, BIND.burnWheel); } } // (1.42) what it rolls over burns
      if (pr.left <= 0) this.sigWheelBurst(pr, false);
    } else if (pr.sig === 'lane') {
      const cos = dCos(pr.a), sin = dSin(pr.a), near = this.sigRingFoes(pr.x, pr.z, S.radius);
      // a boss, or anything else it cannot lift, in its middle: it stays on it for a moment, then goes on
      if (pr.linger > 0 && near.some((e) => unliftable(e) && !e.wyrmId && dist(e.x, e.z, pr.x, pr.z) <= S.radius * 0.55 + e.radius)) pr.linger -= dt;
      else { const go = Math.min(pr.left, (pr.speed || S.speed) * dt); pr.x += cos * go; pr.z += sin * go; pr.left -= go; }
      pr.spin += S.turn * dt;
      for (const e of near) if (!pr.held.includes(e.id) && pr.held.length < S.most && !unliftable(e)) { pr.held.push(e.id); this.stun(e, 0.3); this.emit('sig', { k: 'grab', slot: pr.slot, sig: 'lane', x: e.x, z: e.z }); }
      // what it has goes round with it, in the air
      pr.held.forEach((id, i) => {
        const e = this.enemyById(id); if (!e || e.dead) return;
        const t = pr.spin + (i * 2.4), r = S.ring * (0.75 + 0.25 * ((i * 7) % 3) / 2), to = this.clampToArena(pr.x + dCos(t) * r, pr.z + dSin(t) * r, e.radius), k = Math.min(1, dt * 14);
        e.x += (to.x - e.x) * k; e.z += (to.z - e.z) * k; e.kx = e.kz = 0;
        e.airT = Math.max(e.airT || 0, 0.25); e.stunT = Math.max(e.stunT || 0, 0.25);
      });
      if ((pr.tick -= dt) <= 0) {
        pr.tick += S.tick;
        for (const e of this.sigRingFoes(pr.x, pr.z, S.radius)) { this.hitEnemy(e, (pr.dmg * (1 - S.end)) / S.n, { source: pr.slot }); this.sigGale(BIND.galeLane); } // (1.42) every enemy it cuts fills the Gale
      }
      if (pr.left <= 0.001 || (pr.life -= dt) <= 0) {
        pr.dead = true;
        let n = 0;
        for (const e of this.sigRingFoes(pr.x, pr.z, S.burst)) {
          this.hitEnemy(e, pr.dmg * S.end, { source: pr.slot }); n++;
          if (e.dead || unliftable(e)) continue;
          const t = dAtan2(e.z - pr.z, e.x - pr.x); e.kx = dCos(t) * S.fling * 9; e.kz = dSin(t) * S.fling * 9;
          e.airT = Math.max(e.airT || 0, 0.7); e.stunT = Math.max(e.stunT || 0, 0.7);
        }
        this.emit('sig', { k: 'burst', slot: pr.slot, sig: 'lane', x: pr.x, z: pr.z, radius: S.burst, n });
      }
    } else if (pr.sig === 'plough') {
      // the wall slides; whatever is before it is struck once, then carried at its face (a boss is not moved)
      const cos = dCos(pr.a), sin = dSin(pr.a), go = Math.min(pr.left, S.speed * dt);
      pr.x += cos * go; pr.z += sin * go; pr.left -= go;
      for (const e of this.sigLaneFoes(pr.x - cos * (go + 0.3), pr.z - sin * (go + 0.3), pr.a, go + 0.3 + S.depth, S.width)) {
        if (!pr.hit.has(e.id)) {
          pr.hit.add(e.id);
          this.hitEnemy(e, pr.dmg * S.touch, { source: pr.slot });
          if (!e.dead) this.addFrost(e, BIND.frostTouch); // (1.42)
          if (!e.dead && !e.def.boss && !e.def.heavy && !e.def.dummy) this.stun(e, pr.left / S.speed + 0.15);
        }
        if (e.dead || e.def.boss || e.def.heavy || e.def.dummy) continue;
        const push = S.depth * 0.5 - ((e.x - pr.x) * cos + (e.z - pr.z) * sin);
        if (push > 0) { const c = this.clampToArena(e.x + cos * push, e.z + sin * push, e.radius); e.x = c.x; e.z = c.z; e.kx = e.kz = 0; }
      }
      if (pr.left <= 0.001) {
        pr.dead = true;
        let n = 0;
        for (const e of this.sigLaneFoes(pr.x - cos, pr.z - sin, pr.a, 1 + S.endDepth, S.width + 1)) {
          this.hitEnemy(e, pr.dmg * S.end, { source: pr.slot });
          if (e.dead) continue;
          if (!this.iceBlock(e, S.freeze, pr.slot) && !e.def.boss) this.stun(e, S.freeze); // (2.89.0) blocks, which can be sent
          this.addFrost(e, 2);
          n++;
        }
        this.emit('sig', { k: 'burst', slot: pr.slot, sig: 'plough', x: pr.x, z: pr.z, dir: pr.a, width: S.width, depth: S.endDepth, n });
      }
    } else if (pr.sig === 'gyre') {
      pr.life -= dt;
      this.sigGale(BIND.galeTurn * (this.deflectAround(pr.x, pr.z, pr.radius) || 0)); // enemy shots that enter it turn back on whoever loosed them; (1.42) and each one fills the Gale
      if ((pr.tick -= dt) <= 0) {
        pr.tick = S.tick;
        for (const e of this.sigRingFoes(pr.x, pr.z, pr.radius)) {
          this.hitEnemy(e, pr.dmg / pr.n, { source: pr.slot });
          if (!e.dead) { e.slowT = Math.max(e.slowT || 0, S.tick + 0.3); e.slow = Math.max(e.slow || 0, S.slow); this.lightSlow(e); }
        }
      }
      if (pr.life <= 0) pr.dead = true;
    } else if (pr.sig === 'totem') {
      pr.life -= dt;
      if ((pr.tick -= dt) <= 0) {
        pr.tick = S.tick;
        for (const e of this.sigRingFoes(pr.x, pr.z, pr.radius)) {
          this.hitEnemy(e, pr.dmg / pr.n, { source: pr.slot });
          if (!e.dead && !e.def.boss && !pr.hit.has(e.id)) { pr.hit.add(e.id); this.stun(e, S.root); } // its roots take hold of each enemy once
        }
        const me = this.cur;
        let healed = 0;
        for (const h of this.heroes) {
          if (h.player.dead || dist(h.player.x, h.player.z, pr.x, pr.z) > pr.radius) continue;
          const was = h.player.hp;
          this.use(h); this.healPlayer(h.player.stats.maxHp * S.heal, true);
          healed += Math.max(0, Math.round(h.player.hp - was));
        }
        this.use(me);
        // (1.42) it is her spirits' home tree: those in its reach shoot faster and are mended with the heroes
        let spirits = 0;
        for (const tr of this.turrets || []) { if (tr.pid !== this.cur.pid || dist(tr.x, tr.z, pr.x, pr.z) > pr.radius) continue; tr.fast = Math.max(tr.fast || 0, BIND.spiritFast); tr.hp = Math.min(tr.maxHp, tr.hp + tr.maxHp * BIND.spiritMend); spirits++; }
        this.emit('sig', { k: 'pulse', slot: pr.slot, spirits, sig: 'totem', x: pr.x, z: pr.z, radius: pr.radius, healed });
      }
      if (pr.life <= 0) pr.dead = true;
    } else if (pr.sig === 'mine') {
      pr.life -= dt; pr.arm -= dt;
      let go = pr.life <= 0; // (left alone, it goes off by itself at the end)
      if (pr.fuse != null) { if ((pr.fuse -= dt) <= 0) go = true; }
      else if (pr.arm <= 0) for (const e of this.enemies) if (!e.dead && e.state !== 'spawn' && dist(e.x, e.z, pr.x, pr.z) <= S.trigger + e.radius) { go = true; break; }
      if (go) {
        pr.dead = true;
        for (const e of this.sigRingFoes(pr.x, pr.z, S.burst)) { this.hitEnemy(e, pr.dmg * S.share, { source: pr.slot }); if (!e.dead) this.addBurn(e, BIND.burnMine); } // (1.42) every cinder sets burns
        this.emit('sig', { k: 'burst', slot: pr.slot, sig: 'mine', x: pr.x, z: pr.z, radius: S.burst });
        for (const q of this.projectiles) if (q !== pr && !q.dead && q.sig === 'mine' && q.grp === pr.grp && q.fuse == null && dist(q.x, q.z, pr.x, pr.z) <= S.chain) q.fuse = S.fuse; // and lights the next
      }
    } else if (pr.keep) {
      this.dragonStep(pr, dt); // (28 Dec) her own dragon (dragonkit.js)
    } else if (pr.sig === 'forb') { this.orbStep(pr, dt); // (2.89.0) sim/rimework.js
    } else if (pr.sig === 'whirl') { this.whirlStep(pr, dt); // (2.88.0) sim/emberwork.js
    } else if (pr.sig === 'volcano') { this.volcanoStep(pr);
    } else if (pr.sig === 'elder') { this.elderStep(pr, dt); // (2.87.0) sim/galework.js
    } else if (pr.sig === 'hound') {
      // (the dragonfire a Wyrm's Roar leaves on an enemy: it stays with them, and passes to nobody)
      // it flies to whatever its owner struck last, and bites everything round it twice a second
      pr.life -= dt;
      const own = this.heroByPid(pr.pid), hp = own ? own.player : this.player;
      const want = hp.lastHitId != null ? this.enemyById(hp.lastHitId) : null;
      if (!pr.fixed && want && want.id !== pr.targetId && dist(want.x, want.z, pr.x, pr.z) <= S.leash) pr.targetId = want.id; // (1.55) a brood wyrm keeps to its own
      const t = pr.targetId != null ? this.enemyById(pr.targetId) : null;
      if (t) { const d = dist(t.x, t.z, pr.x, pr.z), go = S.speed * dt; if (d <= go) { pr.x = t.x; pr.z = t.z; } else { pr.x += ((t.x - pr.x) / d) * go; pr.z += ((t.z - pr.z) / d) * go; } }
      if ((pr.tick -= dt) <= 0) {
        pr.tick = S.tick;
        let n = 0;
        for (const e of this.sigRingFoes(pr.x, pr.z, pr.radius)) { this.hitEnemy(e, pr.dmg / pr.n, { source: pr.slot, sigPet: true }); n++; }
        if (n && t && !t.dead && (pr.bites = (pr.bites || 0) + 1) % BIND.wyrmEvery === 0) this.addWyrmmark(t, 1); // (1.42) every third bite leaves a Wyrmmark on the one it circles
        if (n) this.emit('sig', { k: 'burn', slot: pr.slot, sig: 'hound', x: pr.x, z: pr.z, n });
      }
      if (pr.life <= 0) pr.dead = true;
    } else if (pr.sig === 'hook' || pr.sig === 'chain') {
      pr.x += pr.vx * dt; pr.z += pr.vz * dt;
      pr.left -= S.speed * dt;
      let t = null;
      for (const e of this.enemies) { if (e.dead || e.state === 'spawn' || dist(e.x, e.z, pr.x, pr.z) > pr.radius + e.radius) continue; t = e; break; }
      const p = this.player;
      if (!t) { if (pr.left <= 0) { pr.dead = true; this.emit('sig', { k: 'miss', slot: pr.slot, sig: pr.sig, x: pr.x, z: pr.z }); } }
      else if (pr.sig === 'hook') {
        pr.dead = true;
        this.hitEnemy(t, pr.dmg, { source: pr.slot });
        const d = dist(t.x, t.z, p.x, p.z) || 1;
        let self = false, tx = p.x, tz = p.z;
        if (t.dead || p.dead) { /* nothing left to haul */ }
        else if (t.def.boss || t.def.heavy || t.def.dummy) {
          // too heavy to haul: the rope pulls you to it instead
          const L = d - (t.radius + p.radius + 0.6);
          if (L > 0.5) {
            const end = this.clampToArena(p.x + ((t.x - p.x) / d) * L, p.z + ((t.z - p.z) / d) * L, p.radius);
            p.dash = { t: 0, dur: Math.max(0.08, L / S.pull), sx: p.x, sz: p.z, ex: end.x, ez: end.z, hit: new Set(), dmg: 0, refunded: true, slot: pr.slot, frost: 0, deflect: false, width: 0, empower: null };
            p.moveTarget = null;
            self = true; tx = end.x; tz = end.z;
          }
        } else {
          this.stun(t, S.stun + d / S.pull);
          t.kx = t.kz = 0;
          (this.sigPulled = this.sigPulled || []).push({ id: t.id, pid: this.cur.pid, slot: pr.slot });
        }
        this.sigLuck(); // (1.42) a catch brings her dice back sooner
        this.emit('sig', { k: 'catch', slot: pr.slot, sig: 'hook', x: t.x, z: t.z, hx: p.x, hz: p.z, tx, tz, id: t.id, self });
      } else {
        // the chain: the one struck and the nearest few round it are bound together
        pr.dead = true;
        const near = this.enemies.filter((e) => e !== t && !e.dead && e.state !== 'spawn' && dist(e.x, e.z, t.x, t.z) <= S.reach + e.radius)
          .sort((a, b) => dist(a.x, a.z, t.x, t.z) - dist(b.x, b.z, t.x, t.z) || a.id - b.id).slice(0, S.n);
        const all = [t, ...near];
        for (const e of all) this.hitEnemy(e, pr.dmg * (e === t ? 1 : S.others), { source: pr.slot, sigEcho: true });
        const ids = [];
        for (const e of all) {
          if (e.dead) continue;
          e.linkT = S.lasts; e.linkG = pr.id;
          e.slowT = Math.max(e.slowT || 0, S.lasts); e.slow = Math.max(e.slow || 0, S.slow); this.lightSlow(e);
          ids.push(e.id);
        }
        // (2.106.0) the chain snaps tight: they are pulled to the one it caught first (sim/gather.js)
        all.forEach((e, i) => { if (i && !e.dead && !unliftable(e)) this.dragTo(e, t.x + dCos(i * 2.4) * (t.radius + e.radius + 0.1 * i), t.z + dSin(i * 2.4) * (t.radius + e.radius + 0.1 * i), 0.2, pr.slot); });
        this.sigLuck();
        this.emit('sig', { k: 'bind', slot: pr.slot, sig: 'chain', x: t.x, z: t.z, ids, lasts: S.lasts });
      }
    }
  },
};
