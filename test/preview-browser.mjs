// Exercise the local HTTP launcher and its startup failure screen in fresh profiles.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { chromium } from 'playwright';

const win = process.platform==='win32';
const url = 'http://127.0.0.1:8176/';
const server = spawn(win ? 'python' : 'python3',['-I','scripts/preview.py','--no-browser'],{windowsHide:true});
try {
  await new Promise((resolve,reject)=>{
    const t=setTimeout(()=>reject(Error('Preview did not start')),12000);
    server.on('error',reject);
    server.stderr.on('data',data=>console.error(data.toString().slice(0,200)));
    server.on('exit',code=>{ clearTimeout(t);reject(Error('Preview exited '+code)); });
    server.stdout.on('data',data=>{ if (data.toString().includes(url)) { clearTimeout(t);resolve(); } });
  });
  for (const mode of ['normal','no-webgl','missing-script']) {
    const b=await chromium.launch({
      executablePath:process.env.CHROME_PATH || (win?'C:/Program Files/Google/Chrome/Application/chrome.exe':undefined),
      args:mode==='no-webgl' ? ['--disable-webgl'] : [],
    });
    try {
      const p=await b.newPage();
      await p.route('**/*',r=>{
        const target=r.request().url();
        if (!target.startsWith(url) || (mode==='missing-script' && new URL(target).pathname==='/game.js')) return r.abort();
        return r.continue();
      });
      await p.goto(url,{waitUntil:'domcontentloaded'});
      if (mode==='normal') {
        await p.waitForFunction(()=>window.game?.scene && !game.scene.state().load,null,{timeout:45000});
        assert.equal(await p.evaluate(()=>game.mode),'title');
      } else {
        const alert=p.locator('#boot [role="alert"]');
        assert.match(await alert.innerText({timeout:15000}),mode==='no-webgl'?/WebGL 2/:/files did not load/);
        assert.equal(await alert.getByRole('button',{name:'Retry'}).isVisible(),true);
      }
      console.log('Chrome passed:', mode);
    } finally { await b.close(); }
  }
} finally { server.kill(); }
