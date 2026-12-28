import { shieldFx } from './shieldfx.js';
import { aimCircleMat, aimBandMat, aimColour } from './aimfx.js'; // (1.71.5)
// (1.36) How the signature skills (sim/signature.js) look: what flies (a projectile of kind 'sig', by its `fx`), what
// each `sig` event draws, and the aim indicator made of parts (ui/aim.js, `sigParts`): lanes with their edges, rings,
// discs and arrows, so the indicator says what the skill will do and not only how far it reaches.
import { rkeyFx } from './rkeyfx.js'; // (2.68.0)
import { menderShot, menderShotStep, menderSig } from './menderfx.js';
import { isPathShot, pathShot, pathShotStep, PATH_SIGS, menderPathSig } from './menderpathfx.js';
import * as THREE from 'three';
import { SIG2 as S2 } from '../sim/signature2.js'; // (1.43)
import { loadProp } from './props.js'; // (1.74.5)
import { skillIce, windMat, F as VF } from './vfx.js';
import { gust, twister, burstOfAir, diveArrow } from './windfx.js'; // (2.21.0) the ice a skill makes

// (1.74.5) Ko Ko: "many of the subclasses skill still have drawn effects, please upgrade them all to have good effects".
// What a signature skill throws or puts down was built of flat, unlit shapes (a cylinder for a shield, boxes for blades,
// cones for ice). Where it is a thing, it is the game's own model now (props.js); the drawn parts stay only until it has
// come. Where it is fire, wind or light, it sheds the effect system's painted particles as it goes.
const HIDDEN = new THREE.MeshBasicMaterial({ visible: false });
HIDDEN.userData.shared = true;
function modelIn(m, name, size, { rot = [0, 0, 0], at = [0, 0, 0], hide = [], tint = null, self = true, order = 'ZYX', ice = false } = {}) {
  const piv = new THREE.Group(); piv.position.set(...at); piv.rotation.set(rot[0], rot[1], rot[2], order); m.add(piv);
  loadProp(name).then((P) => {
    if (!P) { console.warn('sigfx model missing', name); return; }
    let mt = P.material;
    if (tint != null) { mt = mt.clone(); mt.color = new THREE.Color(tint); }
    if (ice) mt = skillIce(P); // (2.21.0) a skill's ice: pale and lit from inside (render/vfx.js)
    const mesh = new THREE.Mesh(P.geometry, mt), k = size / Math.max(P.size.x, P.size.y, P.size.z);
    mesh.scale.setScalar(k); mesh.position.set(0, (-P.size.y * k) / 2, 0); mesh.castShadow = true;
    piv.add(mesh);
    if (self && m.isMesh) m.material = HIDDEN;
    for (const h of hide) h.visible = false;
  }).catch((e) => console.warn('sigfx model', name, e && e.message));
  return piv;
}
// (2.21.0) What a thing waiting on the ground reaches (a cinder, an ice patch, a ley patch): Ko Ko, 23 December 2026, of a
// frame with ten of them: "these are some of the effects i am not a big fan off". Each was a flat bright ring; a fan of
// ten patches, ten hoops. Now the painted picture of its element lies there, faint (frost, glowing cracks, a rune), with
// a hair-thin line at its edge; until the picture has come, only the line.
function reachMark(R, kind, col, radius) {
  const g = new THREE.Group(), tex = R.vfx && R.vfx.painted && R.vfx.painted[kind];
  const line = new THREE.Mesh(geo(R, 'reachline', () => new THREE.RingGeometry(0.975, 1, 48).rotateX(-Math.PI / 2)), mat(R, col, 0.28));
  g.add(line);
  if (tex) {
    const key = 'reachMat:' + kind + ':' + col;
    if (!R[key]) { R[key] = new THREE.MeshBasicMaterial({ map: tex, color: col, transparent: true, opacity: 0.42, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }); R[key].userData.shared = true; }
    g.add(new THREE.Mesh(geo(R, 'reachplane', () => new THREE.PlaneGeometry(2.05, 2.05).rotateX(-Math.PI / 2)), R[key]));
  }
  g.scale.setScalar(radius); g.position.y = -0.2;
  return g;
}
// The first load of a model takes a moment (fetch, unpack, decode its picture), and a thrown shield is gone in less;
// so the few models these skills use are fetched shortly after the game opens, before anyone casts one.
if (typeof window !== 'undefined' && typeof document !== 'undefined' && !window.__sigWarm) {
  window.__sigWarm = true;
  setTimeout(() => { for (const n of ['shield', 'kunai', 'dagger', 'icespire', 'fruittree', 'crystal']) loadProp(n); }, 2500);
}
const LIT = new Map();
/** A lit material (light and shade, a little metal), for things that are objects and not light. */
function lit(color, metal = 0.5) { const k = color + '|' + metal; if (!LIT.has(k)) { const m = new THREE.MeshStandardMaterial({ color, metalness: metal, roughness: 0.45 }); m.userData.shared = true; LIT.set(k, m); } return LIT.get(k); }

export const SIG_COLOR = { firepass: 0xffb040, crescent: 0xb9c8ff, returning: 0xd9c2ff, xmark: 0xff4a5c, phantom: 0x9a7cff, kick: 0xff7a3a, lifegift: 0x8fe39a, leywalk: 0xb48cff, bounce: 0xffe08a, wheel: 0xff8a2a, sheathe: 0xeaf4ff, lane: 0xa8f0e0, skyfall: 0xffe27a, brand: 0xbfe8ff, plough: 0xa9dcff, hook: 0xd8c9a0, chain: 0xc8ccd6, carry: 0xff5a3a, gather: 0xffe9a8, anchor: 0xeaf4ff, hound: 0xffd25a, gyre: 0xa8f0e0, totem: 0x8fe39a, mine: 0xff8a2a, tether: 0xc9a8ff, trance: 0xe0281c, brace: 0xffe08a, wounds: 0xf4f8ff, draw: 0xffd25a, stream: 0xa8f0e0, uproot: 0x8fe39a, hush: 0xc9b8ff, eclipse: 0x8a6cff, double: 0xffd25a, backdraft: 0xff7a2a, freeze: 0xbfe8ff, circle2: 0xc9a8ff, fan: 0xff8a2a };
const lerp = (a, b, k) => a + (b - a) * k;

function geo(R, key, make) {
  const g = R.geo('sig_' + key, make);
  g.userData.keep = true;
  return g;
}
function mat(R, color, opacity = 0.9, additive = true) {
  R.sigMats = R.sigMats || new Map();
  const key = color + '|' + opacity + '|' + additive;
  let m = R.sigMats.get(key);
  if (!m) {
    m = new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending });
    m.userData.shared = true;
    R.sigMats.set(key, m);
  }
  return m;
}

/** The mesh for something a signature skill put in the air (or on the ground). */
export function sigShotView(R, pr) {
  const fx = pr.fx;
  let m;
  if (fx === 'moon') {
    m = new THREE.Mesh(geo(R, 'moon', () => new THREE.TorusGeometry(1, 0.13, 6, 26, Math.PI * 0.9).rotateZ(-Math.PI * 0.45).rotateX(-Math.PI / 2)), mat(R, 0xe6ecff, 1));
    const glow = new THREE.Mesh(m.geometry, mat(R, 0x5a7aff, 0.45));
    glow.scale.set(1.1, 4, 1.1);
    m.add(glow);
  } else if (fx === 'chakram') {
    m = new THREE.Mesh(geo(R, 'chak', () => new THREE.TorusGeometry(0.5, 0.07, 5, 18).rotateX(Math.PI / 2)), mat(R, 0xe4d6ff, 1));
    for (const r of [0, Math.PI / 2]) { const b = new THREE.Mesh(geo(R, 'blade', () => new THREE.BoxGeometry(1.5, 0.03, 0.16)), mat(R, 0xffffff, 0.9)); b.rotation.y = r; m.add(b); }
    const drawn = [...m.children];
    for (let i = 0; i < 3; i++) { const t = (i * Math.PI * 2) / 3; modelIn(m, 'kunai', 0.85, { rot: [0, -t, -Math.PI / 2], order: 'YZX', at: [Math.cos(t) * 0.42, 0, Math.sin(t) * 0.42], hide: drawn }); } // laid flat, then turned to point outward
  } else if (fx === 'shield') {
    // (1.74.17) Ko Ko: "the bulwark d skill looks like captain america's shield could you change that". A round shield
    // spun flat was exactly that; hers is the tall dark heater shield of her portrait, thrown upright so it tumbles end
    // over end along its way, a sun-gold light at its heart. (Group m faces the way it flies; m.userData.tumble turns.)
    m = new THREE.Mesh(geo(R, 'shieldHub', () => new THREE.BufferGeometry()), HIDDEN); // (a mesh, as the renderer takes a thrown thing away as one)
    const tumble = new THREE.Group(); m.add(tumble); m.userData.tumble = tumble;
    modelIn(tumble, 'shield', 1.5, { at: [0, 0.75, 0], self: false }); // (its face in the plane it flies in; KayKit's origin is its middle, modelIn's its foot)
  } else if (fx === 'wheel') {
    m = new THREE.Mesh(geo(R, 'wheel', () => new THREE.TorusGeometry(1.05, 0.2, 6, 22)), HIDDEN); // (1.74.5) its rim is the flames it sheds (sigShotStep), not a painted hoop
    const spokes = new THREE.Group();
    for (let i = 0; i < 3; i++) { const b = new THREE.Mesh(geo(R, 'spoke', () => new THREE.BoxGeometry(2.1, 0.12, 0.08)), mat(R, 0xffd36a, 0.3)); b.rotation.z = (i * Math.PI) / 3; spokes.add(b); }
    m.add(spokes);
    m.userData.spokes = spokes;
  } else if (fx === 'twister') { // (2.37.0) the thing itself is only a place: the body of air follows it (windfx.js)
    m = new THREE.Mesh(geo(R, 'windhub', () => new THREE.BufferGeometry()), HIDDEN);
  } else if (fx === 'glacier') {
    // a wall of ice: a pale band on the ground and a row of tall shards across it (local x is the way it slides)
    const W = (pr.radius || 3.5) * 2;
    m = new THREE.Mesh(geo(R, 'ghub', () => new THREE.IcosahedronGeometry(0.05, 0)), mat(R, 0xa9dcff, 0.01));
    const band = new THREE.Mesh(geo(R, 'gband', () => new THREE.PlaneGeometry(1.8, 1).rotateX(-Math.PI / 2)), mat(R, 0xa9dcff, 0.4));
    band.scale.z = W; band.position.y = 0.02;
    m.add(band);
    const n = Math.max(5, Math.round(W / 0.62));
    for (let i = 0; i < n; i++) {
      const h = 2.1 + ((i * 7) % 5) * 0.32, s = new THREE.Mesh(geo(R, 'shard', () => new THREE.ConeGeometry(0.5, 1, 5).translate(0, 0.5, 0)), mat(R, i % 2 ? 0xe9f7ff : 0x9fd2f5, 0.86, false));
      s.position.set(((i * 3) % 4) * 0.14 - 0.2, 0, (i / (n - 1) - 0.5) * W * 0.96);
      s.scale.set(0.8, h, 0.8); s.rotation.y = i * 1.3; s.rotation.z = (((i * 5) % 7) - 3) * 0.04;
      m.add(s);
    }
    const shards = m.children.filter((c) => c.geometry && c.geometry.type === 'ConeGeometry');
    for (const c of shards) modelIn(m, 'icespire', c.scale.y * 1.05, { at: [c.position.x, c.scale.y * 0.5, c.position.z], rot: [c.rotation.z, c.rotation.y, 0], hide: shards, self: false, ice: true });
    const face = new THREE.Mesh(geo(R, 'gface', () => new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0).rotateY(Math.PI / 2)), mat(R, 0xcfeaff, 0.2));
    face.position.x = 0.45; face.scale.set(1, 2.4, W);
    m.add(face); shards.push(face); // (1.74.5) the flat pane goes too once the spires stand
  } else if (fx === 'hook') {
    // the hook's head, and its rope back to the hand that threw it (drawn each frame in sigShotStep)
    m = new THREE.Mesh(geo(R, 'hookhub', () => new THREE.IcosahedronGeometry(0.12, 0)), mat(R, 0xe8e0c8, 1, false));
    const head = new THREE.Group();
    for (const t of [0.75, -0.75]) { const c = new THREE.Mesh(geo(R, 'hookclaw2', () => new THREE.TorusGeometry(0.34, 0.06, 8, 18, Math.PI * 0.9).rotateX(Math.PI / 2)), lit(0xdfe4ea, 0.85)); c.rotation.y = t; c.position.x = 0.1; head.add(c); }
    head.add(new THREE.Mesh(geo(R, 'hookshank2', () => new THREE.CylinderGeometry(0.05, 0.05, 0.7, 10).rotateZ(Math.PI / 2).translate(-0.3, 0, 0)), lit(0xdfe4ea, 0.85)));
    const rope = new THREE.Mesh(geo(R, 'rope', () => new THREE.PlaneGeometry(1, 0.09).rotateX(-Math.PI / 2).translate(0.5, 0, 0)), mat(R, 0xd8c9a0, 0.95, false));
    m.add(head); m.add(rope);
    m.userData.head = head; m.userData.rope = rope;
  } else if (fx === 'gyre') {
    // a turning wind: a ring on the ground and three arcs sweeping round inside it (unit size: scaled to its radius)
    // (2.46.0) brush strokes of wind sweeping round (vfx.js windMat): it was a ring, a disc and six arcs with hard edges
    const wm = windMat(); m = new THREE.Mesh(geo(R, 'gyrewind', () => new THREE.PlaneGeometry(2, 2, 20, 20).rotateX(-Math.PI / 2)), wm);
    m.userData.spin = { rotation: { get y() { return wm.uniforms.uT.value; }, set y(v) { wm.uniforms.uT.value = v; } } };
  } else if (fx === 'sapling') {
    // a young tree with a ring of light round it, as wide as it reaches
    m = new THREE.Mesh(geo(R, 'saptrunk', () => new THREE.CylinderGeometry(0.09, 0.14, 1.3, 6).translate(0, 0.65, 0)), mat(R, 0x6a4a2a, 1, false));
    for (const [y, r, c] of [[1.3, 0.62, 0x4fae5a], [1.75, 0.46, 0x6fd07a], [2.1, 0.28, 0xa8f0a0]]) { const l = new THREE.Mesh(geo(R, 'sapleaf', () => new THREE.IcosahedronGeometry(1, 1)), mat(R, c, 0.95, false)); l.position.y = y; l.scale.setScalar(r); m.add(l); }
    // (2.46.0) how far it reaches, as air moving under leaves (it was a hard white ring with a flat disc in it)
    const wm = windMat(0xf0ffd8, 0x6fbf4a); wm.uniforms.uA.value = 0.6; wm.userData.own = true;
    const ring = new THREE.Mesh(geo(R, 'gyrewind', () => new THREE.PlaneGeometry(2, 2, 20, 20).rotateX(-Math.PI / 2)), wm);
    ring.position.y = 0.06; ring.scale.setScalar(pr.radius || 6); ring.onBeforeRender = () => { wm.uniforms.uT.value = -performance.now() * 0.00035; };
    const leaves = [...m.children];
    m.add(ring);
    modelIn(m, 'fruittree', 2.4, { at: [0, 1.2, 0], hide: leaves });
  } else if (fx === 'ember') {
    // a cinder waiting on the ground: a hot coal and the ring it watches
    m = new THREE.Mesh(geo(R, 'coal', () => new THREE.IcosahedronGeometry(0.26, 0)), mat(R, 0xffb04a, 1));
    m.add(reachMark(R, 'crack', 0xff8a3a, pr.radius || 1.4)); // (2.21.0) glowing cracks, where a flat ring was
  } else if (fx === 'dragon') {
    m = new THREE.Object3D(); m.geometry = geo(R, 'coal', () => new THREE.IcosahedronGeometry(0.26, 0)); m.material = mat(R, 0xffb04a, 1); // (28 Dec) her own dragon: drawn by renderer.js guardDragon, nothing here
  } else if (fx === 'dragonfire') {
    m = new THREE.Object3D(); m.geometry = geo(R, 'coal', () => new THREE.IcosahedronGeometry(0.26, 0)); m.material = mat(R, 0xffb04a, 1); m.userData.at = 0; // (28 Dec) fire on an enemy: only what it sheds is seen (sigShotStep)
  } else if (fx === 'wyrm') {
    // a small golden wyrm flying a tight circle: a ring on the ground under it, and its body a curl with a head
    m = new THREE.Mesh(geo(R, 'wyrmring', () => new THREE.RingGeometry(0.93, 1, 48).rotateX(-Math.PI / 2)), HIDDEN); // (28 Dec) no ring on the ground: six of a roar's brood drew six of them over the whole fight
    const orbit = new THREE.Group(); // (28 Dec) the curl that stood in until the model came is not shown: with the model long loaded, it still flashed for a frame, six horns of plain yellow
    const body = new THREE.Mesh(geo(R, 'wyrmbody', () => new THREE.TorusGeometry(0.62, 0.06, 5, 20, Math.PI * 1.2).rotateX(Math.PI / 2)), HIDDEN);
    const head = new THREE.Mesh(geo(R, 'wyrmhead', () => new THREE.ConeGeometry(0.13, 0.36, 5).rotateZ(-Math.PI / 2)), HIDDEN);
    head.position.set(0.62, 0, 0); head.rotation.y = -Math.PI / 2;
    orbit.add(body); orbit.add(head);
    m.add(orbit);
    m.userData.orbit = orbit;
  } else if (fx === 'chainshot') {
    m = new THREE.Mesh(geo(R, 'chainbar', () => new THREE.BoxGeometry(1.5, 0.07, 0.07)), lit(0x9aa0ac, 0.8));
    for (const k of [-0.8, 0.8]) { const b = new THREE.Mesh(geo(R, 'chainball2', () => new THREE.IcosahedronGeometry(0.3, 3)), lit(0x3c4048, 0.75)); b.position.x = k; b.castShadow = true; m.add(b); }
    for (const k of [-0.4, 0, 0.4]) { const l = new THREE.Mesh(geo(R, 'chainlink2', () => new THREE.TorusGeometry(0.13, 0.035, 8, 14)), lit(0xc8ccd6, 0.85)); l.position.x = k; l.rotation.y = k ? 0 : Math.PI / 2; m.add(l); }
  } else if (fx === 'lantern' || fx === 'evensong') { m = menderShot(R, pr);
  } else if (isPathShot(fx)) { m = pathShot(R, pr);
  } else if (fx === 'patch') { // (1.51) what an Icicle Fan or a Ley Fan leaves on the ground
    const col = pr.el === 'ice' ? 0xbfe8ff : 0xb48cff;
    m = new THREE.Mesh(geo(R, 'patchshard', () => new THREE.OctahedronGeometry(0.24, 0)), mat(R, pr.el === 'ice' ? 0xffffff : 0xe6d6ff, 1));
    modelIn(m, 'crystal', 0.6, { tint: pr.el === 'ice' ? 0xcfefff : 0xc8a8ff });
    m.add(reachMark(R, pr.el === 'ice' ? 'frost' : 'rune', pr.el === 'ice' ? 0x7cc4f0 : col, pr.radius || 1.4)); // (2.21.0) frost or a rune, where a flat ring was
  } else if (fx === 'knife') { // (1.43) Hush
    m = new THREE.Mesh(geo(R, 'knife', () => new THREE.BoxGeometry(0.95, 0.03, 0.13)), mat(R, 0xf2f0ff, 1, false));
    const glow = new THREE.Mesh(geo(R, 'knifeglow', () => new THREE.PlaneGeometry(2.2, 0.34).rotateX(-Math.PI / 2).translate(-0.7, 0, 0)), mat(R, 0x9a7cff, 0.5));
    m.add(glow);
    modelIn(m, 'dagger', 0.95, { rot: [0, 0, -Math.PI / 2] });
  } else {
    m = new THREE.Mesh(geo(R, 'ball', () => new THREE.IcosahedronGeometry(0.3, 1)), mat(R, 0xffffff, 0.9));
  }
  m.userData.sig = fx;
  return m;
}

/** Each frame: where it is, how it turns, what it sheds. */
export function sigShotStep(R, pr, m, alpha, S) {
  const x = lerp(pr.px, pr.x, alpha), z = lerp(pr.pz, pr.z, alpha), fx = pr.fx;
  const moved = pr.x !== pr.px || pr.z !== pr.pz, a = Math.atan2(pr.z - pr.pz, pr.x - pr.px);
  m.visible = true;
  if (fx === 'lantern' || fx === 'evensong') { menderShotStep(R, pr, m); return; }
  if (isPathShot(fx)) { pathShotStep(R, { ...pr, x, z }, m); return; }
  if (fx === 'moon') {
    const w = Math.max(0.9, (pr.radius || 1.3) * 1.5);
    m.scale.set(w, 1, w);
    if (moved) m.rotation.set(0, -a, 0);
    m.position.set(x - Math.cos(a) * w * 0.7, 1.0, z - Math.sin(a) * w * 0.7);
    R.burst(x, 1.0, z, { count: 2, color: 0xdfe6ff, speed: 1.2, up: 0.4, gravity: 0, life: 0.35, size: 1.2 });
    if (R.vfx) R.vfx.emit({ x, y: 1.0, z, n: 1, frame: 0, color: 0xb8c8ff, size: w * 0.9, size1: w * 0.4, life: 0.3, alpha: 0.6 }); // (1.74.5) moonlight left behind it
  } else if (fx === 'chakram') {
    m.position.set(x, 1.1, z);
    m.rotation.y += moved ? 0.55 : 0.9; // (hanging in the air it spins up: it is about to come home)
    if (!moved && Math.random() < 0.5) R.burst(x, 1.1, z, { count: 1, color: 0xd9c2ff, speed: 1.5, up: 0.6, gravity: 0, life: 0.3, size: 1 });
  } else if (fx === 'shield') {
    m.position.set(x, 1.4, z);
    // (1.74.21) Ko Ko: "the shield throw still does not look too great". Leaned back towards the camera so its face is
    // seen, not its edge; no ball of light beside it (it read as a second, glowing ball): a gold streak behind it
    // instead, the way a thrown thing leaves its line in the air.
    if (moved) m.rotation.set(-0.6, -a, 0, 'YXZ');
    m.userData.tumble.rotation.z -= 0.42; // end over end, the top going forward
    if (R.vfx && moved) {
      const back = a + Math.PI;
      // (soft glows laid close along the path it flew this frame, so they run into one line of light)
      const step = Math.hypot(pr.x - pr.px, pr.z - pr.pz), n = Math.max(2, Math.min(8, Math.round(step / 0.2)));
      for (let i = 0; i < n; i++) {
        const k = i / n, px = x + Math.cos(back) * k * step, pz = z + Math.sin(back) * k * step;
        R.vfx.emit({ x: px, y: 1.4, z: pz, n: 1, frame: 0, color: 0xfff6dc, color2: 0xffa82a, size: 0.55, size1: 0.15, alpha: 0.8, life: 0.28, always: true });
      }
    }
  } else if (fx === 'wheel') {
    m.position.set(x, 1.15, z);
    if (moved) m.rotation.set(0, -a, 0);
    m.userData.spokes.rotation.z -= 0.35;
    if (R.vfx) for (let i = 0; i < 9; i++) { const t = Math.random() * Math.PI * 2; R.vfx.emit({ x: x + Math.cos(a) * Math.cos(t) * 1.05, y: 1.15 + Math.sin(t) * 1.05, z: z + Math.sin(a) * Math.cos(t) * 1.05, n: 1, frame: 3, color: 0xffe08a, color2: 0xff3a10, size: 1.0, size1: 0.15, life: 0.4, speed: 0.6, up: 1.2, grav: -1 }); } // (1.74.5) the rim burns
    if (R.vfx && Math.random() < 0.5) R.vfx.emit({ x, y: 1.15, z, n: 1, frame: 0, color: 0xffb040, size: 2.6, size1: 1.8, life: 0.18, alpha: 0.55 }); // its heart
    R.burst(x, 0.3, z, { count: 3, color: Math.random() < 0.5 ? 0xff7a2a : 0xffd36a, speed: 1.6, up: 2.2, gravity: -2, life: 0.55, size: 1.5 });
  } else if (fx === 'twister') {
    m.position.set(x, 0, z);
    m.userData.air = { x, z, at: R.time };
    if (!m.userData.on && R.vfx) { m.userData.on = true; twister(R.vfx, { radius: pr.radius || 2.7, follow: () => (R.time - m.userData.air.at < 0.12 && m.parent ? m.userData.air : null) }); }
  } else if (fx === 'glacier') {
    m.position.set(x, 0.06, z);
    if (moved) m.rotation.set(0, -a, 0);
    for (let i = 0; i < 2; i++) { const o = (Math.random() - 0.5) * S.plough.width; R.burst(x - Math.sin(a) * o, 0.3, z + Math.cos(a) * o, { count: 1, color: Math.random() < 0.5 ? 0xffffff : 0xa9dcff, speed: 2.2, up: 2.5, gravity: 6, life: 0.5, size: 1.3 }); }
  } else if (fx === 'hook') {
    m.position.set(x, 1.15, z);
    if (moved) m.userData.head.rotation.y = -a;
    const o = ownerPos(R, pr.pid), rope = m.userData.rope;
    rope.rotation.y = -Math.atan2(o.z - z, o.x - x);
    rope.scale.x = Math.max(0.1, Math.hypot(o.x - x, o.z - z));
  } else if (fx === 'gyre') {
    m.position.set(pr.x, 0.09, pr.z);
    m.scale.setScalar(pr.radius || 5);
    m.userData.spin.rotation.y -= 0.09;
    if (R.vfx) for (let j = 0; j < 2; j++) { const t = Math.random() * Math.PI * 2, r = (pr.radius || 5) * (0.25 + Math.random() * 0.7); R.vfx.emit({ x: pr.x + Math.cos(t) * r, y: 0.4 + Math.random() * 1.2, z: pr.z + Math.sin(t) * r, n: 1, frame: 14, color: 0xe8fffa, color2: 0x7ad8c0, size: 0.7, size1: 0.2, life: 0.9, swirl: 2.4, cx: pr.x, cz: pr.z, alpha: 0.7 }); } // (1.74.5) the wind turning
    if (Math.random() < 0.6) { const t = Math.random() * Math.PI * 2, r = (pr.radius || 5) * (0.3 + Math.random() * 0.7); R.burst(pr.x + Math.cos(t) * r, 0.5, pr.z + Math.sin(t) * r, { count: 1, color: 0xd8fff6, speed: 3, up: 1.2, gravity: 0, life: 0.4, size: 1 }); }
  } else if (fx === 'sapling') {
    m.position.set(pr.x, 0, pr.z);
    m.rotation.y += 0.004;
    if (Math.random() < 0.15) R.burst(pr.x + (Math.random() - 0.5), 2, pr.z + (Math.random() - 0.5), { count: 1, color: 0xa8f0a0, speed: 0.4, up: -0.6, gravity: 0, life: 0.9, size: 1 });
  } else if (fx === 'ember') {
    m.position.set(pr.x, 0.28, pr.z);
    m.scale.setScalar(0.85 + 0.2 * Math.sin(R.time * 9 + pr.id));
    if (R.vfx && Math.random() < 0.35) R.vfx.emit({ x: pr.x, y: 0.35, z: pr.z, n: 1, frame: 3, color: 0xffd36a, color2: 0xff4a10, size: 0.55, size1: 0.1, life: 0.45, speed: 0.3, up: 1.4, grav: -0.5 }); // (1.74.5) a live cinder
    if (Math.random() < 0.2) R.burst(pr.x, 0.4, pr.z, { count: 1, color: 0xffd36a, speed: 0.6, up: 1.8, gravity: -1, life: 0.5, size: 1 });
  } else if (fx === 'dragonfire') {
    // golden fire licking up round whoever it holds: tongues in a slow ring, low at the feet, sparks going up, and a warm light
    m.position.set(x, 0, z);
    const V = R.vfx, t = R.time; if (!V || t < m.userData.at) return; m.userData.at = t + 0.08;
    const r = 0.75, q = t * 2.6 + (pr.id % 7);
    for (let i = 0; i < 3; i++) { const b = q + (i * Math.PI * 2) / 3, k = r * (0.75 + 0.4 * Math.random()); V.emit({ x: x + Math.cos(b) * k, y: 0.25 + 0.35 * Math.random(), z: z + Math.sin(b) * k, n: 1, frame: VF.FLAME, color: 0xffe48a, color2: 0xff5a08, size: 0.72, size1: 0.12, life: 0.5, speed: 0.3, up: 2.4, grav: -1 }); }
    if (Math.random() < 0.6) V.emit({ x, y: 0.9, z, n: 1, frame: VF.EMBER, color: 0xfff2c0, color2: 0xff8a20, size: 0.17, life: 0.9, speed: 1.4, up: 3, spread: 0.6 });
    if (Math.random() < 0.3) V.emit({ x, y: 1.0, z, n: 1, frame: VF.GLOW, color: 0xffa030, size: 1.9, size1: 1.2, life: 0.22 });
  } else if (fx === 'dragon') { m.position.set(x, 0, z); }
  else if (fx === 'wyrm') {
    m.position.set(x, 0.1, z);
    m.scale.setScalar(pr.radius || 3);
    const o = m.userData.orbit;
    // (1.71.9) Ko Ko: "need actual dragon animation for the d skill rather than the drawn shape of dragon": the Circling
    // Wyrm is our own wyrm model now, the one that guards her (renderer.js guardDragon), its body bent along the ring it
    // flies round the foe, in the look she wears. The drawn curl only flies until the model has loaded.
    const now = R.time, dt = Math.min(0.1, Math.max(0, now - (m.userData.t0 ?? now)));
    m.userData.t0 = now;
    const mine = !R.allyViews || !R.allyViews.has(pr.pid);
    R.guardDragon('hound' + pr.id, x, z, true, dt, { look: mine ? R.wyrmTint : null, wild: 0, circle: Math.max(1.4, (pr.radius || 3) * 0.6) });
    const G = R.guardDragons && R.guardDragons.get('hound' + pr.id);
    o.visible = !(G && (G.wyrm || G.model));
    if (!o.visible) return;
    o.position.y = (1.5 + 0.25 * Math.sin(R.time * 3)) / (pr.radius || 3);
    o.rotation.y -= 0.16;
    if (Math.random() < 0.5) { const t = -o.rotation.y; R.burst(x + Math.cos(t) * 0.62 * (pr.radius || 3), 1.6, z + Math.sin(t) * 0.62 * (pr.radius || 3), { count: 1, color: 0xffe08a, speed: 0.6, up: 0.4, gravity: 0, life: 0.35, size: 1 }); }
  } else if (fx === 'chainshot') {
    m.position.set(x, 1.1, z);
    m.rotation.y += 0.45;
  } else if (fx === 'patch') {
    m.position.set(x, 0.3, z); m.rotation.y += 0.03;
  } else if (fx === 'knife') {
    m.position.set(x, 1.25, z);
    if (moved) m.rotation.y = -a;
  } else m.position.set(x, 1.2, z);
}

/** Where the hero who owns a shot is drawn (yours, or a friend's). */
function ownerPos(R, pid) {
  const v = R.allyViews && R.allyViews.get(pid);
  if (v && v.model && v.model.group) return v.model.group.position;
  return R.hero && R.hero.group ? R.hero.group.position : { x: 0, z: 0 };
}
function foePos(R, world, id) {
  const v = R.views && R.views.get(id);
  if (v && v.group) return v.group.position;
  const e = world && world.enemies && world.enemies.find((q) => q.id === id);
  return e ? { x: e.x, z: e.z } : null;
}

/**
 * (1.36.3) The marks signature skills leave on enemies, drawn every frame from the enemies themselves (so a server's
 * copy shows them too): a Rime Brand's snowflake under its bearer, and a Chain Shot's chain from one to the next.
 */
export function sigMarks(R, world) {
  let V = R.sigMarkView;
  const foes = world && world.enemies ? world.enemies : [];
  let any = false;
  for (const e of foes) if (!e.dead && (e.brandT > 0 || e.linkT > 0 || e.woundN > 0 || e.iceT > 0)) { any = true; break; }
  if (!any) { if (V) V.group.visible = false; return; }
  if (!V) { V = R.sigMarkView = { group: new THREE.Group(), pool: { flake: [], link: [], wound: [], ice: [] } }; R.scene.add(V.group); }
  V.group.visible = true;
  const used = { flake: 0, link: 0, wound: 0, ice: 0 };
  const take = (k) => {
    let m = V.pool[k][used[k]];
    if (!m) {
      if (k === 'flake') {
        const frost = R.vfx && R.vfx.painted && R.vfx.painted.frost;
        if (frost) {
          // (1.74.11) Ko Ko: "no more drawn effects". Rime Brand's mark is the painted frost sigil (vfx's own, as its bursts
          // use), turning under the enemy, where a ring and three crossed bars were drawn
          if (!R.frostMarkMat) { R.frostMarkMat = new THREE.MeshBasicMaterial({ map: frost, color: 0xcfeeff, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }); R.frostMarkMat.userData.shared = true; }
          m = new THREE.Mesh(geo(R, 'frostmark', () => new THREE.PlaneGeometry(2.3, 2.3).rotateX(-Math.PI / 2)), R.frostMarkMat);
        } else {
          m = new THREE.Mesh(geo(R, 'aring2', () => new THREE.RingGeometry(0.9, 1, 40).rotateX(-Math.PI / 2)), mat(R, 0xbfe8ff, 0.9));
          for (let i = 0; i < 3; i++) { const b = new THREE.Mesh(geo(R, 'flakearm', () => new THREE.PlaneGeometry(1.8, 0.09).rotateX(-Math.PI / 2)), mat(R, 0xffffff, 0.85)); b.rotation.y = (i * Math.PI) / 3; m.add(b); }
        }
      } else if (k === 'wound') { // (1.43) an Open Wound: a thin white cut hanging over the enemy, one for each
        m = new THREE.Mesh(geo(R, 'woundcut', () => new THREE.PlaneGeometry(0.62, 0.07)), mat(R, 0xffffff, 0.95));
        m.add(new THREE.Mesh(geo(R, 'woundglow', () => new THREE.PlaneGeometry(0.8, 0.2)), mat(R, 0xff5a6a, 0.4)));
      } else if (k === 'ice') { // (1.43) Deep Freeze: held in ice
        // (2.21.0) Ko Ko, 23 December 2026: "i didn't like some hit effects like the ice effect on enemies, could be
        // better". Six ice spires as tall as the enemy leaned in over it, so a frozen pack was a row of blue crystal
        // heaps with nobody visible inside. Now the enemy itself is the frozen thing (the renderer turns it pale blue
        // while it is held): round its feet a low crown of thin shards (the frost woods' own ice, a third the height,
        // leaning out), the painted frost sigil turning slowly under it, and a little snow lifting off it.
        m = new THREE.Group();
        const frost = R.vfx && R.vfx.painted && R.vfx.painted.frost;
        if (frost) {
          if (!R.iceFloorMat) { R.iceFloorMat = new THREE.MeshBasicMaterial({ map: frost, color: 0xd8f2ff, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }); R.iceFloorMat.userData.shared = true; }
          const floor = new THREE.Mesh(geo(R, 'icefloor', () => new THREE.PlaneGeometry(1.9, 1.9).rotateX(-Math.PI / 2).translate(0, 0.04, 0)), R.iceFloorMat);
          floor.userData.turn = true; m.add(floor);
        }
        const crown = m;
        loadProp('icespire').then((P) => {
          if (!P) return;
          R.iceShellMat = skillIce(P);
          const k = 1 / Math.max(0.01, P.size.y);
          for (let i = 0; i < 7; i++) {
            const a = (i / 7) * Math.PI * 2 + 0.3, piv = new THREE.Group(), s = new THREE.Mesh(P.geometry, R.iceShellMat);
            const tall = 0.3 + ((i * 5) % 4) * 0.07; // (a third of the old spire, each a little different)
            s.scale.set(k * 0.42, k * tall, k * 0.42);
            piv.position.set(Math.cos(a) * 0.5, 0, Math.sin(a) * 0.5);
            piv.rotation.order = 'YXZ'; piv.rotation.set(-0.42, Math.PI / 2 - a + Math.PI, 0); // leaning out from the one held
            piv.add(s); crown.add(piv);
          }
        });
      } else {
        m = new THREE.Mesh(geo(R, 'linkbar2', () => new THREE.CylinderGeometry(0.045, 0.045, 1, 10).rotateZ(Math.PI / 2).translate(0.5, 0, 0)), lit(0xc8ccd6, 0.85)); // (1.74.12) Chain Shot's chain: lit steel, as the shot is, not a flat grey box
        m.add(new THREE.Mesh(geo(R, 'linkglow', () => new THREE.PlaneGeometry(1, 0.3).rotateX(-Math.PI / 2).translate(0.5, 0, 0)), mat(R, 0xffe9b0, 0.28)));
      }
      V.group.add(m); V.pool[k].push(m);
    }
    used[k]++; m.visible = true;
    return m;
  };
  const groups = new Map();
  for (const e of foes) {
    if (e.dead) continue;
    const q = foePos(R, world, e.id) || e;
    if (e.brandT > 0) { const m = take('flake'); m.position.set(q.x, 0.1, q.z); m.rotation.y = R.time * 1.6; m.scale.setScalar((e.radius || 0.6) + 0.55 + 0.08 * Math.sin(R.time * 6)); }
    if (e.woundN > 0) for (let i = 0; i < Math.min(5, e.woundN); i++) { const m = take('wound'); m.position.set(q.x + (i - (e.woundN - 1) / 2) * 0.34, 2.3 + (e.radius || 0.6) * 0.9, q.z); m.rotation.set(0, R.camera ? Math.atan2(R.camera.position.x - q.x, R.camera.position.z - q.z) : 0, 0.9); }
    if (e.iceT > 0) {
      const m = take('ice'), w = ((e.radius || 0.6) * 2 + 0.5); m.position.set(q.x, 0, q.z); m.scale.set(w, w * 0.95, w); m.rotation.y = 0.4;
      for (const c of m.children) if (c.userData.turn) c.rotation.y = R.time * 0.5;
      if (R.vfx && Math.random() < 0.1) R.vfx.emit({ x: q.x, y: 0.5 + Math.random() * 1.2, z: q.z, n: 1, frame: 4 /* F.SNOW */, color: 0xffffff, color2: 0x9fdcff, size: 0.26, life: 0.9, speed: 0.5, up: 1.4, spread: (e.radius || 0.6) + 0.2 }); // (2.21.0) snow lifting off it
    }
    if (e.linkT > 0) { const g = groups.get(e.linkG) || []; g.push({ id: e.id, x: q.x, z: q.z }); groups.set(e.linkG, g); }
  }
  for (const g of groups.values()) {
    g.sort((a, b) => a.id - b.id);
    for (let i = 1; i < g.length; i++) {
      const a = g[i - 1], b = g[i], m = take('link');
      m.position.set(a.x, 0.95, a.z);
      m.rotation.y = -Math.atan2(b.z - a.z, b.x - a.x);
      m.scale.set(Math.max(0.1, Math.hypot(b.x - a.x, b.z - a.z)), 1, 1);
    }
  }
  for (const k in V.pool) for (let i = used[k]; i < V.pool[k].length; i++) V.pool[k][i].visible = false;
}

/** What a `sig` event draws. */
/** (2.11.0) Threefold Sigil's colour by element. */
export const SIGIL_COL = { fire: 0xff7a3a, ice: 0x9fd8ff, ley: 0xb48cff, arcane: 0xd8c8ff };
export function sigEvent(R, ev, S) {
  if (PATH_SIGS.has(ev.sig)) { menderPathSig(R, ev); return; } // sim/menderkit.js
  const c = SIG_COLOR[ev.sig] || 0xffffff, ring = R.ringGeo(), rect = R.rectGeo(), disc = R.discGeo();
  const band = (x, z, dir, len, w, o = {}) => R.flash(rect, { x, z, y: o.y ?? 0.12, dir, color: o.color ?? c, sx: len, sz: w, dur: o.dur ?? 0.3, opacity: o.opacity ?? 0.85 });
  const circ = (x, z, from, to, o = {}) => R.flash(ring, { x, z, y: o.y ?? 0.12, color: o.color ?? c, from, to, dur: o.dur ?? 0.35, opacity: o.opacity ?? 0.9 });
  const puff = (x, z, n, o = {}) => R.burst(x, o.y ?? 1.1, z, { count: n, color: o.color ?? c, speed: o.speed ?? 6, up: o.up ?? 3, life: o.life ?? 0.45, size: o.size ?? 1.2, gravity: o.gravity ?? 10 });
  const k = ev.k;
  // ---- (1.44) flow: a heavy blow's wind-up, the recoil, a chain or a cancel, a feint (any skill)
  if (k === 'wind') { circ(ev.x, ev.z, 2.8, 0.5, { dur: ev.secs, color: 0xffffff, opacity: 0.95 }); circ(ev.x, ev.z, 1.9, 0.5, { dur: ev.secs }); band(ev.x, ev.z, ev.dir, ev.len, 0.9, { dur: ev.secs, opacity: 0.22 }); band(ev.x, ev.z, ev.dir, ev.len, 0.08, { dur: ev.secs, opacity: 0.9, y: 0.14 }); return; }
  if (k === 'recoil') { const d = Math.atan2(ev.z - ev.tz, ev.x - ev.tx), L = Math.hypot(ev.x - ev.tx, ev.z - ev.tz); band(ev.tx, ev.tz, d, L, 0.7, { dur: 0.3, opacity: 0.3, color: 0xffffff }); for (const s of [0.3, -0.3]) band(ev.tx - Math.sin(d) * s, ev.tz + Math.cos(d) * s, d, L, 0.06, { dur: 0.35, opacity: 0.8, color: 0xffffff, y: 0.5 }); puff(ev.x, ev.z, 12, { y: 0.25, color: 0xd8d0c0, speed: 5, up: 2 }); return; }
  if (k === 'flow') { const col = ev.chain ? 0xffe27a : 0xffffff; circ(ev.x, ev.z, 0.4, 2.4, { dur: 0.22, color: col }); circ(ev.x, ev.z, 0.3, 1.5, { dur: 0.3, color: col, y: 1.2 }); puff(ev.x, ev.z, 8, { y: 1.3, color: col, speed: 4, up: 2, life: 0.3 }); return; }
  if (k === 'feint') { puff(ev.x, ev.z, 8, { y: 1.2, color: 0xb0b0b0, speed: 2.5, up: 1.5 }); return; }
  switch (ev.sig) {
    case 'peal': case 'lantern': case 'farbell': case 'kindly': case 'secondwind': case 'evensong': menderSig(R, ev); break; // sim/mender.js
    // ---- (1.43) the twelve of sim/signature2.js
    case 'trance': // (1.69) Blood Frenzy: nothing drawn. A red sigil as it wakes, blood off what he strikes, and the fall: cracked, scorched ground
      try {
        if (k === 'cast' && ev.leap) { R.vfx.slash({ x0: ev.x, z0: ev.z, x1: ev.tx, z1: ev.tz, y: 1.6, width: 1.3, color: 0xffd0c0, color2: 0xc01a10, dur: 0.3, draw: 0.2 }); puff(ev.x, ev.z, 12, { y: 0.4, color: 0x8a7a6a, speed: 4, up: 3 }); }
        else if (k === 'cast') { R.vfx.decal({ x: ev.x, z: ev.z, kind: 'sigil', size: 5, color: 0xff3a2a, dur: 1.4, spin: 1.2 }); puff(ev.x, ev.z, 18, { y: 1.2, speed: 4, up: 5 }); }
        else if (k === 'beat') { puff(ev.x, ev.z, 5 + ev.n, { y: 1.2, color: 0xd01a12, speed: 4 + ev.n * 0.3, up: 3, life: 0.4 }); }
        else if (k === 'burst') {
          const big = 0.6 + 0.4 * Math.min(1, (ev.stacks || 0) / 12);
          R.vfx.impact({ x: ev.x, z: ev.z, radius: ev.radius * big, color: 0xff5a3a, color2: 0xb0140e, kind: 'crack', dust: true });
          R.vfx.decal({ x: ev.x, z: ev.z, kind: 'crack', size: ev.radius * 2.2 * big, color: 0xff3a1a, dur: 2 });
          R.vfx.decal({ x: ev.x, z: ev.z, kind: 'scorch', size: ev.radius * 1.6 * big, color: 0x3a0a08, dur: 2.6 });
          puff(ev.x, ev.z, 30 + 2 * (ev.stacks || 0), { speed: 9, up: 7 });
          R.shake = Math.max(R.shake || 0, 0.35 + 0.4 * big);
        }
      } catch { /* an effect is never worth a frame */ }
      break;
    case 'brace': {
      const wall = (dur, o, col) => { const n = 7, st = ev.arc / n; for (let i = 0; i < n; i++) { const t = ev.dir - ev.arc / 2 + i * st; band(ev.x + Math.cos(t) * ev.radius, ev.z + Math.sin(t) * ev.radius, t + st / 2 + Math.PI / 2, 2 * ev.radius * Math.sin(st / 2) + 0.05, 0.5, { dur, opacity: o, color: col, y: 0.14 }); band(ev.x + Math.cos(t) * ev.radius, ev.z + Math.sin(t) * ev.radius, t + st / 2 + Math.PI / 2, 2 * ev.radius * Math.sin(st / 2) + 0.05, 0.12, { dur, opacity: 1, color: 0xffffff, y: 1.3 }); } };
      if (k === 'hold') { wall(0.3, 0.45 + 0.06 * (ev.stored || 0), ev.stored >= 4 ? 0xfff6d0 : c); R.flash(disc, { x: ev.x, z: ev.z, y: 0.09, color: c, from: ev.radius, to: ev.radius, dur: 0.3, opacity: 0.05 }); }
      else if (k === 'hop') { circ(ev.x, ev.z, 0.2, 1.1, { dur: 0.2, color: 0xffffff }); puff(ev.x, ev.z, 8, { speed: 5, up: 2, life: 0.3 }); }
      else if (k === 'strike') { for (let i = -3; i <= 3; i++) band(ev.x, ev.z, ev.dir + (i * ev.arc) / 7, ev.radius, 0.7, { dur: 0.3, opacity: 0.4 }); for (const r of [0.45, 0.75, 1]) { const n = 7, st = ev.arc / n; for (let i = 0; i < n; i++) { const t = ev.dir - ev.arc / 2 + i * st; band(ev.x + Math.cos(t) * ev.radius * r, ev.z + Math.sin(t) * ev.radius * r, t + st / 2 + Math.PI / 2, 2 * ev.radius * r * Math.sin(st / 2) + 0.05, 0.2, { dur: 0.2 + r * 0.25, color: 0xffffff, opacity: 0.9 }); } } puff(ev.x + Math.cos(ev.dir) * 2, ev.z + Math.sin(ev.dir) * 2, 20 + 4 * (ev.stored || 0), { speed: 9, up: 4 }); R.shake = Math.max(R.shake || 0, 0.1 + 0.015 * (ev.stored || 0)); }
      break;
    }
    case 'moons': // (2.15.4) Hundred Moons: a pale ring where he vanishes, crescents crossing it, a burst as the blade goes home
      if (k === 'cast') { circ(ev.x, ev.z, 0.4, ev.radius, { dur: 0.3, color: 0xffffff }); circ(ev.x, ev.z, ev.radius, ev.radius, { dur: ev.dur, opacity: 0.35, color: 0xd8e4ff }); puff(ev.x, ev.z, 18, { y: 1, speed: 3, up: 2, gravity: 0 }); }
      else if (k === 'cut') { const d = ev.dir || 0; band(ev.x - Math.cos(d) * ev.radius, ev.z - Math.sin(d) * ev.radius, d, ev.radius * 2, 0.1, { y: 1.1, color: 0xffffff, dur: 0.14, opacity: 0.95 }); band(ev.x - Math.cos(d) * ev.radius, ev.z - Math.sin(d) * ev.radius, d, ev.radius * 2, 0.55, { y: 1.05, dur: 0.2, opacity: 0.3 }); }
      else if (k === 'burst') { circ(ev.x, ev.z, 0.3, ev.radius * 1.1, { dur: 0.35, color: 0xffffff }); circ(ev.x, ev.z, ev.radius, 0.5, { dur: 0.4, color: 0x9fc0ff, opacity: 0.7 }); puff(ev.x, ev.z, 30, { y: 1.2, speed: 7, up: 2, gravity: 2 }); }
      break;
    case 'wounds':
      if (k === 'cast') { circ(ev.x, ev.z, 3.2, 0.5, { dur: ev.delay, opacity: 0.9 }); circ(ev.x, ev.z, 1.6, 0.5, { dur: ev.delay, color: 0x9fc0ff, opacity: 0.6 }); }
      else if (k === 'after') { circ(ev.x, ev.z, 0.3, 2.2, { dur: 0.22 }); for (const [x, z, n] of ev.pts || []) { for (let i = 0; i < n; i++) { const t = 0.5 + i * 1.3; band(x - Math.cos(t) * 1.5, z - Math.sin(t) * 1.5, t, 3, 0.1, { y: 1.1, color: 0xffffff, dur: 0.3, opacity: 1 }); band(x - Math.cos(t) * 1.5, z - Math.sin(t) * 1.5, t, 3, 0.45, { y: 1.0, color: 0xff3a4a, dur: 0.4, opacity: 0.45 }); } puff(x, z, 6 + 5 * n, { color: 0xff3a4a, speed: 5, up: 4 }); if (n >= 5) circ(x, z, 0.3, 2.4, { dur: 0.35 }); } if ((ev.most || 0) >= 3) R.shake = Math.max(R.shake || 0, 0.1); }
      break;
    case 'draw':
      if (k === 'shot') { band(ev.x, ev.z, ev.dir, ev.len, 0.08, { y: 1.2, color: 0xffffff, dur: 0.12, opacity: 0.95 }); band(ev.x, ev.z, ev.dir, ev.len, 0.3, { y: 1.15, dur: 0.16, opacity: 0.35 }); } // (2.15.0) a quick arrow while drawn
      else if (k === 'hold') { band(ev.x, ev.z, ev.dir, ev.len, ev.w, { dur: 0.26, opacity: ev.full ? 0.3 : 0.16, color: ev.full ? 0xfff6d0 : c }); band(ev.x, ev.z, ev.dir, ev.len, 0.07, { dur: 0.26, opacity: 0.9, y: 0.14, color: ev.full ? 0xffffff : c }); if (ev.full) circ(ev.x, ev.z, 1.4, 0.5, { dur: 0.25, color: 0xffffff }); }
      else if (k === 'strike') { band(ev.x, ev.z, ev.dir, ev.len, ev.w * (ev.full ? 1.6 : 1), { dur: 0.35, opacity: 0.6 }); band(ev.x, ev.z, ev.dir, ev.len, 0.2, { y: 1.2, color: 0xffffff, dur: 0.3, opacity: 1 }); const ex = ev.x + Math.cos(ev.dir) * ev.len, ez = ev.z + Math.sin(ev.dir) * ev.len; circ(ex, ez, 0.3, ev.full ? 3 : 1.6, { dur: 0.3 }); puff(ex, ez, ev.full ? 30 : 12, { speed: 7, up: 4 }); if (ev.full) R.shake = Math.max(R.shake || 0, 0.16); }
      break;
    case 'stream': // (2.37.0) Kestrel: up on a burst of air, arrows straight down on the way over (the landing is its impact, skillfx.js)
      if (R.vfx && k === 'cast') { burstOfAir(R.vfx, { x: ev.x, z: ev.z, radius: 2.6, up: 1.6 }); gust(R.vfx, { x: ev.x, z: ev.z, dir: Math.atan2(ev.tz - ev.z, ev.tx - ev.x), len: Math.max(2, Math.hypot(ev.tx - ev.x, ev.tz - ev.z)), width: 1.6, y: 2.6 }); }
      else if (R.vfx && k === 'shot') diveArrow(R.vfx, ev);
      break;
    case 'lane': // (2.37.0) the twister: what it lifts, and when it lets go
      if (R.vfx && k === 'grab') R.vfx.emit({ x: ev.x, y: R.vfx.h(ev.x, ev.z) + 0.6, z: ev.z, n: 8, frame: VF.WISP, color: 0xf2fffb, color2: 0x4fe0c0, size: 0.5, life: 0.35, speed: 4, up: 6, stretch: 2, drag: 2 });
      else if (R.vfx && k === 'burst') { burstOfAir(R.vfx, { x: ev.x, z: ev.z, radius: ev.radius, up: 1.5 }); R.shake = Math.max(R.shake || 0, 0.22); }
      break;
    case 'uproot':
      if (k === 'cast') { for (const [fx, fz, tx, tz] of ev.pts || []) { band(fx, fz, Math.atan2(tz - fz, tx - fx), Math.hypot(tx - fx, tz - fz), 0.14, { y: 1.6, dur: ev.flight, color: 0xd6ffd8, opacity: 0.9 }); puff(fx, fz, 12, { y: 0.2, color: 0x7a5a38, speed: 4, up: 6 }); circ(tx, tz, 2.6, 0.4, { dur: ev.flight, opacity: 0.8 }); } }
      else if (k === 'land') { circ(ev.x, ev.z, 0.3, ev.radius, { dur: 0.35 }); R.flash(disc, { x: ev.x, z: ev.z, y: 0.1, color: 0x3f7a3a, from: ev.radius * 0.4, to: ev.radius, dur: 0.4, opacity: 0.5 }); puff(ev.x, ev.z, 18, { y: 0.2, color: 0x7a5a38, speed: 6, up: 7 }); puff(ev.x, ev.z, 8, { y: 0.6, color: 0xb8ffb0, speed: 2, up: 5 }); R.shake = Math.max(R.shake || 0, 0.07); }
      break;
    case 'hush':
      if (k === 'cast') band(ev.x, ev.z, ev.dir, ev.len, 0.06, { dur: 0.16, opacity: 0.5, y: 1.2 });
      else if (k === 'hop') { circ(ev.x, ev.z, 0.2, 1.6, { dur: 0.22, color: 0xffffff }); circ(ev.x, ev.z, 1.5, 1.5, { dur: ev.secs, opacity: 0.55 }); for (const t of [0.6, 2.2]) band(ev.x - Math.cos(t) * 1.2, ev.z - Math.sin(t) * 1.2, t, 2.4, 0.09, { y: 1.5, color: 0xffffff, dur: 0.25, opacity: 1 }); puff(ev.x, ev.z, 12, { speed: 5, up: 3 }); }
      else if (k === 'ready') { circ(ev.x, ev.z, 1.6, 0.4, { dur: 0.25, color: 0xffffff }); puff(ev.x, ev.z, 8, { y: 1.4, speed: 2, up: 3, gravity: -1 }); }
      break;
    case 'eclipse':
      if (k === 'strike') { band(ev.x, ev.z, ev.dir, ev.len, S2.eclipse.width, { dur: 0.4, opacity: 0.5, color: 0x2a1a5a }); band(ev.x, ev.z, ev.dir, ev.len, S2.eclipse.width * 0.5, { dur: 0.3, opacity: 0.55 }); band(ev.x, ev.z, ev.dir, ev.len, 0.16, { y: 1.1, color: 0xffffff, dur: 0.3, opacity: 1 }); for (const [x, z] of [[ev.x, ev.z], [ev.tx, ev.tz]]) { circ(x, z, 1.8, 0.3, { dur: 0.3, color: 0xffffff }); R.flash(disc, { x, z, y: 0.1, color: 0x120a2a, from: 1.3, to: 0.2, dur: 0.45, opacity: 0.8 }); puff(x, z, 16, { color: 0x6a4ae0, speed: 4, up: 4 }); } R.shake = Math.max(R.shake || 0, 0.08); }
      break;
    case 'double':
      if (k === 'mark') { for (const r of [1.1, 1.7]) circ(ev.x, ev.z, r, r, { dur: 0.6, opacity: 0.8 }); puff(ev.x, ev.z, 12, { y: 1.8, speed: 2.5, up: 4 }); }
      else if (k === 'hop') { circ(ev.x, ev.z, 0.4, 2.4, { dur: 0.3 }); puff(ev.x, ev.z, 16, { y: 1.6, speed: 5, up: 5 }); }
      else if (k === 'miss') puff(ev.x, ev.z, 10, { y: 1.6, color: 0x8a8a8a, speed: 2, up: 2 });
      else if (k === 'after') circ(ev.x, ev.z, 2.2, 0.5, { dur: 0.22, color: 0xffffff });
      break;
    case 'backdraft':
      if (k === 'mark') { circ(ev.tx, ev.tz, ev.radius, ev.radius, { dur: ev.delay, opacity: 0.9 }); circ(ev.tx, ev.tz, ev.radius, 0.4, { dur: ev.delay, color: 0xffe9a0 }); for (const [x, z] of ev.pts || []) { const d = Math.atan2(ev.tz - z, ev.tx - x), L = Math.hypot(ev.tx - x, ev.tz - z); band(x, z, d, L, 0.5, { dur: ev.delay, opacity: 0.45 }); band(x, z, d, L, 0.12, { y: 0.6, dur: ev.delay, color: 0xfff0b0, opacity: 1 }); puff(x, z, 10, { y: 0.3, speed: 3, up: 4 }); } }
      else if (k === 'burst') { circ(ev.x, ev.z, 0.4, ev.radius, { dur: 0.4, color: 0xffffff }); circ(ev.x, ev.z, 0.2, ev.radius * 0.8, { dur: 0.5 }); R.flash(disc, { x: ev.x, z: ev.z, y: 0.1, color: 0xff5a1a, from: ev.radius * 0.3, to: ev.radius, dur: 0.5, opacity: 0.65 }); puff(ev.x, ev.z, 34 + 10 * (ev.fires || 0), { speed: 8, up: 10 + 2 * (ev.fires || 0) }); puff(ev.x, ev.z, 14, { color: 0xffe9a0, speed: 4, up: 14 }); R.shake = Math.max(R.shake || 0, 0.12 + 0.03 * (ev.fires || 0)); }
      break;
    case 'freeze':
      if (k === 'cast') { circ(ev.tx, ev.tz, 2.6, 0.6, { dur: 0.25, color: 0xffffff }); circ(ev.tx, ev.tz, 1.7, 1.7, { dur: ev.secs, opacity: 0.6 }); puff(ev.tx, ev.tz, 20, { color: 0xeaf8ff, speed: 4, up: 3 }); }
      else if (k === 'hop') { band(ev.x, ev.z, Math.atan2(ev.tz - ev.z, ev.tx - ev.x), Math.hypot(ev.tx - ev.x, ev.tz - ev.z), 0.14, { y: 1.2, color: 0xffffff, dur: 0.2, opacity: 1 }); puff(ev.tx, ev.tz, 8, { speed: 5, up: 2 }); puff(ev.x, ev.z, 5, { color: 0xffffff, speed: 3, up: 2, life: 0.25 }); }
      else if (k === 'burst') { circ(ev.x, ev.z, 0.3, ev.radius, { color: 0xffffff, dur: 0.3 }); circ(ev.x, ev.z, 0.2, ev.radius * 0.7, { dur: 0.42 }); R.flash(disc, { x: ev.x, z: ev.z, y: 0.1, color: 0x8fd0ff, from: ev.radius * 0.4, to: ev.radius, dur: 0.45, opacity: 0.55 }); puff(ev.x, ev.z, 44, { speed: 9, up: 6 }); R.shake = Math.max(R.shake || 0, 0.13); }
      break;
    case 'fan':
      if (k === 'tongue') {
        // (1.51) in the subclass's element: fire, ice or ley
        const E = { fire: [0xff6a1a, 0xffb040, 0xfff0b0, 0xff8a2a, 0xffe9a0, 0xff5a1a], ice: [0x6fb8e8, 0xbfe8ff, 0xffffff, 0xbfe8ff, 0xffffff, 0x8fd0ff], ley: [0x6a4ae0, 0xb48cff, 0xffffff, 0xc9a8ff, 0xf0e6ff, 0x7a4ae0] }[ev.el] || null, C = E || [0xff6a1a, 0xffb040, 0xfff0b0, 0xff8a2a, 0xffe9a0, 0xff5a1a];
        band(ev.x, ev.z, ev.dir, ev.len, 1.3, { dur: 0.32, opacity: 0.5, color: C[0] }); band(ev.x, ev.z, ev.dir, ev.len, 0.5, { dur: 0.26, opacity: 0.75, color: C[1], y: 0.5 }); band(ev.x, ev.z, ev.dir, ev.len, 0.14, { y: 1.0, dur: 0.2, color: C[2], opacity: 1 });
        for (const f of [0.35, 0.7, 1]) puff(ev.x + Math.cos(ev.dir) * ev.len * f, ev.z + Math.sin(ev.dir) * ev.len * f, 6, { y: 0.5, color: f === 1 ? C[4] : C[3], speed: 3, up: ev.el === 'ice' ? 2 : 5, life: 0.4 });
        circ(ev.tx, ev.tz, 0.3, ev.radius, { dur: 0.25, color: C[3] }); R.flash(disc, { x: ev.tx, z: ev.tz, y: 0.09, color: C[5], from: ev.radius, to: ev.radius, dur: ev.lasts, opacity: 0.22 });
      }
      break;
    case 'circle2':
      if (k === 'cast') { circ(ev.tx, ev.tz, 0.3, ev.radius, { dur: 0.3, color: 0xffffff }); circ(ev.tx, ev.tz, ev.radius, ev.radius, { dur: ev.lasts, opacity: 0.9 }); circ(ev.tx, ev.tz, ev.radius * 0.6, ev.radius * 0.6, { dur: ev.lasts, opacity: 0.45, color: 0xffffff }); R.flash(disc, { x: ev.tx, z: ev.tz, y: 0.09, color: 0x7a4ae0, from: ev.radius, to: ev.radius, dur: ev.lasts, opacity: 0.16 }); }
      else if (k === 'beat') { const d = Math.atan2(ev.tz - ev.z, ev.tx - ev.x), L = Math.hypot(ev.tx - ev.x, ev.tz - ev.z); band(ev.x, ev.z, d, L, ev.w, { dur: 0.5, opacity: 0.3 }); band(ev.x, ev.z, d, L, 0.14, { y: 0.5, dur: 0.5, color: 0xffffff, opacity: 0.95 }); if (ev.n > 0) puff(ev.x + Math.cos(d) * L * 0.5, ev.z + Math.sin(d) * L * 0.5, 6, { speed: 3, up: 3 }); }
      break;
    case 'crescent':
      if (k === 'burst') { circ(ev.x, ev.z, 0.4, ev.radius); R.flash(disc, { x: ev.x, z: ev.z, y: 0.1, color: 0x5a7aff, from: ev.radius, to: ev.radius, dur: 0.3, opacity: 0.35 }); puff(ev.x, ev.z, 22, { color: 0xffffff }); }
      break;
    case 'returning':
      if (k === 'cast') R.flash(R.sectorGeo(S.returning.arc), { x: ev.x, z: ev.z, y: 0.12, dir: ev.dir, color: c, from: 1.5, to: S.returning.reach, dur: 0.25, opacity: 0.3 });
      break;
    case 'xmark': {
      const X = (dur, opacity, w, color) => { for (const t of [Math.PI / 4, -Math.PI / 4]) { const d = ev.dir + t, L = ev.len || S.xmark.len; band((ev.tx ?? ev.x) - Math.cos(d) * L / 2, (ev.tz ?? ev.z) - Math.sin(d) * L / 2, d, L, w, { dur, opacity, color }); } };
      if (k === 'mark') {
        // the X, marked: two dark-red lanes drawn on the ground, a red sigil turning under them, the ring closing as it comes
        X(ev.delay, 0.55, S.xmark.width, 0xc01a30); X(ev.delay, 0.9, 0.1, 0xffc0c6); circ(ev.tx, ev.tz, 3.2, 0.5, { dur: ev.delay, opacity: 0.95 });
        try { R.vfx.decal({ x: ev.tx ?? ev.x, z: ev.tz ?? ev.z, kind: 'sigil', size: (ev.len || S.xmark.len) * 0.75, color: 0xff2a40, dur: ev.delay + 0.2, spin: 2.2, alpha: 0.7 }); } catch { /* never worth a frame */ }
      } else if (k === 'strike') {
        // (1.74) Ko Ko: "the assassin death cross skill animation could look much better than the drawn shape". It falls as
        // two blades of light, one and then the other across it, each with its spray of sparks; the ground cracks under
        // the crossing and red embers rise; a kill below a quarter of its health is a white flash and wisps going up
        const cx = ev.tx ?? ev.x, cz = ev.tz ?? ev.z, L = ev.len || S.xmark.len;
        try {
          [Math.PI / 4, -Math.PI / 4].forEach((t, i) => R.later(i * 0.07, () => {
            const d = ev.dir + t, x0 = cx - Math.cos(d) * L / 2, z0 = cz - Math.sin(d) * L / 2, x1 = cx + Math.cos(d) * L / 2, z1 = cz + Math.sin(d) * L / 2;
            R.vfx.slash({ x0, z0, x1, z1, y: 1.15, width: 0.85, color: 0xffffff, color2: 0xff1a38, dur: 0.42, draw: 0.28 });
            R.vfx.slash({ x0, z0, x1, z1, y: 0.16, width: 0.32, color: 0xffb0b8, color2: 0xc0102a, dur: 0.7, draw: 0.2 }); // the cut left on the ground
            for (let j = 0; j < 9; j++) { const k2 = (j + 0.5) / 9, px = x0 + (x1 - x0) * k2, pz = z0 + (z1 - z0) * k2; R.vfx.emit({ x: px, y: 1.1, z: pz, n: 2, frame: 1, color: 0xffffff, color2: 0xff2a40, size: 0.3, size1: 0.05, life: 0.45, speed: 5, up: 2, dir: d + (j % 2 ? 1.57 : -1.57), cone: 0.6, stretch: 1.8, drag: 2, grav: 6 }); }
          }));
          R.later(0.12, () => {
            R.vfx.decal({ x: cx, z: cz, kind: 'crack', size: L * 0.9, color: 0xff3a4a, dur: 1.6, alpha: 0.85 });
            R.vfx.emit({ x: cx, y: 0.6, z: cz, n: 22, frame: 10, color: 0xff6a5a, color2: 0x8a0a1a, size: 0.35, size1: 0.08, life: 1.1, speed: 2, up: 3.5, grav: -0.5, drag: 1 });
            R.vfx.emit({ x: cx, y: 1.1, z: cz, n: 1, frame: 0, color: 0xff3a4a, size: L * 0.55, size1: L * 0.8, life: 0.18, alpha: 0.6, always: true });
            R.shake = Math.max(R.shake || 0, 0.22);
          });
          if (ev.kills > 0) R.later(0.18, () => { R.vfx.ring({ x: cx, z: cz, r0: 0.5, r1: 4.8, color: 0xffffff, dur: 0.45, thick: 0.12 }); R.vfx.emit({ x: cx, y: 1, z: cz, n: 14 * Math.min(3, ev.kills), frame: 14, color: 0xffffff, color2: 0xb0a0ff, size: 0.6, size1: 0.2, life: 1.4, speed: 1.2, up: 4, grav: -1.5, swirl: 1.5 }); R.vfx.emit({ x: cx, y: 1.2, z: cz, n: 1, frame: 0, color: 0xffffff, size: 6, size1: 8, life: 0.18, always: true }); });
        } catch { X(0.28, 1, S.xmark.width * 0.7, 0xffffff); X(0.4, 0.9, S.xmark.width, 0xff2a40); }
        puff(cx, cz, 18, { speed: 9, up: 4 });
      }
      break;
    }
    case 'phantom':
      if (k === 'cast') { band(ev.x, ev.z, ev.dir, Math.hypot(ev.tx - ev.x, ev.tz - ev.z), 0.5, { y: 1.0, color: 0xd7c8ff }); circ(ev.x, ev.z, 0.9, 0.9, { dur: ev.after, opacity: 0.9 }); R.flash(disc, { x: ev.x, z: ev.z, y: 0.1, color: 0x3a2a66, from: 0.9, to: 0.9, dur: ev.after, opacity: 0.55, additive: false }); puff(ev.x, ev.z, 10, { speed: 2, up: 2, gravity: 0 }); }
      else if (k === 'after') { const L = Math.hypot(ev.tx - ev.x, ev.tz - ev.z); band(ev.x, ev.z, ev.dir, L, S.phantom.width, { color: 0x6a4ad8, opacity: 0.6, dur: 0.35 }); band(ev.x, ev.z, ev.dir, L, 0.35, { y: 1.0, color: 0xffffff, dur: 0.25 }); for (let i = 0; i <= 5; i++) puff(lerp(ev.x, ev.tx, i / 5), lerp(ev.z, ev.tz, i / 5), 4, { speed: 2.5, up: 2 }); circ(ev.tx, ev.tz, 0.4, 1.6); }
      break;
    case 'sheathe':
      if (k === 'cast') band(ev.x, ev.z, ev.dir, Math.hypot(ev.tx - ev.x, ev.tz - ev.z), 0.3, { y: 1.0, color: 0xffffff, dur: 0.22 });
      else if (k === 'wound') { for (const t of [0.6, -0.6]) band(ev.x - Math.cos(t) * 1.3, ev.z - Math.sin(t) * 1.3, t, 2.6, 0.14, { y: 1.1, color: 0xffffff, dur: 0.3, opacity: 1 }); puff(ev.x, ev.z, 12, { color: 0xff5060, speed: 5, up: 3 }); }
      else if (k === 'after') circ(ev.tx, ev.tz, 1.6, 0.3, { color: 0xffffff, dur: 0.2 }); // the click of the blade going home
      break;
    case 'kick':
      if (k === 'crash') { circ(ev.x, ev.z, 0.3, 2, { color: 0xffffff, dur: 0.22 }); puff(ev.x, ev.z, 14, { speed: 7, up: 4 }); break; } // it struck someone on its way
      if (k === 'land') { circ(ev.x, ev.z, 0.4, ev.wall ? 3 : 2.2, { dur: 0.3 }); puff(ev.x, ev.z, ev.wall ? 22 : 12, { y: 0.3, color: 0xc9b89a, speed: 5, up: 4 }); break; }
      band(ev.tx, ev.tz, ev.dir, ev.len, S.kick.width, { opacity: 0.45, dur: 0.4 }); band(ev.tx, ev.tz, ev.dir, ev.len, 0.3, { y: 0.9, color: 0xffe0b0, dur: 0.3 });
      circ(ev.tx, ev.tz, 0.4, 2.4, { color: 0xffffff }); puff(ev.tx, ev.tz, 18, { speed: 8 });
      for (let i = 1; i <= 4; i++) R.later(i * 0.05, () => puff(ev.tx + Math.cos(ev.dir) * ev.len * i / 4, ev.tz + Math.sin(ev.dir) * ev.len * i / 4, 6, { speed: 3, up: 4, y: 0.3, color: 0xc9b89a }));
      break;
    case 'lifegift':
      circ(ev.x, ev.z, 0.6, ev.radius, { dur: 0.4 }); R.flash(disc, { x: ev.x, z: ev.z, y: 0.1, color: 0x2f7a3a, from: ev.radius, to: ev.radius, dur: 0.35, opacity: 0.3 });
      for (let i = 0; i < 10; i++) { const t = (i / 10) * Math.PI * 2; puff(ev.x + Math.cos(t) * ev.radius * 0.8, ev.z + Math.sin(t) * ev.radius * 0.8, 3, { speed: 2, up: 4, y: 0.2 }); }
      if (k === 'gift') { band(ev.x, ev.z, Math.atan2(ev.tz - ev.z, ev.tx - ev.x), Math.hypot(ev.tx - ev.x, ev.tz - ev.z), 0.35, { y: 1.1, color: 0xd6ffd8, dur: 0.5 }); circ(ev.tx, ev.tz, 2.2, 0.6, { dur: 0.5 }); puff(ev.tx, ev.tz, 18, { speed: 1.5, up: 6, gravity: -1, life: 0.8 }); puff(ev.x, ev.z, 8, { color: 0xff6a7a, speed: 2, up: 2 }); }
      break;
    case 'leywalk':
      if (k === 'sink') { circ(ev.x, ev.z, 2.6, 0.3, { dur: 0.35 }); R.flash(disc, { x: ev.x, z: ev.z, y: 0.1, color: 0x5a3ab0, from: 1.6, to: 0.2, dur: 0.4, opacity: 0.7 }); puff(ev.x, ev.z, 16, { speed: 3, up: 1, y: 0.2 }); }
      else if (k === 'erupt') { circ(ev.x, ev.z, 0.5, ev.radius, { dur: 0.4 }); circ(ev.x, ev.z, 0.3, ev.radius * 0.7, { color: 0xffffff, dur: 0.3 }); R.flash(disc, { x: ev.x, z: ev.z, y: 0.1, color: 0x7a4ae0, from: ev.radius, to: ev.radius, dur: 0.45, opacity: 0.45 }); puff(ev.x, ev.z, 40, { speed: 7, up: 12, y: 0.2 }); puff(ev.x, ev.z, 16, { color: 0xffffff, speed: 3, up: 14, y: 0.2 }); R.shake = Math.max(R.shake || 0, 0.25);
        // (2.34.0) Undertow: a fuller Breach is a bigger thing to see (ev.power: 0 at a tap, 1 after the whole time under):
        // a dark floor under the tear, more rings out to its edge, more thrown up, and the ground shakes harder
        const pw = Math.max(0, Math.min(1, ev.power || 0));
        if (pw > 0.15) {
          R.flash(disc, { x: ev.x, z: ev.z, y: 0.08, color: 0x140a2c, from: ev.radius * 0.4, to: ev.radius, dur: 0.5 + 0.4 * pw, opacity: 0.55 + 0.25 * pw });
          for (let i = 1; i <= 1 + Math.round(pw * 3); i++) circ(ev.x, ev.z, 0.4, ev.radius * (1 - 0.16 * i), { color: i % 2 ? 0xd9c2ff : 0x7a4ae0, dur: 0.35 + 0.1 * i });
          puff(ev.x, ev.z, Math.round(30 + 70 * pw), { speed: 6 + 6 * pw, up: 12 + 10 * pw, y: 0.2 });
          puff(ev.x, ev.z, Math.round(20 * pw), { color: 0xffffff, speed: 4 + 5 * pw, up: 16 + 8 * pw, y: 0.2 });
          R.shake = Math.max(R.shake || 0, 0.25 + 0.6 * pw);
        }
      }
      break;
    case 'bounce':
      // (1.74.21) a clang where the shield strikes (white sparks off steel, a short flash), and a glint as it comes
      // home to her arm; no flat rings on the ground
      if (k === 'hop') {
        if (R.vfx) {
          R.vfx.emit({ x: ev.x, y: 1.4, z: ev.z, n: 1, frame: 0, color: 0xffffff, color2: 0xffd27a, size: 2.2, size1: 0.4, life: 0.14, alpha: 0.85, always: true });
          R.vfx.emit({ x: ev.x, y: 1.4, z: ev.z, n: 16, frame: 1, color: 0xffffff, color2: 0xffb42a, size: 0.22, life: 0.32, speed: 11, up: 2, grav: 10, drag: 3, stretch: 3, always: true });
        }
        R.shake = Math.max(R.shake || 0, 0.12);
      } else if (k === 'catch' && R.vfx) R.vfx.emit({ x: ev.x, y: 1.3, z: ev.z, n: 8, frame: 1, color: 0xfff6dc, color2: 0xffc24a, size: 0.16, life: 0.25, speed: 5, up: 1, drag: 4, stretch: 2, always: true });
      break;
    case 'wheel':
      if (k === 'burst') { circ(ev.x, ev.z, 0.5, ev.radius, { dur: 0.4 }); R.flash(disc, { x: ev.x, z: ev.z, y: 0.1, color: 0xff5a1a, from: ev.radius * 0.4, to: ev.radius, dur: 0.45, opacity: 0.6 }); puff(ev.x, ev.z, 36, { speed: 8, up: 7 }); puff(ev.x, ev.z, 14, { color: 0xffe9a0, speed: 4, up: 10 }); }
      break;
    case 'skyfall':
      if (k === 'rain') { R.flash(rect, { x: ev.x, z: ev.z, y: 0.1, dir: 0, color: 0xfff6d0, sx: 0.18, sz: 0.18, dur: 0.16, opacity: 1 }); circ(ev.x, ev.z, 0.2, ev.radius, { dur: 0.25 }); puff(ev.x, ev.z, 6, { speed: 3, up: 2, gravity: 4 }); break; } // (2.15.4) the rain after it
      if (k === 'mark') { circ(ev.tx, ev.tz, ev.radius, ev.radius, { dur: ev.delay, opacity: 0.9 }); R.flash(disc, { x: ev.tx, z: ev.tz, y: 0.1, color: c, from: ev.eye, to: ev.eye, dur: ev.delay, opacity: 0.55 }); circ(ev.tx, ev.tz, ev.radius * 1.8, ev.eye, { dur: ev.delay, color: 0xffffff, opacity: 0.9 }); puff(ev.x, ev.z, 6, { speed: 1, up: 14, gravity: 0, life: 0.5 }); }
      else if (k === 'land') { R.flash(rect, { x: ev.x, z: ev.z, y: 0.1, dir: 0, color: 0xfff6d0, sx: 0.25, sz: 0.25, dur: 0.2, opacity: 1 }); circ(ev.x, ev.z, ev.eye, ev.radius, { dur: 0.35 }); circ(ev.x, ev.z, 0.2, ev.eye * 1.6, { color: 0xffffff, dur: 0.25 }); puff(ev.x, ev.z, 30, { speed: 7, up: 6 }); for (let i = 0; i < 6; i++) puff(ev.x, ev.z, 2, { y: 1 + i * 1.4, speed: 0.4, up: 0, gravity: 0, life: 0.25, color: 0xfff6d0 }); }
      break;
    case 'gyre':
      if (k === 'cast') { circ(ev.tx, ev.tz, 0.5, ev.radius, { dur: 0.35 }); puff(ev.tx, ev.tz, 14, { speed: 5, up: 1.5, gravity: 0, color: 0xd8fff6 }); }
      break;
    case 'totem':
      if (k === 'cast') { circ(ev.tx, ev.tz, 0.4, ev.radius, { dur: 0.45 }); puff(ev.tx, ev.tz, 16, { y: 0.3, speed: 3, up: 5, color: 0x8fe39a }); }
      else if (k === 'pulse') { circ(ev.x, ev.z, 0.6, ev.radius, { dur: 0.6, opacity: 0.7 }); if (ev.healed > 0) puff(ev.x, ev.z, 8, { y: 1.6, speed: 1.2, up: 3, gravity: -1, life: 0.7, color: 0xd6ffd8 }); }
      break;
    case 'mine':
      if (k === 'cast') band(ev.x, ev.z, ev.dir, ev.len, 0.14, { color: 0xffb070, dur: 0.3 });
      else if (k === 'burst') { circ(ev.x, ev.z, 0.3, ev.radius, { dur: 0.3 }); R.flash(disc, { x: ev.x, z: ev.z, y: 0.1, color: 0xff5a1a, from: ev.radius * 0.4, to: ev.radius, dur: 0.35, opacity: 0.6 }); puff(ev.x, ev.z, 20, { speed: 7, up: 6 }); puff(ev.x, ev.z, 8, { color: 0xffe9a0, speed: 3, up: 8 }); }
      break;
    case 'tether':
      if (k === 'cast') { circ(ev.tx, ev.tz, 1.6, 0.6, { dur: 0.3 }); if (ev.pair) { const d = Math.atan2(ev.bz - ev.tz, ev.bx - ev.tx), L = Math.hypot(ev.bx - ev.tx, ev.bz - ev.tz); band(ev.tx, ev.tz, d, L, 0.22, { y: 1.0, color: 0xffffff, dur: 0.35, opacity: 1 }); band(ev.tx, ev.tz, d, L, 0.7, { y: 0.14, color: 0x9a6aff, dur: 0.4, opacity: 0.5 }); circ(ev.bx, ev.bz, 1.6, 0.6, { dur: 0.3 }); } else { circ(ev.tx, ev.tz, 0.4, 1.8, { dur: 0.4, color: 0xffffff }); puff(ev.tx, ev.tz, 10, { y: 0.3, speed: 2, up: 4 }); } band(ev.x, ev.z, Math.atan2(ev.tz - ev.z, ev.tx - ev.x), Math.hypot(ev.tx - ev.x, ev.tz - ev.z), 0.1, { y: 1.2, color: 0xc9a8ff, dur: 0.25 }); }
      else if (k === 'meet') { circ(ev.x, ev.z, 0.4, ev.radius, { dur: 0.35, color: 0xffffff }); R.flash(disc, { x: ev.x, z: ev.z, y: 0.1, color: 0x7a4ae0, from: ev.radius * 0.5, to: ev.radius, dur: 0.4, opacity: 0.5 }); puff(ev.x, ev.z, 28, { speed: 7, up: 7 }); R.shake = Math.max(R.shake || 0, 0.18); }
      else if (k === 'miss') puff(ev.tx, ev.tz, 6, { y: 0.4, speed: 2, up: 2 });
      break;
    case 'carry':
      if (k === 'cast') { band(ev.x, ev.z, ev.dir, ev.len, S.carry.width * 2, { opacity: 0.3, dur: 0.35 }); band(ev.x, ev.z, ev.dir, ev.len, 0.3, { y: 0.9, color: 0xffd0b0, dur: 0.3 }); }
      else if (k === 'grab') { circ(ev.x, ev.z, 0.3, 1.6, { color: 0xffffff, dur: 0.2 }); puff(ev.x, ev.z, 10, { speed: 6 }); }
      else if (k === 'slam') { circ(ev.x, ev.z, 0.4, ev.radius, { dur: 0.35 }); R.flash(disc, { x: ev.x, z: ev.z, y: 0.1, color: 0xb02a1a, from: ev.radius * 0.4, to: ev.radius, dur: 0.4, opacity: 0.5 }); puff(ev.x, ev.z, ev.wall ? 40 : 24, { y: 0.3, color: 0xc9b89a, speed: 7, up: 6 }); if (ev.wall) { circ(ev.x, ev.z, 0.3, ev.radius * 1.5, { color: 0xffffff, dur: 0.3 }); puff(ev.x, ev.z, 16, { color: 0xffffff, speed: 9, up: 3 }); } R.shake = Math.max(R.shake || 0, ev.wall ? 0.4 : 0.22); }
      break;
    case 'gather':
      if (k === 'mark') { circ(ev.tx, ev.tz, ev.radius, 0.6, { dur: ev.delay, opacity: 0.95 }); circ(ev.tx, ev.tz, ev.radius, ev.radius, { dur: ev.delay, opacity: 0.5 }); R.flash(disc, { x: ev.tx, z: ev.tz, y: 0.1, color: 0xffe9a8, from: ev.radius, to: ev.radius, dur: ev.delay, opacity: 0.12 }); }
      else if (k === 'pull') { for (let i = 0; i < 8; i++) { const t = (i / 8) * Math.PI * 2; band(ev.x + Math.cos(t) * ev.radius, ev.z + Math.sin(t) * ev.radius, t + Math.PI, ev.radius - 0.6, 0.14, { color: 0xfff6d0, dur: 0.3, y: 0.14 }); } circ(ev.x, ev.z, ev.radius, 0.5, { dur: 0.28, color: 0xffffff }); R.flash(disc, { x: ev.x, z: ev.z, y: 0.1, color: 0xffd25a, from: 2.4, to: 1.2, dur: 0.5, opacity: 0.55 }); puff(ev.x, ev.z, 26, { color: 0xfff0b0, speed: 2, up: 9, gravity: 2, life: 0.6 }); }
      break;
    case 'anchor':
      if (k === 'mark') { circ(ev.tx, ev.tz, 0.3, ev.radius, { dur: 0.25 }); circ(ev.tx, ev.tz, 0.9, 0.9, { dur: ev.lasts, opacity: 0.9, color: 0xffffff }); R.flash(disc, { x: ev.tx, z: ev.tz, y: 0.1, color: 0x9fc0ff, from: 0.9, to: 0.9, dur: ev.lasts, opacity: 0.35 }); band(ev.tx - 0.05, ev.tz, Math.PI / 2, 0.1, 0.1, { y: 0.1, dur: ev.lasts, color: 0xffffff, opacity: 1 }); puff(ev.tx, ev.tz, 10, { speed: 3, up: 3, color: 0xffffff }); for (let i = 1; i <= 6; i++) R.later((i * ev.lasts) / 7, () => puff(ev.tx, ev.tz, 3, { y: 0.9, speed: 0.6, up: 1.5, gravity: 0, life: 0.4, color: 0xdfe8ff })); }
      else if (k === 'strike') { const L = Math.hypot(ev.tx - ev.x, ev.tz - ev.z); band(ev.x, ev.z, ev.dir, L, S.anchor.width, { color: 0x8fb0ff, opacity: 0.5, dur: 0.3 }); band(ev.x, ev.z, ev.dir, L, 0.25, { y: 1.0, color: 0xffffff, dur: 0.28, opacity: 1 }); circ(ev.tx, ev.tz, 0.4, ev.radius, { dur: 0.3, color: 0xffffff }); puff(ev.tx, ev.tz, 24, { speed: 7, up: 5, color: 0xeaf4ff }); puff(ev.x, ev.z, 8, { speed: 2, up: 2, gravity: 0, color: 0x9fc0ff }); }
      break;
    case 'hound':
      if (k === 'strafe') strafeFx(R, ev);
      else if (k === 'burn') { if (R.vfx) R.vfx.emit({ x: ev.x, y: 0.9, z: ev.z, n: 3, frame: VF.FLAME, color: 0xfff0b0, color2: 0xff6a10, size: 0.7, size1: 0.1, life: 0.3, speed: 2.4, up: 2 }); }
      else if (k === 'bite') {
        puff(ev.x, ev.z, ev.big ? 9 : 5, { speed: ev.big ? 7 : 4, up: 2, life: 0.3 });
        if (R.vfx) { R.vfx.emit({ x: ev.x, y: 1.1, z: ev.z, n: ev.big ? 7 : 3, frame: VF.FLAME, color: 0xffd27a, color2: 0xff5a10, size: ev.big ? 1.1 : 0.6, size1: 0.1, life: 0.35, speed: ev.big ? 5 : 3, up: 1.5 }); if (ev.big) R.vfx.ring({ x: ev.x, z: ev.z, r0: 1, r1: 5, color: 0xffb040, dur: 0.3, thick: 0.08 }); }
      }
      break;
    case 'brand':
      if (k === 'mark') {
        // (1.45) Ko Ko: "icicles surrounding then flying into each other to deal dmg in circle": twelve stand on the rim...
        circ(ev.tx, ev.tz, ev.radius, ev.radius, { dur: ev.delay, opacity: 0.9 }); R.flash(disc, { x: ev.tx, z: ev.tz, y: 0.1, color: 0x6fb8e8, from: ev.radius, to: ev.radius, dur: ev.delay, opacity: 0.18 });
        for (let i = 0; i < 12; i++) { const t = (i * Math.PI) / 6, x = ev.tx + Math.cos(t) * ev.radius, z = ev.tz + Math.sin(t) * ev.radius; band(x, z, t + Math.PI, 1.1, 0.26, { y: 1.1, color: 0xeaf8ff, dur: ev.delay, opacity: 1 }); band(x, z, t + Math.PI, 1.3, 0.5, { y: 1.0, color: 0x8fd0ff, dur: ev.delay, opacity: 0.4 }); puff(x, z, 2, { y: 1.1, speed: 0.8, up: 0.6, gravity: 0, life: ev.delay, color: 0xffffff }); }
      } else if (k === 'close') {
        // ...and fly into each other: streaks to the middle, the clash, shards thrown back out across the circle
        for (let i = 0; i < 12; i++) { const t = (i * Math.PI) / 6, x = ev.x + Math.cos(t) * ev.radius, z = ev.z + Math.sin(t) * ev.radius; band(x, z, t + Math.PI, ev.radius, 0.16, { y: 1.1, color: 0xffffff, dur: 0.16, opacity: 1 }); band(x, z, t + Math.PI, ev.radius, 0.5, { y: 0.14, color: 0x8fd0ff, dur: 0.28, opacity: 0.45 }); }
        circ(ev.x, ev.z, 0.2, ev.radius, { color: 0xffffff, dur: 0.3 }); circ(ev.x, ev.z, 0.2, ev.radius * 0.55, { dur: 0.4 });
        R.flash(disc, { x: ev.x, z: ev.z, y: 0.1, color: 0xbfe8ff, from: 0.4, to: ev.radius, dur: 0.35, opacity: 0.55 });
        for (let i = 0; i < 6; i++) band(ev.x - Math.cos((i * Math.PI) / 6) * 1.6, ev.z - Math.sin((i * Math.PI) / 6) * 1.6, (i * Math.PI) / 6, 3.2, 0.12, { y: 1.2, color: 0xffffff, dur: 0.22, opacity: 1 });
        puff(ev.x, ev.z, 40, { speed: 9, up: 5, color: 0xeaf8ff }); puff(ev.x, ev.z, 14, { speed: 3, up: 9, color: 0xffffff }); R.shake = Math.max(R.shake || 0, 0.08);
      }
      else if (k === 'burst') { circ(ev.x, ev.z, 0.3, ev.radius, { color: 0xffffff, dur: 0.3 }); circ(ev.x, ev.z, 0.2, ev.radius * 0.7, { dur: 0.4 }); R.flash(disc, { x: ev.x, z: ev.z, y: 0.1, color: 0x8fd0ff, from: ev.radius * 0.5, to: ev.radius, dur: 0.4, opacity: 0.5 }); puff(ev.x, ev.z, 34, { speed: 8, up: 6, color: 0xe6f6ff }); puff(ev.x, ev.z, 12, { speed: 3, up: 10, color: 0xffffff }); for (let i = 0; i < 6; i++) band(ev.x, ev.z, (i * Math.PI) / 3, ev.radius, 0.1, { y: 0.14, color: 0xffffff, dur: 0.3 }); }
      break;
    case 'plough':
      if (k === 'burst') {
        const px = -Math.sin(ev.dir), pz = Math.cos(ev.dir);
        band(ev.x - px * ev.width / 2, ev.z - pz * ev.width / 2, ev.dir + Math.PI / 2, ev.width, ev.depth * 2, { color: 0x8fd0ff, opacity: 0.5, dur: 0.45 });
        band(ev.x - px * ev.width / 2, ev.z - pz * ev.width / 2, ev.dir + Math.PI / 2, ev.width, 0.3, { color: 0xffffff, dur: 0.3, y: 0.14 });
        for (let i = 0; i <= 8; i++) { const o = (i / 8 - 0.5) * ev.width; puff(ev.x + px * o, ev.z + pz * o, 7, { speed: 6, up: 7, y: 0.6, color: i % 2 ? 0xffffff : 0xa9dcff }); }
        R.shake = Math.max(R.shake || 0, 0.2);
      }
      break;
    case 'hook':
      if (k === 'catch') { band(ev.hx, ev.hz, Math.atan2(ev.z - ev.hz, ev.x - ev.hx), Math.hypot(ev.x - ev.hx, ev.z - ev.hz), 0.12, { y: 1.1, color: 0xf0e2b8, dur: 0.3, opacity: 1 }); circ(ev.x, ev.z, 0.3, 1.8, { color: 0xffffff, dur: 0.22 }); puff(ev.x, ev.z, 12, { speed: 6 }); if (ev.self) circ(ev.tx, ev.tz, 1.6, 0.4, { dur: 0.3 }); }
      else if (k === 'land') { circ(ev.x, ev.z, 0.4, 1.6, { dur: 0.25 }); puff(ev.x, ev.z, 10, { y: 0.3, color: 0xc9b89a, speed: 4, up: 3 }); }
      else if (k === 'miss') puff(ev.x, ev.z, 6, { y: 0.4, color: 0xc9b89a, speed: 2, up: 2 });
      break;
    // ---- (2.7.1) the Archer's Tripline and Bank Shot (sim/archerkit.js); the rope itself is drawn each frame (renderer.syncSnare)
    case 'tripline':
      if (k === 'cast') { R.vfx.slash({ x0: ev.x, z0: ev.z, x1: ev.tx, z1: ev.tz, y: 1.15, width: 0.35, color: 0xffffff, color2: 0xe8c070, dur: 0.3, draw: 0.12 }); circ(ev.tx, ev.tz, 0.2, ev.id != null ? 1.4 : 1, { color: 0xf0e2b8, dur: 0.25 }); puff(ev.tx, ev.tz, ev.wall ? 10 : 6, { y: ev.id != null ? 1.1 : 0.3, color: ev.wall ? 0xc9b89a : 0xf0e2b8, speed: 3, up: 2 }); }
      else if (k === 'trip') { circ(ev.x, ev.z, 0.3, 1.6, { color: 0xffffff, dur: 0.2 }); puff(ev.x, ev.z, 12, { y: 0.4, color: 0xc9b89a, speed: 4, up: 2.5 }); }
      else if (k === 'catch') { band(ev.hx, ev.hz, Math.atan2(ev.z - ev.hz, ev.x - ev.hx), Math.hypot(ev.x - ev.hx, ev.z - ev.hz), 0.1, { y: 1.1, color: 0xf0e2b8, dur: 0.3, opacity: 1 }); circ(ev.x, ev.z, 0.3, 1.8, { color: 0xffffff, dur: 0.22 }); }
      else if (k === 'pull') { band(ev.x, ev.z, Math.atan2(ev.tz - ev.z, ev.tx - ev.x), Math.hypot(ev.tx - ev.x, ev.tz - ev.z), 0.5, { y: 0.9, color: 0xfff2d0, dur: 0.3, opacity: 0.6 }); puff(ev.x, ev.z, 8, { y: 0.3, color: 0xc9b89a, speed: 3, up: 2 }); }
      else if (k === 'snap') puff(ev.x, ev.z, 6, { y: 0.8, color: 0xf0e2b8, speed: 2.5, up: 2 });
      // (2.8.0) its Evolutions: a trap line strung (drawn each frame after), the tripped dragged in, the volley
      else if (k === 'trap') { R.vfx.slash({ x0: ev.hx, z0: ev.hz, x1: ev.tx, z1: ev.tz, y: 1.15, width: 0.35, color: 0xffffff, color2: 0xe8c070, dur: 0.3, draw: 0.12 }); circ(ev.x, ev.z, 0.3, 1.4, { color: 0xffffff, dur: 0.25 }); circ(ev.tx, ev.tz, 0.3, 1.4, { color: 0xffffff, dur: 0.25 }); }
      else if (k === 'drag') { circ(ev.x, ev.z, 4, 0.6, { color: 0xf0e2b8, dur: 0.35 }); puff(ev.x, ev.z, 10, { y: 0.4, color: 0xc9b89a, speed: 3, up: 2 }); }
      else if (k === 'volley' && ev.pts) for (const [x1, z1] of ev.pts) { R.vfx.slash({ x0: ev.x, z0: ev.z, x1, z1, y: 1.2, width: 0.3, color: 0xffffff, color2: 0xe8c070, dur: 0.28, draw: 0.1 }); puff(x1, z1, 6, { y: 1.1, color: 0xffe8a0, speed: 3, up: 2 }); }
      break;
    case 'fault': case 'rampage': case 'shield': case 'ice': case 'breath': case 'flick': case 'curtain': case 'orrery': rkeyFx(R, ev, { band, circ, puff }); break; // (2.68.0) the R key's (rkeyfx.js)
    case 'sw_wheel': case 'sw_orbit': case 'sw_grip': shieldFx(R, ev); break; // (2.80.0) shieldfx.js
    case 'flail':
      if (k === 'grab') { circ(ev.tx, ev.tz, 0.3, 1.8, { color: 0xffffff, dur: 0.2 }); puff(ev.tx, ev.tz, 10, { y: 1, color: 0xffd0a0, speed: 4, up: 3 }); }
      else if (k === 'struck') { circ(ev.x, ev.z, 0.3, 1.6, { y: 1, color: 0xffffff, dur: 0.18 }); puff(ev.x, ev.z, 12, { y: 1, color: 0xffb070, speed: 6, up: 3 }); R.shake = Math.max(R.shake || 0, 0.2); }
      else if (k === 'throw') R.vfx.slash({ x0: ev.x, z0: ev.z, x1: ev.tx, z1: ev.tz, y: 1, width: 0.8, color: 0xffffff, color2: 0xff9a50, dur: 0.35, draw: 0.18 });
      else if (k === 'heave') { circ(ev.tx, ev.tz, 0.4, 2.4, { color: 0xffffff, dur: 0.25 }); puff(ev.tx, ev.tz, 18, { y: 1, color: 0xffb070, speed: 7, up: 4 }); R.shake = Math.max(R.shake || 0, 0.35); }
      else if (k === 'miss') puff(ev.x, ev.z, 5, { y: 0.8, color: 0xc0b0a0, speed: 2, up: 2 });
      else if (k === 'crashland') { circ(ev.x, ev.z, 0.5, ev.r || 3, { color: 0xffe0b0, dur: 0.35 }); puff(ev.x, ev.z, 22, { y: 0.4, color: 0xcbb994, speed: 8, up: 6 }); R.shake = Math.max(R.shake || 0, 0.5); } // (2.13.0) Crash Landing
      break;
    // ---- (2.10.0) the Rogue's Pickpocket and Shadow Swap (sim/roguekit.js); the dagger while it waits: renderer.syncDaggers
    case 'pick':
      if (k === 'cast') R.vfx.slash({ x0: ev.x, z0: ev.z, x1: ev.tx, z1: ev.tz, y: 1, width: 0.6, color: 0xd8d0ff, color2: 0x6a5acd, dur: 0.25, draw: 0.1 });
      else if (k === 'steal') { R.vfx.slash({ x0: ev.x, z0: ev.z, x1: ev.tx, z1: ev.tz, y: 1, width: 0.7, color: 0xffffff, color2: ev.red ? 0xff5a6a : 0xffd36a, dur: 0.3, draw: 0.1 }); circ(ev.tx, ev.tz, 0.4, 2.2, { y: 1.2, color: ev.red ? 0xff5a6a : 0xffd36a, dur: 0.35 }); puff(ev.tx, ev.tz, 18, { y: 1.3, color: 0xffe9a8, speed: 5, up: 4 }); }
      else if (k === 'return') { R.vfx.slash({ x0: ev.x, z0: ev.z, x1: ev.tx, z1: ev.tz, y: 1.2, width: 0.9, color: 0xffffff, color2: ev.red ? 0xff5a6a : 0xffd36a, dur: 0.35, draw: 0.15 }); circ(ev.tx, ev.tz, 0.3, 2.4, { y: 1, color: 0xffffff, dur: 0.25 }); puff(ev.tx, ev.tz, 20, { y: 1.1, color: ev.red ? 0xff8a8a : 0xffe9a8, speed: 7, up: 3 }); }
      else if (k === 'miss') puff(ev.x, ev.z, 6, { y: 1, color: 0xb0a8d0, speed: 2, up: 2 });
      else if (k === 'shatter') { circ(ev.x, ev.z, 0.4, ev.r || 3, { color: 0xd8d0ff, dur: 0.3 }); puff(ev.x, ev.z, 16, { y: 1, color: 0x8a7aff, speed: 7, up: 3 }); } // (2.13.2) Shatter
      break;
    // (2.13.2) the Rogue's base tricks: Fan of Knives ripped back, Flying Dagger's mark popped
    case 'storm': // (2.13.4) Arrow Storm's cage: a ring of arrows planted round it; one thrown back in
      if (k === 'cage') { circ(ev.x, ev.z, ev.radius, ev.radius, { color: 0xfff0c0, dur: 0.5 }); for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; puff(ev.x + Math.cos(a) * ev.radius, ev.z + Math.sin(a) * ev.radius, 2, { y: 0.8, color: 0xfff0c0, speed: 0.5, up: 4 }); } }
      else if (k === 'caged') { circ(ev.x, ev.z, 0.3, 1.4, { color: 0xffffff, dur: 0.2 }); puff(ev.x, ev.z, 8, { y: 0.6, color: 0xfff0c0, speed: 4, up: 2 }); }
      break;
    case 'lance': // (2.13.3) Spark Lance's spark leaping on
      if (k === 'spark') R.vfx.slash({ x0: ev.x, z0: ev.z, x1: ev.tx, z1: ev.tz, y: 1.1, width: 0.25, color: 0xffffff, color2: 0x8ab8ff, dur: 0.2, draw: 0.05 });
      break;
    case 'knives':
      if (k === 'rip') R.vfx.slash({ x0: ev.tx, z0: ev.tz, x1: ev.x, z1: ev.z, y: 1, width: 0.2, color: 0xffffff, color2: 0xc8c0e8, dur: 0.2, draw: 0.1 });
      break;
    case 'dagger':
      if (k === 'markPop') { circ(ev.x, ev.z, 0.3, 1.6, { y: 1.2, color: 0xff6a7a, dur: 0.25 }); puff(ev.x, ev.z, 10, { y: 1.2, color: 0xff8a9a, speed: 5, up: 3 }); }
      break;
    case 'swap':
      if (k === 'cast') { R.vfx.slash({ x0: ev.x, z0: ev.z, x1: ev.tx, z1: ev.tz, y: 1.1, width: 0.25, color: 0xffffff, color2: 0x8a7aff, dur: 0.22, draw: 0.1 }); circ(ev.tx, ev.tz, 0.2, 1.2, { y: ev.id != null ? 1.1 : 0.2, color: 0xb0a0ff, dur: 0.25 }); }
      else if (k === 'swap') { for (const [x, z] of [[ev.x, ev.z], [ev.tx, ev.tz]]) { circ(x, z, 0.3, 1.8, { color: 0xb0a0ff, dur: 0.3 }); puff(x, z, 14, { y: 1, color: 0x6a5acd, speed: 3, up: 3 }); } band(ev.x, ev.z, Math.atan2(ev.tz - ev.z, ev.tx - ev.x), Math.hypot(ev.tx - ev.x, ev.tz - ev.z), 0.2, { y: 1, color: 0xb0a0ff, dur: 0.25, opacity: 0.7 }); }
      break;
    // ---- (2.11.0) the Mage's Threefold Sigil (sim/magekit.js); the stones, the line and the edges each frame: renderer.syncSigils
    case 'sigil': {
      const col = SIGIL_COL[ev.el] || SIGIL_COL.arcane;
      if (k === 'mark') { circ(ev.tx, ev.tz, 0.3, 1.5, { color: col, dur: 0.3 }); puff(ev.tx, ev.tz, 8, { y: 0.4, color: col, speed: 2.5, up: 3 }); }
      else if (k === 'glyph') { const [A, B, C] = ev.pts; for (const [u, v] of [[A, B], [B, C], [C, A]]) R.vfx.slash({ x0: u[0], z0: u[1], x1: v[0], z1: v[1], y: 0.3, width: 0.35, color: col, color2: col, dur: 0.3, draw: 0.05 }); puff(ev.x, ev.z, 8, { y: 0.4, color: col, speed: 3, up: 2 }); } // (2.13.3) Living Glyph
      else if (k === 'close') {
        if (ev.small) { circ(ev.x, ev.z, 0.5, ev.radius || 3.2, { color: col, dur: 0.4 }); puff(ev.x, ev.z, 26, { y: 0.6, color: col, speed: 6, up: 5 }); }
        else {
          const [A, B, C] = ev.pts;
          for (const [u, v] of [[A, B], [B, C], [C, A]]) R.vfx.slash({ x0: u[0], z0: u[1], x1: v[0], z1: v[1], y: 0.5, width: 0.6, color: 0xffffff, color2: col, dur: 0.45, draw: 0.15 });
          // the inside erupts: bursts spread over the triangle
          for (let i = 0; i < 9; i++) { const a1 = ((i * 7) % 9) / 9, b1 = ((i * 4) % 9) / 9, u = a1 + b1 > 1 ? [1 - a1, 1 - b1] : [a1, b1]; const x = A[0] + (B[0] - A[0]) * u[0] + (C[0] - A[0]) * u[1], z = A[1] + (B[1] - A[1]) * u[0] + (C[1] - A[1]) * u[1]; R.later ? R.later(i * 0.03, () => puff(x, z, 10, { y: 0.4, color: col, speed: 5, up: 6 })) : puff(x, z, 10, { y: 0.4, color: col, speed: 5, up: 6 }); }
        }
        R.shake = Math.max(R.shake || 0, 0.3);
      } else if (k === 'fade') puff(ev.x, ev.z, 5, { y: 0.5, color: col, speed: 1.5, up: 2 });
      break;
    }
    case 'bank':
      if (k === 'cast' && ev.path) ev.path.forEach(([x0, z0, x1, z1, wall], i) => {
        const L = Math.hypot(x1 - x0, z1 - z0), d = Math.atan2(z1 - z0, x1 - x0), col = [0xfff2d0, 0xffe08a, 0xffc04a, 0xff9a3a][Math.min(3, i)];
        // each leg a bright streak, wider and hotter after each rebound; a ring of light where it struck the wood or stone
        R.vfx.slash({ x0, z0, x1, z1, y: 1.15, width: 0.45 + 0.18 * i, color: 0xffffff, color2: col, dur: 0.55 + 0.1 * i, draw: Math.min(0.25, L / 90) });
        band(x0, z0, d, L, 0.3 + 0.1 * i, { y: 0.14, color: col, dur: 0.6 + 0.1 * i, opacity: 0.75 }); // and its line on the ground, which no canopy hides
        if (wall) { circ(x1, z1, 0.3, 1.4 + 0.4 * i, { y: 1.15, color: 0xffffff, dur: 0.25 }); puff(x1, z1, 12 + 4 * i, { y: 1.15, color: col, speed: 5, up: 2.5 }); }
      });
      if (k === 'cast' && ev.splinters) for (const [x, z] of ev.splinters) { circ(x, z, 0.4, 3, { y: 0.6, color: 0xd9b27a, dur: 0.35 }); puff(x, z, 22, { y: 1.1, color: 0xc9a46a, speed: 7, up: 3, size: 0.9 }); } // (2.8.0) Splinters
      if (k === 'cast' && ev.home) { const [x0, z0, x1, z1] = ev.home; R.vfx.slash({ x0, z0, x1, z1, y: 1.15, width: 0.5, color: 0xffffff, color2: 0xfff2d0, dur: 0.5, draw: 0.3 }); } // (2.8.0) Homecoming
      if (k === 'echo' && ev.path) ev.path.forEach(([x0, z0, x1, z1]) => R.vfx.slash({ x0, z0, x1, z1, y: 1.15, width: 0.4, color: 0xd8e8ff, color2: 0x9ab8ff, dur: 0.45, draw: 0.2 })); // (2.8.0) Echo Path, a paler arrow
      break;
    case 'chain':
      if (k === 'bind') { circ(ev.x, ev.z, 0.4, 2.2, { color: 0xffffff, dur: 0.25 }); circ(ev.x, ev.z, 6, 5.6, { dur: 0.4, opacity: 0.35 }); puff(ev.x, ev.z, 16, { speed: 6, color: 0xffe9b0 }); }
      else if (k === 'drag') { circ(ev.x, ev.z, 0.4, 3, { color: 0xffffff, dur: 0.3 }); puff(ev.x, ev.z, 14, { speed: 5, up: 2, color: 0xc8ccd6 }); }
      else if (k === 'miss') puff(ev.x, ev.z, 6, { y: 0.4, color: 0x9aa0ac, speed: 2, up: 2 });
      break;
    default:
      break;
  }
}

/** (28 Dec) Her dragon sent down a line: fire poured on the ground under it as it goes, left burning a moment, and the ground glowing where it passed. */
function strafeFx(R, ev) {
  const V = R.vfx, who = ev.ally ? ev.hero : 'me', c = Math.cos(ev.dir), s = Math.sin(ev.dir), big = !!ev.big, half = ev.width / 2;
  const seen = R.dragonSeen && R.dragonSeen.get(who === 'me' ? R.dragonMe : who);
  if (seen) seen.run = { t: 0, secs: ev.secs };
  if (!V) return;
  if (big) R.shake = Math.max(R.shake, 0.45);
  let t = 0, done = 0;
  const step = big ? 1.5 : 1.0;
  V.items.push({ update: (dt) => {
    t += dt;
    const to = Math.min(ev.len, (t / ev.secs) * ev.len);
    for (; done <= to; done += step) {
      const x = ev.x + c * done, z = ev.z + s * done;
      for (let i = 0; i < (big ? 5 : 3); i++) { const o = (Math.random() * 2 - 1) * half; V.emit({ x: x - s * o, y: 0.35, z: z + c * o, n: 1, frame: VF.FLAME, color: 0xffe08a, color2: 0xff3a08, size: (big ? 2.1 : 1.35) * (1 - 0.35 * Math.abs(o) / half), size1: 0.2, life: 0.55 + Math.random() * 0.3, speed: 0.8, up: 3.2, grav: -1.5 }); }
      V.emit({ x, y: big ? 1.8 : 1.3, z, n: 1, frame: VF.GLOW, color: 0xffa030, size: big ? 3 : 2.2, size1: 0.8, life: 0.25 }); // (small enough to clear the ground: a big one was cut off along it in a straight line)
      V.emit({ x, y: 0.6, z, n: big ? 4 : 2, frame: VF.EMBER, color: 0xfff0b0, color2: 0xff7a20, size: 0.2, life: 0.8, speed: 4, up: 5 });
    }
    return t < ev.secs + 0.1;
  } });
}

/**
 * The aim indicator of a signature skill: `a.parts` from ui/aim.js, each one of
 *   { k: 'band', x, z, dir, len, w, o, s }   a lane from (x, z) along dir (o: how bright, 0..1; s: a soft beam, 1.71.6)
 *   { k: 'ring', x, z, r, o }             a thin ring       { k: 'disc', x, z, r, o }   a filled circle
 *   { k: 'arrow', x, z, dir, s, o }       an arrowhead pointing along dir
 * with an optional colour `c`. Drawn from a pool, so nothing is made or thrown away while aiming.
 */
export function sigAim(R, a, y = 0.09) {
  let V = R.sigAimView;
  if (!a) { if (V) V.group.visible = false; return; }
  if (!V) {
    V = R.sigAimView = { group: new THREE.Group(), pool: { band: [], ring: [], disc: [], arrow: [] } };
    R.scene.add(V.group);
  }
  V.group.visible = true;
  const G = {
    band: () => geo(R, 'aband2', () => new THREE.PlaneGeometry(1, 1, 48, 4).rotateX(-Math.PI / 2).translate(0.5, 0, 0)), // (1.71.6) fine enough to lie over hills
    ring: () => R.discGeo(), // (1.71.6) a ring is a circle drawn by its rim (aimfx), with a faint fill and notches
    disc: () => R.discGeo(),
    arrow: () => geo(R, 'aarrow', () => { const s = new THREE.Shape(); s.moveTo(0.5, 0); s.lineTo(-0.5, 0.42); s.lineTo(-0.22, 0); s.lineTo(-0.5, -0.42); s.closePath(); return new THREE.ShapeGeometry(s).rotateX(-Math.PI / 2); }),
  };
  const used = { band: 0, ring: 0, disc: 0, arrow: 0 };
  const take = (k) => {
    const P = V.pool[k];
    let m = P[used[k]];
    if (!m) {
      // (1.71.5) the new indicator shaders (render/aimfx.js); the arrowhead stays a shape, softened
      const mat = k === 'band' ? aimBandMat({ arrow: 0 }) : k === 'ring' ? aimCircleMat({ fill: 0.035, ticks: 1, star: 0, line: 0.045, glow: 0.3 }) : k === 'disc' ? aimCircleMat({ fill: 0.12, ticks: 0, star: 0 }) : new THREE.MeshBasicMaterial({ color: 0xfff2cc, transparent: true, opacity: 0.8, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 });
      m = new THREE.Mesh(G[k](), mat);
      m.renderOrder = 3;
      V.group.add(m);
      P.push(m);
    }
    used[k]++;
    m.visible = true;
    return m;
  };
  const pulse = 0.88 + 0.12 * Math.sin(R.time * 7);
  for (const p of a.parts || []) {
    const m = take(p.k);
    const own = p.c == null || p.c === 0x8fd8ff ? null : p.c, op = Math.min(1, (p.o ?? 0.5) * 1.6) * (p.k === 'disc' || (p.k === 'band' && (p.w || 1) > 0.3) ? pulse : 1) * (p.k === 'disc' ? 0.6 : 1); // (2.21.0) a cast's own circle a little quieter: under the caster it read as a white plate
    if (m.material.uniforms) {
      if (m.userData.c !== own) { m.userData.c = own; aimColour([m.material], false, own); }
      m.material.uniforms.uOp.value = op; m.material.uniforms.uT.value = R.time;
      if (p.k === 'band') { m.material.uniforms.uLen.value = Math.max(0.01, p.len); m.material.uniforms.uW.value = Math.max(0.02, p.w || 1); m.material.uniforms.uSoft.value = p.s ? 1 : 0; m.material.blending = p.s ? THREE.AdditiveBlending : THREE.NormalBlending; }
      else { m.material.uniforms.uR.value = Math.max(0.05, p.r); if (p.k === 'ring') { const reach = p.r > 5; m.material.uniforms.uFillK.value = reach ? 0 : 0.04; m.material.uniforms.uTicks.value = reach ? 0 : 1; } } // (1.71.6) a reach is a fine line
    } else { m.material.color.setHex(own ?? 0xfff2cc); m.material.opacity = op; }
    m.position.set(p.x, y + (p.k === 'band' && (p.w || 1) <= 0.3 ? 0.006 : p.k === 'ring' || p.k === 'arrow' ? 0.008 : 0), p.z);
    m.rotation.set(0, -(p.dir || 0), 0);
    if (p.k === 'band') m.scale.set(Math.max(0.01, p.len), 1, Math.max(0.02, p.w || 1));
    else if (p.k === 'arrow') m.scale.setScalar(p.s || 0.8);
    else m.scale.setScalar(Math.max(0.05, p.r));
  }
  for (const k in V.pool) for (let i = used[k]; i < V.pool[k].length; i++) V.pool[k][i].visible = false;
}
