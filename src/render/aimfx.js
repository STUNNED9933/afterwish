// (1.71.5) Ko Ko: "All the skill indicators look to basic please fix all" ... "if drawn indicators are too ugly make it like
// league (Do not copy exactly)". What those indicators get right, taken as principles, not looks: a crisp thin bright
// edge with a soft glow inside it, a faint fill that grows toward where the skill reaches, a second fine line and small
// ornaments along the far edge so a shape reads as crafted rather than flat, and an arrowhead where a shot ends. Ours
// are a pale sky white and blue (gold for a miracle), with diamond notches and a four-point star of our
// own. Every line keeps its width in metres however large the shape is (each material is told its size).
import * as THREE from 'three';

export const AIM_COL = { rim: 0xf4fbff, fill: 0x7cc4ff, freeRim: 0xfff1d0, freeFill: 0xffb547 }; // a pale sky edge and fill; a miracle's in gold

const VS = `varying vec2 vL;
void main() { vL = vec2(position.x, -position.z); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;

const base = (frag, uniforms) => new THREE.ShaderMaterial({
  uniforms: { uRim: { value: new THREE.Color(AIM_COL.rim) }, uFill: { value: new THREE.Color(AIM_COL.fill) }, uOp: { value: 1 }, uT: { value: 0 }, ...uniforms },
  vertexShader: VS, fragmentShader: frag, transparent: true, depthWrite: false, side: THREE.DoubleSide,
  polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6,
});

/** A circle (a disc geometry of radius 1): its rim, a glow inside it, a faint fill; turning notches and a star if asked. uR: its radius in metres. */
export function aimCircleMat({ fill = 0.1, ticks = 1, star = 1, line = 0.045, glow = 0.4 } = {}) {
  return base(`uniform vec3 uRim; uniform vec3 uFill; uniform float uOp; uniform float uT; uniform float uR; uniform float uFillK; uniform float uTicks; uniform float uStar; uniform float uLine; uniform float uGlowK;
varying vec2 vL;
void main() {
  float r = length(vL);
  if (r > 1.0) discard;
  float d = (1.0 - r) * uR;
  float line = 1.0 - smoothstep(uLine * 0.45, uLine * 1.5, abs(d - uLine));
  float glow = exp(-d * 3.5) * uGlowK;
  float fill = uFillK * (0.5 + 0.5 * r * r);
  float ticks = 0.0;
  if (uTicks > 0.5 && uR > 1.2) {
    float n = max(8.0, floor(uR * 2.5));
    float a = atan(vL.y, vL.x) + uT * 0.22;
    float seg = fract(a / 6.2831853 * n);
    float u = (seg - 0.5) * 6.2831853 * r * uR / n, w = d - 0.24;
    ticks = (1.0 - smoothstep(0.055, 0.08, abs(u) * 0.85 + abs(w) * 1.7)) * step(0.0, d);
    ticks += (1.0 - smoothstep(0.008, 0.025, abs(d - 0.42))) * 0.35;
  }
  float star = 0.0;
  if (uStar > 0.5) {
    vec2 p = vL * uR;
    float ax = abs(p.x), ay = abs(p.y);
    float s = min(ax * 0.2 + ay, ay * 0.2 + ax);
    star = (1.0 - smoothstep(0.015, 0.045, s)) * (1.0 - smoothstep(0.16, 0.3, length(p)));
    star = max(star, 1.0 - smoothstep(0.035, 0.065, length(p)));
  }
  float k = clamp(line + ticks + star, 0.0, 1.0);
  vec3 col = mix(uFill, uRim, clamp(k + glow * 0.6, 0.0, 1.0));
  gl_FragColor = vec4(col, uOp * clamp(fill + glow + line * 1.1 + ticks * 0.75 + star * 0.9, 0.0, 1.0));
}`, { uR: { value: 1 }, uFillK: { value: fill }, uTicks: { value: ticks }, uStar: { value: star }, uLine: { value: line }, uGlowK: { value: glow } });
}

/** A band along +x from the origin (a unit rectangle, 0..1 by -0.5..0.5): its two edges, a fill that brightens and flows outward, and an arrowhead at its end if asked. uLen, uW in metres. */
export function aimBandMat({ arrow = 1 } = {}) {
  return base(`uniform vec3 uRim; uniform vec3 uFill; uniform float uOp; uniform float uT; uniform float uLen; uniform float uW; uniform float uArrow;
varying vec2 vL;
void main() {
  float px = vL.x * uLen, pz = vL.y * uW, hw = uW * 0.5, dE = hw - abs(pz);
  if (dE < -0.02) discard;
  float thin = step(uW, 0.32);
  float side = 1.0 - smoothstep(0.018, 0.06, abs(dE - 0.04));
  float along = clamp(vL.x, 0.0, 1.0);
  float flow = 0.82 + 0.18 * sin(px * 1.7 - uT * 6.0);
  float fill = (0.07 + 0.17 * along) * flow * step(0.0, dE) * (1.0 - thin);
  float core = (1.0 - smoothstep(0.0, 0.05, abs(pz))) * 0.25 * (1.0 - thin);
  float start = smoothstep(0.0, min(1.2, uLen * 0.25), px);
  float arrow = 0.0;
  if (uArrow > 0.5) {
    float e = uLen - px, sp = min(hw, 1.0);
    for (int i = 0; i < 2; i++) {
      float v = e - float(i) * 0.36 - abs(pz) * 0.85;
      arrow = max(arrow, (1.0 - smoothstep(0.025, 0.065, abs(v - 0.1))) * step(abs(pz), sp) * step(0.0, e) * (1.0 - 0.35 * float(i)));
    }
  }
  float k = clamp(side + arrow + core, 0.0, 1.0);
  vec3 col = mix(uFill, uRim, k);
  gl_FragColor = vec4(col, uOp * start * clamp(fill + side + core + arrow * 1.1, 0.0, 1.0));
}`, { uLen: { value: 1 }, uW: { value: 1 }, uArrow: { value: arrow } });
}

/** A cone (a sector geometry of radius 1, centred on +x): its arc and sides, a second fine arc inside, diamond notches between, bright knots at its corners. uR metres, uHalf its half angle. */
export function aimSectorMat() {
  return base(`uniform vec3 uRim; uniform vec3 uFill; uniform float uOp; uniform float uT; uniform float uR; uniform float uHalf;
varying vec2 vL;
void main() {
  float r = length(vL), ang = abs(atan(vL.y, vL.x));
  if (r > 1.0 || ang > uHalf + 0.01) discard;
  float dA = (1.0 - r) * uR, dS = r * uR * sin(max(0.0, uHalf - ang));
  float arc = 1.0 - smoothstep(0.02, 0.065, abs(dA - 0.045));
  float arc2 = (1.0 - smoothstep(0.008, 0.026, abs(dA - 0.52))) * 0.5 * step(1.6, uR);
  float side = (1.0 - smoothstep(0.018, 0.06, abs(dS - 0.04))) * smoothstep(0.0, 0.8, r * uR);
  float fill = 0.05 + 0.17 * r * r;
  float s = ang * r * uR + uT * 0.15;
  float seg = fract(s / 1.25 + 0.5);
  float u = (seg - 0.5) * 1.25, w = dA - 0.28;
  float dia = (1.0 - smoothstep(0.05, 0.075, abs(u) * 0.9 + abs(w) * 1.7)) * step(1.6, uR) * step(0.25, dS);
  float knot = exp(-(dA * dA + dS * dS) / 0.018);
  float k = clamp(arc + arc2 + side + dia + knot, 0.0, 1.0);
  vec3 col = mix(uFill, uRim, k);
  gl_FragColor = vec4(col, uOp * clamp(fill + arc * 1.1 + arc2 + side + dia * 0.7 + knot, 0.0, 1.0));
}`, { uR: { value: 1 }, uHalf: { value: 0.8 } });
}

/** Colour a set of these materials: ivory and gold, or (free) a miracle's violet; or a part's own colour (rim from it, fill a deeper shade). */
export function aimColour(mats, free = false, own = null) {
  const rim = own != null ? new THREE.Color(own).lerp(new THREE.Color(0xffffff), 0.45) : new THREE.Color(free ? AIM_COL.freeRim : AIM_COL.rim);
  const fill = own != null ? new THREE.Color(own) : new THREE.Color(free ? AIM_COL.freeFill : AIM_COL.fill);
  for (const m of mats) if (m && m.uniforms) { m.uniforms.uRim.value.copy(rim); m.uniforms.uFill.value.copy(fill); }
}
