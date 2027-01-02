/**
 * (2.126.1) How fast a body really goes over the ground, for its legs. Everyone's legs used to run whenever the body was TRYING to go somewhere, at the speed it
 * would like: held up by a friend, a foe or a wall they ran on the spot, and slowed ones skated. (Ko Ko: "skipper bess is running on the spot, this is a very
 * common issue even outside cutscenes")
 * `v` keeps it from frame to frame. `own`: its speed when nothing is in the way (a slow thing counts as walking sooner).
 * Gives { pace, going }: `going` starts above a small shuffle and ends below a smaller one, so a body jostled in a crowd does not stutter between the two.
 */
export function paceOf(v, x, z, dt, own = 6) {
  const P = v.paceAt || (v.paceAt = { x, z, vx: 0, vz: 0, pace: 0, going: false, fresh: true });
  const dx = x - P.x, dz = z - P.z, far = Math.hypot(dx, dz); P.x = x; P.z = z;
  if (!(dt > 0)) return P;
  if (!P.fresh && far < 2.5) { const k = 1 - Math.exp(-dt * 13); P.vx += (dx / dt - P.vx) * k; P.vz += (dz / dt - P.vz) * k; P.pace = Math.min(30, Math.hypot(P.vx, P.vz)); } // (which way too: pushed to and fro is going nowhere. Further in one frame: it was put somewhere else, not walked there)
  P.fresh = false;
  const on = Math.min(0.6, own * 0.3), off = on * 0.45;
  P.going = P.pace > (P.going ? off : on);
  return P;
}
/** The speed to play the legs at: the body's own while it is near it (no trembling from frame to frame), and what it really makes when it is held back or hurried. */
export const legSpeed = (P, own) => (own && Math.abs(P.pace - own) < own * 0.22 ? own : Math.max(0.3, P.pace));
