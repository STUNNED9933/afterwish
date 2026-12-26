// (15 Dec) Every character's name its own, and the Name Change Token. Ko Ko: "i noticed the old players will have the
// default name as their class. Can you make a very limited name change token that can be used at an admin NPC to change
// their name to the players with this default name? I also want the game to check that no characters have same names
// in this game, so every class should have a unique name (make sure to inform players name is taken during character
// creation if already existing)."
import './helpers/legacy-skills.mjs';
import fs from 'node:fs';
import os from 'node:os';
import { AccountStore } from '../game-server/accounts.mjs';
import { ServerWorld } from '../src/net/shards.js';
import { NET_VERSION } from '../src/net/sync.js';
import { World } from '../src/sim/world.js';
import { CONFIG } from '../src/config.js';
import { NPCS } from '../src/sim/story.js';
import { FRIEND_CMDS } from '../src/net/cmds.js';
import { geared } from './balance.mjs';
let pass = 0, fail = 0;
const ok = (c, name, extra = '') => { if (c) pass++; else { fail++; console.log('FAIL ' + name + (extra ? '  ' + extra : '')); } };

// --- the server's list of names
const dir = fs.mkdtempSync(os.tmpdir() + '/aw-names-');
{
  const s0 = new AccountStore(dir);
  const a = s0.signIn('google', 'n-1', 'A'), b = s0.signIn('google', 'n-2', 'B');
  s0.putChar(a.id, 'samurai', { v: 2, level: 3, cls: 'warrior', path: 'samurai', name: 'Kenji', key: 'samurai' });
  s0.putChar(b.id, 'warrior', { v: 2, level: 50, cls: 'warrior' }); // an old hero: no name of its own
  s0.flush();
}
const store = new AccountStore(dir); // (a fresh start: the list is built from the files)
const [A, B] = Object.values(store.accounts);
ok(!store.nameFree('Kenji').ok && /taken/.test(store.nameFree('Kenji').reason), 'a name another character has is taken (built from the saved files)');
ok(!store.nameFree('kENJI').ok && !store.nameFree('  kenji ').ok, '...whatever its capitals or spaces');
ok(store.nameFree('Kenji', A.id, 'samurai').ok, '...but free to the character that has it');
ok(!store.nameFree('Warrior').ok && !store.nameFree('mage').ok, "a class's own name can't be taken");
ok(!store.nameFree('x').ok && !store.nameFree('Waytoolongname').ok, 'names keep their rule (2 to 12)');
ok(store.nameFree('Aiko').ok, 'a new name is free');
store.claimName(B.id, 'warrior', 'Aiko');
ok(!store.nameFree('aiko').ok, '...and taken once claimed');

// --- the Name Change Token, in the rules
const old = new World({ seed: 1, mode: 'explore', cls: 'warrior', save: { v: 2, level: 20 } });
for (let i = 0; i < 3; i++) old.step(CONFIG.TICK);
ok(old.player.renameTok === 1 && !old.player.charName, 'a hero with no name of its own (called by its class) has one Name Change Token');
ok(!old.renameHero('Rogue'), "...it can't take a class's name");
ok(old.renameHero('Brannoc') && old.player.charName === 'Brannoc' && old.player.renameTok === 0, '...used: the hero has its name, the token is gone');
ok(!old.renameHero('Again'), '...once only');
const back = new World({ seed: 1, mode: 'explore', cls: 'warrior', save: old.toSave() });
ok(back.player.charName === 'Brannoc' && back.player.renameTok === 0, '...kept in the save');
const named = new World({ seed: 1, mode: 'explore', cls: 'warrior', save: { v: 2, level: 3, cls: 'warrior', path: 'samurai', name: 'Kenji', key: 'samurai' } });
ok(named.player.renameTok === 0 && !named.renameHero('Other'), 'a hero made with a name has no token');
ok(!FRIEND_CMDS.has('rename'), "online the token can't be used by a command: only through the server, which checks the name");
ok(NPCS.registrar && NPCS.registrar.at, 'the Registrar stands in Haven');

// --- the server world: making and renaming
const box = new Map();
const sv = new ServerWorld({ send: (c, m) => box.get(c).push(JSON.parse(JSON.stringify(m))), close: () => {}, passcode: 'stun', seed: 41, accounts: store });
const hello = (name, cls, extra = {}) => ({ t: 'hello', v: NET_VERSION, pass: 'stun', name, cls, save: geared(cls, 60, 4), gold: 100, tickets: 3, ...extra });
const join = (acct, extra) => { const k = {}; box.set(k, []); sv.message(k, hello('X', extra.cls, Object.assign({ session: store.newSession(acct.id), save: null }, extra))); return k; };
const k1 = join(A, { cls: 'archer', char: 'windrunner', made: { name: 'aiko' } });
const rej = box.get(k1).find((m) => m.t === 'reject');
ok(rej && /taken/.test(rej.reason) && !store.getChar(A.id, 'windrunner'), 'a new character with a name already taken is refused, and told why', rej ? rej.reason : JSON.stringify(box.get(k1).map((m) => m.t)));
const k2 = join(A, { cls: 'archer', char: 'windrunner', made: { name: 'Sora', appearance: { body: 'm', hair: 3, cloth: 99 } } });
ok(box.get(k2).some((m) => m.t === 'welcome') && !store.nameFree('Sora').ok, 'with a free name it is made, and the name is taken now');
sv.leave(k2, true);
const look = store.summary(A).chars.windrunner?.appearance;
ok(look?.body === 'm' && look.hair === 3 && !look.cloth, 'server creation keeps only valid appearance choices for character select');
// An existing online hero cannot be re-created with another look or claim a
// voucher in a join message. Only the inventory of this server copy counts.
const rejoin = () => join(A, { cls: 'archer', char: 'windrunner', made: { name: 'Sora', appearance: { body: 'f' } }, save: { level: 1, use: [{ id: 'appearanceVoucher', n: 9 }] } });
const editor = rejoin();
const owner = sv.players.get(box.get(editor).find(m => m.t === 'welcome').pid);
const player = owner.copy.world.heroByPid(owner.pid).player;
const change = value => { sv.message(editor, { t: 'cmd', cmd: { type: 'appearance', value } }); sv.tick(); };
// (2.69.0) a new hero has one voucher from its making (chars.js lookGift): that one, and none of the nine in the join message
const vouchers = () => player.use.filter((s) => s.id === 'appearanceVoucher').reduce((n, s) => n + s.n, 0);
ok(player.appearance?.body === 'm' && vouchers() === 1, 'existing character cannot reapply a creation look or claim a client voucher', `${vouchers()}`);
change({ body: 'f' });
ok(player.appearance?.body === 'f' && vouchers() === 0, 'the voucher it was made with pays for one change');
change({ body: 'm' });
ok(player.appearance?.body === 'f', 'and with none left, nothing changes');
player.use.push({ id: 'appearanceVoucher', n: 1 });
change({ cloth: 99 });
ok(player.use.some(s => s.id === 'appearanceVoucher'), 'bad palette does not spend a voucher');
change({ body: 'm', hair: 2 });
change({ body: 'f' });
ok(player.appearance?.body === 'm' && !player.use.some(s => s.id === 'appearanceVoucher'), 'one server voucher pays for one change and cannot be replayed');
sv.leave(editor, true);
ok(store.summary(A).chars.windrunner?.appearance?.body === 'm', 'the paid appearance persists on the account');
// an old, unnamed hero renames at the Registrar
const k3 = join(B, { cls: 'warrior' });
const pid3 = box.get(k3).find((m) => m.t === 'welcome').pid, pl3 = sv.players.get(pid3);
sv.message(k3, { t: 'rename', name: 'Kenji' });
ok(box.get(k3).some((m) => m.t === 'renameNo' && /taken/.test(m.reason)), 'renaming to a taken name is refused, and told why');
pl3.renameAt = 0;
sv.message(k3, { t: 'rename', name: 'Corvan' });
ok(box.get(k3).some((m) => m.t === 'renamed' && m.name === 'Corvan'), '...a free name: renamed');
{ const g = store.getChar(B.id, "warrior"); ok(g.name === "Corvan" && g.renameTok === undefined && !store.nameFree("corvan").ok, '...kept on the account at once, the token spent, the name taken', JSON.stringify({ name: g.name, tok: g.renameTok })); }
pl3.renameAt = 0;
sv.message(k3, { t: 'rename', name: 'Third' });
ok(box.get(k3).some((m) => m.t === 'renameNo' && /no Name Change Token/.test(m.reason)), '...and never again');
console.log(`names: ${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
