// (2.16.0) The Echo Gauntlet: the Echo Ring's new memory, in place of its waves. Ko Ko, 21 December 2026: "arena game
// mode also is not good enough for long term"; he chose a weekly gauntlet to replace it. What keeps players coming back
// in Path of Exile's maps and MapleStory's bossing, put in one run:
//
// - Every week, the same six bosses for everyone (weekPlan: seeded by the week), each a real boss with its Bossing 2.0
//   (the Break, its signature mechanic, a second phase), fought one after another in the Ring's own room at the
//   hero's own level, each a little tougher than the one before.
// - Two of the week's modifiers on all of them (G_MODS: a choice of risk the whole server shares, as a map's mods).
// - Between floors, a boon: one of three (BOONS), for this run only. Builds differ from run to run.
// - Five lives for the whole run (LIVES), and thirty minutes.
// - A score (floors, then time) kept on the hero, and on the server's board for the week, by subclass, so friends can
//   ask each other "how far did your Bulwark get?".
// Nothing here makes a hero stronger outside the run: what it pays is the week's starglass and a place on the board.
import { MAPS } from './maps.js';
import { ENEMIES } from './defs.js';
import { BOSS_MECH, BOSS_TUNE, BOSS_TARGET, BOSS_GROUP, LIVES, BREAK } from './bossing.js';
import { huntWeek } from './breach.js';

export const GAUNTLET = { floors: 6, floorSecs: 75, ramp: 0.12, rest: 6, pickTime: 25, minLevel: 30, time: 30 * 60, shards: [4, 5, 6, 8, 10, 12] /* (2.60.0: 13 for all six, when an hour's hunting gave hundreds) */ };
/**
 * (2.16.0) Echo Depth: all six cleared opens the next depth (to 10). Each depth below the first: bosses with 15% more
 * health and 8% more bite, shards a quarter more; at depths 3, 6 and 9 another of the modifiers joins the week's two.
 * The board ranks depth first. (A reason to come back to the same six after clearing them, as a harder map tier is.)
 */
export const DEPTH = { max: 10, hp: 0.15, dmg: 0.08, shards: 0.25, modsAt: [3, 6, 9] };
/** The run's modifiers at a depth: the week's two, and one more at each of DEPTH.modsAt reached (the same for everyone). */
export function depthMods(plan, depth) {
  const extra = DEPTH.modsAt.filter((d) => depth >= d).length;
  if (!extra) return plan.mods.slice();
  const r = stream(plan.week * 31 + 7), left = G_MOD_IDS.filter((m) => !plan.mods.includes(m)), out = plan.mods.slice();
  for (let i = 0; i < extra && left.length; i++) out.push(left.splice(Math.floor(r() * left.length), 1)[0]);
  return out;
}
export const G_POOL = Object.keys(BOSS_MECH);
// @g-tune (tools/bossttk.mjs --gauntlet rewrites from here to the end marker): type -> [health, damage]
export const G_TUNE = {
  boss: [435.348, 1],
  boss2: [192.489, 1],
  boss3: [160.306, 1],
  herald: [151.494, 1],
  far_lampcalls: [139.084, 1],
  far_heartwood: [112.607, 1],
  far_namecaller: [171.428, 1],
  far_stareater: [122.306, 1],
  far_otherself: [131.292, 1],
  far_aurel: [132.969, 1],
  far_stairwarden: [116.337, 1],
  far_oldwant: [92.822, 1],
  cinder: [62.451, 1],
  undertow: [59.778, 1],
  rootmother: [46, 1], // (2.16.4: set by hand after the door fix: 115 s, now about 75)
  choir: [56.178, 1],
  stillness: [52.015, 1],
  bh_lantern: [12.687, 1],
  bh_grindstone: [21.146, 1],
  bh_hollowmaw: [32.347, 1],
  bh_sablewing: [41.765, 1],
  bh_vaelmor: [4.107, 1],
  bh_hollowcrown: [2.543, 1],
};
// @g-tune-end
/**
 * (2.20.0) Below level 100 a floor's health is its own. The Gauntlet opens at level 30, but its bosses' health was
 * fitted only at levels 100 and 170 (above); a boss from far up the road, made at level 40, kept so much of its
 * health that an average hero could not finish one floor in ten minutes (measured, 22 December 2026: at levels 30 to
 * 80 the median floor was not won at all). So below 100 a boss has the health it has at level 100 (`hp100`), times
 * what a hero of that level can do against what one of level 100 can (`curve`, fitted by tools/glow.mjs so the
 * median floor is GAUNTLET.floorSecs at every level). At 100 and above nothing changes.
 */
// @g-low (tools/glow.mjs rewrites from here to the end marker)
export const G_LOW = { hp100: { boss: 102973298, boss2: 86000428, boss3: 101112849, herald: 103517668, far_lampcalls: 95037766, far_heartwood: 88783413, far_namecaller: 108128040, far_stareater: 102859224, far_otherself: 89713399, far_aurel: 104837546, far_stairwarden: 103954206, far_oldwant: 87821122, cinder: 98477296, undertow: 100546476, rootmother: 87043408, choir: 100396996, stillness: 109361381, bh_lantern: 84024301, bh_grindstone: 104035021, bh_hollowmaw: 105414700, bh_sablewing: 94835660, bh_vaelmor: 99474698, bh_hollowcrown: 84690945 }, curve: [[30, 0.004917], [40, 0.006654], [50, 0.01374], [60, 0.02571], [70, 0.05229], [80, 0.07834], [90, 0.1653], [100, 1]], even: [[30, 0.004917], [40, 0.006654], [50, 0.01374], [60, 0.02571], [70, 0.05229], [80, 0.07834], [90, 0.1653], [100, 0.5477], [130, 0.7127], [170, 2.123], [200, 8.37]] };
// @g-low-end
/**
 * A floor's health for a hero below level 100 (null at 100 and above, or for a boss not in the table).
 * `even`: the World Boss's bar (sim/worldboss.js), which is fitted at every level from 30 to 200 (`G_LOW.even`) so
 * that a bar is the same share of a strike for a hero of any level: the Gauntlet itself is not changed above 100.
 */
export function gLowHp(type, lv, even = false) {
  const base = G_LOW.hp100[type], C = even ? G_LOW.even : G_LOW.curve;
  if ((!even && !(lv < 100)) || !base || !C || !C.length) return null;
  let k = C[0][1];
  for (let i = 0; i < C.length - 1; i++) if (lv >= C[i][0]) { const [a, ka] = C[i], [b, kb] = C[i + 1]; k = ka + (kb - ka) * Math.min(1, (lv - a) / (b - a)); } // (a straight line between the fitted levels: no browser-rounded maths in the sim)
  return Math.max(1, Math.round(base * k));
}
/** The week's modifiers: two a week, on every floor. */
export const G_MODS = {
  swift: { name: 'Swift', desc: 'The bosses attack a fifth faster.' },
  stoneskin: { name: 'Stoneskin', desc: 'A boss takes 30% less until its first Break.' },
  brittle: { name: 'Brittle', desc: 'The Break fills half again as fast, but the bosses hit a quarter harder.' },
  frenzied: { name: 'Frenzied', desc: 'Below 30% health a boss hits 30% harder.' },
  warded: { name: 'Thrice-told', desc: "Each boss's signature comes three times (at 90%, 60% and 30%), not twice." },
};
export const G_MOD_IDS = Object.keys(G_MODS);
/** The boons: one of three after each floor, for the run only. */
export const BOONS = {
  keen: { name: 'Keen Edge', desc: '12% more damage.' },
  executioner: { name: 'Executioner', desc: '30% more damage to a boss below 30% health.' },
  opener: { name: 'First Blood', desc: '40% more damage in the first 10 seconds of each floor.' },
  crusher: { name: 'Crusher', desc: 'Your blows fill the Break 40% faster.' },
  breaker: { name: 'Long Break', desc: 'A boss you Break stays Broken 2 seconds longer.' },
  iron: { name: 'Iron Skin', desc: 'Take 15% less damage.' },
  steady: { name: 'Steady', desc: 'Heavy blows (15% of your health or more) take 25% less.' },
  secondwind: { name: 'Second Wind', desc: 'One more life, at once.' },
  rally: { name: 'Rally', desc: 'Each Break heals you a fifth of your health.' },
  momentum: { name: 'Momentum', desc: '5% more damage for each floor you clear without falling (from now on).' },
  riposte: { name: 'Riposte', desc: 'A parry fills twice the Break and heals 4% of your health.' },
};
export const BOON_IDS = Object.keys(BOONS);

/** A small seeded stream (the week's plan is the same everywhere, sim or page). */
export function stream(seed) {
  let s = (seed * 2654435761) >>> 0 || 1;
  return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
}
/** This week's gauntlet: six bosses (no two of one kind in a row) and two modifiers. */
export function weekPlan(week) {
  const r = stream(week * 7919 + 17);
  const pool = G_POOL.slice(), floors = [];
  while (floors.length < GAUNTLET.floors && pool.length) {
    const i = Math.floor(r() * pool.length);
    const t = pool[i];
    const prev = floors[floors.length - 1];
    if (prev && BOSS_MECH[prev].kind === BOSS_MECH[t].kind && pool.some((x) => BOSS_MECH[x].kind !== BOSS_MECH[prev].kind)) continue;
    floors.push(t); pool.splice(i, 1);
  }
  const mods = G_MOD_IDS.slice(), pick = [];
  while (pick.length < 2) pick.push(mods.splice(Math.floor(r() * mods.length), 1)[0]);
  return { week, floors, mods: pick };
}
/** A hero's record: { week, depth, floors, secs, runs, open, best: { depth, floors, secs, week } }. `open`: the deepest
 * depth they may enter ((2.16.0) a save from before depths that cleared all six opens the second). */
export function cleanGauntlet(raw) {
  const n = (v, max) => Math.max(0, Math.min(max, Math.floor(Number(v) || 0)));
  const out = { week: n(raw && raw.week, 1e6), depth: Math.max(1, n(raw && raw.depth, DEPTH.max)), floors: n(raw && raw.floors, GAUNTLET.floors), secs: n(raw && raw.secs, GAUNTLET.time), runs: n(raw && raw.runs, 1e6) };
  if (raw && raw.best && typeof raw.best === 'object') out.best = { depth: Math.max(1, n(raw.best.depth, DEPTH.max)), floors: n(raw.best.floors, GAUNTLET.floors), secs: n(raw.best.secs, GAUNTLET.time), week: n(raw.best.week, 1e6) };
  const won = out.best && out.best.floors >= GAUNTLET.floors ? Math.min(DEPTH.max, out.best.depth + 1) : 1;
  out.open = Math.max(1, Math.min(DEPTH.max, Math.max(n(raw && raw.open, DEPTH.max), won)));
  return out;
}
/** Better of two scores: deeper, then more floors, then less time. */
export const gBetter = (a, b) => !b || (a.depth || 1) > (b.depth || 1) || ((a.depth || 1) === (b.depth || 1) && (a.floors > b.floors || (a.floors === b.floors && a.secs < b.secs)));

// the Ring's room: round, nothing in it but the week's echoes
MAPS.gauntlet = {
  name: 'The Echo Gauntlet', theme: 'keep', radius: 28, level: 30, levelSpan: 170, bossOnly: true, gauntlet: true, song: 'starwell',
  blurb: 'Inside the Ring: what the mountain remembers, one after another.', roster: {}, spawns: 0, trees: 0, rocks: 10,
  portals: [{ to: 'town', angle: 0 }],
};

/** (2.56.0) The six stand at the ten the strongest hero's level is in (67: level 60), not at the level itself: a hero who grows past it feels it, until the next ten. */
export const gauntletLevel = (heroes) => { const lv = Math.max(...heroes.map((h) => (h.player ? h.player.level : 1))); return Math.min(200, Math.max(GAUNTLET.minLevel, Math.floor(lv / 10) * 10)); };

export const gauntletMethods = {
  /** Into the Gauntlet (from the Echo Ring in Haven). */
  enterGauntlet(depth = 0) {
    const p = this.player;
    if (this.mode !== 'explore' || this.trial) return;
    if (!this.map || !(this.map.safe || this.inTown(p))) return this.emit('gRefused', { why: 'town' });
    if (p.level < GAUNTLET.minLevel) return this.emit('gRefused', { why: 'level', level: GAUNTLET.minLevel });
    const open = cleanGauntlet(p.gauntlet).open;
    p.gEnter = { week: this.gWeek(), from: this.map.id, depth: Math.max(1, Math.min(open, Math.floor(Number(depth)) || open)) }; // (2.16.0) the deepest open, or one chosen above it
    p.gBoons = [];
    p.gMomentum = 0;
    p.livesMap = 'gauntlet'; p.bossLives = LIVES.n; // five for the whole run
    this.goMap('gauntlet', null);
  },
  /** The week now (as the Weekly Hunts count it), from the world's clock source. */
  gWeek() {
    return this.gWeekNow != null ? this.gWeekNow : huntWeek(Date.now()); // (as the Boss Hall reads the day: the week the boards count)
  },

  /** Each step in the Gauntlet's room. */
  gauntletTick(dt) {
    const here = this.heroes.filter((h) => h.player && !h.player.dead || (h.player && h.player.bossRevive));
    if (!this.gRun) {
      const h0 = this.heroes.find((h) => h.player && h.player.gEnter);
      if (!h0) return;
      // (2.20.0) a strike at the World Boss (sim/worldboss.js): the same room, one boss, the clock its own
      if (h0.player.gEnter.world) {
        this.gRun = this.wbRun(h0.player.gEnter.week);
        this.emit('gStart', { world: true, week: this.gRun.plan.week, depth: 1, floors: this.gRun.plan.floors.map((t) => ENEMIES[t].name), mods: [], secs: GAUNTLET.rest });
        return;
      }
      const plan = weekPlan(h0.player.gEnter.week), depth = Math.max(1, Math.min(DEPTH.max, h0.player.gEnter.depth || 1));
      this.gRun = { plan, depth, mods: depthMods(plan, depth), floor: 0, at: this.time, next: this.time + GAUNTLET.rest, phase: 'rest', bossId: null, floorAt: 0, until: this.time + GAUNTLET.time, splits: [] };
      this.emit('gStart', { week: plan.week, depth, floors: plan.floors.map((t) => ENEMIES[t].name), mods: this.gRun.mods.map((m) => G_MODS[m].name), secs: GAUNTLET.rest });
    }
    const R = this.gRun;
    // what each hero's screen shows (the floor, the clock, the phase): on the hero, so it reaches the page online too
    for (const h of this.heroes) if (h.player) h.player.gHud = R.phase === 'done' ? null : { d: R.depth || 1, f: R.floor + (R.phase === 'fight' ? 1 : 0), of: R.world ? 1 : GAUNTLET.floors, wb: R.world ? this.as(h, () => this.wbPoints()) : undefined, left: Math.max(0, Math.round(R.until - this.time)), ph: R.phase, next: R.phase === 'rest' ? Math.max(0, Math.ceil(R.next - this.time)) : 0 };
    if (R.phase === 'done') return;
    if (this.time >= R.until) return this.gauntletEnd(false, 'time');
    if (!here.length) return this.gauntletEnd(false, 'lives');
    if (R.phase === 'pick') {
      const waiting = this.heroes.filter((h) => h.player && h.player.gOffer);
      if (!waiting.length || this.time >= R.pickUntil) {
        for (const h of waiting) this.as(h, () => this.gauntletBoon(this.player.gOffer[0])); // (time up: the first)
        R.phase = 'rest'; R.next = this.time + GAUNTLET.rest;
      }
      return;
    }
    if (R.phase === 'rest' && this.time >= R.next) this.gauntletFloor();
  },

  /** The next floor's boss: the hero's level, tougher each floor, the week's modifiers on it. */
  gauntletFloor() {
    const R = this.gRun, type = R.plan.floors[R.floor];
    const lv = gauntletLevel(this.heroes);
    const e = this.spawnEnemy(type, { level: lv, x: 0, z: 0 });
    if (!e) return;
    e.x = e.px = 0; e.z = e.pz = 0;
    // its health: fitted so an average hero of that level in the usual gear takes a floor's length on the first floor
    // (G_TUNE, by tools/bossttk.mjs --gauntlet), each floor after a little more; its damage as in its own room
    const G = G_TUNE[type] || [1, 1];
    const D = (R.depth || 1) - 1; // (Echo Depth)
    if (R.world) this.wbSize(e, type); // (2.20.0) the World Boss: a floor's health many times over
    else {
      const low = gLowHp(type, lv, !!R.even); // (2.20.0) below level 100: its own health (G_LOW); `even`: the World Boss's bar, measured (tools/glow.mjs)
      e.maxHp = e.hp = Math.max(1, Math.round((low != null ? low : e.maxHp * G[0]) * (1 + GAUNTLET.ramp * R.floor) * (1 + DEPTH.hp * D)));
      e.dmgMult = (e.dmgMult || 1) * G[1] * (1 + DEPTH.dmg * D);
    }
    e.gauntlet = true; e.exp = e.expValue = e.goldValue = 0; e.noLoot = true; e.aggro = true; e.state = 'chase';
    e.home = { x: 0, z: 0 };
    const mods = R.mods || R.plan.mods;
    if (mods.includes('swift')) this.setPace(e, 1.2, 1.2, 1);
    if (mods.includes('brittle')) { e.dmgMult = (e.dmgMult || 1) * 1.25; e.brkFast = 1.5; }
    if (mods.includes('stoneskin')) e.stoneskin = true;
    if (mods.includes('frenzied')) e.frenzy = true;
    if (mods.includes('warded')) e.mechMarks = [0.9, 0.6, 0.3];
    R.phase = 'fight'; R.bossId = e.id; R.floorAt = this.time;
    for (const h of this.heroes) if (h.player) h.player.gFell = false;
    this.emit('gFloor', { world: R.world || undefined, secs: R.world ? Math.round(R.until - this.time) : undefined, n: R.floor + 1, of: R.world ? 1 : GAUNTLET.floors, depth: R.depth || 1, id: e.id, name: e.def.name, kind: BOSS_MECH[type] ? BOSS_MECH[type].kind : null, mods: mods.map((m) => G_MODS[m].name) });
  },

  /** A floor's boss has fallen. */
  gauntletCleared(e) {
    const R = this.gRun;
    if (!R || R.bossId !== e.id) return;
    if (R.world) { R.dealt = Object.assign({}, e.dmgBy || {}); return this.gauntletEnd(true); } // (2.20.0) every bar of the World Boss, in one strike (a party's work)
    R.splits.push(Math.round((this.time - R.floorAt) * 10) / 10);
    R.floor++;
    for (const h of this.heroes) this.as(h, () => {
      const p = this.player;
      if (p.gBoons && p.gBoons.includes('momentum') && !p.gFell) p.gMomentum = (p.gMomentum || 0) + 1;
    });
    if (R.floor >= GAUNTLET.floors) return this.gauntletEnd(true);
    // a boon each: one of three not yet held
    R.phase = 'pick'; R.pickUntil = this.time + GAUNTLET.pickTime;
    for (const h of this.heroes) this.as(h, () => {
      const p = this.player;
      if (p.dead && !p.bossRevive) return;
      const r = this.streamRng('gboon', R.floor * 131 + (this.cur ? this.cur.pid : 0));
      const pool = BOON_IDS.filter((id) => !(p.gBoons || []).includes(id) || id === 'secondwind');
      const choices = [];
      while (choices.length < 3 && pool.length) choices.push(pool.splice(Math.floor(r() * pool.length), 1)[0]);
      p.gOffer = choices;
      this.emit('gOffer', { floor: R.floor, of: GAUNTLET.floors, choices, next: R.plan.floors[R.floor] ? ENEMIES[R.plan.floors[R.floor]].name : '' });
    });
  },

  /** The hero takes one of the boons offered. */
  gauntletBoon(id) {
    const p = this.player;
    if (!p.gOffer || !p.gOffer.includes(id)) return;
    p.gOffer = null;
    (p.gBoons = p.gBoons || []).push(id);
    if (id === 'secondwind') { p.bossLives = (p.bossLives || 0) + 1; }
    this.emit('gBoon', { id, name: BOONS[id].name });
  },

  /** The run is over: won (all six) or not (lives or time). Every hero's record, and the shards. */
  gauntletEnd(won, why = '') {
    const R = this.gRun;
    if (!R || R.phase === 'done') return;
    R.phase = 'done';
    if (R.world && !R.dealt) { const b = this.enemies.find((e) => e.id === R.bossId); R.dealt = Object.assign({}, (b && b.dmgBy) || {}); } // (2.20.0) what each hero took off it, kept past its going
    for (const e of this.enemies) if (e.gauntlet && !e.dead) { e.dead = true; e.hp = 0; if (e.mech) this.mechEnd(e, true, true); this.emit('death', { id: e.id, enemyType: e.type, x: e.x, z: e.z, boss: false, elite: false }); }
    for (const h of this.heroes) this.as(h, () => this.gauntletRecord(won, why));
  },
  /** One hero's run is over (all of them at the end, or one who leaves the room): their record and their shards. */
  gauntletRecord(won, why = '') {
    const R = this.gRun, p = this.player;
    if (!p.gEnter) return;
    if (p.gEnter.world || (R && R.world)) return this.wbRecord(won, why); // (2.20.0) a strike at the World Boss
    if (!R) { p.gEnter = null; p.gBoons = []; p.gOffer = null; return; }
    const secs = Math.round(this.time - R.at);
    {
      const g = (p.gauntlet = cleanGauntlet(p.gauntlet));
      const depth = R.depth || 1, score = { depth, floors: R.floor, secs, week: R.plan.week };
      const thisWeek = g.week === R.plan.week ? { depth: g.depth, floors: g.floors, secs: g.secs } : null;
      const nb = gBetter(score, thisWeek);
      if (nb) { g.week = R.plan.week; g.depth = depth; g.floors = score.floors; g.secs = score.secs; }
      const opened = won && depth >= g.open && depth < DEPTH.max ? depth + 1 : 0; // (Echo Depth) all six: the next opens
      if (opened) g.open = opened;
      g.runs++;
      const allTime = gBetter(score, g.best);
      if (allTime) g.best = score;
      this.featGauntlet(depth, R.floor); // (2.64.0) the Feat of the Month
      const shards = Math.round(GAUNTLET.shards.slice(0, R.floor).reduce((a, b) => a + b, 0) * (1 + DEPTH.shards * (depth - 1)));
      if (shards) { p.tickets = (p.tickets || 0) + shards; }
      const boons = (p.gBoons || []).map((b) => (BOONS[b] ? BOONS[b].name : b)), bosses = R.plan.floors.map((t) => (ENEMIES[t] ? ENEMIES[t].name : t)); // (2.16.0) for the end card
      p.gEnter = null; p.gBoons = []; p.gOffer = null;
      this.emit('gEnd', { won, why, depth, opened, floors: R.floor, of: GAUNTLET.floors, secs, splits: R.splits.slice(), bosses, boons, weekBest: nb, best: allTime, shards, week: R.plan.week });
    }
  },

  /** What the run's boons and modifiers do to a blow on its boss (from the striking hero's side). */
  gauntletDealt(e) {
    let k = 1;
    const p = this.player, B = p.gBoons;
    if (e.stoneskin && !(e.brkN > 0)) k *= 0.7;
    if (!B || !B.length) return k;
    if (B.includes('keen')) k *= 1.12;
    if (B.includes('executioner') && e.hp < e.maxHp * 0.3) k *= 1.3;
    if (B.includes('opener') && this.gRun && this.time - this.gRun.floorAt < 10) k *= 1.4;
    if (B.includes('momentum')) k *= 1 + 0.05 * (p.gMomentum || 0);
    return k;
  },
  /** ...and to a blow the hero takes. */
  gauntletTaken(p, dmg) {
    const B = p.gBoons;
    if (!B || !B.length) return dmg;
    if (B.includes('iron')) dmg *= 0.85;
    if (B.includes('steady') && dmg >= p.stats.maxHp * 0.15) dmg *= 0.75;
    return dmg;
  },
};
