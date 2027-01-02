// (2.106.0) Q is a good part of what every path does to a boss (sim/bossq.js), measured on an average player's fight. node test/bossq.test.mjs
import { execFileSync } from 'node:child_process';
import { bossQ, packQ, qShare, Q_SHARE, BOSS_Q } from '../src/sim/bossq.js';
import { LEDGER_SPECS } from '../src/sim/ledger.js';
let good = 0; const bad = [], ok = (c, w) => { if (c) good++; else bad.push(w); };
for (const s of LEDGER_SPECS) { ok(Array.isArray(Q_SHARE[s]) && Q_SHARE[s].length === 6, `${s} is in the table`); for (const lv of [30, 77, 130, 200]) { const q = qShare(s, lv), a = bossQ(s, lv, 'q'), b = bossQ(s, lv, 'z'); ok(Math.abs(q * a + (1 - q) * b - 1) < 1e-9, `${s} at ${lv}: the whole is as it was`); ok(a >= 1 && a <= BOSS_Q.most + 1e-9 && b <= 1 && b > 0.64, `${s} at ${lv}: Q more, the rest no less than two thirds (${a.toFixed(2)}, ${b.toFixed(2)})`); } }
ok(bossQ(null, 50, 'q') === 1, 'no path yet: nothing changes');
const out = execFileSync('node', ['tools/bossq.mjs'], { env: { ...process.env, RUNGS: '3,5', SEEDS: '1' }, encoding: 'utf8' });
for (const s of LEDGER_SPECS) { const m = out.match(new RegExp('^' + s + '\\s+([\\d.]+)\\s+([\\d.]+)', 'm')); ok(m && m[1] >= 0.25 && m[2] >= 0.25, `${s}: (2.125.0) Q is at least a quarter of what it does to a boss at 100 and 200 (${m && m[1]}, ${m && m[2]})`); }
{ const { alone } = await import('../tools/qalone.mjs'); for (const [s, lv] of [['whalesinger', 30], ['assassin', 30], ['assassin', 60], ['samurai', 60], ['corsair', 60], ['soulstitcher', 60], ['bulwark', 60], ['leymage', 30]]) { const t = [3, 11, 23].map((q) => alone(s, lv, 8, 'q', q).t).sort((a, b) => a - b)[1]; ok(t <= 4.3, `${s} at ${lv}: (2.127.0) eight ordinary enemies with nothing but Q, in about three seconds and a half (${t.toFixed(1)})`); } ok(packQ('berserker', 60) === 1 && packQ(null, 60) === 1 && packQ('whalesinger', 20) === 1, 'and nobody else changes'); }
console.log(bad.length ? '   FAIL ' + bad.join('\n   FAIL ') : '', `\nQ on bosses: ${good} passed, ${bad.length} failed`); process.exit(bad.length ? 1 : 0);
