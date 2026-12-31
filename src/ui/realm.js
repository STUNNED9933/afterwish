// (2.12.0) The Test Realm's pages (sim/realm.js says what it is; main.js runs it).
//
// TRY_NEW: a set-up for each thing added lately, with what to look for, so a new addition can be tried in a click as a
// player of the right level meets it. Each release that adds something to try adds a line here (test/realm.test.mjs
// checks every line builds a hero who has it).
import { CLASSES, CLASS_IDS } from '../sim/classes.js';
import { SPECS } from '../sim/talents.js';
import { PATH_COMBOS, LESSONS } from '../sim/combowork.js';
import { GATHER } from '../sim/gather.js'; // (2.106.0)
import { slotKey } from './skillkeys.js';
import { RARITIES } from '../sim/items.js';
import { REALM, realmStats } from '../sim/realm.js';
import { expToNext } from '../sim/defs.js';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

/** { id, name, added, cls, spec?, level, has: [slot, name] (what the hero must have), look (what to look for) } */
/** (2.15.0) Ko Ko tried every entry up to this version (20 Dec); later ones show as new until marked tried. */
export const REALM_TRIED = '2.14.30';
const verNum = (v) => String(v).split('.').reduce((a, n) => a * 1000 + (Number(n) || 0), 0);
const TRIED_KEY = 'afterwish.realmTried';
/** The entries tried: up to REALM_TRIED, and any marked in this browser. */
export function realmTried() {
  let marked = [];
  try { marked = JSON.parse(localStorage.getItem(TRIED_KEY) || '[]'); } catch { marked = []; }
  return new Set([...TRY_NEW.filter((t) => verNum(t.added) <= verNum(REALM_TRIED)).map((t) => t.id), ...(Array.isArray(marked) ? marked : [])]);
}
export function markRealmTried(id) {
  try { const m = new Set(JSON.parse(localStorage.getItem(TRIED_KEY) || '[]')); m.add(id); localStorage.setItem(TRIED_KEY, JSON.stringify([...m])); } catch { /* storage refused: the list stays as it was */ }
}
const GROUPS = { berserker: 'It lands, and the chain drags them in.', samurai: 'They are drawn to the blade in the ground. Press again to cut through all of them.', bulwark: 'She lands, and they are pulled to her feet.', sharpshooter: 'The chain catches everybody in a wide lane. Press again where you want them.', windrunner: 'The winds meet and bring them together.', grovekeeper: 'The hedge grows. Press again: it closes and drags them to its middle.', assassin: 'The turn drags them in to you.', shadowdancer: 'The blades fly out, hang, and bring them home to you.', corsair: 'The chain snaps tight and pulls them to the first one hit.', pyromancer: 'It breathes in, and they are all in one spot.', frostbinder: 'The jaws draw them in, then shut.', leymage: 'The well draws them in.', whalesinger: 'The pool draws them in, then the whale comes up.', soulstitcher: 'Press again: the web closes and pulls them to you.', dawnwing: 'The wings beat inward, then lift them all.' };
export const TRY_NEW = [
  // (2.106.0) every path's skill that brings scattered enemies together (sim/gather.js): ?try=group_shadowdancer
  ...Object.entries(GATHER).map(([spec, G]) => ({ id: 'group_' + spec, name: `Bring them together: ${SPECS[spec].name}`, added: '2.106.0', cls: SPECS[spec].cls, spec, level: 100, cmd: { type: 'realm', do: 'crowd' }, lands: 'crowd', has: [G.slot, null], look: `Nine enemies stand scattered in front of you. Aim at the middle of them and press ${slotKey(G.slot)}.`,
    points: [`Point at the middle of the crowd and press ${slotKey(G.slot)}. ${GROUPS[spec]}`, 'Then your widest skill: it should catch nearly all of them.', 'They only stand there. Clear, on the bar, takes them away.'] })),
  // (2.104.0) every other path's combinations (sim/combowork.js), one link each: ?try=moves_corsair
  ...Object.entries(PATH_COMBOS).map(([spec, set]) => ({ id: 'moves_' + spec, name: `New moves: ${SPECS[spec].name}`, added: '2.104.0', cls: SPECS[spec].cls, spec, level: 150, cmd: { type: 'realm', do: 'foes' }, lands: 'moves', has: ['q', null], look: `${LESSONS[spec][1]} Five enemies are waiting.`,
    points: [`Do this: ${LESSONS[spec][2]}.`, ...Object.entries(set).map(([k, C]) => `${slotKey(k)} becomes ${C.name}: ${C.text}`).map((s) => (s.length < 168 ? s : s.slice(0, s.lastIndexOf('.', 166) + 1) || s.slice(0, 166))), 'No aiming needed. Bring enemies, on the bar, calls more of them.'] })),
  // (2.103.2) Ko Ko, 30 December 2026: "make it as simple as possible to check out the new things you added ... with clear points and high reliability". `points`: what to try, in order; `quests`: side quests done; `lands`: where the hero must be a
  // moment later (test/realm.test.mjs plays every entry that has it). Each opens on the live site at ?try=<id>, and with another class at ?try=<id>&as=<path>.
  { id: 'dream', name: "Your path's dream", added: '2.110.2', cls: 'warrior', spec: 'samurai', level: 30, map: 'town', lands: 'dream', has: ['q', null], look: 'You fall asleep in Haven, and the dream begins by itself.', points: ['Click, or press Space, for the next line. It takes about six minutes.', 'The goal at the top says what to do. Nothing in a dream can hurt you.', 'For another path, change the end of the address: &as=corsair.'] },
  { id: 'plants', name: 'The Grovekeeper\'s plants', added: '2.110.0', cls: 'archer', spec: 'grovekeeper', level: 110, map: 'thistledown', cmd: { type: 'realm', do: 'crowd' }, lands: 'plants', has: ['w', 'Sylvan Sentinel'], look: 'Nine enemies stand in front of you to try them on.', points: ['Press A twice, near the enemies: two thorn-spitters grow. They spit with every third Q of yours.', 'Press R: the elder bloom breaks out, creeps over, whips and snaps.', 'Press R again, pointing past the enemies: it charges with its mouth open, then bites.'] },
  { id: 'windows', name: 'New window backgrounds', added: '2.109.0', cls: 'warrior', spec: 'samurai', level: 125, map: 'town', lands: 'windows', has: ['q', null], look: 'You are in Haven with your Inventory open. Every window is made of something that suits it now.', points: ['Tab, L, M, H and B: leather, night stone, paper, linen and an old library.', 'More, at the bottom right: the Auction House, Cash Shop, Expedition and Rankings.', 'Is anything harder to read than before? Tell me which window.'] },
  { id: 'merchant', name: 'The merchant and gear levels', added: '2.108.0', cls: 'warrior', spec: 'samurai', level: 125, map: 'fen', cmd: { type: 'realm', do: 'merchant' }, lands: 'merchant', has: ['q', null], look: 'The travelling merchant stands beside you, and his shop opens by itself. You have gold and shards to spend.', points: ['His four pieces lie open: read the level, the stars and the stats before you pay.', 'Click the Lucky Star and the other wares. Is it plain what each one does?', 'Press Tab. Gold levels are the best you can wear, pale ones are behind, blue ones are for later.'] },
  { id: 'rune', name: 'Runes, taken in under a second', added: '2.108.0', cls: 'warrior', spec: 'samurai', level: 125, map: 'fen', cmd: { type: 'realm', do: 'rune' }, lands: 'rune', has: ['q', null], look: 'A Rune of Lances stands a few steps to your right.', points: ['Read the card at the top, then step into the ring. It takes under a second, and you can keep fighting.', 'Press Five foes, on the bar at the top, and let the beams cut them.', 'The card now shows the time left, and how long your double EXP lasts.'] },
  { id: 'bosses', name: 'The Bosses window', added: '2.107.0', cls: 'warrior', spec: 'samurai', level: 60, cmd: null, lands: 'bosses', has: ['q', null], look: 'The Bosses window opens by itself, on the Warden. K opens it again.', points: ['Press Easy, Normal, Hard and Nightmare: level, health and pay change with each.', 'Press Fight. You land in its room and it begins four seconds later.', 'Press K and try another. Every boss and difficulty is open here.'] },
  { id: 'journal', name: 'The new Journal', added: '2.107.0', cls: 'warrior', spec: 'samurai', level: 110, map: 'town', lands: 'journal', has: ['q', null], look: 'The Journal opens by itself. J opens it again.', points: ['Press each ribbon on the right page: Goals, Quests, Glimmers, Story and Collection.', 'Press the four pictures on the left page. Each opens what it counts.'] },
  { id: 'floors', name: 'The dungeon: floor 1 and up', added: '2.107.0', cls: 'warrior', spec: 'samurai', level: 12, cmd: { type: 'realm', do: 'floor', n: 1 }, lands: 'floor', has: ['q', null], look: 'You start at the way into floor 1, at the level and with the gear a player would have.', points: ['Walk into a room: its enemies climb out as you enter. Every one that falls fills the gauge.', 'At 100% the blade takes you to the boss. Three stars if you are done with 2:30 left on the clock.', 'On the result card press Next floor, or pick any floor in the bar above and press Go in.'] },
  { id: 'smallwall', name: 'A small wall: floor 5', added: '2.107.0', cls: 'warrior', spec: 'samurai', level: 23, cmd: { type: 'realm', do: 'floor', n: 5 }, lands: 'floor', has: ['q', null], look: 'Every fifth floor has a tougher boss at the end.', points: ['Play it once. The boss should feel close, whether you win or not.', 'Press Level +5, then Gear for my level, then Go in again. It should clearly be easier.'] },
  { id: 'bigwall', name: 'A big wall: floor 10', added: '2.107.0', cls: 'warrior', spec: 'samurai', level: 39, cmd: { type: 'realm', do: 'floor', n: 10 }, lands: 'floor', has: ['q', null], look: 'Every tenth floor has a boss that is meant to stop you for a while.', points: ['Play it once. The boss takes almost three minutes for a hero of this level.', 'Press Level +5 twice, then Gear for my level, then Go in again. Now there should be stars in it.'] },
  { id: 'mounts', name: 'All five mounts', added: '2.103.0', cls: 'warrior', spec: 'samurai', level: 110, map: 'greenwood', quests: ['somebodyshog'], savePatch: { bossKills: { boss: 5, boss2: 1, boss3: 1, herald: 5, ashmother: 5, lookback: 5 } }, lands: 'mounts', has: ['q', null], look: 'This hero has already won every mount.', points: ['Press Y and watch the climb on. Run about, then press E to gallop.', 'Attack anything: you should jump off and strike at once.', 'Press Shift+Y and pick another. Press Y again.'] },
  { id: 'depth2162', name: 'Echo Depth', added: '2.16.2', gear: 'fit', cls: 'mage', spec: 'frostbinder', level: 120, savePatch: { gauntlet: { open: 5, best: { depth: 4, floors: 6, secs: 820, week: 1 } } }, cmd: { type: 'gauntlet', do: 'enter', depth: 5 }, has: ['q', null], look: 'A hero who has cleared all six at depth 4 goes into this week\'s Gauntlet at depth 5: its panel says Depth 5, there are three modifiers (a third joins at depth 3), and each boss has 60% more health and 32% more bite than at depth 1. Walk out (the door, 3 s) and talk to the Echo Ring\'s stones in Haven to see the depth picker (Depth 1 to 5) and the board.' },
  { id: 'gauntlet216', name: 'The Echo Gauntlet', added: '2.16.0', gear: 'fit' /* the fight as fitted (bosses' lengths: tools/bossttk.mjs) */, cls: 'rogue', spec: 'shadowdancer', level: 90, cmd: { type: 'gauntlet', do: 'enter' }, has: ['q', null], look: "Straight into this week's Echo Gauntlet: six bosses one after another at your level, the week's two modifiers on them, a boon of three after each floor (click or 1 2 3), five lives for the run. In Haven it is the Echo Ring's stones, on the west side." },
  { id: 'boss216', name: 'Bossing 2.0: the Warden', added: '2.16.0', gear: 'fit' /* the fight as fitted (bosses' lengths: tools/bossttk.mjs) */, cls: 'warrior', spec: 'bulwark', level: 40, map: 'wardengate', has: ['q', null], look: "The Warden's room. Watch the Break bar under his health: hit (and parry) to fill it; full, he is Broken for 6 s and takes 30% more. At 75% and 35% he starts The Last Count: hurt him enough before it ends or it lands on you. Fall and you lose one of 5 lives (hearts by his name), up again by the door. When he falls: your result, grade and best time." },
  { id: 'boss216b', name: 'Bossing 2.0: the Mycelord', added: '2.16.0', gear: 'fit' /* the fight as fitted (bosses' lengths: tools/bossttk.mjs) */, cls: 'mage', spec: 'pyromancer', level: 70 /* (the Mycelord's own level) */, map: 'sickroom', has: ['q', null], look: 'At 75% and 35% the Mycelord raises the Seedbeds: three wards round the room. While one stands he takes far less; break all three and he is Broken. His second phase starts at half health.' },
  { id: 'boss216c', name: 'Bossing 2.0: the Unmade', added: '2.16.0', gear: 'fit' /* the fight as fitted (bosses' lengths: tools/bossttk.mjs) */, cls: 'archer', spec: 'windrunner', level: 100 /* (the Unmade's own level) */, map: 'cradle', has: ['q', null], look: 'At 75% and 35% the Unmade sings Lullaby Dark: the room goes dark but for one circle of light. Get into it before the count ends, or the blow lands.' },
  { id: 'lunge2156', name: 'Q lunges in', added: '2.15.6', cls: 'warrior', spec: 'berserker', level: 60, has: ['q', null], look: 'Press Q (Bloodletter) at an enemy a few metres out of reach: you lunge in and the Q goes off where you land. Up to 4 m past its reach, never through rocks. Try it moving through a pack, and with the Warrior and Rogue without a subclass too.' },
  { id: 'samurai2154', name: 'The Samurai: Quiet Sheath on F, Hundred Moons on Z', added: '2.15.4', cls: 'warrior', spec: 'samurai', level: 60, has: ['b3', 'Hundred Moons'], look: 'Quiet Sheath is on F now (every cut leaves a wound; F opens them all). Z is new: Hundred Moons, a minute\'s wait. Press it in a pack: you vanish while crescents cross everything within 9 m eight times, then everything is stunned and your wounds open. Waiting Blade (D) now leaves the Afterimage.' },
  { id: 'berserker281', name: 'The Berserker reworked', added: '2.81.0', cls: 'warrior', spec: 'berserker', level: 60, has: ['z', 'Rend'], look: 'Q is three different blows, the third 11 m long. Rend (W) flies 14 m: press again and it is torn back with what it caught. E runs straight through them. Chain Axe (R): thrown, it grinds; press again and the chain hauls you to it. D is the leap. Crimson Oath (T) is a Limit Break now: 30 seconds, then a great wave. Z, X and C should look as hard as they hit.' },
  { id: 'brush215', name: 'Hiding in the brush', added: '2.15.2', cls: 'rogue', level: 40, has: ['q', null], look: "Walk into a thicket on any road: you turn see-through with a closed eye over your head, and enemies lose you. The brush is in each land's own colours now (straw-dry in Warden's Keep, snowy in the cold). A short tutorial plays the first time." },
  { id: 'pair_berserker', name: 'Skill pair: Tear Open', added: '2.15.2', cls: 'warrior', spec: 'berserker', level: 60, has: ['w', "Whirlwind"], look: "Rend (W) first, then Whirlwind (A) on what it marked. Rend leaves an Open Wound; Whirlwind tears each one open (60% harder), drags it in to you and heals you 2% of your health for each." },
  { id: 'pair_bulwark', name: 'Skill pair: Ram', added: '2.15.2', cls: 'warrior', spec: 'bulwark', level: 60, has: ['z', "Shield Bash"], look: "Shield Toss (D) first, then Shield Bash (W) on what it marked. Shield Toss dents what it strikes; Shield Bash on a dented enemy throws it 5 m (50% harder, stunned 1.4 s), and whatever it is thrown into is stunned too." },
  { id: 'pair_sharpshooter', name: 'Skill pair: Pinned', added: '2.86.0', cls: 'archer', spec: 'sharpshooter', level: 60, has: ['z', 'Flush'], look: "Dragonline (R) first, then Flush (W) on what it chained. A chained enemy is pinned as the dragon comes down (1.5 s, 60% harder), and half of Flush's cooldown comes back." },
  { id: 'pair_windrunner', name: 'Skill pair: Skyward', added: '2.15.2', cls: 'archer', spec: 'windrunner', level: 60, has: ['z', "Updraft"], look: "Crosswind (F) first, then Updraft (W) under what it marked. Crosswind buffets what it strikes; Updraft under a buffeted enemy throws it higher (40% harder) and the gust carries on to the two nearest." },
  { id: 'pair_grovekeeper', name: 'Skill pair: Overgrowth', added: '2.15.2', cls: 'archer', spec: 'grovekeeper', level: 60, has: ['b1', "Heartwood"], look: "Briar Wall (W) first, then Heartwood (D) on what it marked. Briar Wall leaves thorns; Heartwood roots a thorned enemy fast (1.6 s, 50% harder) and the thorns burst into everything within 3.5 m." },
  { id: 'pair_assassin', name: 'Skill pair: Venom Bloom', added: '2.15.2', cls: 'rogue', spec: 'assassin', level: 60, has: ['b3', "Death's Cross"], look: "Black Needle (W) first, then Death's Cross (Z) on what it marked. Black Needle envenoms; Death's Cross on an envenomed enemy is 80% harder and the venom bursts into everything within 3 m." },
  { id: 'pair_shadowdancer', name: 'Skill pair: Cut the Cord', added: '2.15.2', cls: 'rogue', spec: 'shadowdancer', level: 60, has: ['z', "Twin Fangs"], look: "Hanging Blades (D) first, then Twin Fangs (W) on what it marked. Hanging Blades leaves a blade over what it strikes; Twin Fangs cuts the cord: it falls a moment later for 70% more, and they are slowed by half for 2 s." },
  { id: 'pair_corsair', name: 'Skill pair: Money to Burn', added: '2.83.0', cls: 'rogue', spec: 'corsair', level: 60, has: ['z', "Powder Line"], look: "Coin Toss (D), then shoot it with Q, then Powder Line (W) under everybody it rang off to, and light it. A gilded enemy burns 60% harder and is stunned for 0.8 s, and the coin comes back a third sooner." },
  { id: 'pair_pyromancer', name: 'Skill pair: Flashover', added: '2.15.2', cls: 'mage', spec: 'pyromancer', level: 60, has: ['b2', "Backdraft"], look: "Fire Whirl (W) first, then Backdraft (F) on what it reached. Fire Whirl kindles what it reaches; Backdraft on a kindled enemy explodes: 80% of the blow to everything within 4 m." },
  { id: 'pair_frostbinder', name: 'Skill pair: Chilled Through', added: '2.15.2', cls: 'mage', spec: 'frostbinder', level: 60, has: ['b1', "Deep Freeze"], look: "Flash Freeze (W) first, then Deep Freeze (D) on what it froze. Flash Freeze chills; Deep Freeze on a chilled enemy freezes it solid at once (1.8 s, 50% harder) and shards fly into everything within 3 m." },
  { id: 'pair_leymage', name: 'Skill pair: Ley Arc', added: '2.15.2', cls: 'mage', spec: 'leymage', level: 60, has: ['z', "Ley Well"], look: "Ley Tether (F) first, then Ley Well (W) under what it marked. Ley Tether ties what it strikes; Ley Well under a tethered enemy arcs on to the three nearest (60% each) and gives back half its mana." },
  { id: 'combo215', name: 'Combo and EXP orbs', added: '2.15.2', cls: 'warrior', level: 30, has: ['q', null], look: 'Out on a levelling map, keep killing with no more than 10 s between kills: the combo counts at the right of the screen, and every 50th kill drops an EXP orb (blue, violet from 300, red from 800, gold from 2000). Walk over it.' },
  { id: 'sharp215', name: 'The Sharpshooter and her dragon', added: '2.86.0', cls: 'archer', spec: 'sharpshooter', level: 60, has: ['b3', 'Dragonback'], look: 'W (Flush): the dragon dives and throws them up; press again and shoot every one out of the air. R (Dragonline): chain a line of them; press again and the dragon drags them where you point. Z (Dragonback): ride her over the fight; press again to come down. D when her Hunger is full. T: Dragonsight, and T again for Deadeye.' },
  { id: 'rites215', name: 'Last Rites, a chain of executions', added: '2.15.1', cls: 'rogue', level: 25, has: ['r', 'Last Rites'], look: 'T: harder the more health the enemy has lost; a kill leaps you on by yourself to the next enemy within 9 m, up to four more. Try it on a pack you have worn down.' },
  { id: 'whirl', name: 'Whirlwind draws them in', added: '2.14.21', cls: 'warrior', spec: 'berserker', level: 40, has: ['w', 'Whirlwind'], look: 'Spin (W) near a pack: everything within 3 m of the spin\'s edge is drawn in a step a beat, so a pack gathers into it. Feed it with Q. Listen too: every hit now lands with a recorded knock, and a sweep, a spin and a dash each have a swoosh of their own (2.14.24, 2.14.25).' },
  { id: 'deepside', name: 'Things to do in the Deep', added: '2.14.2', cls: 'mage', level: 170, has: ['q', null], look: "Haven's people have new things to ask (Bram, Ines, Lark, Wren): a hunt with a twist and a piece of writing to find in each Depth. Are they worth the walk down?" },
  { id: 'hallroads', name: 'The roads to the Boss Hall', added: '2.14.0', cls: 'archer', level: 100, has: ['q', null], look: 'The Boss Hall now asks for a road first: Corra in Brinemark knows the Lantern Matron. Take the Waygate there, read the lamp-glass on Tidewrack, hunt, beat the Bell-Ringer, and the Hall opens. Does it make you want to meet her?' },
  { id: 'packs', name: 'Packs, cries and hits', added: '2.14.0', cls: 'warrior', level: 15, has: ['q', null], look: 'Out on any levelling map the spots hold three now. Listen to them fall (each kind its own cry), watch them flinch and fly, and the lower left counts each kill\'s EXP. Does the grind feel fuller?' },
  { id: 'archer9', name: "The Archer's cage and snap", added: '2.13.3', cls: 'archer', level: 15, has: ['z', 'Snap Shot'], look: 'Trip them with Tripline (R), then Snap Shot (W): a sure crit on anything that cannot move. Arrow Storm (T) cages what it opens on: try to leave and you are tripped and thrown back. Does the trip-then-snap rhythm feel good?' },
  { id: 'mage9', name: "The Mage's spark and meteor", added: '2.13.3', cls: 'mage', level: 15, has: ['z', 'Spark Lance'], look: 'Spark Lance (W) leaps from the first it strikes to two more. Meteor (T) breaks into four fragments that roll out. At the 2nd and 3rd Jobs, Flame Fan and Threefold Sigil learn tricks (make a level 59 Mage and level up).' },
  { id: 'rogue9', name: "The Rogue's marks and rips", added: '2.13.2', cls: 'rogue', level: 15, has: ['z', 'Flying Dagger'], look: 'Flying Dagger (W) marks: your next Q on it is a sure crit. Fan of Knives (A): press again to rip the knives back, dragging the pack in. Last Rites (T): a kill readies it again. Do the marks and the chain feel worth playing for?' },
  { id: 'juggle', name: "The Warrior's launch and juggle", added: '2.13.0', cls: 'warrior', level: 15, has: ['z', 'Lunge'], look: 'Lunge (W) carries the first foe and throws it up; Q three times ends in Falling Slam, which throws them up; Skyfall (T) launches a whole pack. Keep them up with blows (harder in the air), slam them down with a heavy one. Does it feel weighty? Is it readable?' },
  { id: 'jobups', name: 'Job upgrades (Archer)', added: '2.12.3', cls: 'archer', level: 60, has: ['c', 'Bank Shot'], look: 'At the 2nd and 3rd Jobs, your R and Bank Shot learned a new trick each, on their own (the tooltips say which). Do the tricks change how you play them? Make a level 29 Archer and level up to see the news.' },
  { id: 'magekit', name: 'Threefold Sigil', added: '2.11.0', cls: 'mage', level: 15, has: ['c', 'Threefold Sigil'], look: 'Place three sigils where you aim; the third closes the triangle and erupts. Does placing them feel deliberate, and is the eruption worth the setup?' },
  { id: 'roguekit', name: 'Pickpocket and Shadow Swap', added: '2.10.0', cls: 'rogue', level: 15, has: ['x', 'Pickpocket'], look: "Pickpocket an enemy's wind-up (steal it), then throw it back. Shadow Swap: throw the dagger, recast to trade places. Is the steal window readable?" },
  { id: 'warriorkit', name: 'Faultline and Flail Swing', added: '2.68.0', cls: 'warrior', level: 15, has: ['x', 'Faultline'], look: 'Send a crack along the ground and press again to burst out of it. Grab a foe, swing it round you, throw it.' },
  { id: 'archerkit', name: 'Tripline and Bank Shot', added: '2.7.1', cls: 'archer', level: 15, has: ['x', 'Tripline'], look: 'String a line between two places; recast to yank or zip. Bank Shot off walls and trees. Do they reward aiming?' },
  { id: 'qstring', name: 'Q as a combo string', added: '2.7.0', cls: 'warrior', level: 12, has: ['q', null], look: 'Press Q three times in rhythm: the third is a finisher with a hit-pause. Try it on every class (the class buttons above set this up for any of them).' },
];

/** The setup page's body. `pick` = { cls, spec, level, gear, story }; `kept` = the realm's saved hero, if any. */
export function realmSetupHtml(pick, kept) {
  const specs = Object.keys(SPECS).filter((s) => SPECS[s].cls === pick.cls);
  const gearOpts = [['typical', 'Like a player: the best of the drops a player of this level has seen'], ['fit', 'As the balance is fitted: a full set at this level\'s rung (Rare at 60, Epic +5 at 100...)'], ['base', 'Balance baseline: all Uncommon (what the balance numbers assume)'], ...RARITIES.map((r, i) => [String(i), `All ${r.name}`])];
  return `
    ${kept ? `<section class="rl-kept"><h3>Your last test hero</h3><p>${esc(CLASSES[kept.cls] ? CLASSES[kept.cls].name : kept.cls)}${kept.spec && SPECS[kept.spec] ? ', ' + esc(SPECS[kept.spec].name) : ''}, level ${kept.level}. ${kept.played ? `Played ${fmtTime(kept.played)} in the realm.` : ''}</p>
      <button type="button" class="primary" data-rl="continue">Continue with this hero</button></section>` : ''}
    ${''/* (2.84.4) Ko Ko: "I want to test the new classes here so that i can try out every skill without leveling each class to 200": one press each, first on the page */}
    <section class="rl-quick"><h3>Every class, every skill</h3>
      <p class="rl-note">Press one and you are in: every skill learned, geared for the level, dummies to hit from the bar at the top. <b>Other class</b> on that bar brings you back here.</p>
      <div class="rl-lv" role="group" aria-label="Level">Level ${[30, 60, 100, 150, 200].map((n) => `<button type="button" data-rlv="${n}" class="${n === (pick.quick || 200) ? 'on' : ''}">${n}</button>`).join('')}</div>
      ${CLASS_IDS.map((c) => `<div class="rl-line"><small>${esc(CLASSES[c].name)}</small>${Object.keys(SPECS).filter((s) => SPECS[s].cls === c).map((s) => `<button type="button" data-rgo="${s}"><img src="portraits/class/${s}.webp" alt="" draggable="false"><b>${esc(SPECS[s].name)}</b></button>`).join('')}</div>`).join('')}</section>
    <section><h3>Try what's new</h3><p class="rl-note">Each sets up a hero of the level a player meets it at.</p>
      ${(() => {
        // (2.15.0) Ko Ko: "the test relm could use headers to decide what is new and what i have already tested". New
        // first; what he has tried (everything up to REALM_TRIED, and any he marks) folded away below.
        const tried = realmTried();
        const row = (t, isNew) => `<li><button type="button" data-try="${t.id}"><b>${esc(t.name)}</b><small>${esc(CLASSES[t.cls].name)}, level ${t.level} &middot; ${esc(t.added)}</small></button><p>${esc(t.look)}</p>${isNew ? `<button type="button" class="link-btn rl-mark" data-tried="${t.id}">Mark as tried</button>` : ''}</li>`;
        const fresh = TRY_NEW.filter((t) => !tried.has(t.id)), old = TRY_NEW.filter((t) => tried.has(t.id));
        return `<h4 class="rl-head">New: not tried yet (${fresh.length})</h4>${fresh.length ? `<ul class="rl-new">${fresh.map((t) => row(t, true)).join('')}</ul>` : '<p class="rl-note">Nothing new since you last tried.</p>'}
      ${old.length ? `<details class="rl-old"><summary>Tried already (${old.length})</summary><ul class="rl-new">${old.map((t) => row(t, false)).join('')}</ul></details>` : ''}`;
      })()}</section>
    <section><h3>Or make your own</h3>
      <div class="pr-row" role="group" aria-label="Class">${CLASS_IDS.map((c) => `<button type="button" data-rcls="${c}" class="${c === pick.cls ? 'on' : ''}">${esc(CLASSES[c].name)}</button>`).join('')}</div>
      <div class="rl-grid">
        <label>Level <input id="realm-level" type="number" min="1" max="200" value="${pick.level}"></label>
        <label>Subclass (from level 30) <select id="realm-spec">${specs.map((s) => `<option value="${s}"${s === pick.spec ? ' selected' : ''}>${esc(SPECS[s].name)}</option>`).join('')}</select></label>
        <label class="rl-wide">Gear <select id="realm-gear">${gearOpts.map(([v, t]) => `<option value="${v}"${v === String(pick.gear) ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select></label>
        <label class="rl-wide rl-check"><input id="realm-story" type="checkbox"${pick.story ? ' checked' : ''}> The main story caught up to this level (off: start it from the beginning)</label>
      </div>
      <p class="rl-note">The levels are earned one by one (milestones, skill points and caches as they come), the jobs for the level are passed and the skill points spent as Auto spends them. The account is a new one: no other heroes, no rebirths. ${kept ? 'Making a new hero replaces the test hero above.' : ''}</p>
      <button type="button" class="primary" data-rl="make">Make this hero and go in</button></section>`;
}

/** "1h 05m", "12m 30s". */
export function fmtTime(secs) {
  secs = Math.max(0, Math.round(secs));
  const h = Math.floor(secs / 3600), m = Math.floor((secs % 3600) / 60), s = secs % 60;
  return h ? `${h}h ${String(m).padStart(2, '0')}m` : `${m}m ${String(s).padStart(2, '0')}s`;
}
const num = (n, d = 0) => (Number.isFinite(n) ? n.toLocaleString('en-US', { maximumFractionDigits: d, minimumFractionDigits: d }) : '–');

/** The power panel, from the world (its realm counts) and the realm's own record of levels. */
export function realmPowerHtml(w, levels) {
  const p = w.player, R = w.realm;
  if (!R || !p) return '';
  const toNext = Math.max(0, expToNext(p.level) - (p.exp || 0));
  const s = realmStats(R, w.time, toNext);
  const rows = (levels || []).slice(-8).reverse();
  return `
    <div class="rl-stats">
      <div><b>${num(s.killsMin, 1)}</b><span>kills a minute</span></div>
      <div><b>${num(s.dps)}</b><span>damage a second</span></div>
      <div><b>${num(s.takenSec)}</b><span>damage taken a second</span></div>
      <div><b>${num(s.expHr)}</b><span>EXP an hour${R.exp > 1 ? ` (at ×${R.exp})` : ''}</span></div>
      <div><b>${s.nextMin == null ? '–' : fmtTime(s.nextMin * 60)}</b><span>to level ${p.level + 1}${R.exp > 1 ? ` (×${R.exp})` : ''}</span></div>
      <div><b>${s.downs}</b><span>falls</span></div>
    </div>
    ${R.cd !== 1 ? `<p class="rl-warn">${R.cd === 0 ? 'No cooldowns' : 'Short cooldowns'}: these are not a player's numbers.</p>` : ''}
    <p class="rl-note">The last ${fmtTime(s.span)} of play. This visit: ${s.total.kills} kills in ${fmtTime(s.total.secs)} (${num(s.total.killsMin, 1)} a minute), ${s.total.downs} falls.</p>
    ${rows.length ? `<h4>Levels reached</h4><table class="rl-levels"><thead><tr><th>Level</th><th>Took</th><th>A player at ×1</th></tr></thead><tbody>${rows.map((r) => `<tr><td>${r.lv}</td><td>${r.took == null ? '–' : fmtTime(r.took)}</td><td>${r.took == null ? (r.how || '–') : r.mixed ? 'about ' + fmtTime(r.real) : fmtTime(r.real)}</td></tr>`).join('')}</tbody></table>
      <p class="rl-note">Play time in the realm for each level. "A player at ×1" scales the time by the EXP rate you played at; a level from the Level button took no play.</p>` : ''}
    <div class="rl-row"><button type="button" data-rb="clearLog">Start counting again</button></div>`;
}

export { REALM };
