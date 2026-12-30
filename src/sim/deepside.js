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
    offer: "Have you seen how those Ashwalkers swing? That's not how an animal does it. That's how a smith does it. The shoulder goes first and then the wrist.\n\nSomebody taught them that, long before my grandfather's time, and I'm dying to know who. Put down twelve of them and have a look at their hands. There's a big one that breathes like a forge, and it'll explode when it falls, so step back.",
    done: "They've got burn scars on their palms? So have I, look. So has every smith who ever lived.\n\nThere was a forge under all that ash, and it made the tools and the nails for half a city. They're still working down there because nobody ever told them they could stop.\n\nHere, this is for you, and I won't take it back.",
    reward: { exp: 0.3, gold: 14000, item: 6, dust: 14 } }),
  ds_ash_read: Q({ giver: 'registrar', level: 159, after: 'breath', name: 'A Mark in the Ash', goal: { sign: 'ds_ash_s' },
    offer: "Aldo is writing a history of the half of Votum that nobody remembers. He showed it to me. So far it is a title and an apology. He won't leave his bookshop, so he asked me to ask you.\n\nThere is a maker's mark in the Ashen Deep, cut into an anvil as big as a cart. Would you copy it down for him? He says that he will put your name in the front of the book.",
    done: "\"Made to last.\" Is that all it says? I'll take it to him. I think he'll be very happy with it.\n\nHe sent this for you. He paid you before you went, because he says you always come back.",
    reward: { exp: 0.2, gold: 10000 } }),
  // ---- The Drowned Court (Depth VII, level 164)
  ds_court: Q({ giver: 'registrar', level: 162, after: 'deep2', name: 'Glass with Writing on It', goal: { kill: 12, enemy: 'glassbound', map: 'deep7' }, twist: { kind: 'parry', n: 3 },
    offer: "I keep the rolls, so I look after names: who came, who left, and who is buried where. The Drowned Court troubles me, because the water has washed every name off every stone.\n\nThe Glassbound down there are made from the court's own windows. Some of those windows had names in them. Break twelve, and bring me any piece with a letter on it. Block three of their blows. Glass hits harder than you would think.",
    done: "Look, here is an A. This is half of an R. It's most of a name, and I can't finish it.\n\nIt isn't much, but it's more than the water left. I'm going to write it down under \"not forgotten\", because that's the only thing I can honestly say about them.",
    reward: { exp: 0.3, gold: 15000, item: 6, dust: 14 } }),
  ds_court_read: Q({ giver: 'registrar', level: 165, after: 'deep3', name: 'The Last Roll', goal: { sign: 'ds_court_s' },
    offer: "I have one more request, and then I'll stop. A court keeps a roll, just as I do. Somewhere in that water is a list of everyone who ever served there.\n\nPlease find it. Don't bring it back, because it belongs to them. Just read it to me, as well as you can.",
    done: "Every line is blank except one? And that one is a name I know, because I wrote it in my own book this morning.\n\nIt's yours. Oh, my dear. Well, they can't have you. You're in my book now, and my book is dry.",
    reward: { exp: 0.2, gold: 11000 } }),
  // ---- The Undergrowth (Depth VIII, level 168)
  ds_roots: Q({ giver: 'lark', level: 166, after: 'deep3', name: 'Spores for the Notes', goal: { kill: 12, enemy: 'sporecap', map: 'deep8' }, twist: { kind: 'many', n: 2, k: 3 },
    offer: "Sister's notes have a page with nothing on it but a drawing of a mushroom and \"ASK WHAT IT'S FOR\". Underlined. Three times.\n\nThe Sporecaps down in the Undergrowth are the same kind. Bring me spores off twelve, and catch three at once, twice: they puff when they're hit alone, and the spores go everywhere but the jar.",
    done: "Smell that. That's not rot. That's bread rising.\n\nThey break things down so new things can grow. That's what it's for. I'll write it under her drawing, in my writing, and she'd have something to say about my spelling.",
    reward: { exp: 0.3, gold: 16000, item: 6, dust: 16 } }),
  ds_roots_read: Q({ giver: 'lark', level: 167, after: 'deep3', name: "A Bottle in the Roots", goal: { sign: 'ds_roots_s' },
    offer: "Merrow asked me to ask you, because he won't ask anyone for anything. His mother bottled for the old court, before there was a Haven, and her mark was a little knot pressed into the glass.\n\nPilgrims coming up out of the Undergrowth swear they've seen one of those bottles down there, grown right into a root. He'd like to know if it's there. He'd never say so.",
    done: "Still corked? Still red? Oh, I can't wait to tell him! He'll say \"well, she always did seal them properly\" and then he'll go and stand in the back for a bit.\n\nHe said to give you this if it was there, and this if it wasn't. It was, so you're getting both.",
    reward: { exp: 0.2, gold: 12000 } }),
  // ---- The Glass Choir (Depth IX, level 172)
  ds_choir: Q({ giver: 'wren', level: 170, after: 'deep4', name: 'Stalkers in the Choir', goal: { kill: 12, enemy: 'stalker', map: 'deep9' }, twist: { kind: 'streak', k: 3, gap: 8 },
    offer: "Aldo went down to write out the words of the Choir's songs, the silly old man. He was four lines in when something with a lot of teeth went for his notebook. He came back as white as a sheet and very pleased with himself.\n\nThey're called stalkers, and they hunt anyone who stops to listen. I'd like to go and listen myself, once, before my knees give out. Clear twelve of them for me, and take three quickly, before they can surround you.",
    done: "Then I'll go down. I won't go far, just to the first pane of glass, with Aldo holding my arm.\n\nI've buried so many people, love, and I'd give anything to hear them once more. You've no idea what you've just done for me. Here. It's not much, but it's yours.",
    reward: { exp: 0.3, gold: 17000, item: 6, dust: 16 } }),
  ds_choir_read: Q({ giver: 'wren', level: 171, after: 'ds_choir', name: 'The Fifth Line', goal: { sign: 'ds_choir_s' },
    offer: "Aldo has four lines of the song. The fifth is cut into a pane of glass at the far end of the Choir, and neither of us got that far.\n\nWould you read it? Read it out loud, to the glass. They say that it sings back.",
    done: "\"...so nobody walking down alone would think the dark was empty.\"\n\nThen that's the whole song. I'll tell Aldo. He's going to cry, and then he's going to say that he isn't crying.",
    reward: { exp: 0.2, gold: 12000 } }),
  // ---- The Quiet (Depth X, level 176)
  ds_quiet: Q({ giver: 'wren', level: 174, after: 'deep5', name: 'The One Who Kept a Name', goal: { kill: 10, enemy: 'unnamed', map: 'deep10' }, twist: { kind: 'leader', name: 'The One Who Kept a Name', affix: 'shielded' },
    offer: "Down in the Quiet, the Unnamed have no names. That's what they are. But pilgrims say one of them still answers to something, and the others gather round it like moths.\n\nTen of them first, and then it'll come. Be kind to it, if you can. It's held on to the one thing down there worth holding.",
    done: "What did it answer to? ...No, keep it. Some names should go with the one who kept them.\n\nSit with me a bit. You look like the Quiet's still on you.",
    reward: { exp: 0.35, gold: 18000, item: 6, dust: 18 } }),
  ds_quiet_read: Q({ giver: 'wren', level: 175, after: 'deep5', name: 'Room for It', goal: { sign: 'ds_quiet_s' },
    offer: "Somebody left a stone at the edge of the Quiet. It's a marker, like the ones on our road, so that the next person knows they're not the first to come so far.\n\nWould you read it for me? My eyes aren't good enough for stairs that deep.",
    done: "\"Rested here. Went on.\"\n\nThat's lovely. I'd like that on mine, love, when it's time. Not yet. But write it down somewhere for me.",
    reward: { exp: 0.2, gold: 13000 } }),
  // ---- The Sky Road (level 180) and the Court of Answers (185)
  ds_sky: Q({ giver: 'bram', level: 179, after: 'sky1' /* (2.107.4; it was the Deep's last: offered two levels before the Sky Road was open) */, name: 'Hymns on the Road', goal: { kill: 12, enemy: 'cantor', map: 'skyroad' }, twist: { kind: 'parry', n: 3 },
    offer: "Can you hear that? It sounds like a church choir three valleys away. It comes down off the Sky Road every evening and it makes all the dogs howl.\n\nThe pilgrims call them Cantors. Take down twelve, and block three of their notes. I'm told that a note can actually hit you up there, and no, I don't understand it either.",
    done: "It's quiet tonight. The dogs are asleep, and so is half of Haven, for the first time this week.\n\nThis belonged to my father. I never felt I was good enough to use it. You are.",
    reward: { exp: 0.3, gold: 20000, item: 6, dust: 18 } }),
  ds_answers: Q({ giver: 'registrar', level: 184, after: 'sky1', name: 'The Clerk of Answers', goal: { kill: 12, enemy: 'answered', map: 'answers' }, twist: { kind: 'leader', name: 'The Clerk of Answers', affix: 'reflective' },
    offer: "There is a court up there where every question gets an answer. I have a question for it: who asked them all? Every roll should have a name at the top.\n\nThe Answered guard it. Put down twelve of them, and then the clerk who keeps the files will come out. Be careful. It gives you back whatever you give it.",
    done: "There's no name at the top? It only says \"Asked\"? Then nobody asked them. They answered questions that nobody had, and they thought they were being kind.\n\nI'll write that down as well. Somebody ought to.",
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
