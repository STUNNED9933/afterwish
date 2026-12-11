# Job Advancement, remade (proposal, 11 December 2026)

Ko Ko: "are the job advancements outdated? If so please make sure they are still relevant, and focus on the classes'
key skills for the first advancement with unique meaningful effects." He chose: remake every subclass, two perks each,
every perk changing a key skill (Q, W, E or R) in a way you can see. No plain passives, and no number-only tweaks.

The rule for each perk is that you can see it change the skill: a new shape, a second effect or a new way to use it.
"+X%" alone doesn't count. The damage step-up that every advancement gives (`dmg`, about +35% on a boss for an average
player) stays as it is. The perks are what make it feel new.

**Kept** means the perk already does this. **New** means it replaces a passive or a number-only perk.

| Subclass (advanced) | Perk 1 | Perk 2 |
|---|---|---|
| Berserker (Bloodsworn) | **Kept, W Crimson Tempest:** Whirlwind throws a red crescent at the nearest enemy on every beat, two when fed by Bloodletter. | **New, Q Red Harvest** (replaces the passive Blood Moon): Bloodletter drags what it hits 2 m toward you and heals you 3% of your health for each enemy it hits (twice that while Bloodied). |
| Bulwark (Dawnwarden) | **Kept, Q Sunder Wave:** a wave of gold light rolls along every Cleave and strikes again for 60%. | **Kept, W Dawnbreak:** Whirlwind leaves a ring of light that bursts half a second later for 50% of the spin. |
| Samurai (Kensei) | **Kept, Q Crossing Edge:** Iai Slash always cuts in a cross; after Crescent Moon, three ways (text fixed: it named "Whirling Blades"). | **New, E Afterimage** (replaces the passive Still Water): Swift Step leaves an afterimage that runs the same path half a second later, cutting everything on it again for 60%. |
| Sharpshooter (Dragoneye) | **Kept, R Pillars of Dawn:** everything Deadeye strikes is struck again by a pillar of light for 20%. | **New, Q Splitting Wyrm** (replaces the passive Wyrm's Patience): Ricochet's last bounce splits into three dragonfire darts at the three nearest enemies, for 50% each. |
| Windrunner (Galewing) | **New, Q Wind Lane** (replaces Eye of the Storm): Headwind leaves a lane of wind for 4 s. Your arrows that cross it split in two. | **New, E Gale Ring** (replaces Squall): every Evasive Roll looses a ring of 6 arrows around where you land, each for 40% of a basic attack. |
| Assassin (Nightreaper) | **Kept, Q Twin Fang:** a shadow of you stabs a moment after every Shadowstrike, from the far side, for 60%. | **Kept, R Last Verse:** Requiem's last strike leaves a mark that bursts for 40% of everything Requiem dealt. |
| Shadowdancer (Eclipse Dancer) | **Kept, Q Starfall:** every Starglass Kunai bursts into three shards at the nearest enemies. | **New, W Crossfire** (replaces Deeper Mark, a number): when you trade places with your shadow, you and the shadow each throw a fan of three kunai at the enemies nearest you. |
| Pyromancer (Cinder Sage) | **New, W Marching Fire** (replaces Inferno Heart): Line of Fire's wall walks forward 6 m over its 5 seconds, the way you finished drawing it. | **New, Q Leaping Flame** (replaces Wildfire): each lash of Searing Chain leaps on once more, to the nearest enemy it has not yet struck (up to 8 m further), setting 1 burn. |
| Frostbinder (Rimewarden) | **New, W Shattering Orb** (replaces Long Winter, a number): Frozen Orb, when it shatters, splits into three small orbs that drift on 4 m and shatter again for 40%. | **New, Q Frozen Lane** (replaces Glacial Shatter): Frost Lance leaves its 26 m line frozen for 4 s. Enemies crossing it are slowed 40% and take 1 Hoarfrost a second. |
| Grovekeeper (Wildwarden) | **Kept, Q Twin Arrows:** every Sylvan Spirit looses two arrows at a time. | **New, W Rooting Song** (replaces the passive Wild Kin): while Spirit Song plays, each spirit's arrows root what they hit in place for half a second (bosses slowed instead). |
| Ley Mage (Ley Sovereign) | **New, W Pulsing Circle** (replaces Wide Lines, a number): your Ley Circle pulses every 2 s, striking every enemy inside it for a small burst of ley. | **New, E Ley Line** (replaces Overflow, a number): Ley Step leaves a line of ley between where you left and where you land, for 4 s. Standing on it counts as standing in your circle. |
| Corsair (Dread Captain) | **Kept, Q Loaded Chamber:** Flintlock Shot fires twice. | **New, W Jackpot Volley** (replaces the passive Weighted Dice): a roll of six also calls one free volley from the ghost ship's cannons at the enemies near you. |

## How it is checked

- Each new perk ships with its automated check in test/jobs.test.mjs (P11): it does what it says on a dummy fight,
  and only when advanced.
- The bench (test/bench-dps.mjs JOB=1) is run again for all twelve. Each subclass lands near its old step-up (+35% on a
  boss for an average player): a perk that adds damage takes the same amount back from `dmg` (P2, P12).
- Each perk's text is shown in the skill's tooltip and on the Practice Yard's panel, marked ★ (1.74.26).

## Open questions for Ko Ko

- Bulwark and Assassin keep both of theirs (both already remake a key skill). Should they get one new perk each anyway,
  so every subclass has something new?
- Should a second advancement come later (around level 30 Beyond)? This proposal is only the first.
