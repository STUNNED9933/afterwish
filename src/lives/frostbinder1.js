// The Pale Surgeon, part one: Just Until I Find It. The Frostbinder's life before this one, on the first night. (What a dream is: src/sim/lives.js. How it is played: src/ui/dream.js.)
const BED = [7.4, -6.6];
export const PLACE = { map: 'hearthstead', look: 'frost', name: 'The Fort on the Pass', keep: [], houses: [[-15.6, -8.6], [-5.6, -17.4], [6.4, -17.6], [16.8, -8.4], [-17.8, 4.6], [18.2, 5]], clear: 0, start: [-2, 5],
  crowd: [['v_farmer_m', -10.8, -4.4, 'ual_Sitting_Idle_Loop'], ['v_elder_m', -9.6, -6.4, 'ual_Sitting_Idle_Loop'], ['v_farmer_f', -11.2, -1.8, 'ual_Sitting_Talking_Loop'], ['v_miner_m', 10.6, 2.6, 'ual_Sitting_Idle_Loop'], ['v_farmer_f', 11.4, 0.2, 'ual_Sitting_Idle_Loop'], ['v_miner_m', -2.6, -11.6, 'ual_Idle_FoldArms_Loop']],
  dress: {
    props: [['firepit', -8, -3.6, { h: 2 }], ['firepit', 9, 1.2, { h: 2 }], ['firepit', 0, -9.4, { h: 2.2 }], ['bench', 8.8, -6.8, { w: 2.2, rot: 1.5 }], ['chest', -6.4, 8, { h: 0.9, rot: 0.5 }], ['banner', -4.6, -12.6, { h: 4.6, tint: 0x40566e, tintBy: 0.75 }], ['banner', 4.6, -12.6, { h: 4.6, tint: 0x40566e, tintBy: 0.75 }], ['lantern', 6, -8.4, { h: 1.9 }]],
    hidden: [['ice', 'icespire', ...BED, { h: 2.6, ice: true }], ['ice', 'icespire', BED[0] - 0.7, BED[1] + 0.4, { h: 1.5, rot: 1.2, ice: true }], ['ice', 'icespire', BED[0] + 0.7, BED[1] + 0.3, { h: 1.7, rot: 2.3, ice: true }]],
  } };
const plain = { robe: 0x6a6a72, trim: 0xb8b0a0, hair: 0x4a3a2a, scale: 1 };
export const PEOPLE = {
  lv_ebba: { name: 'Ebba', role: 'Runs the sickroom', face: 'hs_ingrid', look: plain, body: { model: 'n_hs_ingrid', height: 1.74 }, at: [0.8, 3.4] },
  lv_hald: { name: 'Commander Hald', role: 'Holds the pass', face: 'bastian', look: plain, body: { model: 'r_gate_guard', height: 1.9, hue: 0.1, sat: 0.45 }, at: [2.4, -9.6] },
  lv_soren: { name: 'Soren', role: 'Has a fever', look: plain, body: { model: 'v_elder_m', height: 1.72, idle: 'ual_Sitting_Idle_Loop' }, at: [-6.6, 0.4] },
  lv_marta2: { name: 'Berta', role: 'Has a fever', look: plain, body: { model: 'v_farmer_f', height: 1.7, vary: 0x9a5a4a, varyK: 0.3, idle: 'ual_Sitting_Idle_Loop' }, at: [-4.2, -6.4] },
  lv_jon: { name: 'Jon', role: 'Has a fever', look: plain, body: { model: 'v_miner_m', height: 1.76, idle: 'ual_Sitting_Idle_Loop' }, at: [7.8, 5.6] },
  lv_lise: { name: 'Lise', role: 'Your daughter', look: { ...plain, scale: 0.7 }, body: { model: 'v_child', height: 1.12, vary: 0x8ab0d8, varyK: 0.35 }, at: BED },
};
export const BODIES = {};
export const TITLE = { small: 'The Pale Surgeon', big: 'Just Until I Find It' };
export const END = 'The Pale Surgeon, part one';

/** What happens, in order. `d`: the director's hands (ui/dream.js). */
export function* story(d) {
  d.show('ice', false);
  yield d.dark(['You fall asleep in Haven.', 'You wake up at a desk, with eleven books open and ink on your face.']);
  yield d.say([
    ['lv_ebba', "Doctor? You've had twenty minutes. I wasn't going to let anybody wake you up before twenty.", { do: 'lean', turn: 'you', view: 'two' }],
    ['lv_ebba', "There are four more since midnight, so that's sixty-one with the fever. They all feel better when you've been round, even when you haven't done anything.", { do: 'show', turn: 'you', view: 'close' }],
  ]);
  const beds = [['lv_soren', 'Does it hurt when you breathe?', "Not as much as when I don't."], ['lv_marta2', 'Drink this. It tastes terrible.', "I'm the cook, love. I know terrible."], ['lv_jon', "What's your dog called?", 'Biscuit! How did you know that I had a dog?'], ['lv_lise', "And how's my best patient?", "I've given my cough a name. He's called Gregor."]].map(([id, a, b]) => ({ id, a, b, t: -1 }));
  yield d.goal('See your patients', { hint: 'All the way round, and your own last', spots: () => beds.filter((o) => o.t < 0).slice(0, 1).map((o) => d.at(o.id)), count: () => [beds.filter((o) => o.t > 1.8).length, 4], until: (dt) => {
    const now = beds.find((o) => o.t < 0); if (now) { const n = d.at(now.id); if (n && d.near(n[0], n[1], 2.5) && !beds.some((k) => k.t >= 0 && k.t < 3)) { now.t = 0; d.me(now.a); } }
    for (const o of beds) if (o.t >= 0) { const was = o.t; o.t += dt; if (was < 1.8 && o.t >= 1.8) d.shout(o.id, o.b); } return beds.every((o) => o.t > 4.6);
  } });
  d.move('lv_hald', 1.8, -3.4); d.place(-0.4, -2);
  yield d.say([
    ['lv_hald', "The pass has closed. Nobody can come up until the spring, and nobody can bring us anything. Tell me what you need, and I'll take the doors off if I have to.", { do: 'show', turn: 'you', view: 'two' }],
    ['', "You need a year. You tell him that you think you have about a week.", { view: 'two' }],
    ['lv_hald', "Then you'll have your week. But it's come up out of the well again, the hot stuff, and my people can't get near it.", { do: 'point', turn: 'you', view: 'close' }],
    ['', "It's the only part of the fever that you can hit.", { view: null }],
  ]);
  d.move('lv_hald', 2.6, -10.4);
  const live = []; let out = 0; const need = 12, more = () => { while (live.filter((e) => !e.dead).length < Math.min(5, need - out)) { const a = 0.35 + d.rnd() * 2.4; live.push(d.foe('imp', Math.cos(a) * 11, -1 + Math.sin(a) * 11, { name: 'A bit of the fever', hits: 2.5 })); } };
  more();
  yield d.goal('Put the fever out', { hint: 'Cold is the one thing that it minds', count: () => [out, need], until: () => { for (const e of live) if (e.dead && !e.counted) { e.counted = true; out++; } if (out < need) more(); return out >= need; } });
  d.sweep();
  yield d.dark(['That night.']);
  d.dusk(); d.place(5, -4.8); d.move('lv_ebba', 4.4, -7.4);
  yield d.say([
    ['lv_ebba', "Doctor, it's Lise.", { do: 'down', turn: 'you', view: 'close' }],
    ['', "She's very hot and she's very small, and she would like to know whether Gregor is going to win.", { view: 'two', spot: BED }],
    ['', "You've read all eleven books. Everybody says that you're the best doctor in the north, and there's nothing in any of them.", { view: 'two', spot: BED }],
    ['', "There's one thing that you can do that isn't in a book.", { view: 'close', spot: BED }],
    ['lv_lise', 'Will it be cold?', { do: 'lean', turn: 'you', view: 'close' }],
    ['', "You tell her that it's like falling asleep while it's snowing, and that you'll be there when she wakes up.", { view: 'two' }],
    ['lv_lise', 'How long for?', { do: 'nod', turn: 'you', view: 'close' }],
    ['', 'Just until I find it, you tell her.', { view: 'two' }],
    ['lv_lise', "All right. Don't let Gregor have my blanket.", { do: 'nod', turn: 'you', view: 'close' }],
  ]);
  let held = 0; const need2 = 9; let px = null;
  yield d.goal('Slowly, now', { hint: "Stand beside her, and don't move", ring: [...BED, 3.4], bar: () => held / need2, until: (dt) => { const p = d.w.player, still = px && Math.hypot(p.x - px[0], p.z - px[1]) < 0.02; px = [p.x, p.z]; if (d.near(...BED, 3.4) && still) held += dt; return held >= need2; } });
  d.show('ice', true);
  yield d.say([
    ['', "It works. She looks as if she's just about to say something.", { view: 'close', spot: BED }],
    ['lv_ebba', 'Can you do that for all of them?', { do: 'lean', turn: 'you', view: 'close' }],
    ['', "You can. You tell her that it's just until you find it.", { view: 'two', spot: BED }],
    ['', 'You go back to your desk, and you pick up the first of the eleven books, and you start again on page one.', { view: null }],
    ['', "It's snowing. It's the first night.", { view: null }],
  ]);
  yield d.dark(['You wake up in Haven.', 'Your hands are freezing.']);
}
