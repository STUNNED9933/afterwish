// (1.103) Pictures and clips with feedback (game-server/uploads.mjs): who may send a file, what is kept, what is not.
import './helpers/legacy-skills.mjs'; // (skills rework) the old way of opening skills, for checks written before the tree
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createUploads, sniff, UPLOADS } from '../game-server/uploads.mjs';
import { ServerWorld } from '../src/net/shards.js';

let pass = 0, fail = 0;
const ok = (c, name, extra = '') => { if (c) pass++; else { fail++; console.log('FAIL ' + name + (extra !== '' ? '  ' + extra : '')); } };

const PNG = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(200, 7)]);
const JPG = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(200, 3)]);
const WEBP = Buffer.concat([Buffer.from('RIFF'), Buffer.from([1, 2, 3, 4]), Buffer.from('WEBP'), Buffer.alloc(100, 1)]);
const WEBM = Buffer.concat([Buffer.from([0x1a, 0x45, 0xdf, 0xa3]), Buffer.alloc(300, 9)]);
const MP4 = Buffer.concat([Buffer.from([0, 0, 0, 0x18]), Buffer.from('ftypmp42'), Buffer.alloc(100, 2)]);
const HTML = Buffer.from('<!doctype html><script>alert(1)</script>'.padEnd(64, ' '));
const EXE = Buffer.concat([Buffer.from('MZ'), Buffer.alloc(200, 0)]);

// what a file is, by its first bytes
ok(sniff(PNG).ext === 'png' && sniff(JPG).ext === 'jpg' && sniff(WEBP).ext === 'webp' && sniff(WEBM).ext === 'webm' && sniff(MP4).ext === 'mp4', 'a picture or a clip is known by its first bytes');
ok(sniff(PNG).kind === 'image' && sniff(WEBM).kind === 'video' && sniff(MP4).kind === 'video', '...and whether it is a picture or a clip');
ok(sniff(HTML) === null && sniff(EXE) === null && sniff(Buffer.from('short')) === null, 'anything else is nothing');

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'aw-up-'));
let clock = 1_800_000_000_000;
const up = createUploads({ dir, originOk: (o) => o === 'https://game.test', maxMB: 50, now: () => clock });
const server = http.createServer(async (req, res) => { if (!(await up.handle(req, res))) { res.writeHead(404); res.end(); } });
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${server.address().port}`;
const post = async (ticket, body, origin = 'https://game.test', method = 'POST') => {
  const r = await fetch(`${base}/feedback/file?t=${ticket}`, { method, body: method === 'POST' ? body : undefined, headers: Object.assign({ 'content-type': 'application/octet-stream' }, origin ? { origin } : {}) });
  let j = null; try { j = await r.json(); } catch (err) { /* (no body) */ }
  return { status: r.status, j, cors: r.headers.get('access-control-allow-origin') };
};
const files = () => fs.readdirSync(dir).sort();

try {
  // a ticket, and a picture sent on it
  const t1 = up.ticket('a:1');
  ok(typeof t1 === 'string' && t1.length >= 32, 'someone playing is given a ticket');
  const a = await post(t1, PNG);
  ok(a.status === 200 && a.j.ok && /^\d{8}-\d{6}-[0-9a-f]{12}\.png$/.test(a.j.id) && a.j.kind === 'image' && a.cors === 'https://game.test', 'a PNG sent on it is kept, under a name the server made', JSON.stringify(a));
  ok(files().length === 1 && fs.readFileSync(path.join(dir, a.j.id)).equals(PNG), '...byte for byte, in the folder');
  const b = await post(t1, WEBM);
  ok(b.status === 200 && b.j.kind === 'video' && b.j.id.endsWith('.webm'), 'a WebM clip too');

  // who may not
  ok((await post('nope', PNG)).status === 403, 'no ticket: refused');
  ok((await post(t1, PNG, 'https://evil.test')).status === 403 && (await post(t1, PNG, null)).status === 403 && (await post(t1, PNG, 'null')).status === 403, 'another site, or no site at all: refused');
  ok((await post(t1, null, 'https://game.test', 'GET')).status === 405, 'only POST');
  { const r = await fetch(`${base}/feedback/file?t=${t1}`, { method: 'OPTIONS', headers: { origin: 'https://game.test', 'access-control-request-method': 'POST' } }); ok(r.status === 204 && r.headers.get('access-control-allow-origin') === 'https://game.test', "the browser's question before a POST is answered"); }
  ok((await post(t1, PNG, 'https://game.test')).status === 200 && files().length === 3, '(a third file on the ticket)');

  // what is not kept
  const n0 = files().length;
  const h = await post(t1, HTML);
  ok(h.status === 400 && /Only PNG/.test(h.j.why) && files().length === n0, 'a web page is refused, and nothing is written', JSON.stringify(h.j));
  ok((await post(t1, EXE)).status === 400 && files().length === n0, 'a program is refused');
  const bigPic = Buffer.concat([PNG, Buffer.alloc(UPLOADS.image + 10, 1)]);
  const bp = await post(t1, bigPic);
  ok(bp.status === 413 && files().length === n0, 'a picture over 3 MB is refused', JSON.stringify(bp.j));
  ok((await post(t1, JPG)).status === 200, '(the fourth file)');
  const fifth = await post(t1, JPG);
  ok(fifth.status === 429 && files().length === n0 + 1, 'a fifth file on one ticket is refused', JSON.stringify(fifth.j));

  // a clip up to 16 MB; over that, refused
  const t2 = up.ticket('a:2');
  const clip = Buffer.concat([WEBM, Buffer.alloc(5 * 1024 * 1024, 5)]);
  ok((await post(t2, clip)).status === 200, 'a 5 MB clip is kept');
  const huge = Buffer.concat([MP4, Buffer.alloc(UPLOADS.video + 100, 5)]);
  ok((await post(t2, huge)).status === 413, 'a clip over 16 MB is refused');

  // claiming: only your own, each once
  const mine = [a.j.id, b.j.id];
  ok(JSON.stringify(up.claim('a:2', mine)) === '[]', "another player cannot name someone's files");
  ok(JSON.stringify(up.claim('a:1', [...mine, '../../etc/passwd', 'x.png', 42])) === JSON.stringify(mine), 'the sender names their own (and nothing that is not a file of this store)');
  ok(JSON.stringify(up.claim('a:1', mine)) === '[]', '...once');

  // tickets: so many an hour; one that is old is no good
  const many = [];
  for (let i = 0; i < 10; i++) many.push(up.ticket('a:9'));
  ok(many.filter(Boolean).length === UPLOADS.perHour, `${UPLOADS.perHour} tickets an hour for one player`, many.filter(Boolean).length);
  clock += UPLOADS.ticketMs + 1000;
  ok((await post(many[0], PNG)).status === 403, 'a ticket older than fifteen minutes is refused');

  // the sweep: a file nobody's feedback named goes after an hour; a named one stays
  const before = files();
  clock += UPLOADS.orphanMs + 1000;
  up.sweep();
  await new Promise((r) => setTimeout(r, 150));
  const after = files();
  ok(after.includes(a.j.id) && after.includes(b.j.id) && after.length === 2 && before.length > 2, 'unnamed files are removed after an hour; named ones are kept', `${before.length} -> ${after.length}`);

  // the cap: the oldest go first
  const small = createUploads({ dir, originOk: () => true, maxMB: 50, now: () => clock });
  const s2 = http.createServer(async (req, res) => { if (!(await small.handle(req, res))) { res.writeHead(404); res.end(); } });
  await new Promise((r) => s2.listen(0, '127.0.0.1', r));
  const b2 = `http://127.0.0.1:${s2.address().port}`;
  let kept = 0;
  for (let i = 0; i < 6; i++) {
    const tk = small.ticket('a:cap' + i);
    for (let k = 0; k < 2; k++) { const r = await fetch(`${b2}/feedback/file?t=${tk}`, { method: 'POST', body: Buffer.concat([WEBM, Buffer.alloc(9 * 1024 * 1024, i)]), headers: { origin: 'https://x.test' } }); if (r.status === 200) kept++; await r.arrayBuffer(); }
  }
  const total = files().reduce((n, f) => n + fs.statSync(path.join(dir, f)).size, 0);
  ok(kept === 12 && total <= 50 * 1024 * 1024 && !files().includes(a.j.id), 'the folder stays under its cap: the oldest files go first', `${kept} sent, ${(total / 1048576).toFixed(1)} MB kept`);
  s2.close();

  // the game's side: a ticket only over the game's own connection, and feedback keeps only what the store says is theirs
  {
    const sent = [], logged = [];
    const sw = new ServerWorld({ send: (c, m) => sent.push(m), passcode: 'x', onLog: (k, d) => logged.push([k, d]), onTicket: (key) => 'T-' + key, onFiles: (key, ids) => ids.filter((x) => x === 'mine.png') });
    const pl = { conn: {}, pid: 3, name: 'Tess', accountId: 'acc1' };
    sw.heroOf = () => ({ w: null, p: null, cls: 'warrior' });
    sw.feedbackTicket(pl);
    ok(sent[0].t === 'feedbackTicket' && sent[0].ok && sent[0].ticket === 'T-a:acc1', 'the game hands a player a ticket in their own name');
    sw.feedback(pl, { text: 'the rabbit floats', kind: 'bug', files: ['mine.png', 'theirs.png', 7] });
    ok(logged.length === 1 && JSON.stringify(logged[0][1].files) === '["mine.png"]' && sent[1].ok, 'feedback is logged with the files that are really theirs');
    const sw2 = new ServerWorld({ send: (c, m) => sent.push(m), passcode: 'x' });
    sw2.feedbackTicket(pl);
    ok(sent[2].t === 'feedbackTicket' && !sent[2].ok && /does not take files/.test(sent[2].why), 'a server without a store says so, and the words still send');
  }
} finally {
  server.close();
  fs.rmSync(dir, { recursive: true, force: true });
}
console.log(`uploads: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
