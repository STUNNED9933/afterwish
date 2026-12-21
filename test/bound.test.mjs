// (2.16.8) Eternal Fragments, Eternity Essence and Eternal pieces stay with the hero who earned them. Ko Ko: "their powerful
// drops of eternity fragments should not be tradable not even between characters of same account".
import { World } from '../src/sim/world.js';
import { CONFIG } from '../src/config.js';
import { MISC } from '../src/sim/items.js';
import { AuctionStore } from '../src/net/auction.js';
import { CAELUM } from '../src/sim/endgame.js';
import { geared } from './balance.mjs';
let pass = 0, fail = 0;
const ok = (c, name, info = '') => { if (c) pass++; else { fail++; console.log('FAIL ' + name + (info ? '  ' + info : '')); } };
const T = CONFIG.TICK;
ok(MISC.eternalFragment.bound && /cannot be traded/.test(MISC.eternalFragment.desc), 'an Eternal Fragment says it is bound to its hero');
const w = new World({ seed: 2, mode: 'explore', cls: 'warrior', save: geared('warrior', 200, 6) });
w.step(T);
const p = w.player; p.misc = p.misc || {}; p.misc.eternalFragment = 40;
// the account's stash takes only what is in the bag, and fragments never are
ok(!p.bag.some((it) => it && /Fragment/.test(it.name || '')), 'fragments are never in the bag (so never in the stash, a trade or the auction)');
ok(AuctionStore.refuse({ kind: 'cube', key: 'eternalFragment', n: 1 }, 100, 24) != null, 'the Auction House refuses them');
ok(AuctionStore.refuse({ kind: 'gear', item: { eternal: true, name: 'x' } }, 100, 24) != null, '...and Eternal pieces');
// a trade carries bag items and gold, nothing from the pouch
const before = p.misc.eternalFragment;
w.tradeSet && w.tradeSet(['eternalFragment'], 0);
ok(p.misc.eternalFragment === before, 'a trade cannot carry them');
// what the save keeps is the hero's own
ok(w.toSave().misc && w.toSave().misc.eternalFragment === 40, 'kept in the hero\'s own save (not the account\'s)');
// (2.16.8) Caelum's Granted: blows at a share, so they can be beaten before Eternal gear
ok(CAELUM.grantedDmg > 0 && CAELUM.grantedDmg < 1, 'the Granted hit at a share of their old blows');
console.log(`bound: ${pass} passed, ${fail} failed`);
if (fail) process.exitCode = 1;
