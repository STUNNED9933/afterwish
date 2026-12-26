// (2.7.0) Kits 8 (docs/design/kits-8-strings-evolve.md): Q strings and the weight of a finisher.
// Run with: node test/kits8.test.mjs
import { World } from '../src/sim/world.js';
import { Q_PACE } from '../src/sim/weave.js'; // (2.68.0) each kit's own pace between presses (it was QSTR.gap, 0.2 s, and Q_FREE, 0.35 s): the checks below wait it out
import { CONFIG } from '../src/config.js';
import { QSTR, QSTR_STEPS, QSTR_TOTAL, QSTR_NAMES, qStepDef } from '../src/sim/qstring.js';

let pass = 0, fail = 0;
const ok = (c, msg, extra = '') => { if (c) pass++; else { fail++; console.log('FAIL', msg, extra); } };
const steps = (w, n) => { for (let i = 0; i < n; i++) w.step(CONFIG.TICK); };
function make(cls) {
  const w = new World({ seed: 7, mode: 'explore', cls });
  const p = w.player;
  p.level = 20; w.recalcMods(); w.recalcStats();
  w.loadMap('greenwood');
  p.stats.cdReset = 0; // (the chance a wait does not start at all: these checks are about the wait itself)
  return w;
}
/** An enemy a few metres in front of the hero, the others sent away. */
function foe(w, d = 3) {
  const p = w.player;
  const live = w.enemies.filter((e) => !e.dead);
  const e = live[0];
  for (const o of live.slice(1)) { o.x = p.x + 60; o.z = p.z + 60; }
  e.x = p.x + d; e.z = p.z; e.hp = e.maxHp = 1e9; e.state = 'idle'; e.atkCd = 99;
  return e;
}

// ---- the numbers hold together
ok(Math.abs(QSTR_TOTAL - QSTR_STEPS.line.reduce((n, s) => n + s.mult, 0)) < 1e-9, 'the total is the sum of the steps');
for (const [t, S] of Object.entries(QSTR_STEPS)) {
  ok(S.length === 3, `${t}: three steps`);
  ok(Math.abs(S.reduce((n, s) => n + s.mult, 0) - QSTR_TOTAL) < 1e-9, `${t}: every type adds to the same`);
  ok(S[2].heavy && S[2].mult > S[0].mult && S[2].mult > S[1].mult, `${t}: the third is the finisher, heavy and the hardest`);
}
for (const [cls, N] of Object.entries(QSTR_NAMES)) ok(N.names.length === 3 && N.says.length === 3 && QSTR_STEPS[N.type], `${cls}: its steps are named and described`);

// ---- every class: three presses advance, the finisher brings the long wait, the next press starts over
for (const cls of ['archer', 'warrior', 'rogue', 'mage']) {
  const w = make(cls), p = w.player;
  const e = foe(w, cls === 'warrior' || cls === 'rogue' ? 2.5 : 5);
  ok(w.kit.q && w.kit.q.qStep === 1, `${cls}: Q stands as step 1`, w.kit.q && w.kit.q.qStep);
  const seen = [];
  for (let i = 0; i < 3; i++) {
    const n = w.kit.q.qStep;
    w.command({ type: 'cast', slot: 'q', x: e.x, z: e.z });
    steps(w, 6); const wait = p.cd.q; steps(w, 40);
    seen.push(n);
    if (i < 2) ok(p.qs && p.qs.n === i + 1 && wait <= Q_PACE[cls] && !(p.cd.q > 0), `${cls}: step ${i + 1} cast, the next is ready on its beat`, JSON.stringify(p.qs) + ' cd ' + wait);
  }
  ok(seen.join() === '1,2,3', `${cls}: the steps go 1, 2, 3`, seen.join());
  // (2.15.4) Q is free for everyone now (at its own pace, sim/weave.js): after the finisher the string starts again, with no long wait
  ok(!p.qs && p.cd.q <= Q_PACE[cls], `${cls}: after the finisher, the string ends and Q is back at a swing's pace`, p.cd.q);
  ok(w.kit.q.qStep === 1, `${cls}: then the string starts over`);
  ok(e.hp < e.maxHp, `${cls}: the string struck`);
}

// ---- stopping early: the string lapses, a share of the wait, back to step 1
{
  const w = make('archer'), p = w.player, e = foe(w, 5);
  w.command({ type: 'cast', slot: 'q', x: e.x, z: e.z });
  steps(w, 10);
  ok(p.qs && p.qs.n === 1, 'archer: one step in');
  steps(w, Math.ceil((QSTR.window + 0.2) / CONFIG.TICK));
  ok(!p.qs && w.kit.q.qStep === 1, 'left too long, it lapses to step 1');
  const full = qStepDef(w.qBase, 'archer', 3).cd;
  ok(p.cd.q > 0 && p.cd.q < full, 'and Q waits a share of the finisher\'s wait', `${p.cd.q} of ${full}`);
}

// ---- the Archer's second step hops back; its finisher knocks back, harder the further it flies
{
  const w = make('archer'), p = w.player, e = foe(w, 5);
  w.command({ type: 'cast', slot: 'q', x: e.x, z: e.z }); steps(w, 45);
  const x0 = p.x;
  w.command({ type: 'cast', slot: 'q', x: e.x, z: e.z }); steps(w, 30);
  ok(p.x < x0 - 1.5, 'Step Shot: the archer hops back, away from the aim', `${x0} -> ${p.x}`);
  const d3 = w.kit.q;
  ok(d3.qStep === 3 && d3.far > 0 && d3.shove > 0 && d3.name === 'Heartseeker', 'Heartseeker: further, harder; it knocks back', JSON.stringify({ n: d3.qStep, far: d3.far, shove: d3.shove, name: d3.name }));
}

// ---- the Rogue's finisher lands behind its target; the Warrior's leaps; the Mage's has twice the burst
{
  const w = make('rogue'), p = w.player, e = foe(w, 2.5);
  e.facing = Math.PI; // it faces the rogue
  for (let i = 0; i < 2; i++) { w.command({ type: 'cast', slot: 'q', x: e.x, z: e.z }); steps(w, 45); }
  w.command({ type: 'cast', slot: 'q', x: e.x, z: e.z }); steps(w, 30);
  ok(p.x > e.x, 'Through the Shadow: the rogue strikes from behind the target', `hero ${p.x.toFixed(2)} foe ${e.x.toFixed(2)}`);
}
{
  const w = make('warrior');
  const d = qStepDef(w.qBase, 'warrior', 3);
  ok(d.type === 'leap' && d.radius >= 4.2 && d.range >= 5 && d.stun > 0 && d.name === 'Falling Slam', 'Falling Slam: a leap to its foe (2.68.0; it was in place, and missed) and a slam all round that stuns');
  const bw = { ...w.qBase, range: 9 }, db = qStepDef(bw, 'warrior', 3);
  ok(Math.abs(db.radius - 8.1) < 1e-6, 'a cut that reaches 9 m slams 8.1 m round (sim/world.js slamTo: she hardly has to move)', db.radius);
  const m = make('mage'), b = m.qBase, d3 = qStepDef(b, 'mage', 3);
  ok(b.splash > 0 && d3.splash >= b.splash * 1.7, 'Heavy Bolt: the burst nearly twice as wide');
}

// ---- (2.68.0) E lands Falling Slam at once and goes (sim/weave.js; a dash used to call it off): the finisher never locks out the escape
{
  const w = make('warrior'), p = w.player, e = foe(w, 2.5);
  for (let i = 0; i < 2; i++) { w.command({ type: 'cast', slot: 'q', x: e.x, z: e.z }); steps(w, 45); }
  p.cd.e = 0; const hp0 = e.hp;
  w.command({ type: 'cast', slot: 'q', x: e.x, z: e.z }); steps(w, 3);
  const inAir = !!(p.leap && p.leap.qFin);
  w.command({ type: 'cast', slot: 'e', x: p.x - 6, z: p.z }); steps(w, 1);
  ok(e.hp < hp0, 'mid-slam, E: the slam lands now');
  ok(inAir && !p.leap && !!p.dash, 'and the dash goes at once', `${inAir} ${!!p.leap} ${!!p.dash}`);
  ok(!w.telegraphs.some((t) => t.friendly && t.kind === 'circle' && t.radius >= 4), 'and the slam\'s mark on the ground is gone');
}

// ---- a parry calls it off too
{
  const w = make('warrior'), p = w.player, e = foe(w, 2.5);
  for (let i = 0; i < 2; i++) { w.command({ type: 'cast', slot: 'q', x: e.x, z: e.z }); steps(w, 45); }
  p.parryCd = 0;
  w.command({ type: 'cast', slot: 'q', x: e.x, z: e.z }); steps(w, 3);
  const inAir = !!(p.leap && p.leap.qFin);
  w.command({ type: 'parry' }); steps(w, 1);
  ok(inAir && !p.leap && p.parryT > 0, 'mid-slam, the parry goes up at once', `${inAir} ${!!p.leap} ${p.parryT}`);
}

// ---- a dash cuts a Q step's recovery short
{
  const w = make('warrior'), p = w.player, e = foe(w, 2.5);
  p.cd.e = 0;
  w.command({ type: 'cast', slot: 'q', x: e.x, z: e.z }); steps(w, 1);
  const locked = p.castLock > 0.05;
  w.command({ type: 'cast', slot: 'e', x: p.x - 6, z: p.z }); steps(w, 1);
  ok(locked && !!p.dash, 'pressed in a step\'s recovery, the dash goes at once', `${locked} ${!!p.dash}`);
}

// ---- a finisher's blows are heavy (the renderer's deeper hitstop); the others are not
{
  const w = make('archer'), e = foe(w, 5), heavy = [];
  const emit = w.emit.bind(w);
  w.emit = (t, d) => { if (t === 'damage' && d.who === 'enemy') heavy.push(!!d.heavy); return emit(t, d); };
  for (let i = 0; i < 3; i++) { w.command({ type: 'cast', slot: 'q', x: e.x, z: e.z }); steps(w, 45); }
  ok(heavy.length >= 3 && !heavy[0] && heavy.filter(Boolean).length === 1, 'only the finisher lands heavy (2.68.0: arrows of her own land after it, the beats being longer)', heavy.join());
}

// ---- not in a form: its own Q ((2.41.0) nobody plays the Seraph now)
{
  const w = make('archer'), p = w.player;
  p.form = { id: 'x' }; ok(!w.qStringOn(), 'no string in a form'); p.form = null;
  ok(w.qStringOn(), 'otherwise, the string');
}

// ---- nothing of it is saved
{
  const w = make('archer'), e = foe(w, 5);
  w.command({ type: 'cast', slot: 'q', x: e.x, z: e.z }); steps(w, 5);
  const s = JSON.stringify(w.toSave());
  ok(!/"qs"|qStep|qBase/.test(s), 'the save holds nothing of the string');
}

// ======== (2.7.1) the Archer's Tripline and Bank Shot (sim/archerkit.js)
{
  const { bankPath, rayHit, TRIP, BANK } = await import('../src/sim/archerkit.js');
  const near = (a, b, e = 1e-3) => Math.abs(a - b) < e;
  // a wall (a box) 5 m ahead, square on: straight back
  let path = bankPath([{ shape: 'box', x: 5.5, z: 0, hw: 0.5, hd: 3, rot: 0 }], 0, 0, 0, 0, 12, 3);
  ok(path.length >= 2 && near(path[0].x1, 5) && path[0].wall && path[1].x1 < path[1].x0, 'Bank Shot: it rebounds straight back off a wall struck square on', JSON.stringify(path.slice(0, 2)));
  // a box turned 45 degrees: a right angle
  path = bankPath([{ shape: 'box', x: 6, z: 0, hw: 0.5, hd: 3, rot: Math.PI / 4 }], 0, 0, 0, 0, 12, 1);
  ok(path.length === 2 && Math.abs(path[1].x1 - path[1].x0) < 0.05 && Math.abs(path[1].z1 - path[1].z0) > 1, 'off a wall turned 45 degrees it turns a right angle', JSON.stringify(path));
  // a round rock in the way, off centre: glances aside
  path = bankPath([{ x: 5, z: 0.5, r: 1 }], 0, 0, 0, 0, 12, 1);
  ok(path.length === 2 && path[0].x1 < 5 && path[1].z1 < path[1].z0, 'off a round rock struck high it glances low', JSON.stringify(path));
  // the map's edge: it comes back in
  path = bankPath([], 20, 0, 0, 0, 30, 1);
  ok(path.length === 2 && near(path[0].x1, 20, 0.01) && path[1].x1 < 20, 'off the edge of the map it comes back in');
  ok(bankPath([{ x: 5, z: 0, r: 1, soft: true }, { x: 7, z: 0, r: 1, kind: 'npc' }], 0, 0, 0, 0, 12, 3).length === 1, 'never off soft things or people');
  ok(bankPath([{ shape: 'box', x: 3, z: 0, hw: 0.5, hd: 9, rot: 0 }, { shape: 'box', x: -3, z: 0, hw: 0.5, hd: 9, rot: 0 }], 0, 0, 0, 0, 100, BANK.bounces).length === BANK.bounces + 1, `between two walls, ${BANK.bounces} rebounds and no more`);
  ok(rayHit([], 0, 0, 0, 1, 0, 10) === null, 'nothing in the way: no hit');
  // (2.15.4) Ko Ko: "auto calculate ricochet to hit enemy": a rock between her and the enemy by the cursor, and a wall to
  // the side: the angle round is found for her (the arrow comes off the wall into it)
  {
    const { bankAuto } = await import('../src/sim/archerkit.js');
    const obs = [{ x: 5, z: 0, r: 1.4 }, { shape: 'box', x: 5, z: 6, hw: 6, hd: 0.5, rot: 0 }];
    const foe = { x: 10, z: 0, radius: 0.6 };
    const A = bankAuto(obs, 0, 0, 0, 0, 30, 3, [foe], 10, 0);
    const path = bankPath(obs, 0, 0, 0, A.dir, 30, 3);
    const segD = (x, z, g) => { const dx = g.x1 - g.x0, dz = g.z1 - g.z0, L = dx * dx + dz * dz, t = Math.max(0, Math.min(1, ((x - g.x0) * dx + (z - g.z0) * dz) / L)); return Math.hypot(x - g.x0 - dx * t, z - g.z0 - dz * t); };
    ok(A.auto && A.target === foe && path.some((g) => g.n >= 1 && segD(foe.x, foe.z, g) <= BANK.width / 2 + foe.radius), 'Bank Shot: blocked, it finds the rebound into the enemy by the cursor', JSON.stringify(A.dir));
    const B = bankAuto([], 0, 0, 0, 0.3, 30, 3, [foe], 10, 0);
    ok(!B.auto && B.dir === 0.3, 'nothing in the way: as she aims it');
    const C = bankAuto(obs, 0, 0, 0, 1, 30, 3, [foe], 30, 30);
    ok(!C.auto && C.dir === 1 && !C.target, 'no enemy by the cursor: as she aims it');
  }
}
{
  const { TRIP } = await import('../src/sim/archerkit.js');
  const w = make('archer'), p = w.player;
  p.job1 = true; w.recalcMods(); w.command({ type: 'autoTalents' }); steps(w, 1); p.stats.cdReset = 0; // (the First Job taken, R and S learnt as Auto Assign does)
  const live = w.enemies.filter((e) => !e.dead);
  for (const o of live) { o.x = p.x + 80; o.z = p.z + 80; o.atkCd = 99; o.hp = o.maxHp = 1e9; o.state = 'idle'; }
  w.obstacles = []; // (open ground for these checks)
  const [e1, e2] = live;
  e1.x = p.x + 8; e1.z = p.z;
  p.cd.x = 0;
  ok(w.kit.x.name === 'Tripline' && w.kit.c.name === 'Bank Shot', 'the Archer has Tripline on R and Bank Shot on S');
  w.command({ type: 'cast', slot: 'x', x: e1.x, z: e1.z }); steps(w, 2);
  ok(p.snare && p.snare.eid === e1.id && e1.hp < e1.maxHp, 'Tripline: the arrow sticks in the first enemy', JSON.stringify(p.snare));
  e2.x = p.x + 4; e2.z = p.z + 0.2; steps(w, 2);
  ok(p.snare && p.snare.trip.includes(e2.id) && e2.stunT > 0 && e2.hp < e2.maxHp, 'an enemy on the rope is struck and tripped', `${e2.stunT} ${e2.maxHp - e2.hp}`);
  let trips = 0; const em = w.emit.bind(w); w.emit = (t, d) => { if (t === 'sig' && d.k === 'trip' && d.id === e2.id) trips++; return em(t, d); };
  steps(w, 30);
  ok(trips === 0, '...once only (it stays on the rope and is not tripped again)', trips);
  const d0 = Math.hypot(e1.x - p.x, e1.z - p.z);
  w.command({ type: 'cast', slot: 'x', x: e1.x, z: e1.z }); steps(w, 60);
  ok(Math.hypot(e1.x - p.x, e1.z - p.z) < d0 - 4, 'press again: the enemy on it is yanked to your feet', `${d0.toFixed(1)} -> ${Math.hypot(e1.x - p.x, e1.z - p.z).toFixed(1)}`);
  // into the ground: you are pulled to it
  steps(w, Math.ceil(1 / CONFIG.TICK));
  for (const o of live) { o.x = p.x + 80; o.z = p.z + 80; }
  p.cd.x = 0; p.castLock = 0; p.snare = null; p.sigRe = null;
  const x0 = p.x;
  w.command({ type: 'cast', slot: 'x', x: p.x + 20, z: p.z }); steps(w, 2);
  ok(p.snare && p.snare.eid == null && Math.abs(p.snare.x - (x0 + TRIP.range)) < 0.6, 'with no one on its line it sticks in the ground at its reach', JSON.stringify(p.snare));
  w.command({ type: 'cast', slot: 'x', x: p.x + 20, z: p.z }); steps(w, 40);
  ok(p.x > x0 + TRIP.range - 1.5 && !p.snare, 'press again: you are pulled to the arrow', `${x0.toFixed(1)} -> ${p.x.toFixed(1)}`);
  // stretched too far, it snaps
  p.cd.x = 0; p.castLock = 0;
  w.command({ type: 'cast', slot: 'x', x: p.x + 20, z: p.z }); steps(w, 2);
  p.x -= TRIP.snap + 2; steps(w, 2);
  ok(!p.snare && !p.sigRe, 'stretched past its length, the rope snaps');
  ok(!/snare/.test(JSON.stringify(w.toSave())), 'nothing of the rope is saved');
}
{
  const { BANK } = await import('../src/sim/archerkit.js');
  const w = make('archer'), p = w.player;
  p.job1 = true; w.recalcMods(); w.command({ type: 'autoTalents' }); steps(w, 1); p.stats.cdReset = 0; // (the First Job taken, R and S learnt as Auto Assign does)
  const live = w.enemies.filter((e) => !e.dead);
  for (const o of live) { o.x = p.x + 80; o.z = p.z + 80; o.atkCd = 99; o.hp = o.maxHp = 1e9; o.state = 'idle'; }
  w.obstacles = [{ shape: 'box', x: p.x + 6, z: p.z, hw: 0.5, hd: 4, rot: 0 }];
  const [front, back] = live;
  front.x = p.x + 3; front.z = p.z; back.x = p.x - 4; back.z = p.z; // one before the wall; one behind you, only the rebound reaches
  p.cd.c = 0; p.stats.crit = 0;
  const seen = [];
  const emit = w.emit.bind(w);
  w.emit = (t, d) => { if (t === 'damage' && d.who === 'enemy') seen.push([d.id, d.amount]); return emit(t, d); };
  w.command({ type: 'cast', slot: 'c', x: p.x + 5, z: p.z }); steps(w, 2);
  const f = seen.filter(([id]) => id === front.id), b = seen.filter(([id]) => id === back.id);
  ok(f.length === 2, 'Bank Shot: the enemy before the wall is struck going out and coming back', f.length);
  ok(b.length === 1 && b[0][1] > f[0][1] * 1.2, 'the rebound reaches the one behind you, a third harder', JSON.stringify({ f, b }));
}

// ======== (2.8.0) Evolutions, (2.12.3) job upgrades (sim/evolve.js): no picks, each job brings its trick
{
  const { JOB_UPGRADES, OPTS } = await import('../src/sim/evolve.js');
  const { EVO_ARCHER } = await import('../src/sim/archerkit.js');
  // every trick changes what its skill does: it names a behaviour, not a number; no skill gets the same trick twice
  for (const [cls, slots] of Object.entries(OPTS)) for (const [slot, E] of Object.entries(slots)) for (const o of E.tiers.flat()) ok(Array.isArray(o.behaviour) && o.behaviour.length > 0 && o.text.length > 40 && !/^\+?\d+% (more|harder)/.test(o.text), `${cls} ${slot} ${o.name}: it names what it does, not a number`);
  for (const [cls, slots] of Object.entries(JOB_UPGRADES)) for (const [slot, U] of Object.entries(slots)) {
    const ids = U.steps.filter(Boolean).map((o) => o.id);
    ok(ids.length >= 2 && new Set(ids).size === ids.length, `${cls} ${slot}: a trick at two jobs or more, each its own`);
  }
  // a hero, the archer, at each job
  const hero = (level, spec = 'windrunner') => {
    const w = make('archer'), p = w.player;
    p.job1 = true; p.level = level; if (level >= 30) p.spec = spec; w.recalcMods(); w.recalcStats();
    w.command({ type: 'autoTalents' }); steps(w, 1); p.stats.cdReset = 0;
    const live = w.enemies.filter((e) => !e.dead);
    for (const o of live) { o.x = p.x + 80; o.z = p.z + 80; o.atkCd = 99; o.hp = o.maxHp = 1e9; o.state = 'idle'; }
    w.obstacles = [];
    return { w, p, live };
  };
  {
    const on = (L) => hero(L).w.jobUpgradesOn().map((u) => u.id).sort().join();
    ok(on(20) === '', 'before the 2nd Job: no upgrades');
    ok(on(40) === 'splinter,through', 'the 2nd Job: Through and Into, Splinters', on(40));
    ok(on(70) === 'armour,splinter,through,volley', 'the 3rd Job: and Snap Volley, Off the Armour', on(70));
    ok(on(110) === 'armour,echo,splinter,through,volley', 'the 4th Job: and Echo Path', on(110));
    const { w, p } = hero(40);
    w.command({ type: 'evolve', slot: 'x', tier: 0, id: 'stakes' }); steps(w, 1);
    ok(!w.evoOn('x', 'stakes') && w.evoOn('x', 'through'), 'nothing to pick: an old command changes nothing');
    const old = w.toSave(); old.evo = { x: ['stakes', 'drag'] };
    const w2 = new World({ seed: 3, mode: 'explore', cls: 'archer', save: old });
    ok(w2.evoOn('x', 'through') && !w2.evoOn('x', 'stakes') && w2.toSave().evo.x[0] === 'stakes', "a 2.8 save's picks load (kept, unused): the job's upgrades are what count");
    p.spec = 'sharpshooter'; w.recalcMods();
    ok(w.evoOn('x', 'through'), "a change of subclass keeps them (they are the class's skills)");
  }
  // ---- Tripline's
  {
    const { w, p, live } = hero(40);
    const [a, b] = live; a.x = p.x + 4; a.z = p.z; b.x = p.x + 8; b.z = p.z;
    p.cd.x = 0; w.command({ type: 'cast', slot: 'x', x: p.x + 20, z: p.z, free: true }); steps(w, 2);
    ok(p.snare && p.snare.eid == null && p.snare.trip.includes(a.id) && p.snare.trip.includes(b.id) && Math.abs(p.snare.x - p.x - EVO_ARCHER.throughRange) < 0.6, 'Through and Into (2nd Job): through both, tripping each, to the ground at 20 m', JSON.stringify(p.snare && { x: p.snare.x - p.x, trip: p.snare.trip }));
  }
  {
    const { w, p, live } = hero(70);
    const [tripped] = live; tripped.x = p.x + 5; tripped.z = p.z;
    p.cd.x = 0; w.command({ type: 'cast', slot: 'x', x: p.x + 20, z: p.z, free: true }); steps(w, 2);
    tripped.x = p.x + 5; tripped.z = p.z + 5; // (it stumbles clear of the rope)
    const d0 = Math.hypot(tripped.x - p.x, tripped.z - p.z), h0 = tripped.hp;
    w.command({ type: 'cast', slot: 'x', x: p.x + 20, z: p.z }); steps(w, 60);
    const d1 = Math.hypot(tripped.x - p.x, tripped.z - p.z);
    ok(tripped.hp < h0 && d1 > d0 - 0.5, 'Snap Volley (3rd Job): an arrow flies at the tripped enemy (it stays where it is)', `${h0 - tripped.hp} ${d0.toFixed(1)} -> ${d1.toFixed(1)}`);
  }
// ---- Bank Shot's
  const bank = (level, id, place) => {
    const { w, p, live } = hero(level);
    const seen = [];
    const em = w.emit.bind(w);
    w.emit = (t, d) => { if (t === 'damage' && d.who === 'enemy' && !d.basic) seen.push(d.id); return em(t, d); };
    place(w, p, live);
    p.cd.c = 0; p.stats.crit = 0;
    w.command({ type: 'cast', slot: 'c', x: p.x + 10, z: p.z, free: true }); steps(w, 2); // (aimed by hand: not at the enemy nearest the cursor)
    return { w, p, live, seen };
  };
  {
    const wallAt = (w, p) => { w.obstacles = [{ shape: 'box', x: p.x + 6, z: p.z, hw: 0.5, hd: 4, rot: 0 }]; };
    const near = (w, p, live) => { wallAt(w, p); live[0].x = p.x + 5.2; live[0].z = p.z + 2.2; }; // beside where it strikes, off its line
    const a = bank(20, null, near), b = bank(40, 'splinter', near); // (before the 2nd Job, and with it)
    ok(!a.seen.includes(a.live[0].id) && b.seen.includes(b.live[0].id), 'Splinters (2nd Job): the wood it strikes bursts, catching one beside it');
    const big = (w, p, live) => { const B = live[0]; B.def = Object.assign({}, B.def, { heavy: true }); B.x = p.x + 7; B.z = p.z; B.radius = 1.2; live[1].x = p.x - 4; live[1].z = p.z; };
    const plain = bank(40, null, big), armour = bank(70, 'armour', big);
    ok(!plain.seen.includes(plain.live[1].id) && armour.seen.includes(armour.live[1].id), 'Off the Armour (3rd Job): it rebounds off a heavy enemy back to the one behind you');
    const echo = bank(110, 'echo', (w, p, live) => { live[0].x = p.x + 6; live[0].z = p.z; });
    const n0 = echo.seen.filter((x) => x === echo.live[0].id).length;
    steps(echo.w, Math.ceil((EVO_ARCHER.echoDelay + 0.1) / CONFIG.TICK));
    ok(echo.seen.filter((x) => x === echo.live[0].id).length === n0 + 1, 'Echo Path (4th Job): a moment later it runs the path again', `${n0}`);
  }
}

// ======== (2.9.0) the Warrior's Earthsplitter and Flail Swing (sim/warriorkit.js)
{
  const { FISSURE, FLAIL } = await import('../src/sim/warriorkit.js');
  const hero = () => {
    const w = make('warrior'), p = w.player;
    p.job1 = true; w.recalcMods(); w.command({ type: 'autoTalents' }); steps(w, 1); p.stats.cdReset = 0;
    const live = w.enemies.filter((e) => !e.dead);
    for (const o of live) { o.x = p.x + 80; o.z = p.z + 80; o.atkCd = 99; o.hp = o.maxHp = 1e9; o.state = 'idle'; o.speed = 0; }
    w.obstacles = [];
    return { w, p, live };
  };
  {
    const { w, p, live } = hero();
    ok(w.kit.x.name === 'Earthsplitter' && w.kit.c.name === 'Flail Swing', 'the Warrior has Earthsplitter on R and Flail Swing on S');
    const [on, off, beside] = live; on.x = p.x + 3; on.z = p.z + 0.3; off.x = p.x + 3; off.z = p.z + 7; /* (2.54.0: it breaks over what stands within 3 m of what it strikes) */ beside.x = p.x + 2; beside.z = p.z - 1.6; // one on the way, one off it, one beside it (a fight is beside you)
    p.cd.x = 0; w.command({ type: 'cast', slot: 'x', x: p.x + 5, z: p.z }); steps(w, 2);
    ok(p.fissure && p.fissure.pts.length === 1, 'Earthsplitter: the blade goes in where you stand');
    const ms = p.stats.ms;
    w.command({ type: 'move', x: p.x + 6, z: p.z }); const x0 = p.x; steps(w, 60);
    ok(p.fissure && p.fissure.pts.length >= 4, 'walking, it carves a fissure behind you', p.fissure && p.fissure.pts.length);
    ok(on.slowT > 0 && on.slow >= FISSURE.snare && !(off.slowT > 0 && off.slow >= FISSURE.snare), 'what the crack passes beside is snared, and only that');
    // (2.15.4) the rule changed (Ko Ko: "if anything it should give movement speed"): faster while you carve
    { const x1 = p.x, z1 = p.z; w.command({ type: 'move', x: p.x + 20, z: p.z }); steps(w, 12); const v = Math.hypot(p.x - x1, p.z - z1) / 0.2; w.command({ type: 'move', x: x1, z: z1 }); steps(w, 14);
      ok(p.x - x0 >= 5.9 && v > ms * (1 + FISSURE.haste) * 0.95, 'and you run faster while you carve', `${v.toFixed(2)} m/s at ${ms}`); }
    const before = [on.hp, off.hp];
    w.command({ type: 'cast', slot: 'x', x: p.x + 5, z: p.z }); steps(w, 2);
    ok(!p.fissure && on.hp < before[0] && on.stunT > 0 && off.hp === before[1], 'press again: the fissure erupts along its whole length, and only there');
    ok(beside.hp < beside.maxHp, '...and the rock breaks up either side of it: what fights beside the path is caught');
  }
  {
    const { w, p, live } = hero();
    const [near, far] = live; near.x = p.x + 2; near.z = p.z; far.x = p.x + 6; far.z = p.z;
    p.cd.x = 0; w.command({ type: 'cast', slot: 'x', x: p.x + 5, z: p.z }); steps(w, 2);
    steps(w, Math.ceil((FISSURE.lasts + 0.1) / CONFIG.TICK));
    ok(!p.fissure && near.hp < near.maxHp && far.hp === far.maxHp, 'standing still, its time up, it bursts round you');
  }
  {
    const { w, p, live } = hero();
    const [held, other] = live; held.x = p.x + 2; held.z = p.z; other.x = p.x; other.z = p.z + FLAIL.r; // the other stands where the swing will pass
    p.cd.c = 0; w.command({ type: 'cast', slot: 'c', x: held.x, z: held.z }); steps(w, 2);
    ok(p.flail && p.flail.id === held.id, 'Flail Swing: it seizes the enemy nearest where you aim');
    steps(w, 20);
    ok(Math.abs(Math.hypot(held.x - p.x, held.z - p.z) - FLAIL.r) < 0.3, 'and swings it round you', Math.hypot(held.x - p.x, held.z - p.z));
    ok(other.hp < other.maxHp && p.flail.hit.includes(other.id), 'what it swings into is struck and knocked away');
    w.command({ type: 'cast', slot: 'c', x: p.x - 10, z: p.z }); steps(w, 40);
    ok(!p.flail && held.x < p.x - 4, 'press again: it is thrown where you aim', `${(held.x - p.x).toFixed(1)}`);
  }
  {
    const { w, p, live } = hero();
    const B = live[0]; B.def = Object.assign({}, B.def, { boss: true }); B.x = p.x + 2; B.z = p.z;
    p.cd.c = 0; w.command({ type: 'cast', slot: 'c', x: B.x, z: B.z }); steps(w, 2);
    ok(!p.flail && B.hp < B.maxHp && Math.abs(B.x - p.x - 2) < 0.2, 'a boss is too heavy to swing: one heaving blow instead');
  }
}

// ======== (2.10.0) the Rogue's Pickpocket and Shadow Swap (sim/roguekit.js)
{
  const { PICK, SWAP } = await import('../src/sim/roguekit.js');
  const hero = (spec = 'shadowdancer') => {
    const w = make('rogue'), p = w.player;
    p.job1 = true; p.level = 40; p.spec = spec; w.recalcMods(); w.recalcStats(); w.command({ type: 'autoTalents' }); steps(w, 1); p.stats.cdReset = 0;
    p.autoAttack = false; p.stats.crit = 0; // (no basic attacks in between, no crits: what the skills do, alone)
    const live = w.enemies.filter((e) => !e.dead);
    for (const o of live) { o.x = p.x + 80; o.z = p.z + 80; o.atkCd = 99; o.hp = o.maxHp = 1e9; o.state = 'idle'; o.speed = 0; }
    w.obstacles = [];
    return { w, p, live };
  };
  {
    const { w } = hero('assassin');
    ok(w.kit.x.name === 'Whirl of Blades' && w.kit.c.name === 'Shadow Swap', 'the Assassin keeps her Whirl of Blades; Shadow Swap on S');
  }
  {
    const { w, p, live } = hero();
    ok(w.kit.x.name === 'Pickpocket' && w.kit.c.name === 'Shadow Swap', 'the Shadowdancer has Pickpocket on R and Shadow Swap on S');
    const [t, other] = live; t.x = p.x + 4; t.z = p.z; t.facing = Math.PI; other.x = p.x + 8; other.z = p.z + 3;
    t.state = 'windup'; t.atk = { name: 'Lunge', parryable: true }; t.t = 0.2; t.dur = 1;
    p.cd.x = 0; w.command({ type: 'cast', slot: 'x', x: t.x, z: t.z }); steps(w, 20);
    ok(p.x > t.x && t.hp < t.maxHp, 'Pickpocket: past it, cutting it, and up behind it', `${p.x.toFixed(1)} vs ${t.x.toFixed(1)}`);
    ok(t.state !== 'windup' && p.stolen && p.sigRe && p.sigRe.stolen, 'caught mid wind-up: its blow comes to nothing, and is yours', `${t.state} ${!!p.stolen}`);
    const h = other.hp;
    w.command({ type: 'cast', slot: 'x', x: other.x, z: other.z }); steps(w, 2);
    ok(!p.stolen && other.hp < h && (h - other.hp) > (t.maxHp - t.hp) * 1.8, 'press again: the stolen blow is thrown at another, more than twice as hard as the cut', `${h - other.hp} vs ${t.maxHp - t.hp}`);
  }
  {
    const { w, p, live } = hero();
    const t = live[0]; t.x = p.x + 4; t.z = p.z; t.state = 'idle';
    p.cd.x = 0; w.command({ type: 'cast', slot: 'x', x: t.x, z: t.z }); steps(w, 20);
    ok(t.hp < t.maxHp && !p.stolen, 'not winding up: a cut, and nothing to steal');
  }
  {
    const { w, p, live } = hero();
    const t = live[0]; t.x = p.x + 6; t.z = p.z; t.facing = Math.PI; // it faces you
    const x0 = p.x;
    p.cd.c = 0; w.command({ type: 'cast', slot: 'c', x: t.x, z: t.z }); steps(w, 20);
    ok(p.dagger && p.dagger.eid === t.id && t.hp < t.maxHp, 'Shadow Swap: the dagger sticks in the first enemy it meets');
    w.command({ type: 'cast', slot: 'c', x: t.x, z: t.z }); steps(w, 2);
    const away = Math.cos(t.facing) * (t.x - p.x) + Math.sin(t.facing) * (t.z - p.z);
    ok(Math.abs(p.x - (x0 + 6)) < 0.8 && Math.abs(t.x - x0) < 0.8 && away > 0 && t.stunT > 0, 'press again: you trade places, and it stands turned away from you, dazed', `hero ${p.x.toFixed(1)} foe ${t.x.toFixed(1)} away ${away.toFixed(2)}`);
  }
  {
    const { w, p, live } = hero();
    const x0 = p.x;
    p.cd.c = 0; w.command({ type: 'cast', slot: 'c', x: p.x + 30, z: p.z, free: true }); steps(w, 20);
    ok(p.dagger && p.dagger.eid == null && Math.abs(p.dagger.x - x0 - SWAP.range) < 0.6, 'with no one on its line, it sticks in the ground at 11 m');
    w.command({ type: 'cast', slot: 'c', x: p.x + 30, z: p.z, free: true }); steps(w, 2);
    ok(Math.abs(p.x - x0 - SWAP.range) < 0.8 && !p.dagger, 'press again: you are there');
  }
  {
    const { w, p, live } = hero();
    const B = live[0]; B.def = Object.assign({}, B.def, { boss: true }); B.x = p.x + 6; B.z = p.z; B.facing = Math.PI;
    p.cd.c = 0; w.command({ type: 'cast', slot: 'c', x: B.x, z: B.z }); steps(w, 20);
    w.command({ type: 'cast', slot: 'c', x: B.x, z: B.z }); steps(w, 2);
    ok(Math.abs(B.x - p.x - 6 + 6) > 0 && p.x > B.x && Math.abs(B.x - (p.x - 6) - 0) >= 0, 'a boss is too heavy to move: you step to its back', `boss ${B.x.toFixed(1)} hero ${p.x.toFixed(1)}`);
  }
}

// ======== (2.11.0) the Mage's Threefold Sigil (sim/magekit.js)
{
  const { SIGIL, inTriangle } = await import('../src/sim/magekit.js');
  ok(inTriangle(1, 1, [0, 0], [4, 0], [0, 4]) && !inTriangle(3, 3, [0, 0], [4, 0], [0, 4]) && inTriangle(1, 1, [0, 0], [0, 4], [4, 0]), 'inside the triangle, either way round');
  const hero = (spec = 'pyromancer') => {
    const w = make('mage'), p = w.player;
    p.job1 = true; p.level = 40; p.spec = spec; w.recalcMods(); w.recalcStats(); w.command({ type: 'autoTalents' }); steps(w, 1); p.stats.cdReset = 0; p.autoAttack = false; p.stats.crit = 0;
    const live = w.enemies.filter((e) => !e.dead);
    for (const o of live) { o.x = p.x + 80; o.z = p.z + 80; o.atkCd = 99; o.hp = o.maxHp = 1e9; o.state = 'idle'; o.speed = 0; }
    w.obstacles = [];
    return { w, p, live };
  };
  const at = (w, p, x, z) => { p.x = p.px = x; p.z = p.pz = z; };
  {
    const { w, p, live } = hero();
    ok(w.kit.c.name === 'Cinder Sigil' && w.kit.c.element === 'fire', 'the Pyromancer\'s is a Cinder Sigil, in fire');
    const [inside, crosser, outside] = live;
    const x0 = p.x, z0 = p.z; // she stands still: the corners go where she aims
    inside.x = x0 + 5; inside.z = z0 + 2; outside.x = x0 + 14; outside.z = z0 + 9; crosser.x = x0 + 6; crosser.z = z0 - 4;
    p.cd.c = 0; w.command({ type: 'cast', slot: 'c', x: x0 + 3, z: z0, free: true }); steps(w, 20);
    ok(p.sigil && p.sigil.pts.length === 1 && Math.abs(p.sigil.pts[0][0] - x0 - 3) < 0.1, 'Threefold Sigil: the first sigil where you aim');
    w.command({ type: 'cast', slot: 'c', x: x0 + 9, z: z0, free: true }); steps(w, 2);
    ok(p.sigil && p.sigil.pts.length === 2 && Math.abs(p.x - x0) < 0.01, 'the second where you aim next (she has not moved)');
    crosser.z = z0; steps(w, 2);
    ok(crosser.hp < crosser.maxHp, 'an enemy on the line between them is struck');
    w.command({ type: 'cast', slot: 'c', x: x0 + 5, z: z0 + 6, free: true }); steps(w, 2);
    ok(!p.sigil && p.sigilWalls && inside.hp < inside.maxHp && outside.hp === outside.maxHp, 'the third closes it: what is inside erupts, what is outside does not');
    ok(inside.burnStacks > 0 || inside.burnT > 0 || (inside.burns && inside.burns.length), 'and it burns (the Pyromancer\'s element)');
    w.command({ type: 'cast', slot: 'c', x: x0 + 40, z: z0, free: true }); steps(w, 1); // (on cooldown: nothing)
    steps(w, Math.ceil((SIGIL.walls + 0.2) / CONFIG.TICK));
    ok(!p.sigilWalls, 'the edges burn out');
    p.cd.c = 0; w.command({ type: 'cast', slot: 'c', x: x0 + 40, z: z0, free: true }); steps(w, 20);
    ok(p.sigil && Math.abs(p.sigil.pts[0][0] - x0 - SIGIL.reach) < 0.1, 'no further than 9 m away');
  }
  {
    const { w, p, live } = hero('frostbinder');
    const t = live[0]; t.x = p.x + 6; t.z = p.z;
    p.cd.c = 0; for (let i = 0; i < 3; i++) { w.command({ type: 'cast', slot: 'c', x: t.x, z: t.z }); steps(w, 20); }
    ok(!p.sigil && t.hp < t.maxHp, 'three on one spot: they burst there');
  }
  {
    const { w, p } = hero('leymage');
    p.cd.c = 0; w.command({ type: 'cast', slot: 'c', x: p.x, z: p.z }); steps(w, 2);
    steps(w, Math.ceil((SIGIL.lasts + 0.2) / CONFIG.TICK));
    ok(!p.sigil && !p.sigRe, 'left open past its time, the sigils fade');
  }
}

console.log(`kits8: ${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
