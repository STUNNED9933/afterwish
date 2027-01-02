// (2.123.0) The long net of Brinemark (sim/battles.js `net`): a real net, knotted rope, thrown from the two who hold its ends. It opens in the air, comes down over the crowd, lies on them in a low heap with its corks round the edge, and is hauled in again.
import * as THREE from 'three';
const G = {};
function make() {
  if (G.geo) return G; const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); x.lineCap = 'round';
  for (const [col, w] of [['#3c2c1a', 13], ['#b89a68', 8], ['#dcc493', 2.5]]) { x.strokeStyle = col; x.lineWidth = w; for (let i = -1; i <= 2; i++) { x.beginPath(); x.moveTo(i * 128, 0); x.lineTo(i * 128 + 256, 256); x.moveTo(i * 128 + 256, 0); x.lineTo(i * 128, 256); x.stroke(); } }
  for (let i = 0; i <= 2; i++) for (let j = 0; j <= 2; j++) for (const [dx, dy] of [[0, 0], [64, 64]]) { x.fillStyle = '#2e2012'; x.beginPath(); x.arc(i * 128 + dx, j * 128 + dy, 13, 0, 7); x.fill(); x.fillStyle = '#d2b680'; x.beginPath(); x.arc(i * 128 + dx - 1.5, j * 128 + dy - 2, 9, 0, 7); x.fill(); }
  G.map = new THREE.CanvasTexture(c); G.map.wrapS = G.map.wrapT = THREE.RepeatWrapping; G.map.repeat.set(7, 7); G.map.colorSpace = THREE.SRGBColorSpace; G.map.anisotropy = 4;
  G.geo = new THREE.PlaneGeometry(2, 2, 26, 26).rotateX(-Math.PI / 2); const P = G.geo.attributes.position; for (let i = 0; i < P.count; i++) { const a = P.getX(i), b = P.getZ(i), m = Math.max(Math.abs(a), Math.abs(b)), d = Math.hypot(a, b) || 1; P.setX(i, (a / d) * m); P.setZ(i, (b / d) * m); } // (a square mesh drawn out into a round one)
  G.cork = new THREE.SphereGeometry(0.17, 8, 6); G.corkMat = new THREE.MeshStandardMaterial({ color: 0xc87a3a, roughness: 0.8 }); return G;
}
export function castNet(R, ev) {
  const K = make(), root = new THREE.Group(), geo = K.geo.clone(), mat = new THREE.MeshStandardMaterial({ map: K.map, alphaTest: 0.35, side: THREE.DoubleSide, roughness: 0.95, color: 0xfff2dc }), net = new THREE.Mesh(geo, mat); net.castShadow = true; root.add(net); net.frustumCulled = false; root.position.set(ev.x, 0, ev.z);
  const corks = new THREE.InstancedMesh(K.cork, K.corkMat, 18), M = new THREE.Matrix4(); corks.frustumCulled = false; root.add(corks);
  const P = geo.attributes.position, base = Float32Array.from(P.array), from = ev.by && ev.by.length ? ev.by.reduce((q, b) => [q[0] + b[0] / ev.by.length, q[1] + b[1] / ev.by.length], [0, 0]) : [ev.x, ev.z - 6], dx = from[0] - ev.x, dz = from[1] - ev.z, r = ev.r, FLY = 0.34, FALL = 0.2, END = FLY + FALL + ev.secs, OUT = 0.45; let t = 0;
  const bump = (a, b) => 0.5 + 0.28 * Math.sin(a * 2.3 + ev.x) + 0.24 * Math.sin(b * 2.9 + ev.z) + 0.2 * Math.sin((a + b) * 3.7); // (the shoulders and heads under it)
  const lay = () => {
    const fly = Math.min(1, t / FLY), fall = Math.max(0, Math.min(1, (t - FLY) / FALL)), out = Math.max(0, Math.min(1, (t - END) / OUT)), open = (0.15 + 0.85 * (1 - (1 - fly) ** 2)) * (1 - 0.75 * out), k = (1 - fly) ** 1.4 + out * 0.8, ease = fall * fall, tug = t < END ? Math.sin(t * 17) * 0.05 * fall : 0;
    root.position.set(ev.x + dx * k, 0, ev.z + dz * k); const feet = []; for (const [id, v] of R.allyViews || []) if (String(id).startsWith('troop:b_')) feet.push([(v.model.group.position.x - root.position.x) / r, (v.model.group.position.z - root.position.z) / r]); if (R.hero && R.hero.group) feet.push([(R.hero.group.position.x - root.position.x) / r, (R.hero.group.position.z - root.position.z) / r]); // (2.126.0) whoever fights on top of it has it under their boots: it went up over them, and the crew stood in their own net
    const at = (a, b) => { const q = Math.min(1, Math.hypot(a, b)), air = 3.6 * Math.sin(Math.min(1, fly) * 2.2) + 0.9 - q * q * 1.1, rest = 0.12 + (1 - q ** 3) * (0.95 + 0.7 * bump(a * r, b * r)) + tug * (1 - q); let tread = 1; for (const [fx, fz] of feet) { const q2 = Math.hypot(a * open - fx, b * open - fz) * r; if (q2 < 2.1) tread = Math.min(tread, Math.max(0, (q2 - 0.8) / 1.3)); } return air * (1 - ease) + (0.1 + (rest - 0.1) * tread) * ease * (1 - out * 0.7); };
    for (let i = 0; i < P.count; i++) { const a = base[i * 3], b = base[i * 3 + 2]; P.setXYZ(i, a * r * open, at(a, b), b * r * open); } P.needsUpdate = true; if (t < FLY + FALL + 0.1 || t > END) geo.computeVertexNormals();
    for (let i = 0; i < 18; i++) { const a = (i / 18) * 6.2832; M.makeTranslation(Math.cos(a) * r * open, at(Math.cos(a), Math.sin(a)) + 0.08, Math.sin(a) * r * open); corks.setMatrixAt(i, M); } corks.instanceMatrix.needsUpdate = true;
  };
  lay(); R.scene.add(root); let down = false;
  const step = (dt) => { t += dt; if (t > END + OUT || !root.parent) { R.scene.remove(root); geo.dispose(); mat.dispose(); corks.dispose(); return false; } lay(); if (!down && t > FLY + FALL * 0.8) { down = true; R.burst(ev.x, 0.5, ev.z, { count: 18, color: 0xbfd0d8, speed: 4, up: 2.5, life: 0.6 }); R.shake = Math.max(R.shake || 0, 0.12); } return true; };
  (R.netsUp = R.netsUp || []).push(step);
}
/** (2.126.0) An arrow of the locals': a shaft, a head and its feathers, flying, and a thin line of air behind it. */
export function flyArrow(R, ev) {
  if (!G.arrow) { const wood = new THREE.MeshStandardMaterial({ color: 0xc89a5e, roughness: 0.7 }), iron = new THREE.MeshStandardMaterial({ color: 0xd8e2ec, roughness: 0.3, metalness: 0.6, emissive: 0x38424c }), quill = new THREE.MeshStandardMaterial({ color: 0xf2eee2, side: THREE.DoubleSide, roughness: 0.9 }), g = (G.arrow = new THREE.Group());
    const add = (geo, m, x) => { const o = new THREE.Mesh(geo, m); o.position.x = x; g.add(o); return o; }; add(new THREE.CylinderGeometry(0.028, 0.028, 1.15, 6).rotateZ(Math.PI / 2), wood, 0); add(new THREE.ConeGeometry(0.075, 0.24, 6).rotateZ(-Math.PI / 2), iron, 0.66); for (const a of [0, Math.PI / 2]) add(new THREE.PlaneGeometry(0.3, 0.17).rotateX(a), quill, -0.5);
    const air = (G.air = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.1).rotateX(-Math.PI / 2).translate(-0.5, 0, 0), new THREE.MeshBasicMaterial({ color: 0xfff4dc, transparent: true, opacity: 0.4, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }))); air.name = 'air'; g.add(air); }
  const o = G.arrow.clone(), dx = ev.tx - ev.x, dz = ev.tz - ev.z, d = Math.hypot(dx, dz) || 1, air = o.getObjectByName('air'), T = Math.max(0.07, d / 70); let t = 0; o.rotation.y = -Math.atan2(dz, dx); R.scene.add(o);
  const step = (dt) => { t += dt; const k = Math.min(1, t / T); if (t > T + 0.05) { R.scene.remove(o); return false; } o.position.set(ev.x + dx * k, 1.45 - 0.35 * k, ev.z + dz * k); air.scale.x = Math.min(3.5, d * k); return true; }; step(0); (R.netsUp = R.netsUp || []).push(step);
}
