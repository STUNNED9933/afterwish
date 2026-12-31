// Accounts and online characters (0.57). Kept in plain files in one folder (on the server:
// /var/lib/afterwish, the service's StateDirectory), written safely (a new file, then a rename) a
// moment after anything changes, and at once when the server stops.
//
//   accounts.json   every account: its id, a display name, which Google and Discord identities sign
//                   in to it, whether its one-time import is used, and its wallet (gold, shards,
//                   rebirths); plus sessions, stored only as SHA-256 hashes (a stolen file signs no one in)
//   chars/<id>.json that account's online characters, one per class (the same save the game keeps)
//
// No emails or real names are kept: Google's account number ("sub") and Discord's user id, and the
// name the player chose. Nothing here talks to Google or Discord (that is auth.mjs).
import { FEAT, featOf, featBetter, FEATS } from '../src/sim/feats.js'; // (2.64.0)
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { RANK_SCORE_CAP, accountRank, BOARD_SEASON, BOARD_PAGE } from '../src/sim/ranks.js';
import { shownLevel } from '../src/config.js';
import { tendBots, BOTS_VERSION } from './boardbots.mjs';
import { useAdd, useCount } from '../src/sim/consumables.js';
import { CLASSES } from '../src/sim/classes.js';
import { gearLook, shownAppearance } from '../src/sim/appearance.js';
import { NAME_RX, spacelessName, nameKey, isClassName, CHAR_SLOTS_MAX, deleteCounts, DELETE_FROM } from '../src/sim/chars.js'; // (15 Dec) every character's name its own
import { STASH_SIZE } from '../src/sim/gearsources.js'; // (2.15.7) a merge's storage
import { cleanPetals, petalsIn, petalItem, BUG_MARKS, bugPaid } from '../src/sim/petals.js'; // (2.71.0) Moonpetals, and bug reports

const BOARD_CLASSES = ['warrior', 'archer', 'mage', 'rogue', ...(CLASSES.mender ? ['mender'] : [])]; // (2.102.0) the Mender's too, once she is open

export const PROVIDERS = ['google', 'discord', 'steam'];
const WEB = ['google', 'discord']; // (2.15.7) the sign-ins paired one to one with a Steam ID
const SESSION_DAYS = 120;
const hash = (token) => crypto.createHash('sha256').update(String(token)).digest('hex');
const newId = () => crypto.randomBytes(9).toString('base64url'); // 12 characters
import { nameOk } from '../src/net/modtext.js'; // (2.18.0)
const cleanName = (s) => String(s || '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 24) || 'Player';

/**
 * (1.13.8) Scores corrected by hand, at the owner's request. Ko Ko's own Berserker run came after levelling on a test
 * build's EXP (Nightmare's prototype EXP from lesser foes), so its 13,687.78 Essence would put everyone else off: it is
 * set to about 13, as he asked.
 */
const SCORE_FIXES = [{ id: 'nm-stunned-1.13.8', heroName: 'STUNNED', cls: 'warrior', from: 13687.78, to: 13.69 }];

export class AccountStore {
  /** `dir`: the folder to keep everything in (made if missing). `now`: a clock, for tests. */
  constructor(dir, { now = () => Date.now(), bots = true } = {}) {
    this.dir = dir;
    this.now = now;
    this.useBots = bots; // (1.21.2) the board's bots (off only in tests of the boards themselves)
    fs.mkdirSync(path.join(dir, 'chars'), { recursive: true, mode: 0o700 });
    const file = path.join(dir, 'accounts.json');
    const data = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : { v: 1, accounts: {}, sessions: {} };
    this.accounts = data.accounts || {};
    this.sessions = {};
    this.onSignOut = new Set();
    // Old installations kept up to ten tokens per account. Keep the
    // last issued token, including when two sign-ins shared a millisecond.
    const latest = new Map();
    for (const [key,s] of Object.entries(data.sessions || {})) {
      if (s.exp >= this.now() && !(latest.get(s.id)?.[1].at > s.at)) latest.set(s.id,[key,s]);
    }
    this.sessions = Object.fromEntries(latest.values());
    this.bots = data.botsV === BOTS_VERSION ? data.bots || {} : {}; // (1.21) the Nightmare Board's bots (boardbots.mjs); (1.21.2) remade when their rules change
    // (level 200) a new season of the Nightmare Board (ranks.js BOARD_SEASON): every record starts again. Ko Ko, 13 December
    // 2026: "you can reset the nightmare board". What each account had is kept aside (`nmPast`, by season), never shown.
    this.boardSeason = Number(data.boardV) || 1;
    if (this.boardSeason !== BOARD_SEASON) {
      for (const a of Object.values(this.accounts)) {
        if (a.nmBoard && Object.keys(a.nmBoard).length) (a.nmPast = a.nmPast || {})[this.boardSeason] = a.nmBoard;
        a.nmBoard = {};
      }
      this.boardSeason = BOARD_SEASON;
      this.bots = {};
      this.seasonTurned = true; // written at the first save
    }
    this.index = new Map(); // 'google:<sub>' -> account id
    for (const a of Object.values(this.accounts)) for (const p of PROVIDERS) if (a[p]) this.index.set(`${p}:${a[p]}`, a.id);
    // (2.15.7) Ko Ko, 21 Dec 2026: "make sure players can only link 1 google account to 1 steam account". A Google (or
    // Discord) sign-in and a Steam ID, once on the same account, are paired for good: removing one and adding another
    // later is refused, on either side. 'google:<sub>' -> Steam ID, 'steam:<id>|google' -> Google sub (and the same for
    // Discord). Pairs that already exist on accounts are recorded at start.
    this.bonds = data.bonds && typeof data.bonds === 'object' ? data.bonds : {};
    let bonded = 0;
    for (const a of Object.values(this.accounts)) if (a.steam && !a.retired) for (const w of WEB) if (a[w] && this.bond(w, a[w], a.steam)) bonded++;
    // (2.71.0) bug reports, each with a number, how it was marked and what it paid (bugs.json, beside the accounts)
    this.bugFile = path.join(dir, 'bugs.json');
    this.bugs = { v: 1, next: 1, list: [] };
    try { if (fs.existsSync(this.bugFile)) this.bugs = JSON.parse(fs.readFileSync(this.bugFile, 'utf8')); } catch (err) { console.error('bugs file unreadable: kept aside', err && err.message); try { fs.copyFileSync(this.bugFile, `${this.bugFile}.bad-${Date.now()}`); } catch { /* nothing more to do */ } }
    if (!Array.isArray(this.bugs.list)) this.bugs = { v: 1, next: 1, list: [] };
    this.chars = new Map(); // account id -> { cls: save } (loaded when first needed)
    this.names = null; // (15 Dec) every character's name (nameIndex), built when first needed
    this.dirty = new Set(); // 'accounts' and/or account ids whose characters changed
    this.timer = null;
    if (this.seasonTurned) this.dirty.add('accounts'); // (level 200) the new season, written at the next save
    if (bonded) this.dirty.add('accounts'); // (2.15.7) pairs found on accounts, written at the next save
    // (1.13.8) one-off corrections, each applied once (and only where the record matches exactly what was reported)
    for (const a of Object.values(this.accounts)) {
      for (const F of SCORE_FIXES) {
        const r = a.nmBoard && a.nmBoard[F.cls];
        if ((a.fixes || []).includes(F.id) || a.heroName !== F.heroName || !r || Math.abs(r.ess - F.from) > 0.5) continue;
        r.ess = F.to;
        (a.fixes = a.fixes || []).push(F.id);
        this.touch('accounts');
      }
    }
  }

  // --------------------------------------------------------------- accounts
  byProvider(provider, pid) {
    const id = this.index.get(`${provider}:${pid}`);
    return id ? this.accounts[id] : null;
  }

  /** Sign in with a provider's identity: the account it belongs to, or a new one. */
  signIn(provider, pid, name) {
    if (!PROVIDERS.includes(provider) || !pid) throw new Error('bad provider');
    let a = this.byProvider(provider, pid);
    if (!a) {
      a = { id: newId(), name: cleanName(name), created: this.now(), [provider]: String(pid), imported: 0, wallet: { gold: 0, tickets: 3, rebirths: 0 } };
      this.accounts[a.id] = a;
      this.index.set(`${provider}:${pid}`, a.id);
      this.touch('accounts');
    }
    return a;
  }

  /**
   * Add a second way to sign in to an account the player is already signed in to. Refused if that
   * identity already belongs to another account (it could only be added by whoever controls both).
   */
  link(accountId, provider, pid) {
    const a = this.accounts[accountId];
    if (!a || !PROVIDERS.includes(provider) || !pid) return { ok: false, reason: 'Not signed in.' };
    const other = this.byProvider(provider, pid);
    if (other && other.id !== a.id) return { ok: false, reason: `That ${cap(provider)} account already signs in to a different Afterwish account.` };
    if (a[provider] && a[provider] !== String(pid)) return { ok: false, reason: `This account already has a ${cap(provider)} sign-in. Remove it first.` };
    const clash = this.bondClash(a, provider, pid);
    if (clash) return { ok: false, reason: clash };
    a[provider] = String(pid);
    this.index.set(`${provider}:${pid}`, a.id);
    if (a.steam) for (const w of WEB) if (a[w]) this.bond(w, a[w], a.steam);
    this.touch('accounts');
    return { ok: true };
  }

  /** (2.15.7) Record that a Google/Discord sign-in and a Steam ID are paired. True when it is new. */
  bond(web, wid, steamId) {
    const k1 = `${web}:${wid}`, k2 = `steam:${steamId}|${web}`;
    if (this.bonds[k1] === String(steamId) && this.bonds[k2] === String(wid)) return false;
    if (this.bonds[k1] || this.bonds[k2]) return false; // an older pair stands (never overwritten)
    this.bonds[k1] = String(steamId); this.bonds[k2] = String(wid);
    return true;
  }

  /** (2.15.7) Why adding `provider` `pid` to account `a` would break a pair, or '' when it would not. */
  bondClash(a, provider, pid) {
    pid = String(pid);
    if (provider === 'steam') {
      for (const w of WEB) {
        const was = this.bonds[`steam:${pid}|${w}`];
        if (was && (!a[w] || a[w] !== was)) return `That Steam account is already paired with a different ${cap(w)} account. Each Steam account pairs with one ${cap(w)} account only.`;
        const mine = a[w] && this.bonds[`${w}:${a[w]}`];
        if (mine && mine !== pid) return `Your ${cap(w)} account is already paired with a different Steam account. Each ${cap(w)} account pairs with one Steam account only.`;
      }
    } else if (WEB.includes(provider)) {
      const was = this.bonds[`${provider}:${pid}`];
      if (was && was !== a.steam) return `That ${cap(provider)} account is already paired with a different Steam account. Each ${cap(provider)} account pairs with one Steam account only.`;
      const mine = a.steam && this.bonds[`steam:${a.steam}|${provider}`];
      if (mine && mine !== pid) return `This Steam account is already paired with a different ${cap(provider)} account. Each Steam account pairs with one ${cap(provider)} account only.`;
    }
    return '';
  }

  /**
   * (2.15.7) Ko Ko, 21 Dec 2026: "take care of all the edge cases when handling players accounts (e.g if player made an
   * account with steam already but then wants to merge with his google account which also has data)". What merging
   * account `fromId` into `intoId` would do, or why it cannot: { ok, heroes: [{ key, name, to }], clash, keep, lacuna,
   * stash } or { ok: false, reason }. The player has proved they hold both (signed in to one, a code from the other).
   */
  mergePlan(intoId, fromId) {
    const A = this.accounts[intoId], B = this.accounts[fromId];
    if (!A || !B || A.retired || B.retired) return { ok: false, reason: 'Not signed in.' };
    if (A.id === B.id) return { ok: false, reason: 'That is this account already.' };
    for (const p of PROVIDERS) if (A[p] && B[p] && A[p] !== B[p]) return { ok: false, reason: `Both accounts have their own ${cap(p)} sign-in. Remove one of them first (Account, on the title screen), then try again.` };
    // the pairs (one Google, one Steam) hold for what the merged account would have
    const merged = { ...A }; for (const p of PROVIDERS) if (!A[p] && B[p]) merged[p] = B[p];
    if (merged.steam) for (const w of WEB) if (merged[w]) {
      const a = this.bonds[`${w}:${merged[w]}`], b = this.bonds[`steam:${merged.steam}|${w}`];
      if ((a && a !== merged.steam) || (b && b !== merged[w])) return { ok: false, reason: `That ${cap(w)} account is already paired with a different Steam account. Each pairs with one only.` };
    }
    const mine = this.charsOf(A.id), theirs = this.charsOf(B.id);
    const n = Object.keys(mine).length + Object.keys(theirs).length;
    if (n > CHAR_SLOTS_MAX) return { ok: false, reason: `Together the accounts have ${n} heroes, more than the ${CHAR_SLOTS_MAX} an account can hold. Delete some first.` };
    const taken = new Set(Object.keys(mine)), heroes = [];
    const pathOf = (k, c) => String((c && (c.path || c.spec)) || k.split('~')[0]);
    const mineP = new Set(Object.entries(mine).map(([k, c]) => pathOf(k, c)));
    let clash = 0;
    for (const [k, c] of Object.entries(theirs)) {
      // (Ko Ko chose: keep both) a hero on a path this account has already goes to a slot of its own (path~2, ~3...)
      let to = k;
      if (taken.has(to) || mineP.has(pathOf(k, c))) { const base = k.split('~')[0]; let i = 2; while (taken.has(`${base}~${i}`) && i < 99) i++; to = `${base}~${i}`; clash++; }
      taken.add(to);
      heroes.push({ key: k, to, name: (c && c.name) || k, level: (c && c.level) || 1 });
    }
    const keep = A.keep && B.keep ? (keepWorth(B.keep) > keepWorth(A.keep) ? 'theirs' : 'yours') : B.keep ? 'theirs' : A.keep ? 'yours' : null;
    const lacuna = A.lacuna && B.lacuna ? ((B.lacuna.xp || 0) > (A.lacuna.xp || 0) ? 'theirs' : 'yours') : null;
    const stash = ((A.stash && A.stash.items) || []).length + ((B.stash && B.stash.items) || []).length;
    return { ok: true, heroes, clash, keep, bothKeeps: !!(A.keep && B.keep), lacuna, stash, over: Math.max(0, stash - STASH_SIZE) };
  }

  /**
   * (2.15.7) Merge account `fromId` into `intoId`: every hero, the wallet, the Wishing Shop (tokens, prizes, dragons,
   * collections), storage, records and boards, and its ways to sign in. Nothing is deleted: the merged-from account is
   * set aside (`retired`, its heroes' file kept under chars/merged/), and of two Wishkeeps (or two Lacuna records) the
   * further one is used and the other kept aside on the account. Both are signed out first (their live heroes saved).
   */
  mergeInto(intoId, fromId) {
    let plan = this.mergePlan(intoId, fromId);
    if (!plan.ok) return plan;
    const A = this.accounts[intoId], B = this.accounts[fromId];
    this.signOut(A.id); this.signOut(B.id);
    // (2.16.5) planned again now: signing out saved any hero still in the game (one made there since would have been
    // left out of the merge, kept only in the merged-from file)
    plan = this.mergePlan(intoId, fromId);
    if (!plan.ok) return plan;
    const mine = this.charsOf(A.id), theirs = this.charsOf(B.id);
    // the heroes' file of the merged-from account: kept, out of the way (never read as an account's again)
    const back = path.join(this.dir, 'chars', 'merged');
    fs.mkdirSync(back, { recursive: true, mode: 0o700 });
    write(path.join(back, `${B.id}.json`), theirs);
    const idx = this.nameIndex();
    for (const h of plan.heroes) {
      const c = theirs[h.key];
      mine[h.to] = h.to === h.key ? c : { ...c, key: h.to };
      if (c && typeof c.name === 'string') idx.set(nameKey(spacelessName(c.name)), `${A.id}:${h.to}`);
    }
    // the wallet: added (rebirths: the most)
    const wa = A.wallet || {}, wb = B.wallet || {};
    A.wallet = { gold: (wa.gold || 0) + (wb.gold || 0), tickets: (wa.tickets || 0) + (wb.tickets || 0), rebirths: Math.max(wa.rebirths || 0, wb.rebirths || 0) };
    // the Wishing Shop: tokens and pulls added, prizes, dragons and collections together (the best of each)
    if (B.shop) A.shop = mergeShop(A.shop, B.shop);
    // (2.71.0) Moonpetals and what they bought: together; and the reports it sent are now this account's
    if (B.petals) {
      const x = cleanPetals(A.petals), y = cleanPetals(B.petals);
      A.petals = cleanPetals({ free: x.free + y.free, paid: x.paid + y.paid, own: [...x.own, ...y.own], log: [...x.log, ...y.log].sort((p, q) => p.at - q.at), bugs: x.bugs + y.bugs });
      B.petalsMoved = B.petals; delete B.petals;
    }
    if (B.bugNews) { A.bugNews = [...(A.bugNews || []), ...B.bugNews].slice(-20); delete B.bugNews; }
    for (const r of this.bugs.list) if (r.acct === B.id) { r.acct = A.id; this.touch('bugs'); }
    // storage: both; what does not fit waits (stashMore) and comes in as room is made (stashOf)
    const items = [...((A.stash && A.stash.items) || []), ...((B.stash && B.stash.items) || [])];
    A.stash = { ...(A.stash || {}), items: items.slice(0, STASH_SIZE) };
    if (items.length > STASH_SIZE) A.stashMore = [...(A.stashMore || []), ...items.slice(STASH_SIZE)];
    if (B.stashMore) A.stashMore = [...(A.stashMore || []), ...B.stashMore];
    // one Wishkeep and one Lacuna per account: the further one, the other kept aside
    if (plan.keep === 'theirs') { if (A.keep) A.keepAside = A.keep; A.keep = B.keep; } else if (B.keep) A.keepAside = B.keep;
    if (plan.lacuna === 'theirs') { A.lacunaAside = A.lacuna; A.lacuna = B.lacuna; } else if (B.lacuna && !A.lacuna) A.lacuna = B.lacuna; else if (B.lacuna) A.lacunaAside = B.lacuna;
    // records and boards: the best of each
    const wk = (B.weekly || {}), wa2 = (A.weekly || {});
    if (B.weekly) A.weekly = { claimed: [...new Set([...(wa2.claimed || []), ...(wk.claimed || [])])].slice(-60), titles: [...new Set([...(wa2.titles || []), ...(wk.titles || [])])].slice(0, 60) };
    for (const [cls, r] of Object.entries(B.nmBoard || {})) { A.nmBoard = A.nmBoard || {}; if (!A.nmBoard[cls] || (r && r.ess > A.nmBoard[cls].ess)) A.nmBoard[cls] = r; }
    if ((B.breachBest || 0) > (A.breachBest || 0)) { A.breachBest = B.breachBest; A.breachCls = B.breachCls; A.breachAt = B.breachAt; }
    if (B.breachWeek > (A.breachWeek || 0) || (B.breachWeek === A.breachWeek && (B.breachWeekBest || 0) > (A.breachWeekBest || 0))) { A.breachWeek = B.breachWeek; A.breachWeekBest = B.breachWeekBest; A.breachWeekCls = B.breachWeekCls; A.breachWeekAt = B.breachWeekAt; }
    if (!A.board && B.board) A.board = B.board;
    A.imported = Math.max(A.imported || 0, B.imported || 0);
    if (B.fixes) A.fixes = [...new Set([...(A.fixes || []), ...B.fixes])];
    // the ways to sign in move over; the pairs are recorded
    for (const p of PROVIDERS) if (B[p]) { this.index.delete(`${p}:${B[p]}`); if (!A[p]) { A[p] = B[p]; this.index.set(`${p}:${A[p]}`, A.id); } delete B[p]; }
    if (A.steam) for (const w of WEB) if (A[w]) this.bond(w, A[w], A.steam);
    B.retired = { into: A.id, at: this.now(), merged: plan.heroes.map((h) => h.key) };
    this.chars.delete(B.id); this.dirty.delete(B.id);
    try { fs.renameSync(path.join(this.dir, 'chars', `${B.id}.json`), path.join(back, `${B.id}.json`)); } catch { /* it had no file: kept above */ }
    this.touch(A.id); this.touch('accounts'); this.flush();
    return { ok: true, heroes: plan.heroes, clash: plan.clash, keep: plan.keep, bothKeeps: plan.bothKeeps };
  }

  /**
   * (2.6.8) Add a Steam ID to the account that has the heroes (link.mjs). If the Steam ID already signs in to an
   * account of its own, that account is set aside only when it holds nothing (no heroes, no other sign-in); otherwise
   * nothing changes and the reason says why. Never merges, never deletes.
   */
  linkSteamInto(accountId, pid) {
    const a = this.accounts[accountId];
    if (!a) return { ok: false, reason: 'Not signed in.' };
    pid = String(pid);
    if (a.steam === pid) return { ok: true };
    if (a.steam) return { ok: false, reason: 'This account already has a different Steam account. Remove it first (Account, on the title screen).' };
    const clash = this.bondClash(a, 'steam', pid); // (2.15.7) checked before anything is set aside
    if (clash) return { ok: false, reason: clash };
    const other = this.byProvider('steam', pid);
    if (other && other.id !== a.id) {
      const heroes = Object.keys(this.charsOf(other.id) || {}).length;
      // (2.15.7) a Steam account with heroes (or another sign-in) of its own is merged in, with the player's yes (link.mjs)
      if (heroes || other.google || other.discord) return { ok: false, merge: other.id, reason: `That Steam account has ${heroes ? (heroes > 1 ? `${heroes} heroes of its own` : 'a hero of its own') : 'another sign-in'}. Merge the two accounts to bring everything together.` };
      this.signOut(other.id);
      this.index.delete(`steam:${pid}`);
      delete other.steam;
      other.retired = { into: a.id, at: this.now() }; // kept, empty, on disk
    }
    return this.link(a.id, 'steam', pid);
  }

  /** Remove a way to sign in, as long as another one remains. */
  unlink(accountId, provider) {
    const a = this.accounts[accountId];
    if (!a || !PROVIDERS.includes(provider) || !a[provider]) return { ok: false, reason: 'Nothing to remove.' };
    if (!PROVIDERS.some((p) => p !== provider && a[p])) return { ok: false, reason: 'That is the only way you sign in. Add another before removing it.' };
    this.index.delete(`${provider}:${a[provider]}`);
    delete a[provider];
    if (provider === 'steam') {
      for (const [key, session] of Object.entries(this.sessions)) {
        if (session.id === accountId && session.provider === 'steam') delete this.sessions[key];
      }
    }
    this.touch('accounts');
    return { ok: true };
  }

  // --------------------------------------------------------------- sessions
  /** A new sign-in token for the account (only its hash is kept). */
  newSession(accountId, provider, exp = this.now() + SESSION_DAYS * 864e5) {
    const token = crypto.randomBytes(32).toString('base64url');
    // Save and detach live players before the next login reads the roster.
    this.signOut(accountId);
    this.sessions[hash(token)] = { id: accountId, provider, exp, at: this.now() };
    this.touch('accounts');
    return token;
  }

  signOut(id) {
    for (const fn of this.onSignOut) fn(id);
    for (const [key,s] of Object.entries(this.sessions)) if (s.id === id) delete this.sessions[key];
    this.touch('accounts');
  }

  resume(token) {
    const current = this.sessions[hash(token)];
    return current && this.bySession(token) ? this.newSession(current.id,current.provider,current.exp) : null;
  }

  /** The account a token signs in to, or null (unknown or expired). */
  bySession(token) {
    if (!token || typeof token !== 'string' || token.length > 100) return null;
    const s = this.sessions[hash(token)];
    if (!s) return null;
    if (s.exp < this.now()) {
      delete this.sessions[hash(token)];
      this.touch('accounts');
      return null;
    }
    return this.accounts[s.id] || null;
  }

  endSession(token) {
    const session = this.sessions[hash(token)];
    if (session) this.signOut(session.id);
  }

  // --------------------------------------------------------------- characters
  charsOf(accountId) {
    if (!this.chars.has(accountId)) {
      const f = path.join(this.dir, 'chars', `${accountId}.json`);
      this.chars.set(accountId, fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : {});
      // (1.13.8) and the hero's own "best" in its save, for a corrected score
      const a = this.accounts[accountId], cs = this.chars.get(accountId);
      for (const F of SCORE_FIXES) {
        const b = a && (a.fixes || []).includes(F.id) && cs[F.cls] && cs[F.cls].nmBest;
        if (b && Math.abs(b.ess - F.from) <= 0.5) { b.ess = F.to; this.touch(accountId); }
      }
    }
    return this.chars.get(accountId);
  }
  /**
   * (15 Dec) Ko Ko: "I also want the game to check that no characters have same names in this game, so every class
   * should have a unique name (make sure to inform players name is taken during character creation if already
   * existing)". Every character's name on this server, compared in lower case: name -> 'account:key'. Built from all
   * the characters' files the first time it is asked (names two characters already shared stay with both; no new one
   * can take them).
   */
  nameIndex() {
    if (this.names) return this.names;
    this.names = new Map();
    const dir = path.join(this.dir, 'chars');
    for (const f of fs.existsSync(dir) ? fs.readdirSync(dir) : []) {
      if (!f.endsWith('.json')) continue;
      const id = f.slice(0, -5);
      let cs = this.chars.get(id);
      if (!cs) { try { cs = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')); } catch { continue; } }
      for (const [k, c] of Object.entries(cs || {})) if (c && typeof c.name === 'string' && !this.names.has(nameKey(spacelessName(c.name)))) this.names.set(nameKey(spacelessName(c.name)), `${id}:${k}`); // (2.6.2) a name from before, as it will be fixed
    }
    for (const [id, cs] of this.chars) for (const [k, c] of Object.entries(cs || {})) if (c && typeof c.name === 'string' && !this.names.has(nameKey(spacelessName(c.name)))) this.names.set(nameKey(spacelessName(c.name)), `${id}:${k}`);
    return this.names;
  }
  /** (15 Dec) Whether a character may take `name`: { ok } or { ok: false, reason }. Its own name (accountId, key) is free to it. */
  nameFree(name, accountId = null, key = null) {
    name = String(name || '').trim().replace(/\s+/g, ' ');
    if (!NAME_RX.test(name)) return { ok: false, reason: 'A name is 2 to 12 letters or digits, with _ between if you like (no spaces).' };
    if (isClassName(name)) return { ok: false, reason: `"${name}" can't be used as a name. Choose another.` };
    if (!nameOk(name)) return { ok: false, reason: 'That name is not allowed. Choose another.' }; // (2.18.0) the name rule (src/net/modtext.js)
    const who = this.nameIndex().get(nameKey(name));
    if (who && who !== `${accountId}:${key}`) return { ok: false, reason: `The name "${name}" is already taken. Choose another.` };
    return { ok: true, name };
  }
  /** (15 Dec) The name is this character's now (after nameFree said so). */
  claimName(accountId, key, name) {
    this.nameIndex().set(nameKey(name), `${accountId}:${key}`);
  }
  /**
   * (2.6.2) A character whose name has a space (from before names lost them): its spaces become _, and if another
   * character has that, a digit at its end. Claimed for it, the old one let go. Returns the name it has now.
   */
  fixName(accountId, key, name) {
    const idx = this.nameIndex(), me = `${accountId}:${key}`;
    const base = spacelessName(name);
    let cand = base;
    for (let i = 2; i < 1000 && idx.get(nameKey(cand)) && idx.get(nameKey(cand)) !== me; i++) cand = base.slice(0, 12 - String(i).length) + i;
    if (idx.get(nameKey(name)) === me) idx.delete(nameKey(name));
    idx.set(nameKey(cand), me);
    return cand;
  }
  /**
   * (2.62.0) A character its player deletes from the select page. It leaves the account at once (its slot, its name and its Burning with it), and is kept whole beside the
   * others, in chars/deleted/<account>.json, for DELETED.days: someone who regrets it can be given it back (undeleteChar). `name`: typed by the player, as the hero has it.
   */
  deleteChar(accountId, key, name) {
    const a = this.accounts[accountId], mine = a && this.charsOf(accountId), save = mine && Object.prototype.hasOwnProperty.call(mine, key) ? mine[key] : null;
    if (!save) return { ok: false, reason: 'That character is not on this account.' };
    const called = typeof save.name === 'string' && save.name ? save.name : null;
    if (called && nameKey(String(name || '')) !== nameKey(called)) return { ok: false, reason: `Type the name exactly: ${called}.` };
    const t = this.now(), day = 86400000, file = path.join(this.dir, 'chars', 'deleted', `${accountId}.json`);
    const kept = this.deletedChars(accountId).filter((d) => t - d.at < DELETED.days * day);
    const L = this.deletesLeft(accountId); // (2.103.2) only a hero somebody has put time into counts
    if (deleteCounts(save) && L.left <= 0) return { ok: false, reason: `Only ${L.aDay} heroes of level ${L.from} or above can be deleted in a day. The next one can go in about ${hoursTo(L.next - t)}.` };
    kept.push({ key, at: t, save });
    fs.mkdirSync(path.dirname(file), { recursive: true, mode: 0o700 });
    write(file, keepCopies(kept)); // (kept first: nothing is let go before its copy is on the disk)
    delete mine[key];
    if (called) { const idx = this.nameIndex(), k = nameKey(called); if (idx.get(k) === `${accountId}:${key}`) idx.delete(k); }
    this.touch(accountId); this.flush();
    return { ok: true };
  }
  /** (2.103.2) How many heroes that count this account may still delete today: { aDay, from, left, next } (`next`: when one more may go, if none may now). */
  deletesLeft(accountId) {
    const t = this.now(), day = 86400000, was = this.deletedChars(accountId).filter((d) => t - d.at < day && deleteCounts(d.save)).map((d) => d.at).sort((a, b) => a - b), left = Math.max(0, DELETED.aDay - was.length);
    return { aDay: DELETED.aDay, from: DELETE_FROM, left, ...(left ? {} : { next: was[was.length - DELETED.aDay] + day }) };
  }
  deletedChars(accountId) {
    try { const d = JSON.parse(fs.readFileSync(path.join(this.dir, 'chars', 'deleted', `${accountId}.json`), 'utf8')); return Array.isArray(d) ? d : []; } catch { return []; }
  }
  /** (2.62.0) One given back (by whoever runs the server): under its own key if that is free again, its name too, or as fixName leaves it. */
  undeleteChar(accountId, key) {
    const list = this.deletedChars(accountId), d = [...list].reverse().find((x) => x.key === key), mine = this.accounts[accountId] && this.charsOf(accountId);
    if (!d || !mine || mine[key]) return { ok: false };
    const save = { ...d.save, ...(typeof d.save.name === 'string' ? { name: this.fixName(accountId, key, d.save.name) } : {}) };
    this.putChar(accountId, key, save);
    write(path.join(this.dir, 'chars', 'deleted', `${accountId}.json`), list.filter((x) => x !== d));
    this.flush();
    return { ok: true, name: save.name };
  }
  getChar(accountId, cls) {
    return this.charsOf(accountId)[cls] || null;
  }
  putChar(accountId, cls, save) {
    if (!this.accounts[accountId] || !save) return;
    this.charsOf(accountId)[cls] = save;
    this.touch(accountId);
    if (typeof save.name === 'string' && NAME_RX.test(save.name) && this.names && !this.names.has(nameKey(save.name))) this.names.set(nameKey(save.name), `${accountId}:${cls}`); // (15 Dec)
    // (1.9.9) the account's best Breach sealed, for the server's leaderboard
    const best = Math.max(0, Math.floor(Number(save.breach && save.breach.best) || 0));
    const a = this.accounts[accountId];
    // (1.9.17) this week's best, for the weekly board
    const wk = Math.floor(Number(save.breach && save.breach.week) || 0), wb = Math.max(0, Math.floor(Number(save.breach && save.breach.weekBest) || 0));
    if (wb > 0 && (wk > (a.breachWeek || 0) || (wk === a.breachWeek && wb > (a.breachWeekBest || 0)))) {
      if (wk !== a.breachWeek) a.breachWeekBest = 0;
      a.breachWeek = wk;
      a.breachWeekBest = Math.max(a.breachWeekBest || 0, wb);
      a.breachWeekCls = String(cls);
      a.breachWeekAt = this.now();
      this.touch('accounts');
    }
    // (2.16.0) the Echo Gauntlet: this week's best by subclass, for the week's board
    const G = save.gauntlet;
    if (G && G.week > 0 && G.floors > 0) {
      const spec = String(save.path || save.spec || cls).split('~')[0].slice(0, 16);
      const gw = a.gWeek === G.week ? a.gBest || {} : {};
      const was = gw[spec];
      const depth = Math.max(1, Math.min(10, G.depth | 0 || 1)), wd = (was && was.depth) || 1; // (Echo Depth: deeper ranks first)
      if (!was || depth > wd || (depth === wd && (G.floors > was.floors || (G.floors === was.floors && G.secs < was.secs)))) {
        gw[spec] = { depth, floors: Math.min(6, G.floors | 0), secs: Math.max(1, G.secs | 0), name: typeof save.name === 'string' ? save.name.slice(0, 12) : '', at: this.now() };
        a.gWeek = G.week; a.gBest = gw;
        this.touch('accounts');
      }
    }
    // (2.64.0) the Feat of the Month: the account's best of the month, by any of its heroes (sim/feats.js)
    const FT = save.feat;
    if (FT && FT.month > 0 && FT.score != null && FT.v === FEAT.v) { // (`v`: a score by the rules as they are, feats.js)
      const id = featOf(FT.month | 0).id, score = Math.max(0, Math.min(1e5, Math.floor(Number(FT.score) || 0))), was = a.feat && a.feat.month === FT.month && a.feat.v === FEAT.v ? a.feat.score : null;
      if ((!a.feat || FT.month >= a.feat.month) && featBetter(id, score, was)) {
        a.feat = { v: FEAT.v, month: FT.month | 0, score, name: typeof save.name === 'string' ? save.name.slice(0, 12) : '', spec: String(save.path || save.spec || cls).split('~')[0].slice(0, 16), at: this.now() };
        this.touch('accounts');
      }
    }
    // (2.20.0) the World Boss: this hero's points for its week, into the server's pool (sim/worldboss.js)
    const WB = save.worldBoss;
    if (WB && WB.week > 0 && WB.pts > 0) {
      const wb = a.wb && a.wb.week === WB.week ? a.wb : { week: WB.week | 0, pts: {} };
      const v = Math.max(0, Math.min(1e7, Math.floor(Number(WB.pts) || 0)));
      if (wb !== a.wb || wb.pts[cls] !== v) { wb.pts[cls] = v; a.wb = wb; this.wbAt = 0; this.touch('accounts'); }
    }
    if (best > (a.breachBest || 0)) {
      a.breachBest = best;
      a.breachCls = String(cls);
      a.breachAt = this.now();
      this.touch('accounts');
    }
  }
  /** (2.16.0) The Echo Gauntlet's board for week `week`: the best runs (depth, floors, then time), each with its subclass. */
  gauntletTop(week, n = 10) {
    const rows = [];
    for (const a of Object.values(this.accounts)) if (a.gWeek === week && a.gBest) for (const [spec, r] of Object.entries(a.gBest)) rows.push({ name: r.name || a.heroName || a.name, spec, depth: r.depth || 1, floors: r.floors, secs: r.secs, at: r.at || 0 });
    rows.sort((x, y) => y.depth - x.depth || y.floors - x.floors || x.secs - y.secs || x.at - y.at);
    const top = rows.slice(0, n), bySpec = {};
    for (const r of rows) if (!bySpec[r.spec]) bySpec[r.spec] = r; // each subclass's best
    return { top: top.map(({ at, ...r }) => r), bySpec: Object.fromEntries(Object.entries(bySpec).map(([k, { at, ...r }]) => [k, r])) };
  }
  /** (2.64.0) The Feat of the Month's board: each account's best, the first there ahead of an equal. A banned account is not listed. */
  featTop(month, n = 10) {
    const id = featOf(month).id, low = FEATS[id].better === 'low';
    return Object.values(this.accounts).filter((a) => a.feat && a.feat.month === month && a.feat.v === FEAT.v && !a.retired && !(a.mod && a.mod.ban > this.now()))
      .sort((x, y) => (low ? x.feat.score - y.feat.score : y.feat.score - x.feat.score) || (x.feat.at || 0) - (y.feat.at || 0))
      .slice(0, n).map((a) => ({ name: a.feat.name || a.heroName || '', spec: a.feat.spec, score: a.feat.score }));
  }
  /** (1.9.17) This week's board: the highest Breaches sealed in week `week` (first there ranks higher). */
  breachWeekTop(week, n = 10) {
    return Object.values(this.accounts)
      .filter((a) => a.breachWeek === week && a.breachWeekBest > 0)
      .sort((x, y) => y.breachWeekBest - x.breachWeekBest || (x.breachWeekAt || 0) - (y.breachWeekAt || 0))
      .slice(0, n)
      .map((a) => ({ name: a.heroName || a.name, best: a.breachWeekBest, cls: a.breachWeekCls || '' }));
  }
  /**
   * (2.20.0) The Rankings. Ko Ko, 22 December 2026: "players also want hireachy, so a ranking leaderboard feels
   * necessary and being able to inspect other players' power". Each hero's level and Combat Power as the server world
   * last saw them (shards.js sendSave), kept on its account. A hero is listed under its own name; nothing else of the
   * account is. A banned account is not listed.
   */
  ladderNote(accountId, key, row) {
    const a = this.accounts[accountId];
    if (!a || !row || !key) return;
    const level = Math.max(1, Math.min(9999, Math.floor(Number(row.level) || 1))), cp = Math.max(0, Math.floor(Number(row.cp) || 0));
    const L = a.ladder || (a.ladder = {}), was = L[key];
    const name = typeof row.name === 'string' ? row.name.slice(0, 16) : '';
    // (2.21.0) the other boards: the deepest Spirit Realm depth cleared [depth, seconds], the strongest Boss Hall boss
    // beaten [rank, seconds, id, hard]. Kept when a later note has none (a save from before them, or a field missing).
    const num = (v, lo, hi) => Math.max(lo, Math.min(hi, Number(v) || 0));
    const realm = Array.isArray(row.realm) && row.realm[0] >= 1 ? [Math.floor(num(row.realm[0], 1, 999)) /* (2.110.2: 99, and the dungeon has a hundred floors) */, Math.round(num(row.realm[1], 0, 3600) * 10) / 10, 2] : (was && was.realm) || undefined; // (2.56.0) the 2: since each depth has a level of its own. What was cleared before that is kept here, and not ranked against it
    const boss = Array.isArray(row.boss) && row.boss[0] >= 1 && /^[a-z0-9_]{1,24}$/.test(String(row.boss[2] || '')) ? [Math.floor(num(row.boss[0], 1, 9999)), Math.round(num(row.boss[1], 0.1, 7200) * 10) / 10, String(row.boss[2]), row.boss[3] ? 1 : 0] : (was && was.boss) || undefined;
    const same = (x, y) => JSON.stringify(x || null) === JSON.stringify(y || null);
    if (was && was.level === level && was.name === name && was.spec === (row.spec || '') && Math.abs((was.cp || 0) - cp) <= (was.cp || 0) * 0.01 && same(was.realm, realm) && same(was.boss, boss)) return; // (nothing worth a write)
    L[key] = { name, cls: String(row.cls || '').slice(0, 16), spec: String(row.spec || '').slice(0, 16), level, cp: cp || (was && was.cp) || 0, at: was && was.level === level ? was.at : this.now() };
    if (realm) { L[key].realm = realm; L[key].realmAt = was && same(was.realm, realm) ? was.realmAt || this.now() : this.now(); }
    if (boss) { L[key].boss = boss; L[key].bossAt = was && same(was.boss, boss) ? was.bossAt || this.now() : this.now(); }
    this.ladderAt = 0;
    this.touch('accounts');
  }
  /** Every listed hero, best first. by: 'level' (first to reach it ranks higher) or 'cp'. cls: '' for everyone, or a class id. */
  ladderRows(by = 'level', cls = '') {
    const k = `${by}:${cls}`, now = this.now();
    if (this.ladderMemo && this.ladderMemo[k] && this.ladderAt && now - this.ladderAt < 30000) return this.ladderMemo[k];
    if (!this.ladderAt || now - this.ladderAt >= 30000) { this.ladderMemo = {}; this.ladderAt = now; }
    const rows = [];
    for (const [id, a] of Object.entries(this.accounts)) {
      if (!a.ladder) continue;
      if (a.retired || (a.mod && a.mod.ban > now)) continue;
      for (const [key, r] of Object.entries(a.ladder)) if (r && r.name && (!cls || r.cls === cls) && (by !== 'realm' || (r.realm && r.realm[2] === 2)) && (by !== 'boss' || r.boss)) rows.push({ id, key, name: r.name, cls: r.cls, spec: r.spec, level: r.level, cp: r.cp || 0, at: r.at || 0, realm: r.realm || null, boss: r.boss || null, realmAt: r.realmAt || 0, bossAt: r.bossAt || 0 });
    }
    // (2.21.0) 'realm': the deepest depth, then the fastest there, then who got there first. 'boss': the strongest boss
    // beaten, then the fastest, then who did it first. (A time of 0 is a depth cleared before times were kept: last.)
    const secs = (v) => (v > 0 ? v : 1e9);
    rows.sort(by === 'realm' ? (x, y) => y.realm[0] - x.realm[0] || secs(x.realm[1]) - secs(y.realm[1]) || x.realmAt - y.realmAt
      : by === 'boss' ? (x, y) => y.boss[0] - x.boss[0] || secs(x.boss[1]) - secs(y.boss[1]) || x.bossAt - y.bossAt
      : by === 'cp' ? (x, y) => y.cp - x.cp || y.level - x.level || x.at - y.at : (x, y) => y.level - x.level || x.at - y.at || y.cp - x.cp);
    return (this.ladderMemo[k] = rows);
  }
  /** A page of the Rankings (page 0 with `accountId`: the page that account's best hero is on), with where the account stands. */
  ladderPage(by = 'level', cls = '', page = -1, accountId = null, per = 20) {
    by = ['cp', 'realm', 'boss'].includes(by) ? by : 'level';
    const rows = this.ladderRows(by, cls), mine = accountId ? rows.findIndex((r) => r.id === accountId) : -1;
    const pages = Math.max(1, Math.ceil(rows.length / per));
    const pg = Math.max(0, Math.min(pages - 1, page >= 0 ? Math.floor(page) : mine >= 0 ? Math.floor(mine / per) : 0));
    return {
      by, cls, page: pg, pages, total: rows.length, me: mine >= 0 ? { place: mine + 1, name: rows[mine].name } : null,
      rows: rows.slice(pg * per, pg * per + per).map((r, i) => ({ place: pg * per + i + 1, name: r.name, cls: r.cls, spec: r.spec, level: r.level, cp: r.cp, realm: r.realm || undefined, boss: r.boss || undefined, me: r.id === accountId })),
    };
  }
  /**
   * (2.20.0) The World Boss's pool for week `week`: every hero's points, the players who struck, and the goal (`per`
   * for each of them, so it can be felled by two friends or by two hundred). The ten who gave most, by hero name.
   */
  worldPool(week, per = 1200, n = 10) {
    const now = this.now();
    if (this.wbMemo && this.wbMemo.week === week && this.wbAt && now - this.wbAt < 30000) return this.wbMemo;
    let total = 0, heroes = 0;
    const rows = [];
    for (const a of Object.values(this.accounts)) {
      if (a.retired || !a.wb || a.wb.week !== week) continue;
      const mine = Object.values(a.wb.pts || {}).reduce((x, y) => x + (Number(y) || 0), 0);
      if (!(mine > 0)) continue;
      total += mine; heroes++;
      if (!(a.mod && a.mod.ban > now)) rows.push({ name: a.heroName || a.name, pts: mine });
    }
    rows.sort((x, y) => y.pts - x.pts);
    this.wbAt = now;
    return (this.wbMemo = { week, total, heroes, goal: Math.max(1, heroes) * per, top: rows.slice(0, n) });
  }
  /** (1.9.9) The accounts that have sealed the highest Breaches (first to get there ranks higher). */
  breachTop(n = 10) {
    return Object.values(this.accounts)
      .filter((a) => a.breachBest > 0)
      .sort((x, y) => y.breachBest - x.breachBest || (x.breachAt || 0) - (y.breachAt || 0))
      .slice(0, n)
      .map((a) => ({ name: a.heroName || a.name, best: a.breachBest, cls: a.breachCls || '' }));
  }
  /**
   * (1.9.41) The name this account last played under on a server (its name in Haven): what the boards show, never
   * the name on its Google or Discord sign-in.
   */
  setHeroName(accountId, name) {
    const a = this.accounts[accountId];
    name = String(name || '').trim().slice(0, 16);
    if (!a || !name || a.heroName === name) return;
    a.heroName = name;
    this.touch('accounts');
  }
  /**
   * (1.9.35) The Nightmare board: the most Eternity Essence one account's hero of a class has earned from a single
   * Nightmare boss. Written by the server when its own copy of the fight pays out (not from a save).
   */
  nmRecord(accountId, cls, ess, boss = '') {
    const a = this.accounts[accountId];
    // (level 200) the board keeps a score: the fight's Essence times BOARD_SCORE (the caller converts), whole
    ess = Math.round(Math.min(RANK_SCORE_CAP, Number(ess) || 0)); // (1.21) room for every rank
    cls = String(cls || '').slice(0, 16);
    if (!a || !cls || !(ess > 0)) return false;
    const board = a.nmBoard || (a.nmBoard = {});
    if (board[cls] && board[cls].ess >= ess) return false;
    board[cls] = { ess, boss: String(boss || '').slice(0, 40), at: this.now() };
    this.touch('accounts');
    return true;
  }
  /**
   * (1.9.35) Each class's Nightmare board: { cls: [{ name, ess, boss, id, best }] }, best first (first there ranks
   * higher). best: the account's rank score (its best on any class). (1.21) With the board's bots among them (their ids
   * start "bot:", so no account matches them).
   */
  nmTops(n = 10, { bots = this.useBots } = {}) {
    const out = {};
    for (const a of Object.values(this.accounts)) {
      const best = accountRank(a.nmBoard).ess;
      for (const [cls, r] of Object.entries(a.nmBoard || {})) {
        (out[cls] = out[cls] || []).push({ name: a.heroName || a.name, ess: r.ess, boss: r.boss, at: r.at || 0, id: a.id, best });
      }
    }
    if (bots) {
      const taken = new Set(Object.values(this.accounts).map((a) => a.heroName || a.name));
      if (tendBots(this.bots, BOARD_CLASSES, { now: this.now(), taken })) this.touch('accounts');
      for (const [cls, list] of Object.entries(this.bots)) for (const b of list) (out[cls] = out[cls] || []).push({ name: b.name, ess: b.ess, boss: b.boss, at: b.at, id: b.id, best: b.ess });
    }
    for (const cls of Object.keys(out)) out[cls] = out[cls].sort((x, y) => y.ess - x.ess || x.at - y.at).slice(0, n).map(({ at, ...r }) => r);
    return out;
  }
  /** (1.21) An account's rank: its best score on any class, which class that was, and its score on `cls`. */
  rankOf(accountId, cls = '') {
    const a = this.accounts[accountId];
    return a ? accountRank(a.nmBoard, cls) : null;
  }
  /** (1.21) Where an account stands among everyone (bots too) on a class's board: its place, and the score just above it. */
  nmPlace(accountId, cls) {
    const a = this.accounts[accountId];
    const mine = a && a.nmBoard && a.nmBoard[cls];
    if (!mine) return null;
    const all = this.nmTops(1e6)[cls] || [];
    const i = all.findIndex((r) => r.id === accountId);
    return i < 0 ? null : { place: i + 1, of: all.length, above: i > 0 ? { name: all[i - 1].name, ess: all[i - 1].ess } : null };
  }
  /**
   * (level 200) One page of a class's board (everyone, bots too): { page, pages, of, rows: [{ place, name, ess, boss, best, me }] }.
   * page: 1 and up, or 0 for the page the account is on (its first page if it is not on the board). Ko Ko, 13 December
   * 2026: "different pages so players below top 10 can see who is sitting near them for them to aim to beat".
   */
  nmPage(cls, page, accountId = null, all = null) {
    const list = all || this.nmTops(1e6)[cls] || [];
    const pages = Math.max(1, Math.ceil(list.length / BOARD_PAGE));
    let pg = Math.floor(Number(page) || 0);
    if (pg <= 0) { const i = accountId ? list.findIndex((r) => r.id === accountId) : -1; pg = i < 0 ? 1 : Math.floor(i / BOARD_PAGE) + 1; }
    pg = Math.max(1, Math.min(pages, pg));
    const rows = list.slice((pg - 1) * BOARD_PAGE, pg * BOARD_PAGE).map((r, k) => ({ place: (pg - 1) * BOARD_PAGE + k + 1, name: r.name, ess: r.ess, boss: r.boss, best: r.best, me: !!accountId && r.id === accountId }));
    return { cls, page: pg, pages, of: list.length, rows };
  }
  setWallet(accountId, w) {
    const a = this.accounts[accountId];
    if (!a) return;
    const n = (v, d) => Math.max(0, Math.floor(Number.isFinite(+v) ? +v : d));
    const next = { gold: n(w.gold, a.wallet.gold), tickets: n(w.tickets, a.wallet.tickets), rebirths: n(w.rebirths, a.wallet.rebirths) };
    if (next.gold === a.wallet.gold && next.tickets === a.wallet.tickets && next.rebirths === a.wallet.rebirths) return;
    a.wallet = next;
    this.touch('accounts');
  }

  // --------------------------------------------------------------- the Wishkeep (0.80)
  /** The account's Wishkeep (one for all its characters), or null before it is founded. */
  // --------------------------------------------------------------- the Wishing Shop (1.46)
  /** The account's Wish Tokens and prizes ({ tokens, owned, pity, pulls }), or null. An account from before has none: it starts empty. */
  shopOf(accountId) {
    const a = this.accounts[accountId];
    return (a && a.shop) || null;
  }
  setShop(accountId, shop) {
    const a = this.accounts[accountId];
    if (!a || !shop || typeof shop !== 'object') return;
    const text = JSON.stringify(shop);
    if (text.length > 8 * 1024 || text === JSON.stringify(a.shop || null)) return;
    a.shop = JSON.parse(text);
    this.touch('accounts');
  }

  // --------------------------------------------------------------- Moonpetals (2.71.0; src/sim/petals.js)
  /** The account's wallet: { free, paid, own, log, bugs }. An account from before has none: it starts empty. */
  petalsOf(accountId) {
    const a = this.accounts[accountId];
    return cleanPetals(a && a.petals);
  }
  /** Petals come in. `ref`: what they are for; the same ref never pays twice more than its `upTo` (a report marked up pays the difference). Returns how many came. */
  petalsAdd(accountId, n, why, ref = '', { paid = false } = {}) {
    const a = this.accounts[accountId];
    n = Math.floor(Number(n) || 0);
    if (!a || a.retired || n <= 0) return 0;
    const w = this.petalsOf(accountId);
    w[paid ? 'paid' : 'free'] += n;
    w.log.push({ at: this.now(), n, why: String(why).slice(0, 80), ref: String(ref).slice(0, 60), paid: paid || undefined });
    a.petals = cleanPetals(w);
    this.touch('accounts');
    return n;
  }
  /** Buy a look: earned petals go first. { ok, why?, item?, left? } */
  petalsBuy(accountId, id) {
    const a = this.accounts[accountId], item = petalItem(id);
    if (!a || !item) return { ok: false, why: 'That is not for sale.' };
    const w = this.petalsOf(accountId);
    if (w.own.includes(item.id)) return { ok: false, why: 'You own it already.' };
    if (petalsIn(w) < item.price) return { ok: false, why: `That costs ${item.price} Moonpetals. You have ${petalsIn(w)}.` };
    const free = Math.min(w.free, item.price);
    w.free -= free; w.paid -= item.price - free; w.own.push(item.id);
    w.log.push({ at: this.now(), n: -item.price, why: item.name, ref: item.id });
    a.petals = cleanPetals(w);
    this.touch('accounts');
    return { ok: true, item, left: petalsIn(w) };
  }

  // --------------------------------------------------------------- bug reports (2.71.0)
  /** A report is kept and numbered. Returns its number. */
  bugAdd({ acct, name = '', text = '', map = null, level = null, cls = null, files = 0, at = this.now() }) {
    const B = this.bugs, id = B.next++;
    B.list.push({ id, at, acct: acct || null, name: String(name).slice(0, 24), text: String(text).slice(0, 600), map, level, cls, files: files || undefined, as: 'open' });
    // the oldest that were read go once there are very many; one still waiting is never dropped
    if (B.list.length > 6000) { const i = B.list.findIndex((r) => r.as !== 'open'); if (i >= 0) B.list.splice(i, 1); }
    this.touch('bugs');
    return id;
  }
  /** An account's own reports, newest first. */
  bugsOf(accountId, n = 12) {
    return this.bugs.list.filter((r) => r.acct === accountId).slice(-n).reverse().map((r) => ({ id: r.id, at: r.at, text: r.text.slice(0, 120), as: r.as, paid: r.paid || 0 }));
  }
  /** For the owner: a page of reports (`as`: 'open' or 'read'), the oldest waiting first, the last read first. */
  bugPage(as = 'open', page = 0, per = 12) {
    const all = as === 'open' ? this.bugs.list.filter((r) => r.as === 'open') : this.bugs.list.filter((r) => r.as !== 'open').sort((x, y) => (y.readAt || 0) - (x.readAt || 0));
    const pages = Math.max(1, Math.ceil(all.length / per)), pg = Math.max(0, Math.min(pages - 1, Math.floor(Number(page) || 0)));
    return { as: as === 'open' ? 'open' : 'read', page: pg, pages, of: all.length, open: this.bugs.list.reduce((c, r) => c + (r.as === 'open' ? 1 : 0), 0), rows: all.slice(pg * per, pg * per + per).map((r) => ({ ...r, noAcct: !this.accounts[r.acct] || undefined, acct: undefined })) };
  }
  /** The owner marks a report. It pays what the mark is worth; marked up later it pays the difference, marked down nothing is taken back. */
  bugMark(id, as) {
    const r = this.bugs.list.find((x) => x.id === Number(id));
    if (!r || !Object.hasOwn(BUG_MARKS, as) || as === 'open') return { ok: false, why: 'No such report.' };
    const a = r.acct && this.accounts[r.acct], more = Math.max(0, bugPaid(as) - (r.paid || 0));
    const first = !!a && bugPaid(as) > 0 && !r.counted;
    r.as = as; r.readAt = this.now();
    let paid = 0;
    if (a && more) { paid = this.petalsAdd(r.acct, more, `Bug report #${r.id}`, `bug:${r.id}`); r.paid = (r.paid || 0) + paid; }
    if (first) { r.counted = true; const w = this.petalsOf(r.acct); w.bugs += 1; a.petals = cleanPetals(w); this.touch('accounts'); }
    this.touch('bugs');
    // kept until the player has seen it (shards.js tells them now, or at their next visit)
    if (a) { a.bugNews = [...(a.bugNews || []).filter((x) => x.id !== r.id), { id: r.id, as, paid }].slice(-20); this.touch('accounts'); }
    return { ok: true, acct: r.acct, id: r.id, as, paid };
  }
  /** What a player has not been told yet about their reports (told once). */
  bugNews(accountId) {
    const a = this.accounts[accountId];
    if (!a || !a.bugNews || !a.bugNews.length) return [];
    const L = a.bugNews; delete a.bugNews; this.touch('accounts');
    return L;
  }
  /** Reports sent before they were numbered (feedback.jsonl), taken in once, so those who sent them can be rewarded too. */
  bugsImport(text) {
    if (this.bugs.imported || this.bugs.list.length) return 0;
    let n = 0;
    for (const line of String(text || '').split('\n')) {
      if (!line.trim()) continue;
      let f; try { f = JSON.parse(line); } catch { continue; }
      if (!f || f.kind !== 'bug' || !f.acct) continue;
      this.bugAdd({ acct: f.acct, name: f.name, text: f.text, map: f.map || null, level: f.level || null, cls: f.cls || null, files: (f.files || []).length, at: Date.parse(f.at) || this.now() });
      n++;
    }
    this.bugs.imported = this.now();
    this.touch('bugs');
    return n;
  }

  /** (gear rework, stage 4) The account's storage: pieces any of its heroes can put in and take out. */
  stashOf(accountId) {
    const a = this.accounts[accountId];
    // (2.15.7) pieces from a merge that did not fit come in as room is made
    if (a && a.stashMore && a.stashMore.length) {
      const items = (a.stash && a.stash.items) || [];
      const room = Math.max(0, STASH_SIZE - items.length);
      if (room) { a.stash = { ...(a.stash || {}), items: [...items, ...a.stashMore.slice(0, room)] }; a.stashMore = a.stashMore.slice(room); if (!a.stashMore.length) delete a.stashMore; this.touch('accounts'); }
    }
    return (a && a.stash) || null;
  }
  setStash(accountId, stash) {
    const a = this.accounts[accountId];
    if (!a || !stash || typeof stash !== 'object') return;
    const text = JSON.stringify(stash);
    if (text.length > 64 * 1024 || text === JSON.stringify(a.stash || null)) return;
    a.stash = JSON.parse(text);
    this.touch('accounts');
  }

  keepOf(accountId) {
    const a = this.accounts[accountId];
    return (a && a.keep) || null;
  }
  setKeep(accountId, keep) {
    const a = this.accounts[accountId];
    if (!a || !keep || typeof keep !== 'object') return;
    const text = JSON.stringify(keep);
    if (text.length > 32 * 1024 || text === JSON.stringify(a.keep || null)) return;
    a.keep = JSON.parse(text);
    this.touch('accounts');
  }

  // --------------------------------------------------------------- Lacuna (0.99.38)
  /** The account's progress in Lacuna ({ xp, web, tricks }), or null. */
  lacunaOf(accountId) {
    const a = this.accounts[accountId];
    return (a && a.lacuna) || null;
  }
  setLacuna(accountId, data) {
    const a = this.accounts[accountId];
    if (!a || !data || typeof data !== 'object') return;
    const text = JSON.stringify(data);
    if (text.length > 64 * 1024 || text === JSON.stringify(a.lacuna || null)) return;
    a.lacuna = JSON.parse(text);
    this.touch('accounts');
  }

  // --------------------------------------------------------------- the Weekly Echo (0.60)
  /** Link a Weekly Echo board name to this account. Refused if another account has it already. */
  linkBoard(accountId, boardId) {
    const a = this.accounts[accountId];
    if (!a || !boardId) return false;
    if (Object.values(this.accounts).some((o) => o.id !== accountId && o.board === boardId)) return false;
    if (a.board !== boardId) {
      a.board = String(boardId);
      this.touch('accounts');
    }
    return true;
  }
  /** Which weeks this account has been rewarded for taking part in, and the titles it holds. */
  weeklyOf(accountId) {
    const a = this.accounts[accountId];
    const w = (a && a.weekly) || {};
    return { claimed: Array.isArray(w.claimed) ? w.claimed.slice() : [], titles: Array.isArray(w.titles) ? w.titles.slice() : [] };
  }
  setWeekly(accountId, w) {
    const a = this.accounts[accountId];
    if (!a) return;
    a.weekly = { claimed: (w.claimed || []).slice(-60), titles: (w.titles || []).slice(0, 60) };
    this.touch('accounts');
  }

  /**
   * The one-time import (0.57 beta): bring the characters from a browser into the account. `clean`
   * turns each save into what the game itself would write (see server.mjs), dropping anything odd.
   */
  importOnce(accountId, saves, wallet, clean) {
    const a = this.accounts[accountId];
    if (!a) return { ok: false, reason: 'Not signed in.' };
    if (a.imported) return { ok: false, reason: 'This account has already brought its characters over (it can only be done once).' };
    const got = {};
    for (const cls of Object.keys(saves || {})) {
      const s = clean(cls, saves[cls]);
      if (s) got[cls] = s;
    }
    if (!Object.keys(got).length) return { ok: false, reason: 'There are no characters in this browser to bring.' };
    const mine = this.charsOf(accountId);
    // A one-time browser import cannot replace an online hero's paid appearance or inventory.
    for (const cls in got) {
      if (!mine[cls]) continue;
      const n = useCount(mine[cls], 'appearanceVoucher');
      if (n && useAdd(got[cls], 'appearanceVoucher', n) !== n) return { ok: false, reason: 'Make room in the imported Use tab for your Appearance Vouchers.' };
      got[cls].appearance = mine[cls].appearance;
    }
    for (const cls in got) mine[cls] = got[cls];
    this.touch(accountId);
    a.imported = this.now();
    this.setWallet(accountId, wallet || {});
    this.touch('accounts');
    return { ok: true, classes: Object.keys(got) };
  }

  /** What the account looks like to its owner (no tokens, no provider ids). */
  summary(a) {
    const chars = {};
    const mine = this.charsOf(a.id);
    // (15 Dec) by character: what the select screen shows (its class, its subclass or path, its fixed name, its stats)
    for (const k in mine) { const c = mine[k] || {}; chars[k] = { level: shownLevel(c), counts: deleteCounts(c) || undefined /* (2.103.2) deleting it counts against the day's few */, rebirth: (c.rebirth && c.rebirth.n) || 0, cls: c.cls, spec: c.spec || null, path: c.path || null, burning: c.burning || null, burnMoved: c.burnMoved || null, /* (2.38.0) */ name: typeof c.name === 'string' ? c.name.slice(0, 12) : null, ap: c.ap ? { str: c.ap.str | 0, dex: c.ap.dex | 0, int: c.ap.int | 0, luk: c.ap.luk | 0 } : null, weapon: c.equipped && c.equipped.weapon ? { rarity: c.equipped.weapon.rarity | 0, ...(c.equipped.weapon.effect === 'edric' ? { effect: 'edric' } : {}) } : null, appearance: shownAppearance(c), gear: gearLook(c.equipped), plain: !!c.plain, outfit: !c.plain && c.outfit === 'u' ? 'u' : null, tut: Array.isArray(c.tut) ? c.tut.filter((t) => typeof t === 'string' && /^[a-z0-9]{1,24}$/.test(t)).slice(-64) : [] }; } // (2.3) weapon, outfit: its model on the select screen; (2.4) tut: guided tutorials it has seen (the account's, together)
    return { name: a.name, google: !!a.google, discord: !!a.discord, steam: !!a.steam, imported: a.imported || 0, wallet: a.wallet, chars };
  }

  // --------------------------------------------------------------- moderation (2.18.0)
  // Ko Ko, 22 December 2026: "can you fix all the publishing issues for me automatically?" Before a server is open to
  // everyone it needs a way to quieten or remove someone (docs/ops/server-runbook.md, section 4). Kept on the account
  // (`mod`: { mute, ban: times they end, why }), so it follows every hero and every way of signing in. Nothing is ever
  // deleted by it: a suspended account's heroes are as they were when it ends. Reports are appended to reports.jsonl.
  modOf(accountId) {
    const a = this.accounts[accountId], m = (a && a.mod) || {}, now = this.now();
    return { muted: m.mute > now ? m.mute : 0, banned: m.ban > now ? m.ban : 0, why: m.why || '' };
  }
  /** Mute (chat only) or ban (cannot join) an account until `until` (a time; 0 lifts it). */
  setMod(accountId, what, until, why = '', by = '') {
    const a = this.accounts[accountId];
    if (!a || !['mute', 'ban'].includes(what)) return false;
    a.mod = a.mod || {};
    a.mod[what] = Math.max(0, Number(until) || 0);
    if (why) a.mod.why = String(why).slice(0, 120);
    (a.mod.log = a.mod.log || []).push({ what, until: a.mod[what], by: String(by).slice(0, 40), at: this.now() });
    if (a.mod.log.length > 20) a.mod.log.splice(0, a.mod.log.length - 20);
    this.touch('accounts');
    return true;
  }
  /**
   * A report of one account by another. Returns how many different accounts have reported it in the last day (the
   * server mutes at three: shards.js). One report an hour from the same account against the same one counts.
   */
  addReport(fromId, againstId, why, lines = []) {
    const a = this.accounts[againstId], now = this.now();
    if (!a || !this.accounts[fromId] || fromId === againstId) return 0;
    a.mod = a.mod || {};
    const R = (a.mod.reports = (a.mod.reports || []).filter((r) => now - r.at < 864e5));
    if (!R.some((r) => r.by === fromId && now - r.at < 36e5)) {
      R.push({ by: fromId, at: now });
      try { fs.appendFileSync(path.join(this.dir, 'reports.jsonl'), JSON.stringify({ at: new Date(now).toISOString(), by: fromId, against: againstId, name: a.heroName || a.name, why: String(why || '').slice(0, 40), lines: lines.slice(-10).map((l) => String(l).slice(0, 160)) }) + '\n', { mode: 0o600 }); } catch { /* a full disk must not stop the game */ }
      this.touch('accounts');
    }
    return new Set(R.map((r) => r.by)).size;
  }
  /** The last `n` reports, newest first (for the owner: /reports). */
  reportsTail(n = 10) {
    try { return fs.readFileSync(path.join(this.dir, 'reports.jsonl'), 'utf8').trim().split('\n').filter(Boolean).slice(-n).reverse().map((l) => JSON.parse(l)); } catch { return []; }
  }
  /**
   * (2.18.0) Who comes back. Each account keeps the days it was seen on (the last sixty); from them, of the accounts
   * made at least `d` days ago, the share seen again on day `d` or later. The number a soft launch is judged by.
   */
  seen(accountId) {
    const a = this.accounts[accountId], day = Math.floor(this.now() / 864e5);
    if (!a) return;
    if (!Array.isArray(a.days)) a.days = [];
    if (a.days[a.days.length - 1] === day) return;
    a.days.push(day);
    if (a.days.length > 60) a.days.shift();
    this.touch('accounts');
  }
  retention() {
    const day = Math.floor(this.now() / 864e5), out = { accounts: 0, today: 0, week: 0 };
    const A = Object.values(this.accounts).filter((a) => !a.retired);
    out.accounts = A.length;
    for (const a of A) { const D = a.days || []; if (D.includes(day)) out.today++; if (D.some((x) => day - x < 7)) out.week++; }
    for (const d of [1, 7, 30]) {
      const old = A.filter((a) => a.created && day - Math.floor(a.created / 864e5) >= d && Array.isArray(a.days) && a.days.length);
      const back = old.filter((a) => { const born = Math.floor(a.created / 864e5); return a.days.some((x) => x - born >= d); });
      out['d' + d] = { of: old.length, back: back.length, share: old.length ? Math.round((back.length / old.length) * 100) : null };
    }
    return out;
  }

  // --------------------------------------------------------------- writing
  touch(what) {
    this.dirty.add(what);
    if (!this.timer) this.timer = setTimeout(() => this.flush(), 2000);
  }
  flush() {
    clearTimeout(this.timer);
    this.timer = null;
    for (const what of this.dirty) {
      if (what === 'accounts') write(path.join(this.dir, 'accounts.json'), { v: 1, accounts: this.accounts, sessions: this.sessions, bots: this.bots, botsV: BOTS_VERSION, boardV: this.boardSeason, bonds: this.bonds });
      else if (what === 'bugs') write(this.bugFile, this.bugs); // (2.71.0)
      else if (this.chars.has(what)) write(path.join(this.dir, 'chars', `${what}.json`), this.chars.get(what));
    }
    this.dirty.clear();
  }
}

/**
 * (2.62.0) A deleted character: how long its copy is kept, how many copies, how many an account may delete in a day. (2.103.2) Ko Ko, 30 December 2026: "is there a reason for the 3 character deletes per day?" There is, for a
 * hero somebody has played (somebody else in the account can't empty it in one go), and none for one made to try a class: those below level 30 (sim/chars.js deleteCounts) go as often as anyone likes. Their copies are
 * counted apart (`young`), so that no number of them pushes out the copy of a real one; and `most` is as many as a month of three a day.
 */
const DELETED = { days: 30, most: 90, young: 15, aDay: 3 };
function keepCopies(list) {
  let big = 0, small = 0; const out = [];
  for (const d of [...list].reverse()) if (deleteCounts(d.save) ? big++ < DELETED.most : small++ < DELETED.young) out.unshift(d);
  return out;
}
const hoursTo = (ms) => { const m = Math.max(1, Math.ceil(ms / 60000)); return m < 60 ? `${m} minute${m === 1 ? '' : 's'}` : `${Math.ceil(m / 60)} hour${m > 60 ? 's' : ''}`; };
function write(file, data) {
  const tmp = `${file}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(data), { mode: 0o600 });
  fs.renameSync(tmp, file);
}
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
/** (2.15.7) How far a Wishkeep has come (the further of two is kept when accounts merge). */
const keepWorth = (k) => (k ? (Number(k.tier) || 1) * 1e6 + (Number(k.answered) || 0) * 10 + (Number(k.faith) || 0) / 1e6 : 0);
/** (2.15.7) Two accounts' Wishing Shop records as one: tokens and pulls added, prizes, dragons and collections together. */
function mergeShop(a, b) {
  if (!a) return JSON.parse(JSON.stringify(b));
  const out = JSON.parse(JSON.stringify(a));
  out.tokens = (a.tokens || 0) + (b.tokens || 0);
  out.pulls = (a.pulls || 0) + (b.pulls || 0);
  out.pity = Math.max(a.pity || 0, b.pity || 0);
  out.owned = [...new Set([...(a.owned || []), ...(b.owned || [])])];
  if (a.bless || b.bless) { out.bless = { ...(b.bless || {}) }; for (const [id, lv] of Object.entries(a.bless || {})) out.bless[id] = Math.min(10, lv + (out.bless[id] || 0)); } // (2.56.0) the blessings: added, ten at most
  if (b.wyrms) {
    const W = out.wyrms || {}, V = b.wyrms, lv = { ...(V.lv || {}) };
    for (const [id, n] of Object.entries(W.lv || {})) lv[id] = Math.max(n, lv[id] || 0);
    W.caught = [...new Set([...(W.caught || []), ...(V.caught || [])])];
    W.lv = lv;
    W.food = (W.food || 0) + (V.food || 0);
    out.wyrms = W;
  }
  if (b.troves) {
    const T = out.troves || {};
    for (const [spec, v] of Object.entries(b.troves)) {
      const t = T[spec] || (T[spec] = { got: {}, track: null, sign: 0 });
      t.got = t.got || {};
      for (const [id, n] of Object.entries((v && v.got) || {})) t.got[id] = (t.got[id] || 0) + n;
      if (!t.track && v.track) t.track = v.track;
    }
    out.troves = T;
  }
  return out;
}
