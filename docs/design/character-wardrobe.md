# Character appearance and worn equipment

Choose **Customize appearance** freely during character creation. Drag the model or use the arrows. After creation, open an **Appearance Voucher** in the inventory's **Use** tab or use the voucher shortcut in **Cosmetics**. Confirming a different look, including a reset, consumes one voucher. Cancel, Escape and unchanged choices cost nothing. Look plain temporarily hides custom choices and worn armour without changing the saved appearance or stats.

The simulation checks and spends a voucher in the same step as the change. This cosmetic cash item has no store listing, gold price, loot source or automatic grant. Browser imports cannot add vouchers or overwrite an existing online character's look.

On character select, pick a portrait or use the up and down arrows to view one equipped model at a time. Rotate with the buttons under the model. Start or double-click a portrait to continue. Delete is only available for offline saves.

## How it works

- The Class option follows job advancement. Man and Woman reuse the class's alternate adult rigs, keeping the same chosen body across advancement. An earned outfit or a temporary boss form takes priority. Forms keep their own models.
- The original textures and UVs are unchanged. The dye shader estimates hair, skin and clothing from bind coordinates and texture colours. Built-in helmets, hoods and hair can share a dye. These models have no independent haircut or face meshes.
- Wearable geometry is generated in the hero's bind space and shares the active skeleton. One extra skinned mesh holds the visible slots. The helm is a brow guard, chest armour includes pauldrons, boots add greaves, and the ring is a signet at the base of the left hand because the rigs lack finger bones. Long robes can obscure greaves. The existing weapon system supplies the weapon shape.
- The tier chooses the metal and trim. Higher tiers and boss drops add ornamentation. Gem colour follows rarity. Pieces of the same visual family share geometry. To add a set palette, extend the tier table in `src/render/wearables.js`.
- `src/sim/appearance.js` validates optional save data. The public gear array holds helm, chest, boots, ring and weapon in that order. Zero means empty. The bottom three bits store rarity, bit three marks boss gear, bit four marks Edric's sword and the remaining bits store tier. Equipment and stats remain authoritative in the simulation.

## Verification

Run `node test/appearance.test.mjs` for saves, multiplayer snapshots and the actual GLB skins in motion. Run `node test/names.test.mjs` for server creation and reconnects. After `npm run build`, run `node test/character-select-browser.mjs` for roster layouts and `node test/wardrobe-browser.mjs` for creation, equipment and voucher use. Both browser checks use isolated offline contexts and accept a Chrome executable through `CHROME_PATH`.

When adding new rigs, also inspect running, attacking, jumping and a side view in the browser. The numeric tests detect broken bindings and invalid positions but cannot rule out intersections with hair, capes or bulky sleeves.
