// Read-only browser comparison of existing hand-closing preparation.
import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
const repo=path.resolve('.'),out=path.resolve(process.argv[2] || 'hand-audit-captures');fs.mkdirSync(out,{recursive:true});
const html=`<!doctype html><html><head><meta charset="utf-8"><style>body{margin:0;background:#273443}canvas{display:block}</style><script type="importmap">{"imports":{"three":"/node_modules/three/build/three.module.js","three/":"/node_modules/three/"}}</script></head><body><script type="module">
import * as THREE from 'three';import {RIGGED,loadRigged,instantiate,unpackGate} from '/src/render/rigged.js';
unpackGate.rush=true;const q=new URLSearchParams(location.search),id='hero_'+q.get('class');if(q.get('open')==='1')RIGGED[id].fists=false;
const tpl=await loadRigged(id);if(!tpl)throw Error('Missing rig '+id);const rig=instantiate(tpl),scene=new THREE.Scene();scene.background=new THREE.Color(0x273443);scene.add(new THREE.HemisphereLight(0xffffff,0x596271,2),rig.group);const light=new THREE.DirectionalLight(0xffffff,2);light.position.set(2,4,5);scene.add(light);
for(let i=0;i<40;i++)rig.update(1/30,{});scene.updateMatrixWorld(true);const hand=rig.hand.getWorldPosition(new THREE.Vector3());
const camera=new THREE.PerspectiveCamera(32,1,.01,100);camera.position.copy(hand).add(new THREE.Vector3(.12,.08,.72));camera.lookAt(hand);
const renderer=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});renderer.setSize(500,500);document.body.appendChild(renderer.domElement);renderer.render(scene,camera);window.ready=true;
</script></body></html>`;
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{for(const cls of ['warrior','archer','rogue','mage'])for(const open of [0,1]){
 const page=await browser.newPage({viewport:{width:500,height:500}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route('http://g.local/**',async r=>{const p=decodeURIComponent(new URL(r.request().url()).pathname);if(p==='/preview')return r.fulfill({status:200,contentType:'text/html',body:html});const rel=p.startsWith('/models/')?'assets'+p:p,f=path.resolve(repo,rel.replace(/^\/+/,''));if(!f.startsWith(repo+path.sep)||!fs.existsSync(f))return r.fulfill({status:404,body:''});return r.fulfill({path:f});});
 await page.goto('http://g.local/preview?class='+cls+'&open='+open);await page.waitForFunction(()=>window.ready,null,{timeout:90000});await page.screenshot({path:path.join(out,cls+(open?'-open':'-closed')+'.png')});assert.deepEqual(errors,[]);console.log(cls,open,'captured');await page.close();
}}finally{await browser.close();}
