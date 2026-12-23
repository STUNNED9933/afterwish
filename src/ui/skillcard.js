// (2.31.0) What a skill's hover says, as data: its numbers in one row (always the same boxes in the same order), and
// its combos one way. Ko Ko, 24 December 2026: "dmg calculation in skill descriptions especially are hard to read and
// inconsistent as some skills do not even show. please work on fixing them properly, maybe even maple style", and "the
// simple descriptions for hover in the skill UI is too long. the chain effects and etc take up too much space, just have
// a short description of what skills to chain in simple mode, and the detailed mode to have the actual effects but put
// it also more simply."
//
// Before this a skill could carry a skill pair (sim/pairs.js), a chain reaction (sim/chains.js), a follow-up
// (sim/follows.js) and the route every kit shares, each as a paragraph of its own. They are all "this skill, then that
// one, gives this": here each is one line, { a, b, me, short, long }, and the page draws them all the same way (key and
// icon, an arrow, key and icon, what you get). `short` is made from the rule's own numbers, so it cannot drift from it.
//
// No drawing here (ui/hud.js does that), so it can be checked without a page (test/skillcard.test.mjs).
import { PAIRS, pairRole } from '../sim/pairs.js';
import { REACTIONS } from '../sim/chains.js';
import { followOf, followInto } from '../sim/follows.js';
import { Q_FREE } from '../sim/rotation.js';

const pct = (x) => `${Math.round(x * 100)}%`;
const num = (x) => (Math.abs(x - Math.round(x)) < 1e-9 ? String(Math.round(x)) : String(Math.round(x * 10) / 10));
const secs = (x) => (x >= 10 ? String(Math.round(x)) : num(x));
const cap = (t) => { const s = String(t || '').trim(); return s ? s[0].toUpperCase() + s.slice(1) : s; };
const active = (kit, k) => !!(k && kit[k] && !kit[k].passive && !kit[k].bookPassive);

/** The route every kit shares (1.51): cast the second within 3 s of the first and it goes off at once, back 30% sooner. */
const ROUTE = [['e', 'q'], ['q', 'b1'], ['w', 'b2']];

/** A rule's own numbers, said in a few words. `mark` is what the class calls its mark ("Ley Marked"). */
function effects(r, mark = '') {
  const out = [];
  if (!r) return out;
  if (r.more) out.push(`+${pct(r.more)} damage`);
  if (r.share && r.leap && r.leap.most) out.push(`${pct(r.share)} to ${r.leap.most} more`);
  else if (r.share && r.radius) out.push(`${pct(r.share)} to all within ${num(r.radius)} m`);
  else if (r.share) out.push(`${pct(r.share)} to those near`);
  else if (r.leap && r.leap.most) out.push(`leaps to ${r.leap.most} more`);
  if (r.crit) out.push('always crits');
  const hold = typeof r.stun === 'number' ? r.stun : typeof r.hold === 'number' ? r.hold : 0;
  if (hold) out.push(`stun ${num(hold)} s`);
  else if (r.stun || r.hold) out.push('stun');
  if (Array.isArray(r.slow)) out.push(`slow ${pct(r.slow[0])}`);
  else if (typeof r.slow === 'number') out.push(`slow ${pct(r.slow > 1 ? r.slow / 100 : r.slow)}`);
  else if (r.slow) out.push('slow');
  if (r.pull || r.drag) out.push('pulls in');
  if (r.push || r.launch) out.push('knocks back');
  if (r.refund) out.push(`back ${num(r.refund)} s sooner`);
  if (r.cdAll) out.push(`all skills back ${num(r.cdAll)} s sooner`);
  if (r.prime || r.remark || r.marks) out.push(mark ? `leaves them ${mark}` : 'marks them');
  if (r.mend) out.push(typeof r.mend === 'number' ? `heals ${pct(r.mend)}` : 'heals you');
  if (r.burns) out.push('burns');
  if (r.frost) out.push('chills');
  if (r.echo) out.push(typeof r.echo === 'number' && r.echo < 1 ? `strikes again for ${pct(r.echo)}` : 'strikes again');
  if (r.burst) out.push('bursts');
  if (r.expose) out.push('exposes');
  if (r.taunt) out.push('taunts');
  if (r.mana) out.push(`${pct(r.mana)} mana back`);
  return out;
}
const said = (r, mark, fallback) => { const e = effects(r, mark); return e.length ? e.slice(0, 2).join(', ') : fallback; };

/** The slots whose blow sets up the class's chain reactions. */
function primers(RX) {
  if (!RX) return [];
  if (RX.mark && Array.isArray(RX.mark.slots)) return RX.mark.slots;
  if (RX.mark && RX.mark.slot) return [RX.mark.slot];
  return RX.primerSlot ? [RX.primerSlot] : [];
}

/**
 * Every combo this skill is part of: `a` then `b` (kit slots; `b` null for "then any skill"), `me` which of the two it
 * is, `short` for Simple and `long` (the rule's own words) for Detailed. What makes this skill stronger comes first.
 */
export function combosOf(world, slot) {
  const kit = world.kit, spec = world.player && world.player.spec, me = kit[slot];
  if (!me || !active(kit, slot)) return [];
  const RX = spec && REACTIONS[spec], mark = ''; // (the class's own word for its mark is in each rule's text, shown in Detailed)
  const out = [];
  const add = (a, b, short, long, kind) => {
    if (!active(kit, a) || (b && !active(kit, b)) || a === b) return;
    const same = out.find((c) => c.a === a && c.b === b);
    if (same) { if (short && !same.short.includes(short) && (same.short + short).length <= 34) same.short += `, ${short}`; // (two rules on one pair of skills: the first leads, and Detailed has both)
      if (long && !same.long.includes(long)) same.long += ` ${long}`; return; }
    out.push({ a, b, me: slot === a ? 'a' : 'b', short: short || '', long: long || '', kind });
  };
  { // its follow-up, and the one it opens
    const fu = spec && followOf(spec, slot);
    if (fu) add(fu.after, slot, said(fu, mark, fu.name), cap(fu.text), 'follow');
    const into = spec && followInto(spec, slot), f2 = into && followOf(spec, into);
    if (f2) add(slot, into, said(f2, mark, f2.name), cap(f2.text), 'follow');
  }
  { // its skill pair
    const P = spec && PAIRS[spec], role = P && pairRole(spec, slot, kit);
    if (role) add(P.from[0], P.to[0], said(P, mark, P.name), cap(P.text), 'pair');
  }
  if (RX) { // its chain reaction, or the reactions it sets up
    const rx = RX.by[slot], pr = primers(RX);
    if (rx && pr.length && pr[0] !== slot) add(pr[0], slot, said(rx, mark, rx.name), `On ${RX.when}: ${rx.text}`, 'reaction');
    if (pr.includes(slot)) out.push({ a: slot, b: null, me: 'a', short: 'each skill adds a burst', long: `On ${RX.when}, each of your other skills sets off its own reaction.`, kind: 'primer' });
  }
  for (const [a, b] of ROUTE) if (slot === a || slot === b) add(a, b, 'instant, back 30% sooner', `Within 3 seconds of ${kit[a] ? kit[a].name : a}, ${kit[b] ? kit[b].name : b} goes off at once and comes back 30% sooner.`, 'route');
  return out.sort((x, y) => (x.me === y.me ? 0 : x.me === 'b' ? -1 : 1));
}

/** How many blows one cast lands, where the skill's own numbers say so (null where only its words do). */
export function hitsOf(world, def) {
  if (!def) return null;
  const m = world.mods || {};
  if (def.type === 'barrage' && def.count) return def.count + (m.wExtra || 0);
  if (def.fifth && def.waves) return def.waves;
  if (def.type === 'fan' && def.count) return def.count;
  if (def.type === 'ricochet' && def.bounces) return null; // one blow each, to several: said under Enemies
  if (def.motes && def.motes.count) return def.motes.count;
  if (typeof def.hits === 'number' && def.hits > 1) return def.hits;
  if (typeof def.blows === 'number' && def.blows > 1) return def.blows;
  return null;
}

/** What a skill that deals no damage does, in a word or two, from its own kind and numbers. */
function gives(def) {
  switch (def.type) {
    case 'dash': return ['Dash', def.range ? `${num(def.range)} m` : ''];
    case 'leystep': case 'blinkTo': return ['Blink', def.range ? `${num(def.range)} m` : ''];
    case 'transform': return ['Form', def.duration ? `${secs(def.duration)} s` : 'A new set of skills'];
    case 'leycircle': return ['Circle', def.duration ? `${secs(def.duration)} s` : ''];
    case 'shadowcast': return ['Shadow', def.dur ? `${secs(def.dur)} s` : ''];
    case 'overclock': case 'calm': case 'focus': case 'frenzy': return ['Boost', def.duration ? `${secs(def.duration)} s` : def.time ? `${secs(def.time)} s` : ''];
    default: return ['Effect', def.duration ? `${secs(def.duration)} s` : ''];
  }
}

/**
 * The row of numbers: [{ k, v, hot }] in a fixed order: Damage (or what it gives), Hits, Reach, Cooldown, Mana. A box is
 * left out only when the skill has no such number; Damage (or what it gives) and Cooldown are always there.
 * `b` is world.abilityBreakdown(slot).
 */
export function skillStats(world, slot, b) {
  const def = world.kit[slot], out = [];
  if (!def) return out;
  b = b || world.abilityBreakdown(slot);
  if (b && b.final > 0 && b.ad > 0) {
    const share = b.final / (b.ad * (b.power || 1));
    const hits = hitsOf(world, def);
    out.push({ k: 'Damage', v: `${Math.round(share * 100).toLocaleString('en-US')}%`, hot: true });
    if (hits) out.push({ k: 'Hits', v: String(hits) });
  } else {
    const [k, v] = gives(def);
    out.push({ k, v: v || 'On use', hot: false });
  }
  const reach = def.range >= 900 ? 'Whole map' : def.range > 0 ? `${num(def.range * ((world.mods && world.mods[slot + 'Range']) || 1))} m` : def.radius > 0 ? `${num(def.radius)} m round` : '';
  if (reach) out.push({ k: 'Reach', v: reach });
  let cd = 0;
  try { cd = b && b.cd ? b.cd.final : world.abilityCooldown(slot); } catch { cd = def.cd || 0; }
  if (slot === 'q') cd = Math.min(cd, Q_FREE);
  out.push({ k: 'Cooldown', v: def.filler || !(cd > 0) ? 'None' : `${secs(cd)} s` });
  const mana = world.manaCost ? world.manaCost(slot) : 0;
  if (mana > 0) out.push({ k: 'Mana', v: String(mana), mana: true });
  return out;
}
