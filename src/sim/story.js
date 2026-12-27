// The story, told the way the player finds it: people in Haven who give quests,
// and signs, notes and carvings left along the road. Everything here is data;
// sim/world.js tracks progress and pays rewards, and the UI just shows the text.
//
// THE STORY (spoilers, kept here so the pieces below stay consistent)
// (1.6, docs/design/chapter-2-topdown.md) The old world is Votum, where what people want hard enough comes
// true. Over generations its desire and malice grew the Primordials under the mountain; long ago a few drank
// from them and rose as the Granted. Queen Maren kept Asterfell, Votum's last bright kingdom, at peace. Nineteen
// years ago her child sickened and no physician could say why: the court's greed, aimed at the heir, fed on
// purpose by the Granted. A star (a Primordial: Wanting) fell on the peak. The Queen carried the child up to it
// and asked: "Let nothing I love be taken from me." It filled the child with more than a child can hold; in one
// night it burst out and came down the mountain as light. It would have killed everyone, but nothing she loved
// could be taken, and she loved her whole kingdom. They did not die; they wore out and emptied, and they get
// back up every time they fall. Those are the Husks.
//   - Captain Aldric barred the Keep's gate from the inside so the unmaking
//     would not reach the low road. He is still guarding it: The Warden.
//   - Brother Tobin, the royal physician, tried to grow a cure that would let
//     people die, from the one thing that still rots. It grew through him:
//     The Mycelord.
//   - The Queen is still at the top, beside the star: The Unmade.
//   - Her nurse, Wren, carried the child down to Haven and never told it.
// The child is the hero. That is why the hero wakes up in Haven after every
// defeat, and why The Unmade rises again two minutes after she falls: the wish
// holds for as long as there is something left that she loves.
//
// THE ECHO RING (the arena)
// Before he went up the mountain for good, Tobin set shards of the fallen star
// into a ring of standing stones on the hill behind Haven, to study it. The
// glass remembers. Press a shard into the stones and they call up echoes of
// what the mountain has made, wave after wave, and at the deepest waves the
// echoes of the three who became bosses. Echoes fall like anything else and
// keep coming. Every unmade creature carries a sliver of the star inside it,
// which is why the things on the road drop starglass shards (the "tickets" in
// the code), and why the Ring needs one to wake. Sister Odile, Tobin's
// apprentice, is the one who knows what the stones are.

/** People in Haven. `at` is where they stand; `look` is how they are drawn. */
import { onS, M_NPCS, M_QUESTS, M_SIGNS, M_ORIGIN, M_WAITING } from './menderstory.js';
import { pathQuests } from './pathquests.js'; // (2.73.0)
import { SETTLERS } from './wishkeep.js';
import { CONFIG } from '../config.js';
import { JOBS, TRIAL } from './jobs.js'; // (1.24)
import { farStory, farBossLoot } from './farlands.js'; // (level 200) the Far Lands' people, quests and writing
import { hallStory } from './hallquests.js'; // (2.14.0) the roads to the Boss Hall's bosses
import { deepSideStory } from './deepside.js'; // (2.14.2) the Deep's side quests

export const NPCS = {
  wren: {
    name: 'Elder Wren', role: 'Elder of Haven', at: [-3.4, -2.0],
    look: { robe: 0x6a5a7a, trim: 0xd8cfc0, hair: 0xe8e4dc, scale: 0.95 },
    greet: "Come in, love, sit yourself down. You've your mother's way of standing in a doorway, you know that? ...Ah, never mind an old woman. What is it you need?",
    idle: "Go on, then, see what's out yonder. The fire'll be in when you get back. It always is.",
    after: "The husks on the road lay down in the night, every one, the way folk lie down when they're tired right through. Carried you down that mountain, I did. Would do it again tomorrow.",
  },
  bram: {
    name: 'Bram', role: 'Smith', at: [6.4, -2.8],
    look: { robe: 0x5a3a2a, trim: 0x2a2a30, hair: 0x3a2a20, scale: 1.1 },
    greet: "Forge is hot, aye. If it came down off yon mountain, I can use it. Came out of the Keep? Then don't be telling me whose it were.",
    idle: "Nowt needed just now. Come back once you've a few more levels on you.",
    after: "Forge went cold this morning. First time in nineteen years. Stood there and let it, like a daft beggar. Then lit it again, didn't I.",
  },
  odile: {
    name: 'Sister Odile', role: 'Herbalist', at: [-6.4, 1.8], // (1.94) her stall sold potions; (2.5.2) Merrow's does now (a shop is its own NPC)
    look: { robe: 0x3a6a5a, trim: 0xe8e4dc, hair: 0x8a5a3a, scale: 1 },
    greet: "Herbs, bones and boils, love. If it's all three, sit down first.\n\nWhat've you done to yourself?",
    idle: "Nowt wants picking, lancing or burying. Go on, enjoy it. It never lasts.",
    after: "Things rot now. Yesterday's herbs are wilting on the sill. Never been so glad to see summat die. Tobin would have laughed himself silly.",
    garden: "Quieter out here than you'd think. He's nearly done now. I'll tell him you came by.",
  },
  // (2.42.0) Neve, the snow rabbit of the game's own mark. Ko Ko, 24 December 2026: "I would like to make her have relevance in the
  // story, but maybe not as some hidden powerful god". She is a snow rabbit somebody built by Haven's gate the winter the star
  // came down. The Queen's wish let nothing go, so she did not thaw; some winters on, she got up. She is no one's plan and has no
  // power: she lights the lamps. When the wish is put down (`unwish`) she starts to melt like anything made of snow, and what
  // keeps her after that is Haven taking turns to fetch snow. Voice: Haven's words, learnt by listening; takes things
  // literally; counts lamps; cold does not trouble her and she forgets that it troubles others.
  neve: {
    name: 'Neve', role: 'Lamplighter', at: [4.4, 8.6],
    look: { robe: 0x26366e, trim: 0xf0f2ff, hair: 0xdfe3ff, scale: 1 },
    greet: "Mind, it's slippy there. That's me. I stand still too long.\n\nTwenty-two lamps in Haven, and it's cold light in all of them, so don't go warming your hands. What is it?",
    idle: "Lamps are lit. Ask me again when it gets dark.",
    after: "The well froze over, and then it unfroze. Is it meant to do that? Nobody'll give me a straight answer.",
    greetBy: [['nv_lamps', "Hung that lamp lower, the one you fetched. It's gone again. I've left another.\n\nWhat is it?"], ['nv_coat', "Pip wants to know was I a big rabbit or a little rabbit. How would I know? I couldn't turn my head.\n\nWhat is it?"], ['nv_rabbits', "Showed him ears. He did four, and they were all left ones.\n\nWhat is it?"], ['nv_thaw', "Tomas came back with a whole barrow of it. Bram brought a bucket, and it was mostly bucket.\n\nWhat is it?"]],
  },
  // (15 Dec) Ko Ko: "a very limited name change token that can be used at an admin NPC": the keeper of Haven's rolls,
  // where a hero still called by its class takes a name of its own (main.js renderRegistrar)
  // (2.5.2) Ko Ko: "make dedicated shop NPCs rather than lumping the quests and shops": Haven's shops, each its own
  // person with no quests. Merrow sells and brews potions (the stall Odile kept); Aldo sells Mastery Books.
  merrow: {
    name: 'Merrow', role: 'Potion Shop', at: [-8.0, 3.6], provisioner: true, shop: true,
    look: { robe: 0x7a3a4a, trim: 0xf0d8a0, hair: 0xb06a3a, scale: 0.95 },
    greet: "Red for the body, blue for the head. Odile grows it, I bottle it. What'll it be?",
    idle: "Shelves are full. Take what you need before the road does.",
    after: "Shelves are full. Take what you need before the road does.",
  },
  aldo: {
    name: 'Aldo Vane', role: 'Bookseller · Skill Tomes', at: [7.6, 6.4], /* (off the square's east line: tests and fights cross it) */ bookseller: true, shop: true,
    look: { robe: 0x2a3a5a, trim: 0xc8b070, hair: 0xd8d0c8, scale: 1.0 },
    greet: "Every book here was written by someone who did the thing better than they had any right to. Read one, and so will you.",
    idle: "Mind the spines. Some of them are older than the town.",
    after: "Mind the spines. Some of them are older than the town.",
  },
  // (2.56.0) Ko Ko: "fragments for gear should be traded from NPCs not randomly exchanged in the inventory" (ui/trader.js). Voice: carried other people's packs for eleven
  // years; weighs everything, admires nothing
  crake: {
    name: 'Crake', role: 'Trophy Trader', at: [4.3, -7.4], trader: true, shop: true,
    look: { robe: 0x4a4438, trim: 0xc8a860, hair: 0x5a5048, scale: 1.0 },
    greet: "Eleven years I carried packs into the Boss Hall. Never swung at a thing. Now I buy what the rest of you carry out.\n\nOn the scale. Mind your fingers.",
    idle: "Fragments, coins, shards. Dust, if you've swept it up. All of it goes on the scale.",
    after: "Fragments, coins, shards. Dust, if you've swept it up. All of it goes on the scale.",
  },
  registrar: {
    name: 'Ines', role: 'Keeper of the Rolls', at: [-3.6, 4.4],
    look: { robe: 0x2f4a6a, trim: 0xd8c890, hair: 0x2a2018, scale: 0.92 },
    greet: "Every soul that comes through Haven goes in the rolls. Ink's dry on most of them. Yours? Let's have a look.",
    idle: "The rolls are in order. Mind the ink, it's still wet on the new ones.",
    after: "The rolls are in order. Mind the ink, it's still wet on the new ones.",
  },
  pip: {
    name: 'Pip', role: 'Orphan of the Greenwood road', at: [4.0, 3.2], // (1.32) a step further from the Waygate's post (was 3.2, 3.6: a hero walking between them was wedged)
    look: { robe: 0xb0522e, trim: 0xd8b060, hair: 0x5a3a20, scale: 0.68 },
    greet: "You off out the gate? You always come back. Nobody else always comes back.",
    idle: "I'm all right. Watching the gate. Somebody's got to.",
    after: "He came in. Da came in, and sat by the fire, and he knew me. Then he went to sleep. Wren says that's all right now. Reckon it is.",
    rest: "Wear the scarf every day. Wren says it's miles too big. I'll grow into it.",
    walk: "Walked next to Da today, all the way to the bridge. He didn't know me. But he slowed down a bit. Reckon he slowed down for me.",
  },
  // Red Scarf, Part Two (0.47): Pip's father on the Greenwood road, still walking home.
  tomashusk: {
    name: 'Tomas', role: 'a husk with a red scarf', where: 'greenwood', husk: true,
    look: { robe: 0x5a5a4a, trim: 0xb02a2a, hair: 0x2a2a2a, scale: 1 },
    greet: "He doesn't look at you. He's walking slowly toward Haven, the way he has every evening for nineteen years, a red scarf wound twice round his neck. His lips keep moving on the same name, over and over: Pip.",
    idle: 'He keeps walking.',
  },
  // An Ending for Tobin (0.47): Odile's apprentice, at her stall once she has gone to the garden.
  lark: {
    name: 'Lark', role: "Odile's apprentice, at her stall", at: [-6.4, 1.8], as: 'odile', onlyFlag: 'tobin',
    look: { robe: 0x6a8a5a, trim: 0xd8c8a0, hair: 0xc89a4a, scale: 0.92 },
    greet: "Sister Odile's out in the garden now, with Brother Tobin. Left me her notes, her stall, and a right lot of opinions about thyme.\n\nWhat can I get you?",
    idle: "Sister Odile's notes say you're not to buy owt you don't need. Ignoring that bit, me.",
  },
  // Pip's father (0.45): after the Unwish he comes home, once. onlyAfter: only in Haven then, until spoken to.
  tomas: {
    name: 'Tomas', role: "Pip's father, home", at: [4.6, 4.9], onlyAfter: true,
    look: { robe: 0x4a5a3a, trim: 0x8a7a5a, hair: 0x3a2a1a, scale: 1.02 },
    greet: "Nineteen years, past this door at dusk. Could never remember why I shouldn't come in. Tonight it came to me that I could.\n\nWhere's my lad? No, don't tell me. I can hear him. I'll just sit with him a while.",
    idle: "Just going to sit with him a while.",
  },
};
// Chapter 2 (1.7, docs/design/chapter-2-topdown.md): Lacuna's people, in Sunmere (map). showAfter / hideAfter:
// here only once that quest is done / gone once it is ready or done (world.js npcHere).
Object.assign(NPCS, {
  // (1.92) The towns' people. Each region's town has three of its own, and its own way of talking: Charwick's
  // fire-trade plainness ("cold iron", "sound"), Hearthstead's welcome ("guest", "by the long dark"), Saltgate's
  // courtesy and counting ("by your leave", "a fair measure"), Lanternrest's hush ("soft now", "mind your light"),
  // Windbreak's shouted shorthand ("hold fast", "fair wind") and Last Light's vigil ("stand easy", "the watch keeps").
  // None of them asked the star for anything: each town is still there because of something its people kept doing.
  // (2.4) People out on the roads (maps.js places each a few steps from a way in). Ko Ko, 15 Dec 2026: "Severe lack of
  // quests to level up"; field NPCs "can have their own circumstance and should give worth while rewards. Just like
  // maple. They can have different number of quests, ensuring the player gets enough exp to progress the main story."
  // Each is out there for a reason of their own, and none of them knows more of the story than the road they stand on.
  gw_hobb: {
    name: 'Hobb', role: 'Angler', map: 'greenwood', by: 'town', off: 7,
    look: { robe: 0x4a5a3a, trim: 0xc8b890, hair: 0xb8b0a0, scale: 1.0 },
    greet: "Mind the line. Took me all morning to get it that straight.\n\nBest pools in the valley are up this road. Fish don't care what walks the bank. Wish I could say the same.",
    idle: "Quiet morning. They're biting, if you've a mind.",
  },
  th_wenna: {
    name: 'Wenna Thistlewood', role: 'Beekeeper', map: 'thistledown',
    look: { robe: 0xc8a040, trim: 0x5a4020, hair: 0x7a4a2a, scale: 0.96 },
    greet: "Don't flap. They can tell when you flap.\n\nThirty hives on this meadow, my mother's and hers before. The honey's the best in the valley, and lately everything with legs wants a taste.",
    idle: "Hear that hum? That's a happy hive. Mostly.",
  },
  fn_mabry: {
    name: 'Mabry Reed', role: 'Reed-cutter', map: 'fen',
    look: { robe: 0x5a6a4a, trim: 0x8a7a50, hair: 0x3a2a1a, scale: 1.04 },
    greet: "Reeds don't cut themselves, and the fen doesn't care that I've a roof to thatch before the rains.\n\nKeep to the hummocks. The water's deeper than it looks, and it looks deep.",
    idle: "Two more bundles and I'll call it a day. Said that an hour ago.",
  },
  rd_corwin: {
    name: 'Corwin Ashby', role: "Charcoal burner's son", map: 'ridge',
    look: { robe: 0x3a3430, trim: 0x9a5a2a, hair: 0x2a2018, scale: 0.92 },
    greet: "My da burned charcoal on this ridge for twenty years. He's laid up with his chest now, so it's me.\n\nI know which kiln is which. I don't know half of what he knew. I'm learning it fast.",
    idle: "Da says a kiln's like a person: let it go cold and it cracks.",
  },
  ch_hale: {
    name: 'Sister Hale', role: 'Mender of the roadside shrine', map: 'cinderhollow',
    look: { robe: 0xd8d0c0, trim: 0x7a2a2a, hair: 0x8a8078, scale: 0.98 },
    greet: "Peace on your road. There was a shrine here before the fire, and there will be one after, if I have anything to say about it.\n\nI can mend a wall. I cannot mend it with those things wandering through.",
    idle: "One stone at a time. That is how everything is built.",
  },
  og_fennick: {
    name: 'Fennick', role: 'Forester', map: 'oldgrowth',
    look: { robe: 0x3a5030, trim: 0x8a6a3a, hair: 0x6a5a40, scale: 1.08 },
    greet: "Every tree in this wood has a mark, and every mark has a reason. Some to fell, most to keep.\n\nI walk the marks twice a year. This year the wolves walk them with me, and they don't care for my reasons.",
    idle: "Hear the wood? It's never truly quiet. That's how you know it's well.",
  },
  fr_tamsin: {
    name: 'Tamsin Holt', role: 'Mountain guide', map: 'frost',
    look: { robe: 0x7a3a2a, trim: 0xe8e0d0, hair: 0xd8c8a0, scale: 1.0 },
    greet: "Lost? No? Good. Most people who stand where you're standing are, and it's my job to find them.\n\nI've a party waiting out the weather in the high hut. Getting them down is the easy part. Getting up there is the trouble.",
    idle: "Wind's backing west. Give it an hour.",
  },
  tn_ide: {
    name: 'Ide', role: 'Tarn fisher', map: 'tarn',
    look: { robe: 0x3a4a5a, trim: 0xa0b0c0, hair: 0x9a9a9a, scale: 0.94 },
    greet: "Stillwater. My grandmother named it, and she was right: you could set a cup on it.\n\nThe fish are as fine as ever. It's the bank that's gone strange. Armour, walking about, where nobody's lived for years.",
    idle: "Patience, friend. The tarn rewards it.",
  },
  dn_rasha: {
    name: 'Rasha', role: 'Caravan scout', map: 'dunes',
    look: { robe: 0xd8b070, trim: 0x2a5a7a, hair: 0x1a1210, scale: 1.02 },
    greet: "You're upwind of me, which means you're either brave or new. Either way, welcome.\n\nMy caravan waits two dunes back. I scout the way, I mark it, they follow. Lately the way keeps getting eaten.",
    idle: "Sand's moving. Always is. You learn to move with it.",
  },
  gf_vell: {
    name: 'Vell', role: 'Glassblower', map: 'glassflats',
    look: { robe: 0x5a3a5a, trim: 0xd8c8e8, hair: 0xc84a2a, scale: 0.96 },
    greet: "Careful where you step: every shard out here is worth something to someone. Mostly to me.\n\nThe flats make glass no furnace can. Clear as a held breath. I came for a season, and that was three seasons ago.",
    idle: "Hold one up to the light. Go on. Told you.",
  },
  ln_dorrit: {
    name: 'Dorrit', role: 'Lamplighter', map: 'longnight',
    look: { robe: 0x2a2a3a, trim: 0xe8b040, hair: 0x5a4a3a, scale: 0.98 },
    greet: "Evening. It's always evening here, so I'm never wrong.\n\nThere are forty lamps on this road. I light them, they go out, I light them again. Somebody coming the other way might need one, that's all.",
    idle: "Twenty-two, twenty-three... where was I.",
  },
  sp_wynn: {
    name: 'Wynn', role: 'Signal-keeper', map: 'spire',
    look: { robe: 0x4a5a7a, trim: 0xe8e0d0, hair: 0xa0a0a0, scale: 1.04 },
    greet: "Flags at dawn, fire at dusk. If the cliffs are clear, the valley knows it by breakfast.\n\nThat's the idea, anyway. Hard to signal 'all clear' when it isn't.",
    idle: "Red over white means come ahead. Nobody's asked in a while.",
  },
  tt_brask: {
    name: 'Old Brask', role: 'Storm-watcher', map: 'thunderhead',
    look: { robe: 0x3a3a4a, trim: 0x8a9ab0, hair: 0xe8e8e8, scale: 1.06 },
    greet: "Felt that? Air's thin and sharp. Storm in it by nightfall.\n\nI've watched the weather off this shelf for forty years and written down every bit of it. Somebody ought to know what the sky's been up to.",
    idle: "Pressure's dropping. Pressure's always dropping up here.",
  },
  mw_ilka: {
    name: 'Ilka', role: 'Quarrier', map: 'maw',
    look: { robe: 0x5a4a40, trim: 0xb07a3a, hair: 0x2a1a14, scale: 1.1 },
    greet: "The Maw's black stone splits clean and never weathers. Best building stone there is.\n\nMy crew walked off when the ground started walking about. I didn't. Somebody's got to finish an order.",
    idle: "Tap, listen, split. That's the whole trade.",
  },
  gl_senna: {
    name: 'Senna', role: 'Surveyor', map: 'glassfields',
    look: { robe: 0x4a5a5a, trim: 0xd8c890, hair: 0x6a3a2a, scale: 0.96 },
    greet: "Don't move. Sorry, you're in my sightline. There. Thank you.\n\nNobody's ever mapped these fields properly. The ground's glass, the glass shifts, and the maps are wrong by spring. I intend to get one right.",
    idle: "Forty paces north, three west. Or was it east.",
  },
  ds_callum: {
    name: 'Callum', role: 'Diver', map: 'drownedstair',
    look: { robe: 0x2a4a5a, trim: 0x9ac0c8, hair: 0x8a6a40, scale: 1.02 },
    greet: "The stair goes down further than anyone's been. I've been further than anyone.\n\nPeople dropped things down here when the water came up. Rings, letters, a child's shoe. I bring them up. Somebody always wants them back.",
    idle: "Hold your breath long enough and the water goes quiet.",
  },
  cw_marta: {
    name: 'Marta Kilnwright', role: 'Kiln-keeper of Charwick', map: 'charwick', at: [-3.4, -2.0],
    look: { robe: 0x4a3a30, trim: 0xd86a2a, hair: 0x8a8078, scale: 1.02 },
    greet: "Mind the kiln, it's hot on that side.\n\nCold iron: Charwick burnt charcoal for the Keep for forty years, and when the Keep stopped answering, Charwick kept burning. A kiln you let go cold cracks. So do people.",
    idle: "Kilns are fed. Nothing wants doing but the waiting.",
  },
  cw_odo: {
    name: 'Odo Barrow', role: 'Carter', map: 'charwick', at: [4.0, 3.2],
    look: { robe: 0x6a5a40, trim: 0x2a2420, hair: 0x4a3a2a, scale: 1.06 },
    greet: "Wheels are sound, axle's sound, and there's nowhere to take a load. Daft, keeping a cart greased for a road nobody uses.\n\nStill. Day the road opens, somebody'll want a cart.",
    idle: "Cart's ready. Road isn't. Same as yesterday.",
  },
  cw_bran: {
    name: 'Brannoch', role: "Off the Keep's wall", map: 'charwick', at: [6.4, -2.8],
    look: { robe: 0x50545c, trim: 0x8a2a22, hair: 0x2a2a2a, scale: 1.08 },
    greet: "Eleven years on the Keep's wall. Left the day the Warden stopped knowing our names.\n\nHe wasn't cruel, before. Write that down somewhere. He asked to hold that gate for ever, and cold iron, he's holding it.",
    idle: "Watching the wall from the wrong side. Old habit.",
  },
  hs_ingrid: {
    name: 'Ingrid', role: 'Hearth-keeper', map: 'hearthstead', at: [-3.4, -2.0],
    look: { robe: 0x7a3a2a, trim: 0xf0e6d0, hair: 0xe0d8c8, scale: 1.0 },
    greet: "Sit, guest. The fire's for anyone; that is the whole law here.\n\nIt has burned since before the star. Nobody wished for it. Somebody gets up in the night and feeds it, and in the morning somebody else does. That is all a fire asks.",
    idle: "Warm yourself, guest. The road will still be there.",
  },
  hs_tove: {
    name: 'Tove', role: 'Ice-fisher', map: 'hearthstead', at: [4.0, 3.2],
    look: { robe: 0x3a5a7a, trim: 0xd8e8f0, hair: 0xb8a070, scale: 0.98 },
    greet: "You've the look of someone who's never sat on ice for six hours waiting on one fish. Best hours there are.\n\nNothing to wish for out there. Fish comes or it doesn't.",
    idle: "Lines are mended. Waiting on the weather, guest.",
  },
  hs_arne: {
    name: 'Arne', role: 'Who walked back', map: 'hearthstead', at: [6.4, -2.8],
    look: { robe: 0x5a5a62, trim: 0x9ab0c0, hair: 0xf0f0f0, scale: 1.04 },
    greet: "Sit closer, guest. Old bones want the fire more than young ones.\n\nFour of us went north to see why the mornings were getting shorter. One walked back. By the long dark, he would rather it had been one of the others.",
    idle: "Still here, guest. Still counting mornings.",
  },
  sg_sefa: {
    name: 'Sefa Longmeasure', role: 'Master of the Salt Scale', map: 'saltgate', at: [-3.4, -2.0],
    look: { robe: 0xe8dcc0, trim: 0x2a6a8a, hair: 0x2a2018, scale: 1.0 },
    greet: "Shade first, business after. Sit, sit.\n\nSaltgate sells three things: salt, glass, and water by the measure. A fair measure, always. A town that cheats on water is a town of ghosts by summer, star or no star.",
    idle: "By your leave: the scale is busy. Take some shade.",
  },
  sg_nilo: {
    name: 'Nilo', role: 'Glass-picker', map: 'saltgate', at: [4.0, 3.2],
    look: { robe: 0xc89a5a, trim: 0x9ad8e8, hair: 0x5a3a20, scale: 0.97 },
    greet: "Careful where you sit, that sack's all edges.\n\nSand's only glass that hasn't been asked nicely. That's what the old pickers said. Heat asks. We just go round after and pick up.",
    idle: "Sorting. Blue from green, whole from chipped. Shade's over there.",
  },
  sg_dalia: {
    name: 'Dalia', role: 'Caravan-guide', map: 'saltgate', at: [6.4, -2.8],
    look: { robe: 0x7a2a4a, trim: 0xe8c860, hair: 0x1a1210, scale: 1.03 },
    greet: "By your leave, traveller: which way did you come in? East. Good. East is still a road.\n\nA guide who says she knows the sand is selling something. The sand keeps its own books. We only read them.",
    idle: "No caravan today. The sand keeps its own books.",
  },
  lr_pell: {
    name: 'Old Pell', role: 'Lamp-warden', map: 'lanternrest', at: [-3.4, -2.0],
    look: { robe: 0x3a4a3a, trim: 0xf0d080, hair: 0xd0d0c0, scale: 0.98 },
    greet: "Soft now. Voices carry down here.\n\nMind your light: that's the first rule and the last. Every door in Lanternrest has a lamp, and every lamp has someone who trims it. The dark's patient. So are we.",
    idle: "Soft now. Lamps are trimmed. Rest your eyes.",
  },
  lr_mirren: {
    name: 'Mirren', role: 'Spore-farmer', map: 'lanternrest', at: [4.0, 3.2],
    look: { robe: 0x6a4a7a, trim: 0xa8e0c0, hair: 0x3a2a3a, scale: 0.99 },
    greet: "Don't mind the smell. It's the good kind; means the beds are working.\n\nFolk up top think nothing grows without sun. Bless their wicks. Half of what they eat started down here.",
    idle: "Beds are turned. Nothing to do now but let them be, soft and slow.",
  },
  lr_hush: {
    name: 'Hush', role: 'Who goes deepest', map: 'lanternrest', at: [6.4, -2.8],
    look: { robe: 0x2a2a34, trim: 0x80c0a0, hair: 0x101014, scale: 1.05 },
    greet: "...\n\nSorry. You get out of the way of talking, down where it's deepest. Mind your light and say what you came to say.",
    idle: "... Nothing new below. That's the good news.",
  },
  wb_brisa: {
    name: 'Brisa', role: 'Gale-warden', map: 'windbreak', at: [-3.4, -2.0],
    look: { robe: 0x2a4a6a, trim: 0xe84a3a, hair: 0x8a5a3a, scale: 1.03 },
    greet: "Hold fast! ...No, you're lee-side of the wall, you're all right. Habit.\n\nWindbreak's one wall and what hides behind it. The wind took the rest. We fly the flags so the next town knows we're still here. Nobody's answered in a while. We fly them anyway.",
    idle: "Flags are up. Wind's steady. Hold fast.",
  },
  wb_tam: {
    name: 'Tam Kiteman', role: 'Kite-flyer', map: 'windbreak', at: [4.0, 3.2],
    look: { robe: 0xe8e0d0, trim: 0x3a8ad8, hair: 0xc88a3a, scale: 0.96 },
    greet: "Mind the lines! Sorry. Sorry. They're everywhere, I know.\n\nA kite doesn't fight the wind. That's the whole trick. You give it something to hold on to and let the wind do the wanting.",
    idle: "Splicing line. Fair wind to you!",
  },
  wb_corrin: {
    name: 'Corrin', role: 'Keeps the lower watch', map: 'windbreak', at: [6.4, -2.8],
    look: { robe: 0x4a5058, trim: 0xc0c8d0, hair: 0x6a6a6a, scale: 1.07 },
    greet: "Lower watch. Somebody has to look down, when everyone else looks up at the flags.\n\nThe wind you can see coming. It's what comes up quiet that takes a town.",
    idle: "Nothing on the stair. Hold fast.",
  },
  la_ansel: {
    name: 'Ansel', role: 'Watch-mother', map: 'lastlight', at: [-3.4, -2.0],
    look: { robe: 0x3a3a5a, trim: 0xf0e0a0, hair: 0xe8e8f0, scale: 1.02 },
    greet: "Stand easy. You are among friends, and the beacon is lit.\n\nThis is Last Light. Past here is the crater, and what waits in it. We were posted to watch the Sanctum on the night the star fell, and nobody has come to relieve us. So the watch keeps.",
    idle: "Stand easy. The beacon is lit.",
  },
  la_corin: {
    name: 'Corin', role: 'Lens-grinder', map: 'lastlight', at: [4.0, 3.2],
    look: { robe: 0x5a4a3a, trim: 0xa0d8f0, hair: 0x3a3028, scale: 0.98 },
    greet: "A moment. One more pass on this edge. ...There.\n\nA lens does not make light. People forget that. It only gathers what is already there and points it somewhere useful. The watch keeps the flame. The lens only helps it travel.",
    idle: "Grinding. Stand easy; it takes as long as it takes.",
  },
  la_wend: {
    name: 'Wend', role: 'Of the first watch', map: 'lastlight', at: [6.4, -2.8],
    look: { robe: 0x50505a, trim: 0x8a2a2a, hair: 0xb0b0b8, scale: 1.06 },
    greet: "You have the walk of someone going up. Most who pass here do.\n\nWe do not stop anyone. That was never the order. The order was to watch, and to be here when someone came back down.",
    idle: "The watch keeps. Stand easy.",
  },
  // (1.94) a provisioner in every town: Health Potions to buy, Greater ones brewed (sim/consumables.js). Haven's is
  // Sister Odile's stall. Each in their town's way of talking.
  cw_hesta: {
    name: 'Hesta Ashby', role: 'Potion Shop', map: 'charwick', at: [-6.2, 3.0], provisioner: true,
    look: { robe: 0x7a4a34, trim: 0x2a2420, hair: 0x8a8078, scale: 1.0 },
    greet: "Bottled at the kiln mouth, these. Glass is still good here even if nowt else sells.\n\nNobody goes up the Ridge on an empty belt. Not twice, any road.",
    idle: "Corks are in. Mind the crate.",
  },
  hs_sunna: {
    name: 'Sunna', role: 'Potion Shop', map: 'hearthstead', at: [-6.2, 3.0], provisioner: true,
    look: { robe: 0x8a5a3a, trim: 0xe8dcc8, hair: 0xd8c090, scale: 0.97 },
    greet: "Sit, guest, and warm your hands first. Nobody buys well with cold fingers.\n\nBrewed over the hearth that never goes out. It keeps in the cold, which is more than most things do.",
    idle: "Kettle's on. It is always on.",
  },
  sg_tavi: {
    name: 'Tavi', role: 'Potion Shop', map: 'saltgate', at: [-6.2, 3.0], provisioner: true,
    look: { robe: 0xd8b070, trim: 0x3a6a8a, hair: 0x2a2018, scale: 0.98 },
    greet: "By your leave, look before you ask the price; the price is fair and the looking is free.\n\nSalt keeps a draught sweet for a season. Counted, corked and marked, every one.",
    idle: "Forty-one, forty-two. Don't speak, I'll lose the tally.",
  },
  lr_osk: {
    name: 'Osk', role: 'Potion Shop', map: 'lanternrest', at: [-6.2, 3.0], provisioner: true,
    look: { robe: 0x4a5a6a, trim: 0xa8e0c0, hair: 0x6a6a7a, scale: 1.02 },
    greet: "Soft, now. They're steeping, and they don't like a loud voice.\n\nCap-water and patience, that's all that's in them. Bless your wick, take what you need for the dark.",
    idle: "Steeping. Give it its quiet.",
  },
  wb_marlo: {
    name: 'Marlo', role: 'Potion Shop', map: 'windbreak', at: [-6.2, 3.0], provisioner: true,
    look: { robe: 0x3a6a9a, trim: 0xe8e0d0, hair: 0x7a4a2a, scale: 1.0 },
    greet: "Hold the lid! Wind takes anything that isn't lashed. There. Sorry.\n\nStoppered tight and tied twice. Drink it on the lee side or you'll wear half of it.",
    idle: "Lashing the crates. Fair wind!",
  },
  la_ilse: {
    name: 'Ilse', role: 'Potion Shop', map: 'lastlight', at: [-6.2, 3.0], provisioner: true,
    look: { robe: 0x5a5a66, trim: 0xd0a040, hair: 0x8a8a92, scale: 0.99 },
    greet: "The watch is provisioned first, and then whoever is going up. That has always been the order.\n\nThese are measured for the climb. Take enough to come back down on.",
    idle: "The stores are counted. Stand easy.",
  },
  rowan: {
    name: 'Rowan', role: 'Leader of the Iron Hounds', map: 'sunmere', at: [-4.2, -2.6],
    look: { robe: 0x4a4e58, trim: 0xa02a2a, hair: 0x3a2a20, scale: 1.05 },
    greet: 'Awake, then. Good. Stay behind me, and tell Ilse if anything hurts. Water first, questions after.',
    idle: 'Nothing on the board for you today. Find some shade and get your strength back. Don\'t wander past the wall.',
    greetBy: [['l_sprout', "Morning. Eaten yet? No? Ilse'll have words about that. What do you need?"], ['l_asking', "Drills at sun-up in the Guild yard, same as yesterday. And nobody goes to the glade alone. What do you need?"], ['l_vesper', "Those rows of them behind the tear. Can't stop seeing them. ...Never mind. Sit in the shade a minute, then go and do something useful. Ilse's orders, not mine."], ['l_letter', "The Ninth Hand. The whole pack of us. Ilse laughed till she had to sit down. What do you need, partner?"]],
  },
  ilse: {
    name: 'Ilse', role: "The Hounds' healer", map: 'sunmere', at: [-6.6, 0.2],
    look: { robe: 0xe8e2d4, trim: 0xa02a2a, hair: 0xc8a060, scale: 0.98 },
    greet: 'Sit still a moment. Let\'s have a look at you.\n\nWhere did you come from? No, don\'t strain for it. It\'ll come back or it won\'t. Either way, you\'re here now. Drink.',
    idle: 'Water first. Then go and do whatever you were about to do.',
    greetBy: [['l_telling', "Sit down a moment. Let me have a look at you.\n\n...You're still healing slower than you should. Your grip's better than last month, though. Whatever you lost, it's coming back. And Juni says you eat like a wolf. Good."], ['l_vesper', "Sit down. You're bleeding and haven't even noticed.\n\n...We both saw what was behind that tear. We'll talk about it when your hands stop shaking. Mine too."]],
  },
  juni: {
    name: 'Juni', role: "The Hounds' scout", map: 'sunmere', at: [-2.0, 2.8],
    look: { robe: 0x4f7a3a, trim: 0xa02a2a, hair: 0x2a1c14, scale: 0.97 },
    greet: 'Hey! One good dust-devil\'d knock you flat. Meant kindly. Hungry? Got a biscuit. Bit squashed.',
    idle: 'If you see anything on the roads that shouldn\'t be there, tell me first. Before Rowan. He worries.',
    greetBy: [['l_sprout', "Hey! Race you to the gate. No? Coward.\n\nWhat's up?"], ['l_telling', "A three! You got a THREE. Want to know what I got? Five. Don't tell Linnet.\n\nWhat's up?"], ['l_vesper', "Hey. Fine. Really. That eye's just there, every time mine close. Race you to the gate later? Not now. Later."], ['l_east', "There's a ring of ash round the whole town. Hate this. Hate being good at finding it. What's up?"]],
  },
  sorrel: {
    name: 'Sorrel', role: "The Hounds' mage", map: 'sunmere', at: [-7.2, -4.0],
    look: { robe: 0x2f5a3a, trim: 0xd8c07a, hair: 0x6a6a6a, scale: 1.08 },
    greet: 'The tear in the glade hasn\'t closed. A tear in the air should heal like a cut. That one has decided not to.\n\nCome and tell me if it changes.',
    idle: 'Hm? No, nothing for you right now. I\'m thinking. You can stay if you think quietly.',
    greetBy: [['l_lesson', "You felt the tear. Four pages written on it, and not one of them makes sense. Come back if you feel anything else."], ['l_vesper', "They stood in rows. Raiders don't stand in rows. Soldiers do. And they waited for Vesper to open the door, which means they can't open it themselves. Yet. That word's written down now. Underlined twice."]],
  },
  corve: {
    name: 'Magistra Corve', role: 'Reader of the Telling Glass', map: 'sunmere', at: [5.4, -2.6],
    look: { robe: 0x2a3f7a, trim: 0xd8c07a, hair: 0x3a2a2a, scale: 1 },
    greet: 'The Telling Glass reads what you are. The board finds out what you can actually do. Of the two, the board\'s the honest one.',
    idle: 'No contracts for you at the moment. The board will tell you when there are.',
    greetBy: [['l_telling', "Ah, my three with no colour. Two men from the Crown came by, asking why the Guild has ordered a new glass. The old one cracked in the frost, they were told. One wrote that down. The other looked at the floor where you stood for a long time."], ['l_east', "Rank E, earned by deeds. You're the first one ever. I hear it's caused some arguments in the capital. Good."]],
  },
  linnet: {
    name: 'Linnet', role: 'of the Silver Sash', map: 'sunmere', at: [3.8, -5.2],
    look: { robe: 0x5a3a7a, trim: 0xc8ccd6, hair: 0xe8d8b0, scale: 0.98 },
    greet: 'Oh, it\'s the Hounds\' stray. You read a three, didn\'t you? And no colour at all? Don\'t worry. Somebody has to carry the bags.',
    idle: 'Run along.',
    greetBy: [['l_cairn', "Fine. FINE. You killed a walking cairn. I could've done that. I was busy."]],
  },
  dace: {
    name: 'Dace', role: 'of the Silver Sash', map: 'sunmere', at: [7.0, -4.6],
    look: { robe: 0xc8ccd6, trim: 0x5a3a7a, hair: 0x2a2a2a, scale: 1.05 },
    greet: 'Ignore her. She read a nine and she\'s been unbearable ever since.\n\n...Did you really break the sand? Huh.',
    idle: 'We\'re busy. Probably.',
    greetBy: [['l_vesper', "We heard about the glade. An army behind the tear, they're saying, and something bigger behind that.\n\n...Tell me they're exaggerating. No? Great. Wonderful."]],
  },
  thessaly: {
    name: 'Thessaly', role: 'of the Ninth Hand', map: 'sunmere', at: [6.8, 3.2], showAfter: 'l_vesper',
    look: { robe: 0x6a6a72, trim: 0x2a2a30, hair: 0x1c1c22, scale: 1 },
    greet: 'I\'m not here. If anyone asks, you were talking to a lamp post.',
    idle: 'Be patient. I\'ll find you when I need you.',
    greetBy: [['l_letter', "Welcome to the Hand. We don't have badges. We do have a library. Sorrel's already found it."]],
  },
  tam: {
    name: 'Tam Abbot', role: 'missing from the watch roll', where: 'cairnfold', hide: [24, -8], find: true,
    look: { robe: 0x6a5a3a, trim: 0x8a3a2a, hair: 0xc0501e, scale: 0.7 },
    greet: 'Is it gone? The big stone one? It looked at me. No\' going back out there while it\'s looking.',
    idle: 'You\'ll walk me back? The whole way? ...Aye. Okay.',
  },
  elsie: {
    name: 'Elsie Crane', role: 'missing from the watch roll', where: 'brightwater', hide: [26, 7], find: true,
    look: { robe: 0x5a7a9a, trim: 0xd8c8a0, hair: 0x6a4a2a, scale: 0.62 },
    greet: 'Water went grey, see, so I followed it to where the grey come from. Then I\'d no notion where I was.\n\nYou from the town? You look tired too, love.',
    idle: 'Is it far? My leg gets that tired.',
  },
  hesta: {
    name: 'Hesta', role: "Ilse's sister, at Brightwater", where: 'brightwater', hide: [30, -9], find: true, findLabel: "Give her Ilse's letter",
    look: { robe: 0x7a6a8a, trim: 0xe8e2d4, hair: 0xc8a060, scale: 0.97 },
    greet: 'A woman is setting a river stone on the little shrine by the lake. She has Ilse\'s hair, and Ilse\'s way of looking you over for wounds.\n\n"You\'ll be the stranger, then. From the Hounds. She\'s written me all about you, love."',
    idle: 'Take a stone for the shrine, if you like. Everybody could do with a bit of luck, see.',
  },
  benno: {
    name: 'Captain Harrow', role: 'Sunmere watch', map: 'sunmere', at: [8.6, 0.6],
    look: { robe: 0x3a4a6a, trim: 0xb8a060, hair: 0x8a8a8a, scale: 1.02 },
    greet: 'The Hounds\' stray. Checked, you know. Every watch roll from here to the coast. Nobody\'s reported you missing on any of them.\n\nSorry. That came out wrong. Nobody\'s lost you, is what it means. That\'s different.',
    idle: 'Quiet day. I like quiet days.',
    greetBy: [['l_vesper', "Heard about the glade. The watch is keeping an eye on the Hounds' house now. Quietly. We're good at quiet."]],
  },
  // (2.51.0) The opening's teachers: retired fighters, one for each path, each in their yard on Haven's edge (sim/opening.js TRAINERS, ui/opening.js LINES). No `at`: they
  // stand only where the opening puts them.
  tr_berserker: {
    name: "Tollan", role: "Retired mercenary", trainer: 'berserker',
    look: { robe: 0x6a3a2a, trim: 0x5a5048, hair: 0xd8d4cc, scale: 1.1 },
    greet: "Nine wars, and I've been paid for seven. Sit down. Not there, that's where my back goes.",
  },
  tr_bulwark: {
    name: "Sir Wilmot Greave", role: "Retired knight", trainer: 'bulwark',
    look: { robe: 0x3a5a8a, trim: 0xc8ccd8, hair: 0x7a3018, scale: 1.12 },
    greet: "Good day to you. Forgive me if I do not rise. The knee and I have an understanding.",
  },
  tr_samurai: {
    name: "Isao", role: "Retired duellist", trainer: 'samurai',
    look: { robe: 0x4a5a3a, trim: 0xe8e8f0, hair: 0x14121a, scale: 1.02 },
    greet: "You may sit. There is tea.",
  },
  tr_sharpshooter: {
    name: "Brenna Holt", role: "Retired siege archer", trainer: 'sharpshooter',
    look: { robe: 0x3a3048, trim: 0xe8e0d0, hair: 0x8a3018, scale: 1 },
    greet: "Who's that? Come closer. Closer. ...Oh, it's you.",
  },
  tr_windrunner: {
    name: "Dell Harrow", role: "Retired army courier", trainer: 'windrunner',
    look: { robe: 0x3a6a5a, trim: 0x2a2e36, hair: 0xc04818, scale: 1.02 },
    greet: "Can't stop. Well, I can. I don't like to.",
  },
  tr_grovekeeper: {
    name: "Una Thorne", role: "Retired forest warden", trainer: 'grovekeeper',
    look: { robe: 0x4a6a3a, trim: 0xe8e0c0, hair: 0xa83010, scale: 1 },
    greet: "Mind the bed on your left. It's asleep.",
  },
  tr_assassin: {
    name: "Silas Crane", role: "Retired. He won’t say what from", trainer: 'assassin',
    look: { robe: 0x3a3440, trim: 0x6a5a7a, hair: 0x14100e, scale: 1.04 },
    greet: "Cheese? No? Then I can't think what you'd want with me.",
  },
  tr_shadowdancer: {
    name: "Lucan Vey", role: "Retired blade-dancer", trainer: 'shadowdancer',
    look: { robe: 0x2e2a26, trim: 0x7a3a6a, hair: 0x18120e, scale: 1 },
    greet: "You caught the late show! I'm joking. There hasn't been a show in years.",
  },
  tr_corsair: {
    name: "Captain Tobias Wrack", role: "Retired corsair", trainer: 'corsair',
    look: { robe: 0x2a5048, trim: 0xc8a050, hair: 0x2a1a10, scale: 1.04 },
    greet: "No ship, no crew, and the best chair on the river. I've done worse.",
  },
  tr_pyromancer: {
    name: "Agnes Pyke", role: "Retired battle mage", trainer: 'pyromancer',
    look: { robe: 0xd0641a, trim: 0x6a4a2a, hair: 0xe8e4dc, scale: 0.9 },
    greet: "Come in, dear, come in. Don't lean on that, it's still warm.",
  },
  tr_frostbinder: {
    name: "Sigrun Frey", role: "Retired lieutenant of the high pass", trainer: 'frostbinder',
    look: { robe: 0x2a5a6a, trim: 0xd8b060, hair: 0xe0e4ec, scale: 1 },
    greet: "Report. ...Habit. Sit down, there is soup.",
  },
  tr_leymage: {
    name: "Isolde Marr", role: "Retired army surveyor", trainer: 'leymage',
    look: { robe: 0x2a2a7a, trim: 0xb8c0e8, hair: 0x14121a, scale: 1 },
    greet: "Stop. You're about to tread on north.",
  },
});

// (1.24) The masters of Job Advancement: one for each subclass, at the same spot by Haven's well, and only yours is
// there (world.js npcHere). They heard of the one who always comes back, and came to see. `master`: whose; their talk
// is laid out by main.js renderMaster (the line moves with where you are: short of the cap, at it, trial taken, done).
const MASTER_AT = [-2.4, -6.4]; // (by the well, across from the Nightmare board)
// (1.31) One instructor for each class (they were one master for each subclass): the one for your class stands there,
// and sets the trial for whichever of its subclasses you are. `trials[spec]`: what they say as they set it, and after.
Object.assign(NPCS, {
  m_warrior: {
    name: 'Dame Ysolde', role: 'Master of Arms', at: MASTER_AT, masterCls: 'warrior',
    look: { robe: 0xe8e2d4, trim: 0xc8a050, hair: 0xd8d0c0, scale: 1.06 },
    greet: "Your weapon arm rides a little high. Did you know? A good habit. It means you expect to take a blow meant for someone else.\n\nEvery kind of fighter has stood in this square: those who bleed for it, those who stand like walls, those who are behind you before you have seen them draw. Which are you today?",
    choose: "So. You are the one Wren keeps speaking of. Good. Stand where I can see you.\n\nThree roads lie open to a fighter such as you. Some let the red in, and strike harder the more they bleed. Some plant their feet and become the wall the rest shelter behind. Some learn the sword so well it moves before the mind has decided. None of them is wrong. Choose the one you would still choose on a bad day.\n\nOne thing first. Look down the well. Everyone in Haven does, once, before choosing a road: the water shows who you would be upon it. Most see themselves, a few years on. On every road, they say, you will see someone else. Do not let it frighten you. Whoever looks back from the road you choose is who walks out of this square, and it was you all along.", // (1.31.2) before you have a subclass (A Path of Your Own); (1.33) the well: why a path may change your face
    early: "Not yet. Close, though; it shows in how you stand. At level 200, when your fifth calling comes, this comes with it. No trial. You will have been tried enough by then.",
    active: "Three ranks over, at the least, on the Nightmare board. You will know it when you are in it. Remember to breathe.",
    after: "Stand a little straighter. That much is earned. Now go and find someone who has need of you.",
    trials: {
      berserker: {
        offer: "Here is the test, and an old one. Go into the Nightmare and ask for a harder fight than you have earned: three ranks over your measure, at the least. Win it. Not clean, not pretty. Win.\n\nThe red will want the reins. Let it run, but keep them in your hands.",
        done: "There it is. Back again, and still yourself.\n\nFrom this day you are Bloodsworn. The red no longer takes you. You take it.",
      },
      bulwark: {
        offer: "A Dawnwarden does not wait to be struck. Go into the Nightmare and wager three ranks over your measure, at the least. Then hold. Hold until it breaks, and not you.\n\nThis square will be here when you return.",
        done: "Welcome home, Dawnwarden.\n\nThat is the name for those of us who stopped waiting at the gate and started walking it forward. Your Cleave carries light now. Use it kindly.",
      },
      samurai: {
        offer: "Your sword is quicker than your thinking, as it should be. Go into the Nightmare and wager three ranks over your measure, at the least. Win without a wasted cut.\n\nWhen you stop deciding and simply move, you will have it.",
        done: "Not one wasted cut. Every one was watched.\n\nYou are a Kensei now. No gap is left between the thought and the blade. Keep it so.",
      },
    },
  },
  m_archer: {
    name: 'Kestrel Vane', role: 'Master of the Bow', at: MASTER_AT, masterCls: 'archer',
    look: { robe: 0x7a2418, trim: 0xe0b040, hair: 0x8a8a8a, scale: 1.0 },
    greet: "Don't mind me. Been watching you from the roof. You blink before you loose. Everyone does. Good ones learn when.\n\nSnipers, skirmishers, the ones the forest answers to. Trained the lot of them. They all blink.",
    choose: "Wren said you'd come. Show us your draw. ...Mm. Steady. That's the hard part, and you've got it already.\n\nA bow can take you three ways. A deadeye, who ends a fight from right far off. A storm, who never stands still. Or a keeper of the wild, who never fights alone. Take your time. Then take your pick.\n\nAnd look down the well first. Old Haven custom: the water shows who you'd be on each road. Showed me with grey hair, which was fair enough. They reckon you'll see three strangers. Pick the one whose eyes you trust. You'll be wearing them by supper.", // (1.31.2) before you have a subclass (A Path of Your Own); (1.33) the well: why a path may change your face
    early: "Patience. That's most of it, anyhow. It comes with your fifth calling, at level 200. You won't need to come find me.",
    active: "Three ranks over, at least. And when you let go, look up. You'll see what I mean after.",
    after: "Still blinking? Good. Means you're still careful.",
    trials: {
      sharpshooter: {
        offer: "A clean shot at summat stronger than you. Into the Nightmare, wager three ranks over your measure, at least, and bring it down.\n\nDon't rush the draw. The dragon waits on you, not t'other way round.",
        done: "There. See that? The light, after your shot? That's the sky saying it heard.\n\nDragoneye, now. Every shot you loose is a promise summat will fall.",
      },
      windrunner: {
        offer: "Into the Nightmare, wager three ranks over your measure, at least, and dance it down. Don't stand still. You'll want to. Don't.",
        done: "Feel that? That's the wind following you now, instead of t'other way round.\n\nGalewing, you are. Every sixth arrow, let it go. It'll know what to do.",
      },
      grovekeeper: {
        offer: "The grove answers you. Seen it with my own eyes. Into the Nightmare, wager three ranks over your measure, at least, and win it with every friend you can call.\n\nLook after them, and they'll look after you.",
        done: "Never once fought alone in there. That's the whole art, near enough.\n\nWildwarden, now. Wherever you stand, summat grows up to stand with you.",
      },

    },
  },
  m_rogue: {
    name: 'Sable', role: 'Master of Blades', at: MASTER_AT, masterCls: 'rogue',
    look: { robe: 0x1c1418, trim: 0xb02a3a, hair: 0x2a1a20, scale: 1.0 },
    greet: "Didn't hear me come in, did you. Good. Nobody else did either.\n\nThe quiet ones, the ones who dance with their shadows, the ones who'd sooner shoot first and roll the dice after: they all come through here. Which one a person picks tells you plenty.",
    choose: "Walked in quiet. Most people don't. That says something.\n\nThree roads for someone like you. One goes straight for the throat. One dances in the shadows till nobody can find you. One sails under a black flag and trusts its luck. Pick the one that makes you grin.\n\nHave a look in the well first. Shows people who they'd become. Dull trick, usually: same face, more tired. Yours isn't dull, is it? Three faces, and not one of them the face you came in with. Good. Being only one person never suited me either.", // (1.31.2) before you have a subclass (A Path of Your Own); (1.33) the well: why a path may change your face
    early: "Soon. Level 200, with your fifth calling. It'll find you on its own. You won't see me. Doesn't mean I've gone.",
    active: "Three ranks over, at least. Patience cuts too, you know. Use it.",
    after: "Mm. Still here. So are you.",
    trials: {
      assassin: {
        offer: "Your test. Into the Nightmare, wager three ranks over your measure, at least. Bring it down.\n\nIt'll be watching for one blade. Give it two.",
        done: "Two blades, and it never saw the second. That's the trick, more or less.\n\nNightreaper, now. Don't tell anyone. They'll find out.",
      },
      shadowdancer: {
        offer: "Here's your dance. Into the Nightmare, wager three ranks over your measure, at least. Win it, and let your shadows have their share.",
        done: "Beautiful. See them? All your shadows, moving with you?\n\nEclipse Dancer, now. Every kunai you throw scatters into stars.",
      },
      corsair: {
        offer: "You trust your luck. Let's see if it trusts you back. Into the Nightmare, wager three ranks over your measure, at least, and win.\n\nDon't count on the sixes. Make the most of the threes.",
        done: "Made your own luck. That's the kind that lasts.\n\nDread Captain, now. The dice will know your name.",
      },
    },
  },
  m_mage: {
    name: 'Halvard of the White Pass', role: 'Master of the Arts', at: MASTER_AT, masterCls: 'mage',
    look: { robe: 0x6a8aaa, trim: 0xe8f6ff, hair: 0xe8eef4, scale: 1.08 },
    greet: "Fire, frost, and the lines that run beneath them both. Folk call them different arts. They are not. They are different tempers.\n\nSit. Tell me which is yours.",
    choose: "Ah. The one who keeps coming back. Sit, if you like. The cold stopped troubling these old bones long ago.\n\nThe arts open three ways from here. Fire, for those who want the fight over. Frost, for those who want it on their own terms. And the ley lines beneath everything, for those who want to understand it. No door is wrong. Only the one you will want to walk through every morning.\n\nBefore you choose, look into the well. The water here shows a traveller who they would be on each road; it is the one true thing this village owns. For most it is their own face, older. For you, it will be three people you have never met. Do not ask why. Choose one, and be them well.", // (1.31.2) before you have a subclass (A Path of Your Own); (1.33) the well: why a path may change your face
    early: "Not yet. It comes at level 200, with your fifth calling. The cold is patient. So are those who live in it.",
    active: "Three ranks over, at the least. Do not hurry. Whatever burns, freezes or breaks will wait for you.",
    after: "Good. Now go and practise. Mastery is only where the long part begins.",
    trials: {
      pyromancer: {
        offer: "Your trial. Into the Nightmare, wager three ranks over your measure, at the least, and burn it down. Slowly. The best fires take their time.",
        done: "You did not put it out. You let it grow. Well done.\n\nYou are a Cinder Sage now. When a thing burns as hot as it can, it will share.",
      },
      frostbinder: {
        offer: "Your test. Into the Nightmare, and wager three ranks over your measure, at the least. Win it. Do not hurry. The cold is on your side.",
        done: "There. It broke, and you waited, and it broke again.\n\nYou are a Rimewarden now. Winter is patient. Be the same.",
      },
      leymage: {
        offer: "Into the Nightmare, and wager three ranks over your measure, at the least. Choose where you stand before the fight chooses for you, and stay there.\n\nThe lines will hold you up. Trust them.",
        done: "You stood your ground, and the ground answered.\n\nYou are a Ley Sovereign now. Wherever you plant your feet, the lines will rise to meet you.",
      },
    },
  },
});

Object.assign(NPCS, onS(M_NPCS(MASTER_AT))); // (the Mender's people: sim/menderstory.js)

// (0.80) The Wishkeep's settlers (sim/wishkeep.js) talk like anyone else; they are not in Haven (no `at`).
for (const id in SETTLERS) NPCS[id] = { name: SETTLERS[id].name, role: SETTLERS[id].role, look: SETTLERS[id].look, greet: SETTLERS[id].greet, idle: SETTLERS[id].greet, keep: true };


/**
 * Things you can read. Two per map; `spot` says where the map builder puts it:
 * 'in' = just inside the entrance, 'out' = by the far side, or [x, z] in Haven.
 */
export const SIGNS = {
  haven1: { map: "town", spot: [9.4,2.7], title: "Haven's notice board", text: "WELCOME TO HAVEN. Everyone who comes down the mountain is safe here.\n\nDo not go back up for the people you left behind. They will not know you any more.\n\n— Elder Wren\n\nWren's writing. She's never once told me what's up there.", after: "WELCOME TO HAVEN. You may go back up for the people you left behind now.\n\nGo gently. Lay them to rest.\n\n— Elder Wren\n\nThe old warning's gone. She took it down herself.", id: "haven1" },
  // (2.42.0) The snow rabbits somebody has been building where it does not snow (Neve's `nv_rabbits`). `rabbit`: which one stands there.
  // They can be found by anyone who looks; the quest only says that they are there. (It is the travelling merchant. He sat an hour in
  // Haven's gate, nineteen winters ago, looking at the first one.)
  nr1: { map: 'thistledown', spot: [8.6, 14], rabbit: 1, title: 'A snow rabbit', text: "It sits in the long grass, about knee high. Two acorns for eyes. One ear is a good deal shorter than the other.\n\nIt has not snowed in this meadow. The rabbit is cold, and perfectly dry." },
  nr2: { map: 'cinderhollow', spot: 'mid', rabbit: 2, title: 'A snow rabbit, sinking', text: "This one is on warm ash, and has gone wide at the bottom. Coal for eyes. Cart ruts go by it: one cart, one horse, and they stop here a while before they go on.\n\nSomebody has written in the ash with a stick. BIT WARM. SORRY." },
  nr3: { map: 'tarn', spot: 'mid', rabbit: 3, title: 'Two snow rabbits', text: "A fishbone for a nose, and a second rabbit beside it no bigger than a fist.\n\nSnow, at least, makes sense here. The ears do not." },
  nr4: { map: 'glassflats', spot: 'mid', rabbit: 4, title: 'A snow rabbit, half sand', text: "Snow on top and sand underneath, packed together by somebody who had run out of one and not the other.\n\nIts eyes are blue glass beads, the kind sold three for a copper. One still has the price on it." },
  nr5: { map: 'sporefall', spot: 'mid', rabbit: 5, title: 'A snow rabbit with other ears', text: "Mushrooms, where the ears should be. They suit it better than ears did any of the others.\n\nThere is a candle end beside it, and a boiled sweet, unwrapped, set down in front as if it might want one." },
  nr6: { map: 'thunderhead', spot: 'mid', rabbit: 6, title: 'A snow rabbit, tied down', text: "Two turns of good rope and a peg, against the wind. It is a carter's knot, the sort that holds a load over a pass.\n\nThe ears have blown off at least once. There are thumbprints where they were put back." },
  nr7: { map: 'glassfields', spot: 'mid', rabbit: 7, title: 'The seventh snow rabbit', text: "Nobody brings a cart up here. This snow was carried, in a bucket, and the bucket has been left: a merchant's stamp on the staves, half worn off.\n\nBoth ears are the same length. He must have been so pleased." },
  haven3: { map: "town", spot: [-11.6,2.2], title: "A marker on the hill road", text: "TO THE ECHO STONES.\n\nUnderneath, in careful writing: \"The stones remember every fight. Bring a shard to wake them. And don't go in hoping to find someone you lost.\"\n\n— O.\n\nO. Sister Odile? She always talks about the stones as if they're listening.", id: "haven3" },
  haven2: { map: "town", spot: [2,-5.9], title: "The well stone", text: "Nineteen names are carved round the rim of the well: the people who died in the first hard winter, before the star fell.\n\nNineteen names. Then nothing after. Wait... has nobody here died since?", id: "haven2" },

  // (1.92) the towns' glimmers: two in each
  cw1: { map: "charwick", spot: [9.4,2.7], title: "The tally post", text: "CHARWICK TALLY. Loads sent up to the Keep, and loads paid for.\n\nThe last column is chalked in, not cut: every load sent since the Keep stopped paying. The newest mark is today's.\n\nThey still send it up. Who is taking it in, up there?" },
  cw2: { map: "charwick", spot: [-9.6,3.6], title: "A kiln door", text: "Scratched in the soot, in letters a hand high: DON'T ASK IT FOR A WARM WINTER. ASK ME FOR COAL.\n\nSo they knew. They knew what asking cost, and they burnt charcoal instead." },
  hs1: { map: "hearthstead", spot: [9.4,2.7], title: "The hearth stone", text: "Cut into the stone under the fire: FEED IT. Below, a different hand has added a mark for every winter. There are more than a hundred.\n\nThis fire is older than the wish. Nobody asked for it. They only kept it." },
  hs2: { map: "hearthstead", spot: [-9.6,3.6], title: "A row of snowshoes", text: "Eleven pairs hang by the door, each with a name burnt in. Three have a sprig of pine tied to them.\n\nThree who went up the pass and didn't come down. The shoes are still kept ready." },
  sg1: { map: "saltgate", spot: [9.4,2.7], title: "The water tally", text: "SALTGATE. WATER BY THE MEASURE. NO CREDIT. NO WISHES.\n\nThe last line is newer than the rest, and cut deeper.\n\nNo wishes. They wrote it into the price list." },
  sg2: { map: "saltgate", spot: [-9.6,3.6], title: "A caravan post", text: "Caravans due: SEVEN SISTERS, due in spring. THE PATIENT MULE, due in spring. THE LONG WAY ROUND, due.\n\nNo year is written anywhere.\n\nWhich spring? How long have they been waiting?" },
  lr1: { map: "lanternrest", spot: [9.4,2.7], title: "The lamp roll", text: "LAMP ROLL OF LANTERNREST. Sixty-one doors. Sixty-one lamps. A name beside each, and a tick for every night.\n\nNot one night is missing.\n\nThey never asked for light. They made their own, every single night." },
  lr2: { map: "lanternrest", spot: [-9.6,3.6], title: "A chalk drawing", text: "A big round shape, and a small figure holding a lamp up to it. Underneath, in a grown hand: HE ISN'T BAD. HE'S SAD. LEAVE HIM BE.\n\nSomebody down here remembers who he was." },
  wb1: { map: "windbreak", spot: [9.4,2.7], title: "The flag code", text: "RED OVER WHITE: ALL WELL. WHITE OVER RED: SEND HELP. BLACK: DO NOT COME.\n\nThe pole flies red over white. The red has been patched so often it is mostly thread.\n\nAll well. They have been saying it for years, to anyone who might be looking." },
  wb2: { map: "windbreak", spot: [-9.6,3.6], title: "Names on the wall", text: "Chiselled along the lee side, one under another: every warden of the wall, back and back. The newest is BRISA. Above hers, one name has been cut out with a hammer.\n\nSomebody they don't speak of. What did that warden do? ...Or ask for?" },
  la1: { map: "lastlight", spot: [9.4,2.7], title: "The watch book", text: "WATCH BOOK. The first entry: The star has come down. We hold here until relieved.\n\nThe last entry is today's, in the same words as every day between: Beacon lit. Nothing from the Sanctum. No relief. The watch keeps.\n\nThe same line, every day since. And nobody ever came." },
  la2: { map: "lastlight", spot: [-9.6,3.6], title: "The beacon's plate", text: "THIS LIGHT IS KEPT SO THAT WHOEVER COMES DOWN FROM THERE CAN FIND THE WAY HOME.\n\nWhoever comes down. Not whoever goes up.\n\nThey aren't guarding the road. They're leaving a light on." },

  // (2.30.0) The class origins' glimmers (docs/design/class-origins.md): one that each class's fourth quest sends it to
  // read. They stand for everyone, like every glimmer: each is a trace of one of the four masters who came to Haven's
  // well, and none says who.
  green_post: { map: "greenwood", spot: [-21, -15], title: "The old watch post", text: "A post and a lean-to, a bowshot inside the trees. Names are cut down the beam, one under another, each in its own hand. The lowest of the old ones is grey with nineteen winters.\n\nUnder it is one more, cut square and deep. The wood is still white.\n\nNobody in Haven answers to that name. And that cut is not a week old." },
  green_toll: { map: "greenwood", spot: [15, 7], title: "The toll-house", text: "TOLL: ONE PENNY A WHEEL. The board hangs by one nail. Chalk ticks run down the doorpost: the kind a carter makes to count his loads, or somebody makes to mark how far they have dared to come.\n\nOne doorway further on there is a single tick, in a neater hand. The chalk is fresh enough to come off on a finger.\n\nSomebody has been further up this road than anyone from Haven goes. Lately." },
  green_stone: { map: "greenwood", spot: [-9, -27], title: "A standing stone", text: "Taller than a man, and older than the road, which bends to go round it. Lay a hand flat on it and it hums, very low, like a kettle a long way off. The hum runs toward the mountain one way and toward Haven the other.\n\nOne side of the stone is warm, in the shape of a palm.\n\nSomebody was stood here a moment ago, doing exactly this." },
  thistle_oak: { map: "thistledown", spot: "mid", title: "The lookout oak", text: "Rungs are hammered into the trunk as high as the first fork. From there you can see the hives, the trail, the Keep like a broken tooth, and the mountain behind it all.\n\nHigher than the last rung, higher than anyone could reach from it, one arrow stands in the bark. Black fletching.\n\nNobody in Haven fletches in black. And nobody hits a tree up there by mistake." },

  // (2.72.0) why a thicket hides you. Ko Ko: "can we add some magic property and props to explain why they work so well? Even in the story."
  green_hidewish: { map: "greenwood", spot: [25.9, -6.6], title: "Cloth strips on a bush", text: "Strips of old cloth, tied into a bush full of flowers like shut eyes. One has writing on it, big and crooked.\n\n\"Please dont let anyone find me. I broke the good plate. Nan.\"\n\nUnder it, a card in Elder Wren's hand:\n\n\"HIDEWISH. Nan was six. In those days a wish took root if you meant it, and she meant it. Nine of us looked for her. Each of us walked up to this bush and forgot what we had come for. She came home when she was hungry.\n\nIt has seeded all along the roads since. Anything that is after you will do as we did. Mind you don't stop in it past supper.\"" },
  green1: { map: "greenwood", spot: "in", title: "A milestone", text: "ASTERFELL, 9 LEAGUES. By order of Queen Maren, this road is kept safe for everyone.\n\nScratched underneath with a knife: TURN BACK.\n\nAsterfell. The Queen's city, at the top of this road. Someone really didn't want anyone going there.", id: "green1" },
  green2: { map: "greenwood", spot: "out", title: "A note nailed to a tree", text: "\"Tomas, I've taken Pip down to Haven, where it's safe.\n\nWe waited four days. Every evening you walked past our door, the way you always did coming home. But you never came in.\n\n— H.\"\n\nPip. The boy who watches the gate every evening. So that's who he's waiting for.\n\nWhy would a man walk past his own door?", id: "green2" },

  fen1: { map: "fen", spot: "in", title: "A flood marker", text: "A line cut into the post, and words beside it:\n\n\"The water rose to this line the night the light fell from the mountain. By morning the whole low town was standing in it, and none of them would lie down.\n\nA year before, the Queen's baby fell sick, and no doctor knew why. We should have asked who wanted the child sick.\n\n— Brother Tobin, Royal Physician\"\n\nWanted the child sick? Who would want that?", id: "fen1" },
  fen2: { map: "fen", spot: "out", title: "The ferryman's tally", text: "Everyone the ferryman rowed up to the Keep to pray for the Queen's sick baby: 40. Then 112. Then 300.\n\nThe last line is in different writing: \"None of them came back down. None of them were buried, either.\"\n\nThree hundred people. And not one grave? That can't be right.", id: "fen2" },

  ridge1: { map: "ridge", spot: "in", title: "A burned shrine", text: "Words burned into the shrine stone:\n\n\"The light came down from the peak here, the night the Queen climbed the mountain. The whole wood burned in a single breath.\n\nWe thought it was the end of the world. It was the start of it never ending.\"\n\nNever ending. Like the husks that keep getting back up.", id: "ridge1" },
  ridge2: { map: "ridge", spot: "out", title: "A soldier's letter, never sent", text: "\"Bram. The Captain is shutting the Keep's gate tonight, and we're staying on this side of it. He says it's the only way to keep this away from the low road.\n\nTell mother I chose this. Keep the forge lit.\n\n— Edric\"\n\nBram... our Bram? He never lets the forge go out. So that's why.\n\nKeep what away?", id: "ridge2" },

  keep1: { map: "keep", spot: "in", title: "An order on the gate", text: "\"By my hand, this gate is barred. No one goes down the mountain. Not the sick, not the well, not me.\n\nIf I ever forget why, let my oath remember for me.\n\n— Aldric, Captain of the Queen's Shield\"\n\nHe locked himself in with whatever was up here. On purpose. I don't think I'd be that brave.", id: "keep1" },
  keep2: { map: "keep", spot: "out", title: "Scratches inside the wall", text: "Thousands of tally marks, one for every day. Then, in the same hand:\n\n\"I don't sleep. I don't get hungry. The men I buried are standing guard again. I've stopped counting the days.\n\nI still guard the gate.\"\n\nI tried to count them. I gave up.", id: "keep2" },

  frost1: { map: "frost", spot: "in", title: "A cairn of stones", text: "A note tucked between the stones:\n\n\"The Queen carried her baby up this pass on foot, through the snow, sick with something no doctor could name. She wouldn't let anyone else hold it.\n\nI followed her as far as these stones.\n\n— W.\"\n\nW.? Who would follow her all the way up here, in the snow? And then come back down alone?", id: "frost1" },
  frost2: { map: "frost", spot: "out", title: "Frozen prayer flags", text: "The same prayer on every flag, in the same hand, smaller each time:\n\nLET NOTHING I LOVE BE TAKEN FROM ME.\n\nThe letters get smaller and smaller. Like she was running out of room. Or hope.", id: "frost2" },

  dunes1: { map: "dunes", spot: "in", title: "A half-buried statue", text: "QUEEN MAREN, WHO LOVED HER PEOPLE AS HER OWN CHILDREN. Raised by the grateful city of Asterfell.\n\nThe city's under the sand now. Where the star fell, the fields turned to dust and glass.\n\nHer face is kind. Somehow I knew it would be.", id: "dunes1" },
  dunes2: { map: "dunes", spot: "out", title: "Tobin's survey stone", text: "\"The star grants exactly what you ask. Ask for bread, and there is bread. Ask that nothing you love should die, and nothing dies.\n\nNobody asked it to let them stay themselves.\n\n— Tobin\"\n\nTobin again. The Queen's physician. He was trying to work it all out, the whole way up. I wish I could ask him things.", id: "dunes2" },

  hollow1: { map: "hollow", spot: "in", title: "A garden ledger", text: "\"Gloomcap is the only thing on this mountain that still rots. If a body could learn to rot again, it could finally rest.\n\nTrial 31: the wolves. It didn't work.\nTrial 32: myself.\n\n— T.\"\n\nHe tried it on himself?! Why would anyone do that?", id: "hollow1" },
  hollow2: { map: "hollow", spot: "out", title: "The last page", text: "\"Odile, don't come back. It worked on me, a little. I can feel the garden thinking.\n\nI'm so glad you left. Tell them I was only trying to give them an ending.\"\n\nSister Odile... she doesn't know about this. Should I tell her? Would it help, or hurt?", id: "hollow2" },

  spire1: { map: "spire", spot: "in", title: "A stair marker, split by lightning", text: "THE SANCTUM STAIR. The Queen climbed these steps with her baby in her arms.\n\nAt dawn the nurse came down alone, carrying the baby, and would never say what she had seen at the top.\n\nThe baby lived, then. Where is it now?", id: "spire1" },
  spire2: { map: "spire", spot: "out", title: "A knight's last entry", text: "\"The Captain sends us up one at a time, to beg the Queen to take back her wish. None of us can find the words once we see her face.\n\nShe asks each of us the same thing: is the child safe?\"\n\nShe's still asking. Even now.", id: "spire2" },

  // (1.88) the side maps and danger maps of each region (sim/maps.js WEB): two each, as on every map
  thistle1: { map: "thistledown", spot: "in", title: "A shepherd's count", text: "Chalked on a flat stone, a tally of sheep: 61, 61, 60, 58, 58.\n\nThen: \"Not wolves. They walk off toward the mountain at dusk, in a line, and stand at the fence looking up. I've stopped fetching them back.\"\n\nEven the sheep? What's up there that everything wants to walk to?", id: "thistle1" },
  thistle2: { map: "thistledown", spot: "out", title: "A picnic cloth, pegged down", text: "Four plates, four cups, set out and never cleared. A child's writing on a scrap under one cup:\n\n\"Mama says we wait here til Papa comes down from the Keep. I am being very good.\"\n\nThe cloth's gone grey. They waited a long time. I hope someone took them down to Haven.", id: "thistle2" },
  growth1: { map: "oldgrowth", spot: "in", title: "A forester's post", text: "CUT NOTHING PAST THIS POST.\n\n\"We felled one of the old ones for the Queen's cradle. It bled sap for a week. The stump has grown back. So has the tree.\n\n— Hale, forester\"\n\nA cradle, for the Queen's baby. ...Why does that word sit so strangely with me?", id: "growth1" },
  growth2: { map: "oldgrowth", spot: "out", title: "Something carved very deep", text: "The bark has closed over most of it. What's left:\n\n\"...asked the star for more wood than we could ever cut. Now it grows faster than we can run.\"\n\nSo the Queen wasn't the only one who asked for something.", id: "growth2" },
  cinder1: { map: "cinderhollow", spot: "in", title: "A charcoal burner's door", text: "Scratched into the wood: \"I was down the valley the night of the light. My kiln was full. When I came back it was still burning. It is still burning. I can't put it out and I can't sell it.\"\n\nA fire that won't go out. Nothing up here is allowed to finish.", id: "cinder1" },
  cinder2: { map: "cinderhollow", spot: "out", title: "A quartermaster's list", text: "\"For the Keep, by the back road: 40 pikes, 200 loaves, lamp oil, and chains. The Captain asked twice for the chains.\"\n\nUnderneath: \"Delivered. Nobody came out to sign for them.\"\n\nChains. What was the Captain planning to hold?", id: "cinder2" },
  smoulder1: { map: "smoulder", spot: "in", title: "A second barred gate", text: "Smaller than the Keep's, and barred from this side.\n\n\"Aldric: the ground behind the wall is hot and getting hotter. Whatever fell on the peak, something under us answered it. Do not let the men dig.\n\n— Sergeant Corin\"\n\nSomething under us? I thought the star was the only thing that came.", id: "smoulder1" },
  smoulder2: { map: "smoulder", spot: "out", title: "Words pressed into cooled slag", text: "\"We wanted to be warm. That was all. One winter without burying anyone.\n\nIt heard us. It is so warm now.\"\n\nNineteen names on the well in Haven, from the first hard winter. So when the star came, this is what they asked it for.", id: "smoulder2" },
  tarn1: { map: "tarn", spot: "in", title: "An ice-fisher's shelter", text: "\"Third day. The fish under the ice have stopped swimming. They hang there, all facing the Pass, looking up. I let my line down among them and not one moved.\"\n\nI looked through the ice. They're still there.", id: "tarn1" },
  tarn2: { map: "tarn", spot: "out", title: "A cup frozen to a rock", text: "A tin cup with a ring of old tea frozen in it, and a note under a stone:\n\n\"She stopped here to feed the baby. She thanked me for the tea. She said: it only has to be until I reach the top.\n\n— W.\"\n\nW. again. Whoever W. is, they followed the Queen a long way.", id: "tarn2" },
  night1: { map: "longnight", spot: "in", title: "The last cairn", text: "\"No further. Past here the sun did not come up this morning, and it has not since. The wolves that went in came out with their eyes shut. They hunt better that way.\"\n\nIt's noon. I checked. It's still dark in there.", id: "night1" },
  night2: { map: "longnight", spot: "out", title: "A lantern, still lit", text: "No oil in it. The glass is cold. A scrap tied to the handle:\n\n\"I asked never to be afraid of the dark again.\"\n\nSo it took the fear away. And left the dark.", id: "night2" },
  flats1: { map: "glassflats", spot: "in", title: "A glazier's sign", text: "MARRO AND DAUGHTER, WINDOWS FOR ASTERFELL.\n\nBelow, newer: \"The sand does my work for me now. Every pane perfect. I can't break them and I can't stop them coming.\"\n\nThere's a whole street of windows out here, standing in the sand with no walls round them.", id: "flats1" },
  flats2: { map: "glassflats", spot: "out", title: "A reflection that isn't mine", text: "In the biggest sheet of glass there's a city. Towers, banners, lamps lit for a festival.\n\nIt isn't behind me. I looked.\n\nIs that what's under the sand? It looks like they're still celebrating something.", id: "flats2" },
  sands1: { map: "singingsands", spot: "in", title: "A choirmaster's baton, stuck upright", text: "A ribbon tied to it: \"For the naming day the Queen asked for every voice in the city. We were so proud. We asked the star to let us sing it perfectly, for ever.\"\n\nThat humming. The same four notes, over and over. I think it's a lullaby.", id: "sands1" },
  sands2: { map: "singingsands", spot: "out", title: "Names in the glass", text: "Hundreds of names, each in a different hand, pressed into the glass from underneath.\n\nOne is written again and again, smaller each time. Every time I get close to reading it, the wind picks up.\n\nWhy do I want to know it so badly?", id: "sands2" },
  spore1: { map: "sporefall", spot: "in", title: "A drying rack", text: "Rows of caps laid out to dry, long since grown back onto the rack.\n\n\"Trial 12: dried, they keep their rot. Trial 19: boiled, they keep it. Trial 24: nothing I do takes it away. Good.\n\n— T.\"\n\nTobin wasn't trying to cure the rot. He was trying to keep it.", id: "spore1" },
  spore2: { map: "sporefall", spot: "out", title: "Labels on little stakes", text: "Each one in the same neat hand: a date, a number, a name for the cap beside it. The caps have all outgrown them.\n\nOn the back of one: \"Odile's bed. I leave her labels up. It's the only writing of hers I have here.\"\n\nShe was careful. Every single one is straight.", id: "spore2" },
  bed1: { map: "motherbed", spot: "in", title: "A ledger page, eaten at the edges", text: "\"Trial 33. I was wrong about what I am growing. It isn't mine. It was here before the star, under everything, very small and very hungry. The star only told it yes.\n\n— T.\"\n\nUnder everything. That's not the first time someone's written that.", id: "bed1" },
  bed2: { map: "motherbed", spot: "out", title: "A ring of pale stalks", text: "They've grown in a circle round a pair of boots. Good ones, still laced.\n\nSomeone stood here until the boots were all that was left standing. The caps lean in toward the middle.\n\nLike they're still listening to him.", id: "bed2" },
  shelf1: { map: "thunderhead", spot: "in", title: "A lightning rod, bent double", text: "A brass plate at its foot: SET BY ORDER OF THE CROWN TREASURER, THAT THE SANCTUM STAIR BE SAFE FOR PERSONS OF QUALITY.\n\nScratched across it: \"He charged the pilgrims a silver each to stand near it.\"\n\nPeople climbed up here to pray for a sick baby, and someone sold them a place to stand.", id: "shelf1" },
  shelf2: { map: "thunderhead", spot: "out", title: "A knight's shield, face down", text: "Under it, dry after all this time, a folded page:\n\n\"The Treasurer went up to the nursery the week the baby took sick. He had the physician's key. I was on the door.\n\nI should have asked what was in the cup.\"\n\nThe cup? What did he do?", id: "shelf2" },
  stair1: { map: "drownedstair", spot: "in", title: "A water mark, far too high", text: "A line on the cliff, well above my head, and under it: \"The low water came UP the stair the night of the light. Up, from below the mountain.\"\n\nWater doesn't climb. Something pushed it.", id: "stair1" },
  stair2: { map: "drownedstair", spot: "out", title: "The third landing", text: "The steps go on down under the water, lit from somewhere. Carved on the last dry one:\n\nTHE TREASURY. NO ADMITTANCE.\n\nUnder that, in chalk: \"He asked the star for a vault that would never be empty. Go and look at what it's full of.\"\n\nI'm not going to look.", id: "stair2" },
  fields1: { map: "glassfields", spot: "in", title: "A scorched cart", text: "Loaded with buckets, every one fused to the cart bed.\n\n\"We came up to put the fire out. There wasn't a fire. There was a light, and it asked each of us in turn.\n\nI said I wanted to go home. I've been walking home ever since.\"\n\nThe tracks go round the crater. Round and round.", id: "fields1" },
  fields2: { map: "glassfields", spot: "out", title: "Footprints in the glass", text: "Bare feet, a woman's, walking toward the Sanctum, pressed in as if the ground was soft when she crossed.\n\nBeside them, all the way: nothing. No second set.\n\nShe was carrying the baby. Of course she was.", id: "fields2" },

  maw1: { map: "maw", spot: "in", title: "The edge of the crater", text: "This is where the star struck. It isn't a rock.\n\nIf I stand close, I can hear it asking what I want. I don't think I should answer. I'm stepping back.", id: "maw1" },
  maw2: { map: "maw", spot: "out", title: "Writing in the glass", text: "Written in the glass with a fingertip:\n\n\"I only wanted my baby to live. I only wanted them all to live.\n\nIs that so much. Is that so much. Is that\"\n\nThe Queen's hand. My chest hurts reading it, and I don't know why.", id: "maw2" },

  sanctum1: { map: "sanctum", spot: "in", title: "The cradle", text: "An empty cradle made of star-glass. It's still warm.\n\nA name is set into the headboard. The letters won't hold still when I look at them, until I realise.\n\nThey spell my name.", id: "sanctum1" },
  sanctum2: { map: "sanctum", spot: "out", title: "The wish, written in light", text: "LET NOTHING I LOVE BE TAKEN FROM ME.\n\nUnder it, newer and shaky:\n\n\"I can't stop loving them. I've tried. Forgive me. Come home.\"\n\nCome home. Is she talking to me?", id: "sanctum2" },
  // The Shattered Wilds (0.33): what the wish broke, after.
  // Act II (0.39): what Wren buried, and the city under the sand.
  frost3: { map: "frost", spot: [-29.4,20.2], title: "A letter in oilcloth, under the cairn", text: "\"Wren. As long as the child lives, the wish lives. It holds on to what the Queen loved most, and that is the child.\n\nThe wish can't be broken. But it can be given back, at the well the star made under Asterfell, by the one it holds. They must ask for nothing to be kept for them: not their life, not their safety, not even the others. Then the wish has nothing left to hold, and everyone it holds can rest.\n\nI can't ask that of a baby. Perhaps one day someone can ask it of them, grown up.\n\nBurn this if you love them.\n\n— Tobin\"\n\nShe didn't burn it. She buried it, and she raised me.", id: "frost3" },
  aster1: { map: "asterfell", spot: "in", title: "The city gate", text: "ASTERFELL, THE QUEEN'S CITY.\n\nCut underneath, as fresh as yesterday: POPULATION: ALL OF THEM. STILL.\n\nAll of them. Still here, after all these years.", id: "aster1" },
  aster2: { map: "asterfell", spot: [34,10], title: "Tobin's survey stone, I", text: "\"The glass under these streets was made in the moment the star struck. Nothing here has aged a day since. The bread in the ovens is still warm.\n\n— Tobin\"\n\nI can smell it. It really is still warm.", id: "aster2" },
  aster3: { map: "asterfell", spot: [-12,33], title: "Tobin's survey stone, II", text: "\"A wish needs something to hold on to. The Queen's wish holds on to her child. As long as the child is alive and loved, the wish holds.\n\n— Tobin\"\n\nAs long as I'm alive.", id: "aster3" },
  aster4: { map: "asterfell", spot: [-34,-12], title: "Tobin's survey stone, III", text: "\"Fire, iron, prayer, even the rot from my own garden: nothing breaks the wish. But at the well where the star came down, the one the wish holds can give it back.\n\n— Tobin\"\n\nThe one it holds. That's me. I could give it back.", id: "aster4" },
  // Act III (0.54): Tobin's sealed notes, and a stone at the top of each Depth
  sealed: { map: "asterfell", spot: [0,22], title: "Tobin's sealed notes", text: "Sealed with wax and buried under the court steps. Not meant for the Queen's eyes.\n\n\"The baby doesn't have a fever. The baby is being wanted to death. Every lord on the council wants the throne, and in this land, wanting is never just a thought: it goes where it's aimed. Theirs is aimed at the cradle.\n\nSomeone is feeding it. The same guests in white sit outside every council door, and the chancellor's cup is never empty.\n\nAnd under the mountain, something breathes it all in. I went down the old mine and felt heat rising through the stone like breath, growing on what we want. Then the star fell, and the breathing stopped. I don't think the star was the answer. I think it was another one of them.\n\n— Tobin\"\n\nWanted to death. Me. When I was a baby.\n\nAnd something under the mountain feeding on all of it. I feel sick.", id: "sealed" },
  deep6: { map: "deep6", spot: "in", title: "Writing on a lump of coal", text: "\"There are six of them. The star was only the one that fell.\n\nWanting. Ending. Forgetting. Growing. Remembering. Enough.\n\nThey aren't gods. They are what this land wanted, for so long that it came alive.\"\n\nSix. And I've only met one.", id: "deep6" },
  deep7: { map: "deep7", spot: "in", title: "A worn-out name stone", text: "A name was carved here once. The water wore it away.\n\nUnder the water there's a city older than Asterfell, built on the same rock, by people who also thought they would be remembered.\n\nNobody remembers them now. Not even the stones. That's... really sad.", id: "deep7" },
  deep8: { map: "deep8", spot: "in", title: "A gardener's label", text: "Pushed into the roots, in Tobin's hand:\n\n\"NOT A CURE. A KINDNESS. SHE LETS THINGS FINISH.\"\n\nShe. Whatever grows down here, he trusted it.", id: "deep8" },
  deep9: { map: "deep9", spot: "in", title: "A pane of glass", text: "With my ear to the glass I can hear them: the Queen humming, Edric counting, Tomas saying someone's name.\n\nAnd my own voice. From lives I've already let go of.", id: "deep9" },
  deep10: { map: "deep10", spot: "in", title: "A blank stone", text: "The stone is completely blank.\n\nI read it anyway. Somehow I understand every word. That's not normal. Is it?", id: "deep10" },
  deep6b: { map: "deep6", spot: [16,-18], title: "A miner's tally", text: "\"Day 40. Heat comes up through the floor like breathing. In, and out. In, and out.\n\nDay 41. It stopped. The whole mountain held its breath. Something fell on the peak.\"\n\nThe night of the star. Something down here noticed.", id: "deep6b" },
  deep7b: { map: "deep7", spot: [-18,14], title: "A sunken plaque", text: "HERE STOOD...\n\nThe rest is underwater. Whatever stood here, nobody gets to know.", id: "deep7b" },
  deep8b: { map: "deep8", spot: [18,16], title: "A carving in a root", text: "A heart with two letters inside it, almost grown over by the root.\n\nThe tree kept it. It keeps everything that grows into it.", id: "deep8b" },
  deep9b: { map: "deep9", spot: [-16,-18], title: "My own handwriting", text: "It's my handwriting, from a life I let go of:\n\n\"If you're reading this, I made it this far. Keep going. You'll be someone else by the time you reach the bottom, and that's all right.\"\n\nI don't remember writing it. But it sounds like me. I think I believe it.", id: "deep9b" },
  // Caelum (0.64): a stone by each way in, and one at each shrine at the end of a side path
  skyroad: { map: "skyroad", spot: "in", title: "Above the Starwell", text: "Every wish ever made on the mountain floated up into the sky. Some of them got caught here.\n\nThe road is white because no one who wanted to leave has ever walked on it.\n\nI want to leave. Maybe that's why it feels so cold under my feet.", id: "skyroad" },
  skyroad1: { map: "skyroad", spot: "shrine1", title: "A door", text: "A door standing on its own, no wall around it. Scratched on the step:\n\n\"I wished to be let in. I was.\"\n\nLet in to what? There's nothing on the other side.", id: "skyroad1" },
  skyroad2: { map: "skyroad", spot: "shrine2", title: "Two faces", text: "The Doorkeeper looks both ways at once. Coming and going are the same to it.\n\nThey aren't the same to me. I always come back.", id: "skyroad2" },
  answers: { map: "answers", spot: "in", title: "The Court of Answers", text: "Every question ever asked on the mountain is kept here, with its answer.\n\nNone of the answers are kind. All of them are true.\n\nI'm not sure I want mine.", id: "answers" },
  answers1: { map: "answers", spot: "shrine1", title: "Case closed", text: "A pair of scales, perfectly level, with nothing on either side. A plaque: IT WAS ASKED TO BE FAIR.\n\nFair. And empty. Huh.", id: "answers1" },
  answers2: { map: "answers", spot: "shrine2", title: "The blindfold", text: "The judge wears a blindfold, so it can't see who is asking.\n\nThat was meant as a kindness, once. It doesn't feel very kind.", id: "answers2" },
  wants: { map: "wants", spot: "in", title: "The Hall of Wants", text: "Gold, crowns, rings, little wooden horses: everything anyone ever wished for, granted, and stored here.\n\nThey got everything they wanted, and left it all behind. Having it wasn't the same.", id: "wants" },
  wants1: { map: "wants", spot: "shrine1", title: "An offering", text: "A child's shoe, sitting on top of a pile of crowns.\n\nSomeone wished to go home. They were given a house.\n\nIt's not the same thing. I know that much.", id: "wants1" },
  wants2: { map: "wants", spot: "shrine2", title: "Still hungry", text: "The want at the end of this hall was never granted, because it was the wanting itself.\n\nIt'll never be full. I shouldn't even try. Right?", id: "wants2" },
  zenith: { map: "zenith", spot: "in", title: "The Zenith", text: "The very top of the sky. The air is still and bright, and the light doesn't come from anywhere.\n\nIt's so quiet. Like everything is waiting for me to speak.", id: "zenith" },
  zenith1: { map: "zenith", spot: "shrine1", title: "Let it be done", text: "Carved small, near the ground, in writing that looks almost familiar:\n\n\"Every wish is a little bit of 'no'. It has never learned that.\"\n\nI know this hand. I think I wrote this, a long time ago.", id: "zenith1" },
  zenith2: { map: "zenith", spot: "shrine2", title: "The last answer", text: "\"It answered the Queen. It answered the star. It will answer you too, if you ask.\n\nThink very carefully about what you want first.\"\n\nWhat do I want? I don't... actually know.", id: "zenith2" },
  deep10b: { map: "deep10", spot: [14,14], title: "The last stone", text: "\"There are six of them. Wanting asked you what you wanted. Enough will ask what you can live without.\n\nIt will wait as long as you need.\"\n\nWhat could I live without? I don't know yet. I hope I find out before it asks.", id: "deep10b" },
  aster5: { map: "asterfell", spot: [8,-34], title: "Tobin's survey stone, IV", text: "\"To give the wish back, you must ask for nothing for yourself. Not to live, not to be saved, not even for the others to be freed. I don't know if anyone could do that.\n\nI hope I'm wrong about what it costs.\n\n— Tobin\"\n\nNothing for myself. Not even to live.", id: "aster5" },
  aster6: { map: "asterfell", spot: "out", title: "A banner over the court doors", text: "BLESSED BE THE QUEEN'S CHILD ON THEIR NAMING DAY.\n\nThe name stitched under it is mine. The thread is still bright.\n\nMy naming day. The whole city came out for it. And it never ended.", id: "aster6" },
  star1: { map: "starwell", spot: "in", title: "The rim of the well", text: "This is where the star came down, deep under Asterfell. It's asking what I want. It can hear everything I've ever wanted.\n\nI have to be careful what I think here.", id: "star1" },
  star2: { map: "starwell", spot: "out", title: "The Queen's words on the rim", text: "Written round the rim, in the Queen's hand:\n\n\"I asked it for too much.\n\nIt gave me exactly that.\"\n\n...Mother.", id: "star2" },
  verge1: { map: "verge", spot: [-6.5,5.5], title: "A signpost at the fork", text: "DOWN: THE DEEP. UP: THE SKY.\n\nAdded underneath: \"The Wishkeep sends its own people this way, and nowhere else. Haven is for the ones still walking.\"\n\nDown or up. Either way, further from Haven.", id: "verge1" },
  verge2: { map: "verge", spot: [7.5,3.5], title: "Chalk on a flat stone", text: "Somebody's diary, in chalk:\n\n\"Day 3. The crack is wider than it was.\nDay 9. It hums when the wind stops.\nDay 14. I put my hand near it. It was warm, and there was a hand on the other side that wasn't mine.\"\n\nThe rest has been scrubbed off. Who scrubbed it? And why?", id: "verge2" },
  wilds1: { map: "wilds", spot: "in", title: "A map, drawn twice", text: "Two maps of the same road on one sheet, the second drawn over the first.\n\nOn the first, each place leads to the next: the Greenwood, the Fen, the Ridge, the Keep. On the second, every road leads here, and none of them lead out.\n\nWritten across both: \"SHE WANTED THEM ALL IN ONE PLACE. SO NOBODY COULD LEAVE.\"\n\nThat's why I keep ending up here.", id: "wilds1" },
  wilds2: { map: "wilds", spot: "out", title: "Scratched into a shard of sky", text: "\"To whoever comes next: I got further than the others. It just keeps going.\n\nI think the wish is still growing. A little more every time somebody here wants something.\n\nSo try not to want anything. Not even to go home.\"\n\nNot even home. I don't think I can do that.", id: "wilds2" },
};
// Chapter 2 (1.7): Lacuna's signs
Object.assign(SIGNS, {
  l_tear: { map: "glade", spot: [-17,7], title: "The tear", text: "A thin rip in the air, taller than a door. Its edges are white and move slowly, like frost forming backwards. Through it there is nothing. Not darkness. Just nothing.\n\nI know this. I don't know how I know it. The fog in my head gets thicker the longer I look.", id: "l_tear" },
  l_cloth: { map: "glade", spot: [-30,-4], title: "A scrap of cloth", text: "White cloth, threaded with gold, burned along one edge. It was caught in the grass where I woke up.\n\nIt smells, very faintly, of a fire in a hall of white stone.\n\nIs this mine? I've never owned anything this fine. Have I?", id: "l_cloth" },
  l_roll: { map: "sunmere", spot: [10.6,-2.4], title: "The watch-house roll", text: "The watch's list of the missing this season. Five names. Two found: the Mallow twins, asleep in a hayloft. Still missing:\n\nTam Abbot, nine, fair hair, a yellow coat.\nElsie Crane, six, walks with a limp.\nCorin Ashby, a drover, last seen on the coast road with forty sheep. (The sheep came home.)\n\nUnderneath, in Juni's writing: \"we checked anyway.\"\n\nNone of them is me. Nobody's even looking for me.", id: "l_roll" },
  l_temple: { map: "sunmere", spot: [-10.4,3.6], title: "The temple's book of the lost", text: "Every name the temple has been asked to pray for since spring. Forty-one names, in forty-one different hands.\n\nNot one of them is looking for someone like me.", id: "l_temple" },
  l_records: { map: "sunmere", spot: [2.8,-10.2], title: "The records hall ledger", text: "Everyone in the Sunmere district. Every child is brought to the Telling Glass at seven, and the result is written down here.\n\nThree hundred and twelve people about my age, every one accounted for. Under the last name, the clerk has drawn a small, puzzled line.\n\nI'm not in here. Where was I, then?", id: "l_records" },
  l_board: { map: "sunmere", spot: [7.6,-6.2], title: "The Guild board", text: "Jobs, bounties, a lost goat (again).\n\nAnd a notice from the Iron Hounds, already curling at the corners: \"FOUND, IN THE TEAR GLADE: a stranger, hurt. No name, no memory. Ask for Rowan at the Iron Hounds' house.\"\n\nThat's me. Nobody has written anything underneath.", id: "l_board" },
  l_glass: { map: "sunmere", spot: [6.4,-0.8], title: "The Telling Glass", text: "A tall glass of pale sand on a stone stand, older than the Guild hall built round it. Hands on the glass and the sand shows your gift: a spiral for wind, embers for fire, frost for ice, a heaving column for earth. The more sand that moves, the stronger you are. What it says, it says for life: your trade, your rank, whose table you may sit at. Everyone in Solenne has stood here once.\n\nUnder my hands the sand rose to the third mark and stopped, as pale as it began. No colour came.\n\nThen every grain in the glass went black and turned toward me, all at once, the way iron turns to a lodestone. For a breath they held a shape: tall, narrow, square at the top. A door. The glass rang like a struck bell and split from foot to lip.\n\nIt has read every child in this city for four hundred years. It broke on me.\n\nThe sand did not spill. A few black grains are still standing where my hands were, pointing at the place I stood.", id: "l_glass" },
  l_bw1: { map: "brightwater", spot: "in", title: "A Guild notice on a fencepost", text: "THORNHOGS: a reward paid for every tusk. Do not chase them into the hedges. Do not, under ANY circumstances, let Juni chase them into the hedges.\n\n— the Adventurers' Guild, Sunmere\n\nThere's a story behind that. I'm going to ask her.", id: "l_bw1" },
  l_bw2: { map: "brightwater", spot: "out", title: "Ash in the river", text: "The river runs clear, except at this bend, where grey flakes of ash spin on the water and don't sink.\n\nWolves have been drinking here. The same grey as the wolves in the glade.", id: "l_bw2" },
  l_cf1: { map: "cairnfold", spot: "in", title: "A shepherd's cairn", text: "Every shepherd who passes adds a stone, for luck.\n\nThis one has a hole right through the middle, as if something stepped out of it.", id: "l_cf1" },
  l_cf2: { map: "cairnfold", spot: "out", title: "Scratched on a waystone", text: "IT WALKS AT NIGHT. IT DOESN'T TAKE THE SHEEP. IT ONLY STANDS AND LOOKS AT THE TOWN.\n\nWhat is it looking for?", id: "l_cf2" },
  l_wt1: { map: "watchtower", spot: "in", title: "The old watchtower", text: "The crown's watchtower has stood empty for forty years. But someone has swept its steps.\n\nAt the top of the ridge there's a circle drawn in ash. The wind won't move it.", id: "l_wt1" },
  l_wt2: { map: "watchtower", spot: [14,-16], title: "An ash-ward", text: "A post of black glass, warm to the touch, with a word scratched into it that nobody in Sunmere can read.\n\nI can. It's a word from the place I can't remember.\n\nIt says WANT.", id: "l_wt2" },
  l_ashring: { map: "tear", spot: [9,-7], title: "A ring of ash", text: "Vesper stood here for a whole year, watching the tear. His ash has worn a ring into the grass.\n\nThere's no mark where he sat. He never sat down. What was he waiting for?", id: "l_ashring" },
  l_n1: { map: "brightwater", spot: [18,12], title: "Grey sand at the bend", text: "Where the river bends, the sand turns grey, then black. A few grains stand straight up in a thin line.\n\nJust like the sand did at the Telling Glass, under my hands. The river runs right over them and doesn't move them.", id: "l_n1" },
  l_n2: { map: "cairnfold", spot: [-16,18], title: "A white thread on a thorn", text: "White thread, woven with gold, burned at one end.\n\nThe same cloth as the scrap in the glade where I woke. Whoever wore it came this way. Or something carried it here.", id: "l_n2" },
  l_n3: { map: "watchtower", spot: [-14,14], title: "A mark on the stair", text: "Burned into the third step: a circle with a gap in it, like a ring that won't close. The mark of the Unbound.\n\nUnder it, older and cut with a knife: a crown with five points.\n\nA crown. Why does that feel familiar?", id: "l_n3" },
  l_n4: { map: "glade", spot: [-22,-14], title: "Where the birds won't sing", text: "A hollow in the grass, the shape of someone small curled up asleep. No bird sings near it.\n\nThe grass grows back every day, and every night something presses it flat again.\n\nIt's right where they found me.", id: "l_n4" },
  l_carved: { map: "cairnfold", spot: [20,-14], title: "The carved cairn", text: "The oldest cairn in the hills, grey with lichen. Cut into its face, fresh and pale, is a ring with a line through it. The cuts are full of ash.\n\nI put my hand on it. The ash goes dark and cold and spills out like dust, and the mark is just a scratch now.\n\nHow did I do that?", id: "l_carved" },
  // (1.8) Beyond's places
  l_den1: { map: "ashden", spot: [-10,8], title: "Gnawed bones", text: "Deer, mostly. A cart-horse. And a dog collar with a brass tag: BRISK, BRIGHTWATER FARM.\n\nThe ash on them is still warm. Something is still feeding here.", id: "l_den1" },
  l_den2: { map: "ashden", spot: [11,-6], title: "Tally marks on a burned stump", text: "Cut with a knife, in the Unbound's writing: forty marks, then a line, then forty more.\n\nSomeone's been counting wolf litters. Breeding them.", id: "l_den2" },
  l_court1: { map: "ashcourt", spot: [-11,6], title: "A camp order", text: "BY ORDER OF THE MARSHAL: No one speaks of Vesper. No one speaks of the stranger. No one goes near the north wards after dark.\n\nUnderneath, smaller, in someone else's writing: \"She cried, you know. Once. Nobody saw.\"\n\nThe stranger. They're talking about me.", id: "l_court1" },
  l_court2: { map: "ashcourt", spot: [10,-8], title: "Ondra's map table", text: "A map of Solenne with every Guild hall marked in ash. In the middle, in a careful circle, one word: DOOR.\n\nSomeone drew a small, neat question mark beside it, then crossed it out.\n\nA door to where? To me?", id: "l_court2" },
  l_circle1: { map: "brokencircle", spot: [-12,7], title: "A broken ward-stone", text: "Split clean through, from the inside.\n\nThe crack is shaped like an eye that's just started to open. I don't like how it seems to look at me.", id: "l_circle1" },
  l_circle2: { map: "brokencircle", spot: [12,-7], title: "Scratched into the ground", text: "IT ASKED WHAT I WANTED. I SAID NOTHING. IT SAID: EVERYONE WANTS SOMETHING.\n\nThe only writing here. Whoever wrote it never finished the last letter.\n\nIt asked me the same thing, once. I think.", id: "l_circle2" },
  l_fell: { map: "tear", spot: [-8,6], title: "The scorch line", text: "A long black scar across the grass, where the tear was ripped open. Nothing grows on it.\n\nAt one end, rows of bootprints coming out of the tear. They stop after six steps, as if someone called them back.\n\nSo they can come through. They just haven't. Yet.", id: "l_fell" },
});
for (const id in SIGNS) SIGNS[id].id = id;
export const SIGN_IDS = Object.keys(SIGNS);

/**
 * What the bosses say as they fight (0.44): who they were, coming through. Keyed by boss type, then by
 * the move that says it; `phase2` / `phase3` when the Unmade changes, `low` once at a quarter health,
 * `death` as they fall.
 */
export const BOSS_LINES = {
  boss: {
    keys: "Every key accounted for. Every last one.",
    bargate: "The gate stays shut. By the Queen's own order.",
    count: '...ninety-eight. Ninety-nine. Start again.',
    muster: "To me! Stand fast, the watch! Stand fast!",
    slam: "Nothing passes down this mountain. Nothing.",
    low: "What was beyond the gate? It was known a moment past.",
    death: "Is it... over, then? Tell Her Majesty the gate held.",
  },
  boss2: {
    remedy: 'Drink. It\'ll help. It always almost helps.',
    garden: 'Lie down here. Let it take you gently.',
    rot: 'The body wants to go. Let it.',
    medicine: 'Hold still. This is for your own good.',
    tend: 'Grow. Please. Grow quiet.',
    low: 'Still nothing rots. Not even me.',
    death: 'Tell Odile she was right to leave.',
  },
  boss3: {
    lullaby: 'Hush now. Hush. Mother is here.',
    cradle: 'Come here. Let me hold you.',
    holdon: "Don't go. Don't you go too.",
    people: 'Rise. All of you. No one leaves me.',
    weep: 'I asked for so little. I asked for everything.',
    emptycradle: 'Where is my child? Where is my child?',
    collapse: 'Let nothing I love be taken from me!',
    phase2: 'Stay. Everyone stays.',
    phase3: 'Is that you? No. My baby is small. My baby is—',
    death: 'There you are. Oh. There you are.',
  },
  herald: {
    fanfare: "Ring the bells! Ring every bell in Asterfell!",
    decree: "By order of Her Majesty the Queen!",
    present: "Come, come! All Asterfell waits upon you!",
    low: "The ceremony cannot end! It is not finished!",
    death: 'And the child... shall be named...',
  },
  asker: {
    halo: "Is this thy wish?",
    granted: "Granted. Granted. 'Tis granted.",
    crosslight: "Ask, then. Mine ears are open.",
    starfall: "Every wish falleth somewhere.",
    low: "Thou mightst yet bid me stop.",
    death: "Then want for naught. A star can wait long.",
    unasked: "That thou didst not ask. 'Twas taken all the same.",
    everywish: "Every wish at once. Seest thou how many?",
    answer: "First of six, this one. Didst thou think it alone?",
  },
  // Act III (0.54): the other five Primordials. None of them is angry. That is the frightening part.
  cinder: {
    fever: "That fever was but breath. Forgive that it lingered so.",
    ashfall: "All things end. This one cometh but to speed them on.",
    banked: "Nineteen years banked and held. Hungry, now. So hungry.",
    lastbreath: "Breathe out. All of it.",
    kindle: "Ours were they, ere ever they were hers.",
    low: "Thou hast ended ere now. The smell of it clingeth to thee.",
    death: "Then bear it thyself. Someone must.",
  },
  undertow: {
    tide: "A city stood here once. Rememberest thou it? Nor does the water.",
    lowwater: "The low water. All they ever wanted drained hither.",
    drown: "Let thy name go. 'Tis heavy.",
    forget: "What was't? ...No matter.",
    nameless: "Names they had, once. The water keepeth them now.",
    low: "Still thou clingest to thine.",
    death: "Keep it, then. Let someone remember.",
  },
  rootmother: {
    roots: "All things grow. Even this.",
    thicket: "Rot is but growing the other way.",
    bloom: "Thy physician understood. He grew into these roots.",
    embrace: "Hold still. Thou art not done.",
    grow: "Up. Up again. Ever up again.",
    low: "Thou hast grown. A little more each life.",
    death: "Go, then. Grow elsewhere.",
  },
  choir: {
    chorus: "We sing all whom the mountain lost.",
    refrain: "Hearest thou thy father? He standeth in the third row.",
    requiem: "Each life thou didst let go, we kept.",
    recall: "Remember them. Every one. All at once.",
    echoes: "So many hast thou been.",
    low: "Sing with us. Thou knowest the words.",
    death: "Still shall we sing. Hark for us.",
  },
  // Caelum (0.64)
  ianitor: { turnkey: "Comest thou in, or goest thou out?", shut: "Barred.", doors: "Every door standeth open. Choose.", keepers: "Admit them.", low: "Thou camest the wrong way. All do.", death: "Pass, then. Through." },
  arbiter: { verdict: 'Answered.', sentence: 'So be it.', scales: 'Weighed.', chorus: "Bear witness.", low: "A question, from thee? This court shall answer it.", death: "This court hath no further questions." },
  desiderium: { grasp: 'Mine.', reach: 'More.', covet: "All of it. All.", hunger: 'Give.', wanting: "Want with us.", low: "Thou wantest too. We feel it in thee.", death: 'Still... wanting...' },
  fiat: { letitbe: 'Let it be done.', decree: 'Granted.', amen: 'So be it.', granted: "All that thou didst ask.", answered: 'Rise.', low: "Never have we said nay. Teach us not now.", death: "Nay. ...Nay. So that is the word." },
  stillness: {
    hush: 'Hush.',
    quiet: "Here thou needest want for naught.",
    nothing: "This is what remaineth, when all hath been asked for.",
    enough: "Is it enough?",
    stillmore: 'Be still.',
    low: "The star asked what thou wouldst have. Here the asking is what thou wouldst not. So weary thou art. It shows.",
    death: "Enough. Aye. Then carry it. It weigheth next to naught. That is the cruel part.",
  },
};

/**
 * (1.7) The story so far, in plain words, for the journal: each part once its quest is done (no `after`: from the
 * start). Written so the whole tale can be followed without having caught every sign and line.
 */
export const STORY_SO_FAR = [
  { title: 'Haven', text: 'You live in Haven, at the foot of a mountain, with Elder Wren and the others who came down it. Out on the road are the Husks: people who cannot die, still walking.' },
  { after: 'stones', title: 'A queen, a sick child, a star', text: 'This was Votum, a land where what people want hard enough comes true. Queen Maren kept its last bright kingdom, Asterfell, at peace. Her child fell sick, and no physician could say why. A star fell on the mountain, and she carried the child up to it.' },
  { after: 'stair', title: 'The wish', text: 'At the top, Maren asked: let nothing I love be taken from me. The star filled the child with more than a child can hold, and it burst out of them, down the mountain, like light. It would have killed everyone. But nothing she loved could be taken, and she loved them all, so nobody died. They stayed, and wore out: the Husks. The child was you. That is why you always wake up in Haven.' },
  { after: 'unmade', title: 'Your mother', text: 'The Unmade at the top of the mountain is Maren, still holding on. Putting her down only lets her sleep a while: the wish holds for as long as she loves you, and she always will.' },
  { after: 'survey', title: 'How it can end', text: 'Brother Tobin, the royal physician, found the only way out. The wish holds on to you, the one she loved most. It cannot be broken, but it can be given back: at the Starwell, where the star came down, you can ask for nothing to be kept for you. With nothing left to hold, the wish lets go, and everyone it held can rest.' },
  { after: 'unwish', title: 'After the wish', text: 'You gave it back. The Husks lay down in the night. And still the mountain had more to tell.' },
  { after: 'deep1', title: 'Under the mountain', text: 'It was never a fever. The court wanted the heir gone, and in Votum wanting is never only a thought. Someone fed that wanting on purpose. Under the mountain, six old things had grown out of everything Votum ever wanted: the Primordials. The star was one of them.' },
  { after: 'deep6q', title: 'Enough', text: "You went down past all six of them. None of them hated you. They are made of what Votum wanted, and each one offered you what you wanted most, and none of them was lying: to forget every death you remember, to hear your mother's voice as it was before the star, to have the childhood the wish took. The last one, the Stillness, offered the kindest thing: to lie down and never be woken in Haven again. You have died more often than anyone alive, and part of you meant yes. You told it: enough. You chose to keep waking, and to carry Ending yourself, so the mountain never has to break again. Your name holds still now." },
  { after: 'lives', title: 'A crack in the air', text: 'The Choir sang every shape the wish kept of you, and Wren named what waits above the mountain: the Granted, who cannot be told no. Not yet, she said. On the Verge, past the keep, a crack in the air had begun to widen the night the Deep went quiet.' }, // (2.17.0) Lacuna before Caelum
  { after: 'l_wake', title: 'Lacuna', text: 'Through the crack is another world, Lacuna: bright, busy, full of ordinary magic. You woke in a glade beside a tear in the air, with a fog where your memories should be and most of your strength gone. Four adventurers, the Iron Hounds, found you.' },
  { after: 'l_asking', title: 'The Hounds', text: 'Nobody came looking for you, and your own name is still lost in the fog. Until it comes back, the Iron Hounds have taken it on themselves to show you around Lacuna and help you get your strength back: Rowan drills you, Ilse patches you up, Juni knows every road, and Sorrel asks questions.' },
  { after: 'l_telling', title: 'Three, and no colour', text: "In Lacuna everyone's magic is read once, by the Guild's Telling Glass, and what it says is law for life: your trade, your rank, your place. It has never been wrong and it had never broken. Yours read three, a farmhand's number, and the sand took no colour at all. Then every grain turned black and turned toward you, held the shape of a door for a breath, and the glass split from foot to lip. Corve wrote down 'three' and told the Guild it was the frost. If the glass can be wrong, every rank in Solenne can be argued with; if it was right, you are something it has no sand for. Either way, people have started asking about you." },
  { after: 'l_vesper', title: 'When it counted', text: 'A year later, Vesper of the Unbound came back to the glade and tore the rift wide open. Behind it stood an army, rank on rank, and something vast that turned to look at you. Your strength came back through the open tear all at once, and Vesper did not survive the day. The army is still there.' },
  { after: 'l_letter', title: 'The Ninth Hand', text: 'Ash in the beasts made a ring around Sunmere. At the watchtower something vast looked at you through the Unbound\'s wards, and something in you shut the door on it. Thessaly of the Ninth Hand asked you and the Hounds to join them.' },
  { after: "l2_seneschal", title: "The Pale Keep", text: "At dusk, the hollow where they found you opens onto a keep of white stone that is on no map of Lacuna. A piece of Votum came through with you, and it is your home. Its court is still there, made of white thread, coming apart. Its steward asked your name at the door. You had none. When he fell he called you Highness, and said: she is still waiting." }, // (1.11.5)
  { after: "l2_regent", title: "The Regent of Ash", text: "At the heart of the keep a Loom gives back what you once knew: not power, technique. The Drowned Archive told the rest. Maelis Quintaine, heir of the house that lost Solenne's throne forty years ago, leads the Unbound. She believes you are a door to what made the old gods. At the keep's throne she pulled a thread out of you and stepped through." }, // (1.11.5)
  { after: "l3_clockless", title: "The Seam", text: "The door behind the throne would not shut while part of you was on the other side, so the Hounds went through together. Behind it is the Seam: Votum's last day, held still moment by moment. People stopped mid-step, fire caught mid-flicker. Its keeper, the Clockless, let every held moment go at once on its tick, until you stopped it." }, // (1.11.5)
  { after: "l3_maelis", title: "The last moment", text: "The thread Maelis took was your Step, and with it she could stop time. You took it back, and she is held now, at the edge of the last moment. Beyond her stands the woman in white and gold, holding that moment from ending. Not with the wish: you gave that back long ago. With her own two hands. She is still waiting." }, // (1.11.5)
  { after: "l4_first", title: "The Loosening", text: "With your thread back, the last moment began, very slowly, to move. Ash falls in the Seam now. From behind the woman in white and gold, things have started to come through: small ones first, then Orison, the first to arrive whole. She is still holding." }, // (Act IV)
  { after: "l4_letgo", title: "Letting go", text: "Maelis, held at the edge, began a warning she never finished: behind the wall is not a god but a question. Something pushed through, and the woman in white and gold opened light for you to fight it by. Afterwards she looked at you, and said your name. You told her she could let go. When the light came back she was gone, and nobody saw where. Maelis's footprints lead to where she stood, and stop. The door has closed. In the archive, a page has appeared that Thessaly will not read aloud." }, // (Act IV)
  { after: 'sky1', title: 'The Granted', text: 'A question is pushing at the wall behind where she stood, and something will answer it. Long ago a few people drank from what grew under the mountain, and rose above it: the Granted. A queen they could not move was in their way, so they fed her court\'s greed until it reached your cradle. They live in Caelum, above the sky, and the one at the top has never said no to anything that reached it.' }, // (2.17.0) after Lacuna
  { after: 'sky4', title: 'No', text: 'You climbed to the top of the sky and told the Granted no. Whatever is asking, behind the wall, there is nobody left above to say yes to it. That is where the story stands.' },
];

/**
 * (1.7) Story moments: a few lines in portrait dialogue at the story's turning points (no cutscenes). Keyed by
 * where they play: 'arrive:<map>' (the first time you walk in), '<quest>:start' (taken), '<quest>:ready' (done).
 * '' speaks as the narrator.
 */
export const MOMENTS = {
  // (1.49) Ko Ko: "Why was saying no to the primordials so difficult, make it more emotional. Why was breaking the sand of
  // significance, add some impact." Two moments, where each thing happens.
  'deep6q:ready': [
    ['', 'The Stillness does not fall. It sits down, the way it asked you to, and looks up at you.'],
    ['', '"Thou couldst have had it," it says. "No more mornings in Haven. None would have blamed thee; that would have been seen to. None would have remembered to."'],
    ['', 'You think of Wren, keeping the fire in. Of a woman at the top of a mountain who would not let go. Of how many times you have woken up, and how tired you are.'],
    ['', '"Enough," you tell it. It is the hardest word you have ever said, because part of you meant yes.'],
    ['', 'It nods, and puts the end of everything into your hands. It weighs almost nothing.'],
  ],
  'l_telling:ready': [
    ['', 'The sand climbs to the third mark and stops. No colour comes. Someone behind you starts to laugh.'],
    ['', 'Then every grain in the glass turns black, and turns toward you.'],
    ['', 'For one breath the sand stands in a shape: tall, narrow, square at the top. You know it before you have a word for it. A door.'],
    ['', 'The glass rings like a bell and splits from foot to lip. Four hundred years of Tellings, and it has never once been wrong. Nobody is laughing now.'],
    ['corve', 'Take your hands off it. Slowly. ...Everyone out. The Guild is closed for the day.'],
  ],
  'arrive:glade': [
    ['', 'White. Everything is white at the edges, like fog that will not lift. Grass under your hands. Birdsong you do not know.'],
    ['', 'You try to stand, and your arms shake. Whatever you were before, most of it did not come through with you.'],
    ['', 'Somewhere close, wolves. Under the wolves, voices, running.'],
    ['juni', 'There! In the grass! Rowan, there\'s someone in the grass!'],
    ['rowan', 'Hounds, on me. Ilse, get to the stranger: they can barely stand. Nobody does anything clever until the wolves are down.'],
  ],
  'l_wake:ready': [
    ['ilse', 'Let\'s see you. ...Not a scratch on you, and you can barely lift your arms. As if something took your strength and left the rest.'],
    ['sorrel', 'Look at the air behind them. Torn. As if someone put a hand through it.'],
    ['juni', 'Are they going to be all right?'],
    ['rowan', 'They will be. We get them to Sunmere, and we get them back on their feet. Then we find out who they are.'],
  ],
  'l_vesper:start': [
    ['', 'A year goes by. Most mornings the Hounds find you at the Guild yard: Rowan\'s drills, Ilse\'s salves, Juni\'s maps. There\'s a notch on the training post that Juni moves up every month, as your strength comes back a little at a time.'],
    ['ilse', 'Still not all of you, is it? Whatever you were before. Stopped worrying about it. Mostly.'],
    ['juni', 'The wolves are back at the glade. Grey ones. Rowan has his serious face on.'],
  ],
  'l_vesper:surge': [
    ['', 'Vesper staggers back to the tear, and drives his blade into it.'],
    ['', 'It rips open like cloth. Behind it: a grey plain, and on the plain the Unbound, rank on rank, more than you can count. Over them, something vast turns, slowly, to look at you.'],
    ['', 'Vesper laughs. "You thought I was the danger? I am only the one they sent ahead to hold the door."'],
    ['', 'Through the open tear, everything the crossing took from you comes rushing back. All of it, and more than you remember having.'],
    ['rowan', 'Hounds! They\'re coming through. Hold the line, and keep them off our friend!'],
  ],
  'l_vesper:ready': [
    ['', 'Vesper falls. Behind him the tear shudders. The army on the grey plain has stopped, and is watching.'],
    ['rowan', 'That\'s not a war band. That\'s an army.'],
    ['sorrel', 'And they know exactly which door to use. ...It\'s closing. Slowly. It is closing.'],
    ['juni', 'Did everyone else see the eye? Please tell me everyone else saw the eye.'],
    ['ilse', 'Let\'s see you. ...You\'re shaking. That\'s allowed. Water first.'],
  ],
  'l_flowers:ready': [
    ['', 'Juni crouches at the end of the scorch line and counts the bootprints under her breath.'],
    ['juni', 'Six steps. They came out six steps, and then they went back. Like they were testing the floor.'],
    ['', 'She is quiet for a while. The tear hums, very faintly.'],
    ['juni', 'Okay. Telling Thessaly. Then going home to sit next to Ilse and not talk about it.'],
  ],
  'l_lost:ready': [
    ['', 'All the way back to Sunmere, a small hand stays wrapped round two of your fingers, and does not let go.'],
  ],
  'l_hesta:start': [
    ['', 'Ilse dictates slowly. Half of it is about the glade and what was behind the tear, and half of it is about a goat the two of them quarrelled over twelve years ago. You write all of it down.'],
    ['ilse', '...Don\'t read it back. She\'ll know which parts were meant.'],
  ],
  'l_hesta:ready': [
    ['', 'She reads the letter twice. The second time she laughs, at the goat part probably, and then she goes quiet.'],
    ['hesta', 'An army. And she wants me behind walls, does she. ...All right, love. House gets shut up this week.'],
    ['hesta', 'Here. Give her this. Left it with me years back, she did: every stitch she ever learned is on it somewhere. Tell her it\'s wanted back when all this is over, see.'],
  ],
  'l_unwritten:ready': [
    ['', 'For a moment, nothing. Then: a keep of white stone. A courtyard full of people, laughing. Someone calling a name that might be yours.'],
    ['', 'It is gone before you can hold it. Your hand is still on the cold stone.'],
  ],
  'l_letter:ready': [
    ['', 'The last ward cracks. The circle of ash on the ridge lifts, all of it, a ring of grey hanging in the air.'],
    ['', 'Through it, very far away, something opens an eye the size of the sky. It knows the word on the wards. It knows you.'],
    ['', 'Something in you closes a door in its face.'],
    ['thessaly', 'Well. That answers that.'],
  ],
};

// Chapter 2 (1.7)
Object.assign(BOSS_LINES, {
  // (1.11.3) Chapter 2, Acts II and III
  seneschal: {
    whoasks: 'And who is asking?',
    unravel: 'Mind the floor. It has not been mended.',
    doors: 'The doors are closed to the unexpected.',
    court: 'The court will see you now.',
    low: 'You stand like someone I knew.',
    death: 'Highness...',
  },
  regent: {
    due: 'That\'s mine now.',
    leash: 'Hold still.',
    unspun: 'A queen\'s floor. Mind your step.',
    fivefold: 'Five points. Count them.',
    knights: 'Knights.',
    low: 'They laughed too. At first.',
    death: 'That will do.',
  },
  clockless: {
    around: 'Somewhere, a second is held.',
    line: 'The floor remembers where you were going.',
    stillring: 'Every clock in the Seam stops at once.',
    held: 'The Stilled turn towards you, very slowly.',
    low: 'Its face has a crack in it now.',
    death: 'Its face cracks between two ticks.',
  },
  threadbearer: {
    stolen: 'Hold still. I\'ve been practising.',
    due: 'That\'s mine too.',
    leash: 'Don\'t run. You\'ll only stretch it.',
    fivefold: 'Five points. You remember.',
    low: 'Why does it listen to you, and not to me?',
    death: '...Oh. It\'s warm in here.',
  },
  weight: { // (Act IV) what you see, never what it is
    hold: 'Something on the other side takes hold of you.',
    press: 'The wall bends, and the floor remembers it.',
    unmake: 'The floor forgets itself, a square at a time.',
    again: 'It pushes where you were a moment ago.',
    through: 'More of them come through the gap.',
    low: 'Behind it, the wall is closing.',
    death: 'It sinks back through the wall, hands last.',
  },
  orison: { // (Act IV) it has no voice either: what you see
    again: 'Where you stood, it remembers.',
    amen: 'Its hands come apart, and light pours out between them.',
    kneel: 'The floor bows towards it.',
    remember: 'Your footprints stand up and walk.',
    low: 'Some of its hands let go.',
    death: 'It folds back into the light, hands last.',
  },
  vesper: {
    grasp: 'Come here. I only want to look at you.',
    cinders: 'Ash remembers being fire.',
    tear: 'I watched this tear for a year. Do you know what it is? Of course you do.',
    pack: 'Up, my wolves.',
    seeker: 'Run. It\'s more fun when they run.',
    low: 'What are you? Nothing in this world can touch me!',
    death: 'Nothing... in this world...',
  },
  // (1.8) Beyond
  ashmother: {
    howl: 'The whole den howls with her.',
    litter: 'Grey shapes pour out of the ash.',
    pounce: 'She gathers herself, low and burning.',
    low: 'The ash in her fur is burning now. She does not seem to mind.',
    death: 'She lies down, and the embers in her go out one by one.',
  },
  ondra: {
    grasp: 'Come. Let me see what surprised him.',
    lattice: 'Every way out is just another way in.',
    seeker: 'He was always easy to surprise. I\'m not.',
    cohort: 'To me.',
    low: 'Interesting. Vesper told me you were a three.',
    death: 'Tell them... the door was never... ours to open...',
  },
  lookback: {
    gaze: 'Something vast looks at you, and this time you look back.',
    ward: 'The air folds shut around you.',
    unmaking: 'The ground forgets it was ground.',
    thralls: 'It calls, and what is left of the Unbound answers.',
    low: 'It\'s pressing harder. So are you.',
    death: 'It looks away. For the first time, something here is afraid of you.',
  },
  circlekeeper: {
    ward: 'The circle holds.',
    ashfall: 'Want with us.',
    gaze: 'It\'s looking. Can you feel it looking?',
    thralls: 'Rise and serve.',
    low: 'It sees you. It knows what you are.',
    death: 'It saw... it saw...',
  },
});

// (1.37) Before the fight, and half way through it. Ko Ko, 9 December 2026: "Have unique boss speech before or during
// most/ every boss fight in the game to make the fight feel alive." Every boss greets you when you come near (`intro`)
// and says something more at 60% of its health (`half`), in its own voice; the three that never spoke have a `low`
// and a `death` too. The ones that do not speak are told instead (BOSS_NARRATED): their lines are what you see.
export const BOSS_NARRATED = new Set(['ashmother', 'lookback', 'clockless', 'orison', 'weight', 'cairnlord']);
const BOSS_MORE = {
  boss: { intro: "Halt! State your name and business. ...No matter. The gate is barred.", half: "The count. Where is the count? It was here a moment past." },
  herald: { intro: "Oh, splendid, a guest! You are come just in time for the naming!", half: "Louder! They cannot hear the bells at the back!" },
  asker: { intro: "Long was thy road, to come and ask. Speak, then.", half: "That was no wish. Again." },
  boss2: { intro: "A patient. Sit, sit. Now, where does it hurt?", half: 'The dose was right. The dose is always right.' },
  boss3: { intro: "Shh. You'll wake the baby." },
  cinder: { intro: "Fear not. 'Tis only the fever's end, come for thee.", half: "Warm, is it not? Warmer yet 'twill grow." },
  undertow: { intro: "Mind the water. Names it taketh first.", half: "What wert thou called, before?" },
  rootmother: { intro: "Come nearer. There is room among the roots for thee.", half: "Cut, then. Kinder shall it grow back." },
  choir: { intro: "A new voice. There is a place for thee in the third row.", half: "Thou singest flat. All do, at first." },
  stillness: { intro: "Sit, child. More deaths hast thou had than any soul alive. Down here, none will bid thee rise again.", half: "The others offered thee things to want. Here is offered the end of wanting. Why is it this gift thou fightest?" }, // (1.49) why saying no was hard
  unblinking: { intro: 'Seen. All of you. Already.', half: "Hide. I'll watch.", low: "You're hard to look at. I'll keep looking.", death: 'Dark. ...So that is dark.' },
  ianitor: { intro: "A knock. None knocketh any more.", half: "Hold the door. Nay. Not thou." },
  arbiter: { intro: "State thy question, petitioner.", half: "Thine objection is noted. Overruled." },
  desiderium: { intro: "Oh. That. We would have that.", half: "Give it. Give it hither." },
  fiat: { intro: "Speak, and it is done.", half: "Ever thou askest the one thing. That we should fall." },
  vesper: { intro: "There you are. I've watched you all the way up the road.", half: "Hold still. I'm almost sure what you are." },
  cairnlord: { intro: 'The cairn at the top of the fold stands up.', half: 'Stones fall from it, and climb back on.', low: 'It is smaller now. It does not slow.', death: 'It comes apart, and every stone lies where it falls.' },
  circlekeeper: { intro: 'Step into the circle. It wants to see you too.', half: "Don't look up." },
  ashmother: { intro: 'In the middle of the den, the largest grey shape lifts her head.', half: 'She shakes the ash from her coat and comes on.' },
  ondra: { intro: "So you're the one. Stand up straight. Let me look at you.", half: 'Better than I was told. Not enough.' },
  lookback: { intro: 'You came to look. It was already looking.', half: 'It leans closer.' },
  seneschal: { intro: 'The court is not receiving. Kindly leave the way you came.', half: 'You will track thread through the whole hall.' },
  regent: { intro: "Come to see the queen? Look, then. Don't laugh.", half: "I said don't laugh." },
  clockless: { intro: 'Its hands are still. Then they find you.', half: 'It skips a second, and is closer.' },
  threadbearer: { intro: "You again. Good. I've learned to hold it properly now.", half: "Stop pulling! It's mine!" },
  orison: { intro: 'It opens its hands towards you, one pair after another.', half: 'More hands open. The light between them is brighter.' },
  weight: { intro: 'The wall leans in to meet you.', half: 'It presses, and the room is smaller.' },
  breachlord: { intro: 'Out. I am out. Who shut me in?', half: 'Again! I have not fought in an age!', low: 'Good. Good! Do not stop now.', death: "Shut it behind me, then. I'll find another." },
};
for (const [type, L] of Object.entries(BOSS_MORE)) BOSS_LINES[type] = Object.assign(BOSS_LINES[type] || {}, L);

// The Unmade in New Game+ (0.45): you, after you took her place.
BOSS_LINES.oldself = {
  intro: 'You. I remember being you.',
  combo1: 'I kept them. I kept every one of them.',
  slam: 'Nothing I love will be taken from me.',
  people: 'Stay. All of you. Stay.',
  holdon: 'You look like someone I used to be.',
  weep: 'I asked for so little.',
  collapse: 'Let nothing I love be taken from me!',
  phase2: 'You walked down the same road. Turn back.',
  phase3: 'I said yes. Why did I say yes?',
  low: 'You could let go. I never could.',
  death: 'There. Now someone else can rest.',
};

/** What the well says when you stand at it with the Asker gone (0.45). */
export const WELL = {
  first: 'The well is quiet now. Starglass all the way down, and at the bottom, very far away, a light that\'s waiting.\n\nIt\'s listening to everything you\'ve ever wanted.',
  noGlass: 'The well is quiet now. You don\'t have an Unwishing Glass to give it. (Elder Wren has one for you: the quest Unwish.)',
  self: 'Unwish yourself. Give the wish back: ask for nothing to be kept for you. Not your life, not your safety, not even their freedom. With nothing left to hold on to, it lets go, and everyone it was holding can finally lie down and rest.',
  place: 'Take her place. Wish to keep them all, the way she did. You will begin again, and the wish will begin again with you, stronger, and at the top of the mountain the Unmade will wear your face.',
  placeLocked: 'Take her place. (Only once you\'ve seen what it means to let go.)',
};

/** The credits after the Unwish (0.45). */
export const CREDITS = [
  ['', 'The husks on the Greenwood road lay down in the night.'],
  ['', 'Aldric opened the gate, and counted no more.'],
  ['', 'Brother Tobin\'s garden began, at last, to rot.'],
  ['', 'In Asterfell the bread went cold in the ovens, and the banners faded.'],
  ['', 'Tomas came home, once.'],
  ['', 'And Queen Maren, who asked for too much, was given rest.'],
  ['AFTERWISH', 'a game by STUNNED Games'],
  ['Design, story and direction', 'Ko Ko'],
  ['Built with', 'Claude'],
  ['Models', 'made with Tripo'],
  ['Animations', "Tripo, and Quaternius' Universal Animation Library (CC0)"],
  ['Music', "By Scott Buckley, released under CC-BY 4.0 (www.scottbuckley.com.au): 'Chronicle', 'Echoes Of Home', 'World of Magic', 'Into The Wilds', 'Katabasis I', 'Shadows and Dust', 'Path Through The Mountains', 'Song Of The Forge', 'Memories Of Stone', 'First Snow', 'Beyond These Walls', 'Signal to Noise', 'Clear Skies', 'Adrift Among Infinite Stars', 'Hymn to the Dawn', 'At The End Of All Things', 'A Dragon's Lullaby', 'Decoherence', 'Sanctuary', 'Fate and Fortune', 'Monomyth - The Fury', 'Eyes In The Void', 'The Summoning', 'Victor Lux', 'Rites of Passage', 'Soldier of Fortune'. From OpenGameArt: 'A Slave To No One', 'Showdown of Misdeeds', 'A Fight in the Fields', 'Market on the Sea' by Jonathan Shaw (www.jshaw.co.uk), CC BY 3.0; 'Blackmoor Colossus', 'Blackmoor Colossus (with choir)', 'Blackmoor Ninjas', 'Blackmoor Ninjas (with voices)', 'Blackmoor Tides', 'Blackmoor Tides (with chants)', 'Dream Raid', 'Dark Descent (Extended Cut)', 'ArcLight', 'Tactical Pursuit', 'Theme of Agrual', 'Tropic Strike', 'You Were My Brother' by Matthew Pablo, CC BY 3.0; 'Dramatic Action' by HorrorPen, CC BY 3.0; 'The Desecrated Temple' by Insydnis, CC BY 3.0; 'Messengers From Above' by Ryan Yunck, CC BY 3.0; 'Battle Theme' by Wolfgang_, CC0; 'Orchestral Battle Music' by Lisboa, CC BY 3.0; 'Rise of Spirit' by Alexandr Zhelanov, CC BY 3.0; 'Misty Mountains', 'The Last Sylph', 'Maddie's Mirror', 'Shifting Sands of Ma-Kali', 'The Graveyard', 'Views From Atop the Jade King's Throne', 'The Black Temple', 'Through The White Gates' by HitCtrl, CC BY 3.0; 'Harmony in the Mists' by Tsorthan Grove, CC0; 'Misty Fjord' by Tausdei, CC BY 3.0. Instruments for the older tunes: the Fluid R3 soundfont by Frank Wen (CC BY 3.0)"], // (1.36.1) the opening page's; (1.37) every map's and every boss's; (2.39.0) each boss and each land its own (music/recorded.js musicCredit)
  ['Sounds', 'RPG Audio by Kenney (kenney.nl), CC0'],
  ['', 'The world goes on after the wish. So do you.'],
];

// The Herald's proclamation (0.40): one line each time he calls the Court Guards.
export const HERALD_LINES = [
  'Hear me, Asterfell! On this day the Queen presents her child to the city!',
  'Let every bell be rung and every door stand open!',
  'Let the child be blessed with long life, and every gift the star can give!',
  'Let nothing the Queen loves ever be taken from her!',
  'And let the child be named, before all of you, as...',
];

// Quests.
//   giver   who offers it and pays it out
//   level   what level it is meant for (sets the size of the rewards, and it is
//           not offered until you are within 4 levels of it)
//   after   a quest that must be finished first
//   goal    { kill: n, enemy?, map?, boss? }  kill n enemies (of a type / on a map / a boss)
//           { reach: mapId }                  walk into a map
//           { read: n }                       have read n signs in total
//           { sign: id } / { signs: [ids], what }   read that sign / all of those signs (what: the job in words, before "in <the maps>")
//           { wave: n }                       clear wave n in the Echo Ring (the arena)
//   reward  exp:   fraction of the level's EXP bar
//           gold, scrap: base amounts, scaled up by the quest's level
//           item:  minimum rarity of a piece of gear (0 common .. 6 immortal), slot optional
//           keys, tickets, skill (skill points)
//   repeat  can be taken again after it is handed in
//   retired never offered again (kept so a hero already on it can finish it)
// (1.8) The crossing takes most of the hero's strength: in Lacuna it comes back a little with each step of the
// story (the last done of these, newest first), and all of it at once when Ilse falls (world.js lacunaMight).
// Back through the crack, in Votum, it is all still there.
export const LACUNA_MIGHT_BASE = 0.12;
export const LACUNA_MIGHT = [['l_telling', 0.45], ['l_lesson', 0.4], ['l_run', 0.35], ['l_herbs', 0.3], ['l_asking', 0.25], ['l_sprout', 0.22], ['l_wake', 0.18]];

export const QUESTS = {
  // --- Elder Wren: the main story ---------------------------------------------
  // (1.74.29) Ko Ko: "we don't need quests that just asks players to visit a map just to return and start the real killing
  // quest". The Road Out was "walk into the Greenwood, come back", then They Get Back Up sent you out again for the
  // Husks: one quest now, out to the road and the Husks on it. They Get Back Up stays written for a hero already on it,
  // but is never offered again (retired).
  road: {
    giver: 'wren', level: 1, name: 'The Road Out', goal: { kill: 6, enemy: 'grunt', map: 'greenwood' }, twist: {"kind": "parry", "n": 2},
    offer: "Every year you ask where you came from, and every year I say \"the mountain\" and find summat to do with my hands. So. Walk the Greenwood road. Put down six Husks, then stop a moment and watch what they do after. Then ask me again.\n\nAnd turn two of their blows. Once might be luck.",
    done: "Got up again, didn't they? Nowt on that mountain can die. Sounds like a blessing, till you've watched it for nineteen years. Don't hate them, love. They don't know what they're doing.",
    reward: { exp: 1.3, gold: 90, item: 1, slot: 'boots' },
  },
  husks: {
    giver: 'wren', level: 2, after: 'road', retired: true, name: 'They Get Back Up', goal: { kill: 12, enemy: 'grunt' },
    offer: "Put down twelve of the Husks. Then stop a moment and watch what happens after. You need to understand what we live next to.",
    done: "Got up again, didn't they? Nowt on that mountain can die. Sounds like a blessing, till you've watched it for nineteen years.",
    reward: { exp: 0.8, gold: 60, item: 1 },
  },
  stones: {
    giver: 'wren', level: 5, after: 'road', name: "Other People's Words", goal: { read: 4 }, // (1.74.29) after The Road Out (They Get Back Up is part of it now)
    offer: "Coward about this story, me. Other folk wrote bits of it down while it was happening, and their words are out along the road: little glimmers of light on milestones, notes, things nailed to trees. Read four of them, and spare an old woman the telling.",
    done: "So now you know. There was a queen, and a sick child, and a star. Maren, she were called. This was Votum, and she kept the last bright corner of it going. And her nurse was me. That's as much as I can manage today.",
    reward: { exp: 0.7, gold: 80, tickets: 1 },
  },
  calling: {
    // (1.91) the First Job, as a step of the story: at level 10 Wren sends you to your class's instructor by the well,
    // who sets a short test and then hands over R, A, S and T together. Not offered to a hero who has it already.
    giver: 'wren', level: 10, minLevel: 10, after: 'stones', name: 'Someone by the Well', goal: { job: 1 },
    offer: "You've stopped coming home with your knuckles skinned. Don't think that went unnoticed.\n\nThere's somebody by the well come a long way to see you. Teaches the way you fight, proper like, not the way you've been making up as you go. Go and hear them out. They'll want to see what you can do first. Let them.",
    done: "Look at you. Stood different already.\n\nMind you don't go thinking you know it all now. That's when the road gets you.",
    reward: { exp: 0.3, gold: 60 },
  },
  path: {
    // (1.31.2) the subclass, as a step of the story: Wren sends you to your class's instructor by the well. (1.91) The
    // Second Job, at level 30 (it was 20).
    giver: 'wren', level: 30, minLevel: 30, after: 'stones', name: 'A Path of Your Own', goal: { spec: 1 },
    offer: "You fight like someone who's worked out what they're good at. Took you long enough, and I mean that kindly.\n\nGo and see your teacher by the well. They reckon every fighter comes to a fork in the road sooner or later, and yours is here. Hear them out. Pick the way that feels like yours, not the one you think you ought to.",
    done: "So that's who you're going to be. Suits you. Daft, that it makes me want to cry a bit.\n\nGo on. Show us what it can do.",
    reward: { exp: 0.6, gold: 150, item: 2 },
  },
  // (2.21.0) The Spirit Realm (sim/spirit.js). Ko Ko, 22 December 2026: "a cursed sword that pulls players to another
  // dimension ... dungeons [finished] within a time limit for rewards". Wren hands the Sleeping Blade over at level 30;
  // taking this starts the guide through its window (ui/tutorials.js 'spirit'). One clear at any depth.
  starlight: { // (2.57.0) Starlight and the Starlit maps (sim/starlit.js): Bram's, since it is his anvil that makes it
    giver: 'bram', level: 105, minLevel: 105, after: 'anvil', name: 'Where It Still Falls', goal: { kill: 15, starlit: 1 }, twist: { kind: 'many', n: 3, k: 4 },
    offer: "Hold your gear up. No, to the dark. See it? That glow along the edge. It's in the steel, every pass I've put on. I'd have told you it was the lamp, only I turned the lamp off.\n\nThere's places out past the Far Lands' towns where the star's light never stopped coming down. Things out there drink it. Swing plain steel at them and you might as well throw your hat. But steel that's been worked and worked again, that they feel.\n\nEach place asks for so much of it. Bring enough and go thin them out, fifteen or so. They stand close together, so catch a few at once.",
    done: "Fifteen! And your edge is brighter than when you left. Look at that.\n\nThey'll have come back by morning, so there's always work out there. When a place starts to feel easy, there's a brighter one further on. Bring me the steel first.",
    reward: { exp: 0.5, gold: 20000, scrap: 6000, keys: 2 },
  },
  sleepingblade: {
    giver: 'wren', level: 30, minLevel: 30, name: 'The Sleeping Blade', goal: { spirit: 1 },
    offer: "There's a thing I've kept under the floor since before you could walk. A sword. Nobody made it, far as I can tell. It was just there one morning, down the well, fast asleep.\n\nIt's yours now, and don't thank me. Draw it and it takes you somewhere else: halls full of everything it ever cut, all still on their feet. It only stays awake five minutes. Clear the halls before it nods off, and it pays you for the trouble.\n\nGo on. Once. Then come and tell me what you saw.",
    done: "You came back, then. I did wonder.\n\nKeep it by you. It goes deeper every time you finish it, and what's down there is worth the having. Only mind the clock, love. It doesn't wait for anybody.",
    reward: { exp: 0.3, gold: 300 },
  },
  // --- (2.30.0) Class origins: a different first story for each class ---------------------------------------------
  // Ko Ko, 24 December 2026: "i want a story wiki for each different class with different starting story quests, so
  // players who try a new class has different starting story quests (like maplestory jobs like zero or angelic blaster
  // etc) each time (though the total reward at the end would amount to the same and will converge into the same main
  // story)." Design: docs/design/class-origins.md.
  //
  // Whoever you play you are the same person (Wren's ward: the main story's secret), so an origin tells what nobody has
  // told yet: what you did in Haven before the road, and why you fight the way you do. Each is five quests at levels
  // 1, 3, 5, 7 and 9, the same goal and the same pay step for step in every class (test/origins.test.mjs holds them
  // equal); the third teaches the twist that class's First Job tests at level 10; the fourth reads a trace of the
  // class's master; and all four join the shared story at Someone by the Well. `origin` is the class; `cls` is what
  // keeps it to that class (as the First Job's quests). The fifth earns the origin's title (sim/titles.js).

  // Warrior: The Dusk Watch. Ines keeps the watch roll; Bram made everything the watch carries.
  or_w1: {
    giver: 'registrar', cls: 'warrior', origin: 'warrior', level: 1, name: 'Name on the Roll', goal: { kill: 5, enemy: 'grunt', map: 'greenwood' }, twist: {"kind": "parry", "n": 1},
    offer: "Nineteen years I have had a line ruled for you on the watch roll, and nothing written on it. This morning Elder Wren said: let them.\n\nSo, your first dusk. Five Husks from the Greenwood road will come as far as the fence. Put them down there. Do not follow the rest up the road. I have three names on this roll that did.\n\nAnd turn one blow aside. I am told you can. I should like it in writing.",
    done: "Five, and you came back by the gate you went out of. I will ink it.\n\nThere. Second watch, east fence. Bastian has the list of who you relieve.",
    reward: { exp: 0.5, gold: 40, item: 1, slot: 'helm' },
  },
  or_w2: {
    giver: 'bram', cls: 'warrior', origin: 'warrior', level: 3, after: 'or_w1', name: 'What the Forge Eats', goal: { gather: 4, item: 'Bent Blade', enemy: 'grunt', map: 'greenwood', chance: 0.6 },
    offer: "On the roll, are you? Then you'll be wanting kit that isn't mine from when I were your size.\n\nThem on the road still carry what they carried the day it happened. Four bent blades off them, for the fire. Good steel, that, under the rust.\n\nDon't look at the makers' marks. I do, and I wish I didn't.",
    done: "Aye, them'll do. That one's Keep work. That one's a kitchen knife some poor beggar picked up on the way out the door.\n\nIt all goes in the same fire. I'll have hinges out of it by the week's end.",
    reward: { exp: 0.4, gold: 50 },
  },
  or_w3: {
    giver: 'registrar', cls: 'warrior', origin: 'warrior', level: 5, after: 'or_w2', name: "Hold, Don't Chase", goal: { kill: 8, map: 'thistledown' }, twist: {"kind": "parry", "n": 2},
    offer: "The meadow post reports, which is to say Wenna Thistlewood shouted it over the fence, that they are walking in from both sides up there.\n\nEight of them, on Thistledown Meadow. Bastian wants it done his way: twice, let one swing and turn the blow before you answer it. He says it is the only part that is hard. I have it down as an instruction, so I pass it on as one.",
    done: "Eight, two blows turned, and Wenna says you did not trample the clover. I have written all three down. Bastian will want to see the second.",
    reward: { exp: 0.6, gold: 70, item: 1, slot: 'chest' },
  },
  or_w4: {
    giver: 'registrar', cls: 'warrior', origin: 'warrior', level: 7, after: 'or_w3', name: 'The Old Post', goal: { sign: 'green_post' },
    offer: "There is a watch post up the Greenwood trail, a bowshot inside the trees. The roll says it has not been manned in nineteen years. The roll is the only thing that has been near it.\n\nGo and read me the names cut in its beam. I have them all here. I should like to know the wood still agrees with the ink.",
    done: "They all agree. Good.\n\n...One more? Cut fresh? Say it again, slowly.\n\nNo. That is not on my roll, and I have every soul who ever came down this road. Whoever stood that post has not been through my gate. And they knew which beam a watchman signs.",
    reward: { exp: 0.4, gold: 60, tickets: 1 },
  },
  or_w5: {
    giver: 'bram', cls: 'warrior', origin: 'warrior', level: 9, after: 'or_w4', name: 'The One Who Kept Walking', goal: { kill: 8, enemy: 'grunt', map: 'greenwood' }, twist: {"kind": "leader", "name": "The Relief", "affix": "shielded"},
    offer: "There's one comes down to the fence every dusk in a watchman's helm. Brings others, stands them in a line, and waits. Like he's come to take over from whoever's on.\n\nNobody's had the heart. You're on the roll now, so it's yours to do. He'll have his guard up: let him swing, turn it, and the guard goes.\n\nDo it kindly. I made that helm.",
    done: "Done, then. He'll be back up by morning, they always are. But for one night somebody relieved him. That's worth summat.\n\nHere, afore I forget. There's a Dame by the well, soldier's back on her, asking who taught you to stand the way you do. I said nobody. She said that were the right answer.",
    reward: { exp: 0.7, gold: 120 },
  },

  // Archer: Something for the Pot. Pip fetches the arrows; Hobb taught the waiting; Wenna's hives were kept clear.
  or_a1: {
    giver: 'pip', cls: 'archer', origin: 'archer', level: 1, name: 'Count Your Arrows', goal: { kill: 5, enemy: 'grunt', map: 'greenwood' }, twist: {"kind": "streak", "k": 2, "gap": 10},
    offer: "You going shooting? Can I count? I'm good at counting. You went out with eleven last time and came back with nine, and Hobb said that was two days of his whittling gone in the grass.\n\nFive Husks on the Greenwood road. And two of them one straight after the other, so you're not stood there choosing. I'll count the arrows when you're back. All of them.",
    done: "...nine, ten, eleven. Eleven! You got them all back!\n\nHobb says an arrow's worth more than a Husk because the Husk gets up again and the arrow doesn't. I think that's the cleverest thing he ever said.",
    reward: { exp: 0.5, gold: 40, item: 1, slot: 'helm' },
  },
  or_a2: {
    giver: 'gw_hobb', cls: 'archer', origin: 'archer', level: 3, after: 'or_a1', name: 'Fletching', goal: { gather: 4, item: 'Grey Feather', enemy: 'grunt', map: 'greenwood', chance: 0.6 },
    offer: "There's the one who feeds us. Sit down, you're frightening the fish.\n\nNothing with wings has come near this road in nineteen years. But some of them up the trail were fowlers once, and they've still feathers tucked in their hatbands. Four grey ones'll fletch you a week of arrows.\n\nYou'll have to put them down to get at the hats. Sorry about that. So are they, I expect.",
    done: "Goose. Proper grey goose. Haven't seen one fly since before you were walking.\n\nI'll have them on shafts by tomorrow. You just keep the pot full. Whole town eats because you don't miss often, and don't think we don't know it.",
    reward: { exp: 0.4, gold: 50 },
  },
  or_a3: {
    giver: 'gw_hobb', cls: 'archer', origin: 'archer', level: 5, after: 'or_a2', name: 'Three in a Breath', goal: { kill: 8, map: 'thistledown' }, twist: {"kind": "streak", "k": 3, "gap": 8},
    offer: "Wenna's hives, up on the meadow. You've kept the things off them from the tree line for years and she still thinks it's luck. Let her.\n\nEight of them on Thistledown, and three inside one breath: one, two, three, no stopping to admire it. One at a time is fishing. This isn't fishing.",
    done: "Three in a breath. I'd not have believed it of the bairn who used to shoot my floats.\n\nYou know you blink before you loose? Everybody does. I only say it because somebody else said it to me yesterday, about you, and I never told them where you'd be.",
    reward: { exp: 0.6, gold: 70, item: 1, slot: 'chest' },
  },
  or_a4: {
    giver: 'th_wenna', cls: 'archer', origin: 'archer', level: 7, after: 'or_a3', name: 'The High Branch', goal: { sign: 'thistle_oak' },
    offer: "So you're the luck. Hobb let it slip. Years I've been thanking the weather.\n\nDo one more thing for me, then. The lookout oak, middle of the meadow. Somebody's been up it. The bees went quiet all one afternoon, the way they do when there's a stranger stood still for a long time. Go up and tell me what's there.",
    done: "An arrow. In my oak. Higher than the rungs go?\n\nBlack fletching. Well, it's not one of Hobb's, and it's not one of yours. Whoever it is can shoot, I'll say that. And they wanted it found by somebody who climbs.",
    reward: { exp: 0.4, gold: 60, tickets: 1 },
  },
  or_a5: {
    giver: 'gw_hobb', cls: 'archer', origin: 'archer', level: 9, after: 'or_a4', name: "The Shot You Don't Take", goal: { kill: 8, enemy: 'grunt', map: 'greenwood' }, twist: {"kind": "leader", "name": "The Horn-Caller", "affix": "swift"},
    offer: "There's one up the trail with a hunting horn. Can't blow it, there's no breath in him, but he lifts it every dusk and the rest come to heel like hounds. He was master of the hunt. I carried his game bag when I was a lad.\n\nPut the pack down, and him. He's quick, mind: he'll be on you before you've nocked. Keep your feet moving.\n\nAnd leave the horn where it falls. That's the shot you don't take. He'll want it tomorrow.",
    done: "Left it lying? Good. Thank you.\n\nNow. Don't be alarmed. There's a black-fletched arrow in your doorpost. Eye height this time, so it's manners, not a warning. And there's a man sat on Wren's roof who's been there since noon and not moved once.",
    reward: { exp: 0.7, gold: 120 },
  },

  // Rogue: Quiet Feet. Sister Odile's stall (and, through her, Merrow's shop) runs on what comes back; Pip watches the
  // gate. (Merrow and Aldo give no quests: a shop is only a shop, test/use.test.mjs.)
  or_r1: {
    giver: 'odile', cls: 'rogue', origin: 'rogue', level: 1, name: 'After Dark', goal: { kill: 5, enemy: 'grunt', map: 'greenwood' }, twist: {"kind": "riposte", "n": 1},
    offer: "Pull the shutter to, love.\n\nFive Husks are stood round my seed cart up the Greenwood road, and it's planting week. They turn for noise, they turn for light, and they've never once turned for you.\n\nGo quiet. If one does swing, turn it, then answer.",
    done: "I never heard the gate. One of these days you'll frighten me into the pickling.\n\nAnd nothing trodden on. Not even the marjoram, and everybody treads on the marjoram.",
    reward: { exp: 0.5, gold: 40, item: 1, slot: 'helm' },
  },
  or_r2: {
    giver: 'odile', cls: 'rogue', origin: 'rogue', level: 3, after: 'or_r1', name: 'Bottles', goal: { gather: 4, item: 'Stoppered Bottle', enemy: 'grunt', map: 'greenwood', chance: 0.6 },
    offer: "Merrow's down to his last dozen stoppers and too proud to ask, so I'm asking, and I was never here.\n\nThe carters. You'll know them by the aprons. They've still their sample bottles on them. Four, please, stoppers in. A bottle with no stopper is a jar, and he's jars coming out of his ears.",
    done: "Not a chip on them. I'll leave them on his step and say nowt. He'll know, and he'll say nowt either.\n\nThen he'll undercharge me for a month. That's thank you, from Merrow.",
    reward: { exp: 0.4, gold: 50 },
  },
  or_r3: {
    giver: 'odile', cls: 'rogue', origin: 'rogue', level: 5, after: 'or_r2', name: 'Let Them Swing First', goal: { kill: 8, map: 'thistledown' }, twist: {"kind": "riposte", "n": 2},
    offer: "My feverwort's up on Thistledown Meadow, and so is everything else this week. Eight of them, if you would.\n\nTwice, wait. Let them swing, turn it, and then answer. I set bones for a living, love. The ones who swing first keep me in candles.",
    done: "Eight, and nothing to bandage. You'll have me out of business.\n\nOdd thing. A woman bought a salve off me this morning, paid, thanked me, and I couldn't tell you now what she looked like. I'm good with faces. I've never once lost one before.",
    reward: { exp: 0.6, gold: 70, item: 1, slot: 'chest' },
  },
  or_r4: {
    giver: 'pip', cls: 'rogue', origin: 'rogue', level: 7, after: 'or_r3', name: 'Chalk', goal: { sign: 'green_toll' },
    offer: "I know where you go. The toll-house. You chalk the doorpost so you know how far you got. I'm not telling! I only know because I watch the gate.\n\nBut somebody else came in through the gap last night. Not the gate. The gap. Your gap. A lady. And she didn't make the loose board go, and everybody makes the loose board go. Even you.\n\nGo and look at your marks. I bet she's been.",
    done: "A mark that's not yours? Past yours?\n\nSo she's been further up than you. And she did it tidier. ...I don't think she's a robber. Robbers don't put their mark on things.",
    reward: { exp: 0.4, gold: 60, tickets: 1 },
  },
  or_r5: {
    giver: 'odile', cls: 'rogue', origin: 'rogue', level: 9, after: 'or_r4', name: 'The Carter', goal: { kill: 8, enemy: 'grunt', map: 'greenwood' }, twist: {"kind": "leader", "name": "The Carter", "affix": "vampiric"},
    offer: "The head carter still walks his round. Up at dusk, back at dawn, the others behind him like a string of mules. He's between you and the last of my crates.\n\nPut him down, and don't let him land one. Every blow he lands puts the strength back in him.\n\nAnd bring me nowt of his. Not the ledger, not the whip. Nowt.",
    done: "Nowt of his? Good.\n\nGet yourself home. Your door's on the latch from the inside, I came past. Nothing's gone, I'd lay money. Somebody wanted you to know they could.\n\nStand by the well a while. See who doesn't look at you.",
    reward: { exp: 0.7, gold: 120 },
  },

  // Mage: Small Wants. Ines keeps a second book, of everything odd that has happened near you; Odile, a physician's
  // apprentice once, knows more than she says.
  or_m1: {
    giver: 'registrar', cls: 'mage', origin: 'mage', level: 1, name: 'Not Near the Rolls', goal: { kill: 5, enemy: 'grunt', map: 'greenwood' }, twist: {"kind": "many", "k": 2, "n": 1},
    offer: "Stand back from the desk, please. Further.\n\nI keep a second book. It is headed Occurrences, and it has an entry for most weeks you have been alive. A candle that caught while you were looking at it. A kettle that boiled early.\n\nI should like one made on purpose. Five Husks on the Greenwood road, where nothing is left to burn. Once, catch two with the same casting. If it spreads, I wish to write down how far.",
    done: "Two at once, and on purpose. I have ruled a new column for that. It is headed Intended.\n\nYours is the first entry in it. Aldo Vane has a book he says he ought not to lend. I have told him he is lending it.",
    reward: { exp: 0.5, gold: 40, item: 1, slot: 'helm' },
  },
  or_m2: {
    giver: 'registrar', cls: 'mage', origin: 'mage', level: 3, after: 'or_m1', name: 'Borrowed Light', goal: { gather: 4, item: 'Mote of Light', enemy: 'grunt', map: 'greenwood', chance: 0.6 },
    offer: "A question for the second book. There is a little light on them, round the hands mostly. It comes away when they fall, and it does not go out.\n\nBring me four motes of it in a jar. Any jar. It does not appear to mind glass.\n\nEvery soul that came down that road is in my rolls. That light is not. I do not like a thing I cannot enter.",
    done: "Four. And they lean toward you through the glass. They do not do that for me. I checked, twice.\n\nI am going to enter it as: unclaimed. For now.",
    reward: { exp: 0.4, gold: 50 },
  },
  or_m3: {
    giver: 'odile', cls: 'mage', origin: 'mage', level: 5, after: 'or_m2', name: 'Keep Your Head', goal: { kill: 8, map: 'thistledown' }, twist: {"kind": "parry", "n": 2},
    offer: "Ines has had you lighting things. Don't look at me like that, half the town knows about that book.\n\nHere's what her columns leave out. Wanting a thing's the easy half. Hanging on to it while summat's swinging at your head, that's where I get my customers.\n\nEight, on Thistledown Meadow. Turn two blows and keep hold of the thought. Come back with your eyebrows.",
    done: "Both eyebrows. That's Merrow owes me a penny.\n\nThere were a man at my stall asking after you. Tall. Said the ground's been humming under Haven for nineteen years and this week it changed its note. I told him I sell herbs.",
    reward: { exp: 0.6, gold: 70, item: 1, slot: 'chest' },
  },
  or_m4: {
    giver: 'registrar', cls: 'mage', origin: 'mage', level: 7, after: 'or_m3', name: 'The Line Under the Road', goal: { sign: 'green_stone' },
    offer: "The oldest roll I have is a surveyor's. It has every road there was, and under each of them a second line, in red, that follows no road at all.\n\nI do not keep errors, so I have looked at it a good deal. One red line runs under the standing stone on the Greenwood trail, and on, under this desk.\n\nGo and put your hand on that stone. Then tell me whether I have been filing a mistake for nineteen years.",
    done: "It hums. It runs both ways. And it was warm.\n\nThen the red lines are real, and somebody who already knew it was stood there before you. I have nobody of that description in the rolls. I find that I mind.",
    reward: { exp: 0.4, gold: 60, tickets: 1 },
  },
  or_m5: {
    giver: 'registrar', cls: 'mage', origin: 'mage', level: 9, after: 'or_m4', name: 'What Answers', goal: { kill: 8, enemy: 'grunt', map: 'greenwood' }, twist: {"kind": "leader", "name": "The Lecturer", "affix": "reflective"},
    offer: "One of them wears a scholar's hood, and the others gather round it at dusk and stand as though they were being read to. It was the Keep's reader. Its name is in my rolls, and I am not going to tell you it.\n\nPut them down, and it. A blow from the staff comes straight back at you off that one: it wants casting at, twice, before it gives. I suspect it would approve.\n\nThen come home past the stone.",
    done: "The hum had stopped? And a man stood with his palm flat on the stone, listening to nothing?\n\nHe came through my gate an hour ago and gave his name without being asked, and where he had come from, and why. The why was you. He is by the well. I have entered him.\n\nGo and be taught properly. All I have ever been able to do is write it down.",
    reward: { exp: 0.7, gold: 120 },
  },

  // (1.92) The towns' quests: one from each of a town's three people. A job on the region's road (with its twist),
  // a look at its side map, and its danger map (a quest for much later, at the danger map's own level).
  cw_kilns: {
    giver: 'cw_marta', level: 22, name: 'Cold Kilns', goal: { kill: 10, enemy: 'imp', map: 'ridge' }, twist: {"kind": "parry", "n": 3},
    offer: "The little burning ones on the Ridge come down at night and sit in the cold kilns. Like they remember them. Ten of them out, and the east row can be fired again.\n\nThey swing wild. Turn three of their blows aside; don't trade with them. A burn's a week off work.",
    done: "East row's lit. Hear that? That's the sound of a place that's still a place.\n\nTake this. Sound work wants sound pay.",
    reward: { exp: 0.8, gold: 120, scrap: 20, item: 2 },
  },
  cw_hollow: {
    giver: 'cw_odo', level: 26, name: 'The Back Way', goal: { reach: 'cinderhollow' },
    offer: "Road to the Keep's a fair walk in the open. There's a back way: Cinder Hollow. Carters used it when the wind blew ash off the Ridge. Nobody's been through since the wheels stopped.\n\nGo and see it still goes somewhere. That's all. Wouldn't send a cart till someone's looked.",
    done: "Still goes through? Well. That's one thing the star didn't take.\n\nHere. Carter's share. You'd have got the same for a load.",
    reward: { exp: 0.3, gold: 100, scrap: 15 },
  },
  // (1.92) and once the side map is found, something to do on it: the second half of a region's levels had no quest at all
  cw_ruts: {
    giver: 'cw_odo', level: 27, after: 'cw_hollow', name: 'Clear Running', goal: { kill: 10, map: 'cinderhollow' }, twist: {"kind": "streak", "k": 3, "gap": 8},
    offer: "So the back way goes through. Good. Now it wants clearing, or it's a road for one and no use to a cart.\n\nTen of whatever's nesting in the Hollow. And keep them moving: three down quick, one after another, and the rest'll learn it's a road again and not a den.",
    done: "Ten, and on the trot? That'll do. A road's only a road while something's going along it.\n\nHere. Cart's still not moving, mind. But it could, now. That's a different sort of standing still.",
    reward: { exp: 0.8, gold: 140, scrap: 20, item: 3 },
  },
  cw_smoulder: {
    giver: 'cw_bran', level: 50, name: 'Where the Ground Smokes', goal: { reach: 'smoulder' },
    offer: "From the Keep's wall you could see a place past the fortress where the ground itself smokes. The Smoulder. Something's come up from under, and it's nothing the Marches grew.\n\nDon't go near it till you're a good deal harder than you are. When you are, go and look, and tell an old wall-man the wall wasn't lying.",
    done: "So it's real. And worse than it looked from the wall, by your face.\n\nBank that for later. There's folk will want to know what's coming up, and where. Here: what a wall-man saves in eleven years.",
    reward: { exp: 0.6, gold: 320, item: 4, dust: 2 },
  },
  hs_pack: {
    giver: 'hs_ingrid', level: 42, name: 'Thin the Pack', goal: { kill: 12, enemy: 'wolf', map: 'frost' }, twist: {"kind": "streak", "k": 3, "gap": 8},
    offer: "The rime-wolves have learned where the woodcutters walk, guest. Twelve fewer, and wood comes down the pass again.\n\nThey hunt as one. Break three in a row, quickly, before the pack closes its ring, and the rest lose heart.",
    done: "Wood's in. You'll have heard the axes.\n\nTake this, and a place by the fire whenever you come through. The second is worth more.",
    reward: { exp: 0.8, gold: 200, scrap: 30, item: 3 },
  },
  hs_tarn: {
    giver: 'hs_tove', level: 44, name: 'Still Water', goal: { reach: 'tarn' },
    offer: "A tarn lies west of here that never freezes right through. Good fishing, once. Nobody's been since the wolves came down.\n\nGo and see whether the ice holds, guest. If the water's still black in the middle, the fish are still there, and so is supper.",
    done: "Black in the middle? Ha! Snow keeps what it's given, but not that tarn. Never that tarn.\n\nHere. Fisher's luck. It was going spare.",
    reward: { exp: 0.3, gold: 170, scrap: 20 },
  },
  hs_ice: {
    giver: 'hs_tove', level: 46, after: 'hs_tarn', name: 'Standing on the Ice', goal: { kill: 6, enemy: 'knight', map: 'tarn' }, twist: {"kind": "parry", "n": 3},
    offer: "Something else is out on that tarn, guest. Knights. Asterfell's, by the plate, stood on the ice as if they were posted there. Nobody's told them the watch is over.\n\nSix of them, and the fishing's ours again. They swing slow and they swing hard: turn three of those blows aside and you'll see the frost come off them.",
    done: "Six, and the ice still whole under you? Ha. Lighter on your feet than you look.\n\nLines go in tomorrow. First fish is yours, if you're by. Till then, this.",
    reward: { exp: 0.9, gold: 230, scrap: 30, item: 3 },
  },
  hs_night: {
    giver: 'hs_arne', level: 60, name: 'Where Morning Does Not Come', goal: { reach: 'longnight' },
    offer: "North of the pass there is a valley where morning does not come. The Long Night. A man can walk in at noon and find it dark.\n\nIt was not there before the star. By the long dark, something under the snow is waking, and it is not winter. Leave it be until you are far stronger, guest. Then go, and come back, and tell an old man he did not dream it.",
    done: "You went in. And came out. That is more than the last three.\n\nSo it is true. Then the fire matters more than ever. Take this; it has waited for someone who would go and look.",
    reward: { exp: 0.6, gold: 420, item: 4, dust: 2 },
  },
  sg_scarabs: {
    giver: 'sg_sefa', level: 52, name: 'A Fair Measure', goal: { kill: 12, enemy: 'scarab', map: 'dunes' }, twist: {"kind": "streak", "k": 3, "gap": 10},
    offer: "By your leave: the scarabs have found the salt pans, and they are not customers. Twelve, and the pans can be worked again.\n\nThey rattle each other. Drop three quick, one on the heels of the last, and the rest think better of it; that is how the old pan-guards did it.",
    done: "The pans are clear. You have done the town a fair measure, and more.\n\nSo: your due. Count it if you like. Nobody here will be offended; we count everything.",
    reward: { exp: 0.8, gold: 260, scrap: 35, item: 3 },
  },
  sg_flats: {
    giver: 'sg_nilo', level: 54, name: 'What the Heat Left', goal: { reach: 'glassflats' },
    offer: "West of the gate the sand's gone to glass, flat as a table. The Glass Flats. Best pickings in Sunscar, and nobody to pick them since the golems started walking.\n\nGo and see how far the glass runs now. It grows, some years. The sand keeps its own books.",
    done: "Further than last year? Thought so. It's spreading.\n\nHere, a piece of the good stuff, made up proper. A picker's cut.",
    reward: { exp: 0.3, gold: 220, scrap: 25 },
  },
  sg_singer: {
    giver: 'sg_nilo', level: 56, after: 'sg_flats', name: 'An Honest Scale', goal: { kill: 6, enemy: 'shaman', map: 'glassflats' }, twist: {"kind": "leader", "name": "The Glass-Singer", "affix": "reflective"},
    offer: "Now the Flats want sorting, same as a sack. There's hooded ones out there singing at the glass, and it cracks where they sing. Bad for picking. Six of them off the ledger.\n\nOne sings louder than the rest and shines like a mirror with it. That's the one doing the damage. Settle that account and the others are small change.",
    done: "Quiet out there? Then the glass'll keep, and there's a season's picking in it.\n\nYour cut, weighed fair. Check the scale if you like. Everyone does; nobody's found it wrong yet.",
    reward: { exp: 0.9, gold: 280, scrap: 35, item: 3 },
  },
  sg_sands: {
    giver: 'sg_dalia', level: 70, name: 'A Choir Through a Wall', goal: { reach: 'singingsands' },
    offer: "South, past the last well, the dunes sing. Low, like a choir through a wall. Caravans used to go round. Now it is nearer, and louder.\n\nIt is not wind. Something from under has come up into the sand. By your leave: do not go until you are much stronger than this. When you are, go and listen, and tell the guides how far it has come.",
    done: "That close. Then the south road is finished, and the guides must be told.\n\nYou have saved a caravan or two today without knowing it. Take this, with the guides' thanks.",
    reward: { exp: 0.6, gold: 520, item: 4, dust: 3 },
  },
  lr_caps: {
    giver: 'lr_pell', level: 62, name: 'Trim the Wick', goal: { kill: 12, enemy: 'sporecap', map: 'hollow' }, twist: {"kind": "leader", "name": "The Lamp-Leaner", "affix": "shielded"},
    offer: "Soft now, and listen. The caps have crept up to the outer lamps. They don't like the light, but they've learned to lean on it till it gutters. Twelve of them cleared, and the lamplighters can walk their round.\n\nOne has grown taller than the lamp-posts, and the rest lean where it leans. Fell that one, and the others draw back from the light.",
    done: "Outer lamps are burning. You can see the path again, all the way to the Hollow.\n\nBless your wick. Here: the warden's share.",
    reward: { exp: 0.8, gold: 320, scrap: 40, item: 3 },
  },
  lr_grotto: {
    giver: 'lr_mirren', level: 64, name: 'Falling Light', goal: { reach: 'sporefall' },
    offer: "There's a grotto below the farms where the spores fall like snow, and glow as they fall. Sporefall. The first seed-stock came from there, in the old days.\n\nNobody's been down since the Mycelord shut his garden. Go and see if it still falls. If it does, there's seed for next year.",
    done: "Still falling? Oh, that's good. That's better than good.\n\nHere. First of the season. Mind your light going home.",
    reward: { exp: 0.3, gold: 270, scrap: 30 },
  },
  lr_seed: {
    giver: 'lr_mirren', level: 66, after: 'lr_grotto', name: 'Seed for Next Year', goal: { kill: 12, map: 'sporefall' }, twist: {"kind": "streak", "k": 4, "gap": 8},
    offer: "It's still falling, then, and that's the good news. The other news is what's sat underneath it, eating the seed-fall before it lands.\n\nTwelve of them cleared, soft as you can. Mind, they scatter if you dawdle: four in a row, quick as snuffing candles, and the grotto goes quiet enough to gather in.",
    done: "Twelve? And the fall's still glowing? Oh, bless your wick twice over.\n\nBaskets go down tonight. Here: this was put by for whoever made that possible. Seems that's you.",
    reward: { exp: 0.9, gold: 330, scrap: 40, item: 3 },
  },
  lr_bed: {
    giver: 'lr_hush', level: 80, name: 'The Mother Bed', goal: { reach: 'motherbed' },
    offer: "Deeper than the farms, there's a bed where the caps don't grow from the ground. The ground grows from them.\n\nThe Mother Bed. It wasn't there before. Something below has pushed it up. Don't go till you are a great deal stronger. Then go, look once, and come back. Don't touch anything. Don't breathe deep.",
    done: "You saw it. And you're standing here, so you didn't breathe deep.\n\nThen the lower lamps must be doubled. Take this. It's what a prospector keeps for the day he's proved right, and wishes he weren't.",
    reward: { exp: 0.6, gold: 620, item: 4, dust: 3 },
  },
  wb_wraiths: {
    giver: 'wb_brisa', level: 72, name: 'Clear Air', goal: { kill: 12, enemy: 'wraith', map: 'spire' }, twist: {"kind": "riposte", "n": 3},
    offer: "Wraiths are riding the updraught off the Cliffs and fouling the signal lines. Twelve gone and we can fly a clean flag again.\n\nThey strike and slide off. Don't chase. Let them swing, turn it, and finish three on the answer. That's the only time they're solid.",
    done: "Lines are clear! Look at that: you can read her from here to the Maw.\n\nFair wind to you. Here: flag-pay. It's not much; it's what there is.",
    reward: { exp: 0.8, gold: 380, scrap: 45, item: 3 },
  },
  wb_shelf: {
    giver: 'wb_tam', level: 74, name: 'The High Shelf', goal: { reach: 'thunderhead' },
    offer: "There's a shelf above the Cliffs where the storm sits on the rock like a hen. Thunderhead. Best lift on the whole spire; the long kites went up from it.\n\nGo up and see the anchor rings are still in the stone. If they are, we can fly one high enough for Last Light to see.",
    done: "Rings still in? Ha! Reef it, Tam, reef it. ...Sorry. Excited.\n\nHere. A flyer's cut. And if you see a kite over the crater one day, that's us saying thanks.",
    reward: { exp: 0.3, gold: 320, scrap: 35 },
  },
  wb_rings: {
    giver: 'wb_tam', level: 76, after: 'wb_shelf', name: 'Something to Hold On To', goal: { kill: 6, enemy: 'brute', map: 'thunderhead' }, twist: {"kind": "riposte", "n": 2},
    offer: "Rings are in, so the kite can go up. Only there's Crushers camped right on the anchor stones, and a kite line and a Crusher don't share.\n\nSix of them shifted. They wind up like a slow gust; you can see it coming a mile off. Turn the slam, then hit back before they've their feet under them. Twice like that and the rest'll give the shelf up.",
    done: "Shelf's clear? Then she flies at first lull. Up she goes, and Last Light can look for her.\n\nHere. Spare line was no good as thanks, so it's this instead. Fair wind, and a soft landing.",
    reward: { exp: 1, gold: 380, scrap: 45, item: 3 },
  },
  wb_stair: {
    giver: 'wb_corrin', level: 90, name: 'Which Step', goal: { reach: 'drownedstair' },
    offer: "Under the Cliffs there's a stair cut down to the sea. Old as the wall. The tide used to cover the bottom dozen steps.\n\nNow it covers a hundred, and the water's the wrong colour, and things come up it. That's not weather. Leave it till you're a deal stronger than you stand. Then go down as far as the dry holds, and come and say which step.",
    done: "That high. Then the lower watch moves up tonight.\n\nA watchman's work, that, and he knows it. Take this. Hold fast out there.",
    reward: { exp: 0.6, gold: 720, item: 5, dust: 4 },
  },
  la_maw: {
    giver: 'la_ansel', level: 82, name: 'The Watch Keeps', goal: { kill: 12, enemy: 'golem', map: 'maw' }, twist: {"kind": "parry", "n": 4},
    offer: "Golems out of the Maw have begun walking the beacon road. Slow, and they do not stop. Twelve broken, and the oil-carriers can reach us again.\n\nThey hit like falling walls. Do not stand under it: turn four of their blows aside, and they open like doors.",
    done: "The oil is through. You will see the beacon burn brighter tonight; that is your doing.\n\nTake this, with the thanks of the watch. We have little, and we are glad to give it.",
    reward: { exp: 0.8, gold: 440, scrap: 50, item: 4 },
  },
  la_fields: {
    giver: 'la_corin', level: 84, name: 'Fallen Glass', goal: { reach: 'glassfields' },
    offer: "Between the Maw and the Sanctum the ground is strewn with glass the star threw off as it fell. The Glassfields. The beacon's lens was ground from a piece of it.\n\nThe lens is clouding. Go and see whether clear pieces still lie out there. These eyes are for close work now.",
    done: "Clear ones still? Then there will be a new lens, and the light will carry as far as Windbreak again.\n\nHere. Ground on the long evenings. It was waiting for someone with a use for it.",
    reward: { exp: 0.3, gold: 380, scrap: 40 },
  },
  la_lens: {
    giver: 'la_corin', level: 87, after: 'la_fields', name: 'Clear Pieces', goal: { kill: 9, enemy: 'imp', map: 'glassfields' }, twist: {"kind": "thief", "name": "The Glass-Hoarder"},
    offer: "Clear pieces lie out there still; that much is settled. Gathering them is another matter. The imps have taken to the glass. They like the way it throws their fire back.\n\nNine of them put out. And one has been carrying the clearest pieces off to a hoard of its own: it runs the moment it is seen. Run that one down before it is away, and the rest is sweeping.",
    done: "Nine. And the pieces are whole; the bearers have brought the first of them in already.\n\nThe new lens will take a season of evenings. The light will carry further for it. Take this; it is owed.",
    reward: { exp: 1, gold: 440, scrap: 50, item: 3 },
  },
  la_guard: {
    giver: 'la_wend', level: 92, name: 'The Old Guard', goal: { kill: 10, enemy: 'knight', map: 'sanctum' }, twist: {"kind": "parry", "n": 4},
    offer: "The knights in the Sanctum wear the Queen's colours. We served beside them. They no longer know us, and they will not let anyone climb.\n\nTen of them laid down, gently if it can be done. Turn their blades four times before you answer; they were taught to respect that. It may be all of them that is left.",
    done: "Ten. Then ten of the old guard are at rest, and that is a kindness nobody else was going to do them.\n\nTake this. It was issued to a watchman who did not need it in the end.",
    reward: { exp: 0.9, gold: 520, scrap: 55, item: 4, dust: 2 },
  },
  // (1.91) the First Job's test, one for each class's instructor (only yours stands by the well): a dozen on the
  // Greenwood Trail, where the hero has already been, with what they have, and then the four skills at once. (It was
  // set in the Fen first: the test bots, an average player's hands, died there with three skills.)
  job1_warrior: {
    giver: 'm_warrior', cls: 'warrior', level: 10, minLevel: 10, first: true, name: 'The First Job: Warrior', goal: { kill: 12, map: 'greenwood' }, twist: {"kind": "parry", "n": 3},
    offer: "So. You are the one Wren keeps speaking of. Stand where I can see you.\n\nThree strokes, and a great deal of nerve. I can give you more strokes. I do not hand steel to someone I have not seen stand their ground.\n\nA dozen of what walks the Greenwood Trail, with only what you have now. Turn three of their blows. Then come back and stand here again.",
    done: "A dozen, and you walked back rather than limped. Good.\n\nThen you are a Warrior, and these four are yours: the long reach, the breaking stroke, the turn that clears a room, and the one you save for when it matters. Learn which is which before you need to know.",
    reward: { exp: 0.5, gold: 80, job1: true },
  },
  job1_archer: {
    giver: 'm_archer', cls: 'archer', level: 10, minLevel: 10, first: true, name: 'The First Job: Archer', goal: { kill: 12, map: 'greenwood' }, twist: {"kind": "streak", "k": 3, "gap": 8},
    offer: "Wren said you'd come. Show us your draw. ...Mm. Steady enough.\n\nYou've three shots you trust and nowt else. I can give you t'rest, but not afore I've seen you loose at summat that bites back.\n\nGreenwood Trail, where you came in. A dozen of whatever's on it, and three of 'em one after t'other, no dawdling. Then back here.",
    done: "Twelve. Counted 'em from the roof.\n\nRight. You're an Archer now, and these four are yours. Don't thank us. Go and find out what they do.",
    reward: { exp: 0.5, gold: 80, job1: true },
  },
  job1_rogue: {
    giver: 'm_rogue', cls: 'rogue', level: 10, minLevel: 10, first: true, name: 'The First Job: Rogue', goal: { kill: 12, map: 'greenwood' }, twist: {"kind": "riposte", "n": 2},
    offer: "Walked in quiet. Most people don't.\n\nThree tricks, that's what you've got. Three's a start. There's four more I could show you, but I don't teach strangers, and you're a stranger till I've seen your work.\n\nThe Greenwood Trail. A dozen. Parry their blows and finish two with the riposte. Don't tell me how it went. I'll know.",
    done: "A dozen, and nobody saw you leave. Nearly nobody.\n\nSo you're a Rogue. Here: four more ways to ruin someone's evening. Try not to grin when you use the last one. You will, though.",
    reward: { exp: 0.5, gold: 80, job1: true },
  },
  job1_mage: {
    giver: 'm_mage', cls: 'mage', level: 10, minLevel: 10, first: true, name: 'The First Job: Mage', goal: { kill: 12, map: 'greenwood' }, twist: {"kind": "parry", "n": 2}, // (the test bot could not gather three for one skill on the Trail: a parry, as every class can)
    offer: "Ah. Sit, if you like. Or stand; the young always stand.\n\nYou have three workings, and you use them as a child uses a hammer. No insult. Everyone begins with the hammer.\n\nA dozen creatures on the Greenwood Trail, with only what you know. Turn two of their blows rather than run from them. Then come and sit.",
    done: "A dozen, and all your fingers. Good.\n\nThen you are a Mage, and these four are yours. They are not stronger than what you had. They are wider. You will understand the difference in a week.",
    reward: { exp: 0.5, gold: 80, job1: true },
  },
  // (1.98) The Second Job's trial. The doc of 12 December: "Each advancement is a visit to a master, a short trial, and
  // then every skill of that job lights up at once." The instructor names something of their own on the Warden's
  // Keep: eight of what walks it, and then it comes. Passed, they show the three paths (A Path of Your Own).
  job2_warrior: {
    giver: 'm_warrior', cls: 'warrior', level: 30, minLevel: 30, second: true, name: 'The Second Job: Warrior', goal: { kill: 8, map: 'keep' },
    twist: { kind: 'leader', trial: true, name: 'The Gate-Sergeant', type: 'knight', affix: 'shielded', level: 30, hp: 12, scale: 1.5, at: 1 },
    offer: "Stand where you can be seen. Yes. You carry yourself as someone ready to be told which road is theirs.\n\nNot yet. First a thing must be shown here: that you will hold when it matters.\n\nThere is a sergeant on the Keep's wall who drilled its garrison when it had one. He drills them still, and does not know the watch ended. Thin his ranks by eight and he will come down to see who dares. His guard is the best that ever stood under my command. Break it. Then come back, and we shall speak of roads.",
    waiting: "The sergeant is not yet relieved. Eight of his ranks on the Warden's Keep, and then the man himself. Turn one of his blows aside and his guard breaks: he taught that lesson to every recruit, and never learned it.",
    done: "So. He is relieved of his watch at last, and by someone who stood their ground to do it.\n\nYou have earned the choosing. Three roads, and none of them is the wrong one. Look, and take your time.",
    reward: { exp: 0.5, gold: 300, job2: true },
  },
  job2_archer: {
    giver: 'm_archer', cls: 'archer', level: 30, minLevel: 30, second: true, name: 'The Second Job: Archer', goal: { kill: 8, map: 'keep' },
    // (2.6.9) Ko Ko: "this guy is way too strong to beat for job advancements and not fun to fight". Every trial's leader
    // is now a test of the new job of about half a minute (test/trials-duel.mjs): health cut by half or more, its blows its
    // kind's own, and no Swift (it closed on an archer faster than she could step back, and wound up faster than she could read)
    twist: { kind: 'leader', trial: true, name: 'Old Quickfoot', type: 'stalker', level: 30, hp: 14, scale: 1.5, at: 1 },
    offer: "You've come for t'choosing. Not yet. Summat first.\n\nThere's a thing on t'Warden's Keep, runs the walls like it owns 'em. Old Quickfoot, the garrison called it, when there was a garrison. Loosed at it three times from this very roof, years back. Missed three times. Don't tell anyone.\n\nDrop eight of what walks the Keep and it'll come to see what's thinning its patch. Then don't blink. Fetch it down and we'll talk about which way you're going.",
    waiting: "Still running, is it? Eight on t'Warden's Keep first, then Quickfoot comes looking. It's faster than owt you've met. Loose where it's going, not where it is.",
    done: "Down? Well. Three arrows of mine are still in that wall somewhere, and you did it in one go.\n\nRight. You've earned t'choosing. Three ways a bow can take you. Have a look.",
    reward: { exp: 0.5, gold: 300, job2: true },
  },
  job2_rogue: {
    giver: 'm_rogue', cls: 'rogue', level: 30, minLevel: 30, second: true, name: 'The Second Job: Rogue', goal: { kill: 8, map: 'keep' },
    twist: { kind: 'leader', trial: true, name: 'The Bailiff', type: 'brute', affix: 'vampiric', level: 30, hp: 8, scale: 1.5, at: 1 },
    offer: "You want the three roads. Everyone does, about now.\n\nOne job first. There's a brute on the Warden's Keep the garrison called the Bailiff, because it always collected. Caught a certain young thief by the collar once. Only time anyone has. No names.\n\nEight of what walks the Keep, and it'll come to collect on you. Every time it lands one it gets its strength back, so here's the whole trick: don't let it. Then we'll talk.",
    waiting: "The Bailiff's still collecting. Eight on the Warden's Keep and it comes for you. It mends itself on every hit it lands. So it lands none. Simple.",
    done: "Paid in full, then. A debt of mine too, though you didn't hear that here.\n\nYou've earned the choosing. Three roads. Pick the one that makes you grin.",
    reward: { exp: 0.5, gold: 300, job2: true },
  },
  job2_mage: {
    giver: 'm_mage', cls: 'mage', level: 30, minLevel: 30, second: true, name: 'The Second Job: Mage', goal: { kill: 8, map: 'keep' },
    twist: { kind: 'leader', trial: true, name: 'The Glass Sentry', type: 'spitter', affix: 'reflective', level: 30, hp: 35, scale: 1.5, at: 1 },
    offer: "Ah. You have come to ask which door is yours. Sit. Not yet.\n\nA student of mine set a sentry on the wall of the Warden's Keep, long ago, and bound a mirror into it. It was clever work. The student is gone and the sentry is not, and whatever is thrown at it carelessly comes back.\n\nPut down eight of what walks the Keep and it will turn to look at you. Do not use the hammer. Two true workings crack the mirror, and then it is only a thing on a wall. Unmake it, and we will speak of doors.",
    waiting: "The sentry still stands. Eight on the Warden's Keep, and it will look your way. A plain blow comes back at you from its mirror. Two workings crack it. You know which you are fond of; use them.",
    done: "Unmade. Good. That mirror has outlived its maker by forty winters, and troubled this old conscience for most of them.\n\nYou have earned the choosing. Three doors. None is wrong. Look.",
    reward: { exp: 0.5, gold: 300, job2: true },
  },
  // (1.98) The Third Job's trial, in Gloomcap's town: Hush sends the hero into the Hollow. Passed (with level 60 and the
  // Warden beaten), X and C come at once.
  job3: {
    giver: 'lr_hush', level: 60, minLevel: 60, third: true, name: 'The Third Job: Enlightenment', goal: { kill: 10, map: 'hollow' },
    twist: { kind: 'leader', trial: true, name: 'The Dark Between Lamps', type: 'wraith', level: 60, hp: 20, scale: 1.6, at: 1 },
    offer: "...\n\nYou've the look. Stood at the edge of something, and no name for it yet.\n\nThere's a thing a fighter only learns where it's deepest. Two workings that answer each other. Can't be taught up top. Too much light: folk watch their own hands.\n\nGo into the Hollow. Ten of what's there, soft as you can. Then something comes that no lamp ever reached. Don't look for it. Listen. Put it down and come back.",
    waiting: "... Not yet. Ten in the Hollow, and then what comes after. It moves quicker than the eye wants it to. Mind your light, and listen.",
    done: "... You heard it before you saw it. That's the whole of the lesson.\n\nTwo workings, and each answers the other. They were yours already. Now you know where to find them in the dark. Bless your wick.",
    reward: { exp: 0.5, gold: 600, job3: true },
  },
  gate: {
    giver: 'wren', level: 30, after: 'stones', name: 'The Locked Gate', goal: { reach: 'keep' }, // (1.91) after Other People's Words, not A Path of Your Own (the subclass moved to level 30: the road to the Keep does not wait on it)
    offer: "The Keep's gate has been barred nineteen years. The man who barred it did it to keep us safe down here. Go and see what it cost him.",
    done: "Aldric. Best of them, he were. Shut that gate so nowt unmade could reach the low road, and he's stood behind it ever since, long after he forgot why.",
    reward: { exp: 0.5, gold: 120, item: 2 },
  },
  warden: {
    giver: 'wren', level: 40, after: 'gate', name: 'Captain Aldric', goal: { kill: 1, boss: 'boss' },
    offer: "There's no reasoning with him. Tried, years back. If you want to go higher, it's through him. Be quick about it. He were kind to me, once.",
    done: "He'll be back on his feet by now. But for a moment, he got to stop. Thank you for that, love.",
    reward: { exp: 1.2, gold: 400, item: 4, keys: 1, skill: 2 },
  },
  pass: {
    giver: 'wren', level: 42, after: 'warden', name: 'Past the Gate', goal: { reach: 'frost' },
    offer: "Above the Keep is the frozen pass the Queen climbed with her child in her arms. Walked behind her, I did, till I couldn't any more. There's a cairn where I stopped. Find it.",
    done: "Should have carried you. The child, I mean. She wouldn't let go. Hadn't let go in three days.\n\n...You heard that. Never mind. Not yet.",
    reward: { exp: 0.5, gold: 160, item: 3 },
  },
  gardener: {
    giver: 'wren', level: 70, after: 'pass', name: 'The Gardener', goal: { kill: 1, boss: 'boss2' },
    offer: "Brother Tobin was the gentlest man in Asterfell. Spent his last years looking for a way to let folk die. Sister Odile won't talk about what he turned into. Give him the ending he wanted, even if it doesn't last.",
    done: "Wanted so badly to fix it. They all did. Not one of them was wicked, child. Remember that when you reach the top.",
    reward: { exp: 1.2, gold: 700, item: 5, keys: 2, skill: 2 },
  },
  stair: {
    giver: 'wren', level: 90, after: 'gardener', name: 'The Last Stair', goal: { reach: 'sanctum' },
    offer: "There's a cradle at the top of the stair. Read the name on it before you hear it from me.",
    done: "Aye. It's yours. You were dying, and no physician could say why, so she climbed to the star and asked it never to let owt she loved be taken from her. You were the first thing it saved.\n\nNever wondered why you always wake up here?",
    reward: { exp: 0.5, gold: 300, item: 4 },
  },
  unmade: {
    giver: 'wren', level: 100, after: 'stair', name: 'Let Her Rest', goal: { kill: 1, boss: 'boss3' },
    offer: "The thing in the Sanctum is your mother.\n\nThe star poured everything it had into you, and you were too small and too sick to hold it. Came out of you all at once and rolled down the mountain like light, and it should have killed everyone. But she'd wished that nowt she loved would be taken, and she loved a whole kingdom. So nobody was taken. They stayed. Like this.\n\nPut her down, child. There's nobody else to ask.",
    done: "She'll rise again. The wish holds as long as there's summat left she loves, and she'll never stop loving you, and you can't die.\n\nSo there's no ending. Only the kindness of letting her sleep, two minutes at a time.\n\nShould have told you when you were small. I'm sorry, love.",
    reward: { exp: 0, gold: 2000, item: 6, keys: 3, skill: 3 },
  },
  // (0.58) Once on each world tier, every life: the higher the tier, the more she has kept for you.
  again: {
    giver: 'wren', level: 100, after: 'unmade', repeat: true, perTier: true, name: 'Come Home', goal: { kill: 1, boss: 'boss3' },
    offer: "She asks every knight who reaches her whether the child is safe. Go up and let her see you are. Then let her sleep.\n\nThe further past her you've been, the more she has to give: she keeps whatever the knights before you left behind.",
    done: "Two minutes of quiet on the mountain. That's not nowt. It's all any of us have managed in nineteen years. Take these. They were left for whoever came home.",
    reward: { exp: 0, gold: 900, item: 4, keys: 2 },
    tiers: {
      1: { exp: 0, gold: 900, item: 4, keys: 2, tickets: 1, dust: 16 },
      2: { exp: 0, gold: 1300, item: 4, keys: 3, tickets: 2, dust: 24 },
      3: { exp: 0, gold: 1800, item: 5, keys: 4, tickets: 2, dust: 34 },
      4: { exp: 0, gold: 2400, item: 5, keys: 5, tickets: 3, dust: 46 },
      5: { exp: 0, gold: 3000, item: 5, keys: 6, tickets: 4, dust: 60 },
    },
  },

  // --- Act II: The Asker (0.39; see docs/design/act-ii.md) ----------------------
  w: {
    giver: 'wren', level: 100, after: 'unmade', name: 'W.', goal: { sign: 'frost3' },
    offer: "Told you there was no ending. That were a lie, and it's been told nineteen years.\n\nThere's a letter buried under the cairn on the frozen pass, where I stopped following her. Put it there the night I carried you down. Go and read it. Then come back and be angry with me.",
    done: "Didn't burn it. Couldn't even do that. Buried it, and raised you, and told myself there was no ending, because the ending was you.\n\nThe Waygate will find the city now you know it's there. Won't stop you. Never could stop any of you.",
    reward: { exp: 0, gold: 1500, item: 5, keys: 2, tickets: 2 },
  },
  sand: {
    giver: 'wren', level: 100, after: 'w', name: 'Under the Sand', goal: { reach: 'asterfell' },
    offer: "Asterfell isn't gone. It's under the Dunes, held up by the glass the star made, and everyone who was in it is still in it. Now The Unmade's fallen, the way down's open. You'll find it in the Dunes.\n\nGo careful. They're celebrating.",
    done: "Banners. Course there are banners. It was your naming day, child. The whole city came out for it, and then the star came down, and the day never ended.",
    reward: { exp: 0, gold: 1200, item: 5, tickets: 2 },
  },
  survey: {
    giver: 'odile', level: 100, after: 'sand', name: "Tobin's Survey", goal: { signs: ['aster2', 'aster3', 'aster4', 'aster5'], what: "Read Tobin's 4 survey stones" },
    offer: "Wren told me what was under the cairn. So he found it after all.\n\nTobin surveyed everything. Would have surveyed the end of the world if you'd let him. Find his four stones in Asterfell. Whatever he knew, it needs knowing.",
    done: "He knew. All those years in the garden, he knew, and kept looking for another way so nobody would ever have to ask it of you.\n\nThe court's at the heart of the city. Whatever's keeping that day from ending, it starts there.",
    reward: { exp: 0, gold: 1400, item: 5, keys: 2 },
  },

  court: {
    giver: 'wren', level: 100, after: 'survey', name: 'The Frozen Court', goal: { kill: 1, boss: 'herald' },
    offer: "Odile says the court's still holding your naming day. The Herald's still reading the proclamation. Nineteen years, and he's never got to the end of it.\n\nLet him finish, child. Then whatever's under the court will have to answer to you.",
    done: "He finished it? Then you've been named, nineteen years late, and the whole city heard.\n\nUnder the court is the well where the star came down. It'll speak to you. Whatever it offers, remember Tobin's last stone: ask it to keep nowt for you, and it lets go.",
    reward: { exp: 0, gold: 2400, item: 6, keys: 3, tickets: 3 },
  },
  starwell: {
    giver: 'wren', level: 100, after: 'court', name: 'The Starwell', goal: { kill: 1, boss: 'asker' },
    offer: "Go down to the well. It'll ask what you want. Asked her, too, and she answered with her whole heart.\n\nAnswer it with nothing, if you can. The Waygate knows the way now.",
    done: "You came back. Did it offer you everything? Offered her everything too.\n\nThere's one more thing to do down there, and it can't be asked of you yet. Rest first. Come home a little while.",
    reward: { exp: 0, gold: 3000, item: 6, keys: 4, tickets: 4 },
  },

  // --- Act III: the Primordials (0.54; the Act III design doc) -------------------------------------
  // Opened once you have seen the Unwish ending and been reborn at least once; each quest done opens the
  // next Depth, and stays done through every rebirth after (the rebirth record keeps it).
  deep1: {
    giver: 'wren', level: 100, act3: true, name: 'The Low Water', goal: { sign: 'sealed' }, deep: 6,
    offer: "Back again, and in one piece. Every time you walk in that door there's a daft hope comes with you: this time the mountain'll leave you be.\n\nIt won't. Summat under the Starwell is breathing. Tobin wrote about it once, then sealed the page so the Queen would never read it. It's buried under the court steps in Asterfell.\n\nFind it and read it. Then decide whether to go down.",
    done: "So it was never a fever. It was the court, wanting, and somebody feeding that wanting, and summat under the mountain growing fat on all of it. And the star was never the only one.\n\nThere's a crack under the Starwell now, where the star struck. The Waygate will take you down into it: the Deep. Be careful, child. Steel's not enough down there. It's Resonance keeps you whole: the Sigils you carry, ringing along with the place. There's one for every depth, and a day's work down there makes it ring a bit louder.",
    reward: { exp: 0, gold: 6000, keys: 4, tickets: 4 },
  },
  deep2: {
    giver: 'wren', level: 100, act3: true, after: 'deep1', name: 'What Ends', goal: { kill: 1, boss: 'cinder' }, deep: 7,
    offer: "The thing at the bottom of the ash. Tobin called it a breath. It ended half of Votum long before Asterfell, without ever meaning to.\n\nCan it be beaten? Couldn't tell you. But you've died a great many times and come back. Happen that's what it needs to see.",
    done: "It let you go? And told you that? That it was held back, and hungry, and sorry?\n\nThen the star didn't save anyone. It only stopped the clock. Go and rest. There's more under the water. There's always more under the water.",
    reward: { exp: 0, gold: 7000, item: 6, keys: 4, tickets: 4 },
  },
  deep3: {
    giver: 'odile', level: 100, act3: true, after: 'deep2', name: 'The First City', goal: { kill: 1, boss: 'undertow' }, deep: 8,
    offer: "Wren told me what you found down there. The low water. Tobin wrote that everything the court ever wanted drained down into it, like rain into a cellar.\n\nThere's a city under Asterfell. An older one. Forgotten on purpose, happen. If you meet whatever lives in that water, bring back anything with a name on it.",
    done: "Blank. Every stone, blank. Not worn down. Washed. Summat took the names right out of them.\n\nAnd it wanted yours. Still got it? Good. Hold on to it. That's the one thing down there it can't take unless you hand it over.",
    reward: { exp: 0, gold: 8000, item: 6, keys: 5, tickets: 4 },
  },
  deep4: {
    giver: 'odile', level: 100, act3: true, after: 'deep3', name: 'The Root of It', goal: { kill: 1, boss: 'rootmother' }, deep: 9,
    offer: "Tobin's cure. The rot from his garden, the only thing that still rotted while nowt could die. Always wondered why it still worked.\n\nIt was never his. Summat was growing it for him. Go down to the roots and ask her.",
    done: "'Not a cure. A kindness. She lets things finish.' He knew. Went to her at the end, didn't he? Into the garden.\n\nGlad. Glad somebody was kind to him.",
    reward: { exp: 0, gold: 9000, item: 6, keys: 5, tickets: 5 },
  },
  deep5: {
    giver: 'bram', level: 100, act3: true, after: 'deep4', name: 'Every Voice', goal: { kill: 1, boss: 'choir' }, deep: 10,
    offer: "You've been hearing him, haven't you? In the glass. Don't lie, it's all over your face.\n\nEdric. Counting the gate, like he always did. Get down there and make it stop, or make it sing proper. One or t'other.",
    done: "He's in there. And Tomas, and the Queen, and you. All your yous. Every one you've let go of.\n\nThey're not suffering. They're singing. Thought that'd be worse. It isn't. Go on. Wren says there's one more.",
    reward: { exp: 0, gold: 10000, item: 6, keys: 6, tickets: 5 },
  },
  deep6q: {
    giver: 'wren', level: 100, act3: true, after: 'deep5', name: 'Enough', goal: { kill: 1, boss: 'stillness' },
    offer: "There are six of them. Wanting, Ending, Forgetting, Growing, Remembering, and the last one, right at the bottom.\n\nYou'll have noticed none of them fights like it hates you. They're made of what this land wanted, and they want to give. Each one's offered you summat on the way down, hasn't it. And it was summat you wanted. They don't lie. That's what makes them worse than the Husks.\n\nThe star asked her what she wanted. The last one'll ask you summat else, and it'll be kind about it. Answer it honest. You're the only one on this mountain who's ended and started over enough times to know the answer.",
    done: "You told it you'd carry it. Ending. So the Cinder never has to break out of the mountain again.\n\nKnow what they offered you, love. Forgetting would have taken every death you remember, and you remember all of them. Remembering would have given you her voice the way it was before the star, and you've never once heard it. Growing would have given you the years the wish took: a childhood, a name day, a first bad haircut.\n\nAnd the last one offered the kindest thing there is: to lie down, and not be woken. No more mornings in Haven. Earned that more than anyone alive, you have. Had you said yes, the lamps would have been lit for you with these two hands, and not a word said against it.\n\nYou said enough. Not because you didn't want it. Your face, when you came up the stair... You wanted it, and you said enough anyway, and took the weight instead of the rest.\n\nIt's over, then. Really over.\n\nYour name. Known it the whole time. Time you heard it, and this time it's going to stay put.",
    reward: { exp: 0, gold: 15000, item: 6, keys: 8, tickets: 8, glow: 'primordial' },
  },
  // (0.63) After Enough: Mastery. The Choir sings every life the wish kept of you; learn from the others.
  lives: {
    giver: 'wren', level: 100, act3: true, after: 'deep6q', name: 'The Other Lives', goal: { reach: 'deep9' },
    offer: "There's summat you haven't been told, because it made no sense till you came back from the bottom.\n\nThe Choir sings every voice the star ever took. Every one. Yours too. \"All your yous,\" it said to you. Lives before this one, I thought. It's not. It means every shape the wish kept of you. The one with the sword. The one with the bow. The one in the shadows, and the one who calls the fire down.\n\nGo back to the Glass Choir. Don't fight. Just listen.",
    done: "So you heard them. Four of you, and each one learned summat the others never had to.\n\nHere's what it means, as near as an old nurse can follow it: whenever one of you beats one of the old powers at the bottom of the Deep, all of you remember it. Beat the Cinder with a bow, and the one with the sword learns from it too.\n\nOne rule, and it matters: it only counts if you could stand in that fight yourself, with enough Resonance of your own. Being carried by someone stronger teaches you nowt.\n\nThere are others above the mountain: the ones whose wishes were granted completely. Not husks. Summat more. To face them you'll need what every one of you has learned, and a good deal you haven't learned yet. Not today, love. There's a nearer thing wants looking at first.",
    reward: { exp: 0, gold: 20000, keys: 4, tickets: 6 },
  },
  // Caelum (0.64, docs/design/mastery.md): the Granted, above the Starwell. The Sky Road opens on the
  // Waygate when sky1 is taken; the rest are walked to, map by map. Each map asks for Resonance.
  // (2.17.0) Ko Ko, 22 December 2026: "perhaps lacuna can come before caelum and the story can work around it". The
  // sky is the end of the climb now, after Lacuna (it followed The Other Lives, at 181). What Lacuna leaves open (Maelis:
  // behind the wall is "not a god but a question"; Sorrel's page: "who answers it first?") is why you go up: the one at
  // the top has answered everything that ever reached it, and never once said no.
  sky1: {
    giver: 'wren', level: 100, act3: true, after: 'l4_letgo', name: 'The Sky Road', goal: { kill: 1, boss: 'ianitor' },
    offer: "Sit. You've a look about you. She let go, then. Good. Good.\n\nNow tell me the other bit again. Behind the wall, not a god. A question. And your clever friend's page: who answers it first.\n\nThat one's easy, love, and you'll not like it. Look up. No, past the clouds.\n\nLong before Maren, a few folk found the place where all this land's wanting pooled, under the mountain, and they drank from it. They rose. The Granted. They've everything they ever asked for, and it's made them into summat that can't be told no. A queen they couldn't move stood in their way. Tobin saw their guests in white at every council door. They fed the court's wanting till it reached your cradle.\n\nAnd the one at the top of them has answered every asking that ever reached it. Never once said no. If that question of yours gets up there before you do, it'll have its yes.\n\nThe Waygate will take you to the Sky Road. A warning: up there, the Granted can simply decide you stop moving. What stands against them is Resonance: what your Sigils hold, from every old power you've faced at the bottom of the Deep. Without enough of it, their will holds you still.",
    done: "You came back down. Good. The Granted don't do that.\n\nThe road goes on past the door. Old stories say there's a court up there where every question gets answered.",
    reward: { exp: 0, gold: 25000, keys: 4, tickets: 6, dust: 20 },
  },
  sky2: {
    giver: 'wren', level: 100, act3: true, after: 'sky1', name: 'The Court of Answers', goal: { kill: 1, boss: 'arbiter' },
    offer: "Past the Doorkeeper there's a court. Everything anyone ever asked on this mountain was answered there, and the answers were all kept.\n\nIt'll try to answer you too. Don't let it.",
    done: "\"No further questions.\" Long time since anyone said that and meant it.",
    reward: { exp: 0, gold: 30000, keys: 5, tickets: 7, dust: 25 },
  },
  sky3: {
    giver: 'wren', level: 100, act3: true, after: 'sky2', name: 'The Hall of Wants', goal: { kill: 1, boss: 'desiderium' },
    offer: "Past the court there's a hall full of everything anyone ever wanted. And at the end of it, the wanting itself. Never answered, because it was the asking.\n\nYou can't fill it. Nobody can. You can only end it.",
    done: "You look tired. Not in your arms. Somewhere else.\n\nThere's one more. Right at the top of the sky. The one that answered all of them.",
    reward: { exp: 0, gold: 35000, keys: 6, tickets: 8, dust: 30 },
  },
  sky4: {
    giver: 'wren', level: 100, act3: true, after: 'sky3', name: 'Let It Be Done', goal: { kill: 1, boss: 'fiat' },
    offer: "Fiat. \"Let it be done.\" It answered the Queen. It answered the star. It's answered every wish that ever reached it, and never once said no.\n\nYou'll have to say it for it.",
    done: "You told it no.\n\nSo whatever's asking, behind that wall of yours, there's nobody left up there to say yes to it. Only you. And you've had some practice.\n\nWhat happens to a wish nobody grants? Couldn't say. Happen it just stays a wish. Happen that's all it was ever meant to be.",
    reward: { exp: 0, gold: 50000, item: 6, keys: 8, tickets: 10, dust: 40 },
  },
  // (1.7) The way into Chapter 2. (2.17.0) After The Other Lives (it followed the last of the Granted): the Granted are
  // named and put off ("not today"), and the crack on the Verge, open since the Stillness went quiet, is the nearer thing.
  crack: {
    giver: 'wren', level: 100, act3: true, after: 'lives', name: 'The Crack in the Air', goal: { reach: 'glade' },
    offer: "Not the sky. You'd go up there today if nobody stopped you, and they'd hold you still on the first step and that'd be that. It'll keep. They've sat up there longer than there's been a Haven.\n\nThis won't keep. The crack out on the Verge, past your keep. Been humming since the night the Deep went quiet, and this morning it was wide enough to walk through. There's sunlight on the other side, child. Not ours. And a market, by the sound of it.\n\nWhat's through there, nobody can say. It's been waiting for you, though. Everything's always been waiting for you.\n\nGo and look. Then come back and tell me. You always come back.",
    done: "You came back. Course you did.\n\nAnother world. Another town, and folk who took you in without knowing what you are. Tell them thank you, from an old woman who did the same once.\n\nGo on. They'll be wondering where you've got to. The sky can wait till you've your feet under you over there.",
    reward: { exp: 0, gold: 50000, item: 6, keys: 6, tickets: 8, dust: 40 },
  },
  // (0.57.6) A first look at the Deep, in the first life: you cannot touch what lives there, and learn why.
  breath: {
    giver: 'odile', level: 100, after: 'starwell', name: 'The Breath Below', goal: { reach: 'deep6' },
    offer: "Summat changed when the star's light went quiet. There's a crack under the Starwell now, and heat comes up out of it, slow, like breathing. Tobin's notes talk about a breath under the mountain. Always took him to mean the court.\n\nGo down, just far enough to see. Don't try to win owt. The Waygate will take you to the edge of it.",
    done: "Couldn't touch them, could you. Blade went straight through like smoke, and they didn't even turn round.\n\nTobin wrote one line in a margin that never made sense: down there, only what rings along with the place will protect you. Resonance, he called it. Every depth has its Sigil, and every day's work done there makes it ring a bit louder. He left this with the note: the first of them, humming already. Always meant for you, it was.",
    reward: { exp: 0, gold: 4000, keys: 3, tickets: 3, ember: 8 },
  },
  unwish: {
    giver: 'wren', level: 100, after: 'breath', name: 'Unwish', goal: { ending: 1 }, give: { glass: 1 },
    offer: "Kept one of these nineteen years. An Unwishing Glass. Tobin made it from the star's own glass, and it carries one thing down to the well: a wish to have nothing kept. Never had the courage to use it, and it were never mine to use anyway.\n\nIt's yours. Take it down to the well, where the star fell. Press it in and ask for nothing. Or... no. Not telling you what else you could ask for. You'll know.",
    done: "You came back. Never thought you would. So glad you did, love.\n\nSit down. The fire's warm, and for the first time in a long while, it's just a fire.",
    reward: { exp: 0, gold: 5000, keys: 5, tickets: 5 },
  },

  edric: {
    giver: 'bram', level: 45, after: 'knights', name: "Edric's Colours", side: true, goal: { kill: 1, enemy: 'edric', map: 'keep' },
    offer: "Told you a lie. Said don't tell me. Changed my mind.\n\nThere's one knight in the Keep still standing his watch. Blue trim on his shoulder armour. Won't have moved from his post in nineteen years. Edric never could stand being relieved early.\n\nFind him, and bring back his colours. And his sword. Made that sword, I did.",
    done: "That's my work on the hilt. That's his blue.\n\nColours go up by the forge, where he can see the fire. You wear a bit of his blue too. Not on your finger with the rest; somewhere it'll stay put, whatever happens. He'd want someone still standing the watch.\n\nAnd the sword. He'd want it used, not hung on a wall. Hated walls, Edric. Daft, for a gate guard.",
    reward: { exp: 1, gold: 900, scrap: 120, unique: { warrior: 'edric' }, keepsake: 'bluetrim' }, // (0.53) the ring for everyone, in its own slot
  },

  // --- Chapter 2: Lacuna (1.7, docs/design/chapter-2-topdown.md) ---------------------------------------
  // Through the crack on the Verge ((2.17.0) open after the Deep; it was once all four Granted had fallen). ch2: shown as Chapter 2 in the journal.
  l_wake: {
    giver: 'rowan', level: 100, ch2: true, name: 'Waking Up', goal: { kill: 4, enemy: 'ashwolf', map: 'glade' }, twist: {"kind": "leader", "name": "Greymuzzle", "affix": "swift"},
    offer: "Easy. Easy! We're not wolves.\n\nRowan. We're the Iron Hounds. That's Ilse, Juni, and Sorrel. Heard the howling from the road.\n\nThere's grey in their fur. Ash. Wolves don't roll in ash. Help us put them down, if you can stand, and then we'll talk.\n\nWatch the big one with the grey muzzle. He's the one keeping them at it.",
    done: "You can barely hold that weapon up, and you still fight like a veteran. Where'd you learn that?\n\n...You don't know. Your name? No. Where you're from? Ilse, look at their eyes. Like there's fog in them.\n\nAll right. Nobody gets left alone in a glade. Sunmere's east of here. Come on.",
    reward: { exp: 0, gold: 20000, keys: 3, tickets: 4, dust: 15 },
  },
  l_sprout: {
    giver: 'rowan', level: 100, ch2: true, after: 'l_wake', name: 'The Road to Sunmere', goal: { reach: 'sunmere' },
    offer: "Stay close on the road. If anything else comes out of the trees, get behind me.\n\nNo name, no home, no memory of how you got here. That's all right. Out here people will call you \"the stranger\" for a while. No shame in it. Half the Guild started out as somebody's stranger.",
    done: "Sunmere. There's the market, the Guild, and the Guild hall, where travellers can take a room. Your first week's paid for.\n\nWe'll come by in the morning. Till your memory comes back, the Hounds will show you around and get your strength up. And somebody out there must be looking for you. We start asking tomorrow.",
    reward: { exp: 0, gold: 20000, keys: 3, tickets: 4, dust: 15 },
  },
  l_asking: {
    giver: 'ilse', level: 100, ch2: true, after: 'l_sprout', name: 'Someone Must Be Looking', goal: { signs: ['l_roll', 'l_temple', 'l_records', 'l_board'], what: 'Ask at the 4 places' },
    offer: "Rowan's gone to the watch-house. The temple's mine, Juni has the records hall, Sorrel the Guild board. Come along with each of us and read what they've got.\n\nCan't explain your memory. Can't explain why your cuts heal so slow either, or why someone built like you can barely lift a pack. But this much is sure: somebody, somewhere, is sick with missing you.",
    done: "Five days. The watch, the temple, the records hall, the Guild. Nothing. Nobody.\n\n...So here's what we do instead. Rowan drills you every morning till your arms remember what they're for. Whatever he breaks, I patch. Juni shows you every road out of town, and Sorrel asks you questions you can't answer. Sorrel says you're \"interesting\", which from Sorrel is high praise.\n\nWe'll get you back on your feet. The rest will come.",
    reward: { exp: 0, gold: 22000, keys: 3, tickets: 4, dust: 15 },
  },
  l_herbs: {
    giver: 'ilse', level: 100, ch2: true, after: 'l_asking', name: 'Herbs, and What Guards Them', goal: { kill: 6, enemy: 'thornhog', map: 'brightwater' }, twist: {"kind": "many", "n": 2, "k": 3},
    offer: "Part of getting your strength back is using it. So: a job.\n\nThere's yarrow wanted from along the Brightwater road. The thornhogs have taken the hedges again. Clear out six of them and the yarrow's mine. Mind the quills.\n\nThey hide in the hedges in threes. Catch three with one swing, a couple of times, and the rest will think twice.",
    done: "Six, and not a scratch on you. Juni's going to be furious. She always gets quills in her...\n\nNever mind where. Thank you. Rowan wants you in the morning. Early. Sorry in advance.",
    reward: { exp: 0, gold: 24000, keys: 3, tickets: 5, dust: 18, item: 5 },
  },
  l_run: {
    giver: 'rowan', level: 100, ch2: true, after: 'l_herbs', name: "Rowan's Morning Run", goal: { reach: 'cairnfold' },
    offer: "Every morning before the market opens, it's a run to the cairns on the east hills and back. You're coming. No, no breakfast first. Breakfast is the reward.\n\nIf you see the cairn that walks, leave it be. That's a Guild contract, and you're not on the Guild's books. Yet.",
    done: "You beat me there. Don't tell Juni.\n\nThere was ash on the cairns. Same as on the wolves. Don't like it.\n\nGo and see Sorrel. He wants you at the glade.",
    reward: { exp: 0, gold: 24000, keys: 3, tickets: 5, dust: 18 },
  },
  l_lesson: {
    giver: 'sorrel', level: 100, ch2: true, after: 'l_run', name: "Sorrel's Lesson", goal: { sign: 'l_tear' },
    offer: "A lesson. Magic here in Lacuna is simple. Everyone's born with an element and a strength, and the Guild's Telling Glass reads both. After that you can sharpen your technique, but nobody gets stronger. Nobody. That's the sand's one rule.\n\nNow, the tear in the glade where we found you. Go and look at it. Properly. Then come back and say what you feel. A week of study, and it's given me nothing. Suspect it won't give you nothing.",
    done: "You knew it. Not remembered it. Knew it. Like hearing your own tongue in a foreign market.\n\nThat tear isn't natural, and you came out of it. And your strength: Ilse says you've the frame of a soldier and the grip of someone just out of a sickbed. Theory: the tear kept something of yours. It's still on the other side.\n\nTomorrow the Guild reads you at the Telling Glass. Rowan says it's routine. Rowan's lying, but nicely.",
    reward: { exp: 0, gold: 24000, keys: 3, tickets: 5, dust: 18 },
  },
  l_telling: {
    giver: 'corve', level: 100, ch2: true, after: 'l_lesson', name: 'The Telling Glass', goal: { sign: 'l_glass' },
    offer: "Hands on the glass. Both of them. Don't push. It's not a door.\n\nThe sand takes a colour for your element and rises to show your strength. Three is a farmhand. Nine is a court mage. Whatever it says, it says for life: where you may work, what you may be paid, who will have you at their table. That's the law in Solenne. Most people find it a comfort. Nobody has to wonder what they are.",
    done: "Three. And the sand didn't take a colour. Twenty years reading this glass, and the sand has always picked something.\n\n(Behind you, Linnet starts to laugh. Then the glass rings, and she stops.)\n\n...It turned to look at you. Every grain. And then it made a shape nobody in this room is going to say out loud, and it broke.\n\nDo you understand what this glass is? Every law in Solenne that says who a person may be stands on it never being wrong. It read my grandmother. It read the Queen. If it broke on you, then either it has been wrong about all of us for four hundred years, or you are something it has no sand for. There are people in this city who would kill to prove the first, and people who would kill to hide the second.\n\nSo. 'Three' goes in the book. The Guild hears the glass was old and the frost got into it. And then the page gets lost somewhere sensible, because there are also people who collect pages like that.\n\nGo on. Walk out like a farmhand. And don't put your hands on anything else.",
    reward: { exp: 0, gold: 26000, keys: 4, tickets: 5, dust: 20, item: 5 },
  },
  l_vesper: {
    giver: 'rowan', level: 100, ch2: true, after: 'l_telling', name: 'When It Counts', goal: { kill: 1, boss: 'vesper' },
    offer: "A year. Can you believe it? Stronger than the day we found you, even if you're nowhere near what you look like you should be. Still no name, but you've got a reputation now, and that's a start.\n\nThe ashen wolves are back at the glade, worse than before, and Sorrel says the tear's been humming. We go together, all four of us and you, like the first day.\n\n(The Waygate will take you to the Tear.)",
    done: "That was an army. Hundreds of them, standing in rows, waiting for a door. And something behind them there's no word for.\n\nVesper wasn't their general. He was the one they sent ahead to hold the door open.\n\nAnd you. Whatever came back into you through that tear, it wasn't a three. ...We're going to need it. Go and eat something. Ilse's orders.",
    reward: { exp: 0, gold: 40000, keys: 6, tickets: 8, dust: 30, item: 6 },
  },
  l_cairn: {
    giver: 'corve', level: 100, ch2: true, after: 'l_vesper', name: 'Word Gets Around: The Walking Cairn', goal: { kill: 1, boss: 'cairnlord' },
    offer: "The Guild has your name on its books now. Earned by deeds, not by the glass. Wrote it in myself.\n\nThree contracts within a day's walk of Sunmere. First: the cairn on Cairnfold that walks. It's stopped staring at the town. It's started walking towards it.",
    done: "Ash packed into the gaps between its stones, like mortar. Somebody built that thing.\n\nThe second contract's on the Brightwater road. The thornhogs out there have gone strange.",
    reward: { exp: 0, gold: 32000, keys: 5, tickets: 6, dust: 25, item: 6 },
  },
  l_hogs: {
    giver: 'corve', level: 100, ch2: true, after: 'l_cairn', name: 'Word Gets Around: Brightwater', goal: { kill: 8, enemy: 'thornhog', map: 'brightwater' }, twist: {"kind": "thief", "name": "The Belled Hog"},
    offer: "Brightwater's farmers say the thornhogs have stopped running from their dogs. Put down eight of them. And look at their eyes while you're at it.\n\nOne's wearing a dog's bell. Took the collar off a farm dog, and the dog's dinner with it. When it bolts, run it down.",
    done: "Grey. Of course they were.\n\nThe third contract is the wolves on the east road. Juni's asked to go with you. She was told it was your contract. She said that's exactly why.",
    reward: { exp: 0, gold: 32000, keys: 5, tickets: 6, dust: 25 },
  },
  l_east: {
    giver: 'juni', level: 100, ch2: true, after: 'l_hogs', name: 'Word Gets Around: The East Road', goal: { kill: 8, enemy: 'ashwolf' }, twist: {"kind": "streak", "k": 4, "gap": 6},
    offer: "Corve gave me the map. I'm coming. Don't argue.\n\nKeep thinking: what if we'd gone back to the glade a week sooner? What if somebody had noticed the ash on that first wolf?\n\n...Anyway. Eight ashen wolves, wherever they turn up. Let's go.\n\nAnd Sorrel bet me you can't put four down in a row before the pack scatters. Prove her wrong. For me.",
    done: "Every single one full of ash. Sorrel drew a line from the glade to the cairns to Brightwater to the east road, and it makes a ring. Right round Sunmere.\n\nAnd there's a woman in a grey coat who's been watching you from the plaza all week. Left this on our step. It's addressed to you. Signed T.",
    reward: { exp: 0, gold: 34000, keys: 5, tickets: 7, dust: 25 },
  },
  l_letter: {
    giver: 'thessaly', level: 100, ch2: true, after: 'l_east', name: 'An Invitation', goal: { kill: 1, boss: 'circlekeeper' },
    offer: "Sit. Not there. There, with the lamp behind you.\n\nThessaly, of the Ninth Hand: the part of the Crown's service that isn't written down anywhere. What little we know, you'll hear, and most of it is guesswork.\n\nVesper was probably a high officer of the Unbound. The Unbound want to call something into this world: something old, that turns anyone who drinks from it into more than a person. The ash is how they're practising. There's a circle at the north watchtower, with wards around it and someone guarding them.\n\nBreak those wards, and we'll see what looks back. You're allowed to say no.",
    done: "Something vast looked at you. And something in you slammed the door on it. It was felt from the bottom of the ridge.\n\nIt was a test. Sorry, and also not. The Ninth Hand would like to have you, and the Hounds with you. Rowan's already said yes for you, Juni's already said no for him, and Sorrel wants to know if there's a library.\n\nWhat you are, nobody knows. What you did for those four, everybody does. That's enough for now.\n\n(End of Chapter 2, Act I.)",
    reward: { exp: 0, gold: 60000, keys: 8, tickets: 10, dust: 40, item: 6 },
  },

  // Chapter 2's side stories (1.7) and the Guild's repeatable contract
  l_lost: {
    giver: 'benno', level: 100, side: true, after: 'l_asking', name: 'Tam and Elsie', goal: { find: ['tam', 'elsie'], what: 'of the missing children found' },
    offer: "Two names still on the roll. Tam Abbot, nine, fair hair, a yellow coat. Elsie Crane, six, walks with a limp. Nobody's searched past the town fields. Nobody's had the time.\n\nYou do, and you've picked up the Hounds' knack for finding people. Tam's da says he wouldn't stop talking about the cairns on the east hills. Elsie loved the river. Bring them home, if they're out there.",
    done: "Both of them. Both! Tam was hiding from the walking cairn in a shepherd's hut, eating somebody else's cheese. Elsie followed a grey river all the way to the bend and couldn't find her way back.\n\nTwo names crossed off the roll today. Know how long it's been since one came off?\n\nThere's no roll with your name on it, true. But four Hounds looked for yours as hard as anyone could.",
    reward: { exp: 0, gold: 30000, keys: 4, tickets: 6, dust: 25, item: 6 },
  },
  l_sash: {
    giver: 'dace', level: 100, side: true, after: 'l_telling', name: 'The Silver Sash', goal: { kill: 15, map: 'cairnfold' }, twist: {"kind": "streak", "k": 6, "gap": 6},
    offer: "Linnet's bet me a week's pay that a three can't clear the hills like the Sash can. Took the bet. On you. Without asking. Sorry.\n\nFifteen of whatever's out on Cairnfold. Make me rich.\n\nAnd it's a race. Six in a row, no stopping for breath, or Linnet says it doesn't count.",
    done: "Fifteen! Linnet's pretending she can't hear me. LINNET.\n\n...She says it doesn't count because the hills were easy this week. Here, half the winnings. The other half's for my dignity.",
    reward: { exp: 0, gold: 28000, keys: 3, tickets: 5, dust: 20 },
  },
  l_notebook: {
    giver: 'sorrel', level: 100, side: true, after: 'l_lesson', name: "Sorrel's Notebook", goal: { signs: ['l_n1', 'l_n2', 'l_n3', 'l_n4'], what: 'Look at the 4 strange things' },
    offer: "A theory, and no evidence. Four things reported that don't fit. Grey sand at the Brightwater bend that won't wash white. A thread caught on a thorn on Cairnfold, white and gold, like the scrap of cloth you woke up with. A mark burned into the watchtower stairs. And a spot in the glade the shepherds call \"where the birds won't sing\".\n\nGo and look at them. Don't write anything down. There will be questions.",
    done: "Black sand that stands up on its own. Thread from the same cloth you woke up beside. The Unbound's mark, carved over a crown. And a place in the glade where nothing sings, exactly where you were found.\n\nHere's the theory. The tear isn't a door. It's a wound, and a wound has to be on somebody. It's on you.\n\nStill thinking. Tell me if anything hurts.",
    reward: { exp: 0, gold: 30000, keys: 4, tickets: 6, dust: 25, item: 6 },
  },
  l_flowers: {
    giver: 'juni', level: 100, side: true, after: 'l_vesper', name: 'Six Steps', goal: { sign: 'l_fell' },
    offer: "Can't stop thinking about them. The ones behind the tear. Standing in rows, waiting.\n\nThere's a burnt line in the glade where it opened. Want to look at it properly, in daylight. Not alone, though. Will you go first?",
    done: "Bootprints. Coming out. ...So they can cross. They just haven't, yet.\n\nThanks for going first. Really.",
    reward: { exp: 0, gold: 24000, keys: 3, tickets: 4, dust: 20 },
  },
  l_hesta: {
    giver: 'ilse', level: 100, side: true, after: 'l_vesper', name: 'Dear Hesta', goal: { find: ['hesta'], what: 'letter delivered' },
    offer: "You can write, can't you? Properly. Letters the right way round.\n\nMy sister Hesta lives out at Brightwater, by the lake. After what we saw at the glade, she belongs in town, behind walls. She won't come because I ask. She might come because a stranger walked all that way to ask for me.\n\nI'll say it, you write it. These hands still shake a bit.",
    done: "She's coming? ...She's coming. Good.\n\n(You give her the doll.)\n\nOh, look at these stitches. They're awful. Look, they get better.\n\nThank you. Go on. Need a minute.",
    reward: { exp: 0, gold: 26000, keys: 3, tickets: 5, dust: 20 },
  },
  l_unwritten: {
    giver: 'thessaly', level: 100, side: true, after: 'l_letter', name: 'The First Unwritten Contract', goal: { sign: 'l_carved' },
    offer: "Your first unwritten contract. We never write anything down, so listen carefully.\n\nThere's an old cairn on Cairnfold. Shepherds have been finding their way by it for three hundred years. Last week someone carved into it. The Unbound mark their roads, and that looks like one of their marks. The stones up there have been restless ever since.\n\nPut your hand on the carving and say what you feel. That's all.\n\nWhy you? Because when you touched the Telling Glass, the sand stood up. Worth knowing what one of their marks does when you touch it.",
    done: "Well?\n\n(A keep of white stone, you tell her. People you think you used to know.)\n\n...There's no keep of white stone anywhere in Lacuna. Every map the Crown owns has crossed this desk.\n\nAnd the mark broke when you touched it. That's twice now: the Glass, and this.\n\nHere. Every hand of the Ninth carries one of these. Don't show anyone. It doesn't exist.",
    reward: { exp: 0, gold: 36000, keys: 5, tickets: 7, dust: 30, item: 6 },
  },
  // (1.8) Beyond: Thessaly's unwritten contracts, for levels 150, 175 and 200
  l_beyond1: {
    giver: 'thessaly', level: 100, side: true, after: 'l_letter', beyond: 50, name: 'Unwritten: The Ash Mother', goal: { kill: 1, boss: 'ashmother' },
    offer: "You're not what you were when the Hounds found you. Not even what you were before. Good. There's a use for that.\n\nEvery grey wolf had a mother. She's in a burnt hollow east of the woods, and she hasn't stopped having pups. Juni found the den. Juni would like to come along. The answer's no, and for once, Rowan agrees.\n\n(The Waygate will take you to the Ash Den.)",
    done: "The wolves on the east road lay down this morning and didn't get up. No more grey ones, by the look of it. Not from her.\n\nJuni wants to know if you brought her a tooth. Did you bring her a tooth? ...Of course you did.",
    reward: { exp: 0, gold: 120000, keys: 10, tickets: 12, dust: 60, item: 6 },
  },
  l_beyond2: {
    giver: 'thessaly', level: 100, side: true, after: 'l_beyond1', beyond: 75, name: 'Unwritten: Marshal Ondra', goal: { kill: 1, boss: 'ondra' },
    offer: "Vesper had a teacher. Marshal Ondra, who taught him everything except how to lose. She runs the Unbound's camp on the north ridge, and she's been asking about whoever beat her student.\n\nShe won't be caught off guard the way he was. So don't give her the chance to do anything at all.\n\n(The Waygate will take you to the Ash Court.)",
    done: "The camp's ash and the wards are down. The Crown will say the Ninth Hand did it. The Ninth Hand doesn't exist, so that's fine.\n\nSorrel's been up all night with her papers. One word keeps coming up, he says: \"door\". He says it with the face he makes when he's right and wishes he wasn't.",
    reward: { exp: 0, gold: 160000, keys: 12, tickets: 14, dust: 80, item: 6 },
  },
  l_beyond3: {
    giver: 'thessaly', level: 100, side: true, after: 'l_beyond2', beyond: 100, name: 'Unwritten: What Looks Back', goal: { kill: 1, boss: 'lookback' },
    offer: "You shut a door on something once, at the watchtower. Ondra's papers say it's been leaning on the other side ever since, and that the wards were never meant to hold it back. Only to slow it down.\n\nNo softening this one. Go through the Circle, and make it stop looking.\n\n(The Waygate will take you to the Broken Circle.)",
    done: "It's quiet. Sorrel says the air over the ridge has gone completely ordinary, which he finds very disappointing, and also wonderful.\n\nYou've gone past everything you ever were. The Hounds are buying dinner tonight, and they'd like you there. So would the Ninth Hand, as it happens. Don't tell anyone.",
    reward: { exp: 0, gold: 240000, keys: 16, tickets: 20, dust: 120, item: 6 },
  },
  l_contract: {
    giver: 'corve', level: 100, side: true, repeat: true, after: 'l_east', name: 'A Guild Contract', goal: { kill: 12, enemy: 'ashwolf' }, twist: {"kind": "leader", "name": "Cinderhide", "affix": "volatile"},
    offer: "There's always ash somewhere these days. The board pays for every grey wolf brought down. Twelve of them, and you'll have the Guild's thanks, which this week is mostly Wishdust.\n\nThere's a bounty on the one leading them, too. Cinderhide, the hunters call it. It goes up like a coal heap when it falls. Step back.",
    done: "Paid in full. Come back when the board fills up again. It always does, like sand in a boot.",
    reward: { exp: 0, gold: 15000, keys: 2, tickets: 3, dust: 20 },
  },

  // --- Bram the smith ---------------------------------------------------------
  // (2.42.0) Neve's
  nv_lamps: {
    giver: 'neve', level: 8, side: true, name: 'Four Lamps on the Low Road', goal: { kill: 8, enemy: 'grunt', map: 'greenwood' }, twist: {"kind": "thief", "name": "The Lamp-Taker"},
    offer: "You're going out the gate? Good. I can't, past the second milestone. The sun's on it all day.\n\nThere were four lamps along the low road. Now there's none. One of the husks lifts them off the hook and walks away with them. Put down eight or so out there and it'll come by with its arms full.",
    done: "That's my lamp. Glass is cracked, but it'll do.\n\nWas it only carrying the lamp? Nothing else? ...Huh. I thought it was being a nuisance. I'll hang this one lower, so it can reach.",
    reward: { exp: 0.8, gold: 80, item: 2 },
  },
  nv_coat: {
    giver: 'neve', level: 42, after: 'nv_lamps', side: true, name: "Ingrid's Coat", goal: { reach: 'hearthstead' },
    offer: "This coat's not mine. It's Ingrid's, from Hearthstead, over the pass.\n\nI was a snow rabbit. By the gate, about so high. Somebody had given me two coals and half a turnip. Ingrid was loading a cart, and she got hot, and she put her coat on me and drove off without it. I was in it eleven winters before I stood up.\n\nYou're going that way. Tell her it's been looked after.",
    done: "What did she say?\n\n\"Keep it, guest.\" Just that? Did you tell her about the rabbit? You did. And she just said keep it.\n\n...I'll do the top button up, then. I never liked to, when it was only borrowed.",
    reward: { exp: 0.5, gold: 180, scrap: 25, item: 3 },
  },
  nv_rabbits: {
    giver: 'neve', level: 90, after: 'nv_coat', side: true, name: 'Not One of Mine', goal: { signs: ['nr1', 'nr2', 'nr3', 'nr4', 'nr5', 'nr6', 'nr7'], what: 'Find the 7 snow rabbits' },
    offer: "Did you build a rabbit? At Thistledown, in the long grass? No. Nor did I.\n\nA pedlar told me about it. Then another one told me there's a rabbit at Cinder Hollow, sat in the ashes. It doesn't snow at Cinder Hollow. I went hot all over, and I don't do that.\n\nSeven, they reckon, one in every country from here to the Starfall. Would you go and look? Look at the ears for me. I want to know how whoever it is does the ears.",
    done: "The merchant? Him with the cart? He sold me this lantern! He never said a word!\n\nHe was there, you know. When I was built. His cart was stuck behind Ingrid's in the gate, and he'd to sit and look at me till somebody found a longer rope. An hour, he told me once. He said I'd a good face.\n\nSeven of them. In a bucket. ...The ears are awful, though, aren't they? I'll have to show him ears.",
    reward: { exp: 0.6, gold: 1500, dust: 8, keys: 1 },
  },
  nv_thaw: {
    giver: 'neve', level: 100, after: 'unwish', side: true, name: 'A Bucket of Snow', goal: { reach: 'longnight' },
    offer: "Look at my hand. No, the wet's coming off me.\n\nIt started the night you took Wren's glass up to the well. Odile's had a look. She says a snow rabbit's meant to be gone by March, and I'd have been gone nineteen Marches back, only nothing was going, then. She gave me a biscuit.\n\nThey've a fire at Hearthstead that nobody wished for. Somebody gets up and sees to it. So I want seeing to. Snow, that's all, and not Haven's, it's half mud. There's a valley north of the pass that's never had a morning. Fetch us some of that?",
    done: "Oh, that's cold. That's properly cold. Put it here. And here.\n\nThere's a list on the well now, whose turn it is. Tomas is next. Pip's put his name down twice. Bram says he goes up that way anyway, and he doesn't.\n\nYou're at the top. I wrote it in ink before you'd said yes.",
    reward: { exp: 0.4, gold: 3000, dust: 10, keys: 2, tickets: 2 },
  },
  spit: {
    giver: 'bram', level: 10, name: 'Scrap for the Forge', goal: { kill: 6, enemy: 'spitter' }, twist: {"kind": "thief", "name": "The Wire-Gut"},
    offer: "Spitters have good wire in them. Don't ask why. Bring down six and every bow in Haven gets re-strung.\n\nOne of them got in my wire store and swallowed a whole coil. You'll know it: it rattles. It'll run, an' all.",
    done: "That'll do. Funny thing: this wire's the Queen's make. Fence wire from the royal orchards. Orchard hands, they were, once.",
    reward: { exp: 0.7, gold: 70, scrap: 14, item: 2, slot: 'weapon' },
  },
  imps: {
    giver: 'bram', level: 22, name: 'Cinders', goal: { kill: 9, enemy: 'imp' }, twist: {"kind": "riposte", "n": 3}, // (1.92) was: three caught by one skill, three times. The Ridge holds three imps at a time, far apart: none of the four test heroes could do it in eight minutes of trying
    offer: "The little burning ones up on the Ridge. Nine of them. Folk say they're what's left of the charcoal-burners' bairns. Put them out, I say.\n\nTurn their blows and answer straight away. Three finished with the riposte, quick as snuffing candles.",
    done: "Should be quiet up there an hour or so, then. Take this. Made it the night my brother didn't come down.",
    reward: { exp: 0.8, gold: 110, scrap: 20, item: 2, slot: 'helm' },
  },
  knights: {
    giver: 'bram', level: 32, name: "My Brother's Colours", goal: { kill: 7, enemy: 'knight' }, twist: {"kind": "riposte", "n": 3},
    offer: "My brother Edric stayed behind the Keep's gate with the Captain. Blue trim on his shoulder armour; right proud of it, he were. If you see blue trim... no. Don't tell me. Just put seven of the Keep's knights down so they can rest a minute.\n\nThey swing the way they were drilled, so you'll see it coming. Turn the blow and answer it. Three of them, finished like that. It's how they'd want to go.",
    done: "Seven. Was one of them... no. Said don't tell me. Here. Kept the forge lit like he asked. Ought to be for summat.",
    reward: { exp: 1, gold: 180, scrap: 30, item: 3, slot: 'chest' },
  },
  stone: {
    giver: 'bram', level: 52, name: 'Stone Breaker', goal: { kill: 5, enemy: 'golem' }, twist: {"kind": "leader", "name": "The Foreman", "affix": "shielded"},
    offer: "Those walking statues in the Dunes are the city's own stonework. Asterfell's trying to stand back up. Bring down five, and bring back whatever their hammers are made of.\n\nOne's got a mason's mark on its chest and orders the rest about. The Foreman. It's shielded: turn one of its blows and the shield goes.",
    done: "Good stone. Built that city to last. Nobody meant it to last like this.",
    reward: { exp: 1, gold: 260, scrap: 45, item: 3, slot: 'weapon' },
  },
  // (1.28) the anvil waits for level 100: before that there is plenty to learn without it
  // (2.4) The anvil opens at level 10 now (Ko Ko: blacksmithing as Star Force, with a quest that walks you through it:
  // ui/tutorials.js anvil). It was the level 100 door to the anvil.
  // (2.6.2) Ko Ko: "please make sure the expedition has a proper tutorial just like fishing": its own quest at level 100,
  // and the guide through its window (ui/tutorials.js 'expedition', started by taking this)
  // (2.53.0) the Wishkeep, from level 35: go and see it (ui/tutorials.js 'keep' walks you round)
  keepfire: {
    giver: 'wren', level: 35, minLevel: 35, name: 'A Fire on the Hill', goal: { reach: 'wishkeep' },
    offer: "There's a light on the hill road. It's been there three nights now, and it isn't one of ours.\n\nThe carter says it's people. A teller, a lampwright, that lad who used to stand the east gate. They've nowhere to be, and they've picked an old ruin to not be anywhere in. He says they were asking after you.\n\nThe Waygate reaches it. Go and see what they want, would you? It costs nothing to look.",
    done: "So that's what the light was. Well. Good. A place wants people in it.\n\nYou needn't live there. Look in when you're passing. They'll get on with things whether you're watching or not, and I dare say they'll have something put by for you.",
    reward: { exp: 0.5, gold: 400 },
  },
  expedition: {
    giver: 'wren', level: 100, name: 'Out on Expedition', goal: { expedition: 1 },
    offer: "You've grown past what Haven can teach you. So have the others who came up the road with you, if you've kept them at it.\n\nThere's a camp past the last waystone where heroes like you go out together without anyone needing to lead them. What they bring back fills a chest. Open the Expedition, see what's waiting, and collect it. Then come and tell me.",
    done: "There. Seals, and the camp will keep filling that chest whether you're there or not. Spend them well. Experience, materials, supplies for Bram's anvil.\n\nAnd the more of you there are out there, and the stronger, the faster it fills.",
    reward: { exp: 0.4, gold: 400 },
  },
  anvil: {
    giver: 'bram', level: 10, minLevel: 10, name: 'The Anvil', goal: { upgrade: 1 }, give: { scrap: 30, gold: 100 },
    offer: "That blade's seen some road already. Bring it here: a pass on the anvil and it'll bite deeper.\n\nHere, a bit of scrap and coin to start you off. Find your weapon below and press Upgrade.",
    done: "Feel that? Every pass stays with the piece. Cheap work on gear like that; dearer the better the steel gets.\n\nAnd every piece has its limit. You'll know it when the anvil won't take more. Scrap what you won't wear, and bring me the rest.",
    reward: { exp: 0.6, gold: 80, scrap: 40 },
  },
  // (2.4) The roads' own quests (their people above). One-time, each worth about half a level at its own level; the
  // second (or first) of each person's gives a piece of the road's gear. Kills before taking one count, as ever.
  angler: {
    giver: 'gw_hobb', level: 6, name: 'A Line in the Water', goal: { fish: 1 }, give: { angler: true }, tutor: true, // (2.4.2) its guide guards you (world.js tutorGuard)
    offer: "Ever fished? No shame in it if not. Everyone starts somewhere, and most start by falling in.\n\nHere: a spare line. Cast it in the pool up the road, wait for the float to dip, and bring it in at the right moment. Catch me one, any one, and the line's yours.",
    done: "There it is! Look at that. Not the biggest I've seen, but it's the first, and the first is the one you remember.\n\nKeep the line. There's pools all over, and every one has something different in it.",
    reward: { exp: 0.9, gold: 90 },
  },
  angler2: {
    giver: 'gw_hobb', level: 12, after: 'angler', name: 'Three for the Pot', goal: { fish: 3 },
    offer: "My sister's coming up from the valley, and she'll expect supper. Three fish, any pools you like. Bring them and you'll eat with us. Or take the coin, if you're in a hurry.",
    done: "Three! That's supper sorted, and some over. Here, take this. She'll never know I didn't catch them myself. Don't you tell her.",
    reward: { exp: 1.0, gold: 160, item: 2, slot: 'boots' },
  },
  th_hives: {
    giver: 'th_wenna', level: 6, name: 'Spit on the Hives', goal: { kill: 10, enemy: 'spitter', map: 'thistledown' }, twist: {"kind": "parry", "n": 3},
    offer: "The spitters. They sit on the hive-lids and spit, and the bees go mad, and I go madder. Ten of them gone and the east hives might settle.\n\nDon't stand downwind when one goes off. Trust me.\n\nThey lunge before they spit. Turn three of those aside and they lose heart.",
    done: "Listen. Hear that? That's a hive that's stopped being angry. Thank you. Truly.",
    reward: { exp: 1.0, gold: 70 },
  },
  th_comb: {
    giver: 'th_wenna', level: 8, after: 'th_hives', name: 'Stolen Comb', goal: { gather: 6, item: 'Honeycomb', enemy: 'stalker', map: 'thistledown', chance: 0.5 },
    offer: "Now the stalkers have found the comb. They tear the frames out and run off chewing. Some of them haven't finished chewing.\n\nGet me back six good pieces of comb. I'll know if they've been licked.",
    done: "Six! A bit of fluff on that one, but I'll wash it. Here: my mother's boots. She'd want them walking, not sitting in a chest.",
    reward: { exp: 1.0, gold: 60, item: 2, slot: 'boots' },
  },
  th_wrecker: {
    giver: 'th_wenna', level: 11, after: 'th_comb', name: 'The Hive-Wrecker', goal: { kill: 12, enemy: 'grunt', map: 'thistledown' }, twist: {"kind": "leader", "name": "The Hive-Wrecker", "affix": "shielded"},
    offer: "There's one big lump of a thing that knocks the hives over just to see them fall. Twelve of its sort, and it among them, and the meadow's mine again.",
    done: "It's gone? You're sure? I'll sleep tonight. First time in a fortnight. Take a jar, and the coin. Mind, the jar's for eating, not for selling.",
    reward: { exp: 1.2, gold: 120 },
  },
  fn_reeds: {
    giver: 'fn_mabry', level: 11, name: 'Cutting Season', goal: { kill: 12, enemy: 'spitter', map: 'fen' }, twist: {"kind": "parry", "n": 3},
    offer: "Can't cut reeds with spitters in them. Well, you can, but you'll smell of it for a week. Twelve out of the beds near the path, and I'll get my bundles in.\n\nMind, they come at you sudden. Catch three of their blows on your guard and they'll think twice.",
    done: "That's a clear bed if ever I saw one. Here, for your trouble. And if you ever need a roof thatched, you know who to ask.",
    reward: { exp: 1.0, gold: 90 },
  },
  // (2.47.0) The quest that shows what some monsters leave behind (sim/lastbreath.js; its lesson is ui/tutorials.js `lastbreath`)
  fn_burst: {
    giver: 'fn_mabry', level: 12, after: 'fn_reeds', name: 'Stood Too Close', goal: { kill: 8, enemy: 'spitter', map: 'fen' }, twist: { kind: 'breath', n: 3 },
    offer: "You'll have noticed they go off. Spitters. Full of it to the neck, and when one drops, the lot comes out.\n\nI lost a good rake that way. But so did the spitter next to it. Lose, I mean. Hit one where they're bunched and stand back. Eight of them, and let three be the neighbours' doing.",
    done: "I heard that from here. The ducks heard it.\n\nThere's others do the same, up the road. Not all of it's muck. Here, for the bed you cleared.",
    reward: { exp: 1.0, gold: 95 },
  },
  fn_bundles: {
    giver: 'fn_mabry', level: 13, after: 'fn_reeds', name: 'Lost Bundles', goal: { gather: 6, item: 'Reed bundle', enemy: 'grunt', map: 'fen', chance: 0.5 },
    offer: "The big slow ones walked off with my bundles. Don't ask me what they want with reeds. Six bundles back, and I'll have the roof done before the rain.",
    done: "Bit trampled, but they'll do. Here: I had a helm off a traveller who couldn't pay for his supper. Fits you better than it fits my shelf.",
    reward: { exp: 1.1, gold: 80, item: 2, slot: 'helm' },
  },
  rd_tongs: {
    giver: 'rd_corwin', level: 20, name: "Da's Tongs", goal: { gather: 5, item: 'Kiln tongs', enemy: 'imp', map: 'ridge', chance: 0.45 },
    offer: "The little burning ones carry off anything metal. Da's tongs, his rakes, the lot. I can't work a kiln with my hands.\n\nFive pairs of tongs. They're Da's: his mark's on the handle.",
    done: "That's his mark, all right. He'll want to hear about this. He'll want to hear I didn't do it myself, too, but I'm not telling him that.",
    reward: { exp: 1.0, gold: 160 },
  },
  rd_brutes: {
    giver: 'rd_corwin', level: 22, after: 'rd_tongs', name: 'Heavy Feet', goal: { kill: 10, enemy: 'brute', map: 'ridge' }, twist: {"kind": "parry", "n": 4},
    offer: "Something heavy walks over the kiln mounds at night and caves them in. A mound takes a week to build. Ten of the big ones off the ridge and the mounds might stand.\n\nDa says never trade blows with one. Turn four aside and they tire.",
    done: "Mounds are standing. First time this month. Take this: Da kept it for 'whoever earns it', and I reckon that's you.",
    reward: { exp: 1.1, gold: 140, item: 3, slot: 'chest' },
  },
  rd_cur: {
    giver: 'rd_corwin', level: 25, after: 'rd_brutes', name: 'The Cinder-Cur', goal: { kill: 14, enemy: 'stalker', map: 'ridge' }, twist: {"kind": "leader", "name": "The Cinder-Cur", "affix": "swift"},
    offer: "There's one stalker that follows me home every night. Fast, and burnt black. Da says it's been on this ridge longer than he has. Put down fourteen of the stalkers and the Cinder-Cur too. I'd like to stop looking over my shoulder.",
    done: "It's done? ...Thank you. I'll tell Da. He'll laugh, and then he'll cough, and then he'll laugh again.",
    reward: { exp: 1.2, gold: 200 },
  },
  ch_bells: {
    giver: 'ch_hale', level: 26, name: 'The Shrine Bells', goal: { gather: 6, item: 'Shrine bell', enemy: 'imp', map: 'cinderhollow', chance: 0.45 },
    offer: "The shrine had six bells, and the little fire-things took every one. They like the sound, I think. So do I.\n\nBring them back and they'll ring again, and anyone passing will know someone is keeping this place.",
    done: "Listen to that. All six. Thank you, traveller. Wear this: it was given to the shrine, and the shrine gives it on.",
    reward: { exp: 1.0, gold: 150, item: 3, slot: 'ring' },
  },
  ch_knights: {
    giver: 'ch_hale', level: 28, after: 'ch_bells', name: 'Armour on the Path', goal: { kill: 10, enemy: 'knight', map: 'cinderhollow' }, twist: {"kind": "parry", "n": 4},
    offer: "Old armour walks the path through the hollow, as if it still has somewhere to be. It knocks down every wall I raise.\n\nTen of them laid to rest, and I'll have the shrine's walls up before the snow.\n\nThey strike as if on parade, always the same. Meet four of those strikes squarely, and they falter.",
    done: "The walls are rising. Peace on your road, and on theirs.",
    reward: { exp: 1.2, gold: 180 },
  },
  og_wolves: {
    giver: 'og_fennick', level: 33, name: 'Wolves on the Marks', goal: { kill: 12, enemy: 'wolf', map: 'oldgrowth' }, twist: {"kind": "parry", "n": 4},
    offer: "Wolves have taken to the marked trails. I can't walk my marks with a pack at my heels. Twelve of them gone and I'll finish the eastern stand.\n\nThey test you first. Turn four of their snaps aside and the rest keep their distance.",
    done: "Eastern stand's marked. That's two hundred trees that'll stand another fifty years. Not bad for a morning's work. Yours and mine.",
    reward: { exp: 1.0, gold: 200 },
  },
  og_axes: {
    giver: 'og_fennick', level: 35, after: 'og_wolves', name: 'Marking-Axes', goal: { gather: 6, item: 'Marking-axe', enemy: 'brute', map: 'oldgrowth', chance: 0.45 },
    offer: "My marking-axes went missing from the store, and I've seen the brutes carrying them like clubs. Six back, and I can send the apprentices out again.",
    done: "Blunt as spoons, every one. I'll grind them. Here: these were my father's, and he walked every trail in this wood in them.",
    reward: { exp: 1.1, gold: 180, item: 3, slot: 'boots' },
  },
  og_greyjaw: {
    giver: 'og_fennick', level: 38, after: 'og_axes', name: 'Old Greyjaw', goal: { kill: 10, enemy: 'wolf', map: 'oldgrowth' }, twist: {"kind": "leader", "name": "Old Greyjaw", "affix": "vampiric"},
    offer: "There's one wolf grey to the muzzle who leads the rest. I've seen it watching me mark. It knows the trails better than I do. Ten of the pack, and it.",
    done: "Old Greyjaw. I'd half a mind to leave it be. But the wood's quiet now, and I'll take quiet.",
    reward: { exp: 1.3, gold: 260 },
  },
  fr_shamans: {
    giver: 'fr_tamsin', level: 41, name: 'Clearing the Path', goal: { kill: 12, enemy: 'shaman', map: 'frost' }, twist: {"kind": "parry", "n": 4},
    offer: "The shamans up the pass call down the snow on anyone climbing. Charming. Twelve of them quiet, and I'll get my party down before the next fall.\n\nThey swing their staves when you close in. Turn four of those aside; the cold does the rest.",
    done: "Path's clear. I'll have them down by dark. They'll want to thank you, but they'll mostly want soup.",
    reward: { exp: 1.0, gold: 260 },
  },
  fr_ropes: {
    giver: 'fr_tamsin', level: 43, after: 'fr_shamans', name: 'Good Rope', goal: { gather: 6, item: 'Climbing rope', enemy: 'brute', map: 'frost', chance: 0.45 },
    offer: "The brutes broke into the rope store at the halfway hut. I need six good coils for the last stretch. They'll be dragging them about somewhere.",
    done: "Frayed, but sound. A guide knows the difference. This is for you: it's kept me warm on worse days than this.",
    reward: { exp: 1.1, gold: 240, item: 3, slot: 'chest' },
  },
  fr_wolves: {
    giver: 'fr_tamsin', level: 46, after: 'fr_ropes', name: 'Down Safe', goal: { kill: 14, enemy: 'wolf', map: 'frost' }, twist: {"kind": "leader", "name": "The Pass-Hound", "affix": "swift"},
    offer: "Last thing: the pass wolves follow anything that's tired, and my party is very tired. Fourteen of them out of the way and we walk down without looking back. One runs ahead of the rest, bigger than any I've seen: the others follow it.",
    done: "All down, all whole. That's a good day on the mountain. The best kind.",
    reward: { exp: 1.2, gold: 320 },
  },
  tn_knights: {
    giver: 'tn_ide', level: 45, name: 'Armour on the Bank', goal: { kill: 10, enemy: 'knight', map: 'tarn' }, twist: {"kind": "parry", "n": 4},
    offer: "Walking armour, clanking up and down my bank. The fish don't mind. I mind. Ten of them gone and I can hear myself think again.\n\nThey're slow, but they hit like a falling tree. Turn four of those blows aside and they stand there, puzzled.",
    done: "Quiet as a held cup. Thank you, friend.",
    reward: { exp: 1.0, gold: 280 },
  },
  tn_nets: {
    giver: 'tn_ide', level: 47, after: 'tn_knights', name: 'Torn Nets', goal: { gather: 6, item: 'Fishing net', enemy: 'shaman', map: 'tarn', chance: 0.45 },
    offer: "The ones with the sticks and the chanting took my nets off the drying racks. Use them as cloaks, I think. Six nets back and I'll mend them myself.",
    done: "Torn every one, and I'll mend every one. Here: my grandmother's ring. She'd want it on someone who's patient.",
    reward: { exp: 1.1, gold: 260, item: 3, slot: 'ring' },
  },
  dn_scarabs: {
    giver: 'dn_rasha', level: 51, name: 'Eaten Markers', goal: { kill: 14, enemy: 'scarab', map: 'dunes' }, twist: {"kind": "leader", "name": "The Pole-Eater", "affix": "swift"},
    offer: "I mark the way with poles. The scarabs eat the poles. I don't know why. I've stopped asking. Fourteen of them gone and my markers might last till the caravan passes. One of them's twice the size of the rest and fast with it. I call it the Pole-Eater.",
    done: "Markers standing. The caravan comes through tomorrow. They'll never know how close they came to wandering in circles.",
    reward: { exp: 1.0, gold: 320 },
  },
  dn_water: {
    giver: 'dn_rasha', level: 53, after: 'dn_scarabs', name: 'Water Skins', goal: { gather: 6, item: 'Water skin', enemy: 'imp', map: 'dunes', chance: 0.45 },
    offer: "My cached water's gone, and the burning ones have it. They don't even drink it: they just like the slosh. Six skins back, before the caravan arrives thirsty.",
    done: "Six! Warm, but wet. Take this, from the caravan's own stock. You've earned a share.",
    reward: { exp: 1.1, gold: 300, item: 3, slot: 'helm' },
  },
  dn_sentinel: {
    giver: 'dn_rasha', level: 56, after: 'dn_water', name: 'The Sand-Buried Sentinel', goal: { kill: 10, enemy: 'golem', map: 'dunes' }, twist: {"kind": "leader", "name": "The Sand-Buried Sentinel", "affix": "shielded"},
    offer: "There's a stone giant that wakes when the wind uncovers it and walks straight across the caravan road. I'd rather it didn't do that tomorrow.",
    done: "Buried again, for good this time. The road's open. Ride with us some day: the stars out here are worth the sand in your boots.",
    reward: { exp: 1.3, gold: 420 },
  },
  gf_shards: {
    giver: 'gf_vell', level: 55, name: 'Clear as a Breath', goal: { gather: 8, item: 'Piece of clear glass', enemy: 'scarab', map: 'glassflats', chance: 0.5 },
    offer: "The scarabs swallow glass. Don't ask me why: I think it's the shine. The clearest pieces end up inside them. Eight clear pieces, and I'll make something worth carrying.",
    done: "Look at these. Look! Not a bubble in them. Here: I made this from the last lot. Hold it up to the light some time.",
    reward: { exp: 1.1, gold: 360, item: 3, slot: 'ring' },
  },
  gf_shamans: {
    giver: 'gf_vell', level: 58, after: 'gf_shards', name: 'A Quiet Furnace', goal: { kill: 12, enemy: 'shaman', map: 'glassflats' }, twist: {"kind": "leader", "name": "The Glass-Cracker", "affix": "volatile"},
    offer: "The chanting ones crack my glass with their noise. You'd think it was nothing. A whole kiln-load, cracked. Twelve of them quiet and I'll fire again. The loudest of them carries a staff of black glass. That one first.",
    done: "Kiln's firing, and not a crack. That's the sweetest sound on the flats.",
    reward: { exp: 1.2, gold: 400 },
  },
  ln_wraiths: {
    giver: 'ln_dorrit', level: 63, name: 'Snuffers', goal: { kill: 12, enemy: 'wraith', map: 'longnight' }, twist: {"kind": "parry", "n": 5},
    offer: "The pale ones put my lamps out as fast as I light them. Twelve of them gone, and I'll have the first twenty lit before I lose count again.\n\nThey drift close and strike cold. Turn five of those strikes aside and they lose interest.",
    done: "Twenty lamps! Look down the road. Bit cheerful, isn't it? For here.",
    reward: { exp: 1.0, gold: 440 },
  },
  ln_oil: {
    giver: 'ln_dorrit', level: 65, after: 'ln_wraiths', name: 'Lamp Oil', goal: { gather: 6, item: 'Oil flask', enemy: 'shaman', map: 'longnight', chance: 0.45 },
    offer: "My oil flasks went from the store. The shamans have them; I've seen them sniffing at them. Six flasks, and the far end of the road gets its light.",
    done: "Six flasks, and every lamp lit. Here: I've no use for a helm, standing under my own light all day.",
    reward: { exp: 1.1, gold: 420, item: 3, slot: 'helm' },
  },
  ln_dark: {
    giver: 'ln_dorrit', level: 68, after: 'ln_oil', name: 'Something in the Dark', goal: { kill: 12, enemy: 'wolf', map: 'longnight' }, twist: {"kind": "leader", "name": "The Lampsnuffer", "affix": "swift"},
    offer: "One of them never comes into the light. It just waits past the last lamp, and the wolves follow it. Twelve of its pack, and it, and maybe I'll stop counting backwards.",
    done: "Forty lamps. All forty, all lit. I don't think that's happened since I was a girl.",
    reward: { exp: 1.3, gold: 560 },
  },
  sp_wraiths: {
    giver: 'sp_wynn', level: 71, name: 'All Clear', goal: { kill: 14, enemy: 'wraith', map: 'spire' }, twist: {"kind": "parry", "n": 5},
    offer: "I can't fly 'all clear' with the pale ones drifting along the cliff path. Fourteen of them gone and the flags go up honest.\n\nThey drift in close on the wind. Turn five of their strikes aside; they don't like being refused.",
    done: "Red over white. All clear. The valley will know by breakfast, and they'll never know who to thank.",
    reward: { exp: 1.1, gold: 520 },
  },
  sp_flags: {
    giver: 'sp_wynn', level: 73, after: 'sp_wraiths', name: 'Signal Flags', goal: { gather: 6, item: 'Signal flag', enemy: 'knight', map: 'spire', chance: 0.45 },
    offer: "The walking armour pulled my spare flags down and wears them like capes. Six flags back, and I can send the full code again.",
    done: "Muddy, but they'll fly. This is for you, from the post's own stores: nobody's come for it in years.",
    reward: { exp: 1.2, gold: 500, item: 4, slot: 'chest' },
  },
  tt_brutes: {
    giver: 'tt_brask', level: 74, name: 'Heavy Weather', goal: { kill: 14, enemy: 'brute', map: 'thunderhead' }, twist: {"kind": "leader", "name": "The Gauge-Sitter", "affix": "shielded"},
    offer: "The big ones knock over my instruments. Forty years of records, and a brute sits on the rain gauge. Fourteen of them off the shelf, please. There's one that sits on the gauge on purpose, I swear it. It'll be among them.",
    done: "Gauge is upright, vane's turning. I'll write you in the log: 'Clear, after a visitor.'",
    reward: { exp: 1.1, gold: 560 },
  },
  tt_vanes: {
    giver: 'tt_brask', level: 76, after: 'tt_brutes', name: 'Weather Vanes', goal: { gather: 6, item: 'Weather vane', enemy: 'wraith', map: 'thunderhead', chance: 0.45 },
    offer: "The pale ones like the vanes. They spin them. Then they take them. Six back, and the record stays unbroken.",
    done: "Forty-one years of records, unbroken. Take this: an old storm-watcher's gift for a young one.",
    reward: { exp: 1.2, gold: 540, item: 4, slot: 'helm' },
  },
  mw_golems: {
    giver: 'mw_ilka', level: 81, name: 'The Ground Walks', goal: { kill: 14, enemy: 'golem', map: 'maw' }, twist: {"kind": "parry", "n": 5},
    offer: "The stone in the Maw gets up and walks, and it walks right over my cuts. Fourteen of the walking ones broken up, and I'll finish the order.\n\nThey swing like a falling cut. Turn five of those swings aside and they crumble faster.",
    done: "Good black stone. Some of it was walking about an hour ago. I won't tell the buyer.",
    reward: { exp: 1.1, gold: 640 },
  },
  mw_picks: {
    giver: 'mw_ilka', level: 83, after: 'mw_golems', name: 'Dropped Picks', goal: { gather: 6, item: 'Quarry pick', enemy: 'imp', map: 'maw', chance: 0.45 },
    offer: "My crew dropped their picks when they ran. The burning ones took them. Six picks, and if the crew comes back, they'll have no excuse.",
    done: "Six picks. Now I'm out of excuses for them too. Here: cut from Maw stone, and it'll outlast us both.",
    reward: { exp: 1.2, gold: 620, item: 4, slot: 'ring' },
  },
  mw_heart: {
    giver: 'mw_ilka', level: 86, after: 'mw_picks', name: 'The Heart of the Cut', goal: { kill: 12, enemy: 'knight', map: 'maw' }, twist: {"kind": "leader", "name": "The Quarry-Warden", "affix": "reflective"},
    offer: "There's one in armour that stands in the deepest cut, the best stone in the Maw, and won't move. Twelve of its sort, and it, and the order's done.",
    done: "Order's done. Cart's loaded. I'll be back next season. So, I suppose, will they.",
    reward: { exp: 1.4, gold: 820 },
  },
  gl_stakes: {
    giver: 'gl_senna', level: 85, name: 'Survey Stakes', goal: { gather: 6, item: 'Survey stake', enemy: 'shaman', map: 'glassfields', chance: 0.45 },
    offer: "Every stake I drive, something pulls up. The shamans, I'm fairly sure: they seem to dislike straight lines. Six stakes back, and my baseline holds.",
    done: "Baseline holds. You've no idea what that means to a surveyor. Here: I don't need it, and you look like you walk further than I do.",
    reward: { exp: 1.2, gold: 700, item: 4, slot: 'boots' },
  },
  gl_wraiths: {
    giver: 'gl_senna', level: 88, after: 'gl_stakes', name: 'A True Map', goal: { kill: 14, enemy: 'wraith', map: 'glassfields' }, twist: {"kind": "parry", "n": 5},
    offer: "Last stretch: the pale ones drift across my sightlines and I lose my count. Fourteen of them gone, and this will be the first true map of the fields.\n\nThey'll strike at you from the glare. Turn five aside and the rest drift off.",
    done: "Done. Signed and dated. Wrong by spring, of course. But true today.",
    reward: { exp: 1.3, gold: 780 },
  },
  ds_knights: {
    giver: 'ds_callum', level: 92, name: 'The Way Down', goal: { kill: 14, enemy: 'knight', map: 'drownedstair' }, twist: {"kind": "parry", "n": 5},
    offer: "Armour stands guard on the upper landings, as if someone told it to. Fourteen of them out of the way, and I can dive the lower stair.\n\nThey guard as they were told: hard and straight. Turn five of their blows aside and they give way.",
    done: "Clear to the waterline. Now for the cold part.",
    reward: { exp: 1.1, gold: 820 },
  },
  ds_keepsakes: {
    giver: 'ds_callum', level: 94, after: 'ds_knights', name: 'Keepsakes', goal: { gather: 8, item: 'Drowned keepsake', enemy: 'wraith', map: 'drownedstair', chance: 0.45 },
    offer: "The pale ones hoard what I'm after: rings, lockets, letters in jars. Eight keepsakes, and eight families will have something back.",
    done: "Eight. I'll take them up the hill myself. Here: this one has no name on it, and no one to ask after it. It should be worn.",
    reward: { exp: 1.2, gold: 800, item: 4, slot: 'ring' },
  },
  ds_golem: {
    giver: 'ds_callum', level: 97, after: 'ds_keepsakes', name: 'The Stair-Keeper', goal: { kill: 12, enemy: 'golem', map: 'drownedstair' }, twist: {"kind": "leader", "name": "The Stair-Keeper", "affix": "shielded"},
    offer: "At the bottom of the stair there's a stone thing that sits on the last landing like a lid on a jar. Twelve of its kind, and it, and I'll see what's under.",
    done: "The last landing. Nobody's stood there in a hundred years. I'll go down tomorrow. Tonight, I'm going to sit in the sun.",
    reward: { exp: 1.4, gold: 1000 },
  },
  glass: {
    giver: 'bram', level: 82, name: 'Black Glass', goal: { kill: 12, map: 'maw' }, twist: {"kind": "streak", "k": 5, "gap": 6},
    offer: "That crater glass takes an edge like nowt else I've worked. Clear out twelve of whatever lives in the Maw and you'll have summat worth carrying to the top.\n\nGlass goes cloudy if it cools slow. Five quick, one after another, and you'll bring back the clear stuff.",
    done: "There. Best thing ever to come off this anvil. Hope you never have to use it on anyone you know.",
    reward: { exp: 1, gold: 500, scrap: 80, item: 5, slot: 'weapon' },
  },

  tobin: {
    giver: 'odile', level: 75, name: 'An Ending for Tobin', side: true, goal: { meet: 'odile' },
    offer: "His apprentice, I was. Did Wren tell you? The one he sent away, the day he went into the garden. Said somebody had to look after the herbs.\n\nNineteen years of looking after them. Now it's time to go to him. I'll go ahead. Follow me through Gloomcap Hollow to the heart of the garden, and don't let owt follow me in.",
    done: "He knew me. Under all of that, he knew me. Told me I'd let the thyme go woody.\n\nStaying, now. Somebody should sit with him while it finishes, and it was always going to be me. Lark has my stall in Haven, and my notes, and she's better with a pestle than ever I was. Go on, love. Go home.",
    reward: { exp: 1, gold: 1500, glow: 'gloomcap' },
  },
  havengrows: {
    giver: 'wren', level: 25, name: 'Haven Grows', side: true, goal: { stories: 3 },
    offer: "Know what Haven used to be? A waystation. A fire and a roof for folk who had to keep moving.\n\nEvery time you help one of them let go, summat here changes. Someone stays. Someone builds. Help Pip, Bram and Odile finish what they're carrying, then come and tell me. Want to see what Haven turns into.",
    done: "Look at it. A lantern on the gate for Tomas. Edric's blue over the forge. Lark at Odile's stall, singing out of tune.\n\nIt's not a waystation any more. It's a town. Thank you, child.",
    reward: { exp: 1, gold: 3000, keys: 5, glow: 'hearth' },
  },

  // --- Sister Odile -----------------------------------------------------------
  stalk: {
    giver: 'odile', level: 12, name: 'Bitter Roots', goal: { kill: 6, enemy: 'stalker' }, twist: {"kind": "thief", "name": "The Ferryman's Hound"},
    offer: "The Stalkers in the Fen used to be the ferrymen's hounds. Still run the same banks, and still go straight through my fen-root. Six of them, please.\n\nOne's got the ferryman's bell on. Catch that one before it bolts. His family want the bell back.",
    done: "That'll bring a fever down. Tastes like a boot. If it ever doesn't taste like a boot, bring it back.\n\nWouldn't have helped the Queen's child, mind. Nowt did. It was never that kind of sickness.",
    reward: { exp: 0.7, gold: 80, item: 2, slot: 'ring' },
  },
  rime: {
    giver: 'odile', level: 42, name: 'Cold Hands', goal: { kill: 7, enemy: 'shaman' }, twist: {"kind": "parry", "n": 3},
    offer: "The Rime Callers on the pass were the Queen's chaplains. Went up to pray with her and came back down like that. Seven of them, please. Some of their names, I knew.\n\nThey throw their prayers like ice. Turn three of them back. Let them hear something other than their own voices.",
    done: "Used to bring them tea in the winter. Take this. And careful up there. The pass takes folk who stop to think.",
    reward: { exp: 0.9, gold: 220, item: 3, slot: 'ring' },
  },
  spore: {
    giver: 'odile', level: 62, name: 'What He Grew', goal: { kill: 9, enemy: 'sporecap' }, twist: {"kind": "leader", "name": "The Prize Bloom", "affix": "volatile"},
    offer: "The Hollow was my master's garden. Every Sporecap in there is one of his experiments. Nine of them. Should have stayed and stopped him. Or stayed and helped him. Still can't say which.\n\nAnd his favourite. The Prize Bloom, he called it. It bursts when it goes. Stand back when it does.",
    done: "He wrote me a last page? ...Glad I left, he was. Nineteen years, waiting for someone to say that.",
    reward: { exp: 1, gold: 320, item: 4, slot: 'helm' },
  },
  ringglass: { // (2.3.1) the Echo Ring is gone: never offered; a hero already on it may hand it in (world.js)
    retired: true, giver: 'odile', level: 6, name: 'What the Glass Remembers', goal: { wave: 5 },
    offer: "There's a ring of standing stones on the hill behind Haven: the Echo Ring. My master set starglass into them years back, to study the star, and now the glass remembers. Press a starglass shard into the stones and they'll show you what the mountain has made, wave after wave. Shards turn up on the road; those poor things carry them. Get through five waves, then come and say if you saw owt you recognised.",
    done: "Husks, and spitters, and at the end summat wearing a captain's armour. Brother Tobin wanted those stones to show him the star. Instead they show us everything it took.\n\nKeep any shards you find on the road. Every one of those poor things carries a sliver of it inside.",
    reward: { exp: 0.6, gold: 80, tickets: 2 },
  },
  ringlast: { // (2.3.1) the Echo Ring is gone: never offered; a hero already on it may hand it in (world.js)
    retired: true, giver: 'odile', level: 40, after: 'ringglass', name: 'The Oldest Echo', goal: { wave: 15 },
    offer: "The deeper you go into the Ring, the older the echoes get. Some of the hill folk say the fifteenth isn't the echo of a monster at all, but of someone the mountain can't stop remembering. Go and see. Then come back and tell me. Slowly.",
    done: "It spoke to you? ...It asked if the child was safe.\n\nThose stones carried that question all the way down the mountain. Happen it's the only thing the mountain still says. Whose child she means... rather not know, if I'm honest.",
    reward: { exp: 1, gold: 300, item: 4, tickets: 3 },
  },
  wraith: {
    giver: 'odile', level: 72, name: 'Storm Glass', goal: { kill: 9, enemy: 'wraith' }, twist: {"kind": "parry", "n": 4},
    offer: "The Wraiths on the Cliffs are the folk who tried to climb past the Keep to reach her. Never got there, never stopped trying. Nine of them. Let them stop a while.\n\nThey reach for you the way they reached for her. Turn four of those hands aside. Gently.",
    done: "When enough of them are down, a calm settles over the cliffs for a few minutes. You can see Haven from up there. Wonder if they can.",
    reward: { exp: 1, gold: 380, item: 4, slot: 'boots' },
  },
  star: {
    giver: 'odile', level: 92, name: 'Star Dust', goal: { kill: 12, map: 'sanctum' }, twist: {"kind": "many", "n": 2, "k": 3},
    offer: "One idea left. If the star grants exactly what it's asked, happen it can be asked for summat else. Clear out twelve from the Sanctum and bring back the dust that falls off them.\n\nThe dust only falls when they're struck together. Three at once, twice.",
    done: "It isn't dust. Same stuff as the star, in very small pieces. It asked what I wanted.\n\nDidn't answer. Seen what answers cost.",
    reward: { exp: 1, gold: 600, item: 5, slot: 'ring' },
  },

  // --- Side stories (0.47): each ends with someone letting go. Choices cannot be undone. ---
  scarf2: {
    giver: 'pip', level: 25, after: 'scarf', name: 'Red Scarf, Part Two', side: true, goal: { choose: 'scarf' },
    offer: "The others all lay down. Da didn't. He walks the Greenwood road every evening, same way, like he's coming home and forgets the last bit.\n\nHe's still got the red scarf. Mam knitted it. Could you... don't know what I'm asking. You'll know what to do when you see him.",
    done: "You brought it. Still smells like the fire at home. So that's... that's him, then. That's all of him.\n\nGoing to keep it on. Even in summer. Don't tell Wren.",
    doneAlt: "You let him keep walking. Good. I mean... good. Long as he's walking, he's going somewhere.\n\nGoing to stop waving at him from far away. Tomorrow I'll walk next to him a bit.",
    reward: { exp: 0.9, gold: 400, keys: 2 },
  },

  // --- (1.32) The road's other errands ------------------------------------------------------------------------
  // Fourteen more small jobs from the same three people, two or three for every stretch of the road from the Fen to the
  // Sanctum. A first life climbs at half the old pace now (CONFIG.FIRST_LIFE_EXP), and between the story's own quests
  // there were whole stretches with nothing to follow but "a map to grow on". These are what the tracker pins there.
  r_fenwords: {
    giver: 'pip', level: 14, name: 'What the Fen Says', goal: { signs: ['fen1', 'fen2'], what: "Read the Fen's 2 glimmers" },
    offer: "There's two of them little lights out in the Fen. Wren says they're words somebody left. Can't read yet. Well. Can read 'Pip'. Could you go and read them for me? Don't have to tell me the sad bits.",
    done: "You read both? ...You've got a face like Wren gets. It's all right. Just tell me the bits with animals in.",
    reward: { exp: 0.7, gold: 90, item: 2, slot: 'helm' },
  },
  r_hammers: {
    giver: 'bram', level: 24, name: 'Borrowed Hammers', goal: { kill: 5, enemy: 'brute' }, twist: {"kind": "parry", "n": 3},
    offer: "The Crushers up on the Ridge were quarrymen, the story goes. Believe it, an' all: sold half that quarry their hammers, and not one ever paid the second half. Five of them. Not after the money. Just want them to put the things down a while.\n\nA quarry hammer swings slow. Turn three of them aside. Let them feel what it's like to be stopped.",
    done: "Five. Good. Went up once myself, you know, to ask for my hammers back. One of them looked at me like he nearly had my name. Came home and didn't sleep. Here. For the trouble.",
    reward: { exp: 0.8, gold: 130, scrap: 24, item: 2, slot: 'chest' },
  },
  r_ridgewords: {
    giver: 'bram', level: 27, name: 'Whether They Are Kind', goal: { signs: ['ridge1', 'ridge2'], what: "Read the Ridge's 2 glimmers" },
    offer: "There are two of them glimmers up on the Ashen Ridge. One's a letter. Know whose hand it's in, because the man who found it decided not to tell me, and it showed. Can't go up there and read it. You read them both. Then tell me one thing only: whether they're kind.",
    done: "Don't tell me what it says. Just yes or no. ...Kind. Course it is. Never wrote an unkind line in his life, and not about to start now. Take this. Go on, before I ask you for the rest.",
    reward: { exp: 0.8, gold: 150, scrap: 26, item: 3, slot: 'boots' },
  },
  r_posts: {
    giver: 'odile', level: 36, name: 'Still at Their Posts', goal: { kill: 9, map: 'keep' }, twist: {"kind": "leader", "name": "The Watch Sergeant", "affix": "shielded"},
    offer: "Nobody ever told the Keep's garrison they could stand down. So they haven't. Nine of them, whoever you meet in there. They've been on watch a right long time, and even a short rest would be a mercy.\n\nTheir sergeant still walks the rounds. Relieve him and the rest might listen. Turn one of his blows first; his shield's only good till then.",
    done: "Back on the wall by morning, they'll be. But they had tonight. There's a candle lit for the watch every week. It'll be a bit easier to light this time.",
    reward: { exp: 0.9, gold: 200, item: 3, slot: 'helm' },
  },
  r_scarabs: {
    giver: 'pip', level: 50, name: 'Shiny Backs', goal: { kill: 7, enemy: 'scarab' }, twist: {"kind": "thief", "name": "The Shiniest Back"},
    offer: "Bram says there's beetles in the Dunes big as a handcart, with backs like mirrors. Says it like it's a bad thing. Could you... if you've got to fight seven of them anyway... could you bring back a bit of shell? Just a little bit. To look in.\n\nThere's one with a back SO shiny you can see the sky in it. It runs if you look at it. Catch it? Please?",
    done: "It IS like a mirror! Can see right up my own nose. ...Look a bit like my da. Round the eyes. Nobody told me that. Here, this were in my pocket, you have it.",
    reward: { exp: 0.9, gold: 240, item: 3, slot: 'ring' },
  },
  r_coals: {
    giver: 'bram', level: 56, name: 'A Cart of Nails', goal: { kill: 10, map: 'dunes' }, twist: {"kind": "streak", "k": 4, "gap": 6},
    offer: "The Sunscar road was the trade road, once. Had a cart of nails on it the night the light came down: four thousand, hand-cut, paid for up front. Clear ten of whatever walks that road now. Not expecting the nails back. Just like to think the road were open for an afternoon.\n\nA road's only open if it stays open. Four in a row, no stopping, and they'll know it's yours.",
    done: "Ten, and the road was clear? For how long? ...An hour. Well. An hour's an hour. Somebody could have got a cart through in an hour, if there were anybody left to drive one. Here. Made with the nails that never went.",
    reward: { exp: 1, gold: 280, scrap: 50, item: 4, slot: 'weapon' },
  },
  r_mushrooms: {
    giver: 'pip', level: 64, name: 'The Wood That Glows', goal: { kill: 12, map: 'hollow' }, twist: {"kind": "many", "n": 2, "k": 3},
    offer: "Is it true the mushrooms in the Hollow are bigger than houses and they glow? Wren says I'm never to go. So you go, and count twelve of whatever's in there, so I know how many things there are I'm not allowed to see.\n\nAnd do a big swoosh! Three at once! Twice! Then tell me what it looked like.",
    done: "Twelve! And they were all horrible? ...Good. I mean, not good. I mean I don't mind not going now. Did it really glow, though? Say it glowed.",
    reward: { exp: 1, gold: 330, item: 4, slot: 'boots' },
  },
  r_colossus: {
    giver: 'bram', level: 67, name: 'A Long Way From the City', goal: { kill: 4, enemy: 'golem', map: 'hollow' }, twist: {"kind": "riposte", "n": 2}, // (1.92) four and two (six and three): one or two golems walk the Hollow at a time
    offer: "Those walking statues have got as far as the Hollow now. Same stonework as the ones in the Dunes: Asterfell's, with nowhere to stand. Four of them. Break them clean, at the joints, the way you'd want it done to summat you'd made yourself.\n\nTurn the blow, then answer it straight after. Two finished that way. Clean.",
    done: "Clean breaks? Good. Whoever cut that stone meant it to hold a roof over somebody's supper, not go wandering about under mushrooms. Take this. Wear it somewhere dry.",
    reward: { exp: 1, gold: 360, scrap: 60, item: 4, slot: 'chest' },
  },
  r_wind: {
    giver: 'bram', level: 76, name: 'The Wrong Side of the Wind', goal: { kill: 7, enemy: 'knight', map: 'spire' }, twist: {"kind": "leader", "name": "The Standard-Bearer", "affix": "swift"},
    offer: "There's knights above the Keep as well. Don't ask how they got past the gate; went up with her before it shut, happen. A man in full plate, on them cliffs, in that storm. Seven of them. Leaning into that wind nineteen years.\n\nSomebody up there still carries the colours. Bring the standard down and the rest can stop leaning.",
    done: "Plate rusts fast in weather like that. Theirs hasn't. Nowt up there is allowed to wear out. Smith all my life, and it's the wrongest thing going. Here.",
    reward: { exp: 1, gold: 420, scrap: 70, item: 4, slot: 'helm' },
  },
  r_followed: {
    giver: 'pip', level: 78, name: 'They Followed Somebody', goal: { kill: 7, enemy: 'wolf', map: 'spire' }, twist: {"kind": "thief", "name": "The One With the Collar"},
    offer: "There's wolves up on the Cliffs too. Same sort as the pass. Reckon they followed somebody up. Dogs do that. Don't know when to stop following. Could you make seven of them stop? Gently, if there's a gently.\n\nOne's got a collar on. Somebody's dog. It'll run, I bet. Catch it. Gently.",
    done: "Was there a gently? ...Don't have to say. Going to tell myself they found who they were looking for. You can tell yourself that too, if you want.",
    reward: { exp: 1, gold: 400, item: 4, slot: 'ring' },
  },
  r_embers: {
    giver: 'odile', level: 85, name: 'Something for the Fever', goal: { kill: 9, map: 'maw' }, twist: {"kind": "streak", "k": 4, "gap": 6},
    offer: "There's a fever in the lower houses, and the one thing that still breaks it is a grey moss that grows only on the warm black slopes of the Maw. Nobody can be sent up there as it is. Clear nine of whatever's on those slopes, and somebody can. Wouldn't ask, if a child's breathing didn't hang on it.\n\nThe moss closes up behind you. Four in a row, one after another, and there'll be a path long enough to reach it.",
    done: "Up and back before the things had found their feet again, with two full baskets. The little one's fever broke before the mixing was even done. You'll never meet her. Wanted you to know, all the same.",
    reward: { exp: 1, gold: 520, item: 5, slot: 'boots' },
  },
  r_oathbound: {
    giver: 'bram', level: 88, name: 'My Mark on the Rivets', goal: { kill: 7, enemy: 'knight', map: 'maw' }, twist: {"kind": "parry", "n": 4},
    offer: "The knights in the Maw are wearing my rivets. Garrison issue, every one stamped with my mark, so if a strap failed they'd know whose door to kick. Not one strap's failed in nineteen years. Wish one would. Seven of them.\n\nTurn four of their swings aside and have a look at the rivets while they're stood there. Tell me if one's worked loose.",
    done: "Still holding, were they? Every rivet? ...Used to be proud of that. Take this one. Left the mark off it.",
    reward: { exp: 1, gold: 560, scrap: 90, item: 5, slot: 'chest' },
  },
  r_prayers: {
    giver: 'odile', level: 95, name: 'The Last of the Prayers', goal: { kill: 7, enemy: 'shaman', map: 'sanctum' }, twist: {"kind": "leader", "name": "The Precentor", "affix": "reflective"},
    offer: "A few of the chaplains went all the way up with her, to the Sanctum itself. Still saying the office up there, the same psalm, over and over. Seven of them. Let them reach the end of it for once.\n\nThe one leading the psalm is the Precentor. Plain blows come back off it like a mirror. Crack it with your skills.",
    done: "Did they stop? Even for a breath? ...Then somewhere up there a psalm got finished tonight. The amen's mine to say for them. They'd want somebody to.",
    reward: { exp: 1, gold: 650, item: 5, slot: 'helm' },
  },
  r_keystones: {
    giver: 'bram', level: 97, name: 'Holding Up the Sky', goal: { kill: 6, enemy: 'golem', map: 'sanctum' }, twist: {"kind": "many", "n": 3, "k": 2},
    offer: "The biggest stonework the city ever raised went up to the Sanctum, to hold the roof over her. Now it walks about. Six of them. Don't like to think what's holding that roof up these days, and I'd sooner it weren't them.\n\nThey lean on each other. Catch two at once, three times, and they come down together.",
    done: "Six down and the roof's still on? Then it was never them holding it. Summat else is. Don't tell me what. Take the best thing on the bench and get on up there.",
    reward: { exp: 1, gold: 700, scrap: 110, item: 5, slot: 'weapon' },
  },

  // --- Pip --------------------------------------------------------------------
  scarf: {
    giver: 'pip', level: 3, name: 'Red Scarf', goal: { kill: 5, enemy: 'grunt', map: 'greenwood' }, twist: {"kind": "parry", "n": 2},
    offer: "My da's out on the Greenwood road. Got a red scarf on. Doesn't know me any more. Could you... lay five of the Husks down a bit? Maybe the road will be quieter for him.\n\nDon't just hit them. Turn their hands aside first, like you'd catch somebody falling. Twice? For me.",
    done: "Five? ...Thank you. Going to go and wave at Da tomorrow. From far away. Here, found this. You can have it.",
    reward: { exp: 0.8, gold: 30, item: 2, slot: 'ring' },
  },
  // (1.20) the Special Quest that brings the Wishkin
  wishkin: {
    giver: 'pip', level: 4, after: 'scarf', special: true, name: "The Bunny That Wasn't", goal: { kill: 4, enemy: 'grunt', map: 'greenwood' }, twist: {"kind": "thief", "name": "A Husk Chasing the Bunny"},
    offer: "There's a bunny out on the Greenwood road. A white one. Only sometimes it isn't a bunny. It's a little light, or a fox, and then it's a bunny again. The Husks scare it. Chase four off and it'll come to you, reckon. Won't come to me. Tried.\n\nThere's one that keeps chasing it round and round. Chase THAT one. It'll run off when it sees you.",
    done: "It came! Followed you right up to the gate. Look, now it's a little light. ...It likes you. Wren says it's a wish that hasn't decided what to be yet. Yours, I reckon. You should give it a name.",
    reward: { exp: 0.4, gold: 20, wishkin: true },
  },
  // (1.73) for a hero who met the Wishkin in the opening (sim/opening.js): Pip keeps his part in its story
  kinshape: {
    giver: 'pip', level: 4, after: 'scarf', needKin: true, side: true, name: 'Shapes in the Grass', goal: { kill: 4, enemy: 'grunt', map: 'greenwood' }, twist: {"kind": "many", "n": 2, "k": 2},
    offer: "Your bunny were a little light last night! Over the well, for ages. Wren says a wish learns shapes from what it sees. Take it out on the Greenwood road and let it see things. Chase four Husks off. Bet it learns summat.\n\nDo something big where it can see. Two at once with one skill! Twice! It copies everything.",
    done: "It was a light again the whole way back, wasn't it? Wren says it's still choosing. Hope it stays a bunny mostly. ...You can pick what shape it wears, you know. In your Inventory, where your looks are. And its name. It likes its name.",
    reward: { exp: 0.4, gold: 20 },
  },
  wolves: {
    giver: 'pip', level: 44, name: 'Something Howling', goal: { kill: 6, enemy: 'wolf' }, twist: {"kind": "leader", "name": "The One That Howls", "affix": "swift"},
    offer: "Can hear them at night, up on the pass. Da used to say wolves only howl when they've lost someone. Been howling since before I was born.\n\nThere's one that howls first, every night, and then they all do. If that one stops, maybe they will.",
    done: "It was quiet last night. Didn't like it as much as I thought I would. Is that weird?",
    reward: { exp: 0.9, gold: 150, item: 3, slot: 'boots' },
  },
};
// (1.24) Job Advancement: one for each subclass, from its master. Open at Wishborne 1000 (the cap) in that subclass;
// done by beating a Nightmare boss wagered at least TRIAL.wager ranks over your measure, as it (world.js bossRewards).
for (const [spec, j] of Object.entries(JOBS)) {
  const M = NPCS[j.master], T = (M.trials && M.trials[spec]) || {};
  QUESTS[`job_${spec}`] = { giver: j.master, level: 100, job: spec, name: `Job Advancement: ${j.name}`, goal: { nmTrial: TRIAL.wager }, offer: T.offer, done: T.done, reward: { job: spec }, retired: true }; // (2.5.0) no trial: the advancement comes with the 5th Job (sim/jobs.js)
}
Object.assign(QUESTS, onS(M_QUESTS)); Object.assign(SIGNS, onS(M_SIGNS)); // sim/menderstory.js
{ // (level 200) the Far Lands (farlands.js)
  const F = farStory();
  Object.assign(NPCS, F.npcs); Object.assign(QUESTS, F.quests); Object.assign(SIGNS, F.signs); Object.assign(BOSS_LINES, F.lines);
}
{ // (2.14.0) the roads to the Boss Hall's bosses (hallquests.js)
  const H = hallStory();
  Object.assign(QUESTS, H.quests); Object.assign(SIGNS, H.signs);
}
{ // (2.14.2) side quests in the Deep and on the Sky Road (deepside.js)
  const D = deepSideStory();
  Object.assign(QUESTS, D.quests); Object.assign(SIGNS, D.signs);
}
for (const id in QUESTS) QUESTS[id].id = id;

/**
 * (1.0) What kind of quest each is (after FFXIV's markers), so a player can tell what to follow and what can wait:
 *   main     the Main Story: follow these to see what happens (and to reach new places)
 *   feature  New Content: unlocks something (a mode, a place, a system); worth doing once
 *   story    Side Stories: someone's own story, with a choice; for the telling, and good rewards
 *   side     Side Quests: experience and rewards; safe to skip
 *   repeat   Repeatable: done again for rewards
 */
/**
 * (2.30.0) The class origins, as the wiki and the journal name them: each class's own first story (the `or_*` quests),
 * its people, and the master it leads to. Nothing here tells more than the quests do.
 */
export const ORIGINS = {
  warrior: { name: 'The Dusk Watch', quests: ['or_w1', 'or_w2', 'or_w3', 'or_w4', 'or_w5'], people: ['registrar', 'bram'], master: 'm_warrior', title: 'duskwatch',
    lede: "You have carried iron for Bram's forge since you could lift it. This year your name goes on Haven's watch roll.",
    about: "Haven stands because somebody is on the fence at dusk. A watchman does not chase and does not win: a watchman is stood where the blow lands, every night, so that nobody else has to be. Ines has kept a line ruled for you on the roll for nineteen years. This is the year she writes on it." },
  archer: { name: 'Something for the Pot', quests: ['or_a1', 'or_a2', 'or_a3', 'or_a4', 'or_a5'], people: ['pip', 'gw_hobb', 'th_wenna'], master: 'm_archer', title: 'potfiller',
    lede: 'Nothing living is left near the road, so you learned to shoot far. Haven eats because you do not miss often.',
    about: "Hobb taught you to wait, with a line in the water. You taught yourself the rest from the tree line: the river, the high branches, the things that come for Wenna's hives. Every arrow is a day of somebody's whittling, so you count them out and you count them home." },
  rogue: { name: 'Quiet Feet', quests: ['or_r1', 'or_r2', 'or_r3', 'or_r4', 'or_r5'], people: ['odile', 'pip'], master: 'm_rogue', title: 'quietfeet',
    lede: 'The Husks turn for noise and for light. You found out young that they do not turn for you.',
    about: "So when Haven needs something from the wrong side of the fence, after dark, it is you who goes. Sister Odile's stall, and Merrow's shop after it, run on what you carry home in your coat. Pip, who watches the gate all day, is the only one who knows which gap you use. Nobody has ever asked why the road lets you pass, least of all you." },
  mage: { name: 'Small Wants', quests: ['or_m1', 'or_m2', 'or_m3', 'or_m4', 'or_m5'], people: ['registrar', 'odile'], master: 'm_mage', title: 'smallwants',
    lede: 'Candles catch when you look at them too long. Kettles boil early. Wren calls it luck and changes the subject.',
    about: "Ines, who keeps Haven's rolls, keeps a second book as well: every odd thing that has happened near you, a line a week, for nineteen years. Sister Odile, who was a physician's apprentice up the mountain once, says anybody can want a thing: wanting it while something swings at your head is the trade." },
};
Object.assign(ORIGINS, onS(M_ORIGIN));
export const QUEST_CATS = {
  main: { name: 'Main Story', icon: '✦', note: 'Follow these to see what happens next, and to reach new places.' },
  origin: { name: 'Your Own Story', icon: '❦', note: 'What you did in Haven before the road, and why you fight the way you do. Different for each class.' }, // (2.30.0)
  path: { name: 'Path Quest', icon: '⟡', note: 'Where your path’s power comes from, told by whoever taught you. Each is worth about a level and a half.' }, // (2.73.0)
  feature: { name: 'New Content', icon: '✚', note: 'Unlocks something new (a mode, a place, a system). Worth doing once.' },
  story: { name: 'Side Story', icon: '❖', note: 'Someone\'s own story, often with a choice. For the telling, and good rewards.' },
  side: { name: 'Side Quest', icon: '!', note: 'Experience and rewards. Safe to skip.' },
  repeat: { name: 'Repeatable', icon: '↻', note: 'Can be done again for rewards.' },
  special: { name: 'Special Quest', icon: '★', note: 'Brings you something special to keep (a companion). Worth doing early.' }, // (1.20)
  job: { name: 'Job Advancement', icon: '⚜', note: 'Your instructor, by the well in Haven, sets you a trial, and you advance: a new name, and a page of skills with it.' }, // (1.24)
};
const FEATURE = new Set(['starlight' /* (2.57.0) */, 'expedition' /* (2.57.0) it opens a mode: it read as the main story's next step */, 'keepfire' /* (2.53.0) */, 'ringglass', 'ringlast', 'havengrows', 'anvil', 'sleepingblade']); // (1.28) The Anvil opens a feature; (2.21.0) so does the Sleeping Blade (the Spirit Realm): not a step of the main story
/** (2.74.0) The dozen done, and the other half of the test not: they say what is left. (Ko Ko's archer, 12 of 12: "You've not done it yet; I can tell from here.") */
export const JOB1_HALF = {
  warrior: "That's your dozen. Now turn a few of their blows with the blade, as they land. I want to see you stand there and mean it.",
  archer: "Twelve. Good. Slow, though. Three in a row, one after the other, before the first has finished falling.",
  rogue: "Dozen's done, I heard. Loudly. Now let one swing at you, turn it, and answer while it's still surprised.",
  mage: "Twelve, yes, I counted the smoke. Now meet a blow or two with the staff before it lands. A mage who only steps back runs out of floor.",
  ...onS({ mender: "That's the dozen. Now turn a blow or two aside, as they come in. You can't patch anyone up if you're the one on the ground." }),
};
/** (1.91) What each instructor says while the First Job's test is still to do. */
export const JOB1_WAITING = {
  warrior: "A dozen, on the Greenwood Trail, with what you have. I will know if you borrowed courage from somewhere. Go.",
  archer: "Greenwood Trail. A dozen. You've not done it yet; I can tell from here.",
  rogue: "Still here? The Trail's that way. A dozen. Quietly, if you can manage it.",
  mage: "The Greenwood Trail, a dozen of its creatures, and your head kept. Then come and sit.",
  ...onS({ mender: M_WAITING }),
};
export function questCat(q) {
  if (!q) return 'side';
  if (q.repeat) return 'repeat';
  if (q.path) return 'path'; // (2.73.0) sim/pathquests.js
  if (q.origin) return 'origin'; // (2.30.0) a class's own first story
  if (q.job) return 'job'; // (1.24)
  if (q.first) return 'main'; // (1.91) the First Job's test: the trail leads to it
  if (q.second || q.third) return 'job'; // (2.6.8) the 2nd and 3rd Jobs' trials: Job Advancement, not side quests ("Safe to skip")
  if (q.special) return 'special'; // (1.20)
  if (FEATURE.has(q.id)) return 'feature';
  if (q.hallPre) return 'feature'; // (2.14.0) the road to a Boss Hall boss: it opens the fight
  if (q.deepSide) return 'side'; // (2.14.2) the Deep's side quests (Wren's too: not the main story)
  if (q.giver === 'wren' || q.act3 || q.ch2 || ['survey', 'breath', 'deep3', 'deep4', 'deep5'].includes(q.id)) return 'main'; // (1.7) and Chapter 2's
  if (q.side) return 'story';
  if (q.id === 'scarf') return 'story';
  return 'side';
}
{ const P = pathQuests(); for (const id in P) QUESTS[id] = { ...P[id], id }; } // (2.73.0) four for each path
for (const id in QUESTS) QUESTS[id].cat = questCat(QUESTS[id]);
export const QUEST_IDS = Object.keys(QUESTS);

/** What a boss gives when it falls out in the world (see World.bossRewards). */
export const BOSS_LOOT = {
  //        items dropped, their minimum rarity, how many are a step better, odds for the best one
  // (0.32: Immortals only from The Unmade: guaranteed the first time, then 5% for its best piece)
  boss: { items: 3, min: 2, better: 1, top: [0, 0, 0, 55, 35, 10, 0], keys: 1, tickets: 1, first: 4 },
  boss2: { items: 4, min: 3, better: 1, top: [0, 0, 0, 0, 66, 34, 0], keys: 2, tickets: 1, first: 5 },
  boss3: { items: 6, min: 3, better: 2, top: [0, 0, 0, 0, 55, 40, 5], keys: 3, tickets: 2, first: 6 },
  // Act II (0.40): the Herald and the Asker pay like the Unmade, the Asker a little more
  herald: { items: 5, min: 4, better: 2, top: [0, 0, 0, 0, 45, 50, 5], keys: 3, tickets: 2, first: 5 },
  asker: { items: 6, min: 4, better: 2, top: [0, 0, 0, 0, 35, 55, 10], keys: 4, tickets: 3, first: 6 },
  // The Primordials (0.65): a hoard of their own, with a chance at an Immortal (5% at the Cinder, up to 12%);
  // (0.66) the first kill of each gives a random Immortal
  cinder: { items: 5, min: 4, better: 2, top: [0, 0, 0, 0, 45, 50, 5], keys: 3, tickets: 2, first: 6 },
  undertow: { items: 5, min: 4, better: 2, top: [0, 0, 0, 0, 42, 51, 7], keys: 3, tickets: 2, first: 6 },
  rootmother: { items: 6, min: 4, better: 2, top: [0, 0, 0, 0, 38, 53, 9], keys: 4, tickets: 3, first: 6 },
  choir: { items: 6, min: 4, better: 2, top: [0, 0, 0, 0, 35, 55, 10], keys: 4, tickets: 3, first: 6 },
  stillness: { items: 6, min: 4, better: 3, top: [0, 0, 0, 0, 30, 58, 12], keys: 5, tickets: 3, first: 6 },
  // Caelum (0.64): each keeper pays more than the last
  ianitor: { items: 6, min: 4, better: 2, top: [0, 0, 0, 0, 30, 58, 12], keys: 4, tickets: 3, first: 6 },
  arbiter: { items: 6, min: 4, better: 3, top: [0, 0, 0, 0, 25, 60, 15], keys: 4, tickets: 4, first: 6 },
  desiderium: { items: 7, min: 4, better: 3, top: [0, 0, 0, 0, 20, 62, 18], keys: 5, tickets: 4, first: 6 },
  fiat: { items: 8, min: 5, better: 3, top: [0, 0, 0, 0, 0, 75, 25], keys: 6, tickets: 5, first: 6 },
};
Object.assign(BOSS_LOOT, farBossLoot()); // (level 200) the Far Lands' eight

// ============================================================================
// (1.10) Chapter 2, Act II: the Pale Keep (docs/design/chapter-2-act-ii.md). Glimmers in the hero's own voice (young,
// not sure of much), quests, the story's moments, and what the Hounds and the rest say as it goes.
Object.assign(SIGNS, {
  l2_throne1: { map: "throne", spot: [-9, 8], title: "Ash on the white stone", text: "Ash, falling gently from a sky that should be a ceiling. It lands on the white stone and doesn't melt into it. It just sits there, grey on white.\n\nSomeone brought it in with them. Someone who's been waiting here a long time.", id: "l2_throne1" },
  l2_throne2: { map: "throne", spot: [10, -7], title: "A smaller chair", text: "Beside the big throne there's a small one. Child-sized, with a cushion worn flat in the middle.\n\nI sat in it. It fits.\n\nI got up again very fast.", id: "l2_throne2" },
  l2_hollow: { map: "glade", spot: [-20, -12], title: "The hollow, at dusk", text: "The hollow where they found me. When the light goes orange, the air here goes thin, like a page held up to a lamp.\n\nAnd there's a wall. White stone. It wasn't there a moment ago. There's a door in it, and the door is open.\n\nI think it's been waiting for me. I don't know why that makes me want to cry.", id: "l2_hollow" },
  l2_hall: { map: "palekeep", spot: "in", title: "The great hall", text: "A hall of white stone, and a fire that went out a long time ago. This smell. It's the smell from the cloth I woke up with.\n\nMy feet know where the steps are before I see them. I've walked here before. Lots of times. Running, I think.", id: "l2_hall" },
  l2_ballroom: { map: "palekeep", spot: [15, 10], title: "The ballroom", text: "Dancers made of white thread, still turning, still holding hands. Every time they turn, a little more of them comes loose and floats up like dandelion fluff.\n\nThey look happy. I stood in the doorway for a long time. I didn't want to interrupt.", id: "l2_ballroom" },
  l2_portrait: { map: "palekeep", spot: [8, -17], title: "A painting with a hole in it", text: "A painting of a woman in white and gold, holding a baby. Someone cut the baby out. Very carefully, with a very small knife.\n\nThe woman is smiling at the hole. I can't stop looking at her face. I know it. I KNOW it.\n\nWhy can't I remember?", id: "l2_portrait" },
  l2_loomsign: { map: "palekeep", spot: [-15, -12], title: "The Loom", text: "A loom as tall as a house, strung with threads that glow. Some of them run out through the walls and keep going.\n\nOne of them runs into my chest. It doesn't hurt. It feels like holding someone's hand in the dark.\n\nWhen I touch the frame, I remember how to hold a sword properly. Just that. Like someone showed me, a long time ago.", id: "l2_loomsign" },
  l2_rec1: { map: "archive", spot: [-12, 8], title: "A swollen royal register", text: "The five-crowned house of Quintaine ruled Solenne for three hundred years. Forty years ago the Crown's council and the Guild took the throne away from them, \"peacefully,\" the book says.\n\nSomeone has underlined PEACEFULLY three times, hard enough to tear the page.\n\nForty years. The watchtower's been empty for forty years.", id: "l2_rec1" },
  l2_rec2: { map: "archive", spot: [12, -6], title: "The last Quintaine ledger", text: "The last queen of the Quintaines paid for every Telling Glass reading she could find. She wanted an heir who read a nine. She never got one.\n\nThe last line: a daughter, Maelis. \"Read a two.\"\n\nThen nothing at all. A two. Even less than me, and people laughed at my three.", id: "l2_rec2" },
  l2_rec3: { map: "archive", spot: [0, -17], title: "A page in a locked case", text: "A prophecy, or a plan. I can't tell which.\n\n\"Behind the door is what made the old gods. Whoever drinks first wears the crown that does not end. The door will be a child of wishes, and will not know it is a door.\"\n\nA child of wishes. The fog in my head gets very quiet, like it's listening.", id: "l2_rec3" },
  l2_book1: { map: "archive", spot: [-18, -8], title: "A soggy cookbook", text: "Every single recipe calls for \"a pinch of patience.\" The bread one calls for two.\n\nSorrel is going to love this. Sorrel is going to read it out loud. Oh no.", id: "l2_book1" },
  l2_book2: { map: "archive", spot: [18, 9], title: "On Why Sand Stands Up", text: "Chapter One is blank. So is Chapter Two. Chapter Three just says: \"We don't know either.\"\n\nI think the person who wrote this would have liked me.", id: "l2_book2" },
  l2_book3: { map: "archive", spot: [6, 18], title: "A spelling book", text: "A child's spelling book. Inside the cover, a name in big wobbly letters, half washed away: M, then a smudge.\n\nEvery page has the same word practised over and over. CROWN. CROWN. CROWN.\n\nWhoever she was, she wanted it very badly.", id: "l2_book3" },
});
Object.assign(QUESTS, {
  l2_dusk: { giver: "sorrel", level: 100, ch2: true, after: "l_letter", name: "Where the Birds Won't Sing", goal: {"sign": "l2_hollow"}, offer: "You remember the hollow in the glade? Where you were found, where the birds won't sing? Been going back every evening, out of stubbornness, and because there's no social life to speak of.\n\nAt dusk the air there goes thin. Last night there was a line in it, like a hinge.\n\nIt opens for you, not for me. Go and stand there when the sun goes down? I'll be behind you. Quite far behind you.", done: "A wall of white stone. A door. Your face when you saw it.\n\nA year of writing \"the tear is a wound on you\" in the notebook as a joke. Would like it to go back to being a joke, please.\n\nWe're not going in tonight. Rowan's orders. Tomorrow, all of us.", reward: {"exp": 0, "gold": 40000, "keys": 6, "tickets": 8, "dust": 30} },
  l2_keep: { giver: "sorrel", level: 100, ch2: true, after: "l2_dusk", name: "The Keep That Isn't There", goal: {"reach": "palekeep"}, offer: "It's on no map of Lacuna. It isn't there by day. It casts a shadow facing away from the sun.\n\nThessaly has given it a name for her reports: the Pale Keep. She's very proud of it.\n\nThe Waygate can find it now. Asked it nicely. Go in. We'll be right behind you.", done: "You walked straight up the steps without looking. Stepped over the third one, the cracked one, before any of us had seen it.\n\nThis is your house, isn't it.\n\n...It's all right. You don't have to know. It's written down for you, for when you do.", reward: {"exp": 0, "gold": 42000, "keys": 6, "tickets": 8, "dust": 30, "item": 6} },
  l2_apart: { giver: "juni", level: 100, ch2: true, after: "l2_keep", name: "What Comes Apart", goal: {"kill": 10, "enemy": "unwoven"}, twist: {"kind": "parry", "n": 3}, offer: "The thread people. Sorrel calls them the Unwoven. I call them really, really sad.\n\nThey're not angry. Ilse watched one for an hour. It was trying to do up a button it doesn't have any more. But when we get close they come apart and fight, like they can't help it.\n\nTen of them, Rowan says, to clear a path to the inner doors. I'll count. Good at counting, me.\n\nTry turning them aside before you hit them. Three, at least. Ilse thinks they stop for a moment when you do, like they remember something.", done: "Ten. Every one of them made a little sound when it came apart. Like a sigh.\n\nNot crying. There's thread in my eye. There's thread everywhere in here.\n\nThe inner doors are clear. There's somebody standing in front of them. Hasn't moved since we got here.", reward: {"exp": 0, "gold": 44000, "keys": 6, "tickets": 8, "dust": 32, "skein": 60} },
  l2_seneschal: { giver: "rowan", level: 100, ch2: true, after: "l2_apart", name: "No Name at the Door", goal: {"kill": 1, "boss": "seneschal"}, offer: "He's tall, he's made of thread, and he's holding a staff like it's the most important job under the sun. Juni tried to say hello. He asked her name, she told him, and he said she wasn't expected.\n\nThen he looked past her, at you. Asked for yours.\n\nWe all know you don't have one. Whatever he does when you can't answer, we'll be right there. Stay clear of his threads. If one catches you, run till it snaps.", done: "He knelt. Did you see? After all that, he knelt to you, and said one word. \"Highness.\"\n\nThen he said, \"You're late. She is still waiting.\" And he came apart, like the others.\n\nNo idea what to do with that. Don't think you have either. Let's get you out of here and get some food in you. Then we'll think.", reward: {"exp": 0, "gold": 60000, "keys": 8, "tickets": 10, "dust": 40, "item": 6, "skein": 120} },
  l2_loom: { giver: "sorrel", level: 100, ch2: true, after: "l2_seneschal", name: "The Loom", goal: {"weave": true}, offer: "Behind the doors he guarded there's a loom the size of a house. One of its threads runs straight into you. Checked three times, with three different lamps.\n\nWhen you touched it, you remembered how to hold your sword. Not strength. Lacuna's rule still holds: nobody gets more than they're born with. Technique. Something someone taught you, a long time ago.\n\nThe Loom gives those threads back. Take one, weave it into how you fight, and say what it feels like. (Open your gear and choose the Loom.)", done: "A thread of how you used to fight, back in your hands. And more than that: you said your Step feels longer. Like the strings it walks on go further now.\n\nThe Loom can lengthen it. Give it the threads you don't need, unravel them for skeins, and the Step will reach further and land harder.\n\nThe others think you've learned something. Remembered, more like. Being right is nice, but so are they.", reward: {"exp": 0, "gold": 50000, "keys": 6, "tickets": 8, "dust": 36, "skein": 150, "thread": "boss"} },
  l2_archive: { giver: "thessaly", level: 100, ch2: true, after: "l2_loom", name: "The Drowned Archive", goal: {"signs": ["l2_rec1", "l2_rec2", "l2_rec3"], "what": "Read the 3 old records"}, offer: "The man of thread called you Highness. Whose highness, is the question.\n\nThe Crown's old archive went under Brightwater's lake in the great flood. Everyone forgot about it. The Ninth Hand didn't. Someone was sent in last spring. They came back saying \"someone's been reading here\" and wouldn't say anything else.\n\nThree records: the old register, the last ledger of the house that lost the throne, and whatever is in the locked case. Read them. Don't drink the water.", done: "The Quintaines. Of course it's the Quintaines.\n\nForty years ago they lost the throne. Their last heir read a two at the Glass and vanished. And now someone wants a door that is \"a child of wishes\", to reach whatever made the old gods.\n\nThe Unbound's mark is a ring with a gap in it. Under it, on every old stone, a crown with five points. A whole year of staring at it. Embarrassing.", reward: {"exp": 0, "gold": 55000, "keys": 8, "tickets": 10, "dust": 40, "item": 6, "skein": 80} },
  l2_ink: { giver: "corve", level: 100, ch2: true, after: "l2_archive", name: "Ink in the Water", goal: {"kill": 8, "enemy": "inkwraith", "map": "archive"}, twist: {"kind": "thief", "name": "The Page-Eater"}, offer: "Thessaly tells me nothing and that suits everyone. But the Guild has a contract for the archive: something is eating the ink. Pages coming out blank. The ink rises out of the water and walks.\n\nEight of those things, and the board pays. And while you're there, look at what's been read lately. The Guild would like to know who else has a library card.\n\nOne of them's carrying a whole chapter. The Page-Eater, the archivists call it. It runs. Catch it and the book gets its ink back.", done: "Eight, and the ink's lying still again. Good.\n\nThe pages that went blank? All about the same thing. The door, the drinking, the crown that doesn't end. Someone came to read them, then let the ink eat them so nobody else could.\n\nYou're on the Guild's books as rank D now. The Glass still says three. Writing both down is the best part of the week.", reward: {"exp": 0, "gold": 55000, "keys": 8, "tickets": 10, "dust": 40, "skein": 100} },
  l2_follow: { giver: "rowan", level: 100, ch2: true, after: "l2_ink", name: "They Followed Us In", goal: {"kill": 3, "enemy": "spindle", "map": "palekeep"}, twist: {"kind": "leader", "name": "The Thread-Carrier", "affix": "shielded"}, offer: "Juni saw them first. Knights in black and violet, inside the Pale Keep. Unbound. Came in behind us through the hollow, while we were busy with the archive.\n\nSpindle Knights, they call themselves. They're cutting the Loom's threads and carrying them off.\n\nThree of them. Hit them hard, and stay behind me when they rush. That's not worrying. That's an order. ...It's also worrying.\n\nOne's carrying more thread than the rest, and it's made a shield of it. Turn its blow and the shield comes apart.", done: "Three, and the one with the thread. It said something before it went down: \"The Regent is already at the throne.\"\n\nThere's a throne room at the top of the keep. None of us has been up there. Its doors were shut.\n\nThey're open now.", reward: {"exp": 0, "gold": 60000, "keys": 8, "tickets": 10, "dust": 42, "item": 6, "skein": 120} },
  l2_regent: { giver: "thessaly", level: 100, ch2: true, after: "l2_follow", name: "The Regent of Ash", goal: {"kill": 1, "boss": "regent"}, offer: "Maelis Quintaine. The heir who read a two, who walked out of the records forty years ago. She leads the Unbound. She has always led the Unbound.\n\nShe's in the Pale Keep's throne room, sitting on a throne that isn't hers, waiting for you. She'll try to bind you with thread, and she'll try to take what lets you step between things. If she gets her hand on it, parry her and take it back.\n\nThe Ninth Hand would go itself. It isn't good enough, and she knows that. She's waiting for you because she thinks you are.", done: "She's gone. Not dead. Gone, into the door, and she took a thread of you with her. It came out of your chest like a hair caught on a nail.\n\nSorrel's furious. Ilse wants to look at you right now. Juni's asking if you're all right every half minute. Rowan hasn't said a word. He's standing between you and the door.\n\nA home with no name, and a name nobody will tell you. And now someone has a piece of you on the other side.\n\nWe'll get it back. That's not a promise from the Ninth Hand. That's from me.\n\n(End of Chapter 2, Act II.)", reward: {"exp": 0, "gold": 90000, "keys": 12, "tickets": 14, "dust": 60, "item": 6, "skein": 200, "thread": "regent"} },
  l2_library: { giver: "sorrel", level: 100, side: true, after: "l2_archive", name: "Sorrel's Library", goal: {"signs": ["l2_book1", "l2_book2", "l2_book3"], "what": "Find the 3 books worth saving"}, offer: "Thessaly said the Hand has a library. She did NOT say it was underwater.\n\nThree books in the archive are worth a finger. One of the less useful fingers. A cookbook with notes in the margins, a treatise on why sand stands up, and a child's spelling book someone kept for a very long time.\n\nFind them. Carry them flat. They'll be dried page by page if it takes a year.", done: "\"A pinch of patience.\" That's going on a sampler.\n\nThe treatise is blank, which makes it the most honest science book in the house.\n\nAnd the spelling book. CROWN, over and over. Whoever she was, she practised that word until it was all she knew how to spell.\n\nThank you. Truly. Here: skeins. Unravelled my socks for them. Don't tell Ilse.", reward: {"exp": 0, "gold": 40000, "keys": 5, "tickets": 7, "dust": 30, "skein": 100} },
  l2_dance: { giver: "juni", level: 100, side: true, after: "l2_seneschal", name: "The Last Dance", goal: {"sign": "l2_ballroom"}, offer: "There's a ballroom in the Pale Keep with thread people dancing in it. Coming apart a bit more every time they turn.\n\nDon't want to fight them. Just want somebody to watch. Feels like somebody should.\n\nWill you go? I'll come too. Stand at the back.", done: "They finished. Did you see? The music stopped and they bowed, all of them, to the doorway where you were standing. Then they just let go, all at once, and the thread floated up like snow going the wrong way.\n\nSaddest, prettiest thing under the sun. Going to need a minute. And a biscuit.", reward: {"exp": 0, "gold": 38000, "keys": 5, "tickets": 6, "dust": 28, "skein": 60, "thread": "elite"} },
  l2_loose: { giver: "corve", level: 100, side: true, repeat: true, after: "l2_loom", name: "Loose Threads", goal: {"kill": 15, "enemy": "unwoven"}, twist: {"kind": "streak", "k": 5, "gap": 6}, offer: "The Guild's had a run of strange complaints: thread in the river, thread in the bread, a horse wearing a white scarf it definitely didn't own.\n\nIt's coming from the Pale Keep. Fifteen of the Unwoven, and the board pays in whatever you like. Word is you like skeins.\n\nThe board pays extra for tidiness. Five in a row. No loose ends.", done: "Paid in full. The horse has given the scarf back. Come back when the board fills up again. It always does.", reward: {"exp": 0, "gold": 20000, "keys": 2, "tickets": 3, "dust": 20, "skein": 150, "thread": "elite"} },
});
Object.assign(MOMENTS, {
  "l2_dusk:ready": [["", "The sun touches the trees. The hollow goes quiet, quieter than quiet, and the air in front of you folds like cloth."], ["", "White stone, all at once. A wall, a tower, a door standing open. Inside: a cold hall, and a smell of a fire long gone out."], ["sorrel", "Nobody move. Nobody breathe. Nobody... you're walking towards it. Of course you are."], ["juni", "Wait! Wait for us! Rowan, they're going in!"], ["rowan", "Not tonight. Come back. Please. Tomorrow, all of us, with lamps."]],
  "arrive:palekeep": [["", "White stone under your feet. Thread hanging from every arch, moving very slightly, like breath."], ["", "Somewhere deep inside, a music box is playing a tune you don't know. You find that you're humming it."]],
  "l2_seneschal:start": [["", "He stands before the inner doors, tall and patient, a staff of white wood in his hands. His face is thread. His voice is very kind."], ["", "\"Name yourself at the door.\""], ["", "You open your mouth. Nothing is there. There has never been anything there."], ["", "\"Then you are not expected.\" The threads of his sleeves lift, and reach for you."]],
  "l2_seneschal:ready": [["", "The Seneschal sinks to one knee. His threads are loose now, and drifting. He bows his head to you, very low."], ["", "\"Highness. You're late.\" A breath. \"She is still waiting.\""], ["", "He comes apart, all at once, and the doors behind him swing open on their own."], ["juni", "Highness? HIGHNESS? Did everyone hear that? Rowan, did you hear that?"], ["ilse", "Let's see you. ...Shaking again. That's allowed. It's still allowed."]],
  "l2_loom:ready": [["", "The thread settles into you. Your hands remember a grip, a turn of the wrist, a lesson in a courtyard of white stone."], ["", "And the strings you walk when you Step go a little further than before. Into the dark, and out the other side."], ["sorrel", "Technique, not power. Remembered, not given. That's going in the notebook. Underlined."]],
  "l2_regent:start": [["", "The throne room is open to the sky. Ash is falling, very gently, on a throne of white stone. A woman in grey sits on it as if she was born there."], ["", "\"So you're the door.\" Maelis Quintaine looks you over, the way you look at a key. \"Smaller than I hoped. They always are.\""], ["", "\"I read a two, you know. They laughed. Then they took my mother's crown and called it peace.\""], ["", "\"Behind you is what made the old gods. I don't want to be a god. I just want them to stop laughing.\" She stands. \"Hold still.\""]],
  "l2_regent:ready": [["", "Maelis staggers. She doesn't fall. She laughs, and puts her hand flat against your chest, and pulls."], ["", "Something comes out of you like a hair caught on a nail: one bright thread, long and thin. She winds it round her finger."], ["", "\"That will do.\" Behind the throne the air folds open. She steps backwards through it, still smiling, and is gone."], ["rowan", "Hounds! On me! ...She's gone. She's gone. Are you hurt? Look at me. Are you hurt?"], ["sorrel", "She took a thread. Of you. Out of you. No idea what that means, and not knowing is the worst part."]],
});
NPCS.rowan.greetBy = [...(NPCS.rowan.greetBy || []), ...[["l2_seneschal", "Morning. A whole year of 'the stranger'. Not starting on 'Highness' now. Unless you want it? Do you? ...No. Sun's mercy. What do you need?"], ["l2_regent", "Keep looking at that door. Every blink, checking it's shut. What do you need?"]]];
NPCS.ilse.greetBy = [...(NPCS.ilse.greetBy || []), ...[["l2_keep", "Came back from that keep with dust on your boots that's no sand of ours. Sit. Let's look at you."], ["l2_regent", "Show me where she pulled it. ...No mark. Nothing. That's worse than a mark, if you ask a healer."]]];
NPCS.juni.greetBy = [...(NPCS.juni.greetBy || []), ...[["l2_seneschal", "Highness Stranger. Stranger Highness. I'm trying them out. Neither of them's very good.\n\nWhat's up?"], ["l2_regent", "I'm fine. I'm fine! I'm just going to stand here. Next to you. For a bit.\n\nWhat's up?"]]];
NPCS.sorrel.greetBy = [...(NPCS.sorrel.greetBy || []), ...[["l2_loom", "Bring me any thread you won't use. I'm making a chart. It's a very important chart. No, you can't see it yet."], ["l2_regent", "A thread of you, on the other side. Which means there's a way across that she knows and we don't. I intend to fix that."]]];
NPCS.corve.greetBy = [...(NPCS.corve.greetBy || []), ...[["l2_ink", "Rank D. Earned by deeds. The capital's sent three letters about it. I've framed them."]]];
NPCS.thessaly.greetBy = [...(NPCS.thessaly.greetBy || []), ...[["l2_archive", "The Quintaines. I should have seen it. Don't tell anyone I said that. I'm not here."], ["l2_regent", "She'll come back. People who wait forty years don't stop at one. Neither do we."]]];

// ============================================================================
// (1.11) Chapter 2, Act III: the Seam (docs/design/chapter-2-act-iii.md). Glimmers in the hero's own voice, quests,
// moments, and what the Hounds say as it goes.
Object.assign(SIGNS, {
  l3_doorsign: {"map": "throne", "spot": [0, -14], "title": "The door that won't shut", "text": "The door behind the throne is still open. Sorrel tried to close it. Rowan tried. Juni pushed with her whole back.\n\nI put my hand on it and it moved, a little. Like it knew me. But it still won't shut.\n\nOn the other side there's a thin, bright line in the air. It's the same colour as the thread she pulled out of me.", "id": "l3_doorsign"},
  l3_officials: {"map": "seam", "spot": [-14, 10], "title": "People at a door", "text": "Grown-ups in fine coats, stopped in the middle of whispering. Every one of them has a hand cupped to an ear, leaning towards the same door.\n\nTheir faces aren't angry. They're hungry. Like the door has something behind it they want very badly.\n\nI don't like standing near them. I keep feeling like they're about to turn round and look at me.", "id": "l3_officials"},
  l3_bed: {"map": "seam", "spot": [13, -11], "title": "A small bed", "text": "A little bed in a room of white stone, with a cloth folded on the pillow. The same white cloth I woke up with.\n\nThe blanket is still pressed down at the edge, where somebody sat for a long time, holding a hand that isn't there any more.\n\nThe bed is empty. The dent in the pillow is exactly my size.\n\nI didn't cry. I just sat on the floor for a bit.", "id": "l3_bed"},
  l3_light: {"map": "seam", "spot": [2, 19], "title": "Light coming down the mountain", "text": "Through a window: a mountain, and light coming down it like a wave. It's stopped halfway, bright as morning, frozen mid-fall.\n\nEveryone in the street is looking up at it. Nobody's running. I don't think they knew to.\n\nI know what happens next. I don't know how I know. I really wish I didn't.", "id": "l3_light"},
  l3_pacing: {"map": "lastmoment", "spot": [-11, 7], "title": "Footprints in the shining ash", "text": "Footprints in the ash, going back and forth. Back and forth. Hundreds of times, in the same little path, between here and the woman at the end.\n\nSomeone has been waiting in here too. Pacing. Practising something.\n\nThe prints have pointed heels, like Maelis's boots. I'd know those boots anywhere now.", "id": "l3_pacing"},
  l3_ash: {"map": "seam", "spot": [-19, -6], "title": "Ash that doesn't fall", "text": "Little grey flakes, hanging in the air at the height of my face. I blew on one. It moved a finger's width and stopped again.\n\nI've been trying not to breathe them in. Ilse says that's very sensible. Juni says they look like stars that got tired.", "id": "l3_ash"},
  l3_queen: {"map": "lastmoment", "spot": [0, -16], "title": "The woman in white and gold", "text": "She's standing at the end of everything with her eyes shut and both hands out, like she's holding a door closed against the whole world.\n\nIt's her. The woman from the painting.\n\nI said hello. She didn't hear me. I think she's been holding this moment for so long she's forgotten how to let it go.\n\nShe's still waiting. I think she's waiting for me.", "id": "l3_queen"},
});
Object.assign(QUESTS, {
  l3_door: {"giver": "sorrel", "level": 100, "ch2": true, "after": "l2_regent", "name": "The Door Won't Shut", "goal": {"sign": "l3_doorsign"}, "offer": "Maelis went through the door behind the throne, and it hasn't closed since. We've tried. Rowan tried quite hard, and then pretended he hadn't.\n\nThere's a theory, and it's a hateful one. The door is open because part of you is on the other side. The thread she took.\n\nGo and put your hand on it. If the theory's right, it'll know you. If it's wrong, a page of this notebook gets eaten. A small page.", "done": "It knew you. Of course it knew you.\n\nSo: a door that stays open as long as a piece of you is through it. Which means the only way to shut it is to go and get that piece back.\n\nThe notebook stays whole. Every page. Rowan's going to want to talk to you.", "reward": {"exp": 0, "gold": 60000, "keys": 8, "tickets": 10, "dust": 40, "skein": 120}},
  l3_through: {"giver": "rowan", "level": 100, "ch2": true, "after": "l3_door", "name": "Through", "goal": {"reach": "seam"}, "offer": "Sorrel says the door won't close till you get back what Maelis took. Been turning it over all night, and there's no way round it.\n\nSo here's how it goes. The Hounds go through together, or nobody goes. You don't put one foot past that door before I do.\n\n...That's not worrying. Fine. It is. Walk with me.", "done": "Everything's stopped. The ash. The fire. Those people. Like walking into a painting somebody forgot to finish.\n\nStay close. If anything here starts moving, I want to see it before it sees you.", "reward": {"exp": 0, "gold": 62000, "keys": 8, "tickets": 10, "dust": 40, "item": 6, "skein": 120}},
  l3_held: {"giver": "ilse", "level": 100, "ch2": true, "after": "l3_through", "name": "Held Still", "goal": {"kill": 11, "enemy": "stilled"}, "twist": {"kind": "riposte", "n": 3}, "offer": "Sat with one of the people here for an hour. Listened for a heartbeat. There was one. Just one, and then nothing, and then another, a long time later.\n\nThey're not dead. They're waiting for the next second, and it never comes. Go near and it's like it hurts them, and they lurch at you.\n\nWhen you strike them, their second finally arrives. They finish what they were doing, and they rest. Eleven of them, between here and the clock. Be gentle with them. As gentle as anyone can be with a sword.\n\nWhen one lurches, turn it and answer at once. Three like that. Quick is kinder.", "done": "One of them finished a sentence. Out loud, after who knows how long. \"...and then we'll go home.\" Then she lay down and closed her eyes.\n\nI'm all right. Healers see people rest all the time.\n\nNever been this glad about it, that's all.", "reward": {"exp": 0, "gold": 64000, "keys": 8, "tickets": 10, "dust": 42, "skein": 140}},
  l3_clockless: {"giver": "juni", "level": 100, "ch2": true, "after": "l3_held", "name": "Every Moment at Once", "goal": {"kill": 1, "boss": "clockless"}, "offer": "There's a thing in the middle of the Seam with a clock where its face should be. No hands on the clock. No numbers. It just stands there going tick. Tick. TICK.\n\nCounted. Every five seconds. And whenever it swings at you, the swing doesn't happen. It just waits, glowing on the floor, until the tick. Then everything happens at once!\n\nSo don't watch the arm. Watch the floor, and count with me. And the moment it ticks, hit it as hard as you can: it has to wind itself back up. Very good at counting, me.", "done": "It stopped ticking. And then, all over the Seam, really quietly, all the other clocks started.\n\nThat was you. That was us! Did you hear them?\n\nGoing to remember that sound forever. Tick. Tick. In a nice way now.", "reward": {"exp": 0, "gold": 80000, "keys": 10, "tickets": 12, "dust": 50, "item": 6, "skein": 200, "thread": "boss"}},
  l3_patterns: {"giver": "sorrel", "level": 100, "ch2": true, "after": "l3_clockless", "name": "Patterns", "goal": {"pattern": true}, "offer": "The chart is finished. The very important chart. You may now see the chart.\n\nWeave the same kind of thread onto two of your skills and they start talking to each other. Two keen threads make all of you a little keener. Put the same kind on all four, and it becomes a habit, a whole way of fighting.\n\nTechnique has a shape. Calling it a Pattern. Weave one and say if the chart's right. (The Loom shows your Patterns. Green means it's on.)", "done": "Right! So rarely right this quickly. Let me enjoy it.\n\nAlso: the Loom will mend now, if you ask it. Three threads you don't need, the same rarity, and some Skeins, and it twists them into one better one. Three of my socks went that way. It worked. The socks are gone, but it worked.", "reward": {"exp": 0, "gold": 60000, "keys": 8, "tickets": 10, "dust": 40, "skein": 160, "thread": "elite"}},
  l3_fire: {"giver": "thessaly", "level": 100, "ch2": true, "after": "l3_patterns", "name": "What the Fire Was", "goal": {"signs": ["l3_officials", "l3_bed", "l3_light"], "what": "Look into the 3 held moments"}, "offer": "The Ninth Hand has one rule for old places. Don't just fight through them. Read them.\n\nThe Seam isn't a place. It's one day, held still. Votum's last day. And if it's held, then everything that happened on it is still there to see.\n\nThree moments, Juni says, that the light seems to gather around. Look at them. Then come and say what you saw. Take your time with it.", "done": "Grown-ups at a door, wanting. A small bed, empty. And light coming down a mountain, with nobody running.\n\nThat story's known here. Pieces of it, from the Drowned Archive, in pages the ink hadn't eaten yet. The court wanted the heir gone, so badly that the wanting itself made the child sick. And somebody made a wish to save them.\n\nYou don't need to say anything. Just going to stand here a moment, if that's all right.", "reward": {"exp": 0, "gold": 66000, "keys": 8, "tickets": 10, "dust": 44, "item": 6, "skein": 140}},
  l3_knights: {"giver": "corve", "level": 100, "ch2": true, "after": "l3_fire", "name": "Knights in the Seam", "goal": {"kill": 6, "enemy": "spindle", "map": "seam"}, "twist": {"kind": "leader", "name": "Maelis's Second", "affix": "vampiric"}, "offer": "Maelis didn't go through alone. Ten of her Spindle Knights followed her in, and they're guarding the way to the last of it, wherever that is.\n\nThe Guild doesn't take contracts in places that aren't on any map. An exception's been made. Several, today.\n\nSix, and her Second. Then the road's yours.\n\nHer Second leads them. It drinks from every blow it lands, so don't let it land many.", "done": "Six, and her Second, and the way's open. There's one moment left at the far end of the Seam. The knights called it the Last Moment, like it was a place.\n\nShe's in there. Rowan's already standing by the door, very politely not going through it without you.", "reward": {"exp": 0, "gold": 70000, "keys": 8, "tickets": 10, "dust": 46, "item": 6, "skein": 160}},
  l3_maelis: {"giver": "rowan", "level": 100, "ch2": true, "after": "l3_knights", "name": "The Last Moment", "goal": {"kill": 1, "boss": "threadbearer"}, "offer": "She's in there with your thread wound round her finger. Sorrel thinks she can stop time with it. Your Step, stolen and turned round.\n\nIf she stops time on you, you won't be able to move. Don't panic. Wait for it to start again and parry the instant it does. And if your Step's ready, Sorrel thinks you can Step right inside her stopped moment, and cut it open from the inside.\n\nTried to go in first. Couldn't. The Last Moment only lets in the one it's waiting for, and that isn't me. Hate it. I'll be at the door the whole time. Go and get it back.", "done": "Got it back. It shows. You're standing the way you used to, before she took it.\n\nAnd the woman at the end, in white and gold. No need to explain. Your face said enough.\n\nWe'll find a way to her. All of us, together. That's not a promise from the Ninth Hand. That's from me.\n\n(End of Chapter 2, Act III.)", "reward": {"exp": 0, "gold": 110000, "keys": 14, "tickets": 16, "dust": 70, "item": 6, "skein": 300, "thread": "regent"}},
  l3_mended: {"giver": "ilse", "level": 100, "side": true, "after": "l3_patterns", "name": "Mended", "goal": {"mend": true}, "offer": "Sorrel says the Loom can mend now. Three loose threads, twisted into one stronger one.\n\nWould like to see that. A whole life of stitching things back together, and not once has one come out stronger than it started.\n\nMend something, and show me?", "done": "Stronger than it started. Look at that.\n\nThank you. Needed to see something come back better today.", "reward": {"exp": 0, "gold": 40000, "keys": 5, "tickets": 7, "dust": 30, "skein": 120, "thread": "elite"}},
  l3_clocks: {"giver": "corve", "level": 100, "side": true, "repeat": true, "after": "l3_clockless", "name": "Stopped Clocks", "goal": {"kill": 15, "enemy": "stilled"}, "twist": {"kind": "many", "n": 3, "k": 3}, "offer": "The Seam keeps catching people's seconds and holding on to them. Every one you let go makes it a little quieter in there.\n\nFifteen of the Stilled, and the board pays in Skeins and thread. It always has a few more.\n\nThey stand close, waiting. Let three go at once, a few times, and the Seam quiets faster.", "done": "Paid in full. Come back when the board fills up. In the Seam, it always does.", "reward": {"exp": 0, "gold": 22000, "keys": 2, "tickets": 3, "dust": 22, "skein": 180, "thread": "elite"}},
});
Object.assign(MOMENTS, {
  "l3_door:ready": [["", "You put your hand flat on the door. It's warm, and it shivers, very slightly, like a cat being stroked."], ["", "Through the gap, a bright line hangs in the air: thin as a hair, the colour of your Step."], ["sorrel", "It knows you. Right again. There'll be insufferable gloating later, but not now."]],
  "arrive:seam": [["", "Stone the colour of old paper. Fire caught mid-flicker in every lamp. Ash hanging in the air like a held breath."], ["", "People everywhere, stopped in the middle of things: a step, a word, a hand reaching for a door."], ["", "Somewhere far ahead, very slowly: tick."], ["rowan", "Hounds. Nobody touch anything. ...Juni. Juni, put it down."], ["juni", "It was just a leaf! It was floating! ...Sorry."]],
  "l3_clockless:start": [["", "It turns towards you without turning, the way a clock face is always facing you."], ["", "No hands. No numbers. Only the sound: tick. And around you, on the floor, small lights begin to fill."], ["juni", "Don't watch its arms! Watch the floor! One... two... three..."], ["juni", "And right after it ticks, hit it! It has to wind itself back up, and it can't do anything while it does!"]],
  "l3_clockless:ready": [["", "The Clockless stops between two ticks. Its brass face cracks down the middle, quietly, like ice on a pond."], ["", "And all across the Seam, faintly, the other clocks start again."], ["juni", "Do you hear that? DO YOU HEAR THAT?"], ["ilse", "We hear it, Juni. We hear it."]],
  "arrive:lastmoment": [["", "The last held moment of all is very quiet. The ash here doesn't hang. It shines."], ["", "At the far end, a woman in white and gold stands with her eyes shut and both hands raised, as if holding shut a door the size of the sky."]],
  "l3_maelis:start": [["", "Maelis stands between you and the woman in white and gold, winding your thread round and round her finger."], ["", "\"Do you know what this is? It's the Step. Your Step. With it I can walk between seconds.\" She smiles. \"I've been practising.\""], ["", "\"The wish is long gone, you know. You gave it back. She's held this moment anyway, longer than anyone remembers, with nothing but her own two hands.\" Maelis lifts her hand. \"Let's see how you like being held.\""]],
  "l3_maelis:ready": [["", "Maelis stumbles. Your thread slips off her finger and comes back to you like a sigh: into your chest, warm, and the strings you walk go further than ever."], ["", "She looks past you at the woman in white and gold, and something on her face gives way. \"I only wanted them to stop laughing,\" she says, very quietly."], ["", "Then she steps backwards into the held light, and is still."], ["", "The woman in white and gold doesn't open her eyes. But her hands, very slightly, relax."], ["", "She is still waiting."]],
});
NPCS.rowan.greetBy = [...(NPCS.rowan.greetBy || []), ...[["l3_through", "The Seam, then. Stopped asking if you're sure. Asking if you've eaten instead. Have you? What do you need?"], ["l3_maelis", "Got your Step back. Standing like yourself again. Hard not to notice. What do you need?"]]];
NPCS.ilse.greetBy = [...(NPCS.ilse.greetBy || []), ...[["l3_held", "When it's quiet, that one heartbeat's still there. Not a bad sound. Sit down, let's look at you."]]];
NPCS.juni.greetBy = [...(NPCS.juni.greetBy || []), ...[["l3_clockless", "Tick. Tick. Can't stop doing it. Sorrel says it's a habit now. What's up?"], ["l3_maelis", "She's holding the door closed. The lady at the end. She looks so tired. We're going to help her, right? ...Right. What's up?"]]];
NPCS.sorrel.greetBy = [...(NPCS.sorrel.greetBy || []), ...[["l3_patterns", "The chart has a second page now. Don't ask what's on it. Fine, ask. No, don't."], ["l3_maelis", "All that time, holding one moment. Been trying to work out how long. The numbers don't help. Doing them anyway."]]];
NPCS.corve.greetBy = [...(NPCS.corve.greetBy || []), ...[["l3_knights", "The Guild's rules don't cover places that aren't on maps. I've written some. You're in most of them."]]];
NPCS.thessaly.greetBy = [...(NPCS.thessaly.greetBy || []), ...[["l3_fire", "Read about that day in pages the ink had half eaten. Never thought to stand in it. Don't mind me."], ["l3_maelis", "Maelis is held now, at the edge of it. Waiting, like everyone else in there. I didn't expect to feel sorry for her."]]];

// ============================================================================
// (Act IV, part one, on the act-iv branch: docs/design/chapter-2-act-iv.md) The Loosening: the parts that hold for any
// of the three endings. The ending itself (the last three quests) waits on Ko Ko's choice.
Object.assign(SIGNS, {
  l4_snow: {"map": "loosening", "spot": [-16, 9], "title": "Ash, falling", "text": "The ash falls now. Slowly. It lands on my sleeve and stays there, grey, and then it's just ash.\n\nJuni's trying to catch it on her tongue. Ilse has told her not to four times.", "id": "l4_snow"},
  l4_crowd: {"map": "loosening", "spot": [14, -10], "title": "A crowd behind the wall", "text": "If I put my ear to the light at the far end, I can hear people. Hundreds of them. Not talking, exactly. Wanting. All at once, like a market that's lost its voice.\n\nI took my ear away very fast.", "id": "l4_crowd"},
  l4_wall: {"map": "loosening", "spot": [2, -19], "title": "A wall made of her", "text": "Up close, the light at the far end isn't a wall. It's her. Her shape, stretched out thin, like a sheet held up against the wind.\n\nShe's been holding it so long, she's become the thing she's holding.", "id": "l4_wall"},
  l4_hands: {"map": "loosening", "spot": [-12, -15], "title": "Her hands", "text": "Her hands are shaking now. Just a little. They weren't before.\n\nI don't know if that's because she's tired, or because I'm here. I'm scared it's both.", "id": "l4_hands"},
});
Object.assign(QUESTS, {
  l4_morning: {"giver": "rowan", "level": 100, "ch2": true, "after": "l3_maelis", "name": "Morning in the Seam", "goal": {"reach": "loosening"}, "offer": "Juni went back through the door this morning, because nobody can stop Juni. She came running back out.\n\nThe ash in the Seam is falling. Slow, like snow that's forgotten it's allowed to. Something changed in there when you took your thread back.\n\nWant to see it with you before anything else does. Walk with me.", "done": "It's moving. All of it, a little. The fire flickers. The Stilled blink.\n\nAnd there's a sound from the far end, behind her. Like a crowd on the other side of a wall.\n\nStay close.", "reward": {"exp": 0, "gold": 70000, "keys": 8, "tickets": 10, "dust": 46, "skein": 160}},
  l4_steps: {"giver": "juni", "level": 100, "ch2": true, "after": "l4_morning", "name": "Footsteps", "goal": {"kill": 9, "enemy": "remembered"}, "twist": {"kind": "streak", "k": 4, "gap": 6}, "offer": "There are new people out in the Loosening, where the ash is falling. Not the Stilled. These ones move, and they walk exactly where you walked. EXACTLY. Watched one follow your footprints round a pillar twice.\n\nSorrel calls them the Remembered. If one's behind you, don't stop, and don't go back the way you came. Where you've just been is where it hits.\n\nNine of them. I'll count.\n\nAnd don't stop between them either. Four in a row, quick, before they find your footsteps.", "done": "Nine. You never stopped once! Got so proud I forgot to count properly.\n\nIt was nine. Probably ten.", "reward": {"exp": 0, "gold": 72000, "keys": 8, "tickets": 10, "dust": 46, "skein": 170}},
  l4_behind: {"giver": "thessaly", "level": 100, "ch2": true, "after": "l4_steps", "name": "The Thing Behind", "goal": {"signs": ["l4_crowd", "l4_wall", "l4_hands"], "what": "Look at the far end's light from 3 places"}, "offer": "Things are coming through from behind her. Small ones, so far. They don't fight like the Unbound, and they don't fight like the Stilled. They fight like they've never had to before.\n\nBetter to know what's behind that wall before it knows what we are. There are three places where the light bends, near the far end. Look at them.", "done": "A crowd behind a wall. A wall made of her. And her hands, shaking now.\n\nWhatever is back there has been pushing on her for a very long time. And she has been pushing back, the whole time, with nobody to help.\n\nThat last part, at least, we can change.", "reward": {"exp": 0, "gold": 74000, "keys": 8, "tickets": 10, "dust": 48, "item": 6, "skein": 170}},
  l4_first: {"giver": "corve", "level": 100, "ch2": true, "after": "l4_behind", "name": "The First Through", "goal": {"kill": 1, "boss": "orison"}, "offer": "The Guild has a word for the first of anything to get past a wall: a first-through. Something came through whole this morning. Big.\n\nWherever you were standing a moment ago, things fall. It doesn't even look. Rowan says keep walking. Keep walking and hit it, says the Guild. The board agrees with the Guild.", "done": "First through, first down. The board's paid.\n\nOrison, it says in the ledger now, because Thessaly says that's what the old books called it. A prayer. Better if it had stayed one.", "reward": {"exp": 0, "gold": 95000, "keys": 12, "tickets": 14, "dust": 60, "item": 6, "skein": 250, "thread": "regent"}},
  l4_fourth: {"giver": "sorrel", "level": 100, "ch2": true, "after": "l4_first", "name": "The Fourth Thread", "goal": {"pattern": 4}, "offer": "When Orison fell, the Loom gave you a fourth place for a thread. Measured it twice.\n\nA Pattern on two skills is a habit. On all four, says the very important chart, it becomes a way of standing.\n\nWeave one kind of thread into all four of your skills. Curious what you look like when you fight in one shape.", "done": "There. You look... settled. Like someone who knows exactly what they're doing, which is a look nobody in Sunmere has ever managed.\n\nThe chart's getting a third page.", "reward": {"exp": 0, "gold": 70000, "keys": 8, "tickets": 10, "dust": 46, "skein": 200, "thread": "elite"}},
});
Object.assign(MOMENTS, {
  "arrive:loosening": [["", "The Seam is moving. Not much. A flame flickers after all this time. A Stilled courtier slowly finishes a step."], ["", "The ash is falling, like late snow. And from the far end, behind the woman in white and gold, comes a sound like a crowd on the other side of a wall."], ["juni", "It's snowing! It's... ash. It's ash snowing. Is that bad? Rowan, is that bad?"], ["rowan", "Stay close. All of you."]],
  "l4_first:start": [["", "It comes through the light at the far end, folding itself out like a letter. It has no face, only a thin ring of light above where one should be. Its hands are pressed together, the way you'd hold them to ask for something."], ["", "Where you stand, it watches. Where you stood, it remembers."], ["corve", "Keep moving. Hit it when you can. That's the whole plan, and the Guild is very proud of it."]],
  "l4_first:ready": [["", "Orison folds back into the light, hands still pressed together. The sound behind the wall goes quiet for a moment, as if it's listening."], ["", "Far away, on the Loom in the Pale Keep, a fourth string goes taut."], ["sorrel", "Feel that? The Loom. Something's opened. Going to look. Nobody stop me. ...Somebody come with me."]],
});
NPCS.rowan.greetBy = [...(NPCS.rowan.greetBy || []), ...[["l4_morning", "It's moving in there now. Better or worse, who knows. Watching it anyway. What do you need?"]]];
NPCS.juni.greetBy = [...(NPCS.juni.greetBy || []), ...[["l4_steps", "Started walking in circles everywhere, just in case. Ilse says it's exhausting to watch. What's up?"]]];
NPCS.thessaly.greetBy = [...(NPCS.thessaly.greetBy || []), ...[["l4_behind", "Something has been pushing on that wall for longer than our kingdom has had a name. I'd like to know its name."]]];
NPCS.corve.greetBy = [...(NPCS.corve.greetBy || []), ...[["l4_first", "Orison. The board's started a new column for things from behind the wall. I'd like it to stay short."]]];
NPCS.sorrel.greetBy = [...(NPCS.sorrel.greetBy || []), ...[["l4_fourth", "Page three of the chart is just a drawing of you standing very still, looking competent. It's my favourite page."]]];

// (Act IV, the ending: Ko Ko asked for mystery over a clear-cut answer. One thing is answered (she lets go); more is opened.)
Object.assign(SIGNS, {
  l4_held: {"map": "lastmoment", "spot": [9, 12], "title": "Maelis, held", "text": "Maelis is standing very still at the edge of the light, one hand still raised. Her lips are moving. Very slowly, a word every few breaths.\n\nI put my ear close.\n\n\"It isn't a god behind there. It's a question. Whoever answers it first...\"\n\nThen she stops, in the middle of the sentence, like the moment caught hold of her again. I waited a long time. She didn't finish.", "id": "l4_held"},
  l4_far1: {"map": "holding", "spot": [-10, 8], "title": "The other side of her", "text": "From here I can see the wall from behind. It's her, stretched thin as paper, and on the other side there are shapes pressing against it. Hands, maybe. Or the shape hands make when they want something very badly.\n\nI don't think they're angry. I think they've been waiting too.", "id": "l4_far1"},
  l4_far2: {"map": "holding", "spot": [11, -9], "title": "A ribbon", "text": "A ribbon of white and gold on the floor, the same cloth I woke up with. It's tied in a bow, very neatly, like someone did it for a child.\n\nI put it in my pocket. I don't know why. It felt like it was meant for me.", "id": "l4_far2"},
});
Object.assign(QUESTS, {
  l4_maelis: {"giver": "ilse", "level": 100, "ch2": true, "after": "l4_fourth", "name": "What Maelis Wanted", "goal": {"sign": "l4_held"}, "offer": "Maelis is still in there, at the edge of the last moment, held like everyone else. Went to look at her. She's not hurt. She's... stuck, mid-thought.\n\nShe's trying to say something, by the look of her. Knows more about what's behind that wall than any of us. Go and listen. Be kind about it. Whatever she did, she's been very alone for a very long time.", "done": "\"It isn't a god. It's a question. Whoever answers it first.\" And then nothing.\n\nA healer's whole life, and you learn what someone sounds like when they're warning you about something they couldn't stop themselves.\n\nShe didn't finish. Maybe she couldn't. Maybe she didn't want to.", "reward": {"exp": 0, "gold": 70000, "keys": 8, "tickets": 10, "dust": 46, "skein": 170}},
  l4_kept: {"giver": "rowan", "level": 100, "ch2": true, "after": "l4_maelis", "name": "What She Kept", "goal": {"kill": 1, "boss": "weight"}, "offer": "Past the last moment there's a place where she holds the wall. Sorrel calls it Where She Holds, because Sorrel is no good at names. The thing on the other side has started pushing through.\n\nWe don't know what it is. Thessaly doesn't, and she knows everything. It fights with everything we've seen in that keep: threads, the floor coming apart, the ticking, your own footsteps.\n\nBut she's helping. When it shuts itself away, light opens on the floor. Stand in it. That's her, holding the door for you this time.", "done": "It went back through. Not gone. Back.\n\nAnd she opened her eyes. Just for a moment. Looked straight at you.\n\nGo to her. We'll wait here. ...Meant it. We'll wait.", "reward": {"exp": 0, "gold": 120000, "keys": 14, "tickets": 16, "dust": 70, "item": 6, "skein": 300, "thread": "regent"}},
  l4_letgo: {"giver": "rowan", "level": 100, "ch2": true, "after": "l4_kept", "name": "Letting Go", "goal": {"sign": "l4_far2"}, "offer": "She's still there, holding the wall, but she's tired. You can see it from the door.\n\nNobody can tell you what to do. Not me, not Thessaly, not the Ninth Hand. All anyone knows is she looked at you, and nobody else.\n\nThere's something on the floor near her. Go and see.", "done": "We waited at the door, like we said. Saw the light go out.\n\nWhen it came back, she wasn't there. Nobody saw her go. Juni swears she heard someone laugh, very soft, like they'd been holding their breath for years.\n\nAnd Maelis's footprints, in the ash. They go across the floor to where she stood. And they stop.\n\nThe door behind the throne closed on its own. Thessaly went straight to the archive, and came back very pale. There's a page in the locked case that wasn't there before. She won't say what it says.\n\nWe're going home. All of us. That part's sure.\n\n(End of Chapter 2.)", "reward": {"exp": 0, "gold": 150000, "keys": 16, "tickets": 20, "dust": 90, "item": 6, "skein": 400, "thread": "regent"}},
});
Object.assign(MOMENTS, {
  "arrive:holding": [["", "Past the last moment, the floor is pale and bare. In front of you stands the woman in white and gold, eyes shut, arms raised, holding a wall that is made of light, and of her."], ["", "On the other side of it, something leans. Not a face. A weight. The wall bends towards you, very slightly."], ["juni", "(from the door, very quietly) Rowan. Rowan, it's coming through."]],
  "l4_kept:start": [["", "The wall gives, just a little, and something comes through the gap the way smoke comes under a door."], ["", "It has no face. It has hands, a great many, pressed outward, as if it had been pushing for so long it forgot how to do anything else."], ["", "Behind you, the woman in white and gold does not open her eyes. But on the floor near your feet, a pool of light opens. Waiting."]],
  "l4_kept:ready": [["", "The Weight sinks back through the wall, hands last. The wall closes over it, smooth again."], ["", "And the woman in white and gold opens her eyes."], ["", "She looks at you. Only at you. Her mouth moves, and you know the word, though you will never quite be able to say it afterwards."], ["", "Your name."]],
  "l4_letgo:ready": [["", "You pick up the ribbon. When you look up, she's watching you, and her hands are shaking."], ["", "You don't remember deciding. You just say it: you can stop now. It's all right. You can let go."], ["", "She smiles. It's the smile from the painting."], ["", "Then the light goes out, gently, like a breath let go."], ["", "When it comes back, she isn't there."], ["", "Far away, in a room of white stone in the Pale Keep, nobody sees the painting change: the hole is gone. The woman holds a baby in her arms again. Its face is turned away."]],
});
NPCS.ilse.greetBy = [...(NPCS.ilse.greetBy || []), ...[["l4_maelis", "She said it was a question. Who asked it, though? Sit. Let's look at you."]]];
NPCS.ilse.greetBy = [...(NPCS.ilse.greetBy || []), ...[["l4_letgo", "Everyone came home. Counted at the gate, and again at supper. ...Every time, one more than there were. Sit down. Let's look at you."]]]; // (1.12.1)
NPCS.rowan.greetBy = [...(NPCS.rowan.greetBy || []), ...[["l4_letgo", "Morning. Have you eaten? ...No? Me neither. Let's fix that before Ilse finds out. What do you need?"]]];
NPCS.thessaly.greetBy = [...(NPCS.thessaly.greetBy || []), ...[["l4_letgo", "I'm not going to tell you what the page says. Not yet. Partly because I don't understand it. Mostly because I do."]]];
NPCS.juni.greetBy = [...(NPCS.juni.greetBy || []), ...[["l4_letgo", "I definitely heard someone laugh. Definitely! Ilse says it was the wind. There's no wind in there. What's up?"]]];
NPCS.sorrel.greetBy = [...(NPCS.sorrel.greetBy || []), ...[["l4_letgo", "New notebook. The first page just says \"who answers it first?\" It's in my handwriting. Don't like that."]]];
// (the id lists above were made before Act II's glimmers and quests were added: bring them up to date)
for (const id of Object.keys(SIGNS)) if (!SIGN_IDS.includes(id)) SIGN_IDS.push(id);
for (const id of Object.keys(QUESTS)) if (!QUEST_IDS.includes(id)) { QUESTS[id].id = id; QUESTS[id].cat = questCat(QUESTS[id]); QUEST_IDS.push(id); }

/**
 * (1.92) The level a quest is first offered at: CONFIG.QUEST_LEAD levels before its own (the first ten levels' side
 * quests, one: 1.74.29), never before its minLevel, and an Act III quest at its own level. One place says it, for the
 * world (questOpen), the trail (nextMain) and the Journal's "Opens at level N".
 */
export function questOpensAt(q) {
  if (!q) return 0;
  if (q.act3) return Math.max(q.level || 0, q.minLevel || 0);
  const lead = q.giver !== 'wren' && q.level <= 10 ? 1 : CONFIG.QUEST_LEAD;
  return Math.max((q.level || 0) - lead, q.minLevel || 0);
}

// (2.17.0) Lacuna and the Deep are on the climb to 200 (levels200.js): their quests pay EXP as every quest below them
// does. They paid none: Lacuna was all level 200, and the Deep's were written when 100 was the top. A boss's quest pays
// 0.4 of a level's share and any other 0.2 (times CONFIG.QUEST_EXP): about six and a half of Lacuna's twenty-four levels,
// the share the road's quests are of the first hundred (pace.test.mjs: 28 in 100).
for (const [id, q] of Object.entries(QUESTS)) {
  if (!q.reward || q.reward.exp) continue;
  const lacuna = q.ch2 || /^l\d?_/.test(id), deep = /^deep\d/.test(id) || id === 'lives' || id === 'crack';
  if (!lacuna && !deep) continue;
  q.reward.exp = q.goal && q.goal.boss ? 0.4 : 0.2;
}

// (2.32.0) People who knew the hero before the road say so. Ko Ko, 24 December 2026: "I would also like small variations
// in dialogs to reference if players have met the guards before ... this is also to build a sense of continuity in the
// story." Each class's own story (the `or_*` quests) is lived with a few of Haven's people; once it has begun, those
// people greet that hero as someone they know. `greetBy` takes the last line whose quest is done or ready, so these go
// in front: the main story's own greetings, added above, still come after them.
{
  const knew = (id, rows) => { if (NPCS[id]) NPCS[id].greetBy = [...rows, ...(NPCS[id].greetBy || [])]; };
  knew('registrar', [
    ['or_w1', "On the roll, and on time. Your line's the only one this year I've not had to chase.\n\nWhat is it?"],
    ['or_m1', "Stand back from the desk, please. ...Thank you. It has been a quiet week. I have noted that as well.\n\nWhat is it?"],
  ]);
  knew('bram', [['or_w2', "Fence still stood up? Good. If owt's bent, leave it on the block.\n\nWhat do you need?"]]);
  knew('gw_hobb', [['or_a2', "Sit down, you're frightening the fish. Pot's been full all week, so I've nowt to complain of.\n\nWhat is it?"]]);
  knew('th_wenna', [['or_a4', "There's my luck. Bees have been easy since you were up the oak.\n\nWhat can I do for you?"]]);
  knew('pip', [
    ['or_a1', "Did you bring them all back? I'm still counting. I'm always counting."],
    ['or_r4', "I've not told anyone about the gap. I said I wouldn't and I haven't."],
  ]);
  knew('odile', [
    ['or_r1', "If it's that sort of errand, pull the shutter. If it's not, sit down and let me look at you."],
    ['or_m3', "Still got both eyebrows. Good. Sit down."],
  ]);
  // Bastian, years on, in the keep: he stood the gate with the Warrior on their first morning
  knew('bastian', [['or_w1', '"You. I was stood on the gate your first dusk on the roll, and I told Ines you\'d do. Twenty years I stood there and nobody came through. Now look where the pair of us have ended up."']]);
}
