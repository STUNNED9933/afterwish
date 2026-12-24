// (1.9) Emotes and stickers: ways to say something without a word.
// Emotes: the hero does something (wave, bow, dance, sit...), until they move or act (or, for a once-off, until it
// is done). Stickers: a picture pops up over their head for a few seconds, like a League emote. The faces are
// everyone's from the start; the rest are earned, one for each boss, by beating it on Nightmare (world.js).
// Everyone near sees both: they are fields on the hero (p.emote, p.sticker), carried like the rest of them.

/**
 * clip: the animation on the hero's model, or 'posed:<id>' for one posed in code (render/emotepose.js, 1.19.3).
 * Every emote now holds until the hero moves or acts (1.19.3: a wave or a nod was over before anyone saw it).
 * next: pressing it again while it plays moves on to this one (the dances). hidden: not on the wheel of its own.
 * key: its key on the open wheel, past 1 to 9 and 0.
 */
export const EMOTES = [
  { id: 'wave', name: 'Wave', clip: 'posed:wave' },
  { id: 'bow', name: 'Bow', clip: 'posed:bow' },
  { id: 'nod', name: 'Yes', clip: 'posed:nod' },
  { id: 'no', name: 'No', clip: 'posed:no' },
  { id: 'laugh', name: 'Laugh', clip: 'posed:laugh' },
  { id: 'clap', name: 'Clap', clip: 'posed:clap' },
  { id: 'dance', name: 'Dance', clip: 'ual_Dance_Loop', next: 'dance2' },
  { id: 'angry', name: 'Angry', clip: 'posed:angry' },
  { id: 'proud', name: 'Proud', clip: 'posed:proud' },
  { id: 'sob', name: 'Cry', clip: 'posed:sob' },
  { id: 'sigh', name: 'Disappointed', clip: 'posed:sigh', key: '-' },
  { id: 'dance2', name: 'Dance', clip: 'posed:dance2', hidden: true, next: 'dance3' },
  { id: 'dance3', name: 'Dance', clip: 'posed:dance3', hidden: true, next: 'dance' },
];
export const EMOTE_BY_ID = Object.fromEntries(EMOTES.map((e) => [e.id, e]));
/** (1.19.3) the emotes on the wheel, in order */
export const WHEEL_EMOTES = EMOTES.filter((e) => !e.hidden);
/** (1.13.8) posed in code by the rig (rigged.js), not a clip */
export const POSED_EMOTES = new Set(EMOTES.filter((e) => e.clip.startsWith('posed:')).map((e) => e.clip));
/** The clips every hero model needs for these (rigged.js lends them to any model that lacks them). */
export const EMOTE_CLIPS = [...new Set(EMOTES.flatMap((e) => [e.clip, e.then].filter(Boolean)))].filter((c) => !POSED_EMOTES.has(c));
/** (1.13.8) emotes played a little quicker, with more snap (the clips were slow and soft) */
export const EMOTE_SPEED = { ual_Dance_Loop: 1.15 };

/** (2.48.0) How the people of the towns answer an emote near them (renderer.syncPeople): what they do, and the face over their head. */
export const ANSWERS = {
  wave: ['greet', 'happy'], bow: ['agree', 'happy'], nod: ['agree', 'happy'], no: ['look', 'question'], laugh: ['agree', 'laugh'], clap: ['greet', 'love'],
  dance: ['greet', 'music'], dance2: ['greet', 'music'], dance3: ['greet', 'wow'], angry: ['look', 'sweat'], proud: ['agree', 'wow'], sob: ['look', 'sad'], sigh: ['look', 'question'],
};
export const ANSWERS_OWN = { neve: { sob: 'love', angry: 'exclaim', sigh: 'love' }, pip: { dance: 'laugh', angry: 'laugh', proud: 'laugh' } };

export const STICKER_TIME = 3.2; // seconds over your head
export const STICKER_GAP = 1.5; // seconds before you can send another (nobody likes a wall of them)

/**
 * Stickers. free: everyone's. chibi: a small moving picture of the sender's own hero (src/ui/chibi). boss: earned by beating that boss on Nightmare (its first Nightmare kill).
 * line: what it says, if anything (drawn on it).
 */
export const STICKERS = [
  // the faces: everyone's
  { id: 'happy', name: 'Happy', free: true },
  { id: 'laugh', name: 'Laugh', free: true },
  { id: 'love', name: 'Love', free: true },
  { id: 'wow', name: 'Wow', free: true },
  { id: 'sad', name: 'Sad', free: true },
  { id: 'angry', name: 'Angry', free: true },
  { id: 'sweat', name: 'Phew', free: true },
  { id: 'question', name: '?', free: true },
  { id: 'exclaim', name: '!', free: true },
  { id: 'music', name: 'La la', free: true },
  // (23 Dec) the chibis: everyone's too. A small loop of the sender's own hero (src/ui/chibi: the drawings; the ids agree)
  { id: 'c_hello', name: 'Hello', free: true, chibi: true }, { id: 'c_thanks', name: 'Thank you', free: true, chibi: true }, { id: 'c_laugh', name: 'Laugh', free: true, chibi: true },
  { id: 'c_cry', name: 'Cry', free: true, chibi: true }, { id: 'c_angry', name: 'Angry', free: true, chibi: true }, { id: 'c_love', name: 'Love', free: true, chibi: true },
  { id: 'c_shock', name: 'Shocked', free: true, chibi: true }, { id: 'c_huh', name: 'Confused', free: true, chibi: true }, { id: 'c_sleepy', name: 'Sleepy', free: true, chibi: true },
  { id: 'c_gg', name: 'Good game', free: true, chibi: true }, { id: 'c_sorry', name: 'Sorry', free: true, chibi: true }, { id: 'c_think', name: 'Thinking', free: true, chibi: true },
  { id: 'c_cool', name: 'Proud', free: true, chibi: true }, { id: 'c_scared', name: 'Scared', free: true, chibi: true }, { id: 'c_ok', name: 'OK', free: true, chibi: true },
  { id: 'c_wow', name: 'Wow', free: true, chibi: true }, { id: 'c_pout', name: 'Pout', free: true, chibi: true }, { id: 'c_bye', name: 'Goodbye', free: true, chibi: true },
  { id: 'c_parry', name: 'Parry!', free: true, chibi: true }, { id: 'c_help', name: 'Help!', free: true, chibi: true }, { id: 'c_dance', name: 'Dance', free: true, chibi: true },
  { id: 'c_go', name: "Let's go", free: true, chibi: true }, { id: 'c_afk', name: 'Back soon', free: true, chibi: true }, { id: 'c_join', name: 'Join me?', free: true, chibi: true },
  // Votum
  { id: 'b_boss', name: 'Held the Gate', boss: 'boss', line: 'HELD!' },
  { id: 'b_boss2', name: 'Grow Quiet', boss: 'boss2', line: 'zzz' },
  { id: 'b_boss3', name: 'There You Are', boss: 'boss3' },
  { id: 'b_herald', name: 'Ring the Bells', boss: 'herald', line: 'DING!' },
  { id: 'b_cinder', name: 'Hungry', boss: 'cinder', line: 'nom' },
  { id: 'b_undertow', name: 'Who?', boss: 'undertow' },
  { id: 'b_rootmother', name: 'Bloom', boss: 'rootmother' },
  { id: 'b_choir', name: 'Sing Along', boss: 'choir' },
  { id: 'b_asker', name: 'Granted', boss: 'asker', line: 'OK' },
  { id: 'b_ianitor', name: 'In or Out?', boss: 'ianitor' },
  { id: 'b_arbiter', name: 'Objection', boss: 'arbiter', line: 'NO.' },
  { id: 'b_desiderium', name: 'Mine!', boss: 'desiderium', line: 'MINE' },
  { id: 'b_fiat', name: 'Denied', boss: 'fiat', line: 'NO' },
  { id: 'b_stillness', name: 'Enough', boss: 'stillness', line: '...' },
  // Lacuna
  { id: 'b_cairnlord', name: 'Rock Solid', boss: 'cairnlord' },
  { id: 'b_vesper', name: 'Smug', boss: 'vesper' },
  { id: 'b_circlekeeper', name: 'Watching You', boss: 'circlekeeper' },
  { id: 'b_ashmother', name: 'Puppy Eyes', boss: 'ashmother' },
  { id: 'b_ondra', name: 'Unimpressed', boss: 'ondra' },
  { id: 'b_lookback', name: 'Peekaboo', boss: 'lookback' },
  // (1.11.3) Chapter 2, Acts II and III (they had none, so a Nightmare win over them counted for nothing). `late`:
  // added after the weekly hunts and Dreadless were set, so neither changes (breach.js, titles.js)
  { id: 'b_seneschal', late: true, name: 'Name, Please', boss: 'seneschal', line: 'NAME?' },
  { id: 'b_regent', late: true, name: 'Hold Still', boss: 'regent' },
  { id: 'b_clockless', late: true, name: 'Tick Tock', boss: 'clockless', line: 'TICK' },
  { id: 'b_threadbearer', late: true, name: 'Wait For It', boss: 'threadbearer', line: 'WAIT' },
  // (1.9.1) Unbound Breaches: sealed at a level
  { id: 'br_seal', name: 'Sealed', breach: 5, line: 'SEALED' },
  { id: 'br_lord', name: 'Down You Go', breach: 10, line: 'BONK' }, // (1.9.13) the first Warlord
  { id: 'br_rank', name: 'Rank on Rank', breach: 30 },
  // (1.9.4) the Frostlight Festival stall
  { id: 'f_snow', name: 'Snowpal', festival: true },
  { id: 'f_gift', name: 'For You', festival: true },
  { id: 'f_cocoa', name: 'Cocoa', festival: true },
];
export const STICKER_BY_ID = Object.fromEntries(STICKERS.map((s) => [s.id, s]));
/** The sticker a boss gives on Nightmare, by its enemy type. */
export const STICKER_OF_BOSS = Object.fromEntries(STICKERS.filter((s) => s.boss).map((s) => [s.boss, s.id]));

/** Can this hero send this sticker? */
export function hasSticker(p, id) {
  const s = STICKER_BY_ID[id];
  return !!s && (s.free || (Array.isArray(p.stickers) && p.stickers.includes(id)));
}
