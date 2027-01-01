// (2.121.0) How much of the enemies the hero's own effects hide, path by path: a battle of thirty, a bot pressing everything, and every half second the same picture with the effects and without them, compared only where there is an enemy.
//   DIST=dist node tools/playtest/veil.mjs berserker,frostbinder,...   [SECS=10]     hidden: the share of the enemies' pixels that the effects change by more than a third
import { chromium } from 'playwright'; import fs from 'node:fs'; import path from 'node:path';
const root = process.env.DIST || 'dist', SECS = +(process.env.SECS || 10), list = (process.argv[2] || 'berserker,samurai,bulwark,sharpshooter,windrunner,grovekeeper,assassin,shadowdancer,corsair,pyromancer,frostbinder,leymage,dawnwing,whalesinger,soulstitcher').split(','), shots = process.env.SHOTS;
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
for (const spec of list) {
  const page = await b.newPage({ viewport: { width: 800, height: 450 } }); page.on('pageerror', (e) => console.log('PAGEERR', e.message.slice(0, 200)));
  await page.route('**/*', (r) => { const u = new URL(r.request().url()), f = path.resolve(root, '.' + decodeURIComponent(u.pathname === '/' ? '/index.html' : u.pathname)); if (u.hostname !== 'g.local' || !fs.existsSync(f)) return r.abort(); return r.fulfill({ path: f }); });
  await page.addInitScript(() => { window.__noWarm = true; localStorage.setItem('stunned-arena-settings-v1', JSON.stringify({ graphics: 'medium', muted: true, openingSeen: true, sizesTold: true, questTrail: false }));
    const rn = performance.now.bind(performance); let now = 0; const q = []; performance.now = () => (window.__hold ? now : rn()); window.__real = window.requestAnimationFrame.bind(window); window.requestAnimationFrame = (f) => { if (window.__hold) { q.push(f); return q.length; } return window.__real(f); };
    window.__holdOn = () => { now = rn(); window.__hold = true; }; window.__step = (n) => { for (let i = 0; i < n; i++) { now += 1000 / 60; const c = q.splice(0); for (const f of c) f(now); } }; });
  await page.goto(`http://g.local/index.html?try=${process.env.TRY || 'stair'}&as=${spec}`, { waitUntil: 'commit', timeout: 300000 });
  await page.waitForFunction(() => window.game && game.world && game.world.delve && game.world.delve.battle && game.mode === 'play' && game.world.delve.state === 'watch', null, { timeout: 400000 }); await page.waitForTimeout(2500);
  const out = await page.evaluate(async ([SECS]) => {
    __holdOn(); const w = game.world, R = game.renderer, T = R.renderer, res = []; w.command({ type: 'battle', do: 'skip' }); __step(3); const post = R.post, rend = post && post.render ? post.render.bind(post) : null, raw = T.render.bind(T); let skip = true; if (rend) post.render = (...a) => { if (!skip) return rend(...a); }; T.render = (...a) => { if (!skip) return raw(...a); };
    const base = new Set(R.scene.children), cv = T.domElement, c2 = document.createElement('canvas'); c2.width = 400; c2.height = 225; const g = c2.getContext('2d', { willReadFrequently: true }), grab = () => { g.drawImage(cv, 0, 0, 400, 225); return g.getImageData(0, 0, 400, 225).data; };
    const views = () => [...R.views.values()].filter((v) => v.model && v.model.group && v.model.group.visible).map((v) => v.model.group);
    for (let f = 0; f < SECS * 60; f++) {
      const p = w.player, D = w.delve; if (!D || D.state === 'done') break; p.hp = p.stats.maxHp; let n = null, bd = 1e9; for (const e of w.enemies) if (!e.dead) { const d = Math.hypot(e.x - p.x, e.z - p.z); if (d < bd) { bd = d; n = e; } }
      if (n && f % 12 === 0) { w.command({ type: 'attack', id: n.id }); for (const k of ['q', 'w', 'e', 'x', 'z', 'c', 'b1', 'b2', 'b3', 'en1', 'en2', 'r']) w.command({ type: 'cast', slot: k, x: n.x, z: n.z }); }
      __step(1); await new Promise((r) => setTimeout(r, 0)); if (f % 30 !== 29) continue; skip = false; const cam = R.camera, V = new Set(views()), draw = () => { if (rend) rend(); else raw(R.scene, cam); return grab(); };
      const full = draw(), extra = R.scene.children.filter((o) => o.visible && !V.has(o) && (!base.has(o) || o === R.vfx.root || o === R.vfx.glow.mesh || o === R.vfx.smoke.mesh)); for (const o of extra) o.visible = false; const bare = draw(); const hide = R.scene.children.filter((o) => o.visible && !V.has(o) && !o.isLight); for (const o of hide) o.visible = false; const only = draw(); for (const o of V) o.visible = false; const none = draw(); for (const o of V) o.visible = true; for (const o of hide) o.visible = true; for (const o of extra) o.visible = true; skip = true;
      let on = 0, hid = 0; for (let i = 0; i < full.length; i += 4) { const m = Math.abs(only[i] - none[i]) + Math.abs(only[i + 1] - none[i + 1]) + Math.abs(only[i + 2] - none[i + 2]); if (m < 24) continue; on++; const d = Math.abs(full[i] - bare[i]) + Math.abs(full[i + 1] - bare[i + 1]) + Math.abs(full[i + 2] - bare[i + 2]); if (d > 190) hid++; } if (f > SECS * 30 && !window.__pics) { const url = (d) => { const im = g.createImageData(400, 225); im.data.set(d); g.putImageData(im, 0, 0); return c2.toDataURL('image/png'); }; window.__pics = [full, bare, only, none].map(url); } if (on > 300) res.push([hid / on, on, extra.length]);
    }
    return res;
  }, [SECS]);
  const H = out.map((x) => x[0]).sort((a, b) => a - b), q = (k) => (100 * (H[Math.floor((H.length - 1) * k)] || 0)).toFixed(0); console.log(`${spec.padEnd(13)} hidden: half the time ${q(0.5)}%, one look in five over ${q(0.8)}%, worst ${q(1)}%   (${H.length} looks)`);
  if (shots) { const P = await page.evaluate(() => window.__pics || []); P.forEach((u, i) => fs.writeFileSync(`${shots}/${spec}_${i}.png`, Buffer.from(u.split(',')[1], 'base64'))); }
  if (shots) await page.screenshot({ path: `${shots}/${spec}.jpg`, type: 'jpeg' }); await page.close();
}
await b.close();
