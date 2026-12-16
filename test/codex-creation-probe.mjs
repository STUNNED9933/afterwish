import { chromium } from 'playwright';
import path from 'node:path';
import fs from 'node:fs';
const root=path.resolve('dist'),out=path.resolve(process.argv[2]||'creation-captures');fs.mkdirSync(out,{recursive:true});
let failures=0;
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
for(const width of [1366,1920]) {
 const height=width===1366?768:1080,ctx=await browser.newContext({viewport:{width,height}}),page=await ctx.newPage();
 await page.route('http://g.local/**',async r=>{const p=decodeURIComponent(new URL(r.request().url()).pathname).replace(/^\/+/, '')||'index.html';const f=path.resolve(root,p);if(!f.startsWith(root+path.sep)||!fs.existsSync(f))return r.fulfill({status:404,body:''});return r.fulfill({path:f});});
 await page.addInitScript(()=>localStorage.setItem('stunned-arena-settings-v1',JSON.stringify({graphics:'low',muted:true,openingSeen:true})));
 try {await page.goto('http://g.local/index.html');await page.waitForTimeout(4000);await page.locator('#btn-explore').click();await page.waitForTimeout(1200);
 await page.screenshot({path:path.join(out,`creation-${width}.png`)});
 const problems=await page.locator('.cm-thumb b').evaluateAll(els=>els.map(e=>{const r=document.createRange();r.selectNodeContents(e);return {text:e.textContent,scroll:e.scrollWidth,width:e.clientWidth,lines:r.getClientRects().length};}).filter(e=>e.scroll>e.width||e.lines>1));
 console.log(width,JSON.stringify(problems)); if(problems.length)failures++;
 }catch(e){console.log('FAIL',width,e.message);failures++;}await ctx.close();
}
await browser.close();
if(failures)process.exitCode=1;
