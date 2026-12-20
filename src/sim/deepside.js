// (2.14.2) Side quests for the Deep and the Sky Road (levels 158 to 185). Before this, a hero from 160 to 190 had one
// quest a Depth (its boss) and nothing else to do down there but grind: 14 quests across thirty levels, where every
// other band has 11 to 15 a ten. Ko Ko, 20 December 2026: "10x better means literally. including more content players
// care about". Haven's people each have something they want from the bottom of the mountain: a hunt with a twist and
// a piece of writing to find, a Depth at a time, opening once the main story has taken the hero there.
//
// Pure data, as hallquests.js: story.js takes the quests and signs in.

const Q = (o) => ({ deepSide: true, ...o });

export const DEEP_SIDE = {
  // ---- The Ashen Deep (Depth VI, level 160)
  ds_ash: Q({ giver: 'bram', level: 158, after: 'breath', name: 'Old Bellows', goal: { kill: 12, enemy: 'ashwalker', map: 'deep6' }, twist: { kind: 'leader', name: 'Old Bellows', affix: 'volatile' },
    offer: "Them Ashwalkers. You've seen how they swing? Not like a beast. Like a smith. Shoulder first, then the wrist.\n\nSomebody taught them, long before my grandad's grandad, and I'd like to know who. Put twelve down and look at their hands. And there's a big one that breathes like a forge. Old Bellows, I'd call him. He'll go up when he goes, so step back.",
    done: "Burn scars on every palm. Same as mine. Same as every smith that ever lived.\n\nThere was a forge under the ash, and it fed half a city. Tools, hinges, nails for the roofs. They're still working, love. Nobody told them to stop.\n\nHere. Heated through, that, and I'll not take it back.",
    reward: { exp: 0.3, gold: 14000, item: 6, dust: 14 } }),
  ds_ash_read: Q({ giver: 'registrar', level: 159, after: 'breath', name: 'A Mark in the Ash', goal: { sign: 'ds_ash_s' },
    offer: "Aldo is writing a history of the half of Votum nobody remembers. He showed me. It's a short book so far: a title and an apology. He won't leave his shelves, so he's asked me to ask you.\n\nThere's a maker's mark down in the Ashen Deep, cut into an anvil the size of a cart. Copy it for him. Every letter. He says he'll put your name in the front.",
    done: "\"Made to last.\" That's all? I'll take it to him. He'll say it's marvellous, and then he'll say it's awful, and then he'll say it's the whole book.\n\nHe sent this along for you. In advance, he said, because you always come back.",
    reward: { exp: 0.2, gold: 10000 } }),
  // ---- The Drowned Court (Depth VII, level 164)
  ds_court: Q({ giver: 'registrar', level: 162, after: 'deep2', name: 'Glass with Writing on It', goal: { kill: 12, enemy: 'glassbound', map: 'deep7' }, twist: { kind: 'parry', n: 3 },
    offer: "I keep the rolls. Names. Who came, who left, who's buried and where. You'll understand, then, why the Drowned Court troubles me. Every stone, washed blank.\n\nThe Glassbound down there are made of the court's own windows. Some of the panes had names leaded into them. Break twelve and bring me any piece with a letter on it. Turn three of their blows; glass hits harder than it looks.",
    done: "Look. An A. Half an R. Most of a name I can't finish.\n\nIt's not much. It's more than the water left. They go in the rolls under \"not forgotten\", because that's all I can honestly say of them.",
    reward: { exp: 0.3, gold: 15000, item: 6, dust: 14 } }),
  ds_court_read: Q({ giver: 'registrar', level: 165, after: 'deep3', name: 'The Last Roll', goal: { sign: 'ds_court_s' },
    offer: "One more, and then I'll stop asking. A court keeps a roll like mine. Somewhere in that water there's a record of everyone who ever served there.\n\nFind it. Don't bring it back, it's theirs. Just read it to me, as near as you can.",
    done: "Blank, every line, but one. And that one is a name I know, because I wrote it in my own rolls this morning.\n\nYours. Oh, love. Well. It can't have it. It's in my book now, and my book is dry.",
    reward: { exp: 0.2, gold: 11000 } }),
  // ---- The Undergrowth (Depth VIII, level 168)
  ds_roots: Q({ giver: 'lark', level: 166, after: 'deep3', name: 'Spores for the Notes', goal: { kill: 12, enemy: 'sporecap', map: 'deep8' }, twist: { kind: 'many', n: 2, k: 3 },
    offer: "Sister's notes have a page with nothing on it but a drawing of a mushroom and \"ASK WHAT IT'S FOR\". Underlined. Three times.\n\nThe Sporecaps down in the Undergrowth are the same kind. Bring me spores off twelve, and catch three at once, twice: they puff when they're hit alone, and the spores go everywhere but the jar.",
    done: "Smell that. That's not rot. That's bread rising.\n\nThey break things down so new things can grow. That's what it's for. I'll write it under her drawing, in my writing, and she'd have something to say about my spelling.",
    reward: { exp: 0.3, gold: 16000, item: 6, dust: 16 } }),
  ds_roots_read: Q({ giver: 'lark', level: 167, after: 'deep3', name: "A Bottle in the Roots", goal: { sign: 'ds_roots_s' },
    offer: "Merrow asked me to ask you, because she won't ask anyone for anything. Her mother bottled for the old court, before Haven. Her mark was a little knot pressed in the glass.\n\nPilgrims coming up out of the Undergrowth swear they've seen one of those bottles down there, grown right into a root. She'd like to know it's there. She'd never say so.",
    done: "Still corked? Still red? I'll tell her. She'll say \"well, she always did seal them proper\" and then go and stand in the back for a bit.\n\nShe said to give you this if it was there. And this, if it wasn't. It was, so you get both.",
    reward: { exp: 0.2, gold: 12000 } }),
  // ---- The Glass Choir (Depth IX, level 172)
  ds_choir: Q({ giver: 'wren', level: 170, after: 'deep4', name: 'Stalkers in the Choir', goal: { kill: 12, enemy: 'stalker', map: 'deep9' }, twist: { kind: 'streak', k: 3, gap: 8 },
    offer: "Aldo went down to write the Choir's songs, the daft old thing. Four lines in, summat with too many teeth went for his notebook. He came back white as a sheet and very pleased with himself.\n\nStalkers. They hunt anyone who stops to listen. I'd like to go and listen, once, before my knees give out. Twelve of them, quick, three on each other's heels, before they can circle.",
    done: "Then I'll go down. Not far. Just to the first pane, with Aldo holding my arm and pretending he isn't.\n\nSo many folk I've buried, love. I'd like to hear them once more. Here. Not much, but it's honest.",
    reward: { exp: 0.3, gold: 17000, item: 6, dust: 16 } }),
  ds_choir_read: Q({ giver: 'wren', level: 171, after: 'ds_choir', name: 'The Fifth Line', goal: { sign: 'ds_choir_s' },
    offer: "Aldo's four lines. The fifth is cut into a pane of the Choir itself, at the far end, and neither of us got that far.\n\nRead it, would you? Out loud, to the glass. They say it sings back.",
    done: "\"...so nobody walking down alone would think the dark was empty.\"\n\nThat's it, then. That's the whole song. The rest is just the tune. I'll tell Aldo. He'll cry, and say he isn't.",
    reward: { exp: 0.2, gold: 12000 } }),
  // ---- The Quiet (Depth X, level 176)
  ds_quiet: Q({ giver: 'wren', level: 174, after: 'deep5', name: 'The One Who Kept a Name', goal: { kill: 10, enemy: 'unnamed', map: 'deep10' }, twist: { kind: 'leader', name: 'The One Who Kept a Name', affix: 'shielded' },
    offer: "Down in the Quiet, the Unnamed have no names. That's what they are. But pilgrims say one of them still answers to something, and the others gather round it like moths.\n\nTen of them first, and then it'll come. Be kind to it, if you can. It's held on to the one thing down there worth holding.",
    done: "What did it answer to? ...No, keep it. Some names should go with the one who kept them.\n\nSit with me a bit. You look like the Quiet's still on you.",
    reward: { exp: 0.35, gold: 18000, item: 6, dust: 18 } }),
  ds_quiet_read: Q({ giver: 'wren', level: 175, after: 'deep5', name: 'Room for It', goal: { sign: 'ds_quiet_s' },
    offer: "Someone left a stone at the edge of the Quiet. A marker, like the ones on the road, so the next person knows they're not the first to come that far.\n\nRead it for me. My eyes won't do stairs that deep any more.",
    done: "\"Rested here. Went on.\"\n\nThat's all any of us can say, at the end of a long road. Rested here. Went on. I'd like that on mine, love, when it's time. Not yet. But write it down somewhere.",
    reward: { exp: 0.2, gold: 13000 } }),
  // ---- The Sky Road (level 180) and the Court of Answers (185)
  ds_sky: Q({ giver: 'bram', level: 179, after: 'deep6q', name: 'Hymns on the Road', goal: { kill: 12, enemy: 'cantor', map: 'skyroad' }, twist: { kind: 'parry', n: 3 },
    offer: "Can you hear that? Like a church choir three valleys off. Comes down off the Sky Road every evening and sets the dogs howling.\n\nCantors, the pilgrims call them. Twelve of 'em, and turn three of their notes aside. A note's a blow up there, from what I'm told. Daft, but there it is.",
    done: "Quiet tonight. Dogs are asleep. So's half of Haven, first time this week.\n\nThis was my father's. Never had a hand worthy of it. You do.",
    reward: { exp: 0.3, gold: 20000, item: 6, dust: 18 } }),
  ds_answers: Q({ giver: 'registrar', level: 184, after: 'sky1', name: 'The Clerk of Answers', goal: { kill: 12, enemy: 'answered', map: 'answers' }, twist: { kind: 'leader', name: 'The Clerk of Answers', affix: 'reflective' },
    offer: "There's a court up there where every question gets answered. I'd like to put one to it: who asked them all? A roll needs a name at the top.\n\nThe Answered guard it. Twelve, and then the one who keeps the filing will come out to see what the fuss is. Mind yourself: it hands back whatever you give it.",
    done: "No name at the top? Just \"Asked\"? Then nobody did. They answered questions nobody put to them, and called it a kindness.\n\nI'll put that in the rolls too. Somebody should.",
    reward: { exp: 0.35, gold: 22000, item: 6, dust: 20 } }),
};

export const DEEP_SIGNS = {
  ds_ash_s: { map: 'deep6', spot: 'mid', title: 'A maker\'s mark', text: "An anvil as big as a cart, half buried in ash, still warm. On its face, cut deep and filled with something that never cooled: MADE TO LAST.\n\nBelow, scratched much later and much smaller: IT DID." },
  ds_court_s: { map: 'deep7', spot: 'mid', title: 'The court\'s roll', text: "A ledger on a stone lectern, the pages swollen with water. Every line has been washed to nothing. The ink has gone, the pen-strokes have gone, even the dents the pen made have gone.\n\nAll but the last line, written in a hand that is somehow your own." },
  ds_roots_s: { map: 'deep8', spot: 'mid', title: 'A bottle in the roots', text: "A glass bottle grown right into a root as thick as a house beam, so the wood holds it like a hand. A little knot is pressed into the glass. The cork is sound.\n\nThe red inside has not faded at all." },
  ds_choir_s: { map: 'deep9', spot: 'out', title: 'The fifth line', text: "A pane at the far end of the Choir, words cut into it so finely they only show when it sings:\n\n\"...and every one of us kept singing, so nobody walking down alone would think the dark was empty.\"" },
  ds_quiet_s: { map: 'deep10', spot: 'mid', title: 'A road-marker', text: "A plain stone, the kind set at milestones on the road. No distance on it. Just three words in a careful hand:\n\nRESTED HERE. WENT ON." },
};

/** story.js: the quests and signs. */
export function deepSideStory() {
  return { quests: { ...DEEP_SIDE }, signs: Object.fromEntries(Object.entries(DEEP_SIGNS).map(([id, s]) => [id, { ...s, id }])) };
}
