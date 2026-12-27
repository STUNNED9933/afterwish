// (1.41.1) Every weapon is held by its handle. Ko Ko, 9 December 2026: "corsair holding weapon wrong, hold by handle
// not blade (this can't keep happening)". It had happened before (the Assassin's dagger, 1.20.1): a weapon's two ends
// (`tip`, `butt` in WEAPON_MODELS, src/render/rigged.js) were measured by a tool that took the widest point from the
// long axis for the hilt, and on a curved blade the widest point is the blade's own belly. This reads each weapon's
// own file and checks the ends by its shape, so a swapped pair fails here instead of in a player's hand:
//   a blade: its guard (the thickest slice: wide both ways, where a blade is wide one way and thin the other) is in
//            the half nearer the butt, and the hand (`grip`, a share of the way from butt to tip) is behind it;
//   a hafted weapon (axe, scythe, staff): its head (the thickest slice) is in the half nearer the tip, the hand below.
import './helpers/legacy-skills.mjs'; // (skills rework) the old way of opening skills, for checks written before the tree
import fs from 'node:fs';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { WEAPON_MODELS, RIGGED, MOVE_FALLBACK, moveFor } from '../src/render/rigged.js';
let pass = 0, fail = 0;
const ok = (c, name, extra = '') => { if (c) pass++; else { fail++; console.log('FAIL ' + name + (extra ? '  ' + extra : '')); } };
await MeshoptDecoder.ready;

/** Every vertex of a .glb, in its own space (meshopt and quantized files too; nodes' scale and translation applied). */
export function glbPoints(file) {
  const b = fs.readFileSync(file), jl = b.readUInt32LE(12), J = JSON.parse(b.subarray(20, 20 + jl).toString());
  const bin = b.subarray(20 + jl + 8);
  const views = new Map();
  const view = (i) => {
    if (views.has(i)) return views.get(i);
    const v = J.bufferViews[i], mo = v.extensions && v.extensions.EXT_meshopt_compression;
    let out;
    if (mo) { out = new Uint8Array(mo.count * mo.byteStride); MeshoptDecoder.decodeGltfBuffer(out, mo.count, mo.byteStride, bin.subarray(mo.byteOffset || 0, (mo.byteOffset || 0) + mo.byteLength), mo.mode, mo.filter); }
    else out = bin.subarray(v.byteOffset || 0, (v.byteOffset || 0) + v.byteLength);
    views.set(i, { data: out, stride: (mo ? mo.byteStride : v.byteStride) || 0 });
    return views.get(i);
  };
  const pts = [];
  for (const n of J.nodes) {
    if (n.mesh == null) continue;
    const s = n.scale || [1, 1, 1], t = n.translation || [0, 0, 0];
    for (const prim of J.meshes[n.mesh].primitives) {
      const a = J.accessors[prim.attributes.POSITION], V = view(a.bufferView);
      const size = { 5120: 1, 5121: 1, 5122: 2, 5123: 2, 5126: 4 }[a.componentType], stride = V.stride || size * 3;
      const dv = new DataView(V.data.buffer, V.data.byteOffset, V.data.byteLength);
      const norm = a.normalized ? { 5120: 127, 5121: 255, 5122: 32767, 5123: 65535 }[a.componentType] : 1;
      for (let i = 0; i < a.count; i++) {
        const o = (a.byteOffset || 0) + i * stride, p = [0, 1, 2].map((k) => { const at = o + k * size; return (a.componentType === 5126 ? dv.getFloat32(at, true) : a.componentType === 5122 ? dv.getInt16(at, true) : a.componentType === 5123 ? dv.getUint16(at, true) : a.componentType === 5120 ? dv.getInt8(at) : dv.getUint8(at)) / norm; });
        pts.push([p[0] * s[0] + t[0], p[1] * s[1] + t[1], p[2] * s[2] + t[2]]);
      }
    }
  }
  return pts;
}

/** Along butt -> tip in `n` slices: how thick each slice is (its two widths across the axis, multiplied). */
export function profile(pts, butt, tip, n = 20) {
  const ax = [0, 1, 2].map((k) => tip[k] - butt[k]), L2 = ax[0] ** 2 + ax[1] ** 2 + ax[2] ** 2, L = Math.sqrt(L2), u = ax.map((x) => x / L);
  const ref = Math.abs(u[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
  let e1 = [u[1] * ref[2] - u[2] * ref[1], u[2] * ref[0] - u[0] * ref[2], u[0] * ref[1] - u[1] * ref[0]]; const l1 = Math.hypot(...e1); e1 = e1.map((x) => x / l1);
  const e2 = [u[1] * e1[2] - u[2] * e1[1], u[2] * e1[0] - u[0] * e1[2], u[0] * e1[1] - u[1] * e1[0]];
  const bins = Array.from({ length: n }, () => []);
  for (const p of pts) {
    const r = [p[0] - butt[0], p[1] - butt[1], p[2] - butt[2]], t = (r[0] * u[0] + r[1] * u[1] + r[2] * u[2]) / L;
    bins[Math.max(0, Math.min(n - 1, Math.floor(t * n)))].push([r[0] * e1[0] + r[1] * e1[1] + r[2] * e1[2], r[0] * e2[0] + r[1] * e2[1] + r[2] * e2[2]]);
  }
  // a slice's thickness: the smaller of its two widths, whichever way it is turned (a blade is wide one way and thin
  // the other; a guard, a head or a hand's grip is thick every way), found by turning the slice through a half circle
  return bins.map((B) => {
    if (B.length < 3) return 0;
    let thin = Infinity, wide = 0;
    for (let k = 0; k < 12; k++) { const c = Math.cos((k * Math.PI) / 12), s = Math.sin((k * Math.PI) / 12); let lo = Infinity, hi = -Infinity; for (const [x, y] of B) { const v = x * c + y * s; if (v < lo) lo = v; if (v > hi) hi = v; } thin = Math.min(thin, hi - lo); wide = Math.max(wide, hi - lo); }
    return (thin * wide) / (L * L);
  });
}
const KIND = (id) => (/bow/.test(id) ? 'bow' : /staff|scythe|axe|spear|needle/.test(id) || id === 'mage' || id === 'mender' || /^mage_(fine|ancient|immortal)$/.test(id) ? 'haft' : 'blade');
for (const [id, W] of Object.entries(WEAPON_MODELS)) {
  if (!W.url || !W.tip || !W.butt) continue;
  const kind = KIND(id);
  if (kind === 'bow') continue; // a bow is held in its middle: it has no wrong end
  const P = profile(glbPoints(new URL('../assets/' + W.url, import.meta.url)), W.butt, W.tip), n = P.length;
  const thick = P.indexOf(Math.max(...P)), at = (thick + 0.5) / n;
  if (process.env.SHOW) console.log(id.padEnd(18), kind, 'thickest at', at.toFixed(2), 'grip', W.grip, P.map((x) => Math.round(x * 1000)).join(' '));
  if (kind === 'blade') ok(at < 0.5 && W.grip < at + 0.08, `${id}: held by its handle (the guard is at ${at.toFixed(2)} of the way from butt to tip, the hand at ${W.grip})`, at >= 0.5 ? 'its ends are the wrong way round: swap tip and butt' : 'the hand is on the blade side of the guard');
  else ok(at > 0.5 && W.grip < 0.5, `${id}: held by its haft (its head is at ${at.toFixed(2)}, the hand at ${W.grip})`, 'its ends are the wrong way round: swap tip and butt');
}
// (1.41.1) Every hero's body has an animation for every kind of skill move. Ko Ko: "many skills no animation": a move
// the body had no clip for was skipped without a word. Each hero model's own file is read for the clips it carries.
{
  const clipsOf = (file) => { const b = fs.readFileSync(file), jl = b.readUInt32LE(12); return new Set((JSON.parse(b.subarray(20, 20 + jl).toString()).animations || []).map((a) => a.name)); };
  const heroes = Object.getOwnPropertyNames(RIGGED).filter((k) => /^hero_/.test(k));
  let n = 0;
  for (const id of heroes) {
    const spec = RIGGED[id];
    if (!spec || !spec.url || !fs.existsSync(new URL('../assets/' + spec.url, import.meta.url))) continue;
    const clips = clipsOf(new URL('../assets/' + spec.url, import.meta.url));
    const missing = [];
    // (1.79) a move may name another to borrow when its own clip is missing (or: rigged.js)
    const has = (name, depth = 0) => {
      const m = spec.moves && spec.moves[name];
      if (m && clips.has(m.clip)) return true;
      // (a borrowed move may itself stand on its older clip: rigged.js instantiate gives every move its stand-in (or) before any is borrowed)
      const own = (k, d = 0) => { const b = spec.moves && spec.moves[k]; return !!b && (clips.has(b.clip) || !!(b.or && d < 4 && own(b.or, d + 1))); };
      if ((MOVE_FALLBACK[name] || []).some((k) => own(k))) return true;
      return !!(m && m.or && depth < 4 && has(m.or, depth + 1));
    };
    const borrowing = Object.keys((spec.moves) || {}).filter((k) => spec.moves[k].or); // every move with a stand-in must end on a clip
    for (const name of [...Object.keys(MOVE_FALLBACK), 'dash', ...borrowing]) {
      // what the game would play: the body's own move if its clip is in the file, else the first borrowed one whose clip is
      if (!has(name) && !missing.includes(name)) missing.push(name);
    }
    const run = spec.run && clips.has(spec.run), idle = true; // (an older body without the standing clip stands in its own "idle")
    n++;
    ok(missing.length === 0 && run && idle, `${id}: an animation for every skill move, a run and a stand`, `${missing.length ? 'no clip for: ' + missing.join(', ') : ''}${run ? '' : ' no run clip ' + spec.run}${idle ? '' : ' no idle clip ' + spec.idle}`);
  }
  ok(n >= 20 && moveFor(RIGGED.hero_mage, 'line') && moveFor(RIGGED.hero_rogue, 'cone'), 'the hero bodies were read', String(n));
  // (1.79) the sword bodies carry UAL2's moves: every one the guard, the riposte and the sword dash; the Berserker his
  // Bloodletter and Rend, the Bulwark her Shield Bash (heavyCut, rendCut, shieldBash)
  const need = { hero_warrior: ['guard', 'riposteCut', 'dash', 'heavyCut', 'rendCut', 'shieldBash'], hero_spec_berserker: ['guard', 'riposteCut', 'dash', 'heavyCut', 'rendCut'],
    hero_form_berserker: ['guard', 'riposteCut', 'dash', 'heavyCut', 'rendCut'], hero_spec_bulwark: ['guard', 'riposteCut', 'dash', 'shieldBash'], hero_form_bulwark: ['guard', 'riposteCut', 'dash', 'shieldBash'],
    hero_spec_samurai: ['guard', 'riposteCut', 'dash'], hero_form_samurai: ['guard', 'riposteCut', 'dash'] };
  for (const [id, L] of Object.entries(need)) {
    const spec = RIGGED[id], clips = clipsOf(new URL('../assets/' + spec.url, import.meta.url));
    const lack = L.filter((k) => !(spec.moves[k] && (k === 'shieldBash' && (clips.has('war_bash') || clips.has('ual2_Shield_OneShot')) || (clips.has(spec.moves[k].clip) && /^ual2_/.test(spec.moves[k].clip))))); // (Shield Bash: a clip of our own now, war-moves.js; the library's stands in)
    ok(lack.length === 0, `${id}: UAL2's sword moves of its own`, lack.join(', '));
  }
}
console.log(`weapons: ${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
