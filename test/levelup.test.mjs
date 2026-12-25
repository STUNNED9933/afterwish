// (2.61.0) A level makes a hero stronger. With nothing done by hand (no stat points placed, no skill raised, the same gear worn) attack, health and
// Combat Power never fall when a level comes. A newcomer's attack went 37, 22, 16, 14 ... 9 from level 1 to 9.
import { World } from '../src/sim/world.js';
import { CONFIG } from '../src/config.js';
import { steadyRatings } from '../src/power.js';
import { realmHero } from '../src/sim/realmhero.js';
import { AP_AUTO_UNTIL } from '../src/sim/apstats.js';
let pass = 0, fail = 0;
const check = (name, ok, why = '') => { if (ok) pass++; else { fail++; console.log('FAIL', name, why); } };
const one = (w) => { const p = w.player; for (const s in p.equipped) if (p.equipped[s]) p.equipped[s] = Object.assign({}, p.equipped[s]); };
for (const cls of ['warrior', 'archer', 'rogue', 'mage']) for (const start of [1, 24, 52, 88, 120]) {
  const w = new World({ seed: 3, cls, mode: 'explore', ...(start > 1 ? { save: realmHero({ cls, spec: start >= 30 ? { warrior: 'berserker', archer: 'windrunner', rogue: 'assassin', mage: 'frostbinder' }[cls] : undefined, level: start, seed: 1 }) } : {}) });
  w.loadMap('town', 'start'); w.step(CONFIG.TICK); one(w);
  const p = w.player, wear = Object.assign({}, p.equipped);
  const read = () => { w.recalcStats(); const r = steadyRatings(w); return { lv: p.level, ad: p.stats.ad, hp: p.stats.maxHp, cp: r.cp}; };
  let was = read(), low = '';
  for (let k = 0; k < 12; k++) {
    const need = p.level; for (let i = 0; i < 200000 && p.level === need; i++) w.gainExp(Math.max(1, need * need * 20));
    p.equipped = Object.assign({}, wear); // (a milestone's gift is not put on)
    const is = read();
    if (is.ad < was.ad * 0.993 || is.hp < was.hp || is.cp < was.cp * 0.998) /* (a level's own five points, waiting, may hold it level for a moment) */ low ||= `level ${was.lv} to ${is.lv}: attack ${was.ad} to ${is.ad}, health ${was.hp} to ${is.hp}, power ${was.cp} to ${is.cp}`;
    was = is;
  }
  check(`${cls} from level ${start}: twelve levels, never weaker for one`, !low, low);
  if (start === 1) check(`${cls}: the points place themselves to level ${AP_AUTO_UNTIL}, and wait after`, p.ap.free === 5 * (p.level - AP_AUTO_UNTIL), `${p.ap.free} at level ${p.level}`);
  const free = p.ap.free, before = p.stats.ad;
  w.command({ type: 'apAuto' }); w.runCommands();
  if (free) check(`${cls} at ${p.level}: placing them is worth doing`, p.stats.ad > before, `${before} to ${p.stats.ad}`);
}
console.log(`levelup: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
