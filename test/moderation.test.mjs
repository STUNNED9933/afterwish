// (2.18.0) Moderation and the public switch: what a server open to everyone needs (docs/ops/server-runbook.md, 4).
// The chat filter on the server, mutes, bans, reports and their automatic mute, the owner's chat commands, a public
// server asking for no passcode, and the count of who comes back. Run with: node test/moderation.test.mjs
import './helpers/legacy-skills.mjs';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { AccountStore } from '../game-server/accounts.mjs';
import { ServerWorld, MODERATION } from '../src/net/shards.js';
import { NET_VERSION } from '../src/net/sync.js';

let pass = 0, failed = 0;
function check(name, ok, info = '') { if (ok) pass++; else { failed++; console.log('FAIL ' + name + (info !== '' ? '  ' + info : '')); } }
const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'afterwish-mod-'));
const rot = (s) => s.replace(/[a-z]/g, (c) => String.fromCharCode(((c.charCodeAt(0) - 97 + 13) % 26) + 97));
const BAD = rot('shpx'); // (a listed word, kept in rot13 as the list is)
const realNow = Date.now;
let clock = 1.7e12;
Date.now = () => clock; // the server world reads the wall clock for mutes and gaps: stepped by hand here

function setup({ open = false, admins = [], passcode = 'stun', requireAccount = true, busy = undefined } = {}) {
  const dir = tmp();
  const store = new AccountStore(dir, { now: () => clock, bots: false });
  const inbox = new Map(), closed = new Map();
  const sw = new ServerWorld({ send: (c, m) => inbox.get(c).push(JSON.parse(JSON.stringify(m))), close: (c, why) => closed.set(c, why), passcode, name: 'Test', seed: 7, accounts: store, ...(busy ? { busy } : {}), requireAccount, open, admins });
  let n = 0;
  const join = (name, { pass = passcode, session = true, made = null } = {}) => {
    const c = { id: ++n };
    inbox.set(c, []);
    const a = store.signIn('google', 'g-' + name, name);
    sw.connect && sw.connect(c);
    sw.message(c, { t: 'hello', v: NET_VERSION, name, cls: 'warrior', pass, ...(session ? { session: store.newSession(a.id) } : {}), ...(made ? { made } : {}) });
    const w = inbox.get(c).find((m) => m.t === 'welcome'), r = inbox.get(c).find((m) => m.t === 'reject');
    return { c, a, pid: w && w.pid, reject: r && r.reason, box: inbox.get(c) };
  };
  const say = (who, text) => { clock += 2000; for (let i = 0; i < 80; i++) sw.step ? sw.step() : sw.tick(); sw.message(who.c, { t: 'cmd', cmd: { type: 'chat', text } }); };
  const heard = (who, from = null) => who.box.filter((m) => m.t === 'chat' && (from ? m.from === from : !m.from)).map((m) => m.text);
  return { dir, store, sw, join, say, heard, closed };
}

// ------------------------------------------------------------------ (2.20.0) a server out of time lets nobody new in
{
  let busy = false;
  const S = setup({ busy: () => busy });
  const a = S.join('Ann');
  check('a server with time to spare lets a player in', !!a.pid, a.reject);
  busy = true;
  const b = S.join('Bo');
  check('a busy server lets nobody new in, and says why', !b.pid && /busy right now/.test(b.reject || ''), b.reject);
  // (a reconnect uses the session it already has: a new sign-in elsewhere ends the old one first, and is a newcomer)
  const tok = S.store.newSession(S.store.signIn('google', 'g-Cy', 'Cy').id), box = [];
  const c2 = { id: 902 }; let back = null;
  const send0 = S.sw.send; S.sw.send = (c, m) => { if (c === c2) { if (m.t === 'welcome' || m.t === 'reject') back = m; } else if (c.id !== 901) send0(c, m); };
  busy = false;
  S.sw.message({ id: 901, box }, { t: 'hello', v: NET_VERSION, name: 'Cy', cls: 'warrior', pass: 'stun', session: tok });
  busy = true;
  S.sw.message(c2, { t: 'hello', v: NET_VERSION, name: 'Cy', cls: 'warrior', pass: 'stun', session: tok });
  check('but a player already inside can come back (a reconnect)', !!back && back.t === 'welcome', JSON.stringify(back));
  busy = false;
  check('and the door opens again when it has room', !!S.join('Bo').pid);
}

// ------------------------------------------------------------------ the filter, on the server
{
  const S = setup();
  const a = S.join('Ann'), b = S.join('Bo');
  check('two signed-in players join', !!a.pid && !!b.pid, a.reject || b.reject);
  S.say(a, 'hello there');
  check('an ordinary line reaches everyone as it was', S.heard(b, 'Ann').includes('hello there'));
  S.say(a, `what the ${BAD}`);
  check('a listed word is starred before anyone sees it', S.heard(b, 'Ann').includes('what the ****') && !S.heard(b, 'Ann').some((t) => t.includes(BAD)), JSON.stringify(S.heard(b, 'Ann')));
  S.say(a, 'come to discord.gg/xyz');
  check('a link is taken out', S.heard(b, 'Ann').includes('come to [link]'));
  const before = S.heard(b, 'Ann').length;
  S.say(a, 'buy gold'); S.say(a, 'buy gold'); S.say(a, 'buy gold'); S.say(a, 'buy gold');
  check('the same line over and over is dropped', S.heard(b, 'Ann').length - before === MODERATION.repeat - 1 && S.heard(a).some((t) => /already said/.test(t)), String(S.heard(b, 'Ann').length - before));
  for (let i = 0; i < MODERATION.strikes; i++) S.say(a, `${BAD} number ${i}`);
  check('enough filtered lines in an hour close the chat to them for a while', S.heard(a).some((t) => /^Muted for/.test(t)));
  const n0 = S.heard(b, 'Ann').length;
  S.say(a, 'can you hear me');
  check('and while it lasts nothing they say goes out, and they are told how long', S.heard(b, 'Ann').length === n0 && S.heard(a).some((t) => /You are muted for another/.test(t)));
  clock += (MODERATION.strikeMute + 1) * 60000;
  S.say(a, 'back again');
  check('it ends by itself', S.heard(b, 'Ann').includes('back again'));
  check('chat messages carry who said them (for the client\'s own Mute)', b.box.some((m) => m.t === 'chat' && m.from === 'Ann' && m.pid === a.pid));
}

// ------------------------------------------------------------------ reports
{
  const S = setup();
  const bad = S.join('Vex'), r1 = S.join('Ann'), r2 = S.join('Bo'), r3 = S.join('Cy');
  S.say(bad, 'you are all terrible');
  S.sw.message(r1.c, { t: 'cmd', cmd: { type: 'report', pid: bad.pid, why: 'abuse' } });
  check('a report is acknowledged', S.heard(r1).some((t) => /^Reported Vex/.test(t)));
  check('and kept with what they last said', S.store.reportsTail(5).length === 1 && S.store.reportsTail(5)[0].lines.includes('you are all terrible') && S.store.reportsTail(5)[0].why === 'abuse');
  clock += 1000;
  S.sw.message(r1.c, { t: 'cmd', cmd: { type: 'report', pid: bad.pid, why: 'abuse' } });
  check('the same player reporting again at once is asked to wait', S.heard(r1).some((t) => /One report at a time/.test(t)));
  clock += 60000;
  S.sw.message(r1.c, { t: 'cmd', cmd: { type: 'report', pid: bad.pid, why: 'spam' } });
  check('one player reporting twice is still one reporter', !S.store.modOf(bad.a.id).muted && S.store.reportsTail(9).length === 1);
  S.sw.message(r2.c, { t: 'cmd', cmd: { type: 'report', pid: bad.pid, why: 'abuse' } });
  check('two reporters: not muted yet', !S.store.modOf(bad.a.id).muted);
  S.sw.message(r3.c, { t: 'cmd', cmd: { type: 'report', pid: bad.pid, why: 'made-up reason' } });
  check(`${MODERATION.reports} different reporters in a day: muted for ${MODERATION.reportMute} hours, at once, and told`, S.store.modOf(bad.a.id).muted > clock + (MODERATION.reportMute - 1) * 36e5 && S.heard(bad).some((t) => /Several players have reported you/.test(t)));
  check('an unknown reason is kept as abuse', S.store.reportsTail(1)[0].why === 'abuse');
  const n0 = S.heard(r1, 'Vex').length;
  S.say(bad, 'still here');
  check('a muted account\'s chat goes nowhere', S.heard(r1, 'Vex').length === n0);
  S.sw.message(bad.c, { t: 'cmd', cmd: { type: 'report', pid: bad.pid, why: 'abuse' } });
  check('nobody can report themselves', S.store.reportsTail(9).length === 3);
  // the mute is the account's: it holds across a restart of the store
  S.store.flush();
  const again = new AccountStore(S.dir, { now: () => clock, bots: false });
  check('a mute is kept on the account across a restart', again.modOf(bad.a.id).muted > clock);
  clock += (MODERATION.reportMute + 1) * 36e5;
  check('and ends when its time is up', !again.modOf(bad.a.id).muted);
}

// ------------------------------------------------------------------ the owner's commands
{
  const S0 = setup();
  const own0 = S0.join('Owner');
  const S = setup({ admins: [own0.a.id] });
  const own = S.join('Owner'), ann = S.join('Ann'), vex = S.join('Vex');
  // (accounts are per store: the owner's id here is whatever this store gave)
  S.sw.admins = new Set([String(own.a.id)]);
  S.say(ann, '/myid');
  check('/myid tells a player their account id, and nobody else', S.heard(ann).some((t) => t.includes(ann.a.id)) && !own.box.some((m) => m.t === 'chat' && m.from === 'Ann'));
  S.say(ann, '/ban Vex 3 no reason');
  check('a player who is not an owner cannot moderate', S.heard(ann).some((t) => /no such command/.test(t)) && !S.store.modOf(vex.a.id).banned);
  S.say(own, '/mute Vex 2 spamming');
  check('/mute: muted for the hours given, with the reason, and told', Math.abs(S.store.modOf(vex.a.id).muted - (clock + 2 * 36e5)) < 5000 && S.store.modOf(vex.a.id).why === 'spamming' && S.heard(vex).some((t) => /muted for 2 hours \(spamming\)/.test(t)));
  S.say(own, '/unmute Vex');
  check('/unmute lifts it', !S.store.modOf(vex.a.id).muted);
  S.say(own, '/kick Vex');
  check('/kick removes them from the server (they may join again)', S.closed.has(vex.c) && !S.store.modOf(vex.a.id).banned);
  const vex2 = S.join('Vex');
  check('a kicked player can come back', !!vex2.pid, vex2.reject);
  const heroesBefore = Object.keys(S.store.charsOf(vex.a.id)); // (leaving saves the hero, so the files differ by that save: what must hold is that every hero is still there)
  S.say(own, '/ban Vex 3 abuse in chat');
  check('/ban: suspended for the days given and sent out', Math.abs(S.store.modOf(vex.a.id).banned - (clock + 3 * 864e5)) < 5000 && S.closed.has(vex2.c));
  const vex3 = S.join('Vex');
  check('a suspended account cannot join, and is told until when, why, and that its heroes are kept', !vex3.pid && /suspended until .* UTC \(abuse in chat\)\. Your heroes are kept/.test(vex3.reject || ''), vex3.reject);
  check('a suspension deletes nothing', heroesBefore.length >= 1 && heroesBefore.every((k) => S.store.charsOf(vex.a.id)[k] && S.store.charsOf(vex.a.id)[k].level >= 1) && !!S.store.accounts[vex.a.id]);
  S.say(own, `/unban #${vex.a.id}`);
  check('/unban by account id (they are not online to name)', !S.store.modOf(vex.a.id).banned && !!S.join('Vex').pid);
  S.say(own, `/ban Owner 1`);
  check('an owner account cannot be suspended by the command', !S.store.modOf(own.a.id).banned);
  S.sw.message(ann.c, { t: 'cmd', cmd: { type: 'report', pid: own.pid, why: 'abuse' } });
  S.say(own, '/reports');
  check('/reports lists what was reported', S.heard(own).some((t) => /Owner .* for abuse/.test(t)));
  S.say(own, '/stats');
  check('/stats: accounts, who played, who came back', S.heard(own).some((t) => /^Accounts \d+; played today \d+/.test(t)));
  S.say(own, '/say Server restarts in five minutes');
  check('/say speaks to everyone as the game', S.heard(ann).includes('[Afterwish] Server restarts in five minutes'));
  check('every change is kept in the account\'s log (who, what, when)', (S.store.accounts[vex.a.id].mod.log || []).length >= 4 && S.store.accounts[vex.a.id].mod.log.every((l) => l.at && l.what));
}

// ------------------------------------------------------------------ the public switch
{
  const P = setup({ open: true, passcode: '' });
  const a = P.join('Ann', { pass: '' });
  check('a public server asks for no passcode', !!a.pid, a.reject);
  const anon = P.join('Nobody', { pass: '', session: false });
  check('but always for a sign-in', !anon.pid && /Sign in/.test(anon.reject || ''), anon.reject);
  const Q = setup({ open: true, passcode: 'stun', requireAccount: false });
  check('the switch does nothing unless sign-in is required (a ban has to mean something)', Q.sw.open === false && !Q.join('Ann', { pass: '' }).pid);
  const C = setup({ open: false, passcode: '' });
  check('without the switch and without a passcode the server stays closed', /not open yet/.test(C.join('Ann', { pass: '' }).reject || ''));
  const bad = P.join('Rude', { pass: '', made: { name: BAD + 'lord', cls: 'warrior' } });
  check('a new hero with a listed word in its name is refused', !bad.pid && /name is not allowed/.test(bad.reject || ''), bad.reject);
}

// ------------------------------------------------------------------ who comes back
{
  const dir = tmp();
  let t = Date.UTC(2026, 11, 1, 12);
  const st = new AccountStore(dir, { now: () => t, bots: false });
  const ids = ['a', 'b', 'c', 'd'].map((n) => st.signIn('google', 'g-' + n, n).id);
  for (const id of ids) st.seen(id);
  st.seen(ids[0]); // twice in a day is one day
  check('a day is counted once', st.accounts[ids[0]].days.length === 1);
  t += 864e5; st.seen(ids[0]); st.seen(ids[1]); // a and b come back the next day
  t += 6 * 864e5; st.seen(ids[0]); // a again a week after starting
  const R = st.retention();
  check('came back after a day: two of four', R.d1.of === 4 && R.d1.back === 2 && R.d1.share === 50, JSON.stringify(R.d1));
  check('after a week: one of four', R.d7.of === 4 && R.d7.back === 1 && R.d7.share === 25, JSON.stringify(R.d7));
  check('after a month: nobody is old enough to say', R.d30.of === 0 && R.d30.share === null);
  check('played today and this week', R.today === 1 && R.week === 2 && R.accounts === 4, JSON.stringify(R));
  for (let i = 0; i < 80; i++) { t += 864e5; st.seen(ids[0]); }
  check('only the last sixty days are kept', st.accounts[ids[0]].days.length === 60);
}

Date.now = realNow;
console.log(`moderation: ${pass} passed, ${failed} failed`);
if (failed) process.exitCode = 1;
