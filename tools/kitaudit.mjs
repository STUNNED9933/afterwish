// (2.37.0) Every skill of every subclass, measured. Ko Ko, 24 Dec: "I know that the current kits are far from perfect ... when i say
// recursively improve i don't mean just simply playtesting forever without anyways to actually spot issues precisely."
// For each key: its share of the damage, how often an average player presses it, and what is lost, on a boss and on packs, when it is
// never pressed (a skill that can be left out and nothing changes is not doing a job). Writes docs/kitaudit.json.
//   node tools/kitaudit.mjs            LEVELS=60,100,200 SEEDS=3 SECS=120 SPECS=windrunner,...
import { execFile } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
const repo = path.resolve(new URL('..', import.meta.url).pathname), OUT = process.env.OUT || repo + '/docs/kitaudit.json';
const { SPECS } = await import(repo + '/src/sim/talents.js');
const specs = process.env.SPECS ? process.env.SPECS.split(',') : Object.keys(SPECS), levels = (process.env.LEVELS || '60,100,200').split(',').map(Number);
const RUNG = { 30: [2, 0, 0], 60: [3, 0, 1], 100: [4, 5, 1], 150: [5, 5, 1], 200: [6, 10, 1] };
const run = (spec, level, off) => new Promise((res) => {
  const [r, p, j] = RUNG[level];
  execFile('node', [repo + '/test/bench-dps.mjs', spec], { env: { ...process.env, JSON: '1', AVG: '1', MID: '1', PCT1: '1', LEVEL: level, RARITY: r, PLUS: p, SEEDS: process.env.SEEDS || '3', SECS: process.env.SECS || '120', MOBS: '1', ...(j ? { JOB: '1' } : {}), ...(level >= 100 ? { ENL: '2' } : {}), ...(off ? { OFF: off } : {}) }, maxBuffer: 1 << 24 }, (e, out) => {
    const l = String(out).split('\n').find((x) => x.startsWith('JSON ')); res(l ? JSON.parse(l.slice(5)) : { err: String(e).slice(0, 200) });
  });
});
const KEYS = ['q', 'z', 'e', 'x', 'w', 'c', 'b1', 'b2', 'b3', 'en1', 'en2', 'r', 'fifth'], jobs = [], T = {};
for (const s of specs) for (const l of levels) for (const k of [null, ...KEYS]) { if ((k === 'fifth' && l < 200) || (/^en/.test(k || '') && l < 100)) continue; jobs.push(async () => { ((T[s] ||= {})[l] ||= {})[k || 'all'] = await run(s, l, k); }); }
let n = 0; const all = jobs.length;
await Promise.all([0, 1].map(async () => { while (jobs.length) { await jobs.shift()(); if (++n % 40 === 0) { console.log(`${n} of ${all}`); fs.writeFileSync(OUT, JSON.stringify(T)); } } }));
fs.writeFileSync(OUT, JSON.stringify(T));
