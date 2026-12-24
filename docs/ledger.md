# The ledger (src/sim/ledger.js)

Measured 2026-12-24 by `node tools/ledger.mjs`: an average player (test/bench-dps.mjs AVG=1), 120 s on a boss, the middle of 3 fights. Band: within 12% of the middle of the twelve.

| Level | Subclass | Boss DPS | Of the middle | Factor | 3 packs (PACKS=1; not evened) | Where it comes from |
| --- | --- | --- | --- | --- | --- | --- |
| 30 | berserker | 8,165 | 100% | 0.794 | - | q 29% w 21% e 8% x 8% c 8% b1 6% |
| 30 | bulwark | 8,160 | 100% | 0.787 | - | x 14% r 14% q 13% z 11% c 11% w 9% |
| 30 | samurai | 8,155 | 100% | 0.793 | - | r 15% x 13% q 12% c 12% z 11% w 10% |
| 30 | sharpshooter | 8,158 | 100% | 0.563 | - | r 26% z 21% q 21% x 9% b2 7% w 6% |
| 30 | windrunner | 8,164 | 100% | 0.529 | - | q 32% x 13% z 13% basic 10% r 9% w 7% |
| 30 | grovekeeper | 8,157 | 100% | 1.346 | - | q 22% c 21% x 20% z 16% b1 9% r 7% |
| 30 | assassin | 8,163 | 100% | 0.373 | - | q 37% x 13% z 13% c 11% r 9% b2 6% |
| 30 | shadowdancer | 8,148 | 100% | 0.096 | - | q 24% x 18% z 17% c 15% b1 10% b2 8% |
| 30 | corsair | 8,159 | 100% | 0.877 | - | q 23% x 16% z 11% c 11% r 9% w 8% |
| 30 | pyromancer | 8,165 | 100% | 0.634 | - | burn 24% q 19% e 11% z 11% c 9% w 7% |
| 30 | frostbinder | 8,157 | 100% | 0.979 | - | q 17% r 16% w 14% shatter 12% x 9% z 9% |
| 30 | leymage | 8,154 | 100% | 0.732 | - | r 27% q 15% c 14% b1 12% z 10% w 6% |
| 60 | berserker | 42,837 | 100% | 1.055 | - | q 24% w 20% afterstrike 8% b1 8% b2 8% x 6% |
| 60 | bulwark | 42,835 | 100% | 1.096 | - | q 25% r 15% w 10% x 7% b2 7% b1 7% |
| 60 | samurai | 42,856 | 100% | 0.786 | - | q 36% w 16% r 11% afterstrike 5% b1 5% x 5% |
| 60 | sharpshooter | 42,855 | 100% | 0.686 | - | r 36% afterstrike 17% q 9% b1 8% w 7% b2 6% |
| 60 | windrunner | 42,789 | 100% | 0.520 | - | basic 20% q 17% r 12% x 9% z 8% b2 8% |
| 60 | grovekeeper | 42,836 | 100% | 1.783 | - | q 36% afterstrike 12% x 10% z 9% b1 9% b3 9% |
| 60 | assassin | 42,803 | 100% | 0.506 | - | q 23% r 20% x 8% afterstrike 8% b3 7% b2 7% |
| 60 | shadowdancer | 42,726 | 100% | 0.153 | - | q 27% b3 13% b2 10% b1 10% x 9% z 9% |
| 60 | corsair | 42,824 | 100% | 0.758 | - | q 27% afterstrike 15% w 9% r 8% b2 7% z 7% |
| 60 | pyromancer | 42,846 | 100% | 0.819 | - | e 19% burn 15% q 14% w 11% x 6% b1 6% |
| 60 | frostbinder | 42,821 | 100% | 0.909 | - | r 18% x 11% q 11% afterstrike 9% shatter 8% w 8% |
| 60 | leymage | 42,820 | 100% | 0.738 | - | q 35% r 20% b1 12% x 8% w 6% b3 5% |
| 100 | berserker | 1,130,014 | 100% | 1.146 | - | w 24% q 17% r 7% x 7% afterstrike 6% c 6% |
| 100 | bulwark | 1,129,502 | 100% | 1.046 | - | q 28% w 9% basic 8% r 8% z 6% b2 6% |
| 100 | samurai | 1,129,438 | 100% | 0.854 | - | q 32% w 21% afterstrike 9% e 6% b1 4% r 4% |
| 100 | sharpshooter | 1,130,066 | 100% | 0.920 | - | r 38% afterstrike 17% q 10% en2 6% b2 5% en1 5% |
| 100 | windrunner | 1,129,900 | 100% | 1.598 | - | r 22% basic 12% q 12% en2 10% afterstrike 9% x 6% |
| 100 | grovekeeper | 1,128,832 | 100% | 1.982 | - | q 29% en2 12% afterstrike 9% x 8% b3 8% r 7% |
| 100 | assassin | 1,131,452 | 100% | 0.208 | - | q 22% r 18% p2 14% z 6% en2 6% c 5% |
| 100 | shadowdancer | 1,128,384 | 100% | 0.280 | - | q 27% mark 15% b3 8% x 7% b2 7% c 6% |
| 100 | corsair | 1,128,800 | 100% | 1.540 | - | q 24% x 12% z 10% b2 10% b1 9% w 6% |
| 100 | pyromancer | 1,130,009 | 100% | 0.923 | - | e 16% burn 15% w 14% q 13% b1 8% z 6% |
| 100 | frostbinder | 1,129,862 | 100% | 0.926 | - | x 15% r 11% w 11% q 11% b1 7% en1 7% |
| 100 | leymage | 1,128,832 | 100% | 0.655 | - | q 33% r 22% b1 12% x 9% w 8% afterstrike 4% |
| 150 | berserker | 6,503,862 | 100% | 1.234 | - | w 24% q 18% r 6% en2 6% afterstrike 6% x 5% |
| 150 | bulwark | 6,502,405 | 100% | 1.108 | - | q 26% basic 11% r 9% w 8% en2 7% b1 6% |
| 150 | samurai | 6,504,411 | 100% | 0.999 | - | q 30% w 18% afterstrike 8% e 8% en2 6% r 5% |
| 150 | sharpshooter | 6,500,012 | 100% | 0.661 | - | r 34% afterstrike 13% en2 10% q 9% b1 5% b2 5% |
| 150 | windrunner | 6,502,606 | 100% | 1.001 | - | r 19% basic 17% q 12% en2 11% x 6% z 6% |
| 150 | grovekeeper | 6,501,317 | 100% | 1.573 | - | q 31% en2 14% x 8% r 7% b1 7% afterstrike 7% |
| 150 | assassin | 6,488,542 | 100% | 0.192 | - | q 21% r 16% p2 15% en2 8% w 6% c 5% |
| 150 | shadowdancer | 6,486,008 | 100% | 0.161 | - | q 26% mark 18% b2 8% x 8% b3 8% b1 6% |
| 150 | corsair | 6,499,319 | 100% | 1.571 | - | q 26% x 11% e 10% b2 9% z 9% w 8% |
| 150 | pyromancer | 6,502,747 | 100% | 1.026 | - | e 17% w 15% burn 15% q 13% b1 6% x 5% |
| 150 | frostbinder | 6,504,128 | 100% | 1.095 | - | r 12% en2 11% q 11% x 11% w 8% c 7% |
| 150 | leymage | 6,505,301 | 100% | 0.617 | - | q 30% r 20% b1 14% x 10% w 6% afterstrike 4% |
| 200 | berserker | 48,733,407 | 100% | 1.119 | - | w 22% fifth 15% q 14% b1 6% r 5% b2 5% |
| 200 | bulwark | 48,714,501 | 100% | 1.119 | - | q 18% fifth 15% basic 13% w 6% r 6% z 5% |
| 200 | samurai | 48,700,469 | 100% | 1.082 | - | q 25% w 18% fifth 16% afterstrike 7% e 6% basic 4% |
| 200 | sharpshooter | 48,726,862 | 100% | 0.829 | - | r 34% afterstrike 12% fifth 9% q 9% w 5% b3 4% |
| 200 | windrunner | 48,708,086 | 100% | 0.846 | - | fifth 17% basic 17% r 16% q 9% en2 7% w 5% |
| 200 | grovekeeper | 48,723,748 | 100% | 1.573 | - | q 23% fifth 20% en2 10% x 7% z 6% b3 6% |
| 200 | assassin | 48,656,052 | 100% | 0.165 | - | q 18% p2 15% r 14% w 6% fifth 6% en1 5% |
| 200 | shadowdancer | 48,772,772 | 100% | 0.129 | - | q 23% mark 16% b3 9% x 8% b1 7% b2 7% |
| 200 | corsair | 48,699,082 | 100% | 1.397 | - | q 22% fifth 19% x 9% z 8% b2 6% b1 6% |
| 200 | pyromancer | 48,701,202 | 100% | 0.935 | - | e 16% fifth 13% burn 13% q 12% w 10% b2 5% |
| 200 | frostbinder | 48,718,983 | 100% | 1.448 | - | fifth 14% r 10% x 10% q 8% w 7% en2 7% |
| 200 | leymage | 48,726,556 | 100% | 0.523 | - | q 25% b1 23% r 15% fifth 10% x 7% w 4% |
