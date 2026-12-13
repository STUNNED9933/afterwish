// Board bots (1.21), at the owner's request: while the server is young, each class's Nightmare Board is filled out with
// bot entries, so a player always has someone close above them to overcome. They are named like robots
// (ARobotMan127, ServoKid44) so a player who looks can tell; everything else about them reads as a real entry.
//
// (1.21.2) The rules:
//  - (level 200) Forty on every class's board, spread evenly (on a log scale, as ranks are) from what a first Nightmare
//    win scores to what a hero at the top of today's gear does (ranks.js BOARD_SPAN), whatever the real players there
//    have done. Ko Ko, 13 December 2026: "the extra filler bots evenly spread from early to late game".
//  - They hold places as anyone does, a Champion's too (the crown is the place's; a bot's gives no one wings) until a
//    real player takes it from them.
//  - They improve, but slowly: a record now and then (every 6 to 48 hours), a fraction of a percent to a percent a day,
//    each toward its own ceiling (two to three times where it began, and never past the top of the span); never down.
//  - Kept with the accounts (accounts.json, `bots`, version `botsV`), so they are the same tomorrow; nothing about them
//    leaves the server but a name, a score and a boss.

import { BOARD_SPAN } from '../src/sim/ranks.js';

export const BOTS_VERSION = 3; // (level 200) made again: the board's new season and score
export const BOTS_PER_CLASS = 40;
const TOP = BOARD_SPAN.late; // no bot starts higher
const CEIL = BOARD_SPAN.late * 1.2; // nor ever grows past this
const FLOOR = BOARD_SPAN.early; // what a hero who has just opened Nightmare scores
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
  const band = BOSSES[ess < 10000 ? 0 : ess < 1000000 ? 1 : 2];
  return band[Math.floor(rng() * band.length) % band.length];
};
/**
 * Keep each class's bots: made when missing, grown when due.
 * bots: { cls: [{ id, name, ess, boss, at, next, rate, ceil }] } (changed in place). Returns true if anything changed.
 */
export function tendBots(bots, classes, { now = Date.now(), rng = Math.random, taken = new Set() } = {}) {
  let changed = false;
  const used = new Set([...taken, ...Object.values(bots).flat().map((b) => b.name)]);
  for (const cls of classes) {
    const list = (bots[cls] = bots[cls] || []);
    while (list.length < BOTS_PER_CLASS) {
      let name;
      for (let n = 0; n < 50 && (!name || used.has(name)); n++) name = botName(rng);
      used.add(name);
      // its spot: the j-th of forty steps from the first win to the top, with a little luck (on a log scale, as ranks are)
      const j = list.length;
      const u = (j + 0.1 + 0.8 * rng()) / BOTS_PER_CLASS;
      const ess = round(Math.exp(Math.log(FLOOR) + (Math.log(TOP) - Math.log(FLOOR)) * u));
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
