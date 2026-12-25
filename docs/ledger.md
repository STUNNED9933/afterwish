# The ledger (src/sim/ledger.js)

Measured 2026-12-25 by `node tools/ledger.mjs`: an average player (test/bench-dps.mjs AVG=1), 120 s on a boss, the middle of 3 fights. Band: within 12% of the middle of the twelve.

| Level | Subclass | Boss DPS | Of the middle | Factor | 3 packs (PACKS=1; not evened) | Where it comes from |
| --- | --- | --- | --- | --- | --- | --- |
| 30 | berserker | 8,159 | 100% | 0.741 | - | q 24% c 16% x 15% w 15% z 8% e 7% |
| 30 | bulwark | 8,167 | 100% | 0.669 | - | x 25% c 21% z 17% r 7% b1 5% q 5% |
| 30 | samurai | 8,151 | 100% | 0.624 | - | c 22% x 21% z 16% r 9% b2 6% q 6% |
| 30 | sharpshooter | 8,161 | 100% | 0.497 | - | r 38% z 21% x 12% q 11% c 6% b2 4% |
| 30 | windrunner | 8,168 | 100% | 0.554 | - | x 24% z 19% q 16% basic 11% r 9% c 8% |
| 30 | grovekeeper | 8,179 | 100% | 1.103 | - | c 31% x 23% z 18% r 9% q 9% b1 5% |
| 30 | assassin | 8,193 | 100% | 0.266 | - | q 22% c 20% x 18% z 18% r 9% b2 5% |
| 30 | shadowdancer | 8,086 | 99% | 0.077 | - | x 27% c 25% z 24% q 8% b1 7% b2 6% |
| 30 | corsair | 8,158 | 100% | 0.565 | - | x 19% r 18% z 18% c 14% w 11% q 8% |
| 30 | pyromancer | 8,163 | 100% | 0.619 | - | burn 25% z 18% x 14% q 11% c 9% w 5% |
| 30 | frostbinder | 8,166 | 100% | 0.894 | - | r 19% z 15% shatter 12% c 12% w 11% q 9% |
| 30 | leymage | 8,172 | 100% | 0.467 | - | r 20% c 17% z 17% b1 11% x 10% cx 9% |
| 60 | berserker | 42,829 | 100% | 1.020 | - | q 19% w 15% c 11% x 11% afterstrike 8% z 8% |
| 60 | bulwark | 42,803 | 100% | 1.112 | - | x 15% q 14% z 12% c 12% r 9% b3 8% |
| 60 | samurai | 42,826 | 100% | 0.787 | - | q 31% w 12% x 10% r 8% c 7% z 7% |
| 60 | sharpshooter | 42,813 | 100% | 0.573 | - | r 49% afterstrike 17% x 6% c 5% q 5% b1 5% |
| 60 | windrunner | 42,833 | 100% | 0.510 | - | basic 18% x 14% c 13% r 11% z 11% q 8% |
| 60 | grovekeeper | 42,735 | 100% | 1.741 | - | q 17% c 15% x 14% afterstrike 13% z 13% r 10% |
| 60 | assassin | 42,904 | 100% | 0.407 | - | r 20% q 13% x 12% z 11% c 11% b3 9% |
| 60 | shadowdancer | 42,673 | 100% | 0.155 | - | x 18% c 18% z 15% q 12% b3 11% b2 9% |
| 60 | corsair | 42,792 | 100% | 0.502 | - | r 20% q 14% afterstrike 12% w 12% x 11% c 8% |
| 60 | pyromancer | 42,829 | 100% | 0.750 | - | burn 16% e 14% x 13% q 9% w 9% z 9% |
| 60 | frostbinder | 42,866 | 100% | 0.825 | - | r 20% c 10% x 10% b3 10% z 9% afterstrike 8% |
| 60 | leymage | 42,818 | 100% | 0.510 | - | q 27% x 16% r 16% b1 11% b3 8% z 6% |
| 100 | berserker | 1,129,778 | 100% | 1.106 | - | w 19% q 13% x 13% c 12% afterstrike 6% en1 5% |
| 100 | bulwark | 1,130,176 | 100% | 1.054 | - | q 18% x 11% z 11% c 10% basic 8% r 7% |
| 100 | samurai | 1,131,751 | 100% | 0.732 | - | q 25% w 16% x 8% afterstrike 7% c 6% z 6% |
| 100 | sharpshooter | 1,129,319 | 100% | 0.846 | - | r 51% afterstrike 16% q 6% en2 4% x 3% b2 3% |
| 100 | windrunner | 1,129,552 | 100% | 1.578 | - | r 22% basic 12% x 11% afterstrike 9% c 9% z 8% |
| 100 | grovekeeper | 1,124,164 | 100% | 1.861 | - | q 15% x 14% r 12% c 11% z 10% afterstrike 10% |
| 100 | assassin | 1,131,469 | 100% | 0.240 | - | r 16% p2 14% c 12% z 11% x 9% q 9% |
| 100 | shadowdancer | 1,130,401 | 100% | 0.314 | - | x 15% c 15% q 13% z 12% b3 8% mark 7% |
| 100 | corsair | 1,110,818 | 98% | 1.339 | - | x 19% z 12% r 12% w 12% q 11% afterstrike 8% |
| 100 | pyromancer | 1,129,738 | 100% | 0.809 | - | burn 15% e 11% w 10% x 10% q 9% c 8% |
| 100 | frostbinder | 1,129,855 | 100% | 0.802 | - | x 13% r 12% en1 10% w 9% z 8% b1 7% |
| 100 | leymage | 1,129,718 | 100% | 0.503 | - | q 27% x 20% r 18% b1 9% w 7% z 4% |
| 150 | berserker | 6,508,703 | 100% | 1.140 | - | w 19% q 14% c 10% x 9% en1 7% z 7% |
| 150 | bulwark | 6,507,412 | 100% | 1.141 | - | q 16% basic 11% z 10% x 9% c 9% r 8% |
| 150 | samurai | 6,521,405 | 100% | 0.920 | - | q 24% w 13% en1 10% en2 7% afterstrike 7% x 7% |
| 150 | sharpshooter | 6,504,380 | 100% | 0.555 | - | r 43% afterstrike 12% en2 10% x 7% q 5% b3 4% |
| 150 | windrunner | 6,508,137 | 100% | 1.010 | - | r 19% basic 16% z 9% c 9% x 9% en2 7% |
| 150 | grovekeeper | 6,476,445 | 100% | 1.522 | - | q 16% c 14% x 13% z 11% en2 9% b3 8% |
| 150 | assassin | 6,499,290 | 100% | 0.240 | - | p2 15% x 11% r 11% c 11% q 9% z 9% |
| 150 | shadowdancer | 6,495,038 | 100% | 0.197 | - | x 18% q 13% z 13% c 12% mark 8% b2 8% |
| 150 | corsair | 6,401,712 | 98% | 1.371 | - | x 21% q 15% r 12% z 11% w 9% c 7% |
| 150 | pyromancer | 6,499,756 | 100% | 0.917 | - | burn 14% e 13% w 10% x 10% q 10% z 8% |
| 150 | frostbinder | 6,505,054 | 100% | 0.975 | - | r 13% en2 12% x 10% en1 9% c 9% q 6% |
| 150 | leymage | 6,504,880 | 100% | 0.499 | - | q 25% x 18% r 17% b1 10% b3 7% w 6% |
| 200 | berserker | 48,715,831 | 100% | 1.002 | - | w 17% fifth 13% q 11% c 9% en1 8% x 7% |
| 200 | bulwark | 48,721,529 | 100% | 1.126 | - | fifth 14% basic 13% z 9% q 9% x 9% c 8% |
| 200 | samurai | 48,817,894 | 100% | 1.003 | - | q 20% fifth 15% w 13% en1 11% x 6% afterstrike 6% |
| 200 | sharpshooter | 48,711,260 | 100% | 0.669 | - | r 40% afterstrike 10% fifth 8% x 7% z 5% b3 5% |
| 200 | windrunner | 48,746,780 | 100% | 0.847 | - | fifth 17% r 16% basic 16% c 9% z 7% x 6% |
| 200 | grovekeeper | 48,774,561 | 100% | 1.347 | - | fifth 22% x 13% q 13% c 10% z 10% en1 6% |
| 200 | assassin | 48,667,784 | 100% | 0.216 | - | p2 14% x 13% z 9% r 8% q 8% c 7% |
| 200 | shadowdancer | 48,542,597 | 100% | 0.159 | - | x 15% z 15% c 13% q 11% b3 9% en1 7% |
| 200 | corsair | 48,484,345 | 100% | 1.061 | - | fifth 23% x 15% r 11% w 9% q 9% z 8% |
| 200 | pyromancer | 48,724,514 | 100% | 0.809 | - | burn 13% e 12% fifth 12% q 9% w 8% b3 7% |
| 200 | frostbinder | 48,738,492 | 100% | 1.240 | - | fifth 14% x 11% r 11% en1 8% en2 7% z 7% |
| 200 | leymage | 48,716,063 | 100% | 0.448 | - | q 23% b1 17% r 14% x 11% b3 9% fifth 8% |
