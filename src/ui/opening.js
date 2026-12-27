// (1.73) The opening on screen (sim/opening.js has its world and its steps' pieces): a short cold open in paintings,
// then the first few minutes in Haven, one thing at a time, each waiting until it has been done once. A brand-new
// player sees it; anyone can skip it (the button in the corner), and nobody sees it twice.
//
// Ko Ko, 10 December 2026: "The opening goal is just to help new players get into the game easier." So: one line at
// a time, the key to press shown on it, never a wall of text, and nothing that can be failed.
import { onS, M_LINES_OPENING } from '../sim/menderstory.js';
import * as O from '../sim/opening.js';
import { NPCS } from '../sim/story.js';

const dist = (ax, az, bx, bz) => Math.hypot(ax - bx, az - bz);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

/**
 * How it begins. (2.74.0) Ko Ko, 27 Dec: "the opening scenes with the static image in the background and text is really weak, I would like them to be replaced entirely". The four
 * paintings are gone: the first thing on the screen is the fight (the night the star fell, dreamed, with everything their path will ever do in them), it ends in the star, and
 * the eyes open on the yard, with someone already talking. What the paintings used to say, the people in the yard and the Husks show.
 */
export const COLD = [{ dream: true }];
/** (2.73.0) The dream, beat by beat: what is said over it. (2.77.0) The whole story in three lines, for whoever reads nothing else. */
export const DREAM = { start: 'Nineteen years ago, a star fell on the mountain.', mid: 'Someone up there made a wish on it.', star: 'Nobody has been able to die since.', wake: 'You have this dream every night.' };
const WHO = {
  bram: { name: 'Bram', face: 'portraits/bram.webp' }, wren: { name: 'Elder Wren', face: 'portraits/wren.webp' },
};
for (const T of Object.values(O.TRAINERS)) WHO[T] = { name: NPCS[T].name, face: `portraits/${T}.webp` };

/**
 * What each path's teacher says, step by step. (2.77.0) Written again from who each of them is: docs/design/characters.md. Ko Ko, 27 December 2026: "Currently the tutors say things that do not make
 * sense at all like beet juice something in the shadow dancer tutorial ... I realized all the generated NPC talks are very inhuman, please improve on this greatly"; "make the dialog from their perspective
 * (don't need to squeeze all info for players, just subtle hints is enough or mannerism)". The rules, for these and for everyone who speaks in the game:
 *   1. It makes sense to somebody who knows nothing. A line never leans on a joke, a person or a place the player has not been shown.
 *   2. Whole sentences, said to the person in front of them. What to do comes first and plainly; who they are is in how they say it.
 *   3. No quip to end on, no riddle, no saying. They stop when they have said it.
 *   4. They want something. It shows now and then (`after`, `light`), and is never explained here.
 *   5. One breath long: 90 letters at most.
 * The lessons, and the hints under them, are the same for everyone. `bram` is kept for a hero still standing in Bram's Yard (the opening every class had before this).
 */
const LINES = {
  bram: { // Bram, the smith
    wake: "You're up. You were shouting in your sleep again. Come here a minute.",
    gift: "I finished this last night. Mind the edge, it's sharp.",
    parry: "That golem goes pale just before it swings. That's when you block. Try it.",
    dodge: "Good. If the ground turns red, you can't block that. Get out of it.",
    red: ["Off the red!", "You can't block that one. Walk away from it.", "Move as soon as it turns red."],
    doneHit: "You took a few knocks. You'll be all right.",
    doneClean: "It never touched you. I built that golem to be harder than that.",
    husk: "There's a Husk on the fence! A real one! Stop it!",
    pack: "It's getting up again. They always do. And there's more coming!",
    big: "That's the biggest one I've ever seen. Be careful!",
    light: "Your light's burning. It's never done that before. Use it!",
    after: "...I only make swords. I don't know what that was.",
    gate: "Wren's asking for you, through the gate. Go on. I'll see to the fence.",
  },
  tr_berserker: { // Tollan
    wake: "You were shouting in your sleep again. Come over here. I've got something for you.",
    gift: "This sword saw me through nine wars. I'm too old for it now. It's yours.",
    parry: "That golem turns pale just before it swings. That's when you block. Try it.",
    dodge: "Good. Some attacks you can't block. If the ground turns red, get out of there.",
    red: ["It turned red! Move when it turns red!", "You can't block that one. Walk out of it.", "Don't fight it. Just walk away from the red."],
    doneHit: "You took some knocks. So did I, my first time. Shake it off.",
    doneClean: "It never touched you. It took me a month to learn that.",
    husk: "That's a Husk, a real one! This isn't practice any more. Stop it!",
    pack: "They always get up again. Nobody stays dead here. And there's more coming!",
    big: "I've never seen one that size near the village. Keep your guard up!",
    light: "That light of yours is burning. It's never done that before. Use it!",
    after: "...Who taught you that? Because it wasn't me.",
    gate: "Elder Wren asked for you. Go through the gate. And keep that sword close.",
  },
  tr_bulwark: { // Sir Wilmot Greave
    wake: "Good morning. You were fighting in your sleep again. Would you come here, please?",
    gift: "My squire carried this sword. He became a baker. I think he'd like you to have it.",
    parry: "The golem turns pale just before it strikes. Raise your guard then, not sooner.",
    dodge: "Well done. Some blows cannot be blocked. When the ground turns red, step out of it.",
    red: ["Step out of the red, please!", "Not that one. No shield will stop that one.", "Everyone steps aside for the red. Even knights."],
    doneHit: "A little bruised. There is no shame in that. We shall practise again.",
    doneClean: "Not a scratch. I was a knight for thirty years, and I'm rather impressed.",
    husk: "A Husk, at my fence! My knee won't let me fight it. It will have to be you.",
    pack: "It's standing up again. They always do. And it has brought others. Be careful!",
    big: "Good heavens. Keep your guard up, and don't let it corner you!",
    light: "Your little light is blazing. I've not seen a light like that since... Use it!",
    after: "The last time I saw that light, it was coming down the mountain.",
    gate: "Elder Wren should hear about this. She's waiting for you, through the gate.",
  },
  tr_samurai: { // Isao
    wake: "You are awake. You spoke in your sleep, and you sounded afraid. Please, come here.",
    gift: "This was my second sword. I have no more duels to fight. Please use it well.",
    parry: "The golem turns pale before it strikes. Wait for that moment, then block.",
    dodge: "Good. But some attacks cannot be blocked. When the ground turns red, leave.",
    red: ["Do not stand there. Leave.", "You cannot block that one. Step away.", "Watch the ground, not the golem."],
    doneHit: "You were struck, and you kept going. That is worth more than you think.",
    doneClean: "You were not touched. I have taught masters who could not do that.",
    husk: "There is a Husk at the fence. This is not practice. Draw your sword.",
    pack: "It is getting up. In this country the dead do not rest. There are more behind it.",
    big: "I do not know what that is. Stay calm. Watch for the pale, and for the red.",
    light: "Your light is growing stronger. Do not be afraid of it. Use it.",
    after: "...I have crossed an ocean, and I have never seen anything like that.",
    gate: "Elder Wren is waiting for you past the gate. I think you should tell her.",
  },
  tr_sharpshooter: { // Brenna Holt
    wake: "Is that you up? I only see shapes these days. Come over here where I can hear you.",
    gift: "This is my old bow. My eyes have gone, so it's no use to me. You have it, love.",
    parry: "The golem goes pale before it swings. Even I can see that. Block it right then.",
    dodge: "Lovely. Now, if the ground goes red, you can't block that. Just get out of it.",
    red: ["Red! Even I can see that!", "You can't block it, love. Walk away from it.", "Keep an eye on the ground. One of us should."],
    doneHit: "I heard a few of those land. You'll be sore tomorrow. You did all right.",
    doneClean: "I didn't hear a single one land. Did you dodge them all? Well!",
    husk: "Somebody's climbing my fence. Who is it? ...Oh, that's a Husk! Quick, shoot it!",
    pack: "It's getting up again, isn't it? They all do. And I can hear two more.",
    big: "What's that noise? That's something big. How big? Tell me how big!",
    light: "What's that light? Is that you? I can see that. I can actually see that. Use it!",
    after: "That's the first thing I've seen clearly in four years. What was it, love?",
    gate: "Go and see Elder Wren, through the gate. Then come back and tell me everything.",
  },
  tr_windrunner: { // Dell Harrow
    wake: "You're up! Good, I've been waiting. Come here, quick, I've got something for you.",
    gift: "I carried this bow for nine years as an army courier. It's light. You'll like it.",
    parry: "See the golem? It goes pale just before it swings. Block it right then.",
    dodge: "Nice! Next thing. If the ground turns red, don't block. Run. I'm good at that one.",
    red: ["Red means run! Go!", "You stopped moving. Never stop moving!", "Don't block that one, just go!"],
    doneHit: "It caught you a few times. That's fine. You'll be faster tomorrow.",
    doneClean: "It couldn't even touch you! All right, what's next?",
    husk: "Husk! On the fence! A real one! You take it, I'll warn the neighbours!",
    pack: "It's getting up! They always get up! And there's two more, look out!",
    big: "That's far too big! I'd say run, but there are people behind us. Fight it!",
    light: "Your light's gone mad! Look at it! Whatever that is, use it!",
    after: "...I saw a light like that once. I was running away from it.",
    gate: "Tell Elder Wren what just happened. Through the gate. Go on, I'll catch up.",
  },
  tr_grovekeeper: { // Una Thorne
    wake: "There you are, my love. You were talking in your sleep. Come here a minute.",
    gift: "I cut this bow from my own ash tree. I asked her first. She said it was for you.",
    parry: "Watch the golem. It goes pale just before it swings. That's when you block.",
    dodge: "Lovely. If the ground goes red, though, you can't block that. Step out of it.",
    red: ["Off the red, my love!", "You can't block that. Just step away.", "Red ground is bad ground. Come out of it."],
    doneHit: "You've a few bruises. I've something in the garden for those. Later, though.",
    doneClean: "Not a mark on you. The trees were holding their breath, I could tell.",
    husk: "That's a Husk on my fence! Poor thing, it doesn't know any better. Stop it, please!",
    pack: "It's getting up again. Nothing dies here, you see. Not even when it should.",
    big: "Oh, that's not right. Nothing should grow that big. Be careful, my love!",
    light: "Look at your little light! The flowers are all turning round to face it. Use it!",
    after: "Every flower in the yard just opened. Did you do that?",
    gate: "You'd better see Elder Wren. Through the gate, my love. She'll know what to say.",
  },
  tr_assassin: { // Silas Crane
    wake: "You talk in your sleep. That can be dangerous. Come here, please. Quietly.",
    gift: "These knives were mine. I do not need them now. Please do not ask what I did.",
    parry: "The golem turns pale before it strikes. Block at that moment. Not before.",
    dodge: "Good. When the ground turns red, do not block. Be somewhere else.",
    red: ["Do not be there.", "You cannot block that. Move away from it.", "Watch the ground. It tells you everything."],
    doneHit: "You were hit. You also won. We will work on the first part.",
    doneClean: "It never touched you. I have worked with professionals who were slower.",
    husk: "There is a Husk at the fence. I gave up this kind of work. You will have to do it.",
    pack: "It is getting up. They always do. I have never got used to that. Three of them now.",
    big: "I do not like that at all. Keep moving, and wait for your moment.",
    light: "Your light is getting brighter. Someone will see it. ...It is too late. Use it.",
    after: "Everyone in the valley saw that. We should both be more careful from now on.",
    gate: "Elder Wren wants to see you. Go through the gate. We never spoke about knives.",
  },
  tr_shadowdancer: { // Lucan Vey
    wake: "Good morning. You had the dream again, didn't you? Come over here, please.",
    gift: "I carried these for the Queen, a long time ago. I'd like you to have them.",
    parry: "Watch the golem closely. It turns pale just before it strikes. Block it then.",
    dodge: "Very good. Some attacks can't be blocked. When the ground turns red, walk away.",
    red: ["Step out of the red, please.", "You can't block that one. Nobody can.", "You were watching the golem. Watch the ground."],
    doneHit: "You made some mistakes. Good. I'd rather you made them here, with me.",
    doneClean: "It never touched you. I've trained people for years who couldn't do that.",
    husk: "There's a Husk coming over the fence. That's a real one. It's yours, I think.",
    pack: "It's getting up again. They can't die, poor things. And it isn't alone.",
    big: "That shouldn't be here. Somebody should have warned me. Be careful!",
    light: "Your light. I was told it might do that one day. Don't fight it. Use it.",
    after: "So it's true. ...Forgive me. I'll explain when I can. I promise.",
    gate: "Elder Wren's expecting you, through the gate. Please don't tell her I said that.",
  },
  tr_corsair: { // Captain Tobias Wrack
    wake: "Good morning, sailor! You tossed about all night. Come here, I've a gift for you.",
    gift: "I won these knives from an admiral. I've no ship to use them on now. They're yours.",
    parry: "See that golem? It goes pale right before it swings. That's when you block.",
    dodge: "Well done! Now, if the ground turns red, you can't block it. Get out of the way.",
    red: ["Get off the red, sailor!", "You can't block that one! Move!", "It's like a wave. You don't fight it, you move."],
    doneHit: "You took a few hits. I've had worse falling out of a hammock. You'll be fine.",
    doneClean: "Not one hit! I bet against you, too. That's cost me a silver.",
    husk: "There's a Husk climbing the fence! That's no training dummy. Go and stop it!",
    pack: "It's up again! They never stay down, sailor. And here come its friends!",
    big: "I've fought smaller ships than that! Keep moving and don't let it pin you!",
    light: "What's that light of yours doing? Never mind, use it! Use it now!",
    after: "I've sailed for thirty years, and I've never seen a light do that.",
    gate: "Elder Wren's asking for you, through the gate. Tell her I didn't break the fence.",
  },
  tr_pyromancer: { // Agnes Pyke
    wake: "Good morning, dear. You were having a bad dream. Come here, I've something for you.",
    gift: "This was my staff in the war. I don't use it now. I think you'll be kinder with it.",
    parry: "That golem turns pale just before it swings, dear. That's when you block it.",
    dodge: "Beautifully done. When the ground turns red, though, don't block. Just step away.",
    red: ["Out of the red, dear!", "You can't block that one. Just walk away from it.", "Look at the ground, dear, not at me."],
    doneHit: "A few bumps and bruises. Nothing a cup of tea won't mend.",
    doneClean: "It didn't touch you once! I used to teach, dear, and I never had one like you.",
    husk: "Oh dear, that's a Husk on the fence. I promised never to fight again. Can you?",
    pack: "It's getting up. They always do, poor souls. Careful, there are two more!",
    big: "Goodness. Stay calm, dear. Pale means block, and red means walk away.",
    light: "Your light has turned white. That's very hot, dear. Point it at them, not at us!",
    after: "I was a battle mage for thirty years, and I could never have done that.",
    gate: "Elder Wren would like to see you, dear. Through the gate. I'll see to the yard.",
  },
  tr_frostbinder: { // Sigrun Frey
    wake: "You are awake. Good. You cried out in the night. Come here, recruit.",
    gift: "This staff served eleven winters on the high pass. It is yours now. Take care of it.",
    parry: "The golem turns pale just before it strikes. Block at that moment.",
    dodge: "Good. If the ground turns red, do not block. Leave that ground at once.",
    red: ["Leave the red ground. Now.", "You cannot block that. Move.", "The ground gives you a warning. Use it."],
    doneHit: "You were hit and you did not give up. That is acceptable for a first day.",
    doneClean: "You were not hit. I have commanded soldiers for years. That is rare.",
    husk: "Husk at the fence. This is not a drill. Deal with it, recruit.",
    pack: "It is getting up. They do not die. There are three of them now. Stay calm.",
    big: "That is too large for one recruit. You will do it anyway. I am right behind you.",
    light: "Your light is changing. I do not know what that is. Use it!",
    after: "...It is warm. I have been cold for nineteen years, and it is warm.",
    gate: "Report to Elder Wren, through the gate. Tell her everything. Then eat something.",
  },
  tr_leymage: { // Isolde Marr
    wake: "You're awake. You were restless for most of the night. Could you come here, please?",
    gift: "This is my old surveying staff. It's more use to you than to me now. Do take it.",
    parry: "The golem turns pale about half a second before it strikes. Block it then.",
    dodge: "Correct. When the ground turns red, you can't block. Step outside the line.",
    red: ["Outside the red line, please.", "That can't be blocked. You have to step out.", "The red shows you exactly where not to stand."],
    doneHit: "You made some errors. That's how one learns. I kept notes.",
    doneClean: "It didn't hit you once. I've checked, because I didn't believe it.",
    husk: "That is a Husk, and it's on my fence. This part isn't a lesson. Please be careful.",
    pack: "It's getting up again. They can't die. I've counted three of them now. Look out!",
    big: "That's larger than anything I have on record. Keep your distance if you can!",
    light: "Your light is getting brighter, and my compass is spinning. Use it, quickly!",
    after: "Every line on my map just moved. They all moved towards you.",
    gate: "Please go and see Elder Wren, through the gate. I need to check my maps.",
  },
  ...onS(M_LINES_OPENING), // the Mender's three (sim/menderstory.js)
};

/**
 * env: { world(): the world; mode(): the screen ('play', 'inventory'...); keys(): { q, potion, parry } as shown;
 *   setLead(pt | null): where the little light waits; send(cmd): a command to the world; online(): whether play goes on
 *   online afterwards; onDone({ skipped, name }): the opening is over (the caller tidies the world and goes on) }
 */
export function createOpening(env) {
  const root = document.createElement('div');
  root.id = 'opening';
  root.innerHTML = `
    <div class="op-cold hidden"><button type="button" class="op-cold-skip">Skip <kbd>Esc</kbd></button></div>
    <div class="op-dream hidden"><i class="op-star"></i><p class="op-dline"></p><b class="op-white"></b></div>
    <div class="op-wake hidden"></div>
    <div class="op-say hidden"><img alt="" draggable="false"><div><b></b><span></span></div></div>
    <div class="op-tip hidden"><span class="op-n"></span><span class="op-do"></span></div>
    <form class="op-name hidden"><p>It has followed you about since you were small, and it has never done that before. You never even gave it a name.</p><label>What do you call it?<input maxlength="16" placeholder="Wishkin" autocomplete="off" spellcheck="false"></label><button type="submit" class="primary">Name it</button></form>
    <button type="button" class="op-skip hidden">Skip the opening</button>
    <p class="op-note hidden">This first part is played on your own. Past the gate is Haven, where you meet everyone else playing.</p>`;
  document.body.appendChild(root);
  const $ = (s) => root.querySelector(s);
  const cold = $('.op-cold'), say = $('.op-say'), tip = $('.op-tip'), nameBox = $('.op-name'), dreamEl = $('.op-dream'), dline = $('.op-dline'), wakeEl = $('.op-wake'), skipBtn = $('.op-skip'), note = $('.op-note');

  let active = false, step = -1, t = 0, d = {}, coldAt = -1, waiting = false, sayT = 0;
  // (1.74.29) Ko Ko: "the text where the player is complimented gets scrolled way too fast to read": a line now stays up
  // until it can be read (a little over a second, and about a quarter of a second a word), and a line said meanwhile
  // waits its turn instead of replacing it
  let sayQ = [], sayAt = 0, sayRead = 0, pend = false;
  const readSecs = (text) => 1.4 + 0.27 * String(text).split(/\s+/).filter(Boolean).length;
  const talking = () => (sayT > 0 && sayAt < sayRead) || sayQ.length > 0;
  const veiled = () => !!(env.loading && env.loading()); // (1.74.29) Ko Ko: "text pop up during loading": none over the loading screen
  const STEPS = [];
  // (2.32.0) this world's teacher, and their lines (LINES): Bram's are the fallback
  const who = () => { const w = env.world(); return (w && O.openingSpots(w).who) || 'bram'; };
  const T = () => LINES[who()] || LINES.bram;
  let redHits = 0;

  function show(el, on) { el.classList.toggle('hidden', !on); }
  // (2.3.1) `then`: what happens as the line is said (not before it waits its turn). Ko Ko: "the npc dialog and husk
  // spawn is mis-matched (still talking about husk jumping over fence when faster players already killed it)". The Husk
  // came while Bram's praise was still being read, and his shout about it waited behind; it comes with the shout now.
  function speak(who, text, secs = 7, tag = null, then = null) {
    // (1.74.30) a tagged line (Bram's word on a blow taken) replaces any of its kind still waiting: never a stale one
    if (tag) sayQ = sayQ.filter((x) => x[3] !== tag);
    if (sayT > 0 && sayAt < sayRead) { sayQ.push([who, text, secs, tag, then]); return; }
    put(who, text, secs, tag, then);
  }
  function put(who, text, secs, tag = null, then = null) {
    if (then) then();
    const W = WHO[who];
    say.querySelector('img').src = W ? W.face : '';
    say.querySelector('b').textContent = W ? W.name : '';
    say.querySelector('span').textContent = text;
    // (1.81.2) Ko Ko: "bram message keeps moving as the tips appears or disappears which is hard to read". The panel
    // was as wide and as tall as each line, and slid up again with every one: now it holds its size and place (style.css),
    // and only its first line pops in; the next ones fade in where the last one was
    const was = !say.classList.contains('hidden');
    show(say, true);
    say.classList.remove('pop', 'swap'); void say.offsetWidth; say.classList.add(was ? 'swap' : 'pop');
    sayRead = readSecs(text); sayAt = 0;
    sayT = Math.max(secs, sayRead);
  }
  function hush() { sayQ = []; sayT = 0; show(say, false); }
  function hint(html) {
    if (tip.dataset.html === html) return;
    tip.dataset.html = html;
    tip.querySelector('.op-do').innerHTML = html;
    tip.querySelector('.op-n').textContent = `${Math.min(STEPS.length, step + 1)} / ${STEPS.length}`;
    show(tip, !!html); tip.classList.remove('pop'); void tip.offsetWidth; tip.classList.add('pop');
  }
  const k = (s) => `<kbd>${esc(String(s).toUpperCase())}</kbd>`;
  // (1.74.26) Ko Ko: "the enemy to practice doding red attack also disappears when the player leaves ... making them stuck
  // forever in the tutorial": if the golem is gone during its lessons, it is back at once (and it comes to him)
  const sparHere = (w, phase) => { if (!w.enemies.some((e) => e.type === 'spar' && !e.dead)) O.openingSpar(w, phase); };

  // --- the steps -------------------------------------------------------------------------------------------------
  STEPS.push({ id: 'follow', // moving
    enter(w) { if (T().wake) speak(who(), T().wake, 6); const F = O.openingSpots(w).forge; env.setLead({ x: F[0] - 1.6, z: F[1] + 1.2 }); const N = O.npcName(who()); hint(`<b>Right-click</b> the ground to walk. Follow the line${N ? ` to <b>${esc(N)}</b>` : ''}.`); },
    tick(w) { const p = w.player, F = O.openingSpots(w).forge; return dist(p.x, p.z, F[0], F[1]) < O.OPENING.near + 1.2; },
  });
  STEPS.push({ id: 'gift', // gear
    enter(w) { env.setLead(null); d.gift = O.openingGift(w); speak(who(), T().gift); hint(`Press ${k('Tab')} and click <b>${esc(d.gift.name)}</b> to hold it.`); },
    tick(w) {
      const on = w.player.equipped.weapon && w.player.equipped.weapon.gift === 'bram';
      // (2.6.3) ChatGPT's first-hour review: "the bag shows an unlabeled item icon". Bram's sword is lit in the bag, its
      // name over it, while this step waits for it
      if (!on && env.mode() !== 'play' && typeof document !== 'undefined') {
        const i = w.player.bag.findIndex((it) => it && it.gift === 'bram'), bag = document.getElementById('bag'), cell = bag && i >= 0 ? bag.children[i] : null;
        if (cell && !cell.classList.contains('op-pick')) { cell.classList.add('op-pick'); cell.dataset.label = d.gift ? d.gift.name : 'Your gift'; }
      }
      if (on && env.mode() !== 'play') hint(`Good. Press ${k('Tab')} again to close.`);
      return on && env.mode() === 'play';
    },
  });
  STEPS.push({ id: 'parry', // the game's heart
    // (1.74.26) Ko Ko: "the enemies to practice parrying (space) do not attack": it waited for him to come up, and nothing
    // said so. The light leads him to it now (and it comes to him: sim/opening.js), and the hint says to go to it.
    enter(w) { const g = O.openingSpar(w, 'parry'); env.setLead({ x: g.x - 2.2, z: g.z }); d.miss = 0; d.met = false; speak(who(), T().parry, 9); hint(`Walk up to the golem (follow the line). When it flashes <b>white</b> (a <b class="op-gold">pale gold</b> attack), press ${k(env.keys().parry)}.`); },
    event(ev, w) {
      if (ev.type === 'parry') { env.setLead(null); return true; }
      if (ev.type === 'windup' && ev.parryable) { d.hp = w.player.hp; if (!d.met) { d.met = true; env.setLead(null); hint(`When it flashes <b>white</b> (a <b class="op-gold">pale gold</b> attack), press ${k(env.keys().parry)}.`); } }
      return false;
    },
    tick(w) { sparHere(w, 'parry'); if (d.hp != null && w.player.hp < d.hp - 0.5) { d.hp = null; d.miss++; hint(d.miss > 2 ? `Press ${k(env.keys().parry)} just as it flashes, right before the blow lands.` : `A little later: press ${k(env.keys().parry)} as it flashes <b>white</b> (a <b class="op-gold">pale gold</b> attack).`); } return false; },
  });
  STEPS.push({ id: 'dodge',
    enter(w) { O.openingSpar(w, 'dodge'); d.until = 0; redHits = 0; speak(who(), T().dodge); hint('When the ground glows <b class="op-red">red</b>, walk out of it.'); },
    event(ev, w) { if (ev.type === 'windup' && ev.attack === O.SPAR_RED.name) { d.hp = w.player.hp; d.until = w.time + O.SPAR_RED.windup + 0.35; } return false; },
    tick(w) {
      sparHere(w, 'dodge');
      if (!d.until || w.time < d.until) return false;
      d.until = 0;
      if (w.player.hp >= d.hp - 0.5) return true;
      // (1.74.30) Ko Ko: "Additional message when players get hit by the red attack (to make the interactions feel more
      // alive and responsive). Only say the next line after the player has dodged."
      { const R = T().red; speak(who(), R[Math.min(redHits++, R.length - 1)], 4, 'redhit'); }
      hint('Out of the <b class="op-red">red</b> before it lands: <b>right-click</b> away from it.');
      return false;
    },
  });
  STEPS.push({ id: 'husk', // fighting, a skill, a potion
    // (2.30.2) nobody praises a trade that is not theirs; (2.3.1) the Husk comes over the fence as its line is said, never before
    enter(w) { O.openingSparDone(w); d.husk = null; d.hit = false; d.pot = false; hint(''); speak(who(), redHits ? T().doneHit : T().doneClean, 4);
      speak(who(), T().husk, 5, null, () => { const w2 = env.world(); if (w2 && !d.husk) { d.husk = O.openingHusk(w2); hint('<b>Right-click</b> the Husk to attack it.'); } }); },
    tick(w) {
      const p = w.player, h = d.husk;
      if (!h) return false;
      if (h.dead) { d.fell = { x: h.x, z: h.z }; return true; }
      if (!d.hit && h.hp < h.maxHp) { d.hit = true; hint(`Now press ${k(env.keys().q)}: your first skill, aimed at your cursor.`); }
      drinkTip(p);
      return false;
    },
  });
  // (2.50.0) the lessons used: it gets back up (the world's rule, seen) and two more are over the fence; then the one that takes the fence with it, which throws
  // the golem's two blows in earnest; and when it is half beaten, the light that has followed you all morning does something nobody has a word for.
  const drinkTip = (p) => { if (!d.pot && p.hp < p.stats.maxHp * 0.5 && p.potions > 0) { d.pot = true; hint(`You're hurt: press ${k(env.keys().potion)} to drink a potion.`); } };
  STEPS.push({ id: 'pack',
    enter() { d.t = 0; d.pack = null; hint(''); },
    tick(w, dt) {
      d.t += dt;
      if (!d.pack) { if (d.t > 1.1) { d.pack = O.openingPack(w, d.fell); speak(who(), T().pack, 5); hint(`Three of them: <b>right-click</b>, and ${k(env.keys().q)} when they bunch up.`); } return false; }
      if (d.pack.filter((e) => !e.dead && !e.gone).length === 1) hint('One left.');
      drinkTip(w.player);
      return d.pack.every((e) => e.dead || e.gone);
    },
  });
  STEPS.push({ id: 'big',
    enter() { d.t = 0; d.big = null; d.flare = 0; d.lit = 0; hint(''); },
    event(ev, w) { if (d.lit && !d.flare && ((ev.type === 'cast' && ev.slot === 'q') || (ev.type === 'enemyHit' && d.t - d.lit > 7))) { d.flare = d.t; O.openingFlare(w); hint(''); hush(); } return false; },
    tick(w, dt) {
      d.t += dt;
      if (!d.big) { if (d.t > 1.4) { d.big = O.openingBig(w); speak(who(), T().big, 4); hint(`<b class="op-gold">Pale</b>: press ${k(env.keys().parry)}. <b class="op-red">Red</b>: walk out.`); } return false; }
      if (d.flare) { if (d.t - d.flare > 3.6 && !d.said) { d.said = true; speak(who(), T().after, 4); } return d.said && d.t - d.flare > 4 && !talking(); }
      if (!d.lit && d.big.hp < d.big.maxHp * 0.5) { d.lit = d.t; w.emit('openingLit', { x: w.player.x, z: w.player.z }); speak(who(), T().light, 4); hint(`Your light is burning. Press ${k(env.keys().q)}!`); }
      if (!d.lit) drinkTip(w.player);
      if (d.lit && !d.flare && d.t - d.lit > 12) { d.flare = d.t; O.openingFlare(w); hint(''); }
      return false;
    },
  });
  STEPS.push({ id: 'name', // the Wishkin
    enter() { env.setLead(null); hush(); hint(''); show(nameBox, true); setTimeout(() => nameBox.querySelector('input').focus(), 60); },
    tick() { return d.named === true; },
  });
  // (1.74.27) out of Bram's yard: its gate opens, and the light leads through it to Haven
  // (14 Dec) Ko Ko: new players online "lose the next tutorial session (like something out of 10) after connecting to the
  // server. Can you end the steps when the player has to leave the map and connect to the server. Afterwards a npc can
  // call out to them leading to an dialog with elder wren." So the gate is the last step, online too: walking through it
  // ends the opening (online, that is when the server is joined), and Wren's call (main.js wrenCall) comes after, in Haven.
  STEPS.push({ id: 'gate',
    enter(w) {
      w.openingLock = false;
      const g = (w.map && w.map.portals || []).find((q) => q.to === 'town');
      env.setLead(g ? { x: g.x - 2, z: g.z } : null);
      speak(who(), T().gate, 7);
      hint(env.online() ? 'Walk through the <b>gate</b> into Haven, where you meet everyone else playing. Follow the light.' : 'Walk through the <b>gate</b> into Haven. Follow the light.');
    },
    tick(w) {
      if (w.map && w.map.id === 'town') return true;
      // online: at the gate itself is enough (the server's Haven is where the hero goes next)
      const g = (w.map && w.map.portals || []).find((q) => q.to === 'town'), p = w.player;
      return !!(env.online() && g && dist(p.x, p.z, g.x, g.z) < (g.r || 2.2) + 0.8);
    },
  });
  // (14 Dec) Wren and the first quest are no longer a step: once in Haven, someone calls out, and Wren's scene follows (main.js)
  nameBox.addEventListener('submit', (e) => {
    e.preventDefault();
    const n = nameBox.querySelector('input').value.trim() || 'Wishkin';
    d.name = n; d.named = true;
    env.send({ type: 'petName', id: 'wisp', name: n }); // (1.74.28) the light, as it is
    show(nameBox, false);
  });

  function go(i) {
    step = i; t = 0;
    sayQ = []; // (2.50.1) a lesson already done is not explained: the golem's line used to come up after its blow had been turned
    while (step < STEPS.length && env.online() && STEPS[step].skipOnline) step++;
    if (step >= STEPS.length) return finish(false);
    const keep = d; d = { gift: keep.gift, name: keep.name, named: keep.named, fell: keep.fell }; // (where the Husk fell: it rises there)
    if (veiled()) { pend = true; return; } // (1.74.29) a step that begins behind the loading screen begins once it is gone
    STEPS[step].enter(env.world());
  }
  function finish(skipped) {
    if (!active) return;
    dreamEnd(true); // (2.73.0)
    active = false;
    for (const el of [cold, say, tip, nameBox, skipBtn, note]) show(el, false);
    sayQ = []; sayT = 0; pend = false;
    env.setLead(null);
    const w = env.world();
    if (w) { O.openingSparDone(w); O.openingLetGo(w); }
    // (1.74.27) skipped, or over online, in Bram's yard: its gate open, and offline the hero is taken through to Haven
    if (w) { w.openingLock = false; if (w.map && w.map.opening && !env.online()) w.goMap('town', w.map.id); } // (2.32.0) whichever class's place it is
    env.onDone({ skipped, name: d.name || '' });
  }

  // --- the cold open ---------------------------------------------------------------------------------------------
  function slide(i) {
    coldAt = i;
    if (i >= COLD.length) { show(cold, false); wake(); go(0); return; }
    return dreamStart();
  }
  /** (2.74.0) The eyes open: two dark lids, and the yard between them. */
  function wake() { show(wakeEl, true); wakeEl.classList.remove('open'); void wakeEl.offsetWidth; wakeEl.classList.add('open'); clearTimeout(wake.t); wake.t = setTimeout(() => show(wakeEl, false), 2700); }
  // --- (2.73.0) the dream ------------------------------------------------------------------------------------------
  const bring = (wave) => { if (D) { D.wave = wave; D.came = 0; D.bring = O.DREAM_WAVES[wave].n; } }; // (2.74.0) two a frame
  let D = null; // { at: which beat, t: seconds in it, q, r: presses, foes }
  const dsay = (text) => { dline.textContent = text; dline.classList.remove('on'); void dline.offsetWidth; if (text) dline.classList.add('on'); };
  function dreamStart() {
    const w = env.dream && env.dream(true);
    if (!w) return slide(coldAt + 1); // (nothing to dream in: on)
    // (2.77.0) Ko Ko: "tutorial is broken when i tried samurai (a lazer beam onto a duplicate model, starting from the beginning) ... after i keep trying": the star was left lying where it fell the time before
    dreamEl.querySelector('.op-star').classList.remove('fall');
    show(dreamEl, true); dreamEl.className = 'op-dream in';
    document.body.classList.add('op-dreaming');
    D = { at: 'fight', t: 0, q: 0, r: false, told: '' };
    dsay(DREAM.start); bring(0);
  }
  /** The star has fallen (or it was skipped): white, then black, then the eyes open. */
  function dreamEnd(now = false) {
    if (!D) return;
    D = null; hint(''); dsay('');
    document.body.classList.remove('op-dreaming'); show(dreamEl, false);
    env.dream(false);
    if (!now) slide(coldAt + 1);
  }
  function dreamTick(dt) {
    const w = env.world(), K = env.keys(), p = w && w.player;
    if (!w || !p) return dreamEnd();
    if (D.came < D.bring) { O.dreamFoes(w, D.wave, D.came, D.came + 2); D.came += 2; }
    D.t += dt; p.hp = p.stats.maxHp; p.mp = p.stats.maxMp || p.mp;
    const left = w.enemies.filter((e) => !e.dead).length, none = left === 0 && D.came >= D.bring, tell = (key, text) => { if (D.told !== key) { D.told = key; hint(text); } };
    // (2.77.0) Ko Ko: "'try all of them q a e t' is a very random line, also considering there's also other skill like A which is useful for clearing large clumps of mobs suited for that tutorial".
    // One thing to press at a time, and each on what it is for: the first skill on the first few, the path's own sweep on a crowd close in, and the great one on everything that is left.
    if (D.at === 'fight') {
      // (2.74.0) Ko Ko: "the tutorial is not responsive to the state of the combat, it keeps saying q even though there are no mobs left": every line here is for what is standing in front of them
      if (none) hint(''); else if (D.t > 1.2) tell(`q${D.q}`, ['Press ' + k(K.q) + '.', 'Again.', 'Again.'][D.q] || '');
      if (D.q >= 3 || D.t > 11 || (none && D.t > 0.8)) { D.at = 'crowd'; D.t = 0; D.area = O.dreamArea(w); p.cd[D.area] = 0; hint(''); dsay(DREAM.mid); bring(1); }
    } else if (D.at === 'crowd') {
      if (none && !D.swept) { hint(''); D.told = ''; bring(1); } // (none left to show it on: more come)
      else if (D.t > 1.3 && !D.swept) tell('area', `They're all round you. Press ${k(K[D.area])}.`);
      if (D.swept || D.t > 9) { if (!D.on) { D.on = D.t; hint(''); } if (D.t - D.on > 1.5) { D.at = 'all'; D.t = 0; p.cd.r = 0; bring(2); } }
    } else if (D.at === 'all') {
      if (none && !D.r) { hint(''); D.told = ''; bring(2); }
      else if (D.t > 1.1 && !D.r) tell('r', `Everything you have: ${k(K.r)}.`);
      if (D.r && !D.done) { D.done = D.t; hint(''); }
      if (D.t > 10 || (D.done && D.t - D.done > (none ? 1.8 : 4))) { D.at = 'star'; D.t = 0; hint(''); dsay(DREAM.star); dreamEl.classList.add('falls'); if (env.dreamFar) env.dreamFar(); dreamEl.querySelector('.op-star').classList.add('fall'); }
    } else if (D.at === 'star') {
      if (D.t > 3.1 && !D.white) { D.white = true; dreamEl.classList.add('white'); }
      if (D.t > 4.0 && !D.hit) { D.hit = true; for (const e of w.enemies) e.gone = e.dead = true; dsay(''); }
      if (D.t > 4.7 && !D.dark) { D.dark = true; dreamEl.classList.add('dark'); dsay(DREAM.wake); }
      if (D.t > 7) dreamEnd();
    }
  }
  skipBtn.addEventListener('click', () => finish(true));
  window.addEventListener('keydown', (e) => {
    if (!active || coldAt < 0 || coldAt >= COLD.length) return;
    if (!D && e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); return; } // (2.77.0) the dream is still loading: Esc opened the pause menu behind the loading screen, and the dream began under it
    if (D) { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); dreamEnd(); } return; } // (2.73.0) in the dream every other key is the hero's
  }, true);

  return {
    get active() { return active; },
    get step() { return active ? (coldAt >= 0 && coldAt < COLD.length ? 'cold' : STEPS[step] && STEPS[step].id) : null; },
    // (1.103.1) started from Play online: it says it is not online yet (Ko Ko took the opening for the server world:
    // "i realized i could join online without logging in to google account")
    start() { active = true; d = {}; step = -1; sayQ = []; sayT = 0; pend = false; show(skipBtn, true); show(note, !!env.online()); waiting = true; coldAt = 0; },
    /** (2.74.0) The loading screen is going: the dream begins now, not behind it. */
    begin() { if (!active || !waiting) return; waiting = false; slide(0); },
    /**
     * (1.103.1) Left before it was over (back to the title): everything of it comes off the screen and nothing is given
     * or marked as seen, so it starts again from the top next time. (It stayed up over the title, and Skip there went on
     * to the sign-in page with the wrong world behind it.)
     */
    cancel() {
      if (!active) return;
      dreamEnd(true); // (2.73.0)
      active = false;
      for (const el of [cold, say, tip, nameBox, skipBtn, note]) show(el, false);
      sayQ = []; sayT = 0; pend = false; coldAt = -1; waiting = false; show(wakeEl, false);
      env.setLead(null);
      const w = env.world();
      if (w) w.openingLock = false;
    },
    /** Each frame. */
    tick(dt) {
      if (!active) return;
      const inCold = coldAt >= 0 && coldAt < COLD.length;
      // (1.74.29) behind the loading screen: nothing shows, no line runs out, no step moves on
      const v = !inCold && veiled();
      root.classList.toggle('op-veil', v);
      if (v) return;
      if (pend) { pend = false; const w0 = env.world(); if (w0) STEPS[step].enter(w0); }
      if (sayT > 0) {
        sayAt += dt;
        if (sayQ.length && sayAt >= sayRead) put(...sayQ.shift());
        else if ((sayT -= dt) <= 0) show(say, false);
      }
      if (inCold) { if (D) return void dreamTick(dt); if (waiting && !veiled()) { waiting = false; slide(0); } return; }
      const S = STEPS[step], w = env.world();
      if (S && w && S.tick && S.tick(w, dt)) go(step + 1);
    },
    /** Each of the world's events. */
    event(ev) {
      if (active && D && ev.type === 'cast' && !ev.ally) { if (ev.slot === 'q') D.q++; if (ev.slot === 'r' && D.at === 'all') D.r = true; if (ev.slot === D.area && D.at === 'crowd') D.swept = true; } // (2.73.0)
      if (!active || coldAt < COLD.length || pend) return;
      const S = STEPS[step], w = env.world();
      if (S && w && S.event && S.event(ev, w)) go(step + 1);
    },
    /** Who may be talked to now: only Wren, when it is her turn (the rest would open their shops over the lesson). */
    mayTalk() { return !active; },
    skip() { finish(true); },
  };
}

/** Whether this browser should see the opening: never seen, and no hero here past its first steps. */
export function openingDue(settings, saves) {
  if (settings.openingSeen) return false;
  // (1.74) the automated playtests drive a fresh browser, as a brand-new player's: they test the game behind the opening
  // (the menus, signing in), so it waits for them unless the address asks for it (?opening)
  if (typeof navigator !== 'undefined' && navigator.webdriver && !(typeof location !== 'undefined' && /[?&]opening\b/.test(location.search))) return false;
  return saves.every((s) => !s || (s.level || 1) <= 1);
}
