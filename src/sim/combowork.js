// (2.104.0) Every other path's own combinations. Ko Ko, 30 December 2026: "the samurai was really fun, i love the new q3 into enhanced skill mechanic. i think these types of extra skill mechanics are wonderful. can you also add these type
// of extra skill mechanics to other classes?"; and of the one he aimed himself: "should be auto aim to hit the largest number of enemies".
//
// The warriors' are in shieldwork.js and warwork.js. These ride on the same rule (comboOf, comboCast: the lit key, its picture, its name), with two differences:
//   - each path opens them its own way (MOMENTS), out of what it already does, so that no two are played alike;
//   - the skill goes off as it always does, on the thickest of them within reach (nobody aims), and what is new follows it as BEATS: blows on a clock, each looking for its own place.
//
//   Sharpshooter  after the third Q: the dragon has their scent      Windrunner    just after a roll: the wind is still moving
//   Grovekeeper   after pressing a grown thing again                 Assassin      after a Q in the back
//   Shadowdancer  while three shadows stand                          Corsair       after three casks go off together
//   Pyromancer    every so many burns set                            Frostbinder   after her ice shatters
//   Leymage       while five stars circle her                        Whalesinger   beside her whale
//   Soulstitcher  while three are sewn                               Dawnwing      with all her Lift
import { dAtan2, dCos, dSin, dHypot } from './dmath.js';
import { unliftable } from './juggle.js';
import { LIFT } from './menderpaths.js';
const dist = (ax, az, bx, bz) => dHypot(ax - bx, az - bz), r2 = (v) => Math.round(v * 100) / 100;
export const CW = { win: 3, roll: 2.5, wait: 5, casks: 3, chain: 2, heat: 36, sewn: 3, beside: 6 };
/** What each path's lesson says (ui/tutorials.js): its name, how to light the keys, and what to press. */
export const LESSONS = {
  sharpshooter: ['The dragon has their scent', 'Press Q three times, and the other keys light up for three seconds.', 'Q, Q, Q, then a glowing key'], windrunner: ['While the wind moves', 'Roll, and the other keys light up for a moment.', 'E, then a glowing key'], grovekeeper: ['Call back what you grew', 'Press a grown thing again (the wall, say), and the other keys light up for three seconds.', 'W, W again, then a glowing key'],
  assassin: ['In the back', 'Strike a back with Q, and the other keys light up for three seconds. Your third Q always finds it.', 'Q in the back, then a glowing key'], shadowdancer: ['Three shadows on the stage', 'With three shadows standing, the other keys light up. E leaves one each time.', 'three shadows, then a glowing key'], corsair: ['Powder in the air', 'Set off three casks together, and the other keys light up for three seconds. Your third Q lights them.', 'three casks, then a glowing key'],
  pyromancer: ['White hot', 'Set enough burns, and the other keys light up. More enemies, sooner.', 'burn them, then a glowing key'], frostbinder: ['When ice breaks', 'Shatter any ice of yours, and the other keys light up for three seconds.', 'shatter ice, then a glowing key'], leymage: ['Five stars', 'With five stars round you, the other keys light up. It costs no star.', 'five stars, then a glowing key'],
  whalesinger: ['Beside your whale', 'Stand close to your whale, and the other keys light up. E toward it takes you there.', 'go to your whale, then a glowing key'], soulstitcher: ['Three on one thread', 'With three enemies sewn, or a boss, the other keys light up.', 'sew three, then a glowing key'], dawnwing: ['All the way up', 'When your Lift is full, the other keys light up.', 'fill your Lift, then a glowing key'],
};
const LIT = 'your other skills light up: press one and it comes out as something more, on the thickest of them, with nothing to aim.', AGAIN = ' Q is ready again at once.';
/**
 * What opens each path's. `src`: the key it is told on; `on`: what does it (an event that calls cwLight, or `state`: as long as it is so); `win`: seconds; `wait`: seconds after one before the next can light. The words are for its card and its lesson.
 */
export const MOMENTS = {
  sharpshooter: { src: 'q', on: 'q3', win: CW.win, line: 'After your third Q', head: 'After the third Q, press', say: `Your third Q gives your dragon their scent for ${CW.win} seconds, and ${LIT}${AGAIN}` },
  windrunner: { src: 'e', on: 'e', win: CW.roll, line: 'Just after a roll', head: 'Just after you roll, press', say: `For ${CW.roll} seconds after a roll the wind is still moving, and ${LIT} Your next roll comes 2 seconds sooner.` },
  grovekeeper: { src: 'q', on: 'again', win: CW.win, wait: 2, line: 'After you press a grown thing again', head: 'Press a grown thing again, then', say: `Press again what you have growing (the wall, the elder, the pod, the jaw) and the ground stays open for ${CW.win} seconds: ${LIT}${AGAIN}` },
  assassin: { src: 'q', on: 'back', win: CW.win, wait: 4, line: 'After a Q in the back', head: 'Strike a back with Q, then', say: `Strike with Q from behind, or an Exposed or stunned enemy, and for ${CW.win} seconds ${LIT}${AGAIN}` },
  shadowdancer: { src: 'q', state: true, wait: CW.wait, line: 'With three shadows standing', head: 'With three shadows standing, press', say: `While three of your shadows stand, ${LIT}${AGAIN}` },
  corsair: { src: 'q', on: 'casks', win: CW.win, wait: 3, line: 'After three casks go off', head: 'Set off three casks, then', say: `When three of your casks go off together, the powder hangs in the air for ${CW.win} seconds, and ${LIT}${AGAIN}` },
  pyromancer: { src: 'q', on: 'heat', win: 6, wait: 4, line: `After every ${CW.heat} burns you set`, head: 'White hot, press', say: `Every ${CW.heat} burns you set, you are white hot for 6 seconds, and ${LIT}${AGAIN}` },
  frostbinder: { src: 'q', on: 'shatter', win: CW.win, wait: 4, line: 'After your ice shatters', head: 'Shatter your ice, then', say: `When ice of yours shatters (a frozen enemy, the stone, the icicle, the orb), for ${CW.win} seconds ${LIT}${AGAIN}` },
  leymage: { src: 'q', state: true, wait: CW.wait, line: 'With five stars round you', head: 'With five stars round you, press', say: `While five stars or more circle you, ${LIT} It costs no star.${AGAIN}` },
  whalesinger: { src: 'q', state: true, wait: CW.wait, line: 'Beside your whale', head: 'Beside your whale, press', say: `Within ${CW.beside} m of your whale, ${LIT} Slipstream takes you to it.${AGAIN}` },
  soulstitcher: { src: 'q', state: true, wait: CW.wait, line: 'With three enemies sewn', head: 'With three sewn, press', say: `While three enemies are sewn, or a boss, ${LIT}${AGAIN}` },
  dawnwing: { src: 'q', state: true, wait: CW.wait, line: 'With all your Lift', head: 'With all your Lift, press', say: `When your Lift is full, ${LIT} It spends the Lift.${AGAIN}` },
};
/** Each path's share: what its beats are worth, of its Q (tools/bossttk.mjs and tools/floorfit.mjs: no path is to pull ahead by this). */
export const CW_K = { sharpshooter: 2, windrunner: 1.5, grovekeeper: 2, assassin: 1.2, shadowdancer: 1.4, corsair: 1.1, pyromancer: 1.4, frostbinder: 1.8, leymage: 1.7, whalesinger: 1.1, soulstitcher: 1.4, dawnwing: 1.4 };
/**
 * Slot: { of: the skill it must be, name, icon, more: how much harder the skill itself, reach: how far it looks for the thickest of them, r: how wide that is, own: the skill itself still goes where the player points, fx: its picture, beats, text }.
 * A beat: { t: seconds after, shape: 'ring' | 'each' | 'fan' | 'home' | 'lanes' | 'cross' | 'glance', share: of the path's Q (CW_K), me: round the hero, next: the next group, ... } (cwBeat).
 */
export const PATH_COMBOS = {
  sharpshooter: {
    z: { of: 'Flush', name: 'Dragonfall', icon: 'cw_dragonfall', more: 1, reach: 14, r: 4.2, fx: 'cw_dragonfall',
      beats: [{ t: 0.3, shape: 'ring', r: 4.2, share: 0.6, air: 0.8, mark: 1, next: true }, { t: 0.6, shape: 'ring', r: 4.8, share: 0.75, air: 0.9, mark: 1, next: true, heavy: true }],
      text: 'Your dragon does not stop at one. It dives on the thickest of them, then on two more groups, one after another, and throws up whatever it lands on.' },
    c: { of: 'Bank Shot', name: 'No Wall Needed', icon: 'cw_no_wall', more: 0.8, reach: 16, r: 5, fx: 'cw_glance',
      beats: [{ t: 0.15, shape: 'glance', n: 10, hop: 10, gap: 0.07, share: 0.26, per: 0.08 }],
      text: 'One more arrow that needs no wall: it turns off the enemies themselves, ten times, a little harder at each turn.' },
    b2: { of: 'Skyfall', name: 'A Star for Each', icon: 'cw_star_each', more: 1, reach: 16, r: 4, fx: 'cw_starhit',
      beats: [{ t: 0.35, shape: 'each', within: 16, most: 14, gap: 0.045, share: 0.5, stun: 0.5 }],
      text: 'And an arrow comes down on every enemy within 16 m of you, fourteen at most, each in its bullseye.' },
  },
  windrunner: {
    z: { of: 'Updraft', name: 'Eye of the Storm', icon: 'cw_storm_eye', more: 1, reach: 12, r: 6, fx: 'cw_eye',
      beats: [0.25, 0.75, 1.25].map((t, i) => ({ t, shape: 'ring', r: 8, share: 0.24, pull: 3.4, stay: true, air: i === 2 ? 0.9 : 0, heavy: i === 2 })),
      text: 'The column is the middle of something bigger: three times it draws in everything within 8 m, and the last time it throws them all up.' },
    c: { of: 'Homeward Arrow', name: 'The Flock', icon: 'cw_flock', more: 0.8, reach: 13, r: 4, fx: 'cw_flock',
      beats: [{ t: 0.08, shape: 'fan', n: 5, spread: 1.5, len: 14, width: 1.6, share: 0.36 }, { t: 0.7, shape: 'home', share: 0.42, width: 2, heavy: true }],
      text: 'Five more go with it, out in a fan, and every one of them turns and comes home to wherever you are by then.' },
    b2: { of: 'Crosswind', name: 'Three Winds', icon: 'cw_three_winds', more: 0.9, reach: 16, r: 5, fx: 'cw_twister',
      beats: [{ t: 0.1, shape: 'lanes', offs: [-3.6, 3.6], len: 18, width: 3.4, share: 0.45, air: 0.7 }],
      text: 'One twister on each side of it as well: a front of wind 10 m wide, and everything in its way goes up.' },
  },
  grovekeeper: {
    z: { of: 'Briar Wall', name: 'Ring of Thorns', icon: 'cw_thorn_ring', more: 1, reach: 11, r: 6, fx: 'cw_thornring',
      beats: [{ t: 0.25, shape: 'ring', r: 7, share: 0.3, hold: 0.7, stay: true }, { t: 0.9, shape: 'ring', r: 7.5, share: 0.55, pull: 5, stay: true, heavy: true }],
      text: 'It grows all round them too, 7 m out. It holds them where they stand, and then it closes and drags them to the middle.' },
    c: { of: 'Seed Pod', name: 'Seedfall', icon: 'cw_seedfall', more: 1, reach: 12, r: 4.8, fx: 'cw_seedburst',
      beats: [{ t: 0.4, shape: 'ring', r: 4.8, share: 0.7, next: true }, { t: 0.6, shape: 'ring', r: 4.8, share: 0.7, next: true }, { t: 0.8, shape: 'ring', r: 4.8, share: 0.7, next: true, heavy: true }],
      text: 'Three more fall with it, full already, on the three thickest groups, and burst one after another.' },
    b2: { of: 'Snapjaw', name: 'The Old Mouth', icon: 'cw_old_mouth', more: 1, reach: 12, r: 6, fx: 'cw_flytrap',
      beats: [{ t: 0.15, shape: 'ring', r: 6.8, share: 0.3, pull: 4, stay: true }, { t: 0.65, shape: 'ring', r: 5.5, share: 0.3, stay: true }, { t: 1.15, shape: 'ring', r: 5.5, share: 0.4, stay: true, stun: 0.6, heavy: true }],
      text: 'The jaw is one tooth of a bigger one, 6.8 m wide. It drags them in, and it chews three times.' },
  },
  assassin: {
    z: { of: 'Black Needle', name: 'Needle Rain', icon: 'cw_needle_rain', more: 1, reach: 14, r: 4, fx: 'f5_assassin_hit',
      beats: [{ t: 0.3, shape: 'each', within: 14, most: 12, gap: 0.04, share: 0.75 }],
      text: 'And one needle more for every enemy within 14 m of you, twelve at most, straight down.' },
    c: { of: 'Shadow Swap', name: 'Everywhere at Once', icon: 'cw_everywhere', more: 1, reach: 11, r: 5, fx: 'f5_assassin_great',
      beats: [{ t: 0.15, shape: 'glance', n: 8, hop: 9, gap: 0.08, share: 0.3, per: 0.08 }],
      text: 'While the dagger flies you are seen in eight places, one after another, and there is a cut in each.' },
    b2: { of: 'There and Back', name: 'Four Ways Through', icon: 'cw_four_ways', more: 1, reach: 9, r: 5, fx: 'f5_assassin_great',
      beats: [{ t: 0.35, shape: 'cross', n: 4, len: 12, width: 2.4, share: 0.3, stun: 0.6, heavy: true }],
      text: 'Four phantoms more come through the thickest of them at once, each from another side.' },
  },
  shadowdancer: {
    z: { of: 'Twin Fangs', name: 'Six Fangs', icon: 'cw_six_fangs', more: 1, reach: 13, r: 4.5, fx: 'f5_shadowdancer_great',
      beats: [{ t: 0.3, shape: 'cross', n: 3, len: 13, width: 2.2, share: 0.45, heavy: true }],
      text: 'Three more pairs come in from every side, and all of them cross in the middle of the crowd.' },
    c: { of: 'Pirouette', name: 'The Whole Stage', icon: 'cw_whole_stage', more: 1, reach: 8, r: 7, fx: 'f5_shadowdancer_hit',
      beats: [0.3, 0.7, 1.1, 1.5].map((t) => ({ t, shape: 'ring', me: true, r: 7.5, share: 0.36, pull: 1.6 })),
      text: 'Your turn is as wide as the stage: four times everything within 7.5 m of you is cut and drawn in.' },
    b2: { of: 'Moon Arc', name: 'Two Moons', icon: 'cw_two_moons', more: 1, reach: 12, r: 4.5, fx: 'f5_shadowdancer_hit',
      beats: [{ t: 0.45, shape: 'ring', r: 4.8, share: 0.65, next: true }, { t: 0.75, shape: 'ring', r: 5.4, share: 0.8, next: true, heavy: true, stun: 0.5 }],
      text: 'A second moon falls on the next group, and a full one on the one after that.' },
  },
  corsair: {
    z: { of: 'Powder Line', name: 'The Whole Magazine', icon: 'cw_magazine', more: 1, reach: 12, r: 5, fx: 'f5_corsair_hit',
      beats: [{ t: 0.35, shape: 'lanes', offs: [-3.2, 0, 3.2], len: 15, width: 3.2, share: 1.1, air: 0.6, heavy: true }],
      text: 'Three lines of powder instead of one, side by side, and all three go up under them.' },
    c: { of: 'Deck Gun', name: 'Broadside', icon: 'cw_broadside', more: 1, reach: 16, r: 4, fx: 'f5_corsair_great',
      beats: [0.25, 0.5, 0.75].map((t) => ({ t, shape: 'ring', r: 4, share: 0.5, next: true, heavy: true })),
      text: 'Three more guns fire at once with it, each at a group of its own.' },
    b2: { of: 'Chain Shot', name: 'Anchor Chain', icon: 'cw_anchor_chain', more: 1, reach: 13, r: 6, fx: 'f5_corsair_great',
      beats: [{ t: 0.3, shape: 'ring', r: 7, share: 0.4, pull: 4.5, stay: true }, { t: 0.8, shape: 'ring', r: 5, share: 0.9, stay: true, stun: 0.7, heavy: true }],
      text: 'The anchor goes down in the middle of them. Its chain drags in everything within 7 m, and then it lands on them.' },
  },
  pyromancer: {
    z: { of: 'Fire Whirl', name: 'Firestorm', icon: 'cw_firestorm', more: 1, reach: 13, r: 6, fx: 'f5_pyromancer_hit',
      beats: [0.4, 0.9, 1.4].map((t, i) => ({ t, shape: 'ring', r: 7, share: 0.42, pull: 3, stay: true, burn: 1, air: i === 2 ? 0.9 : 0, heavy: i === 2 })),
      text: 'The whole sky turns with it: three times everything within 7 m is dragged in and burnt, and the last time it flies.' },
    c: { of: 'Combustion', name: 'Chain Fire', icon: 'cw_chain_fire', more: 1, reach: 16, r: 5, own: true, fx: 'f5_pyromancer_hit',
      beats: [{ t: 0.2, shape: 'glance', n: 9, hop: 9, gap: 0.09, share: 0.32, per: 0.07 }],
      text: 'And the fire goes on from one to the next, nine times, a little hotter at each.' },
    b2: { of: 'Backdraft', name: 'Every Last Ember', icon: 'cw_all_of_it', more: 1, reach: 14, r: 6, fx: 'f5_pyromancer_great',
      beats: [{ t: 0.9, shape: 'ring', r: 6.5, share: 1.25, stay: true, burn: 2, air: 0.9, heavy: true }],
      text: 'It breathes in twice. The second fire is 6.5 m round and throws everything it does not burn away into the air.' },
  },
  frostbinder: {
    z: { of: 'Flash Freeze', name: 'Whiteout', icon: 'cw_whiteout', more: 1, reach: 8, r: 5, fx: 'f5_frostbinder_hit',
      beats: [{ t: 0.2, shape: 'ring', me: true, r: 10, share: 1, stun: 0.8 }],
      text: 'The cold goes out on every side of you, not only before you: everything within 10 m is struck and held.' },
    c: { of: 'Great Icicle', name: 'Icefall', icon: 'cw_icefall', more: 1, reach: 14, r: 4, fx: 'f5_frostbinder_great',
      beats: [0.35, 0.65, 0.95].map((t) => ({ t, shape: 'ring', r: 4, share: 0.55, next: true, heavy: true })),
      text: 'Three more come down after it, each on a group of its own.' },
    b2: { of: 'Icejaw', name: "Winter's Teeth", icon: 'cw_winters_teeth', more: 1, reach: 13, r: 6, fx: 'f5_frostbinder_great',
      beats: [{ t: 0.25, shape: 'ring', r: 7, share: 0.4, pull: 4.5, stay: true }, { t: 0.75, shape: 'ring', r: 5, share: 0.9, stay: true, stun: 1, heavy: true }],
      text: 'A second jaw round the first, 7 m out: it drags in everything between its teeth, and then it shuts as well.' },
  },
  leymage: {
    z: { of: 'Ley Well', name: 'The Deep Well', icon: 'cw_deep_well', more: 1, reach: 14, r: 7, fx: 'f5_leymage_hit',
      beats: [0.4, 0.9, 1.4].map((t, i) => ({ t, shape: 'ring', r: 8.5, share: 0.4, pull: 4, stay: true, heavy: i === 2 })),
      text: 'It has no bottom: three times more it draws in everything within 8.5 m, and strikes it on the way.' },
    c: { of: 'Upfall', name: 'Sky Underfoot', icon: 'cw_sky_underfoot', more: 1, reach: 14, r: 7, fx: 'f5_leymage_hit',
      beats: [{ t: 0.15, shape: 'ring', r: 8, share: 0.35, stay: true, air: 0.95 }, { t: 1.05, shape: 'ring', r: 8, share: 0.85, stay: true, heavy: true }],
      text: 'The ground lets go of everything within 8 m, and all of it comes down at once.' },
    b2: { of: 'Ley Tether', name: 'Star on a String', icon: 'cw_star_string', more: 1, reach: 13, r: 6, fx: 'f5_leymage_great',
      beats: [{ t: 0.4, shape: 'cross', n: 5, len: 13, width: 2, share: 0.27, heavy: true }],
      text: 'As they are pulled together, five stars go through the middle of them, each from another side.' },
  },
  whalesinger: {
    z: { of: 'Spout', name: 'Seven Spouts', icon: 'cw_seven_spouts', more: 1, reach: 12, r: 4, fx: 'f5_whalesinger_great',
      beats: [{ t: 0.25, shape: 'each', within: 14, most: 7, gap: 0.08, share: 1, air: 0.8 }],
      text: 'And one under each of the seven enemies nearest you, wherever they stand.' },
    c: { of: 'Rainsong', name: 'Stormsong', icon: 'cw_stormsong', more: 1, reach: 10, r: 6, own: true, fx: 'f5_whalesinger_hit',
      beats: [{ t: 0.3, shape: 'ring', me: true, r: 9, share: 0.55 }, { t: 0.9, shape: 'ring', me: true, r: 11, share: 0.7, heavy: true }],
      text: 'The rain brings the storm: two rings of thunder go out from you, 9 m and then 11 m.' },
    b2: { of: 'Bubble', name: 'A Shoal of Bubbles', icon: 'cw_bubble_shoal', more: 1, reach: 14, r: 5, own: true, fx: 'f5_whalesinger_hit',
      beats: [{ t: 0.2, shape: 'glance', n: 9, hop: 10, gap: 0.09, share: 0.32, per: 0.06 }],
      text: 'Nine small ones go with it and burst from one enemy to the next.' },
  },
  soulstitcher: {
    z: { of: 'Pin', name: 'Pincushion', icon: 'cw_pincushion', more: 1, reach: 12, r: 4, fx: 'f5_soulstitcher_hit',
      beats: [{ t: 0.3, shape: 'each', within: 14, most: 10, gap: 0.05, share: 0.75, sew: true }],
      text: 'And a pin for each of the ten enemies nearest you. Every one of them is sewn.' },
    c: { of: 'Red String', name: 'Red Web', icon: 'cw_red_web', more: 1, reach: 13, r: 6, own: true, fx: 'f5_soulstitcher_great',
      beats: [{ t: 0.3, shape: 'cross', n: 5, len: 14, width: 1.8, share: 0.26, heavy: true }],
      text: 'Five red threads are pulled tight across the thickest of them, one over another.' },
    b1: { of: 'Backstitch', name: 'Double Seam', icon: 'cw_double_seam', more: 1, reach: 14, r: 5, own: true, fx: 'f5_soulstitcher_great',
      beats: [{ t: 0.2, shape: 'glance', n: 9, hop: 11, gap: 0.08, share: 0.32, per: 0.06 }],
      text: 'And the needle goes back over all of it by itself, nine stitches, from one enemy to the next.' },
  },
  dawnwing: {
    z: { of: 'Sunflash', name: 'High Noon', icon: 'cw_high_noon', more: 1, reach: 8, r: 5, fx: 'f5_dawnwing_great',
      beats: [{ t: 0.25, shape: 'ring', me: true, r: 9.5, share: 1.1, stun: 0.6, heavy: true }],
      text: 'The light goes out on every side of you: everything within 9.5 m is struck and stands blinded.' },
    c: { of: 'Under My Wing', name: 'Every Feather', icon: 'cw_every_feather', more: 1, reach: 12, r: 5, own: true, fx: 'dw_thrust',
      beats: [{ t: 0.1, shape: 'fan', n: 6, spread: 1.7, len: 13, width: 1.7, share: 0.5 }, { t: 0.7, shape: 'home', share: 0.6, width: 2, heavy: true }],
      text: 'Six feathers of light fly out at the thickest of them in a fan, and come home to you through whoever is left.' },
    b1: { of: 'Sunwheel', name: 'Three Suns', icon: 'cw_three_suns', more: 1, reach: 12, r: 4.4, fx: 'dw_burst',
      beats: [0.3, 0.6, 0.9].map((t) => ({ t, shape: 'ring', r: 4.4, share: 0.55, next: true, heavy: true })),
      text: 'While your spear turns, three small suns come down on the three thickest groups.' },
  },
};
export const comboworkMethods = {
  /** (world.js castAbility) A press while the key is lit: on the thickest of them, as its other self. True: dealt with. */
  comboGo(slot, x, z) { const C = this.comboOf(slot), T = C && C.beats ? this.cwAim(slot, x, z) : null, ax = T ? T.x : x, az = T ? T.z : z; return this.comboCast(slot, () => (C && C.own ? this.castAbility(slot, x, z) : this.castAbility(slot, ax, az)), ax, az); },
  /** Is a second press of this skill still to come (the pod burst, the wall shut, the shots at what the dragon threw up)? Then that is what the key is for. */
  cwAgain(slot) { const p = this.player; return !!((p.sigRe && p.sigRe.slot === slot) || (p.rk && p.rk.slot === slot) || (p.briar && p.briar.slot === slot) || (p.pod && p.pod.slot === slot)); },
  /** (comboOf) is it this path's moment? */
  cwMoment() {
    const p = this.player, M = MOMENTS[p.spec]; if (!M || p.form || p.dead) return false; if (!M.state) return p.cwT > this.time; return !(this.time < (p.cwWait || 0)) && (!!p.cwLit || this.cwState());
  },
  /** (each step) What a state's moment stands at, kept on the hero: online the enemies' threads are not sent, and her own screen lit nothing. */
  cwStep() { const p = this.player, M = MOMENTS[p.spec]; if (!M || !M.state) { if (p.cwLit) p.cwLit = 0; return; } if (this.time < (p.cwLitAt || 0) && this.time > (p.cwLitAt || 0) - 1) return; p.cwLitAt = this.time + 0.1; p.cwLit = !p.form && !p.dead && this.cwState() ? 1 : 0; },
  cwState() {
    const p = this.player; switch (p.spec) {
      case 'shadowdancer': return this.myShadows().length >= 3;
      case 'leymage': return (p.reso || 0) >= 5;
      case 'whalesinger': return !!p.whale && !(p.whale.under > this.time) && dist(p.whale.x, p.whale.z, p.x, p.z) <= CW.beside;
      case 'soulstitcher': { let n = 0; for (const e of this.enemies) if (!e.dead && this.isSewn(e)) n += e.def.boss ? CW.sewn : 1; return n >= CW.sewn; }
      case 'dawnwing': return (p.lift || 0) >= LIFT.most;
      default: return false;
    }
  },
  /** Something happened that opens it (`why`: MOMENTS[spec].on). True always: it can stand in a chain of conditions. */
  cwLight(why) { const p = this.player, M = MOMENTS[p.spec]; if (M && M.on === why && !p.form && !this.recasting && !(this.time < (p.cwWait || 0))) p.cwT = this.time + M.win + Math.min(0.15, (this.cur && this.cur.lag) || 0); return true; },
  /** The key it starts from went off. `n`: which Q of the three. */
  cwOpen(slot, n = 0) { if (slot === 'e') this.cwLight('e'); else if (slot === 'q' && n === 3) this.cwLight('q3'); },
  /** (caskTick) a cask went off: three of them within two seconds open the Corsair's. */
  cwCask() { const p = this.player; if (p.spec !== 'corsair') return; if (!(p.cwCaskT > this.time)) p.cwCaskN = 0; p.cwCaskT = this.time + CW.chain; p.cwCaskN = (p.cwCaskN || 0) + 1; if (p.cwCaskN >= CW.casks) { p.cwCaskN = 0; this.cwLight('casks'); } },
  /** (addBurn) burns were set: every so many of them, and the Pyromancer is white hot. */
  cwHeat(n) { const p = this.player; if (p.spec !== 'pyromancer' || p.form || p.cwT > this.time || this.time < (p.cwWait || 0) || !(n > 0)) return; p.cwHot = (p.cwHot || 0) + n; if (p.cwHot >= CW.heat) { p.cwHot = 0; this.cwLight('heat'); } },
  /** (castAbility) Where it goes: the thickest of them within reach, or where the player points when there is nobody. */
  cwAim(slot, x, z) { const C = this.comboOf(slot), p = this.player; if (!C || !C.beats) return null; return this.thickest(p.x, p.z, C.reach, C.r, x, z); },
  /**
   * The enemy whose neighbourhood of `r` m holds the most of them, within `reach` m of (ox, oz): a boss counts for three, and of two as good the one nearer (tx, tz). `skip`: places taken already (each a group's middle).
   */
  thickest(ox, oz, reach, r, tx, tz, skip = null) {
    const foes = this.enemies.filter((e) => !e.dead && e.state !== 'spawn' && !e.ally && dist(e.x, e.z, ox, oz) - e.radius <= reach + r).slice(0, 70); let best = null;
    for (const c of foes) {
      if (dist(c.x, c.z, ox, oz) - c.radius > reach) continue; let n = 0; for (const e of foes) if (dist(e.x, e.z, c.x, c.z) - e.radius <= r) n += e.def.boss ? 3 : 1;
      if (skip) for (const s of skip) if (dist(s.x, s.z, c.x, c.z) < r * 1.3) n *= 0.25; // (a group struck already is not nobody, but anybody else comes first)
      const g = dist(c.x, c.z, tx, tz); if (!best || n > best.n + 1e-6 || (Math.abs(n - best.n) <= 1e-6 && g < best.g - 0.01)) best = { x: c.x, z: c.z, n, g, id: c.id };
    }
    return best;
  },
  /** (comboCast) it went off: the source is ready again, and the beats are set going. */
  cwAfter(slot, C, x, z, dmg) {
    const p = this.player, pid = this.cur.pid, M = MOMENTS[p.spec]; p.cwT = 0; if (M.wait) p.cwWait = this.time + M.wait; if (p.spec === 'dawnwing' && p.lift && this.liftTake) this.liftTake(slot); dmg = this.abilityDamage('q') * (CW_K[p.spec] || 1); p.combos = (p.combos || 0) + 1;
    if (M.src === 'q') { p.cd.q = Math.min(p.cd.q || 0, 0.1); p.qAt = -9; } else p.cd[M.src] = Math.max(0, (p.cd[M.src] || 0) - 2);
    const at = { x: r2(x), z: r2(z) }, a = dAtan2(z - p.z, x - p.x) || 0, D = { slot, name: C.name, spec: p.spec, key: slot, dmg, at, taken: [at], ox: r2(p.x), oz: r2(p.z), a: r2(a) };
    C.beats.forEach((B, i) => this.delayed.push({ t: B.t, kind: 'cw', pid, i, D }));
  },
  /** (the world's delayed blows) one beat. */
  cwBeat(d) {
    const p = this.player, D = d.D, C = (PATH_COMBOS[D.spec] || {})[D.key], B = C && C.beats[d.i]; if (!B || p.dead) return; const dmg = D.dmg * B.share;
    const say = (k, o) => this.emit('sig', { k, slot: D.slot, sig: 'cw', fx: C.fx, name: C.name, i: d.i, of: C.beats.length, spec: D.spec, ...o });
    const strike = (e, share = 1, cx = null, cz = null) => {
      this.hitEnemy(e, dmg * share, { source: D.slot, heavy: B.heavy, chainEcho: true }); if (e.dead) return; if (B.burn) this.addBurn(e, B.burn); if (B.sew && this.sew) this.sew(e);
      if (B.mark && D.spec === 'sharpshooter' && this.addWyrmmark) this.addWyrmmark(e, B.mark);
      if (unliftable(e)) return;
      if (B.air) this.launch(e, B.air); if (B.stun || B.hold) this.stun(e, B.stun || B.hold);
      if (B.pull && cx != null) { const g = dist(e.x, e.z, cx, cz); if (g > 1.4) { const go = Math.min(B.pull, g - 1.1) * 9; e.kx = ((cx - e.x) / g) * go; e.kz = ((cz - e.z) / g) * go; } }
    };
    if (B.shape === 'ring') {
      let at = B.me ? { x: r2(p.x), z: r2(p.z) } : D.at; if (B.next) { const T = this.thickest(p.x, p.z, C.reach + 2, B.r, D.at.x, D.at.z, D.taken); at = T ? { x: r2(T.x), z: r2(T.z) } : D.at; D.taken.push(at); }
      const L = this.sigRingFoes(at.x, at.z, B.r); for (const e of L) strike(e, 1, at.x, at.z); if (L.length && D.spec === 'windrunner') this.sigGale(L.length); say('ring', { x: at.x, z: at.z, radius: B.r, n: L.length, pull: !!B.pull, me: !!B.me });
    } else if (B.shape === 'each') {
      const L = this.sigRingFoes(p.x, p.z, B.within).sort((u, v) => dist(u.x, u.z, p.x, p.z) - dist(v.x, v.z, p.x, p.z)).slice(0, B.most);
      L.forEach((e, i) => this.delayed.push({ t: i * B.gap, kind: 'cwone', pid: d.pid, i: d.i, D, id: e.id })); say('each', { x: r2(p.x), z: r2(p.z), pts: L.map((e) => [r2(e.x), r2(e.z)]), gap: B.gap });
    } else if (B.shape === 'glance') {
      const live = this.enemies.filter((e) => !e.dead && e.state !== 'spawn' && !e.ally), pts = [[r2(p.x), r2(p.z)]]; let l = this.thickest(p.x, p.z, C.reach, C.r, D.at.x, D.at.z), last = l && this.enemyById(l.id), was = null; const n = {};
      for (let i = 0; i < B.n && last; i++) {
        pts.push([r2(last.x), r2(last.z)]); n[last.id] = (n[last.id] || 0) + 1; this.delayed.push({ t: i * B.gap, kind: 'cwone', pid: d.pid, i: d.i, D, id: last.id, k: 1 + B.per * i }); let b = null, bd = 1e9;
        for (const e of live) { if (e === last || (n[e.id] || 0) > 2) continue; const g = dist(e.x, e.z, last.x, last.z) - e.radius + (n[e.id] || 0) * 6 + (e === was ? 4 : 0); if (dist(e.x, e.z, last.x, last.z) - e.radius <= B.hop && g < bd) { bd = g; b = e; } } was = last; last = b || ((n[last.id] || 0) < 5 ? last : null); // (alone, it comes back to the same one: five at most)
      }
      say('glance', { x: pts[0][0], z: pts[0][1], pts, gap: B.gap });
    } else if (B.shape === 'cross') {
      const L = [], from = D.a + 0.4; for (let i = 0; i < B.n; i++) { const a = from + (i / B.n) * Math.PI, sx = D.at.x - dCos(a) * B.len / 2, sz = D.at.z - dSin(a) * B.len / 2; for (const e of this.sigLaneFoes(sx, sz, a, B.len, B.width)) strike(e); L.push([r2(sx), r2(sz), r2(a)]); } say('cross', { x: D.at.x, z: D.at.z, pts: L, len: B.len, width: B.width });
    } else if (B.shape === 'fan') {
      const ends = []; for (let i = 0; i < B.n; i++) { const a = D.a + (i / (B.n - 1) - 0.5) * B.spread; for (const e of this.sigLaneFoes(D.ox, D.oz, a, B.len, B.width)) strike(e); ends.push([r2(D.ox + dCos(a) * B.len), r2(D.oz + dSin(a) * B.len)]); }
      D.ends = ends; say('fan', { x: D.ox, z: D.oz, pts: ends, secs: 0.5, width: B.width });
    } else if (B.shape === 'home') {
      const hit = {}; for (const [ex, ez] of D.ends || []) { const L = dist(ex, ez, p.x, p.z); if (L < 0.5) continue; for (const e of this.sigLaneFoes(ex, ez, dAtan2(p.z - ez, p.x - ex), L, B.width)) { hit[e.id] = (hit[e.id] || 0) + 1; if (hit[e.id] <= 3) strike(e, hit[e.id] === 1 ? 1 : 0.4); } } // (where they come together, one enemy is struck by three of them at most)
      say('home', { x: r2(p.x), z: r2(p.z), pts: D.ends || [], secs: 0.3, width: B.width });
    } else if (B.shape === 'lanes') {
      const L = []; for (const o of B.offs) { const sx = D.ox - dSin(D.a) * o, sz = D.oz + dCos(D.a) * o; for (const e of this.sigLaneFoes(sx, sz, D.a, B.len, B.width)) strike(e); L.push([r2(sx), r2(sz)]); } say('lanes', { x: D.ox, z: D.oz, dir: D.a, pts: L, len: B.len, width: B.width, secs: 0.7 });
    }
  },
  /** One of many: an arrow on its own enemy. */
  cwOne(d) {
    const e = this.enemyById(d.id), D = d.D, C = (PATH_COMBOS[D.spec] || {})[D.key], B = C && C.beats[d.i]; if (!e || e.dead || !B) return;
    this.hitEnemy(e, D.dmg * B.share * (d.k || 1), { source: D.slot, chainEcho: true, forceCrit: B.shape === 'each' || undefined }); if (e.dead) return; if (B.stun && !unliftable(e)) this.stun(e, B.stun); if (B.air && !unliftable(e)) this.launch(e, B.air); if (B.sew && this.sew) this.sew(e); if (!e.dead && D.spec === 'sharpshooter' && this.addWyrmmark && B.shape === 'glance' && d.k > 1.6) this.addWyrmmark(e, 1);
  },
};
