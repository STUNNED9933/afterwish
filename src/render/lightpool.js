// (1.53) A fixed number of point lights, always.
//
// Ko Ko, 9 December 2026: "game still lags a little when entering new maps" (and before: "lag spikes when players first
// kill enemies"). Measured (tools/perf/enter.py, tools/perf/lights.py): three.js builds each shader for an exact number
// of lights. A road map has one point light (the hero's); a champion carries one, a chest one, a tear one, a town two.
// So when a champion walked into the scene, or died, the number changed and EVERY lit material on the map was compiled
// again, in that frame: the hitch. The fix is that the number never changes: the scene holds the hero's light and
// SLOTS more, for good. Everything else that glows is a ProxyLight: it looks like a light to the code that owns it
// (colour, intensity, distance, decay, position, added to a group), but three does not count it; each frame the nearest
// few to the middle of the picture are shone through the slots, eased in and out so nothing pops.
import * as THREE from 'three';

export const SLOTS = 3;
let stamp = 0; // (a new proxy anywhere: look the scene over again)

export class ProxyLight extends THREE.Object3D {
  constructor(color = 0xffffff, intensity = 1, distance = 0, decay = 2) {
    super();
    this.isProxyLight = true;
    this.type = 'ProxyLight';
    this.color = new THREE.Color(color);
    this.intensity = intensity;
    this.distance = distance;
    this.decay = decay;
    stamp++;
  }
  dispose() {}
}

export class LightPool {
  constructor(scene) {
    this.scene = scene;
    this.slots = [];
    for (let i = 0; i < SLOTS; i++) {
      const l = new THREE.PointLight(0xffffff, 0, 10, 2);
      l.name = 'pool-light-' + i;
      scene.add(l);
      this.slots.push({ light: l, src: null, k: 0 });
    }
    this.list = [];
    this.seen = -1;
    this.tick = 0;
    this.tmp = new THREE.Vector3();
  }
  /** Look the scene over for proxies (a new map, a new proxy made, and now and then). */
  scan() {
    this.list.length = 0;
    this.scene.traverse((o) => { if (o.isProxyLight) this.list.push(o); });
    this.seen = stamp;
  }
  /** Each frame: `at` is the middle of the picture (the camera's target). */
  update(dt, at) {
    if (this.seen !== stamp || this.tick++ % 30 === 0) this.scan();
    // what is lit, in the scene and showing, nearest first (by how far inside its reach the middle of the picture is)
    const live = [];
    for (const p of this.list) {
      if (!(p.intensity > 0)) continue;
      let ok = true, q = p;
      for (; q.parent; q = q.parent) if (!q.visible) { ok = false; break; }
      if (!ok || !q.visible || q !== this.scene) continue;
      const e = p.matrixWorld.elements, d = Math.hypot(e[12] - at.x, e[14] - at.z);
      const reach = p.distance > 0 ? p.distance : 20;
      if (d > reach + 24) continue;
      live.push({ p, score: reach - d });
    }
    live.sort((a, b) => b.score - a.score);
    const want = live.slice(0, SLOTS).map((x) => x.p);
    const ease = 1 - Math.exp(-10 * dt);
    // a slot keeps its light while that light is still wanted; a freed slot fades out, then takes the next
    for (const s of this.slots) if (s.src && !want.includes(s.src)) s.leaving = true; else s.leaving = false;
    for (const p of want) {
      if (this.slots.some((s) => s.src === p)) continue;
      const free = this.slots.find((s) => !s.src) || this.slots.find((s) => s.leaving && s.k < 0.05);
      if (free) { free.src = p; free.k = 0; free.leaving = false; }
    }
    for (const s of this.slots) {
      const L = s.light;
      if (!s.src) { L.intensity = 0; continue; }
      s.k += ((s.leaving ? 0 : 1) - s.k) * ease;
      if (s.leaving && s.k < 0.02) { s.src = null; s.k = 0; L.intensity = 0; continue; }
      const p = s.src, e = p.matrixWorld.elements;
      L.position.set(e[12], e[13], e[14]);
      L.color.copy(p.color);
      L.distance = p.distance;
      L.decay = p.decay;
      L.intensity = p.intensity * s.k;
    }
  }
}
