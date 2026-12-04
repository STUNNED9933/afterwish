// Board bots (1.21), at the owner's request: while the server is young, each class's Nightmare Board is filled out with
// bot entries, so a player always has someone close above them to overcome. They are named like robots
// (ARobotMan127, ServoKid44) so a player who looks can tell; everything else about them reads as a real entry.
//
// (1.21.2) The rules:
//  - Every rank has some, from Bronze Third Rate up to the middle of Diamond Ultimate Peak (5,000,000): two a rank, on
//    every class's board, whatever the real players there have done. Above that, only real players.
//  - They hold places as anyone does, a Champion's too (the crown is the place's; a bot's gives no one wings) until a
//    real player takes it from them.
//  - They improve, but slowly: a record now and then (every 6 to 48 hours), a fraction of a percent to a percent a day,
//    each toward its own ceiling (two to three times where it began, and never past 6,000,000); never down.
//  - Kept with the accounts (accounts.json, `bots`, version `botsV`), so they are the same tomorrow; nothing about them
//    leaves the server but a name, a score and a boss.

import { RANKS } from '../src/sim/ranks.js';

export const BOTS_VERSION = 2;
const PER_RANK = 2;
const TOP = 5000000; // the middle of Diamond Ultimate Peak: no bot starts higher
const CEIL = 6000000; // nor ever grows past this
const FLOOR = 0.05; // about what a hero who has just opened Nightmare takes from a boss
const DAY = 86400000;
const FIRST = ['ARobot', 'Robo', 'Mecha', 'Servo', 'Droid', 'Cog', 'Gizmo', 'Circuit', 'Byte', 'Unit', 'Bolt', 'Cyber', 'Widget', 'Sprocket', 'Tin'];
const SECOND = ['Man', 'Kid', 'Pal', 'Sam', 'Max', 'Ace', 'Rex', 'Jo', 'Lou', 'Fox', 'Boy', 'Bud', 'Guy', 'Dan', 'Tom'];
// the higher a bot's score, the deeper the boss it names (as a real player's would)
const BOSSES = [['The Warden', 'The Mycelord', 'The Herald', 'The Cinder'], ['The Undertow', 'The Rootmother', 'The Choir', 'The Unmade'], ['Ianitor', 'The Arbiter', 'Vesper', 'The Seneschal', 'The Ash Mother', 'Marshal Ondra', 'The Stillness']];

/** A robot's name: ARobotMan127, ServoKid44... */
export function botName(rng) {
  const pick = (a) => a[Math.floor(rng() * a.length) % a.length];
  return `${pick(FIRST)}${pick(SECOND)}${Math.floor(rng() * 990) + 10}`;
}
const bossFor = (ess, rng) => {
  const band = BOSSES[ess < 100 ? 0 : ess < 100000 ? 1 : 2];
  return band[Math.floor(rng() * band.length) % band.length];
};
/** The bands bots start in: each rank from Bronze up to Diamond, Diamond only up to its middle. */
export function botBands() {
  const out = [];
  for (let i = 0; i < RANKS.length - 1; i++) {
    const lo = Math.max(FLOOR, RANKS[i].at), hi = Math.min(TOP, RANKS[i + 1].at);
    if (lo >= TOP) break;
    out.push([lo, hi]);
  }
  return out;
}

/**
 * Keep each class's bots: made when missing, grown when due.
 * bots: { cls: [{ id, name, ess, boss, at, next, rate, ceil }] } (changed in place). Returns true if anything changed.
 */
export function tendBots(bots, classes, { now = Date.now(), rng = Math.random, taken = new Set() } = {}) {
  let changed = false;
  const used = new Set([...taken, ...Object.values(bots).flat().map((b) => b.name)]);
  const bands = botBands();
  for (const cls of classes) {
    const list = (bots[cls] = bots[cls] || []);
    while (list.length < bands.length * PER_RANK) {
      let name;
      for (let n = 0; n < 50 && (!name || used.has(name)); n++) name = botName(rng);
      used.add(name);
      // its band (two to a rank), and a spot within it, spread evenly with a little luck (on a log scale, as ranks are)
      const j = list.length, [lo, hi] = bands[Math.floor(j / PER_RANK)];
      const u = ((j % PER_RANK) + 0.1 + 0.8 * rng()) / PER_RANK;
      const ess = round(Math.exp(Math.log(lo) + (Math.log(hi) - Math.log(lo)) * u));
      list.push({ id: `bot:${cls}:${j}:${Math.floor(rng() * 1e6)}`, name, ess, boss: bossFor(ess, rng), at: now, next: now + (6 + 42 * rng()) * 3600000, rate: 0.003 + 0.009 * rng(), ceil: Math.min(CEIL, ess * (2 + rng())) });
      changed = true;
    }
    for (const b of list) {
      if (now < b.next) continue;
      // a new record: the days since the last, at its own pace (a little luck either way), toward its ceiling
      const days = Math.max(0, (now - b.at) / DAY);
      const grown = round(Math.min(Math.max(b.ess, b.ceil), b.ess * Math.exp(b.rate * days * (0.6 + 0.8 * rng()))));
      if (grown > b.ess) {
        b.ess = grown;
        b.boss = bossFor(grown, rng);
      }
      b.at = now;
      b.next = now + (6 + 42 * rng()) * 3600000;
      changed = true;
    }
  }
  return changed;
}

const round = (v) => Math.round(v * 100) / 100;
