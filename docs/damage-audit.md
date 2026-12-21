# Damage audit

Written by `node tools/dmgaudit.mjs` (2026-12-21). Each subclass on a road boss of each rung's level, played as the average player. Fails: a blow that is not a positive number, one blow over 50% of a boss's health (over 15% is listed), one skill over 90% of the damage, a blow over 20 times its skill's usual blow (each against the damage the skill asked for). Blows set off inside other blows count on their own.

## Level 30: wardengate

| Subclass | Fight | Top skills (share of damage) | Biggest blow vs its usual | Blows over 15% of the boss | Problems | Acted, dealt nothing |
| --- | --- | --- | --- | --- | --- | --- |
| Berserker | 111 s | q 37%, w 24%, e 10%, cx 7% | basic 2.6x |  | none |  |
| Bulwark | 109 s | w 31%, q 26%, e 10%, z 6% | b1 2.6x |  | none | p1 |
| Samurai | 147 s | q 34%, w 15%, z 9%, x 9% | x 3.3x |  | none |  |
| Sharpshooter | 139 s | r 82%, q 11%, w 3%, basic 1% | q 3.2x |  | none | e |
| Windrunner | 269 s | basic 38%, r 20%, z 15%, q 14% | r 3.6x |  | none | p1 |
| Grovekeeper | 132 s | q 74%, r 7%, z 6%, basic 4% | b1 3.4x |  | none | w, e |
| Assassin | 119 s | q 79%, z 5%, r 5%, x 4% | r 6.2x |  | none |  |
| Shadowdancer | 150 s | q 34%, z 17%, b2 12%, b1 10% | c 2.9x |  | none | w, e |
| Corsair | 137 s | q 52%, w 12%, r 9%, e 6% | r 13.7x |  | none | p1 |
| Pyromancer | 113 s | over time 40%, e 24%, q 11%, w 7% | e 3.1x |  | none |  |
| Frostbinder | 102 s | r 23%, q 11%, shatter 11%, w 10% | b1 4.1x |  | none | p1 |
| Ley Mage | 133 s | r 48%, w 14%, q 10%, riposte 8% | r 6.5x |  | none | e, p1 |

## Level 60: sickroom

| Subclass | Fight | Top skills (share of damage) | Biggest blow vs its usual | Blows over 15% of the boss | Problems | Acted, dealt nothing |
| --- | --- | --- | --- | --- | --- | --- |
| Berserker | not won | q 27%, w 26%, afterstrike 10%, r 6% | w 2.8x |  | none | b3 |
| Bulwark | 105 s | q 44%, w 25%, e 6%, basic 5% | q 2.8x |  | none | p1, p2 |
| Samurai | 122 s | q 53%, w 15%, e 8%, afterstrike 6% | r 6.7x |  | none |  |
| Sharpshooter | 172 s | r 59%, afterstrike 27%, q 7%, w 4% | w 3.9x |  | none |  |
| Windrunner | 131 s | basic 33%, r 18%, z 12%, afterstrike 12% | r 3.3x |  | none | p1, p2 |
| Grovekeeper | 137 s | q 74%, afterstrike 7%, en1 4%, z 4% | z 3.3x |  | none | e, p2 |
| Assassin | 137 s | q 59%, r 13%, afterstrike 7%, p2 5% | r 3.3x |  | none |  |
| Shadowdancer | 127 s | afterstrike 34%, q 27%, b1 7%, z 7% | b1 2.6x |  | none | p2, w, e |
| Corsair | 117 s | w 26%, q 25%, r 18%, afterstrike 13% | r 12.7x |  | none | p1, b3 |
| Pyromancer | 112 s | e 27%, over time 22%, w 18%, q 10% | e 2.8x |  | none | p2 |
| Frostbinder | 97 s | r 17%, over time 10%, x 10%, q 9% | r 4.7x |  | none | p1, p2 |
| Ley Mage | 124 s | q 44%, r 19%, w 11%, x 8% | r 8.4x |  | none | e, p1 |

## Level 100: undercourt

| Subclass | Fight | Top skills (share of damage) | Biggest blow vs its usual | Blows over 15% of the boss | Problems | Acted, dealt nothing |
| --- | --- | --- | --- | --- | --- | --- |
| Berserker | 151 s | w 24%, q 16%, z 11%, b2 9% | w 4.2x |  | none | dodge, p3 |
| Bulwark | 170 s | q 36%, w 30%, basic 9%, e 6% | basic 4.3x |  | none | p1, p3, p2 |
| Samurai | 217 s | q 59%, w 14%, e 8%, afterstrike 6% | r 13.0x |  | none |  |
| Sharpshooter | 146 s | en2 51%, r 30%, afterstrike 11%, q 3% | q 3.9x | en2 37% | none |  |
| Windrunner | 205 s | basic 24%, z 17%, c 15%, r 9% | b2 3.5x |  | none | p2, p1 |
| Grovekeeper | 193 s | q 86%, afterstrike 4%, en1 2%, r 1% | q 4.7x |  | none | e, p2, p3 |
| Assassin | 181 s | q 51%, r 17%, p2 13%, afterstrike 4% | b2 4.5x |  | none |  |
| Shadowdancer | 177 s | q 20%, afterstrike 16%, mark 16%, b1 13% | c 5.6x |  | none | p2, w, e |
| Corsair | not won | en1 39%, q 17%, en2 16%, z 6% | afterstrike 5.3x |  | none | p1, b3 |
| Pyromancer | 172 s | over time 21%, e 18%, w 12%, q 9% | over time 4.9x |  | none | p2 |
| Frostbinder | 139 s | en2 17%, x 14%, en1 11%, b1 9% | q 7.0x |  | none | p1, p2 |
| Ley Mage | 214 s | q 39%, r 23%, w 11%, en2 7% | r 9.7x |  | none | e |

## Level 150: laststep

| Subclass | Fight | Top skills (share of damage) | Biggest blow vs its usual | Blows over 15% of the boss | Problems | Acted, dealt nothing |
| --- | --- | --- | --- | --- | --- | --- |
| Berserker | 149 s | w 23%, q 17%, b2 10%, z 9% | c 4.6x |  | none | p2, p3 |
| Bulwark | 134 s | q 38%, w 31%, basic 8%, e 5% | q 4.3x |  | none | p1, p3 |
| Samurai | 197 s | q 56%, w 17%, e 8%, r 6% | r 11.5x |  | none |  |
| Sharpshooter | 277 s | r 65%, afterstrike 23%, q 6%, w 2% | w 4.2x |  | none | en2 |
| Windrunner | 197 s | basic 23%, z 20%, c 14%, r 9% | basic 3.5x |  | none | p2, p1 |
| Grovekeeper | 182 s | q 85%, afterstrike 4%, en1 3%, r 2% | b1 4.5x |  | none | e, p3, p2 |
| Assassin | 175 s | q 50%, r 18%, p2 14%, afterstrike 5% | afterstrike 5.1x |  | none |  |
| Shadowdancer | 154 s | q 24%, mark 18%, afterstrike 15%, b1 13% | z 5.1x |  | none | p2, w, e |
| Corsair | 243 s | en2 27%, en1 19%, q 15%, z 11% | r 11.2x |  | none | p1, b3 |
| Pyromancer | 137 s | over time 21%, e 19%, w 12%, q 9% | over time 4.9x |  | none |  |
| Frostbinder | 150 s | en2 18%, x 15%, e 9%, en1 9% | w 6.5x |  | none | p1, p2 |
| Ley Mage | 154 s | q 39%, r 21%, en2 13%, w 10% | r 10.4x |  | none | e |

