// (1.74) A collection for every subclass, as the Sharpshooter has the Roost.
// Ko Ko, 10 December 2026: "build the roost, but designed for every other sub-class with no overlapping design ... The
// core idea is to have chances for players to find goodies while they play the game, and gambles on getting rare spawns.
// However I do not want the classes' collectables to overlap or have too similar themes or methods of collection, and
// should fit the subclass." The whole plan: docs/design/collections.md.
//
// What every collection shares (as the Roost does): eight things to find, Common to Immortal (the Immortal only on World
// Tier III and up); each can be met on any map at a base rate per kill, five times it on its own maps; one can be
// tracked, and every kill is sign of it, a full meter bringing it for certain; a find always pays (a chest where it was
// found, gold and Wishdust by rarity), the first of each kind also joins the collection for good, and each kind in the
// collection gives a little lasting power while you play that subclass. They are the account's (in its shop record,
// with the wyrms). One meeting at a time; it is the hero's who met it, and it ends if that hero leaves the map or changes
// subclass (a seed planted and a map's X are kept: they wait for you).
//
// What is each its own (theme, and the way it is won):
//   berserker     The Trophy Wall    a Challenger beast: it gives its trophy only if it falls while you are below half health
//   bulwark       The Crest Hall     a herald knight: no blow harms it; parry its blows and it yields its house's crest
//   samurai       The Duel Scrolls   a wandering master waits; at "Now", draw first (any skill) inside the moment
//   windrunner    The Sky Feathers   a gust of rings across the map: through each before it fades, and the feather falls
//   assassin      The Quiet Ledger   a mark hides among ordinary foes: once you strike it, finish it in seconds or it slips away
//   shadowdancer  The Starglass Case starglass hidden where it fell: only your shadow shows it; trade places with the shadow on it
//   pyromancer    The Lamplight Shelf a cold brazier: ring it with your Line of Fire and the old flame wakes, in its colour
//   frostbinder   The Glacier Blades a blade locked in ice: blows only chip it; Shatter it, again and again, until it frees
//   grovekeeper   The Seed Satchel   a wild seed: plant it, grow it with fights nearby (your spirits twice as fast), pick the bloom
//   leymage       The Ley Stones     a node stirs unseen: stand in your Ley Circle and its needle points; draw the circle on it
//   corsair       The Doubloon Chest torn map pieces from kills: three make a map; dig at the X and roll the dice for the coin

import { dCos, dSin, dHypot, dAtan2 } from './dmath.js';

export const TROVE_RARITY = ['Common', 'Rare', 'Epic', 'Mythic', 'Immortal'];
export const TROVE_COLOR = ['#c9c2ae', '#5aa8ff', '#b07aff', '#ff8a3a', '#ff4a5c'];
/** One meeting for this many kills, by rarity, on any map (five times as likely on the thing's own maps). */
// (2.6.10) Ko Ko, 19 Dec 2026: "the collection system needs improvement". A first find took about half an hour of
// kills at mid levels and an Immortal ten hours: now the first comes in a quarter of an hour or less, and each find pays
// at your level (EXP and gold), with more for half a collection and all of it (troveMilestone)
export const TROVE_ODDS = [240, 480, 900, 1400, 2400]; // (1.101) half again as rare (240, 480, 850, 1300, 2200): see TROVE_BACK
/**
 * (1.101) Hard to fail. Ko Ko, 13 December 2026: "the duel scrolls system is too harsh, as it is very easy to miss
 * capturing the rare spawn, which feels really bad. Can you make it more forgiving and easier to pass? Can you make
 * sure all the collection system on every sub-class is hard to fail? You can balance it by making it rarer, but also
 * make the collection more worth while. The highest drop chance is probably during breaches (world event) with a lot
 * of enemies ... (either spawn the rare spawn at the end or give a meaningful warning)."
 *   - One that got away has not gone far: it comes again after `kills` more enemies, and each time it does its test
 *     is easier (every clock and window `ease` longer, a count one fewer), up to `max` times over. It keeps coming
 *     until it is won, on whatever map the hero is on.
 *   - It never begins in a crowd: while a world event is on (a Breach, a meteor, a shrine) or a boss is awake it is
 *     held, the hero is told it is waiting, and it begins once that is over. One already begun stops its clock.
 *   - Each way's own test is kinder too (WAYS): longer clocks, wider windows, and no way ends at the first slip.
 */
export const TROVE_BACK = { kills: 12, ease: 0.5, max: 3 };
/**
 * home: times the base rate on its own maps. signs: kills' worth of sign that bring the tracked one for certain.
 * warn: seconds of warning before it begins. gold/dust: what a find pays (a repeat pays it too). chest: the chest left.
 * again: one already found comes again for this many kills (it pays; nothing new).
 */
export const TROVE = { home: 5, signs: [150, 400, 900, 1800, 3600], exp: [0.05, 0.1, 0.18, 0.3, 0.6], /* (2.6.10) a find's EXP, in shares of a level */ warn: 3, gold: [180, 420, 900, 1800, 3600], dust: [4, 8, 16, 28, 48], sand: [1, 2, 3, 5, 8], chest: ['wooden', 'gilded', 'gilded', 'radiant', 'radiant'], again: 1100 }; // (1.101) signs half again as many; gold three times, Wishdust twice, a better chest, and Recasting Sand
/** The lasting power each kind found gives, by rarity (half an owned look's worth; the Immortal a full one). */
export const TROVE_STAT = {
  // (1.101) each worth 1.6 times what it was: a whole collection is about 14% of its stat (it was 9%)
  ad: [0.008, 0.012, 0.016, 0.024, 0.048], hp: [0.008, 0.012, 0.016, 0.024, 0.048], as: [0.008, 0.012, 0.016, 0.024, 0.048],
  crit: [0.4, 0.8, 1.2, 1.6, 3.2], critDmg: [0.016, 0.024, 0.032, 0.048, 0.096], haste: [3, 6, 9, 12, 24] /* tenths of a percent */,
};
export const STAT_WORDS = { ad: 'damage', hp: 'health', as: 'attack speed', crit: 'critical chance', critDmg: 'critical damage', haste: 'chance a skill has no cooldown' };

// the maps of each band (the same bands the wyrms are met in)
const LOW = ['greenwood', 'fen', 'ridge', 'keep'], MID = ['frost', 'dunes', 'hollow'], HIGH = ['spire', 'maw'], TOP = ['sanctum', 'asterfell', 'wilds'];
const it = (id, name, rarity, maps, text, o = {}) => ({ id, name, rarity, maps, text, ...o });

/**
 * Each subclass's collection. title: the title for finding all eight (sim/titles.js); name: the page; noun/nouns: what one is; verb: what you do (the button); how: the way it is
 * won, in a sentence; stat: the lasting power; method: the way (TROVE_WAYS); items: eight, Common to Immortal.
 */
export const TROVES = {
  berserker: {
    title: 'Trophy-Taker', name: 'The Trophy Wall', noun: 'trophy', nouns: 'trophies', stat: 'ad', method: 'edge', color: '#e0533a',
    how: 'A Challenger, a great beast, comes for you. It will not fall while you are above half your health: bring it to its last breath, then finish it bloodied.',
    items: [
      it('oldtusk', "Old Tusk's tusk", 0, ['greenwood', 'fen'], 'A boar of the Greenwood who never once backed down. Half a tusk, broken on a shield.', { beast: 'thornhog', foe: 'Old Tusk' }),
      it('greymane', "Greymane's mane", 0, ['greenwood', 'ridge'], 'The wolf who led the Ridge packs for nine winters. A tuft of grey, coarse as wire.', { beast: 'wolf', foe: 'Greymane' }),
      it('scuttleking', "The Scuttle-King's wing case", 1, ['dunes', 'hollow'], 'A scarab the size of a cart. One wing case, gold over green.', { beast: 'scarab', foe: 'The Scuttle-King' }),
      it('stonejaw', "Stonejaw's chin", 1, ['frost', 'ridge'], 'A golem that ate half a quarry. A chip of its jaw, still warm.', { beast: 'golem', foe: 'Stonejaw' }),
      it('palestalker', "The Pale Stalker's claw", 2, ['hollow', 'spire'], 'It hunted the hunters. Its long claw, white as bone.', { beast: 'stalker', foe: 'The Pale Stalker' }),
      it('ashhide', "Ashhide's fang", 2, HIGH, "A wolf that walked out of the Maw's fire. A singed fang.", { beast: 'ashwolf', foe: 'Ashhide' }),
      it('mountainback', "Mountainback's horn", 3, TOP, 'It slept so long a village grew on it. A horn the length of a man.', { beast: 'colossus', foe: 'Mountainback' }),
      it('gatebreaker', "The Last Gatebreaker's knuckle", 4, ['maw', 'wilds'], 'It broke the gates of three kingdoms and found nothing behind them it wanted.', { beast: 'gatebreaker', foe: 'The Last Gatebreaker', tier: 3 }),
    ],
  },
  bulwark: {
    title: 'Keeper of Crests', name: 'The Crest Hall', noun: 'crest', nouns: 'crests', stat: 'hp', method: 'parry', color: '#d8b45a',
    how: "A herald knight bars the road. No blow harms it: parry its blows, and it lowers its shield and yields its house's crest.",
    items: [
      it('thornfield', 'House Thornfield', 0, ['greenwood', 'fen'], 'A wheat sheaf on green. Farmers who held their own wall when the lord would not.'),
      it('ashby', 'House Ashby', 0, ['ridge', 'keep'], 'An oak leaf on brown. They planted a tree for every child, and lost none to the winter.'),
      it('merrow', 'House Merrow', 1, ['dunes', 'frost'], 'A wave on blue. Ferrymen who carried a whole town across before the flood.'),
      it('coldharbour', 'House Coldharbour', 1, ['frost', 'hollow'], 'A white tower on grey. Their lamp burned for sixty years and never once went out.'),
      it('vael', 'House Vael', 2, HIGH, 'A lantern on violet. Night watchmen, sworn to wake the town, not to save themselves.'),
      it('oriel', 'House Oriel', 2, ['spire', 'hollow'], 'A sun through a window, on gold. Glaziers who mended the Sanctum glass by hand.'),
      it('starling', 'House Starling', 3, TOP, 'Seven stars on deep blue. The oldest shield in the north, and the most dented.'),
      it('firstshield', 'The First Shield', 4, ['sanctum', 'asterfell'], 'No house: the crest of the wall itself, carried by whoever stands in front.', { tier: 3 }),
    ],
  },
  samurai: {
    title: 'First to Draw', name: 'The Duel Scrolls', noun: 'scroll', nouns: 'scrolls', stat: 'crit', method: 'draw', color: '#e8e2d0',
    how: 'A wandering master waits for you, blade sheathed. Stand before them; when the moment comes ("Now"), draw first with any skill. Too soon, or too late, and they wait for you to try again.',
    items: [
      it('stillwater', 'The Still Water Draw', 0, ['greenwood', 'ridge'], "The blade leaves the sheath the way a stone leaves the water's face: no ripple first."),
      it('fallingpetal', 'Falling Petal', 0, ['fen', 'keep'], 'Cut once, on the way down, and let the wind carry the rest.'),
      it('thunder', 'Thunder Under Snow', 1, ['frost', 'ridge'], 'Wait until the cold makes them careless; then be the sound before the snow falls.'),
      it('crane', "The Crane's Return", 1, ['dunes', 'hollow'], 'Step away, so they follow; step back, so they never see the turn.'),
      it('emptysheath', 'The Empty Sheath', 2, HIGH, 'A master who drew so fast the sheath was always empty. A scroll with one line.'),
      it('moonblade', 'Moon on the Blade', 2, ['spire', 'frost'], 'A night-blue book: draw at night, so the moon on your steel is the last thing they see. Not cruel: quick.'),
      it('hundredth', 'The Hundredth Morning', 3, TOP, 'Ninety-nine notebooks of practice, one for each morning, for one draw on the hundredth. This is that draw.'),
      it('onebreath', 'One Breath', 4, ['wilds', 'sanctum'], 'In, the hand on the hilt; out, the blade back in its sheath. Nothing in between.', { tier: 3 }),
    ],
  },
  windrunner: {
    title: 'Featherfall', name: 'The Sky Feathers', noun: 'feather', nouns: 'feathers', stat: 'as', method: 'gale', color: '#9fe4ff',
    how: 'A gust trail of rings opens across the map. Run (and roll) through each ring before it fades, and the high bird lets fall a feather.',
    items: [
      it('sparrowhawk', 'Sparrowhawk pinion', 0, ['greenwood', 'fen'], 'Barred brown and cream. It turns faster than anything that hunts it.'),
      it('kestrel', 'Kestrel down', 0, ['ridge', 'keep'], 'A feather so light it falls upward on a warm day.'),
      it('stormpetrel', 'Storm-petrel quill', 1, ['frost', 'dunes'], 'From a bird that only flies in storms, and sings in them.'),
      it('heron', "Heron's crest plume", 1, ['hollow', 'fen'], 'The patient bird: it stood in one place for a year to grow this.'),
      it('thunderbird', 'Thunderbird primary', 2, HIGH, 'Still crackles when you brush it the wrong way.'),
      it('cloudowl', 'Cloud-owl feather', 2, ['spire', 'frost'], "It makes no sound at all, even when you drop it on a drum."),
      it('sunwing', 'Sunwing plume', 3, TOP, 'Warm to the touch, and it casts a shadow the colour of noon.'),
      it('northwind', 'The Last Feather of the North Wind', 4, ['skyroad', 'asterfell'], 'The north wind is a bird, they say, and it has only one feather left to give.', { tier: 3 }),
    ],
  },
  assassin: {
    title: 'The Ledger Closed', name: 'The Quiet Ledger', noun: 'name', nouns: 'names', stat: 'critDmg', method: 'mark', color: '#c84a5a',
    how: 'A wanted mark hides among ordinary foes; up close a red thread gives it away. Once you strike it, finish it before it slips away into the crowd (it comes back if it does).',
    items: [
      it('nettle', 'Nettle, who sold the well', 0, ['greenwood', 'fen'], 'Sold the village well to three buyers in one week, and the bucket to a fourth.'),
      it('grubb', 'Grubb the ledger-cook', 0, ['ridge', 'keep'], "Cooked the Keep's books until the numbers came out golden-brown."),
      it('lanternthief', 'The Lantern Thief', 1, ['frost', 'hollow'], 'Stole every lamp on a road, then sold the travellers candles.'),
      it('mallow', 'Sister Mallow', 1, ['dunes', 'fen'], 'Took alms for an orphanage that was only a very large cupboard.'),
      it('factor', 'The Veiled Factor', 2, HIGH, 'Bought debts no one could pay, and collected them anyway.'),
      it('coil', 'Coil, the Quiet Knife', 2, ['spire', 'hollow'], "The only name in the ledger who would have been in yours, had you been slower."),
      it('cantor', 'The Cantor of Debts', 3, TOP, 'Sang the names of everyone who owed him, beautifully, every night.'),
      it('noname', 'No-Name', 4, ['wilds', 'maw'], 'The last line in the ledger has no name. Now it has yours, in the margin: paid.', { tier: 3 }),
    ],
  },
  shadowdancer: {
    title: 'Starglass Keeper', name: 'The Starglass Case', noun: 'shard', nouns: 'shards', stat: 'haste', method: 'shade', color: '#a98cff',
    how: 'Starglass falls somewhere near, and lies hidden. Only your shadow shows it (throw your shadow to search); trade places with the shadow on it to take it.',
    items: [
      it('dusk', 'Dusk shard', 0, ['greenwood', 'ridge'], 'The colour the sky goes for a minute after the sun, and keeps.'),
      it('embermote', 'Ember mote', 0, ['fen', 'keep'], 'A splinter of a falling star that has not finished falling.'),
      it('tidelight', 'Tidelight', 1, ['dunes', 'frost'], 'It glows brighter when the sea comes in, even a hundred miles away.'),
      it('owlseye', "Owl's eye", 1, ['hollow', 'frost'], 'Look through it and the night is day, and the day is a little too bright.'),
      it('moonwell', 'Moonwell glass', 2, HIGH, 'Water from the Moonwell, gone hard in the cold between the stars.'),
      it('cometstear', "Comet's tear", 2, ['maw', 'hollow'], 'It came a very long way to land here. It does not seem to mind.'),
      it('polestar', "The Pole Star's splinter", 3, TOP, 'Turn it and it turns back, always north.'),
      it('fallenheart', 'Heart of the Fallen Star', 4, ['asterfell', 'sanctum'], 'The star that fell on Asterfell had a heart. Here it is, still beating, very slowly.', { tier: 3 }),
    ],
  },
  pyromancer: {
    title: 'Keeper of Old Flames', name: 'The Lamplight Shelf', noun: 'flame', nouns: 'flames', stat: 'ad', method: 'kindle', color: '#ff9a4a',
    how: 'A cold brazier stands where an old fire died. Ring it with your Line of Fire (all the way round) and the old flame wakes, in its own colour, into your lantern.',
    items: [
      it('hearth', 'Hearth flame', 0, ['greenwood', 'fen'], 'The plain orange flame of a kitchen fire, kept warm for someone coming home.'),
      it('candle', 'Vigil candle', 0, ['ridge', 'keep'], 'Lit for a traveller, and never let go out while they were away.'),
      it('bluefire', 'Bluefire', 1, ['frost', 'hollow'], 'Burns cold, and blue, and only where it is not wanted.'),
      it('greenflame', 'Marsh-green flame', 1, ['fen', 'dunes'], 'The will-o-wisp flame: kind, if you follow it the right way.'),
      it('violet', 'Violet ember', 2, HIGH, 'From the Maw: it remembers being part of something much larger.'),
      it('whitegold', 'White-gold flame', 2, ['spire', 'dunes'], 'Bright enough to read by in a cave. The miners called it Sunday.'),
      it('phoenixfeather', "Phoenix's breath", 3, TOP, 'Every hundred years it goes out, and comes back the next morning.'),
      it('firstfire', 'The First Fire', 4, ['maw', 'asterfell'], 'Someone kept the very first fire alive. Now you have to.', { tier: 3 }),
    ],
  },
  frostbinder: {
    title: 'Icebreaker', name: 'The Glacier Blades', noun: 'blade', nouns: 'blades', stat: 'crit', method: 'glacier', color: '#bfe8ff',
    how: 'A blade locked in old ice rises from the ground. Blows only chip the ice: pile on Hoarfrost and Shatter it, again and again, until the blade comes free.',
    items: [
      it('icicle', 'The Woodcutter Blade', 0, ['greenwood', 'ridge'], 'A plain sword, lost in a winter long ago. Sharper now than when it went in.', { model: 'w_sword' }),
      it('ranger', "The Ranger's Long Knife", 0, ['fen', 'keep'], 'The knife of a ranger who went into the snow to find a lost child. Both came home.', { model: 'w_dagger_fine' }),
      it('wardens', "A Warden's Sword", 1, ['frost', 'keep'], 'One of the Warden\'s own, frozen mid-swing. It finishes the swing when freed.', { model: 'w_sword_fine' }),
      it('crescent', 'The Crescent Blade', 1, ['frost', 'dunes'], 'A curved blade from the south that came north and never warmed again.', { model: 'w_katana' }),
      it('greatsword', 'The Avalanche Greatsword', 2, HIGH, 'Too heavy to carry out of the mountain, so the mountain kept it.', { model: 'w_bulsword' }),
      it('scythe', "The Reaper's Lost Scythe", 2, ['hollow', 'spire'], 'Even the Reaper loses things in the snow.', { model: 'w_scythe' }),
      it('oldking', "The Old King's Blade", 3, TOP, 'Buried with a king, and the king was never found. The sword was patient.', { model: 'w_sword_ancient' }),
      it('wintersedge', "Winter's First Edge", 4, ['frost', 'sanctum'], 'The blade winter itself was forged around. It hums when the snow begins.', { model: 'w_icesword', tier: 3 }),
    ],
  },
  grovekeeper: {
    title: 'Gardener of the Old Wood', name: 'The Seed Satchel', noun: 'bloom', nouns: 'blooms', stat: 'hp', method: 'grow', color: '#7ad08a',
    how: 'Now and then a fight shakes loose a wild seed. Plant it on its patch, grow it with fights nearby (twice as fast with your spirits beside it), then pick what blooms: sometimes rarer than the seed.',
    items: [
      it('clover', 'Luckleaf clover', 0, ['greenwood', 'fen'], 'Four leaves, and on a good day five.'),
      it('fern', 'Curlfern', 0, ['ridge', 'keep'], 'Unrolls in the morning and rolls up again at night, like a cat.'),
      it('bellcap', 'Bellcap mushroom', 1, ['hollow', 'fen'], 'Ring it gently and the whole wood answers.'),
      it('dunebloom', 'Dune-bloom', 1, ['dunes', 'frost'], 'Flowers once in ten years, for one hour, on the hottest day.'),
      it('emberroot', 'Emberroot', 2, HIGH, 'Grows in ash, and warms the soil around it for the next thing to grow.'),
      it('starpetal', 'Starpetal', 2, ['spire', 'frost'], 'Closes when you look at it, opens when you look away.'),
      it('mothertree', "Mothertree's sapling", 3, TOP, 'A cutting from the first tree. It already has opinions.'),
      it('worldbloom', 'The Worldbloom', 4, ['wilds', 'asterfell'], 'One flower for the whole world. It chose you to carry it.', { tier: 3 }),
    ],
  },
  leymage: {
    title: 'Ley-Dowser', name: 'The Ley Stones', noun: 'stone', nouns: 'stones', stat: 'haste', method: 'dowse', color: '#c07aff',
    how: 'A ley node stirs somewhere near, unseen. Stand in your Ley Circle: its needle points to the node, and hums louder the nearer you are. Draw your circle on the node and its stone rises.',
    items: [
      it('hearthstone', 'Hearthstone', 0, ['greenwood', 'fen'], 'Marks where two small lines cross, under a farmhouse. The farm has very good luck.'),
      it('milestone', 'Old milestone', 0, ['ridge', 'keep'], 'The road was built along a ley line without knowing it. The stone knew.'),
      it('frostrune', 'Frost-rune stone', 1, ['frost', 'hollow'], 'Cold to the touch in summer, warm in winter: the line under it runs backwards.'),
      it('sandglass', 'Sand-glass stone', 1, ['dunes', 'frost'], 'Lightning struck the line here and turned the sand to a rune.'),
      it('cairnheart', 'Cairn-heart', 2, HIGH, 'Someone built a cairn over a crossing to keep the power in. It worked too well.'),
      it('obsidian', 'Obsidian node-stone', 2, ['maw', 'spire'], 'Black, and you can see the lines move inside it.'),
      it('standing', 'The Tallest Standing Stone', 3, TOP, 'Where seven lines cross. Everyone who touches it hears a different note.'),
      it('worldnode', 'The World Node', 4, ['asterfell', 'wilds'], 'Every line in the world passes through it, and it fits in your hand.', { tier: 3 }),
    ],
  },
  corsair: {
    title: 'Treasure-Finder', name: 'The Doubloon Chest', noun: 'coin', nouns: 'coins', stat: 'as', method: 'map', color: '#f0c84a',
    how: 'Kills now and then drop a torn map piece; three make a map, and it marks an X. Dig there, then roll the dice: the coin comes up as rare as the roll (doubles, rarer still).',
    items: [
      it('copper', 'Haven copper', 0, ['greenwood', 'fen'], 'Worn smooth by a thousand hands. One side is a well; the other was a king.'),
      it('silverpenny', 'Ridge silver penny', 0, ['ridge', 'keep'], 'Clipped by every merchant on the road until it was half a penny.'),
      it('dunedrake', 'Dune drake', 1, ['dunes', 'hollow'], 'A gold coin with a dragon on it, from a kingdom under the sand.'),
      it('frostmark', 'Frost mark', 1, ['frost', 'ridge'], 'Never warm, even in a pocket. Sailors bite it for luck and regret it.'),
      it('blackdoubloon', 'Black doubloon', 2, HIGH, 'Struck in the Maw by someone who did not want it found. Found.'),
      it('mooncrown', 'Moon crown', 2, ['spire', 'dunes'], 'Silver that shines in the dark. Worth more at night.'),
      it('stargold', 'Star-gold sovereign', 3, TOP, 'Gold from Asterfell: the star brought it, and no one knows who struck it.'),
      it('luckycoin', 'The Lucky Coin', 4, ['wilds', 'skyroad'], 'Both sides are heads. Both sides are tails. It depends who is asking.', { tier: 3 }),
    ],
  },
};
export const TROVE_SPECS = Object.keys(TROVES);
/** Has this hero found every thing of this collection (the account's record, in the shop)? */
export const troveDone = (p, spec) => { const st = p && p.shop && p.shop.troves && p.shop.troves[spec]; return !!(st && st.got && TROVES[spec] && TROVES[spec].items.every((I) => st.got[I.id])); };
for (const spec of TROVE_SPECS) for (const I of TROVES[spec].items) I.spec = spec;
export const troveItem = (spec, id) => (TROVES[spec] ? TROVES[spec].items.find((I) => I.id === id) || null : null);

/**
 * Each way's numbers (by rarity where it is a list).
 * edge: the Challenger's health in ordinary enemies of the map, its size, the health you must be under.
 * parry: blows to parry, seconds before it marches off. draw: seconds before "Now" (from, to), the moment to draw in.
 * gale: rings, seconds per ring, metres between rings, seconds to reach the first. mark: seconds to finish it once struck,
 * the red thread's reach, how long it hides before it moves on. shade: seconds it lies, how near your shadow shows it,
 * how near the trade takes it, how far it lies from you. kindle: seconds, the ring's reach (it must go all the way round,
 * clear of the brazier and within this). glacier: Shatters to free it, seconds. grow: kills nearby to grow it, how near,
 * a spirit's reach and worth, the chance it blooms rarer. dowse: seconds, how near the circle must be drawn, how far it
 * lies. map: pieces for a map, the chance per kill of a piece, seconds standing on the X to dig.
 */
export const WAYS = {
  // (1.101) every clock about half again to twice as long, every window wider (the old numbers are in the notes)
  edge: { hp: [14, 18, 24, 30, 40], size: 1.6, below: 0.5, secs: 240 },
  parry: { need: [2, 3, 3, 4, 5], secs: 120 }, // (1.74.17) 60 s (was 40): time to learn the white flash; (1.101) 120
  draw: { wait: [1.6, 3.6], window: [1.2, 1.1, 1.0, 0.9, 0.8], reach: 10, secs: 120 },
  gale: { rings: [5, 6, 6, 7, 8], per: [5, 4.6, 4.3, 4, 3.7], gap: 7, first: 40, ring: 2.6 },
  mark: { window: [10, 9, 8, 7, 6], glint: 7, secs: 180 },
  shade: { secs: 120, show: 6, grab: 2.6, from: 10, to: 20 },
  kindle: { secs: 150, reach: 4, clear: 0.7, turn: 5.3 },
  glacier: { need: [1, 2, 2, 3, 4], secs: 150, floor: 0.6 },
  grow: { kills: [10, 14, 18, 24, 30], near: 18, spirit: 6, plant: 1.8, up: 0.2 },
  dowse: { secs: 150, near: 2.8, from: 12, to: 24 },
  map: { pieces: 3, chance: [1 / 70, 1 / 35], dig: 3, near: 1.8 },
};

/** The account's collections, checked: { [spec]: { got: { id: times }, track, sign, seed, pieces, x } }. */
export function cleanTroves(s) {
  const out = {};
  for (const spec of TROVE_SPECS) {
    const T = TROVES[spec], v = s && typeof s === 'object' ? s[spec] : null;
    const got = {};
    for (const id in (v && v.got) || {}) if (troveItem(spec, id)) got[id] = Math.max(1, Math.min(1e6, Math.floor(Number(v.got[id]) || 1)));
    const track = v && troveItem(spec, v.track) ? v.track : null;
    const o = { got, track, sign: Math.max(0, Math.min(1, Number(v && v.sign) || 0)) };
    // (1.101) one that got away and is coming again ({ id, n: times missed, wait: kills until it does }); one held until a crowd is over
    if (v && v.back && troveItem(spec, v.back.id)) o.back = { id: v.back.id, n: Math.max(0, Math.min(TROVE_BACK.max, Math.floor(Number(v.back.n) || 0))), wait: Math.max(0, Math.min(TROVE_BACK.kills, Math.floor(Number(v.back.wait) || 0))) };
    if (v && troveItem(spec, v.owed)) o.owed = v.owed;
    if (T.method === 'grow' && v && v.seed && troveItem(spec, v.seed.id) && typeof v.seed.map === 'string') {
      const sd = v.seed;
      o.seed = { id: sd.id, map: sd.map.slice(0, 40), x: Number(sd.x) || 0, z: Number(sd.z) || 0, planted: !!sd.planted, n: Math.max(0, Math.floor(Number(sd.n) || 0)) };
    }
    if (T.method === 'map') {
      o.pieces = Math.max(0, Math.min(WAYS.map.pieces, Math.floor(Number(v && v.pieces) || 0)));
      if (v && v.x && typeof v.x.map === 'string') o.x = { map: v.x.map.slice(0, 40), x: Number(v.x.x) || 0, z: Number(v.x.z) || 0, id: troveItem(spec, v.x.id) ? v.x.id : null };
    }
    out[spec] = o;
  }
  return out;
}
/** What a collection gives for good: { ad, hp, as, crit, critDmg, haste, n } (only for the subclass it is). */
/**
 * (2.6.10) Half a collection, and all of it, give more again: four found adds an Epic's worth, all eight a Mythic's
 * (a whole collection is about a fifth of its stat now, it was 14%).
 */
export const TROVE_MILESTONE = [[4, 2], [8, 3]];
export function trovePower(spec, st) {
  const out = { ad: 0, hp: 0, as: 0, crit: 0, critDmg: 0, haste: 0, n: 0 };
  const T = TROVES[spec];
  if (!T || !st) return out;
  for (const I of T.items) if (st.got && st.got[I.id]) { out[T.stat] += TROVE_STAT[T.stat][I.rarity]; out.n++; }
  for (const [n, r] of TROVE_MILESTONE) if (out.n >= n) out[T.stat] += TROVE_STAT[T.stat][r];
  for (const k of ['ad', 'hp', 'as', 'critDmg']) out[k] = Math.round(out[k] * 10000) / 10000;
  return out;
}
/** Its lasting power in words: "+4.5% damage". */
export function trovePowerText(spec, st) {
  const T = TROVES[spec], P = trovePower(spec, st), v = P[T.stat];
  const pct = T.stat === 'crit' ? `${+v.toFixed(2)}%` : T.stat === 'haste' ? `${+(v / 10).toFixed(2)}%` : `${+(v * 100).toFixed(2)}%`;
  return `+${pct} ${STAT_WORDS[T.stat]}`;
}
/** How many times the base rate this thing has on this map. */
export const troveRate = (I, mapId) => (I && I.maps.includes(mapId) ? TROVE.home : 1);
/** The things of a collection that can be met at this World Tier and are not yet found (its own map's first). */
export function trovesHere(spec, mapId, tier, st) {
  const T = TROVES[spec];
  if (!T) return [];
  const all = T.items.filter((I) => (I.tier || 1) <= tier && !(st.got && st.got[I.id]));
  return mapId ? [...all.filter((I) => I.maps.includes(mapId)), ...all.filter((I) => !I.maps.includes(mapId))] : all;
}
/** Is the point (x, z) rung all the way round by the line pts (the turn it makes round the point, in radians)? */
export function ringTurn(pts, x, z) {
  let turn = 0;
  for (let i = 1; i < pts.length; i++) {
    const a0 = dAtan2(pts[i - 1].z - z, pts[i - 1].x - x), a1 = dAtan2(pts[i].z - z, pts[i].x - x);
    let d = a1 - a0;
    while (d > Math.PI) d -= 2 * Math.PI;
    while (d < -Math.PI) d += 2 * Math.PI;
    turn += d;
  }
  return Math.abs(turn);
}

export const troveMethods = {
  /** The hero's collections (the account's, inside its shop record). */
  troveState(p = this.player) {
    const S = this.shopOf(p);
    if (!S.troves || typeof S.troves !== 'object' || !S.troves.berserker) S.troves = cleanTroves(S.troves);
    return S.troves;
  },
  /** This hero's subclass collection ({ spec, T, st }) or null (no subclass, or the Sharpshooter: hers is the Roost). */
  troveOf(p = this.player) {
    if (!p || !TROVES[p.spec]) return null;
    return { spec: p.spec, T: TROVES[p.spec], st: this.troveState(p)[p.spec] };
  },
  /** Whether this hero hunts here: a subclass with a collection, out in the world. */
  troveHunting(p = this.player) {
    return !!(p && TROVES[p.spec] && this.mode === 'explore' && !this.trial && this.map && !this.map.safe);
  },
  /** The thing tracked: the one chosen (pinned), else the first that can be met and is not yet found. */
  troveTracked(p = this.player) {
    const C = this.troveOf(p);
    if (!C) return null;
    const tier = this.heroReach ? this.heroReach() : 1, I = troveItem(C.spec, C.st.track);
    if (I && (I.tier || 1) <= tier && !C.st.got[I.id]) return I;
    return trovesHere(C.spec, null, tier, C.st)[0] || null;
  },
  /** For the page, the tracker and the guide: { I, sign, rate, home, pinned } or null. */
  troveHunt(p = this.player) {
    const C = this.troveOf(p), I = this.troveTracked(p);
    if (!C || !I) return null;
    return { I, T: C.T, spec: C.spec, sign: C.st.sign || 0, rate: troveRate(I, this.map && this.map.id), home: I.maps, pinned: C.st.track === I.id };
  },
  /** The lasting power for recalcStats (0s for anyone whose subclass has none). */
  trovePowerOf(p = this.player) {
    const C = this.troveOf(p);
    return C ? trovePower(C.spec, C.st) : null;
  },
  /** A kill by a hero whose subclass has a collection: sign, the seed's growth, a map piece, or a meeting by chance. */
  troveKill(e) {
    const p = this.player;
    if (!this.troveHunting(p) || e.trove || e.def.dummy || e.wyrmId || e.summoner != null) return;
    const C = this.troveOf(p), W = WAYS[C.T.method], mid = this.map.id, tier = this.heroReach ? this.heroReach() : 1;
    const T = this.troveTracked(p);
    if (T) C.st.sign = Math.min(1, (C.st.sign || 0) + troveRate(T, mid) / TROVE.signs[T.rarity]);
    if (C.st.sign > 1 - 1e-9) C.st.sign = 1; // (2.6.10) a sum of fractions can fall a hair short of whole
    const r = this.rng();
    if (C.T.method === 'grow') return this.troveGrowKill(e, C, r);
    if (C.T.method === 'map') return this.troveMapKill(e, C, r);
    if (this.troveOn || C.st.owed) return;
    // (1.101) one that got away comes again, before anything new
    if (C.st.back) {
      C.st.back.wait = Math.max(0, (C.st.back.wait || 0) - 1);
      if (C.st.back.wait <= 0) this.troveBegin(C, C.st.back.id, e);
      return;
    }
    if (T && C.st.sign >= 1) return void this.troveBegin(C, T.id, e);
    let acc = 0;
    for (const I of trovesHere(C.spec, mid, tier, C.st)) { acc += troveRate(I, mid) / TROVE_ODDS[I.rarity]; if (r < acc) return void this.troveBegin(C, I.id, e); }
    const back = C.T.items.filter((I) => C.st.got[I.id] && (I.tier || 1) <= tier);
    if (back.length && r < acc + 1 / TROVE.again) this.troveBegin(C, back[Math.floor((r - acc) * TROVE.again * back.length) % back.length].id, e);
    void W;
  },
  /** (1.101) Is this a bad moment for a meeting? A world event on this map (a Breach, a meteor, a shrine), or a boss awake. */
  troveBusy() {
    return !!this.happening || !!(this.bossAwake && this.bossAwake());
  },
  /** (1.101) A meeting is due: it begins, or, in a crowd, it is held until that is over (troveTick), and the hero is told. */
  troveBegin(C, id, near = null) {
    if (!this.troveBusy()) return this.troveStart(C.spec, id, near);
    const I = troveItem(C.spec, id);
    if (!I || C.st.owed) return null;
    C.st.owed = id;
    this.emit('trove', { what: 'held', spec: C.spec, id, name: I.name, rarity: I.rarity, kind: C.T.method, why: this.happening ? this.happening.kind : 'boss', foe: I.foe || null });
    return null;
  },
  /** (1.101) How much easier this meeting is than the first time: 1, and TROVE_BACK.ease more for each time it has got away. */
  troveEase(spec, id, p = this.player) {
    const st = this.troveState(p)[spec], n = st && st.back && st.back.id === id ? st.back.n : 0;
    return { n, k: 1 + TROVE_BACK.ease * n };
  },
  /** A clear spot about `d` metres from the hero (a few tries round her). */
  troveSpot(d, p = this.player) {
    for (let k = 0; k < 12; k++) {
      const a = (p.facing || 0) + (k * Math.PI) / 6 + (k % 2 ? 0.3 : 0), tx = p.x + dCos(a) * d, tz = p.z + dSin(a) * d;
      if (dHypot(tx, tz) < (this.radius || 40) - 4 && (!this.navClear || this.navClear(p.x, p.z, tx, tz))) return { x: Math.round(tx * 10) / 10, z: Math.round(tz * 10) / 10 };
    }
    // nowhere clear (a crowded map): the same distance, straight toward the middle of the map
    const a = dAtan2(-p.z, -p.x), R = Math.max(6, (this.radius || 40) - 4), k = Math.min(1, R / Math.max(1e-6, dHypot(p.x + dCos(a) * d, p.z + dSin(a) * d)));
    return { x: Math.round((p.x + dCos(a) * d) * k * 10) / 10, z: Math.round((p.z + dSin(a) * d) * k * 10) / 10 };
  },
  /** A meeting begins: the map is told, and the way of it is set up. */
  troveStart(spec, id, near = null) {
    const I = troveItem(spec, id), T = TROVES[spec];
    if (!I || this.troveOn || !this.map || !this['trove_' + T.method + 'Start']) return null; // (the seed and the map are not meetings)
    const p = this.player, owned = !!this.troveState(p)[spec].got[id];
    const E = this.troveEase(spec, id, p); // (1.101) easier each time it has got away
    const on = { spec, id, kind: T.method, rarity: I.rarity, map: this.map.id, pid: this.cur ? this.cur.pid : 0, t: 1e9, n: 0, at: this.time, ease: E.k, again: E.n };
    this.troveOn = on;
    const ok = this['trove_' + T.method + 'Start'](on, I, near);
    if (ok === false) { this.troveOn = null; return null; }
    if (on.t < 1e8) on.t *= E.k;
    if (on.need > 1) on.need = Math.max(1, on.need - E.n);
    this.emit('trove', { what: 'coming', spec, id, name: I.name, rarity: I.rarity, kind: T.method, x: on.x, z: on.z, owned, foe: I.foe || null, again: E.n, need: on.need, secs: on.t < 1e8 ? Math.round(on.t) : undefined });
    return on;
  },
  /** Each step, for a hero out in the world: the meeting runs; it ends if its hero changed subclass or left. */
  troveTick(p, dt) {
    const on = this.troveOn, pid = this.cur ? this.cur.pid : 0;
    // a shared world steps every hero: only the one who met it can end it by leaving or changing subclass
    if (on && on.pid !== pid && this.heroes && !this.heroes.some((h) => h.pid === on.pid)) this.troveEnd('left');
    else if (on && on.pid === pid) {
      if (!this.map || on.map !== this.map.id || !p || p.spec !== on.spec || this.trial) return void this.troveEnd(p && p.spec !== on.spec ? 'switched' : 'left');
      if (!this.troveBusy() || (on.kind === 'draw' && on.phase !== 'wait')) on.t -= Math.max(0, this.time - (on.last ?? this.time)); // (world time: the hero's own steps can be slowed); (1.101) its clock stops in a crowd; (2.15.4) not a duel begun (it clears its own ground)
      on.last = this.time;
      this['trove_' + on.kind + 'Tick'](on, p, dt);
      if (this.troveOn === on && on.t <= 0) this.troveEnd('time');
    }
    if (!p) return;
    const C = this.troveOf(p);
    // (1.101) one held for a crowd begins once the crowd is over
    if (C && C.st.owed && !this.troveOn && !p.dead && this.troveHunting(p) && !this.troveBusy()) { const id = C.st.owed; C.st.owed = null; this.troveStart(C.spec, id); }
    if (C && C.T.method === 'grow' && C.st.seed) this.troveGrowTick(C, p);
    if (C && C.T.method === 'map' && C.st.x) this.troveDigTick(C, p, dt);
  },
  /** Found: the collection (the first time), a chest where it was, gold and Wishdust. */
  troveWin(x, z, id = null) {
    const on = this.troveOn, spec = on ? on.spec : this.player.spec, I = troveItem(spec, id || (on && on.id));
    if (on) this.troveClear(on);
    this.troveOn = null;
    if (!I) return null;
    const p = this.player, st = this.troveState(p)[spec];
    const first = !st.got[I.id];
    st.got[I.id] = (st.got[I.id] || 0) + 1;
    if (st.track === I.id || (first && this.troveTracked(p) == null) || (first && st.sign >= 1)) st.sign = 0;
    if (st.track === I.id) st.track = null; // found: the pin comes off (the next one is picked)
    if (st.back && st.back.id === I.id) st.back = null; // (1.101) it is not coming again: it is found
    // (2.6.10) gold grows with the hero's level as a quest's does, and a find gives EXP: a share of this level
    const lv = Math.min(p.level || 1, 199), gold = Math.round((TROVE.gold[I.rarity] * (1 + 0.12 * (lv - 1))) / 5) * 5, dust = TROVE.dust[I.rarity], sand = TROVE.sand[I.rarity];
    const exp = this.expNeed ? Math.round(this.expNeed() * TROVE.exp[I.rarity] * (first ? 1 : 0.5)) : 0; // a repeat, half
    p.gold = (p.gold || 0) + gold;
    p.dust = (p.dust || 0) + dust;
    if (this.giveMisc) this.giveMisc('sand', sand); // (1.101) Recasting Sand
    if (this.addChestAt && !this.trial) this.addChestAt(x, z, TROVE.chest[I.rarity]);
    this.emit('trove', { what: 'found', spec, id: I.id, name: I.name, rarity: I.rarity, x, z, first, gold, dust, sand, exp, n: Object.keys(st.got).length });
    if (first) this.recalcStats();
    if (exp > 0) this.gainExp(exp);
    this.shopSync(p);
    return I;
  },
  /** Not this time: why ('time' | 'switched' | 'left' | its way's own reason). */
  troveEnd(why = 'time', x = null, z = null) {
    const on = this.troveOn;
    if (!on) return;
    this.troveClear(on);
    this.troveOn = null;
    const I = troveItem(on.spec, on.id);
    // (1.101) it has not gone far: it comes again after a few more enemies, easier for each time it has got away (a
    // hero who walked off or changed subclass is not counted as having missed it)
    const h = this.heroes && this.heroes.find((x) => x.pid === on.pid), pl = h ? h.player : this.player;
    let back = 0;
    if (I && pl && TROVES[on.spec]) {
      const st = this.troveState(pl)[on.spec], missed = why !== 'left' && why !== 'switched' && why !== 'taken';
      st.back = { id: on.id, n: Math.min(TROVE_BACK.max, (on.again || 0) + (missed ? 1 : 0)), wait: TROVE_BACK.kills };
      back = TROVE_BACK.kills;
      if (this.shopSync) this.shopSync(pl);
    }
    this.emit('trove', { what: 'lost', spec: on.spec, id: on.id, name: I ? I.name : '', why, kind: on.kind, x: x ?? on.x, z: z ?? on.z, back });
  },
  /** Whatever the meeting put in the world goes (quietly). */
  troveClear(on) {
    if (on.eid != null) { const e = this.enemyById(on.eid); if (e && !e.dead) { e.dead = true; e.gone = true; e.hp = 0; } }
    if (on.mark != null) { const e = this.enemyById(on.mark); if (e) { e.trove = false; e.troveMark = false; } }
  },
  /** Commands from the page: track one (pin), or stop. */
  troveCommand(c) {
    const p = this.player, C = this.troveOf(p);
    if (!C || c.spec !== C.spec) return;
    if (c.do === 'track' && troveItem(C.spec, c.id) && !C.st.got[c.id]) {
      // the sign already gathered is kept as kills' worth (a Common's full meter is a sliver of an Immortal's)
      const was = this.troveTracked(p), I = troveItem(C.spec, c.id);
      if (was && was.id !== I.id) C.st.sign = Math.min(1, ((C.st.sign || 0) * TROVE.signs[was.rarity]) / TROVE.signs[I.rarity]);
      C.st.track = I.id;
    } else if (c.do === 'untrack') C.st.track = null;
    else return;
    this.shopSync(p);
    this.emit('trove', { what: 'track', spec: C.spec, id: C.st.track });
  },
  /** (hitEnemy) what a meeting's enemy takes; and the first blow on a mark starts its clock. */
  troveGuard(e, dmg, opts = {}) {
    const on = this.troveOn;
    if (!on || (on.eid !== e.id && on.mark !== e.id)) return dmg;
    // (1.101) a friend may fight beside you, but the last blow is its own hero's: nobody takes it from you
    if (this.cur && this.cur.pid !== on.pid && (on.kind === 'edge' || on.kind === 'mark')) return Math.min(dmg, Math.max(0, e.hp - 1));
    if (on.kind === 'edge') {
      // (1.101) the Challenger will not fall to someone unbloodied: above half your health it is held at its last
      // breath, and falls to your next blow once you are below (it was: it fell, and the trophy was lost)
      const p = this.player;
      if (p && p.hp >= p.stats.maxHp * WAYS.edge.below && dmg >= e.hp) {
        if (!on.held) { on.held = true; this.emit('trove', { what: 'step', kind: 'edge', held: true, x: e.x, z: e.z }); }
        return Math.max(0, e.hp - 1);
      }
      return dmg;
    }
    if (on.kind === 'parry') return Math.min(dmg * 0.02, Math.max(0, e.hp - e.maxHp * 0.5)); // its shield takes the blow
    if (on.kind === 'glacier') return Math.min(dmg * 0.04, Math.max(0, e.hp - e.maxHp * WAYS.glacier.floor)); // ice: chips
    if (on.kind === 'draw') return 0; // a duel is not won by blows
    if (on.kind === 'mark' && dmg > 0 && on.hitAt == null && this.cur && this.cur.pid === on.pid && opts.source != null) {
      on.hitAt = this.time;
      on.t = WAYS.mark.window[on.rarity] * (on.ease || 1);
      this.emit('trove', { what: 'step', kind: 'mark', secs: on.t, x: e.x, z: e.z });
    }
    return dmg;
  },
  /** (killEnemy) a meeting's enemy falls: the Challenger's test, or the mark taken. */
  troveFell(e) {
    const on = this.troveOn, p = this.player;
    if (!on) return;
    if ((on.eid === e.id || on.mark === e.id) && this.cur && this.cur.pid !== on.pid) { on.eid = null; on.mark = null; return void this.troveEnd('taken', e.x, e.z); } // another hero's blow
    if (on.kind === 'edge' && on.eid === e.id) {
      if (p && !p.dead && p.hp < p.stats.maxHp * WAYS.edge.below) this.troveWin(e.x, e.z);
      else { if (this.addChestAt && !this.trial) this.addChestAt(e.x, e.z, 'wooden'); on.eid = null; this.troveEnd('above', e.x, e.z); }
    } else if (on.kind === 'mark' && on.mark === e.id) { on.mark = null; this.troveWin(e.x, e.z); }
  },
  /** (hitPlayer) a parried blow from the herald knight. */
  troveParry(e) {
    const on = this.troveOn;
    if (!on || on.kind !== 'parry' || on.eid !== e.id || !this.cur || this.cur.pid !== on.pid) return;
    on.n++;
    this.emit('trove', { what: 'step', kind: 'parry', n: on.n, need: on.need, x: e.x, z: e.z });
    if (on.n >= on.need) this.troveWin(e.x, e.z);
  },
  /** (shatterFrost) the ice round a glacier blade Shatters. */
  troveShatter(e) {
    const on = this.troveOn;
    if (!on || on.kind !== 'glacier' || on.eid !== e.id || (this.cur && this.cur.pid !== on.pid)) return; // its own hero's Shatter
    on.n++;
    this.emit('trove', { what: 'step', kind: 'glacier', n: on.n, need: on.need, x: e.x, z: e.z });
    if (on.n >= on.need) this.troveWin(e.x, e.z);
  },
  /** (castAbility) a skill is used: a duel's draw. */
  troveCast(slot) {
    const on = this.troveOn, p = this.player;
    if (!on || on.kind !== 'draw' || !this.cur || this.cur.pid !== on.pid || on.phase === 'wait') return;
    if (on.phase === 'ready') {
      // (1.101) drawn too soon: the master steps back and waits again (it was: they bowed and walked on)
      on.cue = this.time + WAYS.draw.wait[0] + this.rng() * (WAYS.draw.wait[1] - WAYS.draw.wait[0]);
      const e = this.enemyById(on.eid);
      return void this.emit('trove', { what: 'step', kind: 'draw', phase: 'early', x: e ? e.x : p.x, z: e ? e.z : p.z });
    }
    if (on.phase === 'now') { const e = this.enemyById(on.eid); this.troveWin(e ? e.x : p.x, e ? e.z : p.z); }
  },
  /** (endHold) a Line of Fire is let go: does it ring the brazier? */
  troveFire(pts) {
    const on = this.troveOn, W = WAYS.kindle;
    if (!on || on.kind !== 'kindle' || !pts || pts.length < 3 || !this.cur || this.cur.pid !== on.pid) return;
    let near = 1e9, far = 0;
    for (const q of pts) { const d = dHypot(q.x - on.x, q.z - on.z); near = Math.min(near, d); far = Math.max(far, d); }
    const turn = ringTurn([...pts, pts[0]], on.x, on.z);
    if (near >= W.clear && far <= W.reach + 0.6 && turn >= W.turn) return void this.troveWin(on.x, on.z);
    this.emit('trove', { what: 'step', kind: 'kindle', turn: Math.min(1, turn / (2 * Math.PI)), x: on.x, z: on.z });
  },
  /** (newkits) a Ley Circle is drawn: on the node? */
  troveLey(x, z) {
    const on = this.troveOn;
    if (!on || on.kind !== 'dowse' || !this.cur || this.cur.pid !== on.pid) return;
    if (dHypot(x - on.x, z - on.z) <= WAYS.dowse.near) this.troveWin(on.x, on.z);
    else this.emit('trove', { what: 'step', kind: 'dowse', far: Math.round(dHypot(x - on.x, z - on.z)), x, z });
  },
  /** (castAbility) she trades places with her shadow: onto the starglass? */
  troveSwap(x, z) {
    const on = this.troveOn;
    if (!on || on.kind !== 'shade' || !this.cur || this.cur.pid !== on.pid) return;
    if (dHypot(x - on.x, z - on.z) <= WAYS.shade.grab) this.troveWin(on.x, on.z);
  },

  // ---- the ways ---------------------------------------------------------------------------------------------------
  /** A thing measured against an ordinary enemy of this map (as the wyrms are). */
  troveFoe(type, x, z, near) {
    const ref = this.wyrmRef ? this.wyrmRef(near) : null;
    const lvl = ref ? ref.level : Math.max(1, (this.map && this.map.level) || this.player.level);
    const e = this.spawnEnemy(type, { x, z, level: lvl });
    if (!e) return null;
    e.x = e.px = x; e.z = e.pz = z;
    e.trove = true;
    return { e, ref };
  },
  trove_edgeStart(on, I, near) {
    const at = this.troveSpot(9), F = this.troveFoe(I.beast, at.x, at.z, near);
    if (!F) return false;
    const { e, ref } = F;
    e.name = I.foe; e.troveSize = WAYS.edge.size;
    e.maxHp = e.hp = Math.round((ref ? e.def.hp * ref.per : e.maxHp) * WAYS.edge.hp[I.rarity]);
    e.bigBar = Math.max(1, Math.round(WAYS.edge.hp[I.rarity] / 7)); // (2.15.4) Ko Ko: a much larger health pool shows a boss's bar (in bars, so each blow is seen)
    if (ref) e.dmgMult = ref.dmgMult * 1.3;
    e.aggro = true;
    Object.assign(on, { eid: e.id, x: at.x, z: at.z, t: WAYS.edge.secs });
  },
  trove_edgeTick(on) { const e = this.enemyById(on.eid); if (!e || e.dead) return void (this.troveOn === on && this.troveEnd('gone')); on.x = e.x; on.z = e.z; },
  trove_parryStart(on, I, near) {
    const at = this.troveSpot(8), F = this.troveFoe('heraldguard', at.x, at.z, near);
    if (!F) return false;
    const { e } = F;
    e.name = `Herald of ${I.name}`; e.troveSize = 1.3; e.aggro = true;
    e.maxHp = e.hp = Math.max(e.maxHp, 1000) * 50;
    Object.assign(on, { eid: e.id, x: at.x, z: at.z, need: WAYS.parry.need[I.rarity], t: WAYS.parry.secs });
  },
  trove_parryTick(on) { const e = this.enemyById(on.eid); if (!e || e.dead) return void (this.troveOn === on && this.troveEnd('gone')); on.x = e.x; on.z = e.z; },
  trove_drawStart(on, I, near) {
    const at = this.troveSpot(7), F = this.troveFoe('oathshade', at.x, at.z, near);
    if (!F) return false;
    const { e } = F, p = this.player;
    e.name = 'A wandering master'; e.troveSize = 1.1;
    e.state = 'recover'; e.t = 1e9; e.atkCds = {}; e.calm = true; e.noAcquire = true;
    e.facing = dAtan2(p.z - e.z, p.x - e.x);
    e.maxHp = e.hp = Math.max(e.maxHp, 1000) * 50;
    Object.assign(on, { eid: e.id, x: at.x, z: at.z, phase: 'wait', t: WAYS.draw.secs });
  },
  trove_drawTick(on, p) {
    const e = this.enemyById(on.eid), W = WAYS.draw;
    if (!e || e.dead) return void (this.troveOn === on && this.troveEnd('gone'));
    e.state = 'recover'; e.t = 1e9; e.facing = dAtan2(p.z - e.z, p.x - e.x);
    const d = dHypot(p.x - e.x, p.z - e.z);
    // (2.15.4) Ko Ko: "its so hard to wait for the samurai to be ready ... as there will always be enemies nearby. Maybe
    // remove the distractions". (It also waited on any world event, for good: the clock stood at 3:00.) Standing before
    // the master, the ground is cleared: what is near is thrown back and leaves you be, and nothing reaches you, until
    // the duel is won or lost. The cue no longer waits on a crowd.
    // (only for one who has stopped to face the master: someone still fighting, passing by, is left to their fight)
    if ((on.phase === 'ready' || on.phase === 'now') && this.time - (p.lastHitT ?? -1e9) > 1.2) this.troveDuelCalm(p, e);
    if (on.phase === 'wait' && d <= W.reach) {
      on.phase = 'ready'; on.cue = this.time + W.wait[0] + this.rng() * (W.wait[1] - W.wait[0]);
      if (on.left == null) on.left = W.secs * (on.ease || 1); // (1.101) the whole meeting's clock, kept across every try
      on.t = on.left;
      this.emit('trove', { what: 'step', kind: 'draw', phase: 'ready', x: e.x, z: e.z });
    } else if (on.phase === 'ready' && d > W.reach + 4) { on.phase = 'wait'; this.emit('trove', { what: 'step', kind: 'draw', phase: 'wait', x: e.x, z: e.z }); }
    else if (on.phase === 'ready' && this.time >= on.cue) {
      on.left = on.t; // (what is left of the meeting, for after the moment)
      on.phase = 'now'; on.t = W.window[on.rarity] * (on.ease || 1) * (1 + 0.25 * Math.min(4, on.tries || 0)); // (1.101) a little longer for each moment missed
      this.emit('trove', { what: 'cue', kind: 'draw', secs: on.t, x: e.x, z: e.z });
    } else if (on.phase === 'now' && on.t <= 0) {
      // (1.101) too late: the master waits again, while the meeting's clock lasts (it was: they bowed and walked on)
      on.tries = (on.tries || 0) + 1;
      on.left = (on.left || 0) - W.window[on.rarity];
      if (on.left <= 1) { on.phase = 'done'; return void this.troveEnd('late'); }
      on.phase = 'ready'; on.t = on.left; on.cue = this.time + W.wait[0] + this.rng() * (W.wait[1] - W.wait[0]);
      this.emit('trove', { what: 'step', kind: 'draw', phase: 'late', x: e.x, z: e.z });
    }
  },
  /** (2.15.4) A duel's quiet: everything but the master and bosses thrown clear of you and calm, and you untouchable. */
  troveDuelCalm(p, master) {
    p.tutorT = Math.max(p.tutorT || 0, 0.5); // (the guided tutorials' own: nothing reaches you, nothing notices you)
    for (const o of this.enemies) {
      if (o === master || o.dead || o.ally || (o.def && o.def.boss)) continue;
      const d = dHypot(o.x - p.x, o.z - p.z);
      if (o.aggro) { o.aggro = false; o.returning = true; }
      if (d < 9) { const k = (9 - d) * 3 / Math.max(0.5, d); o.kx = (o.x - p.x) * k; o.kz = (o.z - p.z) * k; }
    }
  },
  trove_galeStart(on, I) {
    const p = this.player, W = WAYS.gale, n = W.rings[I.rarity], R = (this.radius || 40) - 5;
    let a = (p.facing || 0) + (this.rng() - 0.5), x = p.x + dCos(a) * 6, z = p.z + dSin(a) * 6;
    const rings = [];
    for (let i = 0; i < n; i++) {
      if (dHypot(x, z) > R) { a = dAtan2(-z, -x) + (this.rng() - 0.5) * 0.8; const k = R / dHypot(x, z); x *= k; z *= k; }
      rings.push({ x: Math.round(x * 10) / 10, z: Math.round(z * 10) / 10 });
      a += (this.rng() - 0.5) * 1.4;
      x += dCos(a) * W.gap; z += dSin(a) * W.gap;
    }
    Object.assign(on, { rings, i: 0, x: rings[0].x, z: rings[0].z, t: W.first, per: W.per[I.rarity] * (on.ease || 1) });
  },
  trove_galeTick(on, p) {
    const W = WAYS.gale, R = on.rings[on.i];
    if (!R) return;
    if (dHypot(p.x - R.x, p.z - R.z) <= W.ring + (p.dash ? 0.6 : 0)) {
      on.i++;
      if (on.i >= on.rings.length) return void this.troveWin(R.x, R.z);
      on.t = on.per + (p.dash ? 0.4 : 0); // rolled through: the wind gives a little back
      on.x = on.rings[on.i].x; on.z = on.rings[on.i].z;
      this.emit('trove', { what: 'step', kind: 'gale', n: on.i, need: on.rings.length, x: R.x, z: R.z });
    }
  },
  trove_markStart(on, I, near) {
    const p = this.player, fits = (o) => o && !o.dead && o.def && !o.def.boss && !o.def.dummy && !o.elite && !o.wyrmId && !o.trove && o.summoner == null && o.state !== 'spawn' && o.def.ai !== 'static';
    let best = null, bd = 1e18;
    for (const o of this.enemies) { if (!fits(o)) continue; const d = (o.x - p.x) ** 2 + (o.z - p.z) ** 2; if (d > 9 && d < bd) { bd = d; best = o; } }
    if (!best) {
      const ty = near && near.def && !near.def.boss ? near.type : null, at = this.troveSpot(12);
      if (!ty) return false;
      const F = this.troveFoe(ty, at.x, at.z, near); if (!F) return false;
      best = F.e;
    }
    best.trove = true; best.troveMark = true; best.troveMarkName = I.name;
    best.maxHp = best.hp = Math.round(best.maxHp * (1.6 + 0.5 * I.rarity));
    Object.assign(on, { mark: best.id, x: best.x, z: best.z, t: WAYS.mark.secs });
  },
  trove_markTick(on) {
    const e = this.enemyById(on.mark);
    if (!e || e.dead) { on.mark = null; return void (this.troveOn === on && this.troveEnd('gone')); }
    on.x = e.x; on.z = e.z;
    if (on.hitAt != null && on.t <= 0) { e.dead = true; e.gone = true; e.hp = 0; on.mark = null; this.troveEnd('slipped', e.x, e.z); }
  },
  trove_shadeStart(on) {
    const W = WAYS.shade, at = this.troveSpot(W.from + this.rng() * (W.to - W.from));
    Object.assign(on, { x: at.x, z: at.z, t: W.secs, seen: false });
  },
  trove_shadeTick(on) {
    const W = WAYS.shade, seen = this.shadows.some((s) => s.pid === on.pid && dHypot(s.x - on.x, s.z - on.z) <= W.show);
    if (seen !== on.seen) { on.seen = seen; if (seen) this.emit('trove', { what: 'step', kind: 'shade', x: on.x, z: on.z }); }
  },
  trove_kindleStart(on) {
    const at = this.troveSpot(8);
    Object.assign(on, { x: at.x, z: at.z, t: WAYS.kindle.secs });
  },
  trove_kindleTick() {},
  trove_glacierStart(on, I, near) {
    const at = this.troveSpot(7), F = this.troveFoe('trove_ice', at.x, at.z, near);
    if (!F) return false;
    const { e } = F;
    e.name = 'A blade in the ice'; e.troveBlade = I.model || 'w_sword'; e.noAcquire = false;
    e.maxHp = e.hp = Math.max(e.maxHp, 1000) * 50;
    Object.assign(on, { eid: e.id, x: at.x, z: at.z, need: WAYS.glacier.need[I.rarity], t: WAYS.glacier.secs });
  },
  trove_glacierTick(on) { const e = this.enemyById(on.eid); if (!e || e.dead) return void (this.troveOn === on && this.troveEnd('gone')); },
  trove_dowseStart(on) {
    const W = WAYS.dowse, at = this.troveSpot(W.from + this.rng() * (W.to - W.from));
    Object.assign(on, { x: at.x, z: at.z, t: W.secs });
  },
  trove_dowseTick() {},

  // ---- the Grovekeeper's seed: kept in her collection, waiting on its map --------------------------------------------
  troveGrowKill(e, C, r) {
    const W = WAYS.grow, sd = C.st.seed, p = this.player;
    if (sd && sd.planted && sd.map === this.map.id && sd.n < this.troveGrowNeed(sd) && dHypot(e.x - sd.x, e.z - sd.z) <= W.near) {
      const helped = this.turrets.some((t) => t.pid === (this.cur ? this.cur.pid : 0) && dHypot(t.x - sd.x, t.z - sd.z) <= W.spirit);
      sd.n = Math.min(this.troveGrowNeed(sd), sd.n + (helped ? 2 : 1));
      this.emit('trove', { what: 'step', kind: 'grow', n: sd.n, need: this.troveGrowNeed(sd), x: sd.x, z: sd.z, helped });
      if (sd.n >= this.troveGrowNeed(sd)) this.emit('trove', { what: 'grown', spec: C.spec, x: sd.x, z: sd.z });
      return;
    }
    if (sd) return;
    const T = this.troveTracked(p), tier = this.heroReach ? this.heroReach() : 1, mid = this.map.id;
    let pick = null;
    if (T && C.st.sign >= 1) pick = T;
    else { let acc = 0; for (const I of trovesHere(C.spec, mid, tier, C.st)) { acc += troveRate(I, mid) / TROVE_ODDS[I.rarity]; if (r < acc) { pick = I; break; } } }
    if (!pick) return;
    const at = this.troveSpot(7);
    C.st.seed = { id: pick.id, map: mid, x: at.x, z: at.z, planted: false, n: 0 };
    this.emit('trove', { what: 'coming', spec: C.spec, id: pick.id, name: pick.name, rarity: pick.rarity, kind: 'grow', x: at.x, z: at.z });
    this.shopSync(p);
  },
  troveGrowNeed(sd) { const I = troveItem('grovekeeper', sd.id); return WAYS.grow.kills[I ? I.rarity : 0]; },
  troveGrowTick(C, p) {
    const sd = C.st.seed, W = WAYS.grow;
    if (!this.map || sd.map !== this.map.id || p.dead) return;
    if (dHypot(p.x - sd.x, p.z - sd.z) > W.plant) return;
    if (!sd.planted) { sd.planted = true; sd.n = 0; this.emit('trove', { what: 'step', kind: 'grow', planted: true, n: 0, need: this.troveGrowNeed(sd), x: sd.x, z: sd.z }); this.shopSync(p); return; }
    if (sd.n < this.troveGrowNeed(sd)) return;
    // picked: sometimes it blooms one rarer than its seed (one not yet found, that can be met here)
    let I = troveItem(C.spec, sd.id);
    const tier = this.heroReach ? this.heroReach() : 1;
    if (this.rng() < W.up) { const up = C.T.items.find((J) => J.rarity === I.rarity + 1 && !C.st.got[J.id] && (J.tier || 1) <= tier); if (up) I = up; }
    C.st.seed = null;
    this.troveWin(sd.x, sd.z, I.id);
  },

  // ---- the Corsair's map: pieces from kills, an X on a map, a dig and a roll of the dice ----------------------------
  troveMapKill(e, C, r) {
    const W = WAYS.map, p = this.player;
    if (C.st.x) return;
    const T = this.troveTracked(p), chance = W.chance[T && T.maps.includes(this.map.id) ? 1 : 0];
    if (r >= chance) return;
    C.st.pieces = Math.min(W.pieces, (C.st.pieces || 0) + 1);
    this.emit('trove', { what: 'piece', spec: C.spec, n: C.st.pieces, need: W.pieces, x: e.x, z: e.z });
    if (C.st.pieces >= W.pieces) {
      // the map: the X lies on this map, unless the coin she tracks is pinned and lives elsewhere (then on its own map)
      const pinned = C.st.track ? troveItem(C.spec, C.st.track) : null;
      const mid = pinned && !pinned.maps.includes(this.map.id) ? pinned.maps[0] : this.map.id;
      const R = Math.max(10, ((mid === this.map.id ? this.radius : 30) || 30) - 8), a = this.rng() * 2 * Math.PI, d = R * (0.35 + 0.5 * this.rng());
      C.st.pieces = 0;
      C.st.x = { map: mid, x: Math.round(dCos(a) * d * 10) / 10, z: Math.round(dSin(a) * d * 10) / 10, id: T && C.st.sign >= 1 ? T.id : null };
      this.emit('trove', { what: 'xmap', spec: C.spec, map: mid, x: C.st.x.x, z: C.st.x.z });
    }
    this.shopSync(p);
  },
  troveDigTick(C, p, dt) {
    const X = C.st.x, W = WAYS.map;
    if (!this.map || X.map !== this.map.id || p.dead) { p.troveDigT = 0; return; }
    if (dHypot(p.x - X.x, p.z - X.z) > W.near || p.moving) { p.troveDigT = 0; return; }
    p.troveDigT = (p.troveDigT || 0) + dt;
    if (p.troveDigT < W.dig) return;
    p.troveDigT = 0;
    // the dice: two of them; the sum decides the rarity, doubles one higher (the Immortal only on World Tier III+)
    const tier = this.heroReach ? this.heroReach() : 1, d1 = 1 + Math.floor(this.rng() * 6), d2 = 1 + Math.floor(this.rng() * 6), sum = d1 + d2;
    let rar = sum >= 12 ? 3 : sum >= 10 ? 2 : sum >= 7 ? 1 : 0;
    if (d1 === d2) rar = Math.min(tier >= 3 ? 4 : 3, rar + 1);
    let I = X.id ? troveItem(C.spec, X.id) : null;
    if (!I) {
      const pool = C.T.items.filter((J) => J.rarity === rar && (J.tier || 1) <= tier);
      const fresh = pool.filter((J) => !C.st.got[J.id]);
      const from = fresh.length ? fresh : pool;
      I = from[Math.floor(this.rng() * from.length) % from.length] || C.T.items[0];
    }
    C.st.x = null;
    this.emit('trove', { what: 'dice', spec: C.spec, d1, d2, rarity: I.rarity, x: X.x, z: X.z });
    this.troveWin(X.x, X.z, I.id);
  },
};
