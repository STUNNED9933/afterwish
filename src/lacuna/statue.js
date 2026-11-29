// (1.5.1) Statues: the people and beasts past the few drawn as live, animated bodies. Each model is posed once
// (standing, in its idle), baked into one still mesh, thinned (vertex clustering: close points merged, so a body
// of 10,000 triangles keeps a thousand or two, plenty at thirty metres and more), and drawn instanced: one draw
// for every statue of a model. Each statue keeps its owner's tint (a coat, an elite's ember) as its own colour.
// Until a model's statue is ready its owners keep their cheap shapes (a moment, at the start).
import * as THREE from 'three';
import { loadRigged } from '../render/rigged.js';
import { makeCreature } from '../render/creatures.js';

const WHITE = new THREE.Color(0xffffff);

/** A body's own colour, as the live body would wear it (makeCreature: tint, darkening, a villager's coat). */
export function statueColour(spec, out = new THREE.Color()) {
  out.copy(WHITE);
  if (spec.tint) out.lerp(new THREE.Color(spec.tint), 0.45);
  if (spec.dark) out.multiplyScalar(spec.dark);
  if (spec.vary) out.lerp(new THREE.Color(spec.vary), spec.varyK || 0.15);
  return out;
}

/** The model posed and baked into one still, thinned mesh (in the body's own space: +Z its front, y up). */
export function bakeStatue(tpl, spec, cells = 15) {
  const plain = { ...spec, tint: undefined, dark: undefined, vary: undefined, glow: undefined, weapon: undefined };
  const body = makeCreature(tpl, plain);
  for (let i = 0; i < 4; i++) body.update(0.05, { moving: false }); // settled into its idle
  const g = body.group;
  if (spec.back) g.position.z = -spec.back;
  g.updateMatrixWorld(true);
  const pos = [], uv = [], idx = [];
  let map = null, colour = null;
  const v = new THREE.Vector3();
  g.traverse((o) => {
    if (!o.isMesh || !o.geometry || !o.geometry.attributes.position) return;
    if (o.isSkinnedMesh && o.skeleton) o.skeleton.update();
    const geo = o.geometry, n = geo.attributes.position.count, base = pos.length / 3;
    const m = Array.isArray(o.material) ? o.material[0] : o.material;
    if (!map && m && m.map) map = m.map;
    if (!colour && m && m.color) colour = m.color.clone();
    for (let i = 0; i < n; i++) {
      o.getVertexPosition(i, v);
      v.applyMatrix4(o.matrixWorld);
      pos.push(v.x, v.y, v.z);
      if (geo.attributes.uv) uv.push(geo.attributes.uv.getX(i), geo.attributes.uv.getY(i));
      else uv.push(0, 0);
    }
    if (geo.index) for (let i = 0; i < geo.index.count; i++) idx.push(base + geo.index.getX(i));
    else for (let i = 0; i < n; i++) idx.push(base + i);
  });
  if (!pos.length) return null;
  // thinned: the points snapped to a grid a body's height / cells apart, the triangles that close up dropped
  let lo = Infinity, hi = -Infinity;
  for (let i = 1; i < pos.length; i += 3) { lo = Math.min(lo, pos[i]); hi = Math.max(hi, pos[i]); }
  const cell = Math.max(0.01, (hi - lo) / cells);
  const key = new Map(), remap = new Int32Array(pos.length / 3), P = [], U = [];
  for (let i = 0; i < pos.length / 3; i++) {
    const k = `${Math.round(pos[i * 3] / cell)},${Math.round(pos[i * 3 + 1] / cell)},${Math.round(pos[i * 3 + 2] / cell)}`;
    let j = key.get(k);
    if (j === undefined) { j = P.length / 3; key.set(k, j); P.push(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]); U.push(uv[i * 2], uv[i * 2 + 1]); }
    remap[i] = j;
  }
  const I = [], seen = new Set();
  for (let t = 0; t < idx.length; t += 3) {
    const a = remap[idx[t]], b = remap[idx[t + 1]], c = remap[idx[t + 2]];
    if (a === b || b === c || a === c) continue;
    const s = [a, b, c].sort((p, q) => p - q).join(',');
    if (seen.has(s)) continue;
    seen.add(s);
    I.push(a, b, c);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  geo.setIndex(I);
  geo.computeVertexNormals();
  geo.computeBoundingSphere();
  const mat = new THREE.MeshLambertMaterial({ map, color: colour || WHITE });
  body.dispose && body.dispose();
  return { geo, mat, tris: I.length / 3, from: idx.length / 3 };
}

/** Every statue of every model, drawn instanced: `begin()`, `put()` each one, `end()`, each frame. */
export class Statues {
  constructor(scene) {
    this.scene = scene;
    this.kinds = new Map(); // key -> { mesh, n } (or null while its model loads)
    this.loading = new Set();
    this.col = new THREE.Color();
  }
  keyOf(spec) { return `${spec.model}:${spec.height}:${spec.back || 0}`; }
  /** Its statue's kind, ready (or null: its model is on its way, asked for now). */
  kind(spec) {
    const k = this.keyOf(spec);
    const got = this.kinds.get(k);
    if (got) return got;
    if (!this.loading.has(k)) {
      this.loading.add(k);
      loadRigged(spec.model).then((tpl) => {
        if (!tpl) return;
        const s = bakeStatue(tpl, spec);
        if (!s) return;
        this.kinds.set(k, this.make(s, 16));
      }).catch(() => {});
    }
    return null;
  }
  make(s, cap) {
    const mesh = new THREE.InstancedMesh(s.geo, s.mat, cap);
    mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3).fill(1), 3);
    mesh.castShadow = false; // (a still body at thirty metres and more: its shadow would double its cost for nothing)
    mesh.frustumCulled = false;
    mesh.count = 0;
    this.scene.add(mesh);
    return { mesh, n: 0, s, cap };
  }
  begin() { for (const k of this.kinds.values()) k.n = 0; }
  /** One statue for `spec` at matrix `m`: false if its model is not ready yet (draw it the cheap way). */
  put(spec, m) {
    let k = this.kind(spec);
    if (!k) return false;
    if (k.n >= k.cap) {
      // more of them than room: a mesh twice the size (rare: the first busy street)
      const bigger = this.make(k.s, k.cap * 2);
      for (let i = 0; i < k.n; i++) {
        k.mesh.getMatrixAt(i, this._m || (this._m = new THREE.Matrix4()));
        bigger.mesh.setMatrixAt(i, this._m);
        k.mesh.getColorAt(i, this.col);
        bigger.mesh.setColorAt(i, this.col);
      }
      bigger.n = k.n;
      this.scene.remove(k.mesh);
      k.mesh.dispose();
      this.kinds.set(this.keyOf(spec), bigger);
      k = bigger;
    }
    k.mesh.setMatrixAt(k.n, m);
    k.mesh.setColorAt(k.n, statueColour(spec, this.col));
    k.n++;
    return true;
  }
  end() {
    for (const k of this.kinds.values()) {
      k.mesh.count = k.n;
      k.mesh.instanceMatrix.needsUpdate = true;
      if (k.mesh.instanceColor) k.mesh.instanceColor.needsUpdate = true;
    }
  }
  set visible(on) { for (const k of this.kinds.values()) k.mesh.visible = on; }
}
