// (2.111.0) A calmer start. Ko Ko, 31 December 2026: "i am worried early game has too much clutter for players to truely enjoy and get into the game". Measured with a new hero that day: nine buttons, three pop-ups, a dozen names and
// two boxes of advice stood on the screen before the first step was taken. So a thing comes on the screen when it is of use, one at a time, and says so once. Nothing is locked: every key works from the start, and the levels are the
// account's highest hero's, so a player who knows the game sees all of it on a new hero too.
export const CALM = {
  bar: { // the buttons under the hero, and what is said when each comes
    'btn-talents': [2, null], // the first stat points
    'btn-help': [10, null], // (More itself comes with the first of what is in it)
    'btn-emotes': [13, 'New: emotes and stickers (Shift+X, or under More).'],
    'btn-casebook': [16, 'New: Ex Voto (B), a page for every kind of enemy you have met.'],
    'btn-festival': [19, null],
    'btn-cashshop': [22, null],
    'btn-bosses': [25, 'New: Bosses (K), every boss you can fight, and the way to each.'],
    'btn-ranks': [28, null],
    'btn-auction': [30, 'New: the Auction House, to buy and sell with other players (under More).'],
  },
  names: 10, // below it, people in a town with nothing for you show their names only when you are near
  near: 5,
  blade: 8, // and for the Sleeping Blade, which wakes at 10
  signs: 5, // below it, the same for glimmers
  second: 30, // (2.111.2) below it: one counter while you fight (the kills that call an orb), not two; the next job, and not the Guide's row as well; and the story's next quest only when it is `soon` levels off
  soon: 4,
  advice: 6, // the tracker's two rows of advice: the next job, and the Guide
  power: 10, // the Power number: it says nothing until there is something to compare it with
  voucher: 8, // the note about changing your look
  chest: 2, // the note about the Ember Road's first chest
};
/** Is this name shown to a player this far along? `d2`: the hero's distance from it, squared; `mark`: they have a quest for you. */
export const nameShown = (top, kind, mark, d2) => mark || top >= (kind === 'sign' ? CALM.signs : kind === 'blade' ? CALM.blade : CALM.names) || d2 < CALM.near * CALM.near;
