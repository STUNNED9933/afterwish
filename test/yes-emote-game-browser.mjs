import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import fs from 'node:fs';import path from 'node:path';
const root=path.resolve('dist'),out=path.resolve(process.argv[2]||'game-yes');fs.mkdirSync(out,{recursive:true});
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{
 const page=await browser.newPage({viewport:{width:1366,height:768}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route('http://g.local/**',async r=>{const p=decodeURIComponent(new URL(r.request().url()).pathname).replace(/^\/+/, '')||'index.html',f=path.resolve(root,p);if(!f.startsWith(root+path.sep)||!fs.existsSync(f))return r.fulfill({status:404,body:''});return r.fulfill({path:f});});
 await page.addInitScript(()=>localStorage.setItem('stunned-arena-settings-v1',JSON.stringify({graphics:'lowest',muted:true,openingSeen:true,sizesTold:true})));
 await page.goto('http://g.local/index.html');await page.waitForFunction(()=>window.game,null,{timeout:90000});await page.evaluate(()=>game.panel('charmake'));
 await page.locator('.cm-make').click();await page.locator('.cm-name input').fill('Ari');await page.locator('.cm-ok').click();await page.locator('#chars').waitFor({state:'visible'});await page.locator('#chars .ch-start').click();
 await page.waitForFunction(()=>game.scene.state().mode==='play'&&!game.scene.state().load,null,{timeout:90000});await page.waitForTimeout(2000);
 await page.evaluate(()=>game.world.command({type:'emote',id:'nod'}));await page.waitForFunction(()=>game.world.player.emote?.id==='nod',null,{timeout:30000});
 await page.waitForTimeout(8000);await page.screenshot({path:path.join(out,'yes-game.png')});assert.deepEqual(errors,[]);console.log('game emote',await page.evaluate(()=>({emote:game.world.player.emote,zoom:game.renderer.zoom})));
}finally{await browser.close();}
