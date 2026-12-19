// Stub every HTTP request. No platform logins, real saves or external pages.
import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
const root=path.resolve('dist');
const server='https://play.stunnedgames.net', site='https://afterwish.stunnedgames.net';
const browser=await chromium.launch({
  executablePath:process.env.CHROME_PATH || (process.platform==='win32'?'C:/Program Files/Google/Chrome/Application/chrome.exe':undefined)
});
try {
  const context=await browser.newContext();
  const page=await context.newPage();
  let linked=false, signed=false;
  const account=()=>({ name:'Mira',google:true,steam:linked,chars:{},wallet:{gold:100,tickets:0} });
  await context.route('**/*',async r=>{
    const req=r.request(), url=new URL(req.url()), p=url.pathname;
    if (url.origin===site) {
      const f=path.resolve(root,'.'+(p==='/'?'/index.html':p));
      return f.startsWith(root+path.sep)&&fs.existsSync(f)?r.fulfill({path:f}):r.abort();
    }
    if (url.origin!==server) return r.abort();
    const json=data=>r.fulfill({json:data,headers:{'access-control-allow-origin':site}});
    if(p==='/auth/config')return json({steam:true,discord:true});
    if(p==='/auth/resume')return json({session:'web',account:account()});
    if(p==='/auth/status')return json({ok:true});
    if(p==='/account')return json({account:account()});
    if(p==='/auth/logout')return json({ok:true});
    if(p==='/auth/steam/begin')return json({state:'test',url:server+'/auth/steam/callback'});
    if(p==='/auth/steam/callback')return r.fulfill({contentType:'text/html',body:`<script>
      opener.postMessage({provider:'steam',afterwish:'auth',ok:true,state:'test',ticket:'one'},'${site}');
      setTimeout(()=>close(),150);</script>`});
    if(p==='/auth/steam/finish'){
      assert.deepEqual(req.postDataJSON(),{ticket:'one',state:'test'});
      if(req.headers().authorization==='Bearer web'){
        linked=true;
        return json({linked:true});
      }
      signed=true;
      return json({session:'desktop'});
    }
    return r.abort();
  });
  await page.addInitScript(({server})=>{
    localStorage.setItem('stunned-arena-settings-v1',JSON.stringify({muted:true,graphics:'lowest',openingSeen:true,sizesTold:true}));
    localStorage.setItem('stunned-online-v1',JSON.stringify({[server]:'web'}));
  },{server});
  page.on('pageerror',e=>console.log(e.message.slice(0,120)));
  await page.goto(site);
  await page.locator('#btn-link-steam').click();
  await page.waitForFunction(()=>document.querySelector('#btn-link-steam').textContent==='Unlink Steam');
  assert.ok(linked);
  await page.locator('#btn-acct-out').click();
  await page.locator('#btn-acct-steam').click();
  await page.waitForFunction(()=>localStorage.getItem('stunned-online-v1').includes('desktop'));
  assert.ok(signed);
  console.log('Steam account link, sign-out and return sign-in passed.');
} finally {await browser.close()}
