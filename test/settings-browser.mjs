// npm run build, then node test/settings-browser.mjs. (2.28.0) The Esc menu's settings: one section at a time behind
// tabs, Graphics first; every setting still there and working; Esc steps back out. No account, network or real saves.
import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve('dist'), errors = [];
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || (process.platform === 'win32' ? 'C:/Program Files/Google/Chrome/Application/chrome.exe' : undefined),
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
});
const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, reducedMotion: 'reduce' });
page.on('pageerror', (e) => { errors.push(e.message); console.log(e.message); });
await page.route('**/*', (r) => {
  const url = new URL(r.request().url()), f = path.resolve(root, '.' + decodeURIComponent(url.pathname));
  if (url.hostname !== 'g.local' || !f.startsWith(root + path.sep) || !fs.existsSync(f)) return r.abort();
  return r.fulfill({ path: f });
});
try {
  await page.addInitScript(() => localStorage.setItem('stunned-arena-settings-v1', JSON.stringify({ graphics: 'lowest', muted: true, openingSeen: true, sizesTold: true, autoPotAsked: true, viewSouthTold: true, lessons: false })));
  await page.goto('http://g.local/index.html');
  await page.waitForFunction(() => window.game);
  // the page is built whether or not a hero is in play: the sections and their tabs
  const built = await page.evaluate(() => {
    const card = document.querySelector('#pause .pause-settings');
    const secs = [...card.querySelectorAll(':scope > .ps-sec')];
    return {
      tabs: [...card.querySelectorAll('.ps-tabs button')].map((b) => b.textContent),
      names: secs.map((s) => s.getAttribute('aria-label')),
      shown: secs.filter((s) => !s.hidden).map((s) => s.getAttribute('aria-label')),
      stray: [...card.children].filter((el) => !el.classList.contains('ps-top') && !el.classList.contains('ps-sec')).length,
      where: Object.fromEntries(['graphics', 'hills', 'boss-cine', 'volume', 'music-volume', 'ui-size', 'text-size', 'dmg-numbers', 'auto-attack', 'auto-aim', 'auto-wave'].map((id) => [id, document.getElementById(id)?.closest('.ps-sec')?.getAttribute('aria-label') || null])),
    };
  });
  assert.deepEqual(built.tabs, ['Graphics', 'Sound', 'Display', 'Combat', 'Echo Ring', 'Keys']);
  assert.deepEqual(built.names, built.tabs, 'a tab for every section');
  assert.deepEqual(built.shown, ['Graphics'], 'Graphics shows first');
  assert.equal(built.stray, 0, 'nothing is left outside a section');
  assert.deepEqual(built.where, { graphics: 'Graphics', hills: 'Graphics', 'boss-cine': 'Graphics', volume: 'Sound', 'music-volume': 'Sound', 'ui-size': 'Display', 'text-size': 'Display', 'dmg-numbers': 'Display', 'auto-attack': 'Combat', 'auto-aim': 'Combat', 'auto-wave': 'Echo Ring' });
  // each tab shows its own section and nothing else
  for (let i = 0; i < built.tabs.length; i++) {
    const shown = await page.evaluate((k) => { const card = document.querySelector('#pause .pause-settings'); card.querySelectorAll('.ps-tabs button')[k].click(); return [...card.querySelectorAll(':scope > .ps-sec')].filter((s) => !s.hidden).map((s) => s.getAttribute('aria-label')); }, i);
    assert.deepEqual(shown, [built.tabs[i]]);
  }
  // the graphics setting still works from its new place
  const gfx = await page.evaluate(() => { const g = document.getElementById('graphics'); g.value = 'medium'; g.dispatchEvent(new Event('change', { bubbles: true })); return document.body.dataset.gfx; });
  assert.equal(gfx, 'medium');
  // Change character: only on the server world, so hidden here; the button exists
  assert.equal(await page.evaluate(() => { const b = document.getElementById('btn-change-char'); return !!b && b.classList.contains('hidden'); }), true, 'Change character is there, and hidden off the server');
  assert.deepEqual(errors, []);
  console.log('Settings tabs, their sections, the graphics setting and the Change character button passed.');
} finally { await browser.close(); }
