// (2.16.8) The Assassin's Slip: a blink (Ambush, There and Back, Shadow Swap's swap) leaves her untouchable for a moment.
// Ko Ko: "assassins should have defensive tools like i-frames/dodge frame to help survivability".
import { World, SLIP } from '../src/sim/world.js';
import { CONFIG } from '../src/config.js';
import { geared } from './balance.mjs';
let pass = 0, fail = 0;
const ok = (c, name, info = '') => { if (c) pass++; else { fail++; console.log('FAIL ' + name + (info ? '  ' + info : '')); } };
const T = CONFIG.TICK;
const mk = (spec, cls) => {
  const w = new World({ seed: 3, mode: 'explore', cls, save: geared(cls, 100, 4) });
  w.step(T); w.command({ type: 'chooseSpec', id: spec }); w.step(T); w.command({ type: 'autoTalents' }); w.step(T);
  w.loadMap('greenwood', 'town'); for (let i = 0; i < 100; i++) w.step(T);
  w.player.arriveT = 0;
  return w;
};
{
  const w = mk('assassin', 'rogue'), p = w.player;
  const e = w.spawnEnemy('wolf', { x: p.x + 5, z: p.z, level: 100 });
  w.player.cd.e = 0; w.castAbility('e', e.x, e.z);
  ok(p.evadeT > 0 && Math.abs(p.evadeT - SLIP) < 0.05, 'Ambush: Slip (untouchable for a moment)', p.evadeT);
  const hp = p.hp;
  const r = w.hitPlayer(p.stats.maxHp * 0.5, { parryable: false, src: e });
  ok(r === 'dodged' && p.hp === hp, '...a blow in it passes through her', `${r} ${hp} -> ${p.hp}`);
  for (let i = 0; i < (SLIP + 0.1) / T; i++) w.step(T);
  const r2 = w.hitPlayer(p.stats.maxHp * 0.1, { parryable: false, src: e });
  ok(r2 !== 'dodged' && p.hp < hp, '...and after it, blows land again', r2);
}
{
  const w = mk('shadowdancer', 'rogue'), p = w.player;
  const e = w.spawnEnemy('wolf', { x: p.x + 5, z: p.z, level: 100 });
  if (w.kit.e && w.kit.e.type === 'dash') { w.player.cd.e = 0; w.castAbility('e', e.x, e.z); }
  ok(!(p.evadeT > 0), 'the Assassin\'s own: another subclass\'s dash has no Slip');
}
console.log(`slip: ${pass} passed, ${fail} failed`);
if (fail) process.exitCode = 1;
