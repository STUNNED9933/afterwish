// (1.86) How many players one server world holds: N players spread as real ones would be (a third in Haven, the rest
// out on the land alone or in pairs, walking and fighting), stepped for a minute of game time. Prints the step time
// (average, 99th percentile, worst) and what is sent each second. Run: node tools/perf/serverbench.mjs 24 40 56
import { performance } from 'node:perf_hooks';
import { ServerWorld } from '../../src/net/shards.js';
import { NET_VERSION } from '../../src/net/sync.js';
import { geared } from '../../test/balance.mjs';

const LAND = ['greenwood', 'ridge', 'fen', 'frost', 'hollow', 'dunes', 'keep', 'storm'];
const CLS = ['warrior', 'archer', 'mage', 'rogue'];

function bench(n, secs = 60) {
  let bytes = 0;
  let ema = 0; // (2.20.2) the average step, as server.mjs keeps it: the world sends updates less often when it is high (ADAPT=0: as before)
  const sw = new ServerWorld({ send: (c, m) => { bytes += JSON.stringify(m).length; }, passcode: 'bench', name: 'Bench', seed: 11, maxPlayers: 1000, havenMax: 16, stepMs: () => (process.env.ADAPT === '0' ? 0 : process.env.AS_IF_MS ? Number(process.env.AS_IF_MS) : ema) }); // (AS_IF_MS: as if every step took that long, to see what the slower rates save)
  const conns = [];
  for (let i = 0; i < n; i++) {
    const c = { i };
    sw.message(c, { t: 'hello', v: NET_VERSION, pass: 'bench', name: 'P' + i, cls: CLS[i % 4], save: geared(CLS[i % 4], 40 + (i % 50), 3), gold: 100, tickets: 3 });
    conns.push(c);
  }
  const pid = (c) => [...sw.players.values()].find((p) => p.conn === c);
  // two in three go out on the land (one in four of those with a friend)
  for (let i = 0; i < n; i++) {
    if (i % 3 === 0) continue;
    const pl = pid(conns[i]);
    if (!pl) continue;
    const w = pl.copy.world, h = w.heroByPid(pl.pid), p = h === w.cur ? w.player : h.player;
    for (const m of LAND) if (!p.visited.includes(m)) p.visited.push(m);
    sw.message(conns[i], { t: 'cmd', cmd: { type: 'travel', to: LAND[Math.floor(i / 2) % LAND.length] } });
  }
  for (let k = 0; k < 120; k++) sw.tick(); // (settle)
  const times = [];
  bytes = 0;
  const ticks = Math.round(secs * 60);
  for (let k = 0; k < ticks; k++) {
    if (k % 30 === 0) {
      // everyone walks somewhere, and fights what is near
      for (let i = 0; i < n; i++) {
        const a = (k / 30 + i) * 1.7;
        sw.message(conns[i], { t: 'cmd', cmd: { type: i % 2 ? 'attackMove' : 'move', x: Math.cos(a) * 12, z: Math.sin(a) * 12 } });
      }
    }
    const t0 = performance.now();
    sw.tick();
    const took = performance.now() - t0;
    ema = ema * 0.98 + took * 0.02;
    times.push(took);
  }
  times.sort((a, b) => a - b);
  const avg = times.reduce((a, b) => a + b, 0) / times.length;
  return { players: sw.size, copies: sw.copies.size, avgMs: +avg.toFixed(2), p99Ms: +times[Math.floor(times.length * 0.99)].toFixed(2), worstMs: +times[times.length - 1].toFixed(1), updates: sw.updatesNow, sentKBs: Math.round(bytes / secs / 1024) };
}

const sizes = process.argv.slice(2).map(Number).filter((x) => x > 0);
// (2.20.1) SECS: seconds of game time for each size (60; the server's own measurement after an update uses 20)
for (const n of sizes.length ? sizes : [24, 40, 56]) console.log(JSON.stringify(bench(n, Number(process.env.SECS) || 60)));
