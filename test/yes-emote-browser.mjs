import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
const root=path.resolve('.'),out=path.resolve(process.argv[2] || 'yes-emote-captures');fs.mkdirSync(out,{recursive:true});
const html=`<!doctype html><html><head><meta charset="utf-8"><style>body{margin:0;background:#202832}canvas{display:block}</style><script type="importmap">{"imports":{"three":"/node_modules/three/build/three.module.js","three/":"/node_modules/three/"}}</script></head><body><script type="module">
import * as THREE from 'three';import {loadRigged,instantiate,unpackGate} from '/src/render/rigged.js';unpackGate.rush=true;
const renderer=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});renderer.setSize(250,250);const scene=new THREE.Scene();scene.background=new THREE.Color(0x273443);scene.add(new THREE.HemisphereLight(0xffffff,0x596271,2));const light=new THREE.DirectionalLight(0xffffff,2);light.position.set(2,4,5);scene.add(light);
const camera=new THREE.PerspectiveCamera(32,1,.01,1000);
window.capture=async id=>{
 const tpl=await loadRigged('hero_'+id);if(!tpl)throw Error('Missing '+id);const rig=instantiate(tpl);scene.add(rig.group);
 const canvas=document.createElement('canvas');canvas.width=750;canvas.height=540;const ctx=canvas.getContext('2d');ctx.fillStyle='#121a27';ctx.fillRect(0,0,750,540);ctx.fillStyle='white';ctx.font='16px sans-serif';ctx.fillText(id+' — Yes emote: 0.4 / 0.9 / 1.4 seconds',5,17);ctx.fillText('front',5,36);ctx.fillText('top-down',5,286);
 for(let i=0;i<12;i++)rig.update(1/30,{});
 for(let f=0;f<42;f++) {rig.update(1/30,{emote:'posed:nod'});if([11,26,41].includes(f)){
  const x=[11,26,41].indexOf(f)*250;
  camera.position.set(0,2.1,4.5);camera.lookAt(0,1,0);renderer.render(scene,camera);ctx.drawImage(renderer.domElement,x,40);
  camera.position.set(0,7,4.7);camera.lookAt(0,1,0);renderer.render(scene,camera);ctx.drawImage(renderer.domElement,x,290);
 }}scene.remove(rig.group);document.body.replaceChildren(canvas);return true;
};</script></body></html>`;
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try {const page=await browser.newPage({viewport:{width:750,height:540}}),errors=[];page.on('pageerror',e=>errors.push(e.message));await page.route('http://g.local/**',async r=>{const p=decodeURIComponent(new URL(r.request().url()).pathname);if(p==='/preview')return r.fulfill({status:200,contentType:'text/html',body:html});const rel=p.startsWith('/models/')?'assets'+p:p,f=path.resolve(root,rel.replace(/^\/+/,''));if(!f.startsWith(root+path.sep)||!fs.existsSync(f))return r.fulfill({status:404,body:''});return r.fulfill({path:f});});await page.goto('http://g.local/preview');await page.waitForFunction(()=>window.capture,null,{timeout:90000});
 for(const id of ['warrior','archer','rogue','mage','spec_bulwark','spec_windrunner','spec_assassin','spec_pyromancer']) {assert.equal(await page.evaluate(i=>capture(i),id),true);await page.locator('canvas').screenshot({path:path.join(out,id+'.png')});console.log(id+' captured');}assert.deepEqual(errors,[]);
}finally{await browser.close();}
