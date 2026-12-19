// The Tripo clips end at the wrists. Bind the new joints to wrist rest
// matrices, never to the current animation frame (including during refits).
import { Bone, Matrix4, Quaternion, Skeleton, Vector3, MathUtils } from 'three';

export const EXPRESSIONS = ['blink','smile','speak','scowl'];
export function addDigits(body,part) {
  if (body.skeleton.digits || !part.fingers) return;
  const old=body.skeleton, bones=old.bones.slice(), inverses=old.boneInverses.slice();
  const rest=new Map(part.bones), digits=[];
  for (const [name,wrist,finger,joint] of part.fingers) {
    const hand=bones.findIndex(b=>b.name===wrist);
    if (hand<0) continue;
    const parent=joint ? bones.length-1 : hand;
    const anchor=new Vector3().setFromMatrixPosition(inverses[hand].clone().invert());
    const offset=new Vector3().fromArray(rest.get(name)).sub(new Vector3().fromArray(rest.get(wrist)));
    const world=new Matrix4().makeTranslation(anchor.add(offset));
    const bone=new Bone();
    bone.name=name;
    new Matrix4().multiplyMatrices(inverses[parent],world).decompose(bone.position,bone.quaternion,bone.scale);
    bones[parent].add(bone);
    bones.push(bone);
    inverses.push(world.invert());
    digits.push({bone,rest:bone.quaternion.clone(),finger,joint,right:wrist==='R_Hand',curl:0,spread:0});
  }
  body.skeleton=new Skeleton(bones,inverses);
  body.skeleton.digits=digits;
  old.dispose();
}

const q=new Quaternion(), xAxis=new Vector3(1,0,0), yAxis=new Vector3(0,1,0);
const bends=[1.24,1.58,1.07], fan=[0,.105,.03,-.045,-.13];

export function animateDigits(skeleton,dt,time,emote,attack,grip,offhand) {
  const ease=1-Math.exp(-dt*(attack?30:16));
  for (const d of skeleton.digits) {
    const {bone,right,finger,joint}=d, side=right?1:-1;
    const wave=right && emote==='wave', yes=right && emote==='nod';
    const holding=grip===(right?'R_Hand':'L_Hand') || offhand===(right?'R_Hand':'L_Hand');
    let curl=holding ? (attack?.97:.77) : attack ? .7 : .19+finger*.027;
    let spread=0;
    if (emote==='clap'||wave) {
      curl=wave ? .056+.052*Math.sin(time*10-finger*.78) : .045;
      spread=wave ? 1 : .12;
    } else if (yes) {
      curl=finger ? 1 : -.10;
      spread=finger ? 0 : 1;
    } else if (emote==='angry') curl=.97;
    if (finger===1 && holding && !attack && !emote) curl*=.78;
    d.curl=MathUtils.lerp(d.curl,curl,ease);
    d.spread=MathUtils.lerp(d.spread,spread,ease);
    const bend=finger ? bends[joint]*d.curl : [.95,.53,.46][joint]*d.curl;
    bone.quaternion.copy(d.rest).multiply(q.setFromAxisAngle(xAxis,side*bend));
    const turn=finger ? (joint===0 ? fan[finger]*d.spread : 0) :
      (joint===0 ? .56*d.spread-.75*d.curl : -.39*d.curl);
    if (turn) bone.quaternion.multiply(q.setFromAxisAngle(yAxis,side*turn));
  }
}

// Expression channels are independent of the permanent appearance sliders.
export function animateFace(body,dt,time,emote,attack,dead) {
  const w=body.morphTargetInfluences;
  if (!w?.length) return;
  const phase=(time+body.id*.37)%4.21;
  const blink=dead ? 1 : Math.max(0,1-Math.abs(phase-.14)/.122);
  const laugh=emote==='laugh', angry=emote==='angry';
  const ease=1-Math.exp(-12*dt);
  w[0]=Math.max(blink,laugh?.54:attack?.18:0);
  w[1]=MathUtils.lerp(w[1],laugh?1:emote==='wave'?.68:emote==='nod'?.43:0,ease);
  w[2]=MathUtils.lerp(w[2],laugh?.62+.36*Math.sin(time*15):attack?.21:0,ease);
  w[3]=MathUtils.lerp(w[3],angry?1:attack?.78:emote==='no'?.4:0,ease);
  body.material.userData.awBlink=w[0];
}
