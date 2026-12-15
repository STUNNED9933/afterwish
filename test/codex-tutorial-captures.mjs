// Capture the five system windows with the optional guide off and on.
import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import path from 'node:path';
import fs from 'node:fs';

const root = path.resolve('dist'), out = path.resolve(process.argv[2] || 'tutorial-captures');
fs.mkdirSync(out, { recursive: true });
const chrome = process.env.AFTERWISH_CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const browser = await chromium.launch({ executablePath: chrome, headless: true, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
for (const width of [1366, 1920]) {
  const page = await browser.newPage({ viewport: { width, height: width === 1366 ? 768 : 1080 }, reducedMotion: 'reduce' });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.route('http://g.local/**', async r => {
    const p = decodeURIComponent(new URL(r.request().url()).pathname).replace(/^\/+/, '') || 'index.html', f = path.resolve(root, p);
    if (!f.startsWith(root + path.sep) || !fs.existsSync(f)) return r.fulfill({ status: 404, body: '' });
    return r.fulfill({ path: f });
  });
  await page.addInitScript(() => {
    localStorage.setItem('stunned-arena-settings-v1', JSON.stringify({ graphics: 'lowest', muted: true, openingSeen: true, sizesTold: true }));
    localStorage.setItem('stunned-arena-save-v1', JSON.stringify({ v: 2, level: 120, cls: 'warrior', name: 'Ari', key: 'warrior' }));
  });
  const flag = on => page.evaluate(on => { game.CONFIG.SYSTEM_TUTORIALS = on; }, on);
  const targets = { links: '#links-pop .ln-slots', sigils: '#ap-panel .sg-win .st-top', hyper: '#hyper-pop .hy-pts', cubes: '#potentials .pt-cubes', flames: '#inventory .fl-panel .fl-lines' };
  const capture = async (id, phase) => {
    await page.waitForTimeout(300);
    if (phase === 'before') assert.equal(await page.evaluate(() => game.tutor.active), null, `${id}: guide off`);
    else await page.waitForFunction(({ id, target }) => {
      const h = document.querySelector('#tutor .tu-hole'), e = document.querySelector(target);
      if (game.tutor.active !== id || !h || h.classList.contains('none') || !e) return false;
      const a = h.getBoundingClientRect(), b = e.getBoundingClientRect();
      return b.width > 0 && b.height > 0 && a.left <= b.left && a.right >= b.right && a.top <= b.top && a.bottom >= b.bottom;
    }, { id, target: targets[id] }, { timeout: 30000 });
    await page.screenshot({ path: path.join(out, `${id}-${phase}-${width}.png`) });
  };
  const skip = () => page.locator('#tutor .tu-skip').click();
  try {
    await page.goto('http://g.local/index.html');
    await page.waitForTimeout(4000);
    await page.locator('#btn-explore').click();
    await page.waitForTimeout(1000);
    await page.locator('#chars .ch-start').click();
    await page.waitForFunction(() => !game.scene.state().load, null, { timeout: 90000 });
    assert.equal(await page.evaluate(() => game.CONFIG.SYSTEM_TUTORIALS), false);
    await page.evaluate(() => game.panel('talents'));
    await page.locator('.ms-links').click(); await capture('links', 'before'); await page.locator('#links-pop .mp-close').click();
    await flag(true); await page.locator('.ms-links').click(); await capture('links', 'after'); await skip(); await page.locator('#links-pop .mp-close').click();
    await flag(false); await page.evaluate(() => { game.world.player.sig = { caelum: { lv: 1, xp: 0 } }; });
    await page.locator('#talents-views [data-view="char"]').click(); await capture('sigils', 'before');
    await page.locator('#talents-views [data-view="skills"]').click(); await flag(true);
    await page.locator('#talents-views [data-view="char"]').click(); await capture('sigils', 'after'); await skip();
    await flag(false); await page.locator('.st-hyper').click(); await capture('hyper', 'before'); await page.locator('#hyper-pop .mp-close').click();
    await flag(true); await page.locator('.st-hyper').click(); await capture('hyper', 'after'); await skip(); await page.locator('#hyper-pop .mp-close').click();
    await flag(false); await page.evaluate(() => { game.panel('play'); const p = game.world.player; p.equipped.weapon.rarity = 2; p.equipped.weapon.rv = 5; p.equipped.weapon.starter = false; });
    await page.locator('#btn-gear').click(); await page.locator('#tab-pot').click(); await capture('cubes', 'before');
    await page.locator('#tab-gear').click(); await flag(true); await page.locator('#tab-pot').click(); await capture('cubes', 'after'); await skip();
    await flag(false); await page.locator('#tab-gear').click(); await page.locator('#equipped .ench-btn').first().click(); await capture('flames', 'before');
    await page.locator('#equipped .ench-btn').first().click(); await flag(true); await page.locator('#equipped .ench-btn').first().click(); await capture('flames', 'after'); await skip();
    assert.deepEqual(errors, []);
    console.log(`${width}: five before/after pairs captured`);
  } finally { await page.close(); }
}
await browser.close();
