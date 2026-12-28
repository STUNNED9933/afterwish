// (1.74.38) Job Advancement, version 3 (docs/design/jobs-2.md). Ko Ko: "job advancement should additionally buff the
// ultimate and add even more chain effects and combo rotations", with his rules: nothing that lengthens autopilot,
// nothing that plays itself, every change a real change in play or a real convenience; and (1.74.37) no share of a
// boss's health, ever.
//
// Each advanced subclass gets, besides its key-skill perks (sim/jobs.js, where the old passives are replaced by `perks`
// below, each of them a change to one of its keys):
//   ult    its ultimate awakened
//   chain  a chain reaction of its own: one of its skills striking an enemy its kit has primed
//   rot    a combo rotation: these keys in this order, each within ROT.window seconds of the last, end in a finisher
//          (the bar lights the next key)
// All of it only while advanced (w.jobOn()). Every blow it adds is flagged `job` (it sets nothing else off).
import { on, M_JOB3 } from './menderpaths.js';
import { isMenderPath } from './menderkit.js';
import { dHypot, dAtan2, dCos, dSin } from './dmath.js';

const dist = (ax, az, bx, bz) => dHypot(ax - bx, az - bz);
const r1 = (v) => Math.round(v * 10) / 10;
/** How far a point is from a segment. */
const segDist = (x, z, ax, az, bx, bz) => {
  const vx = bx - ax, vz = bz - az, L2 = vx * vx + vz * vz;
  const t = L2 > 1e-6 ? Math.max(0, Math.min(1, ((x - ax) * vx + (z - az) * vz) / L2)) : 0;
  return dist(x, z, ax + vx * t, az + vz * t);
};
export const ROT = { window: 3 };
const ROT_KEYS = new Set(['q', 'w', 'e', 'r', 'z']);

/**
 * `dmg`: the general step up (sim/jobs.js), measured again so that with all of this an average player lands about a third
 * up on a boss (test/bench-dps.mjs AVG=1 JOB=1; JOBDMG=1 shows what the job's own effects add alone).
 * `drop`: the version-1 perks this replaces (passives, or a perk the awakened ultimate now holds). `perks`: the new key
 * perks. `formTime`: seconds more of the bossing form (the ultimate's). Every text is what the player reads.
 */
export const JOB3 = {
  berserker: {
    dmg: 1.1,
    drop: ['Blood Moon'],
    perks: [{ name: 'Blood Tide', key: 'E', text: 'Breakthrough leaves a trail of blood behind you for 3 seconds: every enemy in it is Gashed (as Rend does) and slowed 30%.' }],
    ult: { name: 'Oathbreaker', text: 'The wave Crimson Oath goes out in is twice as hard: from half of Bloodletter to three times it, the longer the Oath burned (full at 20 seconds).' },
    chain: { name: 'Blood Pool', text: 'Bloodletter or Whirlwind striking a Gashed enemy spills a pool of blood under it for 4 seconds: standing in it heals you 2% of your health a second, and your next Bloodletter strikes 30% harder.' },
    rot: { seq: ['z', 'q', 'w'], name: 'Red Requiem', text: 'Rend, Bloodletter, then Whirlwind: the spin ends in a slam that bursts every Gash within 9 m (each Gashed enemy takes 180% of Rend, and the Gash is spent).' },
  },
  bulwark: {
    dmg: 0.94,
    drop: [],
    perks: [],
    ult: { name: 'Bastion', text: "Hold the Line's ring stands 3 seconds longer, and while it stands every blow you parry strikes back at every enemy within 8 m (150% of Cleave)." },
    chain: { name: 'Dawn Mark', text: 'Cleave striking a Taunted enemy leaves a Dawn Mark on it; your next Cleave turns every Dawn Mark into a pillar of light (20% of that Cleave).' },
    rot: { seq: ['z', 'q', 'w'], name: 'Dawnfall', text: 'Shield Bash, Cleave, then Shield Stomp: a column of light falls where you stand (6 m, 80% of Cleave), stunning what it strikes (bosses are slowed) and shielding you and every friend within 8 m for 15% of their health for 6 seconds.' },
  },
  samurai: {
    dmg: 1.04,
    drop: ['Still Water'], formTime: 4,
    perks: [{ name: 'Echo Step', key: 'E', text: 'A moment after Swift Step an image of you walks it again: everything on the path takes 60% of Iai Slash and an Open Wound.' }],
    ult: { name: "Saint's Memory", text: 'The Sword Saint lasts 4 seconds longer, and every Iai Slash drawn in it is remembered: its finale cuts every enemy within 30 m once more for 35% of Iai Slash for each (up to ten).' },
    chain: { name: 'Steel Petals', text: 'Any of your skills striking an enemy with three Open Wounds bursts it into steel petals: every other enemy within 4 m takes 60% of the blow and an Open Wound (once every 2 seconds an enemy).' },
    rot: { seq: ['q', 'w', 'e', 'q'], name: 'Thousand Cuts', text: 'Iai Slash, Crescent Moon, Swift Step, Iai Slash: the last draw cuts every wounded enemy within 20 m once (100% of Iai Slash).' },
  },
  sharpshooter: {
    dmg: 1.13,
    drop: ["Wyrm's Patience"],
    perks: [{ name: 'Parting Shot', key: 'E', text: 'Evasive Roll looses an arrow as you land, at the enemy nearest where you aimed: 100% of Ricochet, and a Wyrmmark.' }],
    ult: { name: 'Twin Wyrms', text: 'Deadeye looses a second dragon a moment after the first, crossing its path from the side (70% of Deadeye).' },
    chain: { name: 'Dragonfire Darts', text: 'Ricochet striking a Wyrmmarked enemy sends a dart of dragonfire to every other Wyrmmarked enemy within 16 m (50% of the blow; once a Ricochet).' },
    rot: { seq: ['w', 'q', 'e', 'r'], name: "Wyrm's Wrath", text: "Steady Breath, Ricochet, Evasive Roll, Deadeye: a second dragon dives from the sky onto the first one's target (100% of Deadeye, everything within 3 m)." },
  },
  windrunner: {
    dmg: 1.23,
    drop: ['Eye of the Storm', 'Squall'],
    perks: [
      { name: 'Wind Lane', key: 'Q', text: 'The headwind at the end of the string leaves a lane of wind along its line for 4 seconds: a basic attack on an enemy standing in it strikes twice (the second for 60%).' },
      { name: 'Gale Ring', key: 'W', text: 'Barrage ends in a ring of wind: everything within 5 m is thrown back 3 m (bosses are slowed instead) and left Windswept.' },
    ],
    ult: { name: 'Gale Step', text: 'R is yours to press: with the Gale at least a third full (and not yet full), spend a third of it on a 7 m dash; for 3 seconds after, every arrow you loose also curves to two other enemies (50% each).' },
    chain: { name: 'Windpinned', text: 'Headwind striking an enemy that was already Windswept pins it: your next five basic attacks on it are critical hits.' },
    rot: { seq: ['e', 'q', 'w'], name: 'Eye of the Gale', text: "Evasive Roll, Headwind, Barrage: the barrage's arrows spiral out, one to each of up to six enemies within 14 m (80% of Gale Arrow each), and the wind carries you 4 m on." },
  },
  grovekeeper: {
    dmg: 0.88,
    drop: ['Wild Kin'], formTime: 4,
    perks: [{ name: 'Rooting Song', key: 'W', text: 'Spirit Song roots every enemy within 5 m of each of your spirits for 1.5 seconds (bosses are slowed instead).' }],
    ult: { name: 'Old Growth', text: 'The Spirit of the Grove lasts 4 seconds longer, and saplings spring up where you walk in it (up to four); its finale wakes every sapling as a spirit archer for 6 seconds.' },
    chain: { name: 'Thornburst', text: 'An enemy held by Rooting Song that your spirits strike three times sprouts thorns that burst on every other enemy within 4 m (100% of the arrow).' },
    rot: { seq: ['q', 'w', 'e'], name: 'Wild Hunt', text: 'Call Spirit, Spirit Song, Leaf on the Wind: every spirit pulls up its roots, leaps to the enemy nearest it and roots again there, striking everything within 3 m of where it lands (150% of Call Spirit).' },
  },
  assassin: {
    dmg: 0.98,
    drop: [], formTime: 4,
    perks: [],
    ult: { name: 'Swift Requiem', text: "Requiem's strikes come twice as fast, so the Reaper comes sooner; the Reaper lasts 4 seconds longer; and Last Verse's Death Mark bursts on every enemy within 6 m of the target too (25% of what Requiem dealt)." },
    chain: { name: 'Black Flower', text: 'An Exposed enemy killed by Shadowstrike leaves a black flower that Exposes everything within 5 m for 4 seconds.' },
    rot: { seq: ['e', 'q', 'w'], name: 'Night Blossom', text: 'Ambush, Shadowstrike, Death Lotus: the lotus blooms twice, the second ring of knives opening from the enemy you struck (100% of Death Lotus, and Exposed).' },
  },
  shadowdancer: {
    dmg: 1.09,
    drop: ['Deeper Mark'],
    perks: [{ name: 'Crossfire', key: 'W', text: 'A new shadow throws a kunai at the nearest enemy as it lands (60% of Starglass Kunai), and trading places with it cuts everything on the line between you (60%).' }],
    ult: { name: 'Early Rise', text: "Press R again in Night's Verdict to end it when you choose and rise where you aim (up to 10 m), throwing a fan of five kunai as you come up (60% each)." },
    chain: { name: 'Shard Mark', text: 'A kunai striking a Shadowmarked enemy splits into shards that cut up to six other enemies within 5 m (30% of the kunai).' },
    rot: { seq: ['w', 'w', 'q'], name: 'Mirror Dance', text: 'Cast Shadow, trade places, Starglass Kunai: you and every shadow of yours throw at once, a ring of kunai crossing on the enemy (60% of a kunai from each).' },
  },
  corsair: {
    dmg: 1.16,
    drop: ['Weighted Dice'], formTime: 4,
    perks: [{ name: 'Jackpot Volley', key: 'W', text: 'A five or a six on Loaded Dice also fires a volley: a shot at each of the three nearest enemies (70% of Flintlock Shot), each leaving a powder cask.' }],
    ult: { name: 'Helm of the Dead', text: 'The ghost ship stays 4 seconds longer, and Fire All Cannons fires twice, the second broadside a moment after the first.' },
    chain: { name: 'Powder Trail', text: 'Flintlock Shot striking an enemy beside one of your powder casks lights it at once, and a cask going off sets off every other within 9 m (from 6.5).' },
    rot: { seq: ['e', 'q', 'w'], name: 'Broadside Luck', text: 'Grapple Hook, Flintlock Shot, Loaded Dice: the dice roll a four at least, and a six brings Grapple Hook back at once.' },
  },
  pyromancer: {
    dmg: 1.02,
    drop: ['Inferno Heart', 'Wildfire'], formTime: 4,
    perks: [
      { name: 'Marching Fire', key: 'W', text: 'When your Line of Fire burns out it marches: it rises again 4 m further on, away from where you stand, and burns as long again.' },
      { name: 'Leaping Flame', key: 'E', text: 'Flamestep bursts into fire where you leave and where you land: everything within 3 m of either catches 3 burns.' },
    ],
    ult: { name: 'Undying Flame', text: 'The Phoenix lasts 4 seconds longer, and its finale leaves a small sun on the ground for 5 seconds that sets 3 burns a second on everything within 4.5 m.' },
    chain: { name: 'Fire Pillar', text: 'Searing Chain striking an enemy burning at its cap raises a pillar of fire under it: every other enemy within 3 m takes 100% of the lash and 2 burns.' },
    rot: { seq: ['e', 'w', 'q'], name: 'Firestorm', text: 'Flamestep, Line of Fire, Searing Chain: a ring of fire closes round the farthest enemy the chain struck (5 m), setting 4 burns on everything in it.' },
  },
  frostbinder: {
    dmg: 1.37,
    drop: ['Glacial Shatter', 'Long Winter'], formTime: 3,
    perks: [
      { name: 'Shattering Orb', key: 'W', text: 'When Frozen Orb shatters it throws ice shards at up to six enemies beyond its burst (up to 7 m further out): 50% of the orb and 2 Hoarfrost each.' },
      { name: 'Frozen Lane', key: 'E', text: 'Rimestep leaves a lane of ice behind you for 4 seconds: enemies in it are slowed 40% and gain a Hoarfrost every second.' },
    ],
    ult: { name: 'Mirror of Winter', text: "Winter's Edge lasts 3 seconds longer, and every Rime Slash leaves a mirror of ice that slashes again when the form's finale lands (60% of the slash)." },
    chain: { name: 'Deep Freeze', text: 'Frost Lance striking an enemy held in ice or carrying 2 Hoarfrost freezes everything within 4 m for a second (bosses are slowed).' },
    rot: { seq: ['e', 'w', 'q'], name: 'Glacier', text: 'Rimestep, Frozen Orb, Frost Lance: the lance raises a wall of ice along its line that holds the enemies on it in place for 2 seconds (bosses are slowed) and gives each 2 Hoarfrost.' },
  },
  leymage: {
    dmg: 1.03,
    drop: ['Wide Lines', 'Overflow'], formTime: 4,
    perks: [
      { name: 'Pulsing Circle', key: 'W', text: 'Ley Step into or out of your Ley Circle makes it pulse: everything inside takes 100% of Ley Bolt and is pulled 2 m toward its middle (bosses are not moved).' },
      { name: 'Ley Line', key: 'E', text: 'Ley Step leaves a Ley Line for 5 seconds between where you left and where you landed; enemies on it are slowed 30%.' },
    ],
    ult: { name: 'Twin Stars', text: 'At full Resonance, Cataclysm drops a second star a moment after the first, onto the enemy nearest where the first fell; the Ascendant lasts 4 seconds longer.' },
    chain: { name: 'Split Bolt', text: 'A Ley Bolt striking an enemy on one of your Ley Lines splits: two more bolts fly at the two enemies nearest it (40% each).' },
    rot: { seq: ['w', 'e', 'q'], name: 'Ley Storm', text: 'Ley Circle, Ley Step, Ley Bolt: bolts circle you for 4 seconds, flying at whatever comes within 10 m (50% of Ley Bolt each, three a second).' },
  },
  ...on(M_JOB3), // (the Mender: menderpaths.js, only while it is open)
};

/** What jobs.js shows and applies: the version-1 perks kept, then the new ones, the ultimate, the chain, the combo. */
export function job3Lines(spec, perks) {
  const J = JOB3[spec];
  if (!J) return perks;
  return [
    ...perks.filter((k) => !J.drop.includes(k.name)),
    ...J.perks,
    { name: J.ult.name, key: 'R', text: J.ult.text, ult: true },
    { name: J.chain.name, key: 'Chain', text: J.chain.text },
    { name: J.rot.name, key: 'Combo', text: J.rot.text, seq: J.rot.seq },
  ];
}

export const job3Methods = {
  /** Everything within r of (x, z), each once (`skip`: not that one). Returns how many were struck. */
  job3Blast(x, z, r, dmg, src, o = {}) {
    let n = 0;
    for (const e of this.enemies) {
      if (e.dead || e.state === 'spawn' || e === o.skip || dist(e.x, e.z, x, z) > r + e.radius) continue;
      this.job3Touch(e, o);
      if (dmg > 0 && !e.dead) this.hitEnemy(e, dmg, o.raw ? { source: src, job: true, raw: true, canCrit: false } : { source: src, job: true }); // raw: a share of a blow already dealt
      n++;
    }
    return n;
  },
  /** What a job effect does to an enemy besides harm: stun, root, slow, burns, Hoarfrost, Exposed, wounds, Gash, shove. */
  job3Touch(e, o) {
    if (e.dead) return;
    const pid = this.cur ? this.cur.pid : 0;
    if (o.stun) { if (!e.def.boss && !e.def.heavy) this.stun(e, o.stun); else { e.slowT = Math.max(e.slowT || 0, o.stun + 1); e.slow = Math.max(e.slowT > 0 ? e.slow || 0 : 0, 0.5); } }
    if (o.root) { e.j3rootT = this.time + o.root; e.j3rootPid = pid; e.slowT = Math.max(e.slowT || 0, o.root); e.slow = Math.max(e.slow || 0, e.def.boss ? 0.5 : 0.95); }
    if (o.slow) { e.slowT = Math.max(e.slowT || 0, o.slowT || 1); e.slow = Math.max(e.slow || 0, o.slow); }
    if (o.frost && this.addFrost) this.addFrost(e, o.frost);
    if (o.burn && this.addBurn) this.addBurn(e, o.burn);
    if (o.expose) { e.exposedT = Math.max(e.exposedT || 0, o.expose); e.exposedPid = pid; }
    if (o.wound) { const mine = e.woundPid === pid && e.woundT > 0; e.woundN = Math.min(5, (mine ? e.woundN || 0 : 0) + 1); e.woundT = Math.max(e.woundT || 0, 8); e.woundPid = pid; }
    if (o.mark) { e.cmT = this.time + o.mark.lasts; e.cmPid = pid; e.cmSpec = o.mark.spec; }
    if (o.shove && !e.def.boss) {
      const a = dAtan2(e.z - o.shove.z, e.x - o.shove.x), d = o.shove.d;
      e.kx = dCos(a) * d * 9; e.kz = dSin(a) * d * 9;
    }
  },
  job3Fx(kind, d = {}) { this.emit('jobFx', Object.assign({ kind, hero: this.cur ? this.cur.pid : 0 }, d)); },
  /** A chain reaction's or a finisher's name over it (the same float as every other chain reaction). */
  job3Name(name, x, z, big = false, to = null) { this.emit('chain', Object.assign({ spec: this.player.spec, slot: 'job', name, x, z, n: 1, big }, to && to.length ? { to } : {})); },
  job3Near(x, z, r, skip = null) {
    return this.enemies.filter((e) => !e.dead && e.state !== 'spawn' && e !== skip && dist(e.x, e.z, x, z) <= r + e.radius).sort((a, b) => dist(a.x, a.z, x, z) - dist(b.x, b.z, x, z) || a.id - b.id);
  },
  job3Dmg(slot) { try { return this.abilityDamage(slot) || 0; } catch { return 0; } },
  /** A dash the job moves you by (the wind, Gale Step): a slide, as the slide back after a heavy blow is. */
  job3Slide(a, len, dur) {
    const p = this.player, to = this.clampToArena(p.x + dCos(a) * len, p.z + dSin(a) * len, p.radius);
    p.dash = { t: 0, dur, sx: p.x, sz: p.z, ex: to.x, ez: to.z, hit: new Set(), dmg: 0, refunded: true, slot: 'recoil', width: 0 };
    p.moveTarget = null; p.facing = a;
    return to;
  },
  /** A lasting patch of the job's on the ground (a lane, a trail, a Ley Line): `seg` from (sx, sz) to (ex, ez). */
  job3Zone(kind, sx, sz, ex, ez, w, secs, extra = {}) {
    const Z = this.j3zones || (this.j3zones = []);
    const zone = Object.assign({ id: this.nextId++, kind, pid: this.cur ? this.cur.pid : 0, sx, sz, ex, ez, w, until: this.time + secs, next: 0 }, extra);
    Z.push(zone);
    this.job3Fx(kind, { x: sx, z: sz, ex, ez, w, secs });
    return zone;
  },
  job3InZone(kind, x, z, pad = 0) {
    const pid = this.cur ? this.cur.pid : 0;
    return (this.j3zones || []).find((Z) => Z.kind === kind && Z.pid === pid && this.time <= Z.until && segDist(x, z, Z.sx, Z.sz, Z.ex, Z.ez) <= Z.w / 2 + pad) || null;
  },

  /** A press that moves you where you point, never at an enemy: Early Rise, Gale Step. */
  job3RawAim(slot) {
    if (slot !== 'r' || !this.mods.job) return false;
    const p = this.player, spec = this.jobOn();
    return (spec === 'shadowdancer' && !!p.verdict) || (spec === 'windrunner' && !p.form && (p.gale || 0) < 150);
  },

  /** Is the combo one key from its finisher, and is that key `slot`? (Loaded Dice asks, before it rolls.) */
  job3RotReady(slot) {
    const spec = this.jobOn(), p = this.player, R = spec && JOB3[spec] && JOB3[spec].rot;
    if (!R || !p.j3rot || this.time - p.j3rot.at > ROT.window) return false;
    return p.j3rot.i === R.seq.length - 1 && R.seq[p.j3rot.i] === slot;
  },

  /**
   * (castAbility) A skill went off. `pre`: where the hero stood and what held before it (form, Resonance, the ring).
   * The combo moves on; the awakened ultimates and the key perks do what they do on a cast.
   */
  job3Cast(slot, x, z, pre) {
    const spec = this.jobOn(), p = this.player;
    if (!spec || !JOB3[spec] || this.recasting || this.sigEchoing || this.verdictCast) return;
    if (ROT_KEYS.has(slot)) this.job3Step1(spec, slot, x, z);
    const pid = this.cur.pid, def = this.kit[slot] || {};
    const fin = slot === 'r' && pre.form && def.finale; // the form's finale (it ends the form)
    if (fin && isMenderPath(spec)) this.menderFinale(x, z); // sim/menderkit.js
    // ---- the ultimates
    if (spec === 'berserker' && slot === 'r' && def.type === 'frenzy') {
      if (p.frenzyOn) p.j3oathAt = this.time; // (2.81.0) its end is redwork.js oathEnd
    }
    if (spec === 'bulwark' && slot === 'r' && !pre.form && p.bastionT > 0) p.bastionT += 3;
    if (spec === 'samurai' && slot === 'q' && p.form) p.form.j3draws = Math.min(10, (p.form.j3draws || 0) + 1);
    if (spec === 'samurai' && fin) this.delayed.push({ t: 0.45, kind: 'job3', what: 'memory', pid, n: pre.draws || 0, dmg: this.job3Dmg('q') * 0.35 });
    if (spec === 'sharpshooter' && slot === 'r' && !pre.form && def.type === 'deadeye') this.delayed.push({ t: 0.3, kind: 'job3', what: 'twinWyrm', pid, x, z, dmg: this.job3Dmg('r') * 0.7 });
    if (spec === 'grovekeeper' && fin) this.delayed.push({ t: 0.4, kind: 'job3', what: 'saplings', pid, pts: pre.saplings || [] });
    if (spec === 'assassin' && slot === 'r' && p.requiem) { p.requiem.gap = (p.requiem.gap || 0.4) / 2; p.requiem.next = Math.min(p.requiem.next || 0.2, 0.15); }
    if (spec === 'corsair' && fin) this.delayed.push({ t: 0.6, kind: 'job3', what: 'broadside', pid, x, z, dmg: this.job3Dmg('r') * (def.finaleMult || 1) * 0.5 });
    if (spec === 'pyromancer' && fin) for (let k = 1; k <= 5; k++) this.delayed.push({ t: k, kind: 'job3', what: 'sun', pid, x: pre.x, z: pre.z, first: k === 1 });
    if (spec === 'frostbinder' && slot === 'q' && p.form && p.form.id === 'frostbinder') { const M = p.form.j3mirrors || (p.form.j3mirrors = []); if (M.length < 12) { M.push({ x: r1(p.x), z: r1(p.z), dmg: this.job3Dmg('q') }); this.job3Fx('mirror', { x: p.x, z: p.z }); } }
    if (spec === 'frostbinder' && fin) this.delayed.push({ t: 0.35, kind: 'job3', what: 'mirrors', pid, list: pre.mirrors || [] });
    if (spec === 'leymage' && slot === 'r' && !pre.form && def.type === 'cataclysm' && pre.reso >= 5) this.delayed.push({ t: 1.1, kind: 'job3', what: 'star', pid, x, z, dmg: this.job3Dmg('r') });
    // ---- the key perks
    if (spec === 'berserker' && slot === 'e' && p.dash) this.job3Zone('bloodTide', pre.x, pre.z, p.dash.ex, p.dash.ez, 2.4, 3);
    if (spec === 'samurai' && slot === 'e') { const ex = p.dash ? p.dash.ex : p.x, ez = p.dash ? p.dash.ez : p.z; this.delayed.push({ t: 0.4, kind: 'job3', what: 'echo', pid, sx: pre.x, sz: pre.z, ex, ez, dmg: this.job3Dmg('q') * 0.6 }); }
    if (spec === 'sharpshooter' && slot === 'e') this.delayed.push({ t: (p.dash && p.dash.dur) || 0.25, kind: 'job3', what: 'parting', pid, x, z, dmg: this.job3Dmg('q') });
    if (spec === 'windrunner' && slot === 'q' && (def.qStep || 3) === 3) { const a = dAtan2(z - pre.z, x - pre.x), L = (def.range || 14) + 2; if (Number.isFinite(a)) this.job3Zone('windLane', pre.x, pre.z, pre.x + dCos(a) * L, pre.z + dSin(a) * L, 3, 4); }
    if (spec === 'windrunner' && slot === 'w') this.delayed.push({ t: 0.5, kind: 'job3', what: 'galeRing', pid });
    if (spec === 'grovekeeper' && slot === 'w') {
      for (const t of this.turrets) if (t.pid === pid) this.job3Blast(t.x, t.z, 5, 0, 'w', { root: 1.5 });
      this.job3Fx('rootingSong', { x: p.x, z: p.z, pts: this.turrets.filter((t) => t.pid === pid).map((t) => [r1(t.x), r1(t.z)]), r: 5 });
    }
    if (spec === 'shadowdancer' && slot === 'w') {
      const sh = this.shadows.filter((s) => s.pid === pid && s.src === 'cast').pop();
      const t = sh && this.job3Near(sh.x, sh.z, 12)[0];
      if (t) { this.hitEnemy(t, this.job3Dmg('q') * 0.6, { source: 'q', job: true }); this.job3Fx('kunaiThrow', { x: sh.x, z: sh.z, ex: t.x, ez: t.z }); }
    }
    if (spec === 'pyromancer' && slot === 'e') {
      this.job3Blast(pre.x, pre.z, 3, 0, 'e', { burn: 3 });
      this.job3Blast(p.x, p.z, 3, 0, 'e', { burn: 3 });
      this.job3Fx('leapingFlame', { x: pre.x, z: pre.z, ex: p.x, ez: p.z, r: 3 });
    }
    if (spec === 'frostbinder' && slot === 'e' && dist(pre.x, pre.z, p.x, p.z) > 1) this.job3Zone('frozenLane', pre.x, pre.z, p.x, p.z, 3, 4);
    if (spec === 'leymage' && slot === 'e' && dist(pre.x, pre.z, p.x, p.z) > 1) {
      this.job3Zone('leyLine', pre.x, pre.z, p.x, p.z, 2.4, 5);
      const L = p.ley && p.ley.t > 0 ? p.ley : null;
      if (L && (dist(pre.x, pre.z, L.x, L.z) <= L.r) !== (dist(p.x, p.z, L.x, L.z) <= L.r)) this.job3Pulse(L);
    }
  },

  /** The combo: one more key pressed. */
  job3Step1(spec, slot, x, z) {
    const p = this.player, R = JOB3[spec].rot;
    const live = p.j3rot && this.time - p.j3rot.at <= ROT.window ? p.j3rot.i : 0;
    let i = slot === R.seq[live] ? live + 1 : slot === R.seq[0] ? 1 : 0;
    if (i >= R.seq.length) { p.j3rot = null; this.job3Finisher(spec, x, z); return; }
    p.j3rot = i > 0 ? { i, at: this.time } : null;
  },

  /** The combos' finishers. */
  job3Finisher(spec, x, z) {
    const p = this.player, pid = this.cur.pid, R = JOB3[spec].rot;
    p.j3fin = (p.j3fin || 0) + 1;
    let at = { x: p.x, z: p.z };
    if (spec === 'berserker') {
      const gash = this.job3Near(p.x, p.z, 9).filter((e) => e.cmT > this.time && e.cmPid === pid && e.cmSpec === 'berserker');
      const d = this.job3Dmg('z') * 1.8;
      for (const e of gash) { e.cmT = 0; this.hitEnemy(e, d, { source: 'z', job: true }); }
      this.job3Blast(p.x, p.z, 3, this.job3Dmg('z') * 0.6, 'z');
      this.job3Fx('redRequiem', { x: p.x, z: p.z, r: 9, pts: gash.slice(0, 30).map((e) => [r1(e.x), r1(e.z)]) });
    } else if (spec === 'bulwark') {
      this.job3Blast(p.x, p.z, 6, this.job3Dmg('q') * 0.8, 'q', { stun: 1 });
      for (const h of this.heroes) {
        const o = h.player;
        if (!o || o.dead || dist(o.x, o.z, p.x, p.z) > 8) continue;
        o.j3shield = Math.max(o.j3shield || 0, o.stats.maxHp * 0.15); o.j3shieldT = 6;
      }
      this.job3Fx('dawnfall', { x: p.x, z: p.z, r: 6 });
    } else if (spec === 'samurai') {
      const cut = this.job3Near(p.x, p.z, 20).filter((e) => e.woundT > 0 && e.woundPid === pid && (e.woundN || 0) > 0);
      const d = this.job3Dmg('q');
      for (const e of cut) this.hitEnemy(e, d, { source: 'q', job: true });
      this.job3Fx('thousandCuts', { x: p.x, z: p.z, pts: cut.slice(0, 30).map((e) => [r1(e.x), r1(e.z)]) });
    } else if (spec === 'sharpshooter') {
      const t = this.job3Near(x, z, 8)[0] || this.job3Near(p.x, p.z, 30)[0];
      if (t) { at = t; this.delayed.push({ t: 0.5, kind: 'job3', what: 'skyWyrm', pid, id: t.id, dmg: this.job3Dmg('r') }); this.job3Fx('skyWyrmCall', { x: t.x, z: t.z }); }
    } else if (spec === 'windrunner') {
      const list = this.job3Near(p.x, p.z, 14).slice(0, 6), d = this.job3Dmg('z') * 0.8;
      for (const e of list) this.hitEnemy(e, d, { source: 'w', job: true });
      this.job3Fx('eyeOfGale', { x: p.x, z: p.z, pts: list.map((e) => [r1(e.x), r1(e.z)]) });
      const a = dAtan2(z - p.z, x - p.x);
      this.job3Slide(Number.isFinite(a) ? a : p.facing || 0, 4, 0.2);
    } else if (spec === 'grovekeeper') {
      const d = this.job3Dmg('q') * 1.5, pts = [];
      for (const t of this.turrets) {
        if (t.pid !== pid) continue;
        const e = this.job3Near(t.x, t.z, 18)[0];
        if (!e) continue;
        const a = dAtan2(t.z - e.z, t.x - e.x), to = this.clampToArena(e.x + dCos(a) * (e.radius + 1), e.z + dSin(a) * (e.radius + 1), 0.5);
        pts.push([r1(t.x), r1(t.z), r1(to.x), r1(to.z)]);
        t.x = Math.round(to.x * 100) / 100; t.z = Math.round(to.z * 100) / 100;
        this.job3Blast(to.x, to.z, 3, d, 'q');
      }
      this.job3Fx('wildHunt', { x: p.x, z: p.z, pts });
    } else if (spec === 'assassin') {
      const t = p.lastHitId != null ? this.enemyById(p.lastHitId) : null;
      const c = t && !t.dead ? t : this.job3Near(p.x, p.z, 8)[0];
      if (c) { at = c; this.delayed.push({ t: 0.35, kind: 'job3', what: 'blossom', pid, x: c.x, z: c.z, dmg: this.job3Dmg('w') }); this.job3Fx('blossomCall', { x: c.x, z: c.z }); }
    } else if (spec === 'shadowdancer') {
      const t = this.job3Near(x, z, 10)[0] || this.job3Near(p.x, p.z, 16)[0];
      if (t) {
        at = t;
        const d = this.job3Dmg('q') * 0.6, from = [{ x: p.x, z: p.z }, ...this.shadows.filter((s) => s.pid === pid)];
        for (let k = 0; k < from.length && !t.dead; k++) this.hitEnemy(t, d, { source: 'q', job: true });
        this.job3Fx('mirrorDance', { x: t.x, z: t.z, pts: from.map((f) => [r1(f.x), r1(f.z)]) });
      }
    } else if (spec === 'corsair') {
      this.job3Fx('broadsideLuck', { x: p.x, z: p.z });
    } else if (spec === 'pyromancer') {
      const hit = (p.j3hits && p.j3hits.seq === this.castSeq ? p.j3hits.ids : []).map((id) => this.enemyById(id)).filter((e) => e && !e.dead);
      const far = hit.sort((a, b) => dist(b.x, b.z, p.x, p.z) - dist(a.x, a.z, p.x, p.z))[0] || this.job3Near(x, z, 10)[0];
      if (far) { at = far; this.job3Blast(far.x, far.z, 5, this.job3Dmg('q') * 0.5, 'q', { burn: 4 }); this.job3Fx('firestorm', { x: far.x, z: far.z, r: 5 }); }
    } else if (spec === 'frostbinder') {
      const a0 = dAtan2(z - p.z, x - p.x), a = Number.isFinite(a0) ? a0 : p.facing || 0, L = 26, W = 3, c = dCos(a), s = dSin(a);
      for (const e of this.enemies) {
        if (e.dead || e.state === 'spawn') continue;
        const rx = e.x - p.x, rz = e.z - p.z, along = rx * c + rz * s;
        if (along < 0 || along > L + e.radius || Math.abs(rz * c - rx * s) > W / 2 + e.radius) continue;
        this.job3Touch(e, { stun: 2, frost: 2 });
      }
      this.job3Fx('iceWall', { x: p.x, z: p.z, dir: a, len: L });
    } else if (spec === 'leymage') {
      p.j3stormT = 4; p.j3stormNext = 0;
      this.job3Fx('leyStorm', { x: p.x, z: p.z, secs: 4 });
    } else if (isMenderPath(spec)) this.menderCombo(spec);
    this.job3Name(R.name, at.x, at.z, true);
  },

  /** (Corsair, Loaded Dice) What the dice roll, with the job: Broadside Luck lifts it; Jackpot Volley follows a high one. */
  job3Dice(roll) {
    if (this.jobOn() !== 'corsair') return roll;
    const p = this.player, luck = this.job3RotReady('w');
    if (luck && roll < 4) roll = 4 + Math.floor(this.rng() * 3);
    if (luck && roll === 6 && p.cd.e > 0) { p.cd.e = 0; this.emit('buff', { name: 'Grapple Hook is back', x: p.x, z: p.z }); }
    if (roll >= 5) {
      const list = this.job3Near(p.x, p.z, 14).slice(0, 3), d = this.job3Dmg('q') * 0.7;
      for (const e of list) { const h0 = e.hp; this.hitEnemy(e, d, { source: 'q', job: true }); if (!e.dead) this.job3Cask(e, Math.max(0, h0 - e.hp)); } // (the cask carries what the shot dealt, as a pistol shot's does)
      if (list.length) this.job3Fx('jackpotVolley', { x: p.x, z: p.z, pts: list.map((e) => [r1(e.x), r1(e.z)]) });
    }
    return roll;
  },
  /** A powder cask set down by the job (Jackpot Volley): as a pistol shot leaves one, without its wait. */
  job3Cask(e, dmg) {
    const list = this.casks || (this.casks = []), pid = this.cur.pid;
    const c = { id: this.nextId++, x: e.x, z: e.z, dmg, until: this.time + 9, pid, fuseAt: 0 };
    list.push(c);
    this.emit('cask', { k: 'plant', id: c.id, x: c.x, z: c.z, secs: 9 });
    const mine = list.filter((o) => o.pid === pid && !o.fuseAt);
    if (mine.length >= 3) mine[0].fuseAt = this.time + 0.22;
  },

  /** (hitEnemy, before the crit roll) The job's word on a blow about to land. Returns a multiplier. */
  job3Before(e, opts) {
    const spec = this.mods.job, p = this.player;
    if (!spec || opts.job || opts.dot) return 1;
    let k = 1;
    if (spec === 'berserker' && opts.source === 'q' && p.j3fed) { k *= 1.3; p.j3fedSeq = this.castSeq; }
    if (spec === 'windrunner' && opts.basic && e.j3pin > 0 && e.j3pinPid === this.cur.pid) { e.j3pin--; opts.forceCrit = true; }
    if (spec === 'windrunner' && opts.source === 'q') opts.j3swept = e.cmT > this.time && e.cmPid === this.cur.pid && e.cmSpec === 'windrunner'; // (Headwind marks it again as it lands: was it Windswept before?)
    return k;
  },

  /** (hitEnemy, through jobOnHit) A blow landed: the chain reactions, and the perks that ride on blows. */
  job3OnHit(e, dmg, opts) {
    const spec = this.mods.job, p = this.player, src = opts.source, pid = this.cur.pid;
    if (!spec || !JOB3[spec] || opts.job || opts.dot || opts.chainEcho || !src) return;
    if (ROT_KEYS.has(src)) { const H = p.j3hits && p.j3hits.seq === this.castSeq ? p.j3hits : (p.j3hits = { seq: this.castSeq, ids: [] }); if (H.ids.length < 40 && !H.ids.includes(e.id)) H.ids.push(e.id); }
    if (spec === 'berserker' && (src === 'q' || src === 'w') && e.cmT > this.time && e.cmPid === pid && e.cmSpec === 'berserker' && !(e.j3poolT > this.time)) {
      e.j3poolT = this.time + 4;
      p.j3pool = { x: r1(e.x), z: r1(e.z), until: this.time + 4 };
      p.j3fed = true;
      this.job3Name('Blood Pool', e.x, e.z);
      this.job3Fx('bloodPool', { x: e.x, z: e.z, r: 2.4, secs: 4 });
    } else if (spec === 'bulwark' && src === 'q') {
      if (p.j3dawnPop !== this.castSeq) {
        p.j3dawnPop = this.castSeq;
        for (const o of this.enemies) {
          if (o.dead || o.j3dawnPid !== pid || o.j3dawnSeq === this.castSeq) continue;
          o.j3dawnPid = null;
          this.hitEnemy(o, dmg * 0.2, { source: 'q', job: true, raw: true, canCrit: false });
          this.job3Fx('dawnPillar', { x: o.x, z: o.z });
        }
      }
      if (!e.dead && e.tauntT > 0 && e.tauntPid === pid) { e.j3dawnPid = pid; e.j3dawnSeq = this.castSeq; this.job3Fx('dawnMark', { x: e.x, z: e.z }); }
    } else if (spec === 'samurai' && ROT_KEYS.has(src) && e.woundT > 0 && e.woundPid === pid && (e.woundN || 0) >= 3 && !(e.j3petalT > this.time)) {
      e.j3petalT = this.time + 2;
      this.job3Blast(e.x, e.z, 4, dmg * 0.6, src, { wound: true, skip: e, raw: true });
      this.job3Name('Steel Petals', e.x, e.z);
      this.job3Fx('steelPetals', { x: e.x, z: e.z, r: 4 });
    } else if (spec === 'sharpshooter' && src === 'q' && e.wyrm && e.wyrm.pid === pid && e.wyrm.t > this.time && p.j3dart !== this.castSeq) {
      p.j3dart = this.castSeq;
      const others = this.enemies.filter((o) => !o.dead && o !== e && o.wyrm && o.wyrm.pid === pid && o.wyrm.t > this.time && dist(o.x, o.z, e.x, e.z) <= 16 + o.radius);
      for (const o of others) this.hitEnemy(o, dmg * 0.5, { source: 'q', job: true, raw: true, canCrit: false });
      if (others.length) { this.job3Name('Dragonfire Darts', e.x, e.z); this.job3Fx('dragonDarts', { x: e.x, z: e.z, pts: others.slice(0, 20).map((o) => [r1(o.x), r1(o.z)]) }); }
    } else if (spec === 'windrunner' && src === 'q' && opts.j3swept) {
      if (!(e.j3pin > 0)) { this.job3Name('Windpinned', e.x, e.z); this.job3Fx('windpin', { x: e.x, z: e.z }); }
      e.j3pin = 5; e.j3pinPid = pid;
    } else if (spec === 'grovekeeper' && opts.turret && e.j3rootT > this.time && e.j3rootPid === pid) {
      const H = e.j3spirit && this.time - e.j3spirit.at <= 2 ? e.j3spirit : (e.j3spirit = { n: 0, at: this.time });
      if (++H.n >= 3 && !(e.j3thornT > this.time)) {
        e.j3spirit = null; e.j3thornT = this.time + 2;
        this.job3Blast(e.x, e.z, 4, dmg, 'q', { skip: e, raw: true });
        this.job3Name('Thornburst', e.x, e.z);
        this.job3Fx('thornburst', { x: e.x, z: e.z, r: 4 });
      }
    } else if (spec === 'shadowdancer' && src === 'q' && e.markT > 0 && e.markPid === pid) {
      const near = this.job3Near(e.x, e.z, 5, e).slice(0, 6);
      for (const o of near) this.hitEnemy(o, dmg * 0.3, { source: 'q', job: true, raw: true, canCrit: false });
      if (near.length) this.job3Fx('shardMark', { x: e.x, z: e.z, pts: near.map((o) => [r1(o.x), r1(o.z)]) });
    } else if (spec === 'corsair' && src === 'q' && this.casks) {
      for (const c of this.casks) {
        if (c.pid !== pid || c.fuseAt || c.until - 9 >= this.time - 0.001 || dist(c.x, c.z, e.x, e.z) > 3) continue; // (not one this very shot set down)
        c.fuseAt = this.time + 0.05;
        this.job3Name('Powder Trail', c.x, c.z);
      }
    } else if (spec === 'pyromancer' && src === 'q' && e.burnT > 0 && (e.burnStacks || 0) >= (e.burnCap || this.burnCap()) && !(e.j3pillarT > this.time)) {
      e.j3pillarT = this.time + 1.5;
      this.job3Blast(e.x, e.z, 3, dmg, 'q', { skip: e, raw: true, burn: 2 });
      this.job3Name('Fire Pillar', e.x, e.z);
      this.job3Fx('firePillar', { x: e.x, z: e.z, r: 3 });
    } else if (spec === 'frostbinder' && src === 'q' && ((e.frostT > 0 && e.frostStacks >= 2) || e.iceT > 0) && !(e.j3freezeT > this.time)) {
      e.j3freezeT = this.time + 1.5;
      this.job3Blast(e.x, e.z, 4, 0, 'q', { stun: 1 });
      this.job3Name('Deep Freeze', e.x, e.z);
      this.job3Fx('deepFreeze', { x: e.x, z: e.z, r: 4 });
    } else if (spec === 'leymage' && src === 'q' && p.j3split !== this.castSeq && this.job3InZone('leyLine', e.x, e.z, e.radius)) {
      p.j3split = this.castSeq;
      const two = this.job3Near(e.x, e.z, 12, e).slice(0, 2);
      for (const o of two) this.hitEnemy(o, dmg * 0.4, { source: 'q', job: true, raw: true, canCrit: false });
      if (two.length) { this.job3Name('Split Bolt', e.x, e.z); this.job3Fx('splitBolt', { x: e.x, z: e.z, pts: two.map((o) => [r1(o.x), r1(o.z)]) }); }
    }
    if (spec === 'assassin' && src === 'q' && (e.dead || e.hp <= 0) && e.exposedT > 0) { // (a killing blow: it falls just after this)
      this.job3Blast(e.x, e.z, 5, 0, 'q', { expose: 4, skip: e });
      this.job3Name('Black Flower', e.x, e.z);
      this.job3Fx('blackFlower', { x: e.x, z: e.z, r: 5 });
    }
    if (spec === 'windrunner' && opts.basic && !e.dead) {
      if (this.job3InZone('windLane', e.x, e.z, e.radius)) this.hitEnemy(e, dmg * 0.6, { source: 'basic', job: true, raw: true, canCrit: false });
      if (p.j3galeT > 0) {
        const two = this.job3Near(e.x, e.z, 10, e).slice(0, 2);
        for (const o of two) this.hitEnemy(o, dmg * 0.5, { source: 'basic', job: true, raw: true, canCrit: false });
        if (two.length) this.job3Fx('curveArrows', { x: e.x, z: e.z, pts: two.map((o) => [r1(o.x), r1(o.z)]) });
      }
    }
  },

  /** Each step (stepPlayer), for the hero: the job's patches on the ground, the pool, the storm, the saplings. */
  job3Step(dt) {
    const p = this.player, pid = this.cur ? this.cur.pid : 0;
    if (this.j3zones && this.j3zones.length) {
      for (let i = this.j3zones.length - 1; i >= 0; i--) {
        const Z = this.j3zones[i];
        if (Z.pid !== pid) continue;
        if (this.time > Z.until) { this.j3zones.splice(i, 1); continue; }
        Z.next -= dt;
        if (Z.next > 0) continue;
        Z.next = Z.kind === 'frozenLane' ? 1 : 0.25;
        for (const e of this.enemies) {
          if (e.dead || e.state === 'spawn' || segDist(e.x, e.z, Z.sx, Z.sz, Z.ex, Z.ez) > Z.w / 2 + e.radius) continue;
          if (Z.kind === 'bloodTide') this.job3Touch(e, { mark: { spec: 'berserker', lasts: 5 }, slow: 0.3, slowT: 0.5 });
          else if (Z.kind === 'frozenLane') this.job3Touch(e, { frost: 1, slow: 0.4, slowT: 1.2 });
          else if (Z.kind === 'leyLine') this.job3Touch(e, { slow: 0.3, slowT: 0.5 });
        }
      }
    }
    if (!this.mods.job) return;
    if (p.j3fedSeq && p.j3fedSeq !== this.castSeq) { p.j3fed = false; p.j3fedSeq = 0; }
    if (p.j3pool) {
      if (this.time > p.j3pool.until) p.j3pool = null;
      else if (!p.dead && dist(p.x, p.z, p.j3pool.x, p.j3pool.z) <= 2.4) this.healPlayer(p.stats.maxHp * 0.02 * dt, false);
    }
    if (p.j3shieldT > 0) { p.j3shieldT -= dt; if (p.j3shieldT <= 0) p.j3shield = 0; }
    if (p.j3galeT > 0) p.j3galeT -= dt;
    if (p.j3stormT > 0) {
      p.j3stormT -= dt; p.j3stormNext -= dt;
      if (p.j3stormNext <= 0 && !p.dead) {
        p.j3stormNext = 1 / 3;
        const t = this.job3Near(p.x, p.z, 10)[0];
        if (t) { this.hitEnemy(t, this.job3Dmg('q') * 0.5, { source: 'q', job: true }); this.job3Fx('stormBolt', { x: p.x, z: p.z, ex: t.x, ez: t.z }); }
      }
    }
    if (p.form && p.form.id === 'grovekeeper' && this.mods.job === 'grovekeeper') {
      const F = p.form, last = F.j3walk || (F.j3walk = { x: p.x, z: p.z }), S = F.j3saplings || (F.j3saplings = []);
      if (S.length < 4 && dist(p.x, p.z, last.x, last.z) >= 3) {
        S.push({ x: r1(p.x), z: r1(p.z) }); F.j3walk = { x: p.x, z: p.z };
        this.job3Fx('sapling', { x: p.x, z: p.z });
      }
    }
    if (this.mods.job === 'pyromancer') this.job3March();
    if (this.turrets && this.turrets.length) {
      for (let i = this.turrets.length - 1; i >= 0; i--) {
        const t = this.turrets[i];
        if (t.pid !== pid || !(t.j3life > 0)) continue;
        t.j3life -= dt;
        if (t.j3life <= 0) { this.turrets.splice(i, 1); this.emit('turretGone', { id: t.id, x: t.x, z: t.z }); }
      }
    }
  },

  /** (Pyromancer) Marching Fire: a Line of Fire of yours about to burn out rises again 4 m on, away from you, once. */
  job3March() {
    const pid = this.cur.pid, p = this.player;
    for (const Z of this.zones) {
      if (!Z.line || Z.j3marched || (Z.pid ?? pid) !== pid || !(Z.left <= 0.05) || !Z.segs || !Z.segs.length) continue;
      Z.j3marched = true;
      const s0 = Z.segs[0], s1 = Z.segs[Z.segs.length - 1], mx = (s0[0] + s1[2]) / 2, mz = (s0[1] + s1[3]) / 2;
      let nx = -(s1[3] - s0[1]), nz = s1[2] - s0[0];
      const L = Math.max(0.01, dHypot(nx, nz));
      nx /= L; nz /= L;
      if ((mx - p.x) * nx + (mz - p.z) * nz < 0) { nx = -nx; nz = -nz; }
      const segs = Z.segs.map(([ax, az, bx, bz]) => { const a = this.clampToArena(ax + nx * 4, az + nz * 4, 0.5), b = this.clampToArena(bx + nx * 4, bz + nz * 4, 0.5); return [a.x, a.z, b.x, b.z]; });
      this.zones.push(Object.assign({}, Z, { x: segs[0][0], z: segs[0][1], segs, left: Z.dur, next: 0, j3marched: true }));
      const pts = [{ x: segs[0][0], z: segs[0][1] }, ...segs.map((s) => ({ x: s[2], z: s[3] }))];
      this.emit('fireLine', { pts, life: Z.dur, width: Z.width });
      this.job3Fx('marchingFire', { x: mx + nx * 4, z: mz + nz * 4 });
    }
  },

  /** (Ley Mage) Pulsing Circle: the circle pulses. */
  job3Pulse(L) {
    const d = this.job3Dmg('q');
    for (const e of this.enemies) {
      if (e.dead || e.state === 'spawn' || dist(e.x, e.z, L.x, L.z) > L.r + e.radius) continue;
      if (!e.def.boss) { const a = dAtan2(L.z - e.z, L.x - e.x), g = Math.min(2, dist(e.x, e.z, L.x, L.z)); e.kx = dCos(a) * g * 9; e.kz = dSin(a) * g * 9; }
      this.hitEnemy(e, d, { source: 'w', job: true });
    }
    this.job3Name('Pulsing Circle', L.x, L.z);
    this.job3Fx('leyPulse', { x: L.x, z: L.z, r: L.r });
  },

  /** (Windrunner) Gale Step: R pressed with the Gale a third full or more, not full. True when it went. */
  job3GaleStep(x, z) {
    const p = this.player, max = 150, g = p.gale || 0;
    if (g < max / 3 || g >= max || p.dead || p.form || p.castLock > 0.05 || p.dash || p.leap) return false;
    p.gale = g - max / 3;
    const a0 = dAtan2(z - p.z, x - p.x), a = Number.isFinite(a0) && dist(x, z, p.x, p.z) > 0.05 ? a0 : p.facing || 0;
    const fx = p.x, fz = p.z, to = this.job3Slide(a, 7, 0.18);
    p.j3galeT = 3.2;
    p.castLock = 0.1;
    this.job3Fx('galeStep', { x: fx, z: fz, ex: to.x, ez: to.z });
    this.emit('buff', { name: 'Gale Step', x: p.x, z: p.z });
    return true;
  },

  /** (Shadowdancer) Early Rise: R again in Night's Verdict. True when it went. */
  job3EarlyRise(x, z) {
    const p = this.player, v = p.verdict;
    if (!v || p.dead) return false;
    const t = this.enemyById(v.id);
    this.endVerdict(t);
    const a0 = dAtan2(z - p.z, x - p.x), a = Number.isFinite(a0) ? a0 : p.facing || 0, d = Math.min(10, dist(x, z, p.x, p.z));
    const to = this.clampToArena(p.x + dCos(a) * d, p.z + dSin(a) * d, p.radius);
    p.x = p.px = to.x; p.z = p.pz = to.z; p.moveTarget = null; p.facing = a;
    const fan = this.job3Near(p.x, p.z, 12).slice(0, 5), dmg = this.job3Dmg('q') * 0.6;
    for (const e of fan) this.hitEnemy(e, dmg, { source: 'q', job: true });
    this.job3Name('Early Rise', p.x, p.z);
    this.job3Fx('earlyRise', { x: p.x, z: p.z, pts: fan.map((e) => [r1(e.x), r1(e.z)]) });
    return true;
  },

  /** (Shadowdancer) Cast Shadow, again: you trade places. Crossfire's line, and the combo's second key. */
  job3Swap(fx, fz) {
    const spec = this.jobOn(), p = this.player;
    if (spec !== 'shadowdancer') return;
    const d = this.job3Dmg('q') * 0.6, c = { ax: fx, az: fz, bx: p.x, bz: p.z };
    let n = 0;
    for (const e of this.enemies) {
      if (e.dead || e.state === 'spawn' || segDist(e.x, e.z, c.ax, c.az, c.bx, c.bz) > 1.2 + e.radius) continue;
      this.hitEnemy(e, d, { source: 'w', job: true }); n++;
    }
    this.job3Fx('crossfire', { x: fx, z: fz, ex: p.x, ez: p.z, n });
    this.job3Step1(spec, 'w', p.x, p.z);
  },

  /** (Bulwark) Bastion: a parry while Hold the Line's ring stands. */
  job3Parry() {
    const p = this.player;
    if (this.jobOn() !== 'bulwark' || !(p.bastionT > 0)) return;
    this.job3Blast(p.x, p.z, 8, this.job3Dmg('q') * 1.5, 'q');
    this.job3Name('Bastion', p.x, p.z, true);
    this.job3Fx('bastionStrike', { x: p.x, z: p.z, r: 8 });
  },

  /** (Berserker) Oathbreaker: Crimson Oath turned off, after `burned` seconds. */
  job3Oathbreak(burned) {
    const p = this.player;
    if (p.dead) return;
    const k = (0.5 + 2.5 * Math.min(1, Math.max(0, burned) / 20)) * (this.mods.job ? 1 : 0.5) /* (2.81.0) everybody's Oath goes out in it now; the 4th Job's twice as hard */, a = p.facing || 0, L = 10, c = dCos(a), s = dSin(a), dmg = this.job3Dmg('q') * k;
    for (const e of this.enemies) {
      if (e.dead || e.state === 'spawn') continue;
      const rx = e.x - p.x, rz = e.z - p.z, along = rx * c + rz * s;
      if (along < -1 || along > L + e.radius || Math.abs(rz * c - rx * s) > 2 + along * 0.3 + e.radius) continue;
      this.hitEnemy(e, dmg, { source: 'r', job: true });
    }
    if (this.mods.job) this.job3Name(`Oathbreaker ×${k.toFixed(1)}`, p.x + c * 3, p.z + s * 3, k >= 2);
    this.job3Fx('oathbreaker', { x: p.x, z: p.z, dir: a, len: L, k });
  },

  /** (takeDamage) Dawnfall's shield takes a blow first. Returns what is left of it. */
  job3Soak(dmg) {
    const p = this.player;
    if (!(p.j3shield > 0) || !(p.j3shieldT > 0) || !(dmg > 0)) return dmg;
    const took = Math.min(p.j3shield, dmg);
    p.j3shield -= took;
    if (p.j3shield <= 0) this.job3Fx('shieldBreak', { x: p.x, z: p.z });
    return dmg - took;
  },

  /** The job's delayed blows (runJobDelayed hands kind 'job3' here), as the hero who set them. */
  job3Delayed(d) {
    const h = d.pid != null ? this.heroByPid(d.pid) : null;
    const go = () => {
      const p = this.player;
      if (d.what === 'menderKnot') this.job3Blast(d.x, d.z, 4, d.dmg, 'w');
      else if (d.what === 'twinWyrm') {
        const a = dAtan2(d.z - p.z, d.x - p.x) + 0.6, L = 40, c = dCos(a), s = dSin(a);
        const sx = d.x - c * 16, sz = d.z - s * 16;
        for (const e of this.enemies) {
          if (e.dead || e.state === 'spawn') continue;
          const rx = e.x - sx, rz = e.z - sz, along = rx * c + rz * s;
          if (along < 0 || along > L || Math.abs(rz * c - rx * s) > 2 + e.radius) continue;
          this.hitEnemy(e, d.dmg, { source: 'r', job: true });
        }
        this.job3Fx('twinWyrm', { x: sx, z: sz, dir: a, len: L });
      } else if (d.what === 'skyWyrm') {
        const e = this.enemyById(d.id);
        if (e && !e.dead) { this.job3Blast(e.x, e.z, 3, d.dmg, 'r'); this.job3Fx('skyWyrm', { x: e.x, z: e.z, r: 3 }); }
      } else if (d.what === 'blossom') {
        this.job3Blast(d.x, d.z, 5, d.dmg, 'w', { expose: 4 });
        this.job3Fx('nightBlossom', { x: d.x, z: d.z, r: 5 });
      } else if (d.what === 'broadside') {
        this.job3Blast(d.x, d.z, 9, d.dmg, 'r');
        this.job3Fx('broadside', { x: d.x, z: d.z, r: 9 });
      } else if (d.what === 'sun') {
        this.job3Blast(d.x, d.z, 4.5, 0, 'r', { burn: 3 });
        if (d.first) this.job3Fx('sun', { x: d.x, z: d.z, r: 4.5, secs: 5 });
      } else if (d.what === 'star') {
        const e = this.job3Near(d.x, d.z, 14)[0], at = e || d;
        this.job3Blast(at.x, at.z, 6, d.dmg, 'r');
        this.job3Name('Twin Stars', at.x, at.z, true);
        this.job3Fx('secondStar', { x: at.x, z: at.z, r: 6 });
      } else if (d.what === 'memory') {
        if (!(d.n > 0)) return;
        const list = this.job3Near(p.x, p.z, 30);
        for (const e of list) this.hitEnemy(e, d.dmg * d.n, { source: 'q', job: true });
        this.job3Name(`Saint's Memory ×${d.n}`, p.x, p.z, true);
        this.job3Fx('saintMemory', { x: p.x, z: p.z, n: d.n, pts: list.slice(0, 30).map((e) => [r1(e.x), r1(e.z)]) });
      } else if (d.what === 'saplings') {
        for (const s of d.pts || []) {
          this.turrets.push({ id: this.nextId++, pid: this.cur.pid, slot: 'q', x: s.x, z: s.z, hp: 1e9, maxHp: 1e9, next: 0.3, fast: 0, facing: p.facing || 0, shotT: 0, j3life: 6 });
        }
        if ((d.pts || []).length) { this.job3Name('Old Growth', p.x, p.z, true); this.job3Fx('saplingsWake', { x: p.x, z: p.z, pts: d.pts.map((s) => [s.x, s.z]) }); }
      } else if (d.what === 'mirrors') {
        for (const m of d.list || []) this.job3Blast(m.x, m.z, 4, m.dmg * 0.6, 'q');
        if ((d.list || []).length) { this.job3Name('Mirror of Winter', p.x, p.z, true); this.job3Fx('mirrorsBreak', { x: p.x, z: p.z, pts: d.list.map((m) => [m.x, m.z]) }); }
      } else if (d.what === 'echo') {
        let n = 0;
        for (const e of this.enemies) {
          if (e.dead || e.state === 'spawn' || segDist(e.x, e.z, d.sx, d.sz, d.ex, d.ez) > 1.4 + e.radius) continue;
          this.job3Touch(e, { wound: true });
          this.hitEnemy(e, d.dmg, { source: 'e', job: true }); n++;
        }
        this.job3Fx('echoStep', { x: d.sx, z: d.sz, ex: d.ex, ez: d.ez, n });
      } else if (d.what === 'parting') {
        const t = this.job3Near(d.x, d.z, 6)[0] || this.job3Near(p.x, p.z, 18)[0];
        if (t) {
          this.hitEnemy(t, d.dmg, { source: 'e', job: true });
          if (!t.dead && this.addWyrmmark) this.addWyrmmark(t, 1);
          this.job3Fx('partingShot', { x: p.x, z: p.z, ex: t.x, ez: t.z });
        }
      } else if (d.what === 'galeRing') {
        this.job3Blast(p.x, p.z, 5, 0, 'w', { shove: { x: p.x, z: p.z, d: 3 }, mark: { spec: 'windrunner', lasts: 5 }, slow: 0.4, slowT: 1 });
        this.job3Fx('galeRing', { x: p.x, z: p.z, r: 5 });
      }
    };
    if (h && h !== this.cur) this.as(h, go);
    else go();
    return true;
  },
};
