// A beast killed: over onto its side, away from whoever struck it, legs out and then slack; a scarab right over onto its back, its legs curling in.
// They used to lie down on their bellies as if to sleep (or, the Stalker, stand still and be tipped like a plank). Worked out on the creature's
// own bones as it falls: beasts have a skeleton each, so no clip would fit two of them. Drawn only.
import * as THREE from 'three';

const UPV = new THREE.Vector3(0, 1, 0);
const Z = new THREE.Vector3(0, 0, 1), q = new THREE.Quaternion(), ax = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
const sm = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));

/** root: the skeleton; holder: the group that scales and turns it, inside a group that faces +Z. side: 1 to go over toward that group's +X, -1 toward its -X. over: right onto its back. */
export function makeTumble(root, holder, { side = 1, over = false } = {}) {
  const bones = []; root.traverse((o) => { if (o.isBone) bones.push(o); });
  const legs = [], neck = bones.filter((o) => /Head_[01]$/.test(o.name)), spine = bones.filter((o) => /Spine_[123]$/.test(o.name));
  for (const o of bones) if (/Limb_0$/.test(o.name)) legs.push([o, bones.find((k) => k.name === o.name.replace(/_0$/, '_1')), bones.find((k) => k.name === o.name.replace(/_0$/, '_2'))]);
  const baseQ = holder.quaternion.clone(), baseP = holder.position.clone();
  // its half width and height as it stands, in the group's measure
  holder.updateMatrixWorld(true);
  const inv = holder.parent ? holder.parent.matrixWorld.clone().invert() : new THREE.Matrix4(), box = new THREE.Box3();
  for (const o of bones) box.expandByPoint(a.setFromMatrixPosition(o.matrixWorld).applyMatrix4(inv));
  const h = Math.max(0.3, box.max.y * 1.08);
  // the trunk's width, by the hips and shoulders the legs hang from (not the feet of one with its legs spread)
  let hw = 0; for (const [o] of legs) hw = Math.max(hw, Math.abs(a.setFromMatrixPosition(o.matrixWorld).applyMatrix4(inv).x)); hw = Math.max(h * 0.16, hw + h * 0.07);
  const rest = bones.map((o) => o.quaternion.clone());
  let t = 0;
  /** Turn a bone about an axis of the world. */
  const turn = (o, x, ang) => { if (!o || !o.parent || Math.abs(ang) < 1e-4) return; o.parent.updateWorldMatrix(true, false); const e = o.parent.matrixWorld.elements; ax.set(e[0] * x.x + e[1] * x.y + e[2] * x.z, e[4] * x.x + e[5] * x.y + e[6] * x.z, e[8] * x.x + e[9] * x.y + e[10] * x.z).normalize(); o.quaternion.premultiply(q.setFromAxisAngle(ax, ang)); };
  return (dt) => {
    if (t > 1.6) return; // (it lies still: nothing to work out)
    t += dt;
    const T = over ? 0.5 : 0.36, k = Math.min(1, t / T), end = over ? 2.92 : 1.5, late = Math.max(0, t - T);
    // over it goes, faster and faster, and rocks once as it lands
    const roll = end * (0.35 * k + 0.65 * k * k) - (late > 0 ? (over ? 0.16 : 0.12) * Math.exp(-late * 9) * Math.sin(Math.min(Math.PI * 2, late * 15)) : 0);
    bones.forEach((o, i) => o.quaternion.copy(rest[i]));
    holder.quaternion.copy(baseQ).premultiply(q.setFromAxisAngle(Z, -side * roll));
    holder.position.copy(baseP);
    holder.position.y += hw * Math.abs(Math.sin(roll)) + Math.max(0, -Math.cos(roll)) * h; // (its lowest corner on the ground)
    holder.position.x += side * hw * (1 - Math.cos(Math.min(roll, Math.PI))) * 0.6 + (over ? side * h * 0.35 * sm(k) : 0);
    holder.updateMatrixWorld(true);
    // the axes of its body now: forward (what it rolled about) and across
    const g = holder.parent ? holder.parent.matrixWorld.elements : null, fwd = b.set(g ? g[8] : 0, 0, g ? g[10] : 1).normalize().clone(), across = c.set(fwd.z, 0, -fwd.x).clone();
    const kick = Math.exp(-late * 5) * Math.sin(late * 24) * (late > 0 ? 1 : 0), slack = sm((t - 0.3) / 0.5), stiff = sm(t / 0.16) * (1 - 0.55 * slack);
    legs.forEach(([l0, l1, l2], i) => {
      a.setFromMatrixPosition(l0.matrixWorld);
      const high = a.y - (g ? g[13] : 0) > hw * 1.1, ph = i % 2 ? 1 : -1;
      if (over) { // on its back: the legs folded in over the belly, still working for a moment
        const x = (a.x - holder.matrixWorld.elements[12]) * across.x + (a.z - holder.matrixWorld.elements[14]) * across.z;
        turn(l0, fwd, Math.sign(x || ph) * (0.75 * slack + 0.16 * kick * ph)); turn(l1, fwd, Math.sign(x || ph) * 0.5 * slack);
      } else {
        turn(l0, fwd, side * (high ? 0.5 : 0.08) * slack); // the upper legs come down toward the ground
        turn(l0, UPV, ph * (0.24 * stiff + 0.12 * kick)); // thrown out fore and aft as it goes
        turn(l1, UPV, -ph * (0.3 * slack - 0.1 * kick)); turn(l2, UPV, ph * 0.22 * slack);
      }
    });
    const loll = sm((t - 0.12) / 0.4);
    for (const n of neck) turn(n, across, (over ? -0.1 : 0.16) * loll); // the head down onto the ground
    for (const n of spine) turn(n, UPV, side * 0.09 * loll);
  };
}
