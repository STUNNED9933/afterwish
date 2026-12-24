// (2.39.0) Every boss's own dances (sim/dance.js plays them; the words of the timeline are explained there). Each is written from who the boss is:
// what it was before, what its hands know how to do, and what it wants of you. No two bosses share one.
const T = Math.PI * 2;
/** Shorthand. */
const arc = (range, angle, o = {}) => ({ shape: 'arc', range, angle, parry: true, ...o });
const disc = (radius, o = {}) => ({ shape: 'circle', radius, ...o });
const ring = (inner, radius, o = {}) => ({ shape: 'ring', inner, radius, ...o });
const line = (length, width, o = {}) => ({ shape: 'line', length, width, ...o });
const across = (length, width, o = {}) => ({ shape: 'line', length, width, both: true, ...o });
const half = (side, o = {}) => ({ shape: 'half', side, steady: true, ...o });
const wave = (reach, speed, o = {}) => ({ shape: 'wave', reach, speed, parry: true, ...o });
const sweep = (length, width, turn, over, o = {}) => ({ shape: 'sweep', length, width, sweep: turn, over, parry: true, ...o });
/** Everywhere but a small round place: at [forward, sideways] of where it is measured from. */
const refuge = (r, at, o = {}) => ({ shape: 'ring', inner: r, radius: 34, at, ...o });
/** It lands on whoever is moving. */
const still = (o = {}) => ({ shape: 'still', radius: 34, ...o });
const thru = (gap = 4, from = 0.16, over = 0.2) => ({ to: 'through', gap, from, over });
const mid = (from = 1.0, over = 0.8, high = 0) => ({ to: 'middle', from, over, high });
const S4 = T / 4;
const hero = (gap = 1.2, from = 0.42, over = 0.36) => ({ to: 'hero', gap, from, over });

export const DANCES = {
  // ---- The Warden: he kept a gate for forty years and counted everyone who went through it. He fights to the count.
  boss: [
    { name: 'rollcall', title: 'Roll Call', trigger: 11, cd: 7, rest: 1.8, fx: 'iron', beats: [ // three strides on the count, and then the one he makes you wait for
      { t: 1.0, tell: 0.9, clip: 'cutA', say: 'One.', step: hero(1.0, 0.45, 0.4), blow: arc(4.8, 2.3) },
      { t: 1.9, tell: 0.5, clip: 'cutB', say: 'Two.', step: hero(1.0), blow: arc(4.8, 2.3) },
      { t: 2.8, tell: 0.5, clip: 'cutA', say: 'Three.', step: hero(1.0), blow: arc(4.8, 2.3) },
      { t: 4.2, tell: 1.0, lock: 0.34, clip: 'overhead', say: 'And you.', blow: line(16, 2.8, { dmg: 1.7 }) },
    ] },
    { name: 'portcullis', title: 'Portcullis', trigger: 20, min: 3, cd: 16, rest: 1.7, fx: 'iron', beats: [ // the bars come down between you, out and back; the gaps move
      { t: 1.0, tell: 0.95, clip: 'plant', blow: across(40, 1.5, { at: [3.2, 0], turn: T / 4, steady: true }) },
      { t: 1.3, tell: 0.95, blow: across(40, 1.5, { at: [6.6, 0], turn: T / 4, steady: true }) },
      { t: 1.6, tell: 0.95, blow: across(40, 1.5, { at: [10, 0], turn: T / 4, steady: true }) },
      { t: 1.9, tell: 0.95, blow: across(40, 1.5, { at: [13.4, 0], turn: T / 4, steady: true }) },
      { t: 2.7, tell: 0.8, clip: 'raise', blow: across(40, 1.5, { at: [11.7, 0], turn: T / 4, steady: true }) },
      { t: 3.0, tell: 0.8, blow: across(40, 1.5, { at: [8.3, 0], turn: T / 4, steady: true }) },
      { t: 3.3, tell: 0.8, blow: across(40, 1.5, { at: [4.9, 0], turn: T / 4, steady: true }) },
      { t: 4.4, tell: 0.8, clip: 'thrust', step: { to: 'through', gap: 3, from: 0.16, over: 0.22 }, blow: line(11, 1.9, { parry: true, dmg: 1.2 }) },
    ] },
    { name: 'lockturn', title: 'The Lock Turns', trigger: 12, cd: 13, rest: 1.9, fx: 'gold', beats: [ // his sword is the key: it turns, stops, and turns back
      { t: 1.1, tell: 1.0, lock: 0.5, clip: 'spin', blow: sweep(13, 1.3, T * 0.55, 1.5, { n: 2, fan: T }) },
      { t: 3.1, tell: 0.5, lock: 0.5, clip: 'spin', blow: sweep(13, 1.3, -T * 0.55, 1.15, { n: 2, fan: T, turn: 0.4 }) },
      { t: 5.0, tell: 0.75, clip: 'crash', blow: disc(5.5, { dmg: 1.5 }) },
    ] },
    { name: 'nobodyleaves', title: 'Nobody Leaves', trigger: 24, cd: 15, phase: 2, rest: 2.3, fx: 'iron', say: 'The gate is SHUT.', beats: [ // up out of sight, down on you, and the floor rings with it, three times
      { t: 1.9, tell: 1.5, lock: 0.58, clip: 'crash', step: { to: 'on', from: 1.3, over: 1.3, high: 7 }, blow: disc(4.8, { from: 'hero', dmg: 1.7 }) },
      { t: 2.05, tell: 0.4, blow: wave(18, 9.5) },
      { t: 2.75, tell: 0.4, blow: wave(18, 9.5) },
      { t: 3.45, tell: 0.4, blow: wave(18, 9.5) },
      { t: 4.7, tell: 0.7, clip: 'heavy', step: hero(1.0, 0.5, 0.42), blow: arc(5.2, 2.6, { dmg: 1.3 }) },
    ] },
  ],

  // ---- The Mycelord: the valley's doctor, who found a cure for dying and would not stop giving it. Rounds, doses, cuttings.
  boss2: [
    { name: 'pruning', title: 'Pruning', trigger: 11, cd: 7, rest: 1.7, fx: 'spore', beats: [ // two quick cuts, a step away, and what he planted where he stood
      { t: 0.95, tell: 0.9, clip: 'flickA', step: hero(0.9, 0.4, 0.34), blow: arc(4.4, 1.9) },
      { t: 1.4, tell: 0.4, clip: 'flickB', mark: 'bed', blow: arc(4.4, 1.9) },
      { t: 2.0, tell: 0.1, step: { to: 'back', gap: 6, from: 0.45, over: 0.4, high: 1.2 } },
      { t: 2.6, tell: 0.8, clip: 'raise', blow: disc(3.6, { from: 'mark', mark: 'bed', dmg: 1.4, pool: null }) },
      { t: 3.5, tell: 0.7, clip: 'thrust', step: { to: 'through', gap: 3, from: 0.15, over: 0.2 }, blow: line(12, 1.8, { parry: true, dmg: 1.2 }) },
    ] },
    { name: 'rounds', title: 'The Rounds', trigger: 16, cd: 15, rest: 1.9, fx: 'spore', say: 'Bed by bed. Nobody is missed.', beats: [ // the beds open outward one row at a time, then back in, quicker
      { t: 1.2, tell: 1.0, clip: 'cast', step: { to: 'middle', from: 1.1, over: 0.8 }, blow: disc(4.6) },
      { t: 1.95, tell: 0.8, blow: ring(4.6, 9) },
      { t: 2.7, tell: 0.8, clip: 'raise', blow: ring(9, 16) },
      { t: 3.5, tell: 0.6, blow: ring(9, 16) },
      { t: 4.05, tell: 0.6, clip: 'cast', blow: ring(4.6, 9) },
      { t: 4.6, tell: 0.6, blow: disc(4.6) },
      { t: 5.3, tell: 0.7, clip: 'raise', blow: wave(15, 10, { inward: true }) },
    ] },
    { name: 'secondopinion', title: 'Second Opinion', trigger: 14, cd: 13, rest: 2.0, fx: 'spore', beats: [ // he cuts from four sides, and at each a cutting of himself stays and does it again
      { t: 1.0, tell: 0.9, lock: 0.32, clip: 'thrust', ghost: true, step: { to: 'side', gap: 2.4, turn: 1.3, from: 0.6, over: 0.3 }, blow: line(10, 1.7, { parry: true }), echo: { after: 2.0, tell: 0.7 } },
      { t: 1.65, tell: 0.45, lock: 0.3, clip: 'cutB', ghost: true, step: { to: 'side', gap: 2.4, turn: 1.5, from: 0.42, over: 0.26 }, blow: line(10, 1.7, { parry: true }), echo: { after: 2.0, tell: 0.7 } },
      { t: 2.25, tell: 0.45, lock: 0.3, clip: 'thrust', ghost: true, step: { to: 'side', gap: 2.4, turn: 1.7, from: 0.4, over: 0.26 }, blow: line(10, 1.7, { parry: true }), echo: { after: 2.0, tell: 0.7 } },
      { t: 5.2, tell: 0.8, clip: 'crash', step: { to: 'hero', gap: 0.4, from: 0.6, over: 0.5, high: 2.4 }, blow: disc(4.4, { dmg: 1.5 }) },
    ] },
    { name: 'twowards', title: 'Two Wards', trigger: 22, cd: 16, phase: 2, rest: 2.2, fx: 'spore', say: 'The sick to the left. The dead to the right.', beats: [ // half the room, then the other
      { t: 1.4, tell: 1.1, clip: 'sweepcast', step: { to: 'middle', from: 1.2, over: 0.8 }, blow: half(1, { dmg: 1.2 }) },
      { t: 2.45, tell: 0.85, clip: 'sweepcast', blow: half(-1, { dmg: 1.2 }) },
      { t: 3.35, tell: 0.75, clip: 'sweepcast', blow: half(1, { dmg: 1.2 }) },
      { t: 4.5, tell: 0.7, clip: 'cast', blow: wave(18, 9) },
      { t: 5.0, tell: 0.45, blow: wave(18, 9) },
    ] },
  ],

  // ---- The Unmade: someone's child, wished back and wished wrong. She has wings, a lullaby, and no idea how to stop.
  boss3: [
    { name: 'pinfeathers', title: 'Pinfeathers', trigger: 18, cd: 8, rest: 1.7, fx: 'void', beats: [ // feathers in a fan, feathers in its gaps, and then herself
      { t: 1.0, tell: 0.9, lock: 0.3, clip: 'raise', step: { to: 'back', gap: 4, from: 0.9, over: 0.5, high: 1.4 }, blow: line(22, 0.9, { n: 7, fan: 2.1, share: false }) },
      { t: 1.7, tell: 0.6, lock: 0.45, clip: 'sweepcast', blow: line(22, 0.9, { n: 6, fan: 1.75, share: false }) },
      { t: 2.7, tell: 0.75, lock: 0.25, clip: 'thrust', step: { to: 'through', gap: 4, from: 0.16, over: 0.2 }, blow: line(16, 2.2, { parry: true, dmg: 1.2 }) },
      { t: 3.5, tell: 0.6, clip: 'cutB', step: hero(0.8, 0.45, 0.36), blow: arc(4.8, 2.6) },
    ] },
    { name: 'cradle', title: 'The Cradle Rocks', trigger: 22, cd: 16, rest: 2.0, fx: 'gold', say: 'Side to side. Side to side.', beats: [ // the room rocks, and it rocks faster
      { t: 1.4, tell: 1.1, clip: 'sweepcast', step: { to: 'middle', from: 1.2, over: 0.9, high: 0.8 }, blow: half(1) },
      { t: 2.4, tell: 0.85, clip: 'sweepcast', blow: half(-1) },
      { t: 3.25, tell: 0.75, clip: 'sweepcast', blow: half(1) },
      { t: 3.95, tell: 0.65, clip: 'sweepcast', blow: half(-1) },
      { t: 4.8, tell: 0.7, clip: 'crash', blow: wave(18, 10) },
    ] },
    { name: 'wishingstar', title: 'Wishing Star', trigger: 16, cd: 15, phase: 2, rest: 2.4, fx: 'void', say: 'Star light. Star bright.', beats: [ // she draws a star through you in five strokes, and then it falls
      { t: 0.9, tell: 0.85, clip: 'raise', step: { to: 'star', i: 0, from: 0.8, over: 0.5, high: 1.5 } },
      { t: 1.55, tell: 1.1, lock: 9, clip: 'thrust', step: { to: 'star', i: 1, from: 0.12, over: 0.16, face: 'way' }, blow: line(13, 2, { star: 0, parry: true }) },
      { t: 2.05, tell: 1.0, lock: 9, clip: 'cutB', step: { to: 'star', i: 2, from: 0.12, over: 0.16, face: 'way' }, blow: line(13, 2, { star: 1, parry: true }) },
      { t: 2.5, tell: 0.95, lock: 9, clip: 'thrust', step: { to: 'star', i: 3, from: 0.12, over: 0.16, face: 'way' }, blow: line(13, 2, { star: 2, parry: true }) },
      { t: 2.9, tell: 0.9, lock: 9, clip: 'cutB', step: { to: 'star', i: 4, from: 0.12, over: 0.16, face: 'way' }, blow: line(13, 2, { star: 3, parry: true }) },
      { t: 3.25, tell: 0.85, lock: 9, clip: 'thrust', step: { to: 'star', i: 5, from: 0.12, over: 0.16, face: 'way' }, blow: line(13, 2, { star: 4, parry: true }) },
      { t: 4.7, tell: 1.2, lock: 9, clip: 'crash', step: { to: 'start', from: 0.9, over: 0.85, high: 6 }, blow: disc(6.2, { from: 'start', dmg: 1.8 }) },
    ] },
    { name: 'takeitback', title: 'Take It Back', trigger: 22, cd: 18, phase: 2, rest: 2.0, fx: 'gold', say: 'I take it back. I take it back. I take it back.', beats: [ // three rings home to her, and then everything out again
      { t: 1.1, tell: 1.0, lock: 9, clip: 'cast', blow: wave(15, 10, { inward: true }) },
      { t: 2.0, tell: 0.6, lock: 9, clip: 'cast', blow: wave(15, 10, { inward: true }) },
      { t: 2.8, tell: 0.6, lock: 9, clip: 'cast', blow: wave(15, 10, { inward: true }) },
      { t: 4.6, tell: 0.9, clip: 'crash', blow: disc(6, { dmg: 1.7 }) },
      { t: 4.8, tell: 0.4, blow: wave(18, 10) },
    ] },
    { name: 'againagain', title: 'Again, Again', trigger: 16, cd: 20, phase: 3, rest: 2.8, fx: 'void', say: 'Again! AGAIN!', beats: [ // the star once more, and each stroke of it a second time, by who she was
      { t: 0.9, tell: 0.85, clip: 'raise', step: { to: 'star', i: 0, from: 0.8, over: 0.5, high: 1.5 } },
      { t: 1.55, tell: 1.1, lock: 9, clip: 'thrust', ghost: true, step: { to: 'star', i: 1, from: 0.12, over: 0.16, face: 'way' }, blow: line(13, 2, { star: 0, parry: true }), echo: { after: 2.3, tell: 0.7 } },
      { t: 2.05, tell: 1.0, lock: 9, clip: 'cutB', ghost: true, step: { to: 'star', i: 2, from: 0.12, over: 0.16, face: 'way' }, blow: line(13, 2, { star: 1, parry: true }), echo: { after: 2.3, tell: 0.7 } },
      { t: 2.5, tell: 0.95, lock: 9, clip: 'thrust', ghost: true, step: { to: 'star', i: 3, from: 0.12, over: 0.16, face: 'way' }, blow: line(13, 2, { star: 2, parry: true }), echo: { after: 2.3, tell: 0.7 } },
      { t: 2.9, tell: 0.9, lock: 9, clip: 'cutB', ghost: true, step: { to: 'star', i: 4, from: 0.12, over: 0.16, face: 'way' }, blow: line(13, 2, { star: 3, parry: true }), echo: { after: 2.3, tell: 0.7 } },
      { t: 3.25, tell: 0.85, lock: 9, clip: 'thrust', ghost: true, step: { to: 'star', i: 5, from: 0.12, over: 0.16, face: 'way' }, blow: line(13, 2, { star: 4, parry: true }), echo: { after: 2.3, tell: 0.7 } },
      { t: 6.9, tell: 1.2, lock: 9, clip: 'crash', step: { to: 'start', from: 0.9, over: 0.85, high: 6 }, blow: disc(6.2, { from: 'start', dmg: 1.8 }) },
    ] },
  ],

  // ---- The Herald: he was going to read out a child's name the night the star fell, and has been reading ever since. Bells, bows, ribbons.
  herald: [
    { name: 'bells', title: 'Ring Every Bell', trigger: 18, cd: 9, rest: 1.8, fx: 'gold', beats: [ // each bell where you stood, and its peal running out from it
      { t: 1.0, tell: 0.95, clip: 'raise', say: 'Ring them!', blow: disc(2.6, { from: 'hero' }) },
      { t: 1.15, tell: 0.4, blow: wave(9, 7, { from: 'last' }) },
      { t: 2.0, tell: 0.8, clip: 'raise', blow: disc(2.6, { from: 'hero' }) },
      { t: 2.15, tell: 0.4, blow: wave(9, 7, { from: 'last' }) },
      { t: 3.0, tell: 0.8, clip: 'raise', say: 'Louder!', blow: disc(2.6, { from: 'hero' }) },
      { t: 3.15, tell: 0.4, blow: wave(9, 7, { from: 'last' }) },
      { t: 4.1, tell: 0.7, clip: 'thrust', step: thru(3), blow: line(12, 1.8, { parry: true, dmg: 1.2 }) },
    ] },
    { name: 'ribbon', title: 'The Ribbon Is Cut', trigger: 12, cd: 8, rest: 1.7, fx: 'gold', beats: [ // two long snips crossing on you, then a bow, and you do not want to be in front of the bow
      { t: 0.95, tell: 0.9, clip: 'cutA', step: hero(2.2, 0.5, 0.4), blow: across(16, 1.2, { from: 'hero', turn: 0.7, parry: true }) },
      { t: 1.45, tell: 0.45, clip: 'cutB', blow: across(16, 1.2, { from: 'hero', turn: -0.7, parry: true }) },
      { t: 2.7, tell: 0.95, clip: 'overhead', say: 'And so, we bow.', blow: arc(8, 1.5, { parry: false, dmg: 1.5 }) },
    ] },
    { name: 'procession', title: 'The Procession', trigger: 22, cd: 16, phase: 2, rest: 2.0, fx: 'gold', say: 'Make way! MAKE WAY!', beats: [ // it comes down the middle, then both sides, then he is at the head of it
      { t: 1.2, tell: 1.1, clip: 'sweepcast', blow: across(40, 3.4, { steady: true }) },
      { t: 2.1, tell: 0.85, blow: across(40, 3.4, { steady: true, at: [0, 5] }) },
      { t: 2.1, tell: 0.85, blow: across(40, 3.4, { steady: true, at: [0, -5] }) },
      { t: 3.0, tell: 0.85, clip: 'sweepcast', blow: across(40, 3.4, { steady: true }) },
      { t: 3.9, tell: 0.75, clip: 'thrust', step: thru(5, 0.2, 0.26), blow: line(18, 2.4, { parry: true, dmg: 1.3 }) },
      { t: 4.5, tell: 0.5, clip: 'cutB', step: hero(1), blow: arc(4.8, 2.6) },
    ] },
  ],

  // ---- The Asker: the star's first want, polite and patient. It asks; you choose; it takes the other one as well.
  asker: [
    { name: 'thisorthat', title: 'This, or That', trigger: 20, cd: 11, rest: 1.8, fx: 'gold', say: 'This? Or that?', beats: [ // two halves offered, and then the one you chose
      { t: 1.2, tell: 1.1, clip: 'sweepcast', blow: half(1) },
      { t: 2.1, tell: 0.8, clip: 'sweepcast', say: 'That, also.', blow: half(-1) },
      { t: 3.0, tell: 0.75, clip: 'raise', blow: disc(3.2, { from: 'hero' }) },
      { t: 3.6, tell: 0.5, clip: 'bolt', blow: line(20, 1.2, { n: 3, fan: 0.5, parry: true }) },
    ] },
    { name: 'granted3', title: 'Granted, Granted', trigger: 12, cd: 7, rest: 1.7, fx: 'gold', beats: [
      { t: 0.95, tell: 0.9, clip: 'cutB', say: 'Granted.', step: hero(1), blow: arc(4.8, 2.0) },
      { t: 1.6, tell: 0.5, clip: 'cutA', step: { to: 'behind', gap: 1, from: 0.42, over: 0.12 }, blow: arc(4.8, 2.0) },
      { t: 2.35, tell: 0.55, clip: 'thrust', step: { to: 'side', gap: 2, from: 0.45, over: 0.12 }, blow: line(9, 1.6, { parry: true }) },
      { t: 3.4, tell: 0.85, clip: 'crash', say: "'Tis granted.", step: { to: 'on', from: 0.7, over: 0.6, high: 3.5 }, blow: disc(4.4, { from: 'hero', dmg: 1.5 }) },
    ] },
    { name: 'fallingwishes', title: 'Every Wish Falleth', trigger: 22, cd: 15, phase: 2, rest: 2.2, fx: 'gold', say: 'Every wish falleth somewhere.', beats: [ // a sky of them, closing in, and one safe place that is not where you are
      { t: 1.2, tell: 1.0, clip: 'raise', step: mid(1.1, 0.9, 1), blow: disc(2.2, { from: 'hero', n: 6, scatter: 7 }) },
      { t: 1.9, tell: 0.9, blow: disc(2.2, { from: 'hero', n: 6, scatter: 7 }) },
      { t: 2.6, tell: 0.9, clip: 'raise', blow: disc(2.2, { from: 'hero', n: 6, scatter: 7 }) },
      { t: 4.6, tell: 1.5, clip: 'crash', blow: refuge(3.6, [7, 5], { from: 'middle', dmg: 1.6 }) },
    ] },
  ],

  // ---- The Cinder: the star's Ending. A fire that has been banked for nineteen years. It breathes, and the breath is the fight.
  cinder: [
    { name: 'breatheout', title: 'Breathe Out', trigger: 13, cd: 9, rest: 1.9, fx: 'fire', beats: [ // in (it draws), and out in three widening breaths
      { t: 1.3, tell: 1.1, clip: 'cast', say: 'Breathe in...', blow: wave(12, 9, { inward: true }) },
      { t: 2.5, tell: 0.85, clip: 'sweepcast', say: '...and out.', blow: arc(6, 1.1, { parry: false }) },
      { t: 3.0, tell: 0.8, blow: arc(9, 1.7, { parry: false }) },
      { t: 3.5, tell: 0.75, blow: arc(12, 2.3, { parry: false, dmg: 1.2 }) },
      { t: 4.4, tell: 0.6, clip: 'cutB', step: hero(1), blow: arc(4.8, 2.4) },
    ] },
    { name: 'coals', title: 'Walking on Coals', trigger: 14, cd: 8, rest: 1.7, fx: 'fire', beats: [ // it walks at you, and each footprint catches behind it
      { t: 0.95, tell: 0.9, clip: 'cutA', mark: 'a', step: hero(1), blow: arc(4.8, 2.0) },
      { t: 1.7, tell: 0.5, clip: 'cutB', mark: 'b', step: hero(1), blow: arc(4.8, 2.0) },
      { t: 2.2, tell: 0.75, blow: disc(3.2, { from: 'mark', mark: 'a' }) },
      { t: 2.45, tell: 0.5, clip: 'heavy', mark: 'c', step: hero(1), blow: arc(5, 2.2) },
      { t: 2.95, tell: 0.75, blow: disc(3.2, { from: 'mark', mark: 'b' }) },
      { t: 3.7, tell: 0.75, blow: disc(4, { from: 'mark', mark: 'c' }) },
      { t: 4.1, tell: 0.8, clip: 'crash', step: { to: 'on', from: 0.7, over: 0.6, high: 3 }, blow: disc(4, { from: 'hero', dmg: 1.4 }) },
    ] },
    { name: 'lastsummer', title: 'The Last Summer', trigger: 22, cd: 17, phase: 2, rest: 2.4, fx: 'fire', say: 'One more summer. All of it, at once.', beats: [ // spokes of fire that turn, twice, and the sun in the middle of them
      { t: 1.4, tell: 1.2, lock: 1, clip: 'raise', step: mid(1.3, 1.0), blow: sweep(18, 1.5, T * 0.3, 2.4, { n: 4, fan: T }) },
      { t: 4.3, tell: 0.6, lock: 0.6, clip: 'spin', blow: sweep(18, 1.5, -T * 0.3, 1.8, { n: 4, fan: T, turn: 0.3 }) },
      { t: 6.8, tell: 1.1, clip: 'crash', blow: disc(8, { dmg: 1.8 }) },
    ] },
  ],

  // ---- The Undertow: the star's Forgetting. It comes in, it goes out, and what it goes over is gone.
  undertow: [
    { name: 'ebbandflow', title: 'Ebb and Flow', trigger: 22, cd: 10, rest: 1.8, fx: 'water', beats: [ // rollers across the whole room, one after another, then the pull back
      { t: 1.1, tell: 1.0, clip: 'sweepcast', blow: across(40, 2.2, { at: [4, 0], turn: S4, steady: true }) },
      { t: 1.45, tell: 1.0, blow: across(40, 2.2, { at: [8.4, 0], turn: S4, steady: true }) },
      { t: 1.8, tell: 1.0, blow: across(40, 2.2, { at: [12.8, 0], turn: S4, steady: true }) },
      { t: 3.0, tell: 0.7, clip: 'cast', say: 'And back.', blow: wave(16, 11, { inward: true }) },
      { t: 4.4, tell: 0.8, clip: 'crash', blow: disc(5, { dmg: 1.4 }) },
    ] },
    { name: 'whatwasit', title: "What Was't?", trigger: 13, cd: 8, rest: 1.7, fx: 'water', beats: [ // it begins a blow, forgets it, and remembers it somewhere else
      { t: 1.2, tell: 0.9, clip: 'heavy', step: hero(1), blow: arc(5, 2.2) },
      { t: 2.2, tell: 0.8, clip: 'cast', say: "...What was't?", step: { to: 'back', gap: 5, from: 0.7, over: 0.4 }, blow: disc(2.6, { from: 'hero' }) },
      { t: 3.3, tell: 0.42, lock: 0.3, clip: 'cutA', say: 'Ah.', step: { to: 'behind', gap: 1, from: 0.4, over: 0.1 }, blow: arc(4.8, 2.4) },
      { t: 3.9, tell: 0.42, clip: 'cutB', step: hero(1), blow: arc(4.8, 2.4) },
    ] },
    { name: 'springtide', title: 'Spring Tide', trigger: 24, cd: 17, phase: 2, rest: 2.3, fx: 'water', say: 'Let thy name go. It is heavy.', beats: [ // the water takes a side of the room at a time, all the way round
      { t: 1.4, tell: 1.2, clip: 'raise', step: mid(1.3, 1.0), blow: half(1) },
      { t: 2.3, tell: 0.85, clip: 'sweepcast', blow: half(1, { turn: S4 }) },
      { t: 3.15, tell: 0.8, clip: 'sweepcast', blow: half(1, { turn: S4 * 2 }) },
      { t: 3.95, tell: 0.75, clip: 'sweepcast', blow: half(1, { turn: S4 * 3 }) },
      { t: 5.0, tell: 0.7, clip: 'crash', blow: wave(18, 11) },
      { t: 5.45, tell: 0.4, blow: wave(18, 11) },
    ] },
  ],

  // ---- The Rootmother: the star's Growing. Nothing she does stops when it lands; it goes on growing.
  rootmother: [
    { name: 'runners', title: 'Runners', trigger: 18, cd: 8, rest: 1.7, fx: 'root', beats: [ // roots run out in three, and each puts up shoots along itself a moment later
      { t: 1.0, tell: 0.95, clip: 'plant', blow: line(18, 1.4, { n: 3, fan: 1.1, parry: true }), echo: { after: 0.9, tell: 0.7, parry: false } },
      { t: 2.9, tell: 0.75, clip: 'plant', blow: line(18, 1.4, { n: 4, fan: 1.6, parry: true }), echo: { after: 0.9, tell: 0.7, parry: false } },
      { t: 4.7, tell: 0.7, clip: 'heavy', step: hero(1), blow: arc(5.4, 2.4, { dmg: 1.2 }) },
    ] },
    { name: 'rings', title: 'Count the Rings', trigger: 14, cd: 14, rest: 1.9, fx: 'root', say: 'Count them. One for every year.', beats: [ // a tree's rings, laid down thin and close: find the bare one
      { t: 1.2, tell: 1.1, clip: 'raise', blow: disc(3) },
      { t: 1.2, tell: 1.1, blow: ring(5.2, 7.4) },
      { t: 1.2, tell: 1.1, blow: ring(9.6, 11.8) },
      { t: 2.2, tell: 0.85, clip: 'raise', blow: ring(3, 5.2) },
      { t: 2.2, tell: 0.85, blow: ring(7.4, 9.6) },
      { t: 2.2, tell: 0.85, blow: ring(11.8, 14) },
      { t: 3.1, tell: 0.75, clip: 'raise', blow: disc(3) },
      { t: 3.1, tell: 0.75, blow: ring(5.2, 7.4) },
      { t: 3.1, tell: 0.75, blow: ring(9.6, 11.8) },
      { t: 4.1, tell: 0.7, clip: 'crash', blow: wave(16, 9) },
    ] },
    { name: 'upagain', title: 'Up Again, Ever Up', trigger: 14, cd: 15, phase: 2, rest: 2.3, fx: 'root', say: 'Up. Up again. Ever up again.', beats: [ // the same three blows, and every one of them grows back
      { t: 1.0, tell: 0.95, clip: 'cutA', ghost: true, step: hero(1), blow: arc(5, 2.2), echo: { after: 1.9, tell: 0.7 } },
      { t: 1.7, tell: 0.5, clip: 'cutB', ghost: true, step: hero(1), blow: arc(5, 2.2), echo: { after: 1.9, tell: 0.7 } },
      { t: 2.4, tell: 0.5, clip: 'heavy', ghost: true, step: hero(1), blow: arc(5, 2.2), echo: { after: 1.9, tell: 0.7 } },
      { t: 5.6, tell: 1.0, clip: 'crash', step: { to: 'on', from: 0.85, over: 0.7, high: 3 }, blow: disc(5.4, { from: 'hero', dmg: 1.6 }) },
    ] },
  ],

  // ---- The Choir: the star's Remembering. It fights in time: verses in fours, the last beat held.
  choir: [
    { name: 'firstverse', title: 'First Verse', trigger: 18, cd: 8, rest: 1.7, fx: 'song', beats: [ // four beats, rest, four beats: the bar never changes
      { t: 1.0, tell: 0.95, clip: 'bolt', blow: line(20, 1.1, { parry: true }) },
      { t: 1.5, tell: 0.48, clip: 'bolt', blow: line(20, 1.1, { parry: true }) },
      { t: 2.0, tell: 0.48, clip: 'bolt', blow: line(20, 1.1, { parry: true }) },
      { t: 2.5, tell: 0.48, clip: 'sweepcast', blow: line(20, 1.1, { n: 5, fan: 1.4 }) },
      { t: 3.5, tell: 0.7, clip: 'bolt', blow: line(20, 1.1, { parry: true }) },
      { t: 4.0, tell: 0.48, clip: 'bolt', blow: line(20, 1.1, { parry: true }) },
      { t: 4.5, tell: 0.48, clip: 'bolt', blow: line(20, 1.1, { parry: true }) },
      { t: 5.0, tell: 0.48, clip: 'raise', blow: wave(16, 10) },
    ] },
    { name: 'round', title: 'Sung as a Round', trigger: 16, cd: 13, rest: 1.9, fx: 'song', say: 'And now the second voices.', beats: [ // each ring comes in while the last is still sounding
      { t: 1.2, tell: 1.0, clip: 'raise', step: mid(1.1, 0.9), blow: wave(17, 7) },
      { t: 2.0, tell: 0.5, blow: wave(17, 7) },
      { t: 2.8, tell: 0.5, clip: 'raise', blow: wave(17, 9, { inward: true }) },
      { t: 3.4, tell: 0.5, blow: wave(17, 9, { inward: true }) },
      { t: 4.8, tell: 0.9, clip: 'crash', blow: disc(5.6, { dmg: 1.5 }) },
    ] },
    { name: 'thirdrow', title: 'The Third Row', trigger: 24, cd: 16, phase: 2, rest: 2.3, fx: 'song', say: 'He standeth in the third row. Find him.', beats: [ // rows of singers across the room; one row in four is silent, and it moves
      ...[[1.3, 1.2, 0], [2.6, 0.95, 1], [3.7, 0.85, 3], [4.7, 0.8, 2]].flatMap(([t, tell, bare]) => [0, 1, 2, 3].filter((k) => k !== bare).map((k) => ({ t, tell, clip: k === (bare ? 0 : 1) ? 'raise' : undefined, blow: across(40, 3.7, { from: 'middle', at: [-6 + k * 4, 0], turn: S4 }) }))),
      { t: 5.9, tell: 0.9, clip: 'sweepcast', blow: wave(18, 10) },
    ] },
  ],

  // ---- The Stillness: the star's Enough. It wants you to stop. Half its blows only find those who move.
  stillness: [
    { name: 'bestill', title: 'Be Still', do: 'Stand still as the light goes out', trigger: 20, cd: 10, rest: 1.8, fx: 'hush', say: 'Be still.', beats: [
      { t: 1.4, tell: 1.2, clip: 'raise', blow: still() },
      { t: 2.3, tell: 0.7, clip: 'cutB', step: hero(1), blow: arc(4.8, 2.2) },
      { t: 3.4, tell: 0.9, clip: 'raise', say: 'Still.', blow: still() },
      { t: 4.2, tell: 0.7, clip: 'raise', blow: disc(3, { from: 'hero' }) },
    ] },
    { name: 'longpause', title: 'The Long Pause', trigger: 13, cd: 8, rest: 1.7, fx: 'hush', beats: [ // one cut; a silence; one cut; a longer silence
      { t: 1.0, tell: 0.95, clip: 'cutA', step: hero(1), blow: arc(4.8, 2.2) },
      { t: 2.6, tell: 1.2, clip: 'heavy', blow: arc(5.2, 2.2) },
      { t: 4.8, tell: 1.8, lock: 0.3, clip: 'overhead', say: '...', step: hero(1.6, 0.4, 0.3), blow: line(14, 2.4, { parry: true, dmg: 1.6 }) },
    ] },
    { name: 'enough', title: 'Enough', do: 'Reach the quiet place, then stand still', trigger: 24, cd: 17, phase: 2, rest: 2.5, fx: 'hush', say: 'Here thou needest want for naught.', beats: [ // it empties the room, leaves you one place, and asks you not to leave it
      { t: 1.9, tell: 1.7, clip: 'raise', step: mid(1.5, 1.2), blow: refuge(3.4, [6, -6], { from: 'middle', dmg: 1.4 }) },
      { t: 3.0, tell: 0.9, clip: 'raise', blow: still() },
      { t: 4.8, tell: 1.5, clip: 'raise', blow: refuge(3.4, [-6, 6], { from: 'middle', dmg: 1.4 }) },
      { t: 5.9, tell: 0.9, clip: 'raise', blow: still() },
      { t: 7.1, tell: 0.9, clip: 'crash', blow: disc(6, { dmg: 1.6 }) },
    ] },
  ],

  // ---- Ianitor, the Doorkeeper: every door in the room is his. He leaves by one and comes in by another.
  ianitor: [
    { name: 'inandout', title: 'In, or Out?', trigger: 16, cd: 7, rest: 1.7, fx: 'gold', beats: [ // through a door behind you, a door beside you, a door over you
      { t: 1.0, tell: 0.95, lock: 0.3, clip: 'cutA', step: { to: 'behind', gap: 1.2, from: 0.8, over: 0.08 }, blow: arc(4.8, 2.0) },
      { t: 1.9, tell: 0.55, clip: 'thrust', step: { to: 'side', gap: 3, from: 0.5, over: 0.08 }, blow: line(11, 1.6, { parry: true }) },
      { t: 2.8, tell: 0.55, clip: 'cutB', step: { to: 'behind', gap: 1.2, from: 0.5, over: 0.08 }, blow: arc(4.8, 2.0) },
      { t: 3.9, tell: 0.85, clip: 'crash', step: { to: 'on', from: 0.7, over: 0.6, high: 5 }, blow: disc(4.4, { from: 'hero', dmg: 1.5 }) },
    ] },
    { name: 'corridor', title: 'The Corridor', trigger: 22, cd: 14, rest: 1.9, fx: 'gold', say: 'Every door standeth open. Choose.', beats: [ // walls either side of you and something coming down between them
      { t: 1.2, tell: 1.1, clip: 'raise', blow: across(40, 9, { steady: true, at: [0, 6.6] }) },
      { t: 1.2, tell: 1.1, blow: across(40, 9, { steady: true, at: [0, -6.6] }) },
      { t: 2.1, tell: 0.7, clip: 'thrust', step: thru(5, 0.2, 0.26), blow: line(20, 2.6, { steady: true, parry: true, dmg: 1.2 }) },
      { t: 3.4, tell: 0.95, clip: 'raise', blow: across(40, 9, { steady: true, turn: S4, from: 'hero', at: [6.6, 0] }) },
      { t: 3.4, tell: 0.95, blow: across(40, 9, { steady: true, turn: S4, from: 'hero', at: [-6.6, 0] }) },
      { t: 4.3, tell: 0.7, clip: 'thrust', step: thru(5, 0.2, 0.26), blow: line(20, 2.6, { parry: true, dmg: 1.2 }) },
    ] },
    { name: 'barred', title: 'Barred', trigger: 22, cd: 17, phase: 2, rest: 2.2, fx: 'gold', say: 'Barred. Barred. Barred.', beats: [ // the room divided in four, and three of them shut
      { t: 1.3, tell: 1.2, clip: 'raise', step: mid(1.2, 0.9), blow: half(1) }, { t: 1.3, tell: 1.2, blow: half(1, { turn: S4 }) },
      { t: 2.5, tell: 0.95, clip: 'sweepcast', blow: half(-1) }, { t: 2.5, tell: 0.95, blow: half(1, { turn: S4 }) },
      { t: 3.6, tell: 0.9, clip: 'sweepcast', blow: half(-1) }, { t: 3.6, tell: 0.9, blow: half(-1, { turn: S4 }) },
      { t: 4.8, tell: 0.8, clip: 'cast', blow: wave(18, 10) },
    ] },
  ],

  // ---- The Arbiter: a court. The gavel falls in threes; the scales come down on one side and then have to be made even.
  arbiter: [
    { name: 'order', title: 'Order', trigger: 13, cd: 7, rest: 1.7, fx: 'gold', beats: [ // three raps of the gavel, each quicker, and the floor answers the last
      { t: 1.0, tell: 0.95, clip: 'overhead', step: hero(1.2), blow: disc(3, { at: [3, 0], parry: true }) },
      { t: 1.7, tell: 0.5, clip: 'overhead', step: hero(1.2), blow: disc(3, { at: [3, 0], parry: true }) },
      { t: 2.25, tell: 0.42, clip: 'overhead', say: 'Order!', step: hero(1.2, 0.3, 0.26), blow: disc(3, { at: [3, 0], parry: true }) },
      { t: 3.2, tell: 0.75, blow: ring(3, 7.5) },
    ] },
    { name: 'weighed', title: 'Weighed', trigger: 22, cd: 13, rest: 1.9, fx: 'gold', say: 'Weighed...', beats: [ // the scales: down on one side, down on the other, then level
      { t: 1.3, tell: 1.15, clip: 'sweepcast', step: mid(1.1, 0.8), blow: half(1) },
      { t: 2.2, tell: 0.8, clip: 'sweepcast', blow: half(-1) },
      { t: 3.2, tell: 0.9, clip: 'overhead', say: '...and found even.', blow: across(40, 4.4, { steady: true, dmg: 1.4 }) },
      { t: 4.2, tell: 0.7, clip: 'cast', blow: wave(18, 10) },
    ] },
    { name: 'sentence', title: 'Sentence', trigger: 24, cd: 16, phase: 2, rest: 2.3, fx: 'gold', say: 'Hear thy sentence.', beats: [ // read clause by clause: spokes, the spaces between them, and the full stop
      { t: 1.3, tell: 1.15, clip: 'raise', step: mid(1.2, 0.9), blow: line(20, 2.6, { n: 6, fan: T, steady: true }) },
      { t: 2.3, tell: 0.85, clip: 'raise', blow: line(20, 2.6, { n: 6, fan: T, steady: true, turn: T / 12 }) },
      { t: 3.2, tell: 0.8, clip: 'raise', blow: line(20, 2.6, { n: 6, fan: T, steady: true }) },
      { t: 4.4, tell: 1.0, clip: 'crash', say: 'So be it.', step: { to: 'on', from: 0.8, over: 0.7, high: 6 }, blow: disc(5, { from: 'hero', dmg: 1.8 }) },
    ] },
  ],

  // ---- Desiderium, the Want: hands. It reaches, it pulls, it takes what is nearest, and it is never the last time.
  desiderium: [
    { name: 'mine', title: 'Mine', trigger: 14, cd: 7, rest: 1.7, fx: 'blood', beats: [ // it snatches, and snatches, and snatches
      { t: 0.95, tell: 0.9, clip: 'flickA', say: 'Mine.', step: hero(0.8), blow: arc(4.2, 1.6) },
      { t: 1.35, tell: 0.36, clip: 'flickB', step: hero(0.8, 0.3, 0.24), blow: arc(4.2, 1.6) },
      { t: 1.75, tell: 0.36, clip: 'flickA', say: 'Mine.', step: hero(0.8, 0.3, 0.24), blow: arc(4.2, 1.6) },
      { t: 2.15, tell: 0.36, clip: 'flickB', step: hero(0.8, 0.3, 0.24), blow: arc(4.2, 1.6) },
      { t: 3.2, tell: 0.9, clip: 'crash', say: 'MINE.', blow: disc(4.8, { dmg: 1.5 }) },
    ] },
    { name: 'reaching', title: 'Reaching', trigger: 20, cd: 12, rest: 1.9, fx: 'blood', beats: [ // hands out of the floor along five lines, closing on where you stand
      { t: 1.1, tell: 1.0, clip: 'cast', blow: across(18, 1.3, { from: 'hero', n: 3, fan: 2.1, steady: true }) },
      { t: 2.1, tell: 0.8, clip: 'cast', blow: across(18, 1.3, { from: 'hero', n: 4, fan: 2.4, steady: true }) },
      { t: 3.1, tell: 0.8, clip: 'cast', blow: wave(9, 6, { from: 'hero', inward: true }) },
      { t: 4.3, tell: 0.7, clip: 'thrust', step: thru(3), blow: line(12, 1.8, { parry: true, dmg: 1.2 }) },
    ] },
    { name: 'allofit', title: 'All of It', trigger: 24, cd: 16, phase: 2, rest: 2.4, fx: 'blood', say: 'All of it. ALL.', beats: [ // it draws everything in, eats the middle, and is sick of it
      { t: 1.2, tell: 1.1, clip: 'cast', step: mid(1.1, 0.8), blow: wave(17, 10, { inward: true }) },
      { t: 2.0, tell: 0.6, blow: wave(17, 10, { inward: true }) },
      { t: 2.8, tell: 0.6, clip: 'cast', blow: wave(17, 10, { inward: true }) },
      { t: 4.5, tell: 1.0, clip: 'crash', blow: disc(7.5, { dmg: 1.7 }) },
      { t: 5.3, tell: 0.75, clip: 'raise', blow: ring(7.5, 20) },
    ] },
  ],

  // ---- Fiat, the Answer: it has never said no. Light, straight and absolute, and three words to end on.
  fiat: [
    { name: 'lux', title: 'Fiat Lux', trigger: 22, cd: 8, rest: 1.8, fx: 'gold', beats: [ // light along one line, along two, along four
      { t: 1.0, tell: 0.95, clip: 'raise', blow: across(40, 1.8, {}) },
      { t: 1.8, tell: 0.7, clip: 'raise', blow: across(40, 1.8, { n: 2, fan: S4 * 2, turn: S4 }) },
      { t: 2.7, tell: 0.75, clip: 'raise', say: 'And there was.', blow: across(40, 1.8, { n: 4, fan: T, turn: 0.4 }) },
      { t: 3.6, tell: 0.7, clip: 'heavy', step: hero(1), blow: arc(5.4, 2.4, { dmg: 1.2 }) },
    ] },
    { name: 'letitbe', title: 'Let It Be Done', trigger: 14, cd: 12, rest: 1.9, fx: 'gold', beats: [ // three words. it means all of them
      { t: 1.1, tell: 1.0, clip: 'overhead', say: 'Let.', step: hero(1.4), blow: line(14, 2.2, { parry: true }) },
      { t: 2.0, tell: 0.65, clip: 'overhead', say: 'It.', step: hero(1.4), blow: line(14, 2.2, { parry: true }) },
      { t: 3.2, tell: 1.0, clip: 'crash', say: 'Be.', step: { to: 'on', from: 0.85, over: 0.75, high: 5 }, blow: disc(4.6, { from: 'hero', dmg: 1.6 }) },
      { t: 3.35, tell: 0.4, blow: wave(16, 10) },
    ] },
    { name: 'sevendays', title: 'Seven Days', trigger: 24, cd: 18, phase: 2, rest: 2.8, fx: 'gold', say: 'And on the seventh...', beats: [ // six works, one after another, and then it rests: that is your opening
      { t: 1.2, tell: 1.1, clip: 'raise', step: mid(1.1, 0.8), blow: half(1) },
      { t: 2.0, tell: 0.75, clip: 'sweepcast', blow: half(-1) },
      { t: 2.8, tell: 0.75, clip: 'raise', blow: disc(5) },
      { t: 3.5, tell: 0.7, clip: 'raise', blow: ring(5, 20) },
      { t: 4.3, tell: 0.75, clip: 'raise', blow: line(20, 2.2, { n: 8, fan: T, steady: true }) },
      { t: 5.1, tell: 0.7, clip: 'crash', blow: wave(18, 11) },
    ] },
  ],

  // (Omnividens has a fight of its own, an eye that stands where it is and is looked down: sim/still.js. It does not dance.)

  // ================ Chapter 2 ================
  // ---- Vesper of the Unbound: a duellist who keeps wolves. Fast, light, showing off; she comes in on a curve and never stays.
  vesper: [
    { name: 'closerlook', title: 'A Closer Look', trigger: 13, cd: 6, rest: 1.5, fx: 'fire', beats: [
      { t: 0.95, tell: 0.9, clip: 'flickA', step: { to: 'side', gap: 1, turn: 1.1, from: 0.5, over: 0.34 }, blow: arc(3.8, 1.6) },
      { t: 1.35, tell: 0.36, clip: 'flickB', step: { to: 'side', gap: 1, turn: 1.6, alt: true, from: 0.34, over: 0.22 }, blow: arc(3.8, 1.6) },
      { t: 1.75, tell: 0.36, clip: 'whirl', step: { to: 'side', gap: 0.8, turn: 2.2, from: 0.34, over: 0.24 }, blow: disc(3.2, { parry: true }) },
      { t: 2.7, tell: 0.75, clip: 'thrust', step: thru(5, 0.14, 0.16), blow: line(13, 1.4, { parry: true, dmg: 1.3 }) },
    ] },
    { name: 'wolfrun', title: 'Up, My Wolves', trigger: 20, cd: 12, rest: 1.7, fx: 'fire', beats: [ // three run past you from behind her, one after another, and she is the fourth
      { t: 1.1, tell: 1.0, clip: 'raise', say: 'Up, my wolves.', step: { to: 'back', gap: 4, from: 0.9, over: 0.5 }, blow: across(26, 1.5, { from: 'hero', turn: -0.8, parry: true }) },
      { t: 1.7, tell: 0.7, blow: across(26, 1.5, { from: 'hero', turn: 0.8, parry: true }) },
      { t: 2.3, tell: 0.7, blow: across(26, 1.5, { from: 'hero', turn: S4, parry: true }) },
      { t: 3.0, tell: 0.6, clip: 'scissor', step: thru(3, 0.14, 0.16), blow: line(14, 1.6, { parry: true, dmg: 1.3 }) },
    ] },
    { name: 'ashremembers', title: 'Ash Remembers', trigger: 14, cd: 13, phase: 2, rest: 2.0, fx: 'fire', say: 'Ash remembers being fire.', beats: [ // everywhere she was goes up again
      { t: 0.95, tell: 0.9, clip: 'flickA', step: { to: 'side', gap: 1, turn: 1.2, from: 0.5, over: 0.34 }, blow: arc(3.8, 1.8), echo: { after: 1.7, tell: 0.6, parry: false } },
      { t: 1.45, tell: 0.4, clip: 'flickB', step: { to: 'side', gap: 1, turn: 1.6, from: 0.36, over: 0.24 }, blow: arc(3.8, 1.8), echo: { after: 1.7, tell: 0.6, parry: false } },
      { t: 1.95, tell: 0.4, clip: 'whirl', step: { to: 'side', gap: 1, turn: 1.6, from: 0.36, over: 0.24 }, blow: disc(3.4, { parry: true }), echo: { after: 1.7, tell: 0.6, parry: false } },
      { t: 4.4, tell: 0.7, clip: 'thrust', step: thru(5, 0.14, 0.16), blow: line(13, 1.5, { parry: true, dmg: 1.3 }) },
    ] },
  ],

  // ---- The Walking Cairn: stones that climb back on. Slow, enormous, and the ground does its fighting.
  cairnlord: [
    { name: 'standup', title: 'It Stands Up', trigger: 14, cd: 8, rest: 2.0, fx: 'stone', beats: [ // a step, a step, and a fall
      { t: 1.2, tell: 1.1, clip: 'plant', step: hero(2, 0.7, 0.6), blow: disc(4.2) },
      { t: 2.4, tell: 0.95, clip: 'plant', step: hero(2, 0.7, 0.6), blow: disc(4.2) },
      { t: 2.6, tell: 0.4, blow: wave(12, 7) },
      { t: 4.2, tell: 1.2, clip: 'overhead', blow: line(16, 4, { dmg: 1.7 }) },
    ] },
    { name: 'climbback', title: 'They Climb Back On', trigger: 20, cd: 12, rest: 1.9, fx: 'stone', beats: [ // stones thrown off it, and the same stones coming home
      { t: 1.2, tell: 1.1, clip: 'cast', blow: disc(2.2, { n: 7, fan: T, out: 6 }) },
      { t: 2.2, tell: 0.8, blow: disc(2.2, { n: 9, fan: T, out: 10.5, turn: 0.3 }) },
      { t: 3.4, tell: 0.7, clip: 'raise', blow: wave(16, 8, { inward: true }) },
      { t: 4.8, tell: 0.9, clip: 'crash', blow: disc(5, { dmg: 1.4 }) },
    ] },
    { name: 'topoffold', title: 'The Top of the Fold', trigger: 24, cd: 16, phase: 2, rest: 2.4, fx: 'stone', beats: [ // the hillside comes down in lanes, high lane first
      { t: 1.4, tell: 1.25, clip: 'raise', blow: across(44, 3, { from: 'middle', at: [-9, 0], turn: S4 }) },
      { t: 1.9, tell: 1.1, blow: across(44, 3, { from: 'middle', at: [-3, 0], turn: S4 }) },
      { t: 2.4, tell: 1.1, blow: across(44, 3, { from: 'middle', at: [3, 0], turn: S4 }) },
      { t: 2.9, tell: 1.1, blow: across(44, 3, { from: 'middle', at: [9, 0], turn: S4 }) },
      { t: 4.0, tell: 0.95, clip: 'raise', blow: across(44, 3, { from: 'middle', at: [6, 0], turn: S4 }) },
      { t: 4.0, tell: 0.95, blow: across(44, 3, { from: 'middle', at: [-6, 0], turn: S4 }) },
      { t: 4.0, tell: 0.95, blow: across(44, 3, { from: 'middle', at: [0, 0], turn: S4 }) },
      { t: 5.6, tell: 1.1, clip: 'overhead', step: hero(2.2, 0.7, 0.6), blow: disc(5.4, { at: [3, 0], dmg: 1.6 }) },
    ] },
  ],

  // ---- The Circle's Keeper: a believer with a piece of chalk. Everything is circles; inside, outside, on the line.
  circlekeeper: [
    { name: 'stepinside', title: 'Step Into the Circle', trigger: 18, cd: 9, rest: 1.7, fx: 'shadow', say: 'Step into the circle.', beats: [ // drawn round you: in, out, in
      { t: 1.1, tell: 1.0, clip: 'cast', blow: ring(3, 7, { from: 'hero', steady: true }) },
      { t: 2.0, tell: 0.8, blow: disc(3, { from: 'last' }) },
      { t: 2.8, tell: 0.7, clip: 'cast', blow: ring(3, 7, { from: 'last' }) },
      { t: 3.6, tell: 0.7, clip: 'bolt', blow: line(18, 1.1, { n: 3, fan: 0.6, parry: true }) },
    ] },
    { name: 'chalk', title: 'Chalk', trigger: 12, cd: 7, rest: 1.7, fx: 'shadow', beats: [ // he turns on his heel with his arm out, once round and back
      { t: 1.0, tell: 0.95, lock: 0.6, clip: 'spin', step: hero(2, 0.5, 0.4), blow: sweep(9, 1.4, T * 0.95, 1.1) },
      { t: 2.6, tell: 0.6, lock: 0.5, clip: 'spin', blow: sweep(9, 1.4, -T * 0.95, 0.9) },
      { t: 4.1, tell: 0.7, clip: 'raise', blow: wave(10, 8, { inward: true, from: 'hero' }) },
    ] },
    { name: 'itislooking', title: 'It Is Looking', do: 'Stand still when it looks', trigger: 24, cd: 15, phase: 2, rest: 2.3, fx: 'shadow', say: "It's looking. Can you feel it looking?", beats: [
      { t: 1.4, tell: 1.2, clip: 'raise', blow: still() },
      { t: 2.5, tell: 0.9, clip: 'cast', blow: disc(3, { from: 'hero' }) },
      { t: 3.6, tell: 0.9, clip: 'raise', blow: still() },
      { t: 4.7, tell: 0.9, clip: 'cast', blow: ring(3.2, 20, { from: 'hero', steady: true }) },
    ] },
  ],

  // ---- The Ash Mother: a wolf. She circles, she feints, she goes for the legs, and the whole den moves when she does.
  ashmother: [
    { name: 'circling', title: 'She Circles', trigger: 14, cd: 6, rest: 1.5, fx: 'fire', beats: [ // round you, round you, and in from the side you left open
      { t: 1.0, tell: 0.2, step: { to: 'side', gap: 5, turn: 1.4, from: 0.9, over: 0.7 } },
      { t: 1.6, tell: 0.7, clip: 'thrust', step: thru(5, 0.16, 0.2), blow: line(14, 1.8, { parry: true }) },
      { t: 2.6, tell: 0.7, clip: 'thrust', step: thru(5, 0.16, 0.2), blow: line(14, 1.8, { parry: true }) },
      { t: 3.3, tell: 0.45, clip: 'flickA', step: hero(0.8), blow: arc(4.4, 2.2) },
      { t: 3.75, tell: 0.4, clip: 'flickB', blow: arc(4.4, 2.2) },
    ] },
    { name: 'pounce3', title: 'Low and Burning', trigger: 18, cd: 10, rest: 1.8, fx: 'fire', beats: [ // three pounces, the second one short
      { t: 1.3, tell: 1.0, lock: 0.45, clip: 'crash', step: { to: 'on', from: 0.7, over: 0.62, high: 2.6 }, blow: disc(3.4, { from: 'hero' }) },
      { t: 2.0, tell: 0.6, lock: 0.32, clip: 'crash', step: { to: 'on', from: 0.42, over: 0.36, high: 1.4 }, blow: disc(3, { from: 'hero' }) },
      { t: 3.3, tell: 1.0, lock: 0.45, clip: 'crash', step: { to: 'on', from: 0.8, over: 0.72, high: 3.4 }, blow: disc(4, { from: 'hero', dmg: 1.4 }) },
      { t: 3.45, tell: 0.4, blow: wave(12, 9) },
    ] },
    { name: 'wholeden', title: 'The Whole Den', trigger: 24, cd: 14, phase: 2, rest: 2.1, fx: 'fire', say: 'The whole den howls with her.', beats: [ // the pack runs the room in lines, crossing, and she runs last
      { t: 1.4, tell: 1.2, clip: 'raise', blow: across(44, 1.6, { from: 'hero', n: 3, fan: 0.01, steady: true, spread: 4.4 }) },
      { t: 2.3, tell: 0.85, blow: across(44, 1.6, { from: 'hero', n: 3, fan: 0.01, steady: true, turn: S4, spread: 4.4 }) },
      { t: 3.2, tell: 0.85, blow: across(44, 1.6, { from: 'hero', n: 4, fan: 0.01, steady: true, turn: S4 / 2, spread: 4.4 }) },
      { t: 4.2, tell: 0.7, clip: 'thrust', step: thru(6, 0.16, 0.2), blow: line(18, 2, { parry: true, dmg: 1.3 }) },
    ] },
  ],

  // ---- Marshal Ondra: she has read the report on you. Every string has a door left open, and the next blow is behind it.
  ondra: [
    { name: 'openguard', title: 'An Open Door', trigger: 13, cd: 6, rest: 1.4, fx: 'iron', beats: [ // the third cut waits for the step you take after the second
      { t: 0.9, tell: 0.85, clip: 'cutA', step: hero(1), blow: arc(4, 1.8) },
      { t: 1.3, tell: 0.38, clip: 'cutB', blow: arc(4, 1.8) },
      { t: 2.15, tell: 0.7, lock: 0.32, clip: 'heavy', step: { to: 'behind', gap: 1, from: 0.4, over: 0.16 }, blow: arc(4.4, 2.0) },
      { t: 2.55, tell: 0.36, clip: 'thrust', step: thru(3, 0.12, 0.14), blow: line(10, 1.4, { parry: true }) },
    ] },
    { name: 'lattice4', title: 'Lattice', trigger: 20, cd: 11, rest: 1.7, fx: 'iron', say: 'Every way out is just another way in.', beats: [ // a grid; then the same grid, half a step over
      { t: 1.1, tell: 1.0, clip: 'cast', blow: across(44, 1.2, { from: 'hero', n: 4, fan: 0.01, steady: true, spread: 4 }) },
      { t: 1.1, tell: 1.0, blow: across(44, 1.2, { from: 'hero', n: 4, fan: 0.01, steady: true, turn: S4, spread: 4 }) },
      { t: 2.0, tell: 0.8, clip: 'cast', blow: across(44, 1.2, { from: 'hero', n: 3, fan: 0.01, steady: true, spread: 4 }) },
      { t: 2.0, tell: 0.8, blow: across(44, 1.2, { from: 'hero', n: 3, fan: 0.01, steady: true, turn: S4, spread: 4 }) },
      { t: 2.8, tell: 0.55, clip: 'scissor', step: hero(0.8, 0.4, 0.26), blow: arc(4.2, 2.2) },
    ] },
    { name: 'readthereport', title: 'I Read the Report', trigger: 14, cd: 14, phase: 2, rest: 2.1, fx: 'iron', say: 'Vesper told me you were a three.', beats: [ // nine blows, three threes, each three at another pace
      { t: 0.9, tell: 0.85, clip: 'cutA', step: hero(1), blow: arc(4, 1.8) }, { t: 1.4, tell: 0.45, clip: 'cutB', step: hero(1, 0.3, 0.24), blow: arc(4, 1.8) }, { t: 1.9, tell: 0.45, clip: 'cutA', step: hero(1, 0.3, 0.24), blow: arc(4, 1.8) },
      { t: 2.7, tell: 0.6, clip: 'flickA', step: hero(0.8), blow: arc(3.8, 1.6) }, { t: 3.05, tell: 0.34, clip: 'flickB', step: hero(0.8, 0.26, 0.2), blow: arc(3.8, 1.6) }, { t: 3.4, tell: 0.34, clip: 'flickA', step: hero(0.8, 0.26, 0.2), blow: arc(3.8, 1.6) },
      { t: 4.4, tell: 0.85, clip: 'heavy', step: hero(1), blow: arc(4.4, 2) }, { t: 5.2, tell: 0.7, clip: 'heavy', step: hero(1), blow: arc(4.4, 2) }, { t: 6.1, tell: 0.8, clip: 'overhead', blow: line(14, 2.2, { dmg: 1.6 }) },
    ] },
  ],

  // ---- What Looks Back: it hits where it is looking, and then where you were.
  lookback: [
    { name: 'seen', title: 'Seen', trigger: 22, cd: 8, rest: 1.8, fx: 'void', beats: [ // a look that follows you, held, and held, and then shut
      { t: 1.4, tell: 1.3, lock: 0.42, clip: 'cast', blow: line(24, 1.6) },
      { t: 2.2, tell: 0.7, lock: 0.4, clip: 'cast', blow: line(24, 1.6) },
      { t: 2.9, tell: 0.6, lock: 0.38, clip: 'cast', blow: line(24, 1.6) },
      { t: 4.0, tell: 0.9, clip: 'raise', blow: wave(18, 10) },
    ] },
    { name: 'already', title: 'It Was Already Looking', trigger: 22, cd: 12, rest: 1.9, fx: 'void', beats: [ // where you were, where you were, where you were; keep going
      { t: 1.1, tell: 0.9, clip: 'raise', blow: disc(2.8, { from: 'past' }) }, { t: 1.6, tell: 0.7, blow: disc(2.8, { from: 'past' }) }, { t: 2.1, tell: 0.7, blow: disc(2.8, { from: 'past' }) },
      { t: 2.6, tell: 0.7, clip: 'raise', blow: disc(2.8, { from: 'past' }) }, { t: 3.1, tell: 0.7, blow: disc(2.8, { from: 'past' }) },
      { t: 4.2, tell: 0.75, clip: 'bolt', blow: line(22, 1.4, { n: 3, fan: 0.7, parry: true }) },
    ] },
    { name: 'blink', title: 'Blink', do: 'Stay ahead of the look, and be still when it shuts', trigger: 24, cd: 16, phase: 2, rest: 2.4, fx: 'void', beats: [
      { t: 1.4, tell: 1.2, lock: 1, clip: 'spin', step: mid(1.2, 0.9), blow: sweep(20, 2.2, T * 0.9, 3.4, { n: 2, fan: T }) },
      { t: 5.6, tell: 1.0, clip: 'raise', blow: still({ dmg: 1.3 }) },
      { t: 6.6, tell: 0.8, clip: 'cast', blow: line(24, 1.8, { n: 6, fan: T, steady: true }) },
    ] },
  ],

  // ---- The Seneschal: manners. He shows you out, and he holds each door for exactly as long as is polite.
  seneschal: [
    { name: 'leavetheway', title: 'Kindly Leave', trigger: 13, cd: 7, rest: 1.6, fx: 'shadow', beats: [ // a bow, a gesture to the door, and the door
      { t: 1.0, tell: 0.95, clip: 'cutB', step: hero(1), blow: arc(4.4, 2) },
      { t: 1.7, tell: 0.5, clip: 'sweepcast', say: 'If you would.', blow: arc(6, 3.4, { parry: true }) },
      { t: 2.7, tell: 0.85, clip: 'thrust', say: 'This way.', step: thru(4), blow: line(14, 2, { parry: true, dmg: 1.3 }) },
    ] },
    { name: 'mindthefloor', title: 'Mind the Floor', trigger: 20, cd: 11, rest: 1.8, fx: 'shadow', say: 'Mind the floor. It has not been mended.', beats: [ // boards going, one here, one there, the last under you
      { t: 1.2, tell: 1.0, clip: 'raise', blow: across(9, 2.6, { from: 'hero', at: [0, 2.9] }) }, { t: 1.55, tell: 0.9, blow: across(9, 2.6, { from: 'hero', at: [0, -2.9] }) },
      { t: 2.1, tell: 0.85, blow: across(9, 2.6, { from: 'hero' }) },
      { t: 2.9, tell: 0.85, clip: 'raise', blow: across(9, 2.6, { from: 'hero', turn: S4, at: [2.9, 0] }) }, { t: 3.25, tell: 0.85, blow: across(9, 2.6, { from: 'hero', turn: S4, at: [-2.9, 0] }) },
      { t: 3.8, tell: 0.85, blow: disc(3.2, { from: 'hero' }) },
    ] },
    { name: 'courtdance', title: 'The First Dance', trigger: 14, cd: 14, phase: 2, rest: 2.1, fx: 'shadow', say: 'May I have this one?', beats: [ // a waltz: heavy, light, light; heavy, light, light
      { t: 1.0, tell: 0.95, clip: 'heavy', step: { to: 'side', gap: 1, turn: 1.0, from: 0.5, over: 0.4 }, blow: arc(4.6, 2, { dmg: 1.2 }) }, { t: 1.45, tell: 0.42, clip: 'flickA', blow: arc(4, 1.7, { dmg: 0.8 }) }, { t: 1.9, tell: 0.42, clip: 'flickB', blow: arc(4, 1.7, { dmg: 0.8 }) },
      { t: 2.55, tell: 0.6, clip: 'heavy', step: { to: 'side', gap: 1, turn: 1.6, from: 0.5, over: 0.4 }, blow: arc(4.6, 2, { dmg: 1.2 }) }, { t: 3.0, tell: 0.42, clip: 'flickA', blow: arc(4, 1.7, { dmg: 0.8 }) }, { t: 3.45, tell: 0.42, clip: 'flickB', blow: arc(4, 1.7, { dmg: 0.8 }) },
      { t: 4.1, tell: 0.6, clip: 'heavy', step: { to: 'side', gap: 1, turn: 1.6, from: 0.5, over: 0.4 }, blow: arc(4.6, 2, { dmg: 1.2 }) }, { t: 5.0, tell: 0.8, clip: 'whirl', say: 'Thank you.', blow: wave(12, 9) },
    ] },
  ],

  // ---- Maelis, the Regent of Ash: a queen of what is left. Five points, always five; and what she takes, she keeps.
  regent: [
    { name: 'due3', title: 'That Is Mine Now', trigger: 13, cd: 6, rest: 1.4, fx: 'fire', beats: [
      { t: 0.85, tell: 0.8, clip: 'flickA', step: hero(0.8, 0.36, 0.3), blow: arc(4, 1.7) },
      { t: 1.3, tell: 0.4, clip: 'cutB', step: { to: 'side', gap: 0.8, turn: 1.4, from: 0.34, over: 0.22 }, blow: arc(4, 1.7) },
      { t: 1.75, tell: 0.4, clip: 'flickB', step: { to: 'side', gap: 0.8, turn: 1.4, from: 0.34, over: 0.22 }, blow: arc(4, 1.7) },
      { t: 2.6, tell: 0.7, clip: 'scissor', step: thru(4, 0.14, 0.16), blow: line(12, 1.6, { parry: true, dmg: 1.3 }) },
    ] },
    { name: 'fivepoints', title: 'Five Points', trigger: 20, cd: 11, rest: 1.8, fx: 'fire', say: 'Five points. Count them.', beats: [ // five, five between them, and the crown shuts
      { t: 1.0, tell: 0.95, clip: 'raise', blow: line(18, 1.6, { n: 5, fan: T, steady: true }) },
      { t: 1.8, tell: 0.7, clip: 'raise', blow: line(18, 1.6, { n: 5, fan: T, steady: true, turn: T / 10 }) },
      { t: 2.6, tell: 0.7, clip: 'raise', blow: line(18, 1.6, { n: 5, fan: T, steady: true }) },
      { t: 3.5, tell: 0.7, clip: 'cast', blow: wave(14, 11, { inward: true }) },
    ] },
    { name: 'queensfloor', title: "A Queen's Floor", trigger: 20, cd: 14, phase: 2, rest: 2.0, fx: 'fire', say: "A queen's floor. Mind your step.", beats: [ // she crosses the room in a star of her own and it burns behind her
      { t: 0.9, tell: 0.85, clip: 'raise', step: { to: 'star', i: 0, r: 6, from: 0.7, over: 0.3 } },
      { t: 1.4, tell: 0.95, lock: 9, clip: 'scissor', step: { to: 'star', i: 1, r: 6, from: 0.12, over: 0.14, face: 'way' }, blow: line(12, 1.7, { star: 0, r: 6, parry: true }) },
      { t: 1.8, tell: 0.9, lock: 9, clip: 'flickA', step: { to: 'star', i: 2, r: 6, from: 0.12, over: 0.14, face: 'way' }, blow: line(12, 1.7, { star: 1, r: 6, parry: true }) },
      { t: 2.2, tell: 0.9, lock: 9, clip: 'flickB', step: { to: 'star', i: 3, r: 6, from: 0.12, over: 0.14, face: 'way' }, blow: line(12, 1.7, { star: 2, r: 6, parry: true }) },
      { t: 2.6, tell: 0.9, lock: 9, clip: 'flickA', step: { to: 'star', i: 4, r: 6, from: 0.12, over: 0.14, face: 'way' }, blow: line(12, 1.7, { star: 3, r: 6, parry: true }) },
      { t: 3.0, tell: 0.9, lock: 9, clip: 'scissor', step: { to: 'star', i: 5, r: 6, from: 0.12, over: 0.14, face: 'way' }, blow: line(12, 1.7, { star: 4, r: 6, parry: true }) },
      { t: 4.1, tell: 1.0, lock: 9, clip: 'raise', blow: refuge(2.8, [0, 0], { from: 'start', dmg: 1.4 }) },
    ] },
  ],

  // ---- The Clockless: it strikes on the tick. One second is one second, and it does not care that you are early.
  clockless: [
    { name: 'tick', title: 'Tick', trigger: 14, cd: 7, rest: 2.0, fx: 'time', beats: [ // one blow a second, exactly, wherever you are
      { t: 1.0, tell: 0.9, clip: 'overhead', step: hero(1, 0.2, 0.12), blow: arc(4.6, 1.8) }, { t: 2.0, tell: 0.9, clip: 'overhead', step: hero(1, 0.2, 0.12), blow: arc(4.6, 1.8) }, { t: 3.0, tell: 0.9, clip: 'overhead', step: hero(1, 0.2, 0.12), blow: arc(4.6, 1.8) },
      { t: 4.0, tell: 0.9, clip: 'crash', say: 'Tock.', step: { to: 'on', from: 0.4, over: 0.34, high: 2 }, blow: disc(4.4, { from: 'hero', dmg: 1.5 }) },
    ] },
    { name: 'hands', title: 'Both Hands', trigger: 24, cd: 13, rest: 2.0, fx: 'time', beats: [ // a long hand and a short one, at their own speeds, and they stop together
      { t: 1.2, tell: 1.1, lock: 0.8, clip: 'raise', step: mid(1.1, 0.8), blow: sweep(18, 1.4, T * 1.05, 4.2) },
      { t: 1.2, tell: 1.1, lock: 0.8, blow: sweep(9, 2.2, T * 0.45, 4.2, { turn: Math.PI }) },
      { t: 6.2, tell: 0.9, clip: 'plant', blow: disc(6, { dmg: 1.4 }) },
    ] },
    { name: 'thatagain', title: 'That Second, Again', trigger: 14, cd: 15, phase: 2, rest: 2.3, fx: 'time', say: 'Somewhere, a second is held.', beats: [ // four blows, a pause, and all four at once
      { t: 1.0, tell: 0.95, clip: 'cutA', ghost: true, step: hero(1), blow: arc(4.6, 1.8), echo: { after: 4.2, tell: 1.2, parry: false } }, { t: 1.7, tell: 0.55, clip: 'cutB', ghost: true, step: hero(1), blow: arc(4.6, 1.8), echo: { after: 3.5, tell: 1.2, parry: false } },
      { t: 2.4, tell: 0.55, clip: 'cutA', ghost: true, step: hero(1), blow: arc(4.6, 1.8), echo: { after: 2.8, tell: 1.2, parry: false } }, { t: 3.1, tell: 0.55, clip: 'heavy', ghost: true, step: hero(1), blow: arc(4.6, 1.8), echo: { after: 2.1, tell: 1.2, parry: false } },
      { t: 5.3, tell: 0.7, clip: 'raise', blow: wave(14, 9) },
    ] },
  ],

  // ---- Maelis, Thread-Bearer: she has your trick now. She is not where the blow comes from.
  threadbearer: [
    { name: 'practising', title: "I've Been Practising", trigger: 14, cd: 6, rest: 1.5, fx: 'time', beats: [ // between one cut and the next she is somewhere else
      { t: 0.95, tell: 0.9, clip: 'flickA', step: hero(0.8, 0.36, 0.3), blow: arc(4, 1.7) },
      { t: 1.4, tell: 0.4, lock: 0.3, clip: 'cutB', step: { to: 'behind', gap: 0.8, from: 0.38, over: 0.06 }, blow: arc(4, 1.7) },
      { t: 1.85, tell: 0.4, lock: 0.3, clip: 'flickB', step: { to: 'side', gap: 0.8, turn: 1.5, from: 0.38, over: 0.06 }, blow: arc(4, 1.7) },
      { t: 2.3, tell: 0.4, lock: 0.3, clip: 'scissor', step: { to: 'behind', gap: 0.8, from: 0.38, over: 0.06 }, blow: arc(4, 1.7) },
      { t: 3.3, tell: 0.8, clip: 'raise', blow: wave(10, 8, { from: 'hero', inward: true }) },
    ] },
    { name: 'stolenmoment', title: 'A Stolen Moment', trigger: 20, cd: 12, rest: 1.9, fx: 'time', say: 'Hold still.', beats: [ // six cuts hung in the air round you while you watch; then time lets go
      { t: 2.2, tell: 1.9, clip: 'raise', blow: across(14, 1.2, { from: 'hero', steady: true, turn: 0 }), lock: 1.7 }, { t: 2.35, tell: 1.7, lock: 1.6, blow: across(14, 1.2, { from: 'hero', steady: true, turn: 1.05 }) }, { t: 2.5, tell: 1.5, lock: 1.4, blow: across(14, 1.2, { from: 'hero', steady: true, turn: 2.1 }) },
      { t: 2.65, tell: 1.3, lock: 1.2, blow: across(14, 1.2, { from: 'hero', steady: true, turn: 0.52 }) }, { t: 2.8, tell: 1.1, lock: 1.0, blow: across(14, 1.2, { from: 'hero', steady: true, turn: 1.57 }) }, { t: 2.95, tell: 0.9, lock: 0.8, blow: across(14, 1.2, { from: 'hero', steady: true, turn: 2.62 }) },
      { t: 3.8, tell: 0.6, clip: 'thrust', step: thru(4, 0.12, 0.14), blow: line(13, 1.6, { parry: true, dmg: 1.3 }) },
    ] },
    { name: 'fiveagain', title: 'You Remember', trigger: 20, cd: 15, phase: 2, rest: 2.3, fx: 'time', say: 'Five points. You remember.', beats: [ // her star, and yours, a second behind it
      { t: 0.9, tell: 0.85, clip: 'raise', step: { to: 'star', i: 0, r: 6, from: 0.5, over: 0.08 } },
      ...[0, 1, 2, 3, 4].map((i) => ({ t: 1.4 + i * 0.42, tell: 0.9, lock: 9, clip: i % 2 ? 'flickA' : 'scissor', ghost: true, step: { to: 'star', i: i + 1, r: 6, from: 0.12, over: 0.14, face: 'way' }, blow: line(12, 1.6, { star: i, r: 6, parry: true }), echo: { after: 2.4, tell: 0.7 } })),
      { t: 6.4, tell: 1.0, lock: 9, clip: 'crash', step: { to: 'start', from: 0.8, over: 0.7, high: 4 }, blow: disc(5.4, { from: 'start', dmg: 1.6 }) },
    ] },
  ],

  // ---- Orison, the First Through: many hands, all praying. Its blows are gestures; the floor bows with it.
  orison: [
    { name: 'palms', title: 'Palms Together', trigger: 16, cd: 8, rest: 1.8, fx: 'song', beats: [ // two hands closing on you from the sides, and what comes out between them
      { t: 1.1, tell: 1.0, clip: 'cast', blow: across(8, 4, { from: 'hero', at: [0, 4] }) }, { t: 1.1, tell: 1.0, blow: across(8, 4, { from: 'hero', at: [0, -4] }) },
      { t: 1.8, tell: 0.6, clip: 'cast', blow: across(8, 4.2, { from: 'last', at: [0, 4] }) },
      { t: 2.7, tell: 0.8, clip: 'raise', blow: line(20, 1.8, { n: 3, fan: 0.9, parry: true }) },
    ] },
    { name: 'handsfirst', title: 'One Pair After Another', trigger: 20, cd: 12, rest: 1.9, fx: 'song', beats: [ // rings of hands: each pair opens a little wider
      { t: 1.1, tell: 1.0, clip: 'raise', blow: disc(1.7, { n: 6, fan: T, out: 4 }) }, { t: 1.7, tell: 0.8, blow: disc(1.9, { n: 8, fan: T, out: 7.4, turn: 0.3 }) }, { t: 2.3, tell: 0.8, blow: disc(2.1, { n: 10, fan: T, out: 11 }) },
      { t: 3.2, tell: 0.75, clip: 'raise', blow: disc(2.1, { n: 10, fan: T, out: 11, turn: 0.3 }) }, { t: 3.7, tell: 0.75, blow: disc(1.9, { n: 8, fan: T, out: 7.4 }) }, { t: 4.2, tell: 0.75, blow: disc(1.7, { n: 6, fan: T, out: 4, turn: 0.5 }) },
      { t: 5.1, tell: 0.7, clip: 'cast', blow: wave(16, 10) },
    ] },
    { name: 'footprints', title: 'Your Footprints Stand Up', trigger: 24, cd: 15, phase: 2, rest: 2.3, fx: 'song', say: 'Your footprints stand up and walk.', beats: [
      ...[0, 1, 2, 3, 4, 5].map((i) => ({ t: 1.2 + i * 0.45, tell: i ? 0.7 : 1.0, clip: i % 2 ? undefined : 'raise', blow: disc(2.6, { from: 'past' }) })),
      { t: 4.8, tell: 1.0, clip: 'cast', blow: refuge(3.4, [5, 0], { from: 'middle', dmg: 1.4 }) },
    ] },
  ],

  // ---- The Weight: something leaning on the other side of a wall. It does not swing; it presses.
  weight: [
    { name: 'leans', title: 'It Leans', trigger: 20, cd: 8, rest: 1.9, fx: 'void', beats: [ // the wall bends toward you: strip after strip, each wider
      { t: 1.2, tell: 1.1, clip: 'plant', blow: across(30, 2, { at: [4, 0], turn: S4, steady: true }) }, { t: 1.8, tell: 0.95, blow: across(30, 3, { at: [7.4, 0], turn: S4, steady: true }) }, { t: 2.4, tell: 0.95, blow: across(30, 4, { at: [12, 0], turn: S4, steady: true }) },
      { t: 3.6, tell: 0.9, clip: 'crash', blow: disc(5.4, { dmg: 1.4 }) },
    ] },
    { name: 'pushes', title: 'It Pushes', trigger: 15, cd: 9, rest: 1.8, fx: 'void', beats: [ // huge hands through from under: where you were, and where you will be
      { t: 1.0, tell: 0.95, clip: 'raise', blow: disc(3.2, { from: 'past' }) }, { t: 1.6, tell: 0.7, blow: disc(3.2, { from: 'hero' }) }, { t: 2.2, tell: 0.7, clip: 'raise', blow: disc(3.2, { from: 'past' }) }, { t: 2.8, tell: 0.7, blow: disc(3.2, { from: 'hero' }) },
      { t: 3.8, tell: 0.8, clip: 'heavy', step: hero(1.2), blow: arc(6, 2.4, { dmg: 1.3 }) },
    ] },
    { name: 'gapcloses', title: 'The Gap Is Closing', trigger: 24, cd: 16, phase: 2, rest: 2.5, fx: 'void', beats: [ // the room gets smaller from every side, three times
      { t: 1.4, tell: 1.25, clip: 'raise', step: mid(1.2, 1), blow: ring(8.5, 34) }, { t: 2.4, tell: 0.9, clip: 'raise', blow: ring(5.5, 34) }, { t: 3.3, tell: 0.85, clip: 'raise', blow: ring(3.6, 34) },
      { t: 4.2, tell: 0.75, clip: 'crash', blow: disc(5.6, { dmg: 1.6 }) }, { t: 4.4, tell: 0.4, blow: wave(17, 10) },
    ] },
  ],

  // ================ the Far Lands ================
  // ---- The Light That Calls: a lighthouse keeper. The beam goes round. You are the ship.
  far_lampcalls: [
    { name: 'beamround', title: 'The Beam Goes Round', trigger: 24, cd: 11, rest: 1.9, fx: 'gold', say: 'Look at the light.', beats: [
      { t: 1.2, tell: 1.1, lock: 0.9, clip: 'raise', step: mid(1.1, 0.8), blow: sweep(22, 2, T * 0.98, 3.0) },
      { t: 5.0, tell: 0.9, clip: 'raise', blow: disc(3, { from: 'hero' }) },
      { t: 5.7, tell: 0.6, clip: 'cutB', step: hero(1), blow: arc(4.8, 2.2) },
    ] },
    { name: 'breakers', title: 'Breakers', trigger: 16, cd: 8, rest: 1.7, fx: 'water', beats: [ // three waves in off the sea at you, each from a little further round
      { t: 1.0, tell: 0.95, clip: 'sweepcast', blow: arc(9, 1.4) }, { t: 1.6, tell: 0.5, clip: 'sweepcast', blow: arc(9, 1.4) }, { t: 2.3, tell: 0.6, clip: 'sweepcast', blow: arc(11, 2.2, { parry: false }) },
      { t: 3.3, tell: 0.75, clip: 'thrust', step: thru(3), blow: line(12, 1.8, { parry: true }) },
    ] },
    { name: 'comein', title: 'Come In Out of the Dark', trigger: 24, cd: 15, phase: 2, rest: 2.3, fx: 'gold', say: 'Come to the light. Only to the light.', beats: [ // a lamp here, then there, then there: be under it as it shuts
      { t: 1.6, tell: 1.4, clip: 'raise', blow: refuge(3.4, [6, 0], { from: 'middle' }) }, { t: 3.1, tell: 1.3, clip: 'raise', blow: refuge(3.2, [-3, 6], { from: 'middle' }) }, { t: 4.5, tell: 1.2, clip: 'raise', blow: refuge(3.0, [-3, -6], { from: 'middle' }) },
      { t: 5.6, tell: 0.8, clip: 'cast', blow: wave(18, 10) },
    ] },
  ],

  // ---- Old Sap, the Heartwood: a tree that will not let the summer end. Heavy, slow, and it holds.
  far_heartwood: [
    { name: 'hold', title: 'Hold Still', trigger: 15, cd: 8, rest: 1.9, fx: 'root', beats: [
      { t: 1.1, tell: 1.0, clip: 'plant', blow: line(16, 1.8, { parry: true }) }, { t: 2.0, tell: 0.85, clip: 'raise', blow: ring(2.6, 6, { from: 'hero', steady: true }) },
      { t: 3.0, tell: 0.85, clip: 'raise', blow: disc(2.8, { from: 'last' }) }, { t: 4.1, tell: 0.95, clip: 'overhead', step: hero(1.6, 0.5, 0.42), blow: arc(6, 1.8, { dmg: 1.4 }) },
    ] },
    { name: 'amberdrops', title: 'Amber', trigger: 22, cd: 12, rest: 1.9, fx: 'gold', beats: [ // it drips in columns; the columns walk
      ...[0, 1, 2, 3, 4].map((i) => ({ t: 1.1 + i * 0.5, tell: i ? 0.8 : 1.0, clip: i % 2 ? undefined : 'raise', blow: disc(1.8, { from: 'middle', n: 6, fan: T, out: 3.4 + i * 2.4, turn: i * 0.42 }) })),
      { t: 4.4, tell: 0.75, clip: 'cast', blow: wave(16, 9, { inward: true }) },
    ] },
    { name: 'lastlong', title: 'Let This Last', trigger: 24, cd: 16, phase: 2, rest: 2.5, fx: 'root', say: 'Everything, stay.', beats: [ // four spokes growing where they lie, twice as thick each time
      { t: 1.2, tell: 1.1, clip: 'plant', step: mid(1.1, 0.9), blow: line(20, 1.4, { n: 4, fan: T, steady: true }) }, { t: 2.2, tell: 0.9, clip: 'plant', blow: line(20, 3, { n: 4, fan: T, steady: true }) }, { t: 3.2, tell: 0.9, clip: 'plant', blow: line(20, 5, { n: 4, fan: T, steady: true }) },
      { t: 4.4, tell: 0.95, clip: 'plant', blow: line(20, 5, { n: 4, fan: T, steady: true, turn: T / 8 }) }, { t: 5.4, tell: 0.75, clip: 'crash', blow: wave(18, 9) },
    ] },
  ],

  // ---- The One Who Calls Your Name: fog. It tries voices until it finds one you turn round for.
  far_namecaller: [
    { name: 'thisvoice', title: 'Is This the Voice?', trigger: 16, cd: 8, rest: 1.7, fx: 'hush', beats: [ // out of the fog on one side; out of the fog on the other; and neither was it
      { t: 1.0, tell: 0.95, lock: 0.3, clip: 'thrust', ghost: true, step: { to: 'side', gap: 5, turn: 1.3, from: 0.9, over: 0.06 }, blow: line(12, 1.6, { parry: true }) },
      { t: 1.7, tell: 0.55, lock: 0.3, clip: 'thrust', ghost: true, step: { to: 'behind', gap: 5, from: 0.5, over: 0.06 }, blow: line(12, 1.6, { parry: true }) },
      { t: 2.4, tell: 0.55, lock: 0.3, clip: 'thrust', ghost: true, step: { to: 'side', gap: 5, turn: 1.8, from: 0.5, over: 0.06 }, blow: line(12, 1.6, { parry: true }) },
      { t: 3.5, tell: 0.9, clip: 'whirl', step: { to: 'on', from: 0.6, over: 0.06 }, blow: disc(4, { from: 'boss' }) },
    ] },
    { name: 'fogcloses', title: 'Warm in the Fog', trigger: 22, cd: 12, rest: 1.9, fx: 'hush', say: 'Stay in the fog with me.', beats: [ { t: 1.2, tell: 1.1, clip: 'cast', blow: ring(4, 34, { from: 'hero', steady: true }) }, { t: 2.2, tell: 0.85, clip: 'raise', blow: disc(4, { from: 'last' }) }, { t: 3.0, tell: 0.7, clip: 'raise', blow: wave(14, 9) }, { t: 3.5, tell: 0.45, blow: wave(14, 9) } ] },
    { name: 'yourname', title: 'It Knows Your Name', do: 'Stand still until it stops calling', trigger: 24, cd: 15, phase: 2, rest: 2.3, fx: 'hush', say: 'I know your name.', beats: [ { t: 1.4, tell: 1.2, clip: 'raise', blow: still() }, { t: 2.3, tell: 0.7, clip: 'bolt', blow: line(20, 1.3, { parry: true }) }, { t: 3.4, tell: 0.95, clip: 'raise', say: 'Come here.', blow: still() }, { t: 4.2, tell: 0.7, clip: 'bolt', blow: line(20, 1.3, { n: 3, fan: 0.6, parry: true }) }, { t: 5.3, tell: 0.9, clip: 'raise', say: 'I said, come HERE.', blow: still() }, { t: 6.1, tell: 0.75, clip: 'crash', step: { to: 'on', from: 0.6, over: 0.5, high: 3 }, blow: disc(4.4, { from: 'hero', dmg: 1.4 }) } ] },
  ],

  // ---- The Star-Eater: dug up. It swallows light and coughs it back.
  far_stareater: [
    { name: 'cough', title: 'It Coughs Up a Star', trigger: 20, cd: 9, rest: 1.8, fx: 'void', beats: [ { t: 1.1, tell: 1.0, clip: 'cast', blow: wave(13, 9, { inward: true }) }, { t: 2.3, tell: 0.85, clip: 'overhead', blow: line(22, 3, { dmg: 1.3 }) }, { t: 3.0, tell: 0.6, blow: line(22, 1.6, { n: 2, fan: 0.9, parry: true }) }, { t: 3.7, tell: 0.6, blow: line(22, 1.6, { n: 2, fan: 1.8, parry: true }) } ] },
    { name: 'dig', title: 'Down, Down', trigger: 18, cd: 10, rest: 1.9, fx: 'stone', beats: [ // under the floor and up beneath you, twice
      { t: 1.4, tell: 1.1, lock: 0.5, clip: 'crash', step: { to: 'on', from: 1.1, over: 1.0, high: 2 }, blow: disc(4, { from: 'hero' }) }, { t: 1.6, tell: 0.4, blow: wave(10, 8) }, { t: 3.0, tell: 1.0, lock: 0.45, clip: 'crash', step: { to: 'on', from: 0.95, over: 0.85, high: 2 }, blow: disc(4, { from: 'hero' }) }, { t: 3.2, tell: 0.4, blow: wave(10, 8) }, { t: 4.2, tell: 0.7, clip: 'heavy', blow: arc(6, 2.4) } ] },
    { name: 'oldlight', title: 'I Shone Once', trigger: 24, cd: 16, phase: 2, rest: 2.4, fx: 'gold', say: 'I shone once. Before anyone.', beats: [ { t: 1.3, tell: 1.15, clip: 'raise', step: mid(1.2, 0.9), blow: line(20, 1.6, { n: 8, fan: T, steady: true }) }, { t: 2.2, tell: 0.8, clip: 'raise', blow: line(20, 1.6, { n: 8, fan: T, steady: true, turn: T / 16 }) }, { t: 3.4, tell: 0.8, lock: 0.7, clip: 'spin', blow: sweep(20, 1.6, T * 0.24, 2.0, { n: 4, fan: T }) }, { t: 6.2, tell: 1.1, clip: 'crash', blow: disc(8, { dmg: 1.7 }) } ] },
  ],

  // ---- The One You Did Not Become: you. It does what you do, a beat late, from the other side.
  far_otherself: [
    { name: 'otherside', title: 'From the Other Side', trigger: 14, cd: 6, rest: 1.5, fx: 'frost', beats: [ { t: 0.9, tell: 0.85, clip: 'cutA', ghost: true, step: hero(1), blow: arc(4.2, 1.8), echo: { after: 1.4, tell: 0.6 } }, { t: 1.4, tell: 0.42, clip: 'cutB', ghost: true, step: { to: 'behind', gap: 1, from: 0.36, over: 0.08 }, blow: arc(4.2, 1.8), echo: { after: 1.4, tell: 0.6 } }, { t: 2.0, tell: 0.5, clip: 'thrust', step: { to: 'side', gap: 3, turn: 1.5, from: 0.42, over: 0.08 }, blow: line(11, 1.5, { parry: true }) } ] },
    { name: 'everyroad', title: 'Every Road', trigger: 22, cd: 12, rest: 1.9, fx: 'frost', say: 'Every road. All of them mine.', beats: [ { t: 1.1, tell: 1.0, clip: 'raise', blow: across(30, 1.4, { from: 'hero', n: 2, fan: S4 * 2, turn: 0.4, steady: true }) }, { t: 1.8, tell: 0.75, blow: across(30, 1.4, { from: 'hero', n: 2, fan: S4 * 2, turn: 1.2, steady: true }) }, { t: 2.5, tell: 0.75, clip: 'raise', blow: across(30, 1.4, { from: 'hero', n: 3, fan: 2.1, turn: 0.8, steady: true }) }, { t: 3.4, tell: 0.6, clip: 'scissor', step: thru(4, 0.14, 0.16), blow: line(12, 1.6, { parry: true, dmg: 1.2 }) } ] },
    { name: 'youcouldhave', title: 'All the Ones You Could Have Been', trigger: 14, cd: 15, phase: 2, rest: 2.3, fx: 'frost', say: 'Look. All the ones you could have been.', beats: [ // five of it round you, one after another, and it is the last
      ...[0, 1, 2, 3, 4].map((i) => ({ t: 1.2 + i * 0.5, tell: i ? 0.7 : 1.05, lock: 9, clip: i % 2 ? 'cutB' : 'thrust', ghost: true, step: { to: 'star', i, r: 5, from: 0.3, over: 0.06 }, blow: line(10, 1.6, { star: i, r: 5, parry: true }) })),
      { t: 4.6, tell: 0.9, lock: 0.4, clip: 'crash', step: { to: 'on', from: 0.7, over: 0.6, high: 4 }, blow: disc(4.4, { from: 'hero', dmg: 1.5 }) }, { t: 4.75, tell: 0.4, blow: wave(14, 9) } ] },
  ],

  // ---- King Aurel: gold. He gives, he takes hold, and what he touches stays.
  far_aurel: [
    { name: 'largesse', title: 'Largesse', trigger: 18, cd: 8, rest: 1.8, fx: 'gold', beats: [ { t: 1.1, tell: 1.0, clip: 'sweepcast', blow: disc(1.9, { from: 'hero', n: 5, scatter: 5 }) }, { t: 1.8, tell: 0.75, clip: 'sweepcast', blow: disc(1.9, { from: 'hero', n: 5, scatter: 5 }) }, { t: 2.7, tell: 0.7, clip: 'cutB', step: hero(1), blow: arc(4.8, 2.2) }, { t: 3.3, tell: 0.5, clip: 'cutA', step: hero(1), blow: arc(4.8, 2.2) } ] },
    { name: 'audience', title: 'An Audience', trigger: 22, cd: 12, rest: 1.9, fx: 'gold', say: 'You may approach.', beats: [ // a carpet, with walls either side of it; at the end of it, him
      { t: 1.3, tell: 1.2, clip: 'raise', blow: across(44, 12, { steady: true, at: [0, 8] }) }, { t: 1.3, tell: 1.2, blow: across(44, 12, { steady: true, at: [0, -8] }) }, { t: 2.3, tell: 0.75, clip: 'overhead', blow: line(20, 3.6, { steady: true, parry: true, dmg: 1.2 }) }, { t: 3.1, tell: 0.65, clip: 'overhead', blow: line(20, 3.6, { steady: true, parry: true, dmg: 1.2 }) }, { t: 4.1, tell: 0.7, clip: 'cast', blow: wave(16, 10) } ] },
    { name: 'midashour', title: 'Everything He Touched', trigger: 24, cd: 16, phase: 2, rest: 2.4, fx: 'gold', say: 'Nothing I love will be lost!', beats: [ // the gold spreads out from him and does not go back
      { t: 1.2, tell: 1.1, clip: 'plant', step: mid(1.1, 0.8), blow: disc(4) }, { t: 2.0, tell: 0.8, clip: 'plant', blow: disc(7) }, { t: 2.8, tell: 0.85, clip: 'plant', blow: disc(10) }, { t: 4.0, tell: 0.9, clip: 'raise', blow: ring(10, 34) }, { t: 5.0, tell: 0.75, clip: 'cast', blow: wave(18, 11, { inward: true }) } ] },
  ],

  // ---- The Warden of the Last Step: a monk on a staircase. One question, asked with a staff, over and over.
  far_stairwarden: [
    { name: 'whyclimb', title: 'Why Do You Climb?', trigger: 14, cd: 6, rest: 1.5, fx: 'stone', beats: [ // staff work: thrust, thrust, sweep, and a pause for your answer
      { t: 0.9, tell: 0.85, clip: 'thrust', step: hero(1.6, 0.3, 0.24), blow: line(7, 1.4, { parry: true }) }, { t: 1.3, tell: 0.38, clip: 'thrust', blow: line(7, 1.4, { parry: true }) }, { t: 1.85, tell: 0.48, clip: 'spin', blow: arc(5, 4.4) }, { t: 3.0, tell: 1.0, lock: 0.3, clip: 'overhead', say: 'Answer me.', step: hero(1.6, 0.4, 0.3), blow: line(10, 2, { parry: true, dmg: 1.4 }) } ] },
    { name: 'steps', title: 'Each Step a Promise', trigger: 22, cd: 12, rest: 1.9, fx: 'stone', beats: [ // the stairs come down at you, and you go up them between
      ...[0, 1, 2, 3, 4, 5].map((i) => ({ t: 1.1 + i * 0.42, tell: i ? 0.75 : 1.0, clip: i % 2 ? undefined : 'plant', blow: across(9, 2.3, { at: [3 + i * 2.6, i % 2 ? 3.4 : -3.4], turn: S4, steady: true }) })), { t: 4.3, tell: 0.75, clip: 'cast', blow: wave(16, 10) } ] },
    { name: 'onemore', title: 'One More Step', trigger: 20, cd: 15, phase: 2, rest: 2.3, fx: 'stone', say: 'One more step and you are mine.', beats: [ // up, and down on you; up, and down on you; seven steps, quicker each time
      ...[[1.3, 1.0], [2.2, 0.7], [3.0, 0.62], [3.7, 0.56]].map(([t, o]) => ({ t, tell: Math.max(0.6, o), lock: 0.36, clip: 'crash', step: { to: 'on', from: o - 0.05, over: o - 0.1, high: 3 }, blow: disc(3, { from: 'hero' }) })), { t: 4.9, tell: 0.9, clip: 'spin', lock: 0.5, blow: sweep(12, 1.6, T * 0.9, 1.2) } ] },
  ],

  // ---- The Old Want: bones the size of a hill. It was going to be bigger than the world.
  far_oldwant: [
    { name: 'bigger', title: 'Bigger', trigger: 16, cd: 8, rest: 2.0, fx: 'bone', beats: [ { t: 1.1, tell: 1.0, clip: 'plant', say: 'Big.', blow: disc(3.6, { at: [2, 0] }) }, { t: 2.0, tell: 0.85, clip: 'plant', say: 'Bigger.', blow: disc(5.4, { at: [3, 0] }) }, { t: 3.1, tell: 1.0, clip: 'crash', say: 'BIGGER.', blow: disc(7.6, { at: [3, 0], dmg: 1.4 }) }, { t: 3.3, tell: 0.4, blow: wave(17, 9) } ] },
    { name: 'ribs', title: 'Ribs', trigger: 22, cd: 12, rest: 1.9, fx: 'bone', beats: [ // they close from both ends of the room toward the middle
      ...[0, 1, 2, 3].flatMap((i) => [-1, 1].map((k) => ({ t: 1.2 + i * 0.5, tell: i ? 0.85 : 1.1, clip: k > 0 ? 'raise' : undefined, blow: across(30, 1.8, { from: 'middle', at: [k * (12.5 - i * 3.4), 0], turn: S4 + k * 0.22 }) }))), { t: 4.2, tell: 0.8, clip: 'cast', blow: wave(15, 9, { inward: true }) } ] },
    { name: 'wastheworld', title: 'I Was the World', trigger: 24, cd: 16, phase: 2, rest: 2.6, fx: 'bone', say: 'I was the world. I will be again.', beats: [ { t: 1.4, tell: 1.25, clip: 'raise', step: mid(1.2, 1), blow: half(1) }, { t: 2.4, tell: 0.95, clip: 'raise', blow: half(-1) }, { t: 3.6, tell: 1.1, clip: 'crash', blow: ring(4.4, 34) }, { t: 4.7, tell: 0.9, clip: 'crash', blow: disc(6.4, { dmg: 1.6 }) }, { t: 4.95, tell: 0.4, blow: wave(18, 9) }, { t: 5.5, tell: 0.45, blow: wave(18, 9) } ] },
  ],

  // ---- The Unbound Warlord: he wants a fight, not a victory. Nothing clever. All of it fast.
  breachlord: [
    { name: 'again', title: 'Again!', trigger: 13, cd: 5, rest: 1.4, fx: 'blood', beats: [ { t: 0.85, tell: 0.8, clip: 'cutA', step: hero(0.8, 0.36, 0.3), blow: arc(4.4, 2) }, { t: 1.25, tell: 0.36, clip: 'cutB', step: hero(0.8, 0.3, 0.24), blow: arc(4.4, 2) }, { t: 1.65, tell: 0.36, clip: 'cutA', step: hero(0.8, 0.3, 0.24), blow: arc(4.4, 2) }, { t: 2.05, tell: 0.36, clip: 'cutB', step: hero(0.8, 0.3, 0.24), blow: arc(4.4, 2) }, { t: 2.9, tell: 0.75, clip: 'heavy', say: 'Again!', step: hero(0.8), blow: arc(5, 2.4, { dmg: 1.4 }) } ] },
    { name: 'charge3', title: 'Out of the Way', trigger: 20, cd: 9, rest: 1.6, fx: 'blood', beats: [ { t: 0.95, tell: 0.9, clip: 'thrust', step: thru(6, 0.16, 0.2), blow: line(16, 2, { parry: true }) }, { t: 1.8, tell: 0.7, clip: 'thrust', step: thru(6, 0.16, 0.2), blow: line(16, 2, { parry: true }) }, { t: 2.65, tell: 0.7, clip: 'thrust', step: thru(6, 0.16, 0.2), blow: line(16, 2, { parry: true }) }, { t: 3.7, tell: 0.85, clip: 'crash', step: { to: 'on', from: 0.7, over: 0.6, high: 4 }, blow: disc(4.6, { from: 'hero', dmg: 1.5 }) } ] },
    { name: 'dontstop', title: 'Do Not Stop Now', trigger: 14, cd: 13, phase: 2, rest: 2.4, fx: 'blood', say: 'Good. Good! Do not stop now.', beats: [ { t: 0.85, tell: 0.8, clip: 'spin', step: hero(0.8, 0.36, 0.3), blow: disc(4, { parry: true }) }, { t: 1.4, tell: 0.45, clip: 'spin', step: hero(0.8, 0.34, 0.28), blow: disc(4, { parry: true }) }, { t: 1.95, tell: 0.45, clip: 'spin', step: hero(0.8, 0.34, 0.28), blow: disc(4, { parry: true }) }, { t: 2.8, tell: 0.7, clip: 'overhead', blow: line(16, 2.4, { parry: true, dmg: 1.3 }) }, { t: 3.5, tell: 0.6, clip: 'overhead', blow: line(16, 2.4, { parry: true, dmg: 1.3 }) }, { t: 4.6, tell: 0.95, clip: 'crash', step: { to: 'on', from: 0.8, over: 0.7, high: 6 }, blow: disc(5, { from: 'hero', dmg: 1.7 }) } ] },
  ],

  // ================ the Boss Hall ================
  // ---- The Lantern Matron: she keeps the light at the harbour mouth, and under it, the water.
  bh_lantern: [
    { name: 'lanterns', title: 'Hang the Lanterns', trigger: 20, cd: 9, rest: 1.8, fx: 'gold', beats: [ // six lamps lit in a row; they go out in the order they were lit
      ...[0, 1, 2, 3, 4, 5].map((i) => ({ t: 1.6 + i * 0.32, tell: 1.4, lock: 9, clip: i === 0 ? 'raise' : undefined, blow: disc(2.5, { from: 'start', at: [[4, 0], [2, 3.5], [-2, 3.5], [-4, 0], [-2, -3.5], [2, -3.5]][i] }) })), { t: 4.0, tell: 0.8, lock: 9, clip: 'raise', blow: disc(2.8, { from: 'start' }) }, { t: 4.7, tell: 0.6, clip: 'thrust', step: thru(3), blow: line(12, 1.8, { parry: true }) } ] },
    { name: 'mindtherocks', title: 'Mind the Rocks', trigger: 14, cd: 8, rest: 1.7, fx: 'water', beats: [ { t: 1.0, tell: 0.95, clip: 'sweepcast', step: hero(1.4), blow: arc(6, 1.6) }, { t: 1.55, tell: 0.48, clip: 'sweepcast', blow: arc(6, 1.6) }, { t: 2.4, tell: 0.75, clip: 'plant', blow: disc(2.4, { n: 5, fan: 1.6, out: 6 }) }, { t: 3.3, tell: 0.7, clip: 'cast', blow: wave(12, 8, { inward: true }) } ] },
    { name: 'squall', title: 'Weather Coming In', trigger: 24, cd: 15, phase: 2, rest: 2.4, fx: 'water', say: 'Weather coming in. It always is.', beats: [ // rollers from the bow, rollers from the side, and the lamp swinging through both
      { t: 1.2, tell: 1.1, clip: 'raise', step: mid(1.1, 0.8), blow: across(44, 3, { from: 'middle', at: [-7, 0], turn: S4 }) }, { t: 1.7, tell: 1.0, blow: across(44, 3, { from: 'middle', at: [0, 0], turn: S4 }) }, { t: 2.2, tell: 1.0, blow: across(44, 3, { from: 'middle', at: [7, 0], turn: S4 }) }, { t: 3.2, tell: 0.9, blow: across(44, 3, { from: 'middle', at: [0, -7] }) }, { t: 3.7, tell: 0.9, blow: across(44, 3, { from: 'middle' }) }, { t: 4.2, tell: 0.9, blow: across(44, 3, { from: 'middle', at: [0, 7] }) }, { t: 5.2, tell: 0.7, lock: 0.6, clip: 'spin', blow: sweep(18, 1.8, T * 0.7, 1.8) } ] },
  ],

  // ---- Old Grindstone: the quarry got up. It cuts square: straight lines, right angles, exact.
  bh_grindstone: [
    { name: 'cutsquare', title: 'Cut You Square', trigger: 18, cd: 8, rest: 1.9, fx: 'stone', beats: [ // four cuts, the sides of a block, with you as the block; then the top
      { t: 1.1, tell: 1.0, lock: 9, clip: 'overhead', blow: across(12, 1.6, { from: 'start', at: [3.2, 0], turn: S4 }) }, { t: 1.6, tell: 0.8, lock: 9, clip: 'overhead', blow: across(12, 1.6, { from: 'start', at: [0, 3.2] }) }, { t: 2.1, tell: 0.8, lock: 9, clip: 'overhead', blow: across(12, 1.6, { from: 'start', at: [-3.2, 0], turn: S4 }) }, { t: 2.6, tell: 0.8, lock: 9, clip: 'overhead', blow: across(12, 1.6, { from: 'start', at: [0, -3.2] }) }, { t: 3.7, tell: 1.0, lock: 9, clip: 'crash', step: { to: 'start', from: 0.8, over: 0.7, high: 2 }, blow: disc(4.4, { from: 'start', dmg: 1.5 }) } ] },
    { name: 'roundandround', title: 'And Round. And Round.', trigger: 13, cd: 11, rest: 2.1, fx: 'stone', beats: [ { t: 1.2, tell: 1.1, lock: 0.8, clip: 'spin', step: hero(2.4, 0.5, 0.4), blow: sweep(9, 2.4, T * 1.5, 2.6, { n: 2, fan: T }) }, { t: 4.8, tell: 0.95, clip: 'plant', blow: wave(16, 8) }, { t: 5.5, tell: 0.5, blow: wave(16, 8) } ] },
    { name: 'faultline', title: 'Every Block Has a Grain', trigger: 24, cd: 15, phase: 2, rest: 2.5, fx: 'stone', say: 'Every block has a grain. So do you.', beats: [ // the floor split along a grid, then along its diagonals
      ...[-8, 0, 8].map((q, i) => ({ t: 1.4, tell: 1.25, clip: i ? undefined : 'plant', blow: across(44, 3.4, { from: 'middle', at: [q, 0], turn: S4 }) })), ...[-8, 0, 8].map((q) => ({ t: 1.4, tell: 1.25, blow: across(44, 3.4, { from: 'middle', at: [0, q] }) })), { t: 2.7, tell: 1.0, clip: 'plant', blow: disc(3.6, { from: 'middle', n: 4, fan: T, turn: T / 8, out: 5.6 }) }, { t: 3.8, tell: 0.95, clip: 'crash', blow: line(22, 3.6, { n: 4, fan: T, steady: true, dmg: 1.2 }) }, { t: 5.0, tell: 0.9, clip: 'crash', blow: disc(6, { dmg: 1.5 }) } ] },
  ],

  // ---- Hollowmaw: a mouth in the mire. It draws you in; then everything it does happens in front of its teeth.
  bh_hollowmaw: [
    { name: 'swallow', title: 'Closer', trigger: 15, cd: 8, rest: 1.8, fx: 'spore', beats: [ { t: 1.1, tell: 1.0, clip: 'cast', say: 'Closer.', blow: wave(13, 9, { inward: true }) }, { t: 2.0, tell: 0.7, clip: 'scissor', step: hero(0.6), blow: arc(4.6, 1.8) }, { t: 2.45, tell: 0.4, clip: 'scissor', step: hero(0.6, 0.3, 0.24), blow: arc(4.6, 1.8) }, { t: 3.5, tell: 0.95, clip: 'crash', step: { to: 'on', from: 0.7, over: 0.6, high: 2.4 }, blow: disc(4.4, { from: 'hero', dmg: 1.5 }) } ] },
    { name: 'spitback', title: 'What It Does Not Want', trigger: 20, cd: 10, rest: 1.8, fx: 'spore', beats: [ { t: 1.1, tell: 1.0, clip: 'overhead', blow: disc(2.4, { n: 3, fan: 0.9, out: 6 }) }, { t: 1.6, tell: 0.8, blow: disc(2.4, { n: 4, fan: 1.3, out: 9.5 }) }, { t: 2.1, tell: 0.8, blow: disc(2.4, { n: 5, fan: 1.6, out: 13 }) }, { t: 3.2, tell: 0.8, clip: 'thrust', step: thru(2, 0.2, 0.26), blow: line(12, 2.6, { parry: true, dmg: 1.2 }) } ] },
    { name: 'goesdown', title: 'Everything Goes Down', trigger: 24, cd: 15, phase: 2, rest: 2.4, fx: 'spore', say: 'Down. Everything goes down.', beats: [ // the bog gives way in rings from the edge, and the last dry place is right by its mouth
      { t: 1.4, tell: 1.2, clip: 'raise', step: mid(1.2, 0.9), blow: ring(10, 34) }, { t: 2.3, tell: 0.85, clip: 'raise', blow: ring(7, 34) }, { t: 3.2, tell: 0.85, clip: 'raise', blow: ring(4.4, 34) }, { t: 4.0, tell: 0.7, clip: 'scissor', blow: disc(5, { parry: true, dmg: 1.3 }) }, { t: 4.6, tell: 0.5, clip: 'scissor', blow: disc(5, { parry: true, dmg: 1.3 }) }, { t: 5.6, tell: 0.8, clip: 'crash', blow: wave(18, 10) } ] },
  ],

  // ---- The Sablewing Matriarch: a moth who puts out lights. Dust, eyes, and a wingbeat that comes in twos.
  bh_sablewing: [
    { name: 'wingbeats', title: 'Out, Candle', trigger: 15, cd: 7, rest: 1.6, fx: 'shadow', beats: [ // down, down; and across you
      { t: 1.0, tell: 0.95, clip: 'sweepcast', step: { to: 'back', gap: 3, from: 0.8, over: 0.4, high: 1.2 }, blow: arc(9, 1.7) }, { t: 1.5, tell: 0.45, clip: 'sweepcast', blow: arc(9, 1.7) }, { t: 2.3, tell: 0.7, clip: 'thrust', step: thru(6, 0.18, 0.22), blow: line(16, 2.4, { parry: true, dmg: 1.2 }) }, { t: 3.1, tell: 0.7, clip: 'thrust', step: thru(6, 0.18, 0.22), blow: line(16, 2.4, { parry: true, dmg: 1.2 }) } ] },
    { name: 'eyespots', title: 'Every Eye on My Wings', trigger: 20, cd: 11, rest: 1.8, fx: 'shadow', beats: [ // pairs of eyes open either side of you, and pairs, and one between them
      { t: 1.1, tell: 1.0, clip: 'raise', blow: disc(2.4, { from: 'hero', at: [0, 3] }) }, { t: 1.1, tell: 1.0, blow: disc(2.4, { from: 'hero', at: [0, -3] }) }, { t: 1.8, tell: 0.8, clip: 'raise', blow: disc(2.4, { from: 'hero', at: [3, 0] }) }, { t: 1.8, tell: 0.8, blow: disc(2.4, { from: 'hero', at: [-3, 0] }) }, { t: 2.6, tell: 0.8, clip: 'raise', blow: disc(3, { from: 'hero' }) }, { t: 3.5, tell: 0.7, clip: 'cast', blow: wave(14, 9) } ] },
    { name: 'sleep', title: 'Sleep', do: 'Stand still while the dust falls', trigger: 24, cd: 15, phase: 2, rest: 2.3, fx: 'shadow', say: 'Sleep. Sleep, and do not dream.', beats: [ { t: 1.4, tell: 1.2, clip: 'raise', step: mid(1.2, 0.9, 2), blow: still() }, { t: 2.4, tell: 0.85, clip: 'sweepcast', blow: half(1) }, { t: 3.3, tell: 0.8, clip: 'sweepcast', blow: half(-1) }, { t: 4.5, tell: 1.0, clip: 'raise', blow: still() }, { t: 5.5, tell: 0.85, clip: 'crash', step: { to: 'on', from: 0.7, over: 0.6, high: 5 }, blow: disc(4.6, { from: 'hero', dmg: 1.5 }) } ] },
  ],

  // ---- Vaelmor the Unslept: a knight on watch for a thousand nights. Perfect drill, and he is so tired; the last cut of every string is late.
  bh_vaelmor: [
    { name: 'drill', title: 'The Old Drill', trigger: 13, cd: 6, rest: 1.6, fx: 'gold', beats: [ { t: 0.9, tell: 0.85, clip: 'cutA', step: hero(1), blow: arc(4.6, 1.9) }, { t: 1.35, tell: 0.42, clip: 'cutB', step: hero(1, 0.32, 0.26), blow: arc(4.6, 1.9) }, { t: 1.8, tell: 0.42, clip: 'cutA', step: hero(1, 0.32, 0.26), blow: arc(4.6, 1.9) }, { t: 3.1, tell: 1.15, lock: 0.3, clip: 'heavy', say: '...where was I.', step: hero(1, 0.34, 0.26), blow: arc(5.2, 2.2, { dmg: 1.4 }) } ] },
    { name: 'thewall', title: 'Hold the Wall', trigger: 20, cd: 10, rest: 1.8, fx: 'iron', beats: [ // a shield line walks at you, with a gap in it; and he is behind the gap
      { t: 1.2, tell: 1.1, clip: 'plant', blow: across(12, 2, { at: [4, 8], turn: S4, steady: true }) }, { t: 1.2, tell: 1.1, blow: across(12, 2, { at: [4, -8], turn: S4, steady: true }) }, { t: 1.8, tell: 0.95, blow: across(12, 2, { at: [8, 8], turn: S4, steady: true }) }, { t: 1.8, tell: 0.95, blow: across(12, 2, { at: [8, -8], turn: S4, steady: true }) }, { t: 2.5, tell: 0.7, clip: 'thrust', step: thru(4, 0.18, 0.22), blow: line(18, 3.4, { steady: true, parry: true, dmg: 1.3 }) }, { t: 3.4, tell: 0.7, clip: 'spin', step: hero(1), blow: disc(4.4, { parry: true }) } ] },
    { name: 'thousandnights', title: 'A Thousand Nights', trigger: 14, cd: 16, phase: 2, rest: 3.0, fx: 'gold', say: 'I can stand one more.', beats: [ // the whole drill, start to finish, twice; the second time he is asleep on his feet
      { t: 0.9, tell: 0.85, clip: 'cutA', step: hero(1), blow: arc(4.6, 1.9) }, { t: 1.3, tell: 0.38, clip: 'cutB', step: hero(1, 0.3, 0.24), blow: arc(4.6, 1.9) }, { t: 1.7, tell: 0.38, clip: 'cutA', step: hero(1, 0.3, 0.24), blow: arc(4.6, 1.9) }, { t: 2.3, tell: 0.5, clip: 'thrust', step: thru(3), blow: line(11, 1.7, { parry: true }) }, { t: 3.0, tell: 0.6, clip: 'crash', step: { to: 'on', from: 0.5, over: 0.42, high: 2.6 }, blow: disc(4, { from: 'hero' }) },
      { t: 4.4, tell: 0.9, clip: 'cutA', step: hero(1), blow: arc(4.6, 1.9) }, { t: 5.3, tell: 0.75, clip: 'cutB', step: hero(1), blow: arc(4.6, 1.9) }, { t: 6.4, tell: 0.95, clip: 'heavy', step: hero(1), blow: arc(5.2, 2.2, { dmg: 1.4 }) } ] },
  ],

  // ---- The Hollow Crown: a throne with nobody in it. It decrees; the room obeys; you had better too.
  bh_hollowcrown: [
    { name: 'kneel', title: 'Kneel', do: 'Stand still for the decree', trigger: 20, cd: 10, rest: 1.9, fx: 'gold', say: 'Kneel.', beats: [ { t: 1.4, tell: 1.2, clip: 'raise', blow: still() }, { t: 2.4, tell: 0.85, clip: 'overhead', blow: line(22, 2.8, { dmg: 1.3 }) }, { t: 3.1, tell: 0.6, clip: 'sweepcast', blow: line(22, 1.4, { n: 4, fan: 1.2, parry: true }) } ] },
    { name: 'subjects', title: 'The Kingdom Requires', trigger: 15, cd: 8, rest: 1.8, fx: 'blood', beats: [ { t: 1.1, tell: 1.0, clip: 'heavy', step: hero(1.4, 0.6, 0.5), blow: arc(6, 2) }, { t: 1.9, tell: 0.6, clip: 'heavy', step: hero(1.4), blow: arc(6, 2) }, { t: 2.8, tell: 0.75, clip: 'plant', blow: disc(3, { n: 6, fan: T, out: 5 }) }, { t: 3.7, tell: 0.8, clip: 'crash', blow: disc(4.6, { dmg: 1.4 }) }, { t: 3.9, tell: 0.4, blow: wave(15, 9) } ] },
    { name: 'coronation', title: 'Long Live the King', trigger: 24, cd: 15, phase: 2, rest: 2.6, fx: 'gold', say: 'Long live the king. Long live the king.', beats: [ // the crown comes down: a ring of points closing, a ring opening, and the points again, turned
      { t: 1.3, tell: 1.2, clip: 'raise', step: mid(1.2, 0.9), blow: line(8, 2.2, { n: 8, fan: T, steady: true, out: 6 }) }, { t: 2.2, tell: 0.8, clip: 'cast', blow: wave(16, 10, { inward: true }) }, { t: 3.3, tell: 0.8, clip: 'raise', blow: line(20, 2.2, { n: 8, fan: T, steady: true, turn: T / 16 }) }, { t: 4.2, tell: 0.7, clip: 'cast', blow: wave(18, 10) }, { t: 5.3, tell: 0.85, lock: 0.7, clip: 'spin', blow: sweep(18, 1.8, T * 0.5, 1.7, { n: 2, fan: T }) }, { t: 7.8, tell: 1.0, clip: 'crash', step: { to: 'on', from: 0.85, over: 0.75, high: 6 }, blow: disc(5.4, { from: 'hero', dmg: 1.8 }) } ] },
  ],
};
