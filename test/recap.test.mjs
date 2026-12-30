// (2.102.1) What knocked you out says what each blow was. One that landed when the boss was already at its next said only "The Herald".    node test/recap.test.mjs
import { World } from '../src/sim/world.js';
import { realmHero } from '../src/sim/realmhero.js';
let pass = 0, fail = 0; const ok = (c, n, x = '') => { if (c) pass++; else { fail++; console.log('FAIL ' + n + '  ' + x); } };
for (const [map, level] of [['frozencourt', 100], ['gatehouse', 40], ['cradle', 90]]) {
  const m = realmHero({ cls: 'warrior', spec: 'bulwark', level, gear: 'typical', story: true, seed: 1 }), w = new World({ seed: 2, mode: 'explore', cls: 'warrior', save: m.save || m }); if (!w.loadMap || !w.map) continue; w.loadMap(map, null);
  let n = 0, bare = 0, all = 0; const said = new Set();
  for (let i = 0; i < 60 * 200 && n < 5; i++) { // (somebody who walks up and only swings)
    const b = w.enemies.find((e) => e.def.boss && !e.dead); if (b && i % 20 === 0) w.command({ type: 'attack', id: b.id }); w.step(1 / 60);
    for (const e of w.events) if (e.type === 'bossLife' && e.recap) { n++; for (const k of e.recap.blows) { all++; if (k.who && !k.look) bare++; said.add(k.look); } } w.events.length = 0;
  }
  if (all) ok(bare === 0, `${map}: every blow with a name says what it was`, `${bare} of ${all}: ${[...said].join(' | ')}`);
}
ok(pass > 0, 'somebody was knocked out');
console.log(`recap: ${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
