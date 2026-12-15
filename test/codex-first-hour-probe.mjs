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
     console.log(cls,'yard',JSON.stringify(await page.evaluate(()=>({player:{x:game.world.player.x,z:game.world.player.z},npcs:game.world.map.obstacles.filter(o=>o.kind==='npc').map(o=>({id:o.id,x:o.x,z:o.z}))}))));
     for(let j=0;j<5 && await page.evaluate(()=>game.opening.step==='follow');j++) {
       const target=await page.evaluate(()=>{
         const p=game.world.player,b=game.world.map.obstacles.find(o=>o.kind==='npc'&&o.id==='bram');
         const dx=b.x-p.x,dz=b.z-p.z,k=Math.min(1,7/Math.hypot(dx,dz));
         return game.renderer.project(p.x+dx*k,0,p.z+dz*k);
       });
       await page.mouse.click(Math.max(80,Math.min(1000,target.x)),Math.max(100,Math.min(600,target.y)),{button:'right'});
       await page.waitForTimeout(5000);
       console.log(cls,'walk',j,await page.evaluate(()=>game.opening.step));
     }
     await page.screenshot({path:path.join(out,`${cls}-opening-after-walk.png`)});
     if(await page.evaluate(()=>game.opening.step==='gift')) {
       await page.keyboard.press('Tab'); await page.waitForTimeout(1200);
       await page.screenshot({path:path.join(out,`${cls}-opening-inventory.png`)});
       console.log(cls,'gift inventory',await page.evaluate(()=>({mode:game.mode,text:document.body.innerText.includes("Bram's")})));
       await page.locator('#bag .cell.filled').first().click(); await page.waitForTimeout(600);
       await page.keyboard.press('Tab'); await page.waitForTimeout(2000);
       console.log(cls,'after equip',await page.evaluate(()=>game.opening.step));
       await page.screenshot({path:path.join(out,`${cls}-opening-after-equip.png`)});
       if(await page.evaluate(()=>game.opening.step==='parry')) {
         for(let j=0;j<5;j++) {
           const t=await page.evaluate(()=>{const p=game.world.player,e=game.world.enemies.find(e=>e.type==='spar'&&!e.dead); if(!e)return null; const dx=e.x-p.x,dz=e.z-p.z,d=Math.hypot(dx,dz),k=Math.max(0,Math.min(1,(d-2)/d));return {dist:d,...game.renderer.project(p.x+dx*k,0,p.z+dz*k)};});
           if(!t||t.dist<3)break;
           await page.mouse.click(Math.max(80,Math.min(1000,t.x)),Math.max(100,Math.min(600,t.y)),{button:'right'}); await page.waitForTimeout(4000);
         }
         await page.screenshot({path:path.join(out,`${cls}-opening-parry.png`)});
         for(let j=0;j<3 && await page.evaluate(()=>game.opening.step==='parry');j++) {
           try { await page.waitForFunction(()=>{const e=game.world.enemies.find(e=>e.type==='spar'&&!e.dead);return e&&e.state==='windup'&&e.t>=e.dur-0.18;},null,{timeout:18000}); await page.keyboard.press('Space'); await page.waitForTimeout(1000); } catch(e) {console.log(cls,'parry wait',e.message);break;}
         }
         console.log(cls,'after parry attempts',await page.evaluate(()=>game.opening.step));
         await page.screenshot({path:path.join(out,`${cls}-opening-after-parry.png`)});
         for(let j=0;j<3 && await page.evaluate(()=>game.opening.step==='dodge');j++) {
           try {
             await page.waitForFunction(()=>{const e=game.world.enemies.find(e=>e.type==='spar'&&!e.dead);return game.opening.step!=='dodge'||(e&&e.state==='windup'&&e.atk&&!e.atk.parryable);},null,{timeout:20000});
             if(await page.evaluate(()=>game.opening.step!=='dodge')) break;
             const t=await page.evaluate(()=>{const p=game.world.player,e=game.world.enemies.find(e=>e.type==='spar'&&!e.dead),dx=p.x-e.x,dz=p.z-e.z,d=Math.hypot(dx,dz)||1;return game.renderer.project(p.x+6*dx/d,0,p.z+6*dz/d);});
             await page.mouse.click(Math.max(80,Math.min(1000,t.x)),Math.max(100,Math.min(600,t.y)),{button:'right'}); await page.waitForTimeout(6000);
           } catch(e) {console.log(cls,'dodge wait',e.message);break;}
         }
         console.log(cls,'after dodge attempts',await page.evaluate(()=>game.opening.step));
         await page.screenshot({path:path.join(out,`${cls}-opening-after-dodge.png`)});
         try {
           await page.waitForFunction(()=>game.opening.step==='husk',null,{timeout:60000});
           await page.waitForFunction(()=>game.world.enemies.some(e=>e.opening&&!e.dead),null,{timeout:60000});
           await page.screenshot({path:path.join(out,`${cls}-opening-husk.png`)});
           for(let j=0;j<8 && await page.evaluate(()=>game.opening.step==='husk');j++) {
             const t=await page.evaluate(()=>{const e=game.world.enemies.find(e=>e.opening&&!e.dead);return e?game.renderer.project(e.x,0,e.z):null;});
             if(t) {await page.mouse.click(Math.max(80,Math.min(1200,t.x)),Math.max(100,Math.min(600,t.y)),{button:'right'}); await page.keyboard.press('q');}
             await page.waitForTimeout(3000);
           }
           console.log(cls,'after fighting',await page.evaluate(()=>game.opening.step));
           await page.screenshot({path:path.join(out,`${cls}-opening-after-fight.png`)});
         } catch(e) {console.log(cls,'husk wait',e.message);}
       }
     }
   }
 } catch(e) {console.log('FAILED',cls,e.message);}
 await ctx.close();
}
await browser.close();
