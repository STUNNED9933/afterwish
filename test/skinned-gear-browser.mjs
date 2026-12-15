// Exercise a temporary, generated GLB against the real Warrior; no source model is edited.
import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
const root = path.resolve('.'), out = path.resolve(process.argv[2] || 'skinned-gear-captures');
fs.mkdirSync(out, { recursive: true });
const html = `<!doctype html><html><head><style>html,body{margin:0;background:#273443}canvas{display:block}</style>
<script type="importmap">{"imports":{"three":"/node_modules/three/build/three.module.js","three/":"/node_modules/three/"}}</script></head><body><script type="module">
import * as THREE from 'three';
import { GLTFLoader } from '/node_modules/three/examples/jsm/loaders/GLTFLoader.js';
import { GLTFExporter } from '/node_modules/three/examples/jsm/exporters/GLTFExporter.js';
import { MeshoptDecoder } from '/node_modules/three/examples/jsm/libs/meshopt_decoder.module.js';
import * as SkeletonUtils from '/node_modules/three/examples/jsm/utils/SkeletonUtils.js';
import { bindSkinnedGear } from '/src/render/skinned-gear.js';
import { CONFIG } from '/src/config.js';
const renderer = new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true}); renderer.setSize(640,720); document.body.appendChild(renderer.domElement);
const scene=new THREE.Scene(); scene.background=new THREE.Color(0x273443); scene.add(new THREE.HemisphereLight(0xffffff,0x5a5e70,2));
const light=new THREE.DirectionalLight(0xffffff,2.5); light.position.set(2,4,5); scene.add(light);
const loader=new GLTFLoader(); loader.setMeshoptDecoder(MeshoptDecoder);
const gltf=await loader.loadAsync('/assets/models/warrior_p.glb');
const hero=gltf.scene, source=SkeletonUtils.clone(hero); let body;
source.traverse(o=>{if(o.isSkinnedMesh && !body) body=o;});
const skeleton=body.skeleton, headIndex=skeleton.bones.findIndex(b=>b.name==='Head');
if(headIndex<0) throw Error('Warrior Head bone not found');
source.updateMatrixWorld(true);
const size=new THREE.Box3().setFromObject(source).getSize(new THREE.Vector3());
const head=new THREE.Vector3().setFromMatrixPosition(skeleton.boneInverses[headIndex].clone().invert());
const geometry=new THREE.BoxGeometry(size.y*.23,size.y*.12,size.y*.23);
geometry.translate(head.x,head.y+size.y*.15,head.z);
const n=geometry.attributes.position.count, indices=new Uint16Array(n*4), weights=new Float32Array(n*4);
for(let i=0;i<n;i++){indices[i*4]=headIndex;weights[i*4]=1;}
geometry.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(indices,4)); geometry.setAttribute('skinWeight',new THREE.Float32BufferAttribute(weights,4));
const old=[];source.traverse(o=>{if(o.isMesh) old.push(o);});old.forEach(o=>o.removeFromParent());
const placeholder=new THREE.SkinnedMesh(geometry,new THREE.MeshStandardMaterial({color:0x31c8de})); source.add(placeholder); placeholder.bind(skeleton,new THREE.Matrix4());
const bytes=await new GLTFExporter().parseAsync(source,{binary:true});
const gear=await new Promise((resolve,reject)=>loader.parse(bytes,'',resolve,reject));
CONFIG.SKINNED_GEAR=true; const attachment=bindSkinnedGear(hero,gear.scene);
hero.rotation.y=-Math.PI/2;scene.add(hero);
const mixer=new THREE.AnimationMixer(hero);
const box=new THREE.Box3().setFromObject(hero), center=box.getCenter(new THREE.Vector3());
const camera=new THREE.PerspectiveCamera(30,640/720,.01,1000); camera.position.set(center.x,center.y,center.z+size.y*2.8);camera.lookAt(center);
window.gearDemo={show(name,t,visible){const clip=gltf.animations.find(a=>a.name===name);if(!clip)throw Error('Missing '+name);mixer.stopAllAction();mixer.clipAction(clip).play();mixer.setTime(t);attachment.group.visible=visible;hero.updateMatrixWorld(true);renderer.render(scene,camera);},
 info:{bytes:bytes.byteLength,head:headIndex,meshes:attachment.group.children.length}};
window.gearDemo.show('idl_Idle_Loop',.8,true);
</script></body></html>`;
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try {
  const page=await browser.newPage({viewport:{width:640,height:720}}), errors=[];
  page.on('pageerror',e=>errors.push(e.message)); page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
  await page.route('http://g.local/**',async r=>{
    const p=decodeURIComponent(new URL(r.request().url()).pathname);
    if(p==='/preview')return r.fulfill({status:200,contentType:'text/html',body:html});
    const f=path.resolve(root,p.replace(/^\/+/,''));
    if(!f.startsWith(root+path.sep)||!fs.existsSync(f))return r.fulfill({status:404,body:''});
    return r.fulfill({path:f});
  });
  await page.goto('http://g.local/preview'); await page.waitForFunction(()=>window.gearDemo,null,{timeout:90000});
  const info=await page.evaluate(()=>gearDemo.info); assert.ok(info.bytes>100 && info.meshes===1);
  for(const [name,clip,time] of [['idle','idl_Idle_Loop',.8],['run','run',.3],['attack','ual_SlashA',.25]]){
    for(const visible of [false,true]){
      await page.evaluate(([c,t,v])=>gearDemo.show(c,t,v),[clip,time,visible]);
      await page.screenshot({path:path.join(out,name+(visible?'-gear':'-before')+'.png')});
    }
  }
  assert.deepEqual(errors,[]); console.log('Generated GLB bound to Warrior: idle, run and attack screenshots captured');
} finally { await browser.close(); }
