// The Undying Sun, part one: Two Logs. The Pyromancer's life before this one, on the first night of a winter. (What a dream is: src/sim/lives.js. How it is played: src/ui/dream.js.)
const FIRE = [0, -1.6];
export const PLACE = { map: 'charwick', look: 'wintercamp', name: 'Cinder Hollow', keep: [], houses: [[-14.8, -8.8], [-1.6, -17.6], [14.8, -8.6], [17.2, 5.2], [-17, 5.8]], clear: 0, start: [-3.4, 4.6], foes: ['stalker'], trees: [[-21, -3, 1.2], [21, -2.4, 1.2], [-8.4, -20.4, 1.2], [8.6, -20.2, 1.1]],
  crowd: [['v_child', -13.2, -4.6], ['v_farmer_f', 0.8, -13.2, 'ual_Idle_Talking_Loop'], ['v_child', 1.8, -12.2], ['v_miner_m', 13.2, 6.8, 'ual_TreeChopping_Loop']],
  dress: { fires: [[...FIRE, 3.2, 2.2], [FIRE[0] - 0.4, FIRE[1] + 0.2, 3.1, 1.8], [FIRE[0] + 0.4, FIRE[1] + 0.1, 3.1, 1.8], [FIRE[0], FIRE[1], 4, 1.6]],
    props: [['firepit', ...FIRE, { h: 3.6 }], ['bench', -3.8, -2.6, { w: 2.4, rot: 0 }], ['chest', 4.4, -4.2, { h: 0.9, rot: -0.4 }], ['lantern', -11.8, -4.4, { h: 1.9 }], ['lantern', 1.4, -13.8, { h: 1.9 }], ['lantern', 11.6, -4.6, { h: 1.9 }], ['lantern', 13.4, 4.2, { h: 1.9 }]] } };
const plain = { robe: 0x7a5a44, trim: 0xd8c0a0, hair: 0x5a4030, scale: 1 };
export const PEOPLE = {
  lv_bryn: { name: 'Bryn', role: 'Kept the fire before you', face: 'ysolde', look: { ...plain, hair: 0xd8d8d8 }, body: { model: 'v_elder_f', height: 1.6 }, at: [-1.4, 3.2] },
  lv_pell2: { name: 'Anneke', role: 'The first house', look: plain, body: { model: 'v_farmer_f', height: 1.7 }, at: [-11, -6.2] },
  lv_osric: { name: 'Osric', role: 'The house by the trees', look: plain, body: { model: 'v_elder_m', height: 1.74 }, at: [-1.8, -12.8] },
  lv_hodge: { name: 'Mrs Hodge', role: 'The noisy house', look: plain, body: { model: 'v_farmer_f', height: 1.76, vary: 0xa8583a, varyK: 0.3 }, at: [11.2, -6.4] },
  lv_corvin: { name: 'Corvin', role: 'The big house', face: 'cw_odo', look: plain, body: { model: 'n_cw_odo', height: 1.8 }, at: [12.6, 3] },
};
export const BODIES = {};
export const TITLE = { small: 'The Undying Sun', big: 'Two Logs' };
export const END = 'The Undying Sun, part one';

/** What happens, in order. `d`: the director's hands (ui/dream.js). */
export function* story(d) {
  yield d.dark(['You fall asleep in Haven.', 'You wake up next to a very big fire, and you know exactly how much wood there is left.']);
  yield d.say([
    ['', "There's one fire for the whole valley, because there are only so many trees. Every evening somebody goes round and counts who's in each house, and every house gets its share. From tonight that's you.", { view: null }],
    ['lv_bryn', "Here's the book. My mother's writing is at the front, and it's dreadful. Four houses, one line each, and you write down what's true.", { do: 'hold', turn: 'you', view: 'two' }],
    ['lv_bryn', "I did it for thirty-one winters and nobody's ever been cold. Go on, they'll all be pleased that it's you.", { do: 'nod', turn: 'you', view: 'close' }],
    ['lv_bryn', 'And put your gloves on!', { do: 'point', turn: 'you', view: 'close' }],
  ]);
  const house = [['lv_pell2', 'Good evening! How many of you tonight?', 'Three, and a cat. The cat counts, she says.'], ['lv_osric', 'How many tonight, Osric?', "One. It's one now. You can write it down, I don't mind."], ['lv_hodge', 'Mrs Hodge? How many?', "Eleven! It's always eleven! I've stopped looking!"], ['lv_corvin', 'And how many in here, Corvin?', "Six. No, put eight. It's a big house, it's very hard to heat."]].map(([id, a, b]) => ({ id, a, b, t: -1 }));
  yield d.goal('Take the count', { hint: 'Knock at every house', spots: () => house.filter((o) => o.t < 0).slice(0, 1).map((o) => d.at(o.id)), count: () => [house.filter((o) => o.t > 1.8).length, 4], until: (dt) => {
    const now = house.find((o) => o.t < 0); if (now) { const n = d.at(now.id); if (n && d.near(n[0], n[1], 2.5) && !house.some((k) => k.t >= 0 && k.t < 3.4)) { now.t = 0; d.me(now.a); } }
    for (const o of house) if (o.t >= 0) { const was = o.t; o.t += dt; if (was < 1.8 && o.t >= 1.8) d.shout(o.id, o.b); } return house.every((o) => o.t > 5);
  } });
  d.place(10.4, 3.6);
  yield d.say([
    ['', 'There are six pairs of boots by the door. You can see them from where you are standing.', { view: 'two', spot: [12.6, 3] }],
    ['lv_corvin', "What? Have I got something on my face? Everybody rounds up a bit. You ask the Hodges how many of those eleven are cousins.", { do: 'shrug', turn: 'you', view: 'close' }],
    ['', "He's loud, and he isn't a bad man, and it's getting cold. It's only two logs.", { view: 'two' }],
    ['', 'You write down eight.', { view: 'two' }],
  ]);
  const hearth = [[-11.4, -4.6, 'Three logs, and a small one for the cat.'], [1, -13.4, 'One log for Osric. You make it a good one.'], [11.4, -4.8, 'Eleven for the Hodges. Mind your fingers!'], [12.8, 4.4, 'And eight.']].map(([x, z, t]) => ({ x, z, t, at: -1 }));
  yield d.goal('Bring every house its fire', { hint: 'While it is still light', spots: () => hearth.filter((o) => o.at < 0).map((o) => [o.x, o.z]), count: () => [hearth.filter((o) => o.at >= 0).length, 4], until: (dt) => {
    for (const o of hearth) { if (o.at < 0) { if (d.near(o.x, o.z, 2.8) && !hearth.some((k) => k.at >= 0 && k.at < 1.2)) { o.at = 0; d.me(o.t); d.flare(o.x, o.z); } } else o.at += dt; } return hearth.every((o) => o.at > 2.4);
  } });
  d.dusk(); d.place(-1, 2.6); d.move('lv_bryn', -3, 1.2);
  yield d.say([
    ['lv_bryn', "It's getting dark early. They'll come down off the hill for the warm, they always try it on the first night. Don't let them near the wood.", { do: 'point', turn: 'you', view: 'two' }],
  ]);
  const live = []; let out = 0; const need = 12, more = () => { while (live.filter((e) => !e.dead).length < Math.min(5, need - out)) { const a = 0.3 + d.rnd() * 2.5; live.push(d.foe('stalker', Math.cos(a) * 13, Math.sin(a) * 13, { name: 'Something cold', hits: 3 })); } };
  more();
  yield d.goal('Keep them off the woodpile', { hint: "They don't like it bright", ring: [...FIRE, 10], count: () => [out, need], until: () => { for (const e of live) if (e.dead && !e.counted) { e.counted = true; out++; } if (out < need) more(); return out >= need; } });
  d.sweep(); d.place(-1.4, 2.4); d.move('lv_bryn', -3, 1);
  yield d.say([
    ['lv_bryn', "Now you read it out. We always read it out, so that anybody can say if it's wrong.", { do: 'show', turn: 'you', view: 'two' }],
    ['', "Nobody ever comes to listen. You read it to her. Three and a cat. One. Eleven. Eight.", { view: 'two' }],
    ['lv_bryn', "There's six of them in that house.", { do: 'think', turn: 'you', view: 'close' }],
    ['', "You tell her that you know. You tell her that it's two logs, and that he was going to shout.", { view: 'two' }],
    ['lv_bryn', "It is only two logs.", { do: 'nod', turn: 'you', view: 'close' }],
    ['lv_bryn', "I let one go myself, once. I was tired, and he was so rude about it. I've often wondered what I thought I was saving my breath for.", { do: 'down', turn: 'you', view: 'close' }],
    ['', "She pats your arm and goes in to bed. The fire is very warm. It's the first night of the winter, and there's plenty.", { view: null }],
  ]);
  yield d.dark(['You wake up in Haven.', 'You have counted everybody in the square before you notice that you are doing it.']);
}
