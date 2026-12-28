// (23 Dec) Worn armour as models. Until now every helm, breastplate and boot from level 1 to 200 was one set of bands
// drawn in code in twelve colours (wearables.js). A family is a set of pieces made for the two bodies every hero wears
// (tools/models/kit/armour.py): its own headpiece and chest for each class, boots, and more on them at the higher tiers.
// Which family a piece belongs to follows from its tier, so nothing new is saved and old gear simply looks better.
// The pieces are laid on a class's skeleton as the body is (sculpt.js), bend with the skin under them, and follow the
// build and waist sliders. Before a family has loaded nothing is shown; if it cannot load, the bands of wearables.js are.
import * as THREE from 'three';
import { RARITIES } from '../sim/items.js';
import { addRim } from './environment.js';
import { trackLoad } from './loadstats.js';
import { bodySlide } from './sculpt.js';
import { softWeights } from './articulation.js';

/** Each family: its file and the tiers it is worn at, with how much is on it at that tier (a boss's piece has it all). */
export const FAMILIES = [{ url: 'models/armour1.bin?v=4', tiers: { 10: 0, 30: 1, 50: 2 } },
  { url: 'models/armour2.bin?v=4', tiers: { 70: 0, 90: 1, 100: 2 } },
  { url: 'models/armour3.bin?v=4', tiers: { 120: 0, 140: 2 } },
  { url: 'models/armour4.bin?v=4', tiers: { 160: 0, 180: 1, 200: 2 } },
  { url: 'models/armour5.bin?v=2', tiers: { 201: 0, 202: 0, 203: 0 } }]; // (28 Dec) no gear: what each of the Mender's three wears while her form lasts (tools/models/kit/menderforms.py)
/** The codes of a form's own suit, by path. */
export const FORM_SUIT = { whalesinger: 201 << 5, soulstitcher: 202 << 5, dawnwing: 203 << 5 };
/** ...and the cloth under it (surface.js dyes). */
export const FORM_CLOTH = { whalesinger: 1, soulstitcher: 7, dawnwing: 6 };
/** Each tier's plate and trim. */
const PAINT = { 10: [0x5f8a7a, 0xe2c17c], 30: [0x7486a8, 0xdfe6ee], 50: [0x5fa6c8, 0xf0fbff],
  70: [0x8a4f86, 0xe8b984], 90: [0x4f55a0, 0xffdb9a], 100: [0x2f8a8c, 0xb8f7ec],
  120: [0x7a56a8, 0xe2bcff], 140: [0x8da2dc, 0xffebc5],
  // the forms' five, each its own: plate, trim, stone, leather, cloth
  201: [0xe8f4fa, 0xb8d0e4, 0x46d8ff, 0x141c30, 0x16264e], 202: [0xc8ccd8, 0xb81424, 0xff2438, 0x141216, 0x1a1519], 203: [0xc89030, 0xffd878, 0xfff0b0, 0x2a211c, 0xf4efe6],
  160: [0xa83a48, 0xffa552], 180: [0xc2a676, 0xfff0a8], 200: [0x565a9c, 0xffdc8c] };
const familyOf = (code) => FAMILIES.find((F) => F.tiers[code >> 5] != null) || null;
/** Whether a piece in this slot (0 helm, 1 chest, 2 boots) is one of a family's: 'ready', 'wait' or null (the old bands). */
export function armourState(slot, code) {
  const F = slot < 3 && code ? familyOf(code) : null;
  if (!F || F.failed) return null;
  if (F.data) return 'ready';
  ask(F);
  return F.failed ? null : 'wait';
}
function ask(F) {
  if (F.asked) return;
  F.asked = true;
  if (typeof location === 'undefined' || location.protocol === 'file:' || typeof DecompressionStream === 'undefined') { F.failed = true; return; }
  trackLoad(fetch(F.url).then((r) => { if (!r.ok) throw Error('Missing armour'); return new Response(r.body.pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer(); }).then(unpack), 'armour').then((d) => { F.data = d; armourTick.n++; }, (err) => { console.warn('Armour models unavailable', err); F.failed = true; armourTick.n++; });
}
/** Counts up when a family arrives (or cannot), so whoever waits for one dresses again. */
export const armourTick = { n: 0 };
export function readFamily(i, buffer) { FAMILIES[i].data = unpack(buffer); armourTick.n++; } // (tests)
const KEYS = ['pos', 'ch', 'sh', 'bi', 'bw', 'near', 'tri', 'pi', 'pb', 'pw'];
/** The file as armour.py packs it: a header, then each list as differences from the one before (so it packs small). */
function unpack(buffer) {
  const base = 4 + new DataView(buffer).getUint32(0, true), J = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, 4, base - 4))), B = new Uint8Array(buffer, base);
  for (const s of ['m', 'f']) for (const k of KEYS) {
    const [at, n, w] = J[s].at[k], out = new Int32Array(n), rows = n / w;
    for (let c = 0; c < w; c++) for (let i = 0, v = 0; i < rows; i++) { const q = at + c * rows + i; v = (v + B[q] + (B[q + n] << 8)) & 0xffff; out[i * w + c] = k === 'pos' ? (v << 16) >> 16 : v; }
    J[s][k] = out;
  }
  return J;
}

/** What a point is made of: roughness and metalness of plate, trim, stone, leather, cloth. */
const FEEL = [[0.42, 0.42], [0.34, 0.5], [0.16, 0.1], [0.74, 0.04], [0.92, 0]];
let shared = null;
function material() {
  if (shared) return shared;
  const m = addRim(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, metalness: 0.1, side: THREE.DoubleSide }), 0xffe2b8, 0.42), prev = m.onBeforeCompile;
  m.userData.shared = m.userData.keep = true;
  m.onBeforeCompile = (sh, r) => {
    prev(sh, r);
    sh.vertexShader = 'attribute vec2 awFeel; varying vec2 vFeel; varying vec3 vRest;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvFeel = awFeel; vRest = position;');
    // worn, not new: fine scratches and dents in metal, a weave in cloth and a grain in leather, fixed to the piece
    sh.fragmentShader = `varying vec2 vFeel; varying vec3 vRest;
float awH(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float awN(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(awH(i), awH(i + vec3(1,0,0)), f.x), mix(awH(i + vec3(0,1,0)), awH(i + vec3(1,1,0)), f.x), f.y), mix(mix(awH(i + vec3(0,0,1)), awH(i + vec3(1,0,1)), f.x), mix(awH(i + vec3(0,1,1)), awH(i + vec3(1,1,1)), f.x), f.y), f.z); }
` + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
  float awM = smoothstep(0.2, 0.4, vFeel.y), awG = awN(vRest * 42.0) * 0.6 + awN(vRest * 110.0) * 0.4;
  float awFine = clamp(1.0 - fwidth(vRest.y) * 260.0, 0.0, 1.0);
  float awS = smoothstep(0.62, 0.9, awN(vec3(vRest.x * 60.0, vRest.y * 520.0, vRest.z * 60.0))) * awFine;
  float awC = (0.5 + 0.5 * sin(vRest.y * 1500.0) * sin((vRest.x + vRest.z) * 1500.0)) * awFine;
  diffuseColor.rgb *= mix(0.86 + 0.28 * awG - 0.10 * awC, 0.80 + 0.36 * awG + 0.22 * awS, awM);`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n  roughnessFactor = clamp(vFeel.x + (awG - 0.5) * 0.35 * awM, 0.08, 1.0);')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n  metalnessFactor = vFeel.y;')
      .replace('#include <opaque_fragment>', '  if (!gl_FrontFacing) outgoingLight *= 0.3; // (28 Dec) the lining of a coat or a gown is in its own shade: it was lit as if it faced the sky\n#include <opaque_fragment>');
  };
  m.customProgramCacheKey = () => 'aw-armour-2';
  return (shared = m);
}
const mixC = (a, b, k) => a.clone().lerp(b, k);
// (leather is dark, well away from any skin: a brown bodice or a tall boot read as bare from the game's camera)
function paints(code) {
  const [p, t, g, h, c] = PAINT[code >> 5].map((c) => new THREE.Color(c));
  if (g) return [p, t, g.multiplyScalar(1.7), h, c];
  const stone = new THREE.Color(RARITIES[code & 7]?.color || 0xffffff);
  return [p, t, stone.multiplyScalar(1.7), mixC(new THREE.Color(0x3c2a22), p, 0.16), mixC(p, new THREE.Color(0x1c2030), 0.35)];
}

/** One skinned mesh of the family pieces worn (codes by slot, 0 for the rest), or null. look: the wearer's full look. */
export function makeArmour(body, codes, cls, look) {
  const bones = {}, sex = look.body === 'm' ? 'm' : 'f', slide = bodySlide(look), wear = [];
  body.skeleton.bones.forEach((b, i) => { bones[b.name] = { i, p: new THREE.Vector3().setFromMatrixPosition(body.skeleton.boneInverses[i].clone().invert()) }; });
  let nv = 0, nt = 0;
  for (const [k, slot] of ['helm', 'chest', 'boots'].entries()) {
    const code = codes[k], F = code && familyOf(code);
    if (!F || !F.data) continue;
    const D = F.data[sex], lv = code & 8 ? 2 : F.tiers[code >> 5], paint = paints(code), rest = bodySlide.rest(sex); // each bone's rest place, from the Head
    const at = D.bones.map((name) => { const b = bones[name] || bones.Hip, s = rest[name]; return [b.i, b.p.x - s[0], b.p.y - s[1], b.p.z - s[2]]; });
    for (const G of D.groups) if (G.slot === slot && G.lv <= lv && G.cls.includes(cls)) { wear.push([D, G, paint, at, slot !== 'helm' && slide]); nv += G.v[1]; nt += G.t[1]; }
  }
  if (!nt) return null;
  const xyz = new Float32Array(nv * 3), rgb = new Float32Array(nv * 3), feel = new Float32Array(nv * 2), skin = new Uint16Array(nv * 4), weight = new Float32Array(nv * 4), tri = new (nv > 65535 ? Uint32Array : Uint16Array)(nt);
  let v = 0, t = 0;
  for (const [D, G, paint, at, d] of wear) {
    for (let q = G.t[0]; q < G.t[0] + G.t[1]; q++) tri[t++] = D.tri[q] + v;
    for (let i = G.v[0]; i < G.v[0] + G.v[1]; i++, v++) {
      let x = 0, y = 0, z = 0;
      for (let h = 0; h < 3; h++) { const b = at[D.bi[i * 3 + h]], w = D.bw[i * 3 + h] / 255; skin[v * 4 + h] = b[0]; weight[v * 4 + h] = w; x += b[1] * w; y += b[2] * w; z += b[3] * w; }
      const n = D.near[i] * 3, c = paint[D.ch[i]], sh = D.sh[i] / 160, f = FEEL[D.ch[i]];
      xyz[v * 3] = x + D.pos[i * 3 + 2] / 16000 + (d ? d[n + 2] : 0); xyz[v * 3 + 1] = y + D.pos[i * 3 + 1] / 16000 + (d ? d[n + 1] : 0); xyz[v * 3 + 2] = z + D.pos[i * 3] / 16000 + (d ? d[n] : 0);
      rgb[v * 3] = c.r * sh; rgb[v * 3 + 1] = c.g * sh; rgb[v * 3 + 2] = c.b * sh; feel[v * 2] = f[0]; feel[v * 2 + 1] = f[1];
    }
  }
  softWeights(body.skeleton, skin, weight); // (2.66.0) elbows and knees bend as the body's do
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(xyz, 3));
  g.setAttribute('color', new THREE.BufferAttribute(rgb, 3));
  g.setAttribute('awFeel', new THREE.BufferAttribute(feel, 2));
  g.setAttribute('skinIndex', new THREE.BufferAttribute(skin, 4));
  g.setAttribute('skinWeight', new THREE.BufferAttribute(weight, 4));
  g.setIndex(new THREE.BufferAttribute(tri, 1));
  g.computeVertexNormals();
  const mesh = new THREE.SkinnedMesh(g, material());
  mesh.name = 'Armour';
  mesh.bind(body.skeleton, new THREE.Matrix4());
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.boundingSphere = body.boundingSphere?.clone() || null;
  return mesh;
}

/**
 * The skin and cloth under a plate moves as the plate does, so no sleeve or collar comes up through it when an arm is
 * raised (armour.py pins: the points each piece covers, and the weights they take); put back when the piece comes off.
 */
export function pinSkin(f, codes, cls, sex) {
  const g = f.sculpt, body = f.body;
  if (f.pinned && f.pinned.g === g) { g.attributes.skinIndex.array.set(f.pinned.skin); g.attributes.skinWeight.array.set(f.pinned.weight); g.attributes.skinIndex.needsUpdate = g.attributes.skinWeight.needsUpdate = true; }
  f.pinned = null;
  if (!g || !g.userData.headFrom) return;
  const S = g.attributes.skinIndex, W = g.attributes.skinWeight, at = {};
  for (const [k, slot] of ['helm', 'chest', 'boots'].entries()) {
    const F = codes[k] && familyOf(codes[k]), D = F && F.data && F.data[sex];
    if (!D) continue;
    for (const G of D.groups) {
      if (G.slot !== slot || !G.p[1] || !G.cls.includes(cls)) continue;
      if (!f.pinned) {
        f.pinned = { g, skin: S.array.slice(0, g.userData.headFrom * 4), weight: W.array.slice(0, g.userData.headFrom * 4) };
        body.skeleton.bones.forEach((b, i) => { at[b.name] = i; });
      }
      for (let q = G.p[0]; q < G.p[0] + G.p[1]; q++) {
        const i = D.pi[q] * 4;
        const sum = D.pw[q * 3] + D.pw[q * 3 + 1] + D.pw[q * 3 + 2];
        for (let h = 0; h < 3; h++) { S.array[i + h] = at[D.bones[D.pb[q * 3 + h]]] ?? at.Hip; W.array[i + h] = D.pw[q * 3 + h] / sum; }
        W.array[i + 3] = 0;
      }
    }
  }
  if (f.pinned) { softWeights(body.skeleton, S.array, W.array); S.needsUpdate = W.needsUpdate = true; }
}

/**
 * Hair under a helm: every point of the head and hair that a helm covers is drawn in beneath it (nine hairstyles, one
 * helm), and let out again when the helm comes off. f: the hero's fitting (appearance.js).
 */
export function tuckHair(f, code, cls, sex) {
  const F = code && familyOf(code), grid = F && F.data && F.data[sex].tuck[cls], g = f.sculpt, body = f.body;
  if (f.tucked && f.tucked.g === g) { g.attributes.position.array.set(f.tucked.was, f.tucked.from); g.attributes.position.needsUpdate = true; }
  f.tucked = null;
  if (!grid || !g || !g.userData.headFrom) return;
  const from = g.userData.headFrom * 3, A = g.attributes.position.array, k = body.skeleton.bones.findIndex((b) => b.name === 'Head');
  f.tucked = { g, from, was: A.slice(from) };
  const to = body.skeleton.boneInverses[k], head = new THREE.Vector3().setFromMatrixPosition(to.clone().invert()), v = new THREE.Vector3(), back = body.bindMatrix.clone().invert();
  for (let i = from; i < A.length; i += 3) {
    v.fromArray(A, i).applyMatrix4(body.bindMatrix).sub(head); // [front, up, right]
    const x = -v.z, y = -v.x - 0.006, z = v.y - 0.085, r = Math.hypot(x, y, z);
    if (r < 0.06) continue;
    const e = (Math.asin(z / r) / Math.PI + 0.5) * 12, a = ((Math.atan2(x, -y) / (2 * Math.PI) + 1) % 1) * 32, j = Math.min(11, Math.floor(e)), q = Math.floor(a) % 32, q2 = (q + 1) % 32, u = a - Math.floor(a), w = e - j;
    const c = [grid[j * 32 + q], grid[j * 32 + q2], grid[(j + 1) * 32 + q], grid[(j + 1) * 32 + q2]];
    if (!(c[0] && c[1] && c[2] && c[3])) continue;
    const R = ((c[0] * (1 - u) + c[1] * u) * (1 - w) + (c[2] * (1 - u) + c[3] * u) * w) / 1000 - 0.011;
    if (r <= R) continue;
    const s = (R - 0.004 + Math.min(0.009, (r - R) * 0.15)) / r; // (still one strand over another)
    v.set(-(y * s + 0.006), z * s + 0.085, -x * s).add(head).applyMatrix4(back).toArray(A, i);
  }
  g.attributes.position.needsUpdate = true;
}
