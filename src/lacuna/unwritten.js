// (1.5.2) Unwritten contracts: after the first one (a tale), Thessaly has one a day. The Unbound have cut their mark
// into something somewhere in the land; whatever lives round it is restless. Settle them, break the mark, and the
// Ninth Hand pays in kind. One a day (the page's clock), the same for everyone on a given day.
export const MARKS = [
  { id: 'hollow', name: 'The Hollow Oak', where: 'deep in the Wakewood (far west)', at: { x: -232, z: -78 }, type: 'wolf', n: 4, carved: 'an oak split by lightning' },
  { id: 'deepwood', name: 'The Deepwood Stone', where: 'the Wakewood\'s far south-west', at: { x: -220, z: -150 }, type: 'wolf', n: 4, carved: 'a mossy standing stone' },
  { id: 'eastfield', name: 'The Boundary Post', where: 'the far east fields', at: { x: 222, z: 214 }, type: 'hog', n: 4, carved: 'an old boundary post' },
  { id: 'pasture', name: 'The Drovers\' Stone', where: 'the south pastures', at: { x: 96, z: 224 }, type: 'hog', n: 4, carved: 'the stone drovers count their herds by' },
  { id: 'ridge', name: 'The Eastern Cairn', where: 'the eastern stones (far north-east)', at: { x: 190, z: -230 }, type: 'golem', n: 2, carved: 'a cairn like the shepherds\' one' },
];
/** Today's mark (the same for everyone today). */
export function markOfDay(day = Math.floor(Date.now() / 86400000)) { return MARKS[day % MARKS.length]; }
/** What Thessaly says, handing it over (one of a few, by the day). */
export function offerLines(m, day) {
  const opens = [
    `Another mark. ${m.name}, ${m.where}. Cut into ${m.carved}.`,
    `They've been busy. ${m.name}, ${m.where}: ${m.carved}, and a ring cut into it.`,
    `${m.name}. ${m.where[0].toUpperCase() + m.where.slice(1)}. You know what to look for by now.`,
  ];
  const closes = ['Settle what it\'s stirred up, then break it.', 'Quietly, if you can. It doesn\'t exist, remember.', 'The beasts round it will be restless. They always are.'];
  return [['thessaly', opens[day % opens.length]], ['thessaly', closes[(day >> 1) % closes.length]]];
}
export const DONE_LINES = [['thessaly', 'That\'s today\'s. Come back tomorrow. Or don\'t: I\'ll find you.'], ['thessaly', 'Nothing more today. Go and be ordinary for an evening.'], ['thessaly', 'Tomorrow, perhaps. The Unbound are patient. So are we.']];
/** Experience for a contract: a little more than a bounty. */
export const unwrittenXp = (level) => Math.round(90 + 30 * Math.pow(Math.max(0, level - 1), 1.3));
