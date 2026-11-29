// Lacuna (Chapter 2), phase 2: what combat looks like. Arrows in flight (drawn here from the shots the sim or the
// server reports: where they really land is the sim's business, these stop at the first beast they reach),
// damage numbers, health bars over hurt beasts, rings for the Berserker's slam and whirlwind, a glow for
// Bloodrage, and a puff where a beast falls.
import * as THREE from 'three';
import { heightAt } from './land.js';
// (1.5) the hills: marks on the ground follow it (a flat disc on a slope would sink into it)
function conform(geo, x, z, y0, lift = 0.07) {
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) pos.setY(i, heightAt(x + pos.getX(i), z + pos.getZ(i)) - y0 + lift);
  pos.needsUpdate = true;
  geo.computeBoundingSphere();
  return geo;
}

const ARROW_Y = 0.62; // (0.99.27) the bow of a boy a metre tall (it was a grown man's: arrows over his head)

export class Fx {
  constructor(scene, layer) {
    this.scene = scene;
    this.layer = layer; // a DOM element over the canvas, for numbers and bars
    this.arrows = [];
    this.rings = [];
    this.puffs = [];
    this.nums = [];
    this.bars = new Map(); // beast id -> div
    const shaft = new THREE.CylinderGeometry(0.025, 0.025, 0.9, 5).rotateX(Math.PI / 2);
    const tip = new THREE.ConeGeometry(0.06, 0.18, 6).rotateX(Math.PI / 2).translate(0, 0, 0.54);
    this.arrowGeo = { shaft, tip };
    this.mats = {
      shaft: new THREE.MeshBasicMaterial({ color: 0x8a6a44 }),
      tip: new THREE.MeshBasicMaterial({ color: 0xdfe6ee }),
      deadeye: new THREE.MeshBasicMaterial({ color: 0xffe9a0, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false }),
      trail: new THREE.MeshBasicMaterial({ color: 0xfff2c0, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false }),
    };
    this.ringGeo = new THREE.RingGeometry(0.85, 1, 48).rotateX(-Math.PI / 2);
    this.puffGeo = new THREE.IcosahedronGeometry(1, 1);
    this.v = new THREE.Vector3();
    this.rage = new THREE.Mesh(new THREE.RingGeometry(0.55, 0.95, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xff3a2a, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
    this.rage.position.y = 0.06;
    scene.add(this.rage);
  }

  /** An arrow leaving (x, z) along (dx, dz). */
  shot({ x, z, dx, dz, speed, range, kind, y = ARROW_Y, ray = null }) {
    const g = new THREE.Group();
    const big = kind === 'deadeye';
    const shaft = new THREE.Mesh(this.arrowGeo.shaft, big ? this.mats.deadeye : this.mats.shaft);
    const tip = new THREE.Mesh(this.arrowGeo.tip, big ? this.mats.deadeye : this.mats.tip);
    g.add(shaft, tip);
    if (big) {
      const trail = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.01, 4, 6).rotateX(Math.PI / 2).translate(0, 0, -2.2), this.mats.trail);
      g.add(trail);
      g.scale.setScalar(1.6);
    }
    g.position.set(x, y, z);
    g.lookAt(x + dx, y, z + dz);
    this.scene.add(g);
    this.arrows.push({ g, x, z, y, y0: y, flown: 0, ray, dx, dz, speed, left: range, big, kind });
  }

  /**
   * (0.99.28) Your own arrows rise (or fall) from the bow onto the line through the crosshair, within a few metres:
   * scoped, the arrow flies into the middle of the reticle instead of along the ground at bow height below it.
   * (Where it can hit is the sim's flat path; this is only where it is drawn.)
   */
  arrowY(a) {
    const r = a.ray;
    if (!r) return a.y0;
    const h = Math.hypot(r.dx, r.dz) || 1e-6;
    const s = ((a.x - r.x) * r.dx + (a.z - r.z) * r.dz) / h; // how far along the crosshair's line, over the ground
    const onRay = Math.max(heightAt(a.x, a.z) + 0.12, r.y + (r.dy / h) * s); // (1.5) never under the hill
    const k = Math.min(1, a.flown / 4);
    return a.y0 + (onRay - a.y0) * k * k * (3 - 2 * k);
  }

  /**
   * (0.99.27) An arrow struck at (x, z) (the sim says so): the one in flight nearest there stops in it, there. So an
   * arrow that hits is seen to hit, even when the beast drawn is a step behind the beast the sim moved.
   */
  landed(x, z) {
    let best = -1, bd = 3.5 * 3.5;
    for (let i = 0; i < this.arrows.length; i++) {
      const a = this.arrows[i];
      if (a.big || a.stuck !== undefined) continue;
      // nearest, and not yet far past it
      const d = (a.x - x) ** 2 + (a.z - z) ** 2, ahead = (x - a.x) * a.dx + (z - a.z) * a.dz;
      if (d < bd && ahead > -1.5) { bd = d; best = i; }
    }
    if (best < 0) return;
    const a = this.arrows[best];
    a.x = x - a.dx * 0.35; a.z = z - a.dz * 0.35;
    a.g.position.set(a.x, a.y, a.z);
    a.stuck = 0.18; // a beat in the beast, then gone
  }

  /** (0.99.27) Where a cut lands: a pale fan on the ground, its true reach and width, gone in a moment. */
  arc(x, z, facing, r, width) {
    const y0 = heightAt(x, z);
    const geo = conform(new THREE.RingGeometry(0.25, r, 24, 4, -facing - width / 2, width).rotateX(-Math.PI / 2), x, z, y0);
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0xfff0d0, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    m.position.set(x, y0, z);
    this.scene.add(m);
    this.fans = this.fans || [];
    this.fans.push({ m, t: 0 });
  }

  ring(x, z, r, colour = 0xffd27a, life = 0.45, y = null) {
    const m = new THREE.Mesh(this.ringGeo, new THREE.MeshBasicMaterial({ color: colour, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    m.position.set(x, y ?? heightAt(x, z) + 0.12, z); // (1.5) on the hill there ((1.5.1) or on the water)
    m.scale.setScalar(r * 0.3);
    this.scene.add(m);
    this.rings.push({ m, r, t: 0, life });
  }

  puff(x, z, colour = 0xd8d2c4) {
    const m = new THREE.Mesh(this.puffGeo, new THREE.MeshBasicMaterial({ color: colour, transparent: true, opacity: 0.7, depthWrite: false }));
    m.position.set(x, heightAt(x, z) + 0.8, z);
    m.scale.setScalar(0.4);
    this.scene.add(m);
    this.puffs.push({ m, t: 0 });
  }

  /**
   * (1.5.1) A lane on the ground, from (x, z) along `facing`, `len` long and `w` wide: red, darkening until it
   * strikes (`warn` seconds). A spell that goes straight through (Vesper's Tear Lance).
   */
  lane(x, z, facing, len, w, warn) {
    const y0 = heightAt(x, z);
    const geo = conform(new THREE.PlaneGeometry(len, w, Math.max(2, Math.round(len / 1.5)), 2).rotateX(-Math.PI / 2).translate(len / 2, 0, 0).rotateY(-facing), x, z, y0, 0.08);
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ fog: false, color: 0xff3a2a, transparent: true, opacity: 0.12, depthWrite: false, side: THREE.DoubleSide }));
    m.position.set(x, y0, z);
    this.scene.add(m);
    this.lanes = this.lanes || [];
    this.lanes.push({ m, t: 0, warn });
  }

  /** (1.1) A world boss's mark: a red circle on the ground, filling until it strikes (`warn` seconds). */
  warn(x, z, r, warn) {
    const g = new THREE.Group();
    // (1.5) laid over the hill: a boss's mark must be read in full, wherever it falls
    const y0 = heightAt(x, z);
    const edge = new THREE.Mesh(conform(new THREE.RingGeometry(r - 0.18, r, 40).rotateX(-Math.PI / 2), x, z, y0, 0.09), new THREE.MeshBasicMaterial({ fog: false, color: 0xff3a2a, transparent: true, opacity: 0.85, depthWrite: false }));
    const fill = new THREE.Mesh(conform(new THREE.CircleGeometry(r, 40, 0, Math.PI * 2).rotateX(-Math.PI / 2), x, z, y0, 0.08), new THREE.MeshBasicMaterial({ fog: false, color: 0xff3a2a, transparent: true, opacity: 0.28, depthWrite: false }));
    g.add(edge, fill);
    g.position.set(x, y0, z);
    this.scene.add(g);
    this.warns = this.warns || [];
    this.warns.push({ g, fill, t: 0, warn });
  }

  /**
   * (1.5) A beast's blow coming at you: a small diamond over it, and a ring closing on it that meets it the moment
   * the blow lands (`t` seconds). Dodge as they meet for a perfect dodge. On the page, not in the scene: nothing to
   * compile, nothing to stall on.
   */
  tell(id, t) {
    const d = document.createElement('div');
    d.className = 'tell';
    d.style.setProperty('--t', `${t}s`);
    this.layer.appendChild(d);
    this.tells = this.tells || [];
    this.tells.push({ id, d, t: 0, life: t });
  }

  /** A number rising from (x, z): what was dealt (gold), taken (red), or a heal (green). */
  number(x, z, text, kind = 'dealt') {
    const d = document.createElement('div');
    d.className = 'num ' + kind;
    const sp = document.createElement('span'); // (1.3) the number pops in (CSS), then rises and fades
    sp.textContent = text;
    d.appendChild(sp);
    this.layer.appendChild(d);
    this.nums.push({ d, x: x + (Math.random() - 0.5) * 0.6, z: z + (Math.random() - 0.5) * 0.6, t: 0 });
  }

  /**
   * Each frame. `beasts`: what is drawn now ({ id, x, z, r, hp (0-1), dead }), for arrows to stop at and bars;
   * `camera` and the canvas size, to put numbers and bars on the screen.
   */
  update(dt, beasts, camera, w, h, rageOn, heroX, heroZ) {
    for (let i = this.arrows.length - 1; i >= 0; i--) {
      const a = this.arrows[i];
      if (a.stuck !== undefined) {
        a.stuck -= dt;
        if (a.stuck <= 0) { this.scene.remove(a.g); this.arrows.splice(i, 1); }
        continue;
      }
      const step = Math.min(a.left, a.speed * dt);
      a.x += a.dx * step;
      a.z += a.dz * step;
      a.left -= step;
      a.flown += step;
      const y = this.arrowY(a);
      if (a.ray && step > 1e-4) a.g.lookAt(a.x + a.dx * step, y + (y - a.y), a.z + a.dz * step); // pointing the way it climbs
      if (this.onFly) { const from = (a.last || (a.last = new THREE.Vector3())).copy(a.g.position); a.g.position.set(a.x, y, a.z); this.onFly(from, a.g.position, a); } // (1.3) a glowing streak behind it
      a.y = y;
      a.g.position.set(a.x, a.y, a.z);
      // (0.99.27) the arrow goes where it goes: it stops in a beast only when the sim says it struck (landed), so a
      // miss is seen to miss. (Out of range, it is gone.)
      if (a.left <= 0) { this.scene.remove(a.g); this.arrows.splice(i, 1); }
    }
    for (let i = (this.fans || []).length - 1; i >= 0; i--) {
      const f = this.fans[i];
      f.t += dt;
      f.m.material.opacity = f.t < 0.06 ? 0.1 * (f.t / 0.06) : 0.1 * Math.max(0, 1 - (f.t - 0.06) / 0.3); // (1.3) fainter: the cut's own light says it now
      if (f.t >= 0.36) { this.scene.remove(f.m); f.m.geometry.dispose(); f.m.material.dispose(); this.fans.splice(i, 1); }
    }
    for (let i = this.rings.length - 1; i >= 0; i--) {
      const r = this.rings[i];
      r.t += dt;
      const k = r.t / r.life;
      r.m.scale.setScalar(r.r * (0.3 + 0.7 * Math.min(1, k * 1.4)));
      r.m.material.opacity = 0.9 * (1 - k);
      if (k >= 1) { this.scene.remove(r.m); r.m.material.dispose(); this.rings.splice(i, 1); }
    }
    for (let i = this.puffs.length - 1; i >= 0; i--) {
      const p = this.puffs[i];
      p.t += dt;
      p.m.scale.setScalar(0.4 + p.t * 2.4);
      p.m.material.opacity = 0.7 * (1 - p.t / 0.6);
      if (p.t >= 0.6) { this.scene.remove(p.m); p.m.material.dispose(); this.puffs.splice(i, 1); }
    }
    for (let i = (this.lanes || []).length - 1; i >= 0; i--) {
      const L = this.lanes[i];
      L.t += dt;
      L.m.material.opacity = L.t < L.warn ? 0.12 + 0.38 * (L.t / L.warn) : 0.8 * Math.max(0, 1 - (L.t - L.warn) / 0.25);
      if (L.t >= L.warn) L.m.material.color.setHex(0xffd0f0);
      if (L.t >= L.warn + 0.25) { this.scene.remove(L.m); L.m.geometry.dispose(); L.m.material.dispose(); this.lanes.splice(i, 1); }
    }
    for (let i = (this.warns || []).length - 1; i >= 0; i--) {
      const W = this.warns[i];
      W.t += dt;
      W.fill.scale.setScalar(Math.min(1, W.t / W.warn));
      if (W.t >= W.warn + 0.15) { this.scene.remove(W.g); W.g.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } }); this.warns.splice(i, 1); }
    }
    // Bloodrage: a red ring at the hero's feet
    this.rage.position.x = heroX;
    this.rage.position.z = heroZ;
    if (rageOn) this.rage.position.y = heightAt(heroX, heroZ) + 0.08; // (1.5)
    this.rage.material.opacity = rageOn ? 0.55 + Math.sin(performance.now() / 120) * 0.15 : 0;
    // numbers
    const place = (el, x, y, z, dy = 0) => {
      this.v.set(x, y, z).project(camera);
      if (this.v.z > 1 || this.v.x < -1.2 || this.v.x > 1.2) { el.style.display = 'none'; return; }
      el.style.display = '';
      el.style.transform = `translate(${((this.v.x + 1) / 2) * w}px, ${((1 - this.v.y) / 2) * h - dy}px) translate(-50%, -50%)`;
    };
    for (let i = this.nums.length - 1; i >= 0; i--) {
      const n = this.nums[i];
      n.t += dt;
      place(n.d, n.x, (n.y ?? (n.y = heightAt(n.x, n.z))) + 2.2, n.z, n.t * 46); // (1.5) over the hill there
      n.d.style.opacity = String(Math.min(1, 2.2 - n.t * 2.2));
      if (n.t >= 1) { n.d.remove(); this.nums.splice(i, 1); }
    }
    // (1.5) the blows coming at you, over the beasts throwing them
    for (let i = (this.tells || []).length - 1; i >= 0; i--) {
      const T = this.tells[i];
      T.t += dt;
      const b = beasts.find((q) => q.id === T.id);
      if (!b || b.dead || T.t >= T.life + 0.15) { T.d.remove(); this.tells.splice(i, 1); continue; }
      // over the beast; one off the screen (behind you, or above the camera) is held at the edge it is coming from
      this.v.set(b.x, heightAt(b.x, b.z) + (b.tall || 1.9) * (b.size || 1) + 0.55, b.z).project(camera);
      let sx = (this.v.x + 1) / 2, sy = (1 - this.v.y) / 2;
      const behind = this.v.z > 1;
      if (behind) { sx = Math.min(0.85, Math.max(0.15, 1 - sx)); sy = 0.72; } // (above the bars and buttons)
      const edge = behind || sx < 0.03 || sx > 0.97 || sy < 0.06 || sy > 0.94;
      sx = Math.min(0.97, Math.max(0.03, sx)); sy = Math.min(0.94, Math.max(0.06, sy));
      T.d.classList.toggle('edge', edge);
      T.d.style.transform = `translate(${sx * w}px, ${sy * h}px) translate(-50%, -50%)`;
    }
    // health bars over hurt beasts nearby
    const want = new Set();
    for (const b of beasts) {
      // (1.1) an elite, a named beast or a boss: its bar and name always shown (an ordinary beast only once hurt)
      const pat = b.state === 'chase' && b.pat !== undefined ? b.pat : 1; // (1.2.1) losing patience: shown even unhurt
      if (b.dead || (b.hp >= 0.999 && !b.rank && pat > 0.97) || b.rank === 3 || (b.x - heroX) ** 2 + (b.z - heroZ) ** 2 > (b.rank ? 40 : 45) ** 2) continue;
      want.add(b.id);
      let d = this.bars.get(b.id);
      if (!d) {
        d = document.createElement('div');
        d.className = 'bar' + (b.rank ? ` r${b.rank}` : '');
        d.appendChild(document.createElement('i'));
        d.appendChild(document.createElement('s')); // (1.2.1) its patience
        if (b.name) { const n = document.createElement('b'); n.textContent = b.name + (b.lv ? ` · ${b.lv}` : ''); d.appendChild(n); }
        this.layer.appendChild(d);
        this.bars.set(b.id, d);
      }
      d.firstChild.style.width = `${Math.max(0, b.hp) * 100}%`;
      const ps = d.children[1];
      ps.style.display = pat > 0.97 ? 'none' : '';
      if (pat <= 0.97) ps.style.setProperty('--p', `${Math.max(0, pat) * 100}%`);
      place(d, b.x, heightAt(b.x, b.z) + (b.tall || 1.9) * (b.size || 1), b.z);
    }
    for (const [id, d] of this.bars) if (!want.has(id)) { d.remove(); this.bars.delete(id); }
  }
}
