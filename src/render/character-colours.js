// Optional mask-based recolour for a single cloned hero material. The caller owns the mask texture.
import * as THREE from 'three';
import { HAIR_COLOURS, SKIN_COLOURS, OUTFIT_COLOURS, cleanCharacterColours } from '../sim/character-colours.js';

/** Attach to a cloned material with a base-colour map. Returns an updater, or null if unsupported. */
export function colourHeroMaterial(material, mask, selection) {
  if (!material || !material.map || !mask) return null;
  const uniforms = {
    awColourMask: { value: mask },
    awHair: { value: new THREE.Color() }, awSkin: { value: new THREE.Color() }, awOutfit: { value: new THREE.Color() },
    awColourOn: { value: new THREE.Vector3() },
  };
  const update = (value) => {
    const chosen = cleanCharacterColours(value) || { hair: 0, skin: 0, outfit: 0 };
    const parts = [[chosen.hair, HAIR_COLOURS, uniforms.awHair], [chosen.skin, SKIN_COLOURS, uniforms.awSkin], [chosen.outfit, OUTFIT_COLOURS, uniforms.awOutfit]];
    for (const [index, palette, uniform] of parts) if (index) uniform.value.set(palette[index]);
    uniforms.awColourOn.value.set(chosen.hair ? 1 : 0, chosen.skin ? 1 : 0, chosen.outfit ? 1 : 0);
  };
  update(selection);
  const before = material.onBeforeCompile;
  const cacheKey = material.customProgramCacheKey();
  material.onBeforeCompile = (shader, renderer) => {
    if (before) before.call(material, shader, renderer);
    Object.assign(shader.uniforms, uniforms);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform sampler2D awColourMask;\nuniform vec3 awHair, awSkin, awOutfit, awColourOn;')
      .replace('#include <map_fragment>', `#include <map_fragment>
        #ifdef USE_MAP
          vec3 awRegion = step(vec3(0.5), texture2D(awColourMask, vMapUv).rgb) * awColourOn;
          float awWeight = clamp(awRegion.r + awRegion.g + awRegion.b, 0.0, 1.0);
          float awLight = clamp(dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722)), 0.0, 1.0);
          // Preserve dark facial features; dark hair needs a separate lift to make light presets possible.
          float awShade = awRegion.r > 0.5 ? min(1.5, sqrt(awLight) * 2.2)
            : awRegion.g > 0.5 ? min(1.4, awLight * 2.0) : min(1.3, sqrt(awLight) * 1.4);
          vec3 awTarget = awHair * awRegion.r + awSkin * awRegion.g + awOutfit * awRegion.b;
          diffuseColor.rgb = mix(diffuseColor.rgb, awTarget * awShade, awWeight);
        #endif`);
  };
  material.customProgramCacheKey = () => `${cacheKey}|afterwish-colours-1`;
  material.needsUpdate = true;
  return update;
}

let warriorMask;
function loadWarriorMask() {
  if (!warriorMask) warriorMask = new THREE.TextureLoader().loadAsync('models/warrior_mask.png').then((texture) => {
    texture.flipY = false;
    texture.colorSpace = THREE.NoColorSpace;
    texture.magFilter = THREE.NearestFilter;
    texture.minFilter = THREE.NearestFilter;
    texture.generateMipmaps = false;
    return texture;
  }).catch((error) => { console.warn('Warrior colour mask could not load', error); return null; });
  return warriorMask;
}

/** Apply only to the base Warrior rig. Models and materials remain unchanged until a colour is selected. */
export function setHeroColours(model, selection) {
  if (!model || !model.rig || model.lookId !== 'warrior') return;
  const chosen = cleanCharacterColours(selection), rig = model.rig;
  const key = JSON.stringify(chosen);
  model.colourChoice = chosen;
  const state = model.colourState;
  if (state && state.rig === rig) {
    if (state.key !== key) { for (const update of state.updates) update(chosen); state.key = key; }
    return;
  }
  if (!chosen || model.colourLoading === rig) return;
  model.colourLoading = rig;
  loadWarriorMask().then((mask) => {
    if (!mask || model.disposed || model.rig !== rig) return;
    const latest = cleanCharacterColours(model.colourChoice);
    const updates = rig.mats.map((material) => colourHeroMaterial(material, mask, latest)).filter(Boolean);
    model.colourState = { rig, updates, key: JSON.stringify(latest) };
  });
}
