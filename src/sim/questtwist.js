// (1.80) Quest twists. Ko Ko, 12 December 2026: "can we make the quests feel fun rather than a chore". 43 of the 129
// quests were "kill N of X", with counts up to 25, and almost none used the combat. He chose: fewer kills, and a twist
// on every kill quest. Each twist is one of:
//   leader   partway through, their leader turns up: a named one with one elite trick, to beat
//   thief    partway through, one of them carries something and bolts: catch it before it gets away (it comes back)
//   parry    turn N of their blows aside (the parry; a shot counts)
//   riposte  finish N of them with the parry's riposte
//   many     catch K of them with one skill, N times
//   streak   K in a row, each within `gap` seconds of the last
//   skill    finish N of them with one named skill (2.73.0, sim/pathquests.js: a path's own)
//   breath   N of them brought down by another's last breath (2.47.0, sim/lastbreath.js)
// (1.98) A job trial's foe is a leader with more to it: `type` (its kind, whatever lives on the map), `level` (its own,
// not the top of the map's), `hp` and `scale` (in place of a leader's), and `trial: true` so the page can say so.
// A quest is ready when its kills are done and its twist is. The twist is written in each quest (story.js `twist`), with
// a line in its giver's voice at the end of the offer.
import { QUESTS, NPCS } from './story.js';
import { AFFIXES } from './endgame.js';
import { ENEMIES } from './defs.js';
import { MAPS } from './maps.js';
import { dCos, dSin, dHypot } from './dmath.js';

export const TWIST = {
  leaderAt: 0.3, // the leader comes once this share of the kills is done ((2.112.0) sooner: it is the quick way to finish)
  thiefAt: 0.3,
  leaderHp: 3, // times one of them (a Storied enemy is 5, an elite 2.6)
  leaderDmg: 1.1,
  leaderScale: 1.3,
  leaderReward: 4, // EXP and gold
  thiefHp: 3, // so it takes more than one blow, and there is a chase
  back: 12, // seconds before a thief that got away (or a leader left behind) comes back
  gap: 6, // a streak's seconds between kills
  near: [9, 13], // how far away a leader turns up
  far: [14, 18], // ...and a thief hides
};
const SKILL = new Set(['q', 'w', 'e', 'r', 'z', 'en1', 'en2', 'job']);

/** How much of the twist is needed: a count, a streak's length, or 1 (a leader beaten, a thief caught). */
export function twistNeed(q) {
  const t = q && q.twist;
  if (!t) return 0;
  return t.kind === 'streak' ? t.k : t.n || 1;
}
export function twistDone(q, st) {
  return !q.twist || (st.t || 0) >= twistNeed(q);
}
/**
 * (2.112.0) A twist is a shortcut now, not a second wall. Ko Ko, 31 December 2026: "these types of quests are really bad, could remove or make much easier to finish the secondary condition". The kills alone finish
 * a quest; doing its trick well finishes it sooner: each parry, riposte or burst is worth so many kills more, a run of kills its own length again, and a leader or a thief beaten is the whole of it. Only a job's
 * trial must be beaten (`trial`), and that one comes to you.
 */
export const twistMust = (q) => !!(q && q.twist && q.twist.trial);
export const twistOver = (q, st) => !twistMust(q) || twistDone(q, st);
export const TWIST_WORTH = { parry: 2, riposte: 2, skill: 1, breath: 2, many: 3 };
/** The kills after which the leader or thief comes. */
export function twistAt(world, q) {
  const t = q.twist, need = world.questNeed(q);
  return Math.max(1, Math.ceil(need * (t.at || (t.kind === 'thief' ? TWIST.thiefAt : TWIST.leaderAt))));
}

/** The first maps this kind of enemy lives on, by name (as the quest's goal says them). */
const homes = {}; const homesOf = (type) => (homes[type] ||= Object.values(MAPS).filter((m) => !m.safe && !m.lairOf && !m.bossOnly && m.roster && m.roster[type]).sort((a, b) => (a.level || 0) - (b.level || 0)).slice(0, 2).map((m) => m.name).join(' or ') || 'the wild');

/**
 * (1.104) The twist as a step of the quest, like its goal: `{ text, n, need, done, note }`. Ko Ko: "quests with
 * multiple conditions ... should list them clearly with good readability. Currently they are indexed different for each
 * condition which can be confusing." So every condition reads the same way: what to do, then how far along (n of need),
 * with anything else (where the leader is) as a note under it.
 */
export function twistStep(world, id, q, st) {
  const t = q.twist;
  if (!t || !st) return null;
  const n = st.t || 0, need = twistNeed(q), done = twistDone(q, st);
  const trick = t.affix && AFFIXES[t.affix] ? ` (${AFFIXES[t.affix].name})` : '';
  const mid = (name) => name.replace(/^(The|A) /, (a) => a.toLowerCase()); // "Catch the Belled Hog", not "Catch The"
  const comes = `it comes to you in ${q.goal && q.goal.map && MAPS[q.goal.map] ? MAPS[q.goal.map].name : homesOf(q.goal && q.goal.enemy)}`; // (2.111.4) "turns up once 3 are down", with six down
  const W = TWIST_WORTH[t.kind], more = `each counts as ${W} more`, bonus = !t.trial; // (2.112.0) bonus: not asked for, only quicker
  switch (t.kind) {
    case 'parry': return { text: 'Faster: parry their blows', n, need, done, bonus, note: done ? '' : more };
    case 'riposte': return { text: "Faster: finish them with the parry's riposte", n, need, done, bonus, note: done ? '' : more };
    case 'skill': { const d = world.kit && world.kit[t.slot]; return { text: `Faster: bring them down with ${d ? d.name : 'your new skill'}`, n, need, done, bonus, note: done ? '' : more }; } // (2.73.0)
    case 'breath': return { text: 'Faster: let their bursts bring others down', n, need, done, bonus, note: done ? '' : more }; // (2.47.0)
    case 'many': return { text: `Faster: catch ${t.k} at once with one skill`, n, need, done, bonus, note: done ? '' : more };
    case 'streak': return { text: `Faster: defeat ${t.k} in a row`, n: Math.min(n, need), need, done, bonus, note: done ? '' : `each within ${t.gap || TWIST.gap} s of the last. It counts as ${t.k} more` };
    case 'leader': case 'thief': {
      const here = !done && world.enemies && world.enemies.some((e) => !e.dead && (e.qLead === id || e.qThief === id)), due = (st.n || 0) >= twistAt(world, q), thief = t.kind === 'thief';
      const where = here ? (thief ? 'here now: it runs a little, then turns and fights' : 'here now: follow the arrows') : due ? comes : `${t.trial ? 'comes to you' : thief ? 'turns up' : 'their leader comes'} once ${twistAt(world, q)} are down`;
      return { text: `${bonus ? 'Faster: ' : ''}${bonus ? (thief ? 'catch' : 'beat') : 'Beat'} ${mid(t.name)}${trick}`, n: done ? 1 : 0, need: 1, done, bonus, note: done ? '' : bonus ? `${where}. That finishes it` : where };
    }
  }
  return null;
}

/** What the quest log and tracker say about the twist, now, as one line (kept for anything that wants it whole). */
export function twistText(world, id, q, st) {
  const S = twistStep(world, id, q, st);
  if (!S) return '';
  return `${S.text}${S.need > 1 ? ` · ${S.n}/${S.need}` : S.done ? ' · done' : ''}${S.note ? ` (${S.note})` : ''}`;
}

export const twistMixin = {
  /** Does this enemy count for this quest's goal (its kind, and its map)? */
  twistFits(q, e) {
    const g = q.goal;
    if (!e || !e.def || e.def.boss || e.def.summon) return false;
    if (g.enemy && g.enemy !== e.type) return false;
    if (g.map && !(this.map && this.map.id === g.map)) return false;
    if (g.starlit && !this.starlit().met) return false; // (2.57.0)
    return true;
  },
  /** The quests in hand with a twist of this kind, that this enemy counts for. */
  twistQuests(kind, e) {
    const p = this.player, out = [];
    for (const id in p.quests) {
      const st = p.quests[id], q = QUESTS[id];
      if (!q || !q.twist || q.twist.kind !== kind || st.s !== 'active' || twistDone(q, st)) continue;
      if (e && !this.twistFits(q, e)) continue;
      out.push([id, q, st]);
    }
    return out;
  },
  /** Some of the twist done: count it, say so, and see whether the quest is ready. */
  twistGain(id, q, st, amount = 1, set = null) {
    const need = twistNeed(q);
    const was = st.t || 0;
    st.t = set != null ? Math.max(was, Math.min(need, set)) : Math.min(need, was + amount);
    if (st.t === was) return;
    if (!twistMust(q)) { const all = this.questNeed(q), k = q.twist.kind, more = k === 'leader' || k === 'thief' ? all : k === 'streak' ? (twistDone(q, st) ? q.twist.k : 0) : (st.t - was) * (TWIST_WORTH[k] || 1); st.n = Math.min(all, (st.n || 0) + more); } // (2.112.0) what the trick is worth
    this.twistCheck(id, q, st, true);
  },
  /** Ready when the kills and the twist are both done. */
  twistCheck(id, q, st, said) {
    const need = this.questNeed(q);
    const done = twistDone(q, st);
    const was = st.s;
    if (st.n >= need && twistOver(q, st)) st.s = 'ready';
    this.questStamp++;
    if (said) this.emit('questTwist', { id, what: done ? 'done' : 'progress', name: q.name, n: st.t || 0, need: twistNeed(q), kind: q.twist.kind, ready: st.s === 'ready' });
    if (was !== 'ready' && st.s === 'ready') { // the usual "Done. Return to..." banner
      const giver = NPCS[this.questTaker(q.giver)];
      this.emit('quest', { id, what: 'ready', name: q.name, n: st.n, need, giver: giver ? giver.name : '' });
    }
  },
  /** (questEvent) a kill that counted for the quest: the leader or thief down, and the streak. */
  twistKill(id, q, st, e) {
    const t = q.twist;
    if (!t || twistDone(q, st)) return;
    if (t.kind === 'leader' && e.qLead === id) this.twistGain(id, q, st, 1);
    else if (t.kind === 'skill' && e.twSrc && e.twSrc[t.slot] > this.time - 3) this.twistGain(id, q, st, 1); // (2.73.0) struck by it in its last three seconds
    else if (t.kind === 'breath' && e.byBreath) this.twistGain(id, q, st, 1); // (2.47.0)
    else if (t.kind === 'thief' && e.qThief === id) this.twistGain(id, q, st, 1);
    else if (t.kind === 'streak') {
      this.twistRun = this.twistRun || {};
      const key = this.cur.pid + ':' + id, r = this.twistRun[key];
      const run = r && this.time - r.at <= (t.gap || TWIST.gap) ? r.n + 1 : 1;
      this.twistRun[key] = { n: run, at: this.time };
      if (run > (st.t || 0)) this.twistGain(id, q, st, 0, run);
    }
  },
  /** (the parry) a blow turned aside: `e` struck it (or fired the shot). */
  twistParry(e) {
    for (const [id, q, st] of this.twistQuests('parry', e)) this.twistGain(id, q, st, 1);
  },
  /** (the riposte) an enemy it finished. */
  twistRiposte(e) {
    for (const [id, q, st] of this.twistQuests('riposte', e)) this.twistGain(id, q, st, 1);
  },
  /** (hitEnemy) a skill's hit: once K that count are caught by one cast, it counts once. */
  twistHit(e, opts) {
    const p = this.player;
    if (p.twSkill && opts.source === p.twSkill) (e.twSrc || (e.twSrc = {}))[opts.source] = this.time;
    if (!p.twMany || !SKILL.has(opts.source)) return;
    const seq = this.castSeq || 0;
    if (!p.twCast || p.twCast.seq !== seq) p.twCast = { seq, ids: new Set(), counted: new Set() };
    p.twCast.ids.add(e.id);
    for (const [id, q, st] of this.twistQuests('many', e)) {
      if (p.twCast.counted.has(id)) continue;
      let n = 0;
      for (const o of this.enemies) if (p.twCast.ids.has(o.id) && this.twistFits(q, o)) n++;
      if (n >= q.twist.k) { p.twCast.counted.add(id); this.twistGain(id, q, st, 1); }
    }
  },
  /** Once a second, for each hero: bring a leader or thief that is due, and note which twists to watch hits for. */
  twistStep(dt) {
    const p = this.player;
    p.twT = (p.twT || 0) - dt;
    if (p.twT > 0) return;
    p.twT = 1;
    let many = false, skill = null;
    for (const id in p.quests) {
      const st = p.quests[id], q = QUESTS[id];
      if (!q || !q.twist || st.s !== 'active') continue;
      if (st.n >= this.questNeed(q) && twistOver(q, st)) { this.twistCheck(id, q, st, false); continue; } // (2.112.0) one from before, waiting on its trick with every kill done
      if (twistDone(q, st)) continue;
      if (q.twist.kind === 'many') many = true;
      if (q.twist.kind === 'skill') skill = q.twist.slot; // (2.73.0)
      if (q.twist.kind === 'leader' || q.twist.kind === 'thief') this.twistBring(id, q, st);
    }
    p.twMany = many;
    p.twSkill = skill;
  },
  /** Where this quest's leader or thief may come: out in the world, on a map where its kind lives. */
  twistWhere(q) {
    if (this.mode !== 'explore' || this.trial || !this.map || this.map.safe || (this.instanced && this.instanced())) return null;
    if (MAPS[this.map.id] && MAPS[this.map.id].lairOf) return null;
    const g = q.goal, spawns = (this.map.spawns || []).filter((s) => ENEMIES[s.type] && !ENEMIES[s.type].boss);
    if (g.map && this.map.id !== g.map) return null;
    if (q.twist && q.twist.type && ENEMIES[q.twist.type] && !ENEMIES[q.twist.type].boss) return g.map ? q.twist.type : null; // (1.98) a trial's foe: its own kind, on its own map
    if (g.enemy) return spawns.some((s) => s.type === g.enemy) || (g.map && this.map.id === g.map && ENEMIES[g.enemy]) ? g.enemy : null;
    if (!spawns.length) return null;
    const count = {};
    for (const s of spawns) count[s.type] = (count[s.type] || 0) + 1;
    return Object.keys(count).sort((a, b) => count[b] - count[a] || (a < b ? -1 : 1))[0];
  },
  twistBring(id, q, st) {
    const p = this.player, t = q.twist;
    if (st.n < twistAt(this, q)) return;
    const mark = t.kind === 'leader' ? 'qLead' : 'qThief';
    if (this.enemies.some((e) => !e.dead && e[mark] === id)) return; // one each, shared by everyone on the quest
    this.twistWait = this.twistWait || {};
    const key = this.cur.pid + ':' + id;
    if (this.twistWait[key] && this.time < this.twistWait[key] && this.time > this.twistWait[key] - TWIST.back - 1) return;
    const type = this.twistWhere(q);
    if (!type || p.dead) return;
    const r = this.streamRng('twist', (this.twistN = (this.twistN || 0) + 1));
    const [d0, d1] = t.trial ? [6, 8] : t.kind === 'leader' ? TWIST.near : TWIST.far; // (2.112.0) a trial's foe: right in front of you
    let x = p.x, z = p.z;
    for (let i = 0; i < 20; i++) {
      const a = r() * Math.PI * 2, d = d0 + r() * (d1 - d0);
      const c = this.clampToArena(p.x + dCos(a) * d, p.z + dSin(a) * d, 1);
      x = c.x;
      z = c.z;
      if (!this.obstacles.some((o) => dHypot(o.x - x, o.z - z) < (o.r || 1) + 1.2) && !(i < 16 && (this.map.portals || []).some((g) => dHypot(g.x - x, g.z - z) < (g.r || 2) + 6)) /* (2.112.0) never in a gateway: a fight there walked you out of the map */) break;
    }
    const level = Math.max(1, t.level || this.map.levelMax || this.map.level || p.level);
    const e = this.spawnEnemy(type, { x, z, level });
    e.x = e.px = x;
    e.z = e.pz = z;
    e.rare = t.name; // its name over its head, the gold ring and dot, and a Storied enemy's spoils
    e.named = 'twist:' + id; // never banked for another quest
    e[mark] = id;
    if (t.kind === 'leader') {
      e.elite = t.affix ? [t.affix] : null;
      e.swift = t.affix === 'swift';
      e.maxHp = e.hp = Math.round(e.maxHp * (t.hp || TWIST.leaderHp));
      e.dmgMult *= t.trial ? 1 : TWIST.leaderDmg; // (2.6.9) a job trial's foe hits as hard as its kind: Ko Ko, of Old Quickfoot, "way too strong ... not fun to fight"
      e.expValue *= TWIST.leaderReward;
      e.goldValue = Math.round(e.goldValue * TWIST.leaderReward);
      e.radius *= t.scale || TWIST.leaderScale;
      if (t.scale) e.troveSize = t.scale; // (1.98) a trial's foe is drawn that much taller
      e.home = null;
      e.aggro = true; // it comes for you
    } else {
      e.maxHp = e.hp = Math.round(e.maxHp * TWIST.thiefHp);
      e.home = null;
      e.fleeing = false;
      e.state = 'recover';
      e.t = 0;
    }
    this.emit('questTwist', { id, what: t.kind, name: t.name, quest: q.name, eid: e.id, x, z, affix: t.affix || null, trial: t.trial ? true : undefined });
  },
  /** (stepThief) a quest's thief got away: it comes back a little later. */
  twistEscaped(e) {
    const id = e.qThief, q = QUESTS[id];
    this.twistWait = this.twistWait || {};
    for (const h of this.heroes) {
      const st = h.player.quests && h.player.quests[id];
      if (!st || st.s !== 'active') continue;
      st.got = true;
      this.twistWait[h.pid + ':' + id] = this.time + TWIST.back;
    }
    this.questStamp++;
    this.emit('questTwist', { id, what: 'escaped', name: q && q.twist ? q.twist.name : 'It', x: e.x, z: e.z });
  },
};
