// (2.72.0) A hero seen through: hidden in a thicket (renderer.js hiddenLook). Ko Ko, 27 December 2026: "Hiding in the bush always causes my screen to freeze and still does which is very bad".
//
// It froze because the look was made by switching every material on the hero to transparent, and each switched material is another shader: the browser built them all in the frame the leaves closed over
// you. Nothing on the hero is switched now. A second, simple material stands ready for each of theirs (one shader for all of them, compiled in the background when the hero is dressed, long before any
// leaf), and hiding only swaps one for the other. It is also plainer to see: pale and cool, brighter at the edges, drawn over the leaves.
import * as THREE from 'three';

const RIM = { value: new THREE.Color(0.25, 0.8, 1.0) }, K = { value: 0 }, T = { value: 0 };
function make(src) {
  const m = new THREE.MeshBasicMaterial({ map: src.map || null, color: src.map ? 0xffffff : src.color ? src.color.clone() : 0xffffff, vertexColors: !!src.vertexColors, side: THREE.DoubleSide,
    transparent: true, opacity: 1, depthWrite: true, fog: false, polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: -60000 }); // (the offset: in front of the leaves, and still in its own order)
  if (src.alphaTest > 0) m.alphaTest = src.alphaTest;
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, { uGk: K, uGr: RIM, uGt: T });
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vGv; varying float vGy;')
      .replace('#include <project_vertex>', '#include <project_vertex>\n  vGv = mvPosition.xyz; vGy = (modelMatrix * vec4(transformed, 1.0)).y;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vGv; varying float vGy; uniform float uGk, uGt; uniform vec3 uGr;')
      .replace('#include <opaque_fragment>', `
        vec3 gn = normalize(cross(dFdx(vGv), dFdy(vGv)));
        float rim = pow(1.0 - abs(dot(gn, normalize(-vGv))), 1.6), lum = dot(outgoingLight, vec3(0.3, 0.59, 0.11));
        float band = 0.5 + 0.5 * sin(vGy * 5.0 - uGt * 2.2);
        vec3 pale = mix(outgoingLight * 0.7, vec3(lum) * vec3(0.3, 0.85, 1.05), 0.42) + uGr * (0.03 + rim * rim * 0.6 + band * 0.04);
        outgoingLight = mix(outgoingLight * 0.5, pale * 0.42, uGk);
        diffuseColor.a *= mix(1.0, 0.42 + 0.45 * rim, uGk);
        #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'awGhost';
  m.userData.ghost = true;
  return m;
}

const store = new WeakMap(); // a material -> the ghost of it
const ghostOf = (m) => { let g = store.get(m); if (!g || g.map !== (m.map || null)) store.set(m, (g = make(m))); return g; };
const plain = (m) => m && !m.userData.ghost && !m.isShaderMaterial && !m.isSpriteMaterial && (m.isMeshStandardMaterial || m.isMeshBasicMaterial || m.isMeshLambertMaterial || m.isMeshPhongMaterial || m.isMeshToonMaterial) && !(m.transparent && m.blending !== THREE.NormalBlending);

/** Every material of a hero with a ghost of its own, compiled ahead (in the background). Cheap to ask again: only what is new is made. */
export function readyGhost(group, warm) {
  const fresh = [];
  group.traverse((o) => {
    if (!o.isMesh || Array.isArray(o.material) || !plain(o.material) || store.has(o.material)) return;
    const g = ghostOf(o.material), t = o.isSkinnedMesh ? new THREE.SkinnedMesh(o.geometry, g) : new THREE.Mesh(o.geometry, g);
    if (o.isSkinnedMesh) t.bind(o.skeleton, o.bindMatrix);
    if (o.morphTargetInfluences) t.morphTargetInfluences = o.morphTargetInfluences;
    fresh.push(t);
  });
  if (!fresh.length) return false;
  const box = new THREE.Group(); for (const t of fresh) box.add(t);
  group.userData.ghostReady = false;
  Promise.resolve(warm(box)).then(() => { group.userData.ghostReady = true; for (const t of fresh) if (t.isSkinnedMesh) t.skeleton = null; });
  return true;
}

/** The hero seen through, by how much (0: as ever, 1: hidden). */
export function ghostLook(group, k, time) {
  K.value = k; T.value = time;
  const on = k > 0;
  if (on && group.userData.ghostReady === false) return false; // (not built yet: as they are, rather than a frozen frame)
  group.traverse((o) => {
    if (!o.isMesh || Array.isArray(o.material)) return;
    if (on) {
      if (!plain(o.material)) return;
      o.userData.ghostWas = { m: o.material, ro: o.renderOrder, cs: o.castShadow };
      o.material = ghostOf(o.material); o.renderOrder = 60;
    } else if (o.material.userData.ghost && o.userData.ghostWas) { o.material = o.userData.ghostWas.m; o.renderOrder = o.userData.ghostWas.ro; delete o.userData.ghostWas; }
  });
  return true;
}
