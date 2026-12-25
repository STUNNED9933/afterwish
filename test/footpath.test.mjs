// (2.55.0) The way a hero walks (src/sim/footpath.js). Ko Ko, 25 December 2026: "sometimes the player can get stuck trying to walk due to bad pathing that keeps trying to walk the
// same way despite not being able to squeeze between blocking objects". node test/footpath.test.mjs
import { World } from '../src/sim/world.js';
import { MAPS } from '../src/sim/maps.js';
import { realmHero } from '../src/sim/realmhero.js';
import { CONFIG } from '../src/config.js';
let good = 0, bad = 0; const ok = (c, what, more = '') => { if (c) good++; else { bad++; console.log('FAIL', what, more); } };
const T = CONFIG.TICK * 2, make = (id) => { const w = new World({ seed: 7, mode: 'explore', cls: 'warrior', save: realmHero({ cls: 'warrior', spec: 'samurai', level: 200, gear: 'typical', story: 'done' }) }); w.loadMap(id, 'town'); w.camps = []; return w; };
const walk = (w, to, secs) => { const p = w.player; w.command({ type: 'move', ...to }); let t = 0; do { w.enemies = []; w.step(T); w.events.length = 0; t += T; } while (p.moveTarget && t < secs); return { t, off: Math.hypot(p.x - to.x, p.z - to.z) }; };
{ // two posts with a gap a slimmer body fits and the hero does not, in a wall with a way round
  const w = make('greenwood'), p = w.player, r = p.radius, half = r * 0.93;
  w.obstacles = []; for (let k = 0; k < 6; k++) for (const s of [-1, 1]) w.obstacles.push({ shape: 'circle', x: 0, z: s * (half + 0.7 + k * 1.3), r: 0.7, kind: 'npc', id: `${s}${k}` });
  p.x = p.px = -5; p.z = p.pz = 0;
  ok(w.lineFree(-5, 0, 5, 0, r * 0.85) && !w.walkLine(-5, 0, 5, 0, r), 'a gap narrower than the hero is no way through');
  const W = walk(w, { x: 5, z: 0 }, 12); ok(W.off < 0.3, 'the hero goes round it, and gets there', JSON.stringify(W));
  w.obstacles = w.obstacles.map((o) => ({ ...o, z: o.z + Math.sign(o.z) * r * 0.25 })); p.x = p.px = -5; p.z = p.pz = 0;
  const S = walk(w, { x: 5, z: 0 }, 12); ok(S.off < 0.3 && S.t < 10 / p.stats.ms + 0.4, 'a gap they fit is walked straight through', JSON.stringify(S));
}
{ // a spot shut in on every side: as near as it goes, and it is let go at once
  const w = make('greenwood'), p = w.player; w.obstacles = []; for (let i = 0; i < 16; i++) w.obstacles.push({ shape: 'circle', x: Math.cos(i * 0.3927) * 3, z: Math.sin(i * 0.3927) * 3, r: 0.7, kind: 'x', id: 'r' + i });
  p.x = p.px = -9; p.z = p.pz = 0; const W = walk(w, { x: 0, z: 0 }, 12);
  ok(!p.moveTarget && W.off < 4.8 && W.t < 6, 'a place nobody can get into: walked up to, then given up', JSON.stringify(W));
}
// every map: clicks between places that can be reached, half of them hard by something solid
let clicks = 0; const lost = [];
for (const id of Object.keys(MAPS)) {
  if (MAPS[id].arena) continue; const w = make(id), p = w.player; if (w.map.id !== id) continue;
  let s = 77; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  for (let k = 0; k < 6; k++) {
    let a, c, way = null;
    for (let q = 0; q < 60 && !way; q++) {
      if (k % 2 && w.obstacles.length) { const o = w.obstacles[Math.floor(rnd() * w.obstacles.length)], t = rnd() * 6.28, r = (o.shape === 'box' ? Math.hypot(o.hw, o.hd) : o.r) + p.radius + 0.1; a = { x: o.x + Math.cos(t) * r, z: o.z + Math.sin(t) * r }; } else a = { x: (rnd() - 0.5) * 1.6 * w.radius, z: (rnd() - 0.5) * 1.6 * w.radius };
      const t = rnd() * 6.28, d = 4 + rnd() * 16; c = { x: a.x + Math.cos(t) * d, z: a.z + Math.sin(t) * d };
      if (Math.hypot(a.x, a.z) > w.radius - 2 || Math.hypot(c.x, c.z) > w.radius - 2 || w.solidAt(a.x, a.z, p.radius) || w.solidAt(c.x, c.z, p.radius)) continue;
      const P = w.footPath(a.x, a.z, c.x, c.z, p.radius); if (P && !P.short) way = P;
    }
    if (!way) continue; clicks++;
    let L = 0, x = a.x, z = a.z; for (const q of way) { L += Math.hypot(q.x - x, q.z - z); x = q.x; z = q.z; }
    p.x = p.px = a.x; p.z = p.pz = a.z; p.moveTarget = null; p.navPath = null; const W = walk(w, c, (L / p.stats.ms) * 1.5 + 1);
    if (w.map.id !== id) { w.loadMap(id, 'town'); w.camps = []; continue; } // (it went through a portal)
    if (W.off > 0.8) lost.push(`${id} ${W.off.toFixed(1)} m short`);
  }
}
ok(clicks > 500 && !lost.length, `${clicks} clicks on every map, each walked to in good time`, lost.join(', '));
console.log(`footpath: ${good} passed, ${bad} failed`);
process.exit(bad ? 1 : 0);
