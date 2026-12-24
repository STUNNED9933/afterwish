// (2.45.0) Every height an effect is given is above the land. The hills are drawn by the shaders (render/terrain.js): anything drawn with a shader of
// its own must lift itself, and nobody adds the land's height by hand to something a shader lifts. Before this the sparks, ribbons and an enemy's
// shot were drawn at sea level: under the ground on a quarter of the Greenwood.
import { readFileSync, readdirSync } from 'node:fs';
let pass = 0, fail = 0;
const ok = (c, name, extra = '') => { if (c) pass++; else { fail++; console.log('FAIL ' + name + (extra ? '  ' + extra : '')); } };
const dir = new URL('../src/render/', import.meta.url), read = (f) => readFileSync(new URL(f, dir), 'utf8');
const vfx = read('vfx.js');
for (const name of ['SPRITE_VS', 'ARC_VS', 'RIBBON_VS']) { const i = vfx.indexOf(`const ${name} = `); ok(i > 0 && vfx.slice(i, i + 900).includes('awUp('), `${name} lifts what it draws`); }
ok(/\bh\(\) \{ return 0; \}/.test(vfx), 'the effect system adds no height of its own');
ok(!/heightAt/.test(vfx), 'and asks for none');
for (const f of ['ghostship.js', 'greatgrove.js', 'windfx.js']) ok(read(f).includes('awUp(') && read(f).includes('awHeight: { value: heightTex }'), `${f}: its shapes stand on the land`);
for (const f of readdirSync(dir).filter((x) => x.endsWith('.js'))) {
  const bad = read(f).split('\n').map((l, i) => [i + 1, l]).filter(([, l]) => /(burst|emit|flash|ring|decal)\([^;]*heightAt\(/.test(l));
  ok(!bad.length, `${f}: no effect has the land's height added to it`, bad.map(([i]) => i).join(', '));
}
// (2.46.0) a mark along a line is one mark: nobody stamps a picture every metre
ok(!/for \(let i = 0; i <= n; i\+\+\)[^\n]*V\.decal/.test(read('job3fx.js')), 'a lane is one seam, not a row of stamps');
for (const k of ['SEAM_FS', 'PATCH_FS', 'WIND_FS']) ok(vfx.includes(`const ${k} = `), `${k} is there`);
// (2.46.0) light keeps its colour on bright ground: the effect system adds nothing plainly
ok(/adds \? HOLD/.test(vfx) && /additive \? HOLD/.test(vfx) && vfx.includes('awKeep('), 'every glow holds back some of the ground under it');
console.log(`over the land: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
