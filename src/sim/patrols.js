// (2.115.0) Locals at work on the ordinary roads, all the time: something to measure yourself by. Ko Ko, 1 January 2027: "from the players' perspective, they have nothing to compare their strength with (also can't compare with other
// players as we are still small) thus they can easily get bored. also make sure the ally NPCs actually can do some dmg not zero, with the enemy hp going down".
//
// Two or three of Haven's watch go from camp to camp near the way in. They fight whoever lives there, as in a battle (sim/battles.js bandStep, warStep): one of them needs BATTLE.slow seconds for an enemy the hero fells in two or three blows. They take
// nobody's fight away: an enemy the hero strikes is the hero's from then on, and nothing is paid for one the locals felled. They are never beaten, and say something now and then about what they have just seen you do.
import { dCos, dSin, dHypot } from './dmath.js';
import { ENEMIES } from './defs.js';
export const PATROL = { near: 9, most: 3, rest: 7, camps: 4, mend: 0.06, bark: 24, hear: 15, hp: 7 }; // how near an enemy must be to be taken on; how many at once; seconds between camps; how many camps they go round; of their health, a second, when nobody is at them; seconds between two remarks; metres you can hear one from; their health, in an ordinary enemy's
const W = (id, name, cls, gender, rar, k = 1, lead = false) => ({ id, name, cls, gender, rar, k, lead });
const NED = W('ned', 'Ned', 'warrior', 'm', 0), TULLY = W('tully', 'Tully', 'archer', 'm', 1), MERRIT = W('merrit', 'Merrit', 'rogue', 'f', 1, 1.15), ANSA = W('ansa', 'Ansa', 'archer', 'f', 1), ODA = W('oda', 'Captain Oda', 'warrior', 'f', 3, 2.4, true);
/** By map: who, and what they say. `saw`: you felled one they were on; `many`: you felled several at once beside them; `idle`: you walk past. `after`: once you have held the gate with them; `later`: and once the drums at the Keep are quiet (2.117.1). */
export const PATROLS = {
  greenwood: { band: [NED, TULLY],
    idle: [['ned', "Evening. Don't mind us, we'll only be another ten minutes on this one."], ['tully', 'Ned, left. No, your other left.']],
    saw: [['ned', "How did you do that? Do it again, I wasn't looking."], ['tully', 'I was about to get that one. I was! Give me another minute.'], ['ned', "I've been hitting that one since lunch."]],
    many: [['tully', "All of them? At once? That's our whole evening you just did."], ['ned', "Tully, are you seeing this? Tell me you're seeing this."]],
    after: [['ned', "It's you! Tully, it's the one from the gate!"], ['tully', "Ned tells everybody about you. He's got the number wrong, it was more than that."]],
    later: [['ned', 'They still come down in the evenings. We say good evening to them first, now.'], ['tully', "Eleven last night. Captain thanked every one of them, and then we turned them round."]] },
  fen: { band: [MERRIT, ANSA],
    idle: [['ansa', "Mind the deep bits. Merrit didn't, and we're not talking about it."], ['merrit', 'Quiet. I nearly had it that time.']],
    saw: [['ansa', 'Nine arrows, I put in that thing. Nine!'], ['merrit', 'I had a whole plan for that one. It was a good plan, too.'], ['ansa', "You didn't even slow down."]],
    many: [['merrit', "I've never seen anybody do that. I didn't know you could do that."], ['ansa', "Right. We'll just hold your coat, shall we?"]],
    after: [['merrit', "I've been practising since the gate. Watch. ...All right, don't watch."], ['ansa', 'Oh good, you came. We can sit down for a bit.']],
    later: [['merrit', 'How are the boots? ...No, keep them. They suit you better.'], ['ansa', "I slept for ten hours, after that yard. Ten! I'd forgotten you could."]] },
  ridge: { band: [ODA, NED],
    idle: [['oda', 'Watch their feet, Ned. Not yours, theirs!'], ['ned', 'Captain says I can lead the next one. She said maybe. She said we would see.']],
    saw: [['oda', "That would have taken me a while, and I don't say that lightly."], ['ned', "See, Captain? That's how I want to do it."]],
    many: [['oda', "I've trained people for nineteen years, and there's nothing I could teach you."], ['ned', 'I lost count. I actually lost count!']],
    after: [['oda', 'The gate has been quiet since that night. People are sleeping. That was you.'], ['ned', 'I told my mother about you. She wants you to come for dinner.']],
    later: [['oda', 'I hang a lamp out on the gate every evening. I want them to see that somebody is up.'], ['ned', 'I keep that duty list in my coat. Forty men. I want to learn all their names.']] },
};
/** A patrol in an update, and out of one: the few numbers that change (who they are, both sides know). */
export const patrolRow = (D) => D.band.map((f) => [Math.round(f.x * 100) / 100, Math.round(f.z * 100) / 100, Math.round(f.facing * 100) / 100, Math.round((1000 * f.hp) / Math.max(1, f.maxHp)), (f.moving ? 1 : 0) + (f.tid ? 2 : 0)]);
export const patrolFrom = (map, rows) => { const P = PATROLS[map]; return P && Array.isArray(rows) && rows.length === P.band.length ? { band: rows.map(([x, z, facing, hp, mv], i) => ({ ...P.band[i], x, z, facing, hp, maxHp: 1000, moving: !!(mv & 1), guard: !!(mv & 2) })) } : null; };
export const patrolMethods = {
  patrolStart() {
    this.patrol = null; const P = this.map && PATROLS[this.map.id]; if (!P || this.mode !== 'explore' || this.trial || this.practice || !this.map.portals || !this.map.portals.length) return;
    const g = this.map.portals[0], near = this.camps.filter((c) => c.slots.length && !c.slots.some((s) => (ENEMIES[s.type] || {}).boss) && dHypot(c.def.x - g.x, c.def.z - g.z) > 10).sort((a, b) => dHypot(a.def.x - g.x, a.def.z - g.z) - dHypot(b.def.x - g.x, b.def.z - g.z)).slice(1, 1 + PATROL.camps) /* (the very first camp is left to whoever walks in) */; if (near.length < 2) return;
    const c = near[0].def, hp1 = 100; this.patrol = { rng: this.streamRng('patrol', 5), state: 'fight', clock: 0, hp1, round: near.map((x) => [x.def.x, x.def.z]), at: 0, rest: 0, quiet: 4, felled: [], out: [], band: P.band.map((b, i) => { const x = c.x + (i - 0.5) * 3, z = c.z + 3; return { ...b, x, z, px: x, pz: z, post: [x, z], facing: 0, hp: 1, maxHp: 1, far: b.cls === 'archer', atkT: i * 0.5, down: false, moving: false }; }) };
  },
  /** Once a step: who they are on, where they go next, and what they say. */
  patrolStep(dt) {
    const D = this.patrol; if (!D || !D.rng || !this.map || !PATROLS[this.map.id]) return; /* (no rng: a friend's picture of them) */ D.clock += dt; if (D.quiet > 0) D.quiet -= dt;
    if (!this.heroes.some((h) => dHypot(h.player.x - D.band[0].x, h.player.z - D.band[0].z) < 60)) return; // (nobody to see them)
    const [cx, cz] = D.round[D.at]; let on = 0; const free = [];
    for (const e of this.enemies) { if (e.dead) continue; if (e.war) { if (!e.warVs || dHypot(e.x - cx, e.z - cz) > 26) { e.war = false; continue; } on++; } else if ((!e.aggro || this.patrolTakes(e)) && e.home /* (one who lives here: whoever was sent after the hero is the hero's) */ && !e.returning && !e.def.boss && !e.rare && !e.def.thief && !e.def.still && !e.qLead && e.state === 'chase' && dHypot(e.x - cx, e.z - cz) < PATROL.near) free.push(e); }
    const there = D.band.every((f) => dHypot(f.x - cx, f.z - cz) < 9);
    if (there && on < PATROL.most && free.length) { const e = free[0]; e.war = true; e.warVs = 1; e.warHp = e.hp; e.warT = 0.6; e.warBit = 0; on++; if (D.hp1 !== e.maxHp) { D.hp1 = e.maxHp; for (const f of D.band) { const was = f.maxHp > 1 ? f.hp / f.maxHp : 1; f.maxHp = Math.round(e.maxHp * PATROL.hp * (f.lead ? 2 : 1)); f.hp = Math.round(f.maxHp * was); } } }
    if (!on && there && !free.length) { if ((D.rest += dt) > PATROL.rest) { D.rest = 0; D.at = (D.at + 1) % D.round.length; const [x, z] = D.round[D.at]; D.band.forEach((f, i) => { const a = i * 2.6 + 0.9; f.post = [x + dCos(a) * 3, z + dSin(a) * 3]; }); } } else D.rest = 0;
    if (!on) for (const f of D.band) f.hp = Math.min(f.maxHp, f.hp + f.maxHp * PATROL.mend * dt);
    this.bandStep(dt, D);
    if (D.felled.length > 20) D.felled.length = 0;
    if (D.quiet <= 0) for (const h of this.heroes) { if (h.player.dead || D.met === h.pid) continue; const f = D.band[0]; if (dHypot(h.player.x - f.x, h.player.z - f.z) < 8 && on) { D.met = h.pid; const q = h.player.quests || {}, has = (id, k) => q[id] && q[id].s === 'done' && PATROLS[this.map.id][k]; this.patrolSays(h, has('longdrum', 'later') ? 'later' : has('duskbell', 'after') ? 'after' : 'idle'); break; } }
  },
  /** One that is after a hero but not struck yet: the locals step in if they are nearer to it. (They stood and looked on when the whole camp had noticed you.) */
  patrolTakes(e) { if (e.hp < e.maxHp) return false; let mine = 1e9, yours = 1e9; for (const f of this.patrol.band) mine = Math.min(mine, dHypot(f.x - e.x, f.z - e.z)); for (const h of this.heroes) if (!h.player.dead) yours = Math.min(yours, dHypot(h.player.x - e.x, h.player.z - e.z)); return mine < yours; },
  /** An enemy has fallen to hero `h`: if the locals were on it, or near, they may have something to say. */
  patrolSaw(e, h) {
    const D = this.patrol; if (!D || !h || D.quiet > 0) return; const f = D.band.find((x) => dHypot(x.x - h.player.x, x.z - h.player.z) < PATROL.hear); if (!f) return;
    D.lately = (D.lately || []).filter((t) => this.time - t < 1.2); D.lately.push(this.time); if (D.lately.length >= 3) this.patrolSays(h, 'many'); else if (e.warBit > 0) this.patrolSays(h, 'saw');
  },
  patrolSays(h, kind) { const D = this.patrol, L = PATROLS[this.map.id][kind]; if (!L || !L.length) return; const n = (D['n' + kind] = (D['n' + kind] ?? -1) + 1), [who, text] = L[n % L.length]; D.quiet = PATROL.bark; this.emit('bandBark', { id: who, name: (D.band.find((f) => f.id === who) || {}).name, text, hero: h.pid }); },
};
