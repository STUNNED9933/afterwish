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
      { id: 'hp_lantern1', level: 96, name: 'A Second Light', goal: { sign: 'hp_lantern_s' },
        offer: "You'll have seen the Isle's light. Everyone looks at that one.\n\nI look the other way. Some nights there's a second light, much further out and low on the water, where there's nothing but sea. My gran called it the Matron's lamp, and told me never to row towards it.\n\nThe tide's been leaving bits of something on Tidewrack. Go and see what it's brought in.",
        done: "Farhold. There was a light at Farhold, before the sea took the point it stood on. Gran's gran knew the keeper. A woman, and she never once let it go out.\n\nShe still hasn't, has she.",
        reward: { exp: 0.15, gold: 4000 } },
      { id: 'hp_lantern2', level: 98, after: 'hp_lantern1', name: 'Oil for a Drowned Lamp', goal: { kill: 10, enemy: 'tidewife', map: 'shallows' }, twist: { kind: 'parry', n: 2 },
        offer: "The Tidewives in the Shallows carry lamp-oil. I've cut it out of the nets: little stoppered jars, sealed with wax, every one with an M pressed in it. They're taking it out to her.\n\nTen of them, and turn two of their throws aside. They spit like cats, mind.",
        done: "Jars and jars. Enough to burn all winter.\n\nShe's not waiting for ships, I don't think. She's waiting for someone to come and tell her she can stop.",
        reward: { exp: 0.25, gold: 6000, item: 5, dust: 6 } },
      { id: 'hp_lantern3', level: 99, after: 'hp_lantern2', name: "The Matron's Bell-Ringer", goal: { kill: 10, enemy: 'brineborn', map: 'shallows' }, twist: { kind: 'leader', name: 'The Bell-Ringer', affix: 'shielded' },
        offer: "Last thing. Out in the Shallows there's one of the drowned that rings a bell, every hour, like a lighthouse in fog. The others walk towards it. Find the Bell-Ringer and quiet it.\n\nWhen it stops, she'll know someone's coming. Then she'll let you in.",
        done: "The bell's stopped. Listen. Just the sea.\n\nShe'll be expecting you now. The Boss Hall's door, in any town: say her name and it will take you out to Farhold. Tell her the ships are all in.",
        reward: { exp: 0.35, gold: 9000, item: 6, dust: 10 } },
    ],
  },
  grindstone: {
    giver: 'ls_peck', town: 'Lampshaft', boss: 'Old Grindstone', level: 125,
    sign: { id: 'hp_grind_s', map: 'railtunnels', spot: 'mid', title: 'Tally marks on the wall',
      text: "Tally marks cut into the tunnel wall, hundreds of them, in rows. Beside the last row someone has chalked: HEARD IT TURN AGAIN.\n\nThe chalk is fresh. The marks below it are deeper than any pick would cut, and they are still warm." },
    quests: [
      { id: 'hp_grind1', level: 121, name: 'Heard It Turn', goal: { sign: 'hp_grind_s' },
        offer: "Sit. My knees won't, so you might as well.\n\nForty years I hewed in these tunnels and I never once heard the mountain grind. Now the young ones say they hear it every night down the Rail Tunnels. Like a mill. Like stone on stone.\n\nThere's a tally on the wall down there that the night shift keeps. Read it and tell me I'm wrong.",
        done: "Warm, you say. Cut deeper than a pick.\n\nThe old city was cut out of a quarry under this mountain. Every block of it. My grandad said the quarry didn't like being emptied. I thought it was a story to keep us out of the old seams.",
        reward: { exp: 0.15, gold: 6000 } },
      { id: 'hp_grind2', level: 123, after: 'hp_grind1', name: 'Grit in the Rails', goal: { kill: 12, enemy: 'railgolem', map: 'railtunnels' }, twist: { kind: 'streak', k: 3, gap: 8 },
        offer: "The Rail-Golems are walking out of the deep seams, and they're carrying stone. Fresh-cut. Out to something, a ton at a time.\n\nBreak twelve and keep at it: three in a row before they can close ranks. They're slow to start and hard to stop.",
        done: "Twelve. The carts can run again, and Greta owes you a drink she won't buy.\n\nThe stone they were carrying all came from one place. The old quarry floor. Something down there is building itself.",
        reward: { exp: 0.25, gold: 9000, item: 5, dust: 8 } },
      { id: 'hp_grind3', level: 124, after: 'hp_grind2', name: "The Grindstone's Dresser", goal: { kill: 12, enemy: 'orecrawler', map: 'glittervein' }, twist: { kind: 'leader', name: 'Grit-Tooth', affix: 'swift' },
        offer: "A millstone needs dressing: someone to cut the grooves fresh when they wear smooth. A mill that walks needs the same.\n\nThe Ore-Crawlers in the Glittering Vein are doing it. There's one bigger than the rest, quick as a rat, with teeth like a mason's chisel. Grit-Tooth, the lads call it. Put it down.",
        done: "No dresser, no fresh grooves. It'll be grinding blunt now, whatever it is.\n\nGo through the Boss Hall, from any town, and ask for Old Grindstone. Don't stand in front of the wheel. That's the only advice I have.",
        reward: { exp: 0.35, gold: 12000, item: 6, dust: 12 } },
    ],
  },
  hollowmaw: {
    giver: 'rc_ama', town: 'Ribcamp', boss: 'Hollowmaw', level: 150,
    sign: { id: 'hp_maw_s', map: 'skullhollow', spot: 'mid', title: 'A song-stone',
      text: "A flat stone, cut with the clan's song-marks, the way they mark a grave. This one has no name on it. Only a line of marks that goes down, and down, and off the edge of the stone.\n\nSomeone has laid fresh grass on it, and the grass has been pulled half into the ground." },
    quests: [
      { id: 'hp_maw1', level: 146, name: 'A Song with No Name', goal: { sign: 'hp_maw_s' },
        offer: "We sing over the dead so they know the way. Every bone on this plain had a song once.\n\nThere is one stone in the Skull Hollow with no name, only a song that goes down. My mother would not sing it. Go and look at it. Tell me what is on the stone now.",
        done: "Pulled into the ground. Yes.\n\nIt is the song for what is under the plain. The old mire. Everything that falls into it ends up in the same belly, and the belly is never full. We do not name it. Naming a thing invites it to dinner.",
        reward: { exp: 0.15, gold: 8000 } },
      { id: 'hp_maw2', level: 148, after: 'hp_maw1', name: 'Bones Walking Down', goal: { kill: 12, enemy: 'bonebeetle', map: 'skullhollow' }, twist: { kind: 'many', n: 2, k: 3 },
        offer: "The Bone-Beetles are rolling the old bones down into the cracks, all one way. Feeding it.\n\nTwelve of them. They roll in threes, so catch three at once with one blow, twice. Tor says that's showing off. I say it's quicker.",
        done: "The bones are staying where they lie. Good.\n\nIt will be hungry now. Hungry things come up to look for food.",
        reward: { exp: 0.25, gold: 12000, item: 5, dust: 10 } },
      { id: 'hp_maw3', level: 149, after: 'hp_maw2', name: 'The Mire-Herald', goal: { kill: 12, enemy: 'marrowwight', map: 'marrowpits' }, twist: { kind: 'leader', name: 'The Mire-Herald', affix: 'volatile' },
        offer: "Something has come up in the Marrow Pits. The Marrow-Wights follow it the way calves follow a cow. It goes ahead of the hunger, like a herald before a king.\n\nPut it back in the ground. Careful at the end: it bursts.",
        done: "Gone, and no song for it.\n\nNow the hunger will come up itself. Go through the Boss Hall, from any town, and meet it where it lives. I will sing you the going-down song, so you know the way back up.",
        reward: { exp: 0.35, gold: 16000, item: 6, dust: 14 } },
    ],
  },
  vaelmor: {
    giver: 'mc_ren', town: 'Mistcup', boss: 'Vaelmor the Unslept', level: 160,
    sign: { id: 'hp_vael_s', map: 'cloudgate', spot: 'mid', title: 'A watch rota in stone',
      text: "A rota cut into a pillar: names, and the hours of their watch, kept for years. Every name has been struck through, one by one, as they died.\n\nAll but the last. VAELMOR, FROM DUSK. There is no hour he was relieved." },
    quests: [
      { id: 'hp_vael1', level: 156, name: 'From Dusk', goal: { sign: 'hp_vael_s' },
        offer: "Our order keeps the Stair. We have kept it for six hundred years, in shifts, and we keep a record of every watch.\n\nThere is one watch that was never ended. The rota is on a pillar at the Cloudgate. Read it, and you will know why I cannot sleep easily myself.",
        done: "From dusk, and never relieved. The war he watched for ended before this monastery was built.\n\nNobody went up to tell him. Nobody could find him. Some nights the novices see a lantern on the ridge that is not ours.",
        reward: { exp: 0.15, gold: 9000 } },
      { id: 'hp_vael2', level: 158, after: 'hp_vael1', name: 'The Kites Keep Watch', goal: { kill: 12, enemy: 'kitehawk', map: 'kitewind' }, twist: { kind: 'parry', n: 3 },
        offer: "The Kite-Hawks on the ridge have started to circle in fours, at the hours of the old watch. As if they had been told to.\n\nTwelve of them, and turn aside three of the feathers they throw (not the dives: those you step out of). If they are his sentries, he should feel his line thin.",
        done: "The ridge is quiet at the hour. The novices slept.\n\nI went up myself at dusk. The lantern moved. Towards the Stair, very slowly, the way an old man walks.",
        reward: { exp: 0.25, gold: 13000, item: 5, dust: 10 } },
      { id: 'hp_vael3', level: 159, after: 'hp_vael2', name: 'The Last Sentry', goal: { kill: 12, enemy: 'stonelion', map: 'cloudgate' }, twist: { kind: 'leader', name: 'The Last Sentry', affix: 'shielded' },
        offer: "The stone lions at the Cloudgate were carved to guard the gate. One of them guards him instead. It has turned to face the ridge.\n\nBreak the Last Sentry, and he will have no one left to keep watch with him. Then someone must go and tell him the war is over. I am too old. I think it was always going to be you.",
        done: "The lion is down, and he is alone up there.\n\nGo through the Boss Hall, from any town, and find him. He will not believe you. Old soldiers never do. Be gentle, if he lets you, and if he does not, be quick.",
        reward: { exp: 0.35, gold: 18000, item: 6, dust: 16 } },
    ],
  },
  sablewing: {
    giver: 'mc_suki', town: 'Mistcup', boss: 'The Sablewing Matriarch', level: 175,
    sign: { id: 'hp_sable_s', map: 'deep9', spot: 'mid', title: 'Wings in the glass',
      text: "A pane of the singing glass, and pressed into it, as if it had flown in while the glass was soft, a moth. Its wings are as wide as your two hands.\n\nAll round it the glass is dark. Whatever light the Choir sings with has gone out of this pane." },
    quests: [
      { id: 'hp_sable1', level: 171, name: 'Dark Glass', goal: { sign: 'hp_sable_s' },
        offer: "I make kites that carry lanterns, for the festival. This year the lanterns came back black. Not burnt. Put out, from the inside.\n\nThe pilgrims who go down into the Deep say the Glass Choir has a dark pane now. Will you look? You go further down than any of them.",
        done: "A moth. Of course it's a moth.\n\nMy grandmother said every moth that ever flew at a candle has a mother, and she is waiting for them all to come home. She's tired of losing them to the light. So she puts the lights out.",
        reward: { exp: 0.15, gold: 11000 } },
      { id: 'hp_sable2', level: 173, after: 'hp_sable1', name: 'Wish-Lights Going Out', goal: { kill: 12, enemy: 'wishling', map: 'deep9' }, twist: { kind: 'streak', k: 4, gap: 8 },
        offer: "The Wishlings in the Choir are little lights. Her children circle them until they go dark, and then the Wishlings turn on anyone with a lamp.\n\nTwelve of them, and four together, quickly, before the moths can gather on them again.",
        done: "The Choir has a little more light. I could hear it from the stair, I swear I could.\n\nShe will have felt that. She'll send something to see who's lighting candles in her house.",
        reward: { exp: 0.25, gold: 15000, item: 5, dust: 12 } },
      { id: 'hp_sable3', level: 174, after: 'hp_sable2', name: 'The Candle-Snuffer', goal: { kill: 10, enemy: 'hush', map: 'deep10' }, twist: { kind: 'leader', name: 'The Candle-Snuffer', affix: 'swift' },
        offer: "In the Quiet, below the Choir, there's a Hush that walks ahead of the others with its hand cupped, like someone shielding a flame. Only it isn't shielding it. It's closing.\n\nThe Candle-Snuffer. Stop it, and she'll have to come out herself.",
        done: "Then she's coming.\n\nGo through the Boss Hall, from any town, and take a light with you. Here: one of my kite-lanterns. It won't hold out against her, but it will hold out long enough for you to see her coming.",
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
      { id: 'hp_crown2', level: 188, after: 'hp_crown1', name: 'A Court of Thurifers', goal: { kill: 12, enemy: 'thurifer', map: 'answers' }, twist: { kind: 'parry', n: 3 },
        offer: "Up the Sky Road there is a Court of Answers, and its Thurifers swing censers as if for a coronation. I have smelt that smoke before. It was ours.\n\nTwelve of them, and turn three of their censer-swings aside. They are preparing a throne for something, and I would like them to stop.",
        done: "No more smoke. It drifted all the way down here, you know. Every courtier in Tarnish stood up when they smelt it, without meaning to. So did I.",
        reward: { exp: 0.25, gold: 18000, item: 5, dust: 14 } },
      { id: 'hp_crown3', level: 189, after: 'hp_crown2', name: 'The Pretender', goal: { kill: 12, enemy: 'veiled', map: 'wants' }, twist: { kind: 'leader', name: 'The Pretender', affix: 'reflective' },
        offer: "In the Hall of Wants, one of the Veiled has put on the robes of state and walks as a king walks. The others make way for it.\n\nThe crown will not be worn by just anyone. It is choosing its king. Do not let it choose that one. Mind: what you strike, it gives back.",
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
