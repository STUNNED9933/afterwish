// Admiral of the Dead, part one: Trust Me. The Corsair's life before this one, the last night in harbour. (What a dream is: src/sim/lives.js. How it is played: src/ui/dream.js.)
export const PLACE = { map: 'brinemark', look: 'coast', name: 'The Wreck Shallows', keep: [], houses: [[-15.4, -8.2], [-4.4, -17.4], [9.8, -15.8], [-18, 4.8]], clear: 0, start: [-3.2, 4.8], foes: ['wrackhound'], trees: [[-11.4, -15, 1], [-21.6, -2.4, 1.1], [16.8, -12.4, 0.9]],
  crowd: [['v_farmer_m', -7.6, -11, 'ual_Idle_Talking_Loop'], ['v_miner_m', -6.4, -11.8, 'ual_Idle_Talking_Loop'], ['v_farmer_f', 4.6, -13, 'ual_Idle_Talking_Loop'], ['v_miner_m', 5.8, -12.6, 'ual_Idle_Talking_Loop'], ['v_farmer_m', 14.6, -4.6, 'ual_Fixing_Kneeling']],
  dress: {
    lines: [[[-15.4, 5, -6.4], [-4.4, 5.2, -15.4], 0.8, 9], [[-4.4, 5.2, -15.4], [9.8, 5, -13.8], 0.8, 9]],
    props: [['dock', 14.4, 7.6, { w: 5, rot: 0.9 }], ['dock', 17.4, 1.4, { w: 5, rot: 1.4 }], ['banner', -9.2, -9, { h: 4.6, rot: 0.6, tint: 0x1f3f56, tintBy: 0.85 }], ['banner', 3.6, -13.6, { h: 4.6, rot: 0, tint: 0xb03a30, tintBy: 0.8 }], ['firepit', 1.4, -7.4, { h: 1.8 }], ['bench', -1.8, -8.8, { w: 2.4, rot: 0.3 }], ['bench', 4.6, -8.8, { w: 2.4, rot: -0.4 }], ['chest', 9.4, 5.2, { h: 0.8, rot: -0.6 }], ['chest', 10.4, 4, { h: 0.8, rot: 0.2 }], ['lantern', -5.4, -5.8, { h: 1.9 }], ['lantern', 8.6, -5.6, { h: 1.9 }], ['herbstall', -11.8, -1.8, { w: 3, rot: 1.3 }]],
  } };
const plain = { robe: 0x2f4f5f, trim: 0xe0c890, hair: 0x3a2a20, scale: 1 };
export const PEOPLE = {
  lv_tuck: { name: 'Mister Tuck', role: 'The mate', face: 'lr_osk', look: plain, body: { model: 'n_lr_osk', height: 1.86 }, at: [-0.6, 3] },
  lv_cook: { name: 'Cook', role: 'Married, and says so', look: plain, body: { model: 'v_farmer_m', height: 1.8, vary: 0xd8d0c0, varyK: 0.35 }, at: [2.6, -5.6] },
  lv_moss: { name: 'Moss', role: 'On the guns', look: plain, body: { model: 'v_miner_m', height: 1.9, vary: 0x3a5a4a, varyK: 0.3 }, at: [-8.8, -5.4] },
  lv_della: { name: 'Della', role: 'Climbs things', look: plain, body: { model: 'v_farmer_f', height: 1.7, vary: 0x9a4a3a, varyK: 0.35 }, at: [10.4, -1.4] },
  lv_biscuit: { name: 'Biscuit', role: "The cabin boy. He won't say his other name", look: { ...plain, scale: 0.72 }, body: { model: 'v_child', height: 1.28, hue: -0.08, sat: 0.8 }, at: [7.4, 6.2] },
};
export const BODIES = {};
export const TITLE = { small: 'Admiral of the Dead', big: 'Trust Me' };
export const END = 'Admiral of the Dead, part one';

/** What happens, in order. `d`: the director's hands (ui/dream.js). */
export function* story(d) {
  yield d.dark(['You fall asleep in Haven.', "You wake up holding five cards, and you haven't looked at any of them."]);
  yield d.say([
    ['', "You won your ship in a game of dice. You tell everybody it was skill. There are sixty people on board, and they would all follow you off a cliff, because so far there's always been water at the bottom.", { view: null }],
    ['lv_tuck', "We're meant to sail with the tide, Captain, and there's nobody on the ship. They're all in the pub. Some of them are in two pubs.", { do: 'shrug', turn: 'you', view: 'two' }],
    ['', "You bet him a gold piece that you can have every one of them on board before he's finished his pipe.", { view: 'two' }],
    ['lv_tuck', "I've been sailing with you for eight years, and I've never once won that gold piece.", { do: 'laugh', turn: 'you', view: 'close' }],
    ['lv_tuck', 'Go on, then. The pipe is lit.', { do: 'point', turn: 'you', view: 'close' }],
  ]);
  const crew = [['lv_cook', "I'll bet you can't leave that soup.", "I can't. My wife's cousin made it. Oh, all right."], ['lv_moss', 'Moss! Bet I can lift you.', 'You always say that, and then I end up carrying you.'], ['lv_della', "Bet you're scared of ladders.", 'Say that again from the top of the mast.'], ['lv_biscuit', 'And who said you could stay up this late?', 'You did! You lost at cards!']].map(([id, a, b]) => ({ id, a, b, t: -1 }));
  yield d.goal('Get the crew back on the ship', { hint: "Bet them something, it's quicker than asking", spots: () => crew.filter((o) => o.t < 0).map((o) => d.at(o.id)), count: () => [crew.filter((o) => o.t > 1.8).length, 4], until: (dt) => {
    for (const o of crew) { if (o.t < 0) { const q = d.at(o.id); if (q && d.near(q[0], q[1], 2.5) && !crew.some((k) => k.t >= 0 && k.t < 3)) { o.t = 0; d.me(o.a); } } else { const t0 = o.t; o.t += dt; if (t0 < 1.8 && o.t >= 1.8) d.shout(o.id, o.b); } }
    return crew.every((o) => o.t > 4.8);
  } });
  d.place(1.4, 2.6); d.move('lv_tuck', -0.8, 4.4); d.move('lv_della', 4, 4.8); d.move('lv_moss', -2.8, 0.4); d.move('lv_biscuit', 1.8, 5.6);
  yield d.say([
    ['lv_della', "The harbour master says there are five bottles over there and you can't hit the lot while I sing one verse. I said that you could. I've put my boots on it.", { do: 'show', turn: 'you', view: 'two' }],
    ['', 'You ask her which boots.', { view: 'two' }],
    ['lv_della', "The good ones. So please don't.", { do: 'down', turn: 'you', view: 'close' }],
    ['lv_biscuit', "It's all right. The captain never misses when it's for boots!", { do: 'wave', view: 'close' }],
  ]);
  const row = [[7.6, 0.4], [8.6, 2.2], [8.8, 4.2], [6.4, -1.2], [8, 6]].map(([x, z]) => d.straw(x, z)); let sung = 0, line = 0; const SONG = ['Oh, the captain had a parrot...', '...and the parrot had a debt...', "...so they put it to the crew, boys...", "...and I haven't finished yet!"];
  yield d.goal('Win back the boots', { key: 'q', hint: "All five, and she's already singing", count: () => [row.filter((e) => d.struck(e) > 0).length, 5], until: (dt) => { sung += dt; if (line < 4 && sung > 0.6 + line * 3) d.shout('lv_della', SONG[line++]); return row.every((e) => d.struck(e) > 0); } });
  d.sweep(); d.place(2.2, 2.6);
  yield d.say([
    ['lv_della', "I want it known that I was never worried.", { do: 'nod', turn: 'you', view: 'close' }],
    ['lv_moss', 'You were praying.', { do: 'point', view: 'close' }],
    ['lv_cook', "Captain! They've got the supper! There's a whole pack of them on the beach, and they've got the HAM!", { do: 'wave', view: 'close' }],
  ]);
  d.move('lv_cook', -4.6, -4); d.move('lv_biscuit', 26, 30); d.move('lv_della', -5.8, 2);
  const live = []; let back = 0; const need = 12, more = () => { while (live.filter((e) => !e.dead).length < Math.min(5, need - back)) { const a = -0.7 + d.rnd() * 2.2; live.push(d.foe('wrackhound', Math.cos(a) * 12.5, Math.sin(a) * 12, { name: ['Has the ham', 'Had some of the ham', 'Wants the ham', 'A wet dog'][Math.floor(d.rnd() * 4)], hits: 3 })); } };
  more();
  yield d.goal('Get the ham back', { hint: 'Cook is crying', count: () => [back, need], until: () => { for (const e of live) if (e.dead && !e.counted) { e.counted = true; back++; } if (back < need) more(); return back >= need; } });
  d.sweep();
  yield d.dark(['There was enough ham left for a song, and then another song.', "Then it's nearly morning, and everybody's asleep on the deck."]);
  d.dusk(); d.place(1.6, -4.6); d.move('lv_tuck', 3, -6); d.move('lv_cook', -3.6, -8.4); d.move('lv_moss', 6.6, -7.6); d.move('lv_della', -6.6, -6.8); d.move('lv_biscuit', 26, 30);
  yield d.say([
    ['lv_tuck', "The glass is dropping. There's weather coming, a lot of it. The harbour master says that nobody should go out before Thursday.", { do: 'point', turn: 'you', view: 'two' }],
    ['', "You look at the sky. You've always been able to see it, how likely a thing is, like a number that somebody's chalked on a wall. You look at this one, and you don't like it.", { view: null }],
    ['lv_tuck', "What do you say? They'll go if you tell them it's fine. That lot will go in a bucket if you ask them nicely.", { do: 'lean', turn: 'you', view: 'close' }],
    ['', "You tell him that you'll race it. You tell him you'll be home by Tuesday, with the wind behind you, and that he can bet you a gold piece on it.", { view: 'two' }],
    ['lv_tuck', "I'm not going to bet against you, Captain. I've got no gold pieces left.", { do: 'laugh', turn: 'you', view: 'close' }],
    ['', "He goes to wake up the tide watch. You walk along the deck in the dark, and you count them. You've never told anybody that you do that.", { view: null }],
    ['', 'Fifty-seven. Fifty-eight. Fifty-nine.', { view: null }],
    ['', "You go back and count again. You look in the galley. You look over the side, and your hands have gone cold.", { view: null }],
    ['', "He's asleep in the spare sail, with your hat on. Sixty.", { view: null }],
    ['', "It's fine. You always get away with it.", { view: null }],
  ]);
  yield d.dark(['You wake up in Haven.', "You've counted to sixty, and you don't know why."]);
}
