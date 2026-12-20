// (2.14.0) What each enemy sounds like as it falls. Ko Ko, 20 Dec 2026: "monsters also lack a death sound for
// immersion ... think maplestory mob death sounds". Each kind of enemy has its own short cry (recorded, CC0: the RPG
// Sound Pack by artisticdude and rubberduck's breaking and hit sounds, credited in ASSETS.md), pitched for its size,
// with a little drift so a pack's three never sound like one sound three times.
//
// The sets (assets/sfx/<set><n>.mp3):
//   beast  growls and yelps      shade  a ghostly sigh        slime  a wet pop          big    a giant's groan
//   bug    a chitter             stone  rock cracking apart   glass  glass breaking     pop    a bright little pop

export const VOICE_SETS = { beast: 6, shade: 6, slime: 5, big: 6, bug: 3, stone: 3, glass: 2, pop: 2 };

// By enemy key first (the ones a name alone would get wrong), then by words in the key or its name.
const BY_KEY = {
  grunt: ['beast', 0.85], wishthief: ['beast', 1.25], thief: ['beast', 1.2], lampthief: ['beast', 1.25], imp: ['pop', 1.3], cinderling: ['pop', 1.15],
  spitter: ['slime', 0.9], sporecap: ['slime', 0.8], rotling: ['slime', 1.1], rotmother: ['slime', 0.6], goldleech: ['slime', 0.85], resinbloom: ['slime', 0.95],
  wishstar: ['pop', 1.2], wishling: ['pop', 1.35], wishmote: ['pop', 1.45], cloudwisp: ['pop', 1.1], eyelet: ['pop', 0.9],
  brute: ['big', 0.95], golem: ['stone', 0.8], colossus: ['stone', 0.75], gatebreaker: ['big', 0.85], cairn: ['stone', 0.85], stonesleeper: ['stone', 0.8],
  railgolem: ['stone', 0.9], vaultgolem: ['stone', 0.85], hourglass: ['glass', 0.8], glassbound: ['glass', 1], iceglass: ['glass', 1.15], trove_ice: ['glass', 1],
  scarab: ['bug', 0.9], bonebeetle: ['bug', 0.8], sapwasp: ['bug', 1.2], orecrawler: ['bug', 0.75], reefclaw: ['bug', 0.85], coinback: ['bug', 0.8], spindle: ['big', 0.9],
  wyrm: ['beast', 0.7], stonelion: ['beast', 0.75], giltstag: ['beast', 1.05], strider: ['bug', 1], tunnelbat: ['beast', 1.5], gullwing: ['beast', 1.4], kitehawk: ['beast', 1.35], carrion: ['beast', 1.3], gloamwing: ['beast', 1.3],
  barkman: ['big', 0.8], thrall: ['big', 1.05], breachcaptain: ['big', 0.9], ashwalker: ['big', 0.9], slagborn: ['stone', 1], ambercutter: ['bug', 1.05],
};
const BY_WORD = [
  [/wolf|hound|hog|stag|lion|beast|claw|fang/, 'beast', 1],
  [/wraith|shade|ghost|wisp|wight|mourn|echo|veil|hush|mist|remember|uncalled|stilled|unnamed|unwoven|light|heron|reed|tide|wife|cantor|thurifer|acolyte|caller|shaman|courtier|clerk|pilgrim|\bking\b|answered/, 'shade', 1],
  [/slime|ooze|leech|spore|bloom|rot|bog/, 'slime', 1],
  [/golem|stone|colossus|sentinel|cairn|rock/, 'stone', 0.85],
  [/glass|ice|crystal/, 'glass', 1],
  [/beetle|scarab|wasp|crawler|spider|bug/, 'bug', 1],
  [/knight|guard|captain|brute|giant|ogre|walker|man\b/, 'big', 1],
];

/** The cry for an enemy of this type ({ set, rate }); boss: lower and slower. Anything unknown gets a beast's yelp (a boss, a sigh). */
export function deathVoice(type, def) {
  let v = BY_KEY[type];
  if (!v) {
    const text = `${type} ${(def && def.name) || ''}`.toLowerCase();
    const hit = BY_WORD.find(([re]) => re.test(text));
    v = hit ? [hit[1], hit[2]] : def && def.boss ? ['shade', 0.9] : ['beast', 1]; // (a boss is mostly a wish given a shape: its fall a long sigh)
  }
  let [set, rate] = v;
  if (def && def.boss) rate *= 0.75; // a boss's fall: deeper (and the old boss chord plays with it)
  else if (def && def.radius) rate *= Math.max(0.8, Math.min(1.25, 0.65 / def.radius + 0.35)); // bigger bodies, lower voices
  return { set, rate };
}
