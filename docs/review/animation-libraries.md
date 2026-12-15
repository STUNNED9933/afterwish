# Humanoid animation sources and sample

Checked 15 December 2026. Availability and licence are stated by the linked creators; check them again when upgrading a pack. Only the explicitly free CC0 data described below was downloaded for this sample.

| Library | Emotes / idles | Combat / movement | Licence and availability |
|---|---|---|---|
| [KayKit Character Animations](https://kaylousberg.itch.io/kaykit-character-animations) by Kay Lousberg | Waving, cheering, sitting and lying; idle, interaction and reactions | Melee, ranged, magic, movement, and tool actions. The creator lists 161 humanoid animations across two rigs. | CC0 1.0. The animations in Free 1.1 are free; editable Blender source is a separate paid tier. |
| [Universal Animation Library 1](https://quaternius.itch.io/universal-animation-library) by Quaternius | Includes emotes and idles | Locomotion, melee, guns, swimming and more. The free Standard is a subset; the [creator's OpenGameArt listing](https://opengameart.org/content/universal-animation-library) describes 45 clips in that release. | CC0 1.0. The full 120+ collection and source are paid; do not assume all 120+ are in the free download. |
| [Universal Animation Library 2](https://quaternius.com/packs/universalanimationlibrary2.html) by Quaternius | Some activity and idle actions; inspect the Standard pack before promising individual emotes. | Melee combos, parkour, farming, fishing and zombie movement. | CC0 1.0. The creator describes 130+ in the complete pack; the Standard download is a free subset. The game already credits both UAL libraries and uses some UAL2 sword clips. |

## Warrior sample

`CONFIG.EXPERIMENTAL_KAYKIT_EMOTES` is false by default. If set before loading a Warrior, the sample borrows KayKit Free 1.1 `Waving` and `Cheering` and temporarily uses them for the existing wave and proud inputs. The original KayKit GLB and its licence are isolated in `assets/experimental/kaykit/`; no downloaded executable or script is used. The original archive was copied from the public [Ludots CC0 archive](https://github.com/MightyBubble/Ludots-Assets), whose [manifest](https://raw.githubusercontent.com/MightyBubble/Ludots-Assets/main/manifest.animations.json) records SHA-256 `65882f31f905ad2e953819648a59287cdeab8f623908d5ef701971d3758be20f`; the downloaded archive matched it. The creator's licence is also included in the extracted data.

The medium KayKit skeleton has fewer joints and different names. `kaykit-sample.js` maps corresponding joints and applies the existing world-space clip-lending code. [Comparison pictures](kaykit-sample/) show the unarmed Warrior, not a finished in-game evaluation. The wave is recognisable but the Warrior's fist remains closed; the cheer's arms look stiff or reach forward at some times, so neither clip is ready to enable without hand, arm and top-down review. This is a retargeting experiment, not a claim that the original KayKit animations are defective.
