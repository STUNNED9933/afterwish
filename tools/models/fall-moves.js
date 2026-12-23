// How an enemy goes down. Its one fall was a slow sit: killed, it stood for most of a second, and the ground took it as it began to sag. These are
// over in half a second, and each starts from the blow: thrown on its back, spun round onto its face, pitched forward (struck from behind), or
// simply gone at the knees. Written in turns of the joints from the creature's own idle, so a husk and a crusher both can; the lowest point of
// its real body is set on the ground at every picture (bodypose.js bake: mesh), so none sinks or floats, whatever its shape.
// The throw itself, away from the hero, is the game's (renderer.js corpses).
import { RIGHT, UP, FWD } from './author.js';
import { track } from './fullbody.js';

const k = (t, ...keys) => track(keys, t);
/** Bend the joints: spine and neck (+ back), thighs (+ forward), knees, arms (raise: + forward and up, out: away from the side), each [left, right]. */
function limbs(P, { spine = 0, neck = 0, sideways = 0, twist = 0, thigh = [0, 0], knee = [0, 0], splay = [0, 0], raise = [0, 0], out = [0, 0], elbow = [0, 0] }) {
  const s = () => P.axis('Hip', RIGHT);
  P.rot('Waist', s(), spine * 0.4).rot('Spine01', s(), spine * 0.35).rot('Spine02', s(), spine * 0.25);
  if (twist) P.rot('Waist', P.axis('Waist', UP), twist * 0.5).rot('Spine01', P.axis('Spine01', UP), twist * 0.5);
  if (sideways) P.rot('Waist', P.axis('Waist', FWD), sideways * 0.5).rot('Spine01', P.axis('Spine01', FWD), sideways * 0.5);
  const c = P.axis('Spine02', RIGHT), f = P.axis('Spine02', FWD);
  P.rot('NeckTwist01', c, neck * 0.5).rot('Head', c, neck * 0.5);
  for (const [n, i, z] of [['L', 0, -1], ['R', 1, 1]]) {
    P.rot(`${n}_Thigh`, s(), thigh[i]).rot(`${n}_Thigh`, P.axis('Hip', FWD), z * splay[i]).rot(`${n}_Calf`, s(), -knee[i]);
    P.rot(`${n}_Upperarm`, f, z * out[i]).rot(`${n}_Upperarm`, c, raise[i]).rot(`${n}_Forearm`, c, elbow[i]);
  }
}
/**
 * Laid out on the ground by share w: the back straightened (many of them stand hunched, and would lie propped on their own arms), and each limb
 * brought into the plane of the body, at so many degrees from over its head, round by its own side: [upper arm, forearm], [thigh, shin].
 */
function lay(P, w, { armL, armR, legL, legR }) {
  if (w <= 0) return;
  P.straighten(['Waist', 'Spine01', 'Spine02', 'NeckTwist01', 'Head'], w * 0.85);
  const up = P.axis('Hip', UP), right = P.axis('Hip', RIGHT);
  const to = (bone, child, deg, z) => {
    const a = (deg * Math.PI) / 180, now = P.pos(child).sub(P.pos(bone)).normalize();
    P.aim(bone, child, now.lerp(up.clone().multiplyScalar(Math.cos(a)).addScaledVector(right, z * Math.sin(a)), w));
  };
  for (const [n, z, arm, leg] of [['L', -1, armL, legL], ['R', 1, armR, legR]]) {
    to(`${n}_Upperarm`, `${n}_Forearm`, arm[0], z); to(`${n}_Forearm`, `${n}_Hand`, arm[1], z);
    to(`${n}_Thigh`, `${n}_Calf`, leg[0], z); to(`${n}_Calf`, `${n}_Foot`, leg[1], z);
  }
}
const start = (P) => P.reset(P.clips.has('idle') ? ['idle', 0.1] : null, true);

export const FALLS = {
  // Off its feet onto its back: the chest goes first, the legs fly up after it, it lands, the legs come down.
  knockback_back: {
    duration: 0.8, fps: 24, mesh: true,
    pose(P, t) {
      start(P);
      P.rot('Hip', RIGHT, k(t, [0, 0], [0.08, 20], [0.2, 62], [0.31, 92], [0.4, 84], [0.5, 89], [0.8, 89]));
      P.rot('Hip', UP, k(t, [0, 0], [0.3, 14], [0.8, 18]));
      limbs(P, {
        spine: k(t, [0, 0], [0.07, 26], [0.2, -18], [0.31, -16], [0.42, 5], [0.8, 3]), neck: k(t, [0, 0], [0.06, -22], [0.18, 24], [0.31, -26], [0.42, 14], [0.8, 10]),
        thigh: [k(t, [0, 0], [0.12, 20], [0.3, 74], [0.42, 52], [0.6, 14], [0.8, 12]), k(t, [0, 0], [0.12, 34], [0.3, 56], [0.42, 60], [0.66, 30], [0.8, 28])],
        knee: [k(t, [0, 0], [0.14, 46], [0.3, 38], [0.42, 60], [0.6, 22], [0.8, 20]), k(t, [0, 0], [0.14, 30], [0.3, 62], [0.42, 78], [0.66, 62], [0.8, 60])], splay: [k(t, [0, 0], [0.4, 14], [0.8, 16]), k(t, [0, 0], [0.4, 16], [0.8, 22])],
        raise: [k(t, [0, 0], [0.1, 60], [0.22, 96], [0.36, 142], [0.5, 150], [0.8, 150]), k(t, [0, 0], [0.1, 44], [0.22, 82], [0.36, 58], [0.5, 34], [0.8, 32])],
        out: [k(t, [0, 0], [0.36, 22], [0.8, 26]), k(t, [0, 0], [0.22, 24], [0.42, 66], [0.8, 68])], elbow: [k(t, [0, 0], [0.12, 34], [0.36, 12], [0.8, 14]), k(t, [0, 0], [0.12, 48], [0.4, 16], [0.8, 22])],
      });
      lay(P, k(t, [0.24, 0], [0.5, 0.8], [0.62, 0.86]), { armL: [38, 14], armR: [104, 62], legL: [172, 176], legR: [150, 200] });
    },
  },
  // Turned right round by it, and down on its face the way it was sent.
  knockback_spin: {
    duration: 0.85, fps: 24, mesh: true,
    pose(P, t) {
      start(P);
      P.rot('Hip', UP, k(t, [0, 0], [0.08, 50], [0.24, 158], [0.36, 192], [0.85, 196]));
      P.rot('Hip', P.axis('Hip', RIGHT), k(t, [0, 0], [0.1, 6], [0.22, -30], [0.37, -88], [0.46, -80], [0.56, -87], [0.85, -87]));
      limbs(P, {
        spine: k(t, [0, 0], [0.08, 18], [0.24, 14], [0.37, 16], [0.48, 2], [0.85, 3]), twist: k(t, [0, 0], [0.07, 34], [0.24, 20], [0.4, 0]), neck: k(t, [0, 0], [0.08, 18], [0.3, 20], [0.4, 4], [0.85, 6]),
        thigh: [k(t, [0, 0], [0.14, 26], [0.34, -8], [0.5, 4], [0.85, 4]), k(t, [0, 0], [0.14, -22], [0.34, 18], [0.5, 34], [0.85, 32])],
        knee: [k(t, [0, 0], [0.16, 40], [0.36, 64], [0.56, 14], [0.85, 10]), k(t, [0, 0], [0.16, 58], [0.36, 40], [0.56, 56], [0.85, 52])], splay: [k(t, [0, 0], [0.4, 8]), k(t, [0, 0], [0.4, 22])],
        raise: [k(t, [0, 0], [0.1, 30], [0.3, 84], [0.42, 136], [0.85, 142]), k(t, [0, 0], [0.1, -26], [0.3, 40], [0.42, 16], [0.85, 12])],
        out: [k(t, [0, 0], [0.12, 56], [0.4, 24]), k(t, [0, 0], [0.12, 64], [0.4, 36])], elbow: [k(t, [0, 0], [0.3, 26], [0.5, 30]), k(t, [0, 0], [0.3, 18], [0.5, 10])],
      });
      lay(P, k(t, [0.24, 0], [0.42, 0.85], [0.56, 0.97]), { armL: [34, 350], armR: [128, 96], legL: [174, 178], legR: [140, 204] });
    },
  },
  // Struck from behind: the back arched round the blow, arms left behind, and down on its front.
  knockback_front: {
    duration: 0.8, fps: 24, mesh: true,
    pose(P, t) {
      start(P);
      P.rot('Hip', RIGHT, k(t, [0, 0], [0.09, -14], [0.22, -54], [0.35, -90], [0.44, -82], [0.54, -88], [0.8, -88]));
      P.rot('Hip', P.axis('Hip', UP), k(t, [0, 0], [0.35, -12], [0.8, -16]));
      limbs(P, {
        spine: k(t, [0, 0], [0.08, 32], [0.24, 24], [0.36, 14], [0.5, 2], [0.8, 3]), neck: k(t, [0, 0], [0.08, 28], [0.26, 6], [0.36, 22], [0.5, 4], [0.8, 5]),
        thigh: [k(t, [0, 0], [0.12, -16], [0.35, -4], [0.5, 22], [0.8, 22]), k(t, [0, 0], [0.12, 22], [0.35, -14], [0.5, 2], [0.8, 2])],
        knee: [k(t, [0, 0], [0.18, 40], [0.36, 50], [0.54, 38], [0.8, 36]), k(t, [0, 0], [0.18, 26], [0.36, 74], [0.56, 12], [0.8, 8])], splay: [k(t, [0, 0], [0.4, 18]), k(t, [0, 0], [0.4, 6])],
        raise: [k(t, [0, 0], [0.09, -48], [0.24, 40], [0.36, 118], [0.5, 128]), k(t, [0, 0], [0.09, -56], [0.24, 10], [0.4, 60], [0.5, 66])],
        out: [k(t, [0, 0], [0.1, 40], [0.4, 26]), k(t, [0, 0], [0.1, 44], [0.4, 30])], elbow: [k(t, [0, 0], [0.36, 44], [0.5, 30]), k(t, [0, 0], [0.36, 70], [0.5, 62])],
      });
      lay(P, k(t, [0.22, 0], [0.4, 0.85], [0.54, 0.97]), { armL: [30, 8], armR: [76, 20], legL: [150, 196], legR: [176, 172] });
    },
  },
  // Nothing left in its legs: down on its knees where it stood, and over onto its side.
  knockback_drop: {
    duration: 0.9, fps: 24, mesh: true,
    pose(P, t) {
      start(P);
      P.rot('Hip', FWD, k(t, [0, 0], [0.24, 6], [0.36, 30], [0.52, 84], [0.6, 76], [0.7, 82], [0.9, 82]));
      P.rot('Hip', P.axis('Hip', RIGHT), k(t, [0, 0], [0.1, 6], [0.26, -10], [0.5, -6], [0.9, -6]));
      limbs(P, {
        spine: k(t, [0, 0], [0.1, 10], [0.28, -34], [0.5, -20], [0.9, -22]), sideways: k(t, [0, 0], [0.3, -10], [0.52, 12], [0.62, 0]), neck: k(t, [0, 0], [0.1, 14], [0.28, -34], [0.5, -4], [0.9, -10]),
        thigh: [k(t, [0, 0], [0.26, 34], [0.55, 46], [0.9, 44]), k(t, [0, 0], [0.26, 26], [0.55, 22], [0.9, 20])], knee: [k(t, [0, 0], [0.26, 112], [0.55, 88], [0.9, 80]), k(t, [0, 0], [0.26, 104], [0.55, 58], [0.9, 50])],
        raise: [k(t, [0, 0], [0.28, 16], [0.52, 58], [0.9, 62]), k(t, [0, 0], [0.28, 10], [0.52, 66], [0.9, 74])], out: [k(t, [0, 0], [0.4, 14], [0.9, 8]), k(t, [0, 0], [0.4, 8], [0.9, 6])], elbow: [k(t, [0, 0], [0.5, 34]), k(t, [0, 0], [0.5, 26])],
      });
    },
  },
};

// A boss (2.27): nothing throws it. It rocks back from the last blow, its legs go one after the other, it holds itself up on its knees a moment,
// and then folds over them, head down and arms hanging. It never lies down: with their cloaks, packs and wings half of them would lie on
// those, up in the air. It takes no more room than it stood in, so what it leaves behind lies clear of it.
export const BOSS_FALL = {
  boss_fall: {
    duration: 1.7, fps: 24, mesh: true,
    pose(P, t) {
      start(P);
      P.rot('Hip', FWD, k(t, [0, 0], [0.3, -5], [0.56, 4], [1.0, 3], [1.45, 5], [1.7, 5]));
      P.rot('Hip', P.axis('Hip', RIGHT), k(t, [0, 0], [0.14, 11], [0.42, -4], [0.6, -8], [0.95, -5], [1.35, -22], [1.48, -19], [1.7, -21]));
      limbs(P, {
        spine: k(t, [0, 0], [0.14, 15], [0.5, -16], [0.62, -26], [0.88, -12], [1.35, -46], [1.48, -41], [1.7, -44]), sideways: k(t, [0, 0], [0.32, 9], [0.6, -6], [1.05, -3], [1.4, 6], [1.7, 6]),
        twist: k(t, [0, 0], [0.16, 12], [0.5, -5], [1.0, 0], [1.4, -7], [1.7, -7]), neck: k(t, [0, 0], [0.13, 18], [0.5, -10], [0.64, -30], [0.9, -4], [1.3, -30], [1.42, -44], [1.55, -36], [1.7, -39]),
        thigh: [k(t, [0, 0], [0.18, -4], [0.5, 18], [0.62, 16], [0.95, 14], [1.35, 34], [1.7, 34]), k(t, [0, 0], [0.18, 16], [0.36, 30], [0.62, 12], [0.95, 10], [1.35, 30], [1.7, 30])],
        knee: [k(t, [0, 0], [0.24, 14], [0.44, 66], [0.62, 104], [0.95, 102], [1.35, 118], [1.7, 118]), k(t, [0, 0], [0.2, 26], [0.38, 84], [0.62, 100], [0.95, 98], [1.35, 114], [1.7, 114])],
        raise: [k(t, [0, 0], [0.14, 34], [0.6, 8], [0.95, 14], [1.35, 40], [1.5, 28], [1.7, 32]), k(t, [0, 0], [0.14, 22], [0.6, 14], [0.95, 10], [1.38, 46], [1.52, 32], [1.7, 36])],
        out: [k(t, [0, 0], [0.16, 24], [0.62, 10], [1.7, 7]), k(t, [0, 0], [0.16, 20], [0.62, 8], [1.7, 5])], elbow: [k(t, [0, 0], [0.6, 14], [1.4, 8]), k(t, [0, 0], [0.6, 18], [1.4, 10])],
      });
    },
  },
};
