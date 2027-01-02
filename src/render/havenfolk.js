// (2.121.0) Haven remembers. Ko Ko asked for a world that does (1 January 2027: "A world that remembers: Haven changes after each battle"). The watch's battles (sim/battles.js) were over when the card closed: the same people stood in
// the same places the next morning. So each one won leaves something in the town for good: who comes home, what they brought back, what the children play at, and what people say as you pass. Drawn by each player's own game from
// their own quests, so it is the same alone and on the server world, and nothing of it is in anybody's way: nobody here can be bumped into, and nobody has a name or a mark over them until they speak.
import * as THREE from 'three';
import { CREATURES, PEOPLE, loadPerson, makeCreature } from './creatures.js';
import { makeActor } from './acting.js';
import { nedRank } from '../sim/nightwatch.js';

/** The battles in the order they come, by their quests. */
export const WON = ['duskbell', 'longdrum', 'fourfires', 'stormbell', 'laststair'];
// Haven's gate is its east side (19.5, 0); the square is the middle. facing: 0 is east, as a hero's.
// (the road runs east along z 0; the house south of it hides whoever stands on that side)
const GATE = { ned: [15.2, -2.3, 2.9], oda: [17.3, -2.9, 2.4], merrit: [13.6, -3.3, 1.9], tully: [12.3, -2.4, 1.3], ansa: [10.5, -2.2, 0.4] };
const LINE = { ned: [11.6, -2.3, 1.5], merrit: [13, -2.5, 1.5], oda: [14.4, -2.6, 1.5], tully: [15.8, -2.5, 1.5], ansa: [17.2, -2.3, 1.5] };
const BODY = { ned: ['warrior', 'm', 0], oda: ['warrior', 'f', 3], merrit: ['rogue', 'f', 1], tully: ['archer', 'm', 1], ansa: ['archer', 'f', 1] };
export const NAME = { ned: 'Ned', oda: 'Captain Oda', merrit: 'Merrit', tully: 'Tully', ansa: 'Ansa', joss: 'Joss', bee: 'Bee', home1: 'A carter from the cliff road', home2: 'A miller from the cliff road' };
/** What is said as you pass, by what has been won last: [who, words]. Somebody of Haven's own may speak too, by their id. */
export const SAYS = [
  [['ned', "That's them! That's who I was telling you about!"], ['joss', "I'm you, and Bee has to be the big one."], ['bee', "I'm always the big one. It's not fair."], ['bram', "Ned's told me about that gate eleven times now, and it gets bigger every time."], ['pip', 'I heard the bell from under my bed. Then I heard it stop.'], ['registrar', 'I have put all six of you down in the roll. In ink.']],
  [['oda', "Nine nights I lay awake. I slept until noon today, and nobody dared wake me."], ['joss', "Captain Oda says we can bang it until supper!"], ['bee', "It's my turn! You've had ages!"], ['tully', "I'm fine, before you ask. Everybody keeps asking."], ['bram', "They dragged that thing all the way down the hill, and I'm the one who gets to listen to it."], ['wren', 'It sounds different when the little ones do it. I quite like it now.']],
  [['ned', "You can see all four of them from the wall when it's clear. I go up and count."], ['bee', "I lit that one myself. Well, Halvard held my hand."], ['joss', 'You have to stand right by it or it goes out. Those are the rules.'], ['neve', "Somebody came down off the pass last night with no lantern at all, and they walked straight here."], ['wren', "I've told them to keep those lit. I don't mind who it wakes up."]],
  [['home1', 'I was so cold up there. And then there you were.'], ['home2', "My wife says I'm to shake your hand and not to talk too much."], ['joss', "I'm Kestrel. I've got forty arrows and I don't need any help!"], ['bee', "Then I'm the one who helps you anyway."], ['bram', 'Did you hear that old bell? I was up half the night thinking about who cast it.']],
  [['oda', "I've stood in a line with the Queen's own guard, and I'd sooner stand in this one. Watch, heads up!"], ['ned', 'Nobody told us to line up. We just thought we would.'], ['merrit', "I've never bowed to anybody in my life, so don't you go telling people."], ['bee', "I'm the captain on the stairs, and I say you can come up."], ['registrar', 'Nineteen years I kept your line on the roll empty. I never once thought of closing it.']],
];
const PLACE = { dusk: 'the Dusk Gate', drum: 'the Keep Yard', fires: 'the White Pass', roof: 'the cliffs', stair: 'the last stair', tide: 'the slipway at Brinemark', line: 'the Tear Glade' };
/** How many of the battles this hero has won, in order. */
export const wonOf = (w) => { let n = 0; for (const q of WON) { const s = w.player && w.player.quests && w.player.quests[q]; if (!s || s.s !== 'done') break; n++; } return n; };

export function makeHavenFolk({ world, renderer, say, spot, quiet, place = (T) => PLACE[T.id] || T.title }) {
  let on = null, kids = [], band = [], t = 0, lastSaid = -99, here = false; const said = new Set(), waved = new Set();
  const gone = () => { if (on) for (const k of kids) k.g.parent && k.g.parent.remove(k.g); kids = []; band = []; on = null; renderer.townBand = null; waved.clear(); };
  const kid = (id, x, z, face, look, spec = PEOPLE[look]) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = face; renderer.exploreGroup.add(g); const k = { id, g, rig: null, actor: null, fall: 0, want: 0, face }; kids.push(k);
    loadPerson(spec).then((tpl) => { if (!tpl || !g.parent) return; k.rig = makeCreature(tpl, spec); g.add(k.rig.group); if (look) k.actor = makeActor(g, k.rig); }); return k;
  };
  const stick = (k) => { // a stick for a sword, in the right hand
    if (k.stick || !k.rig) return; let hand = null; k.rig.group.traverse((o) => { if (!hand && o.isBone && /^(R_?Hand|Right_?Hand|mixamorig:?RightHand|hand_?r)$/i.test(o.name)) hand = o; }); if (!hand) return void (k.stick = true);
    const s = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.026, 0.78, 6), new THREE.MeshStandardMaterial({ color: 0x8a623c, roughness: 0.9 })), q = new THREE.Vector3(); hand.getWorldScale(q); s.scale.setScalar(1 / (q.x || 1)); s.castShadow = true; hand.add(s); s.position.y = 0.3 / (q.x || 1); k.stick = s;
  };
  function come(w, n) {
    gone(); on = { g: renderer.exploreGroup, n }; const P = n >= 5 ? LINE : GATE, who = n >= 5 ? ['ned', 'merrit', 'oda', 'tully', 'ansa'] : n >= 2 ? ['ned', 'oda', 'merrit', 'tully', 'ansa'] : ['ned', 'oda'];
    band = who.map((id) => { let [cls, gender, rar] = BODY[id]; const [x, z, f] = P[id]; if (id === 'ned') rar = nedRank((w.player.watch && w.player.watch.n) || 0); /* (sim/nightwatch.js) */ return { id, cls, gender, rar, x, z, px: x, pz: z, facing: f, hp: 1, maxHp: 1, lead: id === 'oda', moving: false }; }); renderer.townBand = band;
    const drum = n === 2; kid('joss', drum ? 6.3 : 8.4, drum ? 2.3 : -0.9, drum ? 1.57 : 1.25, 'tam'); kid('bee', drum ? 7.2 : 9.75, drum ? 0.9 : -0.5, drum ? 0.2 : -1.9, 'elsie');
    if (n >= 2) kid('wardrum', 7.6, 2.3, 0.5, null, { ...CREATURES.wardrum, height: 1.9 });
    if (n >= 3) for (const [x, z] of [[-1.9, -6.4], [1.9, -6.4], [1.9, -2.6], [-1.9, -2.6]]) { renderer.placeProp('firepit', renderer.exploreGroup, { x, z, h: 0.8 }); renderer.dreamFire(x, 0.78, z, 0.42); }
    if (n === 4) { kid('home1', 2.9, -0.6, 0.9, 'v_farmer_m'); kid('home2', 3.9, -1.4, 0.4, 'v_miner_m'); }
  }
  const at = (id) => { const f = band.find((b) => b.id === id); if (f) return { x: f.x, y: 2.7, z: f.z }; const k = kids.find((q) => q.id === id); return k ? { x: k.g.position.x, y: id.startsWith('home') ? 2.5 : 1.85, z: k.g.position.z } : spot(id); };
  const act = (id, emote, secs, w) => { const M = renderer.bandDo || (renderer.bandDo = new Map()); M.set(id, { emote, at: w.time, till: w.time + secs, turn: true }); };
  return {
    get count() { return on ? on.n : 0; }, people: () => [...band.map((b) => b.id), ...kids.map((k) => k.id)],
    frame(dt) {
      const w = world(), town = w && w.mode === 'explore' && w.map && w.map.id === 'town' && !w.trial && !w.practice && renderer.exploreGroup && w.player; here = !!town; if (!town) return void (on && gone());
      const n = wonOf(w); if (!n) return void (on && gone()); if (!on || on.g !== renderer.exploreGroup || on.n !== n) come(w, n);
      t += dt; const p = w.player, M = renderer.bandDo;
      for (const b of band) { const A = M && M.get(b.id); if (!A || w.time > A.till) act(b.id, null, 9999, w), (M || renderer.bandDo).get(b.id).talk = true, renderer.bandDo.get(b.id).turn = false; // (their weapons put away)
        const d = Math.hypot(p.x - b.x, p.z - b.z); if (d < 6.5 && !waved.has(b.id)) { waved.add(b.id); act(b.id, n >= 5 ? 'bow' : b.id === 'oda' ? 'nod' : 'wave', 3.2, w); } else if (d > 15) waved.delete(b.id); }
      // the children: one of them wins, the other goes down very slowly and is up again for the next one. With the drum they take turns at it
      const c = t % 11, turn = Math.floor(t / 11) % 2, A = kids[turn], B = kids[1 - turn];
      if (A && B && A.actor && B.actor) {
        const play = (k, a) => { if (k.now !== a) { k.now = a; a ? k.actor.play(a) : k.actor.rest(); } };
        if (on.n === 2) { play(A, 'drum'); play(B, c < 7 ? 'listen' : 'shrug'); A.to = [6.35, 2.3, 1.57]; B.to = [7.2, 0.9, 0.2]; }
        else { stick(A); stick(B); play(A, c < 3.4 ? 'fence' : c < 6.6 ? 'cheer' : 'laugh'); play(B, c < 3.2 ? 'fence2' : c < 6.6 ? null : 'laugh'); B.want = c > 3.3 && c < 6.4 ? 1 : 0; A.want = 0; }
      }
      for (const k of kids) { if (!k.rig) continue; if (k.to) { k.g.position.x += (k.to[0] - k.g.position.x) * Math.min(1, dt * 3); k.g.position.z += (k.to[1] - k.g.position.z) * Math.min(1, dt * 3); k.g.rotation.y += (k.to[2] - k.g.rotation.y) * Math.min(1, dt * 4); }
        k.fall += (k.want - k.fall) * Math.min(1, dt * (k.want ? 3.2 : 5)); k.g.rotation.order = 'YXZ'; k.g.rotation.x = -1.45 * k.fall; k.g.position.y = 0.12 * k.fall; k.rig.update(dt, {}); if (k.actor) { if (k.id.startsWith('home')) { const near = Math.hypot(p.x - k.g.position.x, p.z - k.g.position.z) < 6; if (near !== !!k.near) { k.near = near; k.actor.play(near ? 'nod' : 'listen'); } } k.actor.tick(dt); } }
      // a word as you pass: the newest first, each once a visit to the game, and never two at a time
      if (t - lastSaid < 7 || quiet()) return; let best = null;
      { const T = w.watchBoard && w.watchBoard(), q = at('ned'); if (T && !T.held && q && !said.has('night' + T.id) && Math.hypot(p.x - q.x, p.z - q.z) < 6.5) { said.add('night' + T.id); lastSaid = t; return void say('ned', NAME.ned, T.n ? `It's ${place(T)} tonight. Are you coming?` : `We're going out again tonight, to ${place(T)}. It's on the board, if you want to come.`, () => at('ned')); } } // (sim/nightwatch.js)
      for (let i = n - 1; i >= Math.max(0, n - 2); i--) for (const [who, words] of SAYS[i]) { if (said.has(words)) continue; const q = at(who); if (!q) continue; const d = Math.hypot(p.x - q.x, p.z - q.z) + (n - 1 - i) * 3; if (d < 6.5 && (!best || d < best.d)) best = { d, who, words }; }
      if (best) { said.add(best.words); lastSaid = t; say(best.who, NAME[best.who] || null, best.words, () => at(best.who)); }
    },
  };
}
