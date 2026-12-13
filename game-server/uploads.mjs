// (1.103) Pictures and clips with feedback. Ko Ko, 13 December 2026: "can you also allow player feedbacks to include
// photos or screen recoding?" A tester's Feedback window may attach up to four files: a screenshot of the game, a
// picture they paste or pick, a short recording.
//
// How a file gets here:
//   1. the game asks for a ticket over its own connection (so only someone playing can upload): ServerWorld.onTicket
//   2. it sends each file with  POST /feedback/file?t=<ticket>  (the body is the file's bytes)
//   3. its feedback message names the files it sent; claim() keeps those that came in on that player's ticket
//
// What is kept, and what is not:
//   - only PNG, JPEG and WebP pictures and WebM and MP4 clips, told by their first bytes (never by their name or type)
//   - a picture up to 3 MB, a clip up to 16 MB; four files and 40 MB a ticket; six tickets an hour for one player
//   - the file is named here (date, time, random letters): nothing the sender wrote is in a path; it is written to
//     the disk as it arrives, never held whole in memory
//   - files are written to <state>/feedback-files and are never sent back out by this server: they are read on the
//     machine itself (tools/playtest-report.mjs lists them; docs/ops/server-runbook.md says how to copy them off)
//   - the folder is kept under FEEDBACK_MAX_MB (1500 by default): the oldest files go first; nothing is written when
//     the disk has less than 1 GB free; a file sent but never named by a feedback message is removed after an hour
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

export const UPLOADS = { image: 3 * 1024 * 1024, video: 16 * 1024 * 1024, files: 4, ticketBytes: 40 * 1024 * 1024, ticketMs: 15 * 60 * 1000, perHour: 6, orphanMs: 60 * 60 * 1000, minFreeBytes: 1024 * 1024 * 1024 };

/** What a file is, by its first bytes: { ext, kind } or null. */
export function sniff(b) {
  if (!b || b.length < 12) return null;
  if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47 && b[4] === 0x0d && b[5] === 0x0a && b[6] === 0x1a && b[7] === 0x0a) return { ext: 'png', kind: 'image' };
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return { ext: 'jpg', kind: 'image' };
  if (b.toString('latin1', 0, 4) === 'RIFF' && b.toString('latin1', 8, 12) === 'WEBP') return { ext: 'webp', kind: 'image' };
  if (b[0] === 0x1a && b[1] === 0x45 && b[2] === 0xdf && b[3] === 0xa3) return { ext: 'webm', kind: 'video' };
  if (b.toString('latin1', 4, 8) === 'ftyp') return { ext: 'mp4', kind: 'video' };
  return null;
}

const ID_RE = /^[0-9]{8}-[0-9]{6}-[0-9a-f]{12}\.(png|jpg|webp|webm|mp4)$/;

/**
 * The store. dir: where files go. originOk(origin): may this page call. maxMB: the folder's cap.
 * Returns { ticket(key), claim(key, ids), handle(req, res), sweep(), dir }.
 */
export function createUploads({ dir, originOk = () => true, maxMB = 1500, now = () => Date.now(), log = () => {} }) {
  const tickets = new Map(); // id -> { key, at, files: [name], bytes }
  const issued = new Map(); // key -> [times]
  const owner = new Map(); // file name -> { key, at, claimed }
  const cap = Math.max(50, Number(maxMB) || 1500) * 1024 * 1024;
  let busy = 0; // uploads coming in now: four at most
  let ready = false;
  const ensure = () => { if (!ready) { fs.mkdirSync(dir, { recursive: true }); ready = true; } };

  /** A ticket for this player (key: their account, or their connection), or null when they have had too many. */
  function ticket(key) {
    const t = now();
    const mine = (issued.get(key) || []).filter((x) => t - x < 3600 * 1000);
    if (mine.length >= UPLOADS.perHour) return null;
    mine.push(t);
    issued.set(key, mine);
    if (issued.size > 5000) issued.clear();
    const id = crypto.randomBytes(18).toString('hex');
    tickets.set(id, { key, at: t, files: [], bytes: 0 });
    return id;
  }

  /** The files of `ids` that this player really sent (on a ticket of theirs), each named once. */
  function claim(key, ids) {
    const out = [];
    for (const id of Array.isArray(ids) ? ids.slice(0, UPLOADS.files) : []) {
      const o = typeof id === 'string' && ID_RE.test(id) ? owner.get(id) : null;
      if (!o || o.key !== key || o.claimed) continue;
      o.claimed = true;
      out.push(id);
    }
    return out;
  }

  /** Room for `need` more bytes: the oldest files go until the folder is under its cap. False if the disk is nearly full. */
  function makeRoom(need) {
    try {
      const st = fs.statfsSync(dir);
      if (st.bavail * st.bsize < UPLOADS.minFreeBytes + need) return false;
    } catch (err) { /* (no statfs here: the cap alone holds) */ }
    let list;
    try { list = fs.readdirSync(dir).filter((n) => ID_RE.test(n)).map((n) => { const s = fs.statSync(path.join(dir, n)); return { n, size: s.size, at: s.mtimeMs }; }); } catch (err) { return false; }
    let total = list.reduce((a, f) => a + f.size, 0);
    list.sort((a, b) => a.at - b.at);
    for (const f of list) {
      if (total + need <= cap) break;
      try { fs.unlinkSync(path.join(dir, f.n)); total -= f.size; owner.delete(f.n); } catch (err) { /* (kept: try the next) */ }
    }
    return total + need <= cap;
  }

  /** Old tickets, and files nobody's feedback named, go. */
  function sweep() {
    const t = now();
    try { for (const n of fs.readdirSync(dir)) if (n.endsWith('.part')) { const f = path.join(dir, n); if (Date.now() - fs.statSync(f).mtimeMs > 10 * 60 * 1000) fs.unlink(f, () => {}); } } catch (err) { /* (no folder yet) */ }
    for (const [id, k] of tickets) if (t - k.at > UPLOADS.ticketMs) tickets.delete(id);
    for (const [name, o] of owner) {
      if (o.claimed) { if (t - o.at > 24 * 3600 * 1000) owner.delete(name); continue; }
      if (t - o.at < UPLOADS.orphanMs) continue;
      owner.delete(name);
      fs.unlink(path.join(dir, name), () => {});
    }
  }

  const cors = (req) => {
    const origin = req.headers.origin;
    return origin && origin !== 'null' && originOk(origin) ? { 'access-control-allow-origin': origin, vary: 'Origin' } : null;
  };
  const reply = (res, code, body, head) => { res.writeHead(code, Object.assign({ 'content-type': 'application/json', 'cache-control': 'no-store' }, head || {})); res.end(JSON.stringify(body)); };

  /** (req, res) => true if it answered. */
  async function handle(req, res) {
    const url = new URL(req.url, 'http://x');
    if (url.pathname !== '/feedback/file') return false;
    const head = cors(req);
    if (!head) { reply(res, 403, { ok: false, why: 'Not from the game.' }); return true; }
    if (req.method === 'OPTIONS') {
      res.writeHead(204, Object.assign({ 'access-control-allow-methods': 'POST', 'access-control-allow-headers': 'content-type', 'access-control-max-age': '600' }, head));
      res.end();
      return true;
    }
    if (req.method !== 'POST') { reply(res, 405, { ok: false, why: 'POST only.' }, head); return true; }
    const T = tickets.get(String(url.searchParams.get('t') || ''));
    const t = now();
    if (!T || t - T.at > UPLOADS.ticketMs) { req.resume(); reply(res, 403, { ok: false, why: 'That took too long: open Send feedback again.' }, head); return true; }
    if (T.files.length >= UPLOADS.files) { req.resume(); reply(res, 429, { ok: false, why: `${UPLOADS.files} files at most.` }, head); return true; }
    const declared = Number(req.headers['content-length']) || 0;
    if (declared > UPLOADS.video) { req.resume(); reply(res, 413, { ok: false, why: 'That file is too large (16 MB at most for a clip, 3 MB for a picture).' }, head); return true; }
    try { ensure(); } catch (err) { req.resume(); reply(res, 500, { ok: false, why: 'The server could not keep it.' }, head); return true; }
    if (busy >= 4) { req.resume(); reply(res, 503, { ok: false, why: 'The server is busy: try again in a moment.' }, head); return true; }
    busy++;
    try { return await take(req, res, head, T, t); } finally { busy--; }
  }
  async function take(req, res, head, T, t) {
    // The file goes straight to the disk as it arrives (never held whole in memory): its first bytes say what it is,
    // then it is written under a working name, and given its own name only once it has all come and is within its size.
    const d = new Date(t), p2 = (n) => String(n).padStart(2, '0');
    const stem = `${d.getUTCFullYear()}${p2(d.getUTCMonth() + 1)}${p2(d.getUTCDate())}-${p2(d.getUTCHours())}${p2(d.getUTCMinutes())}${p2(d.getUTCSeconds())}-${crypto.randomBytes(6).toString('hex')}`;
    const part = path.join(dir, `.${stem}.part`);
    let size = 0, limit = UPLOADS.video, what = null, bad = '', first = [], out = null;
    const declared = Number(req.headers['content-length']) || 0;
    const done = await new Promise((resolve) => {
      let over = false;
      // refused: what is still coming is let go by (so the answer can be read), up to 4 MB more, then the line is cut
      const stop = (why) => {
        if (over) return;
        over = true; bad = why;
        req.removeAllListeners('data');
        let more = 0;
        req.on('data', (c) => { more += c.length; if (more > 4 * 1024 * 1024) req.destroy(); });
        req.resume();
        if (out) out.destroy();
        resolve(false);
      };
      req.on('data', (c) => {
        size += c.length;
        if (!what) {
          first.push(c);
          if (size < 12) return;
          const headBytes = Buffer.concat(first, size);
          what = sniff(headBytes);
          if (!what) return stop('Only PNG, JPEG or WebP pictures and WebM or MP4 clips.');
          limit = what.kind === 'image' ? UPLOADS.image : UPLOADS.video;
          if (declared > limit || size > limit) return stop(what.kind === 'image' ? 'That picture is too large (3 MB at most).' : 'That clip is too large (16 MB at most).');
          if (!makeRoom(Math.max(declared, size))) return stop('The server has no room for files just now. Your words still send.');
          try { out = fs.createWriteStream(part, { flags: 'wx', mode: 0o640 }); } catch (err) { return stop('The server could not keep it.'); }
          out.on('error', () => stop('The server could not keep it.'));
          out.write(headBytes);
          first = null;
        } else if (!out.write(c)) { req.pause(); out.once('drain', () => req.resume()); }
        if (size > limit) return stop(what.kind === 'image' ? 'That picture is too large (3 MB at most).' : 'That clip is too large (16 MB at most).');
        if (T.bytes + size > UPLOADS.ticketBytes) return stop('Too much for one feedback (40 MB at most).');
      });
      req.on('end', () => { if (over) return; if (!out) { over = true; bad = 'Only PNG, JPEG or WebP pictures and WebM or MP4 clips.'; return resolve(false); } out.end(() => { if (!over) { over = true; resolve(true); } }); });
      req.on('error', () => stop('The upload broke off.'));
      req.on('aborted', () => stop('The upload broke off.'));
    });
    if (!done) {
      fs.unlink(part, () => {});
      reply(res, /too large|Too much/.test(bad) ? 413 : /no room/.test(bad) ? 507 : /could not keep/.test(bad) ? 500 : 400, { ok: false, why: bad }, head);
      return true;
    }
    const name = `${stem}.${what.ext}`;
    try {
      await fs.promises.rename(part, path.join(dir, name));
    } catch (err) {
      log('feedback file not written', err && err.message);
      fs.unlink(part, () => {});
      reply(res, 500, { ok: false, why: 'The server could not keep it.' }, head);
      return true;
    }
    T.files.push(name);
    T.bytes += size;
    owner.set(name, { key: T.key, at: t, claimed: false });
    reply(res, 200, { ok: true, id: name, kind: what.kind, bytes: size }, head);
    return true;
  }

  return { ticket, claim, handle, sweep, dir };
}
