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
  for(let i=0;i<6;i++){
    await click('[data-preset="'+i+'"]');await wait();await wait();
    const file='assets/portraits/avatar-'+i+'.webp';
    const shot=await page.screenshot({clip:{x:box.x+55,y:box.y+2,width:box.width-110,height:box.height-48}});
    const b64=await page.evaluate(async png=>{
      const img=new Image();img.src='data:image/png;base64,'+png;await img.decode();
      const canvas=document.createElement('canvas');canvas.width=256;canvas.height=312;
      canvas.getContext('2d').drawImage(img,0,0,256,312);
      return canvas.toDataURL('image/webp',.94).split(',')[1];
    },shot.toString('base64'));
    fs.writeFileSync(file,Buffer.from(b64,'base64'));
  }
  if (errors.length) throw Error(errors[0]);
} finally {await browser.close()}
