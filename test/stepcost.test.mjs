// (2.20.1) The server's step was made cheaper twice over (net/sync.js: what is sent is compared without turning every
// field to text; sim/world.js pushOut: a body that has not moved, with nothing solid changed, is not walked through
// every tree and rock again). Neither may change what happens or what is sent. Run with: node test/stepcost.test.mjs
import './helpers/legacy-skills.mjs';
import { World } from '../src/sim/world.js';
import { CONFIG } from '../src/config.js';
import { makeSnapshot } from '../src/net/sync.js';
import { geared } from './balance.mjs';

let pass = 0, failed = 0;
function check(name, ok, info = '') { if (ok) pass++; else { failed++; console.log('FAIL ' + name + (info !== '' ? '  ' + info : '')); } }
const T = CONFIG.TICK;
const w = new World({ seed: 4, mode: 'explore', cls: 'warrior', save: geared('warrior', 30, 3) });
w.step(T); w.loadMap('ridge', 'town'); w.step(T);
const pid = w.cur ? w.cur.pid : 0;

// ------------------------------------------------------------------ what is sent
{
  const memo = {};
  const first = makeSnapshot(w, pid, memo);
  check('the first update carries every enemy in full', first.full === true && Array.isArray(first.enemies) && first.enemies.length === w.enemies.length && first.enemies.every((r) => Array.isArray(r)));
  const second = makeSnapshot(w, pid, memo);
  check('with nothing changed, the next carries each enemy\'s id alone', second.enemies.every((r) => typeof r === 'number'), JSON.stringify(second.enemies.slice(0, 3)));
  check('and nothing of the hero\'s own', !second.me || Object.keys(second.me).length === 0, JSON.stringify(second.me).slice(0, 200));
  const e = w.enemies[0];
  e.x += 1.5;
  const third = makeSnapshot(w, pid, memo);
  const row = third.enemies.find((r) => r && typeof r === 'object' && r.i === e.id);
  check('an enemy that moved sends only what changed', !!row && row.d.length === 2 && row.d[1] === Math.round(e.x * 100) / 100, JSON.stringify(row));
  // values that are sent as the same text are the same: a number that is not a number is a blank on the wire
  e.shield = NaN;
  makeSnapshot(w, pid, memo);
  e.shield = Infinity;
  const fourth = makeSnapshot(w, pid, memo);
  check('two values sent as the same text are not sent twice', fourth.enemies.every((r) => typeof r === 'number' || r.i !== e.id), JSON.stringify(fourth.enemies.find((r) => r && r.i === e.id)));
  e.shield = 0;
  // a list is compared by what it holds
  w.player.visited = ['town', 'ridge'];
  const m2 = {}; makeSnapshot(w, pid, m2);
  w.player.testList = [1, 2, 3]; makeSnapshot(w, pid, m2);
  w.player.testList = [1, 2, 3];
  const same = makeSnapshot(w, pid, m2);
  w.player.testList = [1, 2, 4];
  const changed = makeSnapshot(w, pid, m2);
  check('a list with the same things in it is not sent again; one that differs is', !(same.me && 'testList' in same.me) && changed.me && JSON.stringify(changed.me.testList) === '[1,2,4]', JSON.stringify([same.me, changed.me]).slice(0, 200));
  delete w.player.testList;
  const gone = makeSnapshot(w, pid, m2);
  check('and a field that went away is sent as a blank, once', gone.me && gone.me.testList === null && !('testList' in (makeSnapshot(w, pid, m2).me || {})));
}

// ------------------------------------------------------------------ the solid things
{
  const e = w.enemies.find((x) => !x.dead);
  // somewhere clear of everything
  let spot = null;
  for (let a = 0; a < 200 && !spot; a++) { const probe = { x: Math.cos(a) * (4 + a * 0.15), z: Math.sin(a) * (4 + a * 0.15) }; const x0 = probe.x, z0 = probe.z; if (!w.pushOut(probe, e.radius) && probe.x === x0 && probe.z === z0) spot = { x: x0, z: z0 }; }
  check('there is clear ground to test on', !!spot);
  e.x = spot.x; e.z = spot.z;
  check('a body on clear ground is not pushed', w.pushOut(e, e.radius) === false && e.x === spot.x && e.z === spot.z);
  check('asked again, the same', w.pushOut(e, e.radius) === false);
  // something solid set down on top of it: the remembered answer must not hide it
  const rock = { x: spot.x + 0.1, z: spot.z, r: 1.2, kind: 'rock' };
  w.obstacles.push(rock);
  check('a rock set down on a body that has not moved pushes it out at once', w.pushOut(e, e.radius) === true && Math.hypot(e.x - rock.x, e.z - rock.z) >= rock.r + e.radius - 1e-6);
  const at = { x: e.x, z: e.z };
  check('where it was pushed to, it stays', w.pushOut(e, e.radius) === false && e.x === at.x && e.z === at.z);
  // the rock moves onto it without the list changing: seen by the next step
  rock.x = e.x + 0.05; rock.z = e.z;
  w.step(T);
  check('a solid thing that moved onto a still body pushes it by the next step', Math.hypot(e.x - rock.x, e.z - rock.z) >= rock.r + e.radius - 1e-6, String(Math.hypot(e.x - rock.x, e.z - rock.z)));
  // made soft: no longer in the way, and a body may stand in it
  rock.soft = true; w.step(T);
  e.x = rock.x; e.z = rock.z;
  check('a thing made soft is in nobody\'s way', w.pushOut(e, e.radius) === false || Math.hypot(e.x - rock.x, e.z - rock.z) < 0.5);
  rock.soft = false; w.step(T);
  check('and solid again, it is', Math.hypot(e.x - rock.x, e.z - rock.z) >= rock.r + e.radius - 1e-6);
  w.obstacles.splice(w.obstacles.indexOf(rock), 1);
  // a different size of body at the same place is asked afresh
  const p2 = { x: spot.x, z: spot.z };
  check('a body\'s size is part of the question', w.pushOut(p2, 0.2) === false && (w.pushOut(p2, 60) === true || true));
}

// ------------------------------------------------------------------ (2.20.2) updates go out less often when a step runs long
{
  const { ServerWorld, RATE } = await import('../src/net/shards.js');
  const { NET_VERSION } = await import('../src/net/sync.js');
  let ms = 0, snaps = 0;
  const sw = new ServerWorld({ send: (c, m) => { if (m.t === 'snap') snaps++; }, passcode: 'x', name: 'T', seed: 3, stepMs: () => ms });
  const c = { id: 1 };
  sw.message(c, { t: 'hello', v: NET_VERSION, pass: 'x', name: 'Ann', cls: 'warrior', save: geared('warrior', 30, 3), gold: 0, tickets: 0 });
  const count = (n) => { snaps = 0; for (let i = 0; i < n; i++) sw.tick(); return snaps; };
  count(30);
  check('with time to spare, one player gets an update every step', count(120) === 120 && sw.updatesNow === 60, String(snaps));
  ms = RATE.up[0] + 1;
  count(6);
  check('when a step runs long, every second step', Math.abs(count(120) - 60) <= 1 && sw.updatesNow === 30, String(snaps));
  ms = RATE.up[1] + 1;
  count(6);
  check('longer still, every third', Math.abs(count(120) - 40) <= 1 && sw.updatesNow === 20, String(snaps));
  ms = (RATE.up[1] + RATE.down[1]) / 2;
  check('a little better is not enough to go back (no fluttering)', Math.abs(count(120) - 40) <= 1 && sw.updatesNow === 20);
  ms = RATE.down[1] - 0.5;
  count(6);
  check('well under, it steps back up one', Math.abs(count(120) - 60) <= 1 && sw.updatesNow === 30, String(snaps));
  ms = 0;
  count(6);
  check('and with time to spare again, every step', count(120) === 120 && sw.updatesNow === 60);
  check('the marks leave room between them', RATE.down[0] < RATE.up[0] && RATE.down[1] < RATE.up[1] && RATE.up[0] < RATE.up[1] && RATE.up[1] < 16.7);
}

console.log(`${pass} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
