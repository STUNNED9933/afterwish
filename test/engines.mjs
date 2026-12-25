// (2.60.1) Does the game itself run in Firefox and in Safari's engine, not only in Chrome's? The simulation is held the same
// in all three by determinism.mjs; this opens the page, makes a hero, walks, fights, opens every window, and fails on any
// error the page throws. Pictures go to engines-out/. Needs the build (npm run build).
//   node test/engines.mjs firefox,webkit      (.github/workflows/engines.yml)
import * as pw from 'playwright';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
const root = path.resolve(new URL('..', import.meta.url).pathname, 'dist'), out = path.resolve(new URL('..', import.meta.url).pathname, 'engines-out');
fs.mkdirSync(out, { recursive: true });
const TYPE = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.glb': 'model/gltf-binary', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.m4a': 'audio/mp4', '.woff2': 'font/woff2', '.wasm': 'application/wasm', '.svg': 'image/svg+xml', '.mp4': 'video/mp4' };
const srv = http.createServer((q, r) => {
  const f = path.resolve(root, '.' + decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TYPE[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
}).listen(0);
await new Promise((r) => srv.once('listening', r));
const url = `http://127.0.0.1:${srv.address().port}/index.html`;
let failed = 0;
for (const name of (process.argv[2] || 'firefox,webkit').split(',')) {
  const errs = [], t0 = Date.now(), say = (...a) => console.log(name, `${((Date.now() - t0) / 1000).toFixed(0)}s`, ...a);
  let b = null;
  try {
    b = await pw[name].launch(name === 'chromium' ? { args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] } : name === 'firefox' ? { firefoxUserPrefs: { 'webgl.force-enabled': true, 'webgl.disabled': false } } : {});
    const page = await b.newPage({ viewport: { width: 1280, height: 720 } });
    page.setDefaultTimeout(90000);
    page.on('pageerror', (e) => errs.push(String(e.stack || e.message).slice(0, 400)));
    page.on('console', (m) => { if (m.type() === 'error' && !/404|Failed to load|WebGL|blocked|CORS|Cross-Origin|GSI_LOGGER/i.test(m.text())) errs.push('console: ' + m.text().slice(0, 300)); });
    await page.addInitScript(() => { window.__noWarm = true; localStorage.setItem('stunned-arena-settings-v1', JSON.stringify({ graphics: 'low', muted: true, openingSeen: true, sizesTold: true, walkTold: true })); });
    await page.goto(url);
    await page.waitForFunction(() => window.game);
    await page.waitForTimeout(4000);
    await page.screenshot({ path: `${out}/${name}_title.png` });
    say('title');
    if (!(await page.evaluate(() => { const c = document.createElement('canvas'); return !!c.getContext('webgl2'); }))) { say('no WebGL 2 on this machine: only the pages before the game were tried'); if (errs.length) throw new Error(errs[0]); await b.close(); continue; }
    await page.evaluate(() => game.realmMake({ cls: 'warrior', spec: 'berserker', level: 60, gear: 'typical', story: 'done' }, { map: 'greenwood' }));
    await page.waitForFunction(() => game.mode === 'play' && document.getElementById('boot').classList.contains('gone'), null, { timeout: 240000 });
    say('in the game');
    await page.waitForTimeout(3000);
    await page.evaluate(() => game.tutor.cancel());
    for (const k of ['q', 'w', 'e', 'a', 's', 'Space', '1', 'z', 'x']) { await page.mouse.move(760, 300); await page.keyboard.press(k); await page.waitForTimeout(400); }
    await page.mouse.click(820, 260, { button: 'right' });
    await page.waitForTimeout(1500);
    const shot = await page.screenshot({ path: `${out}/${name}_play.png` });
    say(`the picture of the fight: ${Math.round(shot.length / 1024)} KB`); // (a black or empty scene is a tenth of a drawn one)
    if (shot.length < 400 * 1024) throw new Error(`the world was not drawn (${shot.length} bytes)`);
    for (const [k, w] of [['Tab', 'gear'], ['l', 'talents'], ['j', 'journal'], ['m', 'map'], ['h', 'guide'], ['Escape', 'pause']]) {
      await page.evaluate(() => game.tutor.cancel());
      await page.keyboard.press(k); await page.waitForTimeout(1200);
      await page.screenshot({ path: `${out}/${name}_${w}.png` });
      for (let i = 0; i < 5 && await page.evaluate(() => game.mode) !== 'play'; i++) { await page.keyboard.press('Escape'); await page.waitForTimeout(300); }
    }
    say('windows');
  } catch (e) { errs.push('threw: ' + String(e.stack || e).slice(0, 500)); }
  if (b) await b.close().catch(() => {});
  if (errs.length) { failed++; for (const e of [...new Set(errs)].slice(0, 12)) console.log('FAIL', name, e); } else say('no errors');
}
srv.close();
process.exit(failed ? 1 : 0);
