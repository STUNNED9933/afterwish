// (2.47.0) The last breath: some monsters leave something behind as they fall.
//
// Measured, 24 December 2026 (test/ttk.mjs): an ordinary monster of a hero's own level lives between 0.2 and 0.9 of a
// second, at every level. Its moves need half a second or more to wind up, so a hunter all but never sees them, and one
// land's monsters play like the next's. What a hunter does see, some forty times a minute, is one falling. So that is
// where these differ: a Slagborn bursts and takes its neighbours along, a Moor-Light goes out and the rest come to see.
// Which one you strike first, and where it stands, starts to matter; and one burst can set off the next (Ko Ko, 9 Dec:
// "i am heavily invested in chain effect skills as it makes the combat experience so much more fun and interesting").
//
//   burst   a moment later it goes off: ordinary monsters near it lose half their health (so two bursts fell a pack)
//   spark   it leaps to the three nearest: a third of their health each
//   lure    everything ordinary round about is drawn to the spot where it fell
//   gust    whoever felled it runs faster for a few seconds: on to the next pack
//   dew     whoever felled it mends a little
//
// Rules that keep it honest: only out in the world, from level 8 (the first lands stay simple); never from a boss, a
// summoned thing or a kill that was not a hero's; never a hair off a boss or an elite; it never hurts a hero.
import { dHypot, dAtan2, dCos, dSin } from './dmath.js';
import { ENEMIES } from './defs.js';

export const BREATH = {
  from: 8, // the monster's level
  burst: { delay: 0.28, r: 4.2, share: 0.5 },
  spark: { delay: 0.12, r: 8, n: 3, share: 0.34 },
  lure: { delay: 0.1, r: 12, gap: 1.6 },
  gust: { secs: 3, speed: 0.22 },
  dew: { heal: 0.04 },
};

/** Which monsters, and what: `fx` is the look of it (render/breathfx.js). About one kind of monster in each land. */
export const BREATHS = {
  // the road
  spitter: ['burst', 'sick'], imp: ['burst', 'ember'], shaman: ['lure', 'frost'], sporecap: ['burst', 'spore'], wraith: ['spark', 'violet'],
  wishling: ['dew', 'wish'], thornhog: ['burst', 'thorn'], acolyte: ['lure', 'violet'], inkwraith: ['burst', 'ink'], hourglass: ['gust', 'sand'], hush: ['lure', 'ink'],
  // Caelum
  wishmote: ['gust', 'wish'], cantor: ['spark', 'gold'],
  // the Far Lands
  gullwing: ['gust', 'feather'], tidewife: ['lure', 'water'], sapwasp: ['dew', 'honey'], resinbloom: ['burst', 'honey'], giltstag: ['gust', 'gold'],
  wisp: ['lure', 'lamp'], slagborn: ['burst', 'ember'], orecrawler: ['spark', 'gold'], lampthief: ['lure', 'lamp'],
  reedwife: ['dew', 'water'], heron: ['gust', 'feather'], reflection: ['spark', 'glass'], coinback: ['burst', 'gold'], goldleech: ['dew', 'honey'],
  kitehawk: ['gust', 'feather'], cloudwisp: ['spark', 'storm'], pilgrim: ['dew', 'wish'], carrion: ['gust', 'sand'], marrowwight: ['burst', 'bone'],
};

const pct = (v) => Math.round(v * 100) + '%';
/** What a kind of monster's page says it leaves (ui/casebook.js), or null. */
export function breathText(type) {
  const b = BREATHS[type];
  if (!b) return null;
  return {
    burst: `Bursts a moment after it falls. Ordinary monsters within ${BREATH.burst.r} m lose ${pct(BREATH.burst.share)} of their health, and one burst can set off another.`,
    spark: `Its spark leaps to the ${BREATH.spark.n} nearest ordinary monsters for ${pct(BREATH.spark.share)} of their health.`,
    lure: `Ordinary monsters within ${BREATH.lure.r} m are drawn to the spot where it falls.`,
    gust: `Whoever fells it moves ${pct(BREATH.gust.speed)} faster for ${BREATH.gust.secs} seconds.`,
    dew: `Mends whoever fells it for ${pct(BREATH.dew.heal)} of their health.`,
  }[b[0]];
}
export const BREATH_NAMES = { burst: 'Last breath: burst', spark: 'Last breath: spark', lure: 'Last breath: lure', gust: 'Last breath: gust', dew: 'Last breath: dew' };

const ordinary = (o) => !o.dead && o.state !== 'spawn' && !o.def.boss && !o.def.dummy && !o.elite && !o.rare && !o.trove && !o.wyrmId && !o.def.thief && !o.def.static && o.def.ai !== 'static' && !(o.offerT > 0) && !o.lairHold && !o.lightShield;

export const breathMethods = {
  /** A monster has fallen to a hero (killEnemy; `this.cur` is whoever felled it). */
  lastBreath(e, source) {
    const b = BREATHS[e.type], p = this.player;
    if (!b || !source || source === 'troop' || source === 'breach' || !p || p.dead) return;
    if (this.mode !== 'explore' || this.trial || e.tide || e.summoner || e.def.boss || !this.map || (e.level || 0) < BREATH.from) return;
    const [kind, fx] = b;
    if (kind === 'gust') { p.gustT = BREATH.gust.secs; this.emit('breath', { k: 'gust', fx, x: e.x, z: e.z, tx: p.x, tz: p.z }); return; }
    if (kind === 'dew') { this.emit('breath', { k: 'dew', fx, x: e.x, z: e.z, tx: p.x, tz: p.z }); this.healPlayer(p.stats.maxHp * BREATH.dew.heal, true); return; }
    (this.breaths || (this.breaths = [])).push({ kind, fx, x: e.x, z: e.z, id: e.id, t: BREATH[kind].delay, pid: this.cur.pid, map: this.map.id });
    this.emit('breath', { k: 'swell', kind, fx, x: e.x, z: e.z, r: BREATH[kind].r, dur: BREATH[kind].delay });
  },

  stepBreaths(dt) {
    if (!this.breaths || !this.breaths.length) return;
    const due = [], keep = [];
    for (const b of this.breaths) { b.t -= dt; (b.t <= 0 ? due : keep).push(b); }
    this.breaths = keep; // (what these set off is added to it, for a later step)
    for (const b of due) {
      if (!this.map || b.map !== this.map.id) continue;
      const h = this.heroByPid(b.pid);
      if (h && h.player) this.as(h, () => this.breathGo(b));
    }
  },

  breathGo(b) {
    const B = BREATH[b.kind], near = [];
    for (const o of this.enemies) if (o.id !== b.id && ordinary(o)) { const d = dHypot(o.x - b.x, o.z - b.z); if (d <= B.r + (o.radius || 0)) near.push([d, o]); }
    near.sort((m, n) => m[0] - n[0] || m[1].id - n[1].id);
    if (b.kind === 'lure') {
      for (const [d, o] of near) { const g = Math.max(0, d - B.gap), a = dAtan2(b.z - o.z, b.x - o.x); o.kx = dCos(a) * g * 9; o.kz = dSin(a) * g * 9; }
      this.emit('breath', { k: 'lure', fx: b.fx, x: b.x, z: b.z, r: B.r, pts: near.slice(0, 10).map(([, o]) => [o.x, o.z]) });
      return;
    }
    const hit = b.kind === 'spark' ? near.slice(0, B.n) : near;
    this.emit('breath', { k: b.kind, fx: b.fx, x: b.x, z: b.z, r: B.r, pts: hit.slice(0, 10).map(([, o]) => [o.x, o.z]) });
    for (const [, o] of hit) if (!o.dead) this.hitEnemy(o, o.maxHp * B.share, { raw: true, canCrit: false, source: 'breath' });
  },
};

export const breathsOf = (roster) => Object.keys(roster || {}).filter((k) => BREATHS[k] && ENEMIES[k]);
