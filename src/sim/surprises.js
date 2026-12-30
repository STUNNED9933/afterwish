// Exploration surprises and Remnant bosses (0.29): things worth chasing between boss fights.
//
//   Storied enemies  now and then a camp spawns a named, Storied enemy: two modifiers, five times the
//                  health, six times the rewards, a good drop, Wishdust and a chance at a set piece.
//   The Wishthief  a glittering thief that runs from you, spilling gold when hit, and gets
//                  away after 25 seconds. Catch it for a burst of loot, a shard and Wishdust.
//   Remnants       once you have beaten a boss a few times, it sometimes comes back as its
//                  Remnant: tougher, with one new attack, and a set piece guaranteed.
// The numbers live here; the rules are in sim/world.js.

/**
 * (2.17.0) A calm start. Ko Ko, 22 December 2026: "make it more simple and easy to play, slowly building players'
 * knowledge of the game and its progression systems and giving them ample experience using them." A new hero's first
 * two minutes on the Greenwood Trail held a travelling merchant, a Wishthief, a named Rare and a festival job, on top
 * of the first fights, the first level-ups and the first quest (the journey bot's log: merchant at 29 s, thief at
 * 40 s, festival job at 68 s, Rare at 80 s). None of them is explained there. Each surprise now waits for maps of a
 * level where its first meeting has room: nothing but the fight on the first two maps (levels 1 and 5), the thief and
 * the Rares from the Fen (10), the merchant and world events from level 10 too. By the map's level, not the hero's:
 * a map is shared by everyone on it.
 */
export const CALM = { rare: 10, thief: 10, merchant: 10, event: 10 };
/** Is this map too early for that kind of surprise? */
export const calm = (kind, map) => !!map && !map.wilds && (map.level || 0) < (CALM[kind] || 0);

export const RARE = {
  chance: 1 / 60, // per camp spawn (never a boss, never in a rift), at most one Rare on a map
  hp: 5, // times a normal enemy's health (an elite is 2.6)
  dmg: 1.3,
  scale: 1.3,
  reward: 6, // EXP and gold
  affixes: 2,
  dust: [6, 8],
  better: 0.3, // chance its guaranteed Epic is Mythic or better instead
  set: 0.12, // chance of a set piece too
};

const RARE_NAMES = ['Gristle', 'Ashmaw', 'Velka', 'Thorne', 'Murk', 'Sallow', 'Kerrin', 'Brand', 'Ilsa', 'Old Tom', 'Grieve', 'Morrow', 'Quill', 'Rook', 'Wren-that-was', 'Cinder', 'Halloway', 'Nettle', 'Brisk', 'Vane'];
const RARE_EPITHETS = ['the Unwished', 'Who Waits', 'of the Last Light', 'the Unfinished', 'Twice-Promised', 'the Hungry Echo', 'No-Name', 'the Kept Promise', 'Ashes-in-Mouth', 'the Forgotten Wish', 'Who Counted Stars', 'the Long Shadow'];
export function rareName(rng) {
  return `${RARE_NAMES[Math.floor(rng() * RARE_NAMES.length)]} ${RARE_EPITHETS[Math.floor(rng() * RARE_EPITHETS.length)]}`;
}

export const THIEF = {
  onEnter: 0.25, // chance one is hiding on a map when you arrive
  every: 120, // and every this many seconds on a map...
  again: 0.2, // ...this chance of another
  near: 12, // it bolts when someone comes this close (or hits it)
  life: 25, // seconds from bolting until it gets away
  speed: 0.9, // times the move speed of whoever is nearest: you can catch it, just
  run: 3, // it runs this long...
  stumble: 0.8, // ...then stops to catch its breath this long (a window for aimed shots)
  tickets: 5, // shards when caught (2.60.0: it was one)
  corner: 0.5, // (1.85) a quest's thief with this share of its health left is cornered: it turns and fights
  coins: 0.06, // gold spilled for every tenth of its health, as a share of its gold value
  dust: 8,
  items: 3, // gear when caught (one of them Mythic or better)
  hp: 4, // times its listed health, on top of the level scaling (and half a world tier's extra health)
};

export const REMNANT = {
  after: 3, // kills of that boss before its Remnant can appear
  chance: 0.25, // per respawn after that
  hp: 1.8,
  dmg: 1.25,
  reward: 1.5,
  dust: 14,
  // Its new attack: a ring of falling blows around you, every few seconds.
  every: 9,
  first: 5,
  count: 5,
  spread: 5.5,
  radius: 2.4,
  warn: 1.1,
  blow: 1.2, // times its first attack's damage
  attack: { boss: 'Mirrored Oath', boss2: 'Spore Bloom', boss3: 'Unwishing' },
  unique: 0.2, // its own Immortal (items.js REMNANT_UNIQUE)
  glow: 0.3, // its own weapon glow (cosmetics.js)
  // The Warden: two shades of itself, fighting with its combo, every 18 s (they fall with it).
  shades: { every: 18, first: 6, count: 2, hp: 0.06, dmg: 0.5 },
  // The Mycelord: spore pools that grow under your feet and hurt while you stand in them.
  pools: { every: 14, first: 5, count: 2, from: 1, to: 4.5, grow: 0.8, life: 14, tick: 0.5, dmg: 0.1, near: 2.5, far: 7 },
  // The Unmade: three wish-stars. Break them inside 10 s, or each one left heals it 5% and makes it hit 10% harder.
  stars: { every: 20, first: 8, count: 3, dist: 9, hp: 0.03, life: 10, heal: 0.05, dmg: 0.1 },
};

// World events (0.31): now and then something happens on the map you are on.
export const EVENTS = {
  // (gear rework, stage 5, 14 December 2026) Ko Ko: the world events "do not really feel great"; in their place, rare field
  // events that give EXP, as MapleStory's: a rune, touched for a timed EXP buff, and a Bounty Hunt portal, a short bonus
  // challenge. (Meteors and shrines no longer come by themselves; Unbound Breaches still do, now and then.)
  rune: { life: 150, r: 2.2, secs: 300, exp: 1, share: 25 }, // stays 150 s; touched: +100% EXP for 5 minutes, to everyone within 25 m
  hunt: { life: 120, r: 2.4, time: 30, exp: 0.03 }, // the portal stays 120 s; stepped into: 30 s of waves round it, paid 3% of a level at a full share
  odds: { breach: 0.2, rune: 0.45 }, // of the events that come by themselves: a Breach (where one can open), else a rune, else a Bounty Hunt
  first: 45, // seconds on a map before the first chance
  every: 90, // then a chance this often
  chance: 0.12, // (0.49: rarer, and better paid: 12 fragments, a sigil half the time, a richer radiant chest)
  chanceEnd: 0.22, // (1.9.27) from World Tier II, where they matter most, more often (a Breach is one of them now)
  // A meteor: it lands, a pack crawls out of the crater; clear it for a radiant chest.
  meteor: { warn: 3, r: 9, pack: 6, time: 120, hit: 3, impact: 1.5 },
  // A shrine: step in and hold it 60 s against waves; leave it empty 6 s and it goes dark.
  shrine: { r: 6, wait: 90, hold: 60, wave: 8, per: 3, grace: 6, dust: 10, tickets: 6 },
  // (1.9.47) every event, once started, is a short burst: a fixed number of foes in waves ([seconds in, how many]),
  // over in `time` seconds at most, and paid by the share of their health you took. While one is on, V is the
  // event's own power (the surge): cut down up to `surgeMax` foes within `surgeR` m; (1.21.3) it fills again with your
  // damage, one foe's whole health of it (no more than every `surgeCd` seconds).
  quick: {
    time: 15,
    waves: { breach: [[0, 8], [3, 8], [6, 8], [9, 8], [12, 6]], meteor: [[0, 10], [5, 8], [9, 6]], shrine: [[0, 8], [4, 8], [8, 8], [11, 6]], hunt: [[0, 10], [5, 10], [10, 10], [15, 10], [20, 10], [25, 8]] },
    surgeCd: 1, surgeR: 14, /* (1.10.5) 9 m was short enough that V seemed to do nothing from where people fought */ surgeMax: 6, surgeBoss: 4, // a boss in one (a Warlord) takes surgeBoss seconds of your damage a cut
    leaderHp: 14, // a Breach's Captain or Warlord: at most this many times the health of an ordinary one there
    sealAt: 0.7, // a Breach is sealed if this much of its foes' health was taken by the end (all of it: at once)
    least: 0.02, // under this share of it, a hero there took no part
  },
};

/**
 * (1.9.27) What every world event (a meteor, a shrine, an Unbound Breach) pays each hero who sees it through, by
 * world tier (1 to 6, VI Nightmare): Wishdust and starglass shards (2.56.0), all on top of the event's radiant chest. Breaches pay their Tearglass as well.
 */
export const EVENT_PAY = [
  null,
  { dust: 10, tickets: 3 },
  { dust: 15, tickets: 5 },
  { dust: 20, tickets: 8 },
  { dust: 26, tickets: 10 },
  { dust: 32, tickets: 12 },
  { dust: 55, tickets: 15 },
];

// The travelling merchant (0.31): shows up on a map now and then for 3 minutes.
export const MERCHANT = {
  chance: 0.15, // on arriving at a map
  gap: 360, // at least this long between visits
  stay: 180,
  // Prices: gold scales with the map's level (as gear and upgrades do).
  // (2.60.1) shards at what Crake asks for things like them (they were 2 to 4, when an hour's hunting gave hundreds)
  stock: [
    { kind: 'gear', min: 3, label: 'Mystery gear (Epic or better)', gold: 450 },
    { kind: 'gear', min: 3, label: 'Mystery gear (Epic or better)', gold: 450 },
    { kind: 'gear', min: 4, label: 'Mystery gear (Mythic or better)', tickets: 15 },
    { kind: 'dust', n: 50, label: '50 Wishdust', gold: 350 },
    { kind: 'set', label: 'A set piece (usually your own subclass\'s)', tickets: 25 },
    { kind: 'glass', label: 'An Unwishing Glass (every Summit Stat point back)', tickets: 20, chance: 0.4 }, // only on some visits
  ],
  // (0.66) Five more slots, drawn fresh each visit from these (by weight). Gold prices scale with level like the rest.
  wareSlots: 5,
  wares: [
    { kind: 'sand', weight: 3, n: [3, 6], label: (n) => `${n} Recasting Sand`, goldEach: 220 },
    { kind: 'keys', weight: 2, n: [2, 3], label: (n) => `${n} Warden keys`, goldEach: 650 },
    { kind: 'gear', weight: 2, min: 5, label: () => 'Mystery gear (Ancient or better)', tickets: 30 },
    { kind: 'dust', weight: 2, n: [90, 140], label: (n) => `${n} Wishdust`, goldEach: 9 },
    { kind: 'sigil', weight: 1, label: () => 'A Lucky Star (half again as many drops for 30 minutes)', tickets: 20 },
  ],
  // (0.66) In a party everyone may buy every ware once. Buying from one merchant then keeps you from
  // buying from another for this long, so hopping between friends' worlds is not a farm.
  buyerCd: 300,
};

// Bounties (0.33): three jobs on the board in Haven. A finished one is handed in there for
// Immortal Fragments and a second reward, and a new job takes its place.
export const BOUNTY = {
  slots: 3,
  swapGold: 120, // times (1 + level/10): swap one job for another
  dust: [3, 5],
  extra: { tickets: [1, 2], dust: [4, 6] }, // (0.67) the second reward, when it is shards or Wishdust
  glass: 0.1, // chance of an Unwishing Glass as well
  kinds: {
    kill: { need: 40, text: (b) => `Clear ${b.need} enemies in ${b.mapName}` },
    elite: { need: 10, text: (b) => `Bring down ${b.need} elites`, from: 20 },
    storied: { need: 1, text: () => 'Bring down a Storied enemy' },
    event: { need: 1, text: () => 'See a world event through (a meteor, a shrine or a Breach)' },
    thief: { need: 1, text: () => 'Catch a Wishthief' },
    remnant: { need: 1, text: () => 'Defeat a Remnant' },
    rift: { need: 1, text: () => 'Clear a floor of the Sleeping Blade' },
    // (1.9.16) the endgame's own jobs, from World Tier II; each pays Tearglass as well
    breach: { need: 2, text: (b) => `Seal ${b.need} Unbound Breaches`, glass: 15 },
    nightmare: { need: 1, text: () => 'Beat a boss on Nightmare', glass: 20 },
  },
};
// Immortal Fragments (0.33): from bounties and the best of the road; enough of them craft an Immortal.
// (2.56.0) They come from the daily bosses alone (13 December), but everything here still said it paid them, and paid nothing: a merchant took gold for them.
// All of it pays Wishdust now, about one for every two Fragments it named.
export const FRAGMENTS = { craft: 250, craftLevel: 70 };
export const RADIANT_DUST = [4, 7]; // (a Storied enemy's, a Remnant's and a Wishthief's share is in their own `dust`)
// Elite spoils (0.49): an elite is worth finding. Its sure piece leans to Mythic and Ancient (weights,
// Epic to Ancient); a fair chance of an Immortal Fragment and Wishdust; and now and then it was guarding
// a radiant chest, which drops where it falls.
export const ELITE_SPOILS = { weights: [0, 0, 0, 55, 37, 8, 0], dust: [1, 2], chest: 0.03 };
// Remnant Sigils (0.33): call a Remnant at its boss's altar, no waiting.
export const SIGIL = { storied: 0.05, event: 0.25, altar: 4 }; // (2.53.0) they are Lucky Stars now, half an hour each: half as many (0.1, 0.5)
/**
 * (1.32) Wishstruck: the long shot. Any enemy near your level (no more than `near` below you) may leave ONE piece far
 * above what should fall there: an Ancient, or from level `immortalFrom` an Immortal, at your level. About one kill in
 * 1,500, one elite in 100, one boss in 12 (`pity`: never more than this many kills between two). Everyone on the
 * server hears of it. The anvil has its own small luck: one upgrade in `anvil` lands twice for the price of one.
 * Chance only ever gives: nothing is staked, nothing is lost, and nothing here can be bought.
 */
export const WISHSTRUCK = { kill: 1 / 1500, elite: 1 / 100, boss: 1 / 12, pity: 5000, near: 10, immortalFrom: 70, anvil: 0.08 };
// The Wilds (0.33): a big open map for world tier II and up, busier than the rest.
export const WILDS = { events: 45, eventChance: 0.25, thiefIn: 0.6, thiefAgain: 0.35, merchant: 0.4, storied: 2, elite: 0.03 };

// Where an Unwishing Glass turns up (0.32), besides the merchant.
export const GLASS = { remnant: 0.15, thief: 0.1, storied: 0.04 };
export const remnantName = (def) => `Remnant of ${def.name}`;
