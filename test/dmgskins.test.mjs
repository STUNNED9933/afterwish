// (2.12.4) Damage skins (sim/dmgskins.js): worn with a command, kept on the hero, looks only.
import fs from 'node:fs';
import { World } from '../src/sim/world.js';
import { DMG_SKINS, cleanDmgSkin } from '../src/sim/dmgskins.js';
import { FRIEND_CMDS } from '../src/net/cmds.js';
import { steadyRatings } from '../src/power.js';
import { NUM_STYLES } from '../src/ui/dmgnum.js';
let pass = 0, fail = 0;
const ok = (c, name, extra = '') => { if (c) pass++; else { fail++; console.log('FAIL ' + name + (extra ? '  ' + extra : '')); } };
const css = fs.readFileSync(new URL('../src/style.css', import.meta.url), 'utf8');
ok(DMG_SKINS.length >= 5 && new Set(DMG_SKINS.map((s) => s.id)).size === DMG_SKINS.length && DMG_SKINS[0].id === 'classic', 'several skins, each its own, the default first');
for (const S of DMG_SKINS) ok(NUM_STYLES[S.id] && ['phys', 'magic', 'true', 'crit'].every((k) => NUM_STYLES[S.id][k].length === 2) && NUM_STYLES[S.id].edge && NUM_STYLES[S.id].burst, `${S.name}: drawn numbers for each kind of damage, and a crit`);
for (const S of DMG_SKINS) ok(css.includes(`.float.skin-${S.id}`) && S.name && S.blurb.length > 15 && (S.free === true) !== (S.petals > 0), `${S.name}: drawn by the stylesheet, described, and either free or for Moonpetals`); // (2.71.0) four of them have a price now (sim/petals.js)
const w = new World({ seed: 1, mode: 'explore', cls: 'mage' }), p = w.player;
const cp = steadyRatings(w).cp;
w.command({ type: 'dmgSkin', id: 'ember' }); w.runCommands();
ok(p.dmgSkin === 'ember' && w.events.some((e) => e.type === 'dmgSkin' && e.id === 'ember'), 'a skin is worn at once');
ok(steadyRatings(w).cp === cp, 'a look only: no power');
w.command({ type: 'dmgSkin', id: 'nonsense' }); w.runCommands();
ok(p.dmgSkin === 'ember', 'an unknown skin changes nothing');
const s = w.toSave();
ok(s.dmgSkin === 'ember' && new World({ seed: 1, mode: 'explore', cls: 'mage', save: JSON.parse(JSON.stringify(s)) }).player.dmgSkin === 'ember', 'kept in the save, and loaded');
w.command({ type: 'dmgSkin', id: 'classic' }); w.runCommands();
ok(!w.toSave().dmgSkin, 'the default is the absence of one');
ok(cleanDmgSkin(5) === undefined && cleanDmgSkin('frost') === 'frost', "a save's skin is cleaned");
const old = w.toSave(); delete old.dmgSkin;
ok(!new World({ seed: 1, mode: 'explore', cls: 'mage', save: old }).player.dmgSkin, 'an old save wears the default');
ok(FRIEND_CMDS.has('dmgSkin'), 'it works online');
{
  // (2.13.1) a hit says its kind: a mage's magic, a raw share true, the rest physical
  const m = new World({ seed: 1, mode: 'explore', cls: 'mage' }); m.loadMap('greenwood');
  const e = m.enemies.find((x) => !x.dead); m.events.length = 0;
  m.hitEnemy(e, 10, { source: 'q' }); m.hitEnemy(e, 10, { source: 'finale', raw: true });
  const k = m.events.filter((x) => x.type === 'damage').map((x) => x.school);
  const w2 = new World({ seed: 1, mode: 'explore', cls: 'warrior' }); w2.loadMap('greenwood');
  const e2 = w2.enemies.find((x) => !x.dead); w2.events.length = 0; w2.hitEnemy(e2, 10, { source: 'q' });
  ok(k[0] === 'magic' && k[1] === 'true' && w2.events.find((x) => x.type === 'damage').school === undefined, 'each hit says its kind of damage (magic, true; physical unsaid)', JSON.stringify(k));
}
console.log(`dmgskins: ${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
