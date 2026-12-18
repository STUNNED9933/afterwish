import * as THREE from 'three';
import { DYES, pieceLook, WEAR_SLOTS } from '../sim/appearance.js';
import { makeWearables } from './wearables.js';
import { setWeaponLook, weaponLook } from './rigged.js';

// The painted heroes have a single atlas. Evaluate zones in the unanimated
// bind pose and preserve the texture's shading and UVs. Use the existing rim
// shader first. Only the individual hero's cloned material owns the uniforms.
function dyes(body) {
  const material = body.material;
  const previous = material.onBeforeCompile, key = material.customProgramCacheKey();
  const uniforms = { awHair: { value: new THREE.Color() }, awSkin: { value: new THREE.Color() }, awCloth: { value: new THREE.Color() } };
  const head = body.skeleton.bones.findIndex(b => b.name === 'Head');
  if (!material.map || head < 0) return () => {};
  uniforms.awHead = { value: new THREE.Vector3().setFromMatrixPosition(body.skeleton.boneInverses[head].clone().invert()) };
  material.onBeforeCompile = (shader, renderer) => {
    previous.call(material, shader, renderer);
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = 'varying vec3 awRest;\n' + shader.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      awRest = (bindMatrix * vec4(position, 1.0)).xyz;`);
    shader.fragmentShader = `varying vec3 awRest;
      uniform vec3 awHair, awSkin, awCloth, awHead;
    ` + shader.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      vec3 rel = awRest - awHead;
      vec3 texel = diffuseColor.rgb;
      float lightness = dot(texel, vec3(.2126, .7152, .0722));
      float face = step(-.035, rel.y) * step(-.045, rel.x) * step(abs(rel.z), .145);
      float warm = smoothstep(.015, .07, texel.r - texel.b) * smoothstep(.16, .29, texel.g / max(texel.r, .001));
      float skin = warm * max(face, step(.53, abs(rel.z))) * (1.0 - smoothstep(.18, .235, rel.y));
      float hair = smoothstep(.035, .085, rel.y) * (1.0 - face * (1.0 - smoothstep(.138, .198, rel.y)))
        * step(abs(rel.z), .245);
      // Long hair hangs down the back of several rigs.
      hair = max(hair, step(rel.x, -.19) * step(abs(rel.z), .16) * smoothstep(-.29, -.07, rel.y));
      float cloth = (1.0 - smoothstep(-.065, .01, rel.y)) * smoothstep(-.51, -.32, awRest.y)
        * (1.0 - smoothstep(.22, .61, lightness));
      vec3 result = texel;
      if (awCloth.r >= 0.) result = mix(result, awCloth * min(1.4, 2.3 * sqrt(lightness)), .83 * cloth * (1.0 - skin));
      if (awHair.r >= 0.) result = mix(result, awHair * min(1.5, 2.5 * sqrt(lightness)), hair * (1.0 - skin));
      if (awSkin.r >= 0.) result = mix(result, awSkin * min(1.4, 1.92 * lightness), skin);
      diffuseColor.rgb = result;`);
  };
  material.customProgramCacheKey = () => key + '|hero-dyes';
  material.needsUpdate = true;
  return a => {
    for (const part of ['hair', 'skin', 'cloth']) {
      const c = uniforms['aw' + part[0].toUpperCase() + part.slice(1)].value;
      const dye = DYES[part][a?.[part]];
      if (dye) c.set(dye);
      else c.setScalar(-1);
    }
  };
}

// Full items stay on the owner. Other players and the stage need only the
// visible codes. Rebuild geometry on an actual slot change, never on a tick.
export function dressHero(model, cls, appearance, gear, equipped = null, plain = false) {
  const rig = model.rig;
  if (!rig || model.lookId === 'statue' || model.lookId?.startsWith('form_')) return;
  const weapon = equipped ? equipped.weapon : null;
  const code = equipped ? pieceLook(weapon) : gear?.[4] || 0;
  if (model.weaponCode !== code) {
    model.weaponCode = code;
    setWeaponLook(model, cls, weaponLook(weapon || { rarity: code & 7, effect: code & 16 ? 'edric' : null }));
    rig.setArmed(!!code);
  }
  if (!model.fitting) {
    let body;
    rig.group.traverse(o => { if (!body && o.isSkinnedMesh && o.skeleton) body = o; });
    model.fitting = { body, codes: [0, 0, 0, 0] };
  }
  const f = model.fitting;
  if (!f.body) return;
  const a = plain ? null : appearance;
  const palette = (a?.hair || 0) + 10 * (a?.skin || 0) + 100 * (a?.cloth || 0);
  if (palette !== f.palette) {
    f.palette = palette;
    if (palette && !f.update) f.update = dyes(f.body);
    f.update?.(a);
  }
  let changed = false;
  for (let i = 0; i < WEAR_SLOTS.length; i++) {
    const hide = plain || (i === 0 ? a?.hideHelm : a?.hideArmor);
    const value = hide ? 0 : equipped ? pieceLook(equipped[WEAR_SLOTS[i]]) : gear?.[i] || 0;
    if (value !== f.codes[i]) { f.codes[i] = value; changed = true; }
  }
  if (!changed) return;
  if (f.mesh) {
    f.mesh.removeFromParent();
    f.mesh.geometry.dispose();
    f.mesh.material.dispose();
  }
  f.mesh = f.codes.some(Boolean) ? makeWearables(f.body, f.codes) : null;
  if (f.mesh) f.body.parent.add(f.mesh);
}
