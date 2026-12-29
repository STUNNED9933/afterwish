// (2.7.0) Q strings (docs/design/kits-8-strings-evolve.md, section 2). Ko Ko, 19 December 2026: build "Q as a combo
// string"; "the skills you have made so far ... often lack the enjoyment factor". Q was about half of every press, and
// every press the same: now it is three in a rhythm, the third a finisher (the shape of Riven's Broken Wings, our own
// steps). Press again within QSTR.window to go on; after the third, the full wait. Stop early and the wait is a share of
// it, so the finisher is always worth reaching.
//
// Each step is laid over whatever Q the hero has (the class's, a subclass's, its I, II or III), so every rule that reads
// Q (Awakenings, Job Advancements, chains, talents) still works. The step's own shape comes from the Q's type: a line is
// shot (the Archer's), a cone is cut (the Warrior's), a strike is a stab (the Rogue's), a bolt is thrown (the Mage's).
// Any other Q keeps its own shape and only changes weight. Not in a form (it has its own Q) or as the Seraph.
//
// Balance: a whole string is QSTR.total times the Q, on QSTR.cd3 times its wait. Measured with test/balance.mjs's bot
// in the 2.7.0 notes (no class slower; the gain is in how it plays, not much in numbers).

export const QSTR = { window: 2.5, cd3: 1.8, heavyFor: 0.6 }; // (2.68.0) the gap between presses: Q_PACE, sim/weave.js

/** Each type's three steps: `mult` its share of the Q's damage, the rest laid over the Q. */
export const QSTR_STEPS = {
  // (2.68.0) Ko Ko, of the Bulwark's third: "feels bad as it has shorter range than the first 2 q ... it just doesn't dash to enemies so it often misses ... make sure all subclass's 3rd q has longer
  // ranger/ area and also deals more damage". Every third now reaches past the first two and is three times a first; the slam leaps to whoever it is meant for.
  line: [
    { mult: 0.5, widthMult: 0.7 },
    // (2.72.0) Ko Ko: "i also found it annoying to keep getting knocked back with the archer's q2. i feel q skills should not have a knock back": the second was a hop of 2.6 m back at every other press, the third
    // pushed the pack out of the next shot's way. Neither now: two arrows that cross, and one great one.
    { mult: 0.56, widthMult: 1.35 },
    { mult: 1.58, widthMult: 1.9, rangeMult: 1.3, far: 0.6, heavy: true },
  ],
  cone: [
    { mult: 0.5 },
    { mult: 0.56, angleMult: 1.15 },
    // (the slam leaps only as far as it must for the foe to be well under it, and stops short of it: sim/world.js slamTo. A Bulwark, whose slam is 8 m round, hardly leaves her place, so it never carries
    // her into a boss's arms)
    // (2.13.0) and what it slams goes up in the air (sim/juggle.js): the string's end starts the juggle
    { mult: 1.58, become: 'leap', leapRange: 6, leapDur: 0.3, radius: 5.2, reachShare: 0.9, stun: 0.5, launch: 0.9, heavy: true },
  ],
  iaidash: [{ mult: 0.5 }, { mult: 0.56 }, { mult: 1.58, rangeMult: 14 / 11, heavy: true }], // (2.82.0) the Samurai's, his own: sim/stillwork.js DRAWS
  strike: [
    { mult: 0.5 },
    { mult: 0.56 },
    { mult: 1.58, gap: true, behind: true, rangeMult: 1.9, heavy: true },
  ],
  ricochet: [{ mult: 0.5 }, { mult: 0.56 }, { mult: 1.58, rangeMult: 14 / 11, heavy: true }], // (2.84.0) the Sharpshooter's: sim/skywork.js GLANCES
  lance: [{ mult: 0.5 }, { mult: 0.56 }, { mult: 1.58, rangeMult: 1.3, heavy: true }], // (2.83.0) the Frostbinder's: sim/prismwork.js LANCES
  chain: [{ mult: 0.5 }, { mult: 0.56 }, { mult: 1.58, rangeMult: 15 / 12, heavy: true }], // (2.83.0) the Pyromancer's: sim/emberwork.js LASHES
  shot: [{ mult: 0.5 }, { mult: 0.56 }, { mult: 1.58, rangeMult: 15 / 14, heavy: true }], // (2.83.0) the Corsair's, his own: sim/powderwork.js PISTOLS
  kunai: [{ mult: 0.5 }, { mult: 0.56 }, { mult: 1.58, rangeMult: 22 / 16, heavy: true }], // (2.85.0) the Shadowdancer's: sim/veilwork.js GLASS
  // the Mender's bell (sim/mender.js): two rings before her and one all round, its size its own
  peal: [
    { mult: 0.5 },
    { mult: 0.56 },
    { mult: 1.58, rangeMult: 7.5 / 6.5, heavy: true },
  ],
  bolt: [
    { mult: 0.5 },
    { mult: 0.56 },
    { mult: 1.58, splashMult: 2.2, rangeMult: 1.2, heavy: true },
  ],
};
/**
 * Only a Q that is a plain shape runs as a string: every class's own before the Second Job, and after it the subclasses
 * whose Q is still one (the Bulwark's cut, the Windrunner's arrow, the Assassin's stab, the Ley Mage's bolt). A Q made
 * with a rhythm of its own (Dawnbreaker's blows, Iai Slash's chain, the kunai, the chain of fire...) keeps it: a string
 * laid over one breaks it (the checks for Dawnbreaker and Iai Slash said so at once).
 */
export const qStrings = (def) => !!(def && def.qs3) || !!(def && QSTR_STEPS[def.type] && !def.combo && !def.recast && !def.chainCut);
/** What the string adds up to: the sum of its steps' shares (each type the same). */
export const QSTR_TOTAL = QSTR_STEPS.line.reduce((n, s) => n + s.mult, 0);

/** Each class's names for its steps, when its Q is its own shape; the finisher's what the player learns. */
export const QSTR_NAMES = {
  archer: { type: 'line', names: ['Quick Shot', 'Crossing Shot', 'Heartseeker'], says: ['a quick, narrow shot', 'two arrows that cross as they fly', 'one great arrow, wide and long, harder the further it flies'] },
  warrior: { type: 'cone', names: ['Cut', 'Back-Cut', 'Falling Slam'], says: ['a cut', 'the back-cut, wider', 'a leap to your enemy and a slam all round you, wider than your cut, that throws them into the air'] },
  rogue: { type: 'strike', names: ['Stab', 'Stab', 'Through the Shadow'], says: ['a stab', 'a stab', 'you step through the shadow behind your target and strike its back'] },
  mage: { type: 'bolt', names: ['Bolt', 'Bolt', 'Heavy Bolt'], says: ['a bolt', 'a bolt', 'a heavy bolt that flies further, with twice the burst'] },
};

/** (2.68.0) Each step's own picture, by what the Q's own is (none of them on another key of the same hero: test/weave.test.mjs). */
export const QSTR_ICONS = { ricochet: ['ricochet', 'ricochet_2', 'ricochet_3'], frost_lance: ['frost_lance', 'frost_lance_2', 'frost_lance_3'], firebrand: ['firebrand', 'firebrand_2', 'firebrand_3'], flintlock: ['flintlock', 'flintlock_2', 'flintlock_3'], iai: ['iai', 'iai_2', 'iai_3'], ...Object.fromEntries(['md_fluke', 'md_needlework', 'md_dawn_lance', 'md_peal'].map((n) => [n, [n, `${n}_2`, `${n}_3`]])),  cleave: ['cleave', 'cleave_2', 'cleave_3'], pierce: ['pierce', 'pierce_2', 'pierce_3'], stab: ['stab', 'stab_2', 'stab_3'], firebolt: ['firebolt', 'firebolt_2', 'firebolt_3'], skirmish: ['skirmish', 'skirmish_2', 'skirmish_3'], shadowstrike: ['shadowstrike', 'shadowstrike_2', 'shadowstrike_3'], ley_bolt: ['ley_bolt', 'ley_bolt_2', 'ley_bolt_3'] };

const typeOf = (def) => (def && QSTR_STEPS[def.type] ? def.type : 'line');

/** The Q as step `n` (1 to 3) of its string. */
export function qStepDef(base, cls, n) {
  if (!base) return base;
  if (base.qs3) { // (2.92.0) a Limit Break's own three: each a blow laid whole over the first (Ko Ko, 29 December 2026: "all limit break forms' q should also have q1-q3 (samurai limit break q is the same which can be boring)")
    const S = base.qs3[Math.max(0, Math.min(2, n - 1))], f = base.dmg, d = Object.assign({}, base, S, { qStep: n, qBase: base.name, qSays: S.says || '' }); if (typeof f === 'function') d.dmg = (s, lvl) => f(s, lvl) * S.mult; return d;
  }
  const t = typeOf(base), S = (base.qSteps || QSTR_STEPS[t])[Math.max(0, Math.min(2, n - 1))] /* (2.80.0) `qSteps`: a path whose three blows are its own (the Bulwark's, sim/shieldwork.js) */, N = base.qNames || QSTR_NAMES[cls]; // (`qNames`: a path whose Q is its own throughout)
  const own = N && N.type === t;
  const d = Object.assign({}, base, { qStep: n, qBase: base.name, icon: (QSTR_ICONS[base.icon] || [])[Math.max(0, Math.min(2, n - 1))] || base.icon });
  const dmg = base.dmg;
  if (typeof dmg === 'function') d.dmg = (s, lvl) => dmg(s, lvl) * S.mult;
  if (S.widthMult && base.width) d.width = base.width * S.widthMult;
  if (S.rangeMult && base.range) d.range = base.range * S.rangeMult;
  if (S.angleMult && base.angle) d.angle = base.angle * S.angleMult;
  if (S.splashMult && base.splash) d.splash = base.splash * S.splashMult;
  if (S.speedMult && base.speed) d.speed = base.speed * S.speedMult;
  if (S.far) d.far = Math.max(base.far || 0, S.far);
  if (S.shove) d.shove = Math.max(base.shove || 0, S.shove);
  if (S.gap) { d.gap = true; d.behind = !!S.behind; }
  if (S.become === 'leap') Object.assign(d, { type: 'leap', range: S.leapRange, duration: S.leapDur, radius: Math.max(S.radius, (base.range || 0) * (S.reachShare || 0)), stun: S.stun, launch: S.launch || 0 });
  if (!['line', 'cone'].includes(S.become) && base.qSteps) { if (S.range) d.range = S.range; if (S.castFx) d.castFx = S.castFx; } // (2.81.0)
  if (S.become === 'cone') { Object.assign(d, { type: 'cone', range: S.range, angle: S.angle, castFx: S.castFx }); delete d.gap; } /* (`behind` stays: the stab before it is still on its way, and lands by this definition) */ // (2.82.0) the Assassin's second
  if (S.become === 'line') Object.assign(d, { type: 'line', range: S.range, width: S.width, stride: S.stride || 0, shove: S.shove || 0, castFx: S.castFx, ...(S.launch ? { launch: S.launch } : {}) });
  if (S.become === 'meteor') Object.assign(d, { type: 'meteor', range: S.range, radius: S.radius, delay: S.delay, stun: S.stun || 0 }); // (2.93.0) the Grovekeeper's great root
  if (S.two) d.two = true; // (2.84.0)
  if (S.glance) d.glance = true;
  if (S.fan) d.fan = true; // (2.85.0)
  if (S.star) d.star = true;
  if (S.twin) d.twin = true; // (2.83.0)
  if (S.spear) d.spear = true;
  if (S.cross) d.cross = true;
  if (S.comet) d.comet = true; // (2.88.0)
  if (S.hip) d.hip = true;
  if (S.blast) d.blast = true; // (2.83.0)
  if (S.aim) d.leapAim = true;
  if (S.icon) d.icon = S.icon;
  if (S.fx2) d.fx2 = S.fx2;
  if (base.last && n < 3) for (const k of base.last) delete d[k]; // (2.37.0) what only the string's end does (the Windrunner's shove and kick)
  if (n === 3) d.cd = (base.cd || 0) * QSTR.cd3;
  if (own) d.name = n === 1 ? base.name : N.names[n - 1];
  else if (n === 3) d.name = `${base.name}: finisher`;
  d.qSays = own ? N.says[n - 1] : n === 3 ? 'the finisher, much harder' : 'a lighter blow';
  return d;
}

/** The string's line for a tooltip (plain text: some tooltips escape it): its three steps, the next one marked. */
export function qStringText(base, cls, next) {
  const parts = [1, 2, 3].map((n) => { const d = qStepDef(base, cls, n); return `${n}. ${d.name}, ${d.qSays}${n === next ? ' (next)' : ''}`; });
  return `A string of three: press again within ${QSTR.window} s to go on. ${parts.join('; ')}.`;
}

export const qStringMethods = {
  /** Q as step n, its tooltip naming the whole string (the next step in bold). */
  qDef(n) {
    const d = qStepDef(this.qBase, this.cls, n);
    return Object.assign(d, { desc: `${this.qBase.desc || ''} ${qStringText(this.qBase, this.cls, n)}` });
  },
  /** Does this hero's Q run as a string just now? */
  qStringOn() {
    const p = this.player, b = this.qBase;
    return !!(p && b && qStrings(b) && !b.passive && !b.toggleForm && (!p.form || b.qs3) && typeof b.dmg === 'function' && !(this.tide && this.tide.state === 'on'));
  },
  /** (after the kit is built) Q stands as the step that comes next. */
  qStringApply() {
    const p = this.player;
    this.qBase = this.kit && this.kit.q;
    if (!this.qStringOn()) return;
    const n = p.qs && p.qs.n < 3 ? p.qs.n + 1 : 1;
    this.kit = Object.assign({}, this.kit, { q: this.qDef(n) });
  },
  /** (2.68.0) (a friend's screen, when the server says which step the hero is on) the same, over the Q kept from when the kit was built. */
  qStringShow() {
    const p = this.player;
    if (!this.qBase || !this.kit || !this.kit.q || !this.kit.q.qStep || !this.qStringOn()) return;
    this.kit = Object.assign({}, this.kit, { q: this.qDef(p.qs && p.qs.n < 3 ? p.qs.n + 1 : 1) });
  },
  /** (castAbility, before the cast) which step this press is, or 0. */
  qStringBefore(slot) {
    if (slot !== 'q' || this.recasting || this.sigEchoing || this.awEchoing || this.verdictCast || !this.qStringOn()) return 0;
    const p = this.player;
    if (p.qs && this.time > p.qs.until) this.qStringLapse();
    const n = p.qs && p.qs.n < 3 ? p.qs.n + 1 : 1;
    if (!this.kit.q || this.kit.q.qStep !== n) this.kit = Object.assign({}, this.kit, { q: this.qDef(n) });
    p.qHitN = n; // (2.72.0) which blow of the string is landing (hitstyle.js)
    if (n === 3) this.qHeavyUntil = this.time + QSTR.heavyFor; // its blows land heavy (a bolt's, a leap's, a moment later)
    return n;
  },
  /** (castAbility, once it went off) on to the next step, or the wait. */
  qStringAfter(n, x, z) {
    const p = this.player;
    p.qCancelTo = this.time + Math.max(p.castLock || 0, 0) + 0.02; // a dash may cut this step's recovery short (world.js castAbility0)
    if (n < 3) {
      p.cd.q = Math.min(p.cd.q, this.qPace()); // (2.68.0) sim/weave.js
      p.qs = { n, until: this.time + QSTR.window, full: (this.qBase.cd || 0) };
    } else p.qs = null;
    this.kit = Object.assign({}, this.kit, { q: this.qDef(p.qs ? p.qs.n + 1 : 1) });
    this.emit('qStep', { n, next: p.qs ? p.qs.n + 1 : 1, x: p.x, z: p.z, hero: this.cur ? this.cur.pid : 0 });
  },
  /** Stopped before the finisher: a share of the wait (the steps used, of three), and the string starts over. */
  qStringLapse() {
    const p = this.player, S = p.qs;
    if (!S) return;
    p.qs = null;
    p.cd.q = Math.max(p.cd.q || 0, ((S.full || 0) * QSTR.cd3 * S.n) / 3 - Math.max(0, this.time - S.until));
    if (this.qBase && this.qStringOn()) this.kit = Object.assign({}, this.kit, { q: this.qDef(1) });
    this.emit('qStep', { n: 0, next: 1, lapsed: true, x: p.x, z: p.z, hero: this.cur ? this.cur.pid : 0 });
  },
  /** A dash pressed in Falling Slam's leap: the slam is called off where the hero is, nothing lands, and the dash goes at once. */
  qSlamCancel() {
    const p = this.player, L = p.leap;
    if (!L) return;
    if (L.tele) this.telegraphs = this.telegraphs.filter((t) => t !== L.tele);
    p.leap = null;
    p.castLock = 0;
    this.emit('qStep', { n: 3, next: 1, called: true, x: p.x, z: p.z, hero: this.cur ? this.cur.pid : 0 });
  },
  /** (each step of the world) a string left waiting too long lapses. */
  qStringTick() {
    const p = this.player;
    if (!p || !p.qs) return;
    if (!this.qStringOn()) { p.qs = null; return; } // a form (or the Seraph) took Q's place: the string just ends, and its wait is no one's
    if (this.time > p.qs.until) this.qStringLapse();
  },
};
