// (1.36) How the signature skills (sim/signature.js) look: what flies (a projectile of kind 'sig', by its `fx`), what
// each `sig` event draws, and the aim indicator made of parts (ui/aim.js, `sigParts`): lanes with their edges, rings,
// discs and arrows, so the indicator says what the skill will do and not only how far it reaches.
import * as THREE from 'three';

export const SIG_COLOR = { crescent: 0xb9c8ff, returning: 0xd9c2ff, xmark: 0xff4a5c, phantom: 0x9a7cff, kick: 0xff7a3a, lifegift: 0x8fe39a, leywalk: 0xb48cff, bounce: 0xffe08a, wheel: 0xff8a2a, sheathe: 0xeaf4ff, lane: 0xa8f0e0, skyfall: 0xffe27a };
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
  } else if (fx === 'shield') {
    m = new THREE.Mesh(geo(R, 'shield', () => new THREE.CylinderGeometry(0.62, 0.62, 0.09, 20)), mat(R, 0xffd25a, 1, false));
    m.add(new THREE.Mesh(geo(R, 'boss', () => new THREE.CylinderGeometry(0.22, 0.22, 0.16, 12)), mat(R, 0xfff4c8, 1, false)));
    m.add(new THREE.Mesh(geo(R, 'rim', () => new THREE.TorusGeometry(0.62, 0.05, 5, 20).rotateX(Math.PI / 2)), mat(R, 0xfff0b0, 0.9)));
  } else if (fx === 'wheel') {
    m = new THREE.Mesh(geo(R, 'wheel', () => new THREE.TorusGeometry(1.05, 0.2, 6, 22)), mat(R, 0xff8a2a, 1));
    const spokes = new THREE.Group();
    for (let i = 0; i < 3; i++) { const b = new THREE.Mesh(geo(R, 'spoke', () => new THREE.BoxGeometry(2.1, 0.12, 0.08)), mat(R, 0xffd36a, 0.95)); b.rotation.z = (i * Math.PI) / 3; spokes.add(b); }
    m.add(spokes);
    m.userData.spokes = spokes;
  } else if (fx === 'lane') {
    m = new THREE.Mesh(geo(R, 'lane', () => new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2).translate(0.5, 0, 0)), mat(R, 0xa8f0e0, 0.14));
    m.userData.streaks = [];
    for (let i = 0; i < 7; i++) { const s = new THREE.Mesh(geo(R, 'streak', () => new THREE.PlaneGeometry(0.12, 0.03).rotateX(-Math.PI / 2)), mat(R, 0xe8fffa, 0.75)); s.position.set(Math.random(), 0.02, Math.random() - 0.5); m.add(s); m.userData.streaks.push(s); }
    for (const k of [-0.5, 0.5]) { const e = new THREE.Mesh(geo(R, 'laneedge', () => new THREE.PlaneGeometry(1, 0.02).rotateX(-Math.PI / 2).translate(0.5, 0, 0)), mat(R, 0xa8f0e0, 0.7)); e.position.set(0, 0.01, k); m.add(e); }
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
  if (fx === 'moon') {
    const w = Math.max(0.9, (pr.radius || 1.3) * 1.5);
    m.scale.set(w, 1, w);
    if (moved) m.rotation.set(0, -a, 0);
    m.position.set(x - Math.cos(a) * w * 0.7, 1.0, z - Math.sin(a) * w * 0.7);
    R.burst(x, 1.0, z, { count: 2, color: 0xdfe6ff, speed: 1.2, up: 0.4, gravity: 0, life: 0.35, size: 1.2 });
  } else if (fx === 'chakram') {
    m.position.set(x, 1.1, z);
    m.rotation.y += moved ? 0.55 : 0.9; // (hanging in the air it spins up: it is about to come home)
    if (!moved && Math.random() < 0.5) R.burst(x, 1.1, z, { count: 1, color: 0xd9c2ff, speed: 1.5, up: 0.6, gravity: 0, life: 0.3, size: 1 });
  } else if (fx === 'shield') {
    m.position.set(x, 1.25, z);
    m.rotation.y += 0.5;
    m.rotation.z = 0.3;
    if (Math.random() < 0.6) R.burst(x, 1.25, z, { count: 1, color: 0xffe08a, speed: 0.8, up: 0.3, gravity: 0, life: 0.3, size: 1 });
  } else if (fx === 'wheel') {
    m.position.set(x, 1.15, z);
    if (moved) m.rotation.set(0, -a, 0);
    m.userData.spokes.rotation.z -= 0.35;
    R.burst(x, 0.3, z, { count: 3, color: Math.random() < 0.5 ? 0xff7a2a : 0xffd36a, speed: 1.6, up: 2.2, gravity: -2, life: 0.55, size: 1.5 });
  } else if (fx === 'lane') {
    // (its way is kept in px/pz: one step back along it, so a server's copy knows it too)
    m.position.set(pr.x, 0.09, pr.z);
    m.rotation.set(0, -a, 0);
    m.scale.set(S.lane.len, 1, S.lane.width);
    for (const s of m.userData.streaks) { s.position.x += 0.012; if (s.position.x > 1) { s.position.x = 0; s.position.z = Math.random() - 0.5; } }
    if (Math.random() < 0.5) { const k = Math.random() * S.lane.len, o = (Math.random() - 0.5) * S.lane.width; R.burst(pr.x + Math.cos(a) * k - Math.sin(a) * o, 0.4, pr.z + Math.sin(a) * k + Math.cos(a) * o, { count: 1, color: 0xd8fff6, speed: 3, up: 0.5, gravity: 0, life: 0.4, size: 1 }); }
  } else m.position.set(x, 1.2, z);
}

/** What a `sig` event draws. */
export function sigEvent(R, ev, S) {
  const c = SIG_COLOR[ev.sig] || 0xffffff, ring = R.ringGeo(), rect = R.rectGeo(), disc = R.discGeo();
  const band = (x, z, dir, len, w, o = {}) => R.flash(rect, { x, z, y: o.y ?? 0.12, dir, color: o.color ?? c, sx: len, sz: w, dur: o.dur ?? 0.3, opacity: o.opacity ?? 0.85 });
  const circ = (x, z, from, to, o = {}) => R.flash(ring, { x, z, y: o.y ?? 0.12, color: o.color ?? c, from, to, dur: o.dur ?? 0.35, opacity: o.opacity ?? 0.9 });
  const puff = (x, z, n, o = {}) => R.burst(x, o.y ?? 1.1, z, { count: n, color: o.color ?? c, speed: o.speed ?? 6, up: o.up ?? 3, life: o.life ?? 0.45, size: o.size ?? 1.2, gravity: o.gravity ?? 10 });
  const k = ev.k;
  switch (ev.sig) {
    case 'crescent':
      if (k === 'burst') { circ(ev.x, ev.z, 0.4, ev.radius); R.flash(disc, { x: ev.x, z: ev.z, y: 0.1, color: 0x5a7aff, from: ev.radius, to: ev.radius, dur: 0.3, opacity: 0.35 }); puff(ev.x, ev.z, 22, { color: 0xffffff }); }
      break;
    case 'returning':
      if (k === 'cast') R.flash(R.sectorGeo(S.returning.arc), { x: ev.x, z: ev.z, y: 0.12, dir: ev.dir, color: c, from: 1.5, to: S.returning.reach, dur: 0.25, opacity: 0.3 });
      break;
    case 'xmark': {
      const X = (dur, opacity, w, color) => { for (const t of [Math.PI / 4, -Math.PI / 4]) { const d = ev.dir + t, L = ev.len || S.xmark.len; band((ev.tx ?? ev.x) - Math.cos(d) * L / 2, (ev.tz ?? ev.z) - Math.sin(d) * L / 2, d, L, w, { dur, opacity, color }); } };
      if (k === 'mark') { X(ev.delay, 0.4, S.xmark.width, 0xff4a5c); X(ev.delay, 0.9, 0.08, 0xffc0c6); circ(ev.tx, ev.tz, 3.2, 0.5, { dur: ev.delay, opacity: 0.95 }); } // the ring closes as the blow comes
      else if (k === 'strike') { X(0.28, 1, S.xmark.width * 0.7, 0xffffff); X(0.4, 0.9, S.xmark.width, 0xff2a40); puff(ev.x, ev.z, 26, { speed: 9, up: 4 }); if (ev.kills > 0) { circ(ev.x, ev.z, 0.5, 4.5, { color: 0xffffff, dur: 0.4 }); puff(ev.x, ev.z, 20, { color: 0xffffff, speed: 4, up: 7 }); } }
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
      else if (k === 'erupt') { circ(ev.x, ev.z, 0.5, ev.radius, { dur: 0.4 }); circ(ev.x, ev.z, 0.3, ev.radius * 0.7, { color: 0xffffff, dur: 0.3 }); R.flash(disc, { x: ev.x, z: ev.z, y: 0.1, color: 0x7a4ae0, from: ev.radius, to: ev.radius, dur: 0.45, opacity: 0.45 }); puff(ev.x, ev.z, 40, { speed: 7, up: 12, y: 0.2 }); puff(ev.x, ev.z, 16, { color: 0xffffff, speed: 3, up: 14, y: 0.2 }); if (R.shake) R.shake(0.25); }
      break;
    case 'bounce':
      if (k === 'hop') { circ(ev.x, ev.z, 0.3, 1.8, { dur: 0.25 }); puff(ev.x, ev.z, 10, { speed: 6 }); }
      else if (k === 'catch') circ(ev.x, ev.z, 1.6, 0.4, { dur: 0.2 });
      break;
    case 'wheel':
      if (k === 'burst') { circ(ev.x, ev.z, 0.5, ev.radius, { dur: 0.4 }); R.flash(disc, { x: ev.x, z: ev.z, y: 0.1, color: 0xff5a1a, from: ev.radius * 0.4, to: ev.radius, dur: 0.45, opacity: 0.6 }); puff(ev.x, ev.z, 36, { speed: 8, up: 7 }); puff(ev.x, ev.z, 14, { color: 0xffe9a0, speed: 4, up: 10 }); }
      break;
    case 'skyfall':
      if (k === 'mark') { circ(ev.tx, ev.tz, ev.radius, ev.radius, { dur: ev.delay, opacity: 0.9 }); R.flash(disc, { x: ev.tx, z: ev.tz, y: 0.1, color: c, from: ev.eye, to: ev.eye, dur: ev.delay, opacity: 0.55 }); circ(ev.tx, ev.tz, ev.radius * 1.8, ev.eye, { dur: ev.delay, color: 0xffffff, opacity: 0.9 }); puff(ev.x, ev.z, 6, { speed: 1, up: 14, gravity: 0, life: 0.5 }); }
      else if (k === 'land') { R.flash(rect, { x: ev.x, z: ev.z, y: 0.1, dir: 0, color: 0xfff6d0, sx: 0.25, sz: 0.25, dur: 0.2, opacity: 1 }); circ(ev.x, ev.z, ev.eye, ev.radius, { dur: 0.35 }); circ(ev.x, ev.z, 0.2, ev.eye * 1.6, { color: 0xffffff, dur: 0.25 }); puff(ev.x, ev.z, 30, { speed: 7, up: 6 }); for (let i = 0; i < 6; i++) puff(ev.x, ev.z, 2, { y: 1 + i * 1.4, speed: 0.4, up: 0, gravity: 0, life: 0.25, color: 0xfff6d0 }); }
      break;
    default:
      break;
  }
}

/**
 * The aim indicator of a signature skill: `a.parts` from ui/aim.js, each one of
 *   { k: 'band', x, z, dir, len, w, o }   a lane from (x, z) along dir (o: how bright, 0..1)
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
    band: () => geo(R, 'aband', () => new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2).translate(0.5, 0, 0)),
    ring: () => geo(R, 'aring', () => new THREE.RingGeometry(0.965, 1, 72).rotateX(-Math.PI / 2)),
    disc: () => R.discGeo(),
    arrow: () => geo(R, 'aarrow', () => { const s = new THREE.Shape(); s.moveTo(0.5, 0); s.lineTo(-0.5, 0.42); s.lineTo(-0.22, 0); s.lineTo(-0.5, -0.42); s.closePath(); return new THREE.ShapeGeometry(s).rotateX(-Math.PI / 2); }),
  };
  const used = { band: 0, ring: 0, disc: 0, arrow: 0 };
  const take = (k) => {
    const P = V.pool[k];
    let m = P[used[k]];
    if (!m) {
      m = new THREE.Mesh(G[k](), new THREE.MeshBasicMaterial({ color: 0x8fd8ff, transparent: true, opacity: 0.5, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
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
    m.material.color.setHex(p.c ?? 0x8fd8ff);
    m.material.opacity = (p.o ?? 0.5) * (p.k === 'disc' || (p.k === 'band' && (p.w || 1) > 0.3) ? pulse : 1);
    m.position.set(p.x, y + (p.k === 'band' && (p.w || 1) <= 0.3 ? 0.006 : p.k === 'ring' || p.k === 'arrow' ? 0.008 : 0), p.z);
    m.rotation.set(0, -(p.dir || 0), 0);
    if (p.k === 'band') m.scale.set(Math.max(0.01, p.len), 1, Math.max(0.02, p.w || 1));
    else if (p.k === 'arrow') m.scale.setScalar(p.s || 0.8);
    else m.scale.setScalar(Math.max(0.05, p.r));
  }
  for (const k in V.pool) for (let i = used[k]; i < V.pool[k].length; i++) V.pool[k][i].visible = false;
}
