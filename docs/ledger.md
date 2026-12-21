# The ledger (src/sim/ledger.js)

Measured 2026-12-21 by `node tools/ledger.mjs`: an average player (test/bench-dps.mjs AVG=1), 120 s on a boss, the middle of 3 fights. Band: within 12% of the middle of the twelve.

| Level | Subclass | Boss DPS | Of the middle | Factor | 3 packs (PACKS=1; not evened) | Where it comes from |
| --- | --- | --- | --- | --- | --- | --- |
| 100 | berserker | 1,129,380 | 100% | 1.036 | - | w 23% q 14% z 10% b2 10% x 8% b3 6% |
| 100 | bulwark | 1,129,519 | 100% | 0.973 | - | q 51% w 22% basic 8% e 6% afterstrike 5% cx 4% |
| 100 | samurai | 1,129,973 | 100% | 0.818 | - | q 51% w 21% e 11% afterstrike 7% basic 3% r 2% |
| 100 | sharpshooter | 1,129,651 | 100% | 1.099 | - | r 48% afterstrike 20% en2 15% en1 8% q 6% w 2% |
| 100 | windrunner | 1,130,216 | 100% | 0.740 | - | basic 21% z 19% c 16% r 11% b3 7% x 6% |
| 100 | grovekeeper | 1,129,763 | 100% | 1.376 | - | q 75% afterstrike 6% r 4% en1 4% b3 2% c 2% |
| 100 | assassin | 1,128,648 | 100% | 0.426 | - | q 59% p2 14% r 10% afterstrike 4% en1 3% z 2% |
| 100 | shadowdancer | 1,129,709 | 100% | 1.108 | - | afterstrike 20% z 19% b1 15% q 15% b2 6% en1 5% |
| 100 | corsair | 1,139,987 | 101% | 1.278 | - | en1 34% q 31% z 19% x 11% b1 4% w 4% |
| 100 | pyromancer | 1,129,544 | 100% | 1.016 | - | e 17% burn 17% w 15% x 12% q 10% en1 9% |
| 100 | frostbinder | 1,130,145 | 100% | 0.930 | - | x 28% r 10% en1 8% w 8% b1 7% q 6% |
| 100 | leymage | 1,129,732 | 100% | 0.961 | - | q 44% r 27% w 11% afterstrike 6% x 4% en2 3% |
| 150 | berserker | 6,503,917 | 100% | 1.200 | - | w 26% q 17% z 9% x 8% b2 8% r 5% |
| 150 | bulwark | 6,504,244 | 100% | 1.061 | - | q 51% w 20% basic 10% e 6% afterstrike 4% cx 4% |
| 150 | samurai | 6,504,211 | 100% | 0.856 | - | q 56% w 16% e 12% afterstrike 6% r 3% basic 3% |
| 150 | sharpshooter | 6,500,875 | 100% | 0.936 | - | r 47% en2 25% afterstrike 16% en1 5% q 5% w 2% |
| 150 | windrunner | 6,504,967 | 100% | 0.624 | - | basic 28% z 16% c 14% r 12% en2 10% b3 6% |
| 150 | grovekeeper | 6,503,848 | 100% | 1.026 | - | q 82% afterstrike 4% r 3% en1 2% b3 2% basic 1% |
| 150 | assassin | 6,498,256 | 100% | 0.488 | - | q 60% p2 13% r 10% afterstrike 4% en1 3% x 2% |
| 150 | shadowdancer | 6,507,401 | 100% | 1.005 | - | z 19% afterstrike 16% q 16% b1 14% mark 9% b2 5% |
| 150 | corsair | 6,602,542 | 102% | 1.400 | - | en1 31% q 30% z 18% x 10% w 6% afterstrike 4% |
| 150 | pyromancer | 6,504,323 | 100% | 1.117 | - | e 18% burn 16% w 16% x 12% q 10% en1 8% |
| 150 | frostbinder | 6,501,308 | 100% | 1.060 | - | x 21% r 12% en2 11% en1 9% q 7% afterstrike 6% |
| 150 | leymage | 6,506,987 | 100% | 1.014 | - | q 41% r 27% w 11% afterstrike 6% en2 5% x 4% |
| 200 | berserker | 48,740,025 | 100% | 1.072 | - | w 25% fifth 14% q 13% z 9% b2 7% x 7% |
| 200 | bulwark | 48,755,536 | 100% | 1.055 | - | q 40% w 16% fifth 14% basic 12% e 5% afterstrike 5% |
| 200 | samurai | 48,742,556 | 100% | 0.975 | - | q 47% w 16% fifth 14% e 9% afterstrike 6% basic 3% |
| 200 | sharpshooter | 48,752,539 | 100% | 1.279 | - | r 48% afterstrike 16% fifth 14% en2 8% en1 6% q 5% |
| 200 | windrunner | 48,738,094 | 100% | 0.670 | - | basic 26% fifth 14% z 14% c 12% r 11% en2 7% |
| 200 | grovekeeper | 48,753,931 | 100% | 1.088 | - | q 71% fifth 14% afterstrike 3% r 2% en1 2% b3 2% |
| 200 | assassin | 48,860,651 | 100% | 0.414 | - | q 45% fifth 14% p2 13% r 9% en1 7% afterstrike 4% |
| 200 | shadowdancer | 48,648,650 | 100% | 0.892 | - | z 18% afterstrike 15% q 14% fifth 14% b1 11% mark 7% |
| 200 | corsair | 48,792,035 | 100% | 1.274 | - | en1 28% q 25% z 18% fifth 14% x 8% afterstrike 3% |
| 200 | pyromancer | 48,734,231 | 100% | 0.965 | - | e 17% fifth 14% burn 13% w 9% q 9% x 8% |
| 200 | frostbinder | 48,731,116 | 100% | 1.363 | - | x 20% fifth 15% r 10% en1 8% en2 7% w 6% |
| 200 | leymage | 48,768,429 | 100% | 0.921 | - | q 36% r 23% fifth 14% w 8% afterstrike 5% en2 5% |
