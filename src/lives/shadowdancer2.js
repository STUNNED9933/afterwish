// The Midnight Crown, part two: Left Foot, Then It Turns. The same night as part one, and it is still going. (What a dream is: src/sim/lives.js. How it is played: src/ui/dream.js.)
export const PLACE = { map: 'tarnish', look: 'gilded', name: 'The Ball, Still', keep: [], houses: [[-14.8, -9], [-4.2, -17.4], [9.8, -15.8], [17.4, -3.6], [-17.8, 4.8]], clear: 0, start: [0, -1.6], foes: ['wraith'], trees: [],
  crowd: [['v_elder_f', -9, -7.6, 'ual_Dance_Loop', { vary: 0x7a2a4a, varyK: 0.5 }], ['v_elder_m', -7.8, -8.6, 'ual_Dance_Loop', { vary: 0x2a2a5a, varyK: 0.5 }], ['la_ansel', 8.6, -7.4, 'ual_Dance_Loop', { vary: 0x5a4a8a, varyK: 0.4 }], ['cw_hesta', 9.7, -6.4, 'ual_Dance_Loop', { vary: 0xb08a3a, varyK: 0.45 }], ['cw_hesta', -9.6, -3, 'ual_Idle_Talking_Loop', { vary: 0x4a2a7a, varyK: 0.5 }], ['la_wend', -9.8, -1.8, 'ual_Idle_Talking_Loop'], ['v_elder_m', -8.4, 7, 'ual_Dance_Loop', { vary: 0x8a6a2a, varyK: 0.45 }], ['la_ansel', -7.2, 7.8, 'ual_Dance_Loop', { vary: 0x7a2a3a, varyK: 0.45 }], ['v_elder_f', 5.6, 8.6, 'ual_Dance_Loop', { vary: 0x2a4a7a, varyK: 0.5 }], ['hs_arne', 4.4, 9.2, 'ual_Dance_Loop', { vary: 0x3a2a4a, varyK: 0.4 }]],
  dress: {
    lines: [[[-14.8, 5.2, -7.2], [-4.2, 5.4, -15.4], 0.6, 11], [[-4.2, 5.4, -15.4], [9.8, 5.2, -13.8], 0.6, 12], [[9.8, 5.2, -13.8], [16.4, 5, -3.6], 0.6, 9]],
    props: [['banner', -9.2, -8.6, { h: 5, rot: 0.6, tint: 0x4a2a6a, tintBy: 0.85 }], ['banner', -0.6, -13, { h: 5, rot: 0.1, tint: 0xb0963a, tintBy: 0.8 }], ['banner', 6.4, -12.4, { h: 5, rot: -0.3, tint: 0x4a2a6a, tintBy: 0.85 }], ['banner', 13, -7, { h: 5, rot: -0.8, tint: 0xb0963a, tintBy: 0.8 }], ['lantern', -5.6, -5.4, { h: 1.9 }], ['lantern', 6.4, -6, { h: 1.9 }], ['bench', -10.6, 2.6, { w: 2.4, rot: 1.3 }], ['chest', 10.6, 6.2, { h: 0.8, rot: 0.7 }]],
    ball: { size: 27 }, shafts: [[-6, -6.5, 2.2, 0.26], [0.4, -9.2, 2.4, 0.04], [6.6, -7, 2.2, -0.24], [-10, -1, 1.8, 0.34]], mirror: { x: 8.2, z: 2.6, rot: -0.75, w: 3.2, h: 4.4 }, fires: [[-6.4, -2.2, 0.3, 0.5], [-5, -5, 0.3, 0.5], [-2, -6.4, 0.3, 0.5], [1.4, -6.5, 0.3, 0.5], [4.4, -5.6, 0.3, 0.5], [6.3, -3, 0.3, 0.5]],
  } };
const plain = { robe: 0x4a3a5a, trim: 0xd8c08a, hair: 0x3a2a30, scale: 1 };
export const PEOPLE = {
  lv_oriel: { name: 'Madame Oriel', role: 'Runs the company', face: 'sg_dalia', look: plain, body: { model: 'n_sg_dalia', height: 1.76 }, at: [-5.4, -6.4] },
  lv_lisbet: { name: 'Lisbet', role: 'Your understudy', face: 'hs_ingrid', look: plain, body: { model: 'n_hs_ingrid', height: 1.68 }, at: [0.4, -8.6] },
  lv_fitch: { name: 'Fitch', role: 'Does the lamps', look: plain, body: { model: 'v_miner_m', height: 1.82, vary: 0x4a4a6a, varyK: 0.4 }, at: [5.6, -6.8] },
  lv_poet: { name: 'A poet', role: 'Has written you another one', look: plain, body: { model: 'n_la_corin', height: 1.8, vary: 0x6a3a7a, varyK: 0.45 }, at: [-2.8, -8.2] },
  lv_dresser: { name: 'Mrs Pym', role: 'Sews everything', look: plain, body: { model: 'v_elder_f', height: 1.58 }, at: [3.2, -8.2] },
};
export const BODIES = {};
export const TITLE = { small: 'The Midnight Crown', big: 'Left Foot, Then It Turns' };
export const END = 'The Midnight Crown, part two';

/** A dance: each mark in its turn, and quickly enough, or it begins again. `quick`: seconds a mark. */
function dance(d, goal, hint, marks, quick, says = {}) {
  let step = 0, t = 0, told = false; const lit = (k) => d.spotlight(quick < 4 ? 0.95 - 0.35 * k : 0.7, 0.3 + 0.34 * k * (quick < 4 ? 1 : 0.2)); lit(0); // (2.111.4) one light in the whole room, and it opens as the dance gets better
  return d.goal(goal, { hint, bare: true, dance: true, do: () => ['walk', step ? 'Right-click the next light before the bar runs out' : 'Right-click the light to begin'], spots: () => (step < marks.length ? [marks[step]] : []), count: () => [step, marks.length], bar: () => (step ? 1 - t / quick : 1), until: (dt) => {
    const m = marks[step]; if (step) t += dt; if (m && d.near(m[0], m[1], 1.7)) { step++; t = 0; lit(step / marks.length); d.mark(m[0], m[1], step, marks.length); d.cheer(m[0], m[1], step === marks.length); if (step === marks.length) { d.flash(); d.shake(0.22); d.slow(0.5); d.spotlight(0); } if (says[step]) d.shout(...says[step]); } else if (step && t > quick) { step = 0; t = 0; d.miss(); d.shake(0.12); lit(0); d.me(told ? 'Again.' : 'No. Too slow. Again.'); told = true; }
    return step >= marks.length;
  } });
}
/** What happens, in order. `d`: the director's hands (ui/dream.js). */
export function* story(d) {
  const you = { spot: [0, -1.2], view: 'two' }, hall = { spot: [0, -5.6], view: 'two' }; // near enough to see whose night it is
  d.night(); d.warm(0.75); d.clap(true);
  yield d.dark(['You fall asleep in Haven.', "You wake up to applause. It's the same applause."]);
  yield d.say([
    ['', "The clock says midnight. It's been saying so for quite some time.", { ...you, fx: 'midnight' }],
    ['', "They clap. Somebody laughs, high up on the left. A glove falls off the balcony. It's a very nice glove, and you've started to hate it.", hall],
    ['', "You're the only one who's noticed. You were looking at yourself when it happened, and it must have gone straight past you.", you],
  ]); d.glove(-3, -3.4); d.view(0, -4.6, 0.72);
  const talk = [['lv_poet', 'Stop that. Look at me. What day is it?', 'I cried! I walked into a door!'], ['lv_fitch', "Fitch. Fitch! It's me!", 'I was watching you. Sorry. Everybody was.'], ['lv_dresser', 'Mrs Pym, please. I tore the sleeve. I did it on purpose.', "It's perfect. You could say thank you."], ['lv_lisbet', 'Lisbet?', '...']].map(([id, a, b]) => ({ id, a, b, t: -1 }));
  yield d.goal('Get somebody to look at you', { bare: true, hint: "It has never been difficult before", spots: () => talk.filter((o) => o.t < 0).slice(0, 1).map((o) => d.at(o.id)), count: () => [talk.filter((o) => o.t > 1.8).length, 4], until: (dt) => {
    for (const o of talk) { if (o.t < 0) { const q = d.at(o.id); if (q && d.near(q[0], q[1], 2.5) && !talk.some((k) => k.t >= 0 && k.t < 3)) { o.t = 0; d.me(o.a); } } else { const t0 = o.t; o.t += dt; if (t0 < 1.8 && o.t >= 1.8) d.shout(o.id, o.b); } }
    return talk.every((o) => o.t > 4.8);
  } }); d.view(0, 0, 0);
  yield d.dark(['You shout. You put out all the lamps, and they light themselves again. You sit in the King\'s lap and take his crown off, and he claps.', 'You try being very sorry, which is new. That doesn\'t work either.', 'You count by the glove. When you get to nine thousand you stop counting.']);
  d.place(0, -1.2);
  yield d.say([
    ['', "So you dance, because there's nothing else to do. You don't do it well. Who would know?", you],
  ]); d.view(0, -0.4, 0.66);
  const last = [[2.6, -1.8], [-1.6, -3.6], [-4.4, -0.8], [-1.8, 2.6], [2.8, 3], [4.4, 0], [1.4, -3.8], [0, 0]];
  yield dance(d, 'Dance the last dance, more or less', "Nobody's looking", last, 9);
  d.glove(-3, -3.4);
  yield d.say([
    ['', 'They clap. Somebody laughs, high up on the left.', { ...hall, fx: 'midnight' }],
    ['', "It was bad. Your hands were late and you cheated the turn. They clapped exactly as much as they did when it was the best you had ever done, and that upsets you far more than you were ready for.", you],
    ['', "You go back to the first mark. It isn't for them this time. You just can't leave it like that.", you],
  ]); d.view(0, -0.4, 0.66);
  yield dance(d, 'Do it properly', 'Keep moving. If you are late, it begins again', [...last.slice(0, 7), [-3, -2.6], [-3.4, 1.8], [0.4, 3.6], [3.8, 1.4], [0, 0]], 2.3, { 5: ['lv_fitch', '...is that...'], 9: ['lv_dresser', 'Oh, look at that sleeve.'] });
  d.clap(false); d.still(true); d.place(0, -3.4);
  yield d.say([
    ['', 'Nobody claps.', { spot: [0, -3.4], view: 'two' }],
    ['', "It's so quiet that you can hear the lamps. And then somebody breathes in, as if they've been under water.", hall],
    ['lv_fitch', "My hands hurt. Why do my hands hurt? What time is it? Why can't I...", { do: 'down', turn: 'you', view: 'close' }],
    ['lv_poet', "I don't know how I got here. I don't know how long I've been... Please, does anybody know how long?", { do: 'no', turn: 'you', view: 'close' }],
    ['', "They're terrified, all of them, all at once. You've never seen an audience look like that. You do the only thing you know how to do, and you put your arms up.", { view: 'two', fx: 'wake' }],
    ['lv_dresser', "Oh, it's all right, everybody. Look. It's only the last dance.", { do: 'show', turn: 'you', view: 'close' }],
    ['lv_lisbet', "Did I miss the end? I'm so sorry, I was looking for my...", { do: 'lean', turn: 'you', view: 'close' }],
  ]);
  d.clap(true); d.still(false); d.glove(-3, -3.4);
  yield d.say([
    ['', "The clock says midnight. They clap. Somebody laughs, high up on the left.", { ...hall, fx: 'midnight' }],
  ]);
  yield d.dark(['It was less than a minute.', "It's the first minute that there's been for years."]);
  d.place(0, 1);
  yield d.say([
    ['', "You do it again the next night, or whatever it is. You do it better. And this time the night doesn't like it.", { spot: [0, 1], view: 'two' }],
    ['', "It comes up between the boards like smoke, in the shape of people clapping. It wants everything back the way it was.", { spot: [0, 1], view: 'two', fx: 'smoke' }],
  ]); d.clap(false); d.still(true); d.view(0, 0, 0.8);
  d.colour(); d.smoke(1); d.warm(0); d.shake(0.35);
  const live = [], need = 14, cries = [[3, ['lv_poet', "There's something behind you! I'm not being poetic!"]], [7, ['lv_oriel', "Nobody leave their seats! It's all in hand!"]], [11, ['lv_fitch', "I'll get the lamps! I can do the lamps!"]]]; let down = 0;
  const more = () => { while (live.filter((e) => !e.dead).length < Math.min(6, need - down)) { const a = d.rnd() * 6.28; live.push(d.foe('wraith', Math.cos(a) * 11, -1 + Math.sin(a) * 9, { name: ['The same night', 'The same night again', 'More of the same'][Math.floor(d.rnd() * 3)], hits: 2.6 })); } }; more();
  yield d.goal("Don't let it have them back", { hint: "They're awake for as long as you're better than it is", count: () => [down, need], until: () => { for (const e of live) if (e.dead && !e.counted) { e.counted = true; down++; d.shake(0.1); if (down >= need) { d.slow(0.9); d.flash(); d.smoke(0); d.warm(0.75); } else d.smoke(1 - 0.5 * down / need); } while (cries.length && down >= cries[0][0]) d.shout(...cries.shift()[1]); if (down < need) more(); return down >= need; } });
  d.sweep(); d.move('lv_oriel', -2.4, 0.4); d.place(0, 1.6);
  yield d.say([
    ['lv_oriel', "How long was that?", { do: 'lean', turn: 'you', view: 'two' }],
    ['', "You tell her two minutes. It's twice as long as last time.", { view: 'two' }],
    ['lv_oriel', "And how long have we been here? No. Don't. I can see it in your face. You used to be such a good liar.", { do: 'think', turn: 'you', view: 'close' }],
    ['lv_oriel', "It isn't a dance for one, you know. There are two parts in it. There always were. You've only ever done yours.", { do: 'show', turn: 'you', view: 'close' }],
  ]);
  d.clap(true); d.still(false); d.glove(-3, -3.4);
  yield d.say([
    ['', "The clock says midnight. She claps.", { spot: [-2.4, 0.4], view: 'close', fx: 'midnight' }],
  ]);
  d.move('lv_oriel', -5.4, -6.4);
  yield d.say([
    ['', "You don't know Lisbet's part. You've stood next to it for four years, and you never once looked.", you],
    ['', "But she practised it in front of the big mirror, every night after you had gone home. The floor's worn down where she stood.", { spot: [8.2, 2.6], view: 'two' }],
  ]);
  d.view(4, 1, 0.66);
  let there = false; yield d.goal('Go behind the big mirror', { bare: true, hint: "You know the way. You've hidden enough things there", spots: () => [[9.6, 4]], until: () => (there = there || d.near(9.6, 4, 1.8)) });
  yield d.say([
    ['', 'Left foot, and then it turns. You can see it in the boards, as plain as writing. In one corner the scratches go all wrong, and that must be the cat.', { spot: [9, 3.6], view: 'two' }],
    ['', "She was good. She was really good. You think that you've probably known it for a while, and that it's why there are three pairs of shoes back here.", { spot: [9, 3.6], view: 'close' }],
    ['', 'You pick them up.', { spot: [9, 3.6], view: 'close' }],
  ]); d.view(0.6, -0.2, 0.66);
  yield dance(d, "Dance Lisbet's part", 'Left foot, and then it turns', [[5, 3.6], [2.4, 1.2], [3.4, -2.2], [0.2, -4], [-3.2, -3], [-2, 0.4], [-4.4, 2.4], [-1, 3.8], [1.8, 2.6], [0.4, -0.6]], 2.3, { 4: ['lv_oriel', "That's not your part. That's..."], 8: ['lv_fitch', "That's Lisbet's!"] });
  d.clap(false); d.still(true); d.move('lv_lisbet', 1.6, 1.8); d.place(-0.6, 2.2);
  yield d.say([
    ['lv_lisbet', "That's mine. That's my bit, you were doing my bit! You even did the thing with the hand, I didn't think that anybody had ever...", { do: 'laugh', turn: 'you', view: 'two' }],
    ['lv_lisbet', 'Oh! My shoes! All of them! Where were they?', { do: 'show', turn: 'you', view: 'close' }],
    ['', "You could say Fitch found them. You've got it all ready. She would believe you, she would thank him, and it would be so easy.", { view: 'two' }],
    ['', 'You tell her that it was you. All three pairs.', { view: 'two' }],
    ['lv_lisbet', 'You? But why? What did I do?', { do: 'think', turn: 'you', view: 'close' }],
    ['', "There's one answer to that, and it's a very small and ugly one, and you get as far as opening your mouth.", { view: 'close' }],
  ]);
  d.clap(true); d.still(false); d.glove(-3, -3.4);
  yield d.say([
    ['', "The clock says midnight. She's got her hands together. She isn't blinking.", { spot: [1.6, 1.8], view: 'close', fx: 'midnight' }],
    ['', "So you put the shoes down next to her feet, very neatly, with the toes together. You'll tell her tomorrow. You have to dance it better than that first, and it has to be long enough for you to say it.", { spot: [0.4, 2], view: 'two' }],
    ['', 'You go back to the first mark.', { spot: [-0.6, 2.2], view: 'two' }],
  ]);
  yield d.dark(['You wake up in Haven.', "It's morning. You had forgotten how good that is."]);
}
