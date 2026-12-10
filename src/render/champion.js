// (1.9.35) The Nightmare Champion's look: worn by the top three on each class's Nightmare board while they hold
// the place. A crown of light over the head, a burning sigil turning at the feet, a faint pillar, and motes that
// spiral up round the hero and trail behind as they run. Colours by place (CHAMPION_LOOKS in sim/endgame.js).
import * as THREE from 'three';
import { ProxyLight } from './lightpool.js'; // (1.53) a light three does not count (see lightpool.js)
import { CHAMPION_LOOKS } from '../sim/endgame.js';

const ADD = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide };

/** A soft round dot for the motes (one texture for every Champion). */
let dotTex = null;
function dot() {
  if (dotTex) return dotTex;
  const c = document.createElement('canvas');
  c.width = c.height = 32;
  const g = c.getContext('2d');
  const grd = g.createRadialGradient(16, 16, 0, 16, 16, 16);
  grd.addColorStop(0, 'rgba(255,255,255,1)');
  grd.addColorStop(0.35, 'rgba(255,255,255,0.7)');
  grd.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grd;
  g.fillRect(0, 0, 32, 32);
  dotTex = new THREE.CanvasTexture(c);
  return dotTex;
}

/** Tongues of flame, white at the root and fading up: wrapped round the hero as the aura (scrolls upward). */
let flameTex = null;
function flame() {
  if (flameTex) return flameTex;
  const W = 256, H = 128;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d');
  const img = g.createImageData(W, H);
  // a few sine "tongues" across the width; brightest at the bottom
  for (let x = 0; x < W; x++) {
    const u = x / W;
    const top = 0.45 + 0.25 * Math.sin(u * Math.PI * 14) + 0.15 * Math.sin(u * Math.PI * 34 + 1.3) + 0.1 * Math.sin(u * Math.PI * 6 + 0.4);
    for (let y = 0; y < H; y++) {
      const v = 1 - y / H; // 0 at the bottom (the canvas's last row)
      let a = v < top ? Math.pow(1 - v / top, 1.8) : 0;
      a *= 0.8 + 0.2 * Math.sin(u * Math.PI * 8 + v * 5);
      a *= 0.35 + 0.65 * Math.pow(Math.max(0, Math.sin(u * Math.PI * 7 + 0.6 * Math.sin(v * 6))), 0.6); // soft gaps between tongues
      const i = (y * W + x) * 4;
      img.data[i] = img.data[i + 1] = img.data[i + 2] = 255;
      img.data[i + 3] = Math.max(0, Math.min(255, a * 255));
    }
  }
  g.putImageData(img, 0, 0);
  flameTex = new THREE.CanvasTexture(c);
  flameTex.wrapS = flameTex.wrapT = THREE.RepeatWrapping;
  return flameTex;
}

/** A sigil: (1.9.41) two fine rings with runes between them, nothing in the middle; drawn once to a texture. */
let sigilTex = null;
function sigil() {
  if (sigilTex) return sigilTex;
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const g = c.getContext('2d');
  g.translate(256, 256);
  g.strokeStyle = '#fff';
  g.lineCap = 'round';
  g.lineWidth = 6;
  g.beginPath();
  g.arc(0, 0, 236, 0, Math.PI * 2);
  g.stroke();
  g.lineWidth = 3;
  g.beginPath();
  g.arc(0, 0, 176, 0, Math.PI * 2);
  g.stroke();
  g.lineWidth = 2;
  g.beginPath();
  g.arc(0, 0, 166, 0, Math.PI * 2);
  g.stroke();
  // runes: each a few strokes of its own (the same every time), upright to the ring, in the band between
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const N = 18;
  g.lineWidth = 5;
  for (let i = 0; i < N; i++) {
    g.save();
    g.rotate((i / N) * Math.PI * 2);
    g.translate(0, -206);
    const strokes = 2 + Math.floor(rnd() * 3);
    g.beginPath();
    g.moveTo(0, -18);
    g.lineTo(0, 18); // the stave
    for (let k = 0; k < strokes; k++) {
      const y0 = -16 + rnd() * 32, side = rnd() < 0.5 ? -1 : 1, len = 8 + rnd() * 9, up = rnd() < 0.5 ? -1 : 1;
      g.moveTo(0, y0);
      g.lineTo(side * len, y0 + up * len * 0.8);
    }
    g.stroke();
    g.restore();
    // a dot between runes
    const a2 = ((i + 0.5) / N) * Math.PI * 2;
    g.beginPath();
    g.arc(Math.sin(a2) * 206, -Math.cos(a2) * 206, 3.5, 0, Math.PI * 2);
    g.fillStyle = '#fff';
    g.fill();
  }
  sigilTex = new THREE.CanvasTexture(c);
  return sigilTex;
}

/** A four-pointed star of light, for the glints. */
let starTex = null;
function star() {
  if (starTex) return starTex;
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  const grd = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grd.addColorStop(0, 'rgba(255,255,255,1)');
  grd.addColorStop(0.15, 'rgba(255,255,255,0.6)');
  grd.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grd;
  g.fillRect(0, 0, 64, 64);
  g.fillStyle = 'rgba(255,255,255,0.95)';
  for (const [w, h] of [[3, 30], [30, 3]]) {
    g.beginPath();
    g.ellipse(32, 32, w, h, 0, 0, Math.PI * 2);
    g.fill();
  }
  starTex = new THREE.CanvasTexture(c);
  return starTex;
}

/** A feather of light, for the wings drawn by hand (before, or without, the model). */
let featherTex = null;
function feather() {
  if (featherTex) return featherTex;
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 256;
  const g = c.getContext('2d');
  const grd = g.createLinearGradient(0, 256, 0, 0);
  grd.addColorStop(0, 'rgba(255,255,255,0.95)');
  grd.addColorStop(1, 'rgba(255,255,255,0.15)');
  g.fillStyle = grd;
  g.beginPath();
  g.moveTo(32, 2);
  g.bezierCurveTo(62, 70, 52, 200, 32, 254);
  g.bezierCurveTo(12, 200, 2, 70, 32, 2);
  g.fill();
  g.strokeStyle = 'rgba(255,255,255,0.9)';
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(32, 8);
  g.lineTo(32, 250);
  g.stroke();
  featherTex = new THREE.CanvasTexture(c);
  return featherTex;
}

// (1.9.40) the Champion's wings and laurel, made with Tripo: loaded once, shared
const fxCache = new Map();
export function loadFx(name) {
  if (!fxCache.has(name)) {
    fxCache.set(name, (async () => {
      if (typeof location !== 'undefined' && location.protocol === 'file:') return null;
      try {
        const { GLTFLoader } = await import('three/examples/jsm/loaders/GLTFLoader.js');
        const { MeshoptDecoder } = await import('three/examples/jsm/libs/meshopt_decoder.module.js');
        const loader = new GLTFLoader();
        loader.setMeshoptDecoder(MeshoptDecoder);
        const g = await loader.loadAsync(`models/${name}.glb`);
        return g.scene;
      } catch {
        return null;
      }
    })());
  }
  return fxCache.get(name);
}
/** The model fitted: its longest side across `span` metres, centred, every surface lit in `tint`. */
function fitFx(scene, span, tint, glow) {
  const root = scene.clone(true);
  const box = new THREE.Box3().setFromObject(root), size = new THREE.Vector3(), mid = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(mid);
  const turn = size.z > size.x ? Math.PI / 2 : 0; // (lay its span along x)
  const holder = new THREE.Group();
  root.position.sub(mid);
  holder.add(root);
  holder.rotation.y = turn;
  holder.scale.setScalar(span / Math.max(size.x, size.z, 1e-3));
  root.traverse((o) => {
    if (!o.isMesh) return;
    const m = o.material.clone();
    if (m.color) m.color.lerp(tint, 0.35);
    if (m.emissive) {
      m.emissive.copy(tint);
      m.emissiveMap = m.map || null;
      m.emissiveIntensity = glow;
    }
    m.transparent = true;
    m.opacity = 0.94;
    o.material = m;
    o.castShadow = false;
    o.userData.shared = true; // (its geometry and textures are the loaded model's, shared by every Champion)
  });
  const out = new THREE.Group();
  out.add(holder);
  return out;
}

/**
 * (1.9.41) The wings model as two wings, each on a hinge at the middle of the back: the model fitted (its span across
 * `span` metres along x, centred, its height up y), then each triangle given to the side its middle is on. Its
 * surfaces lit in `tint`, like fitFx.
 */
export function splitWings(scene, span, tint, glow) {
  const root = scene.clone(true);
  root.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(root), size = new THREE.Vector3(), mid = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(mid);
  const turn = size.z > size.x ? Math.PI / 2 : 0;
  const k = span / Math.max(size.x, size.z, 1e-3);
  const M = new THREE.Matrix4().makeScale(k, k, k).multiply(new THREE.Matrix4().makeRotationY(turn)).multiply(new THREE.Matrix4().makeTranslation(-mid.x, -mid.y, -mid.z));
  const sides = [new THREE.Group(), new THREE.Group()];
  root.traverse((o) => {
    if (!o.isMesh || !o.geometry) return;
    // (the packed model keeps positions and normals as small integers, -1 to 1: made full numbers before they are
    // moved, or anything past a metre is clipped)
    const geo = new THREE.BufferGeometry();
    for (const name in o.geometry.attributes) {
      const a = o.geometry.attributes[name];
      if (name === 'position' || name === 'normal') {
        const f = new Float32Array(a.count * 3);
        for (let i = 0; i < a.count; i++) { f[i * 3] = a.getX(i); f[i * 3 + 1] = a.getY(i); f[i * 3 + 2] = a.getZ(i); }
        geo.setAttribute(name, new THREE.BufferAttribute(f, 3));
      } else geo.setAttribute(name, a);
    }
    if (o.geometry.index) geo.setIndex(o.geometry.index);
    geo.applyMatrix4(new THREE.Matrix4().multiplyMatrices(M, o.matrixWorld));
    const pos = geo.attributes.position;
    const idx = geo.index ? geo.index.array : Array.from({ length: pos.count }, (_, i) => i);
    const parts = [[], []];
    for (let t = 0; t < idx.length; t += 3) {
      const cx = (pos.getX(idx[t]) + pos.getX(idx[t + 1]) + pos.getX(idx[t + 2])) / 3;
      parts[cx < 0 ? 0 : 1].push(idx[t], idx[t + 1], idx[t + 2]);
    }
    const m = o.material.clone();
    if (m.color) m.color.lerp(tint, 0.35);
    if (m.emissive) {
      m.emissive.copy(tint);
      m.emissiveMap = m.map || null;
      m.emissiveIntensity = glow;
    }
    m.side = THREE.DoubleSide;
    parts.forEach((list, i) => {
      if (!list.length) return;
      const g = new THREE.BufferGeometry();
      for (const name in geo.attributes) g.setAttribute(name, geo.attributes[name]);
      g.setIndex(list);
      const mesh = new THREE.Mesh(g, m);
      mesh.castShadow = false;
      sides[i].add(mesh);
    });
  });
  for (const sd of sides) sd.position.y = 0.05;
  return sides;
}

/**
 * Build a Champion's look for place `rank` (1..3). Add `.group` to the hero's group and `.trail` to the scene; call
 * `.update(dt, moving, worldX, worldZ)` each frame. `lite`: fewer motes, no light (the lowest graphics setting).
 * (1.9.40) Noble rather than busy: wings of light on the back that breathe and beat when running, a laurel of
 * gold over the head, motes of light falling from the wings, glints coming and going, a faint crest at the feet.
 */
export function buildChampion(rank, lite = false) {
  const L = CHAMPION_LOOKS[rank] || CHAMPION_LOOKS[3];
  const main = new THREE.Color(L.main), edge = new THREE.Color(L.edge);
  const group = new THREE.Group();
  group.name = 'champion';
  const spanW = rank === 1 ? 2.0 : rank === 2 ? 1.85 : 1.7; // (1.9.43) smaller: they were overbearing over the shoulder

  // the wings: drawn feathers at once, the model in their place when it has loaded
  const wings = new THREE.Group();
  wings.position.set(0, 1.42, -0.3);
  group.add(wings);
  const drawn = new THREE.Group();
  const fmat = new THREE.MeshBasicMaterial({ map: feather(), color: main, ...ADD, opacity: 0.8 });
  const fgeo = new THREE.PlaneGeometry(0.28, 1.1);
  fgeo.translate(0, 0.55, 0);
  for (const side of [-1, 1]) {
    const wing = new THREE.Group();
    wing.position.x = side * 0.12;
    for (let i = 0; i < 9; i++) {
      const f = new THREE.Mesh(fgeo, fmat);
      const a = side * (0.25 + i * 0.17);
      f.rotation.z = -a;
      f.position.set(side * i * 0.05, 0.05 - i * 0.02, -i * 0.012);
      f.scale.setScalar(0.75 + 0.06 * i - (i > 6 ? (i - 6) * 0.12 : 0));
      wing.add(f);
    }
    wing.userData.side = side;
    drawn.add(wing);
  }
  drawn.scale.setScalar(spanW / 2.6);
  wings.add(drawn);
  let halves = null; // (1.9.41) [left, right]: each wing on its own hinge, so they flap
  loadFx('fx_wings').then((sc) => {
    if (!sc || disposed) return;
    halves = splitWings(sc, spanW, main, 0.9);
    for (const h of halves) wings.add(h);
    drawn.visible = false;
  });
  // a soft glow behind them
  const halo = new THREE.Mesh(new THREE.PlaneGeometry(spanW * 1.1, spanW * 0.8), new THREE.MeshBasicMaterial({ map: dot(), color: main, ...ADD, opacity: 0.3 }));
  halo.position.set(0, 0.25, -0.08);
  wings.add(halo);

  // the laurel over the head
  const laurel = new THREE.Group();
  laurel.position.y = 1.95; // (1.9.43) on the head, level (fit() sets it to the model's)
  group.add(laurel);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.016, 6, 40), new THREE.MeshBasicMaterial({ color: main }));
  ring.rotation.x = Math.PI / 2;
  const leaves = new THREE.Group();
  const leafGeo = new THREE.SphereGeometry(0.045, 6, 4);
  leafGeo.scale(1, 0.45, 2.2);
  const leafMat = new THREE.MeshBasicMaterial({ color: main });
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    if (Math.abs(Math.sin(a / 2)) < 0.18) continue; // open at the back
    const lf = new THREE.Mesh(leafGeo, leafMat);
    lf.position.set(Math.cos(a) * 0.2, 0.03, Math.sin(a) * 0.2);
    lf.rotation.y = -a + Math.PI / 2 + 0.6;
    lf.rotation.z = 0.5;
    leaves.add(lf);
  }
  const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.05), new THREE.MeshBasicMaterial({ color: edge }));
  gem.position.set(0, 0.06, 0.22);
  const drawnLaurel = new THREE.Group();
  drawnLaurel.add(ring, leaves, gem);
  laurel.add(drawnLaurel);
  const laurelGlow = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.1), new THREE.MeshBasicMaterial({ map: dot(), color: main, ...ADD, opacity: 0.35 }));
  laurelGlow.rotation.x = -Math.PI / 2;
  laurel.add(laurelGlow);
  loadFx('fx_laurel').then((sc) => {
    if (!sc || disposed) return;
    const m = fitFx(sc, 0.46, main, 1.0);
    laurel.add(m);
    drawnLaurel.visible = false;
  });

  // a faint crest at the feet: one fine ring and the sigil, slow
  const crest = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 2.0), new THREE.MeshBasicMaterial({ map: sigil(), color: main, ...ADD, opacity: 0.32 }));
  crest.rotation.x = -Math.PI / 2;
  crest.position.y = 0.05;
  group.add(crest);
  const pool = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 2.4), new THREE.MeshBasicMaterial({ map: dot(), color: main, ...ADD, opacity: 0.22 }));
  pool.rotation.x = -Math.PI / 2;
  pool.position.y = 0.04;
  group.add(pool);

  // motes of light falling from the wings, swaying as they go
  const n = lite ? Math.round(L.motes / 4) : Math.round(L.motes / 2);
  const pos = new Float32Array(n * 3), col = new Float32Array(n * 3);
  const motes = [];
  const seedMote = (m, fresh) => {
    m.x = (Math.random() * 2 - 1) * spanW * 0.5;
    m.y = fresh ? Math.random() * 2.4 : 1.6 + Math.random() * 1.0;
    m.z = -0.35 + (Math.random() - 0.5) * 0.4;
    m.sp = 0.25 + Math.random() * 0.35;
    m.ph = Math.random() * 6.28;
  };
  for (let i = 0; i < n; i++) {
    const m = {};
    seedMote(m, true);
    motes.push(m);
    const c = Math.random() < 0.7 ? main : edge;
    col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
  }
  const mg = new THREE.BufferGeometry();
  mg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  mg.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const points = new THREE.Points(mg, new THREE.PointsMaterial({ size: 0.13, map: dot(), vertexColors: true, ...ADD, opacity: 0.95, sizeAttenuation: true }));
  points.frustumCulled = false;
  group.add(points);

  // glints: stars that flare and fade round the hero
  const gn = lite ? 3 : 7;
  const gpos = new Float32Array(gn * 3);
  const glints = [];
  for (let i = 0; i < gn; i++) glints.push({ t: Math.random() * 2, life: 0.9 + Math.random() * 0.6 });
  const gg = new THREE.BufferGeometry();
  gg.setAttribute('position', new THREE.BufferAttribute(gpos, 3));
  const glintMat = new THREE.PointsMaterial({ size: 0.55, map: star(), color: edge.clone().lerp(new THREE.Color(0xffffff), 0.5), ...ADD, opacity: 0.9, sizeAttenuation: true });
  const glintPts = new THREE.Points(gg, glintMat);
  glintPts.frustumCulled = false;
  group.add(glintPts);

  // the trail: golden dust left where the hero runs (in the scene, not on the hero)
  const tn = lite ? 12 : 36;
  const tpos = new Float32Array(tn * 3), tcol = new Float32Array(tn * 3);
  const tg = new THREE.BufferGeometry();
  tg.setAttribute('position', new THREE.BufferAttribute(tpos, 3));
  tg.setAttribute('color', new THREE.BufferAttribute(tcol, 3));
  const trail = new THREE.Points(tg, new THREE.PointsMaterial({ size: 0.16, map: dot(), vertexColors: true, ...ADD, opacity: 1, sizeAttenuation: true }));
  trail.frustumCulled = false;
  const shed = [];
  for (let i = 0; i < tn; i++) shed.push({ life: 0, x: 0, y: -99, z: 0 });
  let shedI = 0, shedT = 0, t = 0, beat = 0, disposed = false;
  // (1.9.41) fitted to the model it is on (any model, the Seraph's too): k its size against a hero's, top its crown,
  // the wings at its shoulders and against its back
  let k = 1, top = 2.05, laurelY = 1.95;

  const light = lite ? null : new ProxyLight(L.main, 1.2, 5, 2);
  if (light) {
    light.position.set(0, 1.8, -0.4);
    group.add(light);
  }

  return {
    group,
    trail,
    rank,
    /** (1.9.41) { height, top, back, width } of the model it is on, in its own space. */
    fit(f) {
      k = Math.max(0.5, Math.min(3, f.height / 1.9));
      top = f.top;
      laurelY = top - 0.06 * k; // (1.9.43) sitting on the head, not floating over it
      // (1.9.43) at the shoulder blades, against the back (the wings' roots are their middle)
      wings.position.set(0, f.top - 0.3 * f.height, f.back - 0.02 * k);
      wings.scale.setScalar(k);
      laurel.scale.setScalar(k);
      const wide = Math.max(k, f.width / 1.1);
      crest.scale.setScalar(wide);
      pool.scale.setScalar(wide);
      points.scale.setScalar(k);
      glintPts.scale.setScalar(k);
      if (light) light.position.set(0, f.height * 0.9, wings.position.z - 0.2);
    },
    /**
     * (1.9.43) Follow the model's own bones when it has them (head, chest; in the model group's space), so the laurel
     * stays on the head and the wings on the back however the model leans or moves. Either may be null.
     */
    /**
     * (1.9.50) On a model with wings of its own (the Seraph), the Champion's wings would beat through them: they stay
     * folded away, and the laurel, the light, the motes and the crest carry the look.
     */
    ownWings(on) {
      wings.visible = !on;
    },
    anchor(head, chest) {
      if (head) { laurel.position.x = head.x; laurel.position.z = head.z; } else { laurel.position.x = 0; laurel.position.z = 0; }
      if (chest) { wings.position.x = chest.x; wings.position.z = chest.z - 0.14 * k; wings.position.y = chest.y + 0.12 * k; }
    },
    update(dt, moving, wx, wz) {
      t += dt;
      // the wings breathe at rest and beat when running
      beat += dt * (moving ? 7 : 1.8);
      const flap = Math.sin(beat) * (moving ? 0.16 : 0.05);
      if (halves) {
        // (1.9.43) each wing beats about its root at the back on every axis: up and down, sweeping forward on the
        // downstroke and back on the up, its leading edge twisting through the stroke; the pair lifts on the downstroke
        const a = moving ? 1 : 0.25;
        const up = Math.sin(beat) * 0.6 * a + 0.08;
        const sweep = Math.cos(beat) * 0.42 * a - 0.05;
        const twist = Math.sin(beat + 0.9) * 0.3 * a;
        halves[0].rotation.set(0.1 + twist, -sweep, -up); // left (its tip toward -x)
        halves[1].rotation.set(0.1 + twist, sweep, up);
        const lift = -Math.cos(beat) * 0.06 * a * k;
        for (const h of halves) h.position.y = 0.05 + lift;
      }
      for (const w of drawn.children) { w.rotation.y = w.userData.side * (0.35 - flap * 2); w.rotation.z = w.userData.side * flap * 1.5; }
      halo.material.opacity = 0.22 + 0.1 * Math.sin(t * 2);
      laurel.rotation.y += dt * 0.25;
      laurel.position.y = laurelY + Math.sin(t * 1.6) * 0.012 * k;
      laurelGlow.material.opacity = 0.28 + 0.12 * Math.sin(t * 2.4);
      crest.rotation.z += dt * 0.15;
      if (light) light.intensity = 1.0 + 0.4 * Math.sin(t * 2);
      for (let i = 0; i < n; i++) {
        const m = motes[i];
        m.y -= dt * m.sp;
        m.x += Math.sin(t * 1.3 + m.ph) * dt * 0.2;
        if (m.y < 0.05) seedMote(m, false);
        pos[i * 3] = m.x;
        pos[i * 3 + 1] = m.y;
        pos[i * 3 + 2] = m.z;
      }
      mg.attributes.position.needsUpdate = true;
      for (let i = 0; i < gn; i++) {
        const g = glints[i];
        g.t += dt;
        if (g.t > g.life) {
          g.t = 0;
          g.life = 0.7 + Math.random() * 0.8;
          const a = Math.random() * 6.28;
          g.x = Math.cos(a) * (0.4 + Math.random() * 0.7);
          g.y = 0.6 + Math.random() * 1.9;
          g.z = Math.sin(a) * (0.4 + Math.random() * 0.7) - 0.1;
        }
        const k = Math.sin((Math.PI * g.t) / g.life); // flares and fades
        gpos[i * 3] = g.x ?? 0;
        gpos[i * 3 + 1] = k > 0.05 ? g.y ?? -99 : -99;
        gpos[i * 3 + 2] = g.z ?? 0;
      }
      glintMat.opacity = 0.9;
      gg.attributes.position.needsUpdate = true;
      shedT -= dt;
      if (moving && shedT <= 0 && wx != null) {
        shedT = 0.035;
        const sd = shed[shedI];
        shedI = (shedI + 1) % tn;
        sd.life = 1;
        sd.x = wx + (Math.random() - 0.5) * 0.6;
        sd.y = 0.2 + Math.random() * 1.4;
        sd.z = wz + (Math.random() - 0.5) * 0.6;
        sd.c = Math.random() < 0.65 ? main : edge;
      }
      for (let i = 0; i < tn; i++) {
        const sd = shed[i];
        if (sd.life > 0) {
          sd.life -= dt * 1.3;
          sd.y -= dt * 0.25; // (settling, like dust)
        }
        const k = Math.max(0, sd.life);
        tpos[i * 3] = sd.x;
        tpos[i * 3 + 1] = k > 0 ? sd.y : -99;
        tpos[i * 3 + 2] = sd.z;
        const c = sd.c || main;
        tcol[i * 3] = c.r * k; tcol[i * 3 + 1] = c.g * k; tcol[i * 3 + 2] = c.b * k;
      }
      tg.attributes.position.needsUpdate = true;
      tg.attributes.color.needsUpdate = true;
    },
    dispose() {
      disposed = true;
      for (const o of [group, trail]) {
        o.parent && o.parent.remove(o);
        o.traverse((m) => {
          if (m.geometry && !m.userData.shared) m.geometry.dispose();
          if (m.material && m.material.map && !m.userData.shared && ![dotTex, sigilTex, flameTex, starTex, featherTex].includes(m.material.map)) m.material.map.dispose();
          if (m.material && m.material.dispose) m.material.dispose();
        });
      }
    },
  };
}

/**
 * (1.9.36) The Royal Mantle: a kingdom's keeper's cape, crimson lined with gold, hung from the shoulders. It
 * streams out behind when running and settles when still. Add `.group` to the hero's group; `.update(dt, moving)`.
 */
export function buildMantle() {
  // (1.12.10) a kingdom's mantle that looks it: deeper red, a white ermine collar flecked black, a double gold hem and
  // a gold crest down the back; pinned to the chest as the body moves (anchor), and hung clear of the back and legs
  const W = 1.04, H = 1.5, sx = 12, sy = 16;
  const geo = new THREE.PlaneGeometry(W, H, sx, sy);
  geo.translate(0, -H / 2, 0); // hang from the top edge
  const base = geo.attributes.position.array.slice();
  const cols = new Float32Array(geo.attributes.position.count * 3);
  const red = new THREE.Color(0xb01428), deep = new THREE.Color(0x3e0410), gold = new THREE.Color(0xffcf5a), dark = new THREE.Color(0x7a5a14);
  for (let i = 0; i < geo.attributes.position.count; i++) {
    const x = base[i * 3], y = base[i * 3 + 1], d = -y / H, ax = Math.abs(x);
    let c = red.clone().lerp(deep, d * 0.9);
    const hem = ax > W / 2 - 0.06 || d > 0.95; // the outer gold edge
    const hem2 = (ax > W / 2 - 0.15 && ax < W / 2 - 0.11) || (d > 0.87 && d < 0.9); // and a line inside it
    const crest = ax < 0.05 + (d > 0.18 && d < 0.42 ? (0.13 - Math.abs(d - 0.3)) * 0.9 : 0) && d > 0.08 && d < 0.8; // a gold band, a diamond on it
    if (hem) c = gold.clone();
    else if (hem2 || crest) c = gold.clone().lerp(dark, 0.25);
    cols[i * 3] = c.r; cols[i * 3 + 1] = c.g; cols[i * 3 + 2] = c.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.55, metalness: 0.2, emissive: 0x3a0610, emissiveIntensity: 0.55 });
  const cape = new THREE.Mesh(geo, mat);
  const pivot = new THREE.Group();
  pivot.position.set(0, 1.5, -0.3); // the shoulders, at the back (the hero faces +z)
  pivot.add(cape);
  // the ermine collar: a half ring around the back of the neck, white with black flecks
  const furGeo = new THREE.TorusGeometry(W / 2 - 0.04, 0.085, 8, 18, Math.PI);
  furGeo.rotateX(Math.PI / 2);
  furGeo.rotateY(Math.PI); // the half behind the neck
  const furCols = new Float32Array(furGeo.attributes.position.count * 3);
  for (let i = 0; i < furGeo.attributes.position.count; i++) {
    const fleck = (i * 7919) % 23 === 0;
    const v = fleck ? 0.08 : 0.92 + ((i * 31) % 7) / 100;
    furCols[i * 3] = v; furCols[i * 3 + 1] = v; furCols[i * 3 + 2] = fleck ? 0.1 : v * 0.97;
  }
  furGeo.setAttribute('color', new THREE.BufferAttribute(furCols, 3));
  const furMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0 });
  const fur = new THREE.Mesh(furGeo, furMat);
  fur.position.set(0, 0.03, 0.2);
  pivot.add(fur);
  // a gold clasp at each shoulder
  const clasp = new THREE.MeshStandardMaterial({ color: 0xffd27a, metalness: 0.85, roughness: 0.25, emissive: 0x7a5410, emissiveIntensity: 0.6 });
  for (const s of [-1, 1]) {
    const c = new THREE.Mesh(new THREE.SphereGeometry(0.075, 12, 10), clasp);
    c.position.set(s * (W / 2 - 0.1), 0.0, 0.16);
    pivot.add(c);
  }
  const group = new THREE.Group();
  group.name = 'mantle';
  group.add(pivot);
  let t = 0, lift = 0.2, k = 1, baseY = 1.5, baseZ = -0.3;
  const pos = geo.attributes.position;
  return {
    group,
    /** (1.9.41) hung from the shoulders and back of whatever model it is on */
    fit(f) {
      k = Math.max(0.5, Math.min(3, f.height / 1.9));
      baseY = (f.top - f.height) + f.height * 0.79;
      baseZ = Math.min(-0.2 * k, f.back - 0.05 * k); // (1.12.10) clear of the back
      pivot.position.set(0, baseY, baseZ);
      pivot.scale.setScalar(k);
    },
    /** (1.12.10) the shoulders follow the chest bone as the body leans and turns (null: as fitted) */
    anchor(chest) {
      if (!chest) return;
      pivot.position.x = chest.x;
      pivot.position.z = Math.min(chest.z - 0.24 * k, baseZ);
      pivot.position.y = Math.max(baseY - 0.25 * k, Math.min(baseY + 0.15 * k, chest.y + 0.22 * k));
    },
    update(dt, moving) {
      t += dt;
      // (1.12.10) it never hangs straight down (the legs would go through it), and flies further when running
      lift += ((moving ? 0.85 : 0.2) - lift) * Math.min(1, dt * 4);
      pivot.rotation.x = -lift; // swings back from the shoulders
      for (let i = 0; i < pos.count; i++) {
        const x = base[i * 3], y = base[i * 3 + 1], d = -y / H; // 0 at the shoulders, 1 at the hem
        const wrap = (x / (W / 2)) ** 2 * 0.1; // its sides curve round a little, for some body
        const pleat = Math.sin(x * 19) * 0.035 * (0.3 + d); // folds that deepen toward the hem
        pos.array[i * 3] = x * (0.78 + 0.34 * d); // narrow at the shoulders, full at the hem
        pos.array[i * 3 + 2] = wrap + pleat - d * d * (0.14 + (moving ? 0.12 : 0.03) * Math.sin(t * (moving ? 11 : 2.5) - d * 5 + x * 3)); // a ripple down it
      }
      pos.needsUpdate = true;
      geo.computeVertexNormals();
    },
    dispose() {
      group.parent && group.parent.remove(group);
      geo.dispose();
      mat.dispose();
      clasp.dispose();
      furGeo.dispose();
      furMat.dispose();
    },
  };
}

/**
 * (1.19.5) The Royal Crown, in place of the Royal Mantle (a cape never sat right on every body): a circlet of the
 * kingdom's gold floating a hand's width over the hero's head, its points tipped with light, a ruby at the front and
 * sapphires round it, turning slowly and bobbing, a soft halo of light under it. Nothing touches the body, so it fits
 * every hero. Add `.group` to the hero's group; `.fit(fit)`, `.anchor(head)`, `.update(dt)`.
 */
export function buildCrown() {
  const group = new THREE.Group();
  group.name = 'crown';
  const ring = new THREE.Group();
  group.add(ring);
  const gold = new THREE.MeshStandardMaterial({ color: 0xf2c75a, metalness: 0.95, roughness: 0.22, emissive: 0x6a4410, emissiveIntensity: 0.55 });
  const ruby = new THREE.MeshStandardMaterial({ color: 0xd0102a, metalness: 0.3, roughness: 0.15, emissive: 0x7a0010, emissiveIntensity: 0.9 });
  const sapph = new THREE.MeshStandardMaterial({ color: 0x2a5aff, metalness: 0.3, roughness: 0.15, emissive: 0x0a2490, emissiveIntensity: 0.9 });
  const R = 0.15, N = 8;
  const band = new THREE.Mesh(new THREE.TorusGeometry(R, 0.018, 8, 40), gold);
  band.rotation.x = Math.PI / 2;
  const band2 = new THREE.Mesh(new THREE.TorusGeometry(R, 0.012, 6, 40), gold);
  band2.rotation.x = Math.PI / 2;
  band2.position.y = 0.045;
  ring.add(band, band2);
  const tipGeo = new THREE.SphereGeometry(0.014, 8, 6), pointGeo = new THREE.ConeGeometry(0.026, 0.085, 6), gemGeo = new THREE.OctahedronGeometry(0.02);
  for (let i = 0; i < N; i++) {
    const a = (i / N) * Math.PI * 2, x = Math.sin(a) * R, z = Math.cos(a) * R;
    const pt = new THREE.Mesh(pointGeo, gold);
    pt.position.set(x, 0.085, z);
    const tip = new THREE.Mesh(tipGeo, gold);
    tip.position.set(x, 0.135, z);
    const gem = new THREE.Mesh(gemGeo, i === 0 ? ruby : sapph);
    gem.position.set(x * 1.06, 0.022, z * 1.06);
    gem.scale.set(1, 1.3, 0.6);
    gem.lookAt(x * 3, 0.022, z * 3);
    ring.add(pt, tip, gem);
  }
  // the halo of light under it
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  const grd = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grd.addColorStop(0, 'rgba(255,236,170,0.9)'); grd.addColorStop(0.45, 'rgba(255,214,120,0.35)'); grd.addColorStop(1, 'rgba(255,200,90,0)');
  g.fillStyle = grd; g.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(c);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.55 }));
  halo.scale.set(0.55, 0.55, 1);
  group.add(halo);
  let t = Math.random() * 10, top = 1.95, scale = 1;
  return {
    group,
    fit(f) {
      top = f && f.top ? f.top : 1.95;
      scale = f && f.height ? Math.max(0.6, Math.min(1.5, f.height / 1.85)) : 1;
      ring.scale.setScalar(scale);
    },
    anchor(head) {
      group.position.x = head ? head.x : 0;
      group.position.z = head ? head.z : 0;
    },
    update(dt) {
      t += dt;
      group.position.y = top + 0.16 * scale + Math.sin(t * 1.6) * 0.025;
      ring.rotation.y = t * 0.5;
      ring.rotation.z = Math.sin(t * 0.9) * 0.05;
      halo.position.y = 0.04 * scale;
      halo.material.opacity = 0.42 + 0.15 * Math.sin(t * 2.2);
    },
    dispose() {
      group.removeFromParent();
      group.traverse((o) => { if (o.geometry) o.geometry.dispose(); });
      for (const m of [gold, ruby, sapph, halo.material]) m.dispose();
      tex.dispose();
    },
  };
}
