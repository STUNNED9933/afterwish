// Check that the resized pause menu can still reach its footer without clicking it.
import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import path from 'node:path';
import fs from 'node:fs';
const root = path.resolve('dist');
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
try {
  const page = await browser.newPage({ viewport: { width: 1366, height: 768 }, reducedMotion: 'reduce' });
  await page.route('http://g.local/**', async r => {
    const p = decodeURIComponent(new URL(r.request().url()).pathname).replace(/^\/+/, '') || 'index.html', f = path.resolve(root, p);
    if (!f.startsWith(root + path.sep) || !fs.existsSync(f)) return r.fulfill({ status: 404, body: '' });
    return r.fulfill({ path: f });
  });
  await page.addInitScript(() => {
    localStorage.setItem('stunned-arena-settings-v1', JSON.stringify({ graphics: 'low', muted: true, openingSeen: true, textSize: 1.3 }));
    localStorage.setItem('stunned-arena-save-v1', JSON.stringify({ v: 2, level: 40, cls: 'warrior', name: 'Ari', key: 'warrior' }));
  });
  await page.goto('http://g.local/index.html'); await page.waitForTimeout(4000);
  await page.locator('#btn-explore').click(); await page.waitForTimeout(1000); await page.locator('#chars .ch-start').click();
  await page.waitForFunction(() => !game.scene.state().load, null, { timeout: 90000 });
  await page.keyboard.press('Escape'); await page.locator('#pause .pause-main').waitFor({ state: 'visible' });
  const result = await page.locator('#pause .pause-body').evaluate(el => {
    el.scrollTop = el.scrollHeight;
    const body = el.getBoundingClientRect(), button = el.querySelector('#btn-wipe').getBoundingClientRect();
    return { scrolled: el.scrollTop, max: el.scrollHeight - el.clientHeight, bodyTop: body.top, bodyBottom: body.bottom, buttonTop: button.top, buttonBottom: button.bottom };
  });
  assert.ok(result.max > 0 && result.scrolled >= result.max - 1, 'pause body scrolls to its end');
  assert.ok(result.buttonTop >= result.bodyTop && result.buttonBottom <= result.bodyBottom + 1, 'footer button is fully reachable');
  console.log('pause footer scroll: passed', JSON.stringify(result));
} finally { await browser.close(); }
