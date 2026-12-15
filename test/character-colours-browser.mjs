// Disposable offline character-creation check; enable the experimental flag only in this browser.
import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
const root = path.resolve('dist'), out = path.resolve(process.argv[2] || 'character-colours-browser');
fs.mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
for (const width of [1366, 1920]) {
  const page = await browser.newPage({ viewport: { width, height: width === 1366 ? 768 : 1080 }, reducedMotion: 'reduce' }), errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error' && !m.text().includes('ERR_NETWORK_ACCESS_DENIED')) errors.push(m.text()); });
  await page.route('http://g.local/**', async r => {
    const p = decodeURIComponent(new URL(r.request().url()).pathname).replace(/^\/+/, '') || 'index.html', f = path.resolve(root, p);
    if (!f.startsWith(root + path.sep) || !fs.existsSync(f)) return r.fulfill({ status: 404, body: '' });
    return r.fulfill({ path: f });
  });
  await page.addInitScript(() => localStorage.setItem('stunned-arena-settings-v1', JSON.stringify({ graphics:'lowest', muted:true, openingSeen:true, sizesTold:true })));
  try {
    await page.goto('http://g.local/index.html'); await page.waitForFunction(() => window.game, null, { timeout: 90000 });
    assert.equal(await page.evaluate(() => game.CONFIG.CHARACTER_COLOURS), false);
    await page.evaluate(() => game.panel('charmake'));
    assert.equal(await page.locator('.cm-colour').count(), 0, 'default-off creation has no colour controls');
    await page.screenshot({ path: path.join(out, `before-${width}.png`) });
    await page.evaluate(() => { game.CONFIG.CHARACTER_COLOURS = true; game.panel('charmake'); });
    await page.waitForFunction(() => game.stage.rigged > 0, null, { timeout: 90000 });
    await page.locator('.cm-thumb[data-spec="sharpshooter"]').click();
    assert.equal(await page.locator('.cm-colour').count(), 0, 'unmasked Archer has no colour controls');
    await page.locator('.cm-thumb[data-spec="berserker"]').click();
    await page.waitForFunction(() => game.stage.rigged > 0, null, { timeout: 90000 });
    assert.equal(await page.locator('[data-colour="hair"]').count(), 8);
    assert.equal(await page.locator('[data-colour="skin"]').count(), 6);
    assert.equal(await page.locator('[data-colour="outfit"]').count(), 8);
    for (const [name, choices] of [['light', {hair:5,skin:1,outfit:1}], ['warm', {hair:6,skin:4,outfit:3}], ['dark', {hair:1,skin:5,outfit:6}]]) {
      for (const [part, index] of Object.entries(choices)) await page.locator(`[data-colour="${part}"][data-index="${index}"]`).click();
      await page.waitForTimeout(2500);
      await page.screenshot({ path: path.join(out, `${name}-${width}.png`) });
    }
    await page.locator('.cm-make').click(); await page.locator('.cm-name input').fill('Ari'); await page.locator('.cm-ok').click();
    await page.waitForFunction(() => game.world?.player?.colours, null, { timeout: 30000 });
    assert.deepEqual(await page.evaluate(() => game.world.player.colours), {hair:1,skin:5,outfit:6});
    await page.locator('#chars').waitFor({state:'visible'});
    await page.waitForFunction(() => game.stage.rigged > 0, null, {timeout:90000});
    await page.waitForTimeout(1500); await page.screenshot({ path: path.join(out, `select-${width}.png`) });
    await page.locator('#chars .ch-start').click();
    await page.waitForFunction(() => game.scene.state().mode === 'play' && !game.scene.state().load, null, {timeout:90000});
    await page.waitForTimeout(2500); await page.screenshot({ path: path.join(out, `game-${width}.png`) });
    assert.deepEqual(await page.evaluate(() => game.world.toSave().colours), {hair:1,skin:5,outfit:6});
    assert.deepEqual(errors, []);
    console.log(`${width}: default-off, preview controls and offline character save passed`);
  } finally { await page.close(); }
}
await browser.close();
