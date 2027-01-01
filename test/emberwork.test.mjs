// (2.88.0) The Pyromancer's whole new kit (sim/emberwork.js). (2.83.0's lashes, Firefly, and the drawn line, the fan, the sigil, the row of cinders and the seed are gone.) node test/emberwork.test.mjs
import { World } from '../src/sim/world.js';
import { CONFIG } from '../src/config.js';
import { realmHero } from '../src/sim/realmhero.js';
import { EMBERS } from '../src/sim/emberwork.js';
World.prototype.qSoon = () => false; // (2.105.0) Q is driven by hand here, faster than anybody may press it: the half second between two of them is test/qfloor.test.mjs's
let good = 0; const bad = [], ok = (c, w) => { if (c) good++; else bad.push(w); };
const make = (level = 100) => { const w = new World({ seed: 5, mode: 'explore', cls: 'mage', save: realmHero({ cls: 'mage', spec: 'pyromancer', level, gear: 'typical', story: 'done' }) }), p = w.player; w.loadMap('greenwood', 'town'); w.enemies.length = 0; w.obstacles = []; p.x = p.px = 0; p.z = p.pz = 0; w.step(CONFIG.TICK); p.autoAttack = false; return w; };
const ev = [], run = (w, s) => { for (let i = 0; i < Math.round(s / CONFIG.TICK); i++) { w.player.hp = Math.max(w.player.stats.maxHp * 0.5, w.player.hp); w.step(CONFIG.TICK); for (const e of w.events) ev.push(e); w.events.length = 0; } };
const foe = (w, dx, dz, boss = false) => { const p = w.player, e = w.spawnEnemy('grunt', { x: p.x + dx, z: p.z + dz, level: 100 }); e.maxHp = e.hp = 1e15; e.noAcquire = true; e.def = Object.assign({}, e.def, { speed: 0, ...(boss ? { boss: true } : {}) }); e.state = 'idle'; run(w, 1.2); e.x = e.px = p.x + dx; e.z = e.pz = p.z + dz; e.state = 'idle'; e.stunT = 0; return e; };
const press = (w, slot, x, z) => w.command({ type: 'cast', sure: true, slot, x, z, free: true }), aim = (w, x, z) => w.command({ type: 'aim', x, z }), sig = (s, k) => ev.filter((e) => e.type === 'sig' && e.sig === s && (!k || e.k === k)), lost = (e) => 1e15 - e.hp, hyp = Math.hypot;
const point = (w, x, z, s) => { for (let t = 0; t < s; t += 0.1) { aim(w, x, z); run(w, 0.1); } }; // (her cursor, held there: 15 times a second in the game)
const fresh = (w) => { for (const k in w.player.cd) w.player.cd[k] = 0; w.player.mp = w.player.stats.maxMp; };
{ // Q: three throws
  const w = make(), p = w.player, a = foe(w, 9, 0), b = foe(w, 10.5, 1.5), c = foe(w, 15, 0), far = foe(w, -9, 0); w.mods.qBounces = 0; w.mods.pr = {}; ev.length = 0; const got = []; for (let i = 0; i < 3; i++) { const h = lost(a), hc = lost(c); press(w, 'q', a.x, a.z); run(w, 0.6); got.push([lost(a) - h, lost(c) - hc]); }
  const cast = ev.filter((e) => e.type === 'cast' && e.slot === 'q').map((e) => e.fx); ok(cast.join() === 'brand,crossfire,comet', `three of them: ${cast}`); ok(got.every((g) => g[0] > 0) && lost(b) > 0, 'each bursts on it, and on who is beside it'); ok(got[2][1] > got[0][1] * 1.5, 'only the comet itself reaches the one behind (a spark of the awakened skill may)'); ok(lost(far) === 0, 'and nobody at her back'); ok(a.burnStacks >= 6, `they burn: ${a.burnStacks}`);
  const q = make(); ev.length = 0; press(q, 'q', 5, 0); run(q, 0.2); ok(ev.some((e) => e.type === 'noTarget') && !(q.player.cd.q > 0.1), 'nobody there: nothing is spent');
}
{ // W: the whirl
  const w = make(), p = w.player, L = [foe(w, 6, 3), foe(w, 7, 2), foe(w, 8, 4)]; ev.length = 0; press(w, 'z', 7, 3); run(w, 0.4); const pr = w.whirlOf(); ok(pr && p.whirl, 'it is out'); point(w, 7, 3, 1.2); ok(hyp(pr.x - 7, pr.z - 3) < 2.2 && L.every((e) => hyp(e.x - pr.x, e.z - pr.z) < 2.4), `it goes where she points, and has them: ${L.map((e) => hyp(e.x - pr.x, e.z - pr.z).toFixed(1))}`);
  point(w, -5, 3, 1.4); ok(pr.x < 0 && L.every((e) => e.x < 3), `and takes them along: ${pr.x.toFixed(1)}, ${L.map((e) => e.x.toFixed(1))}`); const r0 = pr.radius; fresh(w); press(w, 'q', pr.x, pr.z); run(w, 0.5); ok(pr.n === 1 && pr.radius > r0, 'a Firebrand into it: bigger'); fresh(w); p.x = pr.x + 4; p.z = pr.z; press(w, 'e', pr.x - 4, pr.z); run(w, 0.3); ok(pr.n === 2 && !(p.cd.e > 0) && sig('whirl', 'through').length === 1, `Flamestep through it: bigger, and ready again (${pr.n}, ${p.cd.e})`);
  const h = lost(L[0]); press(w, 'z', 0, 0); run(w, 0.1); ok(!w.whirlOf() && !p.whirl && lost(L[0]) > h && L[0].airT > 0 && sig('whirl', 'burst')[0].n === 2, 'again: it bursts, and up they go'); 
  const blow = (n) => { const q = make(), e = foe(q, 3, 0); press(q, 'z', 3, 0); run(q, 0.5); const u = q.whirlOf(); u.n = n; e.burnT = 0; const g = lost(e); q.whirlBurst(u); return lost(e) - g; }; ok(blow(3) > blow(0) * 2, 'the bigger, the harder'); const z = make(); press(z, 'z', 4, 0); run(z, EMBERS.whirl.secs + 0.4); ok(!z.whirlOf() && !z.player.sigRe, 'left alone it bursts by itself');
}
{ // R: the torrent
  const w = make(), p = w.player, a = foe(w, 6, 0), b = foe(w, 0, 6); ev.length = 0; press(w, 'x', 6, 0); run(w, 0.5); ok(p.torrent && lost(a) > 0 && lost(b) === 0, 'it pours where she points'); w.command({ type: 'move', x: 0, z: -3 }); point(w, 0, 9, 0.7); ok(lost(b) > 0 && p.z < -1.5, 'it follows her cursor, and she walks'); const x = p.x, z = p.z; press(w, 'x', 0, 9); run(w, 0.4); ok(!p.torrent && p.z < z - 4 && sig('torrent', 'blast').length === 1, `again: it throws her back, ${(z - p.z).toFixed(1)} m`);
  const q = make(), f = foe(q, 5, 0); ev.length = 0; press(q, 'x', 5, 0); run(q, EMBERS.torrent.secs + 1.2); ok(sig('torrent', 'blast').length === 1 && Math.abs(q.player.x) < 0.2, 'left alone it ends in the blast, and she stays'); const k = make(), g = foe(k, 5, 0); press(k, 'x', 5, 0); run(k, 0.12); press(k, 'x', 5, 0); run(k, 0.3); ok(lost(g) > lost(f) * 0.45 && lost(g) < lost(f) * 1.1, `at once is a little less than the whole of it: ${(lost(g) / lost(f)).toFixed(2)}`);
}
{ // A: the volcano
  const w = make(), a = foe(w, 8, 0), b = foe(w, 14, 5), far = foe(w, -20, 0); ev.length = 0; press(w, 'w', 8, 0); run(w, 0.35); ok(w.volcanoOf() && a.airT > 0 && lost(a) > 0 && lost(b) === 0, 'it breaks out under them'); run(w, 3); ok(sig('volcano', 'splash').length >= 4 && lost(b) > 0 && lost(far) === 0, 'and throws lava at who is near'); const h = lost(b); fresh(w); press(w, 'w', 0, 0); run(w, 0.1); ok(!w.volcanoOf() && sig('volcano', 'top').length === 1 && !w.player.sigRe, 'again: it blows its top');
  const all = (t) => { const q = make(), e = foe(q, 8, 0, true); press(q, 'w', 8, 0); run(q, 0.4); if (t) { run(q, t); press(q, 'w', 0, 0); } run(q, 9); return lost(e); }, early = all(0.5), late = all(0); ok(early > late * 0.6 && early < late * 1.25, `early or late, much the same: ${(early / late).toFixed(2)}`);
}
{ // S: Combustion
  const w = make(), a = foe(w, 8, 0), b = foe(w, 9.5, 1), c = foe(w, -12, 0), d = foe(w, 0, 10); ev.length = 0; press(w, 'c', 0, 0); run(w, 0.4); ok(!lost(a) && !(w.player.cd.c > 0), 'with nothing burning it is ready again'); w.addBurn(a, 10); w.addBurn(c, 10); const s = [a, b, c, d].map(lost); a.burnDps = c.burnDps = 0; press(w, 'c', 0, 0); run(w, 0.35); ok(lost(a) > s[0] && lost(c) > s[2], 'everything burning goes up, all round her'); ok(lost(b) > s[1] && lost(d) === s[3], 'and burns who is beside it, and nobody else'); ok(w.player.cd.c > 1, 'then it rests');
}
{ // D: Blast Jump
  const w = make(), p = w.player, a = foe(w, 2, 0), b = foe(w, -9, 0); ev.length = 0; press(w, 'b1', -8, 0); run(w, 0.1); ok(lost(a) > 0 && a.airT > 0 && p.hideT > 0, 'they go up'); run(w, 0.6); ok(p.x < -7 && lost(b) > 0 && a.x > 2.2, `and she comes down where she points, in fire: ${p.x.toFixed(1)}, ${a.x.toFixed(1)}`);
}
{ // F: Backdraft, with the whirl
  const w = make(), L = [foe(w, 10, 7), foe(w, 14, -4), foe(w, 7, 0)]; press(w, 'z', 3, 0); run(w, 0.3); fresh(w); ev.length = 0; press(w, 'b2', 10, 0); run(w, 0.4 + 0.45); run(w, 0.3); const B = sig('backdraft', 'burst')[0]; ok(B && B.n === 3 && B.fires >= 1, `it breathes them in: ${JSON.stringify(B && [B.n, B.fires])}`); const u = w.whirlOf(); ok(u && u.n >= 1 && hyp(u.x - 10, u.z) < 3, 'and the whirl, which grows');
}
{ // Z: the Rolling Sun
  const w = make(), L = [foe(w, 5, 0.4), foe(w, 7, -0.6), foe(w, 9, 0)], big = foe(w, 6, 1, true); ev.length = 0; press(w, 'b3', 14, 0); run(w, 1.6); const T = sig('wheel', 'take'); ok(T.length >= 3, `it takes them along: ${T.length}`); run(w, 1.4); const B = sig('wheel', 'burst')[0]; ok(B && B.radius > 4.5 && B.n >= 3, 'and bursts the wider for them'); ok(L.every((e) => e.x > 11) && big.x < 7, `they went with it, the giant did not: ${L.map((e) => e.x.toFixed(1))}, ${big.x.toFixed(1)}`);
}
{ // X, and C while it lasts
  const w = make(220), p = w.player; w.practice = true; const a = foe(w, 4, 0), b = foe(w, 7, 0); ev.length = 0; press(w, 'en1', 4, 0); run(w, 0.3); ok(p.living, 'she is fire'); if (p.living) { w.command({ type: 'move', x: 12, z: 0 }); run(w, 2.2); ok(p.x > 11 && sig('living', 'touch').length >= 2, `through them, and quickly: ${p.x.toFixed(1)}`); press(w, 'en2', 4, 0); run(w, 0.3); ok(w.enlLinkReady() === true, 'and a second sun is to come'); run(w, 3); ok(!p.living && sig('living', 'out').length === 1 && sig('living', 'out')[0].pts.length === 2, 'it leaves her, and they go up'); }
}
if (bad.length) console.log(bad.map((b) => 'FAIL ' + b).join('\n')); console.log(`the Pyromancer's fire: ${good} passed, ${bad.length} failed`); process.exit(bad.length ? 1 : 0);
