// Balance report: a bot of the right level, in gear of that level, farms each map for a few minutes.
// Run with: node test/balance.mjs [class]
import { rotHold } from '../src/sim/rotation.js';
import { RKEY } from '../src/sim/rkeys.js'; // (2.68.0)
import { World } from '../src/sim/world.js';
import { CONFIG } from '../src/config.js';
import { MAPS, MAP_IDS } from '../src/sim/maps.js';
import { rollItem } from '../src/sim/items.js';
import { expToNext } from '../src/sim/defs.js';
import { USE } from '../src/sim/consumables.js';

export function geared(cls, level, rarity = 1, seed = 5) {
  let s = seed * 9301 + level;
  const rng = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  const equipped = {};
  for (const slot of ['weapon', 'helm', 'chest', 'boots', 'ring']) equipped[slot] = rollItem(rng, level, { minRarity: rarity, weights: [0, 0, 0, 0, 0, 0, 0].map((_, i) => (i === rarity ? 1 : 0)), slot, cls });
  // (1.104) and the potions a player of that level carries: the best each kind a provisioner sells them at their level
  // (it was the 15 Small Health Potions every hero starts with, a few % of a late hero's health each)
  const best = (k) => ['1', '2', '3', '4'].map((n) => k + n).filter((id) => USE[id] && USE[id].level <= level).pop();
  return { v: 2, cls, level, equipped, bag: [], skillPoints: level - 1, mana100: true, use: [{ id: best('hp'), n: 60 }, { id: best('mp'), n: 40 }] };
}

/** (gear rework) the keys the farm bot presses, in order (never E: it dodges with it) */
const BAR = process.env.FARMBAR ? process.env.FARMBAR.split(',') : ['q', 'w', 'r', 'z', 'x', 'c', 'b1', 'b2', 'b3', 'a', 's', 'd', 'f'];
/** (skills rework) a kit on the 2-minute rotation (sim/rotation.js): the burst first, the finisher kept for its end, the filler between */
const ROT_BAR = ['en2', 'w', 'en1', 'r', 'b1', 'x', 'b2', 'c', 'z', 'q', 'b3'];
/** (2.11.0) The recasts the bot presses: the class skills of 2.7 to 2.11 (Tripline is left out to trip; the R key has its own rule, rkWait). */
const BOT_RECAST = new Set(['flail', 'pick', 'swap', 'sigil', 'rend', 'comet', 'needles', 'gun' /* (2.82.0) 'moon' is left to run: a player waits for the blow */]);
/** (2.86.0) The second press of a skill that is only half done without it (Flush, Dragonline, Four Winds, Windfall, the Elder's charge): the slot to press now, as an ordinary player would, or null. */
const HALVES = { flush: 0.25, dline: 0.3, winds: 0.3, slip: 0.4, elder: 7, torrent: 1.7, upfall: 0.9, wide: 4.6, flash: 0.35, forb: 6.5, prism: 4, freeze: 3.4, whirl: 4.8 }; // (seconds after the press before it)
export function secondPress(w, p) {
  const R = p.sigRe, d = R && w.kit[R.slot]; if (R && R.ball && p.iceBall && !p.iceBall.run) return w.time > p.iceBall.until - 2.2 ? R.slot : null; if (!d || HALVES[d.sig] == null || p.dash || p.leap || p.dead) return null;
  const S = p.halfAt && p.halfAt.R === R ? p.halfAt : (p.halfAt = { R, at: w.time }); return w.time - S.at >= HALVES[d.sig] ? R.slot : null;
}
/** (2.68.0) The R key's second press (sim/rkeys.js) as an ordinary player makes it: is it too soon? (It was Earthsplitter's rule, fissureWait.) */
export function rkWait(w, p) {
  const R = p.rk, t = w.time - R.at, near = (r) => w.enemies.filter((e) => !e.dead && e.state !== 'spawn' && Math.hypot(e.x - p.x, e.z - p.z) - e.radius < r).length;
  if (p.leap || p.dash || R.riding || R.go) return true;
  if (R.k === 'fault') return !R.hit.length; // out of the crack once it has met someone
  if (R.k === 'flick') return !near(9);
  if (R.k === 'axe') return t < 2.6; // (2.81.0) most of its grinding first
  if (R.k === 'shield') return t < 0.5 || (p.ride && p.ride.hit.length < 2 && t < 1.1);
  if (R.k === 'ice') return t < 0.9;
  if (R.k === 'breath') return t < RKEY.breath.close + (Math.floor(R.at * 7) % 3 === 0 ? -0.2 : 0.02); // (two of three in time)
  if (R.k === 'orrery') return t < 3.2;
  if (R.k === 'dragon') return t < 3.4; // (2.86.0) Dragonback: most of the ride, then down on them
  return false;
}
export function farm({ cls = 'warrior', map, level, minutes = 4, parrySkill = 0.5, seed = 3, boss = false, rarity = 1, save = null, spec = null, job = false }) {
  const w = new World({ seed, mode: 'explore', cls, save: save || geared(cls, level, rarity) });
  const p = w.player;
  if (!w.tree()) for (let i = 0; i < 200; i++) for (const k of ['q', 'w', 'e', 'r', 'z', 'x', 'c'] /* (skills rework) each its own level */) if (p.skillPoints > 0) w.command({ type: 'rankUp', slot: k });
  if (w.tree() && !spec) { w.command({ type: 'autoTalents' }); w.step(CONFIG.TICK); } // (skills rework) on the skill page by job: auto-assign, as a hero who pressed it every level
  w.step(CONFIG.TICK);
  // (gear rework) spec: a hero in that subclass, its talents spent as autoTalents spends them (job: advanced in it too)
  if (spec) { w.command({ type: 'chooseSpec', id: spec }); w.step(CONFIG.TICK); w.command({ type: 'autoTalents' }); w.step(CONFIG.TICK); if (job) { p.job = { [spec]: 1 }; w.recalcStats(); } }
  // (skills rework) the subclass's own skills have levels of their own: what subclass points are left go there
  for (let i = 0; i < 40 && w.talentPoints() > 0; i++) for (const k of ['b1', 'b2', 'b3', 'en1', 'en2']) if (w.talentPoints() > 0) w.command({ type: 'rankUp', slot: k });
  w.step(CONFIG.TICK);
  w.loadMap(map, MAPS[map].portals[0].to);
  let r = seed * 7 + 1;
  const rnd = () => ((r = (r * 1664525 + 1013904223) >>> 0) / 4294967296);
  const out = { kills: 0, downs: 0, exp: 0, bossKills: 0, minHp: 1 };
  const ranged = w.basic.range > 5;
  // (1.104) a Doom circle (a boss's share of your health that nothing reduces: only a dash or a leap escapes it) is
  // dashed out of as often as the bot parries, when its E is ready. Before, lifesteal filled the bot back up between
  // them; there is none now.
  const seen = new Set(), dodge = new Set();
  for (let tick = 0; tick < minutes * 3600; tick++) {
    if (w.map.id !== map) { if (!p.dead && p.hp >= p.stats.maxHp * 0.95) { w.command({ type: 'travel', to: map }); w.runCommands(); if (w.map.id !== map) w.loadMap(map, MAPS[map].portals[0].to); } /* (gear rework) a map the Waygate does not reach (the Far Lands' lands): walked back to */ w.step(CONFIG.TICK); for (const ev of w.events) if (ev.type === 'playerDown') out.downs++; w.events.length = 0; continue; }
    let near = null, nd = 1e9;
    for (const e of w.enemies) { if (boss !== !!e.def.boss && boss) continue; if (!boss && e.def.boss) continue; if (e.trove) continue; /* (2.106.0) one that carries something of a trove cannot fall until its own rule is met: this player stood before one for a minute */ const d = Math.hypot(e.x - p.x, e.z - p.z); if (d < nd) { nd = d; near = e; } }
    for (const f of w.falls) {
      if (!(f.doom > 0) || seen.has(f) || f.x == null || Math.hypot(f.x - p.x, f.z - p.z) > f.r + 0.5) continue;
      seen.add(f);
      if (rnd() >= parrySkill) continue;
      dodge.add(f);
    }
    // just before it lands: Doom never touches a hero mid-dash
    for (const f of w.falls) if (f.doom > 0 && dodge.has(f) && f.dur - f.t < 0.25 && f.dur - f.t > 0.08 && p.cd.e <= 0 && w.abilityUnlocked('e') && Math.hypot(f.x - p.x, f.z - p.z) < f.r + 0.5) {
      const d = Math.hypot(p.x - f.x, p.z - f.z) || 1;
      w.command({ type: 'cast', slot: 'e', x: p.x + ((p.x - f.x) / d || 1) * 6, z: p.z + ((p.z - f.z) / d) * 6 });
    }
    if (tick % 20 === 0 && near && p.targetId !== near.id) w.command({ type: 'attack', id: near.id });
    for (const e of w.enemies) {
      if (e.state !== 'windup') continue;
      const remain = e.dur - e.t;
      if (e.atk.parryable && e.atk.shape !== 'shot' && e.cue && p.parryT <= 0 && remain < 0.2 && rnd() < parrySkill) w.command({ type: 'parry' });
      if (!e.atk.parryable && remain < 0.3 && p.cd.e <= 0 && rnd() < parrySkill) w.command(w.kit.e && w.kit.e.type === 'leap' ? { type: 'cast', slot: 'e', x: e.x, z: e.z } : { type: 'cast', slot: 'e', x: p.x - (e.x - p.x), z: p.z - (e.z - p.z) }); // (1.14: a leap that hits lands on it)
    }
    for (const pr of w.projectiles) if (pr.owner === 'enemy' && pr.parryable !== false && Math.hypot(pr.x - p.x, pr.z - p.z) < 2.2 && p.parryT <= 0 && rnd() < parrySkill) w.command({ type: 'parry' });
    { const k = near && secondPress(w, p); if (k) w.command({ type: 'cast', slot: k, x: near.x, z: near.z }); }
    if (p.rk && !rkWait(w, p)) { const e = near || p; w.command({ type: 'cast', slot: p.rk.slot, x: e.x, z: e.z }); } // (2.68.0) its second press when the time is right
    if (near && nd < (ranged ? 12 : process.env.LUNGEBOT ? 8 : 4)) { // (2.15.5) LUNGEBOT=1: a melee bot presses from lunge range, to measure sim/lunge.js
      // (gear rework) the whole bar, as a player presses it (it was Q, W and R: with haste they came back often enough to carry a fight)
      for (const k of (w.kit.en2 && w.kit.en2.burstBuff ? ROT_BAR : BAR)) if (w.kit[k] && !w.kit[k].passive && !(p.snare && p.snare.slot === k) /* (2.7.1) Tripline: a player farming alone leaves the rope out to trip (a yank brings the enemy to an archer's feet; a zip takes her out of the fight) */ && !(p.rk && p.rk.slot === k) && !(p.flail && p.flail.slot === k && w.time < p.flail.until - 0.3) /* (2.9.0) a player carves a few steps before the eruption, and swings a moment before the throw */ && !rotHold(w, k) /* (skills rework) the ultimate with the burst: sim/rotation.js */ && !w.kit[k].toggleForm && !(w.kit[k].type === 'bastion' && !boss) /* (the Bulwark's Hold the Line roots her: a boss's tool, not a farmer's) */ && (p.cd[k] <= 0 || (p.sigRe && p.sigRe.slot === k && w.time <= p.sigRe.until && p.castLock <= 0.05 && BOT_RECAST.has(w.kit[k].sig))) /* (2.11.0) or its second press is waiting (a recast comes while the skill is on its wait: the bot never pressed one before). Only the class skills of 2.7 to 2.11: pressing the older subclass recasts at once (the Samurai's Anchor, to his blade by the boss) cost Vesper's dodges */ && w.abilityUnlocked(k) && !(k === 'r' && w.kit.r && w.kit.r.toggle && p.frenzyOn)) { w.command({ type: 'cast', slot: k, x: near.x, z: near.z }); break; } // (1.14: a toggle left on stays on)
    }
    if (p.hp < p.stats.maxHp * 0.4) w.command({ type: 'potion' });
    w.step(CONFIG.TICK);
    for (const ev of w.events) {
      if (ev.type === 'death') { out.kills++; if (ev.boss) out.bossKills++; }
      if (ev.type === 'playerDown') out.downs++;
    }
    w.events.length = 0;
    if (!p.dead) out.minHp = Math.min(out.minHp, p.hp / p.stats.maxHp);
    if (!p.dead && out.lastHp != null && p.hp < out.lastHp) out.hurt = (out.hurt || 0) + (out.lastHp - p.hp) / p.stats.maxHp; // (level 200) health lost, in whole bars
    out.lastHp = p.dead ? null : p.hp;
    if (!Number.isFinite(p.x) || !Number.isFinite(p.hp)) throw new Error('bad state');
  }
  // EXP earned, counted in levels gained
  let lv = level, gained = 0;
  out.level = p.level; out.expFrac = p.exp / expToNext(p.level);
  out.levels = p.level - level + out.expFrac;
  out.wish = p.wish; out.tier = w.worldTier(); // (1.23: for the Wishborne pace)
  { const b = w.enemies.find((e) => e.def && e.def.boss && !e.dead); out.bossLeft = b ? +(b.hp / b.maxHp).toFixed(3) : 0; } // (gear rework) how much of a boss still stands
  return out;
}

if (process.argv[1].endsWith('balance.mjs')) {
  const cls = process.argv[2] || 'warrior';
  console.log(`class ${cls}: 4 minutes in each map at its middle level, Uncommon gear of that level, bot parries half the time`);
  for (const id of MAP_IDS) {
    const m = MAPS[id];
    if (m.safe) continue;
    const level = Math.min(99, m.level + Math.round(m.levelSpan / 2));
    const o = farm({ cls, map: id, level });
    const perLevel = o.levels > 0 ? (4 / o.levels).toFixed(1) : '-';
    console.log(`${m.name.padEnd(18)} hero ${String(level).padStart(2)}  kills ${String(o.kills).padStart(3)}  knocked out ${o.downs}x  lowest hp ${(o.minHp * 100).toFixed(0).padStart(3)}%  minutes per level ${perLevel}`);
  }
}
