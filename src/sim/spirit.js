// (2.21.0) The Spirit Realm. Ko Ko, 22 December 2026: "i like the idea of a cursed sword that pulls players to another
// dimension (call it something like spirit realm or so). this will allow us to create new content ... where players
// traverse dungeons and finish them within a time limit for rewards. i found dungeons to be a fun and simple gameplay
// loop that players could enjoy and also get to feel their strength, without purely going exploring to find enemies".
//
// Ours: the Sleeping Blade, a sword nobody forged, carried by every hero from level 30 beside their own weapon (a relic:
// it takes no gear slot and strikes nothing here). Drawn out of a fight, it pulls the hero and their party into the
// Spirit Realm: five halls of what the blade has cut, at the hero's own level. Three halls of packs, a hall with its
// keepers (elites), and the hall's heart (a boss). (2.56.0: at the depth's own level; see DEPTHS.) Five minutes, kept by a clock that everyone in the run sees; the
// blade sleeps again when it runs out, and the run is lost.
//
// - Depths (2.56.0). Ko Ko, 25 December 2026: "can we try not to implement systems that can take away the fun for players that are getting stronger by scaling the enemies to be as strong
//   as the player? We can just increase the base difficulty of the sleeping blade so we can recommend players to join parties to complete it (maybe improve drops due to more players to
//   clear faster), though most players will still want to clear it solo". It stood at the hero's own level, whatever it was, and each depth multiplied that. Now a depth is a place: its
//   level is its own (SPIRIT_LV) and never moves, so a hero who comes back stronger goes through it faster, and nothing else decides it. At a depth's own level a hero with ordinary
//   gear just makes it alone; a party makes it well, and is paid more each (SPIRIT.party).
// - A grade by the clock (S, A, B, C): the faster, the better the chest and the more it pays.
// - It pays what gear is made better with (Recasting Sand, Starfire, an Anvil Ward the first time a depth falls), not
//   experience: the realm's enemies give a third of the field's, so the fields stay where a hero levels.
// - Full pay for the first three clears a day; after that a third (it can be run for the clock as often as liked).
// - The best time at each depth is kept on the hero, and the server's board ranks every hero by depth, then time.
//
// A run is a delve (world.js: the palace stair's rooms) with `realm` set: the same one-map-at-a-time copy that a party
// shares on the server world, so nothing new is asked of the server (net/shards.js knows delves already).
import { MAPS } from './maps.js';
import { ENEMIES } from './defs.js';
import { dCos, dSin, dHypot } from './dmath.js';
import { G_POOL, G_TUNE, gLowHp } from './gauntlet.js';
import { dayOf } from './bosshall.js';

export const SPIRIT = {
  minLevel: 30, rooms: 5, time: 300, maxTier: 20,
  party: 0.2, // (2.56.0) each hero past the first: this much more pay for everyone
  crowd: 0.6, // a hall's pack comes all at once (a field's comes a camp at a time): each bites this much as hard at depth 1
  // the heart: this share of a Gauntlet floor's boss (fitted, level by level, to an average hero). The packs: this many
  // times a field enemy's health, and never less than `packShare` of that same boss each: late in the game a hero ends a
  // whole field with one skill (the 5th Job), so a field enemy's own health would make every hall but the last a formality
  bossHp: 0.45, packHp: 1.6, packShare: 0.022,
  lives: 3, // for the whole run, each hero (a fall costs the clock a few seconds; the last one ends the run)
  exp: 0.33, // of a field enemy's experience and gold
  daily: 3, thin: 1 / 3, // full pay this many clears a day; after: this share
  wait: 2, // seconds between a hall cleared and the next
  // the grade: the share of the clock used, at most
  grades: [['S', 0.5], ['A', 0.7], ['B', 0.88], ['C', 1]],
  opens: { S: 3, A: 2, B: 1, C: 1 }, // depths opened by a clear, past the one cleared
  early: 5, // and any depth no more than this many levels above the hero is open to try
  pay: { S: 1.5, A: 1.25, B: 1, C: 0.75 },
};
/** (2.56.0) Each depth's level, its own for good; and how tough it is there (tools/spiritfit.mjs: an ordinary hero of that level, alone, in about four minutes of the five; the first four depths, where most people meet it, in two and a half to three and a half). */
export const SPIRIT_LV = [30, 40, 50, 60, 70, 80, 90, 100, 110, 120, 130, 140, 150, 160, 170, 180, 185, 190, 195, 200];
export const SPIRIT_TOUGH = [2.25, 3, 2.7, 3.8, 4.58, 8.77, 5.14, 1.53, 1.99, 1.95, 2.64, 2.2, 3.18, 3.49, 3.6, 3.37, 3.69, 3.14, 2.84, 3.23];
export const spiritLevel = (tier) => SPIRIT_LV[Math.max(1, Math.min(SPIRIT.maxTier, tier)) - 1];
/** How a depth stands to a hero of this level: 'easy', 'even' (made alone, with little to spare) or 'party'. */
export const spiritFit = (tier, level) => { const d = level - spiritLevel(tier); return d >= (level >= 200 ? 15 : 10) ? 'easy' : d >= 0 && tier < 15 ? 'even' : 'party'; };
/** The deepest depth this hero may draw: what they have opened by clearing, or what their level makes worth trying. */
export const spiritOpen = (rec, level) => { let t = rec.open || 1; for (let i = t + 1; i <= SPIRIT.maxTier; i++) if (SPIRIT_LV[i - 1] <= level + SPIRIT.early) t = i; return Math.min(SPIRIT.maxTier, t); };
export const SPIRIT_ROOMS = [
  { name: 'The Threshold', line: 'The blade remembers everything it has cut. All of it is still standing here.' },
  { name: 'The Long Dark', line: 'No walls, only where the light stops. Something in it is counting you.' },
  { name: 'The Unquiet Court', line: 'They were an army once. Nobody told them the war was over.' },
  { name: "The Keepers' Hall", line: 'The strongest things it ever cut. It kept them closest.' },
  { name: 'The Heart of the Blade', line: 'The first thing it ever cut, and the only one it could not finish.' },
];

/** A hero's record, cleaned (old saves have none: every field has its default). */
export function cleanSpirit(raw) {
  const out = { v: 2, top: 0, open: 1, day: 0, runs: 0, clears: 0, best: {} };
  if (!raw || typeof raw !== 'object') return out;
  // (2.56.0) depths have levels of their own now: what was opened and timed at the hero's own level says nothing of them. It is kept as it was (`was`), and the count begins again
  if (raw.v !== 2) { if (raw.top > 0 || raw.was) out.was = raw.was || { top: raw.top, open: raw.open, best: raw.best }; out.day = Math.max(0, Math.floor(Number(raw.day) || 0)); out.runs = Math.max(0, Math.floor(Number(raw.runs) || 0)); out.clears = Math.max(0, Math.floor(Number(raw.clears) || 0)); return out; }
  if (raw.was && typeof raw.was === 'object') out.was = raw.was;
  const n = (v, lo, hi) => Math.max(lo, Math.min(hi, Math.floor(Number(v) || 0)));
  out.top = n(raw.top, 0, SPIRIT.maxTier); out.open = Math.max(1, n(raw.open, 1, SPIRIT.maxTier));
  out.day = n(raw.day, 0, 1e7); out.runs = n(raw.runs, 0, 1e6); out.clears = n(raw.clears, 0, 1e9);
  if (raw.best && typeof raw.best === 'object') for (const [k, v] of Object.entries(raw.best)) { const t = Number(k), s = Math.round(Number(v) * 10) / 10; if (Number.isInteger(t) && t >= 1 && t <= SPIRIT.maxTier && s > 0 && s <= SPIRIT.time) out.best[t] = s; }
  return out;
}
/** The grade of a clear in `secs`. */
export function spiritGrade(secs) {
  const k = secs / SPIRIT.time;
  for (const [g, at] of SPIRIT.grades) if (k <= at) return g;
  return 'C';
}
/** What a clear pays, before the day's thinning: { sand, starfire, chest }. */
export function spiritPay(tier, grade, heroes = 1) {
  const m = (SPIRIT.pay[grade] || 1) * (1 + SPIRIT.party * (Math.max(1, Math.min(4, heroes)) - 1));
  return { sand: Math.max(1, (grade === 'S' ? Math.ceil : Math.round)((2.4 + tier * 0.6) * m)) /* (2.77.2) an S is always worth more than an A: at depth 2 both paid 5 */, starfire: tier >= 4 ? Math.max(0, Math.round((tier / 5) * m - 0.25)) : 0, chest: grade === 'C' ? 'wooden' : 'gilded' };
}
/**
 * (2.77.2) The day's set: the last of the three full-pay clears gives an Anvil Ward as well, at a depth that is still a fight for the hero. Ko Ko, 28 December 2026: "highlight that it should be
 * cleared daily for players who want to min max ... also make sure the daily rewards are worthwhile (i think it is if the anvil ward is like the maple starforcing item ... which prevents gear from
 * being destroyed)". The Ward came once a depth, ever. A Ward is used up only when it saves a piece (1 to 10% of failed passes), so one a day helps the patient and hurries nobody.
 */
export const spiritDayWard = (runsNow, tier, level) => runsNow === SPIRIT.daily && spiritFit(tier, level) !== 'easy';
/** Whose enemies stand in the realm for a hero of this level: the field nearest below it (never the Lacuna's or Caelum's). */
export function spiritFoes(level) {
  let best = null;
  for (const [id, m] of Object.entries(MAPS)) {
    if (!m || m.safe || m.lacuna || m.caelum || !(m.spawns > 8) || !m.roster) continue;
    const types = Object.keys(m.roster).filter((t) => ENEMIES[t] && !ENEMIES[t].boss);
    if (types.length < 2 || (m.level || 1) > Math.max(1, level)) continue;
    if (!best || (m.level || 1) > best.level || ((m.level || 1) === best.level && id < best.id)) best = { id, level: m.level || 1, types };
  }
  return best || { id: 'greenwood', level: 1, types: ['grunt', 'spitter'] };
}
/** Which better grade a time is from: for the board and the window ("S at 2:10"). */
export const spiritBetter = (a, b) => !b || (a.tier || 0) > (b.tier || 0) || ((a.tier || 0) === (b.tier || 0) && (a.secs || 1e9) < (b.secs || 1e9));

export const spiritMethods = {
  /** The hero's record, for today (the day's count starts again each day). */
  spiritRec(p = this.player) {
    if (!p.spirit) p.spirit = cleanSpirit(null);
    const day = dayOf(Date.now());
    if (p.spirit.day !== day) { p.spirit.day = day; p.spirit.runs = 0; }
    return p.spirit;
  },
  /** Why the blade cannot be drawn now (null when it can). */
  spiritWhy(p = this.player) {
    if (p.level < SPIRIT.minLevel) return `The Sleeping Blade wakes at level ${SPIRIT.minLevel}.`;
    if (this.mode !== 'explore' || this.trial) return 'Not here.';
    if (this.cur !== this.heroes[0] && !this.travelHook) return 'The party leader draws it.';
    if (p.dead) return 'Not while you are down.';
    if (this.delve || this.instanced() || !this.map || !MAPS[this.map.id] || MAPS[this.map.id].lacuna || this.map.id === 'gauntlet') return 'The blade will not wake here. Draw it in a town or out on the road.';
    if (this.depthNow && this.depthNow()) return 'The blade will not wake here. Draw it in a town or out on the road.';
    if (!this.map.safe && this.enemies.some((e) => !e.dead && !e.friendly && e.aggro && dHypot(e.x - p.x, e.z - p.z) < 16)) return 'Not in a fight: shake them off first.';
    return null;
  },
  /** Draw the blade: into the realm at depth `tier` (any the hero has opened). The party comes too. */
  enterSpirit(tier) {
    const p = this.player;
    if (this.spiritWhy(p)) return false;
    const rec = this.spiritRec(p);
    const t = Math.max(1, Math.min(spiritOpen(rec, p.level), Math.floor(Number(tier) || 1)));
    const lvl = spiritLevel(t); // (2.56.0) the depth's own
    const seed = Math.floor(this.rng() * 1e9);
    const delve = { realm: true, tier: t, rooms: SPIRIT.rooms, room: 0, route: [0, 1, 2, 3, 4], seed, state: 'fight', wait: 0, clock: 0, limit: SPIRIT.time, lvl, heroes: this.heroes.length, from: this.map.id, boss: G_POOL[seed % G_POOL.length], kills: 0 };
    this.goMap('delve', this.map.id, { delve });
    return true;
  },
  /** The hall the run is in: its enemies, all awake at once. */
  spiritSpawn() {
    const D = this.delve, idx = D.route[D.room], last = D.room === D.rooms - 1, keepers = D.room === D.rooms - 2;
    const foes = spiritFoes(D.lvl), hp = SPIRIT_TOUGH[D.tier - 1] || 1, dmg = SPIRIT.crowd;
    const bt = ENEMIES[D.boss] ? D.boss : G_POOL[0];
    if (!(D.boss0 > 0)) { // the heart's health at this level, before the depth (once a run: the same for every hall)
      const low = gLowHp(bt, D.lvl);
      if (low != null) D.boss0 = low;
      else { const probe = this.spawnEnemy(bt, { x: 0, z: 0, level: D.lvl }); D.boss0 = probe ? Math.round(probe.maxHp * (G_TUNE[bt] || [1])[0]) : 1; if (probe) { this.enemies = this.enemies.filter((x) => x !== probe); this.events = this.events.filter((ev) => !(ev.type === 'spawn' && ev.id === probe.id)); } } // (measured on one that is never seen: neither it nor its arrival is kept)
    }
    const dress = (e) => {
      const base = e.def && e.def.boss ? e.maxHp : Math.max(e.maxHp * SPIRIT.packHp, D.boss0 * SPIRIT.packShare);
      e.maxHp = e.hp = Math.max(1, Math.round(base * hp));
      e.dmgMult = (e.dmgMult || 1) * dmg;
      e.expValue = (e.expValue || 0) * SPIRIT.exp; e.goldValue = Math.round((e.goldValue || 0) * SPIRIT.exp);
      e.home = null; e.aggro = true; e.realm = true;
    };
    if (D.room === 0) for (const h of this.heroes) if (h.player) { h.player.livesMap = 'delve'; h.player.bossLives = SPIRIT.lives; h.player.bossRevive = false; }
    const rng = this.streamRng('spirit', D.seed % 100000 + D.room * 7 + 1);
    if (!last) {
      const count = keepers ? 8 : 10 + 2 * D.room;
      for (let i = 0; i < count; i++) {
        const a = (i / count) * Math.PI * 2 + rng() * 0.6, r = 6 + rng() * 9;
        const c = this.clampToArena(dCos(a) * r, dSin(a) * r, 1.5);
        const e = this.spawnEnemy(foes.types[Math.floor(rng() * foes.types.length)], { x: c.x, z: c.z, level: D.lvl });
        if (!e) continue;
        e.x = e.px = c.x; e.z = e.pz = c.z;
        dress(e);
        if (keepers && i < 3) this.makeElite(e, 2); // the keepers: three of them, two affixes each
      }
    } else {
      const type = bt;
      const e = this.spawnEnemy(type, { x: 0, z: 8, level: D.lvl });
      if (e) {
        e.x = e.px = 0; e.z = e.pz = 8;
        // its health: a share of what a Gauntlet floor gives it at this level (fitted to an average hero), then the depth
        const G = G_TUNE[type] || [1, 1];
        e.maxHp = e.hp = Math.max(1, Math.round(D.boss0 * SPIRIT.bossHp));
        e.dmgMult = (e.dmgMult || 1) * G[1] / SPIRIT.crowd; // (the heart is one: it bites as itself)
        dress(e);
        e.home = { x: 0, z: 8 };
        e.realmBoss = true;
        // the heart is a share of a boss borrowed for the run: its fall is the run's end and nothing else (no loot or
        // experience of its own, no kill of that boss on the hero's record, no story step, no best time: world.js
        // killEnemy stops at noLoot, bossing.js bossResult at realmBoss). The run pays instead.
        e.noLoot = true; e.exp = e.expValue = e.goldValue = 0;
      }
    }
    D.left = this.enemies.filter((e) => e.realm && !e.dead).length;
    const room = SPIRIT_ROOMS[idx];
    this.emit('spiritRoom', { name: room.name, line: room.line, n: D.room + 1, of: D.rooms, tier: D.tier, left: Math.max(0, D.limit - D.clock), limit: D.limit });
  },
  /** The clock runs; a cleared hall opens the next; the heart's fall ends the run, and so does the clock. */
  spiritStep(dt) {
    const D = this.delve;
    if (D.state === 'done') return;
    D.clock += dt;
    if (D.clock >= D.limit) return this.spiritEnd(false);
    if (D.state === 'fight') {
      if (this.enemies.some((e) => e.realm && !e.dead)) return;
      if (D.room < D.rooms - 1) {
        D.state = 'open'; D.wait = SPIRIT.wait;
        this.emit('spiritClear', { n: D.room + 1, of: D.rooms, left: Math.max(0, D.limit - D.clock) });
        return;
      }
      return this.spiritEnd(true);
    }
    if (D.state === 'open') {
      D.wait -= dt;
      if (D.wait > 0) return;
      D.room++; D.state = 'fight';
      this.loadMap('delve', 'delve');
      this.spiritSpawn();
    }
  },
  /** The run is over: won (graded, paid, kept) or lost to the clock (what is left of the realm goes quiet). */
  spiritEnd(won) {
    const D = this.delve;
    D.state = 'done';
    if (!won) {
      for (const e of this.enemies) if (e.realm && !e.dead) { e.dead = true; e.hp = 0; e.noLoot = true; e.deadT = 0; }
      this.emit('spiritEnd', { won: false, tier: D.tier, secs: Math.round(D.clock * 10) / 10, room: D.room + 1, of: D.rooms });
      return;
    }
    const secs = Math.round(D.clock * 10) / 10, grade = spiritGrade(secs), base = spiritPay(D.tier, grade, this.heroes.length);
    this.addChestAt(0, 3, base.chest);
    for (const h of this.heroes) this.as(h, (p) => {
      const rec = this.spiritRec(p);
      const full = rec.runs < SPIRIT.daily, k = full ? 1 : SPIRIT.thin;
      rec.runs++; rec.clears++;
      const first = !(rec.top >= D.tier), was = rec.best[D.tier];
      const best = !(was > 0) || secs < was;
      if (best) rec.best[D.tier] = secs;
      rec.top = Math.max(rec.top, D.tier);
      if (D.tier >= rec.open) rec.open = Math.min(SPIRIT.maxTier, D.tier + (SPIRIT.opens[grade] || 1));
      const sand = Math.max(1, Math.round(base.sand * k)), starfire = Math.round(base.starfire * k);
      const dayWard = spiritDayWard(rec.runs, D.tier, p.level), ward = (first ? 1 : 0) + (dayWard ? 1 : 0);
      this.giveMisc('sand', sand);
      if (starfire > 0) this.giveMisc('starfire', starfire);
      if (ward) this.giveMisc('ward', ward);
      this.safeArrive(p); // the run is over: whatever was still in the air (a circle about to burst, a last shot) does not fell a hero who has just won
      this.questEvent('spirit', { tier: D.tier });
      this.emit('spiritEnd', { won: true, tier: D.tier, grade, secs, first, best, sand, starfire, ward, dayWard, full, runs: rec.runs, daily: SPIRIT.daily, open: spiritOpen(rec, p.level), heroes: this.heroes.length });
    });
  },
};
