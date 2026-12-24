// (1.73) The opening on screen (sim/opening.js has its world and its steps' pieces): a short cold open in paintings,
// then the first few minutes in Haven, one thing at a time, each waiting until it has been done once. A brand-new
// player sees it; anyone can skip it (the button in the corner), and nobody sees it twice.
//
// Ko Ko, 10 December 2026: "The opening goal is just to help new players get into the game easier." So: one line at
// a time, the key to press shown on it, never a wall of text, and nothing that can be failed.
import * as O from '../sim/opening.js';

const dist = (ax, az, bx, bz) => Math.hypot(ax - bx, az - bz);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

/** The cold open: four paintings and a line each (faceless: whose wish it was, and who ran, the story tells later). */
export const COLD = [
  { art: 'land_asterfell', line: 'This was Votum, where anything wanted hard enough came true.' },
  { art: 'land_sanctum', line: 'One night a star fell on the mountain, and someone made a wish on it.', star: true },
  { art: 'dark_husks_hr', line: 'By morning nothing on the mountain could die. Whatever falls there gets back up.' },
  // (1.74.27) Ko Ko: "the opening scene that talked about someoen coming down the mountain but telling no one was weak and
  // confusing": the place, plainly, and no riddle
  { art: 'land_haven_frost_hr', line: 'Below it, the village of Haven carried on as best it could.' },
  // (1.79.1) Ko Ko: "Nineteen years later in the opening scene seems random": a number nothing before it explains.
  // (1.79.2) Ko Ko: the next try "lacks mystery to arouse player's curiosity".
  // (1.81.2) ...and the city waiting for your name was "weird city i am not too familiar with": "just keep it simple
  // like uncovering the mystery of this world or finding where the world has gone"
  { line: 'Nobody remembers where the rest of the world went. Someone has to find out.', end: true },
];
const SLIDE = 5.6; // seconds a painting stays (a click or Space goes on sooner)
const WHO = {
  bram: { name: 'Bram', face: 'portraits/bram.webp' }, wren: { name: 'Elder Wren', face: 'portraits/wren.webp' },
  bastian: { name: 'Bastian', face: 'portraits/bastian.webp' }, gw_hobb: { name: 'Hobb', face: 'portraits/gw_hobb.webp' },
  odile: { name: 'Sister Odile', face: 'portraits/odile.webp' }, registrar: { name: 'Ines', face: 'portraits/registrar.webp' },
};

/**
 * (2.32.0) What each class's teacher says, step by step. Ko Ko, 24 December 2026: "please make sure that the npcs sound
 * exactly like their character profile, for example: if a blacksmith is teaching you combat, he should not say that u
 * are better than he was (he's not even a fighter)", and "the common AI dialogs can be easily detected by humans and
 * take away immersion". Two rules for every line here:
 *   1. Nobody speaks outside their trade. Bastian has stood a gate for twenty years, so he can teach a parry. Hobb
 *      fishes: he cannot shoot and says so, and what he knows is waiting for the moment. Odile mends what has been
 *      hit: she knows what a shoulder does before the arm comes down. Ines keeps records: she knows when, not how.
 *   2. No tidy sayings and no praise that was not earned. People say the thing and stop.
 * The lessons, and the hints under them, are the same for everyone; only who is there and what they say differ.
 * `bram` is kept for a hero still standing in Bram's Yard (the opening every class had before this).
 */
// (2.50.0) Ko Ko: "tutorial is too boring. sister odile has too much text and boring dialog without personality". Every line here is one breath long and in its
// own person's humour (they are mostly worried about the fence, the beds, the paperwork), and the lessons end in a real fight (STEPS below).
const LINES = {
  bram: {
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
  bastian: {
    gift: 'Bram sent this up. Yours was more nick than edge.',
    parry: 'Drill golem. Goes pale, then it swings. Turn it. Don\'t back off.',
    dodge: 'Good. Now when the ground goes red, nothing clever. Move.',
    red: ["That's the one you don't block.", 'Watch the ground, not the golem.', "I've a form to fill in if you break something. Move."],
    doneHit: "That'll do. Walk it off.",
    doneClean: 'Hm. The last lot were at it till Thursday.',
    husk: "Husk on the fence! I've got the gate. That one's yours!",
    pack: 'Up again. They always get up. Three, now.',
    big: "That's not a Husk. That's a wall with arms!",
    light: "What's your light doing? ...No. What's it DOING?",
    after: "I've to write down what happened. ...What happened?",
    gate: "Wren wants you. Through the gate. I'll be here. With no fence.",
  },
  gw_hobb: {
    gift: "Finished it last night. It shoots. Don't look at the shed door.",
    parry: "Golem's like a pike. Goes pale, waits, bites. Turn it when it's pale.",
    dodge: 'Lovely. Now if the ground goes red, be somewhere else.',
    red: ['Off the red!', 'Same red as last time!', 'Go when it colours. Not after your tea.'],
    doneHit: "There. Took me longer, and I was sat down.",
    doneClean: 'Never touched you. It got me twice, and I was in the boat.',
    husk: "That's my fence! I've a net and a sandwich. You'll have to!",
    pack: "It's got up. They do that. It's... oh, it's fetched two more.",
    big: "It can't fit through there. ...It's fitted through there!",
    light: 'Here. Is your light meant to do that?',
    after: "...I've dropped my sandwich.",
    gate: "Go on in, Wren's after you. I'm going to look for my sandwich.",
  },
  odile: {
    gift: "Root knives. They've done carrots, nettles and one burglar.",
    parry: "Bram's golem. Hits anything taller than my beans. Goes pale first, so turn it.",
    dodge: "Good. Now it'll stamp. Ground goes red, you're elsewhere.",
    red: ['That was red, love.', 'Still red.', "I've the one splint, and I'm fond of it."],
    doneHit: "Comfrey on that. Not the good comfrey.",
    doneClean: "Not a mark. That's my morning free, then.",
    husk: "Who's in my thyme? ...That's a Husk! Get it out of my thyme!",
    pack: "Up again. They do that. And now there's three of them in the thyme.",
    big: "Oh, you're joking. My FENCE!",
    light: "Love? Your little light's gone ever so bright.",
    after: "...I'll put the kettle on.",
    gate: "Wren wants you, through the gate. Keep to the path. What's left of it.",
  },
  registrar: {
    gift: 'This was filed under "hums". Please take it away.',
    parry: 'The golem goes pale, waits, and swings. I have timed it. Turn it on the pale.',
    dodge: 'Noted. It also stamps. The ground goes red first. Do not be there.',
    red: ['That was the red one.', 'That was also the red one.', 'I am running out of ink for this.'],
    doneHit: 'There. I have written down only the last attempt.',
    doneClean: 'Untouched. I had the bandages out. I will put them back.',
    husk: 'There is a Husk in the yard. It does not have an appointment.',
    pack: 'It is standing up again. They do. There are now three, and none has signed in.',
    big: 'That one will not fit in the column.',
    light: 'Your light is brighter than it was. Considerably.',
    after: 'I do not have a heading for that.',
    gate: 'Elder Wren has sent for you twice. Through the gate, please.',
  },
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
    <div class="op-cold hidden"><div class="op-paint"></div><div class="op-paint op-next"></div><i class="op-star"></i><p class="op-line"></p><button type="button" class="op-cold-skip">Skip <kbd>Esc</kbd></button></div>
    <div class="op-say hidden"><img alt="" draggable="false"><div><b></b><span></span></div></div>
    <div class="op-tip hidden"><span class="op-n"></span><span class="op-do"></span></div>
    <form class="op-name hidden"><p>It has followed you about since you were small, and it has never done that before. You never even gave it a name.</p><label>What do you call it?<input maxlength="16" placeholder="Wishkin" autocomplete="off" spellcheck="false"></label><button type="submit" class="primary">Name it</button></form>
    <button type="button" class="op-skip hidden">Skip the opening</button>
    <p class="op-note hidden">This first part is played on your own. Past the gate is Haven, where you meet everyone else playing.</p>`;
  document.body.appendChild(root);
  const $ = (s) => root.querySelector(s);
  const cold = $('.op-cold'), say = $('.op-say'), tip = $('.op-tip'), nameBox = $('.op-name'), skipBtn = $('.op-skip'), note = $('.op-note');

  let active = false, step = -1, t = 0, d = {}, coldAt = -1, coldT = 0, sayT = 0;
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
    enter(w) { const F = O.openingSpots(w).forge; env.setLead({ x: F[0] - 1.6, z: F[1] + 1.2 }); hint('<b>Right-click</b> the ground to walk. Follow your little light.'); },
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
    enter(w) { const g = O.openingSpar(w, 'parry'); env.setLead({ x: g.x - 2.2, z: g.z }); d.miss = 0; d.met = false; speak(who(), T().parry, 9); hint(`Walk up to the golem (follow the light). When it flashes <b>white</b> (a <b class="op-gold">pale gold</b> attack), press ${k(env.keys().parry)}.`); },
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
  const paints = [cold.querySelector('.op-paint'), cold.querySelector('.op-next')];
  function slide(i) {
    coldAt = i; coldT = 0;
    if (i >= COLD.length) { show(cold, false); go(0); return; }
    const S = COLD[i], front = paints[i % 2], back = paints[(i + 1) % 2];
    front.style.backgroundImage = S.art ? `url(art/${S.art}.webp)` : 'none';
    front.classList.remove('on'); void front.offsetWidth; front.classList.add('on');
    back.classList.remove('on');
    cold.classList.toggle('op-end', !!S.end);
    cold.querySelector('.op-star').classList.toggle('fall', !!S.star);
    const line = cold.querySelector('.op-line');
    line.textContent = S.line; line.classList.remove('on'); void line.offsetWidth; line.classList.add('on');
  }
  const coldNext = () => { if (coldAt >= 0 && coldAt < COLD.length) slide(coldAt + 1); };
  cold.addEventListener('click', (e) => { if (!e.target.closest('.op-cold-skip')) coldNext(); });
  cold.querySelector('.op-cold-skip').addEventListener('click', () => slide(COLD.length));
  skipBtn.addEventListener('click', () => finish(true));
  window.addEventListener('keydown', (e) => {
    if (!active || coldAt < 0 || coldAt >= COLD.length) return;
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); slide(COLD.length); }
    else if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); coldNext(); }
  }, true);

  return {
    get active() { return active; },
    get step() { return active ? (coldAt >= 0 && coldAt < COLD.length ? 'cold' : STEPS[step] && STEPS[step].id) : null; },
    // (1.103.1) started from Play online: it says it is not online yet (Ko Ko took the opening for the server world:
    // "i realized i could join online without logging in to google account")
    start() { active = true; d = {}; step = -1; sayQ = []; sayT = 0; pend = false; show(skipBtn, true); show(note, !!env.online()); show(cold, true); slide(0); },
    /**
     * (1.103.1) Left before it was over (back to the title): everything of it comes off the screen and nothing is given
     * or marked as seen, so it starts again from the top next time. (It stayed up over the title, and Skip there went on
     * to the sign-in page with the wrong world behind it.)
     */
    cancel() {
      if (!active) return;
      active = false;
      for (const el of [cold, say, tip, nameBox, skipBtn, note]) show(el, false);
      sayQ = []; sayT = 0; pend = false; coldAt = -1;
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
      if (inCold) { if ((coldT += dt) > SLIDE) coldNext(); return; }
      const S = STEPS[step], w = env.world();
      if (S && w && S.tick && S.tick(w, dt)) go(step + 1);
    },
    /** Each of the world's events. */
    event(ev) {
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
