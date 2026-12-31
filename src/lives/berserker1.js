// (2.94.0) The Kingbreaker, part one: A Good Day. The Berserker's life before this one, on the last ordinary day of it. (What a dream is: src/sim/lives.js. How it is played: src/ui/dream.js.)
// Everything here is one file: who is in it, where they stand, and what happens. The words can be changed, or the whole of it taken out, without touching a save.
export const PLACE = { map: 'ribcamp', name: 'The City in the Bones', keep: [], houses: [[-16.4, -9.6], [-6.6, -18.6], [5.4, -19], [17.2, -11.6], [-18.4, 2.4], [19.4, 1.6]], clear: 10.5, start: [-6, 6],
  // who is watching: there is always somebody at the ring
  crowd: [['v_farmer_m', -4.5, -12.2, 'ual_Idle_FoldArms_Loop'], ['v_farmer_f', -2.6, -12.8, 'ual_Idle_Talking_Loop'], ['v_miner_m', 4.4, -12.4, 'ual_Idle_FoldArms_Loop'], ['v_elder_m', -10.6, -7.6], ['v_child', -9.4, -8.8], ['v_farmer_m', -12.6, -1.4, 'ual_Idle_Talking_Loop'], ['v_elder_f', -12.9, 0.6], ['v_farmer_f', 12.8, 3.2, 'ual_Idle_FoldArms_Loop'], ['v_miner_m', 12.2, 5.1, 'ual_Idle_Talking_Loop'], ['v_child', 11.2, 6.2]],
  dress: {
    ribs: [[-14.6, -16.4, 13, 9], [13.6, -16.6, 13.5, 9.4], [-16.8, -4.2, 13, 7.5], [16.6, -5.2, 13, 7], [-17.6, 8, 12, 5.5], [17.8, 7.6, 12, 5.2]],
    lines: [[[-15, 6, -16.4], [14, 6, -16.6], 1.5, 15], [[-17.2, 5, -4.2], [-15, 5.4, -16.4], 0.8, 7], [[17, 5, -5.2], [14, 5.4, -16.6], 0.8, 7], [[-18, 4.6, 8], [-17.2, 4.8, -4.2], 0.8, 7], [[18.2, 4.6, 7.6], [17, 4.8, -5.2], 0.8, 7]],
    props: [['herbstall', 13.6, -7.4, { w: 3, rot: -0.9 }], ['banner', -7.6, -10.4, { h: 4.4, rot: 0.6, tint: 0xa8442e, tintBy: 0.7 }], ['banner', 7.2, -10.8, { h: 4.4, rot: -0.6, tint: 0xa8442e, tintBy: 0.7 }]],
  } };
export const BODIES = {
  dm_halvar: { model: 'r_traveller_warrior', height: 2.55, vary: 0x5a5048, varyK: 0.4, hue: 0.45, sat: 0.7 }, dm_a: { model: 'r_wayfarer_corsair', height: 1.92, vary: 0x7a5a3a, varyK: 0.35 }, dm_b: { model: 'r_traveller_rogue', height: 1.84, vary: 0x6a4a34, varyK: 0.4, hue: 0.08, sat: 0.7 }, dm_c: { model: 'r_traveller_warrior', height: 1.98, vary: 0x4a5a48, varyK: 0.4, hue: 0.28, sat: 0.7 },
};
export const PEOPLE = {
  lv_joss: { name: 'Joss', role: 'Your son', face: 'sg_tavi', look: { robe: 0x7a3a2a, trim: 0xd8c090, hair: 0x5a2a1a, scale: 1 }, body: { model: 'n_sg_tavi', height: 1.8 }, at: [-3, 4.6] },
  lv_perrin: { name: 'Perrin', role: 'Clerk of licences', face: 'la_corin', look: { robe: 0x3a4a5a, trim: 0xd8d0c0, hair: 0x8a3a2a, scale: 0.96 }, body: { model: 'n_la_corin', height: 1.7 }, at: [9.6, -7.6] },
  lv_maud: { name: 'Maud', role: 'Baker, nearly', face: 'cw_marta', look: { robe: 0xd8c8a8, trim: 0x9a5a3a, hair: 0x8a5a3a, scale: 0.98 }, body: { model: 'n_cw_marta', height: 1.7 }, at: [11.6, -4.4] },
};
export const TITLE = { small: 'The Kingbreaker', big: 'A Good Day' };
export const END = 'The Kingbreaker, part one';

/** What happens, in order. `d`: the director's hands (ui/dream.js). */
export function* story(d) {
  yield d.dark(['You fall asleep in Haven.', 'You wake up somewhere warm, and your hands are bigger than they should be.']);
  yield d.say([
    ['', 'There are bones over the street, as tall as towers. People have hung their washing between them.', { view: null }],
    ['lv_joss', "You're up! Good, because I've been waiting for an hour, and I've eaten your breakfast.", { do: 'wave', turn: 'you', view: 'two' }],
    ['lv_joss', 'Can you show me the spin again? I nearly had it yesterday, and then I went into the water trough.', { do: 'lean', turn: 'you', view: 'close' }],
  ]);
  const straw = [[2, 1], [4, 2.6], [4.4, -0.6], [2.6, 3.8], [6, 1]].map(([x, z]) => d.straw(x, z));
  yield d.goal('Show Joss the spin', { key: 'w', hint: 'Into the straw men, and press it', until: () => straw.filter((e) => d.struck(e) > 0).length >= 4, at: [3.6, 1.4] });
  yield d.say([
    ['lv_joss', "How do you stop, though? That's the bit I can't do. I just keep going round.", { do: 'show', turn: 'you', view: 'two' }],
    ['', 'You tell him what your own father told you. Keep your feet under you, and never kneel.', { view: 'two' }],
    ['lv_joss', "Never kneel. I know, Da. You say it every single morning.", { do: 'nod', view: 'close' }],
  ]);
  d.sweep(); d.move('lv_perrin', -1.6, 6.8);
  yield d.say([
    ['lv_perrin', "Good morning, Champion. I've got two licences to settle before lunch, and I'm not allowed to open my mouth in there unless somebody frightening is standing next to me.", { do: 'show', turn: 'you', view: 'two' }],
    ['lv_perrin', 'Are you free to be frightening?', { view: 'close' }],
    ['lv_perrin', "It's Maud's bakery first. She wants to sell bread, and the law says that she has to beat somebody for it.", { do: 'down', view: 'close' }],
    ['lv_perrin', 'I did write and ask whether bread could be an exception. They sent my letter back with a tooth in it.', { do: 'lean', view: 'close' }],
    ['lv_joss', 'Can I come?', { do: 'wave', view: 'two' }],
    ['lv_perrin', "You can carry the papers. You're the only one in this house who washes his hands.", { do: 'nod', view: 'two' }],
  ]);
  d.move('lv_perrin', 9.6, -7.6); d.move('lv_joss', 7.6, -8.4);
  yield d.goal('Go to the ring', { hint: 'Where Maud is waiting, by her stall', until: () => d.near(9, -4, 3.6), at: [9, -4] });
  yield d.say([
    ['lv_maud', "I've been up since three and I've got a batch in the oven. Can we be quick?", { do: 'wave', turn: 'you', view: 'two' }],
    ['lv_perrin', "The law says that Maud has to win. It doesn't say that nobody may help her.", { do: 'show', turn: 'you', view: 'close' }],
    ['lv_perrin', "So wear him down, please, and leave the last blow to her. If you finish him then it's your bakery, and I've eaten your cooking.", { do: 'lean', view: 'close' }],
  ]);
  const big = d.foe('courtguard', 2, -2, { name: 'Big Halvar', body: 'dm_halvar', hits: 16, floor: 0.2 });
  yield d.goal('Wear Big Halvar down', { hint: "Leave the last blow to Maud", until: () => d.down(big), at: null, bar: () => 1 - (big.hp / big.maxHp - 0.2) / 0.8 });
  for (let go = 0; ; go++) {
    d.hold(big, 9); const n = d.struck(big); let t = 0;
    yield d.goal('Now step back, and let Maud do it', { hint: "Don't touch him", do: ['ring', 'Walk away from him, and do not press anything'], until: (dt) => (t += dt) > 3.2 || d.struck(big) > n + (go ? 3 : 0) });
    if (d.struck(big) <= n + (go ? 3 : 0) || go >= 2) break;
    yield d.say([['lv_perrin', 'Not you, Champion! Her! Look, he has to get up again now, I have to write all of this down.', { do: 'show', turn: 'you', view: 'close' }]]);
    d.raise(big, 0.4); yield d.goal('Wear him down again', { hint: 'And then hands off', do: ['fight', 'Use your skills on him again, until he is nearly down'], until: () => d.down(big), bar: () => 1 - (big.hp / big.maxHp - 0.2) / 0.8 });
  }
  d.fall(big);
  yield d.say([
    ['', 'Maud walks up to him with her rolling pin. It takes her one go.', { view: null }],
    ['lv_maud', 'That was for my window, Halvar.', { do: 'hold', view: 'close' }],
    ['', 'From the ground, Big Halvar says that it was a fair point.', { view: null }],
    ['lv_perrin', "Licence granted! That's four coppers for the stamp, Maud.", { do: 'nod', view: 'two' }],
    ['lv_maud', "You'll get four rolls, and you'll like them.", { do: 'nod', view: 'close' }],
    ['lv_perrin', "The second one's mine.", { do: 'down', turn: 'away', view: 'close' }],
    ['lv_perrin', "It's for a school. I've read the whole law twice, and somebody only has to stand in the ring and hold the paper until nobody else wants to argue. That's going to be me. I've been sick once already.", { do: 'show', turn: 'you', view: 'close' }],
    ['lv_perrin', "But I'm only allowed to speak while you're beside me. So whatever happens, please don't go far.", { do: 'lean', turn: 'you', view: 'two' }],
  ]);
  d.move('lv_perrin', 1, 0);
  const R = 7.5; let won = 0, off = 0; const need = 9, live = [];
  const more = () => { while (live.filter((e) => !e.dead).length < Math.min(4, need - won)) { const a = d.rnd() * 6.28, e = d.foe('courtguard', 1 + Math.cos(a) * 11, Math.sin(a) * 11, { name: ['Against Reading', 'Against Clerks', 'Just Likes Fighting', "Somebody's Uncle"][Math.floor(d.rnd() * 4)], body: ['dm_a', 'dm_b', 'dm_c'][Math.floor(d.rnd() * 3)], hits: 4 }); live.push(e); } };
  more(); let told = false;
  yield d.goal('Nobody else may want to argue', { hint: 'Stay beside Perrin: only then does it count', ring: [1, 0, R], count: () => [won, need], until: (dt) => {
    for (const e of live) if (e.dead && !e.counted) { e.counted = true; if (d.near(1, 0, R + 1)) won++; else if (!told) { told = true; d.shout('lv_perrin', "Champion! That one doesn't count, you're too far away!"); } }
    off = d.near(1, 0, R) ? 0 : off + dt; if (off > 2.5) { off = -4; d.shout('lv_perrin', "Please come back! I'm not allowed to talk without you!"); }
    if (won < need) more(); return won >= need;
  } });
  d.sweep(); d.place(3, 2); d.move('lv_joss', -1.6, 2.4);
  yield d.say([
    ['', 'Nobody else wants to argue.', { view: null }],
    ['lv_perrin', "That's a school. That's an actual school, with a door.", { do: 'hold', turn: 'you', view: 'close' }],
    ['lv_joss', "What'll they learn in it?", { do: 'show', view: 'two' }],
    ['lv_perrin', 'Reading, to start with. And then, if it all goes well, how to settle things without your father.', { do: 'show', turn: 'you', view: 'close' }],
    ['', "He looks up at you when he's said it, to see whether you mind. You find that you don't.", { view: 'two' }],
  ]);
  yield d.dark(['That evening.']);
  d.dusk(); d.place(-9.6, -4.2); d.move('lv_joss', -11.4, -6.4); d.move('lv_perrin', -13.4, -4); d.move('lv_maud', 14, -9);
  yield d.say([
    ['lv_joss', "They've put my name up! I'm on tomorrow, the first bout after noon. It's only for a cart licence, so it's nothing really.", { do: 'wave', turn: 'you', view: 'two' }],
    ['lv_joss', "Da? What do I do if I'm losing?", { do: 'down', turn: 'you', view: 'close' }],
    ['', "You've never had to think about it. You tell him that he won't be.", { view: 'two' }],
    ['lv_joss', "No. But if I am.", { do: 'lean', turn: 'you', view: 'close' }],
    ['', 'So you tell him what your own father told you.', { view: 'two' }],
    ['lv_joss', 'Keep my feet under me, and never kneel.', { do: 'nod', turn: 'you', view: 'close' }],
    ['', "He grins at you, and he goes in to bed. Perrin is still outside, with his pen in his hand. He hasn't written anything for a while.", { view: null }],
    ['lv_perrin', "Do you have to put it like that, to him?", { do: 'lean', turn: 'you', view: 'close' }],
    ['', "You tell him it's only something people say.", { view: 'two' }],
    ['lv_perrin', "Yes. I expect that's all it is.", { do: 'down', turn: 'away', view: 'close' }],
  ]);
  yield d.dark(['You wake up in Haven.', 'Your hands are your own size again, and for a moment you can still smell bread.']);
}
