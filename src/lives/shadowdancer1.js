// The Midnight Crown, part one: Where Are Her Shoes? The Shadowdancer's life before this one, on the night of the ball. (What a dream is: src/sim/lives.js. How it is played: src/ui/dream.js.)
export const PLACE = { map: 'tarnish', look: 'gilded', name: 'The Summer Theatre', keep: [], houses: [[-14.8, -9], [-4.2, -17.4], [9.8, -15.8], [17.4, -3.6], [-17.8, 4.8]], clear: 0, start: [-3, 5], foes: ['tunnelbat'], trees: [],
  crowd: [['v_farmer_f', -8.2, -10.6, 'ual_Idle_Talking_Loop'], ['v_farmer_m', -7, -11.4, 'ual_Idle_Talking_Loop'], ['v_farmer_m', 12.6, 5.6, 'ual_Fixing_Kneeling'], ['v_elder_f', 4.8, -13, 'ual_Idle_Talking_Loop'], ['v_farmer_f', 6, -12.4, 'ual_Idle_Talking_Loop']],
  dress: {
    lines: [[[-14.8, 5.2, -7.2], [-4.2, 5.4, -15.4], 0.6, 11], [[-4.2, 5.4, -15.4], [9.8, 5.2, -13.8], 0.6, 12], [[9.8, 5.2, -13.8], [16.4, 5, -3.6], 0.6, 9]],
    props: [['banner', -9.2, -8.6, { h: 5, rot: 0.6, tint: 0x4a2a6a, tintBy: 0.85 }], ['banner', -0.6, -13, { h: 5, rot: 0.1, tint: 0xb0963a, tintBy: 0.8 }], ['banner', 6.4, -12.4, { h: 5, rot: -0.3, tint: 0x4a2a6a, tintBy: 0.85 }], ['banner', 13, -7, { h: 5, rot: -0.8, tint: 0xb0963a, tintBy: 0.8 }], ['lantern', -5.6, -5.4, { h: 1.9 }], ['lantern', 0.4, -8.2, { h: 1.9 }], ['lantern', 6.4, -6, { h: 1.9 }], ['bench', -10.6, 2.6, { w: 2.4, rot: 1.3 }], ['chest', -12, -3.4, { h: 0.8, rot: 0.7 }], ['chest', 11.8, -1.2, { h: 0.8, rot: -0.9 }]],
  } };
const plain = { robe: 0x4a3a5a, trim: 0xd8c08a, hair: 0x3a2a30, scale: 1 };
export const PEOPLE = {
  lv_oriel: { name: 'Madame Oriel', role: 'Runs the company', face: 'sg_dalia', look: plain, body: { model: 'n_sg_dalia', height: 1.76 }, at: [-0.4, 3.2] },
  lv_lisbet: { name: 'Lisbet', role: 'Your understudy', face: 'hs_ingrid', look: plain, body: { model: 'n_hs_ingrid', height: 1.68 }, at: [8.6, 2.6] },
  lv_fitch: { name: 'Fitch', role: 'Does the lamps', look: plain, body: { model: 'v_miner_m', height: 1.82, vary: 0x4a4a6a, varyK: 0.4 }, at: [5.6, -4] },
  lv_poet: { name: 'A poet', role: 'Has written you another one', look: plain, body: { model: 'v_farmer_m', height: 1.8, vary: 0x6a3a5a, varyK: 0.45 }, at: [-7.6, -3] },
  lv_dresser: { name: 'Mrs Pym', role: 'Sews everything', look: plain, body: { model: 'v_elder_f', height: 1.58 }, at: [-9.4, 4.4] },
};
export const BODIES = {};
export const TITLE = { small: 'The Midnight Crown', big: 'Where Are Her Shoes?' };
export const END = 'The Midnight Crown, part one';

/** What happens, in order. `d`: the director's hands (ui/dream.js). */
export function* story(d) {
  yield d.dark(['You fall asleep in Haven.', 'You wake up to applause. You were expecting it.']);
  yield d.say([
    ['', "You are the best dancer in the most beautiful city in the world. Nobody's ever told you so, because by the time they open their mouths you've already agreed with them.", { view: null }],
    ['lv_oriel', "There you are. The whole court's coming tonight. All of them, and somebody who I'm not allowed to say the name of.", { do: 'show', turn: 'you', view: 'two' }],
    ['', "You tell her that they're coming to see you, so it doesn't matter who they are.", { view: 'two' }],
    ['lv_oriel', "Yes. Well. Lisbet can't find her shoes again. That's the third pair this month. You don't know anything about it?", { do: 'think', turn: 'you', view: 'close' }],
    ['', "They're behind the big mirror. You tell her no.", { view: 'two' }],
    ['lv_oriel', "Go and warm up, then. And be nice to people, it's a big night for them as well.", { do: 'point', turn: 'you', view: 'close' }],
  ]);
  const talk = [['lv_poet', 'You may tell me what you thought of last night.', 'I cried! I walked into a door!'], ['lv_fitch', 'You were slow with the lamp in the second act, Fitch.', 'I was watching you. Sorry. Everybody was.'], ['lv_dresser', 'Is it finished? Is it perfect?', "I've been up for two nights. It's perfect. You could say thank you."], ['lv_lisbet', 'Lost something?', "My shoes. It's silly, I'm always so careful with them."]].map(([id, a, b]) => ({ id, a, b, t: -1 }));
  yield d.goal('Let everybody tell you how good you are', { hint: "It's a big night for them as well", spots: () => talk.filter((o) => o.t < 0).map((o) => d.at(o.id)), count: () => [talk.filter((o) => o.t > 1.8).length, 4], until: (dt) => {
    for (const o of talk) { if (o.t < 0) { const q = d.at(o.id); if (q && d.near(q[0], q[1], 2.5) && !talk.some((k) => k.t >= 0 && k.t < 3)) { o.t = 0; d.me(o.a); } } else { const t0 = o.t; o.t += dt; if (t0 < 1.8 && o.t >= 1.8) d.shout(o.id, o.b); } }
    return talk.every((o) => o.t > 4.8);
  } });
  d.place(0, 0.6); d.move('lv_oriel', -2.6, 5.4); d.move('lv_lisbet', 4.6, 5.2); d.move('lv_fitch', 6.8, -1.6);
  yield d.say([
    ['lv_oriel', 'The last dance, please, from the top. Eight marks. And could we all watch, because one day somebody else may have to do it.', { do: 'show', turn: 'you', view: 'two' }],
    ['', "You tell her that nobody else will ever have to do it.", { view: 'two' }],
  ]);
  const marks = [[2.6, -1.8], [-1.6, -3.6], [-4.4, -0.8], [-1.8, 2.6], [2.8, 3], [4.4, 0], [1.4, -3.8], [0, 0]]; let step = 0; const says = { 2: ['lv_lisbet', "It's left foot, and then it turns..."], 4: ['lv_fitch', 'Look at that. Just look at it.'], 6: ['lv_lisbet', '...and then she lets go. I see.'] };
  yield d.goal('Dance the last dance', { hint: 'From mark to mark, and do not look down', spots: () => (step < marks.length ? [marks[step]] : []), count: () => [step, marks.length], until: () => { const m = marks[step]; if (m && d.near(m[0], m[1], 1.7)) { step++; if (says[step]) d.shout(...says[step]); } return step >= marks.length; } });
  d.move('lv_lisbet', 2.6, 2.8); d.move('lv_oriel', -2.6, 2.6); d.place(0, 0.4);
  yield d.say([
    ['lv_lisbet', "How do you do the turn at the end? I've tried it a hundred times at home. I always fall over the cat.", { do: 'lean', turn: 'you', view: 'two' }],
    ['', "You tell her that some people have it, and that some people have a cat.", { view: 'two' }],
    ['lv_lisbet', "That's funny. I'm going to tell him you said that.", { do: 'laugh', turn: 'you', view: 'close' }],
    ['', "She means it. That's what is so annoying about her.", { view: null }],
    ['lv_fitch', "Um. I've lit the big lamps, and there was something living in them.", { do: 'point', view: 'close' }],
  ]);
  d.move('lv_lisbet', -7.8, 6); d.move('lv_fitch', 8.8, 3.4); d.move('lv_oriel', -9, 4.6);
  const live = []; let down = 0; const need = 12, more = () => { while (live.filter((e) => !e.dead).length < Math.min(5, need - down)) { const a = d.rnd() * 6.28; live.push(d.foe('tunnelbat', Math.cos(a) * 11, -1 + Math.sin(a) * 10, { name: ['A bat', 'A bigger bat', "A bat in somebody's wig", 'The one that bit Fitch'][Math.floor(d.rnd() * 4)], hits: 2.5 })); } };
  more();
  yield d.goal('Get the bats off the stage', { hint: "Gracefully, there are people watching", count: () => [down, need], until: () => { for (const e of live) if (e.dead && !e.counted) { e.counted = true; down++; } if (down < need) more(); return down >= need; } });
  d.sweep(); d.dusk(); d.move('lv_poet', -3.4, -8.2); d.move('lv_dresser', 3.4, -8.4); d.move('lv_fitch', 5.2, -7.6); d.move('lv_oriel', -5.4, -7); d.move('lv_lisbet', 0.4, -9.4);
  yield d.dark(["And then it's eleven o'clock at night, and there isn't one empty seat."]);
  d.place(0, -2.4);
  yield d.say([
    ['', "You've never danced like this. When you come to the end nobody makes a sound, and then all of them stand up at once.", { view: null }],
    ['', "In the front row there's somebody with a crown on, crying. You're quite sure that you see their mouth move. It looks as if they're wishing for something.", { view: null }],
    ['', "You don't bow yet. You turn round to the mirror first, because you want to see your own face while they clap. It lasts for a good long time.", { view: null }],
    ['', "It's still lasting.", { view: null }],
    ['lv_poet', 'I cried! I walked into a door!', { do: 'wave', view: 'close' }],
    ['', "You turn round and you bow. They clap, and somebody laughs, high up on the left, and a glove falls off the balcony.", { view: null }],
    ['', "They clap. Somebody laughs, high up on the left. A glove falls off the balcony.", { view: null }],
    ['lv_poet', 'I cried! I walked into a door!', { do: 'wave', view: 'close' }],
    ['', "You look for Lisbet. She's in the front row, in her stockings, with her hands together, and she isn't blinking.", { view: null }],
    ['', "The clock says midnight. You wait for it to say something else.", { view: null }],
  ]);
  yield d.dark(['You wake up in Haven.', 'You listen until you can hear a clock.']);
}
