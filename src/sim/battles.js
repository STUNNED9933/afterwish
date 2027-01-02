// (2.114.0) The locals' own battles. Ko Ko, 1 January 2027: "the players never get to role play as powerful heroes as they never once saw how strong the locals in this world of afterwish are. In maple, there are many
// cutscenes showing NPCs with their army, struggling to defeat the enemy foes which makes the players feel even better when they can kill enemy armies easily", and "they have nothing to compare their strength with ...
// also make sure the ally NPCs actually can do some dmg not zero, with the enemy hp going down".
//
// A battle has three parts, all of them really fought, by the same rules, on the same ground:
//   watch   you are held at the back and see the locals at work. They are good at it: the first lot go down. Then far more come than they can hold, and one after another they are knocked off their feet
//   fight   it is yours. Those still standing fight on beside you, and what they do counts (BATTLE.slow: about so many seconds for one of them to fell what you fell in a blow or two). Both tallies are on screen
//   big     whoever leads the enemy, whom the best of the locals has been hitting to no great effect
// Nobody is killed: the fallen sit it out, and get up at the end. A new battle is an entry in BATTLES and nothing else.
//
// A battle is a delve (world.js) with `battle` set, as a floor of the Sleeping Blade is (sim/floors.js): a copy of its own on the server world.
import { dCos, dSin, dAtan2, dHypot, dPow } from './dmath.js';
import { MAPS, buildMap } from './maps.js';
/** (2.121.0) How tonight's night changes it (sim/nightwatch.js NIGHTS). n: how many come; hp: how tough each is; move: how fast; band: how hard the locals strike. */
const NIGHT_K = { many: { n: 1.5, hp: 0.68 }, heavy: { n: 0.62, hp: 1.6 }, quick: { n: 1, hp: 0.9, move: 1.28 }, proud: { n: 1.2, hp: 1.05, band: 2 }, plain: { n: 1, hp: 1 } };
// (2.122.0) How much tougher they are on a night, by the hero's level, so that it is the couple of minutes the board speaks of: a hero of 60 held the Dusk Gate in 20 seconds, with every key they have by then. tools/nightfit.mjs --fit writes it: [level, by battle].
export const NIGHT_LEVELS = [10, 30, 60, 100, 150, 200];
// @night-table
export const NIGHT_HP = { dusk: [6.5, 9.2, 37, 120, 900, 2030], drum: [6, 6, 12, 32, 300, 508], fires: [3.3, 3.3, 6.6, 22.7, 201, 386], roof: [5.4, 5.4, 5.4, 10.8, 89.1, 204], tide: [2.66, 2.66, 2.66, 2.66, 5.32, 10.5], line: [4.02, 4.02, 4.02, 4.02, 4.02, 8.04], stair: [2.31, 2.31, 2.31, 4.61, 50, 80] };
export const NIGHT_BITE = { dusk: [1.3, 2.7, 2.7, 4.05, 10.9, 14.6], drum: [1, 1, 1, 2.03, 4.05, 7.38], fires: [1.08, 1.08, 1.08, 1.82, 2.7, 9.96], roof: [0.81, 0.81, 0.81, 0.81, 2.46, 3.65], tide: [1.08, 1.08, 1.08, 1.08, 1.08, 1.16], line: [1.32, 1.32, 1.32, 1.32, 1.32, 1.32], stair: [1, 1, 1, 1, 2.7, 5.47] };
// @night-end
/** Between two levels by ratio: both lines rise many times over. */
const nightAt = (T, level) => { const L = NIGHT_LEVELS; if (!T) return 1; if (!(level > L[0])) return T[0]; for (let i = 1; i < L.length; i++) if (level <= L[i]) return T[i - 1] * dPow(T[i] / T[i - 1], (level - L[i - 1]) / (L[i] - L[i - 1])); return T[L.length - 1]; };
export const nightHp = (id, level) => nightAt(NIGHT_HP[id], level), nightBite = (id, level) => nightAt(NIGHT_BITE[id], level);
export const nightK = (D) => (D && D.night && NIGHT_K[D.night]) || NIGHT_K.plain;
const lot = (D, n) => (D && D.night ? Math.max(1, Math.round(n * nightK(D).n)) : n);

export const BATTLE = {
  slow: 18, // seconds one of the locals needs for one of an ordinary foe (their captain: a third of it)
  least: [0.34, 0.14], // while you only watch, and while you fight: nobody is beaten below this share of their health but where the story says so
  lives: 3, ready: 14, // seconds the scene waits for a screen to be up before it starts anyway
  exp: 0.25, // of a field enemy's experience: there are a lot of them (a battle is about two fifths of a level, and its quest pays the rest)
  friend: 0.65, // how much more health everything has for each friend who comes along
  leash: 7, // metres a local goes from their place after somebody
};
/** Who fights, by id: `as` the body (a class), `post` where they stand, `k` how many times as strong as an ordinary one of them. */
export const BATTLES = {
  dusk: {
    name: 'The Dusk Gate', look: 'greenwood', level: 8, radius: 30, quest: 'duskbell', song: 'l_fight', start: [0, -9.6],
    sub: 'Hold the gate with the watch',
    words: { team: 'The watch, all five', held: 'The Dusk Gate is held', lost: 'The gate is lost', lostSub: 'They carried you home. The bell is still ringing.', home: 'Back to Haven', go: 'They need you up there. Go!', big: 'He leads them', more: 'More of them, from all three sides.' },
    mood: 'eventide', road: [[0, -15], [0.6, -4], [-0.8, 8], [1.2, 18], [0, 31]],
    dress: { wall: { z: -14.4, from: -42, to: 42, gap: 3.1, scale: 1.6 }, gate: [0, -14.4, 5.2, 5.2], fires: [[-4.3, -11.6, 1.05, 1], [4.3, -11.6, 1.05, 1]],
      props: [['banner', -6.8, -12, { h: 4.6, tint: 0x3a5a8a, tintBy: 0.75 }], ['banner', 6.8, -12, { h: 4.6, tint: 0x3a5a8a, tintBy: 0.75 }], ['firepit', -4.3, -11.6, { h: 1.6 }], ['firepit', 4.3, -11.6, { h: 1.6 }], ['dummy', -10.2, -11.2, { h: 1.9, rot: 0.4 }], ['bench', 10.4, -11.6, { w: 2.2, rot: 0.1 }]] },
    band: [
      { id: 'oda', name: 'Captain Oda', cls: 'warrior', gender: 'f', rar: 3, post: [0, -3.4], k: 3, hp: 3, lead: true },
      { id: 'ned', name: 'Ned', cls: 'warrior', gender: 'm', rar: 0, post: [-4.6, -4.4], k: 1, hp: 1 },
      { id: 'merrit', name: 'Merrit', cls: 'rogue', gender: 'f', rar: 1, post: [4.8, -4.4], k: 1.15, hp: 1 },
      { id: 'tully', name: 'Tully', cls: 'archer', gender: 'm', rar: 1, post: [-2.9, -8.2], k: 1, hp: 1 },
      { id: 'ansa', name: 'Ansa', cls: 'archer', gender: 'f', rar: 1, post: [3.1, -8.2], k: 1, hp: 1 },
    ],
    // what happens while you watch. t: seconds (drum: that drum is broken by now; beat: the next one sounds). wave: [how many, from where (x, z, spread), how tough beside an ordinary one]; fall: who is knocked down; say: [who, what]; view: [x, z, zoom, how low], or [who, zoom, how low] to stay with somebody ('band': with those in front, wherever they go)
    watch: [
      { t: 0, view: [0, -3, 1, 0.38], wave: [6, 0, 15, 8, 0.3], go: 2 }, // go: how far those in front leave their places (they wait for the word)
      { t: 0.5, say: ['', 'Every evening for nineteen years they have come down this road, and every evening the watch has sent them home.'] },
      { t: 4.3, go: 13, view: [0, -2.4, 0.62, 0.5], say: ['oda', 'Six. Same as last night. Ned, feet apart. Everybody wait for it, and... now!'] },
      { t: 5.6, view: ['band', 0.78, 0.44] }, // (the three in front go out after them: the picture goes too)
      { t: 10.7, view: ['ned', 0.5, 0.5], act: { ned: 'proud', merrit: 'laugh', tully: 'clap', oda: 'nod' }, say: ['ned', "Is that all six? Is everybody all right? ...That was our fastest one yet."] },
      { t: 12, go: 7 },
      { t: 13.5, view: [0, 9, 1.05, 0.45], wave: [26, 0, 23, 17, 1], say: ['tully', "Captain, there's more on the road. There's a lot more."] },
      { t: 16.7, view: [0, 0.5, 0.85, 0.42], say: ['oda', "They're in ranks. Husks don't walk in ranks... Close up! Close up, shoulder to shoulder!"] },
      { t: 19, go: 4 },
      { t: 21.1, view: ['merrit', 0.56, 0.5], fall: 'merrit', say: ['ansa', "Merrit's hurt! I can't get to her, there's too many of them!"] },
      { t: 24.1, view: ['ned', 0.6, 0.5], fall: 'ned', say: ['oda', 'Back! Back to the gate! Tully, ring that bell again!'] },
      { t: 27.1, view: [-2.4, -7, 0.5, 0.52], say: ['tully', "I've rung it four times! There's nobody left to come!"] },
      { t: 30.1, view: [0, -5.6, 0.6, 0.55], turn: 'oda', act: { oda: 'wave' }, say: ['oda', "You, by the gate! I can't promise you anything, but if you can fight, then please, I need you up here!"] },
      { t: 33.6, end: true },
    ],
    // then yours: each lot comes when no more than `at` of the last are left. `vs`: the share of them that go for the locals
    fight: [{ n: 15, at: 12, vs: 0.3 }, { n: 18, at: 6, vs: 0.3 }, { n: 21, at: 6, vs: 0.25 }],
    from: [[0, 23, 14], [-20, 12, 8], [20, 12, 8]],
    foes: ['grunt', 'grunt', 'grunt', 'spitter'], hp: 0.62, bite: 0.5,
    // said by those who can still speak, once your tally reaches so many
    barks: [[4, 'tully', 'Did you see that? They went down in one go!'], [15, 'ned', 'We were on that one for a whole minute...'], [32, 'oda', "Don't stand there staring, use the room they're giving you!"], [52, 'ansa', "I've stopped counting. Somebody else count!"]],
    big: { type: 'knight', name: "The Keep's Sergeant", hp: 17, size: 1.5, dmg: 0.75, from: [0, 21], share: 0.1, // the captain takes this much of him by herself, and is thrown down
      say: ['oda', "That's the Keep's banner he's got. I trained under that banner. Leave him to me!"], after: ['oda', "I've hit him twenty times, and he hasn't even looked at me. He's yours!"], last: 'The gate... is held, Captain.' },
    pay: { exp: 0.6, gold: 220 },
  },
  // (2.117.0) Level 31. This time it is the watch that goes up to them, and Ned who leads. Another fight altogether: a yard to be crossed, from drum to drum, and every drum calls more of them for as long as it stands
  drum: {
    name: 'The Keep Yard', look: 'keep', level: 31, radius: 33, quest: 'longdrum', song: 'l_fight', start: [-24.5, 2.6], face: 0, shift: [-7, 0], gather: [19, -8.2],
    sub: 'Silence the drums',
    words: { team: 'The watch, all five', held: 'The Keep Yard is quiet', lost: 'The drums go on', lostSub: 'They carried you back down the hill. You can hear it from here.', home: 'Back down the road', go: 'They cannot reach the drums. You can!', big: 'The last of the yard', more: 'The drum is calling more of them.' },
    mood: 'torchlight', road: [[-34, 2], [-16, 1.2], [-2, 1.6], [10, 0], [18, -5], [19, -15]],
    dress: { wall: { z: -14.4, x: 19, from: -46, to: 46, gap: 3.1, scale: 1.6 }, gate: [19, -14.4, 5.2, 5.2], fires: [[14.7, -11.6, 1.05, 1], [23.3, -11.6, 1.05, 1], [-9.6, -11.4, 1.05, 1], [3.4, -11.4, 1.05, 1], [-3.2, 12.6, 1.05, 1], [11.4, 12.2, 1.05, 1]],
      props: [['firepit', 14.7, -11.6, { h: 1.6 }], ['firepit', 23.3, -11.6, { h: 1.6 }], ['firepit', -9.6, -11.4, { h: 1.6 }], ['firepit', 3.4, -11.4, { h: 1.6 }], ['firepit', -3.2, 12.6, { h: 1.6 }], ['firepit', 11.4, 12.2, { h: 1.6 }], ['banner', 12.2, -12, { h: 4.6, tint: 0x7a2a30, tintBy: 0.8 }], ['banner', 25.8, -12, { h: 4.6, tint: 0x7a2a30, tintBy: 0.8 }], ['banner', -3, -12, { h: 4.6, tint: 0x7a2a30, tintBy: 0.8 }], ['banner', -17, -12, { h: 4.6, tint: 0x7a2a30, tintBy: 0.8 }],
        ['dummy', -14.2, -9.8, { h: 1.9, rot: 0.3 }], ['dummy', -12, -10.2, { h: 1.9, rot: -0.2 }], ['dummy', 6.8, -10.4, { h: 1.9, rot: 0.1 }], ['bench', -6.4, 13.2, { w: 2.2, rot: 3.0 }], ['bench', 8, 13.4, { w: 2.2, rot: 3.3 }]] },
    drums: [{ x: -8.5, z: -5.6, hp: 1.1 }, { x: 5, z: 4.8, hp: 15 }, { x: 17.5, z: -4.4, hp: 20 }], // the first is the watch's own; hp: in ordinary enemies' health
    call: { every: 4.5, n: 7, most: 32, times: 4, slack: 3.5 }, // the drum in front calls so many, so often, while there are fewer than `most`, `times` times (so breaking it early saves you the rest); when it breaks, whoever is near it loses the step for `slack` seconds
    band: [
      { id: 'ned', name: 'Ned', cls: 'warrior', gender: 'm', rar: 0, post: [-16.4, 0.4], k: 1.7, hp: 1.3 },
      { id: 'oda', name: 'Captain Oda', cls: 'warrior', gender: 'f', rar: 3, post: [-17.2, 3.2], k: 3.2, hp: 3, lead: true },
      { id: 'merrit', name: 'Merrit', cls: 'rogue', gender: 'f', rar: 1, post: [-17, -2.6], k: 1.9, hp: 1.1 },
      { id: 'tully', name: 'Tully', cls: 'archer', gender: 'm', rar: 1, post: [-20.6, -1], k: 1.5, hp: 1 },
      { id: 'ansa', name: 'Ansa', cls: 'archer', gender: 'f', rar: 1, post: [-20.8, 5], k: 1.9, hp: 1 },
    ],
    watch: [
      { t: 0, view: [-14, 0.4, 0.95, 0.4], wave: [8, -5.5, 0.6, 9, 0.3], go: 1 },
      { t: 0.5, say: ['', 'Nine nights that drum has been going, up at the Keep. Tonight the watch has come up the hill to stop it.'] },
      { t: 4.2, view: ['ned', 0.56, 0.5], turn: 'ned', act: { oda: 'nod' }, say: ['oda', "They haven't seen us. Well, Ned? You've been asking me all year. This one's yours."] },
      { t: 7.6, view: ['band', 0.72, 0.46], go: 15, act: { ned: 'proud' }, say: ['ned', "Mine? Right. Right! Archers first, and then all of us, together... now!"] },
      { t: 15.4, view: ['ned', 0.58, 0.5], drum: 0, act: { ned: 'proud', merrit: 'clap', tully: 'clap', oda: 'nod' }, say: ['ned', "It's stopped. Listen! Is everybody all right? ...Captain, we did it."] },
      { t: 18.3, view: [2.2, 3.2, 0.72, 0.46], beat: 1, say: ['ansa', 'Then why can I still hear it?'] },
      { t: 20.8, view: [5, 4.6, 0.4, 0.55], beat: 1, say: ['merrit', "There's nobody at it. Look at it. There's nobody beating that drum!"] },
      { t: 23.6, view: [-2, 0.8, 0.86, 0.42], wave: [26, 12, 0, 17, 1], go: 6, say: ['oda', 'Shields! Ned, call them in, call them in now!'] },
      { t: 27.2, view: ['ned', 0.6, 0.48], fall: 'tully', go: 4, say: ['ned', "Tully! I can't get through to him! Captain, I did it right, I did everything you said!"] },
      { t: 30.8, view: ['oda', 0.56, 0.5], fall: 'merrit', turn: 'oda', act: { oda: 'wave' }, say: ['oda', "You did do it right, Ned. There's just too many. You there, on the road! I said I'd never ask you twice!"] },
      { t: 35, end: true },
    ],
    fight: [], from: [[19, -10.4, 6], [27, 4, 9]], // (out of the Keep's gate, and along the wall)
    foes: ['grunt', 'knight', 'grunt', 'spitter', 'grunt'], hp: 0.8, bite: 2.4,
    barks: [[4, 'ned', 'Go for the drum! They keep coming until it stops!'], [22, 'ansa', "Tully, sit up, you're missing it!"], [45, 'oda', 'Watch the feet, Ned. Just there. Did you see?'], [70, 'ned', "I saw it. I couldn't do it, but I saw it."]],
    broke: [['ned', "That's the second one! There's only the big one left!"], ['oda', 'Listen. It has stopped. All of it has stopped.']], // one for each drum you break
    big: { type: 'brute', name: 'The Drum-Major', hp: 26, size: 1.3, dmg: 1, from: [19, -9.5], share: 0, say: ['ned', "There's two of them. Captain, take the knight with me! You take the big one, please!"], last: 'Evening relief... all present, sir.' },
    // (and one the captain and Ned take between them, and nearly beat)
    other: { type: 'knight', name: 'The Colour-Bearer', hp: 20, size: 1.35, dmg: 1, from: [24, 2], with: ['oda', 'ned'], floor: 0.35, secs: 26, say: ['oda', "We've nearly got him! ...No. No, we haven't. Help us with him!"] },
    pay: { exp: 0.6, gold: 900 },
  },
  // (2.118.0) Level 47. Four fires to keep alight in the dark, and a pack that comes for the fires and not for the people. They put them out; whoever stands at one brings it back
  fires: {
    name: 'The Four Fires', look: 'frost', level: 47, radius: 30, quest: 'fourfires', song: 'l_fight', start: [0, -6.6], cloth: 0.02, gather: [0, -6.4], role: ['Keeper of the White Pass', 'Of the White Pass'],
    sub: 'Keep the fires burning',
    words: { team: 'The wardens, all five', all: 'wardens', held: 'The fires are burning', lost: 'The pass is dark', lostSub: 'They carried you into the hut, and nobody came down the pass that night.', home: 'Back down the pass', go: 'Stand at a fire to bring it back!', big: 'She puts the lights out', more: 'More eyes, out in the dark.' },
    mood: 'snownight', road: [[0, -12], [0.8, -2], [-0.6, 9], [1, 20], [0, 32]],
    dress: { props: [['cottage', 0, -13.6, { h: 7.4 }], ['log', -5.6, -11.4, { w: 2.2, rot: 0.2 }], ['log', -5.4, -10.4, { w: 2, rot: 0.1 }], ['bench', 5, -10.8, { w: 2.2, rot: -0.1 }], ['lantern', 2.5, -10.2, { h: 2.2 }], ['firepit', -9.5, -5.5, { h: 1.7 }], ['firepit', 9.5, -5.5, { h: 1.7 }], ['firepit', -7.5, 5.5, { h: 1.7 }], ['firepit', 7.5, 5.5, { h: 1.7 }]] },
    block: [[0, -14.8, 7, 4.2]], // the hut
    fires: [[-7.5, 5.5], [7.5, 5.5], [-9.5, -5.5], [9.5, -5.5]], // the last is the apprentice's: she does not leave it
    fire: { r: 3.4, drain: 0.055, warm: 0.5, tend: 0.05, at: 0.55, keeper: 'liv', least: 0.3, heal: 0.02 }, // how near you have to be; what each of them takes from it in a second; what you give back, and one of the locals; the share of them that go for the fires; whose never quite goes out; what a fire gives back to whoever stands by it, of their health, a second
    band: [
      { id: 'sigrun', name: 'Sigrun', cls: 'mage', gender: 'f', rar: 3, post: [0, 1.8], k: 3.2, hp: 2.6, lead: true },
      { id: 'torvald', name: 'Torvald', cls: 'warrior', gender: 'm', rar: 2, post: [-5, 3.6], k: 2, hp: 1.6 },
      { id: 'jorn', name: 'Jorn', cls: 'rogue', gender: 'm', rar: 1, post: [5.2, 3.6], k: 1.8, hp: 1.1 },
      { id: 'eskil', name: 'Eskil', cls: 'archer', gender: 'm', rar: 1, post: [-7.4, -4.2], k: 1.6, hp: 1 },
      { id: 'liv', name: 'Liv', cls: 'mage', gender: 'f', rar: 0, post: [7.6, -4.4], k: 1.3, hp: 1 },
    ],
    watch: [
      { t: 0, view: [0, -1, 1.02, 0.4], wave: [7, 0, 14, 11, 0.3], go: 1 },
      { t: 0.5, say: ['', 'Four fires burn on the White Pass every winter, so that anybody who is still out there can find the way down.'] },
      { t: 4.4, view: ['sigrun', 0.56, 0.5], turn: 'sigrun', act: { sigrun: 'nod' }, say: ['sigrun', "No, no, you've been walking all day. Sit down and finish your soup. This is what we're here for."] },
      { t: 7.8, view: ['band', 0.74, 0.46], go: 13, say: ['torvald', "Seven of them! I'll hold the front two, and the rest of you can fight over what's left!"] },
      { t: 15.4, view: ['liv', 0.56, 0.5], go: 7, act: { liv: 'clap', torvald: 'laugh', sigrun: 'nod', jorn: 'proud' }, say: ['liv', "Is that... was that seven? My hands won't stop shaking. But look, all four are still lit!"] },
      { t: 18.6, view: [-6.6, 4.6, 0.5, 0.52], fire: 0, say: ['jorn', "Liv... the one by the rocks has just gone out."] },
      { t: 21.2, view: [0, 8, 1.02, 0.44], wave: [28, 0, 21, 20, 1], say: ['sigrun', "That wasn't the wind. Backs to the fires! Keep them lit, whatever else happens!"] },
      { t: 24.8, view: ['torvald', 0.6, 0.48], go: 4, fall: 'torvald', fire: 1, say: ['eskil', "Torvald's hurt! I can't see them any more, I can't see what I'm shooting at!"] },
      { t: 28.2, view: ['liv', 0.52, 0.5], fall: 'jorn', fire: 2, act: { liv: 'no' }, say: ['liv', "I'm not leaving mine! I'm not! There are still people out there!"] },
      { t: 31.2, view: ['sigrun', 0.56, 0.5], turn: 'sigrun', act: { sigrun: 'wave' }, say: ['sigrun', "I told you to sit down, and I was wrong. Please, get up and help her! That's the last one!"] },
      { t: 35.2, end: true },
    ],
    fight: [{ n: 16, at: 12, vs: 0.25 }, { n: 20, at: 7, vs: 0.25 }, { n: 22, at: 7, vs: 0.25 }],
    from: [[0, 22, 12], [-22, 6, 8], [22, 6, 8]],
    foes: ['wolf', 'wolf', 'shaman', 'wolf', 'wolf'], hp: 2, bite: 2,
    barks: [[3, 'liv', "Stand by it! It comes back if somebody's standing by it!"], [18, 'eskil', 'I can see! Keep that one going, I can see again!'], [40, 'sigrun', "Liv, are you watching this? This is what I've been trying to tell you about."], [58, 'liv', "I'm watching! I'm watching and I'm keeping mine lit!"]],
    big: { type: 'shaman', name: 'The Long Breath', hp: 26, size: 1.7, dmg: 1, from: [0, 20], share: 0.12, breath: { every: 8, take: 0.45 }, // she breathes in, and every fire goes low
      say: ['sigrun', "It's her, she's the one who's been doing it. Stay by the fires and leave her to me!"], after: ['sigrun', "I can't get near her! Every time she breathes in, they all go down. You'll have to do it!"], last: 'Hush now. Hush... the little one has only just gone off.' },
    pay: { exp: 0.6, gold: 1600 },
  },
  // (2.119.0) Level 72. One man, and he is a master: he fells twelve without moving his feet, and then he runs out of arrows. They come down out of the storm in long dives, right across the cliff, and can be struck once they have landed
  roof: {
    name: 'The Storm Bell', look: 'spire', level: 72, radius: 27, quest: 'stormbell', song: 'l_fight', start: [2.6, -6.2], gather: [0, -5.2], role: ['Master of the Bow', 'Master of the Bow'],
    sub: 'Be his arrows',
    words: { team: 'Kestrel Vane', all: 'masters', held: 'Everybody is in', lost: 'The bell never rang', lostSub: 'They set you down at the foot of the cliff, quite gently, and went back up.', home: 'Back down the cliff', go: 'He has no arrows left. Go!', big: 'The last one still out', more: 'More of them, out of the cloud.' },
    mood: 'stormlight', road: [[0, -12], [0.6, -4], [-0.5, 6], [0, 14]],
    dress: { props: [['stormbell', 0, -9.8, { h: 5.6 }], ['lantern', -4.2, -9, { h: 2.2 }], ['lantern', 4.2, -9, { h: 2.2 }], ['standingstone', -14, -8, { h: 4.4, rot: 0.3 }], ['standingstone', 14.6, -6.4, { h: 3.8, rot: -0.5 }], ['standingstone', -16, 9, { h: 3.4, rot: 1.1 }]] },
    block: [[0, -9.8, 2.5, 1.3]],
    band: [{ id: 'kestrel', name: 'Kestrel Vane', cls: 'archer', gender: 'm', rar: 4, body: 'f_kestrel', post: [-0.6, -2.6], k: 13, hp: 6, lead: true }],
    watch: [
      { t: 0, view: ['kestrel', 0.6, 0.5], wave: [12, 0, 15, 14, 0.3], go: 1 },
      { t: 0.5, say: ['', 'Three people were carried off the cliff road this week, up into the storm. Kestrel Vane has gone up after them by himself.'] },
      { t: 4.6, view: [0, 1.6, 0.86, 0.44], turn: 'kestrel', say: ['kestrel', "I did tell Wren not to send anybody. Well, since you're here. Stay back there, and watch my hands."] },
      { t: 8.2, view: [0, 2.6, 0.84, 0.44], go: 20, say: ['kestrel', 'Twelve of them. Breathe out. Now.'] },
      { t: 16.6, view: ['kestrel', 0.52, 0.5], act: { kestrel: 'proud' }, say: ['kestrel', "Twelve. And I didn't blink once. You may tell the others that, if they ask."] },
      { t: 19.8, view: [0, 5, 1.02, 0.44], wave: [34, 0, 19, 20, 0.9], say: ['kestrel', "Oh. That's a good deal more than twelve."] },
      { t: 23, view: [0, 1.4, 0.8, 0.46], say: ['kestrel', "Left. Left again. Down! That's thirty arrows gone. I have nine, no, eight..."] },
      { t: 27, view: ['kestrel', 0.5, 0.5], spent: 'kestrel', act: { kestrel: 'no' }, say: ['kestrel', "...and that was the last one. Forty years, and I've never once been out of arrows."] },
      { t: 30.6, view: ['kestrel', 0.5, 0.5], turn: 'kestrel', act: { kestrel: 'wave' }, say: ['kestrel', "You'll have to be my arrows, then. Go on! And whatever else you do, look up!"] },
      { t: 34.4, end: true },
    ],
    fight: [{ n: 15, at: 14, vs: 0.1 }, { n: 18, at: 8, vs: 0.1 }, { n: 20, at: 8, vs: 0.1 }, { n: 22, at: 7, vs: 0.1 }],
    from: [[0, 19, 16], [-20, 2, 10], [20, 2, 10]],
    foes: ['stormfetch', 'stormfetch', 'wraith', 'stormfetch'], hp: 3, bite: 2.2,
    barks: [[3, 'kestrel', "They have to land after every dive, and that's when you have them!"], [20, 'kestrel', "Block one as it comes, and it'll fall right at your feet!"], [42, 'kestrel', "You blinked. I saw it, and do you know, it doesn't matter in the least."], [60, 'kestrel', "I've found six of my arrows. Carry on, you don't need me, but it makes me feel better."]],
    found: [60, 6], // at so many of yours he is shooting again, so much as strong as an ordinary local
    big: { type: 'stormfetch', name: 'The Last Ringer', hp: 34, size: 1.7, dmg: 1.2, from: [0, 18], share: 0, say: ['kestrel', "That one's been circling the whole time. I think it's been counting us."], last: 'All in... is everybody in? Is everybody in, before the storm?' },
    pay: { exp: 0.6, gold: 2600 },
  },
  // (2.120.0) Level 95. The five masters together, the best there are, and the Queen's own guard on the last stair. Each of them stays behind to hold a landing, and the hero goes on, until there is nobody left to go on with
  stair: {
    name: 'The Last Stair', look: 'asterfell', level: 95, radius: 34, quest: 'laststair', song: 'l_fight', start: [-27, 2.4], face: 0, shift: [-8, 0], gather: [19, -6.4],
    sub: 'Go on up, and do not stop',
    words: { team: 'The five masters', all: 'masters', best: 'the best there are', held: 'The way up is open', lost: 'Nobody is to wake her', lostSub: 'They walked you back down to the foot of the stair, one on each side, and nobody raised a hand to you.', home: 'Down the stair', go: 'They hold the landings. You go on!', big: "The Queen's own captain", more: 'The guard on the next landing.' },
    mood: 'laststair', road: [[-38, 2], [-20, 1], [-6, 1.4], [8, 0.4], [22, 0], [34, 0]],
    dress: { wall: { z: -14.4, x: 0, from: -50, to: 50, gap: 3.1, scale: 1.6 }, gate: [0, -14.4, 5.2, 5.2],
      fires: [[-13, -11.2, 1.05, 1], [-13, 12.4, 1.05, 1], [-2, -11.2, 1.05, 1], [-2, 12.4, 1.05, 1], [9, -11.2, 1.05, 1], [9, 12.4, 1.05, 1], [20, -11.2, 1.05, 1], [20, 12.4, 1.05, 1]],
      props: [-13, -2, 9, 20].flatMap((x) => [['firepit', x, -11.2, { h: 1.6 }], ['firepit', x, 12.4, { h: 1.6 }], ['banner', x - 2.4, -12, { h: 5, tint: 0xd8c07a, tintBy: 0.75 }], ['banner', x + 2.4, -12, { h: 5, tint: 0xd8c07a, tintBy: 0.75 }]]) },
    band: [
      { id: 'ysolde', name: 'Dame Ysolde', cls: 'warrior', gender: 'f', rar: 4, body: 'f_ysolde', kit: 'captain', post: [-18, 1], k: 6, hp: 5, lead: true },
      { id: 'sable', name: 'Sable', cls: 'rogue', gender: 'f', rar: 4, body: 'f_sable', kit: 'blades', post: [-18.6, -3.4], k: 5, hp: 3 },
      { id: 'halvard', name: 'Halvard', cls: 'mage', gender: 'm', rar: 4, body: 'f_halvard', kit: 'keeper', post: [-22, -1.6], k: 5, hp: 3 },
      { id: 'kestrel', name: 'Kestrel Vane', cls: 'archer', gender: 'm', rar: 4, body: 'f_kestrel', kit: 'hawk', post: [-22.4, 5], k: 5, hp: 3 },
      { id: 'bellamy', name: 'Matron Bellamy', cls: 'mage', gender: 'f', rar: 4, body: 'f_seer', kit: 'matron', post: [-23.4, 1.8], k: 2.5, hp: 3 },
    ],
    watch: [
      { t: 0, view: [-18, 0.6, 1, 0.4], wave: [16, -7.5, 0, 15, 0.12], go: 1 },
      { t: 0.5, say: ['', "Four landings, and the Queen's own guard on every one of them. Nobody has come up this stair in nineteen years."] },
      { t: 4.4, view: ['ysolde', 0.56, 0.5], turn: 'ysolde', say: ['ysolde', "I trained every one of these people. Let me go first, please. I think they deserve that much."] },
      { t: 7.6, view: ['band', 0.78, 0.46], go: 18, say: ['sable', 'Try and keep up, Halvard.'] },
      { t: 13.6, view: ['halvard', 0.56, 0.5], go: 7, act: { halvard: 'sigh', sable: 'laugh', kestrel: 'nod', ysolde: 'nod' }, say: ['halvard', "There. That's the first of them. I should like to sit down now, if nobody minds."] },
      { t: 17, view: [-8, 0, 1.02, 0.44], wave: [38, 0, 0, 20, 2.6], say: ['kestrel', 'Nobody is sitting down.'] },
      { t: 20, view: [-15, 0.4, 0.84, 0.44], go: 5, say: ['ysolde', "Lock your shields to mine! They're good. Of course they're good, I taught them!"] },
      { t: 24, view: ['halvard', 0.56, 0.5], fall: 'halvard', say: ['bellamy', "Halvard's hurt, and he'd better stay on that knee. Sable, stand still, I can't mend you while you're moving!"] },
      { t: 27.8, view: ['kestrel', 0.58, 0.5], fall: 'kestrel', say: ['sable', "We could do this all night, and we still wouldn't be one step higher!"] },
      { t: 31, view: ['ysolde', 0.56, 0.5], turn: 'ysolde', act: { ysolde: 'wave' }, say: ['ysolde', "Then it has to be you! We'll hold a landing each. Go on up, and don't stop, and don't look round for us!"] },
      { t: 35.2, end: true },
    ],
    raise: [4, 'bellamy'], // at so many of yours, the matron has the fallen on their feet again
    stages: [ // each landing: who keeps it (`cap`), how many with him, and who stays behind on it once it is taken
      { x: -13, n: 0, cap: { type: 'courtguard', name: 'Keeper of the First Landing', hp: 14 }, stay: 'sable', say: ['sable', "This one's mine. Go on! I've always wanted to say that to somebody."] },
      { x: -2, n: 20, cap: { type: 'courtguard', name: 'Keeper of the Second Landing', hp: 18 }, stay: 'halvard', say: ['halvard', "I'll stop here. No, it's quite all right. This is where a teacher gets to, and then you go on."] },
      { x: 9, n: 24, cap: { type: 'courtguard', name: 'Keeper of the Third Landing', hp: 22 }, stay: 'kestrel', say: ['kestrel', "Off you go. I shall be looking up the whole time."] },
      { x: 20, n: 26, cap: { type: 'courtguard', name: 'Keeper of the Fourth Landing', hp: 26 }, stay: 'ysolde', say: ['ysolde', "I can't go any further with you. There's one more, and he was the best of them. Be kind to him."] },
    ],
    fight: [], from: [[29, 0, 12]],
    foes: ['knight', 'grunt', 'knight', 'shaman', 'grunt'], hp: 2.6, bite: 2.2,
    barks: [[4, 'bellamy', "Up, both of you. I haven't finished with you, and neither has anybody else."], [30, 'kestrel', "Don't look round! We're quite all right! Mostly!"], [55, 'bellamy', "Sable's holding. They're all holding. You see to your end of it."]],
    big: { type: 'courtguard', name: 'The Captain of the Guard', hp: 60, size: 1.35, dmg: 1.1, from: [28, 0], share: 0, last: "Nobody is to wake... oh. It's you, isn't it? You've got so tall." },
    pay: { exp: 0.6, gold: 5000 },
  },
  // (2.123.0) Level 108, at Brinemark. People with a net and not much else, and a fifth kind of fight: they throw it over the thickest of the crowd, and what is under it cannot move and takes more (`net`). They hold, and the hero strikes
  tide: {
    name: 'The Slipway', look: 'tidewrack', level: 108, radius: 30, quest: 'sm_supper', song: 'l_fight', start: [1.6, -8.6], dry: true, cloth: 0.5, role: ['Skipper of the Brinemark boats', 'Of the Brinemark boats'],
    sub: 'Hold the slipway with the net',
    words: { team: 'The boats, all four', all: 'boats', held: 'The slipway is held', lost: 'They walked past you', lostSub: 'They went up through the town, trying every door. By the morning they were gone.', home: 'Back up to the town', go: 'Get in front of the net. Go!', big: 'He has the bell', more: 'More of them, out of the water.' },
    mood: 'bluehour', road: [[0, -15], [0.4, -6], [-0.5, 4], [0, 14]],
    net: { first: 5, every: 8.5, r: 4.8, hold: 3.4, more: 0.7 },
    dress: { surf: { z: 15 }, slip: { w: 13, from: -14, to: 20 }, homes: [['home_a_blue', -13.5, -20, 0.25, 9], ['tavern_blue', -2.5, -22, 0, 11], ['home_b_blue', 9.5, -20.5, -0.2, 9], ['home_a_blue', 20, -17, -0.6, 9], ['home_b_blue', -23, -16, 0.7, 9]], fires: [[-6.6, -9.6, 1.05, 0.9], [6.6, -9.6, 1.05, 0.9]],
      props: [['firepit', -6.6, -9.6, { h: 1.6 }], ['firepit', 6.6, -9.6, { h: 1.6 }], ['dock', -13.5, 11, { w: 9, rot: 1.57 }], ['dock', 13.5, 11, { w: 9, rot: 1.57 }], ['ghostship', 9, 25, { w: 17, rot: 0.5 }], ['lantern', -12.5, 4.5, { h: 2.4 }], ['lantern', 12.5, 4.5, { h: 2.4 }], ['bench', -10.5, -10, { w: 2.2, rot: 0.2 }]] },
    band: [
      { id: 'bess', name: 'Skipper Bess', cls: 'warrior', gender: 'f', rar: 2, body: 'f_bess', post: [0, -1.6], k: 3.4, hp: 3, lead: true },
      { id: 'pol', name: 'Old Pol', cls: 'warrior', gender: 'm', rar: 1, body: 'f_pol', post: [4.6, -2.2], k: 1.6, hp: 1.3 },
      { id: 'jem', name: 'Jem', cls: 'rogue', gender: 'm', rar: 1, body: 'f_jem', post: [-4.6, -2.2], k: 1.8, hp: 1.2 },
      { id: 'wat', name: 'Wat', cls: 'archer', gender: 'm', rar: 1, body: 'f_wat', post: [-1.8, -6.2], k: 1.3, hp: 1 },
    ],
    watch: [
      { t: 0, view: [0, 4.8, 1.12, 0.42], wave: [7, 0, 18.5, 5, 0.3], go: 2 },
      { t: 0.5, say: ['', 'At low water the drowned come up the beach at Brinemark, and they walk towards the town as if they were going home.'] },
      { t: 4.9, view: ['bess', 0.58, 0.5], say: ['bess', "Seven tonight. Jem, Pol, take the ends of it. Let them walk right onto it, and... haul!"] },
      { t: 6.6, view: [0, 3.4, 0.74, 0.44], net: [0, 3.2], go: 60 },
      { t: 12.1, view: ['jem', 0.44, 0.52], act: { jem: 'proud', pol: 'laugh', wat: 'clap', bess: 'nod' }, say: ['jem', "Is that all of them? Give me a second. ...Skipper, not one of them got past us!"] },
      { t: 15.3, view: ['pol', 0.44, 0.52], act: { pol: 'nod' }, say: ['pol', "Hold on, let me breathe. Forty years, and that net's never once let me down."] },
      { t: 18.1, view: [0, 9, 1.05, 0.42], go: 3, say: ['', "Out past the wrecks, in the dark, a ship's bell begins to ring."] },
      { t: 21.2, wave: [34, 0, 15, 20, 0.85], view: [0, 7, 1.04, 0.42], say: ['wat', "That's the Margery's bell. Skipper, she's at the bottom of the bay. Who's ringing it?"] },
      { t: 24.8, view: [0, 1, 0.8, 0.46], net: [3.6, 3], go: 7, say: ['pol', "There's too many on the line! It's going to go. Let go of it, Jem, let go!"] },
      { t: 28, view: ['jem', 0.56, 0.5], fall: 'pol', say: ['jem', "Pol's hurt! Skipper, I can't hold this by myself!"] },
      { t: 31, view: ['bess', 0.52, 0.5], fall: 'jem', turn: 'bess', say: ['bess', "You! Can you fight? Then get in front of us. We'll throw it and you hit them, and don't you stop until that bell does!"] },
      { t: 34.8, end: true },
    ],
    fight: [{ n: 16, at: 12, vs: 0.3 }, { n: 20, at: 8, vs: 0.3 }, { n: 22, at: 7, vs: 0.3 }],
    from: [[0, 15, 20], [-18, 12, 8], [18, 12, 8]],
    foes: ['brineborn', 'brineborn', 'tidewife', 'brineborn'], hp: 140, bite: 1.1,
    barks: [[4, 'jem', "When the net's on them, hit them! They can't do a thing under there!"], [20, 'bess', "Bring them together if you can! I can only throw it where they're thick!"], [38, 'pol', "I'm all right. I'm only sitting down because I want to."], [54, 'wat', "That bell's slowing down. It is, isn't it? It's slowing down!"]],
    big: { type: 'brineborn', name: "The Margery's Mate", hp: 10, size: 1.6, dmg: 1.4, from: [0, 15], share: 0.25, say: ['bess', "That's him. He's the one with the bell. This one's mine!"], after: ['bess', "He's too heavy for me. You finish it!"], last: 'Are we late? She said that she would keep it warm.' },
    pay: { exp: 0.5, gold: 5200 },
  },
  // (2.124.0) Level 176, in the Tear Glade, a year after the Iron Hounds stood in front of somebody who could hardly stand. A sixth kind of fight: one of them is sewing the tear shut and can do nothing else, and he has to be let be (`guard`). They keep coming for as long as it is open
  line: {
    name: 'The Tear Glade', look: 'glade', lacuna: true, level: 176, radius: 32, quest: 'l_line', song: 'l_fight', start: [-9.5, 3.4], face: 0, shift: [-3, 0], gather: [11.4, -3.4], role: ['Leader of the Iron Hounds', 'Of the Iron Hounds'],
    sub: 'Keep them off Sorrel',
    words: { team: 'The Hounds, all four', all: 'Hounds', held: 'The line held', lost: 'The line broke', lostSub: 'Rowan carried you home on his back, and Sorrel walked behind and never said a word. The tear is still open.', home: 'Back to Sunmere', go: 'He sews while nobody is on him!', big: 'He steps through the last of it', more: 'More of them, out of the tear.' },
    mood: 'bluehour', road: [[-34, 2], [-16, 1], [-3, 1], [9, -3], [14, -7]],
    guard: { id: 'sorrel', r: 3.2, secs: 32, at: 0.45, done: ['sorrel', "Got it! It's pulling them back in! All of them, look!"], say: [[0.3, 'sorrel', "Yes! Keep them off me, just like that, and I can have this done!"], [0.66, 'sorrel', "That's the worst of it! It's pulling back, and I am pulling harder!"]] },
    dress: { tear: { x: 12.5, z: -7, h: 5.8, w: 2.7, rot: -0.35 }, props: [['lantern', -12, -6.5, { h: 2.2 }], ['lantern', -6.5, 7.5, { h: 2.2 }], ['log', -12.5, 5.6, { w: 2.4, rot: 0.5 }], ['lantern', 5.5, 8.4, { h: 2.2 }]] },
    band: [
      { id: 'rowan', name: 'Rowan', cls: 'warrior', gender: 'm', rar: 3, body: 'f_rowan', post: [2.6, 0], k: 3, hp: 4, lead: true },
      { id: 'juni', name: 'Juni', cls: 'archer', gender: 'f', rar: 2, body: 'f_juni', post: [-3.4, 4], k: 2, hp: 1.6 },
      { id: 'ilse', name: 'Ilse', cls: 'mage', gender: 'f', rar: 2, body: 'f_ilse', kit: 'matron', post: [-6, 0.4], k: 1.2, hp: 1.8 },
      { id: 'sorrel', name: 'Sorrel', cls: 'mage', gender: 'm', rar: 2, body: 'f_sorrel', post: [-2.6, -4.6], k: 2, hp: 3 },
    ],
    watch: [
      { t: 0, view: [3.4, -2, 1.06, 0.42], wave: [8, 13.5, -4, 8, 0.1], go: 1 },
      { t: 0.5, say: ['', 'A year ago, in this same hollow, the Iron Hounds stood in front of a stranger who could barely stand.'] },
      { t: 4.6, view: ['rowan', 0.58, 0.5], turn: 'rowan', say: ['rowan', "Same places as last time! Sorrel, you sew. Ilse, stay by our friend. Juni, you're with me!"] },
      { t: 7.8, view: ['band', 0.76, 0.46], go: 22 },
      { t: 14.2, view: ['juni', 0.56, 0.5], go: 7, act: { juni: 'proud', rowan: 'laugh', ilse: 'sigh' }, say: ['juni', "Eight! Are we all still standing? It took us all morning to beat five wolves once!"] },
      { t: 17, view: ['ilse', 0.56, 0.5], act: { ilse: 'no' }, say: ['ilse', "Don't shout about it, Juni. You'll wake up whatever's next."] },
      { t: 19.7, view: [6, -3, 1.04, 0.42], wave: [36, 13.5, -3, 16, 1.4], say: ['sorrel', "Rowan? I don't want to worry anybody, but something's pulling on the other end of this."] },
      { t: 23.7, view: [3, -1, 0.84, 0.46], go: 5, say: ['rowan', "That's the whole front row! Close up, all of you! Nobody gets past us!"] },
      { t: 26.8, view: ['ilse', 0.58, 0.5], fall: 'juni', say: ['ilse', "Juni's hurt! They're going for Sorrel, Rowan, and I can't be in two places!"] },
      { t: 30.4, view: ['rowan', 0.56, 0.5], fall: 'rowan', turn: 'rowan', say: ['rowan', "I know I said to stay behind us. I've said it every day for a year. ...Would you go in front, please?"] },
      { t: 35.2, end: true },
    ],
    raise: [34, 'ilse'],
    fight: [{ n: 18, at: 14, vs: 0.3 }, { n: 20, at: 12, vs: 0.3 }, { n: 22, at: 10, vs: 0.3 }], // (and the last again, for as long as the tear is open)
    from: [[13.5, -3, 12], [25, 7, 10], [13.5, -3, 12]],
    foes: ['thrall', 'thrall', 'acolyte', 'thrall', 'ashwolf'], hp: 420, bite: 2,
    barks: [[5, 'sorrel', "I can't sew with somebody standing on my foot! Get them off me, please!"], [22, 'ilse', "I've mended that arm forty times this year, and I had no idea that it could do that."], [36, 'juni', "I'm up! What did I miss? ...Oh. Oh, wow."]],
    big: { type: 'breachcaptain', name: 'The Voice at the Door', hp: 2.4, size: 1.25, dmg: 1.1, from: [13, -3], share: 0, say: ['rowan', "He's the one who's been pulling. I can't get up yet, so he's all yours!"], last: "She told us not to hurt you. She said that you would come by yourself." },
    pay: { exp: 0.5, gold: 30000 },
  },
};
export const BATTLE_IDS = Object.keys(BATTLES);
/**
 * (2.116.0) How each of them strikes. Ko Ko, 1 January 2027: "please make sure the animations are good". It was one and the same little swing, begun as the blow had already landed. Each has a round of blows of their own now, and every one is wound up
 * for (`wind` seconds: the body draws back, render/rigged.js) before it lands. `move`: the body's move; `x`: how hard, beside an even blow (each round comes to about 1); `all`: it goes round and catches everybody near; `in`: they step into it.
 */
export const FORMS = {
  warrior: [{ move: 'iaiA', wind: 0.26, x: 0.8 }, { move: 'iaiB', wind: 0.24, x: 0.8 }, { move: 'cone', wind: 0.46, x: 1.4 }],
  captain: [{ move: 'iaiA', wind: 0.24, x: 0.8 }, { move: 'moonSpin', wind: 0.34, x: 0.9, all: 2.6 }, { move: 'iaiB', wind: 0.22, x: 0.8 }, { move: 'cone', wind: 0.42, x: 1.5 }],
  rogue: [{ move: 'strike', wind: 0.28, x: 1 }, { move: 'line', wind: 0.26, x: 0.9 }, { move: 'nova', wind: 0.34, x: 1.1, all: 2.2 }],
  archer: [{ move: 'line', wind: 0.5, x: 1 }, { move: 'line', wind: 0.42, x: 0.8 }, { move: 'deadeye', wind: 0.7, x: 1.2 }],
  mage: [{ move: 'bolt', wind: 0.4, x: 1 }, { move: 'cone', wind: 0.5, x: 1 }],
  hawk: [{ move: 'line', wind: 0.2, x: 1, every: 0.52 }, { move: 'bolt', wind: 0.18, x: 1, every: 0.46 }, { move: 'line', wind: 0.2, x: 1, every: 0.5 }, { move: 'deadeye', wind: 0.34, x: 1.3, every: 0.8 }], // (2.119.0) a master: two in a second, and every one finds its mark
  blades: [{ move: 'strike', wind: 0.16, x: 0.9, every: 0.5 }, { move: 'line', wind: 0.16, x: 0.9, every: 0.5 }, { move: 'nova', wind: 0.24, x: 1.2, all: 2.8, every: 0.7 }], // (2.120.0)
  matron: [{ move: 'bolt', wind: 0.4, x: 0.8, heal: 0.16 }, { move: 'cone', wind: 0.5, x: 1, heal: 0.2 }], // every blow of hers mends whoever needs it most
  keeper: [{ move: 'bolt', wind: 0.36, x: 0.8 }, { move: 'bolt', wind: 0.34, x: 0.8 }, { move: 'cone', wind: 0.5, x: 1.4 }],
};
const LEADS = { mage: 'keeper', archer: 'hawk' };
export const FOE_WIND = 0.5; // seconds one of the enemy draws back before a blow at the locals
const r2 = (v) => Math.round(v * 100) / 100, dist = (a, b) => dHypot(a.x - b.x, a.z - b.z);

/** The ground of a battle: open, the wall and its gate at the north, a few trees at the far edge. */
export function buildBattleMap(D) {
  const B = BATTLES[D.battle] || BATTLES.dusk, L = MAPS[B.look] || MAPS.greenwood;
  const def = { name: B.name, theme: L.theme, radius: B.radius, level: B.level, levelSpan: 0, roster: {}, spawns: 0, trees: 26, rocks: 5, houses: 0, boss: null, portals: [{ to: MAPS[D.from] ? D.from : 'town', angle: (B.face ?? Math.PI / 2) + Math.PI }] };
  const map = buildMap('delve', { def, key: `battle:${D.battle}` }); map.id = 'delve'; map.realm = true; map.battle = D.battle; map.dress = B.dress; map.mood = B.mood; map.road = B.road; map.song = B.song; map.portals = []; map.dry = !!B.dry;
  const clear = (o) => Math.abs(o.x) < (B.face === 0 ? 31 : 25) && o.z > -15 && o.z < (B.face === 0 ? 15 : 24); map.obstacles = map.obstacles.filter((o) => o.kind !== 'npc' && !clear(o) && o.z > -16); map.centre = { x: B.start[0], z: B.start[1], facing: B.face ?? Math.PI / 2 };
  if (B.dress.wall) map.obstacles.push({ kind: 'none', shape: 'box', x: 0, z: -14.6, hw: 34, hd: 1.6, rot: 0, r: 35 }); for (const [x, z, hw, hd] of B.block || []) map.obstacles.push({ kind: 'none', shape: 'box', x, z, hw, hd, rot: 0, r: dHypot(hw, hd) });
  return map;
}

export const battleMethods = {
  /** Why it cannot be gone to now (null when it can). */
  battleWhy(id, p = this.player) {
    const B = BATTLES[id]; if (!B || this.mode !== 'explore' || this.trial) return 'Not here.'; if (p.level < B.level) return `${B.name} is for level ${B.level}.`;
    if (!this.travelHook && this.heroes.length > 1) return 'This is one for you alone. Go from a game of your own, or from the server world.'; if (p.dead) return 'Not while you are down.'; if (this.realm) return null;
    const M = this.map && MAPS[this.map.id]; if (this.delve || this.instanced() || !M || (M.lacuna && !B.lacuna) || this.map.id === 'gauntlet') return 'You cannot hear the bell from here.';
    if (!this.map.safe && this.enemies.some((e) => !e.dead && !e.ally && e.aggro && dHypot(e.x - p.x, e.z - p.z) < 16)) return 'Not in a fight: shake them off first.';
    const st = B.quest && p.quests[B.quest]; return st && (st.s === 'active' || st.s === 'ready' || st.s === 'done') ? null : 'Nobody has asked you to, yet.';
  },
  enterBattle(id) {
    const why = this.battleWhy(id); if (why) { this.emit('battleNo', { why, hero: this.cur.pid }); return false; } const from = this.delve ? this.delve.from : this.map.id;
    this.goMap('delve', from, { delve: { realm: true, need: BATTLES[id].level, battle: id, tier: 1, rooms: 1, room: 0, route: [0], seed: 7, state: 'hold', clock: 0, lvl: BATTLES[id].level, from } }); return true;
  },
  /** (2.116.0) Gathered for the talk afterwards, while the picture is dark: they stand in front of the gate, and you in front of them, so that everybody's face is seen. */
  battleGather() {
    const D = this.delve; if (!D || !D.battle || D.state !== 'done' || !D.won) return; const B = BATTLES[D.battle], [gx, gz] = B.gather || [0, -7.2], L = [...D.band].sort((a, b) => (b.lead ? 1 : 0) - (a.lead ? 1 : 0));
    L.forEach((f, i) => { const s = i % 2 ? -1 : 1, k = Math.ceil(i / 2); f.post = [gx + s * k * 2, gz - k * 0.45]; f.x = f.px = f.post[0]; f.z = f.pz = f.post[1]; f.facing = Math.PI / 2; D.sx = D.sz = 0; f.moving = false; f.tid = 0; f.windT = 0; });
    const p = this.player, mate = Math.max(0, this.heroes.findIndex((h) => h === this.cur)); p.x = p.px = gx + 1.5 + mate * 1.4; p.z = p.pz = gz + 3.5; p.facing = -Math.PI / 2; p.moveTarget = null; p.targetId = null; p.autoAcquire = false;
  },
  battleLeave() { const D = this.delve; if (!D || !D.battle || !this.map || this.map.id !== 'delve') return; const to = MAPS[D.from] ? D.from : 'town'; if (this.travelHook) this.goMap(to, 'delve'); else this.loadMap(to, 'delve'); },
  battleAgain() { const D = this.delve; if (!D || !D.battle || D.state !== 'done' || D.won) return; this.delve = { realm: true, need: D.need, night: D.night, team: this.heroes.length, battle: D.battle, tier: 1, rooms: 1, room: 0, route: [0], seed: 7, state: 'hold', clock: 0, lvl: D.lvl, from: D.from }; this.loadMap('delve', D.from); this.battleSpawn(); this.battleSkip(); },
  /** (2.121.0) Whoever has just come in, the one who was asked or a friend from their party: their place by the gate, and their three lives. */
  battleJoin() {
    const D = this.delve, B = BATTLES[D.battle]; this.heroes.forEach((h, i) => { const q = h.player, k = i ? (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 1.5 : 0; if (!q || D.inHere.includes(h.pid || 0)) return; D.inHere.push(h.pid || 0);
      q.livesMap = 'delve'; q.bossLives = BATTLE.lives; q.bossRevive = false; q.dead = false; q.hp = Math.max(q.hp, 1); q.facing = B.face ?? Math.PI / 2; q.x = q.px = B.start[0] + (B.face === 0 ? 0 : k); q.z = q.pz = B.start[1] + (B.face === 0 ? k : 0); });
  },
  /** Their screen is up: when everybody's is, it begins. */
  battleReady() { const D = this.delve; if (!D || !D.battle || D.state !== 'hold') return; const pid = this.cur ? this.cur.pid || 0 : 0; D.up = D.up || []; if (!D.up.includes(pid)) D.up.push(pid); if (this.heroes.every((h) => D.up.includes(h.pid || 0))) { D.clock = 1e6; if (D.night) this.battleSkip(); /* (no scene before a night on the watch) */ } },
  battleSpawn() {
    const D = this.delve, B = BATTLES[D.battle]; D.rng = this.streamRng('battle', 11);
    D.team = Math.max(1, D.team || 1, this.heroes.length); D.inHere = []; this.battleJoin();
    const q = this.spawnEnemy('grunt', { x: 0, z: 0, level: D.lvl }); D.hp1 = (q ? q.maxHp * B.hp : 100) * (1 + BATTLE.friend * (D.team - 1)); this.enemies = []; if (q) this.events = this.events.filter((ev) => !(ev.type === 'spawn' && ev.id === q.id)); // what an ordinary one has here
    if (D.night) D.hp1 *= nightHp(D.battle, D.lvl);
    D.band = B.band.map((b) => { const hp = Math.round(D.hp1 * 2.4 * b.hp); return { id: b.id, name: b.name, cls: b.cls, gender: b.gender, rar: b.rar, body: b.body, kit: b.kit, lead: !!b.lead, x: b.post[0], z: b.post[1], px: b.post[0], pz: b.post[1], post: b.post, facing: B.face ?? Math.PI / 2, hp, maxHp: hp, k: b.k * (nightK(D).band || 1), far: b.cls === 'archer' || b.cls === 'mage', atkT: D.rng(), down: false, moving: false }; });
    D.at = 0; D.lot = -1; D.mine = 0; D.theirs = 0; D.base = 0; D.felled = []; D.out = []; D.said = 0; D.all = B.fight.reduce((n, f) => n + lot(D, f.n), 0) + (B.drums ? (B.drums.length - 1) * lot(D, B.call.n) * B.call.times : 0) + (B.stages || []).reduce((n, s) => n + (s.n ? lot(D, s.n) : 0) + 1, 0);
    D.go = BATTLE.leash; D.sx = D.sz = 0; if (B.drums) { D.drums = B.drums.map((q, i) => this.battleDrum(q, i)); D.callT = B.call.every * 0.5; D.beatT = 0; } if (B.fires) { D.fires = B.fires.map(() => 1); D.lit = B.fires.length; D.breathT = 3; }
    this.emit('battleStart', { id: D.battle, name: B.name });
  },
  /** One of the enemy, walking in. `vs`: for the locals. */
  battleFoe(type, x, z, tough, vs) {
    const D = this.delve, B = BATTLES[D.battle], e = this.spawnEnemy(type, { x, z, level: D.lvl }); if (!e) return null; const low = type === 'spitter' ? 0.8 : 1;
    e.x = e.px = x; e.z = e.pz = z; e.maxHp = e.hp = Math.max(1, Math.round(D.hp1 * tough * low * (D.night ? nightK(D).hp : 1) * (0.9 + D.rng() * 0.2))); if (D.night && nightK(D).move) e.move = (e.move || 1) * nightK(D).move; e.dmgMult = (e.dmgMult || 1) * B.bite * (D.night ? nightBite(D.battle, D.lvl) : 1); e.expValue = (e.expValue || 0) * BATTLE.exp; e.goldValue = Math.round((e.goldValue || 0) * BATTLE.exp);
    e.home = null; e.aggro = true; e.state = 'chase'; e.realm = false; e.noCull = true; e.facing = (B.face ?? Math.PI / 2) + Math.PI; e.war = true; e.warHp = e.hp; e.warT = D.rng(); e.warVs = vs ? 1 : 0; if (B.fires && !e.warBig && D.at > 1 && D.rng() < B.fire.at) { e.warVs = 1; e.warFire = 1; } if (B.guard && !e.warBig && D.at > 1 && D.rng() < B.guard.at) { e.warVs = 1; e.warGuard = 1; } this.events = this.events.filter((ev) => !(ev.type === 'spawn' && ev.id === e.id)); D.out.push(e.id); return e;
  },
  /** (2.117.0) One of the drums: it stands there and calls. It is nobody's tally. */
  battleDrum(q, i) {
    const D = this.delve, e = this.spawnEnemy('wardrum', { x: q.x, z: q.z, level: D.lvl }); if (!e) return 0; e.x = e.px = q.x; e.z = e.pz = q.z; e.maxHp = e.hp = Math.max(1, Math.round(D.hp1 * q.hp)); e.home = null; e.noCull = true; e.war = true; e.state = 'chase'; e.drum = i + 1; e.warVs = 0; e.warHp = e.hp; e.noLoot = true; e.facing = Math.PI * 0.72; this.events = this.events.filter((ev) => !(ev.type === 'spawn' && ev.id === e.id)); return e.id;
  },
  drumsUp() { const D = this.delve; return (D.drums || []).map((id) => this.enemyById(id)).filter((e) => e && !e.dead); },
  /** (2.120.0) The stair: one landing after another. When the one who keeps it is down, one of them stays on it and the rest go on. */
  stageStep() {
    const D = this.delve, B = BATTLES[D.battle]; if (!B.stages || D.state !== 'fight') return; const S = D.stage === undefined ? null : B.stages[D.stage], c = S && this.enemyById(D.capId);
    if (S && c && !c.dead) return; let n = D.stage === undefined ? 0 : D.stage + 1;
    if (S) { // taken
      const f = this.bandBy(S.stay); if (f) { f.down = false; f.hp = Math.max(f.hp, f.maxHp * 0.6); f.sx = S.x - f.post[0] - 1; } this.emit('landing', { n, of: B.stages.length, name: f ? f.name : '', x: S.x, z: 0 }); this.battleSay(S.say, false);
      for (let i = 0; i < 6; i++) { const e = this.battleFoe(B.foes[i % B.foes.length], S.x - 9 - (i % 2) * 1.6, -5 + i * 2, 9, true); if (e) { e.rear = true; D.out = D.out.filter((id) => id !== e.id); } } // (come round behind: his or hers to hold, and it goes on behind you)
      if (B.stages[n]) D.sx = B.stages[n].x - B.stages[0].x - 7;
    }
    D.stage = n; const N = B.stages[n]; if (!N) return; if (N.n) this.battleLot(lot(D, N.n), [Math.min(28, N.x + 5), 0, 13], 1, 0.3);
    const k = this.battleFoe(N.cap.type, Math.min(29, N.x + 8), 0, N.cap.hp, false); if (!k) { D.capId = 0; return; } k.warBig = true; k.warVs = 0; k.rare = N.cap.name; k.radius *= 1.15; k.troveSize = 1.15; k.expValue *= 2; D.capId = k.id; if (n) this.emit('battleLot', { n: n + 1 });
  },
  /** (2.118.0) A fire, from 1 (high) to 0 (out). Out, it has to be brought back to a third before it burns again. */
  fireSet(i, v) { const D = this.delve, [x, z] = BATTLES[D.battle].fires[i], was = D.fires[i] > 0; v = Math.max(0, Math.min(1, v)); if (!was && v > 0 && v < 0.34) { D.warming = D.warming || {}; D.warming[i] = v; return; } D.fires[i] = v; if (D.warming) D.warming[i] = 0; if (was !== v > 0) { D.lit = D.fires.filter((q) => q > 0).length; this.emit(v > 0 ? 'fireLit' : 'fireOut', { n: i, lit: D.lit, x, z }); } },
  fireStep(dt) {
    const D = this.delve, B = BATTLES[D.battle], R = B.fire; if (!D.fires || (D.state !== 'watch' && D.state !== 'fight' && D.state !== 'big')) return; const all = this.heroes.map((h) => h.player).filter((p) => p && !p.dead), play = D.state !== 'watch';
    for (let i = 0; i < B.fires.length; i++) {
      const [x, z] = B.fires[i], at = this.enemies.reduce((n, e) => n + (e.war && !e.dead && e.warFire && e.warVs && !(e.stunT > 0) && dHypot(e.x - x, e.z - z) < 2.9 ? 1 : 0), 0), here = play ? all.filter((p) => dHypot(p.x - x, p.z - z) < R.r) : [], you = here.length > 0, by = D.band.some((f) => !f.down && dHypot(f.x - x, f.z - z) < R.r), mine = R.keeper && i === B.fires.length - 1;
      let v = D.fires[i] > 0 ? D.fires[i] : (D.warming && D.warming[i]) || 0; const was = v; v += dt * ((you ? R.warm : 0) + (by && (v > 0 || play) ? R.tend : 0) - (play ? at * R.drain : 0)); if (mine) v = Math.max(R.least, v); if (D.fires[i] <= 0 && !you) v = by && play ? v : Math.max(0, was - dt * 0.1); if (v !== was) this.fireSet(i, v);
      if (D.fires[i] > 0) for (const p of here) if (p.hp > 0 && p.hp < p.stats.maxHp) p.hp = Math.min(p.stats.maxHp, p.hp + p.stats.maxHp * R.heal * dt); if (D.fires[i] > 0) for (const f of D.band) if (!f.down && dHypot(f.x - x, f.z - z) < R.r) f.hp = Math.min(f.maxHp, f.hp + f.maxHp * R.heal * dt);
    }
    if (D.state === 'big' && B.big.breath && !D.duel) { const e = this.enemyById(D.bigId); if (e && !e.dead && !(e.stunT > 0) && (D.breathT -= dt) <= 0) { D.breathT = B.big.breath.every; this.emit('fireBreath', { id: e.id, x: e.x, z: e.z }); for (let i = 0; i < D.fires.length; i++) if (D.fires[i] > 0) this.fireSet(i, Math.max(R.keeper && i === D.fires.length - 1 ? R.least : 0, D.fires[i] - B.big.breath.take)); } }
  },
  /** A drum is down: whoever stood near it loses the step, and the watch goes on to the next. */
  drumBreak(i, quiet) {
    const D = this.delve, B = BATTLES[D.battle], q = B.drums[i], n = B.drums[i + 1]; for (const e of this.enemies) if (e.war && !e.dead && !e.drum && !e.warBig && dHypot(e.x - q.x, e.z - q.z) < 11) { this.stun(e, B.call.slack); e.warW = 0; }
    this.emit('drumBreak', { n: i + 1, left: B.drums.length - i - 1, x: q.x, z: q.z }); if (n) { D.sx = n.x - B.drums[0].x - (i ? 2 : 3); D.sz = 0; } D.callT = Math.min(D.callT, 2); D.called = 0; D.beatT = 0.8; const L = !quiet && B.broke && B.broke[i - 1]; if (L) this.battleSay(L, false);
  },
  /** The drum in front: it beats (every blow shown and heard), and calls. */
  drumStep(dt) {
    const D = this.delve, B = BATTLES[D.battle]; if (!D.drums) return; const up = this.drumsUp(); for (const e of up) { const q = B.drums[e.drum - 1]; e.x = e.px = q.x; e.z = e.pz = q.z; e.kx = e.kz = 0; } D.broke = D.broke || 0; while (D.broke < B.drums.length && !up.some((e) => e.drum === D.broke + 1)) { this.drumBreak(D.broke, D.state === 'watch'); D.broke++; }
    const e = up[0]; if (!e || D.state === 'done') return; if ((D.beatT -= dt) <= 0) { D.beatN = (D.beatN || 0) + 1; D.beatT = D.beatN % 4 === 3 ? 0.42 : 0.84; this.emit('drumBeat', { id: e.id, x: e.x, z: e.z, hard: D.beatN % 4 === 0 }); }
    if (D.state !== 'fight' || D.called >= B.call.times || (D.callT -= dt) > 0) return; const on = this.enemies.reduce((n, o) => n + (o.war && !o.dead && !o.drum ? 1 : 0), 0); if (on + B.call.n > B.call.most) { D.callT = 1; return; }
    D.callT = B.call.every; D.called = (D.called || 0) + 1; D.calls = (D.calls || 0) + 1; this.battleLot(lot(D, B.call.n), B.from[D.calls % B.from.length], 1, 0.3); this.emit('battleLot', { n: D.calls + 1, drum: e.id });
  },
  battleLot(n, from, tough, vs) { const D = this.delve, B = BATTLES[D.battle], row = Math.max(5, Math.round(from[2] / 2)); if (B.face === 0) { const wide = Math.min(row, n); for (let i = 0; i < n; i++) { const c = i % row, r = Math.floor(i / row), x = Math.min(29, from[0] + r * 2 + (D.rng() - 0.5) * 0.5), z = Math.max(-11.6, Math.min(13, from[1] + (c - (wide - 1) / 2) * 1.9 + (D.rng() - 0.5) * 0.5)); this.battleFoe(B.foes[Math.floor(D.rng() * B.foes.length)], x, z, tough, D.rng() < vs); } return; } /* (they come along the yard) */ for (let i = 0; i < n; i++) { const c = i % row, r = Math.floor(i / row), x = from[0] + (c - (Math.min(row, n) - 1) / 2) * 2 + (D.rng() - 0.5) * 0.5, z = from[1] + r * 2 + (D.rng() - 0.5) * 0.5; this.battleFoe(B.foes[Math.floor(D.rng() * B.foes.length)], x, Math.min(z, 27), tough, D.rng() < vs); } },
  bandBy(id) { return (this.delve.band || []).find((f) => f.id === id); },
  bandDown(f) { if (!f || f.down) return; f.down = true; f.hp = 0; f.moving = false; this.emit('bandDown', { id: f.id, name: f.name, x: f.x, z: f.z }); },
  battleSay(s, scene) { if (!s) return; const f = s[0] && this.bandBy(s[0]); if (f && f.down && scene === false) { /* (from where they sit) */ } this.emit('battleSay', { who: s[0], name: f ? f.name : '', text: s[1], scene: !!scene }); },
  /** (2.123.0) The net goes over whoever is thickest near the hero (or where the scene says): they stand still under it and take more (world.js hitEnemy, `netT`). */
  /** (2.124.0) The one who is sewing: he gets on with it while nobody is on him, and stops while anybody is. Once it is shut it has them all back, and nobody else comes. */
  sewStep(dt) {
    const D = this.delve, G = BATTLES[D.battle].guard; if (!G || (D.state !== 'fight' && D.state !== 'big') || D.sewn >= 1) return; const f = this.bandBy(G.id); let on = 0; for (const e of this.enemies) if (e.war && !e.dead && !e.rear && !(e.stunT > 0) && e.state !== 'spawn' && dHypot(e.x - f.x, e.z - f.z) < G.r + e.radius) on++; D.guardOn = on; const rate = on > 2 ? 0 : on ? 0.4 : 1; if (!rate) return;
    const was = D.sewn || 0; D.sewn = Math.min(1, was + (rate * dt) / G.secs); for (const [k, ...L] of G.say) if (was < k && D.sewn >= k) this.battleSay(L, false);
    if (D.sewn >= 1) { const back = this.enemies.filter((e) => e.war && !e.dead && !e.warBig); D.out = D.out.filter((id) => !back.some((e) => e.id === id)); for (const e of back) { e.dead = true; e.hp = 0; e.noLoot = true; e.deadT = 0; } this.telegraphs = this.telegraphs.filter((t) => !back.some((e) => e.id === t.ownerId)); this.battleSay(G.done, false); this.emit('tearShut', { x: BATTLES[D.battle].dress.tear.x, z: BATTLES[D.battle].dress.tear.z }); }
  },
  netThrow(at) {
    const D = this.delve, N = BATTLES[D.battle].net, foes = this.enemies.filter((e) => e.war && !e.dead && !e.rear && e.state !== 'spawn'); let best = at && { x: at[0], z: at[1] }, n = 0;
    if (!best) for (const c of foes) { let k = 0; for (const o of foes) if (dist(c, o) < N.r) k += o.warBig ? 0.5 : 1; for (const h of this.heroes) if (h.player && !h.player.dead && dist(c, h.player) < 9) { k += 1.5; break; } if (k > n) { n = k; best = c; } }
    if (!best || (!at && n < 3)) return false; const x = best.x, z = best.z; let held = 0;
    for (const e of foes) if (dHypot(e.x - x, e.z - z) < N.r + e.radius) { const t = N.hold * (e.warBig ? 0.4 : 1); this.stun(e, t); e.netT = this.time + t; e.netK = 1 + N.more; e.warW = 0; held++; }
    this.emit('netFall', { x: r2(x), z: r2(z), r: N.r, secs: N.hold, held, by: D.band.filter((f) => !f.down).slice(0, 2).map((f) => [r2(f.x), r2(f.z)]) }); return true;
  },
  netStep(dt) { const D = this.delve, N = BATTLES[D.battle].net; if (!N || (D.state !== 'fight' && D.state !== 'big')) return; D.netT = (D.netT ?? N.first) - dt; if (D.netT > 0) return; D.netT = this.netThrow() ? N.every : 0.5; },
  battleBeat(S) { if (S.net) this.netThrow(S.net); if (S.go) this.delve.go = S.go; if (S.drum !== undefined) { const e = this.enemyById(this.delve.drums[S.drum]); if (e && !e.dead) this.killEnemy(e, null); } if (S.fire !== undefined) this.fireSet(S.fire, 0); if (S.wave) { const [n, x, z, w, hp] = S.wave; this.battleLot(n, [x, z, w], hp, 1); } if (S.fall) this.bandDown(this.bandBy(S.fall)); if (S.spent) { const f = this.bandBy(S.spent); if (f) { f.k = 1.2; f.spent = true; } } if (S.act || S.turn) this.emit('bandAct', { act: S.act || {}, turn: S.turn || null }); if (S.view) this.delve.view = S.view; if (S.say) this.battleSay(S.say, true); if (S.end) this.battleYours(); },
  /** The scene is over, or has been skipped: the same ground either way. */
  battleYours() {
    const D = this.delve, B = BATTLES[D.battle]; D.state = 'fight'; D.view = null; D.clock = 0; for (const h of this.heroes) { h.player.sceneT = 0; this.as(h, (p) => this.safeArrive(p)); }
    for (const e of this.enemies) if (e.war && !e.dead && !e.drum && D.rng() < 0.5) e.warVs = 0; D.go = BATTLE.leash; D.total = this.enemies.filter((e) => e.war && !e.dead && !e.drum).length + D.all; D.mine = 0; D.base = D.theirs; this.emit('battleYours', { id: D.battle, name: B.name, sub: B.sub, go: B.words.go });
  },
  battleSkip() { const D = this.delve; if (!D || !D.battle || (D.state !== 'hold' && D.state !== 'watch')) return; const W = BATTLES[D.battle].watch, V = BATTLES[D.battle].shift || [0, -11], two = W.findIndex((s, i) => i && s.wave); D.state = 'watch'; if (D.at > 0 && D.at <= two) { for (const e of this.enemies) if (e.war && !e.drum) e.gone = true; this.enemies = this.enemies.filter((e) => !e.gone); D.out = []; D.felled = []; D.theirs = W[0].wave[0]; } /* (skipped while the first lot still stood: it is down by now, and theirs) */ for (; D.at < W.length && D.state === 'watch'; D.at++) { const S = W[D.at]; if (S.wave && D.at === 0) { D.theirs = S.wave[0]; continue; } /* (the first lot is down by now) */ this.battleBeat({ ...S, say: null }); } for (const e of this.enemies) if (e.war && !e.dead && !e.drum) { e.x = e.px = e.x + V[0]; e.z = e.pz = e.z + V[1]; } },
  battleStep(dt) {
    const D = this.delve, B = BATTLES[D.battle], all = this.heroes.map((h) => h.player).filter(Boolean); if (!B) return; if (D.inHere && D.inHere.length < this.heroes.length) this.battleJoin(); D.clock += dt; if (B.dress.wall) for (const p of all) if (p.z < -12.2) p.z = -12.2; /* (nobody blinks over the wall) */
    if (D.state === 'hold') { for (const p of all) p.sceneT = 0.5; if (D.clock < BATTLE.ready) return; D.state = 'watch'; D.clock = 0; }
    if (D.state === 'watch') { for (const p of all) { p.sceneT = 0.5; p.moveTarget = null; p.targetId = null; p.autoAcquire = false; } while (D.state === 'watch' && D.at < B.watch.length && B.watch[D.at].t <= D.clock) this.battleBeat(B.watch[D.at++]); }
    this.bandStep(dt); this.battleCount(); this.drumStep(dt); this.netStep(dt); this.sewStep(dt); this.fireStep(dt); this.stageStep(); if (B.raise && !D.raised && D.state !== 'watch' && D.mine >= B.raise[0]) { D.raised = true; for (const f of D.band) if (f.down) { f.down = false; f.hp = f.maxHp * 0.6; this.emit('bandHeal', { id: f.id, x: r2(f.x), z: r2(f.z) }); } }
    if (D.state === 'fight') {
      const up = this.enemies.reduce((n, e) => n + (e.war && !e.dead && !e.drum && !e.rear ? 1 : 0), 0), open = B.guard && !(D.sewn >= 1), next = B.guard ? (open ? B.fight[Math.min(D.lot + 1, B.fight.length - 1)] : null) : B.fight[D.lot + 1];
      if (next && up <= next.at) { D.lot++; const nn = lot(D, next.n); for (let i = 0; i < B.from.length; i++) this.battleLot(Math.floor(nn / B.from.length) + (i < nn % B.from.length ? 1 : 0), B.from[(i + D.lot) % B.from.length], 1, next.vs); if (D.lot < 4 || !B.guard) this.emit('battleLot', { n: D.lot + 1 }); }
      else if (!next && up <= 2 && !this.drumsUp().length && (!B.stages || D.stage >= B.stages.length)) this.battleBigIn();
    } else if (D.state === 'big') {
      const e = this.enemyById(D.bigId); if (D.duel && e && !e.dead && ((D.duel += dt) > 7.5 || e.hp < e.maxHp * (1 - B.big.share - 0.03))) { D.duel = 0; e.warVs = 0; const f = D.band.find((x) => x.lead); if (f) { const a = dAtan2(f.z - e.z, f.x - e.x); f.x = f.px = Math.max(-22, Math.min(22, f.x + dCos(a) * 4)); f.z = f.pz = Math.max(-11, Math.min(20, f.z + dSin(a) * 4)); this.bandDown(f); } this.battleSay(B.big.after, false); }
      const o = D.otherId ? this.enemyById(D.otherId) : null; if (o && !o.dead && !D.nearly && o.hp <= o.maxHp * B.other.floor + 1) { D.nearly = 1; this.battleSay(B.other.say, false); }
      if ((!e || e.dead) && (!o || o.dead)) this.battleEnd(true);
    }
    while (D.state !== 'watch' && D.state !== 'hold' && D.said < B.barks.length && D.mine >= B.barks[D.said][0]) { if (B.found && B.barks[D.said][0] === B.found[0]) for (const f of D.band) if (f.spent) { f.spent = false; f.k = B.found[1]; } this.battleSay(B.barks[D.said++].slice(1), false); }
  },
  /** Counted by who is missing: some are gone from the field in the very step they fall. */
  battleCount() { const D = this.delve, up = new Set(); for (const e of this.enemies) if (!e.dead) up.add(e.id); D.out = D.out.filter((id) => { if (up.has(id)) return true; if (D.felled.includes(id)) { D.theirs++; D.felled.splice(D.felled.indexOf(id), 1); } else D.mine++; return false; }); },
  battleBigIn() {
    const D = this.delve, B = BATTLES[D.battle], G = B.big; D.state = 'big'; const e = this.battleFoe(G.type, G.from[0], G.from[1], G.hp, true); if (!e) return this.battleEnd(true); e.radius *= G.size; e.troveSize = G.size; e.rare = G.name; e.warBig = true; e.dmgMult *= G.dmg / B.bite; e.expValue *= 4; D.bigId = e.id; D.duel = 0.001; const f = D.band.find((x) => x.lead); if (f && f.down) D.duel = 0; if (!D.duel) e.warVs = 0;
    if (!G.share) { D.duel = 0; e.warVs = 0; const O = B.other, o = O && this.battleFoe(O.type, O.from[0], O.from[1], O.hp, true); if (o) { o.radius *= O.size; o.troveSize = O.size; o.rare = O.name; o.warBig = true; o.warOther = O.with; o.warFloor = O.floor; o.dmgMult *= O.dmg / B.bite; o.expValue *= 4; D.otherId = o.id; } for (const x of D.band) if (O && O.with.includes(x.id) && x.down) { x.down = false; x.hp = Math.round(x.maxHp * 0.5); } }
    this.emit('battleBig', { id: e.id, name: G.name, sub: B.words.big }); if (G.say) this.battleSay(G.say, false);
  },
  /** (2.121.0) A hero's last life here is gone. With nobody left who has one, the battle is lost: the card says so, and it can be tried again on the spot. (Until now nothing ended it: they woke up in the town, without a word, and walked back.) With a friend still on their feet they get up and fight on. */
  battleSpent() { if (this.heroes.every((h) => !(h.player && h.player.bossLives > 0))) this.battleEnd(false); },
  battleEnd(won) {
    const D = this.delve, B = BATTLES[D.battle]; if (D.state === 'done') return; D.state = 'done'; D.won = won; if (won && B.guard) D.sewn = 1; for (const e of this.enemies) if (e.war && !e.dead) { e.dead = true; e.hp = 0; e.noLoot = true; e.deadT = 0; } this.projectiles = this.projectiles.filter((q) => q.owner !== 'enemy'); this.telegraphs = [];
    if (won && B.big.last) this.emit('battleSay', { who: '', name: B.big.name, text: B.big.last, scene: false });
    if (won) for (const f of D.band) { f.down = false; f.hp = Math.max(f.hp, Math.round(f.maxHp * 0.3)); f.moving = false; }
    if (D.fires) D.kept = D.fires.filter((v) => v > 0).length;
    for (const h of this.heroes) this.as(h, (p) => { if (won) this.safeArrive(p); let first = false; if (won && !D.night) { const st = p.quests[B.quest]; first = !!st && st.s === 'active'; this.questEvent('battle', { id: D.battle }); } const night = D.night ? { night: D.night, held: won ? this.watchHeld() : undefined } : {}; this.emit('battleEnd', { id: D.battle, won, mine: D.mine, theirs: D.theirs, kept: D.kept, first, hero: h.pid, ...night }); });
  },

  // ---- the locals at work
  bandStep(dt, D = this.delve) {
    const road = D === this.patrol && !!D, foes = this.enemies.filter((e) => e.war && !e.dead && (!road || e.warVs)) /* (on the roads: never one that is the hero's) */, blow = D.hp1 / BATTLE.slow, taken = new Map(), O = D.battle && BATTLES[D.battle].other, sx = D.sx || 0, sz = D.sz || 0, face = D.battle ? BATTLES[D.battle].face ?? Math.PI / 2 : Math.PI / 2;
    for (let i = 0; i < D.band.length; i++) for (let j = i + 1; j < D.band.length; j++) { const a = D.band[i], b = D.band[j]; if (a.down || b.down) continue; const d = dist(a, b); if (d >= 1.5) continue; const k = ((1.5 - d) * 3 * dt) / Math.max(d, 0.05), x = d < 0.05 ? 0.05 : a.x - b.x, z = a.z - b.z; a.x += x * k; a.z += z * k; b.x -= x * k; b.z -= z * k; } // (2.117.0) nobody stands in anybody
    for (const f of D.band) {
      f.px = f.x; f.pz = f.z; f.moving = false; if (f.down) continue; if (f.hurtT > 0) f.hurtT -= dt; f.atkT -= dt; if (f.windT > 0) { this.bandLand(f, dt, D, foes, blow); continue; } /* (in the middle of a blow) */ const quiet = D.state === 'done' || D.state === 'hold';
      let best = null, bs = 1e9; const big = f.lead && D.duel ? this.enemyById(D.bigId) : O && D.otherId && O.with.includes(f.id) ? this.enemyById(D.otherId) : null, px = f.sx ?? sx, leash = big ? 40 : f.far ? (D.state === 'watch' && D.go < 2 ? 3 : 15) : D.go || BATTLE.leash /* (they wait for the word, and then they go and get them: `go`) */;
      if (!quiet && !f.spent && !(D.battle && BATTLES[D.battle].guard && BATTLES[D.battle].guard.id === f.id && !(D.sewn >= 1))) { if (big && !big.dead) best = big; else for (const e of foes) { if (e.warBig || (e.drum && (e.drum !== (D.broke || 0) + 1 || (D.state === 'watch' && D.clock > 15))) || dHypot(e.x - f.post[0] - px, e.z - f.post[1] - sz) > leash) continue; const s = (e.drum ? 9 : 0) + dist(e, f) + (taken.get(e.id) || 0) * 2.5 - (e.id === f.tid ? 2 : 0) + (e.hp / e.maxHp) * 2; if (s < bs) { bs = s; best = e; } } }
      f.tid = best ? best.id : 0; if (best) taken.set(best.id, (taken.get(best.id) || 0) + 1);
      if (D.state === 'done' && D.won && D.battle) { this.bandAfter(f, dt, D); continue; } if (best) f.calm = D.state === 'watch' && D.go > 5 ? 5 : D.state === 'watch' ? 1.3 : 0.7; else if (f.calm > 0) { f.calm -= dt; f.v = 0; continue; } /* (the last one near them is down: a breath, where they stand) */ const to = best || { x: f.post[0] + px, z: f.post[1] + sz }, reach = best ? (f.far ? 13 : 1.5 + best.radius) : 0.25, d = dist(to, f); if (d > 0.1) { const a = best || d > reach ? dAtan2(to.z - f.z, to.x - f.x) : face, df = dAtan2(dSin(a - f.facing), dCos(a - f.facing)); f.facing += Math.max(-9 * dt, Math.min(9 * dt, df)); }
      if (d > reach) { this.bandGo(f, to, d - reach, best ? 5.7 : road ? 2.3 : d > 6 || f.v > 3.2 ? 4.6 : 2, dt, road); continue; } f.v = 0;
      if (!best) { const home = D.state === 'done' ? Math.PI / 2 : face, df = dAtan2(dSin(home - f.facing), dCos(home - f.facing)); f.facing += Math.max(-4 * dt, Math.min(4 * dt, df)); continue; } if (f.atkT > 0) continue;
      const every = f.far ? 1.5 : 1.05, L = FORMS[f.kit || (f.lead ? LEADS[f.cls] || 'captain' : f.cls)] || FORMS.warrior, near = foes.reduce((n, e) => n + (!e.dead && dist(e, f) < 2.6 + e.radius ? 1 : 0), 0); let F = (f.form = ((f.form ?? D.band.indexOf(f) - 1) + 1) % L.length); if (L[F].all && near < 2) F = f.form = (F + 1) % L.length; /* (nobody swings right round at one) */ f.every = L[F].every || every; f.atkT = f.every * (0.9 + D.rng() * 0.2); f.windT = L[F].wind; f.on = best.id; this.emit('bandWind', { id: f.id, move: L[F].move, secs: L[F].wind });
    }
  },
  /** (2.126.1) One step of walking: they turn first and then set off, gather speed and lose it again before they stop. (They were at full speed in one step, whichever way they faced, and slid off sideways. Ko Ko: "this walking animation is very bad") */
  bandGo(f, to, left, most, dt, road) {
    const a = road && f.navH != null ? f.navH : dAtan2(to.z - f.z, to.x - f.x), off = dAtan2(dSin(a - f.facing), dCos(a - f.facing)), ahead = Math.max(0, dCos(off)), want = Math.min(most, 1 + left * 4) * (ahead < 0.35 ? 0 : ahead); f.v = (f.v || 0) + Math.max(-30 * dt, Math.min((most > 3 ? 26 : 8) * dt, want - (f.v || 0)));
    const sp = Math.min(f.v, left / dt + 0.01); if (road) { const was = f.facing, h = this.navStep(f, to.x, to.z, Math.max(sp, 0.6), dt, 0.5), df = dAtan2(dSin(h - was), dCos(h - was)); f.navH = h; f.facing = was + Math.max(-9 * dt, Math.min(9 * dt, df)); } else if (sp > 0) { const d = Math.max(0.01, dHypot(to.x - f.x, to.z - f.z)); f.x += ((to.x - f.x) / d) * sp * dt; f.z += ((to.z - f.z) / d) * sp * dt; } f.moving = sp > 0.15 || !!road;
  },
  /** (2.126.1) Won. They get their breath back where they stand, and then they come over to the hero, at a walk unless it is far, and stand round them. (They used to spin about in the middle of a blow and hurry back to the marks they had started from.) */
  bandAfter(f, dt, D) {
    D.rest = (D.rest || 0) + dt / D.band.length; const i = D.band.indexOf(f), h = this.heroes.map((x) => x.player).filter((p) => p && !p.dead).sort((a, b) => dist(a, f) - dist(b, f))[0]; if (!h) { f.v = 0; return; } const turn = (rate) => { const a = dAtan2(h.z - f.z, h.x - f.x), df = dAtan2(dSin(a - f.facing), dCos(a - f.facing)); f.facing += Math.max(-rate * dt, Math.min(rate * dt, df)); };
    if (D.rest < 1.3 + i * 0.35) { f.v = 0; if (D.rest > 0.7 + i * 0.35) turn(3.5); return; }
    const d = dist(h, f), ring = 2.6 + (i % 2) * 0.8; if (d <= ring + (f.v > 0.2 ? 0 : 1.2)) { f.v = 0; turn(4); return; } /* (near enough: nobody trots after every step you take) */ { const a = dAtan2(h.z - f.z, h.x - f.x), df = dAtan2(dSin(a - f.facing), dCos(a - f.facing)); f.facing += Math.max(-5 * dt, Math.min(5 * dt, df)); } this.bandGo(f, h, d - ring, d > 9 || f.v > 3 ? Math.max(1.9, Math.min(4.6, (d - ring) * 1.1)) : 1.9, dt, false);
  },
  /** The blow lands: what the body drew back for (`FORMS`). */
  bandLand(f, dt, D, foes, blow) {
    const best = this.enemyById(f.on), O = D.battle && BATTLES[D.battle].other; if (best && !best.dead) { const a = dAtan2(best.z - f.z, best.x - f.x), df = dAtan2(dSin(a - f.facing), dCos(a - f.facing)); f.facing += Math.max(-7 * dt, Math.min(7 * dt, df)); } f.windT -= dt; if (f.windT > 0) return; f.windT = 0;
    const L = FORMS[f.kit || (f.lead ? LEADS[f.cls] || 'captain' : f.cls)] || FORMS.warrior, K = L[f.form % L.length], every = f.every, live = best && !best.dead, to = live ? best : { x: f.x + dCos(f.facing) * 2, z: f.z + dSin(f.facing) * 2 }; this.emit('bandHit', { id: f.id, cls: f.cls, move: K.move, x: r2(f.x), z: r2(f.z), tx: r2(to.x), tz: r2(to.z), dir: f.facing, ranged: f.far }); if (K.heal) { let w = null; for (const o of D.band) if (!o.down && o.hp < o.maxHp && (!w || o.hp / o.maxHp < w.hp / w.maxHp)) w = o; if (w) { w.hp = Math.min(w.maxHp, w.hp + w.maxHp * K.heal); this.emit('bandHeal', { id: w.id, x: r2(w.x), z: r2(w.z) }); } } if (!live) return; {
      this.bandStrike(best, blow * every * f.k * K.x * (0.85 + D.rng() * 0.3) * (best.warOther ? ((1 - best.warFloor) * best.maxHp) / (O.secs * 4.2 * blow) : best.warBig && D.battle ? (B => (D.hp1 * B.hp * B.share) / (6 * blow * f.k))(BATTLES[D.battle].big) : 1), D);
      if ((f.lead || K.all) && !best.warBig) for (const o of foes) if (o !== best && !o.dead && (K.all ? dist(o, f) < K.all + o.radius : dist(o, best) < 2)) this.bandStrike(o, blow * every * f.k * 0.5, D); // (a captain's swing carries)
    }
  },
  bandStrike(e, dmg, D = this.delve) { if (e.dead) return; dmg = Math.max(1, Math.round(dmg)); if (e.warBig || (e.drum && D.state === 'fight')) dmg = Math.min(dmg, Math.max(0, e.hp - Math.max(1, Math.round(e.maxHp * (e.warFloor || 0))))); if (dmg <= 0) return; /* (the end of it is the hero's) */ e.hp -= dmg; e.warBit = (e.warBit || 0) + dmg; e.warHp = Math.min(e.warHp, e.hp); e.hitFlash = 0.1; this.emit('damage', { who: 'enemy', id: e.id, x: e.x, z: e.z, amount: dmg, crit: false, troop: true }); if (e.hp <= 0) { if (!e.drum && !e.rear) D.felled.push(e.id); e.noLoot = true; this.killEnemy(e, null); } },
  /** One of the enemy who is at the locals: to the nearest and at them. False when it is the hero's business (world.js stepEnemies does the rest). */
  warStep(e, dt) {
    const D0 = this.delve;
    const D = this.delve && this.delve.band ? this.delve : this.patrol; if (e.drum || (D0 && D0.state === 'watch' && D0.go === 1)) return true; /* (they have not seen them yet) */ if (e.warOther && e.hp < e.warHp - 0.5) { e.warVs = 0; return false; } if (!e.warVs || e.state !== 'chase' || !D || !D.band || D.state === 'done') return false;
    if (e.hp < e.warHp - 0.5 && !e.warBig) { e.warVs = 0; return false; } e.warHp = e.hp; // struck by the hero: it turns on them
    let best = null, bd = 1e9; if (e.warFire && D.fires) { // (2.118.0) for the nearest fire that burns
      const B = BATTLES[D.battle]; for (let i = 0; i < B.fires.length; i++) { const d = dHypot(B.fires[i][0] - e.x, B.fires[i][1] - e.z) + ((e.id + i) % 3); if (D.fires[i] > 0 && d < bd) { bd = d; best = { id: 'fire' + i, fire: i, x: B.fires[i][0], z: B.fires[i][1], maxHp: 1, hp: 1 }; } } }
    if (e.warGuard && D0 === D && BATTLES[D.battle].guard && !(D.sewn >= 1)) best = this.bandBy(BATTLES[D.battle].guard.id); if (!best) for (const f of D.band) { if (f.down || (e.warOther ? !e.warOther.includes(f.id) : e.warBig && !f.lead)) continue; const d = dist(f, e) + (f.far ? 2 : 0) + ((f.id.charCodeAt(0) + e.id) % 5) * 0.9; if (d < bd) { bd = d; best = f; } }
    if (!best) { if (D.state !== 'watch') e.warVs = 0; return D.state === 'watch'; } 
    const d = dist(best, e), far = e.def.ai === 'ranged', reach = best.fire !== undefined ? 1.5 + e.radius : far ? 9 : 1.35 + e.radius, a = dAtan2(best.z - e.z, best.x - e.x), df = dAtan2(dSin(a - e.facing), dCos(a - e.facing)); e.facing += Math.max(-7 * dt, Math.min(7 * dt, df));
    if (!far && !e.warBig && best.fire === undefined) { // five at a time round each of them: the rest wait a little way off for their turn, going slowly round (they stood in each other, and hid whoever they were at)
      e.warOn = best.id; let ahead = 0; for (const o of this.enemies) if (o !== e && o.war && !o.dead && o.warVs && o.warOn === best.id && o.def.ai !== 'ranged') { const q = dist(o, best); if (q < d - 0.02 || (Math.abs(q - d) <= 0.02 && o.id < e.id)) ahead++; }
      if (ahead >= 5 && !e.warW) { const want = 3.5 + (ahead % 3) * 0.7, s = d > want + 0.3 ? 1 : d < want - 0.3 ? -0.5 : 0, t = e.id % 2 ? 0.28 : -0.28, sp = e.def.speed; e.x += (dCos(a) * s - dSin(a) * t) * sp * dt; e.z += (dSin(a) * s + dCos(a) * t) * sp * dt; e.moving = true; return true; }
    }
    if (d > reach && !e.warW) { const sp = e.def.speed * (e.def.swoop || 1) * (e.slowT > 0 ? 1 - e.slow : 1) * (D.state === 'watch' ? 1.15 : 1); e.x += dCos(a) * sp * dt; e.z += dSin(a) * sp * dt; e.moving = true; return true; }
    e.warT -= dt; if (e.warT > 0) { if (e.warT <= FOE_WIND && !e.warW) { e.warW = 1; this.emit('foeWind', { id: e.id, secs: FOE_WIND }); } return true; } e.warW = 0; e.warT = (e.warBig ? 1.7 : 1.5) * (0.85 + D.rng() * 0.3); this.emit('foeHit', { id: e.id, x: e.x, z: e.z, tx: best.x, tz: best.z, ranged: far && best.fire === undefined, wound: true }); if (best.fire !== undefined) return true;
    const low = best.maxHp * (D === this.patrol ? 0.3 : BATTLE.least[D.state === 'watch' ? 0 : 1]), hit = best.maxHp * (e.warBig ? 0.16 : 0.035); if (best.hp > low) best.hp = Math.max(low, best.hp - hit); best.hurtT = 0.25; return true;
  },
};
/** The locals who are fighting here, wherever it is: in a battle, or on the road (sim/patrols.js). */
export const bandOf = (w) => (w && ((w.delve && w.delve.band) || (w.patrol && w.patrol.band))) || [];
export const bandRow = (f) => ({ id: f.id, name: f.name, cls: f.cls, gender: f.gender, rar: f.rar, body: f.body, lead: f.lead || undefined, x: r2(f.x), z: r2(f.z), facing: r2(f.facing), hp: Math.round(f.hp), maxHp: f.maxHp, down: f.down || undefined, moving: f.moving || undefined, guard: f.tid ? 1 : undefined });
/** What the hero's own screen needs of a battle (net/sync.js). */
export const battleSnap = (D) => ({ realm: true, team: D.team > 1 ? D.team : undefined, night: D.night, battle: D.battle, from: D.from, lvl: D.lvl, clock: Math.round(D.clock * 100) / 100, mine: D.mine, theirs: D.theirs, base: D.base, total: D.total || 0, lot: D.lot, won: D.won, sewn: BATTLES[D.battle].guard ? r2(D.sewn || 0) : undefined, guardOn: D.guardOn || undefined, view: D.view || undefined, bigId: D.bigId, fires: D.fires ? D.fires.map((v) => Math.round(v * 20) / 20) : undefined, stage: D.stage, drums: D.drums ? BATTLES[D.battle].drums.length - (D.broke || 0) : undefined,
  band: (D.band || []).map(bandRow) });
