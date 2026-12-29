// The Worldroot, part one: Something Under the Ash Tree. The Grovekeeper's life before this one, on the day that she was needed. (What a dream is: src/sim/lives.js. How it is played: src/ui/dream.js.)
const ASH = [0, -7.5], BABY = [1.7, -5.4];
export const PLACE = { map: 'oldgrowth', name: 'The Wood', keep: ['tree', 'rock'], clear: 12.5, start: [-3, 5], foes: ['wolf'],
  trees: [[...ASH, 2.5], [-9.6, -6.4, 1.3], [-11.2, 1.8, 1.15], [9.8, -9.4, 1.25], [11.6, -1.2, 1.1], [-6, -13.6, 1.35], [6.6, -14.6, 1.2], [-13, 9.6, 1.2], [13.4, 8.2, 1.1]],
  crowd: [],
  dress: { baby: BABY, props: [['standingstone', -7.6, 6.6, { h: 2.1 }], ['beehive', 9.4, 3.4, { h: 1.5 }], ['glint', 0.4, 10.6, { h: 0.9 }]] } };
export const PEOPLE = {
  lv_wolf: { name: 'The old wolf', role: '', look: { robe: 0x8a8a90, trim: 0xb0b0b0, hair: 0x9a9a9a, scale: 1 }, body: { model: 'e_wolf', height: 1.35, vary: 0x6a5a48, varyK: 0.5 }, at: [34, 30] },
};
export const BODIES = {};
export const TITLE = { small: 'The Worldroot', big: 'Something Under the Ash Tree' };
export const END = 'The Worldroot, part one';
const near = { view: 'close', spot: BABY }, both = { view: 'two', spot: BABY }, wide = { view: null };

/** What happens, in order. `d`: the director's hands (ui/dream.js). */
export function* story(d) {
  d.show('baby', false);
  yield d.dark(['You fall asleep in Haven.', "You wake up in a wood, and you aren't a person. You're what the wood does when it wants to look at something."]);
  yield d.say([
    ['', 'You can be anywhere that there are roots. You have had these hands since this morning, because the wood wanted to pick something up and find out how heavy it was.', wide],
    ['', "There are four thousand and eleven trees here, and you're on good terms with most of them.", wide],
  ]);
  const hello = [[-9.6, -6.4, "Good morning. Still thinking about it? There's no hurry."], [-7.6, 6.6, "Good morning. No? That's all right."], [9.4, 3.4, "Good morning, all of you. One, two, three, four... oh, hello, you're new."]].map(([x, z, t]) => ({ x, z, t, at: -1 }));
  yield d.goal('Say good morning', { hint: "It's polite, and you have all day", spots: () => hello.filter((o) => o.at < 0).map((o) => [o.x, o.z]), count: () => [hello.filter((o) => o.at >= 0).length, 3], until: (dt) => {
    for (const o of hello) { if (o.at < 0) { if (d.near(o.x, o.z, 3) && !hello.some((k) => k.at >= 0 && k.at < 1.8)) { o.at = 0; d.me(o.t); } } else o.at += dt; } return hello.every((o) => o.at > 3.4);
  } });
  d.show('baby', true);
  yield d.say([['', "Something is making a noise under the ash tree. It isn't a bird and it isn't a fox, and it's very, very cross.", wide]]);
  yield d.goal('Go and see what it is', { hint: 'Under the big ash', at: BABY, until: () => d.near(...BABY, 2.6) });
  yield d.say([
    ['', "It's pink, and it's in a basket with a blanket tucked in all round it. Somebody put it down very carefully and went away, and they were crying as they went. The path remembers that.", near],
    ['', 'You ask it what it wants, and it shouts at you.', both],
  ]);
  const bring = [[-9.8, 2.6, 'An acorn. The best one there is.', "It didn't want the acorn. It's louder now."], [0.4, 10.6, 'A frog. Everybody likes frogs.', 'It looked at the frog. The frog looked at it. And then it remembered that it was cross.'], [9.4, 3.4, 'A bit of honey, on a leaf. They said that I could.', "It's gone quiet! No. No, it hasn't."]].map(([x, z, a, b]) => ({ x, z, a, b })); let i = 0, has = false, rest = 0;
  yield d.goal('Find out what it wants', { hint: 'Bring it things, one at a time', spots: () => (i > 2 ? [] : [has ? BABY : [bring[i].x, bring[i].z]]), count: () => [i, 3], until: (dt) => {
    if (rest > 0) { rest -= dt; return i > 2 && rest <= 0; } const o = bring[i]; if (!has && d.near(o.x, o.z, 2.8)) { has = true; rest = 1.6; d.me(o.a); } else if (has && d.near(...BABY, 2.8)) { has = false; i++; rest = 2.8; d.me(o.b); } return false;
  } });
  yield d.dark(['It gets dark, and after that it gets cold.']);
  d.dusk(); d.place(3.4, -3.4);
  yield d.say([
    ['', "The cold has never bothered you. It has only just come to you that it might bother somebody else. You put some leaves on top of the blanket.", both],
    ['', "You aren't the only one who has heard it. The wolves have had a bad winter.", wide],
  ]);
  const need = 9, live = []; let gone = 0; const R = 8, more = () => { while (live.filter((e) => !e.dead).length < Math.min(4, need - gone)) { const a = 0.25 + d.rnd() * 2.6; live.push(d.foe('wolf', BABY[0] + Math.cos(a) * 12, BABY[1] + Math.sin(a) * 12, { name: 'A hungry wolf', hits: 3 })); } };
  more();
  yield d.goal('Not this one', { hint: 'Keep the wolves away from the blanket', ring: [...BABY, R], count: () => [gone, need], until: () => { for (const e of live) if (e.dead && !e.counted) { e.counted = true; gone++; } if (gone < need) more(); return gone >= need; } });
  d.sweep(); d.place(3.6, -3.6); d.move('lv_wolf', 0.2, -3.2);
  const wolf = { view: 'close', spot: [0.2, -3.2] };
  yield d.say([
    ['', "One of them hasn't run. She's old, and she's sitting down, and it's the blanket that she's looking at and not you.", wolf],
    ['', 'She had four of her own in the spring. You know that, because you know where they are now.', wolf],
  ]);
  d.move('lv_wolf', 1.1, -6.6);
  yield d.say([
    ['', 'She walks past you as if you were a tree, and she lies down round it, and the shouting stops.', both],
    ['', 'Oh, you think. Milk.', near],
    ['', 'You sit against the ash and listen to it breathe until it gets light. You have four thousand and eleven trees to see to, and you have no idea why you are doing this instead.', wide],
  ]);
  yield d.dark(['In the morning it wakes up.']);
  d.dawn(); d.place(2.6, -3.8);
  yield d.say([
    ['', "It looks straight at you, and it laughs.", near],
    ['', 'Nobody has ever looked at you before. It has always been you who does the looking.', both],
    ['', "It has got hold of your finger. You could go, of course. You can be anywhere that there are roots.", near],
    ['', 'You find that you would like to be here.', both],
  ]);
  yield d.dark(['You wake up in Haven.', 'Your hand is still curled up, as if something very small had hold of it.']);
}
