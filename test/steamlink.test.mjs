// (2.6.8) Steam as the main sign-in: a new Steam player chooses a new account, or brings the heroes of a Google or
// Discord account by a one-time code (game-server/link.mjs). Ko Ko, 19 Dec 2026: "Please ensure current players can
// integrate their google accounts into the new steam account." Nothing is merged or deleted.
//   node test/steamlink.test.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import { AccountStore } from '../game-server/accounts.mjs';
import { createApi } from '../game-server/api.mjs';

let pass = 0;
const ok = (c, name) => { assert.ok(c, name); pass++; };
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'afterwish-steamlink-'));
const store = new AccountStore(dir, { bots: false });
const site = 'afterwish://local', web = 'https://afterwish.stunnedgames.net';
const endpoint = 'https://steamcommunity.com/openid/login';
let clock = Date.now();
const api = createApi({ store, cfg: { googleId: 'test', publicUrl: 'https://world.example' }, originOk: (o) => o === site || o === web, now: () => clock,
  fetchFn: async (url, opts) => new Response('is_valid:' + (opts.body.get('openid.sig') === 'verified') + '\n') });
let ipN = 0; const server = http.createServer((req, res) => api(req, res, 'test' + (ipN++))); // a fresh address each call: the rate limit is not what is tested
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const base = 'http://127.0.0.1:' + server.address().port;
async function req(route, session, body, status = 200, origin = site) {
  const r = await fetch(base + route, { method: body ? 'POST' : 'GET', headers: { origin, 'content-type': 'application/json', ...(session ? { authorization: 'Bearer ' + session } : {}) }, body: body ? JSON.stringify(body) : undefined });
  assert.equal(r.status, status, route + ' ' + JSON.stringify(body || {}));
  return r.json();
}
let nonce = 0;
/** A Steam sign-in from the app, as Steam would answer it (steamid17). */
async function steam(id17, session = null) {
  const { url, state } = await req('/auth/steam/begin', session, { mode: session ? 'link' : 'login' });
  const consent = new URL(url), back = new URL(consent.searchParams.get('openid.return_to'));
  const claimed = 'https://steamcommunity.com/openid/id/' + id17;
  const data = { ns: consent.searchParams.get('openid.ns'), mode: 'id_res', op_endpoint: endpoint, claimed_id: claimed, identity: claimed, return_to: back.href, assoc_handle: 'x', sig: 'verified', signed: 'op_endpoint,claimed_id,identity,return_to,response_nonce,assoc_handle', response_nonce: new Date(clock).toISOString().slice(0, 19) + 'Z' + (++nonce) };
  for (const [k, v] of Object.entries(data)) back.searchParams.set('openid.' + k, v);
  const html = await fetch(base + back.pathname + back.search).then((r) => r.text());
  const ticket = html.match(/"ticket":"([^"]+)"/)[1];
  return req('/auth/steam/finish', session, { ticket, state });
}
const S1 = '76561198000000011', S2 = '76561198000000022', S3 = '76561198000000033', S4 = '76561198000000044';
try {
  // ---- a new player: Steam, then "start as a new player"
  const f1 = await steam(S1);
  ok(f1.fresh && !f1.session, 'a new Steam ID is asked to choose');
  ok(!store.byProvider('steam', S1), '...and no account is made until it does');
  await req('/auth/steam/create', null, { fresh: f1.fresh }, 200, web).catch(() => {}); // another page cannot use it
  const made = await req('/auth/steam/create', null, { fresh: (await steam(S1)).fresh, name: 'Nova' });
  ok(made.session && store.bySession(made.session).steam === S1, 'Start: a new account, signed in with Steam');
  await req('/auth/steam/create', null, { fresh: f1.fresh }, 400);
  ok(true, 'a choice token works once');
  ok((await steam(S1)).session, 'next time Steam signs straight in');

  // ---- an old Google player brings their heroes
  const old = store.signIn('google', 'g-old', 'Old');
  store.putChar(old.id, 'rogue', { cls: 'rogue', name: 'Ari', level: 44 });
  old.wallet.gold = 900;
  const gSession = store.newSession(old.id, 'google');
  const f2 = await steam(S2);
  const L = await req('/auth/link/begin', null, { fresh: f2.fresh });
  ok(/^[A-Z2-9]{8}$/.test(L.code) && L.secret && L.url.endsWith('?link=' + L.code), 'a code, a secret, and the website address to finish on');
  ok((await req('/auth/link/open', null, { code: L.code }, 200, web)).open, 'the website sees the code is waiting');
  ok((await req('/auth/link/poll', null, { code: L.code, secret: L.secret })).waiting, 'the app waits');
  await req('/auth/link/claim', null, { code: L.code }, 401, web);
  ok(true, 'claiming needs the old account signed in');
  ok((await req('/auth/link/poll', null, { code: L.code, secret: 'wrong' })).error, 'only the app that asked can collect');
  const claimed = await req('/auth/link/claim', gSession, { code: L.code.toLowerCase() }, 200, web);
  ok(claimed.account.steam === true && store.accounts[old.id].steam === S2, 'claimed: the Google account gains Steam');
  const got = await req('/auth/link/poll', null, { code: L.code, secret: L.secret });
  ok(got.session && store.bySession(got.session).id === old.id, 'the app is signed in to the account with the heroes');
  ok(store.getChar(old.id, 'rogue').level === 44 && store.accounts[old.id].wallet.gold === 900, 'heroes and wallet untouched');
  ok((await req('/auth/link/poll', null, { code: L.code, secret: L.secret })).error, 'the session is handed over once');
  const again = await steam(S2);
  ok(again.session && store.bySession(again.session).id === old.id, 'from now on Steam signs in to the old account');
  ok(store.accounts[old.id].google === 'g-old', 'Google still signs in too (the website)');

  // ---- someone who pressed Start first, then remembered: a Steam account with no heroes moves over
  const old2 = store.signIn('discord', 'd-old', 'Old2');
  store.putChar(old2.id, 'mage', { cls: 'mage', name: 'Bel', level: 20 });
  const dSession = store.newSession(old2.id, 'discord');
  const made3 = await req('/auth/steam/create', null, { fresh: (await steam(S3)).fresh });
  const emptyId = store.bySession(made3.session).id;
  const L3 = await req('/auth/link/begin', made3.session, {});
  await req('/auth/link/claim', dSession, { code: L3.code }, 200, web);
  ok(store.accounts[old2.id].steam === S3 && !store.accounts[emptyId].steam && store.accounts[emptyId].retired.into === old2.id, 'the empty Steam account is set aside, not deleted');
  ok(store.bySession(made3.session) === null, '...and its window is signed out');
  ok(fs.existsSync(dir) && store.accounts[emptyId], '...kept on record');

  // ---- a Steam account with heroes of its own: (2.6.8) never folded in silently; (2.15.7) Ko Ko, 21 Dec 2026: "take
  // care of all the edge cases ... if player made an account with steam already but then wants to merge with his google
  // account which also has data": the website shows what a merge does, and merges on the player's yes
  const made4 = await req('/auth/steam/create', null, { fresh: (await steam(S4)).fresh });
  const id4 = store.bySession(made4.session).id;
  store.putChar(id4, 'warrior', { cls: 'warrior', name: 'Cid', level: 12 });
  const fresh5 = store.signIn('google', 'g-new', 'New');
  const r = store.linkSteamInto(fresh5.id, S4);
  ok(!r.ok && r.merge === id4 && /hero(es)? of its own/.test(r.reason) && store.byProvider('steam', S4).id === id4, 'linking it alone is refused, nothing changes, and a merge is offered');
  {
    // both accounts with heroes, one on the same path, both with a wallet, shop, storage and a Wishkeep
    const G = store.signIn('google', 'g-merge', 'Mia');
    store.putChar(G.id, 'berserker', { v: 2, cls: 'warrior', path: 'berserker', key: 'berserker', name: 'MiaBerk', level: 80 });
    store.putChar(G.id, 'pyromancer', { v: 2, cls: 'mage', path: 'pyromancer', key: 'pyromancer', name: 'MiaPyro', level: 44 });
    store.accounts[G.id].wallet = { gold: 1000, tickets: 2, rebirths: 1 };
    store.accounts[G.id].shop = { tokens: 5, owned: ['a'], pity: 3, pulls: 10, wyrms: { caught: ['goldling', 'ember'], lv: { goldling: 4, ember: 2 }, food: 3 } };
    store.accounts[G.id].stash = { items: Array.from({ length: 30 }, (_, i) => ({ slot: 'ring', id: 'g' + i })) };
    store.accounts[G.id].keep = { tier: 1, answered: 3 };
    const madeM = await req('/auth/steam/create', null, { fresh: (await steam('76561198000000077')).fresh });
    const S = store.bySession(madeM.session).id;
    store.putChar(S, 'berserker', { v: 2, cls: 'warrior', path: 'berserker', key: 'berserker', name: 'SteamBerk', level: 30 });
    store.putChar(S, 'assassin', { v: 2, cls: 'rogue', path: 'assassin', key: 'assassin', name: 'SteamSin', level: 22 });
    store.accounts[S].wallet = { gold: 500, tickets: 1, rebirths: 0 };
    store.accounts[S].shop = { tokens: 7, owned: ['b'], pity: 1, pulls: 4, wyrms: { caught: ['goldling', 'frost'], lv: { goldling: 6, frost: 1 }, food: 1 } };
    store.accounts[S].stash = { items: Array.from({ length: 20 }, (_, i) => ({ slot: 'helm', id: 's' + i })) };
    store.accounts[S].keep = { tier: 2, answered: 1 };
    // the app (Steam, with heroes) may start the code now
    const LM = await req('/auth/link/begin', madeM.session, {});
    const gSession = store.newSession(G.id, 'google');
    const ask = await req('/auth/link/claim', gSession, { code: LM.code }, 409, web);
    ok(ask.merge && ask.merge.heroes.length === 2 && ask.merge.clash === 1 && ask.merge.keep === 'theirs' && store.byProvider('steam', '76561198000000077').id === S, 'claimed without a yes: the website is told what a merge would do, and nothing changes');
    const done = await req('/auth/link/claim', gSession, { code: LM.code, merge: true }, 200, web);
    const A = store.accounts[G.id], C = store.charsOf(G.id);
    ok(done.merged && done.merged.heroes === 2, 'with the yes, merged');
    ok(C.berserker.name === 'MiaBerk' && C['berserker~2'].name === 'SteamBerk' && C['berserker~2'].key === 'berserker~2' && C.assassin.name === 'SteamSin' && C.pyromancer, 'every hero kept: the second Berserker in a slot of its own');
    ok(A.wallet.gold === 1500 && A.wallet.tickets === 3 && A.wallet.rebirths === 1, 'the wallets added');
    ok(A.shop.tokens === 12 && A.shop.owned.includes('a') && A.shop.owned.includes('b') && A.shop.wyrms.caught.includes('ember') && A.shop.wyrms.caught.includes('frost') && A.shop.wyrms.lv.goldling === 6, 'tokens added; prizes and dragons together, each at its best');
    ok(A.stash.items.length === 40 && A.stashMore.length === 10, 'storage full, and the 10 that did not fit wait');
    A.stash.items.splice(0, 4);
    ok(store.stashOf(G.id).items.length === 40 && A.stashMore.length === 6, '...and come in as room is made');
    ok(A.keep.tier === 2 && A.keepAside && A.keepAside.answered === 3, 'the further Wishkeep is used, the other kept aside');
    ok(A.steam === '76561198000000077' && store.byProvider('steam', '76561198000000077').id === G.id && store.accounts[S].retired && store.accounts[S].retired.into === G.id, 'Steam signs in to the merged account; the other is set aside, not deleted');
    ok(fs.existsSync(path.join(dir, 'chars', 'merged', S + '.json')) && !fs.existsSync(path.join(dir, 'chars', S + '.json')), "...its heroes' file kept, out of the way");
    ok(store.bySession(madeM.session) === null, '...and signed out');
    ok(store.nameFree('SteamBerk', G.id, 'berserker~2').ok && !store.nameFree('SteamBerk', G.id, 'assassin').ok, 'names stay with their heroes');
    const poll = await req('/auth/link/poll', null, { code: LM.code, secret: LM.secret });
    ok(poll.session && store.bySession(poll.session).id === G.id, 'the app gets its session, on the merged account');
    // edge: both accounts with their own Google: refused, nothing changes
    const X = store.signIn('google', 'g-x', 'X'), Y = store.signIn('google', 'g-y', 'Y');
    store.link(Y.id, 'steam', '76561198000000088');
    const p1 = store.mergePlan(X.id, Y.id);
    ok(!p1.ok && /own Google/.test(p1.reason), 'two Google accounts cannot be merged into one');
    // edge: too many heroes together
    const P = store.signIn('discord', 'd-many', 'P'), Q = store.signIn('steam', '76561198000000099', 'Q');
    for (let i = 0; i < 13; i++) { store.putChar(P.id, 'warrior~' + (i + 2), { cls: 'warrior', name: 'Pa' + i }); store.putChar(Q.id, 'archer~' + (i + 2), { cls: 'archer', name: 'Qa' + i }); }
    ok(!store.mergePlan(P.id, Q.id).ok, 'more heroes together than an account holds: refused before anything moves');
    // edge (2.16.5): a hero still in the game when the merge happens (made there, saved only as it signs out) is merged too
    const L1 = store.signIn('google', 'g-live', 'Liv'), L2 = store.signIn('steam', '76561198000000111', 'Liv2');
    store.putChar(L1.id, 'warrior', { cls: 'warrior', name: 'LivWar' }); store.putChar(L2.id, 'archer', { cls: 'archer', name: 'LivArc' });
    const live = (id) => { if (id === L2.id) store.putChar(L2.id, 'mage', { cls: 'mage', name: 'LivMage' }); }; // (as the game server saves a hero on sign-out)
    store.onSignOut.add(live);
    const lm = store.mergeInto(L1.id, L2.id);
    store.onSignOut.delete(live);
    ok(lm.ok && store.charsOf(L1.id).mage && store.charsOf(L1.id).mage.name === 'LivMage' && store.charsOf(L1.id).archer, 'a hero saved only as the game signs it out is merged too', JSON.stringify(Object.keys(store.charsOf(L1.id))));
  }
  const r2 = store.linkSteamInto(old.id, S1);
  ok(!r2.ok && store.accounts[old.id].steam === S2, 'an account keeps the one Steam account it has');

  // ---- codes run out
  const L5 = await req('/auth/link/begin', null, { fresh: (await steam('76561198000000055')).fresh });
  clock += 16 * 60000;
  ok((await req('/auth/link/claim', store.newSession(fresh5.id, 'google'), { code: L5.code }, 409, web)).error, 'a code lasts 15 minutes');

  // ---- (2.15.7) one Google account pairs with one Steam account, for good. Ko Ko, 21 Dec 2026: "make sure players can
  // only link 1 google account to 1 steam account"
  {
    const A = store.signIn('google', 'g-pair', 'Pair');
    ok(store.link(A.id, 'steam', 'S-pair-1').ok, 'a Google account takes a Steam account');
    ok(store.unlink(A.id, 'steam').ok, '...which can be removed while Google remains');
    const r3 = store.link(A.id, 'steam', 'S-pair-2');
    ok(!r3.ok && /already paired/.test(r3.reason) && !store.accounts[A.id].steam, '...but a different Steam account is then refused');
    ok(store.link(A.id, 'steam', 'S-pair-1').ok, '...and the same one comes back');
    ok(store.unlink(A.id, 'google').ok, 'removing Google, Steam remains');
    const r4 = store.link(A.id, 'google', 'g-pair-other');
    ok(!r4.ok && /already paired/.test(r4.reason), '...and a different Google account cannot be added to that Steam account');
    ok(store.link(A.id, 'google', 'g-pair').ok, '...the same one can');
    // the Steam ID used elsewhere: a new Steam-only account that tries to take the paired Google sign-in
    store.unlink(A.id, 'steam');
    const B = store.signIn('steam', 'S-pair-3', 'Other');
    const r5 = store.linkSteamInto(A.id, 'S-pair-3');
    ok(!r5.ok && /already paired/.test(r5.reason) && store.accounts[B.id] && !store.accounts[B.id].retired, 'the code link refuses it too, before anything is set aside');
    const C = store.signIn('google', 'g-pair-c', 'C');
    store.unlink(A.id, 'google'); store.link(A.id, 'discord', 'd-pair'); // (so Google can leave A)
    const r6 = store.link(C.id, 'steam', 'S-pair-1');
    ok(!r6.ok && /already paired/.test(r6.reason), 'a paired Steam account never takes another Google account, on any account');
    // pairs already on accounts before this rule are recorded at start, and kept on disk
    store.flush();
    const again = new AccountStore(dir, { bots: false });
    ok(again.bonds['google:g-pair'] === 'S-pair-1' && again.bonds['google:' + (store.accounts[old.id].google || '')] === store.accounts[old.id].steam, 'pairs survive a restart, and older ones were found');
  }

  // ---- it all survives a restart
  store.flush();
  const back = new AccountStore(dir, { bots: false });
  ok(back.byProvider('steam', S2).id === old.id && back.accounts[emptyId].retired && back.getChar(old.id, 'rogue').level === 44, 'kept on disk');
  console.log(`steamlink: ${pass} passed, 0 failed`);
} finally {
  server.close();
}
