// (1.86) The playtest, read: what testers said (feedback.jsonl) and what they did (sessions.jsonl), as a short report.
// On the server: node /opt/afterwish/tools/playtest-report.mjs /var/lib/afterwish > report.md
// (or copy the two files somewhere and point it at that folder). Prints Markdown.
import fs from 'node:fs';
import path from 'node:path';

export function readLines(file) {
  if (!fs.existsSync(file)) return [];
  return fs.readFileSync(file, 'utf8').split('\n').filter(Boolean).map((l) => { try { return JSON.parse(l); } catch { return null; } }).filter(Boolean);
}
const median = (a) => { if (!a.length) return 0; const s = [...a].sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
const top = (counts, n = 8) => Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, n);
const add = (o, k, v = 1) => { o[k] = (o[k] || 0) + v; };

/** The report, from the two lists. */
export function report(sessions, feedback) {
  const out = [];
  const who = new Set(sessions.map((s) => s.acct || s.name));
  const mins = sessions.map((s) => s.mins || 0);
  out.push('# Playtest report', '');
  out.push(`${sessions.length} visits by ${who.size} testers, ${Math.round(mins.reduce((a, b) => a + b, 0) / 6) / 10} hours in all. A visit lasts ${median(mins)} minutes (the median); ${sessions.filter((s) => s.mins < 5).length} lasted under 5.`, '');
  // how far they got
  const best = {};
  for (const s of sessions) { const k = s.acct || s.name; best[k] = Math.max(best[k] || 0, s.lvlTo || 0); }
  const bands = { '1-9': 0, '10-19': 0, '20-39': 0, '40-69': 0, '70+': 0 };
  for (const lv of Object.values(best)) add(bands, lv < 10 ? '1-9' : lv < 20 ? '10-19' : lv < 40 ? '20-39' : lv < 70 ? '40-69' : '70+');
  out.push('## How far testers got (their best level)', '', ...Object.entries(bands).map(([b, n]) => `- Level ${b}: ${n}`), '');
  // where they stopped
  const quit = {}, openQ = {};
  for (const s of sessions) { if (s.quitMap) add(quit, s.quitMap); for (const q of s.open || []) add(openQ, q); }
  out.push('## Where visits ended', '', ...top(quit).map(([m, n]) => `- ${m}: ${n}`), '');
  out.push('## Quests open when they stopped (the likeliest walls)', '', ...(top(openQ).length ? top(openQ).map(([q, n]) => `- ${q}: ${n}`) : ['- none']), '');
  // what felled them
  const deaths = {};
  let nd = 0;
  for (const s of sessions) for (const [f, n] of Object.entries(s.deaths || {})) { add(deaths, f, n); nd += n; }
  const hours = mins.reduce((a, b) => a + b, 0) / 60;
  out.push(`## What felled them (${nd} times, ${hours > 0 ? Math.round((nd / hours) * 10) / 10 : 0} an hour)`, '', ...(nd ? top(deaths).map(([f, n]) => `- ${f}: ${n}`) : ['- nothing']), '');
  const cls = {};
  for (const s of sessions) add(cls, s.cls || '?');
  out.push('## Classes played', '', ...top(cls).map(([c, n]) => `- ${c}: ${n} visits`), '');
  // what they said
  const kinds = { bug: 'Bugs', confusing: 'Confusing', idea: 'Ideas', loved: 'Loved' };
  out.push(`## What testers said (${feedback.length})`, '');
  for (const k of Object.keys(kinds)) {
    const list = feedback.filter((f) => f.kind === k).sort((a, b) => String(b.at).localeCompare(String(a.at)));
    if (!list.length) continue;
    out.push(`### ${kinds[k]} (${list.length})`, '');
    for (const f of list) out.push(`- ${String(f.text).replace(/\s+/g, ' ')} _(${f.name || '?'}, ${f.cls || '?'} level ${f.level ?? '?'}, ${f.map || '?'}${f.fps ? `, ${f.fps} fps` : ''}, ${String(f.at || '').slice(0, 16).replace('T', ' ')})_${Array.isArray(f.files) && f.files.length ? `\n  - files (in feedback-files/): ${f.files.map((n) => '`' + String(n).replace(/[^0-9A-Za-z_.-]/g, '') + '`').join(', ')}` : ''}`); // (1.103) the pictures and clips sent with it
    out.push('');
  }
  return out.join('\n');
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname)) {
  const dir = process.argv[2] || '.';
  console.log(report(readLines(path.join(dir, 'sessions.jsonl')), readLines(path.join(dir, 'feedback.jsonl'))));
}
