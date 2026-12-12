// The dry run of the one conversion (src/sim/convert200.js): what every hero would keep and lose if rebirth went and
// Wishborne and Beyond levels became real levels 101 to 200. It reads saves and prints a report. It writes nothing
// but the report, and changes no save.
//
//   node tools/convert/dryrun.mjs                      the six example heroes (made up here, to show the range)
//   node tools/convert/dryrun.mjs save.json ...        saves exported from the game
//   node tools/convert/dryrun.mjs /var/lib/afterwish   a server's data folder: every character in chars/*.json
//   ... --md report.md                                  also write the report as Markdown
//
// For Ko Ko to run on the server himself: it reads chars/*.json only (never accounts.json, which holds the sign-in
// details), and the report names no account: heroes are numbered.
import fs from 'node:fs';
import path from 'node:path';
import { World } from '../../src/sim/world.js';
import { CONFIG } from '../../src/config.js';
import { steadyRatings } from '../../src/power.js';
import { convert200, previewToday, WISH_PER_LEVEL } from '../../src/sim/convert200.js';
import { geared } from '../../test/balance.mjs';

const args = process.argv.slice(2);
const mdAt = args.indexOf('--md');
const mdFile = mdAt >= 0 ? args[mdAt + 1] : null;
const paths = args.filter((a, i) => a !== '--md' && i !== mdAt + 1);

/** Six made-up heroes, from a first life to the most a hero can have, so the report shows the whole range. */
export function examples() {
  const hero = (name, cls, level, rarity, extra) => ({ name, save: Object.assign(geared(cls, level, rarity), { cls, job1: true }, extra) });
  const plus = (save, n) => { for (const s in save.equipped) if (save.equipped[s]) save.equipped[s].plus = n; return save; };
  const out = [
    hero('A first life, level 62', 'archer', 62, 3, { spec: 'windrunner' }),
    hero('Level 100, never reborn, Wishborne 40', 'mage', 100, 4, { spec: 'pyromancer', wish: 40, wishStats: { might: 30, vigor: 10 } }),
    hero('Reborn once: Starborn 10, Wishborne 180', 'warrior', 100, 5, { spec: 'berserker', wish: 180, wishStats: { might: 130, vigor: 50 }, acctRebirths: 1, rebirth: { n: 1, marks: 3, perks: { starborn: 10, study: 5, pockets: 2 }, ember: 20, essence: 60, memories: { weapon: { slot: 'weapon', rarity: 5, plus: 6 } } } }),
    hero('Reborn 4 times: Starborn 50, Wishborne 700, Beyond 35', 'rogue', 100, 5, { spec: 'assassin', wish: 700, wishStats: { might: 500, vigor: 150, keen: 50 }, beyond: 35, acctRebirths: 4, rebirth: { n: 4, marks: 12, perks: { starborn: 50, study: 15, fortune: 10, luck: 6, head: 5, pockets: 6, wishes: 6 }, ember: 85, deepMax: 7, essence: 400 } }),
    hero('A veteran: every perk at its cap, Wishborne 1,000, Beyond 100', 'warrior', 100, 6, { spec: 'bulwark', wish: 1000, wishStats: { might: 700, vigor: 300 }, beyond: 100, acctRebirths: 10, rebirth: { n: 10, marks: 0, perks: { starborn: 100, study: 30, fortune: 30, luck: 12, head: 15, pockets: 12, wishes: 12 }, ember: 160, deepMax: 10, essence: 2500, ng: 3 } }),
    hero('The most there is: Fourth Job, Wishborne 2,000, Beyond 100, gear +10', 'mage', 100, 6, { spec: 'pyromancer', job: { pyromancer: true }, wish: 2000, wishStats: { might: 1500, vigor: 500 }, beyond: 100, acctRebirths: 12, rebirth: { n: 12, marks: 40, perks: { starborn: 100, study: 30, fortune: 30, luck: 12, head: 15, pockets: 12, wishes: 12 }, ember: 200, deepMax: 10, essence: 6000 } }),
  ];
  plus(out[2].save, 6); plus(out[3].save, 8); plus(out[4].save, 9); plus(out[5].save, 10);
  return out;
}

function load() {
  if (!paths.length) return examples();
  const out = [];
  let n = 0;
  for (const p of paths) {
    const st = fs.statSync(p);
    const files = st.isDirectory() ? (fs.existsSync(path.join(p, 'chars')) ? fs.readdirSync(path.join(p, 'chars')).filter((f) => f.endsWith('.json')).map((f) => path.join(p, 'chars', f)) : fs.readdirSync(p).filter((f) => f.endsWith('.json') && f !== 'accounts.json').map((f) => path.join(p, f))) : [p];
    for (const f of files) {
      let data;
      try { data = JSON.parse(fs.readFileSync(f, 'utf8')); } catch { continue; }
      // a character file is { cls: save }; an exported save is the save itself
      const saves = data && data.v && data.level ? [[data.cls || 'hero', data]] : Object.entries(data || {}).filter(([, s]) => s && typeof s === 'object' && s.level);
      for (const [cls, save] of saves) out.push({ name: `Hero ${++n} (${save.cls || cls})`, save: Object.assign({ cls: save.cls || cls }, save) });
    }
  }
  return out;
}

/** A hero's Combat Power, standing in Haven, from a save. */
function powerOf(save) {
  const w = new World({ seed: 1, mode: 'explore', cls: save.cls || 'warrior', save });
  w.step(CONFIG.TICK);
  const r = steadyRatings(w);
  return { cp: r.cp, might: r.might, resolve: r.resolve };
}

export function report(heroes) {
  const rows = [];
  for (const h of heroes) {
    let before = null, after = null, err = null, receipt = null;
    try {
      before = powerOf(h.save);
      const pv = previewToday(h.save);
      receipt = pv.receipt;
      after = powerOf(pv.today);
    } catch (e) { err = String(e && e.message || e).slice(0, 120); }
    rows.push({ name: h.name, receipt: receipt || convert200(h.save).receipt, before, after, err });
  }
  return rows;
}

const pct = (a, b) => (a && b ? `${b >= a ? '+' : '−'}${Math.abs(Math.round((b / a - 1) * 100))}%` : '');
const num = (n) => Math.round(n).toLocaleString('en-US');

export function markdown(rows) {
  const L = [];
  L.push('| Hero | Level today | Becomes | Stat points | Rebirths | Loses | Starborn Legacy | Keeps | Combat Power |');
  L.push('| --- | --- | --- | --- | --- | --- | --- | --- | --- |');
  for (const r of rows) {
    const c = r.receipt, lv = c.level;
    const today = lv.was < 100 ? `${lv.was}` : `100${lv.wishborne ? `, Wishborne ${num(lv.wishborne)}` : ''}${lv.beyond ? `, Beyond ${lv.beyond}` : ''}`;
    const becomes = lv.becomes === lv.was ? `${lv.becomes} (no change)` : `${lv.becomes}${lv.carry ? ` and ${lv.carry}% of the next` : ''} (from ${lv.from === 'beyond' ? 'Beyond levels' : 'Wishborne levels'})`;
    const pts = c.statPoints.become ? `${c.statPoints.become}, worth ${num(c.statPoints.worthInWishPoints)} Wish points (had ${num(c.statPoints.wishPointsWere)})` : c.statPoints.wishPointsWere ? `0 (had ${num(c.statPoints.wishPointsWere)} Wish points)` : '';
    const lost = [];
    if (c.lost.damageAndHealthPct) lost.push(`Starborn +${c.lost.damageAndHealthPct}% damage and health`);
    if (c.lost.expPct) lost.push(`+${c.lost.expPct}% EXP`);
    if (c.lost.goldPct) lost.push(`+${c.lost.goldPct}% gold`);
    if (c.lost.betterDropsPct) lost.push(`${c.lost.betterDropsPct}% better drops`);
    if (c.lost.ember) lost.push(`${c.lost.ember} Ember`);
    if (c.lost.starmarksUnspent) lost.push(`${c.lost.starmarksUnspent} unspent Starmarks`);
    if (c.lost.newGamePlus) lost.push(`New Game+ ${c.lost.newGamePlus}`);
    const leg = c.legacy ? `${num(c.legacy.sand)} Sand, ${c.legacy.wards} Ward${c.legacy.wards === 1 ? '' : 's'}, ${c.legacy.favours} Favour${c.legacy.favours === 1 ? '' : 's'}${c.legacy.gearRaised.length ? `, ${c.legacy.gearRaised.length} worn piece${c.legacy.gearRaised.length === 1 ? '' : 's'} to +10` : ''}` : '';
    const kept = [];
    if (c.kept.bagSlots) kept.push(`${c.kept.bagSlots} bag slots`);
    if (c.kept.depthsOpenTo) kept.push(`the Deep to Depth ${c.kept.depthsOpenTo}`);
    if (c.kept.essence || c.memoriesRefunded.essence) kept.push(`${num(c.kept.essence + c.memoriesRefunded.essence)} Echo Essence${c.memoriesRefunded.essence ? ` (${c.memoriesRefunded.essence} refunded)` : ''}`);
    const cp = r.err ? `could not be weighed: ${r.err}` : `${num(r.before.cp)} to ${num(r.after.cp)} (${pct(r.before.cp, r.after.cp)})`;
    L.push(`| ${r.name} | ${today} | ${becomes} | ${pts} | ${c.rebirths || ''} | ${lost.join('; ')} | ${leg} | ${kept.join('; ')} | ${cp} |`);
  }
  const moved = rows.filter((r) => r.receipt.level.becomes !== r.receipt.level.was).length, reborn = rows.filter((r) => r.receipt.rebirths > 0).length;
  const weaker = rows.filter((r) => r.before && r.after && r.after.cp < r.before.cp * 0.995).length, stronger = rows.filter((r) => r.before && r.after && r.after.cp > r.before.cp * 1.005).length;
  L.push('');
  L.push(`${rows.length} heroes: ${moved} would change level, ${reborn} have been reborn. By Combat Power as today's game counts it: ${weaker} weaker, ${stronger} stronger, ${rows.length - weaker - stronger} the same.`);
  const gifted = rows.filter((r) => r.receipt.statPoints.worthInWishPoints > r.receipt.statPoints.wishPointsWere + WISH_PER_LEVEL);
  if (gifted.length) L.push(`${gifted.length} would have more stat points than the Wish points they earned, because their Beyond levels are ahead of their Wishborne levels (a level's stat point comes with the level, however the level was reached).`);
  L.push(`Combat Power here is before levels 101 to 200 add anything (they are not built): it weighs rebirth going, the Legacy's +10 gear, and Wish points re-counted as stat points (${WISH_PER_LEVEL} Wish points each).`);
  return L.join('\n');
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const rows = report(load());
  const md = markdown(rows);
  console.log(md);
  if (mdFile) fs.writeFileSync(mdFile, md + '\n');
}
