# Kits 9: the Warrior's weight (2.13.0)

Ko Ko, 20 December 2026: "Please improve the remaining skills too", after "some skills should be able to cause unique
effects", "think outside the box" and "take proper notes from other games". And on Evolutions: "too confusing ... For
variety, can we have something else preferrably more simple but new": job upgrades, no picks (sim/evolve.js).

## Fantasy first

The Warrior is weight: what he hits leaves the ground. The beloved side-on brawlers (Dungeon Fighter, the fighting
games) live on the launch and the juggle: knock a foe up, keep it up with blows, slam it down. Our version, on a
top-down field (sim/juggle.js):

- **Launch**: a non-boss foe goes up for a time, helpless (no move, no attack).
- **Juggle**: every blow that lands on it while it is up keeps it up a little longer (0.18 s) and lands 15% harder, to
  at most 2.4 s from the launch. Launched again inside that window it stays up no longer: no endless juggle.
- **Slam**: a heavy blow (a Q finisher, an eruption) brings it down with a thud that strikes what is round it.
- Bosses, heavy foes and the dummy are never lifted.

## What launches

| Key | Skill | Before | Now |
|---|---|---|---|
| Q (third) | Falling Slam | stunned 0.5 s | launches 0.9 s: the string ends a juggle's start |
| W | Lunge | a line struck from where you stood | you go with the thrust (6.5 m); the first foe is carried to the end and launched |
| T | Skyfall | stunned 1.25 s | launches 1.3 s |
| R | Earthsplitter | (2nd Job) | Aftershock: the line erupts again for half |
| R | Earthsplitter | (3rd Job) | Upheaval: the eruption launches |
| S | Flail Swing | (2nd Job) | Gathering Swing: the pack is drawn in while you swing |
| S | Flail Swing | (3rd Job) | Crash Landing: the throw bursts where it lands, launching what is there |

A rotation: Lunge in (one up), Q Q Q (the pack up), juggle with A and Lunge, Earthsplitter to bring them down.

## Measured (farming bot, 4 seeds x 3 minutes)

Warrior kills a minute: level 15 23.9 -> 25.2; level 40 15.3 -> 14.1; level 75 18.9. Within the bot's spread (it does
not aim juggles). The Warrior at 40 stays the slowest farmer (the Assassin about 30): its cause is fewer Q presses (the
leap and the walk to melee), not the damage of a blow; a later look.

## Checks

test/juggle.test.mjs: the rules (harder, kept up, the cap, the slam's thud, no boss), each launcher, each job upgrade.
