// (2.72.0) How each skill strikes. Ko Ko, 27 December 2026: "I would like skills to have different hit effects. The hit sounds greatly enhance the satisfaction of hitting enemies", and "I also want
// skills to do more lines of damage (total dmg can be the same), rather than just 1. Longer cd skills should have more lines, and each line should do more."
// A style is one thing seen (render/hitfx.js STYLE) and one thing heard (assets/sfx/hb_<style>): the blow of a skill and its sound are always the same thing. Each path has the ones its weapon can make.
export const HIT_STYLES = ['slash', 'cross', 'pierce', 'slam', 'claw', 'star', 'petal', 'shard', 'ring', 'gust', 'flame', 'splash', 'ley', 'shot', 'thorn'];
const KEYS = ['basic', 'q1', 'q2', 'q3', 'w', 'r', 'z', 'x', 'c', 'b1', 'b2', 'b3', 'e', 'en1', 'en2', 'fifth'];
const T = {
  warrior: 'slash slash cross slam slash slam ring claw slam slash claw ring gust slam flame slam',
  archer: 'pierce pierce gust slam pierce shot thorn gust pierce shot gust star gust shot flame slam',
  rogue: 'slash cross slash star cross petal pierce cross slash star claw petal gust cross slam petal',
  mage: 'ley ley star flame ring slam pierce star ley shard flame ring gust ley slam flame',
  mender: 'ring ring star slam ring splash pierce star ring gust splash petal gust ring slam star',
  berserker: 'claw claw slash slam claw flame slash slam claw ring slam flame gust slam claw flame',
  bulwark: 'ring ring slam star slam ring slash ring slam star ring flame gust star slam ring',
  samurai: 'petal petal slash cross slash petal gust cross star petal slash slam gust cross petal slam',
  sharpshooter: 'pierce pierce shot flame shot slam pierce thorn shot flame star slam gust shot flame slam',
  windrunner: 'gust pierce gust star gust slam pierce thorn gust star petal gust gust gust slam star',
  grovekeeper: 'thorn thorn pierce slam petal thorn pierce gust thorn splash slam star gust thorn splash slam',
  assassin: 'cross cross claw slam cross petal pierce slash claw star cross slam gust claw cross slam',
  shadowdancer: 'star star cross petal slash petal pierce star cross shard petal slam gust petal star slam',
  corsair: 'shot shot slash slam shot splash pierce claw shot slam splash star gust shot slam splash',
  pyromancer: 'flame flame star slam flame flame pierce claw flame slam ring star gust flame slam flame',
  frostbinder: 'shard shard pierce slam shard ring pierce star shard gust slam petal gust shard slam shard',
  leymage: 'ley ley star slam ring ley pierce star ley shard slam flame gust ley slam ley',
  whalesinger: 'splash splash ring slam splash slam pierce gust splash star ring slam gust splash slam splash',
  soulstitcher: 'pierce pierce cross claw petal cross pierce star cross claw petal slam gust pierce cross claw',
  dawnwing: 'star slash star flame gust flame pierce star petal ring gust flame gust star flame slam',
};
const TABLE = Object.fromEntries(Object.entries(T).map(([k, v]) => [k, Object.fromEntries(v.split(' ').map((s, i) => [KEYS[i], s]))]));
export const HIT_KEYS = KEYS;
export const styleTable = (who, cls) => TABLE[who] || TABLE[cls] || TABLE.warrior;
/** `src`: the skill's key, as the world tells it ('basic', 'q' with its blow `qn`, 'w'...). */
export function hitStyle(who, cls, src, qn = 1) {
  const R = styleTable(who, cls); if (!src || src === 'basic') return R.basic;
  return R[src === 'q' ? 'q' + Math.max(1, Math.min(3, qn || 1)) : src] || R.w;
}

/** How many lines a skill's whole blow is, by how long its key takes to come back (seconds, before any haste). */
export function linesOf(src, def, qn = 1) {
  if (!src || src === 'basic') return 1;
  if (src === 'q') return [2, 3, 5][Math.max(1, Math.min(3, qn || 1)) - 1];
  if (src === 'fifth') return 15;
  const cd = (def && def.cd) || 8;
  return src === 'r' || (def && def.ult) || cd >= 60 ? 12 : cd >= 30 ? 10 : cd >= 18 ? 8 : cd >= 11 ? 6 : cd >= 7 ? 5 : 4;
}
/** One amount in n lines that add up to it exactly, no two quite alike, the last the largest. rnd: 0..1. */
export function splitLines(amount, n, rnd = Math.random) {
  amount = Math.round(amount); n = Math.max(1, Math.min(n, amount || 1));
  if (n === 1) return [amount];
  const w = Array.from({ length: n }, (_, i) => 0.86 + rnd() * 0.28 + (i === n - 1 ? 0.3 : 0)), sum = w.reduce((a, b) => a + b, 0), out = w.map((x) => Math.max(1, Math.floor((amount * x) / sum)));
  out[n - 1] += amount - out.reduce((a, b) => a + b, 0);
  return out;
}
/**
 * How many of a skill's lines each of its hits carries. A skill that strikes once shows them all in that blow; one that already strikes six times (a storm, a barrage) shares them out, so a long
 * skill is a long roll of numbers and never a wall of them. It learns how often each skill strikes the same enemy as you play.
 */
export class LineShare {
  constructor() { this.per = new Map(); this.now = new Map(); }
  cast(src) { const c = this.now.get(src); if (c) { let m = 0; for (const v of c.values()) m = Math.max(m, v.hits); if (m) { const o = this.per.get(src); this.per.set(src, o ? o * 0.5 + m * 0.5 : m); } } this.now.set(src, new Map()); }
  take(src, id, want) {
    if (want <= 1) return 1;
    let c = this.now.get(src); if (!c) this.now.set(src, (c = new Map()));
    const v = c.get(id) || { hits: 0, lines: 0 }; v.hits++;
    const each = Math.max(1, Math.round(want / Math.max(1, this.per.get(src) || 1)));
    const n = v.lines + each > want * 1.5 ? 1 : each; v.lines += n; c.set(id, v); if (c.size > 80) c.clear();
    return n;
  }
}
