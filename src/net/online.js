import { appearanceOf, gearLook } from '../sim/appearance.js';
import { shownLevel } from '../config.js'; // (1.21.1)
// Your account on a server world (0.57): signing in with Google or Discord, adding the other, the
// one-time import of this browser's characters, and the online characters the server keeps. The
// server side is game-server/api.mjs; this is only the page's half.
//
// The sign-in token is kept in this browser only (never in an exported save, see save.js LOCAL_ONLY).

const KEY = 'stunned-online-v1'; // { [server base]: session token }
const CACHE = 'afterwish-online-cache'; // { [server base]: { cls: { level } } }: for showing levels only

/** A server's https address from its wss:// one. */
export const baseOf = (wsUrl) => String(wsUrl || '').replace(/^ws(s?):\/\//, 'http$1://').replace(/\/+$/, '');

function readMap(k) {
  try {
    return JSON.parse(localStorage.getItem(k) || '{}') || {};
  } catch (err) {
    return {};
  }
}
function writeMap(k, m) {
  try {
    localStorage.setItem(k, JSON.stringify(m));
  } catch (err) {
    /* storage full or blocked: signing in still works for this visit */
  }
}
// Keep a snapshot. Another tab's new sign-in must never become this tab's.
const mine = readMap(KEY), owned = new Set(), restoring = new Map();
export const signedIn = base => !!sessionFor(base);
export function sessionFor(base) { return mine[base] || ''; }
export function setSession(base, token, localOnly=false) {
  const previous = mine[base], m = readMap(KEY);
  owned.add(base);
  if (token) mine[base] = m[base] = token;
  else {
    delete mine[base];
    if (localOnly || m[base] !== previous) return;
    delete m[base];
  }
  writeMap(KEY,m);
}
// Claim a remembered session once per page without extending its lifetime.
export function restore(base) {
  if (!mine[base] || owned.has(base)) return call(base,'/account');
  if (!restoring.has(base)) {
    const before = mine[base];
    restoring.set(base,call(base,'/auth/resume',{method:'POST',body:{}}).then(result=>{
      if (before !== mine[base]) throw Error('Sign-in changed.');
      setSession(base,result.session);
      return result;
    }).finally(()=>restoring.delete(base)));
  }
  return restoring.get(base);
}
export function watchSession(getBase, lost) {
  let checking = false;
  async function check() {
    const base = getBase(), token = sessionFor(base);
    if (!token || checking || restoring.has(base)) return;
    checking = true;
    try { await call(base,'/auth/status',{method:'POST',body:{}}); }
    catch (e) {
      if (e.status===401 && sessionFor(base)===token) lost(base);
    } finally { checking=false; }
  }
  window.addEventListener('storage',e=>{ if(e.key===KEY) check(); });
  window.addEventListener('pageshow',e=>{ if(e.persisted) check(); });
  window.addEventListener('focus',check);
  setInterval(check,15000);
}
export function cacheChar(base, cls, save) {
  const m = readMap(CACHE);
  m[base] = m[base] || {};
  const ap = save && save.ap ? { str: save.ap.str | 0, dex: save.ap.dex | 0, int: save.ap.int | 0, luk: save.ap.luk | 0 } : null;
  const w = save && (save.weapon || (save.equipped && save.equipped.weapon)); // (2.3) what it holds, for its model on the select screen
  const weapon = w ? { rarity: w.rarity | 0, ...(w.effect === 'edric' ? { effect: 'edric' } : {}) } : null;
  m[base][cls] = { level: shownLevel(save), spec: (save && save.spec) || null, path: (save && save.path) || null, burning: (save && save.burning) || null, burnMoved: (save && save.burnMoved) || null, /* (2.38.0) */ name: (save && typeof save.name === 'string' && save.name) || null, ap, weapon, appearance: appearanceOf(save?.appearance), gear: save?.gear || gearLook(save?.equipped), plain: !!save?.plain, outfit: save && !save.plain && save.outfit === 'u' ? 'u' : null }; // (1.21.1) with its Beyond levels; (15 Dec) and what the character select shows
  writeMap(CACHE, m);
}
/** (2.62.0) The account's characters are these: any other the browser remembers was deleted (here or on another machine). */
export function keepChars(base, keys) {
  const m = readMap(CACHE), all = m[base] || {};
  for (const k in all) if (k !== '_name' && !keys.includes(k)) delete all[k];
  writeMap(CACHE, m);
}
export function cachedChars(base) {
  const all = readMap(CACHE)[base] || {};
  const out = {};
  for (const k in all) if (k !== '_name') out[k] = all[k];
  return out;
}
/** The signed-in name, for the title screen (no need to ask the server just to say hello). */
export function cacheName(base, name) {
  const m = readMap(CACHE);
  m[base] = m[base] || {};
  if (name) m[base]._name = name;
  else delete m[base]._name;
  writeMap(CACHE, m);
}
export function cachedName(base) {
  return (readMap(CACHE)[base] || {})._name || '';
}

/** Call the server's account endpoints. Throws with the server's own words when it says no. */
export async function call(base, path, { method = 'GET', body = null, auth = true } = {}) {
  const token = auth ? sessionFor(base) : '';
  let res;
  try {
    res = await fetch(base + path, {
      method,
      headers: { ...(body ? { 'content-type': 'application/json' } : {}), ...(token ? { authorization: `Bearer ${token}` } : {}) },
      body: body ? JSON.stringify(body) : undefined,
      cache: 'no-store',
    });
  } catch (err) {
    throw new Error('Could not reach the server world.');
  }
  let data = {};
  try {
    data = await res.json();
  } catch (err) {
    /* (an empty answer) */
  }
  if (!res.ok) {
    const e = new Error(data.error || 'That did not work.');
    e.status = res.status;
    e.data = data; // (2.15.7) what else the server said (a merge's plan)
    throw e;
  }
  return data;
}

/** Google's sign-in script, loaded the first time it is needed. */
let gis = null;
export function loadGoogle() {
  if (gis) return gis;
  gis = new Promise((resolve, reject) => {
    if (window.google && window.google.accounts) return resolve(window.google.accounts.id);
    const s = document.createElement('script');
    s.src = 'https://accounts.google.com/gsi/client';
    s.async = true;
    s.onload = () => (window.google && window.google.accounts ? resolve(window.google.accounts.id) : reject(new Error('Google sign-in did not load.')));
    s.onerror = () => {
      gis = null;
      reject(new Error('Google sign-in could not load (is something blocking it?).'));
    };
    document.head.appendChild(s);
  });
  return gis;
}

/**
 * Discord or Steam: open the popup at once (browsers only allow popups straight from a click), ask the server
 * where to send it, and wait for the answer it posts back. Only the opening window can complete a Steam ticket.
 */
export function providerPopup(base, mode, provider) {
  const pop = window.open('about:blank', 'afterwish-'+provider, 'width=640,height=800');
  return new Promise((resolve, reject) => {
    if (!pop) return reject(new Error('Allow the sign-in popup for this site, then try again.'));
    let done = false, state = null;
    const stop = () => {
      done = true;
      window.removeEventListener('message', onMsg);
      clearInterval(watch);
    };
    const origin = new URL(base).origin;
    const onMsg = (e) => {
      if (e.source !== pop || e.origin !== origin || e.data?.afterwish !== 'auth' || e.data.provider !== provider) return;
      if (provider==='steam' && (!state || e.data.state !== state)) return;
      stop();
      if (e.data.ok) resolve(e.data);
      else reject(new Error(e.data.error || 'Sign-in did not work.'));
    };
    window.addEventListener('message', onMsg);
    const watch = setInterval(() => {
      if (pop.closed && !done) {
        clearInterval(watch);
        window.removeEventListener('message', onMsg);
        reject(new Error('The sign-in window was closed.'));
      }
    }, 500);
    call(base, '/auth/'+provider+'/begin', { method: 'POST', body: { mode }, auth: mode === 'link' })
      .then(({ url, state: request }) => {
        state = request;
        pop.location.href = url;
      })
      .catch((err) => {
        stop();
        pop.close();
        reject(err);
      });
  });
}
