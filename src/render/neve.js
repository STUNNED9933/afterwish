// (2.55.0) Neve beside the What's new page, alive. Ko Ko, 25 December 2026: "our mascots look a little creepy in this page just standing there and staring/ smiling and not
// blinking"; "add blinking and signs of life and natural idle-ing animations". It was a still picture. Now it is she herself, on a small stage of her own: she says hello when the page
// opens, then rocks on her heels, breathes, blinks, looks to where the pointer goes and back about her, and every so often does one of her own small things (tools/mascot/neve/pose.py).
// The stage is made when the page opens and let go when it closes; without WebGL, or until she has loaded, the picture stands in.
import * as THREE from 'three';
import { PEOPLE, loadPerson, makeCreature } from './creatures.js';

let S = null;

export function neveIn(img) {
  if (S || !img) return;
  const still = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const canvas = document.createElement('canvas'); canvas.className = 'notes-neve live'; canvas.setAttribute('aria-hidden', 'true');
  let r; try { r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' }); } catch { return; }
  const me = (S = { img, canvas, r, on: true, raf: 0 });
  r.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2)); r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.12; r.setClearColor(0, 0);
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(20, 0.5, 0.1, 40);
  scene.add(new THREE.HemisphereLight(0xe6ecff, 0x3a3348, 1.25));
  const sun = (c, k, x, y, z) => { const l = new THREE.DirectionalLight(c, k); l.position.set(x, y, z); scene.add(l); };
  sun(0xfff0dc, 2.1, -1.2, 1.4, 2.2); sun(0x9fc4ff, 1.5, 1.8, 1.2, -1.6); sun(0xffd9c8, 0.5, 1.6, 0.2, 1.8);
  const spec = { ...PEOPLE.neve, yaw: 0 }, point = { x: 0, y: 0, at: -1e9 }, UP = new THREE.Vector3(0, 1, 0), SIDE = new THREE.Vector3(1, 0, 0), at = new THREE.Vector3();
  me.move = (e) => { point.x = e.clientX; point.y = e.clientY; point.at = performance.now(); };
  window.addEventListener('pointermove', me.move, { passive: true });
  loadPerson(spec).then((tpl) => {
    if (S !== me || !tpl) return;
    const she = makeCreature(tpl, spec), H = spec.height; scene.add(she.group); she.group.rotation.y += 0.16;
    const head = she.group.getObjectByName('Head'), neck = she.group.getObjectByName('NeckTwist01');
    let last = 0, next = 0.5, first = true, yaw = 0, pitch = 0, glance = { y: 0, p: 0, till: 0 }, was = '';
    const frame = (t) => {
      if (S !== me) return;
      me.raf = requestAnimationFrame(frame);
      const dt = Math.min(0.05, last ? (t - last) / 1000 : 0.016); last = t;
      const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return;
      if (canvas.width !== Math.round(w * r.getPixelRatio()) || canvas.height !== Math.round(h * r.getPixelRatio())) { r.setSize(w, h, false); cam.aspect = w / h; const half = Math.max(H * 0.545, (H * 0.27) / cam.aspect); cam.position.set(0, H * 0.53, half / Math.tan((cam.fov * Math.PI) / 360)); cam.lookAt(0, H * 0.505, 0); cam.updateProjectionMatrix(); }
      let gesture = null; next -= dt;
      if (next <= 0 && !still) { const all = ['look', 'relax', 'agree', 'greet'].filter((g) => g !== was); gesture = first ? 'greet' : all[Math.floor(Math.random() * all.length)]; first = false; was = gesture; next = 8 + Math.random() * 7; }
      she.update(dt, { gesture });
      if (head && !still) {
        // where she looks: at the pointer while it moves, else somewhere of her own choosing for a while
        let ty, tp;
        if (t - point.at < 2600) { const b = canvas.getBoundingClientRect(); head.getWorldPosition(at).project(cam); ty = Math.atan2(point.x - (b.left + (at.x * 0.5 + 0.5) * b.width), 620); tp = Math.atan2(point.y - (b.top + (0.5 - at.y * 0.5) * b.height), 900); } else {
          if (t > glance.till) glance = { y: Math.random() < 0.45 ? 0 : (Math.random() - 0.35) * 0.7, p: (Math.random() - 0.4) * 0.22, till: t + 1400 + Math.random() * 2800 };
          ty = glance.y; tp = glance.p;
        }
        const k = 1 - Math.exp(-dt * 4.5), lim = (v, m) => Math.max(-m, Math.min(m, v)); yaw += (lim(ty * 0.8, 0.5) - yaw) * k; pitch += (lim(tp * 0.7, 0.2) - pitch) * k;
        for (const [b, q] of [[neck, 0.4], [head, 0.6]]) if (b) { turn(b, UP, yaw * q); turn(b, SIDE, pitch * q); }
      }
      r.render(scene, cam);
      if (!canvas.isConnected) { img.after(canvas); img.classList.add('away'); }
    };
    const Q = new THREE.Quaternion(), P = new THREE.Quaternion();
    const turn = (b, axis, a) => { b.parent.getWorldQuaternion(P); Q.setFromAxisAngle(axis, a); b.quaternion.premultiply(P.clone().invert().multiply(Q).multiply(P)); b.updateMatrixWorld(true); };
    canvas.style.cssText = ''; img.after(canvas); img.classList.add('away'); me.raf = requestAnimationFrame(frame);
  });
}

export function neveOut() {
  const me = S; if (!me) return; S = null;
  cancelAnimationFrame(me.raf); window.removeEventListener('pointermove', me.move);
  me.canvas.remove(); me.img.classList.remove('away'); me.r.dispose(); me.r.forceContextLoss?.();
}
