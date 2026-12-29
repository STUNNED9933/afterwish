// The Edge of Heaven, part one: There's a Crab in Your Bed. The Samurai's life before this one, on a day when nothing went wrong. (What a dream is: src/sim/lives.js. How it is played: src/ui/dream.js.)
export const PLACE = { map: 'windbreak', look: 'terrace', name: 'The Pearl Divers', keep: [], houses: [[-15.4, -9.4], [-4.6, -17.6], [8.8, -16.4], [17.6, -4.6], [-18.2, 3.6]], clear: 0, start: [-5, 5.4], trees: [[-13.4, 9.6, 1.1], [-20.4, -3.4, 1.2], [4.2, -20.6, 1.2], [20.8, -11, 1.1], [-10.8, -14.6, 0.9]], foes: ['scarab'],
  crowd: [['v_farmer_f', -11.6, -2.6, 'ual_Fixing_Kneeling'], ['v_farmer_f', 3.4, -11.6, 'ual_Idle_Talking_Loop'], ['v_elder_f', 5.2, -11.2, 'ual_Idle_Talking_Loop'], ['v_farmer_f', 12.6, 3.4, 'ual_Farm_Harvest'], ['v_child', 11, -9.6]],
  dress: {
    lines: [[[-15.4, 4.4, -7.4], [-4.6, 4.6, -15.4], 0.9, 8], [[8.8, 4.4, -14.2], [16.4, 4.4, -6.4], 0.8, 7]],
    props: [['banner', -8.8, -11.6, { h: 4.2, rot: 0.4, tint: 0x2a5a8a, tintBy: 0.8 }], ['banner', 11.8, -10.6, { h: 4.2, rot: -0.4, tint: 0x2a5a8a, tintBy: 0.8 }], ['dock', 13.4, 10.6, { w: 4.6, rot: 0.8 }], ['bench', -8.4, -4.4, { w: 2.2, rot: 0.9 }], ['chest', 8.6, 4.6, { h: 0.8, rot: -0.6 }], ['lantern', -2.4, -10.4, { h: 1.9 }], ['lantern', 7.6, -8.2, { h: 1.9 }], ['firepit', 2.4, -8.8, { h: 1.8 }]],
  } };
const plain = { robe: 0x3a5a7a, trim: 0xe0d8c0, hair: 0x2a2420, scale: 1 };
export const PEOPLE = {
  lv_haru: { name: 'Old Haru', role: 'Has dived for sixty years', face: 'cw_hesta', look: { ...plain, hair: 0xc0c0c0 }, body: { model: 'n_cw_hesta', height: 1.6 }, at: [-2.4, 3.6] },
  lv_shizu: { name: 'Shizu', role: 'Teaches the sword', face: 'la_wend', look: plain, body: { model: 'n_la_wend', height: 1.76 }, at: [5.4, -5.4] },
  lv_kiku: { name: 'Kiku', role: 'Mends the nets', look: plain, body: { model: 'v_farmer_f', height: 1.68, vary: 0x4a6a8a, varyK: 0.3, idle: 'ual_Fixing_Kneeling' }, at: [-8.6, -2] },
  lv_rin: { name: 'Rin', role: 'Dives', look: plain, body: { model: 'v_farmer_f', height: 1.72, vary: 0x8a5a4a, varyK: 0.3 }, at: [8.8, 1.8] },
  lv_nao: { name: 'Nao', role: 'Nine', look: { ...plain, scale: 0.7 }, body: { model: 'v_child', height: 1.24, vary: 0x5a8ab0, varyK: 0.3 }, at: [1.6, 8.2] },
};
export const BODIES = {};
export const TITLE = { small: 'The Edge of Heaven', big: "There's a Crab in Your Bed" };
export const END = 'The Edge of Heaven, part one';

/** What happens, in order. `d`: the director's hands (ui/dream.js). */
export function* story(d) {
  yield d.dark(['You fall asleep in Haven.', 'You wake up to a whole village laughing, and it was you who made them.']);
  yield d.say([
    ['', 'Everybody here dives for pearls. Most of the men went off to a war once and never came back, so the women run it all. They found you on the beach in a fish basket, and forty of them brought you up.', { view: null }],
    ['lv_haru', "You're late. The tide doesn't wait just because you've done your hair.", { do: 'show', turn: 'you', view: 'two' }],
    ['', "You tell her that it waited for her, every day for sixty years, and that she has ruined all other grandmothers for you.", { view: 'two' }],
    ['lv_haru', "I've got a net at home that talks less than you do, and it catches more fish. Go on, go and say good morning to everybody. They won't start until you have.", { do: 'laugh', turn: 'you', view: 'close' }],
  ]);
  const call = [['lv_shizu', 'Shizu! Is that a new scar? It suits you.', "It's soup."], ['lv_kiku', 'Nobody ties a knot like you do, Kiku.', "You've tied your own sleeve into it."], ['lv_rin', "You went down twice yesterday so that Kiku didn't have to. I saw you.", 'Oh. I thought that nobody had.'], ['lv_nao', 'And here she is, the terror of the sea.', "I've put a crab in your bed."]].map(([id, a, b]) => ({ id, a, b, t: -1 }));
  yield d.goal('Say good morning to everybody', { hint: 'Something nice, and something true', spots: () => call.filter((o) => o.t < 0).map((o) => d.at(o.id)), count: () => [call.filter((o) => o.t > 1.8).length, 4], until: (dt) => {
    for (const o of call) { if (o.t < 0) { const n = d.at(o.id); if (n && d.near(n[0], n[1], 2.4) && !call.some((k) => k.t >= 0 && k.t < 3)) { o.t = 0; d.me(o.a); } } else { const was = o.t; o.t += dt; if (was < 1.8 && o.t >= 1.8) d.shout(o.id, o.b); } }
    return call.every((o) => o.t > 4.6);
  } });
  d.move('lv_shizu', 2.8, -2.4); d.place(0.4, -1.2);
  yield d.say([
    ['lv_shizu', "If your mouth's warm then your arm must be too. Six posts, one breath, and I would like to finish this soup.", { do: 'point', turn: 'you', view: 'two' }],
  ]);
  const posts = [[4.4, 2], [6.4, 0.4], [7, -2], [2, 3.4], [-0.6, 3.8], [5.2, 4]].map(([x, z]) => d.straw(x, z));
  yield d.goal('Cut all six posts', { key: 'q', hint: 'Try to do it before the soup goes cold', count: () => [posts.filter((e) => d.struck(e) > 0).length, 6], until: () => posts.every((e) => d.struck(e) > 0) });
  d.sweep(); d.place(1, 0);
  yield d.say([
    ['lv_shizu', 'It took me eleven years before I could do that. You did it while you were telling me about a dog.', { do: 'nod', turn: 'you', view: 'close' }],
    ['', "You tell her that it's only because she stands there looking so frightening.", { view: 'two' }],
    ['lv_shizu', "No, it isn't. I don't know what it is. I lie awake over it, if you want to know.", { do: 'think', turn: 'you', view: 'close' }],
    ['lv_nao', 'Um. You know the crab?', { do: 'down', view: 'close' }],
    ['lv_nao', "It's got a family.", { do: 'point', view: 'close' }],
  ]);
  d.move('lv_nao', -2.6, -4.4); d.move('lv_shizu', 5.4, -7.4);
  const live = []; let back = 0; const need = 12, more = () => { while (live.filter((e) => !e.dead).length < Math.min(5, need - back)) { const a = 0.5 + d.rnd() * 2.1; live.push(d.foe('scarab', Math.cos(a) * 13, Math.sin(a) * 13, { name: ['An aunt', 'An uncle', 'A cousin', 'The mother', 'A crab'][Math.floor(d.rnd() * 5)], hits: 3 })); } };
  more();
  yield d.goal('Apologise to the crabs', { hint: 'With the flat of the blade, they only want him back', count: () => [back, need], until: () => { for (const e of live) if (e.dead && !e.counted) { e.counted = true; back++; } if (back < need) more(); return back >= need; } });
  d.sweep(); d.move('lv_nao', 26, 30); d.move('lv_shizu', 28, 30); d.move('lv_kiku', 30, 30); d.move('lv_rin', 32, 30);
  yield d.dark(['Much later, when everybody has gone to bed.']);
  d.dusk(); d.place(1.2, -4.4); d.move('lv_haru', 2.4, -6.6);
  yield d.say([
    ['lv_haru', "I thought it was you. You always sit out here once there's nobody left to talk to.", { do: 'show', turn: 'you', view: 'two' }],
    ['lv_haru', "What are you like, when nobody's laughing?", { do: 'lean', turn: 'you', view: 'close' }],
    ['', 'You start to say something funny. She waits.', { view: 'two' }],
    ['', "So you tell her about the night that the sea kept Sayo. You were seven. Everybody was crying, and you fell over a bucket, and they laughed, and for a moment it stopped hurting them.", { view: 'two' }],
    ['', "You've been falling over buckets ever since. You don't know what happens if you stop.", { view: 'two' }],
    ['lv_haru', "I was there. I laughed louder than anybody, and I've been sorry about it for years, because you looked so frightened and I never asked.", { do: 'down', turn: 'you', view: 'close' }],
    ['lv_haru', "We didn't keep you because you were funny. You were a baby, all you did was scream. We'd already decided.", { do: 'nod', turn: 'you', view: 'close' }],
    ['', "You try to think of a joke, and there isn't one.", { view: 'two' }],
    ['lv_haru', "There you are. That's who I wanted to have my tea with.", { do: 'lean', turn: 'you', view: 'close' }],
    ['', "You both sit there until the tea's cold, and neither of you says anything clever. Then you go to bed, and there's a crab in it.", { view: null }],
  ]);
  yield d.dark(['You wake up in Haven.', 'You check the bed.']);
}
