// How far the keep's heroes get by themselves, and with the keeper's words (Q, W, E): the deepest Night held at least 2 times in 3.
//   node tools/nightplay.mjs [stage ...]      stages: early, mid, late, end
// A keep as a player has it at each stage: heroes' levels, arms, rarity, what they wear, how far its halls are built. No keeper on the field.
import { World } from '../src/sim/world.js';
import { CONFIG } from '../src/config.js';
import { geared } from '../test/balance.mjs';
import * as K from '../src/sim/wishkeep.js';
const TEAM = [['warrior', ['cleave', 'taunt', 'ward', 'barrier']], ['archer', ['volley', 'pierce', 'chain', 'meteor']], ['mage', ['warcry', 'bash', 'mend', 'radiance']], ['rogue', ['lunge', 'whirlwind', 'fireball', 'frostnova']], ['warrior', ['taunt', 'whirlwind', 'mend', 'ward']], ['mage', ['volley', 'warcry', 'meteor', 'chain']], ['archer', ['volley', 'pierce', 'fireball', 'radiance']], ['mage', ['warcry', 'bash', 'barrier', 'mend']]];
const STAGES = {
  early: { n: 3, tier: 1, lvl: 4, gear: 3, rar: 1, wear: [6, 2], b: 0, statue: null, max: 9 },
  mid: { n: 5, tier: 3, lvl: 9, gear: 8, rar: 3, wear: [14, 4], b: 2, statue: { lvl: 15, tier: 2 }, max: 18 },
  late: { n: 6, tier: 5, lvl: 14, gear: 13, rar: 5, wear: [28, 6], b: 5, statue: { lvl: 30, tier: 4 }, max: 30 },
  end: { n: 8, tier: 5, lvl: 20, gear: 18, rar: 6, wear: [45, 6], b: 11, statue: { lvl: 46, tier: 6 }, max: 46 },
};
function night(S, L, words, seed) {
  const w = new World({ seed, mode: 'explore', cls: 'warrior', save: geared('warrior', 100, 6) });
  const p = w.player;
  p.lives = { archer: { prim: [10] }, mage: { prim: [10] }, rogue: { prim: [10] }, warrior: { prim: [10] } };
  w.command({ type: 'travel', to: 'wishkeep' }); w.runCommands(); w.step(CONFIG.TICK);
  const k = p.keep;
  Object.assign(k, { faith: 1e7, stone: 1e6, sigils: 1000, nightMax: 50, tier: S.tier });
  if (S.statue && !process.env.NOSTATUE) k.statue = { xp: 0, rest: 0, hp: 1, fells: 0, nights: 0, kit: {}, ...S.statue };
  for (const b of K.BUILD_IDS) k.btier[b] = S.b;
  k.troops = []; k.armory = [];
  let s = seed * 7 + 1; const rng = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < S.n; i++) {
    const [cls, skills] = TEAM[i];
    k.troops.push({ id: 50 + i, cls, name: 'h' + i, lvl: S.lvl, gear: S.gear, rar: S.rar, skills: S.lvl >= 6 ? skills : [skills[0], null, skills[2], null] });
    for (const slot of K.HERO_SLOTS) {
      let g = null;
      for (let j = 0; j < 400; j++) { const c = K.rollHeroGear(rng, S.wear[0], `g${i}${slot}${j}`, slot); if (c.r <= S.wear[1] && (!g || K.heroGearScore(c) > K.heroGearScore(g)) && (!g || j < 40)) g = c; }
      g.hero = 50 + i; k.armory.push(g);
    }
  }
  w.keepTroopsUp(); w.keepBuildsUp();
  w.command({ type: 'keepTide', level: L }); w.runCommands();
  for (let i = 0; i < 60 * 420; i++) {
    if (words && i % 30 === 0 && w.tide && w.tide.state === 'on') {
      const T = w.troops, foes = w.enemies.filter((e) => e.tide && !e.dead && e.state !== 'spawn');
      const hurt = T.filter((t) => t.dead || t.hp < t.maxHp * 0.5);
      if (hurt.length) w.command({ type: 'cast', slot: 'w', x: hurt[0].x, z: hurt[0].z });
      if (foes.length) { const f = foes.slice().sort((a, b) => b.maxHp - a.maxHp)[0]; w.command({ type: 'cast', slot: 'q', x: f.x, z: f.z }); }
      const b = w.keepBuilds.find((o) => o.hp > 0 && foes.some((e) => Math.hypot(e.x - o.x, e.z - o.z) < o.r + 3)); if (b) w.command({ type: 'cast', slot: 'e', x: b.x, z: b.z });
    }
    w.step(CONFIG.TICK);
    for (const e of w.events) if (e.type === 'tideEnd') return { won: e.won, fell: w.troops.length, t: i / 60 };
    w.events = [];
  }
  return { won: false };
}
export function deepest(stage, words) {
  const S = STAGES[stage]; let last = 0;
  for (let L = 1; L <= 50; L += L < 10 ? 1 : 2) {
    let won = 0; for (let s = 1; s <= 3; s++) won += night(S, L, words, s * 101 + L).won ? 1 : 0;
    if (won >= 2) last = L; else if (L > last + 3) break;
  }
  return last;
}
const which = process.argv.slice(2);
for (const st of which.length ? which : Object.keys(STAGES)) { const a = deepest(st, false), b = deepest(st, true); console.log(`${st}: heroes alone hold Night ${a}, with the keeper's words Night ${b} (this keep's own best would be about ${STAGES[st].max})`); }
