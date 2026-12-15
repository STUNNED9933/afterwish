# Working with ChatGPT and Claude together

Ko Ko's plan (15 Dec 2026): both ChatGPT and Claude work on Afterwish. This is how to set ChatGPT up, what to give it,
and what to keep for Claude. The rules both follow are in `AGENTS.md` at the top of the repo.

## Setting ChatGPT up (once)

1. **Give it the real repo.** If your plan has Codex, connect it to GitHub and to `STUNNED9933/afterwish`. Codex reads
   `AGENTS.md` by itself. It should work on branches and open pull requests, never push to `main` (pushing `main`
   deploys the live game).
   - Without Codex: let it use your clone at `C:\Users\cooki\Documents\afterwish`, **not** the old `afterwish` copy in
     the STUNNED Games folder (that one is from October and far out of date).
2. **Protect `main` on GitHub** (Settings, Branches, add a rule for `main`: require a pull request before merging).
   Then neither agent can deploy by accident; you merge.
3. **Never paste keys, tokens or passwords** into either chat. Add them as GitHub secrets yourself.
4. **Start each job with**: "Read AGENTS.md first. Work on a new branch `gpt/<topic>`. Run `npm test` and
   `npm run check` before you open the pull request, and tell me what you changed and why."

## Good jobs for ChatGPT

What we have seen it do well (the Warrior test, 15 Dec):

- **Recolouring textures** without moving anything on the UV layout: it did the Warrior's, which shipped in 2.4.4.
  Next: the **Archer, Rogue and Mage** the same way (their texture is inside `assets/models/<class>_p.glb`).
- **Customization masks**: red hair, green skin, blue main cloth, black the rest. The Warrior's is done
  (`assets/models/warrior_mask.png`); the other three classes need theirs before colour choices at character creation.
- **Fitting gear to the skeleton** in Blender: its helmet and pauldrons followed the Warrior's bones correctly through
  the animations. It needs a good model to start from: its own shapes were too plain to ship.
- **Writing**: NPC lines, quest offers and endings, item and skill descriptions, glimmers (lore), tutorial text. Plain,
  natural speech; no spoilers.
- **Small features with a clear description**, through a pull request: a new quest chain, an NPC, a window, a setting.
- **Tutorials for the systems that still have none**: cubes, flames, Link Skills, Sigils, Hyper Stats, job change
  (`src/ui/tutorials.js`; the anvil, Wishkin, fishing and job advancement ones are examples).
- **Reviewing a pull request** from Claude, and the other way round: a second pair of eyes catches mistakes.
- **Playtest checklists** for you: what to try after a release, step by step.

## Better kept for Claude (or done with care)

- **The server, accounts and saves** (`game-server/`, `src/net/`, the save format): mistakes here can lose player data.
- **Balance across the whole game** (the measurements, the bots, the pace tests).
- **Releases**: the full tests, the deploy and checking it went live.

## Not ChatGPT's strength

- **3D models from nothing.** It builds them from simple shapes in code: its helmet was a band over the eyes and its
  pauldrons plain half-domes. Gear models need another source (a 3D generator, which costs credits, or free CC0
  packs), then ChatGPT or Claude can fit them.

## Open work (15 Dec 2026)

- Gear shown on characters: the art source is Ko Ko's call; the in-game part (binding pieces to the hero by bone
  name) can be built once there are pieces.
- Colour choices at character creation: needs the three masks above.
- Tutorials for cubes, flames, Link Skills, Sigils, Hyper Stats and job change.
- The Warrior's and Archer's select-screen stances could use better animations.
- **The Archer's right hand twitches on the select screen** (the red-clad base Archer; Ko Ko's recording, 15 Dec: the
  hand flips between two places on alternate frames while she stands in `idl_Idle_Loop` with the bow on her back,
  `src/render/charstage.js` STANCES). Not seen on the Sharpshooter's model in a test browser at low frame rates. First
  suspect: `clearTheArms` in `src/render/rigged.js` (pushes an arm out of the body, "out quickly, back slowly", and
  her hand rests on her hip, inside the body's volume): try it with `clearing.on = false` on the select screen, or
  equal in and out speeds. Second: the bow's string hand (`bow.drawHand`, R_Hand) while slung.
- **The Sharpshooter's T fires late**: after her channel has finished there is still a pause before the shot (Ko Ko,
  15 Dec). Look at the T skill's cast and channel timing in her kit (`src/sim/talents.js` / `skilltree.js`, the
  `channel` handling in `world.js`) and the animation's release point in `rigged.js` (`aiming`, `arc_power`).
- From the design doc: hometowns for each subclass, professions, event tokens for character slots up to 24.
