// Character select, creation and wardrobe reuse one transparent stage.
// Draw the selected hero with the same rig, dyes and equipment as in the world.
import * as THREE from 'three';
import { buildHero } from './models.js';
import { dressHero } from './appearance.js';
import { pieceLook } from '../sim/appearance.js';
import { upgradeHero, heroLook, genderOf, RIGGED } from './rigged.js';
import { stanceOf } from './stances.js'; // (24 Dec) how each of them stands

/** (2.74.0) A small built-in chip: the stage at the page's own sharpness and thirty pictures a second (Ko Ko's laptop: 96% of an Intel UHD chip for one hero standing still). main.js sets it. */
export const STAGE = { lite: false };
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
      r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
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
    if (f.fx) { scene.remove(f.fx); f.fx.children.forEach((s) => s.material.dispose()); }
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
      f.fx = null;
      figs.set(c.key, f);
    }
    f.spec = c.spec || null;
    f.gear = c.gear || [0, 0, 0, 0, pieceLook(c.weapon)];
    f.appearance = c.appearance && { ...c.appearance };
    f.plain = c.plain;
    f.preview = c.preview;
    f.zoom = c.zoom ?? (c.closeUp ? 1 : 0); if (f.zoomAt == null) f.zoomAt = f.zoom; // (2.66.0) 0 the whole body, 1 the face, and anything between
    f.ready = !!c.ready;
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
    glance.yaw = limit((Math.atan2(pointer.x - box.left - headAt.x, far) - face) * 0.75, 0.52);
    glance.pitch = limit(-Math.atan2(pointer.y - box.top + headAt.y, far) * 0.6, 0.20);
    return glance;
  }
  // a mage's light, turned over in the palm for a moment
  const SPARK = { pyromancer: 0xff8a3c, frostbinder: 0x9fe4ff, whalesinger: 0x8ae8ff, soulstitcher: 0xff8aa4, dawnwing: 0xffe08a, mender: 0xffe8b0, leymage: 0xb58cff, mage: 0x9fc8ff };
  let glow = null;
  function spark(f, fx, dt) {
    if (!fx || !(fx.spark > 0.01)) { if (f.fx) f.fx.visible = false; return; }
    if (!f.fx) {
      if (!glow) {
        const c = document.createElement('canvas'); c.width = c.height = 64;
        const g = c.getContext('2d'), k = g.createRadialGradient(32, 32, 0, 32, 32, 32);
        k.addColorStop(0, 'rgba(255,255,255,1)'); k.addColorStop(0.25, 'rgba(255,255,255,.55)'); k.addColorStop(1, 'rgba(255,255,255,0)');
        g.fillStyle = k; g.fillRect(0, 0, 64, 64); glow = new THREE.CanvasTexture(c); glow.userData.keep = true;
      }
      f.fx = new THREE.Group(); f.fx.t = 0;
      for (let i = 0; i < 8; i++) f.fx.add(new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color: i ? SPARK[f.spec] || SPARK[f.cls] || SPARK.mage : 0xffffff, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })));
      scene.add(f.fx);
    }
    f.fx.visible = f.model.group.visible; f.fx.t += dt; f.fx.position.copy(fx.at);
    f.fx.children.forEach((s, i) => {
      const a = f.fx.t * (2.2 + i * 0.23) + i * 2.4, w = i > 1 ? 0.034 * fx.unit * fx.spark : 0;
      s.position.set(Math.cos(a) * w, Math.sin(a * 0.7 + i) * w * 0.7, Math.sin(a) * w);
      s.scale.setScalar(fx.unit * fx.spark * (i === 0 ? 0.030 : i === 1 ? 0.115 + 0.012 * Math.sin(f.fx.t * 9) : 0.013 + 0.005 * Math.sin(a * 3)));
      s.material.opacity = i === 1 ? 0.55 : 0.95;
    });
  }
  /**
   * (2.66.0) The one being made, as near as they are asked to stand: Ko Ko, 26 Dec 2026: "i think a scroll to zoom would also be good to have". Between the whole body and the face the
   * figure grows evenly, and the middle of the picture moves from the hips up to the head with it.
   */
  function closer(f, rig, dt, acting) {
    const G = f.model.group, hip = rig.group.getObjectByName('Hip'), head = rig.group.getObjectByName('Head');
    if (!hip || !head || !f.place) return;
    f.zoomAt += (f.zoom - f.zoomAt) * (1 - Math.exp(-dt * 11));
    if (Math.abs(f.zoom - f.zoomAt) < 0.001) f.zoomAt = f.zoom;
    const z = f.zoomAt, px = f.pxFull * Math.pow(f.pxFace / f.pxFull, z), k = Math.min(1, z * 1.6), w = k * k * (3 - 2 * k);
    G.scale.setScalar(px); G.position.y = f.place[1]; G.updateMatrixWorld(true);
    hip.getWorldPosition(hipPosition); const hx = hipPosition.x; head.getWorldPosition(headAt);
    const off = cam.right / 2 - (hx + (headAt.x - hx) * w);
    G.position.x += z > 0.02 || acting || f.settled !== G.rotation.y + cam.right ? off : 0;
    f.settled = G.rotation.y + cam.right;
    // where the head stood with the whole body in view, and where a face stands
    const far = f.place[1] + (headAt.y - f.place[1]) * (f.pxFull / px);
    G.position.y += far + (cam.bottom * 0.56 - far) * w - headAt.y;
    // (2.68.0) what stands behind them comes nearer with them. Ko Ko, 26 Dec 2026: "Zooming in with the scroll wheel looks buggy as the background does not follow"
    const V = canvas.closest('.wd-view');
    if (V && (f.told !== z || f.toldH !== cam.bottom)) { f.told = z; f.toldH = cam.bottom; const top = canvas.getBoundingClientRect().top - V.getBoundingClientRect().top; V.style.setProperty('--zs', (px / f.pxFull).toFixed(4)); V.style.setProperty('--zy', `${(f.place[1] - G.position.y).toFixed(1)}px`); V.style.setProperty('--zf', `${(top - f.place[1]).toFixed(1)}px`); }
  }
  function frame(t) {
    raf = on ? requestAnimationFrame(frame) : 0;
    if (!on || !r) return;
    if (STAGE.lite && t - last < 28) return;
    { const pr = STAGE.lite ? 1 : Math.min(window.devicePixelRatio || 1, 1.75); if (Math.abs(r.getPixelRatio() - pr) > 0.01) r.setPixelRatio(pr); }
    const dt = Math.min(0.05, last ? (t - last) / 1000 : 0.016) * slow;
    last = t;
    size();
    for (const f of figs.values()) {
      const rig = f.model.rig;
      if (rig) dressHero(f.model, f.cls, f.appearance, f.gear, null, f.plain); // (2.51.3) first: whether they are whole yet decides if the portrait still stands in
      if (f.featured && f.placeholder) {
        // Keep the painted portrait on slow connections, also if the GLB fails.
        const whole = !!rig && !f.model.fitting?.unseen;
        f.model.group.visible = whole;
        if (whole) { f.placeholder.hidden = true; f.placeholder = null; }
      }
      if (!rig) continue;
      const armed = rig.armed !== false && (!f.preview || f.ready), look = lookFor(f, t), acting = f.preview ? f.gesture : test && f.sel ? test : null;
      if (acting) rig.update(dt, { moving: false, armed: false, emote: acting, emoteStart: f.startGesture, look });
      else {
        const body = f.appearance?.body || genderOf(RIGGED[`hero_${f.look}`]);
        spark(f, rig.stand(dt, { stance: f.stance = stanceOf(f.cls, f.look === `spec_${f.spec}` || f.look === `spec_${f.spec}_u` ? f.spec : null, armed, body), look }), dt);
      }
      f.startGesture = false;
      if (!f.preview && !f.featured) continue;
      // Turn around the middle of the body, not the file's origin: over the feet, so the weight can shift without the ground moving.
      if (f.preview) { closer(f, rig, dt, acting); continue; }
      const pivot = rig.group.getObjectByName('Hip');
      if (pivot) {
        pivot.getWorldPosition(hipPosition);
        const off = cam.right / 2 - hipPosition.x;
        f.model.group.position.x += acting || f.settled !== f.model.group.rotation.y + cam.right ? off : 0;
        f.settled = f.model.group.rotation.y + cam.right;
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
        // (24 Dec) every stance stands within its own ground (stances.js): all of them the same size
        const widthLimit = .60;
        const px = c.featured ? Math.min(fb.height * .44, box.width * widthLimit) : (fb.height * (c.preview ? .84 : .96)) / 2;
        f.pxFull = px; f.pxFace = Math.min(fb.height * 1.82, box.width * 1.98);
        f.model.group.visible = true;
        if (!c.preview) f.model.group.scale.setScalar(px);
        // (2.37.0) Ko Ko, 24 Dec: "click on same character twice moves the model to the left or right a small distance": the
        // place was set again, and the step that brings the hips over the middle (frame) runs only when something changed.
        // Now the place is set only when it is another place, and the hips are brought over it again.
        const place = [fb.left - box.left + fb.width / 2, -(fb.bottom - box.top) + fb.height * 0.02, -b.top]; // (further down the page: nearer)
        if (!f.place || place.some((v, i) => Math.abs(v - f.place[i]) > 0.5) || f.px !== px) { f.model.group.position.set(...place); f.place = place; f.px = px; f.settled = null; }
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
    probe(emote, step, n) { const f = [...figs.values()].find((x) => x.preview), rig = f.model.rig, out = []; f.model.group.rotation.y = 0; rig.update(0.3, { moving: false, armed: false, emote, emoteStart: true }); for (let i = 0; i < n; i++) { rig.update(step, { moving: false, armed: false, emote }); f.model.group.updateMatrixWorld(true); const u = f.model.group.scale.x * 1.85, H = f.model.group.position, q = (k) => { const v = new THREE.Vector3().setFromMatrixPosition(rig.group.getObjectByName(k).matrixWorld); return `${k} ${((v.x - H.x) / u).toFixed(3)} ${((v.y - H.y) / u).toFixed(3)} ${((v.z - H.z) / u).toFixed(3)}`; }; out.push((0.3 + step * (i + 1)).toFixed(2) + ' ' + ['Hip', 'L_Foot', 'R_Foot', 'L_Calf', 'R_Calf'].map(q).join(' | ')); } return out; },
    /** (2.66.0) For tests: an emote as a strip of pictures. n frames from `from` seconds, `step` apart, on the one being dressed. Returns a PNG's address. */
    strip(emote, { from = 0.4, step = 0.125, n = 16, cols = 8, turn = 0.35, w = 240, h = 330 } = {}) {
      const f = [...figs.values()].find((x) => x.preview); if (!f || !f.model.rig) return null;
      const rig = f.model.rig, out = document.createElement('canvas'), g = out.getContext('2d'), was = f.model.group.rotation.y; out.width = cols * w; out.height = Math.ceil(n / cols) * h; g.fillStyle = '#3a4a62'; g.fillRect(0, 0, out.width, out.height); f.model.group.rotation.y = turn;
      const draw = (i) => { r.render(scene, cam); const k = canvas.height / h, cw = w * k; g.drawImage(canvas, (canvas.width - cw) / 2, 0, cw, canvas.height, (i % cols) * w, Math.floor(i / cols) * h, w, h); g.fillStyle = '#ffe9a0'; g.fillText((from + i * step).toFixed(2), (i % cols) * w + 5, Math.floor(i / cols) * h + 12); };
      rig.update(0.3, { moving: false, armed: false, emote, emoteStart: true }); for (let t = 0.3; t < from - 1e-6; t += 0.05) rig.update(Math.min(0.05, from - t), { moving: false, armed: false, emote });
      for (let i = 0; i < n; i++) { if (i) rig.update(step, { moving: false, armed: false, emote }); draw(i); }
      f.model.group.rotation.y = was; return out.toDataURL('image/png');
    },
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
