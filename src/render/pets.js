// (1.9.8) Companions, drawn: small, bright, simple shapes (no lights of their own, so any number cost little).
// buildPet(look) gives { group, update(dt, t) }. The group faces +Z; the renderer moves and turns it.
import * as THREE from 'three';

const geoCache = new Map();
const g = (key, make) => {
  if (!geoCache.has(key)) {
    const geo = make();
    geo.userData.keep = true;
    geoCache.set(key, geo);
  }
  return geoCache.get(key);
};
const glowMat = (color, k = 1.6) => new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k), toneMapped: false });
const softMat = (color, glow, k = 0.6) => new THREE.MeshStandardMaterial({ color, emissive: glow, emissiveIntensity: k, roughness: 0.5 });
const INK = new THREE.MeshBasicMaterial({ color: 0x14101c });
INK.userData.keep = true;

let haloTex = null;
function halo(color, size) {
  if (!haloTex) {
    const cv = document.createElement('canvas');
    cv.width = cv.height = 64;
    const c = cv.getContext('2d');
    const gr = c.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,255,255,0.9)');
    gr.addColorStop(0.35, 'rgba(255,255,255,0.35)');
    gr.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = gr;
    c.fillRect(0, 0, 64, 64);
    haloTex = new THREE.CanvasTexture(cv);
    haloTex.userData.keep = true;
  }
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex, color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.55 }));
  sp.scale.setScalar(size);
  return sp;
}

function eyes(group, y, z, dx = 0.075, r = 0.035, mat = INK) {
  for (const s of [-1, 1]) {
    const e = new THREE.Mesh(g('eye' + r, () => new THREE.SphereGeometry(r, 8, 6)), mat);
    e.position.set(s * dx, y, z);
    e.scale.set(1, 1.3, 0.6);
    group.add(e);
  }
}

export function buildPet(look) {
  const group = new THREE.Group();
  const body = new THREE.Group(); // what bobs and squashes
  group.add(body);
  const parts = { body };
  const k = look.kind;
  if (k === 'wisp') {
    const core = new THREE.Mesh(g('wisp', () => new THREE.SphereGeometry(0.2, 16, 12)), glowMat(look.body, 1.3));
    const tail = new THREE.Mesh(g('wispTail', () => new THREE.ConeGeometry(0.14, 0.42, 10).rotateX(-Math.PI / 2).translate(0, 0, -0.26)), new THREE.MeshBasicMaterial({ color: new THREE.Color(look.glow).multiplyScalar(1.4), transparent: true, opacity: 0.55, toneMapped: false, depthWrite: false }));
    body.add(core, tail);
    eyes(body, 0.03, 0.17);
    parts.tail = tail;
  } else if (k === 'ember') {
    const outer = new THREE.Mesh(g('flame', () => new THREE.ConeGeometry(0.2, 0.5, 10).translate(0, 0.12, 0)), glowMat(look.body, 1.4));
    const base = new THREE.Mesh(g('flameBase', () => new THREE.SphereGeometry(0.2, 14, 10)), glowMat(look.body, 1.4));
    const inner = new THREE.Mesh(g('flameIn', () => new THREE.ConeGeometry(0.11, 0.3, 8).translate(0, 0.1, 0.06)), glowMat(0xffe080, 1.8));
    body.add(base, outer, inner);
    eyes(body, 0.02, 0.18);
    parts.flame = outer;
  } else if (k === 'gloom') {
    const head = new THREE.Mesh(g('gloomHead', () => new THREE.SphereGeometry(0.21, 14, 10)), softMat(look.body, 0x1a1024, 0.4));
    head.scale.set(1.1, 0.95, 1);
    body.add(head);
    for (const s of [-1, 1]) {
      const ear = new THREE.Mesh(g('ear', () => new THREE.ConeGeometry(0.07, 0.17, 6)), softMat(look.body, 0x1a1024, 0.4));
      ear.position.set(s * 0.12, 0.2, 0);
      ear.rotation.z = -s * 0.35;
      body.add(ear);
    }
    eyes(body, 0.02, 0.17, 0.08, 0.04, glowMat(look.glow, 2));
  } else if (k === 'star') {
    const shape = new THREE.Shape();
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 + Math.PI / 2, r = i % 2 ? 0.11 : 0.26;
      if (i === 0) shape.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else shape.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    const star = new THREE.Mesh(g('star', () => new THREE.ExtrudeGeometry(shape, { depth: 0.1, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 1 }).translate(0, 0, -0.05)), glowMat(look.body, 1.5));
    const face = new THREE.Group(); // tipped back to face the camera above (a flat star seen edge-on is a line)
    face.rotation.x = -1.0;
    face.add(star);
    eyes(face, 0.02, 0.08, 0.06, 0.028);
    body.add(face);
    parts.spin = star;
  } else {
    // snow: a small snowman, a carrot nose, a red scarf
    const white = softMat(0xffffff, 0x9fd8ff, 0.25);
    const bottom = new THREE.Mesh(g('snowB', () => new THREE.SphereGeometry(0.2, 14, 10)), white);
    bottom.position.y = -0.12;
    const top = new THREE.Mesh(g('snowT', () => new THREE.SphereGeometry(0.14, 14, 10)), white);
    top.position.y = 0.14;
    const nose = new THREE.Mesh(g('nose', () => new THREE.ConeGeometry(0.03, 0.12, 6).rotateX(Math.PI / 2)), new THREE.MeshStandardMaterial({ color: 0xff8a2a }));
    nose.position.set(0, 0.13, 0.17);
    const scarf = new THREE.Mesh(g('scarf', () => new THREE.TorusGeometry(0.12, 0.035, 6, 16).rotateX(Math.PI / 2)), new THREE.MeshStandardMaterial({ color: 0xd84a4a }));
    scarf.position.y = 0.03;
    body.add(bottom, top, nose, scarf);
    eyes(body, 0.17, 0.12, 0.05, 0.025);
  }
  body.add(halo(look.glow, k === 'gloom' ? 0.8 : 1.1));
  group.traverse((o) => { o.castShadow = false; o.receiveShadow = false; });
  const update = (dt, t) => {
    body.position.y = 0.1 * Math.sin(t * 2.6);
    if (parts.tail) parts.tail.rotation.y = 0.35 * Math.sin(t * 4);
    if (parts.flame) parts.flame.scale.set(1, 1 + 0.12 * Math.sin(t * 9) + 0.06 * Math.sin(t * 23), 1);
    if (parts.spin) parts.spin.rotation.z = 0.25 * Math.sin(t * 1.8);
  };
  return { group, update };
}
