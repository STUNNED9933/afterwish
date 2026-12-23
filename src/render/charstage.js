// Character select, creation and wardrobe reuse one transparent stage.
// Draw the selected hero with the same rig, dyes and equipment as in the world.
import * as THREE from 'three';
import { buildHero } from './models.js';
import { dressHero } from './appearance.js';
import { pieceLook } from '../sim/appearance.js';
import { upgradeHero, heroLook } from './rigged.js';

// (2.4) Ko Ko: "can you fix all the hero poses in the character select screen? Each class should have a different pose".
// Each class stands its own way, chosen or not (the chosen one has the light): the Warrior with the blade ready, the
// Mage with a spell in hand, the Rogue with arms folded and the blades at the back, the Archer bow in hand. A stance
// held with the weapon in hand (armed) never puts it away, so nothing is drawn through the body here; one without
// (the Rogue's) has it in its sheaths from the start. A model without the clip stands its own idle, armed.
export const STANCES = {
  warrior: { clip: 'idl_Sword_Idle', armed: true },
  archer: { clip: 'idl_Idle_Loop', armed: false }, // (15 Dec) Ko Ko: "its hard to ignore this weird pose the archer does frequently": her own idle crossed her legs, the bow hanging; a calm stance now, the bow on her back
  rogue: { clip: 'idl_Idle_FoldArms_Loop', armed: false },
  mage: { clip: 'idl_Spell_Simple_Idle_Loop', armed: true },
};
const TURN = -0.32; // a little towards the middle of the stage, as a 3/4 view

export function createCharStage() {
  const canvas = document.createElement('canvas');
  canvas.className = 'ch-canvas';
  canvas.setAttribute('aria-hidden', 'true');
  let r = null, scene = null, cam = null, raf = 0, last = 0, on = false, slow = 1, test = null; // test: an emote for the chosen one (tests: to watch a weapon put away) // slow: for looking at a motion closely (tests)
  const figs = new Map(); // key -> { model, cls, look, wl, sel, poseT }
  let order = [];

  function init() {
    if (r) return true;
    try {
      r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'low-power' });
    } catch (err) {
      r = null;
      return false; // Keep the painted portrait when WebGL is unavailable.
    }
    r.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    r.toneMapping = THREE.ACESFilmicToneMapping;
    r.toneMappingExposure = 1.05;
    r.setClearColor(0x000000, 0);
    scene = new THREE.Scene();
    scene.add(new THREE.HemisphereLight(0xfff0dc, 0x2a2018, 0.75)); // (warm, as the lanterns)
    const key = new THREE.DirectionalLight(0xffdcae, 2.0); // the lanterns' warm light, from the upper left
    key.position.set(-0.6, 1, 0.9);
    scene.add(key);
    const fill = new THREE.DirectionalLight(0xffeadf, 1.04);
    fill.position.set(.35, -.21, 1);
    scene.add(fill);
    const rim = new THREE.DirectionalLight(0x9fc4ff, 1.05); // the cold night behind
    rim.position.set(0.8, 0.6, -1);
    scene.add(rim);
    // far back along z: the heroes' rim light (environment.js addRim) reads the view direction from each point to the
    // camera, which an orthographic camera close by would bend; from far off it is straight on, as in the game
    cam = new THREE.OrthographicCamera(0, 1, 0, -1, 1e5 - 5000, 1e5 + 5000);
    cam.position.set(0, 0, 1e5);
    return true;
  }

  function size() {
    const w = canvas.clientWidth || window.innerWidth, h = canvas.clientHeight || window.innerHeight;
    if (canvas.width !== Math.round(w * r.getPixelRatio()) || canvas.height !== Math.round(h * r.getPixelRatio())) r.setSize(w, h, false);
    cam.left = 0; cam.right = w; cam.top = 0; cam.bottom = -h;
    cam.updateProjectionMatrix();
  }

  function removeFig(key, f) {
    scene.remove(f.model.group);
    f.model.disposed = true;
    // Release the stage's private buffers only. Templates share their geometry and maps.
    const gear = f.model.fitting?.mesh;
    gear?.geometry.dispose();
    f.model.fitting?.plate?.geometry.dispose();
    f.model.fitting?.sculpt?.dispose();
    f.model.rig?.group.traverse(o => {
      if (o.isSkinnedMesh) o.skeleton.dispose();
      if (o.isMesh && !o.material.userData?.shared && !o.material.userData?.keep) o.material.dispose();
    });
    figs.delete(key);
  }

  function figFor(c) {
    const look = heroLook(c.cls, c.spec || null, false, c.plain ? null : c.outfit || null, null);
    let f = figs.get(c.key);
    if (f && f.look !== look) { removeFig(c.key, f); f = null; }
    if (!f) {
      const model = buildHero(c.cls);
      upgradeHero(model, c.cls, look);
      model.group.rotation.y = TURN;
      scene.add(model.group);
      f = { model, cls: c.cls, look, sel: false, poseT: 0 };
      figs.set(c.key, f);
    }
    f.gear = c.gear || [0, 0, 0, 0, pieceLook(c.weapon)];
    f.appearance = c.appearance && { ...c.appearance };
    f.plain = c.plain;
    f.preview = c.preview;
    f.closeUp = c.closeUp;
    if (f.gesture !== c.gesture) f.startGesture=true;
    f.gesture=c.gesture;
    f.featured = c.featured;
    f.model.group.rotation.y = c.turn ?? TURN;
    return f;
  }

  const hipPosition = new THREE.Vector3();
  // (24 Dec) the chosen hero looks a little towards the pointer while it moves, then about them again (life.js)
  const pointer = { x: 0, y: 0, at: -1e9 }, headAt = new THREE.Vector3(), glance = { yaw: 0, pitch: 0 };
  if (typeof window !== 'undefined') window.addEventListener('pointermove', (e) => { if (on && !e.buttons) { pointer.x = e.clientX; pointer.y = e.clientY; pointer.at = performance.now(); } }, { passive: true });
  function lookFor(f, t) {
    if (!(f.preview || f.featured || f.sel) || t - pointer.at > 4000) return null;
    const head = f.model.rig.group.getObjectByName('Head'), box = canvas.getBoundingClientRect();
    if (!head) return null;
    head.getWorldPosition(headAt);
    const face = Math.atan2(Math.sin(f.model.group.rotation.y), Math.cos(f.model.group.rotation.y));
    if (Math.abs(face) > 1.1) return null; // turned away: no looking over the shoulder
    const far = 700, limit = (x, k) => Math.max(-k, Math.min(k, x));
    glance.yaw = limit((Math.atan2(pointer.x - box.left - headAt.x, far) - face) * 0.6, 0.36);
    glance.pitch = limit(-Math.atan2(pointer.y - box.top + headAt.y, far) * 0.5, 0.17);
    return glance;
  }
  function frame(t) {
    raf = on ? requestAnimationFrame(frame) : 0;
    if (!on || !r) return;
    const dt = Math.min(0.05, last ? (t - last) / 1000 : 0.016) * slow;
    last = t;
    size();
    for (const f of figs.values()) {
      const rig = f.model.rig;
      if (f.featured && f.placeholder) {
        // Keep the painted portrait on slow connections, also if the GLB fails.
        f.model.group.visible = !!rig;
        if (rig) { f.placeholder.hidden = true; f.placeholder = null; }
      }
      if (!rig) continue;
      dressHero(f.model, f.cls, f.appearance, f.gear, null, f.plain);
      if (f.preview) {
        rig.update(dt, { moving:false, armed:false, emote:f.gesture, emoteStart:f.startGesture, look:lookFor(f,t) });
        f.startGesture=false;
        // Old idle clips stand off-centre. Turn around the hips, not the file origin.
        const pivot = rig.group.getObjectByName(f.closeUp ? 'Head' : 'Hip');
        if (pivot) {
          pivot.getWorldPosition(hipPosition);
          f.model.group.position.x += cam.right / 2 - hipPosition.x;
          if (f.closeUp) f.model.group.position.y += cam.bottom * .584 - hipPosition.y;
        }
        continue;
      }
      const S = STANCES[f.cls] || STANCES.warrior;
      const clip = S.clip && rig.hasClip && rig.hasClip(S.clip) ? S.clip : null;
      if (test && f.sel) { rig.update(dt, { moving: false, emote: test }); continue; }
      rig.update(dt, clip ? { moving: false, look: lookFor(f, t), emote: clip, armed: S.armed, clearArms: !(f.look === 'archer' && clip === 'idl_Idle_Loop') } : { moving: false, look: lookFor(f, t) });
      if (f.featured) {
        const hip = rig.group.getObjectByName('Hip');
        if (hip) f.model.group.position.x += cam.right / 2 - hip.getWorldPosition(hipPosition).x;
      }
    }
    r.render(scene, cam);
  }

  return {
    canvas,
    /** Whether models can be drawn here (WebGL). */
    get ok() { return init(); },
    /**
     * Stand the characters in their slots. chars: [{ key, cls, spec, outfit, weapon }]; slotOf(key): the slot's
     * element (its box is where the model stands); selected: the chosen one's key.
     */
    show(chars, slotOf, selected) {
      if (!init()) return false;
      size();
      const keep = new Set(chars.map((c) => c.key));
      for (const [k, f] of figs) if (!keep.has(k)) { removeFig(k, f); }
      order = chars.map((c) => c.key);
      const box = canvas.getBoundingClientRect();
      for (const c of chars) {
        const el = slotOf(c.key);
        const f = figFor(c);
        if (!el) { f.model.group.visible = false; continue; }
        const b = el.getBoundingClientRect();
        const fig = el.querySelector('.ch-fig') || el;
        const fb = fig.getBoundingClientRect();
        // the model's feet at the bottom of the slot's figure, about 1.85 m tall filling most of its height
        if (c.featured) f.placeholder = fig.querySelector('img');
        // A raised staff needs extra headroom. Keep wide sword poses inside the stage too.
        const widthLimit = c.cls === 'warrior' ? .42 : c.cls === 'mage' ? .55 : .68;
        const px = c.featured ? Math.min(fb.height * (c.cls === 'mage' ? .37 : .45), box.width * widthLimit)
          : c.closeUp ? Math.min(fb.height * 1.82, box.width * (c.gesture==='posed:wave' ? .78 : c.gesture==='posed:nod' ? 1.33 : 1.98)) : (fb.height * (c.preview ? .84 : .96)) / 2;
        f.model.group.visible = true;
        f.model.group.scale.setScalar(px);
        f.model.group.position.set(fb.left - box.left + fb.width / 2, -(fb.bottom - box.top) + fb.height * 0.02, -b.top); // (further down the page: nearer)
        const sel = c.key === selected;
        if (sel !== f.sel) { f.sel = sel; f.poseT = 0; }
      }
      return true;
    },
    start() {
      if (on || !init()) return;
      on = true;
      last = 0;
      raf = requestAnimationFrame(frame);
    },
    stop() {
      on = false;
      for (const [k, f] of figs) if (f.preview || f.featured) removeFig(k, f);
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
    },
    /** For tests: play the stage slower (0.1: a tenth of the speed), to watch a motion. */
    set slow(v) { slow = Math.max(0.01, Math.min(1, Number(v) || 1)); },
    /** For tests: the chosen one does this emote (which puts the weapon away), or null. */
    set test(v) { test = v || null; },
    /** For tests: how many models stand, and how many have their rigged body. */
    state() {
      const list = order.map((k) => figs.get(k)).filter(Boolean);
      return { figs: list.length, sculpted: list.filter(f=>f.model.fitting?.sculpt).length, rigged: list.filter((f) => f.model.rig).length, posing: list.filter((f) => f.sel).length, on };
    },
    /** (15 Dec) For tests: a bone of a character's model, its world rotation now ([x, y, z, w]), or null. */
    bone(key, name) {
      const f = figs.get(key), b = f && f.model.group.getObjectByName(name);
      if (!b) return null;
      b.updateWorldMatrix(true, false);
      const e = b.matrixWorld.elements;
      return [e[0], e[1], e[2], e[4], e[5], e[6], e[8], e[9], e[10]];
    },
  };
}
