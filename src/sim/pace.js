// (2.112.0) A new job's skills are learnt one at a time, in the order you like. Ko Ko, 31 December 2026: "look at how maple does things ... after job advancing, they usually have limited skill points to choose what skills to learn, and
// players get to try them out 1 by 1 as they learn each new skill". The First Job gave four keys in one second and the 2nd Job nine, because their points were enough for a level in each on the spot. Now a job brings one new skill to choose,
// and another every few levels, until its page is open. The points themselves are as they were: what is not a new key (a level in one you have, a passive) takes them as ever, and what a hero had learnt already stays learnt.
export const NEW_SKILL = { j1: { from: 10, every: 3 }, j2: { from: 30, every: 2 }, j3: { from: 60, every: 3 }, j4: { from: 100, every: 3 } };
/** Is this entry a new key (something to press), as the rule counts them? What comes free with its job is not one. */
export const isNewSkill = (t) => t.kind === 'active' && !t.free && !t.gate && !!NEW_SKILL[t.tab];
/** How many of a job's new skills a hero of this level may have. */
export const newSkillsAt = (tab, level) => { const N = NEW_SKILL[tab]; return !N ? Infinity : level < N.from ? 0 : 1 + Math.floor((level - N.from) / N.every); };
/** What Auto Assign takes first: the main attack of the path, then what is most its own. */
const ORDER = { j1: ['x', 'r', 'w', 'c'], j2: ['q', 'b1', 'z', 'w', 'r', 'b2', 'x', 'c', 'e'], j3: ['q', 'b3', 'en1'], j4: ['q', 'en2'] };
export const newSkillOrder = (t) => { const i = (ORDER[t.tab] || []).indexOf(t.slot); return i < 0 ? 99 : i; };
export const paceMethods = {
  /** A job's new skills: { have, may, all, left, next } (`next`: the level the next choice comes at, 0 when every one is open). */
  newSkills(tab) {
    const L = (this.tree() || []).filter((t) => t.tab === tab && isNewSkill(t)), have = L.filter((t) => this.treeLevel(t) > 0).length, lv = this.player.level;
    const may = this.practice || this.mode !== 'explore' || globalThis.__allNew /* (tools/newskillfit.py: as it was) */ ? L.length : Math.min(L.length, newSkillsAt(tab, lv)), N = NEW_SKILL[tab];
    const left = Math.max(0, may - have); return { have, may, all: L.length, left, next: N && Math.max(have, may) < L.length ? N.from + N.every * Math.max(have, may) : 0 };
  },
  /** NEW_FIT for the hero as they are now: a job whose page is still opening. */
  newSkillFit() {
    if (globalThis.__allNew || !this.player || this.practice || this.mode !== 'explore') return 1; const who = this.player.spec && NEW_FIT[this.player.spec] ? this.player.spec : this.cls; let k = 1;
    for (const tab of Object.keys(NEW_SKILL)) { if (tab === 'j1' && who !== this.cls) continue; if (!NEW_FIT[who] || !NEW_FIT[who][tab] || !this.tabOpen(tab)) continue; const N = this.newSkills(tab); if (N.have) k *= newFit(who, tab, N.have, N.all); } return k;
  },
  /** New skills waiting to be chosen now, in every job that is open (with a point to learn one with). */
  newSkillsWaiting() { if (!this.tree() || !this.player || this.practice || this.mode !== 'explore') return 0; let n = 0; for (const tab of Object.keys(NEW_SKILL)) if (this.tabOpen(tab)) n += Math.min(this.newSkills(tab).left, this.tabPoints(tab)); return n; },
};
/**
 * What a hero's skills are worth while a job's page is still opening, by how many of its new skills are learnt (every one: 1, always). Without it a path's damage in the first levels of its job hung on
 * what its first skill happened to be, and five of them were weaker the day after their 2nd Job than the day before. Fitted (tools/newskillfit.py) so that each new skill is a step up, from about two fifths of what
 * the page is worth when it is full to all of it.
 */
export const NEW_FIT = {
  warrior: {"j1": [1.056, 1.079, 1.01]},
  archer: {"j1": [1.044, 1.079, 0.98]},
  rogue: {"j1": [1.011, 1.032, 0.961]},
  mage: {"j1": [1.011, 0.96, 0.907]},
  mender: {"j1": [1.133, 1.129, 0.883]},
  berserker: {"j2": [0.875, 0.943, 0.908, 0.826, 0.944], "j3": [0.989, 0.96], "j4": [1.212]},
  bulwark: {"j2": [1.68, 1.6, 1.317, 1.605, 1.0, 1.068, 1.0], "j3": [1.057, 0.95], "j4": [1.169]},
  sharpshooter: {"j2": [2.211, 1.581, 1.333, 1.327, 0.987, 1.087], "j3": [0.886, 0.99], "j4": [1.293]},
  windrunner: {"j2": [1.024, 1.116, 0.9, 1.13, 1.131, 1.2, 0.957], "j3": [0.979, 0.96], "j4": [1.228]},
  assassin: {"j2": [1.235, 1.2, 0.947, 0.836, 0.67, 0.729, 0.838], "j3": [1.107, 1.091], "j4": [1.128]},
  shadowdancer: {"j2": [3.0, 2.0, 1.286, 1.525, 1.211, 1.322, 1.035], "j3": [0.979, 0.932], "j4": [1.565]},
  pyromancer: {"j2": [1.024, 1.068, 0.945, 1.074, 0.707, 0.742, 0.827, 0.826], "j3": [1.022, 0.97], "j4": [1.347]},
  frostbinder: {"j2": [1.615, 1.655, 1.459, 1.07, 1.169, 1.026, 0.838], "j3": [1.163, 0.99], "j4": [1.244]},
  whalesinger: {"j2": [0.913, 1.022, 1.209, 1.611, 0.714, 0.791, 0.757, 0.874], "j3": [0.959, 1.067], "j4": [1.228]},
  soulstitcher: {"j2": [1.167, 1.175, 1.04, 1.208, 1.016, 1.043, 1.012, 0.874], "j3": [1.057, 1.032], "j4": [1.183]},
  dawnwing: {"j2": [1.05, 1.093, 1.182, 1.415, 0.855, 0.923, 0.81, 0.874], "j3": [1.081, 1.011], "j4": [1.244]},
  samurai: {"j2": [2.625, 2.136, 1.368, 1.871, 0.793, 0.889, 0.91, 0.857], "j3": [1.0, 1.032], "j4": [1.212]},
  grovekeeper: {"j2": [2.1, 2.043, 1.405, 1.261, 1.0, 1.043, 0.871, 0.918], "j3": [1.069, 1.067], "j4": [1.155]},
  leymage: {"j2": [1.5, 1.343, 0.897, 0.921, 0.942, 0.973, 0.89, 0.874], "j3": [0.969, 1.0], "j4": [1.141]},
  corsair: {"j2": [3.818, 3.692, 3.176, 3.211, 0.663, 0.788, 0.715], "j3": [1.0, 1.032], "j4": [1.448]},
};
export const newFit = (spec, tab, have, all) => { const F = NEW_FIT[spec] && NEW_FIT[spec][tab]; return !F || have >= all ? 1 : F[Math.max(0, Math.min(F.length - 1, have - 1))] || 1; };
