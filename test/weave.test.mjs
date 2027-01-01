// (2.68.0) Q's pace and weaving (sim/weave.js). Ko Ko: "have longer cooldown with cast time, but allow ways to cancel the cast time with animation cancels which players love".
import { World } from '../src/sim/world.js';
import { CONFIG } from '../src/config.js';
import { SPECS } from '../src/sim/talents.js';
import { CLASSES } from '../src/sim/classes.js';
import { CLASS_SKILLS, SPEC_CLASS_SKILLS } from '../src/sim/classskills.js';
import { Q_PACE, Q_WEIGHT, WEAVE } from '../src/sim/weave.js';
import { QSTR_ICONS, QSTR_STEPS, qStepDef, qStrings } from '../src/sim/qstring.js';
import { geared } from './balance.mjs';
let pass = 0, fail = 0;
const ok = (c, name, extra = '') => { if (c) pass++; else { fail++; console.log('FAIL ' + name + (extra !== '' ? '  ' + extra : '')); } };
const T = CONFIG.TICK, evs = [];
const step = (w, secs) => { for (let i = 0; i < Math.round(secs / T); i++) { w.step(T); for (const e of w.events || []) evs.push(e); w.events.length = 0; } };
const make = (cls, spec) => {
  const save = geared(cls, 60, 3); if (spec) save.spec = spec;
  const w = new World({ mode: 'explore', cls, seed: 5, save, castTimes: true });
  w.enemies.length = 0; w.obstacles = []; w.player.mp = 1e6; w.manaCost = () => 0; w.recalcStats();
  const p = w.player, e = w.spawnEnemy(Object.keys(w.map.spawns || {})[0] || 'wolf', { x: p.x + 3, z: p.z, level: 60 });
  if (e) { e.hp = e.maxHp = 1e12; e.state = 'idle'; e.def = Object.assign({}, e.def, { dummy: true, speed: 0 }); }
  evs.length = 0;
  return { w, p, e };
};
const press = (w, slot, x, z) => w.command({ type: 'cast', sure: true, slot, x, z, free: true });

for (const s of Object.keys(SPECS)) ok(Q_PACE[s] >= 0.4 && Q_PACE[s] <= 0.75 && Q_WEIGHT[s] >= 1, `${s}: its Q has a pace that is no key-mashing, and a weight for it`, `${Q_PACE[s]} ${Q_WEIGHT[s]}`);
for (const c of Object.keys(CLASSES)) ok(Q_PACE[c] && Q_WEIGHT[c], `${c}: and so before a path is taken`);
ok(Q_PACE.bulwark === Math.max(...Object.values(Q_PACE)), 'the heaviest kit is the slowest');

// every third reaches further than the first and is three times as hard (Ko Ko: "make sure all subclass's 3rd q has longer ranger/ area and also deals more damage")
for (const [t, S] of Object.entries(QSTR_STEPS)) ok(S[2].mult >= 3 * S[0].mult && (S[2].rangeMult > 1 || S[2].leapRange + S[2].radius > 9), `${t}: the third is the one worth reaching`);
{ // (2.93.0) and so it is when a hero of today casts it: the Samurai's, the Corsair's and the Ley Mage's lost half of theirs to the third blow's own longer wait
  const { World: W3 } = await import('../src/sim/world.js'), { realmHero: R3 } = await import('../src/sim/realmhero.js'), C3 = { berserker: 'warrior', bulwark: 'warrior', samurai: 'warrior', sharpshooter: 'archer', windrunner: 'archer', grovekeeper: 'archer', assassin: 'rogue', shadowdancer: 'rogue', corsair: 'rogue', pyromancer: 'mage', frostbinder: 'mage', leymage: 'mage' };
  for (const [spec, cls] of Object.entries(C3)) { const w = new W3({ seed: 1, mode: 'explore', cls, save: R3({ cls, spec, level: 200, gear: 'typical', story: 'done' }) }), k = w.kit, r = [1, 2, 3].map((n) => { w.kit = { ...k, q: w.qDef(n) }; return w.abilityDamage('q'); }); ok(r[2] >= r[0] * 3 && r[1] >= r[0], `${spec}: the third Q is three times the first in the hand too: ${r.map((v) => (v / r[0]).toFixed(2))}`); }
}
// the key wears another picture for each blow, and none of them is on another key of the same hero
for (const [cls, C] of Object.entries(CLASSES)) for (const spec of [null, ...Object.keys(SPECS).filter((s) => SPECS[s].cls === cls)]) {
  const kit = Object.assign({}, C.abilities, CLASS_SKILLS[cls], spec ? SPEC_CLASS_SKILLS[spec] : {}, spec ? SPECS[spec].kit : {});
  if (!qStrings(kit.q)) continue;
  const ic = [1, 2, 3].map((n) => qStepDef(kit.q, cls, n).icon), others = Object.entries(kit).filter(([k]) => k !== 'q').map(([, d]) => d && d.icon);
  ok(new Set(ic).size === 3 && ic.every((i) => !others.includes(i)), `${spec || cls}: three pictures of its own on Q`, ic.join(' '));
}
ok(Object.values(QSTR_ICONS).every((l) => l.length === 3), 'three pictures to a string');

{ // the slam goes to its foe, and stops short of it
  const { w, p, e } = make('warrior');
  const x0 = p.x, ex = p.x + 8, ez = p.z; const put = () => { e.x = e.px = ex; e.z = e.pz = ez; }; put();
  p.qs = { n: 2, until: w.time + 2, full: 4 }; press(w, 'q', e.x, e.z); let hp = e.hp; for (let i = 0; i < 20; i++) { put(); step(w, T); hp = Math.min(hp, e.hp); }
  const hit = e.maxHp - hp;
  ok(p.x - x0 > 1.5 && hit > 0 && Math.hypot(e.x - p.x, e.z - p.z) >= e.radius + p.radius, 'Falling Slam leaps to a foe 8 m off, and lands short of touching it', `${(p.x - x0).toFixed(1)} m, ${hit.toFixed(0)}`);
}
{ // E in the middle of a cast: the skill goes off now, and the dash follows
  const { w, p, e } = make('warrior', 'bulwark');
  const slow = ['w', 'z', 'x', 'c', 'q'].map((s) => [s, w.castTimeOf(s)]).filter(([s, t]) => t > 0.15 && w.abilityUnlocked(s) && !(p.cd[s] > 0)).sort((a, b) => b[1] - a[1])[0];
  ok(!!slow && w.abilityUnlocked('e'), 'a Bulwark has a skill with a cast time, and E');
  if (slow) {
    press(w, slow[0], e.x, e.z); step(w, T * 2);
    ok(!!p.casting && p.casting.slot === slow[0] && !(p.cd[slow[0]] > 0), `${slow[0]} is being cast`, JSON.stringify(p.casting && p.casting.slot));
    press(w, 'e', p.x - 5, p.z); step(w, T * 2);
    ok(p.cd[slow[0]] > 0 && !p.casting && !!p.dash, 'E: it goes off at once, and she is already moving', `${p.cd[slow[0]]} ${!!p.dash}`);
    ok(evs.some((v) => v.type === 'weave' && v.slot === slow[0] && v.saved > 0), 'and the weave is told');
    step(w, 0.3); const q0 = evs.length; press(w, 'q', e.x, e.z); step(w, T * 2);
    ok(!p.casting && evs.slice(q0).some((v) => v.type === 'weave' && v.out), 'the first skill straight out of E has no cast time');
    step(w, 1.5); p.cd.q = 0; press(w, 'q', e.x, e.z); step(w, T);
    ok(!!p.casting || w.castTimeOf('q') === 0, 'the next one has its own again');
  }
}
{ // E starts Q's rhythm at once
  const { w, p, e } = make('archer');
  press(w, 'q', e.x, e.z); step(w, 0.05); for (let i = 0; i < 30 && p.casting; i++) step(w, T);
  step(w, T); const wait = p.cd.q;
  ok(wait > 0.3 && wait <= Q_PACE.archer, 'the next Q waits for its beat', wait);
  press(w, 'e', p.x - 4, p.z); step(w, T * 2);
  ok(p.cd.q === 0 && !!p.dash, 'E: the beat is ready at once');
}
{ // a press a moment too early is kept; one far too early is not
  const { w, p, e } = make('archer');
  press(w, 'q', e.x, e.z); for (let i = 0; i < 40 && !(p.cd.q > 0); i++) step(w, T);
  const n = p.qs && p.qs.n; while (p.cd.q > 0.3) step(w, T);
  press(w, 'q', e.x, e.z); step(w, 0.6);
  ok(n === 1 && (p.qs && p.qs.n === 2), 'pressed 0.3 s early, the second goes off on its beat', JSON.stringify(p.qs));
  p.cd.w = 3; press(w, 'w', e.x, e.z); step(w, 0.2); ok(!p.press, 'pressed seconds early, nothing is kept');
}
{ const { w } = make('mage'); const s = JSON.stringify(w.toSave()); ok(!/weaveUntil|recSlot|"press"|"qAt"|"woven":\{"slot/.test(s), 'nothing of it is saved'); }
console.log(`weave: ${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
