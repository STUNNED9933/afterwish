// Decode the game's painted costumes and head references for Blender, without changing their GLBs.
import fs from 'node:fs';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
globalThis.self = globalThis;
fs.mkdirSync('out/avatar', { recursive: true });
for (const [key,id] of [['f','spec_shadowdancer_p'],['m','spec_assassin_p'],
  ['faceF','spec_sharpshooter'],['faceM','spec_windrunner_p']]) {
  const b = fs.readFileSync('assets/models/'+id+'.glb'), n = b.readUInt32LE(12);
  const data = JSON.parse(b.subarray(20,20+n));
  const image = data.bufferViews[data.images[0].bufferView], offset = 28+n+image.byteOffset;
  fs.writeFileSync('out/avatar/'+key+'.webp',b.subarray(offset,offset+image.byteLength));
  data.materials = data.materials.map(()=>({}));
  data.images = data.textures = [];
  b.fill(32,20,20+n);
  b.write(JSON.stringify(data),20);
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const {scene} = await loader.parseAsync(Uint8Array.from(b).buffer,'');
  scene.traverse(o=>{
    if (!o.isSkinnedMesh) return;
    const g = o.geometry, s = o.skeleton;
    const raw = { bones:s.bones.map((b,i)=>[b.name,s.boneInverses[i].clone().invert().elements.slice(12,15)]),
      tris:Array.from(g.index.array) };
    for (const k of ['position','uv','skinIndex','skinWeight']) {
      const a = g.attributes[k];
      raw[k] = Array.from({length:a.count},(_,i)=>Array.from({length:a.itemSize},(_,j)=>a.getComponent(i,j)));
    }
    fs.writeFileSync('out/avatar/'+key+'.json',JSON.stringify(raw));
  });
}
