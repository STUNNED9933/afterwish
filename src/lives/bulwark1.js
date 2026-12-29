// The Wall at World's End, part one: What's Your Name? The Bulwark's life before this one, in its first week. (What a dream is: src/sim/lives.js. How it is played: src/ui/dream.js.)
export const PLACE = { map: 'charwick', look: 'forest', name: "The Wall at World's End", keep: [], houses: [[-17, -4.6], [17.4, -3.8], [-13.6, 13.4]], clear: 0, start: [-1.6, 6],
  crowd: [],
  dress: {
    wall: { z: -15.5, from: -40, to: 40, gap: 3.1, scale: 1.75 }, hush: { z: -34, deep: 34 }, gate: [0, -15.5, 5.6, 5.8],
    props: [['banner', -6.6, -12.4, { h: 5, tint: 0x3a5a8a, tintBy: 0.75 }], ['banner', 6.6, -12.4, { h: 5, tint: 0x3a5a8a, tintBy: 0.75 }], ['firepit', -4.4, -11.8, { h: 2.2 }], ['firepit', 4.4, -11.8, { h: 2.2 }], ['bench', -9.6, 1.6, { w: 2.4, rot: 1.2 }], ['dummy', 9.4, 5.4, { h: 2, rot: -1 }], ['dummy', 11, 3.2, { h: 2, rot: -1.3 }], ['chest', -11, -2, { h: 0.9, rot: 0.9 }]],
  } };
export const PEOPLE = {
  lv_captain: { name: 'Captain Aldous', role: 'Keeper of the gate', face: 'cw_bran', look: { robe: 0x5a6070, trim: 0xb0b8c8, hair: 0x2a2420, scale: 1 }, body: { model: 'n_cw_bran', height: 1.9 }, at: [6.4, 1.4] },
  lv_gorran: { name: 'Gorran', role: 'Knight of the wall', face: 'wb_corrin', look: { robe: 0x4a4e58, trim: 0x8a8a90, hair: 0x9a9a98, scale: 1 }, body: { model: 'n_wb_corrin', height: 1.84 }, at: [1.2, 4.4] },
  lv_bette: { name: 'Bette', role: 'Knight of the wall', face: 'la_ilse', look: { robe: 0x7a6a50, trim: 0xb08a50, hair: 0xd8d4cc, scale: 0.98 }, body: { model: 'n_la_ilse', height: 1.72 }, at: [3.6, 6.6] },
  lv_tessa: { name: 'Tessa', role: 'From the bakery', face: 'lr_mirren', look: { robe: 0x9a7ab0, trim: 0xf0e8d8, hair: 0x6a3a30, scale: 0.96 }, body: { model: 'n_lr_mirren', height: 1.66 }, at: [13, 13] },
};
export const BODIES = { dm_bette: { model: 'n_la_ilse', height: 1.72 } };
export const TITLE = { small: "The Wall at World's End", big: "What's Your Name?" };
export const END = "The Wall at World's End, part one";

/** What happens, in order. `d`: the director's hands (ui/dream.js). */
export function* story(d) {
  yield d.dark(['You fall asleep in Haven.', "You wake up in armour that doesn't quite fit, and you're so proud of it that you slept in it."]);
  yield d.say([
    ['', "There's a yard, and a very old wall. Three knights are left to guard it, and since last week there's you.", { view: null }],
    ['lv_gorran', "Good morning! Look at you, all polished. You must be the new one. What's your name?", { do: 'wave', turn: 'you', view: 'two' }],
    ['', 'You tell him. You told him yesterday as well, and the day before that.', { view: 'two' }],
    ['lv_gorran', "That's a lovely name. I'm going to remember that one.", { do: 'nod', turn: 'you', view: 'close' }],
    ['lv_bette', "He says that every morning. I'm Bette, if we're doing names again. Come on, shield up, I want to see what they've sent us.", { do: 'show', turn: 'you', view: 'close' }],
  ]);
  d.move('lv_gorran', -7.6, 3.4); d.move('lv_bette', 30, 30);
  const bette = d.foe('grunt', 5, 2, { name: 'Bette', body: 'dm_bette', hits: 1e6 }), n0 = d.parried();
  yield d.goal("Turn Bette's blows aside", { key: 'parry', hint: 'Three times, just as each one lands', count: () => [d.parried() - n0, 3], until: () => d.parried() - n0 >= 3 });
  d.sweep(); d.move('lv_bette', bette.x, bette.z); d.move('lv_captain', 7.4, 5.6); d.move('lv_tessa', 9.4, 7.2);
  yield d.say([
    ['lv_bette', "How are you not flinching? I've been at this for nineteen years and I still shut my eyes.", { do: 'show', turn: 'you', view: 'two' }],
    ['', 'You say that you like it. Somebody swings, and it stops at you, and whoever is behind you never even has to know.', { view: 'two' }],
    ['lv_bette', 'Hm. You keep hold of that. I mean it, there will be days when you want it.', { do: 'nod', turn: 'you', view: 'close' }],
    ['lv_tessa', "Four loaves, Captain, and the burnt one's for Gorran, because he always asks for it.", { do: 'wave', view: 'close' }],
    ['lv_captain', "That's very kind of you. Have you been baking here long?", { do: 'nod', view: 'close' }],
    ['lv_tessa', 'All my life, sir.', { do: 'down', view: 'close' }],
    ['', 'He pays her. She looks at the coins for a bit too long, and then she thanks him and goes back down the hill.', { view: null }],
    ['lv_bette', "Please don't ask him about it. Take the bread up for us, would you? The captain's got the gate tonight and he likes to have somebody there.", { do: 'lean', turn: 'you', view: 'close' }],
  ]);
  d.move('lv_tessa', 34, 34); d.move('lv_captain', 1.6, -12.4);
  yield d.goal('Take the bread up to the gate', { hint: 'The captain is there already', until: () => d.near(0, -9.6, 3.4), at: [0, -9.6] });
  d.move('lv_gorran', 34, 30); d.move('lv_bette', 30, 34);
  yield d.dark(['The sun goes down.']);
  d.dusk(); d.place(-0.6, -9.8);
  yield d.say([
    ['lv_captain', 'You must have wondered what was behind it. The people in the valley think that we have a dragon, and we let them.', { do: 'show', turn: 'you', view: 'two' }],
    ['lv_captain', "It's called the Hush, and it eats what people remember. If it got down to the farms they would forget how to plough, and then they would forget who their children are.", { do: 'down', turn: 'you', view: 'close' }],
    ['', 'You ask him why nobody has killed it.', { view: 'two' }],
    ['lv_captain', "We've tried, and it doesn't take any notice. But it does get full. So every night one of us stands here and lets it have a year, and then it sleeps until the next one.", { do: 'lean', turn: 'you', view: 'close' }],
    ['', 'You ask him a year of what.', { view: 'two' }],
    ['lv_captain', "Of mine, tonight. It's all right, I've already picked one.", { do: 'nod', turn: 'you', view: 'close' }],
    ['lv_captain', "Bits of it get impatient and come out early, though, and I can't do it if I'm being knocked about. Could you stand in front of me?", { do: 'show', turn: 'you', view: 'two' }],
  ]);
  d.move('lv_captain', 0, -8.6);
  const R = 5.5, need = 38, live = []; let held = 0, off = 0, half = false;
  const more = () => { while (live.filter((e) => !e.dead).length < (held > need * 0.6 ? 5 : 3)) { const e = d.foe('unnamed', (d.rnd() - 0.5) * 4, -14.5 + d.rnd(), { name: 'A bit of the Hush', hits: 3 }); live.push(e); } };
  yield d.goal('Stand with the captain', { hint: 'It only goes on while you are beside him', ring: [0, -8.6, R], bar: () => held / need, until: (dt) => {
    if (d.near(0, -8.6, R)) { held += dt; off = 0; } else { off += dt; if (off > 2) { off = -5; d.shout('lv_captain', "Come back, please! It won't take it while I'm looking for you!"); } }
    if (!half && held > need / 2) { half = true; d.shout('lv_captain', "That's about half of it. I'm all right, carry on!"); }
    if (held < need - 1) more(); return held >= need;
  } });
  d.sweep();
  yield d.dark(['It goes quiet a little before morning.']);
  d.dawn(); d.place(-1.8, -7.4); d.move('lv_captain', 0.6, -9); d.move('lv_bette', 2.6, -6.6); d.move('lv_gorran', 30, 34);
  yield d.say([
    ['', 'The captain is leaning on the gate. He looks as if he has slept very well.', { view: 'two' }],
    ['lv_captain', 'Is it over? Did anything get past?', { do: 'lean', turn: 'you', view: 'close' }],
    ['', 'You tell him that nothing got past.', { view: 'two' }],
    ['lv_captain', "Good. That's really good, well done.", { do: 'nod', turn: 'you', view: 'close' }],
    ['lv_captain', "I'm so sorry, I'm sure that I ought to know this. What's your name?", { do: 'lean', turn: 'you', view: 'close' }],
    ['', "It takes you a moment, but you tell him.", { view: 'two' }],
    ['lv_bette', "It was this year that he gave it, so that's you, and the new roof, and my birthday. He'll be ever so polite to you for a while, and then he'll be himself again.", { do: 'down', turn: 'you', view: 'close' }],
    ['lv_bette', "We write it in the book the evening before, whatever we're going to be sorriest about, so that somebody still knows. Go on and read it, he wouldn't mind.", { do: 'show', turn: 'you', view: 'two' }],
    ['', 'You read what he wrote last night. "The new one laughs at all of Gorran\'s jokes, and nobody has done that for years. I wanted to see how that turned out."', { view: 'two' }],
  ]);
  d.move('lv_gorran', 1.6, 4.6); d.move('lv_captain', 34, 30); d.place(-1.4, 6); d.move('lv_bette', 4.8, 7);
  yield d.say([
    ['lv_gorran', "Good morning! Look at you, all polished. You must be the new one. What's your name?", { do: 'wave', turn: 'you', view: 'two' }],
    ['', 'You tell him as if nobody had ever asked you before.', { view: 'two' }],
    ['lv_gorran', "That's a lovely name. I'm going to remember that one.", { do: 'nod', turn: 'you', view: 'close' }],
  ]);
  yield d.dark(['You wake up in Haven.', "You say your own name out loud, just to check. It's still there."]);
}
