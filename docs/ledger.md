# The ledger (src/sim/ledger.js)

Measured 2026-12-24 by `node tools/ledger.mjs`: an average player (test/bench-dps.mjs AVG=1), 120 s on a boss, the middle of 3 fights. Band: within 12% of the middle of the twelve.

| Level | Subclass | Boss DPS | Of the middle | Factor | 3 packs (PACKS=1; not evened) | Where it comes from |
| --- | --- | --- | --- | --- | --- | --- |
| 30 | berserker | 9,383 | 100% | 0.884 | - | q 26% w 21% x 11% e 10% c 10% z 6% |
| 30 | bulwark | 9,385 | 100% | 0.981 | - | x 14% q 13% r 12% c 11% z 10% w 10% |
| 30 | samurai | 9,386 | 100% | 0.930 | - | r 14% q 13% c 12% x 12% z 12% w 10% |
| 30 | sharpshooter | 9,392 | 100% | 0.645 | - | r 25% q 21% z 14% x 12% w 7% c 7% |
| 30 | windrunner | 9,424 | 100% | 0.078 | - | q 41% z 17% x 11% w 9% b2 7% b1 7% |
| 30 | grovekeeper | 9,396 | 100% | 1.483 | - | q 26% x 23% z 20% b1 11% c 9% r 7% |
| 30 | assassin | 9,376 | 100% | 0.435 | - | q 38% z 13% x 12% c 11% r 9% b2 6% |
| 30 | shadowdancer | 9,393 | 100% | 0.194 | - | q 25% x 20% c 15% z 13% b1 9% b2 8% |
| 30 | corsair | 9,394 | 100% | 0.967 | - | q 24% x 16% z 11% c 11% r 9% w 8% |
| 30 | pyromancer | 9,391 | 100% | 0.730 | - | burn 24% q 19% z 11% e 11% c 9% x 7% |
| 30 | frostbinder | 9,392 | 100% | 1.164 | - | q 17% r 17% w 14% shatter 13% x 9% z 9% |
| 30 | leymage | 9,381 | 100% | 0.689 | - | r 22% c 15% q 14% b1 13% x 12% z 10% |
| 60 | berserker | 48,292 | 100% | 1.174 | - | q 26% w 19% x 8% afterstrike 8% c 6% e 5% |
| 60 | bulwark | 48,280 | 100% | 1.297 | - | q 25% r 13% w 10% x 7% b2 7% b1 7% |
| 60 | samurai | 48,291 | 100% | 0.890 | - | q 37% w 17% r 9% afterstrike 6% b2 5% e 4% |
| 60 | sharpshooter | 48,275 | 100% | 0.690 | - | r 33% afterstrike 13% q 10% b1 8% w 7% z 6% |
| 60 | windrunner | 48,184 | 100% | 0.090 | - | q 25% z 13% b2 12% b1 11% c 10% w 10% |
| 60 | grovekeeper | 48,299 | 100% | 1.735 | - | q 37% b1 10% afterstrike 10% z 10% x 10% c 9% |
| 60 | assassin | 48,309 | 100% | 0.583 | - | q 24% r 19% afterstrike 8% x 8% b2 7% w 7% |
| 60 | shadowdancer | 48,216 | 100% | 0.263 | - | q 26% b3 16% x 10% b1 8% b2 8% afterstrike 8% |
| 60 | corsair | 48,275 | 100% | 0.817 | - | q 27% afterstrike 15% w 9% r 8% b1 7% b2 7% |
| 60 | pyromancer | 48,273 | 100% | 0.920 | - | e 19% burn 15% q 14% w 10% x 7% b2 6% |
| 60 | frostbinder | 48,288 | 100% | 1.010 | - | r 18% x 11% q 11% b3 9% afterstrike 9% shatter 8% |
| 60 | leymage | 48,261 | 100% | 0.743 | - | q 32% r 17% b1 14% x 10% w 5% b3 5% |
| 100 | berserker | 1,199,685 | 100% | 1.184 | - | w 23% q 17% r 7% b1 6% afterstrike 6% en1 6% |
| 100 | bulwark | 1,199,742 | 100% | 1.167 | - | q 29% basic 9% w 8% r 7% z 6% b2 6% |
| 100 | samurai | 1,199,559 | 100% | 0.915 | - | q 30% w 20% en1 11% afterstrike 8% e 6% b1 5% |
| 100 | sharpshooter | 1,198,913 | 100% | 0.960 | - | r 37% afterstrike 15% q 10% en2 6% w 5% b1 5% |
| 100 | windrunner | 1,183,994 | 99% | 0.038 | - | q 19% en2 15% x 10% b2 9% b1 9% z 9% |
| 100 | grovekeeper | 1,207,104 | 101% | 1.897 | - | q 29% en2 11% x 9% b1 8% z 8% afterstrike 8% |
| 100 | assassin | 1,199,859 | 100% | 0.222 | - | q 22% r 17% p2 14% z 6% b2 6% c 6% |
| 100 | shadowdancer | 1,200,122 | 100% | 0.478 | - | q 25% en2 9% x 8% b1 8% afterstrike 8% mark 8% |
| 100 | corsair | 1,203,242 | 100% | 1.447 | - | q 26% x 13% z 11% b2 10% b1 8% e 6% |
| 100 | pyromancer | 1,199,114 | 100% | 0.980 | - | e 16% burn 15% q 13% w 13% b1 8% x 6% |
| 100 | frostbinder | 1,199,906 | 100% | 0.965 | - | x 14% r 11% w 11% q 11% en1 10% b1 7% |
| 100 | leymage | 1,199,762 | 100% | 0.741 | - | q 35% r 22% x 10% w 8% b1 6% afterstrike 5% |
| 150 | berserker | 6,683,751 | 100% | 1.311 | - | w 25% q 20% r 7% c 6% b1 6% afterstrike 5% |
| 150 | bulwark | 6,682,777 | 100% | 1.194 | - | q 27% basic 12% r 8% w 8% b1 6% en2 6% |
| 150 | samurai | 6,687,533 | 100% | 1.049 | - | q 31% w 18% e 8% afterstrike 7% en1 6% r 6% |
| 150 | sharpshooter | 6,678,394 | 100% | 0.637 | - | r 32% afterstrike 14% q 10% en2 9% en1 6% b1 5% |
| 150 | windrunner | 6,634,328 | 99% | 0.032 | - | q 19% en2 17% x 11% b1 9% b2 8% z 8% |
| 150 | grovekeeper | 6,721,968 | 101% | 1.452 | - | q 32% en2 13% x 9% b1 8% z 8% c 6% |
| 150 | assassin | 6,678,327 | 100% | 0.203 | - | q 21% r 15% p2 15% w 7% en2 6% c 6% |
| 150 | shadowdancer | 6,689,730 | 100% | 0.278 | - | q 27% mark 16% en2 9% b1 8% c 7% x 7% |
| 150 | corsair | 6,695,289 | 100% | 1.429 | - | q 27% x 12% e 10% b2 9% z 9% w 7% |
| 150 | pyromancer | 6,684,324 | 100% | 1.067 | - | e 17% burn 15% w 14% q 13% x 6% z 5% |
| 150 | frostbinder | 6,685,098 | 100% | 1.111 | - | r 12% en2 11% q 10% x 10% en1 9% w 8% |
| 150 | leymage | 6,688,549 | 100% | 0.688 | - | q 31% r 22% x 11% w 6% b1 6% en2 5% |
| 200 | berserker | 48,808,230 | 100% | 1.125 | - | w 23% q 15% fifth 15% c 5% r 5% b2 5% |
| 200 | bulwark | 48,816,208 | 100% | 1.158 | - | q 18% fifth 15% basic 13% w 7% r 5% z 5% |
| 200 | samurai | 48,868,473 | 100% | 1.086 | - | q 25% w 17% fifth 16% afterstrike 7% e 6% en1 5% |
| 200 | sharpshooter | 48,785,244 | 100% | 0.769 | - | r 33% afterstrike 11% q 9% fifth 8% b1 6% w 5% |
| 200 | windrunner | 48,847,089 | 100% | 0.043 | - | q 16% b1 13% z 10% en2 10% c 9% b2 9% |
| 200 | grovekeeper | 48,902,762 | 100% | 1.396 | - | q 24% fifth 19% en2 10% x 7% z 7% b1 6% |
| 200 | assassin | 48,950,936 | 100% | 0.170 | - | q 18% p2 15% r 14% w 7% b1 6% fifth 6% |
| 200 | shadowdancer | 48,858,960 | 100% | 0.233 | - | q 24% mark 13% en2 10% x 8% b1 8% b2 7% |
| 200 | corsair | 48,860,142 | 100% | 1.250 | - | q 23% fifth 17% x 10% z 8% b2 7% b1 6% |
| 200 | pyromancer | 48,849,660 | 100% | 0.922 | - | e 16% fifth 13% burn 12% q 12% w 9% b1 5% |
| 200 | frostbinder | 48,841,808 | 100% | 1.435 | - | fifth 14% r 10% x 9% q 8% en1 8% w 7% |
| 200 | leymage | 48,806,274 | 100% | 0.603 | - | q 28% r 18% x 9% b1 9% fifth 9% b3 6% |
