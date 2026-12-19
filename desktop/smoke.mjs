// (2.6.8) Try the desktop app's window around the game, with a fresh profile, never touching a real account: the
// server's sign-in settings are answered here, and nothing reaches Steam or Google.
//   cd desktop && npm test          (on Linux: xvfb-run -a npm test)
// On Windows it runs the packaged out/desktop/Afterwish/Afterwish.exe; elsewhere this machine's Electron with the
// same app folder (main.cjs and the game), so the window's rules are tested wherever the build ran.
import { _electron } from 'playwright';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import { stageApp } from './build.mjs';

const require = createRequire(import.meta.url);
const here = path.dirname(fileURLToPath(import.meta.url));
const out = path.join(path.dirname(here), 'out', 'desktop');
fs.mkdirSync(out, { recursive: true });
const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'afterwish-desktop-'));
const win = process.platform === 'win32';
const appDir = win ? null : stageApp(path.join(out, 'app-test'));
const launch = () => _electron.launch(win
  ? { executablePath: path.join(out, 'Afterwish', 'Afterwish.exe'), args: ['--user-data-dir=' + profile], timeout: 30000 }
  : { executablePath: require('electron'), args: ['--no-sandbox', '--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--ignore-gpu-blocklist', appDir, '--user-data-dir=' + profile], timeout: 30000 });
let pass = 0;
// (waitForFunction, a reload or a goto can stall in an Electron window under software WebGL; a plain poll does not)
const until = async (page, fn, ms = 90000) => { for (const t0 = Date.now(); Date.now() - t0 < ms; await page.waitForTimeout(500)) { if (await page.evaluate(fn).catch(() => false)) return; } throw Error('timed out: ' + fn); };
const ok = (c, name) => { assert.ok(c, name); pass++; console.log('PASS', name); };
let app;
try {
  app = await launch();
  // the server world, answered here at once (before the game asks): Steam and Google on, no one signed in
  await app.context().route('https://play.stunnedgames.net/**', (r) => r.request().url().endsWith('/auth/config')
    ? r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify({ steam: true, google: 'test', discord: true }) })
    : r.fulfill({ status: 503, body: '' }));
  const p = await app.firstWindow();
  const errors = [];
  p.on('pageerror', (e) => errors.push(e.message.slice(0, 160)));
  ok(p.url().startsWith('afterwish://local/'), 'the game is the app\'s own files (afterwish://local/)');
  await until(p, () => window.game?.mode === 'title');
  ok(await p.evaluate(() => typeof window.require) === 'undefined', 'no Node in the page');
  ok(!(await p.evaluate(async () => (await fetch('/%2e%2e%2fmain.cjs')).ok)), 'nothing outside the game folder');
  await p.waitForTimeout(2500);
  await p.screenshot({ path: path.join(out, 'title.png') });
  ok(!(await p.locator('#btn-explore').isVisible()), 'no offline play: the desktop app is online');
  ok(await p.locator('#btn-acct-steam').isVisible(), 'Sign in with Steam is there');
  ok(!(await p.locator('#acct-google').isVisible()) && !(await p.locator('#btn-acct-discord').isVisible()), 'no Google or Discord buttons in the app (Google refuses app windows)');
  // the website opens in the player's own browser, not in the app
  await app.evaluate(({ shell }) => { globalThis.opened = []; shell.openExternal = async (url) => { globalThis.opened.push(url); }; });
  await p.evaluate(() => window.open('https://afterwish.stunnedgames.net/?link=ABCDEFGH', '_blank', 'noopener'));
  await p.waitForTimeout(500);
  ok((await app.evaluate(() => globalThis.opened)).includes('https://afterwish.stunnedgames.net/?link=ABCDEFGH') && app.windows().length === 1, 'the website goes to the browser');
  ok(await p.evaluate(() => window.open('https://example.invalid') === null) && app.windows().length === 1, 'any other address is refused');
  // the Steam sign-in window: opens, may go to Steam, and nowhere else
  await p.evaluate(() => { window.pop = window.open('about:blank', 'afterwish-steam', 'width=640,height=800'); });
  await p.waitForTimeout(800);
  ok(app.windows().length === 2, 'the Steam sign-in window opens');
  const child = app.windows().find((w) => w !== p);
  await child.evaluate(() => { location.href = 'https://example.com/'; }).catch(() => {});
  await p.waitForTimeout(800);
  ok(!child.url().startsWith('https://example.com'), '...and cannot wander off Steam');
  await p.evaluate(() => window.pop.close());
  // Quit, from the game's own menu, is there (the pause menu is in the game; here its row exists)
  ok(await p.evaluate(() => !document.getElementById('btn-pause-quit').classList.contains('hidden')), 'Quit Afterwish is in the menu');
  ok(errors.length === 0, 'no page errors ' + JSON.stringify(errors));
  console.log(`desktop smoke: ${pass} passed, 0 failed`);
} finally {
  if (app) await app.close().catch(() => {});
}
