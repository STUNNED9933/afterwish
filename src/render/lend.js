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
    const hipVals = hipTrack && hipT ? new Float32Array(n * 3) : null;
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
        const v = hipTrack.evaluate(t);
        // the hip's travel from its own rest, scaled, from the target's rest
        hipVals.set([hipT.position.x + (v[0] - hipS.position.x) * ratio, hipT.position.y + (v[1] - hipS.position.y) * ratio, hipT.position.z + (v[2] - hipS.position.z) * ratio], i * 3);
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
