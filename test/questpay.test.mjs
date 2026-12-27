// (2.77.2) Every quest is worth doing at the level it is offered, and can be done then. Ko Ko, 28 December 2026: "please make sure all quests'
// rewards are worthy and doable at their assigned level", and of Haven Grows: "properly arranged so that its payout is on time".
//   node test/questpay.test.mjs      (the whole list: node tools/quests/audit.mjs --all)
import { execFileSync } from 'node:child_process';
import { QUESTS } from '../src/sim/story.js';
import { World } from '../src/sim/world.js';
import { wearLevel, tierFor, GEAR_TIERS } from '../src/sim/gear.js';
let pass = 0, fail = 0;
const ok = (c, name, extra = '') => { if (c) pass++; else { fail++; console.log('FAIL ' + name + (extra !== '' ? '  ' + extra : '')); } };
const out = execFileSync(process.execPath, ['tools/quests/audit.mjs'], { encoding: 'utf8', maxBuffer: 1e8 });
const look = out.split('\n').filter((l) => l.startsWith('LOOK'));
ok(/\d{3} quests/.test(out), 'every quest was looked at', out.slice(-100));
ok(look.length === 0, 'none waits for a later quest, sends a hero too far up, or pays less than its own kills', '\n' + look.join('\n'));
// a quest done once gives gear of a rarity worth wearing by its level
const floor = (L) => (L >= 90 ? 5 : L >= 60 ? 4 : L >= 30 ? 3 : L >= 10 ? 2 : 0);
const low = Object.entries(QUESTS).filter(([, q]) => !q.retired && !q.repeat && !q.daily && !q.weekly && !q.perTier && q.reward && q.reward.item != null && q.reward.item < floor(q.level)).map(([id, q]) => `${id} L${q.level}: ${q.reward.item}`);
ok(low.length === 0, 'gear from a quest is never below what its level wears', low.join(', '));
// and it lasts: near the end of a tier it is the next one's, and its owner can put it on
for (const [level, id] of [[47, 'tn_nets'], [66, 'lr_seed'], [87, 'la_lens'], [97, 'r_keystones'], [115, 'sm_hounds'], [135, 'ir_golems'], [62, 'spore']]) {
  const w = new World({ seed: 5, mode: 'explore', cls: 'warrior', save: { v: 2, cls: 'warrior', level, bag: [], quests: { [id]: { s: 'ready', n: 99 } } } });
  let got = null; const emit = w.emit.bind(w); w.emit = (t, d) => { if (t === 'quest' && d && d.id === id && d.what === 'claimed') got = d.item; return emit(t, d); };
  w.claimQuest(id);
  const next = GEAR_TIERS.find((t) => t > level), want = next - level <= 5 ? next : tierFor(level);
  ok(got && got.tier === want, `a level ${level} reward is a level ${want} piece`, got && got.tier);
  ok(got && wearLevel(got) <= level, `...that a level ${level} hero can wear`, got && wearLevel(got));
}
console.log(`questpay: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
