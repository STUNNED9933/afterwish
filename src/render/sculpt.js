// (19 Dec) Blender exports two costume meshes, two Tripo heads with shape keys and
// hair meshes. Bake the chosen combination into a single skinned draw per player.
import * as THREE from 'three';
import { addDigits, fitSkeleton, softWeights, EXPRESSIONS } from './articulation.js';
import { DYES, fullLook } from '../sim/appearance.js';
import { trackLoad } from './loadstats.js';

let parts, loading;
export function readAvatars(buffer) { parts = unpack(buffer); }
function unpack(buffer) {
  const base = 4 + new DataView(buffer).getUint32(0,true);
  const items = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,4,base-4)));
  for (const item of Object.values(items)) {
    item.xyz = Float32Array.from(new Int16Array(buffer,base+item.pos,item.n*3),x=>x/16000);
    item.rgb = new Uint8Array(buffer,base+item.colors,item.n*4);
    item.tri = new Uint16Array(buffer,base+item.index,item.count);
    if (item.surface != null) item.surfaceData = new Uint16Array(buffer,base+item.surface,item.n*3);
    if (item.atlas) item.pixels = new Uint8Array(buffer,base+item.atlas[0],item.atlas[1]);
    if (item.data) item.relief = new Uint8Array(buffer,base+item.data[0],item.data[1]);
    if (item.seams) item.pairs = new Uint16Array(buffer,base+item.seams[0],item.seams[1]*2);
    if (item.bones) item.links = new Uint8Array(buffer,base+item.weights,item.n*8);
    for (const [name,[offset,count]] of Object.entries(item.keys)) item.keys[name] = new Int16Array(buffer,base+offset,count*4);
  }
  return items;
}
// (24 Dec, 2.36.0) The heads, each in a file of its own and fetched when somebody wears it: nine a body, face and hair in
// one, taken from the game's own first heroes and made to be coloured and reshaped (tools/models/kit/hero_own.py). Which
// one is what a save already calls its hairstyle. Until one arrives the hero waits a moment; if it cannot, or takes long,
// they wear the one kept in the pack.
const heads = {};
export const headTick = { n: 0 };
const headKey = look => look.body + look.style;
/** 'ready', 'wait' (just asked for) or 'late' (wear the spare one for now). */
export function headState(look) {
  const k = headKey(look), h = heads[k] ||= {};
  if (h.part) return 'ready';
  if (h.failed || typeof location==='undefined' || location.protocol==='file:') return 'late';
  if (!h.at) {
    h.at = Date.now();
    trackLoad(fetch('models/heads/'+k+'.bin?v=3').then(r=>{ if (!r.ok) throw Error('Missing head '+k); return r.arrayBuffer(); })
      .then(b=>{ const part=unpack(b).head; return decodeAtlas(part).then(()=>{ h.part=part; }); }), 'head '+k)
      .catch(err=>{ console.warn('Using the spare head',err); h.failed=true; }).finally(()=>{ headTick.n++; });
  }
  return Date.now()-h.at<2500 ? 'wait' : 'late';
}
export function readHead(k, buffer) { (heads[k] ||= {}).part = unpack(buffer).head; headTick.n++; } // (tests)
const headPart = look => heads[headKey(look)]?.part || parts?.[look.body==='m' ? 'VisageM' : 'VisageF'];
// WebP payloads live inside the avatar pack. Decode once, independent of
// character count. Vertex colours remain a fallback if the decoder fails.
async function decodeAtlas(item) {
  if (!item.pixels) return;
  try {
    item.map = await decode(item.pixels,THREE.SRGBColorSpace);
    if (item.relief) item.dataMap = await decode(item.relief,THREE.NoColorSpace);
  } catch (err) { console.warn('Costume texture unavailable',err); }
}
async function decode(bytes,space) {
  const bitmap = await createImageBitmap(new Blob([bytes],{type:'image/webp'}), { colorSpaceConversion:'none', premultiplyAlpha:'none' });
  const texture = new THREE.Texture(bitmap);
  texture.flipY = false;
  texture.colorSpace = space;
  texture.anisotropy = 4;
  texture.userData.keep = true;
  texture.needsUpdate = true;
  return texture;
}
export const costumeMap = frame => parts?.[frame]?.map;
export const faceMap = look => headPart(look)?.map;
/** (24 Dec) Where the eyes are on a face as made: [out from the middle, up, the iris's radius], in millimetres; null for a face with painted eyes. */
export const eyeAt = look => headPart(look)?.eye || null;
/** (23 Dec) The relief maps of the bodies modelled in tools/models/kit/hero.py: slopes in red and green, what it is made of in blue. */
export const reliefMaps = look => [parts?.[look.body]?.dataMap || null, headPart(look)?.dataMap || null];
export function loadAvatars() {
  if (loading) return loading;
  if (parts || typeof location==='undefined' || location.protocol==='file:') return;
  const controller = new AbortController();
  const timer = setTimeout(()=>controller.abort(),12000);
  loading = fetch('models/avatars.bin?v=13', { signal: controller.signal })
    .then(r=>{ if (!r.ok) throw Error('Missing avatar pack'); return r.arrayBuffer(); })
    .then(readAvatars)
    .then(()=>Promise.all([parts.f,parts.m,parts.VisageF,parts.VisageM].map(decodeAtlas)))
    .finally(()=>clearTimeout(timer))
    .catch(err=>{ console.warn('Using original outfit',err); loading=null; });
  return loading;
}
export const avatarsReady = () => !!parts;
/** (23 Dec) How far the build and waist sliders move each point of the shared body ([right, up, front], by point), or null; for what is worn over it (armour.js). */
export function bodySlide(look) {
  const part = parts?.[look.body], out = part && new Float32Array(part.n * 3);
  let any = false;
  for (const [name, deltas] of Object.entries(part?.keys || {})) {
    const amount = (look[name] - 50) / 50;
    if (!amount) continue;
    any = true;
    for (let k = 0; k < deltas.length; k += 4) for (let j = 0; j < 3; j++) out[deltas[k] * 3 + j] += deltas[k + j + 1] * amount / 32000;
  }
  return any ? out : null;
}
/** Each bone's rest place on the shared body, measured from its Head. */
bodySlide.rest = (sex) => {
  const part = parts[sex];
  if (!part.restAt) { const h = part.bones.find(([id]) => id === 'Head')[1]; part.restAt = Object.fromEntries(part.bones.map(([id, p]) => [id, p.map((x, k) => x - h[k])])); }
  return part.restAt;
};
// (23 Dec) Where a surface meets itself (the back of a sleeve, the middle of the coat) its two edges share one slope.
function weld(normal,selection) {
  let at=0;
  for (const part of selection) {
    const p=part.pairs;
    for (let k=0;k<p?.length;k+=2) {
      const a=(at+p[k])*3, b=(at+p[k+1])*3;
      if (a===b) continue;
      const x=normal[a]+normal[b], y=normal[a+1]+normal[b+1], z=normal[a+2]+normal[b+2], l=Math.hypot(x,y,z)||1;
      normal[a]=normal[b]=x/l; normal[a+1]=normal[b+1]=y/l; normal[a+2]=normal[b+2]=z/l;
    }
    at+=part.n;
  }
}
export function sculptHero(body, raw) {
  const a = fullLook(raw);
  const selection = [parts[a.body], headPart(a)];
  const palette = [new THREE.Color(0xffffff), ...['skin','hair','eyes','cloth'].map(k=>new THREE.Color(DYES[k][a[k]]))];
  fitSkeleton(body,parts[a.body],a.body);
  addDigits(body,parts[a.body]);
  const bones = {};
  body.skeleton.bones.forEach((bone,i)=>{
    const p = new THREE.Vector3().setFromMatrixPosition(body.skeleton.boneInverses[i].clone().invert());
    bones[bone.name] = { i, p };
  });
  const size = selection.reduce((n,p)=>n+p.n,0);
  const pos = new Float32Array(3*size), color = new Float32Array(3*size);
  const detail = new Float32Array(4*size);
  const rest = new Int16Array(3*size);
  const skin = new Uint16Array(4*size), weight = new Float32Array(4*size);
  const tri = new Uint16Array(selection.reduce((n,p)=>n+p.count,0));
  let start=0, idx=0;
  const head = bones.Head;
  for (const part of selection) {
    const coords = part.xyz.slice();
    for (const [name,deltas] of Object.entries(part.keys)) {
      if (EXPRESSIONS.includes(name)) continue;
      const amount = (a[name]-50)/50;
      if (!amount) continue;
      for (let k=0;k<deltas.length;k+=4) {
        const v=deltas[k]*3;
        for (let j=0;j<3;j++) coords[v+j] += deltas[k+j+1]*amount/32000;
      }
    }
    if (part.source) {
      // Retain pre-morph face coordinates for skin, iris and hair dye masks.
      for (let i=0;i<part.xyz.length;i++) rest[start*3+i]=Math.round((part.xyz[i]+(i%3===1 ? .032 : 0))*16000);
    }
    // Translate weighted rest positions onto the current class skeleton.
    const sourceHead = part.bones?.find(([id])=>id==='Head')[1];
    const link = part.bones?.map(([id,p])=>{
      const dest=bones[id] || bones.Hip;
      return { i:dest.i, x:dest.p.x-p[0]+sourceHead[0], y:dest.p.y-p[1]+sourceHead[1], z:dest.p.z-p[2]+sourceHead[2] };
    });
    for (let i=0;i<part.n;i++) {
      const j=(start+i)*3, b=(start+i)*4, k=i*4;
      let x=head.p.x, y=head.p.y, z=head.p.z;
      if (link) {
        const off=i*8, s=part.links;
        const total = s[off+4]+s[off+5]+s[off+6]+s[off+7];
        x=y=z=0;
        for (let h=0;h<4;h++) {
          const dest=link[s[off+h]], w=s[off+4+h]/total;
          skin[b+h]=dest.i;
          weight[b+h]=w;
          x+=dest.x*w; y+=dest.y*w; z+=dest.z*w;
        }
      } else {
        skin[b]=head.i;
        weight[b]=1;
      }
      pos[j]=x+coords[i*3+2];
      pos[j+1]=y+coords[i*3+1];
      pos[j+2]=z+coords[i*3];
      const c=palette[part.rgb[k+3]];
      const surf=part.surfaceData;
      if (surf) {
        detail[b]=surf[i*3]/65535;
        detail[b+1]=surf[i*3+1]/65535;
        detail[b+2]=surf[i*3+2];
        detail[b+3]=part.rgb[k+3];
      }
      color[j]=c.r*(part.rgb[k]/255)**2;
      color[j+1]=c.g*(part.rgb[k+1]/255)**2;
      color[j+2]=c.b*(part.rgb[k+2]/255)**2;
    }
    for (const v of part.tri) tri[idx++]=v+start;
    start+=part.n;
  }
  const g = new THREE.BufferGeometry();
  softWeights(body.skeleton,skin,weight);
  for (const [key,buffer,n] of [['position',pos,3],['color',color,3],['skinIndex',skin,4],['skinWeight',weight,4]]) {
    g.setAttribute(key,new THREE.BufferAttribute(buffer,n));
  }
  g.setAttribute('awRest',new THREE.BufferAttribute(rest,3));
  g.setAttribute('awSurface',new THREE.BufferAttribute(detail,4));
  g.setIndex(new THREE.BufferAttribute(tri,1));
  g.userData.headFrom=selection[0].n; // (23 Dec) the head and hair begin here (armour.js tuckHair)
  g.computeVertexNormals();
  weld(g.attributes.normal.array,selection);
  const inverse=body.bindMatrix.clone().invert();
  g.applyMatrix4(inverse);
  const axes=new THREE.Matrix3().setFromMatrix4(inverse);
  const vertex=new THREE.Vector3();
  g.morphTargetsRelative=true;
  g.morphAttributes.position=EXPRESSIONS.map(name=>{
    const offsets=new Float32Array(size*3);
    const key=selection[1].keys[name];
    for (let k=0; k<key?.length; k+=4) {
      // (24 Dec) front, up, right, as the points above: read straight, a closing lid went sideways and one eye never shut
      vertex.set(key[k+3],key[k+2],key[k+1]).multiplyScalar(1/32000).applyMatrix3(axes);
      vertex.toArray(offsets,(selection[0].n+key[k])*3);
    }
    const attr=new THREE.BufferAttribute(offsets,3);
    attr.name=name;
    return attr;
  });
  return g;
}
