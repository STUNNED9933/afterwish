// (1.83) Boss fights, cinematic (ui/bosscine.js): its entrance once (in full the first time, quickly after), the
// camera's lean toward it and back, a breath out for a big blow, its fall, and Calm keeping the camera still.
//   node test/bosscine.test.mjs
import './helpers/legacy-skills.mjs'; // (skills rework) the old way of opening skills, for checks written before the tree
let pass = 0, fail = 0;
const ok = (c, name, extra = '') => { if (c) pass++; else { fail++; console.log('FAIL ' + name + (extra ? '  ' + extra : '')); } };

// a page just big enough for it: one element and its classes
class El {
  constructor() { this.cl = new Set(); this.textContent = ''; this.style = { setProperty() {} }; this.offsetWidth = 1; this.kids = {}; }
  get classList() { const s = this.cl; return { toggle: (c, on) => (on ? s.add(c) : s.delete(c)), add: (c) => s.add(c), remove: (c) => s.delete(c), contains: (c) => s.has(c) }; }
  querySelector(q) { return this.kids[q] || (this.kids[q] = new El()); }
  addEventListener() {}
}
const root = new El();
globalThis.document = { getElementById: (id) => (id === 'cine' ? root : null) };
globalThis.matchMedia = () => ({ matches: false });
const { makeBossCine, CINE } = await import('../src/ui/bosscine.js');

function rig(settings = {}) {
  root.cl.clear();
  const sounds = [], flashes = [];
  const renderer = { cine: null };
  const hud = { screenFlash: (k) => flashes.push(k) };
  const sfx = { cine: (k) => sounds.push(k) };
  const c = makeBossCine({ renderer, hud, sfx, settings });
  const me = { x: 0, z: 0, dead: false };
  const boss = { id: 7, type: 'boss', def: { boss: true, name: 'The Warden' }, x: 14, z: 0, hp: 1000, maxHp: 1000, aggro: true, state: 'chase', dur: 0 };
  const world = { player: me, enemies: [boss], enemyById: (id) => world.enemies.find((e) => e.id === id) || null };
  const run = (s) => { for (let i = 0; i < Math.round(s * 60); i++) c.frame(world, 1 / 60); };
  return { c, renderer, sounds, flashes, me, boss, world, run };
}

{
  const t = rig();
  t.run(0.1);
  ok(t.sounds[0] === 'intro' && root.cl.has('bars') && root.cl.has('card'), 'its entrance: bars, its name, the drum');
  ok(root.querySelector('.cc-name').textContent === 'The Warden', 'the card names it');
  t.run(1.0);
  ok(t.renderer.cine && t.renderer.cine.ox > 2 && Math.abs(t.renderer.cine.oz) < 0.01, 'the view swings toward it', JSON.stringify(t.renderer.cine));
  t.run(5);
  ok(!root.cl.has('bars') && !root.cl.has('card'), 'then the bars and the card go (the card when its animation ends, or by the clock if the page never says)');
  const L = t.renderer.cine.ox;
  ok(L > 0 && L <= CINE.leanMax + 0.01 && t.renderer.cine.zoom > 1, 'in the fight: a lean toward it (at most a few metres), pulled back a little', `${L.toFixed(2)} m, zoom ${t.renderer.cine.zoom.toFixed(3)}`);
  ok(t.sounds.filter((s) => s === 'intro').length === 1, 'its entrance plays once');
  const z0 = t.renderer.cine.zoom;
  t.boss.state = 'windup'; t.boss.dur = 1.6;
  t.run(0.8);
  ok(t.renderer.cine.zoom > z0 + 0.03 && root.cl.has('dim'), 'a big wind-up: it pulls back further and the edges darken');
  t.boss.state = 'chase'; t.boss.dur = 0;
  t.run(1.2);
  ok(!root.cl.has('dim'), 'and lets go after');
  t.boss.hp = 400;
  t.run(0.1);
  ok(t.sounds.includes('turn') && t.flashes.length > 0, 'half its health gone: a turn');
  t.c.event({ type: 'stagger', id: 7, x: 14, z: 0 }, t.world);
  ok(t.sounds.includes('stagger') && root.cl.has('glow'), 'a stagger: a gold rim and bells');
  t.world.enemies.length = 0;
  t.c.event({ type: 'death', id: 7, enemyType: 'boss', boss: true, x: 14, z: 0 }, t.world);
  ok(t.sounds.includes('fall') && root.cl.has('bars') && root.querySelector('.cc-sub').textContent === 'falls' && root.querySelector('.cc-name').textContent === 'The Warden', 'its fall: bars, a flash, its name and "falls"');
  t.run(1);
  ok(t.renderer.cine && t.renderer.cine.ox > 2, 'the view swings onto where it fell');
  t.run(8);
  ok(t.renderer.cine === null && !root.cl.has('bars'), 'and settles back to you when it is over');
  // meeting another of its kind: only its name, quickly
  t.world.enemies.push(Object.assign({}, t.boss, { id: 8, hp: 1000, state: 'chase' }));
  t.run(0.1);
  ok(t.sounds[t.sounds.length - 1] === 'again' && !root.cl.has('bars'), 'meeting one of its kind again: its name, no bars');
}
{
  const t = rig();
  t.boss.x = 80; // far off: not your fight
  t.run(1);
  ok(!t.sounds.length && t.renderer.cine === null, 'a boss far off is not your fight');
  t.boss.x = 14; t.boss.aggro = false; t.boss.state = 'waiting';
  t.run(1);
  ok(!t.sounds.length, 'nor one still waiting for you');
}
{
  const t = rig({ bossCine: 'calm' });
  t.run(2);
  ok(t.sounds[0] === 'intro' && root.cl.has('card') && !root.cl.has('bars') && t.renderer.cine === null, 'Calm: its name and the music, no bars, the view stays put');
  t.boss.state = 'windup'; t.boss.dur = 2;
  t.run(1);
  ok(t.renderer.cine === null && !root.cl.has('dim'), 'Calm: no breath out for its big blows either');
}
console.log(`bosscine: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
