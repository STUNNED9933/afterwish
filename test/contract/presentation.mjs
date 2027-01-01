// What the player sees and hears for what the simulation does. Everything is gathered by running the game's own
// skills (not by reading names off a list), so it covers exactly what can happen in play.
import { readFileSync, existsSync } from 'node:fs';
import { builds, hero, target, TICK } from './harness.mjs';
import { skillsOf, label } from './kits.mjs';

const read = (p) => readFileSync(new URL('../../' + p, import.meta.url), 'utf8');
const SLOT_FX = { q: 'cone', w: 'nova', e: 'dash', r: 'leap' }; // (a cast that names no effect uses its slot's, as the renderer does)

/** Every cast each build can make: { id, name, fx } (one per skill and effect name). */
export function casts() {
  const out = [];
  for (const b of builds()) for (const s of skillsOf(b)) {
    const w = hero(b), p = w.player;
    if (s.from) { w.borrowable = () => [s.from]; w.command({ type: 'borrow', slot: s.slot, spec: s.from }); w.step(TICK); p.cd[s.slot] = 0; }
    const def = w.kit[s.slot];
    if (!def || def.passive) continue;
    const e = target(w, 3);
    if (p.form) p.form.meter = 100;
    if (p.spec === 'windrunner' && !p.form) p.gale = 150;
    w.events.length = 0;
    w.command({ type: 'cast', sure: true, slot: s.slot, x: e.x, z: e.z, hold: !!def.charge });
    const seen = new Set();
    for (let i = 0; i < 150; i++) {
      w.step(TICK);
      if (p.hold && i > 90) w.command({ type: 'castUp', slot: s.slot });
      for (const ev of w.events) {
        if (ev.type !== 'cast' || ev.echo) continue;
        const fx = ev.fx || SLOT_FX[ev.slot];
        if (!fx || seen.has(fx)) continue;
        seen.add(fx);
        out.push({ id: label(b, s), name: def.name, fx });
      }
      w.events.length = 0;
    }
  }
  return out;
}

/** The effect names the renderer draws: skillfx.js's cases and the renderer's own older ones. */
export function drawnEffects() {
  const a = read('src/render/skillfx.js') + read('src/render/formqfx.js') + read('src/render/woodfx.js') /* (2.93.0) the two it asks first */, b = read('src/render/renderer.js');
  return new Set([...a.matchAll(/case '([A-Za-z0-9_]+)'/g), ...b.matchAll(/\bfx === '([A-Za-z0-9_]+)'/g)].map((m) => m[1]));
}

/** Event types the simulation can emit, and those the client does something with. */
export function events() {
  const sim = ['world', 'forms', 'newkits', 'wishkeep', 'story', 'companions', 'ring', 'breach', 'loom', 'endgame', 'festival', 'surprises', 'fellowship', 'eternal', 'potentials', 'rebirth', 'trial']
    .filter((f) => existsSync(new URL(`../../src/sim/${f}.js`, import.meta.url))).map((f) => read(`src/sim/${f}.js`)).join('\n');
  const emitted = new Set([...sim.matchAll(/\bemit\('([A-Za-z0-9_]+)'/g)].map((m) => m[1]));
  const client = ['src/main.js', 'src/render/renderer.js', 'src/render/skillfx.js', 'src/render/vfx.js', 'src/audio.js', 'src/voicelines.js', 'src/ui/hud.js', 'src/net/sync.js', 'src/net/shards.js', 'src/ui/casebook.js', 'src/ui/inventory.js']
    .filter((f) => existsSync(new URL('../../' + f, import.meta.url))).map(read).join('\n');
  const handled = new Set([...client.matchAll(/(?:type === |type !== |case |type == )'([A-Za-z0-9_]+)'/g)].map((m) => m[1]));
  const mentioned = (k) => new RegExp(`['"\`]${k}['"\`]`).test(client);
  return { emitted, handled, mentioned };
}


if (process.argv[1] && process.argv[1].endsWith('presentation.mjs')) {
  const drawn = drawnEffects();
  const all = casts();
  console.log(all.length, 'casts,', new Set(all.map((c) => c.fx)).size, 'effect names');
  for (const c of all) if (!drawn.has(c.fx)) console.log(`${c.id.padEnd(38)} ${String(c.name).padEnd(22)} effect "${c.fx}" is not drawn`);
  const { emitted, handled, mentioned } = events();
  console.log('events never mentioned in the client:', [...emitted].filter((k) => !handled.has(k) && !mentioned(k)).sort().join(', '));
}
