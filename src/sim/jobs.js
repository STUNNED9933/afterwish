// (1.24) Job Advancement. Wishborne stops at level 1000 (WISH_CAP.base); EXP earned there is banked, not lost. Each
// subclass has a master in Haven (only yours stands there) who sets you a trial when you reach the cap: beat a Nightmare
// boss with at least TRIAL.wager ranks wagered, as that subclass. Hand it in and you advance: a new name, key skills
// remade, about a third more damage for an average player (tools: test/bench-dps.mjs JOB=1), a mark that shows it, and
// the cap lifted to WISH_CAP.advanced with everything banked paid out at once.
//
// The numbers (measured on the AVG bench, Eternal and late game, see README 1.24):
// - each subclass's own effects add what they add on a boss (some are mostly for packs, some mostly for bosses);
// - `dmg` makes up the rest, so every subclass lands near +35% on a boss for an average player (the floor asked for
//   was about a third), and the classes stay as level with each other as they were.

/** Wishborne's caps: before Job Advancement, and after. */
import { NEW_JOBS } from './newkits.js';
import { JOB3, job3Lines } from './jobs3.js';
/** (1.31) Each class's instructor, and each subclass's class. */
export const MASTER_FOR = { warrior: 'm_warrior', archer: 'm_archer', rogue: 'm_rogue', mage: 'm_mage' };
const CLASS_OF = { berserker: 'warrior', bulwark: 'warrior', samurai: 'warrior', sharpshooter: 'archer', windrunner: 'archer', grovekeeper: 'archer', assassin: 'rogue', shadowdancer: 'rogue', corsair: 'rogue', pyromancer: 'mage', frostbinder: 'mage', leymage: 'mage' };

export const WISH_CAP = { base: 1000, advanced: 2000 };

/** The trial: a Nightmare boss beaten with at least this many ranks wagered (each a tenth of a power of ten more health,
 *  and 3% harder blows: at 3, about twice the health of an even fight, and 9% harder), as the subclass advancing. */
export const TRIAL = { wager: 3 };

/**
 * Each subclass's advancement. `name`: what you become. `master`: the NPC who sets the trial. `color`: its mark.
 * `perks`: what changes (shown in the master's talk and the Wishborne panel). `apply(m)`: plain numbers on the mods;
 * `dmg`: everything, a little harder (the general step up). The effects themselves live in world.js and forms.js,
 * each marked (1.24) and read through w.jobOn().
 */
export const JOBS = {
  berserker: {
    name: 'Bloodsworn', master: 'm_berserker', color: 0xff3a2a,
    blurb: 'The red does not take you over any more. You take it.',
    perks: [
      { name: 'Crimson Tempest', key: 'W', text: 'Whirlwind throws a red crescent at the nearest enemy on every beat, fed or not (half as hard as a fed one); fed by Bloodletter, two (at the two nearest).' },
      { name: 'Blood Moon', key: 'passive', text: 'While you are Bloodied a red moon rises over you, and you deal 25% more.' },
    ],
    dmg: 1.04,
    apply: () => {}, // (1.74.38) its passive is replaced (sim/jobs3.js)
  },
  bulwark: {
    name: 'Dawnwarden', master: 'm_bulwark', color: 0xffd870,
    blurb: 'A wall that walks forward.',
    perks: [
      { name: 'Sunder Wave', key: 'Q', text: 'A wave of gold light rolls out along every Cleave and strikes everything in it again a moment later, for 60%.' },
      { name: 'Dawnbreak', key: 'W', text: 'Whirlwind leaves a ring of light where you spun; half a second later it bursts for 50% of the spin, everything inside.' },
    ],
    dmg: 1.19,
    apply: () => {},
  },
  sharpshooter: {
    name: 'Dragoneye', master: 'm_sharpshooter', color: 0xffc23a,
    blurb: 'Every shot is a promise that something will fall.',
    perks: [
      { name: 'Pillars of Dawn', key: 'R', text: 'Everything Deadeye or Wyrmshot strikes is struck again a moment later by a pillar of light from the sky, for 20% of the shot.' },
      { name: "Wyrm's Patience", key: 'passive', text: 'Long Watch keeps growing further out: up to 55% more (from 40%).' },
    ],
    dmg: 1.14,
    apply: () => {}, // (1.74.38) its passive is replaced (sim/jobs3.js)
  },
  windrunner: {
    name: 'Galewing', master: 'm_windrunner', color: 0x9affd8,
    blurb: 'The wind used to carry you. Now it follows.',
    perks: [
      { name: 'Eye of the Storm', key: 'passive', text: 'Hurricane looses one more arrow with every basic attack.' },
      { name: 'Squall', key: 'passive', text: 'Every sixth basic attack also looses a whirlwind that tears straight through everything for 16 m, for 150% of the shot.' },
    ],
    dmg: 1.22,
    apply: () => {}, // (1.74.38) its passive is replaced (sim/jobs3.js)
  },
  assassin: {
    name: 'Nightreaper', master: 'm_assassin', color: 0xd080ff,
    blurb: 'Nobody sees the second blade.',
    perks: [
      { name: 'Twin Fang', key: 'Q', text: 'A shadow of you stabs a moment after every Shadowstrike, from the far side, for 60%.' },
      { name: 'Last Verse', key: 'R', text: "Requiem's last strike leaves a Death Mark; a moment later it bursts for 40% of everything Requiem dealt." },
    ],
    dmg: 1.2,
    apply: () => {},
  },
  shadowdancer: {
    name: 'Eclipse Dancer', master: 'm_shadowdancer', color: 0xff4a5a,
    blurb: 'Two of you was a trick. More of you is a storm.',
    perks: [
      { name: 'Starfall', key: 'Q', text: 'Every Starglass Kunai that strikes bursts into three starglass shards, each striking one of the enemies nearest it for 8%.' },
      { name: 'Deeper Mark', key: 'R', text: "The Shadowmark of Night's Verdict bursts for 15% more of what it took." },
    ],
    dmg: 1.05,
    apply: () => {}, // (1.74.38) its passive is replaced (sim/jobs3.js)
  },
  pyromancer: {
    name: 'Cinder Sage', master: 'm_pyromancer', color: 0xffa030,
    blurb: 'You stopped lighting fires. You started keeping them.',
    perks: [
      { name: 'Inferno Heart', key: 'passive', text: 'Burns stack 25 higher (75 at the start, from 50), and burn hotter the higher they go.' },
      { name: 'Wildfire', key: 'passive', text: 'An enemy burning at its cap erupts every 2 seconds in a nova of fire (4.5 m): everything in it is hit for 3 ticks of that burn and catches 6 burns.' },
    ],
    dmg: 1.37,
    apply: () => {}, // (1.74.38) its passive is replaced (sim/jobs3.js)
  },
  frostbinder: {
    name: 'Rimewarden', master: 'm_frostbinder', color: 0xbfeeff,
    blurb: 'Winter is patient. So are you, now.',
    perks: [
      { name: 'Glacial Shatter', key: 'passive', text: 'Hoarfrost Shatters at 5 stacks (from 6), 25% harder, and every Shatter breaks the ground into a ring of ice spikes: everything within 4 m is struck for half the Shatter.' },
      { name: 'Long Winter', key: 'R', text: "Winter's Edge lasts 3 seconds longer." },
    ],
    dmg: 1.27,
    apply: () => {}, // (1.74.38) its passive is replaced (sim/jobs3.js)
  },
};

Object.assign(JOBS, NEW_JOBS); // (1.31)
// (1.31) one instructor for each class, not one for each subclass
for (const spec in JOBS) JOBS[spec].master = MASTER_FOR[CLASS_OF[spec]] || JOBS[spec].master;
// (1.74.38) version 3: the passives replaced by key perks, then the awakened ultimate, the chain and the combo
for (const spec in JOBS) {
  const J = JOBS[spec], X = JOB3[spec];
  if (!X) continue;
  J.perks = job3Lines(spec, J.perks);
  if (X.dmg) J.dmg = X.dmg;
  const a0 = J.apply;
  J.apply = (m) => { a0(m); if (X.formTime) m.formTime = (m.formTime || 0) + X.formTime; };
}

/** The masters' NPC ids, by subclass. */
export const MASTER_OF = Object.fromEntries(Object.entries(JOBS).map(([spec, j]) => [spec, j.master]));
/** The Job Advancement quest's id for a subclass. */
export const jobQuestId = (spec) => `job_${spec}`;
/** The Wishborne cap for a hero: lifted once any of its subclasses has advanced. */
export const wishCap = (p) => (p && p.job && Object.keys(p.job).some((k) => p.job[k]) ? WISH_CAP.advanced : WISH_CAP.base);
/** The subclass this hero has advanced in, if it is the one it wears (null otherwise). */
export const jobOf = (p) => (p && p.spec && p.job && p.job[p.spec] && JOBS[p.spec] ? p.spec : null);
