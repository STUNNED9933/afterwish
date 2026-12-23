// (24 Dec) Ko Ko: "perhaps can implement blinking/ breathing and other ways to make them feel alive". What a hero does
// when nothing is asked of them: blinks at uneven times, breathes with the chest and shoulders (quicker for a while after
// a fight or a run), lets the head wander and the weight settle, and on the select screen looks a little towards the
// pointer. Laid over whatever the pose is by a degree or two, and faded out of every move. Drawn only; nothing is made
// anew in a frame. A player who asks their system for less motion gets none of it.
import { Quaternion, Vector2, Vector3 } from 'three';

/** Whether to hold still: follows the system's setting; tests set `still` themselves. */
export const calm = { still: false };
if (typeof matchMedia === 'function') {
  const asked = matchMedia('(prefers-reduced-motion: reduce)');
  calm.still = asked.matches;
  asked.addEventListener?.('change', (e) => { calm.still = e.matches; });
}
export const BLINK = 0.12; // seconds, shut and open again
const UP = new Vector3(0, 1, 0), AHEAD = new Vector3(1, 0, 0), RIGHT = new Vector3(0, 0, 1); // the rest pose: facing +X
const PARTS = ['Waist', 'Spine01', 'Spine02', 'NeckTwist01', 'Head', 'L_Clavicle', 'R_Clavicle'];
const turn = new Quaternion();
const ease = (now, to, dt, s) => now + (to - now) * (1 - Math.exp(-dt / s));

export function makeLife(body) {
  let seed = (Math.imul(body.id + 1, 2654435761) >>> 0) || 1; // each hero their own
  const rnd = () => (seed = Math.imul(seed ^ (seed >>> 15), 2246822519) + 0x9e3779b9 >>> 0) / 4294967296;
  const { bones, boneInverses } = body.skeleton, part = {};
  for (const name of PARTS) {
    const i = bones.findIndex((b) => b.name === name);
    if (i < 0) continue;
    const local = (v) => v.clone().transformDirection(boneInverses[i]); // that direction as the bone has it at rest
    part[name] = { save: [bones[i], new Quaternion()], up: local(UP), ahead: local(AHEAD), right: local(RIGHT) };
  }
  let clock = rnd() * 60, phase = rnd() * 6.283, effort = 0, idle = 0, breath = 1;
  let blinkIn = 0.6 + rnd() * 4, blinkAt = -1, again = false;
  let nextGaze = rnd() * 2, gazeX = 0, gazeY = 0;
  let nextLook = rnd() * 3, toYaw = 0, toPitch = 0, yaw = 0, pitch = 0;
  const bend = (name, axis, angle) => { const p = part[name]; if (p) p.save[0].quaternion.multiply(turn.setFromAxisAngle(p[axis], angle)); };
  return {
    lid: 0, // 0 open as at rest, 1 shut
    gaze: new Vector2(), // where the eyes are turned: to the hero's right and up, -1 to 1
    /** After the pose. busy: a move, a swing or a spin; standing: on show (stances.js moves the head and the weight); look: { yaw, pitch } to look towards, or null; undo: what the next frame puts back. */
    update(dt, { moving, busy, emote, dead, look, standing }, undo) {
      this.lid = 0;
      if (calm.still || dead) { this.gaze.set(0, 0); return; }
      clock += dt;
      // the lids
      if (blinkAt >= 0) {
        blinkAt += dt;
        if (blinkAt >= BLINK) { blinkAt = -1; again = !again && rnd() < 0.16; blinkIn = again ? 0.09 : 3 + rnd() * 3; }
        else this.lid = Math.min(1, 1.35 * Math.sin(Math.PI * blinkAt / BLINK));
      } else if ((blinkIn -= dt) <= 0) blinkAt = 0;
      // the eyes go first, and quickly: a new place every second or two, mostly near the middle
      if ((nextGaze -= dt) <= 0) { nextGaze = 0.7 + rnd() * 2.4; const far = rnd() < 0.3 ? 0.7 : 0.18; gazeX = (rnd() * 2 - 1) * far; gazeY = (rnd() * 2 - 1.1) * far * 0.45; }
      const gx = look ? Math.max(-1, Math.min(1, -look.yaw * 1.7 + gazeX * 0.15)) : busy ? 0 : gazeX, gy = look ? Math.max(-0.7, Math.min(0.7, look.pitch * 2.2 + gazeY * 0.15)) : busy ? 0 : gazeY;
      const quick = 1 - Math.exp(-dt / 0.035);
      this.gaze.x += (gx - this.gaze.x) * quick; this.gaze.y += (gy - this.gaze.y) * quick;
      // breath
      effort = ease(effort, busy ? 1 : moving ? 0.6 : 0, dt, busy || moving ? 1.5 : 6);
      phase += dt * (1.45 + 1.75 * effort);
      idle = ease(idle, busy || moving || emote || standing ? 0 : 1, dt, busy ? 0.06 : 0.35);
      breath = ease(breath, busy ? 0 : moving ? 0.25 : 1, dt, busy ? 0.06 : 0.35);
      const air = (Math.sin(phase) + 0.22 * Math.sin(2 * phase - 0.7)) * breath * (0.8 + 0.5 * effort) * (standing ? 1.7 : 1); // (looked at from close by: a fuller breath)
      // where the head wanders: a new place now and then, reached slowly
      if ((nextLook -= dt) <= 0) { nextLook = 2.5 + rnd() * 4.5; toYaw = (rnd() - 0.5) * 0.22; toPitch = (rnd() - 0.55) * 0.09; }
      yaw = ease(yaw, look ? look.yaw : toYaw, dt, look ? 0.28 : 0.7);
      pitch = ease(pitch, look ? look.pitch : toPitch, dt, look ? 0.28 : 0.7);
      const sway = (Math.sin(clock * 0.41) + 0.5 * Math.sin(clock * 0.67 + 1)) * 0.011 * idle;
      if (breath < 0.01 && idle < 0.01) return;
      for (const name in part) { const { save } = part[name]; save[1].copy(save[0].quaternion); undo.push(save); }
      bend('Waist', 'ahead', sway);
      bend('Spine01', 'right', air * 0.006);
      bend('Spine02', 'right', air * 0.017);
      bend('Spine02', 'ahead', -sway * 1.2);
      bend('L_Clavicle', 'ahead', air * 0.026);
      bend('R_Clavicle', 'ahead', -air * 0.026);
      bend('NeckTwist01', 'right', -air * 0.013 + pitch * 0.35 * idle);
      bend('NeckTwist01', 'up', yaw * 0.35 * idle);
      bend('Head', 'right', -air * 0.007 + pitch * 0.65 * idle);
      bend('Head', 'up', yaw * 0.65 * idle);
      bend('Head', 'ahead', yaw * 0.12 * idle + sway * 0.4);
    },
  };
}
