// Offline browser audit. Screenshots and JSON go to the chosen scratch directory.
import { chromium } from 'playwright';
import path from 'node:path';
import fs from 'node:fs';

const root = path.resolve('dist');
const out = path.resolve(process.argv[2] || 'window-audit');
const width = Number(process.env.AUDIT_WIDTH || 1366);
const height = width === 1920 ? 1080 : 768;
const sizes = (process.env.AUDIT_SIZES || '1,1.3').split(',').map(Number);
const selected = new Set((process.env.AUDIT_WINDOWS || '').split(',').filter(Boolean));
fs.mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const results = [];
for (const textSize of sizes) {
  // Measure the settled layout: entrance animations otherwise change dimensions mid-sample.
  const ctx = await browser.newContext({ viewport: { width, height }, reducedMotion: 'reduce' });
  const page = await ctx.newPage();
  await page.route('http://g.local/**', async r => {
    const p = decodeURIComponent(new URL(r.request().url()).pathname).replace(/^\/+/, '') || 'index.html';
    const f = path.resolve(root, p);
    if (!f.startsWith(root + path.sep) || !fs.existsSync(f)) return r.fulfill({ status: 404, body: '' });
    return r.fulfill({ path: f });
  });
  await page.addInitScript(({ textSize }) => {
    localStorage.setItem('stunned-arena-settings-v1', JSON.stringify({ graphics: 'low', muted: true, openingSeen: true, textSize }));
    localStorage.setItem('stunned-arena-save-v1', JSON.stringify({ v: 2, level: 40, cls: 'warrior', name: 'Ari', key: 'warrior' }));
  }, { textSize });
  try {
    await page.goto('http://g.local/index.html');
    await page.waitForTimeout(4000);
    await page.locator('#btn-explore').click();
    await page.waitForTimeout(1000);
    await page.locator('#chars .ch-start').click();
    await page.waitForFunction(() => !game.scene.state().load, null, { timeout: 90000 });
    const windows = [
      { name: 'inventory', key: 'i', box: '#inventory', card: '#inventory', tabs: '#inventory .inv-tab' },
      { name: 'skills', button: '#btn-talents', box: '#talents', card: '#talents .menu-card', tabs: '#talents-views [role=tab]' },
      { name: 'journal', button: '#btn-journal', box: '#journal', card: '#journal .menu-card', tabs: '#journal .jtabs button' },
      { name: 'casebook', button: '#btn-casebook', box: '#casebook', card: '#casebook .menu-card' },
      { name: 'map', button: '#btn-map', box: '#travel', card: '#travel .menu-card' },
      { name: 'help', button: '#btn-help', box: '#help-panel', card: '#help-panel' },
      { name: 'pause', key: 'Escape', box: '#pause', card: '#pause .pause-main' },
    ];
    for (const w of windows) {
      if (selected.size && !selected.has(w.name)) continue;
      const result = { textSize, name: w.name, issues: [], tabs: [] };
      try {
        if (w.key) await page.keyboard.press(w.key); else await page.locator(w.button).evaluate(el => el.click());
        await page.locator(w.box).waitFor({ state: 'visible', timeout: 5000 });
        await page.waitForTimeout(250);
        const measure = () => page.locator(w.card).evaluate(el => {
          const r = el.getBoundingClientRect();
          return { x: r.x, y: r.y, width: r.width, height: r.height, pageScroll: document.documentElement.scrollHeight > innerHeight + 1 || document.documentElement.scrollWidth > innerWidth + 1 };
        });
        result.rect = await measure();
        if (result.rect.x < -1 || result.rect.y < -1 || result.rect.x + result.rect.width > width + 1 || result.rect.y + result.rect.height > height + 1) result.issues.push('window exceeds viewport');
        if (result.rect.pageScroll) result.issues.push('page scrolls');
        if (w.tabs) {
          const tabs = page.locator(w.tabs);
          for (let i = 0; i < await tabs.count(); i++) {
            const tab = tabs.nth(i);
            if (!await tab.isVisible()) continue;
            const label = (await tab.innerText()).trim();
            await tab.evaluate(el => el.click());
            await page.waitForTimeout(100);
            const rect = await measure();
            result.tabs.push({ label, width: rect.width, height: rect.height });
            if (Math.abs(rect.width - result.rect.width) > 1 || Math.abs(rect.height - result.rect.height) > 1) result.issues.push(`tab size changes: ${label}`);
            if (rect.pageScroll) result.issues.push(`page scrolls on tab: ${label}`);
          }
        }
        await page.screenshot({ path: path.join(out, `${w.name}-${textSize}.png`) });
        if (w.name === 'map') {
          result.scroll = await page.locator(w.card).evaluate(el => {
            el.scrollTop = el.scrollHeight;
            return { top: el.scrollTop, max: el.scrollHeight - el.clientHeight };
          });
          if (result.scroll.max > 1 && result.scroll.top < result.scroll.max - 1) result.issues.push('map contents cannot be scrolled to the end');
        }
        await page.keyboard.press('Escape');
        await page.waitForTimeout(100);
        if (await page.locator(w.box).isVisible()) result.issues.push('Escape did not close window');
      } catch (e) { result.issues.push(`could not complete: ${e.message.split('\n')[0]}`); }
      results.push(result);
      // Avoid reporting later windows as failures when one remains open.
      if (await page.locator(w.box).isVisible()) {
        results.push({ textSize, name: 'remaining windows', issues: [`not run because ${w.name} remained open`] });
        break;
      }
    }
  } catch (e) { results.push({ textSize, name: 'setup', issues: [e.message] }); }
  await ctx.close();
}
await browser.close();
fs.writeFileSync(path.join(out, 'results.json'), JSON.stringify(results, null, 2));
for (const r of results) console.log(`${r.textSize} ${r.name}: ${r.issues.length ? r.issues.join('; ') : 'PASS'}`);
if (results.some(r => r.issues.length)) process.exitCode = 1;
