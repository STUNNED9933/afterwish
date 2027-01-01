// The Mender's people and first story (docs/design/mender.md): her instructor, the three retired hands who teach the opening, the five quests of her own, and the two Jobs' tests. In the game's
// tables only while CONFIG.MENDER is on (story.js, opening.js, maps.js). The rules for every line are ui/opening.js's: nobody speaks outside their trade, no tidy sayings, no unearned praise.
import { CONFIG } from '../config.js';

export const M_TRAINERS = { whalesinger: 'tr_whalesinger', soulstitcher: 'tr_soulstitcher', dawnwing: 'tr_dawnwing' };
export const M_GIFTS = { whalesinger: "The Harbour's Old Bell", soulstitcher: 'Field Hospital Staff', dawnwing: 'Mountain Rescue Staff' };

export const M_MAP = {
  bell_yard: {
    name: 'The Bell Yard', theme: 'town', safe: true, tutorial: true, radius: 17, level: 1, levelSpan: 0,
    blurb: "Behind the chapel, where Haven's dusk bell hangs",
    roster: {}, spawns: 0, trees: 9, rocks: 2, houses: 2,
    portals: [{ to: 'town', angle: 0 }],
  },
};
export const M_PLACE = { bell_yard: { who: 'tr_whalesinger', bram: [9.2, 4.2], start: [-9.0, -3.4], golem: [1.0, -6.8], husk: [-1.5, 12.2] } };
export const M_PROPS = { bell_yard: { set: ['church_yellow', 'home_a_blue'], props: [['sack', 'crate_open'], ['barrel', 'crate_s']] } };

export const M_NPCS = (at) => ({
  tr_whalesinger: {
    name: 'Morwenna Teague', role: 'Retired harbour singer', trainer: 'whalesinger',
    look: { robe: 0x2a6a8a, trim: 0xe0d8c0, hair: 0xc8ccd0, scale: 1 },
    greet: "Come in, my lamb, and shut the door, there's a draught. Did you hear him last night? No? I left my window open, just in case.",
    idle: "I've nothing to teach you today, my lamb. Go down to the water if you've a minute, and hum something. It doesn't matter what.",
  },
  tr_soulstitcher: {
    name: 'Dorcas Finch', role: 'Retired army surgeon', trainer: 'soulstitcher',
    look: { robe: 0x7a2a3a, trim: 0xe8e0d4, hair: 0x5a4a44, scale: 0.96 },
    greet: "If you're bleeding, sit there. If you're not, sit there anyway and let me check. People never tell me the truth about it.",
    idle: "No lesson today. My hands are resting, and so should yours be. Have you got a button loose? Give it here.",
  },
  tr_dawnwing: {
    name: 'Piers Holloway', role: 'Retired mountain rescuer', trainer: 'dawnwing',
    look: { robe: 0xc89030, trim: 0xf0ead8, hair: 0x6a4a2a, scale: 1.08 },
    greet: "Hello there. I spent forty years getting folk down off that mountain, so forgive me if I look at your boots first. ...Good boots. What do you need?",
    idle: "Nothing new today. It's good weather, so nobody's stuck up there. I check every morning anyway.",
  },
  m_mender: {
    name: 'Matron Bellamy', role: 'Master of Mending', at, masterCls: 'mender',
    look: { robe: 0xe8e0c8, trim: 0x3a7a78, hair: 0x9a948c, scale: 0.98 },
    greet: "Hands. Both sides. Good, you wash.\n\nI ran the ward at Asterfell gate: sixty beds, four staff, one bell. When I rang it they came running, and I never had to ring it twice. What do you need?",
    choose: "There you are. Sit on something that isn't me.\n\nThree ways to do this work. There's them who sing, and something very large sings back. There's them with a needle. And there's them who won't wait for the stretcher, and go and fetch people out themselves. All three get there. Pick the one you'll still be doing at four in the morning.\n\nLook down the well before you say. Everyone's told to, so I'm telling you. It showed me a woman asleep in a chair. I've been looking forward to her ever since. You'll see three, and you won't know any of them. Don't fret about it. New staff are always strangers for a week.",
    early: "Not yet. Level 200, with your fifth calling. It'll come to you on the round. You needn't queue.",
    active: "Three ranks over, at least. Eat first.",
    after: "Still on your feet? Then so is somebody else. Off you go.",
    trials: {
      whalesinger: { offer: "Into the Nightmare, three ranks over your measure, at least. Take the big fellow. Keep them between you.", done: "I heard that from here. So did the crockery.\n\nTidecaller, it says on your papers now. Tell him to mind the washing line." },
      soulstitcher: { offer: "Into the Nightmare, three ranks over your measure, at least. Small stitches. No knots you can't undo.", done: "Let me see the seam. ...Straight. All the way along.\n\nFateweaver. It's a daft title. It's a good seam." },
      dawnwing: { offer: "Into the Nightmare, three ranks over your measure, at least. And use the door on the way out, for once.", done: "Back by breakfast. With both boots.\n\nMorningstar. That's you on days, then." },
    },
  },
});

export const M_SIGNS = {
  thistle_hive: { map: 'thistledown', spot: [16, 12], title: 'The thirty-first hive', text: "Thirty hives stand in rows. This one stands by itself, and it is empty, and somebody has scrubbed it.\n\nInside is a folded cloth, a clean needle, a corked bottle and a slip of paper: FOR WHOEVER GETS HERE FIRST. The cloth is boiled white. The bottle is full.\n\nThe ink has not had time to brown." },
};

export const M_QUESTS = {
  or_h1: {
    giver: 'odile', cls: 'mender', origin: 'mender', level: 1, name: 'The Dusk Bell', goal: { kill: 5, enemy: 'grunt', map: 'greenwood' }, twist: { kind: 'many', k: 2, n: 1 },
    offer: "You're early. You don't usually come near that bell rope until dusk.\n\nI want to try something. Every evening, when you ring it, the Husks on the road stop and stand still until it's over. When I ring it, they don't. I've tried it many times. I've even tried it in your hat.\n\nSo take a handbell up the Greenwood road, and put five of them to rest. Stand close enough to catch two of them with the same stroke.",
    done: "You caught two with one stroke, and they went down gently?\n\nThen it was never the bell. It's you. I've been oiling that thing for eleven years.",
    reward: { exp: 0.5, gold: 40, item: 1, slot: 'helm' },
  },
  or_h2: {
    giver: 'odile', cls: 'mender', origin: 'mender', level: 3, after: 'or_h1', name: 'Clean Linen', goal: { gather: 4, item: 'Strip of Linen', enemy: 'grunt', map: 'greenwood', chance: 0.6 },
    offer: "I've run out of bandages. I've already cut up both of the altar cloths.\n\nA laundry cart turned over up the road, years ago, and some of the Husks are still wearing what was in it. Please bring me four good strips of linen. It doesn't matter how dirty they are, because I'm going to boil them.",
    done: "These will boil up very nicely. That's enough for a week of children's knees.\n\nMost of them are Pip's. He keeps climbing the gate. I've stopped telling him not to, and now I just keep the kettle on.",
    reward: { exp: 0.4, gold: 50 },
  },
  or_h3: {
    giver: 'th_wenna', cls: 'mender', origin: 'mender', level: 5, minLevel: 5, after: 'or_h2', name: 'Settling the Swarm', goal: { kill: 8, map: 'thistledown' }, twist: { kind: 'parry', n: 2 },
    offer: "You're Odile's bell-ringer, aren't you? Then you know that you can ring a swarm down out of a tree. My mother used to do it with a pan.\n\nMine won't come down, because there's too much stamping about on the meadow. Please clear away eight of whatever's doing it. When they swing at you, turn two of the blows aside instead of jumping back. It's the jumping that upsets the bees.",
    done: "Listen. They're coming down. They've gone straight into the box, and you hadn't even finished ringing.\n\nThey did that yesterday as well. I was in the far field, and I heard a handbell. I thought it was you.",
    reward: { exp: 0.6, gold: 70, item: 1, slot: 'chest' },
  },
  or_h4: {
    giver: 'th_wenna', cls: 'mender', origin: 'mender', level: 7, after: 'or_h3', name: 'One Hive Too Many', goal: { sign: 'thistle_hive' },
    offer: "I've got thirty hives. I count them every morning while I wake up. This morning there were thirty-one.\n\nThe new one is by itself on the east side, and I don't like to lift a lid that I didn't put on. Would you look inside for me? The bees like you.",
    done: "There were bandages in it?\n\nAnd somebody had scrubbed it clean. That takes all day. So she's left a box of dressings just where people get hurt, and she never told anyone. Ask Odile about it. I think she might know who it is.",
    reward: { exp: 0.4, gold: 60, tickets: 1 },
  },
  or_h5: {
    giver: 'odile', cls: 'mender', origin: 'mender', level: 9, after: 'or_h4', name: 'Visiting Hours', goal: { kill: 8, enemy: 'grunt', map: 'greenwood' }, twist: { kind: 'leader', name: 'The Night Porter', affix: 'vampiric' },
    offer: "One of the Husks pushes an empty stretcher up and down that road. I think he used to be a porter. He stops beside each of the others and waits, and then he goes on to the next one.\n\nI'd like somebody to tell him that he can go home. Put seven of the ones he's waiting for to rest first, and then him. He gets stronger every time he hits you, so try not to let him.\n\nPlease leave him the stretcher.",
    done: "You left it where he could reach it? Thank you.\n\nNow, go and wash your face. There's a woman by the well who has been through all my cupboards, and she's turned every bottle round so that the label faces out. She says she wants to meet whoever rings the bell.",
    reward: { exp: 0.7, gold: 120 },
  },
  job1_mender: {
    giver: 'm_mender', cls: 'mender', level: 10, minLevel: 10, first: true, name: 'The First Job: Mender', goal: { kill: 12, map: 'greenwood' }, twist: { kind: 'parry', n: 2 },
    offer: "So you're the one who rings the bell. I'm Bellamy. I taught nurses for thirty years, before the hospital closed.\n\nI can teach you four more skills. But you can't look after anybody if you're lying on the floor yourself, so first I want to see that you can stay on your feet.\n\nPut twelve of them to rest on the Greenwood Trail, and turn two of their blows aside. Then come back and show me your hands.",
    done: "That's twelve, and none of that blood is yours. I've had nurses with ten years behind them come back from less than that and need a bed.\n\nYou're a Mender now. Here are your four skills. One of them is for the day when everything has gone wrong. I hope you never need it, but learn that one first.",
    reward: { exp: 0.5, gold: 80, job1: true },
  },
  job2_mender: {
    giver: 'm_mender', cls: 'mender', level: 30, minLevel: 30, second: true, name: 'The Second Job: Mender', goal: { kill: 8, map: 'keep' },
    twist: { kind: 'leader', trial: true, name: 'The Ward Sister', type: 'shaman', affix: 'frostbound', level: 30, hp: 13, scale: 1.5, at: 1 },
    offer: "I had a student who was on nights at the Warden's Keep. She was the best I ever taught. When we were all told to leave, she stayed, because there were still people in the beds.\n\nShe's still doing her rounds.\n\nPut eight of the things in that Keep to rest, and she'll come to see who is making the noise. She'll be guarding herself, so turn her blow aside and her guard will drop. Then please tell her that her shift is over. Use those words. She'll want to hear them from one of us.",
    waiting: "She's still on. Eight in the Warden's Keep, and she'll come to see what the noise is. Turn her blow first. And say it properly: the shift's over.",
    done: "Did she put her lamp down?\n\nThank you. I asked her to, on the last night, and she wouldn't.\n\nThere are three ways to go on from here, and I'll show you all of them. Take your time. I'm going to sit down for a minute.",
    reward: { exp: 0.5, gold: 300, job2: true },
  },
};
export const M_ORIGIN = {
  mender: { name: 'The Dusk Bell', quests: ['or_h1', 'or_h2', 'or_h3', 'or_h4', 'or_h5'], people: ['odile', 'th_wenna'], master: 'm_mender', title: 'duskbell',
    lede: 'You ring the bell at dusk. While it sounds, the Husks on the road stand still. They only do it for you.',
    about: "Sister Odile's chapel has one bell and one ringer. You also hold the bowl, fetch the linen and sit up with whoever cannot sleep, because somebody has to and you live nearest. Nobody has worked out why the road goes quiet when you ring. Sister Odile has a list of reasons it cannot be, and you have crossed most of them off." },
};
export const M_WAITING = "A dozen, on the Greenwood Trail. I've got a chair and a flask, so I'm in no hurry. You might be.";

/** What the three say in the opening (ui/opening.js LINES). */
export const M_LINES_OPENING = {
  tr_whalesinger: { // Morwenna Teague
    wake: "Morning, my lamb! You were singing in your sleep, did you know? Come over here to me.",
    gift: "This rang at my harbour for thirty years and it always brought them home. You have it.",
    parry: "Watch the golem, my lamb. It goes ever so pale before it swings, and then you block.",
    dodge: "That's it, lovely! If the ground goes red you can't block that, so you come away.",
    red: ["Come off the red, my lamb!", "You can't block that one, so just come away from it.", "Watch the ground. It's like rocks under the water!"],
    doneHit: "You got a bit knocked about, but you've got it already! That took me a whole year.",
    doneClean: "It never touched you! And there's me stood here with all the bandages ready.",
    husk: "There's a Husk on the fence! I'm far too old for that, my lamb, can you see to it?",
    pack: "It's getting up again. They can't ever rest, poor things. And there's two more!",
    big: "Oh, that's a big one. You keep ringing that bell and don't let it corner you!",
    light: "Your light's gone all bright and steady. I think something's listening. Ring for it!",
    after: "Did you hear that? Something sang back! I haven't heard that in years and years.",
    gate: "Elder Wren wants you through the gate. You tell her what you heard, my lamb.",
  },
  tr_soulstitcher: { // Dorcas Finch
    wake: "You had a terrible night. Walk over to me, please, I want to see if you're steady.",
    gift: "It's from my field hospital and it's helped a lot of people, so please use it well.",
    parry: "It goes pale before it swings. Block it then and I won't have to stitch you up.",
    dodge: "Good. If the ground turns red, though, blocking won't help you at all, so get out.",
    red: ["Get out of the red!", "You can't block that. Move your feet!", "Watch the ground, please. I really don't want to patch you up."],
    doneHit: "Bruises, nothing broken, and you learned that in one morning. I needed a whole summer.",
    doneClean: "Not a mark on you. I carried a full bag out here for nothing, and I'm glad I did.",
    husk: "That's a Husk on the fence. It can hardly feel a thing, so stop it before it hurts us.",
    pack: "It's getting up again. I've seen it a thousand times and I still hate it. Two more!",
    big: "I can't treat what that thing would do to you, so do not let it hit you!",
    light: "Your light's stopped shaking, and that's good. Whatever it is, use it now!",
    after: "I was a surgeon for twenty-six years and I've never seen anything like that.",
    gate: "Go and see Elder Wren through the gate, and take it slowly. You've had a shock.",
  },
  tr_dawnwing: { // Piers Holloway
    wake: "There you are! You fell out of bed again last night. Come here, I've got something.",
    gift: "This has pulled a lot of folk off that mountain, and now it's your turn with it.",
    parry: "Watch the golem. It goes pale right before it swings, and that's when you block it.",
    dodge: "Aye, good! If the ground goes red, though, don't you try to block it. Get clear.",
    red: ["Get clear! Get clear!", "You can't block that one, so just move!", "It's like loose rock, that red. You don't stand on it!"],
    doneHit: "A few scrapes, and you kept your feet. I've trained folk for years who couldn't do that.",
    doneClean: "Not a scratch! I've known mountain guides who weren't half that quick.",
    husk: "There's a Husk on the fence! My knees are finished, so it's up to you. Go on!",
    pack: "It's getting up again, they always do, and there's two more right behind it!",
    big: "Look out! That's a big one, don't let it get on top of you!",
    light: "Your light's shining like a beacon! Use it! Go on!",
    after: "The last time I saw a light like that, it saved three children.",
    gate: "Elder Wren's waiting for you through the gate. You did really well. Go on, now.",
  },
};
export const onS = (t) => (CONFIG.MENDER ? t : {});
