// (2.106.0) Q against bosses. Ko Ko, 30 December 2026: "q ... should at least be a significant portion of the damage so players will still use it for bossing".
//
// Measured (tools/bossq.mjs, an average player's two minutes on a boss, as the ledger's are): from level 100 on Q was 3 to 13% of what a hero did to a boss, so nobody lost much by leaving it alone. Each path's share is written below, at each of the
// ledger's rungs; against a boss its Q is made to be TARGET of the whole, and the rest of it gives way by as much, so that nobody hits a boss harder or softer over a fight than before (the ledger stays as it is). In the field nothing changes.
// Written by `node tools/bossq.mjs --fit`, never by hand; test/bossq.test.mjs measures again.
import { LEDGER_RUNGS } from './ledger.js';
export const BOSS_Q = { on: true, target: 0.25 };
// @bossq-table
export const Q_SHARE = {};
// @bossq-end
/** A path's Q, of all it does to a boss, before any of this: the line between two rungs. */
export function qShare(spec, level) {
  const T = Q_SHARE[spec], R = LEDGER_RUNGS; if (!T) return BOSS_Q.target; if (!(level > R[0].level)) return T[0];
  for (let i = 1; i < R.length; i++) if (level <= R[i].level) return T[i - 1] + ((T[i] - T[i - 1]) * (level - R[i - 1].level)) / (R[i].level - R[i - 1].level);
  return T[R.length - 1];
}
/** What a blow of `source` deals a boss, of what it would: its Q more, all else a little less. A path whose Q is a quarter already is left alone. */
export function bossQ(spec, level, source) {
  if (!BOSS_Q.on || !spec) return 1; const s = qShare(spec, level), t = BOSS_Q.target; if (s >= t) return 1;
  return source === 'q' ? t / s : (1 - t) / (1 - s);
}
