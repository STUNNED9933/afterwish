# Characters and worn equipment

Choose a subclass first. On the Appearance page, pick a preset and use Body, Face and Colours to adjust it. Drag the model or use the arrows to turn it. The face view follows the animated head. Choose **Continue to name** to enter a fixed name. Back returns to the editor without losing your choices.

After creation, open an **Appearance Voucher** in Inventory → Use or use the shortcut in Cosmetics. Confirming a different look spends one voucher. Cancel, Escape and unchanged choices cost nothing. The server validates the submitted appearance and spends the voucher in the same simulation step. Browser imports cannot add vouchers or overwrite an existing online character's look. There is no automatic grant, store listing, gold price or drop source.

Character select uses a scrollable roster with a rotating preview and the equipped gear. The up and down arrows select a hero. Start or double-click a portrait to continue. Delete is available for offline saves.

## Blender assets

The character pack is generated locally from the studio's painted Shadowdancer and Assassin outfits and original Blender meshes. The two head meshes have separate jaw, cheek, eye, brow, nose and lip profiles. Blender casts rays onto the studio's Tripo Sharpshooter and Windrunner meshes to sample facial relief and colour. It blends those samples into the skin while keeping the new eyes, eyebrows, hair and lips movable. Source GLBs stay untouched. The original class and keep rigs remain available for animations, NPCs and fallback. An earned Unmasked costume or temporary boss form can replace the normal appearance. Look plain hides custom choices and equipment without rewriting them.

1. Run `node tools/avatars/unpack.mjs` from the project root to decode the two compressed outfit meshes, two reference heads and their atlases into `out/avatar`.
2. With Blender 5.3 run `blender --background --factory-startup --python-exit-code 1 --python tools/avatars/sculpt.py`. This writes the editable `out/avatar/Afterwish-portraits.blend`, a Cycles studio render and the runtime pack `assets/models/avatars.bin`. This regenerates those outputs, so save hand edits separately. In Blender toggle visibility of the f/m costume objects and hair1 through hair6. Select VisageF or VisageM to inspect the independent sets of facial shape keys. The studio material previews one colour scheme. Animation is bound in the game.
3. Run `npm run build`. The preset portraits are snapshots of the actual editor. To regenerate them after changing geometry or presets, run `node tools/avatars/portraits.mjs` after the build and rebuild once more.

The pack starts with a little-endian length and padded JSON directory. Each mesh has quantized positions, palette indices, baked vertex colours, triangle indices and sparse Blender shape key deltas. The body also supplies four joint weights, source rest positions and the UVs and original WebP atlases of the two costumes. The renderer decodes the atlases once, shares them across characters and applies the chosen colours while retaining painted details. Hair, face and collar use their own local surface coordinates. The vertex colours provide a fallback when the texture decoder is unavailable. At runtime the renderer maps them to the current animation skeleton by bone name. The head and hair follow Head. Height scales the visual rig and attached gear. Appearance has no influence on stats, combat range or collision.

The server accepts only known options and whole slider values from 0 through 100. Presets store their resolved choices. Old saves with missing choices use class defaults. Gear codes remain ordered by helm, chest, boots, ring and weapon. The lower three bits hold rarity, bit three marks boss gear, bit four marks Edric's sword and the remaining bits store tier. Zero means empty. The armour and weapon systems retain their own geometry and colours. Long hair and some large gear can intersect during animations.

## Verification

- Run `node test/appearance.test.mjs` for saves, voucher use, shape keys, party snapshots and motion on real rigged meshes. Run `node test/names.test.mjs` for creation and reconnects.
- After building, run `node test/preview-browser.mjs` to check Chrome startup with new and returning saves, Shift + right-click attack-move, missing scripts and WebGL errors. Run `node test/character-select-browser.mjs` for the roster and `node test/wardrobe-browser.mjs` for class selection, customization, naming, equipment, cancel and voucher use. The tests use isolated browser contexts. Set `CHROME_PATH` to override the executable.
- For local play use `python -I scripts/preview.py` or add `--chrome` to open Google Chrome explicitly on Windows. The alternative `--firefox` opens Firefox. Keep the terminal open. Saves belong to the browser profile and the origin at `http://127.0.0.1:8176/`.
