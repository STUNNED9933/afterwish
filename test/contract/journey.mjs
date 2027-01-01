// The journey bot: a new hero played from level 1 the way the game's own tracker tells a player to play.
//
// It knows nothing the screen doesn't say: it follows the quest trail (ui/guide.js: the main quest in hand, else the
// next one's giver, else the side quest or the map the tracker pins while the story waits on a level), walks there,
// talks only to what is in reach, fights what stands in the way, drinks, auto-equips and spends its points. What it
// writes down is what a player would feel: how long each stretch took, where it died, where the trail said nothing,
// where it could not get to what the trail pointed at.
//
//   node test/contract/journey.mjs <cls> <spec> [seed] [skill 0..1] [hours] [until-quest]
import { World, CONFIG, MAPS, TICK, badNumber } from './harness.mjs';
import { QUESTS, NPCS, SIGNS } from '../../src/sim/story.js';
import { slotKind, sizeFor, useCount } from '../../src/sim/consumables.js'; // (1.100)
import { expToNext } from '../../src/sim/defs.js';
import { questWants, guideTarget, guideTo, nextMain, idlePick, trainMap, notReadyWhy } from '../../src/ui/guide.js';

const SLOTS = ['q', 'w', 'e', 'r'];
const d2 = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

export function journey({ cls, spec, seed = 1, skill = 0.4, hours = 30, until = "unmade", log = null, save = null, debug: dbg = false, careful = true, peek = null, anvilwise = false } = {}) {
  const w = new World({ seed, mode: 'explore', cls, save: save || undefined });
  let r = (seed * 2654435761) >>> 0;
  const rnd = () => ((r = (Math.imul(r, 1664525) + 1013904223) >>> 0) / 4294967296);
  const R = {
    cls, spec, seed, skill, careful, ok: false, end: null, seconds: 0, level: 1,
    quests: {}, // id: { cat, accept: {t, lv}, ready: {t, lv}, claim: {t, lv} }
    levels: {}, // level: seconds when reached
    deaths: [], stuck: [], silent: [], errors: [], notes: [], bossTries: {},
    time: { story: 0, side: 0, train: 0, idle: 0, noTrail: 0, weak: 0, dead: 0, town: 0 },
    maps: {}, // map: seconds spent
    fights: { parries: 0, potions: 0, dry: 0 }, kills: {}, field: {}, why: {}, bossWait: {},
  };
  const T = () => w.ticks / 60;
  // (1.92) where the levels came from: every gain counted in levels (its share of the level it landed in), split by
  // quest hand-ins and everything else (kills, bosses), so a pacing change can be read as "quests are N of 100 levels"
  R.from = { quest: 0, kill: 0 };
  { const gain = w.gainExp.bind(w), claim = w.claimQuest && w.claimQuest.bind(w); let inClaim = false;
    w.gainExp = (a) => { const lv = Math.min(w.player.level, CONFIG.ENDGAME_LEVEL - 1); if (w.player.level < CONFIG.ENDGAME_LEVEL) R.from[inClaim ? 'quest' : 'kill'] += a / expToNext(lv); return gain(a); };
    if (claim) w.claimQuest = (...a) => { inClaim = true; try { return claim(...a); } finally { inClaim = false; } }; }
  const say = (m) => { if (log) log(`${T().toFixed(0).padStart(6)}s L${String(w.player.level).padStart(3)} ${w.map.id.padEnd(10)} ${m}`); };
  const origWarn = console.warn, origErr = console.error;
  const errs = new Set();
  console.warn = () => {};
  console.error = (...a) => { const m = a.map(String).join(' ').slice(0, 300); if (!errs.has(m) && errs.size < 20) { errs.add(m); R.errors.push({ t: T(), what: 'console.error', m }); } };

  const skipQ = new Set(); // quests the bot gave up on (written down as stuck)
  // goals that are another way of playing (the Echo Ring, the anvil, Nightmare trials, the Loom...): not this bot's to judge
  const CANT = ['wave', 'nmTrial', 'stories', 'weave', 'pattern', 'mend', 'ending'];
  for (const id in QUESTS) if (QUESTS[id].cat !== 'main' && CANT.some((k) => QUESTS[id].goal[k])) skipQ.add(id);
  let focus = null, target = null, path = null, lastPlan = -1e9, lastPath = -1e9, lastKeep = -1e9;
  let sideAt = null; // (1.92) the side quest in hand, and when it last moved
  let progAt = 0, progBest = Infinity, progKey = '', stuckN = {};
  let lastLevel = 1, silentSince = null, lastMode = 'idle', fightingBoss = null;

  function mainInHand() {
    const p = w.player;
    let ready = null, active = null;
    for (const id in p.quests) {
      const q = QUESTS[id], st = p.quests[id];
      if (!q || st.s === 'done' || skipQ.has(id)) continue;
      // (1.91) Someone by the Well waits on the instructor's test: with the test in hand, the test is what is being done
      if (q.goal && q.goal.job && st.s === 'active' && Object.keys(p.quests).some((k) => QUESTS[k] && QUESTS[k].first && p.quests[k].s === 'active')) continue;
      if (q.cat === 'main') { if (st.s === 'ready') ready = ready || id; else active = active || id; }
    }
    return ready || active;
  }
  function anyReady() {
    const p = w.player;
    for (const id in p.quests) if (p.quests[id].s === 'ready' && QUESTS[id] && !skipQ.has(id) && QUESTS[id].cat !== 'job') return id;
    return null;
  }

  /** What the tracker would have a player do now: { id, mode, t (where to walk), why } */
  function plan() {
    const p = w.player;
    const main = mainInHand();
    if (w.delve && w.delve.battle) { const S = w.delve.state; if (S === 'done') w.command({ type: 'battle', do: w.delve.won ? 'leave' : 'again' }); else if (S === 'hold' || S === 'watch') w.command({ type: 'battle', do: 'skip' }); return { id: main, mode: 'story', t: null, wait: true }; } // (2.114.0) beside the locals: the scene skipped, the fight fought
    if (main) {
      if (QUESTS[main].goal.battle && p.quests[main].s === 'active' && !w.battleWhy(QUESTS[main].goal.battle)) { w.command({ type: 'battle', do: 'enter', id: QUESTS[main].goal.battle }); return { id: main, mode: 'story', t: null, wait: true }; } // (Go takes you there)
      const t = guideTarget(w, main);
      if (t) return { id: main, mode: 'story', t };
      const why = notReadyWhy(w, main);
      if (why) { const k = `${main}: ${why.replace(/[\d,]+/g, '#')}`; R.why[k] = (R.why[k] || 0) + 0.5; }
      const wants = questWants(w, main) || [];
      if (!why && wants.some((x) => x.map === w.map.id)) return { id: main, mode: 'story', t: null, wait: true }; // on its map, nothing standing: it will be back
      if (!why) return idle(p, { id: main, mode: 'noTrail', t: null });
      return idle(p, { id: main, mode: 'weak', t: null, why });
    }
    const rd = anyReady();
    if (rd) { const t = guideTarget(w, rd); if (t) return { id: rd, mode: 'side', t }; }
    const nm = nextMain(w);
    if (nm && !nm.at && !skipQ.has(nm.id)) {
      const t = guideTo(w, questWants(w, nm.id));
      if (t) return { id: nm.id, mode: 'story', t, take: true };
      return idle(p, { id: nm.id, mode: 'noTrail', t: null, take: true });
    }
    return idle(p, null, nm);
  }
  function idle(p, fallback) {
    const rd = anyReady();
    if (rd) { const t = guideTarget(w, rd); if (t) return { id: rd, mode: 'side', t }; }
    const pick = idlePick(w, [...skipQ].map((id) => 'q:' + id));
    if (pick) {
      const st = p.quests[pick];
      const t = st ? guideTarget(w, pick) : guideTo(w, questWants(w, pick));
      if (t) return { id: pick, mode: 'side', t, take: !st, under: fallback && fallback.mode };
      if (st && (questWants(w, pick) || []).some((x) => x.map === w.map.id)) return { id: pick, mode: 'side', t: null, wait: true, under: fallback && fallback.mode };
    }
    const tm = trainMap(w);
    if (tm) {
      if (w.map.id === tm) return { mode: 'train', map: tm, t: null, under: fallback && fallback.mode };
      const t = guideTo(w, [{ map: tm }]);
      if (t) return { mode: 'train', map: tm, t, under: fallback && fallback.mode };
    }
    return fallback || { mode: 'idle', t: null };
  }

  function nearestFoe(maxD, wantBoss = null, grow = false) {
    const p = w.player;
    let best = null, bd = maxD;
    for (const e of w.enemies) {
      if (e.dead || e.ally || e.state === 'spawn') continue;
      if (e.calm) continue; // (1.92) a trove's wandering master waits to be drawn against: nobody stands hitting it
      let d = d2(e, p) - (e.radius || 0.5);
      // (1.92) growing stronger, a player fights what is near their own level (a map's enemies rise from its entrance
      // to its far side): one well below is passed by unless it is on top of you
      if (grow && (e.level || p.level) < p.level - 3 && d > 6) continue;
      if (e.def && e.def.boss && e.type !== wantBoss && d > 5) continue; // a boss is left alone unless the quest is after it (or it is on you)
      if (wantBoss && e.type === wantBoss) d -= 30; // the one the quest wants, first
      if (d < bd) { bd = d; best = e; }
    }
    return best;
  }

  // A blow that cannot be parried and is aimed at where you stand: most players walk out of it (a player decides once
  // a wind-up; the better the player, the more often they see it in time).
  let evadeUntil = 0; const judged = new Set();
  let herdUntil = -1e9; // (1.92) until when the hero is gathering enemies for a "catch K at once" twist
  function evade() {
    const p = w.player;
    if (w.ticks < evadeUntil) return true;
    for (const o of w.enemies) {
      if (o.dead || o.state !== 'windup' || !o.atk || o.atk.parryable || o.atk.shape !== 'circle') continue;
      const key = `${o.id}:${w.ticks - Math.round(o.t * 60)}`;
      const f = o.facing || 0, off = o.atk.offset || 0;
      const cx = o.x + Math.cos(f) * off, cz = o.z + Math.sin(f) * off, r = (o.atk.radius || 3) + 0.6;
      const d = Math.hypot(p.x - cx, p.z - cz);
      if (d > r) continue;
      if (!judged.has(key)) { judged.add(key); if (judged.size > 400) judged.clear(); if (rnd() > 0.5 + 0.45 * skill) { judged.add(key + '!'); } }
      if (judged.has(key + '!')) continue; // did not see it in time
      const ux = d > 0.01 ? (p.x - cx) / d : 1, uz = d > 0.01 ? (p.z - cz) / d : 0;
      w.command({ type: 'move', x: cx + ux * (r + 1.5), z: cz + uz * (r + 1.5) });
      evadeUntil = w.ticks + Math.max(6, Math.round((o.dur - o.t) * 60) + 6);
      R.fights.evades = (R.fights.evades || 0) + 1;
      return true;
    }
    return false;
  }

  function fight(e) {
    const p = w.player;
    if (evade()) return d2(e, p);
    // (1.80) a quest twist that wants parries (The Road Out: two): with the kills done, a player stops hitting one and
    // lets it swing, close by. So does this hero: it walks up, holds its attacks, and parries the blow.
    const fq = focus && focus.id && QUESTS[focus.id], fst = fq && p.quests[focus.id];
    // (1.92) and a trove's Herald is there to be parried, not cut down (fifty times a guard's health): the warrior
    // spent most of ten hours standing at one, swinging
    const hold = (e.trove && e.type === 'heraldguard') || (fq && fst && fst.s === 'active' && fq.twist && (fq.twist.kind === 'parry' || fq.twist.kind === 'riposte') && (fst.t || 0) < fq.twist.n
      && fst.n >= w.questNeed(fq) && (!fq.goal.enemy || fq.goal.enemy === e.type));
    // (1.92) a twist that wants K caught by one skill: a player stops swinging, lets them close in (or walks to where
    // they already stand together), and then throws everything at the knot. So does this hero, for twenty-five seconds
    // at a time; if the knot never forms (or it is getting hurt) it fights as usual for a while and tries again.
    const many = fq && fst && fst.s === 'active' && fq.twist && fq.twist.kind === 'many' && (fst.t || 0) < fq.twist.n && w.twistFits;
    let knot = null, herd = false;
    if (many) {
      if (w.ticks > herdUntil + 15 * 60) herdUntil = w.ticks + 25 * 60; // a fresh try
      if (w.ticks < herdUntil && p.hp > p.stats.maxHp * 0.5) {
        const fits = w.enemies.filter((o) => !o.dead && !o.ally && o.state !== 'spawn' && w.twistFits(fq, o) && d2(o, p) < 30);
        let bn = 0;
        for (const c of [p, ...fits]) { const n = fits.filter((o) => d2(o, c) <= 2.4).length; if (n > bn) { bn = n; knot = c; } }
        if (bn < fq.twist.k) knot = null;
        herd = !knot;
        if (herd) {
          if (p.targetId) w.command({ type: 'stop' });
          const asleep = fits.filter((o) => d2(o, p) > 7).sort((a, b) => d2(a, p) - d2(b, p))[0];
          const close = fits.filter((o) => d2(o, p) <= 7).length;
          if (close < fq.twist.k && asleep) { w.command({ type: 'move', x: asleep.x, z: asleep.z }); }
          for (const o of fits) if (d2(o, p) < 8) o.aggro = true; // (they have seen you)
        } else if (d2(knot, p) > 7) w.command({ type: 'move', x: knot.x, z: knot.z });
      }
    }
    if (herd) { /* waiting for them to bunch up: no swings, only parries (below) */ } else if (knot) {
      if (p.targetId) w.command({ type: 'stop' });
    } else if (hold) {
      if (p.targetId) w.command({ type: 'stop' });
      if (d2(e, p) > 4) w.command({ type: 'move', x: e.x, z: e.z });
      e.aggro = e.aggro || d2(e, p) < 64; // (it has seen you)
    } else if (p.targetId !== e.id) w.command({ type: 'attack', id: e.id });
    const d = d2(e, p);
    for (const o of w.enemies) {
      if (o.dead || o.state !== 'windup' || !o.cue) continue;
      // (1.80) a quest can ask for parries now (The Road Out asks for two), so the parry is pressed the way a player
      // learns to: as the blow is about to land (inside the parry's window), not the moment the wind-up starts
      if (o.atk && o.atk.parryable === false) continue;
      const left = (o.dur || 0) - (o.t || 0);
      if (d2(o, p) < 9 && p.parryT <= 0 && left <= w.parry.window * 0.8 && rnd() < 0.2 + skill * 0.6) { w.command({ type: 'parry' }); R.fights.parries++; break; }
    }
    for (const k of ['r', 'b3', 'b2', 'b1', 'q', 'w', 'e', 'c', 'x', 'z']) { // (1.32) and the class skills; (1.33) the third
      if (hold || herd) break; // (1.80) waiting for a blow to parry; (1.92) or for them to bunch up
      if (p.cd[k] <= 0 && w.kit[k] && !w.kit[k].passive && w.abilityUnlocked(k) && rnd() < 0.25 + skill * 0.5) {
        // (2.25.0) only at what the skill can reach. Found by the progression observatory: a Windrunner took nine
        // hours over levels 39 to 52. On Frostfall the nearest quest enemy is often thirty metres off; this hero
        // threw every skill at it from there, and the archer's second Q (Step Shot) hops back as it looses, so she
        // backed away as fast as she walked up and killed five enemies in five minutes. A player walks into range
        // first. (A skill with no range of its own, a buff or a call, and a dash are used as before.)
        const kd = w.kit[k], reach = kd.range > 0 && kd.range < 900 && kd.type !== 'dash' && kd.kind !== 'dash' ? kd.range + 1.5 : Infinity;
        if (d2(knot || e, p) > reach) continue;
        w.command({ type: 'cast', sure: true, slot: k, x: (knot || e).x, z: (knot || e).z });
        break;
      }
    }
    // (1.100) potions are drunk from the Use tab: a health potion when hurt, a mana potion when mana is low
    if (p.hp < p.stats.maxHp * 0.4) {
      const have = slotKind(p, 'hp');
      if (have && !(p.potionCd > 0)) { w.command({ type: 'potion' }); R.fights.potions++; } else if (!have && p.hp < p.stats.maxHp * 0.25) R.fights.dry++;
    }
    if ((p.mp || 0) < (p.stats.maxMp || 0) * 0.3) {
      if (slotKind(p, 'mp') && !(p.manaCd > 0)) { w.command({ type: 'manaPotion' }); R.fights.mana = (R.fights.mana || 0) + 1; } else if (!slotKind(p, 'mp')) R.fights.noMana = (R.fights.noMana || 0) + 1;
    }
    return d;
  }

  function walk(t) {
    const p = w.player;
    if (w.ticks - lastPath > 45 || !path) {
      lastPath = w.ticks;
      path = (w.navPath ? w.navPath(p.x, p.z, t.x, t.z, 30000) : null) || [{ x: t.x, z: t.z }];
    }
    while (path.length > 1 && d2(path[0], p) < 1.6) path.shift();
    const n = path[0] || t;
    w.command({ type: 'move', x: n.x, z: n.z });
  }

  /** Close enough: do what a player presses F (or clicks) for. Returns true if something was done. */
  function use(f) {
    const p = w.player;
    const near = w.interactable();
    const id = f.id, q = id && QUESTS[id], st = id && p.quests[id];
    if (f.t && f.t.gate) { w.command({ type: 'travel', to: f.t.gate }); return true; }
    if (f.t && f.t.stone) { w.command({ type: 'travel', to: f.t.stone }); return true; } // on a waystone: Haven is on its list
    if (f.t && f.t.tier) { w.command({ type: 'setTier', tier: f.t.tier }); return true; } // on the Waygate: the tier the story waits on
    if (!near) return false;
    // (2.4) the angler's quest: at a pool, cast, and hook it when it bites (a player watches the float)
    if (near.kind === 'pool' && q && q.goal.fish && st && st.s === 'active') {
      const F = p.fishing;
      if (!F || F.state === 'bite' || F.state === 'fight') { w.command({ type: 'fish' }); return true; }
      return true; // waiting on the bite is doing something
    }
    if (near.kind === 'sign') { if ((p.signs || []).includes(near.id)) return false; w.command({ type: 'readSign', id: near.id }); return true; }
    if (!q) return false;
    if (near.kind === 'npc') {
      const taker = w.questTaker ? w.questTaker(q.giver) : q.giver;
      if (!st || (q.repeat && st.s === 'done')) { if (near.id === taker) { w.command({ type: 'acceptQuest', id }); return true; } return false; }
      if (st.s === 'ready') { if (near.id === taker) { w.command({ type: 'claimQuest', id }); return true; } return false; }
      const g = q.goal;
      if (g.spec && near.id === `m_${w.cls}`) {
        // (1.98) the Second Job's trial first, taken and handed in; then the choice
        const t = `job2_${w.cls}`, ts = w.questState(t);
        if (w.specNeedsTrial && w.specNeedsTrial()) {
          if (!ts && w.questOpen(t)) { w.command({ type: 'acceptQuest', id: t }); return true; }
          if (ts === 'ready') { w.command({ type: 'claimQuest', id: t }); return true; }
          return false;
        }
        w.command({ type: 'chooseSpec', id: spec }); return true;
      }
      if (g.job && near.id === `m_${w.cls}`) { // (1.91) Someone by the Well: the instructor's test, taken and handed in
        const t = `job1_${w.cls}`, ts = w.questState(t);
        if (!ts && w.questOpen(t)) { w.command({ type: 'acceptQuest', id: t }); return true; }
        if (ts === 'ready') { w.command({ type: 'claimQuest', id: t }); return true; }
        return false;
      }
      if (g.upgrade && near.id === 'bram') { const worn = Object.entries(p.equipped).filter(([, it]) => it && (it.plus || 0) < 10)[0]; if (worn) { w.command({ type: 'upgrade', slot: worn[0] }); return true; } return false; }
      if (g.find && g.find.includes(near.id)) { w.command({ type: 'findNpc', id: near.id }); return true; }
      if (g.meet === 'odile' && near.id === 'odile') { w.command({ type: 'meetOdile' }); return true; }
      if (g.choose === 'scarf' && near.id === 'tomashusk') { w.command({ type: 'scarfChoice', choice: rnd() < 0.5 ? 'rest' : 'walk' }); return true; }
    }
    return false;
  }

  /** What a player does on the gear screen now and then: wear the better piece, scrap the rest, spend what there is to spend. */
  function housekeeping() {
    const p = w.player;
    w.command({ type: 'autoEquip' });
    // (2.24.1) `anvilwise`: a player who follows the amber arrow. A higher level's piece that the Anvil would make the
    // better one (World.gearWorked), when the hero can pay for the work: worn, and worked to that + there and then (or
    // "Wear upgrades" would put the old piece back on at the next look). Off by default: the bot as it always was, a
    // player who trusts "Wear upgrades" alone, which is what the journey's contract was measured with.
    if (anvilwise && w.anvilPicks && w.anvilOpen()) {
      for (const i of Object.values(w.anvilPicks())) {
        // (2.25.1) once it can pay to the + at which the piece passes what is worn (not the whole way: a level 160
        // piece to +10 costs more gold than a hero of that level carries, and it is the better piece long before)
        const it = p.bag[i], wk = w.gearWorked(it), to = wk && (wk.even || wk);
        if (!wk || p.gold < to.gold || p.scrap < to.scrap) continue;
        w.command({ type: 'equip', index: i });
        for (let n = it.plus || 0; n < to.plus; n++) w.command({ type: 'upgrade', slot: it.slot });
        break;
      }
    }
    if (careful && p.bag.length >= w.bagSize(p) - 3) w.command({ type: 'scrap' });
    // (1.92) and when that leaves the bag full all the same (pieces a little better on paper than a worn Immortal or
    // set piece, which "Wear upgrades" rightly leaves alone), it clears them by hand, as a player does
    if (careful && p.bag.length >= w.bagSize(p) - 3) for (let i = p.bag.length - 1; i >= 0; i--) if (p.bag[i] && !p.bag[i].locked && !p.bag[i].eternal) w.command({ type: 'discard', index: i });
    if (p.skillPoints > 0) {
      const open = SLOTS.filter((k) => w.kit[k] && w.abilityUnlocked(k) && p.ranks[k] < CONFIG.MAX_RANK).sort((a, b) => p.ranks[a] - p.ranks[b]);
      for (const k of open.slice(0, Math.min(open.length, p.skillPoints))) w.command({ type: 'rankUp', slot: k });
    }
    if (p.spec && w.talentPoints && w.talentPoints() > 0) w.command({ type: 'autoTalents' });
    // (14 Dec) as a player does: each job's points with its Auto Assign, and the AP each level leaves with Auto Assign
    if (w.tree && w.tree() && w.treePoints() > 0) w.command({ type: 'autoTalents' });
    if (p.ap && p.ap.free > 0) w.command({ type: 'apAuto' });
    // (1.100) in a town: potions bought up to thirty of each, in the size for the hero's level
    if (w.provisionerHere && w.provisionerHere()) for (const kind of ['hp', 'mp']) { const id = sizeFor(kind, p.level), n = 30 - useCount(p, id); if (n > 0) w.command({ type: 'useBuy', id, n }); }
    if (!careful) return;
    if (p.wishPts > 0) { const v = Math.floor(p.wishPts / 3); w.command({ type: 'wishSpend', stat: 'might', n: p.wishPts - v }); if (v) w.command({ type: 'wishSpend', stat: 'vigor', n: v }); }
    const room = p.bag.length < w.bagSize(p) - 4;
    if (room && p.keys > 0) w.command({ type: 'openCache', tier: 'warden' });
    else if (room && p.gold > 12 * w.cacheCost('gilded').gold) w.command({ type: 'openCache', tier: 'gilded' });
    if (w.ranksLeft && w.ranksLeft() > 0 && p.gold > 3 * w.tomeCost()) w.command({ type: 'buyTome' });
    if (w.anvilOpen()) {
      const worn = Object.entries(p.equipped).filter(([, it]) => it && (it.plus || 0) < 10).sort((a, b) => (a[1].plus || 0) - (b[1].plus || 0))[0];
      if (worn) w.command({ type: 'upgrade', slot: worn[0] });
    }
  }

  const maxTicks = hours * 3600 * 60;
  let questSeen = {};
  try {
    for (;;) {
      const p = w.player;
      if (w.ticks >= maxTicks) { R.end = 'out of time'; break; }
      if (w.questState(until) === 'done') { R.ok = true; R.end = 'done'; break; }

      if (w.ticks % 6 === 0) {
        // bookkeeping
        const dt = 0.1;
        R.maps[w.map.id] = (R.maps[w.map.id] || 0) + dt;
        if (!w.map.safe) { const b = Math.floor(p.level / 10) * 10; R.field[b] = (R.field[b] || 0) + dt; }
        if (p.level !== lastLevel) { for (let l = lastLevel + 1; l <= p.level; l++) R.levels[l] = Math.round(T()); lastLevel = p.level; }
        for (const id in p.quests) {
          const s = p.quests[id].s, was = questSeen[id];
          if (s === was) continue;
          questSeen[id] = s;
          const q = QUESTS[id]; if (!q) continue;
          const e = (R.quests[id] = R.quests[id] || { cat: q.cat, name: q.name, need: q.level });
          const mark = { t: Math.round(T()), lv: p.level };
          if (!was && !e.accept) e.accept = mark;
          if (s === 'ready' && !e.ready) e.ready = mark;
          if (s === 'done' && !e.claim) { e.claim = mark; if (!e.ready) e.ready = mark; }
          if (q.cat === 'main') say(`${s.padEnd(7)} ${q.name}`);
        }
        if (p.dead) { R.time.dead += dt; w.step(TICK); drain(); continue; }
        if (w.ticks - lastKeep >= 180) { lastKeep = w.ticks; housekeeping(); }

        if (w.ticks - lastPlan >= 30) {
          lastPlan = w.ticks;
          const was = focus;
          focus = plan();
          // (1.92) a side quest that has not moved in eight minutes of trying is put down, as a player would (a twist
          // the bot's hands cannot do, three caught in one stroke say): written in the notes, and never the main story
          if (focus.mode === 'side' && focus.id && p.quests[focus.id] && p.quests[focus.id].s === 'active') {
            const st = p.quests[focus.id], sig = `${focus.id}:${st.n || 0}:${st.t || 0}`;
            if (!sideAt || sideAt.sig !== sig) sideAt = { sig, t: T() };
            else if (T() - sideAt.t > 480) { skipQ.add(focus.id); R.notes.push(`put down ${focus.id} (${QUESTS[focus.id].name}) at level ${p.level}: no progress in 8 minutes`); sideAt = null; focus = plan(); }
          } else if (focus.mode !== 'side') sideAt = null;
          target = focus.t;
          const key = `${focus.mode}:${focus.id || focus.map || ''}:${target ? (target.portal || target.gate || (target.stone && 'stone') || `${Math.round(target.x)},${Math.round(target.z)}`) : '-'}:${w.map.id}`;
          if (key !== progKey) { progKey = key; progAt = w.ticks; progBest = Infinity; path = null; }
          if (!was || was.mode !== focus.mode || was.id !== focus.id) {
            if (focus.mode === 'noTrail') { silentSince = T(); }
            else if (silentSince != null) silentSince = null;
          }
        }
        const f = focus;
        if (dbg && w.ticks % 300 === 0) say(`dbg ${f.mode} ${f.id || f.map || ""} t=${target ? JSON.stringify(target) : null} wait=${!!f.wait} at ${p.x.toFixed(1)},${p.z.toFixed(1)} near=${(w.interactable() || {}).id} mt=${JSON.stringify(p.moveTarget)}`);
        const bucket = f.under || f.mode;
        R.time[w.map.safe ? 'town' : bucket] = (R.time[w.map.safe ? 'town' : bucket] || 0) + dt;
        if ((f.mode === 'noTrail' || f.under === 'noTrail') && !R.silent.some((s) => s.id === f.id)) { R.silent.push({ id: f.id, name: QUESTS[f.id] && QUESTS[f.id].name, t: Math.round(T()), lv: p.level, map: w.map.id, state: (p.quests[f.id] || {}).s || 'not taken' }); say(`NO TRAIL for ${f.id}`); }

        // what to do this moment
        const fq = f.id && QUESTS[f.id], fst = f.id && p.quests[f.id];
        const wantBoss = fq && fst && fst.s === 'active' && fq.goal.boss ? fq.goal.boss : null;
        const close = nearestFoe(target && target.foe ? 40 : f.mode === 'train' && !target ? 60 : f.wait ? 60 : 6.5, wantBoss, f.mode === 'train' && !target);
        const hurt = p.hp < p.stats.maxHp * 0.4;
        if (close && !w.map.safe) {
          fight(close);
          if (close.def && close.def.boss && fightingBoss !== close.id) { fightingBoss = close.id; R.bossTries[close.type] = R.bossTries[close.type] || { tries: 0, wins: 0, lv: [] }; R.bossTries[close.type].tries++; R.bossTries[close.type].lv.push(p.level); }
          progAt = w.ticks; // fighting is not being stuck
        } else if (target) {
          const d = d2(target, p);
          const closeEnough = d <= (target.r || 2);
          if (target.portal) { if (d > 0.6) walk(target); else w.command({ type: 'stop' }); }
          else if (closeEnough || w.interactable()) {
            if (!use(f)) { if (d > 0.8) walk(target); }
            else { lastPlan = -1e9; progAt = w.ticks; }
          } else walk(target);
          if (d < progBest - 0.5) { progBest = d; progAt = w.ticks; }
          if (wantBoss && !target.foe && closeEnough) { R.bossWait[wantBoss] = (R.bossWait[wantBoss] || 0) + 0.1; if (R.bossWait[wantBoss] < 400) progAt = w.ticks; }
          if (w.ticks - progAt > 60 * 40) {
            // forty seconds no nearer, and not fighting: a player would be lost here
            const k = progKey;
            stuckN[k] = (stuckN[k] || 0) + 1;
            R.stuck.push({ t: Math.round(T()), lv: p.level, map: w.map.id, at: [Math.round(p.x), Math.round(p.z)], to: [Math.round(target.x), Math.round(target.z)], d: Math.round(d), quest: f.id || null, mode: f.mode, what: target.portal ? `portal to ${target.portal}` : target.gate ? `gate to ${target.gate}` : target.stone ? 'waystone' : target.foe ? 'enemy' : 'place', n: stuckN[k] });
            say(`STUCK ${d.toFixed(1)} from ${JSON.stringify(R.stuck[R.stuck.length - 1].to)} (${f.id || f.map})`);
            progAt = w.ticks; progBest = Infinity;
            w.command({ type: 'move', x: p.x + (rnd() - 0.5) * 16, z: p.z + (rnd() - 0.5) * 16 });
            if (stuckN[k] >= 3 && f.id) { skipQ.add(f.id); R.notes.push(`gave up on ${f.id} (${QUESTS[f.id].name}) after three stucks`); }
            if (R.stuck.length > 60) { R.end = 'stuck too often'; break; }
          }
        } else if (f.mode === 'train' || f.wait) {
          // on the map to grow on, nothing in sight: wander toward a camp. (1.92) one whose enemies are about the hero's
          // level (they rise with the distance from the entrance), as a player moves deeper in as they grow
          const sps = w.map.spawns || [], M = MAPS[w.map.id] || {}, gate = (w.map.portals || [])[0];
          let sp = sps[Math.floor(rnd() * (sps.length || 1))];
          if (f.mode === 'train' && gate && sps.length && M.levelSpan) {
            const want = Math.max(0, Math.min(1, (p.level - (M.level || 1)) / M.levelSpan)), across = 2 * w.radius - 12;
            const near = sps.map((q) => [Math.abs(Math.min(1, Math.hypot(q.x - gate.x, q.z - gate.z) / across) - want), q]).sort((a, b) => a[0] - b[0]).slice(0, 4);
            sp = near[Math.floor(rnd() * near.length)][1];
          }
          if (sp && rnd() < 0.1) w.command({ type: 'move', x: sp.x, z: sp.z });
        } else {
          R.time.idle += dt;
          if (w.map.safe && hurt) { /* town heals */ }
        }
        if (w.ticks % 600 === 0) { const bad = badNumber(w); if (bad) { R.errors.push({ t: T(), what: 'NaN', m: bad }); R.end = 'broken number'; break; } }
      }
      if (peek) peek(w, focus); // (1.92) a tool's window on the run, every step
      w.step(TICK);
      drain();
    }
  } catch (err) {
    R.errors.push({ t: T(), what: 'threw', m: String(err && err.stack || err).slice(0, 600) });
    R.end = 'threw';
  }
  function drain() {
    for (const ev of w.events) {
      if (ev.type === 'death' && !ev.boss && !w.map.safe) { const b = Math.floor(w.player.level / 10) * 10; (R.kills[b] = R.kills[b] || { n: 0 }).n++; }
      if (ev.type === 'playerDown') {
        const p = w.player;
        const nearBy = w.enemies.filter((e) => !e.dead && d2(e, p) < 12).sort((a, b) => d2(a, p) - d2(b, p)).slice(0, 3).map((e) => e.type + (e.elite ? '*' : ''));
        R.deaths.push({ t: Math.round(T()), lv: p.level, map: w.map.id, near: nearBy, foe: ev.foe && (ev.foe.name || ev.foe.type || ev.foe) || null, doing: focus ? (focus.id || focus.mode) : null, potions: p.potions });
        say(`DIED to ${JSON.stringify(ev.foe)}`);
        fightingBoss = null;
      } else if (ev.type === 'death' && ev.boss) {
        if (R.bossTries[ev.enemyType]) R.bossTries[ev.enemyType].wins++;
        fightingBoss = null;
      } else if (ev.type === 'bagFull') { R.bagFull = (R.bagFull || 0) + 1;
      } else if (ev.type === 'cmdFailed') R.errors.push({ t: T(), what: 'cmdFailed', m: JSON.stringify(ev).slice(0, 200) });
    }
    w.events.length = 0;
  }
  console.warn = origWarn; console.error = origErr;
  if (dbg === 'world') Object.defineProperty(R, 'world', { value: w, enumerable: false });
  R.seconds = Math.round(T());
  R.level = w.player.level;
  R.refused = w.cmdRefused || 0;
  R.at = { map: w.map.id, focus: focus && { mode: focus.mode, id: focus.id || focus.map, why: focus.why } };
  for (const k in R.from) R.from[k] = Math.round(R.from[k] * 10) / 10;
  for (const k in R.time) R.time[k] = Math.round(R.time[k]);
  for (const k in R.maps) R.maps[k] = Math.round(R.maps[k]);
  for (const k in R.field) R.field[k] = Math.round(R.field[k]);
  for (const k in R.why) R.why[k] = Math.round(R.why[k]);
  { const p = w.player; R.hero = { wish: p.wish, tier: w.worldTier(), tierMax: p.tierMax, gold: p.gold, gear: Object.fromEntries(Object.entries(p.equipped).map(([k, it]) => [k, it ? `i${it.ilvl} r${it.rarity} +${it.plus || 0}` : '-'])) }; }
  return R;
}

if (process.argv[1] && process.argv[1].endsWith('journey.mjs')) {
  const [cls = 'warrior', spec = 'berserker', seed = '1', skill = '0.4', hours = '30', until = 'unmade'] = process.argv.slice(2);
  const t0 = Date.now();
  const R = journey({ cls, spec, seed: Number(seed), skill: Number(skill), hours: Number(hours), until, careful: !process.env.CARELESS, log: process.env.QUIET ? null : (m) => console.log(m) });
  R.wall = Math.round((Date.now() - t0) / 1000);
  if (process.env.OUT) (await import('node:fs')).writeFileSync(process.env.OUT, JSON.stringify(R));
  else console.log(JSON.stringify(R, null, 1));
}
