# The ledger (src/sim/ledger.js)

Measured 2026-12-24 by `node tools/ledger.mjs`: an average player (test/bench-dps.mjs AVG=1), 120 s on a boss, the middle of 3 fights. Band: within 12% of the middle of the twelve.

| Level | Subclass | Boss DPS | Of the middle | Factor | 3 packs (PACKS=1; not evened) | Where it comes from |
| --- | --- | --- | --- | --- | --- | --- |
| 30 | berserker | 8,154 | 100% | 0.793 | - | q 29% w 21% e 8% x 8% c 8% b1 6% |
| 30 | bulwark | 8,160 | 100% | 0.787 | - | x 14% r 14% q 13% z 11% c 11% w 9% |
| 30 | samurai | 8,165 | 100% | 0.794 | - | r 15% x 13% c 12% q 12% z 11% w 10% |
| 30 | sharpshooter | 8,149 | 100% | 0.470 | - | r 36% q 18% z 18% x 8% b2 6% w 5% |
| 30 | windrunner | 8,146 | 100% | 0.528 | - | q 32% x 13% z 13% basic 10% r 9% w 7% |
| 30 | grovekeeper | 8,176 | 100% | 1.228 | - | q 22% c 20% x 19% z 15% r 11% b1 8% |
| 30 | assassin | 8,163 | 100% | 0.373 | - | q 37% x 13% z 13% c 11% r 9% b2 6% |
| 30 | shadowdancer | 8,148 | 100% | 0.096 | - | q 24% x 18% z 17% c 15% b1 10% b2 8% |
| 30 | corsair | 8,175 | 100% | 0.655 | - | r 21% q 19% w 12% z 11% x 11% c 7% |
| 30 | pyromancer | 8,153 | 100% | 0.595 | - | burn 25% q 17% z 10% e 10% c 9% w 8% |
| 30 | frostbinder | 8,160 | 100% | 0.912 | - | r 19% q 16% w 15% shatter 12% x 9% z 9% |
| 30 | leymage | 8,153 | 100% | 0.624 | - | r 27% c 14% q 14% b1 13% z 9% w 6% |
| 60 | berserker | 42,837 | 100% | 1.055 | - | q 24% w 20% afterstrike 8% b1 8% b2 8% x 6% |
| 60 | bulwark | 42,835 | 100% | 1.096 | - | q 25% r 15% w 10% x 7% b2 7% b1 7% |
| 60 | samurai | 42,801 | 100% | 0.785 | - | q 36% w 16% r 11% afterstrike 5% b1 5% x 5% |
| 60 | sharpshooter | 42,814 | 100% | 0.553 | - | r 46% afterstrike 15% q 8% b1 7% w 6% b2 5% |
| 60 | windrunner | 42,875 | 100% | 0.521 | - | basic 20% q 17% r 12% x 9% z 8% b2 8% |
| 60 | grovekeeper | 42,875 | 100% | 1.594 | - | q 36% afterstrike 12% x 9% r 8% b1 8% z 8% |
| 60 | assassin | 42,879 | 100% | 0.507 | - | q 23% r 20% x 8% afterstrike 8% b3 7% b2 7% |
| 60 | shadowdancer | 43,006 | 100% | 0.154 | - | q 27% b3 13% b2 10% b1 10% x 9% z 9% |
| 60 | corsair | 42,842 | 100% | 0.523 | - | q 23% r 20% afterstrike 13% w 12% b1 6% b2 6% |
| 60 | pyromancer | 42,830 | 100% | 0.739 | - | e 20% burn 15% q 13% w 13% x 6% b1 6% |
| 60 | frostbinder | 42,828 | 100% | 0.831 | - | r 21% x 11% q 10% afterstrike 9% w 8% shatter 8% |
| 60 | leymage | 42,787 | 100% | 0.626 | - | q 35% r 19% b1 12% x 8% w 6% b3 5% |
| 100 | berserker | 1,129,018 | 100% | 1.145 | - | w 24% q 17% r 7% x 7% afterstrike 6% c 6% |
| 100 | bulwark | 1,129,502 | 100% | 1.046 | - | q 28% w 9% basic 8% r 8% z 6% b2 6% |
| 100 | samurai | 1,129,438 | 100% | 0.854 | - | q 32% w 21% afterstrike 9% e 6% b1 4% r 4% |
| 100 | sharpshooter | 1,128,975 | 100% | 0.775 | - | r 47% afterstrike 15% q 8% en2 5% en1 4% b2 4% |
| 100 | windrunner | 1,129,192 | 100% | 1.597 | - | r 22% basic 12% q 12% en2 10% afterstrike 9% x 6% |
| 100 | grovekeeper | 1,140,782 | 101% | 1.803 | - | q 30% r 11% afterstrike 9% en2 9% x 8% b3 8% |
| 100 | assassin | 1,125,956 | 100% | 0.207 | - | q 22% r 18% p2 14% z 6% en2 6% c 5% |
| 100 | shadowdancer | 1,132,477 | 100% | 0.281 | - | q 27% mark 15% b3 8% x 7% b2 7% c 6% |
| 100 | corsair | 1,151,258 | 102% | 1.193 | - | q 20% z 10% r 10% x 10% w 10% b2 9% |
| 100 | pyromancer | 1,129,329 | 100% | 0.817 | - | e 16% burn 15% w 15% q 13% b1 7% x 5% |
| 100 | frostbinder | 1,129,552 | 100% | 0.855 | - | x 15% r 12% w 11% q 10% b1 7% en1 7% |
| 100 | leymage | 1,128,170 | 100% | 0.570 | - | q 33% r 22% b1 12% x 9% w 8% afterstrike 4% |
| 150 | berserker | 6,503,862 | 100% | 1.234 | - | w 24% q 18% r 6% en2 6% afterstrike 6% x 5% |
| 150 | bulwark | 6,508,274 | 100% | 1.109 | - | q 26% basic 11% r 9% w 8% en2 7% b1 6% |
| 150 | samurai | 6,504,411 | 100% | 0.999 | - | q 30% w 18% afterstrike 8% e 8% en2 6% r 5% |
| 150 | sharpshooter | 6,515,179 | 100% | 0.560 | - | r 43% afterstrike 12% en2 9% q 8% b1 5% b2 4% |
| 150 | windrunner | 6,509,102 | 100% | 1.002 | - | r 19% basic 17% q 12% en2 11% x 6% z 6% |
| 150 | grovekeeper | 6,547,629 | 101% | 1.472 | - | q 32% en2 13% b3 8% afterstrike 7% x 7% r 7% |
| 150 | assassin | 6,523,565 | 100% | 0.193 | - | q 21% r 16% p2 15% en2 8% w 6% c 5% |
| 150 | shadowdancer | 6,526,838 | 100% | 0.162 | - | q 26% mark 18% b2 8% x 8% b3 8% b1 6% |
| 150 | corsair | 6,640,441 | 102% | 1.255 | - | q 23% x 12% r 10% e 9% z 8% w 7% |
| 150 | pyromancer | 6,508,276 | 100% | 0.898 | - | e 18% w 15% burn 14% q 13% b1 6% x 5% |
| 150 | frostbinder | 6,509,076 | 100% | 1.020 | - | r 13% en2 12% x 10% q 10% w 8% c 7% |
| 150 | leymage | 6,511,417 | 100% | 0.541 | - | q 30% r 20% b1 15% x 10% w 7% afterstrike 4% |
| 200 | berserker | 48,689,414 | 100% | 1.118 | - | w 22% fifth 15% q 14% b1 6% r 5% b2 5% |
| 200 | bulwark | 48,714,501 | 100% | 1.119 | - | q 18% fifth 15% basic 13% w 6% r 6% z 5% |
| 200 | samurai | 48,752,098 | 100% | 1.083 | - | q 25% w 18% fifth 16% afterstrike 7% e 6% basic 4% |
| 200 | sharpshooter | 48,762,149 | 100% | 0.703 | - | r 42% afterstrike 11% fifth 8% q 8% w 4% b3 4% |
| 200 | windrunner | 48,708,086 | 100% | 0.846 | - | fifth 17% basic 17% r 16% q 9% en2 7% w 5% |
| 200 | grovekeeper | 48,989,038 | 101% | 1.371 | - | q 25% fifth 22% en2 9% x 7% en1 6% z 5% |
| 200 | assassin | 48,656,052 | 100% | 0.165 | - | q 18% p2 15% r 14% w 6% fifth 6% en1 5% |
| 200 | shadowdancer | 48,772,772 | 100% | 0.129 | - | q 23% mark 16% b3 9% x 8% b1 7% b2 7% |
| 200 | corsair | 49,388,259 | 101% | 0.980 | - | fifth 21% q 16% r 10% x 9% w 8% e 6% |
| 200 | pyromancer | 48,699,005 | 100% | 0.791 | - | e 17% burn 13% fifth 11% q 11% w 11% en2 6% |
| 200 | frostbinder | 48,717,717 | 100% | 1.321 | - | fifth 15% r 11% x 10% q 8% en2 8% w 8% |
| 200 | leymage | 48,655,393 | 100% | 0.465 | - | q 25% b1 24% r 15% fifth 9% x 7% w 4% |
