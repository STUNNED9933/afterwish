// (1.9) Lending clips from one hero's model to another. Only some hero models were made with the emote clips
// (waving, bowing, dancing, sitting...); every Tripo hero shares the same bone names, so the rest borrow them
// here, as they load: each bone's motion is carried across in world space against both models' rest poses
// (W_target = W_source * Wrest_source^-1 * Wrest_target), then turned back into local turns; the hips' travel is
// scaled by the two hip heights. The same sum as tools/models/copy-clips.mjs, done in the page.
import * as THREE from 'three';

function nodesOf(scene) {
  const order = [], byName = new Map();
  scene.updateMatrixWorld(true);
  scene.traverse((o) => {
    order.push(o);
    if (o.name && !byName.has(o.name)) byName.set(o.name, o);
  });
  return { order, byName };
}

/** World turns of every node, from local turns (a Map node -> quaternion; the rest pose where absent). */
function worldTurns(t, local) {
  const w = new Map();
  for (const n of t.order) {
    const l = local.get(n) || n.quaternion;
    const p = n.parent && w.get(n.parent);
    w.set(n, p ? p.clone().multiply(l) : l.clone());
  }
  return w;
}

/**
 * Copy `names` (clip names) from the source template's clips onto the target template's clip list (both from
 * rigged.js prepare: { scene, clips }). Clips the target already has are left alone. fps: how often to sample.
 */
export function lendClips(src, tgt, names, fps = 30) {
  const S = nodesOf(src.scene), T = nodesOf(tgt.scene);
  const sRest = worldTurns(S, new Map()), tRest = worldTurns(T, new Map());
  const hipS = S.byName.get('Hip'), hipT = T.byName.get('Hip');
  const worldY = (n) => new THREE.Vector3().setFromMatrixPosition(n.matrixWorld).y - new THREE.Vector3().setFromMatrixPosition(n.parent ? n.parent.matrixWorld : new THREE.Matrix4()).y;
  const ratio = hipS && hipT ? Math.max(0.3, Math.min(3, worldY(hipT) / Math.max(1e-4, worldY(hipS)))) : 1;
  // (1.9.1) the feet: a lent clip never pushes them into the ground (lower hips or legs than the source's would)
  const bones = T.order.filter((n) => n.isBone);
  const ys = bones.map((b) => b.matrixWorld.elements[13]);
  const lowY = Math.min(...ys), spanY = Math.max(...ys) - lowY;
  // the lowest leaf bones (the tips of the feet, whatever the rig calls them), and anything named a foot or toe
  const feet = bones.filter((b) => /foot|toe/i.test(b.name) || (!b.children.some((c) => c.isBone) && b.matrixWorld.elements[13] < lowY + 0.15 * spanY));
  const footY = (mats) => Math.min(...feet.map((f) => mats.get(f).elements[13]));
  const restFoot = feet.length ? Math.min(...feet.map((f) => f.matrixWorld.elements[13])) : 0;
  // world 'up' in the hip's parent's own terms (a Tripo armature is often turned and scaled)
  const upLocal = hipT && hipT.parent ? new THREE.Vector3(0, 1, 0).applyMatrix3(new THREE.Matrix3().setFromMatrix4(hipT.parent.matrixWorld).invert()) : new THREE.Vector3(0, 1, 0);
  const out = [];
  for (const name of names) {
    const clip = src.clips[name];
    if (!clip || tgt.clips[name]) continue;
    // the source's turning tracks, by node
    const turns = new Map(), poses = [];
    let hipTrack = null;
    for (const tr of clip.tracks) {
      const dot = tr.name.lastIndexOf('.');
      const node = S.byName.get(tr.name.slice(0, dot)), prop = tr.name.slice(dot + 1);
      if (!node) continue;
      if (prop === 'quaternion') turns.set(node, tr.createInterpolant());
      if (prop === 'position' && node === hipS) hipTrack = tr.createInterpolant();
    }
    const n = Math.max(2, Math.ceil(clip.duration * fps) + 1);
    const times = new Float32Array(n);
    const values = new Map(); // target node -> Float32Array of quaternions
    for (const [node] of turns) {
      const tn = T.byName.get(node.name);
      if (tn) values.set(tn, new Float32Array(n * 4));
    }
    const hipVals = hipT && (hipTrack || feet.length) ? new Float32Array(n * 3) : null; // (1.9.1) a hip track even where the source has none, to keep the feet up
    const local = new Map(), tLocal = new Map();
    const q = new THREE.Quaternion();
    for (let i = 0; i < n; i++) {
      const t = Math.min(clip.duration, i / fps);
      times[i] = t;
      local.clear();
      for (const [node, it] of turns) {
        const v = it.evaluate(t);
        local.set(node, new THREE.Quaternion(v[0], v[1], v[2], v[3]).normalize());
      }
      const sW = worldTurns(S, local);
      // the target, parents first: a bone the source moves follows it; the rest keep their own rest turn
      const tW = new Map();
      for (const tn of T.order) {
        const sn = S.byName.get(tn.name);
        const parentW = tn.parent && tW.get(tn.parent);
        let w;
        if (sn && turns.has(sn)) w = sW.get(sn).clone().multiply(sRest.get(sn).clone().invert()).multiply(tRest.get(tn));
        else w = parentW ? parentW.clone().multiply(tn.quaternion) : tn.quaternion.clone();
        tW.set(tn, w);
        const arr = values.get(tn);
        if (arr) {
          q.copy(parentW ? parentW.clone().invert().multiply(w) : w).normalize();
          arr.set([q.x, q.y, q.z, q.w], i * 4);
        }
      }
      if (hipVals) {
        const v = hipTrack ? hipTrack.evaluate(t) : [hipS.position.x, hipS.position.y, hipS.position.z];
        // the hip's travel from its own rest, scaled, from the target's rest
        hipVals.set([hipT.position.x + (v[0] - hipS.position.x) * ratio, hipT.position.y + (v[1] - hipS.position.y) * ratio, hipT.position.z + (v[2] - hipS.position.z) * ratio], i * 3);
        if (feet.length) {
          // where the target's feet end up this frame; lift the hips by however far the lowest went under
          const mats = new Map(), lq = new THREE.Quaternion(), lp = new THREE.Vector3();
          for (const tn of T.order) {
            const arr = values.get(tn);
            if (arr) lq.set(arr[i * 4], arr[i * 4 + 1], arr[i * 4 + 2], arr[i * 4 + 3]);
            else lq.copy(tn.quaternion);
            if (tn === hipT) lp.set(hipVals[i * 3], hipVals[i * 3 + 1], hipVals[i * 3 + 2]);
            else lp.copy(tn.position);
            const m = new THREE.Matrix4().compose(lp, lq, tn.scale);
            const pm = tn.parent && mats.get(tn.parent);
            mats.set(tn, pm ? pm.clone().multiply(m) : m);
          }
          const under = restFoot - footY(mats);
          if (under > 0) {
            hipVals[i * 3] += upLocal.x * under;
            hipVals[i * 3 + 1] += upLocal.y * under;
            hipVals[i * 3 + 2] += upLocal.z * under;
          }
        }
      }
    }
    const tracks = [];
    for (const [tn, arr] of values) tracks.push(new THREE.QuaternionKeyframeTrack(`${tn.name}.quaternion`, times, arr));
    if (hipVals) tracks.push(new THREE.VectorKeyframeTrack(`${hipT.name}.position`, times, hipVals));
    tgt.clips[name] = new THREE.AnimationClip(name, clip.duration, tracks);
    out.push(name);
  }
  return out;
}
