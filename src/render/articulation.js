// The Tripo clips end at the wrists. Bind the new joints to wrist rest
// matrices, never to the current animation frame (including during refits).
import { Bone, Matrix4, Quaternion, Skeleton, Vector3, MathUtils } from 'three';

export const EXPRESSIONS = ['blink','smile','speak','scowl'];
// (2.66.0) Ko Ko: "overall the faces need to be better place on the body" and "the arms were already quite bad". Everyone wears one body, but each class walks on the bones of the model it first
// had: the neck a sixth shorter in one and a third longer in the next, the arms up to thirty degrees off and a third short. The body was cut up and slid over to them piece by piece, so
// sleeves broke at the elbow and heads sat where they could. Now the bones are fitted to the body: from the hips up they take its lengths, and each limb's skin is laid along its bone. The clips
// turn bones and move nothing but the hips, so every one of them still plays as it was made. Legs keep their own length (the feet know where the ground is) and the skin of a leg stretches to it.
const UPPER=['Waist','Spine01','Spine02','NeckTwist01','NeckTwist02','Head',...['L','R'].flatMap(k=>['_Clavicle','_Upperarm','_UpperarmTwist01','_UpperarmTwist02','_Forearm','_ForearmTwist01','_ForearmTwist02','_Hand'].map(n=>k+n))];
const LIMBS=[['_Upperarm','_Forearm'],['_Forearm','_Hand'],['_Thigh','_Calf'],['_Calf','_Foot']];
/** Lay a skeleton along a body: { bones, inverses } as they were made, rest: the body's own places by bone ([front, up, right], metres). Returns each bone's matrix in the body's rest. */
function layAlong(bones,inverses,rest) {
  const was=inverses.map(m=>new Matrix4().copy(m).invert()), at=was.map(m=>new Vector3().setFromMatrixPosition(m)), ix=n=>bones.findIndex(b=>b.name===n), turn=bones.map(()=>null), pull=bones.map(()=>null);
  for (const k of ['L','R']) for (const [a,b] of LIMBS) {
    const i=ix(k+a), j=ix(k+b); if (i<0 || j<0 || !rest[k+a] || !rest[k+b]) continue;
    const own=at[j].clone().sub(at[i]), to=new Vector3(...rest[k+b]).sub(new Vector3(...rest[k+a])), q=new Quaternion().setFromUnitVectors(own.clone().normalize(),to.clone().normalize());
    const leg=a==='_Thigh' || a==='_Calf' ? { axis:to.clone().normalize(), by:own.length()/to.length() } : null;
    for (const n of [i,ix(k+a+'Twist01'),ix(k+a+'Twist02')]) if (n>=0) { turn[n]=q; pull[n]=leg; }
  }
  const out=was.map((m,i)=>{
    const p=rest[bones[i].name]; if (!p) return m;
    const B=new Matrix4().copy(m).setPosition(0,0,0); if (turn[i]) B.premultiply(new Matrix4().makeRotationFromQuaternion(turn[i]));
    return B.setPosition(...p);
  });
  return { rest:out, pull };
}
/** The lengths from the hips up, on a bare copy of a class's skeleton (for poses worked out ahead: rigged.js). bones: by their names; skel: the skeleton as it was made. */
function setLengths(find,parents,rest) { const v=new Vector3(); for (const [name,par,B] of parents) { const b=find(name); if (b && UPPER.includes(name)) b.position.copy(v.setFromMatrixPosition(rest[B[0]]).applyMatrix4(new Matrix4().copy(rest[B[1]]).invert())); } }
export function fitSkeleton(body,part,sex) {
  const u=body.userData, own=u.skel ||= { bones:body.skeleton.bones.slice(), inverses:body.skeleton.boneInverses.map(m=>m.clone()) };
  if (u.fitted===sex) return;
  const { bones,inverses }=own, L=layAlong(bones,inverses,Object.fromEntries(part.bones)), pairs=[];
  bones.forEach((b,i)=>{ const p=bones.indexOf(b.parent); if (p>=0) pairs.push([b.name,b.parent.name,[i,p]]); });
  setLengths(n=>bones.find(b=>b.name===n),pairs,L.rest);
  const S=new Matrix4(), T=new Matrix4();
  const inv=L.rest.map((B,i)=>{
    const m=new Matrix4().copy(B).invert(), leg=L.pull[i]; if (!leg) return m;
    const p=new Vector3().setFromMatrixPosition(B), a=leg.axis, k=leg.by-1;
    S.set(1+k*a.x*a.x,k*a.x*a.y,k*a.x*a.z,0, k*a.x*a.y,1+k*a.y*a.y,k*a.y*a.z,0, k*a.x*a.z,k*a.y*a.z,1+k*a.z*a.z,0, 0,0,0,1);
    return m.multiply(T.makeTranslation(p)).multiply(S).multiply(T.makeTranslation(p.negate()));
  });
  const digits=body.skeleton.digits, joints=body.skeleton.joints;
  for (const d of digits || []) d.bone.removeFromParent();
  for (const j of joints || []) j.bone.removeFromParent();
  const old=body.skeleton;
  body.skeleton=new Skeleton(bones.slice(),inv);
  body.skeleton.restQ=new Map(L.rest.map((B,i)=>[bones[i],new Quaternion().setFromRotationMatrix(new Matrix4().extractRotation(B))]));
  if (u.fitted) old.dispose();
  u.fitted=sex; u.fit={ pairs, rest:L.rest };
}
/** The same lengths on a copy of this class's bones. fit: body.userData.fit. */
export function fitCopy(scene,fit) { const by=new Map(); scene.traverse(o=>{ if (o.isBone) by.set(o.name,o); }); setLengths(n=>by.get(n),fit.pairs,fit.rest); return scene; }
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
  // (2.66.0) a joint between the two halves of each arm and leg (softJoints)
  const joints=[];
  for (const k of ['L','R']) for (const [up,low,name,twist] of [['_Upperarm','_Forearm','_Elbow',true],['_Thigh','_Calf','_Knee',false]]) {
    const u=bones.findIndex(b=>b.name===k+up), l=bones.findIndex(b=>b.name===k+low);
    if (u<0 || l<0 || bones[l].parent!==bones[u]) continue;
    const bone=new Bone(); bone.name=k+name; bone.position.copy(bones[l].position);
    bones[u].add(bone); bones.push(bone); inverses.push(inverses[l].clone());
    const t1=twist && bones.find(b=>b.name===k+up+'Twist01'), t2=twist && bones.find(b=>b.name===k+up+'Twist02'); // (the second hangs from the first: its share is what it adds)
    const parts=t1 && t2 && t1.parent===bones[u] && t2.parent===t1 ? [{ b:t1, share:.30, first:1 },{ b:t2, share:.48, first:0 }] : [];
    joints.push({ bone, i:bones.length-1, upper:bones[u], lower:bones[l], up:k+up, low:k+low, parts });
  }
  body.skeleton=new Skeleton(bones,inverses);
  body.skeleton.restQ=old.restQ;
  body.skeleton.digits=digits;
  body.skeleton.joints=joints;
  for (const j of joints) {
    j.rest=relRest(body.skeleton,j.lower); j.back=j.rest.clone().invert(); j.bone.quaternion.copy(j.rest);
    j.axis=j.lower.position.clone().normalize();
    if (j.parts.length) { j.upBack=relRest(body.skeleton,j.upper).invert(); for (const t of j.parts) t.rest=relRest(body.skeleton,t.b); }
  }
  old.dispose();
}

// (24 Dec) Ko Ko: "the hands in character select still looks very off". The shapes a hand takes. Fingers: the bend of each
// joint in degrees, knuckle first, index to little finger, and `fan`, how far they stand apart (0: side by side). Thumb: the way each of its
// bones points, [along the fingers, up from the back of the hand, towards the thumb's side].
export const SHAPES = {
  relaxed: { fingers: [[20,26,12],[27,33,16],[34,39,20],[39,42,22]], fan: .12, thumb: [[.80,-.42,.42],[.90,-.40,.16],[.90,-.43,.04]] },
  soft: { fingers: [[9,20,10],[14,25,12],[19,30,15],[24,33,17]], fan: .3, thumb: [[.78,-.28,.56],[.90,-.30,.30],[.94,-.30,.16]] },
  saya: { fingers: [[40,64,36],[44,68,38],[47,68,38],[50,66,36]], fan: 0, thumb: [[.62,-.50,.60],[.66,-.34,.67],[.62,-.22,.75]] }, // round a scabbard, the thumb up to the guard
  hip: { fingers: [[16,30,14],[22,36,16],[30,42,20],[38,46,22]], fan: .10, thumb: [[.30,-.30,.90],[.46,-.36,.81],[.60,-.38,.70]] }, // laid over the hip, the thumb behind
  fist: { fingers: [[72,94,58],[76,96,58],[79,96,58],[82,94,56]], fan: 0, thumb: [[.52,-.80,.30],[.66,-.72,-.20],[.80,-.30,-.52]] },
  cast: { fingers: [[-4,13,7],[7,22,11],[17,31,16],[25,37,19]], fan: .75, thumb: [[.64,-.16,.75],[.80,-.16,.58],[.88,-.14,.45]] },
  string: { fingers: [[14,80,40],[16,82,42],[22,80,42],[46,78,38]], fan: 0, thumb: [[.80,-.54,.26],[.84,-.52,.10],[.88,-.46,.02]] },
  flat: { fingers: [[2,5,3],[2,5,3],[3,6,3],[5,8,4]], fan: .35, thumb: [[.80,-.10,.58],[.88,-.10,.46],[.92,-.08,.38]] },
  up: { fingers: [[78,95,58],[80,96,58],[82,96,58],[84,94,56]], fan: 0, thumb: [[.18,.22,.96],[.04,.16,.99],[-.06,.12,.99]] }, // a thumb up
};
// round a thin handle and round a thick one (radii in metres); a grip in between is mixed from the two
const THIN = { r: .009, fingers: [[60,86,52],[64,90,54],[67,90,54],[70,88,52]], thumb: [[.46,-.84,.30],[.70,-.70,-.10],[.86,-.34,-.38]] };
const THICK = { r: .024, fingers: [[40,64,36],[43,68,38],[46,68,38],[49,66,36]], thumb: [[.42,-.80,.42],[.62,-.78,.06],[.84,-.50,-.22]] };
const mixAll=(a,b,k)=>Array.isArray(a) ? a.map((x,i)=>mixAll(x,b[i],k)) : a+(b-a)*k;
/** The hand closed round a handle this thick. */
export function gripShape(radius) {
  const k=MathUtils.clamp((radius-THIN.r)/(THICK.r-THIN.r),0,1);
  return { fingers:mixAll(THIN.fingers,THICK.fingers,k), fan:0, thumb:mixAll(THIN.thumb,THICK.thumb,k) };
}
/** Where the middle of a handle this thick lies in a closed hand, in the hand bone's own space. */
export function gripPoint(skeleton,name,radius,out=new Vector3()) {
  const i=skeleton.bones.findIndex(b=>b.name===name);
  if (i<0) return null;
  const rest=new Matrix4().copy(skeleton.boneInverses[i]).invert(), r=MathUtils.clamp(radius,.008,.03);
  out.setFromMatrixPosition(rest);
  out.x-=.006; out.y-=.0135+r; out.z+=(name[0]==='R' ? 1 : -1)*(.064+.35*(r-.009));
  return out.applyMatrix4(skeleton.boneInverses[i]);
}

const q=new Quaternion(), q2=new Quaternion(), xAxis=new Vector3(1,0,0), yAxis=new Vector3(0,1,0), way=new Vector3();
const FAN=[0,.02,.02,.02,.02], CLOSE=[0,-.085,-.012,.055,.125]; // the fingers were built standing a little apart: closed up, and fanned
const THUMB={ R:new Vector3(-.0,0,0), L:new Vector3() };
for (const k of ['R','L']) THUMB[k].set(.738,-.12,k==='R' ? .675 : -.675).normalize(); // the way it was built
const thumbQ=(out,dir,right)=>out.setFromUnitVectors(right ? THUMB.R : THUMB.L,way.set(dir[2],dir[1],right ? dir[0] : -dir[0]).normalize());
const DEG=Math.PI/180;

/** Bring each hand towards its shape: { L, R }, each one of SHAPES or a gripShape. quick: within a blow. */
export function animateDigits(skeleton,dt,shapes,time,emote,quick) {
  const ease=dt>0 ? 1-Math.exp(-dt*(quick?30:13)) : 1;
  for (const d of skeleton.digits) {
    const {bone,right,finger,joint}=d, side=right?1:-1, S=right ? shapes.R : shapes.L;
    if (!finger) {
      thumbQ(q,S.thumb[joint],right);
      if (joint) q.premultiply(thumbQ(q2,S.thumb[joint-1],right).invert());
    } else {
      let bend=S.fingers[finger-1][joint]*DEG;
      if (emote==='wave' && right) bend+=.052*Math.sin(time*10-finger*.78);
      else bend+=(joint ? .022 : .014)*Math.sin(time*.6+finger*1.3+side)*(S.fan>0 ? 1 : 0); // never quite still
      q.setFromAxisAngle(xAxis,side*bend);
      if (!joint) q.multiply(q2.setFromAxisAngle(yAxis,side*(CLOSE[finger]*(1-S.fan)+(2.5-finger)*.055*S.fan+FAN[finger]*0)));
    }
    if (!d.now) d.now=q.clone(); else d.now.slerp(q,ease);
    bone.quaternion.copy(d.rest).multiply(d.now);
  }
}
// (2.66.0) Ko Ko: "it breaks the arm especially at the elbow. actually the arms were already quite bad". An elbow was one hinge: the skin round it was shared between two bones up to
// a hundred and thirty degrees apart, and what is shared between those is drawn in to the middle, so a bent sleeve fell flat like a straw. Now a third bone sits at the joint and takes half
// the bend: the ring of skin at the elbow is its own and keeps its shape, and on either side the skin is shared between two that are half as far apart. Knees too.
/** Give the skin at each elbow and knee to the bone between (skin, weight: four a point, as three.js reads them). Doing it twice changes nothing. */
export function softWeights(skeleton,skin,weight) {
  if (!skeleton.joints?.length) return;
  const J=skeleton.joints, side=new Int8Array(skeleton.bones.length); // which half of which joint a bone is: 2j+1 the upper, 2j+2 the lower
  skeleton.bones.forEach((b,i)=>{ J.forEach((j,n)=>{ if (b.name===j.up || b.name.startsWith(j.up+'Twist')) side[i]=2*n+1; else if (b.name===j.low || b.name.startsWith(j.low+'Twist')) side[i]=2*n+2; }); });
  for (let v=0;v<weight.length;v+=4) {
    let n=-1, a=0, b=0;
    for (let h=0;h<4;h++) { const w=weight[v+h], s=side[skin[v+h]]; if (!(w>0) || !s) continue; const m=(s-1)>>1; if (n<0) n=m; if (m!==n) continue; if (s&1) a+=w; else b+=w; }
    if (n<0 || !(a>0 && b>0)) continue;
    const f=b/(a+b), ka=Math.max(0,1-2*f)/(1-f), kb=Math.max(0,2*f-1)/f; // (one of the two is always none: its place is free for the bone between)
    let mid=(a+b)*(1-Math.abs(2*f-1)), slot=-1;
    for (let h=0;h<4;h++) { const s=side[skin[v+h]]; if (weight[v+h]>0 && s && (s-1)>>1===n) weight[v+h]*=s&1 ? ka : kb; if (!(weight[v+h]>0) && slot<0) slot=h; }
    skin[v+slot]=J[n].i; weight[v+slot]=mid;
  }
}
const tw=new Quaternion(), rel=new Quaternion(), half=new Quaternion();
/** How far a turn goes round an axis, in radians. */
const roundAxis=(r,x)=>{ let a=2*Math.atan2(r.x*x.x+r.y*x.y+r.z*x.z,r.w); if (a>Math.PI) a-=2*Math.PI; else if (a<-Math.PI) a+=2*Math.PI; return a; };
/** Every frame, once the body is posed: the bones between at half the bend, and an upper arm's own turning spread along it from the shoulder, not all wrung out there. */
export function softJoints(skeleton) {
  for (const j of skeleton.joints || []) {
    rel.copy(j.lower.quaternion).multiply(j.back);
    // the bend, and what the lower half is turned about its own length. The solvers roll an upper arm one way and the forearm back the other, as much as half round, and the skin of the elbow
    // was wrung between them. The elbow goes with the forearm, and the upper arm makes up all of the difference, a little at a time from the shoulder down.
    const e=roundAxis(rel,j.axis);
    half.identity().slerp(tw.setFromAxisAngle(j.axis,-e).premultiply(rel),.5); if (half.w<0) half.set(-half.x,-half.y,-half.z,-half.w);
    j.bone.scale.setScalar(1/Math.max(.8,Math.cos(Math.acos(Math.min(1,half.w))/2))); // what is lost between two bones is given back
    j.bone.quaternion.copy(half).multiply(tw.setFromAxisAngle(j.axis,j.parts.length ? e : e/2)).multiply(j.rest);
    if (!j.parts.length) continue;
    rel.copy(j.upBack).multiply(j.upper.quaternion);
    const a=roundAxis(rel,j.axis); let all=a+e; if (all>Math.PI) all-=2*Math.PI; else if (all<-Math.PI) all+=2*Math.PI;
    for (const t of j.parts) t.b.quaternion.copy(tw.setFromAxisAngle(j.axis,all*t.share-a*t.first)).multiply(t.rest);
  }
}
/** The forearm's skin turns with the wrist, more the nearer it is, so a turned hand never wrings its sleeve. */
export function turnWrists(skeleton) {
  softJoints(skeleton);
  const T=skeleton.twists ||= ['L','R'].map(k=>{
    const by=n=>skeleton.bones.find(b=>b.name===k+n), hand=by('_Hand'), t1=by('_ForearmTwist01'), t2=by('_ForearmTwist02');
    if (!hand || !t1 || !t2 || t1.parent!==hand.parent || t2.parent!==t1) return null;
    const part=(b,share,axis)=>({ b, share, rest:relRest(skeleton,b), axis:axis.clone().normalize() });
    return { hand, rest:relRest(skeleton,hand).invert(), axis:hand.position.clone().normalize(), parts:[part(t1,.3,hand.position),part(t2,.42,t2.position)] };
  }).filter(Boolean);
  for (const t of T) {
    q.copy(t.hand.quaternion).multiply(t.rest); // the hand's turn since rest, in the forearm's space
    let a=2*Math.atan2(q.x*t.axis.x+q.y*t.axis.y+q.z*t.axis.z,q.w);
    if (a>Math.PI) a-=2*Math.PI; else if (a<-Math.PI) a+=2*Math.PI;
    for (const p of t.parts) p.b.quaternion.setFromAxisAngle(p.axis,a*p.share).multiply(p.rest);
  }
}
const relRest=(skeleton,b)=>{
  const Q=skeleton.restQ; if (Q?.has(b)) return Q.has(b.parent) ? Q.get(b.parent).clone().invert().multiply(Q.get(b)) : Q.get(b).clone();
  const i=skeleton.bones.indexOf(b), p=skeleton.bones.indexOf(b.parent), m=new Matrix4().copy(skeleton.boneInverses[i]).invert(), at=new Quaternion();
  if (p>=0) m.premultiply(skeleton.boneInverses[p]);
  m.decompose(new Vector3(),at,new Vector3());
  return at;
};
/**
 * A held thing measured along itself: where the middle of its handle or shaft lies at each place (a staff may bend away from its own line) and how thick
 * it is there, in its own unscaled space, once for each model. axis: 'z' for a blade or a staff, 'y' for a bow. Returns at(place, out) -> { a, b, r }.
 */
export function shaftOf(obj,axis='z') {
  let key=null; obj.traverse(o=>{ if (!key && o.isMesh && o.visible) key=o.geometry.uuid; });
  if (obj.userData.shaft?.key===key) return obj.userData.shaft;
  obj.updateMatrixWorld(true);
  const inv=new Matrix4().copy(obj.matrixWorld).invert(), m=new Matrix4(), v=new Vector3(), STEP=.03, bins=new Map();
  obj.traverse(o=>{
    if (!o.isMesh || !o.visible) return;
    m.multiplyMatrices(inv,o.matrixWorld);
    const p=o.geometry.attributes.position;
    for (let i=0;i<p.count;i++) { v.fromBufferAttribute(p,i).applyMatrix4(m); const k=Math.round(v[axis]/STEP); let b=bins.get(k); if (!b) bins.set(k,b=[]); b.push([v.x,axis==='z'?v.y:v.z]); }
  });
  const mid=l=>{ l.sort((a,b)=>a-b); return l[Math.floor(l.length/2)]; };
  for (const [k,b] of bins) { const a=mid(b.map(x=>x[0])), c=mid(b.map(x=>x[1])); bins.set(k,{ a, b:c, r:mid(b.map(x=>Math.hypot(x[0]-a,x[1]-c))) }); }
  const none={ a:0, b:0, r:.014 };
  return obj.userData.shaft={ key, at(z) { const k=Math.round(z/STEP); for (let d=0;d<4;d++) { const b=bins.get(k-d)||bins.get(k+d); if (b) return b; } return none; } };
}

// Expression channels are independent of the permanent appearance sliders.
export function animateFace(body,dt,time,emote,attack,dead,lid=0,gaze=null) {
  const w=body.morphTargetInfluences;
  if (!w?.length) return;
  const blink=dead ? 1 : lid; // (24 Dec) when: life.js
  const laugh=emote==='laugh', angry=emote==='angry';
  const ease=1-Math.exp(-12*dt);
  w[0]=Math.max(blink,laugh?.54:attack?.18:0);
  w[1]=MathUtils.lerp(w[1],laugh?1:emote==='wave'?.68:emote==='nod'?.43:0,ease);
  w[2]=MathUtils.lerp(w[2],laugh?.62+.36*Math.sin(time*15):attack?.21:0,ease);
  w[3]=MathUtils.lerp(w[3],angry?1:attack?.78:emote==='no'?.4:0,ease);
  body.material.userData.awBlink=w[0];
  body.material.userData.awGaze=gaze;
}

/**
 * (2.37.0) The sole of each foot as it is built: three points of its bottom (the heel, the inner and the outer side of the ball), in the
 * foot bone's own space. A foot set down so that these three are on the ground is flat on it, whatever skeleton wears the body:
 * the ankle bones of our heroes' files sit at different heights and turns. body: the skinned mesh at rest. { L, R } of [Vector3 x 3].
 */
export function solesOf(body) {
  const sk=body.skeleton, geo=body.geometry, P=geo.attributes.position, S=geo.attributes.skinIndex, W=geo.attributes.skinWeight, out={}, v=new Vector3();
  for (const side of ['L','R']) {
    const f=sk.bones.findIndex(b=>b.name===`${side}_Foot`), t=sk.bones.findIndex(b=>b.name===`${side}_ToeBase`);
    if (f<0||t<0) return null;
    const ankle=new Vector3().setFromMatrixPosition(new Matrix4().copy(sk.boneInverses[f]).invert()), toe=new Vector3().setFromMatrixPosition(new Matrix4().copy(sk.boneInverses[t]).invert());
    const way=toe.clone().sub(ankle).setY(0).normalize(), across=new Vector3(-way.z,0,way.x), pts=[];
    for (let i=0;i<P.count;i++) {
      let k=-1,w=0; for (let h=0;h<4;h++) if (W.getComponent(i,h)>w) { w=W.getComponent(i,h); k=S.getComponent(i,h); }
      if (k!==f&&k!==t) continue;
      v.fromBufferAttribute(P,i).applyMatrix4(body.bindMatrix);
      const d=v.clone().sub(ankle); pts.push([d.dot(way),v.y,d.dot(across),v.clone()]);
    }
    if (pts.length<30) return null;
    const a0=Math.min(...pts.map(p=>p[0])), a1=Math.max(...pts.map(p=>p[0])), at=p=>(p[0]-a0)/(a1-a0);
    const ball=pts.filter(p=>at(p)>.55&&at(p)<.8), b0=Math.min(...ball.map(p=>p[2])), b1=Math.max(...ball.map(p=>p[2])), over=p=>(p[2]-b0)/(b1-b0);
    // the lowest of each part, as a mean of its lowest few: one stray corner does not tip the foot
    const low=(list)=>{ const q=list.sort((x,y)=>x[1]-y[1]).slice(0,Math.max(3,Math.round(list.length*.06))), m=new Vector3(); for (const p of q) m.add(p[3]); m.multiplyScalar(1/q.length); m.y=q[0][1]*.5+m.y*.5; return m; };
    out[side]=[low(pts.filter(p=>at(p)<.3)),low(ball.filter(p=>over(p)<.4)),low(ball.filter(p=>over(p)>.6))].map(p=>p.applyMatrix4(sk.boneInverses[f]));
  }
  return out;
}
