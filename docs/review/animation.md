# Animation and pose review (partial)

These contact sheets were made in a browser from the current model files, `loadRigged`, `instantiate`, `rig.update`, and the game's emote and stance definitions. Each row is sampled at 0.4, 0.9 and 1.4 seconds after the action starts. The test records all 13 emotes (including the two hidden follow-on dances), the idle, configured fidget clips, run, two basic-attack triggers and class select stance for each of the four base models and twelve subclass models. A fidget is forced as a clip for the capture; this does not test its random scheduling. See the [machine-readable missing-clip manifest](animation/manifest.json).

The sheets use a close, mostly frontal camera and no equipped weapon. They are a screening pass, not a complete visual audit: the actual select screen's weapons and sheathing, the top-down game view, motion between the three samples, all skills, facial detail, finger deformation and collision from other angles still need review. Some short attacks have already finished at the later sample times. The dark Rogue models are hard to judge at this scale. The test does not cover transformed forms or other outfits.

## Findings, most visible first

1. **Dance does nothing on six subclass models.** The `emote dance` row stays in the idle on [Assassin](animation/spec_assassin.png), [Shadowdancer](animation/spec_shadowdancer.png), [Corsair](animation/spec_corsair.png), [Pyromancer](animation/spec_pyromancer.png), [Frostbinder](animation/spec_frostbinder.png) and [Ley Mage](animation/spec_leymage.png). Their prepared rigs have no `ual_Dance_Loop`; `loadRigged` only lends missing emote clips to the base Archer, Mage and Rogue IDs, not subclass IDs. This is a clip availability/selection issue in `rigged.js`, not evidence of a broken mesh. Code can choose a compatible existing fallback or lend the clip after checking retargeting visually.
2. **The Rogue select stance presses folded forearms into the torso.** See the `select idl_Idle_FoldArms_Loop` rows on the [Rogue](animation/rogue.png) and [Assassin](animation/spec_assassin.png). `charstage.js` explicitly chooses this clip; `rigged.js` already notes that folded arms sink into the chest on these bodies. A different existing stance is a code-level option, subject to checking the weapons and sheathing on the actual select screen.
3. **Yes and disappointed are difficult to read at game scale.** On [Warrior](animation/warrior.png) and [Archer](animation/archer.png), `emote nod` and `emote sigh` use small changes to the head and arms compared with the silhouette of the idle. These are `posed:` emotes built by `emotepose.js`, so code can broaden the motion; judge the result from the real top-down camera before accepting it. A still strip cannot establish whether the movement reads in motion.
4. **Cry folds the legs tightly and deserves collision review.** See the `emote sob` rows on [Warrior](animation/warrior.png) and [Archer](animation/archer.png). The leg placement is built by the code-pose crouch and foot targets, not a separate animation clip; changing targets may help, but whether the legs or cloth intersect needs inspection from the side and with a ground plane. The captures alone do not establish whether new mesh art is needed.

`closeHands` alters the hand mesh at load, but these captures are too small to assign any particular hand defect to it; compare close-ups with that operation enabled and disabled before making that diagnosis. Likewise, no facial defect has been verified from these views.

## Contact sheets

- Base: [Warrior](animation/warrior.png), [Archer](animation/archer.png), [Rogue](animation/rogue.png), [Mage](animation/mage.png).
- Warrior paths: [Berserker](animation/spec_berserker.png), [Bulwark](animation/spec_bulwark.png), [Samurai](animation/spec_samurai.png).
- Archer paths: [Sharpshooter](animation/spec_sharpshooter.png), [Windrunner](animation/spec_windrunner.png), [Grovekeeper](animation/spec_grovekeeper.png).
- Rogue paths: [Assassin](animation/spec_assassin.png), [Shadowdancer](animation/spec_shadowdancer.png), [Corsair](animation/spec_corsair.png).
- Mage paths: [Pyromancer](animation/spec_pyromancer.png), [Frostbinder](animation/spec_frostbinder.png), [Ley Mage](animation/spec_leymage.png).
