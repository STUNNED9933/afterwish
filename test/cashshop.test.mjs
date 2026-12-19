// (2.6.5) The Cash Shop (sim/cashshop.js; World cashClaim). Ko Ko, 19 Dec 2026: "we can make a cash shop with the
// character customization token temporarily listed as free". A free item is claimed one at a time, into the Use tab;
// it works online (FRIEND_CMDS), not in a trial, and survives a save. Nothing in the shop is power or chance.
//   node test/cashshop.test.mjs
import { World } from '../src/sim/world.js';
import { CONFIG } from '../src/config.js';
import { CASH_SHOP, cashItem } from '../src/sim/cashshop.js';
import { USE, useCount, useAdd } from '../src/sim/consumables.js';
import { FRIEND_CMDS } from '../src/net/cmds.js';
let pass = 0, fail = 0;
const ok = (c, name, extra = '') => { if (c) pass++; else { fail++; console.log('FAIL ' + name + (extra !== '' ? '  ' + extra : '')); } };
const run = (w, n = 2) => { const evs = []; for (let i = 0; i < n; i++) { w.step(CONFIG.TICK); evs.push(...w.events); w.events.length = 0; } return evs; };
const send = (w, c) => { w.command(c); return run(w); };
const hero = (save = {}) => new World({ seed: 3, mode: 'explore', cls: 'mage', save: Object.assign({ v: 2, cls: 'mage', level: 20, key: 'mage', name: 'Tester' }, save) });

// ---- what is listed
ok(CASH_SHOP.length >= 1 && CASH_SHOP.every((x) => USE[x.id] && USE[x.id].cash), 'every listed item is a cash item of the Use tab');
ok(cashItem('appearanceVoucher') && cashItem('appearanceVoucher').free === true, 'the Appearance Voucher is listed, free for now');
ok(cashItem('hp1') === null && cashItem('token') === null, 'nothing else is listed (no potions, no bag tokens)');
ok(CASH_SHOP.every((x) => !USE[x.id].hp && !USE[x.id].mp && !USE[x.id].hpPct), 'nothing listed restores or strengthens');
ok(FRIEND_CMDS.has('cashClaim'), 'claiming works online (FRIEND_CMDS)');

// ---- claiming
const w = hero();
ok(useCount(w.player, 'appearanceVoucher') === 0, 'a new hero has no voucher');
let ev = send(w, { type: 'cashClaim', id: 'appearanceVoucher' });
ok(useCount(w.player, 'appearanceVoucher') === 1 && ev.some((e) => e.type === 'cashGot' && e.id === 'appearanceVoucher'), 'Get: one voucher, and cashGot', ev.map((e) => e.type).join());
ev = send(w, { type: 'cashClaim', id: 'appearanceVoucher' });
ok(useCount(w.player, 'appearanceVoucher') === 1 && ev.some((e) => e.type === 'cashNo' && e.why === 'have'), 'Get again while holding one: refused (one at a time)');
ev = send(w, { type: 'cashClaim', id: 'hp1' });
ok(useCount(w.player, 'hp1') === useCount(hero().player, 'hp1') && !ev.some((e) => e.type === 'cashGot'), 'an item not listed: nothing');
ev = send(w, { type: 'cashClaim', id: 'nope' });
ok(!ev.some((e) => e.type === 'cashGot'), 'an unknown id: nothing');

// ---- used, then claimed again
const look = { body: 'm', hair: 3, skin: 2, cloth: 4, eyes: 1, style: 7, height: 60, build: 55, waist: 50, jaw: 40, eyeSize: 50, eyeGap: 50, brow: 50, nose: 50, mouth: 50, ears: 50 };
ev = send(w, { type: 'appearance', value: look });
ok(useCount(w.player, 'appearanceVoucher') === 0 && w.player.appearance && w.player.appearance.style === 7, 'the voucher changes the look and is used up');
ev = send(w, { type: 'cashClaim', id: 'appearanceVoucher' });
ok(useCount(w.player, 'appearanceVoucher') === 1, 'once used, another can be taken');

// ---- kept in the save
const back = new World({ seed: 4, mode: 'explore', cls: 'mage', save: w.toSave() });
ok(useCount(back.player, 'appearanceVoucher') === 1 && back.player.appearance && back.player.appearance.style === 7, 'the voucher and the look survive a save');

// ---- a full Use tab
const full = hero();
const p = full.player;
p.use = [];
for (let i = 0; i < 200 && useAdd(p, 'hp1', 100) === 100; i++);
ev = send(full, { type: 'cashClaim', id: 'appearanceVoucher' });
ok(useCount(p, 'appearanceVoucher') === 0 && ev.some((e) => e.type === 'cashNo' && e.why === 'room'), 'no room in the Use tab: refused, and said why');

console.log(`cashshop: ${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
