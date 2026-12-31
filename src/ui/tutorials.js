// (2.4) What each guided tutorial shows (ui/tutor.js plays them). Ko Ko, 15 Dec 2026: "Every system in the game should
// have a quest to guide players through", on screen, with what to click lit up. Each is started by the quest that
// brings its system (main.js teach), whoever gives that quest: Haven's people now, each subclass's own hometown's
// later, so nothing here names a person or a place.
//
// A step's target is found on screen when it is there (a window still to open: the card waits in the middle).
import { MOUNTS, mountOf } from '../sim/mounts.js'; // (2.103.0)
import { CONFIG } from '../config.js';
import { MOMENTS, LESSONS } from '../sim/combowork.js'; // (2.104.0)
import { SPECS } from '../sim/talents.js';
import { pingsMade } from './pings.js'; // (2.65.0)
import { STANCES, STANCE_IDS } from '../sim/kin.js';
import { MAX_PLUS, plusCap } from '../sim/items.js';
import { NPCS } from '../sim/story.js';
import { PAIRS } from '../sim/pairs.js';
import { slotKey } from './skillkeys.js';
import { weavesMade } from './woven.js'; // (2.68.0)
import { cancels } from './cancelbar.js'; // (2.72.0)

const kbd = (k) => `<kbd>${k}</kbd>`;
/** (2.6.3) Whether a window (or a part of one) is on screen now. */
const onScreen = (sel) => { const el = document.querySelector(sel); if (!el || el.closest('.hidden')) return false; const r = el.getBoundingClientRect(); return r.width > 2 && r.height > 2; };

/** (2.38.0) How many pieces of Kindled gear a hero wears. */
const SLOTS_LENT = (p) => Object.values(p.equipped || {}).filter((it) => it && it.kindled).length;

/** (2.68.0) What each path's own skill on the R key asks (sim/rkeys.js). */
const RKEY_TEACH = {
  'Whale Ride': '<b>Steer it over them.</b> Press again to leap off: it goes down on whatever is under it.',
  "Cat's Cradle": '<b>What is inside cannot leave.</b> Press again to pull the web shut on them.',
  Faultline: '<b>The crack runs on ahead of you.</b> Press again when it is where you want to be, and you burst out of the ground there.',
  'Chain Axe': '<b>Throw it into them,</b> and let it grind. Press again: its chain hauls you there, through everything between.',
  'Twin Fangs': '<b>They cross where you aim.</b> So do the blades of every shadow standing: leave a few first.',
  'Four Winds': '<b>Press it again, up to four times.</b> Nothing can touch you on the way, and the fourth throws them all up.',
  Updraft: '<b>Send your Q through it.</b> Whatever is in it goes up again. Stand in it and you are quicker, and harder to hurt.',
  'Homeward Arrow': '<b>Be where it lands and you catch it.</b> It is ready again, and harder: three catches, and the fourth is the great one.',
  'Briar Wall': '<b>Grow it across their way.</b> It holds and tears them. Press again and it closes on everything near.',
  'Seed Pod': '<b>Your spirits shoot it full.</b> The more of them near, the faster it swells. It bursts when it is full, or when you press again.',
  Ricochet: '<b>Three presses.</b> One arrow, two at once, then one that glances seven times, harder each time.',
  'Flash Freeze': '<b>Freeze them, then send them.</b> Press again and the stone and every frozen enemy slide where you point.',
  'Ley Well': '<b>Throw your bolts near it.</b> They bend into it and burst twice. Press again to shut it: harder for each it drank.',
  Firebrand: '<b>The third press goes through everything.</b> Two throws to set them burning, then line them up for the comet.',
  'Fire Whirl': '<b>It goes where you point.</b> Hit what is inside it with your other skills and it grows. Press again to burst it.',
  'Fire Torrent': '<b>Walk while it burns; it follows your cursor.</b> Press again to throw yourself back out of trouble.',
  'Flintlock Shot': '<b>Two presses leave casks, the third sets them off.</b> The blunderbuss lights every cask it reaches.',
  'Powder Line': '<b>Pour it, then light it.</b> Shoot somebody standing on it, or press again. It sets off casks beside it.',
  'Deck Gun': '<b>It fires where you aim.</b> It fires as you set it down; press again for the second and the third, which is the great one.',
  'Coin Toss': '<b>Shoot the coin.</b> Your next Q rings off it to everybody within 9 m. Save the third Q for it.',
  Pirouette: '<b>Spin, and keep moving.</b> Your shadows spin where they stand.',
  'Black Needle': '<b>They stay in.</b> Up close all three find one enemy. Press again to tear them all out: everybody is Exposed.',
  Hush: '<b>Throw the dark over them.</b> In it they are Exposed, and blows find you less.',
  'Sylvan Sentinel': '<b>It shoots when you finish.</b> With every third Q of yours, each Sentinel looses a thorn as long as a spear. Two stand at once.',
  Snapjaw: '<b>It shuts on whoever stands there.</b> Press again to throw them where you point, into the others.',
  'Hanging Cut': '<b>The cut stays in the air.</b> Dash through it with Q or E and it falls again. Go across it for the most.',
  'Moon on Water': '<b>Press it just before an attack hits you.</b> You dodge it, blink behind the attacker and cut.',
  'Red Comet': '<b>Come down on a crowd.</b> Then press again: the crater goes up under them.',
  Rend: '<b>Out, and back.</b> Press again and the claws are torn back: what they caught comes to you.',
  'Shield Ride': '<b>You steer with the mouse.</b> Ram what you like, then press again to kick the shield on through the rest.',
  'One Breath': '<b>A ring closes on you.</b> Press again just as it meets the mark at your feet, and the cut is twice as hard.',
  Flush: '<b>Your dragon throws them up.</b> Press again while they are in the air and shoot them all.',
  Dragonline: '<b>Everything the arrow hits is on the chain.</b> Press again and your dragon hauls them to where you point.',
  Dragonback: '<b>Steer with the mouse.</b> Nothing can touch you up there. Press again to dive.',
  Windfall: '<b>Everything along the way is swept into one heap.</b> Press again and the wind takes you there too.',
  'Wake the Elder': '<b>It fights whoever is near.</b> Press again and it charges where you point, carrying them in its jaws.',
  'Whirl of Blades': '<b>Round once, then again somewhere else.</b> Press again and you are behind the enemy you point at.',
  'Curtain Call': '<b>Your shadows go with you.</b> Each cuts in from where it stands, so set them out first.',
  Skate: '<b>Skate a ring round them.</b> What is inside it freezes. Press again and your whole track shatters.',
  Starfall: '<b>Land your skills, and stars gather round you.</b> At five, throw them: the last one is a great one.',
};

import { SIGIL_DAILY, DEPTH_RES, caelumNeed } from '../sim/sigils.js'; import { CAELUM } from '../sim/endgame.js'; // (2.78.0)
/** (2.104.0) One of the other paths' combinations: how its keys light up, then one pressed. */
function comboLesson(spec, name, also) {
  const src = MOMENTS[spec].src;
  return { cls: SPECS[spec].cls, spec, name, about: 'What lights up your other skills, and what they turn into.', where: 'the skill bar', soft: true,
    steps: ({ world }) => { const p = () => world().player, n = p().combos || 0; return [
      { target: '.slot[data-slot="q"]', title: name, text: `<b>Press Q three times, and your other keys light up.</b>${also ? ` ${also}` : ''} They stay lit until you press one, and it comes out as something stronger, with nothing to aim.`, do: 'Q, Q, Q, then a glowing key', until: () => (p().combos || 0) > n },
      { target: `.slot[data-slot="${src}"]`, title: 'And again', text: src === 'e' ? '<b>Your next roll comes 2 seconds sooner.</b> So roll, strike, and roll on.' : '<b>Q is ready again at once.</b> Hover a lit key to see what it turns into.', next: true },
    ]; } };
}
export const TUTORIALS = {
  /** (2.15.2) The brush: played the first time you step into it. Ko Ko: "a brush tutorial". */
  brush: {
    name: 'Hidewish',
    about: 'Thickets with pale flowers. Stand in one and whatever was after you forgets why.',
    steps: () => [
      { title: 'Hidewish', text: '<b>This is hidewish, and nothing can find you in it.</b> It grows where somebody once wished hard not to be found. Whoever is after you forgets what they were looking for.', next: true },
      { title: 'They will look for you', text: '<b>They search where they saw you last, then wander home.</b> The ring on the ground is how far it hides you.', next: true },
      { title: 'Strike from it', text: '<b>Your first blow from inside is free.</b> It gives you away for a moment: the eye over you opens. A boss has too much wish in it to forget.', next: true },
    ],
  },
  /** (2.47.0) What some monsters leave behind (sim/lastbreath.js): played when Mabry Reed's quest is taken. */
  lastbreath: {
    name: 'Last breaths',
    about: 'Some monsters burst, spark, gather others or lend you speed as they fall.',
    steps: () => [
      { title: 'It bursts', text: '<b>A Spitter bursts a moment after it falls</b>, and takes half the health of ordinary monsters near it. One burst can set off the next. It never hurts you.', next: true },
      { title: 'Others do more', text: `<b>Sparks, a pull, speed, a little health.</b> A monster's page in Ex Voto (${kbd('B')}) says what it leaves.`, next: true },
    ],
  },
  /** (2.16.0) Bossing 2.0 (sim/bossing.js): played after the first boss that falls under it (its result on screen). */
  bossing: {
    name: 'Boss fights',
    about: 'Lives, the Break, signature mechanics, the second phase and the result.',
    steps: () => [
      { title: 'How that went', text: '<b>Your time, your best, and a grade.</b> The grade is for how cleanly you fought: falls and heavy blows count, your gear does not.', target: '#boss-result', next: true },
      { title: 'Five lives', text: '<b>You have five lives in a boss\'s room.</b> Fall, and you are up again by the door. The boss keeps the damage it took.', next: true },
      { title: 'The Break', text: '<b>Fill the bar under its health and it goes down</b> for a few seconds, taking 30% more. Hits fill it, and a parry fills it fastest. Save your best skills for that.', next: true },
      { title: 'Its signature', text: '<b>Twice a fight, each boss does its own thing.</b> The bar under its name says what to do about it.', next: true },
    ],
  },
  /** (2.16.0) The Echo Gauntlet (sim/gauntlet.js): played the first time its panel opens at the Echo Ring. */
  gauntlet: {
    name: 'The Echo Gauntlet',
    about: 'Six bosses a week, the same for everyone, one after another; a boon between floors; a board by subclass.',
    steps: () => [
      { title: "This week's six", text: '<b>Six bosses, the same for everyone, until Monday.</b> They stand at the ten your level is in: at 67, level 60.', target: '.g-floors', next: true },
      { title: 'The modifiers', text: '<b>Two rules on every floor this week.</b> Plan for them.', target: '.g-mods', next: true },
      { title: 'Boons and lives', text: '<b>One boon of three after each floor</b>, for this run only. Five lives and thirty minutes for all six.', next: true },
      { title: 'Deeper', text: '<b>Clear all six and the next depth opens</b>: tougher bosses, more shards. The board ranks the deepest first.', next: true }, // (2.16.2) Echo Depth
    ],
  },
  /** (2.18.0) Other players: played the first time you open another player's card on a server world. */
  neighbours: {
    name: 'Other players',
    about: 'Haven is shared. Click a player for their card: wave, party, inspect, and Mute or Report if you need them.',
    steps: () => [
      { title: 'Other players', text: '<b>Haven is shared.</b> Click any player for their card: wave, invite them, or look at their gear.', target: '#hero-card', next: true },
      { title: 'Mute and Report', text: '<b>Mute</b> hides what they say, for you only. <b>Report</b> tells the owner about abuse, spam, cheating or an offensive name.', target: '#hero-card', next: true },
    ],
  },
  /** (2.20.0) the World Boss (sim/worldboss.js): at the Echo Ring, once the Gauntlet's own lesson has been seen. */
  worldboss: {
    name: 'The World Boss',
    about: 'One boss a week that every player wears down together. Three strikes a day; every bar you break is 100 points.',
    steps: () => [
      { title: 'The World Boss', text: '<b>One boss a week, for the whole world to wear down.</b> Every point anyone makes goes into this bar.', target: '#wb-panel .wb-bar', next: true },
      { title: 'A strike', text: '<b>Two and a half minutes to hit it as hard as you can.</b> Every bar you break is 100 points, at any level. Three strikes a day count.', target: '#wb-strike', next: true },
      { title: 'Chests', text: '<b>Your week\'s points open three chests.</b> A fourth opens for everyone who helped, once the boss is felled.', target: '#wb-panel .wb-tiers', next: true },
    ],
  },
  /** (2.20.0) the Rankings (ui/rankings.js): played the first time the window opens. */
  rankings: {
    name: 'Rankings',
    about: 'Every hero on the server world, by level or by Combat Power. Inspect anyone who is online.',
    steps: () => [
      { title: 'Rankings', text: '<b>Every hero on the server world, best first.</b> Rank them by power, by highest floor, by boss or by level, or pick one class.', target: '#rank-panel', next: true },
      { title: 'Find yourself, inspect others', text: '<b>Show me</b> jumps to your own place. A hero who is online has an <b>Inspect</b> button.', target: '#rank-panel', next: true },
    ],
  },
  /** (2.38.0) The Ember Road (sim/emberroad.js): a Burning hero's first stop and first chest, by hand (it was: Kindled gear, told). */
  kindled: {
    name: 'The Ember Road',
    about: 'A Burning hero climbs by the Ember Road: twelve stops of lent gear, draughts of EXP, and a weapon to keep.',
    steps: ({ world }) => {
      const p = () => world().player, got = () => ((p().ember && p().ember.got) || []).length, start = got(), open = () => onScreen('.er-card');
      return [
        { target: '#ember-btn', title: 'You are Burning', text: '<b>Each level you earn brings two more.</b> There is a road of gifts to go with it.', do: 'Click the ember', click: true, until: open },
        { target: '.er-claim', title: 'Your first stop', text: '<b>Stops light up at the levels they show.</b> This one is ready.', do: 'Claim it', click: true, until: () => got() > start || !open() },
        { target: '.er-held [data-open]', title: 'Open the chest', text: '<b>Gifts wait here</b>, and in the Use tab of your bag.', do: 'Open the chest', click: true, until: () => SLOTS_LENT(p()) > 0 || !open() },
        { title: 'Lent, not yours', text: '<b>Kindled gear grows with you until level 150</b>, then it fades. It cannot be enhanced or traded. By then your own finds take over.', next: true },
      ];
    },
  },
  /** (2.15.5) The Q lunge (sim/lunge.js): played the first time a melee hero's Q lunges in. */
  /** (2.63.0) X and C (sim/enlight.js GUARD, BIND): once X is learnt. */
  // (2.77.3) Ko Ko, 28 December 2026: "please seperate the 2 skills within 2 different tutorials": it was one lesson for both keys (guard)
  safekey: {
    name: 'Nothing can touch you',
    about: 'The first skill of your 4th Job. For a few seconds nothing can touch you.',
    soft: true,
    was: 'guard', // seen already as part of the old one: not again
    steps: () => [
      { target: () => [...document.querySelectorAll('.enl-skill[data-slot="en1"]')].find((e) => e.offsetParent), title: `${(slotKey('en1') || 'x').toUpperCase()} keeps you safe`, text: '<b>For a few seconds nothing can touch you</b>, and everything near you is struck. Keep it for the blow you can\'t get out of.', next: true },
    ],
  },
  holdkey: {
    name: 'Hold a boss still',
    about: 'The second skill of your 4th Job. A boss it strikes stops where it is.',
    soft: true,
    was: 'guard',
    steps: () => [
      { target: () => [...document.querySelectorAll('.enl-skill[data-slot="en2"]')].find((e) => e.offsetParent), title: `${(slotKey('en2') || 'c').toUpperCase()} holds a boss`, text: '<b>A boss struck by this stops where it is.</b> It can\'t be held again for a while: the chain by its health counts down.', next: true },
    ],
  },
  /** (2.67.0) The storage (sim/altgear.js): the first quiet moment in town after a piece for another character has gone there. */
  storage: {
    name: 'Storage',
    about: 'Gear for your other characters. What you find for them goes there by itself, and any of them can take it out in a town.',
    soft: true,
    steps: () => [
      { title: 'Something for another character', text: '<b>Some finds suit another class.</b> They come on top of your own and go straight to Storage.', target: '#btn-gear', do: 'Open the Inventory', click: true, until: () => onScreen('#inventory') },
      { title: 'Storage', text: '<b>Forty slots that all your characters share.</b> New ones level faster with good gear waiting.', target: '#tab-forge', do: 'Click Storage', click: true, until: () => onScreen('#forge') },
      { title: 'In and out', text: '<b>Click a piece to move it in or out.</b> Every town has a storage keeper: talk to one and this opens straight away.', target: '#forge', next: true },
    ],
  },
  /** (2.65.0) Pings (sim/pings.js): the first quiet moment with someone from your party beside you. */
  pings: {
    name: 'Pings',
    about: 'Point something out to your party without typing. Alt + click, or the wheel button.',
    soft: true,
    steps: () => {
      const n = pingsMade.n, w = pingsMade.wheel;
      return [
        { title: 'Point it out', text: '<b>Your party sees what you ping</b>: a foe, one of you, or a spot on the ground. In a boss\'s room everyone there does.', do: 'Alt + click the ground', until: () => pingsMade.n > n },
        { title: 'Say more', text: '<b>Hold the click and the wheel opens.</b> Move to one and let go: <b>Burst now</b> counts three for everyone, so you all strike at once.', do: 'Hold Alt + click, then pick one', until: () => pingsMade.wheel > w },
      ];
    },
  },
  lunge: {
    name: 'Q lunges in',
    about: 'A melee Q pressed at an enemy a few metres out of reach lunges you in, and the Q goes off where you land.',
    steps: () => [
      { title: 'You lunged', text: '<b>Press Q at an enemy just out of reach and you lunge in.</b> It works to about 4 m past your Q\'s reach, never through walls.', next: true },
    ],
  },
  /** (2.15.2) Skill pairs (sim/pairs.js): played the first time a pair's first skill marks an enemy. */
  pairs: {
    name: 'Skill pairs',
    about: 'Each subclass has two skills that work together: one marks, the other does something new to what is marked.',
    steps: ({ world }) => {
      const w = world && world(), P = w && PAIRS[w.player.spec];
      const key = (slot) => (w && w.kit[slot] ? `${w.kit[slot].name} (${kbd(slotKey(slot) || slot.toUpperCase())})` : slot);
      return P ? [
        { title: `${P.mark}`, text: `${key(P.from[0])} just marked an enemy: the ring round it in your colour lasts 6 seconds.`, next: true },
        { title: P.name, text: `Hit a marked enemy with ${key(P.to[0])}: ${P.text}`, next: true },
      ] : [{ title: 'Skill pairs', text: '<b>Two of your skills work together.</b> A ring round an enemy means it is marked for the second.', next: true }];
    },
  },
  /** (2.15.2) The kill streak and its EXP orbs: played the first time an orb falls. */
  combo: {
    name: 'Combo and EXP orbs',
    about: 'Keep killing without a long pause and every 50th kill drops an EXP orb.',
    steps: () => [
      { target: '#combo-count', title: 'Your combo', text: '<b>Kill again within 10 seconds and it goes on.</b> The bar fills toward the next 50.', next: true },
      { title: 'EXP orbs', text: '<b>Every 50th kill drops an EXP orb.</b> The longer the combo, the more it is worth. Walk over it within 25 seconds.', next: true },
    ],
  },
  /** (2.15.0) Drink for me: off by default; the first time health runs low, this offers it. Ko Ko: "drink for me can be off by default, with a tutorial to on". */
  mount: { // (2.103.0) sim/mounts.js: once the first one is theirs
    name: 'Riding',
    about: 'Y gets you on your mount and off it, E is a gallop, and Go calls it by itself.',
    soft: true,
    steps: ({ world }) => [
      { title: 'Somebody to ride', text: () => `<b>${MOUNTS[mountOf(world().player)] ? MOUNTS[mountOf(world().player)].name : 'Your mount'} comes when you call.</b> He runs over and you climb on.`, do: 'Press Y', until: () => { const p = world().player; return !!(p.mnt && p.mnt.s === 'on'); } },
      { title: 'Faster', text: `<b>You cover ground much faster up here.</b> E is a gallop, and it comes back every few seconds.`, do: 'Press E while you ride', until: () => { const p = world().player; return !p.mnt || p.mnt.gal > world().time; } },
      { title: 'When there is a fight', text: `<b>Just attack.</b> You jump off and the blow lands straight away. Y climbs off quietly. On long walks <b>Go</b> calls him for you.`, next: true },
    ],
  },
  autopot: {
    name: 'Drink for me',
    about: 'Potions that drink themselves when health or mana runs low.',
    steps: ({ settings }) => [
      { target: () => document.querySelector('#skillbar .potion:not(.mana), .slot.potion:not(.mana)'), title: 'Your potions', text: `<b>Your health was low.</b> ${kbd('1')} drinks for health, ${kbd('2')} for mana.`, next: true },
      { target: () => document.querySelector('#skillbar .potion:not(.mana), .slot.potion:not(.mana)'), title: 'Drink for me', text: () => (settings && settings().autoPot ? 'On. The top of the Use tab in your Inventory turns it off again, and sets how low you go first.' : 'Turn on <b>Drink for me</b> and a potion is drunk for you when health or mana runs low. The top of the Use tab in your Inventory sets how low.<div class="tu-act"><button type="button" class="primary" data-autopot="on">Turn it on</button><button type="button" data-autopot="off">Not now</button></div>'), until: () => !!(settings && settings().autoPotAsked) },
    ],
  },
  cubes: {
    about: 'Prisms give gear Bonus Lines: three extra stats you can roll again.',
    where: 'Inventory → Bonus Lines', // (2.6.3) a window's tour: it plays when that window is next opened
    name: 'Prisms and Bonus Lines',
    steps: () => [
      { target: '#potentials .pt-cubes', title: 'Choose a prism', text: '<b>A prism rolls a piece\'s Bonus Lines</b>: three extra stats. Each prism shows the best grade it can reach.', next: true, quitIf: () => !onScreen('#potentials') },
      { target: '#potentials .pt-rows', title: 'Choose a piece', text: '<b>Rare gear or better can have Bonus Lines.</b> Each roll uses a prism and changes the lines.', next: true, quitIf: () => !onScreen('#potentials') },
      { target: '#potentials .pt-have', title: 'Keep a line', text: '<b>A Starseal keeps one line</b> through the next roll. You can leave without rolling.', next: true, quitIf: () => !onScreen('#potentials') },
    ],
  },
  flames: {
    about: 'Flames: the coloured bonus stats on gear, and how to roll them.',
    where: "Inventory → a piece's flames", // (2.6.3) a window's tour: it plays when that window is next opened
    name: 'Flames',
    steps: () => [
      { target: '#inventory .fl-panel .fl-lines', title: 'Bonus stats', text: '<b>Flames are this piece\'s coloured bonus stats.</b> Better flames are what the stars on it count.', next: true, quitIf: () => !onScreen('#inventory .fl-panel') },
      { target: '#inventory .fl-panel .fl-btns', title: 'Roll together', text: '<b>One roll changes them all.</b> Recasting Sand does it; Starfire does it better. You can leave without rolling.', next: true, quitIf: () => !onScreen('#inventory .fl-panel') },
    ],
  },
  links: {
    about: 'Shared Skills lent by your other heroes.',
    where: 'Skills (L) → Shared Skills', // (2.6.3) a window's tour: it plays when that window is next opened
    name: 'Shared Skills',
    steps: () => [
      { target: '#links-pop .ln-slots', title: 'Links from other heroes', text: '<b>Your other heroes lend you a skill each</b>, once they are high enough. These are the slots you have.', next: true, quitIf: () => !onScreen('#links-pop') },
      { target: '#links-pop .ln-rows', title: 'Choose links', text: '<b>Link</b> puts one in a slot, <b>Remove</b> takes it out. The rest say what level opens them.', next: true, quitIf: () => !onScreen('#links-pop') },
    ],
  },
  sigils: {
    about: 'Sigils: Resonance for the Depths and Caelum.',
    where: 'Skills (L) → Stats → Sigils', // (2.6.3) a window's tour: it plays when that window is next opened
    name: 'Sigils',
    steps: () => [
      { target: '#ap-panel .sg-win .st-top', title: 'Resonance', text: '<b>The Depths and Caelum ask for Resonance.</b> Sigils give it, and a little of your main stat.', next: true, quitIf: () => !onScreen('#ap-panel .sg-win') },
      { target: '#ap-panel .sg-rows', title: 'Grow a sigil', text: '<b>Each has a mission a day, in its own area.</b> Today\'s progress is on its row.', next: true, quitIf: () => !onScreen('#ap-panel .sg-win') },
    ],
  },
  hyper: {
    about: 'Summit Stats, from level 101.',
    where: 'Skills (L) → Stats → Summit Stats', // (2.6.3) a window's tour: it plays when that window is next opened
    name: 'Summit Stats',
    steps: () => [
      { target: '#hyper-pop .hy-pts', title: 'Your points', text: '<b>Every level past 100 gives Summit Stat points.</b> These are yours to spend.', next: true, quitIf: () => !onScreen('#hyper-pop') },
      { target: '#hyper-pop .hy-rows', title: 'Choose a stat', text: '<b>Each level of a stat costs more than the last.</b> The price is on its row.', next: true, quitIf: () => !onScreen('#hyper-pop') },
      { target: '#hyper-pop .hy-foot', title: 'Change your choices', text: '<b>Reset gives every point back.</b> The button shows what it costs.', next: true, quitIf: () => !onScreen('#hyper-pop') },
    ],
  },
  /** The blacksmith (the anvil): taught by the smith's first quest. */
  anvil: {
    about: 'The anvil: +1 at a time on the gear you wear.',
    name: 'The anvil',
    steps: ({ world }) => {
      const p = () => world().player;
      // (2.78.1) the weapon, or, that at its limit, the first piece that is not: it said "Press Upgrade" where there was no such button
      const open = (s) => { const it = p().equipped[s]; return !!it && (it.plus || 0) < plusCap(it); }, on = ['weapon', 'helm', 'chest', 'boots', 'ring'].find(open) || null;
      const w0 = on && p().equipped[on], plus0 = (w0 && w0.plus) || 0, word = { weapon: 'weapon', helm: 'helm', chest: 'armor', boots: 'pair of boots', ring: 'ring' }[on];
      return [
        // (2.5.2) the anvil is its own window now (its own station by the forge, or Bram's "Use the anvil")
        { target: () => document.querySelector('#talk [data-open-anvil]') || document.querySelector('#anvil .av-card'), title: 'The anvil', text: '<b>Each pass adds +1 to a piece you wear</b>, and every +1 makes all its stats stronger.', do: 'Open the anvil', click: true, until: () => !!document.querySelector('#anvil:not(.hidden) .av-card'), lost: { target: () => document.querySelector('#talk [data-open-anvil]'), text: 'The anvil stands by the forge in Haven (the guide line leads there): <b>right-click</b> it, or talk to the smith and press <b>Use the anvil</b>.' } },
        ...(!on ? [{ target: () => document.querySelector('#anvil .av-list'), title: 'All at their limit', text: '<b>Everything you wear is as strong as it goes.</b> Higher-level gear goes further, and starts here again.', next: true }] : [{ before: () => { const b = document.querySelector(`#anvil [data-sel="${on}"]:not(.on)`); if (b) b.click(); }, target: () => document.querySelector(`#anvil [data-up="${on}"]`) || document.querySelector('#anvil .av-go'), title: 'Your first pass', text: `<b>Your ${word} is on it.</b> The quest gave you the scrap and gold for this one.`, do: 'Press Upgrade', click: true, until: () => { const w = p().equipped[on]; return !!w && (w.plus || 0) > plus0; }, lost: { target: () => document.querySelector('#talk [data-open-anvil]'), text: 'The anvil stands by the forge in Haven (the guide line leads there): <b>right-click</b> it, or talk to the smith and press <b>Use the anvil</b>.' } }]),
        { target: () => document.querySelector('#anvil [data-cap]') || document.querySelector('#anvil .av-pips'), title: 'How far it can go', text: `<b>Every piece has a limit</b>: the row of marks. Higher-level gear goes further, up to +${MAX_PLUS}, and a boss's goes further than a monster's.`, next: true },
        { target: () => document.querySelector('#anvil .av-card'), title: 'Scrap and gold', text: '<b>Each pass costs more than the last.</b> Scrap comes from gear you do not need. Past +10 a pass can fail, and even break the piece: the odds are shown first.', next: true },
        // (2.24.1) the amber arrow: a new level's piece starts at +0, and that is the one to work on
        { target: () => document.querySelector('#anvil .av-card'), title: 'A new level of gear starts at +0', text: '<b>A new piece can look weaker only because it is +0.</b> An <b style="color:var(--gold)">amber arrow</b> in your bag marks one that will be better: wear it, then work it here.', next: true },
      ];
    },
  },
  /** The Wishkin's stances: taught when the Wishkin first comes to you. */
  kin: {
    about: 'Your Wishkin and its stances.',
    name: 'Your Wishkin',
    steps: ({ world, keys }) => {
      const p = () => world().player;
      const start = (p().kin && p().kin.stance) || null; // (null: resting)
      const list = STANCE_IDS.map((id) => `<li><b style="color:${STANCES[id].css}">${STANCES[id].name}</b>: ${{ heal: 'mends whoever is hurt most.', attack: 'strikes your target beside you.', guard: 'stands in front and draws them off you.' }[id] || STANCES[id].text}</li>`).join('');
      void keys;
      return [
        { target: '#kin-chip', title: 'Your Wishkin fights with you', text: `<b>It follows you, in one stance at a time.</b><ul class="tu-list">${list}</ul>`, next: true },
        { target: '#kin-chip', title: 'Change its stance', text: '<b>Resting, it does nothing.</b> Give it something to do.', do: `${kbd('U')} or click it`, click: true, until: () => ((p().kin && p().kin.stance) || null) !== start },
        { target: '#kin-chip', title: 'It grows with you', text: '<b>At levels 5, 10, 15 and 20 you choose what each stance learns.</b> That, and its gear, are in the Inventory, on the <b>Wishkin</b> tab.', next: true },
      ];
    },
  },
  /**
   * (15 Dec) Job advancement. Ko Ko: "job advancement is confusing, and not well explained or guided (should at least
   * guide the first time)". The first time one is waiting (a level-up to it, or the first talk with your instructor):
   * what it is, back to Haven if you are out, walked to your instructor, and what their window says.
   */
  jobadv: {
    about: 'Job advancement: where to go, and the trial.',
    name: 'Job advancement',
    steps: ({ world, send, talking, walkTalk }) => {
      const w = () => world(), p = () => w().player;
      const id = Object.keys(NPCS).find((k) => NPCS[k].masterCls === w().cls);
      const M = id && NPCS[id];
      const who = M ? `${M.name}, your ${M.role ? M.role.toLowerCase() : 'instructor'}` : 'your instructor';
      const atMaster = () => talking() === id;
      const inTown = () => w().map && w().map.id === 'town';
      // (2.6.3) the job's state when it began: a trial taken (or the job taken) while a step still waits moves it on, so
      // it never sends you back to the instructor for a trial you already have
      const jobKey = () => { const P = p(); return JSON.stringify([!!P.job1, P.spec || '', !!P.job2, !!P.job3, Object.keys(P.quests || {}).filter((q) => /^job\d_/.test(q)).map((q) => q + ':' + P.quests[q].s)]); };
      const k0 = jobKey();
      const moved = () => jobKey() !== k0;
      const started = Object.keys(p().quests || {}).some((q) => /^job\d?_/.test(q) && p().quests[q].s !== 'done' && !p().job1); // (2.74.0) the trial already taken when this began: that page is only read
      const steps = [
        // (16 Dec) Ko Ko: "the darkened part of the screen should not include the focus area": opened from the instructor's
        // window, the tracker sits under that window's own dark backdrop (no highlight can lift it), so the card stands alone
        { target: () => (talking() ? null : document.querySelector('#quest-track .qt-job, #quest-track')), title: 'A job advancement', text: `<b>New skills, a page of their own, and a stronger you.</b> ${who} gives it, in Haven, after a short trial.`, next: true },
      ];
      if (!atMaster()) {
        if (!inTown()) steps.push({ target: null, title: 'Back to Haven', text: `<b>It is given in Haven.</b> This guide waits for you there.`, do: `Follow the arrows to a portal, or ${kbd('M')} for the Waygate`, until: () => inTown() || moved() });
        // (2.12.2) Ko Ko: "auto pathing should also auto open dialog rather than left in the dark": the walk ends in the
        // conversation, as a right-click on them does
        steps.push({ target: null, title: `To ${M ? M.name : 'your instructor'}`, text: `<b>You walk to ${who}.</b> The conversation opens when you get there.`, until: () => atMaster() || moved(), before: () => {
          if (walkTalk && M) { walkTalk(id); return; }
          const o = M && (w().obstacles || []).find((x) => x.kind === 'npc' && x.id === id);
          if (!o) return;
          const me = p(), d = Math.hypot(me.x - o.x, me.z - o.z) || 1;
          send({ type: 'move', x: o.x + ((me.x - o.x) / d) * 1.6, z: o.z + ((me.z - o.z) / d) * 1.6 });
        } });
      }
      // (2.6.3) the card and its button lit together (the button sat in the dark), and the step ends when you press it:
      // then where the trial is (the tracker, and the arrows), or, the trial passed, what came with it
      const name = M ? M.name : 'your instructor';
      steps.push({ target: () => (document.querySelector('#talk .job-card') ? document.getElementById('talk-quests') : null), title: 'What it brings, and the trial', text: '<b>This card says what you get, and what the trial is.</b> Fail it and you can try again.', ...(started ? { next: true, stay: true } : { do: 'Press its button', until: () => jobKey() !== k0 }), lost: { target: null, text: `Talk to ${name} again: walk up and ${kbd('Right-click')} them.` } });
      steps.push({ target: () => (talking() ? null : document.querySelector('#quest-track')), title: 'Your next step', text: () => { const P = p(), q = Object.keys(P.quests || {}).find((x) => /^job\d_/.test(x) && P.quests[x].s === 'active'); return q ? `The trial is in your tracker, and the <b>glowing arrows</b> lead to it. When it is done, the arrows bring you back to ${name}.` : !P.job1 && !moved() ? `<b>The trial starts with the button on ${name}'s card.</b> Take it when you are ready. It waits for you.` /* (2.78.0) Next, pressed before the trial was taken: it said "Done" */ : `Done: your new skills are on your bar. Their levels are bought with skill points in the <b>Skills</b> window (${kbd('L')}), on its Skills page.`; }, next: true, stay: true });
      return steps;
    },
  },
  /**
   * (2.53.0) The Wishkeep. Started by Elder Wren's "A Fire on the Hill" (level 35) and played once the hero stands in the keep: its people, a first order (done
   * while you watch), the Hearth, a hero, and that the rest goes on without you.
   */
  /**
   * (2.77.4) Done, not read. Ko Ko, 28 December 2026: "tutorial for the wish keep is already too long, but we still did not let the player try to call the night", "I can't right click the hearth as the dialog is blocking
   * (should let players try right-clicking themselves first)", "I also don't want this tutorial to be completely skippable as it is quite important". `must`: it can be put off (Later), and waits; it is never thrown away.
   */
  keep: {
    about: 'The Wishkeep: orders, its heroes, and your first Night.',
    name: 'The Wishkeep',
    must: true,
    steps: ({ world, talking, walkTalk, leave, mode }) => {
      const k = () => world() && world().player && world().player.keep, at = (id) => talking() === id, q = (s) => document.querySelector(s);
      const home = () => !!(world() && world().map && world().map.id === 'wishkeep'), near = () => home() && Math.hypot(world().player.x, world().player.z) < 17, on = () => !!(world() && world().tide && world().tide.state === 'on');
      const orders = () => (k() ? k().crafts.glass.orders : []), called = () => !!(k() && (k().tides > 0 || k().nightMax > 0)) || on();
      const mira = { target: null, text: `Talk to <b>Mira</b> again to go on: ${kbd('Right-click')} her.` }, fire = { target: null, text: `Open the Hearth again to go on: ${kbd('Right-click')} it.` };
      const L = [
        { target: null, title: 'Your Wishkeep', text: '<b>This place is yours, for every hero on your account.</b> In about three minutes it will have made you something, and held its first Night.', next: true },
        { clear: true, target: null, title: 'A hidden way', text: '<b>The middle is a long walk from here.</b> Step into the ring of pale light beside the road, and you are there.', do: 'Walk into the light', skipIf: near, until: near },
        { clear: true, target: null, title: 'Mira, the lampwright', text: '<b>She works glass, and she takes orders.</b> You will find her by the Hearth.', do: `${kbd('Right-click')} Mira`, skipIf: () => !!(k() && k().ordered > 0 && !orders().length), until: () => at('maren'), help: () => walkTalk('maren') },
        { target: () => q('#talk [data-recipe="sand"]'), title: 'Leave an order', text: '<b>Orders take hours, and they go on while you are away.</b> They cost what the keep digs, grows and wins.', do: 'Order Recasting Sand', click: true, skipIf: () => !!(k() && k().ordered > 0), until: () => !!(k() && k().ordered > 0), lost: mira },
        { target: () => q('#talk .order-quick'), title: 'Or have it now', text: '<b>A Quick Glass finishes an order at once.</b> This one is on the house. Bosses drop more, and Crake in Haven trades them.', do: 'Press Finish now', click: true, skipIf: () => !orders().length || !!(k() && k().hurried), until: () => !orders().length || !!(k() && k().hurried), lost: mira },
        { target: () => q('#trade-collect'), title: 'Collect it', text: '<b>Every order teaches the trade.</b> Glasswork leads to Lucky Stars, Dull Prisms and Wishglass.', do: 'Press Collect', click: true, skipIf: () => !orders().length, until: () => !orders().length, lost: mira },
        { clear: true, target: null, title: 'The Hearth', text: '<b>Everything else is run from the fire in the middle.</b>', do: `${kbd('Right-click')} the Hearth`, before: () => { if (at('maren')) leave(); }, skipIf: called, until: () => at('keepaltar'), help: () => { leave(); walkTalk('keepaltar'); } },
        { target: () => (q('#talk [data-ht="heroes"][aria-pressed="true"]') && q('#talk [data-recruit="warrior"]')) || q('#talk [data-ht="heroes"]'), title: 'Heroes of its own', text: '<b>The keep has its own heroes, and they do its fighting.</b> One came with it. Two hold a wall.', do: 'Raise another, under Heroes', skipIf: () => called() || !!(k() && k().troops.length > 1), until: () => !!(k() && k().troops.length > 1), lost: fire },
        { target: () => (q('#talk [data-ht="night"][aria-pressed="true"]') && q('#btn-call-night')) || q('#talk [data-ht="night"]'), title: 'Call a Night', text: '<b>Three waves come for the Hearth, and your heroes hold them.</b> It only comes when you call it.', do: 'Call Night 1, under The Nights', skipIf: called, until: called, lost: fire },
        { clear: true, target: null, title: 'Call out to them', text: `<b>They fight, and you tell them what matters.</b> ${kbd('Q')} names an enemy for all of them, ${kbd('W')} lifts the fallen, ${kbd('E')} holds a place. Each costs Faith.`, do: `${kbd('Q')} over an enemy`, skipIf: () => !on(), until: () => !on() || Object.values((world().tide && world().tide.mcd) || {}).some((v) => v > 0) },
        { clear: true, target: null, title: 'Hold on', text: '<b>It is over when the last wave is down.</b>', skipIf: () => !on(), until: () => !on() },
        { target: null, title: 'And then go', text: '<b>That was a Night.</b> Held ones pay, and open the next. Leave orders, call a Night when you like, and get back to the road: the Waygate says when something here is ready.', next: true },
      ];
      return L.map((S) => ({ ...S, quitIf: () => !home() }));
    },
  },
  /** Fishing: taught by the angler's quest. */
  /**
   * (2.6.2) Expeditions. Ko Ko: "please make sure the expedition has a proper tutorial just like fishing". Started by
   * Elder Wren's "Out on Expedition" (level 100): the button, the chest, collecting, the stores and the camp.
   */
  expedition: {
    about: 'Expeditions: Seals your heroes bring back, played or not.',
    name: 'Expeditions',
    steps: ({ mode }) => {
      const open = () => !!document.querySelector('#expedition:not(.hidden) .xp-chest');
      return [
        { target: () => document.querySelector('#expedition:not(.hidden) .xp-chest') ? null : document.getElementById('btn-exped'), title: 'Your Expedition', text: '<b>From level 100 your heroes go out together</b>, played or not, and what they bring fills a chest.', do: 'Open the Expedition', click: true, until: () => open() || mode() === 'expedition' },
        { target: () => document.querySelector('#expedition .xp-stats'), title: 'Who is out there', text: '<b>Every hero of level 60 or more goes.</b> The more there are and the higher their levels, the faster Seals come in.', next: true, lost: { target: () => document.getElementById('btn-exped'), text: 'Open your Expedition again: the <b>Expedition</b> button.' } },
        { target: () => document.querySelector('#expedition .xp-chest'), title: 'The chest', text: '<b>Seals pile up until it is full</b>, then it stops until you collect.', do: 'Collect', click: true, until: () => /Collected|empty/.test((document.querySelector('#expedition .au-note') || {}).textContent || ''), lost: { target: () => document.getElementById('btn-exped'), text: 'Open your Expedition again: the <b>Expedition</b> button.' } },
        { target: () => document.querySelector('#expedition .xp-shop'), title: 'The camp\'s stores', text: '<b>Seals buy what gets you past level 100</b>: EXP vouchers, fragments, scrap, Wards, prisms. Each has so many a week.', next: true, lost: { target: () => document.getElementById('btn-exped'), text: 'Open your Expedition again: the <b>Expedition</b> button.' } },
        { target: () => document.querySelector('#expedition .xp-camp'), title: 'Grow the camp', text: '<b>Or spend them here.</b> Each level of the camp is 8% faster and holds an hour more.', next: true, lost: { target: () => document.getElementById('btn-exped'), text: 'Open your Expedition again: the <b>Expedition</b> button.' } },
      ];
    },
  },
  /**
   * (2.21.0) The Spirit Realm (sim/spirit.js). Started by Elder Wren's "The Sleeping Blade" (level 30): the button, the
   * depths, what a clear pays, and drawing the blade. Skippable, and remembered, as every guide is.
   */
  // (2.78.0) sim/sigils.js. Ko Ko: "Please also ensure the sigil system is explained to players". There was a page about the window, which nobody opened, and a banner. This one is played where it matters:
  // the first time a land asks for Resonance, with that land's own numbers.
  resonance: {
    about: 'What the Depths and Caelum ask for, and where it comes from.',
    name: 'Resonance',
    where: 'the Depths and Caelum',
    steps: ({ world }) => {
      const w = world(), M = (w && w.map) || {}, D = M.deep && DEPTH_RES[M.deep], C = CAELUM.maps && CAELUM.maps[M.id], ask = D || (C ? caelumNeed(C.animus) : 0), have = w && w.ember ? w.ember() : 0, line = () => document.getElementById('wave-sub');
      const now = !ask ? '' : have >= ask ? ' You have enough: you fight at full strength.' : have * 2 < ask ? ' Below half of it, so every blow you land is 1.' : ' You are short of it, so your blows land weaker and theirs hurt more.';
      return [
        { target: ask ? line : null, title: 'This place asks for Resonance', text: ask ? `<b>It asks for ${ask}, and you have ${have}.</b>${now}` : '<b>The Depths and Caelum each ask for some.</b> Below half of it, every blow you land is 1.', next: true },
        { target: null, title: 'It comes from Sigils', text: '<b>Every such land has one Sigil, and you find it by walking in.</b> All of yours count together, wherever you are.', next: true },
        { target: null, title: 'Grow them a little each day', text: `<b>Beat ${SIGIL_DAILY.kills} enemies in a land and its Sigil grows</b>, once a day. An easier land\'s Sigil counts just as much.`, next: true, go: 'Show my Sigils' },
      ];
    },
  },
  starlit: { // (2.57.0) sim/starlit.js
    about: 'Starlight, and the maps that ask for it.',
    name: 'Starlit maps',
    where: 'the Far Lands, from level 105',
    steps: ({ world }) => {
      const M = world().map, ask = (M && M.starlit) || 25, line = () => (M && M.starlit ? document.getElementById('wave-sub') : null);
      return [
        { target: line, title: 'What this place asks', text: `<b>A Starlit map asks for Starlight${M && M.starlit ? `: this one, ${ask}` : ''}.</b> With it, each enemy pays half again the EXP, and they stand closer together.`, next: true },
        { target: null, title: 'Where it comes from', text: '<b>Every upgrade on what you wear is one Starlight.</b> Five pieces at +6 are 30. It is under your Combat Power in the Inventory.', next: true },
        { target: line, title: 'Without enough', text: `<b>Short of it, your blows land at a part</b> and theirs hurt more, in steps. Ten more than it asks, and you hit a tenth harder.`, next: true },
        { target: () => document.getElementById('btn-map'), title: 'Never in your way', text: '<b>Nothing in the story needs one.</b> They are the stars on the Far Lands\' maps: point at one to see its steps.', next: true },
      ];
    },
  },
  spirit: { // (2.107.0) sim/floors.js, ui/floors.js
    about: 'The Sleeping Blade: its floors, their stars, and what they pay.',
    name: 'The Sleeping Blade',
    steps: () => {
      const open = () => !!document.querySelector('#talk:not(.hidden) .fl-wrap'), back = { target: () => document.getElementById('btn-spirit'), text: 'Open the Blade again to go on.' };
      return [
        { target: () => (open() ? null : document.getElementById('btn-spirit')), title: 'The Sleeping Blade', text: '<b>A sword that pulls you somewhere else.</b> You carry it beside your own weapon now.', do: 'Press the Blade button', click: true, until: open },
        { target: () => document.querySelector('#talk .fl-tiles'), title: 'Floors', text: '<b>Clear one and the next opens.</b> Each has its own level and stays that strong. Every fifth floor is a wall: come back stronger, or play it better.', next: true, lost: back },
        { target: () => document.querySelector('#talk .fl-pays'), title: 'Stars', text: '<b>The faster you are, the more stars.</b> Stars add up to prizes, and the first three clears each day pay in full.', next: true, lost: back },
        { target: () => document.querySelector('#talk .sp-draw'), title: 'Go in', text: '<b>You go alone.</b> Everybody meets the same rooms on the same floor, so the leaderboard is fair.', next: true, lost: back },
      ];
    },
  },
  bosses: { // (2.107.0) ui/bosses.js
    about: 'The Bosses window: finding one, its four difficulties, and the way to it.',
    name: 'The Bosses window',
    steps: () => {
      const open = () => !!document.querySelector('#boss-hall:not(.hidden) .bb-win'), back = { target: () => document.getElementById('btn-more'), text: 'Press K to go on.' };
      return [
        { target: () => (open() ? null : document.getElementById('btn-more')), title: 'The Bosses window', text: '<b>Every boss you can fight, in one place.</b>', do: 'Press K', click: true, until: open },
        { target: () => document.querySelector('#boss-hall .bb-shelves'), title: 'Pick one', text: '<b>More stars, stronger boss.</b> A dark shape is one whose door you have not found yet.', next: true, lost: back },
        { target: () => document.querySelector('#boss-hall .bb-diffs'), title: 'Pick how hard', text: '<b>Beat Normal to open Hard, and Hard to open Nightmare.</b> The harder it is, the better it pays.', next: true, lost: back },
        { target: () => document.querySelector('#boss-hall .bb-go'), title: 'Go', text: '<b>This takes you to its room.</b> You have a few seconds there before it begins.', next: true, lost: back },
      ];
    },
  },
  spiritfloor: { // (2.107.0) played on the first floor walked into
    about: 'How a floor goes: rooms, the gauge, and the boss.',
    name: 'On a floor',
    where: 'any floor of the Sleeping Blade',
    steps: ({ world }) => {
      const D = () => { const w = world(); return w && w.delve && w.delve.floor ? w.delve : null; }, share = () => { const d = D(); return !d || d.room ? 1 : (d.got || 0) / Math.max(1, d.need || 1); }, hud = () => document.getElementById('fl-hud');
      return [
        { clear: true, target: () => document.getElementById('minimap'), title: 'Walk into a room', text: '<b>Nobody is there until you are.</b> The map in the corner fills in as you go.', do: 'Go on to the next room', until: () => !D() || share() > 0 || (world().enemies || []).some((e) => e.realm && !e.dead) },
        { clear: true, target: hud, title: 'Fill the gauge', text: '<b>Every enemy that falls fills it.</b> There are more than you need, so you can leave a room out.', do: 'Beat a few of them', until: () => share() >= 0.2 },
        { clear: true, target: () => document.getElementById('minimap'), title: 'The red skull', text: '<b>That room has a strong one in it.</b> It fills the gauge six times as fast.', do: 'Fill the gauge past half', until: () => share() >= 0.6 },
        { clear: true, target: hud, title: 'Then the boss', text: '<b>At full, the blade takes you to it.</b> The clock keeps running all the way to the end.', do: 'Fill it', until: () => share() >= 1 },
      ];
    },
  },
  fishing: {
    about: 'Fishing: casting, hooking, and what fish are worth.',
    name: 'Fishing',
    guard: true, // (2.4.2) while it plays, no enemy attacks you (an "in a tutorial" status, as FFXIV's "viewing cutscene")
    // (2.6.3) Ko Ko: "poor guide currently especially the fishing quest". Taken anywhere but beside the water (or the
    // window closed before the walk), it waited on "To the water" with nothing to show where the water was. Now it says
    // which map the nearest water is on and the guide line leads there (main.js: a tutorial's quest leads the line); on a
    // map with water you are walked to the bank, again on every map you arrive on; and walking off mid-step says how to
    // get back to it.
    // (2.50.1) Ko Ko: "this tutorial is bugged as it does not have a next button and does not start moving the player right away. also with auto attack, they player
    // very easily starts attacking nearby mobs and will be confused why their fishing does not work. better to just do everything until the catching part
    // automatically". It began under Hobb's open window, which held the walk. Now it closes the window, walks you to the bank and casts, and casts again whenever
    // the line comes in, until a fish is on it: hooking it is the one thing left to you. Auto-attack holds all the while (world.js).
    steps: ({ world, send, mode, leave, walkQuest = () => {}, walking = () => false, stopWalk = () => {} }) => {
      const p = () => world().player;
      const pools = () => { const w = world(); return w.pools ? w.pools() : []; };
      const near = () => pools().some((q) => Math.hypot(q.x - p().x, q.z - p().z) - q.r <= 3.4);
      const caught = () => (p().fish && p().fish.caught ? Object.values(p().fish.caught).reduce((n, c) => n + ((Array.isArray(c) && c[0]) || 0), 0) : 0); // (each kind: [how many, best length])
      const caught0 = caught();
      let sent = 0, asked = 0, led = 0, began = performance.now();
      /** Three times a second: to the bank, then the cast. Asked again if something came between. */
      const go = () => {
        const w = world(), P = pools(), me = p(), now = performance.now();
        if (mode() !== 'play') { if (now - began > 900) leave(); return; } // (long enough to see it was taken)
        if (me.fishing || me.dead || caught() > caught0) return;
        // (2.84.2) Ko Ko: "didn't have auto pathing enable. the auto pathing only started after i returned to the same map": no water on this map, and you are walked to one that has some
        if (!P.length) { if (now - led > 5000 && !walking() && !(me.moveTarget && led)) { led = now; walkQuest('angler'); } return; }
        if (led) { led = 0; stopWalk(); }
        const bush = P.filter((q) => q.bush).map((q) => q.bush).sort((a, b) => Math.hypot(a.x - me.x, a.z - me.z) - Math.hypot(b.x - me.x, b.z - me.z))[0], out = bush && Math.hypot(bush.x - me.x, bush.z - me.z) > 1.3 && now - began < 40000; // (2.68.0) from the brush on the bank
        if (near() && !out) { if (now - asked > 1100) { asked = now; send({ type: 'fishGo' }); send({ type: 'fish' }); } return; }
        if (me.moveTarget && now - sent < 6000) return;
        if (now - sent < 1200) return;
        sent = now;
        const q = P.slice().sort((a, b) => Math.hypot(a.x - me.x, a.z - me.z) - Math.hypot(b.x - me.x, b.z - me.z))[0], d = Math.hypot(me.x - q.x, me.z - q.z) || 1;
        send({ type: 'fishGo' });
        if (bush) send({ type: 'move', x: bush.x, z: bush.z, to: 'the water' }); else send({ type: 'move', x: q.x + ((me.x - q.x) / d) * (q.r + 1.2), z: q.z + ((me.z - q.z) / d) * (q.r + 1.2), to: 'the water' });
        void w;
      };
      return [
        { target: null, title: 'To the water', text: () => (pools().length ? 'You walk into the hidewish on the bank and cast from there: <b>nothing sees you in it</b>. Nothing to press yet.' : 'There is no water on this map: <b>you are walked to the nearest pool</b>. At the bank, you cast by yourself.'), until: () => !!p().fishing, each: go },
        { target: () => document.querySelector('#fish-hud:not(:empty)'), title: 'Now you', text: '<b>When a fish bites, a bar appears.</b> A bigger fish fights back once or twice more.', do: `${kbd('Space')} or ${kbd('Right-click')} as the marker crosses the bright part`, until: () => caught() > caught0, each: go, lost: { target: null, text: () => (p().fishing ? 'Watch the float. It dips when something bites.' : 'It got away. The line goes back in by itself: wait for the next bite.') } },
        { target: null, title: 'Your first catch', text: '<b>Every fish pays gold, and rarer ones more.</b> The first of each kind goes in your Fishing journal, with a small reward. To fish again, right-click any pool.', next: true },
      ];
    },
  },


  // ---- (2.6.3) The first minutes, one lesson at a time. Ko Ko, 17 Dec 2026: "for the first 15 mins of the game, i want
  // there to be no areas for confusion ... we should had part by part tutorial quests for every mechanic, not too close
  // to each other to prevent overwhelming." The opening teaches walking, gear, the parry, the red, a skill and a potion;
  // these come after it, each when it is first needed and never two close together (main.js lessonTick).
  /** Your first quest: taking it, and where your quests and the way to them are shown. */
  quests: {
    soft: true, // (2.6.3) a first-minutes lesson: a system's own tutorial may cut in
    name: 'Quests and the guide',
    about: 'Taking a quest, the tracker, the glowing arrows and the Guide (H).',
    steps: ({ world, talking }) => {
      const p = () => world().player;
      const taken = () => Object.keys(p().quests || {}).length;
      const n0 = taken();
      const accept = () => [...document.querySelectorAll('#talk-quests button')].find((b) => /accept/i.test(b.textContent) && !b.disabled) || null;
      return [
        { target: () => (talking() ? accept() : null), title: 'A quest for you', text: '<b>Somebody wants something done.</b> Read what it is.', do: `Press Accept, or ${kbd('F')}`, until: () => taken() > n0, lost: { target: null, text: `Talk to them again to take it: walk up and ${kbd('Right-click')} them. The light over their head marks them.` } },
        { target: () => (talking() ? document.getElementById('btn-talk-close') : null), title: 'Off you go', text: '<b>It is yours now.</b>', do: `${kbd('Esc')} closes this window`, until: () => !talking() },
        { target: '#btn-guide', title: 'Lost? Press H', text: '<b>The Guide says what to do next</b>, and where to level.', do: `Press ${kbd('H')}`, until: () => onScreen('#guide') }, // (2.77.3) pressed, not only read about: Ko Ko pressed H, and the lesson lay over the open window with nothing left to light
        { target: () => (onScreen('#guide') ? document.querySelector('#guide-body .gd-row, #guide-body > :nth-child(2)') : null), title: 'Your next step', text: '<b>It is always the top line.</b> Under it: your next job, and where to level.', do: `${kbd('H')} closes it`, until: () => !onScreen('#guide') },
        // (2.75.0) Ko Ko: "i would love this specific tutorial to end by letting the player try pressing go, as it is a powerful tool and should be the main way of navigation": it ends in the walk
        { target: () => document.querySelector('#quest-track .qt-go[data-go-quest]:not(.no)') || document.querySelector('#quest-track .qt-go:not(.no)'), title: 'Press Go', text: `<b>Your hero walks there, all the way.</b> Through portals too. Two right-clicks stop the walk.`, do: 'Press <b>Go</b>', click: true },
      ];
    },
  },
  /** Stat points: five a level, by hand from level 11 (they place themselves until then), and Auto Assign. */
  stats: {
    soft: true, // (2.6.3) a first-minutes lesson: a system's own tutorial may cut in
    name: 'Stat points',
    about: 'The five stat points every level brings, and Auto Assign.',
    steps: ({ world, mode }) => {
      const p = () => world().player;
      const statsOpen = () => onScreen('#ap-panel .st-auto');
      return [
        { target: () => (mode() === 'talents' ? null : document.getElementById('btn-talents')), title: 'Stat points', text: '<b>Every level gives you 5 stat points.</b> Until level 10 they placed themselves. From now on they are yours to place.', do: `Open Skills ${kbd('L')}`, until: () => mode() === 'talents' },
        { target: () => (statsOpen() ? null : document.querySelector('#talents-views [data-view="char"]')), title: 'Your stats', text: '<b>They are placed on the Stats page.</b>', do: 'Open Stats', until: statsOpen, lost: { target: () => document.getElementById('btn-talents'), text: `Open the Skills window again (${kbd('L')}).` } },
        { target: () => document.querySelector('#ap-panel .st-auto'), title: 'Auto Assign', text: '<b>One press puts every point where your class needs it.</b> You can place them by hand too.', do: 'Press Auto Assign', until: () => !(p().ap && p().ap.free > 0), lost: { target: () => document.getElementById('btn-talents'), text: `Open the Skills window again (${kbd('L')}), then Stats.` } },
        { target: null, title: 'Stronger already', text: `<b>That is all there is to it.</b> A number on the Skills button means there are more to place. ${kbd('Esc')} closes the window.`, next: true },
      ];
    },
  },
  /** Skill points: from the First Job, on the Skills page. */
  skills: {
    soft: true, // (2.6.3) a first-minutes lesson: a system's own tutorial may cut in
    name: 'Skill points',
    about: 'Skill points, the Skills page and its Auto Assign.',
    steps: ({ world, mode }) => {
      const w = () => world();
      const pts = () => (w().tree && w().tree() ? w().treePoints() : w().talentPoints());
      const p0 = pts();
      const skillsOpen = () => onScreen('#talents-body .ms-auto, #talents .ms-auto');
      return [
        { target: () => (mode() === 'talents' ? null : document.getElementById('btn-talents')), title: 'Skill points', text: '<b>Each skill point levels a skill up.</b> Your job brings them.', do: `Open Skills ${kbd('L')}`, until: () => mode() === 'talents' },
        { target: () => (skillsOpen() ? null : document.querySelector('#talents-views [data-view="skills"]')), title: 'Your skills', text: '<b>A tab for each job</b>, and every skill with its level.', do: 'Open the Skills page', until: skillsOpen, lost: { target: () => document.getElementById('btn-talents'), text: `Open the Skills window again (${kbd('L')}).` } },
        // (2.15.0) on a tab with no points (a locked 2nd Job, say) Auto Assign cannot be pressed: the tab that has them is lit first
        { target: () => document.querySelector('#talents .sk-row:not(.locked) .sk-plus:not([disabled])') || document.querySelector('#talents .ms-auto:not([disabled])') || (document.querySelector('#talents .sk-tab:not(.shut) .sk-badge') || { closest: () => null }).closest('.sk-tab'), title: 'Level a skill', skipIf: () => pts() <= 0, text: () => (document.querySelector('#talents .sk-row:not(.locked) .sk-plus:not([disabled]), #talents .ms-auto:not([disabled])') || !document.querySelector('#talents .sk-tab:not(.shut) .sk-badge') ? 'Press <b>+</b> to spend a point on a skill, or <b>Auto Assign</b> at the bottom to spend them all where they help most. Point at a skill for what it does and its damage (hold <kbd>Shift</kbd> for the sums).' : 'This tab has no points to spend. Open the lit job tab: its points wait there.'), until: () => pts() < p0, lost: { target: () => document.getElementById('btn-talents'), text: `Open the Skills window again (${kbd('L')}).` } },
        { target: () => document.querySelector('#talents .ms-new'), title: 'One new skill at a time', text: '<b>You choose which comes next.</b> Try it for a few levels, then choose another. You can have them all in time.', next: true }, // (2.112.0)
        { target: null, title: 'More with every level', text: '<b>Every level brings more points.</b> A new job opens a new tab.', next: true },
      ];
    },
  },
  /** (2.6.3) Better gear in the bag: the Inventory, the ▲, wearing it. */
  gear: {
    soft: true, // (2.6.3) a first-minutes lesson: a system's own tutorial may cut in
    name: 'Better gear',
    about: 'Gear that drops: the ▲ on what beats yours, and wearing it.',
    steps: ({ world, mode }) => {
      const p = () => world().player;
      const worn = () => JSON.stringify(Object.values(p().equipped || {}).map((it) => (it ? it.id : 0)));
      const w0 = worn();
      const up = () => { const a = document.querySelector('#bag .arrow'); return a ? a.closest('.cell, button, span') || a : null; };
      const invOpen = () => mode() === 'gear', shown = (q) => { const e = document.querySelector(q); return !!e && e.getBoundingClientRect().width > 0; };
      const onItems = () => shown('#tab-gear.on'), onBag = () => shown('#bagtab-gear.on');
      return [
        { target: () => (invOpen() ? null : document.getElementById('btn-gear')), title: 'Something better', text: '<b>Enemies drop gear.</b> The number on the Inventory button counts pieces better than yours.', do: `Open it: ${kbd('Tab')}`, until: invOpen },
{ target: up, title: 'The ▲', skipIf: () => invOpen() && onBag() && !up(), text: '<b>▲ marks a piece better than the one you wear.</b> Point at it to compare.', do: 'Click it to wear it', until: () => worn() !== w0,
          // (2.77.2) what to press from where they are: the Inventory shut, on another of its pages, or with nothing better in it
          lost: { target: () => (!invOpen() ? document.getElementById('btn-gear') : !onItems() ? document.getElementById('tab-gear') : !onBag() ? document.getElementById('bagtab-gear') : null),
            text: () => (!invOpen() ? `Open the Inventory (${kbd('Tab')}).` : !onItems() ? 'Your gear is under Items.' : !onBag() ? 'Your gear is on this tab.' : '<b>Nothing in your bag beats what you wear right now.</b> When something does, it has a ▲ on it, and a click puts it on.') } },
        { target: null, title: 'Worn', text: `<b>What you took off is in the bag.</b> Scrap what you will not use: the anvil turns scrap into +1s. ${kbd('Tab')} closes the Inventory.`, next: true },
      ];
    },
  },
  /** (2.6.3) The Tutorials page, the first time it opens. */
  // (2.6.5) the Cash Shop's tour, the first time it opens
  // (2.64.0) the Feat of the Month (sim/feats.js, ui/featcard.js)
  feat: {
    name: 'Feat of the Month',
    about: 'One thing to do well each month, for a title and a weapon glow.',
    where: 'Guide',
    soft: true,
    steps: () => [
      { target: () => document.querySelector('#btn-guide'), title: 'Something new each month', text: '<b>Every month asks for one feat in the Echo Gauntlet</b>, on the hero you already play. The first of the month brings another.', do: 'Open the Guide', click: true, until: () => !!document.querySelector('#guide:not(.hidden) .feat-card') },
      { target: () => document.querySelector('#guide .ft-ranks'), title: 'Three ranks', text: '<b>Bronze and Gold give a title, Silver a weapon glow only that month has.</b> They are looks: a month missed costs you no strength.', next: true },
    ],
  },
  // (2.62.0) the shop window (ui/counter.js)
  counter: {
    name: 'Shops',
    about: 'Buying, selling, and buying back.',
    where: 'A potion shop, the Bookseller or Crake',
    soft: true,
    steps: () => [
      { target: '#counter .sh-buy .sh-list', title: 'What the shop has', text: '<b>Pick something, then how many.</b> A double-click takes one at once.', next: true },
      { target: '#counter .sh-sell .sh-list', title: 'What you have', text: '<b>Any shop buys gear, potions and Ore.</b> The least of your gear is at the top. Pick as many pieces as you like.', next: true },
      { target: '#counter [data-stab="back"]', title: 'Sold the wrong thing?', text: '<b>Buy it back here</b> at the price you were paid. The last twelve things are kept.', next: true },
    ],
  },
  cashshop: {
    name: 'Cash Shop',
    about: 'The Cash Shop: looks, never power.',
    where: 'Cash Shop',
    soft: true,
    steps: () => [
      { target: '#cashshop .cash-intro', title: 'The Cash Shop', text: '<b>Looks and conveniences, never power.</b> Nothing here costs real money.', next: true },
      { target: '#cashshop .petal-head', title: 'Moonpetals', text: '<b>Some looks cost Moonpetals.</b> You earn them by reporting a bug nobody has found yet. All your heroes share them.', next: true },
      { target: '#cashshop .cash-item[data-cash="appearanceVoucher"]', title: 'Appearance Voucher', text: '<b>Changes your hero\'s hair, face, body or colours, once.</b> Only a confirmed change uses it. It waits in the Use tab of your bag.', next: true },
    ],
  },
  // (2.7.0) Q strings (sim/qstring.js) and (2.7.1) the Archer's Tripline and Bank Shot (sim/archerkit.js)
  qstring: {
    name: 'Q strings',
    about: 'Q is three presses in a rhythm, the third a finisher.',
    where: 'the skill bar',
    soft: true,
    steps: () => [
      { target: '.slot[data-slot="q"]', title: 'A string of three', text: '<b>Q is three presses, and the third is a finisher.</b> Press again within 2.5 seconds to go on. The pips on the key turn gold when the finisher is next.', next: true },
    ],
  },
  // (2.72.0) sim/cancel.js. (2.75.0) Ko Ko: "with a long tutorial ... considering that this is only for competitive players who want to min max their dmg, it should be optional and be different from other
  // tutorials with its own dedicated environment": it is played in the Practice Yard now (ui/cancellesson.js) and opened by hand; this is its line in the list, and its one page to read.
  cancel: {
    name: 'Animation cancelling',
    about: 'Optional, for damage chasers. One minute, with your own skills.',
    where: 'a place of its own',
    steps: () => [
      { title: 'Animation cancelling', text: '<b>Press a skill the moment another one goes off, and it has no cast time.</b> It does not matter if you hit anyone.', next: true, go: 'Try it: one minute' },
    ],
  },
  magekit: { // (2.11.0) sim/magekit.js
    cls: 'mage', // (2.55.0) whose it is: the others find it folded away
    name: 'Threefold Sigil',
    about: "The Mage's triangle of sigils.",
    where: 'the skill bar',
    soft: true,
    steps: () => [
      { target: '.slot[data-slot="c"]', title: 'Threefold Sigil', text: '<b>Three sigils make a triangle, and it erupts.</b> You have set the first. Aim and press twice more, round a pack.', next: true },
    ],
  },
  tripline: { // (2.15.4) Ko Ko: "different skills should have seperate tutorials rather than 2 clumped into 1" (was archerkit)
    cls: 'archer', // (2.55.0) whose it is: the others find it folded away
    name: 'Tripline',
    about: "The Archer's rope.",
    where: 'the skill bar',
    soft: true,
    was: 'archerkit', // seen already as part of the old one: not again
    steps: () => [
      { target: '.slot[data-slot="x"]', title: 'Tripline', text: '<b>The rope trips every enemy it sweeps through.</b> Run round a pack with it. Press again to snap it back: it pulls the enemy to you, or you to the arrow.', next: true },
    ],
  },
  bankshot: { // (2.15.4) Ko Ko: "different skills should have seperate tutorials rather than 2 clumped into 1" (was archerkit)
    cls: 'archer', // (2.55.0) whose it is: the others find it folded away
    name: 'Bank Shot',
    about: "The arrow that rebounds.",
    where: 'the skill bar',
    soft: true,
    was: 'archerkit', // seen already as part of the old one: not again
    steps: () => [
      { target: '.slot[data-slot="c"]', title: 'Bank Shot', text: '<b>It rebounds off trees, rocks and walls</b>, a third harder each time. Hold the key to see its path.', next: true },
    ],
  },
  rkey: { // (2.68.0) sim/rkeys.js: played the first time the skill of your path on this key is used; the words are that skill's
    name: 'Your path\'s own skill',
    about: 'Every path has a skill of its own that is pressed twice.',
    where: 'the skill bar',
    soft: true,
    steps: ({ world }) => {
      const d = world().kit && world().kit.x, T = d && RKEY_TEACH[d.name], key = kbd(slotKey('x').toUpperCase());
      return [{ target: '.slot[data-slot="x"]', title: d ? d.name : 'Press it twice', text: T || '<b>Press it, then press it again.</b> The second press decides when or where it ends.', do: `Try it: ${key}, then ${key}`, next: true }];
    },
  },
  ...(CONFIG.MENDER ? { // (closed: docs/design/mender.md)
  grace: { // the Mender (sim/mender.js): played the first time a mend finds nobody hurt
    cls: 'mender',
    name: 'Grace',
    about: 'What a mend becomes when nobody is hurt.',
    where: 'the skill bar',
    soft: true,
    steps: () => [
      { target: '.slot[data-slot="q"]', title: 'Grace', text: '<b>A mend is never wasted.</b> With nobody hurt it becomes Grace, the gold ring on this key. Your third Q spends it all: a full ring hits two and a half times as hard.', next: true },
    ],
  },
  spinwork: { // (2.92.0) sim/warwork.js: Ko Ko: "just like bulwark, i want all warrior classes to have special combinations to make combat feel more varied"
    cls: 'warrior', spec: 'berserker',
    name: 'Out of the spin',
    about: 'What his skills turn into while he spins.',
    where: 'the skill bar',
    soft: true,
    steps: ({ world }) => { const p = () => world().player, n = p().combos || 0; return [
      { target: '.slot[data-slot="w"]', title: 'Out of the spin', text: '<b>While you spin, the other keys light up.</b> Press one: you come out of the spin with it, and it hits much harder.', do: 'A, then a glowing key', until: () => (p().combos || 0) > n },
      { target: '.slot[data-slot="w"]', title: 'And spin again', text: '<b>What was left of the spin goes into the blow, and A is ready again at once.</b> So nothing is lost: spin, let go, spin.', next: true },
    ]; },
  },
  moonwork: { // (2.92.0)
    cls: 'warrior', spec: 'samurai',
    name: 'Three draws, one moon',
    about: 'What his skills turn into after the third draw.',
    where: 'the skill bar',
    soft: true,
    steps: ({ world }) => { const p = () => world().player, n = p().combos || 0; return [
      { target: '.slot[data-slot="q"]', title: 'Three draws, one moon', text: '<b>Press Q three times, and the other keys light up.</b> They stay lit until you press one: it comes out as something stronger.', do: 'Q, Q, Q, then a glowing key', until: () => (p().combos || 0) > n },
      { target: '.slot[data-slot="q"]', title: 'And draw again', text: '<b>Q is ready at once, and nothing can touch you for a moment.</b> Then it is three draws to the next one.', next: true },
    ]; },
  },
  ...Object.fromEntries(Object.entries(LESSONS).map(([spec, [name, also]]) => ['cw_' + spec, comboLesson(spec, name, also)])), // (2.104.0) sim/combowork.js: each path's own
  shieldwork: { // (2.80.0) sim/shieldwork.js: Ko Ko: "I want animation cancelling to be a core gameplay for bulwark"; and of the lesson before it: "a little confusing". Nothing to time: the keys light up
    cls: 'warrior', spec: 'bulwark',
    name: 'Sword, then shield',
    about: 'What her skills turn into just after Q.',
    where: 'the skill bar',
    soft: true,
    steps: ({ world }) => { const p = () => world().player, n = p().combos || 0; return [
      { target: '.slot[data-slot="q"]', title: 'Sword, then shield', text: '<b>Hit something with Q, and the other keys light up.</b> Press one while it glows: it comes out as something stronger.', do: 'Q, then a glowing key', until: () => (p().combos || 0) > n },
      { target: '.slot[data-slot="q"]', title: 'And back to Q', text: '<b>Q is ready again at once.</b> Each of these also puts a shield on you, so keep going: Q, a key, Q, another key.', next: true },
    ]; },
  },
  dragon: { // (28 Dec) sim/dragonkit.js: her dragon's first bite
    cls: 'archer', spec: 'sharpshooter',
    name: 'Your dragon',
    about: 'It fights beside you, and goes for whatever you shoot.',
    where: 'the skill bar',
    soft: true,
    steps: () => [
      { target: '.slot[data-slot="b1"]', title: 'Your dragon', text: '<b>Shoot something and your dragon goes for it.</b> It bites everything around it too. Press this to send it through a crowd, breathing fire.', next: true },
    ],
  },
  dragonhunger: { // the first time its Hunger is full
    cls: 'archer', spec: 'sharpshooter',
    name: 'A full dragon',
    about: 'What your dragon eats fills a ring, and a full ring makes its next flight huge.',
    where: 'the skill bar',
    soft: true,
    steps: () => [
      { target: '.slot[data-slot="b1"]', title: 'It has eaten its fill', text: '<b>The next one is huge.</b> Your dragon crosses the whole field in fire. Everything it strikes fills the ring: a crowd fills it fast, and so does a boss.', next: true },
    ],
  },
  whale: { // sim/menderkit.js: the first Fluke
    cls: 'mender', spec: 'whalesinger',
    name: 'The Whale',
    about: 'Where it goes, and why.',
    where: 'the skill bar',
    soft: true,
    steps: () => [
      { target: '.slot[data-slot="q"]', title: 'Your whale', text: '<b>It goes where you point, and stays there a while.</b> Each press of this sends it somewhere else.', next: true },
    ],
  },
  whaleecho: { // what the whale and every other skill do together: a lesson of its own (AGENTS.md)
    cls: 'mender', spec: 'whalesinger',
    name: 'Between you and the whale',
    about: 'Why it matters which side of an enemy your whale is on.',
    where: 'the skill bar',
    soft: true,
    steps: () => [
      { target: '.slot[data-slot="q"]', title: 'The Echo', text: '<b>That enemy was between you and your whale, so it was struck twice.</b> Point past an enemy to put it there. Left alone, your whale finds that side by itself.', next: true },
    ],
  },
  seam: { // the first thread between two
    cls: 'mender', spec: 'soulstitcher',
    name: 'The Seam',
    about: 'Strike one, and the rest feel it.',
    where: 'the skill bar',
    soft: true,
    steps: () => [
      { target: '.slot[data-slot="q"]', title: 'Sewn together', text: '<b>The red thread joins everything you have struck.</b> Hit any one of them and all the others are hurt too, however far apart they are.', next: true },
    ],
  },
  pulltight: { // the first Pull Tight
    cls: 'mender', spec: 'soulstitcher',
    name: 'Pull Tight',
    about: 'Every sewn enemy, dragged into one place.',
    where: 'the skill bar',
    soft: true,
    steps: () => [
      { target: '.slot[data-slot="w"]', title: 'Pull Tight', text: '<b>It drags everything you have sewn into one place.</b> A boss does not move. The rest come to it.', next: true },
    ],
  },
  lift: { // the first time she is as high as she goes
    cls: 'mender', spec: 'dawnwing',
    name: 'Lift',
    about: 'What your wings are telling you.',
    where: 'the skill bar',
    soft: true,
    steps: () => [
      { target: '.slot[data-slot="w"]', title: 'Your wings are full', text: '<b>Every skill you land up close opens them a little more.</b> Come down on somebody now and it all goes into the blow: harder, wider, and a shield for you and whoever is near.', next: true },
    ],
  },
  } : {}),
  flailswing: { // (2.15.4) Ko Ko: "different skills should have seperate tutorials rather than 2 clumped into 1" (was warriorkit)
    cls: 'warrior', // (2.55.0) whose it is: the others find it folded away
    name: 'Flail Swing',
    about: "Seize an enemy and swing it.",
    where: 'the skill bar',
    soft: true,
    was: 'warriorkit', // seen already as part of the old one: not again
    steps: () => [
      { target: '.slot[data-slot="c"]', title: 'Flail Swing', text: '<b>Seize an enemy and swing it round you.</b> What it strikes is knocked away. Press again to throw it where you aim.', next: true },
    ],
  },
  pickpocket: { // (2.15.4) Ko Ko: "different skills should have seperate tutorials rather than 2 clumped into 1" (was roguekit)
    cls: 'rogue', // (2.55.0) whose it is: the others find it folded away
    name: 'Pickpocket',
    about: "Steal a blow from behind.",
    where: 'the skill bar',
    soft: true,
    was: 'roguekit', // seen already as part of the old one: not again
    steps: () => [
      { target: '.slot[data-slot="x"]', title: 'Pickpocket', text: '<b>Slip behind an enemy as it winds up and you steal its blow.</b> Its ring turns gold when you can. Press again to throw it at anyone.', next: true },
    ],
  },
  shadowswap: { // (2.15.4) Ko Ko: "different skills should have seperate tutorials rather than 2 clumped into 1" (was roguekit)
    cls: 'rogue', // (2.55.0) whose it is: the others find it folded away
    name: 'Shadow Swap',
    about: "Trade places with your dagger.",
    where: 'the skill bar',
    soft: true,
    was: 'roguekit', // seen already as part of the old one: not again
    steps: () => [
      { target: '.slot[data-slot="c"]', title: 'Shadow Swap', text: '<b>Throw a dagger, press again, and trade places with it.</b> An enemy ends up turned away from you, so your next blow is from behind.', next: true },
    ],
  },
  tutpage: {
    name: 'Tutorials',
    about: 'This page.',
    steps: () => [
      { target: '#tut-pop .tp-list', title: 'Every tutorial', text: '<b>Read</b> goes through one wherever you are. <b>Try it</b> takes you to where it is played. The ones you have seen are ticked.', next: true, quitIf: () => !onScreen('#tut-pop .tp-list') },
    ],
  },
};
