// (2.12.0) The Test Realm. Ko Ko, 20 December 2026: "can you make sure i have proper testing environments so i can check
// what you add quickly but also as if i were an actual player (for things like power progression)".
//
// The Practice Yard answers "what does this skill do" (level 100, an empty floor, no damage taken). The Test Realm
// answers "how does this feel to a player": a test hero of any class, subclass and level, built as a player of that
// level would have it (the EXP earned level by level, the jobs passed, the story caught up, the skill points spent,
// the gear a player keeps from drops), played in the real world with real enemies, drops and EXP. It is kept apart:
// main.js writes its hero and its account to a store of their own (never the real heroes, never the server), and the
// save is marked a test hero, which the server refuses anyway. Only on a copy of the game (not the live site).
//
// In the realm a few switches stay at hand (the EXP rate, a level up, gear for the level, a heal) and the power panel
// keeps count of how the hero is doing: kills a minute, damage a second, damage taken, falls, EXP an hour, and the time
// to the next level at this rate. The world keeps the counts (realmNote, from its own events); realmStats reads them.
import { isNewSkill } from './pace.js';
import { EVENTS } from './surprises.js';
import { RUNE_IDS } from './runes.js';
import { dCos, dSin } from './dmath.js'; // (2.84.4)
import { PRACTICE } from './practice.js';
import { expToNext } from './defs.js';
import { CONFIG } from '../config.js';

export const REALM = {
  rates: [1, 2, 5, 10], // the EXP rates on offer (1: as a player earns it)
  // (2.12.2) Ko Ko: "can you allow option to have little cooldown in test realm". How fast cooldowns run: 1 as for a
  // player, 4 (short: a quarter of the wait), 0 (none: ready at once)
  // (2.14.3) -1: the main attack (Q) never waits and the rest do, as a MapleStory hero's mobbing skill (mana still paid):
  // to feel what a spammable main attack would be like before deciding on it
  cds: [1, 4, 0, -1],
  window: 120, // seconds the panel's "now" figures are taken over
  keep: 600, // seconds of notes kept (older ones are only in the totals)
};

/** A fresh realm state (World option `realm`). */
export function realmState(opts = {}) {
  const rate = REALM.rates.includes(opts.exp) ? opts.exp : 1;
  return { exp: rate, cd: REALM.cds.includes(opts.cd) ? opts.cd : 1, log: [], tot: { kills: 0, dealt: 0, taken: 0, downs: 0, exp: 0, since: 0 } };
}

/**
 * What the panel shows, from a realm state at sim time `now`: over the last REALM.window seconds (or since the realm
 * opened, if that is less) and over the whole visit. `toNext` is the hero's EXP still to earn for the next level.
 */
export function realmStats(R, now, toNext = 0) {
  const from = Math.max(R.tot.since, now - REALM.window), span = Math.max(1, now - from);
  const s = { kills: 0, dealt: 0, taken: 0, downs: 0, exp: 0 };
  for (const [t, k, n] of R.log) if (t >= from) s[k] += n;
  const all = Math.max(1, now - R.tot.since);
  const expHr = (s.exp / span) * 3600;
  return {
    span: Math.round(span),
    killsMin: (s.kills / span) * 60,
    dps: s.dealt / span,
    takenSec: s.taken / span,
    downs: s.downs,
    expHr,
    // minutes to the next level at this rate (null: no EXP coming in yet)
    nextMin: s.exp > 0 && toNext > 0 ? toNext / (s.exp / span) / 60 : null,
    total: { secs: Math.round(all), kills: R.tot.kills, killsMin: (R.tot.kills / all) * 60, downs: R.tot.downs, exp: R.tot.exp },
  };
}

export const realmMethods = {
  /** Each step: cooldowns run faster (or not at all) when asked. */
  realmStep(dt) {
    const R = this.realm, p = this.player;
    if (!R || !p || R.cd === 1) return;
    if (R.cd === -1) { if (p.cd.q > 0.5) p.cd.q = 0.5; return; } // (2.14.3) Q at a swing's pace, no more
    for (const k of Object.keys(p.cd)) if (p.cd[k] > 0) p.cd[k] = R.cd === 0 ? 0 : Math.max(0, p.cd[k] - dt * (R.cd - 1));
  },
  /** A note for the panel (from emit and gainExp). */
  realmNote(kind, n) {
    const R = this.realm;
    if (!R || !(n > 0)) return;
    R.tot[kind] += n;
    R.log.push([this.time, kind, n]);
    if (R.log.length > 4000 || (R.log.length && R.log[0][0] < this.time - REALM.keep)) {
      const cut = this.time - REALM.keep;
      let i = 0; while (i < R.log.length && (R.log[i][0] < cut || R.log.length - i > 4000)) i++;
      R.log.splice(0, i);
    }
  },
  /** The events the panel counts, as the world sends them (a single check in emit when there is no realm). */
  realmEvent(type, d) {
    if (type === 'damage') {
      if (d.who === 'enemy' && !d.troop && !d.reflected) this.realmNote('dealt', d.amount);
      else if (d.who === 'player') this.realmNote('taken', d.amount);
    } else if (type === 'death' && !d.ally) this.realmNote('kills', 1);
    else if (type === 'playerDown') this.realmNote('downs', 1);
  },
  /** The realm's own commands (only in a world made with the `realm` option: the server never makes one). */
  realmDo(c) {
    const R = this.realm, p = this.player;
    if (!R || !p) return;
    switch (c.do) {
      case 'exp': if (REALM.rates.includes(c.n)) { R.exp = c.n; this.emit('realm', { what: 'exp', n: c.n }); } break;
      case 'cd': if (REALM.cds.includes(c.n)) { R.cd = c.n; this.emit('realm', { what: 'cd', n: c.n }); } break;
      // a level, earned (its milestone, skill point and the rest come as they would), at the realm's rate of 1
      case 'level': {
        const want = Math.min(CONFIG.MAX_LEVEL, p.level + Math.max(1, Math.min(10, Math.floor(Number(c.n) || 1))));
        R.raw = true; // (gainExp takes the amount as it is: no rate, no bonuses, and no note for the panel)
        for (let g = 0; p.level < want && g < 40; g++) this.gainExp(Math.max(1, expToNext(p.level) - (p.exp || 0)));
        R.raw = false;
        this.emit('realm', { what: 'level', level: p.level });
        break;
      }
      case 'glimmer': { const o = this.interactables().find((q) => q.kind === 'sign' && q.id === c.id); if (o) { p.x = p.px = o.x + 1.1; p.z = p.pz = o.z + 0.9; } break; } // (2.112.0) ?try=glimmer
      case 'roads': { const D = this.patrol; if (D) { const f = D.band[0], g = D.band[1], c = this.clampToArena((f.x + g.x) / 2 + 1, (f.z + g.z) / 2 - 6.5, 1); p.x = p.px = c.x; p.z = p.pz = c.z; this.pushOut(p, p.radius); p.px = p.x; p.pz = p.z; p.facing = Math.PI / 2; p.moveTarget = null; this.safeArrive(p); } break; } // (north of them: the bar along the top hides what is further up) (2.115.1) ?try=roads: beside the two of the watch, in sight of them
      case 'pathready': p.level = Math.max(30, p.level || 1); p.job1 = p.job2 = true; p.quests[`job2_${this.cls}`] = { s: 'done', n: 1 }; this.recalcStats(); p.hp = p.stats.maxHp; break; // (2.113.2) ?try=path: the trial beaten, and a path to choose
      case 'jobfresh': for (const q of this.tree() || []) if (isNewSkill(q)) delete p.sk[q.id]; this.recalcStats(); break; // (2.112.0) ?try=job: the job just taken, and nothing learnt from it yet
      case 'floor': this.enterFloor(c.n); break; // (30 Dec) to try the floors before they open (sim/floors.js)
      case 'clearLog': R.log.length = 0; for (const k of Object.keys(R.tot)) R.tot[k] = 0; R.tot.since = this.time; this.emit('realm', { what: 'clearLog' }); break;
      case 'res': R.res = c.n === null || c.n === 'own' ? null : Math.max(0, Math.min(999, Math.floor(Number(c.n) || 0))); p.resSure = 0; this.recalcStats(); this.emit('realm', { what: 'res', n: R.res }); break; // (28 Dec) Ko Ko: "Can you let me select how much resonance i will get in the test realm"
      // (2.84.4) something to try a skill on, wherever you stand: dummies that do nothing, or five foes of your level; and the ground clear again
      case 'dummy': case 'foes': case 'crowd': {
        if (this.enemies.filter((e) => e.realmBrought && !e.dead).length > 10) break;
        const a = p.facing || 0, n = c.do === 'dummy' ? 3 : c.do === 'crowd' ? 9 : 5; // (2.106.0) crowd: nine, scattered, for a skill that brings them together (sim/gather.js)
        for (let i = 0; i < n; i++) {
          const d = c.do === 'dummy' ? (i ? 7.5 : 5) : 7 + (i % 2) * 2, s = c.do === 'dummy' ? (i ? (i === 1 ? -2.2 : 2.2) : 0) : (i - 2) * 2;
          const q = i * 2.39996, far = 2.5 + 5 * Math.sqrt((i + 0.5) / n), at = c.do === 'crowd' ? this.clampToArena(p.x + dCos(a) * 6 + dCos(q) * far, p.z + dSin(a) * 6 + dSin(q) * far, 1.5) : this.clampToArena(p.x + dCos(a) * d - dSin(a) * s, p.z + dSin(a) * d + dCos(a) * s, 1.5);
          const e = this.spawnEnemy(c.do === 'dummy' ? 'training_dummy' : PRACTICE.foes[i % PRACTICE.foes.length], { x: at.x, z: at.z, level: p.level });
          if (!e) continue;
          e.x = e.px = e.homeX = at.x; e.z = e.pz = e.homeZ = at.z; e.home = null; e.noLoot = true; e.realmBrought = true; e.aggro = c.do === 'foes'; if (c.do === 'crowd') { e.noAcquire = true; e.maxHp = e.hp = e.maxHp * 40; } // (they stand and take it)
        }
        this.emit('realm', { what: c.do });
        break;
      }
      // (2.108.0) the travelling merchant beside you, or a rune a few steps away
      case 'merchant': { this.merchant = null; const mc = this.spawnMerchant(), at = this.clampToArena(p.x + 2.2, p.z, 1); if (mc) { mc.x = at.x; mc.z = at.z; mc.left = 900; } p.gold = Math.max(p.gold || 0, 500000); p.tickets = Math.max(p.tickets || 0, 200); this.emit('realm', { what: 'merchant' }); break; }
      case 'rune': { const at = this.clampToArena(p.x + 6, p.z, 1.5); p.runeWait = 0; this.happening = { kind: 'rune', x: at.x, z: at.z, r: EVENTS.rune.r, state: 'waiting', t: EVENTS.rune.life, rune: RUNE_IDS.includes(c.id) ? c.id : 'lances', k: 0 }; this.emit('realm', { what: 'rune' }); break; }
      case 'clear': this.enemies = this.enemies.filter((e) => !e.realmBrought); this.emit('realm', { what: 'clear' }); break;
      case 'heal': p.hp = p.stats.maxHp; p.mp = p.stats.maxMp || p.mp; this.emit('realm', { what: 'heal' }); break;
    }
  },
};
