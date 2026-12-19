// (2.7.0) Kits 8 (docs/design/kits-8-strings-evolve.md): Q strings and the weight of a finisher.
// Run with: node test/kits8.test.mjs
import { World } from '../src/sim/world.js';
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
    steps(w, 20);
    seen.push(n);
    if (i < 2) ok(p.qs && p.qs.n === i + 1 && !(p.cd.q > QSTR.gap), `${cls}: step ${i + 1} cast, the next is ready at once`, JSON.stringify(p.qs) + ' cd ' + p.cd.q);
  }
  ok(seen.join() === '1,2,3', `${cls}: the steps go 1, 2, 3`, seen.join());
  ok(!p.qs && p.cd.q > QSTR.gap * 3, `${cls}: after the finisher, the long wait`, p.cd.q);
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
  w.command({ type: 'cast', slot: 'q', x: e.x, z: e.z }); steps(w, 15);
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
  for (let i = 0; i < 2; i++) { w.command({ type: 'cast', slot: 'q', x: e.x, z: e.z }); steps(w, 15); }
  w.command({ type: 'cast', slot: 'q', x: e.x, z: e.z }); steps(w, 30);
  ok(p.x > e.x, 'Through the Shadow: the rogue strikes from behind the target', `hero ${p.x.toFixed(2)} foe ${e.x.toFixed(2)}`);
}
{
  const w = make('warrior');
  const d = qStepDef(w.qBase, 'warrior', 3);
  ok(d.type === 'leap' && d.radius >= 4.2 && d.range < 1 && d.stun > 0 && d.name === 'Falling Slam', 'Falling Slam: a leap in place and a slam all round that stuns');
  const bw = { ...w.qBase, range: 9 }, db = qStepDef(bw, 'warrior', 3);
  ok(Math.abs(db.radius - 7.2) < 1e-6, 'a cut that reaches 9 m slams 7.2 m round (it never carries a long-reach Warrior in)', db.radius);
  const m = make('mage'), b = m.qBase, d3 = qStepDef(b, 'mage', 3);
  ok(b.splash > 0 && d3.splash >= b.splash * 1.7, 'Heavy Bolt: the burst nearly twice as wide');
}

// ---- a dash calls off Falling Slam mid-air: the finisher never locks out the escape
{
  const w = make('warrior'), p = w.player, e = foe(w, 2.5);
  for (let i = 0; i < 2; i++) { w.command({ type: 'cast', slot: 'q', x: e.x, z: e.z }); steps(w, 15); }
  p.cd.e = 0;
  w.command({ type: 'cast', slot: 'q', x: e.x, z: e.z }); steps(w, 3);
  const inAir = !!(p.leap && p.leap.qFin);
  w.command({ type: 'cast', slot: 'e', x: p.x - 6, z: p.z }); steps(w, 1);
  ok(inAir && !p.leap && !!p.dash, 'mid-slam, the dash goes at once', `${inAir} ${!!p.leap} ${!!p.dash}`);
  ok(!w.telegraphs.some((t) => t.friendly && t.kind === 'circle' && t.radius >= 4), 'and the slam\'s mark on the ground is gone');
}

// ---- a parry calls it off too
{
  const w = make('warrior'), p = w.player, e = foe(w, 2.5);
  for (let i = 0; i < 2; i++) { w.command({ type: 'cast', slot: 'q', x: e.x, z: e.z }); steps(w, 15); }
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
  for (let i = 0; i < 3; i++) { w.command({ type: 'cast', slot: 'q', x: e.x, z: e.z }); steps(w, 15); }
  ok(heavy.length >= 3 && !heavy[0] && heavy[heavy.length - 1], 'only the finisher lands heavy', heavy.join());
}

// ---- not in a form, nor as the Seraph: their own Q
{
  const w = make('archer'), p = w.player;
  p.form = { id: 'x' }; ok(!w.qStringOn(), 'no string in a form'); p.form = null;
  p.possess = true; ok(!w.qStringOn(), 'nor as the Seraph'); p.possess = false;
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

console.log(`kits8: ${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
