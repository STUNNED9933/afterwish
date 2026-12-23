// npm run build, then node test/character-select-browser.mjs. No account, network or real saves.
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
const shot = name => page.screenshot({ path: path.join(root, name + '.png') });
const ready = () => page.waitForFunction(() => game.stage.rigged > 0, null, { timeout: 90000 });
const click = selector => page.locator(selector).click();
try {
  await page.addInitScript(() => {
    localStorage.setItem('stunned-arena-settings-v1', JSON.stringify({ cls: 'rogue', char: 'shadowdancer', graphics: 'lowest', muted: true, openingSeen: true, sizesTold: true }));
    const save = (cls, key, name, level) => localStorage.setItem('stunned-arena-save-v1-' + key, JSON.stringify({
      v: 2, key, name, level, cls, spec: level >= 30 ? key : null, path: key,
      ap: { str: 4, dex: 110, int: 4, luk: 428 }, equipped: { weapon: { rarity: 4 } },
    }));
    save('archer', 'sharpshooter', 'Archer', 118);
    save('rogue', 'shadowdancer', 'STUNNED', 107);
    save('mage', 'leymage', 'Mage', 100);
    save('warrior', 'samurai', 'Warrior', 100);
    save('archer', 'windrunner', 'UN_STUNNED', 13);
  });
  await page.goto('http://g.local/index.html');
  await page.waitForFunction(() => window.game);
  await page.evaluate(() => game.panel('chars'));
  // (2.28.0) the painting no longer flashes up while the model loads: it waits unseen (and shows only if the model is late)
  assert.equal(await page.evaluate(() => getComputedStyle(document.querySelector('.ch-stage .ch-fig img')).opacity), '0', 'the painting waits unseen while the model loads');
  await ready();
  await click('[data-key="shadowdancer"]');
  await ready();
  await page.waitForTimeout(500);
  await shot('select-1366');
  assert.equal(await page.locator('.ch-stand').count(), 5);
  assert.equal(await page.locator('.ch-details h3').textContent(), 'STUNNED');
  await page.keyboard.press('ArrowDown');
  await ready();
  await page.waitForTimeout(350);
  await shot('select-mage');
  assert.equal(await page.locator('.ch-details h3').textContent(), 'Mage');
  assert.equal(await page.evaluate(() => game.stage.figs), 1);
  assert.equal(await page.locator('[data-turn]').count(),0);
  const stage=page.locator('.ch-stage'), box=await stage.boundingBox();
  await page.mouse.move(box.x+box.width*.3,box.y+box.height*.5);
  await page.mouse.down();
  await page.mouse.move(box.x+box.width*.7,box.y+box.height*.5,{steps:4});
  await page.mouse.up();
  assert.ok(Number(await stage.getAttribute('aria-valuenow'))>60);
  await stage.press('Home');
  assert.equal(await stage.getAttribute('aria-valuenow'),'0');
  await page.setViewportSize({ width: 2560, height: 1300 });
  await click('[data-key="shadowdancer"]');
  await ready();
  await page.waitForTimeout(500);
  await shot('select-wide');
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.evaluate(() => {
    for (const [cls, key] of [['warrior','berserker'],['warrior','bulwark'],['archer','grovekeeper'],['mage','pyromancer'],['mage','frostbinder'],['rogue','corsair'],['rogue','assassin']]) {
      localStorage.setItem('stunned-arena-save-v1-' + key, JSON.stringify({v:2,level:35,cls,key,spec:key,name:key}));
    }
    game.panel('chars');
  });
  assert.equal(await page.locator('.ch-stand').count(), 12);
  assert.ok(await page.locator('.ch-create').isDisabled());
  await page.locator('.ch-stand').last().click();
  await ready();
  await shot('select-full');
  assert.ok(await page.locator('.ch-details h3').evaluate(el => el.scrollWidth <= el.clientWidth));
  assert.ok(await page.locator('.ch-stand').last().evaluate(el => el.matches('.on')));
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(350);
  await shot('select-mobile');
  // (2.28.0) a mouse drag on the stage draws no focus ring, even after the keyboard was used; a key press on it does
  {
    await page.locator('.ch-list button').first().focus();
    await page.keyboard.press('ArrowDown');
    const bb = await page.locator('.ch-stage').boundingBox();
    await page.mouse.move(bb.x + bb.width / 2, bb.y + bb.height / 2); await page.mouse.down(); await page.mouse.move(bb.x + bb.width / 2 + 40, bb.y + bb.height / 2, { steps: 3 });
    const ring = () => page.evaluate(() => { const s = document.querySelector('.ch-stage'); return document.activeElement === s ? getComputedStyle(s).outlineStyle : 'not focused'; });
    assert.equal(await ring(), 'none', 'no ring while dragging');
    await page.mouse.up();
    // (2.30.2) nor after a key press on a stage reached with the mouse (it did: "pressing m makes this weird square pop up")
    await page.keyboard.press('m'); await page.keyboard.press('ArrowRight');
    assert.equal(await ring(), 'none', 'no ring for a key press after a drag');
    // someone who comes to the stage with the keyboard still gets it
    await page.evaluate(() => { const s = document.querySelector('.ch-stage'); s.blur(); document.querySelector('.ch-list button').focus(); });
    await page.keyboard.press('ArrowDown');
    await page.evaluate(() => document.querySelector('.ch-stage').focus());
    assert.equal(await ring(), 'solid', 'the ring is still there for the keyboard');
  }
  assert.deepEqual(errors, []);
  console.log('Selection, scrolling, keyboard, rotation and full roster passed.');
} catch (err) {
  await shot('select-error');
  throw err;
} finally { await browser.close(); }
