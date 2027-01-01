// (2.103.0) Mounts (sim/mounts.js): every one as fast as every other, off at once to fight, never in a boss's room, never a danger to a save.    node test/mounts.test.mjs
import { World } from '../src/sim/world.js';
import { realmHero } from '../src/sim/realmhero.js';
import { FRIEND_CMDS } from '../src/net/cmds.js';
import { MOUNTS, MOUNT_IDS, mountsOf, mountOf, mountCount, RIDE } from '../src/sim/mounts.js';
import { REGION_IDS } from '../src/sim/regions.js';
import { regionParts } from '../src/sim/regionlog.js';
import { ENEMIES } from '../src/sim/defs.js';
let pass = 0, fail = 0; const ok = (c, n, x = '') => { if (c) pass++; else { fail++; console.log('FAIL ' + n + '  ' + x); } };
const DT = 1 / 60, has = { quests: { somebodyshog: { s: 'done' } } };
function hero(over = {}, map = 'greenwood', cls = 'warrior', spec = 'bulwark') {
  const m = realmHero({ cls, spec, level: 100, gear: 'typical', story: true, seed: 1 }), sv = m.save || m; const w = new World({ seed: 2, mode: 'explore', cls, save: { ...sv, bossKills: {}, ...over, quests: { ...sv.quests, somebodyshog: undefined, ...(over.quests || {}) } } });
  w.loadMap(map); w.enemies.length = 0; w.camps = []; w.step(DT); w.events.length = 0; return w;
}
const run = (w, secs) => { for (let i = 0; i < secs * 60; i++) w.step(DT); }, said = (w, t) => w.events.filter((e) => e.type === t);
const pace = (w, secs = 1) => { const p = w.player, x = p.x, z = p.z; w.command({ type: 'move', x: p.x + 200, z: p.z }); run(w, secs); return Math.hypot(p.x - x, p.z - z) / secs; };

{ const w = hero(); w.command({ type: 'mount' }); run(w, 0.1); ok(!w.player.mnt && said(w, 'mountNo')[0]?.why === 'none', 'without one, Y says how to come by one'); ok(mountOf(w.player) === null, 'none is owned'); }
{ const w = hero(has), p = w.player; ok(mountOf(p) === 'hog', 'the quest gives Turnip'); const foot = pace(w, 0.5); w.command({ type: 'stop' }); w.command({ type: 'mount' }); run(w, 0.2); ok(p.mnt?.s === 'up', 'called'); const x = p.x; w.command({ type: 'move', x: p.x + 50, z: p.z }); run(w, RIDE.come - 0.2); ok(p.x - x > 1, 'they walk on while it runs in beside them (2.104.0: they stood and waited for it)', p.x - x); run(w, 0.1); const x2 = p.x; run(w, 0.6); ok(p.mnt?.s === 'up' && Math.abs(p.x - x2) < 0.05, 'nobody slides about while they climb on', p.x - x2); run(w, RIDE.up); ok(p.mnt?.s === 'on', 'on');
  const x0 = p.x; w.command({ type: 'move', x: p.x + 200, z: p.z }); run(w, 0.4); const ride = (p.x - x0) / 0.4; ok(ride / foot > 1.45 && ride / foot < 1.75, 'it is about as much faster as the table says', `${foot.toFixed(1)} -> ${ride.toFixed(1)}`);
  w.command({ type: 'cast', sure: true, slot: 'e', x: p.x + 5, z: p.z }); w.step(DT); ok(p.mnt && p.mnt.gal > w.time && said(w, 'mount').some((e) => e.k === 'gallop'), 'E is a gallop'); const g = p.mnt.galAt; w.command({ type: 'cast', sure: true, slot: 'e', x: p.x + 5, z: p.z }); w.step(DT); ok(p.mnt && p.mnt.galAt === g, 'and not again until it is ready');
  w.command({ type: 'mount' }); run(w, RIDE.down + 0.1); ok(!p.mnt, 'Y again: off'); }
for (const slot of ['q', 'z', 'x']) { const a = hero(has), b = hero(has); a.command({ type: 'mount' }); run(a, 2); run(b, 2); a.events.length = b.events.length = 0; const cast = (w) => { w.command({ type: 'cast', sure: true, slot, x: w.player.x + 3, z: w.player.z }); let n = 0; for (; n < 90; n++) { w.step(DT); if (w.events.some((e) => e.type === 'cast' || e.type === 'castStart' || e.type === 'swing')) break; } return n; }; const na = cast(a), nb = cast(b); ok(!a.player.mnt && na === nb, `${slot} from the saddle: off, and not a moment later than on foot`, `${na} and ${nb} steps`); }
{ const w = hero(has), p = w.player; w.command({ type: 'mount' }); run(w, 2); w.command({ type: 'parry' }); w.step(DT); ok(!p.mnt, 'a parry takes them off'); }
{ const w = hero(has), p = w.player; w.command({ type: 'mount' }); run(w, 2); const got = w.hitPlayer(p.stats.maxHp * 0.6, { parryable: false }); w.step(DT); ok(!p.mnt, 'a hard blow throws them', `${got} ${p.hp}/${p.stats.maxHp}`); w.events.length = 0; w.command({ type: 'mount' }); w.step(DT); ok(!p.mnt && said(w, 'mountNo')[0]?.why === 'fight', 'and none is called in a fight'); }
for (const map of ['frozencourt', 'cradle']) { const w = hero(has, map); w.command({ type: 'mount' }); run(w, 0.2); ok(!w.player.mnt, `not in ${map}`); }
{ const w = hero(has), p = w.player; w.command({ type: 'mount' }); run(w, 2); ok(p.mnt, 'riding'); w.loadMap('frozencourt'); run(w, 0.2); ok(!p.mnt, 'it does not follow into a boss\'s room'); }
{ const all = { bossKills: Object.fromEntries(MOUNT_IDS.map((i) => MOUNTS[i].boss).filter(Boolean).map((b) => [b, 5])), ...has }, speeds = [];
  for (const id of MOUNT_IDS) { const w = hero(all), p = w.player; ok(mountsOf(p).length === MOUNT_IDS.length, 'all of them won'); w.command({ type: 'mount', pick: id }); w.step(DT); ok(mountOf(p) === id, `${id} is chosen`); w.command({ type: 'mount' }); run(w, 2); speeds.push(pace(w, 0.4).toFixed(2)); const S = w.toSave ? w.toSave() : w.saveData ? w.saveData() : null; if (S) ok((S.mountId || (S.player && S.player.mountId)) === id && !JSON.stringify(S).includes('"mnt"'), `${id} is remembered, and nothing else of it`); }
  ok(new Set(speeds).size === 1, 'every mount is as fast as every other', speeds.join(' ')); }
{ const w = hero({ ...has, bossKills: { boss: 4 } }), p = w.player; ok(mountCount(p, 'wolf') === '4 of 5' && !mountsOf(p).includes('wolf'), 'four of five is not five'); p.mountId = 'dawnwolf'; ok(mountOf(p) === 'hog', 'one that is not theirs is never ridden'); w.command({ type: 'mount', pick: 'dawnwolf' }); w.step(DT); ok(mountOf(p) === 'hog', 'nor chosen'); }
for (const bad of [undefined, null, 'nonsense', 7, {}]) { const w = hero({ ...has, mountId: bad }); ok(mountOf(w.player) === 'hog', 'an old or a broken save loads', String(bad)); }
for (const id of MOUNT_IDS) if (MOUNTS[id].boss) ok(ENEMIES[MOUNTS[id].boss]?.boss && MOUNTS[id].how.includes(ENEMIES[MOUNTS[id].boss].name), `${id}: its boss is a boss, by its own name`, MOUNTS[id].how);
for (const r of REGION_IDS) ok(!regionParts(r).signs.includes('hog') && !regionParts(r).quests.includes('somebodyshog'), 'a finished region stays finished', r);
ok(FRIEND_CMDS.has('mount'), 'online heroes may ride');
console.log(`mounts: ${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
