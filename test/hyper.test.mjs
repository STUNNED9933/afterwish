// (level 200) Hyper Stats (sim/hyper.js): points from levels past 100, a cost ladder per stat, cleaning a save.
//   node test/hyper.test.mjs
import './helpers/legacy-skills.mjs'; // (skills rework) the old way of opening skills, for checks written before the tree
import { HYPER, HYPER_IDS, HYPER_COST, HYPER_MAX, hyperPointsAt, hyperSpentOn, hyperSpent, hyperFree, hyperNextCost, cleanHyper, hyperResetCost, hyperText } from '../src/sim/hyper.js';
let pass = 0, fail = 0;
const ok = (c, name, extra = '') => { if (c) pass++; else { fail++; console.log('FAIL ' + name + (extra !== '' ? '  ' + extra : '')); } };

ok(HYPER_IDS.length === 11 && HYPER_IDS.includes('ied') && HYPER_MAX === 15 && HYPER_COST.join() === '1,2,4,8,10,15,20,25,30,35,50,65,80,95,110', 'eleven stats (Ignore Defence too), fifteen levels, MapleStory\'s ladder');
ok(hyperPointsAt(100) === 0 && hyperPointsAt(101) === 10 && hyperPointsAt(120) === 200 && hyperPointsAt(121) === 212 && hyperPointsAt(200) === 1400, 'points from level 101: 10 a level, then 12, 14, 16, 18', hyperPointsAt(200));
ok(hyperSpentOn(15) === 550 && hyperSpentOn(15) * 10 > hyperPointsAt(200) * 3, 'one stat maxed is 550; level 200 maxes about two and a half of ten');
ok(hyperPointsAt(200) < hyperSpentOn(15) * 3 && hyperPointsAt(200) > hyperSpentOn(15) * 2, '...not three');
ok(HYPER.crit.per(15) === 25 && HYPER.boss.per(15) === 55 && HYPER.dmg.per(15) === 45 && HYPER.guard.per(15) === 15, 'the tops: crit 25%, boss 55%, damage 45%, guard 15%');
ok(hyperText('crit', 5) === '+5% crit chance' && hyperText('haste', 3) === '+1.5% chance a skill has no cooldown', 'in words');
ok(hyperNextCost({ crit: 2 }, 'crit') === 4 && hyperNextCost({ crit: 15 }, 'crit') === null && hyperNextCost({}, 'boss') === 1, 'the next level\'s cost');
ok(hyperFree(130, { crit: 10 }) === hyperPointsAt(130) - hyperSpentOn(10), 'points left');
{
  const c = cleanHyper({ crit: 15, boss: 15, dmg: 15, nope: 3, hp: -2 }, 150);
  ok(!('nope' in c) && !('hp' in c) && hyperSpent(c) <= hyperPointsAt(150), 'a save cleaned: unknown and negative gone, never more spent than earned', JSON.stringify(c));
  ok(Object.keys(cleanHyper({ crit: 99 }, 200)).length === 1 && cleanHyper({ crit: 99 }, 200).crit === 15, 'a stat never past 15');
  ok(JSON.stringify(cleanHyper({ crit: 3 }, 99)) === '{}', 'below 101, nothing');
}
ok(hyperResetCost(0) === 10000 && hyperResetCost(1) === 20000 && hyperResetCost(20) === hyperResetCost(10), 'a reset costs gold, doubling, then holding');
{
  const m = { crit: 0, critMult: 0, adPct: 0, hpPct: 0, haste: 0, dmgTaken: 0 }; // (2.56.0: haste's is cdResetPct, 0.5 a level)
  for (const k of HYPER_IDS) HYPER[k].apply(m, HYPER[k].per(15));
  ok(m.crit === 25 && Math.abs(m.critMult - 0.15) < 1e-9 && Math.abs(m.bossDmg - 0.55) < 1e-9 && Math.abs(m.hyperDmg - 0.45) < 1e-9 && Math.abs(m.adPct - 0.15) < 1e-9 && Math.abs(m.hpPct - 0.3) < 1e-9 && Math.abs(m.mpPct - 0.3) < 1e-9 && Math.abs(m.cdResetPct - 7.5) < 1e-9 && Math.abs(m.dmgTaken - 0.15) < 1e-9 && Math.abs(m.hyperExp - 0.15) < 1e-9, 'each lands on its mod');
}
console.log(`hyper: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
