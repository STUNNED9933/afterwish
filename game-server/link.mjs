// (2.6.8) Bringing a Google or Discord account's heroes to Steam. Ko Ko, 19 Dec 2026: "lets make steam the main method
// of login, with the desktop version as the main place for the player base ... Please ensure current players can
// integrate their google accounts into the new steam account."
//
// The desktop app cannot show Google's sign-in (Google refuses embedded windows), so it hands the player a short code
// and opens the website in their own browser:
//   1. the app (signed in to Steam, or holding a new Steam ID's `fresh` token) asks for a code: begin -> { code, secret, url }
//   2. on the website, the player signs in with Google or Discord as before; the page claims the code for that account
//      (claim): the Steam ID is added to it
//   3. the app, which alone knows the secret, asks until it is claimed (poll) and gets a Steam session for that account
// Nothing is merged or deleted: the account that had the heroes gains a Steam sign-in. A Steam-only account with no
// heroes is set aside (`retired`, kept on disk); one with heroes of its own is never folded into another.
import crypto from 'node:crypto';

const LIFE = 15 * 60000;
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // no 0/O, 1/I
const newCode = () => Array.from(crypto.randomBytes(8), (b) => ALPHABET[b % ALPHABET.length]).join('');

export function linkCodes(now = () => Date.now()) {
  const codes = new Map(); // code -> { pid, secret, exp, claimed: account id | null, error }
  const sweep = () => { for (const [k, v] of codes) if (v.exp < now()) codes.delete(k); if (codes.size > 5000) codes.clear(); };
  return {
    begin(pid) {
      sweep();
      let code = newCode();
      while (codes.has(code)) code = newCode();
      const secret = crypto.randomBytes(24).toString('base64url');
      codes.set(code, { pid: String(pid), secret, exp: now() + LIFE, claimed: null, error: null });
      return { code, secret };
    },
    /** Whether a code is waiting (for the website's prompt): nothing about whose it is. */
    open(code) { const c = codes.get(String(code || '').toUpperCase()); return !!(c && c.exp >= now() && !c.claimed); },
    claim(code, accountId, store, merge = false) {
      const key = String(code || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
      const c = codes.get(key);
      if (!c || c.exp < now()) return { ok: false, reason: 'That code has run out. Start again from the Afterwish app.' };
      if (c.claimed) return c.claimed === accountId ? { ok: true } : { ok: false, reason: 'That code was already used.' };
      let r = store.linkSteamInto(accountId, c.pid);
      // (2.15.7) a Steam account with heroes of its own: merged into this one, once the player has seen what will happen
      if (!r.ok && r.merge) {
        const plan = store.mergePlan(accountId, r.merge);
        if (!plan.ok) { c.error = plan.reason; return plan; }
        if (!merge) return { ok: false, needsMerge: true, plan, reason: r.reason };
        r = store.mergeInto(accountId, r.merge);
        if (r.ok) r.merged = true;
      }
      if (!r.ok) { c.error = r.reason; return r; }
      c.claimed = accountId;
      return r.merged ? { ok: true, merged: r } : { ok: true };
    },
    /** The app's question: done yet? Only with the secret, and the session once only. */
    poll(code, secret, store) {
      const c = codes.get(String(code || '').toUpperCase());
      if (!c || c.secret !== String(secret || '') || c.exp < now()) return { error: 'That code has run out. Start again.' };
      if (!c.claimed) return { waiting: true, error: c.error || undefined };
      codes.delete(String(code).toUpperCase());
      return { session: store.newSession(c.claimed, 'steam') };
    },
  };
}
