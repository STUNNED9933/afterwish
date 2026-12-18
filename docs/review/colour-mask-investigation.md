# Colour-mask investigation — incomplete

The Archer, Rogue and Mage source GLBs each contain one skinned mesh and one 1024×1024 WebP atlas. The textures were extracted as scratch copies with glTF Transform and meshoptimizer; the original GLBs were not modified. The atlases have many tightly packed islands, including hair, skin and cloth beside visually similar materials.

A generated Mage mask candidate was rejected: it was 1254×1254 and visibly altered the atlas shapes instead of preserving their exact UV positions. It was not added as a game asset. **No Archer, Rogue or Mage masks or model previews are complete.**

The remaining work is precise pixel-aligned segmentation of each original atlas into pure red hair, green bare skin, blue main cloth and black elsewhere, followed by inspection on the skinned models from multiple angles. Do not use the failed candidate or treat a resized version as correct. Credit completed masks in `ASSETS.md`.

For a read-only inspection, create a scratch folder at the repository root, install `@gltf-transform/core@4`, `@gltf-transform/extensions@4` and `meshoptimizer` into it, copy `tools/models/inspect-mask-sources.mjs` into that folder and run it there with Node. It writes copies of the embedded textures to the scratch folder, never over the source models.
