// Render the preset cards from the built game in an isolated offline profile.
import { chromium } from 'playwright';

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

const ready = () => page.waitForFunction(() => game.stage.sculpted > 0, null, { timeout: 90000 });
const click = selector => page.locator(selector).click();
try {
  await page.addInitScript(() => localStorage.setItem('stunned-arena-settings-v1', JSON.stringify({ graphics: 'lowest', muted: true, openingSeen: true, sizesTold: true })));
  await page.goto('http://g.local/index.html');
  await page.waitForFunction(() => window.game);
  await page.evaluate(() => game.panel('charmake'));
  await click('[data-spec="berserker"].cm-thumb');

  await click('.cm-make');await ready();
  const wait=()=>page.evaluate(()=>new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(()=>ok()))));

  await click('[data-zoom]');
  const box=await page.locator('.wd-stage').boundingBox();
  // (2.66.0) one picture: the face as the player first sees it, looking out at them
  const take=async(file,w,h,clip)=>{
    await page.waitForTimeout(900);
    const shot=await page.screenshot({clip});
    const b64=await page.evaluate(async ([png,w,h])=>{
      const img=new Image();img.src='data:image/png;base64,'+png;await img.decode();
      const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
      canvas.getContext('2d').drawImage(img,0,0,w,h);
      return canvas.toDataURL('image/webp',.94).split(',')[1];
    },[shot.toString('base64'),w,h]);
    fs.writeFileSync(file,Buffer.from(b64,'base64'));
  };
  await page.waitForTimeout(1500);
  const wide=(box.height-48)*256/312, clip={x:box.x+(box.width-wide)/2,y:box.y+6,width:wide,height:box.height-48};
  for(let i=0;i<8;i++){ if(process.env.ONLY&&!process.env.ONLY.split(',').includes('p'+i)) continue; await click('[data-preset="'+i+'"]'); await wait(); await take('assets/portraits/avatar-'+i+'.webp',256,312,clip); }
  // the heads, each on its own body
  const hw=(box.height-60)*252/300, hc={x:box.x+(box.width-hw)/2,y:box.y+8,width:hw,height:box.height-60};
  for(const [body,preset] of [['f',4],['m',3]]){
    await click('[data-tab="0"]'); await click('[data-preset="'+preset+'"]'); await click('[data-tab="1"]'); await click('[data-part="body"][data-value="'+body+'"]'); await click('[data-tab="2"]');
    for(let n=1;n<=13;n++){ if(process.env.ONLY&&!process.env.ONLY.split(',').includes(body+n)) continue; await page.evaluate(n=>document.querySelector('[data-part="style"][data-value="'+n+'"]').click(),n); await page.waitForTimeout(1500); await take('assets/portraits/head-'+body+n+'.webp',252,300,hc); }
  }
  if (errors.length) throw Error(errors[0]);
} finally {await browser.close()}
