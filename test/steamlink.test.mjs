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

  // ---- a Steam account with heroes of its own is never folded into another
  const made4 = await req('/auth/steam/create', null, { fresh: (await steam(S4)).fresh });
  const id4 = store.bySession(made4.session).id;
  store.putChar(id4, 'warrior', { cls: 'warrior', name: 'Cid', level: 12 });
  await req('/auth/link/begin', made4.session, {}, 400);
  ok(true, 'a Steam account with heroes cannot start a link');
  const fresh5 = store.signIn('google', 'g-new', 'New');
  const r = store.linkSteamInto(fresh5.id, S4);
  ok(!r.ok && /hero(es)? of its own/.test(r.reason) && store.byProvider('steam', S4).id === id4, 'linking it elsewhere is refused, and nothing changes');
  const r2 = store.linkSteamInto(old.id, S1);
  ok(!r2.ok && store.accounts[old.id].steam === S2, 'an account keeps the one Steam account it has');

  // ---- codes run out
  const L5 = await req('/auth/link/begin', null, { fresh: (await steam('76561198000000055')).fresh });
  clock += 16 * 60000;
  ok((await req('/auth/link/claim', store.newSession(fresh5.id, 'google'), { code: L5.code }, 409, web)).error, 'a code lasts 15 minutes');

  // ---- it all survives a restart
  store.flush();
  const back = new AccountStore(dir, { bots: false });
  ok(back.byProvider('steam', S2).id === old.id && back.accounts[emptyId].retired && back.getChar(old.id, 'rogue').level === 44, 'kept on disk');
  console.log(`steamlink: ${pass} passed, 0 failed`);
} finally {
  server.close();
}
