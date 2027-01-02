// The Mender's three paths, as data: every table a path must be in, in one file (docs/design/mender.md). Each table takes its part from here only while CONFIG.MENDER is on, so while the class
// is closed there is nothing of it anywhere. What the skills do is sim/menderkit.js.
//
// Ko Ko, 26 December 2026: "healers should be considered easier classes", "or less apm heavy", "not too simple though, should still have interesting mechanics, just lower skill floor". So no
// key has a window to hit or a count to keep; most go on working for some seconds after one press; and what a player learns is where to put things:
//   Whalesinger    the Echo: whatever stands between her and her whale when she casts is struck again
//   Soulstitcher   the Seam: whatever her skills touch is sewn, and a blow on one sewn is felt by the rest
//   Dawnwing       Lift: every skill she lands up close carries her higher, up to three; coming down spends it (harder, wider, and a shield for whoever is near)
// (2.77.5) The Dawnwing again, from nothing. Ko Ko, 28 December 2026: "dawnwing is by far the worst out of the 3 menders. I want it to be a melee variant within the mender class. I think her entire kit
// needs improving ... Please rework dawnwing's entire kit". The roads of light are gone (drawn on the ground, and nothing to do with a spear). She fights at arm's length, and what she builds is height.
import { CONFIG } from '../config.js';
import { MENDER_CLASS } from './mender.js';

export const MENDER_SPECS = ['whalesinger', 'soulstitcher', 'dawnwing'];
const ad = (k, flat = 0, lvl = 0) => (s, l) => k * s.ad + flat + lvl * l;
const pct = (v) => `${Math.round(v * 1000) / 10}%`;

/** The numbers of the paths' own rules. */
export const WHALE = { near: 3.2, speed: 13, rush: 26, hold: 6, every: 2, r: 3.2, share: 0.55, mend: 0.012, see: 13, line: 1.7, echo: 0.3, icd: 0.35, big: 1.7, breach: 3 };
export const SEAM = { most: 6, secs: 10, share: 0.2, reach: 18, icd: 0.12, friend: 0.25 };
export const LIFT = { most: 3, secs: 8, more: 0.15, wide: 0.5, halo: 0.025, keep: 5, reach: 6 }; // each step of Lift: this much harder and wider coming down, and this share of health as a shield for `keep` s to friends within `reach`
export const MPK = {
  // Whalesinger
  fluke: { r: [3, 3.4, 5], reach: 12 },
  song: { r: 6.5, slow: 0.4, secs: 3, sleep: 1.6, mend: 0.03 },
  spout: { r: 2.8, delay: 0.35, air: 0.9 },
  ride: { secs: 2.7, speed: 22.5, turn: 4.6, /* (2.80.0) Ko Ko, 29 Dec 2026: "buff the whalesinger r more too": 45 m became 61, wider, and harder on what it goes through */ /* (2.77.3) Ko Ko: "the r skill should be faster and travel a further distance for how hard it is to control": 26 m became 45 */ width: 2.5, share: 0.62, knock: 15, stun: 0.5, off: 1, offR: 5 },
  deep: { secs: 5, r: 4.6, every: 0.5, share: 0.11, pull: 3.2, burst: 0.9 },
  bubble: { share: 0.14, secs: 6, r: 4, burst: 1, throw: 14 },
  tide: { len: 16, w: 7, speed: 13, push: 1 },
  fall: { r: 6, delay: 0.5 },
  rain: { reach: 14, r: 7, secs: 6, first: 0.04, mend: 0.018, shove: 12 },
  // Soulstitcher
  string: { reach: 14, r: 7, secs: 8, more: 0.2, share: 0.1, icd: 0.15 },
  needle: { len: [11, 11, 14], w: [1.3, 1.3, 2.4], most: [6, 6, 10] },
  run: { reach: 26, most: 10, wind: 0.1, gap: 0.075, first: 0.62, more: 0.08, lone: 0.55 }, // the third Q along the seam
  pin: { secs: 5, r: 3.2, every: 1, share: 0.3, slow: 0.35 },
  tight: { reach: 18, stun: 0.6 },
  cradle: { r: 4.4, secs: 4, every: 0.5, share: 0.1, close: 0.9, stun: 1 },
  back: { secs: 3, share: 0.35, most: 6 },
  patch: { halo: 0.035, most: 0.2, secs: 6 },
  ripper: { len: 15, w: 2.4, sewn: 0.8 },
  // Dawnwing
  mantle: { reach: 14, near: 7, share: 0.15, secs: 6, r: 4, burst: 0.7 },
  lance: { len: 5, w: 1.9, sweep: 4.2, arc: 3.3, rise: 4.8, riseArc: 2.5, air: 0.9 },
  flash: { r: 6, arc: 1.9 },
  alight: { r: 4.4 },
  beat: { back: 0.5, most: 3 },
  snatch: { reach: 10, carry: 6, r: 3.4, halo: 0.1 },
  wheel: { secs: 6, r: 3.6, every: 0.4, share: 0.1, more: 1, longest: 9 },
  lark: { r: 5, air: 1.1, first: 0.45, n: 4, gap: 0.16, each: 0.24 },
  noon: { up: 0.7, r: 6, reach: 12, spears: 2, sr: 2.4, share: 0.26, gap: 0.11 },
};

/** A signature skill in a slot of the book (the same damage as every other path's: sim/skillbook.js). */
const d1 = (s, lvl) => 1.5 * s.ad + 20 + 6 * lvl, d2 = (s, lvl) => 2.1 * s.ad + 30 + 9 * lvl, d3 = (s, lvl) => 3.0 * s.ad + 45 + 12 * lvl;
const book = (slot, sig, o) => ({ type: 'sig', sig, unlock: 30, rankOf: { b1: 'q', b2: 'w', b3: 'r' }[slot], dmg: { b1: d1, b2: d2, b3: d3 }[slot], book: true, rule: (o.desc.match(/[^.:]*\b(whale|sewn|thread|Lift)[^.]*\.(\d[^.]*\.)*/g) || ['']).pop().trim() /* (its line about the path's own rule, as every signature skill has: test/kitbind.test.mjs) */, ...o });
const X = (o) => ({ type: 'enl', enl: o.kind, enlN: 1, unlock: 40, cd: 14, rankOf: 'r', dmg: (s, lvl) => 1.9 * s.ad + 25 + 8 * lvl, ...o });
const C = (o) => ({ type: 'enl', enl: o.kind, enlN: 2, unlock: 70, cd: 22, rankOf: 'r', dmg: (s, lvl) => 3.2 * s.ad + 40 + 13 * lvl, ...o });
const pr = (name) => (m, f = 1) => { (m.pr || (m.pr = {}))[name] = f; };
const pair = (first, then, name, kind, o, hint, text) => ({ id: `${first}${then}`, first, then, name, kind, ...o, hint, text });
const stat = (id, row, name, max, desc, apply) => ({ id, row, name, max, desc, apply });

// ------------------------------------------------------------------ the kits (sim/talents.js SPECS)
export const M_SPECS = {
  whalesinger: {
    cls: 'mender', name: 'Whalesinger',
    blurb: 'A great whale of light swims the air beside her. It fights what she fights and mends who is hurt, and it goes where she points; what it is about to strike hears it first, and that is the blow. Stand so the enemy is between you: what you both hear is struck twice.',
    perk: {
      name: 'The Whale',
      desc: `Your whale strikes what you fight every ${WHALE.every} seconds and mends whoever is hurt most near it. The Echo: a skill of yours that strikes also strikes everything between you and the whale, for ${pct(WHALE.echo)} of the skill.`,
      apply: (m) => { m.whale = 1; },
    },
    kit: {
      q: { key: 'Q', name: 'Fluke', type: 'peal', peal: 'whale', qNames: { type: 'peal', names: ['Fluke', 'Fluke', 'Great Fluke'], says: ['the whale\'s tail', 'again, wider', 'its whole weight, and it spends your Grace'] }, icon: 'md_fluke', unlock: 1, cd: 2.4, range: MPK.fluke.reach, radius: MPK.fluke.r[0], dmg: ad(1.35, 14, 5),
        desc: `Your whale goes where you point (${MPK.fluke.reach} m) and brings its tail down: everything within ${MPK.fluke.r[0]} m is struck, the moment you call. (Its voice gets there before it does.) The third is a great blow, ${MPK.fluke.r[2]} m, that throws enemies back and spends your Grace. The whale stays there for ${WHALE.hold} seconds.` },
      w: { key: 'W', name: 'Whalesong', type: 'sig', sig: 'whalesong', icon: 'md_whalesong', unlock: 2, cd: 9, range: 0, radius: MPK.song.r, dmg: ad(1.8, 20, 7),
        desc: `You and your whale call together. Enemies within ${MPK.song.r} m of either are struck and slowed by ${pct(MPK.song.slow)} for ${MPK.song.secs} seconds, and whoever is hurt near is mended ${pct(MPK.song.mend)}. Where the two calls meet, enemies fall asleep for ${MPK.song.sleep} seconds (not bosses).` },
      e: { key: 'E', name: 'Slipstream', type: 'dash', icon: 'md_slipstream', unlock: 3, cd: 6, range: 8, minRange: 3, duration: 0.2, width: 2.4, dmg: ad(0.7, 9, 3.5),
        desc: 'Glide 8 m toward your cursor, striking what you pass. Toward your whale, you are carried all the way to it, up to 16 m.' },
      r: { key: 'R', name: 'Breach', type: 'transform', icon: 'md_breach', unlock: 6, cd: 40, burst: true, burstR: 8, dmg: ad(2.4, 32, 10),
        desc: 'Your whale goes under and is up again through the ground at your feet before the water has settled, striking everything within 8 m, and for 30 seconds it is a giant: every third blow of its own is a breach.' },
    },
    talents: [
      stat('ws_deep', 'minor', 'Deep Lungs', 5, (r) => `+${4 * r}% spell power.`, (m, r) => { m.adPct += 0.04 * r; }),
      stat('ws_calm', 'minor', 'Calm Water', 5, (r) => `+${3 * r}% critical strike chance.`, (m, r) => { m.crit += 3 * r; }),
      stat('ws_fluke', 'minor', 'Heavy Tail', 5, (r) => `Fluke deals ${8 * r}% more.`, (m, r) => { m.qDmg *= 1 + 0.08 * r; }),
      stat('ws_echo', 'major', 'Long Echo', 3, (r) => `The Echo strikes for ${5 * r}% more of the skill.`, (m, r) => { m.whaleEcho = (m.whaleEcho || 0) + 0.05 * r; }),
      stat('ws_form', 'major', 'The Old One', 3, (r) => `While your whale is a giant you deal ${10 * r}% more, and it lasts ${r} second${r > 1 ? 's' : ''} longer.`, (m, r) => { m.formDmg += 0.1 * r; m.formTime = (m.formTime || 0) + r; }),
      stat('ws_cap', 'capstone', 'Never Far', 1, () => 'Your whale strikes every 1.5 seconds (from 2).', (m) => { m.whaleQuick = 0.5; }),
    ],
  },
  soulstitcher: {
    cls: 'mender', name: 'Soulstitcher',
    blurb: 'Whatever her needle touches is sewn to everything else it has touched. Pull the thread and they all come; strike the smallest and the largest feels it.',
    perk: {
      name: 'The Seam',
      desc: `Your skills sew what they strike, up to ${SEAM.most} enemies at once, for ${SEAM.secs} seconds. A skill that strikes one sewn enemy is felt by each of the others for ${pct(SEAM.share)}. A mend is felt the same way by a friend near you.`,
      apply: (m) => { m.seam = 1; },
    },
    kit: {
      q: { key: 'Q', name: 'Needlework', type: 'peal', peal: 'needle', qNames: { type: 'peal', names: ['Needlework', 'Needlework', 'Through Them All'], says: ['a needle through three of them', 'three more', 'the needle runs the whole seam, through everyone sewn, and spends your Grace'] }, icon: 'md_needlework', unlock: 1, cd: 2.2, range: 11, width: 1.3, dmg: ad(1.35, 14, 5),
        desc: `Throw the needle ${MPK.needle.len[0]} m: it goes through up to ${MPK.needle.most[0]} enemies and sews them together. The third runs the seam: through everyone sewn, wherever they stand (${MPK.run.reach} m), each harder than the last; a lone enemy, three times. It spends your Grace.` },
      w: { key: 'W', name: 'Pull Tight', type: 'sig', sig: 'tight', icon: 'md_pull_tight', unlock: 2, cd: 9, range: 0, dmg: ad(1.9, 21, 7),
        desc: `Pull the thread: every enemy you have sewn within ${MPK.tight.reach} m is struck and dragged into the middle of them, stunned for ${MPK.tight.stun} seconds. A boss stays where it is, and the rest come to it. With nobody sewn, it sews and strikes the three nearest.` },
      e: { key: 'E', name: 'Slip Stitch', type: 'dash', icon: 'md_slip_stitch', unlock: 3, cd: 6, range: 8, minRange: 3, duration: 0.18, width: 2.4, dmg: ad(0.7, 9, 3.5),
        desc: 'Slide 8 m toward your cursor along your own thread, striking and sewing what you pass.' },
      r: { key: 'R', name: 'The Great Loom', type: 'transform', icon: 'md_great_loom', unlock: 6, cd: 40, burst: true, burstR: 7, dmg: ad(2.4, 32, 10),
        desc: 'Threads burst out 7 m all round you, sewing everything they strike, and for 30 seconds you are the Weaver: there is no end to how many you can sew, and each feels half as much again.' },
    },
    talents: [
      stat('ss_thread', 'minor', 'Strong Thread', 5, (r) => `+${4 * r}% spell power.`, (m, r) => { m.adPct += 0.04 * r; }),
      stat('ss_eye', 'minor', 'Fine Eye', 5, (r) => `+${3 * r}% critical strike chance.`, (m, r) => { m.crit += 3 * r; }),
      stat('ss_needle', 'minor', 'Sharp Needle', 5, (r) => `Needlework deals ${8 * r}% more.`, (m, r) => { m.qDmg *= 1 + 0.08 * r; }),
      stat('ss_seam', 'major', 'Double Seam', 3, (r) => `Sewn enemies feel ${4 * r}% more of each other's blows.`, (m, r) => { m.seamMore = (m.seamMore || 0) + 0.04 * r; }),
      stat('ss_form', 'major', 'Weaver', 3, (r) => `As the Weaver you deal ${10 * r}% more, and it lasts ${r} second${r > 1 ? 's' : ''} longer.`, (m, r) => { m.formDmg += 0.1 * r; m.formTime = (m.formTime || 0) + r; }),
      stat('ss_cap', 'capstone', 'Nothing Comes Loose', 1, () => 'You can sew eight at once (from six), and an enemy that dies passes its thread to the nearest one not sewn.', (m) => { m.seamMost = 8; m.seamPass = 1; }),
    ],
  },
  dawnwing: {
    cls: 'mender', name: 'Dawnwing', basic: { range: 3, mult: 1, shot: undefined, speed: undefined },
    blurb: 'A spear, a pair of wings, and no patience for standing at the back. She fights at arm\'s length, climbs with every blow, and comes down where it is worst with everyone under her wing.',
    perk: {
      name: 'Lift',
      desc: `Every skill that hits up close opens your wings a little more, ${LIFT.most} times. The next time you come down on them (Alight, Snatch, Noonfall) it all goes into the blow: ${pct(LIFT.more)} harder and ${LIFT.wide} m wider for each, and you and every friend within ${LIFT.reach} m are shielded for ${pct(LIFT.halo)} of your health for each, for ${LIFT.keep} seconds.`,
      apply: (m) => { m.lift = 1; },
    },
    kit: {
      q: { key: 'Q', name: 'Dawn Lance', type: 'peal', peal: 'lance', qNames: { type: 'peal', names: ['Dawn Lance', 'Wide Morning', 'Daybreak'], says: ['a thrust through them', 'the spear comes round you in a wide cut', 'up from the ground, throwing them into the air, and it spends your Grace'] }, icon: 'md_dawn_lance', unlock: 1, cd: 2.2, range: MPK.lance.len, width: MPK.lance.w, dmg: ad(1.45, 15, 5.4),
        desc: `Thrust your spear through what is before you, ${MPK.lance.len} m. Again, and it comes round in a wide cut (${MPK.lance.sweep} m). The third comes up from the ground (${MPK.lance.rise} m), throws them into the air and spends your Grace. Each that lands is a step of Lift.` },
      w: { key: 'W', name: 'Alight', type: 'leap', icon: 'md_alight', fx2: 'alight', unlock: 2, cd: 8, range: 10, radius: MPK.alight.r, duration: 0.42, stun: 0.5, dmg: ad(1.9, 21, 7),
        desc: `Up on your wings and down spear first on your cursor, up to 10 m away: everything within ${MPK.alight.r} m is struck and stunned for half a second. It spends your Lift.` },
      e: { key: 'E', name: 'Swoop', type: 'dash', icon: 'md_wingbeat', unlock: 3, cd: 6, range: 8, minRange: 3, duration: 0.16, width: 2.4, dmg: ad(0.7, 9, 3.5),
        desc: `One beat of your wings, 8 m, striking what you pass: a step of Lift. Each enemy you pass brings it back ${MPK.beat.back} seconds sooner (up to ${MPK.beat.most} of them).` },
      r: { key: 'R', name: 'First Light', type: 'transform', icon: 'md_first_light', unlock: 6, cd: 40, burst: true, burstR: 6, dmg: ad(2.4, 32, 10),
        desc: 'Open your wings: everything within 6 m is struck, and for 30 seconds you are the Morning. You fly over anything in your way, and your Lift is always full, however often you spend it.' },
    },
    talents: [
      stat('dw_wing', 'minor', 'Strong Wings', 5, (r) => `+${4 * r}% spell power.`, (m, r) => { m.adPct += 0.04 * r; }),
      stat('dw_eye', 'minor', 'Far Sight', 5, (r) => `+${3 * r}% critical strike chance.`, (m, r) => { m.crit += 3 * r; }),
      stat('dw_lance', 'minor', 'Bright Spear', 5, (r) => `Dawn Lance deals ${8 * r}% more.`, (m, r) => { m.qDmg *= 1 + 0.08 * r; }),
      stat('dw_trail', 'major', 'From a Height', 3, (r) => `Each step of Lift makes your landing ${3 * r}% harder still, and its shield ${pct(0.005 * r)} of health bigger.`, (m, r) => { m.liftMore = (m.liftMore || 0) + 0.03 * r; m.liftHalo = (m.liftHalo || 0) + 0.005 * r; }),
      stat('dw_form', 'major', 'Morning', 3, (r) => `As the Morning you deal ${10 * r}% more, and it lasts ${r} second${r > 1 ? 's' : ''} longer.`, (m, r) => { m.formDmg += 0.1 * r; m.formTime = (m.formTime || 0) + r; }),
      stat('dw_cap', 'capstone', 'Dawn Chorus', 1, () => 'Coming down with your Lift full, the ground answers a moment later: everything under you is struck again for 40%.', (m) => { m.landTwice = 0.4; }),
    ],
  },
};

// ------------------------------------------------------------------ the forms (sim/forms.js FORMS)
export const M_FORMS = {
  whalesinger: {
    name: 'The Tide', look: 'form_whalesinger', dur: 12,
    blurb: 'Breach brings the whole of the whale up into the light. For a while it is as large as it ever was, and every third blow of its own is a breach.',
    kit: {
      q: { key: 'Q', name: 'Great Fluke', type: 'nova2', icon: 'md_great_fluke', fx: 'flukefall', unlock: 1, cd: 1.8, radius: 5, at: true, range: 14, whaleTo: true, dmg: ad(2.0, 20, 7), qs3: [{ mult: 0.6, radius: 4.6, says: 'the giant\'s tail comes down, 4.6 m' }, { name: 'And Back', mult: 0.68, radius: 5.8, fx: 'flukeback', says: 'the other way, wider' }, { name: 'The Whole Sea', mult: 2.05, radius: 9, range: 20, delay: 0.3, stun: 0.7, heavy: true, fx: 'wholesea', says: 'all of it at once, 9 m, and from further off' }], desc: 'The giant\'s tail comes down by your cursor (14 m).' },
      w: { key: 'W', name: 'Undersong', type: 'sig', sig: 'whalesong', icon: 'md_undersong', unlock: 2, cd: 7, range: 0, radius: 9, big: true, dmg: ad(3, 32, 11), desc: 'The call of the whole sea, 9 m round you both: struck, slowed, and mended; and asleep where the calls meet.' },
      e: { key: 'E', name: 'Slipstream', type: 'dash', icon: 'md_slipstream', unlock: 3, cd: 4, range: 10, minRange: 3, duration: 0.2, width: 3, dmg: ad(1, 12, 4.5), desc: 'Glide 10 m, or all the way to your whale (16 m).' },
      r: { key: 'R', name: 'Whalefall', type: 'nova2', icon: 'md_whalefall', fx: 'whalefall', unlock: 6, cd: 7, radius: 9, at: true, range: 20, finale: true, finaleMult: 4.5, dmg: ad(9, 100, 30), desc: 'Your whale swells to its full size and crashes down by your cursor (20 m): everything within 9 m takes a great deal. It ends the Tide, and your whale stays where it fell a while.' },
    },
  },
  soulstitcher: {
    name: 'The Weaver', look: 'form_soulstitcher', dur: 12,
    blurb: 'The Great Loom puts every thread in her hands at once: there is no end to how many she can sew, and each feels half as much again of what the others feel.',
    kit: {
      q: { key: 'Q', name: 'Hundred Needles', type: 'line', icon: 'md_hundred_needles', castFx: 'z_stitch', unlock: 1, cd: 1.6, range: 18, width: 3, dmg: ad(1.7, 17, 6), qs3: [{ mult: 0.6, says: 'a flight of needles, 18 m' }, { name: 'Back Through', mult: 0.68, width: 4.4, says: 'the same needles coming home, wider' }, { name: 'A Thousand Needles', mult: 2.05, type: 'nova2', at: true, range: 20, radius: 8, delay: 0.25, stun: 0.7, heavy: true, fx: 'thousand', says: 'they all fall where you point, 8 m' }], desc: 'A flight of needles through everything in an 18 m line, sewing all of it.' },
      w: { key: 'W', name: 'Draw In', type: 'sig', sig: 'tight', icon: 'md_draw_in', unlock: 2, cd: 6, range: 0, dmg: ad(3, 32, 11), desc: 'Pull every thread there is: all of them struck and dragged together.' },
      e: { key: 'E', name: 'Slip Stitch', type: 'dash', icon: 'md_slip_stitch', unlock: 3, cd: 4, range: 10, minRange: 3, duration: 0.18, width: 3, dmg: ad(1, 12, 4.5), desc: 'Slide 10 m, striking and sewing what you pass.' },
      r: { key: 'R', name: 'Unravel', type: 'nova2', icon: 'md_unravel', fx: 'unravel', unlock: 6, cd: 7, radius: 9, at: true, range: 20, finale: true, finaleMult: 4.5, dmg: ad(9, 100, 30), desc: 'Cut the first thread, and everything comes apart: everything within 9 m of your cursor (20 m) takes a great deal. It ends the Weaver.' },
    },
  },
  dawnwing: {
    name: 'The Morning', look: 'form_dawnwing', dur: 12, ms: 0.25,
    blurb: 'First Light opens her wings all the way: she flies over whatever is in her way, and she is never brought down. Her Lift is full however often she spends it.',
    kit: {
      q: { key: 'Q', name: 'Sunspear', type: 'line', icon: 'md_sunspear', castFx: 'z_sun', unlock: 1, cd: 1.6, range: 11, width: 4, dmg: ad(1.7, 17, 6), qs3: [{ mult: 0.6, says: 'a thrust, 11 m' }, { name: 'Wide Noon', mult: 0.68, type: 'nova2', at: false, range: 0, radius: 6.5, fx: 'widenoon', says: 'the spear right round you, 6.5 m' }, { name: 'Spear of Noon', mult: 2.05, type: 'nova2', at: true, range: 16, radius: 7.5, delay: 0.3, launch: 0.7, heavy: true, fx: 'noonspear', says: 'thrown up, and down where you point, 7.5 m' }], desc: 'A thrust with the whole morning behind it, through everything 11 m before you and 4 m wide.' },
      w: { key: 'W', name: 'Alight', type: 'leap', icon: 'md_alight', fx2: 'alight', unlock: 2, cd: 5, range: 16, radius: 6, duration: 0.4, stun: 0.6, dmg: ad(3, 32, 11), desc: 'Up, and down on your cursor (16 m), at full Lift every time: everything within 6 m is struck and stunned, and friends near are shielded.' },
      e: { key: 'E', name: 'Swoop', type: 'dash', icon: 'md_wingbeat', unlock: 3, cd: 3, range: 11, minRange: 3, duration: 0.17, width: 3, dmg: ad(1, 12, 4.5), desc: 'A great beat of your wings, 11 m, through whatever is there.' },
      r: { key: 'R', name: 'High Morning', type: 'nova2', icon: 'md_high_morning', fx: 'highmorning', unlock: 6, cd: 7, radius: 9, at: true, range: 20, finale: true, finaleMult: 4.5, dmg: ad(9, 100, 30), desc: 'Spears of the sun fall by your cursor (20 m): everything within 9 m takes a great deal. It ends the Morning.' },
    },
  },
};

// ------------------------------------------------------------------ the class's keys, path by path (sim/classskills.js), and the book (sim/skillbook.js)
export const M_CLASS_SKILLS = {
  whalesinger: {
    z: { name: 'Spout', type: 'sig', sig: 'spout', icon: 'md_spout', unlock: 2, cd: 4, range: 12, radius: MPK.spout.r, rankOf: 'q', dmg: ad(1.25, 13, 4.6), desc: `Water bursts up out of the ground where you aim (12 m), throwing everything within ${MPK.spout.r} m into the air. It leaves them Drenched for 8 seconds: your other skills do more to a Drenched enemy.` },
    x: { name: 'Whale Ride', type: 'sig', sig: 'whaleride', icon: 'md_whale_ride', unlock: 10, cd: 10, range: 6, rankOf: 'e', dmg: ad(1.5, 16, 5.5), desc: `Up on its back: for ${MPK.ride.secs} seconds you ride where you steer, over anything, and what you go through is struck and thrown aside. Press again to leap off, and it goes down on whatever is under it.` },
  },
  soulstitcher: {
    z: { name: 'Pin', type: 'sig', sig: 'pin', icon: 'md_pin', unlock: 2, cd: 5, range: 12, radius: MPK.pin.r, rankOf: 'q', dmg: ad(1.35, 14, 4.8), desc: `Drive a great pin into the ground where you aim (12 m) for ${MPK.pin.secs} seconds. Everything within ${MPK.pin.r} m is struck once a second, slowed and sewn. Pinned enemies are Basted for 8 seconds: your other skills do more to them.` },
    x: { name: "Cat's Cradle", type: 'sig', sig: 'cradle', icon: "md_cats_cradle", unlock: 10, cd: 11, range: 11, radius: MPK.cradle.r, rankOf: 'e', dmg: ad(1.6, 17, 5.6), desc: `String a web ${MPK.cradle.r} m wide where you aim: what is inside cannot leave it for ${MPK.cradle.secs} seconds (a boss can), and the threads cut it. Press again and you are in the middle of it as it closes: everything within 7.5 m is pulled in to you, and what was in the web is struck hard and stunned.` },
  },
  dawnwing: {
    z: { name: 'Sunflash', type: 'sig', sig: 'sunflash', icon: 'md_sunthread', unlock: 2, cd: 3, range: 0, radius: MPK.flash.r, rankOf: 'q', dmg: ad(1.1, 11, 4), desc: `Turn the blade and the sun comes off it: everything ${MPK.flash.r} m before you is struck, a step of Lift. It leaves them Dazzled for 8 seconds: your other skills do more to a Dazzled enemy.` },
    x: { name: 'Snatch', type: 'sig', sig: 'snatch', icon: 'md_snatch', unlock: 10, cd: 9, range: MPK.snatch.reach, rankOf: 'e', dmg: ad(1.6, 17, 5.6), desc: `Dive on whoever is nearest where you aim (${MPK.snatch.reach} m) and carry them ${MPK.snatch.carry} m on. An enemy is dropped on the others, ${MPK.snatch.r} m round; a friend is set down safe, with a halo of ${pct(MPK.snatch.halo)} of their health. (A boss is too heavy: you strike it and fly on past.) It spends your Lift.` },
  },
};
// S, the class's Second Wind, reaches further on two of the paths (menderWindFoes)
// (2.77.4) Her S, each path's own. Ko Ko, 28 December 2026: "I think this is a mistake as the s skill is a huge opportunity to show off the difference in personality between the 3 menders. also the basic s is too low
// range and basic to be exciting": the Whalesinger mends, the Soulstitcher lends her strength, the Dawnwing keeps the blow off. All three reach a friend well across a boss's room.
const own = (o) => ({ ...MENDER_CLASS.abilities.c, ...o });
M_CLASS_SKILLS.whalesinger.c = own({ name: 'Rainsong', icon: 'md_rainsong', sig: 'rainsong', cd: 16, radius: MPK.rain.reach, desc: `Your whale sings, and it rains on you and every friend within ${MPK.rain.reach} m: ${pct(MPK.rain.first)} of their health at once, and ${pct(MPK.rain.mend)} more every second for ${MPK.rain.secs} seconds, wherever they go. Enemies within ${MPK.rain.r} m of you or your whale are struck and washed back.` });
M_CLASS_SKILLS.soulstitcher.c = own({ name: 'Red String', icon: 'md_red_string', sig: 'redstring', cd: 18, radius: MPK.string.reach, desc: `Tie a red string from your wrist to every friend within ${MPK.string.reach} m. For ${MPK.string.secs} seconds all of you deal ${pct(MPK.string.more)} more damage, and what your friends do to a sewn enemy runs along the seam as well. As it pulls tight, every sewn enemy is struck, and so is everything within ${MPK.string.r} m of you.` });
M_CLASS_SKILLS.dawnwing.c = own({ name: 'Under My Wing', icon: 'md_under_my_wing', sig: 'mantle', cd: 16, radius: MPK.mantle.reach, desc: `A wing of light folds round you and every friend within ${MPK.mantle.reach} m, and shakes off whatever slowed or held them. It takes blows worth ${pct(MPK.mantle.share)} of their health, for up to ${MPK.mantle.secs} seconds. When it opens again it bursts, striking everything within ${MPK.mantle.r} m of them. Enemies near you are struck at once.` });
export const M_BOOK = {
  whalesinger: {
    b1: book('b1', 'deepcall', { name: 'Deep Call', icon: 'md_deep_call', cd: 12, range: 13, radius: MPK.deep.r, desc: `Your whale dives where you point (13 m) and circles there under the ground for ${MPK.deep.secs} seconds: a turning pool draws in everything within 7.5 m, and strikes what is within ${MPK.deep.r} m twice a second. Then it comes up through them.` }),
    b2: book('b2', 'bubble', { name: 'Bubble', icon: 'md_bubble', cd: 14, range: 14, desc: `Wrap the friend nearest where you aim in a bubble, or yourself: it takes blows worth ${pct(MPK.bubble.share)} of their health for up to ${MPK.bubble.secs} seconds. When it bursts, whoever is within ${MPK.bubble.r} m of it is struck; with nobody that close, it bursts on the nearest enemy (${MPK.bubble.throw} m). Blowing it sings to your whale: the Echo strikes whoever stands between you.` }),
    b3: book('b3', 'tide', { name: 'The Swell', icon: 'md_swell', cd: 20, range: MPK.tide.len, desc: `A wave ${MPK.tide.w} m wide rolls ${MPK.tide.len} m the way you aim, striking everything it meets and carrying it along (a boss is struck and stands). The whale rides at the front of it.` }),
  },
  soulstitcher: {
    b1: book('b1', 'backstitch', { name: 'Backstitch', icon: 'md_backstitch', cd: 10, range: 0, desc: `Go back over the seam: every enemy you have sewn takes ${pct(MPK.back.share)} of everything that struck it in the last ${MPK.back.secs} seconds, at once.` }),
    b2: book('b2', 'patchwork', { name: 'Patchwork', icon: 'md_patchwork', cd: 14, range: 0, desc: `Cut every thread of the seam. Each enemy it held is struck, and what it held comes back: you and the friend nearest you get a halo of ${pct(MPK.patch.halo)} of your health for each (up to ${pct(MPK.patch.most)}).` }),
    b3: book('b3', 'ripper', { name: 'Seam Ripper', icon: 'md_seam_ripper', cd: 20, range: MPK.ripper.len, width: MPK.ripper.w, desc: `One long cut, ${MPK.ripper.len} m, through everything in the way. An enemy that is sewn is torn along the seam: ${pct(MPK.ripper.sewn)} more.` }),
  },
  dawnwing: {
    b1: book('b1', 'sunwheel', { name: 'Sunwheel', icon: 'md_sunwheel', cd: 12, range: 0, radius: MPK.wheel.r, desc: `Your spear wheels round you as you move, for ${MPK.wheel.secs} seconds: everything within ${MPK.wheel.r} m is struck again and again, a step of Lift each second. Each time you spend Lift while it turns, it turns ${MPK.wheel.more} second longer (up to ${MPK.wheel.longest} in all).` }),
    b2: book('b2', 'larksrise', { name: "Lark's Rise", icon: 'md_larks_rise', cd: 13, range: 0, radius: MPK.lark.r, desc: `Beat your wings: everything within 8 m is drawn in to you, and everything within ${MPK.lark.r} m is struck and thrown high into the air (a boss keeps its feet), then run through ${MPK.lark.n} times before it comes down. It fills your Lift all the way.` }),
    b3: book('b3', 'noon', { name: 'Noonfall', icon: 'md_noonfall', cd: 20, range: MPK.noon.reach, radius: MPK.noon.r, desc: `Straight up, out of reach, and down like noon where you aim (${MPK.noon.reach} m): everything within ${MPK.noon.r} m is struck hard. It spends your Lift, and spears of light fall after you: ${MPK.noon.spears}, and one more for each step.` }),
  },
};
export const M_LINKS = { whalesinger: [['b1', 'b3']], soulstitcher: [['b1', 'b2']], dawnwing: [['b1', 'b2']] };

// ------------------------------------------------------------------ passives (skillbook.js RULE_PASSIVES; their rules: sim/menderkit.js, their numbers here, into chains.js PR)
export const M_PR = {
  wsHarmony: { per: 0.05, max: 0.2 }, wsLullaby: { amp: 0.1 }, wsFriend: { amp: 0.12, reach: 6 },
  ssTension: { per: 0.02, max: 0.12 }, ssMending: { heal: 0.012, icd: 0.5 }, ssKnot: { amp: 0.12 },
  dwUpdraft: { amp: 0.1, lasts: 3 }, dwWarm: { share: 0.08, lasts: 5 }, dwZenith: { crit: 0.4 },
};
export const M_PR_STRENGTH = { wsHarmony: ['per', 'max'], wsLullaby: ['amp'], wsFriend: ['amp'], ssTension: ['per', 'max'], ssMending: ['heal'], ssKnot: ['amp'], dwUpdraft: ['amp'], dwWarm: ['share'], dwZenith: ['crit'] };
const P = M_PR;
export const M_PASSIVES = {
  whalesinger: {
    p1: { name: 'Harmony', icon: 'md_harmony', apply: pr('wsHarmony'), desc: `Each enemy the Echo strikes makes your next skill ${pct(P.wsHarmony.per)} harder, up to ${pct(P.wsHarmony.max)}. Keep them between you.` },
    p2: { name: 'Lullaby', icon: 'md_lullaby', apply: pr('wsLullaby'), desc: `An enemy that is slowed or asleep takes ${pct(P.wsLullaby.amp)} more from everything you do.` },
    p3: { name: 'Old Friend', icon: 'md_old_friend', apply: pr('wsFriend'), desc: `Within ${P.wsFriend.reach} m of your whale, every hit you deal is ${pct(P.wsFriend.amp)} harder. Send it ahead, or stay close.` },
  },
  soulstitcher: {
    p1: { name: 'Tension', icon: 'md_tension', apply: pr('ssTension'), desc: `For each enemy you have sewn, every hit you deal is ${pct(P.ssTension.per)} harder, up to ${pct(P.ssTension.max)}. Against a lone boss, it counts as three.` },
    p2: { name: 'Mending Stitch', icon: 'md_mending_stitch', apply: pr('ssMending'), desc: `When a blow runs along the seam, whoever of you is hurt most is mended ${pct(P.ssMending.heal)} (twice a second at most).` },
    p3: { name: 'Tight Knot', icon: 'md_tight_knot', apply: pr('ssKnot'), desc: `A sewn enemy standing within 3 m of another that is sewn, or any boss that is sewn, takes ${pct(P.ssKnot.amp)} more from you. Pull them together.` },
  },
  dawnwing: {
    p1: { name: 'Rising Air', icon: 'md_updraft', apply: pr('dwUpdraft'), desc: `For ${P.dwUpdraft.lasts} seconds after you spend Lift, every hit you deal is ${pct(P.dwUpdraft.amp)} harder.` },
    p2: { name: 'Warm Light', icon: 'md_warm_light', apply: pr('dwWarm'), desc: `For ${P.dwWarm.lasts} seconds after a landing that spent Lift, you and every friend it shielded take ${pct(P.dwWarm.share)} less from every blow.` },
    p3: { name: 'Zenith', icon: 'md_zenith', apply: pr('dwZenith'), desc: `Your critical hits on an enemy that is Dazzled, stunned or in the air deal a further ${pct(P.dwZenith.crit)} damage.` },
  },
};

// ------------------------------------------------------------------ X and C (enlight.js), and the 5th Job (fifth.js)
export const M_ENL = {
  whalesinger: {
    en1: X({ kind: 'heldbreath', k: 1, move: 'nova', name: 'Held Breath', icon: 'md_held_breath', desc: 'You go under, in a great bubble of still water, and your whale circles it: whoever is hurt within 8 m of you is mended 2% of their health with each wave.', short: 'Untouchable in a bubble, while your whale circles you and each wave mends.' }),
    en2: C({ kind: 'leviathan', k: 1, move: 'sky', name: 'Leviathan', icon: 'md_leviathan', range: 14, radius: MPK.fall.r, desc: `Your whale falls out of the sky where you aim (14 m): everything within ${MPK.fall.r} m is struck and Drenched.`, withX: 'During Held Breath, or within 4 seconds of it: it bounces, and lands a second time for 60%.', short: 'Your whale falls out of the sky where you aim.' }),
  },
  soulstitcher: {
    en1: X({ kind: 'cocoon', k: 1, move: 'nova', name: 'Cocoon', icon: 'md_cocoon', desc: 'You wrap yourself in your own thread. Each wave sews what it strikes, and as the cocoon opens every sewn enemy is pulled toward you.', short: 'Untouchable in your own thread, sewing everything near you.' }),
    en2: C({ kind: 'redthread', k: 1, move: 'bolt', name: 'The Red Thread', icon: 'md_red_thread', range: 14, radius: 5, desc: 'A red thread finds the strongest enemy near where you aim (14 m) and pulls tight: it and everything within 5 m of it is struck and sewn.', withX: 'During Cocoon, or within 4 seconds of it: every enemy already sewn takes the blow too, for 60%.', short: 'A red thread pulls tight on the strongest enemy near your aim.' }),
  },
  dawnwing: {
    en1: X({ kind: 'foldedwings', k: 1, move: 'nova', name: 'Folded Wings', icon: 'md_folded_wings', desc: 'You fold your wings round you, and light pours off them. As they open your Lift is full, and whatever stands close is thrown back.', short: 'Untouchable in your own wings; as they open, your Lift is full.' }),
    en2: C({ kind: 'highnoon', k: 1, move: 'sky', name: 'Pillar of Noon', icon: 'md_pillar_of_noon', range: 14, radius: 5.5, desc: 'A spear of light as tall as a tower comes down where you aim (14 m): it strikes everything within 5.5 m and Dazzles it.', withX: 'During Folded Wings, or within 4 seconds of it: a second comes down a moment later for 60%.', short: 'A towering spear of light where you aim.' }),
  },
};
export const M_FIFTH = {
  whalesinger: { name: 'Song of the Deep', icon: 'md_song_of_the_deep', color: 0x6ad8f0, waves: 4, gap: 0.35, status: null, text: 'Every whale there ever was answers yours: four waves of their song roll through every enemy on the map.' },
  soulstitcher: { name: 'Loose Ends', icon: 'md_loose_ends', color: 0xe05a7a, waves: 4, gap: 0.35, status: null, text: 'Every thread in the world is in your hand, and you pull: four times, through every enemy on the map.' },
  dawnwing: { name: 'A Thousand Mornings', icon: 'md_thousand_mornings', color: 0xffd070, waves: 4, gap: 0.35, status: null, text: 'Every morning there has ever been comes up at once: four dawns break over every enemy on the map.' },
};
export const M_FIFTH_K = { whalesinger: 1.42, soulstitcher: 3.54, dawnwing: 1.79 };

// ------------------------------------------------------------------ jobs (jobs.js, jobs3.js)
export const M_JOBS = {
  whalesinger: { name: 'Tidecaller', master: 'm_mender', color: 0x6ad8f0, blurb: 'You call, and the sea stands up.', perks: [], dmg: 1.3, apply: () => {} },
  soulstitcher: { name: 'Fateweaver', master: 'm_mender', color: 0xe05a7a, blurb: 'Nothing you have touched is ever quite alone.', perks: [], dmg: 1.3, apply: () => {} },
  dawnwing: { name: 'Morningstar', master: 'm_mender', color: 0xffd070, blurb: 'It is always morning where you land.', perks: [], dmg: 1.3, apply: () => {} },
};
export const M_JOB3 = {
  whalesinger: {
    dmg: 1.3, drop: [], formTime: 4,
    perks: [{ name: 'Second Voice', key: 'W', text: 'Whalesong is answered a moment later: both calls sound again for 50%.' }, { name: 'Wake', key: 'E', text: 'Slipstream leaves the water moving: enemies you pass are Drenched.' }],
    ult: { name: 'Pod', text: 'The Tide lasts 4 seconds longer, and Whalefall is followed by two smaller whales on the enemies nearest where it lands (30% each).' },
    chain: { name: 'Undertow', text: 'Fluke on a Drenched enemy drags every other enemy within 5 m to it (bosses are not moved).' },
    rot: { seq: ['w', 'e', 'q'], name: 'Sea Change', text: 'Whalesong, Slipstream, Fluke: a ring of water bursts from you and from your whale, 6 m round each (150% of Fluke).' },
  },
  soulstitcher: {
    dmg: 1.3, drop: [], formTime: 4,
    perks: [{ name: 'Red Knot', key: 'W', text: 'Where Pull Tight brings them together, the knot bursts: everything within 4 m takes 60% of it.' }, { name: 'Running Stitch', key: 'E', text: 'Slip Stitch throws a needle at the two enemies nearest where you stop (60% of Needlework), sewing them.' }],
    ult: { name: 'Whole Cloth', text: 'The Weaver lasts 4 seconds longer, and Unravel runs along every thread: each sewn enemy anywhere is struck too (40%).' },
    chain: { name: 'Snag', text: 'Needlework on a Basted enemy snags: up to three enemies near it that are not sewn are sewn too.' },
    rot: { seq: ['w', 'e', 'q'], name: 'French Knot', text: 'Pull Tight, Slip Stitch, Needlework: every sewn enemy is struck for 120% of Needlework.' },
  },
  dawnwing: {
    dmg: 1.3, drop: [], formTime: 4,
    perks: [{ name: 'Daybreak', key: 'W', text: 'Alight sends the light out past you as you land: a moment later everything within 7 m takes half of it.' }, { name: 'Slipwind', key: 'E', text: 'Swoop through an enemy leaves it Dazzled.' }],
    ult: { name: 'Long Morning', text: 'The Morning lasts 4 seconds longer, and six spears stand round where High Morning falls, each striking for 30% of it.' },
    chain: { name: 'Glare', text: 'Dawn Lance on a Dazzled enemy flares: every other enemy within 4 m takes 35% of it.' },
    rot: { seq: ['w', 'e', 'q'], name: 'Sunrise', text: 'Alight, Swoop, Dawn Lance: a spear of light comes down on every enemy within 8 m (100% of Dawn Lance), and your Lift is full.' },
  },
};
export const M_AFTER = {
  whalesinger: { name: 'Splash', fx: 'ring', color: 0x8ae8ff, cd: 2.5, k: 8, r: 3, delay: 0.25, text: 'a great splash' },
  soulstitcher: { name: 'Stray Needle', fx: 'fang', color: 0xff8aa4, cd: 2.5, k: 8, r: 2.6, delay: 0.2, text: 'a stray needle' },
  dawnwing: { name: 'Sunbeam', fx: 'pillar', color: 0xffd880, cd: 2.5, k: 8, r: 2.6, delay: 0.25, text: 'a sunbeam' },
};

// ------------------------------------------------------------------ chain reactions, follow-ups, pairs, awakenings, the codex
const marked = (spec) => (w, e, pid) => (e.cmT > w.time && e.cmPid === pid && e.cmSpec === spec ? e : null);
const by = (n) => ({
  q: { name: n[0], share: 0.3, leap: { most: 2, reach: 8 }, text: `${n[1]}: up to 2 other enemies within 8 m take 30% of the hit.` },
  w: { name: n[2], share: 0.35, radius: 4.5, spare: true, text: `${n[3]}: every other enemy within 4.5 m takes 35% of the hit.` },
  e: { name: n[4], share: 0.3, radius: 3, spare: true, text: `${n[5]}: every other enemy within 3 m takes 30% of the hit.` },
  c: { name: n[6], share: 0.35, radius: 5, spare: true, slow: [0.4, 2], text: `${n[7]}: every other enemy within 5 m takes 35% of the hit and is slowed by 40% for 2 seconds.` },
  x: { name: n[8], share: 0.4, leap: { most: 3, reach: 7 }, remark: true, text: `${n[9]}: up to 3 other enemies within 7 m take 40% of the hit, and are marked too.` },
  b1: { name: n[10], share: 0.45, radius: 4, spare: true, text: `${n[11]}: every other enemy within 4 m takes 45% of the hit.` },
  b2: { name: n[12], share: 0.45, radius: 4.5, spare: true, stun: 0.3, text: `${n[13]}: every other enemy within 4.5 m takes 45% of the hit and is stunned for 0.3 seconds.` },
  b3: { name: n[14], share: 0.45, radius: 5, spare: true, remark: true, text: `${n[15]}: every other enemy within 5 m takes 45% of the hit, and is marked too.` },
  r: { name: n[16], share: 0.7, radius: 7, spare: true, big: true, remark: true, text: `${n[17]}: every other enemy within 7 m takes 70% of the hit and is marked. The biggest of them.` },
});
export const M_REACTIONS = {
  whalesinger: { primer: 'Drenched', primerSlot: 'z', when: 'a Drenched enemy', mark: { slot: 'z', lasts: 8, show: true }, primed: marked('whalesinger'),
    by: by(['Spray', 'the tail throws the water on', 'Carrying Song', 'the song carries through the water', 'Wash', 'the water comes with you', 'Squall', 'the rain comes in sideways', 'Bow Wave', 'the water parts round it', 'Whirl', 'the pool reaches out', 'Burst', 'the bubble bursts wide', 'Backwash', 'the swell breaks on it', 'High Water', 'everything comes up at once']) },
  soulstitcher: { primer: 'Basted', primerSlot: 'z', when: 'a Basted enemy', mark: { slot: 'z', lasts: 8, show: true }, primed: marked('soulstitcher'),
    by: by(['Loose Thread', 'the needle carries the thread on', 'Gather', 'the cloth bunches round it', 'Trailing End', 'your thread whips round it', 'Fray', 'the string throws off loose ends', 'Tangle', 'the web catches more', 'Over and Under', 'the stitch goes round again', 'Frayed Edge', 'the cut ends lash out', 'Rent', 'the tear runs on', 'Whole Bolt', 'the whole cloth comes with it']) },
  dawnwing: { primer: 'Dazzled', primerSlot: 'z', when: 'a Dazzled enemy', mark: { slot: 'z', lasts: 8, show: true }, primed: marked('dawnwing'),
    by: by(['Glint', 'the light glances on', 'Bright Landing', 'the light bursts from under you', 'Wingtip', 'your wing catches the light', 'Sundog', 'the feathers scatter the light', 'Flash', 'the light goes with you', 'Halo', 'the wheel throws its light', 'Dawn Chorus', 'one lark answers another', 'Heat', 'the ground gives back the light', 'Whole Day', 'the whole day comes at once']) },
};
export const M_ENL_BY = {
  whalesinger: { en1: { name: 'Ripple', share: 0.3, leap: { most: 3, reach: 8 }, remark: true, text: 'the still water ripples: up to 3 other enemies within 8 m take 30% of the hit and are Drenched.' }, en2: { name: 'Landfall', share: 0.6, radius: 6, spare: true, remark: true, text: 'it lands in deep water: every other enemy within 6 m takes 60% of the hit and is Drenched.' } },
  soulstitcher: { en1: { name: 'Silk', share: 0.3, leap: { most: 3, reach: 8 }, remark: true, text: 'the silk drifts on: up to 3 other enemies within 8 m take 30% of the hit and are Basted.' }, en2: { name: 'Drawn Taut', share: 0.6, radius: 6, spare: true, remark: true, text: 'everything near is drawn taut: every other enemy within 6 m takes 60% of the hit and is Basted.' } },
  dawnwing: { en1: { name: 'Feathers', share: 0.3, leap: { most: 3, reach: 8 }, remark: true, text: 'burning feathers drift on: up to 3 other enemies within 8 m take 30% of the hit and are Dazzled.' }, en2: { name: 'White Light', share: 0.6, radius: 6, spare: true, remark: true, text: 'there is nothing but light: every other enemy within 6 m takes 60% of the hit and is Dazzled.' } },
};
const follow = (n) => ({
  z: { after: 'e', name: n[0], more: 0.2, text: `${n[1]} strikes 20% harder.` },
  q: { after: 'z', name: n[2], more: 0.2, text: `${n[3]} strikes 20% harder.` },
  x: { after: 'q', name: n[4], prime: 1, text: `${n[5]} leaves what it strikes marked.` },
  c: { after: 'x', name: n[6], stun: 0.4, text: `${n[7]} stuns what it strikes for 0.4 seconds (a boss keeps its feet).` },
  w: { after: 'c', name: n[8], refund: 2, text: `${n[9]} comes back 2 seconds sooner.` },
  b1: { after: 'w', name: n[10], more: 0.25, text: `${n[11]} strikes 25% harder.` },
  b2: { after: 'b1', name: n[12], more: 0.25, text: `${n[13]} strikes 25% harder.` },
  b3: { after: 'b2', name: n[14], more: 0.3, text: `${n[15]} strikes 30% harder.` },
  r: { after: 'b3', name: n[16], crit: true, text: `${n[17]} always crits.` },
  e: { after: 'r', name: n[18], refund: 3, text: `${n[19]} comes back 3 seconds sooner.` },
});
export const M_FOLLOWS = {
  whalesinger: follow(['Out of the Wake', 'the spout out of a Slipstream', 'Falling Water', 'the tail after the spout', 'Running Start', 'the ride after the tail', 'Fresh Rain', 'the rain after the ride', 'Clear Air', 'the song after the rain', 'Called Down', 'the dive after the song', 'Rising', 'the bubble after the dive', 'With the Tide', 'the swell after the bubble', 'Crest', 'the Breach called on the swell', 'Following Sea', 'the glide after the Breach']),
  soulstitcher: follow(['Threaded', 'the pin out of a Slip Stitch', 'Through the Eye', 'the needle after the pin', 'Strung', 'the web after the needle', 'Tied On', 'the string after the web', 'Slack Taken Up', 'the pull after the string', 'Double Back', 'the stitch after the pull', 'Bite the Thread', 'the cut after the stitch', 'Along the Fold', 'the tear after the cut', 'Full Bolt', 'the Loom called on the tear', 'New Thread', 'the slide after the Loom']),
  dawnwing: follow(['On the Wing', 'the flash out of a Swoop', 'Into the Glare', 'the lance after the flash', 'Stoop', 'the snatch after the lance', 'Folded Close', 'the wing after the snatch', 'Thermal', 'the landing after the wing', 'Wide Turn', 'the wheel after the landing', 'Whole Flight', 'the rise after the wheel', 'Top of the Sky', 'the fall after the rise', 'Break of Day', 'the First Light called as you fall', 'Morning Air', 'the beat after First Light']),
};
export const M_PAIRS = {
  whalesinger: { from: ['z', 'Spout'], to: ['b1', 'Deep Call'], name: 'Maelstrom', mark: 'Drenched Through', colour: 0x7ae0ff, more: 0.4, stun: 0.8, burst: { share: 0.4, radius: 4 }, text: 'Spout drenches what it strikes; Deep Call on one of them holds it for 0.8 seconds, strikes 40% harder and bursts into everything within 4 m.' },
  soulstitcher: { from: ['z', 'Pin'], to: ['b3', 'Seam Ripper'], name: 'Torn Open', mark: 'Pinned Cloth', colour: 0xff7a96, more: 0.5, burst: { share: 0.4, radius: 3.5 }, text: 'Pin holds the cloth; Seam Ripper through a pinned enemy tears 50% harder and rips on into everything within 3.5 m.' },
  dawnwing: { from: ['z', 'Sunflash'], to: ['b1', 'Sunwheel'], name: 'Burning Glass', mark: 'In the Light', colour: 0xffdc80, more: 0.4, leap: { share: 0.4, most: 3, reach: 6 }, text: 'Sunflash catches the light on what it strikes; Sunwheel on one of them strikes 40% harder and leaps on to the three nearest.' },
};
export const M_AWAKEN = {
  whalesinger: {
    q: { name: 'Splashdown', kind: 'after', r: 4, mult: 0.6, delay: 0.35, at: 'aim', text: 'Fluke throws the water up, and it comes down again a moment later (4 m, 60%).' },
    w: { name: 'Drawing Song', kind: 'pull', at: 'you', r: 7, text: 'Whalesong draws in everything within 7 m of you (bosses hold their ground).' },
    e: { name: 'Sea Skin', kind: 'guard', flat: 0.08, secs: 4, text: 'Slipstream wraps you in water: a shield of 8% of your health for 4 seconds.' },
    r: { name: 'The Sea Answers', kind: 'formBurst', r: 8, src: 'q', mult: 1.5, text: 'As the Tide wakes, a wave rolls out round you (8 m, 150% of Fluke).' },
  },
  soulstitcher: {
    q: { name: 'Forked Thread', kind: 'spread', most: 2, reach: 6, share: 0.4, text: 'Needlework forks to 2 more enemies within 6 m (40%).' },
    w: { name: 'Snap', kind: 'after', r: 4.5, mult: 0.6, delay: 0.4, at: 'you', text: 'Pull Tight snaps back to your hand a moment later (4.5 m round you, 60%).' },
    e: { name: 'Lining', kind: 'guard', flat: 0.08, secs: 4, text: 'Slip Stitch lines your coat: a shield of 8% of your health for 4 seconds.' },
    r: { name: 'Warp and Weft', kind: 'formBurst', r: 8, src: 'q', mult: 1.5, text: 'As the Weaver wakes, threads lash out round you (8 m, 150% of Needlework).' },
  },
  dawnwing: {
    q: { name: 'Second Light', kind: 'after', r: 4, mult: 0.6, delay: 0.3, at: 'aim', text: 'Dawn Lance leaves a light that bursts a moment later (4 m, 60%).' },
    w: { name: 'Bright Ground', kind: 'field', r: 4, secs: 3, slow: 0.3, mult: 0.25, at: 'land', text: 'Where Alight comes down the ground stays bright for 3 seconds: enemies on it are slowed 30% and struck (25%).' },
    e: { name: 'Feather Guard', kind: 'guard', flat: 0.08, secs: 4, text: 'Swoop folds a feather round you: a shield of 8% of your health for 4 seconds.' },
    r: { name: 'Sunburst', kind: 'formBurst', r: 8, src: 'q', mult: 1.5, text: 'As the Morning wakes, light bursts round you (8 m, 150% of Dawn Lance).' },
  },
};
export const M_CODEX = {
  whalesinger: [
    pair('q', 'e', 'Splash and Away', 'nova', { r: 4, mult: 0.8, src: 'q', at: 'from' }, 'The tail, then away.', 'Slipstream within a moment of Fluke bursts where you were (4 m, 80% of Fluke).'),
    pair('w', 'q', 'Call and Answer', 'spread', { most: 3, reach: 8, share: 0.4 }, 'Sing, then strike.', 'Fluke right after Whalesong splashes to 3 more enemies within 8 m (40%).'),
    pair('e', 'w', 'Safe Harbour', 'guard', { share: 0.12, secs: 5 }, 'Glide, then sing.', 'Whalesong straight after Slipstream shields you for 12% of your health, for 5 seconds.'),
    pair('z', 'e', 'Through the Spray', 'nova', { r: 4, mult: 1, src: 'z', at: 'land' }, 'The spout, then glide.', 'Slipstream after Spout bursts where you land (4 m, 100% of Spout).'),
  ],
  soulstitcher: [
    pair('q', 'e', 'Dropped Stitch', 'nova', { r: 4, mult: 0.8, src: 'q', at: 'from' }, 'The needle, then slide.', 'Slip Stitch within a moment of Needlework bursts where you were (4 m, 80% of Needlework).'),
    pair('w', 'q', 'Close Work', 'spread', { most: 3, reach: 8, share: 0.4 }, 'Pull, then sew.', 'Needlework right after Pull Tight runs on through 3 more enemies within 8 m (40%).'),
    pair('e', 'w', 'Padded', 'guard', { share: 0.12, secs: 5 }, 'Slide, then pull.', 'Pull Tight straight after Slip Stitch shields you for 12% of your health, for 5 seconds.'),
    pair('z', 'e', 'Pin Cushion', 'nova', { r: 4, mult: 1, src: 'z', at: 'land' }, 'The pin, then slide.', 'Slip Stitch after Pin bursts where you land (4 m, 100% of Pin).'),
  ],
  dawnwing: [
    pair('q', 'e', 'Afterglow', 'nova', { r: 4, mult: 0.8, src: 'q', at: 'from' }, 'The lance, then the wing.', 'Swoop within a moment of Dawn Lance bursts where you were (4 m, 80% of Dawn Lance).'),
    pair('w', 'q', 'From Above', 'spread', { most: 3, reach: 8, share: 0.4 }, 'Come down, then strike.', 'Dawn Lance right after Alight leaps to 3 more enemies within 8 m (40%).'),
    pair('e', 'w', 'Sheltering Wing', 'guard', { share: 0.12, secs: 5 }, 'The wing, then come down.', 'Alight straight after Swoop shields you for 12% of your health, for 5 seconds.'),
    pair('z', 'e', 'Out of the Sun', 'nova', { r: 4, mult: 1, src: 'z', at: 'land' }, 'The flash, then the wing.', 'Swoop after Sunflash bursts where you land (4 m, 100% of Sunflash).'),
  ],
};

// ------------------------------------------------------------------ the rest of the tables, a line each
const EFF = { q: 1, e: 1.5, z: 1.1, x: 2, c: 4.3, w: 3.3, b1: 4.3, b2: 5, b3: 7.2, en1: 5, en2: 7.9, r: 28.6 };
export const M_CYCLE = Object.fromEntries(MENDER_SPECS.map((s) => [s, { eff: EFF, keep: ['q'], r: 'form', formTime: 18, formDmg: 0.35, scale: 1 }]));
export const M_LINES = { links: {
  whalesinger: { cls: 'mender', name: 'Sea Calm', fx: [['hp', [2, 4, 6]], ['dmg', [2, 4, 6]]] },
  soulstitcher: { cls: 'mender', name: 'Fine Thread', fx: [['att', [3, 6, 9]]] },
  dawnwing: { cls: 'mender', name: 'Early Riser', fx: [['haste', [3, 6, 9]], ['guard', [2, 4, 6]]] },
} };
export const M_TITLES = { whalesinger: 'Tidescribe', soulstitcher: 'Threadscribe', dawnwing: 'Dayscribe' };
export const M_QPACE = { mender: 0.56, whalesinger: 0.62, soulstitcher: 0.58, dawnwing: 0.54 };
export const M_QWEIGHT = { mender: 1.16, whalesinger: 1.2, soulstitcher: 1.18, dawnwing: 1.12 };
const same = (v) => Object.fromEntries(MENDER_SPECS.map((s) => [s, Array.isArray(v) ? [...v] : v && typeof v === 'object' ? { ...v } : v]));
export const M_SAME = same;

/** Everything of the class, or nothing: `...on(TABLE)`. */
export const on = (t) => (CONFIG.MENDER ? t : {});
