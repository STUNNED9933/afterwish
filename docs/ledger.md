# The ledger (src/sim/ledger.js)

Measured 2026-12-25 by `node tools/ledger.mjs`: an average player (test/bench-dps.mjs AVG=1), 120 s on a boss, the middle of 3 fights. Band: within 12% of the middle of the twelve.

| Level | Subclass | Boss DPS | Of the middle | Factor | 3 packs (PACKS=1; not evened) | Where it comes from |
| --- | --- | --- | --- | --- | --- | --- |
| 30 | berserker | 8,156 | 100% | 0.463 | - | c 19% q 18% x 15% w 14% z 9% e 6% |
| 30 | bulwark | 8,166 | 100% | 0.455 | - | x 19% c 19% z 17% r 9% q 7% b1 6% |
| 30 | samurai | 8,164 | 100% | 0.643 | - | c 21% x 19% z 18% r 10% q 7% w 6% |
| 30 | sharpshooter | 8,157 | 100% | 0.666 | - | r 50% z 14% q 12% x 7% b2 5% c 5% |
| 30 | windrunner | 8,162 | 100% | 0.614 | - | x 20% z 19% q 18% basic 11% r 9% c 6% |
| 30 | grovekeeper | 8,161 | 100% | 1.339 | - | c 27% x 23% z 17% r 13% q 10% b1 6% |
| 30 | assassin | 8,110 | 99% | 0.258 | - | q 21% x 20% c 19% z 15% r 10% b2 5% |
| 30 | shadowdancer | 8,185 | 100% | 0.098 | - | z 25% c 24% x 24% q 10% b2 8% b1 7% |
| 30 | corsair | 8,161 | 100% | 1.823 | - | r 20% z 18% x 16% c 13% w 12% b2 6% |
| 30 | pyromancer | 8,157 | 100% | 0.504 | - | burn 26% z 16% q 13% x 12% c 10% b1 5% |
| 30 | frostbinder | 8,164 | 100% | 1.079 | - | r 19% z 13% shatter 13% w 12% q 11% c 10% |
| 30 | leymage | 8,155 | 100% | 0.321 | - | r 20% c 18% z 15% b1 12% x 11% q 9% |
| 60 | berserker | 42,864 | 100% | 0.630 | - | b3 16% q 16% w 12% c 11% x 9% z 8% |
| 60 | bulwark | 42,821 | 100% | 0.808 | - | q 14% b3 12% x 12% r 11% z 10% c 10% |
| 60 | samurai | 42,811 | 100% | 0.800 | - | q 30% w 13% r 9% x 8% z 7% b3 6% |
| 60 | sharpshooter | 42,850 | 100% | 0.634 | - | r 51% afterstrike 17% q 5% x 5% b3 5% c 4% |
| 60 | windrunner | 42,799 | 100% | 0.520 | - | basic 20% x 12% r 11% z 10% c 10% b3 9% |
| 60 | grovekeeper | 42,816 | 100% | 1.941 | - | q 18% afterstrike 13% b3 13% c 12% x 12% z 10% |
| 60 | assassin | 42,395 | 99% | 0.327 | - | r 25% b3 17% q 12% x 9% c 8% z 8% |
| 60 | shadowdancer | 42,737 | 100% | 0.201 | - | x 15% b3 15% c 15% z 13% q 13% b2 10% |
| 60 | corsair | 42,841 | 100% | 1.993 | - | r 21% q 14% afterstrike 13% w 12% x 9% z 8% |
| 60 | pyromancer | 42,823 | 100% | 0.658 | - | burn 16% e 14% x 11% q 10% w 9% z 8% |
| 60 | frostbinder | 42,828 | 100% | 0.796 | - | r 19% c 11% b3 11% x 9% afterstrike 8% shatter 8% |
| 60 | leymage | 42,795 | 100% | 0.359 | - | q 26% r 15% x 14% b3 12% b1 12% z 6% |
| 80 | berserker | 164,902 | 100% | 0.761 | - | b3 17% w 14% q 12% x 10% c 10% z 8% |
| 80 | bulwark | 165,040 | 100% | 0.967 | - | q 15% r 11% b3 11% z 10% x 9% c 9% |
| 80 | samurai | 165,104 | 100% | 0.840 | - | q 20% w 13% r 10% en1 9% x 7% b1 6% |
| 80 | sharpshooter | 165,066 | 100% | 0.842 | - | r 49% afterstrike 18% en1 7% q 6% z 5% x 4% |
| 80 | windrunner | 165,078 | 100% | 0.952 | - | r 17% basic 16% z 10% x 9% b3 9% c 8% |
| 80 | grovekeeper | 165,180 | 100% | 2.127 | - | x 14% b3 14% en1 13% q 13% afterstrike 10% z 10% |
| 80 | assassin | 164,582 | 100% | 0.329 | - | r 20% b3 13% c 10% x 9% q 9% z 8% |
| 80 | shadowdancer | 164,866 | 100% | 0.372 | - | x 14% q 14% c 13% b3 12% z 11% b1 9% |
| 80 | corsair | 165,285 | 100% | 2.190 | - | r 16% en1 11% q 11% x 11% z 10% c 10% |
| 80 | pyromancer | 164,953 | 100% | 0.809 | - | burn 16% e 11% q 11% x 10% w 8% z 8% |
| 80 | frostbinder | 165,023 | 100% | 0.873 | - | r 14% en1 11% x 10% z 9% b3 9% w 7% |
| 80 | leymage | 164,862 | 100% | 0.399 | - | q 24% x 16% b1 14% b3 13% r 11% z 6% |
