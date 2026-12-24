// (2.39.0) The bosses' bodies in their dances (sim/dance.js). Every boss stands on the same bones as the heroes, and until now each attacked with three or
// four clips. They borrow the heroes' (render/lend.js turns a clip from one body's rest to another's): real sword work, a leap that lands, a spell called down.
import { loadRigged } from './rigged.js';
import { lendClips } from './lend.js';

/**
 * What a dance calls a move, and the clip it is: donor, name, and three moments of it in seconds: where the wind-up begins, where it is fully drawn, where
 * it strikes, and where the follow-through ends. The stroke is timed to land with the blow; what is left of the wait is spent drawing.
 */
export const BOSS_CLIPS = {
  cutA: ['hero_warrior', 'ual2_Sword_Regular_B', 0.02, 0.19, 0.27, 0.53],
  cutB: ['hero_warrior', 'ual2_Sword_Regular_A', 0.02, 0.18, 0.28, 0.43],
  heavy: ['hero_warrior', 'ual2_Sword_Regular_C', 0.3, 0.72, 0.82, 1.25],
  overhead: ['hero_warrior', 'ual_Cleave', 0.35, 1.08, 1.18, 1.45],
  crash: ['hero_warrior', 'ual_Smash', 1.75, 2.46, 2.6, 3.98],
  plant: ['hero_warrior', 'ual_Smash', 1.9, 2.42, 2.62, 3.2],
  thrust: ['hero_warrior', 'ual_Lunge', 0.02, 0.28, 0.42, 1.42],
  spin: ['hero_warrior', 'ual_Spin', 0, 0.06, 0.3, 0.6],
  flickA: ['hero_rogue', 'rog_cutA', 0, 0.09, 0.15, 0.62],
  flickB: ['hero_rogue', 'rog_cutB', 0, 0.09, 0.15, 0.62],
  scissor: ['hero_rogue', 'rog_scissor', 0, 0.4, 0.52, 1.04],
  whirl: ['hero_rogue', 'rog_whirl', 0, 0.4, 0.5, 1.14],
  raise: ['hero_mage', 'mag_call', 0, 0.4, 0.5, 1.19],
  cast: ['hero_mage', 'mag_lance', 0, 0.4, 0.5, 1.19],
  sweepcast: ['hero_mage', 'mag_sweep', 0, 0.4, 0.52, 1.19],
  bolt: ['hero_mage', 'mag_sparkA', 0, 0.4, 0.48, 1.1],
};
/** A beast's one blow. */
export const BITE = ['', 'attack_bite', 0, 0.3, 0.45, 0.9];
const DONORS = [...new Set(Object.values(BOSS_CLIPS).map((c) => c[0]))];
const lent = new Map();
/** Lend a boss's model the clips its dances use; a promise of true once they are its own. */
export function lendBoss(tpl) {
  if (!tpl || !tpl.scene.getObjectByName('Hip') || !tpl.scene.getObjectByName('L_Upperarm')) return Promise.resolve(false);
  if (!lent.has(tpl)) lent.set(tpl, Promise.all(DONORS.map((id) => loadRigged(id))).then((D) => {
    D.forEach((donor, i) => { if (!donor) return; const names = [...new Set(Object.values(BOSS_CLIPS).filter((c) => c[0] === DONORS[i]).map((c) => c[1]))]; try { lendClips(donor, tpl, names); } catch (err) { console.warn('a boss could not borrow clips', err && err.message); } });
    return true;
  }));
  return lent.get(tpl);
}
/** Where in its clip a move is, `t` seconds after it was called, landing at `lands`; null once it is over. */
export function clipTime(name, t, lands) {
  const C = typeof name === 'string' ? BOSS_CLIPS[name] : name;
  if (!C) return null;
  const [, , from, drawn, hit, end] = C, stroke = Math.min(0.13, lands * 0.4), draw = Math.max(0.01, lands - stroke);
  if (t < draw) { const k = t / draw; return from + (drawn - from) * (1 - (1 - k) * (1 - k)); } // drawn quickly, then held: the hold is the tell
  if (t < lands) return drawn + (hit - drawn) * ((t - draw) / stroke);
  const at = hit + (t - lands);
  return at >= end ? null : at;
}
