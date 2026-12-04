// Board bots (1.21), at the owner's request: while the server is young, each class's Nightmare Board is filled out with a
// few bot entries, so a newer player has someone close above them to overcome. They are named like robots
// (ARobotMan127, ServoKid44) so a player who looks can tell; everything else about them reads as a real entry.
//
// The rules:
//  - Always under the class's best real player, so first place is always a real one, and as that record only rises,
//    a bot never has to step down. Below first, they hold places as anyone does: a Champion's place held by a bot gives
//    no one wings until a real player takes it from it (beating them is the point). A class nobody has fought on has none.
//  - They improve, but slowly: a record now and then (every 6 to 48 hours), a percent or few a day, each toward its own
//    ceiling (a share of the best real player's); never down.
//  - Kept with the accounts (accounts.json, `bots`), so they are the same tomorrow; nothing about them leaves the server
//    but a name, a score and a boss.

const PER_CLASS = 10;
const FLOOR = 0.03; // about what a hero who has just opened Nightmare takes from a boss
const DAY = 86400000;
const FIRST = ['ARobot', 'Robo', 'Mecha', 'Servo', 'Droid', 'Cog', 'Gizmo', 'Circuit', 'Byte', 'Unit', 'Bolt', 'Cyber', 'Widget', 'Sprocket', 'Tin'];
const SECOND = ['Man', 'Kid', 'Pal', 'Sam', 'Max', 'Ace', 'Rex', 'Jo', 'Lou', 'Fox', 'Boy', 'Bud', 'Guy', 'Dan', 'Tom'];
const BOSSES = ['The Warden', 'The Mycelord', 'The Herald', 'The Cinder', 'The Undertow', 'The Rootmother', 'The Choir', 'The Unmade', 'Ianitor', 'The Arbiter', 'Vesper', 'The Seneschal', 'The Ash Mother', 'Marshal Ondra'];

/** A robot's name: ARobotMan127, ServoKid44... */
export function botName(rng) {
  const pick = (a) => a[Math.floor(rng() * a.length) % a.length];
  return `${pick(FIRST)}${pick(SECOND)}${Math.floor(rng() * 990) + 10}`;
}

/**
 * Keep each class's bots: made when missing, grown when due, held under the real Champions.
 * bots: { cls: [{ id, name, ess, boss, at, next, rate, f }] } (changed in place). real: { cls: [ess, ...] } every real
 * account's record for that class. Returns true if anything changed (to be saved).
 */
export function tendBots(bots, real, classes, { now = Date.now(), rng = Math.random, taken = new Set() } = {}) {
  let changed = false;
  const used = new Set([...taken, ...Object.values(bots).flat().map((b) => b.name)]);
  for (const cls of classes) {
    const mine = (real[cls] || []).slice().sort((a, b) => b - a);
    // a class nobody has fought on yet has no bots either (they would have to step down when its first player came)
    if (!mine.length) continue;
    // the ceiling: under the class's best real player (so first place is always a real one, and the ceiling only rises)
    const cap = mine[0] * 0.97;
    const list = (bots[cls] = bots[cls] || []);
    while (list.length < PER_CLASS) {
      let name;
      for (let n = 0; n < 50 && (!name || used.has(name)); n++) name = botName(rng);
      used.add(name);
      // spread evenly from the floor to the cap (each in its own slice, a little luck within it), so there is always
      // someone a short way above a player, wherever they are; f: its own ceiling as it grows, a share of the cap
      const j = list.length, u = (j + 0.15 + 0.7 * rng()) / PER_CLASS;
      const f = Math.min(0.97, Math.max(0.35, u + 0.25 * rng()));
      const ess = Math.exp(Math.log(FLOOR) + (Math.log(cap * 0.95) - Math.log(FLOOR)) * u);
      list.push({ id: `bot:${cls}:${list.length}:${Math.floor(rng() * 1e6)}`, name, ess: round(Math.max(FLOOR, ess)), boss: BOSSES[Math.floor(rng() * BOSSES.length) % BOSSES.length], at: now, next: now + (6 + 42 * rng()) * 3600000, rate: 0.01 + 0.03 * rng(), f });
      changed = true;
    }
    for (const b of list) {
      const ceil = cap * b.f;
      if (now >= b.next) {
        // a new record: the days since the last, at its own pace (a little luck either way), toward its ceiling
        const days = Math.max(0, (now - b.at) / DAY);
        const grown = b.ess * Math.exp(b.rate * days * (0.6 + 0.8 * rng()));
        const ess = round(Math.min(Math.max(b.ess, ceil), grown));
        if (ess > b.ess) {
          b.ess = ess;
          b.boss = BOSSES[Math.floor(rng() * BOSSES.length) % BOSSES.length];
        }
        b.at = now;
        b.next = now + (6 + 42 * rng()) * 3600000;
        changed = true;
      }
      // never above first place (the cap only rises; this is for a record put right by hand)
      if (b.ess > cap) {
        b.ess = round(cap * (0.9 + 0.07 * b.f));
        changed = true;
      }
    }
  }
  return changed;
}

const round = (v) => Math.round(v * 100) / 100;
