// Browser smoke checks for the opt-in system tutorials. Uses a disposable offline profile.
import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import path from 'node:path';
import fs from 'node:fs';
const root=path.resolve('dist');
const localChrome='C:/Program Files/Google/Chrome/Application/chrome.exe';
const executablePath=process.env.AFTERWISH_CHROME_PATH||(fs.existsSync(localChrome)?localChrome:undefined);
const browser=await chromium.launch({executablePath,headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try {
 const page=await browser.newPage({viewport:{width:1366,height:768}}), errors=[]; page.on('pageerror',e=>errors.push(e.message));
 const lit=async (id,target)=>{await page.waitForFunction(({id,target})=>{const h=document.querySelector('#tutor .tu-hole'),e=document.querySelector(target);if(game.tutor.active!==id||!h||h.classList.contains('none')||!e)return false;const a=h.getBoundingClientRect(),b=e.getBoundingClientRect();return b.width>0&&b.height>0&&a.left<=b.left&&a.right>=b.right&&a.top<=b.top&&a.bottom>=b.bottom;},{id,target},{timeout:30000});};
 await page.route('http://g.local/**',async r=>{const p=decodeURIComponent(new URL(r.request().url()).pathname).replace(/^\/+/, '')||'index.html',f=path.resolve(root,p);if(!f.startsWith(root+path.sep)||!fs.existsSync(f))return r.fulfill({status:404,body:''});return r.fulfill({path:f});});
 await page.addInitScript(()=>{localStorage.setItem('stunned-arena-settings-v1',JSON.stringify({graphics:'lowest',muted:true,openingSeen:true,sizesTold:true}));localStorage.setItem('stunned-arena-save-v1',JSON.stringify({v:2,level:120,cls:'warrior',name:'Ari',key:'warrior'}));});
 await page.goto('http://g.local/index.html');await page.waitForTimeout(4000);await page.locator('#btn-explore').click();await page.waitForTimeout(1000);await page.locator('#chars .ch-start').click();await page.waitForFunction(()=>!game.scene.state().load,null,{timeout:90000});
 assert.equal(await page.evaluate(()=>game.CONFIG.SYSTEM_TUTORIALS),true,'(16 Dec) the guides are on: Ko Ko wants every system guided');
 await page.evaluate(()=>{game.CONFIG.SYSTEM_TUTORIALS=false;}); // (switched off here, to check the switch works)
 await page.evaluate(()=>game.panel('talents'));await page.locator('.ms-links').click();await page.waitForTimeout(500);
 assert.equal(await page.evaluate(()=>game.tutor.active),null,'disabled flag does not start links');await page.locator('#links-pop .mp-close').click();
 await page.evaluate(()=>{game.CONFIG.SYSTEM_TUTORIALS=true;});await page.locator('.ms-links').click();await lit('links','#links-pop .ln-slots');
 await page.locator('#tutor .tu-next').click();await lit('links','#links-pop .ln-rows');await page.locator('#tutor .tu-skip').click();await page.waitForTimeout(500);assert.equal(await page.evaluate(()=>game.tutor.active),null,'skip closes links guide');
 assert.ok(await page.evaluate(()=>JSON.parse(localStorage.getItem('stunned-arena-settings-v1')).tutSeen.includes('links')),'skip is remembered');await page.locator('#links-pop .mp-close').click();
 await page.locator('.ms-links').click();await page.waitForTimeout(400);assert.equal(await page.evaluate(()=>game.tutor.active),null,'seen guide is not shown again');await page.locator('#links-pop .mp-close').click();
 await page.evaluate(()=>{game.world.player.sig={caelum:{lv:1,xp:0}};});await page.locator('#talents-views [data-view="char"]').click();await lit('sigils','#ap-panel .sg-win .st-top');await page.locator('#tutor .tu-next').click();await lit('sigils','#ap-panel .sg-rows');await page.locator('#tutor .tu-skip').click();
 await page.locator('.st-hyper').click();await lit('hyper','#hyper-pop .hy-pts');await page.locator('#tutor .tu-next').click();await lit('hyper','#hyper-pop .hy-rows');await page.locator('#tutor .tu-skip').click();await page.locator('#hyper-pop .mp-close').click();
 await page.evaluate(()=>game.panel('play'));await page.evaluate(()=>{const p=game.world.player;p.equipped.weapon.rarity=2;p.equipped.weapon.rv=5;p.equipped.weapon.starter=false;});await page.locator('#btn-gear').click();
 await page.locator('#tab-pot').click();await lit('cubes','#potentials .pt-cubes');await page.locator('#tutor .tu-next').click();await lit('cubes','#potentials .pt-rows');await page.locator('#tutor .tu-skip').click();
 await page.locator('#tab-gear').click();await page.locator('#equipped .ench-btn').first().click();await lit('flames','#inventory .fl-panel .fl-lines');await page.locator('#tutor .tu-next').click();await lit('flames','#inventory .fl-panel .fl-btns');await page.locator('#tutor .tu-skip').click();
 // Select a second offline character in the same browser: a skipped guide should stay seen.
 await page.evaluate(()=>{localStorage.setItem('stunned-arena-save-v1-mage',JSON.stringify({v:2,level:120,cls:'mage',name:'Bea',key:'mage'}));game.panel('title');});
 await page.locator('#btn-explore-offline').evaluate(el=>el.click());
 await page.locator('#chars [data-key="mage"]').click();await page.locator('#chars .ch-start').click();
 await page.waitForFunction(()=>game.world && game.world.cls==='mage' && !game.scene.state().load,null,{timeout:90000});
 await page.evaluate(()=>{game.CONFIG.SYSTEM_TUTORIALS=true;game.panel('talents');});
 await page.locator('#talents-views [data-view="skills"]').click();
 await page.locator('.ms-links').click();await page.waitForTimeout(500);
 assert.equal(await page.evaluate(()=>game.tutor.active),null,'a second character skips the seen links guide');
 assert.deepEqual(errors,[],'no page errors'); console.log('system tutorials: off, triggers, skip/seen and second character passed');
} finally {await browser.close();}
