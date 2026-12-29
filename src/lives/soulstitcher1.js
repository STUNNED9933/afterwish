// The Heart of Death, part one: An Hour Early. The Soulstitcher's life before this one, on two visits. (What a dream is: src/sim/lives.js. How it is played: src/ui/dream.js.)
export const PLACE = { map: 'tarnish', look: 'gilded', name: 'A Street at Night', keep: [], houses: [[-15, -8.6], [-4.4, -17.4], [9.6, -16], [17.4, -4], [-17.8, 5.2]], clear: 0, start: [-3, 4.6], foes: ['wraith'], trees: [],
  crowd: [],
  dress: {
    lines: [[[-15, 5.2, -6.8], [-4.4, 5.4, -15.4], 0.6, 10], [[-4.4, 5.4, -15.4], [9.6, 5.2, -14], 0.6, 11]],
    props: [['banner', 0, -7.6, { h: 5.4, rot: 0, tint: 0x7a2a3a, tintBy: 0.85 }], ['lantern', -6, -5.4, { h: 1.9 }], ['lantern', 6.2, -5.8, { h: 1.9 }], ['lantern', 11, 3.6, { h: 1.9 }], ['bench', 9, 1.4, { w: 2.4, rot: -0.5 }], ['firepit', 5.6, -1.2, { h: 1.7 }], ['chest', -8.8, -2.6, { h: 0.8, rot: 0.6 }], ['herbstall', -11.4, 2.2, { w: 3, rot: 1.3 }]],
  } };
const plain = { robe: 0x6a4a4a, trim: 0xe8e0d4, hair: 0xd8d4cc, scale: 1 };
export const PEOPLE = {
  lv_general: { name: 'The general', role: 'Eighty-one', face: 'wb_corrin', look: plain, body: { model: 'n_wb_corrin', height: 1.82, vary: 0x6a2a2a, varyK: 0.4 }, at: [-0.2, 1.6] },
  lv_grubb: { name: 'Mrs Grubb', role: 'Ninety-four, and rude', face: 'cw_hesta', look: plain, body: { model: 'v_elder_f', height: 1.56 }, at: [40, 40] },
};
export const BODIES = {};
export const TITLE = { small: 'The Heart of Death', big: 'An Hour Early' };
export const END = 'The Heart of Death, part one';

/** What happens, in order. `d`: the director's hands (ui/dream.js). */
export function* story(d) {
  yield d.dark(['You fall asleep in Haven.', "You wake up outside somebody's door with a needle in your hand, and you're an hour early."]);
  d.dusk();
  yield d.say([
    ['', "You always know three things about a door. You know who is behind it, you know when they'll be finished, and you know if there's soup.", { view: null }],
    ['', "The rest of you is waiting out in the road. It's very large and it's very patient, and it has never understood why you go in early.", { view: null }],
    ['lv_general', 'Who goes there? State your business!', { do: 'point', turn: 'you', view: 'two' }],
    ['', "You tell him that you've come about the flag.", { view: 'two' }],
    ['lv_general', "The flag? There's nothing wrong with the... well. There's a hole in it. There's been a hole in it since the crossing. Nobody ever offered.", { do: 'think', turn: 'you', view: 'close' }],
    ['lv_general', "Can you sew? You look as if you can sew. Sit down, there's soup.", { do: 'show', turn: 'you', view: 'close' }],
  ]);
  const hem = [[-2.8, -6.6, 'Could you hold this end for me?', 'I had four hundred with me at the crossing.'], [2.6, -6, 'Mind your thumb.', 'I brought three hundred and ninety-one of them home again.'], [2.4, -9.6, 'And the other nine?', 'Do you really want to hear about them? Nobody wants to hear about them.'], [-2.6, -9.4, "I've got all evening.", 'Well, then. The first one was called Edwin, and he was always singing.']].map(([x, z, a, b]) => ({ x, z, a, b, t: -1 }));
  d.move('lv_general', 0, -5.2);
  yield d.goal('Mend the flag', { hint: 'Go all the way round the edge, and let him talk', spots: () => hem.filter((o) => o.t < 0).slice(0, 1).map((o) => [o.x, o.z]), count: () => [hem.filter((o) => o.t > 1.8).length, 4], until: (dt) => {
    const now = hem.find((o) => o.t < 0); if (now && d.near(now.x, now.z, 1.8) && !hem.some((k) => k.t >= 0 && k.t < 2.8)) { now.t = 0; d.me(now.a); }
    for (const o of hem) if (o.t >= 0) { const was = o.t; o.t += dt; if (was < 1.7 && o.t >= 1.7) d.shout('lv_general', o.b); } return hem.every((o) => o.t > 4.8);
  } });
  d.place(-1.4, -3.4); d.move('lv_general', 0.8, -4.2);
  yield d.say([
    ['', 'He tells you about all nine. You finish long before he does, so you undo a bit and sew it again.', { view: null }],
    ['lv_general', "Look at that. You can't even see where it was.", { do: 'show', turn: 'you', view: 'two' }],
    ['lv_general', "It's you, isn't it?", { do: 'lean', turn: 'you', view: 'close' }],
    ['', 'You tell him that it is.', { view: 'two' }],
    ['lv_general', 'I thought that you were going to be bigger.', { do: 'think', turn: 'you', view: 'close' }],
    ['', 'You tell him that the rest of you is outside.', { view: 'two' }],
    ['lv_general', "Then it would be rude to keep it standing about. Would you take the other end of the flag? I want to carry it out properly.", { do: 'nod', turn: 'you', view: 'close' }],
    ['', 'You take the other end.', { view: 'two' }],
  ]);
  d.move('lv_general', 40, 40); d.move('lv_grubb', 8.2, 0.4);
  yield d.dark(['You have one more before midnight.']);
  d.place(5.8, 2.4);
  yield d.say([
    ['lv_grubb', "You're late.", { do: 'no', turn: 'you', view: 'two' }],
    ['', "You tell her that you're an hour early.", { view: 'two' }],
    ['lv_grubb', "Then you're a fool as well. Is that meant to be a needle? My mother picked her teeth with better.", { do: 'point', turn: 'you', view: 'close' }],
    ['', "There's a cushion on her bench with the stuffing coming out. You ask if you may.", { view: 'two' }],
    ['lv_grubb', "You may not. That's my husband's, he can mend it himself.", { do: 'no', turn: 'you', view: 'close' }],
    ['lv_grubb', "He's been gone for thirty years. Oh, give it here, you're holding it all wrong.", { do: 'down', turn: 'you', view: 'close' }],
    ['', "That's when the lanterns go down. There are other things that come for people who are nearly finished. They aren't you, and nobody asked them.", { view: null }],
  ]);
  d.move('lv_grubb', 9, 1); const live = [], need = 12, yells = [[2, "There's one behind you! Behind you!"], [5, 'My mother could have done that with a hairpin!'], [9, 'Not on the rug!']]; let down = 0;
  const more = () => { while (live.filter((e) => !e.dead).length < Math.min(5, need - down)) { const a = 1.7 + d.rnd() * 3.6; live.push(d.foe('wraith', 5 + Math.cos(a) * 11, -1 + Math.sin(a) * 9, { name: 'Something with no manners', hits: 2.5 })); } }; more();
  yield d.goal('Show them out', { hint: "It isn't their turn, and it isn't their house", count: () => [down, need], until: () => { for (const e of live) if (e.dead && !e.counted) { e.counted = true; down++; } while (yells.length && down >= yells[0][0]) d.shout('lv_grubb', yells.shift()[1]); if (down < need) more(); return down >= need; } });
  d.sweep(); d.place(6.4, 2.2);
  yield d.say([
    ['lv_grubb', 'Hm. Your stitches are too big.', { do: 'think', turn: 'you', view: 'two' }],
    ['', 'You tell her that they hold.', { view: 'two' }],
    ['lv_grubb', "They do hold. I'll give you that. Nobody's sat with me for this long since he went. I was horrible to every one of them. It was easier.", { do: 'down', turn: 'you', view: 'close' }],
    ['', 'You tell her that you like her very much.', { view: 'two' }],
    ['lv_grubb', "Then you've got no taste. What about you? What do you want?", { do: 'laugh', turn: 'you', view: 'close' }],
    ['', "You've been to every house there is, and nobody has ever asked you that. You don't know what to say.", { view: 'two' }],
    ['lv_grubb', "Well, think about it, and tell me on the way. I've already got my shoes on.", { do: 'nod', turn: 'you', view: 'close' }],
  ]);
  yield d.dark(['You wake up in Haven.', "There's a button in your hand. It isn't off anything of yours."]);
}
