// (1.74) What a subclass's collection shows in the world (sim/troves.js): a pillar of light over a meeting's foe, the
// gust's rings, the cold brazier and the ring to draw round it, the starglass (only where the shadow shows it), the ley
// needle in her circle, the red thread over a mark up close, the seed growing on its patch, and the X to dig. The
// models are the game's own (props.js); the rest is light.
import * as THREE from 'three';
import { loadProp } from './props.js';
import { softBeam } from './vfx.js'; // (2.49.0)
import { TROVE_COLOR, WAYS, troveItem } from '../sim/troves.js';

const col = (r) => new THREE.Color(TROVE_COLOR[r] || '#ffd98a');
const add = (o) => { o.renderOrder = 3; return o; };

export function createTroveFx(scene) {
  const root = new THREE.Group(); scene.add(root);
  const glow = (c, o = 0.5) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
  // a pillar of light over a meeting
  const beam = add(new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.9, 14, 24, 1, true), softBeam(glow(0xffd98a, 0.3)))); beam.visible = false; root.add(beam);
  // the gust's rings (standing hoops), up to eight
  const hoops = [];
  for (let i = 0; i < 8; i++) { const h = add(new THREE.Mesh(new THREE.TorusGeometry(WAYS.gale.ring, 0.13, 8, 40), glow(0x9fe4ff, 0.7))); h.visible = false; root.add(h); hoops.push(h); }
  // a ring on the ground (the brazier's reach, the seed's patch, the dig)
  const flat = (c, o) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false, depthTest: false, side: THREE.DoubleSide });
  const ground = add(new THREE.Mesh(new THREE.RingGeometry(0.88, 1, 64).rotateX(-Math.PI / 2), flat(0xffb45a, 0.7))); ground.visible = false; ground.renderOrder = 2; root.add(ground);
  const ground2 = add(new THREE.Mesh(new THREE.RingGeometry(0.8, 1, 64).rotateX(-Math.PI / 2), flat(0xffffff, 0.9))); ground2.visible = false; ground2.renderOrder = 2; root.add(ground2);
  // the X to dig: two bars on the ground
  const xg = new THREE.Group(); xg.visible = false; root.add(xg);
  for (const a of [Math.PI / 4, -Math.PI / 4]) { const b = add(new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.42).rotateX(-Math.PI / 2).rotateY(a), new THREE.MeshBasicMaterial({ color: 0xc8301e, transparent: true, opacity: 0.92, depthWrite: false, depthTest: false }))); b.renderOrder = 2; xg.add(b); }
  // the ley needle
  const needle = add(new THREE.Mesh(new THREE.ConeGeometry(0.5, 2.2, 3).rotateZ(-Math.PI / 2).rotateX(-Math.PI / 2), glow(0xd08aff, 0.85))); needle.visible = false; root.add(needle);
  // the red thread over a mark
  const thread = add(new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 3, 6), glow(0xff3040, 0.9))); thread.visible = false; root.add(thread);
  // models: the brazier (a lantern), the starglass (a crystal), the seed (wheat, growing)
  const models = {};
  const model = (name, h) => {
    if (models[name] !== undefined) return models[name];
    models[name] = null;
    loadProp(name).then((P) => {
      if (!P) return;
      const m = new THREE.Mesh(P.geometry, P.material.clone()); m.scale.setScalar(h / Math.max(0.01, P.size.y)); m.visible = false; m.userData.h = h / Math.max(0.01, P.size.y); root.add(m); models[name] = m;
    });
    return null;
  };
  // (2.78.4) the Soulstitcher's scraps (a small square of red cloth over whoever carries one), and the Dawnwing's bell on its frame
  const scraps = Array.from({ length: 5 }, () => { const m = add(new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: 0xff3a55, side: THREE.DoubleSide, transparent: true, depthWrite: false, depthTest: false }))); m.visible = false; root.add(m); m.ring = add(new THREE.Mesh(new THREE.RingGeometry(0.88, 1, 40).rotateX(-Math.PI / 2), glow(0xff3a55, 0.8))); m.ring.visible = false; root.add(m.ring); return m; });
  const bell = new THREE.Group(), wood = new THREE.MeshStandardMaterial({ color: 0x5a4230, roughness: 0.9 }), brass = new THREE.MeshStandardMaterial({ color: 0xc89a4a, roughness: 0.35, metalness: 0.7, emissive: 0x3a2408 });
  { const hang = new THREE.Group(); hang.position.y = 2.7; const prof = [[0.06, 0], [0.3, -0.08], [0.42, -0.4], [0.5, -0.8], [0.68, -1.08], [0.66, -1.12]].map(([x, y]) => new THREE.Vector2(x, y)); hang.add(new THREE.Mesh(new THREE.LatheGeometry(prof, 20), brass)); const tongue = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), wood); tongue.position.y = -1.1; hang.add(tongue); bell.add(hang);
    for (const x of [-1, 1]) { const leg = new THREE.Mesh(new THREE.BoxGeometry(0.2, 3, 0.2), wood); leg.position.set(x, 1.5, 0); leg.rotation.z = -x * 0.1; bell.add(leg); } const bar = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.2, 0.24), wood); bar.position.y = 2.85; bell.add(bar); bell.visible = false; root.add(bell); brass.side = THREE.DoubleSide; }
  let bellN = 0, bellAt = -9;
  const place = (o, x, z, y = 0) => o.position.set(x, y, z);
  let t = 0;
  return {
    models, // (for checks)
    update(world, dt) {
      t += dt;
      for (const o of root.children) o.visible = false;
      const p = world && world.player;
      if (!p || world.mode !== 'explore') return;
      const on = world.troveOn && world.troveOn.spec === p.spec ? world.troveOn : null;
      const C = world.troveOf ? world.troveOf(p) : null;
      if (on) {
        const c = col(on.rarity), e = on.eid != null ? world.enemyById(on.eid) : null;
        if (e && !e.dead && on.kind !== 'mark') { beam.visible = true; beam.material.color.copy(c); beam.material.opacity = 0.16 + 0.06 * Math.sin(t * 3); place(beam, e.x, e.z, 7); }
        if (on.kind === 'gale') {
          const n = on.rings.length;
          for (let i = 0; i < Math.min(8, n); i++) {
            const R = on.rings[i], h = hoops[i];
            if (i < on.i) continue; // passed
            const nx = on.rings[Math.min(n - 1, i + 1)], pv = on.rings[Math.max(0, i - 1)], a = Math.atan2((nx.z - pv.z) || 1e-6, (nx.x - pv.x) || 1e-6);
            h.visible = true; place(h, R.x, R.z, WAYS.gale.ring + 0.1); h.rotation.set(0, -a + Math.PI / 2, 0);
            const cur = i === on.i;
            h.material.color.copy(c); h.material.opacity = cur ? 0.75 + 0.25 * Math.sin(t * 8) : 0.18;
            h.scale.setScalar(cur ? 1 + 0.06 * Math.sin(t * 5) : 0.8);
          }
        } else if (on.kind === 'kindle') {
          const L = model('lantern', 1.7); if (L) { L.visible = true; place(L, on.x, on.z); L.material.color.set(0x8a96a8); }
          beam.visible = true; beam.material.color.copy(c); beam.material.opacity = 0.12; place(beam, on.x, on.z, 7);
          ground.visible = true; ground.material.color.set(0xff8a3a); ground.material.opacity = 0.35 + 0.2 * Math.sin(t * 2.5); ground.scale.setScalar(2.4); place(ground, on.x, on.z, 0.15);
        } else if (on.kind === 'shade' && on.seen) {
          const S = model('crystal', 0.9); if (S) { S.visible = true; place(S, on.x, on.z, 0.2 + 0.15 * Math.sin(t * 2)); S.rotation.y = t; S.material.color.copy(c); if (S.material.emissive) { S.material.emissive.copy(c); S.material.emissiveIntensity = 0.6 + 0.4 * Math.sin(t * 6); } }
          ground.visible = true; ground.material.color.copy(c); ground.scale.setScalar(WAYS.shade.grab); place(ground, on.x, on.z, 0.15);
        } else if (on.kind === 'dowse' && p.ley && Math.hypot(p.x - p.ley.x, p.z - p.ley.z) <= p.ley.r) {
          const a = Math.atan2(on.z - p.ley.z, on.x - p.ley.x), d = Math.hypot(on.x - p.ley.x, on.z - p.ley.z);
          needle.visible = true; place(needle, p.ley.x + Math.cos(a) * 1.6, p.ley.z + Math.sin(a) * 1.6, 0.25); needle.rotation.set(0, -a, 0);
          needle.material.opacity = 0.5 + 0.45 * Math.max(0, Math.sin(t * (4 + 18 / Math.max(2, d)))); // it hums faster as you near
        } else if (on.kind === 'hear') { // (2.78.4) the calf: a small light in a ring of water, brighter while it hears them both
          ground.visible = true; ground.material.color.copy(c); ground.material.opacity = (on.seen ? 0.65 : 0.3) + 0.12 * Math.sin(t * (on.seen ? 7 : 2)); ground.scale.setScalar(1.8 + 0.15 * Math.sin(t * 2)); place(ground, on.x, on.z, 0.15);
          beam.visible = true; beam.material.color.copy(c); beam.material.opacity = on.seen ? 0.3 : 0.12; place(beam, on.x, on.z, 7);
          const S = model('crystal', 0.7); if (S) { S.visible = true; place(S, on.x, on.z, 0.9 + 0.25 * Math.sin(t * 1.6)); S.rotation.y = t * 0.8; S.material.color.copy(c); if (S.material.emissive) { S.material.emissive.copy(c); S.material.emissiveIntensity = on.seen ? 1.2 : 0.5; } }
        } else if (on.kind === 'stitch') {
          (on.ids || []).slice(0, scraps.length).forEach((id, i) => { const e3 = world.enemyById(id), S = scraps[i]; if (!e3 || e3.dead) return; S.visible = true; place(S, e3.x, e3.z, (e3.def.height || 2) + 1.15 + 0.08 * Math.sin(t * 3 + i)); S.rotation.set(0.3 * Math.sin(t * 2 + i), t + i, 0.4); const sewn = e3.sewT > world.time; S.material.opacity = sewn ? 1 : 0.85; S.ring.visible = true; S.ring.scale.setScalar((e3.radius || 0.6) + 0.55 + (sewn ? 0 : 0.12 * Math.sin(t * 5))); S.ring.material.opacity = sewn ? 0.95 : 0.55; place(S.ring, e3.x, e3.z, 0.16); });
        } else if (on.kind === 'toll') {
          bell.visible = true; if ((on.n || 0) !== bellN) { bellN = on.n || 0; bellAt = t; } const sw = Math.exp(-(t - bellAt) * 1.1) * Math.sin((t - bellAt) * 7) * 0.5; place(bell, on.x, on.z, 0); bell.children[0].rotation.z = sw;
          beam.visible = true; beam.material.color.copy(c); beam.material.opacity = 0.13; place(beam, on.x, on.z, 7);
          ground.visible = true; ground.material.color.copy(c); ground.material.opacity = 0.3 + 0.15 * Math.sin(t * 2.5); ground.scale.setScalar(WAYS.toll.near); place(ground, on.x, on.z, 0.15);
        } else if (on.kind === 'mark') {
          const e2 = world.enemyById(on.mark);
          if (e2 && !e2.dead && Math.hypot(e2.x - p.x, e2.z - p.z) <= WAYS.mark.glint + (on.hitAt != null ? 99 : 0)) { thread.visible = true; place(thread, e2.x, e2.z, 3.6 + 0.1 * Math.sin(t * 4)); thread.material.opacity = 0.55 + 0.35 * Math.sin(t * 6); }
        }
      }
      if (C && C.T.method === 'grow' && C.st.seed && world.map && C.st.seed.map === world.map.id) {
        const sd = C.st.seed, I = troveItem(C.spec, sd.id), need = WAYS.grow.kills[I ? I.rarity : 0], k = sd.planted ? Math.min(1, sd.n / need) : 0;
        ground.visible = true; ground.material.color.set(sd.planted ? 0x7ad08a : 0xd8ffb0); ground.material.opacity = 0.45 + 0.2 * Math.sin(t * 2); ground.scale.setScalar(WAYS.grow.plant); place(ground, sd.x, sd.z, 0.15);
        const W = model('wheat', 2.2);
        if (W && sd.planted) { W.visible = true; place(W, sd.x, sd.z); W.scale.setScalar(W.userData.h * (0.35 + 0.65 * k)); W.material.color.set(k >= 1 ? 0xffd8f4 : 0xc8ffa0); if (W.material.emissive) { W.material.emissive.set(k >= 1 ? 0xff8ad8 : 0x4a8a2a); W.material.emissiveIntensity = 0.35; } }
        if (k >= 1) { beam.visible = true; beam.material.color.copy(col(I.rarity)); beam.material.opacity = 0.18; place(beam, sd.x, sd.z, 7); }
      }
      if (C && C.T.method === 'map' && C.st.x && world.map && C.st.x.map === world.map.id) {
        const X = C.st.x; xg.visible = true; place(xg, X.x, X.z, 0.15); xg.rotation.y = 0.2;
        beam.visible = true; beam.material.color.set(0xf0c84a); beam.material.opacity = 0.14; place(beam, X.x, X.z, 7);
        const dig = Math.min(1, (p.troveDigT || world.troveDigT || 0) / WAYS.map.dig);
        if (dig > 0) { ground2.visible = true; ground2.scale.setScalar(0.3 + 1.6 * dig); place(ground2, X.x, X.z, 0.16); }
      }
    },
  };
}
