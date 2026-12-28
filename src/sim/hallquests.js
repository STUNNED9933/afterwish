// (2.14.0) The road to each Boss Hall boss: three quests before the first fight, as MapleStory's Zakum has its
// pre-quest. Ko Ko, 20 December 2026: "pre boss fights also have no built up quests for players to care about [think
// zakum pre quest etc.]".
//
// Each boss has someone out in the world who knows of it. They tell you of it (a sign to find and read), send you to
// thin out what gathers round it (a kill quest with a twist), and then to beat its herald (a leader). Finishing the
// third opens the boss in the Boss Hall to that hero. A hero who has beaten the boss before (any hero who fought it
// before this release) has it open already: nobody loses a boss they had.
//
// Pure data: story.js takes in the quests and signs; World.hallPreOpen (world.js) asks hallPreLast.

/** Boss Hall id -> its chain: who gives it, where they are, and the three quests. */
export const HALL_PRE = {
  lantern: {
    giver: 'bm_corra', town: 'Brinemark', boss: 'The Lantern Matron', level: 100,
    sign: { id: 'hp_lantern_s', map: 'tidewrack', spot: 'mid', title: 'A lamp-glass in the sand',
      text: "The glass of a lamp, far too big for any boat. It is crusted with salt outside and clean as a window inside, as though someone still polishes it.\n\nScratched round the rim, in a careful old hand: FARHOLD LIGHT. KEPT BY M." },
    quests: [
      { id: 'hp_lantern1', level: 98, name: 'A Second Light', goal: { sign: 'hp_lantern_s' },
        offer: "Everyone looks at the light on the Isle. I look the other way.\n\nSome nights there's a second light, much further out and low on the water, where there's nothing but sea. My gran called it the Matron's lamp, and she told me never to row towards it.\n\nPieces of something have been washing up on Tidewrack. Would you go and see what they are?",
        done: "It says Farhold. There was a lighthouse at Farhold, until the sea took the whole point it stood on. My gran's gran knew the keeper. She was a woman, and she never once let the lamp go out.\n\nI don't think she has yet.",
        reward: { exp: 0.15, gold: 4000 } },
      { id: 'hp_lantern2', level: 99, after: 'hp_lantern1', name: 'Oil for a Drowned Lamp', goal: { kill: 10, enemy: 'reefclaw', map: 'tidewrack' }, twist: { kind: 'parry', n: 2 },
        offer: "The Reefclaws on the shore are carrying lamp oil. I've prised it out of their claws myself: small jars sealed with wax, and every one has an M pressed into it. They're walking it out to her along the bottom.\n\nPlease stop ten of them, and turn two of their claws aside while you're there. I wasn't quick enough, and it still hurts when it rains.",
        done: "There's enough oil here to burn all winter.\n\nI used to think she was waiting for ships. Now I think she's waiting for somebody to come and tell her that she's allowed to stop.",
        reward: { exp: 0.25, gold: 6000, item: 5, dust: 6 } },
      { id: 'hp_lantern3', level: 100, after: 'hp_lantern2', name: "The Matron's Bell-Ringer", goal: { kill: 10, enemy: 'brineborn', map: 'tidewrack' }, twist: { kind: 'leader', name: 'The Bell-Ringer', affix: 'shielded' },
        offer: "There's one more thing. One of the Brineborn on the shore rings a bell every hour, the way a lighthouse does in fog, and the others walk towards it. Find the Bell-Ringer and make it stop.\n\nWhen the bell stops she'll know that someone is coming, and I think she'll let you in.",
        done: "It's stopped. I got so used to it that the quiet woke me up.\n\nShe'll be expecting you now. Go to the Boss Hall's door, in any town, and say her name. It will take you out to Farhold. When you see her, tell her that all the ships are in.",
        reward: { exp: 0.35, gold: 9000, item: 6, dust: 10 } },
    ],
  },
  grindstone: {
    giver: 'ls_peck', town: 'Lampshaft', boss: 'Old Grindstone', level: 125,
    sign: { id: 'hp_grind_s', map: 'railtunnels', spot: 'mid', title: 'Tally marks on the wall',
      text: "Tally marks cut into the tunnel wall, hundreds of them, in rows. Beside the last row someone has chalked: HEARD IT TURN AGAIN.\n\nThe chalk is fresh. The marks below it are deeper than any pick would cut, and they are still warm." },
    quests: [
      { id: 'hp_grind1', level: 123, name: 'Heard It Turn', goal: { sign: 'hp_grind_s' },
        offer: "Come and sit down. I have to, so you might as well.\n\nI cut rock in these tunnels for fifty years, and I never once heard the mountain grinding. Now the young ones say they hear it every night down in the Rail Tunnels. They say it sounds like a mill.\n\nThe night shift keeps a tally on the wall down there. Would you read it for me? I'd like you to come back and tell me I'm wrong.",
        done: "So the wall was warm, and those marks were deeper than a pick could make.\n\nThe old city was built out of a quarry under this mountain. My grandad told me that the quarry was angry about it. I thought he made that up to keep us children out of the old seams.",
        reward: { exp: 0.15, gold: 6000 } },
      { id: 'hp_grind2', level: 124, after: 'hp_grind1', name: 'Grit in the Rails', goal: { kill: 12, enemy: 'railgolem', map: 'railtunnels' }, twist: { kind: 'streak', k: 3, gap: 8 },
        offer: "The rail-golems are walking out of the deep seams, and they're carrying fresh-cut stone. They're taking it somewhere, a ton at a time.\n\nPlease break twelve of them. Get three in a row before they can bunch up. They're slow to start, but you won't stop one once it's moving.",
        done: "The carts can run again. Greta owes you a drink. She won't remember, so remind her.\n\nI had a look at the stone they were carrying. All of it came from the floor of the old quarry. I think something down there is building itself.",
        reward: { exp: 0.25, gold: 9000, item: 5, dust: 8 } },
      { id: 'hp_grind3', level: 125, after: 'hp_grind2', name: "The Grindstone's Dresser", goal: { kill: 12, enemy: 'orecrawler', map: 'railtunnels' }, twist: { kind: 'leader', name: 'Grit-Tooth', affix: 'swift' },
        offer: "When a millstone wears smooth, somebody has to cut fresh grooves in it. If a millstone can walk, it'll need that done as well.\n\nThe ore-crawlers in the Rail Tunnels are doing it. The lads call the biggest one Grit-Tooth. It's as quick as a rat, and its teeth are like chisels. Please get rid of it, and eleven of the others.",
        done: "Nobody's cutting grooves for it now, so it'll be grinding blunt.\n\nGo to the Boss Hall's door in any town, and ask for Old Grindstone. Don't stand in front of the wheel. I wish I had some better advice than that.",
        reward: { exp: 0.35, gold: 12000, item: 6, dust: 12 } },
    ],
  },
  hollowmaw: {
    giver: 'rc_ama', town: 'Ribcamp', boss: 'Hollowmaw', level: 150,
    sign: { id: 'hp_maw_s', map: 'skullhollow', spot: 'mid', title: 'A song-stone',
      text: "A flat stone, cut with the clan's song-marks, the way they mark a grave. This one has no name on it. Only a line of marks that goes down, and down, and off the edge of the stone.\n\nSomeone has laid fresh grass on it, and the grass has been pulled half into the ground." },
    quests: [
      { id: 'hp_maw1', level: 148, name: 'A Song with No Name', goal: { sign: 'hp_maw_s' },
        offer: "We used to sing over everybody who died on this plain, so that they'd know which way to go. Every bone out there had a song of its own once.\n\nBut there's one stone in the Skull Hollow without a name on it, and all it has is a song that goes down and down and never comes back up. My mother wouldn't sing it to me, and I asked her for years. I still lay fresh grass on it, because nobody else does. Would you go and look at it for me, please? I don't like to be there by myself any more.",
        done: "It's pulling the grass into the ground? But I only put that there the day before yesterday.\n\nI think it's the song for whatever lives under the plain. There's an old mire down there, and everything that falls in ends up in the same belly, and the belly's never full. We don't say its name, because my grandmother told us that if you name a thing you've invited it to dinner.",
        reward: { exp: 0.15, gold: 8000 } },
      { id: 'hp_maw2', level: 149, after: 'hp_maw1', name: 'Bones Walking Down', goal: { kill: 12, enemy: 'bonebeetle', map: 'skullhollow' }, twist: { kind: 'many', n: 2, k: 3 },
        offer: "The Bone-Beetles have started rolling the old bones down into the cracks, every one of them the same way. I sang to those bones. I knew them. And now they're being fed to something.\n\nPlease stop twelve of the beetles. They roll along in threes, so if you catch three with one blow, twice, they'll scatter. Tor says that's only showing off. I say it's quicker, and he's sulking about it.",
        done: "They're lying still again, all of them. I went round this morning and told each one it could go back to sleep.\n\nThe thing underneath will be hungry now, though. And when something's hungry, it comes up to look for its food.",
        reward: { exp: 0.25, gold: 12000, item: 5, dust: 10 } },
      { id: 'hp_maw3', level: 150, after: 'hp_maw2', name: 'The Mire-Herald', goal: { kill: 12, enemy: 'marrowwight', map: 'skullhollow' }, twist: { kind: 'leader', name: 'The Mire-Herald', affix: 'volatile' },
        offer: "It's sent somebody ahead of it. There's a creature up in the Skull Hollow, and the Marrow-Wights follow it about like calves after a cow. My mother used to tell me about it when I wouldn't go to sleep, and I really did think she had made it up.\n\nPlease put it back in the ground. And stand well back at the end, because it bursts.",
        done: "It's gone, and I didn't have a song for it. That's never happened to me before. I just stood there.\n\nNow the hunger will come up itself. You can go through the Boss Hall, from any town, and meet it where it lives. I'm going to sing you the song that goes down. I've worked out how to turn it round at the end, so that you'll know the way back up.",
        reward: { exp: 0.35, gold: 16000, item: 6, dust: 14 } },
    ],
  },
  vaelmor: {
    giver: 'mc_ren', town: 'Mistcup', boss: 'Vaelmor the Unslept', level: 160,
    sign: { id: 'hp_vael_s', map: 'cloudgate', spot: 'mid', title: 'A watch rota in stone',
      text: "A rota cut into a pillar: names, and the hours of their watch, kept for years. Every name has been struck through, one by one, as they died.\n\nAll but the last. VAELMOR, FROM DUSK. There is no hour he was relieved." },
    quests: [
      { id: 'hp_vael1', level: 156, name: 'From Dusk', goal: { sign: 'hp_vael_s' },
        offer: "Our order has kept watch over the Stair for six hundred years. We take it in turns, and we write down every watch when it begins and when it ends.\n\nThere is one that was never ended. I found it when I was a novice, and I have thought about it every night since. The rota is on a pillar at the Cloudgate. Would you read it, please? I should like somebody else to know about him.",
        done: "He was told to watch from dusk until he was relieved, and nobody ever relieved him. The war he was watching for was over before this monastery was built.\n\nI do not think anybody meant to be cruel. They forgot him, and that is all it was. Some nights the novices see a lantern up on the ridge, and it is not one of ours.",
        reward: { exp: 0.15, gold: 9000 } },
      { id: 'hp_vael2', level: 158, after: 'hp_vael1', name: 'The Kites Keep Watch', goal: { kill: 12, enemy: 'kitehawk', map: 'kitewind' }, twist: { kind: 'parry', n: 3 },
        offer: "The Kite-Hawks on the ridge have begun to circle in fours, and they do it at the hours of the old watch. I have the rota here, and they are never so much as a minute late. Somebody is giving them their orders.\n\nPlease bring down twelve of them, and turn aside three of the feathers they throw. When they dive you must step out of the way instead. If they are his sentries, he will notice that they are missing.",
        done: "The hour came and went, and there was nothing in the sky at all. The novices slept through the night for the first time since the spring.\n\nI could not sleep, so I went up at dusk to look. The lantern was moving. It was coming down towards the Stair very slowly, the way I walk myself these days.",
        reward: { exp: 0.25, gold: 13000, item: 5, dust: 10 } },
      { id: 'hp_vael3', level: 159, after: 'hp_vael2', name: 'The Last Sentry', goal: { kill: 12, enemy: 'stonelion', map: 'cloudgate' }, twist: { kind: 'leader', name: 'The Last Sentry', affix: 'shielded' },
        offer: "The stone lions at the Cloudgate were carved to guard the gate, but one of them is guarding him. It has turned right round to face the ridge. I suppose it is the only friend he has had in all that time.\n\nI am sorry to ask you this. Break the Last Sentry, or he will never let anybody near enough to speak to him. And then somebody has to go and tell him that the war is over. I would do it myself if I still had the knees for it.",
        done: "Then he is alone up there now, and that is my doing as much as yours.\n\nGo through the Boss Hall, from any town, and find him. He will not believe you. I have known a great many old soldiers, and they never do. Please be gentle with him if he lets you, and if he will not let you, then be quick.",
        reward: { exp: 0.35, gold: 18000, item: 6, dust: 16 } },
    ],
  },
  sablewing: {
    giver: 'mc_suki', town: 'Mistcup', boss: 'The Sablewing Matriarch', level: 175,
    sign: { id: 'hp_sable_s', map: 'deep9', spot: 'mid', title: 'Wings in the glass',
      text: "A pane of the singing glass, and pressed into it, as if it had flown in while the glass was soft, a moth. Its wings are as wide as your two hands.\n\nAll round it the glass is dark. Whatever light the Choir sings with has gone out of this pane." },
    quests: [
      { id: 'hp_sable1', level: 171, name: 'Dark Glass', goal: { sign: 'hp_sable_s' },
        offer: "I make special kites for the festival, ones that carry a lantern! But this year all of the lanterns came back black. They weren't burnt. It was as if somebody had put them out from the inside.\n\nThe pilgrims who go down into the Deep say that one of the panes in the Glass Choir has gone dark as well. Would you have a look at it for me? You go down much further than any of them, and I'm a bit frightened of the answer.",
        done: "It's a moth? Of course it's a moth. Oh, I wish I hadn't asked.\n\nMy grandmother used to say that every moth that ever flew into a candle has a mother, and she's still waiting for them all to come home. She's lost so many of them to the light that now she goes round putting the lights out. I used to cry when I heard that story, and I couldn't have told you who for.",
        reward: { exp: 0.15, gold: 11000 } },
      { id: 'hp_sable2', level: 173, after: 'hp_sable1', name: 'Wish-Lights Going Out', goal: { kill: 12, enemy: 'wishling', map: 'deep9' }, twist: { kind: 'streak', k: 4, gap: 8 },
        offer: "You know the Wishlings in the Choir, the ones like little lights? Her children fly round and round them until they go dark, and after that the Wishlings attack anybody who's carrying a lamp. It's horrible. They used to be so pretty.\n\nCould you stop twelve of the dark ones? Get four of them quickly, one after another, before the moths can settle again.",
        done: "It's brighter down there, isn't it? I sat at the top of the stair and I could hear them singing. I really could!\n\nShe'll have felt that, though. I think she's going to send somebody to find out who's been lighting candles in her house.",
        reward: { exp: 0.25, gold: 15000, item: 5, dust: 12 } },
      { id: 'hp_sable3', level: 174, after: 'hp_sable2', name: 'The Candle-Snuffer', goal: { kill: 10, enemy: 'hush', map: 'deep10' }, twist: { kind: 'leader', name: 'The Candle-Snuffer', affix: 'swift' },
        offer: "There's a Hush in the Quiet, right underneath the Choir, and it walks in front of all the others with one hand cupped. I thought it was looking after a flame. That's how I hold mine when it's windy.\n\nBut it isn't looking after it. It's closing its hand. Please stop it, and then I think she'll have to come out herself.",
        done: "So she's coming.\n\nYou can go through the Boss Hall, from any town, but you're not going without a light. Here, this is one of my kite-lanterns, the best one I've got. It won't last long against her. It only has to last until you can see her coming. And if you can, tell her I'm sorry about her children.",
        reward: { exp: 0.35, gold: 20000, item: 6, dust: 18 } },
    ],
  },
  hollowcrown: {
    giver: 'tn_sabine', town: 'Tarnish', boss: 'The Hollow Crown', level: 190,
    sign: { id: 'hp_crown_s', map: 'hallofcoins', spot: 'mid', title: 'An empty cushion',
      text: "A crown-cushion on a stand, red velvet gone brown in the water. There is a dent in it the shape of a crown, and the dent is fresh, as if the crown was lifted off it this morning.\n\nOn the stand: LONG MAY IT REIGN. Not he. It." },
    quests: [
      { id: 'hp_crown1', level: 186, name: 'Long May It Reign', goal: { sign: 'hp_crown_s' },
        offer: "I was a lady of this court, when it had a court. I remember the last king's crowning. I remember the cushion.\n\nThey say in the camp that the cushion in the Hall of Coins is empty now. It should not be. The crown never left it, not even when the water came in. Go and look, please. I would rather not.",
        done: "Lifted this morning. And the stand says it, not he.\n\nWhen the last king died the court could not bear to be without one, so it went on bowing to the crown. Somewhere along the way, the crown started bowing back.",
        reward: { exp: 0.15, gold: 13000 } },
      { id: 'hp_crown2', level: 188, after: 'hp_crown1', name: 'A Court Without a King', goal: { kill: 12, enemy: 'courtier', map: 'palekeep' }, twist: { kind: 'parry', n: 3 },
        offer: "Some of my old friends got up out of the water last week and walked away, all of them in the same direction. I followed them as far as I dared. They have gone to the Pale Keep, because there is a throne in it with nobody on it, and they are practising their bows.\n\nPlease put twelve of them to rest, and turn three of their curtseys aside. I danced with most of them once, so I cannot do it myself.",
        done: "Thank you. I set out twelve cups last night and then I sat with them, which was foolish, and I felt better for it.\n\nThey were not bowing to the throne, were they? They were bowing to whatever is coming to sit on it.",
        reward: { exp: 0.25, gold: 18000, item: 5, dust: 14 } },
      { id: 'hp_crown3', level: 189, after: 'hp_crown2', name: 'The Pretender', goal: { kill: 12, enemy: 'clerk', map: 'archive' }, twist: { kind: 'leader', name: 'The Pretender', affix: 'reflective' },
        offer: "Every king we ever had is written down in the Drowned Archive. One of the Clerks there has added his own name at the bottom of the page, and now he walks about as a king walks and the other Clerks make way for him.\n\nThe crown is looking for a head to sit on, and I am afraid it will take the first one that is offered. Please stop him before it finds him. Be careful, because whatever you strike him with, he gives back.",
        done: "No king, then. Good. A kingdom should be allowed to end.\n\nGo through the Boss Hall, from any town, and find the crown where it rules. And when it falls, bring nothing of it back to me. I have bowed enough.",
        reward: { exp: 0.35, gold: 24000, item: 6, dust: 20 } },
    ],
  },
};

/** The quest that opens each boss (its chain's last). */
export const hallPreLast = (id) => (HALL_PRE[id] ? HALL_PRE[id].quests[HALL_PRE[id].quests.length - 1].id : null);

/** story.js: the quests and signs. */
export function hallStory() {
  const quests = {}, signs = {};
  for (const [hid, C] of Object.entries(HALL_PRE)) {
    for (const q of C.quests) { const { id, ...rest } = q; quests[id] = { ...rest, giver: C.giver, hallPre: hid }; }
    signs[C.sign.id] = { ...C.sign, hallPre: hid };
  }
  return { quests, signs };
}
