// (1.73) The opening on screen (sim/opening.js has its world and its steps' pieces): a short cold open in paintings,
// then the first few minutes in Haven, one thing at a time, each waiting until it has been done once. A brand-new
// player sees it; anyone can skip it (the button in the corner), and nobody sees it twice.
//
// Ko Ko, 10 December 2026: "The opening goal is just to help new players get into the game easier." So: one line at
// a time, the key to press shown on it, never a wall of text, and nothing that can be failed.
import { onS, M_LINES_OPENING } from '../sim/menderstory.js';
import * as O from '../sim/opening.js';
import { NPCS } from '../sim/story.js';
import { VOICE, WAKES } from '../sim/asked.js';

const dist = (ax, az, bx, bz) => Math.hypot(ax - bx, az - bz);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

/**
 * How it begins. (2.74.0) Ko Ko, 27 Dec: "the opening scenes with the static image in the background and text is really weak, I would like them to be replaced entirely". The four
 * paintings are gone: the first thing on the screen is the fight (the night the star fell, dreamed, with everything their path will ever do in them), it ends in the star, and
 * the eyes open on the yard, with someone already talking. What the paintings used to say, the people in the yard and the Husks show.
 */
export const COLD = [{ dream: true }];
/** (2.73.0) The dream, beat by beat: what is said over it. (2.77.0) The whole story in three lines, for whoever reads nothing else. */
export const DREAM = { start: 'Nineteen years ago, a star fell on the mountain.', mid: 'Someone up there made a wish on it.', star: 'Nobody has been able to die since.' };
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
    wake: "You're finally up. You were yelling in your sleep again, so come here a minute.",
    gift: "I was up half the night finishing this for you. Watch the edge, it's really sharp.",
    parry: "See how the golem goes pale right before it swings? That's when you want to block.",
    dodge: "There you go! If the ground turns red though, you can't block it, so just get out.",
    red: ["Get off the red!", "You can't block that one, so don't even try. Just walk.", "The second it goes red, you move."],
    doneHit: "You got knocked about a bit, but you learned that in a morning! It took me a year.",
    doneClean: "It didn't even touch you! And I built that thing to be hard, I'm honestly annoyed.",
    husk: "There's a Husk on the fence! That's an actual Husk, somebody stop it!",
    pack: "Oh, it's getting back up. They always get back up, and it's brought its friends!",
    big: "I've never seen one that big in my life. Please be careful!",
    light: "What's your light doing? It's never done that before! Quick, use it!",
    after: "...I just make swords. I've got no idea what that was.",
    gate: "Wren wants to see you, she's just through the gate. You go, I'll sort the fence out.",
  },
  tr_berserker: { // Tollan
    wake: "You were shouting in your sleep again. Get over here, I've got something for you.",
    gift: "This got me through nine wars and my back's had enough of it, so now it's yours.",
    parry: "Watch the golem. It goes pale right before it swings and that's when you block it.",
    dodge: "Good! You can't block everything though. If the ground goes red, you get out of there.",
    red: ["It's gone red! When it goes red you move!", "You can't block that one, so quit trying and walk out of it.", "Stop fighting it and just walk away from the red."],
    doneHit: "You took some knocks, so what? It took me a month to get where you just did.",
    doneClean: "It never even touched you. It took me a whole month to learn that.",
    husk: "That's a Husk, a real one! Forget the practice and go and stop it!",
    pack: "They always get back up. Nobody ever stays dead round here, and there's more coming!",
    big: "I've never seen one that size anywhere near the village. Keep your guard up!",
    light: "That light of yours is on fire. I don't know why and I don't care, just use it!",
    after: "...Who taught you that? Because it definitely wasn't me.",
    gate: "Elder Wren's asking for you through the gate. And keep that sword on you, all right?",
  },
  tr_bulwark: { // Sir Wilmot Greave
    wake: "Good morning! You've been fighting in your sleep again. Would you come here a moment?",
    gift: "This was my squire's. He became a baker in the end, and I think he'd want you to have it.",
    parry: "The golem turns pale just before it strikes, so raise your guard then and no sooner.",
    dodge: "Very well done! When the ground turns red, though, no block will help, so step out.",
    red: ["Step out of the red, please!", "Not that one! There isn't a shield in the world that'll stop it.", "Everybody steps aside for the red, and yes, that includes knights."],
    doneHit: "A few bruises, on your very first try! My squires needed all winter to do that.",
    doneClean: "Not a scratch! I was a knight for thirty years and I must say I'm impressed.",
    husk: "There's a Husk at my fence, and this wretched knee won't let me fight it. Would you?",
    pack: "It's standing up again, they always do, and now it's gone and brought others!",
    big: "Good heavens. Keep your guard up, and whatever you do, don't let it corner you!",
    light: "Your little light is blazing! I haven't seen one do that since... oh, just use it!",
    after: "The last time I saw a light like that, it was coming down the mountain.",
    gate: "Elder Wren really ought to hear about this. She's waiting for you through the gate.",
  },
  tr_samurai: { // Isao
    wake: "You are awake. You were talking in your sleep, and you sounded afraid. Please, come.",
    gift: "This was my second sword. I have no more duels to fight, so I would like you to use it.",
    parry: "The golem turns pale before it strikes. Wait for that, even if waiting feels wrong.",
    dodge: "Good. But you cannot block everything. When the ground turns red, you leave.",
    red: ["Do not stand there. Leave.", "You cannot block that one. Step away from it.", "You are watching the golem. Watch the ground."],
    doneHit: "It hit you, and each time you learned something. I have not seen anyone learn so fast.",
    doneClean: "It did not touch you once. I have taught masters who could not do that.",
    husk: "There is a Husk at the fence, and this one is not practice. Draw your sword.",
    pack: "It is getting up. The dead do not rest in this country, and there are more behind it.",
    big: "I do not know what that is. Stay calm. Watch for the pale, and for the red.",
    light: "Your light is growing stronger. Please do not be afraid of it. Use it.",
    after: "...I crossed an ocean to get here, and I have never seen anything like that.",
    gate: "Elder Wren is waiting past the gate. I think you should tell her everything.",
  },
  tr_sharpshooter: { // Brenna Holt
    wake: "Is that you up? It's all just shapes to me now, so come over here where I can hear you.",
    gift: "This is my old bow, and it's no use to me with these eyes, so you have it, love.",
    parry: "It goes pale right before it swings, even I can see that much. That's when you block.",
    dodge: "Oh, lovely! If the ground goes red though, love, don't block it. Just get out.",
    red: ["Red! That's red! Even I can see that!", "You can't block it, love, so just walk away from it.", "Keep an eye on the ground, will you? One of us has to."],
    doneHit: "I heard a few of those land, love, but I heard you get quicker as well. That was fast!",
    doneClean: "I didn't hear a single one land. Did you really dodge all of them? Well!",
    husk: "Somebody's climbing my fence. Who's that? Oh no, that's a Husk! Shoot it, shoot it!",
    pack: "It's getting back up, isn't it? They always do, and I can hear at least two more.",
    big: "What on earth is that noise? That's something big. How big is it? Tell me how big!",
    light: "What's that light, is that you? I can see that. I can actually see that! Use it!",
    after: "That's the first thing I've seen properly in four years. What was that, love?",
    gate: "Go and see Elder Wren through the gate, and then come back and tell me everything.",
  },
  tr_windrunner: { // Dell Harrow
    wake: "You're up! Finally! I've been waiting ages, come here, I've got something for you.",
    gift: "I carried this for nine years as a courier. It weighs nothing, you're going to love it.",
    parry: "See the golem? It goes all pale right before it swings, and that's when you block.",
    dodge: "Nice! Now if the ground goes red, don't block it, just run. I'm very good at that one.",
    red: ["Red means run! Go, go!", "Why have you stopped? Never stop moving!", "Don't block that one, just go!"],
    doneHit: "It got you a few times, but look how quick you were by the end! That took me years!",
    doneClean: "It couldn't even touch you! All right, what are we doing next?",
    husk: "Husk! There's a Husk on the fence! You get it and I'll go and warn the neighbours!",
    pack: "It's getting up! They always get up! And there's two more of them, look out!",
    big: "That's way too big! I'd say run, but there are people behind us, so fight it!",
    light: "Your light's gone completely mad! I don't know what that is but use it!",
    after: "...I saw a light like that once. I was running away from it.",
    gate: "Go and tell Elder Wren what just happened, she's through the gate. I'll catch you up!",
  },
  tr_grovekeeper: { // Una Thorne
    wake: "There you are, my love. You were talking in your sleep again, come here a minute.",
    gift: "I cut this from my own ash tree. I did ask her first, and she said it was for you.",
    parry: "Watch the golem for me. It goes pale just before it swings and that's when you block.",
    dodge: "Oh, that was lovely. If the ground goes red you can't block it though, so step out.",
    red: ["Off the red, my love!", "You can't block that one, so just step away from it.", "Nothing good ever grew on red ground. Come out of it!"],
    doneHit: "Only bruises, my love? The first time I tried that, I broke my arm in two places.",
    doneClean: "There's not a mark on you! I think even the trees were holding their breath.",
    husk: "There's a Husk on my fence! It doesn't know any better, poor thing, but please stop it!",
    pack: "It's getting up again. Nothing ever dies here, you see, even when it really should.",
    big: "Oh, that's not right at all. Nothing should ever grow that big. Be careful, my love!",
    light: "Look at your little light! All the flowers are turning round to look at it. Use it!",
    after: "Every single flower in the yard just opened. Did you do that?",
    gate: "You'd better go and see Elder Wren, my love. She'll know what to say, she always does.",
  },
  tr_assassin: { // Silas Crane
    wake: "You talk in your sleep. I would work on that, if I were you. Come here, please. Quietly.",
    gift: "These knives were mine. I sell cheese now, so take them, and please do not ask.",
    parry: "The golem turns pale before it strikes. Block then. Not before, and not after.",
    dodge: "Good. When the ground turns red, do not block. Just be somewhere else.",
    red: ["Do not be there.", "You cannot block that, so move away from it.", "Watch the ground. It is telling you everything."],
    doneHit: "It hit you at the start, and it could not hit you by the end. That usually takes a year.",
    doneClean: "It never touched you. I have worked with professionals who were a lot slower.",
    husk: "There is a Husk at the fence. I gave up this kind of work, so I am afraid it is yours.",
    pack: "It is getting up. They always do, and I have never got used to it. Three of them now.",
    big: "I do not like that at all. Keep moving, and wait for your moment.",
    light: "Your light is getting brighter and somebody is going to see it. Too late now. Use it.",
    after: "Everyone in the valley saw that. We are both going to have to be more careful.",
    gate: "Elder Wren wants you, through the gate. And we never spoke about any knives.",
  },
  tr_shadowdancer: { // Lucan Vey
    wake: "Good morning. You had that dream again, didn't you? Come over here a moment, please.",
    gift: "I carried these for the Queen, a very long time ago, and I'd like you to have them.",
    parry: "Watch it closely. It turns pale just before it strikes, and that's when you block.",
    dodge: "Very good indeed. When the ground turns red, though, don't be brave. Walk away.",
    red: ["Step out of the red, please.", "You can't block that one. Nobody can, and believe me, people have tried.", "You were watching the golem. You should've been watching the ground."],
    doneHit: "It caught you a few times. I've had trained agents do a good deal worse than that.",
    doneClean: "It never touched you. I've trained people for years who still couldn't do that.",
    husk: "There's a Husk coming over the fence, and that's a real one. I think it's yours.",
    pack: "It's getting up again. They can't die, poor things, and it hasn't come alone.",
    big: "That shouldn't be anywhere near here. Somebody should've warned me. Be careful!",
    light: "Your light... I was told it might do that one day. Don't fight it, just use it.",
    after: "So it was true. I'm sorry, I'll explain as soon as I can. I promise you I will.",
    gate: "Elder Wren's expecting you through the gate. Please don't tell her that I said so.",
  },
  tr_corsair: { // Captain Tobias Wrack
    wake: "Morning, sailor! You tossed about all night. Get over here, I've got a present for you!",
    gift: "I won these off an admiral, but I've got no ship to use them on, so they're yours!",
    parry: "See that golem? It goes pale as milk right before it swings, and that's when you block!",
    dodge: "Ha, well done! If the ground goes red you can't block it, mind, so get out of the way.",
    red: ["Get off the red, sailor!", "You can't block that one! Move!", "It's like a big wave. You don't fight it, you get out of the way!"],
    doneHit: "You took a few hits, but I've seen grown pirates cry at less! You're a natural, sailor!",
    doneClean: "Not one hit! And I bet against you as well, so that's cost me a silver.",
    husk: "There's a Husk climbing the fence! That's no training dummy, go and stop it!",
    pack: "It's up again! They never stay down, sailor, and here come all its friends!",
    big: "I've fought ships smaller than that! Keep moving and don't let it pin you down!",
    light: "What's that light of yours doing? You know what, never mind, just use it!",
    after: "Thirty years I was at sea, and I've never seen a light do anything like that.",
    gate: "Elder Wren wants you through the gate. And tell her it wasn't me who broke the fence!",
  },
  tr_pyromancer: { // Agnes Pyke
    wake: "Good morning, dear. You had an awful dream, didn't you? Come here, I've got something.",
    gift: "I had this staff all through the war, and I really think you'll be kinder with it.",
    parry: "It turns pale just before it swings, dear, so wait for that and then block it.",
    dodge: "Oh, beautifully done! If the ground turns red, though, don't block. Just step away.",
    red: ["Out of the red, dear!", "You can't block that one, so just walk away from it.", "Don't look at me, dear, look at the ground!"],
    doneHit: "Only a few bruises, dear! On my first day I set fire to my own hair.",
    doneClean: "It didn't touch you once! I taught for years, dear, and I never had one like you.",
    husk: "Oh dear, there's a Husk on the fence, and I promised I'd never fight again. Could you?",
    pack: "It's getting up again, they always do, poor souls. Careful, there are two more!",
    big: "Goodness me. Stay calm, dear. Pale means block it, and red means walk away.",
    light: "Your light's gone white, and that's terribly hot, dear. Point it at them, not at us!",
    after: "I was a battle mage for thirty years and I could never have done that.",
    gate: "Elder Wren would like to see you through the gate, dear. I'll tidy up out here.",
  },
  tr_frostbinder: { // Sigrun Frey
    wake: "You are awake. Good. You were shouting half the night. Come here, recruit.",
    gift: "This staff did eleven winters on the high pass. Now it is yours, so look after it.",
    parry: "The golem turns pale just before it strikes. Block it then.",
    dodge: "Good. If the ground turns red you do not block. You get off that ground at once.",
    red: ["Off the red ground. Now.", "You cannot block that. Move.", "The ground is giving you a warning. Use it."],
    doneHit: "It hit you and you kept going. I had sergeants who could not do that on a first day.",
    doneClean: "Not one hit. I commanded soldiers for years, and that is rare.",
    husk: "Husk at the fence. This is not a drill, recruit. Go and deal with it.",
    pack: "It is getting up. They do not die. There are three of them now, so stay calm.",
    big: "That is far too big for one recruit. You are doing it anyway, and I am right behind you.",
    light: "Your light is changing. I have no idea what that is. Use it!",
    after: "...It is warm. I have been cold for nineteen years, and it is warm.",
    gate: "Report to Elder Wren, through the gate. Tell her everything, and then eat something.",
  },
  tr_leymage: { // Isolde Marr
    wake: "You're awake. You hardly slept, I could hear you. Could you come here for a second?",
    gift: "This is my old surveying staff, and you'll get far more use out of it than I will.",
    parry: "It turns pale about half a second before it strikes, so wait for that and then block.",
    dodge: "Yes, exactly like that. If the ground turns red you can't block, so step outside it.",
    red: ["Outside the red line, please.", "You can't block that one. You actually have to step out.", "It's showing you exactly where not to stand!"],
    doneHit: "You made four mistakes, and never one of them twice. I've never had to write that before.",
    doneClean: "It didn't hit you once. I went back and checked, because I didn't believe it.",
    husk: "That's a real Husk, and it's on my fence. This isn't the lesson any more. Be careful!",
    pack: "It's getting up again. They can't die, and I make it three of them now. Look out!",
    big: "That's bigger than anything I've got written down. Keep your distance if you can!",
    light: "Your light's getting brighter and my compass is spinning like mad. Use it, quickly!",
    after: "Every line on my map just moved. They've all moved towards you.",
    gate: "Please go and see Elder Wren, she's through the gate. I need to check all my maps.",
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
    <div class="op-dream hidden"><i class="op-star"></i><p class="op-dline"></p><b class="op-white"></b><div class="op-deep hidden"><i></i><i></i><i></i><p class="op-vline"></p><div class="op-ask hidden"></div></div></div>
    <div class="op-wake hidden"></div>
    <div class="op-say hidden"><img alt="" draggable="false"><div><b></b><span></span></div></div>
    <div class="op-tip hidden"><span class="op-n"></span><span class="op-do"></span></div>
    <form class="op-name hidden"><p>It has followed you about since you were small, and it has never done that before. You never even gave it a name.</p><label>What do you call it?<input maxlength="16" placeholder="Wishkin" autocomplete="off" spellcheck="false"></label><button type="submit" class="primary">Name it</button></form>
    <button type="button" class="op-skip hidden">Skip the opening</button>
    <p class="op-note hidden">This first part is played on your own. Past the gate is Haven, where you meet everyone else playing.</p>`;
  document.body.appendChild(root);
  const $ = (s) => root.querySelector(s);
  const cold = $('.op-cold'), say = $('.op-say'), tip = $('.op-tip'), nameBox = $('.op-name'), dreamEl = $('.op-dream'), dline = $('.op-dline'), wakeEl = $('.op-wake'), skipBtn = $('.op-skip'), note = $('.op-note');

  const deepEl = $('.op-deep'), vline = $('.op-vline'), askEl = $('.op-ask');
  let only = false; // (2.102.0) the night alone, for a hero who is not this browser's first (sim/asked.js)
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
    if (only) { only = false; coldAt = -1; wake(); env.onDone({ skipped, only: true }); return; } // (2.102.0)
    const w = env.world();
    if (w) { O.openingSparDone(w); O.openingLetGo(w); }
    // (1.74.27) skipped, or over online, in Bram's yard: its gate open, and offline the hero is taken through to Haven
    if (w) { w.openingLock = false; if (w.map && w.map.opening && !env.online()) w.goMap('town', w.map.id); } // (2.32.0) whichever class's place it is
    env.onDone({ skipped, name: d.name || '' });
  }

  // --- the cold open ---------------------------------------------------------------------------------------------
  function slide(i) {
    coldAt = i;
    if (i >= COLD.length) { show(cold, false); if (only) return finish(false); wake(); go(0); return; }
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
    dreamEl.querySelector('.op-star').classList.remove('fall'); show(deepEl, false); show(askEl, false);
    show(dreamEl, true); dreamEl.className = 'op-dream in';
    document.body.classList.add('op-dreaming');
    D = { at: 'fight', t: 0, q: 0, r: false, told: '' };
    dsay(DREAM.start); bring(0);
  }
  /** The star has fallen (or it was skipped): white, then black, then the eyes open. */
  function dreamEnd(now = false) {
    if (!D) return;
    D = null; hint(''); dsay('');
    document.body.classList.remove('op-dreaming'); show(dreamEl, false); show(deepEl, false); show(askEl, false);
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
      if (D.t > 4.9) voiceStart();
    } else if (D.at === 'voice') voiceTick(dt);
  }
  // --- (2.102.0) what the star says (sim/asked.js) ------------------------------------------------------------------
  const pathId = () => { const w = env.world(), p = w && w.player; return (p && (p.path || p.spec)) || ''; };
  const vsay = (text) => { D.line = text; D.lineAt = 0; D.need = 1.5 + 0.3 * text.split(/\s+/).length; vline.textContent = text; vline.classList.remove('on'); void vline.offsetWidth; vline.classList.add('on'); if (env.sound) env.sound('voice'); };
  function voiceStart() { D.at = 'voice'; D.t = 0; D.q2 = VOICE.first.map((t) => ['v', t]).concat([['ask']]); D.need = 0; D.lineAt = 0; show(deepEl, true); deepEl.classList.remove('dark'); }
  function voiceNext() {
    const N = D.q2.shift(); if (!N) return dreamEnd();
    if (N[0] === 'ask') {
      D.need = Infinity; askEl.innerHTML = VOICE.choices.map(([id, t], i) => `<button type="button" data-ask="${id}"><kbd>${i + 1}</kbd>${esc(t)}</button>`).join(''); show(askEl, true); return;
    }
    if (N[0] === 'dark') { deepEl.classList.add('dark'); dreamEl.classList.add('dark'); if (env.sound) env.sound('dark'); }
    vsay(N[1]);
  }
  function voiceAnswer(id) {
    if (!D || D.at !== 'voice' || D.asked || !VOICE.answer[id] || askEl.classList.contains('hidden')) return;
    D.asked = id; show(askEl, false); if (env.sound) env.sound('chosen'); if (env.asked) env.asked(id);
    D.q2 = [...VOICE.answer[id], VOICE.last].map((t) => ['v', t]).concat([['dark', VOICE.dark], ['v', WAKES[pathId()] || '']].filter((x) => x[1])); D.need = 0;
  }
  function voiceTick(dt) { D.lineAt += dt; if (D.lineAt >= D.need) voiceNext(); }
  askEl.addEventListener('click', (e) => { const b = e.target.closest('[data-ask]'); if (b) voiceAnswer(b.dataset.ask); });
  deepEl.addEventListener('click', (e) => { if (!e.target.closest('[data-ask]') && D && D.at === 'voice' && D.need < Infinity && D.lineAt > 0.5) voiceNext(); });
  skipBtn.addEventListener('click', () => finish(true));
  window.addEventListener('keydown', (e) => {
    if (!active || coldAt < 0 || coldAt >= COLD.length) return;
    if (!D && e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); return; } // (2.77.0) the dream is still loading: Esc opened the pause menu behind the loading screen, and the dream began under it
    if (D && D.at === 'voice' && e.key !== 'Escape') { const n = '123'.indexOf(e.key); if (n >= 0 && VOICE.choices[n]) voiceAnswer(VOICE.choices[n][0]); else if ((e.key === ' ' || e.key === 'Enter') && !e.repeat && D.need < Infinity && D.lineAt > 0.5) voiceNext(); e.preventDefault(); e.stopPropagation(); return; }
    if (D) { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); if (D.at === 'voice') dreamEnd(); else { hint(''); dsay(''); const w = env.world(); if (w) for (const x of w.enemies) x.gone = x.dead = true; D.bring = D.came; dreamEl.classList.add('falls', 'white'); voiceStart(); } } return; } // (2.102.0) past the fight first, then past what comes after it // (2.73.0) in the dream every other key is the hero's
  }, true);

  return {
    get active() { return active; },
    get step() { return active ? (coldAt >= 0 && coldAt < COLD.length ? 'cold' : STEPS[step] && STEPS[step].id) : null; },
    // (1.103.1) started from Play online: it says it is not online yet (Ko Ko took the opening for the server world:
    // "i realized i could join online without logging in to google account")
    start(night = false) { only = !!night; active = true; d = {}; step = -1; sayQ = []; sayT = 0; pend = false; show(skipBtn, true); show(note, !night && !!env.online()); skipBtn.textContent = night ? 'Skip' : 'Skip the opening'; waiting = true; coldAt = 0; },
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
    /** (for tests) The night, as it stands. */
    get night() { return D ? { at: D.at, line: D.line || '', ask: !askEl.classList.contains('hidden'), asked: D.asked || '' } : null; },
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
