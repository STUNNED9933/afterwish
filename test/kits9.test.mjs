// (2.13.2) Kits 9: the remaining skills, class by class (the Warrior's: test/juggle.test.mjs). The Rogue: Flying
// Dagger's mark, Fan of Knives ripped back, Last Rites' chain, and the job upgrades of Pickpocket and Shadow Swap.
import './helpers/atnothing.mjs';
import './helpers/legacy-skills.mjs';
import { World } from '../src/sim/world.js';
import { CONFIG } from '../src/config.js';
import { ROGUE_UP, RIP } from '../src/sim/roguekit.js';
import { SPARK, FRAG, MAGE_UP } from '../src/sim/magekit.js';
let pass = 0, fail = 0;
const ok = (c, name, extra = '') => { if (c) pass++; else { fail++; console.log('FAIL ' + name + (extra ? '  ' + extra : '')); } };
const steps = (w, n) => { for (let i = 0; i < n; i++) { w.step(CONFIG.TICK); w.events.length = 0; } };
const hero = (cls, level = 20, spec = null) => {
  const w = new World({ seed: 4, mode: 'explore', cls }), p = w.player;
  p.job1 = true; p.level = level; if (spec) p.spec = spec; w.recalcMods(); w.recalcStats();
  w.loadMap('greenwood');
  w.command({ type: 'autoTalents' }); steps(w, 1); p.stats.cdReset = 0;
  const live = w.enemies.filter((e) => !e.dead);
  for (const o of live) { o.x = p.x + 80; o.z = p.z + 80; o.atkCd = 99; o.hp = o.maxHp = 1e9; o.state = 'idle'; o.speed = 0; o.shield = o.maxShield = 0; }
  w.obstacles = [];
  return { w, p, live };
};
const seen = (w, pred) => { const out = []; const em = w.emit.bind(w); w.emit = (t, d) => { if (pred(t, d)) out.push(d); return em(t, d); }; return out; };

// ---- the Rogue
{
  const { w, p, live } = hero('rogue'); const a = live[0]; a.x = p.x + 3; a.z = p.z; p.stats.crit = 0;
  const crits = seen(w, (t, d) => t === 'damage' && d.who === 'enemy' && d.crit);
  p.cd.z = 0; w.command({ type: 'cast', sure: true, slot: 'z', x: a.x, z: a.z, free: true }); steps(w, 20);
  ok(a.daggerMarkT > w.time, 'Flying Dagger marks what it strikes');
  p.cd.q = 0; p.castLock = 0; w.command({ type: 'cast', sure: true, slot: 'q', x: a.x, z: a.z }); steps(w, 20);
  ok(crits.length === 1 && !(a.daggerMarkT > w.time), "...and the next Q on it is a sure crit (the mark spent)", `${crits.length}`);
}
{
  const { w, p, live } = hero('rogue'); const [a, b] = live; a.x = p.x + 3; a.z = p.z; b.x = p.x - 3.5; b.z = p.z;
  p.cd.w = 0; w.command({ type: 'cast', sure: true, slot: 'w', x: p.x, z: p.z }); steps(w, 5);
  const da = Math.hypot(a.x - p.x, a.z - p.z), ha = a.hp;
  ok(a.knifeT > w.time && b.knifeT > w.time && p.sigRe && p.sigRe.rip, 'Fan of Knives: the knives stay in what they hit');
  w.command({ type: 'cast', sure: true, slot: 'w', x: p.x, z: p.z }); steps(w, 2);
  ok(a.hp < ha && Math.hypot(a.x - p.x, a.z - p.z) < da - 0.3 && !(a.knifeT > w.time), 'press again: ripped back, struck again and dragged in', `${(da - Math.hypot(a.x - p.x, a.z - p.z)).toFixed(2)}`);
  ok(p.cd.w > 1, 'the rip is part of the same cast (its cooldown runs on)', `${p.cd.w}`);
}
{
  const { w, p, live } = hero('rogue'); const a = live[0]; a.x = p.x + 5; a.z = p.z; a.hp = 1; a.maxHp = 1e9;
  // (2.15.0) a kill leaps her on by herself to the next (sim test/lastrites.test.mjs); its wait is no longer given back
  p.cd.r = 0; p.castLock = 0; w.command({ type: 'cast', sure: true, slot: 'r', x: a.x, z: a.z }); steps(w, 40);
  ok(a.dead && p.cd.r > 0, 'Last Rites: a kill, and the wait runs (the chain is its reward now)', `${a.dead} ${p.cd.r}`);
}
// the Rogue's job upgrades
{
  const { w, p } = hero('rogue', 40, 'corsair' /* (2.68.0) the Shadowdancer's R is her own (sim/rkeys.js) */);
  ok(w.evoOn('x', 'sleight') && w.evoOn('c', 'back') && !w.evoOn('x', 'shatter'), "the 2nd Job: Sleight of Hand, Swap Back");
  const h = hero('rogue', 70, 'corsair');
  ok(h.w.evoOn('x', 'shatter') && h.w.evoOn('c', 'mark'), 'the 3rd Job: Shatter, Shadow Mark');
}
{
  // Sleight of Hand and Shatter: a stolen blow thrown
  const { w, p, live } = hero('rogue', 70, 'corsair'); const [t, mid, near] = live;
  t.x = p.x + 9; t.z = p.z; mid.x = p.x + 4.5; mid.z = p.z + 0.4; near.x = t.x + 1.5; near.z = t.z + 1;
  p.stolen = { slot: 'x', until: w.time + 5, dmg: 1000, name: 'a blow' }; p.sigRe = { slot: 'x', until: w.time + 5, stolen: true };
  const hm = mid.hp, hn = near.hp;
  w.command({ type: 'cast', sure: true, slot: 'x', x: t.x, z: t.z }); steps(w, 2);
  ok(mid.hp < hm, 'Sleight of Hand: the throw cuts what is on its way');
  ok(near.hp < hn, 'Shatter: it bursts round the one it strikes');
}
{
  // Swap Back and Shadow Mark
  const { w, p, live } = hero('rogue', 70, 'assassin' /* (2.83.0) the Corsair has an S of his own */); const a = live[0]; a.x = p.x + 5; a.z = p.z; p.stats.crit = 0;
  const x0 = p.x, z0 = p.z;
  p.cd.c = 0; w.command({ type: 'cast', sure: true, slot: 'c', x: a.x, z: a.z, free: true }); steps(w, 2);
  w.command({ type: 'cast', sure: true, slot: 'c', x: a.x, z: a.z }); steps(w, 2);
  ok(Math.hypot(p.x - x0, p.z - z0) > 3 && a.critMarkN === ROGUE_UP.markN, 'swapped: the enemy marked for sure crits');
  const crits = seen(w, (t, d) => t === 'damage' && d.who === 'enemy' && d.crit);
  w.hitEnemy(a, 10, { source: 'z' }); w.hitEnemy(a, 10, { source: 'z' });
  ok(crits.length === 2 && a.critMarkN === ROGUE_UP.markN - 2, 'Shadow Mark: its next blows are sure crits');
  w.command({ type: 'cast', sure: true, slot: 'c', x: p.x, z: p.z }); steps(w, 2);
  ok(Math.hypot(p.x - x0, p.z - z0) < 1, 'Swap Back: a press takes you home', `${Math.hypot(p.x - x0, p.z - z0).toFixed(2)}`);
}
// ---- the Mage
{
  const { w, p, live } = hero('mage'); const [a, b, c] = live; a.x = p.x + 4; a.z = p.z; b.x = a.x + 1; b.z = a.z + 3; c.x = a.x - 1; c.z = a.z - 3.5;
  const hb = b.hp, hc = c.hp;
  p.cd.z = 0; w.command({ type: 'cast', sure: true, slot: 'z', x: p.x + 10, z: p.z, free: true }); steps(w, 2);
  ok(a.hp < a.maxHp && b.hp < hb && c.hp < hc, 'Spark Lance: a spark leaps from the first it strikes to the two nearest it missed');
}
{
  const { w, p, live } = hero('mage'); const [a, b] = live; a.x = p.x + 8; a.z = p.z; b.x = p.x + 8 + 10; b.z = p.z + 0.3; // b beyond the meteor, on a fragment's way? (fragments go diagonal)
  b.x = a.x + 9 * Math.cos(Math.PI / 4) * 0.8; b.z = a.z + 9 * Math.sin(Math.PI / 4) * 0.8;
  b.x = a.x + 10 * Math.cos(Math.PI / 4); b.z = a.z + 10 * Math.sin(Math.PI / 4); // (beyond the meteor's own reach: only a fragment gets there)
  const hitB = seen(w, (t, d) => t === 'damage' && d.who === 'enemy' && d.id === b.id); // (counted by its blows: an enemy left alone mends)
  p.cd.r = 0; w.command({ type: 'cast', sure: true, slot: 'r', x: a.x, z: a.z }); for (let i = 0; i < 120; i++) w.step(CONFIG.TICK);
  ok(hitB.length >= 1, 'Meteor: a fragment rolls out and strikes beyond where it landed', `${Math.hypot(b.x - a.x, b.z - a.z).toFixed(1)}`);
}
{
  const on = (L, spec) => hero('mage', L, spec).w.jobUpgradesOn().map((u) => u.id).sort().join();
  ok(on(40, 'pyromancer') === 'binding,wildfire' && on(70, 'frostbinder') === 'binding,glyph', "the Mage's job upgrades, in every subclass's element (2.68.0: the Fan's only for her who keeps it)", `${on(40, 'pyromancer')} | ${on(70, 'frostbinder')}`);
}
{
  const { w, p, live } = hero('mage', 70); /* (2.89.0) the Sigil is the Mage's own now: each path's S is another skill */ w.evoOn = () => true; const [a, b, c] = live; a.x = p.x + 5; a.z = p.z;
  p.cd.c = 0; for (const [x, z] of [[p.x + 3, p.z - 3], [p.x + 3, p.z + 3], [p.x + 8, p.z]]) { w.command({ type: 'cast', sure: true, slot: 'c', x, z }); steps(w, 3); }
  ok(a.slowT > 1 && a.slow > 0.9, 'Binding (2nd Job): the eruption holds what it strikes');
  const h1 = a.hp; steps(w, Math.ceil(1.5 / CONFIG.TICK));
  ok(a.hp < h1 && p.sigilGlyph, 'Living Glyph (3rd Job): the triangle stays, pulsing');
}
{
  const { w, p, live } = hero('mage', 70); // (2.88.0: the Fan is the Mage's own; each path's R is another skill)
  let tongues = 0; const em = w.emit.bind(w); w.emit = (t, d) => { if (t === 'sig' && d.k === 'tongue') tongues++; return em(t, d); };
  p.cd.x = 0; w.command({ type: 'cast', sure: true, slot: 'x', x: p.x + 5, z: p.z }); for (let i = 0; i < 90; i++) w.step(CONFIG.TICK);
  ok(tongues === 10, 'Firestorm (3rd Job): five tongues, then five back', `${tongues}`);
  const y = hero('mage', 70); y.w.evoOn = () => true; y.p.cd.x = 0; y.w.command({ type: 'cast', sure: true, slot: 'x', x: y.p.x + 5, z: y.p.z }); for (let i = 0; i < 40; i++) y.w.step(CONFIG.TICK); const fires = y.w.projectiles.filter((pr) => pr.sig === 'fan' && pr.creep);
  ok(fires.length > 0, 'Wildfire (2nd Job): its fires creep');
}
// ---- the Archer
{
  const { w, p, live } = hero('archer'); const [a, b] = live; a.x = p.x + 5; a.z = p.z; b.x = p.x + 5; b.z = p.z + 6; p.stats.crit = 0;
  const crits = []; const em = w.emit.bind(w); w.emit = (t, d) => { if (t === 'damage' && d.who === 'enemy' && d.crit) crits.push(d.id); return em(t, d); };
  p.cd.z = 0; w.command({ type: 'cast', sure: true, slot: 'z', x: b.x, z: b.z, free: true }); steps(w, 20);
  ok(!crits.includes(b.id), 'Snap Shot on an enemy that can move: as before');
  w.stun(a, 2); p.cd.z = 0; w.command({ type: 'cast', sure: true, slot: 'z', x: a.x, z: a.z, free: true }); steps(w, 20);
  ok(crits.includes(a.id), 'Snap Shot on a helpless enemy (stunned, tripped, in the air): a sure crit');
}
{
  const { w, p, live } = hero('archer'); const a = live[0]; a.x = p.x + 8; a.z = p.z; a.state = 'idle';
  p.cd.r = 0; w.command({ type: 'cast', sure: true, slot: 'r', x: a.x, z: a.z }); steps(w, 120);
  ok(p.cage && p.cage.ids.includes(a.id), 'Arrow Storm: what is inside as it opens is caged');
  a.stunT = 0; a.state = 'idle'; a.x = p.cage.x + p.cage.r + 0.5; a.z = p.cage.z; const h = a.hp; steps(w, 2);
  ok(Math.hypot(a.x - p.cage.x, a.z - p.cage.z) < p.cage.r && a.hp < h && a.state === 'stunned', 'trying to leave: tripped, struck and thrown back in');
}
// ---- (2.13.4) Awakenings come with the jobs: Q and W at the 3rd, E and the form at the 4th; no feats
{
  const at = (L) => { const { w } = hero('archer', L, 'windrunner'); return ['q', 'w', 'e', 'r'].map((k) => (w.awakenOn(k) ? k : '')).join(''); };
  ok(at(59) === '' && at(60) === 'qw' && at(100) === 'qwer', 'Awakenings: Q and W with the 3rd Job, E and the form with the 4th', `${at(59)} ${at(60)} ${at(100)}`);
  const { w, p } = hero('archer', 40, 'windrunner');
  for (let i = 0; i < 700; i++) w.awakenCount('q', 1);
  ok(!w.awakenOn('q'), 'no feats any more: striking enemies does not awaken a skill early');
  p.awaken = { windrunner: { q: 600 } };
  ok(!!w.awakenOn('q'), 'one already earned by its feat is kept');
}
console.log(`kits9: ${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
