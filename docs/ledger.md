# The ledger (src/sim/ledger.js)

Measured 2026-12-24 by `node tools/ledger.mjs`: an average player (test/bench-dps.mjs AVG=1), 180 s on a boss, the middle of 5 fights. Band: within 12% of the middle of the twelve.

| Level | Subclass | Boss DPS | Of the middle | Factor | 3 packs (PACKS=1; not evened) | Where it comes from |
| --- | --- | --- | --- | --- | --- | --- |
| 30 | berserker | 8,158 | 100% | 0.772 | - | q 27% w 20% x 11% e 10% c 9% cx 6% |
| 30 | bulwark | 8,159 | 100% | 0.880 | - | q 14% x 14% z 11% c 11% w 10% r 8% |
| 30 | samurai | 8,164 | 100% | 0.921 | - | z 15% x 15% q 13% c 13% r 12% w 12% |
| 30 | sharpshooter | 8,163 | 100% | 0.533 | - | r 25% q 20% x 14% z 14% w 7% c 6% |
| 30 | windrunner | 8,165 | 100% | 0.538 | - | q 31% z 13% x 12% basic 11% r 9% w 7% |
| 30 | grovekeeper | 8,151 | 100% | 1.356 | - | q 27% x 21% z 19% b1 11% r 10% c 8% |
| 30 | assassin | 8,167 | 100% | 0.386 | - | q 38% x 12% z 12% c 10% r 9% w 7% |
| 30 | shadowdancer | 8,174 | 100% | 0.162 | - | q 25% x 20% c 16% z 14% b1 10% b2 8% |
| 30 | corsair | 8,159 | 100% | 0.892 | - | q 24% x 15% z 11% r 11% c 10% w 9% |
| 30 | pyromancer | 8,162 | 100% | 0.677 | - | burn 23% q 16% c 16% z 10% e 10% x 6% |
| 30 | frostbinder | 8,162 | 100% | 0.986 | - | r 21% q 14% w 13% shatter 12% c 9% x 9% |
| 30 | leymage | 8,159 | 100% | 0.570 | - | r 22% c 22% q 12% x 11% b1 11% z 9% |
| 60 | berserker | 42,832 | 100% | 1.051 | - | q 23% w 19% afterstrike 8% x 8% c 6% b3 5% |
| 60 | bulwark | 42,821 | 100% | 1.230 | - | q 28% r 9% w 9% b2 7% x 7% b3 7% |
| 60 | samurai | 42,837 | 100% | 0.810 | - | q 34% w 17% r 10% afterstrike 7% b2 5% x 5% |
| 60 | sharpshooter | 42,810 | 100% | 0.611 | - | r 30% afterstrike 14% q 11% c 9% w 7% b1 6% |
| 60 | windrunner | 42,854 | 100% | 0.522 | - | basic 21% q 16% r 12% x 9% z 8% afterstrike 8% |
| 60 | grovekeeper | 42,840 | 100% | 1.561 | - | q 39% afterstrike 11% b1 9% z 9% x 9% b3 7% |
| 60 | assassin | 42,881 | 100% | 0.460 | - | q 23% r 21% w 10% x 7% afterstrike 7% c 6% |
| 60 | shadowdancer | 42,792 | 100% | 0.221 | - | q 24% b3 17% x 11% b1 9% b2 9% afterstrike 8% |
| 60 | corsair | 42,829 | 100% | 0.715 | - | q 25% afterstrike 14% w 13% r 10% b1 8% b2 6% |
| 60 | pyromancer | 42,847 | 100% | 0.843 | - | e 19% burn 15% q 13% w 11% c 8% b1 7% |
| 60 | frostbinder | 42,820 | 100% | 0.884 | - | r 21% b3 12% x 10% q 10% shatter 8% w 7% |
| 60 | leymage | 42,843 | 100% | 0.603 | - | q 28% r 18% b1 15% x 10% c 6% w 5% |
| 100 | berserker | 1,129,313 | 100% | 1.056 | - | w 23% q 16% b1 7% r 7% x 6% afterstrike 6% |
| 100 | bulwark | 1,129,262 | 100% | 1.068 | - | q 26% en2 9% basic 8% w 8% r 8% z 6% |
| 100 | samurai | 1,129,491 | 100% | 0.747 | - | q 32% w 20% en1 10% afterstrike 8% e 7% r 5% |
| 100 | sharpshooter | 1,129,479 | 100% | 0.937 | - | r 37% afterstrike 17% q 11% x 8% z 6% b1 5% |
| 100 | windrunner | 1,129,433 | 100% | 1.633 | - | r 24% basic 13% q 12% afterstrike 9% en2 7% b1 5% |
| 100 | grovekeeper | 1,128,551 | 100% | 1.775 | - | q 33% r 8% x 8% afterstrike 8% z 8% en2 7% |
| 100 | assassin | 1,128,939 | 100% | 0.183 | - | q 19% r 18% p2 15% en2 7% b1 6% w 5% |
| 100 | shadowdancer | 1,130,764 | 100% | 0.378 | - | q 30% mark 14% b1 8% afterstrike 7% b2 7% x 6% |
| 100 | corsair | 1,128,045 | 100% | 1.335 | - | q 23% z 11% x 9% w 8% b2 7% en2 7% |
| 100 | pyromancer | 1,129,057 | 100% | 0.925 | - | e 19% burn 16% q 13% w 11% b1 6% x 6% |
| 100 | frostbinder | 1,129,932 | 100% | 0.922 | - | r 15% w 10% x 9% en1 9% q 9% en2 8% |
| 100 | leymage | 1,128,957 | 100% | 0.656 | - | q 33% r 20% x 10% b1 9% w 7% en2 5% |
| 150 | berserker | 6,505,285 | 100% | 1.166 | - | w 23% q 17% en2 9% r 7% b3 6% b1 6% |
| 150 | bulwark | 6,503,083 | 100% | 1.155 | - | q 23% basic 12% en2 11% w 9% r 7% z 6% |
| 150 | samurai | 6,495,783 | 100% | 0.870 | - | q 32% w 19% afterstrike 9% en1 7% e 6% r 6% |
| 150 | sharpshooter | 6,504,209 | 100% | 0.669 | - | r 39% afterstrike 16% q 10% x 6% z 5% w 5% |
| 150 | windrunner | 6,501,228 | 100% | 1.013 | - | r 20% basic 15% q 12% en2 11% b1 7% afterstrike 6% |
| 150 | grovekeeper | 6,503,383 | 100% | 1.458 | - | q 37% en2 9% z 8% x 8% r 7% b1 7% |
| 150 | assassin | 6,510,578 | 100% | 0.185 | - | r 20% q 17% p2 15% en2 10% b1 6% z 5% |
| 150 | shadowdancer | 6,502,596 | 100% | 0.218 | - | q 30% mark 21% en2 8% b1 7% x 7% b2 7% |
| 150 | corsair | 6,491,353 | 100% | 1.289 | - | q 23% en2 14% x 8% e 7% z 7% b2 7% |
| 150 | pyromancer | 6,502,059 | 100% | 0.995 | - | e 18% burn 15% q 13% w 11% en2 5% afterstrike 5% |
| 150 | frostbinder | 6,502,642 | 100% | 1.010 | - | r 15% en2 14% q 9% en1 9% x 8% w 8% |
| 150 | leymage | 6,508,385 | 100% | 0.642 | - | q 29% r 19% x 11% b1 9% en2 8% w 6% |
| 200 | berserker | 48,704,472 | 100% | 1.132 | - | w 25% q 15% fifth 8% r 6% z 5% b1 5% |
| 200 | bulwark | 48,743,677 | 100% | 1.137 | - | q 18% basic 14% r 9% w 8% fifth 7% b2 6% |
| 200 | samurai | 48,393,875 | 99% | 1.027 | - | q 26% w 18% fifth 11% afterstrike 8% r 6% e 6% |
| 200 | sharpshooter | 48,725,038 | 100% | 0.754 | - | r 32% afterstrike 13% q 9% en1 7% b1 7% en2 6% |
| 200 | windrunner | 49,274,847 | 101% | 0.804 | - | fifth 22% basic 14% r 14% q 9% en2 6% b1 6% |
| 200 | grovekeeper | 48,612,619 | 100% | 1.545 | - | q 31% fifth 11% x 8% b1 8% z 7% en2 6% |
| 200 | assassin | 48,833,062 | 100% | 0.175 | - | r 19% q 19% p2 15% fifth 6% en2 5% b2 5% |
| 200 | shadowdancer | 48,661,875 | 100% | 0.209 | - | q 25% mark 16% b1 8% en2 8% x 7% b2 7% |
| 200 | corsair | 48,622,739 | 100% | 1.199 | - | q 21% en2 12% x 9% fifth 8% z 7% e 6% |
| 200 | pyromancer | 48,754,659 | 100% | 0.970 | - | e 16% burn 13% q 12% fifth 10% w 8% en2 6% |
| 200 | frostbinder | 48,707,661 | 100% | 1.407 | - | r 14% fifth 10% en2 10% x 9% q 7% w 7% |
| 200 | leymage | 48,756,074 | 100% | 0.562 | - | q 28% r 18% b1 10% x 10% fifth 9% en2 6% |
