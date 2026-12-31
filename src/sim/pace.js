// (2.111.1) One key at a time: a slower opening of a hero's skills, for Ko Ko to try before anybody has it. Ko Ko, 31 December 2026: "i like the follow up skills but i am worried early game has too much clutter for players to truely enjoy
// and get into the game". As the game is, the First Job gives four keys in one second (a new, Burning hero is there in three and a half minutes), and the 2nd Job two more, four keys changed, Q strings, a pair and three keys that light up, all in
// one minute more. Here each comes alone, with levels between. Only a Test Realm hero has it (`realm.paced`, ?try=onekey); nobody's points or skills change, and what is learnt stays learnt.
export const PACE = {
  learn: { j1: { x: 10, r: 13, w: 16, c: 22 }, j2: { b1: 33, b2: 38 } }, // the level a key's skill may first be learnt at
  pairs: 36, // one skill marks, another does more to what is marked
  combo: 42, // keys that light up after another skill, and come out as something else
};
/** The level at which tree entry `t` may be learnt in a paced world (0: as ever). */
export const learnAt = (t) => (t.kind === 'active' && PACE.learn[t.tab] && PACE.learn[t.tab][t.slot]) || 0;
export const paceMethods = {
  paced() { return !!(this.realm && this.realm.paced); },
};
