// The Angel of War, part one: Ten Minutes. The Dawnwing's life before this one, on a quiet morning. (What a dream is: src/sim/lives.js. How it is played: src/ui/dream.js.)
const GATE = [0, -11.4];
export const PLACE = { map: 'mistcup', look: 'dawnglade', name: 'The Temple above the Clouds', keep: [], houses: [[-17.6, 5.4], [18, 5.8]], clear: 0, start: [-1.6, 4.4], foes: ['colossus'],
  crowd: [['v_farmer_m', -10.4, -6.6, 'ual_Idle_FoldArms_Loop'], ['v_farmer_f', 10.6, -6.4, 'ual_Idle_FoldArms_Loop']],
  dress: {
    props: [['skygate', 0, -15.4, { h: 8.6 }], ['courtpillar', -7.6, -12.2, { h: 6 }], ['courtpillar', 7.6, -12.2, { h: 6 }], ['courtpillar', -12, -4, { h: 5.4 }], ['courtpillar', 12, -4, { h: 5.4 }], ['banner', -4.8, -13.4, { h: 5, rot: 0.1, tint: 0xd8a030, tintBy: 0.85 }], ['banner', 4.8, -13.4, { h: 5, rot: -0.1, tint: 0xd8a030, tintBy: 0.85 }],
      ['dummy', 8.8, 3.4, { h: 2, rot: -1 }], ['dummy', 10.2, 1.4, { h: 2, rot: -1.2 }], ['bench', -9.2, 2.2, { w: 2.4, rot: 1.2 }]],
  } };
const plain = { robe: 0xc89030, trim: 0xf0ead8, hair: 0x6a4a2a, scale: 1 };
export const PEOPLE = {
  lv_merle: { name: 'Captain Merle', role: 'Has thirty-nine good guards', face: 'la_wend', look: plain, body: { model: 'n_la_wend', height: 1.78, vary: 0xc89030, varyK: 0.4 }, at: [1.2, 2.4] },
  lv_anton: { name: 'Anton', role: 'New. Very keen', face: 'sg_nilo', look: plain, body: { model: 'n_sg_nilo', height: 1.74, vary: 0xc89030, varyK: 0.35 }, at: [5.2, 4.2] },
};
export const BODIES = { dm_guard1: { model: 'n_sg_tavi', height: 1.74, vary: 0xc89030, varyK: 0.35 }, dm_guard2: { model: 'n_wb_tam', height: 1.76, vary: 0xc89030, varyK: 0.35 }, dm_guard3: { model: 'n_hs_sunna', height: 1.72, vary: 0xc89030, varyK: 0.35 } };
export const TITLE = { small: 'The Angel of War', big: 'Ten Minutes' };
export const END = 'The Angel of War, part one';

/** What happens, in order. `d`: the director's hands (ui/dream.js). */
export function* story(d) {
  yield d.dark(['You fall asleep in Haven.', "You wake up on a roof, and you're bored."]);
  yield d.say([
    ['', 'There are forty winged guards in the temple above the clouds. Thirty-nine of them are having breakfast.', { view: null }],
    ['lv_merle', "Thank you for coming down. You were frightening the pigeons.", { do: 'wave', turn: 'you', view: 'two' }],
    ['', "You ask her if anything's attacked yet.", { view: 'two' }],
    ['lv_merle', "No. Nothing's attacked since the spring, and that was a goat.", { do: 'no', turn: 'you', view: 'close' }],
    ['', 'You tell her that it was a very good goat.', { view: 'two' }],
    ['lv_merle', "The new ones want to train with you. I told them not to. Could you leave them their eyebrows, at least?", { do: 'show', turn: 'you', view: 'close' }],
  ]);
  const three = [['dm_guard1', 6, -2], ['dm_guard2', 7.6, 0.6], ['dm_guard3', 5.4, 3]].map(([body, x, z], i) => d.foe('grunt', x, z, { name: ['Leo', 'Bertram', 'Sunna'][i], body, hits: 5, floor: 0.25 })), said = ['Ow! Again!', "I didn't even SEE that!", 'I yield! I yielded before you started!']; let n = 0; d.move('lv_anton', 9.4, 5.6);
  yield d.goal('Train with the new ones', { hint: 'All three at once. They asked', count: () => [n, 3], until: () => { for (const e of three) if (d.down(e)) { if (!e.counted) { e.counted = true; d.shout('lv_anton', ['Leo is out!', 'Bertram is out!', "That's all of them! In one go!"][n]); n++; } d.hold(e, 2); } return n >= 3; } });
  d.sweep(); d.place(-1, 2.4); d.move('lv_merle', 1.4, 1); d.move('lv_anton', 2.6, 3.6);
  yield d.say([
    ['lv_anton', "How do you do that? You're never frightened. I'm frightened of Bertram.", { do: 'lean', turn: 'you', view: 'two' }],
    ['', 'You think about it. You tell him that you keep hoping you will be.', { view: 'two' }],
    ['lv_merle', "Listen, please, both of you. Everybody else is up at the shrine until noon, so you've got the gate. There's a town under that gate, and they're having a wedding. All that you have to do is stand there.", { do: 'point', turn: 'you', view: 'close' }],
    ['', 'You tell her that you can stand.', { view: 'two' }],
    ['lv_merle', "I know that you can. I'm asking you whether you will.", { do: 'lean', turn: 'you', view: 'close' }],
  ]);
  d.move('lv_merle', 40, 40); d.move('lv_anton', 3.4, -10.2); let held = 0, off = 0; const need = 15, thoughts = [[0.15, 'Nothing.'], [0.45, 'Still nothing. I can hear the band, though.']];
  yield d.goal('Stand at the gate', { hint: "It isn't difficult", ring: [...GATE, 3.6], bar: () => held / need, until: (dt) => {
    if (d.near(...GATE, 3.6)) { held += dt; off = 0; } else if (held > 0) { off += dt; if (off > 2) { off = -5; d.shout('lv_anton', "Where are you going? We're meant to be standing!"); } }
    while (thoughts.length && held / need > thoughts[0][0]) d.me(thoughts.shift()[1]); return held >= need;
  } });
  yield d.say([
    ['', "On the other side of the valley, a hill gets up.", { view: null }],
    ['lv_anton', "That's not a hill. That's not a hill! It's all right, it's going the other way. It isn't coming here. We just have to stay at the gate.", { do: 'point', view: 'two' }],
    ['', "You've never wanted anything so much in your life.", { view: null }],
    ['lv_anton', "We do have to stay at the gate. Don't we?", { do: 'lean', turn: 'you', view: 'close' }],
    ['', "You tell him that you'll be ten minutes.", { view: 'two' }],
  ]);
  d.move('lv_anton', 40, 40); d.place(-2, 6); const hill = d.foe('colossus', 2, -5, { name: 'The hill', hits: 46 }), shouts = [[0.86, 'Hello! Oh, you are BIG!'], [0.62, 'Is that everything? Please say that it isn\'t!'], [0.36, "Oh, that's GOOD! Do that again!"], [0.12, "Don't stop now!"]];
  yield d.goal('Fight the hill', { hint: 'At last', bar: () => 1 - Math.max(0, hill.hp) / hill.maxHp, until: () => { while (shouts.length && hill.hp / hill.maxHp < shouts[0][0]) d.me(shouts.shift()[1]); return hill.dead || hill.hp <= 0; } });
  d.sweep(); d.dusk();
  yield d.say([
    ['', 'It lies down, and you lie down next to it, because your legs have stopped. You laugh until your ribs hurt.', { view: null }],
    ['', "It wasn't ten minutes. It was most of the day.", { view: null }],
    ['', "It's the best day of your life. You turn round to see if anybody was watching.", { view: null }],
    ['', "There's smoke coming up from under the gate.", { view: null }],
    ['', "You can't hear the band.", { view: null }],
  ]);
  yield d.dark(['You wake up in Haven.', "You're smiling, and then you remember why you shouldn't be."]);
}
