// (2.20.0) The Echo Gauntlet below level 100 (sim/gauntlet.js G_LOW): each boss's health at level 100, and the curve
// that carries it down to level 30, fitted so the median floor takes GAUNTLET.floorSecs at every level.
//   node tools/glow.mjs            measure only
//   node tools/glow.mjs --fit      refit the curve and rewrite the table      ROUNDS=3 SPECS=... BOSSES=... MAX=300
import '../test/helpers/legacy-skills.mjs';
import fs from 'node:fs';
process.env.MAX = process.env.MAX || '300';
const { gfight } = await import('./bossttk.mjs');
const { G_POOL, G_TUNE, G_LOW, GAUNTLET } = await import('../src/sim/gauntlet.js');
const { World } = await import('../src/sim/world.js');
const { CONFIG } = await import('../src/config.js');
const { geared } = await import('../test/balance.mjs');
const MAX = Number(process.env.MAX);
const specs = (process.env.SPECS || 'berserker,sharpshooter,assassin,pyromancer').split(',');
const bosses = (process.env.BOSSES || G_POOL.filter((_, i) => i % 4 === 0).join(',')).split(',');
const EVEN = process.argv.includes('--even'); // the World Boss's bar: every level from 30 to 200
const levels = (process.env.LEVELS ? process.env.LEVELS.split(',').map(Number) : (EVEN ? G_LOW.even : G_LOW.curve).map(([lv]) => lv)).filter((lv) => EVEN || lv < 100);
const fit = process.argv.includes('--fit');
const median = (a) => { const s = a.slice().sort((x, y) => x - y); return s[s.length >> 1]; };
// each boss's health at level 100, as a floor has it there (made at 100, the fitted share of it)
function hp100() {
  const out = {};
  for (const type of G_POOL) {
    const w = new World({ seed: 5, mode: 'explore', cls: 'warrior', save: geared('warrior', 100, 4) });
    w.step(CONFIG.TICK); w.loadMap('gauntlet', 'town'); w.step(CONFIG.TICK);
    const e = w.spawnEnemy(type, { level: 100, x: 0, z: 0 });
    out[type] = Math.round(e.maxHp * (G_TUNE[type] || [1, 1])[0]);
  }
  return out;
}
function measure(lv) {
  const runs = [];
  for (const type of bosses) for (const spec of specs) { const r = gfight(spec, type, lv, 11, EVEN); runs.push(r.dead ? r.secs : MAX * 2); }
  return { med: median(runs), lost: runs.filter((r) => r >= MAX * 2).length, n: runs.length, lo: Math.min(...runs), hi: Math.max(...runs) };
}
function write() {
  const file = new URL('../src/sim/gauntlet.js', import.meta.url).pathname, src = fs.readFileSync(file, 'utf8');
  const a = src.indexOf('// @g-low ('), b = src.indexOf('// @g-low-end');
  const body = `// @g-low (tools/glow.mjs rewrites from here to the end marker)\nexport const G_LOW = { hp100: { ${Object.entries(G_LOW.hp100).map(([k, v]) => `${k}: ${v}`).join(', ')} }, curve: [${G_LOW.curve.map(([lv, k]) => `[${lv}, ${+k.toPrecision(4)}]`).join(', ')}], even: [${G_LOW.even.map(([lv, k]) => `[${lv}, ${+k.toPrecision(4)}]`).join(', ')}] };\n`;
  fs.writeFileSync(file, src.slice(0, a) + body + src.slice(b));
}
if (fit) { Object.assign(G_LOW.hp100, hp100()); write(); }
const target = Number(process.env.TARGET) || GAUNTLET.floorSecs;
for (let round = 0; round < (fit ? Number(process.env.ROUNDS) || 3 : 1); round++) {
  let worst = 0;
  for (const lv of levels) {
    const m = measure(lv), k = Math.max(0.1, Math.min(10, target / Math.max(1, m.med)));
    console.log(`round ${round + 1} level ${String(lv).padStart(3)}  median ${m.med.toFixed(0).padStart(4)} s of ${target}  (${m.lo.toFixed(0)} to ${m.hi.toFixed(0)}, ${m.lost}/${m.n} not won)${fit ? `  -> x${k.toFixed(2)}` : ''}`);
    if (fit) { const row = (EVEN ? G_LOW.even : G_LOW.curve).find((c) => c[0] === lv); row[1] *= Math.pow(k, round < 2 ? 1 : 0.8); worst = Math.max(worst, Math.abs(Math.log(k))); }
  }
  if (!fit) break;
  write();
  if (worst < Math.log(1.12)) break;
}
if (!EVEN && fit) { for (const c of G_LOW.curve) { const e = G_LOW.even.find((x) => x[0] === c[0]); if (e && c[0] < 100) e[1] = c[1]; } write(); } // the World Boss's bar below 100 is the Gauntlet's
const top = EVEN ? { med: 0, lo: 0, hi: 0, lost: 0, n: 0 } : measure(100);
if (!EVEN) console.log(`level 100 (unchanged): median ${top.med.toFixed(0)} s (${top.lo.toFixed(0)} to ${top.hi.toFixed(0)}, ${top.lost}/${top.n} not won)`);
