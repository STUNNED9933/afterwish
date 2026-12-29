// (2.102.0) The night every hero begins with. Ko Ko, 30 December 2026: "when i deleted my bulwark and created a new one, there was nothing to pique the player's interest in the world of AfterWish. There
// should have been a hook in the early story, that is really good." Only a browser's very first hero had an opening; one made for the server world had none at all.
// So: the night the star fell, played with everything the path will ever do; and when the star comes down it speaks, and asks what you want. Then you wake up, and Elder Wren hears of it.
// What was answered is kept with the hero for good (`asked`), because it will be asked again. Who is speaking, and what it knows, is not written here.
export const ASKED = ['live', 'them', 'nothing'];
export const cleanAsked = (v) => (ASKED.includes(v) ? v : undefined);
/** (the command `asked`) Once, and never changed. */
export function sayAsked(w, id) { const p = w.player; if (!p || p.asked || !cleanAsked(id)) return false; p.asked = id; return true; }

export const VOICE = {
  first: ['There you are.', "That was very brave of you, and now you're dying. You can ask me for something, if you like. People do."],
  choices: [['live', 'I want to live.'], ['them', "Don't let anybody else die."], ['nothing', "I don't want anything from you."]],
  answer: {
    live: ['Of course you do.', "That isn't what you asked me for last time."],
    them: ["How funny. Somebody else is asking me for that right now, word for word.", 'You asked for something much smaller, last time.'],
    nothing: ['Nobody ever says that to me.', 'Only you. You said it last time as well.'],
  },
  last: "Go on, then, wake up. I'll ask you again when you're bigger.",
  dark: 'You have that dream every night. It has never talked to you before.',
};
/** What each path wakes up with: something of somebody's they have never been. */
export const WAKES = {
  berserker: "You wake up laughing at something your son said. You haven't got a son.",
  bulwark: "You wake up telling a man called Gorran your name. You've never met anybody called Gorran.",
  samurai: "You wake up tasting salt and shouting for Rin to hurry up. You don't know anybody called Rin.",
  sharpshooter: "You wake up telling a boy to breathe out before he lets go. There isn't any boy.",
  windrunner: "You wake up halfway to the door with a letter for Mrs Anselm. There's no letter, and you don't know who she is.",
  grovekeeper: "You wake up, and for a moment you can't think what hands are for.",
  assassin: "You get up to make porridge for forty children, and you're at the door before you remember that there aren't any.",
  shadowdancer: "You wake up knowing exactly where Lisbet's shoes are. You don't know anybody called Lisbet.",
  corsair: "You wake up counting heads, and you get all the way to sixty. There's nobody there.",
  pyromancer: "You wake up knowing how many logs Mrs Hodge has got left. You've never met a Mrs Hodge.",
  frostbinder: "You wake up calling for your daughter. You haven't got a daughter.",
  leymage: "You wake up in the middle of answering somebody called Wil. You don't know what he asked you, or who he is.",
  whalesinger: 'You wake up humming. A very long way off, something hums it back.',
  soulstitcher: "You wake up with a red thread tied round your finger. You didn't tie it.",
  dawnwing: 'You wake up on the floor with your arms out. You were so sure that they were going to hold you.',
};
/** Elder Wren, when she hears that it talked. */
export const WREN_HEARS = {
  start: [['', 'You tell her that this time, it talked to you.'], ['wren', 'It what?'], ['', "She sits down very slowly. She asks you what it wanted, and you tell her that it wanted to know what you want."], ['wren', 'And what did you say to it? Tell me exactly, please, love, this matters.']],
  live: [['', 'You tell her that you said you want to live.'], ['wren', "Oh, good. Good! That's a perfectly sensible thing to want. I was so frightened that you were going to say something kind."]],
  them: [['', "You tell her that you asked it not to let anybody else die."], ['wren', "No. Oh, no, my love, don't ever ask it for that. I know that you meant it kindly. That's what's so horrible about it."]],
  nothing: [['', "You tell her that you said you don't want anything from it."], ['', 'She laughs, and then she has to wipe her eyes.'], ['wren', 'You were rude to it? Good! You go on being rude to it.']],
  end: [['', "Her hands are shaking. She sees you looking, and she puts them in her lap."], ['wren', "If it ever asks you again, you come and get me, and I don't care what time it is. And please don't tell the others yet. Not even Bram."], ['wren', "Now then. Sit here with me for a minute. I think it's about time that you saw what's out on that road."]],
};
