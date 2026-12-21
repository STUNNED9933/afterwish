# The ledger (src/sim/ledger.js)

Measured 2026-12-21 by `node tools/ledger.mjs`: an average player (test/bench-dps.mjs AVG=1), 240 s on a boss, the middle of 9 fights. Band: within 12% of the middle of the twelve.

| Level | Subclass | Boss DPS | Of the middle | Factor | Where it comes from |
| --- | --- | --- | --- | --- | --- |
| 30 | berserker | 8,272 | 101% | 0.928 | q 35% w 24% e 12% cx 7% x 6% z 4% |
| 30 | bulwark | 8,119 | 99% | 0.876 | q 30% w 22% e 13% x 8% z 7% basic 7% |
| 30 | samurai | 8,095 | 99% | 0.970 | q 40% x 14% z 11% w 9% basic 6% e 6% |
| 30 | sharpshooter | 8,306 | 101% | 1.166 | r 82% q 14% w 2% basic 1% c 0% x 0% |
| 30 | windrunner | 8,206 | 100% | 1.164 | basic 42% r 16% z 16% q 15% c 4% x 3% |
| 30 | grovekeeper | 8,226 | 100% | 1.205 | q 76% z 7% r 6% basic 4% c 3% x 2% |
| 30 | assassin | 8,021 | 98% | 0.329 | q 81% r 5% x 4% z 4% w 3% basic 1% |
| 30 | shadowdancer | 8,438 | 103% | 0.918 | q 28% z 25% x 10% b1 9% b2 9% mark 6% |
| 30 | corsair | 8,161 | 99% | 0.939 | q 54% r 15% w 8% z 6% basic 4% e 3% |
| 30 | pyromancer | 8,225 | 100% | 1.100 | burn 42% e 18% q 13% x 8% w 5% z 4% |
| 30 | frostbinder | 8,195 | 100% | 1.039 | x 20% r 17% q 16% shatter 13% w 11% z 10% |
| 30 | leymage | 8,288 | 101% | 1.150 | r 46% x 18% q 14% w 9% z 4% b1 3% |
| 60 | berserker | 42,814 | 100% | 1.254 | q 29% w 24% afterstrike 10% e 7% r 5% b2 4% |
| 60 | bulwark | 42,797 | 100% | 1.128 | q 49% w 21% e 7% basic 5% afterstrike 4% x 4% |
| 60 | samurai | 42,641 | 99% | 0.771 | q 57% w 12% e 7% afterstrike 6% r 4% x 4% |
| 60 | sharpshooter | 43,080 | 100% | 1.083 | r 68% afterstrike 23% q 6% w 3% basic 1% b1 0% |
| 60 | windrunner | 43,229 | 101% | 0.971 | basic 52% r 18% afterstrike 14% z 9% q 7% c 5% |
| 60 | grovekeeper | 42,688 | 99% | 1.076 | q 81% afterstrike 7% r 3% z 2% c 2% basic 2% |
| 60 | assassin | 43,149 | 100% | 0.522 | q 64% r 13% afterstrike 7% w 4% x 3% z 3% |
| 60 | shadowdancer | 43,068 | 100% | 0.972 | afterstrike 34% q 23% z 8% b1 8% b2 8% mark 4% |
| 60 | corsair | 43,549 | 101% | 0.823 | q 50% afterstrike 14% w 10% r 8% e 5% z 4% |
| 60 | pyromancer | 43,365 | 101% | 1.244 | e 29% burn 23% q 10% w 10% x 7% afterstrike 7% |
| 60 | frostbinder | 42,897 | 100% | 0.956 | x 21% r 18% q 13% shatter 9% afterstrike 8% w 6% |
| 60 | leymage | 42,627 | 99% | 0.973 | q 41% r 28% x 10% w 10% afterstrike 5% b1 3% |
| 100 | berserker | 1,131,551 | 100% | 1.047 | w 23% q 14% z 14% b2 9% x 9% afterstrike 5% |
| 100 | bulwark | 1,158,505 | 102% | 1.019 | q 48% w 23% basic 8% e 6% afterstrike 5% cx 3% |
| 100 | samurai | 1,171,299 | 103% | 0.819 | q 50% w 19% e 11% afterstrike 7% r 6% basic 3% |
| 100 | sharpshooter | 1,426,396 | 126% | 1.491 | r 57% afterstrike 24% q 7% en1 5% en2 5% w 2% |
| 100 | windrunner | 1,134,405 | 100% | 0.738 | basic 23% z 19% c 18% r 11% b3 7% x 6% |
| 100 | grovekeeper | 1,126,243 | 99% | 1.265 | q 78% afterstrike 6% en1 4% r 4% z 2% c 2% |
| 100 | assassin | 1,131,167 | 100% | 0.416 | q 61% p2 13% r 8% afterstrike 5% en1 3% z 2% |
| 100 | shadowdancer | 1,137,099 | 100% | 1.075 | z 20% afterstrike 18% q 15% b1 15% mark 6% b2 6% |
| 100 | corsair | 1,264,185 | 111% | 1.182 | en1 40% q 30% z 12% en2 11% x 5% afterstrike 3% |
| 100 | pyromancer | 1,125,310 | 99% | 1.056 | e 20% burn 17% en1 12% x 12% q 10% w 9% |
| 100 | frostbinder | 1,158,958 | 102% | 0.893 | en2 24% x 18% r 9% en1 8% b1 6% w 6% |
| 100 | leymage | 1,130,108 | 100% | 0.932 | q 45% r 26% w 10% afterstrike 6% x 5% en2 4% |
| 150 | berserker | 6,605,419 | 99% | 1.236 | w 25% q 13% z 13% b2 8% x 8% b3 5% |
| 150 | bulwark | 6,700,486 | 100% | 1.180 | q 49% w 18% basic 12% e 6% afterstrike 5% cx 3% |
| 150 | samurai | 6,820,369 | 102% | 0.859 | q 54% w 16% e 10% afterstrike 7% r 6% basic 3% |
| 150 | sharpshooter | 8,622,688 | 129% | 1.209 | r 60% afterstrike 21% en2 7% q 6% en1 4% w 2% |
| 150 | windrunner | 6,570,897 | 99% | 0.645 | basic 31% z 17% c 15% r 12% en2 9% b3 6% |
| 150 | grovekeeper | 6,566,178 | 98% | 0.932 | q 84% afterstrike 4% en1 3% r 2% basic 1% z 1% |
| 150 | assassin | 6,611,813 | 99% | 0.487 | q 58% p2 13% r 10% afterstrike 5% en1 3% z 2% |
| 150 | shadowdancer | 6,978,157 | 105% | 0.994 | z 18% q 17% afterstrike 16% b1 14% mark 10% b2 5% |
| 150 | corsair | 7,291,007 | 109% | 1.243 | en1 31% q 27% en2 24% z 12% x 5% w 3% |
| 150 | pyromancer | 6,655,851 | 100% | 1.160 | e 19% burn 16% x 12% en1 11% q 10% w 10% |
| 150 | frostbinder | 6,338,232 | 95% | 0.922 | en2 22% x 19% r 10% en1 7% q 6% z 5% |
| 150 | leymage | 6,682,050 | 100% | 1.006 | q 41% r 28% w 9% en2 7% afterstrike 6% x 4% |
| 200 | berserker | 45,507,896 | 100% | 1.064 | w 27% q 13% fifth 10% z 8% b2 8% x 7% |
| 200 | bulwark | 45,599,808 | 100% | 1.028 | q 43% w 17% basic 13% fifth 9% e 6% afterstrike 5% |
| 200 | samurai | 47,653,560 | 104% | 0.996 | q 44% w 15% fifth 10% e 8% r 8% afterstrike 7% |
| 200 | sharpshooter | 40,377,084 | 89% | 1.080 | r 46% afterstrike 17% en1 10% en2 10% fifth 9% q 5% |
| 200 | windrunner | 45,757,139 | 100% | 0.705 | basic 32% r 14% z 14% c 13% en2 8% b3 5% |
| 200 | grovekeeper | 45,354,040 | 99% | 0.960 | q 83% afterstrike 3% fifth 3% en1 2% r 2% basic 1% |
| 200 | assassin | 45,366,692 | 99% | 0.469 | q 55% p2 12% r 10% afterstrike 4% en1 4% fifth 3% |
| 200 | shadowdancer | 46,601,026 | 102% | 0.883 | z 20% afterstrike 14% q 14% b1 12% fifth 10% mark 8% |
| 200 | corsair | 55,232,011 | 121% | 1.031 | q 23% en1 20% en2 19% z 15% fifth 12% x 6% |
| 200 | pyromancer | 45,354,971 | 99% | 1.048 | e 18% burn 15% w 11% x 10% q 10% en1 8% |
| 200 | frostbinder | 47,361,075 | 104% | 1.130 | x 16% fifth 16% en2 15% en1 9% r 8% w 5% |
| 200 | leymage | 45,603,387 | 100% | 0.861 | q 36% r 25% fifth 10% w 8% en2 6% afterstrike 5% |
