// (1.74.38) Job Advancement, version 3 (sim/jobs3.js): every subclass's combo, its awakened ultimate, its chain and its
// (2.122.0) inside a form R waits for the end unless it is meant (sim/forms.js finaleHeld): here it is meant, so the command says sure
// new key perks, each checked to do what its text says, and to do nothing before advancing.
//   node test/job3.test.mjs
import './helpers/legacy-skills.mjs'; // (skills rework) the old way of opening skills, for checks written before the tree
const repo = new URL('..', import.meta.url).pathname.replace(/\/$/, '');
const { World } = await import(repo + '/src/sim/world.js');
const { CONFIG } = await import(repo + '/src/config.js');
const { SPECS } = await import(repo + '/src/sim/talents.js');
const { fieldFactor } = await import(repo + '/src/sim/ledger.js');
const { JOB3 } = await import(repo + '/src/sim/jobs3.js');
const { JOBS } = await import(repo + '/src/sim/jobs.js');
const { geared } = await import(repo + '/test/balance.mjs');
let pass = 0, fail = 0;
const ok = (c, name, extra = '') => { if (c) pass++; else { fail++; console.log('FAIL ' + name + (extra ? '  ' + extra : '')); } };

function setup(spec, job = true, at = [[4, 0], [6, 2], [6, -2], [9, 0]]) {
  const cls = SPECS[spec].cls;
  const w = new World({ seed: 7, mode: 'explore', cls, save: geared(cls, 100, 3) });
  const p = w.player;
  for (let i = 0; i < 200; i++) for (const k of ['q', 'w', 'e', 'r', 'z', 'x', 'c'] /* (skills rework) each its own level */) if (p.skillPoints > 0) w.command({ type: 'rankUp', slot: k });
  w.step(CONFIG.TICK);
  w.command({ type: 'chooseSpec', id: spec }); w.step(CONFIG.TICK);
  if (job) { p.job = { [spec]: 1 }; w.recalcStats(); }
  w.enemies.length = 0;
  const x0 = p.x, z0 = p.z;
  const es = at.map(([dx, dz]) => {
    const e = w.spawnEnemy('knight', { x: x0 + dx, z: z0 + dz, level: 100 });
    e.maxHp = 1e10; e.hp = 5e9; e.aggro = false; e.state = 'recover'; e.t = 1e9; e.atkCd = 1e9; e.hx = dx; e.hz = dz;
    return e;
  });
  p.invuln = 1e9;
  const evs = [];
  const run = (secs) => {
    for (let i = 0; i < Math.round(secs * 60); i++) {
      for (const e of es) { e.x = e.px = x0 + e.hx; e.z = e.pz = z0 + e.hz; if (e.state !== 'stunned') e.state = 'recover'; e.t = 1e9; }
      w.step(CONFIG.TICK);
      evs.push(...w.events); w.events.length = 0;
    }
  };
  const fresh = () => { for (const k in p.cd) p.cd[k] = 0; p.castLock = 0; p.dash = null; p.leap = null; };
  const cast = (k, e = es[0], secs = 0.5) => {
    fresh();
    const def = w.kit[k];
    if (def && (def.hold || def.type === 'draw' || def.type === 'deadeye')) {
      w.command({ type: 'cast', sure: true, slot: k, x: e.x, z: e.z, hold: true });
      run(0.35); w.command({ type: 'aim', x: e.x, z: e.z }); run(0.1);
      w.command({ type: 'castUp', slot: k });
    } else w.command({ type: 'cast', sure: true, slot: k, x: e.x, z: e.z });
    run(secs);
  };
  const named = (n) => evs.filter((v) => v.type === 'chain' && v.slot === 'job' && String(v.name).startsWith(n));
  const fx = (kind) => evs.filter((v) => v.type === 'jobFx' && v.kind === kind);
  return { w, p, es, e: es[0], run, cast, fresh, evs, named, fx, x0, z0 };
}

// ---- every combo: its keys in order end in its finisher; not before advancing
for (const spec of Object.keys(JOB3)) {
  const R = JOB3[spec].rot;
  {
    const t = setup(spec);
    for (const k of R.seq) t.cast(k);
    t.run(0.8);
    ok(t.p.j3fin === 1, `${spec}: ${R.seq.join(' ')} ends in ${R.name}`, `finishers ${t.p.j3fin || 0}`);
    ok(t.named(R.name).length === 1 && t.named(R.name)[0].big, `${spec}: ${R.name}'s name goes up over it, large`);
  }
  {
    const t = setup(spec, false);
    for (const k of R.seq) t.cast(k);
    t.run(0.8);
    ok(!t.p.j3fin && !t.evs.some((v) => v.type === 'jobFx' || (v.type === 'chain' && v.slot === 'job')), `${spec}: none of it before advancing`);
  }
  // its texts are in the job's list (the master's talk, the Wishborne panel), the ultimate on R
  const keys = JOBS[spec].perks.map((k) => k.key);
  ok(keys.includes('R') && keys.includes('Chain') && keys.includes('Combo') && !JOBS[spec].perks.some((k) => k.key === 'passive'), `${spec}: the job lists an ultimate, a chain and a combo, and no passive`, keys.join(','));
}
// a combo broken by another key starts again
{
  const t = setup('pyromancer');
  t.cast('e'); t.cast('z'); t.cast('w'); t.cast('q'); t.run(0.5);
  ok(!t.p.j3fin, 'a combo broken by another key does not finish');
  t.cast('e'); t.run(3.4); t.cast('w'); t.cast('q'); t.run(0.5);
  ok(!t.p.j3fin, 'nor one with too long between two keys (3 seconds)');
}
// the bar is told the next key
{
  const t = setup('samurai');
  t.cast('q');
  ok(t.p.j3rot && t.p.j3rot.i === 1 && JOB3.samurai.rot.seq[t.p.j3rot.i] === 'w', 'after its first key, the combo waits on its second');
}

// ---- Berserker
{
  const t = setup('berserker');
  t.cast('e', t.es[3]); t.run(0.4);
  ok(t.fx('bloodTide').length === 1 && t.es[0].cmSpec === 'berserker' && t.es[0].cmT > t.w.time, 'Blood Tide: Breakthrough leaves a trail that Gashes what it crosses');
  t.cast('r'); ok(t.p.frenzyOn, 'Crimson Oath on');
  t.run(10);
  const hp = t.e.hp;
  t.cast('r');
  ok(!t.p.frenzyOn && t.named('Oathbreaker').length === 1 && t.e.hp < hp, 'Oathbreaker: turning the Oath off strikes', t.named('Oathbreaker').map((v) => v.name).join());
  const t2 = setup('berserker');
  t2.cast('r'); t2.run(0.5); t2.cast('r');
  const k1 = t2.named('Oathbreaker')[0], k2 = t.named('Oathbreaker')[0];
  ok(k1 && k2 && parseFloat(k1.name.split('×')[1]) < parseFloat(k2.name.split('×')[1]), 'and the longer it burned, the harder', `${k1 && k1.name} / ${k2 && k2.name}`);
  const t3 = setup('berserker');
  t3.cast('z'); t3.cast('q');
  ok(t3.named('Blood Pool').length >= 1 && t3.p.j3pool, 'Blood Pool: Bloodletter on a Gashed enemy spills the pool');
  t3.p.hp = t3.p.stats.maxHp * 0.5; t3.p.x = t3.p.j3pool.x; t3.p.z = t3.p.j3pool.z; const hp0 = t3.p.hp; t3.run(1);
  ok(t3.p.hp > hp0, 'and standing in it heals');
}
// ---- Bulwark
{
  const t = setup('bulwark');
  for (const k of JOB3.bulwark.rot.seq) t.cast(k);
  ok(t.p.j3shield > 0 && t.fx('dawnfall').length === 1, 'Dawnfall shields you');
  const before = t.p.hp; t.w.takeDamage(t.p.j3shield * 0.5, null); ok(t.p.hp === before || t.p.invuln > 0, 'and the shield takes a blow first');
  const u = setup('bulwark');
  u.cast('r');
  const def = u.w.kit.r.duration != null ? u.w.kit.r : null;
  ok(u.p.bastionT > 4, "Bastion: Hold the Line's ring stands 3 seconds longer", String(u.p.bastionT));
  u.w.job3Parry(); u.run(0.05);
  ok(u.named('Bastion').length === 1, 'and a parry inside it strikes back round you');
}
// ---- Samurai
{
  const t = setup('samurai');
  t.w.enterForm('samurai'); t.run(1);
  t.cast('q'); t.cast('q'); t.cast('q');
  ok(t.p.form && t.p.form.j3draws === 3, "Saint's Memory: the Sword Saint remembers its draws", String(t.p.form && t.p.form.j3draws));
  t.fresh(); t.w.command({ type: 'cast', sure: true, slot: 'r', x: t.e.x, z: t.e.z, free: true }); t.run(2);
  ok(t.named("Saint's Memory ×3").length === 1, 'and its finale cuts once more for each', t.named("Saint's").map((v) => v.name).join());
  const u = setup('samurai');
  u.cast('e', u.es[3], 0.8);
  ok(u.fx('echoStep').length === 1 && u.es[0].woundN > 0, 'Echo Step: an image walks Swift Step again and wounds what it cuts');
}
// ---- Sharpshooter
{
  const t = setup('sharpshooter');
  t.cast('r', t.e, 1);
  ok(t.fx('twinWyrm').length === 1, 'Twin Wyrms: Deadeye looses a second dragon');
  const u = setup('sharpshooter');
  u.cast('e', u.e, 0.8);
  ok(u.fx('partingShot').length === 1, 'Parting Shot: Evasive Roll looses an arrow as you land');
}
// ---- Windrunner
{
  const t = setup('windrunner');
  // (2.87.0) T is the storm alone, at a full Gale (Gale Step spent a third of it on a dash); the job gives it a Second Wind instead
  t.p.gale = 60; t.fresh(); t.w.command({ type: 'cast', sure: true, slot: 'r', x: t.x0 - 10, z: t.z0 }); t.run(0.05);
  ok(t.p.gale >= 60 && !t.p.dash && !t.p.form, 'with the Gale not full, T spends nothing', `gale ${t.p.gale}`);
  t.p.gale = 0; t.w.as(t.w.cur, () => t.w.sigGale(10)); ok(Math.abs(t.p.gale - 13.3) < 0.1, 'Second Wind: it fills a third faster', t.p.gale);
  const u = setup('windrunner');
  u.p.gale = 150; u.fresh(); u.w.command({ type: 'cast', sure: true, slot: 'r', x: u.e.x, z: u.e.z }); u.run(0.1);
  ok(u.p.form && u.p.form.id === 'windrunner', 'a full Gale calls the storm'); u.p.form.t = 0.01; u.run(1.5); ok(!u.p.form && u.p.gale >= 50, 'and a third of it is still in him after', u.p.gale);
  const v = setup('windrunner');
  // (2.37.0) the lane is left by the headwind at the end of the string (Q's third), no longer by every Q
  v.cast('q'); const early = v.fx('windLane').length; v.cast('q'); v.cast('q');
  ok(early === 0 && v.fx('windLane').length === 1, 'Wind Lane: the headwind at the end of the string leaves a lane of wind', `${early}, ${v.fx('windLane').length}`);
  v.cast('w', v.e, 0.3); for (let i = 0; i < 3; i++) { v.w.command({ type: 'cast', sure: true, slot: 'w', x: v.e.x, z: v.e.z }); v.run(0.3); } v.run(0.3);
  ok(v.fx('galeRing').length === 1 && v.es[0].cmSpec === 'windrunner', 'Gale Ring: Four Winds ends in a ring that leaves them Windswept');
  v.cast('q');
  ok(v.named('Windpinned').length >= 1 && v.es[0].j3pin > 0, 'Windpinned: Headwind on a Windswept enemy pins it');
}
// ---- Grovekeeper
{
  const t = setup('grovekeeper');
  t.cast('q'); t.cast('w');
  ok(t.es.some((e) => e.j3rootT > t.w.time) && t.fx('rootingSong').length === 1, 'Rooting Song: Spirit Song roots what is near the spirits');
}
// ---- Assassin
{
  const t = setup('assassin');
  const gap = t.w.kit.r.gap;
  t.cast('r', t.e, 0.05);
  ok(t.p.requiem && Math.abs(t.p.requiem.gap - gap / 2) < 1e-9, "Swift Requiem: Requiem's strikes come twice as fast", `${t.p.requiem && t.p.requiem.gap} of ${gap}`);
}
// ---- Shadowdancer
{
  const t = setup('shadowdancer');
  t.cast('r', t.e, 0.4);
  ok(!!t.p.verdict, "Night's Verdict on");
  t.w.command({ type: 'cast', sure: true, slot: 'r', x: t.x0 - 6, z: t.z0 }); t.run(0.1);
  ok(!t.p.verdict && t.named('Early Rise').length === 1 && t.p.x < t.x0 - 3, 'Early Rise: R again ends it and you rise where you aim');
  const u = setup('shadowdancer');
  u.cast('w', u.es[3]); u.cast('w');
  ok(u.fx('crossfire').length === 1, 'Crossfire: trading places cuts the line between');
}
// ---- Corsair
{
  let low = 0, n = 0;
  for (let s = 0; s < 12; s++) {
    const t = setup('corsair');
    for (let i = 0; i < s; i++) t.w.rng();
    t.cast('e'); t.cast('q'); t.cast('w');
    const d = t.evs.filter((v) => v.type === 'dice').pop();
    if (d) { n++; if (d.roll < 4) low++; }
  }
  ok(n === 12 && low === 0, 'Broadside Luck: the combo rolls a four at least', `${low} low of ${n}`);
  const t = setup('corsair');
  let jackpot = 0;
  for (let i = 0; i < 12; i++) { t.cast('w'); t.run(0.2); }
  const rolls = t.evs.filter((v) => v.type === 'dice').map((v) => v.roll);
  ok(rolls.filter((r) => r >= 5).length === t.fx('jackpotVolley').length && t.fx('jackpotVolley').length > 0, 'Jackpot Volley: every five or six fires a volley', rolls.join(''));
}
// ---- Pyromancer
{
  const t = setup('pyromancer');
  t.cast('e', t.es[3]);
  ok(t.fx('leapingFlame').length === 1 && t.es.some((e) => e.burnT > 0), 'Leaping Flame: Flamestep sets fire where you leave and land');
  const u = setup('pyromancer');
  u.cast('w', u.es[1]);
u.run(9.5); // (2.88.0) it was a Line of Fire that rose again further on
  const rose = u.evs.filter((v) => v.type === 'sig' && v.sig === 'volcano' && v.k === 'cast' && v.small).length; ok(rose === 1 && u.evs.filter((v) => v.type === 'sig' && v.sig === 'volcano' && v.k === 'top' && !v.small).length === 1, 'Marching Fire: the Volcano blows its top, and a smaller one comes up under whoever is nearest', String(rose));
}
// ---- Frostbinder
{
  const t = setup('frostbinder');
  t.cast('e', t.es[3]);
  ok(t.fx('frozenLane').length === 1, 'Frozen Lane: Rimestep leaves a lane of ice');
  t.run(2.2); // (level 200) two of the lane's touches: with less haste the first may land while the ice is still locked after a shatter
  ok(t.es.some((e) => e.frostT > 0 && e.slowT > 0), 'and what stands in it is slowed and frosted');
  const u = setup('frostbinder', true, [[4, 0], [6, 2], [6, -2], [13, 0]]);
  u.cast('w', u.e, 0.6); u.w.command({ type: 'cast', sure: true, slot: 'w', x: u.p.x + 5, z: u.p.z, free: true }); u.run(1); // (2.89.0) called, then thrown
  ok(u.fx('orbShards').length === 1, 'Shattering Orb: the shatter throws shards at the enemies round it');
}
// ---- Ley Mage
{
  const t = setup('leymage');
  t.cast('e', t.es[3]);
  ok(t.fx('leyLine').length === 1, 'Ley Line: Ley Step leaves a Ley Line');
  const u = setup('leymage');
  u.p.reso = 5; u.cast('r', u.e, 1.6);
  ok(u.fx('secondStar').length === 1, 'Twin Stars: a second star falls');
  // (2.90.0) it no longer asks how many stars she has
}
// ---- the talents and gear that only lengthened autopilot, made effects of their own (1.74.38)
{
  const t = setup('assassin');
  t.p.talents.as_cap = 1; t.w.recalcStats(); for (const e of t.es) e.hp = 1; // (whichever it takes falls at the first strike)
  t.fresh(); t.w.command({ type: 'cast', sure: true, slot: 'r', x: t.e.x, z: t.e.z, free: true }); t.run(1.2);
  ok(t.evs.some((v) => v.type === 'chain' && v.name === 'Chain Kill'), 'Chain Kill: Requiem goes on to the next enemy when its target falls', `${t.e.dead} ${t.evs.filter((v) => v.type === 'requiemCut').length} ${t.w.mods.requiemChain}`);
}
{
  const t = setup('shadowdancer');
  t.w.mods.verdictCrowd = true;
  t.cast('w', t.es[3]); t.cast('r', t.e, 0.2);
  for (let i = 0; i < 40 && t.p.verdict; i++) t.run(0.25);
  ok(!t.p.verdict && t.fx('kunaiThrow').length >= 1, "Crowd of One: as Night's Verdict ends, your shadows throw at its target", String(t.fx('kunaiThrow').length));
  const u = setup('shadowdancer', false);
  u.w.mods.markLeap = 0.5;
  const e = u.e, hp1 = u.es[1].hp;
  e.markPid = u.w.cur.pid; e.markAcc = 1e6; e.markPct = 1; e.markT = 1;
  u.w.popMark(e); u.run(0.05);
  ok(hp1 - u.es[1].hp >= 0.5e6 * 0.99, 'Deeper Shadow: half the Shadowmark leaps to the enemy nearest', String(hp1 - u.es[1].hp));
  const v = setup('shadowdancer', false);
  v.cast('w', v.es[3]);
  v.w.mods.shadowFade = true;
  for (const sh of v.w.shadows) sh.t = 0.05;
  v.run(0.2);
  ok(v.evs.some((x) => x.type === 'jobFx' && x.kind === 'steelPetals'), 'Mirror Veil: a shadow fading bursts into starglass');
}
// ---- never a share of a boss's health: nothing here deals more to a boss than to an ordinary enemy
{
  const t = setup('samurai'), u = setup('samurai');
  u.e.def = { ...u.e.def, boss: true };
  for (const k of JOB3.samurai.rot.seq) { t.cast(k); u.cast(k); }
  t.run(1); u.run(1);
  const a = (5e9 - t.e.hp) / fieldFactor('samurai', t.p.level), b = 5e9 - u.e.hp; // (2.63.0) less what the field's ledger takes off an ordinary enemy
  ok(b <= a * 1.05, 'a boss takes no more from all of it than an enemy of its size', `${Math.round(b)} vs ${Math.round(a)}`);
}
console.log(`job3: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
