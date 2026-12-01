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

/**
 * Build a Champion's look for place `rank` (1..3). Add `.group` to the hero's group; call `.update(dt, moving,
 * worldX, worldZ)` each frame. `lite`: fewer motes (the lowest graphics setting).
 */
export function buildChampion(rank, lite = false) {
  const L = CHAMPION_LOOKS[rank] || CHAMPION_LOOKS[3];
  const main = new THREE.Color(L.main), edge = new THREE.Color(L.edge);
  const group = new THREE.Group();
  group.name = 'champion';

  // the crown: a ring of light with points, floating over the head
  const crown = new THREE.Group();
  const band = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.035, 8, 40), new THREE.MeshBasicMaterial({ color: main, ...ADD, opacity: 0.95 }));
  band.rotation.x = Math.PI / 2;
  crown.add(band);
  const spikeGeo = new THREE.ConeGeometry(0.05, 0.22, 6);
  const spikeMat = new THREE.MeshBasicMaterial({ color: main, ...ADD, opacity: 0.9 });
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    const s = new THREE.Mesh(spikeGeo, spikeMat);
    s.position.set(Math.cos(a) * 0.34, 0.11 + (i % 2 ? 0 : 0.05), Math.sin(a) * 0.34);
    s.scale.y = i % 2 ? 0.8 : 1.25;
    crown.add(s);
  }
  const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.08), new THREE.MeshBasicMaterial({ color: edge, ...ADD, opacity: 1 }));
  gem.position.y = 0.32;
  crown.add(gem);
  crown.position.y = 2.35;
  crown.scale.setScalar(1.25);
  group.add(crown);

  // the aura: two sheets of flame wrapped round the hero, rising and turning opposite ways
  const auras = [];
  for (const [r0, r1, h, col, op, rep] of [[0.62, 0.22, 2.3, main, 0.42, 1], [0.8, 0.3, 2.8, edge, 0.32, 1]]) {
    const tex = flame().clone();
    tex.needsUpdate = true;
    tex.repeat.set(rep, 1);
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, h, 28, 1, true), new THREE.MeshBasicMaterial({ map: tex, color: col, ...ADD, opacity: op }));
    m.position.y = h / 2 + 0.02;
    group.add(m);
    auras.push(m);
  }

  // the sigil at the feet, and a second, larger one turning the other way
  const sig = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 2.6), new THREE.MeshBasicMaterial({ map: sigil(), color: main, ...ADD, opacity: 0.75 }));
  sig.rotation.x = -Math.PI / 2;
  sig.position.y = 0.06;
  group.add(sig);
  const sig2 = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 3.4), new THREE.MeshBasicMaterial({ map: sigil(), color: edge, ...ADD, opacity: 0.35 }));
  sig2.rotation.x = -Math.PI / 2;
  sig2.position.y = 0.05;
  group.add(sig2);

  // a faint pillar of light, brightest at the feet
  const pillarGeo = new THREE.CylinderGeometry(0.75, 1.0, 3.6, 24, 1, true);
  const pc = new Float32Array(pillarGeo.attributes.position.count * 3);
  for (let i = 0; i < pillarGeo.attributes.position.count; i++) {
    const y = pillarGeo.attributes.position.getY(i) / 3.6 + 0.5; // 0 at the feet, 1 at the top
    const k = 1 - y;
    pc[i * 3] = k * edge.r + (1 - k) * 0;
    pc[i * 3 + 1] = k * edge.g;
    pc[i * 3 + 2] = k * edge.b;
  }
  pillarGeo.setAttribute('color', new THREE.BufferAttribute(pc, 3));
  const pillar = new THREE.Mesh(pillarGeo, new THREE.MeshBasicMaterial({ vertexColors: true, ...ADD, opacity: 0.32 }));
  pillar.position.y = 1.8;
  group.add(pillar);

  // motes: spiral up round the hero; when running, some are left behind in world space (the trail)
  const n = lite ? Math.round(L.motes / 3) : L.motes;
  const pos = new Float32Array(n * 3), col = new Float32Array(n * 3);
  const motes = [];
  for (let i = 0; i < n; i++) {
    motes.push({ a: Math.random() * Math.PI * 2, y: Math.random() * 2.6, r: 0.45 + Math.random() * 0.5, sp: 0.6 + Math.random() * 0.9, w: (Math.random() < 0.5 ? -1 : 1) * (1.2 + Math.random() * 1.6) });
    const c = Math.random() < 0.6 ? main : edge;
    col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
  }
  const mg = new THREE.BufferGeometry();
  mg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  mg.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const points = new THREE.Points(mg, new THREE.PointsMaterial({ size: 0.24, map: dot(), vertexColors: true, ...ADD, opacity: 0.95, sizeAttenuation: true }));
  points.frustumCulled = false;
  group.add(points);

  // the trail: motes shed where the hero was, drifting up and fading (in the scene, not on the hero)
  const tn = lite ? 12 : 36;
  const tpos = new Float32Array(tn * 3), tcol = new Float32Array(tn * 3);
  const tg = new THREE.BufferGeometry();
  tg.setAttribute('position', new THREE.BufferAttribute(tpos, 3));
  tg.setAttribute('color', new THREE.BufferAttribute(tcol, 3));
  const trail = new THREE.Points(tg, new THREE.PointsMaterial({ size: 0.28, map: dot(), vertexColors: true, ...ADD, opacity: 1, sizeAttenuation: true }));
  trail.frustumCulled = false;
  const shed = [];
  for (let i = 0; i < tn; i++) shed.push({ life: 0, x: 0, y: -99, z: 0 });
  let shedI = 0, shedT = 0, t = 0;

  const light = lite ? null : new THREE.PointLight(L.main, 1.6, 6, 2);
  if (light) {
    light.position.y = 1.4;
    group.add(light);
  }

  return {
    group,
    trail, // add this to the scene
    rank,
    update(dt, moving, wx, wz) {
      t += dt;
      crown.rotation.y += dt * 0.9;
      crown.position.y = 2.35 + Math.sin(t * 2.2) * 0.06;
      gem.rotation.y -= dt * 3;
      sig.rotation.z += dt * 0.6;
      sig2.rotation.z -= dt * 0.35;
      const pulse = 0.5 + 0.5 * Math.sin(t * 3);
      sig.material.opacity = 0.55 + 0.3 * pulse;
      pillar.material.opacity = 0.22 + 0.14 * pulse;
      if (light) light.intensity = 1.2 + 0.8 * pulse;
      auras.forEach((m, i) => {
        m.material.map.offset.y -= dt * (0.9 + i * 0.4);
        m.rotation.y += dt * (i ? -0.8 : 0.6);
        m.scale.set(1 + 0.04 * Math.sin(t * 7 + i), 1 + 0.06 * Math.sin(t * 5 + i * 2), 1 + 0.04 * Math.sin(t * 7 + i));
      });
      for (let i = 0; i < n; i++) {
        const m = motes[i];
        m.y += dt * m.sp;
        m.a += dt * m.w;
        if (m.y > 2.8) m.y = 0;
        const rr = m.r * (1 - m.y / 4);
        pos[i * 3] = Math.cos(m.a) * rr;
        pos[i * 3 + 1] = m.y;
        pos[i * 3 + 2] = Math.sin(m.a) * rr;
      }
      mg.attributes.position.needsUpdate = true;
      // shed motes behind while running
      shedT -= dt;
      if (moving && shedT <= 0 && wx != null) {
        shedT = 0.04;
        const s = shed[shedI];
        shedI = (shedI + 1) % tn;
        s.life = 1;
        s.x = wx + (Math.random() - 0.5) * 0.7;
        s.y = 0.3 + Math.random() * 1.6;
        s.z = wz + (Math.random() - 0.5) * 0.7;
        s.c = Math.random() < 0.5 ? main : edge;
      }
      for (let i = 0; i < tn; i++) {
        const s = shed[i];
        if (s.life > 0) {
          s.life -= dt * 1.4;
          s.y += dt * 0.7;
        }
        const k = Math.max(0, s.life);
        tpos[i * 3] = s.x;
        tpos[i * 3 + 1] = k > 0 ? s.y : -99;
        tpos[i * 3 + 2] = s.z;
        const c = s.c || main;
        tcol[i * 3] = c.r * k; tcol[i * 3 + 1] = c.g * k; tcol[i * 3 + 2] = c.b * k;
      }
      tg.attributes.position.needsUpdate = true;
      tg.attributes.color.needsUpdate = true;
    },
    dispose() {
      for (const o of [group, trail]) {
        o.parent && o.parent.remove(o);
        o.traverse((m) => {
          if (m.geometry) m.geometry.dispose();
          if (m.material && m.material.map && m.material.map !== dotTex && m.material.map !== sigilTex && m.material.map !== flameTex) m.material.map.dispose();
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
