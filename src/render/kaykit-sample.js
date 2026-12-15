import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';
import { lendClips } from './lend.js';

// KayKit's medium rig has fewer spine and hand joints than the Warrior. Map
// the corresponding joints and let lendClips transfer the world-space turns.
const BONE = {
  hips:'Hip', spine:'Spine01', chest:'Spine02', head:'Head',
  upperarml:'L_Upperarm', lowerarml:'L_Forearm', wristl:'L_Hand',
  upperarmr:'R_Upperarm', lowerarmr:'R_Forearm', wristr:'R_Hand',
  upperlegl:'L_Thigh', lowerlegl:'L_Calf', footl:'L_Foot', toesl:'L_ToeBase',
  upperlegr:'R_Thigh', lowerlegr:'R_Calf', footr:'R_Foot', toesr:'R_ToeBase',
};
export const KAYKIT_EMOTES = { 'posed:wave':'kaykit_Waving', 'posed:proud':'kaykit_Cheering' };

/** Retarget only two CC0 social clips to a Warrior template; never mutate the loaded source. */
export function lendKaykitSample(gltf, target) {
  const scene=SkeletonUtils.clone(gltf.scene);
  scene.rotation.y=Math.PI/2; // KayKit's +Z facing to the Warrior's +X.
  scene.traverse(o=>{ if(BONE[o.name]) o.name=BONE[o.name]; });
  const clips={};
  for(const name of ['Waving','Cheering']) {
    const source=gltf.animations.find(c=>c.name===name);
    if(!source) throw new Error('KayKit sample is missing '+name);
    const clip=source.clone(); clip.name='kaykit_'+name;
    for(const track of clip.tracks) {
      const dot=track.name.lastIndexOf('.');
      const node=track.name.slice(0,dot);
      if(BONE[node]) track.name=BONE[node]+track.name.slice(dot);
    }
    clips[clip.name]=clip;
  }
  return lendClips({scene,clips},target,Object.keys(clips));
}
