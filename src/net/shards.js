// The server world (0.55): an always-on place friends join with a passcode, run on a server instead
// of one player's browser. Everyone meets in Haven; out on the road each party (or a hero alone)
// gets its own copy of a map, so parties can be on different maps at once. Rifts, delves and the
// Deep take just your party, into a copy of their own.
//
// This file is the whole of it apart from the transport: the Cloudflare Durable Object in
// server/src/world-do.js feeds it connections and messages, and test/shards.test.mjs drives it in Node.
// Each copy is an ordinary World (the same rules as single player); a hero who leaves one is moved
// to another by goMap's travelHook, carried across in their save.
import { BUG_MARKS } from '../sim/petals.js'; // (2.71.0)
import { dmgSkinOwned } from '../sim/dmgskins.js';
import { monthOf } from '../sim/feats.js'; // (2.64.0)
import { cleanStash } from '../sim/gearsources.js'; // (gear rework, stage 4)
import { primordialsOf, emberOf, NM_CHAMPIONS, NIGHTMARE_TIER } from '../sim/endgame.js';
import { steadyRatings } from '../power.js';
import { WORLD } from '../sim/worldboss.js'; // (2.20.0) the World Boss's pool
import { World } from '../sim/world.js';
import { CLASSES } from '../sim/classes.js';
import { CONFIG } from '../config.js';
import { MAPS, sharedRoad, TOWN_IDS } from '../sim/maps.js';
import { bossTop } from '../sim/bosshall.js'; // (2.21.0) the Rankings: the strongest boss a hero has beaten
import { TITLES, bestTitle } from '../sim/trial.js';
import { titleOf } from '../sim/titles.js';
import { fellowLevel, cleanFellows } from '../sim/fellowship.js';
import { linksOfSave, cleanLinks, LINK_CLASSES } from '../sim/links.js'; // (14 Dec)
import { SPECS } from '../sim/talents.js'; // (2.65.1)
import { keyOk, clsOfKey, pathOf, NAME_RX, CHAR_SLOTS, PATH_MOST, pathTaken, newCharSave, lightFlame, spacelessName } from '../sim/chars.js'; // (15 Dec) characters
import { huntWeek } from '../sim/breach.js';
import { BOARD_SCORE } from '../sim/ranks.js'; // (level 200)
import { makeSnapshot, eventFor, compactEvents, NET_VERSION } from './sync.js';
import { FRIEND_CMDS } from './cmds.js';
import { AuctionStore } from './auction.js'; // (2.5.3) the Auction House
import * as EXP from './expedition.js'; // (2.6.1) Expeditions
import { CUBE_IDS } from '../sim/potentials.js';
import { rollItem as rollAuctionItem, SLOTS as ITEM_SLOTS } from '../sim/items.js';
import { cleanKeep, KEEP, lifeOfSave } from '../sim/wishkeep.js';
import { cleanShop } from '../sim/shop.js'; // (1.46)
import { levelOf as lacunaLevelOf } from '../lacuna/levels.js';
import { runOf, runOn } from '../sim/bossing.js'; // (2.16.0)

// (0.55.2) on the server each hero is their own: they may also be reborn and Unwish, as in single player
/** (2.78.2) No page of ours sends a thing with its own `toString` (or the like), which nothing can read as a word or a number: only somebody trying things does. Refused at the door (test/hostile.test.mjs). */
const plainMsg = (v, deep = 0) => {
  if (!v || typeof v !== 'object') return true;
  if (deep > 12) return false;
  for (const k of Object.keys(v)) if (k === 'toString' || k === 'valueOf' || k === '__proto__' || !plainMsg(v[k], deep + 1)) return false;
  return true;
};
const SERVER_CMDS = new Set([...FRIEND_CMDS, 'setDepth', 'rebirth', 'unwish']);
// players: on the whole server. perCopy: in one copy of a road map. haven: in one copy of Haven (a
// full Haven opens another, so a crowd never costs anyone frames: each hero in view is ~15 draws).
/** (0.99.9) Maps everyone shares, like Haven (see hubKey). */
const HUBS = ['town', 'verge', 'sunmere', ...TOWN_IDS.filter((id) => id !== 'town')]; // (1.7) and Lacuna's town; (1.92) and every region's
/**
 * (1.87) Ko Ko: "accidental meetings and sending party requests to those you meet is what makes the game fun". The road
 * maps are shared, as Haven is: everyone on the same map (and New Game+) is in one copy of it, a channel of up
 * to `cap` heroes (the fullest with room first, so people meet; a party kept together). Bosses' rooms, the Deep, rifts,
 * delves, the Echo Ring and the Wishkeep stay a party's own, and so does Nightmare (fought alone). `echoEvery`: how often
 * (steps) a hero is told who walks the same map in another channel or tier (seen as echoes, up to `echoes`). A wild
 * dragon or a Breach on a shared road is told to everyone who could walk into it (`eventGap` seconds apart at most),
 * and for `eventFor` seconds whoever travels to that map goes to that channel first, if it has room.
 */
export const FIELD = { cap: 8, echoEvery: 45, echoes: 6, eventGap: 120, eventFor: 90 };
/**
 * (2.3) Ko Ko: "after selecting/ creating a server, they can choose a channel to join and they will get into the game
 * (very much like maple)". A hero picks a channel when joining and stays in it on every shared map (Haven, the towns
 * and the roads): channel n is the copy `map#n` of each (the first one just `map`). Each holds up to havenMax heroes;
 * a road map's copy up to FIELD.cap, past which a hero goes into an overflow copy of that channel (`map#nxi`).
 * Change Channel moves a hero to the same map in another channel. A hello with no channel (an older page, a test)
 * keeps the old way: the fullest copy with room.
 */
export const CHANNELS = { count: 4 };
/** (1.87) Is this map one everyone shares (in channels)? */
export function fieldMap(id) {
  return sharedRoad(id) && id !== KEEP.map;
}
/**
 * (1.87) What a shared map's enemies are made for: a save's New Game+ (or null: on Nightmare, a copy of its own).
 * (1.89) World Tiers are gone, so everyone not on Nightmare shares: a place's strength is the place's.
 */
export function fieldBand(save) {
  if (Math.floor(Number(save && save.worldTier) || 1) >= NIGHTMARE_TIER) return null;
  const ng = Math.max(0, Math.floor(Number(save && save.rebirth && save.rebirth.ng) || 0));
  return { tier: 1, ng };
}
/**
 * (1.87) Looking for a party: a player says where and what for (chosen from these, no free text: there is no moderation
 * yet), shown on the players list and over their head for `life` seconds, until they find a full party or take it down.
 */
export const LFG = { whys: { level: 'Levelling', quests: 'Quests', breach: 'A Breach', wyrm: 'A wild dragon', boss: 'A boss', any: 'Anything' }, life: 900 };
/** (1.86) The Feedback button: what it may say, how long, how often. */
export const FEEDBACK = { kinds: ['bug', 'confusing', 'idea', 'loved'], len: 1200, gap: 20 };
/** (2.20.2) The step time (ms, of 16.7) past which updates go out every second step, then every third; and under which they come back. */
export const RATE = { up: [10, 13], down: [6.5, 9.5] };
export const SERVER_LIMITS = { players: 24, perCopy: 8, haven: 16, chatLen: 140, chatGap: 0.6, partyMax: CONFIG.PARTY_MAX, msgBytes: 64 * 1024 };

/** The same, checked, from a browser's description of its classes. */
function keepLife(v) {
  return {
    et: (Array.isArray(v.et) ? v.et : []).filter((s) => ['weapon', 'helm', 'chest', 'boots', 'ring'].includes(s)).slice(0, 5),
    gr: (Array.isArray(v.gr) ? v.gr : []).map(String).filter((t) => /^[a-z]{2,16}$/.test(t)).slice(0, 8),
    wish: Math.max(0, Math.min(1e6, Math.floor(Number(v.wish) || 0))),
    caelum: !!v.caelum, // (1.3.2) all four of Caelum's Granted beaten on this class
  };
}

const clean = (text, n) => String(text || '').replace(/[\u0000-\u001f\u007f<>]/g, '').trim().slice(0, n);
import { maskText, nameOk } from './modtext.js'; // (2.18.0) the chat filter and the name rule
/**
 * (2.18.0) Moderation, for a server open to everyone (game-server/accounts.mjs keeps it on the account).
 *   reports   how many different accounts' reports in a day mute someone, and for how long (hours): nobody has to be
 *             awake for a chat to be made quiet; the owner reviews it after (/reports)
 *   reportGap seconds between one player's reports; reportDay: reports a day from one player
 *   repeat    the same line this many times within `repeatSecs` is dropped (flooding)
 *   strikes   filtered lines within an hour that mute for `strikeMute` minutes
 */
export const MODERATION = { reports: 3, reportMute: 24, reportGap: 30, reportDay: 10, repeat: 3, repeatSecs: 30, strikes: 5, strikeMute: 10, keep: 20 };
export const REPORT_WHYS = ['abuse', 'spam', 'cheating', 'name'];

/** (0.59) The map a copy is on ('ring' for an Echo Ring run, which has no map). */
const mapOf = (w) => (w ? (w.mode === 'arena' ? 'ring' : w.map ? w.map.id : '') : '');

export class ServerWorld {
  /**
   * send(conn, msg): deliver a message to one connection. close(conn, reason): drop it.
   * passcode: what a friend must type to get in ('' or missing: nobody gets in).
   * congested(conn): true while that connection's outgoing queue is backed up (it gets no new update
   * until it has caught up, so it never falls further and further behind).
   */
  constructor({ send, close = () => {}, congested = () => false, busy = () => false, stepMs = () => 0, passcode = '', name = 'Afterwish', seed = Date.now(), maxPlayers = SERVER_LIMITS.players, havenMax = SERVER_LIMITS.haven, accounts = null, admins = [], open = false, auction = null, expeditions = null, requireAccount = false, trialApi = '', fetcher = null, playtest = false, onLog = null, onTicket = null, onFiles = null, channels = CHANNELS.count }) {
    this.channels = Math.max(1, Math.min(20, Math.floor(channels) || CHANNELS.count)); // (2.3)
    // (1.86) the playtest: every hero that joins is a Playtester (its title, kept for good), and what testers say and do
    // goes to onLog(kind, data): 'feedback' (the in-game Feedback button) and 'session' (one line a visit: how long, how far,
    // what felled them, where they stopped). Nothing about the person but the account's id and the hero's name.
    this.playtest = !!playtest;
    this.onLog = typeof onLog === 'function' ? onLog : null;
    this.onTicket = typeof onTicket === 'function' ? onTicket : null; // (1.103) files with feedback: (key) => ticket or null
    this.onFiles = typeof onFiles === 'function' ? onFiles : null; // (key, ids) => the ids that are really theirs
    this.trialApi = String(trialApi || '').replace(/\/+$/, ''); // (0.60) the Weekly Echo boards, for their rewards and titles
    this.fetcher = fetcher || (typeof fetch === 'function' ? fetch : null);
    Object.assign(this, { send, close, congested, busy, passcode: String(passcode || ''), name }); // (2.20.0) busy(): the server is out of time per step
    this.stepMs = stepMs; // (2.20.2) the average time a step takes, in ms (server.mjs measures it): updates go out less often when it is high
    this.rateBy = 1;
    // (0.57) Online characters: with an account store, a signed-in hero's save and wallet come from the
    // store and go back to it; the browser's own copy is never trusted. requireAccount: no other way in.
    this.accounts = accounts;
    accounts?.onSignOut?.add(id => this.signOut(id));
    this.auction = auction || new AuctionStore(); // (2.5.3) kept in a file by game-server/server.mjs; in memory otherwise
    this.expeditions = expeditions || { data: {}, changed() {} }; // (2.6.1) each account's camp: { data: { acct: state }, changed() }
    this.requireAccount = !!(accounts && requireAccount);
    // (2.18.0) open: no passcode asked (a public server: only with accounts required, so a ban means something).
    // admins: the account ids that may moderate from the chat (/mute, /ban ...: modCommand).
    this.open = !!(open && this.requireAccount);
    this.admins = new Set((admins || []).map(String).filter(Boolean));
    this.maxPlayers = Math.max(1, Math.floor(maxPlayers) || SERVER_LIMITS.players);
    this.havenMax = Math.max(2, Math.floor(havenMax) || SERVER_LIMITS.haven);
    this.seed = seed >>> 0;
    this.auctionBots(); // (2.5.3) the test sellers' listings, from the start
    this.players = new Map(); // pid -> player
    this.byConn = new Map(); // conn -> pid
    this.copies = new Map(); // key -> { key, world, map }
    this.parties = new Map(); // id -> { id, leader (pid, 0 while offline), leaderKey, keys: Set (everyone), names, members: Set (pids online) }
    this.partyOfKey = new Map(); // (1.12.10) member key -> party id, online or not
    this.nextPid = 1;
    this.nextParty = 1;
    this.ticks = 0;
    this.moves = [];
    this.reborn = [];
    this.rosterDirty = false;
  }

  get size() {
    return this.players.size;
  }

  // -------------------------------------------------------------------------
  // Connections
  // -------------------------------------------------------------------------
  /** A message arrived on `conn` (already parsed). The first must be a hello. */
  message(conn, msg) {
    if (!msg || typeof msg !== 'object' || !plainMsg(msg)) return;
    const pid = this.byConn.get(conn);
    if (pid === undefined) {
      if (msg.t === 'hello') this.join(conn, msg);
      return;
    }
    const pl = this.players.get(pid);
    if (!pl) return;
    pl.seen = this.ticks;
    if (msg.t === 'cmd' && msg.cmd && typeof msg.cmd.type === 'string') this.command(pl, msg.cmd);
    else if (msg.t === 'resync') pl.memo = {};
    else if (msg.t === 'boardPage' && typeof msg.cls === 'string') {
      // (level 200) a page of a class's Nightmare Board: page 0 is the one this player is on
      if (!this.accounts || !this.accounts.nmPage) return;
      const c = msg.cls.slice(0, 16);
      const of = (t) => (t && Object.hasOwn(t, c) && Array.isArray(t[c]) ? t[c] : null), list = of(this.nmAll) || of(this.accounts.nmTops(1e6)) || []; // (2.78.2: "toString" is no class)
      this.send(conn, { t: 'boardPage', ...this.accounts.nmPage(msg.cls.slice(0, 16), Number(msg.page) || 0, pl.accountId, list) });
    }
    else if (msg.t === 'ladder') {
      // (2.20.0) a page of the Rankings (page -1: the page this player is on)
      if (!this.accounts || !this.accounts.ladderPage) return;
      const cls = typeof msg.cls === 'string' ? msg.cls.slice(0, 16) : '';
      this.send(conn, { t: 'ladder', ...this.accounts.ladderPage(['cp', 'realm', 'boss'].includes(msg.by) ? msg.by : 'level', cls, Number.isFinite(Number(msg.page)) ? Number(msg.page) : -1, pl.accountId) });
    }
    else if (msg.t === 'ping') {
      pl.rtt = Number(msg.rtt) || 0;
      this.send(conn, { t: 'pong', at: msg.at });
    } else if (msg.t === 'bye') this.leave(conn, true);
    else if (msg.t === 'weekly') this.weekly(pl, msg.token);
    else if (msg.t === 'feedback') this.feedback(pl, msg);
    else if (msg.t === 'feedbackTicket') this.feedbackTicket(pl); // (1.103)
    else if (msg.t === 'petals') this.petalsTell(pl); // (2.71.0) the wallet and your bug reports
    else if (msg.t === 'petalBuy') this.petalBuy(pl, msg.id);
    else if (msg.t === 'bugs' || msg.t === 'bugMark') this.bugDesk(pl, msg); // the owner only
    else if (msg.t === 'auction') this.auctionOp(pl, msg); // (2.5.3) the Auction House
    else if (msg.t === 'expedition') this.expeditionOp(pl, msg); // (2.6.1) Expeditions
    else if (msg.t === 'rename') this.rename(pl, msg.name); // (15 Dec) the Name Change Token, at the Registrar
  }

  /**
   * (1.103) Pictures and clips with feedback: a ticket to send files by (game-server/uploads.mjs). Only someone playing
   * can ask, and the server's own store says how many. Without a store (a room hosted in a browser) there is none.
   */
  feedbackTicket(pl) {
    const t = this.onTicket ? this.onTicket(this.uploadKey(pl)) : null;
    this.send(pl.conn, { t: 'feedbackTicket', ok: !!t, ticket: t || undefined, why: t ? undefined : this.onTicket ? 'That is a lot of files: your words still send.' : 'This server does not take files: your words still send.' });
  }
  /** Who a file belongs to: the account, or (with none) this visit's connection. */
  uploadKey(pl) {
    return pl.accountId ? `a:${pl.accountId}` : `c:${pl.pid}:${pl.name}`;
  }

  /** (1.86) A tester's word from the Feedback button: what kind, what they wrote, and where they were. */
  feedback(pl, msg) {
    const tell = (m) => this.send(pl.conn, Object.assign({ t: 'feedback' }, m));
    const now = Date.now();
    if (now - (pl.feedbackAt || 0) < FEEDBACK.gap * 1000) return tell({ ok: false, why: 'One moment: thank you for the last one.' });
    const text = String(msg.text || '').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').trim().slice(0, FEEDBACK.len);
    if (text.length < 3) return tell({ ok: false, why: 'Write a few words first.' });
    const kind = FEEDBACK.kinds.includes(msg.kind) ? msg.kind : 'idea';
    const c = msg.ctx && typeof msg.ctx === 'object' ? msg.ctx : {};
    const num = (v, lo, hi) => Math.max(lo, Math.min(hi, Math.round(Number(v) || 0)));
    const ctx = { fps: num(c.fps, 0, 500), w: num(c.w, 0, 10000), h: num(c.h, 0, 10000), gfx: String(c.gfx || '').slice(0, 16), ua: String(c.ua || '').slice(0, 160), quest: String(c.quest || '').slice(0, 60) };
    const { w, p, cls } = this.heroOf(pl);
    pl.feedbackAt = now;
    // (1.103) the files sent with it: only those that came in on this player's own ticket
    const files = this.onFiles && Array.isArray(msg.files) ? this.onFiles(this.uploadKey(pl), msg.files.filter((x) => typeof x === 'string').slice(0, 4)) : [];
    if (this.onLog) this.onLog('feedback', { at: new Date(now).toISOString(), acct: pl.accountId || null, name: pl.name, cls, kind, text, map: w ? w.map.id : null, level: p ? p.level : null, hp: p ? Math.round((p.hp / p.stats.maxHp) * 100) : null, ...ctx, ...(files.length ? { files } : {}) });
    // (2.71.0) a bug report has a number, and can earn Moonpetals (sim/petals.js; bugMark)
    const bug = kind === 'bug' && pl.accountId && this.accounts && this.accounts.bugAdd ? this.accounts.bugAdd({ acct: pl.accountId, name: pl.name, text, map: w ? w.map.id : null, level: p ? p.level : null, cls, files: files.length }) : 0;
    tell({ ok: true, bug: bug || undefined });
  }

  // ------------------------------------------------------------- Moonpetals and bug reports (2.71.0)
  /** What the account bought and earned, on the hero that plays: from the account, never a save's word. */
  petalsOn(pl) {
    if (!pl.accountId || !this.accounts || !this.accounts.petalsOf) return;
    const { p } = this.heroOf(pl);
    if (!p) return;
    const W = this.accounts.petalsOf(pl.accountId);
    p.bought = W.own; p.bugCatcher = W.bugs > 0;
    if (p.dmgSkin && !dmgSkinOwned(p, p.dmgSkin)) p.dmgSkin = undefined;
  }
  petalsTell(pl, more = {}) {
    if (!pl.accountId || !this.accounts || !this.accounts.petalsOf) return this.send(pl.conn, { t: 'petals', off: true });
    const W = this.accounts.petalsOf(pl.accountId);
    this.send(pl.conn, { t: 'petals', n: W.free + W.paid, own: W.own, log: W.log.slice(-8).reverse().map((l) => ({ at: l.at, n: l.n, why: l.why })), reports: this.accounts.bugsOf(pl.accountId), ...more });
  }
  petalBuy(pl, id) {
    if (!pl.accountId || !this.accounts || !this.accounts.petalsBuy || typeof id !== 'string') return;
    const r = this.accounts.petalsBuy(pl.accountId, id.slice(0, 40));
    if (r.ok) {
      this.petalsOn(pl);
      if (this.onLog) this.onLog('petals', { at: new Date().toISOString(), acct: pl.accountId, n: -r.item.price, why: r.item.id });
    }
    this.petalsTell(pl, r.ok ? { got: r.item.id } : { why: r.why });
  }
  /** What became of this player's bug reports since they were last here (told once). */
  bugsTell(pl) {
    if (!pl.accountId || !this.accounts || !this.accounts.bugNews) return;
    const news = this.accounts.bugNews(pl.accountId);
    if (news.length) { this.petalsOn(pl); this.petalsTell(pl, { news }); }
  }
  /** The owner's desk: the reports, and what each is worth. */
  bugDesk(pl, msg) {
    if (!pl.accountId || !this.admins.has(String(pl.accountId)) || !this.accounts || !this.accounts.bugPage) return;
    let said = '';
    if (msg.t === 'bugMark') {
      const r = this.accounts.bugMark(msg.id, String(msg.as || ''));
      if (!r.ok) said = r.why;
      else {
        if (r.paid && this.onLog) this.onLog('petals', { at: new Date().toISOString(), acct: r.acct, n: r.paid, why: `bug:${r.id}:${r.as}` });
        for (const o of this.players.values()) if (o.accountId === r.acct) this.bugsTell(o);
        said = `#${r.id}: ${BUG_MARKS[r.as].name}.${r.paid ? ` ${r.paid} Moonpetals paid.` : ''}`;
      }
    }
    this.send(pl.conn, { t: 'bugs', ...this.accounts.bugPage(msg.as === 'read' || msg.list === 'read' ? 'read' : 'open', msg.page), said });
  }

  /** (1.86) A player's hero as it stands: its copy's world, its player and its class. */
  heroOf(pl) {
    const w = pl.copy && pl.copy.world, h = w && w.heroByPid(pl.pid);
    if (!h) return { w, p: null, cls: null };
    return h === w.cur ? { w, p: w.player, cls: w.cls } : { w, p: h.player, cls: h.cls };
  }

  /** (1.86) The playtest log: what a visit was, once it is over. */
  logSession(pl) {
    if (!this.onLog || !pl.log) return;
    const L = pl.log, { w, p, cls } = this.heroOf(pl);
    const open = p && p.quests ? Object.entries(p.quests).filter(([, q]) => q && (q.s === 'active' || q.s === 'ready')).map(([id, q]) => id + (q.s === 'ready' ? ':ready' : '')).slice(0, 12) : [];
    this.onLog('session', {
      at: new Date(L.start).toISOString(), mins: Math.round((Date.now() - L.start) / 6000) / 10, acct: pl.accountId || null, name: pl.name, cls,
      lvlFrom: L.lvl0, lvlTo: p ? p.level : L.lvl0, maps: [...L.maps], quitMap: w ? w.map.id : null, deaths: L.deaths, quests: L.quests, bosses: L.bosses, open,
    });
    pl.log = null;
  }

  /**
   * (0.60) The Weekly Echo's rewards for an online character. The player's game sends its board
   * token; this server asks the boards whose it is (linking that board name to this account, and
   * to no other), then which weeks it took part in and where it placed. Each week taken part in is
   * rewarded once per account; titles (and a Champion's glow) are kept with the account.
   */
  async weekly(pl, token) {
    const tell = (m) => this.send(pl.conn, Object.assign({ t: 'weekly' }, m));
    if (!this.trialApi || !this.fetcher || !this.accounts || !pl.accountId || pl.weeklyBusy) return;
    if (!/^[0-9a-f]{64}$/.test(String(token || ''))) return;
    pl.weeklyBusy = true;
    try {
      const ask = async (path, auth) => {
        const res = await this.fetcher(this.trialApi + path, { headers: auth ? { authorization: `Bearer ${auth}` } : {} });
        if (!res.ok) throw new Error(String(res.status));
        return res.json();
      };
      const me = await ask('/me', token);
      if (!me || !/^[0-9a-f]{16}$/.test(String(me.id))) return;
      if (!this.accounts.linkBoard(pl.accountId, me.id)) return tell({ error: 'That Weekly Echo name belongs to another account.' });
      const aw = await ask(`/awards?player=${me.id}`);
      if (!this.players.has(pl.pid)) return;
      const wk = this.accounts.weeklyOf(pl.accountId);
      const fresh = (Array.isArray(aw.played) ? aw.played : []).filter((w) => Number.isInteger(w) && !wk.claimed.includes(w));
      const titles = (Array.isArray(aw.places) ? aw.places : []).filter((x) => x && TITLES[x.title]).map((x) => ({ week: x.week, spec: String(x.spec), title: x.title }));
      const champion = titles.some((x) => x.title === 'champion');
      const hadChampion = wk.titles.some((x) => x.title === 'champion');
      const h = pl.copy && pl.copy.world.heroByPid(pl.pid);
      if (h && (fresh.length || (champion && !hadChampion))) pl.copy.world.as(h, () => pl.copy.world.weeklyReward(fresh.length, champion));
      this.accounts.setWeekly(pl.accountId, { claimed: [...wk.claimed, ...(h ? fresh : [])], titles });
      pl.title = bestTitle(titles);
      this.rosterDirty = true;
      tell({ weeks: h ? fresh.length : 0, title: pl.title, titles: titles.length });
    } catch (err) {
      tell({ error: 'The Weekly Echo boards could not be reached just now.' });
    } finally {
      pl.weeklyBusy = false;
    }
  }

  signOut(id) {
    for (const pl of this.players.values()) {
      if (pl.accountId !== id) continue;
      this.leave(pl.conn, true);
      this.send(pl.conn, { t:'signedOut' });
      this.close(pl.conn, 'This account signed in elsewhere or signed out.');
    }
  }

  /** (2.62.0) This hero is about to be deleted: if it is out in the world, it is saved and signed out first. */
  leaveHero(id, key) {
    if ([...this.players.values()].some((pl) => pl.accountId === id && pl.charKey === key)) this.signOut(id);
  }

  /** (2.65.1) Why this account cannot come in as `key`: a hero it has not got, and cannot make now (`made`: what the creation page sent). '' if it can. */
  noSuchHero(acct, key, made) {
    const cls = clsOfKey(key), spec = key.split('~')[0];
    if (key === cls || this.accounts.getChar(acct.id, key)) return '';
    const mine = this.accounts.charsOf(acct.id) || {}, all = Object.values(mine).filter(Boolean), new_ = !!(made && NAME_RX.test(String(made.name || '')));
    if (new_ && pathTaken(spec, all)) {
      const own = all.filter((s) => pathOf(s) === spec).map((o) => `${o.name || SPECS[spec].name}, level ${o.level || 1}`).join(', and ');
      return `This account already has ${PATH_MOST} of the ${SPECS[spec].name} path: ${own}. So ${made.name} was not made.`;
    }
    if (new_) return Object.keys(mine).length >= CHAR_SLOTS ? `Every character slot on this account is taken, so ${made.name} was not made.` : '';
    return all.length ? 'That character is not on this account. Choose another.' : ''; // (nobody at all yet: a first hero of its class, as ever)
  }
  join(conn, hello) {
    const say = (reason, why) => {
      this.send(conn, { t: 'reject', reason, why });
      this.close(conn, reason);
    };
    if (hello.v !== NET_VERSION) return say('You and the server are on different versions of the game. Reload the page (Ctrl+F5) and try again.');
    if (!this.open) { // (2.18.0) a public server asks for no passcode (constructor: `open`)
      if (!this.passcode) return say('The server world is not open yet (its owner has not set a passcode).');
      if (String(hello.pass || '') !== this.passcode) return say('Wrong passcode.');
    }
    let acct = null;
    if (this.accounts && hello.session) {
      acct = this.accounts.bySession(String(hello.session));
      if (!acct) return say('Your sign-in has run out. Sign in again (Play online, on the title screen).');
      // A resumed WebSocket can replace a stale transport with the same token.
    } else if (this.requireAccount) return say('Sign in with Google or Discord to play in this server world (Play online, on the title screen). Your characters come with you once.');
    if (acct && this.accounts.modOf) { // (2.18.0) a suspended account: told until when and why, and nothing of it is touched
      const M = this.accounts.modOf(acct.id);
      if (M.banned) return say(`This account is suspended until ${new Date(M.banned).toISOString().slice(0, 16).replace('T', ' ')} UTC${M.why ? ` (${M.why})` : ''}. Your heroes are kept. If you think this is a mistake, write to the address on the Rules page.`);
    }
    if (hello.made && !nameOk(hello.made.name)) return say('That name is not allowed. Choose another.'); // (2.18.0) the name rule (net/modtext.js)
    const previous = acct && [...this.players.values()].find(o=>o.accountId===acct.id);
    if (!previous && this.players.size >= this.maxPlayers) return say(`This server is full (${this.maxPlayers} players). Try again later, or another server.`);
    // (2.20.0) Ko Ko, 22 December 2026: "i am a little worried about not being able to accommodate many players in our
    // servers". A server that is running out of time per step lets nobody new in until it has room again: the players
    // already inside keep their frame rate, and the newcomer is told why (server.mjs says when: BUSY_MS)
    if (!previous && this.busy()) return say('This server is busy right now. Try again in a minute, or another server.');
    // (2.3) the channel chosen (none: the old way); a full one is refused, so another can be picked
    const channel = !hello.alone && Number.isInteger(hello.channel) && hello.channel >= 1 && hello.channel <= this.channels ? hello.channel : 0;
    if (channel && previous?.channel !== channel && this.channelLoads()[channel - 1] >= this.havenMax) return say(`Channel ${channel} is full. Choose another channel.`);
    // (15 Dec) a new character's name taken by another since the creation page asked: refused before anything is made
    if (acct && hello.made && keyOk(hello.char) && this.accounts.nameFree && !this.accounts.getChar(acct.id, hello.char)) {
      const free = this.accounts.nameFree(hello.made.name, acct.id, hello.char);
      if (!free.ok) return say(free.reason);
    }
    // (2.65.1) Ko Ko, 26 Dec 2026: "i made a new ley mage, but it logged me into my lv 120 mage (but with a different name)". A character this account does not have and may not make
    // was answered with its class's own hero, the new name over their head, and nobody told. Now it is refused, and says why: nobody is ever given another hero than the one they chose
    if (acct && keyOk(hello.char)) { const no = this.noSuchHero(acct, hello.char, hello.made); if (no) return say(no, 'hero'); }
    if (previous) this.signOut(acct.id);
    const pid = this.nextPid++;
    let name = clean(hello.name, 16) || 'Player';
    if (!nameOk(name)) name = 'Player'; // (2.18.0) the name shown over a hero and in chat keeps the name rule too
    const taken = new Set([...this.players.values()].map((p) => p.name));
    for (let i = 2; taken.has(name); i++) name = `${clean(hello.name, 13) || 'Player'} ${i}`;
    const pl = { pid, conn, name, memo: {}, pending: [], copy: null, party: null, invites: new Set(), seen: 0, rtt: 0, chatAt: -1e9, savedKey: '', alone: !!hello.alone, channel };
    // (1.12.10) who this is beyond this connection, so a party keeps them through a class change or a night offline:
    // their account when signed in, else this browser's own id
    pl.key = acct ? `a:${acct.id}` : hello.who ? `g:${clean(String(hello.who), 40)}` : `p:${pid}`;
    this.players.set(pid, pl);
    this.byConn.set(conn, pid);
    this.partyRejoin(pl); // (1.12.10) back in your party, before Haven is picked (so it's theirs)
    // (15 Dec) the character: its key ('warrior' ... for the four first heroes, a subclass's for one made on the creation page)
    let charKey = keyOk(hello.char) ? hello.char : CLASSES[hello.cls] ? hello.cls : 'warrior';
    const cls = clsOfKey(charKey);
    pl.charKey = charKey;
    this.send(conn, { t: 'welcome', pid, code: this.name, server: true, online: !!acct, alone: pl.alone, playtest: this.playtest || undefined, owner: (acct && this.admins.has(String(acct.id))) || undefined, channel: channel || undefined, channels: this.channels }); // (1.86) playtest: the Feedback button shows
    let save = hello.save && typeof hello.save === 'object' && !hello.save.testHero ? hello.save : null; // (1.105) a test hero (ui/tester.js) is never taken
    let gold = hello.gold, tickets = hello.tickets;
    let echo = null; // (1.5) an account's Lacuna echo
    let keep = cleanKeep(hello.keep); // (0.80) the account's Wishkeep, like the wallet
    let shop = cleanShop(hello.shop); // (1.46) and its Wish Tokens and prizes
    let stash = cleanStash(hello.stash); // (gear rework, stage 4) and its storage
    pl.acctRebirths = Math.max(0, Math.floor(Number(hello.acctRebirths) || 0));
    if (acct) {
      // (0.57) an online character: everything from the account, nothing from the browser
      pl.accountId = acct.id;
      if (this.accounts.seen) this.accounts.seen(acct.id); // (2.18.0) the days an account plays on (who comes back: /stats)
      if (this.accounts.setHeroName) { this.accounts.setHeroName(acct.id, name); this.nmTopAt = 0; this.breachTopAt = 0; } // (1.9.41) the boards show your name in Haven
      save = this.accounts.getChar(acct.id, charKey);
      // (15 Dec) a character made on the creation page, the first time it comes: level 1, its path and its fixed name
      if (!save && charKey !== cls && hello.made && NAME_RX.test(String(hello.made.name || '')) && clsOfKey(charKey) === cls) {
        const mine = this.accounts.charsOf(acct.id) || {};
        const spec = charKey.split('~')[0];
        // (15 Dec) every character's name its own: one taken since the creation page asked is refused here
        const free = this.accounts.nameFree ? this.accounts.nameFree(hello.made.name, acct.id, charKey) : { ok: true, name: hello.made.name }; // (checked before joining, below the channel)
        if (free.ok && Object.keys(mine).length < CHAR_SLOTS && !pathTaken(spec, Object.values(mine))) { const F0 = lightFlame(hello.made.burn, mine, Date.now()); save = newCharSave(spec, free.name, F0.burning, hello.made.appearance, 0, charKey, F0.burnFrom); /* (2.6.0) made in a Burning window: it burns, if its maker said so and (2.62.0) the account has one left */ if (this.accounts.claimName) this.accounts.claimName(acct.id, charKey, free.name); }
      }
      // a key this account has no character under, and may not make: its class's own hero instead (never a fresh one
      // saved over that hero)
      if (!save && charKey !== cls) { charKey = cls; pl.charKey = cls; save = this.accounts.getChar(acct.id, cls); }
      if (save && !save.key) save = { ...save, key: charKey };
      // (2.6.2) a name with a space (names have none now): fixed as it comes in, kept with the character from here on
      if (save && typeof save.name === 'string' && /\s/.test(save.name.trim())) { const fixed = this.accounts.fixName ? this.accounts.fixName(acct.id, charKey, save.name) : spacelessName(save.name); save = { ...save, name: fixed }; name = fixed; }
      // (1.5) the echo of the other side, from the account's own Lacuna record (not the browser's word)
      const lac = this.accounts.lacunaOf ? this.accounts.lacunaOf(acct.id) : null;
      echo = lac ? { level: lacunaLevelOf(lac.xp || 0).level, memory: lac.memory || 0 } : null;
      if (save && echo) save = { ...save, lacunaEcho: echo };
      gold = acct.wallet.gold;
      tickets = acct.wallet.tickets;
      keep = this.accounts.keepOf ? cleanKeep(this.accounts.keepOf(acct.id)) : null;
      shop = cleanShop(this.accounts.shopOf ? this.accounts.shopOf(acct.id) : null); // (1.46) from the account, never the browser's word
      stash = cleanStash(this.accounts.stashOf ? this.accounts.stashOf(acct.id) : null); // (gear rework, stage 4)
      pl.acctRebirths = acct.wallet.rebirths || 0;
      pl.title = bestTitle(this.accounts.weeklyOf(acct.id).titles); // (0.60) the Weekly Echo title it holds
    }
    const signs = Array.isArray(hello.signs) ? hello.signs.slice(0, 200).map(String) : []; // (0.56.4) the account's
    this.place(pl, 'town', null, null, { save, name, cls, parry: hello.parry, autoAttack: hello.autoAttack !== false, gold, tickets, signs, keep, shop, stash });
    // (1.5) a class new to this account (no save yet) is still the same hero: it gets the echo too
    if (echo && !(save && save.level >= 1)) {
      try { const w = pl.copy && pl.copy.world, h = w && w.heroByPid(pl.pid); if (h) w.as(h, () => { w.player.lacunaEcho = echo; w.recalcStats(); w.player.hp = w.player.stats.maxHp; }); } catch { /* it plays on without */ }
    }
    // (1.0) a hero whose Wishkeep is open starts in it (Haven is a walk or the Waygate away)
    let home = 'town';
    try {
      const w = pl.copy && pl.copy.world, h = w && w.heroByPid(pl.pid);
      home = h ? w.as(h, () => w.homeMap()) : 'town'; // (2.6.2) the Wishkeep only for a hero of 100 and up; else its class's town
    } catch {
      home = 'town';
    }
    if (home && home !== 'town') this.moves.push({ pid: pl.pid, copy: pl.copy, to: home, from: null, extra: null }); // (0.99.10) logging in: the middle of the keep (or the class's own town)
    if (!pl.alone && home === 'town') this.chatAll(`${name} arrived in Haven.`);
    this.rosterDirty = true;
    // (1.86) the playtest: a Playtester (kept with the hero), and the start of this visit's line in the log
    try {
      const w = pl.copy && pl.copy.world, h = w && w.heroByPid(pl.pid), p = h ? (h === w.cur ? w.player : h.player) : null;
      if (p && this.playtest && !p.tester) p.tester = true;
      this.petalsOn(pl); this.bugsTell(pl); // (2.71.0)
      pl.log = { start: Date.now(), lvl0: p ? p.level : 1, maps: new Set([w ? w.map.id : 'town']), deaths: {}, quests: [], bosses: [] };
    } catch { pl.log = null; }
  }

  /**
   * (0.62) The server is stopping (an update): every Echo Ring run in progress is paid out first, as if
   * its hero had left, so the saves written next carry the spoils. Returns how many runs were paid.
   */
  payRings() {
    let n = 0;
    for (const [pid, pl] of this.players) {
      if (!(pl.copy && pl.copy.world.mode === 'arena' && pl.copy.world.ring)) continue;
      const w = pl.copy.world, h = w.heroByPid(pid);
      if (!h || w.ring.paid[pid]) continue;
      w.as(h, () => w.ringPay());
      n++;
    }
    return n;
  }

  /**
   * (0.63) Mastery: what the account's other classes have done in the Deep, and their Ember. A signed-in
   * account's characters are on this server, so they are read here; a browser character brings its own
   * (its browser's other saves, as it does offline).
   */
  /** (1.9.15) Fellowship: the account's classes by level (online: its characters; otherwise what the browser sent). */
  fellowsOf(pl, hello) {
    if (pl.accountId && this.accounts) {
      const chars = this.accounts.charsOf(pl.accountId) || {};
      const out = {};
      for (const k in chars) { const c = clsOfKey(k); if (chars[k] && c && k !== pl.charKey) out[c] = Math.max(out[c] || 0, fellowLevel(chars[k])); } // (15 Dec) by character: each class's highest, not the one played
      return cleanFellows(out);
    }
    const given = hello && hello.save && hello.save.acctFellows;
    if (!given) return pl.fellowsGiven || null;
    pl.fellowsGiven = cleanFellows(given);
    return pl.fellowsGiven;
  }

  livesOf(pl, hello) {
    if (pl.accountId && this.accounts) {
      const chars = this.accounts.charsOf(pl.accountId) || {};
      const out = {};
      for (const c in chars) if (chars[c] && chars[c].rebirth) out[c] = { prim: primordialsOf(chars[c].rebirth), ember: emberOf(chars[c].rebirth), open: !!(chars[c].rebirth.act3 && chars[c].rebirth.act3.lives), act3: !!(chars[c].endings && chars[c].endings.self > 0 && chars[c].rebirth.n >= 1), ...keepLife(lifeOfSave(chars[c])) }; // (0.70.5) act3: Wren's Deep quests opened on this class
      for (const k in chars) { // (14 Dec) Link Skills; (15 Dec) every other character's record, of any class
        const c = clsOfKey(k);
        if (!chars[k] || !LINK_CLASSES.includes(c) || k === pl.charKey) continue;
        const o = (out[c] = out[c] || { prim: [], ember: 0 });
        o.links = o.links || {};
        for (const [sp, lv] of Object.entries(linksOfSave(chars[k]))) o.links[sp] = Math.max(o.links[sp] || 0, lv);
      }
      return out;
    }
    const given = hello && hello.save && hello.save.acctLives;
    if (!given || typeof given !== 'object') return pl.livesGiven || null; // (0.80) moving between copies: what it brought when it joined
    const out = {};
    for (const c of LINK_CLASSES) {
      const v = given[c];
      if (v && typeof v === 'object') out[c] = { prim: (Array.isArray(v.prim) ? v.prim : []).map(Number).filter((d) => d >= 6 && d <= 10).slice(0, 5), ember: Math.max(0, Math.min(1000, Number(v.ember) || 0)), open: !!v.open, act3: !!v.act3, ...keepLife(v), links: cleanLinks(v.links) }; // (14 Dec) links: as cleaned
    }
    pl.livesGiven = out;
    return out;
  }

  /**
   * (0.62) Inspect: another player's gear, combat power, subclass and talents, as they are right now.
   * Only what anyone could see by looking at them: no bag, gold or quests.
   */
  inspect(pl, pid) {
    const t = this.players.get(pid);
    if (!t || !t.copy) return this.send(pl.conn, { t: 'inspect', gone: true, pid });
    const w = t.copy.world, h = w.heroByPid(pid);
    if (!h) return this.send(pl.conn, { t: 'inspect', gone: true, pid });
    const who = w.as(h, (p) => {
      let r = { cp: 0, might: 0, resolve: 0 };
      try {
        r = steadyRatings(w);
      } catch {}
      return {
        pid, name: t.name, title: titleOf(p) || t.title || '', cls: w.cls, /* (1.9.3) the hero's own title first */ spec: p.spec || null, level: p.level + (p.level >= 100 ? p.beyond || 0 : 0), wish: p.wish || 0,
        rebirths: (p.rebirth && p.rebirth.n) || 0, breach: (p.breach && p.breach.best) || 0, cp: r.cp, might: r.might, resolve: r.resolve,
        equipped: JSON.parse(JSON.stringify(p.equipped)), keepsake: p.keepsake ? JSON.parse(JSON.stringify(p.keepsake)) : null,
        talents: Object.assign({}, p.talents || {}),
      };
    });
    this.send(pl.conn, { t: 'inspect', who });
  }

  /** A connection closed (or said bye). Their latest save went to them a moment ago. */
  leave(conn, polite = false) {
    const pid = this.byConn.get(conn);
    if (pid === undefined) return;
    this.byConn.delete(conn);
    const pl = this.players.get(pid);
    if (!pl) return;
    if (pl.copy && pl.copy.world.mode === 'arena' && pl.copy.world.ring) {
      // (0.59) gone in the middle of an Echo Ring run: what was safe still comes home
      const w = pl.copy.world, h = w.heroByPid(pid);
      if (h) w.as(h, () => w.ringPay());
    }
    if (polite || pl.accountId) this.sendSave(pl, true); // (an online character is kept even if they just vanish)
    this.logSession(pl); // (1.86) the playtest log
    // (15 Dec) Ko Ko: "the players should also leave the party when they log out just like maple. no need to keep in the
    // same party anymore as all same channel players can already see each other outside of parties" (it was 1.12.10's
    // partyOffline: gone for now, still in the party)
    { const party = this.partyOf(pl); pl.party = null; if (party) this.partyDrop(party, pl.key, 'logged out (and left the party)'); }
    for (const party of this.parties.values()) if (party.asks) party.asks.delete(pid); // (1.13.4)
    for (const other of this.players.values()) other.invites.delete(pid);
    if (pl.copy) this.removeFrom(pl.copy, pid);
    this.players.delete(pid);
    if (!pl.alone) this.chatAll(`${pl.name} left.`);
    this.rosterDirty = true;
  }

  // -------------------------------------------------------------------------
  // Map copies
  // -------------------------------------------------------------------------
  partyKey(pl) {
    return pl.party ? 'party' + pl.party : 'solo' + pl.pid;
  }

  /** Which copy of Haven: one with party members in it, else the first with room, else a new one. */
  havenKey(pl) {
    return this.hubKey(pl, 'town');
  }

  /**
   * (1.87) Which channel of a shared road map: the fullest with room (so heroes meet), else a new one. A party member
   * already there is joined in place() (as on any map). Keys: `greenwood@2.0`, `greenwood@2.0#2`, ...
   */
  fieldKey(to, band, ch = 0) {
    const base = `${to}@${band.tier}.${band.ng}`;
    if (ch) {
      // (2.3) the hero's own channel; full, an overflow copy of it
      const own = ch > 1 ? `${base}#${ch}` : base;
      const room = (k) => !this.copies.has(k) || this.copies.get(k).world.heroes.length < FIELD.cap;
      if (room(own)) return own;
      for (let i = 2; ; i++) if (room(`${base}#${ch}x${i}`)) return `${base}#${ch}x${i}`;
    }
    let best = null;
    const rank = (c) => (c.eventUntil > this.ticks ? 100 : 0) + c.world.heroes.length; // (an event's channel first)
    for (const c of this.copies.values()) {
      if (c.key !== base && !c.key.startsWith(base + '#')) continue;
      if (c.world.heroes.length < FIELD.cap && (!best || rank(c) > rank(best))) best = c;
    }
    if (best) return best.key;
    if (!this.copies.has(base)) return base;
    for (let i = 2; ; i++) if (!this.copies.has(base + '#' + i)) return base + '#' + i;
  }
  /** (1.87) A player's band (New Game+, or none on Nightmare) as they stand now (which shared roads they would walk into). */
  bandNow(o) {
    const w = o.copy && o.copy.world, h = w && w.heroByPid(o.pid), p = h && (h === w.cur ? w.player : h.player);
    return p ? fieldBand({ worldTier: p.worldTier, rebirth: p.rebirth }) : null;
  }

  /**
   * (1.87) A wild dragon about to land, or a Breach opened, on a shared road: everyone else who could walk into it (the
   * same New Game+, not on Nightmare; (1.89) and past The Unmade, where the place is) is told, with a way there; for a while, that channel is the one travellers arrive in.
   */
  worldEvent(copy, ev) {
    copy.eventUntil = this.ticks + FIELD.eventFor / CONFIG.TICK;
    if (this.ticks - (this.lastWorldEvent ?? -1e9) < FIELD.eventGap / CONFIG.TICK) return;
    this.lastWorldEvent = this.ticks;
    const map = copy.world.map.id, ch = this.channelOf(copy.key), band = copy.key.split('@')[1].split('#')[0];
    const what = ev.type === 'wyrmComing' ? `A wild ${ev.name || 'dragon'} is about to land` : 'A Breach has opened';
    const text = `${what} in ${MAPS[map].name}${ch > 1 ? `, channel ${ch}` : ''}.`;
    for (const o of this.players.values()) {
      if (o.alone || !o.copy || o.copy === copy) continue;
      const b = this.bandNow(o);
      if (!b || `${b.tier}.${b.ng}` !== band) continue;
      if (MAPS[map].fromTier) { // (1.89) a place past The Unmade: only to those it is open to
        const ow = o.copy.world, oh = ow.heroByPid(o.pid), op = oh && (oh === ow.cur ? ow.player : oh.player);
        if (!op || !ow.northOpen(op)) continue;
      }
      this.send(o.conn, { t: 'worldEvent', kind: ev.type === 'wyrmComing' ? 'wyrm' : 'breach', text, map });
    }
  }

  /**
   * (1.87) Echoes: on a shared road, who walks the same map in another channel or on another tier, so a road never
   * looks emptier than it is (right-click one to invite them). Sent every FIELD.echoEvery steps; nothing when none.
   */
  sendEchoes() {
    const byMap = new Map();
    for (const c of this.copies.values()) {
      const ch = this.channelOf(c.key);
      if (!ch) continue;
      const w = c.world, tier = 1;
      for (const h of w.heroes) {
        const p = h === w.cur ? w.player : h.player;
        if (!p || p.dead || p.hideT > 0) continue;
        const o = this.players.get(h.pid);
        if (!o || o.alone) continue;
        if (!byMap.has(w.map.id)) byMap.set(w.map.id, []);
        byMap.get(w.map.id).push({ copy: c, pid: h.pid, name: o.name, cls: h === w.cur ? w.cls : h.cls, level: p.level, x: Math.round(p.x * 10) / 10, z: Math.round(p.z * 10) / 10, f: Math.round((p.facing || 0) * 100) / 100, m: p.moving ? 1 : 0, ch, tier });
      }
    }
    for (const pl of this.players.values()) {
      if (pl.alone || !pl.copy || !this.channelOf(pl.copy.key)) {
        if (pl.echoN) { pl.echoN = 0; this.send(pl.conn, { t: 'echoes', map: '', list: [] }); }
        continue;
      }
      const w = pl.copy.world, me = w.heroByPid(pl.pid), mp = me && (me === w.cur ? w.player : me.player);
      const all = (byMap.get(w.map.id) || []).filter((e) => e.copy !== pl.copy);
      if (!all.length && !pl.echoN) continue;
      const list = all.sort((a, b) => (mp ? Math.hypot(a.x - mp.x, a.z - mp.z) - Math.hypot(b.x - mp.x, b.z - mp.z) : 0)).slice(0, FIELD.echoes).map(({ copy, ...e }) => e);
      pl.echoN = list.length;
      this.send(pl.conn, { t: 'echoes', map: w.map.id, list });
    }
  }

  /** (1.87) A player's party search, while it stands: { map, why, mins } (gone after LFG.life, or once their party is full). */
  lfgOf(o) {
    const L = o.lfg;
    if (!L) return null;
    const party = o.party && this.parties.get(o.party);
    if ((this.ticks - L.at) * CONFIG.TICK > LFG.life || (party && party.members.size >= SERVER_LIMITS.partyMax)) {
      o.lfg = null;
      return null;
    }
    return { map: L.map, why: L.why, mins: Math.floor(((this.ticks - L.at) * CONFIG.TICK) / 60) };
  }
  /** (1.87) A shared road map's copy key? Then its channel (1, 2, ...), else 0. */
  channelOf(key) {
    const m = /^[a-z0-9]+@\d+\.\d+(?:#(\d+)(?:x\d+)?)?$/.exec(key || ''); // (2.3) and a channel's overflow copy
    return m ? Number(m[1] || 1) : 0;
  }

  /**
   * (0.99.9) A shared map (Haven, and the Verge): one copy for everyone, filled up
   * to havenMax, a party kept together, a second copy when it is full. Alone: one of your own.
   */
  hubKey(pl, base) {
    if (pl.alone) return `${base}~${pl.pid}`; // (0.57.1) playing alone: a Haven of their own
    if (pl.channel) return pl.channel > 1 ? `${base}#${pl.channel}` : base; // (2.3) the hero's channel
    const havens = [...this.copies.values()].filter((c) => c.key === base || c.key.startsWith(base + '#'));
    if (pl.party) {
      const members = this.parties.get(pl.party).members;
      const withParty = havens.find((c) => c.world.heroes.length < this.havenMax && c.world.heroes.some((h) => h.pid !== pl.pid && members.has(h.pid)));
      if (withParty) return withParty.key;
    }
    const room = havens.find((c) => c.world.heroes.length < this.havenMax);
    if (room) return room.key;
    if (!this.copies.has(base)) return base;
    for (let i = 2; ; i++) if (!this.copies.has(base + '#' + i)) return base + '#' + i;
  }

  keyFor(pl, to, extra, hello) {
    if (HUBS.includes(to)) return this.hubKey(pl, to);
    if (fieldMap(to) && !pl.alone && !(extra && (extra.delve || extra.ring))) {
      const band = fieldBand(hello && hello.save);
      if (band) return this.fieldKey(to, band, pl.channel); // (1.87) a shared road map; (2.3) in the hero's channel
    }
    if (to === KEEP.map) return `${KEEP.map}:${pl.pid}`; // (0.80) the Wishkeep: always a copy of your own (it is your account's)
    if (extra && extra.ring) return `ring:${pl.pid}:${this.ticks}`; // (0.59) an Echo Ring run: always a copy of your own
    if (extra && extra.delve && (extra.delve.solo || extra.delve.battle)) return `delve:solo${pl.pid}:${extra.delve.seed}.${(this.runNo = (this.runNo || 0) + 1)}`; // (2.107.3) a copy of its own each time: two of a party on one floor met there, and Again led back into the floor just finished
    if (extra && extra.delve) return `delve:${this.partyKey(pl)}:${extra.delve.seed}`;
    if (to === 'delve' || to === 'ring') return null; // (only ever entered with a run to start)
    return `${to}:${this.partyKey(pl)}`;
  }

  /** Put a hero (described by `hello`: save, name, class...) into the copy for `to`. */
  place(pl, to, from, extra, hello) {
    let key = this.keyFor(pl, to, extra, hello);
    if (!key || (!MAPS[to] && to !== 'delve' && to !== 'ring')) key = this.havenKey(pl);
    if (extra && extra.joinKey && this.copies.has(extra.joinKey)) key = extra.joinKey; // party members going into a rift or delve
    else if (pl.party && !this.isHaven(key) && to !== KEEP.map && !(extra && (extra.delve || extra.ring))) {
      // a party member is already on that map: join their copy
      for (const pid of this.parties.get(pl.party).members) {
        const m = this.players.get(pid);
        if (m && m !== pl && m.copy && mapOf(m.copy.world) === to && this.copies.has(m.copy.key) && (m.channel || 0) === (pl.channel || 0)) { // (2.3) in the same channel
          key = m.copy.key;
          break;
        }
      }
    }
    let copy = this.copies.get(key);
    if (copy && this.channelOf(key) && copy.world.heroes.length >= FIELD.cap) {
      key = this.fieldKey(to, fieldBand(hello.save) || { tier: 1, ng: 0 }, pl.channel); // (1.87) a full channel (a party member's): the next with room
      copy = this.copies.get(key);
    }
    if (copy && copy.world.heroes.length >= SERVER_LIMITS.perCopy && !this.isHaven(key)) {
      key = `${key}:${pl.pid}`; // a full copy (a big party): this hero gets a copy of their own
      copy = this.copies.get(key);
    }
    if (!copy) {
      const ring = extra && extra.ring; // (0.59) an Echo Ring run: the arena, with this hero's spoils
      const w = new World({ castTimes: true, mode: ring ? 'arena' : 'explore', save: hello.save, cls: hello.cls, name: hello.name, parryPreset: hello.parry, signs: hello.signs, seed: (this.seed + this.copies.size * 7919 + this.ticks) >>> 0, ...(ring ? { startWave: ring.startWave, focus: ring.focus } : {}) });
      if (this.wbPool) w.wbShared = { week: this.wbPool.week, total: this.wbPool.total, goal: this.wbPool.goal, heroes: this.wbPool.heroes }; // (2.20.0) the World Boss's pool, from its first step
      w.cur.pid = pl.pid;
      w.cur.name = hello.name;
      const p = w.player;
      p.id = pl.pid;
      p.autoAttack = hello.autoAttack !== false;
      p.gold = Math.max(0, Number(hello.gold) || 0);
      p.tickets = Math.max(0, Number(hello.tickets) || 0);
      p.acctRebirths = pl.acctRebirths || 0;
      p.lives = this.livesOf(pl, hello); // (0.63) Mastery: the account's other classes
      p.fellows = this.fellowsOf(pl, hello); // (1.9.15)
      p.keep = cleanKeep(hello.keep); // (0.80)
      p.shop = cleanShop(hello.shop); // (1.46)
      p.stash = cleanStash(hello.stash); // (gear rework, stage 4)
      w.recalcStats();
      copy = { key, world: w, map: to };
      w.travelHook = (h, dest, src, ex) => this.moves.push({ pid: h.pid, copy, to: dest, from: src, extra: ex });
      if (this.channelOf(key)) {
        // (1.87) a shared road map: strangers meet here; its New Game+ is the key's, whoever came first
        const band = fieldBand(hello.save);
        w.shared = true;
        w.fixNg = band.ng;
      } else if (this.isHaven(key)) w.shared = true; // (1.87) Haven and the Verge: strangers too
      if (extra && extra.delve) w.startDelve(extra.delve);
      else if (!ring) w.loadMap(to, from); // (0.58.1) Haven too: loaded again now it is a shared copy (nobody's own story on it)
      this.copies.set(key, copy);
    } else {
      const h = copy.world.addHero(pl.pid, hello);
      h.player.acctRebirths = pl.acctRebirths || 0;
      h.player.lives = this.livesOf(pl, hello); // (0.63)
      h.player.fellows = this.fellowsOf(pl, hello); // (1.9.15)
      h.player.keep = cleanKeep(hello.keep); // (0.80)
      h.player.shop = cleanShop(hello.shop); // (1.46)
      h.player.stash = cleanStash(hello.stash); // (gear rework, stage 4)
      copy.world.as(h, () => copy.world.recalcStats());
      copy.world.arriveHero(h, from);
    }
    pl.copy = copy;
    if (pl.log && copy.world && copy.world.map && pl.log.maps.size < 40) pl.log.maps.add(copy.world.map.id); // (1.86) the playtest log: where they went
    pl.memo = {}; // the next update is a full one: a new map
    if (hello.hp != null) {
      const h = copy.world.heroByPid(pl.pid);
      copy.world.as(h, (p) => {
        p.hp = Math.max(1, Math.min(p.stats.maxHp, hello.hp));
        if (hello.potions != null) p.potions = hello.potions;
      });
    }
    if (hello.run) {
      // (2.16.0) a Boss Hall or Echo Gauntlet run goes with the hero (sim/bossing.js runOf)
      const h = copy.world.heroByPid(pl.pid);
      copy.world.as(h, (p) => runOn(p, hello.run, copy.world.time));
    }
    if (hello.on) {
      // (1.8.5) a toggle you left on is still on when you arrive (if you still have it)
      const h = copy.world.heroByPid(pl.pid);
      copy.world.as(h, (p) => copy.world.restoreToggles(hello.on));
    }
    this.rosterDirty = true;
  }

  isHaven(key) {
    return HUBS.some((b) => key === b || key.startsWith(b + '#') || key.startsWith(b + '~')); // (0.99.9) and the Verge
  }

  removeFrom(copy, pid) {
    const w = copy.world;
    if (!w.heroByPid(pid)) return;
    if (w.heroes.length <= 1) {
      this.copies.delete(copy.key); // the last one out: the copy goes (single player keeps nothing either)
      return;
    }
    w.removeHero(pid);
  }

  /** Everything about a hero that must survive a move to another copy. */
  carry(copy, pid) {
    const w = copy.world;
    const h = w.heroByPid(pid);
    return w.as(h, (p) => ({ save: w.toSave(), name: h.name, cls: w.cls, parry: w.parryPreset, autoAttack: p.autoAttack !== false, gold: p.gold, tickets: p.tickets, keep: p.keep, shop: p.shop, stash: p.stash /* (2.77.1) it was left out: the storage was empty after the first door, and that was then written to the account (test/carry.test.mjs) */, run: runOf(p, w.time) /* (2.16.0) a Boss Hall or Gauntlet run */, hp: p.dead ? p.stats.maxHp : p.hp, potions: p.potions,
      on: { frenzy: !p.dead && !!p.frenzyOn, oath: !p.dead && !!p.oathOn, limit: p.limit || 0, gale: p.gale || 0, rage: p.rage || 0, hunger: p.hunger || 0 } })); // (1.8.5) toggles left on stay on, and Dimension Step's gauge stays full; (1.16.19) and the Windrunner's Gale
  }

  /** Move a hero (and, into a rift or delve, the party members with them) to another copy. */
  move(pl, to, from, extra) {
    const src = pl.copy;
    if (!src) return;
    const going = [pl];
    if (extra && extra.delve && !extra.delve.solo /* (2.107.0) a floor is walked alone */ && pl.party) {
      for (const pid of this.parties.get(pl.party).members) {
        const m = this.players.get(pid);
        if (!m || m === pl || m.copy !== src) continue;
        if (extra.delve.battle) { const h = src.world.heroByPid(pid), q = h && h.player; if (!q || q.dead || q.level < (extra.delve.need || 1)) continue; } // (2.121.0) a battle beside the locals: whoever in the party is here, and of its level
        going.push(m);
      }
      if (extra.delve.battle) extra.delve.team = going.length;
    }
    const carried = going.map((m) => [m, this.carry(src, m.pid)]);
    for (const [m] of carried) this.removeFrom(src, m.pid);
    carried.forEach(([m, state], i) => this.place(m, to, from, i === 0 ? extra : { joinKey: going[0].copy.key }, state));
  }

  // -------------------------------------------------------------------------
  // Commands, parties and chat
  // -------------------------------------------------------------------------
  command(pl, cmd) {
    switch (cmd.type) {
      case 'chat':
        return this.chat(pl, cmd.text);
      case 'report': // (2.18.0)
        return this.report(pl, Number(cmd.pid), String(cmd.why || ''));
      case 'partyInvite':
        return this.partyInvite(pl, Number(cmd.pid));
      case 'inspect':
        return this.inspect(pl, Number(cmd.pid));
      case 'partyAccept':
        return this.partyAccept(pl, Number(cmd.pid));
      case 'partyDecline':
        pl.invites.delete(Number(cmd.pid));
        this.rosterDirty = true;
        return;
      case 'partyLeave':
        return this.partyLeave(pl);
      case 'partyKick':
        return this.partyKick(pl, Number(cmd.mid));
      case 'partyAsk':
        return this.partyAsk(pl, Number(cmd.pid));
      case 'partyAdmit':
        return this.partyAdmit(pl, Number(cmd.pid));
      case 'partyRefuse':
        return this.partyRefuse(pl, Number(cmd.pid));
      case 'partyLead':
        return this.partyLead(pl, Number(cmd.mid));
      case 'joinMember':
        return this.joinMember(pl, Number(cmd.pid));
      case 'lfgPost': {
        // (1.87) looking for a party: a road map (or anywhere) and what for
        if (pl.alone) return;
        const map = fieldMap(cmd.map) ? cmd.map : '';
        const why = LFG.whys[cmd.why] ? cmd.why : 'any';
        pl.lfg = { map, why, at: this.ticks };
        this.rosterDirty = true;
        return;
      }
      case 'lfgOff':
        pl.lfg = null;
        this.rosterDirty = true;
        return;
      case 'channel':
        return this.changeChannel(pl, Number(cmd.ch));
    }
    if (!SERVER_CMDS.has(cmd.type) || !pl.copy) return;
    if (cmd.type === 'keepClock') cmd = { type: 'keepClock', now: Date.now() }; // (0.81) the server's clock, never the player's
    pl.copy.world.command(Object.assign({}, cmd, { pid: pl.pid, friend: undefined })); // (1.92) `friend` is the server's own word (joinMember), never a player's
  }

  /** (2.3) How many heroes are in each channel (an older page's, with none chosen, counts in the first). */
  channelLoads() {
    const n = new Array(this.channels).fill(0);
    for (const o of this.players.values()) if (!o.alone) n[Math.min(this.channels, o.channel || 1) - 1]++;
    return n;
  }
  /** (2.3) Change Channel: the same map in another channel, from a town or a shared road (not mid-fight in a boss room). */
  changeChannel(pl, ch) {
    const say = (text) => this.send(pl.conn, { t: 'chat', text });
    if (pl.alone || !pl.channel || !pl.copy || !Number.isInteger(ch) || ch < 1 || ch > this.channels || ch === pl.channel) return;
    const map = mapOf(pl.copy.world);
    if (!(this.isHaven(pl.copy.key) || this.channelOf(pl.copy.key))) return say('You can change channel in a town or out on the roads.');
    if (this.channelLoads()[ch - 1] >= this.havenMax) return say(`Channel ${ch} is full.`);
    pl.channel = ch;
    this.moves.push({ pid: pl.pid, copy: pl.copy, to: map, from: null, extra: null });
    this.send(pl.conn, { t: 'channelIs', ch });
    this.rosterDirty = true;
  }

  chat(pl, text) {
    if (pl.alone) return; // (0.57.1) playing alone: no chat either way
    const t = clean(text, SERVER_LIMITS.chatLen);
    if (!t || this.ticks - pl.chatAt < SERVER_LIMITS.chatGap / CONFIG.TICK) return;
    pl.chatAt = this.ticks;
    const say = (line) => this.send(pl.conn, { t: 'chat', text: line });
    if (t[0] === '/') return this.modCommand(pl, t.slice(1)); // (2.18.0) a command, never shown to anyone else
    // (2.18.0) muted: told so, and until when
    const M = pl.accountId && this.accounts && this.accounts.modOf ? this.accounts.modOf(pl.accountId) : null;
    const until = Math.max((M && M.muted) || 0, pl.mutedUntil || 0);
    if (until > Date.now()) return say(`You are muted for another ${Math.max(1, Math.ceil((until - Date.now()) / 60000))} minutes${M && M.muted && M.why ? ` (${M.why})` : ''}. You can still play.`);
    // the same line over and over: dropped
    const now = Date.now(), R = (pl.said = (pl.said || []).filter((x) => now - x.at < MODERATION.repeatSecs * 1000));
    if (R.filter((x) => x.t === t.toLowerCase()).length >= MODERATION.repeat - 1) return say('You already said that.');
    R.push({ t: t.toLowerCase(), at: now });
    const F = maskText(t);
    if (F.hits) {
      // a filtered line counts; enough of them in an hour and the chat is closed to them for a few minutes
      const S = (pl.strikes = (pl.strikes || []).filter((x) => now - x < 36e5));
      S.push(now);
      if (S.length >= MODERATION.strikes) { pl.mutedUntil = now + MODERATION.strikeMute * 60000; pl.strikes = []; say(`Muted for ${MODERATION.strikeMute} minutes: keep the chat friendly (the Rules page says how).`); }
    }
    (pl.lines = pl.lines || []).push(F.text);
    if (pl.lines.length > MODERATION.keep) pl.lines.shift();
    for (const o of this.players.values()) if (!o.alone) this.send(o.conn, { t: 'chat', from: pl.name, pid: pl.pid, text: F.text });
  }

  /**
   * (2.18.0) A report of another player (the player list's Report): kept with what they last said (reports.jsonl), and
   * when three different accounts report the same one within a day they are muted for a day, at once, with nobody
   * awake. The owner reads them with /reports and lifts or extends it.
   */
  report(pl, pid, why) {
    const say = (line) => this.send(pl.conn, { t: 'chat', text: line });
    const o = this.players.get(pid), now = Date.now();
    if (!o || o === pl) return;
    if (!pl.accountId || !o.accountId || !this.accounts || !this.accounts.addReport) return say('Reports need both of you signed in.');
    if (!REPORT_WHYS.includes(why)) why = 'abuse';
    const D = (pl.reported = (pl.reported || []).filter((x) => now - x < 864e5));
    if (D.length >= MODERATION.reportDay) return say('That is enough reports for one day. Thank you.');
    if (D.length && now - D[D.length - 1] < MODERATION.reportGap * 1000) return say('One report at a time: wait a moment.');
    D.push(now);
    const n = this.accounts.addReport(pl.accountId, o.accountId, why, why === 'name' ? [o.name] : o.lines || []);
    say(`Reported ${o.name}. Thank you: it is kept for the owner to read. You can also mute them (the player list).`);
    if (n >= MODERATION.reports && !this.accounts.modOf(o.accountId).muted && !this.admins.has(String(o.accountId))) {
      this.accounts.setMod(o.accountId, 'mute', now + MODERATION.reportMute * 36e5, 'reported by several players', 'auto');
      this.send(o.conn, { t: 'chat', text: `Several players have reported you: you are muted for ${MODERATION.reportMute} hours. You can still play.` });
    }
  }

  /**
   * (2.18.0) Chat commands. Anyone: /myid (your account's id, to give the owner). The owner's accounts (AFTERWISH_ADMINS):
   *   /mute <name> [hours] [why]   /unmute <name>   /ban <name> [days] [why]   /unban <name>   /kick <name>
   *   /reports [n]   /stats   /say <text>
   * <name>: a hero online now (as it is written; quotes for one with a space), or #<account id> for anyone.
   */
  modCommand(pl, line) {
    const say = (text) => this.send(pl.conn, { t: 'chat', text });
    const m = line.match(/^(\w+)\s*(.*)$/);
    if (!m) return;
    const cmd = m[1].toLowerCase(); let rest = m[2].trim();
    if (cmd === 'myid') return say(pl.accountId ? `Your account id: ${pl.accountId}` : 'You are not signed in.');
    if (!pl.accountId || !this.admins.has(String(pl.accountId))) return say('There is no such command.');
    const A = this.accounts;
    const target = () => {
      let who = '';
      const q = rest.match(/^"([^"]+)"\s*(.*)$/) || rest.match(/^(\S+)\s*(.*)$/);
      if (!q) return null;
      who = q[1]; rest = q[2];
      if (who[0] === '#') return A.accounts[who.slice(1)] ? { id: who.slice(1), name: who, pl: [...this.players.values()].find((o) => String(o.accountId) === who.slice(1)) || null } : null;
      const o = [...this.players.values()].find((x) => x.name.toLowerCase() === who.toLowerCase());
      return o && o.accountId ? { id: o.accountId, name: o.name, pl: o } : null;
    };
    const num = (d) => { const q = rest.match(/^(\d+(?:\.\d+)?)\s*(.*)$/); if (!q) return d; rest = q[2]; return Number(q[1]); };
    if (cmd === 'reports') {
      const L = A.reportsTail(Math.min(20, Number(rest) || 8));
      if (!L.length) return say('No reports.');
      for (const r of L) say(`${r.at.slice(5, 16).replace('T', ' ')} ${r.name} (#${r.against}) for ${r.why}: ${(r.lines || []).slice(-3).join(' / ') || '(nothing said)'}`);
      return;
    }
    if (cmd === 'stats') {
      const S = A.retention(), f = (x) => (x.share == null ? 'no one old enough yet' : `${x.share}% (${x.back} of ${x.of})`);
      return say(`Accounts ${S.accounts}; played today ${S.today}, this week ${S.week}; online now ${this.players.size}. Came back after a day: ${f(S.d1)}; a week: ${f(S.d7)}; a month: ${f(S.d30)}.`);
    }
    if (cmd === 'say') { if (rest) this.chatAll(`[Afterwish] ${clean(rest, SERVER_LIMITS.chatLen)}`); return; }
    if (!['mute', 'unmute', 'ban', 'unban', 'kick'].includes(cmd)) return say('Commands: /mute /unmute /ban /unban /kick /reports /stats /say /myid');
    const T = target();
    if (!T) return say('Nobody by that name is online (use #<account id> for someone who is not).');
    if (cmd === 'kick') { if (T.pl) { this.send(T.pl.conn, { t: 'chat', text: 'You have been removed from the server by its owner.' }); this.leave(T.pl.conn, true); this.close(T.pl.conn, 'Removed by the owner.'); } return say(`${T.name}: removed (they may join again).`); }
    if (cmd === 'mute') { const h = num(24); A.setMod(T.id, 'mute', Date.now() + h * 36e5, rest, pl.accountId); if (T.pl) this.send(T.pl.conn, { t: 'chat', text: `You are muted for ${h} hours${rest ? ` (${rest})` : ''}. You can still play.` }); return say(`${T.name}: muted for ${h} hours.`); }
    if (cmd === 'unmute') { A.setMod(T.id, 'mute', 0, '', pl.accountId); if (T.pl) T.pl.mutedUntil = 0; return say(`${T.name}: no longer muted.`); }
    if (cmd === 'ban') {
      if (this.admins.has(String(T.id))) return say('That is an owner account.');
      const d = num(7);
      A.setMod(T.id, 'ban', Date.now() + d * 864e5, rest, pl.accountId);
      if (T.pl) { this.send(T.pl.conn, { t: 'reject', reason: `This account is suspended for ${d} days${rest ? ` (${rest})` : ''}. Your heroes are kept.` }); this.leave(T.pl.conn, true); this.close(T.pl.conn, 'Suspended.'); }
      return say(`${T.name}: suspended for ${d} days. Nothing of theirs is deleted.`);
    }
    if (cmd === 'unban') { A.setMod(T.id, 'ban', 0, '', pl.accountId); return say(`${T.name}: the suspension is lifted.`); }
  }

  chatAll(text) {
    for (const o of this.players.values()) if (!o.alone) this.send(o.conn, { t: 'chat', text });
  }

  /** (0.73.1) Something everyone on the server should see: a banner, and a line in the chat. */
  announceAll(text, finder) {
    for (const o of this.players.values()) {
      if (o.alone) continue;
      // the finder has their own banner already: a line in the chat is enough for them
      this.send(o.conn, o.pid === finder ? { t: 'chat', text: `✧ ${text}` } : { t: 'announce', text });
    }
  }

  // (1.12.10) A party lasts until its members leave it. Changing class (a new connection) or going offline keeps your
  // place: you're back in it when you return. The leader invites, removes members and can hand the lead on; if the
  // leader is offline, the first member online acts for them.
  partyOf(pl) {
    return (pl.party && this.parties.get(pl.party)) || null;
  }
  /** Who can lead right now: the leader, or while they're away, the first member online. */
  actingLeader(party) {
    if (party.members.has(party.leader)) return party.leader;
    return [...party.members][0] || 0;
  }
  partyRejoin(pl) {
    if (pl.alone) return;
    const id = this.partyOfKey.get(pl.key), party = id && this.parties.get(id);
    if (!party) return;
    pl.party = party.id;
    party.members.add(pl.pid);
    party.names.set(pl.key, pl.name);
    party.emptySince = 0;
    const subBefore = party.leaderKey === pl.key ? this.actingLeader(party) : 0; // (1.21.1) the sub-leader hands the lead back
    if (party.leaderKey === pl.key) party.leader = pl.pid;
    const subName = subBefore && subBefore !== pl.pid && this.players.get(subBefore) ? this.players.get(subBefore).name : '';
    for (const m of party.members) if (m !== pl.pid) this.send(this.players.get(m).conn, { t: 'chat', text: `${pl.name} is back with the party.${subName ? ` ${m === subBefore ? 'You are' : `${subName} is`} no longer sub-leader.` : ''}` });
    this.rosterDirty = true;
  }
  partyOffline(pl) {
    const party = this.partyOf(pl);
    if (!party) return;
    const leadBefore = this.actingLeader(party);
    party.members.delete(pl.pid);
    if (party.leader === pl.pid) party.leader = 0;
    if (!party.members.size) party.emptySince = Date.now();
    // (1.21.1) the leader (or the sub-leader) gone: whoever leads now is the sub-leader until the leader is back, and all are told
    const leadNow = this.actingLeader(party);
    const sub = leadBefore === pl.pid && leadNow && leadNow !== party.leader ? this.players.get(leadNow) : null;
    const leadName = party.names.get(party.leaderKey) || 'the leader';
    for (const m of party.members) this.send(this.players.get(m).conn, { t: 'chat', text: `${pl.name} went offline (still in the party).${sub ? ` ${sub.pid === m ? 'You are' : `${sub.name} is`} sub-leader until ${leadName} is back.` : ''}` });
    this.rosterDirty = true;
  }
  /** Parties nobody has been online in for a day are let go (the server keeps them in memory only). */
  partySweep(now = Date.now()) {
    for (const party of [...this.parties.values()]) {
      if (party.members.size || !party.emptySince || now - party.emptySince < 24 * 3600e3) continue;
      for (const k of party.keys) this.partyOfKey.delete(k);
      this.parties.delete(party.id);
    }
  }

  partyInvite(pl, pid) {
    const o = this.players.get(pid);
    if (!o || o === pl || o.alone || pl.alone || (pl.party && pl.party === o.party)) return;
    const party = this.partyOf(pl);
    // (1.13.4) anyone in a party may invite (only the leader removes); someone already in a party is asked, not invited
    if (o.party) return this.send(pl.conn, { t: 'chat', text: `${o.name} is in a party already: ask to join it instead.` });
    if (party && party.keys.size >= SERVER_LIMITS.partyMax) return this.send(pl.conn, { t: 'chat', text: `Your party is full (${SERVER_LIMITS.partyMax}).` });
    o.invites.add(pl.pid);
    this.send(o.conn, { t: 'invite', pid: pl.pid, name: pl.name });
    this.rosterDirty = true;
  }

  partyAccept(pl, pid) {
    const inviter = this.players.get(pid);
    if (!inviter || !pl.invites.has(pid)) return;
    pl.invites.delete(pid);
    let party = this.partyOf(inviter);
    if (party && party.keys.size >= SERVER_LIMITS.partyMax) return this.send(pl.conn, { t: 'chat', text: 'That party is full.' });
    if (pl.party) this.partyLeave(pl, true);
    if (!party) {
      party = { id: this.nextParty++, leader: inviter.pid, leaderKey: inviter.key, keys: new Set([inviter.key]), names: new Map([[inviter.key, inviter.name]]), ids: new Map([[inviter.key, 1]]), nextMid: 2, members: new Set([inviter.pid]), emptySince: 0 };
      this.parties.set(party.id, party);
      this.partyOfKey.set(inviter.key, party.id);
      inviter.party = party.id;
    }
    party.keys.add(pl.key);
    party.names.set(pl.key, pl.name);
    if (!party.ids.has(pl.key)) party.ids.set(pl.key, party.nextMid++);
    party.members.add(pl.pid);
    this.partyOfKey.set(pl.key, party.id);
    pl.party = party.id;
    for (const m of party.members) this.send(this.players.get(m).conn, { t: 'chat', text: `${pl.name} joined ${m === pl.pid ? `${inviter.name}'s` : 'your'} party.` });
    this.rosterDirty = true;
  }

  /** Someone leaves the party for good (by choice, or removed by the leader). */
  partyDrop(party, key, why) {
    const name = party.names.get(key) || 'Someone';
    party.keys.delete(key);
    party.names.delete(key);
    party.ids.delete(key);
    this.partyOfKey.delete(key);
    for (const o of this.players.values()) {
      if (o.key !== key) continue;
      party.members.delete(o.pid);
      o.party = null;
    }
    if (party.leaderKey === key) {
      // the lead goes to someone online, if anyone is
      const next = [...party.members][0];
      const nextKey = next ? this.players.get(next).key : [...party.keys][0];
      party.leaderKey = nextKey || '';
      party.leader = next || 0;
    }
    for (const m of party.members) this.send(this.players.get(m).conn, { t: 'chat', text: `${name} ${why}.` });
    if (party.keys.size <= 1) {
      // one left: no party
      for (const k of party.keys) this.partyOfKey.delete(k);
      for (const m of party.members) {
        this.players.get(m).party = null;
        this.send(this.players.get(m).conn, { t: 'chat', text: 'The party is over: no one else is left in it.' });
      }
      this.parties.delete(party.id);
    }
    this.rosterDirty = true;
  }

  partyLeave(pl, quiet = false) {
    const party = this.partyOf(pl);
    pl.party = null;
    if (!party) return;
    this.partyDrop(party, pl.key, 'left the party');
    if (!quiet) this.send(pl.conn, { t: 'chat', text: 'You left the party.' });
  }

  /** (1.13.4) Ask to join someone's party: the request goes to whoever leads it right now. */
  partyAsk(pl, pid) {
    const o = this.players.get(pid);
    if (!o || o === pl || o.alone || pl.alone || !o.party || o.party === pl.party) return;
    const party = this.partyOf(o);
    if (!party) return;
    if (party.keys.size >= SERVER_LIMITS.partyMax) return this.send(pl.conn, { t: 'chat', text: 'That party is full.' });
    party.asks = party.asks || new Set();
    if (party.asks.has(pl.pid)) return;
    party.asks.add(pl.pid);
    const lead = this.players.get(this.actingLeader(party));
    if (lead) this.send(lead.conn, { t: 'chat', text: `${pl.name} asks to join your party (the players list, O).` });
    this.send(pl.conn, { t: 'chat', text: `Asked to join ${o.name}'s party.` });
    this.rosterDirty = true;
  }

  /** (1.13.4) The leader lets someone in who asked (they leave any party they were in). */
  partyAdmit(pl, pid) {
    const party = this.partyOf(pl), o = this.players.get(pid);
    if (!party || this.actingLeader(party) !== pl.pid || !party.asks || !party.asks.has(pid)) return;
    party.asks.delete(pid);
    if (!o || o.alone) return;
    if (party.keys.size >= SERVER_LIMITS.partyMax) return this.send(pl.conn, { t: 'chat', text: `Your party is full (${SERVER_LIMITS.partyMax}).` });
    if (o.party) this.partyLeave(o, true);
    party.keys.add(o.key);
    party.names.set(o.key, o.name);
    if (!party.ids.has(o.key)) party.ids.set(o.key, party.nextMid++);
    party.members.add(o.pid);
    this.partyOfKey.set(o.key, party.id);
    o.party = party.id;
    for (const m of party.members) this.send(this.players.get(m).conn, { t: 'chat', text: m === o.pid ? `You joined ${pl.name}'s party.` : `${o.name} joined the party.` });
    this.rosterDirty = true;
  }

  partyRefuse(pl, pid) {
    const party = this.partyOf(pl);
    if (!party || this.actingLeader(party) !== pl.pid || !party.asks || !party.asks.delete(pid)) return;
    const o = this.players.get(pid);
    if (o) this.send(o.conn, { t: 'chat', text: `${pl.name} said no to your request to join.` });
    this.rosterDirty = true;
  }

  /** (1.12.10) The leader removes someone (online or not), by their place in the party. */
  partyKick(pl, mid) {
    const party = this.partyOf(pl);
    if (!party || this.actingLeader(party) !== pl.pid) return;
    const key = [...party.ids].find(([, n]) => n === mid)?.[0];
    if (!key || key === pl.key) return;
    const gone = [...this.players.values()].find((o) => o.key === key);
    this.partyDrop(party, key, 'was removed from the party');
    if (gone) this.send(gone.conn, { t: 'chat', text: 'You were removed from the party.' });
  }

  /** (1.12.10) The leader hands the lead to someone else. */
  partyLead(pl, mid) {
    const party = this.partyOf(pl);
    if (!party || this.actingLeader(party) !== pl.pid) return;
    const key = [...party.ids].find(([, n]) => n === mid)?.[0];
    if (!key || key === party.leaderKey) return;
    party.leaderKey = key;
    const o = [...this.players.values()].find((x) => x.key === key);
    party.leader = o && party.members.has(o.pid) ? o.pid : 0;
    for (const m of party.members) this.send(this.players.get(m).conn, { t: 'chat', text: `${party.names.get(key)} leads the party now.` });
    this.rosterDirty = true;
  }

  /** Travel to where a party member is (their map, if this hero has been there), into their copy. */
  joinMember(pl, pid) {
    const o = this.players.get(pid);
    if (!o || !pl.party || o.party !== pl.party || !o.copy || o.copy === pl.copy) return;
    const to = mapOf(o.copy.world);
    if (to === KEEP.map) {
      // (0.82.2) a friend's Wishkeep: into their copy of it, as a visitor (they keep it; you may fight its nights)
      return this.moves.push({ pid: pl.pid, copy: pl.copy, to, from: mapOf(pl.copy.world), extra: { joinKey: o.copy.key } });
    }
    if (to === 'delve') return this.send(pl.conn, { t: 'chat', text: `${o.name} is in a delve: it cannot be joined part-way.` });
    pl.copy.world.as(pl.copy.world.heroByPid(pl.pid), () => pl.copy.world.command({ type: 'travel', to, pid: pl.pid, friend: true })); // (1.92) to a party member: anywhere they are, not only a town
  }

  /** (1.21) A player's rank: their account's best board score, its class, and their score on the class they play. */
  rankFor(o, cls) {
    if (!o.accountId || !this.accounts || !this.accounts.rankOf) return { ess: 0, cls: '', here: 0 };
    const r = this.accounts.rankOf(o.accountId, cls);
    return r ? { ess: r.ess, cls: r.cls, here: r.here } : { ess: 0, cls: '', here: 0 };
  }
  /** (1.21) Where a player stands on their class's board: { place, of, above: { name, ess } } (or null if not on it). */
  /** (1.21.3) Your place on every class's board you are on: { cls: { place, of, ess, best, boss, above } }. */
  nmPlacesFor(o) {
    const out = {};
    for (const cls of Object.keys(this.nmAll || {})) { const r = this.nmPlaceFor(o, cls); if (r) out[cls] = r; }
    return out;
  }
  nmPlaceFor(o, cls) {
    const list = (this.nmAll || {})[cls];
    if (!o.accountId || !list) return null;
    const i = list.findIndex((r) => r.id === o.accountId);
    return i < 0 ? null : { place: i + 1, of: list.length, ess: list[i].ess, boss: list[i].boss, best: list[i].best, above: i > 0 ? { name: list[i - 1].name, ess: list[i - 1].ess } : null }; // (1.21.2) and your own row
  }

  roster() {
    // (1.9.9) the server's Breach leaderboard (from every account, not just who is on), at most once a minute
    if (this.accounts && this.accounts.breachTop && (!this.breachTopAt || this.ticks - this.breachTopAt > 1200)) {
      this.breachTopAt = this.ticks;
      try {
        this.breachTopList = this.accounts.breachTop(10);
        this.breachWeekList = this.accounts.breachWeekTop ? this.accounts.breachWeekTop(huntWeek(Date.now()), 10) : []; // (1.9.17)
        this.gauntletList = this.accounts.gauntletTop ? this.accounts.gauntletTop(huntWeek(Date.now()), 10) : null; // (2.16.0) the Echo Gauntlet's week
        this.featList = this.accounts.featTop ? this.accounts.featTop(monthOf(Date.now()), 10) : null; // (2.64.0) the Feat of the Month
        // (2.20.0) the World Boss's pool: on the roster for the Ring's window, and on every copy of the world so a hero's
        // claim of the felled chest is judged against everyone's points (sim/worldboss.js wbClaim reads world.wbShared)
        this.wbPool = this.accounts.worldPool ? this.accounts.worldPool(huntWeek(Date.now()), WORLD.goalPer) : null;
        if (this.wbPool) for (const c of this.copies.values()) c.world.wbShared = { week: this.wbPool.week, total: this.wbPool.total, goal: this.wbPool.goal, heroes: this.wbPool.heroes };
      } catch {
        this.breachTopList = [];
      }
    }
    // (1.9.35) the Nightmare boards, one a class; their top three are its Champions
    if (this.accounts && this.accounts.nmTops && (!this.nmTopAt || this.ticks - this.nmTopAt > 1200)) {
      this.nmTopAt = this.ticks;
      try {
        this.nmAll = this.accounts.nmTops(100000); // (1.21) everyone, bots too: for each player's place and who is just above
        this.nmTopList = Object.fromEntries(Object.entries(this.nmAll).map(([c, l]) => [c, l.slice(0, 10)]));
      } catch {
        this.nmTopList = {};
        this.nmAll = {};
      }
    }
    const nmFull = this.nmTopList || {};
    const champOf = new Map(); // `${accountId}:${cls}` -> place (1..3)
    const nmTop = {};
    for (const [cls, list] of Object.entries(nmFull)) {
      list.slice(0, NM_CHAMPIONS).forEach((r, i) => champOf.set(`${r.id}:${cls}`, i + 1));
      nmTop[cls] = list.map(({ id, ...r }) => r); // (account ids stay on the server; nor is anything said of a bot)
    }
    const breachTop = this.breachTopList || [];
    const breachWeek = this.breachWeekList || [];
    const players = [...this.players.values()].filter((o) => !o.alone).map((o) => {
      const w = o.copy && o.copy.world;
      const h = w && w.heroByPid(o.pid);
      const p = h && (h === w.cur ? w.player : h.player);
      const haven = o.copy && o.copy.key.startsWith('town#') ? Number(o.copy.key.slice(5)) : 0;
      const cls = h ? (h === w.cur ? w.cls : h.cls) : '';
      return { pid: o.pid, name: o.name, champ: (o.accountId && champOf.get(`${o.accountId}:${cls}`)) || 0, cls, level: p ? p.level + (p.level >= 100 ? p.beyond || 0 : 0) : 0, map: mapOf(w), haven, ch: (o.copy && this.channelOf(o.copy.key)) || undefined, lfg: this.lfgOf(o) || undefined, party: o.party || 0, title: (p && titleOf(p)) || o.title || '', breach: (p && p.breach && p.breach.best) || 0, rank: this.rankFor(o, cls), trail: (p && p.rankTrail && !p.plain) || undefined }; // (1.21) rank: { ess, cls, here }
    });
    for (const o of this.players.values()) {
      const party = o.party && this.parties.get(o.party);
      if (o.alone) {
        // (0.57.1) someone playing alone sees only themselves
        const w = o.copy && o.copy.world, h = w && w.heroByPid(o.pid), p = h && (h === w.cur ? w.player : h.player);
        const cls = h ? (h === w.cur ? w.cls : h.cls) : '';
        this.send(o.conn, { t: 'roster', world: this.name, alone: true, nmTop, nmMe: this.nmPlaceFor(o, cls), nmMine: this.nmPlacesFor(o), players: [{ pid: o.pid, name: o.name, champ: (o.accountId && champOf.get(`${o.accountId}:${cls}`)) || 0, cls, level: p ? p.level + (p.level >= 100 ? p.beyond || 0 : 0) : 0, map: mapOf(w), haven: 0, party: 0, rank: this.rankFor(o, cls), trail: (p && p.rankTrail && !p.plain) || undefined }], party: null, invites: [] });
        continue;
      }
      // (1.12.10) the party's whole list, offline members too (by their place in it: no account ids leave the server)
      const everyone = party ? [...party.keys].map((k) => {
        const on = [...party.members].find((m) => this.players.get(m).key === k) || 0;
        return { mid: party.ids.get(k), name: party.names.get(k) || '?', pid: on, lead: k === party.leaderKey, me: k === o.key };
      }) : null;
      const meNow = players.find((x) => x.pid === o.pid);
      this.send(o.conn, { t: 'roster', world: this.name, players, breachTop, breachWeek, gauntlet: this.gauntletList || null, feat: this.featList || null, wb: this.wbPool || null, nmTop, nmMe: this.nmPlaceFor(o, meNow ? meNow.cls : ''), nmMine: this.nmPlacesFor(o), party: party ? { id: party.id, leader: this.actingLeader(party), sub: party.members.has(party.leader) ? 0 : this.actingLeader(party), members: [...party.members], everyone, asks: this.actingLeader(party) === o.pid && party.asks ? [...party.asks] : [] } : null, invites: [...o.invites] });
    }
  }

  // -------------------------------------------------------------------------
  // The clock
  // -------------------------------------------------------------------------
  /** One step of every copy (call 60 times a second). */
  tick() {
    this.ticks++;
    if (this.ticks % 36000 === 0) this.partySweep(); // (1.12.10) every ten minutes
    if (this.ticks % 3600 === 0) { this.auction.expire(); this.auctionBots(); } // (2.5.3) every minute: what did not sell goes back to its seller's box; the test sellers restock
    for (const copy of [...this.copies.values()]) {
      const w = copy.world;
      if (w.shared) for (const h of w.heroes) { const o = this.players.get(h.pid); h.band = o && o.party ? 'p' + o.party : null; } // (1.87) who is whose party
      w.step(CONFIG.TICK);
      const events = w.events;
      w.events = [];
      if (w.shared && this.channelOf(copy.key)) for (const ev of events) if (ev.type === 'wyrmComing' || ev.type === 'breachStart') this.worldEvent(copy, ev); // (1.87)
      for (const h of w.heroes) {
        const pl = this.players.get(h.pid);
        if (!pl) continue;
        for (const ev of events) {
          if (ev.type === 'eternalDrop' && ev.slot && ev.hero === h.pid && !pl.alone) {
            // (0.73.1) an Eternal piece: told to the whole server
            this.announceAll(`${pl.name} has ${ev.forged ? 'forged' : 'found'} ${ev.name}, an Eternal piece!`, h.pid);
          }
          if (ev.type === 'wishstruck' && ev.hero === h.pid && !pl.alone) {
            // (1.32) the long shot: told to the whole server
            this.announceAll(`${pl.name} is Wishstruck: ${ev.name} fell from ${ev.from || 'an enemy'}!`, h.pid);
          }
          if (ev.type === 'nightmareEssence' && ev.hero === h.pid && pl.accountId && this.accounts && this.accounts.nmRecord) {
            // (1.9.35) the Nightmare board, from the server's own fight
            if (this.accounts.nmRecord(pl.accountId, ev.cls || h.cls, ev.n * BOARD_SCORE, ev.name)) { // (level 200) as a score
              this.nmTopAt = 0;
              this.rosterDirty = true;
            }
          }
          if (pl.log) {
            // (1.86) the playtest log: where they went, what felled them, what they finished
            if (ev.type === 'mapChange' && pl.log.maps.size < 40) pl.log.maps.add(w.map.id);
            else if (ev.type === 'playerDeath' && ev.hero === h.pid) { const f = String(ev.foe || 'unknown').slice(0, 40); pl.log.deaths[f] = (pl.log.deaths[f] || 0) + 1; }
            else if (ev.type === 'quest' && ev.what === 'claimed' && ev.hero === h.pid && pl.log.quests.length < 40) pl.log.quests.push(ev.id);
            else if (ev.type === 'death' && ev.boss && pl.log.bosses.length < 40) pl.log.bosses.push(ev.enemyType);
          }
          if (ev.type === 'mapChange' || !eventFor(ev, h.pid)) continue;
          // a hero coming or going in Haven is someone passing through, not a party member
          if ((ev.type === 'partyJoin' || ev.type === 'partyLeave') && this.isHaven(copy.key)) continue;
          if ((ev.type === 'partyJoin' || ev.type === 'partyLeave') && this.channelOf(copy.key)) {
            // (1.87) a shared road: someone of your party is a party member arriving; anyone else, a stranger met on the road
            const o = this.players.get(ev.pid);
            if (!(o && pl.party && o.party === pl.party)) {
              const h2 = ev.type === 'partyJoin' && ev.pid !== h.pid ? w.heroByPid(ev.pid) : null;
              if (h2 && !pl.alone) {
                const p2 = h2 === w.cur ? w.player : h2.player;
                pl.pending.push({ type: 'strangerHere', pid: ev.pid, name: ev.name, cls: h2 === w.cur ? w.cls : h2.cls, level: p2 ? p2.level : 0 });
              }
              continue;
            }
          }
          pl.pending.push(ev);
          // (0.55.2) reborn (or taken her place): the new life wakes in Haven, in a fresh hero
          if (ev.type === 'reborn' && ev.save && ev.hero === h.pid) this.reborn.push({ pid: h.pid, copy, save: ev.save });
        }
      }
    }
    for (const r of this.reborn.splice(0)) {
      const pl = this.players.get(r.pid);
      if (!pl || pl.copy !== r.copy) continue;
      const w = r.copy.world;
      const h = w.heroByPid(r.pid);
      if (!h) continue;
      const keep = w.as(h, (p) => ({ name: h.name, cls: w.cls, parry: w.parryPreset, autoAttack: p.autoAttack !== false, gold: p.gold, tickets: p.tickets, keep: p.keep, shop: p.shop }));
      pl.acctRebirths = (pl.acctRebirths || 0) + 1; // every hero on that player's account grows from it, as in single player
      this.removeFrom(r.copy, r.pid);
      this.place(pl, 'town', null, null, { ...keep, save: Object.assign({}, r.save, { acctRebirths: pl.acctRebirths }) });
      pl.savedKey = '';
    }
    // Heroes who left a copy this step (a portal, the Waygate, a rift...) arrive in their new one.
    const moves = this.moves;
    this.moves = [];
    const seen = new Set();
    for (const mv of moves) {
      const pl = this.players.get(mv.pid);
      if (!pl || seen.has(mv.pid) || pl.copy !== mv.copy) continue;
      seen.add(mv.pid);
      this.move(pl, mv.to, mv.from, mv.extra);
    }
    // (0.82.2) a keep whose owner has gone: its visitors go back to Haven
    for (const [key, copy] of this.copies) {
      if (!key.startsWith(KEEP.map + ':')) continue;
      const owner = Number(key.split(':')[1]);
      if (copy.world.heroByPid(owner) || !copy.world.heroes.length) continue;
      for (const h of copy.world.heroes.slice()) {
        const pl = this.players.get(h.pid);
        if (!pl || pl.copy !== copy) continue;
        this.send(pl.conn, { t: 'chat', text: 'The keep\'s keeper has gone: you walk back to Haven.' });
        this.move(pl, 'town', KEEP.map, null);
      }
    }
    // (0.55.1) Updates every step while few are on (the server is close by, so this is what makes
    // a click feel immediate), every second step up to 16 players, then every third.
    // (2.20.2) ...and less often than that when the server is running out of time, however few are on. Measured on
    // the real server (22 December 2026): making the updates is more than half of a step, and with 8 players at 60
    // updates a second a step took 19.8 ms of the 16.7 it has, so the whole world ran slow. Thirty or twenty updates a
    // second (what a fuller server sends anyway) is far better than a world in slow motion. It steps down when the
    // average passes RATE.up, and back up only when it is well under (RATE.down), so it does not flutter.
    const ms = this.stepMs();
    if (this.rateBy < 3 && ms > RATE.up[this.rateBy - 1]) this.rateBy++;
    else if (this.rateBy > 1 && ms < RATE.down[this.rateBy - 2]) this.rateBy--;
    const every = Math.max(this.rateBy, this.players.size <= 8 ? 1 : this.players.size <= 16 ? 2 : 3);
    this.updatesNow = Math.round(60 / every);
    if (this.ticks % every === 0) {
      for (const pl of this.players.values()) {
        if (!pl.copy) continue;
        if (this.congested(pl.conn)) {
          if (pl.pending.length > 400) pl.pending.splice(0, pl.pending.length - 400);
          continue;
        }
        const snap = makeSnapshot(pl.copy.world, pl.pid, pl.memo);
        if (!snap) continue;
        if (pl.pending.length > 400) pl.pending.splice(0, pl.pending.length - 400);
        snap.ev = compactEvents(pl.pending);
        pl.pending = [];
        this.send(pl.conn, snap);
      }
    }
    if (this.ticks % FIELD.echoEvery === 0) this.sendEchoes(); // (1.87)
    if (this.ticks % 300 === 0) for (const pl of this.players.values()) this.sendSave(pl);
    if (this.rosterDirty || this.ticks % 600 === 0) {
      this.rosterDirty = false;
      this.roster();
    }
  }

  /**
   * (15 Dec) The Name Change Token used at the Registrar: the server checks no other character has the name, then the
   * hero takes it (sim/world.js renameHero) and the save is kept at once. Answers renamed or renameNo.
   */
  /**
   * (2.6.1) Expeditions (net/expedition.js): the account's camp, by the server's clock. Its strength is the account's
   * heroes' levels (each character's, as Fellowship reads them); what is bought goes to the hero who buys it. The hero is
   * written before the camp, so a crash in between can only ever give twice, never take.
   */
  expeditionOp(pl, msg) {
    const reply = (o) => this.send(pl.conn, { t: 'expedition', op: msg.op, ...o });
    const w = pl.copy && pl.copy.world, h = w && w.heroByPid(pl.pid);
    if (!h || w.trial) return reply({ ok: false, reason: 'Not here.' });
    if (this.requireAccount && !pl.accountId) return reply({ ok: false, reason: 'Sign in for Expeditions.' });
    const acct = pl.accountId || `local:${pl.name}`;
    // every character on the account at its saved level, this one at its level now
    const me = w.as(h, (p) => p.level || 1), byKey = {};
    if (this.accounts && pl.accountId) { const chars = this.accounts.charsOf(pl.accountId) || {}; for (const k in chars) if (chars[k]) byKey[k] = chars[k].level || 1; }
    byKey[pl.charKey || '_me'] = me;
    const levels = Object.values(byKey);
    if (Math.max(me, ...levels) < EXP.EXPEDITION.from) return reply({ ok: false, locked: true, reason: `Expeditions open when a hero on your account reaches level ${EXP.EXPEDITION.from}.` });
    const now = Date.now(), D = this.expeditions.data;
    const S = D[acct] || (D[acct] = EXP.fresh(now));
    const saveHero = () => { this.sendSave(pl, true); if (this.accounts && this.accounts.flush) this.accounts.flush(); };
    if (msg.op === 'collect') { const n = EXP.collect(S, now, levels); this.expeditions.changed(); w.as(h, () => w.questEvent('expedition', {})); return reply({ ok: true, got: n, view: EXP.view(S, now, levels) }); } // (2.6.2) Out on Expedition
    if (msg.op === 'upgrade') { const r = EXP.upgrade(S); if (r.no) return reply({ ok: false, reason: r.no, view: EXP.view(S, now, levels) }); this.expeditions.changed(); return reply({ ok: true, lvl: r.lvl, view: EXP.view(S, now, levels) }); }
    if (msg.op === 'buy') {
      const it = EXP.buy(S, String(msg.id || ''), now);
      if (it.no) return reply({ ok: false, reason: it.no, view: EXP.view(S, now, levels) });
      w.as(h, () => EXP.giveTo(w, it.give));
      saveHero();
      this.expeditions.changed();
      return reply({ ok: true, bought: it.id, view: EXP.view(S, now, levels) });
    }
    return reply({ ok: true, view: EXP.view(S, now, levels) });
  }

  /**
   * (2.5.3) The Auction House (net/auction.js). The goods come off the hero here and go onto the hero here; the store
   * only holds them. Writes are ordered so a crash in between can only ever leave a copy, never lose anything: a listing
   * is written before the hero who listed it, a hero who collects is written before the box is.
   */
  auctionOp(pl, msg) {
    const reply = (o) => this.send(pl.conn, { t: 'auction', op: msg.op, ...o });
    const read = msg.op === 'browse' || msg.op === 'mine', gap = read ? 40 : 250; // (reads may come in pairs; a change waits its turn)
    const atKey = read ? `auctionAt_${msg.op}` : 'auctionAt';
    if (Date.now() - (pl[atKey] || 0) < gap) return reply({ ok: false, reason: 'One moment...' });
    pl[atKey] = Date.now();
    const w = pl.copy && pl.copy.world, h = w && w.heroByPid(pl.pid);
    if (!h || w.trial) return reply({ ok: false, reason: 'Not here.' });
    if (!w.map || !TOWN_IDS.includes(w.map.id)) return reply({ ok: false, reason: 'The Auction House opens in any town.' }); // (2.5.3) from the HUD, in a town
    if (this.requireAccount && !pl.accountId) return reply({ ok: false, reason: 'Sign in to use the Auction House.' });
    const acct = pl.accountId || `local:${pl.name}`;
    const A = this.auction;
    const saveHero = () => { this.sendSave(pl, true); if (this.accounts && this.accounts.flush) this.accounts.flush(); };
    const boxView = () => { const B = A.boxes.get(acct); return B ? { gold: B.gold, items: B.items.map((it) => ({ name: it.name, rarity: it.rarity, plus: it.plus || 0, level: it.ilvl || it.level || 1 })), cubes: B.cubes, notes: B.notes.slice(-10) } : { gold: 0, items: [], cubes: {}, notes: [] }; };
    const mine = () => A.mine(acct);
    const f = (msg.f && typeof msg.f === 'object') ? msg.f : {};
    switch (msg.op) {
      case 'browse':
        return reply({ ok: true, list: A.browse({ kind: f.kind, slot: f.slot, cls: f.cls, minLevel: Number(f.minLevel) || 0, maxLevel: Number(f.maxLevel) || 0, q: f.q, sort: f.sort }) });
      case 'mine':
        return reply({ ok: true, mine: mine(), box: boxView() });
      case 'sell': {
        const price = Math.floor(Number(msg.price) || 0), hours = Math.floor(Number(msg.hours) || 0);
        let goods = null, undo = null;
        const why = w.as(h, (p) => {
          if (msg.from === 'bag') {
            const i = Math.floor(Number(msg.idx)), it = p.bag[i];
            if (!it || itemSig(it) !== String(msg.sig || '')) return 'That piece is not in your bag any more.';
            if (it.eternal) return 'Eternal pieces cannot be sold.';
            const no = AuctionStore.refuse({ kind: 'gear', item: it }, price, hours);
            if (no) return no;
            p.bag.splice(i, 1);
            goods = { kind: 'gear', item: it };
            undo = () => p.bag.splice(Math.min(i, p.bag.length), 0, it);
          } else if (msg.from === 'cube') {
            const key = String(msg.key || ''), n = Math.floor(Number(msg.n) || 0);
            // (2.6.2) Ko Ko: "The immortal fragments are fine, you can even let players sell it on the auction": sold as cubes are
            if (!CUBE_IDS.includes(key) && key !== 'fragment') return 'That cannot be sold here.';
            const have = key === 'wishglass' ? p.wishglass || 0 : key === 'fragment' ? (p.misc && p.misc.fragment) || 0 : (p.cubes && p.cubes[key]) || 0;
            if (!(n >= 1) || n > have) return `You have ${have}.`;
            const no = AuctionStore.refuse({ kind: 'cube', key, n }, price, hours);
            if (no) return no;
            if (key === 'wishglass') p.wishglass -= n; else if (key === 'fragment') p.misc.fragment -= n; else p.cubes[key] -= n;
            goods = { kind: 'cube', key, n };
            undo = () => { if (key === 'wishglass') p.wishglass += n; else if (key === 'fragment') p.misc.fragment += n; else p.cubes[key] += n; };
          } else return 'Choose something to sell.';
          return null;
        });
        if (why) return reply({ ok: false, reason: why });
        const L = A.list({ acct, char: pl.charKey, name: pl.name }, goods, price, hours);
        if (L.no) { w.as(h, () => undo()); return reply({ ok: false, reason: L.no }); }
        saveHero();
        return reply({ ok: true, listed: L, mine: mine(), box: boxView() });
      }
      case 'buy': {
        const gold = w.as(h, (p) => p.gold || 0);
        const r = A.buy(String(msg.id || ''), { acct }, gold);
        if (r.no) return reply({ ok: false, reason: r.no });
        const L = r.L;
        let toBox = false;
        w.as(h, (p) => {
          p.gold -= r.cost;
          if (L.kind === 'gear') {
            if (p.bag.length < w.bagSize(p)) p.bag.push(L.item);
            else { A.boxOf(acct).items.push(L.item); toBox = true; }
          } else if (L.cube.key === 'wishglass') p.wishglass = (p.wishglass || 0) + L.cube.n;
          else if (L.cube.key === 'fragment') { p.misc = p.misc || {}; p.misc.fragment = (p.misc.fragment || 0) + L.cube.n; }
          else { p.cubes = p.cubes || {}; p.cubes[L.cube.key] = (p.cubes[L.cube.key] || 0) + L.cube.n; }
        });
        saveHero();
        if (toBox) A.changed();
        for (const o of this.players.values()) if (o !== pl && (o.accountId || `local:${o.name}`) === L.seller.acct) this.send(o.conn, { t: 'auction', op: 'sold', ok: true, text: `Your ${L.kind === 'cube' ? `${L.cube.n} prism${L.cube.n === 1 ? '' : 's'}` : (L.item && L.item.name) || 'piece'} sold for ${L.price.toLocaleString()} gold. Collect it at the Auction House.` });
        return reply({ ok: true, bought: L, toBox });
      }
      case 'cancel': {
        const r = A.cancel(String(msg.id || ''), acct);
        if (r.no) return reply({ ok: false, reason: r.no });
        return reply({ ok: true, mine: mine(), box: boxView() });
      }
      case 'collect': {
        const room = w.as(h, (p) => Math.max(0, w.bagSize(p) - p.bag.length));
        const got = A.collect(acct, room);
        w.as(h, (p) => {
          p.gold = (p.gold || 0) + got.gold;
          for (const it of got.items) p.bag.push(it);
          for (const [k, n] of Object.entries(got.cubes)) { if (k === 'wishglass') p.wishglass = (p.wishglass || 0) + n; else if (k === 'fragment') { p.misc = p.misc || {}; p.misc.fragment = (p.misc.fragment || 0) + n; } else { p.cubes = p.cubes || {}; p.cubes[k] = (p.cubes[k] || 0) + n; } }
        });
        saveHero(); // the hero first...
        A.changed(); // ...then the box
        return reply({ ok: true, got: { gold: got.gold, items: got.items.length, cubes: got.cubes }, mine: mine(), box: boxView() });
      }
    }
    return reply({ ok: false, reason: 'What was that?' });
  }

  /**
   * (2.5.3) The test sellers (Ko Ko: "place some auction items placed by bot accounts just for testing purposes"): keep
   * about CONFIG.AUCTION.bots listings up from accounts 'bot:auction1'... named "(test)", gear of every class and level
   * band (Rare to Ancient, now and then upgraded) and cubes, at plain prices. Their boxes are emptied (no one collects).
   */
  auctionBots(now = Date.now()) {
    const want = (CONFIG.AUCTION && CONFIG.AUCTION.bots) || 0, A = this.auction;
    for (const k of [...A.boxes.keys()]) if (k.startsWith('bot:')) A.boxes.delete(k);
    let have = [...A.listings.values()].filter((L) => L.bot).length;
    if (have >= want) return 0;
    const NAMES = ['Tinker', 'Marigold', 'Pell', 'Juniper', 'Oakley', 'Wren-in-training', 'Hollis', 'Sable'];
    let seed = (this.seed ^ (A.nextId * 2654435761)) >>> 0;
    const rng = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
    const classes = Object.keys(CLASSES), cubes = CUBE_IDS.filter((k) => k !== 'aeon');
    let made = 0;
    for (let guard = 0; have < want && guard < want * 3; guard++) {
      const b = (A.nextId % NAMES.length), seller = { acct: `bot:auction${b + 1}`, char: 'bot', name: `${NAMES[b]} (test)` };
      if (A.mine(seller.acct).length >= CONFIG.AUCTION.perAccount) continue;
      let goods, price;
      if (rng() < 0.25) {
        const key = cubes[Math.floor(rng() * cubes.length)], n = 1 + Math.floor(rng() * 3);
        goods = { kind: 'cube', key, n };
        price = n * ({ prism: 15000, wishglass: 60000, starlit: 150000 }[key] || 40000);
      } else {
        const lv = [10, 25, 40, 60, 80, 100, 120, 140][Math.floor(rng() * 8)], cls = classes[Math.floor(rng() * classes.length)];
        const item = rollAuctionItem(rng, lv, { weights: [0, 0, 5, 4, 2, 1, 0, 0], slot: ITEM_SLOTS[Math.floor(rng() * ITEM_SLOTS.length)], cls });
        if (!item || item.eternal) continue;
        if (rng() < 0.4) item.plus = 1 + Math.floor(rng() * Math.min(10, 2 + lv / 12));
        goods = { kind: 'gear', item };
        price = Math.round((lv * lv * 6 + 500) * (1 + (item.rarity || 0)) * (1 + (item.plus || 0) * 0.15) / 100) * 100;
      }
      const L = A.list(seller, goods, price, CONFIG.AUCTION.hours[CONFIG.AUCTION.hours.length - 1], now);
      if (L.no) continue;
      L.bot = true;
      have++; made++;
    }
    if (made) A.changed();
    return made;
  }

  rename(pl, name) {
    const no = (reason) => this.send(pl.conn, { t: 'renameNo', reason });
    if (!pl.accountId || !this.accounts || !this.accounts.nameFree) return no('Sign in to choose a name.');
    if (Date.now() - (pl.renameAt || 0) < 2000) return no('One moment...');
    pl.renameAt = Date.now();
    const w = pl.copy && pl.copy.world, h = w && w.heroByPid(pl.pid);
    if (!h) return no('Try again in Haven.');
    const r = this.accounts.nameFree(name, pl.accountId, pl.charKey);
    if (!r.ok) return no(r.reason);
    const done = w.as(h, () => w.renameHero(r.name));
    if (!done) return no('This hero has no Name Change Token.');
    this.accounts.claimName(pl.accountId, pl.charKey, r.name);
    pl.name = r.name;
    if (this.accounts.setHeroName) this.accounts.setHeroName(pl.accountId, r.name);
    this.sendSave(pl, true);
    this.send(pl.conn, { t: 'renamed', name: r.name });
  }

  /** Send a hero's save to their own browser (only when something in it changed). */
  sendSave(pl, force = false) {
    if (!pl.copy) return;
    const w = pl.copy.world;
    const h = w.heroByPid(pl.pid);
    if (!h) return;
    const out = w.as(h, (p) => ({ save: w.toSave(), gold: p.gold, tickets: p.tickets, keep: p.keep || null, shop: p.shop ? cleanShop(p.shop) : null, stash: p.stash ? cleanStash(p.stash) : null }));
    const key = JSON.stringify(out);
    if (!force && key === pl.savedKey) return;
    pl.savedKey = key;
    if (pl.accountId && this.accounts) {
      // (0.57) kept on the server: this is the copy that counts
      this.accounts.putChar(pl.accountId, keyOk(out.save.key) ? out.save.key : out.save.cls, out.save); // (15 Dec) under its character's key
      // (2.20.0) the Rankings: this hero's level and Combat Power as the world sees them now (the power at most once a minute)
      if (this.accounts.ladderNote) {
        if (!pl.cpAt || this.ticks - pl.cpAt > 3600 || pl.cpFor !== out.save.key) { pl.cpAt = this.ticks; pl.cpFor = out.save.key; try { pl.cpNow = w.as(h, () => steadyRatings(w).cp) || 0; } catch { pl.cpNow = pl.cpNow || 0; } }
        const at = w.as(h, (p) => ({ spec: p.spec || '', level: (p.level || 1) + (p.level >= 100 ? p.beyond || 0 : 0) }));
        // (2.21.0) and what the other boards rank by: the deepest Spirit Realm depth cleared (and its best time), the
        // strongest Boss Hall boss beaten (and its best time)
        const sp = out.save.floors /* (2.107.0: the floors; it was the halls' depths) */, top = sp && sp.top > 0 ? sp.top : 0, bt = bossTop(out.save.bossBest);
        this.accounts.ladderNote(pl.accountId, keyOk(out.save.key) ? out.save.key : out.save.cls, { name: pl.name, cls: out.save.cls, spec: at.spec, level: at.level, cp: pl.cpNow, realm: top ? [top, (sp.best && sp.best[top]) || 0] : null, boss: bt ? [bt.rank, bt.secs, bt.id, bt.hard ? 1 : 0] : null });
      }
      this.accounts.setWallet(pl.accountId, { gold: out.gold, tickets: out.tickets, rebirths: pl.acctRebirths });
      if (out.keep && this.accounts.setKeep) this.accounts.setKeep(pl.accountId, out.keep); // (0.80)
      if (out.shop && this.accounts.setShop) this.accounts.setShop(pl.accountId, out.shop); // (1.46)
      if (out.stash && this.accounts.setStash) this.accounts.setStash(pl.accountId, out.stash); // (gear rework, stage 4)
    }
    this.send(pl.conn, { t: 'save', ...out, online: !!pl.accountId });
  }
}

/** (2.5.3) A piece as the Auction House knows it from the bag: enough to be sure the slot still holds the same one. */
export const itemSig = (it) => (it ? `${it.id || ''}|${it.name || ''}|${it.ilvl || it.level || 1}|${it.rarity || 0}|${it.plus || 0}|${it.slot || ''}` : '');
