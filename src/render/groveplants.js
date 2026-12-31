// (2.110.0) The Grovekeeper's two plants. Ko Ko, 31 December 2026, on what should replace the ogre-like tree: "i was thinking like non-animal or human plants that attack, think zyra from league of legends", and on the
// picture of these two: "yes that is fine". Our own: a thorn-spitter (her Sentinels) and the elder bloom, which whips and snaps shut (Wake the Elder).
//
// The models come whole (assets/models/p_grove_*.glb). Their bones are laid here, at load: each point of the model is given to the stem, a petal or a vine by where it is, and the bones are moved by what the plant is doing,
// not by clips, so a shot leaves the flower on the very frame the sim looses it.
import * as THREE from 'three';
import { loadProp } from './props.js';
const V3 = THREE.Vector3, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ease = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };

/** Where along a line of bones a point is: its nearest place on it, as [bone, bone after, share]. */
function along(L, p) {
  let best = 1e9, at = [0, 0, 0]; const d = new V3(), q = new V3();
  for (let i = 0; i < L.length - 1; i++) { d.subVectors(L[i + 1], L[i]); const t = clamp(q.subVectors(p, L[i]).dot(d) / d.lengthSq()); q.copy(L[i]).addScaledVector(d, t); const e = q.distanceToSquared(p); if (e < best) { best = e; at = [i, i + 1, t]; } }
  return at;
}
const vs = (a) => a.map((q) => new V3(...q));

// ---- what each is made of (in the model's own measure: one unit tall, its foot at nought)
const STEM = vs([[-0.02, 0.24, 0.03], [-0.02, 0.4, -0.06], [-0.02, 0.52, -0.17], [0, 0.62, -0.25], [0.02, 0.72, -0.29], [0.035, 0.81, -0.25]]), HEAD = new V3(0.045, 0.81, -0.17), PETALS = [[-0.045, 0.17], [0.065, 0.17], [0.135, -0.01], [0.01, -0.16], [-0.125, 0]].map(([x, y]) => new V3(x, y, 0).normalize());
const SPITTER = {
  bones: [['root', null, new V3()], ...STEM.map((p, i) => ['s' + i, i ? 's' + (i - 1) : 'root', p]), ['head', 's5', HEAD], ...PETALS.map((d, i) => ['p' + i, 'head', new V3(HEAD.x + d.x * 0.04, HEAD.y + d.y * 0.04, -0.15)]), ['thorns', 'head', new V3(HEAD.x, HEAD.y, -0.09)]],
  weigh(p) {
    const dx = p.x - HEAD.x, dy = p.y - HEAD.y, r = Math.hypot(dx, dy);
    if (p.z > -0.2 && p.y > 0.58 && r < 0.26) {
      if (r < 0.1 && p.z > -0.03) return [['thorns', 1]];
      const k = ease(-0.15, -0.04, p.z) * ease(0.035, 0.08, r); if (k <= 0) return [['head', 1]]; let b = 0, m = -2; PETALS.forEach((d, i) => { const c = (d.x * dx + d.y * dy) / (r || 1); if (c > m) { m = c; b = i; } }); return [['p' + b, k], ['head', 1 - k]];
    }
    if (p.y < 0.2) return [['root', 1]]; const [i, j, t] = along(STEM, p), low = ease(0.2, 0.3, p.y); return [['s' + i, (1 - t) * low], ['s' + j, t * low], ['root', 1 - low]];
  },
};
const MID = new V3(-0.045, 0.56, 0), LOBES = [[-0.15, 0.14], [0.145, 0.13], [0.145, -0.15], [-0.13, -0.14]].map(([x, z]) => new V3(x, 0, z).normalize());
const VINES = [[[-0.03, 0.22, -0.2], [-0.05, 0.172, -0.31], [-0.08, 0.21, -0.41], [-0.1, 0.31, -0.475], [-0.12, 0.43, -0.46], [-0.13, 0.55, -0.42], [-0.12, 0.68, -0.39], [-0.12, 0.8, -0.4]], [[-0.03, 0.24, 0.18], [-0.02, 0.155, 0.29], [0, 0.165, 0.39], [0, 0.24, 0.425], [0, 0.34, 0.37], [0, 0.44, 0.375], [0, 0.56, 0.43], [0, 0.67, 0.43], [0, 0.78, 0.35]]].map(vs);
const ELDER = {
  prepare(P) { // the vines' own line across the model, read from the model itself
    const p = new V3(); VINES.forEach((L, v) => { const n = L.map(() => 0), s = L.map(() => 0); for (let i = 0; i < P.count; i++) { p.fromBufferAttribute(P, i); if (ELDER.vineOf(p) !== v) continue; let b = 0, bd = 1e9; L.forEach((q, k) => { const d = (q.y - p.y) ** 2 + (q.z - p.z) ** 2; if (d < bd) { bd = d; b = k; } }); n[b]++; s[b] += p.x; } L.forEach((q, k) => { if (n[k] > 4) q.x = s[k] / n[k]; }); });
  },
  vineOf: (p) => (Math.abs(p.z) > 0.24 && p.y > 0.12 && !(p.y > 0.54 && Math.abs(p.z) < 0.305) ? (p.z < 0 ? 0 : 1) : -1),
  get bones() { return [['root', null, new V3()], ['t0', 'root', new V3(-0.03, 0.15, 0)], ['t1', 't0', new V3(-0.04, 0.32, 0)], ['t2', 't1', new V3(-0.045, 0.46, 0)], ['head', 't2', MID], ...LOBES.map((d, i) => ['l' + i, 'head', new V3(MID.x + d.x * 0.09, 0.6, d.z * 0.09)]), ...VINES.flatMap((L, v) => L.map((q, i) => [`v${v}${i}`, i ? `v${v}${i - 1}` : 't0', q]))]; },
  weigh(p) {
    const v = ELDER.vineOf(p); if (v >= 0) { const [i, j, t] = along(VINES[v], p); return [[`v${v}${i}`, 1 - t], [`v${v}${j}`, t]]; }
    const k = ease(0.57, 0.72, p.y); if (k > 0) { const dx = p.x - MID.x, r = Math.hypot(dx, p.z) || 1, w = LOBES.map((d) => Math.max(0, (d.x * dx + d.z * p.z) / r) ** 7 + 1e-6), s = w.reduce((a, b) => a + b, 0), two = w.map((q, i) => [q / s, i]).sort((a, b) => b[0] - a[0]).slice(0, 2), t = two[0][0] + two[1][0]; return [['l' + two[0][1], (k * two[0][0]) / t], ['l' + two[1][1], (k * two[1][0]) / t], ['head', 1 - k]]; }
    const y = p.y; if (y < 0.12) return [['root', 1]]; if (y < 0.3) { const t = ease(0.12, 0.3, y); return [['root', 1 - t], ['t0', t]]; } if (y < 0.46) { const t = ease(0.3, 0.46, y); return [['t0', 1 - t], ['t1', t]]; } const t = ease(0.44, 0.57, y); return [['t2', 1 - t], ['head', t]];
  },
};
const KIND = { spitter: { prop: 'grovespitter', height: 3.2, turn: Math.PI / 2, K: SPITTER }, elder: { prop: 'groveelder', height: 4.3, turn: 0, K: ELDER } }, made = new Map();

/** The shape with its weights, once a kind. */
function shape(kind) {
  const D = KIND[kind]; if (!made.has(kind)) made.set(kind, loadProp(D.prop).then((P) => {
    if (!P || !P.geometry) return null; const g = P.geometry, A = g.attributes.position, n = A.count, si = new Uint16Array(n * 4), sw = new Float32Array(n * 4), p = new V3(), s = 1 / P.size.y; g.scale(s, s, s); if (D.K.prepare) D.K.prepare(A);
    const B = D.K.bones, at = Object.fromEntries(B.map(([id], i) => [id, i])); for (let i = 0; i < n; i++) { p.fromBufferAttribute(A, i); const W = D.K.weigh(p).filter((w) => w[1] > 0.001), t = W.reduce((a, w) => a + w[1], 0) || 1; W.slice(0, 4).forEach(([id, w], k) => { si[i * 4 + k] = at[id]; sw[i * 4 + k] = w / t; }); if (!W.length) sw[i * 4] = 1; }
    g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4)); return { g, material: P.material, bones: B };
  })); return made.get(kind);
}
/** One of them: { group, bone(id), mats }, or null. */
export async function growPlant(kind) {
  const S = await shape(kind), D = KIND[kind]; if (!S) return null; const B = {}, list = []; for (const [id, up, at] of S.bones) { const b = new THREE.Bone(); B[id] = b; b.userData.at = at; list.push(b); if (up) { B[up].add(b); b.position.subVectors(at, B[up].userData.at); } else b.position.copy(at); }
  const m = S.material.clone(); m.color.setRGB(1.12, 1.36, 1.02); /* (its picture is dark for the game's own light) */  m.emissive = new THREE.Color(0xe8ffc0); m.emissiveIntensity = 0; m.userData = { ...m.userData, own: true };
  const mesh = new THREE.SkinnedMesh(S.g, m), body = new THREE.Group(), group = new THREE.Group(); mesh.add(B.root); mesh.bind(new THREE.Skeleton(list)); mesh.castShadow = true; mesh.receiveShadow = true; mesh.frustumCulled = false; body.add(mesh); body.scale.setScalar(D.height); body.rotation.y = D.turn; group.add(body);
  return { group, B, mat: m, mesh, free: () => { mesh.skeleton.dispose(); m.dispose(); } };
}
const T = new V3();
/** A thorn-spitter this moment. t: its own clock; shot: seconds since it last spat (or none); up: 0..1 out of the ground. */
export function poseSpitter(P, t, shot, up) {
  const B = P.B, k = shot == null ? 9 : shot, out = k < 0.06 ? k / 0.06 : Math.exp(-(k - 0.06) * 7), back = ease(0.08, 0.2, k) * (1 - ease(0.28, 0.75, k)), lunge = out * 0.17 - back * 0.13, curl = (1 - ease(0.35, 1, up)) * 0.42;
  for (let i = 0; i < 6; i++) { const b = B['s' + i]; b.rotation.x = Math.sin(t * 1.25 - i * 0.55) * 0.028 + (i < 4 ? lunge : -lunge * 0.8) + (i < 3 ? -curl : curl * 1.2); b.rotation.z = Math.sin(t * 0.83 - i * 0.6 + 1) * 0.03; }
  B.head.rotation.x = Math.sin(t * 1.25 - 3.4) * 0.05 - lunge * 0.9; B.head.rotation.z = Math.sin(t * 0.6) * 0.06; const flare = out * 0.75 + back * 0.3 + Math.sin(t * 1.9) * 0.035 - 0.1 - (1 - ease(0.7, 1, up)) * 0.3; // (its petals: shut as it comes up, thrown wide as it spits)
  PETALS.forEach((d, i) => B['p' + i].quaternion.setFromAxisAngle(T.set(-d.y, d.x, 0), flare + Math.sin(t * 2.3 + i * 1.4) * 0.03)); const grown = k < 0.05 ? 1 : 0.06 + 0.94 * ease(0.35, 1.15, k); B.thorns.scale.set(0.5 + grown * 0.5, 0.5 + grown * 0.5, grown); // the thorns it spat, growing again
}
/** The elder bloom this moment. go: 0..1 how fast it creeps; wind: 0..1 rearing back to strike; hit: seconds since the blow; run: 0..1 charging; up: 0..1 out of the ground. */
export function poseElder(P, t, { go = 0, wind = 0, hit = 9, run = 0, up = 1 }) {
  const B = P.B, blow = hit < 0.07 ? hit / 0.07 : Math.exp(-(hit - 0.07) * 4.2), shut = Math.max(hit < 0.6 ? 1 - ease(0.3, 0.6, hit) : 0, 1 - ease(0.55, 1, up)), lean = blow * 0.3 - wind * 0.2 + run * 0.3 + go * 0.05, w = 1 + go * 1.4;
  ['t0', 't1', 't2', 'head'].forEach((id, i) => { B[id].rotation.z = -lean * (0.7 + i * 0.22) + Math.sin(t * 1.1 * w - i * 0.6) * 0.022; B[id].rotation.x = Math.sin(t * 0.9 * w - i * 0.5 + 1) * (0.022 + go * 0.03); B[id].rotation.y = Math.sin(t * 0.5 - i * 0.3) * 0.04; });
  const open = 0.1 + Math.sin(t * 1.5) * 0.04 + wind * 0.42 + run * 0.34, a = open * (1 - shut) - 0.52 * shut; LOBES.forEach((d, i) => B['l' + i].quaternion.setFromAxisAngle(T.set(d.z, 0, -d.x), a + Math.sin(t * 1.8 + i * 1.7) * 0.02 * (1 - shut)));
  VINES.forEach((L, v) => { const s = v ? 1 : -1, n = L.length; for (let i = 0; i < n; i++) { const b = B[`v${v}${i}`], late = i * 0.45, f = i / n; b.rotation.x = Math.sin(t * 1.6 * w - late + v * 2) * (0.03 + 0.05 * f) + s * wind * 0.05 * (i > 1 ? 1 : 0) - s * blow * 0.03; b.rotation.y = s * (i === 0 ? blow * 1.05 - wind * 0.55 + run * -0.5 : 0) + Math.sin(t * 1.2 - late) * 0.02; b.rotation.z = (i > 1 ? -blow * 0.2 + wind * 0.13 + run * 0.1 : 0) + Math.sin(t * 1.3 * w - late + v) * 0.04 * f; } });
}
