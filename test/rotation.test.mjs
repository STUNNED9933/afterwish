// (skills rework, 14 December 2026) Every subclass on MapleStory's 2-minute cycle (sim/rotation.js, docs/design/skills-rotation.md).
// Ko Ko: "balanced around having 1 good rotation ending with a ultimate attack with like 120 seconds cooldown ... The basic
// skills will be used as rotation as filler before the ultimate finisher."
import { World } from '../src/sim/world.js';
import { CONFIG } from '../src/config.js';
import { SPECS, SPEC_IDS } from '../src/sim/talents.js';
import { ROTATION, BURST, rotHold } from '../src/sim/rotation.js';
let pass = 0, fail = 0;
const ok = (c, name, extra = '') => { if (c) pass++; else { fail++; console.log('FAIL ' + name + (extra ? '  ' + extra : '')); } };
ok(SPEC_IDS.every((id) => ROTATION[id]), 'all twelve subclasses are on the cycle', SPEC_IDS.filter((id) => !ROTATION[id]).join(','));
for (const id of SPEC_IDS) {
  const w = new World({ seed: 2, mode: 'explore', cls: SPECS[id].cls, save: { v: 2, level: 200, enlight: 2 } });
  w.command({ type: 'chooseSpec', id }); w.step(CONFIG.TICK); w.command({ type: 'autoTalents' }); w.step(CONFIG.TICK);
  const k = w.kit, p = w.player;
  ok(k.en2.burstBuff && k.en2.cd === 120 && k.en2.burstBuff.dur === BURST.dur && w.abilityCooldown('en2') === 120, `${id}: C is the burst, every 2 minutes`, `${k.en2.cd} ${w.abilityCooldown('en2')}`);
  ok(k.en1.realCd && k.en1.cd === 60 && k.e.cd <= 6, `${id}: X every minute, the dash every few seconds`, `${k.en1.cd} ${k.e.cd}`);
  if (k.r.realCd) ok(k.r.cd === 120 && w.abilityCooldown('r') === 120, `${id}: its ultimate every 2 minutes, with the burst`);
  // the ultimate waits for the burst: a form opens it, a finisher ends it
  if (k.r.realCd) {
    p.burstT = 0;
    const before = rotHold(w, 'r');
    p.burstT = w.time + (k.r.opener ? 29 : 10);
    ok(before && !rotHold(w, 'r'), `${id}: its ultimate is played with the burst (${k.r.opener ? 'opening' : 'ending'} it)`);
  }
  // nothing on a minute or longer is skipped by the cooldown-reset chance, and levels never change its pace
  w.loadMap('spire', 'x'); w.map.safe = false; for (const e of w.enemies) e.dead = true;
  const foe = w.spawnEnemy('grunt', { level: 200 }); foe.x = foe.px = p.x + 3; foe.z = foe.pz = p.z; foe.maxHp = foe.hp = 1e15; foe.state = 'recover'; foe.t = 1e9;
  p.stats.cdReset = 1; p.cd.en1 = 0; p.castLock = 0;
  w.command({ type: 'cast', sure: true, slot: 'en1', x: foe.x, z: foe.z }); for (let i = 0; i < 40 && !(p.cd.en1 > 0); i++) w.step(CONFIG.TICK);
  ok(p.cd.en1 > 55, `${id}: a minute skill always waits its minute`, `${p.cd.en1}`);
}
console.log(`rotation: ${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
