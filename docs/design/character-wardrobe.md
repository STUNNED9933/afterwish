# Character appearance and worn equipment

Use **Customize appearance** at creation or in **Inventory → Cosmetics**. Drag the model or use the arrows. Apply commits a choice to this character. Cancel and Escape discard the preview. Look plain hides custom choices and worn armour without changing stats.

## How it works

- The Class option follows job advancement. Man and Woman reuse the class's alternate adult rigs, keeping the same chosen body across advancement. An earned outfit or a temporary boss form takes priority. Forms keep their own models.
- The original textures and UVs are unchanged. The dye shader estimates hair, skin and clothing from bind coordinates and texture colours. Built-in helmets, hoods and hair can share a dye. These models have no independent haircut or face meshes.
- Wearable geometry is generated in the hero's bind space and shares the active skeleton. One extra skinned mesh holds the visible slots. The helm is a brow guard, chest armour includes pauldrons, boots add greaves, and the ring is a signet at the base of the left hand because the rigs lack finger bones. Long robes can obscure greaves. The existing weapon system supplies the weapon shape.
- The tier chooses the metal and trim. Higher tiers and boss drops add ornamentation. Gem colour follows rarity. Pieces of the same visual family share geometry. To add a set palette, extend the tier table in `src/render/wearables.js`.
- `src/sim/appearance.js` validates optional save data. The public gear array holds helm, chest, boots, ring and weapon in that order. Zero means empty. The bottom three bits store rarity, bit three marks boss gear, bit four marks Edric's sword and the remaining bits store tier. Equipment and stats remain authoritative in the simulation.

## Verification

Run `node test/appearance.test.mjs` for saves, multiplayer snapshots and the actual GLB skins in motion. Run `node test/names.test.mjs` for server creation. After `npm run build`, run `node test/wardrobe-browser.mjs` for creation, selection, equipment and the Cosmetics editor. The browser check uses an isolated offline context and can take a Chrome executable through `CHROME_PATH`.

When adding new rigs, also inspect running, attacking, jumping and a side view in the browser. The numeric tests detect broken bindings and invalid positions but cannot rule out intersections with hair, capes or bulky sleeves.
