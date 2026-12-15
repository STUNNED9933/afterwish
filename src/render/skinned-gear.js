import * as THREE from 'three';
import { CONFIG } from '../config.js';

/**
 * Attach a skinned gear GLB to a hero rig by bone name. Both scenes must have
 * been authored in the same model coordinates and bind pose; matching names
 * alone cannot make differently proportioned skeletons fit. Geometry and
 * materials remain owned by the loaded gear asset, not by this attachment.
 * Returns null while the feature is disabled; otherwise returns a removable
 * handle. Refuse ambiguous/missing bones before changing the hero.
 */
export function bindSkinnedGear(heroRoot, gearScene) {
  if (!CONFIG.SKINNED_GEAR) return null;
  if (!heroRoot?.isObject3D || !gearScene?.isObject3D) throw new Error('Gear and hero must be scene objects');
  const byName = new Map(), duplicate = new Set(), meshes = [];
  heroRoot.traverse(o => {
    if (!o.isBone) return;
    if (!o.name || byName.has(o.name)) duplicate.add(o.name);
    else byName.set(o.name, o);
  });
  gearScene.traverse(o => { if (o.isSkinnedMesh) meshes.push(o); });
  if (!meshes.length) throw new Error('Gear has no skinned mesh');
  const mappings = meshes.map(mesh => {
    if (!mesh.skeleton || mesh.bindMode !== 'attached') throw new Error('Gear requires an attached skeleton');
    return mesh.skeleton.bones.map(bone => {
      if (!bone.name || duplicate.has(bone.name) || !byName.has(bone.name)) throw new Error(`Missing or ambiguous gear bone: ${bone.name}`);
      return byName.get(bone.name);
    });
  });
  gearScene.updateWorldMatrix(true, true);
  const sceneInverse = new THREE.Matrix4().copy(gearScene.matrixWorld).invert();
  const group = new THREE.Group();
  const skeletons = [];
  meshes.forEach((mesh, i) => {
    const copy = mesh.clone(false);
    copy.matrixAutoUpdate = false;
    copy.matrix.multiplyMatrices(sceneInverse, mesh.matrixWorld);
    copy.frustumCulled = false; // The gear's original bind-pose bounds do not follow a swing.
    const skeleton = new THREE.Skeleton(mappings[i], mesh.skeleton.boneInverses.map(m => m.clone()));
    skeletons.push(skeleton);
    copy.bind(skeleton, mesh.bindMatrix);
    group.add(copy);
  });
  heroRoot.add(group);
  return { group, remove() { group.removeFromParent(); skeletons.forEach(s => s.dispose()); } };
}
