// (2.113.0) How much of a typical hero's health one ordinary blow takes, on every map from FROM (100) up: each kind of enemy's hardest attack, unblocked, on a hero of the map's own level (sim/realmhero.js), as a percentage. levels200.js FIELD_DMG is set from it.
//   node tools/blowshare.mjs     FROM=160
import path from 'node:path';
const S = path.resolve(new URL('../src/sim', import.meta.url).pathname) + '/', { World } = await import(S + 'world.js'), { MAPS } = await import(S + 'maps.js'), { SPECS } = await import(S + 'talents.js'), { realmHero } = await import(S + 'realmhero.js');
export function blowShare(from = 100, specs = ['samurai', 'pyromancer']) {
  const maps = Object.entries(MAPS).filter(([, m]) => m.level >= from && m.roster && Object.keys(m.roster).length && !m.bossOnly && !m.lairOf && !m.safe && m.portals && m.portals.length).sort((a, b) => a[1].level - b[1].level), rows = [];
  for (const [id, m] of maps) {
    const got = {};
    for (const spec of specs) {
      const w = new World({ seed: 5, mode: 'explore', cls: SPECS[spec].cls, save: realmHero({ cls: SPECS[spec].cls, spec, level: m.level, seed: 2 }) }); w.loadMap(id, m.portals[0].to);
      for (let i = 0; i < 30; i++) w.step(1 / 60);
      const p = w.player, seen = new Set();
      for (const e of w.enemies) {
        if (e.def.boss || e.def.thief || e.elite || e.rare || seen.has(e.type)) continue; seen.add(e.type); let most = 0;
        for (const a of e.def.attacks || []) { p.hp = p.stats.maxHp; p.dead = false; w.hitPlayer((a.dmg || 0) * e.dmgMult, { parryable: false, src: e, noParry: true, held: true }); most = Math.max(most, (p.stats.maxHp - Math.max(0, p.hp)) / p.stats.maxHp); p.dead = false; p.hp = p.stats.maxHp; }
        if (most > 0) (got[e.type] ||= []).push(most);
      }
    }
    rows.push({ id, level: m.level, by: Object.fromEntries(Object.entries(got).map(([k, v]) => [k, v.reduce((a, b) => a + b, 0) / v.length])) });
  }
  return rows;
}
export const middle = (r) => { const v = Object.values(r.by); return v.reduce((a, b) => a + b, 0) / Math.max(1, v.length); };
if (process.argv[1] && process.argv[1].endsWith('blowshare.mjs')) for (const r of blowShare(Number(process.env.FROM) || 100)) console.log(String(r.level).padEnd(4), r.id.padEnd(15), `${(100 * middle(r)).toFixed(0)}%`.padEnd(5), Object.entries(r.by).map(([k, v]) => `${k} ${(100 * v).toFixed(0)}`).join(', '));
