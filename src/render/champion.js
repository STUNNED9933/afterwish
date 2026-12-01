// (1.9.35) The Nightmare Champion's look: worn by the top three on each class's Nightmare board while they hold
// the place. A crown of light over the head, a burning sigil turning at the feet, a faint pillar, and motes that
// spiral up round the hero and trail behind as they run. Colours by place (CHAMPION_LOOKS in sim/endgame.js).
import * as THREE from 'three';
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

/** A sigil: a ring with six notches, drawn once to a texture. */
let sigilTex = null;
function sigil() {
  if (sigilTex) return sigilTex;
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  g.translate(128, 128);
  g.strokeStyle = '#fff';
  g.lineWidth = 7;
  g.beginPath();
  g.arc(0, 0, 112, 0, Math.PI * 2);
  g.stroke();
  g.lineWidth = 3;
  g.beginPath();
  g.arc(0, 0, 92, 0, Math.PI * 2);
  g.stroke();
  // a six-pointed star of two triangles, and runes (short ticks) between the rings
  g.lineWidth = 4;
  for (const off of [0, Math.PI / 3]) {
    g.beginPath();
    for (let i = 0; i <= 3; i++) {
      const a = off + (i / 3) * Math.PI * 2 - Math.PI / 2;
      const x = Math.cos(a) * 88, y = Math.sin(a) * 88;
      if (i) g.lineTo(x, y);
      else g.moveTo(x, y);
    }
    g.stroke();
  }
  g.lineWidth = 5;
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const r0 = i % 2 ? 96 : 99, r1 = i % 2 ? 104 : 108;
    g.beginPath();
    g.moveTo(Math.cos(a) * r0, Math.sin(a) * r0);
    g.lineTo(Math.cos(a) * r1, Math.sin(a) * r1);
    g.stroke();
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
function loadFx(name) {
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
  const spanW = rank === 1 ? 2.5 : rank === 2 ? 2.3 : 2.1;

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
  let model = null;
  loadFx('fx_wings').then((sc) => {
    if (!sc || disposed) return;
    model = fitFx(sc, spanW, main, 0.9);
    model.position.y = 0.25;
    wings.add(model);
    drawn.visible = false;
  });
  // a soft glow behind them
  const halo = new THREE.Mesh(new THREE.PlaneGeometry(spanW * 1.1, spanW * 0.8), new THREE.MeshBasicMaterial({ map: dot(), color: main, ...ADD, opacity: 0.3 }));
  halo.position.set(0, 0.25, -0.08);
  wings.add(halo);

  // the laurel over the head
  const laurel = new THREE.Group();
  laurel.position.y = 2.28;
  laurel.rotation.x = 0.22;
  group.add(laurel);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.018, 6, 40), new THREE.MeshBasicMaterial({ color: main }));
  ring.rotation.x = Math.PI / 2;
  const leaves = new THREE.Group();
  const leafGeo = new THREE.SphereGeometry(0.045, 6, 4);
  leafGeo.scale(1, 0.45, 2.2);
  const leafMat = new THREE.MeshBasicMaterial({ color: main });
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    if (Math.abs(Math.sin(a / 2)) < 0.18) continue; // open at the back
    const lf = new THREE.Mesh(leafGeo, leafMat);
    lf.position.set(Math.cos(a) * 0.27, 0.03, Math.sin(a) * 0.27);
    lf.rotation.y = -a + Math.PI / 2 + 0.6;
    lf.rotation.z = 0.5;
    leaves.add(lf);
  }
  const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.05), new THREE.MeshBasicMaterial({ color: edge }));
  gem.position.set(0, 0.06, 0.29);
  const drawnLaurel = new THREE.Group();
  drawnLaurel.add(ring, leaves, gem);
  laurel.add(drawnLaurel);
  const laurelGlow = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.1), new THREE.MeshBasicMaterial({ map: dot(), color: main, ...ADD, opacity: 0.35 }));
  laurelGlow.rotation.x = -Math.PI / 2;
  laurel.add(laurelGlow);
  loadFx('fx_laurel').then((sc) => {
    if (!sc || disposed) return;
    const m = fitFx(sc, 0.62, main, 1.0);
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

  const light = lite ? null : new THREE.PointLight(L.main, 1.2, 5, 2);
  if (light) {
    light.position.set(0, 1.8, -0.4);
    group.add(light);
  }

  return {
    group,
    trail,
    rank,
    update(dt, moving, wx, wz) {
      t += dt;
      // the wings breathe at rest and beat when running
      beat += dt * (moving ? 7 : 1.8);
      const flap = Math.sin(beat) * (moving ? 0.16 : 0.05);
      if (model) {
        model.rotation.x = 0.08 + flap * 0.5;
        model.scale.set(1 + flap * 0.35, 1 + flap * 0.15, 1);
      }
      for (const w of drawn.children) w.rotation.y = w.userData.side * (0.35 - flap * 2);
      halo.material.opacity = 0.22 + 0.1 * Math.sin(t * 2);
      laurel.rotation.y += dt * 0.35;
      laurel.position.y = 2.28 + Math.sin(t * 1.6) * 0.04;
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
  const W = 0.86, H = 1.25, sx = 6, sy = 10;
  const geo = new THREE.PlaneGeometry(W, H, sx, sy);
  geo.translate(0, -H / 2, 0); // hang from the top edge
  const base = geo.attributes.position.array.slice();
  const cols = new Float32Array(geo.attributes.position.count * 3);
  const red = new THREE.Color(0x9a1020), deep = new THREE.Color(0x4a0612), gold = new THREE.Color(0xffc85a);
  for (let i = 0; i < geo.attributes.position.count; i++) {
    const x = base[i * 3], y = base[i * 3 + 1];
    const edge = Math.abs(x) > W / 2 - 0.07 || y < -H + 0.09; // a gold hem
    const c = edge ? gold : red.clone().lerp(deep, -y / H);
    cols[i * 3] = c.r; cols[i * 3 + 1] = c.g; cols[i * 3 + 2] = c.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.6, metalness: 0.15, emissive: 0x2a0408, emissiveIntensity: 0.6 });
  const cape = new THREE.Mesh(geo, mat);
  const pivot = new THREE.Group();
  pivot.position.set(0, 1.5, -0.24); // the shoulders, at the back (the hero faces +z)
  pivot.add(cape);
  // a gold clasp at each shoulder
  const clasp = new THREE.MeshStandardMaterial({ color: 0xffd27a, metalness: 0.8, roughness: 0.3, emissive: 0x6a4a10, emissiveIntensity: 0.5 });
  for (const s of [-1, 1]) {
    const c = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), clasp);
    c.position.set(s * (W / 2 - 0.08), 0.02, 0.04);
    pivot.add(c);
  }
  const group = new THREE.Group();
  group.name = 'mantle';
  group.add(pivot);
  let t = 0, lift = 0.12;
  const pos = geo.attributes.position;
  return {
    group,
    update(dt, moving) {
      t += dt;
      lift += ((moving ? 0.75 : 0.12) - lift) * Math.min(1, dt * 4);
      pivot.rotation.x = -lift; // swings back from the shoulders
      for (let i = 0; i < pos.count; i++) {
        const x = base[i * 3], y = base[i * 3 + 1], d = -y / H; // 0 at the shoulders, 1 at the hem
        pos.array[i * 3 + 2] = -d * d * (0.12 + (moving ? 0.1 : 0.03) * Math.sin(t * (moving ? 11 : 2.5) - d * 5 + x * 3)); // a ripple down it
      }
      pos.needsUpdate = true;
      geo.computeVertexNormals();
    },
    dispose() {
      group.parent && group.parent.remove(group);
      geo.dispose();
      mat.dispose();
      clasp.dispose();
    },
  };
}
