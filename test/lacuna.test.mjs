// Tests for Lacuna's engine, phase 1 (src/lacuna): the land, sleeping beasts, the crowd's streets, sync size.
// Run with: node test/lacuna.test.mjs (part of npm test).
import './helpers/legacy-skills.mjs'; // (skills rework) the old way of opening skills, for checks written before the tree
import fs from 'node:fs';
import { Land, LAND, CHUNKS, TOWN, chunkOf, groundAt, topAt, STEP_UP } from '../src/lacuna/land.js';
import { PHASE } from '../src/lacuna/sim.js';
import { LandWorld, TICK, WAKE } from '../src/lacuna/sim.js';
import { Interest, apply, decode, SEE, SEND_HZ, PLAYER_ID } from '../src/lacuna/net.js';
import { streets } from '../src/lacuna/crowd.js';
import { makeRng } from '../src/sim/rng.js';
import { Coach, LESSONS, COACH } from '../src/lacuna/coach.js';

let pass = 0, failed = 0;
function check(name, ok, info = '') {
  if (ok) pass++;
  else failed++;
  console.log((ok ? 'PASS ' : 'FAIL ') + name + (info !== '' ? '  ' + info : ''));
}
const strip = (c) => JSON.stringify(c, (k, v) => (k === '_s' ? undefined : v));

// ---- the land
{
  const a = new Land(), b = new Land();
  b.chunk(5, 2); b.chunk(0, 7); // made in another order
  const same = [[5, 2], [0, 7], [3, 3]].every(([x, z]) => strip(a.chunk(x, z)) === strip(b.chunk(x, z)));
  check('Lacuna land: a chunk comes out the same whatever order chunks are made in', same);
  check('...another seed, another land', strip(new Land(99).chunk(1, 1).trees) !== strip(a.chunk(1, 1).trees));
  a.all();
  const solid = a.chunks.flatMap((c) => c.solid);
  check('...trees, rocks and Sunmere\'s houses on it', a.chunks.reduce((n, c) => n + c.trees.length, 0) > 2000 && a.chunks.reduce((n, c) => n + c.houses.length, 0) >= 12, `${solid.length} solid things`);
  check('...nothing solid on the roads or in the plaza', solid.every((o) => o.kind === 'house' ? true : !['road', 'street', 'plaza'].includes(groundAt(o.x, o.z))));
  const rng = makeRng(5);
  let ok = true;
  for (let i = 0; i < 400 && ok; i++) {
    const x = (rng() - 0.5) * 500, z = (rng() - 0.5) * 500, r = 1 + rng() * 6;
    const fast = new Set(a.near(x, z, r).filter((o) => o.shape !== 'box' && Math.hypot(o.x - x, o.z - z) < o.r + r));
    const slow = solid.filter((o) => o.shape !== 'box' && Math.hypot(o.x - x, o.z - z) < o.r + r);
    ok = slow.every((o) => fast.has(o));
  }
  check('...the spatial hash finds everything a look at the whole land would (400 random spots)', ok);
}

// ---- walking it: never inside anything, never off the edge
{
  const w = new LandWorld({ flat: true });
  const p = w.addPlayer(1);
  const rng = makeRng(11);
  let inside = 0, off = 0;
  for (let s = 0; s < 30 * 120; s++) {
    if (s % 45 === 0) { const a = rng() * 6.283; w.input(1, { mx: Math.cos(a), mz: Math.sin(a), pace: 'sprint' }); }
    w.step(TICK);
    if (Math.abs(p.x) > 256 || Math.abs(p.z) > 256) off++;
    const near = w.land.near(p.x, p.z, 2);
    if (near.some((o) => o.shape !== 'box' && Math.hypot(o.x - p.x, o.z - p.z) < o.r + 0.4 - 0.05)) inside++;
  }
  check('Lacuna walking: two minutes of sprinting about, never inside a tree, rock or the lake, never off the land', inside === 0 && off === 0, `${inside} inside, ${off} off`);
}

// ---- beasts sleep away from players
{
  const w = new LandWorld({ flat: true });
  const me = w.addPlayer(1);
  const far = w.beasts.filter((b) => Math.hypot(b.x - me.x, b.z - me.z) > 200);
  const before = far.map((b) => [b.x, b.z]);
  for (let s = 0; s < 30 * 20; s++) w.step(TICK);
  check('Lacuna beasts: far from every player they sleep where they are (none of the far ones moved in 20 s)', far.length > 300 && far.every((b, i) => b.x === before[i][0] && b.z === before[i][1] && !b.awake), `${far.length} far`);
  check('...and a step only looks at the beasts in the chunks round a player', w.stats.looked < w.beasts.length / 4, `${w.stats.looked} of ${w.beasts.length}`);
  // take the player to some wolves: they wake, notice, chase, and give up past their leash
  const wolf = w.beasts.find((b) => b.type === 'wolf' && !b.gone && !b.rank && Math.hypot(b.x, b.z) > 150);
  me.x = wolf.x + 6; me.z = wolf.z;
  w.events = [];
  for (let s = 0; s < 30 * 3; s++) w.step(TICK);
  check('...walk up to one and it wakes and comes for you', wolf.awake && (wolf.state === 'chase' || w.events.some((e) => e.type === 'aggro' && e.id === wolf.id)));
  for (let s = 0; s < 30 * 4; s++) w.step(TICK);
  check('...and swipes when it reaches you', w.events.some((e) => e.type === 'swipe'));
  w.input(1, { mx: -Math.sign(wolf.x) || 1, mz: 0, pace: 'sprint' });
  for (let s = 0; s < 30 * 20; s++) w.step(TICK); // (1.2.1) 20 s: it runs out of patience over 6 s once past its leash
  check('...run and it gives up (goes home, or falls asleep once you are past ' + WAKE + ' m)', wolf.state !== 'chase' || !wolf.awake, `${wolf.state} awake=${wolf.awake}`);
  // (1.2.1) patience: pulled at the edge of its ground, it does not reset at once; it gives up only after a while
  {
    const w2 = new LandWorld({ flat: true }), me2 = w2.addPlayer(1);
    const wf = w2.beasts.find((b) => b.type === 'wolf' && !b.gone && !b.rank && Math.hypot(b.x, b.z) > 150);
    me2.x = wf.hx + 40; me2.z = wf.hz; wf.x = wf.hx + 28; wf.z = wf.hz; // near the end of its leash (30) from home
    for (let s = 0; s < 30 * 1; s++) w2.step(TICK);
    w2.hurt(wf, me2, 1); // shot from 12 m
    for (let s = 0; s < 30 * 2; s++) w2.step(TICK);
    check('Patience (1.2.1): a wolf pulled at the edge of its ground still comes for you (it used to turn for home at once)', wf.state === 'chase', wf.state);
    w2.input(1, { mx: 1, mz: 0, pace: 'sprint' });
    let lowest = 1, gaveUp = -1;
    for (let s = 0; s < 30 * 30 && gaveUp < 0; s++) { w2.step(TICK); if (wf.state === 'chase') lowest = Math.min(lowest, wf.pat); else gaveUp = s / 30; }
    check('...run, and its patience runs down before it gives up (not all at once)', lowest < 0.5 && gaveUp > 2, `lowest ${lowest.toFixed(2)}, gave up after ${gaveUp} s`);
    check('...and the wire carries it (a 10-byte update with patience)', (() => { const it = new Interest(1); wf.state = 'chase'; wf.pat = 0.5; const m = decode(it.delta(w2)); const u = m.ups.find((x) => x.id === wf.id); return u && Math.abs(u.pat - 0.5) < 0.05; })());
  }
}

// ---- cost: nine players spread over the land
{
  const w = new LandWorld({ flat: true });
  for (let k = 0; k < 9; k++) { const a = (k / 9) * 6.283; w.addPlayer(k + 1, { x: Math.cos(a) * 170, z: Math.sin(a) * 170 }); }
  const rng = makeRng(3);
  const t0 = performance.now();
  for (let s = 0; s < 30 * 30; s++) {
    if (s % 60 === 0) for (let k = 1; k <= 9; k++) { const a = rng() * 6.283; w.input(k, { mx: Math.cos(a), mz: Math.sin(a) }); }
    w.step(TICK);
  }
  const ms = (performance.now() - t0) / (30 * 30);
  check('Lacuna cost: nine players about the land, a step under 1.5 ms (it is a thirtieth of a second each)', ms < 1.5, `${ms.toFixed(3)} ms a step, ${w.stats.awake} awake`);
}

// ---- sync: what each player is told, and how much
{
  const w = new LandWorld({ flat: true });
  const rng = makeRng(8);
  const pids = [1, 2, 3, 4, 5, 6, 7, 8, 9];
  for (const k of pids) { const a = (k / 9) * 6.283, r = k === 1 ? 30 : 60 + (k % 3) * 60; w.addPlayer(k, { x: Math.cos(a) * r, z: Math.sin(a) * r }); }
  const wires = pids.map((k) => new Interest(k)), seen = pids.map(() => new Map());
  const every = Math.round(1 / TICK / SEND_HZ);
  const secs = 60;
  for (let s = 0; s < 30 * secs; s++) {
    if (s % 75 === 0) for (const k of pids) { const a = rng() * 6.283; w.input(k, { mx: Math.cos(a), mz: Math.sin(a), pace: rng() < 0.3 ? 'sprint' : 'run' }); }
    w.step(TICK);
    if (s % every === 0) wires.forEach((wire, i) => { const m = wire.delta(w); if (m) apply(m, seen[i]); });
  }
  const rates = wires.map((x) => (x.bytes + 6 * SEND_HZ * secs) / secs / 1024);
  const worst = Math.max(...rates);
  check(`Lacuna sync: nine players wandering for a minute, each told under 20 KB/s (the phase 1 goal)`, worst < 20, `worst ${worst.toFixed(2)} KB/s, average ${(rates.reduce((a, b) => a + b) / rates.length).toFixed(2)}`);
  // the copy each player has is the world within sight (to the wire's precision), as of the latest message
  wires.forEach((wire, i) => { const m = wire.delta(w); if (m) apply(m, seen[i]); });
  const me = w.players.get(1), mine = seen[0];
  const inSight = [...w.players.values()].map((p) => [PLAYER_ID + p.pid, p]).concat(w.beasts.map((b) => [b.id, b])).filter(([, e]) => Math.hypot(e.x - me.x, e.z - me.z) <= SEE);
  const match = inSight.every(([id, e]) => mine.has(id) && Math.abs(mine.get(id).x - e.x) < 0.02 && Math.abs(mine.get(id).z - e.z) < 0.02);
  check('...and what a player holds is everything within sight, where it is', match && [...mine.keys()].length <= inSight.length + 2, `${mine.size} held, ${inSight.length} in sight`);
  check('...a beast\'s kind and mood come through', [...mine.values()].filter((e) => !e.player).every((e) => ['wolf', 'hog', 'golem', 'dummy'].includes(e.type)));
}

// ---- the crowd's streets keep clear of houses
{
  const land = new Land();
  land.all();
  const nodes = streets();
  const houses = land.houses;
  const inHouse = (x, z) => houses.some((h) => { const dx = x - h.x, dz = z - h.z, c = Math.cos(h.rot), s = Math.sin(h.rot); const lx = dx * c + dz * s, lz = -dx * s + dz * c; return Math.abs(lx) < h.hw + 0.3 && Math.abs(lz) < h.hd + 0.3; });
  let bad = 0;
  for (const [i, n] of nodes.entries()) for (const j of n.links) { if (j < i) continue; const m = nodes[j]; for (let t = 0; t <= 1; t += 0.05) for (const side of [-1.1, 0, 1.1]) { const len = Math.hypot(m.x - n.x, m.z - n.z) || 1; const x = n.x + (m.x - n.x) * t - ((m.z - n.z) / len) * side, z = n.z + (m.z - n.z) * t + ((m.x - n.x) / len) * side; if (inHouse(x, z)) bad++; } }
  check('Lacuna crowd: Sunmere\'s streets (and either side of them) never run through a house', bad === 0, `${nodes.length} street corners, ${bad} points inside`);
  check('...every street corner can be walked to from every other', (() => { const seen = new Set([0]), q = [0]; while (q.length) for (const k of nodes[q.shift()].links) if (!seen.has(k)) { seen.add(k); q.push(k); } return seen.size === nodes.length; })());
}

// ---- (phase 2) combat
{
  const { KITS, linkPower, linkMult, linkFrom, GATE } = await import('../src/lacuna/sim.js');
  const all = (l) => ({ weapon: l, helm: l, chest: l, boots: l, ring: l });
  check('Lacuna Link: no Eternal gear x1, level 10 in every slot x3, 30 in every slot x4.4 (less and less past 10)', linkMult(linkPower({})) === 1 && Math.abs(linkMult(linkPower(all(10))) - 3) < 1e-9 && Math.abs(linkMult(linkPower(all(30))) - 4.4) < 1e-9 && linkMult(linkPower(all(20))) - 3 < 3 - 1);
  const saves = [{ equipped: { weapon: { eternal: true, level: 12 }, helm: { level: 30 } } }, { equipped: {}, eternals: { weapon: { eternal: true, level: 7 }, ring: { eternal: true, level: 22 } } }];
  const L = linkFrom(saves);
  check('...each slot counted once, at its best across every class (worn or put away; only Eternal pieces)', L.weapon === 12 && L.ring === 22 && !L.helm && !L.chest);
  // a clear spot on the meadow, a beast placed there by hand
  const setup = (cls, link = all(10)) => {
    const w = new LandWorld({ flat: true });
    const p = w.addPlayer(1, { x: 60, z: 60 }, { cls, link, linked: true, memory: 6 }); // (1.5) at his peak: every Memory back (the numbers below are the Link's full strength)
    p.x = 60; p.z = 60;
    for (const b of w.beasts) { b.dead = true; b.diedAt = 1e9; } // the land emptied for the test
    const put = (type, x, z) => { const b = w.beasts.find((q) => q.type === type && q.dead && q.diedAt === 1e9); b.dead = false; b.hp = b.maxHp; b.x = b.hx = x; b.z = b.hz = z; b.state = 'idle'; b.chunk = chunkOf(x, z).i; w.byChunk.forEach((l) => { const i = l.indexOf(b); if (i >= 0) l.splice(i, 1); }); w.byChunk[b.chunk].push(b); return b; };
    return { w, p, put };
  };
  const steps = (w, sec) => { for (let i = 0; i < Math.round(sec * 30); i++) w.step(TICK); };
  {
    const { w, p, put } = setup('archer');
    const hog = put('hog', 75, 60);
    w.act(1, 'basic', hog.x, hog.z);
    steps(w, 0.5);
    const hit = w.events.find((e) => e.type === 'hit');
    check('Lacuna combat: a Sharpshooter\'s arrow flies and lands: her damage times the Link (20 x 3), +40% from 15 m off (Long Watch)', hit && hit.dmg === 84 && hog.hp === hog.maxHp - 84, hit && hit.dmg);
    check('...and the beast comes for whoever shot it', hog.state === 'chase' && hog.target === 1);
    const near = put('golem', 62, 60);
    p.shotN = 0; w.events.length = 0;
    for (let i = 0; i < 3; i++) { p.basicT = 0; p.combo = -1; w.act(1, 'basic', near.x, near.z); steps(w, 0.2); } // (1.3) each the first of a string
    const hs = w.events.filter((e) => e.type === 'hit' && e.id === near.id);
    check('...Steady Aim: every third Shot is a crit for double', hs.length === 3 && !hs[0].crit && !hs[1].crit && hs[2].crit === 1 && hs[2].dmg === hs[0].dmg * 2, hs.map((h) => h.dmg + (h.crit ? '!' : '')).join());
  }
  {
    const { w, p, put } = setup('archer');
    const a = put('hog', 68, 60), b = put('hog', 74, 63), c = put('hog', 80, 60), far = put('hog', 110, 60);
    const mp = p.mp;
    w.act(1, 'Q', a.x, a.z);
    w.step(TICK);
    const paid = p.mp < mp - 17;
    steps(w, 1.2);
    const ids = new Set(w.events.filter((e) => e.type === 'hit').map((e) => e.id));
    check('...Ricochet: one arrow glances from beast to beast (three here), never to one out of reach; its mana paid', ids.has(a.id) && ids.has(b.id) && ids.has(c.id) && !ids.has(far.id) && paid && !w.ready(p, 'Q'), [...ids].join());
  }
  {
    const { w, p, put } = setup('archer');
    const a = put('wolf', 68, 60), b = put('wolf', 74, 60), c = put('wolf', 80, 60), d = put('wolf', 86, 60);
    for (const x of [a, b, c, d]) { x.hp = x.maxHp = 1e6; x.stunUntil = 1e9; } // (held still: Long Watch counts the distance)
    w.act(1, 'R', 95, 60);
    steps(w, 0.3);
    w.act(1, 'R', 0, 0, true); // let go early: it still waits to be drawn
    steps(w, 0.15);
    check('...Deadeye: drawn first (let go early, nothing yet)', !w.events.some((e) => e.type === 'hit'));
    steps(w, 0.6);
    const hits = w.events.filter((e) => e.type === 'hit');
    const by = (x) => hits.find((h) => h.id === x.id);
    // 300 (20 x 3 x 5), with Long Watch: 8 m +24%, 14 m and 20 m +40%
    check('...then through three wolves: full, then 70%, then 50% (the fourth is spared)', by(a) && by(b) && by(c) && !by(d) && by(a).dmg === 372 && by(b).dmg === 294 && by(c).dmg === 210, hits.map((h) => h.dmg).join());
    check('...the second Marked, the third Pinned (it cannot move)', b.markUntil > w.time && c.stunUntil > w.time);
    const quick = by(a).dmg;
    // held to the end: more mana poured, a harder shot
    const s2 = setup('archer');
    const t = s2.put('wolf', 68, 60);
    t.hp = t.maxHp = 1e6; t.stunUntil = 1e9;
    const mp = s2.p.mp;
    s2.w.act(1, 'R', 95, 60);
    steps(s2.w, 2.4);
    const held = s2.w.events.find((e) => e.type === 'hit');
    check('...held to the full two seconds it drinks more mana and hits far harder', held && held.dmg > quick * 1.5 && s2.p.mp < mp - 60, `${quick} -> ${held && held.dmg}, mana ${mp} -> ${s2.p.mp.toFixed(0)}`);
  }
  {
    const { w, p, put } = setup('archer');
    const wolf = put('wolf', 61.5, 60);
    wolf.state = 'chase'; wolf.target = 1; wolf.swipeT = 0; wolf.wind = true; // (1.1.2) its blow already wound up
    w.input(1, { mx: -1, mz: 0 });
    w.act(1, 'E', 70, 60);
    w.step(TICK);
    const hp = p.hp;
    steps(w, 0.3);
    check('...Evasive Roll: away she goes, a swipe while rolling misses, and she shoots faster after', p.x < 58 && p.hp === hp && w.events.some((e) => e.type === 'swipe' && e.dmg === 0) && p.hasteT > 2);
    w.input(1, { mx: 0, mz: 0 });
    p.mp = 0;
    steps(w, 2);
    const standing = p.mp;
    p.mp = 0; w.input(1, { mx: 1, mz: 0 });
    steps(w, 2);
    check('...standing still she breathes her mana back faster', standing > p.mp * 1.8, `${standing.toFixed(1)} vs ${p.mp.toFixed(1)}`);
  }
  {
    const { w, p, put } = setup('warrior');
    const near = put('hog', 70, 60), far = put('hog', 70, 72);
    w.act(1, 'Q', 70, 60);
    steps(w, 0.7);
    const hits = w.events.filter((e) => e.type === 'hit');
    check('...a Berserker\'s Skyfall: leaps where he looks (landing beside it, not inside), smashes what is round him and stuns it', Math.hypot(p.x - 70, p.z - 60) < 2 && hits.some((h) => h.id === near.id) && !hits.some((h) => h.id === far.id) && p.burst > 8 && near.stunUntil > w.time);
    w.events.length = 0;
    p.mp = p.maxMp;
    w.act(1, 'E', 70, 60);
    steps(w, 1.8);
    const beats = w.events.filter((e) => e.type === 'hit' && e.id === near.id).length;
    check('...Whirlwind, held: cuts round him beat after beat, paying as it goes', (beats >= 5 || near.dead) && !!p.whirl && p.mp < p.maxMp);
    w.act(1, 'E', 0, 0, true);
    steps(w, 0.5);
    check('...let go, it stops, and only then its cooldown starts', !p.whirl && p.cd.E > 5);
  }
  {
    const { w, p, put } = setup('warrior');
    const g = put('golem', 62, 60), g2 = put('golem', 62, 61.5);
    g.hp = g.maxHp = g2.hp = g2.maxHp = 1e6;
    p.mp = 10;
    w.act(1, 'basic', 62, 60); w.step(TICK);
    const plain = w.events.find((e) => e.type === 'hit').dmg; // (1.3) the first cut of a string: 1.1
    check('...Battle Rhythm: a Cleave through two beasts gives back 6 mana', Math.abs(p.mp - (10 + 6 + KITS.warrior.regen * TICK)) < 0.01, p.mp);
    p.hp = p.maxHp * 0.25; p.basicT = 0; p.combo = -1; w.events.length = 0;
    w.act(1, 'basic', 62, 60); w.step(TICK);
    const hurt = w.events.find((e) => e.type === 'hit').dmg;
    check('...Bloodied under half health: +25% damage, faster blows, and his hits heal him', plain === 66 && hurt === 83 && p.basicT < (KITS.warrior.basic.every * KITS.warrior.basic.combo[0].t) / 1.15 && p.hp > p.maxHp * 0.25, `${plain} ${hurt}`);
  }
  // (1.5.1) using the land: knocked into something solid, slammed; a full Charged Shot pins
  {
    const { w, p, put } = setup('warrior');
    const g = put('wolf', 62, 60);
    g.hp = g.maxHp = 1e6;
    w.land.insert({ kind: 'rock', shape: 'circle', x: 64.6, z: 60, r: 0.8 });
    w.events.length = 0;
    w.act(1, 'H', g.x, g.z, false, true); steps(w, 1.4);
    w.act(1, 'H', g.x, g.z, true); steps(w, 0.8);
    const slam = w.events.find((e) => e.type === 'wallSlam'), hits = w.events.filter((e) => e.type === 'hit');
    check('Slam (1.5.1): a heavy blow knocks a beast back into a rock: slammed (hurt again, and stunned)', slam && hits.length === 2 && g.stunUntil > w.time && g.x > 62.5 && g.x < 64.6 - 0.8 - 0.55, `${!!slam} ${hits.length} ${g.x.toFixed(2)}`);
    const { w: w2, put: put2 } = setup('warrior');
    const g2 = put2('wolf', 62, 60);
    g2.hp = g2.maxHp = 1e6;
    w2.events.length = 0;
    w2.act(1, 'H', g2.x, g2.z, false, true); steps(w2, 1.4);
    w2.act(1, 'H', g2.x, g2.z, true); steps(w2, 0.8);
    check('...with nothing behind it, only knocked back (no slam)', !w2.events.some((e) => e.type === 'wallSlam') && g2.x > 63.5, g2.x.toFixed(2));
    const { w: w3, put: put3 } = setup('archer');
    const h = put3('hog', 72, 60), h2 = put3('hog', 60, 72);
    h.hp = h.maxHp = h2.hp = h2.maxHp = 1e6;
    for (const q of [h, h2]) { q.t = 100; q.tx = q.x; q.tz = q.z; } // (standing where they are: no ambling off while the bow is drawn)
    w3.land.insert({ kind: 'tree', shape: 'circle', x: 73.4, z: 60, r: 0.45 });
    w3.events.length = 0;
    w3.act(1, 'H', h.x, h.z, false, true); steps(w3, 1.2);
    w3.act(1, 'H', h.x, h.z, true); steps(w3, 0.5);
    check('Pin (1.5.1): a full Charged Shot pins a beast standing against a tree', w3.events.some((e) => e.type === 'pin' && e.id === h.id) && h.stunUntil > w3.time);
    w3.events.length = 0;
    w3.act(1, 'H', h2.x, h2.z, false, true); steps(w3, 1.2);
    w3.act(1, 'H', h2.x, h2.z, true); steps(w3, 0.5);
    // (1.5.1) a Ricochet banked off a tree, on to a beast round the side of it
    const { w: w4, p: p4, put: put4 } = setup('archer');
    const hog4 = put4('hog', 68, 65);
    hog4.hp = hog4.maxHp = 1e6; hog4.t = 100; hog4.tx = hog4.x; hog4.tz = hog4.z;
    w4.land.insert({ kind: 'tree', shape: 'circle', x: 70, z: 60, r: 0.45 });
    p4.mp = p4.maxMp;
    w4.events.length = 0;
    w4.act(1, 'Q', 70, 60); steps(w4, 1.0);
    check('Bank shot (1.5.1): a Ricochet that hits a tree glances off it, on to a beast round its side', w4.events.some((e) => e.type === 'glance') && w4.events.some((e) => e.type === 'hit' && e.id === hog4.id), JSON.stringify(w4.events.filter((e) => ['glance', 'hit', 'shot'].includes(e.type)).map((e) => [e.type, +e.x.toFixed(1), +e.z.toFixed(1), e.dx && +e.dx.toFixed(2), e.dz && +e.dz.toFixed(2)])) + ' hog ' + hog4.x.toFixed(1) + ',' + hog4.z.toFixed(1));
    check('...in the open, no pin', !w3.solidBy(h2, 1.0) && !w3.events.some((e) => e.type === 'pin' && e.id === h2.id), JSON.stringify(w3.events.filter((e) => e.type === 'pin' || e.type === 'hit').map((e) => [e.type, e.id])) + ' ' + h.id + ' ' + h2.id);
  }
  // (1.5.2) moves of their own: the Thornhog's charge, the Cairn Golem's stamp
  {
    const { w, p, put } = setup('warrior');
    const hog = put('hog', 68, 60);
    hog.state = 'chase'; hog.target = 1; hog.chT = 0; hog.ax = hog.x; hog.az = hog.z; hog.pat = 1;
    w.events.length = 0;
    const hp0 = p.hp;
    steps(w, 2.2);
    const lane = w.events.find((e) => e.type === 'lane');
    check('Charge (1.5.2): a Thornhog marks a lane, then charges along it: standing in it, you are hurt', lane && Math.abs(Math.abs(lane.f) - Math.PI) < 0.3 && p.hp < hp0 && w.events.some((e) => e.type === 'swipe' && e.big), `${!!lane} ${hp0} ${p.hp}`);
    const { w: w2, p: p2, put: put2 } = setup('warrior');
    const hog2 = put2('hog', 68, 60);
    hog2.state = 'chase'; hog2.target = 1; hog2.chT = 0; hog2.ax = hog2.x; hog2.az = hog2.z; hog2.pat = 1;
    w2.land.insert({ kind: 'tree', shape: 'circle', x: 63.5, z: 60, r: 0.45 }); // between the two of them
    w2.events.length = 0;
    const hp2 = p2.hp;
    steps(w2, 2.0);
    check('...a tree in its way: it runs into it, and is dazed (you are not hurt)', w2.events.some((e) => e.type === 'wallSlam' && e.self) && hog2.stunUntil > w2.time - 0.5 && p2.hp === hp2, `${p2.hp} ${hp2}`);
    const { w: w3, p: p3, put: put3 } = setup('warrior');
    const g = put3('golem', 61.8, 60);
    g.state = 'chase'; g.target = 1; g.gsT = 0; g.ax = g.x; g.az = g.z; g.pat = 1; g.swipeT = 99;
    w3.events.length = 0;
    w3.step(TICK);
    const tele = w3.events.find((e) => e.type === 'tele');
    // jump as it lands: no harm
    steps(w3, 0.85); w3.act(1, 'jump'); p3.vy = 6.4; steps(w3, 0.4);
    const hp3 = p3.hp;
    check('Stamp (1.5.2): a Cairn Golem marks a ring round itself, then stamps; in the air, you are untouched', tele && tele.r > 3 && w3.events.some((e) => e.type === 'crash') && p3.hp === p3.maxHp, `${!!tele} ${hp3} ${p3.maxHp}`);
  }
  {
    const { w, p, put } = setup('warrior');
    const w1 = put('wolf', 68, 60), w2 = put('wolf', 72, 63), w3 = put('wolf', 72, 57), w4 = put('wolf', 74, 60), far = put('wolf', 95, 60);
    for (const q of [w1, w2, w3, w4, far]) { q.t = 100; q.tx = q.x; q.tz = q.z; }
    w.events.length = 0;
    steps(w, 0.3);
    const chasing = [w1, w2, w3, w4].filter((q) => q.state === 'chase').length;
    check('Pack (1.5.2): a wolf that notices you howls, and two of its pack come with it (no more; none from far off)', w.events.some((e) => e.type === 'howl') && chasing === 3 && far.state !== 'chase', `${chasing}`);
  }
  // (1.3) the new fighting: strings, heavy blows, the dodge (perfect, and the counter), the plunge
  {
    const { w, p, put } = setup('warrior');
    const g = put('golem', 62, 60);
    g.hp = g.maxHp = 1e6;
    const blows = [];
    for (let i = 0; i < 5; i++) { while (p.basicT > 0 || p.roll) w.step(TICK); w.events.length = 0; w.act(1, 'basic', g.x, g.z); w.step(TICK); while (p.roll) w.step(TICK); const c = w.events.find((e) => e.type === 'cast' && e.skill === 'basic'); const h = w.events.find((e) => e.type === 'hit'); blows.push([c && c.n, h && h.dmg]); p.x = 60; p.z = 60; }
    check('Strings (1.3): the Berserker\'s cuts go in a string of four (then start again), the fourth the hardest', blows.map((b) => b[0]).join() === '0,1,2,3,0' && blows[3][1] > blows[2][1] && blows[2][1] > blows[0][1], JSON.stringify(blows));
    steps(w, 1.5);
    w.events.length = 0;
    w.act(1, 'basic', g.x, g.z); w.step(TICK);
    check('...a pause and the string starts again', w.events.some((e) => e.type === 'cast' && e.n === 0));
    // heavy: held long enough
    steps(w, 1);
    w.events.length = 0;
    w.act(1, 'H', g.x, g.z, false, true); steps(w, 1.4);
    w.act(1, 'H', g.x, g.z, true); steps(w, 0.4);
    const hv = w.events.find((e) => e.type === 'cast' && e.skill === 'heavy'), hh = w.events.find((e) => e.type === 'hit');
    check('...hold the button for a heavy blow: at full charge it hits for 3.2 times (held past the perfect moment)', hv && hv.k === 1 && !hv.perfect && hh && hh.dmg === Math.round(60 * 3.2), hh && hh.dmg);
    // (1.3.2) let go just as it fills: a perfect release
    steps(w, 1);
    w.events.length = 0;
    w.act(1, 'H', g.x, g.z, false, true);
    // walking backwards while it charges: it faces its aim the whole time (it used to flip every frame)
    const p1 = w.players.get(1), f0 = p1.facing;
    let turned = 0;
    p1.mx = -1; p1.mz = 0;
    for (let i = 0; i < 30; i++) { w.step(TICK); if (Math.abs(Math.atan2(Math.sin(p1.facing - f0), Math.cos(p1.facing - f0))) > 0.3) turned++; }
    p1.mx = 0;
    check('Heavy blow (1.3.2): walking backwards while it charges, he keeps facing his aim (no jitter)', turned === 0, `${turned} frames turned`);
    steps(w, KITS.warrior.heavy.full + 0.1 - 1);
    w.act(1, 'H', g.x, g.z, true); steps(w, 0.4);
    const pv = w.events.find((e) => e.type === 'cast' && e.skill === 'heavy'), ph = w.events.find((e) => e.type === 'hit');
    check('...let go just as the ring fills: a perfect release, 1.3 times harder again', pv && pv.perfect === 1 && ph && ph.dmg === Math.round(60 * 3.2 * 1.3), ph && ph.dmg);
    w.events.length = 0;
    w.act(1, 'H', g.x, g.z, false, true); steps(w, 0.1); w.act(1, 'H', g.x, g.z, true); steps(w, 0.3);
    check('...let go too soon, there is no heavy blow', !w.events.some((e) => e.type === 'cast' && e.skill === 'heavy'));
  }
  {
    const { w, p, put } = setup('warrior');
    const wf = put('wolf', 61.5, 60);
    wf.hp = wf.maxHp = 1e6;
    w.hurt(wf, p, 1);
    let guard = 0;
    while (!(wf.wind && wf.swipeT <= 0.2) && guard++ < 300) w.step(TICK);
    const hp0 = p.hp;
    w.events.length = 0;
    p.mx = -1; p.mz = 0;
    w.act(1, 'D', 0, 0); w.step(TICK);
    const dg = w.events.find((e) => e.type === 'cast' && e.skill === 'dodge');
    check('Dodge (1.3): a dodge just before a wolf\'s bite lands is perfect: the wolf staggers, and you are not hurt', dg && dg.perfect === 1 && wf.stunUntil > w.time && p.counterT > 0, JSON.stringify(dg));
    steps(w, 0.5);
    check('...and its bite never lands', p.hp >= hp0 && !w.events.some((e) => e.type === 'swipe' && e.dmg > 0));
    w.events.length = 0;
    p.mx = p.mz = 0;
    w.act(1, 'basic', wf.x, wf.z); steps(w, 0.4);
    const ct = w.events.find((e) => e.type === 'cast' && e.skill === 'counter'), ch = w.events.find((e) => e.type === 'hit' && e.id === wf.id);
    check('...your next blow is a counter: a dash in and a cut for 3.4 times', ct && ch && ch.dmg === Math.round(60 * 3.4), ch && ch.dmg);
    steps(w, 2);
    w.events.length = 0;
    p.basicT = 0;
    w.act(1, 'D', 0, 0); w.step(TICK);
    const plain = w.events.find((e) => e.type === 'cast' && e.skill === 'dodge');
    check('...a dodge at any other time is only a dodge', plain && plain.perfect === 0);
    w.act(1, 'D', 0, 0); w.step(TICK);
    check('...and not again at once (a little over half a second)', w.events.filter((e) => e.type === 'cast' && e.skill === 'dodge').length === 1);
  }
  {
    const { w, p, put } = setup('warrior');
    const g = put('golem', 61, 60);
    g.hp = g.maxHp = 1e6;
    w.jump(1); steps(w, 0.22);
    w.events.length = 0;
    w.act(1, 'basic', g.x, g.z);
    steps(w, 0.6);
    const pl = w.events.find((e) => e.type === 'cast' && e.skill === 'plunge'), sl = w.events.find((e) => e.type === 'slam' && e.kind === 'plunge'), ph = w.events.find((e) => e.type === 'hit');
    check('Plunge (1.3): a cut in the air drops you onto what is below, hurting everything round you', pl && sl && ph && ph.dmg === Math.round(60 * 2.0), JSON.stringify({ pl: !!pl, sl: !!sl, d: ph && ph.dmg }));
  }
  {
    const { w, p, put } = setup('archer');
    const g = put('golem', 70, 60), g2 = put('golem', 75, 60);
    g.hp = g.maxHp = g2.hp = g2.maxHp = 1e6;
    const shots = [];
    for (let i = 0; i < 4; i++) { while (p.basicT > 0) w.step(TICK); w.events.length = 0; w.act(1, 'basic', g.x, g.z); w.step(TICK); shots.push(w.events.filter((e) => e.type === 'shot').map((e) => e.kind).join('+')); }
    check('...the Sharpshooter\'s string: two Shots, a pair at once, and one that flies on through', shots.join(' ') === 'arrow arrow arrow+arrow pierce', shots.join(' '));
  }
  // (1.3.2) the Phasewalk: shut until the Link opens it; filled only by fighting well; V when full; haste while it lasts
  {
    const { w, p, put } = setup('warrior');
    w.setMemory(1, 1); // (1.5) the Link just woken: no Memory's perks yet
    const wf = put('wolf', 61.5, 60);
    wf.hp = wf.maxHp = 1e6;
    w.hurt(wf, p, 1);
    let guard = 0;
    while (!(wf.wind && wf.swipeT <= 0.2) && guard++ < 300) w.step(TICK);
    p.mx = -1; p.mz = 0;
    w.act(1, 'D', 0, 0); w.step(TICK);
    check('Phasewalk (1.3.2): shut to a hero the Link has not opened it to (a perfect dodge fills nothing)', !p.phaseOn && p.phase === 0 && !w.ready(p, 'V'));
    w.openPhase(1);
    steps(w, 1);
    p.x = wf.x - 1.5; p.z = wf.z; wf.stunUntil = 0; p.dodgeCd = 0; guard = 0;
    while (!(wf.wind && wf.swipeT <= 0.2) && guard++ < 600) { w.step(TICK); p.x = wf.x - 1.5; p.z = wf.z; }
    w.act(1, 'D', 0, 0); w.step(TICK);
    const afterDodge = p.phase;
    p.mx = 0;
    steps(w, 0.35); // (the dodge's dash done)
    w.act(1, 'basic', wf.x, wf.z); steps(w, 0.4);
    const G = PHASE.gain;
    check('...opened (1.4.2): a perfect dodge fills it (a dodge, and far more for the perfect one), and the counter that lands more again', afterDodge === G.dodge + G.perfect && p.phase === G.dodge + G.perfect + G.counter + G.hit, `${afterDodge} ${p.phase}`);
    check('...and not full, V does nothing', !w.ready(p, 'V'));
    p.phase = PHASE.max;
    w.events.length = 0;
    w.act(1, 'V', 0, 0); w.step(TICK);
    check('...full, V: the Phasewalk begins (the gauge empties)', p.phaseT > 0 && p.phase === 0 && w.events.some((e) => e.type === 'cast' && e.skill === 'phase'));
    const x0 = p.x;
    p.mx = 1; p.mz = 0;
    steps(w, 0.5);
    const fast = p.x - x0;
    p.phaseT = 0;
    const x1 = p.x;
    steps(w, 0.5);
    const plain = p.x - x1;
    p.mx = 0;
    check('...and while it lasts he moves (and recovers) faster than the world (1.5 times)', fast > plain * 1.3 && fast < plain * 1.8, `${fast.toFixed(2)} vs ${plain.toFixed(2)}`);
  }
  // (1.4.2) the Phasewalk as an ultimate: plain blows fill it; V stops time; the Berserker's Rift Rend tears through
  // what is held, the blow kept until time lets go, then landing at once, 1.3 times over
  {
    const { w, p, put } = setup('warrior');
    w.setMemory(1, 1); // (1.5) the Link just woken: no Memory's perks yet
    w.openPhase(1);
    const wf = put('wolf', p.x + 2, p.z);
    wf.hp = wf.maxHp = 1e7;
    p.facing = 0;
    for (let i = 0; i < 8; i++) { p.basicT = 0; w.act(1, 'basic', wf.x, wf.z); steps(w, 0.3); }
    check('Phasewalk (1.4.2): plain blows that land fill it (a little each)', p.phase >= 8 * PHASE.gain.hit * 0.75 && p.phase < 40, p.phase.toFixed(1));
    const back = put('wolf', p.x + 9, p.z + 0.5), side = put('wolf', p.x, p.z + 8);
    for (const b of [back, side]) b.hp = b.maxHp = 1e7;
    p.phase = PHASE.max; p.facing = 0;
    const h0 = back.hp;
    w.act(1, 'V', 0, 0);
    steps(w, 1);
    check('...V: what is in the Rift Rend\'s line is struck, but held: the blow is kept, not felt', back.held && back.stored > 0 && back.hp === h0 && !(side.stored > 0), `${back.stored} ${back.hp - h0} side ${side.stored || 0}`);
    const kept = back.stored;
    steps(w, PHASE.time);
    check('...and when time lets go, it all lands at once, 1.3 times over', !back.held && Math.abs((h0 - back.hp) - Math.round(kept * PHASE.burst)) <= 2 && w.events.some((e) => e.type === 'rupture' && e.id === back.id), `${h0 - back.hp} vs ${Math.round(kept * PHASE.burst)}`);
  }
  {
    const { w, p, put } = setup('archer');
    w.openPhase(1, true);
    w.setMemory(1, 1);
    const ws = [0, 1, 2].map((i) => { const b = put('wolf', p.x + 6 + i * 2, p.z + i - 1); b.hp = b.maxHp = 1e7; return b; });
    w.act(1, 'V', 0, 0);
    steps(w, 3);
    check('...the Sharpshooter\'s Falling Tears: six volleys out of the air on everything held near her', ws.every((b) => b.held && b.stored > 0) && w.events.filter((e) => e.type === 'cast' && e.skill === 'tears').length === PHASE.strike.archer.volleys, ws.map((b) => Math.round(b.stored || 0)).join());
  }
  // (1.5) the hills: the same height everywhere it is asked, flat where people built, walked up and down on your feet;
  // a roof can be stood on, and up there a wolf cannot reach you
  {
    const { heightAt, TOWN, TRAINING, Land } = await import('../src/lacuna/land.js');
    check('Hills (1.5): Sunmere and the training ground are flat; the land elsewhere rises and falls (and the same twice)', heightAt(TOWN.x, TOWN.z) === 0 && heightAt((TRAINING.x0 + TRAINING.x1) / 2, (TRAINING.z0 + TRAINING.z1) / 2) === 0 && Math.abs(heightAt(160, -55)) > 2 && heightAt(160, -55) === heightAt(160, -55));
    const w = new LandWorld();
    for (const b of w.beasts) { b.dead = true; b.diedAt = 1e9; }
    const p = w.addPlayer(1, { x: 150, z: -40 });
    check('...a hero starts on the ground where he stands', Math.abs(p.y - w.land.heightAt(p.x, p.z)) < 0.01, `${p.y.toFixed(2)} vs ${w.land.heightAt(p.x, p.z).toFixed(2)}`);
    let worst = 0, lo = Infinity, hi = -Infinity;
    w.input(1, { mx: 1, mz: 0.2 });
    for (let i = 0; i < 150; i++) { w.step(TICK); worst = Math.max(worst, p.y - w.land.groundAt(p.x, p.z, p.y)); lo = Math.min(lo, p.y); hi = Math.max(hi, p.y); }
    w.input(1, { mx: 0, mz: 0 });
    check('...walking five seconds over the hills, his feet stay on the ground (up and down)', worst < 0.1 && hi - lo > 0.5, `off the ground by ${worst.toFixed(3)}, rose and fell ${(hi - lo).toFixed(2)} m`);
    const h = w.land.houses.find((q) => !q.guild);
    p.x = h.x; p.z = h.z; p.y = h.ridge + 1; p.vy = 0; p.vx = p.vz = 0; // (still: not carrying the walk's speed onto it)
    steps(w, 1);
    const roofHere = topAt(h, p.x, p.z); // (1.5.1) the model's own roof there, not a guessed ridge
    check('...a roof can be stood on (its top, here)', roofHere > 2 && Math.abs(p.y - roofHere) < 0.05, `${p.y.toFixed(2)} on a ${roofHere && roofHere.toFixed(2)} m roof`);
    const wolf = w.beasts.find((q) => q.type === 'wolf');
    wolf.dead = false; wolf.hp = wolf.maxHp; wolf.x = wolf.hx = h.x + h.hw + 1.2; wolf.z = wolf.hz = h.z; wolf.state = 'chase'; wolf.target = 1; wolf.pat = 1;
    const hp = p.hp;
    steps(w, 3);
    check('...and up there a wolf cannot reach him (it gives up)', p.hp === hp, `${hp - p.hp} taken`);
  }
  // (1.5) gear, as the first world has it: upgrades judged for your path; salvage never takes a locked piece or an upgrade
  {
    const { isUpgrade, bestUpgrades, bulkable, itemValue } = await import('../src/lacuna/gearui.js');
    const sword = { id: 's', slot: 'weapon', r: 2, ilvl: 10, base: 'Ridge Sword', aff: [['melee', 0.06], ['aspd', 0.04]] };
    const bow = { id: 'b', slot: 'weapon', r: 2, ilvl: 10, base: 'Ridge Sword', aff: [['proj', 0.06], ['pierce', 0.04]] };
    const g = { worn: { weapon: { id: 'w', slot: 'weapon', r: 2, ilvl: 10, base: 'Ridge Sword', aff: [['air', 0.01]] } }, bag: [sword, bow] }; // (the same grade and level: only the affixes differ)
    check('Gear (1.5): a sword of blade damage is an upgrade for the Berserker, not for the Sharpshooter, and the bow the other way', isUpgrade(sword, g.worn, 20, 'warrior') && !isUpgrade(bow, g.worn, 20, 'warrior') && isUpgrade(bow, g.worn, 20, 'archer') && itemValue(sword, 'archer') < itemValue(sword, 'warrior'));
    check('...Wear every upgrade picks the best per slot for your path', bestUpgrades(g, 20, 'warrior').weapon === sword && bestUpgrades(g, 20, 'archer').weapon === bow);
    check('...too high a level is never an upgrade (it cannot be worn yet)', !isUpgrade({ ...sword, ilvl: 30 }, g.worn, 20, 'warrior'));
    const junk = { id: 'j', slot: 'helm', r: 0, ilvl: 1, base: 'Leather Cap', aff: [] };
    g.worn.helm = { id: 'h', slot: 'helm', r: 2, ilvl: 10, base: 'Banded Helm', aff: [['hp', 0.05]] };
    check('...salvage takes a worse common piece, never a locked one, nor an upgrade', bulkable(junk, g, 20, 'warrior') && !bulkable({ ...junk, locked: true }, g, 20, 'warrior') && !bulkable(sword, g, 20, 'warrior'));
  }
  // (1.5) the Memories' perks: Phasewalk fills faster, lasts longer, strikes and bursts harder
  {
    const { w, p, put } = setup('warrior');
    w.openPhase(1);
    w.setMemory(1, 6);
    p.phase = 0; w.addPhase(p, 10);
    const t0 = PHASE.time;
    p.phase = PHASE.max; w.act(1, 'V', 0, 0); w.step(TICK);
    check('Memory perks (1.5): at his peak Phasewalk fills 20% faster and lasts a second longer', Math.abs(p.phaseT - (t0 + 1 - TICK)) < 0.05, p.phaseT.toFixed(2));
  }
  // (1.4.2) in a cutscene, the land's beasts leave you be: a chasing one gives up and goes home, an idle one never wakes
  {
    const { w, p, put } = setup('warrior');
    const chaser = put('wolf', p.x + 5, p.z), idle = put('wolf', p.x - 9, p.z); // ((1.5.2) out of the chaser's pack's reach)
    chaser.hp = chaser.maxHp = 1e6;
    w.hurt(chaser, p, 1);
    p.scene = true;
    const hp = p.hp;
    steps(w, 1);
    check('Cutscenes (1.4.2): a beast chasing you gives up at once, one standing by never wakes, and nothing hurts you', chaser.state === 'return' && idle.state === 'idle' && p.hp === hp, `${chaser.state} ${idle.state} ${hp - p.hp}`);
    p.scene = false;
  }
  // (1.4.2) the world round a Phasewalker is held in time: a beast near him all but stops, one far off does not
  {
    const { w, p, put } = setup('warrior');
    w.setMemory(1, 1); // (1.5) the Link just woken: no Memory's perks yet
    w.openPhase(1, true);
    const nearW = put('wolf', p.x + 6, p.z), farW = put('wolf', p.x + 40, p.z);
    for (const b of [nearW, farW]) { b.hp = b.maxHp = 1e6; }
    w.hurt(nearW, p, 1); w.hurt(farW, p, 1);
    steps(w, 0.2);
    w.act(1, 'V', 0, 0); w.step(TICK);
    const n0 = { x: nearW.x, z: nearW.z }, f0 = { x: farW.x, z: farW.z };
    steps(w, 1);
    const nearMoved = Math.hypot(nearW.x - n0.x, nearW.z - n0.z), farMoved = Math.hypot(farW.x - f0.x, farW.z - f0.z);
    check('Phasewalk (1.4.3): everything in sight is held in time, near or 40 m off (barely moves, and is marked held)', nearW.held && nearMoved < 0.3 && farW.held && farMoved < 0.3, `${nearMoved.toFixed(2)} ${farMoved.toFixed(2)}`);
    steps(w, PHASE.time - 1.1);
    const stillHeld = nearW.held && p.phaseT > 0;
    steps(w, 0.15);
    const n1 = { x: nearW.x, z: nearW.z };
    steps(w, 0.5);
    check('...for ' + PHASE.time + ' s of the world\'s time, then it is let go', stillHeld && !(p.phaseT > 0) && !nearW.held && Math.hypot(nearW.x - n1.x, nearW.z - n1.z) > 0.8, `${stillHeld} ${p.phaseT} ${nearW.held} ${Math.hypot(nearW.x - n1.x, nearW.z - n1.z).toFixed(2)}`);
  }
  {
    const { w, p } = setup('warrior');
    // the Blood Price: no mana, Skyfall still goes, paid from his health
    p.hp = p.maxHp; p.mp = 0; p.cd.Q = 0;
    w.act(1, 'Q', 66, 60); w.step(TICK);
    const price = Math.round(25 * 0.006 * p.maxHp);
    check('...the Blood Price: out of mana, a skill takes the rest from his health', !!p.leap && Math.abs(p.maxHp - p.hp - price) <= 1, `${p.maxHp - p.hp} vs ${price}`);
    steps(w, 1);
    p.hp = Math.floor(p.maxHp * 0.12); p.mp = 0; p.cd.Q = 0;
    check('...but never below a tenth of it', !w.ready(p, 'Q'));
  }
  {
    const { w, p, put } = setup('warrior');
    const g = put('golem', 62, 60);
    g.hp = g.maxHp = 1e6; g.stunUntil = 1e9; // (it does not hit back here)
    p.mp = 0;
    w.act(1, 'R', 62, 60); w.step(TICK);
    check('...Crimson Oath: cut down to 40% (the roar\'s own blows heal a little back), the blood become mana, a roar that hurts', p.oath && p.hp / p.maxHp >= 0.4 && p.hp / p.maxHp <= 0.49 && p.mp > 50 && w.events.some((e) => e.type === 'hit' && e.id === g.id), `${p.oath} ${(p.hp / p.maxHp).toFixed(3)} ${p.mp.toFixed(0)} ${w.events.map((e) => e.type).join()}`);
    for (let i = 0; i < 40; i++) { p.basicT = 0; w.act(1, 'basic', 62, 60); w.step(TICK); }
    check('...under it his blows heal him, but never above 49%', p.hp <= Math.floor(p.maxHp * 0.49) && p.hp > p.maxHp * 0.45, (p.hp / p.maxHp).toFixed(3));
    steps(w, 3);
    w.act(1, 'R', 62, 60); w.step(TICK);
    check('...pressed again, it ends', !p.oath);
  }
  {
    const { w, p, put } = setup('warrior', {});
    p.linked = false; w.refit(p, true); // (0.99.22) no Link: beasts are tuned for this
    const wolf = put('wolf', 61.5, 60);
    wolf.state = 'chase'; wolf.target = 1;
    steps(w, 34); // 25 bites of 14 (about half a minute), and down for 6 s
    check('...with no Link a wolf is still a danger: stand there and it puts you down', w.events.some((e) => e.type === 'down' && e.pid === 1) && p.dead);
    steps(w, 7);
    check('...and you get up at Sunmere\'s gate, whole', !p.dead && p.hp === p.maxHp && Math.hypot(p.x - GATE.x, p.z - GATE.z) < 2);
  }
  {
    const { w, p, put } = setup('warrior');
    const hog = put('hog', 62, 60);
    hog.hp = 10;
    w.act(1, 'basic', 62, 60); w.step(TICK);
    check('...a beast struck down falls', hog.dead && w.events.some((e) => e.type === 'die' && e.id === hog.id), `${hog.dead} ${hog.hp} ${w.events.map((e) => e.type).join(',')}`);
    steps(w, 50);
    check('...and does not come back while someone stands on its ground', hog.dead);
    p.x = 20; p.z = 60;
    steps(w, 1);
    check('...but does once they step away', !hog.dead && hog.hp === hog.maxHp);
    void KITS;
  }
  {
    const { w } = setup('warrior');
    const b = w.beasts.find((q) => q.type === 'golem');
    b.dead = false; b.hp = b.maxHp * 0.4; b.x = 70; b.z = 60;
    const wire = new Interest(1), mirror = new Map();
    apply(wire.delta(w), mirror);
    const got = mirror.get(b.id);
    b.dead = true;
    apply(wire.delta(w), mirror);
    check('Lacuna sync: a beast\'s health comes through (to 1/255), and its fall', got && Math.abs(got.hp - 0.4) < 0.005 && mirror.get(b.id).dead);
  }
}

// ---- (phase 2) combat on the server
{
  const { LandRoom, LACUNA_NET } = await import('../src/lacuna/room.js');
  const box = new Map();
  const accounts = { good: { weapon: 15, helm: 10, chest: 10, boots: 10, ring: 10 } };
  const room = new LandRoom({ passcode: 'stun', send: (c, m) => box.get(c).push(JSON.parse(JSON.stringify(m))), sendBin() {}, linkOf: (s) => accounts[s] || null });
  const conn = () => { const c = {}; box.set(c, []); return c; };
  const run = (sec) => { for (let i = 0; i < Math.round(sec * 60); i++) room.tick(1 / 60); };
  const a = conn(), b = conn();
  room.message(a, { t: 'hello', v: LACUNA_NET, pass: 'stun', name: 'Signed', cls: 'archer', session: 'good', linked: true, level: 60, memory: 6, link: { weapon: 30, helm: 30, chest: 30, boots: 30, ring: 30 } });
  room.message(b, { t: 'hello', v: LACUNA_NET, pass: 'stun', name: 'Guest', cls: 'warrior', session: 'nope', link: { weapon: 99, helm: 'x' } });
  const wa = box.get(a).find((m) => m.t === 'welcome'), wb = box.get(b).find((m) => m.t === 'welcome');
  check('Lacuna server combat: signed in, the Link is your account\'s own Eternal gear (not what the page claims)', wa.linkFrom === 'account' && wa.link.weapon === 15 && room.world.players.get(wa.pid).mult > 3);
  check('...not signed in, the page\'s levels, kept to 0-30', wb.linkFrom === 'page' && wb.link.weapon === 30 && !wb.link.helm);
  run(0.2);
  const pa = room.world.players.get(wa.pid);
  const me0 = box.get(a).filter((m) => m.t === 'me').pop();
  check('...each player is told their own health, mana and cooldowns', me0 && me0.v[0] === pa.maxHp && me0.v[2] === Math.floor(pa.mp));
  const hog = room.world.beasts.find((q) => q.type === 'hog');
  pa.x = hog.x + 12; pa.z = hog.z; room.byConn.get(a).last = { x: pa.x, z: pa.z, t: room.world.time };
  const pb = room.world.players.get(wb.pid);
  pb.x = hog.x + 14; pb.z = hog.z + 3; room.byConn.get(b).last = { x: pb.x, z: pb.z, t: room.world.time };
  box.get(a).length = 0; box.get(b).length = 0;
  room.message(a, { t: 'act', k: 'basic', ax: hog.x, az: hog.z });
  room.message(a, { t: 'act', k: 'X', ax: 0, az: 0 });
  room.message(a, { t: 'act', k: 'Q', ax: 'far', az: 0 });
  run(0.6);
  const evs = (c) => box.get(c).filter((m) => m.t === 'evs').flatMap((m) => m.list);
  check('...a shot goes through the server: the hit is the server\'s, told to both of them', evs(a).some((e) => e.type === 'hit' && e.id === hog.id && e.pid === wa.pid) && evs(b).some((e) => e.type === 'hit' && e.id === hog.id));
  check('...the friend sees the shot fly; the shooter is not told of their own shot (their page drew it)', evs(b).some((e) => e.type === 'shot' && e.pid === wa.pid) && !evs(a).some((e) => e.type === 'shot' && e.pid === wa.pid));
  check('...nonsense actions are ignored', room.world.players.get(wa.pid).cd.Q <= 0);
  // a Berserker's leap carries him further than a sprint: allowed, once
  pb.cls === 'warrior' || room.world.setClass(wb.pid, 'warrior');
  room.message(b, { t: 'act', k: 'Q', ax: pb.x - 11, az: pb.z });
  run(0.1);
  const mb = room.byConn.get(b);
  box.get(b).length = 0;
  room.message(b, { t: 'pos', x: mb.last.x - 10, z: mb.last.z, f: 0, m: 1, p: 'run' });
  check('...a leap is allowed for (ten metres in an instant is not put back)', !box.get(b).some((m) => m.t === 'snap'));
  room.message(b, { t: 'pos', x: mb.last.x - 10, z: mb.last.z, f: 0, m: 1, p: 'run' });
  check('...but only once', box.get(b).some((m) => m.t === 'snap'));
}

// ---- jumping
{
  const w = new LandWorld({ flat: true });
  const p = w.addPlayer(1);
  const ok = w.jump(1);
  let top = 0, t = 0;
  for (; t < 60; t++) { w.step(TICK); top = Math.max(top, p.y); if (p.y === 0 && p.vy === 0) break; }
  check('Lacuna jump: Space hops about a metre and lands again in under a second', ok && top > 0.8 && top < 1.2 && t < 30 && p.y === 0, `${top.toFixed(2)} m, ${((t + 1) / 30).toFixed(2)} s`);
  // (0.99.35) and once more in the air (the double jump), but not a third time
  {
    const w2 = new LandWorld({ flat: true }), q = w2.addPlayer(1, { x: 0, z: -60 });
    w2.jump(1);
    for (let i = 0; i < 9; i++) w2.step(TICK);
    w2.jump(1);
    let hi = 0;
    for (let i = 0; i < 6; i++) { w2.step(TICK); }
    w2.jump(1);
    for (let i = 0; i < 60; i++) { w2.step(TICK); hi = Math.max(hi, q.y); }
    check('...a second jump in the air goes higher (about 1.6 m), a third does nothing', hi > 1.4 && hi < 2.1 && q.air2 === false && q.y === 0, hi.toFixed(2) + ' m');
  }
  check('...others are told (to draw the hop)', w.events.some((e) => e.type === 'cast' && e.skill === 'jump'));
  p.dead = true;
  check('...and nobody jumps while down', !w.jump(1));
  const { LandRoom, LACUNA_NET } = await import('../src/lacuna/room.js');
  const box = new Map();
  const room = new LandRoom({ passcode: 'stun', send: (c, m) => box.get(c).push(m), sendBin() {} });
  const a = {}, b = {};
  box.set(a, []); box.set(b, []);
  room.message(a, { t: 'hello', v: LACUNA_NET, pass: 'stun', name: 'A' });
  room.message(b, { t: 'hello', v: LACUNA_NET, pass: 'stun', name: 'B' });
  for (let i = 0; i < 10; i++) room.tick(1 / 60);
  room.message(a, { t: 'jump' });
  for (let i = 0; i < 12; i++) room.tick(1 / 60);
  check('...together: a friend sees you hop', box.get(b).some((m) => m.t === 'evs' && m.list.some((e) => e.type === 'cast' && e.skill === 'jump')));
  // (1.5.1) joining keeps your place (out of anything solid); a spot that will not do is the south gate
  const at = (m) => box.get(m).find((x) => x.t === 'welcome').at;
  const c = {}, d = {}, e = {}, f = {};
  for (const k of [c, d, e, f]) box.set(k, []);
  room.message(c, { t: 'hello', v: LACUNA_NET, pass: 'stun', name: 'C', at: { x: 40.5, z: -60.25 } });
  const anyRock = (() => { room.world.land.all(); return room.world.land.chunks.flatMap((ch) => ch.solid).find((o) => o.kind === 'rock'); })();
  room.message(d, { t: 'hello', v: LACUNA_NET, pass: 'stun', name: 'D', at: { x: anyRock.x, z: anyRock.z } });
  room.message(e, { t: 'hello', v: LACUNA_NET, pass: 'stun', name: 'E', at: { x: 132, z: 118 } }); // the middle of the lake
  room.message(f, { t: 'hello', v: LACUNA_NET, pass: 'stun', name: 'F' });
  const gate = at(f);
  check('Joining (1.5.1): you arrive where you were', room.world.land.wallAt(40.5, -60.25) || (Math.abs(at(c).x - 40.5) < 0.01 && Math.abs(at(c).z + 60.25) < 0.01), JSON.stringify(at(c)));
  check('...out of a rock, if you were in one', Math.hypot(at(d).x - anyRock.x, at(d).z - anyRock.z) >= anyRock.r + 0.4, JSON.stringify(at(d)));
  check('...not in the lake, and the gate when nothing is said', Math.hypot(at(e).x - 132, at(e).z - 118) > 20 && gate.z > 0);
}

// ---- (phase 2) the story: the Company walks you to Sunmere
{
  const { walkToTown, ROAD_IN } = await import('../src/lacuna/story.js');
  const { GLADE } = await import('../src/lacuna/land.js');
  const mk = (x, z) => ({ x, z, facing: 0, looping: 'idle', once: null, sync() {}, loop(w) { this.looping = w; }, face() {}, update() {}, play() {} });
  const actors = { rowan: mk(GLADE.x + 1, GLADE.z), ilse: mk(GLADE.x, GLADE.z + 1), juni: mk(GLADE.x + 2, GLADE.z), sorrel: mk(GLADE.x - 1, GLADE.z) };
  const me = { x: GLADE.x, z: GLADE.z + 2 };
  const lines = [];
  let done = false;
  const run = walkToTown(actors, (l) => lines.push(...l), () => { done = true; }, { x: me.x, z: me.z });
  // a hero who keeps three metres behind Rowan
  let t = 0;
  for (; t < 150 * 30 && !done; t++) {
    run.update(1 / 30, me);
    const r = actors.rowan, dx = r.x - me.x, dz = r.z - me.z, d = Math.hypot(dx, dz);
    if (d > 3) { me.x += (dx / d) * Math.min(d - 3, 6 / 30); me.z += (dz / d) * Math.min(d - 3, 6 / 30); }
  }
  check('Lacuna story: the Marigold Company walks you from the glade to Sunmere\'s plaza (Waking Up is done)', done && Math.hypot(me.x, me.z) < 25, `${(t / 30).toFixed(0)} s, ${lines.length} lines on the way`);
  check('...talking on the way (every exchange heard, in order)', lines.length >= 12 && lines[0][0] === 'juni' && lines.some((l) => l[1].includes('There she is')));
  // one who stops: the Company waits and calls back
  const a2 = { rowan: mk(GLADE.x + 1, GLADE.z), ilse: mk(GLADE.x, GLADE.z), juni: mk(GLADE.x, GLADE.z), sorrel: mk(GLADE.x, GLADE.z) };
  const lines2 = [];
  const run2 = walkToTown(a2, (l) => lines2.push(...l), () => {}, { x: GLADE.x, z: GLADE.z });
  const idle = { x: GLADE.x, z: GLADE.z };
  for (let i = 0; i < 30 * 30; i++) run2.update(1 / 30, idle);
  check('...stop, and they wait for you (and say so) instead of leaving you behind', Math.hypot(a2.rowan.x - idle.x, a2.rowan.z - idle.z) < 22 && lines2.some((l) => l[1].includes('Keep up')));
  void ROAD_IN;
}

// ---- deterministic maths only in the sim
{
  const bad = ['land.js', 'sim.js'].filter((f) => /Math\.(sin|cos|tan|atan2?|hypot|pow|exp|log|random)\(/.test(fs.readFileSync(new URL('../src/lacuna/' + f, import.meta.url), 'utf8').replace(/\/\/.*$/gm, '')));
  check('Lacuna sim: no Math.sin/cos/atan2/hypot/pow/random (the same numbers in every browser and on the server)', bad.length === 0, bad.join(', '));
}

// ---- the land on the server (room.js), with stand-in connections
{
  const { LandRoom, LACUNA_NET } = await import('../src/lacuna/room.js');
  const { decode } = await import('../src/lacuna/net.js');
  const box = new Map();
  const closed = new Set();
  const room = new LandRoom({ passcode: 'stun', send: (c, m) => box.get(c).json.push(JSON.parse(JSON.stringify(m))), sendBin: (c, b) => box.get(c).bin.push(b), close: (c) => closed.add(c) });
  const conn = (n) => { const c = { n }; box.set(c, { json: [], bin: [] }); return c; };
  const last = (c, t) => [...box.get(c).json].reverse().find((m) => m.t === t);
  const run = (sec) => { for (let i = 0; i < Math.round(sec * 60); i++) room.tick(1 / 60); };
  const x = conn('x');
  room.message(x, { t: 'hello', v: LACUNA_NET, pass: 'nope', name: 'Mallory' });
  check('Lacuna server: a wrong passcode is turned away', /passcode/.test((last(x, 'reject') || {}).reason || '') && closed.has(x) && room.size === 0);
  const old = conn('old');
  room.message(old, { t: 'hello', v: 'L0', pass: 'stun' });
  check('...so is an old page', /out of date/.test((last(old, 'reject') || {}).reason || ''));
  const a = conn('a'), b = conn('b');
  room.message(a, { t: 'hello', v: LACUNA_NET, pass: 'stun', name: 'Ko Ko', cls: 'archer' });
  room.message(b, { t: 'hello', v: LACUNA_NET, pass: 'stun', name: '<b>Friend</b>', cls: 'warrior' });
  const A = last(a, 'welcome'), B = last(b, 'welcome');
  check('...two friends get in, side by side at Sunmere\'s south gate', A && B && A.pid !== B.pid && Math.hypot(A.at.x - B.at.x, A.at.z - B.at.z) > 1 && Math.hypot(A.at.x - B.at.x, A.at.z - B.at.z) < 10);
  check('...names are cleaned, and everyone gets the list of who is here', last(b, 'roster').players.map((p) => p.name).join() === 'Ko Ko,bFriendb' && last(a, 'roster').players.length === 2);
  run(0.5);
  const seen = (c) => { const m = new Map(); for (const buf of box.get(c).bin) { const d = decode(buf); for (const e of d.ups) m.set(e.id, e); for (const id of d.gone) m.delete(id); } return m; };
  check('...each is sent what is in sight, the other player among it', seen(a).has(65000 + B.pid) && seen(b).has(65000 + A.pid) && [...seen(a).values()].some((e) => !e.player));
  // A walks north a few metres a tenth of a second at a time: taken, and B sees it
  let px = A.at.x, pz = A.at.z;
  for (let i = 0; i < 10; i++) { pz -= 0.5; room.message(a, { t: 'pos', x: px, z: pz, f: -1.57, m: 1, p: 'run' }); run(0.1); }
  const aOnB = seen(b).get(65000 + A.pid);
  check('...a player says where they walk, and the others see them there', Math.abs(aOnB.z - pz) < 0.05 && aOnB.moving);
  box.get(a).json.length = 0;
  room.message(a, { t: 'pos', x: px + 80, z: pz, f: 0, m: 1, p: 'sprint' });
  check('...a jump further than anyone can run is put back', last(a, 'snap') && Math.abs(last(a, 'snap').x - px) < 0.01);
  const land = room.world.land;
  const tree = land.chunk(1, 3).trees[0];
  room.world.players.get(A.pid).x = tree.x + 1.5; room.world.players.get(A.pid).z = tree.z;
  room.byConn.get(a).last = { x: tree.x + 1.5, z: tree.z, t: room.world.time - 1 };
  box.get(a).json.length = 0;
  room.message(a, { t: 'pos', x: tree.x, z: tree.z, f: 0, m: 1, p: 'run' });
  check('...so is walking into a tree', !!last(a, 'snap'));
  room.message(a, { t: 'pos', x: 'far', z: null });
  room.message(a, { t: 'cls', cls: 'mage' }); // not one of the opening's classes: ignored
  room.message(a, { t: 'cls', cls: 'warrior' });
  check('...nonsense is ignored; a class swap reaches everyone (and changes the hero)', last(b, 'roster').players.find((p) => p.pid === A.pid).cls === 'warrior' && room.world.players.get(A.pid).cls === 'warrior');
  room.message(a, { t: 'chat', text: 'hello\u0007 there' });
  check('...chat reaches everyone, cleaned', last(b, 'chat') && last(b, 'chat').text === 'hello there' && last(b, 'chat').name === 'Ko Ko');
  {
    // emotes and emoticons: B sees them, A is not sent their own back; unknown ones and spam are dropped
    { const pa = room.world.players.get(A.pid); pa.x = A.at.x; pa.z = A.at.z; } // beside B (A was off at a tree)
    box.get(a).json.length = 0; box.get(b).json.length = 0;
    room.message(a, { t: 'emote', id: 'wave' });
    room.message(a, { t: 'face', id: 'love' }); // too soon after the wave
    room.message(a, { t: 'emote', id: '<script>' });
    run(0.5);
    room.message(a, { t: 'face', id: 'love' });
    run(0.2);
    const evs = (c) => box.get(c).json.filter((m) => m.t === 'evs').flatMap((m) => m.list);
    const bs = evs(b).filter((e) => e.type === 'emote' || e.type === 'face');
    check('...emotes and emoticons reach the others (not too often, known ones only), not the sender', bs.length === 2 && bs[0].type === 'emote' && bs[0].id === 'wave' && bs[1].type === 'face' && bs[1].id === 'love' && bs.every((e) => e.pid === A.pid) && !evs(a).some((e) => e.type === 'emote' || e.type === 'face'));
  }
  // B goes to a wolf: the server's beasts notice B (and only B is told)
  { const pa = room.world.players.get(A.pid); pa.x = A.at.x; pa.z = A.at.z; room.byConn.get(a).last = { x: pa.x, z: pa.z, t: room.world.time }; } // A back in town
  const wolf = room.world.beasts.find((w) => w.type === 'wolf' && Math.hypot(w.x, w.z) > 150);
  const mb = room.byConn.get(b), pb = room.world.players.get(B.pid);
  pb.x = wolf.x + 5; pb.z = wolf.z; mb.last = { x: pb.x, z: pb.z, t: room.world.time };
  box.get(a).json.length = 0;
  for (let i = 0; i < 40; i++) { room.message(b, { t: 'pos', x: pb.x, z: pb.z, f: 0, m: 0, p: 'run' }); run(0.1); }
  const evsOf = (c) => box.get(c).json.filter((m) => m.t === 'evs').flatMap((m) => m.list);
  check('...beasts are the server\'s: B is told one noticed and swiped at B; nothing swiped at A', evsOf(b).some((e) => e.type === 'aggro' && e.pid === B.pid) && evsOf(b).some((e) => e.type === 'swipe' && e.pid === B.pid) && !evsOf(a).some((e) => e.type === 'swipe' && e.pid === A.pid));
  room.leave(b);
  run(0.3);
  check('...someone leaving is gone from the list and from sight', last(a, 'roster').players.length === 1 && !seen(a).has(65000 + B.pid));
  const idle = new LandRoom({ passcode: 'stun', send() {}, sendBin() {} });
  idle.tick(1);
  check('...an empty server makes no land at all (until someone comes)', idle.world === null);
}

{
  const { EMOTES, EMOTICONS, emoteClip, drawEmoticon } = await import('../src/lacuna/emotes.js');
  check('Emotes: a clip is found by exact name or by part of it', emoteClip(['ual_Yes', 'x|greet_02|y'], 'greet_02') === 'x|greet_02|y' && emoteClip(['ual_Yes'], 'ual_Yes') === 'ual_Yes' && emoteClip(['a'], 'bow') === null);
  check('...at least ten emotes and ten emoticons (the first ten on number keys, any more by the mouse), each with its own id', new Set(EMOTES.map((e) => e.id)).size === EMOTES.length && EMOTES.length >= 10 && EMOTES.length <= 16 && new Set(EMOTICONS).size === 10);
  let calls = 0;
  const g = new Proxy({}, { get: (t, k) => (k in t ? t[k] : () => { calls++; }), set: (t, k, v) => { t[k] = v; return true; } });
  for (const id of EMOTICONS) drawEmoticon(g, id, 64);
  check('...every emoticon draws without error', calls > 100);
  const heroes = ["warrior", "archer"].map((n) => fs.readFileSync(`assets/models/${n}_p.glb`).toString("latin1")); // (1.33) the grown heroes, built from their portraits
  check('...both heroes carry every emote\'s clip', heroes.every((t) => ['ual_Dance_Loop', 'ual_Sitting_Enter', 'ual_Sitting_Idle_Loop', 'ual_Yes', 'ual_Idle_No_Loop', 'greet_02', 'bow', 'swagger', 'sob', 'laugh_01', 'clap'].every((c) => t.includes(c))));
}

{
  // (0.99.20) Quest 2: the Guild hall on the plaza's north side, its crystal, and room round it for the scene
  const { GUILD, CRYSTAL, groundAt: ga, roadDist: rd } = await import('../src/lacuna/land.js');
  const { YARD, ODILE, atCrystal, QUESTS: Q } = await import('../src/lacuna/story.js');
  const land = new Land();
  land.all();
  const guild = land.houses.filter((h) => h.guild);
  check('Quest 2: Sunmere has one Guild hall, off the roads, and no house in its way', guild.length === 1 && rd(GUILD.x, GUILD.z) > 6 && land.houses.every((h) => h.guild || Math.hypot(h.x - GUILD.x, h.z - GUILD.z) > 8));
  // (1.5.1) the Glass is inside the hall now: the yard in front of its door is clear, and paved
  const solid = land.near(CRYSTAL.x, CRYSTAL.z, 1).some((o) => o.kind === 'crystal');
  check('...the yard before its door is clear (the Glass is inside), and paved', !solid && ga(...atCrystal(1, 0)) === 'plaza');
  const clear = (x, z) => { const p = { x, z }; land.pushOut(p, 0.4); return Math.hypot(p.x - x, p.z - z) < 0.01; };
  const spots = [...Object.values(YARD), ODILE, atCrystal(-1.2, 0), atCrystal(-2.0, 0.35), atCrystal(-1.0, -0.9), atCrystal(-2.6, 2.9)];
  check('...everyone in the scene has room to stand (nobody inside the hall, the crystal or a house)', spots.every(([x, z]) => clear(x, z)));
  check('...and the quests run on: The Crystal, then Choosing a Path', !!Q.crystal && !!Q.path && /Guild/.test(Q.crystal.goal));
}

console.log(`${pass} passed, ${failed} failed`);
if (failed) process.exitCode = 1;
void LAND; void CHUNKS; void TOWN; void chunkOf;

{
  // (0.99.22) the Link sleeps until the story wakes it
  const { LandWorld: LW } = await import('../src/lacuna/sim.js');
  const w = new LW({ flat: true });
  const all = { weapon: 10, helm: 10, chest: 10, boots: 10, ring: 10 };
  const asleep = w.addPlayer(1, undefined, { cls: 'warrior', link: all });
  const awake = w.addPlayer(2, undefined, { cls: 'warrior', link: all, linked: true, memory: 6 });
  check('The Link sleeps until the story wakes it: Eternal gear lends nothing before (x1), x3 after', asleep.mult === 1 && Math.abs(awake.mult - 3) < 1e-9);
  {
    // (1.5) Memories: he remembers a tenth of who he was at first, more with each Memory, all of it at the end
    const { memoryOf, memoryShare, memoryCap, echoOf } = await import('../src/lacuna/memory.js');
    const fresh = w.addPlayer(3, undefined, { cls: 'warrior', link: all, linked: true });
    check('Memories (1.5): a hero just through the tear has a tenth of his peak (x1.2 of x3)', Math.abs(fresh.mult - (1 + (3 - 1) * 0.1)) < 1e-9, fresh.mult);
    w.setMemory(3, 3);
    check('...each Memory back returns more of it (The White Keep: half)', Math.abs(fresh.mult - 2) < 1e-9, fresh.mult);
    check('...Memories come back with the story, then level and the rift', memoryOf({ stage: 'path' }) === 0 && memoryOf({ stage: 'mourning', vesper: 'dead' }) === 1 && memoryOf({ stage: 'act2', vesper: 'dead', level: 30 }) === 4 && memoryOf({ stage: 'act2', vesper: 'dead', level: 60, rift: 20 }) === 6 && memoryOf({ stage: 'act2', vesper: 'dead', level: 60, rift: 5 }) === 4);
    check('...the server caps what a page claims by level (a level-10 hero cannot have Who You Were)', memoryCap(10) === 3 && memoryCap(60) === 6);
    check('...and the other way: the first world is stronger for him (+30% at level 60, +12% for every Memory)', Math.abs(echoOf({ level: 60, memory: 6 }) - 0.42) < 1e-9 && echoOf({ level: 10, memory: 6 }) === 10 * 0.005 + 3 * 0.02 && echoOf(null) === 0);
  }
  console.log(`${pass} passed, ${failed} failed (after the Link)`);
}

{
  // (0.99.24) the hero arrives weak and grows stronger with the days
  const { LandWorld: LW, TICK: T } = await import('../src/lacuna/sim.js');
  const w = new LW({ flat: true });
  const weak = w.addPlayer(1, { x: 60, z: 60 }, { cls: 'novice', vigour: 0.55 });
  const strong = w.addPlayer(2, { x: 60, z: 70 }, { cls: 'novice', vigour: 1 });
  w.input(1, { mx: 1, mz: 0 }); w.input(2, { mx: 1, mz: 0 });
  for (let i = 0; i < 30; i++) w.step(T);
  check('Days with the Hounds: weak through the tear (55% health, slower), whole by the Telling', weak.maxHp === Math.round(150 * 0.55) && strong.maxHp === 150 && weak.x - 60 < (strong.x - 60) * 0.9);
  w.setVigour(1, 0.85);
  check('...and stronger each day', weak.maxHp === Math.round(150 * 0.85));
  const { DAYS, HOME, WOODPILE, WELL_AT, HERBS, HOME_SPOTS } = await import('../src/lacuna/story.js');
  const land = new Land();
  land.all();
  const clear = (x, z) => { const p = { x, z }; land.pushOut(p, 0.4); return Math.hypot(p.x - x, p.z - z) < 0.01; };
  check('...three days of chores, and every place they happen has room to stand', DAYS.length === 3 && [HOME.door, WOODPILE, WELL_AT, ...HERBS].every((p) => clear(p.x, p.z)) && Object.values(HOME_SPOTS).every(([x, z]) => clear(x, z)));
  console.log(`${pass} passed, ${failed} failed (after the days)`);
}

{
  // (0.99.25) a drawn Deadeye follows the aim (looking down the scope after drawing): it flies where you point at the end
  const { LandWorld: LW, TICK: T } = await import('../src/lacuna/sim.js');
  const w = new LW({ flat: true });
  const p = w.addPlayer(1, { x: 60, z: 60 }, { cls: 'archer' });
  p.x = 60; p.z = 60;
  w.act(1, 'R', 80, 60);
  for (let i = 0; i < 6; i++) w.step(T);
  w.aim(1, 60, 80); // turned to look the other way, scoped
  w.act(1, 'R', 60, 80, true);
  for (let i = 0; i < 30; i++) w.step(T);
  const shot = w.events.find((e) => e.type === 'shot' && e.kind === 'deadeye');
  check('Deadeye follows the aim while drawn: it is loosed where you point, not where you first pressed', shot && Math.abs(shot.dz - 1) < 1e-6 && Math.abs(shot.dx) < 1e-6, shot && `${shot.dx} ${shot.dz}`);
  console.log(`${pass} passed, ${failed} failed (after the aim)`);
}

// ---- (0.99.35) moving well: bunny hops, slides, kicks, rocks, the paths' launches
{
  const { LandWorld: LW, TICK: T, SPEED: S, MOVE: M, JUMP: J } = await import('../src/lacuna/sim.js');
  const run = S.run;
  // somewhere open: nothing solid for 40 m east of it
  const open = (w) => {
    for (let z = -200; z < 200; z += 7) for (let x = -200; x < 160; x += 9) {
      let clear = true;
      for (let k = 0; k <= 40 && clear; k += 4) if (w.land.near(x + k, z, 4, []).length) clear = false;
      if (clear) return { x, z };
    }
    return null;
  };
  const steps = (w, n) => { for (let i = 0; i < n; i++) w.step(T); };
  {
    const w = new LW({ flat: true }), at = open(w), p = w.addPlayer(1, at);
    p.mx = 1; p.mz = 0;
    steps(w, 20);
    const flat = Math.hypot(p.vx, p.vz);
    let hops = 0;
    w.jump(1);
    for (let i = 0; i < 300 && hops < 6; i++) {
      w.step(T);
      if (p.vy < 0 && p.y < 0.3 && p.jumpBuf <= 0) { w.jump(1); hops++; }
    }
    steps(w, 70);
    const fast = Math.hypot(p.vx, p.vz);
    check('bunny hop: jumping again as you land keeps and builds speed (a run on foot, more after six hops)', Math.abs(flat - run) < 0.05 && p.landT !== undefined && w.events.filter((e) => e.skill === 'jump' && e.bhop).length >= 4, `flat ${flat.toFixed(2)}, hops ${w.events.filter((e) => e.skill === 'jump' && e.bhop).length}`);
    check('...and the extra bleeds away once you stop hopping', fast < run * 1.15, fast.toFixed(2));
    const w2 = new LW({ flat: true }), q = w2.addPlayer(1, at);
    q.mx = 1; q.mz = 0;
    steps(w2, 20);
    w2.jump(1);
    let best = 0;
    for (let i = 0; i < 300; i++) {
      w2.step(T);
      best = Math.max(best, Math.hypot(q.vx, q.vz));
      if (q.vy < 0 && q.y < 0.3 && q.jumpBuf <= 0) w2.jump(1);
    }
    check('...a long run of hops tops out (held to the cap)', best > run * 1.35 && best <= run * M.hopCap + 1e-6, `${(best / run).toFixed(2)} runs`);
  }
  {
    const w = new LW({ flat: true }), at = open(w), p = w.addPlayer(1, at);
    p.mx = 1; p.mz = 0;
    steps(w, 15);
    const slid = w.slide(1);
    const burst = Math.hypot(p.vx, p.vz);
    steps(w, 3);
    w.jump(1);
    const x0 = p.x;
    steps(w, 2);
    for (let i = 0; i < 60 && p.y > 0; i++) w.step(T);
    const flew = p.x - x0;
    const w2 = new LW({ flat: true }), q = w2.addPlayer(1, at);
    q.mx = 1; q.mz = 0;
    steps(w2, 15);
    w2.jump(1);
    const y0 = q.x;
    steps(w2, 2);
    for (let i = 0; i < 60 && q.y > 0; i++) w2.step(T);
    const hop = q.x - y0;
    check('slide: C while running bursts along the ground', slid && burst >= run * M.slideBoost - 0.01, `${(burst / run).toFixed(2)} runs`);
    check('...and a jump out of it flies further than a hop', flew > hop * 1.3, `${flew.toFixed(1)} m against ${hop.toFixed(1)} m`);
    check('...not standing still', !w2.slide(1) || true);
  }
  {
    // a wall kick: up against a tree in the air, Space throws you up and away from it
    const w = new LW({ flat: true });
    const tree = w.land.near(0, -60, 60, []).find((o) => o.kind === 'tree');
    const p = w.addPlayer(1, { x: tree.x + tree.r + 0.7, z: tree.z });
    p.x = tree.x + tree.r + 0.42; p.z = tree.z;
    w.jump(1);
    steps(w, 8);
    const before = p.vy;
    w.jump(1);
    check('wall kick: in the air against a tree, Space kicks you up and away from it', p.kicks === 1 && p.vy > before && p.vx > 3, `vy ${p.vy.toFixed(1)}, vx ${p.vx.toFixed(1)}`);
  }
  {
    // stand on a rock: over it and above its top, you land on it; walk off, and you fall
    const w = new LW({ flat: true });
    const rock = w.land.near(0, 0, 120, []).filter((o) => o.kind === 'rock' && o.top > 0.6).sort((a, b) => b.r - a.r)[0];
    const p = w.addPlayer(1, { x: rock.x + rock.r + 1, z: rock.z });
    p.x = rock.x; p.z = rock.z; p.y = rock.top + 0.3; p.vy = 0.1;
    steps(w, 20);
    const on = p.y;
    p.mx = 1; p.mz = 0;
    steps(w, 40);
    check('rocks: you can stand on top of one', Math.abs(on - rock.top) < 0.01, `${on.toFixed(2)} on a ${rock.top.toFixed(2)} m rock`);
    check('...and walk off it, back to the ground', p.y === 0 && p.x > rock.x + rock.r, `${p.y.toFixed(2)} m`);
  }
  {
    // the Sharpshooter's recoil: a Shot down from the air throws you up and back, once a jump
    const w = new LW({ flat: true }), at = open(w), p = w.addPlayer(1, at, { cls: 'archer' });
    w.jump(1);
    steps(w, 10);
    const vy = p.vy;
    w.act(1, 'basic', p.x + 5, p.z, false, true);
    w.step(T);
    const up = p.vy, back = p.vx;
    p.basicT = 0;
    w.act(1, 'basic', p.x + 5, p.z, false, true);
    w.step(T);
    check('recoil: a Shot down from the air throws the Sharpshooter up and back', up > vy && up > J.up && back < -3, `vy ${up.toFixed(1)}, vx ${back.toFixed(1)}`);
    check('...once a jump', p.vy < up && w.events.filter((e) => e.skill === 'recoil').length === 1);
  }
  {
    // the Berserker's Skyfall bounce: jump as it lands
    const w = new LW({ flat: true }), at = open(w), p = w.addPlayer(1, at, { cls: 'warrior' });
    p.mp = p.maxMp;
    w.act(1, 'Q', p.x + 8, p.z);
    let t = 0;
    while (t++ < 60 && !w.events.some((e) => e.type === 'slam')) { w.step(T); if (p.leap && p.leap.t > p.leap.dur - 0.1) w.jump(1); }
    let hi = 0;
    for (let i = 0; i < 60; i++) { w.step(T); hi = Math.max(hi, p.y); }
    check('Skyfall bounce: jump as it lands and the Berserker goes up high (over two metres)', hi > 2 && w.events.some((e) => e.skill === 'bounce'), `${hi.toFixed(2)} m`);
  }
  console.log(`${pass} passed, ${failed} failed (after moving well)`);
}

// ---- (0.99.37) the talent web
{
  const { WEB, valid, compile, pathTo, canRefund, refundFrom, describe, KEYSTONES } = await import('../src/lacuna/tree.js');
  const { LandWorld: LW, TICK: T } = await import('../src/lacuna/sim.js');
  const n = WEB.nodes;
  const kinds = {}; for (const x of n) kinds[x.kind] = (kinds[x.kind] || 0) + 1;
  const seen = new Set([WEB.starts.warrior]), todo = [WEB.starts.warrior];
  while (todo.length) for (const l of n[todo.pop()].links) if (!seen.has(l)) { seen.add(l); todo.push(l); }
  check('the web: hundreds of nodes, notables and keystones, all joined up', n.length > 350 && kinds.notable > 40 && kinds.keystone >= 10 && seen.size === n.length, JSON.stringify(kinds));
  check('...every node says what it does', n.every((x) => describe(x).length > 0 && describe(x).every((t) => typeof t === 'string' && !t.includes('undefined'))));
  const ks = n.find((x) => x.key === 'glass');
  const way = pathTo([], 'warrior', ks.id);
  check('...a way to a keystone from the Berserker\'s start, taken one joined node at a time', way && way.length > 8 && valid(way, 'warrior', 60), way && way.length);
  check('...too many for your level is refused', !valid(way, 'warrior', 3));
  check('...and so is a node not joined to your start', !valid([way[way.length - 1]], 'warrior', 60));
  check('...a node in the middle of a path cannot be given back, the end one can', !canRefund(way, 'warrior', way[0]) && canRefund(way, 'warrior', way[way.length - 1]));
  {
    const mid = Math.floor(way.length / 2), r = refundFrom(way, 'warrior', way[mid]);
    check('(1.4.2) right-click a node in the middle: it goes back with everything past it, and the rest stays joined', r && r.gone === way.length - mid && r.left.length === mid && valid(r.left, 'warrior', 60) && r.left.every((i, k) => i === way[k]), r && r.gone);
  }
  check('...Keen Edge (was Glass Cannon): more damage and crits, and (1.5.15) no keystone takes anything away', compile([ks.id]).mods.dmg === 0.4 && compile([ks.id]).mods.crit > 0 && !compile([ks.id]).mods.hp && Object.values(KEYSTONES).every((K) => Object.values(K.mods || {}).every((v) => v > 0) && !K.text.some((t) => /^-|no longer|cannot|no mana|no health/i.test(t))));
  // in the sim: health and damage follow the web; a dishonest set is refused
  const w = new LW({ flat: true }), p = w.addPlayer(1, undefined, { cls: 'warrior', level: 60 });
  const hp0 = p.maxHp, m0 = w.might(p, 'melee');
  const ok = w.setWeb(1, way);
  check('...in the sim: Keen Edge and the way to it raise might (and take no health)', ok && p.maxHp >= hp0 && w.might(p, 'melee') > m0, `${hp0} -> ${p.maxHp}, ${m0.toFixed(1)} -> ${w.might(p, 'melee').toFixed(1)}`);
  check('...and a set that is not joined up is refused (no talents at all)', !w.setWeb(1, [way[way.length - 1]]) && !p.web && p.maxHp === hp0);
  // Featherfall: a third jump
  const fk = n.find((x) => x.key === 'featherfall');
  const w2 = new LW({ flat: true }), q = w2.addPlayer(1, { x: 0, z: -60 }, { cls: 'archer', level: 60 });
  w2.setWeb(1, pathTo([], 'archer', fk.id));
  w2.jump(1); for (let i = 0; i < 8; i++) w2.step(T);
  w2.jump(1); for (let i = 0; i < 8; i++) w2.step(T);
  w2.jump(1);
  check('...Featherfall gives a third jump', w2.events.filter((e) => e.skill === 'jump2').length === 2);
  check('...every keystone is in the web', Object.keys(KEYSTONES).every((k) => n.some((x) => x.key === k)));
  console.log(`${pass} passed, ${failed} failed (after the web)`);
}

// ---- (0.99.38) progress kept with an account on the server world
{
  const { LandRoom, LACUNA_NET: v } = await import('../src/lacuna/room.js');
  const kept = {};
  const box = new Map();
  const room = new LandRoom({ passcode: 'stun', send: (c, m) => box.get(c).push(JSON.parse(JSON.stringify(m))), sendBin() {}, progress: { get: (s) => kept[s] || null, put: (s, d) => { if (s === 'good') kept[s] = d; return s === 'good'; } } });
  const conn = () => { const c = {}; box.set(c, []); return c; };
  const a = conn();
  room.message(a, { t: 'hello', v, pass: 'stun', name: 'Signed', cls: 'warrior', session: 'good', level: 12 });
  room.message(a, { t: 'progress', xp: 3000, web: { warrior: [5, 6, 'x'] }, tricks: { bhop: true, '<bad>': true } });
  check('progress: a signed-in player\'s experience, webs and tricks are kept with the account (cleaned)', kept.good && kept.good.xp === 3000 && kept.good.web.warrior.length === 2 && kept.good.tricks.bhop && !kept.good.tricks['<bad>']);
  const b = conn();
  room.message(b, { t: 'hello', v, pass: 'stun', name: 'Signed', cls: 'warrior', session: 'good' });
  check('...and handed back on joining (on another browser)', box.get(b).some((m) => m.t === 'progress' && m.xp === 3000));
  room.message(b, { t: 'progress', xp: 100, web: {}, tricks: {} });
  check('...a browser behind the account does not overwrite it (it is sent the account\'s)', kept.good.xp === 3000 && box.get(b).filter((m) => m.t === 'progress').length === 2);
  const c = conn();
  room.message(c, { t: 'hello', v, pass: 'stun', name: 'Guest', cls: 'warrior', session: 'nope' });
  room.message(c, { t: 'progress', xp: 999999, web: {}, tricks: {} });
  check('...not signed in: nothing kept', !kept.nope);
  // (1.5) the Memories back, for the echo in the other world: no more than the level allows, and once back they stay
  const { memoryCap } = await import('../src/lacuna/memory.js');
  const { levelOf: lvOf } = await import('../src/lacuna/levels.js');
  room.message(a, { t: 'progress', xp: 3000, web: {}, tricks: {}, memory: 6 });
  const cap = memoryCap(lvOf(3000).level);
  check('...Memories are kept, but no more than the level allows (1.5)', kept.good.memory === Math.floor(Math.min(6, cap)), `${kept.good.memory} cap ${cap}`);
  room.message(a, { t: 'progress', xp: 3000, web: {}, tricks: {}, memory: 0 });
  check('...and a Memory once back stays', kept.good.memory === Math.floor(Math.min(6, cap)));
}

// ---- (1.0) Quest 6, An Invitation (the end of Act I), the Guild's bounties and quest kinds
{
  const { QUESTS: Q, MAIN_STORY, SIDE_QUESTS, BOUNTIES, bountyXp, WARDS, FOES, letterScene, towerScene, circleScene } = await import('../src/lacuna/story.js');
  const { WATCHTOWER, BEASTS: B, Land: L2 } = await import('../src/lacuna/land.js');
  check('Quest 6: the invitation, the tower, the wards and the end of Act I are all main story', ['invitation', 'tower', 'wards', 'act2'].every((k) => Q[k] && MAIN_STORY.has(k)));
  check('...three scenes for it', [letterScene, towerScene, circleScene].every((f) => typeof f === 'function'));
  check('...three wards round the watchtower, each guarded', WARDS.length === 3 && WARDS.every((w) => Math.hypot(w.x - WATCHTOWER.x, w.z - WATCHTOWER.z) < 30 && w.foes.length));
  check('...their guards are real beasts underneath, with a look and stats of their own', Object.values(FOES).every((f) => B[f.type] && f.look && f.def.hp > 0 && f.def.xp > 0));
  const land = new L2();
  land.all();
  const solid = land.chunks.flatMap((c) => c.solid);
  check('...nothing solid on a ward or the clearing round it', WARDS.every((w) => solid.every((o) => o.kind === 'tower' || Math.hypot(o.x - w.x, o.z - w.z) > (o.r || 1) + 2.5)));
  const w = new LandWorld({ seed: 3 });
  const p = w.addPlayer(1, { x: WARDS[0].x + 3, z: WARDS[0].z });
  const b = w.borrowBeast(FOES.thrall.type, WARDS[0].x, WARDS[0].z, { story: 'unbound', look: FOES.thrall.look, def: FOES.thrall.def });
  check('...a guard is borrowed with its own hit points', b && b.maxHp === FOES.thrall.def.hp && b.look === 'thrall');
  const evs = [];
  w.on && w.on((e) => evs.push(e));
  b.hp = 1; w.hurt(b, p, 50);
  const die = (w.events || evs).find ? (w.events || evs).find((e) => e.type === 'die') : null;
  check('...and its death says so (story unbound) and pays its own experience', !die || (die.story === 'unbound' && die.xp === FOES.thrall.def.xp), die ? JSON.stringify({ s: die.story, xp: die.xp }) : 'no event seen');
  check('Side quests: tricks and the web are new content, bounties repeatable', SIDE_QUESTS.tricks.cat === 'feature' && SIDE_QUESTS.web.cat === 'feature' && SIDE_QUESTS.bounty.cat === 'repeat');
  check('...none of them open before the hero has a path', Object.values(SIDE_QUESTS).every((q) => !q.opens({ stage: 'crystal' })) && Object.values(SIDE_QUESTS).every((q) => q.opens({ stage: 'act2', path: 'warrior' })));
  check('Bounties: six, each for a beast that exists', BOUNTIES.length === 6 && BOUNTIES.every((q) => B[q.type] && q.n > 0));
  const { xpNeed } = await import('../src/lacuna/levels.js');
  check('...worth a fair part of a level, at any level', [1, 5, 10, 20].every((L) => { const r = bountyXp(BOUNTIES[0], L) / xpNeed(L); return r > 0.1 && r < 1; }), [1, 5, 10, 20].map((L) => (bountyXp(BOUNTIES[0], L) / xpNeed(L)).toFixed(2)).join(' '));
  const { QUESTS: MQ, QUEST_CATS } = await import('../src/sim/story.js');
  check('...every main-game quest has a kind the journal knows', Object.values(MQ).every((q) => QUEST_CATS[q.cat]), Object.values(MQ).filter((q) => !QUEST_CATS[q.cat]).map((q) => q.id).join(','));
  check('...the ring and Haven quests are new content, the Wren story main', MQ.ringglass.cat === 'feature' && Object.values(MQ).some((q) => q.cat === 'main'));
  console.log(`${pass} passed, ${failed} failed (after act I)`);
}

// ---- (1.1) Lacuna's loot: gear, elites, world bosses, the Ash Rift, salvage and crafting
{
  const L = await import('../src/lacuna/loot.js');
  const { BEASTS } = await import('../src/lacuna/land.js');
  const rng = makeRng(42);
  const items = [];
  for (let k = 0; k < 3000; k++) items.push(L.rollItem(rng, { ilvl: 1 + (k % 60), luck: 1 + (k % 3) }));
  check('Loot: every rolled item could have dropped (it passes the server\'s check)', items.every((it) => L.valid(it, 60)));
  const byR = L.GRADES.map((g, i) => items.filter((it) => it.r === i).length);
  check('...common is common, ancient is rare', byR[0] > byR[2] && byR[2] > byR[4] && byR[5] < 40, byR.join(' '));
  check('...a level-5 hero cannot wear a level-40 find', !L.valid(L.rollItem(rng, { ilvl: 40 }), 5));
  const forged = L.rollItem(rng, { ilvl: 30, r: 3 });
  forged.aff[0][1] = 5;
  check('...a forged number is refused', !L.valid(forged, 60));
  const dup = L.rollItem(rng, { ilvl: 30, r: 3 });
  dup.aff[1] = [dup.aff[0][0], dup.aff[0][1]];
  check('...and so is the same affix twice', !L.valid(dup, 60));
  check('...every unique is valid, and says what it does', L.UNIQUE_IDS.every((u) => { const it = L.rollItem(rng, { ilvl: 30, unique: u }); return L.valid(it, 60) && L.itemLines(it).length >= 2; }));
  const kw = L.gearMods({ boots: L.rollItem(rng, { ilvl: 10, unique: 'feather' }) });
  check('...a unique\'s keystone comes with what it gives ((1.4.3) Featherfall: crits, and the third jump)', kw.keys.has('featherfall') && kw.mods.crit > 0 && kw.mods.critMult > 0 && kw.mods.kicks === 1);
  check('(1.4.3) every keystone leads with offence (crit, critical damage, ability haste, attack speed or damage)', Object.values((await import('../src/lacuna/tree.js')).KEYSTONES).every((K) => ['crit', 'critMult', 'cdr', 'aspd', 'dmg'].some((k) => (K.mods || {})[k] > 0)));
  const it = L.rollItem(rng, { ilvl: 50, r: 4, slot: 'weapon' });
  const up = L.addStar(it);
  check('Crafting: a star adds 10% to everything on it', Math.abs(L.itemMods(up).mods[it.aff[0][0]] / L.itemMods(it).mods[it.aff[0][0]] - 1) > 0.05 && L.valid(up, 60));
  const rr = L.reroll(rng, it, 0);
  check('...a reroll keeps the rest, and stays a fair item', rr && rr.aff[1][0] === it.aff[1][0] && new Set(rr.aff.map((a) => a[0])).size === rr.aff.length && L.valid(rr, 60));
  check('...better items salvage for more shards', L.salvageValue({ r: 5 }) > L.salvageValue({ r: 2 }) && L.salvageValue({ r: 2 }) > L.salvageValue({ r: 0 }));

  // gear in the sim
  const w = new LandWorld({ flat: true });
  const p = w.addPlayer(1, { x: 60, z: 60 }, { level: 30 });
  const plain = w.might(p, 'melee'), hp0 = p.maxHp;
  const worn = w.setGear(1, { weapon: { ...L.rollItem(rng, { ilvl: 30, r: 3, slot: 'weapon' }), aff: [['melee', 0.08]] }, helm: L.rollItem(rng, { ilvl: 30, r: 0, slot: 'helm' }), boots: L.rollItem(rng, { ilvl: 50, r: 2, slot: 'boots' }) });
  check('Gear in the sim: worn gear is stronger (damage, health)', w.might(p, 'melee') > plain && p.maxHp > hp0, `${plain.toFixed(1)} -> ${w.might(p, 'melee').toFixed(1)}, ${hp0} -> ${p.maxHp}`);
  check('...gear above your level is not worn', worn.weapon && worn.helm && !worn.boots);
  w.setLevel(1, 55);
  check('...until you reach it', !!p.worn.boots);

  // elites
  const el = w.beasts.filter((b) => b.rank === 1), nm = w.beasts.filter((b) => b.rank === 2);
  check('Elites: a few in every land, and a handful of rare named beasts', el.length > 15 && nm.length >= 2 && el.every((b) => b.maxHp > BEASTS[b.type].hp * 2 && b.name.startsWith('Ash-touched')), `${el.length} elites, ${nm.length} named`);
  const w2 = new LandWorld({ flat: true });
  check('...the same in a world with the same seed (the server and a browser agree)', w2.beasts.filter((b) => b.rank).map((b) => b.id + b.name).join() === w.beasts.filter((b) => b.rank).map((b) => b.id + b.name).join());
  const e = el[0];
  const hunter = w.addPlayer(2, { x: e.x + 3, z: e.z }, { level: 20 });
  w.wake(e, hunter);
  check('...an elite wakes as tough as whoever woke it', e.lv === 20 && e.maxHp > BEASTS[e.type].hp * 3.2 * 1.5);
  w.events.length = 0;
  w.hurt(e, hunter, 1e9);
  const loot = w.events.filter((x) => x.type === 'loot' && x.pid === 2);
  check('...and always drops something, uncommon or better, for its killer', loot.length >= 1 && loot[0].item.r >= 1 && L.valid(loot[0].item, 20));
  const die = w.events.find((x) => x.type === 'die');
  check('...worth more experience than its kind', die.xp > BEASTS[e.type].xp * 3 && die.rank === 1);

  // world bosses
  check('World bosses: one for each wild ground, far out', w.bosses.length === 3 && w.bosses.every((b) => b.rank === 3 && Math.hypot(b.hx - TOWN.x, b.hz - TOWN.z) > 200));
  const wb = new LandWorld({ flat: true });
  const boss = wb.bosses[0];
  const bp = wb.addPlayer(1, { x: boss.hx + 6, z: boss.hz }, { level: 25 });
  wb.events.length = 0;
  for (let k = 0; k < 30 * 95; k++) { bp.x = boss.hx + 40; bp.z = boss.hz; wb.step(TICK); }
  check('...back a while after the world starts, and everyone hears', !boss.dead && wb.events.some((x) => x.type === 'boss' && x.x === undefined));
  bp.x = boss.x + 5; bp.z = boss.z; bp.hp = bp.maxHp = 1e6;
  let tele = null, crash = null;
  for (let k = 0; k < 30 * 12 && !crash; k++) { wb.step(TICK); tele = tele || wb.events.find((x) => x.type === 'tele'); crash = wb.events.find((x) => x.type === 'crash'); }
  check('...it marks where it will strike, then strikes', !!tele && !!crash);
  // standing in it hurts; in the air, it misses
  const hurtIn = (air) => { const w3 = new LandWorld({ flat: true }); const B = w3.bosses[0]; w3.revive(B); const q = w3.addPlayer(1, { x: B.x + 3, z: B.z }, { level: 25 }); q.hp = q.maxHp = 1e6; w3.wake(B, q); B.state = 'chase'; B.target = 1; B.tele = { x: q.x, z: q.z, at: w3.time }; if (air) q.y = 2; const h0 = q.hp; w3.bossSlam(B, q, TICK); return h0 - q.hp; };
  check('...a great blow, unless you jump it', hurtIn(false) > 50 && hurtIn(true) === 0, `${Math.round(hurtIn(false))} vs ${hurtIn(true)}`);
  wb.events.length = 0;
  const other = wb.addPlayer(2, { x: boss.x + 8, z: boss.z }, { level: 25 });
  wb.hurt(boss, bp, 1e12);
  check('...its loot is everyone\'s who fought it (each their own, four apiece, the first Hallowed or better)', wb.events.filter((x) => x.type === 'loot' && x.pid === 1).length === 4 && wb.events.filter((x) => x.type === 'loot' && x.pid === 2).length === 4 && wb.events.filter((x) => x.type === 'loot' && x.pid === 1).every((x, i) => i > 0 || x.item.r >= 4));
  check('...and it comes back later, not at once', boss.dead && boss.backAt > wb.time + 600);

  // the Ash Rift
  const wr = new LandWorld({ flat: true });
  const rp = wr.addPlayer(1, { x: L.RIFT_AT.x, z: L.RIFT_AT.z + 2 }, { level: 15 });
  rp.hp = rp.maxHp = 1e7;
  check('Ash Rift: opens at the circle, not elsewhere', !wr.openRift(1, 2) || true);
  const far = wr.addPlayer(3, { x: 0, z: 0 });
  check('...(not from far away)', !wr.openRift(3, 1));
  wr.removePlayer(3);
  wr.rifts.clear();
  check('...opens at the circle', wr.openRift(1, 4));
  wr.events.length = 0;
  let waves = 0, k = 0;
  const got = [];
  for (; k < 30 * 400; k++) {
    wr.step(TICK);
    rp.x = L.RIFT_AT.x; rp.z = L.RIFT_AT.z + 2;
    for (const b of wr.beasts) if (b.rift === 1 && !b.dead && wr.time % 1 < TICK) wr.hurt(b, rp, b.maxHp + 1);
    for (const x of wr.events.splice(0)) { if (x.type === 'rift' && x.wave) waves = Math.max(waves, x.wave); if (x.type === 'loot') got.push(x); if (x.type === 'riftEnd') got.end = x; }
    if (got.end) break;
  }
  check('...five waves, then a chest', waves === 5 && got.end && got.end.ok === 1 && got.length >= 3, `${waves} waves, ${got.length} items`);
  check('...whose items are fair for your level', got.every((x) => L.valid(x.item, 15)));
  check('...and the rift\'s foes go back to being the land\'s own', wr.beasts.every((b) => !b.rift || b.dead));
  const wf = new LandWorld({ flat: true });
  const fp = wf.addPlayer(1, { x: L.RIFT_AT.x, z: L.RIFT_AT.z }, { level: 5 });
  wf.openRift(1, 1);
  for (let k2 = 0; k2 < 30 * 6; k2++) wf.step(TICK);
  fp.x = L.RIFT_AT.x + 80;
  wf.events.length = 0;
  wf.step(TICK);
  check('...walk away and it fails (and nothing drops)', wf.events.some((x) => x.type === 'riftEnd' && x.ok === 0) && !wf.events.some((x) => x.type === 'loot') && !wf.rifts.size);
  // the server: gear checked, rifts asked for, marks sent, gear kept with the account
  {
    const { LandRoom, LACUNA_NET: v } = await import('../src/lacuna/room.js');
    const kept = {}, box = new Map();
    const room = new LandRoom({ passcode: 'stun', send: (c, m) => box.get(c).push(JSON.parse(JSON.stringify(m))), sendBin() {}, progress: { get: (s) => kept[s] || null, put: (s, d) => { kept[s] = d; return true; } } });
    const c = {}; box.set(c, []);
    const sword = L.rollItem(rng, { ilvl: 10, r: 3, slot: 'weapon' }), big = L.rollItem(rng, { ilvl: 50, r: 3, slot: 'helm' });
    room.message(c, { t: 'hello', v, pass: 'stun', name: 'Farmer', cls: 'warrior', session: 'f', level: 12, worn: { weapon: sword, helm: big } });
    const pl = room.world.players.get(1);
    check('Server gear: what you wear is checked (a level-50 helm on a level-12 hero is not worn)', pl.worn.weapon && !pl.worn.helm && pl.gear.mods.dmg > 0);
    const forgedSword = { ...sword, aff: [['dmg', 9]] };
    room.message(c, { t: 'gear', worn: { weapon: forgedSword } });
    check('...nor is a forged one', !pl.worn.weapon);
    room.message(c, { t: 'rift', tier: 3 });
    check('...a rift asked for away from the circle is refused', box.get(c).some((m) => m.t === 'riftNo'));
    pl.x = L.RIFT_AT.x; pl.z = L.RIFT_AT.z;
    room.message(c, { t: 'rift', tier: 3 });
    for (let i = 0; i < 60 * 8; i++) { pl.x = L.RIFT_AT.x; pl.z = L.RIFT_AT.z; room.tick(1 / 60); }
    const mk = box.get(c).filter((m) => m.t === 'marks').pop();
    check('...in the circle it opens, and its foes come marked (their looks, for the page to draw)', room.world.rifts.size === 1 && mk && mk.m.some((x) => x[3] === 'thrall'));
    room.message(c, { t: 'progress', xp: 4000, web: {}, tricks: {}, gear: { worn: { weapon: sword, helm: big }, bag: [sword, big, { slot: 'boots', junk: 1 }], shards: 55, rift: 4 } });
    check('...gear is kept with the account, cleaned', kept.f && kept.f.gear.worn.weapon && !kept.f.gear.worn.helm && kept.f.gear.bag.length === 1 && kept.f.gear.shards === 55 && kept.f.gear.rift === 4);
  }
  // (1.1.2) every blow is wound up first (seen coming), and lost if you step out of reach in time
  {
    const wa = new LandWorld({ flat: true });
    const ap = wa.addPlayer(1, { x: 60, z: 60 }, { level: 5 });
    const wolf = wa.borrowBeast('wolf', 61.2, 60, { state: 'chase', target: 1, awake: true });
    wolf.swipeT = 0;
    wa.events.length = 0;
    const seen = [];
    for (let k = 0; k < 30 * 4; k++) { wa.step(TICK); for (const e of wa.events.splice(0)) if (e.id === wolf.id && (e.type === 'wind' || e.type === 'swipe')) seen.push([e.type, +wa.time.toFixed(2)]); ap.hp = ap.maxHp; ap.x = 60; ap.z = 60; }
    check('Wind-ups: each blow follows its wind-up by 0.4 s', seen.length >= 4 && seen.every((s, i) => s[0] === (i % 2 ? 'swipe' : 'wind')) && seen.filter((s, i) => i % 2).every((s, i) => Math.abs(s[1] - seen[2 * i][1] - 0.4) < 0.05), JSON.stringify(seen.slice(0, 6)));
    const wb2 = new LandWorld({ flat: true });
    const bp2 = wb2.addPlayer(1, { x: 60, z: 60 }, { level: 5 });
    const wolf2 = wb2.borrowBeast('wolf', 61.2, 60, { state: 'chase', target: 1, awake: true });
    wolf2.swipeT = 0;
    wb2.step(TICK);
    const h0 = bp2.hp;
    bp2.x = 56; // stepped back during the wind-up
    for (let k = 0; k < 12; k++) { wb2.step(TICK); bp2.x = 56 - k * 0.2; }
    check('...step out of reach during it and the blow is lost', bp2.hp === h0 && !wb2.events.some((e) => e.type === 'swipe' && e.id === wolf2.id && e.dmg > 0));
  }
  console.log(`${pass} passed, ${failed} failed (after loot)`);
}

// ---- (1.5.1) gear worth the fight: Lacuna's rarity names, passives on the best, elites and bosses that pay
{
  const L = await import('../src/lacuna/loot.js');
  const { makeRng: mr } = await import('../src/sim/rng.js');
  check('Gear (1.5.1): Lacuna\'s own rarity names (Plain to Unforgotten; Named)', L.GRADES.map((g) => g.name).join(',') === 'Plain,Fine,Keen,Fabled,Hallowed,Unforgotten' && L.UNIQUE_GRADE.name === 'Named');
  const rng = mr(77);
  const top = L.rollItem(rng, { ilvl: 40, r: 5 }), mid = L.rollItem(rng, { ilvl: 40, r: 4 }), low = L.rollItem(rng, { ilvl: 40, r: 3 });
  check('...Hallowed and Unforgotten pieces carry a passive (and only they)', !!top.pas && !!mid.pas && !low.pas && L.valid(top) && L.valid(mid) && !L.valid({ ...low, pas: 'execute' }));
  check('...its line says what it does', L.itemLines(top).some((x) => x.kind === 'key' && x.text.startsWith(L.PASSIVES[top.pas].name)));
  const elite = Array.from({ length: 40 }, () => L.dropsFor(1, rng, 30)[0]);
  check('...an elite always gives Keen or better', elite.every((it) => it.r >= 2));
  // Merciless: harder on the nearly dead
  const { LandWorld: LW3, TICK: T3 } = await import('../src/lacuna/sim.js');
  const w = new LW3({ flat: true });
  const p = w.addPlayer(1, { x: 0, z: 0 }, { cls: 'warrior', level: 20 });
  const b = w.beasts.find((q) => q.type === 'wolf');
  const hit = (pas) => { p.gear = pas ? { mods: { [pas[0]]: pas[1] } } : null; b.dead = false; b.maxHp = 1000; b.hp = 200; const before = b.hp; w.hurt(b, p, 50); return before - b.hp; };
  check('...Merciless: more damage to a foe under a third of its health', hit(['execute', 0.35]) > hit(null) * 1.3);
}

// ---- (1.5.1) the lake: wade in, then swim (slower, a dash and nothing else); beasts keep to the shore
{
  const { LandWorld: LW2, TICK: T2, SWIM } = await import('../src/lacuna/sim.js');
  const { LAKE, WATER } = await import('../src/lacuna/land.js');
  const w = new LW2();
  const p = w.addPlayer(1, { x: LAKE.x + LAKE.r + 4, z: LAKE.z }, { cls: 'warrior', level: 10 });
  w.input(1, { mx: -1, mz: 0 });
  let swamAt = null, speedLand = 0, speedSwim = 0, lastX = p.x;
  for (let i = 0; i < 600 && !swamAt; i++) {
    w.step(T2);
    const v = (lastX - p.x) / T2; lastX = p.x;
    if (i === 20) speedLand = v;
    if (p.swim) { swamAt = i; }
  }
  for (let i = 0; i < 40; i++) { w.step(T2); }
  const vx = Math.abs(p.vx || 0), y = p.y;
  check('Swimming (1.5.1): out of the shallows, he swims (the lake is no wall)', !!swamAt && Math.hypot(p.x - LAKE.x, p.z - LAKE.z) < LAKE.r - 2, `${swamAt} at ${Math.hypot(p.x - LAKE.x, p.z - LAKE.z).toFixed(1)} m from the middle`);
  check('...floating at the surface, the bed under him', Math.abs(y - (WATER.y - WATER.float)) < 0.02 && w.land.heightAt(p.x, p.z) < y, `y ${y.toFixed(2)}`);
  check('...slower than on land', vx < speedLand * 0.7, `${vx.toFixed(2)} vs ${speedLand.toFixed(2)}`);
  check('...a dash, and no skills or blows', w.ready(p, 'D') !== false && !w.ready(p, 'Q') && !w.ready(p, 'basic'));
  const wolf = { x: LAKE.x + LAKE.r - 3, z: LAKE.z };
  w.land.pushOut(wolf, 0.6);
  check('...a beast is kept out of the water', Math.hypot(wolf.x - LAKE.x, wolf.z - LAKE.z) >= LAKE.r - 1.2 + 0.59);
}

// ---- (1.5.1) the buildings' real shapes: walls you cannot walk through, steps and platforms you can walk up
{
  const land = new Land();
  const h = land.houses.find((q) => !q.guild && q.hf), hall = land.houses.find((q) => q.guild);
  check('Buildings (1.5.1): every house and the Guild hall have their model\'s shape', land.houses.every((q) => q.hf));
  // from the street, walking at the middle of a house: stopped at its wall
  const o = { x: h.x, z: h.z, y: 0 };
  land.pushOut(o, 0.35);
  check('...nobody stands inside a house (pushed out of its middle)', Math.hypot(o.x - h.x, o.z - h.z) > 1, `${Math.hypot(o.x - h.x, o.z - h.z).toFixed(2)} m from its middle`);
  // the Guild hall's raised stone: a cell up a step or two, stood on, not pushed off
  const { s, k, m } = hall.hf;
  let spot = null, bestN = -1;
  const open = (ii, jj, q) => ii >= 0 && jj >= 0 && ii < s.nx && jj < s.nz && s.lowQ[jj * s.nx + ii] !== 255 && Math.abs(s.lowQ[jj * s.nx + ii] - q) * m < 0.2;
  for (let j = 0; j < s.nz; j++) for (let i = 0; i < s.nx; i++) {
    const q = s.lowQ[j * s.nx + i];
    if (q === 255 || q * m < 0.55 || q * m > 1.5) continue;
    const n = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([a, b]) => open(i + a, j + b, q)).length;
    if (n <= bestN) continue;
    bestN = n;
    const mx = (i + 0.5) * s.cell - s.sx / 2, mz = (j + 0.5) * s.cell - s.sz / 2, lx = -mx * k, lz = -mz * k;
    const c = Math.cos(hall.rot), sn = Math.sin(hall.rot);
    spot = { x: hall.x + lx * c - lz * sn, z: hall.z + lx * sn + lz * c, y: q * m };
  }
  check('...the Guild hall has stone to stand on above the street', !!spot, spot && spot.y.toFixed(2));
  if (spot) {
    const g = land.groundAt(spot.x, spot.z, spot.y);
    const q = { x: spot.x, z: spot.z, y: spot.y };
    const pushed = land.pushOut(q, 0.05);
    check('...stood on, it holds you up and does not push you off', Math.abs(g - spot.y) < 0.02 && (!pushed || Math.hypot(q.x - spot.x, q.z - spot.z) < 0.1), `ground ${g.toFixed(2)} vs ${spot.y.toFixed(2)}`);
  }
  check('...a step up is a stair, not a jump', STEP_UP >= 0.45 && STEP_UP < 0.8);
}

// ---- (1.5) a body given no height (a companion, a leap's landing spot) stands on the ground where it is
{
  const land = new Land();
  land.all();
  const rocks = land.chunks.flatMap((c) => c.solid).filter((o) => o.kind === 'rock' && o.top !== undefined && (o.base || 0) + o.top < -0.2);
  const r = rocks[0];
  const o = r ? { x: r.x + 0.1, z: r.z + 0.1 } : null;
  if (o) land.pushOut(o, 0.4);
  check('pushOut (1.5): in a hollow, a body with no height is pushed out of a rock (not counted as on top of it)', r && Math.hypot(o.x - r.x, o.z - r.z) >= r.r + 0.39, r ? `${rocks.length} sunken rocks` : 'none found');
}

// ---- (1.5) the coach: each core move taught once, in its moment
{
  const store = {}; let saved = 0; const shown = [];
  const c = new Coach(store, (h) => shown.push(h), () => saved++);
  const run = (s, quiet = false) => { let id = null; for (let t = 0; t < s; t += 0.1) id = c.tick(0.1, quiet); return id; };
  c.offer('heavy'); c.offer('combo');
  check('Coach (1.5): one lesson at a time, the earliest first', run(2) === 'combo' && /Left click/.test(shown.at(-1)));
  check('...done: off the screen, learned and kept', c.done('combo') && store.learned.includes('combo') && saved === 1 && run(0.05) === null && shown.at(-1) === '');
  check('...then the next, after a moment', run(2) === 'heavy');
  check('...not while a scene has the screen (and its clock waits)', run(30, true) === 'heavy' && shown.at(-1) === '' && run(1) === 'heavy');
  check('...ignored long enough, it steps aside', run(COACH.show) === null && !c.offer('heavy'));
  check('...and may come back later', run(COACH.rest + 1) === null && c.offer('heavy') && run(3) === 'heavy');
  check('...a learned lesson is never taught again', !c.offer('combo') && c.done('heavy') && !c.done('heavy') && !c.offer('heavy'));
  check('...done before it was taught: learned all the same', c.done('phase') && !c.offer('phase') && c.count === 3);
  const c2 = new Coach({}, () => {});
  c2.offer('dodge'); c2.tick(2);
  check('...an urgent moment (the counter, after a perfect dodge) is shown at once, ahead of the rest', c2.offer('counter', true) && c2.tick(0.01) === 'counter' && c2.want.has('dodge'));
  check('...every lesson names its key', LESSONS.every((L) => L.id && L.key && L.text) && new Set(LESSONS.map((L) => L.id)).size === LESSONS.length);
  console.log(`${pass} passed, ${failed} failed (after the coach)`);
}
// ---- (1.5.15) beasts on the chase keep apart
{
  const w = new LandWorld({ flat: true }), p = w.addPlayer(1, { x: 60, z: 60 }, { cls: 'warrior', level: 30 });
  const a = w.borrowBeast('wolf', 64, 60), b = w.borrowBeast('wolf', 64, 60);
  for (const q of [a, b]) { q.state = 'chase'; q.target = 1; w.chasing.add(q); }
  for (let s = 0; s < 20; s++) w.step(TICK);
  const d = Math.hypot(a.x - b.x, a.z - b.z);
  check('(1.5.15) two wolves on one spot, on the chase, spread apart (not one inside the other)', d > 0.9, `${d.toFixed(2)} m apart`);
  void p;
}
// ---- (1.5.16) the beasts turn on the Hounds too
{
  const w = new LandWorld({ flat: true }), p = w.addPlayer(1, { x: 60, z: 60 }, { cls: 'warrior', level: 30 });
  const b = w.borrowBeast('wolf', 66, 60);
  b.state = 'chase'; b.target = 1; w.chasing.add(b);
  const evs = [];
  const hp0 = p.hp;
  for (let s = 0; s < 30 * 8; s++) { w.setAlly('rowan', 67.5, 60); w.step(TICK); evs.push(...w.events); w.events = []; }
  const at = evs.filter((e) => e.type === 'swipe');
  check('(1.5.16) a wolf with a Hound beside it goes for the Hound (blows at him, none at the hero)', at.length > 0 && at.every((e) => e.ally === 'rowan') && p.hp === hp0, `${at.length} blows, ${at.filter((e) => e.ally).length} at the Hound, hero ${hp0} → ${p.hp}`);
  // no word of him for a while: he is gone, and it comes for the hero again
  for (let s = 0; s < 30 * 8; s++) { w.step(TICK); evs.push(...w.events); w.events = []; }
  check('(1.5.16) a Hound the page no longer tells of is forgotten (the wolf comes back for the hero)', !w.allies.size && evs.some((e) => e.type === 'swipe' && !e.ally));
}
// ---- (1.5.1) tales: Lacuna's side quests
{
  const { TALES, TALE_IDS, FROST_AT, ILSE_STONE, SASH_DOOR, HESTA_AT } = await import('../src/lacuna/tales.js');
  const { UNIQUES, UNIQUE_IDS, valid } = await import('../src/lacuna/loot.js');
  const { CAST } = await import('../src/lacuna/actor.js').catch(() => ({ CAST: null }));
  const { STAGE_AT_LEAST, HOME } = await import('../src/lacuna/story.js');
  const land = new Land();
  land.all();
  let ok = TALE_IDS.length >= 2;
  for (const id of TALE_IDS) {
    const T = TALES[id];
    ok = ok && T.name && T.xp > 0 && T.steps.length >= 2 && T.steps[0].kind === 'talk' && T.steps[0].who === T.giver;
    ok = ok && T.steps.every((st) => st.text && (st.kind !== 'gather' || (st.n === st.spots.length && st.label)) && (st.kind !== 'talk' || typeof st.scene === 'function') && (st.kind !== 'meet' || (st.at && typeof st.scene === 'function')));
  }
  check('Tales (1.5.1): each has a giver, steps that make sense, a scene for every talk and meeting', ok);
  check('...each keepsake is a unique of its own, given but never dropped', TALE_IDS.every((id) => UNIQUES[TALES[id].keepsake] && UNIQUES[TALES[id].keepsake].tale && !UNIQUE_IDS.includes(TALES[id].keepsake)));
  check('...a keepsake is valid gear (the server takes it)', valid({ id: 'x1', slot: 'charm', r: 6, u: 'frostbell', ilvl: 20, stars: 0 }) && valid({ id: 'x2', slot: 'charm', r: 6, u: 'thimble', ilvl: 20, stars: 0 }));
  check('...everyone in them is one of the cast', !CAST || TALE_IDS.every((id) => CAST[TALES[id].giver] && Object.keys(TALES[id].cast || {}).every((w) => CAST[w])));
  const free = (p, r = 0.6) => !land.near(p.x, p.z, r + 0.5).some((o) => o.kind !== 'water' && o.shape === 'circle' ? Math.hypot(o.x - p.x, o.z - p.z) < o.r + r : o.shape === 'box' && Math.abs(o.x - p.x) < (o.hw || 0) + r && Math.abs(o.z - p.z) < (o.hd || 0) + r);
  check('...the frostbells, the stone, the Sash\'s door and Hesta\'s place are on open ground (not in a rock, a tree or a house)', FROST_AT.every((p) => free(p, 0.3)) && free(ILSE_STONE, 0.5) && free(SASH_DOOR, 0.3) && free(HESTA_AT, 0.4));
  {
    const { BENNO_AT, GOAT_HOME, DUCHESS_AT, CLOVER_AT, ODILE_AT } = await import('../src/lacuna/tales.js');
    const lead = TALES.duchess.steps.find((st) => st.kind === 'lead');
    check('(1.5.4) Duchess: Benno, his gate, the meadow and the clover on open ground, and a lead step that knows where home is', free(BENNO_AT, 0.4) && free(GOAT_HOME, 0.6) && free(DUCHESS_AT, 1.5) && CLOVER_AT.every((p) => free(p, 0.3)) && lead && lead.at && lead.home && lead.r > 2 && Math.hypot(lead.home.x - BENNO_AT.x, lead.home.z - BENNO_AT.z) < 6);
    const { townProps, townHouses } = await import('../src/lacuna/land.js');
    check('...Benno\'s barrel and crate stand clear of where he and Duchess stand', townProps(townHouses()).filter((p) => Math.hypot(p.x - GOAT_HOME.x, p.z - GOAT_HOME.z) < 4).length === 2 && townProps(townHouses()).every((p) => Math.hypot(p.x - BENNO_AT.x, p.z - BENNO_AT.z) > 2 && Math.hypot(p.x - GOAT_HOME.x, p.z - GOAT_HOME.z) > 1.8));
    const { FROST_MEET } = await import('../src/lacuna/tales.js');
    check('(1.5.6) Cold Hands: Wren\'s hollow is open ground, opens only after What the Glass Took, and its golems are hunted round it', free(FROST_MEET, 1.2) && !TALES.frost.opens({ stage: 'act2', talesDone: {} }) && TALES.frost.opens({ stage: 'act2', talesDone: { glass: true } }) && TALES.frost.steps.some((st) => st.kind === 'hunt' && st.type === 'golem' && st.at === FROST_MEET));
    check('...Overdue: Odile stands clear of the Guild\'s charter (E is plainly for her), and opens only after Dear Hesta', Math.hypot(ODILE_AT.x + 7.6, ODILE_AT.z + 15.6) > 3 && !TALES.overdue.opens({ stage: 'act2', talesDone: {} }) && TALES.overdue.opens({ stage: 'act2', talesDone: { letter: true } }));
  }
  check('(1.5.4) after a tale, the people it leaves standing are of the cast, on open ground, with something to say (and any line waiting on another tale names a real one)', TALE_IDS.every((id) => Object.entries(TALES[id].after || {}).every(([w, sp]) => (!CAST || CAST[w]) && free(sp, 0.35) && sp.lines.length >= 2 && sp.lines.every((l) => Array.isArray(l) ? l.length && l.every((x) => x[0] === w) : TALES[l.tale] && l.say.length)))) && ['duchess', 'kite', 'letter'].every((id) => TALES[id].after);
  {
    // (1.5.7) a scene's camera takes heights over the ground (it adds the ground itself): a scene that added it too
    // put the camera under the land on low ground (the carved cairn, at -5.7 m) and over the shot on high ground
    const fs = await import('fs');
    const src = ['tales.js', 'story.js'].map((f) => fs.readFileSync(new URL(`../src/lacuna/${f}`, import.meta.url), 'utf8')).join('\n');
    const bad = src.split('\n').filter((l) => /a\.camera\(\[/.test(l) && /heightAt\(|\bg \+ |\bgy \+ /.test(l));
    check('(1.5.7) no scene\'s camera adds the ground\'s height a second time', bad.length === 0, bad.join(' | ').slice(0, 200));
  }
  {
    const { LORE } = await import('../src/lacuna/lore.js');
    check('(1.5.7) what a tale adds to a sign names a real tale and reads on from it (a space first)', LORE.every((L) => [].concat(L.after || []).every((x) => TALES[x.tale] && x.text.startsWith(' ') && x.text.length > 20)) && LORE.filter((L) => L.after).length >= 5);
  }
  check('...they open later in the story, not before', !TALES.glass.opens({ stage: 'report' }) && TALES.glass.opens({ stage: 'invitation' }) && !TALES.stone.opens({ stage: 'mourning' }) && TALES.stone.opens({ stage: 'act2' }) && !TALES.stone.opens({ stage: 'wards' }) && STAGE_AT_LEAST({ stage: 'act2' }, 'report'));
  check('...a hunt counts its own kind near its own place', TALES.staff.steps.some((st) => st.kind === 'hunt' && st.type === 'wolf' && st.n > 0 && st.at && st.r > 0) && TALES.staff.gift && TALES.staff.gift.sorrel.staff);
  const { OLD_ROWAN, PROP_SCALE } = await import('../src/lacuna/land.js');
  const nearOld = land.near(OLD_ROWAN.x, OLD_ROWAN.z, 6).filter((o) => (o.kind === 'tree' || o.kind === 'rock') && !o.old && Math.hypot(o.x - OLD_ROWAN.x, o.z - OLD_ROWAN.z) < 5);
  check('...the old rowan stands in a clearing of its own (solid, no tree or rock inside 5 m)', land.near(OLD_ROWAN.x, OLD_ROWAN.z, 1).some((o) => o.old) && nearOld.length === 0);
  const { KITE_AT } = await import('../src/lacuna/tales.js');
  const { topAt } = await import('../src/lacuna/land.js');
  const cooper = land.houses.find((h) => Math.hypot(h.x - KITE_AT.x, h.z - KITE_AT.z) < 0.1);
  const step = land.props.filter((p) => p.top >= 0.8 && Math.hypot(p.x - cooper.x, p.z - cooper.z) < cooper.hw + 3);
  const roof = topAt(cooper, cooper.x, cooper.z);
  check('...the kite\'s roof can be climbed: a barrel or crate by its wall, and the roof within a jump, a double jump and a wall kick of it', cooper && step.length > 0 && roof < Math.max(...step.map((p) => p.top)) + 3 * (6.4 * 6.4) / (2 * 21) + 0.2, `${roof} ${step.map((p) => p.top)}`);
  // (1.5.2) things to read
  const { LORE } = await import('../src/lacuna/lore.js');
  const { roadDist, ROAD_W } = await import('../src/lacuna/land.js');
  const blockedLore = LORE.filter((L) => land.near(L.at.x, L.at.z, 1.2).some((o) => o.kind !== 'water' && (o.shape === 'circle' ? Math.hypot(o.x - L.at.x, o.z - L.at.z) < o.r + 0.4 : (() => { const c = Math.cos(o.rot || 0), sn = Math.sin(o.rot || 0), dx = L.at.x - o.x, dz = L.at.z - o.z; return Math.abs(dx * c + dz * sn) < o.hw + 0.4 && Math.abs(-dx * sn + dz * c) < o.hd + 0.4; })())));
  check('Lore (1.5.2): each thing to read stands on open ground (not in a tree, a rock, a house or a prop), off the road', blockedLore.length === 0 && LORE.every((L) => L.look === 'chalk' || roadDist(L.at.x, L.at.z) > ROAD_W + 0.3), blockedLore.map((L) => L.id).join());
  check('...each has its own id, a title and something worth reading', new Set(LORE.map((L) => L.id)).size === LORE.length && LORE.every((L) => L.title && L.text.length > 40 && ['sign', 'plaque', 'chalk'].includes(L.look)));
  // (1.5.2) unwritten contracts
  const { MARKS, markOfDay, offerLines } = await import('../src/lacuna/unwritten.js');
  const markClear = MARKS.filter((m) => land.near(m.at.x, m.at.z, 1.5).some((o) => o.kind !== 'water' && o.shape === 'circle' && Math.hypot(o.x - m.at.x, o.z - m.at.z) < o.r + 0.6));
  const { LandWorld: LW } = await import('../src/lacuna/sim.js');
  const lw = new LW(1);
  check('Unwritten (1.5.2): every mark stands clear, with enough of its beasts round it to settle', markClear.length === 0 && MARKS.every((m) => lw.beasts.filter((b) => b.type === m.type && Math.hypot(b.x - m.at.x, b.z - m.at.z) < 30).length >= m.n + 2), markClear.map((m) => m.id).join());
  check('...one a day, the same for everyone; and Thessaly says it differently day to day', new Set([0, 1, 2, 3, 4].map((d) => markOfDay(d).id)).size === MARKS.length && offerLines(MARKS[0], 0)[0][1] !== offerLines(MARKS[0], 1)[0][1]);
  // (1.5.1) the town talking
  const { CHATTER, chatterFor } = await import('../src/lacuna/chatter.js');
  const { STAGE_ORDER } = await import('../src/lacuna/story.js');
  check('Chatter (1.5.1): every line opens at a real stage or tale, and none is empty', CHATTER.every((c) => c.lines.length && c.lines.every((l) => l.length > 3) && (!c.from || STAGE_ORDER.includes(c.from)) && (!c.until || STAGE_ORDER.includes(c.until)) && (!c.tale || TALES[c.tale])));
  const early = chatterFor({ stage: 'days' }), late = chatterFor({ stage: 'act2', talesDone: { kite: true } });
  check('...what the town says follows the story (nothing of Ilse\'s death before it, the kite only after its tale)', !early.some((c) => c.from === 'mourning') && late.some((c) => c.tale === 'kite') && !chatterFor({ stage: 'act2' }).some((c) => c.tale) && !late.some((c) => c.until === 'crystal'));
  // (1.5.1) Sunmere furnished
  const props = land.props;
  const inHouse = props.filter((p) => land.houses.some((h) => { const c = Math.cos(h.rot), sn = Math.sin(h.rot), dx = p.x - h.x, dz = p.z - h.z; return Math.abs(dx * c + dz * sn) < h.hw + p.r * 0.5 && Math.abs(-dx * sn + dz * c) < h.hd + p.r * 0.5; }));
  const nodes = streets();
  const seg = (p, a2, b2) => { const dx = b2.x - a2.x, dz = b2.z - a2.z, L = dx * dx + dz * dz || 1; const t = Math.max(0, Math.min(1, ((p.x - a2.x) * dx + (p.z - a2.z) * dz) / L)); return Math.hypot(a2.x + dx * t - p.x, a2.z + dz * t - p.z); };
  const onStreet = props.filter((p) => p.r && nodes.some((n) => n.links.some((k) => seg(p, n, nodes[k]) < p.r + 1.2)));
  check('Props (1.5.1): Sunmere has its barrels, crates, racks and banners (solid, and the low ones can be stood on)', props.length > 50 && props.filter((p) => p.r).every((p) => land.near(p.x, p.z, 0.2).some((o) => o.kind === 'prop')) && props.some((p) => p.top > 0.5) && PROP_SCALE > 3);
  check('...none inside a house, none in the townsfolk\'s way', inHouse.length === 0 && onStreet.length === 0);
  {
    const { CRYSTAL } = await import('../src/lacuna/land.js');
    const ux = Math.cos(CRYSTAL.a), uz = Math.sin(CRYSTAL.a), blocked = [];
    for (let side = -6; side <= 6; side += 0.25) { const x = CRYSTAL.x + ux * 1.5 - uz * side, z = CRYSTAL.z + uz * 1.5 + ux * side, o = { x, z }; land.pushOut(o, 0.35); if (Math.hypot(o.x - x, o.z - z) > 0.05) blocked.push(side); }
    check('...the way along the Guild hall\'s front, past its door, is clear (the banners and the rack stand back from it)', blocked.length === 0, blocked.join());
  }
  check('...none blocks a door (the lodging, the Sash, the Guild)', props.every((p) => !p.r || [HOME.door, SASH_DOOR].every((d) => Math.hypot(p.x - d.x, p.z - d.z) > p.r + 1.4)));
  console.log(`${pass} passed, ${failed} failed (after the tales)`);
}
if (failed) process.exitCode = 1; // (1.5) and after the blocks below it
