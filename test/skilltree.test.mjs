// (skills rework, 14 December 2026) The skill page by job (sim/skilltree.js, docs/design/skill-tree-maple.md).
// Ko Ko: "please look at the skill page of maplestory and follow that, not every point should go to active skills only,
// not every skill slot has to be unlocked"; "only at lv 100 should all skills be unlocked, with 200 being the 5th job".
// He chose MapleStory's skill levels (10 to 30), three points a level, and every hero's points given back once.
import './helpers/jobs.mjs'; // heroes built here have taken the First Job
import { World } from '../src/sim/world.js';
import { CONFIG } from '../src/config.js';
import { SPECS, SPEC_IDS } from '../src/sim/talents.js';
import { CLASS_IDS } from '../src/sim/classes.js';
import { treeFor, treePointsAt, tabPointsAt, TAB_SP, TABS, TAB_LEVEL, TREE_V, GRIT, STAND, STAND_HP } from '../src/sim/skilltree.js';
let pass = 0, fail = 0;
const ok = (c, name, extra = '') => { if (c) pass++; else { fail++; console.log('FAIL ' + name + (extra ? '  ' + extra : '')); } };
const hero = (cls, level, spec, more = {}) => {
  const w = new World({ seed: 5, mode: 'explore', cls, save: { v: 2, level, ...more } });
  if (spec) { w.command({ type: 'chooseSpec', id: spec }); w.step(CONFIG.TICK); }
  return { w, p: w.player };
};
const step = (w, n = 1) => { for (let i = 0; i < n; i++) w.step(CONFIG.TICK); };

// ---- points: three a level from 10 to 149, as MapleStory's
// (14 Dec, 20:06: each job's points its own, as MapleStory's)
ok(tabPointsAt('j1', 9) === 0 && tabPointsAt('j1', 10) === 6 && tabPointsAt('j1', 29) === 120 && tabPointsAt('j1', 60) === 120, 'the 1st Job\'s points: none before 10, six a level to 29, and no more', `${tabPointsAt('j1', 10)} ${tabPointsAt('j1', 29)}`);
// (2.15.0) the 2nd Job's bonus 6 to 9: the subclass's own Z, X and C are learnt on its tab now (one point each)
ok(tabPointsAt('j2', 29) === 0 && tabPointsAt('j2', 30) === 13 && tabPointsAt('j2', 59) === 129 && tabPointsAt('j3', 99) === 80 && tabPointsAt('j4', 135) === 72 && tabPointsAt('j4', 200) === 72, 'the 2nd, 3rd and 4th Jobs\' own: each from its own levels');
ok(TABS.map(([, , lv]) => lv).join() === '10,30,60,100,200', 'tabs: a job at 10, 30, 60, 100 and 200');

// ---- every tree: names its own, every skill on a key the hero has, every passive with words; never all of it by 140
for (const cls of CLASS_IDS) {
  const { w } = hero(cls, 1);
  const base = treeFor(cls, null);
  ok(base && base.length >= 9, `tree: the ${cls} has a 1st Job tab`);
  for (const spec of SPEC_IDS.filter((s) => SPECS[s].cls === cls)) {
    const tree = treeFor(cls, spec);
    const ids = tree.map((t) => t.id);
    ok(new Set(ids).size === ids.length, `tree: ${spec}: every entry its own name`);
    for (const [tab] of TABS.slice(0, 4)) {
      const cost = tree.filter((t) => t.tab === tab).reduce((n, t) => n + (t.kind === 'talent' ? (SPECS[spec].talents.find((x) => x.id === t.id) || { max: 0 }).max : t.max) - (t.free || 0), 0);
      const T = TAB_SP[tab], all = tabPointsAt(tab, T.to);
      ok(cost <= all && cost >= all * 0.8, `tree: ${spec}: its ${tab} tab can be filled with that job's own points by level ${T.to}, and it takes most of them`, `${cost} of ${all}`);
    }
    for (const [tab] of TABS.slice(0, 4)) {
      const inTab = tree.filter((t) => t.tab === tab);
      ok(inTab.some((t) => t.kind === 'active') && inTab.some((t) => t.kind !== 'active'), `tree: ${spec}: the ${tab} tab has skills and passives both (not every point to an active)`);
    }
    for (const t of tree.filter((x) => x.kind === 'passive')) {
      const m = {}; t.apply(m, 1);
      ok(typeof t.desc(1) === 'string' && Object.values(m).every(Number.isFinite), `tree: ${t.id} says what it does, and does it`);
    }
    void w;
  }
}

// ---- a new hero: Q, W's partner and E at level 1, everything else locked until a point learns it
{
  const { w, p } = hero('rogue', 1);
  ok(w.tree() && w.treePoints() === 0, 'a level 1 rogue is on the tree, with no points yet');
  ok(w.abilityUnlocked('q') && w.abilityUnlocked('e') && !w.abilityUnlocked('r') && !w.abilityUnlocked('x'), 'the first skills have keys; the ultimate waits', ['q', 'w', 'e', 'r', 'x', 'c'].map((k) => k + (w.abilityUnlocked(k) ? '+' : '-')).join(' '));
  p.level = 10; w.recalcStats();
  ok(w.tabPoints('j1') === 6 && p.skillPoints === 6, 'level 10: six points for the 1st Job, on the page', `${w.treePoints()}`);
  w.command({ type: 'talent', id: 'rogue_r' }); step(w);
  ok(w.treeLevel(treeFor('rogue', null).find((t) => t.id === 'rogue_r')) === 1 && w.abilityUnlocked('r') && w.tabPoints('j1') === 5, 'a point learns the ultimate at level 1, and it has a key');
  const r1 = p.ranks.r;
  w.command({ type: 'talent', id: 'rogue_r' }); step(w);
  ok(p.ranks.r > r1 && w.tabPoints('j1') === 4, 'one press, one level (not all the way to the top)', `${r1} -> ${p.ranks.r}`);
  w.command({ type: 'talent', id: 'rg_mastery' }); step(w);
  ok(p.talents.rg_mastery === 1 && w.tabPoints('j1') === 3, 'a passive takes a point like any skill');
  for (let i = 0; i < 3; i++) w.command({ type: 'talent', id: 'rg_mastery' }); w.step(CONFIG.TICK);
  w.command({ type: 'talent', id: 'rogue_c' }); step(w);
  ok(!(p.sk.rogue_c > 0), 'no points: nothing learnt');
}

// ---- the tabs open by job: the 2nd with the subclass, the 3rd at 60, the 4th at 100
{
  const { w, p } = hero('rogue', 40, 'shadowdancer');
  const tree = w.tree();
  const t = (id) => tree.find((x) => x.id === id);
  ok(!w.treeBlock(t('shadowdancer_q1')), 'level 40 Shadowdancer: the 2nd Job tab is open');
  ok(/3rd Job/.test(w.treeBlock(t('shadowdancer_q2'))) && /4th Job/.test(w.treeBlock(t('shadowdancer_q3'))), 'and the 3rd and 4th are not', w.treeBlock(t('shadowdancer_q2')));
  w.command({ type: 'talent', id: 'shadowdancer_q1' }); step(w);
  ok(w.kit.q.name === 'Starglass Kunai I' && w.kit.q.treeId === 'shadowdancer_q1', 'a point in Starglass Kunai I puts it on Q', w.kit.q.name);
  p.level = 100; w.recalcStats();
  w.command({ type: 'talent', id: 'shadowdancer_q2' }); step(w);
  ok(w.kit.q.name === 'Starglass Kunai II' && w.kit.q.pierce === 2, 'II: the next job\'s Kunai, flying on through', `${w.kit.q.name} ${w.kit.q.pierce}`);
  w.command({ type: 'talent', id: 'shadowdancer_q3' }); step(w);
  ok(w.kit.q.name === 'Starglass Kunai III' && w.kit.q.pierce === 3 && w.kit.q.mark === 0.1, 'III: through two, and Marking', `${w.kit.q.name} ${w.kit.q.pierce} ${w.kit.q.mark}`);
}

// ---- spending everything: by level 100 a hero has 273 points, and auto-assign spends all of them
{
  const { w, p } = hero('rogue', 100, 'shadowdancer', { enlight: 2 });
  w.command({ type: 'autoTalents' }); step(w);
  ok(w.treePoints() === 0 || ['j1', 'j2', 'j3', 'j4'].every((t) => w.tabPoints(t) === 0 || w.tree().filter((x) => x.tab === t).every((x) => w.treeBlock(x))), 'auto-assign spends every job\'s points (what is left has nowhere to go)', `${w.skillSpent()} spent, ${w.treePoints()} left`);
  const spentAt100 = w.skillSpent();
  ok(w.kit.q.name === 'Starglass Kunai III' && ['q', 'w', 'e', 'r', 'z', 'x', 'c', 'b1', 'b2', 'b3'].every((k) => w.abilityUnlocked(k)), 'level 100: every skill is open', ['q', 'w', 'e', 'r', 'z', 'x', 'c', 'b1', 'b2', 'b3'].filter((k) => !w.abilityUnlocked(k)).join());
  const again = new World({ seed: 1, mode: 'explore', cls: 'rogue', save: JSON.parse(JSON.stringify(w.toSave())) });
  ok(again.skillSpent() === spentAt100 && again.kit.q.name === 'Starglass Kunai III' && !again.player.treeRefund, 'saved with the character, and not given back a second time');
}

// ---- the one free reset: a hero from before the tree gets every point back, once
{
  const save = { v: 2, level: 80, spec: 'berserker', talents: { bz_haste: 5, p1: 5 }, ranks: { q: 5, w: 4 }, rankV: 3 };
  const w = new World({ seed: 2, mode: 'explore', cls: 'warrior', save });
  const p = w.player;
  ok(p.spec === 'berserker' && p.treeV === TREE_V && p.treeRefund === true && w.skillSpent() === 0 && w.treePoints() === ['j1', 'j2', 'j3', 'j4'].reduce((n, t) => n + tabPointsAt(t, 80, w.tabCost(t)), 0), 'an old hero keeps the subclass, and every point comes back to spend again', `${w.skillSpent()} ${w.treePoints()}`);
  const again = new World({ seed: 2, mode: 'explore', cls: 'warrior', save: JSON.parse(JSON.stringify(w.toSave())) });
  ok(again.player.treeV === TREE_V, 'the reset is marked in the save, so it happens once');
  const fresh = new World({ seed: 2, mode: 'explore', cls: 'warrior', save: { v: 2, level: 1 } });
  ok(!fresh.player.treeRefund, 'a new hero is told of no reset');
}

// ---- the 5th Job (level 200): one skill, given with the job, every enemy on the map, once every six minutes
{
  const { FIFTH, FIFTH_CD } = await import('../src/sim/fifth.js');
  ok(SPEC_IDS.every((id) => FIFTH[id] && treeFor(SPECS[id].cls, id).some((t) => t.tab === 'j5' && t.slot === 'fifth')), 'every subclass has a 5th Job skill, on its tab');
  ok(new Set(SPEC_IDS.map((id) => FIFTH[id].name)).size === SPEC_IDS.length, 'each its own name');
  const a = hero('rogue', 199, 'shadowdancer', { enlight: 2 });
  ok(!a.w.abilityUnlocked('fifth'), 'level 199: not yet');
  const { w, p } = hero('rogue', 200, 'shadowdancer', { enlight: 2 });
  ok(w.abilityUnlocked('fifth') && w.kit.fifth.name === FIFTH.shadowdancer.name && w.skillSpent() === 0, 'level 200: given with the job, no point spent on it');
  ok(w.abilityCooldown('fifth') === FIFTH_CD && FIFTH_CD === 360, 'its cooldown is six minutes, and nothing shortens it', `${w.abilityCooldown('fifth')}`);
  w.map.safe = false;
  const far = [[4, 0], [70, 0], [-60, 50]].map(([dx, dz]) => { const e = w.spawnEnemy('grunt', { level: 200 }); e.x = e.px = p.x + dx; e.z = e.pz = p.z + dz; e.maxHp = e.hp = 1e15; e.state = 'recover'; e.t = 1e9; return e; });
  for (const e of w.enemies) if (!far.includes(e)) e.dead = true;
  w.command({ type: 'cast', sure: true, slot: 'fifth', x: p.x + 3, z: p.z });
  const evs = [];
  for (let i = 0; i < 180; i++) { w.step(CONFIG.TICK); evs.push(...w.events); w.events.length = 0; }
  ok(far.every((e) => e.hp < 1e15), 'it reaches every enemy on the map, however far', far.map((e) => Math.round(1e15 - e.hp)).join(' '));
  ok(evs.filter((e) => e.type === 'fifthWave').length === FIFTH.shadowdancer.waves && evs.some((e) => e.type === 'fifthCall'), 'it comes in its waves, each one seen');
  ok(far.every((e) => e.vulnT > 0), "the Shadowdancer's Marks every one");
  ok(p.cd.fifth > 350, 'and then it waits its six minutes', `${p.cd.fifth}`);
}

// ---- (14 Dec, 20:06) a hero from the first skill page (one pool): kept if it fits each job's own, else that job's back
{
  const fits = new World({ seed: 1, mode: 'explore', cls: 'rogue', save: { v: 2, level: 40, treeV: 1, job1: true, sk: { rogue_r: 3 } } });
  ok(fits.player.treeV === TREE_V && fits.player.sk.rogue_r === 3 && !fits.player.treeRefund, 'spent within each job\'s own points: kept as it was');
  const over = new World({ seed: 1, mode: 'explore', cls: 'rogue', save: { v: 2, level: 12, treeV: 1, job1: true, sk: { rogue_z: 20, rogue_x: 20 } } });
  ok(over.player.treeV === TREE_V && over.player.sk.rogue_x !== 20 && over.player.treeRefund === 'jobs' && over.tabPoints('j1') === 0 && over.tabSpent('j1') === tabPointsAt('j1', 12), 'spent past a job\'s own: given back and spent again by job (Auto Assign), and the page says so', JSON.stringify(over.player.sk));
}

// ---- the tabs' levels are what the design says
ok(TAB_LEVEL.j1 === 10 && TAB_LEVEL.j5 === 200, 'the 1st Job at 10, the 5th at 200');

// (2.5.1) Ko Ko: "must have 0 points left after leveling all skills": every subclass, every tab, exactly enough
{
  const bad = [];
  for (const spec of SPEC_IDS) {
    const cls = SPECS[spec].cls;
    const w = new World({ seed: 5, mode: 'explore', cls, save: { level: 140, spec, treeV: TREE_V, enlight: 2 } }); // (X and C wait on the Enlightenments)
    w.treeAuto();
    for (const t of ['j1', 'j2', 'j3', 'j4']) {
      const full = w.tree().filter((x) => x.tab === t && !x.gate).every((x) => w.treeLevel(x) >= w.treeMax(x));
      if (w.tabPoints(t) !== 0 || !full) bad.push(`${spec} ${t}: ${w.tabPoints(t)} left, full ${full}`);
    }
  }
  ok(!bad.length, 'every subclass, every job: all skills at their top and 0 points left', bad.join('; '));
}

// (2.5.2) Enlightenment gone: X and C learnt with points like the rest; Mastery Books raise a top and bring its points
{
  const { CONFIG } = await import('../src/config.js');
  const w = new World({ seed: 6, mode: 'explore', cls: 'archer', save: { level: 140, spec: 'sharpshooter', treeV: TREE_V } });
  w.treeAuto();
  const x = w.tree().find((t) => t.slot === 'en1'), c = w.tree().find((t) => t.slot === 'en2');
  ok(!CONFIG.ENLIGHTEN_ON && w.treeLevel(x) === w.treeMax(x) && w.treeLevel(c) === w.treeMax(c) && w.abilityUnlocked('en1') && w.abilityUnlocked('en2'), 'no Enlightenment: X and C learnt with points to their top, and on the bar');
  const q3 = w.tree().find((t) => t.id === 'sharpshooter_q3');
  const before = w.treeMax(q3), dmg0 = w.kit.q.dmg(w.player.stats, 5);
  w.player.gold = 1e6;
  w.buyBook('sharpshooter_q3');
  ok(w.treeMax(q3) === before + CONFIG.MASTERY_BOOK.levels && w.tabPoints('j4') === CONFIG.MASTERY_BOOK.levels && w.player.gold === 1e6 - CONFIG.MASTERY_BOOK.price.j4, 'a Mastery Book: the top 10 higher, 10 points to spend on it, its price paid');
  w.treeAuto();
  const dmg1 = w.kit.q.dmg(w.player.stats, 5);
  ok(w.tabPoints('j4') === 0 && Math.abs(dmg1 / dmg0 - (1 + CONFIG.MASTERY_BOOK.step * CONFIG.MASTERY_BOOK.levels)) < 0.01, 'spent: 0 points left again, and the skill 15% harder', (dmg1 / dmg0).toFixed(3));
  const again = new World({ seed: 6, mode: 'explore', cls: 'archer', save: JSON.parse(JSON.stringify(w.toSave())) });
  ok(again.player.books.sharpshooter_q3 === 1 && again.treeMax(again.tree().find((t) => t.id === 'sharpshooter_q3')) === before + 10, 'kept in the save');
  w.buyBook('sharpshooter_q3');
  ok(w.player.gold === 1e6 - CONFIG.MASTERY_BOOK.price.j4, 'one of each: a second is not sold');
  const low = new World({ seed: 6, mode: 'explore', cls: 'archer', save: { level: 80, spec: 'sharpshooter', treeV: TREE_V, gold: 1e6 } });
  low.buyBook('sharpshooter_q3');
  ok(!low.player.books.sharpshooter_q3, 'not before its job (the 4th Job\'s from 100)');
}

{ // (2.111.2) five paths stay on their feet once in a while, from the 4th Job
  for (const s of Object.keys(STAND)) {
    const at = (level) => new World({ seed: 6, mode: 'explore', cls: SPECS[s].cls, save: { level, spec: s, treeV: TREE_V } }), w = at(110), p = w.player, blow = () => { p.hp = p.stats.maxHp * 0.5; p.standAt2 = 0; w.takeDamage(p.stats.maxHp * 2, null, true); };
    blow(); ok(!p.dead && Math.abs(p.hp / p.stats.maxHp - STAND_HP) < 0.01 && w.events.some((e) => e.type === 'lastBreath'), `${s}: ${STAND[s][0]}, once`, `${p.dead} ${p.hp / p.stats.maxHp}`);
    blow(); ok(p.dead, `${s}: and not twice running`);
    const y = at(90); y.player.hp = 1; y.takeDamage(y.player.stats.maxHp * 2, null, true); ok(y.player.dead, `${s}: nor before the 4th Job`);
  }
}
{ // (2.110.1) four paths take less from every blow, from the 2nd Job, for no point
  for (const s of Object.keys(GRIT)) {
    const at = (level, spec) => new World({ seed: 6, mode: 'explore', cls: SPECS[s].cls, save: { level, spec, treeV: TREE_V } }), w = at(40, s), t = w.tree().find((x) => x.id === `${s}_grit`), none = at(20, null);
    ok(t && w.treeLevel(t) === 1 && Math.abs(w.mods.dmgTaken - GRIT[s][1]) < 0.06 && w.mods.dmgTaken >= GRIT[s][1], `${s}: ${GRIT[s][0]} comes with the job`, String(w.mods.dmgTaken));
    ok(!none.tree().some((x) => x.id === `${s}_grit`) && none.mods.dmgTaken < (SPECS[s].cls === 'rogue' ? 0.27 : 0.06) /* (2.111.3) a Rogue slips part of every blow before her 2nd Job */, `${s}: and not before it`);
  }
}

console.log(`skill tree: ${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
