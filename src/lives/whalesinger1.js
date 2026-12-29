// The Leviathan's Voice, part one: Twelve Went Out. The Whalesinger's life before this one, on a foggy night. (What a dream is: src/sim/lives.js. How it is played: src/ui/dream.js.)
const LAMP = [0, -8.4];
export const PLACE = { map: 'brinemark', look: 'coast', name: 'The Lamp Isle', keep: [], houses: [[-15.8, -8], [-6.4, -17.6], [8.6, -16.8], [-17.8, 5]], clear: 0, start: [-2.6, 4.6], alone: true, foes: ['brineborn'], trees: [[-12, -15.4, 1], [-22, -2, 1.1], [17.6, -12.6, 0.9]],
  crowd: [['v_farmer_f', -8, -11.4, 'ual_Idle_Talking_Loop'], ['v_elder_f', -6.8, -12, 'ual_Idle_Talking_Loop'], ['v_child', 5.6, -12.8]],
  dress: {
    lines: [[[-15.8, 5, -6], [-6.4, 5.2, -15.6], 0.8, 8]],
    props: [['dock', 14.2, 8, { w: 5, rot: 0.9 }], ['dock', 17.6, 2, { w: 5, rot: 1.4 }], ['firepit', ...LAMP, { h: 3.2 }], ['lantern', -4.2, -9.4, { h: 1.9 }], ['lantern', 4.2, -9.4, { h: 1.9 }], ['bench', -9.4, 1.8, { w: 2.4, rot: 1.2 }], ['chest', 10, 5.6, { h: 0.8, rot: -0.6 }], ['banner', 7.4, -11.4, { h: 4.6, rot: -0.2, tint: 0x2a6a8a, tintBy: 0.85 }]],
  } };
const plain = { robe: 0x3a5a6a, trim: 0xe0d8c0, hair: 0x6a5a48, scale: 1 };
export const PEOPLE = {
  lv_ferris: { name: 'Ferris', role: 'Keeps the quay', face: 'hs_arne', look: plain, body: { model: 'n_hs_arne', height: 1.76, vary: 0x3a6a8a, varyK: 0.4 }, at: [0.4, 3.2] },
  lv_hob: { name: 'Hob', role: 'Three boats, no crabs', look: plain, body: { model: 'v_farmer_m', height: 1.82, vary: 0x5a7a9a, varyK: 0.3 }, at: [12.2, 5.4] },
  lv_jessa: { name: 'Jessa', role: 'Mends nothing', look: plain, body: { model: 'v_farmer_f', height: 1.7, vary: 0xb06a4a, varyK: 0.3 }, at: [14.4, -1.2] },
  lv_dov2: { name: 'Little Dob', role: 'His first time out', look: plain, body: { model: 'v_child', height: 1.24 }, at: [8.6, 9.6] },
  lv_harbottle: { name: 'Old Harbottle', role: 'The last boat', look: plain, body: { model: 'v_elder_m', height: 1.72 }, at: [15.4, 11] },
};
export const BODIES = {};
export const TITLE = { small: "The Leviathan's Voice", big: 'Twelve Went Out' };
export const END = "The Leviathan's Voice, part one";

/** What happens, in order. `d`: the director's hands (ui/dream.js). */
export function* story(d) {
  yield d.dark(['You fall asleep in Haven.', 'You wake up as far from the sea as you can get on a very small island, which is not far.']);
  yield d.say([
    ['', "The Lamp Isle has forty houses, twelve boats and one lamp. Everybody on it loves the sea, apart from you.", { view: null }],
    ['', "When there's fog you sing the boats home, because your voice carries and somebody has to.", { view: null }],
    ['lv_ferris', "There's fog coming in by supper. Will you sing from down here tonight? It's a lot nicer than that hill.", { do: 'wave', turn: 'you', view: 'two' }],
    ['', 'You tell him that the hill is fine.', { view: 'two' }],
    ['lv_ferris', "You haven't had your feet in the water since you were nine. It doesn't bite, you know.", { do: 'shrug', turn: 'you', view: 'close' }],
    ['', 'You look at him until he remembers.', { view: 'two' }],
    ['lv_ferris', "No. That was a stupid thing to say, and I'm sorry. I was very fond of your mother.", { do: 'down', turn: 'you', view: 'close' }],
    ['lv_ferris', 'Will you count them out for me, at least? I always lose my place at seven.', { do: 'show', turn: 'you', view: 'close' }],
  ]);
  const out = [['lv_hob', "One, two, three. Have you packed a lantern?", 'Yes, Mum! Shall I bring you a crab?'], ['lv_jessa', "That's seven. Jessa, that sail has a hole in it.", "It's only a little one! It lets the wind through!"], ['lv_dov2', 'Eleven. Is this your first time out?', "I'm not scared! You're going to sing, aren't you?"], ['lv_harbottle', 'And you make twelve. Come home, please.', "I always do. You always sing."]].map(([id, a, b]) => ({ id, a, b, t: -1 }));
  yield d.goal('Count the boats out', { hint: 'You can do it without looking at the water', spots: () => out.filter((o) => o.t < 0).slice(0, 1).map((o) => d.at(o.id)), count: () => [out.filter((o) => o.t > 1.8).length, 4], until: (dt) => {
    const now = out.find((o) => o.t < 0); if (now) { const n = d.at(now.id); if (n && d.near(n[0], n[1], 2.8) && !out.some((k) => k.t >= 0 && k.t < 2.6)) { now.t = 0; d.me(now.a); } }
    for (const o of out) if (o.t >= 0) { const was = o.t; o.t += dt; if (was < 1.7 && o.t >= 1.7) d.shout(o.id, o.b); } return out.every((o) => o.t > 4.6);
  } });
  for (const id of ['lv_hob', 'lv_jessa', 'lv_dov2', 'lv_harbottle']) d.move(id, 40, 40);
  yield d.dark(['The fog comes in at supper time, and you go up to the lamp.']);
  d.dusk(); d.place(-1.2, -5.4); d.move('lv_ferris', 3.4, -5.6);
  yield d.say([
    ['', "You sing the one that your mother used to sing. You've never liked it much, but it's the only one that goes far enough.", { view: null }],
    ['lv_ferris', 'I can hear oars! Keep going!', { do: 'point', view: 'two' }],
    ['lv_ferris', "And I can hear something else. Oh, I don't like that. Something's coming up the beach.", { do: 'lean', turn: 'you', view: 'close' }],
  ]);
  const R = 6, need = 36, live = [], calls = [[0.12, 'One! Two! Three! Hob says he got a crab!'], [0.34, "That's Jessa! Six! And seven!"], [0.6, 'Little Dob is in! Nine! Keep going!'], [0.86, 'Eleven! I make it eleven!']]; let held = 0, off = 0;
  const more = () => { while (live.filter((e) => !e.dead).length < (held > need * 0.6 ? 5 : 3)) live.push(d.foe('brineborn', (d.rnd() - 0.5) * 11, -2.2 + d.rnd() * 2, { name: 'Something out of the fog', hits: 3 })); };
  yield d.goal('Keep singing', { hint: 'Stay by the lamp, so that they can find you', ring: [...LAMP, R], bar: () => held / need, until: (dt) => {
    if (d.near(...LAMP, R)) { held += dt; off = 0; } else { off += dt; if (off > 2) { off = -5; d.shout('lv_ferris', "Come back! They've stopped rowing, they can't hear you!"); } }
    while (calls.length && held / need > calls[0][0]) d.shout('lv_ferris', calls.shift()[1]);
    if (held < need - 1) more(); return held >= need;
  } });
  d.sweep();
  yield d.say([
    ['lv_ferris', "That's everybody! Go in and get warm, you've hardly got any voice left.", { do: 'nod', turn: 'you', view: 'two' }],
    ['', 'You tell him that you counted eleven.', { view: 'two' }],
    ['lv_ferris', "It was twelve. I'm sure that it was twelve. I might have lost my place.", { do: 'think', turn: 'you', view: 'close' }],
    ['', 'Neither of you says anything for a while. You listen, and there are no more oars.', { view: null }],
    ['lv_ferris', "He's been out in worse than this. Please go in, love. You can't sing all night.", { do: 'lean', turn: 'you', view: 'close' }],
    ['', 'You tell him that you can.', { view: 'two' }],
  ]);
  d.move('lv_ferris', -9.4, 3); 
  yield d.dark(['You sing all night.', "Nobody answers. You didn't think that anybody would."]);
  d.dawn(); d.place(0.8, -5.2);
  yield d.say([
    ['', "And then, just as it's getting light, somebody does.", { view: null }],
    ['', "It's one long low note, from a very long way out. It's the same note that you're singing.", { view: null }],
    ['', 'You think that it must be laughing at you. You scream at it to go away.', { view: null }],
    ['', 'It answers that, too.', { view: null }],
  ]);
  yield d.dark(['You wake up in Haven.', "You're humming. You stop, and it's a moment before the humming does."]);
}
