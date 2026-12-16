import { chromium } from 'playwright';
import path from 'node:path';
import fs from 'node:fs';

const root = path.resolve('dist');
const out = path.resolve(process.argv[2] || 'help-captures');
fs.mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
for (const width of [1366, 1920]) {
  const height = width === 1366 ? 768 : 1080;
  const ctx = await browser.newContext({ viewport: { width, height } });
  const page = await ctx.newPage();
  await page.route('http://g.local/**', async r => {
    const p = decodeURIComponent(new URL(r.request().url()).pathname).replace(/^\/+/, '') || 'index.html';
    const f = path.resolve(root, p);
    if (!f.startsWith(root + path.sep) || !fs.existsSync(f)) return r.fulfill({ status: 404, body: '' });
    return r.fulfill({ path: f });
  });
  await page.addInitScript(() => {
    localStorage.setItem('stunned-arena-settings-v1', JSON.stringify({ graphics: 'low', muted: true, openingSeen: true }));
    localStorage.setItem('stunned-arena-save-v1', JSON.stringify({ v: 2, level: 5, cls: 'warrior', name: 'Ari', key: 'warrior' }));
  });
  try {
    await page.goto('http://g.local/index.html');
    await page.waitForTimeout(4000);
    await page.locator('#btn-explore').click();
    await page.waitForTimeout(1000);
    await page.locator('#chars .ch-start').click();
    await page.waitForFunction(() => !game.scene.state().load, null, { timeout: 90000 });
    await page.locator('#btn-help').evaluate(el => el.click());
    const panel = page.locator('#help-panel');
    await panel.waitFor({ state: 'visible' });
    await panel.evaluate(el => { const h = [...el.querySelectorAll('.hp-head')].find(x => x.textContent === 'Out in the world'); if (h) h.scrollIntoView({ block: 'start' }); else el.scrollTop = el.scrollHeight / 2; });
    await page.screenshot({ path: path.join(out, `help-${width}.png`) });
    console.log(width, JSON.stringify(await panel.evaluate(el => ({ visible: el.getBoundingClientRect().height, scroll: el.scrollHeight, pageScroll: document.documentElement.scrollHeight > innerHeight, text: el.innerText.includes('Brush.') }))));
  } catch (err) { console.error('FAIL', width, err.message); process.exitCode = 1; }
  await ctx.close();
}
await browser.close();
