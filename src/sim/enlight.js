// (1.75) Enlightenment and the X and C skills. Ko Ko, 11 December 2026: "I think we can finally start working on the
// x c skills soon. I would like these 2 skills on every subclass to be extra special with even more unique effects and
// chaining, to make it worth while to chase and unlock." And, decided on 9 December: "Enlightenment can be a condition
// to unlock new skills, met from reaching certain levels and beating difficult bosses"; "unlocked skills will not be
// lost from rebirth".
//
// Two Enlightenments, each earned once, in order, by reaching a level AND having beaten a boss: the First (level 40 and
// the Warden) opens X, the Second (level 70 and the Mycelord) opens C. They are the hero's for good: a rebirth keeps
// them (sim/rebirth.js), and with them the subclass's X and C.
//
// Every subclass's pair works the same way, each in its own fashion: X sets something up (on the ground, on enemies,
// on you) and primes enemies for the subclass's own chain reaction; C pays it off, and cast while X's work still
// stands it does more (its "with X" line), which the bar shows by lighting C. Numbers: X about a tenth of a boss
// fight's damage for an average player, C a little more (test/bench-dps.mjs ENL=2).
import { on, M_ENL } from './menderpaths.js';
import { isMenderPath } from './menderkit.js';
import { dHypot, dAtan2, dCos, dSin } from './dmath.js';
import { CONFIG } from '../config.js';

const dist = (ax, az, bx, bz) => dHypot(ax - bx, az - bz);
const r1 = (v) => Math.round(v * 10) / 10;
const segDist = (x, z, ax, az, bx, bz) => {
  const vx = bx - ax, vz = bz - az, L2 = vx * vx + vz * vz;
  const t = L2 > 1e-6 ? Math.max(0, Math.min(1, ((x - ax) * vx + (z - az) * vz) / L2)) : 0;
  return dHypot(x - (ax + vx * t), z - (az + vz * t));
};

/** The two Enlightenments: what each asks, and which place on the bar it opens. */
export const ENLIGHTEN = [
  // (1.91) both at once, at the Third Job: level 60 and the Warden (they were level 40 and the Warden, level 70 and the Mycelord)
  { n: 1, numeral: 'I', name: 'The First Enlightenment', level: 60, boss: 'boss', bossName: 'the Warden', slot: 'en1', key: 'X' },
  { n: 2, numeral: 'II', name: 'The Second Enlightenment', level: 60, boss: 'boss', bossName: 'the Warden', slot: 'en2', key: 'C' },
];
export const ENL_SLOTS = ['en1', 'en2'];
/**
 * (2.63.0) Ko Ko, 26 Dec 2026: "Can you make all the x skills function as a source for a 3-5 second i-frame for all classes? I want z x c to
 * be powerful skills players are happy to unlock"; "We also should have a binding skill for all classes somewhere in their kit, with bossing
 * gaining immunity to binding for a long period after being binded once (just like maple)".
 *
 * X, the GUARD: for `secs` (three; four or five for the heroes who are slow or stand still to fight) nothing touches the hero: no blow, shot,
 * pool, Doom, stun or hold. All the while a wave goes out from them every half second (`r` m); together the waves strike as hard as `total`
 * times the skill. The skill's own work (the tether, the wall, the anchor) goes on beside it.
 * C, the BIND: what C strikes is held where it stands: an ordinary enemy three seconds, a boss four. A boss once bound cannot be bound again,
 * by anyone, for `free` seconds after. Not while it changes phase or stands behind a mechanic: then the hold waits for C's next blow, or is
 * not spent. A Broken boss is held on after its Break ends.
 */
export const GUARD = { secs: 3, of: { berserker: 4, pyromancer: 4, grovekeeper: 4, leymage: 4, bulwark: 5, frostbinder: 5 }, every: 0.5, r: 8, total: 3 };
export const guardSecs = (spec) => GUARD.of[spec] || GUARD.secs;
export const BIND = { boss: 4, foe: 3, free: 90, lasts: 6 };
export const ENL = { linkFor: 4 }; // how long after Mirror Stance Hundred Blossoms is "with X"

/**
 * (1.98) Is the Third Job's trial (Hush, in Lanternrest) still to pass? Asked of a hero on the job path: one who has
 * taken the First Job. (A hero made for a test or a tool, straight at a level, has not, and is not asked.)
 */
export const job3Owed = (p) => !!(p && p.job1 && p.job3 === false);
/** How many Enlightenments this hero has (0..2). */
// (2.5.2) Ko Ko: "we can forget about enlightenment. just unlocked the skills normally": off (CONFIG.ENLIGHTEN_ON), every hero
// counts as having both, so X and C are learnt with points like any skill of their job. What a save earned is kept.
export const enlightOf = (p) => (!CONFIG.ENLIGHTEN_ON ? ENLIGHTEN.length : Math.max(0, Math.min(ENLIGHTEN.length, (p && p.enlight) | 0)));
/** The next one, with what it still asks: { E, level: reached?, boss: beaten? } or null when both are earned. */
export function nextEnlighten(p) {
  const E = ENLIGHTEN[enlightOf(p)];
  if (!E) return null;
  return { E, level: ((p && p.level) || 1) >= E.level, boss: !!(p && p.bossKills && p.bossKills[E.boss] > 0), trial: !job3Owed(p) }; // (1.98) and the Third Job's trial passed
}

const dX = (s, lvl) => 1.9 * s.ad + 25 + 8 * lvl;
const dC = (s, lvl) => 3.2 * s.ad + 40 + 13 * lvl;
const X = (o) => ({ type: 'enl', enl: o.kind, enlN: 1, unlock: 40, cd: 14, rankOf: 'r', dmg: dX, ...o });
/** The lines every X and every C share, put on each below (GUARD, BIND). */
const guardLine = (spec) => `For ${guardSecs(spec)} seconds nothing can touch you, and a wave strikes everything within ${GUARD.r} m twice a second.`;
const bindLine = `Holds what it strikes for ${BIND.foe} seconds, a boss for ${BIND.boss}. A boss can't be held again for ${BIND.free} seconds after that.`;
const C = (o) => ({ type: 'enl', enl: o.kind, enlN: 2, unlock: 70, cd: 22, rankOf: 'r', dmg: dC, ...o });

/** Each subclass's X (en1) and C (en2). `desc`: the whole of it; `short`: the bar's line; `withX`: C's chain. */
export const ENL_SKILLS = {
  berserker: {
    en1: X({ kind: 'tether', k: 0.8, move: 'nova', name: 'Blood Tether', icon: 'blood_tether', range: 9,
      desc: 'Bind the three enemies nearest you (within 9 m) to each other with blood for 6 seconds: they are Gashed while bound, and a quarter of every blow you land on one is dealt to each of the others.',
      short: 'Bind three enemies in blood: a quarter of every blow on one falls on the others.' }),
    en2: C({ kind: 'rush', k: 0.3, move: 'dash', name: 'Crimson Rush', icon: 'tempest', range: 12,
      desc: 'Rush 12 m, carrying every enemy you strike to where you stop, then slam the ground (6 m): Gashed enemies take half as much again.',
      withX: 'With Blood Tether: every bound enemy is dragged to the slam too, and takes it twice.',
      short: 'Rush and carry them with you, then slam: Gashed enemies take half again.' }),
  },
  bulwark: {
    en1: X({ kind: 'sunwall', k: 1.5, move: 'cone', name: 'Sunwall', icon: 'wall', range: 10,
      desc: 'Raise a wall of light 9 m wide where you aim, for 6 seconds. Enemy shots that strike it are turned back as yours; an enemy that crosses it is Taunted and burned by the light.',
      short: 'A wall of light: shots turned back, and whoever crosses it is Taunted.' }),
    en2: C({ kind: 'bell', k: 1.6, move: 'nova', name: 'Judgment Bell', icon: 'judgment_bell', radius: 7,
      desc: 'A bell of light tolls over you: everything within 7 m is struck, and every Taunted enemy hears it twice (the second toll for 60%).',
      withX: 'With Sunwall standing: the wall tolls too, then rolls 6 m forward as a wave of light.',
      short: 'Toll a bell of light round you: Taunted enemies hear it twice.' }),
  },
  samurai: {
    en1: X({ kind: 'stance', move: 'guard', name: 'Mirror Stance', icon: 'riposte', cd: 12, wave: 1.7,
      desc: 'Your blade is everywhere at once: each wave is a ring of cuts, and the first three each open a Wound. As the stance ends, one great cut goes through everything within 9 m.',
      short: 'Untouchable for 3 s while your blade cuts all round you, then one great cut.' }),
    en2: C({ kind: 'blossoms', move: 'iai', name: 'Hundred Blossoms', icon: 'hundred_blossoms', range: 12,
      desc: 'A drawing dash 12 m along your aim: everything on the path is cut and Wounded. Half a second later petals fall on every Wounded enemy near the path: 40% for each wound it carries (up to three).',
      withX: 'During Mirror Stance, or within 4 seconds of it: you cut the path twice, there and back.',
      short: 'A drawing dash that wounds; petals then fall on every wounded enemy.' }),
  },
  sharpshooter: {
    en1: X({ kind: 'snare', k: 5, move: 'line', name: 'Wyrm Snare', icon: 'wyrm_snare', range: 12,
      desc: 'Set a dragon-bone snare where you aim, for 8 seconds. The first enemy to step near it is held for 2 seconds (bosses are slowed) and struck hard.',
      short: 'A dragon-bone snare: holds and strikes the first enemy near it.' }),
    en2: C({ kind: 'lance', k: 6, move: 'line', name: 'Sky Lance', icon: 'sky_lance', range: 30,
      desc: 'A lance of dragonfire down the line you aim, 30 m, through everything. Every Wyrmmarked enemy it passes erupts (3 m, half the lance).',
      withX: 'Through an enemy held by Wyrm Snare: the lance splits there into two more, fanning out 15 m.',
      short: 'A 30 m lance of dragonfire; Wyrmmarked enemies on it erupt.' }),
  },
  windrunner: {
    // (2.16.8) Ko Ko: "the windrunner's little wind path from one of his skills do not feel good in my opinion, and it goes
    // against his theme of constantly moving". Tailwind Road laid a fixed road and paid you to stand on it; the Trail is
    // the road you run: a gust carries you, and for 8 seconds the wind follows you, its bonus only while you keep moving.
    en1: X({ kind: 'road', move: 'line', name: 'Tailwind Trail', icon: 'gale_hop', range: 6,
      desc: 'A gust carries you 6 m along your aim, striking and Windsweeping everything you pass. For 8 seconds the wind follows you: the path you have run in the last second is a trail of wind, and enemies on it are Windswept. While you keep moving, every basic attack you land looses another arrow at the enemy nearest it (60%), and the Gale fills twice as fast. Stand still and the wind drops.',
      short: 'Run with the wind: while you move, every arrow looses another, and the Gale fills twice as fast.' }),
    en2: C({ kind: 'storm', k: 0.75, move: 'barrage', name: 'Eye of Heaven', icon: 'eye_of_heaven', range: 12, radius: 5,
      desc: 'A storm sits where you aim for 5 seconds (5 m), striking an enemy in it three times a second; every second it draws Windswept enemies within 8 m toward its eye (bosses are not moved).',
      withX: 'Over Tailwind Trail (cast where you have run): the storm is half as wide again and strikes half as often again.',
      short: 'A storm that strikes three times a second and draws Windswept enemies in.' }),
  },
  grovekeeper: {
    en1: X({ kind: 'seeds', k: 1.6, move: 'line', name: 'Seedfall', icon: 'cinderfall', range: 12,
      desc: 'Scatter five seeds in a ring where you aim. Each lies for 10 seconds and sprouts when an enemy comes within 2.5 m: thorns burst (3 m), rooting for a second and leaving the enemies primed for your chain.',
      short: 'Five seeds that burst into rooting thorns when enemies come near.' }),
    en2: C({ kind: 'worldroot', k: 1.8, move: 'line', name: 'Worldroot', icon: 'smoulder', range: 12, radius: 7,
      desc: 'A great root breaks the ground where you aim: everything within 7 m is dragged to its middle, and every spirit of yours looses three arrows at it (40% of Call Spirit each).',
      withX: 'With Seedfall lying: every unsprouted seed within 12 m is drawn in and sprouts at once.',
      short: 'A great root drags them in; your spirits all fire at it.' }),
  },
  assassin: {
    en1: X({ kind: 'brand', move: 'strike', name: 'Blackbrand', icon: 'blackbrand', range: 10,
      desc: 'Brand the enemy nearest your aim for 6 seconds: it is Exposed, and a quarter of the damage you deal it is stored. When the brand ends or the enemy falls, what is stored bursts on everything within 4 m.',
      short: 'Brand an enemy: Exposed, and a quarter of your damage to it bursts out when the brand ends.' }),
    en2: C({ kind: 'waltz', move: 'strike', name: 'Shadow Waltz', icon: 'shadow_waltz', range: 9,
      desc: 'Flicker between up to five enemies within 9 m, striking each in turn (an Exposed one critically), and come back to where you stood.',
      withX: 'With Blackbrand: the branded enemy is struck last, twice, and its brand bursts at once.',
      short: 'Flicker through five enemies, striking each; Exposed ones critically.' }),
  },
  shadowdancer: {
    en1: X({ kind: 'puppet', k: 1.5, move: 'kunai', name: 'Shadow Puppet', icon: 'shadow_puppet',
      desc: 'Leave a shadow puppet where you stand, for 8 seconds: it throws a kunai as it rises, then answers each of your next four skills with a kunai at the enemy nearest it, leaving it Bladed.',
      short: 'A puppet that answers your next four skills with a kunai each.' }),
    en2: C({ kind: 'gate', k: 1.6, move: 'dash', name: 'Eclipse Gate', icon: 'parry', range: 12,
      desc: 'Open a gate where you aim (up to 12 m) and step through it, every shadow of yours with you: each cuts the line from where it stood and throws a kunai at the enemy nearest the gate.',
      withX: 'With the puppet out: it steps through too, and its answers that are left are thrown two at a time.',
      short: 'Step through a gate with all your shadows; each cuts its way there and throws.' }),
  },
  corsair: {
    en1: X({ kind: 'keg', k: 3, move: 'strike', name: 'Powder Keg', icon: 'powder_keg', range: 12,
      desc: 'Roll a great keg up to 12 m toward your aim; it stops at the first enemy (striking it) and lies there 10 seconds. A Flintlock Shot near it (3.5 m), or a cask going off within 9 m, sets it off: a 6 m blast that sets off every cask within 12 m and leaves the enemies Rigged.',
      short: 'A great keg: shoot near it, or set a cask off by it, for a 6 m blast.' }),
    en2: C({ kind: 'kraken', k: 4, move: 'kunai', name: "Kraken's Call", icon: 'kraken_call', range: 11,
      desc: 'Tentacles break the ground under up to five enemies within 11 m of your aim: each is seized and slammed. A Rigged enemy is slammed twice.',
      withX: 'With kegs or casks lying near: the tentacles seize them too and hurl them at the enemies, each going off where it lands.',
      short: 'Tentacles seize and slam five enemies; Rigged ones twice.' }),
  },
  pyromancer: {
    en1: X({ kind: 'seed', k: 1.3, move: 'bolt', name: 'Fire Seed', icon: 'fire_seed', range: 14,
      desc: 'Plant a seed of fire in the enemy nearest your aim, for 8 seconds. Each of your skills that strikes it makes it flare (2.5 m, 30%, 2 burns), and the third flare erupts (5 m, 150%, 4 burns). At its cap of burns it erupts at once.',
      short: 'A seed of fire: each skill on it flares, and the third erupts.' }),
    en2: C({ kind: 'sunfall', k: 1.8, move: 'meteor', name: 'Sunfall', icon: 'falling_sun', range: 14, radius: 6,
      desc: 'A sun falls where you aim: after a moment everything within 6 m is struck and catches 6 burns, and the ground burns for 4 seconds (2 burns a second).',
      withX: 'On a Fire Seed: the seed erupts at once, and the ground burns twice as long.',
      short: 'A sun falls: 6 burns, and the ground burns for 4 seconds.' }),
  },
  frostbinder: {
    en1: X({ kind: 'dome', k: 2.5, move: 'orb', name: 'Mirror Ice', icon: 'icebolt', range: 12, radius: 5,
      desc: 'A dome of ice where you aim, for 5 seconds (5 m). Enemy shots that reach it are turned back as yours; enemies inside are bitten by the cold every second, slowed 30% and given a Hoarfrost.',
      short: 'A dome of ice: shots turned back, and Hoarfrost on everything inside.' }),
    en2: C({ kind: 'zero', k: 4.5, move: 'zone', name: 'Absolute Cold', icon: 'absolute_cold', radius: 8,
      desc: 'Cold gathers round you for a moment, then everything within 8 m is frozen solid and struck: 15% harder for each Hoarfrost it carries (up to six).',
      withX: 'Inside Mirror Ice: the dome shatters with it, everything in the dome is frozen too, and shards fly at up to six enemies beyond.',
      short: 'Freeze everything near you; harder for each Hoarfrost it carries.' }),
  },
  leymage: {
    en1: X({ kind: 'anchor', k: 3, move: 'zone', name: 'Ley Anchor', icon: 'focus',
      desc: 'Set a ley anchor where you stand, for 10 seconds: it strikes as it sets, and enemies near it are Ley Marked. Press it again while it stands to blink back to it: the place you left and the anchor both pulse (4 m).',
      short: 'Set an anchor; press again to blink back, pulsing where you left and where you land.' }),
    en2: C({ kind: 'converge', k: 5, move: 'bolt', name: 'Ley Convergence', icon: 'ley_meeting', range: 14,
      desc: 'Three ley beams converge on where you aim from three sides, striking everything along them (Ley Marked enemies 30% harder), and burst where they meet (4 m), Ley Marking what they strike.',
      withX: 'With Ley Anchor standing: a fourth beam fires from the anchor.',
      short: 'Three ley beams converge where you aim and burst there.' }),
  },
  ...on(M_ENL), // (the Mender: menderpaths.js, only while it is open)
};

for (const [spec, K] of Object.entries(ENL_SKILLS)) { // (2.63.0)
  K.en1.guard = guardSecs(spec);
  K.en1.desc = `${guardLine(spec)} ${K.en1.desc}`;
  if (spec !== 'samurai') K.en1.short = `Untouchable for ${guardSecs(spec)} s, striking all round you. ${K.en1.short}`;
  K.en2.bind = BIND.boss;
  K.en2.desc = `${K.en2.desc} ${bindLine}`;
  K.en2.short = `${K.en2.short} It holds a boss for ${BIND.boss} s.`;
}

/** The text a locked X or C shows: what it asks, and what is done. */
export function enlightWhy(p, n) {
  const E = ENLIGHTEN[n - 1], have = enlightOf(p);
  if (have >= n) return '';
  const lv = ((p && p.level) || 1) >= E.level, boss = !!(p && p.bossKills && p.bossKills[E.boss] > 0);
  const owed = job3Owed(p), had = !!(p && p.job3 === true); // (1.98) the Third Job's trial: Hush, in Lanternrest
  return `${E.name}: reach level ${E.level}${lv ? ' (done)' : ''}${owed || had ? `, beat ${E.bossName}${boss ? ' (done)' : ''} and pass Hush's trial in Lanternrest${had ? ' (done)' : ''}` : ` and beat ${E.bossName}${boss ? ' (done)' : ''}`}${n > 1 && have < n - 1 ? ', after the First' : ''}.`;
}

export const enlightMethods = {
  /** Has this hero earned its next Enlightenment? Each is earned once, in order, and kept for good. */
  checkEnlighten() {
    const p = this.player;
    if (!p || this.trial || this.practice) return;
    let got = false;
    for (let nx = nextEnlighten(p); nx && nx.level && nx.boss && nx.trial; nx = nextEnlighten(p)) {
      p.enlight = nx.E.n;
      got = true;
      const def = this.kit && this.kit[nx.E.slot];
      this.emit('enlightened', { n: nx.E.n, name: nx.E.name, key: nx.E.key, skill: def ? def.name : null, x: p.x, z: p.z });
    }
    if (got) this.recalcStats();
  },

  /** A press of X or C that does something else first (Ley Anchor's return). True when it did. */
  enlRecast(slot, def, x, z) {
    const p = this.player;
    if (def.enl === 'anchor' && p.enlAnchor && this.time <= p.enlAnchor.until && !p.dead && !p.dash && !p.leap) {
      const A = p.enlAnchor, fx = p.x, fz = p.z;
      p.enlAnchor = null;
      p.x = p.px = A.x; p.z = p.pz = A.z; p.moveTarget = null;
      const d = this.job3Dmg(slot) * 0.6;
      this.job3Blast(fx, fz, 4, d, slot);
      this.job3Blast(A.x, A.z, 4, d, slot);
      this.enlFx('anchorBack', { x: fx, z: fz, ex: A.x, ez: A.z, r: 4 });
      return true;
    }
    return false;
  },

  enlFx(kind, d = {}) { this.emit('enlFx', Object.assign({ kind, hero: this.cur ? this.cur.pid : 0 }, d)); },
  enlZone(kind, o) {
    const Z = this.enlZones || (this.enlZones = []);
    const z = Object.assign({ id: this.nextId++, kind, pid: this.cur ? this.cur.pid : 0, next: 0 }, o);
    Z.push(z);
    return z;
  },
  enlMine(kind) { const pid = this.cur ? this.cur.pid : 0; return (this.enlZones || []).filter((z) => z.kind === kind && z.pid === pid && this.time <= z.until); },
  /** The subclass's own primer, laid on an enemy (so its chain reaction can go off on it). */
  enlPrime(e, spec) {
    if (!e || e.dead) return;
    const pid = this.cur ? this.cur.pid : 0;
    const mark = (s, lasts) => { e.cmT = this.time + lasts; e.cmPid = pid; e.cmSpec = s; };
    if (spec === 'berserker') mark('berserker', 5);
    else if (spec === 'bulwark') { e.tauntPid = pid; e.tauntT = Math.max(e.tauntT || 0, 4); e.tauntVuln = this.mods.tauntVuln || 0; }
    else if (spec === 'samurai') { for (let i = 0; i < 3; i++) this.job3Touch(e, { wound: true }); }
    else if (spec === 'sharpshooter') { /* (her primer is her dragon, wherever it is: nothing laid here) */ }
    else if (spec === 'windrunner') mark('windrunner', 5);
    else if (spec === 'grovekeeper') mark('grovekeeper', 5);
    else if (spec === 'assassin') { e.exposedT = Math.max(e.exposedT || 0, 4); e.exposedPid = pid; }
    else if (spec === 'shadowdancer') mark('shadowdancer', 5);
    else if (spec === 'corsair') mark('corsair', 6);
    else if (spec === 'pyromancer') { if (this.addBurn) this.addBurn(e, 3); }
    else if (spec === 'frostbinder') { if (this.addFrost) this.addFrost(e, 2); }
    else if (spec === 'leymage') { e.leyMarkT = this.time + 8; e.leyMarkPid = pid; }
    else if (isMenderPath(spec)) mark(spec, 8);
  },
  /** C's "with X" is ready: the bar lights C. */
  enlLinkReady() {
    const p = this.player, spec = p.spec, pid = this.cur ? this.cur.pid : 0;
    if (!this.kit || !this.kit.en2 || !this.abilityUnlocked('en2')) return false;
    switch (spec) {
      case 'whalesinger': case 'soulstitcher': case 'dawnwing': return this.menderLinked();
      case 'berserker': return this.enemies.some((e) => !e.dead && e.enlTether && e.enlTether.pid === pid && e.enlTether.until > this.time);
      case 'bulwark': return this.enlMine('sunwall').length > 0;
      case 'samurai': return p.xGuardT > 0 || this.time - (p.enlCounterAt ?? -99) <= ENL.linkFor;
      case 'sharpshooter': return this.enemies.some((e) => !e.dead && e.enlHeld && e.enlHeld.pid === pid && e.enlHeld.until > this.time);
      case 'windrunner': return this.enlMine('road').length > 0;
      case 'grovekeeper': return this.enlMine('seed').length > 0;
      case 'assassin': return this.enemies.some((e) => !e.dead && e.enlBrand && e.enlBrand.pid === pid && e.enlBrand.until > this.time);
      case 'shadowdancer': return !!(p.enlPuppet && p.enlPuppet.until > this.time && p.enlPuppet.n > 0);
      case 'corsair': return this.enlMine('keg').length > 0 || (this.casks || []).some((c) => c.pid === pid && !c.fuseAt);
      case 'pyromancer': return this.enemies.some((e) => !e.dead && e.enlSeed && e.enlSeed.pid === pid && e.enlSeed.until > this.time);
      case 'frostbinder': return this.enlMine('dome').some((z) => dist(p.x, p.z, z.x, z.z) <= z.r);
      case 'leymage': return !!(p.enlAnchor && p.enlAnchor.until > this.time);
      default: return false;
    }
  },

  /** (castAbility0) X or C goes off. */
  castEnl(slot, def, x, z, a, dmg, range) {
    const p = this.player, spec = p.spec, pid = this.cur.pid;
    if (slot === 'en1') this.guardStart(dmg, def); // (2.63.0)
    else this.cur.bind = { until: this.time + BIND.lasts, ids: [] };
    dmg *= def.k ?? 1; // (each skill's share, set from the average-player bench: test/bench-dps.mjs ENL=2)
    p.facing = a;
    p.castLock = def.lock ?? 0.2;
    const at = (len = range) => { const L = Math.min(dist(x, z, p.x, p.z), len); return this.clampToArena(p.x + dCos(a) * L, p.z + dSin(a) * L, 0.5); };
    const named = (n, xx = p.x, zz = p.z, big = false) => this.job3Name(n, xx, zz, big);
    const linked = slot === 'en2' && this.enlLinkReady();
    if (linked) p.enlLinked = (p.enlLinked || 0) + 1;
    this.emit('cast', { slot, fx: 'enl', enl: def.enl, move: def.move, x: p.x, z: p.z, dir: a, noMove: !def.move });
    if (isMenderPath(spec)) this.menderEnl(def, x, z, a, dmg, at, linked); // sim/menderkit.js
    switch (def.enl) {
      // ---------------------------------------------------------------- Berserker
      case 'tether': {
        const list = this.job3Near(p.x, p.z, range).slice(0, 3);
        for (const e of list) { e.enlTether = { pid, until: this.time + 6 }; this.hitEnemy(e, dmg * 0.4, { source: slot }); this.enlPrime(e, spec); } // (struck first, then Gashed: its own blow sets nothing off)
        this.enlFx('tether', { x: p.x, z: p.z, ids: list.map((e) => e.id), secs: 6 });
        break;
      }
      case 'rush': {
        const end = at(range), sx = p.x, sz = p.z;
        const carried = this.enemies.filter((e) => !e.dead && e.state !== 'spawn' && segDist(e.x, e.z, sx, sz, end.x, end.z) <= 1.6 + e.radius);
        if (linked) for (const e of this.enemies) if (!e.dead && e.enlTether && e.enlTether.pid === pid && e.enlTether.until > this.time && !carried.includes(e)) carried.push(e);
        for (const e of carried) {
          this.hitEnemy(e, dmg * 0.3, { source: slot });
          if (!e.def.boss && !e.dead) { const g = dist(e.x, e.z, end.x, end.z); const ga = dAtan2(end.z - e.z, end.x - e.x); e.kx = dCos(ga) * Math.max(0, g - 1) * 9; e.kz = dSin(ga) * Math.max(0, g - 1) * 9; }
        }
        p.dash = { t: 0, dur: 0.28, sx, sz, ex: end.x, ez: end.z, hit: new Set(), dmg: 0, refunded: true, slot: 'recoil', width: 0 };
        this.delayed.push({ t: 0.32, kind: 'jobEnl', what: 'slam', pid, x: end.x, z: end.z, dmg, linked });
        this.enlFx('rush', { x: sx, z: sz, ex: end.x, ez: end.z });
        break;
      }
      // ---------------------------------------------------------------- Bulwark
      case 'sunwall': {
        const c = at(range), ox = -dSin(a), oz = dCos(a), hw = 4.5;
        const W = this.enlZone('sunwall', { x: c.x, z: c.z, sx: c.x - ox * hw, sz: c.z - oz * hw, ex: c.x + ox * hw, ez: c.z + oz * hw, w: 1.6, until: this.time + 6, reflect: true, dmg: dmg * 0.5, seen: {} });
        this.enlFx('sunwall', { id: W.id, x: c.x, z: c.z, dir: a, hw, secs: 6 });
        break;
      }
      case 'bell': {
        const r = def.radius || 7, ids = [];
        for (const e of this.job3Near(p.x, p.z, r)) {
          ids.push(e.id);
          this.job3Touch(e, { stun: 1 });
          this.hitEnemy(e, dmg, { source: slot });
          if (!e.dead && e.tauntT > 0 && e.tauntPid === pid) this.delayed.push({ t: 0.35, kind: 'jobEnl', what: 'toll', pid, id: e.id, dmg: dmg * 0.6 });
        }
        this.enlFx('bell', { x: p.x, z: p.z, r }); p.bellT = this.time + ((def.burstBuff && def.burstBuff.dur) || 30); p.bellDmg = dmg; // (2.80.0) her combinations toll it again (sim/shieldwork.js)
        if (linked) for (const W of this.enlMine('sunwall')) {
          W.until = this.time;
          this.job3Blast(W.x, W.z, 4, dmg * 0.8, slot, { stun: 1 });
          const wa = dAtan2(W.z - p.z, W.x - p.x), fa = Number.isFinite(wa) ? wa : a;
          for (let k = 1; k <= 3; k++) this.delayed.push({ t: 0.15 * k, kind: 'jobEnl', what: 'wave', pid, x: W.x + dCos(fa) * 2 * k, z: W.z + dSin(fa) * 2 * k, dmg: dmg * 0.4 });
          this.enlFx('wallWave', { x: W.x, z: W.z, dir: fa, len: 6 });
          named('Sunwall tolls', W.x, W.z, true);
        }
        break;
      }
      // ---------------------------------------------------------------- Samurai
      case 'stance': {
        p.castLock = 0.15;
        this.enlFx('stance', { x: p.x, z: p.z, secs: guardSecs(spec) });
        break;
      }
      case 'blossoms': {
        const end = at(range), sx = p.x, sz = p.z;
        const cut = () => { for (const e of this.enemies) if (!e.dead && e.state !== 'spawn' && segDist(e.x, e.z, sx, sz, end.x, end.z) <= 1.6 + e.radius) { this.job3Touch(e, { wound: true }); this.hitEnemy(e, dmg * 0.5, { source: slot }); } };
        cut();
        p.dash = { t: 0, dur: 0.2, sx, sz, ex: end.x, ez: end.z, hit: new Set(), dmg: 0, refunded: true, slot: 'recoil', width: 0 };
        if (linked) { this.delayed.push({ t: 0.32, kind: 'jobEnl', what: 'blossomBack', pid, sx, sz, ex: end.x, ez: end.z, dmg: dmg * 0.5 }); named('Hundred Blossoms, there and back', end.x, end.z, true); }
        this.delayed.push({ t: linked ? 0.8 : 0.5, kind: 'jobEnl', what: 'petals', pid, sx, sz, ex: end.x, ez: end.z, dmg: dmg * 0.4 });
        this.enlFx('blossoms', { x: sx, z: sz, ex: end.x, ez: end.z });
        break;
      }
      // ---------------------------------------------------------------- Sharpshooter
      case 'snare': {
        const c = at(range);
        const S = this.enlZone('snare', { x: c.x, z: c.z, r: 2.5, until: this.time + 8, dmg });
        this.enlFx('snare', { id: S.id, x: c.x, z: c.z, secs: 8 });
        break;
      }
      case 'lance': {
        const L = range, c = dCos(a), s = dSin(a);
        const struck = this.enlLine(p.x, p.z, a, L, 2, dmg, slot);
        let held = null;
        for (const e of struck) {
          if (e.wyrm && e.wyrm.pid === pid && e.wyrm.t > this.time) this.delayed.push({ t: 0.25, kind: 'jobEnl', what: 'erupt', pid, id: e.id, dmg: dmg * 0.5 });
          if (linked && !held && e.enlHeld && e.enlHeld.pid === pid && e.enlHeld.until > this.time) held = e;
        }
        this.enlFx('lance', { x: p.x, z: p.z, ex: p.x + c * L, ez: p.z + s * L });
        if (held) {
          for (const turn of [-0.45, 0.45]) { const b = a + turn; this.enlLine(held.x, held.z, b, 15, 2, dmg * 0.7, slot, held); this.enlFx('lance', { x: held.x, z: held.z, ex: held.x + dCos(b) * 15, ez: held.z + dSin(b) * 15, thin: true }); }
          named('Sky Lance splits', held.x, held.z, true);
        }
        break;
      }
      // ---------------------------------------------------------------- Windrunner
      case 'road': { // (2.16.8) Tailwind Trail: a gust carries you, then the wind follows you (stepEnl keeps the trail on your path)
        const L = range, end = this.clampToArena(p.x + dCos(a) * L, p.z + dSin(a) * L, p.radius);
        for (const e of this.enemies) if (!e.dead && e.state !== 'spawn' && segDist(e.x, e.z, p.x, p.z, end.x, end.z) <= 1.5 + e.radius) { this.hitEnemy(e, dmg * 0.4, { source: slot }); this.enlPrime(e, spec); }
        const sx = p.x, sz = p.z;
        p.dash = { t: 0, dur: 0.22, sx, sz, ex: end.x, ez: end.z, hit: new Set(), dmg: 0, refunded: true, slot, width: 0 };
        p.facing = a;
        const R = this.enlZone('road', { sx, sz, ex: end.x, ez: end.z, w: 3, until: this.time + 8, next: 0.5, trail: true, run: 1 });
        this.enlFx('road', { id: R.id, x: sx, z: sz, ex: end.x, ez: end.z, w: 3, secs: 8, trail: true });
        break;
      }
      case 'storm': {
        const c = at(range), road = this.enlMine('road').find((R) => segDist(c.x, c.z, R.sx, R.sz, R.ex, R.ez) <= R.w / 2 + 1);
        const big = linked && !!road;
        const T = this.enlZone('storm', { x: c.x, z: c.z, r: (def.radius || 5) * (big ? 1.5 : 1), until: this.time + 5, every: big ? 2 / 9 : 1 / 3, dmg: dmg * 0.12, pullNext: 0 });
        this.enlFx('storm', { id: T.id, x: c.x, z: c.z, r: T.r, secs: 5 });
        if (big) named('Eye of Heaven over the road', c.x, c.z, true);
        break;
      }
      // ---------------------------------------------------------------- Grovekeeper
      case 'seeds': {
        const c = at(range);
        const pts = [];
        for (let i = 0; i < 5; i++) { const b = (i / 5) * Math.PI * 2 + a; const s = this.clampToArena(c.x + dCos(b) * 2.6, c.z + dSin(b) * 2.6, 0.5); const Z = this.enlZone('seed', { x: s.x, z: s.z, r: 2.5, until: this.time + 10, dmg: dmg * 0.6 }); pts.push([r1(s.x), r1(s.z), Z.id]); }
        this.enlFx('seeds', { x: c.x, z: c.z, pts, secs: 10 });
        break;
      }
      case 'worldroot': {
        const c = at(range), R = def.radius || 7;
        for (const e of this.job3Near(c.x, c.z, R)) {
          if (!e.def.boss) { const g = Math.max(0, dist(e.x, e.z, c.x, c.z) - 1), ga = dAtan2(c.z - e.z, c.x - e.x); e.kx = dCos(ga) * g * 9; e.kz = dSin(ga) * g * 9; }
          this.job3Touch(e, { root: 1.5 });
          this.hitEnemy(e, dmg * 0.5, { source: slot });
          this.enlPrime(e, spec);
        }
        const spirits = this.turrets.filter((t) => t.pid === pid);
        for (let i = 0; i < spirits.length; i++) this.delayed.push({ t: 0.35 + i * 0.05, kind: 'jobEnl', what: 'volley', pid, x: c.x, z: c.z, sx: spirits[i].x, sz: spirits[i].z, dmg: this.job3Dmg('q') * 0.4 });
        this.enlFx('worldroot', { x: c.x, z: c.z, r: R });
        if (linked) {
          const seeds = this.enlMine('seed').filter((s) => dist(s.x, s.z, c.x, c.z) <= 12);
          for (const s of seeds) { s.until = this.time; this.delayed.push({ t: 0.4, kind: 'jobEnl', what: 'sprout', pid, x: c.x + (s.x - c.x) * 0.3, z: c.z + (s.z - c.z) * 0.3, dmg: s.dmg }); }
          if (seeds.length) named('Worldroot draws the seeds', c.x, c.z, true);
        }
        break;
      }
      // ---------------------------------------------------------------- Assassin
      case 'brand': {
        const t = this.foeFor(x, z, 4, range, range + 2, range);
        if (!t) break; // (2.63.0) nobody to brand: the guard and its waves all the same
        this.hitEnemy(t, dmg * 0.4, { source: slot });
        t.enlBrand = { pid, until: this.time + 6, stored: 0 };
        t.exposedT = Math.max(t.exposedT || 0, 6); t.exposedPid = pid;
        this.enlFx('brand', { x: t.x, z: t.z, id: t.id, secs: 6 });
        break;
      }
      case 'waltz': {
        const list = this.job3Near(p.x, p.z, range).slice(0, 5);
        const brandT = linked ? this.enemies.find((e) => !e.dead && e.enlBrand && e.enlBrand.pid === pid && e.enlBrand.until > this.time) : null;
        const order = brandT ? [...list.filter((e) => e !== brandT).slice(0, 4), brandT, brandT] : list;
        if (!order.length) { this.emit('noTarget', { slot, x: p.x, z: p.z }); p.cd[slot] = 0; break; }
        p.enlWaltz = { home: { x: p.x, z: p.z }, n: order.length };
        p.hideT = Math.max(p.hideT || 0, 0.14 * order.length + 0.1);
        order.forEach((e, i) => this.delayed.push({ t: 0.12 * (i + 1), kind: 'jobEnl', what: 'waltz', pid, id: e.id, dmg: dmg * 0.45, last: i === order.length - 1, brand: !!brandT && e === brandT && i === order.length - 1 }));
        this.delayed.push({ t: 0.12 * (order.length + 1), kind: 'jobEnl', what: 'waltzHome', pid });
        if (brandT) named('Shadow Waltz ends on the brand', brandT.x, brandT.z, true);
        break;
      }
      // ---------------------------------------------------------------- Shadowdancer
      case 'puppet': {
        p.enlPuppet = { x: r1(p.x), z: r1(p.z), until: this.time + 8, n: 4, twice: false };
        this.enlFx('puppet', { x: p.x, z: p.z, secs: 8 });
        p.enlPuppet.dmg = dmg * 0.35;
        { const t = this.job3Near(p.x, p.z, 14)[0]; if (t) { this.hitEnemy(t, dmg * 0.35, { source: slot }); this.enlPrime(t, spec); this.enlFx('puppetThrow', { x: p.x, z: p.z, ex: t.x, ez: t.z, n: 1 }); } } // as it rises, it throws once
        break;
      }
      case 'gate': {
        const g = at(range), fx = p.x, fz = p.z;
        const kunai = dmg * 0.22;
        const goers = [{ x: fx, z: fz, me: true }, ...this.shadows.filter((s) => s.pid === pid)];
        if (linked && p.enlPuppet) { goers.push(p.enlPuppet); p.enlPuppet.twice = true; }
        const pts = [];
        goers.forEach((o, i) => {
          for (const e of this.enemies) if (!e.dead && e.state !== 'spawn' && segDist(e.x, e.z, o.x, o.z, g.x, g.z) <= 1.2 + e.radius) this.hitEnemy(e, kunai, { source: slot });
          pts.push([r1(o.x), r1(o.z)]);
          const k = (i / Math.max(1, goers.length)) * Math.PI * 2;
          if (!o.me) { o.x = Math.round((g.x + dCos(k) * 1.6) * 100) / 100; o.z = Math.round((g.z + dSin(k) * 1.6) * 100) / 100; }
          const t = this.job3Near(g.x, g.z, 10)[0];
          if (t) this.hitEnemy(t, kunai, { source: slot });
        });
        p.x = p.px = g.x; p.z = p.pz = g.z; p.moveTarget = null;
        this.enlFx('gate', { x: g.x, z: g.z, pts });
        if (linked) named('The puppet steps through', g.x, g.z, true);
        break;
      }
      // ---------------------------------------------------------------- Corsair
      case 'keg': {
        const L = Math.min(range, Math.max(3, dist(x, z, p.x, p.z)));
        let stop = null;
        for (let d = 1; d <= L && !stop; d += 0.5) { const qx = p.x + dCos(a) * d, qz = p.z + dSin(a) * d; stop = this.enemies.find((e) => !e.dead && e.state !== 'spawn' && dist(e.x, e.z, qx, qz) <= e.radius + 0.6) ? { x: qx, z: qz } : null; }
        const c = this.clampToArena(stop ? stop.x : p.x + dCos(a) * L, stop ? stop.z : p.z + dSin(a) * L, 0.5);
        if (stop) { const hitE = this.job3Near(c.x, c.z, 1.5)[0]; if (hitE) this.hitEnemy(hitE, dmg * 0.4, { source: slot }); } // it rolls into the first enemy
        const K = this.enlZone('keg', { x: c.x, z: c.z, until: this.time + 10, dmg });
        this.enlFx('keg', { id: K.id, x: p.x, z: p.z, ex: c.x, ez: c.z, secs: 10 });
        break;
      }
      case 'kraken': {
        const c = at(range), list = this.job3Near(c.x, c.z, range).slice(0, 5);
        for (const e of list) {
          const rigged = e.cmT > this.time && e.cmPid === pid && e.cmSpec === 'corsair';
          this.job3Touch(e, { stun: 1 });
          this.hitEnemy(e, dmg * 0.6, { source: slot });
          if (rigged && !e.dead) this.delayed.push({ t: 0.3, kind: 'jobEnl', what: 'slam2', pid, id: e.id, dmg: dmg * 0.6 });
          this.enlPrime(e, spec);
        }
        this.enlFx('kraken', { x: c.x, z: c.z, pts: list.map((e) => [r1(e.x), r1(e.z)]) });
        if (linked && list.length) {
          const kegs = this.enlMine('keg').filter((k) => dist(k.x, k.z, c.x, c.z) <= 11), casks = (this.casks || []).filter((k) => k.pid === pid && !k.fuseAt && dist(k.x, k.z, c.x, c.z) <= 11);
          let i = 0;
          for (const k of [...kegs, ...casks]) {
            const tgt = list[i++ % list.length];
            if (kegs.includes(k)) k.until = this.time; else k.fuseAt = this.time + 999; // (the hurled cask goes off where it lands, not where it lay)
            this.delayed.push({ t: 0.45, kind: 'jobEnl', what: 'hurl', pid, x: tgt.x, z: tgt.z, fx: k.x, fz: k.z, dmg: kegs.includes(k) ? k.dmg : k.dmg * 1.5, keg: kegs.includes(k), cask: casks.includes(k) ? k.id : null });
          }
          if (i) named('The kraken hurls the powder', c.x, c.z, true);
        }
        break;
      }
      // ---------------------------------------------------------------- Pyromancer
      case 'seed': {
        const t = this.foeFor(x, z, 4, range, range + 2, range);
        if (!t) break; // (2.63.0)
        t.enlSeed = { pid, until: this.time + 8, n: 0, dmg };
        this.hitEnemy(t, dmg * 0.4, { source: slot });
        this.enlFx('seed', { x: t.x, z: t.z, id: t.id, secs: 8 });
        break;
      }
      case 'sunfall': {
        const c = at(range), R = def.radius || 6;
        const seed = linked ? this.enemies.find((e) => !e.dead && e.enlSeed && e.enlSeed.pid === pid && e.enlSeed.until > this.time && dist(e.x, e.z, c.x, c.z) <= R + e.radius) : null;
        this.delayed.push({ t: 0.7, kind: 'jobEnl', what: 'sun', pid, x: c.x, z: c.z, r: R, dmg, burnFor: seed ? 8 : 4, seed: seed ? seed.id : null });
        this.enlFx('sunfall', { x: c.x, z: c.z, r: R, delay: 0.7 });
        break;
      }
      // ---------------------------------------------------------------- Frostbinder
      case 'dome': {
        const c = at(range);
        const D = this.enlZone('dome', { x: c.x, z: c.z, r: def.radius || 5, until: this.time + 5, reflect: true, dmg: dmg * 0.15 });
        this.enlFx('dome', { id: D.id, x: c.x, z: c.z, r: D.r, secs: 5 });
        break;
      }
      case 'zero': {
        const dome = linked ? this.enlMine('dome').find((Z) => dist(p.x, p.z, Z.x, Z.z) <= Z.r) : null;
        this.delayed.push({ t: 0.5, kind: 'jobEnl', what: 'zero', pid, x: p.x, z: p.z, r: def.radius || 8, dmg, dome: dome ? { x: dome.x, z: dome.z, r: dome.r } : null });
        if (dome) dome.until = this.time + 0.5;
        this.enlFx('zeroGather', { x: p.x, z: p.z, r: def.radius || 8, delay: 0.5 });
        break;
      }
      // ---------------------------------------------------------------- Ley Mage
      case 'anchor': {
        p.enlAnchor = { x: r1(p.x), z: r1(p.z), until: this.time + 10 };
        this.job3Blast(p.x, p.z, 4, dmg * 0.5, slot); // it strikes as it sets
        for (const e of this.job3Near(p.x, p.z, 5)) this.enlPrime(e, spec);
        this.enlFx('anchor', { x: p.x, z: p.z, secs: 10 });
        break;
      }
      case 'converge': {
        const c = at(range), A = linked && p.enlAnchor ? p.enlAnchor : null;
        const from = [0, 2.094, 4.189].map((k) => ({ x: c.x + dCos(a + Math.PI + k) * 9, z: c.z + dSin(a + Math.PI + k) * 9 }));
        if (A) from.push({ x: A.x, z: A.z });
        this.delayed.push({ t: 0.4, kind: 'jobEnl', what: 'converge', pid, x: c.x, z: c.z, from, dmg });
        this.enlFx('converge', { x: c.x, z: c.z, pts: from.map((f) => [r1(f.x), r1(f.z)]), delay: 0.4 });
        if (A) named('The anchor answers', c.x, c.z, true);
        break;
      }
      default: break;
    }
  },

  /** Everything along a line from (x, z) at angle a, length L, width W: struck once each. Returns the struck. */
  enlLine(x, z, a, L, W, dmg, slot, skip = null) {
    const c = dCos(a), s = dSin(a), out = [];
    for (const e of this.enemies) {
      if (e.dead || e.state === 'spawn' || e === skip) continue;
      const rx = e.x - x, rz = e.z - z, along = rx * c + rz * s;
      if (along < -e.radius || along > L + e.radius || Math.abs(rz * c - rx * s) > W / 2 + e.radius) continue;
      this.hitEnemy(e, dmg, { source: slot });
      out.push(e);
    }
    return out;
  },

  /** (Shadowdancer) The puppet answers a skill with a kunai (or two). */
  enlPuppetAnswer() {
    const p = this.player, P = p.enlPuppet;
    if (!P || this.time > P.until || !(P.n > 0)) { if (P && (this.time > P.until || !(P.n > 0))) p.enlPuppet = null; return; }
    P.n--;
    const t = this.job3Near(P.x, P.z, 14)[0];
    if (!t) return;
    const d = P.dmg || 0;
    for (let k = 0; k < (P.twice ? 2 : 1) && !t.dead; k++) this.hitEnemy(t, d, { source: 'en1' });
    this.enlPrime(t, 'shadowdancer');
    this.enlFx('puppetThrow', { x: P.x, z: P.z, ex: t.x, ez: t.z, n: P.twice ? 2 : 1 });
    if (P.n <= 0) p.enlPuppet = null;
  },

  /** (2.63.0) X goes off: nothing touches the hero for a while, and waves go out from them (guardStep). */
  guardStart(dmg, def) {
    const p = this.player, secs = guardSecs(p.spec);
    p.xGuardT = secs;
    this.cur.guard = { next: 0.2, left: Math.round(secs / GUARD.every), dmg: (dmg * GUARD.total * (def.wave || 1)) / Math.round(secs / GUARD.every), slot: 'en1', n: 0 };
    if (p.stunT > 0) p.stunT = 0;
    if (p.rootT > 0) p.rootT = 0;
    this.enlFx('guard', { x: p.x, z: p.z, secs, spec: p.spec });
  },
  guardStep(dt) {
    const p = this.player, G = this.cur && this.cur.guard;
    if (p.xGuardT > 0) { p.xGuardT = Math.max(0, p.xGuardT - dt); if (p.dead) p.xGuardT = 0; }
    if (!G) return;
    if (p.dead) { this.cur.guard = null; return; }
    G.next -= dt;
    if (G.next <= 0 && G.left > 0) {
      G.next += GUARD.every; G.left--; G.n++;
      const sam = p.spec === 'samurai';
      for (const e of this.job3Near(p.x, p.z, GUARD.r)) { if (sam && G.n <= 3) this.job3Touch(e, { wound: true }); this.hitEnemy(e, G.dmg, { source: G.slot, wave: true }); }
      if (isMenderPath(p.spec)) this.menderWave(false);
      this.enlFx('guardWave', { x: p.x, z: p.z, r: GUARD.r, spec: p.spec, n: G.n });
    }
    if (p.xGuardT > 0) return;
    this.cur.guard = null;
    if (p.spec === 'samurai') { // Mirror Stance ends in one great cut
      for (const e of this.job3Near(p.x, p.z, 9)) this.hitEnemy(e, G.dmg * 2.5, { source: G.slot, wave: true });
      p.enlCounterAt = this.time;
      this.enlFx('counter', { x: p.x, z: p.z, r: 9 });
    }
    if (isMenderPath(p.spec)) this.menderWave(true);
    this.enlFx('guardEnd', { x: p.x, z: p.z, spec: p.spec });
  },

  /** (2.63.0) C has struck `e`: it is held where it stands, a boss once in BIND.free seconds. */
  bindFoe(e) {
    const B = this.cur && this.cur.bind;
    if (!B || this.time > B.until || e.dead || B.ids.includes(e.id) || e.tide || e.trial) return;
    if (!e.def.boss || e.def.dummy) {
      B.ids.push(e.id);
      if (!e.def.dummy && !e.def.still) this.stun(e, BIND.foe);
      return void this.emit('bound', { id: e.id, x: e.x, z: e.z, secs: BIND.foe, spec: this.player.spec });
    }
    if (e.shiftT > 0 || e.mech || e.lairHold || e.offerT > 0 || e.state === 'spawn' || e.state === 'waiting') return; // (its next blow may hold it)
    B.ids.push(e.id);
    if (this.time < (e.bindFree || 0)) return void this.emit('bindNo', { id: e.id, x: e.x, z: e.z, left: Math.ceil(e.bindFree - this.time), hero: this.cur.pid });
    const secs = BIND.boss + Math.max(0, e.brokenT || 0);
    e.bindTill = Math.round((this.time + secs) * 100) / 100;
    e.bindFree = Math.round((e.bindTill + BIND.free) * 100) / 100;
    this.stun(e, secs);
    this.emit('bossBound', { id: e.id, x: e.x, z: e.z, secs, spec: this.player.spec });
  },

  /** (hitEnemy, after the blow) What X and C leave on enemies: the tether, the brand, the seed; the keg and the road. */
  enlOnHit(e, dmg, opts) {
    const p = this.player, pid = this.cur ? this.cur.pid : 0, src = opts.source;
    if (src === 'en2' && !opts.dot && dmg > 0) this.bindFoe(e); // (2.63.0)
    if (opts.enl || opts.dot || !src || !(dmg > 0)) return;
    if (e.enlTether && e.enlTether.pid === pid && e.enlTether.until > this.time) {
      for (const o of this.enemies) if (o !== e && !o.dead && o.enlTether && o.enlTether.pid === pid && o.enlTether.until > this.time) { this.hitEnemy(o, dmg * 0.25, { source: src, enl: true, chainEcho: true, raw: true, canCrit: false }); o.cmT = Math.max(o.cmT || 0, this.time + 1); }
    }
    if (e.enlBrand && e.enlBrand.pid === pid && e.enlBrand.until > this.time) {
      e.enlBrand.stored += dmg / 4;
      if (e.dead) this.enlBrandBurst(e);
    }
    if (e.enlSeed && e.enlSeed.pid === pid && e.enlSeed.until > this.time && src !== 'basic' && !opts.basic && opts.source !== 'burn') {
      const S = e.enlSeed, capped = e.burnT > 0 && (e.burnStacks || 0) >= (e.burnCap || this.burnCap());
      if (S.seq !== this.castSeq) {
        S.seq = this.castSeq;
        S.n++;
        if (S.n >= 3 || capped) this.enlSeedErupt(e);
        else { this.job3Blast(e.x, e.z, 2.5, S.dmg * 0.3, 'en1', { burn: 2, enl: true }); this.enlFx('seedFlare', { x: e.x, z: e.z, n: S.n }); }
      }
    }
    if (p.spec === 'corsair' && src === 'q') for (const K of this.enlMine('keg')) if (dist(K.x, K.z, e.x, e.z) <= 3.5) this.enlKegBlow(K);
    if (opts.basic && !opts.job && this.enlMine('road').some((R) => (R.trail ? R.run >= 1.5 : segDist(p.x, p.z, R.sx, R.sz, R.ex, R.ez) <= R.w / 2 + 0.5))) { // (2.16.8) the Trail: while she runs
      const o = this.job3Near(e.x, e.z, 10, e)[0];
      if (o) { this.hitEnemy(o, dmg * 0.6, { source: 'basic', enl: true, raw: true, canCrit: false }); this.enlFx('roadArrow', { x: e.x, z: e.z, ex: o.x, ez: o.z }); }
      if (p.spec === 'windrunner' && (p.gale || 0) < 150) p.gale = Math.min(150, (p.gale || 0) + 1);
    }
  },
  enlBrandBurst(e) {
    const B = e.enlBrand;
    if (!B) return;
    e.enlBrand = null;
    const amount = B.stored;
    if (!(amount >= 1)) return;
    for (const o of this.job3Near(e.x, e.z, 4)) this.hitEnemy(o, amount, { source: 'en1', enl: true, chainEcho: true, raw: true, canCrit: false });
    this.job3Name('Blackbrand bursts', e.x, e.z, true);
    this.enlFx('brandBurst', { x: e.x, z: e.z, r: 4 });
  },
  enlSeedErupt(e) {
    const S = e.enlSeed;
    if (!S) return;
    e.enlSeed = null;
    this.job3Blast(e.x, e.z, 5, S.dmg * 1.5, 'en1', { burn: 4, enl: true });
    this.job3Name('Fire Seed erupts', e.x, e.z, true);
    this.enlFx('seedErupt', { x: e.x, z: e.z, r: 5 });
  },
  enlKegBlow(K) {
    if (!K || K.gone) return;
    K.gone = true; K.until = this.time;
    this.job3Blast(K.x, K.z, 6, K.dmg * 1.8, 'en1', { mark: { spec: 'corsair', lasts: 6 }, enl: true });
    for (const c of this.casks || []) if (c.pid === K.pid && !c.fuseAt && dist(c.x, c.z, K.x, K.z) <= 12) c.fuseAt = this.time + 0.15;
    this.job3Name('Powder Keg', K.x, K.z, true);
    this.enlFx('kegBlow', { x: K.x, z: K.z, r: 6 });
  },

  /** Each step, for the hero: X's and C's things on the ground, the brands and seeds running out. */
  enlStep(dt) {
    const p = this.player, pid = this.cur ? this.cur.pid : 0, Z = this.enlZones;
    this.guardStep(dt); // (2.63.0)
    if (p.enlPuppet && this.time > p.enlPuppet.until) p.enlPuppet = null;
    if (p.enlAnchor && this.time > p.enlAnchor.until) p.enlAnchor = null;
    for (const e of this.enemies) {
      if (e.enlBrand && e.enlBrand.pid === pid && (this.time > e.enlBrand.until || e.dead)) this.enlBrandBurst(e);
      if (e.enlSeed && e.enlSeed.pid === pid && this.time > e.enlSeed.until) e.enlSeed = null;
      if (e.enlTether && e.enlTether.pid === pid && e.enlTether.until > this.time) { e.cmT = Math.max(e.cmT || 0, this.time + 0.5); e.cmPid = pid; e.cmSpec = 'berserker'; }
    }
    if (!Z || !Z.length) return;
    for (let i = Z.length - 1; i >= 0; i--) {
      const z = Z[i];
      if (z.pid !== pid) continue;
      if (this.time > z.until) { Z.splice(i, 1); this.enlFx('zoneEnd', { id: z.id, kind: z.kind }); continue; }
      if (z.reflect) this.enlReflect(z);
      z.next -= dt;
      if (z.kind === 'sunwall') {
        for (const e of this.enemies) {
          if (e.dead || e.state === 'spawn' || segDist(e.x, e.z, z.sx, z.sz, z.ex, z.ez) > z.w / 2 + e.radius) continue;
          if (z.seen[e.id]) continue; // (once for each enemy that crosses it)
          z.seen[e.id] = 1;
          this.hitEnemy(e, z.dmg, { source: 'en1' });
          this.enlPrime(e, 'bulwark');
        }
      } else if (z.kind === 'snare') {
        const e = this.job3Near(z.x, z.z, z.r)[0];
        if (e) {
          z.until = this.time;
          e.enlHeld = { pid, until: this.time + 2 };
          this.job3Touch(e, { root: 2 });
          if (!e.def.boss && !e.def.heavy) this.stun(e, 2);
          this.hitEnemy(e, z.dmg, { source: 'en1' });
          if (!e.dead) this.enlPrime(e, 'sharpshooter');
          this.job3Name('Wyrm Snare', e.x, e.z);
          this.enlFx('snareShut', { x: z.x, z: z.z, id: e.id });
        }
      } else if (z.kind === 'road') {
        if (z.trail) { // (2.16.8) the trail: the path its Windrunner ran in the last 1.2 s; `run`: how far (it is "on" while she moves)
          const h = this.heroByPid(z.pid) || (!this.party ? this.cur : null), hp = h && h.player;
          if (hp && hp.trail && hp.trail.length) {
            const back = hp.trail.find((q) => q.t >= this.time - 1.2) || hp.trail[0];
            z.sx = back.x; z.sz = back.z; z.ex = hp.x; z.ez = hp.z;
            z.run = dHypot(hp.x - back.x, hp.z - back.z);
          }
        }
        if (z.next <= 0) { z.next = 0.5; for (const e of this.enemies) if (!e.dead && e.state !== 'spawn' && segDist(e.x, e.z, z.sx, z.sz, z.ex, z.ez) <= z.w / 2 + e.radius) this.enlPrime(e, 'windrunner'); }
      } else if (z.kind === 'storm') {
        if (z.next <= 0) {
          z.next = z.every;
          const list = this.job3Near(z.x, z.z, z.r);
          if (list.length) { const e = list[(z.k = (z.k || 0) + 1) % list.length]; this.hitEnemy(e, z.dmg, { source: 'en2' }); this.enlFx('stormBolt', { x: e.x, z: e.z }); }
        }
        z.pullNext -= dt;
        if (z.pullNext <= 0) {
          z.pullNext = 1;
          for (const e of this.job3Near(z.x, z.z, 8)) if (!e.def.boss && e.cmT > this.time && e.cmPid === pid && e.cmSpec === 'windrunner') { const g = Math.min(2.5, Math.max(0, dist(e.x, e.z, z.x, z.z) - 1)), ga = dAtan2(z.z - e.z, z.x - e.x); e.kx = dCos(ga) * g * 9; e.kz = dSin(ga) * g * 9; }
        }
      } else if (z.kind === 'seed') {
        const e = this.job3Near(z.x, z.z, z.r)[0];
        if (e) { z.until = this.time; this.enlSprout(z.x, z.z, z.dmg); }
      } else if (z.kind === 'sunfire') {
        if (z.next <= 0) { z.next = 0.5; this.job3Blast(z.x, z.z, z.r, 0, 'en2', { burn: 1 }); }
      } else if (z.kind === 'dome') {
        if (z.next <= 0) { z.next = 1; for (const e of this.job3Near(z.x, z.z, z.r)) { if (z.dmg) this.hitEnemy(e, z.dmg, { source: 'en1' }); this.job3Touch(e, { frost: 1, slow: 0.3, slowT: 1.2 }); } }
      }
    }
  },
  enlSprout(x, z, dmg) {
    this.job3Blast(x, z, 3, dmg, 'en1', { root: 1, mark: { spec: 'grovekeeper', lasts: 5 }, enl: true });
    this.enlFx('sprout', { x, z, r: 3 });
  },
  /** Enemy shots reaching a wall or dome of yours are turned back as yours. */
  enlReflect(z) {
    const h = this.cur, p = this.player;
    for (const pr of this.projectiles) {
      if (pr.owner !== 'enemy' || pr.reflected || pr.dead) continue;
      const inside = z.kind === 'sunwall' ? segDist(pr.x, pr.z, z.sx, z.sz, z.ex, z.ez) <= z.w / 2 + (pr.radius || 0.3) : dist(pr.x, pr.z, z.x, z.z) <= z.r;
      if (!inside) continue;
      pr.vx = -pr.vx * 1.5; pr.vz = -pr.vz * 1.5;
      pr.owner = 'player'; pr.reflected = true; pr.walled = true; pr.pid = h.pid; pr.life = 3;
      pr.dmg = pr.dmg * 2.5 + p.stats.ad;
      this.emit('reflect', { x: pr.x, z: pr.z });
    }
  },

  /** X's and C's delayed blows (runJobDelayed hands kind 'jobEnl' here), as the hero who set them. */
  enlDelayed(d) {
    const h = d.pid != null ? this.heroByPid(d.pid) : null;
    const go = () => {
      const p = this.player, spec = p.spec;
      switch (d.what) {
        case 'slam': {
          const tethered = [];
          for (const e of this.job3Near(d.x, d.z, 6)) {
            const gashed = e.cmT > this.time && e.cmPid === this.cur.pid && e.cmSpec === 'berserker';
            this.hitEnemy(e, d.dmg * (gashed ? 1.5 : 1), { source: 'en2' });
            if (d.linked && e.enlTether && e.enlTether.pid === this.cur.pid && !e.dead) tethered.push(e);
          }
          for (const e of tethered) { this.hitEnemy(e, d.dmg, { source: 'en2' }); e.enlTether = null; }
          if (tethered.length) this.job3Name('The tether snaps', d.x, d.z, true);
          this.enlFx('slam', { x: d.x, z: d.z, r: 6 });
          break;
        }
        case 'toll': { const e = this.enemyById(d.id); if (e && !e.dead) { this.hitEnemy(e, d.dmg, { source: 'en2' }); this.enlFx('toll', { x: e.x, z: e.z }); } break; }
        case 'wave': this.job3Blast(d.x, d.z, 3, d.dmg, 'en2'); this.enlFx('waveStep', { x: d.x, z: d.z }); break;
        case 'blossomBack': {
          for (const e of this.enemies) if (!e.dead && e.state !== 'spawn' && segDist(e.x, e.z, d.sx, d.sz, d.ex, d.ez) <= 1.6 + e.radius) { this.job3Touch(e, { wound: true }); this.hitEnemy(e, d.dmg, { source: 'en2' }); }
          p.dash = { t: 0, dur: 0.2, sx: p.x, sz: p.z, ex: d.sx, ez: d.sz, hit: new Set(), dmg: 0, refunded: true, slot: 'recoil', width: 0 };
          this.enlFx('blossoms', { x: d.ex, z: d.ez, ex: d.sx, ez: d.sz });
          break;
        }
        case 'petals': {
          const pts = [];
          for (const e of this.enemies) {
            if (e.dead || e.state === 'spawn' || !(e.woundT > 0) || e.woundPid !== this.cur.pid || segDist(e.x, e.z, d.sx, d.sz, d.ex, d.ez) > 5 + e.radius) continue;
            this.hitEnemy(e, d.dmg * Math.min(3, e.woundN || 1), { source: 'en2' });
            pts.push([r1(e.x), r1(e.z)]);
          }
          this.enlFx('petals', { x: d.ex, z: d.ez, pts });
          break;
        }
        case 'erupt': { const e = this.enemyById(d.id); if (e) { this.job3Blast(e.x, e.z, 3, d.dmg, 'en2', { enl: true }); this.enlFx('erupt', { x: e.x, z: e.z, r: 3 }); } break; }
        case 'volley': {
          const t = this.job3Near(d.x, d.z, 6)[0];
          if (t) { for (let k = 0; k < 3 && !t.dead; k++) this.hitEnemy(t, d.dmg, { source: 'en2', turret: true }); this.enlFx('volley', { x: d.sx, z: d.sz, ex: t.x, ez: t.z }); }
          break;
        }
        case 'sprout': this.enlSprout(d.x, d.z, d.dmg); break;
        case 'waltz': {
          const e = this.enemyById(d.id);
          if (!e || e.dead) break;
          const a = (this.time * 7) % (Math.PI * 2), at = this.clampToArena(e.x + dCos(a) * (e.radius + 0.8), e.z + dSin(a) * (e.radius + 0.8), p.radius);
          const fx = p.x, fz = p.z;
          p.x = p.px = at.x; p.z = p.pz = at.z; p.facing = dAtan2(e.z - p.z, e.x - p.x);
          const exposed = e.exposedT > 0 && (e.exposedPid == null || e.exposedPid === this.cur.pid);
          this.hitEnemy(e, d.dmg, { source: 'en2', forceCrit: exposed });
          if (d.brand && e.enlBrand) this.enlBrandBurst(e);
          this.enlFx('waltzStep', { x: fx, z: fz, ex: at.x, ez: at.z, tx: e.x, tz: e.z });
          break;
        }
        case 'waltzHome': {
          const W = p.enlWaltz;
          if (W) { p.x = p.px = W.home.x; p.z = p.pz = W.home.z; p.enlWaltz = null; this.enlFx('waltzHome', { x: p.x, z: p.z }); }
          break;
        }
        case 'slam2': { const e = this.enemyById(d.id); if (e && !e.dead) { this.hitEnemy(e, d.dmg, { source: 'en2' }); this.enlFx('slam2', { x: e.x, z: e.z }); } break; }
        case 'hurl': {
          this.job3Blast(d.x, d.z, d.keg ? 6 : 3, d.dmg * (d.keg ? 1.8 : 1), d.keg ? 'en1' : 'q', { mark: { spec: 'corsair', lasts: 6 }, enl: true });
          if (d.cask != null && this.casks) { const i = this.casks.findIndex((c) => c.id === d.cask); if (i >= 0) { this.casks.splice(i, 1); this.emit('cask', { k: 'boom', id: d.cask, x: d.x, z: d.z, radius: 3 }); } }
          this.enlFx('hurl', { x: d.fx, z: d.fz, ex: d.x, ez: d.z, keg: d.keg });
          break;
        }
        case 'sun': {
          this.job3Blast(d.x, d.z, d.r, d.dmg, 'en2', { burn: 6 });
          this.enlZone('sunfire', { x: d.x, z: d.z, r: d.r, until: this.time + d.burnFor });
          if (d.seed != null) { const e = this.enemyById(d.seed); if (e && e.enlSeed) this.enlSeedErupt(e); }
          this.enlFx('sunLand', { x: d.x, z: d.z, r: d.r, secs: d.burnFor });
          break;
        }
        case 'zero': {
          const hit = new Set();
          const freeze = (e, k) => { if (hit.has(e.id)) return; hit.add(e.id); const n = Math.min(6, e.frostT > 0 ? e.frostStacks || 0 : 0); this.job3Touch(e, { stun: 1.5 }); this.hitEnemy(e, d.dmg * k * (1 + 0.15 * n), { source: 'en2' }); };
          for (const e of this.job3Near(d.x, d.z, d.r)) freeze(e, 1);
          if (d.dome) {
            for (const e of this.job3Near(d.dome.x, d.dome.z, d.dome.r)) freeze(e, 1);
            const beyond = this.job3Near(d.dome.x, d.dome.z, d.dome.r + 8).filter((e) => !hit.has(e.id)).slice(0, 6);
            for (const e of beyond) { this.hitEnemy(e, d.dmg * 0.4, { source: 'en2' }); if (this.addFrost) this.addFrost(e, 2); }
            this.job3Name('Mirror Ice shatters', d.dome.x, d.dome.z, true);
            this.enlFx('domeShatter', { x: d.dome.x, z: d.dome.z, r: d.dome.r, pts: beyond.map((e) => [r1(e.x), r1(e.z)]) });
          }
          this.enlFx('zero', { x: d.x, z: d.z, r: d.r });
          break;
        }
        case 'converge': {
          for (const f of d.from) {
            const a = dAtan2(d.z - f.z, d.x - f.x), L = dist(f.x, f.z, d.x, d.z);
            const c = dCos(a), s = dSin(a);
            for (const e of this.enemies) {
              if (e.dead || e.state === 'spawn') continue;
              const rx = e.x - f.x, rz = e.z - f.z, along = rx * c + rz * s;
              if (along < -e.radius || along > L + e.radius || Math.abs(rz * c - rx * s) > 0.9 + e.radius) continue;
              const marked = e.leyMarkT > this.time && e.leyMarkPid === this.cur.pid;
              this.hitEnemy(e, d.dmg * 0.35 * (marked ? 1.3 : 1), { source: 'en2' });
            }
          }
          for (const e of this.job3Near(d.x, d.z, 4)) { this.hitEnemy(e, d.dmg * 0.6, { source: 'en2' }); this.enlPrime(e, 'leymage'); }
          this.enlFx('convergeBurst', { x: d.x, z: d.z, r: 4 });
          break;
        }
        default: break;
      }
    };
    if (h && h !== this.cur) this.as(h, go);
    else go();
    return true;
  },
};
