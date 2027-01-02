// (2.115.0) Locals at work on the ordinary roads, all the time: something to measure yourself by. Ko Ko, 1 January 2027: "from the players' perspective, they have nothing to compare their strength with (also can't compare with other
// players as we are still small) thus they can easily get bored. also make sure the ally NPCs actually can do some dmg not zero, with the enemy hp going down".
//
// Two or three of Haven's watch go from camp to camp near the way in. They fight whoever lives there, as in a battle (sim/battles.js bandStep, warStep): one of them needs BATTLE.slow seconds for an enemy the hero fells in two or three blows. They take
// nobody's fight away: an enemy the hero strikes is the hero's from then on, and nothing is paid for one the locals felled. They are never beaten, and say something now and then about what they have just seen you do.
import { dCos, dSin, dHypot } from './dmath.js';
import { ENEMIES } from './defs.js';
export const PATROL = { near: 9, most: 3, rest: 7, camps: 4, mend: 0.06, bark: 24, hear: 15, hp: 7 }; // how near an enemy must be to be taken on; how many at once; seconds between camps; how many camps they go round; of their health, a second, when nobody is at them; seconds between two remarks; metres you can hear one from; their health, in an ordinary enemy's
const W = (id, name, cls, gender, rar, k = 1, lead = false, body = undefined) => ({ id, name, cls, gender, rar, k, lead, body });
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
  // (2.122.0) and out in every other land, its own people at it. `cloth`: the colour of what they wear (a hue, 0 to 1); `when`: the quests after which they know you
  frost: { cloth: 0.52, when: { after: 'fourfires' }, band: [W('eskil', 'Eskil', 'archer', 'm', 1), W('liv', 'Liv', 'mage', 'f', 0)],
    idle: [['liv', "We take it in turns to be cold. It's my turn."], ['eskil', "If you can see a fire then you're on the path. If you can't, shout, and one of us will come."]],
    saw: [['eskil', 'I had the wind worked out for that one and everything.'], ['liv', 'Oh! You just... and it was done. Is it always like that for you?'], ['eskil', "Sigrun's going to ask me how many I got today, and I'm going to have to tell her about you."]],
    many: [['liv', "I'm writing this down. Nobody's going to believe me unless I write it down."], ['eskil', "That was the whole pack. We've been keeping that pack off the path since the first snow."]],
    after: [['liv', "It's you! Come and stand by the fire, it's the least we can do."], ['eskil', 'All four are still burning. I check them every night, and then I check them again.']] },
  dunes: { cloth: 0.1, band: [W('hadi', 'Hadi', 'warrior', 'm', 2), W('noor', 'Noor', 'rogue', 'f', 1, 1.15)],
    idle: [['hadi', "Drink something before you go on. I don't care if you're thirsty, drink something."], ['noor', "The caravan's an hour behind us, so this road has to be clear in an hour. No pressure."]],
    saw: [['noor', 'I was wearing that one down. That was the plan, I was wearing it down.'], ['hadi', "You hit like a wall falling over, and I mean that kindly."], ['noor', "Hadi, close your mouth, you'll get sand in it."]],
    many: [['hadi', 'Twenty years I have walked in front of caravans. I have never once seen that.'], ['noor', "Well, that's the hour saved. What do we do with an hour?"]] },
  hollow: { cloth: 0.3, band: [W('gil', 'Gil', 'warrior', 'm', 1), W('posy', 'Posy', 'mage', 'f', 1)],
    idle: [['posy', "Don't breathe in by the big blue ones. You'll be fine, you'll just giggle for a day."], ['gil', "She picks them and I stand in front of her. That's the whole job, and it's harder than it sounds."]],
    saw: [['gil', 'I hit that one eleven times. Eleven! I was counting, to keep calm.'], ['posy', "You made that look like picking a mushroom. I should know, I've picked thousands."], ['gil', 'Can you do the ones behind it as well? I only ask because my arm hurts.']],
    many: [['posy', "Gil, we can fill the basket. We've never filled the basket!"], ['gil', "All right, I'll say it. I feel a lot safer than I did a minute ago."]] },
  spire: { cloth: 0.62, when: { after: 'stormbell' }, band: [W('robin', 'Robin', 'archer', 'f', 2), W('teal', 'Teal', 'archer', 'm', 0)],
    idle: [['robin', 'Breathe out, and then let go. No, Teal, breathe out first.'], ['teal', "Master Vane makes us practise up here because of the wind. I think he just likes the view."]],
    saw: [['teal', 'But you hardly even looked at it!'], ['robin', "I've been shooting since I was six, and I want you to know that was annoying to watch."], ['teal', "Can we use that one in the lesson? Robin, can we say that's what we're aiming for?"]],
    many: [['robin', "He told us there were people who could do that. I thought he was being encouraging."], ['teal', "I've got nine arrows left and nothing to shoot them at. This is the best day."]],
    after: [['robin', "You went up after him! He never stops talking about it. He says he didn't need the help."], ['teal', 'He rang that bell himself this morning, just to hear it.']] },
  tidewrack: { cloth: 0.5, band: [W('jem', 'Jem', 'rogue', 'm', 1, 1.15, false, 'f_jem'), W('pol', 'Old Pol', 'warrior', 'm', 1, 1, false, 'f_pol')],
    idle: [['pol', "Tide's out for another two hours, so we've got two hours. Mind the soft sand."], ['jem', "He says he retired. He's said it every morning this year."]],
    saw: [['pol', "I've been in the sea longer than you've been alive, and I've never seen anything go down like that."], ['jem', 'I had it by the leg! You could have waited till I let go!'], ['pol', "Well, that's my knees saved for another day."]],
    many: [['jem', "The whole beach. You did the whole beach while I was tying my boot."], ['pol', "Corra's never going to believe this. I'm going to tell her twice."]] },
  copperleaf: { cloth: 0.08, band: [W('hazel', 'Hazel', 'warrior', 'f', 2), W('bart', 'Bart', 'archer', 'm', 0)],
    idle: [['hazel', "I cut trees for a living. These ones cut back."], ['bart', "We only keep the near path open. Nobody goes past the second marker. ...You're going past it."]],
    saw: [['hazel', "That one took the edge off my good axe, and you just walked up to it."], ['bart', "I'd say we softened it up for you, but I don't think it noticed."], ['hazel', 'Where were you last spring? We could have done with you last spring.']],
    many: [['bart', 'I can hear birds. Hazel, I can hear birds again!'], ['hazel', "That's a week's work. I'm going to tell Brock it was a week's work."]] },
  greyfen: { cloth: 0.75, band: [W('edda', 'Edda', 'mage', 'f', 1), W('silas', 'Silas', 'warrior', 'm', 1)],
    idle: [['silas', "If the bell stops, stand still and wait for it. Don't walk. People get lost when they walk."], ['edda', 'I hold the lantern and he holds the sword. We tried it the other way round, and we both hated it.']],
    saw: [['silas', "It's gone? Just like that? I was getting used to it."], ['edda', "You didn't even need the light. I've been holding this up for an hour."], ['silas', "I'll sleep tonight. I don't say that very often."]],
    many: [['edda', "I've never seen the far stones from here. There was always something in the way."], ['silas', "Mother Maud's going to want to ring something for you. Let her. She likes to."]] },
  slagterrace: { cloth: 0.03, band: [W('gunn', 'Gunn', 'warrior', 'm', 2, 1.2), W('pearl', 'Pearl', 'archer', 'f', 1)],
    idle: [['gunn', "Second shift starts when this lot's gone. We've been second shift since Tuesday."], ['pearl', "I shoot, he shouts. You'd be surprised how much the shouting helps."]],
    saw: [['gunn', "I break rocks all day. I have broken rocks for thirty years. How did you do that?"], ['pearl', "He's gone quiet. I've never heard him go quiet before."], ['gunn', "Right. I'm asking for a bigger hammer."]],
    many: [['pearl', "That's the terrace clear. That's actually the terrace clear!"], ['gunn', "The lads are going to come down here and think that was us. I'm going to let them, for a bit."]] },
  glassreed: { cloth: 0.48, band: [W('mei', 'Mei', 'rogue', 'f', 2, 1.15), W('taro', 'Taro', 'warrior', 'm', 1)],
    idle: [['taro', "Keep your eyes up. Look at me, look at the reeds, look at anything that isn't the water."], ['mei', 'I looked, once. It waved at me before I waved at it.']],
    saw: [['mei', "I've been dancing round that one since breakfast, and you didn't dance at all."], ['taro', "My whole family has held this shore. I don't know what I'm going to tell them about today."], ['mei', 'Do that again, but slower. I want to steal it.']],
    many: [['taro', "Nothing left standing but us, and the reeds. I can hear the reeds."], ['mei', "All of them! Taro, did you see? No, of course you didn't, you were looking up."]] },
  goldshallows: { cloth: 0.13, band: [W('nico', 'Nico', 'rogue', 'm', 1, 1.15), W('dove', 'Dove', 'archer', 'f', 2)],
    idle: [['dove', "He sees gold and I see what's standing on it. That's why we're both still here."], ['nico', "Half of everything I find down there is hers. It was her idea, and it was a good one."]],
    saw: [['nico', "I was going to sneak past that. I'd got as far as the sneaking."], ['dove', "I've seen people pay a hundred crowns for a fighter who couldn't do half of that."], ['nico', "You're not looking for a share of anything, are you? I could talk to Dove."]],
    many: [['dove', "I don't have to cover him now. I don't know what to do with my hands."], ['nico', "That's all of them, and I haven't got a scratch on me. That's never happened."]] },
  lowerterraces: { cloth: 0.38, band: [W('lin', 'Lin', 'mage', 'f', 2), W('bao', 'Bao', 'warrior', 'm', 0)],
    idle: [['lin', "The best leaves are down here. So is everything that wants to eat you. It's very good tea."], ['bao', "I carry the basket. Today I'm also carrying a sword, and nobody asked me about that."]],
    saw: [['bao', 'I thought I was getting good at this. I was, until you came along.'], ['lin', "My grandmother could do that. I thought she made it up."], ['bao', "Would you like some tea? I feel like we owe you a lot of tea."]],
    many: [['lin', "That is a whole harvest you've just saved. I hope you like tea."], ['bao', "I'm putting the sword down now. I'm just going to hold the basket."]] },
  grasssea: { cloth: 0.02, band: [W('saran', 'Saran', 'archer', 'f', 3, 1.3), W('temur', 'Temur', 'warrior', 'm', 1)],
    idle: [['temur', "The herd goes first and we go round it. All day we go round it."], ['saran', 'My brother thinks with his sword. I love him very much, and I stand a long way back.']],
    saw: [['saran', "I've hunted here all my life. I would have needed three good shots for that, and a bit of luck."], ['temur', "If you ever want a horse, come and find me. I'll give you a good one. I'll give you two!"], ['saran', 'The old songs have people like you in them. I always thought they were only songs.']],
    many: [['temur', "The herd's stopped running. Look at them, they've stopped to watch you!"], ['saran', "They'll be singing about that by the winter, and I'm going to make sure they get it right."]] },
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
    if (D.quiet <= 0) for (const h of this.heroes) { if (h.player.dead || D.met === h.pid) continue; const f = D.band[0]; if (dHypot(h.player.x - f.x, h.player.z - f.z) < 8 && on) { D.met = h.pid; const q = h.player.quests || {}, WH = PATROLS[this.map.id].when || { after: 'duskbell', later: 'longdrum' }, has = (k) => { const id = WH[k]; return !!id && q[id] && q[id].s === 'done' && !!PATROLS[this.map.id][k]; }; this.patrolSays(h, has('later') ? 'later' : has('after') ? 'after' : 'idle'); break; } }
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
