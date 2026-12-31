// (2.110.2) The game's error reports (src/oops.js), counted by fault and kept in <state>/oops.json: POST /oops brings one, GET /oops lists them, most often first. The list is open to read, as the code is: it holds what broke, where, and
// how often, and nothing of who (net/oopsnote.js cleans it a second time here, whatever was sent). The server's own faults are in it too. tools/oops.mjs reads it and finds the lines in the source.
import fs from 'node:fs';
import path from 'node:path';
import { cleanOops, cleanSay, cleanWhere, oopsKey } from '../src/net/oopsnote.js';
export const OOPS = { keep: 300, days: 45, perHour: 20, allHour: 600, bytes: 4096 };
export function createOops({ dir, originOk = () => true, version = '?', now = Date.now, log = () => {} }) {
  const file = path.join(dir, 'oops.json'), hits = new Map(); let hour = 0, all = 0, dirty = false, list = {};
  try { if (fs.existsSync(file)) list = JSON.parse(fs.readFileSync(file, 'utf8')) || {}; } catch (err) { log('oops file unreadable', err && err.message); }
  const day = () => new Date(now()).toISOString().slice(0, 10);
  function add(o) {
    const k = oopsKey(o), d = day(); let e = list[k];
    if (!e) e = list[k] = { v: o.v, say: o.say, where: o.where, n: 0, first: d, last: d, specs: {}, maps: {}, on: {}, lv: [o.lv, o.lv], mode: o.mode, gfx: o.gfx };
    e.n++; e.last = d; if (o.lv) e.lv = [Math.min(e.lv[0] || o.lv, o.lv), Math.max(e.lv[1], o.lv)];
    for (const [m, x] of [[e.specs, o.spec], [e.maps, o.map], [e.on, o.on]]) if (x && (m[x] || Object.keys(m).length < 20)) m[x] = (m[x] || 0) + 1;
    const old = new Date(now() - OOPS.days * 864e5).toISOString().slice(0, 10), keys = Object.keys(list);
    for (const q of keys) if (list[q].last < old) delete list[q];
    if (Object.keys(list).length > OOPS.keep) { const w = Object.keys(list).filter((q) => q !== k).sort((a, b) => list[a].n - list[b].n || (list[a].last < list[b].last ? -1 : 1))[0]; delete list[w]; } // the rarest goes first
    dirty = true;
  }
  function flush() { if (!dirty) return; dirty = false; try { fs.mkdirSync(dir, { recursive: true }); const t = `${file}.${process.pid}.tmp`; fs.writeFileSync(t, JSON.stringify(list), { mode: 0o600 }); fs.renameSync(t, file); } catch (err) { log('oops not written', err && err.message); } }
  /** The addresses are only counted, in memory, and forgotten each hour. */
  function room(ip) { const h = Math.floor(now() / 36e5); if (h !== hour) { hour = h; all = 0; hits.clear(); } const n = hits.get(ip) || 0; if (n >= OOPS.perHour || all >= OOPS.allHour) return false; hits.set(ip, n + 1); all++; return true; }
  return {
    flush,
    list: () => Object.values(list).sort((a, b) => b.n - a.n),
    /** A fault of the server's own. */
    own(what, err) { const w = cleanWhere(err && err.stack, /\.m?js$/); const o = { v: version, say: cleanSay(`${what}: ${(err && err.message) || err}`), where: w.length ? w : ['? server:0:0'], spec: '', lv: 0, map: '', mode: '', on: 'server', gfx: '' }; add(o); },
    async handle(req, res, ip) {
      const url = String(req.url || '').split('?')[0]; if (url !== '/oops') return false;
      const origin = req.headers.origin, head = { 'access-control-allow-origin': '*', 'cache-control': 'no-store' }, end = (code, body = '') => { res.writeHead(code, { ...head, ...(body ? { 'content-type': 'application/json' } : {}) }); res.end(body); return true; };
      if (req.method === 'GET') return end(200, JSON.stringify({ day: day(), list: this.list() }));
      if (req.method !== 'POST') return end(405);
      if (!origin || !originOk(origin)) return end(403);
      if (!room(ip)) { req.resume(); return end(429); }
      let t = '', n = 0; const got = await new Promise((r) => { req.on('data', (c) => { n += c.length; if (n > OOPS.bytes) { r(false); req.destroy(); } else t += c; }); req.on('end', () => r(true)); req.on('error', () => r(false)); });
      if (!got) return true;
      let o = null; try { o = cleanOops(JSON.parse(t)); } catch { /* not one of ours */ }
      if (o) add(o); return end(204);
    },
  };
}
