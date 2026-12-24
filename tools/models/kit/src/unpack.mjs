// node tools/models/kit/src/unpack.mjs mage_p archive/young_mage_eternal ... : the shape, bones and paint of the game's own models, into RAW, for hero_own.py
// Decode the game's painted costumes and Tripo head meshes for Blender, without changing their GLBs.
import fs from 'node:fs';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
globalThis.self = globalThis;

for (const [key,id] of process.argv.slice(2).map(x=>[x.split('/').pop(),x])) {
  const b = fs.readFileSync('assets/models/'+id+'.glb'), n = b.readUInt32LE(12);
  const data = JSON.parse(b.subarray(20,20+n));
  const image = data.bufferViews[data.images[0].bufferView], offset = 28+n+image.byteOffset;
  fs.writeFileSync((process.env.RAW||'/tmp/work/graft')+'/'+key+'.webp',b.subarray(offset,offset+image.byteLength));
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
    fs.writeFileSync((process.env.RAW||'/tmp/work/graft')+'/'+key+'.json',JSON.stringify(raw));
  });
}
