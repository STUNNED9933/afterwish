// (1.75) Enlightenment and the X and C skills (sim/enlight.js): what opens them, that they stay through rebirth, and
// that every subclass's X and C does what its text says, C doing more cast "with X".
//   node test/enlight.test.mjs
import './helpers/legacy-skills.mjs'; // (skills rework) the old way of opening skills, for checks written before the tree
import { CONFIG as CONFIG_SW } from '../src/config.js';
CONFIG_SW.NIGHTMARE_ON = true; CONFIG_SW.ENLIGHTEN_ON = true; // (2.5.2) these checks are of Nightmare and Enlightenment themselves, kept behind their switches (off in play: test/goals.test.mjs, test/skilltree.test.mjs)
const repo = new URL('..', import.meta.url).pathname.replace(/\/$/, '');
const { World } = await import(repo + '/src/sim/world.js');
World.prototype.enemyDefence = () => 0; // (level 200) these checks measure each rule's own numbers; Defence has its own (test/level200.test.mjs)
const { CONFIG } = await import(repo + '/src/config.js');
const { SPECS } = await import(repo + '/src/sim/talents.js');
const { ENL_SKILLS, ENLIGHTEN, enlightOf, enlightWhy } = await import(repo + '/src/sim/enlight.js');
const { rebirthSave } = await import(repo + '/src/sim/rebirth.js');
const { DEFAULT_SKILL_KEYS, SKILL_SLOTS, BAR_ROWS } = await import(repo + '/src/ui/skillkeys.js');
const { geared } = await import(repo + '/test/balance.mjs');
let pass = 0, fail = 0;
const ok = (c, name, extra = '') => { if (c) pass++; else { fail++; console.log('FAIL ' + name + (extra ? '  ' + extra : '')); } };

function setup(spec, enlight = 2, at = [[4, 0], [6, 2], [6, -2], [9, 0]]) {
  const cls = SPECS[spec].cls;
  const w = new World({ seed: 7, mode: 'explore', cls, save: Object.assign(geared(cls, 100, 3), { enlight }) });
  const p = w.player;
  w.step(CONFIG.TICK);
  w.command({ type: 'chooseSpec', id: spec }); w.step(CONFIG.TICK);
  w.enemies.length = 0;
  const x0 = p.x, z0 = p.z;
  const es = at.map(([dx, dz]) => { const e = w.spawnEnemy('knight', { x: x0 + dx, z: z0 + dz, level: 100 }); e.maxHp = 1e10; e.hp = 5e9; e.aggro = false; e.state = 'recover'; e.t = 1e9; e.atkCd = 1e9; e.hx = dx; e.hz = dz; return e; });
  p.invuln = 1e9;
  const evs = [];
  const run = (secs) => { for (let i = 0; i < Math.round(secs * 60); i++) { for (const e of es) { e.x = e.px = x0 + e.hx; e.z = e.pz = z0 + e.hz; if (e.state !== 'stunned') e.state = 'recover'; e.t = 1e9; } w.step(CONFIG.TICK); evs.push(...w.events); w.events.length = 0; } };
  const fresh = () => { for (const k in p.cd) p.cd[k] = 0; p.castLock = 0; p.dash = null; p.leap = null; };
  const cast = (k, tx, tz, secs = 0.8) => { fresh(); w.command({ type: 'cast', slot: k, x: tx, z: tz, free: true }); run(secs); };
  const fx = (kind) => evs.filter((v) => v.type === 'enlFx' && v.kind === kind);
  const named = (n) => evs.filter((v) => v.type === 'chain' && String(v.name).startsWith(n));
  const hp = () => es.reduce((a, e) => a + e.hp, 0);
  return { w, p, es, e: es[0], run, fresh, cast, fx, named, hp, evs, x0, z0 };
}

// ---- the keys and the bar
ok(DEFAULT_SKILL_KEYS.en1 === 'x' && DEFAULT_SKILL_KEYS.en2 === 'c' && SKILL_SLOTS.includes('en1') && SKILL_SLOTS.includes('en2'), 'X and C cast the skills of Enlightenment');
ok(BAR_ROWS[2][1] === 'en1' && BAR_ROWS[2][2] === 'en2', 'and stand on the bar where the kept places were');
// ---- what opens them
{
  // (1.91) the Third Job: X and C together, at level 60 with the Warden beaten (X came at 40, C at 70 with the Mycelord)
  const w = new World({ seed: 3, mode: 'explore', cls: 'warrior', save: geared('warrior', 59, 3) });
  w.step(CONFIG.TICK); w.command({ type: 'chooseSpec', id: 'berserker' }); w.step(CONFIG.TICK);
  const p = w.player;
  ok(!!w.kit.en1 && !!w.kit.en2 && !w.abilityUnlocked('en1') && !w.abilityUnlocked('en2'), 'a subclass has its X and C, locked');
  p.bossKills = { boss: 1 }; w.checkEnlighten();
  ok(enlightOf(p) === 0, 'the Warden beaten below level 60 opens nothing');
  p.bossKills = {}; p.level = 60; w.checkEnlighten();
  ok(enlightOf(p) === 0, 'level 60 without the Warden opens nothing');
  p.bossKills.boss = 1; w.events.length = 0; w.checkEnlighten();
  // (1.98) a hero on the job path passes the Third Job's trial too (test/jobtrials.test.mjs): this one came up from 59
  ok(enlightOf(p) === 0 && p.job3 === false && /pass Hush's trial in Lanternrest\.$/.test(enlightWhy(p, 1)) && /level 60 \(done\), beat the Warden \(done\)/.test(enlightWhy(p, 1)), '(1.98) level 60 and the Warden, but not the trial: nothing yet, and the lock says what is left', enlightWhy(p, 1));
  w.takeJob3();
  ok(enlightOf(p) === 2 && w.abilityUnlocked('en1') && w.abilityUnlocked('en2') && w.events.some((v) => v.type === 'enlightened' && v.n === 1 && v.skill === 'Blood Tether') && w.events.some((v) => v.type === 'enlightened' && v.n === 2), 'at 60 with the Warden beaten and the trial passed: both Enlightenments at once, and X and C are open');
  ok(ENLIGHTEN.every((E) => E.level === 60 && E.boss === 'boss'), 'both ask for the same: level 60 and the Warden');
  const save = w.toSave();
  ok(save.enlight === 2, 'it is saved');
  const re = rebirthSave(save, () => null);
  ok(re.enlight === 2, 'and kept through rebirth', String(re.enlight));
  const w2 = new World({ seed: 3, mode: 'explore', cls: 'warrior', save: Object.assign(geared('warrior', 30, 3), { enlight: re.enlight }) }); // (1.91) the subclass is chosen at 30
  w2.step(CONFIG.TICK); w2.command({ type: 'chooseSpec', id: 'bulwark' }); w2.step(CONFIG.TICK);
  ok(w2.abilityUnlocked('en1') && w2.abilityUnlocked('en2'), 'a reborn hero (level 30, no boss beaten in this life) still has X and C, for any subclass');
  const w3 = new World({ seed: 3, mode: 'explore', cls: 'mage', save: Object.assign(geared('mage', 80, 3), { bossKills: { boss2: 1 } }) });
  w3.step(CONFIG.TICK);
  ok(enlightOf(w3.player) === 0, 'never the Second before the First');
}
// ---- every subclass's X and C
const CHAIN = { berserker: 'The tether snaps', bulwark: 'Sunwall tolls', sharpshooter: 'Sky Lance splits', windrunner: 'Eye of Heaven over the road', assassin: 'Shadow Waltz ends on the brand', shadowdancer: 'The puppet steps through', corsair: 'The kraken hurls', leymage: 'The anchor answers', pyromancer: 'Fire Seed erupts', grovekeeper: 'Worldroot draws the seeds', samurai: 'Hundred Blossoms, there and back', frostbinder: 'Mirror Ice shatters' };
for (const spec of Object.keys(ENL_SKILLS)) {
  const X = ENL_SKILLS[spec].en1, C = ENL_SKILLS[spec].en2;
  // X alone, then C alone (each strikes)
  {
    const t = setup(spec);
    const h0 = t.hp();
    t.cast('en1', t.e.x, t.e.z, 1.2);
    ok(t.evs.some((v) => v.type === 'enlFx'), `${spec}: ${X.name} goes off`);
    const u = setup(spec);
    const g0 = u.hp();
    u.cast('en2', u.e.x, u.e.z, 1.5);
    ok(g0 - u.hp() > 0, `${spec}: ${C.name} strikes`);
    void h0;
  }
  // X, then C with X: C's "with X"
  {
    const t = setup(spec, 2, spec === 'grovekeeper' ? [[12, 0], [13, 3], [13, -3], [16, 0]] : undefined);
    const tx = spec === 'grovekeeper' ? t.x0 + 8 : t.e.x, tz = spec === 'grovekeeper' ? t.z0 + 0 : t.e.z;
    if (spec === 'samurai') { t.fresh(); t.w.command({ type: 'cast', slot: 'en1', x: t.e.x, z: t.e.z, free: true }); t.run(0.2); t.w.takeDamage(10, t.e); t.run(0.3); }
    else if (spec === 'frostbinder') { t.cast('en1', t.x0 + 1, t.z0, 0.3); }
    else t.cast('en1', tx, tz, spec === 'sharpshooter' ? 0.5 : 0.4);
    if (spec === 'sharpshooter') { const snare = (t.w.enlZones || []).find((z) => z.kind === 'snare'); if (snare) { snare.x = t.e.x; snare.z = t.e.z; } t.run(0.3); }
    if (spec === 'samurai') ok(t.named('Mirror Stance').length === 1, 'samurai: Mirror Stance turns a blow aside and answers it');
    ok(t.w.enlLinkReady(), `${spec}: after ${X.name}, ${C.name} is lit (its "with X" is ready)`);
    t.cast('en2', spec === 'windrunner' ? t.x0 + 6 : spec === 'grovekeeper' ? t.x0 + 12 : t.e.x, spec === 'grovekeeper' ? t.z0 : t.e.z, 1.6);
    ok(t.named(CHAIN[spec]).length >= 1, `${spec}: ${C.name} with ${X.name}: ${C.withX}`, t.evs.filter((v) => v.type === 'chain').map((v) => v.name).join());
  }
}
// ---- a few of them more closely
{
  const t = setup('leymage');
  t.cast('en1', t.e.x, t.e.z, 0.2);
  const ax = t.p.x;
  t.p.x = t.p.px = t.x0 - 6; t.run(0.1);
  t.w.command({ type: 'cast', slot: 'en1', x: t.e.x, z: t.e.z, free: true }); t.run(0.1);
  ok(Math.abs(t.p.x - ax) < 0.5 && t.fx('anchorBack').length === 1, 'Ley Anchor: X again blinks you back to it, pulsing both places');
}
{
  const t = setup('berserker');
  t.cast('en1', t.e.x, t.e.z, 0.3);
  const tied = t.es.filter((e) => e.enlTether);
  const h1 = t.es[1].hp, h0 = t.e.hp;
  t.w.hitEnemy(t.e, 1e6, { source: 'q' }); t.run(0.05);
  const took = h0 - t.e.hp; // (level 200) what the blow dealt, after the subclass's power
  ok(tied.length === 3 && t.es[1].enlTether && h1 - t.es[1].hp >= 0.2 * took, 'Blood Tether: a blow on one falls a quarter on the others', `${h1 - t.es[1].hp} of ${took}`);
}
{
  const t = setup('assassin');
  t.cast('en1', t.e.x, t.e.z, 0.2);
  const br = t.es.find((e) => e.enlBrand);
  ok(br && br.exposedT > 0, 'Blackbrand: the enemy is Exposed and branded', t.es.map((e) => `${e.id}:${!!e.enlBrand}:${(e.exposedT || 0).toFixed(1)}`).join(' '));
  if (br) t.w.hitEnemy(br, 3e6, { source: 'q' });
  t.run(6.5);
  ok(t.named('Blackbrand bursts').length === 1 && br && !br.enlBrand, 'and when the brand ends what it stored bursts');
}
{
  const t = setup('pyromancer');
  t.cast('en1', t.e.x, t.e.z, 0.2);
  for (let i = 0; i < 3; i++) { t.fresh(); t.w.command({ type: 'cast', slot: 'q', x: t.e.x, z: t.e.z, free: true }); t.run(0.6); }
  ok(t.fx('seedFlare').length >= 1 && t.named('Fire Seed erupts').length === 1, 'Fire Seed: skills on it flare it, the third erupts', `${t.fx('seedFlare').length} flares`);
}
{
  const t = setup('corsair');
  t.cast('en1', t.e.x, t.e.z, 0.4);
  const K = (t.w.enlZones || []).find((z) => z.kind === 'keg');
  ok(!!K, 'Powder Keg: the keg lies where it stopped');
  t.fresh(); t.w.command({ type: 'cast', slot: 'q', x: t.e.x, z: t.e.z, free: true }); t.run(0.6);
  ok(t.named('Powder Keg').length === 1, 'and a Flintlock Shot near it sets it off');
}
{
  const t = setup('shadowdancer');
  t.cast('en1', t.e.x, t.e.z, 0.2);
  t.cast('q', t.e.x, t.e.z, 0.4); t.cast('z', t.e.x, t.e.z, 0.4);
  ok(t.fx('puppetThrow').length === 3 && t.p.enlPuppet && t.p.enlPuppet.n === 2, 'Shadow Puppet throws as it rises, then answers each skill with a kunai', String(t.fx('puppetThrow').length));
}
{
  const t = setup('frostbinder');
  for (const e of t.es) t.w.addFrost(e, 4);
  const u = setup('frostbinder');
  const a0 = t.hp(), b0 = u.hp();
  t.cast('en2', t.e.x, t.e.z, 1); u.cast('en2', u.e.x, u.e.z, 1);
  ok(a0 - t.hp() > (b0 - u.hp()) * 1.2, 'Absolute Cold strikes harder for every Hoarfrost', `${Math.round(a0 - t.hp())} vs ${Math.round(b0 - u.hp())}`);
}
// ---- the Practice Yard opens them for trying
{
  const w = new World({ seed: 3, mode: 'explore', cls: 'rogue', save: geared('rogue', 100, 3) });
  w.step(CONFIG.TICK); w.command({ type: 'chooseSpec', id: 'corsair' }); w.step(CONFIG.TICK);
  ok(!w.abilityUnlocked('en1'), 'without an Enlightenment X is locked');
  w.practice = { god: true };
  ok(w.abilityUnlocked('en1') && w.abilityUnlocked('en2'), 'in the Practice Yard X and C are open to try');
}
console.log(`enlight: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
