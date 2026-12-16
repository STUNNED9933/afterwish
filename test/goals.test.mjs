// (1.74.25) Goals (ui/goals.js): every chase counted from the save, and one clear next goal from level 100 (P5).
import './helpers/legacy-skills.mjs'; // (skills rework) the old way of opening skills, for checks written before the tree
import { World } from '../src/sim/world.js';
import { goalsFor, nextGoal, LADDER, GOAL_GROUPS } from '../src/ui/goals.js';
import { MAX_TIER, NIGHTMARE_TIER } from '../src/sim/endgame.js';
import { JOB_LEVEL } from '../src/sim/jobs.js';
import { STICKERS } from '../src/sim/emotes.js';
import { FISHES } from '../src/sim/fishing.js';
import { TROVES } from '../src/sim/troves.js';
import { HUNT, huntWeek, huntsFor } from '../src/sim/breach.js';
import { CONFIG } from '../src/config.js';
CONFIG.NIGHTMARE_ON = true; // (2.5.0) the Nightmare goals' own logic, kept behind the switch; switched off at the end
let pass = 0, fail = 0;
const ok = (c, name, extra = '') => { if (c) pass++; else { fail++; console.log('FAIL ' + name + (extra ? '  ' + extra : '')); } };
const hero = (save, cls = 'warrior') => new World({ seed: 3, mode: 'explore', cls, save: { cls, ...save } });
const G = (w, id) => goalsFor(w).find((g) => g.id === id);

{ // a fresh hero: the story leads; the goals are listed, counted from nothing
  const w = hero({ level: 12 });
  const all = goalsFor(w);
  ok(all.length >= 10 && all.every((g) => GOAL_GROUPS.some((x) => x.id === g.group) && g.need > 0 && typeof g.next === 'string' && g.next.length > 3), 'every goal has a group, a count and a next step', all.length);
  ok(new Set(all.map((g) => g.id)).size === all.length, 'each goal once');
  ok(LADDER.every((id) => id === 'trove' || (id === 'enlight' && !CONFIG.ENLIGHTEN_ON) || all.some((g) => g.id === id)), 'everything the ladder names is a goal (2.5.2: but Enlightenment, switched off)');
  ok(nextGoal(w) === null, 'below level 100, unpinned: no goal on the tracker (the main story is the next goal)');
  ok(G(w, 'book').have === 0 && /level 30/.test(G(w, 'book').next), "the skill book's next page says its level", G(w, 'book').next);
  ok(G(w, 'job').open === false && !G(w, 'trove'), 'no subclass yet: Job Advancement is closed and there is no subclass collection');
  const pinned = nextGoal(w, 'book');
  ok(pinned && pinned.id === 'book', 'a pinned goal shows at any level');
}

{ // level 100, a subclass, World Tier II: Job Advancement first
  const w = hero({ level: 100, spec: 'bulwark', tierMax: 2, wish: 400 });
  const g = nextGoal(w);
  ok(g && g.id === 'job' && g.have === w.player.level && g.need === JOB_LEVEL && /5th Job/.test(g.next) && !/trial/.test(g.next), 'at 100: Job Advancement first, on the way to the 5th Job (2.5.0: no trial)', g && g.id);
  ok(G(w, 'book').done, 'all three skill book pages by level 100');
  ok(G(w, 'trove') && G(w, 'trove').need === TROVES.bulwark.items.length, "the subclass's own collection is counted");
  ok(G(w, 'hunts').open === false && G(w, 'nmBosses').open === false, 'the Nightmare goals wait for Nightmare');
}

{ // advanced, tier V reached, Nightmare not yet: Nightmare is next; then this week's hunts
  const w = hero({ level: 100, spec: 'bulwark', tierMax: MAX_TIER, job: { bulwark: 1 } });
  ok(nextGoal(w).id === 'nightmare', 'tier V: opening Nightmare is next', nextGoal(w).id);
  const w2 = hero({ level: 100, spec: 'bulwark', tierMax: NIGHTMARE_TIER, job: { bulwark: 1 } });
  const wk = huntWeek(Date.now()), two = huntsFor(wk).slice(0, 2);
  w2.player.hunts = { week: wk, done: two, total: 2 };
  const h = nextGoal(w2);
  ok(h.id === 'hunts' && h.have === 2 && h.need === HUNT.n && !two.some((t) => h.next.includes(t)), "Nightmare open: this week's hunts, the ones left named", h.next);
  w2.player.hunts = { week: wk - 1, done: huntsFor(wk), total: 3 };
  ok(G(w2, 'hunts').have === 0, "last week's hunts don't count this week");
  w2.player.hunts = { week: wk, done: huntsFor(wk), total: 3 };
  const nb = STICKERS.filter((S) => S.boss);
  w2.player.nightmareKills = { [nb[0].boss]: 2 };
  const n = nextGoal(w2);
  ok(n.id === 'nmBosses' && n.have === 1 && n.need === nb.length, 'hunts done: the Nightmare bosses, one beaten', n.id);
}

{ // the Breach: the next Warlord; the fishing journal; a pin that's done falls back to the ladder
  const w = hero({ level: 100, spec: 'samurai', tierMax: 3 });
  w.player.breach = { best: 23 };
  const b = G(w, 'breach');
  ok(b.have === 3 && b.need === 10 && /level 30/.test(b.next) && !b.done, 'Breach best 23: the Warlord at 30, three levels along', b.next);
  w.player.fish = { caught: { [FISHES[0].id]: [1, 10], [FISHES[1].id]: [2, 12] }, casts: 9 };
  ok(G(w, 'fish').have === 2 && G(w, 'fish').need === FISHES.length, 'the fishing journal counts kinds caught');
  ok(nextGoal(w, 'book').id === 'job', 'a pinned goal that is done gives way to the ladder');
}

{ // the Sharpshooter's collection is the Roost
  const w = hero({ level: 100, spec: 'sharpshooter', tierMax: 2 }, 'archer');
  const t = G(w, 'trove');
  ok(t && t.name === 'The Roost' && t.have >= 0 && t.need > 1, "the Sharpshooter's collection goal is the Roost", t && t.name);
}

{ // reading never changes the save
  const w = hero({ level: 100, spec: 'bulwark', tierMax: NIGHTMARE_TIER });
  const before = JSON.stringify(w.toSave());
  goalsFor(w); nextGoal(w, 'trove');
  ok(JSON.stringify(w.toSave()) === before, 'the goals only read');
}

{ // (2.5.0) Nightmare off (as shipped): none of its goals, whatever the save remembers
  CONFIG.NIGHTMARE_ON = false;
  const w = hero({ level: 100, spec: 'bulwark', tierMax: NIGHTMARE_TIER, job: { bulwark: 1 }, nmRanks: [1, 2] });
  const ids = goalsFor(w).map((g) => g.id);
  ok(!['nightmare', 'hunts', 'nmBosses', 'techniques'].some((id) => ids.includes(id)), 'Nightmare off: no Nightmare goals, hunts, bosses or Techniques', ids.join());
  ok(w.player.tierMax === MAX_TIER && w.toSave().tierMax === NIGHTMARE_TIER, '...World Tier VI shut, but the save still remembers it');
  ok(G(w, 'stickers').need === STICKERS.filter((S) => !S.free && !S.festival && !S.boss).length, "...and the boss stickers only Nightmare gave aren't counted");
}

console.log(`goals: ${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
