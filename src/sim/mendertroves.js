// (2.78.4) The Mender's three collections (sim/troves.js holds the rest, and everything they share). Each is won by the rule its path is built on, so a player who has learned the path already knows how:
//   whalesinger   The Shell Shelf      a calf of light has surfaced alone: keep it between you and your whale until it has heard you both
//   soulstitcher  The Mending Basket   somebody's keepsake came apart, and its scraps are caught on the enemies here: sew them all together at once
//   dawnwing      The Quiet Bells      an old bell that nobody has rung for years: come down on it with your wings open
import { dHypot } from './dmath.js';
import { onS } from './menderstory.js';

const LOW = ['greenwood', 'fen', 'ridge', 'keep'], HIGH = ['spire', 'maw'], TOP = ['sanctum', 'asterfell', 'wilds']; void LOW;
const it = (id, name, rarity, maps, text, o = {}) => ({ id, name, rarity, maps, text, ...o });
export const M_WAYS = {
  // hear: seconds it must lie between the two of you, how near that line, how far either may be, seconds in all
  hear: { need: [3, 4, 5, 6, 7], near: 2.2, reach: 16, secs: 150 },
  // stitch: how many enemies carry a scrap, seconds
  stitch: { need: [2, 3, 3, 4, 5], secs: 150, reach: 26 },
  // toll: how many times it must be rung, how near she must come down, seconds between two
  toll: { need: [1, 2, 2, 3, 3], near: 3.6, again: 0.5, secs: 150 },
};
export const M_TROVES = onS({
  whalesinger: {
    title: 'Keeper of Small Seas', name: 'The Shell Shelf', noun: 'shell', nouns: 'shells', stat: 'haste', method: 'hear', color: '#8ae8ff',
    how: 'A calf of light has surfaced here, all alone. Stand so that it lies between you and your whale, until it has heard you both, and it leaves you a shell with its song inside.',
    items: [
      it('periwinkle', 'Plain periwinkle', 0, ['greenwood', 'fen'], 'The sort every child brings home in a bucket. Hold it to your ear and somebody is humming.'),
      it('lampwhelk', "The lamp-keeper's whelk", 0, ['ridge', 'keep'], 'It sat on the sill of a lighthouse for thirty years, and it has learned to hum in time with the lamp.'),
      it('winterclam', 'Winter clam', 1, ['frost', 'fen'], 'Shut tight against the cold. On a warm hand it opens, and sings about ice.'),
      it('duneconch', 'Dune conch', 1, ['dunes', 'hollow'], 'There has been no sea here for ten thousand years. The conch has not been told.'),
      it('stormnautilus', 'Storm nautilus', 2, HIGH, 'Every room in it holds a different storm. The smallest is only drizzle.'),
      it('gloamcowrie', 'Gloam cowrie', 2, ['hollow', 'spire'], 'It has two songs, and sings the second one only when you have put it down.'),
      it('drownedbell', 'The Drowned Trumpet', 3, TOP, 'It was blown once, to call a whole fleet home. They are still on their way.'),
      it('firstsong', 'The First Song', 4, ['asterfell', 'wilds'], 'Before anybody had words, something sang this so as not to be alone. It worked.', { tier: 3 }),
    ],
  },
  soulstitcher: {
    title: 'Mender of Small Things', name: 'The Mending Basket', noun: 'keepsake', nouns: 'keepsakes', stat: 'critDmg', method: 'stitch', color: '#ff8aa4',
    how: "Somebody's keepsake has come apart, and its scraps are caught on the enemies here. Sew all of them together at once, and the scraps come home along the thread.",
    items: [
      it('mitten', 'One red mitten', 0, ['greenwood', 'ridge'], 'The other one is warm and safe somewhere, and wondering.'),
      it('ragrabbit', 'A rag rabbit', 0, ['fen', 'keep'], 'One ear has been sewn back on four times, by four different people.'),
      it('sailcloth', 'A square of sailcloth', 1, ['dunes', 'frost'], 'A letter is stitched into it, in a knot only two people could read.'),
      it('weddingveil', 'Half a wedding veil', 1, ['frost', 'hollow'], 'They cut it in two so that each of them would have to come back.'),
      it('companyflag', "A company's flag", 2, HIGH, 'Forty names on the hem. The last is in different thread, and very small.'),
      it('stagecoat', "The clown's best coat", 2, ['spire', 'hollow'], 'Every patch on it is a town where nobody laughed. There are only three patches.'),
      it('queensquilt', "The nursery quilt", 3, TOP, 'It was made for a bed in a white room. One corner has been held so often that the pattern is gone.'),
      it('firstthread', 'The First Thread', 4, ['asterfell', 'sanctum'], 'It has no ends. Somebody looked, for most of a lifetime, and was very happy.', { tier: 3 }),
    ],
  },
  dawnwing: {
    title: 'Who Woke the Bells', name: 'The Quiet Bells', noun: 'bell', nouns: 'bells', stat: 'as', method: 'toll', color: '#ffe08a',
    how: 'An old bell stands here that nobody has rung for years. Strike until your wings are open, then come down on it: with Alight, Snatch or Noonfall.',
    items: [
      it('goatbell', 'A goat bell', 0, ['greenwood', 'ridge'], 'Dented on one side, where the goat did not agree.'),
      it('schoolbell', 'The school bell', 0, ['fen', 'keep'], 'It has only ever meant two things, and one of them was wonderful.'),
      it('fogbell', 'A fog bell', 1, ['frost', 'fen'], 'Rung by hand, all night, by somebody who could not see whether it was helping.'),
      it('caravanbell', 'The last camel’s bell', 1, ['dunes', 'hollow'], 'The one at the back wears it, so that the one in front knows nobody is missing.'),
      it('firebell', 'A fire bell', 2, HIGH, 'It is cracked from being rung too hard. Everybody got out.'),
      it('glassbell', 'A bell of glass', 2, ['spire', 'frost'], 'It can be rung once. Nobody has been sure enough yet.'),
      it('dawnbell', 'The Morning Bell of the Cloudgate', 3, TOP, 'They rang it to tell the sun it could come up. One day they overslept, and it came up anyway, and nobody ever said so.'),
      it('silentbell', 'The Bell That Was Never Hung', 4, ['asterfell', 'wilds'], 'It was cast for a naming day. The day was never finished.', { tier: 3 }),
    ],
  },
});

const near2 = (x, z, a, b, c, d) => { const vx = c - a, vz = d - b, L = vx * vx + vz * vz, k = L ? Math.max(0, Math.min(1, ((x - a) * vx + (z - b) * vz) / L)) : 0; return { d: dHypot(x - a - vx * k, z - b - vz * k), k }; };

export const menderTroveMethods = {
  // ---- the Whalesinger's calf -----------------------------------------------------------------------------------------
  trove_hearStart(on, I) {
    const at = this.troveSpot(8);
    Object.assign(on, { x: at.x, z: at.z, need: M_WAYS.hear.need[I.rarity], n: 0, h: 0, t: M_WAYS.hear.secs, seen: false });
  },
  trove_hearTick(on, p, dt) {
    const W = p.whale, H = M_WAYS.hear; on.seen = false;
    if (!W || p.dead || W.under > this.time) return;
    const L = near2(on.x, on.z, p.x, p.z, W.x, W.z);
    if (L.d > H.near || L.k <= 0.03 || L.k >= 0.97 || dHypot(p.x - on.x, p.z - on.z) > H.reach || dHypot(W.x - on.x, W.z - on.z) > H.reach) return;
    on.seen = true; on.h += dt; // (kept when the line is lost: it has heard what it has heard)
    const n = Math.min(on.need, Math.floor(on.h));
    if (n > on.n) { on.n = n; this.emit('trove', { what: 'step', kind: 'hear', n, need: on.need, x: on.x, z: on.z }); if (n >= on.need) this.troveWin(on.x, on.z); }
  },
  // ---- the Soulstitcher's scraps --------------------------------------------------------------------------------------
  /** Enemies near who carry nothing: the nearest first. */
  stitchFits(on, p) {
    return this.enemies.filter((o) => o && !o.dead && o.def && !o.def.boss && !o.def.dummy && !o.wyrmId && !o.trove && o.summoner == null && o.state !== 'spawn' && o.def.ai !== 'static' && dHypot(o.x - p.x, o.z - p.z) <= M_WAYS.stitch.reach)
      .sort((a, b) => dHypot(a.x - p.x, a.z - p.z) - dHypot(b.x - p.x, b.z - p.z) || a.id - b.id);
  },
  trove_stitchStart(on, I, near) {
    on.need = M_WAYS.stitch.need[I.rarity]; on.t = M_WAYS.stitch.secs; on.n = 0; on.ids = []; on.like = near && near.def && !near.def.boss ? near.type : null;
    this.stitchFill(on, this.player);
    if (!on.ids.length) return false;
    const e = this.enemyById(on.ids[0]); Object.assign(on, { x: e.x, z: e.z });
  },
  /** As many carry a scrap as there are scraps: those near, and with too few of them, more of their kind come. */
  stitchFill(on, p) {
    const F = this.stitchFits(on, p);
    while (on.ids.length < on.need) {
      let e = F.shift();
      if (!e) { const at = on.like ? this.troveSpot(9 + on.ids.length, p) : null, S = at && this.troveFoe(on.like, at.x, at.z, null); if (!S) break; e = S.e; }
      e.trove = true; e.troveScrap = e.maxHp; e.maxHp *= 40; e.hp *= 40; on.ids.push(e.id); // (it takes the needle as long as it must, and shows what it takes)
    }
  },
  trove_stitchTick(on, p) {
    // (one that fell anyway, to a friend or a fire, or was left behind: its scrap catches on somebody else)
    on.ids = on.ids.filter((id) => { const e = this.enemyById(id), ok = e && !e.dead && dHypot(e.x - p.x, e.z - p.z) <= M_WAYS.stitch.reach + 14; if (!ok && e) this.scrapOff(e); return ok; });
    if (on.ids.length < on.need && !(on.fillAt > this.time)) { on.fillAt = this.time + 1; this.stitchFill(on, p); }
    const L = on.ids.map((id) => this.enemyById(id)), n = L.filter((e) => this.isSewn(e)).length;
    if (L.length) { const f = L.find((e) => !this.isSewn(e)) || L[0]; on.x = f.x; on.z = f.z; }
    if (n !== on.n) { const up = n > on.n; on.n = n; if (up) this.emit('trove', { what: 'step', kind: 'stitch', n, need: on.need, x: on.x, z: on.z }); }
    if (L.length >= on.need && n >= on.need) this.troveWin(p.x, p.z);
  },
  /** Its scrap taken, it is what it was before, as hurt as it is. */
  scrapOff(e) { const m = e.troveScrap; e.trove = false; e.troveScrap = 0; if (m > 0 && !e.dead) { e.hp = Math.max(1, Math.round((e.hp / e.maxHp) * m)); e.maxHp = m; } },
  /** (troveClear) nobody carries anything any more. */
  stitchClear(on) { for (const id of on.ids || []) { const e = this.enemyById(id); if (e) this.scrapOff(e); } },
  // ---- the Dawnwing's bell --------------------------------------------------------------------------------------------
  trove_tollStart(on, I) {
    const at = this.troveSpot(9);
    Object.assign(on, { x: at.x, z: at.z, need: M_WAYS.toll.need[I.rarity], n: 0, t: M_WAYS.toll.secs });
  },
  trove_tollTick(on) { if (on.won) this.troveWin(on.x, on.z); },
  /** (menderkit landed) she has come down at (x, z) with `n` steps of Lift. */
  troveToll(x, z, n) {
    const on = this.troveOn; if (!on || on.kind !== 'toll' || !this.cur || this.cur.pid !== on.pid || on.nextAt > this.time || dHypot(x - on.x, z - on.z) > M_WAYS.toll.near) return;
    if (!(n > 0)) return void this.emit('trove', { what: 'step', kind: 'toll', soft: true, x: on.x, z: on.z });
    on.nextAt = this.time + M_WAYS.toll.again; on.n++;
    this.emit('trove', { what: 'step', kind: 'toll', n: on.n, need: on.need, x: on.x, z: on.z });
    if (on.n >= on.need) on.won = true;
  },
};
