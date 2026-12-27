// (2.64.0) The Feat of the Month. Ko Ko, 26 December 2026: "i am worried about long periods during content where eager players will run out of things to play". One thing to
// do well each month, picked by the calendar with nobody having to release it, the same for everyone. It is about how you fight, never what you fight with: "I don't really want
// to force players to play classes that are not their main", so every one can be done on the hero you already play, at that hero's own level.
//
//   three ranks a feat     Bronze: its title. Silver: the month's weapon glow. Gold: a star on the title.
//   what they give         a look, and nothing else: no attack, no health (shop.js LOOK_STATS), so a month missed leaves nobody behind
//   the board              each account's best of the month, on the server (accounts.mjs featTop)
//
// (2.77.4) It is done in the Echo Gauntlet. Ko Ko, 28 December 2026: "the this month feat is weird and easily abused if it is any boss in a room that counts (players will simply go to the easiest one, and we
// can't approve all the bosses)". The Gauntlet's six are the week's, the same for everyone, each at the hero's own level and fitted to it, so there is no easy one to go to. A score from before (`v` 1, made on any
// boss) is put away; a rank won with it is kept. The clock is read here as the Boss Hall reads its day.
import { stream } from './gauntlet.js';
import { MONTHS, MONTH_GLOWS } from './monthnames.js';
export { MONTHS, MONTH_GLOWS };

export const FEAT = { from: 60, early: 120, v: 2 };
export const RANKS = ['', 'Bronze', 'Silver', 'Gold'];
/** What a month can ask. `better`: 'low' or 'high'. `ranks`: the score for Bronze, Silver and Gold. `unit`: how a score is said. */
export const FEATS = {
  light: { name: 'Light Feet', better: 'low', ranks: [60, 30, 12], says: 'Clear all six floors of the Echo Gauntlet, taking as few blows as you can on the way.', unit: (n) => `${n} blow${n === 1 ? '' : 's'} taken`, goal: (n) => `${n} blows or fewer in one full run` },
  steel: { name: 'Steel Answer', better: 'high', ranks: [25, 45, 70], says: 'Parry the bosses of the Echo Gauntlet as often as you can in one run. Only the first two minutes of each fight count.', unit: (n) => `${n} parr${n === 1 ? 'y' : 'ies'}`, goal: (n) => `${n} parries in one run` },
  dry: { name: 'Dry Throat', better: 'high', ranks: [2, 4, 6], says: 'Go up the Echo Gauntlet without drinking a health potion.', unit: (n) => `${n} floor${n === 1 ? '' : 's'}`, goal: (n) => `${n} floors in one run, before the first potion` },
  clean: { name: 'Clean Hands', better: 'high', ranks: [2, 4, 6], says: 'Beat the bosses of the Echo Gauntlet with grade S.', unit: (n) => `${n} at grade S`, goal: (n) => `${n} floors at grade S in one run` },
  streak: { name: 'Still Standing', better: 'high', ranks: [6, 12, 24], says: 'Beat the bosses of the Echo Gauntlet one after another without being knocked out. The row goes on from run to run.', unit: (n) => `${n} in a row`, goal: (n) => `${n} in a row` },
  echo: { name: 'Down and Down', better: 'high', ranks: [6, 18, 36], says: 'Climb the Echo Gauntlet. Every floor of the depth you reach counts, and six for each depth above it.', unit: (n) => `depth ${Math.floor((n - 1) / 6) + 1}, floor ${((n - 1) % 6) + 1}`, goal: (n) => `all six floors at depth ${n / 6}` },
};
export const FEAT_IDS = Object.keys(FEATS);
/** A month as a number that only grows: years x 12 + month (0 to 11), by the UTC calendar. */
export const monthOf = (ms) => { const d = new Date(ms); return d.getUTCFullYear() * 12 + d.getUTCMonth(); };
export const monthName = (m) => MONTHS[m % 12];
/** When a month ends. */
export const monthEnds = (m) => Date.UTC(Math.floor(m / 12), (m % 12) + 1, 1);
/** The half year's order: all six, shuffled, and never the one that ended the half before it. */
const FIRST = 2026 * 2 + 1; // (the second half of 2026)
function order(half) {
  const mix = (h) => { const r = stream(h * 6151 + 29), a = FEAT_IDS.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  let a = mix(Math.min(half, FIRST));
  for (let h = FIRST + 1; h <= half; h++) { const last = a[5]; a = mix(h); if (a[0] === last) a = [...a.slice(1), a[0]]; }
  return a;
}
/** The feat of a month: { id, month, ...FEATS[id] }. */
export function featOf(month) { const id = order(Math.floor(month / 6))[month % 6]; return Object.assign({ id, month }, FEATS[id]); }
/** Is one score better than another (null: none yet)? */
export const featBetter = (id, a, b) => a != null && (b == null || (FEATS[id].better === 'low' ? a < b : a > b));
/** The rank a score reaches: 0 (none) to 3 (Gold). */
export function featRank(id, score) {
  if (score == null || !FEATS[id]) return 0;
  let r = 0;
  FEATS[id].ranks.forEach((n, i) => { if (FEATS[id].better === 'low' ? score <= n : score >= n) r = i + 1; });
  return r;
}

/** A hero's record, as saved: { month, score, run, at } of the month, and `won`: the best rank in each feat, ever. */
export function cleanFeat(raw) {
  const n = (v, hi) => Math.max(0, Math.min(hi, Math.floor(Number(v) || 0))), now = !!raw && raw.v === FEAT.v, out = { v: FEAT.v, month: n(raw && raw.month, 1e6), score: now && raw.score != null && Number.isFinite(Number(raw.score)) ? n(raw.score, 1e5) : null, run: n(now && raw.run, 1e5), won: {} };
  for (const id of FEAT_IDS) { const r = n(raw && raw.won && raw.won[id], 3); if (r) out.won[id] = r; }
  return out;
}

export const featMethods = {
  featMonth() { return this.featMonthNow != null ? this.featMonthNow : monthOf(Date.now()); },
  /** This hero's record, turned over to the month it is now. */
  featNow() {
    const p = this.player, m = this.featMonth();
    if (!p.feat || p.feat.month !== m || p.feat.v !== FEAT.v) p.feat = Object.assign(cleanFeat(p.feat), { v: FEAT.v, month: m, score: null, run: 0 });
    return p.feat;
  },
  /** A floor of the Gauntlet fell: `F`, the fight's record (bossing.js bossResult), and its grade. The run's own count (p.gFeat) starts with the run. */
  featBoss(e, F, grade, room) {
    const p = this.player;
    if (this.trial || this.practice || p.level < FEAT.from || !room || !e.gauntlet || !p.gEnter || p.gEnter.world || (this.gRun && this.gRun.world)) return null;
    const R = this.featNow(), f = featOf(R.month), G = p.gFeat && p.gFeat.of === p.gEnter ? p.gFeat : (p.gFeat = { of: p.gEnter, n: 0, hits: 0, early: 0, dry: 0, wet: false, s: 0 });
    G.n++; G.hits += F.hits || 0; G.early += F.early || 0; if (F.pots) G.wet = true; else if (!G.wet) G.dry++; if (grade === 'S') G.s++;
    if (f.id === 'light') return { id: f.id, score: G.hits, best: R.score, rank: featRank(f.id, R.score), nb: false, sofar: G.n }; // (it counts when all six are down: featGauntlet)
    if (f.id === 'steel') return this.featScore(f, G.early);
    if (f.id === 'dry') return G.dry ? this.featScore(f, G.dry) : null;
    if (f.id === 'clean') return G.s ? this.featScore(f, G.s) : null;
    if (f.id === 'streak') { R.run = F.downs ? 1 : R.run + 1; return this.featScore(f, R.run); }
    return null;
  },
  /** A Gauntlet run ended: `floors` cleared at `depth`. */
  featGauntlet(depth, floors) {
    const p = this.player;
    if (p.level < FEAT.from || !(floors > 0)) return;
    const f = featOf(this.featNow().month), G = p.gFeat;
    if (f.id === 'light' && G && G.of === p.gEnter && G.n >= 6 && floors >= 6) this.featScore(f, G.hits);
    if (f.id === 'echo') this.featScore(f, (depth - 1) * 6 + floors);
  },
  /** Knocked out by a boss in its room: the row is over. */
  featDown() { const p = this.player; if (p.feat && p.feat.month === this.featMonth()) p.feat.run = 0; },
  /** A score made: kept if it is the month's best, and any rank it reaches for the first time is given. Returns { id, score, best, rank }. */
  featScore(f, score) {
    const p = this.player, R = this.featNow(), was = featRank(f.id, R.score), nb = featBetter(f.id, score, R.score);
    if (nb) R.score = score;
    const rank = featRank(f.id, R.score);
    if (rank > was) {
      R.won[f.id] = Math.max(R.won[f.id] || 0, rank);
      if (rank >= 2) this.unlockGlow('month' + ((R.month % 12) + 1));
      this.emit('featRank', { id: f.id, name: f.name, rank, score: R.score, month: R.month, hero: this.cur ? this.cur.pid : 0 });
    }
    return { id: f.id, score, best: R.score, rank, nb };
  },
};
