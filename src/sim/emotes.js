// (1.9) Emotes and stickers: ways to say something without a word.
// Emotes: the hero does something (wave, bow, dance, sit...), until they move or act (or, for a once-off, until it
// is done). Stickers: a picture pops up over their head for a few seconds, like a League emote. The faces are
// everyone's from the start; the rest are earned, one for each boss, by beating it on Nightmare (world.js).
// Everyone near sees both: they are fields on the hero (p.emote, p.sticker), carried like the rest of them.

/** clip: the animation on the hero's model; once: plays through and ends (len seconds); then: a loop after it. */
export const EMOTES = [
  { id: 'wave', name: 'Wave', clip: 'greet_02', once: true, len: 2.4 },
  { id: 'bow', name: 'Bow', clip: 'bow', once: true, len: 2.4 },
  { id: 'nod', name: 'Yes', clip: 'ual_Yes', once: true, len: 1.8 },
  { id: 'no', name: 'No', clip: 'ual_Idle_No_Loop', once: true, len: 2.4 },
  { id: 'laugh', name: 'Laugh', clip: 'laugh_01', once: true, len: 2.8 },
  { id: 'clap', name: 'Clap', clip: 'clap' },
  { id: 'dance', name: 'Dance', clip: 'ual_Dance_Loop' },
  { id: 'sit', name: 'Sit', clip: 'ual_Sitting_Enter', then: 'ual_Sitting_Idle_Loop', thenAt: 1.3 },
  { id: 'swagger', name: 'Show off', clip: 'swagger', once: true, len: 3.2 },
  { id: 'sob', name: 'Cry', clip: 'sob', once: true, len: 3.4 },
  { id: 'sigh', name: 'Disappointed', clip: 'disappointed', once: true, len: 3.4 }, // (1.13.8) posed by the rig itself (head down, a slow shake, shoulders slumping)
];
export const EMOTE_BY_ID = Object.fromEntries(EMOTES.map((e) => [e.id, e]));
/** The clips every hero model needs for these (rigged.js lends them to any model that lacks them). */
/** (1.13.8) posed in code by the rig (rigged.js), not a clip */
export const POSED_EMOTES = new Set(['disappointed']);
export const EMOTE_CLIPS = [...new Set(EMOTES.flatMap((e) => [e.clip, e.then].filter(Boolean)).concat(['ual_Sitting_Exit']))].filter((c) => !POSED_EMOTES.has(c));
/** (1.13.8) emotes played a little quicker, with more snap (the clips were slow and soft) */
export const EMOTE_SPEED = { greet_02: 1.25, bow: 1.15, ual_Yes: 1.3, ual_Idle_No_Loop: 1.3, laugh_01: 1.2, clap: 1.25, ual_Dance_Loop: 1.15, swagger: 1.15, sob: 1.1 };

export const STICKER_TIME = 3.2; // seconds over your head
export const STICKER_GAP = 1.5; // seconds before you can send another (nobody likes a wall of them)

/**
 * Stickers. free: everyone's. boss: earned by beating that boss on Nightmare (its first Nightmare kill).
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
