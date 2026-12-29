// The Last Witness, part one: Eat Something. The Assassin's life before this one, on a birthday. (What a dream is: src/sim/lives.js. How it is played: src/ui/dream.js.)
export const PLACE = { map: 'stiltwater', look: 'mirror', name: 'The House on the Canal', keep: [], houses: [[-15, -8.4], [-4.4, -17.4], [9.6, -15.8], [17.6, -3.8], [-17.8, 5]], clear: 0, start: [-2.8, 5], foes: ['wraith'], trees: [[-11, -14.8, 0.9], [16.8, -11.6, 0.9]],
  crowd: [['v_child', 9.4, 6.4], ['v_child', 10.4, 7.2], ['v_child', -10.8, -6.6], ['v_farmer_f', 3.8, -12.6, 'ual_Idle_Talking_Loop'], ['v_elder_m', 5, -12, 'ual_Idle_Talking_Loop']],
  dress: {
    lines: [[[-15, 5, -6.6], [-4.4, 5.2, -15.4], 0.8, 10], [[-4.4, 5.2, -15.4], [9.6, 5, -13.8], 0.8, 10], [[9.6, 5, -13.8], [16.6, 4.8, -3.8], 0.7, 8]],
    props: [['dock', 14.6, 7.4, { w: 4.6, rot: 0.9 }], ['bench', -2.6, -5.4, { w: 2.6, rot: 0.1 }], ['bench', 1.8, -5.6, { w: 2.6, rot: -0.1 }], ['firepit', -0.4, -8, { h: 1.8 }], ['lantern', -5.8, -5.6, { h: 1.9 }], ['lantern', 5.6, -6, { h: 1.9 }], ['chest', -12.4, -3.6, { h: 0.8, rot: 0.7 }], ['herbstall', 11.6, -2.4, { w: 3, rot: -1.3 }], ['banner', 6.6, -11.4, { h: 4.4, rot: -0.3, tint: 0x3a2f4a, tintBy: 0.85 }]],
  } };
const plain = { robe: 0x3a3a4a, trim: 0xb8b0a0, hair: 0x2a2428, scale: 1 };
export const PEOPLE = {
  lv_quill: { name: 'Miss Quill', role: 'Runs the house', face: 'la_ansel', look: plain, body: { model: 'n_la_ansel', height: 1.84 }, at: [7.6, -8.2] },
  lv_nib: { name: 'Nib', role: 'Eleven, and very quick', look: { ...plain, scale: 0.75 }, body: { model: 'v_child', height: 1.38 }, at: [1, 3.2] },
  lv_posy: { name: 'Posy', role: 'Seven', look: { ...plain, scale: 0.68 }, body: { model: 'v_child', height: 1.18, hue: 0.36, sat: 0.95 }, at: [-6.4, -1.8] },
  lv_wat: { name: 'Big Wat', role: 'Nine, and always hungry', look: { ...plain, scale: 0.74 }, body: { model: 'v_child', height: 1.34, hue: -0.24, sat: 0.8 }, at: [5.4, -2.2] },
  lv_minnow: { name: 'Minnow', role: 'Sings. Badly', look: { ...plain, scale: 0.7 }, body: { model: 'v_child', height: 1.24, hue: 0.18, sat: 0.8 }, at: [-1.4, -7] },
};
export const BODIES = {};
export const TITLE = { small: 'The Last Witness', big: 'Eat Something' };
export const END = 'The Last Witness, part one';

/** What happens, in order. `d`: the director's hands (ui/dream.js). */
export function* story(d) {
  yield d.dark(['You fall asleep in Haven.', "You wake up before anybody else, because somebody has to do the porridge."]);
  yield d.say([
    ['', "There are forty children in this house, and none of them has got anybody else. You were the first. It's warm here and there's always enough to eat, and you've never been told who pays for it.", { view: null }],
    ['lv_nib', "It's your birthday! You're not allowed to do the porridge on your birthday!", { do: 'wave', turn: 'you', view: 'two' }],
    ['', "You tell him that it's made, and to eat something.", { view: 'two' }],
    ['lv_nib', "You always say that. Have YOU had any?", { do: 'lean', turn: 'you', view: 'close' }],
    ['', 'You tell him that the others are waiting.', { view: 'two' }],
  ]);
  const bowls = [['lv_posy', 'Eat something, Posy.', "I made you a present! It's a frog. It's not a real frog."], ['lv_wat', "There's more if you want it, Wat.", "I got you a present! I ate it. It was a bun."], ['lv_minnow', "You don't have to sing for it.", '(She sings for it. It is your birthday song. It has nine verses.)']].map(([id, a, b]) => ({ id, a, b, t: -1 }));
  yield d.goal('Take the breakfast round', { hint: "They've all got something behind their backs", spots: () => bowls.filter((o) => o.t < 0).map((o) => d.at(o.id)), count: () => [bowls.filter((o) => o.t > 1.8).length, 3], until: (dt) => {
    for (const o of bowls) { if (o.t < 0) { const q = d.at(o.id); if (q && d.near(q[0], q[1], 2.5) && !bowls.some((k) => k.t >= 0 && k.t < 3)) { o.t = 0; d.me(o.a); } } else { const t0 = o.t; o.t += dt; if (t0 < 1.8 && o.t >= 1.8) d.shout(o.id, o.b); } }
    return bowls.every((o) => o.t > 4.8);
  } });
  d.place(1.2, 0.8); d.move('lv_nib', 3, 1.6); d.move('lv_quill', -1.2, -0.8);
  yield d.say([
    ['', "You put the frog in your pocket. You don't know what to do with your face.", { view: null }],
    ['lv_quill', 'Good morning. Many happy returns. Show me the five posts, please, as I taught you. No noise at all.', { do: 'show', turn: 'you', view: 'two' }],
    ['lv_nib', 'Can I do it after? I can do it faster than anybody, I practise on the stairs!', { do: 'wave', view: 'close' }],
    ['lv_quill', "I know that you can, Nib. I've been watching you.", { do: 'nod', view: 'close' }],
  ]);
  const posts = [[4.6, 3.4], [6.6, 1.6], [7, -0.8], [4.8, -2.8], [2.4, 4.6]].map(([x, z]) => d.straw(x, z));
  yield d.goal('All five, and not a sound', { key: 'q', hint: "She's told you what it's for. It's for burglars", count: () => [posts.filter((e) => d.struck(e) > 0).length, 5], until: () => posts.every((e) => d.struck(e) > 0) });
  d.sweep(); d.place(1.2, 0.6); d.move('lv_nib', 28, 30);
  yield d.say([
    ['lv_quill', "Very good. You're old enough now to be told what it's for.", { do: 'down', turn: 'you', view: 'close' }],
    ['lv_quill', "Forty bowls, three times a day, and coal, and shoes. People give us money for that. And now and then they want somebody to be gone, and they don't want to be asked about it.", { do: 'show', turn: 'you', view: 'close' }],
    ['', "It takes you a moment to understand her. Then you look at the washing on the line, and all the little shirts.", { view: null }],
    ['lv_quill', "There's a job tonight. I was going to ask Nib. He's small and he's quick, and he wants so much to be useful.", { do: 'think', turn: 'you', view: 'close' }],
    ['', "You tell her no. You've said it before you've thought about it.", { view: 'two' }],
    ['', "You tell her that she's never to ask Nib. She's never to ask any of them. If there's a job then you'll do it, tonight and every time.", { view: 'two' }],
    ['lv_quill', "That's a great deal to carry for somebody else.", { do: 'lean', turn: 'you', view: 'close' }],
    ['lv_quill', 'I did so hope that you would say that.', { do: 'nod', turn: 'you', view: 'close' }],
  ]);
  d.dusk(); for (const [id, x] of [['lv_quill', 26], ['lv_posy', 28], ['lv_wat', 30], ['lv_minnow', 32]]) d.move(id, x, 30); d.place(0, 1);
  const live = []; let down = 0; const need = 12, more = () => { while (live.filter((e) => !e.dead).length < Math.min(5, need - down)) { const a = d.rnd() * 6.28; live.push(d.foe('wraith', Math.cos(a) * 11, -1 + Math.sin(a) * 10, { name: ['A second thought', 'What it will cost', 'What Nib would say', 'A way out'][Math.floor(d.rnd() * 4)], hits: 2.5 })); } };
  more();
  yield d.goal('Wait for it to get dark', { hint: "Don't think about it", count: () => [down, need], until: () => { for (const e of live) if (e.dead && !e.counted) { e.counted = true; down++; } if (down < need) more(); return down >= need; } });
  d.sweep(); d.place(5.4, 2.4); d.move('lv_nib', 4, 4);
  yield d.dark(['By eleven the whole house is asleep. Nearly the whole house.']);
  yield d.say([
    ['lv_nib', "Where are you going? It's still your birthday.", { do: 'lean', turn: 'you', view: 'two' }],
    ['', "You hold the door so that it won't bang. You tell him that you're only going out for some milk.", { view: 'two' }],
    ['lv_nib', "You didn't have any cake. I saved you the piece with the cherry. I sat on it a bit.", { do: 'show', turn: 'you', view: 'close' }],
    ['', "You can't take it. You don't know why. You tell him to have it, and to go to bed, and to eat something.", { view: 'two' }],
    ['lv_nib', "When I'm big I'm going to be just like you.", { do: 'nod', turn: 'you', view: 'close' }],
    ['', "It's raining on the canal. You've got two knives, and a frog that's not a real frog.", { view: null }],
    ['', "You're doing it so that they won't have to. It's a very good reason. It'll last you for twelve years.", { view: null }],
  ]);
  yield d.dark(['You wake up in Haven.', "You check your pocket. There's nothing in it."]);
}
