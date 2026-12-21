// (19 Dec) Steam OpenID signs into an Afterwish account. Never accept a SteamID supplied by the client.
// (2.6.8) Steam is the main way in: a new Steam ID chooses a new account or brings an old one (link.mjs).
import { Pending } from './auth.mjs';

const endpoint = 'https://steamcommunity.com/openid/login';
const ns = 'http://specs.openid.net/auth/2.0';
const select = ns + '/identifier_select';
const required = ['op_endpoint', 'claimed_id', 'identity', 'return_to', 'response_nonce', 'assoc_handle'];

export function steamAuth(publicUrl, fetchFn, now) {
  if (!publicUrl || !/^https:\/\//.test(publicUrl)) return null;
  const callback = new URL('/auth/steam/callback', publicUrl);
  const requests = new Pending(now), tickets = new Pending(now), fresh = new Pending(now); // fresh: (2.6.8) a new Steam ID choosing
  const used = new Map();
  const returnURL = state => callback.href + '?state=' + state;
  const fail = () => { throw Error('Steam could not verify this sign-in. Try again.'); };

  function begin(origin, account) {
    const state = requests.add({ origin, account });
    const query = new URLSearchParams({
      'openid.ns': ns, 'openid.mode': 'checkid_setup',
      'openid.realm': callback.origin + '/', 'openid.return_to': returnURL(state),
      'openid.identity': select, 'openid.claimed_id': select,
    });
    return { url: endpoint + '?' + query, state };
  }
  async function verify(q, state) {
    const get = k => q.get('openid.' + k);
    const signed = (get('signed') || '').split(',');
    if (get('ns') !== ns || get('mode') !== 'id_res' || get('op_endpoint') !== endpoint ||
        get('return_to') !== returnURL(state) || !get('sig') ||
        required.some(k => !get(k) || !signed.includes(k))) fail();
    const id = /^https:\/\/steamcommunity\.com\/openid\/id\/(\d{17})$/.exec(get('claimed_id'));
    if (!id || get('identity') !== id[0]) fail();
    const nonce = get('response_nonce');
    const stamp = Date.parse(nonce.slice(0,20));
    const valid = () => Number.isFinite(stamp) && Math.abs(now()-stamp) < 300000 && !used.has(nonce);
    if (!/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ.+$/.test(nonce) || !valid()) fail();
    const payload = new URLSearchParams();
    for (const [key,value] of q) {
      if (key === 'state') continue;
      if (!key.startsWith('openid.') || payload.has(key)) fail();
      payload.set(key, value);
    }
    payload.set('openid.mode','check_authentication');
    const response = await fetchFn(endpoint, { method:'POST', body:payload, redirect:'error', signal:AbortSignal.timeout(10000) });
    if (!response.ok || !/^is_valid:true\r?$/m.test(await response.text()) || !valid()) fail();
    for (const [key,until] of used) if (until <= now()) used.delete(key);
    used.set(nonce,stamp+300000);
    return id[1];
  }
  async function complete(q) {
    const state = q.get('state');
    const info = requests.take(state);
    if (!info || q.getAll('state').length !== 1) return { error:'This Steam request expired. Try again.' };
    const result = { origin:info.origin, state };
    try {
      const pid = await verify(q,state);
      result.ticket = tickets.add({ ...info, pid, state });
    } catch {
      result.error = 'Steam sign-in was cancelled or could not be verified.';
    }
    return result;
  }
  function finish(body,origin,me,store) {
    const t = tickets.take(body.ticket);
    if (!t || t.origin !== origin || body.state !== t.state) fail();
    if (t.account) {
      if (t.account !== me?.id) fail();
      // (2.15.7) a Steam ID with an account of its own: empty, it is set aside (linkSteamInto); with heroes, merging is done
      // from the app (where the player is signed in to it), so say how
      const result = store.linkSteamInto(me.id,t.pid);
      if (!result.ok) throw Error(result.merge ? 'That Steam account has an Afterwish account of its own. To merge the two, open the Afterwish app, sign in with Steam, and press Merge with a Google or Discord account.' : result.reason);
      return { linked:true };
    }
    const account = store.byProvider('steam',t.pid);
    // (2.6.8) Ko Ko, 19 Dec 2026: "lets make steam the main method of login ... Please ensure current players can
    // integrate their google accounts into the new steam account". A Steam ID new to the server makes no account yet:
    // the player chooses first, so nobody plays a new hero on Steam and then finds their old heroes on another account.
    //   fresh -> /auth/steam/create (a new account) or /auth/link/begin (bring a Google or Discord account's heroes)
    if (!account) return { fresh:fresh.add({ pid:t.pid, origin }) };
    return { session:store.newSession(account.id,'steam') };
  }
  /** (2.6.8) A Steam ID that chose: its token, once (null if unknown or expired). */
  const takeFresh = (token, origin) => { const f = fresh.take(String(token || '')); return f && f.origin === origin ? f : null; };
  return { begin, complete, finish, takeFresh };
}
