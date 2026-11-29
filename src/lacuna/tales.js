// (1.5.1) Tales: Lacuna's side quests (the ! in the tracker). Small stories about the people of Sunmere, safe to skip,
// each with a scene to start it, a few things to do, a scene to end it, experience and a keepsake (a unique that
// never drops anywhere else). The page runs them (main.js: the tale runner); this file is what they are.
//
// A tale's steps:
//   talk    go to `who` (at `at`) and press E: plays `scene`
//   gather  pick `n` of something at `spots` (glints on the ground), out in the land
//   meet    go to `at` (someone waits there): plays `scene`
// `cast`: who stands where while the tale is open, by step (`from`, `to`: the steps they are there for).
import { HOME, HERBS, STAGE_AT_LEAST } from './story.js';
import { TOWN, TRAINING, heightAt, OLD_ROWAN, CAIRN, townHouses } from './land.js';

// The Silver Sash's lodging: the yellow house east of the plaza (its door toward the plaza, as the Hounds' is)
const SASH = { x: 28.0, z: -17.0 };
const toTown = Math.atan2(TOWN.z - SASH.z, TOWN.x - SASH.x);
export const SASH_DOOR = { x: SASH.x + Math.cos(toTown) * 3.9, z: SASH.z + Math.sin(toTown) * 3.9, a: toTown };
const bySash = (out, across) => ({ x: SASH_DOOR.x + Math.cos(toTown) * out + Math.cos(toTown + Math.PI / 2) * across, z: SASH_DOOR.z + Math.sin(toTown) * out + Math.sin(toTown + Math.PI / 2) * across });
// Ilse's stone: by the training ground, looking out over it (where she sat and told them they were doing it wrong)
export const ILSE_STONE = { x: 56.5, z: 6.0 };
// Frostbells: the high stones to the north, past the quarry road, where it is properly cold
export const FROST_AT = [{ x: -6, z: -158 }, { x: 9, z: -166 }, { x: -14, z: -172 }];

// The heart of the Wakewood: an old rowan, where the wolves have made their den this year
export const HEART = { x: -140, z: -32 };
export { OLD_ROWAN };
/** What Sorrel carries once his tale is done: a staff of rowan wood. */
export const SORREL_STAFF = { cls: 'mage', size: 1.75, staff: true };

// The cooper's house (the green one west of the Guild, barrels by its wall): Pell's kite is on its roof
const COOPER = townHouses().filter((h) => !h.guild && h.id === 'home_a_green').sort((p, q) => Math.hypot(p.x, p.z) - Math.hypot(q.x, q.z))[0];
const toPlaza = Math.atan2(TOWN.z - COOPER.z, TOWN.x - COOPER.x);
export const KITE_AT = { x: COOPER.x, z: COOPER.z, house: COOPER };
const PELL_AT = { x: COOPER.x + Math.cos(toPlaza) * 4.6 + Math.cos(toPlaza + Math.PI / 2) * 2.2, z: COOPER.z + Math.sin(toPlaza) * 4.6 + Math.sin(toPlaza + Math.PI / 2) * 2.2 };

// The tavern by the plaza (south-east), where a woman in a grey cape pays in silver and never drinks
const TAVERN = townHouses().find((h) => h.id === 'tavern_yellow' && Math.hypot(h.x - 16, h.z - 14) < 3);
const toPlazaT = Math.atan2(TOWN.z - TAVERN.z, TOWN.x - TAVERN.x);
const THESSALY_AT = { x: TAVERN.x + Math.cos(toPlazaT) * 4.4 - Math.cos(toPlazaT + Math.PI / 2) * 2.4, z: TAVERN.z + Math.sin(toPlazaT) * 4.4 - Math.sin(toPlazaT + Math.PI / 2) * 2.4 };
export { CAIRN };
export { THESSALY_AT };

// Brightwater's shrine, where people leave river stones for luck: Ilse's sister lives by the lake
export const HESTA_AT = { x: 133, z: 86 };
const SHRINE = { x: 136, z: 89 };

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
    steps: [
      { kind: 'talk', who: 'rowan', text: 'Rowan wants a word', label: 'Talk to Rowan', scene: letterStart },
      { kind: 'meet', at: HESTA_AT, r: 3.2, text: 'Take Rowan\'s letter to Ilse\'s sister, Hesta (the shrine at Brightwater, south-east)', lead: 'Hesta', scene: letterHesta },
      { kind: 'talk', who: 'rowan', text: 'Give Rowan what Hesta sent', label: 'Give Rowan what Hesta sent', scene: letterEnd },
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
  await a.camera([C[0], heightAt(S.x, S.z) + 1.45, C[1]], [S.x, heightAt(S.x, S.z) + 0.55, S.z], 0);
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
  const C = CAIRN, out = Math.atan2(me.z - C.z, me.x - C.x), g = heightAt(C.x, C.z);
  a.hero(C.x + Math.cos(out) * 1.25, C.z + Math.sin(out) * 1.25, out + Math.PI);
  await a.camera([C.x + Math.cos(out + 0.7) * 4.2, g + 1.7, C.z + Math.sin(out + 0.7) * 4.2], [C.x, g + 1.3, C.z], 0.8);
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
