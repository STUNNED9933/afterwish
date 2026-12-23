// (2.27) The moment a blow lands, as drawn: the picture holds on the contact, never on the raised blade; any press ends the hold at once; a cast
// skill's swing is timed to arrive as the rules deal the damage; and what is killed waits for the blow that killed it. None of it is the rules'.
import * as THREE from 'three';
import { Renderer } from '../src/render/renderer.js';
import { RIGGED, SIG_MOVE, SIG_BEAT, windMove, fxMove } from '../src/render/rigged.js';
import { round } from '../src/render/slash.js';
import { makeTumble } from '../src/render/tumble.js';
let pass = 0, fail = 0;
const ok = (c, name, extra = '') => { if (c) pass++; else { fail++; console.log('FAIL ' + name + (extra ? '  ' + extra : '')); } };
const DT = 1 / 60, R = Renderer.prototype;
const make = (strikeIn = 0) => {
  const rig = { strikeIn, hits: 0, landed() { this.hits++; } }, h = { rig, prevCasting: null, prevDash: false, prevLeap: false };
  return { time: 10, shake: 0, calmHits: false, hero: h, heroAnim: { move: null, swing: 1 }, hitPause: R.hitPause, calm: R.calm, landBlows: R.landBlows, acted: R.acted, rig };
};
const p = () => ({ x: 0, z: 0, px: 0, pz: 0, parryT: 0, casting: null, dash: null, leap: null, moveTarget: null });
const blow = (r, secs, big = false, kill = false) => { r.blowWant = { secs, big, x: 2, z: 0, n: 1, kill }; };
{ const r = make(0); blow(r, 0.05); r.landBlows(p(), DT); ok(r.hitStop === 0.05, 'a blow that has arrived holds the picture at once'); }
{ const r = make(0.1); blow(r, 0.066, true); let n = 0; while (!(r.hitStop > 0) && n < 60) { r.landBlows(p(), DT); r.time += DT; r.rig.strikeIn = Math.max(0, r.rig.strikeIn - DT); n++; }
  ok(n >= 6 && n <= 8, 'a blow still on its way is held when it arrives, a tenth of a second on', String(n)); ok(r.rig.hits === 1, 'and the hero goes through it once'); }
{ const r = make(5); blow(r, 0.05); let n = 0; while (!(r.hitStop > 0) && n < 60) { r.landBlows(p(), DT); n++; } ok(n <= 8, 'never waited for longer than a tenth of a second', String(n)); }
{ // any press ends the hold: the first thing render asks
  const cases = { 'a skill': (r) => { r.heroAnim.move = 'cone'; }, 'a basic attack': (r) => { r.heroAnim.swing = 0; }, 'a cast begun': (r, q) => { q.casting = { slot: 'q' }; }, 'a dash': (r, q) => { q.dash = {}; }, 'a leap': (r, q) => { q.leap = {}; }, 'a step': (r, q) => { q.moveTarget = { x: 3, z: 0 }; }, 'a parry': (r, q) => { q.parryT = 0.2; } };
  for (const [name, act] of Object.entries(cases)) { const r = make(), q = p(); r.acted(q); ok(!r.acted(q), `standing after a blow, nothing is asked (${name})`); act(r, q); ok(r.acted(q), `${name} ends the hold`); }
  const r = make(), q = p(); q.moveTarget = { x: 9, z: 0 }; r.acted(q); ok(!r.acted(q), 'running on through a blow is nothing new: the hold stays');
}
{ const r = make(); r.calmHits = true; blow(r, 0.075, true); r.landBlows(p(), DT); ok(!(r.hitStop > 0) && r.rig.hits === 0 && !r.camKick, 'less motion asked for: no hold, no nudge'); }
{ const r = make(); blow(r, 0.032); r.landBlows(p(), DT); ok(!r.camKick, 'an ordinary blow does not move the camera'); }
{ // a skill that strikes again and again: the picture never sticks
  const r = make(); let held = 0; for (let i = 0; i < 18; i++) { if (i % 3 === 0) blow(r, 0.066, true); r.landBlows(p(), DT); if (r.hitStop > 0) { held += Math.min(DT, r.hitStop); r.hitStop -= DT; } r.time += DT * (r.hitStop > 0 ? 0.12 : 1); }
  ok(held > 0.06 && held <= 0.0851, 'six heavy blows in a third of a second hold the picture no longer than one', held.toFixed(3));
}
// the moves
for (const look of ['hero_warrior', 'hero_archer', 'hero_rogue', 'hero_mage']) {
  const M = RIGGED[look].moves;
  for (const [name, d] of Object.entries(M)) {
    if (d.strike == null || typeof d.strike !== 'number') { ok(!d.meet, `${look} ${name}: a body blow says when it lands`); continue; }
    ok(d.release && d.wind && d.strike > 0 && d.strike <= 0.1 && d.strike < d.release[d.release.length - 1][0], `${look} ${name}: its blow lands within a tenth of a second of its release`, String(d.strike));
    // the keys pass through the moment it lands, or an instant cast would wait for ever
    const at = d.release.reduce((v, k, i, a) => (i && d.strike > a[i - 1][0] && d.strike <= k[0] ? a[i - 1][1] + ((k[1] - a[i - 1][1]) * (d.strike - a[i - 1][0])) / (k[0] - a[i - 1][0]) : v), d.release[0][1]);
    ok(d.keys[0][1] <= at + 1e-6 && d.keys[d.keys.length - 1][1] >= at, `${look} ${name}: cast at once, it passes through that moment too`);
    const t = d.keys.findIndex((k) => k[1] >= at), [a, b] = [d.keys[Math.max(0, t - 1)], d.keys[t]], lands = b[1] > a[1] ? a[0] + ((b[0] - a[0]) * (at - a[1])) / (b[1] - a[1]) : b[0];
    if (d.meet) ok(lands < 0.17, `${look} ${name}: cast at once, it lands within a sixth of a second`, lands.toFixed(3));
  }
}
for (const a of RIGGED.hero_warrior.attacks) ok(a.lands > 0.2 && a.lands < 0.6, `${a.clip}: a slash says when it lands (begun late enough to land with a quick blow)`);
ok(windMove({ type: 'sig', sig: 'flail' }) === SIG_BEAT['flail:grab'], 'the flail is wound up with the blow it strikes (it swung twice)');
for (const t of ['feed', 'requiem']) ok(RIGGED.hero_warrior.moves[fxMove(t)] || RIGGED.hero_rogue.moves[fxMove(t)], `${t} has a move to be wound up with`);
ok(Object.values(SIG_MOVE).every(Boolean), 'every signature names a move');
{ // the light a blade leaves is an arc, however far it goes between two pictures
  const c = new THREE.Vector3(3, 0, -2), at = (a, r, y) => new THREE.Vector3(c.x + Math.cos(a) * r, y, c.z + Math.sin(a) * r), a = at(0.4, 2, 1), b = at(2.6, 2, 1.4);
  let worst = 0; for (let i = 0; i <= 10; i++) { const m = round(a, b, c, i / 10); worst = Math.max(worst, Math.abs(Math.hypot(m.x - c.x, m.z - c.z) - 2)); }
  ok(worst < 1e-6 && round(a, b, c, 0).distanceTo(a) < 1e-6 && round(a, b, c, 1).distanceTo(b) < 1e-6, 'a blade trail goes round, from where the blade was to where it is', worst.toFixed(4));
}
{ // a beast going over: onto its side, on the ground, away from the blow
  const group = new THREE.Group(), holder = new THREE.Group(), root = new THREE.Group(); group.add(holder); holder.add(root); const by = {};
  const b = (n, par, x, y, z) => { const o = new THREE.Bone(); o.name = n; o.position.set(x, y, z); (par ? by[par] : root).add(o); by[n] = o; };
  b('Spine_0', null, 0, 0.9, -0.4); b('Spine_1', 'Spine_0', 0, 0, 0.4); b('Head_0', 'Spine_1', 0, 0.2, 0.5);
  for (const [n, x, z] of [['0_Left', -0.2, -0.4], ['0_Right', 0.2, -0.4], ['1_Left', -0.2, 0.4], ['1_Right', 0.2, 0.4]]) { b(`${n}_Limb_0`, 'Spine_0', x, -0.1, z + 0.4); b(`${n}_Limb_1`, `${n}_Limb_0`, 0, -0.4, 0); b(`${n}_Limb_2`, `${n}_Limb_1`, 0, -0.38, 0); }
  for (const side of [1, -1]) {
    holder.quaternion.identity(); holder.position.set(0, 0, 0); Object.values(by).forEach((o) => o.quaternion.identity());
    const go = makeTumble(root, holder, { side }); let low = 9; for (let i = 0; i < 90; i++) { go(DT); group.updateMatrixWorld(true); if (i > 40) for (const o of Object.values(by)) low = Math.min(low, new THREE.Vector3().setFromMatrixPosition(o.matrixWorld).y); }
    const up = new THREE.Vector3(0, 1, 0).applyQuaternion(holder.quaternion), sp = new THREE.Vector3().setFromMatrixPosition(by.Spine_1.matrixWorld);
    ok(up.x * side > 0.95, `struck from one side a beast lies on the other (${side})`, up.x.toFixed(2)); ok(low > -0.12 && sp.y < 0.45, 'on the ground, not in it nor over it', `${low.toFixed(2)} ${sp.y.toFixed(2)}`);
  }
}
console.log(`impact: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
