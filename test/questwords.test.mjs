// (2.59.0) Every quest's line reads as a sentence a player can act on. "Find the 2 glimmers of the Fen's glimmers read",
// "of the old records in The Drowned Archive", "Barkmans", "Mote of Lights" and "12 The Veileds" were all in the game.
import { goalText, plural } from '../src/ui/hud.js';
import { QUESTS } from '../src/sim/story.js';
import { ENEMIES } from '../src/sim/defs.js';
let pass = 0, fail = 0;
const check = (name, ok, why = '') => { if (ok) pass++; else { fail++; console.log('FAIL', name, why); } };
const DO = /^(Defeat|Travel|Find|Read|Bring|Look|Ask|Clear|Upgrade|Catch|Take|Choose|Draw|Reach|Finish|Open|Beat|Give|Press|Weave|Make|Mend|Win|Spend|Raise|Use|Learn|Fight|Wear|Build|Talk|Walk|Collect|Lay|Help)\b/;
for (const [id, q] of Object.entries(QUESTS)) {
  const t = goalText({ ...q, id });
  check(`${id} begins with what to do`, DO.test(t), t);
  check(`${id} has no holes in it`, !/undefined|null|NaN|\[object| {2}|\d The /.test(t), t);
  check(`${id}: words in the plural`, !/\b\w*(borns|bounds|mans|wifes|glasss|wovens)\b|\bof (Light|light)s\b/.test(t), t);
  check(`${id} fits its card`, t.length <= 190, `${t.length} letters`);
}
for (const e of Object.values(ENEMIES)) if (!e.boss) check(`more than one ${e.name}`, !/(mans|wifes|borns|bounds|wovens)$|^The (Veiled|Unnamed|Answered)/.test(plural(e.name)), plural(e.name));
// (2.78.0) Tollan said "undefined (More at level 12.)": he and the eleven others had no words for a day without a lesson
const { NPCS } = await import('../src/sim/story.js');
for (const [id, n] of Object.entries(NPCS)) { check(`${id} has a first word`, typeof n.greet === 'string' && n.greet.length > 8); check(`${id} has words for a quiet day`, typeof (n.idle || n.after) === 'string'); }
console.log(`questwords: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
