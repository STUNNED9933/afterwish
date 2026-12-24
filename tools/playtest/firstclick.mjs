// (2.39.1) The first visit, pressed with a real mouse: does Play now reach the class page? node tools/playtest/firstclick.mjs (after npm run build)
import { chromium } from 'playwright'; import fs from 'node:fs'; import path from 'node:path';
const root=process.env.DIST||new URL('../../dist',import.meta.url).pathname;
const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
for(const [W,H] of [[2560,1300],[1366,768]]){ const cx=await b.newContext({viewport:{width:W,height:H}}); const page=await cx.newPage(); page.on('pageerror',e=>console.log('PAGEERR',(e.stack||e.message).slice(0,600))); page.on('console',m=>{if(m.type()==='error'&&!/Failed to load|ERR_FAILED/.test(m.text()))console.log('ERR',m.text().slice(0,200));});
await page.route('**/*',r=>{const u=new URL(r.request().url()),f=path.resolve(root,'.'+decodeURIComponent(u.pathname)); if(u.hostname!=='afterwish.stunnedgames.net'||!fs.existsSync(f)) return r.abort(); return r.fulfill({path:f});});
if(process.env.SET) await page.addInitScript((s)=>localStorage.setItem('stunned-arena-settings-v1',s),process.env.SET);
await page.goto('http://afterwish.stunnedgames.net/index.html'); await page.waitForTimeout(7000);
const r=await page.evaluate(()=>{const e=document.getElementById('btn-play-now'),r=e.getBoundingClientRect(); const t=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2); return {vis:!!e.offsetParent,box:[r.left,r.top,r.width,r.height],top:t&&(t.id||t.className||t.tagName),mode:document.body.dataset.mode,x:r.left+r.width/2,y:r.top+r.height/2};}); console.log(W,JSON.stringify(r));
if(r.vis){ await page.mouse.click(r.x,r.y); await page.waitForTimeout(2500); console.log('after',await page.evaluate(()=>[document.body.dataset.mode,document.querySelector('#charmake').className,(document.elementFromPoint(innerWidth/2,innerHeight/2)||{}).id])); } await cx.close(); }
await b.close();
