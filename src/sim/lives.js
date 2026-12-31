// (2.94.0) The lives before yours. A subclass is somebody who lived once, long ago, and wanted something with their whole heart; one of them stayed in the hero. They come back in dreams, a part at a time.
// Ko Ko, 28 December 2026: "each subclass should be deeper than how they gain their powers"; 29 December: "keep working on ... adding the story content". What a dream says and does is in src/lives/, a file each,
// put there when it is released (AGENTS.md rule 7). This is the little the game itself knows: which there are, who may dream them, and that each has been dreamed.
// A dream is played in a world of its own (src/ui/dream.js), as the lessons are: nothing in it touches the hero but this one mark and what it pays, once. Take a line out of LIVES and its dream is gone; the mark in the save harms nothing.
import { expToNext } from './defs.js';
export const LIVES = {
  berserker: [{ id: 'berserker1', title: 'The Kingbreaker', name: 'A Good Day', level: 30, mins: 6, line: 'A city built in the bones of a giant, where everything is settled in the ring. You are very good at settling things.' }],
  bulwark: [{ id: 'bulwark1', title: "The Wall at World's End", name: "What's Your Name?", level: 30, mins: 6, line: 'Three old knights and a very old gate. One of them keeps asking your name, and you keep telling him.' }],
  samurai: [{ id: 'samurai1', title: 'The Edge of Heaven', name: "There's a Crab in Your Bed", level: 30, mins: 6, line: 'Forty pearl divers brought you up. You can make every one of them laugh, and one of them wants to know what you do afterwards.' }],
  sharpshooter: [{ id: 'sharpshooter1', title: 'The Starpiercer', name: 'How to Miss', level: 30, mins: 6, line: "You've never missed anything in your life. Then a boy of ten asks you to show him how it's done." }],
  assassin: [{ id: 'assassin1', title: 'The Last Witness', name: 'Eat Something', level: 30, mins: 6, line: "Forty children in a warm house, and you're the oldest. It's your birthday, and today you're old enough to be told who pays for it." }],
  shadowdancer: [{ id: 'shadowdancer1', title: 'The Midnight Crown', name: 'Where Are Her Shoes?', level: 30, mins: 6, line: "The best dancer in the most beautiful city in the world, on the night of the ball. You know exactly where her shoes are." },
    { id: 'shadowdancer2', title: 'The Midnight Crown', name: 'Left Foot, Then It Turns', level: 60, mins: 8, line: "It's still midnight. It's been midnight for years, and you're the only one who has noticed." }],
  corsair: [{ id: 'corsair1', title: 'Admiral of the Dead', name: 'Trust Me', level: 30, mins: 6, line: 'You won your ship in a game of dice, and there are sixty people on it. You always get away with it.' }],
  windrunner: [{ id: 'windrunner1', title: 'The Endless Gale', name: "You're Late", level: 30, mins: 6, line: 'The fastest runner the ridge has ever had. Three letters, three doors, and until the bell. There is a dog.' }],
  grovekeeper: [{ id: 'grovekeeper1', title: 'The Worldroot', name: 'Something Under the Ash Tree', level: 30, mins: 6, line: "You aren't a person. You're what a wood does when it wants to look at something. There's a noise under the ash tree." }],
  pyromancer: [{ id: 'pyromancer1', title: 'The Undying Sun', name: 'Two Logs', level: 30, mins: 6, line: 'One fire for a whole valley, and from tonight you are the one who counts how much of it everybody gets.' }],
  frostbinder: [{ id: 'frostbinder1', title: 'The Pale Surgeon', name: 'Just Until I Find It', level: 30, mins: 6, line: "You are the best doctor in the north, and there's a fever in the fort that isn't in any of your books." }],
  leymage: [{ id: 'leymage1', title: 'The Oracle of Ruin', name: 'Ask Me Anything', level: 30, mins: 6, line: 'You know the answer to everything anybody has ever asked you. Then the boy who sweeps the steps has a question.' }],
  whalesinger: [{ id: 'whalesinger1', title: "The Leviathan's Voice", name: 'Twelve Went Out', level: 30, mins: 6, line: 'You sing the boats home in the fog, from as far away from the water as you can get. Tonight you count them back in.' }],
  soulstitcher: [{ id: 'soulstitcher1', title: 'The Heart of Death', name: 'An Hour Early', level: 30, mins: 6, line: "You've got two visits tonight. You always go early, because people have things that want mending, and some of them have soup." }],
  dawnwing: [{ id: 'dawnwing1', title: 'The Angel of War', name: 'Ten Minutes', level: 30, mins: 6, line: "Forty winged guards, and nothing has attacked since the goat. All you've got to do today is stand at a gate." }],
};
export const LIFE_PAY = { exp: 0.5, gold: 200, tickets: 3 }; // a share of a level, gold for each level, tickets
export const allLives = () => Object.entries(LIVES).flatMap(([spec, L]) => L.map((o, part) => ({ ...o, spec, part: part + 1 })));
/** The save's marks, cleaned: only the dreams there are. (An unknown one is left as it is: a part taken out for a while is not forgotten.) */
export function cleanLives(raw) { const out = {}; if (raw && typeof raw === 'object') for (const k of Object.keys(raw)) if (/^[a-z]{3,14}\d$/.test(k) && raw[k]) out[k] = 1; return out; }
export const lifeOf = (p) => LIVES[(p && (p.spec || p.path)) || ''] || [];
/** The next dream this hero has: { life, open, why } or null. */
export function lifeNext(p) { const L = lifeOf(p); for (let i = 0; i < L.length; i++) if (!(p.dreams && p.dreams[L[i].id])) return { life: { ...L[i], part: i + 1 }, open: p.level >= L[i].level, why: p.level >= L[i].level ? '' : `From level ${L[i].level}` }; return null; }
export const livesMethods = {
  /** (the command `lifeDone`) dreamed to the end: marked, and paid once. */
  lifeDone(id) {
    const p = this.player, L = lifeOf(p), i = L.findIndex((o) => o.id === id); if (i < 0 || p.dead || p.level < L[i].level || (p.dreams && p.dreams[id]) || L.slice(0, i).some((o) => !(p.dreams && p.dreams[o.id]))) return false;
    p.dreams = { ...(p.dreams || {}), [id]: 1 }; const exp = Math.round(expToNext(p.level) * LIFE_PAY.exp), gold = LIFE_PAY.gold * p.level;
    if (exp > 0 && this.gainExp) this.gainExp(exp); p.gold = (p.gold || 0) + gold; this.emit('lifeTold', { id, exp, gold }); return true;
  },
};
