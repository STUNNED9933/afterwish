// (2.112.0) How easily each path gets to its follow-up skills. Ko Ko, 31 December 2026: "the way dawnwing triggers her follow up skills feels really bad compared to others as it takes so long. make sure all classes can use their follow up skill pretty easily".
//   node tools/lit.mjs [spec,spec]     LV=45 (or 75)      an average player who presses a lit key when they see it, one minute on a boss and three packs of eight
// (without the Limit Break: its keys are its own)
// first: seconds until a key first lights; used: follow-ups a minute; gap: the longest wait between two; on: how much of the time a key stands lit
import { execFile } from 'node:child_process';
import path from 'node:path';
const repo = path.resolve(new URL('..', import.meta.url).pathname), { LEDGER_SPECS } = await import(repo + '/src/sim/ledger.js'), LV = process.env.LV || '45', who = process.argv[2] ? process.argv[2].split(',') : LEDGER_SPECS;
const one = (s) => new Promise((res) => execFile('node', [repo + '/test/bench-dps.mjs', s], { env: { ...process.env, JSON: '1', AVG: '1', MID: '1', MOBS: '1', LIT: '1', LEVEL: LV, RARITY: '3', ALLNEW: '1', OFF: 'r' }, maxBuffer: 1e8 }, (e, out) => { const l = String(out).split('\n').find((x) => x.startsWith('JSON ')); res(l ? JSON.parse(l.slice(5)).lit : { bad: String(e) }); }));
const f = (L) => (L ? `first ${L.first == null ? ' none' : L.first.toFixed(1).padStart(5)}  a minute ${(L.used / L.t * 60).toFixed(1).padStart(5)}  longest ${Math.max(L.gap, L.t - L.last).toFixed(1).padStart(5)}  on ${Math.round(100 * L.on / L.t)}%` : 'none');
const q = who.slice(), R = {}; await Promise.all([0, 1].map(async () => { while (q.length) { const s = q.shift(); R[s] = await one(s); } }));
for (const s of who) console.log(s.padEnd(13), R[s].bad || `boss ${f(R[s].boss)}  |  packs ${f(R[s].pack)}`);
