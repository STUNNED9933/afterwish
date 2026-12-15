// Partial first-hour review: offline title, character creation and opening, one class per clean profile.
import { chromium } from 'playwright';
import path from 'node:path';
import fs from 'node:fs';
const root=path.resolve('dist');
const out=path.resolve(process.argv[2] || 'review-captures'); fs.mkdirSync(out,{recursive:true});
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
for (const [cls,spec] of [['warrior','berserker'],['archer','sharpshooter'],['rogue','assassin'],['mage','pyromancer']].filter(([c])=>!process.argv[3]||process.argv[3]===c)) {
 const ctx=await browser.newContext({viewport:{width:1366,height:768}}); const page=await ctx.newPage();
 page.on('pageerror',e=>console.log('ERROR',cls,e.message));
 await page.route('http://g.local/**',async r=>{
   const p=decodeURIComponent(new URL(r.request().url()).pathname).replace(/^\/+/, '')||'index.html';
   const f=path.resolve(root,p); if(!f.startsWith(root+path.sep)||!fs.existsSync(f)) return r.fulfill({status:404,body:''});
   return r.fulfill({path:f});
 });
 await page.addInitScript(()=>localStorage.setItem('stunned-arena-settings-v1',JSON.stringify({graphics:'low',volume:0,muted:true,viewSouthTold:true,sizesTold:true})));
 try {
   // Automation intentionally suppresses the opening unless ?opening is present.
   await page.goto('http://g.local/index.html?opening'); await page.waitForTimeout(4000);
   await page.screenshot({path:path.join(out,cls+'-title.png')});
   await page.locator('#btn-explore').click(); await page.waitForTimeout(800);
   await page.locator(`#charmake .cm-thumb[data-spec="${spec}"]`).click();
   await page.screenshot({path:path.join(out,cls+'-create.png')});
   await page.locator('#charmake .cm-make').click();
   await page.locator('#charmake .cm-name input').fill('Tester');
   await page.locator('#charmake .cm-ok').click(); await page.waitForTimeout(4000);
   const mode=await page.evaluate(()=>game.mode);
   console.log(cls,'after create',mode);
   if(mode==='chars') { await page.screenshot({path:path.join(out,cls+'-select.png')}); await page.locator('#chars .ch-start').click(); }
   await page.waitForFunction(()=>!game.scene.state().load,null,{timeout:90000}); await page.waitForTimeout(1500);
   await page.screenshot({path:path.join(out,cls+'-opening.png')});
   console.log(cls,'after start',JSON.stringify(await page.evaluate(()=>({mode:game.mode,opening:game.opening.active,scene:game.scene.state()}))));
   if(await page.evaluate(()=>game.opening.active)) {
     for(let i=1;i<=5;i++) { await page.keyboard.press('Space'); await page.waitForTimeout(900); await page.screenshot({path:path.join(out,`${cls}-opening-${i}.png`)}); }
     console.log(cls,'opening step',await page.evaluate(()=>game.opening.step));
   }
 } catch(e) {console.log('FAILED',cls,e.message);}
 await ctx.close();
}
await browser.close();
