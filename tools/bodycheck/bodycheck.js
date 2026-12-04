// (1.23) The body checker: every hero model played as the game plays it (the real animator in rigged.js, the weapon
// in hand, the sheathing reach, the walk carry, the fidgets), through a fixed day of standing, running, stopping,
// walking with the weapon put away, drawing it, swinging and every skill, looking for what players notice and the
// clip checker (tools/animcheck) cannot see, because it plays the bare clips:
//
//   arm      a hand or forearm sunk into the chest or belly (an arm swinging through the body, a reach across it)
//   weapon   a blade or haft passing through the torso or the legs (pulled through him as he stops, sheathed through his side)
//
// The body: each torso and thigh bone's own skin (the vertices that bone moves most), in that bone's own space, cut
// into slices along it, each slice's outline the convex hull of its vertices. A point is inside when it lies within an
// outline shrunk by `SHRINK` round its centre: a few centimetres under the skin, not grazing it.
// tools/bodycheck/run.py drives it (and draws the worst frame of each finding).
import * as THREE from 'three';
import { RIGGED, WEAPON_MODELS, loadRigged, loadWeapon, instantiate } from '../../src/render/rigged.js';
import { bodyOf, depthIn, nextFrame, clearing } from '../../src/render/bodyvol.js';

const DT = 1 / 30;
let SHRINK = 0.6; // inside the outline shrunk to this share round its centre

// a steady Math.random while a model is checked (the fidgets pick by it): every run the same
let seed = 1;
const realRandom = Math.random;
const seeded = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
const volumesOf = (rig, tpl) => { let root = null; rig.group.traverse((o) => { if (!root && o.isBone) root = o.parent; }); return bodyOf(tpl.scene, rig.group); };
const depth = (vol, p) => depthIn(vol, p);

/** What a hero holds (as upgradeHero gives it). */
async function arm(id, rig, spec) {
  const look = spec.weaponLook;
  let cls = spec.anim || 'warrior';
  if (look) { const k = Object.keys(WEAPON_MODELS).find((n) => n.endsWith(`_${look}`)); if (k) cls = k.slice(0, k.length - look.length - 1); }
  if (spec.noWeapon) return [];
  if (spec.bow) { rig.holdBow(new THREE.MeshStandardMaterial(), new THREE.MeshStandardMaterial()); return []; }
  const made = await loadWeapon(cls, spec.weaponScale || 1, look || null);
  if (!made) return [];
  const w = new THREE.Group();
  w.add(made);
  const flip = (o) => { if (o.children[0]) o.children[0].quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), Math.PI)); };
  if (window.bcFlip && window.bcFlip.main) flip(w); // (trying grips out)
  rig.holdWeapon(w);
  const held = [{ obj: w, name: 'weapon' }];
  if (spec.offhand) {
    const off = w.clone();
    if (!(window.bcFlip && window.bcFlip.main)) flip(off); // (the game turns the off-hand blade, so a pair faces each other)
    if (window.bcFlip && window.bcFlip.off) flip(off);
    rig.holdOffhand(off, spec.offhand);
    held.push({ obj: off, name: 'off-hand weapon' });
  }
  // each blade's span along its +Z (as held: before it is scaled)
  for (const h of held) {
    // its span along the blade, unscaled (as rigged.js measures it)
    const sc = h.obj.scale.x || 1, m = h.obj.matrixWorld.clone();
    h.obj.updateMatrixWorld(true);
    const bb = new THREE.Box3();
    h.obj.traverse((o) => { if (o.isMesh) { o.geometry.computeBoundingBox(); bb.union(o.geometry.boundingBox.clone().applyMatrix4(new THREE.Matrix4().copy(h.obj.matrixWorld).invert().multiply(o.matrixWorld))); } });
    h.z0 = bb.min.z; h.z1 = bb.max.z;
  }
  return held;
}

/** The day each hero is put through: [phase, seconds, state, events at the start]. */
function day(spec) {
  const P = [
    ['idle', 1.5, {}],
    ['run', 2, { moving: true, speed: 6 }],
    ['stop', 1.6, {}],
    ['walk (weapon away)', 3, { moving: true, walk: true, speed: 1.8 }],
    ['walk, stopped', 1.2, { walk: true }],
    ['draw and swing', 2.4, {}, 'attacks'],
    ['run after a swing', 1.2, { moving: true, speed: 6 }],
    ['stop after running', 1.4, {}],
  ];
  for (const m of Object.keys((spec && spec.moves) || {})) if (!/^(lie|rise|sit|slide|land|hop|jump|fall)/.test(m)) P.push([`skill: ${m}`, 1.4, {}, 'move:' + m]);
  P.push(['standing a while (fidgets)', 26, {}]);
  return P;
}

/** Play the day; call look(phase, t, frame) each frame. */
async function play(id, onFrame) {
  const tpl = await loadRigged(id);
  if (!tpl) return null;
  seed = 7;
  Math.random = seeded;
  const rig = instantiate(tpl);
  const held = await arm(id, rig, tpl.spec);
  const scene = new THREE.Scene();
  scene.add(rig.group);
  for (let i = 0; i < 20; i++) rig.update(DT, { moving: false });
  let T = 0;
  for (const [phase, secs, st, ev] of day(tpl.spec)) {
    const n = Math.round(secs / DT);
    for (let i = 0; i < n; i++) {
      const s = { moving: false, dead: false, ...st };
      if (ev === 'attacks' && i % Math.round(0.6 / DT) === 0 && i < n - 10) Object.assign(s, { attackStart: true, attackDur: 0.3, period: 0.6 });
      if (ev && ev.startsWith('move:') && i === 0) Object.assign(s, { move: ev.slice(5), moveDur: 0.4 });
      rig.update(DT, s);
      rig.group.updateMatrixWorld(true);
      T += DT;
      const stop = await onFrame({ rig, held, phase, t: i * DT, T, scene, tpl });
      if (stop) { Math.random = realRandom; return { rig, held, scene, tpl }; }
    }
  }
  Math.random = realRandom;
  return { rig, held, scene, tpl };
}

const HAND = /^(l|r)_hand$/i;
/** Check one hero: its findings (the worst moment of each kind and phase). */
export async function checkHero(id, trace = null) {
  const found = new Map();
  let vols = null, arms = null, H = 1;
  const v = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3();
  const res = await play(id, ({ rig, held, phase, t, T, tpl }) => {
    if (!vols) {
      let root = null;
      rig.group.traverse((o) => { if (!root && o.isSkinnedMesh) root = o.parent; });
      vols = volumesOf(rig, tpl);
      const box = new THREE.Box3().setFromObject(rig.group);
      H = box.max.y - box.min.y;
      arms = [];
      rig.group.traverse((o) => { if (o.isBone && HAND.test(o.name) && o.parent && o.parent.isBone) arms.push({ hand: o, fore: o.parent, side: o.name[0].toUpperCase() }); });
    }
    if (trace && !trace.self) { trace.self = vols.map((vol) => [vol.bone.name, +depth(vol, vol.bone.getWorldPosition(new THREE.Vector3())).toFixed(2)]); trace.arms = arms.length; trace.H = H; trace.min = {}; }
    nextFrame();
    const hit = (kind, what, d, where) => {
      if (trace) { const k2 = `${kind}|${phase}|${what}`; trace.min[k2] = Math.min(trace.min[k2] ?? Infinity, +d.toFixed(2)); }
      const key = `${kind}|${phase}|${what}`;
      const cur = found.get(key);
      if (!cur || d < cur.depth) found.set(key, { model: id, check: kind, phase, what, depth: +d.toFixed(2), at: +t.toFixed(2), T: +T.toFixed(2), where, frames: (cur ? cur.frames : 0) + 1 });
      else cur.frames++;
    };
    // the arms: the hand and the forearm against the torso
    for (const A of arms) {
      A.fore.getWorldPosition(a); A.hand.getWorldPosition(b);
      for (const k of [0.4, 0.7, 1]) {
        v.lerpVectors(a, b, k);
        for (const vol of vols) {
          const d = depth(vol, v); // (the hips and thighs too: a hand swung through the hip is through the body)
          if (d < SHRINK || trace) hit('arm', `${A.side === 'L' ? 'left' : 'right'} ${k === 1 ? 'hand' : 'forearm'} through the ${vol.part === 'leg' ? 'hip or thigh' : 'torso'}`, d, vol.bone.name);
        }
      }
    }
    // the weapons: along the blade against the torso and the legs
    for (const h of held) {
      if (!h.obj.visible) continue;
      h.obj.updateMatrixWorld(true);
      const grip = new THREE.Vector3().setFromMatrixPosition(h.obj.matrixWorld);
      for (let k = 0; k <= 10; k++) {
        v.set(0, 0, h.z0 + ((h.z1 - h.z0) * k) / 10).applyMatrix4(h.obj.matrixWorld);
        if (v.distanceTo(grip) < 0.14) continue; // (in the fist, as rigged.js leaves it)
        for (const vol of vols) {
          const d = depth(vol, v);
          if (d < SHRINK) hit('weapon', `${h.name} through the ${vol.part}`, d, vol.bone.name);
        }
      }
    }
    return false;
  });
  if (trace) for (const k of [...found.keys()]) if (found.get(k).depth >= SHRINK) found.delete(k);
  if (trace) return trace;
  if (!res) return [{ model: id, check: 'load', phase: '', what: 'the model did not load', depth: 0, at: 0, T: 0, frames: 0 }];
  // a moment's graze (a frame or two) is let pass
  return [...found.values()].filter((f) => f.frames >= 3);
}

/** The heroes to check (every hero_ model, or the ids given). */
export const heroes = (only = null) => Object.keys(RIGGED).filter((k) => k.startsWith('hero_') && (!only || only.includes(k)));

/** One frame of a hero's day, drawn from the front and the side (PNG data URLs). */
export async function frame(id, T, views = [0, 90]) {
  const W = 260, Hh = 320;
  const r = frame.r || (frame.r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }));
  r.setSize(W, Hh);
  r.setClearColor(0xdde4ee);
  const out = [];
  await play(id, ({ T: now, scene }) => {
    if (now + 1e-6 < T) return false;
    if (!scene.userData.lit) {
      scene.add(new THREE.HemisphereLight(0xffffff, 0x445566, 2.2));
      const sun = new THREE.DirectionalLight(0xffffff, 1.6); sun.position.set(2, 4, 3); scene.add(sun);
      scene.userData.lit = true;
    }
    const cam = new THREE.PerspectiveCamera(30, W / Hh, 0.05, 50);
    for (const deg of views) {
      const a = (deg * Math.PI) / 180;
      if (deg >= 900) { cam.position.set(0.01, 4.2, 0); cam.up.set(1, 0, 0); } // (900: from above)
      else { cam.position.set(Math.sin(a) * 4.6, 1.1, Math.cos(a) * 4.6); cam.up.set(0, 1, 0); }
      cam.lookAt(0, 0.85, 0);
      r.render(scene, cam);
      out.push(r.domElement.toDataURL('image/png'));
    }
    return true;
  });
  return out;
}

window.bodycheck = { checkHero, heroes, frame, setShrink: (k) => { SHRINK = k; }, setClearing: (on) => { clearing.on = on; } };
