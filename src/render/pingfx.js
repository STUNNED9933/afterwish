// (2.66.0) The light a ping stands in. Ko Ko, 26 Dec 2026: "I noticed there are drawn circles around the ping, please make the moving rings better than just drawn."
// One patch of ground a mark, lit by a shader: a flash that opens as it lands, a rim of light whose bright part runs round it, rings that well up in the middle and thin out as
// they reach the rim, and a pool of its colour under it all. It lies on the land as it rises and falls, lasts as long as its mark, and follows a mark that moves.
// Its colours are weighed by its alpha (premultiplied), and it darkens the ground a little under the light: added light alone could not be seen on snow.
import * as THREE from 'three';
import { heightTex } from './terrain.js';
import { LAND_VS } from './vfx.js';

const FS = `
uniform float uAge; uniform float uHit; uniform float uFade; uniform vec3 uCol; uniform float uSeed;
varying vec2 vUv;
float band(float r, float at, float soft, float trail) { float d = r - at; return d > 0.0 ? exp(-d * d / (soft * soft)) : exp(-d * d / (trail * trail)); }
void main() {
  vec2 p = (vUv - 0.5) * 2.0;
  float r = length(p);
  if (r > 1.0) discard;
  float a = atan(p.y, p.x), RIM = 0.70;
  float grow = 1.0 - pow(1.0 - clamp(uAge / 0.28, 0.0, 1.0), 3.0), rim = RIM * (0.35 + 0.65 * grow);
  // the rim: thin, its bright part running round, two tails opposite each other
  float run = pow(0.5 + 0.5 * cos(a * 2.0 - uAge * 2.6 + uSeed), 3.0);
  float edge = band(r, rim, 0.022, 0.05) * (0.55 + 0.75 * run) + band(r, rim, 0.09, 0.13) * (0.16 + 0.22 * run);
  // rings welling up from the middle: sharp in front, trailing off behind
  float well = 0.0;
  for (int i = 0; i < 2; i++) { float k = fract(uAge * 0.62 + float(i) * 0.5); well += band(r, k * rim, 0.018, 0.075) * smoothstep(0.0, 0.18, k) * (1.0 - smoothstep(0.55, 1.0, k)); }
  // each landing: a front of light thrown out past the rim
  float h = clamp(uHit / 0.55, 0.0, 1.0), out1 = (1.0 - pow(1.0 - h, 3.0)) * 0.96;
  float burst = (band(r, out1, 0.03, 0.16) * 1.1 + exp(-r * r * 9.0) * 0.8) * pow(1.0 - h, 1.6);
  float pool = exp(-r * r * 4.2) * 0.30 + smoothstep(rim, rim * 0.4, r) * 0.10;
  float lit = edge + well * 0.7 + burst, k = clamp(lit, 0.0, 1.0);
  vec3 c = mix(uCol, vec3(1.0), clamp(lit - 0.75, 0.0, 0.55));
  float shade = 0.34 * smoothstep(0.98, 0.45, r) * grow; // the ground under it, darker, so the light has something to stand against
  float alpha = clamp(k + pool + shade * (1.0 - k), 0.0, 1.0);
  gl_FragColor = vec4(c * (k * 1.35 + pool), alpha) * uFade * smoothstep(1.0, 0.94, r);
}`;

export class PingLights {
  constructor(scene, land) { this.scene = scene; this.land = land; this.free = []; this.geo = null; }
  /** A light for one mark: `size` is its radius in metres. */
  take(color, size) {
    if (!this.geo) this.geo = new THREE.PlaneGeometry(2, 2, 20, 20).rotateX(-Math.PI / 2);
    let m = this.free.pop();
    if (!m) {
      m = new THREE.Mesh(this.geo, new THREE.ShaderMaterial({
        uniforms: { uAge: { value: 0 }, uHit: { value: 0 }, uFade: { value: 1 }, uSeed: { value: 0 }, uCol: { value: new THREE.Color() }, awHeight: { value: heightTex } },
        vertexShader: LAND_VS, fragmentShader: FS, transparent: true, depthWrite: false, side: THREE.DoubleSide,
        blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, polygonOffset: true, polygonOffsetFactor: -3,
      }));
      m.renderOrder = 10;
    }
    const u = m.material.uniforms;
    u.uAge.value = 0; u.uHit.value = 0; u.uFade.value = 1; u.uSeed.value = Math.random() * 6; u.uCol.value.set(color);
    m.scale.setScalar(size);
    this.scene.add(m);
    return m;
  }
  /** Another landed on the same target: the burst again, in its colour. */
  hit(m, color) { m.material.uniforms.uHit.value = 0; m.material.uniforms.uCol.value.set(color); }
  place(m, x, z, dt, fade) {
    const u = m.material.uniforms;
    m.position.set(x, this.land(x, z) + 0.1, z);
    u.uAge.value += dt; u.uHit.value += dt; u.uFade.value = fade;
  }
  give(m) { this.scene.remove(m); if (this.free.length < 24) this.free.push(m); }
}
