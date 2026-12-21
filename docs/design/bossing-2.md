# Bossing 2.0 (2.16.0)

Ko Ko, 21 December 2026: "one area i recommend to upgrade among many is the bossing experience. When i come back i
would like the game to feel as though there is a totally new experience ... we need ways to ensure every damage is
calculated properly so that all characters have a even playing field." He chose five lives a try, everyone evened to
the middle, and a weekly gauntlet in place of the arena.

## What was wrong (measured, not guessed)

- **The bosses ran from a second to never.** `tools/bossttk.mjs` (an average player of the boss's level, the gear such
  a player usually has, four subclasses): the Boss Hall's daily bosses fell in under a second, the road's and the Far
  Lands' in 10 to 40 s, while several level-200 rooms could not be won at all in Immortal gear. Ko Ko's rule is that a
  boss never falls in seconds; the Boss Hall's own note asked for two to three minutes.
- **The subclasses ran from a third to three times the middle.** `tools/ledger.mjs` (the boss bench, an average
  player, five rungs from level 30 to 200): the Assassin 2 to 3 times the middle at every rung (free Q made it worse),
  the Grovekeeper and the Corsair near 60% at the top.
- **A fight had no shape.** Stand and hit until it falls; a fall sent you home.

## What changed

1. **The ledger** (`src/sim/ledger.js`, `tools/ledger.mjs`, `docs/ledger.md`). One factor per subclass per rung, the
   last multiplier on everything a hero deals, fitted so each subclass deals the middle of the twelve. Written by the
   tool, never by hand; `test/ledger.test.mjs` fails the day a change tips a kit out of the band.
2. **Boss fight lengths** (`BOSS_TARGET`, `BOSS_TUNE` in `src/sim/bossing.js`): road 2 min, Far Lands 2.5, the Deep 3,
   daily 2.5, weekly 6, for an average player of the boss's level in the usual gear; fitted by
   `node tools/bossttk.mjs --fit`.
3. **Lives**: five a try in a boss's room (MapleStory's death count). A fall costs one; up again by the door in 3 s, the
   boss keeping what it lost. None left: home, as before.
4. **The Break**: a gauge under the boss's health, filled by blows and (far more) parries. Full: Broken for 6 s, taking
   30% more. Each Break needs a quarter more than the last (to 2.5 times). Build, break, burst.
5. **Signature mechanics**, twice a fight (75% and 35%), one of three kinds a player reads in a second:
   - *ward*: three wards round the room; the boss takes a quarter while one stands; all broken: it is Broken.
   - *haven*: the boss holds still, the room darkens but for one circle of light; outside it, 60% of your health.
   - *channel*: it gathers itself for 6 s; deal 4% of its health and it is Broken, or 55% of everyone's health lands
     and it hits 12% harder for the rest of the fight.
6. **A second phase** at half health: its own line, 10% more damage.
7. **The result**: time, first clear or new best, lives used, Breaks, parries, heavy blows taken, the skills' shares,
   and a grade (S to D) for how cleanly it went, never for gear or time. Bests kept on the hero (`bossBest`).

8. **The day's Boss Bounty**: one Bossing 2.0 boss a day per hero level band (`bountyFor`), shown in the Boss Hall
   window and on its title card; beaten with grade A or better it pays 3 starglass shards and gold, once a day.
9. **The Echo Gauntlet** (`src/sim/gauntlet.js`): the Echo Ring's new memory, replacing its waves. Six bosses a week,
   the same for everyone, at the hero's level; two weekly modifiers; a boon of three after each floor; five lives a
   run; a weekly board by subclass (`accounts.gauntletTop`, sent with the roster). Floors fitted to 75 s for an average
   player (`G_TUNE`, `node tools/bossttk.mjs --gauntlet`).

10. **Echo Depth** (2.16.2): all six cleared opens the next depth (to 10). Each depth: bosses +15% health, +8% damage,
    shards +25%; a third, fourth and fifth modifier at depths 3, 6 and 9. The board ranks depth first. Small steps on
    purpose (P2): depth 10 is 2.35 times the health and 1.72 times the damage of depth 1.

## Found on the way

- A boss held still by its mechanic was left `idle` afterwards and never attacked again (caught by the guide test's
  half-health line). Fixed (`mechEnd`), with a check; the fight lengths were fitted again after it.
- A boss that fought by its door (the Mycelord) could take a hero out of the room mid-fight: 0.9 s of standing on the
  door while waiting out a wind-up. The door now waits mid-fight (2.16.1); the fit had counted such fights as lost.
- Online, a Boss Hall run (and a Gauntlet run, and boss lives) did not go with the hero to the room's copy of the world.
- Offline, walking into the Gauntlet again took up the old run.
- With Q free, the Berserker's Bloodletter cost 4% of his health a press, about 11% a second: shared over the presses.

## Not done (Ko Ko's call)

- The Caelum and Chapter 2 bosses keep their own mechanics and numbers (built for Eternal gear); they have the lives,
  the Break and the result. Several cannot be won in Immortal +10 gear by an average player: is that intended?
- **The Sharpshooter plays two or three of her twelve skills.** Dragonsight (her R form) is up 91% of her boss fight,
  kept up by Wyrmshots that strike, and in it the best play is Wyrmshot, Q and W only: pressing the rest of her bar
  breaks the chain, and her fight on the Undertow ran 146 s that way against 377 s using everything (the damage audit,
  `tools/dmgaudit.mjs`). She is evened in total (the ledger), but nine of her skills are a loss where she spends her
  time. Ideas, yours to pick: let her other skills renew Dragonsight too; or make them free to use while drawing; or
  give Dragonsight a fixed length and a cooldown, so her bar has its moment between. Her Sky Lance (C) is also a big
  single shot: 15-37% of a level-100 boss's health a hit, landing about half the time for an average player.

- **Which gear do real players have?** The bosses' lengths (and the ledger) assume a full set of one rarity per level
  band (Rare at 60, Epic +5 at 100, Legendary +5 at 150, Mythic +10 at 200: sim/ledger.js LEDGER_RUNGS). The Test
  Realm's "like a player" hero (the best of the drops seen, no enhancement) takes 1.3 to 3 times as long on the same
  bosses: the Mycelord 150-200 s against 120, the Unmade 5-6.5 min for the Windrunner against 2. If players really
  have the realm's gear, `node tools/bossttk.mjs --fit` can be fitted on it instead (an hour's run).

- **Survival is not evened.** Whole Gauntlet runs at depth 5, level 100: the Bulwark, Berserker and the mages clear
  all six; the Assassin and Shadowdancer fall on floor 1 or 2 (out of lives), the Samurai, Sharpshooter and Corsair on
  floor 3. The ledger evens damage only. If every class should be able to go as deep, survival needs a look too
  (more health or defence for the melee rogues, or the Gauntlet's damage scaled less with depth).

## The damage audit

`node tools/dmgaudit.mjs` (and `test/dmgaudit.test.mjs` in `npm test`) plays every subclass against a real boss at
levels 30, 60, 100 and 150 and checks each blow. It counts a blow set off inside another (an echo, a proc) on its
own, and leaves out damage past zero. What it found on the way, all in how it measures rather than in the game: the
Corsair's Q looked 660 times its base until echoes were counted apart; the Sharpshooter's Lance looked 37% until
overkill was left out (it is still 37% on some hits: above). Held charges (Long Draw, the Samurai's and Corsair's R)
land 10-14 times their usual blow, as built. A planted 40x blow is caught.
