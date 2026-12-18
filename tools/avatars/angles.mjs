// Capture the six cuts from the front, side and back in the actual character editor.
import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve('dist'), errors = [];
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || (process.platform === 'win32' ? 'C:/Program Files/Google/Chrome/Application/chrome.exe' : undefined),
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
});
const page = await browser.newPage({ viewport: { width: 1366, height: 768 }, reducedMotion: 'reduce' });
page.on('pageerror', e => { errors.push(e.message); console.log(e.message); });
page.on('console', m => { if (m.type() === 'error' && /shader|WebGL/i.test(m.text())) errors.push(m.text()); });
await page.route('**/*', r => {
  const url = new URL(r.request().url()), f = path.resolve(root, '.' + decodeURIComponent(url.pathname));
  if (url.hostname !== 'g.local' || !f.startsWith(root + path.sep) || !fs.existsSync(f)) return r.abort();
  return r.fulfill({ path: f });
});
const click = selector => page.locator(selector).click();
try {
  await page.addInitScript(() => localStorage.setItem('stunned-arena-settings-v1', JSON.stringify({ graphics: 'lowest', muted: true, openingSeen: true, sizesTold: true })));
  await page.goto('http://g.local/index.html');
  await page.waitForFunction(() => window.game);
  await page.evaluate(() => game.panel('charmake'));
  await click('[data-spec="berserker"].cm-thumb');

  await click('.cm-make');
  await click('[data-tab="2"]');
  await page.waitForFunction(()=>game.stage.sculpted>0,null,{timeout:90000});
  fs.mkdirSync('out/avatar',{recursive:true});
  for(const body of ['f','m']){
    await click('[data-tab="1"]');await click('[data-part="body"][data-value="'+body+'"]');
    await click('[data-tab="2"]');
    const sheet=await page.evaluate(async()=>{
      const stage=document.querySelector('.wd-stage'), source=stage.querySelector('canvas');
      const c=document.createElement('canvas');c.width=1500;c.height=970;
      const ctx=c.getContext('2d');
      const wait=()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
      for(let col=0;col<6;col++){
        document.querySelector('[data-part="style"][data-value="'+(col+1)+'"]').click();
        for(let row=0;row<3;row++){
          stage.dispatchEvent(new KeyboardEvent('keydown',{key:'Home'}));
          for(let n=0;n<row*4;n++)stage.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowRight'}));
          await wait();
          const x=col*250,y=row*310;
          const bg=ctx.createRadialGradient(x+125,y+150,30,x+125,y+150,230);
          bg.addColorStop(0,'#455a75');bg.addColorStop(1,'#131c2c');
          ctx.fillStyle=bg;ctx.fillRect(x,y,250,310);
          ctx.drawImage(source,source.width*.08,0,source.width*.84,source.height,x,y,250,310);
        }
        ctx.fillStyle='#111827';ctx.fillRect(col*250,930,250,40);
        ctx.font='17px Georgia';ctx.fillStyle='#f7db9d';ctx.textAlign='center';ctx.fillText(document.querySelector('[data-part="style"][data-value="'+(col+1)+'"]').textContent,col*250+125,956);
      }
      return c.toDataURL().split(',')[1];
    });
    fs.writeFileSync('out/avatar/cuts-'+body+'.png',Buffer.from(sheet,'base64'));
  }
  assert.deepEqual(errors,[]);
} finally { await browser.close(); }