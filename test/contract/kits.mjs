// One skill, tried once: the same hero twice in the same world, casting in one and not in the other (the game is
// deterministic, so whatever differs is the skill's doing). Used by the kit contract check (kits.test.mjs) and by
// anyone who wants to see what a skill does:  node test/contract/kits.mjs [filter]
import { builds, hero, target, badNumber, SLOTS, TICK, SPECS } from './harness.mjs';
import { borrowedKit } from '../../src/sim/borrowed.js';

const WARM = 2;      // seconds of plain attacks first (so a finisher that reaps what was dealt has something to reap)
const EARLY = 1.5;   // the skill's own moment: a finisher that ends a form is judged here, not on the form's lost seconds
const SECONDS = 7;

/** A coarse picture of the world: how many of each kind of thing there is, and the hero's own switches and timers.
 * Two worlds that differ here differ in something a player could notice (a shadow placed, a buff running). */
function shape(w) {
  const o = {};
  for (const k of Object.keys(w)) if (Array.isArray(w[k]) && k !== 'events' && k !== 'delayed') o['#' + k] = w[k].length;
  const p = w.player;
  for (const k of Object.keys(p)) {
    const v = p[k];
    if (['x', 'z', 'px', 'pz', 'facing', 'castLock', 'hp', 'cd', 'targetId'].includes(k)) continue;
    if (typeof v === 'boolean') o[k] = v; else if (typeof v === 'number') o[k] = v > 0;
    else if (v === null || v === undefined) o[k] = null; else if (typeof v === 'object' && !Array.isArray(v)) o[k] = 'set';
  }
  return o;
}
const differs = (a, b) => Object.keys({ ...a, ...b }).filter((k) => a[k] !== b[k]);

/** Every skill a build can press: Q W E R, and for a bare subclass each skill it can borrow (on D). */
export function skillsOf(build) {
  const out = SLOTS.map((slot) => ({ slot }));
  if (!build.form) for (const slot of ['z', 'x', 'c']) out.push({ slot });
  if (build.spec && !build.form) for (const slot of ['b1', 'b2', 'b3']) out.push({ slot }); // (1.34) the subclass's book // (1.32) the class skills (the same in a form: checked once); (1.33) the third
  if (build.spec && !build.form) for (const [from, s] of Object.entries(SPECS)) if (s.cls !== build.cls && borrowedKit(build.cls, from, 'd')) out.push({ slot: 'd', from });
  return out;
}

export function trySkill(build, { slot, from }, { cast = true, dist, seed = 3, pre = [], preForm = [] } = {}) {
  const w = hero(build, seed, { preForm }), p = w.player;
  // (1.35) a mastery casts itself in play; here the contract presses it, so what one cast does can be measured (test/book.test.mjs checks the self-casting)
  if (from) { w.borrowable = () => [from]; w.command({ type: 'borrow', slot, spec: from }); p.masteryAuto = { d: false, f: false }; w.step(TICK); p.cd[slot] = 0; }
  const e = target(w, dist);
  const def = w.kit[slot];
  const out = { type: def ? def.type : null, name: def ? def.name : null, passive: !!(def && def.passive), unlocked: !!(def && (from || w.abilityUnlocked(slot))), promised: 0 };
  if (!def || def.passive) return out;
  try { out.promised = w.abilityDamage(slot) || 0; } catch { out.promised = 0; }
  const shapes = [];
  const ev = {}; let moved = 0, cdSeen = 0, err = null, bad = null, status = false, hpCast = 0, hpEarly = null, x0 = 0, z0 = 0, form0 = null;
  const warm = Math.round(WARM / TICK), n = warm + Math.round(SECONDS / TICK);
  try {
    w.command({ type: 'attack', id: e.id });
    for (let i = 0; i < n; i++) {
      // (a skill that works on something another skill makes gets that first, in both worlds: known.json "pre")
      if (i < warm && i % 20 === 5 && pre[(i - 5) / 20]) w.command({ type: 'cast', slot: pre[(i - 5) / 20], x: e.x, z: e.z });
      if (i === warm) {
        w.command({ type: 'stop' });
        // a skill that waits on a meter gets its meter (the Frostblade's Whiteout, the Windrunner's storm)
        if (p.form) p.form.meter = 100;
        if (p.spec === 'windrunner' && !p.form) p.gale = 150;
        p.cd[slot] = 0; p.castLock = 0;
        hpCast = e.hp; x0 = p.x; z0 = p.z; form0 = p.form ? p.form.id : null; w.events.length = 0;
        if (cast) w.command({ type: 'cast', slot, x: e.x, z: e.z, hold: !!def.charge });
      }
      if (cast && i > warm && p.hold && p.hold.slot === slot) {
        const full = (def.charge && def.charge.maxT) || 1.2;
        if (p.hold.t >= full + 0.05) w.command({ type: 'castUp', slot }); else w.command({ type: 'aim', x: e.x, z: e.z });
      }
      w.step(TICK);
      if (i < warm) continue;
      for (const x of w.events) ev[x.type] = (ev[x.type] || 0) + 1;
      w.events.length = 0;
      moved = Math.max(moved, Math.hypot(p.x - x0, p.z - z0));
      cdSeen = Math.max(cdSeen, p.cd[slot] || 0);
      if (e.slowT > 0 || e.stunT > 0 || e.rootT > 0) status = true;
      if (hpEarly === null && i - warm >= Math.round(EARLY / TICK)) hpEarly = hpCast - e.hp;
      if ([6, 30, 90, 240].includes(i - warm)) shapes.push(shape(w));
      if (i % 30 === 0 && !bad) bad = badNumber(w);
    }
  } catch (x) { err = x; }
  return { ...out, dmg: hpCast - e.hp, dmgEarly: hpEarly || 0, moved, cd: cdSeen, shapes, events: ev, form: (p.form ? p.form.id : null) !== form0, status, err, bad: bad || (err ? null : badNumber(w)) };
}

/** What casting changed, against the same seconds without casting; the better of a target in reach and one at range. */
export function effect(build, skill, { pre = [], preForm = [] } = {}) {
  let best = null;
  for (const dist of [2.5, 8]) {
    const a = trySkill(build, skill, { cast: true, dist, pre, preForm });
    if (!a.type || a.passive) return { ...a, skipped: true };
    const b = trySkill(build, skill, { cast: false, dist, pre, preForm });
    const r = {
      ...a, dist,
      dmgGain: Math.max(a.dmg - b.dmg, a.dmgEarly - b.dmgEarly, 0), movedGain: Math.max(0, a.moved - b.moved),
      newEvents: Object.keys(a.events).filter((k) => (a.events[k] || 0) > (b.events[k] || 0)),
      formChanged: a.form && !b.form, statusGain: a.status && !b.status,
      stateChanged: [...new Set((a.shapes || []).flatMap((sa, i) => (b.shapes && b.shapes[i] ? differs(sa, b.shapes[i]) : [])))],
    };
    if (a.err || a.bad) return r;
    if (!best || r.dmgGain > best.dmgGain) best = { ...r, movedGain: Math.max(r.movedGain, best ? best.movedGain : 0), newEvents: [...new Set([...(best ? best.newEvents : []), ...r.newEvents])], formChanged: r.formChanged || !!(best && best.formChanged), statusGain: r.statusGain || !!(best && best.statusGain), stateChanged: [...new Set([...(best ? best.stateChanged : []), ...r.stateChanged])] };
    else best = { ...best, movedGain: Math.max(r.movedGain, best.movedGain), newEvents: [...new Set([...best.newEvents, ...r.newEvents])], formChanged: r.formChanged || best.formChanged, statusGain: r.statusGain || best.statusGain, stateChanged: [...new Set([...best.stateChanged, ...r.stateChanged])] };
  }
  return best;
}

/** The same press with no enemy anywhere near and nothing set up: was the cooldown spent, and on anything? */
export function alone(build, skill) {
  const a = trySkill(build, skill, { cast: true, dist: 70 }), b = trySkill(build, skill, { cast: false, dist: 70 });
  const ev = Object.keys(a.events).filter((k) => (a.events[k] || 0) > (b.events[k] || 0));
  const state = (a.shapes || []).flatMap((sa, i) => (b.shapes && b.shapes[i] ? differs(sa, b.shapes[i]) : []));
  return { spent: a.cd > 0, noticed: a.moved - b.moved > 0.5 || (a.form && !b.form) || state.length > 0 || ev.some((e) => e !== 'cast'), err: a.err };
}

export const label = (build, skill) => `${build.name}:${skill.slot}${skill.from ? '<' + skill.from : ''}`;

if (process.argv[1] && process.argv[1].endsWith('kits.mjs')) {
  const f = process.argv[2];
  for (const b of builds()) for (const s of skillsOf(b)) {
    if (f && !label(b, s).includes(f)) continue;
    const r = effect(b, s);
    if (r.skipped) { console.log(`${label(b, s).padEnd(40)} ${String(r.type).padEnd(13)} ${r.passive ? 'passive' : 'none'}`); continue; }
    console.log(`${label(b, s).padEnd(40)} ${String(r.type).padEnd(13)} dmg ${r.dmgGain > 0 ? r.dmgGain.toExponential(1) : '0      '} (promised ${r.promised > 0 ? r.promised.toExponential(1) : '0'}) moved ${r.movedGain.toFixed(1).padStart(5)} cd ${r.cd.toFixed(1).padStart(5)} ${r.formChanged ? 'FORM ' : ''}${r.statusGain ? 'STATUS ' : ''}${r.unlocked ? '' : 'LOCKED '}${r.err ? 'ERROR ' + r.err.message : ''}${r.bad ? 'BAD ' + r.bad : ''} ev: ${r.newEvents.join(',')} | state: ${r.stateChanged.slice(0, 6).join(',')}`.slice(0, 280));
  }
}
