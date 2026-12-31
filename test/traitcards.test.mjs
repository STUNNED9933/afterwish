// (2.81.0) Traits as cards, and what keeps each hero standing (ui/traitcards.js, ui/traits.js). node test/traitcards.test.mjs
import { STAND } from '../src/sim/skilltree.js';
import fs from 'node:fs';
import { World } from '../src/sim/world.js';
import { CONFIG } from '../src/config.js';
import { realmHero } from '../src/sim/realmhero.js';
import { SPECS } from '../src/sim/talents.js';
import { CLASSES } from '../src/sim/classes.js';
import { CLASS_CARDS, SPEC_CARDS, cardsHtml, saveOf } from '../src/ui/traitcards.js';
import { traitsOf, traitsHtml } from '../src/ui/traits.js';
let good = 0; const bad = [], ok = (c, w) => { if (c) good++; else bad.push(w); };
for (const [k, L] of [...Object.entries(CLASS_CARDS), ...Object.entries(SPEC_CARDS)]) for (const [icon, name, line, more] of L) {
  ok(fs.existsSync(new URL(`../assets/icons/${icon}.webp`, import.meta.url)), `${k} ${name}: its picture is there (${icon})`);
  ok(line.length <= 80, `${k} ${name}: read at a glance (${line.length})`); ok(more && more.length <= 150, `${k} ${name}: the numbers, shortly (${(more || '').length})`);
}
for (const [spec, S] of Object.entries(SPECS)) {
  if (!S.perk) continue; ok(SPEC_CARDS[spec], `${spec} has cards`);
  for (const level of [40, 200]) {
    const w = new World({ seed: 3, mode: 'explore', cls: S.cls, save: realmHero({ cls: S.cls, spec, level, gear: 'typical', story: 'done' }) }); w.step(CONFIG.TICK);
    const T = traitsOf(w), html = traitsHtml(w, false, true); ok(T.length && T.every((G) => G.cards.every((c) => c[0] && c[1] && c[2])), `${spec} ${level}: every trait has a picture, a name and a line`);
    ok(!/undefined|NaN|\{\w+\}/.test(html), `${spec} ${level}: nothing missing in what is written: ${(html.match(/.{30}(undefined|NaN|\{\w+\}).{10}/) || [''])[0]}`);
    const s = saveOf(w), card = [...SPEC_CARDS[spec], ...CLASS_CARDS[S.cls]].find((c) => c[4] === 'save'); ok(!!s === !!(card || (STAND[spec] && level >= 100)) /* (2.111.2) or what the 4th Job gave them */, `${spec}: what keeps them standing is by the health bar`); if (s) ok(Number.isFinite(s.left) && s.total > 0 && typeof s.ready === 'boolean', `${spec}: and knows how it stands`);
  }
}
{ // a Berserker's last breath: ready, spent, counting
  const w = new World({ seed: 3, mode: 'explore', cls: 'warrior', save: realmHero({ cls: 'warrior', spec: 'berserker', level: 60, gear: 'typical', story: 'done' }) }), p = w.player; w.step(CONFIG.TICK);
  ok(!saveOf(w).ready && !saveOf(w).now, '(2.85.0) not without his Rage'); p.rage = 8; p.rageAt = w.time; w.step(CONFIG.TICK); p.hp = p.stats.maxHp * 0.3; ok(saveOf(w).ready && saveOf(w).now, 'Enraged, and low, it is what stands between'); w.takeDamage(p.stats.maxHp, null);
  ok(p.hp >= 1 && !p.dead && !saveOf(w).ready && saveOf(w).left > 29, `it held: ${p.hp}, back in ${saveOf(w).left}`);
}
ok(cardsHtml(SPEC_CARDS.berserker, { kit: null }).includes('Q'), 'before there is a kit, a key is named'); ok(Object.keys(CLASS_CARDS).every((c) => CLASSES[c]), 'every class named is one');
for (const b of bad) console.log('FAIL', b); console.log(`traitcards: ${good} passed, ${bad.length} failed`); process.exit(bad.length ? 1 : 0);
