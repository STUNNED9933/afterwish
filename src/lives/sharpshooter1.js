// The Starpiercer, part one: How to Miss. The Sharpshooter's life before this one, the night before a holiday. (What a dream is: src/sim/lives.js. How it is played: src/ui/dream.js.)
export const PLACE = { map: 'sapwell', look: 'amber', name: 'The Village under the Ridge', keep: [], houses: [[-15.2, -8.6], [-4.2, -17.6], [9.6, -16], [17.6, -3.8], [-17.8, 5.2]], clear: 0, start: [-3.4, 5], foes: ['wolf'], alone: true, trees: [[-11.2, -14.8, 1.1], [20.8, 5.8, 1.1], [-21.8, -2, 1], [16.6, -11.6, 0.9], [2.6, -21, 1.2]],
  crowd: [['v_farmer_f', -8.4, -10.6, 'ual_Idle_Talking_Loop'], ['v_farmer_m', -7.2, -11.2, 'ual_Idle_Talking_Loop'], ['v_farmer_f', 14.2, 5.8, 'ual_Farm_Harvest'], ['v_child', 9.6, 7.8], ['v_child', 10.6, 8.6]],
  dress: {
    lines: [[[-15.2, 5, -6.8], [-4.2, 5.2, -15.6], 0.8, 9], [[-4.2, 5.2, -15.6], [9.6, 5, -14], 0.8, 9], [[9.6, 5, -14], [16.6, 4.8, -3.8], 0.7, 8]],
    props: [['banner', -9.4, -8.2, { h: 4.6, rot: 0.6, tint: 0xc8482a, tintBy: 0.8 }], ['banner', 3, -13.4, { h: 4.6, rot: 0, tint: 0xd8a02a, tintBy: 0.8 }], ['banner', 13, -7.4, { h: 4.6, rot: -0.8, tint: 0xc8482a, tintBy: 0.8 }], ['firepit', 1.6, -7.2, { h: 1.8 }], ['bench', -1.6, -9, { w: 2.4, rot: 0.3 }], ['bench', 4.8, -8.8, { w: 2.4, rot: -0.4 }], ['herbstall', 11.8, -2.8, { w: 3, rot: -1.3 }], ['chest', -12.6, -4.4, { h: 0.8, rot: 0.7 }], ['lantern', -5.4, -5.6, { h: 1.9 }], ['lantern', 8.4, -5.2, { h: 1.9 }]],
  } };
const plain = { robe: 0x6a5a3a, trim: 0xe0c890, hair: 0x5a4030, scale: 1 };
export const PEOPLE = {
  lv_edda: { name: 'Edda', role: 'Makes the bows', face: 'hs_tove', look: plain, body: { model: 'n_hs_tove', height: 1.74 }, at: [-0.8, 3.2] },
  lv_tobin: { name: 'Tobin', role: 'Ten, and terrible at this', look: { ...plain, scale: 0.75 }, body: { model: 'v_child', height: 1.36, vary: 0x3f6a78, varyK: 0.45 }, at: [6.4, 1.4] },
  lv_rafe: { name: 'Rafe', role: 'Leads the hunt', face: 'wb_marlo', look: plain, body: { model: 'n_wb_marlo', height: 1.84 }, at: [3.8, -4.8] },
  lv_hilde: { name: 'Granny Hilde', role: 'Ninety, or thereabouts', look: { ...plain, hair: 0xd8d8d8 }, body: { model: 'v_elder_f', height: 1.56 }, at: [-3.2, -7] },
  lv_dunstan: { name: 'Dunstan', role: 'Bakes', look: plain, body: { model: 'v_farmer_m', height: 1.82, vary: 0xd8d0c0, varyK: 0.35 }, at: [10, -0.6] },
  lv_tilly: { name: 'Tilly', role: 'Six', look: { ...plain, scale: 0.66 }, body: { model: 'v_child', height: 1.14, vary: 0x8a4a5a, varyK: 0.3 }, at: [-9, 0.2] },
};
export const BODIES = {};
export const TITLE = { small: 'The Starpiercer', big: 'How to Miss' };
export const END = 'The Starpiercer, part one';

/** What happens, in order. `d`: the director's hands (ui/dream.js). */
export function* story(d) {
  yield d.dark(['You fall asleep in Haven.', "You wake up with your arm drawn back, and you've already hit it."]);
  yield d.say([
    ['', "You've never missed. Not once. When you were two you threw a spoon at the mayor from the other side of the square. Everybody's very proud of you, and nobody will play darts with you.", { view: null }],
    ['lv_edda', "It's about the archery tomorrow. We've all had a talk, and we think it's better if you don't enter.", { do: 'down', turn: 'you', view: 'two' }],
    ['', 'You ask her if you did something wrong.', { view: 'two' }],
    ['lv_edda', "You won it. Nine years in a row. There's only the one ham, and people would like to see somebody else carry it home for once.", { do: 'shrug', turn: 'you', view: 'close' }],
    ['lv_edda', "So you're teaching Tobin instead. He's ten and he's terrible, and he asked for you. Be kind about it.", { do: 'point', turn: 'you', view: 'close' }],
  ]);
  d.place(2.6, 3.2); d.move('lv_edda', 0.2, 5.8); d.move('lv_tobin', 4.6, 4.6); d.move('lv_rafe', 0.2, -0.6);
  yield d.say([
    ['lv_tobin', 'Edda says that you have to miss before you get good at it. She says she missed for a whole year.', { do: 'show', turn: 'you', view: 'two' }],
    ['lv_tobin', 'So can you show me how you do that? How do you miss?', { do: 'lean', turn: 'you', view: 'close' }],
    ['', "Nobody's ever asked you for that before. You tell him of course you can, it's easy.", { view: 'two' }],
  ]);
  // Whatever is tried, it goes in: a string that is loosed counts, and so does one that somehow found no post.
  const posts = [[8.4, 2.2], [8.8, 4.8], [7.8, -0.4]].map(([x, z]) => d.straw(x, z)), tries = [['lv_tobin', "That's the middle.", 'Hang on. That one got away from me.'], ['lv_rafe', "That's the middle AGAIN.", "Right. I'll do it with my eyes shut."], ['lv_tobin', 'You hit the first arrow! With the second arrow!', 'I really was trying.']];
  let n = 0, rest = 0, was = 0, seq = d.w.castSeq || 0, loose = -1, me = -1;
  yield d.goal('Miss the post, on purpose', { key: 'q', hint: "It can't be that hard. Everybody else can do it", count: () => [n, 3], until: (dt) => {
    rest -= dt; if (me >= 0 && (me -= dt) < 0) d.me(tries[n - 1][2]); const hit = posts.reduce((a, e) => a + d.struck(e), 0), s = d.w.castSeq || 0; if (s !== seq) { seq = s; if (loose < 0) loose = 1.4; } if (loose >= 0) loose -= dt;
    if (n < 3 && rest <= 0 && (hit > was || (loose < 0 && loose > -0.5))) { d.shout(tries[n][0], tries[n][1]); n++; me = 1.5; rest = 3; loose = -1; was = hit; } else if (rest > 0) { was = hit; loose = -1; }
    return n >= 3 && rest <= 0;
  } });
  d.sweep(); d.place(3, 2.8);
  yield d.say([
    ['lv_tobin', 'You had your eyes shut! I was looking!', { do: 'point', turn: 'you', view: 'close' }],
    ['lv_tobin', 'Is it boring? If you always know?', { do: 'think', turn: 'you', view: 'close' }],
    ['', "You think about it. You tell him that it's like somebody telling you how a story ends, every single time, just as you're sitting down.", { view: 'two' }],
    ['lv_tobin', "Then I'm going to miss for a year. And after that I'm going to get the dragon.", { do: 'nod', turn: 'you', view: 'close' }],
    ['', "Everybody's going to get the dragon. It's what people say here instead of good night.", { view: null }],
  ]);
  d.move('lv_edda', -4.6, 2.2); d.move('lv_rafe', 3.8, -5); d.move('lv_tobin', 11, 6.4);
  const ask = [['lv_tilly', 'And what will you do to the dragon?', "Pull its tail. Then say sorry. Then pull it again."], ['lv_dunstan', 'Dunstan! What about you?', "Soup. I've had the pot ready for thirty years."], ['lv_rafe', 'I know what you want, Rafe.', "Nine names on my family's stone. That's what I want."], ['lv_hilde', 'What about you, Hilde?', "Ask it why. Nobody's ever asked it why."]].map(([id, a, b]) => ({ id, a, b, t: -1 }));
  yield d.goal("Ask what they'll do to the dragon", { hint: "It's the night before Dragon Day, everybody has a plan", spots: () => ask.filter((o) => o.t < 0).map((o) => d.at(o.id)), count: () => [ask.filter((o) => o.t > 1.8).length, 4], until: (dt) => {
    for (const o of ask) { if (o.t < 0) { const q = d.at(o.id); if (q && d.near(q[0], q[1], 2.5) && !ask.some((k) => k.t >= 0 && k.t < 3)) { o.t = 0; d.me(o.a); } } else { const t0 = o.t; o.t += dt; if (t0 < 1.8 && o.t >= 1.8) d.shout(o.id, o.b); } }
    return ask.every((o) => o.t > 4.8);
  } });
  d.dusk(); d.place(0.8, -4.4); d.move('lv_edda', -1.8, -4.2); d.move('lv_tobin', 6, -7.6); d.move('lv_tilly', -3.8, -8.6); d.move('lv_dunstan', 7, -5.6);
  yield d.say([
    ['lv_rafe', "Three hundred years ago it came down off that ridge and burned the whole town in one night. We put the names on stones, so that nobody could ever say they weren't here.", { do: 'point', turn: 'you', view: 'two' }],
    ['lv_rafe', "And it's still up there. It's fat and it's old and it sleeps right on top of us, and there isn't an arrow in the world that can scratch it.", { do: 'no', view: 'close' }],
    ['', "You've heard it every year. And every year you go and find the same stone, the one that's got no family left, and you clean the moss off it. You couldn't tell anybody why.", { view: null }],
    ['lv_hilde', "You were four when you found that one. You put both your arms round it, and you wouldn't come home for your supper.", { do: 'show', turn: 'you', view: 'close' }],
    ['', 'You ask her whose it is.', { view: 'two' }],
    ['lv_hilde', "The name's worn off. She was an archer, they say. She was away from home the night it came.", { do: 'down', turn: 'you', view: 'close' }],
    ['', 'All the dogs start barking at once.', { view: null }],
  ]);
  d.move('lv_tilly', 28, 30); d.move('lv_tobin', 30, 30); d.move('lv_hilde', 32, 30); d.move('lv_dunstan', 26, 30);
  const live = []; let back = 0; const need = 12, more = () => { while (live.filter((e) => !e.dead).length < Math.min(5, need - back)) { const a = 3.6 + d.rnd() * 2.2; live.push(d.foe('wolf', Math.cos(a) * 12, -1 + Math.sin(a) * 11, { name: 'A frightened wolf', hits: 2.5 })); } };
  more();
  yield d.goal('Turn the wolves round', { hint: "They're not hungry, they're running away from something", count: () => [back, need], until: () => { for (const e of live) if (e.dead && !e.counted) { e.counted = true; back++; } if (back < need) more(); return back >= need; } });
  d.sweep(); d.move('lv_rafe', 34, 30);
  yield d.dark(["By midnight the fires are out and everybody's in bed."]);
  d.place(0.6, -3.2); d.move('lv_edda', 2.4, -5);
  yield d.say([
    ['lv_edda', "Nobody's hurt. They ran straight through the middle of us, and half of them never even looked. What does a wolf run away from?", { do: 'think', turn: 'you', view: 'two' }],
    ['', "You're already looking at the ridge. There's something up there that's darker than the dark, and it's moving.", { view: null }],
    ['lv_edda', 'How far is that? Two miles?', { do: 'lean', turn: 'you', view: 'close' }],
    ['', "You tell her that it's two miles and a bit, and that the wind's coming from the left. You tell her that you could do it from here.", { view: 'two' }],
    ['lv_edda', 'Would it even feel it?', { do: 'show', turn: 'you', view: 'close' }],
    ['', "You tell her no. It would only wake everybody up.", { view: 'two' }],
    ['lv_edda', "Then come in, and get some sleep. One day there'll be an arrow that's good enough, and it'll be you who shoots it.", { do: 'nod', turn: 'you', view: 'close' }],
  ]);
  d.move('lv_edda', 36, 30); d.place(0.6, -5.6);
  yield d.say([
    ['', "She goes in. You stay where you are with your arm drawn back and nothing in your hand, because there's a noise coming from the ridge.", { view: null }],
    ['', "It's very low, and it goes round and round. You know it. Dunstan's wife does it at the window, when the baby won't sleep.", { view: null }],
    ['', "It's singing to something.", { view: null }],
    ['', "You don't tell anybody.", { view: null }],
  ]);
  yield d.dark(['You wake up in Haven.', 'You try to remember how the tune went.']);
}
