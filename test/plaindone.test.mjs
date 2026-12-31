// (2.112.4) A quest's giver thanks you for what you did. Since 2.112.0 a quest's trick is a quicker way and the kills alone finish it: whoever skipped it must not be thanked for it.
import assert from 'node:assert/strict';
import { World } from '../src/sim/world.js';
import { QUESTS } from '../src/sim/story.js';
import { PLAIN, doneWords } from '../src/ui/plaindone.js';
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };
for (const id in PLAIN) {
  const q = QUESTS[id], [a, b] = PLAIN[id];
  ok(q && q.twist && !q.twist.trial, `${id} is a quest with a trick that can be left out`);
  ok(q.done.includes(a), `${id}: its own words still hold what is swapped`);
  ok(!/[\u2013\u2014]/.test(b), `${id}: no dashes`);
  ok(doneWords(id, q, { t: 0 }) !== q.done, `${id}: other words without the trick`);
  ok(doneWords(id, q, { t: 99 }) === q.done, `${id}: its own words with it`);
  ok(doneWords(id, q, null, false) === doneWords(id, q, { t: 0 }) && doneWords(id, q, null, true) === q.done, `${id}: and the same once handed in`);
}
for (const [t, want] of [[0, false], [99, true]]) { // the hand-in says whether the trick was done
  const w = new World({ seed: 5, cls: 'warrior', mode: 'explore' });
  w.player.quests.or_w3 = { s: 'ready', n: 8, t }; w.events.length = 0; w.claimQuest('or_w3');
  const ev = w.events.find((e) => e.type === 'quest' && e.what === 'claimed'); ok(ev && ev.trick === want, `the hand-in says ${want}`);
}
console.log(`plain hand-ins: ${n} passed, 0 failed`);
