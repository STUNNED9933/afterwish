// (2.102.0) What a card says is how long it lasts. Every Limit Break grew to thirty seconds and ten cards went on saying twelve, with "It lasts 30 seconds" on the line below. And no two
// classes may have a skill of the same name: the short words, the sounds and the lessons go by the name, so the second one shows and plays the first one's.
//   node test/formwords.test.mjs
import { World } from '../src/sim/world.js';
import { realmHero } from '../src/sim/realmhero.js';
import { SPECS } from '../src/sim/talents.js';
import { CLASSES } from '../src/sim/classes.js';
import { SKILL_SHORT } from '../src/ui/skillshort.js';
let pass = 0, fail = 0; const ok = (c, n, x = '') => { if (c) pass++; else { fail++; console.log('FAIL ' + n + '  ' + x); } };
const whose = {};
for (const [spec, S] of Object.entries(SPECS)) {
  if (!CLASSES[S.cls]) continue;
  const made = realmHero({ cls: S.cls, spec, level: 200, gear: 'typical', story: true, seed: 7 }), w = new World({ seed: 1, mode: 'explore', cls: S.cls, save: made.save || made });
  for (const a of Object.values(w.kit)) if (a && a.name) (whose[a.name] ||= new Set()).add(S.cls);
  const role = JSON.stringify(w.kit.r).match(/It lasts (\d+) seconds/), says = /\b(?:for|and for) (\d+) seconds (?:it|you|two|:)|(?:Phoenix|Saint|Grove|Ascendant|ship|beside you) for (\d+) seconds/.exec(w.kit.r.desc || ''), n = says && +(says[1] || says[2]);
  w.loadMap('spire', null); w.step(1 / 60); const p = w.player, extra = w.mods.formTime || 0; p.mp = 9999; for (const k in p.cd) p.cd[k] = 0;
  const e = w.enemies.find((q) => !q.dead); e.x = p.x + 3; e.z = p.z; e.maxHp = e.hp = 1e15;
  w.command({ type: 'cast', sure: true, slot: 'r', x: p.x + 3, z: p.z }); let t = 0; for (let i = 0; i < 60 * 45; i++) { w.step(1 / 60); p.hp = p.stats.maxHp; p.mp = 999; if (p.form) t += 1 / 60; else if (t) break; }
  if (role && t) ok(t >= +role[1] - 0.2 && t <= +role[1] + 12, `${spec}: the Limit Break lasts what its card says, or longer with talents`, `${t.toFixed(1)} s (${extra} more), the card ${role[1]}`);
  if (role && n) ok(n === +role[1], `${spec}: both lines of the card say the same`, `${n} and ${role[1]}`);
  const short = SKILL_SHORT[w.kit.r.name] || '', m = /(\d+) seconds/.exec(short); if (role && m) ok(+m[1] === +role[1], `${spec}: and so do the short words`, short);
}
for (const [n, c] of Object.entries(whose)) ok(c.size === 1, `"${n}" is one class's skill`, [...c].join(' and '));
console.log(`formwords: ${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
