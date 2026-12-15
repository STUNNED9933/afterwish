import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
const root=path.resolve('.'),out=path.resolve(process.argv[2] || 'kaykit-preview');fs.mkdirSync(out,{recursive:true});
const html=`<!doctype html><html><head><meta charset="utf-8"><style>html,body{margin:0;background:#273443}canvas{display:block}</style>
<script type="importmap">{"imports":{"three":"/node_modules/three/build/three.module.js","three/":"/node_modules/three/"}}</script></head><body><script type="module">
import * as THREE from 'three';
import { loadRigged,instantiate,unpackGate } from '/src/render/rigged.js';
import { CONFIG } from '/src/config.js';
unpackGate.rush=true;
const defaultOff=CONFIG.EXPERIMENTAL_KAYKIT_EMOTES===false; if(!location.search.includes('off=1')) CONFIG.EXPERIMENTAL_KAYKIT_EMOTES=true;
const tpl=await loadRigged('hero_warrior');const names=Object.keys(tpl.clips).filter(n=>n.startsWith('kaykit_'));const renderer=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});renderer.setSize(640,720);document.body.appendChild(renderer.domElement);
const scene=new THREE.Scene();scene.background=new THREE.Color(0x273443);scene.add(new THREE.HemisphereLight(0xffffff,0x50586a,2));const l=new THREE.DirectionalLight(0xffffff,2);l.position.set(2,4,5);scene.add(l);
const camera=new THREE.PerspectiveCamera(32,640/720,.01,1000);camera.position.set(0,2.1,4.5);camera.lookAt(0,1,0);
window.sample={names,defaultOff,show(emote,t,enabled){CONFIG.EXPERIMENTAL_KAYKIT_EMOTES=enabled;const rig=instantiate(tpl);scene.clear();scene.background=new THREE.Color(0x273443);scene.add(new THREE.HemisphereLight(0xffffff,0x50586a,2),l,rig.group);for(let i=0;i<12;i++)rig.update(1/30,{});for(let i=0;i<Math.round(t*30);i++)rig.update(1/30,{emote});renderer.render(scene,camera);return rig.clipName;}};
window.sample.show('posed:wave',1,true);
</script></body></html>`;
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{
 const page=await browser.newPage({viewport:{width:640,height:720}}), errors=[];let sampleRequests=0;page.on('pageerror',e=>errors.push(e.message));
 await page.route('http://g.local/**',async r=>{const p=decodeURIComponent(new URL(r.request().url()).pathname);if(p==='/preview')return r.fulfill({status:200,contentType:'text/html',body:html});if(p.startsWith('/experimental/'))sampleRequests++;const rel=(p.startsWith('/models/')||p.startsWith('/experimental/'))?'assets'+p:p;const f=path.resolve(root,rel.replace(/^\/+/,''));if(!f.startsWith(root+path.sep)||!fs.existsSync(f))return r.fulfill({status:404,body:''});return r.fulfill({path:f});});
 await page.goto('http://g.local/preview?off=1');await page.waitForFunction(()=>window.sample,null,{timeout:90000});
 assert.equal(await page.evaluate(()=>sample.defaultOff),true);assert.deepEqual(await page.evaluate(()=>sample.names),[]);assert.equal(sampleRequests,0,'disabled sample makes no asset request');
 await page.goto('http://g.local/preview');await page.waitForFunction(()=>window.sample,null,{timeout:90000});
 assert.deepEqual(await page.evaluate(()=>sample.names.sort()),['kaykit_Cheering','kaykit_Waving']);
 assert.equal(await page.evaluate(()=>sample.defaultOff),true);
 for(const [name,emote,t,enabled,expected] of [['wave-before','posed:wave',1,false,'idl_Idle_Loop'],['wave-after','posed:wave',1,true,'kaykit_Waving'],['proud-before','posed:proud',1,false,'idl_Idle_Loop'],['cheer-after','posed:proud',1,true,'kaykit_Cheering'],['cheer-06','posed:proud',.6,true,'kaykit_Cheering'],['cheer-16','posed:proud',1.6,true,'kaykit_Cheering']]){
  assert.equal(await page.evaluate(([e,time,on])=>sample.show(e,time,on),[emote,t,enabled]),expected);await page.screenshot({path:path.join(out,name+'.png')});
 }
 assert.deepEqual(errors,[]);console.log('KayKit sample clips retargeted and captured');
}finally{await browser.close();}
