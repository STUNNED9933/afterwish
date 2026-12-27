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
/** (2.73.0) The dream, beat by beat: what is said over it. */
export const DREAM = { start: 'You know this dream.', mid: 'The mountain. The night the star fell.', star: 'You never see who made the wish.', wake: 'You wake up.' };
const WHO = {
  bram: { name: 'Bram', face: 'portraits/bram.webp' }, wren: { name: 'Elder Wren', face: 'portraits/wren.webp' },
};
for (const T of Object.values(O.TRAINERS)) WHO[T] = { name: NPCS[T].name, face: `portraits/${T}.webp` };

/**
 * What each path's teacher says, step by step. Ko Ko, 24 December 2026: "please make sure that the npcs sound exactly like their character profile, for example: if a
 * blacksmith is teaching you combat, he should not say that u are better than he was (he's not even a fighter)"; and on 25 December: "i think there needs to be more suitable
 * trainers though in the tutorial. letting a random merchant or blacksmith etc do the initial teaching can be a little confusing for players. maybe a retired knight/ merc
 * (depending on the subclass) would be better, with the dialog changed to fit."
 * (2.51.0) So everyone here has done the work, and stopped: twelve retired fighters, one for each path (sim/opening.js TRAINERS). Three rules for every line:
 *   1. Nobody speaks outside their trade, and each trade has its own way of saying the same lesson.
 *   2. No tidy sayings and no praise that was not earned. People say the thing and stop.
 *   3. One breath long (90 letters at most), and in their own humour: they are mostly worried about the fence, their knees and their tea.
 * The lessons, and the hints under them, are the same for everyone. `bram` is kept for a hero still standing in Bram's Yard (the opening every class had before this).
 */
// (2.50.0) Ko Ko: "tutorial is too boring. sister odile has too much text and boring dialog without personality". Every line here is one breath long and in its
// own person's humour (they are mostly worried about the fence, the beds, the paperwork), and the lessons end in a real fight (STEPS below).
const LINES = {
  bram: {
    wake: "You're up. You were swinging in your sleep again. Come here a minute.",
    gift: "Finished it last night. Mind the edge. I didn't.",
    parry: "That's my golem. Goes pale before it swings. Turn it then.",
    dodge: "Ha! Now it'll stamp. Ground goes red, get off it.",
    red: ['Off the red!', 'Still the red one!', "Move when it glows. Not after, when."],
    doneHit: "There it is. The dents'll come out. The golem's, I mean.",
    doneClean: "Not one dent. In you. I've three to beat out of him.",
    husk: "Oi! That's a Husk on my fence!",
    pack: "Up again. They do that. ...And that's three.",
    big: 'I built that fence!',
    light: "Your light. What's it doing?",
    after: '...I only make swords.',
    gate: "Wren's asking for you. Go on. I'll see to the fence.",
  },
  tr_berserker: { // Tollan: retired mercenary
    wake: "Shouting in your sleep again. I've slept through quieter sieges. Over here.",
    gift: "Carried that through two wars. Got paid for one of them. Here.",
    parry: "The golem's on my coin. Goes pale, then swings. Knock it aside when it's pale.",
    dodge: "Right. Now it'll stamp. The ground goes red, and you move.",
    red: ["I said red!", "Red again. Same as the last red.", "This is coming out of your share."],
    doneHit: "You'll bruise. I've still got mine from the Ferry War.",
    doneClean: "Didn't touch you. It's had me flat twice this week.",
    husk: "Husk! Over the fence! I'm retired, so that one's yours!",
    pack: "Up he gets. They all do. ...And he's brought friends.",
    big: "That's never one of mine! Hit it! Hit it till it stops!",
    light: "What's your light up to? It's gone white as a forge.",
    after: "...Nine wars. Nobody ever did THAT.",
    gate: "Wren's after you. Through the gate. I'm going to sit down.",
  },
  tr_bulwark: { // Sir Wilmot Greave: retired knight
    wake: "Ah. Awake. You were fighting the blankets. The blankets lost. Come along.",
    gift: "This was my squire's. He took up baking. It has hardly been used.",
    parry: "The golem pales before it swings. Turn it then. Not before.",
    dodge: "Next, the stamp. When the ground turns red, one steps aside. Even a knight.",
    red: ["One steps ASIDE.", "The red, friend. The red.", "I stood in it once. I walk with a stick."],
    doneHit: "Dented. Bram can do something about that, if you ask him nicely.",
    doneClean: "Not a scratch on you. I had the liniment out.",
    husk: "A Husk at the fence! I would go myself, but the knee will not.",
    pack: "It rises. They do. And two more behind it. Feet apart!",
    big: "Good heavens. Feet apart. FEET APART!",
    light: "Your light. Is it meant to burn so?",
    after: "Thirty years a knight. I have no word for that.",
    gate: "Elder Wren has sent for you. Through the gate. Do mind the fence. What there is.",
  },
  tr_samurai: { // Isao: retired duellist
    wake: "You dream loudly. Come. The tea is still hot.",
    gift: "My second sword. The first one is not for lending.",
    parry: "The golem pales, then it cuts. Meet the cut. Do not chase it.",
    dodge: "Again, but red. You do not meet red. You leave.",
    red: ["Leave.", "That was red.", "My tea is getting cold."],
    doneHit: "It caught your sleeve. And the rest of you.",
    doneClean: "Clean. I had not finished this cup.",
    husk: "Someone is on the fence. It is not a guest.",
    pack: "It is standing again. And it was not alone.",
    big: "Hm. I will put the cup down.",
    light: "Your light. It was not that bright before.",
    after: "...I spilled it.",
    gate: "The elder is asking for you. Go in. I have tea to make again.",
  },
  tr_sharpshooter: { // Brenna Holt: retired siege archer
    wake: "Either you're awake or that's a coat on a chair. If you're awake, come here.",
    gift: "Shot from the wall at Harrowgate with that. My eyes have gone. You have it.",
    parry: "Even archers get hit. Golem goes pale, then swings. Knock it off line.",
    dodge: "Now the stamp. Ground goes red. Be four paces off when it lands.",
    red: ["Four paces!", "That was two paces.", "Even I can see the red from here."],
    doneHit: "You'll live. I stopped counting the ones that landed.",
    doneClean: "Nothing landed. I was squinting, mind.",
    husk: "Something on the fence, forty paces. Is it a goat? ...It's not a goat.",
    pack: "It's up. And there's two more grey blurs. Shoot the blurs!",
    big: "I can see THAT one.",
    light: "Is that your light, or is it morning?",
    after: "...I saw that. Clear as anything.",
    gate: "Wren wants you, through the gate. Sixty paces, bit to the left.",
  },
  tr_windrunner: { // Dell Harrow: retired army courier
    wake: "Up! Good! I've been round the yard twice waiting. Here!",
    gift: "Bow. Yours now. Nine years of dispatches with that on my back. Come on, come on.",
    parry: "Golem. Slow thing. Goes pale, then swings. Slap it away.",
    dodge: "Good, next. It stamps. Red ground, don't stand on it.",
    red: ["Feet! Feet!", "You stopped. Why did you stop?", "I've had letters answered quicker than that."],
    doneHit: "Got you a few times. Walk it off. Walk it off faster.",
    doneClean: "Never laid a hand on you. Right! What's next?",
    husk: "Husk! Fence! I'd outrun it, but it's my fence! Go!",
    pack: "Back up! They do that! Three now!",
    big: "Oh, that's big. That's... do we run AT it? Run at it!",
    light: "Your light's off its head. Look at it go!",
    after: "...I've stopped. I never stop.",
    gate: "Wren. Gate. That way. Why are you still here?",
  },
  tr_grovekeeper: { // Una Thorne: retired forest warden
    wake: "There you are. You talk in your sleep. The hedge heard all of it.",
    gift: "Cut from my own ash tree. I asked her first. It took her a month to answer.",
    parry: "The golem goes pale, like a fox before it jumps. Push it aside then.",
    dodge: "Now the stamp. Ground goes red. Step off it, and mind the seedlings.",
    red: ["Off the red!", "That was red, and those were my seedlings.", "The ferns saw that."],
    doneHit: "Nettle that. No, the other nettle.",
    doneClean: "Not a leaf on you. I can't say that for the ferns.",
    husk: "Something's on my willow fence. That's a Husk! Get it off her!",
    pack: "It's up again. Nothing stays in the ground here. Three, now.",
    big: "That's my WILLOW! I grew that fence from twigs!",
    light: "Your little light. All the moths have turned round.",
    after: "...Every flower in the yard just opened.",
    gate: "Wren's asking for you. Go on through. I've a willow to see to.",
  },
  tr_assassin: { // Silas Crane: retired. He won’t say what from
    wake: "You talk in your sleep. Bad habit. It cost a friend of mine. Come here.",
    gift: "Knives. Don't ask where from.",
    parry: "Golem. Pale, then the swing. Turn it. It leaves the side open.",
    dodge: "Red ground. Don't be there.",
    red: ["Don't be there.", "You were there.", "I'm told I am a patient man."],
    doneHit: "Loud. But it's done.",
    doneClean: "Quiet. Good. The neighbours think I sell cheese.",
    husk: "We have company. The fence. I'm retired. You aren't.",
    pack: "It got up. That was always bad for business. Three.",
    big: "I don't do that size.",
    light: "Cover that light. ...Cover it. Why is it getting brighter?",
    after: "So much for quiet.",
    gate: "Wren wants a word. Through there. You never met me. I sell cheese.",
  },
  tr_shadowdancer: { // Lucan Vey: retired blade-dancer
    wake: "You missed breakfast. Good footwork, though, for someone asleep. Over here.",
    gift: "My old pair, from the Harvest Show. It was always beet juice.",
    parry: "The golem pales on the beat, and swings on the next. Turn it there.",
    dodge: "Lovely. New scene. The stage goes red, and you exit. Any side.",
    red: ["Exit! Any side!", "You missed your exit.", "The understudy would have moved."],
    doneHit: "We'll call that a rehearsal.",
    doneClean: "Not touched once. I'd have billed you second.",
    husk: "That's nobody from the cast. HUSK! On the fence!",
    pack: "An encore. They always give an encore. ...And a chorus of two.",
    big: "Who let THAT into the front row?",
    light: "Is that your light? That isn't in the script.",
    after: "...And not one paying seat in the house.",
    gate: "Elder Wren's waiting, through the gate. Go on, that's your cue.",
  },
  tr_corsair: { // Captain Tobias Wrack: retired corsair
    wake: "Ahoy, the bed! Sleep like that at sea and you'd be swabbing. Over here!",
    gift: "Boarding knives. Won them off an admiral. He'd only a pair of sixes.",
    parry: "Golem's like a boom in the wind. Goes pale, swings. Knock it by.",
    dodge: "Aye. Now, red on the deck means get off the deck.",
    red: ["Off the deck!", "That's the same red, sailor.", "I'd a parrot moved quicker."],
    doneHit: "You'll have a limp. Suits a sailor.",
    doneClean: "Dry as a biscuit. I've lost a silver on you, mind.",
    husk: "Boarders! Over the rail! ...Fence. Over the fence!",
    pack: "They don't stay sunk, these. Three of 'em now!",
    big: "That's no boarder. That's the other SHIP!",
    light: "What's your light doing? That's no lamp I know.",
    after: "...And me with no ship to put you on.",
    gate: "The elder wants you ashore. Through the gate. Haven, they call it.",
  },
  tr_pyromancer: { // Agnes Pyke: retired battle mage
    wake: "Good morning, dear. You singed the pillow. We've all done it. Come along.",
    gift: "My old staff, dear. It only goes off by itself on Thursdays.",
    parry: "The golem goes pale, then it swings. Turn it then. Eyebrows well back.",
    dodge: "Lovely. Now it stamps. The ground goes red, and you hop off it.",
    red: ["Hop, dear!", "That was the red again.", "That's how I lost the left eyebrow."],
    doneHit: "Bit singed. It grows back. Mostly.",
    doneClean: "Not so much as a smudge. And I'd brought the bucket.",
    husk: "Oh! A Husk on the fence. I've promised Wren no more fires, so you go.",
    pack: "Up it gets. And it's found two friends. How sociable.",
    big: "My word. Perhaps a SMALL fire.",
    light: "Your light's gone white, dear. That's hotter than red, you know.",
    after: "Ooh. And that wasn't even me.",
    gate: "Wren wants you, through the gate. If she smells smoke, it was the golem.",
  },
  tr_frostbinder: { // Sigrun Frey: retired lieutenant of the high pass
    wake: "You are up. So is the sun. It has been up two hours. Over here.",
    gift: "Pass garrison issue. Eleven winters, never cracked. Sign for it. ...Never mind.",
    parry: "The golem pales, then strikes. Turn it then. We did this in mittens.",
    dodge: "Next, the stamp. Ground turns red, you move. Same as thin ice.",
    red: ["Thin ice!", "Through the ice again.", "I have written you down as wet."],
    doneHit: "Nothing frozen, nothing missing. Carry on.",
    doneClean: "Not touched. I had a blanket ready.",
    husk: "Husk at the fence. One. Deal with it, recruit. I am on a pension.",
    pack: "It is up. They do not stay down, cold or warm. Three now.",
    big: "That is not one Husk. That is a landslide. Hold!",
    light: "Your light. It has stopped flickering. Why has it stopped flickering?",
    after: "...I am warm. I have not been warm since the pass.",
    gate: "Elder Wren. Through the gate. Report, and then eat something.",
  },
  tr_leymage: { // Isolde Marr: retired army surveyor
    wake: "You kicked for eleven minutes. I timed it. Come here, and mind the chalk.",
    gift: "My survey staff. The notches are inches. The bite marks are a mule.",
    parry: "The golem pales, then swings. There is a gap between. Use the gap.",
    dodge: "Now it stamps. The red is a circle. I drew those for a living. Get outside it.",
    red: ["Outside the line.", "You are inside the line.", "It is a very clear line."],
    doneHit: "Mm. We will call that a first draft.",
    doneClean: "Not over the line once. I measured.",
    husk: "Something has walked across my chalk. That is a Husk. Please remove it.",
    pack: "It is up, and there are three. They have smudged everything.",
    big: "It is wider than my gate. I measured that gate.",
    light: "Your light is drawing something. I cannot read it.",
    after: "...That was a perfect circle.",
    gate: "The elder has asked for you. Through the gate, and step over the chalk.",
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
