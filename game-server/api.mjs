// The server's web endpoints for accounts (0.57), next to /health. The game page calls them with
// fetch (and opens one Discord popup); everything else goes over the WebSocket as before.
//
//   GET  /auth/config             which sign-ins this server offers (and Google's public client id)
//   POST /auth/google             { credential, mode: 'login' | 'link' }  -> { session, account }
//   POST /auth/discord/begin      { mode }                          -> { url } (open it in a popup)
//   GET  /auth/discord/callback   Discord sends the popup here; it tells the game page, then closes
//   POST /auth/discord/link       { ticket }  finishes adding Discord, from the page that asked for it
//   POST /auth/logout             ends this sign-in
//   GET  /account                 the signed-in account (name, sign-ins, online characters, wallet)
//   POST /account/import          { saves: { cls: save }, wallet }  once per account
//   POST /account/unlink          { provider }  (only while another way to sign in remains)
//
// Signed-in calls carry "Authorization: Bearer <session>". Only pages from ALLOWED_ORIGINS may call.
import { steamAuth } from './steam.mjs';
import { linkCodes } from './link.mjs'; // (2.6.8) a Google or Discord account brought to Steam
import { World } from '../src/sim/world.js';
import { CLASSES } from '../src/sim/classes.js';
import { verifyGoogle, googleKeys, Pending, discordAuthorizeUrl, discordUser } from './auth.mjs';
import { keyOk, clsOfKey } from '../src/sim/chars.js'; // (15 Dec) characters

const BODY_MAX = 1024 * 1024; // an import of four characters is well under this
const RATE = { burst: 40, perMinute: 20 };

/** A browser's save made into exactly what the game writes (or null if it is not a save at all). */
export function cleanSave(key, save) {
  const cls = keyOk(key) ? clsOfKey(key) : null; // (15 Dec) a character's key: a class's own, or a subclass's
  if (!CLASSES[cls] || !save || typeof save !== 'object' || Array.isArray(save)) return null;
  if (JSON.stringify(save).length > 400 * 1024) return null;
  if (!(save.level >= 1)) return null;
  try {
    const w = new World({ seed: 1, mode: 'explore', cls, save: Object.assign({}, save, { cls, key }) });
    // Browser imports cannot grant a cash item on the server.
    w.player.use = w.player.use.filter(item => item.id !== 'appearanceVoucher');
    return w.toSave();
  } catch (err) {
    return null;
  }
}

/**
 * The handler. cfg: { googleId, discordId, discordSecret, publicUrl } (publicUrl: this server's https
 * address, for Discord's redirect). Returns (req, res) => true if it answered.
 */
export function createApi({ store, cfg, originOk, fetchFn = fetch, now = () => Date.now() }) {
  const sum = (a) => Object.assign(store.summary(a), { importOpen: !!cfg.allowImport, deletes: store.deletesLeft(a.id) /* (2.103.2) the page says how many may still go today */ }); // (1.86) and whether the one-time import is open here
  const getKeys = googleKeys(fetchFn);
  const pending = new Pending(now);
  // (2.15.7) a merge offered (adding a Google or Discord sign-in that has an account of its own): the player's yes, once
  const offers = new Pending(now);
  const offerMerge = (me, provider, pid, r) => {
    const other = store.byProvider(provider, pid);
    if (!other || other.id === me.id) return send409(r.reason);
    const plan = store.mergePlan(me.id, other.id);
    if (!plan.ok) return { status: 409, body: { error: plan.reason } };
    return { status: 409, body: { error: `That ${provider === 'google' ? 'Google' : 'Discord'} account has an Afterwish account of its own. Merge the two to bring everything together.`, merge: plan, offer: offers.add({ into: me.id, from: other.id }) } };
  };
  const send409 = (reason) => ({ status: 409, body: { error: reason } });
  // (2.6.8) Steam is the main way to sign in: on wherever the server has an https address, unless turned off
  // (STEAM_OPENID=off). Its OpenID needs no key or app id.
  const steam = cfg.steamOpenId !== false ? steamAuth(cfg.publicUrl, fetchFn, now) : null;
  const links = linkCodes(now);
  const site = (cfg.siteUrl || 'https://afterwish.stunnedgames.net/').replace(/\/*$/, '/');
  const discord = { clientId: cfg.discordId, secret: cfg.discordSecret, redirect: `${(cfg.publicUrl || '').replace(/\/+$/, '')}/auth/discord/callback` };
  const buckets = new Map();
  const limited = (ip) => {
    const t = now();
    const b = buckets.get(ip) || { tokens: RATE.burst, at: t };
    b.tokens = Math.min(RATE.burst, b.tokens + ((t - b.at) / 60000) * RATE.perMinute);
    b.at = t;
    b.tokens -= 1;
    buckets.set(ip, b);
    if (buckets.size > 10000) buckets.clear();
    return b.tokens < 0;
  };

  return async function handle(req, res, ip = '') {
    const url = new URL(req.url, 'http://x');
    const p = url.pathname;
    if (!p.startsWith('/auth/') && p !== '/account' && !p.startsWith('/account/')) return false;
    const origin = req.headers.origin;
    const cors = origin && originOk(origin) ? { 'access-control-allow-origin': origin, vary: 'Origin', 'access-control-allow-headers': 'content-type, authorization', 'access-control-allow-methods': 'GET, POST, OPTIONS' } : {};
    const send = (code, body) => {
      res.writeHead(code, { 'content-type': 'application/json', 'cache-control': 'no-store', ...cors });
      res.end(JSON.stringify(body));
      return true;
    };
    if (req.method === 'OPTIONS') {
      res.writeHead(204, cors);
      res.end();
      return true;
    }
    if (limited(ip)) return send(429, { error: 'Too many tries. Wait a minute.' });
    // (the Discord popup comes back here from Discord, not from the game page: no Origin to check)
    if (p === '/auth/discord/callback') return discordCallback(url, res);
    if (steam && p === '/auth/steam/callback' && req.method === 'GET') {
      const { origin: target, ...result } = await steam.complete(url.searchParams);
      return popup(res, target, 'steam', { ...result, ok: !!result.ticket });
    }
    if (origin && !originOk(origin)) return send(403, { error: 'Not from the game.' });
    const token = /^Bearer (.+)$/.exec(req.headers.authorization || '');
    // Read the body before validating bearer credentials. A different
    // window may sign in while a request is still being streamed.

    try {
      if (p === '/auth/config' && req.method === 'GET') {
        return send(200, { steam: !!steam, google: cfg.googleId || null, discord: !!(cfg.discordId && cfg.discordSecret && cfg.publicUrl) });
      }
      if (req.method !== 'POST' && p !== '/account') return send(405, { error: 'No.' });
      const body = req.method === 'POST' ? await readJson(req) : {};

      const me = token ? store.bySession(token[1]) : null;
      if (p === '/auth/resume' && me) {
        const session = store.resume(token[1]);
        if (session) return send(200, { session, account: sum(me) });
        return send(401, { error: 'Sign in again.' });
      }
      if (p === '/auth/status') return send(me ? 200 : 401, { ok: !!me });
      if (steam && (p === '/auth/steam/begin' || p === '/auth/steam/finish')) {
        if (!origin || origin === 'null') return send(403, { error: 'Open Afterwish to use Steam.' });
        if (p === '/auth/steam/finish') return send(200, steam.finish(body, origin, me, store));
        if (!['login','link'].includes(body.mode)) return send(400, { error: 'Invalid request.' });
        if (body.mode === 'link' && !me) return send(401, { error: 'Sign in first, then link Steam.' });
        return send(200, steam.begin(origin, body.mode === 'link' ? me.id : null));
      }
      if (steam && p === '/auth/steam/create') {
        // (2.6.8) a new Steam player starts here: a new account, with Steam as its sign-in
        const f = steam.takeFresh(body.fresh, origin);
        if (!f) return send(400, { error: 'That took too long. Sign in with Steam again.' });
        if (store.byProvider('steam', f.pid)) return send(409, { error: 'That Steam account already has an account here. Sign in with Steam again.' });
        const a = store.signIn('steam', f.pid, body.name || 'Player');
        return send(200, { session: store.newSession(a.id, 'steam'), account: sum(a) });
      }
      if (steam && p === '/auth/link/begin') {
        // (2.6.8) bring a Google or Discord account to Steam: from a new Steam ID (fresh) or a Steam account with no heroes
        let pid = null;
        if (body.fresh) { const f = steam.takeFresh(body.fresh, origin); if (f) pid = f.pid; }
        else if (me && me.steam && !me.google && !me.discord) pid = me.steam; // (2.15.7) heroes or not: with heroes, the website offers to merge the two accounts
        if (!pid) return send(400, { error: 'Sign in with Steam first.' });
        const { code, secret } = links.begin(pid);
        return send(200, { code, secret, url: `${site}?link=${code}` });
      }
      if (p === '/auth/link/poll') return send(200, links.poll(body.code, body.secret, store));
      if (p === '/auth/link/open') return send(200, { open: links.open(body.code) });
      if (p === '/auth/link/claim') {
        if (!me) return send(401, { error: 'Sign in with the Google or Discord account you played on first.' });
        const r = links.claim(body.code, me.id, store, body.merge === true);
        if (r.needsMerge) return send(409, { error: r.reason, merge: r.plan }); // (2.15.7) the website shows what a merge does and asks
        return r.ok ? send(200, { account: sum(me), ...(r.merged ? { merged: { heroes: r.merged.heroes.length, clash: r.merged.clash, keep: r.merged.keep, bothKeeps: r.merged.bothKeeps } } : {}) }) : send(409, { error: r.reason });
      }
      if (p === '/auth/google') {
        const who = await verifyGoogle(body.credential, cfg.googleId, getKeys, now());
        if (body.mode === 'link') {
          if (!me || store.bySession(token[1]) !== me) return send(401, { error: 'Sign in first, then add Google.' });
          const r = store.link(me.id, 'google', who.sub);
          if (!r.ok) { const o = offerMerge(me, 'google', who.sub, r); return send(o.status, o.body); }
          return send(200, { account: sum(me) });
        }
        const a = store.signIn('google', who.sub, who.name);
        return send(200, { session: store.newSession(a.id), account: sum(a) });
      }
      if (p === '/auth/discord/begin') {
        if (!discord.clientId || !discord.secret || !cfg.publicUrl) return send(400, { error: 'Discord sign-in is not set up on this server.' });
        if (!origin || !originOk(origin) || origin === 'null') return send(400, { error: 'Open the game from its website to sign in with Discord.' });
        if (body.mode === 'link' && !me) return send(401, { error: 'Sign in first, then add Discord.' });
        const state = pending.add({ mode: body.mode === 'link' ? 'link' : 'login', account: me ? me.id : null, origin });
        return send(200, { url: discordAuthorizeUrl(discord, state) });
      }
      if (p === '/auth/discord/link') {
        const t = pending.take(String(body.ticket || ''));
        if (!me || !t || t.kind !== 'link' || t.account !== me.id) return send(400, { error: 'That did not work. Try adding Discord again.' });
        const r = store.link(me.id, 'discord', t.pid);
        if (!r.ok) { const o = offerMerge(me, 'discord', t.pid, r); return send(o.status, o.body); }
        return send(200, { account: sum(me) });
      }
      if (p === '/account/merge') {
        // (2.15.7) the yes to a merge offered above (only by the account it was offered to)
        const o = offers.take(String(body.offer || ''));
        if (!me || !o || o.into !== me.id) return send(400, { error: 'That offer has run out. Add the sign-in again.' });
        const r = store.mergeInto(o.into, o.from);
        if (!r.ok) return send(409, { error: r.reason });
        return send(200, { account: sum(store.accounts[o.into]), session: store.newSession(o.into, 'merge'), merged: { heroes: r.heroes.length, clash: r.clash, keep: r.keep, bothKeeps: r.bothKeeps } });
      }
      if (p === '/auth/logout') {
        if (token) store.endSession(token[1]);
        return send(200, { ok: true });
      }
      if (!me) return send(401, { error: 'Your sign-in has run out. Sign in again.' });
      if (p === '/account') return send(200, { account: sum(me) });
      if (p === '/account/import') {
        // (1.86) closed unless IMPORT=on: online characters start fresh, so everything on the server was earned on it
        if (!cfg.allowImport) return send(410, { error: 'Bringing characters over from a browser is closed: online characters start fresh here.' });
        const r = store.importOnce(me.id, body.saves, body.wallet, cleanSave);
        return r.ok ? send(200, { account: sum(me), classes: r.classes }) : send(409, { error: r.reason });
      }
      if (p === '/account/name') {
        // (15 Dec) whether a new character may take this name (the creation page asks before it makes one)
        const r = store.nameFree(body.name);
        return send(200, r.ok ? { free: true } : { free: false, reason: r.reason });
      }
      if (p === '/account/delete-character') {
        // (2.62.0) from the select page. If that hero is out in the world in another window, it is saved and signed out first
        const key = String(body.char || '').slice(0, 40);
        if (cfg.leaveWorld) cfg.leaveWorld(me.id, key);
        const r = store.deleteChar(me.id, key, String(body.name || '').slice(0, 24));
        return r.ok ? send(200, { account: sum(me) }) : send(409, { error: r.reason });
      }
      if (p === '/account/unlink') {
        const r = store.unlink(me.id, String(body.provider));
        return r.ok ? send(200, { account: sum(me) }) : send(409, { error: r.reason });
      }
      return send(404, { error: 'No such thing.' });
    } catch (err) {
      return send(400, { error: err && err.message ? err.message : 'That did not work.' });
    }
  };

  /** Discord's answer: sign in or link, then hand the result to the game page that opened the popup. */
  async function discordCallback(url, res) {
    const info = pending.take(url.searchParams.get('state') || '');
    let out;
    if (!info) out = { ok: false, error: 'That sign-in took too long, or was already used. Try again.' };
    else if (url.searchParams.get('error')) out = { ok: false, error: 'Discord sign-in was cancelled.' };
    else {
      try {
        const who = await discordUser(url.searchParams.get('code'), discord, fetchFn);
        if (info.mode === 'link') {
          // Not linked here: the page that asked (signed in to that same account) must finish it, so a
          // "link" address sent to someone else cannot attach their Discord to the sender's account.
          out = { ok: true, mode: 'link', ticket: pending.add({ kind: 'link', account: info.account, pid: who.id }) };
        } else {
          const a = store.signIn('discord', who.id, who.name);
          out = { ok: true, mode: 'login', session: store.newSession(a.id) };
        }
      } catch (err) {
        out = { ok: false, error: err.message || 'Discord sign-in did not work.' };
      }
    }
    // The popup tells the page that opened it (only if that page is the game), then closes.
    return popup(res, info?.origin, 'discord', out);
  }

  function popup(res, target, provider, out) {
    const html = `<!doctype html><meta charset="utf-8"><title>Afterwish</title><body style="background:#0a0d16;color:#ece5d6;font:16px sans-serif;padding:24px">
<p>${out.ok ? 'Verified. Return to Afterwish to finish.' : 'Sign-in did not work: ' + esc(out.error)}</p>
<script>try{${target ? `window.opener&&window.opener.postMessage(${JSON.stringify({ afterwish: 'auth', provider, ...out }).replace(/</g, '\\u003c')},${JSON.stringify(target)});` : ''}}catch(e){}setTimeout(function(){window.close()},${out.ok ? 300 : 4000});</script>`;
    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'referrer-policy': 'no-referrer' });
    res.end(html);
    return true;
  }
}

function readJson(req) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (c) => {
      size += c.length;
      if (size > BODY_MAX) {
        reject(new Error('That is too big.'));
        req.destroy();
      } else chunks.push(c);
    });
    req.on('end', () => {
      try {
        resolve(chunks.length ? JSON.parse(Buffer.concat(chunks).toString('utf8')) : {});
      } catch (err) {
        reject(new Error('That did not look right.'));
      }
    });
    req.on('error', reject);
  });
}
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
