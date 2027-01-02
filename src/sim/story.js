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
import { KEEPERS } from './keepers.js';
import { onS, M_NPCS, M_QUESTS, M_SIGNS, M_ORIGIN, M_WAITING } from './menderstory.js';
import { pathQuests } from './pathquests.js'; // (2.73.0)
import { SETTLERS } from './wishkeep.js';
import { CONFIG } from '../config.js';
import { tierFor } from './gear.js';
import { JOBS, TRIAL } from './jobs.js'; // (1.24)
import { farStory, farBossLoot } from './farlands.js'; // (level 200) the Far Lands' people, quests and writing
import { hallStory } from './hallquests.js'; // (2.14.0) the roads to the Boss Hall's bosses
import { deepSideStory } from './deepside.js'; // (2.14.2) the Deep's side quests

export const NPCS = {
  wren: {
    name: 'Elder Wren', role: 'Elder of Haven', at: [-3.4, -2.0],
    look: { robe: 0x6a5a7a, trim: 0xd8cfc0, hair: 0xe8e4dc, scale: 0.95 },
    greet: "Come in, love, and sit down. You stand in a doorway just like your mother did, did you know that? ...Oh, never mind me. What do you need?",
    idle: "Go on then, go and see what's out there. I'll keep the fire lit for you, I always do.",
    after: "They all lay down in the night, every Husk on that road, like people who are just completely worn out. I carried you down that mountain, love, and I'd do it again tomorrow.",
  },
  bram: {
    name: 'Bram', role: 'Smith', at: [6.4, -2.8],
    look: { robe: 0x5a3a2a, trim: 0x2a2a30, hair: 0x3a2a20, scale: 1.1 },
    greet: "Forge is hot, so if you've brought me anything from the mountain I can use it. If it came out of the Keep, though, don't tell me whose it was. My brother was in there.",
    idle: "I've got nothing for you right now, sorry. Come back when you're a bit stronger and we'll see.",
    after: "I let the forge go cold this morning, first time in nineteen years, and then I just stood there staring at it like an idiot. I've lit it again now, obviously.",
  },
  odile: {
    name: 'Sister Odile', role: 'Herbalist', at: [-6.4, 1.8], // (1.94) her stall sold potions; (2.5.2) Merrow's does now (a shop is its own NPC)
    look: { robe: 0x3a6a5a, trim: 0xe8e4dc, hair: 0x8a5a3a, scale: 1 },
    greet: "I do herbs, broken bones and boils, love, and if you've got all three then you'd better sit down first.\n\nSo what have you done to yourself this time?",
    idle: "Nobody needs patching up or burying today, so go and enjoy it while it lasts. It never does.",
    after: "Things rot now! The herbs I picked yesterday are already wilting and I've never been so happy to see anything die in my life. Tobin would've laughed until he cried.",
    garden: "It's quieter out here than you'd think. He's nearly finished now. I'll tell him you came by.",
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
    greet: "Careful, it's really slippery there! That's my fault, it happens when I stand still for too long.\n\nI look after the lamps. There are twenty-two of them and they're all cold, so don't bother warming your hands. Did you want something?",
    idle: "They're all lit now. You could ask me again when it gets dark.",
    after: "The well froze and then it just melted again. Is it supposed to do that? I keep asking people and nobody will give me a straight answer.",
    greetBy: [['nv_lamps', "I hung that lamp lower, the one you fetched back for me. It's gone again. So I've left another one out for whoever keeps taking it.\n\nWhat did you want?"], ['nv_coat', "Pip wants to know if I was a big rabbit or a little rabbit. I don't know how I'd tell. I couldn't turn my head to look.\n\nWhat did you want?"], ['nv_rabbits', "I showed Pip how to make the ears. He made four, and they were all left ears.\n\nWhat did you want?"], ['nv_thaw', "Tomas came back with a whole barrow of snow for me. Bram brought a bucket, but it was mostly bucket.\n\nWhat did you want?"]],
  },
  // (15 Dec) Ko Ko: "a very limited name change token that can be used at an admin NPC": the keeper of Haven's rolls,
  // where a hero still called by its class takes a name of its own (main.js renderRegistrar)
  // (2.5.2) Ko Ko: "make dedicated shop NPCs rather than lumping the quests and shops": Haven's shops, each its own
  // person with no quests. Merrow sells and brews potions (the stall Odile kept); Aldo sells Mastery Books.
  merrow: {
    name: 'Merrow', role: 'Potion Shop', at: [-8.0, 3.6], provisioner: true, shop: true,
    look: { robe: 0x7a3a4a, trim: 0xf0d8a0, hair: 0xb06a3a, scale: 0.95 },
    greet: "The red ones are for your health and the blue ones are for mana. Odile grows it all and I do the bottling, so how many do you want?",
    idle: "We've got plenty, so take as many as you think you need and then take a couple more. I'd feel better.",
    after: "We've got plenty, so take as many as you think you need and then take a couple more. I'd feel better.",
  },
  aldo: {
    name: 'Aldo Vane', role: 'Bookseller · Skill Tomes', at: [7.6, 6.4], /* (off the square's east line: tests and fights cross it) */ bookseller: true, shop: true,
    look: { robe: 0x2a3a5a, trim: 0xc8b070, hair: 0xd8d0c8, scale: 1.0 },
    greet: "Welcome, welcome! Everybody who wrote one of these was brilliant at exactly one thing and terrified that it'd be forgotten, so please do read them. What are you looking for?",
    idle: "Please be gentle with the spines! A few of these are older than the whole town.",
    after: "Please be gentle with the spines! A few of these are older than the whole town.",
  },
  // (2.56.0) Ko Ko: "fragments for gear should be traded from NPCs not randomly exchanged in the inventory" (ui/trader.js). Voice: carried other people's packs for eleven
  // years; weighs everything, admires nothing
  crake: {
    name: 'Crake', role: 'Trophy Trader', at: [4.3, -7.4], trader: true, shop: true,
    look: { robe: 0x4a4438, trim: 0xc8a860, hair: 0x5a5048, scale: 1.0 },
    greet: "I spent eleven years carrying packs into the Boss Hall for people like you, and I never once drew a sword in there. Now I just buy whatever you bring back out, and my knees are much happier.\n\nStick it on the scale and let's see what it's worth.",
    idle: "I'll take fragments, coins, shards, anything like that. I'll even take the dust if you've swept some up.",
    after: "I'll take fragments, coins, shards, anything like that. I'll even take the dust if you've swept some up.",
  },
  registrar: {
    name: 'Ines', role: 'Keeper of the Rolls', at: [-3.6, 4.4],
    look: { robe: 0x2f4a6a, trim: 0xd8c890, hair: 0x2a2018, scale: 0.92 },
    greet: "Good day. I keep the rolls for Haven, which means everybody who comes through that gate gets a line in this book, and I do like to check that you're all still here. Shall we have a look at yours?",
    idle: "Everything's in order. Please don't touch that page though, the ink's still wet.",
    after: "Everything's in order. Please don't touch that page though, the ink's still wet.",
  },
  pip: {
    name: 'Pip', role: 'Orphan of the Greenwood road', at: [4.0, 3.2], // (1.32) a step further from the Waygate's post (was 3.2, 3.6: a hero walking between them was wedged)
    look: { robe: 0xb0522e, trim: 0xd8b060, hair: 0x5a3a20, scale: 0.68 },
    greet: "Are you going out the gate? You always come back when you go. Nobody else always comes back.",
    idle: "I'm fine, I'm just watching the gate because somebody's got to.",
    after: "He came in! My da came in and he sat by the fire and he knew who I was. And then he went to sleep. Wren says that's all right now, and I think it is.",
    rest: "I wear the scarf every single day. Wren says it's miles too big for me, but I'm going to grow into it.",
    walk: "I walked with Da all the way to the bridge today. He didn't know it was me, but he slowed down a bit, and I think he did that for me.",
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
    greet: "Sister Odile's always out in the garden with Brother Tobin now, so she's left me the stall and about a hundred pages of notes. She has a lot of opinions about thyme.\n\nWhat can I get you?",
    idle: "It says here I'm not to let you buy anything you don't need. So, um, do you need it?",
  },
  // Pip's father (0.45): after the Unwish he comes home, once. onlyAfter: only in Haven then, until spoken to.
  tomas: {
    name: 'Tomas', role: "Pip's father, home", at: [4.6, 4.9], onlyAfter: true,
    look: { robe: 0x4a5a3a, trim: 0x8a7a5a, hair: 0x3a2a1a, scale: 1.02 },
    greet: "I walked past this door at dusk for nineteen years, and I could never remember what I was looking for. Tonight I remembered.\n\nWhere's my boy? No, don't tell me. I can hear him. I'd like to just sit with him a while.",
    idle: "I'm just going to sit with him a while.",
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
    greet: "Watch the line, would you? It took me all morning to get it that straight.\n\nThis is the best fishing in the whole valley. The fish don't mind the Husks at all, but I do a bit, if I'm honest.",
    idle: "It's nice and quiet and they're biting, so sit down and have a go if you like.",
  },
  th_wenna: {
    name: 'Wenna Thistlewood', role: 'Beekeeper', map: 'thistledown',
    look: { robe: 0xc8a040, trim: 0x5a4020, hair: 0x7a4a2a, scale: 0.96 },
    greet: "Please don't wave your arms about! The bees can tell when you're nervous and then they get nervous too.\n\nI've got thirty hives up here. They were my mother's and her mother's before that, and it's the best honey in the valley, so of course everything with legs has started trying to steal it.",
    idle: "Can you hear them humming? That means they're happy. Well, mostly.",
  },
  fn_mabry: {
    name: 'Mabry Reed', role: 'Reed-cutter', map: 'fen',
    look: { robe: 0x5a6a4a, trim: 0x8a7a50, hair: 0x3a2a1a, scale: 1.04 },
    greet: "The reeds won't cut themselves, and I have a roof to finish before the rain comes.\n\nIf you're crossing the fen, stay on the hummocks. The water's deeper than it looks, and people have found that out the hard way.",
    idle: "I'll do two more bundles and then I'll stop. I said that an hour ago.",
  },
  rd_corwin: {
    name: 'Corwin Ashby', role: "Charcoal burner's son", map: 'ridge',
    look: { robe: 0x3a3430, trim: 0x9a5a2a, hair: 0x2a2018, scale: 0.92 },
    greet: "My da burned charcoal on this ridge for twenty years. His chest is bad now, so it's my job.\n\nI know which kiln is which, and that's about all. He's teaching me the rest from his bed.",
    idle: "Da says that if you let a kiln go cold, it cracks. I haven't slept a whole night since he told me.",
  },
  ch_hale: {
    name: 'Sister Hale', role: 'Mender of the roadside shrine', map: 'cinderhollow',
    look: { robe: 0xd8d0c0, trim: 0x7a2a2a, hair: 0x8a8078, scale: 0.98 },
    greet: "Peace on your road. There was a shrine here before the fire. I'm putting it back, one stone at a time.\n\nI can mend a wall. What I can't do is mend it with those creatures wandering through and knocking it down again.",
    idle: "I've done one more stone since you were last here. I'm quite pleased with it.",
  },
  og_fennick: {
    name: 'Fennick', role: 'Forester', map: 'oldgrowth',
    look: { robe: 0x3a5030, trim: 0x8a6a3a, hair: 0x6a5a40, scale: 1.08 },
    greet: "Every tree in this wood has a mark on it, and I put most of them there. A few are to be cut. The rest are to be left alone.\n\nI walk round twice a year to check on them. This year there are wolves, and I haven't been able to finish.",
    idle: "Listen to that. When a wood goes silent, something's wrong. It isn't silent, so we're all right.",
  },
  fr_tamsin: {
    name: 'Tamsin Holt', role: 'Mountain guide', map: 'frost',
    look: { robe: 0x7a3a2a, trim: 0xe8e0d0, hair: 0xd8c8a0, scale: 1.0 },
    greet: "Are you lost? No? Good. Most people standing where you are now are lost, and it's my job to find them.\n\nI have a party stuck in the high hut, waiting for the weather. I could bring them down today if the path were clear.",
    idle: "The wind's turning to the west. Give it an hour before you go up.",
  },
  tn_ide: {
    name: 'Ide', role: 'Tarn fisher', map: 'tarn',
    look: { robe: 0x3a4a5a, trim: 0xa0b0c0, hair: 0x9a9a9a, scale: 0.94 },
    greet: "This is Stillwater. My grandmother gave it the name, because you can set a cup on the water and it won't move.\n\nThe fishing's as good as ever. It's the shore that worries me. There's armour walking about on it, and nobody's lived over there for years.",
    idle: "You have to be patient with this lake, friend. It's always worked for me.",
  },
  dn_rasha: {
    name: 'Rasha', role: 'Caravan scout', map: 'dunes',
    look: { robe: 0xd8b070, trim: 0x2a5a7a, hair: 0x1a1210, scale: 1.02 },
    greet: "You came up from behind the wind, so I heard you a long way off. Don't worry, you're welcome.\n\nMy caravan is waiting two dunes back. I go ahead and mark the safe way, and they follow. Lately something has been eating my markers.",
    idle: "The sand's moving today. You get used to it, if you keep moving as well.",
  },
  gf_vell: {
    name: 'Vell', role: 'Glassblower', map: 'glassflats',
    look: { robe: 0x5a3a5a, trim: 0xd8c8e8, hair: 0xc84a2a, scale: 0.96 },
    greet: "Watch where you step, please. Every piece of glass out here is worth something, mostly to me.\n\nNo furnace can make glass as clear as this. I came for one season to collect some. That was three seasons ago.",
    idle: "Hold this one up to the light. Do you see how clear it is? That's why I stayed.",
  },
  ln_dorrit: {
    name: 'Dorrit', role: 'Lamplighter', map: 'longnight',
    look: { robe: 0x2a2a3a, trim: 0xe8b040, hair: 0x5a4a3a, scale: 0.98 },
    greet: "Good evening. It's always evening here, so I'm never wrong about that.\n\nThere are forty lamps on this road. I light them, they go out, and I light them again. Somebody might be trying to find their way home by them.",
    idle: "Twenty-two, twenty-three... Sorry, I've lost count. I'll start again.",
  },
  sp_wynn: {
    name: 'Wynn', role: 'Signal-keeper', map: 'spire',
    look: { robe: 0x4a5a7a, trim: 0xe8e0d0, hair: 0xa0a0a0, scale: 1.04 },
    greet: "I raise a flag at dawn and light a fire at dusk. If the cliffs are safe, everyone in the valley knows it by breakfast.\n\nI haven't been able to send that signal for a long time.",
    idle: "Red over white means it's safe to come up. I keep that one folded on top, just in case.",
  },
  tt_brask: {
    name: 'Old Brask', role: 'Storm-watcher', map: 'thunderhead',
    look: { robe: 0x3a3a4a, trim: 0x8a9ab0, hair: 0xe8e8e8, scale: 1.06 },
    greet: "Do you feel how thin the air is? There'll be a storm by tonight.\n\nI've watched the weather from this ledge for forty years and written all of it down. It changed the night the star fell, and I'd like to know why before I'm too old to climb up here.",
    idle: "The pressure's dropping again. You'd better not stay up here too long.",
  },
  mw_ilka: {
    name: 'Ilka', role: 'Quarrier', map: 'maw',
    look: { robe: 0x5a4a40, trim: 0xb07a3a, hair: 0x2a1a14, scale: 1.1 },
    greet: "This black stone is the best building stone there is. It splits clean, and rain doesn't touch it.\n\nMy crew left when the ground started walking about. I've stayed, because somebody has paid for this order and I mean to finish it.",
    idle: "You tap it, you listen, and then you split it. My father taught me that when I was six.",
  },
  gl_senna: {
    name: 'Senna', role: 'Surveyor', map: 'glassfields',
    look: { robe: 0x4a5a5a, trim: 0xd8c890, hair: 0x6a3a2a, scale: 0.96 },
    greet: "Please don't move, you're standing in my line of sight. ...There. Thank you.\n\nNobody's ever made a proper map of these fields. The glass shifts, so every map is wrong by spring. I'm going to make one that isn't.",
    idle: "Forty paces north and three west. Or was it east? I'd better do it again.",
  },
  ds_callum: {
    name: 'Callum', role: 'Diver', map: 'drownedstair',
    look: { robe: 0x2a4a5a, trim: 0x9ac0c8, hair: 0x8a6a40, scale: 1.02 },
    greet: "The stair goes down further than anyone has ever been, except me.\n\nPeople dropped things when the water came up. I've found rings, letters, a child's shoe. I bring them back up. You'd be surprised how often somebody is still waiting for them.",
    idle: "If you hold your breath for long enough, everything goes quiet down there. I like that part.",
  },
  cw_marta: {
    name: 'Marta Kilnwright', role: 'Kiln-keeper of Charwick', map: 'charwick', at: [-3.4, -2.0],
    look: { robe: 0x4a3a30, trim: 0xd86a2a, hair: 0x8a8078, scale: 1.02 },
    greet: "Careful of the kiln, it's hot on that side.\n\nCharwick made charcoal for the Keep for forty years. Then the Keep stopped answering us, and we carried on making it. I don't know what else we'd do.",
    idle: "The kilns are all fed. There's nothing to do now but wait.",
  },
  cw_odo: {
    name: 'Odo Barrow', role: 'Carter', map: 'charwick', at: [4.0, 3.2],
    look: { robe: 0x6a5a40, trim: 0x2a2420, hair: 0x4a3a2a, scale: 1.06 },
    greet: "The wheels are sound and the axle's sound, and I've nowhere to take a load. My wife thinks I'm mad for keeping the cart greased.\n\nBut when that road opens again, somebody's going to need a cart.",
    idle: "The cart's ready and the road isn't. It was the same yesterday.",
  },
  cw_bran: {
    name: 'Brannoch', role: "Off the Keep's wall", map: 'charwick', at: [6.4, -2.8],
    look: { robe: 0x50545c, trim: 0x8a2a22, hair: 0x2a2a2a, scale: 1.08 },
    greet: "I stood guard on the Keep's wall for eleven years. I left on the day the Warden stopped knowing our names.\n\nHe wasn't a cruel man before that. I'd like people to know it. He swore he'd hold that gate for ever, and now he can't stop.",
    idle: "I still watch that wall. I'm on the wrong side of it now, but I can't seem to break the habit.",
  },
  hs_ingrid: {
    name: 'Ingrid', role: 'Hearth-keeper', map: 'hearthstead', at: [-3.4, -2.0],
    look: { robe: 0x7a3a2a, trim: 0xf0e6d0, hair: 0xe0d8c8, scale: 1.0 },
    greet: "Sit down, guest. Anyone may share this fire. That's the only law we have here.\n\nIt's been burning since before the star fell, and nobody wished for it. We take turns getting up in the night to feed it.",
    idle: "Warm yourself first, guest. The road will still be there afterwards.",
  },
  hs_tove: {
    name: 'Tove', role: 'Ice-fisher', map: 'hearthstead', at: [4.0, 3.2],
    look: { robe: 0x3a5a7a, trim: 0xd8e8f0, hair: 0xb8a070, scale: 0.98 },
    greet: "You look like someone who's never sat on the ice for six hours waiting for one fish. You should try it. It's the only time nobody asks me for anything.",
    idle: "My lines are mended. I'm waiting for the weather, guest.",
  },
  hs_arne: {
    name: 'Arne', role: 'Who walked back', map: 'hearthstead', at: [6.4, -2.8],
    look: { robe: 0x5a5a62, trim: 0x9ab0c0, hair: 0xf0f0f0, scale: 1.04 },
    greet: "Sit closer, guest. I feel the cold more than you do.\n\nFour of us went north to find out why the days were getting shorter. I'm the one who came back. I still don't know why it was me.",
    idle: "I'm still here, guest. I count the mornings. It helps.",
  },
  sg_sefa: {
    name: 'Sefa Longmeasure', role: 'Master of the Salt Scale', map: 'saltgate', at: [-3.4, -2.0],
    look: { robe: 0xe8dcc0, trim: 0x2a6a8a, hair: 0x2a2018, scale: 1.0 },
    greet: "Please, come into the shade first. We can talk business afterwards.\n\nSaltgate sells three things: salt, glass and water. The water is always measured fairly. In a desert, a town that cheats people on water doesn't last a summer.",
    idle: "Forgive me, the scale is busy today. Please, rest in the shade.",
  },
  sg_nilo: {
    name: 'Nilo', role: 'Glass-picker', map: 'saltgate', at: [4.0, 3.2],
    look: { robe: 0xc89a5a, trim: 0x9ad8e8, hair: 0x5a3a20, scale: 0.97 },
    greet: "Careful, don't sit there! That sack's full of broken glass.\n\nLightning hits the sand and turns it to glass, and we go round afterwards and pick it up. That's the whole job. It's better than it sounds.",
    idle: "I'm sorting. Blue goes here, green goes there, chipped goes in the bucket. There's shade behind you.",
  },
  sg_dalia: {
    name: 'Dalia', role: 'Caravan-guide', map: 'saltgate', at: [6.4, -2.8],
    look: { robe: 0x7a2a4a, trim: 0xe8c860, hair: 0x1a1210, scale: 1.03 },
    greet: "May I ask which way you came in, traveller? From the east? Good. The east road is still safe.\n\nIf a guide tells you she knows the desert, don't hire her. It changes every night. I just look at it more often than most people do.",
    idle: "There's no caravan today. I wouldn't take one out in this.",
  },
  lr_pell: {
    name: 'Old Pell', role: 'Lamp-warden', map: 'lanternrest', at: [-3.4, -2.0],
    look: { robe: 0x3a4a3a, trim: 0xf0d080, hair: 0xd0d0c0, scale: 0.98 },
    greet: "Please keep your voice down. Sound carries a long way in these caves.\n\nEvery door in Lanternrest has a lamp, and every lamp has somebody who looks after it. Keep yours lit, and don't wander off without it. That's all we ask of visitors.",
    idle: "The lamps are all trimmed. You can rest your eyes here. It's safe.",
  },
  lr_mirren: {
    name: 'Mirren', role: 'Spore-farmer', map: 'lanternrest', at: [4.0, 3.2],
    look: { robe: 0x6a4a7a, trim: 0xa8e0c0, hair: 0x3a2a3a, scale: 0.99 },
    greet: "I'm sorry about the smell. It means the mushroom beds are doing well.\n\nPeople on the surface think nothing grows without sunlight. Half of what they eat comes from down here, and I don't think anybody's told them.",
    idle: "The beds are turned. Now I have to leave them alone, which is the hard part.",
  },
  lr_hush: {
    name: 'Hush', role: 'Who goes deepest', map: 'lanternrest', at: [6.4, -2.8],
    look: { robe: 0x2a2a34, trim: 0x80c0a0, hair: 0x101014, scale: 1.05 },
    greet: "...\n\nSorry. I go down deeper than anyone else, and I'm alone there for weeks. I forget that I'm supposed to say something. Did you need me?",
    idle: "There's nothing new down there. That's good news.",
  },
  wb_brisa: {
    name: 'Brisa', role: 'Gale-warden', map: 'windbreak', at: [-3.4, -2.0],
    look: { robe: 0x2a4a6a, trim: 0xe84a3a, hair: 0x8a5a3a, scale: 1.03 },
    greet: "Hold on tight! ...No, you're behind the wall, you're all right. Sorry. It's a habit.\n\nThe wind took the rest of this town years ago. We fly the flags every day so that the next town knows we're still here. They haven't answered for a long time.",
    idle: "The flags are up and the wind's steady. Hold on to your hat.",
  },
  wb_tam: {
    name: 'Tam Kiteman', role: 'Kite-flyer', map: 'windbreak', at: [4.0, 3.2],
    look: { robe: 0xe8e0d0, trim: 0x3a8ad8, hair: 0xc88a3a, scale: 0.96 },
    greet: "Careful of the strings! Sorry, they're everywhere, I know.\n\nI fly kites to test the wind before anyone goes out on the cliffs. If the kite comes back, you can go. If it doesn't, stay in and have some soup.",
    idle: "I'm mending a line. Have a good trip!",
  },
  wb_corrin: {
    name: 'Corrin', role: 'Keeps the lower watch', map: 'windbreak', at: [6.4, -2.8],
    look: { robe: 0x4a5058, trim: 0xc0c8d0, hair: 0x6a6a6a, scale: 1.07 },
    greet: "Everybody else in this town looks up at the flags. I look down at the stairs. Somebody has to.\n\nYou can see the wind coming. It's the things that climb up quietly that worry me.",
    idle: "There's nothing on the stairs tonight. I've checked twice.",
  },
  la_ansel: {
    name: 'Ansel', role: 'Watch-mother', map: 'lastlight', at: [-3.4, -2.0],
    look: { robe: 0x3a3a5a, trim: 0xf0e0a0, hair: 0xe8e8f0, scale: 1.02 },
    greet: "You can relax. You're among friends here, and the beacon is lit.\n\nWe were posted here to guard the Sanctum on the night the star fell, and nobody has ever come to relieve us. So we're still on duty.",
    idle: "You can rest here. The beacon is lit and we're all awake.",
  },
  la_corin: {
    name: 'Corin', role: 'Lens-grinder', map: 'lastlight', at: [4.0, 3.2],
    look: { robe: 0x5a4a3a, trim: 0xa0d8f0, hair: 0x3a3028, scale: 0.98 },
    greet: "One moment, please. I just need to finish this edge. ...There.\n\nI grind the lens for the beacon. Without it, you can see our fire from about a mile away. With it, they can see us from Haven. Somebody told me an old woman there looks up every night.",
    idle: "I'm still grinding. It takes as long as it takes.",
  },
  la_wend: {
    name: 'Wend', role: 'Of the first watch', map: 'lastlight', at: [6.4, -2.8],
    look: { robe: 0x50505a, trim: 0x8a2a2a, hair: 0xb0b0b8, scale: 1.06 },
    greet: "You're going up, aren't you? Most people who come through here are.\n\nWe don't try to stop anyone. We were told to watch the stair, and to be here when somebody came back down. I'd like it to be you.",
    idle: "We're still watching. Rest as long as you like.",
  },
  // (1.94) a provisioner in every town: Health Potions to buy, Greater ones brewed (sim/consumables.js). Haven's is
  // Sister Odile's stall. Each in their town's way of talking.
  cw_hesta: {
    name: 'Hesta Ashby', role: 'Potion Shop', map: 'charwick', at: [-6.2, 3.0], provisioner: true,
    look: { robe: 0x7a4a34, trim: 0x2a2420, hair: 0x8a8078, scale: 1.0 },
    greet: "I bottle these beside the kilns, where it's warm. Glass is about the only thing from Charwick that still sells.\n\nDon't go up the Ridge without a full belt of them. My brother-in-law did, and that's why it's Corwin doing his job.",
    idle: "They're all corked. Mind the crate.",
  },
  hs_sunna: {
    name: 'Sunna', role: 'Potion Shop', map: 'hearthstead', at: [-6.2, 3.0], provisioner: true,
    look: { robe: 0x8a5a3a, trim: 0xe8dcc8, hair: 0xd8c090, scale: 0.97 },
    greet: "Sit down, guest, and warm your hands before you buy anything.\n\nI brew these over the town fire. They won't freeze on you, which is more than I can say for anything else up here.",
    idle: "The kettle's on, guest. It's always on.",
  },
  sg_tavi: {
    name: 'Tavi', role: 'Potion Shop', map: 'saltgate', at: [-6.2, 3.0], provisioner: true,
    look: { robe: 0xd8b070, trim: 0x3a6a8a, hair: 0x2a2018, scale: 0.98 },
    greet: "Please, look around before you ask the price. Looking costs nothing.\n\nThere's a little salt in every bottle. It keeps the potion fresh for a whole season in this heat.",
    idle: "Forty-one, forty-two... Please don't talk to me, I'll lose count.",
  },
  lr_osk: {
    name: 'Osk', role: 'Potion Shop', map: 'lanternrest', at: [-6.2, 3.0], provisioner: true,
    look: { robe: 0x4a5a6a, trim: 0xa8e0c0, hair: 0x6a6a7a, scale: 1.02 },
    greet: "Quietly, please. They're still steeping, and I'd like to hear when they start to bubble.\n\nIt's only mushroom water and patience. Take what you need before you go further down.",
    idle: "They're still steeping. Give them a little longer.",
  },
  wb_marlo: {
    name: 'Marlo', role: 'Potion Shop', map: 'windbreak', at: [-6.2, 3.0], provisioner: true,
    look: { robe: 0x3a6a9a, trim: 0xe8e0d0, hair: 0x7a4a2a, scale: 1.0 },
    greet: "Hold the lid! The wind takes anything that isn't tied down. ...There. Thank you.\n\nThey're corked tight and tied twice. Drink them with your back to the wind, or you'll be wearing half of it.",
    idle: "I'm tying the crates down. Safe travels!",
  },
  la_ilse: {
    name: 'Ilse', role: 'Potion Shop', map: 'lastlight', at: [-6.2, 3.0], provisioner: true,
    look: { robe: 0x5a5a66, trim: 0xd0a040, hair: 0x8a8a92, scale: 0.99 },
    greet: "The watch gets its supplies first, and then whoever is going up. We've always done it that way.\n\nTake enough to get to the top. Then take the same again, so you can get back down.",
    idle: "The stores are counted. You can rest here.",
  },
  rowan: {
    name: 'Rowan', role: 'Leader of the Iron Hounds', map: 'sunmere', at: [-4.2, -2.6],
    look: { robe: 0x4a4e58, trim: 0xa02a2a, hair: 0x3a2a20, scale: 1.05 },
    greet: 'Awake, then. Good. Stay behind me, and tell Ilse if anything hurts. Drink some water first, and then I\'ll answer your questions.',
    idle: 'Nothing on the board for you today. Find some shade and get your strength back. Don\'t wander past the wall.',
    greetBy: [['l_sprout', "Morning. Eaten yet? No? Ilse'll have words about that. What do you need?"], ['l_asking', "Drills at sun-up in the Guild yard, same as yesterday. And nobody goes to the glade alone. What do you need?"], ['l_vesper', "I keep seeing them, standing in rows behind that tear. ...Never mind. Sit in the shade for a minute. Ilse says we both have to."], ['l_letter', "The Ninth Hand. The whole pack of us. Ilse laughed till she had to sit down. What do you need, partner?"]],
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
    greet: 'Hey! You look like a strong wind would knock you over. I mean that nicely! Are you hungry? I\'ve got a biscuit. It\'s a bit squashed.',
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
    greet: 'Is it gone? The big stone one? It looked at me. I\'m no\' going back out there while it\'s looking.',
    idle: 'You\'ll walk me back? The whole way? ...Aye. Okay.',
  },
  elsie: {
    name: 'Elsie Crane', role: 'missing from the watch roll', where: 'brightwater', hide: [26, 7], find: true,
    look: { robe: 0x5a7a9a, trim: 0xd8c8a0, hair: 0x6a4a2a, scale: 0.62 },
    greet: 'The water went grey, see, so I followed it to find out where it came from. Then I didn\'t know where I was.\n\nAre you from the town, love? You look tired too.',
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
    greet: 'So you\'re the one the Hounds found. I\'ve checked every list from here to the coast, and nobody has reported you missing.\n\nI\'m sorry. That came out badly. I only meant that I\'m still looking.',
    idle: 'It\'s been a quiet day. I like those.',
    greetBy: [['l_vesper', "I heard about what happened in the glade. My people are keeping an eye on the Hounds' house now. You won't notice them."]],
  },
  // (2.51.0) The opening's teachers: retired fighters, one for each path, each in their yard on Haven's edge (sim/opening.js TRAINERS, ui/opening.js LINES). No `at`: they
  // stand only where the opening puts them.
  // (2.78.0) `idle`: with no lesson of theirs open. They had none, and Tollan said "undefined (More at level 12.)".
  tr_berserker: {
    name: "Tollan", role: "Retired mercenary", trainer: 'berserker',
    look: { robe: 0x6a3a2a, trim: 0x5a5048, hair: 0xd8d4cc, scale: 1.1 },
    greet: "Sit down, if you can find a chair that isn't broken. I've fought in nine wars, and I got paid for seven of them. Are you hurt? No? Then what is it?",
    idle: "Nothing for you today. Eat something, sleep, and keep that temper on its lead. You're doing all right, and I won't say it twice.",
  },
  tr_bulwark: {
    name: "Sir Wilmot Greave", role: "Retired knight", trainer: 'bulwark',
    look: { robe: 0x3a5a8a, trim: 0xc8ccd8, hair: 0x7a3018, scale: 1.12 },
    greet: "Good day to you. Forgive me for not getting up, my knee is bad this morning. Have you eaten? You ought to eat before we train.",
    idle: "There's nothing I can teach you this morning, I'm afraid, but do sit down for a while. There's a pie in the oven, and it was always meant for two.",
  },
  tr_samurai: {
    name: "Isao", role: "Retired duellist", trainer: 'samurai',
    look: { robe: 0x4a5a3a, trim: 0xe8e8f0, hair: 0x14121a, scale: 1.02 },
    greet: "Welcome. I am making tea, and there is enough for two. Please sit. You may tell me what you need while it cools.",
    idle: "There is nothing to practise today. Sit, and have tea with me anyway. A rest is part of it too, and I was slow to learn that one.",
  },
  tr_sharpshooter: {
    name: "Brenna Holt", role: "Retired siege archer", trainer: 'sharpshooter',
    look: { robe: 0x3a3048, trim: 0xe8e0d0, hair: 0x8a3018, scale: 1 },
    greet: "Who's that? Come a bit closer, love, I can't make out your face. ...Oh, it's you! Sit down and tell me what's going on in the square. Nobody tells me anything.",
    idle: "No lesson today, love. You could tell me what the sky's doing, though. I can feel it's a nice one, and I want to know what colour it is.",
  },
  tr_windrunner: {
    name: "Dell Harrow", role: "Retired army courier", trainer: 'windrunner',
    look: { robe: 0x3a6a5a, trim: 0x2a2e36, hair: 0xc04818, scale: 1.02 },
    greet: "Hello! I was just going out. I'm always just going out. Walk with me as far as the well?",
    idle: "Nothing today, and I'm glad, because I was halfway out of the door! Keep your legs warm, and I'll come and find you when there's something new.",
  },
  tr_grovekeeper: {
    name: "Una Thorne", role: "Retired forest warden", trainer: 'grovekeeper',
    look: { robe: 0x4a6a3a, trim: 0xe8e0c0, hair: 0xa83010, scale: 1 },
    greet: "Mind where you put your feet, my love. I've just planted that bed. Now then, let me look at you. Are you sleeping any better?",
    idle: "Nothing needs doing today, my love. The beans are coming up by themselves, and so are you. Come and sit with me if you're tired.",
  },
  tr_assassin: {
    name: "Silas Crane", role: "Retired. He won’t say what from", trainer: 'assassin',
    look: { robe: 0x3a3440, trim: 0x6a5a7a, hair: 0x14100e, scale: 1.04 },
    greet: "Good morning. I am selling cheese today, if anyone asks. Close the door behind you, please, and then tell me what you really came for.",
    idle: "Nothing today. Take some cheese before you go, please, so that you had a reason to come. And thank you for closing the door.",
  },
  tr_shadowdancer: {
    name: "Lucan Vey", role: "Retired blade-dancer", trainer: 'shadowdancer',
    look: { robe: 0x2e2a26, trim: 0x7a3a6a, hair: 0x18120e, scale: 1 },
    greet: "It's good to see you. You look tired. Was it the dream again? I only ask because the light in your window was on until three.",
    idle: "No lesson today. You came anyway, and that pleases me, although it would please me more if you had slept. Go home early tonight, would you?",
  },
  tr_corsair: {
    name: "Captain Tobias Wrack", role: "Retired corsair", trainer: 'corsair',
    look: { robe: 0x2a5048, trim: 0xc8a050, hair: 0x2a1a10, scale: 1.04 },
    greet: "Come in, sailor! I've no ship and no crew, but I've got the best chair on the river. Sit down. What are the gulls saying about you?",
    idle: "Nothing to teach you today, sailor! I bet you a copper you're back before the week's out, and I'll be happy whichever of us has to pay.",
  },
  tr_pyromancer: {
    name: "Agnes Pyke", role: "Retired battle mage", trainer: 'pyromancer',
    look: { robe: 0xd0641a, trim: 0x6a4a2a, hair: 0xe8e4dc, scale: 0.9 },
    greet: "Come in, dear, come in. Don't lean on the stove, it's still hot. I've made too much toast again. Will you have some?",
    idle: "No lesson today, dear, the stove and I are both having a rest. Take some toast with you. Take two, I don't like to think of you hungry out there.",
  },
  tr_frostbinder: {
    name: "Sigrun Frey", role: "Retired lieutenant of the high pass", trainer: 'frostbinder',
    look: { robe: 0x2a5a6a, trim: 0xd8b060, hair: 0xe0e4ec, scale: 1 },
    greet: "Report. ...I am sorry. That is a habit. Please sit down. There is soup, and you look as though you need it.",
    idle: "Nothing to report, and no orders for you. That is good news, and I am still learning to enjoy it. There is soup.",
  },
  tr_leymage: {
    name: "Isolde Marr", role: "Retired army surveyor", trainer: 'leymage',
    look: { robe: 0x2a2a7a, trim: 0xb8c0e8, hair: 0x14121a, scale: 1 },
    greet: "Would you stand a little to the left, please? You're on one of my lines. ...Thank you. Now, how can I help?",
    idle: "I've got nothing new for you today. I checked twice, because I was hoping to be wrong. I do like it when you come by.",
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
    greet: "You carry your weapon a little high, did anyone ever tell you that? It means you're already expecting to protect somebody. It's a good habit and I'm not going to correct it.\n\nI trained the Queen's guard before the star fell. Now, what can I do for you?",
    choose: "So you are the one Elder Wren keeps talking about. Stand where I can see you, please.\n\nThere are three paths for a warrior. A Berserker hits harder the more they are hurt. A Bulwark protects everyone behind them. A Samurai wins with one perfect cut. None of them is better than the others. Choose the one you would still want on a bad day.\n\nBefore you choose, look into the well. The water shows people who they will become. Most of us only see ourselves, a little older. They say you will see somebody different on every path. Don't be frightened by it. Whoever you see, it is still you.", // (1.31.2) before you have a subclass (A Path of Your Own); (1.33) the well: why a path may change your face
    early: "Not yet, but you are close. I can see it in the way you stand. When you reach level 200 and take your fifth job, come back to me.",
    active: "You need a Nightmare that is at least three ranks too hard for you. You will know it when you are in it. Remember to breathe.",
    after: "You've earned that, so stand up straight and be proud of it. And then go and find somebody who needs your help.",
    trials: {
      berserker: {
        offer: "Go into the Nightmare and choose a fight that is at least three ranks too hard for you, and win it. It doesn't have to be pretty.\n\nYour anger will try to take over. Let it help you, but don't let it decide anything.",
        done: "You came back, and you're still yourself. That was the test.\n\nFrom today you are Bloodsworn. The anger works for you now, and not the other way round.",
      },
      bulwark: {
        offer: "Go into the Nightmare and choose a fight that is at least three ranks too hard for you. Then stand your ground until it gives up. Don't wait to be hit. Go and meet it.\n\nI'll be here when you come back.",
        done: "Welcome home, Dawnwarden.\n\nThat's what we call the ones who stopped waiting at the gate and walked out to meet the danger. Your Cleave carries light now. Please use it kindly.",
      },
      samurai: {
        offer: "Your sword moves faster than your thoughts now, and that's how it should be. Go into the Nightmare and choose a fight that is at least three ranks too hard for you, and win it without wasting a single cut.\n\nWhen you stop deciding and simply move, you'll have it.",
        done: "You didn't waste one cut. I watched all of them.\n\nYou are a Kensei now. I have nothing more to teach you about the sword, and I'm very glad that I got to see it.",
      },
    },
  },
  m_archer: {
    name: 'Kestrel Vane', role: 'Master of the Bow', at: MASTER_AT, masterCls: 'archer',
    look: { robe: 0x7a2418, trim: 0xe0b040, hair: 0x8a8a8a, scale: 1.0 },
    greet: "I was watching you from the roof just now, I hope you don't mind. You blink right before you let go of the string. Everybody does it, don't worry. I'm just going to teach you when.\n\nWhat do you need?",
    choose: "Wren said you'd come. Show me how you draw. ...Good. That's steady. That's the hardest part, and you've already got it.\n\nThere are three paths for an archer. A Sharpshooter ends a fight from very far away. A Windrunner never stands still. A Grovekeeper never fights alone. Take your time about it.\n\nLook into the well before you choose. It's an old custom here. The water shows you who you'd become on each path. It showed me with grey hair, and it was right. They say you'll see three strangers. Pick the one you'd trust.", // (1.31.2) before you have a subclass (A Path of Your Own); (1.33) the well: why a path may change your face
    early: "Be patient. When you reach level 200 and take your fifth job, it'll come to you. You won't have to look for me. I'll be on the roof.",
    active: "At least three ranks above your own. And look up after you let go of the last arrow. You'll see why.",
    after: "You're still blinking, and I'm actually glad. It means you're still being careful.",
    trials: {
      sharpshooter: {
        offer: "Go into the Nightmare and choose a fight that is at least three ranks too hard for you, and bring it down.\n\nDon't hurry the shot. Your dragon will wait for you. Don't let it be the other way round.",
        done: "Did you see that light in the sky, after your last arrow? I've only seen it once before.\n\nYou're a Dragoneye now. Whatever you aim at is going to fall.",
      },
      windrunner: {
        offer: "Go into the Nightmare and choose a fight that is at least three ranks too hard for you, and don't stand still. You'll want to. Don't.",
        done: "Do you feel that? The wind's following you now. Before, you were following it.\n\nYou're a Galewing. Every sixth arrow will do something special. Just let it go, and see.",
      },
      grovekeeper: {
        offer: "The grove listens to you. I've seen it myself. Go into the Nightmare and choose a fight that is at least three ranks too hard for you, and win it with every friend you can call.\n\nIf you look after them, they'll look after you.",
        done: "You didn't fight alone once in there, did you? That's the most important thing I could have taught you, and you already knew it.\n\nYou're a Wildwarden now. Wherever you stand, something will grow up beside you.",
      },

    },
  },
  m_rogue: {
    name: 'Sable', role: 'Master of Blades', at: MASTER_AT, masterCls: 'rogue',
    look: { robe: 0x1c1418, trim: 0xb02a3a, hair: 0x2a1a20, scale: 1.0 },
    greet: "You didn't hear me come in, did you? Don't feel bad about it, nobody ever does.\n\nI taught thieves for a living until the Queen caught me, and then I taught them for her. So what do you need?",
    choose: "You walked in quietly. Most people who come to see me don't think of that.\n\nThere are three paths for a rogue. An Assassin finishes one enemy before anyone notices. A Shadowdancer fights beside their own shadows. A Corsair trusts their luck, and usually they're right to. Pick the one that makes you smile.\n\nHave a look in the well first. It shows people who they'll become. For most of us it's the same face, only more tired. I've heard yours is different: three faces, and none of them the one you came in with. I'd like to know what that means. I expect you would, too.", // (1.31.2) before you have a subclass (A Path of Your Own); (1.33) the well: why a path may change your face
    early: "Soon. When you reach level 200 and take your fifth job, it'll find you. You won't see me, but I'll be about.",
    active: "At least three ranks above your own. Take your time in there. There's no prize for being quick.",
    after: "You're still alive and so am I, and in our line of work that's a really good day.",
    trials: {
      assassin: {
        offer: "Go into the Nightmare and choose a fight that is at least three ranks too hard for you, and bring it down.\n\nIt'll be watching for one blade. So use two.",
        done: "Two blades, and it never saw the second one.\n\nYou're a Nightreaper now. I wouldn't tell anyone, if I were you. They'll work it out.",
      },
      shadowdancer: {
        offer: "Go into the Nightmare and choose a fight that is at least three ranks too hard for you, and win it. And let your shadows do their share of the work.",
        done: "That was beautiful. Did you see them? All of your shadows were moving with you.\n\nYou're an Eclipse Dancer now. Every kunai you throw will break into stars.",
      },
      corsair: {
        offer: "You trust your luck. Let's find out if you should. Go into the Nightmare and choose a fight that is at least three ranks too hard for you, and win it.\n\nDon't wait for a six. Do your best with a three.",
        done: "You didn't get lucky in there. You made it happen. That's better, and it lasts longer.\n\nYou're a Dread Captain now.",
      },
    },
  },
  m_mage: {
    name: 'Halvard of the White Pass', role: 'Master of the Arts', at: MASTER_AT, masterCls: 'mage',
    look: { robe: 0x6a8aaa, trim: 0xe8f6ff, hair: 0xe8eef4, scale: 1.08 },
    greet: "People always think fire and frost and the lines under the earth are three kinds of magic. They're not at all. They're three kinds of people.\n\nDo sit down, please, and tell me about yourself.",
    choose: "Ah, it's you. Sit down, if you like. I don't feel the cold any more, but you might.\n\nThere are three paths for a mage. A Pyromancer burns everything quickly. A Frostbinder makes the enemy wait. A Ley Mage understands the ground they stand on, and uses it. None of these is wrong. Choose the one you would be happy to practise every single morning.\n\nLook into the well before you choose. It shows a person who they will become. For most people it is their own face, older. For you, it will be three people you have never met. I don't know why. I would be careful whom you told.", // (1.31.2) before you have a subclass (A Path of Your Own); (1.33) the well: why a path may change your face
    early: "Not yet. It will come when you reach level 200 and take your fifth job. I can wait. I'm very good at waiting.",
    active: "At least three ranks above your own. Do not hurry. The ones who hurry are the ones who don't come back.",
    after: "Very good. Now go and practise, because this is where the long part begins.",
    trials: {
      pyromancer: {
        offer: "Go into the Nightmare and choose a fight that is at least three ranks too hard for you, and burn it down. Take your time. A good fire is never in a hurry.",
        done: "You didn't try to control it. You let it grow. Well done.\n\nYou are a Cinder Sage now. When something burns as hot as it can, the fire will spread to the others.",
      },
      frostbinder: {
        offer: "Go into the Nightmare and choose a fight that is at least three ranks too hard for you, and win it. There's no need to hurry. The cold is on your side.",
        done: "It broke, and you waited, and it broke again. That took patience.\n\nYou are a Rimewarden now. I couldn't do that until I was sixty.",
      },
      leymage: {
        offer: "Go into the Nightmare and choose a fight that is at least three ranks too hard for you. Choose where you're going to stand before the fight begins, and stay there.\n\nThe lines will hold you up. Trust them.",
        done: "You stood your ground, and the ground answered you.\n\nYou are a Ley Sovereign now. Wherever you stand, the lines will come to you.",
      },
    },
  },
});

Object.assign(NPCS, KEEPERS); // (2.77.2) a storage keeper in every town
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
  hog: { errand: true /* (2.103.0) a quest's own: a region's log does not count it, or it would open again for whoever had finished it */, map: "thistledown", spot: [-9, 9], title: "A very large hog", text: "It's sitting in the middle of the thistles with a chewed rope round its neck, and it's looking down the road as if somebody said that they would only be a minute.\n\nYou hold out your hand. It leans on you until you nearly fall over.\n\nWhen you walk away it gets up and comes along behind you, and then it comes along beside you, and then it lies down in front of you and waits. It takes you a while to work out that you're meant to get on." },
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
  // (2.77.2) The first scene that is acted (render/acting.js): each line may say what the speaker does ({ do, turn, carry }), where the view
  // goes (view: 'close' on them, 'two' both, 'hands'), and whether the picture goes dark for it (dark).
  'edric:ready': [
    ['bram', "That's my work on the hilt. And that's his blue. You really found him.", { do: 'hold', carry: 'warrior:edric', view: 'hands' }],
    ['bram', "If they got you up there you wouldn't have died, you know. You would've got back up and not known your own name, the same as him.", { do: 'lean', carry: null, view: 'close' }],
    ['bram', "You knew that and you still went, for somebody you never even met. I tried twice, and I turned round both times.", { do: 'down', turn: 'away', view: 'two' }],
    ['', "He takes the sword over to the forge. He works until it's dark, and he won't let anybody help.", { dark: true, sound: 'forge' }],
    ['bram', "This was his, and I've made it over so that it fits your hands. And I'm not taking a single coin from you, so don't even try.", { do: 'show', carry: '@hero', turn: 'you', view: 'two' }],
    ['bram', "Wear a bit of the blue as well. He'd like to know that somebody was still on watch.", { do: 'nod', carry: null, view: 'close' }],
  ],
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
  lookback: { intro: 'You came to look. Every one of its faces was already looking.', half: 'It leans closer. All of it.' },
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
    offer: "Every year you ask me where you came from, and every year I say \"the mountain\" and go and find something to wash up. Well, you're old enough to go and see for yourself now.\n\nGo up the Greenwood road and put down six Husks, and then wait a minute and watch what they do.",
    done: "They got straight back up again, didn't they? Nobody who was on that mountain can die, love. It sounds wonderful until you've had to watch it for nineteen years.\n\nPlease don't hate them for it. They were people, and they don't know what they're doing.",
    reward: { exp: 1.3, gold: 90, item: 1, slot: 'boots' },
  },
  husks: {
    giver: 'wren', level: 2, after: 'road', retired: true, name: 'They Get Back Up', goal: { kill: 12, enemy: 'grunt' },
    offer: "I want you to put down twelve of the Husks and then stand still for a bit and see what happens. You ought to know who we're living next to.",
    done: "They got straight back up again, didn't they? Nobody who was on that mountain can die, love. It sounds wonderful until you've had to watch it for nineteen years.",
    reward: { exp: 0.8, gold: 60, item: 1 },
  },
  somebodyshog: { // (2.103.0) the first mount (sim/mounts.js)
    giver: 'pip', level: 10, minLevel: 10, name: "Somebody's Hog", goal: { sign: 'hog' },
    offer: "You're not scared of pigs, are you? There's a really, really big one out on Thistledown, just sitting there, and it's got a rope round its neck so it must be somebody's. I've asked everybody and nobody's missing one!\n\nIt won't come to me. I held out a carrot and it looked at me as if I was the one being silly. Can you go and ask it what it wants?",
    done: "You RODE it? You rode it all the way here, and it LET you?\n\nNobody's ever going to believe me. Oh, please can we keep it? I've already called it Turnip, so we sort of have to. You just shout for him and he comes, I tried it from behind the well and he knocked the washing over.",
    reward: { exp: 0.5, gold: 150, tickets: 1 },
  },
  stones: {
    giver: 'wren', level: 5, after: 'road', name: "Other People's Words", goal: { read: 4 }, // (1.74.29) after The Road Out (They Get Back Up is part of it now)
    offer: "I'm a complete coward about this story, so I'm going to let some other people tell you.\n\nA few of them wrote bits of it down while it was all happening. You'll see them along the road, little glimmers of light on milestones and scraps of paper and things people nailed to trees. Read four of them for me, would you, and then come back.",
    done: "So now you know. There was a queen and a sick child and a star. Her name was Maren, and this was the last nice corner of her kingdom.\n\nShe had a nurse to look after the baby, and that was me. I'm sorry, love, I really can't do any more of this today.",
    reward: { exp: 0.7, gold: 80, tickets: 1 },
  },
  duskbell: {
    // (2.114.0) Ko Ko, 1 January 2027: players "never once saw how strong the locals in this world of afterwish are". The watch, at its best and losing, and then the hero beside it (sim/battles.js)
    giver: 'wren', level: 8, minLevel: 8, after: 'stones', name: 'The Bell at the Dusk Gate', goal: { battle: 'dusk' },
    offer: "Can you hear that? That's the bell at the Dusk Gate, and it's only meant to ring the once, when the watch goes on. That's four times now.\n\nCaptain Oda's been on that gate for nineteen years and she's never asked anybody for help, not even when the roof came down on her. So if she's ringing it then something's really wrong. Go, love. Please, go now!",
    done: "Oda came by before you did. She sat in that chair with her helmet on her knees and she didn't say anything for the longest time, and then she said \"I've never seen anybody fight like that,\" and she's stood in a line with the Queen's own guard.\n\nShe's left you her old helmet. It's the one she wore her first winter on that gate, and she says it never let her down.\n\nA banner from the Keep, though, and all of them walking in step. Somebody up there's started giving orders again. I don't like that at all.",
    reward: { exp: 1, gold: 220, item: 4, slot: 'helm' },
  },
  calling: {
    // (1.91) the First Job, as a step of the story: at level 10 Wren sends you to your class's instructor by the well,
    // who sets a short test and then hands over R, A, S and T together. Not offered to a hero who has it already.
    giver: 'wren', level: 10, minLevel: 10, after: 'stones', name: 'Someone by the Well', goal: { job: 1 },
    offer: "You've stopped coming home with your knuckles all skinned. I do notice these things, you know.\n\nThere's somebody waiting for you by the well and they've come an awfully long way. They teach people to fight the way you do, only properly, and they'll want to see what you've got first. Go and say hello.",
    done: "Well, look at you! You're even standing differently.\n\nDon't start thinking you know everything now, though, will you? That's exactly when people get hurt.",
    reward: { exp: 0.3, gold: 60 },
  },
  path: {
    // (1.31.2) the subclass, as a step of the story: Wren sends you to your class's instructor by the well. (1.91) The
    // Second Job, at level 30 (it was 20).
    giver: 'wren', level: 30, minLevel: 30, after: 'stones', name: 'A Path of Your Own', goal: { spec: 1 },
    offer: "You fight like somebody who's finally worked out what they're good at. It took you long enough, and I do mean that nicely.\n\nGo and see your teacher by the well. They say everybody has to pick a path sooner or later and now it's your turn, so pick the one that feels like you and not the one you think you're supposed to pick.",
    done: "So that's who you're going to be! It really suits you. I don't know why it's making me want to cry.\n\nGo on, then. Show me what you can do.",
    reward: { exp: 0.6, gold: 150, item: 2 },
  },
  // (2.21.0) The Spirit Realm (sim/spirit.js). Ko Ko, 22 December 2026: "a cursed sword that pulls players to another
  // dimension ... dungeons [finished] within a time limit for rewards". Wren hands the Sleeping Blade over at level 30;
  // taking this starts the guide through its window (ui/tutorials.js 'spirit'). One clear at any depth.
  starlight: { // (2.57.0) Starlight and the Starlit maps (sim/starlit.js): Bram's, since it is his anvil that makes it
    giver: 'bram', level: 105, minLevel: 105, after: 'anvil', name: 'Where It Still Falls', goal: { kill: 15, starlit: 1 }, twist: { kind: 'many', n: 3, k: 4 },
    offer: "Hold your weapon up. No, away from the lamp. Do you see that glow along the edge? That's in the steel, and it gets a bit brighter every time I work on it.\n\nThere are places past the towns in the Far Lands where the star's light never stopped falling. The creatures there drink it, and ordinary steel just doesn't hurt them, but steel that's been upgraded enough does.\n\nEach place needs a certain amount of starlight. Once you've got enough, go and clear out fifteen of them. They stand really close together so try to catch a few at once.",
    done: "Fifteen! And your weapon's even brighter than when you left, look at that.\n\nThey'll be back by the morning so there's always work out there. When one place starts to feel easy there's a brighter one further on, only bring me the steel first and I'll get it ready for you.",
    reward: { exp: 0.5, gold: 20000, scrap: 6000, keys: 2 },
  },
  sleepingblade: {
    giver: 'wren', level: 12, minLevel: 12 /* (2.107.2) not on top of the First Job at 10; the sword itself wakes at 10 */, name: 'The Sleeping Blade', goal: { spirit: 1 },
    offer: "I've had something hidden under the floor since before you could walk. It's a sword, and as far as I know nobody ever made it. It was just lying at the bottom of the well one morning, fast asleep.\n\nIf you draw it, it takes you somewhere else, and it only ever takes one person at a time. There are rooms down there full of everything it's ever cut, and they're all still on their feet. Clear out enough of them and it lets you meet whoever it couldn't finish, but it only stays awake for five minutes so don't hang about.\n\nTry the first floor and then come and tell me what you saw, because I've always wondered.",
    done: "Oh, thank goodness. I did start to wonder if you were coming back.\n\nYou keep it. There's another floor under every one you finish and there are some good things down there, but please keep an eye on the time, love.",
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
    offer: "I have kept a line for you on the watch roll for nineteen years and it has been empty the entire time, which has bothered me more than I like to admit. This morning Elder Wren finally said that I may fill it in.\n\nSo this is your first watch. Five Husks will come down the Greenwood road, and I would like you to stop them. Please do not go chasing the others up the road afterwards. Three people on this roll did that, and they did not come back.\n\nBlock one of their blows as well. I am told that you can, and I would very much like to write it down.",
    done: "You stopped all five and you came back through the gate. That goes down in ink.\n\nThere. You are on the second watch now, at the east fence. Bastian can tell you who you are replacing, if you really want to know.",
    reward: { exp: 0.5, gold: 40, item: 1, slot: 'helm' },
  },
  or_w2: {
    giver: 'bram', cls: 'warrior', origin: 'warrior', level: 3, after: 'or_w1', name: 'What the Forge Eats', goal: { gather: 4, item: 'Bent Blade', enemy: 'grunt', map: 'greenwood', chance: 0.6 },
    offer: "So you're on the watch now, which means you can't keep running around with the stuff I made you when you were little.\n\nThe Husks are still carrying whatever they had on them the day it happened, so bring me four of their bent blades. It's really good steel once you get the rust off.\n\nJust don't look at the maker's marks. I always do and I always end up wishing I hadn't.",
    done: "Oh, these are great. This one was made up at the Keep, and that one's just a kitchen knife. Somebody must've grabbed it on their way out the door.\n\nWell, it all goes in the same fire. It'll be hinges by the end of the week.",
    reward: { exp: 0.4, gold: 50 },
  },
  or_w3: {
    giver: 'registrar', cls: 'warrior', origin: 'warrior', level: 5, minLevel: 5 /* (2.122.1) not at 4: the meadow's spitters are level 7, and a Mender went down there */, after: 'or_w2', name: "Hold, Don't Chase", goal: { kill: 8, map: 'thistledown' }, twist: {"kind": "parry", "n": 2},
    offer: "Wenna Thistlewood has sent me a report from the meadow, and by that I mean she stood at the fence and shouted. They are coming in from both sides up there.\n\nPlease deal with eight of them. Bastian says you should let two of them swing first, block it, and then answer. He says that is the only difficult part of the whole job, and he has said it to me four times now.",
    done: "Eight of them, two blows blocked, and Wenna says you did not step on her clover even once. I have written down all three. Bastian is going to be unbearable about the second one.",
    reward: { exp: 0.6, gold: 70, item: 1, slot: 'chest' },
  },
  or_w4: {
    giver: 'registrar', cls: 'warrior', origin: 'warrior', level: 7, after: 'or_w3', name: 'The Old Post', goal: { sign: 'green_post' },
    offer: "There is a watch post on the Greenwood trail, just inside the trees, and according to my roll nobody has stood there for nineteen years.\n\nThe watchmen used to cut their names into the beam. Would you go up and read them for me? I have the same names in here, and I would sleep better if I knew that I had not missed anybody.",
    done: "They all match. Oh, that is a relief.\n\n...There is one more? And it looks new? Could you say it again for me, slowly?\n\nThat name is not on my roll. I have written down every single person who ever came through this gate, so whoever has been standing at that post, they did not come through Haven to get there.",
    reward: { exp: 0.4, gold: 60, tickets: 1 },
  },
  or_w5: {
    giver: 'bram', cls: 'warrior', origin: 'warrior', level: 9, after: 'or_w4', name: 'The One Who Kept Walking', goal: { kill: 8, enemy: 'grunt', map: 'greenwood' }, twist: {"kind": "leader", "name": "The Relief", "affix": "shielded"},
    offer: "There's a Husk who comes down to the fence every evening with a watchman's helmet on. He gets all the others lined up and then he just stands there waiting, like he's come to take over from whoever's on duty.\n\nNobody's had the heart to do anything about it, but you're on the watch now so I'm afraid it's you. He'll have his guard up, so let him swing, block it, and that'll open him up.\n\nBe nice about it, will you? I made that helmet for him.",
    done: "So it's done. He'll be up again by morning, but somebody took over his watch for once and he got a night off.\n\nOh, before I forget, there's a woman waiting for you by the well and she looks like a soldier to me. She asked who taught you to stand like that and I said nobody did, and she said that's exactly what she was hoping.",
    reward: { exp: 0.7, gold: 120 },
  },

  // Archer: Something for the Pot. Pip fetches the arrows; Hobb taught the waiting; Wenna's hives were kept clear.
  or_a1: {
    giver: 'pip', cls: 'archer', origin: 'archer', level: 1, name: 'Count Your Arrows', goal: { kill: 5, enemy: 'grunt', map: 'greenwood' }, twist: {"kind": "streak", "k": 2, "gap": 10},
    offer: "Are you going shooting? Can I count your arrows when you get back? I'm really good at counting! Last time you took eleven and only brought nine back and Hobb said that was two whole days of work lost in the grass.\n\nGet five Husks on the Greenwood road, and get two of them really quick, one after the other. And then I'm counting ALL of them.",
    done: "...nine, ten, eleven. Eleven! You got every single one back!\n\nHobb says an arrow's worth more than a Husk, because the Husk gets back up and the arrow doesn't. I think that's the cleverest thing he's ever said.",
    reward: { exp: 0.5, gold: 40, item: 1, slot: 'helm' },
  },
  or_a2: {
    giver: 'gw_hobb', cls: 'archer', origin: 'archer', level: 3, after: 'or_a1', name: 'Fletching', goal: { gather: 4, item: 'Grey Feather', enemy: 'grunt', map: 'greenwood', chance: 0.6 },
    offer: "Sit down, would you, you're scaring the fish. You do know you feed half this town, don't you?\n\nI'm the one who makes your arrows and I've completely run out of feathers. There hasn't been a bird anywhere near this road in nineteen years, but some of those Husks used to be hunters and they've still got feathers in their hats. Four grey ones should do it.\n\nYou'll have to put them down to get at the hats, though. Sorry about that.",
    done: "These are goose! Real grey goose! I haven't seen a goose go over since before you could walk.\n\nI'll have the arrows done by tomorrow. You just keep bringing the food home, because we all know who it comes from.",
    reward: { exp: 0.4, gold: 50 },
  },
  or_a3: {
    giver: 'gw_hobb', cls: 'archer', origin: 'archer', level: 5, minLevel: 5 /* (2.122.1) not at 4: the meadow's spitters are level 7, and a Mender went down there */, after: 'or_a2', name: 'Three in a Breath', goal: { kill: 8, map: 'thistledown' }, twist: {"kind": "streak", "k": 3, "gap": 8},
    offer: "You've been keeping the Husks off Wenna's hives for years, haven't you? Shooting from up in the trees so she wouldn't notice. She thinks she's just been lucky. I haven't said a word.\n\nThere's a lot more of them this week. Take down eight up on Thistledown Meadow and get three of those one right after the other, because you can't stand around admiring your shot when there's a crowd coming at you.",
    done: "Three in a row, that fast? You used to put holes in all my fishing floats, and now look at you.\n\nDid you know you blink right before you let go? I only mention it because some stranger came up and told me that yesterday. I didn't say where you live.",
    reward: { exp: 0.6, gold: 70, item: 1, slot: 'chest' },
  },
  or_a4: {
    giver: 'th_wenna', cls: 'archer', origin: 'archer', level: 7, after: 'or_a3', name: 'The High Branch', goal: { sign: 'thistle_oak' },
    offer: "So it was YOU! Hobb told me. All these years I've been thanking the weather for it.\n\nI could do with your help again, actually. Somebody's been up in the lookout oak in the middle of the meadow. The bees went quiet for a whole afternoon, and they only ever do that when there's a stranger standing really still. Would you climb up and see what's there?",
    done: "There's an arrow stuck in my oak? And it's higher up than the ladder even goes?\n\nBlack feathers, so it's not one of Hobb's and it's definitely not one of yours. Whoever it was can really shoot. And I think they wanted it found by somebody who climbs.",
    reward: { exp: 0.4, gold: 60, tickets: 1 },
  },
  or_a5: {
    giver: 'gw_hobb', cls: 'archer', origin: 'archer', level: 9, after: 'or_a4', name: "The Shot You Don't Take", goal: { kill: 8, enemy: 'grunt', map: 'greenwood' }, twist: {"kind": "leader", "name": "The Horn-Caller", "affix": "swift"},
    offer: "There's a Husk up the trail with a hunting horn. He hasn't got any breath to blow it with, but he lifts it up every evening anyway and all the others come to him. He was the master of the hunt, before. I used to carry his bags when I was a boy.\n\nPut eight of them down and then him. He's really quick, so keep moving or he'll be on you before you've even drawn.\n\nAnd leave the horn where it lands, please, because he'll be looking for it tomorrow.",
    done: "You left it there for him? Good. Thank you, I mean it.\n\nNow, don't panic, but there's an arrow with black feathers stuck in your front door. And somebody's been sitting on Wren's roof since noon and hasn't moved once. I'm fairly sure they're waiting for you.",
    reward: { exp: 0.7, gold: 120 },
  },

  // Rogue: Quiet Feet. Sister Odile's stall (and, through her, Merrow's shop) runs on what comes back; Pip watches the
  // gate. (Merrow and Aldo give no quests: a shop is only a shop, test/use.test.mjs.)
  or_r1: {
    giver: 'odile', cls: 'rogue', origin: 'rogue', level: 1, name: 'After Dark', goal: { kill: 5, enemy: 'grunt', map: 'greenwood' }, twist: {"kind": "riposte", "n": 1},
    offer: "Pull that shutter closed behind you, would you, love?\n\nThere are five Husks just standing around my seed cart on the Greenwood road and it's planting week. They'll turn round for a noise and they'll turn round for a light, but they never seem to notice you at all. I've been watching.\n\nSo go quietly. If one of them does swing at you, block it and then hit it right back.",
    done: "I didn't even hear the gate! One of these days you're going to make me jump straight into the pickles.\n\nAnd you didn't step on a single plant, either. Everybody steps on the marjoram.",
    reward: { exp: 0.5, gold: 40, item: 1, slot: 'helm' },
  },
  or_r2: {
    giver: 'odile', cls: 'rogue', origin: 'rogue', level: 3, after: 'or_r1', name: 'Bottles', goal: { gather: 4, item: 'Stoppered Bottle', enemy: 'grunt', map: 'greenwood', chance: 0.6 },
    offer: "Merrow's nearly out of bottles and he's far too proud to ask anybody for help, so I'm asking you, and he's not to know about it.\n\nSome of the Husks used to be traders. They're the ones in aprons and they've still got all their little sample bottles on them. Bring me four, and make sure the stoppers are still in.",
    done: "There isn't even a chip on them! I'll leave them on his doorstep and I won't say anything. He'll know it was us, of course, and he won't say anything either.\n\nBut then he'll charge me half price for about a month, because that's how Merrow says thank you.",
    reward: { exp: 0.4, gold: 50 },
  },
  or_r3: {
    giver: 'odile', cls: 'rogue', origin: 'rogue', level: 5, minLevel: 5 /* (2.122.1) not at 4: the meadow's spitters are level 7, and a Mender went down there */, after: 'or_r2', name: 'Let Them Swing First', goal: { kill: 8, map: 'thistledown' }, twist: {"kind": "riposte", "n": 2},
    offer: "All of my fever medicine grows up on Thistledown Meadow and I can't get anywhere near it this week. Would you clear out eight of them for me?\n\nAnd I want you to wait for it, twice. Let them have the first swing, block it, and then hit back. I've been setting broken bones for thirty years, love, and it's nearly always the ones who rushed in.",
    done: "You got all eight and there's nothing for me to bandage! I'll be out of a job at this rate.\n\nSomething really odd happened, though. A woman came and bought some ointment this morning, and she paid and she was very polite, and I can't for the life of me remember what she looked like. I never forget a face.",
    reward: { exp: 0.6, gold: 70, item: 1, slot: 'chest' },
  },
  or_r4: {
    giver: 'pip', cls: 'rogue', origin: 'rogue', level: 7, after: 'or_r3', name: 'Chalk', goal: { sign: 'green_toll' },
    offer: "I know where you go. You go up to the toll-house and you put a chalk mark on the doorpost so you know how far you got. I haven't told anybody! I only know because I watch the gate.\n\nBut somebody else came in last night, and they used the gap in the fence. Your gap! It was a lady and she didn't make the loose board creak, and EVERYBODY makes the loose board creak. Even you do.\n\nGo and look at your marks, because I bet she's been there.",
    done: "There's one that isn't yours? And it's further up than yours is?\n\nSo she's been further than you. ...I don't think she's a robber. Robbers wouldn't leave a mark to say they were there.",
    reward: { exp: 0.4, gold: 60, tickets: 1 },
  },
  or_r5: {
    giver: 'odile', cls: 'rogue', origin: 'rogue', level: 9, after: 'or_r4', name: 'The Carter', goal: { kill: 8, enemy: 'grunt', map: 'greenwood' }, twist: {"kind": "leader", "name": "The Carter", "affix": "vampiric"},
    offer: "That trader still walks the road every night with his whole caravan of Husks trailing along behind him, and he's right between you and the last of my crates.\n\nPut him down and don't let him hit you, because he gets stronger every time he does.\n\nAnd don't bring me anything of his. He was a horrible man when he was alive and I'm not having it in my house.",
    done: "You didn't take anything? Good.\n\nNow go home, love. I walked past just now and your door was unlocked from the inside. I don't think you'll find anything missing. I think somebody just wanted you to know that they could.\n\nThen go and stand by the well for a bit and see who's pretending not to look at you.",
    reward: { exp: 0.7, gold: 120 },
  },

  // Mage: Small Wants. Ines keeps a second book, of everything odd that has happened near you; Odile, a physician's
  // apprentice once, knows more than she says.
  or_m1: {
    giver: 'registrar', cls: 'mage', origin: 'mage', level: 1, name: 'Not Near the Rolls', goal: { kill: 5, enemy: 'grunt', map: 'greenwood' }, twist: {"kind": "many", "k": 2, "n": 1},
    offer: "Would you stand back from the desk, please? A little further. Thank you.\n\nI keep a second book, called Occurrences, and I am sorry to say that you are on nearly every page of it. There is a candle that lit itself when you looked at it. There is a kettle that boiled before I had filled it.\n\nI would like to see you do it on purpose for once. Please go and practise on five Husks on the Greenwood road, where there is nothing left to burn, and try to hit two of them with one spell.",
    done: "You hit two of them at once, and you actually meant to? I have started a whole new column for that. It is called Intended.\n\nYours is the first line in it. Aldo Vane has a book about magic that he says he should never lend to anyone, and I have told him that he is lending it to you.",
    reward: { exp: 0.5, gold: 40, item: 1, slot: 'helm' },
  },
  or_m2: {
    giver: 'registrar', cls: 'mage', origin: 'mage', level: 3, after: 'or_m1', name: 'Borrowed Light', goal: { gather: 4, item: 'Mote of Light', enemy: 'grunt', map: 'greenwood', chance: 0.6 },
    offer: "I have a question for my second book, and it is keeping me up at night. The Husks have a small light around their hands. When they fall it comes loose, and it does not go out.\n\nWould you bring me four of those lights in a jar? Any jar will do.\n\nI know the name of every person who ever came down that road, and I have no idea what that light is. I do not like it when I cannot write something down.",
    done: "Four of them. And they all lean towards you through the glass, look. They do not do that for me. I checked twice.\n\nI am going to put them down as \"unclaimed\". For now.",
    reward: { exp: 0.4, gold: 50 },
  },
  or_m3: {
    giver: 'odile', cls: 'mage', origin: 'mage', level: 5, minLevel: 5 /* (2.122.1) not at 4: the meadow's spitters are level 7, and a Mender went down there */, after: 'or_m2', name: 'Keep Your Head', goal: { kill: 8, map: 'thistledown' }, twist: {"kind": "parry", "n": 2},
    offer: "Ines has got you setting fire to things, hasn't she? Don't look so surprised, half the town knows about that book.\n\nI'll tell you the bit she can't write down. Making the magic happen is the easy part. It's keeping hold of it while somebody's swinging at your head that's hard, and that's how people end up in my chair.\n\nSo go and fight eight of them up on Thistledown Meadow, and block two while you're doing it, and don't you dare lose your concentration.",
    done: "You've still got both your eyebrows! Merrow owes me a penny.\n\nThere was a man at my stall asking about you, by the way. Very tall. He said the ground's been humming under Haven for nineteen years and this week it's changed its note. I told him I only do herbs.",
    reward: { exp: 0.6, gold: 70, item: 1, slot: 'chest' },
  },
  or_m4: {
    giver: 'registrar', cls: 'mage', origin: 'mage', level: 7, after: 'or_m3', name: 'The Line Under the Road', goal: { sign: 'green_stone' },
    offer: "The oldest book I have belonged to a surveyor, and it shows every road there ever was. But under each of them there is a second line, in red, and it does not follow any road at all.\n\nOne of those red lines goes right under the standing stone on the Greenwood trail, and then it goes under this desk.\n\nPlease put your hand on that stone and tell me what you feel. I would like to know if I have been carefully looking after a mistake for nineteen years.",
    done: "It hums, and it is warm. So the red lines are real.\n\nAnd you say somebody had been standing there before you? I have nobody in any of my books who would know about this, and I find that I do not like it one bit.",
    reward: { exp: 0.4, gold: 60, tickets: 1 },
  },
  or_m5: {
    giver: 'registrar', cls: 'mage', origin: 'mage', level: 9, after: 'or_m4', name: 'What Answers', goal: { kill: 8, enemy: 'grunt', map: 'greenwood' }, twist: {"kind": "leader", "name": "The Lecturer", "affix": "reflective"},
    offer: "One of the Husks wears a scholar's hood, and every evening the others gather round it as if it were reading to them. It was the reader up at the Keep. I know its name, but I would rather not say it out loud.\n\nPlease put eight of them down, and then the reader. If you hit it with your staff it will hit you back just as hard, so use two spells on it first. I think it would have enjoyed that.\n\nAnd walk home past the stone when you are done.",
    done: "The humming had stopped? And there was a man there with his hand flat on the stone, listening to it?\n\nHe came through my gate an hour ago. He gave me his name before I had even asked for it, and then he told me that he had come here for you. He is waiting by the well.\n\nGo and learn from him properly. All I have ever been able to do is write things down.",
    reward: { exp: 0.7, gold: 120 },
  },

  // (1.92) The towns' quests: one from each of a town's three people. A job on the region's road (with its twist),
  // a look at its side map, and its danger map (a quest for much later, at the danger map's own level).
  cw_kilns: {
    giver: 'cw_marta', level: 22, name: 'Cold Kilns', goal: { kill: 10, enemy: 'imp', map: 'ridge' }, twist: {"kind": "parry", "n": 3},
    offer: "There's these little burning creatures up on the Ridge, and at night they come down and sit in our cold kilns like they remember them. If you could put ten of them out then we can finally get the east row lit again.\n\nThey swing all over the place, so block three of them and don't let them burn you, whatever you do. A bad burn's a week off work.",
    done: "The east row's lit! Can you hear it crackling? I haven't heard that in years.\n\nHere, please take this. We've always paid people properly here and I'm not about to stop.",
    reward: { exp: 0.8, gold: 120, scrap: 20, item: 2 },
  },
  cw_hollow: {
    giver: 'cw_odo', level: 26, name: 'The Back Way', goal: { reach: 'cinderhollow' },
    offer: "The main road up to the Keep is completely out in the open. There's another way through Cinder Hollow and the carts always used to go through there when the wind was bad, but nobody's used it in years.\n\nWould you go and see if it still comes out the other side? I'm not sending a cart in there until somebody's had a look.",
    done: "So it still goes all the way through? Well, that's one thing the star didn't manage to take off us.\n\nHere, it's what I'd have paid you to drive a load.",
    reward: { exp: 0.3, gold: 100, scrap: 15 },
  },
  // (1.92) and once the side map is found, something to do on it: the second half of a region's levels had no quest at all
  cw_ruts: {
    giver: 'cw_odo', level: 27, after: 'cw_hollow', name: 'Clear Running', goal: { kill: 10, map: 'cinderhollow' }, twist: {"kind": "streak", "k": 3, "gap": 8},
    offer: "So the back road's still there, but that's no use to me at all while it's full of creatures. One person can sneak past them. A cart really can't.\n\nClear ten of them out of the Hollow and get three of those quickly, one after another, and I reckon the rest will go and live somewhere else.",
    done: "You got ten of them and you didn't even stop? Thank you.\n\nI know the cart's still not going anywhere. But it could now, if somebody needed it to, and that makes a difference to me.",
    reward: { exp: 0.8, gold: 140, scrap: 20, item: 3 },
  },
  cw_smoulder: {
    giver: 'cw_bran', level: 50, name: 'Where the Ground Smokes', goal: { reach: 'smoulder' },
    offer: "When I was on the Keep's wall, I could see a place on the far side where the ground was smoking. We called it the Smoulder. Something had come up from underneath, and it didn't belong here. My captain said I was imagining it.\n\nDon't go there until you're much stronger. When you are, go and look, and tell me I wasn't lying.",
    done: "So it's real. And I can see from your face that it's worse than it looked.\n\nThank you. I was starting to think I really did imagine it. Take this. I saved it up over eleven years on that wall, and I've got nothing to spend it on.",
    reward: { exp: 0.6, gold: 320, item: 4, dust: 2 },
  },
  hs_pack: {
    giver: 'hs_ingrid', level: 42, name: 'Thin the Pack', goal: { kill: 12, enemy: 'wolf', map: 'frost' }, twist: {"kind": "streak", "k": 3, "gap": 8},
    offer: "The wolves have learned which path our woodcutters use, guest. If there were twelve fewer of them, we could bring firewood down the pass again.\n\nThey hunt together. Take down three quickly, one after another, before they can surround you, and the rest will lose heart.",
    done: "The wood's in. You must have heard the axes.\n\nPlease take this. And there'll always be a place for you by the fire.",
    reward: { exp: 0.8, gold: 200, scrap: 30, item: 3 },
  },
  hs_tarn: {
    giver: 'hs_tove', level: 44, name: 'Still Water', goal: { reach: 'tarn' },
    offer: "There's a lake west of here that never quite freezes over. It used to be good fishing, but nobody's been there since the wolves came down.\n\nWould you go and look at the ice for me, guest? If the water's still black in the middle, then the fish are still there.",
    done: "It's still black in the middle? Ha! I knew it! That lake has never let us down.\n\nHere. I found this in my nets once, and I've never known what to do with it.",
    reward: { exp: 0.3, gold: 170, scrap: 20 },
  },
  hs_ice: {
    giver: 'hs_tove', level: 46, after: 'hs_tarn', name: 'Standing on the Ice', goal: { kill: 6, enemy: 'knight', map: 'tarn' }, twist: {"kind": "parry", "n": 3},
    offer: "There's something else out on that lake, guest. Knights from Asterfell, by the look of their armour, standing on the ice as if somebody had told them to guard it. I don't think anybody ever told them to stop.\n\nPut six of them down and we can fish there again. They swing slowly, but they hit hard. Block three of those blows.",
    done: "Six of them, and you didn't fall through the ice? You're lighter on your feet than you look.\n\nMy lines go in tomorrow. The first fish is yours, if you're nearby. If you aren't, take this instead.",
    reward: { exp: 0.9, gold: 230, scrap: 30, item: 3 },
  },
  hs_night: {
    giver: 'hs_arne', level: 60, name: 'Where Morning Does Not Come', goal: { reach: 'longnight' },
    offer: "North of the pass there's a valley where the morning never comes. A man can walk into it at noon and find that it's dark.\n\nIt wasn't like that before the star fell. Something is waking up under the snow there. Leave it alone until you're much stronger, guest. Then go and see it, and come back and tell me that I didn't dream it.",
    done: "You went in, and you came out again. Three of my friends didn't.\n\nSo it's true. I've told people about it for years, and I could see that they felt sorry for me. Take this. I've been keeping it for whoever believed me enough to go and look.",
    reward: { exp: 0.6, gold: 420, item: 4, dust: 2 },
  },
  sg_scarabs: {
    giver: 'sg_sefa', level: 52, name: 'A Fair Measure', goal: { kill: 12, enemy: 'scarab', map: 'dunes' }, twist: {"kind": "streak", "k": 3, "gap": 10},
    offer: "Forgive me for getting straight to business, but there are giant beetles in our salt pans. If you could remove twelve of them, we could go back to work.\n\nTake three quickly, one after another. The others will see it and move away. That's how our guards used to do it.",
    done: "The pans are clear, and people are working already. You've done us a great service.\n\nHere is your payment. Please count it. Nobody will be offended. We count everything here.",
    reward: { exp: 0.8, gold: 260, scrap: 35, item: 3 },
  },
  sg_flats: {
    giver: 'sg_nilo', level: 54, name: 'What the Heat Left', goal: { reach: 'glassflats' },
    offer: "West of the gate, the sand has all turned to glass. It's as flat as a table. We call it the Glass Flats, and it's the best picking in the desert, but nobody goes since the golems started walking.\n\nI'd like to know how far the glass goes now. Some years it spreads. Would you go and see?",
    done: "It's further than last year? I thought so. It's still spreading.\n\nHere, this is made from the good glass. You've earned a picker's share.",
    reward: { exp: 0.3, gold: 220, scrap: 25 },
  },
  sg_singer: {
    giver: 'sg_nilo', level: 56, after: 'sg_flats', name: 'An Honest Scale', goal: { kill: 6, enemy: 'shaman', map: 'glassflats' }, twist: {"kind": "leader", "name": "The Glass-Singer", "affix": "reflective"},
    offer: "There are creatures in hoods out on the Flats. They sing at the glass, and it cracks. Broken glass is no good to me. Would you get rid of six of them?\n\nOne of them sings louder than all the others, and it shines like a mirror. Your attacks will bounce off it, so use your skills first. That's the one that's doing most of the damage.",
    done: "It's quiet out there now? Then the glass will be safe, and I'll have work for the whole season.\n\nHere's your share. You can check the scale if you like. Everybody does.",
    reward: { exp: 0.9, gold: 280, scrap: 35, item: 3 },
  },
  sg_sands: {
    giver: 'sg_dalia', level: 70, name: 'A Choir Through a Wall', goal: { reach: 'singingsands' },
    offer: "To the south, past the last well, the dunes sing. It's very low, like people singing in the next room. Caravans have always gone around it. Now it's louder, and it's closer.\n\nIt isn't the wind. Something has come up from under the sand. Please don't go there until you're much stronger. When you are, go and listen, and tell me how far it has come.",
    done: "It's as close as that? Then the south road is finished. I'll have to tell the other guides tonight.\n\nYou've probably saved a caravan or two, and they'll never know it. Please take this from all of us.",
    reward: { exp: 0.6, gold: 520, item: 4, dust: 3 },
  },
  lr_caps: {
    giver: 'lr_pell', level: 62, name: 'Trim the Wick', goal: { kill: 12, enemy: 'sporecap', map: 'hollow' }, twist: {"kind": "leader", "name": "The Lamp-Leaner", "affix": "shielded"},
    offer: "The mushroom creatures have come right up to our outer lamps. They hate the light, so they lean on the lamps until they go out. If you clear twelve of them, our lamplighters can do their rounds again.\n\nOne of them is taller than the lamp-posts, and the rest follow it. It has a shield. Block one of its blows to break it.",
    done: "The outer lamps are burning again. You can see the path all the way to the Hollow.\n\nThank you. Here, this is from everyone in the town. We took turns putting something in.",
    reward: { exp: 0.8, gold: 320, scrap: 40, item: 3 },
  },
  lr_grotto: {
    giver: 'lr_mirren', level: 64, name: 'Falling Light', goal: { reach: 'sporefall' },
    offer: "There's a cave below our farms where glowing spores fall from the roof like snow. It's called Sporefall. Our very first seeds came from there.\n\nNobody's been down since the Mycelord closed off his garden. Would you go and see if they're still falling? If they are, we'll have something to plant next year.",
    done: "They're still falling? Oh, that's wonderful. You've no idea how worried I've been.\n\nHere, take this. And keep your lamp lit on the way home.",
    reward: { exp: 0.3, gold: 270, scrap: 30 },
  },
  lr_seed: {
    giver: 'lr_mirren', level: 66, after: 'lr_grotto', name: 'Seed for Next Year', goal: { kill: 12, map: 'sporefall' }, twist: {"kind": "streak", "k": 4, "gap": 8},
    offer: "The spores are still falling, but there are creatures sitting underneath, eating them before they reach the ground.\n\nWould you clear twelve of them? They run off in all directions if you're slow, so take four quickly, one after another.",
    done: "All twelve? And the spores are still glowing? Thank you, thank you.\n\nWe'll take the baskets down tonight. I put this aside for whoever made it possible, and that's you.",
    reward: { exp: 0.9, gold: 330, scrap: 40, item: 3 },
  },
  lr_bed: {
    giver: 'lr_hush', level: 80, name: 'The Mother Bed', goal: { reach: 'motherbed' },
    offer: "There's a place deeper than the farms. The mushrooms there don't grow out of the ground. The ground grows out of them.\n\nWe call it the Mother Bed. It wasn't there before. Something underneath has pushed it up. Don't go until you're much stronger. Then go and look at it, once, and come back. Don't touch anything. Try not to breathe too deeply.",
    done: "You saw it. And you're standing here talking to me, so you didn't breathe too deeply. Good.\n\nWe'll have to double the lamps on the lower path. Here, take this. I kept it for the day somebody told me I was right. I really hoped I was wrong.",
    reward: { exp: 0.6, gold: 620, item: 4, dust: 3 },
  },
  wb_wraiths: {
    giver: 'wb_brisa', level: 72, name: 'Clear Air', goal: { kill: 12, enemy: 'wraith', map: 'spire' }, twist: {"kind": "riposte", "n": 3},
    offer: "There are Wraiths floating up from the Cliffs, and they're getting tangled in our signal lines. If twelve of them were gone, we could fly the flags properly again.\n\nThey hit you and drift away. Don't chase them. Let them attack, block it, and hit back straight away. They're only solid for that moment. Do that to three of them.",
    done: "The lines are clear! Look at that flag. They'll be able to see it all the way from the Maw!\n\nHere's your pay. It isn't much, but it's everything we had in the box.",
    reward: { exp: 0.8, gold: 380, scrap: 45, item: 3 },
  },
  wb_shelf: {
    giver: 'wb_tam', level: 74, name: 'The High Shelf', goal: { reach: 'thunderhead' },
    offer: "Above the Cliffs there's a ledge called Thunderhead, right inside the storm. It has the strongest wind on the whole mountain. We used to fly our biggest kites from up there.\n\nWould you go up and see if the anchor rings are still in the stone? If they are, I can fly a kite so high that they'll see it from Last Light!",
    done: "The rings are still there? Ha! Yes! ...Sorry. I've been waiting for this since I was ten.\n\nHere, take this. If you ever see a kite over the crater, that's me saying thank you.",
    reward: { exp: 0.3, gold: 320, scrap: 35 },
  },
  wb_rings: {
    giver: 'wb_tam', level: 76, after: 'wb_shelf', name: 'Something to Hold On To', goal: { kill: 6, enemy: 'brute', map: 'thunderhead' }, twist: {"kind": "riposte", "n": 2},
    offer: "The rings are still there, so the kite can go up. But there are Crushers camped on top of the anchor stones, and I can't exactly ask them to move.\n\nCould you clear six of them? They swing very slowly, so you can see it coming. Block it, and hit back before they get their balance. Do that to two of them.",
    done: "The ledge is clear? Then she's going up as soon as the wind drops a little. They'll see her all the way from Last Light!\n\nHere, this is for you. I was going to give you some string, but my mum said that wasn't enough.",
    reward: { exp: 1, gold: 380, scrap: 45, item: 3 },
  },
  wb_stair: {
    giver: 'wb_corrin', level: 90, name: 'Which Step', goal: { reach: 'drownedstair' },
    offer: "There's a stair under the Cliffs that goes down to the sea. The tide used to cover the bottom twelve steps.\n\nNow it covers a hundred, and the water's the wrong colour, and things come up out of it at night. Leave it alone until you're a lot stronger. Then go down as far as it's dry, and tell me which step you got to.",
    done: "It's as high as that? Then I'll have to move my post further up tonight.\n\nThank you for going. Nobody else would. Here, take this, and hold on tight out there.",
    reward: { exp: 0.6, gold: 720, item: 5, dust: 4 },
  },
  la_maw: {
    giver: 'la_ansel', level: 82, name: 'The Watch Keeps', goal: { kill: 12, enemy: 'golem', map: 'maw' }, twist: {"kind": "parry", "n": 4},
    offer: "Golems from the Maw have started walking on our supply road. They're slow, but they never stop. If you break twelve of them, the people who bring our lamp oil can get through again.\n\nThey hit very hard. Don't try to take the blow. Block four of them, and they'll leave themselves open.",
    done: "The oil has arrived. If you look up tonight, you'll see that the beacon's brighter. That's because of you.\n\nPlease take this, from all of us. We don't have very much, but we'd like you to have it.",
    reward: { exp: 0.8, gold: 440, scrap: 50, item: 4 },
  },
  la_fields: {
    giver: 'la_corin', level: 84, name: 'Fallen Glass', goal: { reach: 'glassfields' },
    offer: "Between the Maw and the Sanctum, the ground is covered in glass. It broke off the star as it fell. We made the lens for our beacon out of one piece.\n\nThe lens is going cloudy now. Could you go and see if there are any clear pieces left? My eyes aren't good enough to look for myself.",
    done: "There are still clear ones? Then I can make a new lens, and they'll be able to see us from Windbreak again.\n\nHere. I made this in the evenings, when there was nothing else to do. I'd like you to have it.",
    reward: { exp: 0.3, gold: 380, scrap: 40 },
  },
  la_lens: {
    giver: 'la_corin', level: 87, after: 'la_fields', name: 'Clear Pieces', goal: { kill: 9, enemy: 'imp', map: 'glassfields' }, twist: {"kind": "thief", "name": "The Glass-Hoarder"},
    offer: "We know that the clear glass is out there. The trouble is picking it up. The fire imps have moved in, because they like seeing their own flames in it.\n\nPut nine of them out, please. One of them has been collecting the best pieces for itself, and it runs away as soon as it sees anyone. Try to catch it.",
    done: "Nine of them, and the pieces aren't broken! The first ones have been carried in already.\n\nIt'll take me all winter to grind the new lens. When it's finished, look up. Take this, please.",
    reward: { exp: 1, gold: 440, scrap: 50, item: 3 },
  },
  la_guard: {
    giver: 'la_wend', level: 92, name: 'The Old Guard', goal: { kill: 10, enemy: 'knight', map: 'sanctum' }, twist: {"kind": "parry", "n": 4},
    offer: "The knights in the Sanctum are wearing the Queen's colours. We used to work beside them. They don't recognise us any more, and they won't let anybody climb the stair.\n\nPlease put ten of them down, as gently as you can. Block four of their attacks first. They were taught to respect that, and perhaps they still remember.",
    done: "Ten of them. Then ten of my old friends can rest tonight. Nobody else was ever going to do that for them.\n\nTake this. It belonged to one of our own watchmen. He'd be glad to know that it was going back up.",
    reward: { exp: 0.9, gold: 520, scrap: 55, item: 4, dust: 2 },
  },
  // (1.91) the First Job's test, one for each class's instructor (only yours stands by the well): a dozen on the
  // Greenwood Trail, where the hero has already been, with what they have, and then the four skills at once. (It was
  // set in the Fen first: the test bots, an average player's hands, died there with three skills.)
  job1_warrior: {
    giver: 'm_warrior', cls: 'warrior', level: 10, minLevel: 10, first: true, name: 'The First Job: Warrior', goal: { kill: 12, map: 'greenwood' }, twist: {"kind": "parry", "n": 3},
    offer: "So you're the one Elder Wren never stops talking about. Stand over here where I can see you, please.\n\n...Who taught you to stand like that? Nobody? I've spent thirty years trying to get grown men to stand like that.\n\nI still don't teach anybody until I've seen them hold their ground, not even you. So go and defeat twelve on the Greenwood Trail, block three of their blows, and then come back to me.",
    done: "All twelve, and you're not even limping? I give that test to soldiers who've had two years with me. I was going to tell you it was fine if you only managed five.\n\nYou're a Warrior now, and these four skills are yours. Practise every one of them, please. I can't wait to see what you're doing with them by the end of the week.",
    reward: { exp: 0.5, gold: 80, job1: true },
  },
  job1_archer: {
    giver: 'm_archer', cls: 'archer', level: 10, minLevel: 10, first: true, name: 'The First Job: Archer', goal: { kill: 12, map: 'greenwood' }, twist: {"kind": "streak", "k": 3, "gap": 8},
    offer: "Wren said you'd turn up. Go on, show me how you draw. ...Do that again?\n\nSorry. It's just that I drew a bow every single day for six years before my hands went that still. How long have you been doing this? No, don't tell me, I'll only get upset.\n\nGo to the Greenwood Trail and take down twelve, and get three of those one right after the other without stopping. I want to see if you can do it when something's trying to bite you.",
    done: "Twelve! I counted them from the roof, and then I counted them again because I didn't believe it.\n\nYou're an Archer now and these four skills are all yours. I normally teach them one at a time and it takes about a year. I really don't think you need me to do that.",
    reward: { exp: 0.5, gold: 80, job1: true },
  },
  job1_rogue: {
    giver: 'm_rogue', cls: 'rogue', level: 10, minLevel: 10, first: true, name: 'The First Job: Rogue', goal: { kill: 12, map: 'greenwood' }, twist: {"kind": "riposte", "n": 2},
    offer: "You came in quietly. I only heard you because I was already listening for you, and nobody's ever got that close to me before. Not once.\n\nI've got four tricks that I don't show to just anybody, so I want to see how you work first.\n\nGo to the Greenwood Trail and take down twelve. Block when they go for you, and finish two of them by hitting straight back. You won't see me, but I'll be watching.",
    done: "Twelve of them, and nobody even saw you leave town. I lost you twice, and I was following you!\n\nYou're a Rogue now, so here are your four new tricks. Don't tell the others how quickly you got them, all right? Some of them have been asking me for years.",
    reward: { exp: 0.5, gold: 80, job1: true },
  },
  job1_mage: {
    giver: 'm_mage', cls: 'mage', level: 10, minLevel: 10, first: true, name: 'The First Job: Mage', goal: { kill: 12, map: 'greenwood' }, twist: {"kind": "parry", "n": 2}, // (the test bot could not gather three for one skill on the Trail: a parry, as every class can)
    offer: "Ah, hello. Do sit down, if you'd like to.\n\nWho taught you those three spells? ...No, I mean before that. Nobody? You worked that out by yourself?\n\nIt took me four years to hold a flame that steady. I'm going to need a minute. While I'm having it, would you go and defeat twelve on the Greenwood Trail with what you know, and block two of their attacks? I'd like to see whether you can do it again.",
    done: "All twelve? And you've still got all of your fingers? Do you have any idea how rare that is?\n\nYou're a Mage now, and these four spells are yours. I was going to give you one today and the rest of them next year, but I can't think of a single reason to make you wait. Try each of them. They all do something different.",
    reward: { exp: 0.5, gold: 80, job1: true },
  },
  // (1.98) The Second Job's trial. The doc of 12 December: "Each advancement is a visit to a master, a short trial, and
  // then every skill of that job lights up at once." The instructor names something of their own on the Warden's
  // Keep: eight of what walks it, and then it comes. Passed, they show the three paths (A Path of Your Own).
  job2_warrior: {
    giver: 'm_warrior', cls: 'warrior', level: 30, minLevel: 30, second: true, name: 'The Second Job: Warrior', goal: { kill: 8, map: 'keep' },
    twist: { kind: 'leader', trial: true, name: 'The Gate-Sergeant', type: 'knight', affix: 'shielded', level: 30, hp: 3.5, scale: 1.5, at: 1 },
    offer: "You look like somebody who's ready to choose a path, and I think you are too. But I need to know that you won't give way when it really matters.\n\nThere's a sergeant on the wall of the Keep. He trained all the soldiers up there and he's still training them, because nobody's ever told him that it's over. If you defeat eight of them, he'll come down to see who did it.\n\nHe's got the best guard of any soldier I ever commanded, so break it. Then come back here and we'll talk about your path.",
    waiting: "The sergeant's still up there. Defeat eight of his soldiers at the Warden's Keep and he'll come down to see who did it. If you turn one of his blows aside, his guard goes with it. He used to teach every new recruit that lesson, so it's a shame nobody ever told him.",
    done: "You broke his guard? By yourself? I never managed that, you know. Not in twenty years of trying.\n\nSo he can finally stop. Thank you. He was a good man, and I really ought to have gone up there myself.\n\nYou've earned your choice. There are three paths and there isn't a wrong one, so have a good look and take your time.",
    reward: { exp: 0.5, gold: 300, job2: true },
  },
  job2_archer: {
    giver: 'm_archer', cls: 'archer', level: 30, minLevel: 30, second: true, name: 'The Second Job: Archer', goal: { kill: 8, map: 'keep' },
    // (2.6.9) Ko Ko: "this guy is way too strong to beat for job advancements and not fun to fight". Every trial's leader
    // is now a test of the new job of about half a minute (test/trials-duel.mjs): health cut by half or more, its blows its
    // kind's own, and no Swift (it closed on an archer faster than she could step back, and wound up faster than she could read)
    twist: { kind: 'leader', trial: true, name: 'Old Quickfoot', type: 'stalker', level: 30, hp: 9, scale: 1.5, at: 1 },
    offer: "You've come to choose your path, haven't you? Not just yet. There's something I'd like you to do first.\n\nThere's this creature that runs along the walls of the Keep, and the soldiers used to call it Old Quickfoot. I shot at it three times, years ago, and I missed it three times. Please don't tell anybody that.\n\nTake down eight of the others and it'll come along to see what's going on. And don't blink!",
    waiting: "It's still running, is it? Defeat eight at the Warden's Keep first, and then Old Quickfoot comes along to have a look at you. It's faster than anything you've met so far, so aim for where it's going and not for where it is. I missed it three times, if that makes you feel any better.",
    done: "You got it? In one go? My three arrows are still stuck in that wall somewhere, you know.\n\nWell, you've definitely earned your choice. There are three ways an archer can go from here, so have a look.",
    reward: { exp: 0.5, gold: 300, job2: true },
  },
  job2_rogue: {
    giver: 'm_rogue', cls: 'rogue', level: 30, minLevel: 30, second: true, name: 'The Second Job: Rogue', goal: { kill: 8, map: 'keep' },
    twist: { kind: 'leader', trial: true, name: 'The Bailiff', type: 'brute', affix: 'vampiric', level: 30, hp: 4, scale: 1.5, at: 1 },
    offer: "So you'd like to choose your path. Everybody does, right about now.\n\nThere's one job to do first. There's a huge great thing in the Keep that the soldiers used to call the Bailiff, because it always caught people in the end. It even caught me once, when I was young, and nobody else has ever managed that.\n\nTake down eight of the others and it'll come looking for you. Every time it hits you it gets its strength back, so don't let it hit you.",
    waiting: "The Bailiff's still collecting, then. Defeat eight at the Warden's Keep and it'll come looking for you. It gets its strength back every time it hits you, so the trick is not to be hit. Yes, I know how that sounds. But that really is all there is to it.",
    done: "Then that's settled. I've been waiting twenty years to pay that one back, and you did it in an afternoon. I'm not sure if I should hug you or retire.\n\nYou've earned your choice. There are three paths, so pick whichever one makes you smile.",
    reward: { exp: 0.5, gold: 300, job2: true },
  },
  job2_mage: {
    giver: 'm_mage', cls: 'mage', level: 30, minLevel: 30, second: true, name: 'The Second Job: Mage', goal: { kill: 8, map: 'keep' },
    twist: { kind: 'leader', trial: true, name: 'The Glass Sentry', type: 'spitter', affix: 'reflective', level: 30, hp: 28, scale: 1.5, at: 1 },
    offer: "You've come to ask me which path is yours, haven't you? Please, sit down. We'll get to that.\n\nA long time ago a student of mine put a guard on the wall of the Keep, and he was terribly clever about it and built a mirror into it. Most attacks bounce straight off and hit whoever made them. He's gone now, but the guard's still up there and it's still hurting people.\n\nDefeat eight of the creatures in the Keep and it'll notice you. Hit it with two spells and the mirror cracks, and after that it's really quite ordinary.",
    waiting: "The guard's still standing, and I still feel bad about it. Defeat eight at the Warden's Keep and it'll turn round and look at you. Don't throw anything small at it, because the mirror sends it straight back. Two spells will crack it, and I think I can guess which two you're going to use.",
    done: "It's gone? Already? I sent four very good mages up there, and every one of them came home being chased by their own fireball.\n\nI should've taken it down myself years ago, but he was so proud of it that I just didn't have the heart.\n\nYou've earned your choice. There are three paths and there isn't a wrong one among them, so have a look.",
    reward: { exp: 0.5, gold: 300, job2: true },
  },
  // (1.98) The Third Job's trial, in Gloomcap's town: Hush sends the hero into the Hollow. Passed (with level 60 and the
  // Warden beaten), X and C come at once.
  job3: {
    giver: 'lr_hush', level: 60, minLevel: 60, third: true, name: 'The Third Job: Enlightenment', goal: { kill: 10, map: 'hollow' },
    twist: { kind: 'leader', trial: true, name: 'The Dark Between Lamps', type: 'wraith', level: 60, hp: 12, scale: 1.6, at: 1 },
    offer: "...\n\nSorry. I was listening. You feel as if you're about to understand something, don't you? I remember that.\n\nThere's a thing that fighters only seem to learn down here, where it's darkest: two skills that answer each other. I can't explain it. You have to be somewhere you can't see your own hands.\n\nGo into the Hollow and defeat ten of the creatures there. After that, something will come that's never been near a lamp. Listen for it. Then come back.",
    waiting: "Not yet. ...Sorry, I was listening for it. Defeat ten in the Hollow, and then something comes that's quicker than your eyes want it to be. Look after your lamp. And listen, because you'll hear it first.",
    done: "You heard it before you saw it. That's it. That's all there is to learn.\n\nYou have two new skills now, and each one answers the other. I think they were always yours. Keep your lamp lit on the way home.",
    reward: { exp: 0.5, gold: 600, job3: true },
  },
  gate: {
    giver: 'wren', level: 30, after: 'stones', name: 'The Locked Gate', goal: { reach: 'keep' }, // (1.91) after Other People's Words, not A Path of Your Own (the subclass moved to level 30: the road to the Keep does not wait on it)
    offer: "The gate of the Keep's been barred for nineteen years. The man who barred it did it to keep us all safe down here, and I'd like you to go and see what that cost him.",
    done: "His name's Aldric, and he was the best of the lot of them. He shut that gate so nothing could come down the road and get to us, and then he went and stood behind it. He's been there so long now that I don't think he even remembers why.",
    reward: { exp: 0.5, gold: 120, item: 2 },
  },
  longdrum: {
    // (2.117.0) the watch's second battle (sim/battles.js `drum`): this time they go up the hill themselves
    giver: 'wren', level: 31, minLevel: 31, after: 'gate', name: 'Nine Nights', goal: { battle: 'drum' },
    offer: "Have you heard it? It starts when the sun goes down and it doesn't stop until the morning. It's a drum, up at the Keep, and that's nine nights now. Nobody in Haven's getting any sleep.\n\nOda's taken the watch up there to put a stop to it. She made me promise not to tell you, because she thinks you've done enough for us already. Well, I've broken my promise. Go after them, love, and hurry.",
    done: "Oda read it to me. She got as far as \"so that they can get some sleep\" and then she had to stop.\n\nAll those evenings I've heard them on the road and closed my window. Nineteen years, and it was Aldric sending us help.\n\nListen, though. Can you hear that? That's nothing at all, that is. That's the first quiet night since I don't know when. Merrit's left you her good boots, she says they've never once let her slip, and you'll be going further in them than she will.",
    reward: { exp: 1, gold: 900, item: 4, slot: 'boots' },
  },
  warden: {
    giver: 'wren', level: 40, after: 'gate', name: 'Captain Aldric', goal: { kill: 1, boss: 'boss' },
    offer: "You can't reason with Captain Aldric. Believe me, I've tried. If you want to get any higher up then you'll have to go through him.\n\nJust be quick about it, please. He was very kind to me once.",
    done: "He'll be back on his feet already, I expect. But he got to stop for a minute, and nobody's given him that in nineteen years. Thank you, love.",
    reward: { exp: 1.2, gold: 400, item: 4, keys: 1, skill: 2 },
  },
  pass: {
    giver: 'wren', level: 42, after: 'warden', name: 'Past the Gate', goal: { reach: 'frost' },
    offer: "There's a frozen pass up above the Keep. The Queen climbed it with the child in her arms and I walked behind her until I just couldn't walk any more. There's a little pile of stones where I stopped. Would you go and find it for me?",
    done: "I should've carried you. The child, I mean, I should've carried the child. I did offer, but she wouldn't let go. She hadn't let go in three days.\n\n...You heard that, didn't you? Please don't ask me yet, love. I'll tell you, I promise I will.",
    reward: { exp: 0.5, gold: 160, item: 3 },
  },
  fourfires: {
    // (2.118.0) the wardens of the White Pass (sim/battles.js `fires`)
    giver: 'wren', level: 47, minLevel: 47, after: 'pass', name: 'Four Fires', goal: { battle: 'fires' },
    offer: "Halvard's been sitting by that well for two days now and he hasn't said a word to anybody. That's not like him at all.\n\nHis old students keep four fires burning up on the White Pass all winter, so that people can find their way down in the dark. He can see them from his window, and he says they've started going out.\n\nHe's too proud to ask you for help, and I'm not. Will you go up there and make sure they're all right, love?",
    done: "They all stopped, and they looked at you?\n\nI was there that night. It was me who took the message along the pass. \"Put out the lights, the little one's only just gone off.\" I must have said it to thirty people, and I never once thought to go back and tell them that they could light them again.\n\n...Never mind me, love. Halvard's gone to bed at last. He says he can see all four of them from his window, and he wanted you to have this.",
    reward: { exp: 1, gold: 1600, item: 4, slot: 'ring' },
  },
  gardener: {
    giver: 'wren', level: 70, after: 'pass', name: 'The Gardener', goal: { kill: 1, boss: 'boss2' },
    offer: "Brother Tobin was the gentlest man in all of Asterfell. He spent his last years looking for a way to let people die, because he couldn't bear to watch them suffer any more. Sister Odile won't talk about what he turned into.\n\nGive him the rest he was looking for, love, even if it doesn't last.",
    done: "He wanted so badly to fix it. They all did. There wasn't one wicked person among them, and I really need you to remember that when you reach the top.",
    reward: { exp: 1.2, gold: 700, item: 5, keys: 2, skill: 2 },
  },
  stormbell: {
    // (2.119.0) Kestrel Vane on the cliffs, alone (sim/battles.js `roof`)
    giver: 'wren', level: 72, minLevel: 72, after: 'gardener', name: 'The Storm Bell', goal: { battle: 'roof' },
    offer: "Three people have gone missing from the cliff road, up by Stormspire. Taken, Wynn says. Something comes down out of the cloud and picks them up, and nobody's seen them since.\n\nKestrel's going up there tonight to get them back, by himself, and he won't hear of anybody going with him. He's got forty arrows and he says that's plenty. He's the best there is, love, but he isn't young.\n\nGo up after him, would you? He'll be cross. I don't mind him being cross.",
    done: "They're all home. I've had them in here one after another, and every one of them says the same thing. They remember being cold, and then they remember somebody carrying them, and then they slept better than they had in years.\n\nAnd did you hear it, just before dawn? I didn't know that old bell still worked. I stood out in the square in my nightdress and I cried like a baby.\n\nKestrel was cross, by the way, for about as long as it took him to drink a cup of tea. He says this is for you, and that you're not to thank him.",
    reward: { exp: 1, gold: 2600, item: 5, slot: 'chest' },
  },
  stair: {
    giver: 'wren', level: 90, after: 'gardener', name: 'The Last Stair', goal: { reach: 'sanctum' },
    offer: "There's a cradle at the top of the last stair, and there's a name on it. I want you to read it yourself before you hear it from me.",
    done: "Yes. It's yours. You were the child.\n\nYou were dying, and no doctor could tell us why. So your mother carried you up to the star, and she wished that nothing she loved would ever be taken from her. You were the first one it saved.\n\nDidn't you ever wonder why you always wake up here, love?",
    reward: { exp: 0.5, gold: 300, item: 4 },
  },
  laststair: {
    // (2.120.0) the five masters, and the Queen's own guard (sim/battles.js `stair`)
    giver: 'wren', level: 95, minLevel: 95, after: 'stair', name: 'Five Landings', goal: { battle: 'stair' },
    offer: "I've told them who you are. I hope you don't mind, love. I told the five by the well, because they found me crying and they wouldn't go away until I told them why.\n\nYour mother's guard are on the last stair. She told them that nobody was to wake her, and they've been standing there ever since, and they're the best there ever were. Dame Ysolde trained them herself.\n\nThe five of them want to take you up. All of them, together. They've gone on ahead to the foot of the stair, and I don't think you could stop them if you tried.",
    done: "He said that? You've got so tall?\n\nThat was Captain Rourke. He used to carry you round the walls on his shoulders, so that you could say good night to all the guards. You had to say it to every single one or you wouldn't go to sleep.\n\n...I'm all right. I'm all right, love. It's only that I didn't think there was anybody left who remembered you but me.",
    reward: { exp: 1, gold: 5000, item: 5, slot: 'weapon' },
  },
  unmade: {
    giver: 'wren', level: 100, after: 'stair', name: 'Let Her Rest', goal: { kill: 1, boss: 'boss3' },
    offer: "The creature in the Sanctum is your mother.\n\nThe star poured everything it had into you, and you were too small and too sick to hold it. It came out of you all at once and rolled down the mountain like light. It should have killed everyone. But she wished that nothing she loved would ever be taken from her, and she loved the whole kingdom. So nobody died. They stayed like this instead.\n\nPut her to rest, child. There's nobody else I can ask.",
    done: "She'll get up again. The wish holds for as long as there's something left that she loves, and she'll never stop loving you, and you can't die.\n\nSo I don't think it ever ends. All we can do is let her sleep, two minutes at a time.\n\nI should have told you when you were small. I'm sorry, love.",
    reward: { exp: 0, gold: 2000, item: 6, keys: 3, skill: 3 },
  },
  // (0.58) Once on each world tier, every life: the higher the tier, the more she has kept for you.
  again: {
    giver: 'wren', level: 100, after: 'unmade', repeat: true, perTier: true, name: 'Come Home', goal: { kill: 1, boss: 'boss3' },
    offer: "She asks every knight who reaches her whether the child is safe. So go up there and let her see that you are, and then let her sleep.\n\nThe further you've been, the more she'll have for you, because she keeps whatever the other knights left behind.",
    done: "That's two whole minutes of quiet on the mountain, and it's more than any of us managed in nineteen years. Take these. They were left for whoever came home.",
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
    offer: "I told you there was no ending. That was a lie, and I've been telling it for nineteen years.\n\nThere's a letter buried under the stones on the frozen pass, where I stopped following her. I put it there on the night I carried you down. Go and read it. Then come back and be angry with me.",
    done: "I didn't burn it. I couldn't even do that. I buried it, and I raised you, and I told myself there was no way to end this. But there was. The ending is you.\n\nThe Waygate will take you to the city, now that you know it's there. I won't stop you. I never could stop anyone in your family.",
    reward: { exp: 0, gold: 1500, item: 5, keys: 2, tickets: 2 },
  },
  sand: {
    giver: 'wren', level: 100, after: 'w', name: 'Under the Sand', goal: { reach: 'asterfell' },
    offer: "Asterfell isn't gone. It's under the Dunes, held up by the glass the star made, and everyone who was in it is still in it. Now that The Unmade has fallen the way down is open.\n\nBe careful, love. They're having a celebration.",
    done: "Of course there are banners. It was your naming day, child, and the whole city came out for it. Then the star came down and the day never ended.",
    reward: { exp: 0, gold: 1200, item: 5, tickets: 2 },
  },
  survey: {
    giver: 'odile', level: 100, after: 'sand', name: "Tobin's Survey", goal: { signs: ['aster2', 'aster3', 'aster4', 'aster5'], what: "Read Tobin's 4 survey stones" },
    offer: "Wren told me what was in that letter under the stones. So Tobin found a way after all, and he never said a word to me about it.\n\nHe measured everything and he always wrote it down. There are four stones in Asterfell with his notes on them. Please find them and read them, love, because we need to know everything that he knew.",
    done: "So he knew. All those years in the garden he knew exactly how to end it, and he kept on looking for another way so that nobody would ever have to ask you to do it.\n\nThe court is in the middle of the city. If something's keeping that day from ending then that's where it'll be.",
    reward: { exp: 0, gold: 1400, item: 5, keys: 2 },
  },

  court: {
    giver: 'wren', level: 100, after: 'survey', name: 'The Frozen Court', goal: { kill: 1, boss: 'herald' },
    offer: "Odile says the court is still holding your naming day. The Herald is still reading out the proclamation. He's been reading it for nineteen years and he's never once got to the end.\n\nLet him finish it, child. Whatever's underneath the court will have to answer to you after that.",
    done: "He finished it? Then you've been properly named, nineteen years late, and the whole city heard it.\n\nUnder the court is the well where the star came down, and it'll speak to you. Whatever it offers you, remember what Tobin wrote. Ask it to keep nothing for you and it will let go.",
    reward: { exp: 0, gold: 2400, item: 6, keys: 3, tickets: 3 },
  },
  starwell: {
    giver: 'wren', level: 100, after: 'court', name: 'The Starwell', goal: { kill: 1, boss: 'asker' },
    offer: "Go down to the well. It's going to ask you what you want. It asked your mother as well, and she answered with her whole heart.\n\nTry to ask it for nothing. The Waygate knows the way now.",
    done: "You came back. Did it offer you everything? It offered her everything too.\n\nThere's one more thing to do down there, but I can't ask it of you yet. Rest first. Stay home for a little while.",
    reward: { exp: 0, gold: 3000, item: 6, keys: 4, tickets: 4 },
  },

  // --- Act III: the Primordials (0.54; the Act III design doc) -------------------------------------
  // Opened once you have seen the Unwish ending and been reborn at least once; each quest done opens the
  // next Depth, and stays done through every rebirth after (the rebirth record keeps it).
  deep1: {
    giver: 'wren', level: 100, act3: true, name: 'The Low Water', goal: { sign: 'sealed' }, deep: 6,
    offer: "You're back, and all in one piece. Every time you walk through that door I hope that the mountain's finished with you.\n\nIt hasn't. Something under the Starwell is breathing. Tobin wrote about it once and then he sealed the page up so the Queen would never read it, and it's buried under the court steps in Asterfell.\n\nFind it and read it, and then decide whether you even want to go down there.",
    done: "So it was never a fever. The court wanted you gone, and somebody was feeding that wish on purpose, and something under the mountain grew fat on it. And the star wasn't the only one.\n\nThere's a crack under the Starwell now and the Waygate will take you down through it, into the Deep. A good sword's not going to be enough down there. You'll need Resonance, which comes from the Sigils you carry. There's one for every depth, and a day's work down there makes each of them stronger.",
    reward: { exp: 0, gold: 6000, keys: 4, tickets: 4 },
  },
  deep2: {
    giver: 'wren', level: 100, act3: true, after: 'deep1', name: 'What Ends', goal: { kill: 1, boss: 'cinder' }, deep: 7,
    offer: "There's something at the bottom of the ash. Tobin called it a breath. It ended half of Votum long before Asterfell and it never even meant to.\n\nI honestly don't know if it can be beaten. But you've died more times than anybody alive and you've always come back, and perhaps that's what it needs to see.",
    done: "It let you go? And it told you all of that? That it was held back, and hungry, and sorry?\n\nThen the star didn't really save anyone. It only stopped the clock. Go and rest, love. There's more under the water, I'm afraid.",
    reward: { exp: 0, gold: 7000, item: 6, keys: 4, tickets: 4 },
  },
  deep3: {
    giver: 'odile', level: 100, act3: true, after: 'deep2', name: 'The First City', goal: { kill: 1, boss: 'undertow' }, deep: 8,
    offer: "Wren told me about the water you found down there. Tobin wrote that everything the court ever wanted drained down into it, like rain into a cellar.\n\nThere's a city under Asterfell, a much older one, and I think it was forgotten on purpose. If you meet whatever lives in that water then bring me back anything that's got a name on it.",
    done: "They're blank. Every single stone is blank, and they haven't been worn away either, they've been washed. Something took the names right out of them.\n\nAnd it wanted yours as well. You've still got it, haven't you? Good. It can't take it from you unless you give it away.",
    reward: { exp: 0, gold: 8000, item: 6, keys: 5, tickets: 4 },
  },
  deep4: {
    giver: 'odile', level: 100, act3: true, after: 'deep3', name: 'The Root of It', goal: { kill: 1, boss: 'rootmother' }, deep: 9,
    offer: "Nothing has rotted in nineteen years except for in Tobin's garden. He used that rot to make his cure and I always wondered why it still worked.\n\nI don't think it was ever his. I think something was growing it for him. Go down to the roots and ask her, would you?",
    done: "\"Not a cure. A kindness. She lets things finish.\" So he knew about her. He went to her at the end, didn't he? When he walked into the garden.\n\nI'm glad. I'm glad somebody was kind to him.",
    reward: { exp: 0, gold: 9000, item: 6, keys: 5, tickets: 5 },
  },
  deep5: {
    giver: 'bram', level: 100, act3: true, after: 'deep4', name: 'Every Voice', goal: { kill: 1, boss: 'choir' }, deep: 10,
    offer: "You've been hearing him, haven't you? In the glass. I can tell by your face.\n\nIt's Edric. He's counting the men at the gate, the way he always did. Go down there and let him stop, please. I can't listen to it any more.",
    done: "He's in there. So is Tomas, and so is the Queen, and so are you. It's everyone you've ever let go of.\n\nThey're not suffering. They're singing. I thought that would make it worse, and it doesn't. Go on. Wren says there's one more.",
    reward: { exp: 0, gold: 10000, item: 6, keys: 6, tickets: 5 },
  },
  deep6q: {
    giver: 'wren', level: 100, act3: true, after: 'deep5', name: 'Enough', goal: { kill: 1, boss: 'stillness' },
    offer: "There are six of them down there: Wanting, Ending, Forgetting, Growing, Remembering, and one more, right at the bottom.\n\nYou'll have noticed that none of them fights as if it hates you. They're made of what people in this land wanted, and they want to give it to you. Each one has offered you something, and it was something you really did want. They don't lie. That's what makes them more dangerous than the Husks.\n\nThe last one will be the kindest of all. Answer it honestly. Nobody alive has ended and started again as often as you have.",
    done: "You told it that you'd carry Ending yourself, so that it never has to break out of the mountain again.\n\nDo you know what they offered you, love? Forgetting would have taken away every death you remember, and you remember all of them. Remembering would have given you your mother's voice, and you've never once heard it. Growing would have given you back your childhood.\n\nAnd the last one offered you a rest. No more waking up in Haven. You've earned that more than anyone. If you said yes, I would have lit the lamps for you myself, and I wouldn't have said a word against it.\n\nBut you said \"enough\". You wanted it, I could see it in your face when you came up the stair, and you still said no.\n\nSo it's over, love. It's really over. And I've known your name the whole time. I think it's time you heard it.",
    reward: { exp: 0, gold: 15000, item: 6, keys: 8, tickets: 8, glow: 'primordial' },
  },
  // (0.63) After Enough: Mastery. The Choir sings every life the wish kept of you; learn from the others.
  lives: {
    giver: 'wren', level: 100, act3: true, after: 'deep6q', name: 'The Other Lives', goal: { reach: 'deep9' },
    offer: "There's something I haven't told you, because it made no sense to me until you came back from the bottom.\n\nThe Choir sings every voice the star ever took, and yours is one of them. \"All your yous,\" it said to you. I thought it meant lives you had before. It doesn't. It means every shape the wish has kept of you: the one with the sword, the one with the bow, the one in the shadows, and the one who calls down fire.\n\nGo back to the Glass Choir. You don't have to fight. Just listen.",
    done: "So you heard them. There are four of you, and each one has learned something the others never had to.\n\nThis is what I think it means. When one of you beats one of the old powers in the Deep, all of you remember it. If you beat the Cinder with a bow, the one with the sword learns from it too.\n\nIt only counts if you were strong enough to be there yourself, with enough Resonance of your own. Being carried by somebody else doesn't teach you anything.\n\nThere are others above the mountain, people whose wishes were granted completely. To face them you'll need everything that every one of you has learned. But not today, love. There's something closer that I want you to look at first.",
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
    offer: "Sit down, love. I can see something's happened. She let go, then. Good. That's good.\n\nNow tell me the other part again. Behind the wall there isn't a god, there's a question. And your clever friend's page asks who will answer it first.\n\nI know who will, and you won't like it. Long before your mother, a few people found the place under the mountain where all of this land's wishes collect, and they drank from it. They're called the Granted. They have everything they ever asked for, and now nothing can say no to them. Your mother was in their way, so they fed the court's greed until it reached your cradle.\n\nThe one at the top has never said no to a wish. If that question reaches him before you do, he'll say yes to it.\n\nThe Waygate will take you to the Sky Road. The Granted can simply decide that you'll stop moving. Only Resonance protects you from that, so make sure you have enough.",
    done: "You came back down. Good. The Granted never do.\n\nThe road carries on past that door. The old stories say there's a court up there where every question gets an answer.",
    reward: { exp: 0, gold: 25000, keys: 4, tickets: 6, dust: 20 },
  },
  sky2: {
    giver: 'wren', level: 100, act3: true, after: 'sky1', name: 'The Court of Answers', goal: { kill: 1, boss: 'arbiter' },
    offer: "Past the Doorkeeper there's a court. Everything anyone ever asked on this mountain was answered there, and they kept all of the answers.\n\nIt'll try to answer you as well. Don't let it.",
    done: "\"No further questions.\" I don't think anyone's said that to them in a very long time.",
    reward: { exp: 0, gold: 30000, keys: 5, tickets: 7, dust: 25 },
  },
  sky3: {
    giver: 'wren', level: 100, act3: true, after: 'sky2', name: 'The Hall of Wants', goal: { kill: 1, boss: 'desiderium' },
    offer: "Past the court there's a hall full of everything that anyone ever wanted. At the end of it is the wanting itself.\n\nYou can't satisfy it. Nobody can. You can only bring it to an end.",
    done: "You look tired, love. I don't mean your arms.\n\nThere's one more, right at the top of the sky. He's the one who answered all of them.",
    reward: { exp: 0, gold: 35000, keys: 6, tickets: 8, dust: 30 },
  },
  sky4: {
    giver: 'wren', level: 100, act3: true, after: 'sky3', name: 'Let It Be Done', goal: { kill: 1, boss: 'fiat' },
    offer: "His name is Fiat. It means \"let it be done\". He answered your mother. He answered the star. He's answered every wish that ever reached him, and he's never once said no.\n\nYou'll have to say it for him.",
    done: "You told him no.\n\nSo whatever is asking its question behind that wall, there's nobody left up there to say yes to it. There's only you. And you've had some practice at saying no.\n\nWhat happens to a wish that nobody grants? I don't know, love. Perhaps it just stays a wish. Perhaps that's all it was ever meant to be.",
    reward: { exp: 0, gold: 50000, item: 6, keys: 8, tickets: 10, dust: 40 },
  },
  // (1.7) The way into Chapter 2. (2.17.0) After The Other Lives (it followed the last of the Granted): the Granted are
  // named and put off ("not today"), and the crack on the Verge, open since the Stillness went quiet, is the nearer thing.
  crack: {
    giver: 'wren', level: 100, act3: true, after: 'lives', name: 'The Crack in the Air', goal: { reach: 'glade' },
    offer: "I don't mean the sky. I know you'd go up there today if I let you, and they'd stop you on the very first step. It can wait. They've been up there longer than there's been a Haven.\n\nThis can't wait. There's a crack in the air out on the Verge, past your keep. It's been humming since the night the Deep went quiet, and this morning it was wide enough to walk through. There's sunlight on the other side and it's not our sun, and I'm sure I could hear a market.\n\nI don't know what's through there. Go and have a look and then come back and tell me. You always come back.",
    done: "You came back. Of course you did.\n\nSo there's another world, and another town, and people who took you in without knowing the first thing about you. Tell them thank you, from an old woman who once did the same.\n\nGo on, they'll be wondering where you are. The sky can wait until you've found your feet over there.",
    reward: { exp: 0, gold: 50000, item: 6, keys: 6, tickets: 8, dust: 40 },
  },
  // (0.57.6) A first look at the Deep, in the first life: you cannot touch what lives there, and learn why.
  breath: {
    giver: 'odile', level: 100, after: 'starwell', name: 'The Breath Below', goal: { reach: 'deep6' },
    offer: "Something changed when the star's light went out. There's a crack under the Starwell now, and warm air comes up out of it so slowly that you'd swear something was breathing. Tobin's notes talk about a breath under the mountain. I always thought he was being rude about the court.\n\nGo down just far enough to see, and don't try to fight anything. The Waygate will take you to the edge of it.",
    done: "You couldn't touch them, could you? Your weapon went straight through and they didn't even turn round.\n\nTobin wrote about that. He said there was only one thing that would protect you down there and he called it Resonance. Every depth has its own Sigil, and it gets stronger with every day's work you do there. He left this with the note. It's the first of them, and I think he always meant it for you.",
    reward: { exp: 0, gold: 4000, keys: 3, tickets: 3, ember: 8 },
  },
  unwish: {
    giver: 'wren', level: 100, after: 'breath', name: 'Unwish', goal: { ending: 1 }, give: { glass: 1 },
    offer: "I've kept this for nineteen years. It's called an Unwishing Glass. Tobin made it from the star's own glass, and it can carry one thing down to the well: a wish to have nothing kept for you. I never had the courage to use it, and it was never mine to use.\n\nIt's yours. Take it down to the well where the star fell, press it in, and ask for nothing. Or... no. I won't tell you what else you could ask for. You'll know.",
    done: "You came back. I didn't think you would. I'm so glad you did, love.\n\nSit down. The fire's warm. For the first time in a long while, it's only a fire.",
    reward: { exp: 0, gold: 5000, keys: 5, tickets: 5 },
  },

  edric: {
    giver: 'bram', level: 45, after: 'knights', name: "Edric's Colours", side: true, goal: { kill: 1, enemy: 'edric', map: 'keep' },
    offer: "I told you a lie. I said I didn't want to know about Edric. I've changed my mind.\n\nThere's one knight in the Keep who's still standing watch, with blue trim on his shoulder. He won't have moved from his post in nineteen years. He always hated being sent home early.\n\nPlease find him, and bring back his colours and his sword. I made that sword for him.",
    done: "Well, go on, try it. How's the weight? I put a bit more in the handle than I usually would, because you hit things harder than he ever did.\n\n...Thank you. I mean it. I don't think I said it properly before.",
    reward: { exp: 1, gold: 900, scrap: 120, unique: { warrior: 'edric', archer: 'edric', rogue: 'edric', mage: 'edric', mender: 'edric' }, keepsake: 'bluetrim' }, // (0.53) the ring for everyone, in its own slot
  },

  // --- Chapter 2: Lacuna (1.7, docs/design/chapter-2-topdown.md) ---------------------------------------
  // Through the crack on the Verge ((2.17.0) open after the Deep; it was once all four Granted had fallen). ch2: shown as Chapter 2 in the journal.
  l_wake: {
    giver: 'rowan', level: 100, ch2: true, name: 'Waking Up', goal: { kill: 4, enemy: 'ashwolf', map: 'glade' }, twist: {"kind": "leader", "name": "Greymuzzle", "affix": "swift"},
    offer: "Easy. Easy! We're not wolves.\n\nRowan. We're the Iron Hounds. That's Ilse, Juni, and Sorrel. We heard the howling from the road.\n\nThere's grey in their fur. Ash. Wolves don't roll in ash. Help us put them down, if you can stand, and then we'll talk.\n\nWatch the big one with the grey muzzle. He's the one keeping them at it.",
    done: "You can barely hold that weapon up, and you still fight like a veteran. Where'd you learn that?\n\n...You don't know. Your name? No. Where you're from? Ilse, look at their eyes. It's like there's fog in them.\n\nAll right. Nobody gets left alone in a glade. Sunmere's east of here. Come on.",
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
    offer: "Rowan's gone to the watch-house. The temple's mine, Juni has the records hall, Sorrel the Guild board. Come along with each of us and read what they've got.\n\nI can't explain your memory. I can't explain why your cuts heal so slowly either, or why someone built like you can barely lift a pack. But this much is sure: somebody, somewhere, is sick with missing you.",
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
    done: "You beat me there. Don't tell Juni.\n\nThere was ash on the cairns, the same as on the wolves. I don't like it.\n\nGo and see Sorrel. He wants you at the glade.",
    reward: { exp: 0, gold: 24000, keys: 3, tickets: 5, dust: 18 },
  },
  l_lesson: {
    giver: 'sorrel', level: 100, ch2: true, after: 'l_run', name: "Sorrel's Lesson", goal: { sign: 'l_tear' },
    offer: "A lesson. Magic here in Lacuna is simple. Everyone's born with an element and a strength, and the Guild's Telling Glass reads both. After that you can sharpen your technique, but nobody gets stronger. Nobody. That's the sand's one rule.\n\nNow, the tear in the glade where we found you. Go and look at it. Properly. Then come back and say what you feel. I've studied it for a week and it's told me nothing. I suspect that it'll tell you something.",
    done: "You knew it. I don't mean you remembered it. I mean you knew it, the way you'd know your own language if you heard it in a foreign market.\n\nThat tear isn't natural, and you came out of it. And your strength: Ilse says you've the frame of a soldier and the grip of someone just out of a sickbed. I have a theory. I think the tear kept something of yours. It's still on the other side.\n\nTomorrow the Guild reads you at the Telling Glass. Rowan says it's routine. Rowan's lying, but nicely.",
    reward: { exp: 0, gold: 24000, keys: 3, tickets: 5, dust: 18 },
  },
  l_telling: {
    giver: 'corve', level: 100, ch2: true, after: 'l_lesson', name: 'The Telling Glass', goal: { sign: 'l_glass' },
    offer: "Hands on the glass. Both of them. Don't push. It's not a door.\n\nThe sand takes a colour for your element and rises to show your strength. Three is a farmhand. Nine is a court mage. Whatever it says, it says for life: where you may work, what you may be paid, who will have you at their table. That's the law in Solenne. Most people find it a comfort. Nobody has to wonder what they are.",
    done: "Three. And the sand didn't take a colour. I\'ve read this glass for twenty years, and the sand has always picked something.\n\n(Behind you, Linnet starts to laugh. Then the glass rings, and she stops.)\n\n...It turned to look at you. Every grain. And then it made a shape nobody in this room is going to say out loud, and it broke.\n\nDo you understand what this glass is? Every law in Solenne that says who a person may be stands on it never being wrong. It read my grandmother. It read the Queen. If it broke on you, then either it has been wrong about all of us for four hundred years, or you are something it has no sand for. There are people in this city who would kill to prove the first, and people who would kill to hide the second.\n\nSo. 'Three' goes in the book. The Guild hears the glass was old and the frost got into it. And then the page gets lost somewhere sensible, because there are also people who collect pages like that.\n\nGo on. Walk out like a farmhand. And don't put your hands on anything else.",
    reward: { exp: 0, gold: 26000, keys: 4, tickets: 5, dust: 20, item: 5 },
  },
  l_vesper: {
    giver: 'rowan', level: 100, ch2: true, after: 'l_telling', name: 'When It Counts', goal: { kill: 1, boss: 'vesper' },
    offer: "It's been a year. Can you believe it? You're stronger than the day we found you, even if you're still not as strong as you ought to be. You still don't have a name, but you've got a reputation now, and that's a start.\n\nThe ashen wolves are back at the glade, worse than before, and Sorrel says the tear's been humming. We go together, all four of us and you, like the first day.\n\n(The Waygate will take you to the Tear.)",
    done: "That was an army. Hundreds of them, standing in rows, waiting for a door. And something behind them there's no word for.\n\nVesper wasn't their general. He was the one they sent ahead to hold the door open.\n\nAnd you. Whatever came back into you through that tear, it wasn't a three. ...We're going to need it. Go and eat something. Ilse's orders.",
    reward: { exp: 0, gold: 40000, keys: 6, tickets: 8, dust: 30, item: 6 },
  },
  l_line: { // (2.124.0) sim/battles.js `line`
    giver: 'rowan', level: 100, ch2: true, after: 'l_vesper', name: 'Hold the Line', goal: { battle: 'line' },
    offer: "Sorrel says the tear will close by itself in a year or so. I don't think that army is going to wait a year, do you? So he's going to sew it shut tonight, and he needs half a minute with nobody breathing down his neck.\n\nWe'll do it the way we did it on the first day. You stay behind us, and we'll hold the line.\n\n...Don't look at me like that. I saw what came back to you through that thing. I also saw you fall asleep in your porridge this morning.",
    done: "Corve wanted a report, so I wrote one. \"The Iron Hounds held the glade.\" Then I crossed it out, because it wasn't true, and I wrote it again with one more name in it. And then I remembered that we don't know your name.\n\nSo I've left a gap. It's a big one.\n\nThis is yours, it's a fifth. That's how we split it here, and there are five of us.",
    reward: { exp: 0, gold: 40000, keys: 5, tickets: 7, dust: 30, item: 6 },
  },
  l_cairn: {
    giver: 'corve', level: 100, ch2: true, after: 'l_vesper', name: 'Word Gets Around: The Walking Cairn', goal: { kill: 1, boss: 'cairnlord' },
    offer: "The Guild has your name on its books now. You earned it by what you've done, and not by what the glass said. I wrote it in myself.\n\nThree contracts within a day's walk of Sunmere. First: the cairn on Cairnfold that walks. It's stopped staring at the town. It's started walking towards it.",
    done: "Ash packed into the gaps between its stones, like mortar. Somebody built that thing.\n\nThe second contract's on the Brightwater road. The thornhogs out there have gone strange.",
    reward: { exp: 0, gold: 32000, keys: 5, tickets: 6, dust: 25, item: 6 },
  },
  l_hogs: {
    giver: 'corve', level: 100, ch2: true, after: 'l_cairn', name: 'Word Gets Around: Brightwater', goal: { kill: 8, enemy: 'thornhog', map: 'brightwater' }, twist: {"kind": "thief", "name": "The Belled Hog"},
    offer: "Brightwater's farmers say the thornhogs have stopped running from their dogs. Put down eight of them. And look at their eyes while you're at it.\n\nOne of them's wearing a dog's bell. It stole the collar off a farm dog, and it stole the dog's dinner as well. When it bolts, run it down.",
    done: "Grey. Of course they were.\n\nThe third contract is the wolves on the east road. Juni's asked to go with you. She was told it was your contract. She said that's exactly why.",
    reward: { exp: 0, gold: 32000, keys: 5, tickets: 6, dust: 25 },
  },
  l_east: {
    giver: 'juni', level: 100, ch2: true, after: 'l_hogs', name: 'Word Gets Around: The East Road', goal: { kill: 8, enemy: 'ashwolf' }, twist: {"kind": "streak", "k": 4, "gap": 6},
    offer: "Corve gave me the map. I'm coming. Don't argue.\n\nI keep thinking: what if we went back to the glade a week sooner? What if somebody had noticed the ash on that first wolf?\n\n...Anyway. Eight ashen wolves, wherever they turn up. Let's go.\n\nAnd Sorrel bet me that you can't put four down in a row before the pack scatters. Please prove him wrong. For me.",
    done: "Every single one of them was full of ash. Sorrel drew a line from the glade to the cairns to Brightwater to the east road, and it makes a ring. Right round Sunmere.\n\nAnd there's a woman in a grey coat who's been watching you from the plaza all week. She left this on our step. It's addressed to you, and it's signed T.",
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
    done: "Black sand that stands up on its own. Thread from the same cloth you woke up beside. The Unbound's mark, carved over a crown. And a place in the glade where nothing sings, exactly where you were found.\n\nHere's the theory. The tear isn't a door. It's a wound, and a wound has to be on somebody. It's on you.\n\nI\'m still thinking about it. Tell me if anything hurts.",
    reward: { exp: 0, gold: 30000, keys: 4, tickets: 6, dust: 25, item: 6 },
  },
  l_flowers: {
    giver: 'juni', level: 100, side: true, after: 'l_vesper', name: 'Six Steps', goal: { sign: 'l_fell' },
    offer: "I can't stop thinking about them. The ones behind the tear, standing in rows, waiting.\n\nThere's a burnt line in the glade where it opened. I want to look at it properly, in daylight. I just don't want to go on my own. Will you go first?",
    done: "Bootprints. Coming out. ...So they can cross. They just haven't, yet.\n\nThanks for going first. Really.",
    reward: { exp: 0, gold: 24000, keys: 3, tickets: 4, dust: 20 },
  },
  l_hesta: {
    giver: 'ilse', level: 100, side: true, after: 'l_vesper', name: 'Dear Hesta', goal: { find: ['hesta'], what: 'letter delivered' },
    offer: "You can write, can't you? Properly. Letters the right way round.\n\nMy sister Hesta lives out at Brightwater, by the lake. After what we saw at the glade, she belongs in town, behind walls. She won't come because I ask. She might come because a stranger walked all that way to ask for me.\n\nI'll say it, you write it. These hands still shake a bit.",
    done: "She's coming? ...She's coming. Good.\n\n(You give her the doll.)\n\nOh, look at these stitches. They're awful. Look, they get better.\n\nThank you. Go on. I need a minute.",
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
    offer: "Are you going outside the gate? Oh, good. I can't go past the second milestone because it's too sunny and I don't do very well in the sun.\n\nThere used to be four lamps on the low road and now there aren't any. One of the Husks keeps taking them off their hooks and just walking away with them. If you put down about eight, I think it'll come past you with its arms full.",
    done: "That's my lamp! The glass is cracked but it'll still work.\n\nWas it carrying anything else? Only the lamp? ...Oh. I thought it was doing it to annoy me. I'll hang the next one a bit lower, so it can reach.",
    reward: { exp: 0.8, gold: 80, item: 2 },
  },
  nv_coat: {
    giver: 'neve', level: 42, after: 'nv_lamps', side: true, name: "Ingrid's Coat", goal: { reach: 'hearthstead' },
    offer: "This coat's not mine. It belongs to Ingrid in Hearthstead, on the other side of the pass.\n\nI should explain. I used to be a rabbit made of snow, just beside the gate. Ingrid was loading a cart and she got too warm, so she put her coat on me and then drove away without it, and I wore it for eleven winters before I stood up.\n\nYou're going that way anyway. Could you tell her I've looked after it?",
    done: "What did she say?\n\n\"Keep it, guest.\" Is that all? Did you tell her about the rabbit? You did, and she still said to keep it?\n\n...Then I'm going to do up the top button. I never liked to when it was only borrowed.",
    reward: { exp: 0.5, gold: 180, scrap: 25, item: 3 },
  },
  nv_rabbits: {
    giver: 'neve', level: 90, after: 'nv_coat', side: true, name: 'Not One of Mine', goal: { signs: ['nr1', 'nr2', 'nr3', 'nr4', 'nr5', 'nr6', 'nr7'], what: 'Find the 7 snow rabbits' },
    offer: "Did you build a snow rabbit at Thistledown? No? Well, neither did I.\n\nA pedlar told me about it. And then another one said there's a rabbit at Cinder Hollow, just sitting there in the ashes, and it doesn't even snow there! I went warm all over when I heard that, and I don't go warm.\n\nThey say there are seven, one in every country from here to the Starfall. Will you look for them? And look at the ears for me, because I really want to know how somebody else does the ears.",
    done: "It was the merchant? The one with the cart? He sold me this lantern! He never said a word!\n\nHe was there when I was built, you know. His cart was stuck behind Ingrid's and he had to sit there and look at me for an hour, and he told me once that I had a good face.\n\nSo he made seven more to keep me company. ...The ears are terrible though, aren't they? I'll have to show him.",
    reward: { exp: 0.6, gold: 1500, dust: 8, keys: 1 },
  },
  nv_thaw: {
    giver: 'neve', level: 100, after: 'unwish', side: true, name: 'A Bucket of Snow', goal: { reach: 'longnight' },
    offer: "Look at my hand. No, that water's not from the well. It's from me.\n\nIt started on the night you took Wren's glass up to the star. Odile says a snow rabbit is supposed to melt in March, so I should have gone nineteen years ago, only nothing could go back then.\n\nI'd really like to stay. Fresh snow would help, but not Haven's because it's half mud. There's a valley north of the pass where the sun never comes up. Could you bring me some from there?",
    done: "Oh, that's cold. That's properly cold! Put it here. And here.\n\nThere's a list on the well now for whose turn it is to fetch it. Tomas is next, and Pip has put his name down twice.\n\nYou're at the top. I wrote it in ink before you even said yes.",
    reward: { exp: 0.4, gold: 3000, dust: 10, keys: 2, tickets: 2 },
  },
  spit: {
    giver: 'bram', level: 10, name: 'Scrap for the Forge', goal: { kill: 6, enemy: 'spitter' }, twist: {"kind": "thief", "name": "The Wire-Gut"},
    offer: "Spitters are full of really good wire. I've got no idea why and I try very hard not to think about it. If you bring down six of them then I can mend every single bow in Haven.\n\nOne of them got into my store and swallowed a whole coil. You'll know which one because it rattles, and it'll run off when it sees you, so be quick.",
    done: "That'll do nicely. It's a funny thing, though. This wire's from the Queen's own orchards. I think those things used to be the people who worked there.",
    reward: { exp: 0.7, gold: 70, scrap: 14, item: 2, slot: 'weapon' },
  },
  imps: {
    giver: 'bram', level: 22, name: 'Cinders', goal: { kill: 9, enemy: 'imp' }, twist: {"kind": "riposte", "n": 3}, // (1.92) was: three caught by one skill, three times. The Ridge holds three imps at a time, far apart: none of the four test heroes could do it in eight minutes of trying
    offer: "There's these little burning creatures up on the Ridge, and people say they used to be the charcoal burners' children. Please put nine of them out. They've been burning long enough.\n\nBlock when they go for you and then hit back straight away. Finish three of them like that and it'll be as quick as snuffing out a candle.",
    done: "It should be nice and quiet up there for an hour or so. Here, take this. I made it the night my brother didn't come home.",
    reward: { exp: 0.8, gold: 110, scrap: 20, item: 2, slot: 'helm' },
  },
  knights: {
    giver: 'bram', level: 32, name: "My Brother's Colours", goal: { kill: 7, enemy: 'knight' }, twist: {"kind": "riposte", "n": 3},
    offer: "My brother Edric stayed behind the gate of the Keep with the Captain. He had blue trim on his shoulder armour and he never shut up about it. If you see any blue trim... no. Don't tell me. Just put seven of the knights down so they can rest for a minute.\n\nThey still swing the way they were taught to, so you'll see it coming. Block the blow and answer it straight away. Finish three of them like that.",
    done: "Seven. Was one of them... no, I said not to tell me. Here, take this. He asked me to keep the forge lit for him and I have, every single night, so something good ought to come out of it.",
    reward: { exp: 1, gold: 180, scrap: 30, item: 3, slot: 'chest' },
  },
  stone: {
    giver: 'bram', level: 52, name: 'Stone Breaker', goal: { kill: 5, enemy: 'golem' }, twist: {"kind": "leader", "name": "The Foreman", "affix": "shielded"},
    offer: "Those walking statues in the Dunes are made from the city's own stone. I think Asterfell is trying to stand up again. Bring down five of them, would you, and bring me back whatever their hammers are made of.\n\nOne of them's got a mason's mark on its chest and it gives orders to all the rest. It has a shield, so block one of its blows and the shield will break.",
    done: "This is really good stone. They built that city to last, and I don't think this is what they had in mind.",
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
    offer: "There's a light on the hill road. It's been there for three nights now and it's not one of ours.\n\nThe carter says it's people. A storyteller, a lamp maker, and that lad who used to stand at the east gate. They've got nowhere to live so they've moved into some old ruin, and he says they were asking about you.\n\nThe Waygate can take you there. Will you go and see what they want, love?",
    done: "So that's what the light was. Good. A place needs people in it.\n\nYou don't have to live there, just look in when you're passing. They'll carry on with things whether you're there or not, and I expect they'll have something put aside for you.",
    reward: { exp: 0.5, gold: 400 },
  },
  expedition: {
    giver: 'wren', level: 100, name: 'Out on Expedition', goal: { expedition: 1 },
    offer: "There's nothing more I can teach you in Haven, love, and the other heroes who came up the road with you have outgrown it as well.\n\nThere's a camp past the last waystone. Heroes like yours go out from there together without anyone having to lead them, and what they bring back fills a chest. Open the Expedition, see what's waiting for you, and collect it. Then come and tell me all about it.",
    done: "There. Those are Seals, and the chest will keep filling up whether you're there or not. You can spend them on experience, on materials, or on supplies for Bram's anvil.\n\nThe more heroes you have out there, and the stronger they are, the faster it fills.",
    reward: { exp: 0.4, gold: 400 },
  },
  anvil: {
    giver: 'bram', level: 11, minLevel: 11 /* (2.122.0) not in the same minute as the First Job */, name: 'The Anvil', goal: { upgrade: 1 }, give: { scrap: 30, gold: 100 },
    offer: "That thing's been up and down the road a bit, hasn't it? Bring it over to my anvil and I can make it hit a lot harder.\n\nHere's some scrap and some coin to get you going. Find your weapon down below and press Upgrade.",
    done: "See, you can feel the difference, can't you? Anything you do to a piece stays on that piece. It's cheap on gear like yours, but it does get pricier as the steel gets better.\n\nEverything's got a limit as well, and I'll tell you when we've hit it. If you're not wearing something then scrap it, and bring me what's left.",
    reward: { exp: 0.6, gold: 80, scrap: 40 },
  },
  // (2.4) The roads' own quests (their people above). One-time, each worth about half a level at its own level; the
  // second (or first) of each person's gives a piece of the road's gear. Kills before taking one count, as ever.
  angler: {
    giver: 'gw_hobb', level: 6, name: 'A Line in the Water', goal: { fish: 1 }, give: { angler: true }, tutor: true, // (2.4.2) its guide guards you (world.js tutorGuard)
    offer: "Have you ever been fishing? Don't be embarrassed if you haven't, I fell in on my first day.\n\nHere, this is my spare line. Throw it in the pool up the road and wait for the float to dip, and then pull. Catch me one fish, I really don't mind what kind, and you can keep it.",
    done: "There it is! I'm not going to say it's the biggest one I've ever seen, but it's your first, and you never forget your first.\n\nYou hang on to that line. There's pools all over the place and there's something different in every one of them.",
    reward: { exp: 0.9, gold: 90 },
  },
  angler2: {
    giver: 'gw_hobb', level: 12, after: 'angler', name: 'Three for the Pot', goal: { fish: 3 },
    offer: "My sister's coming to visit and she's expecting supper, and I've got nothing. I need three fish, from any pool you like. If you bring them you're more than welcome to stay and eat with us, or I'll just pay you if you're in a hurry.",
    done: "Three! That's supper sorted and there'll even be some left over. Here, take this. And please, please don't tell her I didn't catch them myself.",
    reward: { exp: 1.0, gold: 160, item: 2, slot: 'boots' },
  },
  th_hives: {
    giver: 'th_wenna', level: 6, name: 'Spit on the Hives', goal: { kill: 10, enemy: 'spitter', map: 'thistledown' }, twist: {"kind": "parry", "n": 3},
    offer: "It's those spitters! They sit right on top of my hives and spit, and it makes the bees absolutely furious. If you get rid of ten of them then I think the east hives might finally calm down.\n\nThey jump forward just before they do it, so block three of those and the rest will lose their nerve. And whatever you do, don't stand downwind.",
    done: "Listen, can you hear the difference? They've stopped being angry. Thank you, I really mean that.",
    reward: { exp: 1.0, gold: 70 },
  },
  th_comb: {
    giver: 'th_wenna', level: 8, after: 'th_hives', name: 'Stolen Comb', goal: { gather: 6, item: 'Honeycomb', enemy: 'stalker', map: 'thistledown', chance: 0.5 },
    offer: "Now the stalkers have found the honeycomb! They rip it right out of the hives and run off with it.\n\nCould you please get me six good pieces back? Ones that haven't been chewed, if you can possibly help it.",
    done: "Six! There's a bit of fluff on that one but I'll give it a wash. Here, these were my mother's boots, and she'd much rather somebody was walking in them than have them sat in a chest.",
    reward: { exp: 1.0, gold: 95, item: 2, slot: 'boots' },
  },
  th_wrecker: {
    giver: 'th_wenna', level: 11, after: 'th_comb', name: 'The Hive-Wrecker', goal: { kill: 12, enemy: 'grunt', map: 'thistledown' }, twist: {"kind": "leader", "name": "The Hive-Wrecker", "affix": "shielded"},
    offer: "There's one great big thing up there that pushes my hives over just so it can watch them fall! Clear out twelve of them for me and make sure he's one of them, and then maybe I'll get my meadow back.",
    done: "He's gone? Are you completely sure? I'm going to sleep tonight for the first time in two weeks. Take a jar of honey, and take some coin as well. The honey's for eating, mind, so don't you dare sell it.",
    reward: { exp: 1.2, gold: 120 },
  },
  fn_reeds: {
    giver: 'fn_mabry', level: 11, name: 'Cutting Season', goal: { kill: 12, enemy: 'spitter', map: 'fen' }, twist: {"kind": "parry", "n": 3},
    offer: "I can't cut any reeds while there's spitters living in them. If you could get twelve of them out of the beds by the path then I can actually finish my job.\n\nThey jump right out at you, so block three of them and they'll start being a bit more careful.",
    done: "Oh, that's a lovely clear bed. Here, this is for you, and if you ever need a roof mending then come and find me.",
    reward: { exp: 1.0, gold: 90 },
  },
  // (2.47.0) The quest that shows what some monsters leave behind (sim/lastbreath.js; its lesson is ui/tutorials.js `lastbreath`)
  fn_burst: {
    giver: 'fn_mabry', level: 12, after: 'fn_reeds', name: 'Stood Too Close', goal: { kill: 8, enemy: 'spitter', map: 'fen' }, twist: { kind: 'breath', n: 3 },
    offer: "Have you noticed that spitters explode when they die? I lost a really good rake that way. The spitter standing next to it wasn't too happy about it either.\n\nSo that got me thinking. If you hit one right in the middle of a crowd and then step back, the others all get caught in it. Get rid of eight, and let the explosions do three of them for you.",
    done: "I heard that from here! I think everybody did.\n\nThere's other things further up the road that go off like that as well, so don't forget that trick. Here, this is for clearing the bed.",
    reward: { exp: 1.0, gold: 95 },
  },
  fn_bundles: {
    giver: 'fn_mabry', level: 13, after: 'fn_reeds', name: 'Lost Bundles', goal: { gather: 6, item: 'Reed bundle', enemy: 'grunt', map: 'fen', chance: 0.5 },
    offer: "One of those big slow things walked off with all my reeds! What does it even want them for? If you can get six bundles back for me then I might still finish my roof before it rains.",
    done: "They're a bit squashed but they'll do. Some traveller gave me this helmet once because he couldn't pay for his supper, and it'll fit you a lot better than it fits my shelf.",
    reward: { exp: 1.1, gold: 80, item: 2, slot: 'helm' },
  },
  rd_tongs: {
    giver: 'rd_corwin', level: 20, name: "Da's Tongs", goal: { gather: 5, item: 'Kiln tongs', enemy: 'imp', map: 'ridge', chance: 0.45 },
    offer: "Those little burning things steal anything that's made of metal. They took my da's tongs, and I can't work a kiln with my bare hands, can I?\n\nCould you get five pairs back? They've got his mark on the handles.",
    done: "That's his mark! Thank you. He's going to want to hear all about it, so I'm not telling him I sent somebody else.",
    reward: { exp: 1.0, gold: 160 },
  },
  rd_brutes: {
    giver: 'rd_corwin', level: 22, after: 'rd_tongs', name: 'Heavy Feet', goal: { kill: 10, enemy: 'brute', map: 'ridge' }, twist: {"kind": "parry", "n": 4},
    offer: "Something really heavy walks all over our kilns at night and flattens them. It takes me a week to build just one! If ten of those big ones were gone then I think the kilns might actually survive.\n\nDa says you should never just stand there trading blows with one. Block four of them and they'll start to get tired.",
    done: "They're still standing! That hasn't happened once this month. Da was saving this for somebody who deserved it, so I told him about you.",
    reward: { exp: 1.1, gold: 140, item: 3, slot: 'chest' },
  },
  rd_cur: {
    giver: 'rd_corwin', level: 25, after: 'rd_brutes', name: 'The Cinder-Cur', goal: { kill: 14, enemy: 'stalker', map: 'ridge' }, twist: {"kind": "leader", "name": "The Cinder-Cur", "affix": "swift"},
    offer: "There's a stalker that follows me home every single night. It's so fast, and it's burned completely black. Da says it was here before he was.\n\nPlease get rid of fourteen of them, and get that one as well. I'd just like to walk home without looking behind me the whole way.",
    done: "It's really gone? ...Thank you. I'll tell Da tonight. It'll make him laugh, and then it'll make him cough, but it'll be worth it.",
    reward: { exp: 1.2, gold: 200 },
  },
  ch_bells: {
    giver: 'ch_hale', level: 26, name: 'The Shrine Bells', goal: { gather: 6, item: 'Shrine bell', enemy: 'imp', map: 'cinderhollow', chance: 0.45 },
    offer: "This shrine used to have six bells, and the little fire creatures took every single one. I think they just like the sound, and to be fair, so do I.\n\nWould you bring them back? Then when people go past they'll hear it, and they'll know there's somebody here.",
    done: "Listen to that! All six of them. Thank you, traveller. Somebody gave this to the shrine a very long time ago and I'd like you to have it.",
    reward: { exp: 1.0, gold: 150, item: 3, slot: 'ring' },
  },
  ch_knights: {
    giver: 'ch_hale', level: 28, after: 'ch_bells', name: 'Armour on the Path', goal: { kill: 10, enemy: 'knight', map: 'cinderhollow' }, twist: {"kind": "parry", "n": 4},
    offer: "There are suits of armour marching up and down this path, and every time I build a wall they knock it straight back over. If you put ten of them to rest then I might get it finished before the snow comes.\n\nThey always attack in exactly the same way. Block four of those and you'll see them start to hesitate.",
    done: "The walls are going up! I've said a prayer for you, and I said one for them as well, because it didn't seem fair not to.",
    reward: { exp: 1.2, gold: 180 },
  },
  og_wolves: {
    giver: 'og_fennick', level: 33, name: 'Wolves on the Marks', goal: { kill: 12, enemy: 'wolf', map: 'oldgrowth' }, twist: {"kind": "parry", "n": 4},
    offer: "I can't check on my trees with a pack of wolves following me. If twelve of them were gone, I could finish the eastern side.\n\nThey snap at you first, to see what you'll do. Block four of those, and the rest will stay back.",
    done: "I've finished the eastern side. That's two hundred trees that nobody will cut down for fifty years. That's as much your work as mine.",
    reward: { exp: 1.0, gold: 200 },
  },
  og_axes: {
    giver: 'og_fennick', level: 35, after: 'og_wolves', name: 'Marking-Axes', goal: { gather: 6, item: 'Marking-axe', enemy: 'brute', map: 'oldgrowth', chance: 0.45 },
    offer: "Somebody took my axes out of the store, and I've seen those big brutes using them as clubs. If you bring six back, my apprentices can go back to work.",
    done: "They're as blunt as spoons, but I can sharpen them. These boots belonged to my father. He walked every path in this wood in them, and I'd like them to keep walking.",
    reward: { exp: 1.1, gold: 180, item: 3, slot: 'boots' },
  },
  og_greyjaw: {
    giver: 'og_fennick', level: 38, after: 'og_axes', name: 'Old Greyjaw', goal: { kill: 10, enemy: 'wolf', map: 'oldgrowth' }, twist: {"kind": "leader", "name": "Old Greyjaw", "affix": "vampiric"},
    offer: "The wolves have a leader, an old one with a grey face. I've seen him watching me while I work. I think he knows these woods better than I do. Please deal with ten of the pack, and with him.",
    done: "So he's gone. I nearly asked you to leave him alone. He's been here as long as I have. But my apprentices can come home safely now, and that matters more.",
    reward: { exp: 1.3, gold: 260 },
  },
  fr_shamans: {
    giver: 'fr_tamsin', level: 41, name: 'Clearing the Path', goal: { kill: 12, enemy: 'shaman', map: 'frost' }, twist: {"kind": "parry", "n": 4},
    offer: "The shamans on the pass make it snow on anybody who tries to climb. If you stop twelve of them, I can bring my party down before the next storm.\n\nThey swing their staffs at you if you get close. Block four of those.",
    done: "The path's clear, so I'll have everyone down before dark. They'll want to thank you, but they'll want soup first.",
    reward: { exp: 1.0, gold: 260 },
  },
  fr_ropes: {
    giver: 'fr_tamsin', level: 43, after: 'fr_shamans', name: 'Good Rope', goal: { gather: 6, item: 'Climbing rope', enemy: 'brute', map: 'frost', chance: 0.45 },
    offer: "Those big brutes broke into our hut and took the ropes. I need six good ones to get my party down the last part. They'll have them with them.",
    done: "They're a bit worn, but they'll hold. I've checked every one. Take this. It's kept me warm on some very bad days.",
    reward: { exp: 1.1, gold: 240, item: 3, slot: 'chest' },
  },
  fr_wolves: {
    giver: 'fr_tamsin', level: 46, after: 'fr_ropes', name: 'Down Safe', goal: { kill: 14, enemy: 'wolf', map: 'frost' }, twist: {"kind": "leader", "name": "The Pass-Hound", "affix": "swift"},
    offer: "There's one last thing. The wolves on the pass follow anybody who's tired, and my party is very tired. If you clear fourteen of them, we can walk down safely.\n\nThere's one that runs ahead, and it's bigger than any wolf I've ever seen. The others all follow it.",
    done: "They're all down, and nobody's hurt. My aunt always asks me how many I took up and how many I brought back. Tonight I can tell her it was the same number.",
    reward: { exp: 1.2, gold: 320 },
  },
  tn_knights: {
    giver: 'tn_ide', level: 45, name: 'Armour on the Bank', goal: { kill: 10, enemy: 'knight', map: 'tarn' }, twist: {"kind": "parry", "n": 4},
    offer: "There are suits of armour walking up and down my shore, and the noise never stops. If you got rid of ten of them, I could hear myself think again.\n\nThey're slow, but they hit very hard. Block four of those blows, and they just stand there for a moment.",
    done: "Listen to that. There's nothing to hear at all. Thank you, friend.",
    reward: { exp: 1.0, gold: 280 },
  },
  tn_nets: {
    giver: 'tn_ide', level: 47, after: 'tn_knights', name: 'Torn Nets', goal: { gather: 6, item: 'Fishing net', enemy: 'shaman', map: 'tarn', chance: 0.45 },
    offer: "The ones who chant took my fishing nets off the racks. I think they're wearing them. If you bring six back, I'll mend them.",
    done: "They're all torn, but I like mending. This was my grandmother's ring. She was the most patient person I ever knew, and I think she'd have liked you.",
    reward: { exp: 1.1, gold: 260, item: 3, slot: 'ring' },
  },
  dn_scarabs: {
    giver: 'dn_rasha', level: 51, name: 'Eaten Markers', goal: { kill: 14, enemy: 'scarab', map: 'dunes' }, twist: {"kind": "leader", "name": "The Pole-Eater", "affix": "swift"},
    offer: "I mark the safe path with wooden poles, and the beetles eat them. I don't know why. If you got rid of fourteen, the poles might last until my caravan comes through.\n\nOne of them is twice as big as the others, and much faster. I call it the Pole-Eater.",
    done: "The poles are still standing, and the caravan comes through tomorrow. They'll never know how close they came to walking in circles.",
    reward: { exp: 1.0, gold: 320 },
  },
  dn_water: {
    giver: 'dn_rasha', level: 53, after: 'dn_scarabs', name: 'Water Skins', goal: { gather: 6, item: 'Water skin', enemy: 'imp', map: 'dunes', chance: 0.45 },
    offer: "I hid water along the path, and the burning creatures found it. They don't even drink it. They just like the way it splashes. Please get six of the skins back before my caravan runs dry.",
    done: "Six! It's warm, but it's water. Please take this from our supplies. You've earned a share of them.",
    reward: { exp: 1.1, gold: 300, item: 3, slot: 'helm' },
  },
  dn_sentinel: {
    giver: 'dn_rasha', level: 56, after: 'dn_water', name: 'The Sand-Buried Sentinel', goal: { kill: 10, enemy: 'golem', map: 'dunes' }, twist: {"kind": "leader", "name": "The Sand-Buried Sentinel", "affix": "shielded"},
    offer: "There's a giant made of stone, buried in the sand. When the wind uncovers it, it gets up and walks straight across our road. The caravan's coming tomorrow, and I'd like it to be gone before then. There are others with it.",
    done: "It won't be getting up again. Thank you. You should travel with us one day. You can see more stars out here than anywhere else.",
    reward: { exp: 1.3, gold: 420 },
  },
  gf_shards: {
    giver: 'gf_vell', level: 55, name: 'Clear as a Breath', goal: { gather: 8, item: 'Piece of clear glass', enemy: 'scarab', map: 'glassflats', chance: 0.5 },
    offer: "The beetles here swallow glass. I think they like the way it shines. The clearest pieces end up inside them. If you bring me eight, I'll make you something.",
    done: "Look at these! There isn't a single bubble in them. Here, I made this out of the last ones. Hold it up to the light some time.",
    reward: { exp: 1.1, gold: 360, item: 3, slot: 'ring' },
  },
  gf_shamans: {
    giver: 'gf_vell', level: 58, after: 'gf_shards', name: 'A Quiet Furnace', goal: { kill: 12, enemy: 'shaman', map: 'glassflats' }, twist: {"kind": "leader", "name": "The Glass-Cracker", "affix": "volatile"},
    offer: "The ones who chant crack my glass. A whole batch, broken, because of a noise! Please make twelve of them stop, so that I can light the furnace again.\n\nThe loudest one carries a staff made of black glass. Do that one as well, please.",
    done: "I've lit the furnace, and nothing has cracked. I stood there for an hour just listening to it.",
    reward: { exp: 1.2, gold: 400 },
  },
  ln_wraiths: {
    giver: 'ln_dorrit', level: 63, name: 'Snuffers', goal: { kill: 12, enemy: 'wraith', map: 'longnight' }, twist: {"kind": "parry", "n": 5},
    offer: "Those pale creatures put my lamps out as fast as I can light them. If twelve of them were gone, I might get to the end of the road for once.\n\nThey drift up close and hit you with cold. Block five of those.",
    done: "That's twenty lamps, all at once! Look down there. It's almost cheerful.",
    reward: { exp: 1.0, gold: 440 },
  },
  ln_oil: {
    giver: 'ln_dorrit', level: 65, after: 'ln_wraiths', name: 'Lamp Oil', goal: { gather: 6, item: 'Oil flask', enemy: 'shaman', map: 'longnight', chance: 0.45 },
    offer: "Somebody took my lamp oil, and I think it was the shamans. I've seen them sniffing at the bottles. If I had six of them back, I could light the far end of the road too.",
    done: "Six bottles, and every lamp's lit! Take this helmet. I'm hardly ever in the dark now, so I don't need it.",
    reward: { exp: 1.1, gold: 420, item: 3, slot: 'helm' },
  },
  ln_dark: {
    giver: 'ln_dorrit', level: 68, after: 'ln_oil', name: 'Something in the Dark', goal: { kill: 12, enemy: 'wolf', map: 'longnight' }, twist: {"kind": "leader", "name": "The Lampsnuffer", "affix": "swift"},
    offer: "There's one of them that never comes into the light. It waits just past the last lamp, and the wolves follow it. Please deal with twelve of the pack, and with that one. I don't like walking past it.",
    done: "All forty of them are lit. I don't think that's happened since I was a girl. I stood at the end of the road and I counted them, and I didn't lose my place once.",
    reward: { exp: 1.3, gold: 560 },
  },
  sp_wraiths: {
    giver: 'sp_wynn', level: 71, name: 'All Clear', goal: { kill: 14, enemy: 'wraith', map: 'spire' }, twist: {"kind": "parry", "n": 5},
    offer: "I can't tell the valley it's safe while there are ghosts on the cliff path. If you clear fourteen of them, I can raise that flag and mean it.\n\nThey come in close on the wind. Block five of their attacks.",
    done: "There it goes. Red over white. Everyone in the valley will see it at breakfast. I've waited years to do that.",
    reward: { exp: 1.1, gold: 520 },
  },
  sp_flags: {
    giver: 'sp_wynn', level: 73, after: 'sp_wraiths', name: 'Signal Flags', goal: { gather: 6, item: 'Signal flag', enemy: 'knight', map: 'spire', chance: 0.45 },
    offer: "The walking armour took my spare flags, and now they're wearing them as capes. If you bring me six, I'll be able to send proper messages again.",
    done: "They're muddy, but they'll fly. Somebody left this here years ago, and nobody's ever come back for it. I'd like you to have it.",
    reward: { exp: 1.2, gold: 500, item: 4, slot: 'chest' },
  },
  tt_brutes: {
    giver: 'tt_brask', level: 74, name: 'Heavy Weather', goal: { kill: 14, enemy: 'brute', map: 'thunderhead' }, twist: {"kind": "leader", "name": "The Gauge-Sitter", "affix": "shielded"},
    offer: "Those big creatures keep knocking over my instruments. I have forty years of weather records, and one of them is sitting on my rain gauge. Please move fourteen of them. The one on the gauge does it on purpose, I'm sure of it.",
    done: "The gauge is standing up again. I'll write you into the records. \"Clear sky, after a visitor.\"",
    reward: { exp: 1.1, gold: 560 },
  },
  tt_vanes: {
    giver: 'tt_brask', level: 76, after: 'tt_brutes', name: 'Weather Vanes', goal: { gather: 6, item: 'Weather vane', enemy: 'wraith', map: 'thunderhead', chance: 0.45 },
    offer: "The pale creatures like my weather vanes. They spin them round, and then they take them away. If you bring six back, I won't have to leave a gap in my records.",
    done: "Forty-one years, and there isn't a day missing. Please take this. I wanted to give it to my son, but he moved somewhere with better weather.",
    reward: { exp: 1.2, gold: 540, item: 4, slot: 'helm' },
  },
  mw_golems: {
    giver: 'mw_ilka', level: 81, name: 'The Ground Walks', goal: { kill: 14, enemy: 'golem', map: 'maw' }, twist: {"kind": "parry", "n": 5},
    offer: "The stone in the Maw gets up and walks about, and it walks right over my work. If you break fourteen of them, I can finish this order.\n\nThey swing very hard. Block five of those swings, and they'll start to crumble.",
    done: "This is good stone. Some of it was walking about an hour ago, but I won't tell the customer.",
    reward: { exp: 1.1, gold: 640 },
  },
  mw_picks: {
    giver: 'mw_ilka', level: 83, after: 'mw_golems', name: 'Dropped Picks', goal: { gather: 6, item: 'Quarry pick', enemy: 'imp', map: 'maw', chance: 0.45 },
    offer: "My crew dropped their picks when they ran away, and the burning creatures took them. If I had six picks here, and the crew came back, they could start work straight away.",
    done: "Six picks. I've cleaned them and hung them up by the door, where people will see them. Here, I cut this from the Maw's own stone.",
    reward: { exp: 1.2, gold: 620, item: 4, slot: 'ring' },
  },
  mw_heart: {
    giver: 'mw_ilka', level: 86, after: 'mw_picks', name: 'The Heart of the Cut', goal: { kill: 12, enemy: 'knight', map: 'maw' }, twist: {"kind": "leader", "name": "The Quarry-Warden", "affix": "reflective"},
    offer: "There's a knight standing in the deepest part of the quarry, right where the best stone is, and he won't move. Please deal with twelve of them, and with him. Then I'll have everything I need.",
    done: "That's the order finished, and the cart's loaded. I told the customer I'd do it, and I did it. I think I might sit down for a while.",
    reward: { exp: 1.4, gold: 820 },
  },
  gl_stakes: {
    giver: 'gl_senna', level: 85, name: 'Survey Stakes', goal: { gather: 6, item: 'Survey stake', enemy: 'shaman', map: 'glassfields', chance: 0.45 },
    offer: "Every time I put a stake in the ground, something pulls it out again. I think it's the shamans. They don't seem to like straight lines. If you bring back six of my stakes, I can carry on.",
    done: "It's a perfectly straight line. You have no idea how happy this makes me. Please, take this. You walk a lot further than I do.",
    reward: { exp: 1.2, gold: 700, item: 4, slot: 'boots' },
  },
  gl_wraiths: {
    giver: 'gl_senna', level: 88, after: 'gl_stakes', name: 'A True Map', goal: { kill: 14, enemy: 'wraith', map: 'glassfields' }, twist: {"kind": "parry", "n": 5},
    offer: "I'm nearly finished. But the ghosts keep drifting in front of me, and I lose count and have to begin again. If you clear fourteen of them, this will be the first correct map of these fields that anyone has ever made.\n\nThey attack out of the glare. Block five of those.",
    done: "It's done. I've signed it and put the date on it. It'll be wrong by the spring. But today it's exactly right.",
    reward: { exp: 1.3, gold: 780 },
  },
  ds_knights: {
    giver: 'ds_callum', level: 92, name: 'The Way Down', goal: { kill: 14, enemy: 'knight', map: 'drownedstair' }, twist: {"kind": "parry", "n": 5},
    offer: "There are suits of armour guarding the upper steps, as if somebody had told them to. If fourteen of them were out of the way, I could dive from the lower stair.\n\nThey do exactly what they were trained to do. Block five of their blows, and they'll step back.",
    done: "It's clear all the way down to the water. Now comes the cold part.",
    reward: { exp: 1.1, gold: 820 },
  },
  ds_keepsakes: {
    giver: 'ds_callum', level: 94, after: 'ds_knights', name: 'Keepsakes', goal: { gather: 8, item: 'Drowned keepsake', enemy: 'wraith', map: 'drownedstair', chance: 0.45 },
    offer: "The ghosts keep the things that I'm looking for: rings, lockets, letters in jars. If you bring me eight of them, then eight families will get something back.",
    done: "Eight. I'll take them up to the village myself. This one hasn't got a name on it, and nobody's ever asked about it. I think somebody should wear it.",
    reward: { exp: 1.2, gold: 800, item: 4, slot: 'ring' },
  },
  ds_golem: {
    giver: 'ds_callum', level: 97, after: 'ds_keepsakes', name: 'The Stair-Keeper', goal: { kill: 12, enemy: 'golem', map: 'drownedstair' }, twist: {"kind": "leader", "name": "The Stair-Keeper", "affix": "shielded"},
    offer: "At the very bottom of the stair there's a stone creature sitting on the last step. I've never been able to get past it. Please deal with twelve of its kind, and with that one. I'd like to know what's underneath.",
    done: "So the last step is clear. Nobody has stood there for a hundred years. I'll go down tomorrow. Tonight I'm going to sit in the sun and be a bit frightened about it.",
    reward: { exp: 1.4, gold: 1000 },
  },
  glass: {
    giver: 'bram', level: 82, name: 'Black Glass', goal: { kill: 12, map: 'maw' }, twist: {"kind": "streak", "k": 5, "gap": 6},
    offer: "The glass from that crater holds a better edge than anything I've ever worked with. Clear twelve of the creatures out of the Maw and I'll make you something good enough to carry all the way to the top.\n\nIt goes cloudy if it cools too slowly though. Take down five quickly, one after another, and you'll bring me back the clear kind.",
    done: "There. That's the best thing I've ever made on this anvil, and I really hope you never have to use it on somebody you know.",
    reward: { exp: 1, gold: 500, scrap: 80, item: 5, slot: 'weapon' },
  },

  tobin: {
    giver: 'odile', level: 75, name: 'An Ending for Tobin', side: true, goal: { meet: 'odile' },
    offer: "I was Tobin's apprentice. Did Wren tell you? On the day he walked into that garden he sent me away. He said somebody had to look after the herbs.\n\nSo I've looked after the wretched herbs for nineteen years and now I'm going to him. I'll go on ahead of you. Follow me through Gloomcap Hollow, and don't let anything come in after me.",
    done: "He knew me. Under all of that he still knew me. He told me I'd let the thyme go woody.\n\nI'm staying with him. Somebody should sit with him while it finishes and I'd like it to be me. Lark has my stall in Haven, and all my notes, and she's better at it than I ever was. Go on, love. Go home.",
    reward: { exp: 1, gold: 1500, glow: 'gloomcap' },
  },
  // (2.77.2) Ko Ko, 28 December 2026, at level 28 with it pinned at 1/3: "even if i complete the quest it will likely be no longer worth completing by the time it is unlocked ... the quest has to be
  // properly arranged so that its payout is on time". It was one quest from level 25 that wanted stories of level 25, 45 and 75. Now one for each, given and paid as each can be done (world.js GROWS).
  havengrows: {
    giver: 'wren', level: 25, name: 'Haven Grows', side: true, goal: { stories: 1, story: 'scarf2' },
    offer: "Do you know what Haven used to be? Just a fire and a roof, for people who couldn't go home and had to keep moving.\n\nBut every time you help one of them let go of something, the place changes a bit. Somebody decides to stay, or somebody builds a wall. Pip's carrying something that's far too heavy for him. Help him with it, would you, love? Then come and tell me.",
    done: "There's a lantern on the gate now, did you see it? That's for Tomas, so he can find his way in the dark. Pip lights it himself and he won't let anybody else touch it.\n\nNineteen years I've lived here, and that's the first new thing anybody's put up. Thank you, love.",
    reward: { exp: 1, gold: 1500, keys: 2 },
  },
  havengrows2: {
    giver: 'wren', level: 45, after: 'havengrows', name: "Haven Grows: Bram's Wall", side: true, goal: { stories: 1, story: 'edric' },
    offer: "That lantern's started something, you know. People have been sweeping their own doorsteps!\n\nBram hasn't, though. He works all day and then he just sits there and looks at the fire. It's his brother, love. He won't talk to me about it, but I think he might talk to you.",
    done: "He's hung Edric's colours over the forge. I watched him step back to check they were straight, and then he fixed them, and then he fixed them again.\n\nHe said good morning to me today. Bram did! I nearly dropped my basket.",
    reward: { exp: 1, gold: 3000, keys: 3 },
  },
  havengrows3: {
    giver: 'wren', level: 75, after: 'havengrows2', name: 'Haven Grows: The Herb Stall', side: true, goal: { stories: 1, story: 'tobin' },
    offer: "There's only Odile left now. She looks after everybody in this town and she won't let anybody look after her.\n\nIt's Tobin, isn't it? It's always been Tobin. Go and see her, love. I don't know what she's going to ask you for, but whatever it is, please say yes.",
    done: "Look at it. There's a lantern on the gate, and colours over the forge, and Lark's at the herb stall singing out of tune.\n\nPeople used to come here because they had nowhere else to go. Now they come because they want to. You did that, child. I just kept the fire in.",
    reward: { exp: 1, gold: 6000, keys: 5, glow: 'hearth' },
  },

  // --- Sister Odile -----------------------------------------------------------
  stalk: {
    giver: 'odile', level: 12, name: 'Bitter Roots', goal: { kill: 6, enemy: 'stalker' }, twist: {"kind": "thief", "name": "The Ferryman's Hound"},
    offer: "The stalkers out in the Fen were the ferrymen's dogs. They still run up and down the same banks all day, and they run straight through my herbs. Get rid of six of them, please.\n\nOne of them's still got the ferryman's bell on. Try and catch it before it runs off, would you? His family would really like that back.",
    done: "This'll bring a fever down in no time. It tastes like an old boot, but that's how you know it's working.\n\nIt wouldn't have helped the Queen's child, though. We tried absolutely everything and none of it did a thing. It was never that kind of illness.",
    reward: { exp: 0.7, gold: 80, item: 2, slot: 'ring' },
  },
  rime: {
    giver: 'odile', level: 42, name: 'Cold Hands', goal: { kill: 7, enemy: 'shaman' }, twist: {"kind": "parry", "n": 3},
    offer: "The Rime Callers on the pass used to be the Queen's priests. They went up there to pray with her, and this is what came back down. Seven of them, please. I knew some of their names.\n\nThey throw their prayers at you like ice, so block three of them.",
    done: "I used to take them tea in the winter. They were such nice men. Here, take this, and please be careful up there, because if you stop to think on that pass you'll freeze.",
    reward: { exp: 0.9, gold: 220, item: 3, slot: 'ring' },
  },
  spore: {
    giver: 'odile', level: 62, name: 'What He Grew', goal: { kill: 9, enemy: 'sporecap' }, twist: {"kind": "leader", "name": "The Prize Bloom", "affix": "volatile"},
    offer: "The Hollow was my master's garden, and every Sporecap in there is one of his experiments. Please clear nine of them. I should have stayed and stopped him. Or perhaps I should have stayed and helped him, and I still don't know which.\n\nHe had a favourite. He called it the Prize Bloom and he used to say good morning to it. It explodes when it dies, so stand well back.",
    done: "He left a page for me? ...He says he was glad I went. I've waited nineteen years for somebody to tell me that, and it was him, and it was sitting under a mushroom.",
    reward: { exp: 1, gold: 320, item: 4, slot: 'helm' },
  },
  ringglass: { // (2.3.1) the Echo Ring is gone: never offered; a hero already on it may hand it in (world.js)
    retired: true, giver: 'odile', level: 6, name: 'What the Glass Remembers', goal: { wave: 5 },
    offer: "There's a ring of standing stones up on the hill behind Haven, and we call it the Echo Ring. My master put bits of starglass in the stones years ago so he could study the star, and now the glass remembers things.\n\nIf you put a starglass shard in the ring then it'll show you copies of everything the mountain ever made, one wave after another. You'll find shards out on the road. Get through five waves for me, and then come and tell me if you recognised anybody.",
    done: "Husks and spitters, and then something in a captain's armour right at the end. Tobin wanted those stones to show him the star. All they ever showed him was what it did to people.\n\nHang on to any shards you find. Every one of those poor things has got a little bit of the star inside it.",
    reward: { exp: 0.6, gold: 80, tickets: 2 },
  },
  ringlast: { // (2.3.1) the Echo Ring is gone: never offered; a hero already on it may hand it in (world.js)
    retired: true, giver: 'odile', level: 40, after: 'ringglass', name: 'The Oldest Echo', goal: { wave: 15 },
    offer: "The further you go in the Ring, the older the echoes are. Some people say the fifteenth isn't the echo of a monster at all, it's someone the mountain can't stop remembering.\n\nWould you go and see, and then come back and tell me? Take your time over it.",
    done: "It spoke to you? ...It asked you if the child was safe.\n\nI don't know whose child she means. No, that's not true. I think I do know, and I think you should ask Wren.",
    reward: { exp: 1, gold: 300, item: 4, tickets: 3 },
  },
  wraith: {
    giver: 'odile', level: 72, name: 'Storm Glass', goal: { kill: 9, enemy: 'wraith' }, twist: {"kind": "parry", "n": 4},
    offer: "The Wraiths on the Cliffs are people who tried to climb past the Keep to get to the Queen. They never got there and they've never stopped trying. Nine of them, please, so they can rest for a while.\n\nThey'll reach out for you the same way they reached for her. Block four of those blows, as gently as you can.",
    done: "When enough of them are down the wind stops for a few minutes, and you can see Haven from up there. I hope they can see it too.",
    reward: { exp: 1, gold: 380, item: 4, slot: 'boots' },
  },
  star: {
    giver: 'odile', level: 92, name: 'Star Dust', goal: { kill: 12, map: 'sanctum' }, twist: {"kind": "many", "n": 2, "k": 3},
    offer: "I've got one idea left. If the star gives people exactly what they ask for, then perhaps we could just ask it for something else. Defeat twelve of the creatures in the Sanctum and bring me the dust that falls off them.\n\nIt only comes loose if you hit several of them together. Three at once, twice.",
    done: "This isn't dust. It's the star, in very small pieces. When I picked it up it asked me what I wanted.\n\nI didn't answer it. I've seen what happens to people who do.",
    reward: { exp: 1, gold: 600, item: 5, slot: 'ring' },
  },

  // --- Side stories (0.47): each ends with someone letting go. Choices cannot be undone. ---
  scarf2: {
    giver: 'pip', level: 25, after: 'scarf', name: 'Red Scarf, Part Two', side: true, goal: { choose: 'scarf' },
    offer: "All the others lay down in the night. Da didn't. He still comes down the Greenwood road every evening like he's coming home, and then he forgets the last bit.\n\nHe's still got the red scarf on. My mum knitted it. Could you... I don't know what I'm asking you to do. I think you'll know when you see him.",
    done: "You brought it. It still smells like our fire. So that's... that's him, then. That's all of him.\n\nI'm going to keep it on. Even in summer. Don't tell Wren.",
    doneAlt: "You let him keep walking. Good. I mean... good. Long as he's walking, he's going somewhere.\n\nGoing to stop waving at him from far away. Tomorrow I'll walk next to him a bit.",
    reward: { exp: 0.9, gold: 400, keys: 2 },
  },

  // --- (1.32) The road's other errands ------------------------------------------------------------------------
  // Fourteen more small jobs from the same three people, two or three for every stretch of the road from the Fen to the
  // Sanctum. A first life climbs at half the old pace now (CONFIG.FIRST_LIFE_EXP), and between the story's own quests
  // there were whole stretches with nothing to follow but "a map to grow on". These are what the tracker pins there.
  r_fenwords: {
    giver: 'pip', level: 14, name: 'What the Fen Says', goal: { signs: ['fen1', 'fen2'], what: "Read the Fen's 2 glimmers" },
    offer: "There's two of those little lights out in the Fen and Wren says they're words that somebody left there. I want to go and read them SO badly but I'm not allowed past the fence. Could you go and read them for me? You don't have to tell me the sad bits.",
    done: "You read both of them? ...You've got the same face Wren gets. It's all right, you can just tell me the bits with animals in.",
    reward: { exp: 0.7, gold: 90, item: 2, slot: 'helm' },
  },
  r_hammers: {
    giver: 'bram', level: 24, name: 'Borrowed Hammers', goal: { kill: 5, enemy: 'brute' }, twist: {"kind": "parry", "n": 3},
    offer: "The Crushers up on the Ridge used to work in the quarry. I know that because I sold half that quarry their hammers, and nobody ever paid me for the second half. I don't even want the money. I'd just like them to be able to put those hammers down for a bit. Five of them, please.\n\nA quarry hammer's really slow, so block three of them.",
    done: "Five, that's good. I went up there myself once to ask for my hammers back, and one of them looked at me like he almost had my name. I came straight home and I didn't sleep at all. Here, this is for your trouble.",
    reward: { exp: 0.8, gold: 130, scrap: 24, item: 2, slot: 'chest' },
  },
  r_ridgewords: {
    giver: 'bram', level: 27, name: 'Whether They Are Kind', goal: { signs: ['ridge1', 'ridge2'], what: "Read the Ridge's 2 glimmers" },
    offer: "There's two of those glimmers on the Ashen Ridge and one of them's a letter. I know whose writing it is, because the man who found it tried so hard not to tell me.\n\nI can't go up there and read it. I just can't. Would you read them both? And then only tell me one thing, tell me if it's kind.",
    done: "Don't tell me what it says, just yes or no. ...It's kind. Of course it is. My brother never wrote a nasty word in his life. Here, take this and go, before I ask you for the rest of it.",
    reward: { exp: 0.8, gold: 150, scrap: 26, item: 3, slot: 'boots' },
  },
  r_posts: {
    giver: 'odile', level: 36, name: 'Still at Their Posts', goal: { kill: 9, map: 'keep' }, twist: {"kind": "leader", "name": "The Watch Sergeant", "affix": "shielded"},
    offer: "Nobody ever told the soldiers in the Keep that they could stop, so they haven't. They've been on duty for nineteen years! Put nine of them down, please, so they can have a little rest.\n\nTheir sergeant still walks around checking on them, and if he stops then I think the others will listen. He has a shield. Block one of his blows and it'll break.",
    done: "They'll be back on that wall by the morning, but they had tonight. I light a candle for them every week, and it'll be a lot easier to light this one.",
    reward: { exp: 0.9, gold: 200, item: 3, slot: 'helm' },
  },
  r_scarabs: {
    giver: 'pip', level: 50, name: 'Shiny Backs', goal: { kill: 7, enemy: 'scarab' }, twist: {"kind": "thief", "name": "The Shiniest Back"},
    offer: "Bram says there are beetles in the Dunes as big as a cart, with backs like mirrors. He said it like it was a bad thing. If you've got to fight seven of them anyway... could you bring me back a bit of shell? Just a little bit. To look in.\n\nThere's one with a back SO shiny that you can see the sky in it. It runs away if you look at it. Can you catch it? Please?",
    done: "It IS like a mirror! I can see right up my own nose. ...I look a bit like my da. Around the eyes. Nobody ever told me that. Here, this was in my pocket. You can have it.",
    reward: { exp: 0.9, gold: 240, item: 3, slot: 'ring' },
  },
  r_coals: {
    giver: 'bram', level: 56, name: 'A Cart of Nails', goal: { kill: 10, map: 'dunes' }, twist: {"kind": "streak", "k": 4, "gap": 6},
    offer: "The Sunscar road used to be the trade road. I had a cart on it the night the light came down, with four thousand nails in it that I cut by hand. Clear ten of the creatures off that road, would you? I don't expect to get the nails back. I'd just like to think that the road was open for one afternoon.\n\nTake four of them one after another without stopping.",
    done: "So the road was clear? For how long? ...An hour. Well, somebody could have driven a cart through in an hour, if there was anybody left to drive one. Here, I made this out of the last of the same iron.",
    reward: { exp: 1, gold: 280, scrap: 50, item: 4, slot: 'weapon' },
  },
  r_mushrooms: {
    giver: 'pip', level: 64, name: 'The Wood That Glows', goal: { kill: 12, map: 'hollow' }, twist: {"kind": "many", "n": 2, "k": 3},
    offer: "Is it true that the mushrooms in the Hollow are bigger than houses, and they glow? Wren says I'm never allowed to go. So you go, and fight twelve of whatever's in there, and then tell me about it.\n\nAnd do a big swoosh! Three at once! Twice!",
    done: "Twelve! And were they all horrible? ...Good. I mean, not good. I mean I don't mind so much about not going. Did it really glow, though? Please say it glowed.",
    reward: { exp: 1, gold: 330, item: 4, slot: 'boots' },
  },
  r_colossus: {
    giver: 'bram', level: 67, name: 'A Long Way From the City', goal: { kill: 4, enemy: 'golem', map: 'hollow' }, twist: {"kind": "riposte", "n": 2}, // (1.92) four and two (six and three): one or two golems walk the Hollow at a time
    offer: "Those walking statues have got as far as the Hollow now. They're from Asterfell and they've got nowhere left to stand. Please break four of them, and do it cleanly, at the joints. That's how I'd want somebody to do it if I was the one who made them.\n\nBlock the blow and then answer it straight away. Finish two of them like that.",
    done: "You broke them cleanly? Good. Whoever cut that stone meant it to hold up the roof of somebody's house, not to go wandering about under a load of mushrooms. Take this, and keep it dry.",
    reward: { exp: 1, gold: 360, scrap: 60, item: 4, slot: 'chest' },
  },
  r_wind: {
    giver: 'bram', level: 76, name: 'The Wrong Side of the Wind', goal: { kill: 7, enemy: 'knight', map: 'spire' }, twist: {"kind": "leader", "name": "The Standard-Bearer", "affix": "swift"},
    offer: "There are knights on the cliffs above the Keep as well. I think they went up with the Queen before the gate was shut, and they've been leaning into that wind in full armour for nineteen years. Seven of them, please.\n\nOne of them is still carrying the flag. If you bring the flag down then the rest might stop.",
    done: "Armour should rust in no time in weather like that, and theirs hasn't, because nothing up there is allowed to wear out. I've been a smith all my life and that's the worst thing I've ever seen. Here, take this.",
    reward: { exp: 1, gold: 420, scrap: 70, item: 4, slot: 'helm' },
  },
  r_followed: {
    giver: 'pip', level: 78, name: 'They Followed Somebody', goal: { kill: 7, enemy: 'wolf', map: 'spire' }, twist: {"kind": "thief", "name": "The One With the Collar"},
    offer: "There are wolves on the Cliffs, too. I think they followed somebody up there. Dogs do that. They don't know when to stop. Could you make seven of them stop? Gently, if there's a gentle way.\n\nOne of them has got a collar on. It was somebody's dog. I bet it'll run away from you. Please catch it. Gently.",
    done: "Was there a gentle way? ...You don't have to say. I'm going to tell myself that they found who they were looking for. You can tell yourself that too, if you want.",
    reward: { exp: 1, gold: 400, item: 4, slot: 'ring' },
  },
  r_embers: {
    giver: 'odile', level: 85, name: 'Something for the Fever', goal: { kill: 9, map: 'maw' }, twist: {"kind": "streak", "k": 4, "gap": 6},
    offer: "There's a fever going round the lower houses. The only thing that still helps is a grey moss that grows on the slopes of the Maw, and I can't send anyone up there the way it is now. If you clear nine of the creatures then somebody can go. I wouldn't ask, but one of them's a child.\n\nThe moss closes up behind you as you walk. If you take four of them quickly, one after another, the path will stay open for long enough.",
    done: "We got up there and back with two full baskets, and the little girl's fever broke before I even finished mixing it. She's sitting up and asking for cake. You'll probably never meet her, but she's alive because you went, and I wanted you to know that.",
    reward: { exp: 1, gold: 520, item: 5, slot: 'boots' },
  },
  r_oathbound: {
    giver: 'bram', level: 88, name: 'My Mark on the Rivets', goal: { kill: 7, enemy: 'knight', map: 'maw' }, twist: {"kind": "parry", "n": 4},
    offer: "The knights in the Maw are wearing my rivets. I stamped my mark on every one of them so that if a strap ever broke they'd know who to blame. Not one of them's broken in nineteen years and I really wish one would. Seven of them, please.\n\nBlock four of their swings and have a look at the rivets while you're close. Tell me if any have come loose.",
    done: "Every rivet was still holding? ...I used to be so proud of that. Take this one. I left my mark off it.",
    reward: { exp: 1, gold: 560, scrap: 90, item: 5, slot: 'chest' },
  },
  r_prayers: {
    giver: 'odile', level: 95, name: 'The Last of the Prayers', goal: { kill: 7, enemy: 'shaman', map: 'sanctum' }, twist: {"kind": "leader", "name": "The Precentor", "affix": "reflective"},
    offer: "A few of the priests went all the way up to the Sanctum with the Queen. They're still up there saying the same prayer over and over, and they never get to the end of it. Seven of them, please. Let them finish.\n\nTheir leader is called the Precentor. If you hit him with an ordinary attack it bounces back at you, so use your skills on him first.",
    done: "Did they stop? Even just for a moment? ...Then a prayer got finished up there tonight. I'll say the amen for them, because I think they'd want somebody to.",
    reward: { exp: 1, gold: 650, item: 5, slot: 'helm' },
  },
  r_keystones: {
    giver: 'bram', level: 97, name: 'Holding Up the Sky', goal: { kill: 6, enemy: 'golem', map: 'sanctum' }, twist: {"kind": "many", "n": 3, "k": 2},
    offer: "The biggest statues the city ever built went up to the Sanctum to hold the roof up over the Queen, and now they've started walking about. There are six of them, and I don't like to think about what's holding that roof up these days.\n\nThey lean on each other, so if you catch two of them at once they'll fall together. Do that three times.",
    done: "You brought down six and the roof's still up? Then it was never them holding it. Something else is. No, don't tell me what! Take the best thing on my bench and get yourself up there.",
    reward: { exp: 1, gold: 700, scrap: 110, item: 5, slot: 'weapon' },
  },

  // --- Pip --------------------------------------------------------------------
  scarf: {
    giver: 'pip', level: 3, name: 'Red Scarf', goal: { kill: 5, enemy: 'grunt', map: 'greenwood' }, twist: {"kind": "parry", "n": 2},
    offer: "My da's out on the Greenwood road and he's got a red scarf on. He doesn't know who I am any more. Could you put five of the Husks down? Then it might be a bit quieter for him.\n\nDon't just hit them, though. Block them first, like you're catching somebody who's falling over. Can you do that twice? For me?",
    done: "All five? ...Thank you. I'm going to go and wave at Da tomorrow, from really far away. Here, I found this, you can have it.",
    reward: { exp: 0.8, gold: 30, item: 2, slot: 'ring' },
  },
  // (1.20) the Special Quest that brings the Wishkin
  wishkin: {
    giver: 'pip', level: 4, after: 'scarf', special: true, name: "The Bunny That Wasn't", goal: { kill: 4, enemy: 'grunt', map: 'greenwood' }, twist: {"kind": "thief", "name": "A Husk Chasing the Bunny"},
    offer: "There's a bunny on the Greenwood road! A white one! Only sometimes it isn't a bunny, sometimes it's a little light or a fox and then it's a bunny again. The Husks keep scaring it. If you chase four of them away then I bet it comes to you. It won't come to me, I tried and tried.\n\nThere's one Husk that just keeps chasing it round and round. Get THAT one. It'll run away when it sees you.",
    done: "It came! It followed you all the way to the gate! Look, now it's a little light again. ...It likes you! Wren says it's a wish that hasn't decided what it wants to be yet. I think it's yours, so you should give it a name.",
    reward: { exp: 0.8, gold: 20, wishkin: true },
  },
  // (1.73) for a hero who met the Wishkin in the opening (sim/opening.js): Pip keeps his part in its story
  kinshape: {
    giver: 'pip', level: 4, after: 'scarf', needKin: true, side: true, name: 'Shapes in the Grass', goal: { kill: 4, enemy: 'grunt', map: 'greenwood' }, twist: {"kind": "many", "n": 2, "k": 2},
    offer: "Your bunny was a little light last night! It was over the well for AGES. Wren says it learns its shapes from things it sees, so take it out on the Greenwood road and chase four Husks away and I bet it learns a new one.\n\nDo something big where it can see! Hit two at once with one skill! Twice! It copies everything.",
    done: "It was a light the whole way back, wasn't it? Wren says it's still choosing. I hope it's mostly a bunny. ...You can pick which shape it is, you know! It's in your Inventory, where all your looks are, and you can change its name there as well.",
    reward: { exp: 0.8, gold: 20 },
  },
  wolves: {
    giver: 'pip', level: 44, name: 'Something Howling', goal: { kill: 6, enemy: 'wolf' }, twist: {"kind": "leader", "name": "The One That Howls", "affix": "swift"},
    offer: "I can hear wolves at night, up on the pass. Da used to say that wolves only howl when they've lost someone. These ones have been howling since before I was born.\n\nThere's one that always howls first, and then they all start. If that one stopped, maybe the others would too.",
    done: "It was quiet last night. I didn't like it as much as I thought I would. Is that weird?",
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
const FEATURE = new Set(['somebodyshog' /* (2.103.0) */, 'starlight' /* (2.57.0) */, 'expedition' /* (2.57.0) it opens a mode: it read as the main story's next step */, 'keepfire' /* (2.53.0) */, 'ringglass', 'ringlast', 'havengrows', 'havengrows2', 'havengrows3', 'anvil', 'sleepingblade']); // (1.28) The Anvil opens a feature; (2.21.0) so does the Sleeping Blade (the Spirit Realm): not a step of the main story
/** (2.74.0) The dozen done, and the other half of the test not: they say what is left. (Ko Ko's archer, 12 of 12: "You've not done it yet; I can tell from here.") */
export const JOB1_HALF = {
  warrior: "That's twelve. Now block some of their blows, just as they land. I want to see you stand your ground.",
  archer: "That's twelve, but you took your time. Now get three of them quickly, one after another.",
  rogue: "That's twelve. Now let one of them attack you. Block it, and hit it back straight away, while it's off balance.",
  mage: "That's twelve. I counted the smoke. Now block a blow or two with your staff, instead of stepping back.",
  ...onS({ mender: "That's twelve. Now block a blow or two. You can't look after anybody else if you're the one who's hurt." }),
};
/** (1.91) What each instructor says while the First Job's test is still to do. */
export const JOB1_WAITING = {
  warrior: "You still need to defeat twelve creatures on the Greenwood Trail. I'll be here when you've finished.",
  archer: "You haven't finished yet. It's twelve creatures, on the Greenwood Trail. I can see it from the roof.",
  rogue: "Are you still here? The Greenwood Trail is that way. Twelve of them, please.",
  mage: "Twelve creatures, on the Greenwood Trail. Come back and sit down with me when you've done it.",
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
  l2_dusk: { giver: "sorrel", level: 100, ch2: true, after: "l_letter", name: "Where the Birds Won't Sing", goal: {"sign": "l2_hollow"}, offer: "You remember the hollow in the glade? Where you were found, where the birds won't sing? I've been going back every evening, because I'm stubborn, and because I don't have many friends.\n\nAt dusk the air there goes thin. Last night there was a line in it, like a hinge.\n\nIt opens for you, not for me. Go and stand there when the sun goes down? I'll be behind you. Quite far behind you.", done: "A wall of white stone. A door. Your face when you saw it.\n\nA year of writing \"the tear is a wound on you\" in the notebook as a joke. I\'d like it to go back to being a joke, please.\n\nWe're not going in tonight. Rowan's orders. Tomorrow, all of us.", reward: {"exp": 0, "gold": 40000, "keys": 6, "tickets": 8, "dust": 30} },
  l2_keep: { giver: "sorrel", level: 100, ch2: true, after: "l2_dusk", name: "The Keep That Isn't There", goal: {"reach": "palekeep"}, offer: "It's on no map of Lacuna. It isn't there by day. It casts a shadow facing away from the sun.\n\nThessaly has given it a name for her reports: the Pale Keep. She's very proud of it.\n\nThe Waygate can find it now. I asked it nicely. Go in. We'll be right behind you.", done: "You walked straight up the steps without looking. Stepped over the third one, the cracked one, before any of us had seen it.\n\nThis is your house, isn't it.\n\n...It's all right. You don't have to know. It's written down for you, for when you do.", reward: {"exp": 0, "gold": 42000, "keys": 6, "tickets": 8, "dust": 30, "item": 6} },
  l2_apart: { giver: "juni", level: 100, ch2: true, after: "l2_keep", name: "What Comes Apart", goal: {"kill": 10, "enemy": "unwoven"}, twist: {"kind": "parry", "n": 3}, offer: "The thread people. Sorrel calls them the Unwoven. I call them really, really sad.\n\nThey're not angry. Ilse watched one for an hour. It was trying to do up a button it doesn't have any more. But when we get close they come apart and fight, like they can't help it.\n\nTen of them, Rowan says, to clear a path to the inner doors. I'll count. I'm good at counting.\n\nTry turning them aside before you hit them. Three, at least. Ilse thinks they stop for a moment when you do, like they remember something.", done: "Ten. Every one of them made a little sound when it came apart. It sounded like a sigh.\n\nI'm not crying. There's thread in my eye. There's thread everywhere in here.\n\nThe inner doors are clear. There's somebody standing in front of them. He hasn't moved since we got here.", reward: {"exp": 0, "gold": 44000, "keys": 6, "tickets": 8, "dust": 32, "skein": 60} },
  l2_seneschal: { giver: "rowan", level: 100, ch2: true, after: "l2_apart", name: "No Name at the Door", goal: {"kill": 1, "boss": "seneschal"}, offer: "He's tall, he's made of thread, and he's holding a staff like it's the most important job under the sun. Juni tried to say hello. He asked her name, she told him, and he said she wasn't expected.\n\nThen he looked past her, at you, and he asked for yours.\n\nWe all know you don't have one. Whatever he does when you can't answer, we'll be right there. Stay clear of his threads. If one catches you, run till it snaps.", done: "He knelt. Did you see? After all that, he knelt to you, and said one word. \"Highness.\"\n\nThen he said, \"You're late. She is still waiting.\" And he came apart, like the others.\n\nI don't know what to do with that. I don't think you do either. Let's get you out of here and get some food in you. Then we'll think.", reward: {"exp": 0, "gold": 60000, "keys": 8, "tickets": 10, "dust": 40, "item": 6, "skein": 120} },
  l2_loom: { giver: "sorrel", level: 100, ch2: true, after: "l2_seneschal", name: "The Loom", goal: {"weave": true}, offer: "Behind the doors he guarded there's a loom the size of a house. One of its threads runs straight into you. I\'ve checked three times, with three different lamps.\n\nWhen you touched it, you remembered how to hold your sword. It didn't make you stronger. Lacuna's rule still holds: nobody gets more than they're born with. It gave you back a technique, something that somebody taught you a long time ago.\n\nThe Loom gives those threads back. Take one, weave it into how you fight, and say what it feels like. (Open your gear and choose the Loom.)", done: "A thread of how you used to fight, back in your hands. And more than that: you said your Step feels longer. It\'s as if the strings it walks on go further now.\n\nThe Loom can lengthen it. Give it the threads you don't need, unravel them for skeins, and the Step will reach further and land harder.\n\nThe others think you've learned something. I think you've remembered it. I like being right, but I've decided not to argue.", reward: {"exp": 0, "gold": 50000, "keys": 6, "tickets": 8, "dust": 36, "skein": 150, "thread": "boss"} },
  l2_archive: { giver: "thessaly", level: 100, ch2: true, after: "l2_loom", name: "The Drowned Archive", goal: {"signs": ["l2_rec1", "l2_rec2", "l2_rec3"], "what": "Read the 3 old records"}, offer: "The man of thread called you Highness. Whose highness, is the question.\n\nThe Crown's old archive went under Brightwater's lake in the great flood. Everyone forgot about it. The Ninth Hand didn't. Someone was sent in last spring. They came back saying \"someone's been reading here\" and wouldn't say anything else.\n\nThree records: the old register, the last ledger of the house that lost the throne, and whatever is in the locked case. Read them. Don't drink the water.", done: "The Quintaines. Of course it's the Quintaines.\n\nForty years ago they lost the throne. Their last heir read a two at the Glass and vanished. And now someone wants a door that is \"a child of wishes\", to reach whatever made the old gods.\n\nThe Unbound's mark is a ring with a gap in it. Under it, on every old stone, a crown with five points. I stared at it for a whole year and never saw it. It\'s embarrassing.", reward: {"exp": 0, "gold": 55000, "keys": 8, "tickets": 10, "dust": 40, "item": 6, "skein": 80} },
  l2_ink: { giver: "corve", level: 100, ch2: true, after: "l2_archive", name: "Ink in the Water", goal: {"kill": 8, "enemy": "inkwraith", "map": "archive"}, twist: {"kind": "thief", "name": "The Page-Eater"}, offer: "Thessaly tells me nothing and that suits everyone. But the Guild has a contract for the archive: something is eating the ink. Pages coming out blank. The ink rises out of the water and walks.\n\nEight of those things, and the board pays. And while you're there, look at what's been read lately. The Guild would like to know who else has a library card.\n\nOne of them's carrying a whole chapter. The Page-Eater, the archivists call it. It runs. Catch it and the book gets its ink back.", done: "Eight, and the ink's lying still again. Good.\n\nThe pages that went blank? All about the same thing. The door, the drinking, the crown that doesn't end. Someone came to read them, then let the ink eat them so nobody else could.\n\nYou're on the Guild's books as rank D now. The Glass still says three. Writing both down is the best part of the week.", reward: {"exp": 0, "gold": 55000, "keys": 8, "tickets": 10, "dust": 40, "skein": 100} },
  l2_follow: { giver: "rowan", level: 100, ch2: true, after: "l2_ink", name: "They Followed Us In", goal: {"kill": 3, "enemy": "spindle", "map": "palekeep"}, twist: {"kind": "leader", "name": "The Thread-Carrier", "affix": "shielded"}, offer: "Juni saw them first. Knights in black and violet, inside the Pale Keep. They're Unbound. They came in behind us through the hollow, while we were busy with the archive.\n\nSpindle Knights, they call themselves. They're cutting the Loom's threads and carrying them off.\n\nThree of them. Hit them hard, and stay behind me when they rush. I'm not saying that because I'm worried. It's an order. ...All right, I'm also worried.\n\nOne's carrying more thread than the rest, and it's made a shield of it. Turn its blow and the shield comes apart.", done: "Three, and the one with the thread. It said something before it went down: \"The Regent is already at the throne.\"\n\nThere's a throne room at the top of the keep. None of us has been up there. Its doors were shut.\n\nThey're open now.", reward: {"exp": 0, "gold": 60000, "keys": 8, "tickets": 10, "dust": 42, "item": 6, "skein": 120} },
  l2_regent: { giver: "thessaly", level: 100, ch2: true, after: "l2_follow", name: "The Regent of Ash", goal: {"kill": 1, "boss": "regent"}, offer: "Maelis Quintaine. The heir who read a two, who walked out of the records forty years ago. She leads the Unbound. She has always led the Unbound.\n\nShe's in the Pale Keep's throne room, sitting on a throne that isn't hers, waiting for you. She'll try to bind you with thread, and she'll try to take what lets you step between things. If she gets her hand on it, parry her and take it back.\n\nThe Ninth Hand would go itself. It isn't good enough, and she knows that. She's waiting for you because she thinks you are.", done: "She's gone. Not dead. Gone, into the door, and she took a thread of you with her. It came out of your chest like a hair caught on a nail.\n\nSorrel's furious. Ilse wants to look at you right now. Juni's asking if you're all right every half minute. Rowan hasn't said a word. He's standing between you and the door.\n\nA home with no name, and a name nobody will tell you. And now someone has a piece of you on the other side.\n\nWe'll get it back. That's not a promise from the Ninth Hand. That's from me.\n\n(End of Chapter 2, Act II.)", reward: {"exp": 0, "gold": 90000, "keys": 12, "tickets": 14, "dust": 60, "item": 6, "skein": 200, "thread": "regent"} },
  l2_library: { giver: "sorrel", level: 100, side: true, after: "l2_archive", name: "Sorrel's Library", goal: {"signs": ["l2_book1", "l2_book2", "l2_book3"], "what": "Find the 3 books worth saving"}, offer: "Thessaly said the Hand has a library. She did NOT say it was underwater.\n\nThree books in the archive are worth a finger. One of the less useful fingers. A cookbook with notes in the margins, a treatise on why sand stands up, and a child's spelling book someone kept for a very long time.\n\nFind them. Carry them flat. They'll be dried page by page if it takes a year.", done: "\"A pinch of patience.\" That's going on a sampler.\n\nThe treatise is blank, which makes it the most honest science book in the house.\n\nAnd the spelling book. CROWN, over and over. Whoever she was, she practised that word until it was all she knew how to spell.\n\nThank you. I mean it. Here, have some skeins. I unravelled my socks for them. Don't tell Ilse.", reward: {"exp": 0, "gold": 40000, "keys": 5, "tickets": 7, "dust": 30, "skein": 100} },
  l2_dance: { giver: "juni", level: 100, side: true, after: "l2_seneschal", name: "The Last Dance", goal: {"sign": "l2_ballroom"}, offer: "There's a ballroom in the Pale Keep with thread people dancing in it. Coming apart a bit more every time they turn.\n\nI don't want to fight them. I just want somebody to watch. I feel like somebody should.\n\nWill you go? I'll come too. I'll stand at the back.", done: "They finished. Did you see? The music stopped and they bowed, all of them, to the doorway where you were standing. Then they just let go, all at once, and the thread floated up like snow going the wrong way.\n\nThat was the saddest, prettiest thing I\'ve ever seen. I\'m going to need a minute. And a biscuit.", reward: {"exp": 0, "gold": 38000, "keys": 5, "tickets": 6, "dust": 28, "skein": 60, "thread": "elite"} },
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
NPCS.rowan.greetBy = [...(NPCS.rowan.greetBy || []), ...[["l2_seneschal", "Morning. I've called you 'the stranger' for a whole year, so I'm not going to start calling you 'Highness'. Unless you'd like me to? ...No? Thank goodness. What do you need?"], ["l2_regent", "I keep looking at that door to make sure it's still shut. I can't help it. What do you need?"]]];
NPCS.ilse.greetBy = [...(NPCS.ilse.greetBy || []), ...[["l2_keep", "You came back from that keep with dust on your boots, and it isn't our sand. Sit down and let me look at you."], ["l2_regent", "Show me where she pulled it. ...No mark. Nothing. That's worse than a mark, if you ask a healer."]]];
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
  l3_through: {"giver": "rowan", "level": 100, "ch2": true, "after": "l3_door", "name": "Through", "goal": {"reach": "seam"}, "offer": "Sorrel says the door won't close till you get back what Maelis took. I've been turning it over all night, and I can't see a way round it.\n\nSo here's how it goes. The Hounds go through together, or nobody goes. You don't put one foot past that door before I do.\n\n...I'm not worrying. Fine. I am. Walk with me.", "done": "Everything's stopped. The ash, the fire, those people. It's like walking into a painting that somebody forgot to finish.\n\nStay close. If anything here starts moving, I want to see it before it sees you.", "reward": {"exp": 0, "gold": 62000, "keys": 8, "tickets": 10, "dust": 40, "item": 6, "skein": 120}},
  l3_held: {"giver": "ilse", "level": 100, "ch2": true, "after": "l3_through", "name": "Held Still", "goal": {"kill": 11, "enemy": "stilled"}, "twist": {"kind": "riposte", "n": 3}, "offer": "I sat with one of the people here for an hour, and I listened for a heartbeat. There was one. Just one, and then nothing, and then another, a long time later.\n\nThey're not dead. They're waiting for the next second, and it never comes. Go near and it's like it hurts them, and they lurch at you.\n\nWhen you strike them, their second finally arrives. They finish what they were doing, and they rest. Eleven of them, between here and the clock. Be gentle with them. As gentle as anyone can be with a sword.\n\nWhen one lurches, turn it and answer at once. Three like that. Quick is kinder.", "done": "One of them finished a sentence. Out loud, after who knows how long. \"...and then we'll go home.\" Then she lay down and closed her eyes.\n\nI'm all right. I see people go to sleep all the time.\n\nI've just never been this glad about it.", "reward": {"exp": 0, "gold": 64000, "keys": 8, "tickets": 10, "dust": 42, "skein": 140}},
  l3_clockless: {"giver": "juni", "level": 100, "ch2": true, "after": "l3_held", "name": "Every Moment at Once", "goal": {"kill": 1, "boss": "clockless"}, "offer": "There's a thing in the middle of the Seam with a clock where its face should be. No hands on the clock. No numbers. It just stands there going tick. Tick. TICK.\n\nI counted. It\'s every five seconds. And whenever it swings at you, the swing doesn't happen. It just waits, glowing on the floor, until the tick. Then everything happens at once!\n\nSo don't watch the arm. Watch the floor, and count with me. And the moment it ticks, hit it as hard as you can: it has to wind itself back up. I\'m very good at counting.", "done": "It stopped ticking. And then, all over the Seam, really quietly, all the other clocks started.\n\nThat was you. That was us! Did you hear them?\n\nI\'m going to remember that sound forever. Tick. Tick. In a nice way now.", "reward": {"exp": 0, "gold": 80000, "keys": 10, "tickets": 12, "dust": 50, "item": 6, "skein": 200, "thread": "boss"}},
  l3_patterns: {"giver": "sorrel", "level": 100, "ch2": true, "after": "l3_clockless", "name": "Patterns", "goal": {"pattern": true}, "offer": "The chart is finished. The very important chart. You may now see the chart.\n\nWeave the same kind of thread onto two of your skills and they start talking to each other. Two keen threads make all of you a little keener. Put the same kind on all four, and it becomes a habit, a whole way of fighting.\n\nTechnique has a shape, and I'm calling it a Pattern. Weave one, and tell me if the chart's right. (The Loom shows your Patterns. Green means it's on.)", "done": "I was right! I\'m hardly ever right this quickly. Please let me enjoy it.\n\nAlso: the Loom will mend now, if you ask it. Three threads you don't need, the same rarity, and some Skeins, and it twists them into one better one. Three of my socks went that way. It worked. The socks are gone, but it worked.", "reward": {"exp": 0, "gold": 60000, "keys": 8, "tickets": 10, "dust": 40, "skein": 160, "thread": "elite"}},
  l3_fire: {"giver": "thessaly", "level": 100, "ch2": true, "after": "l3_patterns", "name": "What the Fire Was", "goal": {"signs": ["l3_officials", "l3_bed", "l3_light"], "what": "Look into the 3 held moments"}, "offer": "The Ninth Hand has one rule for old places. Don't just fight through them. Read them.\n\nThe Seam isn't a place. It's one day, held still. Votum's last day. And if it's held, then everything that happened on it is still there to see.\n\nThree moments, Juni says, that the light seems to gather around. Look at them. Then come and say what you saw. Take your time with it.", "done": "Grown-ups at a door, wanting. A small bed, empty. And light coming down a mountain, with nobody running.\n\nThat story's known here. Pieces of it, from the Drowned Archive, in pages the ink hadn't eaten yet. The court wanted the heir gone, so badly that the wanting itself made the child sick. And somebody made a wish to save them.\n\nYou don't need to say anything. Just going to stand here a moment, if that's all right.", "reward": {"exp": 0, "gold": 66000, "keys": 8, "tickets": 10, "dust": 44, "item": 6, "skein": 140}},
  l3_knights: {"giver": "corve", "level": 100, "ch2": true, "after": "l3_fire", "name": "Knights in the Seam", "goal": {"kill": 6, "enemy": "spindle", "map": "seam"}, "twist": {"kind": "leader", "name": "Maelis's Second", "affix": "vampiric"}, "offer": "Maelis didn't go through alone. Ten of her Spindle Knights followed her in, and they're guarding the way to the last of it, wherever that is.\n\nThe Guild doesn't take contracts in places that aren't on any map. I've made an exception. I've made several, today.\n\nSix, and her Second. Then the road's yours.\n\nHer Second leads them. It drinks from every blow it lands, so don't let it land many.", "done": "Six, and her Second, and the way's open. There's one moment left at the far end of the Seam. The knights called it the Last Moment, like it was a place.\n\nShe's in there. Rowan's already standing by the door, very politely not going through it without you.", "reward": {"exp": 0, "gold": 70000, "keys": 8, "tickets": 10, "dust": 46, "item": 6, "skein": 160}},
  l3_maelis: {"giver": "rowan", "level": 100, "ch2": true, "after": "l3_knights", "name": "The Last Moment", "goal": {"kill": 1, "boss": "threadbearer"}, "offer": "She's in there with your thread wound round her finger. Sorrel thinks she can stop time with it. Your Step, stolen and turned round.\n\nIf she stops time on you, you won't be able to move. Don't panic. Wait for it to start again and parry the instant it does. And if your Step's ready, Sorrel thinks you can Step right inside her stopped moment, and cut it open from the inside.\n\nI tried to go in first, and I couldn't. The Last Moment only lets in the person it's waiting for, and that isn't me. I hate it. I'll be at the door the whole time. Go and get it back.", "done": "You got it back. I can tell. You're standing the way you used to, before she took it.\n\nAnd there\'s the woman at the end, in white and gold. You don\'t have to explain. I saw your face.\n\nWe'll find a way to her. All of us, together. That's not a promise from the Ninth Hand. That's from me.\n\n(End of Chapter 2, Act III.)", "reward": {"exp": 0, "gold": 110000, "keys": 14, "tickets": 16, "dust": 70, "item": 6, "skein": 300, "thread": "regent"}},
  l3_mended: {"giver": "ilse", "level": 100, "side": true, "after": "l3_patterns", "name": "Mended", "goal": {"mend": true}, "offer": "Sorrel says the Loom can mend now. Three loose threads, twisted into one stronger one.\n\nI'd like to see that. I've spent my whole life stitching things back together, and not one of them ever came out stronger than it started.\n\nMend something, and show me?", "done": "Stronger than it started. Look at that.\n\nThank you. I needed to see something come back better today.", "reward": {"exp": 0, "gold": 40000, "keys": 5, "tickets": 7, "dust": 30, "skein": 120, "thread": "elite"}},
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
NPCS.rowan.greetBy = [...(NPCS.rowan.greetBy || []), ...[["l3_through", "So we're going into the Seam. I've stopped asking you if you're sure. I'm going to ask you if you've eaten instead. Have you?"], ["l3_maelis", "You\'ve got your Step back. You\'re standing like yourself again. I noticed it straight away. What do you need?"]]];
NPCS.ilse.greetBy = [...(NPCS.ilse.greetBy || []), ...[["l3_held", "When it's quiet, that one heartbeat's still there. Not a bad sound. Sit down, let's look at you."]]];
NPCS.juni.greetBy = [...(NPCS.juni.greetBy || []), ...[["l3_clockless", "Tick. Tick. I can't stop doing it! Sorrel says it's a habit now. What's up?"], ["l3_maelis", "She's holding the door closed. The lady at the end. She looks so tired. We're going to help her, right? ...Right. What's up?"]]];
NPCS.sorrel.greetBy = [...(NPCS.sorrel.greetBy || []), ...[["l3_patterns", "The chart has a second page now. Don't ask what's on it. Fine, ask. No, don't."], ["l3_maelis", "She held one single moment, all that time. I've been trying to work out how long it was. The numbers don't make me feel any better, but I'm doing them anyway."]]];
NPCS.corve.greetBy = [...(NPCS.corve.greetBy || []), ...[["l3_knights", "The Guild's rules don't cover places that aren't on maps. I've written some. You're in most of them."]]];
NPCS.thessaly.greetBy = [...(NPCS.thessaly.greetBy || []), ...[["l3_fire", "I've only ever read about that day, in books that were falling to pieces. I never thought I'd stand in it. Don't mind me. I just need a moment."], ["l3_maelis", "Maelis is held now, at the edge of it. Waiting, like everyone else in there. I didn't expect to feel sorry for her."]]];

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
  l4_morning: {"giver": "rowan", "level": 100, "ch2": true, "after": "l3_maelis", "name": "Morning in the Seam", "goal": {"reach": "loosening"}, "offer": "Juni went back through the door this morning, because nobody can stop Juni. She came running back out.\n\nThe ash in the Seam is falling. Slow, like snow that's forgotten it's allowed to. Something changed in there when you took your thread back.\n\nI want to see it with you before anything else does. Walk with me.", "done": "It's moving. All of it, a little. The fire flickers. The Stilled blink.\n\nAnd there's a sound from the far end, behind her. Like a crowd on the other side of a wall.\n\nStay close.", "reward": {"exp": 0, "gold": 70000, "keys": 8, "tickets": 10, "dust": 46, "skein": 160}},
  l4_steps: {"giver": "juni", "level": 100, "ch2": true, "after": "l4_morning", "name": "Footsteps", "goal": {"kill": 9, "enemy": "remembered"}, "twist": {"kind": "streak", "k": 4, "gap": 6}, "offer": "There are new people out in the Loosening, where the ash is falling. Not the Stilled. These ones move, and they walk exactly where you walked. EXACTLY. I watched one follow your footprints round a pillar twice.\n\nSorrel calls them the Remembered. If one's behind you, don't stop, and don't go back the way you came. Where you've just been is where it hits.\n\nNine of them. I'll count.\n\nAnd don't stop between them either. Four in a row, quick, before they find your footsteps.", "done": "Nine. You never stopped once! I got so proud I forgot to count properly.\n\nIt was nine. Probably ten.", "reward": {"exp": 0, "gold": 72000, "keys": 8, "tickets": 10, "dust": 46, "skein": 170}},
  l4_behind: {"giver": "thessaly", "level": 100, "ch2": true, "after": "l4_steps", "name": "The Thing Behind", "goal": {"signs": ["l4_crowd", "l4_wall", "l4_hands"], "what": "Look at the far end's light from 3 places"}, "offer": "Things are coming through from behind her. Small ones, so far. They don't fight like the Unbound, and they don't fight like the Stilled. They fight like they've never had to before.\n\nI'd rather we knew what's behind that wall before it knows what we are. There are three places where the light bends, near the far end. Look at them.", "done": "A crowd behind a wall. A wall made of her. And her hands, shaking now.\n\nWhatever is back there has been pushing on her for a very long time. And she has been pushing back, the whole time, with nobody to help.\n\nThat last part, at least, we can change.", "reward": {"exp": 0, "gold": 74000, "keys": 8, "tickets": 10, "dust": 48, "item": 6, "skein": 170}},
  l4_first: {"giver": "corve", "level": 100, "ch2": true, "after": "l4_behind", "name": "The First Through", "goal": {"kill": 1, "boss": "orison"}, "offer": "The Guild has a word for the first of anything to get past a wall: a first-through. Something came through whole this morning. Big.\n\nWherever you were standing a moment ago, things fall. It doesn't even look. Rowan says keep walking. Keep walking and hit it, says the Guild. The board agrees with the Guild.", "done": "First through, first down. The board's paid.\n\nOrison, it says in the ledger now, because Thessaly says that's what the old books called it. A prayer. Better if it had stayed one.", "reward": {"exp": 0, "gold": 95000, "keys": 12, "tickets": 14, "dust": 60, "item": 6, "skein": 250, "thread": "regent"}},
  l4_fourth: {"giver": "sorrel", "level": 100, "ch2": true, "after": "l4_first", "name": "The Fourth Thread", "goal": {"pattern": 4}, "offer": "When Orison fell, the Loom gave you a fourth place for a thread. I measured it twice.\n\nA Pattern on two skills is a habit. On all four, says the very important chart, it becomes a way of standing.\n\nWeave one kind of thread into all four of your skills. I'm curious what you look like when you fight in one shape.", "done": "There. You look... settled. Like someone who knows exactly what they're doing, which is a look nobody in Sunmere has ever managed.\n\nThe chart's getting a third page.", "reward": {"exp": 0, "gold": 70000, "keys": 8, "tickets": 10, "dust": 46, "skein": 200, "thread": "elite"}},
});
Object.assign(MOMENTS, {
  "arrive:loosening": [["", "The Seam is moving. Not much. A flame flickers after all this time. A Stilled courtier slowly finishes a step."], ["", "The ash is falling, like late snow. And from the far end, behind the woman in white and gold, comes a sound like a crowd on the other side of a wall."], ["juni", "It's snowing! It's... ash. It's ash snowing. Is that bad? Rowan, is that bad?"], ["rowan", "Stay close. All of you."]],
  "l4_first:start": [["", "It comes through the light at the far end, folding itself out like a letter. It has no face, only a thin ring of light above where one should be. Its hands are pressed together, the way you'd hold them to ask for something."], ["", "Where you stand, it watches. Where you stood, it remembers."], ["corve", "Keep moving. Hit it when you can. That's the whole plan, and the Guild is very proud of it."]],
  "l4_first:ready": [["", "Orison folds back into the light, hands still pressed together. The sound behind the wall goes quiet for a moment, as if it's listening."], ["", "Far away, on the Loom in the Pale Keep, a fourth string goes taut."], ["sorrel", "Feel that? The Loom. Something's opened. Going to look. Nobody stop me. ...Somebody come with me."]],
});
NPCS.rowan.greetBy = [...(NPCS.rowan.greetBy || []), ...[["l4_morning", "It's started moving in there. I don't know if that's better or worse, so I'm keeping an eye on it. What do you need?"]]];
NPCS.juni.greetBy = [...(NPCS.juni.greetBy || []), ...[["l4_steps", "I've started walking in circles everywhere, just in case. Ilse says it makes her tired to watch. What's up?"]]];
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
  l4_maelis: {"giver": "ilse", "level": 100, "ch2": true, "after": "l4_fourth", "name": "What Maelis Wanted", "goal": {"sign": "l4_held"}, "offer": "Maelis is still in there, at the edge of the last moment, held like everyone else. I went to look at her. She's not hurt. She's... stuck, mid-thought.\n\nShe's trying to say something, by the look of her. She knows more about what's behind that wall than any of us. Go and listen. Be kind about it. Whatever she did, she's been very alone for a very long time.", "done": "\"It isn't a god. It's a question. Whoever answers it first.\" And then nothing.\n\nA healer's whole life, and you learn what someone sounds like when they're warning you about something they couldn't stop themselves.\n\nShe didn't finish. Maybe she couldn't. Maybe she didn't want to.", "reward": {"exp": 0, "gold": 70000, "keys": 8, "tickets": 10, "dust": 46, "skein": 170}},
  l4_kept: {"giver": "rowan", "level": 100, "ch2": true, "after": "l4_maelis", "name": "What She Kept", "goal": {"kill": 1, "boss": "weight"}, "offer": "Past the last moment there's a place where she holds the wall. Sorrel calls it Where She Holds, because Sorrel is no good at names. The thing on the other side has started pushing through.\n\nWe don't know what it is. Thessaly doesn't, and she knows everything. It fights with everything we've seen in that keep: threads, the floor coming apart, the ticking, your own footsteps.\n\nBut she's helping. When it shuts itself away, light opens on the floor. Stand in it. That's her, holding the door for you this time.", "done": "It went back through. Not gone. Back.\n\nAnd she opened her eyes. It was only for a moment, but she looked straight at you.\n\nGo to her. We'll wait here. I mean it. We'll wait.", "reward": {"exp": 0, "gold": 120000, "keys": 14, "tickets": 16, "dust": 70, "item": 6, "skein": 300, "thread": "regent"}},
  l4_letgo: {"giver": "rowan", "level": 100, "ch2": true, "after": "l4_kept", "name": "Letting Go", "goal": {"sign": "l4_far2"}, "offer": "She's still there, holding the wall, but she's tired. You can see it from the door.\n\nNobody can tell you what to do. Not me, not Thessaly, not the Ninth Hand. All anyone knows is she looked at you, and nobody else.\n\nThere's something on the floor near her. Go and see.", "done": "We waited at the door, like we said we would. We saw the light go out.\n\nWhen it came back, she wasn't there. Nobody saw her go. Juni swears she heard someone laugh, very soft, like they were holding their breath for years.\n\nAnd Maelis's footprints, in the ash. They go across the floor to where she stood, and then they stop.\n\nThe door behind the throne closed on its own. Thessaly went straight to the archive, and came back very pale. There's a page in the locked case that wasn't there before. She won't say what it says.\n\nWe're going home. All of us. That part's sure.\n\n(End of Chapter 2.)", "reward": {"exp": 0, "gold": 150000, "keys": 16, "tickets": 20, "dust": 90, "item": 6, "skein": 400, "thread": "regent"}},
});
Object.assign(MOMENTS, {
  "arrive:holding": [["", "Past the last moment, the floor is pale and bare. In front of you stands the woman in white and gold, eyes shut, arms raised, holding a wall that is made of light, and of her."], ["", "On the other side of it, something leans. Not a face. A weight. The wall bends towards you, very slightly."], ["juni", "(from the door, very quietly) Rowan. Rowan, it's coming through."]],
  "l4_kept:start": [["", "The wall gives, just a little, and something comes through the gap the way smoke comes under a door."], ["", "It has no face. It has hands, a great many, pressed outward, as if it had been pushing for so long it forgot how to do anything else."], ["", "Behind you, the woman in white and gold does not open her eyes. But on the floor near your feet, a pool of light opens. Waiting."]],
  "l4_kept:ready": [["", "The Weight sinks back through the wall, hands last. The wall closes over it, smooth again."], ["", "And the woman in white and gold opens her eyes."], ["", "She looks at you. Only at you. Her mouth moves, and you know the word, though you will never quite be able to say it afterwards."], ["", "Your name."]],
  "l4_letgo:ready": [["", "You pick up the ribbon. When you look up, she's watching you, and her hands are shaking."], ["", "You don't remember deciding. You just say it: you can stop now. It's all right. You can let go."], ["", "She smiles. It's the smile from the painting."], ["", "Then the light goes out, gently, like a breath let go."], ["", "When it comes back, she isn't there."], ["", "Far away, in a room of white stone in the Pale Keep, nobody sees the painting change: the hole is gone. The woman holds a baby in her arms again. Its face is turned away."]],
});
NPCS.ilse.greetBy = [...(NPCS.ilse.greetBy || []), ...[["l4_maelis", "She said it was a question. Who asked it, though? Sit. Let's look at you."]]];
NPCS.ilse.greetBy = [...(NPCS.ilse.greetBy || []), ...[["l4_letgo", "Everyone came home. I counted you all at the gate, and again at supper. ...Both times I counted one too many. Sit down and let me look at you."]]]; // (1.12.1)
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
  // (2.110.1) a side quest that leads onto the ground of the next gear level waits for that level. Shiny Backs sent a hero of 48, in level 30 gear, into the Dunes (50 to 59): the test Sharpshooter was knocked out seven times in
  // eleven minutes there, and measured, a level 48 hero takes more than twice what one of 52 does. (The main story keeps its two levels: its next step is on ground the hero knows.)
  const tier = q.giver !== 'wren' && !q.path && !q.cls && !q.job && q.level > 12 && q.level < 100 ? tierFor(q.level) : 0;
  return Math.max((q.level || 0) - lead, tier, q.minLevel || 0);
}

// (2.17.0) Lacuna and the Deep are on the climb to 200 (levels200.js): their quests pay EXP as every quest below them
// does. They paid none: Lacuna was all level 200, and the Deep's were written when 100 was the top. A boss's quest pays
// 0.4 of a level's share and any other 0.2 (times CONFIG.QUEST_EXP): about six and a half of Lacuna's twenty-four levels,
// the share the road's quests are of the first hundred (pace.test.mjs: 28 in 100).
// (2.77.2) And so do the last of the road's own (Let Her Rest to Unwish) and Caelum's four: written when 100 was the top, and still
// paying nothing with a hundred levels above them, the biggest fights of the first story moved nobody's bar.
// (2.77.2) A quest done once gives gear worth putting on at its level: Rare at least on the first roads, Epic from 30, Mythic from 60, Ancient
// from 90. Some of the road's errands at 87 still gave the Epic that the same person gave at 46.
for (const q of Object.values(QUESTS)) {
  const r = q.reward, L = q.level || 1;
  if (r && r.item != null && L >= 10 && !q.repeat && !q.daily && !q.weekly && !q.perTier) r.item = Math.max(r.item, L >= 90 ? 5 : L >= 60 ? 4 : L >= 30 ? 3 : 2);
}
const AT_THE_TOP = ['unmade', 'w', 'sand', 'survey', 'court', 'starwell', 'breath', 'unwish', 'sky1', 'sky2', 'sky3', 'sky4'];
for (const [id, q] of Object.entries(QUESTS)) {
  if (!q.reward || q.reward.exp) continue;
  if (AT_THE_TOP.includes(id)) { q.reward.exp = q.goal && q.goal.boss && !q.repeat ? 0.4 : 0.2; continue; }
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
    ['or_w1', "You were on the watch, and you were on time. You're the only one this year I haven't had to chase.\n\nWhat can I do for you?"],
    ['or_m1', "Would you stand back from the desk, please? ...Thank you. Nothing has caught fire this week. I have made a note of it.\n\nWhat can I do for you?"],
  ]);
  knew('bram', [['or_w2', "Is my fence still standing? Good. If anything's bent, leave it on the block and I'll see to it.\n\nWhat do you need?"]]);
  knew('gw_hobb', [['or_a2', "Sit down, you're frightening the fish. I've had a full pot all week, thanks to you.\n\nWhat is it?"]]);
  knew('th_wenna', [['or_a4', "There you are! The bees have been calm ever since you went up that oak.\n\nWhat can I do for you?"]]);
  knew('pip', [
    ['or_a1', "Did you bring all the arrows back? I'm still counting them. I'm always counting."],
    ['or_r4', "I haven't told anybody about the gap. I said I wouldn't, and I haven't."],
  ]);
  knew('odile', [
    ['or_r1', "If it's that kind of errand, pull the shutter. If it isn't, sit down and let me look at you."],
    ['or_m3', "You've still got both eyebrows, so the lessons must be going well. Sit down."],
  ]);
  // Bastian, years on, in the keep: he stood the gate with the Warrior on their first morning
  knew('bastian', [['or_w1', '"You. I was stood on the gate your first dusk on the roll, and I told Ines you\'d do. Twenty years I stood there and nobody came through. Now look where the pair of us have ended up."']]);
}
