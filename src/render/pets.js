// (1.9.8) Companions, drawn: small, bright, simple shapes (no lights of their own, so any number cost little).
// buildPet(look) gives { group, update(dt, t) }. The group faces +Z; the renderer moves and turns it.
// (1.20) Some shapes are models (look.model: the Wishkin's bunny, the spirit fox): the drawn shape stands in until it loads.
import * as THREE from 'three';

const models = new Map(); // url -> Promise<{ scene, clips, h }>
function loadModel(url) {
  if (!models.has(url)) {
    models.set(url, (async () => {
      if (typeof location !== 'undefined' && location.protocol === 'file:') return null;
      try {
        const { GLTFLoader } = await import('three/examples/jsm/loaders/GLTFLoader.js');
        const { MeshoptDecoder } = await import('three/examples/jsm/libs/meshopt_decoder.module.js');
        const loader = new GLTFLoader();
        loader.setMeshoptDecoder(MeshoptDecoder);
        const { trackLoad } = await import('./loadstats.js');
        const gl = await trackLoad(loader.loadAsync(url), 'pet ' + url); // (1.106) the loading screen waits for it
        // shared by every copy: never freed with one of them
        gl.scene.traverse((o) => {
          if (o.geometry) o.geometry.userData.keep = true;
          for (const m of [].concat(o.material || [])) {
            m.userData.keep = true;
            for (const t of ['map', 'emissiveMap', 'normalMap', 'roughnessMap', 'metalnessMap']) if (m[t]) m[t].userData.keep = true;
          }
        });
        const box = new THREE.Box3().setFromObject(gl.scene);
        return { scene: gl.scene, clips: gl.animations || [], h: Math.max(0.01, box.max.y - box.min.y), y0: box.min.y };
      } catch {
        return null;
      }
    })());
  }
  return models.get(url);
}
let cloneSkinned = null;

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
  const drawn = buildDrawn(look);
  const M = look.model;
  if (!M) return drawn;
  // (1.20) the model, when it comes: the drawn shape goes, the model takes its place (it walks or floats the same way)
  let mixer = null, acts = {}, now = null, model = null, gone = false, pace = 0;
  // (1.102) Ko Ko: "the rabbit shadow makes it look like it's floating in the air". The model was set down by its rest
  // pose, but sitting or running its feet were up to 0.1 m off the ground, and under a low sun (the snow maps) that put
  // its shadow a body's length away. A walker's lowest point is now measured each frame (every third vertex, as the
  // bones have them) and kept on the ground: `floor` falls to it at once and rises slowly, so a hop still leaves the ground.
  let skins = [], floor = null, baseY = 0;
  const vtx = new THREE.Vector3();
  const lowest = () => {
    let lo = Infinity;
    for (const o of skins) {
      const a = o.geometry.attributes.position, e = o.matrixWorld.elements;
      for (let i = 0; i < a.count; i += 3) {
        vtx.fromBufferAttribute(a, i);
        if (o.isSkinnedMesh) o.applyBoneTransform(i, vtx);
        const y = e[1] * vtx.x + e[5] * vtx.y + e[9] * vtx.z + e[13];
        if (y < lo) lo = y;
      }
    }
    return lo;
  };
  const group = drawn.group;
  loadModel(M.url).then(async (got) => {
    if (!got || gone) return;
    if (got.clips.length && !cloneSkinned) cloneSkinned = (await import('three/examples/jsm/utils/SkeletonUtils.js')).clone;
    if (gone) return;
    model = got.clips.length ? cloneSkinned(got.scene) : got.scene.clone(true);
    const k = (M.height || 0.5) / got.h;
    model.scale.setScalar(k);
    model.position.y = -got.y0 * k + (look.walk ? 0 : -(M.height || 0.5) * 0.45);
    model.traverse((o) => { if (o.isMesh) { o.castShadow = !!look.walk; o.receiveShadow = false; o.frustumCulled = false; } });
    for (const c of group.children.slice()) if (c !== drawn.body) group.remove(c);
    drawn.body.clear();
    if (!look.walk) drawn.body.add(halo(look.glow, 1.1));
    else { drawn.body.position.y = 0; baseY = model.position.y; model.traverse((o) => { if (o.isMesh && o.geometry.attributes.position) skins.push(o); }); } // (1.102) (the drawn hare's hop no longer holds it up)
    drawn.body.add(model);
    if (got.clips.length) {
      mixer = new THREE.AnimationMixer(model);
      for (const c of got.clips) acts[c.name] = mixer.clipAction(c);
      now = acts[M.idle] || null;
      if (now) now.play();
    }
  });
  const swap = (a) => {
    if (!a || a === now) return;
    a.reset().fadeIn(0.2).play();
    if (now) now.fadeOut(0.2);
    now = a;
  };
  const update = (dt, t, speed = 0) => {
    if (!model) return drawn.update(dt, t, speed);
    pace += (Math.min(1, speed / 4) - pace) * Math.min(1, dt * 6);
    if (mixer) {
      swap(pace > (M.runAt || 0.5) ? acts[M.run] || now : acts[M.idle] || now);
      if (now === acts[M.run]) now.timeScale = 0.7 + 0.6 * pace;
      mixer.update(dt);
    }
    if (!look.walk) {
      drawn.body.position.y = 0.08 * Math.sin(t * 2.2);
      model.rotation.z = 0.06 * Math.sin(t * 1.3);
    } else if (skins.length && dt > 0) {
      // (1.102) feet on the ground (the matrices are the last frame's, as it was drawn: so is model.position.y)
      const lo = lowest() - group.matrixWorld.elements[13] - model.position.y;
      if (Number.isFinite(lo) && Math.abs(lo) < 2) {
        floor = floor == null ? lo : Math.min(lo, floor + dt * 0.12);
        model.position.y = -floor;
      }
    }
  };
  group.userData.petGone = () => { gone = true; if (mixer) mixer.stopAllAction(); };
  return { group, update };
}

function buildDrawn(look) {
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
  } else if (look.walk) {
    // (1.12.10) the walkers: a body, a head, four legs that trot (the hare's two pairs hop), a tail
    const fur = new THREE.MeshStandardMaterial({ color: look.body, roughness: 0.85, emissive: look.glow, emissiveIntensity: 0.08 });
    const pale = new THREE.MeshStandardMaterial({ color: look.belly, roughness: 0.9 });
    const small = k === 'hare' ? 0.85 : k === 'moss' ? 0.9 : 1;
    body.scale.setScalar(small);
    const legs = [];
    const leg = (x, z, len, r = 0.045) => {
      const hip = new THREE.Group();
      hip.position.set(x, 0.26, z);
      const m = new THREE.Mesh(g('leg' + len + r, () => new THREE.CylinderGeometry(r, r * 0.85, len, 6).translate(0, -len / 2, 0)), k === 'fox' ? new THREE.MeshStandardMaterial({ color: 0x2a1a14, roughness: 0.9 }) : fur);
      hip.add(m);
      body.add(hip);
      legs.push(hip);
    };
    if (k === 'moss') {
      // a tortoise: a domed mossy shell, a head that peeps out, stubby legs
      const shell = new THREE.Mesh(g('shell', () => new THREE.SphereGeometry(0.3, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2)), new THREE.MeshStandardMaterial({ color: look.body, roughness: 0.95, flatShading: true }));
      shell.scale.set(1, 0.75, 1.15);
      shell.position.y = 0.16;
      const rim = new THREE.Mesh(g('shellRim', () => new THREE.TorusGeometry(0.3, 0.04, 6, 20).rotateX(Math.PI / 2)), pale);
      rim.scale.set(1, 1, 1.15);
      rim.position.y = 0.16;
      const head = new THREE.Mesh(g('tortHead', () => new THREE.SphereGeometry(0.1, 12, 8)), new THREE.MeshStandardMaterial({ color: 0xb8a070, roughness: 0.9 }));
      head.position.set(0, 0.2, 0.38);
      // a sprout on its back
      const sprout = new THREE.Mesh(g('sprout', () => new THREE.ConeGeometry(0.05, 0.16, 5)), glowMat(look.glow, 1.1));
      sprout.position.set(0.05, 0.42, -0.02);
      body.add(shell, rim, head, sprout);
      eyes(body, 0.23, 0.46, 0.045, 0.02);
      parts.head = head;
      for (const [x, z] of [[-0.2, 0.18], [0.2, 0.18], [-0.2, -0.18], [0.2, -0.18]]) leg(x, z, 0.14, 0.055);
      parts.slow = true;
    } else {
      const long = k === 'fox' ? 0.5 : k === 'hare' ? 0.36 : 0.46;
      const trunk = new THREE.Mesh(g('trunk' + k, () => new THREE.SphereGeometry(0.17, 14, 10)), fur);
      trunk.scale.set(1, k === 'hare' ? 1.15 : 0.95, long / 0.34);
      trunk.position.y = k === 'hare' ? 0.34 : 0.36;
      const belly = new THREE.Mesh(g('belly' + k, () => new THREE.SphereGeometry(0.13, 12, 8)), pale);
      belly.scale.set(0.9, 0.8, long / 0.32);
      belly.position.set(0, trunk.position.y - 0.06, 0.02);
      const head = new THREE.Group();
      head.position.set(0, trunk.position.y + (k === 'hare' ? 0.18 : 0.12), long * 0.62);
      const skull = new THREE.Mesh(g('skull' + k, () => new THREE.SphereGeometry(0.14, 14, 10)), fur);
      head.add(skull);
      if (k !== 'hare') {
        // a snout (the fox's pointed and pale-tipped)
        const snout = new THREE.Mesh(g('snout' + k, () => new THREE.ConeGeometry(k === 'fox' ? 0.07 : 0.08, k === 'fox' ? 0.2 : 0.14, 8).rotateX(Math.PI / 2)), k === 'fox' ? pale : fur);
        snout.position.set(0, -0.03, 0.15);
        const nose = new THREE.Mesh(g('nose2', () => new THREE.SphereGeometry(0.025, 8, 6)), INK);
        nose.position.set(0, -0.03, k === 'fox' ? 0.25 : 0.22);
        head.add(snout, nose);
      }
      // ears: the fox's tall points, the pup's flops, the hare's long ones
      for (const s of [-1, 1]) {
        let ear;
        if (k === 'fox') { ear = new THREE.Mesh(g('foxEar', () => new THREE.ConeGeometry(0.055, 0.16, 4)), fur); ear.position.set(s * 0.08, 0.15, -0.01); ear.rotation.z = -s * 0.2; }
        else if (k === 'hare') { ear = new THREE.Mesh(g('hareEar', () => new THREE.CapsuleGeometry(0.035, 0.22, 4, 8).translate(0, 0.13, 0)), fur); ear.position.set(s * 0.05, 0.1, -0.03); ear.rotation.z = -s * 0.18; ear.rotation.x = -0.25; parts.ears = (parts.ears || []).concat(ear); }
        else { ear = new THREE.Mesh(g('pupEar', () => new THREE.SphereGeometry(0.06, 8, 6)), new THREE.MeshStandardMaterial({ color: 0x5a3a20, roughness: 0.9 })); ear.scale.set(0.6, 1.4, 0.9); ear.position.set(s * 0.13, 0.0, -0.01); parts.ears = (parts.ears || []).concat(ear); }
        head.add(ear);
      }
      eyes(head, 0.03, 0.12, 0.06, 0.026);
      body.add(trunk, belly, head);
      parts.head = head;
      // a tail: the fox's big brush with a white tip, the pup's wag, the hare's puff
      const tail = new THREE.Group();
      tail.position.set(0, trunk.position.y + 0.04, -long * 0.55);
      if (k === 'fox') {
        const brush = new THREE.Mesh(g('foxTail', () => new THREE.SphereGeometry(0.09, 10, 8)), fur);
        brush.scale.set(1, 1, 2.6);
        brush.position.z = -0.2;
        brush.rotation.x = 0.4;
        const tip = new THREE.Mesh(g('foxTip', () => new THREE.SphereGeometry(0.07, 8, 6)), pale);
        tip.position.set(0, 0.08, -0.42);
        tail.add(brush, tip);
      } else if (k === 'hare') {
        tail.add(new THREE.Mesh(g('puff', () => new THREE.SphereGeometry(0.07, 8, 6)), pale));
      } else {
        const wag = new THREE.Mesh(g('pupTail', () => new THREE.ConeGeometry(0.035, 0.2, 6).rotateX(-Math.PI / 2 - 0.6).translate(0, 0.05, -0.08)), fur);
        tail.add(wag);
      }
      body.add(tail);
      parts.tail = tail;
      const lz = long * 0.38, lx = k === 'hare' ? 0.08 : 0.09, len = k === 'hare' ? 0.2 : 0.26;
      for (const [x, z] of [[-lx, lz], [lx, lz], [-lx, -lz], [lx, -lz]]) leg(x, z, len);
      if (k === 'hare') parts.hop = true;
    }
    parts.legs = legs;
    parts.walk = true;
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
  if (!look.walk) body.add(halo(look.glow, k === 'gloom' ? 0.8 : 1.1));
  group.traverse((o) => { o.castShadow = !!look.walk; o.receiveShadow = false; });
  let stride = 0, pace = 0;
  const update = (dt, t, speed = 0) => {
    if (parts.walk) {
      // (1.12.10) on the ground: legs in a trot (front and back opposite), faster with speed; the hare hops instead;
      // standing, a breath and a look around
      pace += (Math.min(1, speed / 4) - pace) * Math.min(1, dt * 6);
      stride += dt * (parts.slow ? 6 : 13) * (0.25 + pace);
      const sw = Math.sin(stride) * 0.75 * pace;
      if (parts.hop) {
        const h = Math.max(0, Math.sin(stride * 0.8));
        body.position.y = h * 0.22 * pace + 0.01 * Math.sin(t * 3);
        parts.legs.forEach((l, i) => (l.rotation.x = (i < 2 ? -1 : 1) * h * 0.7 * pace));
      } else {
        body.position.y = Math.abs(Math.sin(stride)) * 0.035 * pace + 0.008 * Math.sin(t * 2.4);
        parts.legs.forEach((l, i) => (l.rotation.x = ((i === 0 || i === 3) ? sw : -sw)));
      }
      if (parts.head) parts.head.rotation.y = (1 - pace) * 0.35 * Math.sin(t * 0.7);
      if (parts.tail) parts.tail.rotation.y = 0.4 * Math.sin(t * (pace > 0.2 ? 9 : 3)) * (parts.hop ? 0.2 : 1);
      if (parts.ears) parts.ears.forEach((e, i) => (e.rotation.x = -0.25 + 0.12 * Math.sin(t * 2 + i)));
      return;
    }
    body.position.y = 0.1 * Math.sin(t * 2.6);
    if (parts.tail) parts.tail.rotation.y = 0.35 * Math.sin(t * 4);
    if (parts.flame) parts.flame.scale.set(1, 1 + 0.12 * Math.sin(t * 9) + 0.06 * Math.sin(t * 23), 1);
    if (parts.spin) parts.spin.rotation.z = 0.25 * Math.sin(t * 1.8);
  };
  return { group, update, body };
}
