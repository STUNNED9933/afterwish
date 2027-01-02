// (2.126.1) Finds the stairs in an animation track: keys that only hold the last one, until a jump (see unstep.mjs, and test/stairs.test.mjs). Nothing to install.
export const LONG = 0.2; // (a hold longer than this is taken for a real one, and left again only just before it ends)
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3]; export const turned = (a, b) => 2 * Math.acos(Math.min(1, Math.abs(dot(a, b)))) * 57.2958;
/** The true keys of a track: of each run of (nearly) equal ones that ends in a jump, the first. */
export function trueKeys(T, V, dist, still, jump, mode = 'start', most = LONG) {
  const n = T.length, keep = new Array(n).fill(true); let held = 0;
  for (let i = 0; i < n - 1; ) {
    let j = i; while (j + 1 < n && dist(V[i], V[j + 1]) < still) j++;
    if (j > i && j + 1 < n && dist(V[j], V[j + 1]) > jump && T[j + 1] - T[j] < 0.06) for (let k = mode === 'end' ? i : i + 1, hi = mode === 'end' ? j - 1 : j; k <= hi; k++) if (T[j + 1] - T[i] <= most + 0.01 || T[j + 1] - T[k] < 0.085) { keep[k] = false; held++; }
    i = j + 1;
  }
  keep[0] = keep[n - 1] = true; return { keep, held };
}
