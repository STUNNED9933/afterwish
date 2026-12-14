// (1.76) Skill Awakenings (sim/awaken.js): the feats count, a skill awakens for good (through rebirth), and every one of
// the 48 does what its text says once awakened, and nothing before.
//   node test/awaken.test.mjs
import './helpers/legacy-skills.mjs'; // (skills rework) the old way of opening skills, for checks written before the tree
const repo = new URL('..', import.meta.url).pathname.replace(/\/$/, '');
const { World } = await import(repo + '/src/sim/world.js');
const { CONFIG } = await import(repo + '/src/config.js');
const { SPECS } = await import(repo + '/src/sim/talents.js');
const { AWAKEN, FEAT, awakened, cleanAwaken } = await import(repo + '/src/sim/awaken.js');
const { rebirthSave } = await import(repo + '/src/sim/rebirth.js');
const { geared } = await import(repo + '/test/balance.mjs');
let pass = 0, fail = 0;
const ok = (c, name, extra = '') => { if (c) pass++; else { fail++; console.log('FAIL ' + name + (extra ? '  ' + extra : '')); } };

function setup(spec, on = true, at = [[3.5, 0], [5, 1.6], [5, -1.6], [7, 0]]) {
  const cls = SPECS[spec].cls;
  const save = geared(cls, 100, 3);
  if (on) save.awaken = { [spec]: { q: FEAT.q.n, w: FEAT.w.n, e: FEAT.e.n, r: FEAT.r.n } };
  const w = new World({ seed: 9, mode: 'explore', cls, save });
  const p = w.player;
  for (let i = 0; i < 200; i++) for (const k of ['q', 'w', 'e', 'r', 'z', 'x', 'c'] /* (skills rework) each its own level */) if (p.skillPoints > 0) w.command({ type: 'rankUp', slot: k });
  w.step(CONFIG.TICK);
  w.command({ type: 'chooseSpec', id: spec }); w.step(CONFIG.TICK);
  w.enemies.length = 0;
  const x0 = p.x, z0 = p.z;
  const es = at.map(([dx, dz]) => { const e = w.spawnEnemy('knight', { x: x0 + dx, z: z0 + dz, level: 100 }); e.maxHp = 1e10; e.hp = 5e9; e.aggro = false; e.state = 'recover'; e.t = 1e9; e.atkCd = 1e9; e.hx = dx; e.hz = dz; return e; });
  p.invuln = 1e9;
  const evs = [];
  const run = (secs) => { for (let i = 0; i < Math.round(secs * 60); i++) { for (const e of es) if (!e.dead) { e.x = e.px = x0 + e.hx; e.z = e.pz = z0 + e.hz; if (e.state !== 'stunned') e.state = 'recover'; e.t = 1e9; } w.step(CONFIG.TICK); evs.push(...w.events); w.events.length = 0; } };
  const fresh = () => { for (const k in p.cd) p.cd[k] = 0; p.castLock = 0; p.dash = null; p.leap = null; };
  const cast = (k, tx = es[0].x, tz = es[0].z, secs = 1) => {
    fresh();
    const def = w.kit[k];
    if (def && (def.type === 'draw' || def.type === 'deadeye' || def.charge)) { w.command({ type: 'cast', slot: k, x: tx, z: tz, hold: true, free: true }); run(0.3); w.command({ type: 'aim', x: tx, z: tz }); run(0.1); w.command({ type: 'castUp', slot: k, x: tx, z: tz }); }
    else w.command({ type: 'cast', slot: k, x: tx, z: tz, free: true });
    run(secs);
  };
  const fx = (kind) => evs.filter((v) => v.type === 'awFx' && v.kind === kind);
  return { w, p, es, run, fresh, cast, fx, evs, x0, z0 };
}
const SEEN = { spread: 'spread', pull: 'pull', echo: 'echo', carry: 'carry', after: 'after', field: 'field', trail: 'trail', pathCut: 'pathCut', spiritBurst: 'spiritBurst', formBurst: 'formBurst', formGuard: 'formGuard', formShadows: 'formShadows', refund: 'refund' };

for (const spec of Object.keys(AWAKEN)) {
  for (const slot of ['q', 'w', 'e', 'r']) {
    const A = AWAKEN[spec][slot];
    const check = (on) => {
      const t = setup(spec, on);
      if (A.kind === 'refund') for (const e of t.es) e.hp = 1;
      if (A.kind === 'spiritBurst') t.cast('q');
      const casks0 = (t.w.casks || []).length;
      if (slot === 'r') { t.w.enterForm(spec); t.run(0.6); }
      else t.cast(slot, t.es[0].x, t.es[0].z, slot === 'e' ? 1.2 : 1.4);
      if (A.kind.startsWith('open')) { const o = t.es.find((e) => e.awOpen); if (o) t.w.hitEnemy(o, 1000, { source: 'q' }); t.run(0.05); }
      if (A.kind === 'guard') return A.flat ? t.fx('guard').length > 0 : t.p.j3shield > 0;
      if (A.kind === 'cask') return (t.w.casks || []).length > casks0;
      if (A.kind.startsWith('open')) return t.fx('opened').length > 0;
      return t.fx(SEEN[A.kind]).length > 0;
    };
    ok(check(true), `${spec} ${slot}: ${A.name} (${A.kind}) does what it says once awakened`);
    ok(!check(false), `${spec} ${slot}: and nothing of it before`);
  }
}
// ---- the feats
{
  const t = setup('berserker', false);
  const S = () => (t.p.awaken.berserker || {}).q || 0;
  t.cast('q', t.es[0].x, t.es[0].z, 0.8);
  ok(S() >= 1, 'a Q that strikes counts toward its Awakening', String(S()));
  t.p.awaken.berserker.q = FEAT.q.n - 1;
  t.cast('q', t.es[0].x, t.es[0].z, 0.8);
  ok(awakened(t.p, 'berserker', 'q') && t.evs.some((v) => v.type === 'awakened' && v.name === 'Exsanguinate'), 'at its count it awakens, and says so');
  const e0 = (t.p.awaken.berserker.e) || 0;
  t.cast('e', t.es[3].x, t.es[3].z, 0.6);
  ok((t.p.awaken.berserker.e || 0) === e0 + 1, 'an E counts each use');
  const r0 = (t.p.awaken.berserker.r) || 0;
  t.w.enterForm('berserker');
  ok((t.p.awaken.berserker.r || 0) === r0 + 1, 'R counts each form taken');
  const save = t.w.toSave();
  ok(save.awaken && save.awaken.berserker.q === FEAT.q.n, 'it is saved');
  const re = rebirthSave(save, () => null);
  ok(re.awaken && re.awaken.berserker.q === FEAT.q.n, 'and kept through rebirth');
  ok(JSON.stringify(cleanAwaken({ berserker: { q: 1e9, zz: 5 }, nobody: { q: 3 } })) === JSON.stringify({ berserker: { q: FEAT.q.n } }), 'a save is cleaned (known subclasses and slots, no more than the count)');
}
{
  const t = setup('pyromancer', false);
  t.w.practice = { god: true, awaken: true };
  ok(!!t.w.awakenOn('q'), 'the Practice Yard can switch every Awakening on to try');
  t.p.awaken = {}; t.cast('q', t.es[0].x, t.es[0].z, 0.6);
  ok(!(t.p.awaken.pyromancer && t.p.awaken.pyromancer.q), 'and nothing counts there');
}
console.log(`awaken: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
