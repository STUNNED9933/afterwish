// (1.19.3) Emotes posed by hand, in code, on top of the hero's calm idle: the arms reach for points around the body
// (two-bone IK), the spine, neck and head bend, the hips can drop (the feet held where they stand, or folded under to
// sit on the floor). Every emote loops until the hero moves (a bow holds its bow). Positions are in metres, measured
// from the hero's own shoulders, hips and head each frame, so every model and size fits.
//
// No finger bones in these rigs: a fist, an open hand or a thumbs-up comes from where the arm puts the hand, not from
// the fingers.
import * as THREE from 'three';

const sm = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
const TAU = Math.PI * 2;

/**
 * kit: { root, byName, reachArm(st, targetW, w, poleW), bendBone(bone, axisW, ang), handL, handR, female }.
 * Returns { pose(id, t, dt) -> fx or null, restore() } (restore before the clips pose the hips again).
 */
export function makeEmotePoser(kit) {
  const { root, byName, reachArm, bendBone, turnBone, handL, handR } = kit;
  const B = {};
  for (const n of ['Hip', 'Pelvis', 'Waist', 'Spine01', 'Spine02', 'NeckTwist01', 'Head', 'L_Clavicle', 'R_Clavicle', 'L_Upperarm', 'R_Upperarm', 'L_Thigh', 'R_Thigh', 'L_Calf', 'R_Calf', 'L_Foot', 'R_Foot']) B[n] = byName(n);
  const ok = B.Hip && B.Head && B.L_Clavicle && B.R_Clavicle && handL && handR;
  const footL = B.L_Foot ? { hand: B.L_Foot, palm: new THREE.Vector3() } : null;
  const footR = B.R_Foot ? { hand: B.R_Foot, palm: new THREE.Vector3() } : null;
  const hipRest = new THREE.Vector3();
  let S0 = 0;
  let hipMoved = false;
  const V = () => new THREE.Vector3();
  const wp = (b) => b.getWorldPosition(V());
  const restore = () => {
    if (hipMoved) { B.Hip.position.copy(hipRest); hipMoved = false; }
  };
  /** The body's frame this frame: right, up, forward (world), the shoulders, chest, head, hips, feet, its scale. */
  const frame = () => {
    root.updateMatrixWorld(true);
    const L = wp(B.L_Clavicle), R = wp(B.R_Clavicle);
    const right = R.clone().sub(L); right.y = 0; right.normalize();
    const up = new THREE.Vector3(0, 1, 0), fwd = up.clone().cross(right).normalize();
    const head = wp(B.Head), hip = wp(B.Hip);
    const fl = footL ? wp(B.L_Foot) : hip.clone(), fr = footR ? wp(B.R_Foot) : hip.clone();
    const ground = Math.min(fl.y, fr.y) - 0.06;
    if (!S0) S0 = Math.max(0.5, (head.y - ground) / 1.6); // (its size, measured standing, once)
    const s = S0;
    const chest = L.clone().add(R).multiplyScalar(0.5).addScaledVector(up, -0.1 * s);
    return { right, up, fwd, L, R, head, hip, chest, fl, fr, ground, s, sw: L.distanceTo(R) };
  };
  /** A point on the body: from `at`, so far right, up and forward (metres, scaled to the model). */
  const pt = (F, at, x, y, z) => at.clone().addScaledVector(F.right, x * F.s).addScaledVector(F.up, y * F.s).addScaledVector(F.fwd, z * F.s);
  const dir = (F, x, y, z) => V().addScaledVector(F.right, x).addScaledVector(F.up, y).addScaledVector(F.fwd, z).normalize();
  const bend = (F, list, env) => {
    for (const [bone, axis, ang] of list) if (B[bone]) bendBone(B[bone], axis === 'pitch' ? F.right : axis === 'roll' ? F.fwd : F.up, ang * env);
  };
  /** Lower the hips by `drop` metres (world), keeping the feet where they were (knees bend forward). */
  const crouch = (F, drop, env, feet = null, poles = null) => {
    if (!B.Hip.parent || env < 0.001) return;
    if (!hipMoved) { hipRest.copy(B.Hip.position); hipMoved = true; }
    const at = wp(B.Hip).addScaledVector(F.up, -drop * env);
    B.Hip.position.copy(B.Hip.parent.worldToLocal(at));
    root.updateMatrixWorld(true);
    const tl = feet ? feet[0] : F.fl, tr = feet ? feet[1] : F.fr;
    const pl = poles ? poles[0] : F.fwd.clone().addScaledVector(F.right, -0.15), pr = poles ? poles[1] : F.fwd.clone().addScaledVector(F.right, 0.15);
    if (footL) reachArm(footL, feet ? F.fl.clone().lerp(tl, env) : tl, 1, pl);
    if (footR) reachArm(footR, feet ? F.fr.clone().lerp(tr, env) : tr, 1, pr);
    root.updateMatrixWorld(true);
  };
  /** Both arms: hand targets (world) and elbow poles (world directions), eased in by env. */
  const arms = (F, tl, tr, pl, pr, env) => {
    root.updateMatrixWorld(true);
    if (tl) reachArm(handL, tl, env, pl);
    if (tr) reachArm(handR, tr, env, pr);
    root.updateMatrixWorld(true);
  };
  /** The hand straight on from the forearm (a stretched hand, a raised fist), not hanging at the wrist. */
  const straight = (st, env) => {
    if (!turnBone || env < 0.001) return;
    root.updateMatrixWorld(true);
    const h = wp(st.hand), f = wp(st.hand.parent);
    const along = h.clone().sub(f), now = st.palm.clone().applyMatrix4(st.hand.matrixWorld).sub(h);
    if (along.lengthSq() < 1e-8 || now.lengthSq() < 1e-8) return;
    turnBone(st.hand, now, along, env);
    root.updateMatrixWorld(true);
  };
  /** Sit on the floor: a woman on her knees (feet out to the sides), a man cross-legged. Returns how low it went. */
  const sitFloor = (F, env, female) => {
    const a = B.L_Thigh && B.L_Calf ? wp(B.L_Thigh).distanceTo(wp(B.L_Calf)) : 0.42 * F.s;
    const b = B.L_Calf && B.L_Foot ? wp(B.L_Calf).distanceTo(wp(B.L_Foot)) : 0.4 * F.s;
    const hipH = F.hip.y - F.ground;
    const g = F.ground + 0.05 * F.s;
    if (female) {
      // kneeling, sat back between her heels: knees forward on the floor, feet out behind and to the sides
      const drop = hipH - (0.24 * F.s + 0.06 * F.s);
      const knee = (side) => pt(F, F.hip, side * 0.11, 0, Math.sqrt(Math.max(0.01, a * a - (0.3 * F.s) ** 2)) / F.s);
      const foot = (side) => { const k = knee(side); k.y = g; return k.addScaledVector(F.fwd, -b * 0.92).addScaledVector(F.right, side * 0.16 * F.s); };
      const kl = knee(-1), kr = knee(1);
      kl.y = kr.y = g;
      crouch(F, drop, env, [foot(-1), foot(1)], [kl.clone().sub(F.hip).normalize(), kr.clone().sub(F.hip).normalize()]);
      return drop * env;
    }
    // cross-legged: hips almost on the floor, knees out to the sides, each foot tucked under the other knee
    const drop = hipH - 0.16 * F.s;
    const fl = pt(F, F.hip, 0.12, 0, 0.26); fl.y = g;
    const fr = pt(F, F.hip, -0.12, 0, 0.3); fr.y = g + 0.04 * F.s;
    crouch(F, drop, env, [fl, fr], [dir(F, -1, 0.35, 0.5), dir(F, 1, 0.35, 0.5)]);
    return drop * env;
  };

  const POSES = {
    // Wave. (1.71.10) Ko Ko: "wave emote is broken": the arm was held straight out to the side and its hand moved 8 cm, so it
    // read as a frozen point. Now: the hand up beside the head, the elbow out at shoulder height, the forearm swinging
    // from the elbow side to side, a lean the other way and a little bounce, as a wave is
    wave(F, t, env) {
      const sw = Math.sin(t * TAU * 1.9);
      bend(F, [['Waist', 'roll', -0.1], ['Spine02', 'roll', -0.08], ['Head', 'roll', -0.12 + 0.04 * sw], ['Spine02', 'yaw', 0.12], ['Head', 'pitch', 0.1]], env);
      const F2 = frame();
      const sh = B.R_Upperarm ? wp(B.R_Upperarm) : F2.R;
      // (1.71.13) the hand kept well out to the side of the head (it crossed over it on a narrow-shouldered model), near enough
      // the shoulder that the elbow bends, the elbow held out and down so the forearm stands up and swings from it
      const hand = sh.clone().addScaledVector(F2.right, (0.27 + 0.1 * sw) * F2.s).addScaledVector(F2.up, (0.3 - 0.03 * sw * sw) * F2.s).addScaledVector(F2.fwd, 0.1 * F2.s);
      arms(F2, null, hand, null, dir(F2, 1, -0.7, 0.05), env);
      straight(handR, env);
      crouch(F2, 0.018 * F2.s * (0.5 + 0.5 * Math.sin(t * TAU * 1.9 * 2)), env);
    },
    // Bow: bent from the waist, head down, held until they move
    bow(F, t, env) {
      const k = sm(t / 0.7) * env;
      bend(F, [['Waist', 'pitch', -0.35], ['Spine01', 'pitch', -0.22], ['Spine02', 'pitch', -0.12], ['Head', 'pitch', -0.25]], k);

    },
    // Yes: reach forward and out from the chest, so the nod reads from the game camera.
    nod(F, t, env) {
      const nod = Math.max(0, Math.sin(t * TAU * 1.7));
      bend(F, [['Head', 'pitch', -0.36 * nod], ['NeckTwist01', 'pitch', -0.1 * nod], ['Spine02', 'pitch', 0.04]], env);
      const F2 = frame();
      const bob = 0.04 * Math.sin(t * TAU * 1.7);
      arms(F2, null, pt(F2, F2.chest, 0.22, 0.10 + bob, 0.40), null, dir(F2, 1, -0.8, 0.1), env);
      straight(handR, env);
    },
    // No: forearms crossed in an X in front of the chest, shaking the head
    no(F, t, env) {
      const sh = Math.sin(t * TAU * 1.6);
      bend(F, [['Head', 'yaw', 0.32 * sh], ['NeckTwist01', 'yaw', 0.1 * sh], ['Spine02', 'pitch', 0.05]], env);
      const F2 = frame();
      arms(F2, pt(F2, F2.chest, 0.1, 0.02, 0.32), pt(F2, F2.chest, -0.1, -0.02, 0.34), dir(F2, -1, -0.7, 0), dir(F2, 1, -0.7, 0), env);
    },
    // Laugh. Him: a belly laugh, thrown back with his hands on his stomach, then doubled over slapping his knee.
    // Her: a hand over her mouth, the other across her waist, her shoulders shaking, turned a little away.
    // (1.71.10) Ko Ko: "laugh emote can be slower to look genuine (too sporadic)": the shoulders shook six times a second;
    // now about two and a half, in bursts that come and go, and his laugh's whole cycle is longer
    laugh(F, t, env, female) {
      const burst = 0.65 + 0.35 * Math.sin(t * TAU * 0.45);
      const shake = (Math.sin(t * TAU * 2.6) * 0.5 + 0.5) * burst;
      if (female) {
        bend(F, [['Spine02', 'yaw', -0.18], ['Head', 'roll', 0.12], ['Head', 'pitch', -0.06 + 0.04 * shake], ['Spine02', 'pitch', 0.02 * shake], ['L_Clavicle', 'roll', -0.05 * shake], ['R_Clavicle', 'roll', 0.05 * shake]], env);
        const F2 = frame();
        arms(F2, pt(F2, F2.hip, 0.08, 0.14, 0.17), pt(F2, F2.head, 0.0, -0.08, 0.13), dir(F2, -1, -0.5, 0), dir(F2, 1, -1, -0.3), env);
        return;
      }
      const c = (t % 4.4) / 4.4, back = c < 0.55 ? sm(c / 0.12) * sm((0.55 - c) / 0.1) : 0, over = c >= 0.55 ? sm((c - 0.55) / 0.12) * sm((1 - c) / 0.12) : 0;
      bend(F, [['Waist', 'pitch', 0.22 * back - 0.4 * over], ['Spine02', 'pitch', 0.12 * back * (0.7 + 0.3 * shake) - 0.2 * over], ['Head', 'pitch', 0.3 * back - 0.1 * over], ['Spine01', 'pitch', 0.04 * shake]], env);
      const F2 = frame();
      const slap = over * Math.max(0, Math.sin(t * TAU * 1.6));
      const belly = (side) => pt(F2, F2.hip, side * 0.1, 0.18, 0.18);
      const thigh = pt(F2, F2.hip, 0.14, -0.22 + 0.08 * slap, 0.2);
      arms(F2, belly(-1), back > 0.01 ? belly(1).lerp(thigh, over) : thigh, dir(F2, -1, -0.3, -0.3), dir(F2, 1, -0.3, -0.3), env);
      crouch(F2, 0.04 * F2.s * over, env);
    },
    // Clap: elbows in at the sides, only the forearms moving, the hands meeting in front of the chest
    clap(F, t, env) {
      const open = 0.5 + 0.5 * Math.cos(t * TAU * 2.3);
      const F2 = F;
      const c = pt(F2, F2.chest, 0, -0.14, 0.3);
      const gap = (0.04 + 0.13 * open * open) * F2.s;
      arms(F2, c.clone().addScaledVector(F2.right, -gap), c.clone().addScaledVector(F2.right, gap), dir(F2, -0.25, -1, -0.35), dir(F2, 0.25, -1, -0.35), env);
      bend(F2, [['Head', 'pitch', 0.05], ['Spine02', 'pitch', 0.03 * open]], env);
    },
    // Dance 2, the disco: one arm points up across the sky, then down across the body, the other on the hip, swapping;
    // the hips sway and the knees bounce with it
    dance2(F, t, env) {
      const beat = t * 2.1, side = Math.floor(beat / 2) % 2 ? 1 : -1, ph = beat % 1, up = Math.floor(beat) % 2 === 0;
      const k = sm(ph / 0.25);
      bend(F, [['Waist', 'roll', 0.12 * side * k], ['Spine02', 'roll', -0.1 * side * k], ['Head', 'roll', 0.08 * side], ['Spine02', 'yaw', 0.15 * side]], env);
      const F2 = frame();
      const point = side > 0 ? F2.R : F2.L;
      const hi = point.clone().addScaledVector(F2.right, side * 0.4 * F2.s).addScaledVector(F2.up, 0.55 * F2.s).addScaledVector(F2.fwd, 0.15 * F2.s);
      const lo = point.clone().addScaledVector(F2.right, -side * 0.35 * F2.s).addScaledVector(F2.up, -0.45 * F2.s).addScaledVector(F2.fwd, 0.25 * F2.s);
      const tgt = up ? lo.clone().lerp(hi, k) : hi.clone().lerp(lo, k);
      const hipPt = pt(F2, F2.hip, -side * 0.2, 0.08, 0.02);
      const pole = (sd) => dir(F2, sd, -0.4, -0.4);
      if (side > 0) arms(F2, hipPt, tgt, pole(-1), pole(1), env);
      else arms(F2, tgt, hipPt, pole(-1), pole(1), env);
      crouch(F2, 0.06 * F2.s * (0.5 + 0.5 * Math.cos(beat * TAU)), env);
    },
    // Dance 3, the groove: both arms up, waving overhead from side to side, the body rolling with them, bouncing
    dance3(F, t, env) {
      const s1 = Math.sin(t * TAU * 1.05), b = 0.5 + 0.5 * Math.cos(t * TAU * 2.1);
      bend(F, [['Waist', 'roll', 0.14 * s1], ['Spine02', 'roll', 0.1 * s1], ['Head', 'roll', -0.1 * s1], ['Head', 'pitch', 0.1]], env);
      const F2 = frame();
      const top = pt(F2, F2.head, 0.3 * s1, 0.28, 0.08);
      arms(F2, top.clone().addScaledVector(F2.right, -0.14 * F2.s), top.clone().addScaledVector(F2.right, 0.14 * F2.s), dir(F2, -1, 0.1, 0.2), dir(F2, 1, 0.1, 0.2), env);
      crouch(F2, 0.07 * F2.s * b, env);
    },
    // Angry. (1.71.10) Ko Ko: "anger needs to be changed to express anger more". It was a lean and one fist held out with a
    // tremor too small to see. Now: hunched and leaning in, shoulders up, chin jutting; both fists up before the chest
    // shaken hard together; a stamp of the feet every second or so; and steam puffing from the head (returned here)
    angry(F, t, env) {
      const shake = Math.sin(t * TAU * 4.2), jolt = Math.max(0, Math.sin(t * TAU * 4.2 + 0.6)) ** 3;
      const st = t % 1.25, stamp = st < 0.14 ? Math.sin((st / 0.14) * Math.PI) : 0;
      bend(F, [['Waist', 'pitch', -0.2 - 0.05 * stamp], ['Spine02', 'pitch', -0.12 - 0.03 * jolt], ['Head', 'pitch', 0.12], ['NeckTwist01', 'pitch', -0.1], ['Head', 'roll', 0.05 * shake], ['L_Clavicle', 'roll', 0.16], ['R_Clavicle', 'roll', -0.16]], env);
      const F2 = frame();
      const fist = (side) => pt(F2, F2.chest, side * 0.15, 0.06 + 0.05 * shake, 0.3 + 0.03 * jolt);
      arms(F2, fist(-1), fist(1), dir(F2, -1, -0.5, -0.4), dir(F2, 1, -0.5, -0.4), env);
      straight(handR, env);
      straight(handL, env);
      crouch(F2, (0.04 + 0.07 * stamp) * F2.s, env);
      const F3 = frame();
      return env > 0.6 ? { steam: [pt(F3, F3.head, -0.1, 0.12, 0), pt(F3, F3.head, 0.1, 0.12, 0)], puff: stamp > 0.5 || jolt > 0.85, up: F3.up, right: F3.right, s: F3.s } : null;
    },
    // Proud: hands on the hips, elbows out, chest up, chin up, a little bounce
    proud(F, t, env) {
      const b = Math.sin(t * TAU * 0.8);
      bend(F, [['Spine01', 'pitch', 0.06], ['Spine02', 'pitch', 0.1 + 0.02 * b], ['Head', 'pitch', 0.2], ['L_Clavicle', 'roll', 0.05], ['R_Clavicle', 'roll', -0.05]], env);
      const F2 = frame();
      arms(F2, pt(F2, F2.hip, -0.19, 0.07, 0.03), pt(F2, F2.hip, 0.19, 0.07, 0.03), dir(F2, -1, 0, -0.35), dir(F2, 1, 0, -0.35), env);
    },
    // Cry: down on the floor (her on her knees, him cross-legged), fists to the eyes, wailing up at the sky, sobbing;
    // the renderer pours two waterfalls of tears from the eyes (returned here)
    sob(F, t, env, female) {
      const sob = Math.max(0, Math.sin(t * TAU * 2.2));
      const k = sm(t / 0.8) * env;
      sitFloor(F, k, female);
      bend(F, [['Spine02', 'pitch', -0.04 + 0.05 * sob], ['Head', 'pitch', 0.28 + 0.06 * sob], ['L_Clavicle', 'roll', -0.08 * sob], ['R_Clavicle', 'roll', 0.08 * sob]], k);
      const F2 = frame();
      const eye = (side) => pt(F2, F2.head, side * 0.045, 0.05, 0.1);
      arms(F2, eye(-1).addScaledVector(F2.fwd, 0.05 * F2.s), eye(1).addScaledVector(F2.fwd, 0.05 * F2.s), dir(F2, -1, -0.8, 0.2), dir(F2, 1, -0.8, 0.2), k);
      const F3 = frame();
      return k > 0.6 ? { tears: [pt(F3, F3.head, -0.06, 0.06, 0.09), pt(F3, F3.head, 0.06, 0.06, 0.09)], right: F3.right, fwd: F3.fwd, s: F3.s, ground: F3.ground } : null;
    },
    // Disappointed. (1.71.10) Ko Ko: "disappointed the head is glitching": the hand was held to the forehead while the head
    // shook under it, so the two passed through each other. Now nothing touches the head: the shoulders slump, the head
    // hangs and shakes slowly, the hands hang loose in front, and a long sigh lifts and drops the chest
    sigh(F, t, env) {
      const sh = Math.sin(t * TAU * 0.4), breath = Math.sin(t * TAU * 0.22);
      bend(F, [['Spine01', 'pitch', -0.04 + 0.03 * breath], ['Spine02', 'pitch', -0.1 + 0.04 * breath], ['Head', 'pitch', -0.2], ['Head', 'yaw', 0.14 * sh], ['L_Clavicle', 'roll', -0.12 + 0.04 * breath], ['R_Clavicle', 'roll', 0.12 - 0.04 * breath]], env); // (1.71.13) the head hung less: from above, more hung and it was lost in the shoulders
      const F2 = frame();
      arms(F2, pt(F2, F2.hip, -0.17, -0.08, 0.2), pt(F2, F2.hip, 0.17, -0.09, 0.19), dir(F2, -0.8, -0.3, -0.5), dir(F2, 0.8, -0.3, -0.5), env); // (clear of the thighs)
    },
  };
  return {
    has: (id) => !!POSES[id],
    restore,
    /** Pose emote `id` at `t` seconds in (env: how far eased in, 0..1). Returns effects to draw, or null. */
    pose(id, t, env, female) {
      const P = POSES[id];
      if (!ok || !P || env < 0.001) return null;
      return P(frame(), t, env, female) || null;
    },
  };
}
