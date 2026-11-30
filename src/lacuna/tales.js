// (1.5.1) Tales: Lacuna's side quests (the ! in the tracker). Small stories about the people of Sunmere, safe to skip,
// each with a scene to start it, a few things to do, a scene to end it, experience and a keepsake (a unique that
// never drops anywhere else). The page runs them (main.js: the tale runner); this file is what they are.
//
// A tale's steps:
//   talk    go to `who` (at `at`) and press E: plays `scene`
//   gather  pick `n` of something at `spots` (glints on the ground), out in the land
//   meet    go to `at` (someone waits there): plays `scene`
// `cast`: who stands where while the tale is open, by step (`from`, `to`: the steps they are there for).
import { HOME, HERBS, STAGE_AT_LEAST, atCrystal } from './story.js';
import { TOWN, TRAINING, heightAt, OLD_ROWAN, CAIRN, townHouses, GOAT_HOME } from './land.js';

// The Silver Sash's lodging: the yellow house east of the plaza (its door toward the plaza, as the Hounds' is)
const SASH = { x: 28.0, z: -17.0 };
const toTown = Math.atan2(TOWN.z - SASH.z, TOWN.x - SASH.x);
export const SASH_DOOR = { x: SASH.x + Math.cos(toTown) * 3.9, z: SASH.z + Math.sin(toTown) * 3.9, a: toTown };
const bySash = (out, across) => ({ x: SASH_DOOR.x + Math.cos(toTown) * out + Math.cos(toTown + Math.PI / 2) * across, z: SASH_DOOR.z + Math.sin(toTown) * out + Math.sin(toTown + Math.PI / 2) * across });
// Ilse's stone: by the training ground, looking out over it (where she sat and told them they were doing it wrong)
export const ILSE_STONE = { x: 56.5, z: 6.0 };
// Frostbells: the high stones to the north, past the quarry road, where it is properly cold
export const FROST_AT = [{ x: -6, z: -158 }, { x: 9, z: -166 }, { x: -14, z: -172 }];

// (1.5.6) where Wren tries her frost properly: among the frostbells on the high stones
export const FROST_MEET = { x: -3, z: -164 };

// (1.5.7) the Hollow Oak, at the far end of the Wakewood, and the dare stone by it (cut all over with initials)
export const HOLLOW_OAK = { x: -232, z: -78 };
export const DARE_STONE = { x: -227, z: -78 };

// The heart of the Wakewood: an old rowan, where the wolves have made their den this year
export const HEART = { x: -140, z: -32 };
export { OLD_ROWAN };
/** What Sorrel carries once his tale is done: a staff of rowan wood. */
export const SORREL_STAFF = { cls: 'mage', size: 1.75, staff: true };

// The cooper's house (the green one west of the Guild, barrels by its wall): Pell's kite is on its roof
const COOPER = townHouses().filter((h) => !h.guild && h.id === 'home_a_green').sort((p, q) => Math.hypot(p.x, p.z) - Math.hypot(q.x, q.z))[0];
const toPlaza = Math.atan2(TOWN.z - COOPER.z, TOWN.x - COOPER.x);
export const KITE_AT = { x: COOPER.x, z: COOPER.z, house: COOPER };
export const PELL_AT = { x: COOPER.x + Math.cos(toPlaza) * 4.6 + Math.cos(toPlaza + Math.PI / 2) * 2.2, z: COOPER.z + Math.sin(toPlaza) * 4.6 + Math.sin(toPlaza + Math.PI / 2) * 2.2 };

// The tavern by the plaza (south-east), where a woman in a grey cape pays in silver and never drinks
const TAVERN = townHouses().find((h) => h.id === 'tavern_yellow' && Math.hypot(h.x - 16, h.z - 14) < 3);
const toPlazaT = Math.atan2(TOWN.z - TAVERN.z, TOWN.x - TAVERN.x);
const THESSALY_AT = { x: TAVERN.x + Math.cos(toPlazaT) * 4.4 - Math.cos(toPlazaT + Math.PI / 2) * 2.4, z: TAVERN.z + Math.sin(toPlazaT) * 4.4 - Math.sin(toPlazaT + Math.PI / 2) * 2.4 };
export { CAIRN };
export { THESSALY_AT };

// Brightwater's shrine, where people leave river stones for luck: Ilse's sister lives by the lake
export const HESTA_AT = { x: 133, z: 86 };
const SHRINE = { x: 136, z: 89 };

// (1.5.4) Magistra Odile, out in front of the Guild hall (only while her tale wants her there; clear of its door and
// of the charter on the wall, so E is plainly for her)
const [ox, oz] = atCrystal(-1.5, -0.6);
export const ODILE_AT = { x: ox, z: oz };

// (1.5.4) Old Benno, by the signpost on the east road (the note under it: a lost grey goat called Duchess), and where
// she is: out in the east meadow, eating
export const BENNO_AT = { x: 113.5, z: -6 };
export { GOAT_HOME }; // by his gate, tied to a stake (once she is home)
export const DUCHESS_AT = { x: 165, z: 40 };
export const CLOVER_AT = [{ x: 138, z: 14 }];

/** Where a tale's cast stand, facing whom (computed: some of them face the hero's way in). */
const at = (p, face = null, loop = 'idle') => ({ x: p.x, z: p.z, face, loop });

export const TALES = {
  glass: {
    name: 'What the Glass Took',
    giver: 'dace',
    where: 'The Silver Sash\'s lodging, east of the plaza',
    // after the report (Dace says she has not been well since the glass)
    opens: (s) => STAGE_AT_LEAST(s, 'invitation') && !['tower', 'wards'].includes(s.stage),
    xp: 700,
    keepsake: 'frostbell',
    cast: {
      dace: [{ from: 0, to: 0, ...at(bySash(1.6, -1.4), 'out') }, { from: 3, to: 3, ...at(bySash(3.2, 2.2), 'out') }],
      wren: [{ from: 1, to: 3, ...at(bySash(0.5, 0.6), 'out', 'arms') }],
    },
    steps: [
      { kind: 'talk', who: 'dace', text: 'Dace wants a word (the Silver Sash\'s lodging, east of the plaza)', label: 'Talk to Dace', scene: glassStart },
      { kind: 'talk', who: 'wren', text: 'See Wren at the Silver Sash\'s door', label: 'Talk to Wren', scene: glassWren },
      { kind: 'gather', text: 'Pick frostbells on the high stones (north, past the quarry road)', n: 3, spots: FROST_AT, label: 'Pick the frostbell', look: 'frost', lead: 'Frostbells' },
      { kind: 'talk', who: 'wren', text: 'Bring the frostbells to Wren', label: 'Give Wren the frostbells', scene: glassEnd },
    ],
  },
  stone: {
    name: 'Where She Can Watch',
    giver: 'juni',
    where: 'Juni, wherever the Hounds are',
    // the spring after Ilse (once the contracts are posted), whenever the Hounds are about
    opens: (s) => STAGE_AT_LEAST(s, 'contracts') && !['tower', 'wards'].includes(s.stage),
    xp: 700,
    keepsake: 'thimble',
    cast: { juni: [{ from: 1, to: 2, ...at({ x: ILSE_STONE.x + 1.4, z: ILSE_STONE.z + 1.2 }, 'stone') }] },
    steps: [
      { kind: 'talk', who: 'juni', text: 'Juni wants to ask you something', label: 'Talk to Juni', scene: stoneStart, follows: true },
      { kind: 'gather', text: 'Pick three bunches of silverleaf (past the north gate)', n: 3, spots: HERBS, label: 'Pick the silverleaf', look: 'leaf', lead: 'Silverleaf' },
      { kind: 'meet', at: ILSE_STONE, r: 3.2, text: 'Bring the silverleaf to Ilse\'s stone (by the training ground)', lead: 'Ilse\'s stone', scene: stoneEnd },
    ],
  },
  staff: {
    name: 'Rowanwood',
    giver: 'sorrel',
    where: 'Sorrel, wherever the Hounds are',
    // after Vesper (his fire went out against him), whenever the Hounds are about
    opens: (s) => STAGE_AT_LEAST(s, 'contracts') && !['tower', 'wards'].includes(s.stage),
    xp: 900,
    keepsake: 'whittle',
    gift: { sorrel: SORREL_STAFF },
    steps: [
      { kind: 'talk', who: 'sorrel', text: 'Sorrel has a favour to ask', label: 'Talk to Sorrel', scene: staffStart },
      { kind: 'hunt', type: 'wolf', n: 4, at: HEART, r: 32, text: 'Drive the wolves from the old rowan (the heart of the Wakewood, west)', lead: 'The old rowan' },
      { kind: 'gather', text: 'Take a fallen branch from under the old rowan', n: 1, spots: [{ x: OLD_ROWAN.x + 2.2, z: OLD_ROWAN.z + 1.4 }], label: 'Take the fallen branch', look: 'leaf', lead: 'A fallen branch' },
      { kind: 'talk', who: 'sorrel', text: 'Bring Sorrel the rowan branch', label: 'Give Sorrel the branch', scene: staffEnd },
    ],
  },
  kite: {
    name: 'A Kite on the Roof',
    giver: 'pell',
    where: 'Pell, by the cooper\'s house (the green one, west of the Guild)',
    // once you have a path (and the run of the town), any time but the story's hardest parts
    opens: (s) => STAGE_AT_LEAST(s, 'ambush') && !['hunt', 'tower', 'wards'].includes(s.stage),
    xp: 450,
    keepsake: 'laces',
    cast: { pell: [{ from: 0, to: 2, ...at(PELL_AT, 'roof') }] },
    // (1.5.4) after a tale, its people stay where they were (E for a word): `after`
    after: { pell: { ...at(PELL_AT, 'plaza'), lines: [
      [['pell', 'I nearly touched the gutter today. Nearly.']],
      [['pell', 'Mum says I\'m still not allowed on roofs. She didn\'t say anything about you.']],
      [['pell', 'When I\'m a Hound I\'m going to have a kite on my sword. So people can find me.']],
      { tale: 'overdue', say: [['pell', 'The Guild lady says I can borrow another book. If I don\'t draw in it.'], ['pell', '...I\'m going to draw in it.']] },
      { tale: 'dare', say: [['pell', 'I\'m practising my letters. For next year. P, E, L, L. The Ls are easy.']] },
    ] } },
    steps: [
      { kind: 'talk', who: 'pell', text: 'A boy by the cooper\'s house looks upset', label: 'Talk to Pell', scene: kiteStart },
      { kind: 'reach', at: KITE_AT, r: 3.0, up: 1.8, text: 'Get Pell\'s kite off the cooper\'s roof (barrels, a double jump, a kick off the wall...)', label: 'Free the kite', lead: 'The kite' },
      { kind: 'talk', who: 'pell', text: 'Give Pell his kite', label: 'Give Pell his kite', scene: kiteEnd },
    ],
  },
  cairn: {
    name: 'The First Unwritten Contract',
    giver: 'thessaly',
    where: 'Thessaly, by the tavern (south-east of the plaza)',
    // after the circle: the Ninth Hand's first work for you
    opens: (s) => STAGE_AT_LEAST(s, 'act2'),
    xp: 1100,
    keepsake: 'signet',
    cast: { thessaly: [{ from: 0, to: 0, ...at(THESSALY_AT, 'plaza') }, { from: 3, to: 3, ...at(THESSALY_AT, 'plaza') }] },
    steps: [
      { kind: 'talk', who: 'thessaly', text: 'A woman in a grey cape, by the tavern', label: 'Talk to Thessaly', scene: cairnStart },
      { kind: 'hunt', type: 'golem', n: 2, at: CAIRN, r: 28, text: 'Settle the restless cairn golems round the carved cairn (the north stones, past the quarry road)', lead: 'The carved cairn' },
      { kind: 'meet', at: CAIRN, r: 2.6, text: 'Lay your hand on the carving', lead: 'The carved cairn', scene: cairnMeet },
      { kind: 'talk', who: 'thessaly', text: 'Tell Thessaly what you felt (by the tavern)', label: 'Talk to Thessaly', scene: cairnEnd },
    ],
  },
  letter: {
    name: 'Dear Hesta',
    giver: 'rowan',
    where: 'Rowan, wherever the Hounds are',
    // once the contracts are done and the lake is safe again
    opens: (s) => STAGE_AT_LEAST(s, 'report') && !['tower', 'wards'].includes(s.stage),
    xp: 800,
    keepsake: 'riverstone',
    cast: { hesta: [{ from: 1, to: 1, ...at(HESTA_AT, 'shrine') }] },
    after: { hesta: { ...at(HESTA_AT, 'shrine'), lines: [
      [['hesta', 'Take a stone for the shrine if you like. Everyone needs a little luck.']],
      [['hesta', 'The lake\'s quiet today. She liked it quiet.']],
      [['hesta', 'Tell Rowan the doll isn\'t for crying on. She\'d have said that.']],
      { tale: 'overdue', say: [['hesta', 'I miss that book already. Don\'t tell the Guild. They\'d want a fine.']] },
    ] } },
    steps: [
      { kind: 'talk', who: 'rowan', text: 'Rowan wants a word', label: 'Talk to Rowan', scene: letterStart },
      { kind: 'meet', at: HESTA_AT, r: 3.2, text: 'Take Rowan\'s letter to Ilse\'s sister, Hesta (the shrine at Brightwater, south-east)', lead: 'Hesta', scene: letterHesta },
      { kind: 'talk', who: 'rowan', text: 'Give Rowan what Hesta sent', label: 'Give Rowan what Hesta sent', scene: letterEnd },
    ],
  },
  overdue: {
    name: 'Overdue',
    giver: 'odile',
    where: 'Magistra Odile, by the Guild hall\'s door',
    // once you have taken Rowan's letter to Hesta (the last book is at her house)
    opens: (s) => !!(s.talesDone && s.talesDone.letter) && STAGE_AT_LEAST(s, 'report') && !['tower', 'wards'].includes(s.stage),
    xp: 900,
    keepsake: 'spectacles',
    cast: {
      odile: [{ from: 0, to: 4, ...at(ODILE_AT, 'plaza') }],
      pell: [{ from: 1, to: 2, ...at(PELL_AT, 'plaza') }],
      hesta: [{ from: 3, to: 3, ...at(HESTA_AT, 'shrine') }],
    },
    after: { odile: { ...at(ODILE_AT, 'plaza'), lines: [
      [['odile', 'Ilse\'s herbal has a waiting list. Three names. One of them is Juni\'s.']],
      [['odile', 'I have started reading the margins of every book that comes back. It is a terrible habit. I recommend it.']],
      [['odile', 'Rank E, provisional. I looked at it again this morning. I find I don\'t mind the word provisional as much as I did.']],
    ] } },
    steps: [
      { kind: 'talk', who: 'odile', text: 'Magistra Odile wants a word (by the Guild hall\'s door)', label: 'Talk to Magistra Odile', scene: overdueStart },
      { kind: 'talk', who: 'juni', text: 'Get "On the Proper Care of Bowstrings" back from Juni', label: 'Ask Juni for the book', scene: overdueJuni },
      { kind: 'talk', who: 'pell', text: 'Get "Beasts of the Wakewood, with Pictures" back from Pell (by the cooper\'s house)', label: 'Ask Pell for the book', scene: overduePell },
      { kind: 'meet', at: HESTA_AT, r: 3.2, text: 'Ask Hesta for Ilse\'s book (the shrine at Brightwater, south-east)', lead: 'Hesta', scene: overdueHesta },
      { kind: 'talk', who: 'odile', text: 'Take the three books back to Magistra Odile', label: 'Give Odile the books', scene: overdueEnd },
    ],
  },
  duchess: {
    name: 'Will Not Come When Called',
    giver: 'benno',
    where: 'Old Benno, by the signpost on the east road',
    // once you have the run of the land, any time but the story's hardest parts
    opens: (s) => STAGE_AT_LEAST(s, 'ambush') && !['hunt', 'tower', 'wards'].includes(s.stage),
    xp: 500,
    keepsake: 'goatbell',
    cast: { benno: [{ from: 0, to: 3, ...at(BENNO_AT, 'plaza') }] },
    after: { benno: { ...at(BENNO_AT, 'plaza'), lines: [
      [['benno', 'She ate my gloves this morning. Both of them. I was wearing one.']],
      [['benno', 'Look at her. Not a thought in her head. Lovely.']],
      [['benno', 'I took the sign down. Then I put it back up. Just in case.']],
    ] } },
    steps: [
      { kind: 'talk', who: 'benno', text: 'An old man by the signpost on the east road', label: 'Talk to Old Benno', scene: duchessStart },
      { kind: 'gather', text: 'Pick a sprig of purple clover (the meadow east of Benno\'s)', n: 1, spots: CLOVER_AT, label: 'Pick the purple clover', look: 'clover', lead: 'Purple clover' },
      { kind: 'lead', at: DUCHESS_AT, home: GOAT_HOME, r: 4.5, text: 'Find Duchess in the east meadow and lead her home to Benno', label: 'Show Duchess the clover', lead: 'Duchess', homeLead: 'Benno\'s gate' },
      { kind: 'talk', who: 'benno', text: 'Tell Benno that Duchess is home', label: 'Talk to Old Benno', scene: duchessEnd },
    ],
  },
  frost: {
    name: 'Cold Hands',
    giver: 'wren',
    where: 'Wren, at the Silver Sash\'s door (east of the plaza)',
    // after What the Glass Took (her frost is back, but quiet)
    opens: (s) => !!(s.talesDone && s.talesDone.glass) && !['hunt', 'tower', 'wards'].includes(s.stage),
    xp: 1000,
    keepsake: 'sash',
    cast: {
      wren: [{ from: 0, to: 0, ...at(bySash(0.6, 0.8), 'out') }, { from: 1, to: 3, ...at({ x: FROST_MEET.x - 0.8, z: FROST_MEET.z - 0.6 }, 'plaza') }],
      dace: [{ from: 3, to: 3, ...at({ x: FROST_MEET.x + 5, z: FROST_MEET.z + 4 }, 'plaza') }],
    },
    after: {
      wren: { ...at(bySash(0.6, 0.8), 'out'), lines: [
        [['wren', 'I froze the horse trough this morning. On purpose. Mostly on purpose.']],
        [['wren', 'Dace has stopped walking past. Now he just stands there, being near.']],
        [['wren', 'It\'s loud now, the frost. I like it loud.']],
      ] },
      dace: { ...at(bySash(3.0, 2.4), 'out'), lines: [
        [['dace', 'She\'s better. Don\'t tell her I said so. She\'ll say I fuss.']],
        [['dace', 'Still got the sash, Sprout? Don\'t wear it in front of the Guild. Or my captain. Or anyone.']],
        [['dace', 'Eighty-one, the glass says. Every year. ...You know, I\'ve never once asked what that\'s supposed to mean.']],
      ] },
    },
    steps: [
      { kind: 'talk', who: 'wren', text: 'Wren, at the Silver Sash\'s door', label: 'Talk to Wren', scene: frostStart },
      { kind: 'meet', at: FROST_MEET, r: 3.2, text: 'Meet Wren among the frostbells on the high stones (north, past the quarry road)', lead: 'Wren', scene: frostMeet },
      { kind: 'hunt', type: 'golem', n: 3, at: FROST_MEET, r: 32, text: 'Keep the cairn golems off Wren while she works', lead: 'The high stones' },
      { kind: 'talk', who: 'wren', text: 'See how Wren is doing', label: 'Talk to Wren', scene: frostEnd },
    ],
  },
  dare: {
    name: 'The Dare',
    giver: 'pell',
    where: 'Pell, by the cooper\'s house (the green one, west of the Guild)',
    // once his kite is back (and the Hounds' contracts have you out in the land)
    opens: (s) => !!(s.talesDone && s.talesDone.kite) && STAGE_AT_LEAST(s, 'contracts') && !['hunt', 'tower', 'wards'].includes(s.stage),
    xp: 750,
    keepsake: 'capbadge',
    cast: { pell: [{ from: 0, to: 3, ...at(PELL_AT, 'plaza') }] },
    steps: [
      { kind: 'talk', who: 'pell', text: 'Pell has something to ask you (by the cooper\'s house)', label: 'Talk to Pell', scene: dareStart },
      { kind: 'hunt', type: 'wolf', n: 3, at: HOLLOW_OAK, r: 30, text: 'Drive off the wolves round the Hollow Oak (the far end of the Wakewood, west)', lead: 'The Hollow Oak' },
      { kind: 'meet', at: DARE_STONE, r: 2.4, text: 'Carve your name on the dare stone by the Hollow Oak', lead: 'The dare stone', scene: dareCarve },
      { kind: 'talk', who: 'pell', text: 'Tell Pell you did it', label: 'Talk to Pell', scene: dareEnd },
    ],
  },
};
export const TALE_IDS = Object.keys(TALES);

// ---- the scenes (as the story's: a is the cutscene's script API)

async function glassStart(a) {
  a.bars(true);
  a.talkCam(true);
  await a.say('dace', 'Hounds\' stray. ...You got a minute?', { to: 'hero' });
  await a.say('dace', 'It\'s Wren. Since the glass, her ice is gone. Not weaker. Gone. She sits in there with the shutters closed.');
  await a.say('dace', 'The healers say it\'ll come back. They said that a month ago.');
  await a.say('hero', 'Is it because of me?', { to: 'dace' });
  await a.say('dace', 'She doesn\'t think so. I don\'t think so. ...Mostly I don\'t.', { to: 'hero' });
  await a.say('dace', 'She won\'t see me. Says I fuss. She might see you.');
  await a.say('dace', 'And don\'t tell her I asked.');
  a.talkCam(false);
  a.quiet();
  await a.fade(1, 0.5); // (whoever the tale sends elsewhere goes while the screen is dark)
  a.bars(false);
}

async function glassWren(a) {
  a.bars(true);
  a.talkCam(true);
  await a.say('wren', 'Dace sent you.', { to: 'hero' });
  await a.say('hero', '...No?', { to: 'wren' });
  await a.say('wren', 'He\'s terrible at hiding. He\'s been "just walking past" all week.');
  await a.say('wren', 'I\'m fine. I just can\'t feel it any more. It used to sit right here, like a cold coin in my chest. Now there\'s only me.');
  await a.say('hero', 'I\'m sorry.', { to: 'wren' });
  await a.say('wren', 'You keep saying that, as if you broke it. Sorrel came by. He thinks something got into that glass long before you touched it. Ash, he said.', { to: 'hero' });
  await a.say('wren', 'There are frostbells on the high stones, north, past the quarry road. They only grow where it\'s properly cold.');
  await a.say('wren', 'When I was little I\'d hold one, and my magic would answer, like a dog hearing its name.');
  await a.say('wren', 'Bring me three? I\'d go myself, but Dace would follow me with a blanket.');
  a.talkCam(false);
  a.quiet();
  a.bars(false);
}

async function glassEnd(a) {
  a.bars(true);
  a.talkCam(true);
  await a.say('wren', 'You found them. And they\'re still cold. ...All right. Here goes.', { to: 'hero' });
  await a.say('', 'She cups them in both hands. For a long moment, nothing. Then a thin white frost creeps over the petals, slow as breath on a window.');
  await a.say('wren', 'Oh.');
  await a.say('wren', 'It\'s there. It\'s quiet, but it\'s there.');
  a.actor('dace');
  a.walk('dace', ...[a.ctx.me.x + 1.8, a.ctx.me.z - 1.2]);
  await a.say('dace', 'Wren! You\'re out! Is that... is that frost?', { to: 'wren' });
  await a.say('wren', 'You were just walking past, I suppose.', { to: 'dace' });
  await a.say('dace', '...I was, actually.', { to: 'wren' });
  a.anim('wren', 'laugh');
  await a.say('wren', 'Liar.', { to: 'dace' });
  await a.say('wren', 'Here. My mother gave me this the day I first frosted a cup. It goes colder when something that matters is near. You should have it.', { to: 'hero' });
  await a.say('dace', 'Thanks, stray. ...Sprout. Thanks, Sprout.', { to: 'hero' });
  a.talkCam(false);
  a.quiet();
  a.bars(false);
}

async function stoneStart(a) {
  a.bars(true);
  a.talkCam(true);
  await a.say('juni', 'Sprout. Can I ask you something? You can say no.', { to: 'hero' });
  await a.say('juni', 'Rowan set a stone for Ilse. By the training ground, where she used to sit and tell us we were doing it all wrong.');
  await a.say('juni', 'I haven\'t been. Every time I start walking, my feet go somewhere else.');
  await a.say('juni', 'Will you come with me? And bring silverleaf. Three bunches. She always said three: one for the cut, one for the fever, one for luck.');
  await a.say('hero', 'I remember.', { to: 'juni' });
  await a.say('juni', '...Course you do. She taught you too.', { to: 'hero' });
  await a.say('juni', 'It grows past the north gate. I\'ll wait for you at the stone.');
  a.talkCam(false);
  a.quiet();
  await a.fade(1, 0.5); // (whoever the tale sends elsewhere goes while the screen is dark)
  a.bars(false);
}

async function stoneEnd(a) {
  const me = a.ctx.me;
  a.bars(true);
  await a.fade(1, 0.5);
  const S = ILSE_STONE, out = Math.atan2(TRAINING.ring.z - S.z, TRAINING.ring.x - S.x);
  // the two of them either side of the stone, the camera out on the training ground's side looking back at it
  const side = (k, s2) => [S.x + Math.cos(out) * k - Math.sin(out) * s2, S.z + Math.sin(out) * k + Math.cos(out) * s2];
  const H = side(0.9, -1.0), J = side(0.9, 1.0);
  a.hero(H[0], H[1], Math.atan2(S.z - H[1], S.x - H[0]));
  a.actor('juni', J[0], J[1]).face(S.x, S.z);
  const C = side(4.4, 0.25);
  await a.camera([C[0], 1.45, C[1]], [S.x, 0.55, S.z], 0); // (heights over the ground: the camera adds the ground itself)
  await a.fade(0, 0.9);
  await a.say('', 'A plain grey stone under a young tree, looking out over the training ground. Someone has cut ILSE into it, and under that, smaller: SHE WAS RIGHT THERE.', { cam: false });
  a.talkCam(true);
  await a.say('juni', 'Rowan did the letters. Took him all winter. He kept getting the S backwards.', { to: 'hero' });
  await a.say('', 'You lay the silverleaf on the stone. One for the cut, one for the fever, one for luck.');
  await a.say('juni', 'She\'d hate this, you know. Us standing about, sad. She\'d say...', { to: 'hero' });
  await a.say('hero', 'Eat something.', { to: 'juni' });
  a.anim('juni', 'laugh');
  await a.say('juni', 'She would! She absolutely would.', { to: 'hero' });
  a.actor('juni').face(TRAINING.targets[2].x, TRAINING.targets[2].z);
  await a.say('juni', 'Watch. This was her favourite.');
  a.anim('juni', 'shoot');
  await a.wait(0.8);
  await a.say('', 'Juni draws and looses in one breath. Far off across the field, an arrow thunks into the very middle of the farthest target.');
  await a.say('juni', 'She used to clap like an idiot. Every single time.');
  a.actor('juni').face(me.x, me.z);
  await a.say('juni', '...Thanks for coming, Sprout. I couldn\'t have, on my own.', { to: 'hero' });
  await a.say('juni', 'Here. This was hers. She\'d want it fixing people, not sitting in a drawer.');
  a.talkCam(false);
  a.quiet();
  await a.fade(1, 0.8);
  a.bars(false);
}

async function staffStart(a) {
  a.bars(true);
  a.talkCam(true);
  await a.say('sorrel', 'Sprout. A favour, if you\'ve got legs to spare.', { to: 'hero' });
  await a.say('sorrel', 'When Vesper came, my fire went out against him like a candle in a cellar. You saw.');
  await a.say('sorrel', 'That was the staff as much as me. Older than Juni and twice as cracked, and it wasn\'t much to start with.');
  await a.say('sorrel', 'There\'s an old rowan in the heart of the Wakewood. Rowan wood takes mana the way dry ground takes rain.');
  await a.say('sorrel', 'And no, I haven\'t told Rowan. He\'ll make the joke. He always makes the joke.');
  await a.say('sorrel', 'Wolves have made a den under it this year. Clear them off and bring me a fallen branch. Fallen, mind. You don\'t cut a rowan.');
  await a.say('hero', 'Why not?', { to: 'sorrel' });
  await a.say('sorrel', 'Bad luck. And it\'s rude.', { to: 'hero' });
  a.talkCam(false);
  a.quiet();
  a.bars(false);
}

async function staffEnd(a) {
  a.bars(true);
  a.talkCam(true);
  await a.say('sorrel', 'That\'s the one. Feel the weight of it.', { to: 'hero' });
  await a.say('', 'He turns it over in his hands, then takes out a knife. The shavings curl off pale and sweet-smelling. It takes him the rest of the afternoon, and he hums the whole time.');
  if (a.ctx.gift) a.ctx.gift('sorrel', SORREL_STAFF);
  await a.wait(0.6);
  await a.say('', 'When he plants the finished staff, light runs up the grain of it, green and gold, and settles in the knot at the top as if it has found a home.');
  await a.say('sorrel', 'Ha. Ha! Did you see that?', { to: 'hero' });
  await a.say('sorrel', 'The glass says I\'m a forty-two. Rowan wood doesn\'t care what the glass says.');
  await a.say('sorrel', 'Here. I carved the offcut for you. It isn\'t much. But it remembers where it came from, and so should you.');
  a.talkCam(false);
  a.quiet();
  a.bars(false);
}

async function kiteStart(a) {
  a.bars(true);
  a.talkCam(true);
  await a.say('pell', 'Are you a Hound? You\'re small for a Hound.', { to: 'hero' });
  await a.say('hero', 'I\'m Sprout.', { to: 'pell' });
  await a.say('pell', 'My kite\'s on the cooper\'s roof. The wind took it. Mum says I\'m not allowed on roofs.', { to: 'hero' });
  await a.say('pell', 'She\'s not your mum, though. So you\'re allowed.');
  await a.say('pell', 'Go up the barrels! That\'s what I\'d do. If I was allowed.');
  a.talkCam(false);
  a.quiet();
  a.bars(false);
}

async function kiteEnd(a) {
  a.bars(true);
  a.talkCam(true);
  await a.say('pell', 'You got it! You actually got it!', { to: 'hero' });
  await a.say('pell', 'Could you see the whole town from up there? Could you see the sea?');
  await a.say('hero', 'There isn\'t a sea.', { to: 'pell' });
  await a.say('pell', '...Could you see where the sea would be?', { to: 'hero' });
  await a.say('pell', 'Here. These are my lucky laces. They\'re why I jump so high. You should have them. You\'re really short.');
  a.talkCam(false);
  a.quiet();
  a.bars(false);
}

async function cairnStart(a) {
  a.bars(true);
  a.talkCam(true);
  await a.say('thessaly', 'Sprout. Walk with me a moment. Not far.', { to: 'hero' });
  await a.say('thessaly', 'Your first unwritten contract. Nothing is ever written down, so listen.');
  await a.say('thessaly', 'There\'s an old cairn on the north stones, past the quarry road. Shepherds have found their way by it for three hundred years. Last week, someone carved it.');
  await a.say('thessaly', 'The Unbound mark their roads. We think that\'s one of their marks. The golems up there have been restless ever since.');
  await a.say('thessaly', 'Settle them. Then put your hand on the carving and tell me what you feel. Only that.');
  await a.say('hero', 'Why me?', { to: 'thessaly' });
  await a.say('thessaly', 'Because when you touched the Telling Glass, it cracked. I\'d like to know what one of their marks does.', { to: 'hero' });
  a.talkCam(false);
  a.quiet();
  await a.fade(1, 0.5); // (whoever the tale sends elsewhere goes while the screen is dark)
  a.bars(false);
}

async function cairnMeet(a) {
  const me = a.ctx.me;
  a.bars(true);
  const C = CAIRN, out = Math.atan2(me.z - C.z, me.x - C.x);
  a.hero(C.x + Math.cos(out) * 1.25, C.z + Math.sin(out) * 1.25, out + Math.PI);
  // (1.5.7) heights over the ground (the camera adds it: given twice, at -5.7 m here, it was four metres underground)
  await a.camera([C.x + Math.cos(out + 0.7) * 4.2, 1.7, C.z + Math.sin(out + 0.7) * 4.2], [C.x, 1.3, C.z], 0.8);
  await a.say('', 'The cairn is taller than Rowan, grey and lichened. Cut into its face, fresh and pale, is a ring with a single line through it. The cuts are full of ash.', { cam: false });
  await a.say('', 'You lay your hand on it.', { cam: false });
  if (a.ctx.cairnLit) a.ctx.cairnLit(false);
  await a.flash('A keep of white stone. A courtyard full of people, laughing. Someone calling a name that might be yours.', 3.2);
  await a.say('', 'The ash in the cuts goes dark and cold, and spills out of them like dust. The mark is only a scratch now.', { cam: false });
  await a.say('hero', '...I knew that place.', { cam: false });
  a.bars(false);
}

async function cairnEnd(a) {
  a.bars(true);
  a.talkCam(true);
  await a.say('thessaly', 'Well?', { to: 'hero' });
  await a.say('hero', 'A keep. White stone. People I think I knew.', { to: 'thessaly' });
  await a.say('thessaly', '...There is no keep of white stone in Lacuna. I have seen every map the crown owns.', { to: 'hero' });
  await a.say('thessaly', 'And the mark broke when you touched it. That makes twice: the Glass, and now this.');
  await a.say('thessaly', 'Here. Every hand of the Ninth carries one. Don\'t show anyone. It doesn\'t exist.');
  a.talkCam(false);
  a.quiet();
  a.bars(false);
}

async function letterStart(a) {
  a.bars(true);
  a.talkCam(true);
  a.sheathe('rowan', true);
  await a.say('rowan', 'Sprout. You can write, can\'t you? Properly. Letters the right way round.', { to: 'hero' });
  await a.say('hero', 'I think so.', { to: 'rowan' });
  await a.say('rowan', 'Ilse had a sister. Hesta. Lives out at Brightwater, by the lake. Somebody should have written to her months ago. Somebody was me.', { to: 'hero' });
  await a.say('rowan', 'I\'ve tried. I get as far as "Dear Hesta" and then I\'m looking at the wall for an hour.');
  await a.say('rowan', 'So. I\'ll say it, you write it. Ready?');
  await a.say('', 'He paces. It takes him a long time to start, and then it doesn\'t stop: how Ilse patched up every one of them, how she sang badly on long roads, how she stood in front of a boy she\'d known a year and didn\'t think twice.');
  await a.say('rowan', '...Don\'t read it back. Just take it to her.', { to: 'hero' });
  await a.say('rowan', 'I\'ll know if it was wrong by her face. I don\'t want to see it.');
  a.talkCam(false);
  a.quiet();
  await a.fade(1, 0.5);
  a.bars(false);
}

async function letterHesta(a) {
  const me = a.ctx.me;
  a.bars(true);
  await a.fade(1, 0.4);
  const out = Math.atan2(me.z - HESTA_AT.z, me.x - HESTA_AT.x);
  a.hero(HESTA_AT.x + Math.cos(out) * 1.5, HESTA_AT.z + Math.sin(out) * 1.5, out + Math.PI);
  a.actor('hesta').face(me.x, me.z);
  await a.camera([HESTA_AT.x + Math.cos(out + 0.9) * 4, 1.6, HESTA_AT.z + Math.sin(out + 0.9) * 4], [SHRINE.x * 0.3 + HESTA_AT.x * 0.7, 0.9, SHRINE.z * 0.3 + HESTA_AT.z * 0.7], 0);
  await a.fade(0, 0.8);
  await a.say('', 'A woman is setting a river stone on the shrine. She has Ilse\'s way of standing, as if she is about to tell you to sit down.', { cam: false });
  a.talkCam(true);
  await a.say('hesta', 'You\'re the small one. From the Hounds. She wrote about you.', { to: 'hero' });
  await a.say('', 'She reads the letter twice. The second time she laughs at something, and then she doesn\'t.');
  await a.say('hesta', 'He never could spell. She used to say his letters were like being shouted at by a kind dog.');
  await a.say('hesta', 'Here. Give him this.');
  await a.say('', 'A rag doll, very old, covered in stitches. Terrible ones round the arms, better ones further down, and near the end, small and neat and perfect.');
  await a.say('hesta', 'She practised on it. Every stitch she ever learned is on there somewhere. He should have it.', { to: 'hero' });
  await a.say('hesta', 'And this is for you. For the shrine, or for your pocket. Everyone needs a little luck.');
  a.talkCam(false);
  a.quiet();
  await a.fade(1, 0.6);
  a.bars(false);
}

async function letterEnd(a) {
  a.bars(true);
  a.talkCam(true);
  await a.say('rowan', 'Well? Did she...', { to: 'hero' });
  await a.say('hero', 'She laughed. Then she sent you this.', { to: 'rowan' });
  await a.say('', 'Rowan turns the doll over in his big hands, reading the stitches the way you would read a letter.');
  await a.say('rowan', '...These are awful.', { to: 'hero' });
  await a.say('rowan', 'Look. They get better.');
  await a.say('rowan', 'Thank you, Sprout. Go on. I\'m... I\'m fine. Go on.');
  a.talkCam(false);
  a.quiet();
  a.bars(false);
}

async function overdueStart(a) {
  a.bars(true);
  a.talkCam(true);
  await a.say('odile', 'Rank E, provisional. You will forgive me if I put that to use.', { to: 'hero' });
  await a.say('odile', 'The Guild keeps a small library. It is small because nobody returns anything.');
  await a.say('odile', 'Three books are overdue. I have written. I have asked. I have sent a very stern note.');
  await a.say('hero', 'Who has them?', { to: 'odile' });
  await a.say('odile', '"On the Proper Care of Bowstrings." Juni, of the Iron Hounds. Four years.', { to: 'hero' });
  await a.say('odile', '"Beasts of the Wakewood, with Pictures." A boy called Pell. He signed for it with a drawing of a wolf.');
  await a.say('', 'She turns a page of her ledger, and stops.');
  await a.say('odile', '"Herbs of the Lacuna, Common and Uncommon." Ilse, of the Iron Hounds. Taken out the week before the Wakewood.');
  await a.say('odile', '...I am sorry. I did not look before I spoke. Her things will have gone to her sister. You need not ask.');
  await a.say('hero', 'I\'ll ask.', { to: 'odile' });
  await a.say('odile', '...Thank you. And tell them there is no fine. Except for Juni.', { to: 'hero' });
  a.talkCam(false);
  a.quiet();
  a.bars(false);
}

async function overdueJuni(a) {
  a.bars(true);
  a.talkCam(true);
  await a.say('juni', 'Sprout! What\'s that face for?', { to: 'hero' });
  await a.say('hero', 'Magistra Odile wants her book back. The one about bowstrings.', { to: 'juni' });
  await a.say('juni', '...I\'m still reading it.', { to: 'hero' });
  await a.say('hero', 'It\'s been four years.', { to: 'juni' });
  await a.say('juni', 'It\'s very dense.', { to: 'hero' });
  await a.say('', 'She digs it out of the bottom of her quiver. It is forty pages long.');
  await a.say('juni', 'Fine. Fine! Here. The jam on page nine was Rowan. Tell her that was Rowan.');
  await a.say('juni', 'Did she say anything about a fine?');
  await a.say('hero', 'No fine. Except for you.', { to: 'juni' });
  a.anim('juni', 'laugh');
  await a.say('juni', '...Honestly? Fair.', { to: 'hero' });
  a.talkCam(false);
  a.quiet();
  a.bars(false);
}

async function overduePell(a) {
  a.bars(true);
  a.talkCam(true);
  await a.say('pell', 'Sprout! Did you come to see me jump? I can nearly reach the gutter now.', { to: 'hero' });
  await a.say('hero', 'The Guild wants its wolf book back.', { to: 'pell' });
  await a.say('pell', 'Oh. ...Is she cross?', { to: 'hero' });
  await a.say('hero', 'No fine.', { to: 'pell' });
  await a.say('pell', 'Good. I haven\'t got any money. I\'ve got a stone with a hole in it.', { to: 'hero' });
  await a.say('', 'He hands it over. Every wolf in it has been given a little hat, in charcoal.');
  await a.say('pell', 'They looked cold.');
  await a.say('pell', 'I didn\'t do the hogs. Hogs are rude.');
  a.talkCam(false);
  a.quiet();
  a.bars(false);
}

async function overdueHesta(a) {
  const me = a.ctx.me;
  a.bars(true);
  await a.fade(1, 0.4);
  const out = Math.atan2(me.z - HESTA_AT.z, me.x - HESTA_AT.x);
  a.hero(HESTA_AT.x + Math.cos(out) * 1.5, HESTA_AT.z + Math.sin(out) * 1.5, out + Math.PI);
  a.actor('hesta').face(me.x, me.z);
  await a.camera([HESTA_AT.x + Math.cos(out - 0.9) * 4, 1.6, HESTA_AT.z + Math.sin(out - 0.9) * 4], [HESTA_AT.x, 0.9, HESTA_AT.z], 0);
  await a.fade(0, 0.8);
  a.talkCam(true);
  await a.say('hesta', 'Sprout. Twice in one season. Has he written again?', { to: 'hero' });
  await a.say('hero', 'Not this time. Ilse borrowed a book from the Guild. About herbs.', { to: 'hesta' });
  await a.say('hesta', '...The green one, with the cracked spine. It came with her things.', { to: 'hero' });
  await a.say('', 'She goes in and comes back with it, and doesn\'t hand it over straight away. Every margin is full: small, neat writing, little drawings of leaves, and here and there, underlined twice, EAT SOMETHING.');
  await a.say('hesta', 'I\'ve been reading it at night. It\'s like she\'s talking to me. Telling me I\'m doing it wrong.');
  await a.say('hesta', 'Take it. A book like this should be used. She\'d say so.');
  await a.say('hesta', 'Only tell them about the margins. So nobody rubs them out.');
  a.talkCam(false);
  a.quiet();
  await a.fade(1, 0.6);
  a.bars(false);
}

async function overdueEnd(a) {
  a.bars(true);
  a.talkCam(true);
  await a.say('odile', 'Bowstrings, with jam. Wolves, in hats.', { to: 'hero' });
  await a.say('odile', 'And Ilse\'s.');
  await a.say('', 'She opens it and turns the pages slowly, one at a time.');
  await a.say('odile', '...She has corrected the author. Twice on this page alone. She was right both times.');
  await a.say('odile', 'This one stays on the shelf. Every apprentice who takes it out will read her. I will write that in the ledger, in ink.');
  await a.say('hero', 'Magistra? Is the glass ever wrong?', { to: 'odile' });
  await a.say('odile', 'When I was ten, I put my hands on that glass. Nineteen, it said. Water. About a cupful.', { to: 'hero' });
  await a.say('odile', 'I wanted the Silver Sash. I got this desk. I have read ten thousand tellings since, and I have told every one of them the number does not change.');
  await a.say('odile', 'It doesn\'t. But I think I may have been telling people the wrong half.');
  await a.say('odile', 'Here. My first spectacles. I have stronger ones now. You seem to see what the glass doesn\'t; perhaps they will help.');
  a.talkCam(false);
  a.quiet();
  a.bars(false);
}

async function duchessStart(a) {
  a.bars(true);
  a.talkCam(true);
  await a.say('benno', 'You read my sign. Nobody reads my sign. I put it up the spring before last.', { to: 'hero' });
  await a.say('hero', 'The goat?', { to: 'benno' });
  await a.say('benno', 'Duchess. Grey, one horn chipped, opinions about everything. She went out the gate a fortnight ago and she\'s been eating the east meadow ever since.');
  await a.say('benno', 'I can see her from here. She can see me. She will not come.');
  await a.say('hero', 'Have you tried calling her?', { to: 'benno' });
  await a.say('benno', 'Have I tried... Lad. It\'s on the sign.', { to: 'hero' });
  await a.say('benno', 'She\'ll follow purple clover, though. Only the purple. There\'s a patch past my wall, going east. Wave a sprig under her nose and walk home slow.');
  await a.say('benno', 'And don\'t let her near your laces.');
  a.talkCam(false);
  a.quiet();
  a.bars(false);
}

async function duchessEnd(a) {
  a.bars(true);
  a.talkCam(true);
  await a.say('benno', 'Well, look at that. Look at her. Not a thought in her head.', { to: 'hero' });
  await a.say('', 'Duchess eats the last of the clover, then starts on the hem of Benno\'s coat. He doesn\'t stop her.');
  await a.say('benno', 'Two weeks I\'ve stood at this gate. Two weeks. And you just walk up and she trots after you like a dog.');
  await a.say('hero', 'It was the clover.', { to: 'benno' });
  await a.say('benno', 'It was not the clover. I\'ve had clover. She likes you, is what it is. No accounting for goats.', { to: 'hero' });
  await a.say('benno', 'The sign said reward. Here. Her old bell. She ate the cord off it, so it\'s on a new one.');
  await a.say('benno', 'Ring it if you\'re ever lost. She won\'t come. But you\'ll feel better.');
  a.talkCam(false);
  a.quiet();
  a.bars(false);
}

async function frostStart(a) {
  a.bars(true);
  a.talkCam(true);
  await a.say('wren', 'Sprout. You\'ve got the look of someone with nothing to do. Good.', { to: 'hero' });
  await a.say('wren', 'It\'s back, the frost. You saw. But it\'s quiet, like a voice in the next room.');
  await a.say('wren', 'I want to try it properly. All of it, as hard as I can, somewhere I can\'t freeze anyone\'s washing.');
  await a.say('hero', 'The high stones?', { to: 'wren' });
  await a.say('wren', 'Where the frostbells grow. Cold helps. And if it goes wrong, the only thing I hurt is some grass.', { to: 'hero' });
  await a.say('wren', 'The golems up there don\'t like noise, though. I\'ll need someone to keep them busy while I concentrate.');
  await a.say('wren', 'Don\'t tell Dace. He\'ll bring a blanket. He\'ll bring soup.');
  a.talkCam(false);
  a.quiet();
  await a.fade(1, 0.5); // (she goes ahead while the screen is dark)
  a.bars(false);
}

async function frostMeet(a) {
  const me = a.ctx.me;
  a.bars(true);
  await a.fade(1, 0.4);
  const W = { x: FROST_MEET.x - 0.8, z: FROST_MEET.z - 0.6 }, out = Math.atan2(me.z - W.z, me.x - W.x);
  a.hero(W.x + Math.cos(out) * 1.6, W.z + Math.sin(out) * 1.6, out + Math.PI);
  a.actor('wren', W.x, W.z).face(me.x, me.z);
  await a.camera([W.x + Math.cos(out + 1.0) * 4.4, 1.6, W.z + Math.sin(out + 1.0) * 4.4], [W.x, 1.1, W.z], 0);
  await a.fade(0, 0.8);
  a.talkCam(true);
  await a.say('wren', 'You came. Right. Stand back a bit. Further. ...A bit further.', { to: 'hero' });
  await a.say('', 'She stands among the frostbells and holds both hands out over them, palms down. For a long moment, nothing.');
  await a.say('', 'Then the cold comes up out of the ground like a breath let go. Frost runs out under her hands in feathers, across the grass, up the stems, white and glittering.');
  await a.say('wren', 'Oh. Oh, there you are.');
  await a.say('', 'Somewhere among the stones, something very large and very old starts to move.');
  await a.say('wren', 'That\'ll be the noise, then. Sprout! Keep them off me. I can\'t stop now. I don\'t want to stop now.', { to: 'hero' });
  a.talkCam(false);
  a.quiet();
  a.bars(false);
}

async function frostEnd(a) {
  a.bars(true);
  a.talkCam(true);
  await a.say('wren', 'Look. Look at it.', { to: 'hero' });
  await a.say('', 'The whole hollow is white. Every frostbell is rimed to the tips, and the ground is frozen in long, curling patterns, like ferns, or writing.');
  await a.say('wren', 'It isn\'t quiet. It was never quiet. I was being careful with it.');
  await a.say('wren', 'The glass didn\'t take it. It just... frightened it. Frightened me.');
  a.actor('dace');
  a.walk('dace', ...[a.ctx.me.x + 2.0, a.ctx.me.z + 1.2]);
  await a.say('', 'Someone is coming up the slope at a run, carrying a pot.'); // (he arrives while it is told: then he speaks, in the shot)
  await a.say('dace', 'Wren! I was just... I happened to be... is that all you?', { to: 'wren' });
  await a.say('wren', 'You were just walking past. On the high stones. Two hours from town.', { to: 'dace' });
  await a.say('dace', '...I brought soup.', { to: 'wren' });
  a.anim('wren', 'laugh');
  await a.say('wren', 'Of course you did.', { to: 'dace' });
  await a.say('dace', 'Sprout. Here. My old sash, from when I was new. Silver Sash don\'t give these out to anyone outside. So I lost it. Just now. Near you.', { to: 'hero' });
  await a.say('wren', 'He means thank you.', { to: 'hero' });
  a.talkCam(false);
  a.quiet();
  a.bars(false);
}

async function dareStart(a) {
  a.bars(true);
  a.talkCam(true);
  await a.say('pell', 'Sprout. Have you heard about the Hollow Oak?', { to: 'hero' });
  await a.say('pell', 'It\'s in the Wakewood, right at the far end. It\'s split down the middle where the lightning got it.');
  await a.say('pell', 'Everyone brave carves their name on the stone by it. My cousin did. She says it isn\'t even scary. She\'s lying. You can tell by her letters. They\'re all wobbly.');
  await a.say('hero', 'Do you want to go?', { to: 'pell' });
  await a.say('pell', 'I\'m eight. Mum would explode. Actually explode.', { to: 'hero' });
  await a.say('pell', 'But you could. Then you could tell me what it\'s like. And next year, when I\'m nine, I\'ll know.');
  await a.say('pell', 'There\'s wolves round it, though. Lots. That\'s why it\'s brave.');
  a.talkCam(false);
  a.quiet();
  a.bars(false);
}

async function dareCarve(a) {
  const me = a.ctx.me;
  a.bars(true);
  await a.fade(1, 0.4);
  // (the pines crowd it, and their crowns hang low: the shot is from above them, looking down on the stone)
  const S = DARE_STONE, out = 5.5;
  void me;
  // Sprout on the far side of the stone, facing it (and so the camera); the shot between the two of them
  a.hero(S.x - Math.cos(out) * 0.9, S.z - Math.sin(out) * 0.9, out);
  await a.camera([S.x + Math.cos(out + 0.25) * 3.2, 4.6, S.z + Math.sin(out + 0.25) * 3.2], [S.x - Math.cos(out) * 0.45, 0.7, S.z - Math.sin(out) * 0.45], 0); // (from above the crowns, looking down)
  await a.fade(0, 0.8);
  await a.say('', 'A flat stone at the foot of the split oak, cut all over with initials, dozens of them, each with a line under it. The oldest are worn almost smooth.', { cam: false });
  await a.say('', 'The newest ones shake a little, as if whoever carved them kept looking over their shoulder.', { cam: false });
  await a.say('', 'You find a clear space near the bottom and carve, as carefully as you can: SPROUT. Then, because it seems right, a line under it.', { cam: false });
  await a.say('hero', '...It isn\'t that scary.', { cam: false });
  await a.say('', 'Somewhere far off in the trees, a wolf howls.', { cam: false });
  await a.say('hero', 'It\'s a bit scary.', { cam: false });
  await a.fade(1, 0.5);
  a.bars(false);
}

async function dareEnd(a) {
  a.bars(true);
  a.talkCam(true);
  await a.say('pell', 'Did you do it? Did you really do it?', { to: 'hero' });
  await a.say('hero', 'S, P, R, O, U, T. With a line under.', { to: 'pell' });
  await a.say('pell', 'Were your letters wobbly?', { to: 'hero' });
  await a.say('hero', '...A bit.', { to: 'pell' });
  await a.say('pell', 'Good. That means it was really brave.', { to: 'hero' });
  await a.say('pell', 'Here. I made it. It\'s for when I\'m a Hound. You can keep it until then.');
  a.talkCam(false);
  a.quiet();
  a.bars(false);
}
