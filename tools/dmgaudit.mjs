// (2.16.0) The damage audit: every blow each subclass lands on a real boss, checked for numbers that are wrong rather
// than merely high or low (the ledger, sim/ledger.js, evens the totals; this looks inside them). For each subclass at
// each of the ledger's rungs it plays the rung's boss as the average player (tools/bossttk.mjs fight) and records
// each blow: which skill, how much, against how much health. It fails on:
//   - a blow that is not a finite number above zero (NaN, Infinity, a negative "heal by damage");
//   - one blow over half a boss's health (no % health damage on bosses: a one-shot is a bug, not a build); a blow over
//     15% is listed (the Sharpshooter's Sky Lance is 15-37%: a nuke on a long cooldown, by design);
//   - one skill that is over 90% of a subclass's damage (a kit that is one button, its other skills decoration);
//   - a blow over 20 times its skill's usual blow, each measured against the damage the skill asked for (the hero's own
//     multipliers are the same blow to blow: a crit, the Break and a boon together come to about 3, a fully held
//     charge to 10-15; more is a multiplier stacking where it should not). Blows inside blows (an echo, a proc) count on their own.
// It lists (without failing) the skills that acted and dealt nothing: utility, or a hit that never lands.
//   node tools/dmgaudit.mjs            RUNGS=60,150 SPECS=berserker,... SEED=11   (writes docs/damage-audit.md)
import { World } from '../src/sim/world.js';
import { SPECS as ALL } from '../src/sim/talents.js';
import { ENEMIES } from '../src/sim/defs.js';
import { LEDGER_SPECS } from '../src/sim/ledger.js';
import { fight } from './bossttk.mjs';
import fs from 'node:fs';

export const AUDIT = { oneBlow: 0.5, oneSkill: 0.9, spike: 20, note: 0.15 }; // (fails; `note`: a blow over 15% of a boss's health is listed)
// the boss each rung is played on: a road boss of about that level, with Bossing 2.0's mechanics
const RUNG_BOSS = { 30: 'wardengate', 60: 'sickroom', 100: 'undercourt', 150: 'laststep', 200: 'laststep' }; // (no Bossing 2.0 room past 155: the last rung plays the Stairwarden at 200)

let LOG = null; // the fight being recorded
const STACK = []; // blows inside blows (an echo, a proc): each counts its own damage, not what it set off
const hit0 = World.prototype.hitEnemy;
World.prototype.hitEnemy = function (e, base, opts = {}) {
  if (!LOG || !e || !e.def || !e.def.boss) return hit0.call(this, e, base, opts);
  const before = e.hp, frame = { inner: 0 };
  const F = opts.source === 'r' && this.player.finaleHit, end = F && this.time <= F.until ? F.mult : 1; // (2.78.0) a form's finale is meant to be many times the blow it is made of (forms.js FINALE): on a Broken boss, a critical one read as a fault
  STACK.push(frame);
  let r;
  try { r = hit0.call(this, e, base, opts); } finally { STACK.pop(); }
  const all = before - Math.max(0, e.hp), dmg = all - frame.inner; // (past zero is overkill: no part of the fight)
  if (STACK.length) STACK[STACK.length - 1].inner += all;
  if (before <= 0) return r; // a blow on a boss already at nothing (it falls this step): the clamp to 0 is no blow
  if (dmg !== 0 || !Number.isFinite(e.hp)) {
    const k = opts.dot ? 'over time' : opts.basic ? 'basic' : opts.source || 'other';
    (LOG.by[k] = LOG.by[k] || []).push(dmg);
    if (base > 0 && dmg > 0 && e.hp > 0) (LOG.ratio[k] = LOG.ratio[k] || []).push(dmg / base / end); // (a killing blow is cut short: no ratio)
    if (!Number.isFinite(dmg) || dmg < -1 || !Number.isFinite(e.hp) || base < 0) LOG.bad.push(`${k}: ${dmg} (hp ${e.hp})`);
    LOG.maxHp = Math.max(LOG.maxHp, e.maxHp || 0);
  }
  return r;
};
const emit0 = World.prototype.emit;
World.prototype.emit = function (type, data) {
  if (LOG && data && typeof data.slot === 'string' && (!this.cur || !this.cur.pid)) LOG.acted.add(data.slot);
  return emit0.call(this, type, data);
};


const median = (a) => { const s = a.slice().sort((x, y) => x - y), n = s.length; return n ? (s[(n - 1) >> 1] + s[n >> 1]) / 2 : 0; };

export function audit(spec, mapId, seed = 11, level = 0) {
  LOG = { by: {}, ratio: {}, bad: [], acted: new Set(), maxHp: 0 };
  const r = fight(spec, mapId, level ? { seed, level } : { seed }); // (a level: the hero and boss at it, past the room's own)
  const L = LOG;
  LOG = null;
  if (!r) return null;
  const total = Object.values(L.by).reduce((a, v) => a + v.reduce((x, y) => x + Math.max(0, y), 0), 0);
  const rows = Object.entries(L.by).map(([k, v]) => {
    const sum = v.reduce((x, y) => x + Math.max(0, y), 0), max = Math.max(...v);
    return { k, n: v.length, share: sum / Math.max(1, total), max, maxOfHp: max / Math.max(1, L.maxHp), spike: L.ratio[k] && L.ratio[k].length >= 4 ? Math.max(...L.ratio[k]) / median(L.ratio[k]) : 0 };
  }).sort((a, b) => b.share - a.share);
  const fails = [...L.bad.slice(0, 3)];
  for (const x of rows) {
    if (x.maxOfHp > AUDIT.oneBlow) fails.push(`${x.k}: one blow ${(100 * x.maxOfHp).toFixed(0)}% of the boss's health`);
    if (x.share > AUDIT.oneSkill && x.k !== 'basic') fails.push(`${x.k}: ${(100 * x.share).toFixed(0)}% of all damage`);
    if (x.spike > AUDIT.spike) fails.push(`${x.k}: a blow ${x.spike.toFixed(1)}x its usual blow`);
  }
  const big = rows.filter((x) => x.maxOfHp > AUDIT.note && x.maxOfHp <= AUDIT.oneBlow).map((x) => `${x.k} ${(100 * x.maxOfHp).toFixed(0)}%`);
  const silent = [...L.acted].filter((s) => !L.by[s] && s !== 'job' && s !== 'codex'); // (the job's and the Codex's own events carry a slot: not skills)
  return { spec, mapId, secs: r.secs, dead: r.dead, rows, fails, silent, big, spikiest: rows.reduce((m, x) => (x.spike > m.spike ? x : m), { k: '', spike: 0 }) };
}

if (process.argv[1] && process.argv[1].endsWith('dmgaudit.mjs')) {
  const rungs = (process.env.RUNGS || '30,60,100,150').split(',').map(Number);
  const specs = process.env.SPECS ? process.env.SPECS.split(',') : LEDGER_SPECS;
  const seed = Number(process.env.SEED) || 11;
  const out = ['# Damage audit', '', `Written by \`node tools/dmgaudit.mjs\` (${new Date().toISOString().slice(0, 10)}). Each subclass on a road boss of each rung's level, played as the average player. Fails: a blow that is not a positive number, one blow over ${AUDIT.oneBlow * 100}% of a boss's health (over ${AUDIT.note * 100}% is listed), one skill over ${AUDIT.oneSkill * 100}% of the damage, a blow over ${AUDIT.spike} times its skill's usual blow (each against the damage the skill asked for). Blows set off inside other blows count on their own.`, ''];
  let failed = 0;
  for (const lv of rungs) {
    const mapId = RUNG_BOSS[lv];
    if (!mapId) continue;
    out.push(`## Level ${lv}: ${mapId}`, '', '| Subclass | Fight | Top skills (share of damage) | Biggest blow vs its usual | Blows over 15% of the boss | Problems | Acted, dealt nothing |', '| --- | --- | --- | --- | --- | --- | --- |');
    for (const spec of specs) {
      const a = audit(spec, mapId, seed, lv >= 200 ? lv : 0);
      if (!a) { out.push(`| ${spec} | (no fight) | | | | | |`); continue; }
      failed += a.fails.length ? 1 : 0;
      const top = a.rows.slice(0, 4).map((x) => `${x.k} ${(100 * x.share).toFixed(0)}%`).join(', ');
      out.push(`| ${ALL[spec] ? ALL[spec].name : spec} | ${a.dead ? `${Math.round(a.secs)} s` : 'not won'} | ${top} | ${a.spikiest.k ? `${a.spikiest.k} ${a.spikiest.spike.toFixed(1)}x` : ''} | ${a.big.join(', ')} | ${a.fails.join('; ') || 'none'} | ${a.silent.join(', ') || ''} |`);
      console.log(`${String(lv).padStart(3)} ${spec.padEnd(13)} ${a.dead ? (Math.round(a.secs) + ' s').padStart(6) : ' lost '} ${a.fails.length ? 'FAIL ' + a.fails.join('; ') : 'ok'}${a.silent.length ? '  (silent: ' + a.silent.join(',') + ')' : ''}`);
    }
    out.push('');
  }
  fs.writeFileSync(new URL('../docs/damage-audit.md', import.meta.url), out.join('\n') + '\n');
  if (failed) process.exitCode = 1;
}
