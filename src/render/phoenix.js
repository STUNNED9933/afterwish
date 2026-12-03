// (1.16) The Phoenix form: the Pyromancer becomes a bird of fire, not a mage with wings.
//
// The body is a Tripo model (fx_phoenix, a prop: no rig). Its wings beat in the vertex shader: every vertex is lifted
// by how far out along the wing it sits, on a wave that runs from the shoulder to the tip, so the feathers lag the
// shoulder as a real wingbeat does. It glides slowly while still, beats hard while moving, and gives one great beat
// with every skill. It leans into turns and bobs with each beat.
import * as THREE from 'three';

let loading = null;
function loadBody() {
  if (!loading) {
    loading = (async () => {
      if (typeof location !== 'undefined' && location.protocol === 'file:') return null;
      try {
        const { GLTFLoader } = await import('three/examples/jsm/loaders/GLTFLoader.js');
        const { MeshoptDecoder } = await import('three/examples/jsm/libs/meshopt_decoder.module.js');
        const loader = new GLTFLoader();
        loader.setMeshoptDecoder(MeshoptDecoder);
        const g = await loader.loadAsync('models/fx_phoenix.glb');
        return g.scene;
      } catch {
        return null;
      }
    })();
  }
  return loading;
}

/**
 * How the model sits. fx_phoenix stands upright as Tripo made it (head +y, wings along z, its back toward +x):
 * laid flat for flight, the head goes forward (+z, as the heroes face), the wings out to the sides (x), its back up.
 */
export const PHOENIX = { span: 7, hover: 2.1, wing: 'z', up: 'x', upSign: 1, fwd: 'y' };
export class PhoenixBody {
  constructor(scene) {
    this.scene = scene;
    this.group = new THREE.Group();
    this.group.visible = false;
    this.group.renderOrder = 3;
    scene.add(this.group);
    this.uniforms = { uPhase: { value: 0 }, uAmp: { value: 0.22 }, uHalf: { value: 1 }, uGlow: { value: 0.6 } };
    this.ready = false;
    this.t = 0;
    this.boost = 0;
    this.lastFacing = null;
    this.bank = 0;
    loadBody().then((sc) => {
      if (sc) this.build(sc.clone(true));
    });
  }

  build(body) {
    const box = new THREE.Box3().setFromObject(body);
    const size = box.getSize(new THREE.Vector3());
    body.position.sub(box.getCenter(new THREE.Vector3()));
    const span = size[PHOENIX.wing];
    // lay it flat: its forward axis to +z, its wing axis to x, its back up (a basis change)
    const ax = { x: new THREE.Vector3(1, 0, 0), y: new THREE.Vector3(0, 1, 0), z: new THREE.Vector3(0, 0, 1) };
    const W = ax[PHOENIX.wing], U = ax[PHOENIX.up].clone().multiplyScalar(PHOENIX.upSign), F = ax[PHOENIX.fwd];
    const m = new THREE.Matrix4().makeBasis(W, U, F).invert(); // model axes -> world x, y, z
    const inner = new THREE.Group();
    inner.add(body);
    inner.quaternion.setFromRotationMatrix(m);
    inner.scale.setScalar(PHOENIX.span / Math.max(0.01, span));
    this.group.add(inner);
    this.uniforms.uHalf.value = span / 2;
    const UN = this.uniforms;
    const wing = PHOENIX.wing, up = PHOENIX.up, sg = PHOENIX.upSign.toFixed(1);
    body.traverse((o) => {
      if (!o.isMesh) return;
      o.frustumCulled = false;
      const mat = o.material.clone();
      if (mat.emissive) {
        mat.emissive.set(0xff7a2a);
        mat.emissiveIntensity = 0.95;
        if (mat.map && !mat.emissiveMap) mat.emissiveMap = mat.map;
      }
      mat.side = THREE.DoubleSide;
      mat.onBeforeCompile = (sh) => {
        Object.assign(sh.uniforms, UN);
        sh.vertexShader = sh.vertexShader
          .replace('#include <common>', '#include <common>\nuniform float uPhase; uniform float uAmp; uniform float uHalf;')
          .replace(
            '#include <begin_vertex>',
            `#include <begin_vertex>
            {
              float side = abs(transformed.${wing}) / max(uHalf, 1e-3);
              float w = smoothstep(0.16, 1.0, side);
              // a wave from shoulder to tip: the tip follows the shoulder a little late
              float beat = sin(uPhase - side * 1.3);
              transformed.${up} += ${sg} * beat * uAmp * w * uHalf * (0.4 + 0.6 * side);
              transformed.${wing} *= 1.0 - 0.08 * w * max(0.0, -beat); // the wing folds a touch on the downstroke
            }`,
          );
      };
      mat.needsUpdate = true;
      o.material = mat;
    });
    this.ready = true;
  }

  /** A great beat (a skill). */
  flap(k = 1) {
    this.boost = Math.max(this.boost, 0.35 * k);
  }

  /** (1.16.5) Skyfall Dive: beat up into the sky, fold the wings, and come down like a spear. */
  dive(dur) {
    this.diveT = 0;
    this.diveDur = Math.max(0.3, dur || 0.9);
    this.boost = 0.6;
  }

  /** Where the wingtips are now (for the fire that streams off them). */
  tips() {
    if (!this.group.visible) return null;
    const half = PHOENIX.span / 2;
    const out = [];
    for (const sx of [-1, 1]) {
      const v = new THREE.Vector3(sx * half * 0.92, Math.sin(this.uniforms.uPhase.value - 1.2) * this.uniforms.uAmp.value * half * 0.9, -0.2);
      out.push(this.group.localToWorld(v));
    }
    return out;
  }

  /**
   * Each frame: where the hero is, which way it faces, whether it moves. `on`: the Phoenix is up.
   */
  update(dt, on, pos, facing, moving, floor = null) {
    this.group.visible = !!(on && this.ready && pos);
    if (!this.group.visible) {
      this.lastFacing = null;
      this.alt = null;
      return;
    }
    this.t += dt;
    this.boost = Math.max(0, this.boost - dt * 0.9);
    // the dive: climbing hard for the first part, wings folded for the fall
    let lift = 0, pitch = 0, fold = 1;
    if (this.diveT != null) {
      this.diveT += dt;
      const k = this.diveT / this.diveDur;
      if (k >= 1) this.diveT = null;
      else if (k < 0.45) { const u = k / 0.45; lift = Math.sin(u * Math.PI * 0.5) * 6.5; pitch = -0.6 * (1 - u * 0.4); this.boost = Math.max(this.boost, 0.55); }
      else { const u = (k - 0.45) / 0.55; lift = (1 - u * u) * 6.5; pitch = 0.9 * Math.min(1, u * 2); fold = 0.25; }
    }
    const speed = (moving ? 10 : 5.2) + this.boost * 14;
    this.uniforms.uPhase.value += dt * speed;
    this.uniforms.uAmp.value = ((moving ? 0.26 : 0.16) + this.boost) * fold;
    // lean into a turn
    if (this.lastFacing != null && facing != null) {
      let d = facing - this.lastFacing;
      d = Math.atan2(Math.sin(d), Math.cos(d));
      this.bank += (THREE.MathUtils.clamp((d / Math.max(dt, 1e-3)) * 0.12, -0.6, 0.6) - this.bank) * Math.min(1, dt * 6);
    }
    this.lastFacing = facing;
    const g = this.group;
    const bob = Math.sin(this.uniforms.uPhase.value) * 0.12 * (0.5 + this.uniforms.uAmp.value);
    // over a tower, a tree or a hill: up and clear of it, gliding back down after
    const base = (pos.y || 0) + PHOENIX.hover;
    const want = floor != null ? Math.max(base, floor + 2.4) : base;
    this.alt = this.alt == null ? want : this.alt + (want - this.alt) * Math.min(1, dt * (want > this.alt ? 6 : 2.5));
    g.position.set(pos.x, this.alt + bob + lift, pos.z);
    if (facing != null) g.rotation.set(0, facing, 0);
    g.rotateZ(this.bank);
    g.rotateX((moving ? 0.18 : 0.05) + this.boost * 0.2 + pitch); // nose down a little when it flies on (and on the dive)
  }

  dispose() {
    this.scene.remove(this.group);
  }
}
