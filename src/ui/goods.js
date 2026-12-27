// (2.52.0) A picture for everything a hero holds, earns or buys. Ko Ko, 25 Dec 2026: "there needs to be icons for all the items from the shop so players can visualize
// the items and remember them", and "ideally we should have more icons in the game to improve QoL for players". One picture a thing, the same wherever it is met: a shop,
// the bag, a quest's reward, the line in the corner. Made by tools/art/items/icons.py, in assets/icons/items.
export const GOODS = new Set(('apScroll appearanceVoucher bagToken book cache coin cube draught dust elixir ember1 ember2 ember3 ember4 ember5 ember6 essence essence3 eternalFragment exp expVoucher faith '
  + 'fish fragment gearBox gem glass gold goldPurse hammer herb hp1 hp2 hp3 hp4 hp5 hp6 hp7 hp8 ingot ingot2 ink jobToken keepSigil keys lantern leaf mp1 mp2 mp3 mp4 mp5 mp6 mp7 mp8 nameToken oil '
  + 'ore10 ore30 ore50 ore70 ore90 ore100 ore120 ore140 ore160 ore180 plank prism prismCube quickglass sand scarf scrap seal sealedPrism sigil skein skillShard spScroll starfire starseal sticker tearglass thread '
  + 'nightglass aeon cocoa gift glowblade ribbon snowpal starlit tearplate ticket tickets token ward wishglass wishing wishstone').split(' '));

// what a line of words is about, most particular first
const WORDS = [
  [/exp(edition)? voucher/i, 'expVoucher'], [/eternal fragment/i, 'eternalFragment'], [/immortal fragment/i, 'fragment'], [/sealed prism/i, 'sealedPrism'], [/dull prism/i, 'prism'], [/gilded prism/i, 'starlit'], [/aeon/i, 'aeon'], [/prism/i, 'prismCube'],
  [/tearwoven/i, 'tearplate'], [/snowpal/i, 'snowpal'], [/gift sticker/i, 'gift'], [/cocoa/i, 'cocoa'], [/weapon glow/i, 'glowblade'], [/\btitle\b/i, 'ribbon'],
  [/wishglass/i, 'wishglass'], [/unwishing glass/i, 'glass'], [/tearglass/i, 'tearglass'], [/unbound cache|\bcache\b/i, 'cache'], [/starglass|star-glass/i, 'tickets'], [/skill shard/i, 'skillShard'],
  [/quick glass/i, 'quickglass'], [/recasting sand|\bsand\b/i, 'sand'], [/starfire/i, 'starfire'], [/starseal/i, 'starseal'], [/anvil ward/i, 'ward'], [/lucky star|remnant sigil/i, 'sigil'], [/moonleaf/i, 'leaf'], [/hearth iron/i, 'ingot'], [/night-glass/i, 'nightglass'], [/boss coin/i, 'coin'], [/job change token/i, 'jobToken'], [/wish token/i, 'ticket'],
  [/name change/i, 'nameToken'], [/bag expansion/i, 'bagToken'], [/(ap|stat) reset/i, 'apScroll'], [/wishdust/i, 'dust'], [/warden key/i, 'keys'], [/\bskeins?\b/i, 'skein'], [/\bthread\b/i, 'thread'], [/echo essence|eternity essence/i, 'essence'],
  [/wishbloom/i, 'herb'], [/frostlight lantern|\blanterns?\b/i, 'lantern'], [/scrap/i, 'scrap'], [/purse of gold/i, 'goldPurse'], [/\bgold\b/i, 'gold'], [/\bexp\b/i, 'exp'], [/wishstone/i, 'wishstone'], [/\bfaith\b/i, 'faith'], [/\bseals\b/i, 'seal'],
  [/sticker/i, 'sticker'], [/voucher/i, 'appearanceVoucher'], [/\b(gear|weapon|helm|armor|boots|ring)\b/i, 'gearBox'],
];
/** The picture for a thing's id, or for a line that names it ('' when nothing fits). */
export function goodOf(id, words = '') {
  if (id === 'iron') return 'ingot'; // (Hearth Iron)
  if (GOODS.has(id)) return id;
  for (const t of [id, words]) if (t) { const w = WORDS.find(([re]) => re.test(String(t))); if (w) return w[1]; }
  return '';
}
/** ...as an image. `cls`: more classes ('big', 'small'). */
export function goodImg(id, cls = '', words = '') {
  const g = goodOf(id, words);
  return g ? `<img class="good${cls ? ' ' + cls : ''}" src="icons/items/${g}.webp" alt="" aria-hidden="true" draggable="false" loading="lazy" decoding="async">` : '';
}
