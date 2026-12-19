// Contact sheets use the game's rig and pose code on disposable model instances.
import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
const root=path.resolve('.'), out=path.resolve(process.argv[2] || 'animation-audit-captures');
fs.mkdirSync(out,{recursive:true});
const html=`<!doctype html><html><head><meta charset="utf-8"><style>html,body{margin:0;background:#161f2c;color:white;font:16px sans-serif}canvas{display:block}</style>
<script type="importmap">{"imports":{"three":"/node_modules/three/build/three.module.js","three/":"/node_modules/three/"}}</script></head><body><script type="module">
import * as THREE from 'three';
import {loadRigged,instantiate,fidgetsOf,unpackGate} from '/src/render/rigged.js';
import {EMOTES} from '/src/sim/emotes.js';
import {STANCES} from '/src/render/charstage.js';
unpackGate.rush=true;
const renderer=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});renderer.setSize(200,220);renderer.setPixelRatio(1);
const scene=new THREE.Scene();scene.background=new THREE.Color(0x273443);scene.add(new THREE.HemisphereLight(0xffffff,0x50586a,2));
const light=new THREE.DirectionalLight(0xffffff,2);light.position.set(2,4,5);scene.add(light);
const camera=new THREE.PerspectiveCamera(32,200/220,.01,1000);camera.position.set(0,2.1,4.5);camera.lookAt(0,1,0);
window.audit=async(id,cls)=>{
 const tpl=await loadRigged(id); if(!tpl)throw Error('Could not load '+id);
 const items=[{label:'idle',s:{}},{label:'run',s:{moving:true,speed:6}},{label:'select '+STANCES[cls].clip,s:{emote:STANCES[cls].clip,armed:STANCES[cls].armed}},
  ...fidgetsOf(tpl.spec).map(f=>({label:'fidget '+f.clip,s:{emote:f.clip}})),
  {label:'attack 1',s:{attackStart:true,attackDur:.4}},{label:'attack 2',s:{attackStart:true,attackDur:.4},second:true},
  ...EMOTES.map(e=>({label:'emote '+e.id,s:{emote:e.clip}}))];
 const sheet=document.createElement('canvas');sheet.width=650;sheet.height=items.length*244+40;const ctx=sheet.getContext('2d');
 ctx.fillStyle='#161f2c';ctx.fillRect(0,0,sheet.width,sheet.height);ctx.fillStyle='white';ctx.font='16px sans-serif';ctx.fillText(id+' — 0.4, 0.9, 1.4 seconds',8,24);
 const missing=[];
 for(let row=0;row<items.length;row++){
  const item=items[row], rig=instantiate(tpl); scene.add(rig.group);
  const y=40+row*244;ctx.fillStyle='white';ctx.fillText(item.label,8,y+16);
  if(item.s.emote && !item.s.emote.startsWith('posed:') && !rig.hasClip(item.s.emote))missing.push(item.label);
  for(let i=0;i<12;i++)rig.update(1/30,{moving:false});
  if(item.second){rig.update(1/30,{attackStart:true,attackDur:.4});for(let i=0;i<20;i++)rig.update(1/30,{});}
  for(let frame=0;frame<42;frame++){
   const state={...item.s}; if(frame>0)delete state.attackStart;
   rig.update(1/30,state);
   if([11,26,41].includes(frame)){renderer.render(scene,camera);ctx.drawImage(renderer.domElement,8+[11,26,41].indexOf(frame)*210,y+20);}
  }
  scene.remove(rig.group);
 }
 document.body.replaceChildren(sheet);window.auditMissing=missing;return {rows:items.length,missing};
};
</script></body></html>`;
const models=[['warrior','warrior'],['archer','archer'],['rogue','rogue'],['mage','mage'],...['berserker','bulwark','samurai'].map(x=>['spec_'+x,'warrior']),...['sharpshooter','windrunner','grovekeeper'].map(x=>['spec_'+x,'archer']),...['assassin','shadowdancer','corsair'].map(x=>['spec_'+x,'rogue']),...['pyromancer','frostbinder','leymage'].map(x=>['spec_'+x,'mage'])];
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{
 const page=await browser.newPage({viewport:{width:650,height:800}});const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route('http://g.local/**',async r=>{
  const p=decodeURIComponent(new URL(r.request().url()).pathname);if(p==='/audit')return r.fulfill({status:200,contentType:'text/html',body:html});
  const rel=p.startsWith('/models/')?'assets'+p:p;const f=path.resolve(root,rel.replace(/^\/+/,''));
  if(!f.startsWith(root+path.sep)||!fs.existsSync(f))return r.fulfill({status:404,body:''});return r.fulfill({path:f});
 });
 await page.goto('http://g.local/audit');await page.waitForFunction(()=>window.audit,null,{timeout:90000});
 const report={};
 for(const [id,cls] of models){
  try{report[id]=await page.evaluate(([i,c])=>window.audit('hero_'+i,c),[id,cls]);await page.locator('canvas').screenshot({path:path.join(out,id+'.png'),timeout:90000});console.log(id,JSON.stringify(report[id]));}
  catch(e){report[id]={error:e.message};console.log(id,'FAILED',e.message);}
 }
 report.pageErrors=errors;fs.writeFileSync(path.join(out,'manifest.json'),JSON.stringify(report,null,2));
 assert.deepEqual(errors,[], 'browser must not report uncaught errors');
 for(const [id] of models) {
  assert.ok(!report[id].error, id+' should load');
  assert.ok(!report[id].missing.includes('emote dance'), id+' must have the first dance before instantiation');
 }
}finally{await browser.close();}
