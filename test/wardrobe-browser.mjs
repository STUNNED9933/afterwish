// npm run build, then node test/wardrobe-browser.mjs. No account, network or real saves.
import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { makePiece } from '../src/sim/gear.js';

const root = path.resolve('dist'), errors = [];
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || (process.platform === 'win32' ? 'C:/Program Files/Google/Chrome/Application/chrome.exe' : undefined),
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
});
const page = await browser.newPage({ viewport: { width: 1366, height: 768 }, reducedMotion: 'reduce' });
page.on('pageerror', e => { errors.push(e.message); console.log(e.message); });
page.on('console', m => {
  if ((m.type() === 'error' && /shader|WebGL/i.test(m.text())) || m.text().includes('Costume texture unavailable')) errors.push(m.text());
});
await page.route('**/*', r => {
  const url = new URL(r.request().url()), f = path.resolve(root, '.' + decodeURIComponent(url.pathname));
  if (url.hostname !== 'g.local' || !f.startsWith(root + path.sep) || !fs.existsSync(f)) return r.abort();
  return r.fulfill({ path: f });
});
const shot = name => page.screenshot({ path: path.join(root, name + '.png') });
const ready = () => page.waitForFunction(() => game.stage.rigged > 0, null, { timeout: 90000 });
const click = selector => page.locator(selector).click();
try {
  await page.addInitScript(() => localStorage.setItem('stunned-arena-settings-v1', JSON.stringify({ graphics: 'lowest', muted: true, openingSeen: true, sizesTold: true })));
  await page.goto('http://g.local/index.html');
  await page.waitForFunction(() => window.game);
  await page.evaluate(() => game.panel('charmake'));
  await click('[data-spec="berserker"].cm-thumb');
  await shot('creation');
  assert.equal(await page.locator('.cm-customize, .wardrobe').count(), 0);
  await click('.cm-make');
  await ready();
  assert.equal(await page.locator('.cm-name').isVisible(), false);
  assert.equal(await page.locator('[data-preset]').count(), 6);
  await shot('presets');
  await click('[data-preset="2"]');
  await click('.wardrobe [data-tab="1"]');
  await click('[data-part="body"][data-value="f"]');
  await page.locator('[data-slider="height"]').fill('68');
  await click('.wardrobe [data-tab="2"]');
  await page.locator('[data-slider="jaw"]').fill('24');
  await click('[data-part="style"][data-value="3"]');
  await shot('sculpted-face');
  assert.equal(await page.locator('[data-turn]').count(),0);
  const stage=page.locator('.wd-stage');
  const box=await stage.boundingBox();
  for (const [angle,name] of [[90,'hair-side'],[180,'hair-back']]) {
    const x=box.x+box.width*.32, y=box.y+box.height*.5;
    await page.mouse.move(x,y);
    await page.mouse.down();
    await page.mouse.move(x+Math.min(112.5,box.width*.28),y,{steps:5});
    await page.mouse.up();
    assert.ok(Math.abs(Number(await stage.getAttribute('aria-valuenow'))-angle)<=1);
    await shot(name);
  }
  await stage.press('Home');
  assert.equal(await stage.getAttribute('aria-valuenow'),'0');
  await click('.wardrobe [data-tab="3"]');
  await click('[data-part="hair"][data-value="5"]');
  await click('[data-part="cloth"][data-value="1"]');
  await click('[data-part="skin"][data-value="2"]');
  await ready();
  await shot('appearance');
  await click('[data-apply]');
  await shot('naming');
  await click('.cm-cancel');
  assert.equal(await page.locator('[data-slider="jaw"]').inputValue(),'24');
  await click('[data-apply]');
  await page.locator('.cm-name input').fill('Ari');
  await click('.cm-ok');
  await page.locator('#chars').waitFor({ state: 'visible' });
  await ready();
  const look = await page.evaluate(() => game.world.toSave().appearance);
  assert.deepEqual([look.body,look.hair,look.skin,look.cloth,look.style,look.jaw,look.height],['f',5,2,1,3,24,68]);
  await click('#chars .ch-start');
  await page.waitForFunction(() => game.mode === 'play' && !game.scene.state().load && game.renderer.hero.rig, null, { timeout: 90000 });
  const gear = ['helm', 'chest', 'boots', 'ring'].map((slot, i) => makePiece(() => .23, { slot, tier: 1, cls: 'warrior', id: 'wd' + i }));
  await page.evaluate(gear => {
    const p = game.world.player;
    for (const item of gear) {
      p.bag.push(item);
      game.act({ type: 'equip', index: p.bag.indexOf(item) });
    }
  }, gear);
  await page.waitForFunction(() => game.renderer.hero.fitting?.codes.every(Boolean));
  assert.ok(await page.evaluate(() => game.renderer.hero.fitting.sculpt === game.renderer.hero.fitting.body.geometry && game.renderer.hero.fitting.look.jaw === 24));
  await shot('equipped');
  await page.evaluate(() => game.panel('gear'));
  await click('#tab-cos');
  assert.ok(await page.locator('[data-customize]').isDisabled());
  await page.evaluate(() => {
    game.act({ type: 'appearance', value: null });
    game.world.player.use.push({ id: 'appearanceVoucher', n: 1 });
    game.panel('gear');
  });
  assert.equal(await page.evaluate(() => game.world.player.appearance.body), 'f');
  await click('[data-customize]');
  await ready();
  assert.ok(await page.locator('[data-apply]').isDisabled());
  await click('.wardrobe [data-tab="1"]');
  await shot('dressed');
  await click('[data-hide="hideHelm"]');
  await page.keyboard.press('Escape');
  await page.locator('.wardrobe').waitFor({ state: 'detached' });
  assert.equal(await page.evaluate(() => game.world.player.appearance.hideHelm), undefined);
  assert.equal(await page.evaluate(() => game.world.player.use.find(s => s.id === 'appearanceVoucher').n), 1);
  await click('#tab-gear');
  await click('#bagtab-use');
  await click('.use-cell:has(.g-voucher)');
  await click('.wardrobe [data-tab="1"]');
  await click('[data-hide="hideHelm"]');
  await click('[data-apply]');
  await page.waitForFunction(() => game.renderer.hero.fitting?.codes[0] === 0);
  assert.equal(await page.evaluate(() => game.world.player.use.some(s => s.id === 'appearanceVoucher')), false);
  assert.ok(await page.evaluate(() => game.world.player.equipped.helm && game.world.toSave().appearance.hideHelm));
  await page.evaluate(() => game.act({ type: 'unequip', slot: 'boots' }));
  await page.waitForFunction(() => game.renderer.hero.fitting?.codes[2] === 0);
  assert.deepEqual(errors, []);
  console.log('Creation, select, equip, preview, cancel, hide and unequip passed.');
} catch (err) {
  await shot('wardrobe-error');
  console.log(await page.evaluate(() => [window.game?.mode, window.game?.stage, window.game?.renderer.hero?.fitting?.codes]), errors);
  throw err;
} finally {
  await browser.close();
}
