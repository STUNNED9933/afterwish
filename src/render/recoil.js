// A creature taking a blow with its body. It used to slide a hand's width and back, stiff as a board. Now the chest is driven back away
// from whoever struck it, the head and arms lag behind and whip after it, and a heavy blow buckles the knees and rocks the whole body on its feet.
// Drawn only: the rules' position, facing and timing are not touched.
//
// It is a few springs, kicked by each blow and laid over whatever clip is playing, so blows that come fast each show and never queue up. Cheap on
// purpose: forty can be struck in one frame. A creature nobody has struck in the last second costs one comparison; a struck one turns about a
// dozen bones, with no matrix worked out (it reads last frame's).
//
// The hard rule: an attack's wind-up is never bent out of shape. While the creature is telling (winding up, charging, or flashing its cue) no blow
// moves the body, and what was left of the last one is gone in a few hundredths of a second.
import * as THREE from 'three';

const q = new THREE.Quaternion(), ax = new THREE.Vector3();
/** One damped spring: x toward 0, w its quickness (radians a second), z its damping. */
const spring = (s, w, z, dt) => { s.v += (-w * w * s.x - 2 * z * w * s.v) * dt; s.x += s.v * dt; };
const soft = (x, m) => m * Math.tanh(x / m); // never past m, however many blows

/**
 * root: the creature's skeleton; holder: the group that scales and turns it (its origin on the ground); height: metres.
 * struck(dx, dz, weight): a blow, pushing along (dx, dz) in the world; weight 1 an ordinary one, 2 a heavy or a critical one.
 * before(): undo last frame's turns (before the clips pose the bones again). after(dt, telling, boss): lay this frame's over them.
 */
export function makeRecoil(root, holder, height = 1.9, { save = null, rock = true, strength = 1 } = {}) { // (save: a hero's rig keeps the bones it bends itself; rock: false, its feet are where the game has them)
  let B = null; // the bones, found when it is first struck
  const chest = { x: 0, v: 0 }, head = { x: 0, v: 0 }, arms = { x: 0, v: 0 }, twist = { x: 0, v: 0 }, body = { x: 0, v: 0 }, knees = { x: 0, v: 0 };
  const all = [chest, head, arms, twist, body, knees], restB = [], restQ = [], hipAt = new THREE.Vector3(), base = holder.quaternion.clone();
  let turned = 0; // how many bones this frame has turned (restB, restQ: which, and how they were; kept, so no garbage in a fight)
  let jolt = 0, live = false, dx = 0, dz = -1, side = 1, hipMoved = false, tilted = false;
  const mass = Math.min(1.15, Math.pow(1.9 / Math.max(0.8, height), 0.55)); // a golem gives less than an imp
  const find = () => {
    const by = {}, spine = [], heads = [];
    root.traverse((o) => { if (!o.isBone) return; by[o.name] = o; if (/Spine_\d/.test(o.name)) spine.push(o); else if (/Head_\d/.test(o.name)) heads.push(o); });
    B = by.Spine02 && by.Waist
      ? { chest: [[by.Waist, 0.3], [by.Spine01, 0.4], [by.Spine02, 0.3]], head: [[by.NeckTwist01, 0.5], [by.Head, 0.5]], arms: [by.L_Upperarm, by.R_Upperarm], fore: [by.L_Forearm, by.R_Forearm], hip: by.Hip, legs: ['L', 'R'].map((s) => [by[`${s}_Thigh`], by[`${s}_Calf`], by[`${s}_Foot`]]) }
      : { chest: spine.slice(0, 4).map((b) => [b, 0.6 / Math.min(4, spine.length)]), head: heads.slice(0, 2).map((b) => [b, 0.5]), arms: [], fore: [], legs: [], beast: true };
    B.chest = B.chest.filter(([b]) => b); B.head = B.head.filter(([b]) => b); B.arms = B.arms.filter(Boolean); B.fore = B.fore.filter(Boolean); B.legs = B.legs.filter((l) => l.every(Boolean));
  };
  /** Turn a bone about an axis of the world, by where its parent stood last frame. */
  const turn = (bone, x, y, z, ang) => {
    if (Math.abs(ang) < 1e-4 || !bone.parent) return;
    const e = bone.parent.matrixWorld.elements;
    ax.set(e[0] * x + e[1] * y + e[2] * z, e[4] * x + e[5] * y + e[6] * z, e[8] * x + e[9] * y + e[10] * z).normalize();
    if (save) save(bone); else { restB[turned] = bone; (restQ[turned] || (restQ[turned] = new THREE.Quaternion())).copy(bone.quaternion); turned++; }
    bone.quaternion.premultiply(q.setFromAxisAngle(ax, ang));
  };
  return {
    struck(x, z, weight = 1, boss = false) {
      if (!B) find();
      const d = Math.hypot(x, z) || 1, heavy = Math.max(0, Math.min(1, weight - 1)), k = (boss ? 0.32 : 1) * mass * strength;
      if (live && Math.abs(chest.x) > 0.08) { dx = dx * 0.4 + (x / d) * 0.6; dz = dz * 0.4 + (z / d) * 0.6; const n = Math.hypot(dx, dz) || 1; dx /= n; dz /= n; } else { dx = x / d; dz = z / d; }
      side = -side; // struck again, it is turned the other way
      // bent at once, a little: the picture may be held on this very moment, and it must show a body that has been hit
      jolt = Math.max(jolt, (0.1 + 0.12 * heavy) * k); // (laid on in after(), and never while it is telling)
      chest.v += (13.5 + 8 * heavy) * k;
      arms.v += (11 + 8 * heavy) * k;
      twist.v += side * (10 + 6 * heavy) * k;
      head.v -= (5 + 3 * heavy) * k; // left behind for an instant, then thrown after
      if (heavy && !boss) { body.v += 5.2 * heavy * k; knees.v += 9 * heavy * k; }
      live = true;
    },
    /** His own weight behind a blow that landed: the chest goes on along (dx, dz), the head after it. No arms, no rocking: they are striking. */
    drive(x, z, k) {
      if (!B) find();
      if (live && Math.abs(chest.x) > 0.12) return; // (being struck himself: that shows)
      const d = Math.hypot(x, z) || 1; dx = x / d; dz = z / d;
      chest.v += 5.5 * k * strength; knees.v += 4 * k * strength; live = true;
    },
    /** Enough: whatever it was still doing, stopped, and the body stood straight (something else has it now: tumble.js). */
    still() { live = false; jolt = 0; for (const s of all) s.x = s.v = 0; if (tilted) { holder.quaternion.copy(base); tilted = false; } },
    before() {
      if (!turned && !hipMoved) return;
      while (turned > 0) { turned--; restB[turned].quaternion.copy(restQ[turned]); }
      if (hipMoved) { B.hip.position.copy(hipAt); hipMoved = false; }
    },
    after(dt, telling = false, boss = false) {
      if (!live) return;
      if (jolt) { if (!telling) { chest.x += jolt; arms.x += jolt * 0.7; head.x -= jolt * 0.4; } jolt = 0; }
      if (telling) { const g = Math.exp(-dt * 38); for (const s of all) { s.x *= g; s.v = 0; } }
      for (let left = Math.min(dt, 0.1); left > 1e-5; left -= 1 / 90) {
        const h = Math.min(left, 1 / 90);
        spring(chest, 13, 0.55, h); spring(twist, 12.5, 0.5, h); spring(body, 7.5, 0.7, h); spring(knees, 9, 0.75, h);
        head.v += (chest.x - head.x) * 420 * h; spring(head, 9, 1.5, h);
        spring(arms, 11, 0.42, h);
      }
      let e = 0; for (const s of all) e = Math.max(e, Math.abs(s.x), Math.abs(s.v) * 0.05);
      if (e < 0.004) { live = false; for (const s of all) s.x = s.v = 0; if (tilted) { holder.quaternion.copy(base); tilted = false; } return; }
      // driven back along (dx, dz): a turn about the level line across it
      const ux = dz, uz = -dx, c = soft(chest.x, boss ? 0.14 : 0.8), t = soft(twist.x, boss ? 0.08 : 0.6), hd = soft(head.x * 1.3, boss ? 0.16 : 0.7), a = soft(arms.x, boss ? 0.1 : 0.8);
      for (const [b, w] of B.chest) { turn(b, ux, 0, uz, c * w); turn(b, 0, 1, 0, t * w); }
      for (const [b, w] of B.head) turn(b, ux, 0, uz, (hd - c * 0.35) * w);
      for (const b of B.arms) turn(b, ux, 0, uz, -a * 0.95); // flung forward as the chest goes from under them
      for (const b of B.fore) turn(b, ux, 0, uz, -a * 0.35);
      const kn = Math.max(0, soft(knees.x, 0.6));
      if (kn > 0.01 && B.legs.length === 2 && B.hip && B.hip.parent) {
        // the knees give: hips down by as much as the bent legs are shorter, the feet where they were
        const f = holder.matrixWorld.elements, n = Math.hypot(f[8], f[10]) || 1, sx = f[8] / n, sz = f[10] / n; // its own right (the model's +Z)
        const L = B.legLen || (B.legLen = B.legs[0][1].position.length() + B.legs[0][2].position.length());
        for (const [th, ca, fo] of B.legs) { turn(th, sx, 0, sz, kn); turn(ca, sx, 0, sz, -2 * kn); turn(fo, sx, 0, sz, kn); }
        hipAt.copy(B.hip.position); hipMoved = true;
        const p = B.hip.parent.matrixWorld.elements, s2 = p[4] * p[4] + p[5] * p[5] + p[6] * p[6] || 1, up = L * (1 - Math.cos(kn)) * Math.sqrt(s2);
        const s0 = p[0] * p[0] + p[1] * p[1] + p[2] * p[2] || 1, s8 = p[8] * p[8] + p[9] * p[9] + p[10] * p[10] || 1;
        B.hip.position.x -= (p[1] / s0) * up; B.hip.position.y -= (p[5] / s2) * up; B.hip.position.z -= (p[9] / s8) * up;
      }
      const lean = boss || !rock ? 0 : soft(body.x + (B.beast ? chest.x * 0.45 : 0), 0.34);
      if (Math.abs(lean) > 0.002 && holder.parent) {
        // the whole of it rocked on its heels (about the ground under it)
        const p = holder.parent.matrixWorld.elements, s = Math.hypot(p[0], p[1], p[2]) || 1;
        ax.set((p[0] * ux + p[2] * uz) / s, (p[4] * ux + p[6] * uz) / s, (p[8] * ux + p[10] * uz) / s).normalize();
        holder.quaternion.copy(base).premultiply(q.setFromAxisAngle(ax, lean)); tilted = true;
      } else if (tilted) { holder.quaternion.copy(base); tilted = false; }
    },
    get live() { return live; },
  };
}
