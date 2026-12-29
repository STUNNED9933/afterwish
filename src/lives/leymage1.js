// The Oracle of Ruin, part one: Ask Me Anything. The Ley Mage's life before this one, on the day somebody asked the wrong question. (What a dream is: src/sim/lives.js. How it is played: src/ui/dream.js.)
export const PLACE = { map: 'mistcup', look: 'dawnglade', name: 'The Seven Lines', keep: [], houses: [[-16.6, -8.4], [17, -7.6], [-17.4, 5.6], [17.8, 6.2]], clear: 0, start: [0, -5.4], foes: ['wishling'],
  crowd: [],
  dress: {
    ley: { at: [0, -8.6], n: 7, len: 30 },
    props: [['skygate', 0, -15.4, { h: 8.4 }], ['courtpillar', -7.4, -12, { h: 6 }], ['courtpillar', 7.4, -12, { h: 6 }], ['courtpillar', -11.6, -3.6, { h: 5.4 }], ['courtpillar', 11.6, -3.6, { h: 5.4 }],
      ['banner', -10.8, 3.4, { h: 4.4, rot: 0.5, tint: 0xc02a20, tintBy: 0.85 }], ['herbstall', 10.6, 3.2, { w: 3, rot: -0.7 }], ['crystal', -6.8, 10.8, { h: 2.4, tint: 0x3a7ae0, tintBy: 0.8 }], ['standingstone', 6.6, 11, { h: 2.6 }], ['fruittree', 12.2, -9.4, { h: 4.4 }], ['bench', 2.6, -6.4, { w: 2.2, rot: 0 }]],
  } };
const plain = { robe: 0x6a5a48, trim: 0xb8a888, hair: 0x4a3a2a, scale: 1 };
export const PEOPLE = {
  lv_ambrose: { name: 'Ambrose', role: 'Keeper of the steps', face: 'mc_ren', look: { robe: 0x6a2a20, trim: 0xd8c890, hair: 0x8a8a88, scale: 1 }, body: { model: 'r_scholar_m', height: 1.8, vary: 0x8a2a1a, varyK: 0.3, hue: 0.302, sat: 0.8 }, at: [-3, -7] },
  lv_wil: { name: 'Wil', role: 'Sweeps the steps', look: { robe: 0xb08a4a, trim: 0xe0d0a0, hair: 0x8a5a2a, scale: 0.72 }, body: { model: 'v_child', height: 1.3, hue: -0.45, sat: 0.95 }, at: [6.4, -9.6] },
  lv_dov: { name: 'Dov', role: 'Has walked from the hills', look: plain, body: { model: 'v_farmer_m', height: 1.82 }, at: [-4.4, 1.2] },
  lv_ines2: { name: 'Marisol', role: 'Has walked from the coast', look: plain, body: { model: 'v_farmer_f', height: 1.7 }, at: [-1.4, 3.4] },
  lv_old: { name: 'Old Teodor', role: 'Has walked from next door', look: plain, body: { model: 'v_elder_m', height: 1.7 }, at: [2, 3.6] },
  lv_girl: { name: 'Petra', role: 'Six and three quarters', look: plain, body: { model: 'v_child', height: 1.12, hue: 0.33, sat: 0.95 }, at: [4.8, 1.4] },
};
export const BODIES = {};
export const TITLE = { small: 'The Oracle of Ruin', big: 'Ask Me Anything' };
export const END = 'The Oracle of Ruin, part one';

/** What happens, in order. `d`: the director's hands (ui/dream.js). */
export function* story(d) {
  yield d.dark(['You fall asleep in Haven.', 'You wake up on a stone step, and you already know what the weather will be until Thursday.']);
  yield d.say([
    ['', "Seven lines of ley cross here, and they found you in the middle of them when you were a baby. Whatever anybody asks you, you know it. People walk for a month to ask you one thing.", { view: null }],
    ['lv_ambrose', "There are only four of them today, so you'll be finished by lunch. Did you sleep well? Oh, no, sorry, don't answer that, it only counts as one of mine.", { do: 'wave', turn: 'you', view: 'two' }],
    ['lv_ambrose', 'They have been waiting since it got light. Shall we?', { do: 'show', turn: 'you', view: 'close' }],
  ]);
  const ask = [['lv_dov', 'Where do I dig my well?', 'Under the pear tree, nine feet down.'], ['lv_ines2', 'Does he love me?', "Yes. He's waiting for you to say it first."], ['lv_old', 'I put my ring down somewhere, years ago.', "It's in the left boot. No, the other boots."], ['lv_girl', 'Will it rain on my birthday?', "Until three o'clock, and then not at all."]].map(([id, q, a]) => ({ id, q, a, t: -1 }));
  yield d.goal('Answer the people who are waiting', { hint: 'Walk up to each of them. You will know', spots: () => ask.filter((o) => o.t < 0).map((o) => d.at(o.id)), count: () => [ask.filter((o) => o.t > 2).length, 4], until: (dt) => {
    for (const o of ask) { if (o.t < 0) { const n = d.at(o.id); if (n && d.near(n[0], n[1], 2.4) && !ask.some((k) => k.t >= 0 && k.t < 2)) { o.t = 0; d.shout(o.id, o.q); } } else { const was = o.t; o.t += dt; if (was < 1.7 && o.t >= 1.7) d.me(o.a); } }
    return ask.every((o) => o.t > 4.2);
  } });
  for (const [i, o] of ask.entries()) d.move(o.id, 30 + i * 2, 34);
  d.move('lv_ambrose', -2.4, -4.6); d.place(0, -5.4);
  yield d.say([
    ['lv_ambrose', "There, that's all of them, and they've gone home so happy. I always think it must be lovely, being asked for.", { do: 'nod', turn: 'you', view: 'two' }],
    ['', "They did thank you, over and over. It's only that not one of them asked what you were called.", { view: 'two' }],
    ['lv_ambrose', "Oh dear, the lines are fraying again. It's just the loose ends, they come up when it's been a busy month. Would you mind? We've tried brooms.", { do: 'point', turn: 'you', view: 'close' }],
  ]);
  d.move('lv_ambrose', -6.4, -10.4); d.move('lv_wil', 7, -10.6);
  const live = []; let tied = 0; const need = 12, more = () => { while (live.filter((e) => !e.dead).length < Math.min(5, need - tied)) { const a = 0.4 + d.rnd() * 2.4; live.push(d.foe('wishling', Math.cos(a) * 9, -2 + Math.sin(a) * 9, { name: 'A loose end', hits: 2.5 })); } };
  more();
  yield d.goal('Settle the loose ends', { hint: 'They come up out of the lines', count: () => [tied, need], until: () => { for (const e of live) if (e.dead && !e.counted) { e.counted = true; tied++; } if (tied < need) more(); return tied >= need; } });
  d.sweep(); d.place(0, -5.6); d.move('lv_wil', 2.2, -4.2); d.move('lv_ambrose', -3.2, -6.4);
  yield d.say([
    ['lv_wil', 'You missed one.', { do: 'hold', turn: 'you', view: 'two' }],
    ['', "It's the boy who sweeps the steps. There's a very small light stuck in the end of his broom, and he shakes it until it lets go and floats off.", { view: 'two' }],
    ['lv_wil', "Can I ask you something as well? I haven't walked for a month or anything. I live just over there.", { do: 'point', turn: 'you', view: 'close' }],
    ['lv_ambrose', "Wil, there's a list.", { do: 'no', view: 'close' }],
    ['', 'You tell him to go on.', { view: 'two' }],
    ['lv_wil', "What's your favourite colour?", { do: 'lean', turn: 'you', view: 'close' }],
    ['', "You open your mouth, and there's nothing there.", { view: 'two' }],
    ['', 'You wait for it to come. It has never taken this long. It has never taken any time at all.', { view: 'two' }],
    ['lv_wil', 'You can think about it if you want. Mine changes all the time.', { do: 'shrug', turn: 'you', view: 'close' }],
    ['lv_ambrose', "I think that's enough for one day. Everybody's tired, and Wil has steps to do.", { do: 'show', turn: 'you', view: 'close' }],
  ]);
  d.move('lv_wil', 30, 30); d.move('lv_ambrose', -5, -11);
  const seen = [[-10.8, 3.4, "Red. It's very good at being red. I don't think it needs me."], [10.6, 3.2, "Yellow. I do like the pears, but I think that's just the pears."], [-6.8, 10.8, "Blue. Most people say blue. I know exactly how many."], [6.6, 11, 'Grey. Somebody ought to like it. I really did try.'], [12.2, -9.4, "Green. There's such a lot of it already."]].map(([x, z, t]) => ({ x, z, t, at: -1 }));
  yield d.goal('Find out what your favourite colour is', { hint: 'Go round and look at things', spots: () => seen.filter((o) => o.at < 0).map((o) => [o.x, o.z]), count: () => [seen.filter((o) => o.at >= 0).length, 5], until: (dt) => {
    for (const o of seen) { if (o.at < 0) { if (d.near(o.x, o.z, 3) && !seen.some((k) => k.at >= 0 && k.at < 1.6)) { o.at = 0; d.me(o.t); } } else o.at += dt; } return seen.every((o) => o.at > 3);
  } });
  yield d.dark(["It isn't any of those."]);
  d.dusk(); d.place(1.4, -4.8); d.move('lv_wil', 3.6, -4.2); d.move('lv_ambrose', -7, -11.6);
  yield d.say([
    ['lv_wil', "I've finished the steps. So which one is it?", { do: 'wave', turn: 'you', view: 'two' }],
    ['', "You tell him that you don't know.", { view: 'two' }],
    ['lv_wil', "You don't know?", { do: 'lean', turn: 'you', view: 'close' }],
    ['', 'He says it as if you had given him a present.', { view: 'two' }],
    ['lv_wil', "Nobody's ever going to believe me. What does it feel like?", { do: 'laugh', turn: 'you', view: 'close' }],
    ['', "You have to think about that as well. You tell him that it's a bit like being hungry, and a bit like the day before a holiday.", { view: 'two' }],
    ['lv_wil', "Then don't go and look it up. I'll come back tomorrow and you can tell me how far you've got.", { do: 'nod', turn: 'you', view: 'close' }],
    ['', 'He puts his broom over his shoulder and goes home. Behind you Ambrose is writing out the names for tomorrow. There are eleven.', { view: null }],
    ['', 'You sit on the step and watch the light go, and for once you have no idea what happens next.', { view: null }],
  ]);
  yield d.dark(['You wake up in Haven.', 'You lie there for a while, thinking about colours.']);
}
