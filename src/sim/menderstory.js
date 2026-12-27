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
  },
  tr_soulstitcher: {
    name: 'Dorcas Finch', role: 'Retired army surgeon', trainer: 'soulstitcher',
    look: { robe: 0x7a2a3a, trim: 0xe8e0d4, hair: 0x5a4a44, scale: 0.96 },
    greet: "If you're bleeding, sit there. If you're not, sit there anyway and let me check. People never tell me the truth about it.",
  },
  tr_dawnwing: {
    name: 'Piers Holloway', role: 'Retired mountain rescuer', trainer: 'dawnwing',
    look: { robe: 0xc89030, trim: 0xf0ead8, hair: 0x6a4a2a, scale: 1.08 },
    greet: "Hello there. I spent forty years getting folk down off that mountain, so forgive me if I look at your boots first. ...Good boots. What do you need?",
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
    offer: "You're early. It's not dusk for hours, and you never come near that rope before you have to.\n\nYou've rung my bell every night since your arms would reach. And every night, when you ring it, the Husks on the road stop where they are till it's done. When I ring it they don't. I've tried. I've tried it in your hat.\n\nSo take a bell to them. Five, up the Greenwood road. Stand near enough that two of them get the same stroke.",
    done: "Two at one stroke, and they went down soft?\n\nWell, that settles it. It was never the bell. I'd better start being nicer to you.",
    reward: { exp: 0.5, gold: 40, item: 1, slot: 'helm' },
  },
  or_h2: {
    giver: 'odile', cls: 'mender', origin: 'mender', level: 3, after: 'or_h1', name: 'Clean Linen', goal: { gather: 4, item: 'Strip of Linen', enemy: 'grunt', map: 'greenwood', chance: 0.6 },
    offer: "I'm out of bandage. I've had the altar cloth, and I've had the other altar cloth.\n\nThere's a laundry cart went over up the road, years back, and some of them are still wearing what was in it. Four good strips. It'll want boiling, so never mind the state of it.",
    done: "That'll boil up lovely. That's a week of knees.\n\nPip's in here every other day with a knee. I've told him the gate isn't for climbing. I've told him in three different voices.",
    reward: { exp: 0.4, gold: 50 },
  },
  or_h3: {
    giver: 'th_wenna', cls: 'mender', origin: 'mender', level: 5, after: 'or_h2', name: 'Settling the Swarm', goal: { kill: 8, map: 'thistledown' }, twist: { kind: 'parry', n: 2 },
    offer: "Odile's bell-ringer. Good. You know you ring to a swarm to bring it down? My mother used a pan.\n\nMine won't come down. Too much tramping about on the meadow. Eight of whatever's doing it, please, and when they swing, turn a couple aside. Don't jump back. Jumping back is what sets the bees off.",
    done: "Hear that? Down they come. Straight into the box, good as gold, and you hadn't even finished ringing.\n\nThey did that for somebody yesterday, too. I was in the far field. I heard a handbell, and I thought it was you.",
    reward: { exp: 0.6, gold: 70, item: 1, slot: 'chest' },
  },
  or_h4: {
    giver: 'th_wenna', cls: 'mender', origin: 'mender', level: 7, after: 'or_h3', name: 'One Hive Too Many', goal: { sign: 'thistle_hive' },
    offer: "I've thirty hives. I count them every morning, it's how I wake up. There's thirty-one.\n\nIt's stood off by itself on the east side, and I'm not lifting a lid I didn't put on. Would you? They like you.",
    done: "Bandage? In a hive?\n\nAnd scrubbed. Do you know how long it takes to scrub a hive? Whoever she is, she's left a dressing box where folk get hurt and not said a word to anybody. You'd think Odile would know her.",
    reward: { exp: 0.4, gold: 60, tickets: 1 },
  },
  or_h5: {
    giver: 'odile', cls: 'mender', origin: 'mender', level: 9, after: 'or_h4', name: 'Visiting Hours', goal: { kill: 8, enemy: 'grunt', map: 'greenwood' }, twist: { kind: 'leader', name: 'The Night Porter', affix: 'vampiric' },
    offer: "There's one still pushes a stretcher up and down that road. Nothing on it. He was a porter, I think. He stops by every one of the others and waits, and then he moves on to the next.\n\nHe'd want relieving. The ones he's collected first, then him. Every blow he lands does him good, so don't let him land any.\n\nLeave him the stretcher.",
    done: "You left it where he could find it? Good.\n\nNow go and stand up straight. There's a woman by the well who has been through my cupboards. Every bottle's turned label out. She says my shelves are a disgrace and she wants to see the one who rings the bell.",
    reward: { exp: 0.7, gold: 120 },
  },
  job1_mender: {
    giver: 'm_mender', cls: 'mender', level: 10, minLevel: 10, first: true, name: 'The First Job: Mender', goal: { kill: 12, map: 'greenwood' }, twist: { kind: 'parry', n: 2 },
    offer: "You're the bell. I'm Bellamy. We'll all have to live with that.\n\nI've four more things to teach you and I don't teach people who fall over. You can't mend anybody from the floor.\n\nA dozen on the Greenwood Trail, with what you've got. Turn two of their blows, so I know you'll stand still for it. Then come back and show me your hands.",
    done: "Twelve, and no blood on you that's yours. Right.\n\nYou're a Mender. Here are your four. One of them is for when it's all gone wrong. You'll know which, because you'll have forgotten the others.",
    reward: { exp: 0.5, gold: 80, job1: true },
  },
  job2_mender: {
    giver: 'm_mender', cls: 'mender', level: 30, minLevel: 30, second: true, name: 'The Second Job: Mender', goal: { kill: 8, map: 'keep' },
    twist: { kind: 'leader', trial: true, name: 'The Ward Sister', type: 'shaman', affix: 'frostbound', level: 30, hp: 35, scale: 1.5, at: 1 },
    offer: "You want to know what comes next. Shut the door. There's no door. Stand closer.\n\nI had a sister on nights at the Warden's Keep. Best I ever trained. She wouldn't leave when they told us to leave, because there were still beds with people in. She's still doing the round.\n\nPut down eight of what walks that Keep and she'll come and see who's making the noise. She'll have her guard up. Turn her blow and it comes down. Then tell her the shift's over. Those words. She'll want to hear it from staff.",
    waiting: "She's still on. Eight in the Warden's Keep, and she'll come to see what the noise is. Turn her blow first. And say it properly: the shift's over.",
    done: "Did she put the lamp down?\n\n...Good. She never would, for me.\n\nThree ways on from here. Come and look at them. Take your time, I've sat down.",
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
    wake: "Morning, my lamb. You were singing in your sleep. Come over here to me.",
    gift: "This bell rang at my harbour for thirty years. It brings people home. You have it.",
    parry: "Watch the golem, my lamb. It goes pale just before it swings. Block it then.",
    dodge: "That's it. If the ground goes red, you can't block that. Come away from it.",
    red: ["Come off the red, my lamb!", "You can't block that one. Just come away.", "Watch the ground. It's like rocks under water."],
    doneHit: "You got a bit knocked about. You kept going, though. That's what counts.",
    doneClean: "It never touched you! I had the bandages ready and everything.",
    husk: "There's a Husk on the fence! I'm too old, my lamb. Can you see to it?",
    pack: "It's getting up again. They can't rest, poor things. And there's two more!",
    big: "Oh, that's a big one. Keep ringing that bell, and don't let it corner you!",
    light: "Your light's gone bright and steady. Something's listening. Ring for it!",
    after: "Did you hear that? Something sang back. I haven't heard that in years.",
    gate: "Elder Wren wants you, through the gate. You tell her what you heard, my lamb.",
  },
  tr_soulstitcher: { // Dorcas Finch
    wake: "You had a bad night. Walk over to me, please. I want to see that you're steady.",
    gift: "This staff comes from my field hospital. It's helped a lot of people. Use it well.",
    parry: "The golem goes pale before it swings. Block then, and I won't have to stitch you.",
    dodge: "Good. If the ground turns red, blocking won't help. Get out of it.",
    red: ["Get out of the red!", "You can't block that. Move your feet.", "Watch the ground. I don't want to patch you up."],
    doneHit: "Bruises, nothing broken. I've checked. You can carry on.",
    doneClean: "Not a mark on you. I brought a full bag out here for nothing. Good.",
    husk: "That's a Husk on the fence. It can't feel much. Stop it before it hurts someone.",
    pack: "It's getting up again. I've seen it a thousand times. And there are two more.",
    big: "I can't treat what that would do to you. Don't let it hit you!",
    light: "Your light's stopped shaking. Good. Whatever it is, use it now!",
    after: "Twenty-six years a surgeon, and I've never seen anything like that.",
    gate: "Go and see Elder Wren, through the gate. Slowly. You've had a shock.",
  },
  tr_dawnwing: { // Piers Holloway
    wake: "There you are. You fell out of bed again last night. Come here, I've got something.",
    gift: "This staff has pulled a lot of folk off that mountain. It's your turn with it now.",
    parry: "Watch the golem. It goes pale just before it swings. Block it right then.",
    dodge: "Good. If the ground goes red, don't try to block it. Get clear.",
    red: ["Get clear! Get clear!", "You can't block that one. Just move.", "Treat red ground like loose rock. Don't stand on it."],
    doneHit: "A few scrapes. Everyone gets those. You kept your feet, and that's what matters.",
    doneClean: "Not a scratch. I've known mountain guides who weren't that quick.",
    husk: "There's a Husk on the fence! My knees are finished, so it's up to you. Go!",
    pack: "It's getting up again. They always do. And there's two more behind it!",
    big: "Look out! That's a big one! Don't let it get on top of you!",
    light: "Your light's shining like a beacon. Use it! Go on!",
    after: "The last time I saw a light like that, it saved three children.",
    gate: "Elder Wren's waiting for you, through the gate. You did well. Go on.",
  },
};
export const onS = (t) => (CONFIG.MENDER ? t : {});
