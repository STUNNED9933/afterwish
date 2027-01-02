// (2.106.0) Q against bosses. Ko Ko, 30 December 2026: "q ... should at least be a significant portion of the damage so players will still use it for bossing".
//
// Measured (tools/bossq.mjs, an average player's two minutes on a boss, as the ledger's are): from level 100 on Q was 3 to 13% of what a hero did to a boss, so nobody lost much by leaving it alone. Each path's share is written below, at each of the
// ledger's rungs; against a boss its Q is made to be `target` of the whole (and never more than `most` times what it was), and the rest of it gives way by as much, so that nobody hits a boss harder or softer over a fight than before (the ledger stays as it is). (2.125.0: in the field as well.)
// (2.122.0) measured again with the follow-ups worth more; level 30 is as it was (a hero there has two or three keys, and the early fits stand on it).
// Written by `node tools/bossq.mjs --fit`, never by hand; test/bossq.test.mjs measures again.
import { LEDGER_RUNGS } from './ledger.js';
// (2.125.0) Ko Ko, 2 January 2027, after the boats of Brinemark: "overall, i think the q dmg is way too low, which forces players to rely more on their higher cd skill to do real dmg". It was so most of all where he met it: the rule was for bosses only, and a crowd
// tough enough to outlast the big skills (the battles beside the locals, elites, floors) felt Q as it was before it: 1 to 10% of what was done to them from level 60 on (tools/fieldq.mjs). Now it is the same against everybody, and Q is over a third of the whole.
export const BOSS_Q = { on: true, target: 0.35, most: 16 };
// @bossq-table
export const Q_SHARE = {
  berserker: [0.235, 0.143, 0.121, 0.109, 0.095, 0.068],
  bulwark: [0.173, 0.288, 0.265, 0.234, 0.199, 0.164],
  samurai: [0.248, 0.274, 0.191, 0.186, 0.166, 0.125],
  sharpshooter: [0.265, 0.115, 0.121, 0.099, 0.092, 0.073],
  windrunner: [0.214, 0.035, 0.027, 0.024, 0.025, 0.02],
  grovekeeper: [0.207, 0.108, 0.069, 0.072, 0.062, 0.052],
  assassin: [0.178, 0.111, 0.066, 0.063, 0.063, 0.049],
  shadowdancer: [0.099, 0.115, 0.114, 0.08, 0.083, 0.068],
  corsair: [0.425, 0.238, 0.229, 0.219, 0.244, 0.208],
  pyromancer: [0.139, 0.079, 0.076, 0.065, 0.052, 0.042],
  frostbinder: [0.15, 0.091, 0.055, 0.054, 0.05, 0.041],
  leymage: [0.148, 0.112, 0.082, 0.09, 0.076, 0.055],
  whalesinger: [0.41, 0.332, 0.307, 0.326, 0.303, 0.243],
  soulstitcher: [0.242, 0.211, 0.178, 0.176, 0.158, 0.12],
  dawnwing: [0.185, 0.179, 0.154, 0.146, 0.13, 0.111],
};
// @bossq-end
// (2.127.0) ...and Q alone against a crowd. Ko Ko, of the same battle: "q dmg is way too low, which forces players to rely more on their higher cd skill". With nothing but Q eight ordinary enemies took a Berserker two seconds and a Tidecaller ten: a path
// whose Q is slow on a crowd deals ordinary enemies so much more with it, until eight of them take about `PACK_SECS` (tools/packq.mjs --fit writes the table, by the ledger's rungs; test/bossq.test.mjs measures it). The field's ledger, fitted after it, keeps the paths level.
export const PACK_SECS = 3.6, PACK_MOST = 3.2;
// @packq-table
export const PACK_Q = {
  samurai: [1, 1.76, 1, 1, 1, 1],
  assassin: [2.21, 2.21, 1, 1, 1, 1],
  shadowdancer: [1, 1.4, 1, 1, 1, 1],
  corsair: [1, 1.76, 1.4, 1, 1, 1],
  whalesinger: [2.21, 1.57, 1.25, 1, 1, 1],
  soulstitcher: [1.4, 1, 1, 1, 1, 1],
};
// @packq-end
export function packQ(spec, level) { const T = PACK_Q[spec], R = LEDGER_RUNGS; if (!T || !(level >= 30) || !BOSS_Q.on) return 1; if (!(level > R[0].level)) return T[0]; for (let i = 1; i < R.length; i++) if (level <= R[i].level) return T[i - 1] + ((T[i] - T[i - 1]) * (level - R[i - 1].level)) / (R[i].level - R[i - 1].level); return T[R.length - 1]; }
/** A path's Q, of all it does to a boss, before any of this: the line between two rungs. */
export function qShare(spec, level) {
  const T = Q_SHARE[spec], R = LEDGER_RUNGS; if (!T) return BOSS_Q.target; if (!(level > R[0].level)) return T[0];
  for (let i = 1; i < R.length; i++) if (level <= R[i].level) return T[i - 1] + ((T[i] - T[i - 1]) * (level - R[i - 1].level)) / (R[i].level - R[i - 1].level);
  return T[R.length - 1];
}
/** Whose Limit Break gives nothing away to Q while it lasts: with the rest of it a third less, these were worth a hundredth more pressed than left alone (test/pathkit.test.mjs). */
const KEEP = new Set(['sharpshooter', 'windrunner', 'frostbinder']);
/** What a blow of `source` deals a boss, of what it would: its Q more, all else a little less. A path whose Q is a quarter already is left alone. */
export function bossQ(spec, level, source, form = false) { // form: in a Limit Break, where Q is pressed as fast as it comes and is its strongest already: a third of the gain (a Berserker felled Vesper in 25 s)
  if (!BOSS_Q.on || !spec) return 1; const s = qShare(spec, level), t = Math.min(BOSS_Q.target, s * BOSS_Q.most); if (!(s > 0) || s >= t) return 1;
  if (form && KEEP.has(spec)) return source === 'q' ? 1 + (t / s - 1) * (spec === 'windrunner' ? 1 : 2 / 3) : 1;
  return source === 'q' ? (form ? 1 + (t / s - 1) / 3 : t / s) : (1 - t) / (1 - s);
}
