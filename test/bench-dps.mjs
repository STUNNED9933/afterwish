// Boss DPS bench (0.51): level 100, Immortals +10/5 stars, 120 Wish, world tier V.
// Single target: 60 s on The Unmade (frozen, huge health). Also packs (mob clearing), optional.
// node test/bench-dps.mjs [filter]   env JOB=1: advanced (1.24); AVG=1: an average player (the balance target, 1.16.24); MID=1: level 75 in Epic gear instead; MOBS=1: pack clear times too;
//   HP=0.45: fight at that share of health (0.61.5: a Bloodied Berserker; the default is full health)
const repo = new URL('..', import.meta.url).pathname.replace(/\/$/, '');
if (process.env.LEGACY) globalThis.__afterwishLegacySkills = true; // (skills rework) LEGACY=1: skills as before the skill page by job (test/helpers/legacy-skills.mjs), to compare
if (process.env.ALLNEW) globalThis.__allNew = true; // (2.112.0) ALLNEW=1: every new skill of a job at once, as it was before sim/pace.js (tools/newskillfit.py)
const { World } = await import(repo + '/src/sim/world.js');
const { CONFIG } = await import(repo + '/src/config.js');
const { MAPS } = await import(repo + '/src/sim/maps.js');
const { geared, rkWait, secondPress } = await import(repo + '/test/balance.mjs');
const { JOB3 } = await import(repo + '/src/sim/jobs3.js');
const AW = await import(repo + '/src/sim/awaken.js');
if (process.env.JOBDMG) { const { JOBS } = await import(repo + '/src/sim/jobs.js'); for (const s in JOBS) JOBS[s].dmg = Number(process.env.JOBDMG); } // (1.74.38) JOBDMG=1: what the job's own effects add, with no general step up
// (1.32) LATE_RARITY and LATE_PLUS: a rung below the top (level 100 Epic, Mythic, Immortal +0, +5...), for fitting
// what changes with haste (test/share-fit.mjs)
const LATE_RARITY = process.env.LATE_RARITY != null ? Number(process.env.LATE_RARITY) : 6, LATE_PLUS = process.env.LATE_PLUS != null ? Number(process.env.LATE_PLUS) : 10;
function lateSave(cls) {
  const s = geared(cls, 100, LATE_RARITY);
  for (const k in s.equipped) { s.equipped[k].plus = LATE_PLUS; s.equipped[k].stars = Math.round(LATE_PLUS / 2); }
  const wk = LATE_PLUS / 10;
  s.wish = Math.round(120 * wk); s.wishPts = 0; s.wishStats = { might: Math.round(50 * wk), swift: Math.round(40 * wk), keen: Math.round(30 * wk) };
  s.tierMax = 5; s.worldTier = 5;
  return s;
}
// (1.35) PASSIVES=0: without the subclasses' own passives (to see what they add)
if (process.env.PASSIVES === '0') { const { BOOK, PASSIVE_SLOTS } = await import(repo + '/src/sim/skillbook.js'); for (const sp in BOOK) for (const k of PASSIVE_SLOTS) if (BOOK[sp][k]) BOOK[sp][k].apply = () => {}; }
// (1.35.1) BOOK_POWER='{"early":{"samurai":2}}': try other powers for the class skills and the book (test/book-fit.mjs)
if (process.env.BOOK_POWER) { const { BOOK_POWER } = await import(repo + '/src/sim/balance.js'); const o = JSON.parse(process.env.BOOK_POWER); for (const k in o) Object.assign(BOOK_POWER[k], o[k]); }
// (1.35.3) SEEDS=5: the middle of that many fights, each with its own roll of the dice (one fight, one roll, is the
// default and what every table was fitted on; a kit whose minute hangs on one shot, the Sharpshooter's, needs more)
const SEEDS = Math.max(1, Number(process.env.SEEDS) || 1);
let RUN = 0;
const MID = process.env.MID === '1';
const { hyperBuild: HB } = await import(repo + '/tools/convert/dryrun.mjs');
// (1.14) ETERNAL=1: the endgame the classes are balanced at: every slot a level 30 Eternal (rolled at 0.7)
const ETER = process.env.ETERNAL === '1';
const BOSS_HP = ETER ? 1e17 : 1e11;
const { rollEternal, fillSlots } = await import(repo + '/src/sim/eternal.js');
if (process.env.BOSSQ === '0') (await import('../src/sim/bossq.js')).BOSS_Q.on = false; // (2.106.0) as it is without its rule (tools/bossq.mjs --fit)
function eternalSave(cls) {
  const s = lateSave(cls);
  let k = 0.31;
  const rng = () => (k = (k * 9301 + 0.4927) % 1);
  for (const slot of ['weapon', 'helm', 'chest', 'boots', 'ring']) {
    const it = rollEternal(() => 0.7, 100, slot, cls);
    it.level = 30;
    fillSlots(it, rng);
    for (const ps of it.passives || []) ps.q = 0.7; /* (gear rework) an Eternal has none now */
    s.equipped[slot] = it;
  }
  s.level = 100;
  return s;
}
// (1.32) MID=1 LEVEL=40 RARITY=2: the same bench anywhere on the road (level 75 in Epic gear if not said)
const MID_LV = Number(process.env.LEVEL) || 75, MID_RARITY = process.env.RARITY != null ? Number(process.env.RARITY) : 3;
const LV = MID ? MID_LV : 100;
const HPF = Number(process.env.HP) || 1;
function hero(cls, spec) {
  // (gear rework) PLUS=n: the mid hero's gear at +n (and stars half that); past 100 with Hyper Stats spent, as the climb expects
  const midSave = () => { const s = geared(cls, MID_LV, MID_RARITY); const P = Number(process.env.PLUS) || 0; if (P) for (const k in s.equipped) { s.equipped[k].plus = P; s.equipped[k].stars = Math.round(P / 2); } if (MID_LV > 100 && process.env.HYPER !== "0") s.hyper = HB(MID_LV); s.tierMax = 5; s.worldTier = 5; return s; };
  const w = new World({ seed: 3 + (RUN + (Number(process.env.SEED0) || 0)) * 101, mode: 'explore', cls, save: MID ? midSave() : ETER ? eternalSave(cls) : lateSave(cls) });
  const p = w.player;
  if (!w.tree()) for (let i = 0; i < 200; i++) for (const k of ['q', 'w', 'e', 'r', 'z', 'x', 'c'] /* (skills rework) each its own level */) if (p.skillPoints > 0) w.command({ type: 'rankUp', slot: k });
  if (w.tree() && !spec) { w.command({ type: 'autoTalents' }); w.step(CONFIG.TICK); } // (skills rework) on the skill page by job: auto-assign, as a hero who pressed it every level
  w.step(CONFIG.TICK);
  if (process.env.ENL && spec && w.tree()) p.enlight = Number(process.env.ENL); // (skills rework) on the tree X and C are learnt with points: open before they are spent
  if (spec) { w.command({ type: 'chooseSpec', id: spec }); w.step(CONFIG.TICK); w.command({ type: 'autoTalents' }); w.step(CONFIG.TICK); }
  // (1.24) JOB=1: advanced (Job Advancement) in that subclass
  if (process.env.JOB === '1' && spec) { p.job = { [spec]: 1 }; w.recalcStats(); }
  // (1.75) ENL=1 or 2: that many Enlightenments (X, and C), pressed like any other skill
  if (process.env.ENL && spec) { p.enlight = Number(process.env.ENL); w.recalcStats(); }
  if (process.env.ENL && spec) { for (let i = 0; i < 10; i++) for (const k of ['en1', 'en2']) w.command({ type: 'rankUp', slot: k }); w.step(CONFIG.TICK); } // (skills rework) X and C have levels of their own: the points left go there
  // (1.76) AWK=1: every Skill Awakening of the subclass earned
  if (process.env.AWK && spec) { const { FEAT } = AW, on = process.env.AWK === '1' ? ['q', 'w', 'e', 'r'] : process.env.AWK.split(','); p.awaken = { [spec]: Object.fromEntries(on.map((k) => [k, FEAT[k].n])) }; } // (AWK=q,e: only those)
  // (1.16.11) BORROW=sharpshooter: carry that subclass's mastery in D (the Long Kunai, for a Shadowdancer)
  if (process.env.BORROW) { const b = process.env.BORROW; w.borrowable = () => [b]; w.command({ type: 'borrow', slot: 'd', spec: b }); w.step(CONFIG.TICK); p.cd.d = 0; }
  return w;
}
// (1.16.24) AVG=1: an average player, not a perfect one. They react to a skill coming back a moment late (about a
// third of a second), miss one aimed skill in five, spend a little time every few seconds dodging instead of
// attacking (more for melee, who must walk back in), and let a Wyrmshot go at a stage of their choosing, a little off
// the Perfect moment. The classes are balanced on this (the default, every skill the instant it is back and every
// timing perfect, is the ceiling).
const AVG = process.env.AVG === '1';
// (2.122.0) FLOOR=1 (with AVG=1): somebody in their first week with the class. Sees a key come back nearly a second late, misses one aimed skill in three, spends half as long again getting out of the way, presses whatever is lit first in the order of
// the bar, knows no combination, and lets a Limit Break's finisher go as soon as it is there. Ko Ko, 1 January 2027: "More difficult classes should be balanced from the skill floor, rather than the skill ceiling, thus rewarding advanced players."
const FLOOR = process.env.FLOOR === '1', NOT = (process.env.FLOOR_NOT || '').split(','), F = (k) => FLOOR && !NOT.includes(k); // FLOOR_NOT=late,miss,dodge,order,combo,finale,second: a floor player without that one failing (what a path's floor hangs on)
// (skills rework) SECS=240: a longer fight, for kits built on a 120-second rotation (two of them); 60 by default
const FIGHT = Math.max(30, Number(process.env.SECS) || 60);
function avgState(w, ranged) {
  if (!w._avg) {
    let seed = 12345 + (RUN + (Number(process.env.SEED0) || 0)) * 7919; // (2.15.7) SEED0=n: other fights than the first ones (tools/ledger.mjs checks a fit on fights it was not fitted on)
    const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
    w._avg = { rnd, ready: {}, ranged, stage: 0, release: 0 };
  }
  return w._avg;
}
// (skills rework) a kit on the 2-minute rotation (sim/rotation.js) is played as it is meant to be: the burst (C) first, and
// the finisher (R) kept for the burst's last 15 seconds, so the rotation ends on it
const { rotHold } = await import(repo + '/src/sim/rotation.js');
const { FOLLOW_SET } = await import(repo + '/src/sim/ledger.js');
const rotWait = (w, k) => rotHold(w, k); // (sim/rotation.js: a form opens the burst, a finisher ends it)
function bot(w, near, nd, ranged) {
  const p = w.player;
  if (AVG) {
    const A = avgState(w, ranged);
    // dodging: every 8 seconds, a moment spent moving instead of fighting (1.2 s melee, 0.7 s ranged)
    const ph = w.time % 8, off = (ranged ? 0.7 : 1.2) * (F('dodge') ? 1.5 : 1);
    if (ph < off) { if (!A.dodging) { A.dodging = true; w.command({ type: 'stop' }); if (p.hold) w.command({ type: 'castUp', slot: p.hold.slot }); } return; }
    A.dodging = false;
  }
  // (2.68.0) a Rogue or a Warrior left out of a pack (his daggers reach 7.5 m, his skills do not) walks back in, as a player does: he stood throwing for a quarter of a minute, pressing a skill that had nobody in reach
  if (near && nd > 4.5 && (w.cls === 'rogue' || w.cls === 'warrior' || p.spec === 'dawnwing') && p.spec !== 'corsair' && !p.dash && !p.leap && !p.ride) { w.command({ type: 'move', x: near.x, z: near.z }); return; }
  if (near && p.targetId !== near.id) w.command({ type: 'attack', id: near.id });
  const ok = (k) => {
    if (!AVG) return true;
    // the reaction: a skill that has just come back is pressed a moment later
    const A = w._avg;
    if (p.cd[k] > 0) { A.ready[k] = null; return false; }
    if (A.ready[k] == null) A.ready[k] = w.time + (F('late') ? 0.25 + Math.min(2, -Math.log(1 - A.rnd() * 0.999) * 0.6) : Math.min(1, -Math.log(1 - A.rnd() * 0.999) * 0.3));
    return w.time >= A.ready[k];
  };
  const aimAt = (k) => {
    // one aimed skill in five goes wide (an auto-aimed one still finds its mark, as it would)
    if (AVG && w._avg.rnd() < (F('miss') ? 0.33 : 0.2)) { const a = Math.atan2(near.z - p.z, near.x - p.x) + Math.PI / 2; return { x: near.x + Math.cos(a) * 6, z: near.z + Math.sin(a) * 6 }; }
    return { x: near.x, z: near.z };
  };
  // (1.74.36) a form's R is its finale and ends the form: a player keeps it for the form's last moment (or lets it go
  // off by itself when the form runs out)
  const galeShort = (k) => k === 'r' && p.spec === 'windrunner' && !p.form && (p.gale || 0) < 150; // (2.122.0) the storm only comes with the Gale full: pressed at once and for nothing, it held up every key after it (the best hands dealt less than a first week's)
  const finaleWait = (k) => galeShort(k) || k === 'r' && p.form && w.kit.r && (w.kit.r.finale || p.form.id === 'windrunner') && w.kit.r.type !== 'wyrmshot' && p.form.t > 1.2 && !(F('finale') && !(p.finAt > w.time - 4)); // (a floor player tries it, sees it waits, and tries again)
  const castK = (k, hold = false) => { if (finaleWait(k) || k === process.env.OFF) return; /* (2.37.0) OFF=e: that key never pressed (tools/kitaudit.mjs) */ if (RUN === 0) CASTS[k] = (CASTS[k] || 0) + 1; const at = aimAt(k); w.command({ type: 'cast', slot: k, x: at.x, z: at.z, ...(hold ? { hold: true } : {}) }); if (AVG) w._avg.ready[k] = null; };
  if (p.spec === 'windrunner' && !p.form && (p.gale || 0) >= 150 && ok('r')) castK('r'); // (1.14) the storm when the Gale is full
  // (1.16.18) Dragonsight's Wyrmshot: drawn in full, let go in the Perfect moment; (1.16.24) an average player picks a
  // stage (2 to 5) and lets go a little off the moment (late by about a tenth of a second, give or take 0.15)
  if (p.form && w.kit.r && w.kit.r.type === 'wyrmshot' && near) {
    const C = w.kit.r.charge, step = C.step || C.maxT;
    if (p.hold && p.hold.slot === 'r') {
      if (p.hold.t >= (AVG ? w._avg.release : C.maxT + 0.05)) w.command({ type: 'castUp', slot: 'r' });
      else w.command({ type: 'aim', x: near.x, z: near.z });
    } else if (ok('r')) {
      if (AVG) {
        const A = w._avg, stage = 2 + Math.floor(A.rnd() * 4);
        const g = (A.rnd() + A.rnd() + A.rnd() - 1.5) * 0.3; // (about normal, spread 0.15)
        A.release = Math.max(0.2, stage * step + 0.1 + g);
      }
      castK('r', true);
    }
    for (const k of ['q', 'w']) if (p.cd[k] <= 0 && w.abilityUnlocked(k) && ok(k)) { castK(k); break; }
    // (2.16.0) only Q and W in Dragonsight (91% of her fight) is right: the whole bar there breaks the Wyrmshot chain that
    // keeps it up, and her fight runs 2.5 times as long (146 s to 377 s on the Undertow, tools/dmgaudit.mjs)
    return;
  }
  { const k = secondPress && near ? secondPress(w, p) : null; if (k && (!F('second') || w._avg.rnd() < 0.06) && /* (a floor player's second press comes late, and now and then not at all) */ k !== process.env.OFF) w.command({ type: 'cast', slot: k, x: near.x, z: near.z, free: true }); } // (2.86.0)
  if (p.rk && near && process.env.OFF !== 'x' && !(rkWait ? rkWait(w, p) : true)) w.command({ type: 'cast', slot: p.rk.slot, x: near.x, z: near.z, free: true }); // (2.68.0) the R key's second press (sim/rkeys.js)
  if (p.quickShots > 0 || p.barrage || p.channelT > 0) return;
  // (1.35) the whole bar: the class skills (z x c) and the subclass's book (b1 b2 b3) too. BOOK=0: Q W E R only, as before.
  // (1.74.38) advanced: the combo's next key first (an average player plays the combo it learned)
  const combo = !F('combo') && w.jobOn() && JOB3[w.jobOn()] ? JOB3[w.jobOn()].rot.seq : null, nextK = combo ? combo[p.j3rot && w.time - p.j3rot.at <= 3 ? p.j3rot.i : 0] : null;
  const pri = F('order') && process.env.BOOK !== '0' && !process.env.SLOTS ? ['q', 'w', 'e', 'r', 'z', 'x', 'c', 'b1', 'b2', 'b3', 'en1', 'en2', 'fifth'] : process.env.BOOK === '0' ? ['w', 'q', 'r', 'e'] : process.env.SLOTS ? process.env.SLOTS.split(',') : (process.env.NOFIFTH ? [] : ['fifth']).concat(w.kit.en2 && w.kit.en2.burstBuff ? ['en2', 'w', 'en1', 'r', 'b1', 'x', 'b2', 'c', 'z', 'q', 'b3', 'e'] : ['w', 'q', 'r', 'en2', 'en1', 'b3', 'b2', 'b1', 'c', 'x', 'z', 'e']); // (skills rework) the 5th Job first, when it is there (NOFIFTH=1: without it) // (1.75) X and C when open (en2 first while X's work stands: an average player plays them as a pair)
  /* (2.112.0) a lit key first: it is what a player sees and presses, and it goes off whatever its cooldown says */ if (p.form && near && w.kit.r && w.kit.r.finale && w.kit.r.type !== 'wyrmshot' && p.cd.r <= 0 && !finaleWait('r')) return castK('r'); /* (the Limit Break's last moment is its finale's) */ if (!process.env.NOLIT && near && nd < (ranged ? 12 : 6)) { const k = litKeys(w).find((s) => (w.litFree && w.litFree() ? w.time - (w._lit || (w._lit = w.time)) > 0.2 : p.cd[s] <= 0 && ok(s))); if (k) { w._lit = 0; return castK(k); } }
  if (near && nd < (ranged ? 12 : 6)) for (const k of (nextK && !process.env.SLOTS ? [nextK, ...pri.filter((s) => s !== nextK)] : pri)) if (k !== process.env.OFF && w.kit[k] && !w.kit[k].passive && p.cd[k] <= 0 && !finaleWait(k) /* (2.86.0) kept for the form's end: it held up every other key till then */ && w.abilityUnlocked(k) && ok(k) && !(w.kit[k] && w.kit[k].type === 'whiteout' && !(p.form && p.form.meter >= 100)) && !rotWait(w, k)) { castK(k); break; }
}
// (2.112.0) LIT=1: how soon and how often this path's other keys light up (sim/shieldwork.js comboOf), for a player who presses a lit key as soon as they see it: tools/lit.mjs
const LIT = process.env.LIT === '1' ? { boss: null, pack: null } : null; const litKeys = (w) => ['z', 'w', 'x', 'c', 'e', 'b1', 'b2', 'b3'].filter((k) => w.kit[k] && w.abilityUnlocked(k) && w.comboOf(k));
function litTick(w, kind, near) { if (!LIT) return; const L = LIT[kind] || (LIT[kind] = { first: null, on: 0, t: 0, used: 0, last: 0, gap: 0 }), free = w.litFree && w.litFree(), k = litKeys(w).filter((s) => free || !(w.player.cd[s] > 0)); L.t += 1 / 60; if (k.length) { L.on += 1 / 60; if (L.first == null) L.first = L.t; }
  for (const ev of w.events) if (ev.type === 'shieldwork') { L.used++; L.gap = Math.max(L.gap, L.t - L.last); L.last = L.t; } }
function clear(w) { w.loadMap('spire', MAPS.spire.portals[0].to); for (const e of w.enemies) e.dead = true; w.enemies = []; }
let CASTS = {};
function single(cls, spec) {
  if (RUN === 0) CASTS = {};
  const w = hero(cls, spec); const p = w.player; clear(w);
  if (process.env.FOLLOWK) FOLLOW_SET.k = Number(process.env.FOLLOWK);
  if (process.env.NOCOMBO) w.comboOf = () => null; // (2.122.0) no follow-up moves at all: what they are worth to a path (tools/followfit.mjs)
  const ranged = w.basic.range > 5;
  // (0.56.3) Both stay where they start: a dash or blink toward the boss used to carry the fight off
  // the map edge, where shots stopped landing (it undercounted every class that moves as it fights).
  const hx = p.x, hz = p.z, bx = hx + (ranged ? 9 : 2.5);
  const e = w.spawnEnemy('boss3', { x: bx, z: hz, level: LV });
  e.x = e.px = bx; e.z = e.pz = hz;
  e.hp = e.maxHp = BOSS_HP; e.state = 'recover'; e.t = 1e9; e.atkCds = {};
  w.enemyDefence = () => 0; // (level 200) damage before Defence: the subclasses are evened on what they deal, Defence is the boss's own
  const by = {}, foot = {}; const orig = w.hitEnemy.bind(w); // foot: what was dealt outside a bossing form (a form has skills of its own on the same keys)
  w.hitEnemy = (en, dmg, opts = {}) => { const h0 = en.hp; const r = orig(en, dmg, opts); if (en === e) { const k = opts.of || (opts.basic ? 'basic' : opts.source || '?'); if (!p.form) foot[k] = (foot[k] || 0) + (h0 - en.hp); by[k] = (by[k] || 0) + (h0 - en.hp); } return r; };
  let at30 = 0, burstDealt = 0;
  for (let t = 0; t < 60 * FIGHT; t++) {
    if (t === (FIGHT - 30) * 60) at30 = BOSS_HP - e.hp;
    if (process.env.CURVE && t && t % 600 === 0) (single.curve || (single.curve = {}))[t / 60] = ((single.curve || {})[t / 60] || 0) + (BOSS_HP - e.hp) / (t / 60) / SEEDS; // (2.84.2) CURVE=1: the damage a second so far, every ten seconds: a fight stopped at 120 s is stopped just before everyone's second burst
    e.state = 'recover'; e.t = 1e9; e.x = e.px = bx; e.z = e.pz = hz; e.doomT = 1e9; // (0.61.5) and no Doom: at low health (HP=) it would end the fight
    if (t % 10 === 0) bot(w, e, Math.hypot(e.x - p.x, e.z - p.z), ranged);
    p.hp = p.stats.maxHp * HPF;
    const hb = e.hp;
    w.step(CONFIG.TICK);
    litTick(w, 'boss');
    if (p.burstT > w.time) burstDealt += hb - e.hp;
    if (process.env.TRACE) for (const ev of w.events) if ((ev.type === 'cast' && ev.slot && !ev.echo) || ev.type === 'empowered' || ev.type === 'wyrmmark' || ev.type === 'form' || ev.type === 'formEnd') console.log(`  ${(t / 60).toFixed(2)} ${ev.type} ${ev.slot || ev.id || ''} ${ev.fx || ''}${p.form ? ' [in form]' : ''} marks ${e.wyrm ? e.wyrm.n : '-'}`); // TRACE=1: what was pressed, when
    w.events.length = 0;
    if (!p.dash && !p.leap && !p.channel && !p.ride) { p.x = p.px = hx; p.z = p.pz = hz; }
  }
  const tot = BOSS_HP - e.hp;
  single.burst = burstDealt > 0 ? Math.round((100 * burstDealt) / tot) : null; // (skills rework) the share dealt in the bursts
  single.mp = p.stats.maxMp > 0 ? Math.round((100 * (p.mp || 0)) / p.stats.maxMp) : null; // (skills rework) the mana left at the end
  single.late = Math.round((BOSS_HP - e.hp - at30) / 30);
  single.last = Object.entries(by).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${process.env.PCT1 ? ((100 * v) / tot).toFixed(2) : Math.round((100 * v) / tot)}%`).join(' ');
  single.q = (single.q || 0) + (by.q || 0) / tot / SEEDS; // (2.106.0) tools/bossq.mjs
  single.foot = Object.fromEntries(Object.entries(foot).map(([k, v]) => [k, Number(((100 * v) / tot).toFixed(3))]));
  return Math.round(tot / FIGHT);
}
function mobs(cls, spec) {
  const w = hero(cls, spec); const p = w.player; clear(w); w.map = Object.assign({}, w.map, { portals: [] }); w.troveStart = () => null; /* (2.112.0) a rare thing met in the middle of it: its two enemies stood at 1 health till they fell together, and the minute was taken for how slowly she fights */ // (2.63.0) an Assassin dashed through the map's gate in the third pack, and the ninety seconds he then stood on the other side were taken for how slowly he fights
  const ranged = w.basic.range > 5; let total = 0; const was = w.hitEnemy.bind(w); mobs.q = mobs.all = 0; w.hitEnemy = (en, dmg, opts = {}) => { const h0 = Math.max(0, en.hp), r = was(en, dmg, opts), d = h0 - Math.max(0, en.hp); mobs.all += d; if ((opts.of || opts.source) === 'q') mobs.q += d; return r; }; // (2.125.0) how much of a pack falls to Q
  for (let pack = 0; pack < 3; pack++) {
    const cx = p.x + (ranged ? 9 : 3), cz = p.z, list = [];
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const e = w.spawnEnemy('knight', { x: cx + Math.cos(a) * 2.6, z: cz + Math.sin(a) * 2.6, level: LV });
      if (!MID) e.hp = e.maxHp = e.maxHp * 9.5; e.x = e.px = cx + Math.cos(a) * 2.6; e.z = e.pz = cz + Math.sin(a) * 2.6; list.push(e);
    }
    let t = 0;
    for (; t < 90 * 60 && list.some((e) => !e.dead); t++) {
      for (const e of list) { e.state = 'recover'; e.t = 1e9; }
      let near = null, nd = 1e9;
      for (const e of list) { if (e.dead) continue; const d = Math.hypot(e.x - p.x, e.z - p.z); if (d < nd) { nd = d; near = e; } }
      if (t % 10 === 0) bot(w, near, nd, ranged);
      p.hp = p.stats.maxHp; w.step(CONFIG.TICK); litTick(w, 'pack'); w.events.length = 0;
    }
    total += t / 60; w.enemies = w.enemies.filter((e) => !e.dead);
  }
  return total.toFixed(1) + ' s';
}
const ALL = [['warrior', null], ['archer', null], ['rogue', null], ['mage', null], ['warrior','berserker'],['warrior','bulwark'],['mage','pyromancer'],['mage','frostbinder'],['archer','sharpshooter'],['archer','windrunner'],['rogue','assassin'],['rogue','shadowdancer'],['warrior','samurai'],['archer','grovekeeper'],['mage','leymage'],['rogue','corsair'], ...(true ? [['mender', null], ['mender', 'whalesinger'], ['mender', 'soulstitcher'], ['mender', 'dawnwing']] : [])]; // (1.31) and the four new subclasses
const f = process.argv[2] ? process.argv[2].split(',') : null;
const pick = f ? ALL.filter(([c, s]) => f.includes(s || c)) : ALL;
for (const [cls, spec] of pick) {
  const st = hero(cls, spec).player.stats;
  const runs = []; single.curve = null; single.q = 0;
  for (RUN = 0; RUN < SEEDS; RUN++) runs.push(single(cls, spec));
  if (process.env.CURVE) console.log('CURVE ' + spec + ' ' + JSON.stringify(Object.fromEntries(Object.entries(single.curve).map(([k, v]) => [k, Math.round(v)]))));
  RUN = 0;
  if (process.env.JSON) { const casts = { ...CASTS }; const packs = process.env.MOBS === '1' ? parseFloat(mobs(cls, spec)) : null; runs.sort((a, b) => a - b); console.log('JSON ' + JSON.stringify({ spec, dps: runs[runs.length >> 1], by: single.last, foot: single.foot, casts, packs, packq: process.env.MOBS === '1' ? mobs.q / Math.max(1, mobs.all) : undefined, ...(LIT ? { lit: LIT } : {}) })); continue; }
  runs.sort((a, b) => a - b);
  const d = SEEDS > 1 ? Math.round((runs[(runs.length - 1) >> 1] + runs[runs.length >> 1]) / 2) : runs[0];
  console.log(`${(spec || cls + ' (base)').padEnd(15)} ad ${Math.round(st.ad)} as ${st.as.toFixed(2)} crit ${Math.round(st.crit)} haste ${Math.round(st.haste)} | boss dps ${String(d).padStart(9)} (last 30 s ${String(single.late).padStart(9)}, qshare ${single.q.toFixed(4)}${single.mp != null ? `, mana left ${single.mp}%` : ""}${single.burst != null ? `, ${single.burst}% in the bursts` : ""})${process.env.MOBS ? ' | 3 packs ' + mobs(cls, spec) : ''} | ${single.last}`);
}
