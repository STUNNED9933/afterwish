// (1.5.2) Things to read: signs, plaques and scratches round the land, each a little of what Lacuna is. Found ones
// are kept (the journal lists them); each is worth a little experience the first time. `look`: how it is drawn
// (a signpost, a stone plaque, chalk on the ground). Nothing here says more than the story has: it fills in the
// everyday (who built the well, the Hounds' rules, what the Wakewood is like) and leaves the big questions alone.
export const LORE = [
  { id: 'well', at: { x: 9.1, z: 5.3 }, look: 'plaque', title: 'The well stone',
    text: 'SUNMERE. Raised where the north road meets the east, by the families of the mill and the well. Rest here, traveller. The water is sweet.' },
  { id: 'chalk', at: { x: -4.4, z: -4.4 }, look: 'chalk', title: 'Chalk on the flagstones',
    text: 'A child\'s drawing: four tall figures in a row, one with a sword, one with a bow, one with a stick that has a star on top. A fifth, very small, stands in front. Underneath, in careful letters: THE HOUNDS.' },
  { id: 'guild', at: { x: -7.6, z: -15.6 }, look: 'plaque', title: 'The Guild\'s charter',
    text: 'THE ADVENTURERS\' GUILD OF SUNMERE. Anyone who can hold a blade may register. Rank is given by the Telling Glass, and by nothing else. — By order of the Guildmaster. (Someone has added, in pencil, very small: "nearly nothing else.")' },
  { id: 'hounds', at: { x: 48, z: 17 }, look: 'sign', title: 'A board at the training ground',
    text: 'IRON HOUNDS. 1. Nobody fights alone. 2. Ilse has the last word on wounds. 3. Juni does NOT have the last word on anything. 4. Put the practice swords back. — R. (Under it, in a different hand: "5. Rowan snores.")' },
  { id: 'tavern', at: { x: 14.3, z: 10.4 }, look: 'sign', title: 'The tavern\'s sign',
    text: 'THE SLEEPING HOUND. Mind the step. Mind the cook. Bowls of stew, beds by the night, and no singing after the second bell.' },
  { id: 'wakewood', at: { x: -94, z: 0.1 }, look: 'sign', title: 'A waymarker on the west road',
    text: 'THE WAKEWOOD. Keep to the road: the wolves keep to the deep paths, mostly. If you hear singing in the trees, it is only the wind. Probably.' },
  { id: 'glade', at: { x: -143, z: 30 }, look: 'plaque', title: 'A stone at the glade\'s edge',
    text: 'Someone has piled a few stones here and set a flat one on top, the way shepherds mark a place. Scratched into it, in letters that start big and run out of room: FOUND HERE. ONE BOY. — J.' },
  { id: 'quarry', at: { x: -0.4, z: -109.4 }, look: 'sign', title: 'A milestone on the north road',
    text: 'QUARRY ROAD. The stony ground, two miles. Cairn golems are slow. You are not. Walk on, and do not stop to argue with one.' },
  { id: 'tower', at: { x: 57, z: -199 }, look: 'plaque', title: 'Carving by the old watchtower',
    text: 'The stones at the tower\'s foot are cut with a script nobody in Sunmere can read. Beside it, scratched much later by someone with a knife and not much patience: OLDER THAN ALL OF US.' },
  { id: 'east', at: { x: 112, z: 4.6 }, look: 'sign', title: 'A signpost on the east road',
    text: 'East: Brightwater, and the lake. West: Sunmere, two hours. A note nailed under it, weathered: "Lost: one grey goat, answers to Duchess. Will not come when called. Reward."' },
  { id: 'lake', at: { x: 104, z: 118 }, look: 'sign', title: 'By the water at Brightwater',
    text: 'BRIGHTWATER. Fishing by leave of the Reeve. Thornhogs do not swim; you may. Do not feed the lilies. (The lilies do not need feeding. It is a joke. The Reeve is tired of being asked.)' },
  { id: 'shrine', at: { x: 136, z: 89 }, look: 'plaque', title: 'A shrine on the lake shore',
    text: 'A shrine to no god anyone remembers. People still leave river stones on it, one each, for luck. There are a great many stones.' },
];
export const LORE_XP = 60;
