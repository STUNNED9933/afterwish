// The Afterwish server world (0.55): run with `node server.mjs` on a small server (see README,
// "Server world"). It runs the same rules as the game (src/sim) for everyone connected, 60 steps a
// second, and talks to browsers over WebSocket. All the game logic is in src/net/shards.js.
//
// Settings (environment variables):
//   AFTERWISH_PASSCODE  what friends type to get in. Without one, nobody can join.
//   PORT                where it listens (default 8787). Put HTTPS in front (Caddy, or Cloudflare's proxy).
//   ALLOWED_ORIGINS     pages allowed to connect (default: the game's site and localhost)
//   WORLD_NAME          shown to players (default "Haven")
//   MAX_PLAYERS         players on this server at once (default 24; see docs/ops/server-runbook.md)
//   BUSY_MS             the average step time (ms) past which nobody new is let in (default 14; 0: never)
//   BUSY_MIN            and only with at least this many players on (default 4)
//   HAVEN_MAX           players in one copy of Haven before another opens (default 16)
// Accounts and online characters (0.57; see docs/ops/server-runbook.md, "Sign-in"):
//   GOOGLE_CLIENT_ID    the Google sign-in client id (public). With it (or Discord), accounts are on.
//   DISCORD_CLIENT_ID, DISCORD_CLIENT_SECRET   the Discord app (the secret stays in this file only)
//   PUBLIC_URL          this server's https address, for Discord's redirect (https://play.stunnedgames.net)
//   ACCOUNTS            'required' (default once sign-in is set up: only online characters may join)
//                       or 'optional' (signed-in players get online characters, others bring their own)
//   STATE_DIRECTORY     where accounts are kept (systemd sets it: /var/lib/afterwish); DATA_DIR otherwise
// The playtest (1.86):
//   PLAYTEST            'on' (default) makes every hero that joins a Playtester (a title, kept for good); 'off' stops it
//   IMPORT              'on' lets a signed-in player bring their browser's characters over once (off by default since
//                       1.86: online characters start fresh, so everything on the server was earned on it)
//   FEEDBACK_FILES      'off' stops pictures and clips being sent with feedback (on by default; game-server/uploads.mjs)
//   FEEDBACK_MAX_MB     how much room they may take in <state>/feedback-files (default 1500; the oldest go first)
//   Feedback (the in-game button) and one line per visit go to feedback.jsonl and sessions.jsonl in the state
//   directory. Read them with `node tools/playtest-report.mjs <that directory>` (docs/ops/server-runbook.md).
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { performance } from 'node:perf_hooks';
import { WebSocketServer, WebSocket } from 'ws';
import { ServerWorld, SERVER_LIMITS } from '../src/net/shards.js';
import { CONFIG } from '../src/config.js';
import { NET_VERSION } from '../src/net/sync.js'; // (1.54) reported at /health
import { AccountStore } from './accounts.mjs';
import { AuctionStore } from '../src/net/auction.js'; // (2.5.3)
import { createApi } from './api.mjs';
import { createOops } from './oops.mjs'; // (2.110.2) the game's error reports
import { createUploads } from './uploads.mjs'; // (1.103) pictures and clips with feedback
import { LandRoom } from '../src/lacuna/room.js'; // (0.99.12) Lacuna's test land, at /lacuna
import { linkFrom } from '../src/lacuna/sim.js';

const PORT = Number(process.env.PORT) || 8787;
// (2.18.1) What the daily off-site copy last reported (game-server/deploy/offsite.sh writes offsite.json beside the
// accounts): shown on /health so the owner can see from a phone that copies still leave this server. Absent until the
// copy is set up. Read at most once a minute.
let offsiteAt = 0, offsiteSeen;
function offsiteState() {
  if (Date.now() - offsiteAt < 60000) return offsiteSeen;
  offsiteAt = Date.now();
  try {
    const o = JSON.parse(fs.readFileSync(path.join(STATE_DIR, 'offsite.json'), 'utf8'));
    offsiteSeen = { ok: o.ok === true, hours: o.lastOk > 0 ? Math.round((Date.now() - o.lastOk) / 36e5) : null, copies: Number(o.copies) || 0 };
  } catch { offsiteSeen = undefined; }
  return offsiteSeen;
}
const PASSCODE = process.env.AFTERWISH_PASSCODE || '';
// (2.18.0) AFTERWISH_PUBLIC=1: open to everyone who signs in, no passcode asked (only with accounts required: a
// suspension has to mean something). AFTERWISH_ADMINS: the account ids that may moderate from the chat, comma-separated
// (type /myid in the chat to read yours). docs/ops/server-runbook.md, section 4, says what to do before turning it on.
const PUBLIC = process.env.AFTERWISH_PUBLIC === '1';
const ADMINS = (process.env.AFTERWISH_ADMINS || '').split(',').map((x) => x.trim()).filter(Boolean);
const ORIGINS = (process.env.ALLOWED_ORIGINS || 'https://afterwish.stunnedgames.net,http://localhost,http://127.0.0.1,null').split(',').map((s) => s.trim()).concat('afterwish://local'); // (2.6.8) and always the desktop app
const PER_IP = 4; // connections from one address
const HELLO_WITHIN = 10000; // ms to say hello before being dropped
const BURST = 240, REFILL = 90; // messages: a burst, then this many a second (moves while holding the button are ~10)
const BACKLOG = 256 * 1024; // bytes waiting to go out before a connection counts as backed up

// Accounts (0.57): on once a way to sign in is set up.
const AUTH = { googleId: process.env.GOOGLE_CLIENT_ID || '', discordId: process.env.DISCORD_CLIENT_ID || '', discordSecret: process.env.DISCORD_CLIENT_SECRET || '', publicUrl: process.env.PUBLIC_URL || (process.env.STATE_DIRECTORY ? 'https://play.stunnedgames.net' : ''), /* (2.6.8) the installed server (systemd gives it STATE_DIRECTORY) is play.stunnedgames.net: Steam's sign-in comes back there */ allowImport: process.env.IMPORT === 'on', steamOpenId: process.env.STEAM_OPENID !== 'off', siteUrl: process.env.SITE_URL || '' }; // (2.6.8) Steam on unless STEAM_OPENID=off // (1.86) allowImport
const accountsOn = !!(AUTH.googleId || (AUTH.discordId && AUTH.discordSecret));
const STATE_DIR = process.env.STATE_DIRECTORY || process.env.DATA_DIR || new URL('./data', import.meta.url).pathname;
const accounts = accountsOn ? new AccountStore(STATE_DIR) : null;
// (2.71.0) bug reports sent before they had numbers: taken in once, so those players can be rewarded too
if (accounts && !accounts.bugs.imported) { try { const f = path.join(STATE_DIR, 'feedback.jsonl'); accounts.bugsImport(fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : ''); } catch (err) { console.error('old bug reports not read', err && err.message); } }
// (1.86) the playtest log: a line a feedback, a line a visit (appended; never read back by the server)
const logTo = (kind, data) => {
  try {
    fs.mkdirSync(STATE_DIR, { recursive: true });
    fs.appendFile(path.join(STATE_DIR, kind === 'feedback' ? 'feedback.jsonl' : kind === 'petals' ? 'petals.jsonl' : 'sessions.jsonl'), JSON.stringify(data) + '\n', () => {});
  } catch (err) {
    console.error('playtest log failed', err && err.message);
  }
};

// (2.5.3) The Auction House: what is up for sale and the sellers' boxes, written whole after every change (a temp file,
// then a rename, so it is never half written). It lives beside the accounts, so the deploy's backup takes it too.
const AUCTION_FILE = path.join(STATE_DIR, 'auction.json');
let auctionData = null;
try { if (fs.existsSync(AUCTION_FILE)) auctionData = JSON.parse(fs.readFileSync(AUCTION_FILE, 'utf8')); } catch (err) { console.error('auction file unreadable: kept aside', err && err.message); try { fs.copyFileSync(AUCTION_FILE, `${AUCTION_FILE}.bad-${Date.now()}`); } catch {} }
const auction = new AuctionStore(auctionData, () => {
  try { fs.mkdirSync(STATE_DIR, { recursive: true }); const tmp = `${AUCTION_FILE}.${process.pid}.tmp`; fs.writeFileSync(tmp, JSON.stringify(auction.save()), { mode: 0o600 }); fs.renameSync(tmp, AUCTION_FILE); } catch (err) { console.error('auction write failed', err && err.message); }
});
// (2.6.1) Expeditions: each account's camp (net/expedition.js), written whole after each change, as the Auction House.
const EXPED_FILE = path.join(STATE_DIR, 'expeditions.json');
const expeditions = { data: {}, changed() { try { fs.mkdirSync(STATE_DIR, { recursive: true }); const tmp = `${EXPED_FILE}.${process.pid}.tmp`; fs.writeFileSync(tmp, JSON.stringify(this.data), { mode: 0o600 }); fs.renameSync(tmp, EXPED_FILE); } catch (err) { console.error('expeditions write failed', err && err.message); } } };
try { if (fs.existsSync(EXPED_FILE)) expeditions.data = JSON.parse(fs.readFileSync(EXPED_FILE, 'utf8')) || {}; } catch (err) { console.error('expeditions file unreadable: kept aside', err && err.message); try { fs.copyFileSync(EXPED_FILE, `${EXPED_FILE}.bad-${Date.now()}`); } catch {} }
let uploads = null; // (1.103) made below, once originOk exists
const world = new ServerWorld({
  accounts,
  auction,
  expeditions,
  requireAccount: accountsOn && process.env.ACCOUNTS !== 'optional',
  trialApi: process.env.TRIAL_API_URL || '', // (0.60) the Weekly Echo boards: rewards for taking part, titles
  name: process.env.WORLD_NAME || 'Haven',
  channels: Number(process.env.CHANNELS) || undefined, // (2.3) how many channels (4 unless set)
  passcode: PASSCODE,
  open: PUBLIC, // (2.18.0)
  admins: ADMINS,
  maxPlayers: Number(process.env.MAX_PLAYERS) || SERVER_LIMITS.players,
  havenMax: Number(process.env.HAVEN_MAX) || SERVER_LIMITS.haven,
  playtest: process.env.PLAYTEST !== 'off', // (1.86)
  onLog: logTo,
  onTicket: (key) => (uploads ? uploads.ticket(key) : null), // (1.103)
  onFiles: (key, ids) => (uploads ? uploads.claim(key, ids) : []),
  send(ws, msg) {
    if (ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify(msg));
  },
  close(ws, reason) {
    setTimeout(() => ws.readyState === WebSocket.OPEN && ws.close(4000, String(reason).slice(0, 100)), 300);
  },
  congested: (ws) => ws.bufferedAmount > BACKLOG,
  busy: () => isBusy(), // (2.20.0) out of time per step: nobody new until there is room
  stepMs: () => stats.stepMs, // (2.20.2) updates go out less often when a step takes long (shards.js RATE)
});

// (0.99.12) Lacuna's test land: one shared land, its own WebSocket address (/lacuna), the same passcode
const land = new LandRoom({
  passcode: PASSCODE,
  // (phase 2) the Dimension Link from a signed-in player's own characters (their Eternal gear, best of each slot)
  linkOf(session) {
    const acct = accounts && accounts.bySession(session);
    return acct ? linkFrom(Object.values(accounts.charsOf(acct.id) || {})) : null;
  },
  // (1.5.14) a signed-in player's name, for one who has not typed one
  nameOf(session) { const acct = accounts && accounts.bySession(session); return acct ? acct.name : null; },
  // (0.99.38) a signed-in player's Lacuna progress (level, talent web, tricks), kept with their account
  progress: {
    get(session) { const acct = accounts && accounts.bySession(session); return acct ? accounts.lacunaOf(acct.id) : null; },
    put(session, data) { const acct = accounts && accounts.bySession(session); if (acct) accounts.setLacuna(acct.id, data); return !!acct; },
  },
  send(ws, msg) {
    if (ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify(msg));
  },
  sendBin(ws, buf) {
    if (ws.readyState === WebSocket.OPEN && ws.bufferedAmount < BACKLOG) ws.send(buf);
  },
  close(ws, reason) {
    setTimeout(() => ws.readyState === WebSocket.OPEN && ws.close(4000, String(reason).slice(0, 100)), 300);
  },
});

accounts?.onSignOut.add(id => {
  for (const [ws,m] of land.byConn) {
    if (accounts.bySession(m.session)?.id !== id) continue;
    land.leave(ws);
    ws.close(4001, 'Signed out on this device.');
  }
});

const perIp = new Map();
// (2.18.0) Whose address a request has. `cf-connecting-ip` is only believed when the server is behind Cloudflare with
// its firewall locked to Cloudflare's addresses (BEHIND_CLOUDFLARE=1, set by deploy/cloudflare-lock.sh): before that,
// anyone could send the header themselves and walk past the per-address limits. Otherwise: what Caddy saw.
const BEHIND_CF = process.env.BEHIND_CLOUDFLARE === '1';
const ipOf = (req) => String((BEHIND_CF && req.headers['cf-connecting-ip']) || req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').split(',')[0].trim();
const originOk = (origin) => !origin || ORIGINS.some((o) => origin === o || (o.startsWith('http://localhost') && origin.startsWith('http://localhost:')) || (o.startsWith('http://127.0.0.1') && origin.startsWith('http://127.0.0.1:')));

// How the world is doing, for a quick look in a browser (no player details).
const stats = { stepMs: 0, worst: 0, started: Date.now() };
// (2.20.0) Busy: the average step past BUSY_MS (of the 16.7 ms a step has), with at least BUSY_MIN players on (a
// hiccup on a quiet server must not shut the door). 0 turns it off.
// (2.20.2) 14, not 9: the server now sends updates less often before it would slow down (shards.js RATE), so the door
// shuts only when even that is not enough; and from 4 players, since the real server passes 9 ms with about four
const BUSY_MS = process.env.BUSY_MS === '0' ? 0 : Number(process.env.BUSY_MS) || 14, BUSY_MIN = Number(process.env.BUSY_MIN) || 4;
function isBusy() { return BUSY_MS > 0 && world.size >= BUSY_MIN && stats.stepMs > BUSY_MS; }
let api = null; // (made below, once originOk exists)
const oops = createOops({ dir: STATE_DIR, originOk, version: JSON.parse(fs.readFileSync(new URL('../package.json', import.meta.url), 'utf8')).version, log: (...a) => console.error(...a) }); setInterval(() => oops.flush(), 60 * 1000).unref(); // (2.110.2)
const httpServer = http.createServer(async (req, res) => {
  if (oops && (await oops.handle(req, res, ipOf(req)))) return; // (2.110.2)
  if (api && (await api(req, res, ipOf(req)))) return;
  if (uploads && (await uploads.handle(req, res))) return; // (1.103) POST /feedback/file
  if (req.url === '/health') {
    const off = offsiteState(); // (2.18.1) the daily off-site copy (deploy/offsite.sh): hours since the last good one
    res.writeHead(200, { 'content-type': 'application/json', 'access-control-allow-origin': '*' });
    res.end(JSON.stringify({ ok: true, name: world.name, open: !!PASSCODE || world.open, public: world.open || undefined, playtest: world.playtest, accounts: accountsOn ? (world.requireAccount ? 'required' : 'optional') : 'off', players: world.size, max: world.maxPlayers, channels: world.channelLoads(), chMax: world.havenMax, /* (2.3) */ lacuna: land.size, copies: world.copies.size, stepMs: +stats.stepMs.toFixed(3), worstMs: +stats.worst.toFixed(1), updates: world.updatesNow || 60, busy: isBusy() || undefined, upMinutes: Math.round((Date.now() - stats.started) / 60000), v: NET_VERSION, startedAt: stats.started, offsite: off })); // (1.54) v, startedAt: so a waiting page can tell a restarted server on the new version from the old one still closing
    return;
  }
  // (2.20.0) the Rankings, for the website: the first 50 heroes by level or Combat Power. Hero names, classes, levels
  // and power only, as any player in the world sees them; read at most twice a minute however often it is asked
  if (req.method === 'GET' && req.url && req.url.startsWith('/ladder') && accounts && accounts.ladderPage) {
    const q = new URL(req.url, 'http://x').searchParams, by = ['cp', 'realm', 'boss'].includes(q.get('by')) ? q.get('by') : 'level', cls = /^[a-z]{0,16}$/.test(q.get('cls') || '') ? q.get('cls') || '' : '';
    const pg = accounts.ladderPage(by, cls, 0, null, 50);
    res.writeHead(200, { 'content-type': 'application/json', 'access-control-allow-origin': '*', 'cache-control': 'public, max-age=30' });
    res.end(JSON.stringify({ world: world.name, by, cls, total: pg.total, rows: pg.rows.map(({ me, ...r }) => r) }));
    return;
  }
  res.writeHead(404);
  res.end();
});

if (accounts) api = createApi({ store: accounts, cfg: { ...AUTH, leaveWorld: (id, key) => world.leaveHero(id, key) }, originOk: (o) => o !== 'null' && originOk(o) });
if (process.env.FEEDBACK_FILES !== 'off') {
  uploads = createUploads({ dir: path.join(STATE_DIR, 'feedback-files'), originOk, maxMB: Number(process.env.FEEDBACK_MAX_MB) || 1500, log: (...a) => console.error(...a) });
  setInterval(() => uploads.sweep(), 5 * 60 * 1000).unref();
}

const wss = new WebSocketServer({
  server: httpServer,
  maxPayload: SERVER_LIMITS.msgBytes,
  perMessageDeflate: false,
  verifyClient: ({ req, origin }, done) => {
    if (!originOk(origin)) return done(false, 403, 'Not from the game');
    const ip = ipOf(req);
    if (String(req.url || '').startsWith('/probe')) return done((probes.get(ip) || 0) < 2, 429, 'Too many probes'); // (1.9.23)
    if ((perIp.get(ip) || 0) >= PER_IP) return done(false, 429, 'Too many connections');
    done(true);
  },
});

// (1.9.23) The ping probe: a second, tiny connection that only echoes. The game measures its ping on it from a
// background worker, so the number is the network's alone (the game's own messages wait for a free moment on the
// page, which made the ping look worse and jumpier than the connection was). No login; a few per address.
const probes = new Map();
function probe(ws, ip) {
  probes.set(ip, (probes.get(ip) || 0) + 1);
  ws.alive = true; // (the sweep below drops connections that stop answering; this one answers)
  ws.on('pong', () => (ws.alive = true));
  let tokens = 5, at = performance.now();
  const bye = setTimeout(() => ws.close(1000, 'Probe done'), 3 * 3600 * 1000);
  ws.on('message', (data, isBinary) => {
    const now = performance.now();
    tokens = Math.min(5, tokens + ((now - at) / 1000) * 3);
    at = now;
    if (--tokens < 0) return ws.close(4008, 'Too many probes');
    if (!isBinary && data.length <= 32) ws.send(data, { binary: false });
  });
  ws.on('close', () => {
    clearTimeout(bye);
    const n = (probes.get(ip) || 1) - 1;
    if (n > 0) probes.set(ip, n);
    else probes.delete(ip);
  });
  ws.on('error', () => {});
}

wss.on('connection', (ws, req) => {
  const ip = ipOf(req);
  if (String(req.url || '').startsWith('/probe')) return probe(ws, ip);
  perIp.set(ip, (perIp.get(ip) || 0) + 1);
  ws.alive = true;
  ws.tokens = BURST;
  ws.at = performance.now();
  const toLand = String(req.url || '').startsWith('/lacuna'); // (0.99.12) Lacuna's test land
  const room = toLand ? land : world;
  const helloTimer = setTimeout(() => {
    if (!room.byConn.has(ws)) ws.terminate();
  }, HELLO_WITHIN);
  ws.on('pong', () => (ws.alive = true));
  ws.on('message', (data, isBinary) => {
    // a token bucket: a burst is fine, a flood closes the connection
    const now = performance.now();
    ws.tokens = Math.min(BURST, ws.tokens + ((now - ws.at) / 1000) * REFILL);
    ws.at = now;
    if (--ws.tokens < 0) return ws.close(4008, 'Too many messages');
    if (isBinary) return;
    let msg;
    try {
      msg = JSON.parse(data.toString());
    } catch (err) {
      return;
    }
    try {
      if (ws.readyState !== WebSocket.OPEN) return;
      room.message(ws, msg);
    } catch (err) {
      console.error('message failed', err && err.stack); oops.own('message failed', err);
    }
  });
  ws.on('close', () => {
    clearTimeout(helloTimer);
    perIp.set(ip, Math.max(0, (perIp.get(ip) || 1) - 1));
    if (!perIp.get(ip)) perIp.delete(ip);
    room.leave(ws);
  });
  ws.on('error', () => {});
});

// Drop connections that stopped answering (a closed laptop lid).
setInterval(() => {
  for (const ws of wss.clients) {
    if (!ws.alive) {
      ws.terminate();
      continue;
    }
    ws.alive = false;
    ws.ping();
  }
}, 15000);

// The clock: 60 steps a second, caught up if the machine was busy (never more than a few at once).
let last = performance.now();
let acc = 0;
setInterval(() => {
  const now = performance.now();
  acc += Math.min(0.25, (now - last) / 1000);
  last = now;
  let n = 0;
  while (acc >= CONFIG.TICK && n < 8) {
    acc -= CONFIG.TICK;
    n++;
    if (!world.size) continue;
    const a = performance.now();
    try {
      world.tick();
    } catch (err) {
      console.error('step failed', err && err.stack); oops.own('step failed', err);
    }
    const ms = performance.now() - a;
    stats.stepMs = stats.stepMs * 0.98 + ms * 0.02;
    stats.worst = Math.max(stats.worst * 0.999, ms);
  }
  if (n >= 8) acc = 0;
}, 5);

// (0.99.12) Lacuna's land keeps its own time (30 steps a second inside), on its own timer
let landLast = performance.now();
setInterval(() => {
  const now = performance.now();
  const dt = (now - landLast) / 1000;
  landLast = now;
  try {
    land.tick(dt);
  } catch (err) {
    console.error('land step failed', err && err.stack); oops.own('land step failed', err);
  }
}, 16);

// Stopping (an update): everyone gets their latest save first.
const stop = () => {
  world.payRings(); // (0.62) a Ring run in progress comes home before the saves are written
  for (const pl of world.players.values()) world.sendSave(pl, true);
  oops.flush();
  if (accounts) accounts.flush(); // (0.57) every online character written before stopping
  // 1012 = "service restart": the game shows a pop-up saying it is an update and the hero is saved (0.56.4)
  for (const ws of wss.clients) ws.close(1012, 'The server world is restarting for an update. Your progress is saved.');
  setTimeout(() => process.exit(0), 500);
};
process.on('SIGTERM', stop);
process.on('SIGINT', stop);

httpServer.listen(PORT, () => console.log(`Afterwish server world on port ${PORT}${world.open ? ' (PUBLIC: anyone signed in may join)' : PASSCODE ? '' : ' (closed: set AFTERWISH_PASSCODE)'}${PUBLIC && !world.open ? ' (AFTERWISH_PUBLIC ignored: accounts are not required)' : ''}; ${ADMINS.length} owner account(s)`));
