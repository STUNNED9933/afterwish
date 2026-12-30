// (2.106.0) Q against bosses. Ko Ko, 30 December 2026: "q ... should at least be a significant portion of the damage so players will still use it for bossing".
//
// Measured (tools/bossq.mjs, an average player's two minutes on a boss, as the ledger's are): from level 100 on Q was 3 to 13% of what a hero did to a boss, so nobody lost much by leaving it alone. Each path's share is written below, at each of the
// ledger's rungs; against a boss its Q is made to be `target` of the whole (and never more than `most` times what it was), and the rest of it gives way by as much, so that nobody hits a boss harder or softer over a fight than before (the ledger stays as it is). In the field nothing changes.
// Written by `node tools/bossq.mjs --fit`, never by hand; test/bossq.test.mjs measures again.
import { LEDGER_RUNGS } from './ledger.js';
export const BOSS_Q = { on: true, target: 0.22, most: 6.5 };
// @bossq-table
export const Q_SHARE = {
  berserker: [0.235, 0.193, 0.16, 0.112, 0.119, 0.101],
  bulwark: [0.173, 0.243, 0.277, 0.269, 0.255, 0.199],
  samurai: [0.248, 0.251, 0.227, 0.194, 0.184, 0.152],
  sharpshooter: [0.265, 0.129, 0.155, 0.117, 0.11, 0.088],
  windrunner: [0.136, 0.061, 0.042, 0.035, 0.035, 0.032],
  grovekeeper: [0.207, 0.107, 0.091, 0.081, 0.08, 0.063],
  assassin: [0.178, 0.103, 0.078, 0.085, 0.08, 0.078],
  shadowdancer: [0.099, 0.121, 0.15, 0.133, 0.138, 0.111],
  corsair: [0.425, 0.308, 0.244, 0.337, 0.37, 0.277],
  pyromancer: [0.139, 0.089, 0.099, 0.074, 0.074, 0.063],
  frostbinder: [0.15, 0.084, 0.076, 0.074, 0.066, 0.053],
  leymage: [0.148, 0.126, 0.09, 0.089, 0.079, 0.076],
  whalesinger: [0.41, 0.38, 0.363, 0.407, 0.362, 0.205],
  soulstitcher: [0.242, 0.221, 0.204, 0.22, 0.204, 0.14],
  dawnwing: [0.185, 0.201, 0.174, 0.179, 0.16, 0.108],
};
// @bossq-end
/** A path's Q, of all it does to a boss, before any of this: the line between two rungs. */
export function qShare(spec, level) {
  const T = Q_SHARE[spec], R = LEDGER_RUNGS; if (!T) return BOSS_Q.target; if (!(level > R[0].level)) return T[0];
  for (let i = 1; i < R.length; i++) if (level <= R[i].level) return T[i - 1] + ((T[i] - T[i - 1]) * (level - R[i - 1].level)) / (R[i].level - R[i - 1].level);
  return T[R.length - 1];
}
/** What a blow of `source` deals a boss, of what it would: its Q more, all else a little less. A path whose Q is a quarter already is left alone. */
export function bossQ(spec, level, source) {
  if (!BOSS_Q.on || !spec) return 1; const s = qShare(spec, level), t = Math.min(BOSS_Q.target, s * BOSS_Q.most); if (!(s > 0) || s >= t) return 1;
  return source === 'q' ? t / s : (1 - t) / (1 - s);
}
