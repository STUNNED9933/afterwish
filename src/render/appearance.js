import * as THREE from 'three';
import { pieceLook, WEAR_SLOTS, fullLook } from '../sim/appearance.js';
import { makeWearables } from './wearables.js';
import { FORM_CLOTH, FORM_SUIT, armourState, armourTick, makeArmour, pinSkin, tuckHair } from './armour.js';
import { setWeaponLook, weaponLook } from './rigged.js';
import { sculptHero, avatarsReady, costumeMap, faceMap, headState, headTick, reliefMaps, eyeAt } from './sculpt.js';
import { bindSurface } from './surface.js';

// A loaded model supplies its skeleton, animation mixer and weapon sockets.
// Replace only this instance's surface. NPC templates remain untouched.
function refit(f, rig, appearance, cls) {
  if (f.look && f.source === appearance && f.headAt == null) return false;
  const look = fullLook(appearance,cls);
  // a head on its way: nobody is shown without one, or in another's, for the moment it takes (sculpt.js headState)
  const came = f.headAt != null && f.headAt !== headTick.n, head = headState(look);
  if (head === 'wait') { f.headAt = headTick.n; if (!f.look) { f.body.visible = false; f.unseen = true; rig.group.visible = false; } return false; } // (2.51.3) all of them: Ko Ko saw "floating gears", plates and a staff standing with nobody in them
  if (f.unseen) { f.body.visible = true; f.unseen = false; rig.group.visible = true; }
  f.headAt = head === 'late' ? headTick.n : null;
  f.source = appearance;
  if (f.look && Object.keys(look).every(k => k === 'hideHelm' || k === 'hideArmor' || look[k] === f.look[k]) && !(came && head === 'ready')) return false;
  const b = f.body;
  if (!f.sculpt) {
    f.scale = rig.group.scale.x;
    const mat = b.material;
    mat.map = mat.normalMap = mat.roughnessMap = mat.metalnessMap = mat.aoMap = null;
    mat.color.set(0xffffff);
    mat.vertexColors = true;
    mat.side = THREE.DoubleSide;
    mat.metalness = .03;
    mat.roughness = .7;
    f.surface = bindSurface(mat);
    mat.needsUpdate = true;
  }
  f.surface(look,costumeMap(look.body),faceMap(look),reliefMaps(look),eyeAt(look));
  const next = sculptHero(b, look);
  f.sculpt?.dispose();
  b.geometry = f.sculpt = next;
  b.updateMorphTargets();
  rig.avatarBody = b;
  rig.group.scale.setScalar(f.scale * (.92 + look.height * .0016));
  f.look = look;
  return true;
}

/** (28 Dec) Whose pieces a class wears. The families of armour were made for four classes, and a Mender in level 200 gear stood there in her first coat: hers are the Mage's, and the Dawnwing, who fights at the front, has the Warrior's. */
const wornAs = (cls, look) => (cls !== 'mender' ? cls : /dawnwing/.test(look || '') ? 'warrior' : 'mage');

// Full items stay on the owner. Other players and the stage need only the
// visible codes. Rebuild geometry on an actual slot change, never on a tick.
export function dressHero(model, cls, appearance, gear, equipped = null, plain = false) {
  const rig = model.rig;
  // (28 Dec) a Mender's form is her own body, as the player made it, in the form's suit; the others' forms are models of their own
  const suit = (model.lookId?.startsWith('form_') && FORM_SUIT[model.lookId.slice(5)]) || 0;
  if (!rig || model.lookId === 'statue' || (model.lookId?.startsWith('form_') && !suit)) return;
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
  const worn = suit ? model.lookId.slice(5) : wornAs(cls, model.lookId);
  let a = plain ? null : appearance;
  if (suit) { if (f.suitOf !== appearance || !f.suited) { f.suitOf = appearance; f.suited = { ...appearance, cloth: FORM_CLOTH[model.lookId.slice(5)] }; } a = f.suited; }
  // The earned Unmasked costume and boss forms have their own geometry.
  let changed = avatarsReady() && !model.lookId?.endsWith('_u') && refit(f, rig, a, cls);
  for (let i = 0; i < WEAR_SLOTS.length; i++) {
    const hide = plain || (i === 0 ? a?.hideHelm : a?.hideArmor);
    const value = suit ? (i < 3 ? suit : 0) : hide ? 0 : equipped ? pieceLook(equipped[WEAR_SLOTS[i]]) : gear?.[i] || 0;
    if (value !== f.codes[i]) { f.codes[i] = value; changed = true; }
  }
  if (f.armourAt !== armourTick.n) { f.armourAt = armourTick.n; if (f.waiting) changed = true; } // (23 Dec) a family of armour it waited for has come
  if (!changed) return;
  for (const k of ['mesh', 'plate']) {
    if (!f[k]) continue;
    f[k].removeFromParent();
    f[k].geometry.dispose();
    if (!f[k].material.userData.shared) f[k].material.dispose();
    f[k] = null;
  }
  // (23 Dec) modelled pieces where there are any (armour.js), the drawn bands for the rest
  const state = f.codes.map((code, i) => (f.look ? armourState(i, code) : null)), bands = f.codes.map((code, i) => (state[i] ? 0 : code));
  f.waiting = state.includes('wait');
  if (bands.some(Boolean) && (f.mesh = makeWearables(f.body, bands))) f.body.parent.add(f.mesh);
  if (state.includes('ready') && (f.plate = makeArmour(f.body, f.codes.map((code, i) => (state[i] === 'ready' ? code : 0)), worn, f.look))) f.body.parent.add(f.plate);
  rig.girth = f.plate && state[1] === 'ready' ? 1.16 : 1;
  if (f.look) pinSkin(f, f.codes.map((code, i) => (state[i] === 'ready' ? code : 0)), worn, f.look.body);
  if (f.look) tuckHair(f, state[0] === 'ready' ? f.codes[0] : 0, worn, f.look.body);
}
