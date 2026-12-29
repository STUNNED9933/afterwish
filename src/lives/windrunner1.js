// The Endless Gale, part one: You're Late. The Windrunner's life before this one, on an ordinary round. (What a dream is: src/sim/lives.js. How it is played: src/ui/dream.js.)
export const PLACE = { map: 'lanternrest', look: 'meadow', name: 'Kite-Wind Ridge', keep: [], houses: [[-15.6, -7.8], [-3.6, -17.8], [10.4, -15.4], [18, -1.6], [-17.6, 6.6]], clear: 0, start: [-2.4, 5.6], foes: ['wraith'], trees: [[-10.6, -15.2, 1], [21.4, 7.6, 1.1], [-22, 0.4, 1.1], [17.2, -10.6, 0.9]],
  crowd: [['v_child', 6.4, -9.8], ['v_child', 7.6, -10.6], ['v_farmer_m', 15.4, 5.6, 'ual_Farm_Harvest'], ['v_farmer_f', -4.8, -13.4, 'ual_Idle_Talking_Loop']],
  dress: {
    lines: [[[-15.6, 5, -6], [-3.6, 5.2, -15.8], 0.7, 9], [[-3.6, 5.2, -15.8], [10.4, 5, -13.4], 0.8, 9], [[10.4, 5, -13.4], [17.4, 4.8, -1.6], 0.7, 8], [[-17, 4.8, 6.6], [-15.6, 5, -6], 0.7, 8]],
    props: [['banner', -8.6, -11.4, { h: 4.8, rot: 0.4, tint: 0xd89a2a, tintBy: 0.8 }], ['banner', 5, -13.4, { h: 4.8, rot: -0.1, tint: 0x3a8ab0, tintBy: 0.8 }], ['banner', 13.6, -6.8, { h: 4.8, rot: -0.7, tint: 0xc0503a, tintBy: 0.8 }], ['bench', 5.6, -5.6, { w: 2.4, rot: 0 }], ['herbstall', -11.6, 1.6, { w: 3, rot: 1.3 }], ['chest', -13.2, -3.6, { h: 0.8, rot: 0.7 }]],
  } };
const plain = { robe: 0x5a7a5a, trim: 0xe0d8b0, hair: 0x5a4030, scale: 1 };
export const PEOPLE = {
  lv_torvald: { name: 'Elder Torvald', role: 'Fifty years a runner', face: 'hs_arne', look: { ...plain, hair: 0xd0d0d0 }, body: { model: 'n_hs_arne', height: 1.76 }, at: [0.4, 3.6] },
  lv_pip2: { name: 'Perrault', role: 'Runs the other round', face: 'sg_nilo', look: plain, body: { model: 'n_sg_nilo', height: 1.76 }, at: [26, 30] },
  lv_anselm: { name: 'Mrs Anselm', role: 'The first door', look: plain, body: { model: 'v_elder_f', height: 1.6 }, at: [-11.6, -4.8] },
  lv_perr: { name: 'Old Barnaby', role: 'The second door', look: plain, body: { model: 'v_elder_m', height: 1.7, vary: 0x7a6a9a, varyK: 0.3 }, at: [-1.4, -13] },
  lv_agnes: { name: 'Agnes', role: 'Has a lot of washing', look: plain, body: { model: 'v_farmer_f', height: 1.7, vary: 0xb07a5a, varyK: 0.3 }, at: [9.2, -11] },
  lv_miller: { name: 'The miller', role: 'The last door', look: plain, body: { model: 'v_farmer_m', height: 1.84 }, at: [13.8, -0.4] },
  lv_button: { name: 'A dog', role: '', look: plain, body: { model: 'e_wolf', height: 0.72, vary: 0xb07a3a, varyK: 0.7 }, at: [3.4, -9.4] },
};
export const BODIES = {};
export const TITLE = { small: 'The Endless Gale', big: "You're Late" };
export const END = 'The Endless Gale, part one';

/** What happens, in order. `d`: the director's hands (ui/dream.js). */
export function* story(d) {
  yield d.dark(['You fall asleep in Haven.', 'You wake up late.']);
  yield d.say([
    ['', "You're the fastest runner that Kite-Wind Ridge has ever had. There are elders here who trained for fifty years and can't even see which way you went. You have never once been on time.", { view: null }],
    ['lv_torvald', 'That message was for noon!', { do: 'point', turn: 'you', view: 'two' }],
    ['', 'You ask him how his knees are.', { view: 'two' }],
    ['lv_torvald', "They're a good deal better, thank you, it was the ointment. That is NOT the point.", { do: 'no', turn: 'you', view: 'close' }],
    ['lv_torvald', "Three letters and three doors, and you've got until the bell. A child could do it. Please just run.", { do: 'show', turn: 'you', view: 'close' }],
  ]);
  const way = [['lv_anselm', "Letter! It's from your son, I know the writing.", 'Oh! Oh, sit down a minute. Nobody ever sits down.'], ['lv_perr', "Afternoon, Barnaby. It's only me.", "I know it's you. I can hear you not hurrying."], ['lv_button', 'Hello, you! Who do you belong to?', '(It is very pleased to see you.)'], ['lv_agnes', "Give me the other end of that sheet, I've got it.", "You're a dear. You're very late, aren't you?"], ['lv_miller', 'Last one! And is this your dog?', "That's Button! We've been looking for her since Tuesday!"]].map(([id, a, b]) => ({ id, a, b, t: -1 }));
  yield d.goal('Three letters, before the bell', { hint: 'Straight there. No stopping', spots: () => way.filter((o) => o.t < 0).slice(0, 1).map((o) => d.at(o.id)), count: () => [way.filter((o) => o.t > 1.8 && !/button|agnes/.test(o.id)).length, 3], until: (dt) => {
    const now = way.find((o) => o.t < 0); if (now) { const n = d.at(now.id); if (n && d.near(n[0], n[1], 2.6) && !way.some((k) => k.t >= 0 && k.t < 2.6)) { now.t = 0; d.me(now.a); } }
    for (const o of way) if (o.t >= 0) { const was = o.t; o.t += dt; if (was < 1.7 && o.t >= 1.7) d.shout(o.id, o.b); } return way.every((o) => o.t > 4.6);
  } });
  d.place(-1.4, 4.4); d.move('lv_torvald', 1, 2.8); d.move('lv_pip2', 3.2, 4.4); d.move('lv_button', -3.2, 3);
  yield d.say([
    ['', 'The bell went a while ago.', { view: null }],
    ['lv_torvald', 'Where have you BEEN?', { do: 'wave', turn: 'you', view: 'two' }],
    ['', "You tell him that Mrs Anselm's boy has written at last, and that the dog is called Button, and that Barnaby's roof lets the rain in and he's too proud to say so, and that it's going to blow by four o'clock.", { view: 'two' }],
    ['lv_torvald', 'None of that was in the message.', { do: 'think', turn: 'you', view: 'close' }],
    ['', "You tell him that it's all true, though.", { view: 'two' }],
    ['lv_pip2', "I did the rest of your round. You owe me a bun. You owe me about sixty buns.", { do: 'shrug', turn: 'you', view: 'close' }],
    ['lv_pip2', "You could be the best there's ever been, you know, if you could only not stop.", { do: 'nod', turn: 'you', view: 'close' }],
    ['', "It isn't even three o'clock when the wind gets up.", { view: null }],
  ]);
  d.move('lv_torvald', -7.8, 6.6); d.move('lv_pip2', -6, 7.6); d.move('lv_button', 13, 2);
  const live = []; let down = 0; const need = 12, more = () => { while (live.filter((e) => !e.dead).length < Math.min(5, need - down)) { const a = d.rnd() * 6.28; live.push(d.foe('wraith', Math.cos(a) * 11, -1 + Math.sin(a) * 10, { name: 'Something in the wind', hits: 2.5 })); } };
  more();
  yield d.goal('Quieten the wind down', { hint: 'Before it pulls somebody off a roof', count: () => [down, need], until: () => { for (const e of live) if (e.dead && !e.counted) { e.counted = true; down++; } if (down < need) more(); return down >= need; } });
  d.sweep();
  yield d.dark(['By the evening it has dropped again, and everybody brings their kites out.']);
  d.dusk(); d.place(4.8, -3.8); d.move('lv_pip2', 6.6, -4.6); d.move('lv_button', 3.4, -5); d.move('lv_torvald', -9, -8);
  yield d.say([
    ['lv_pip2', "Barnaby's roof is done. Half the ridge turned up. How did you even know about it?", { do: 'show', turn: 'you', view: 'two' }],
    ['', "You tell him that you sat down.", { view: 'two' }],
    ['lv_pip2', 'Do you ever worry that one day it will matter?', { do: 'lean', turn: 'you', view: 'close' }],
    ['', 'You ask him what will.', { view: 'two' }],
    ['lv_pip2', 'Being late.', { do: 'down', turn: 'you', view: 'close' }],
    ['', "You tell him to look at that one, the red one, quickly, before it goes behind the hill.", { view: 'two' }],
    ['', 'He looks. You both miss supper.', { view: null }],
  ]);
  yield d.dark(['You wake up in Haven.', "It's later than you thought."]);
}
