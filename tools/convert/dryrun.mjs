// The dry run of the one conversion (src/sim/convert200.js): what every hero would keep and lose if rebirth went and
// Wishborne and Beyond levels became real levels 101 to 200. It reads saves and prints a report. It writes nothing
// but the report, and changes no save.
//
//   node tools/convert/dryrun.mjs                      the six example heroes (made up here, to show the range)
//   node tools/convert/dryrun.mjs save.json ...        saves exported from the game
//   node tools/convert/dryrun.mjs /var/lib/afterwish   a server's data folder: every character in chars/*.json
//   ... --md report.md                                  also write the report as Markdown
//   ... --live /path/to/live/afterwish                  weigh "before" in the live game (a checkout of main): without
//                                                       it the report has "after" only
//
// (level 200, as built) "After" is the hero as this branch loads it: the World converts the save as it loads
// (sim/convert200.js), so its Combat Power counts everything the new levels and Hyper Stats add, and the gear's new
// numbers (crit and haste toned down, attack up). "Before" is the same save in the live game.
//
// For Ko Ko to run on the server himself: it reads chars/*.json only (never accounts.json, which holds the sign-in
// details), and the report names no account: heroes are numbered.
import fs from 'node:fs';
import path from 'node:path';
import { World } from '../../src/sim/world.js';
import { CONFIG } from '../../src/config.js';
import { steadyRatings } from '../../src/power.js';
import { convert200, WISH_PER_LEVEL } from '../../src/sim/convert200.js';
import { hyperPointsAt, hyperFree, hyperNextCost } from '../../src/sim/hyper.js';
import { geared } from '../../test/balance.mjs';

const args = process.argv.slice(2);
const mdAt = args.indexOf('--md');
const mdFile = mdAt >= 0 ? args[mdAt + 1] : null;
const liveAt = args.indexOf('--live');
const liveRoot = liveAt >= 0 ? args[liveAt + 1] : null;
const paths = args.filter((a, i) => a !== '--md' && i !== mdAt + 1 && a !== '--live' && i !== liveAt + 1);

/** Six made-up heroes, from a first life to the most a hero can have, so the report shows the whole range. */
export function examples(make = geared) {
  // (level 200) with the live game given, its own gear rules make the heroes (as they are in players' bags today)
  const hero = (name, cls, level, rarity, extra) => ({ name, save: Object.assign(make(cls, level, rarity), { cls, job1: true }, extra) });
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

/** A hero's Combat Power, standing in Haven, from a save (a copy: the World converts what it loads). */
/** (level 200) Hyper Stat points spent as an ordinary player might: the cheapest next point among the damage stats, then Health. */
export function hyperBuild(level) {
  const hs = {}, order = ['crit', 'critDmg', 'boss', 'dmg', 'att', 'hp'];
  for (;;) {
    let best = null;
    for (const k of order) { const c = hyperNextCost(hs, k); if (c != null && c <= hyperFree(level, hs) && (!best || c < best.c)) best = { k, c }; }
    if (!best) return hs;
    hs[best.k] = (hs[best.k] || 0) + 1;
  }
}
function powerOf(G, save, after = false) {
  const copy = JSON.parse(JSON.stringify(save));
  const w = new G.World({ seed: 1, mode: 'explore', cls: save.cls || 'warrior', save: copy });
  if (after && w.player.level > 100) { w.player.hyper = hyperBuild(w.player.level); w.recalcStats(); }
  // (skills rework) the skill page by job gives every point back once: spent as a player pressing Auto Assign would
  const also = [];
  if (after && w.tree && w.tree()) { if (w.player.treeRefund) also.push('skill points given back'); w.command({ type: 'autoTalents' }); }
  if (after && save.autoScrapAt != null && w.player.autoScrapAt == null) also.push('auto-scrap off');
  if (after && w.player.tiersOpen && Object.keys(w.player.tiersOpen).length) also.push(`crafting open to tier ${Math.max(...Object.keys(w.player.tiersOpen).map(Number))}`);
  w.step(G.CONFIG.TICK);
  const r = G.steadyRatings(w), p = w.player;
  return { cp: r.cp, might: r.might, resolve: r.resolve, level: p.level, crit: p.stats.crit, haste: p.stats.haste, dps: bossDps(G, JSON.parse(JSON.stringify(save)), after), also };
}
/**
 * (14 December) Combat Power is no longer a fair measure between the two games (it weighed crit and haste that piled up
 * late): what each hero deals to a boss that stands still, 60 seconds, every skill pressed as it comes back.
 */
function bossDps(G, save, after) {
  const w = new G.World({ seed: 2, mode: 'explore', cls: save.cls || 'warrior', save });
  const p = w.player;
  if (after && p.level > 100) { p.hyper = hyperBuild(p.level); w.recalcStats(); }
  if (after && w.tree && w.tree()) w.command({ type: 'autoTalents' });
  w.step(G.CONFIG.TICK);
  try { w.loadMap('spire', 'x'); } catch { return 0; }
  if (w.map) w.map.safe = false;
  for (const e of w.enemies) e.dead = true;
  w.enemies = [];
  const e = w.spawnEnemy('boss3', { x: p.x + 3, z: p.z, level: Math.min(200, p.level) });
  e.maxHp = e.hp = 1e15; e.state = 'recover'; e.t = 1e9;
  p.autoAttack = true; w.command({ type: 'attack', id: e.id });
  const keys = ['en2', 'r', 'w', 'en1', 'b1', 'x', 'b2', 'c', 'z', 'q', 'b3', 'e'];
  for (let i = 0; i < 60 * 60; i++) {
    if (i % 6 === 0) for (const k of keys) if (w.kit[k] && !w.kit[k].passive && !(p.cd[k] > 0) && w.abilityUnlocked(k)) { w.command({ type: 'cast', slot: k, x: e.x, z: e.z }); break; }
    if (e.state !== 'stunned') { e.state = 'recover'; e.t = 1e9; }
    w.step(G.CONFIG.TICK);
    p.hp = p.stats.maxHp; if (p.stats.maxMp) p.mp = p.stats.maxMp;
  }
  return (1e15 - e.hp) / 60;
}
const HERE = { World, CONFIG, steadyRatings };
/** The live game's World, from a checkout of it (its own modules: nothing shared with this branch). */
export async function liveGame(root) {
  if (!root) return null;
  const [wm, cm, pm, bm] = await Promise.all([import(`${root}/src/sim/world.js`), import(`${root}/src/config.js`), import(`${root}/src/power.js`), import(`${root}/test/balance.mjs`)]);
  return { World: wm.World, CONFIG: cm.CONFIG, steadyRatings: pm.steadyRatings, geared: bm.geared };
}

export function report(heroes, live = null) {
  const rows = [];
  for (const h of heroes) {
    let before = null, after = null, err = null;
    const receipt = convert200(h.save).receipt;
    // each side on its own, and where it broke (file and line), so a hero that cannot be weighed says why
    const where = (e) => { const m = String((e && e.stack) || '').split('\n').slice(1, 4).map((l) => (l.match(/([a-z0-9_.-]+\.m?js):(\d+)/i) || []).slice(1, 3).join(':')).filter(Boolean).join(' < '); return `${String((e && e.message) || e).slice(0, 100)} (${m})`; };
    try { if (live) before = powerOf(live, h.save); } catch (e) { err = 'before: ' + where(e); }
    try { after = powerOf(HERE, h.save, true); } catch (e) { err = (err ? err + '; ' : '') + 'after: ' + where(e); }
    if (err && (!before || !after)) { before = before && after ? before : null; after = after || null; }
    rows.push({ name: h.name, receipt, before, after, err });
  }
  return rows;
}

const pct = (a, b) => (a && b ? `${b >= a ? '+' : '−'}${Math.abs(Math.round((b / a - 1) * 100))}%` : '');
const num = (n) => Math.round(n).toLocaleString('en-US');

export function markdown(rows) {
  const L = [];
  L.push('| Hero | Level today | Becomes | Hyper Stat points | Rebirths | Loses | Starborn Legacy | Keeps | Boss damage a second | Also | Combat Power | Crit, haste |');
  L.push('| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |');
  for (const r of rows) {
    const c = r.receipt, lv = c.level;
    const today = lv.was < 100 ? `${lv.was}` : `100${lv.wishborne ? `, Wishborne ${num(lv.wishborne)}` : ''}${lv.beyond ? `, Beyond ${lv.beyond}` : ''}`;
    const becomes = lv.becomes === lv.was ? `${lv.becomes} (no change)` : `${lv.becomes}${lv.carry ? ` and ${lv.carry}% of the next` : ''} (from ${lv.from === 'beyond' ? 'Beyond levels' : 'Wishborne levels'})`;
    const pts = lv.becomes > 100 ? `${num(hyperPointsAt(lv.becomes))} (to spend; Wish points were ${num(c.statPoints.wishPointsWere)})` : c.statPoints.wishPointsWere ? `0 (had ${num(c.statPoints.wishPointsWere)} Wish points)` : '';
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
    const dps = r.err ? '' : r.before ? `${num(r.before.dps)} to ${num(r.after.dps)} (${pct(r.before.dps, r.after.dps)})` : `${num(r.after.dps)}`;
    const also = r.err ? '' : (r.after.also || []).join('; ');
    const cp = r.err ? `could not be weighed: ${r.err}` : r.before ? `${num(r.before.cp)} to ${num(r.after.cp)} (${pct(r.before.cp, r.after.cp)})` : `${num(r.after.cp)}`;
    const ch = r.err ? '' : r.before ? `${Math.round(r.before.crit)}% to ${Math.round(r.after.crit)}%; ${Math.round(r.before.haste)} to ${Math.round(r.after.haste)}` : `${Math.round(r.after.crit)}%; ${Math.round(r.after.haste)}`;
    L.push(`| ${r.name} | ${today} | ${becomes} | ${pts} | ${c.rebirths || ''} | ${lost.join('; ')} | ${leg} | ${kept.join('; ')} | ${dps} | ${also} | ${cp} | ${ch} |`);
  }
  const moved = rows.filter((r) => r.receipt.level.becomes !== r.receipt.level.was).length, reborn = rows.filter((r) => r.receipt.rebirths > 0).length;
  const weaker = rows.filter((r) => r.before && r.after && r.after.cp < r.before.cp * 0.995).length, stronger = rows.filter((r) => r.before && r.after && r.after.cp > r.before.cp * 1.005).length;
  const dWeaker = rows.filter((r) => r.before && r.after && r.after.dps < r.before.dps * 0.95).length, dStronger = rows.filter((r) => r.before && r.after && r.after.dps > r.before.dps * 1.05).length;
  L.push('');
  L.push(`${rows.length} heroes: ${moved} would change level, ${reborn} have been reborn.` + (rows.some((r) => r.before) ? ` By boss damage (60 s, within 5%): ${dWeaker} weaker, ${dStronger} stronger, ${rows.length - dWeaker - dStronger} the same. By Combat Power: ${weaker} weaker, ${stronger} stronger, ${rows.length - weaker - stronger} the same.` : ''));
  L.push('');
  L.push(`"Before" is the save in the live game; "after" is the same save as the level-200 build loads it (converted as it loads): its new levels, the base stats they add and their Hyper Stat points (spent as an ordinary player might: the cheapest next point among Crit Rate, Crit Damage, Boss Damage, Damage, Attack, then Health), the gear's new numbers (Crit Chance and Ability Haste toned down and no longer raised by upgrades, Attack and Spell Power up), and no rebirth perks. Combat Power is the game's own measure; a hero's real damage depends on how it plays.`);
  return L.join('\n');
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const live = await liveGame(liveRoot);
  const rows = report(paths.length ? load() : examples(live ? live.geared : geared), live);
  const md = markdown(rows);
  console.log(md);
  if (mdFile) fs.writeFileSync(mdFile, md + '\n');
}
