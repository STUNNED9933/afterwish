# The ledger (src/sim/ledger.js)

Measured 2026-12-24 by `node tools/ledger.mjs`: an average player (test/bench-dps.mjs AVG=1), 120 s on a boss, the middle of 3 fights. Band: within 12% of the middle of the twelve.

| Level | Subclass | Boss DPS | Of the middle | Factor | 3 packs (PACKS=1; not evened) | Where it comes from |
| --- | --- | --- | --- | --- | --- | --- |
| 30 | berserker | 8,154 | 100% | 0.793 | - | q 29% w 21% e 8% x 8% c 8% b1 6% |
| 30 | bulwark | 8,161 | 100% | 5.049 | - | x 21% c 20% b2 14% r 10% z 9% b1 9% |
| 30 | samurai | 8,155 | 100% | 0.793 | - | r 15% x 13% q 12% c 12% z 11% w 10% |
| 30 | sharpshooter | 8,158 | 100% | 0.563 | - | r 26% z 21% q 21% x 9% b2 7% w 6% |
| 30 | windrunner | 8,164 | 100% | 0.529 | - | q 32% x 13% z 13% basic 10% r 9% w 7% |
| 30 | grovekeeper | 8,157 | 100% | 1.346 | - | q 22% c 21% x 20% z 16% b1 9% r 7% |
| 30 | assassin | 8,163 | 100% | 0.373 | - | q 37% x 13% z 13% c 11% r 9% b2 6% |
| 30 | shadowdancer | 8,148 | 100% | 0.096 | - | q 24% x 18% z 17% c 15% b1 10% b2 8% |
| 30 | corsair | 8,169 | 100% | 0.878 | - | q 23% x 16% z 11% c 11% r 9% w 8% |
| 30 | pyromancer | 8,166 | 100% | 0.635 | - | burn 24% q 19% z 11% e 11% c 9% x 7% |
| 30 | frostbinder | 8,165 | 100% | 1.012 | - | q 17% r 17% w 14% shatter 13% x 9% z 9% |
| 30 | leymage | 8,170 | 100% | 0.600 | - | r 22% c 15% q 14% b1 13% x 12% z 10% |
| 60 | berserker | 42,837 | 100% | 1.055 | - | q 24% w 20% afterstrike 8% b1 8% b2 8% x 6% |
| 60 | bulwark | 42,832 | 100% | 6.324 | - | q 34% b2 12% b1 11% r 11% c 9% z 9% |
| 60 | samurai | 42,856 | 100% | 0.786 | - | q 36% w 16% r 11% afterstrike 5% b1 5% x 5% |
| 60 | sharpshooter | 42,792 | 100% | 0.685 | - | r 36% afterstrike 17% q 9% b1 8% w 7% b2 6% |
| 60 | windrunner | 42,875 | 100% | 0.521 | - | basic 20% q 17% r 12% x 9% z 8% b2 8% |
| 60 | grovekeeper | 42,791 | 100% | 1.781 | - | q 36% afterstrike 12% x 10% z 9% b1 9% b3 9% |
| 60 | assassin | 42,803 | 100% | 0.506 | - | q 23% r 20% x 8% afterstrike 8% b3 7% b2 7% |
| 60 | shadowdancer | 43,006 | 100% | 0.154 | - | q 27% b3 13% b2 10% b1 10% x 9% z 9% |
| 60 | corsair | 42,763 | 100% | 0.757 | - | q 27% afterstrike 15% w 9% r 8% b2 7% z 7% |
| 60 | pyromancer | 42,868 | 100% | 0.817 | - | e 19% burn 15% q 14% w 10% x 7% b2 6% |
| 60 | frostbinder | 42,838 | 100% | 0.896 | - | r 18% x 11% q 11% b3 9% afterstrike 9% shatter 8% |
| 60 | leymage | 42,870 | 100% | 0.660 | - | q 32% r 17% b1 14% x 10% w 5% b3 5% |
| 100 | berserker | 1,130,014 | 100% | 1.146 | - | w 24% q 17% r 7% x 7% afterstrike 6% c 6% |
| 100 | bulwark | 1,129,743 | 100% | 4.223 | - | q 21% r 13% en2 8% z 8% c 7% w 6% |
| 100 | samurai | 1,127,955 | 100% | 0.853 | - | q 32% w 21% afterstrike 9% e 6% b1 4% r 4% |
| 100 | sharpshooter | 1,130,066 | 100% | 0.920 | - | r 38% afterstrike 17% q 10% en2 6% b2 5% en1 5% |
| 100 | windrunner | 1,130,009 | 100% | 1.603 | - | r 22% basic 12% q 12% en2 10% afterstrike 9% x 6% |
| 100 | grovekeeper | 1,119,561 | 99% | 1.969 | - | q 29% en2 12% afterstrike 9% x 8% b3 8% r 7% |
| 100 | assassin | 1,125,956 | 100% | 0.207 | - | q 22% r 18% p2 14% z 6% en2 6% c 5% |
| 100 | shadowdancer | 1,128,384 | 100% | 0.280 | - | q 27% mark 15% b3 8% x 7% b2 7% c 6% |
| 100 | corsair | 1,120,822 | 99% | 1.531 | - | q 24% x 12% z 10% b2 10% b1 9% w 6% |
| 100 | pyromancer | 1,129,373 | 100% | 0.923 | - | e 16% burn 15% q 13% w 13% b1 8% x 6% |
| 100 | frostbinder | 1,130,274 | 100% | 0.909 | - | x 14% r 11% w 11% q 11% en1 10% b1 7% |
| 100 | leymage | 1,128,521 | 100% | 0.697 | - | q 35% r 22% x 10% w 8% b1 6% afterstrike 5% |
| 150 | berserker | 6,503,862 | 100% | 1.234 | - | w 24% q 18% r 6% en2 6% afterstrike 6% x 5% |
| 150 | bulwark | 6,504,543 | 100% | 4.557 | - | q 17% r 16% en2 12% b3 9% z 7% b2 7% |
| 150 | samurai | 6,474,016 | 100% | 0.995 | - | q 30% w 18% afterstrike 8% e 8% en2 6% r 5% |
| 150 | sharpshooter | 6,500,012 | 100% | 0.661 | - | r 34% afterstrike 13% en2 10% q 9% b1 5% b2 5% |
| 150 | windrunner | 6,502,931 | 100% | 1.002 | - | r 19% basic 17% q 12% en2 11% x 6% w 6% |
| 150 | grovekeeper | 6,459,876 | 99% | 1.565 | - | q 31% en2 14% x 8% r 7% b1 7% afterstrike 7% |
| 150 | assassin | 6,488,542 | 100% | 0.192 | - | q 21% r 16% p2 15% en2 8% w 6% c 5% |
| 150 | shadowdancer | 6,486,008 | 100% | 0.161 | - | q 26% mark 18% b2 8% x 8% b3 8% b1 6% |
| 150 | corsair | 6,439,528 | 99% | 1.559 | - | q 26% x 11% e 10% b2 9% z 9% w 8% |
| 150 | pyromancer | 6,508,914 | 100% | 1.039 | - | e 17% burn 15% w 14% q 13% x 6% z 5% |
| 150 | frostbinder | 6,504,585 | 100% | 1.081 | - | r 12% en2 11% q 10% x 10% en1 9% w 8% |
| 150 | leymage | 6,503,836 | 100% | 0.669 | - | q 31% r 22% x 11% w 6% b1 6% en2 5% |
| 200 | berserker | 48,733,407 | 100% | 1.119 | - | w 22% fifth 15% q 14% b1 6% r 5% b2 5% |
| 200 | bulwark | 48,726,944 | 100% | 2.670 | - | fifth 35% q 12% r 7% e 5% b2 5% en2 5% |
| 200 | samurai | 48,700,469 | 100% | 1.082 | - | q 25% w 18% fifth 16% afterstrike 7% e 6% basic 4% |
| 200 | sharpshooter | 48,665,847 | 100% | 0.828 | - | r 34% afterstrike 12% fifth 9% q 9% w 5% b3 4% |
| 200 | windrunner | 48,708,086 | 100% | 0.846 | - | fifth 17% basic 17% r 16% q 9% en2 7% w 5% |
| 200 | grovekeeper | 48,650,830 | 100% | 1.571 | - | q 23% fifth 20% en2 10% x 7% z 6% b3 6% |
| 200 | assassin | 48,656,052 | 100% | 0.165 | - | q 18% p2 15% r 14% w 6% fifth 6% en1 5% |
| 200 | shadowdancer | 48,772,772 | 100% | 0.129 | - | q 23% mark 16% b3 9% x 8% b1 7% b2 7% |
| 200 | corsair | 48,451,321 | 99% | 1.391 | - | q 22% fifth 19% x 9% z 8% b2 6% b1 6% |
| 200 | pyromancer | 48,743,696 | 100% | 0.920 | - | e 16% fifth 13% burn 12% q 12% w 9% b1 5% |
| 200 | frostbinder | 48,705,665 | 100% | 1.431 | - | fifth 14% r 10% x 9% q 8% en1 8% w 7% |
| 200 | leymage | 48,725,336 | 100% | 0.602 | - | q 28% r 18% x 9% b1 9% fifth 9% b3 6% |
