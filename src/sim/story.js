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
import { SETTLERS } from './wishkeep.js';
import { JOBS, TRIAL } from './jobs.js'; // (1.24)

export const NPCS = {
  wren: {
    name: 'Elder Wren', role: 'Elder of Haven', at: [-3.4, -2.0],
    look: { robe: 0x6a5a7a, trim: 0xd8cfc0, hair: 0xe8e4dc, scale: 0.95 },
    greet: 'Come in, sit down. You\'ve got your mother\'s way of standing in a doorway, you know. ...Never mind me. What do you need?',
    idle: 'Go on, go and see what\'s out there. I\'ll be right here. I always am.',
    after: 'The husks on the road lay down in the night, all of them, the way people lie down when they are finally tired. I carried you down that mountain. I would do it again.',
  },
  bram: {
    name: 'Bram', role: 'Smith', at: [6.4, -2.8],
    look: { robe: 0x5a3a2a, trim: 0x2a2a30, hair: 0x3a2a20, scale: 1.1 },
    greet: 'Forge is hot. If it came down off the mountain, I can use it. If it came out of the Keep, don\'t tell me who it belonged to.',
    idle: 'Nothing I need right now. Come back when you\'ve got a few more levels on you.',
    after: 'Forge went cold this morning for the first time in nineteen years. I just stood there and let it. Then I lit it again. Some things you keep.',
  },
  odile: {
    name: 'Sister Odile', role: 'Herbalist', at: [-6.4, 1.8],
    look: { robe: 0x3a6a5a, trim: 0xe8e4dc, hair: 0x8a5a3a, scale: 1 },
    greet: 'I was a physician\'s apprentice once, up the mountain. Then I left. I still haven\'t decided if that was the right call.',
    idle: 'I\'ve got what I need for now. Thank you for asking, though. Not many people do.',
    after: 'Things rot now. The herbs I picked yesterday are wilting. I have never been so glad to see something die. He would have laughed. Tobin, I mean.',
    garden: 'It\'s quieter out here than you\'d think. He\'s nearly done. I\'ll tell him you came by.',
  },
  pip: {
    name: 'Pip', role: 'Orphan of the Greenwood road', at: [4.0, 3.2], // (1.32) a step further from the Waygate's post (was 3.2, 3.6: a hero walking between them was wedged)
    look: { robe: 0xb0522e, trim: 0xd8b060, hair: 0x5a3a20, scale: 0.68 },
    greet: 'Are you going out the gate? You always come back. Nobody else always comes back.',
    idle: 'I\'m all right. I\'m watching the gate. Somebody has to.',
    after: "He came in. Da came in, and sat by the fire, and he knew me. Then he went to sleep. Wren says that's all right now. I think it is.",
    rest: "I wear the scarf every day. Wren says it's too big for me. I'll grow into it.",
    walk: 'I walked next to Da today, all the way to the bridge. He didn\'t know who I was. But he slowed down a bit. I think he slowed down for me.',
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
    greet: "Sister Odile's out in the garden now, with Brother Tobin. She left me her notes, her stall, and a lot of opinions about thyme.\n\nWhat can I get you?",
    idle: "Sister Odile's notes say you're not to buy anything you don't need. I'm ignoring that part.",
  },
  // Pip's father (0.45): after the Unwish he comes home, once. onlyAfter: only in Haven then, until spoken to.
  tomas: {
    name: 'Tomas', role: "Pip's father, home", at: [4.6, 4.9], onlyAfter: true,
    look: { robe: 0x4a5a3a, trim: 0x8a7a5a, hair: 0x3a2a1a, scale: 1.02 },
    greet: 'Nineteen years I walked past this door at dusk. I could never remember why I shouldn\'t come in. Tonight I remembered that I could.\n\nWhere\'s my boy? No, don\'t tell me. I can hear him. I\'ll just sit with him a while.',
    idle: 'I\'ll just sit with him a while.',
  },
};
// Chapter 2 (1.7, docs/design/chapter-2-topdown.md): Lacuna's people, in Sunmere (map). showAfter / hideAfter:
// here only once that quest is done / gone once it is ready or done (world.js npcHere).
Object.assign(NPCS, {
  rowan: {
    name: 'Rowan', role: 'Leader of the Iron Hounds', map: 'sunmere', at: [-4.2, -2.6],
    look: { robe: 0x4a4e58, trim: 0xa02a2a, hair: 0x3a2a20, scale: 1.05 },
    greet: 'You\'re awake. Good. Stay behind me, and tell Ilse if anything hurts.',
    idle: 'Nothing on the board for you today. Go and get some strength back. Don\'t wander too far.',
    greetBy: [['l_sprout', "Morning. Have you eaten? No? Ilse's going to have something to say about that. What do you need?"], ['l_asking', "Drills at dawn in the Guild yard, same as yesterday. And nobody goes to the glade alone. What do you need?"], ['l_vesper', "I keep thinking about those rows of them behind the tear. ...Never mind. Sit down a minute, then go and do something useful. Ilse's orders, not mine."], ['l_letter', "The Ninth Hand. The whole pack of us. Ilse laughed until she had to sit down. What do you need, partner?"]],
  },
  ilse: {
    name: 'Ilse', role: "The Hounds' healer", map: 'sunmere', at: [-6.6, 0.2],
    look: { robe: 0xe8e2d4, trim: 0xa02a2a, hair: 0xc8a060, scale: 0.98 },
    greet: 'Sit still a moment. Let me look at you.\n\nWhere did you come from? No, don\'t strain for it. It\'ll come back or it won\'t. Either way, you\'re here now.',
    idle: 'Drink some water. Then go and do whatever you were about to do.',
    greetBy: [['l_telling', "Sit down a moment. Let me have a look at you.\n\n...You're still healing slower than you should. Your grip's better than last month, though. Whatever you lost, it's coming back. And Juni says you eat like a wolf. Good."], ['l_vesper', "Sit down. You're bleeding and you haven't even noticed.\n\n...I saw what was behind that tear. So did you. We'll talk about it when your hands stop shaking. Mine too."]],
  },
  juni: {
    name: 'Juni', role: "The Hounds' scout", map: 'sunmere', at: [-2.0, 2.8],
    look: { robe: 0x4f7a3a, trim: 0xa02a2a, hair: 0x2a1c14, scale: 0.97 },
    greet: 'Hi! You look like a strong breeze could knock you over. I mean that nicely. Are you hungry? I\'ve got a biscuit. It\'s a bit squashed.',
    idle: 'If you see anything on the roads that shouldn\'t be there, tell me first. Before Rowan. He worries.',
    greetBy: [['l_sprout', "Hey! Race you to the gate. No? Coward.\n\nWhat's up?"], ['l_telling', "A three! You got a THREE. Want to know what I got? Five. Don't tell Linnet.\n\nWhat's up?"], ['l_vesper', "Hey. I'm fine. Really. I just keep seeing that eye when I close mine. Race you to the gate later? Not now. Later."], ['l_east', "There's a ring of ash around the whole town. I hate this. I hate that I'm good at finding it. What's up?"]],
  },
  sorrel: {
    name: 'Sorrel', role: "The Hounds' mage", map: 'sunmere', at: [-7.2, -4.0],
    look: { robe: 0x2f5a3a, trim: 0xd8c07a, hair: 0x6a6a6a, scale: 1.08 },
    greet: 'The tear in the glade hasn\'t closed. A tear in the air should heal like a cut. That one has decided not to.\n\nCome and tell me if it changes.',
    idle: 'Hm? No, nothing for you right now. I\'m thinking. You can stay if you think quietly.',
    greetBy: [['l_lesson', "You felt the tear. I've written four pages about it and I don't understand any of them. Come back if you feel anything else."], ['l_vesper', "They stood in rows. Raiders don't stand in rows. Soldiers do. And they waited for Vesper to open the door, which means they can't open it themselves. Yet. I've written that word down and underlined it twice."]],
  },
  corve: {
    name: 'Magistra Corve', role: 'Reader of the Telling Glass', map: 'sunmere', at: [5.4, -2.6],
    look: { robe: 0x2a3f7a, trim: 0xd8c07a, hair: 0x3a2a2a, scale: 1 },
    greet: 'The Telling Glass reads what you are. The board finds out what you can actually do. In my experience, the board\'s more honest.',
    idle: 'No contracts for you at the moment. The board will tell you when there are.',
    greetBy: [['l_telling', "Ah, my three with no colour. Two men from the Crown came by asking why the Guild has ordered a new glass. I told them the old one cracked in the frost. One of them wrote that down. The other one looked at the floor where you stood for a long time."], ['l_east', "Rank E, earned by deeds. You're the first one ever. I hear it's caused some arguments in the capital. Good."]],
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
    greet: 'Is it gone? The big stone one? It looked at me. I\'m not going back out there while it\'s looking.',
    idle: 'You\'ll walk me back? The whole way? ...Okay.',
  },
  elsie: {
    name: 'Elsie Crane', role: 'missing from the watch roll', where: 'brightwater', hide: [26, 7], find: true,
    look: { robe: 0x5a7a9a, trim: 0xd8c8a0, hair: 0x6a4a2a, scale: 0.62 },
    greet: 'The water went grey, so I followed it to see where the grey was coming from. Then I didn\'t know where I was anymore.\n\nAre you from the town? You look tired too.',
    idle: 'Is it far? My leg gets tired.',
  },
  hesta: {
    name: 'Hesta', role: "Ilse's sister, at Brightwater", where: 'brightwater', hide: [30, -9], find: true, findLabel: "Give her Ilse's letter",
    look: { robe: 0x7a6a8a, trim: 0xe8e2d4, hair: 0xc8a060, scale: 0.97 },
    greet: 'A woman is setting a river stone on the little shrine by the lake. She has Ilse\'s hair, and Ilse\'s way of looking you over for wounds.\n\n"You\'re the stranger, aren\'t you? From the Hounds. She\'s written to me about you."',
    idle: 'Take a stone for the shrine if you like. Everyone could use a little luck.',
  },
  benno: {
    name: 'Captain Harrow', role: 'Sunmere watch', map: 'sunmere', at: [8.6, 0.6],
    look: { robe: 0x3a4a6a, trim: 0xb8a060, hair: 0x8a8a8a, scale: 1.02 },
    greet: 'You\'re the Hounds\' stray. I checked, you know. Every watch roll from here to the coast. Nobody\'s reported you missing on any of them.\n\nSorry. That came out wrong. What I mean is, nobody\'s lost you. That\'s different.',
    idle: 'Quiet day. I like quiet days.',
    greetBy: [['l_vesper', "Heard about the glade. The watch is keeping an eye on the Hounds' house now. Quietly. We're good at quiet."]],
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
    greet: "You hold your weapon arm a little high, did you know? It's a good habit. It means you expect to be hit for someone else.\n\nI've taught every kind of fighter there is. The ones who bleed for it, the ones who stand like walls, the ones who are already behind you before you've seen them draw. Which one are you today?",
    choose: "So you're the one Wren keeps talking about. Good. Let me look at you.\n\nThere are three ways a fighter like you can go. Some let the red in and hit harder the more they bleed. Some plant their feet and become the wall everyone else stands behind. Some learn the sword so well it moves before they've decided to. None of them is wrong. Pick the one you'd still choose on a bad day.\n\nOne thing first. Look down the well. Everyone in Haven does, once, before they choose a road: the water shows you who you'd be on it. Most people see themselves, a few years on. I'm told you see someone else on every road. Don't let it frighten you. Whoever looks back from the one you pick is who walks out of this square, and it was you all along.", // (1.31.2) before you have a subclass (A Path of Your Own); (1.33) the well: why a path may change your face
    early: "Not yet. I can see it in how you stand, you're close. Come back when your Wishborne reaches a thousand, and we'll see what you've become.",
    active: "Three ranks over, at least, on the Nightmare board. You'll know it when you're in it. Don't forget to breathe.",
    after: "Stand a little straighter. You've earned it. Then go and find someone who needs you.",
    trials: {
      berserker: {
        offer: "Here's the test, and it's an old one. Go into the Nightmare and ask for a harder fight than you've earned: three ranks over your measure, at least. Win it. Not clean, not pretty, just win.\n\nThe red will want to take the wheel. Let it ride, but you keep the reins.",
        done: "There it is. You came back, and you're still you.\n\nFrom today you're Bloodsworn. The red doesn't take you over any more. You take it.",
      },
      bulwark: {
        offer: "A Dawnwarden doesn't wait to be attacked. Go into the Nightmare and wager three ranks over your measure, at least. Then hold. Hold until it breaks, not you.\n\nI'll be here. I always am.",
        done: "Welcome home, Dawnwarden.\n\nThat's what we're called, those of us who stopped waiting at the gate and started walking it forward. Your Cleave will carry light now. Use it kindly.",
      },
      samurai: {
        offer: "Your sword is quicker than your thinking, and that's how it should be. Go into the Nightmare and wager three ranks over your measure, at least. Win it without a wasted cut.\n\nWhen you stop deciding and simply move, you'll have it.",
        done: "Not one wasted cut. I watched.\n\nYou're a Kensei now. There's no gap left between the thought and the blade. Keep it that way.",
      },
    },
  },
  m_archer: {
    name: 'Kestrel Vane', role: 'Master of the Bow', at: MASTER_AT, masterCls: 'archer',
    look: { robe: 0x7a2418, trim: 0xe0b040, hair: 0x8a8a8a, scale: 1.0 },
    greet: "Don't mind me. I was watching you from the roof. You blink before you loose. Everyone does. The good ones learn when.\n\nSnipers, skirmishers, the ones the forest answers. I've trained all of them, and they all blink.",
    choose: "Wren said you'd come. Show me your draw. ...Mm. Steady. That's the hard part, and you already have it.\n\nA bow can take you three ways. A deadeye who ends a fight from very far away. A storm who never stands still. Or a keeper of the wild, who never fights alone. Take your time. Then take your pick.\n\nAnd look down the well before you do. Old Haven custom: the water shows who you'd be on each road. I saw myself with grey hair, which was fair. They say you'll see three strangers. Pick the one whose eyes you trust. You'll be wearing them by supper.", // (1.31.2) before you have a subclass (A Path of Your Own); (1.33) the well: why a path may change your face
    early: "Patience. That's most of it, anyway. Come back when your Wishborne has reached a thousand.",
    active: "Three ranks over, at least. And when you let go, look up. You'll see what I mean afterwards.",
    after: "Still blinking? Good. Means you're still careful.",
    trials: {
      sharpshooter: {
        offer: "A clean shot at something stronger than you. Go into the Nightmare, wager three ranks over your measure, at least, and bring it down.\n\nDon't rush the draw. The dragon waits for you, not the other way round.",
        done: "There. Did you see it? The light, after your shot? That's the sky saying it heard you.\n\nYou're a Dragoneye now. Every shot you loose is a promise that something will fall.",
      },
      windrunner: {
        offer: "Go into the Nightmare and wager three ranks over your measure, at least, and dance it down. Don't stand still. You'll want to. Don't.",
        done: "Did you feel that? That's the wind following you now, instead of the other way round.\n\nYou're a Galewing. Every sixth arrow, let it go. It'll know what to do.",
      },
      grovekeeper: {
        offer: "The grove answers you. I've seen it. Go into the Nightmare, wager three ranks over your measure, at least, and win it with every friend you can call.\n\nLook after them, and they'll look after you.",
        done: "You never once fought alone in there. That's the whole art.\n\nYou're a Wildwarden now. Wherever you stand, something grows to stand with you.",
      },

    },
  },
  m_rogue: {
    name: 'Sable', role: 'Master of Blades', at: MASTER_AT, masterCls: 'rogue',
    look: { robe: 0x1c1418, trim: 0xb02a3a, hair: 0x2a1a20, scale: 1.0 },
    greet: "You didn't hear me come in. Good. Neither did anyone else.\n\nI teach the quiet ones, the ones who dance with their shadows, and the ones who'd rather shoot first and roll the dice after. You can tell a lot about a person by which.",
    choose: "You walked in quietly. Most people don't. That tells me something.\n\nThere are three roads for someone like you. One goes straight for the throat. One dances in the shadows until nobody can find you. One sails under a black flag and trusts its luck. Choose the one that makes you grin.\n\nHave a look in the well first. It shows people who they'd become. Usually that's a dull trick: the same face, more tired. Yours isn't dull, is it? Three faces, and none of them the one you came in with. Good. I never liked being only one person either.", // (1.31.2) before you have a subclass (A Path of Your Own); (1.33) the well: why a path may change your face
    early: "Soon. Come back when your Wishborne reaches a thousand. I'll be here. You won't see me, but I'll be here.",
    active: "Three ranks over, at least. Patience is a blade too. Use it.",
    after: "Mm. Still here. So are you.",
    trials: {
      assassin: {
        offer: "Your test. Go into the Nightmare and wager three ranks over your measure, at least. Bring it down.\n\nIt will be watching for one blade. Give it two.",
        done: "Two blades, and it never saw the second. That's the whole trick, really.\n\nYou're a Nightreaper now. Don't tell anyone. They'll find out.",
      },
      shadowdancer: {
        offer: "Here's your dance. Go into the Nightmare and wager three ranks over your measure, at least. Win it, and let your shadows have their share.",
        done: "Beautiful. Did you see them, all your shadows, moving with you?\n\nYou're an Eclipse Dancer now. Every kunai you throw will scatter into stars.",
      },
      corsair: {
        offer: "You trust your luck. I'd like to see if it trusts you back. Go into the Nightmare, wager three ranks over your measure, at least, and win.\n\nDon't count on the sixes. Make the most of the threes.",
        done: "You made your own luck. That's the only kind that lasts.\n\nYou're a Dread Captain now. The dice will remember your name.",
      },
    },
  },
  m_mage: {
    name: 'Halvard of the White Pass', role: 'Master of the Arts', at: MASTER_AT, masterCls: 'mage',
    look: { robe: 0x6a8aaa, trim: 0xe8f6ff, hair: 0xe8eef4, scale: 1.08 },
    greet: "Fire, frost, and the lines that run under both. People think they're different arts. They're not. They're different tempers.\n\nSit. Tell me which one you have.",
    choose: "Ah. The one who keeps coming back. Sit, if you like. The cold doesn't bother me any more.\n\nThe arts open three ways from here. Fire, for those who want the fight over. Frost, for those who want it on their terms. And the ley lines under everything, for those who want to understand it. There's no wrong door. Only the one you'll want to walk through every morning.\n\nBefore you choose, look into the well. The water here shows a traveller who they would be on each road; it is the one true thing this village owns. For most it is their own face, older. For you, I think, it will be three people you have never met. Do not ask me why. Choose one, and be them well.", // (1.31.2) before you have a subclass (A Path of Your Own); (1.33) the well: why a path may change your face
    early: "Not yet. Come back when your Wishborne reaches a thousand. The cold is patient, and so am I.",
    active: "Three ranks over, at least. Don't hurry. Whatever burns, freezes or breaks, it will wait for you.",
    after: "Good. Now go and practise. Mastery is just the start of the long part.",
    trials: {
      pyromancer: {
        offer: "Your trial. Into the Nightmare, wager three ranks over your measure, at least, and burn it down. Slowly, mind. The best fires take their time.",
        done: "You didn't put it out, you let it grow. Well done.\n\nYou're a Cinder Sage now. When something burns as hot as it can, it'll share.",
      },
      frostbinder: {
        offer: "Your test. Go into the Nightmare and wager three ranks over your measure, at least. Win it. Don't hurry. The cold is on your side.",
        done: "There. You felt it break, and you waited, and it broke again.\n\nYou're a Rimewarden now. Winter is patient. So are you.",
      },
      leymage: {
        offer: "Go into the Nightmare and wager three ranks over your measure, at least. Choose where you stand before the fight chooses for you, and stay there.\n\nThe lines will hold you up. Trust them.",
        done: "You stood your ground, and the ground answered.\n\nYou're a Ley Sovereign now. Wherever you plant your feet, the lines will come to meet you.",
      },
    },
  },
});

// (0.80) The Wishkeep's settlers (sim/wishkeep.js) talk like anyone else; they are not in Haven (no `at`).
for (const id in SETTLERS) NPCS[id] = { name: SETTLERS[id].name, role: SETTLERS[id].role, look: SETTLERS[id].look, greet: SETTLERS[id].greet, idle: SETTLERS[id].greet, keep: true };


/**
 * Things you can read. Two per map; `spot` says where the map builder puts it:
 * 'in' = just inside the entrance, 'out' = by the far side, or [x, z] in Haven.
 */
export const SIGNS = {
  haven1: { map: "town", spot: [9.4,2.7], title: "Haven's notice board", text: "WELCOME TO HAVEN. Everyone who comes down the mountain is safe here.\n\nDo not go back up for the people you left behind. They will not know you any more.\n\n— Elder Wren\n\nWren's writing. She's never once told me what's up there.", after: "WELCOME TO HAVEN. You may go back up for the people you left behind now.\n\nGo gently. Lay them to rest.\n\n— Elder Wren\n\nThe old warning's gone. She took it down herself.", id: "haven1" },
  haven3: { map: "town", spot: [-9.6,3.6], title: "A marker on the hill road", text: "TO THE ECHO STONES.\n\nUnderneath, in careful writing: \"The stones remember every fight. Bring a shard to wake them. And don't go in hoping to find someone you lost.\"\n\n— O.\n\nO. Sister Odile? She always talks about the stones as if they're listening.", id: "haven3" },
  haven2: { map: "town", spot: [2,-5.9], title: "The well stone", text: "Nineteen names are carved round the rim of the well: the people who died in the first hard winter, before the star fell.\n\nNineteen names. Then nothing after. Wait... has nobody here died since?", id: "haven2" },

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
    keys: 'Every key accounted for. Every one.',
    bargate: 'The gate stays shut. Those are my orders.',
    count: '...ninety-eight. Ninety-nine. Start again.',
    muster: 'To me! Hold the line, lads! Hold the line!',
    slam: 'Nothing comes down this mountain.',
    low: 'What was on the other side of the gate? I knew a moment ago.',
    death: 'Is it... over, then? Tell the Queen I held the gate.',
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
    fanfare: 'Ring the bells! Ring every one!',
    decree: 'By order of the Queen!',
    present: 'Come, come! The whole city is waiting to see you!',
    low: 'The ceremony can\'t end! It isn\'t finished!',
    death: 'And the child... shall be named...',
  },
  asker: {
    halo: 'Is this what you wanted?',
    granted: 'Granted. Granted. Granted.',
    crosslight: 'Ask. I am listening.',
    starfall: 'Every wish falls somewhere.',
    low: 'You could still ask me to stop.',
    death: 'Then want nothing. I\'ll wait.',
    unasked: 'You didn\'t ask for that. I took it anyway.',
    everywish: 'Every wish at once. Do you see how many there are?',
    answer: 'I\'m only the first of six. Did you think I was alone?',
  },
  // Act III (0.54): the other five Primordials. None of them is angry. That is the frightening part.
  cinder: {
    fever: 'That fever was my breathing. I\'m sorry it went on so long.',
    ashfall: 'Everything ends. I only come to help it along.',
    banked: 'I was held back for nineteen years. I\'m very hungry.',
    lastbreath: 'Breathe out. All the way.',
    kindle: 'They were mine before they were ever hers.',
    low: 'You\'ve ended before. I can smell it on you.',
    death: 'Then carry me. Someone has to.',
  },
  undertow: {
    tide: 'There was a city here. Do you remember it? Neither do I.',
    lowwater: 'The low water. Everything they ever wanted drained down into it.',
    drown: 'Let go of your name. It\'s heavy.',
    forget: 'What was that? Never mind.',
    nameless: 'They had names once. I keep them now.',
    low: 'You\'re still holding on to yours.',
    death: 'Keep it, then. Someone should remember.',
  },
  rootmother: {
    roots: 'Everything grows. Even this.',
    thicket: 'Rot is only growing in the other direction.',
    bloom: 'Your physician understood me. He grew into me.',
    embrace: 'Hold still. You\'re not finished.',
    grow: 'Up. Up again. Always up again.',
    low: 'You\'ve grown. A little more every life.',
    death: 'Go on, then. Grow somewhere else.',
  },
  choir: {
    chorus: 'We sing everyone the mountain lost.',
    refrain: 'Can you hear your father? He\'s in the third row.',
    requiem: 'Every life you let go of, we kept.',
    recall: 'Remember them. All of them. At once.',
    echoes: 'You\'ve been so many people.',
    low: 'Sing with us. You know the words.',
    death: 'We\'ll keep singing. Listen for us.',
  },
  // Caelum (0.64)
  ianitor: { turnkey: 'Coming in, or going out?', shut: 'Closed.', doors: 'Every door is open. Choose.', keepers: 'Let them in.', low: 'You came the wrong way. Everyone does.', death: 'Go on, then. Through.' },
  arbiter: { verdict: 'Answered.', sentence: 'So be it.', scales: 'Weighed.', chorus: 'Witness.', low: 'You\'re asking a question. I\'ll answer it.', death: 'No further questions.' },
  desiderium: { grasp: 'Mine.', reach: 'More.', covet: 'All of it.', hunger: 'Give.', wanting: 'Want with me.', low: 'You want things too. I can feel it.', death: 'Still... wanting...' },
  fiat: { letitbe: 'Let it be done.', decree: 'Granted.', amen: 'So be it.', granted: 'Everything you asked for.', answered: 'Rise.', low: 'I\'ve never said no. Don\'t make me learn how.', death: 'No. ...No. So that\'s what it is.' },
  stillness: {
    hush: 'Hush.',
    quiet: 'You don\'t have to want anything here.',
    nothing: 'This is what is left when everything has been asked for.',
    enough: 'Is that enough?',
    stillmore: 'Be still.',
    low: 'The star asked what you wanted. I\'m asking what you don\'t. You are so tired. I can see it.',
    death: 'Enough. Yes. Then carry it. It weighs almost nothing. That is the worst part.',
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
  { after: 'sky1', title: 'The Granted', text: 'Long ago a few people drank from what grew under the mountain, and rose above it: the Granted. A queen they could not move was in their way, so they fed her court\'s greed until it reached your cradle. They live in Caelum, above the sky.' },
  { after: 'sky4', title: 'No', text: 'You climbed to the top of the sky and told the Granted no. On the Verge, past the keep, a crack in the air began to widen.' },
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
  { after: "l4_letgo", title: "Letting go", text: "Maelis, held at the edge, began a warning she never finished: behind the wall is not a god but a question. Something pushed through, and the woman in white and gold opened light for you to fight it by. Afterwards she looked at you, and said your name. You told her she could let go. When the light came back she was gone, and nobody saw where. Maelis's footprints lead to where she stood, and stop. The door has closed. In the archive, a page has appeared that Thessaly will not read aloud. That is where the story stands." }, // (Act IV)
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
    ['', '"You could have had it," it says. "No more mornings in Haven. Nobody would have blamed you. I would have seen to that. Nobody would have remembered to."'],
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
    ['ilse', 'Let me see you. ...Not a scratch on you, and you can barely lift your arms. As if something took your strength and left the rest.'],
    ['sorrel', 'Look at the air behind them. Torn. As if someone put a hand through it.'],
    ['juni', 'Are they going to be all right?'],
    ['rowan', 'They will be. We get them to Sunmere, and we get them back on their feet. Then we find out who they are.'],
  ],
  'l_vesper:start': [
    ['', 'A year goes by. Most mornings the Hounds find you at the Guild yard: Rowan\'s drills, Ilse\'s salves, Juni\'s maps. There\'s a notch on the training post that Juni moves up every month, as your strength comes back a little at a time.'],
    ['ilse', 'Still not all of you, is it? Whatever you were before. I\'ve stopped worrying about it. Mostly.'],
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
    ['ilse', 'Let me see you. ...You\'re shaking. That\'s allowed.'],
  ],
  'l_flowers:ready': [
    ['', 'Juni crouches at the end of the scorch line and counts the bootprints under her breath.'],
    ['juni', 'Six steps. They came out six steps, and then they went back. Like they were testing the floor.'],
    ['', 'She is quiet for a while. The tear hums, very faintly.'],
    ['juni', 'Okay. I\'m telling Thessaly. Then I\'m going home and sitting next to Ilse and not talking about it.'],
  ],
  'l_lost:ready': [
    ['', 'All the way back to Sunmere, a small hand stays wrapped round two of your fingers, and does not let go.'],
  ],
  'l_hesta:start': [
    ['', 'Ilse dictates slowly. Half of it is about the glade and what was behind the tear, and half of it is about a goat the two of them quarrelled over twelve years ago. You write all of it down.'],
    ['ilse', '...Don\'t read it back. She\'ll know which parts I meant.'],
  ],
  'l_hesta:ready': [
    ['', 'She reads the letter twice. The second time she laughs, at the goat part probably, and then she goes quiet.'],
    ['hesta', 'An army. And she wants me behind walls. ...All right. I\'ll close up the house this week.'],
    ['hesta', 'Here. Give her this. She left it with me years ago: every stitch she ever learned is on it somewhere. Tell her I want it back when all this is over.'],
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
  boss: { intro: "Halt. Name and business. ...It doesn't matter. No one passes.", half: 'I had the count. I had it a moment ago.' },
  herald: { intro: "Oh, splendid, a guest! You're just in time for the naming!", half: "Louder! They can't hear the bells at the back!" },
  asker: { intro: 'You came a long way to ask. Go on.', half: "That wasn't a wish. Try again." },
  boss2: { intro: 'A patient. Sit. Tell me where it hurts.', half: 'The dose was right. The dose is always right.' },
  boss3: { intro: "Shh. You'll wake the baby." },
  cinder: { intro: "Don't be frightened. I'm only the end of the fever.", half: "Warm, isn't it? It gets warmer." },
  undertow: { intro: 'Mind the water. It takes names first.', half: 'What were you called, before?' },
  rootmother: { intro: 'Come closer. There is room in the roots for you.', half: "Cut me. I'll grow back kinder." },
  choir: { intro: 'A new voice. We have a place for you in the third row.', half: "You're flat. Everyone is, at first." },
  stillness: { intro: "Sit down, child. You have died more times than anyone alive. I am the only one down here who will not ask you to get up again.", half: "The others offered you things to want. I am offering you the end of wanting. Why is mine the one you fight?" }, // (1.49) why saying no was hard
  unblinking: { intro: 'Seen. All of you. Already.', half: "Hide. I'll watch.", low: "You're hard to look at. I'll keep looking.", death: 'Dark. ...So that is dark.' },
  ianitor: { intro: 'A knock. No one knocks any more.', half: 'Hold the door. No. Not you.' },
  arbiter: { intro: 'State your question.', half: 'Objection noted. Overruled.' },
  desiderium: { intro: 'Oh. I want that.', half: 'Give it. Give it here.' },
  fiat: { intro: 'Speak it, and it is done.', half: 'You keep asking for the same thing. For me to fall.' },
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
  ['Music', "By Scott Buckley, released under CC-BY 4.0 (www.scottbuckley.com.au): 'Chronicle', 'Echoes Of Home', 'World of Magic', 'Into The Wilds', 'Katabasis I', 'Shadows and Dust', 'Path Through The Mountains', 'Song Of The Forge', 'Memories Of Stone', 'First Snow', 'Beyond These Walls', 'Signal to Noise', 'Clear Skies', 'Adrift Among Infinite Stars', 'Hymn to the Dawn', 'At The End Of All Things', 'A Dragon's Lullaby', 'Decoherence', 'Sanctuary', 'Fate and Fortune', 'Monomyth - The Fury', 'Eyes In The Void', 'The Summoning', 'Victor Lux', 'Rites of Passage', 'Soldier of Fortune'. Instruments for the older tunes: the Fluid R3 soundfont by Frank Wen (CC BY 3.0)"], // (1.36.1) the opening page's; (1.37) every map's and every boss's (music/recorded.js)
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
//           { sign: id } / { signs: [ids] }   read that sign / all of those signs
//           { wave: n }                       clear wave n in the Echo Ring (the arena)
//   reward  exp:   fraction of the level's EXP bar
//           gold, scrap: base amounts, scaled up by the quest's level
//           item:  minimum rarity of a piece of gear (0 common .. 6 immortal), slot optional
//           keys, tickets, skill (skill points)
//   repeat  can be taken again after it is handed in
// (1.8) The crossing takes most of the hero's strength: in Lacuna it comes back a little with each step of the
// story (the last done of these, newest first), and all of it at once when Ilse falls (world.js lacunaMight).
// Back through the crack, in Votum, it is all still there.
export const LACUNA_MIGHT_BASE = 0.12;
export const LACUNA_MIGHT = [['l_telling', 0.45], ['l_lesson', 0.4], ['l_run', 0.35], ['l_herbs', 0.3], ['l_asking', 0.25], ['l_sprout', 0.22], ['l_wake', 0.18]];

export const QUESTS = {
  // --- Elder Wren: the main story ---------------------------------------------
  road: {
    giver: 'wren', level: 1, name: 'The Road Out', goal: { reach: 'greenwood' },
    offer: 'Every year you ask me where you came from, and every year I say "the mountain" and find something to do with my hands. So. Walk the Greenwood road first. See what\'s out there. Then ask me again.',
    done: 'You saw them, then. They were farmers once. Carters. Somebody\'s da. Don\'t hate them. They don\'t know what they\'re doing.',
    reward: { exp: 0.6, gold: 40, item: 1, slot: 'boots' },
  },
  husks: {
    giver: 'wren', level: 2, after: 'road', name: 'They Get Back Up', goal: { kill: 12, enemy: 'grunt' },
    offer: 'Put down twelve of the Husks. Then stay a moment and watch what happens afterwards. I need you to understand what we\'re living next to.',
    done: 'They got up again, didn\'t they? Nothing on that mountain can die. It sounds like a blessing, until you\'ve watched it for nineteen years.',
    reward: { exp: 0.8, gold: 60, item: 1 },
  },
  stones: {
    giver: 'wren', level: 5, after: 'husks', name: "Other People's Words", goal: { read: 4 },
    offer: "I'm a coward about this story. Other people wrote bits of it down while it was happening, and you'll find their words along the road: the little glimmers of light on milestones, notes and things nailed to trees. Read four of them, and spare me the telling.",
    done: 'So now you know. There was a queen, and a sick child, and a star. The queen\'s name was Maren. This was Votum, and she kept the last bright corner of it going. I was her nurse. That\'s as much as I can manage today.',
    reward: { exp: 0.7, gold: 80, tickets: 1 },
  },
  path: {
    // (1.31.2) the subclass, as a step of the story: Wren sends you to your class's instructor by the well
    giver: 'wren', level: 20, minLevel: 20, after: 'stones', name: 'A Path of Your Own', goal: { spec: 1 },
    offer: "You've stopped coming home with your knuckles skinned. I noticed. You fight like someone who's worked out what they're good at.\n\nThere's someone by the well who came a long way to see you. They teach the way you fight, and they say every fighter comes to a fork in the road sooner or later. Go and hear them out. Pick the way that feels like yours, not the one you think you ought to.",
    done: "So that's who you're going to be. It suits you. I don't know why that makes me want to cry a little.\n\nGo on. Show me what it can do.",
    reward: { exp: 0.6, gold: 150, item: 2 },
  },
  gate: {
    giver: 'wren', level: 30, after: 'path', name: 'The Locked Gate', goal: { reach: 'keep' },
    offer: 'The Keep\'s gate has been barred for nineteen years. The man who barred it did it to protect us down here. Go and see what it cost him.',
    done: 'Aldric. He was the best of them. He shut that gate so nothing unmade could reach the low road, and he\'s stood behind it ever since, long after he forgot why.',
    reward: { exp: 0.5, gold: 120, item: 2 },
  },
  warden: {
    giver: 'wren', level: 40, after: 'gate', name: 'Captain Aldric', goal: { kill: 1, boss: 'boss' },
    offer: 'You can\'t reason with him. I tried, years ago. If you want to go higher, you\'ll have to go through him. Be quick about it. He was kind to me once.',
    done: 'He\'ll be back on his feet by now. But for a moment, he got to stop. Thank you for that.',
    reward: { exp: 1.2, gold: 400, item: 4, keys: 1, skill: 2 },
  },
  pass: {
    giver: 'wren', level: 42, after: 'warden', name: 'Past the Gate', goal: { reach: 'frost' },
    offer: "Above the Keep is the frozen pass the Queen climbed with her child in her arms. I walked behind her, until I couldn't any more. There's a cairn where I stopped. Find it.",
    done: "I should have carried you. Carried the child, I mean. She wouldn't let go. She hadn't let go in three days.\n\n...You heard that. Never mind. Not yet.",
    reward: { exp: 0.5, gold: 160, item: 3 },
  },
  gardener: {
    giver: 'wren', level: 70, after: 'pass', name: 'The Gardener', goal: { kill: 1, boss: 'boss2' },
    offer: 'Brother Tobin was the gentlest man in Asterfell. He spent his last years looking for a way to let people die. Sister Odile won\'t talk about what he turned into. Give him the ending he wanted, even if it doesn\'t last.',
    done: 'He wanted so badly to fix it. They all did. Not one of them was wicked, child. Remember that when you reach the top.',
    reward: { exp: 1.2, gold: 700, item: 5, keys: 2, skill: 2 },
  },
  stair: {
    giver: 'wren', level: 90, after: 'gardener', name: 'The Last Stair', goal: { reach: 'sanctum' },
    offer: 'There\'s a cradle at the top of the stair. I want you to read the name on it before you hear it from me.',
    done: 'Yes. It\'s yours. You were dying, and no physician could say why, so she climbed to the star and asked it never to let anything she loved be taken from her. You were the first thing it saved.\n\nHaven\'t you ever wondered why you always wake up here?',
    reward: { exp: 0.5, gold: 300, item: 4 },
  },
  unmade: {
    giver: 'wren', level: 100, after: 'stair', name: 'Let Her Rest', goal: { kill: 1, boss: 'boss3' },
    offer: 'The thing in the Sanctum is your mother.\n\nThe star poured everything it had into you, and you were too small and too sick to hold it. It came out of you all at once and rolled down the mountain like light, and it should have killed everyone. But she\'d wished that nothing she loved would be taken, and she loved a whole kingdom. So nobody was taken. They stayed. Like this.\n\nPut her down, child. There\'s no one else I can ask.',
    done: 'She\'ll rise again. The wish holds as long as there\'s something left that she loves, and she\'ll never stop loving you, and you can\'t die.\n\nSo there\'s no ending. There\'s only the kindness of letting her sleep, two minutes at a time.\n\nI\'m sorry. I should have told you when you were small.',
    reward: { exp: 0, gold: 2000, item: 6, keys: 3, skill: 3 },
  },
  // (0.58) Once on each world tier, every life: the higher the tier, the more she has kept for you.
  again: {
    giver: 'wren', level: 100, after: 'unmade', repeat: true, perTier: true, name: 'Come Home', goal: { kill: 1, boss: 'boss3' },
    offer: "She asks every knight who reaches her whether the child is safe. Go up and let her see that you are. Then let her sleep.\n\nOn a harder World Tier she has more to give you: she keeps whatever the knights before you left behind.",
    done: 'Two minutes of quiet on the mountain. That\'s not nothing. It\'s all any of us have managed in nineteen years. Take these. They were left for whoever came home.',
    reward: { exp: 0, gold: 900, item: 4, keys: 2 },
    tiers: {
      1: { exp: 0, gold: 900, item: 4, keys: 2, tickets: 1, fragments: 20, dust: 6 },
      2: { exp: 0, gold: 1300, item: 4, keys: 3, tickets: 2, fragments: 30, dust: 9 },
      3: { exp: 0, gold: 1800, item: 5, keys: 4, tickets: 2, fragments: 45, dust: 12 },
      4: { exp: 0, gold: 2400, item: 5, keys: 5, tickets: 3, fragments: 60, dust: 16 },
      5: { exp: 0, gold: 3000, item: 5, keys: 6, tickets: 4, fragments: 80, dust: 20 },
    },
  },

  // --- Act II: The Asker (0.39; see docs/design/act-ii.md) ----------------------
  w: {
    giver: 'wren', level: 100, after: 'unmade', name: 'W.', goal: { sign: 'frost3' },
    offer: "I told you there was no ending. That was a lie, and I've been telling it for nineteen years.\n\nThere's a letter buried under the cairn on the frozen pass, where I stopped following her. I put it there the night I carried you down. Go and read it. Then come back and be angry with me.",
    done: 'I didn\'t burn it. I couldn\'t even do that. I buried it, and I raised you, and I told myself there was no ending, because the ending was you.\n\nThe Waygate will find the city now that you know it\'s there. I won\'t stop you. I never could stop any of you.',
    reward: { exp: 0, gold: 1500, item: 5, keys: 2, tickets: 2 },
  },
  sand: {
    giver: 'wren', level: 100, after: 'w', name: 'Under the Sand', goal: { reach: 'asterfell' },
    offer: "Asterfell isn't gone. It's under the Dunes, held up by the glass the star made, and everyone who was in it is still in it. Once you're on World Tier II, the Waygate can take you there.\n\nGo carefully. They're celebrating.",
    done: 'Banners. Of course there are banners. It was your naming day, child. The whole city came out for it, and then the star came down, and the day never ended.',
    reward: { exp: 0, gold: 1200, item: 5, tickets: 2 },
  },
  survey: {
    giver: 'odile', level: 100, after: 'sand', name: "Tobin's Survey", goal: { signs: ['aster2', 'aster3', 'aster4', 'aster5'], what: "of Tobin's survey stones" },
    offer: 'Wren told me what was under the cairn. So he found it after all.\n\nTobin surveyed everything. He\'d have surveyed the end of the world if you\'d let him. Find his four stones in Asterfell. I need to know what he knew.',
    done: 'He knew. All those years in the garden, he knew, and he kept looking for another way so that no one would ever have to ask it of you.\n\nThe court\'s at the heart of the city. Whatever\'s keeping that day from ending, it starts there.',
    reward: { exp: 0, gold: 1400, item: 5, keys: 2 },
  },

  court: {
    giver: 'wren', level: 100, after: 'survey', name: 'The Frozen Court', goal: { kill: 1, boss: 'herald' },
    offer: 'Odile says the court is still holding your naming day. The Herald\'s still reading the proclamation. Nineteen years, and he\'s never got to the end of it.\n\nLet him finish, child. Then whatever\'s under the court will have to answer to you.',
    done: 'He finished it? Then you\'ve been named, nineteen years late, and the whole city heard it.\n\nUnder the court is the well where the star came down. It\'ll speak to you. Whatever it offers, remember Tobin\'s last stone: ask it to keep nothing for you, and it lets go.',
    reward: { exp: 0, gold: 2400, item: 6, keys: 3, tickets: 3 },
  },
  starwell: {
    giver: 'wren', level: 100, after: 'court', name: 'The Starwell', goal: { kill: 1, boss: 'asker' },
    offer: 'Go down to the well. It\'ll ask you what you want. It asked her, too, and she answered with her whole heart.\n\nAnswer it with nothing, if you can. The Waygate knows the way now.',
    done: 'You came back. Did it offer you everything? It offered her everything too.\n\nThere\'s one more thing to do down there, and I can\'t ask it of you yet. Rest first. Come home for a little while.',
    reward: { exp: 0, gold: 3000, item: 6, keys: 4, tickets: 4 },
  },

  // --- Act III: the Primordials (0.54; the Act III design doc) -------------------------------------
  // Opened once you have seen the Unwish ending and been reborn at least once; each quest done opens the
  // next Depth, and stays done through every rebirth after (the rebirth record keeps it).
  deep1: {
    giver: 'wren', level: 100, act3: true, name: 'The Low Water', goal: { sign: 'sealed' }, deep: 6,
    offer: "You've come back again. A new life, the same eyes. Every time you start over, I think: this time the mountain will leave you alone.\n\nIt won't. Something under the Starwell is breathing. Tobin wrote about it once, then sealed the page so the Queen would never read it. It's buried under the court steps in Asterfell.\n\nFind it and read it. Then decide whether to go down.",
    done: "So it was never a fever. It was the court, wanting, and someone feeding that wanting, and something under the mountain growing fat on all of it. And the star was never the only one.\n\nThere's a crack under the Starwell now, where the star struck. The Waygate will take you down into it: the Deep. Be careful, child. Down there, the only thing that protects you is Ember, and Ember is what you've let go of: every life you've given up to start again.",
    reward: { exp: 0, gold: 6000, keys: 4, tickets: 4 },
  },
  deep2: {
    giver: 'wren', level: 100, act3: true, after: 'deep1', name: 'What Ends', goal: { kill: 1, boss: 'cinder' }, deep: 7,
    offer: 'The thing at the bottom of the ash. Tobin called it a breath. It ended half of Votum long before Asterfell, without ever meaning to.\n\nI don\'t know if it can be beaten. I do know you\'ve died a great many times and come back. Maybe that\'s what it needs to see.',
    done: 'It let you go? And it told you that? That it was held back, and hungry, and sorry?\n\nThen the star didn\'t save anyone. It only stopped the clock. Go and rest. There\'s more under the water. There\'s always more under the water.',
    reward: { exp: 0, gold: 7000, item: 6, keys: 4, tickets: 4 },
  },
  deep3: {
    giver: 'odile', level: 100, act3: true, after: 'deep2', name: 'The First City', goal: { kill: 1, boss: 'undertow' }, deep: 8,
    offer: 'Wren told me what you found down there. The low water. Tobin wrote that everything the court ever wanted drained down into it, like rain into a cellar.\n\nThere\'s a city under Asterfell. An older one. Forgotten on purpose, I think. If you meet whatever lives in that water, bring me back anything with a name on it.',
    done: 'Blank. Every stone, blank. Not worn down. Washed. Something took the names right out of them.\n\nAnd it wanted yours. You\'ve still got it? Good. Hold on to it. I think that\'s the one thing down there it can\'t take unless you hand it over.',
    reward: { exp: 0, gold: 8000, item: 6, keys: 5, tickets: 4 },
  },
  deep4: {
    giver: 'odile', level: 100, act3: true, after: 'deep3', name: 'The Root of It', goal: { kill: 1, boss: 'rootmother' }, deep: 9,
    offer: "Tobin's cure. The rot from his garden, the only thing that still rotted while nothing could die. I always wondered why it still worked.\n\nIt was never his. Something was growing it for him. Go down to the roots and ask her.",
    done: "'Not a cure. A kindness. She lets things finish.' He knew. He went to her at the end, didn't he? Into the garden.\n\nI'm glad. I'm glad someone was kind to him.",
    reward: { exp: 0, gold: 9000, item: 6, keys: 5, tickets: 5 },
  },
  deep5: {
    giver: 'bram', level: 100, act3: true, after: 'deep4', name: 'Every Voice', goal: { kill: 1, boss: 'choir' }, deep: 10,
    offer: "You've been hearing him, haven't you? In the glass. Don't lie to me, I can see it on you.\n\nEdric. Counting the gate, like he always did. Go down there and make it stop, or make it sing properly. One or the other.",
    done: "He's in there. And Tomas, and the Queen, and you. All your yous. Every one you've let go of.\n\nThey're not suffering. They're singing. I thought that would be worse. It isn't. Go on. Wren says there's one more.",
    reward: { exp: 0, gold: 10000, item: 6, keys: 6, tickets: 5 },
  },
  deep6q: {
    giver: 'wren', level: 100, act3: true, after: 'deep5', name: 'Enough', goal: { kill: 1, boss: 'stillness' },
    offer: "There are six of them. Wanting, Ending, Forgetting, Growing, Remembering, and the last one, at the very bottom.\n\nYou'll have noticed by now that none of them fights like it hates you. They're made of what this land wanted, and they want to give. Each one has offered you something on the way down, hasn't it. And it was something you wanted. They don't lie. That's what makes them worse than the Husks.\n\nThe star asked her what she wanted. The last one is going to ask you something else, and it is going to be kind about it. Answer it honestly. You're the only one on this mountain who's ended and started over enough times to know the answer.",
    done: "You told it you'd carry it. Ending. So the Cinder never has to break out of the mountain again.\n\nI know what they offered you. Forgetting would have taken every death you remember, and you remember all of them. Remembering would have given you her voice the way it was before the star, and you've never once heard it. Growing would have given you the years the wish took: a childhood, a name day, a first bad haircut.\n\nAnd the last one offered you the kindest thing there is: to lie down, and not be woken. No more mornings in Haven. You have earned that more than anyone alive. If you had said yes I would have lit the lamps for you myself and never said a word against it.\n\nYou said enough. Not because you didn't want it. I was watching your face when you came up the stair. You wanted it, and you said enough anyway, and took the weight instead of the rest.\n\nIt's over, then. Really over.\n\nYour name. I've known it the whole time. I'm going to tell you now, and this time it's going to stay put.",
    reward: { exp: 0, gold: 15000, item: 6, keys: 8, tickets: 8, glow: 'primordial' },
  },
  // (0.63) After Enough: Mastery. The Choir sings every life the wish kept of you; learn from the others.
  lives: {
    giver: 'wren', level: 100, act3: true, after: 'deep6q', name: 'The Other Lives', goal: { reach: 'deep9' },
    offer: 'There\'s something I haven\'t told you, because I didn\'t understand it until you came back from the bottom.\n\nThe Choir sings every voice the star ever took. Every one. Yours too. "All your yous," it said to you. I thought it meant the lives before this one. It doesn\'t. It means every shape the wish kept of you. The one with the sword. The one with the bow. The one in the shadows, and the one who calls the fire down.\n\nGo back to the Glass Choir. Don\'t fight. Just listen.',
    done: "So you heard them. Four of you, and each one learned something the others never had to.\n\nHere's what it means, as far as I can follow it: whenever one of you beats one of the old powers at the bottom of the Deep, all of you remember it. Beat the Cinder with a bow, and the one with the sword learns from it too.\n\nOne rule, and it matters: it only counts if you could stand in that fight yourself, with enough Ember of your own. Being carried by someone stronger teaches you nothing.\n\nThere are others on the mountain now: the ones whose wishes the star granted completely. They aren't husks. They're something more. To face them, you'll need what every one of you has learned.",
    reward: { exp: 0, gold: 20000, keys: 4, tickets: 6 },
  },
  // Caelum (0.64, docs/design/mastery.md): the Granted, above the Starwell. The Sky Road opens on the
  // Waygate when sky1 is taken; the rest are walked to, map by map. Each map asks for an Animus.
  sky1: {
    giver: 'wren', level: 100, act3: true, after: 'lives', name: 'The Sky Road', goal: { kill: 1, boss: 'ianitor' },
    offer: "Look up. No, past the clouds.\n\nLong before Maren, a few people found the place where all this land's wanting pooled, under the mountain, and they drank from it. They rose. The Granted. They don't hunger. They have everything they ever asked for, and it has made them into something that can't be told no.\n\nAnd you should know the rest. A queen they couldn't move stood in their way. Tobin saw their guests in white at every council door. They fed the court's wanting until it reached your cradle.\n\nThe Waygate will take you to the Sky Road. A warning: up there, the Granted can simply decide that you stop moving. The only thing that resists them is Animus: what your other lives have learned, from every old power you've beaten at the bottom of the Deep. Without enough of it, their will holds you still.",
    done: "You came back down. Good. The Granted don't do that.\n\nThe road goes on past the door. The old stories say there's a court up there where every question gets answered.",
    reward: { exp: 0, gold: 25000, keys: 4, tickets: 6, dust: 20 },
  },
  sky2: {
    giver: 'wren', level: 100, act3: true, after: 'sky1', name: 'The Court of Answers', goal: { kill: 1, boss: 'arbiter' },
    offer: 'Past the Doorkeeper there\'s a court. Everything anyone ever asked on this mountain was answered there, and the answers were all kept.\n\nIt\'ll try to answer you too. Don\'t let it.',
    done: '"No further questions." I haven\'t heard anyone say that and mean it in a long time.',
    reward: { exp: 0, gold: 30000, keys: 5, tickets: 7, dust: 25 },
  },
  sky3: {
    giver: 'wren', level: 100, act3: true, after: 'sky2', name: 'The Hall of Wants', goal: { kill: 1, boss: 'desiderium' },
    offer: 'Past the court there\'s a hall full of everything anyone ever wanted. And at the end of it, the wanting itself. It was never answered, because it was the asking.\n\nYou can\'t fill it. Nobody can. You can only end it.',
    done: 'You look tired. Not in your arms. Somewhere else.\n\nThere\'s one more. At the very top of the sky. The one that answered all of them.',
    reward: { exp: 0, gold: 35000, keys: 6, tickets: 8, dust: 30 },
  },
  sky4: {
    giver: 'wren', level: 100, act3: true, after: 'sky3', name: 'Let It Be Done', goal: { kill: 1, boss: 'fiat' },
    offer: 'Fiat. "Let it be done." It answered the Queen. It answered the star. It\'s answered every wish that ever reached it, and it\'s never once said no.\n\nYou\'re going to have to say it for it.',
    done: 'You told it no.\n\nI don\'t know what happens to a wish nobody grants. Maybe it just stays a wish. Maybe that\'s all it was ever meant to be.',
    reward: { exp: 0, gold: 50000, item: 6, keys: 8, tickets: 10, dust: 40 },
  },
  // (1.7) The way into Chapter 2: once the last of the Granted has fallen, Wren sends you to the crack on the Verge
  crack: {
    giver: 'wren', level: 100, act3: true, after: 'sky4', name: 'The Crack in the Air', goal: { reach: 'glade' },
    offer: 'You told it no, and something answered.\n\nThe crack out on the Verge, past your keep. It\'s been humming since the day you came down from the sky, and this morning it was wide enough to walk through. There\'s sunlight on the other side, child. Not ours. And a market, by the sound of it.\n\nI don\'t know what\'s through there. I know it\'s been waiting for you. I think everything\'s always been waiting for you.\n\nGo and look. Then come back and tell me. You always come back.',
    done: 'You came back. Of course you did.\n\nAnother world. Another town, and people who took you in without knowing what you are. Tell them thank you, from an old woman who did the same thing once.\n\nGo on. They\'ll be wondering where you\'ve got to.',
    reward: { exp: 0, gold: 50000, item: 6, keys: 6, tickets: 8, dust: 40 },
  },
  // (0.57.6) A first look at the Deep, in the first life: you cannot touch what lives there, and learn why.
  breath: {
    giver: 'odile', level: 100, after: 'starwell', name: 'The Breath Below', goal: { reach: 'deep6' },
    offer: "Something changed when the star's light went quiet. There's a crack under the Starwell now, and heat comes up out of it, slowly, like breathing. Tobin's notes talk about a breath under the mountain. I always thought he meant the court.\n\nGo down, just far enough to see. Don't try to win anything. The Waygate will take you to the edge of it.",
    done: "You couldn't touch them. I know. Your blade went straight through them like smoke, and they didn't even turn around.\n\nTobin wrote one line in a margin that I never understood: down there, only what you've let go of will protect you. He called it Ember. Every time you give up a life and start again, you carry a little more of it. He left this with the note: a coal that never goes out. I think it was always meant for you.",
    reward: { exp: 0, gold: 4000, keys: 3, tickets: 3, ember: 8 },
  },
  unwish: {
    giver: 'wren', level: 100, after: 'breath', name: 'Unwish', goal: { ending: 1 }, give: { glass: 1 },
    offer: 'I kept one of these for nineteen years. An Unwishing Glass. Tobin made it from the star\'s own glass, and it carries one thing down to the well: a wish to have nothing kept. I never had the courage to use it, and it was never mine to use anyway.\n\nIt\'s yours. Take it down to the well, where the star fell. Press it in and ask for nothing. Or... no. I won\'t tell you what else you could ask for. You\'ll know.',
    done: 'You came back. I didn\'t think you would. I\'m so glad you did.\n\nSit down. The fire\'s warm, and for the first time in a long while, it\'s just a fire.',
    reward: { exp: 0, gold: 5000, keys: 5, tickets: 5 },
  },

  edric: {
    giver: 'bram', level: 45, after: 'knights', name: "Edric's Colours", side: true, goal: { kill: 1, enemy: 'edric', map: 'keep' },
    offer: "I lied to you. I said don't tell me. I've changed my mind.\n\nThere's one knight in the Keep who still stands his watch. Blue trim on his shoulder armour. He won't have moved from his post in nineteen years. Edric never could stand being relieved early.\n\nFind him, and bring me his colours. And his sword. I made that sword.",
    done: "That's my work on the hilt. That's his blue.\n\nI'll hang the colours by the forge, where he can see the fire. You wear a bit of his blue too. Not on your finger with the rest; somewhere it'll stay put, whatever happens. He'd want someone still standing the watch.\n\nAnd the sword. He'd want it used, not hung on a wall. He hated walls. Funny, for a gate guard.",
    reward: { exp: 1, gold: 900, scrap: 120, unique: { warrior: 'edric' }, keepsake: 'bluetrim' }, // (0.53) the ring for everyone, in its own slot
  },

  // --- Chapter 2: Lacuna (1.7, docs/design/chapter-2-topdown.md) ---------------------------------------
  // Through the crack on the Verge once all four Granted have fallen. ch2: shown as Chapter 2 in the journal.
  l_wake: {
    giver: 'rowan', level: 100, ch2: true, name: 'Waking Up', goal: { kill: 6, enemy: 'ashwolf', map: 'glade' },
    offer: 'Easy. Easy! We\'re not wolves.\n\nI\'m Rowan. We\'re the Iron Hounds. That\'s Ilse, Juni, and Sorrel. We heard the howling from the road.\n\nThere\'s grey in their fur. Ash. Wolves don\'t roll in ash. Help us put them down, if you can stand, and then we\'ll talk.',
    done: 'You can barely hold your weapon up, and you still fight like a veteran. Where\'d you learn that?\n\n...You don\'t know. Your name? No. Where you\'re from? Ilse, look at their eyes. Like there\'s fog in them.\n\nAll right. Nobody\'s leaving you alone in a glade. Sunmere\'s east of here. Come on.',
    reward: { exp: 0, gold: 20000, keys: 3, tickets: 4, dust: 15 },
  },
  l_sprout: {
    giver: 'rowan', level: 100, ch2: true, after: 'l_wake', name: 'The Road to Sunmere', goal: { reach: 'sunmere' },
    offer: 'Stay close on the road. If anything else comes out of the trees, get behind me.\n\nNo name, no home, no memory of how you got here. That\'s all right. Out here people will call you "the stranger" for a while. There\'s no shame in it. Half the Guild started out as somebody\'s stranger.',
    done: 'Sunmere. There\'s the market, the Guild, and the Guild hall, where travellers can take a room. I\'ve paid for your first week.\n\nWe\'ll come by in the morning. Until your memory comes back, the Hounds will show you around and get your strength back up. And somebody out there must be looking for you. We\'ll start asking tomorrow.',
    reward: { exp: 0, gold: 20000, keys: 3, tickets: 4, dust: 15 },
  },
  l_asking: {
    giver: 'ilse', level: 100, ch2: true, after: 'l_sprout', name: 'Someone Must Be Looking', goal: { signs: ['l_roll', 'l_temple', 'l_records', 'l_board'], what: 'of the places to ask' },
    offer: 'Rowan\'s gone to the watch-house. I\'ll take the temple, Juni the records hall, Sorrel the Guild board. Come along with each of us and read what they\'ve got.\n\nI can\'t explain your memory. I can\'t explain why your cuts heal so slowly either, or why someone built like you can barely lift a pack. But I can tell you this: somebody, somewhere, is sick with missing you.',
    done: 'Five days. The watch, the temple, the records hall, the Guild. Nothing. Nobody.\n\n...So here\'s what we do instead. Rowan drills you every morning until your arms remember what they\'re for. I patch up whatever he breaks. Juni shows you every road out of town, and Sorrel asks you questions you can\'t answer. Sorrel says you\'re "interesting", which from Sorrel is high praise.\n\nWe\'ll get you back on your feet. The rest will come.',
    reward: { exp: 0, gold: 22000, keys: 3, tickets: 4, dust: 15 },
  },
  l_herbs: {
    giver: 'ilse', level: 100, ch2: true, after: 'l_asking', name: 'Herbs, and What Guards Them', goal: { kill: 10, enemy: 'thornhog', map: 'brightwater' },
    offer: 'Part of getting your strength back is using it. So: a job.\n\nI need yarrow from along the Brightwater road. The thornhogs have taken over the hedges again. Clear out ten of them and I can get to it. Mind the quills.',
    done: 'Ten, and not a scratch on you. Juni\'s going to be furious. She always gets quills in her...\n\nNever mind where. Thank you. Rowan wants you in the morning. Early. Sorry in advance.',
    reward: { exp: 0, gold: 24000, keys: 3, tickets: 5, dust: 18, item: 5 },
  },
  l_run: {
    giver: 'rowan', level: 100, ch2: true, after: 'l_herbs', name: "Rowan's Morning Run", goal: { reach: 'cairnfold' },
    offer: 'Every morning before the market opens, I run to the cairns on the east hills and back. You\'re coming. No, you don\'t get breakfast first. Breakfast is the reward.\n\nIf you see the cairn that walks, leave it alone. That\'s a Guild contract, and you\'re not on the Guild\'s books. Yet.',
    done: 'You beat me there. Don\'t tell Juni.\n\nThere was ash on the cairns. Same as on the wolves. I don\'t like it.\n\nGo and see Sorrel. He wants you at the glade.',
    reward: { exp: 0, gold: 24000, keys: 3, tickets: 5, dust: 18 },
  },
  l_lesson: {
    giver: 'sorrel', level: 100, ch2: true, after: 'l_run', name: "Sorrel's Lesson", goal: { sign: 'l_tear' },
    offer: "A lesson. Magic here in Lacuna is simple. Everyone is born with an element and a strength, and the Guild's Telling Glass reads both. After that you can sharpen your technique, but nobody gets stronger. Nobody.\n\nNow, the tear in the glade where we found you. Go and look at it. Properly. Then tell me what you feel. I've studied it for a week and felt nothing. I suspect you won't feel nothing.",
    done: 'You knew it. Not remembered it. Knew it. Like hearing your own language in a foreign market.\n\nThat tear isn\'t natural, and you came out of it. And your strength: Ilse says you\'ve got the frame of a soldier and the grip of someone just out of a sickbed. I think the tear kept something of yours. I think it\'s still on the other side.\n\nTomorrow the Guild reads you at the Telling Glass. Rowan says it\'s routine. Rowan\'s lying, but nicely.',
    reward: { exp: 0, gold: 24000, keys: 3, tickets: 5, dust: 18 },
  },
  l_telling: {
    giver: 'corve', level: 100, ch2: true, after: 'l_lesson', name: 'The Telling Glass', goal: { sign: 'l_glass' },
    offer: "Hands on the glass. Both of them. Don't push. It's not a door.\n\nThe sand takes a colour for your element and rises to show your strength. Three is a farmhand. Nine is a court mage. Whatever it says, it says for life: where you may work, what you may be paid, who will have you at their table. That's the law in Solenne. Most people find it a comfort. Nobody has to wonder what they are.",
    done: "Three. And the sand didn't take a colour. I've read this glass for twenty years, and the sand has always picked something.\n\n(Behind you, Linnet starts to laugh. Then the glass rings, and she stops.)\n\n...It turned to look at you. Every grain. And then it made a shape I am not going to say out loud, and it broke.\n\nDo you understand what this glass is? Every law in Solenne that says who a person may be stands on it never being wrong. It read my grandmother. It read the Queen. If it broke on you, then either it has been wrong about all of us for four hundred years, or you are something it has no sand for. There are people in this city who would kill to prove the first, and people who would kill to hide the second.\n\nSo. I am writing down 'three'. I am telling the Guild the glass was old and the frost got into it. And then I am going to lose the page somewhere sensible, because there are also people who collect pages like that.\n\nGo on. Walk out like a farmhand. And don't put your hands on anything else.",
    reward: { exp: 0, gold: 26000, keys: 4, tickets: 5, dust: 20, item: 5 },
  },
  l_vesper: {
    giver: 'rowan', level: 100, ch2: true, after: 'l_telling', name: 'When It Counts', goal: { kill: 1, boss: 'vesper' },
    offer: 'A year. Can you believe it? You\'re stronger than the day we found you, even if you\'re nowhere near what you look like you should be. Still no name, but you\'ve got a reputation now, and that\'s a start.\n\nThe ashen wolves are back at the glade, worse than before, and Sorrel says the tear\'s been humming. We go together, all four of us and you, like the first day.\n\n(The Waygate will take you to the Tear.)',
    done: 'That was an army. Hundreds of them, standing in rows, waiting for a door. And something behind them I don\'t have a word for.\n\nVesper wasn\'t their general. He was the one they sent ahead to hold the door open.\n\nAnd you. Whatever came back into you through that tear, it wasn\'t a three. ...We\'re going to need it. Go and eat something. Ilse\'s orders.',
    reward: { exp: 0, gold: 40000, keys: 6, tickets: 8, dust: 30, item: 6 },
  },
  l_cairn: {
    giver: 'corve', level: 100, ch2: true, after: 'l_vesper', name: 'Word Gets Around: The Walking Cairn', goal: { kill: 1, boss: 'cairnlord' },
    offer: 'The Guild has your name on its books now. Earned by deeds, not by the glass. I wrote it in myself.\n\nThere are three contracts within a day\'s walk of Sunmere. First: the cairn on Cairnfold that walks. It\'s stopped staring at the town. It\'s started walking towards it.',
    done: 'Ash packed into the gaps between its stones, like mortar. Somebody built that thing.\n\nThe second contract\'s on the Brightwater road. The thornhogs out there have gone strange.',
    reward: { exp: 0, gold: 32000, keys: 5, tickets: 6, dust: 25, item: 6 },
  },
  l_hogs: {
    giver: 'corve', level: 100, ch2: true, after: 'l_cairn', name: 'Word Gets Around: Brightwater', goal: { kill: 14, enemy: 'thornhog', map: 'brightwater' },
    offer: 'Brightwater\'s farmers say the thornhogs have stopped running from their dogs. Put down fourteen of them. And look at their eyes while you\'re at it.',
    done: 'Grey. Of course they were.\n\nThe third contract is the wolves on the east road. Juni\'s asked to go with you. I told her it was your contract. She said that\'s exactly why.',
    reward: { exp: 0, gold: 32000, keys: 5, tickets: 6, dust: 25 },
  },
  l_east: {
    giver: 'juni', level: 100, ch2: true, after: 'l_hogs', name: 'Word Gets Around: The East Road', goal: { kill: 14, enemy: 'ashwolf' },
    offer: 'Corve gave me the map. I\'m coming. Don\'t argue.\n\nI keep thinking: what if we\'d gone back to the glade a week sooner? What if I\'d noticed the ash on that first wolf?\n\n...Anyway. Fourteen ashen wolves, wherever they turn up. Let\'s go.',
    done: 'Every single one of them full of ash. Sorrel drew a line from the glade to the cairns to Brightwater to the east road, and it makes a ring. Right around Sunmere.\n\nAnd there\'s a woman in a grey coat who\'s been watching you from the plaza all week. She left this on our step. It\'s addressed to you. It\'s signed T.',
    reward: { exp: 0, gold: 34000, keys: 5, tickets: 7, dust: 25 },
  },
  l_letter: {
    giver: 'thessaly', level: 100, ch2: true, after: 'l_east', name: 'An Invitation', goal: { kill: 1, boss: 'circlekeeper' },
    offer: "Sit. Not there. There, with the lamp behind you.\n\nI'm Thessaly, of the Ninth Hand: the part of the Crown's service that isn't written down anywhere. I'll tell you what little we know, and most of it is guesswork.\n\nVesper was probably a high officer of the Unbound. The Unbound want to call something into this world: something old, that turns anyone who drinks from it into more than a person. The ash is how they're practising. There's a circle at the north watchtower, with wards around it and someone guarding them.\n\nBreak those wards, and we'll see what looks back. You're allowed to say no.",
    done: 'Something vast looked at you. And something in you slammed the door on it. I felt that from the bottom of the ridge.\n\nIt was a test. I\'m sorry, and also I\'m not. The Ninth Hand would like to have you, and the Hounds with you. Rowan\'s already said yes for you, Juni\'s already said no for him, and Sorrel wants to know if there\'s a library.\n\nWhat you are, I don\'t know. I know what you did for those four. That\'s enough for now.\n\n(End of Chapter 2, Act I.)',
    reward: { exp: 0, gold: 60000, keys: 8, tickets: 10, dust: 40, item: 6 },
  },

  // Chapter 2's side stories (1.7) and the Guild's repeatable contract
  l_lost: {
    giver: 'benno', level: 100, side: true, after: 'l_asking', name: 'Tam and Elsie', goal: { find: ['tam', 'elsie'], what: 'of the missing children found' },
    offer: 'There are two names still on my roll. Tam Abbot, nine, fair hair, a yellow coat. Elsie Crane, six, walks with a limp. Nobody\'s searched past the town fields. Nobody\'s had the time.\n\nYou do, and you\'ve picked up the Hounds\' knack for finding people. Tam\'s da says he wouldn\'t stop talking about the cairns on the east hills. Elsie loved the river. Bring them home, if they\'re out there.',
    done: 'Both of them. Both! Tam was hiding from the walking cairn in a shepherd\'s hut, eating somebody else\'s cheese. Elsie followed a grey river all the way to the bend and couldn\'t find her way back.\n\nI crossed two names off my roll today. Do you know how long it\'s been since I crossed one off?\n\nThere\'s no roll with your name on it, I know. But four Hounds looked for yours as hard as anyone could.',
    reward: { exp: 0, gold: 30000, keys: 4, tickets: 6, dust: 25, item: 6 },
  },
  l_sash: {
    giver: 'dace', level: 100, side: true, after: 'l_telling', name: 'The Silver Sash', goal: { kill: 25, map: 'cairnfold' },
    offer: 'Linnet\'s bet me a week\'s pay that a three can\'t clear the hills like the Sash can. I took the bet. On you. Without asking. Sorry.\n\nTwenty-five of whatever\'s out on Cairnfold. Make me rich.',
    done: 'Twenty-five! Linnet\'s pretending she can\'t hear me. LINNET.\n\n...She says it doesn\'t count because the hills were easy this week. Here, half the winnings. The other half\'s for my dignity.',
    reward: { exp: 0, gold: 28000, keys: 3, tickets: 5, dust: 20 },
  },
  l_notebook: {
    giver: 'sorrel', level: 100, side: true, after: 'l_lesson', name: "Sorrel's Notebook", goal: { signs: ['l_n1', 'l_n2', 'l_n3', 'l_n4'], what: 'of the strange things looked at' },
    offer: 'I have a theory and no evidence. There are four things I\'ve heard about that don\'t fit. Grey sand at the Brightwater bend that won\'t wash white. A thread caught on a thorn on Cairnfold, white and gold, like the scrap of cloth you woke up with. A mark burned into the watchtower stairs. And a spot in the glade the shepherds call "where the birds won\'t sing".\n\nGo and look at them. Don\'t write anything down. I\'ll ask you about it.',
    done: 'Black sand that stands up on its own. Thread from the same cloth you woke up beside. The Unbound\'s mark, carved over a crown. And a place in the glade where nothing sings, exactly where you were found.\n\nHere\'s my theory. The tear isn\'t a door. It\'s a wound, and a wound has to be on somebody. I think it\'s on you.\n\nI\'m going to keep thinking. Tell me if anything hurts.',
    reward: { exp: 0, gold: 30000, keys: 4, tickets: 6, dust: 25, item: 6 },
  },
  l_flowers: {
    giver: 'juni', level: 100, side: true, after: 'l_vesper', name: 'Six Steps', goal: { sign: 'l_fell' },
    offer: 'I keep thinking about them. The ones behind the tear. Standing in rows, waiting.\n\nThere\'s a burnt line in the glade where it opened. I want to look at it properly, in daylight. Not alone, though. Will you go first?',
    done: 'Bootprints. Coming out. ...So they can cross. They just haven\'t, yet.\n\nThank you for going first. I mean it.',
    reward: { exp: 0, gold: 24000, keys: 3, tickets: 4, dust: 20 },
  },
  l_hesta: {
    giver: 'ilse', level: 100, side: true, after: 'l_vesper', name: 'Dear Hesta', goal: { find: ['hesta'], what: 'letter delivered' },
    offer: 'You can write, can\'t you? Properly. Letters the right way round.\n\nMy sister Hesta lives out at Brightwater, by the lake. After what we saw at the glade, I want her in town, behind walls. She won\'t come because I ask. She might come because a stranger walked all that way to ask for me.\n\nI\'ll say it, you write it. My hands still shake a bit.',
    done: 'She\'s coming? ...She\'s coming. Good.\n\n(You give her the doll.)\n\nOh, look at these stitches. They\'re awful. Look, they get better.\n\nThank you. Go on. I need a minute.',
    reward: { exp: 0, gold: 26000, keys: 3, tickets: 5, dust: 20 },
  },
  l_unwritten: {
    giver: 'thessaly', level: 100, side: true, after: 'l_letter', name: 'The First Unwritten Contract', goal: { sign: 'l_carved' },
    offer: 'Your first unwritten contract. We never write anything down, so listen carefully.\n\nThere\'s an old cairn on Cairnfold. Shepherds have been finding their way by it for three hundred years. Last week someone carved into it. The Unbound mark their roads, and we think that\'s one of their marks. The stones up there have been restless ever since.\n\nPut your hand on the carving and tell me what you feel. That\'s all.\n\nWhy you? Because when you touched the Telling Glass, the sand stood up. I\'d like to know what one of their marks does when you touch it.',
    done: 'Well?\n\n(A keep of white stone, you tell her. People you think you used to know.)\n\n...There\'s no keep of white stone anywhere in Lacuna. I\'ve seen every map the Crown owns.\n\nAnd the mark broke when you touched it. That\'s twice now: the Glass, and this.\n\nHere. Every hand of the Ninth carries one of these. Don\'t show anyone. It doesn\'t exist.',
    reward: { exp: 0, gold: 36000, keys: 5, tickets: 7, dust: 30, item: 6 },
  },
  // (1.8) Beyond: Thessaly's unwritten contracts, for levels 150, 175 and 200
  l_beyond1: {
    giver: 'thessaly', level: 100, side: true, after: 'l_letter', beyond: 50, name: 'Unwritten: The Ash Mother', goal: { kill: 1, boss: 'ashmother' },
    offer: 'You\'re not what you were when the Hounds found you. You\'re not even what you were before. Good. I\'ve got a use for that.\n\nEvery grey wolf had a mother. She\'s in a burnt hollow east of the woods, and she hasn\'t stopped having pups. Juni found the den. Juni would like to come along. I\'ve said no, and for once, so has Rowan.\n\n(The Waygate will take you to the Ash Den.)',
    done: 'The wolves on the east road lay down this morning and didn\'t get up. No more grey ones, I think. Not from her.\n\nJuni wants to know if you brought her a tooth. Did you bring her a tooth? ...Of course you did.',
    reward: { exp: 0, gold: 120000, keys: 10, tickets: 12, dust: 60, item: 6 },
  },
  l_beyond2: {
    giver: 'thessaly', level: 100, side: true, after: 'l_beyond1', beyond: 75, name: 'Unwritten: Marshal Ondra', goal: { kill: 1, boss: 'ondra' },
    offer: 'Vesper had a teacher. Marshal Ondra, who taught him everything except how to lose. She runs the Unbound\'s camp on the north ridge, and she\'s been asking about whoever beat her student.\n\nShe won\'t be caught off guard the way he was. So don\'t give her the chance to do anything at all.\n\n(The Waygate will take you to the Ash Court.)',
    done: 'The camp\'s ash and the wards are down. The Crown will say the Ninth Hand did it. The Ninth Hand doesn\'t exist, so that\'s fine.\n\nSorrel\'s been up all night with her papers. He says one word keeps coming up: "door". He says it with the face he makes when he\'s right and wishes he wasn\'t.',
    reward: { exp: 0, gold: 160000, keys: 12, tickets: 14, dust: 80, item: 6 },
  },
  l_beyond3: {
    giver: 'thessaly', level: 100, side: true, after: 'l_beyond2', beyond: 100, name: 'Unwritten: What Looks Back', goal: { kill: 1, boss: 'lookback' },
    offer: 'You shut a door on something once, at the watchtower. Ondra\'s papers say it\'s been leaning on the other side ever since, and that the wards were never meant to hold it back. Only to slow it down.\n\nI\'m not going to soften this one. Go through the Circle, and make it stop looking.\n\n(The Waygate will take you to the Broken Circle.)',
    done: 'It\'s quiet. Sorrel says the air over the ridge has gone completely ordinary, which he finds very disappointing, and also wonderful.\n\nYou\'ve gone past everything you ever were. The Hounds are buying dinner tonight, and they\'d like you there. So would I, as it happens. Don\'t tell anyone.',
    reward: { exp: 0, gold: 240000, keys: 16, tickets: 20, dust: 120, item: 6 },
  },
  l_contract: {
    giver: 'corve', level: 100, side: true, repeat: true, after: 'l_east', name: 'A Guild Contract', goal: { kill: 20, enemy: 'ashwolf' },
    offer: 'There\'s always ash somewhere these days. The board pays for every grey wolf brought down. Twenty of them, and you\'ll get the Guild\'s thanks, which this week is mostly Wishdust.',
    done: 'Paid in full. Come back when the board fills up again. It always does.',
    reward: { exp: 0, gold: 15000, keys: 2, tickets: 3, dust: 20 },
  },

  // --- Bram the smith ---------------------------------------------------------
  spit: {
    giver: 'bram', level: 10, name: 'Scrap for the Forge', goal: { kill: 10, enemy: 'spitter' },
    offer: 'Spitters have good wire in them. Don\'t ask me why. Bring down ten and I can re-string every bow in Haven.',
    done: 'That\'ll do. Funny thing: this wire\'s the Queen\'s make. Fence wire from the royal orchards. They were orchard hands, once.',
    reward: { exp: 0.7, gold: 70, scrap: 14, item: 2, slot: 'weapon' },
  },
  imps: {
    giver: 'bram', level: 22, name: 'Cinders', goal: { kill: 15, enemy: 'imp' },
    offer: 'The little burning ones up on the Ridge. Fifteen of them. People say they\'re what\'s left of the charcoal-burners\' children. I say put them out.',
    done: 'Should be quiet up there for an hour or so, then. Take this. I made it the night my brother didn\'t come down.',
    reward: { exp: 0.8, gold: 110, scrap: 20, item: 2, slot: 'helm' },
  },
  knights: {
    giver: 'bram', level: 32, name: "My Brother's Colours", goal: { kill: 12, enemy: 'knight' },
    offer: "My brother Edric stayed behind the Keep's gate with the Captain. Blue trim on his shoulder armour; he was proud of that. If you see blue trim... no. Don't tell me. Just put twelve of the Keep's knights down so they can rest a minute.",
    done: 'Twelve. Was one of them... no. I said don\'t tell me. Here. I kept the forge lit like he asked. It ought to be for something.',
    reward: { exp: 1, gold: 180, scrap: 30, item: 3, slot: 'chest' },
  },
  stone: {
    giver: 'bram', level: 52, name: 'Stone Breaker', goal: { kill: 8, enemy: 'golem' },
    offer: 'Those walking statues in the Dunes are the city\'s own stonework. Asterfell\'s trying to stand back up. Bring down eight of them, and bring me back whatever their hammers are made of.',
    done: 'Good stone. They built that city to last. Nobody meant for it to last like this.',
    reward: { exp: 1, gold: 260, scrap: 45, item: 3, slot: 'weapon' },
  },
  // (1.28) the anvil waits for level 100: before that there is plenty to learn without it
  anvil: {
    giver: 'bram', level: 100, minLevel: 100, name: 'The Anvil', goal: { upgrade: 1 },
    offer: "You've outgrown anything I can make you. You haven't outgrown what I can do to it. Bring me the piece you mean to keep, and I'll work it on the anvil: a little better every pass, ten passes at most. Costs scrap and gold. Try one now.",
    done: "Feel the difference? That's one pass. It stays with the piece, so spend it on what you'll keep wearing. Scrap comes from the gear you don't. Come back whenever.",
    reward: { exp: 0.5, gold: 2000, scrap: 150 },
  },
  glass: {
    giver: 'bram', level: 82, name: 'Black Glass', goal: { kill: 20, map: 'maw' },
    offer: 'That crater glass takes an edge like nothing I\'ve ever worked. Clear out twenty of whatever lives in the Maw and I\'ll make you something worth carrying to the top.',
    done: 'There. Best thing I\'ve ever made. I hope you never have to use it on anyone you know.',
    reward: { exp: 1, gold: 500, scrap: 80, item: 5, slot: 'weapon' },
  },

  tobin: {
    giver: 'odile', level: 75, name: 'An Ending for Tobin', side: true, goal: { meet: 'odile' },
    offer: "I was his apprentice. Did Wren tell you? I was the one he sent away, the day he went into the garden. He said someone had to look after the herbs.\n\nI've looked after them for nineteen years. Now I'm going to him. I'll go ahead. You follow me through Gloomcap Hollow to the heart of the garden. Don't let anything follow me in.",
    done: "He knew me. Under all of that, he knew me. He told me I'd let the thyme go woody.\n\nI'm staying. Somebody should sit with him while it finishes, and it was always going to be me. Lark has my stall in Haven, and my notes, and she's better with a pestle than I ever was. Go on. Go home.",
    reward: { exp: 1, gold: 1500, glow: 'gloomcap' },
  },
  havengrows: {
    giver: 'wren', level: 25, name: 'Haven Grows', side: true, goal: { stories: 3 },
    offer: "Do you know what Haven used to be? A waystation. A fire and a roof for people who had to keep moving.\n\nEvery time you help one of them let go, something here changes. Someone stays. Someone builds. Help Pip, Bram and Odile finish what they're carrying, then come and tell me. I want to see what Haven turns into.",
    done: "Look at it. A lantern on the gate for Tomas. Edric's blue over the forge. Lark at Odile's stall, singing out of tune.\n\nIt's not a waystation anymore. It's a town. Thank you, child.",
    reward: { exp: 1, gold: 3000, keys: 5, glow: 'hearth' },
  },

  // --- Sister Odile -----------------------------------------------------------
  stalk: {
    giver: 'odile', level: 12, name: 'Bitter Roots', goal: { kill: 10, enemy: 'stalker' },
    offer: 'The Stalkers in the Fen used to be the ferrymen\'s hounds. They still run the same riverbanks. Ten of them, please. I need the fen-root they keep trampling.',
    done: 'Thank you. This will bring a fever down. It wouldn\'t have helped the Queen\'s child, though. Nothing did. It was never that kind of sickness.',
    reward: { exp: 0.7, gold: 80, item: 2, slot: 'ring' },
  },
  rime: {
    giver: 'odile', level: 42, name: 'Cold Hands', goal: { kill: 12, enemy: 'shaman' },
    offer: 'The Rime Callers on the pass were the Queen\'s chaplains. They went up to pray with her and came back down like that. Twelve of them, please. I knew some of their names.',
    done: 'I used to bring them tea in the winter. Take this. And be careful up there. The pass takes people who stop to think.',
    reward: { exp: 0.9, gold: 220, item: 3, slot: 'ring' },
  },
  spore: {
    giver: 'odile', level: 62, name: 'What He Grew', goal: { kill: 15, enemy: 'sporecap' },
    offer: 'The Hollow was my master\'s garden. Every Sporecap in there is one of his experiments. Fifteen of them. I should have stayed and stopped him. Or stayed and helped him. I still don\'t know which.',
    done: 'He wrote me a last page? ...He was glad I left. I\'ve waited nineteen years for someone to tell me that.',
    reward: { exp: 1, gold: 320, item: 4, slot: 'helm' },
  },
  ringglass: {
    giver: 'odile', level: 6, name: 'What the Glass Remembers', goal: { wave: 5 },
    offer: "There's a ring of standing stones on the hill behind Haven: the Echo Ring. My master set starglass into them years ago, to study the star, and now the glass remembers. Press a starglass shard into the stones and they'll show you what the mountain has made, wave after wave. You'll find shards on the road; those poor things carry them. Get through five waves, then tell me if you saw anything you recognised.",
    done: 'Husks, and spitters, and at the end something wearing a captain\'s armour. Brother Tobin wanted those stones to show him the star. Instead they show us everything it took.\n\nKeep any shards you find on the road. Every one of those poor things carries a sliver of it inside.',
    reward: { exp: 0.6, gold: 80, tickets: 2 },
  },
  ringlast: {
    giver: 'odile', level: 40, after: 'ringglass', name: 'The Oldest Echo', goal: { wave: 15 },
    offer: 'The deeper you go into the Ring, the older the echoes get. Some of the hill folk say the fifteenth isn\'t the echo of a monster at all, but of someone the mountain can\'t stop remembering. Go and see. Then come back and tell me. Slowly.',
    done: 'It spoke to you? ...It asked if the child was safe.\n\nThose stones carried that question all the way down the mountain. I think it\'s the only thing the mountain still says. I don\'t know whose child she means. I\'m not sure I want to.',
    reward: { exp: 1, gold: 300, item: 4, tickets: 3 },
  },
  wraith: {
    giver: 'odile', level: 72, name: 'Storm Glass', goal: { kill: 15, enemy: 'wraith' },
    offer: 'The Wraiths on the Cliffs are the people who tried to climb past the Keep to reach her. They never got there and they never stopped trying. Fifteen of them. Let them stop for a while.',
    done: 'When enough of them are down, a calm settles over the cliffs for a few minutes. You can see Haven from up there. I wonder if they can.',
    reward: { exp: 1, gold: 380, item: 4, slot: 'boots' },
  },
  star: {
    giver: 'odile', level: 92, name: 'Star Dust', goal: { kill: 20, map: 'sanctum' },
    offer: 'I\'ve got one idea left. If the star grants exactly what it\'s asked, maybe it can be asked for something else. Clear out twenty from the Sanctum and bring me the dust that falls off them.',
    done: 'It isn\'t dust. It\'s the same stuff as the star, in very small pieces. It asked me what I wanted.\n\nI didn\'t answer. I\'ve seen what answers cost.',
    reward: { exp: 1, gold: 600, item: 5, slot: 'ring' },
  },

  // --- Side stories (0.47): each ends with someone letting go. Choices cannot be undone. ---
  scarf2: {
    giver: 'pip', level: 25, after: 'scarf', name: 'Red Scarf, Part Two', side: true, goal: { choose: 'scarf' },
    offer: "The others all lay down. Da didn't. He walks the Greenwood road every evening, the same way, like he's coming home and forgets the last bit.\n\nHe's still got the red scarf. Mam knitted it. Could you... I don't know what I'm asking. You'll know what to do when you see him.",
    done: "You brought it. It still smells like the fire at home. So that's... that's him, then. That's all of him.\n\nI'm going to keep it on. Even in summer. Don't tell Wren.",
    doneAlt: "You let him keep walking. Good. I mean... good. As long as he's walking, he's going somewhere.\n\nI'm going to stop waving at him from far away. Tomorrow I'll walk next to him for a bit.",
    reward: { exp: 0.9, gold: 400, keys: 2 },
  },

  // --- (1.32) The road's other errands ------------------------------------------------------------------------
  // Fourteen more small jobs from the same three people, two or three for every stretch of the road from the Fen to the
  // Sanctum. A first life climbs at half the old pace now (CONFIG.FIRST_LIFE_EXP), and between the story's own quests
  // there were whole stretches with nothing to follow but "a map to grow on". These are what the tracker pins there.
  r_fenwords: {
    giver: 'pip', level: 14, name: 'What the Fen Says', goal: { signs: ['fen1', 'fen2'], what: "of the Fen's glimmers read" },
    offer: "There's two of those little lights out in the Fen. Wren says they're words somebody left. I can't read yet. Well. I can read 'Pip'. Could you go and read them for me? You don't have to tell me the sad bits.",
    done: "You read both? ...You've got a face like Wren gets. It's all right. You can just tell me the bits with animals in.",
    reward: { exp: 0.7, gold: 90, item: 2, slot: 'helm' },
  },
  r_hammers: {
    giver: 'bram', level: 24, name: 'Borrowed Hammers', goal: { kill: 8, enemy: 'brute' },
    offer: "The Crushers up on the Ridge were quarrymen, the story goes. I believe it, because I sold half the quarry their hammers, and not one ever paid me the second half. Eight of them. I'm not after the money. I just want them to put the things down for a while.",
    done: "Eight. Good. I went up once myself, you know, to ask for my hammers back. One of them looked at me like he nearly had my name. I came home and didn't sleep. Here. For the trouble.",
    reward: { exp: 0.8, gold: 130, scrap: 24, item: 2, slot: 'chest' },
  },
  r_ridgewords: {
    giver: 'bram', level: 27, name: 'Whether They Are Kind', goal: { signs: ['ridge1', 'ridge2'], what: "of the Ridge's glimmers read" },
    offer: "There are two of those glimmers up on the Ashen Ridge. One of them is a letter. I know whose hand it's in, because I watched the man who found it decide not to tell me. I can't go up there and read it. You read them both. Then tell me one thing only: whether they're kind.",
    done: "Don't tell me what it says. Just yes or no. ...Kind. Of course it is. He never wrote an unkind line in his life, and he's not about to start now. Take this. Go on, before I ask you for the rest.",
    reward: { exp: 0.8, gold: 150, scrap: 26, item: 3, slot: 'boots' },
  },
  r_posts: {
    giver: 'odile', level: 36, name: 'Still at Their Posts', goal: { kill: 15, map: 'keep' },
    offer: "Nobody ever told the Keep's garrison they could stand down. So they haven't. Fifteen of them, whoever you meet in there. They have been on watch a very long time, and I think even a short rest would be a mercy.",
    done: "They will be back on the wall by morning. But they had tonight. I light a candle for the watch every week. It will be a little easier to light this time.",
    reward: { exp: 0.9, gold: 200, item: 3, slot: 'helm' },
  },
  r_scarabs: {
    giver: 'pip', level: 50, name: 'Shiny Backs', goal: { kill: 12, enemy: 'scarab' },
    offer: "Bram says there's beetles in the Dunes as big as a handcart, with backs like mirrors. He says it like it's a bad thing. Could you... if you have to fight twelve of them anyway... could you bring me back a bit of shell? Just a little bit. To look in.",
    done: "It IS like a mirror! I can see up my own nose. ...I look like my da a bit. Around the eyes. Nobody told me that. Here, this was in my pocket, you have it.",
    reward: { exp: 0.9, gold: 240, item: 3, slot: 'ring' },
  },
  r_coals: {
    giver: 'bram', level: 56, name: 'A Cart of Nails', goal: { kill: 16, map: 'dunes' },
    offer: "The Sunscar road was the trade road, once. I had a cart of nails on it the night the light came down: four thousand, hand-cut, paid for in advance. Clear sixteen of whatever walks that road now. I'm not expecting the nails back. I'd just like to think the road was open for an afternoon.",
    done: "Sixteen, and the road was clear? For how long? ...An hour. Well. An hour's an hour. Somebody could have got a cart through in an hour, if there was anybody left to drive one. Here. Made with the nails I didn't send.",
    reward: { exp: 1, gold: 280, scrap: 50, item: 4, slot: 'weapon' },
  },
  r_mushrooms: {
    giver: 'pip', level: 64, name: 'The Wood That Glows', goal: { kill: 20, map: 'hollow' },
    offer: "Is it true the mushrooms in the Hollow are bigger than houses and they glow? Wren says I'm never to go. So you go, and count twenty of whatever's in there, so I know how many things there are that I'm not allowed to see.",
    done: "Twenty! And they were all horrible? ...Good. I mean, not good. I mean I don't mind not going now. Did it really glow, though? Say it glowed.",
    reward: { exp: 1, gold: 330, item: 4, slot: 'boots' },
  },
  r_colossus: {
    giver: 'bram', level: 67, name: 'A Long Way From the City', goal: { kill: 10, enemy: 'golem', map: 'hollow' },
    offer: "Those walking statues have got as far as the Hollow now. Same stonework as the ones in the Dunes: Asterfell's, with nowhere to stand. Ten of them. Break them clean, at the joints, the way you'd want it done to something you'd made yourself.",
    done: "Clean breaks? Good. Whoever cut that stone meant it to hold up a roof over somebody's supper, not go wandering about under mushrooms. Take this. Wear it somewhere dry.",
    reward: { exp: 1, gold: 360, scrap: 60, item: 4, slot: 'chest' },
  },
  r_wind: {
    giver: 'bram', level: 76, name: 'The Wrong Side of the Wind', goal: { kill: 12, enemy: 'knight', map: 'spire' },
    offer: "There are knights above the Keep as well. Don't ask me how they got past the gate; I'd guess they went up with her before it shut. A man in full plate, on those cliffs, in that storm. Twelve of them. They've been leaning into that wind for nineteen years.",
    done: "Plate rusts fast in weather like that. Theirs hasn't. Nothing up there is allowed to wear out. I'm a smith, and I can't tell you how wrong that is. Here.",
    reward: { exp: 1, gold: 420, scrap: 70, item: 4, slot: 'helm' },
  },
  r_followed: {
    giver: 'pip', level: 78, name: 'They Followed Somebody', goal: { kill: 12, enemy: 'wolf', map: 'spire' },
    offer: "There's wolves up on the Cliffs too. The same sort as the pass. I think they followed somebody up. Dogs do that. They don't know when to stop following. Could you make twelve of them stop? Gently, if there's a gently.",
    done: "Was there a gently? ...You don't have to say. I'm going to tell myself they found who they were looking for. You can tell yourself that too if you want.",
    reward: { exp: 1, gold: 400, item: 4, slot: 'ring' },
  },
  r_embers: {
    giver: 'odile', level: 85, name: 'Something for the Fever', goal: { kill: 15, map: 'maw' },
    offer: "There is a fever in the lower houses, and the one thing that still breaks it is a grey moss that grows only on the warm black slopes of the Maw. I cannot send anyone up there as it is. Clear fifteen of whatever is on those slopes, and I can. I would not ask if a child's breathing did not depend on it.",
    done: "They were up and back before the things had found their feet again, with two full baskets. The little one's fever broke before I had even finished the mixing. You will never meet her. I wanted you to know anyway.",
    reward: { exp: 1, gold: 520, item: 5, slot: 'boots' },
  },
  r_oathbound: {
    giver: 'bram', level: 88, name: 'My Mark on the Rivets', goal: { kill: 12, enemy: 'knight', map: 'maw' },
    offer: "The knights in the Maw are wearing my rivets. Garrison issue, every one stamped with my mark, so that if a strap failed they'd know whose door to kick. No strap's failed in nineteen years. I wish one would. Twelve of them.",
    done: "Still holding, were they? Every rivet? ...I used to be proud of that. Take this one. I've left the mark off it.",
    reward: { exp: 1, gold: 560, scrap: 90, item: 5, slot: 'chest' },
  },
  r_prayers: {
    giver: 'odile', level: 95, name: 'The Last of the Prayers', goal: { kill: 12, enemy: 'shaman', map: 'sanctum' },
    offer: "A few of the chaplains went all the way up with her, to the Sanctum itself. They are still saying the office up there, the same psalm, over and over. Twelve of them. Let them reach the end of it for once.",
    done: "Did they stop? Even for a breath? ...Then somewhere up there a psalm got finished tonight. I shall say the amen for them. They would want someone to.",
    reward: { exp: 1, gold: 650, item: 5, slot: 'helm' },
  },
  r_keystones: {
    giver: 'bram', level: 97, name: 'Holding Up the Sky', goal: { kill: 10, enemy: 'golem', map: 'sanctum' },
    offer: "The biggest stonework the city ever raised went up to the Sanctum, to hold the roof over her. Now it walks about. Ten of them. I don't like to think what's holding that roof up these days, and I'd sooner it wasn't them.",
    done: "Ten down and the roof's still on? Then it was never them holding it. Something else is. Don't tell me what. Take the best thing on the bench and go on up.",
    reward: { exp: 1, gold: 700, scrap: 110, item: 5, slot: 'weapon' },
  },

  // --- Pip --------------------------------------------------------------------
  scarf: {
    giver: 'pip', level: 3, name: 'Red Scarf', goal: { kill: 8, enemy: 'grunt', map: 'greenwood' },
    offer: 'My da\'s out on the Greenwood road. He\'s got a red scarf on. He doesn\'t know me anymore. Could you... make him lie down for a bit? He looks so tired.',
    done: 'Did he look peaceful? ...Okay. Thank you. I\'ll go and wave at him tomorrow. From far away. Here, I found this. You can have it.',
    reward: { exp: 0.8, gold: 30, item: 2, slot: 'ring' },
  },
  // (1.20) the Special Quest that brings the Wishkin
  wishkin: {
    giver: 'pip', level: 4, after: 'scarf', special: true, name: "The Bunny That Wasn't", goal: { kill: 6, enemy: 'grunt', map: 'greenwood' },
    offer: "There's a bunny out on the Greenwood road. A white one. Only sometimes it isn't a bunny. It's a little light, or a fox, and then it's a bunny again. The Husks scare it. If you chase a few of them off, I think it'll come to you. It won't come to me. I tried.",
    done: "It came! It followed you right up to the gate. Look, now it's a little light. ...It likes you. Wren says it's a wish that hasn't decided what to be yet. It's yours, I think. You should give it a name.",
    reward: { exp: 0.4, gold: 20, wishkin: true },
  },
  // (1.73) for a hero who met the Wishkin in the opening (sim/opening.js): Pip keeps his part in its story
  kinshape: {
    giver: 'pip', level: 4, after: 'scarf', needKin: true, side: true, name: 'Shapes in the Grass', goal: { kill: 6, enemy: 'grunt', map: 'greenwood' },
    offer: "Your bunny was a little light last night! Over the well, for ages. Wren says a wish learns shapes from what it sees. Take it out on the Greenwood road and let it see things. Chase a few Husks off. I bet it learns something.",
    done: "It was a light again, the whole way back, wasn't it? Wren says it's still choosing. I hope it stays a bunny mostly. ...You can pick what shape it wears, you know. In your Inventory, where your looks are. And its name. It likes its name.",
    reward: { exp: 0.4, gold: 20 },
  },
  wolves: {
    giver: 'pip', level: 44, name: 'Something Howling', goal: { kill: 10, enemy: 'wolf' },
    offer: 'I can hear them at night, up on the pass. Da used to say wolves only howl when they\'ve lost someone. They\'ve been howling since before I was born.',
    done: 'It was quiet last night. I didn\'t like it as much as I thought I would. Is that weird?',
    reward: { exp: 0.9, gold: 150, item: 3, slot: 'boots' },
  },
};
// (1.24) Job Advancement: one for each subclass, from its master. Open at Wishborne 1000 (the cap) in that subclass;
// done by beating a Nightmare boss wagered at least TRIAL.wager ranks over your measure, as it (world.js bossRewards).
for (const [spec, j] of Object.entries(JOBS)) {
  const M = NPCS[j.master], T = (M.trials && M.trials[spec]) || {};
  QUESTS[`job_${spec}`] = { giver: j.master, level: 100, job: spec, name: `Job Advancement: ${j.name}`, goal: { nmTrial: TRIAL.wager }, offer: T.offer, done: T.done, reward: { job: spec } };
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
export const QUEST_CATS = {
  main: { name: 'Main Story', icon: '✦', note: 'Follow these to see what happens next, and to reach new places.' },
  feature: { name: 'New Content', icon: '✚', note: 'Unlocks something new (a mode, a place, a system). Worth doing once.' },
  story: { name: 'Side Story', icon: '❖', note: 'Someone\'s own story, often with a choice. For the telling, and good rewards.' },
  side: { name: 'Side Quest', icon: '!', note: 'Experience and rewards. Safe to skip.' },
  repeat: { name: 'Repeatable', icon: '↻', note: 'Can be done again for rewards.' },
  special: { name: 'Special Quest', icon: '★', note: 'Brings you something special to keep (a companion). Worth doing early.' }, // (1.20)
  job: { name: 'Job Advancement', icon: '⚜', note: 'Your subclass\'s master tests you, and you advance: a new name, stronger key skills, and the Wishborne cap lifted.' }, // (1.24)
};
const FEATURE = new Set(['ringglass', 'ringlast', 'havengrows', 'anvil']); // (1.28) The Anvil opens a feature
export function questCat(q) {
  if (!q) return 'side';
  if (q.repeat) return 'repeat';
  if (q.job) return 'job'; // (1.24)
  if (q.special) return 'special'; // (1.20)
  if (FEATURE.has(q.id)) return 'feature';
  if (q.giver === 'wren' || q.act3 || q.ch2 || ['survey', 'breath', 'deep3', 'deep4', 'deep5'].includes(q.id)) return 'main'; // (1.7) and Chapter 2's
  if (q.side) return 'story';
  if (q.id === 'scarf') return 'story';
  return 'side';
}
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
  l2_dusk: { giver: "sorrel", level: 100, ch2: true, after: "l_letter", name: "Where the Birds Won't Sing", goal: {"sign": "l2_hollow"}, offer: "You remember the hollow in the glade? Where they found you, where the birds won't sing? I've been going back every evening, because I'm stubborn and because I have no social life.\n\nAt dusk the air there goes thin. Last night I could see a line in it, like a hinge.\n\nI think it opens for you, not for me. Will you go and stand there when the sun goes down? I'll be behind you. Quite far behind you.", done: "A wall of white stone. A door. Your face when you saw it.\n\nI've been writing \"the tear is a wound on you\" in my notebook for a year as a joke. I'd like it to go back to being a joke, please.\n\nWe're not going in tonight. Rowan's orders. Tomorrow, all of us.", reward: {"exp": 0, "gold": 40000, "keys": 6, "tickets": 8, "dust": 30} },
  l2_keep: { giver: "sorrel", level: 100, ch2: true, after: "l2_dusk", name: "The Keep That Isn't There", goal: {"reach": "palekeep"}, offer: "It's on no map of Lacuna. It isn't there by day. It casts a shadow facing the wrong way.\n\nThessaly has given it a name for her reports: the Pale Keep. She's very proud of it.\n\nThe Waygate can find it now. I asked it nicely. Go in. We'll be right behind you.", done: "You walked straight up the steps without looking. You stepped over the third one, the cracked one, before any of us had seen it.\n\nThis is your house, isn't it.\n\n...It's all right. You don't have to know. I'm writing it down for you, for when you do.", reward: {"exp": 0, "gold": 42000, "keys": 6, "tickets": 8, "dust": 30, "item": 6} },
  l2_apart: { giver: "juni", level: 100, ch2: true, after: "l2_keep", name: "What Comes Apart", goal: {"kill": 16, "enemy": "unwoven"}, offer: "The thread people. Sorrel calls them the Unwoven. I call them really, really sad.\n\nThey're not angry. Ilse watched one for an hour. It was trying to do up a button it doesn't have anymore. But when we get close they come apart and fight, like they can't help it.\n\nSixteen of them, Rowan says, to clear a path to the inner doors. I'll count. I'm good at counting.", done: "Sixteen. Every one of them made a little sound when it came apart. Like a sigh.\n\nI'm not crying. There's thread in my eye. There's thread everywhere in here.\n\nThe inner doors are clear. There's somebody standing in front of them. He hasn't moved since we got here.", reward: {"exp": 0, "gold": 44000, "keys": 6, "tickets": 8, "dust": 32, "skein": 60} },
  l2_seneschal: { giver: "rowan", level: 100, ch2: true, after: "l2_apart", name: "No Name at the Door", goal: {"kill": 1, "boss": "seneschal"}, offer: "He's tall, he's made of thread, and he's holding a staff like it's the most important job in the world. Juni tried to say hello. He asked her name, she told him, and he said she wasn't expected.\n\nThen he looked past her, at you. He asked for yours.\n\nWe all know you don't have one. Whatever he does when you can't answer, we'll be right there. Stay clear of his threads. If one catches you, run until it snaps.", done: "He knelt. Did you see? After all that, he knelt to you, and he said one word. \"Highness.\"\n\nThen he said, \"You're late. She is still waiting.\" And he came apart, like the others.\n\nI don't know what to do with that. I don't think you do either. Let's get you out of here and get some food in you. Then we'll think.", reward: {"exp": 0, "gold": 60000, "keys": 8, "tickets": 10, "dust": 40, "item": 6, "skein": 120} },
  l2_loom: { giver: "sorrel", level: 100, ch2: true, after: "l2_seneschal", name: "The Loom", goal: {"weave": true}, offer: "Behind the doors he guarded there's a loom the size of a house. One of its threads runs straight into you. I checked three times, with three different lamps.\n\nWhen you touched it, you remembered how to hold your sword. Not strength. Lacuna's rule still holds: nobody gets more than they're born with. Technique. Something someone taught you, a long time ago.\n\nThe Loom gives those threads back. Take one, weave it into how you fight, and tell me what it feels like. (Open your gear and choose the Loom.)", done: "A thread of how you used to fight, back in your hands. And more than that: you said your Step feels longer. Like the strings it walks on go further now.\n\nThe Loom can lengthen it. Give it the threads you don't need, unravel them for skeins, and the Step will reach further and land harder.\n\nThe others think you've learned something. I think you've remembered something. I'm right, but it's nice of them.", reward: {"exp": 0, "gold": 50000, "keys": 6, "tickets": 8, "dust": 36, "skein": 150, "thread": "boss"} },
  l2_archive: { giver: "thessaly", level: 100, ch2: true, after: "l2_loom", name: "The Drowned Archive", goal: {"signs": ["l2_rec1", "l2_rec2", "l2_rec3"], "what": "of the old records"}, offer: "The man of thread called you Highness. I'd like to know whose highness.\n\nThe Crown's old archive went under Brightwater's lake in the great flood. Everyone forgot about it. The Ninth Hand didn't. I sent someone in last spring. They came back saying \"someone's been reading here\" and wouldn't say anything else.\n\nThree records: the old register, the last ledger of the house that lost the throne, and whatever is in the locked case. Read them. Don't drink the water.", done: "The Quintaines. Of course it's the Quintaines.\n\nForty years ago they lost the throne. Their last heir read a two at the Glass and vanished. And now someone wants a door that is \"a child of wishes\", to reach whatever made the old gods.\n\nThe Unbound's mark is a ring with a gap in it. Under it, on every old stone, a crown with five points. I've been staring at it for a year. I'm embarrassed.", reward: {"exp": 0, "gold": 55000, "keys": 8, "tickets": 10, "dust": 40, "item": 6, "skein": 80} },
  l2_ink: { giver: "corve", level: 100, ch2: true, after: "l2_archive", name: "Ink in the Water", goal: {"kill": 14, "enemy": "inkwraith", "map": "archive"}, offer: "Thessaly tells me nothing and I like it that way. But the Guild has a contract for the archive: something is eating the ink. Pages coming out blank. The ink rises out of the water and walks.\n\nFourteen of those things, and the board pays. And while you're there, look at what's been read lately. The Guild would like to know who else has a library card.", done: "Fourteen, and the ink's lying still again. Good.\n\nThe pages that went blank? All about the same thing. The door, the drinking, the crown that doesn't end. Someone came to read them, then let the ink eat them so nobody else could.\n\nYou're on the Guild's books as rank D now. The Glass still says three. I enjoy writing both down.", reward: {"exp": 0, "gold": 55000, "keys": 8, "tickets": 10, "dust": 40, "skein": 100} },
  l2_follow: { giver: "rowan", level: 100, ch2: true, after: "l2_ink", name: "They Followed Us In", goal: {"kill": 4, "enemy": "spindle", "map": "palekeep"}, offer: "Juni saw them first. Knights in black and violet, inside the Pale Keep. Unbound. They came in behind us through the hollow, while we were busy with the archive.\n\nThey call themselves Spindle Knights. They're cutting the Loom's threads and carrying them off.\n\nFour of them. Hit them hard, and stay behind me when they rush. That's not me worrying. That's an order. ...It's also me worrying.", done: "Four. The last one said something before it went down: \"The Regent is already at the throne.\"\n\nThere's a throne room at the top of the keep. None of us has been up there. Its doors were shut.\n\nThey're open now.", reward: {"exp": 0, "gold": 60000, "keys": 8, "tickets": 10, "dust": 42, "item": 6, "skein": 120} },
  l2_regent: { giver: "thessaly", level: 100, ch2: true, after: "l2_follow", name: "The Regent of Ash", goal: {"kill": 1, "boss": "regent"}, offer: "Maelis Quintaine. The heir who read a two, who walked out of the records forty years ago. She leads the Unbound. She has always led the Unbound.\n\nShe's in the Pale Keep's throne room, sitting on a throne that isn't hers, waiting for you. She'll try to bind you with thread, and she'll try to take what lets you step between things. If she gets her hand on your gauge, parry her and take it back.\n\nI'd go myself. I'm not good enough, and she knows that. She's waiting for you because she thinks you are.", done: "She's gone. Not dead. Gone, into the door, and she took a thread of you with her. I saw it come out of your chest like a hair caught on a nail.\n\nSorrel's furious. Ilse wants to look at you right now. Juni's asking if you're all right every half minute. Rowan hasn't said a word. He's standing between you and the door.\n\nYou've got a home with no name and a name nobody will tell you. And now someone has a piece of you on the other side.\n\nWe'll get it back. That's not a promise from the Ninth Hand. That's from me.\n\n(End of Chapter 2, Act II.)", reward: {"exp": 0, "gold": 90000, "keys": 12, "tickets": 14, "dust": 60, "item": 6, "skein": 200, "thread": "regent"} },
  l2_library: { giver: "sorrel", level: 100, side: true, after: "l2_archive", name: "Sorrel's Library", goal: {"signs": ["l2_book1", "l2_book2", "l2_book3"], "what": "of the books worth saving"}, offer: "Thessaly said the Hand has a library. She did NOT say it was underwater.\n\nThere are three books in the archive I'd give a finger for. One of my less useful fingers. A cookbook with notes in the margins, a treatise on why sand stands up, and a child's spelling book someone kept for a very long time.\n\nFind them. Carry them flat. I'll dry them page by page if it takes me a year.", done: "\"A pinch of patience.\" I'm going to embroider that on something.\n\nThe treatise is blank, which is the most honest science book I've ever owned.\n\nAnd the spelling book. CROWN, over and over. Whoever she was, she practised that word until it was all she knew how to spell.\n\nThank you. I mean it. Here: skeins. I've been unravelling my socks. Don't tell Ilse.", reward: {"exp": 0, "gold": 40000, "keys": 5, "tickets": 7, "dust": 30, "skein": 100} },
  l2_dance: { giver: "juni", level: 100, side: true, after: "l2_seneschal", name: "The Last Dance", goal: {"sign": "l2_ballroom"}, offer: "There's a ballroom in the Pale Keep with thread people dancing in it. They're coming apart a bit more every time they turn.\n\nI don't want to fight them. I just want somebody to watch. It feels like somebody should.\n\nWill you go? I'll come too. I'll stand at the back.", done: "They finished. Did you see? The music stopped and they bowed, all of them, to the doorway where you were standing. Then they just let go, all at once, and the thread floated up like snow going the wrong way.\n\nThat was the saddest, prettiest thing I've ever seen. I'm going to need a minute. And a biscuit.", reward: {"exp": 0, "gold": 38000, "keys": 5, "tickets": 6, "dust": 28, "skein": 60, "thread": "elite"} },
  l2_loose: { giver: "corve", level: 100, side: true, repeat: true, after: "l2_loom", name: "Loose Threads", goal: {"kill": 25, "enemy": "unwoven"}, offer: "The Guild's had a run of strange complaints: thread in the river, thread in the bread, a horse wearing a white scarf it definitely didn't own.\n\nIt's coming from the Pale Keep. Twenty-five of the Unwoven, and the board pays in whatever you like. I've heard you like skeins.", done: "Paid in full. The horse has given the scarf back. Come back when the board fills up again. It always does.", reward: {"exp": 0, "gold": 20000, "keys": 2, "tickets": 3, "dust": 20, "skein": 150, "thread": "elite"} },
});
Object.assign(MOMENTS, {
  "l2_dusk:ready": [["", "The sun touches the trees. The hollow goes quiet, quieter than quiet, and the air in front of you folds like cloth."], ["", "White stone, all at once. A wall, a tower, a door standing open. Inside: a cold hall, and a smell of a fire long gone out."], ["sorrel", "Nobody move. Nobody breathe. Nobody... you're walking towards it. Of course you are."], ["juni", "Wait! Wait for us! Rowan, they're going in!"], ["rowan", "Not tonight. Come back. Please. Tomorrow, all of us, with lamps."]],
  "arrive:palekeep": [["", "White stone under your feet. Thread hanging from every arch, moving very slightly, like breath."], ["", "Somewhere deep inside, a music box is playing a tune you don't know. You find that you're humming it."]],
  "l2_seneschal:start": [["", "He stands before the inner doors, tall and patient, a staff of white wood in his hands. His face is thread. His voice is very kind."], ["", "\"Name yourself at the door.\""], ["", "You open your mouth. Nothing is there. There has never been anything there."], ["", "\"Then you are not expected.\" The threads of his sleeves lift, and reach for you."]],
  "l2_seneschal:ready": [["", "The Seneschal sinks to one knee. His threads are loose now, and drifting. He bows his head to you, very low."], ["", "\"Highness. You're late.\" A breath. \"She is still waiting.\""], ["", "He comes apart, all at once, and the doors behind him swing open on their own."], ["juni", "Highness? HIGHNESS? Did everyone hear that? Rowan, did you hear that?"], ["ilse", "Let me see you. ...You're shaking again. That's allowed. It's still allowed."]],
  "l2_loom:ready": [["", "The thread settles into you. Your hands remember a grip, a turn of the wrist, a lesson in a courtyard of white stone."], ["", "And the strings you walk when you Step go a little further than before. Into the dark, and out the other side."], ["sorrel", "Technique, not power. Remembered, not given. I'm writing that down and underlining it."]],
  "l2_regent:start": [["", "The throne room is open to the sky. Ash is falling, very gently, on a throne of white stone. A woman in grey sits on it as if she was born there."], ["", "\"So you're the door.\" Maelis Quintaine looks you over, the way you look at a key. \"Smaller than I hoped. They always are.\""], ["", "\"I read a two, you know. They laughed. Then they took my mother's crown and called it peace.\""], ["", "\"Behind you is what made the old gods. I don't want to be a god. I just want them to stop laughing.\" She stands. \"Hold still.\""]],
  "l2_regent:ready": [["", "Maelis staggers. She doesn't fall. She laughs, and puts her hand flat against your chest, and pulls."], ["", "Something comes out of you like a hair caught on a nail: one bright thread, long and thin. She winds it round her finger."], ["", "\"That will do.\" Behind the throne the air folds open. She steps backwards through it, still smiling, and is gone."], ["rowan", "Hounds! On me! ...She's gone. She's gone. Are you hurt? Look at me. Are you hurt?"], ["sorrel", "She took a thread. Of you. Out of you. I don't know what that means, and I hate not knowing what that means."]],
});
NPCS.rowan.greetBy = [...(NPCS.rowan.greetBy || []), ...[["l2_seneschal", "Morning. I've been calling you 'the stranger' for a year. I'm not calling you Highness. Unless you want me to. Do you want me to? ...No. Good. What do you need?"], ["l2_regent", "I keep looking at the door. Every time I blink, I check it's shut. What do you need?"]]];
NPCS.ilse.greetBy = [...(NPCS.ilse.greetBy || []), ...[["l2_keep", "You came back from that keep with dust on your boots that isn't from anywhere in Lacuna. Sit. Let me look at you."], ["l2_regent", "Let me see where she pulled it. ...There's no mark. Nothing. I don't like that more than if there were."]]];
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
  l3_door: {"giver": "sorrel", "level": 100, "ch2": true, "after": "l2_regent", "name": "The Door Won't Shut", "goal": {"sign": "l3_doorsign"}, "offer": "Maelis went through the door behind the throne, and it hasn't closed since. We've tried. Rowan tried quite hard, and then pretended he hadn't.\n\nI have a theory, and I hate it. The door is open because part of you is on the other side. The thread she took.\n\nGo and put your hand on it. If I'm right, it'll know you. If I'm wrong, I'll eat a page of my notebook. A small page.", "done": "It knew you. Of course it knew you.\n\nSo: a door that stays open as long as a piece of you is through it. Which means the only way to shut it is to go and get that piece back.\n\nI'm keeping my notebook. Every page of it. Rowan's going to want to talk to you.", "reward": {"exp": 0, "gold": 60000, "keys": 8, "tickets": 10, "dust": 40, "skein": 120}},
  l3_through: {"giver": "rowan", "level": 100, "ch2": true, "after": "l3_door", "name": "Through", "goal": {"reach": "seam"}, "offer": "Sorrel says the door won't close until you get back what Maelis took. I've been thinking about it all night and I can't find a way round that.\n\nSo here's how it goes. The Hounds go through together, or nobody goes. You don't step one foot past that door before I do.\n\n...That's not me worrying. Fine. It is. Walk with me.", "done": "Everything's stopped. The ash. The fire. Those people. It's like walking into a painting somebody forgot to finish.\n\nStay close. If anything here starts moving, I want to see it before it sees you.", "reward": {"exp": 0, "gold": 62000, "keys": 8, "tickets": 10, "dust": 40, "item": 6, "skein": 120}},
  l3_held: {"giver": "ilse", "level": 100, "ch2": true, "after": "l3_through", "name": "Held Still", "goal": {"kill": 18, "enemy": "stilled"}, "offer": "I sat with one of the people here for an hour. I listened for a heartbeat. There was one. Just one, and then nothing, and then another, a long time later.\n\nThey're not dead. They're waiting for the next second, and it never comes. When we go near, it's like it hurts them, and they lurch at us.\n\nWhen you strike them, their second finally arrives. They finish what they were doing, and they rest. Eighteen of them, between here and the clock. Be gentle with them. As gentle as you can be with a sword.", "done": "One of them finished a sentence. Out loud, after who knows how long. \"...and then we'll go home.\" Then she lay down and closed her eyes.\n\nI'm all right. I'm a healer. I've seen people rest before.\n\nI've just never been this glad about it.", "reward": {"exp": 0, "gold": 64000, "keys": 8, "tickets": 10, "dust": 42, "skein": 140}},
  l3_clockless: {"giver": "juni", "level": 100, "ch2": true, "after": "l3_held", "name": "Every Moment at Once", "goal": {"kill": 1, "boss": "clockless"}, "offer": "There's a thing in the middle of the Seam with a clock where its face should be. No hands on the clock. No numbers. It just stands there going tick. Tick. TICK.\n\nI counted. Every five seconds. And whenever it swings at you, the swing doesn't happen. It just waits, glowing on the floor, until the tick. Then everything happens at once!\n\nSo don't watch the arm. Watch the floor, and count with me. And the moment it ticks, hit it as hard as you can: it has to wind itself back up. I'm very good at counting.", "done": "It stopped ticking. And then, all over the Seam, really quietly, I heard all the other clocks start.\n\nThat was you. That was us! Did you hear them?\n\nI'm going to remember that sound forever. Tick. Tick. In a nice way now.", "reward": {"exp": 0, "gold": 80000, "keys": 10, "tickets": 12, "dust": 50, "item": 6, "skein": 200, "thread": "boss"}},
  l3_patterns: {"giver": "sorrel", "level": 100, "ch2": true, "after": "l3_clockless", "name": "Patterns", "goal": {"pattern": true}, "offer": "I finished my chart. The very important chart. You may now see the chart.\n\nWhen you weave the same kind of thread onto two of your skills, they start talking to each other. Two keen threads make all of you a little keener. Put the same kind on all four, and it becomes a habit, a whole way of fighting.\n\nTechnique has a shape. I'm calling it a Pattern. Weave one and tell me if I'm right. (The Loom shows your Patterns. Green means it's on.)", "done": "I'm right! I'm so rarely right this quickly. Let me enjoy it.\n\nAlso: the Loom will mend now, if you ask it. Three threads you don't need, the same rarity, and some Skeins, and it twists them into one better one. I did that to three of my socks. It worked. The socks are gone, but it worked.", "reward": {"exp": 0, "gold": 60000, "keys": 8, "tickets": 10, "dust": 40, "skein": 160, "thread": "elite"}},
  l3_fire: {"giver": "thessaly", "level": 100, "ch2": true, "after": "l3_patterns", "name": "What the Fire Was", "goal": {"signs": ["l3_officials", "l3_bed", "l3_light"], "what": "of the held moments"}, "offer": "The Ninth Hand has one rule for old places. Don't just fight through them. Read them.\n\nThe Seam isn't a place. It's one day, held still. Votum's last day. And if it's held, then everything that happened on it is still there to see.\n\nThree moments, Juni says, that the light seems to gather around. Look at them. Then come and tell me what you saw. Take your time with it.", "done": "Grown-ups at a door, wanting. A small bed, empty. And light coming down a mountain, with nobody running.\n\nI know that story. Pieces of it, from the Drowned Archive, in pages the ink hadn't eaten yet. The court wanted the heir gone, so badly that the wanting itself made the child sick. And somebody made a wish to save them.\n\nYou don't need to say anything. I'm just going to stand here a moment, if that's all right.", "reward": {"exp": 0, "gold": 66000, "keys": 8, "tickets": 10, "dust": 44, "item": 6, "skein": 140}},
  l3_knights: {"giver": "corve", "level": 100, "ch2": true, "after": "l3_fire", "name": "Knights in the Seam", "goal": {"kill": 10, "enemy": "spindle", "map": "seam"}, "offer": "Maelis didn't go through alone. Ten of her Spindle Knights followed her in, and they're guarding the way to the last of it, wherever that is.\n\nThe Guild doesn't take contracts in places that aren't on any map. I've made an exception. I've made several, today.\n\nTen. Then the road's yours.", "done": "Ten, and the way's open. There's one moment left at the far end of the Seam. The knights called it the Last Moment, like it was a place.\n\nShe's in there. Rowan's already standing by the door, very politely not going through it without you.", "reward": {"exp": 0, "gold": 70000, "keys": 8, "tickets": 10, "dust": 46, "item": 6, "skein": 160}},
  l3_maelis: {"giver": "rowan", "level": 100, "ch2": true, "after": "l3_knights", "name": "The Last Moment", "goal": {"kill": 1, "boss": "threadbearer"}, "offer": "She's in there with your thread wound round her finger. Sorrel thinks she can stop time with it. Your Step, stolen and turned round.\n\nIf she stops time on you, you won't be able to move. Don't panic. Wait for it to start again and parry the instant it does. And if your Step's ready, Sorrel thinks you can Step right inside her stopped moment, and cut it open from the inside.\n\nI tried to go in first. I couldn't. The Last Moment only lets in the one it's waiting for, and that isn't me. I hate it. I'll be at the door the whole time. Go and get it back.", "done": "You've got it back. I can see it. You're standing the way you used to stand, before she took it.\n\nAnd the woman at the end, in white and gold. You don't have to explain. I saw your face.\n\nWe'll find a way to her. All of us, together. That's not a promise from the Ninth Hand. That's from me.\n\n(End of Chapter 2, Act III.)", "reward": {"exp": 0, "gold": 110000, "keys": 14, "tickets": 16, "dust": 70, "item": 6, "skein": 300, "thread": "regent"}},
  l3_mended: {"giver": "ilse", "level": 100, "side": true, "after": "l3_patterns", "name": "Mended", "goal": {"mend": true}, "offer": "Sorrel says the Loom can mend now. Three loose threads, twisted into one stronger one.\n\nI'd like to see that. All my life I've stitched things back together, and it's never once come out stronger than it started.\n\nMend something, and show me?", "done": "Stronger than it started. Look at that.\n\nThank you. I think I needed to see something come back better today.", "reward": {"exp": 0, "gold": 40000, "keys": 5, "tickets": 7, "dust": 30, "skein": 120, "thread": "elite"}},
  l3_clocks: {"giver": "corve", "level": 100, "side": true, "repeat": true, "after": "l3_clockless", "name": "Stopped Clocks", "goal": {"kill": 25, "enemy": "stilled"}, "offer": "The Seam keeps catching people's seconds and holding on to them. Every one you let go makes it a little quieter in there.\n\nTwenty-five of the Stilled, and the board pays in Skeins and thread. It always has a few more.", "done": "Paid in full. Come back when the board fills up. In the Seam, it always does.", "reward": {"exp": 0, "gold": 22000, "keys": 2, "tickets": 3, "dust": 22, "skein": 180, "thread": "elite"}},
});
Object.assign(MOMENTS, {
  "l3_door:ready": [["", "You put your hand flat on the door. It's warm, and it shivers, very slightly, like a cat being stroked."], ["", "Through the gap, a bright line hangs in the air: thin as a hair, the colour of your Step."], ["sorrel", "It knows you. I was right. I'm going to be insufferable about it later, but not now."]],
  "arrive:seam": [["", "Stone the colour of old paper. Fire caught mid-flicker in every lamp. Ash hanging in the air like a held breath."], ["", "People everywhere, stopped in the middle of things: a step, a word, a hand reaching for a door."], ["", "Somewhere far ahead, very slowly: tick."], ["rowan", "Hounds. Nobody touch anything. ...Juni. Juni, put it down."], ["juni", "It was just a leaf! It was floating! ...Sorry."]],
  "l3_clockless:start": [["", "It turns towards you without turning, the way a clock face is always facing you."], ["", "No hands. No numbers. Only the sound: tick. And around you, on the floor, small lights begin to fill."], ["juni", "Don't watch its arms! Watch the floor! One... two... three..."], ["juni", "And right after it ticks, hit it! It has to wind itself back up, and it can't do anything while it does!"]],
  "l3_clockless:ready": [["", "The Clockless stops between two ticks. Its brass face cracks down the middle, quietly, like ice on a pond."], ["", "And all across the Seam, faintly, the other clocks start again."], ["juni", "Do you hear that? DO YOU HEAR THAT?"], ["ilse", "We hear it, Juni. We hear it."]],
  "arrive:lastmoment": [["", "The last held moment of all is very quiet. The ash here doesn't hang. It shines."], ["", "At the far end, a woman in white and gold stands with her eyes shut and both hands raised, as if holding shut a door the size of the sky."]],
  "l3_maelis:start": [["", "Maelis stands between you and the woman in white and gold, winding your thread round and round her finger."], ["", "\"Do you know what this is? It's the Step. Your Step. With it I can walk between seconds.\" She smiles. \"I've been practising.\""], ["", "\"The wish is long gone, you know. You gave it back. She's held this moment anyway, longer than anyone remembers, with nothing but her own two hands.\" Maelis lifts her hand. \"Let's see how you like being held.\""]],
  "l3_maelis:ready": [["", "Maelis stumbles. Your thread slips off her finger and comes back to you like a sigh: into your chest, warm, and the strings you walk go further than ever."], ["", "She looks past you at the woman in white and gold, and something on her face gives way. \"I only wanted them to stop laughing,\" she says, very quietly."], ["", "Then she steps backwards into the held light, and is still."], ["", "The woman in white and gold doesn't open her eyes. But her hands, very slightly, relax."], ["", "She is still waiting."]],
});
NPCS.rowan.greetBy = [...(NPCS.rowan.greetBy || []), ...[["l3_through", "The Seam, then. I've stopped asking if you're sure. I'm just asking if you've eaten. Have you eaten? What do you need?"], ["l3_maelis", "You've got your Step back. You're standing like you again. I keep noticing. What do you need?"]]];
NPCS.ilse.greetBy = [...(NPCS.ilse.greetBy || []), ...[["l3_held", "When it's quiet I can still hear that one heartbeat. It's not a bad sound. Sit down, let me look at you."]]];
NPCS.juni.greetBy = [...(NPCS.juni.greetBy || []), ...[["l3_clockless", "Tick. Tick. I can't stop doing it. Sorrel says it's a habit now. What's up?"], ["l3_maelis", "She's holding the door closed. The lady at the end. She looks so tired. We're going to help her, right? ...Right. What's up?"]]];
NPCS.sorrel.greetBy = [...(NPCS.sorrel.greetBy || []), ...[["l3_patterns", "The chart has a second page now. Don't ask what's on it. Fine, ask. No, don't."], ["l3_maelis", "All that time, holding one moment. I've been trying to work out how long. The numbers don't make me feel any better. I'm doing them anyway."]]];
NPCS.corve.greetBy = [...(NPCS.corve.greetBy || []), ...[["l3_knights", "The Guild's rules don't cover places that aren't on maps. I've written some. You're in most of them."]]];
NPCS.thessaly.greetBy = [...(NPCS.thessaly.greetBy || []), ...[["l3_fire", "I read about that day in pages the ink had half eaten. I never thought I'd stand in it. Don't mind me."], ["l3_maelis", "Maelis is held now, at the edge of it. Waiting, like everyone else in there. I didn't expect to feel sorry for her."]]];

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
  l4_morning: {"giver": "rowan", "level": 100, "ch2": true, "after": "l3_maelis", "name": "Morning in the Seam", "goal": {"reach": "loosening"}, "offer": "Juni went back through the door this morning, because nobody can stop Juni. She came running back out.\n\nThe ash in the Seam is falling. Slowly, like snow that's forgotten it's allowed to. Something changed in there when you took your thread back.\n\nI want to see it with you before anything else does. Walk with me.", "done": "It's moving. All of it, a little. The fire flickers. The Stilled blink.\n\nAnd there's a sound from the far end, behind her. Like a crowd on the other side of a wall.\n\nStay close.", "reward": {"exp": 0, "gold": 70000, "keys": 8, "tickets": 10, "dust": 46, "skein": 160}},
  l4_steps: {"giver": "juni", "level": 100, "ch2": true, "after": "l4_morning", "name": "Footsteps", "goal": {"kill": 15, "enemy": "remembered"}, "offer": "There are new people out in the Loosening, where the ash is falling. Not the Stilled. These ones move, and they walk exactly where you walked. EXACTLY. I watched one follow your footprints round a pillar twice.\n\nSorrel calls them the Remembered. If one's behind you, don't stop, and don't go back the way you came. Where you've just been is where it hits.\n\nFifteen of them. I'll count.", "done": "Fifteen. You never stopped once! I was so proud I forgot to count properly.\n\nIt was fifteen. Probably sixteen.", "reward": {"exp": 0, "gold": 72000, "keys": 8, "tickets": 10, "dust": 46, "skein": 170}},
  l4_behind: {"giver": "thessaly", "level": 100, "ch2": true, "after": "l4_steps", "name": "The Thing Behind", "goal": {"signs": ["l4_crowd", "l4_wall", "l4_hands"], "what": "of the light at the far end"}, "offer": "Things are coming through from behind her. Small ones, so far. They don't fight like the Unbound, and they don't fight like the Stilled. They fight like they've never had to before.\n\nI want to know what's behind that wall before it knows what we are. There are three places where the light bends, near the far end. Look at them for me.", "done": "A crowd behind a wall. A wall made of her. And her hands, shaking now.\n\nWhatever is back there has been pushing on her for a very long time. And she has been pushing back, the whole time, with nobody to help.\n\nThat last part, at least, we can change.", "reward": {"exp": 0, "gold": 74000, "keys": 8, "tickets": 10, "dust": 48, "item": 6, "skein": 170}},
  l4_first: {"giver": "corve", "level": 100, "ch2": true, "after": "l4_behind", "name": "The First Through", "goal": {"kill": 1, "boss": "orison"}, "offer": "The Guild has a word for the first of anything to get past a wall: a first-through. Something came through whole this morning. Big.\n\nWherever you were standing a moment ago, things fall. It doesn't even look. Rowan says keep walking. I say keep walking and hit it. The board agrees with me.", "done": "First through, first down. The board's paid.\n\nI've written Orison in the ledger, because Thessaly says that's what the old books called it. A prayer. I'd rather it had stayed one.", "reward": {"exp": 0, "gold": 95000, "keys": 12, "tickets": 14, "dust": 60, "item": 6, "skein": 250, "thread": "regent"}},
  l4_fourth: {"giver": "sorrel", "level": 100, "ch2": true, "after": "l4_first", "name": "The Fourth Thread", "goal": {"pattern": 4}, "offer": "When Orison fell, the Loom gave you a fourth place for a thread. I measured it twice.\n\nA Pattern on two skills is a habit. On all four, my very important chart says, it becomes a way of standing.\n\nWeave one kind of thread into all four of your skills. I'd like to see what you look like when you fight in one shape.", "done": "There. You look... settled. Like someone who knows exactly what they're doing, which I have never seen on anyone.\n\nI'm adding a third page to the chart.", "reward": {"exp": 0, "gold": 70000, "keys": 8, "tickets": 10, "dust": 46, "skein": 200, "thread": "elite"}},
});
Object.assign(MOMENTS, {
  "arrive:loosening": [["", "The Seam is moving. Not much. A flame flickers after all this time. A Stilled courtier slowly finishes a step."], ["", "The ash is falling, like late snow. And from the far end, behind the woman in white and gold, comes a sound like a crowd on the other side of a wall."], ["juni", "It's snowing! It's... ash. It's ash snowing. Is that bad? Rowan, is that bad?"], ["rowan", "Stay close. All of you."]],
  "l4_first:start": [["", "It comes through the light at the far end, folding itself out like a letter. It has no face, only a thin ring of light above where one should be. Its hands are pressed together, the way you'd hold them to ask for something."], ["", "Where you stand, it watches. Where you stood, it remembers."], ["corve", "Keep moving. Hit it when you can. That's the whole plan, and I'm very proud of it."]],
  "l4_first:ready": [["", "Orison folds back into the light, hands still pressed together. The sound behind the wall goes quiet for a moment, as if it's listening."], ["", "Far away, on the Loom in the Pale Keep, a fourth string goes taut."], ["sorrel", "Did you feel that? The Loom. Something's opened. I'm going to look. Nobody stop me. ...Somebody come with me."]],
});
NPCS.rowan.greetBy = [...(NPCS.rowan.greetBy || []), ...[["l4_morning", "It's moving in there now. I don't know if that's better. I'm watching it anyway. What do you need?"]]];
NPCS.juni.greetBy = [...(NPCS.juni.greetBy || []), ...[["l4_steps", "I've started walking in circles everywhere, just in case. Ilse says it's very tiring to watch. What's up?"]]];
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
  l4_maelis: {"giver": "ilse", "level": 100, "ch2": true, "after": "l4_fourth", "name": "What Maelis Wanted", "goal": {"sign": "l4_held"}, "offer": "Maelis is still in there, at the edge of the last moment, held like everyone else. I went to look at her. She's not hurt. She's... stuck, mid-thought.\n\nI think she's trying to say something. She knows more about what's behind that wall than any of us. Go and listen. Be kind about it. Whatever she did, she's been very alone for a very long time.", "done": "\"It isn't a god. It's a question. Whoever answers it first.\" And then nothing.\n\nI've been a healer all my life. I know what someone sounds like when they're warning you about something they couldn't stop themselves.\n\nShe didn't finish. Maybe she couldn't. Maybe she didn't want to.", "reward": {"exp": 0, "gold": 70000, "keys": 8, "tickets": 10, "dust": 46, "skein": 170}},
  l4_kept: {"giver": "rowan", "level": 100, "ch2": true, "after": "l4_maelis", "name": "What She Kept", "goal": {"kill": 1, "boss": "weight"}, "offer": "Past the last moment there's a place where she holds the wall. Sorrel calls it Where She Holds, because Sorrel is not good at names. The thing on the other side has started pushing through.\n\nWe don't know what it is. Thessaly doesn't, and she knows everything. It fights with everything we've seen in that keep: threads, the floor coming apart, the ticking, your own footsteps.\n\nBut she's helping. When it shuts itself away, light opens on the floor. Stand in it. That's her, holding the door for you this time.", "done": "It went back through. Not gone. Back.\n\nAnd she opened her eyes. Just for a moment. She looked straight at you.\n\nGo to her. We'll wait here. ...I mean it. We'll wait.", "reward": {"exp": 0, "gold": 120000, "keys": 14, "tickets": 16, "dust": 70, "item": 6, "skein": 300, "thread": "regent"}},
  l4_letgo: {"giver": "rowan", "level": 100, "ch2": true, "after": "l4_kept", "name": "Letting Go", "goal": {"sign": "l4_far2"}, "offer": "She's still there, holding the wall, but she's tired. You can see it from the door.\n\nNobody can tell you what to do. Not me, not Thessaly, not the Ninth Hand. I only know she looked at you, and nobody else.\n\nThere's something on the floor near her. Go and see.", "done": "We waited at the door like I said. We saw the light go out.\n\nWhen it came back, she wasn't there. Nobody saw her go. Juni swears she heard someone laugh, very softly, like they'd been holding their breath for years.\n\nAnd Maelis's footprints, in the ash. They go across the floor to where she stood. And they stop.\n\nThe door behind the throne closed on its own. Thessaly went straight to the archive, and came back very pale. There's a page in the locked case that wasn't there before. She won't tell me what it says.\n\nWe're going home. All of us. That part I'm sure about.\n\n(End of Chapter 2.)", "reward": {"exp": 0, "gold": 150000, "keys": 16, "tickets": 20, "dust": 90, "item": 6, "skein": 400, "thread": "regent"}},
});
Object.assign(MOMENTS, {
  "arrive:holding": [["", "Past the last moment, the floor is pale and bare. In front of you stands the woman in white and gold, eyes shut, arms raised, holding a wall that is made of light, and of her."], ["", "On the other side of it, something leans. Not a face. A weight. The wall bends towards you, very slightly."], ["juni", "(from the door, very quietly) Rowan. Rowan, it's coming through."]],
  "l4_kept:start": [["", "The wall gives, just a little, and something comes through the gap the way smoke comes under a door."], ["", "It has no face. It has hands, a great many, pressed outward, as if it had been pushing for so long it forgot how to do anything else."], ["", "Behind you, the woman in white and gold does not open her eyes. But on the floor near your feet, a pool of light opens. Waiting."]],
  "l4_kept:ready": [["", "The Weight sinks back through the wall, hands last. The wall closes over it, smooth again."], ["", "And the woman in white and gold opens her eyes."], ["", "She looks at you. Only at you. Her mouth moves, and you know the word, though you will never quite be able to say it afterwards."], ["", "Your name."]],
  "l4_letgo:ready": [["", "You pick up the ribbon. When you look up, she's watching you, and her hands are shaking."], ["", "You don't remember deciding. You just say it: you can stop now. It's all right. You can let go."], ["", "She smiles. It's the smile from the painting."], ["", "Then the light goes out, gently, like a breath let go."], ["", "When it comes back, she isn't there."], ["", "Far away, in a room of white stone in the Pale Keep, nobody sees the painting change: the hole is gone. The woman holds a baby in her arms again. Its face is turned away."]],
});
NPCS.ilse.greetBy = [...(NPCS.ilse.greetBy || []), ...[["l4_maelis", "She said it was a question. I keep wondering who asked it. Sit. Let me look at you."]]];
NPCS.ilse.greetBy = [...(NPCS.ilse.greetBy || []), ...[["l4_letgo", "Everyone came home. I counted at the gate, and again at supper. ...Every time, I counted one more than there were. Sit down. Let me look at you."]]]; // (1.12.1)
NPCS.rowan.greetBy = [...(NPCS.rowan.greetBy || []), ...[["l4_letgo", "Morning. Have you eaten? ...No? Me neither. Let's fix that before Ilse finds out. What do you need?"]]];
NPCS.thessaly.greetBy = [...(NPCS.thessaly.greetBy || []), ...[["l4_letgo", "I'm not going to tell you what the page says. Not yet. Partly because I don't understand it. Mostly because I do."]]];
NPCS.juni.greetBy = [...(NPCS.juni.greetBy || []), ...[["l4_letgo", "I definitely heard someone laugh. Definitely! Ilse says it was the wind. There's no wind in there. What's up?"]]];
NPCS.sorrel.greetBy = [...(NPCS.sorrel.greetBy || []), ...[["l4_letgo", "I've started a new notebook. The first page just says \"who answers it first?\" I don't like that it's my handwriting."]]];
// (the id lists above were made before Act II's glimmers and quests were added: bring them up to date)
for (const id of Object.keys(SIGNS)) if (!SIGN_IDS.includes(id)) SIGN_IDS.push(id);
for (const id of Object.keys(QUESTS)) if (!QUEST_IDS.includes(id)) { QUESTS[id].id = id; QUESTS[id].cat = questCat(QUESTS[id]); QUEST_IDS.push(id); }
