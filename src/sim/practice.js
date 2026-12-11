// (1.74.23) The Practice Yard. Ko Ko, 11 December 2026: "its really hard for me to try out all the unlockable skills/
// awakened skills to review. I also don't want to cheat my account as i love playing this game and trying out the new
// stuff. However i still need ways to check if the new skills are good or not".
//
// A world of its own (World option `practice`), made from a copy of the hero's save and thrown away on leaving: the
// game never writes it (main.js: persist and the store calls stand down while it is open, and the account in memory
// is put back as it was). Inside: the Echo Ring's empty floor (no waves come), any subclass of the hero's class,
// every skill at its level, the subclass's job advancement on or off, its form at a press, and enemies, elites, any
// boss or the training dummy brought in on request. Taking no damage and skills without cooldowns are switches.
import { ENEMIES } from './defs.js';
import { SPECS } from './talents.js';
import { JOBS } from './jobs.js';
import { CONFIG } from '../config.js';
import { dCos, dSin } from './dmath.js'; // (the simulation's own maths, the same in every browser)

/** What the yard can bring in: the dummy, ordinary foes, and every boss that stands on its own two feet. */
export const PRACTICE = {
  level: 100, // at least this level inside (every skill open)
  foes: ['grunt', 'knight', 'brute'],
  away: 7, // how far in front of the hero things arrive
};
/** Every boss the yard can call, by name: [type, name]. */
export function practiceBosses() {
  const L = Object.entries(ENEMIES).filter(([, d]) => d && d.boss && d.name && !d.summon && !d.dummy).map(([k, d]) => [k, d.name]);
  const n = {}; for (const [, name] of L) n[name] = (n[name] || 0) + 1;
  return L.map(([k, name]) => [k, n[name] > 1 ? `${name} (${k})` : name]).sort((a, b) => a[1].localeCompare(b[1]));
}
/** The yard's copy of a hero's save: the same hero, at least PRACTICE.level, every skill rank at least one. */
export function practiceSave(save, cls, spec) {
  const s = JSON.parse(JSON.stringify(save || {}));
  s.cls = cls;
  s.level = Math.max(PRACTICE.level, s.level || 1);
  if (spec && SPECS[spec] && SPECS[spec].cls === cls) s.spec = spec;
  const r = Object.assign({}, s.ranks);
  for (const k of ['q', 'w', 'e', 'r', 'z', 'x', 'c', 'b1', 'b2', 'b3', 'd', 'f']) r[k] = Math.max(1, r[k] || 0);
  s.ranks = r;
  return s;
}

export const practiceMethods = {
  /** Each step in the yard: no damage taken (when asked), no cooldowns (when asked), and up again at once if felled. */
  stepPractice() {
    const P = this.practice, p = this.player;
    if (!P || !p) return;
    if (P.noCd) for (const k of Object.keys(p.cd)) p.cd[k] = 0;
    if (P.limit && P.noCd && !(p.limitT > 0)) p.limit = 100; // (1.74.26) Dimension Step's gauge kept full too
    if (p.dead) { p.dead = false; p.hp = p.stats.maxHp; this.gameOver = false; this.emit('respawn'); }
  },
  /** A request from the yard's panel. */
  practiceDo(c) {
    const P = this.practice, p = this.player;
    if (!P || !p) return;
    const ahead = (d, side = 0) => {
      const a = p.facing || 0;
      return { x: p.x + dCos(a) * d - dSin(a) * side, z: p.z + dSin(a) * d + dCos(a) * side };
    };
    const bring = (type, at, extra = {}) => {
      if (!ENEMIES[type]) return null;
      const e = this.spawnEnemy(type, { x: at.x, z: at.z, level: p.level });
      if (!e) return null;
      e.x = e.px = e.homeX = at.x; e.z = e.pz = e.homeZ = at.z; e.aggro = !extra.still; e.home = null; e.noLoot = true; // (1.74.26) its home where it stands: a dummy walked back to the Ring's own spot ("a fixed location on the east")
      if (extra.elite) this.makeElite(e, 2); // (the game's own elites: two affixes)
      return e;
    };
    switch (c.do) {
      // (1.74.26) Ko Ko: "the practice yard should spawn the dummy on the player's cursor (but not outside the map)"
      case 'dummy': { const at = Number.isFinite(c.x) && Number.isFinite(c.z) ? this.clampToArena(c.x, c.z, 1.5) : ahead(PRACTICE.away); const e = bring('training_dummy', at, { still: true }); if (e) this.emit('practice', { what: 'dummy' }); break; }
      case 'pack': for (let i = 0; i < 5; i++) bring(PRACTICE.foes[i % PRACTICE.foes.length], ahead(PRACTICE.away + (i % 2) * 2, (i - 2) * 2)); this.emit('practice', { what: 'pack' }); break;
      case 'elite': bring('knight', ahead(PRACTICE.away), { elite: true }); this.emit('practice', { what: 'elite' }); break;
      // (c.boss: the command's own `type` is 'practice')
      case 'boss': { const e = ENEMIES[c.boss] && ENEMIES[c.boss].boss ? bring(c.boss, ahead(PRACTICE.away + 3)) : null; this.emit('practice', { what: e ? 'boss' : 'noBoss', name: e ? e.def.name : '' }); break; }
      case 'clear': this.enemies.length = 0; this.projectiles = (this.projectiles || []).filter((q) => q.friendly); this.hazards = []; this.emit('practice', { what: 'clear' }); break;
      case 'god': P.god = !!c.on; break;
      case 'noCd': P.noCd = !!c.on; break;
      case 'spec':
        if (SPECS[c.id] && SPECS[c.id].cls === this.cls && p.spec !== c.id) {
          // (free here: the gold a respec costs is put back, as the yard's gold is not the hero's anyway)
          if (p.form) this.leaveForm('switch');
          const gold = p.gold; p.gold = Math.max(p.gold, this.respecCost()); this.respec(); p.gold = gold;
          this.chooseSpec(c.id);
          this.emit('practice', { what: 'spec', id: c.id });
        }
        break;
      case 'job':
        if (p.spec && JOBS[p.spec]) { p.job = Object.assign({}, p.job, { [p.spec]: c.on ? 1 : 0 }); this.recalcStats(); this.emit('practice', { what: 'job', on: !!c.on }); }
        break;
      case 'awaken': // (1.76) every Skill Awakening on, to try
        this.practice.awaken = !!c.on;
        this.emit('practice', { what: 'awaken', on: !!c.on });
        break;
      case 'form':
        if (p.spec && !p.form) this.enterForm(p.spec);
        else if (p.form && c.on === false) this.leaveForm('switch'); // (1.74.26) and out again
        break;
      // (1.74.26) Ko Ko: "a button to open UI to unlock/enable all skills": every skill's rank at once (1 to the most)
      case 'ranks': {
        const n = Math.max(1, Math.min(CONFIG.MAX_RANK, Math.floor(Number(c.n) || 1)));
        for (const k of Object.keys(this.kit)) { const d = this.kit[k]; if (d && !d.passive && !d.rankOf && k in p.ranks) p.ranks[k] = n; }
        for (const k of ['q', 'w', 'e', 'r']) p.ranks[k] = n;
        this.recalcStats(); this.emit('practice', { what: 'ranks', n });
        break;
      }
      // Dimension Step (V), which the Ring never allows and the story opens late: open here on request, its gauge full
      case 'limit': P.limit = !!c.on; if (P.limit) p.limit = 100; this.emit('practice', { what: 'limit', on: P.limit }); break;
      case 'limitFill': if (P.limit) p.limit = 100; break;
      case 'heal': p.hp = p.stats.maxHp; for (const k of Object.keys(p.cd)) p.cd[k] = 0; break;
    }
  },
};
