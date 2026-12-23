// (the heroes' own body movement) Smooth keyed values, used both to pose clips (tools/models/fullbody.js) and to lead a
// staff along with them in the game (rigged.js staffDir), so the two always agree.
/**
 * A value at time t along keys [[t, v], ...], v a number or an array: a smooth curve through the keys that never
 * overshoots them (monotone cubic). It stops only where the motion turns round or holds, so a path with a key in the middle flows
 * through it (author.js curve stops dead at every key, which reads as a string of poses).
 */
export function track(keys, t) {
  const n = keys.length;
  if (n === 1 || t <= keys[0][0]) return keys[0][1];
  if (t >= keys[n - 1][0]) return keys[n - 1][1];
  let i = 0;
  while (i < n - 2 && t > keys[i + 1][0]) i++;
  const val = (k, c) => (Array.isArray(keys[k][1]) ? keys[k][1][c] : keys[k][1]);
  const slope = (k, c) => (val(k + 1, c) - val(k, c)) / Math.max(1e-6, keys[k + 1][0] - keys[k][0]);
  const tan = (k, c) => {
    if (k === 0 || k === n - 1) return 0; // from rest, and to rest
    const a = slope(k - 1, c), b = slope(k, c);
    if (a * b <= 0) return 0;
    const h0 = keys[k][0] - keys[k - 1][0], h1 = keys[k + 1][0] - keys[k][0], w1 = 2 * h1 + h0, w2 = h1 + 2 * h0;
    return (w1 + w2) / (w1 / a + w2 / b);
  };
  const h = keys[i + 1][0] - keys[i][0], s = (t - keys[i][0]) / Math.max(1e-6, h), s2 = s * s, s3 = s2 * s;
  const one = (c) => (2 * s3 - 3 * s2 + 1) * val(i, c) + (s3 - 2 * s2 + s) * h * tan(i, c) + (-2 * s3 + 3 * s2) * val(i + 1, c) + (s3 - s2) * h * tan(i + 1, c);
  return Array.isArray(keys[0][1]) ? keys[0][1].map((_, c) => one(c)) : one(0);
}
