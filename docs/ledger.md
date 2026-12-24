# The ledger (src/sim/ledger.js)

Measured 2026-12-24 by `node tools/ledger.mjs`: an average player (test/bench-dps.mjs AVG=1), 180 s on a boss, the middle of 5 fights. Band: within 12% of the middle of the twelve.

| Level | Subclass | Boss DPS | Of the middle | Factor | 3 packs (PACKS=1; not evened) | Where it comes from |
| --- | --- | --- | --- | --- | --- | --- |
| 30 | berserker | 8,158 | 100% | 0.772 | - | q 27% w 20% x 11% e 10% c 9% cx 6% |
| 30 | bulwark | 8,159 | 100% | 0.880 | - | q 14% x 14% z 11% c 11% w 10% r 8% |
| 30 | samurai | 8,164 | 100% | 0.921 | - | z 15% x 15% q 13% c 13% r 12% w 12% |
| 30 | sharpshooter | 8,163 | 100% | 0.533 | - | r 25% q 20% x 14% z 14% w 7% c 6% |
| 30 | windrunner | 8,155 | 100% | 0.068 | - | q 40% z 17% x 10% w 9% b2 8% b1 8% |
| 30 | grovekeeper | 8,183 | 100% | 1.360 | - | q 27% x 21% z 19% b1 11% r 10% c 8% |
| 30 | assassin | 8,167 | 100% | 0.386 | - | q 38% x 12% z 12% c 10% r 9% w 7% |
| 30 | shadowdancer | 8,174 | 100% | 0.162 | - | q 25% x 20% c 16% z 14% b1 10% b2 8% |
| 30 | corsair | 8,159 | 100% | 0.892 | - | q 24% x 15% z 11% r 11% c 10% w 9% |
| 30 | pyromancer | 8,162 | 100% | 0.677 | - | burn 23% q 16% c 16% z 10% e 10% x 6% |
| 30 | frostbinder | 8,162 | 100% | 0.986 | - | r 21% q 14% w 13% shatter 12% c 9% x 9% |
| 30 | leymage | 8,159 | 100% | 0.570 | - | r 22% c 22% q 12% x 11% b1 11% z 9% |
| 60 | berserker | 42,832 | 100% | 1.051 | - | q 23% w 19% afterstrike 8% x 8% c 6% b3 5% |
| 60 | bulwark | 42,855 | 100% | 1.231 | - | q 28% r 9% w 9% b2 7% x 7% b3 7% |
| 60 | samurai | 42,837 | 100% | 0.810 | - | q 34% w 17% r 10% afterstrike 7% b2 5% x 5% |
| 60 | sharpshooter | 42,810 | 100% | 0.611 | - | r 30% afterstrike 14% q 11% c 9% w 7% b1 6% |
| 60 | windrunner | 42,952 | 100% | 0.080 | - | q 24% z 12% b2 12% w 11% b1 11% c 10% |
| 60 | grovekeeper | 42,859 | 100% | 1.562 | - | q 39% afterstrike 11% b1 9% z 9% x 9% b3 7% |
| 60 | assassin | 42,962 | 100% | 0.461 | - | q 23% r 21% w 10% x 7% afterstrike 7% c 6% |
| 60 | shadowdancer | 42,792 | 100% | 0.221 | - | q 24% b3 17% x 11% b1 9% b2 9% afterstrike 8% |
| 60 | corsair | 42,829 | 100% | 0.715 | - | q 25% afterstrike 14% w 13% r 10% b1 8% b2 6% |
| 60 | pyromancer | 42,801 | 100% | 0.842 | - | e 19% burn 15% q 13% w 11% c 8% b1 7% |
| 60 | frostbinder | 42,820 | 100% | 0.884 | - | r 21% b3 12% x 10% q 10% shatter 8% w 7% |
| 60 | leymage | 42,843 | 100% | 0.603 | - | q 28% r 18% b1 15% x 10% c 6% w 5% |
| 100 | berserker | 1,129,313 | 100% | 1.056 | - | w 23% q 16% b1 7% r 7% x 6% afterstrike 6% |
| 100 | bulwark | 1,130,319 | 100% | 1.069 | - | q 26% en2 9% basic 8% w 8% r 8% z 6% |
| 100 | samurai | 1,134,572 | 100% | 0.750 | - | q 32% w 20% en1 10% afterstrike 8% e 7% r 5% |
| 100 | sharpshooter | 1,130,722 | 100% | 0.938 | - | r 37% afterstrike 17% q 11% x 8% z 6% b1 5% |
| 100 | windrunner | 1,150,514 | 102% | 0.038 | - | q 19% en2 13% b1 10% b2 10% z 9% x 9% |
| 100 | grovekeeper | 1,134,037 | 100% | 1.782 | - | q 33% r 8% x 8% afterstrike 8% z 8% en2 7% |
| 100 | assassin | 1,128,939 | 100% | 0.183 | - | q 19% r 18% p2 15% en2 7% b1 6% w 5% |
| 100 | shadowdancer | 1,130,764 | 100% | 0.378 | - | q 30% mark 14% b1 8% afterstrike 7% b2 7% x 6% |
| 100 | corsair | 1,135,324 | 101% | 1.342 | - | q 23% z 11% x 9% w 8% b2 7% en2 7% |
| 100 | pyromancer | 1,130,277 | 100% | 0.926 | - | e 19% burn 16% q 13% w 11% b1 6% x 6% |
| 100 | frostbinder | 1,128,707 | 100% | 0.921 | - | r 15% w 10% x 9% en1 9% q 9% en2 8% |
| 100 | leymage | 1,130,678 | 100% | 0.657 | - | q 33% r 20% x 10% b1 9% w 7% en2 5% |
| 150 | berserker | 6,505,285 | 100% | 1.166 | - | w 23% q 17% en2 9% r 7% b3 6% b1 6% |
| 150 | bulwark | 6,503,083 | 100% | 1.155 | - | q 23% basic 12% en2 11% w 9% r 7% z 6% |
| 150 | samurai | 6,557,114 | 101% | 0.877 | - | q 32% w 19% afterstrike 9% en1 7% e 6% r 6% |
| 150 | sharpshooter | 6,504,209 | 100% | 0.669 | - | r 39% afterstrike 16% q 10% x 6% z 5% w 5% |
| 150 | windrunner | 6,553,041 | 101% | 0.032 | - | q 18% en2 18% b1 10% x 10% z 9% b2 8% |
| 150 | grovekeeper | 6,497,922 | 100% | 1.457 | - | q 37% en2 9% z 8% x 8% r 7% b1 7% |
| 150 | assassin | 6,510,578 | 100% | 0.185 | - | r 20% q 17% p2 15% en2 10% b1 6% z 5% |
| 150 | shadowdancer | 6,532,705 | 100% | 0.219 | - | q 30% mark 21% en2 8% b1 7% x 7% b2 7% |
| 150 | corsair | 6,561,358 | 101% | 1.300 | - | q 23% en2 14% x 8% z 8% e 7% b2 7% |
| 150 | pyromancer | 6,508,594 | 100% | 0.996 | - | e 18% burn 15% q 13% w 11% en2 5% afterstrike 5% |
| 150 | frostbinder | 6,509,080 | 100% | 1.011 | - | r 15% en2 14% q 9% en1 9% x 8% w 8% |
| 150 | leymage | 6,498,247 | 100% | 0.641 | - | q 29% r 19% x 11% b1 9% en2 8% w 6% |
| 200 | berserker | 48,748,161 | 100% | 1.133 | - | w 25% q 15% fifth 8% r 6% z 5% b1 5% |
| 200 | bulwark | 48,682,739 | 100% | 1.136 | - | q 18% basic 14% r 9% w 8% fifth 7% b2 6% |
| 200 | samurai | 49,190,111 | 101% | 1.037 | - | q 26% w 18% fifth 11% afterstrike 8% r 6% e 6% |
| 200 | sharpshooter | 48,725,038 | 100% | 0.754 | - | r 32% afterstrike 13% q 9% en1 7% b1 7% en2 6% |
| 200 | windrunner | 48,890,781 | 100% | 0.043 | - | q 17% b1 12% z 11% x 10% b2 9% en2 9% |
| 200 | grovekeeper | 48,238,444 | 99% | 1.530 | - | q 31% fifth 11% x 9% b1 7% z 7% en2 6% |
| 200 | assassin | 48,457,192 | 99% | 0.174 | - | r 19% q 19% p2 15% fifth 6% en2 5% b2 5% |
| 200 | shadowdancer | 48,661,875 | 100% | 0.209 | - | q 25% mark 16% b1 8% en2 8% x 7% b2 7% |
| 200 | corsair | 48,833,487 | 100% | 1.202 | - | q 21% en2 12% x 9% fifth 8% z 7% e 6% |
| 200 | pyromancer | 48,626,693 | 100% | 0.968 | - | e 16% burn 13% q 12% fifth 10% w 8% en2 6% |
| 200 | frostbinder | 48,707,661 | 100% | 1.407 | - | r 14% fifth 10% en2 10% x 9% q 7% w 7% |
| 200 | leymage | 48,756,074 | 100% | 0.562 | - | q 28% r 18% b1 10% x 10% fifth 9% en2 6% |
