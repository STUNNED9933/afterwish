// (1.74.36) Form finales: every bossing form's R ends the form with a great blow and a share of each enemy's missing
// (2.122.0) inside a form R waits for the end unless it is meant (sim/forms.js finaleHeld): here it is meant, so the command says sure
// health, and a form that runs out fires its finale by itself (sim/forms.js FINALE).
//   node test/finale.test.mjs
import './helpers/legacy-skills.mjs'; // (skills rework) the old way of opening skills, for checks written before the tree
const repo = new URL('..', import.meta.url).pathname.replace(/\/$/, '');
const { World } = await import(repo + '/src/sim/world.js');
const { CONFIG } = await import(repo + '/src/config.js');
const { FORMS, FINALE } = await import(repo + '/src/sim/forms.js');
const { SPECS } = await import(repo + '/src/sim/talents.js');
const { geared } = await import(repo + '/test/balance.mjs');
let pass = 0, fail = 0;
const ok = (c, name, extra = '') => { if (c) pass++; else { fail++; console.log('FAIL ' + name + (extra ? '  ' + extra : '')); } };

function setup(spec) {
  const cls = SPECS[spec].cls;
  const w = new World({ seed: 7, mode: 'explore', cls, save: geared(cls, 100, 3) });
  const p = w.player;
  for (let i = 0; i < 200; i++) for (const k of ['q', 'w', 'e', 'r', 'z', 'x', 'c'] /* (skills rework) each its own level */) if (p.skillPoints > 0) w.command({ type: 'rankUp', slot: k });
  w.step(CONFIG.TICK);
  w.command({ type: 'chooseSpec', id: spec }); w.step(CONFIG.TICK);
  w.enemies.length = 0;
  const e = w.spawnEnemy('knight', { x: p.x + 3, z: p.z, level: 100 });
  e.maxHp = 1e10; e.hp = 5e9; e.aggro = false; e.state = 'recover'; e.t = 1e9; e.atkCd = 1e9;
  p.invuln = 1e9;
  const run = (secs) => { for (let i = 0; i < Math.round(secs * 60); i++) { e.x = e.px = p.x + 3; e.z = e.pz = p.z; e.state = 'recover'; e.t = 1e9; w.step(CONFIG.TICK); } };
  return { w, p, e, run };
}
const missingShare = FINALE.missing * 5e9; // a knight half way down: 12% of what it is missing

for (const spec of Object.keys(FORMS)) {
  if (spec === 'berserker') continue; // the Crimson Fiend is Crimson Oath: on with it, off with it (no R of its own)
  // R, pressed
  {
    const { w, p, e, run } = setup(spec);
    ok(w.enterForm(spec), `${spec}: into the form`);
    run(spec === 'windrunner' ? 3.2 : 1.5);
    const hp0 = e.hp;
    if (spec === 'sharpshooter') { w.command({ type: 'cast', slot: 'r', x: e.x, z: e.z, hold: true, sure: true }); for (let i = 0; i < 29; i++) { run(0.2); w.command({ type: 'aim', x: e.x, z: e.z }); } w.command({ type: 'castUp', slot: 'r' }); } // held on past its last stage (the key held: aim kept coming)
    else w.command({ type: 'cast', slot: 'r', x: e.x, z: e.z, free: true, sure: true });
    run(spec === 'frostbinder' ? 6 : 2.5);
    const took = hp0 - e.hp;
    ok(!p.form, `${spec}: its R ends the form (the finale)`, p.form ? `still ${p.form.id}, ${p.form.t.toFixed(1)} s left` : '');
    ok(took >= missingShare * 0.99, `${spec}: and takes a share of the enemy's missing health besides`, `${Math.round(took)} of ${Math.round(missingShare)}`);
  }
  // the form running out: the finale goes off by itself
  if (FORMS[spec].kit.r.type !== 'wyrmshot') {
    const { w, p, e, run } = setup(spec);
    w.enterForm(spec);
    run(1.5);
    const hp0 = e.hp;
    p.form.t = 0.02;
    run(spec === 'frostbinder' ? 6.5 : 3);
    ok(!p.form && hp0 - e.hp >= missingShare * 0.99, `${spec}: when its time runs out, the finale goes off by itself`, `${Math.round(hp0 - e.hp)}, form ${p.form ? p.form.id : 'gone'}`);
  }
}
// a boss loses no share (1.74.37)
{
  const { w, e, run } = setup('samurai');
  e.def = { ...e.def, boss: true };
  w.enterForm('samurai'); run(1.5);
  const hp0 = e.hp;
  w.command({ type: 'cast', slot: 'r', x: e.x, z: e.z, free: true, sure: true }); run(2);
  const took = hp0 - e.hp;
  ok(took > 0 && took < FINALE.missing * 5e9 * 0.5, 'a boss loses no share of its missing health (1.74.37), only the blow', String(Math.round(took)));
}
console.log(`finale: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
