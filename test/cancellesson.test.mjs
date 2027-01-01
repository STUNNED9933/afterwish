// (2.76.0) node test/cancellesson.test.mjs: the lesson in animation cancelling (ui/cancellesson.js): every path is given skills it can stand still and hit with, the graph is drawn from what happened, and it is kinder only there
globalThis.document = globalThis.document || { createElement: () => ({ style: {}, classList: { add() {}, remove() {}, toggle() {} }, setAttribute() {}, appendChild() {} }), body: { appendChild() {}, classList: { add() {}, remove() {} } } };
const { lessonSkills, linePath, PAGES, lessonList } = await import('../src/ui/cancellesson.js');
const { World } = await import('../src/sim/world.js'), { CONFIG } = await import('../src/config.js'), { SPECS } = await import('../src/sim/talents.js'), { geared } = await import('./balance.mjs');
let bad = 0; const ok = (n, v, x = '') => { console.log(`${v ? 'ok  ' : 'FAIL'} ${n}${v ? '' : '  ' + x}`); if (!v) bad++; };
ok('a quick one, then the two slowest', lessonSkills([{ slot: 'q', cast: 0 }, { slot: 'w', cast: 0.2 }, { slot: 'c', cast: 0.6 }, { slot: 'x', cast: 0.5 }]).join() === 'q,c,x');
ok('with one slow skill, the quick one again', lessonSkills([{ slot: 'q', cast: 0 }, { slot: 'c', cast: 0.6 }]).join() === 'q,c,q');
ok('the graph steps up as the damage lands', linePath([[0, 0], [0.5, 50], [1, 100]], 100, 100, 1, 100) === 'M0 100H0H50V50H100V0', linePath([[0, 0], [0.5, 50], [1, 100]], 100, 100, 1, 100));
ok('slowly once, then on the beat, then three', PAGES.map((p) => p.n).join() === '2,2,3' && PAGES[0].slow && !PAGES[1].slow);
for (const spec of Object.keys(SPECS)) {
  if (SPECS[spec].cls === 'mender') { ok(`${spec}: no slow skill to hide, and the lesson says so`, /world\.cls === 'mender'\) \{ hud\.hint/.test((await import('node:fs')).readFileSync(new URL('../src/main.js', import.meta.url), 'utf8'))); continue; } // (2.102.0)
  const cls = SPECS[spec].cls, save = geared(cls, 60, 3); save.spec = spec;
  const make = () => { const w = new World({ mode: 'explore', cls, seed: 5, save: JSON.parse(JSON.stringify(save)), castTimes: true }); w.enemies.length = 0; w.obstacles = []; w.recalcStats(); w.manaCost = () => 0; return w; };
  const w = make(), S = lessonSkills(lessonList(w));
  const casts = S.slice(1, 2).map((s) => w.castTimeOf(s));
  ok(`${spec}: three skills (${S.join()}), the second worth hiding`, S.length === 3 && casts[0] >= 0.3, `${casts}`);
  const v = make(), p = v.player, e = v.spawnEnemy('wolf', { x: p.x + 2, z: p.z, level: 60 }); e.def = Object.assign({}, e.def, { speed: 0, dummy: true }); e.hp = e.maxHp = 1e12;
  const at = { x: e.x, z: e.z }, seen = []; v.command({ type: 'cancelWatch', on: true }); p.autoAttack = false;
  const step = (s) => { for (let t = 0; t < s; t += CONFIG.TICK) { e.x = e.px = at.x; e.z = e.pz = at.z; v.step(CONFIG.TICK); for (const ev of v.events) if (ev.type === 'blow') seen.push([ev.k, v.time]); v.events.length = 0; } };
  step(1.5); const t0 = v.time; v.command({ type: 'cast', sure: true, slot: S[0], x: at.x, z: at.z }); for (let i = 0; i < 60 && !seen.some((x) => x[0] === S[0]); i++) step(CONFIG.TICK);
  const a = seen.find((x) => x[0] === S[0]); step(0.05); v.command({ type: 'cast', sure: true, slot: S[1], x: at.x, z: at.z }); step(0.12);
  const b = seen.find((x) => x[0] === S[1] && x[1] >= t0);
  ok(`${spec}: on the beat, the slow one goes off inside the quick one`, a && b && b[1] - a[1] < 0.2, JSON.stringify(seen));
}
const w = new World({ mode: 'arena', practice: true, cls: 'warrior', seed: 3 }), was = w.cancelWindow(); w.practice.easy = 0.16;
ok('kinder in the lesson', Math.abs(w.cancelWindow() - was - 0.16) < 1e-9); const f = new World({ mode: 'explore', cls: 'warrior', seed: 3 }); ok('...and nowhere else', f.cancelWindow() === was);
console.log(bad ? `${bad} failed` : 'all passed'); process.exit(bad ? 1 : 0);
