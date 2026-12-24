// (2.44.0) The Ghost Captain's ship. Ghost Tide said it called one, and nothing was ever seen but shot landing. It rises out of the ground
// behind him, keeps a little off his shoulder on the far side from the camera, turns its broadside to the fight, and every ball leaves a gun.
import * as THREE from 'three';
import { loadProp } from './props.js';
import { F, UP } from './vfx.js';
import { heightTex } from './terrain.js';

const SCALE = 0.8, OFF = [-4.2, -4.4], PORTS = 6; // metres from the hero (up the screen, so it covers no one he is fighting)
const FRAG = `
varying vec3 vN, vV; varying vec2 vUv2; varying float vY;
uniform sampler2D uMap; uniform float uK, uTime, uHot;
void main() {
  vec3 t = texture2D(uMap, vUv2).rgb;
  float rim = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 2.0);
  float up = clamp(vY / 6.5, 0.0, 1.0);
  float line = uK * 1.25 - 0.12;                       // it comes up out of the ground, and goes the same way
  if (up > line) discard;
  float edge = smoothstep(line - 0.10, line, up) * step(uK, 0.98);
  float lamp = smoothstep(0.86, 0.97, t.r) * smoothstep(0.12, 0.3, t.r - t.b);
  float drift = 0.88 + 0.12 * sin(vY * 2.4 - uTime * 1.7);
  vec3 c = t * vec3(0.34, 0.78, 0.74) * 0.75 + vec3(0.35, 1.0, 0.88) * (rim * 0.75 + edge * 1.6) + vec3(1.0, 0.72, 0.3) * lamp * 1.6 + vec3(0.7, 1.0, 0.9) * uHot * 0.25;
  float a = (0.60 + 0.36 * rim + edge + lamp * 0.5) * drift * mix(0.35, 1.0, smoothstep(0.0, 0.14, up));
  gl_FragColor = vec4(c, clamp(a, 0.0, 0.95) * smoothstep(0.0, 0.2, uK));
}`;
const VERT = `${UP}
varying vec3 vN, vV; varying vec2 vUv2; varying float vY;
void main() { vUv2 = uv; vY = position.y; vN = normalize(normalMatrix * normal); vec4 w = modelMatrix * vec4(position, 1.0); w.y += awUp(modelMatrix[3].xz); vec4 mv = viewMatrix * w; vV = -mv.xyz; gl_Position = projectionMatrix * mv; }`;

function build(p) {
  const uniforms = { uMap: { value: p.material.map }, uK: { value: 0 }, uTime: { value: 0 }, uHot: { value: 0 }, awHeight: { value: heightTex } };
  const mat = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms, transparent: true, depthWrite: false, side: THREE.DoubleSide });
  // its own nearest skin first, unseen, so the far side does not show through the near one
  const pre = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms, colorWrite: false, side: THREE.DoubleSide });
  const g = new THREE.Group(), a = new THREE.Mesh(p.geometry, pre), b = new THREE.Mesh(p.geometry, mat);
  a.renderOrder = 7; b.renderOrder = 8; a.frustumCulled = b.frustumCulled = false;
  g.add(a, b); g.scale.setScalar(SCALE);
  return { g, mat, pre, uniforms };
}

/** Every Ghost Captain's ship, his own and his friends'. */
export function syncShips(R, world, dt) {
  const S = (R.ships ||= new Map()), who = [], me = world.player;
  if (me && !me.dead && me.form && me.form.id === 'corsair') who.push({ id: 'me', x: me.x, z: me.z });
  for (const a of world.allies ? world.allies() : []) if (a.form === 'corsair' && !a.dead && !a.troop) who.push({ id: a.pid, x: a.x, z: a.z });
  // (2.49.0) and for Last Broadside it comes by itself, for as long as the guns speak (fifthfx.js)
  for (const [id, V] of R.shipVisits || []) { V.t -= dt; if (V.t <= 0) R.shipVisits.delete(id); else if (!who.some((w) => w.id === id)) who.push({ id, x: V.x, z: V.z }); }
  if (me && me.spec === 'corsair' && !R.shipAsked) { R.shipAsked = true; loadProp('ghostship'); } // (2.46.0) his ship is ready before he first calls it
  if (!who.length && !S.size) return;
  for (const w of who) {
    let v = S.get(w.id);
    if (!v) {
      v = { x: w.x + OFF[0], z: w.z + OFF[1], dir: 0, k: 0, port: 0, hot: 0, t: 0 };
      S.set(w.id, v);
      loadProp('ghostship').then((p) => { if (!p || S.get(w.id) !== v) return; Object.assign(v, build(p)); R.scene.add(v.g); });
      if (R.vfx) { const V = R.vfx, x = v.x, z = v.z; V.ring({ x, z, r0: 1, r1: 5.5, color: 0x9affe0, dur: 0.8, thick: 0.1 }); V.emit({ x, y: V.h(x, z) + 0.3, z, n: Math.round(24 * Math.max(0.5, V.quality)), frame: F.WISP, color: 0xbfffe8, size: 1.1, life: 1.1, speed: 4, up: 2.5 }); }
    }
    v.on = true;
    v.hx = w.x; v.hz = w.z;
  }
  for (const [id, v] of S) {
    v.t += dt;
    v.k = v.on ? Math.min(1, v.k + dt / 0.9) : v.k - dt / 0.6;
    if (v.k <= 0 && !v.on) { if (v.g) { R.scene.remove(v.g); v.mat.dispose(); v.pre.dispose(); } S.delete(id); continue; }
    v.on = false;
    const f = 1 - Math.exp(-dt * 2.2), far = Math.hypot(v.hx + OFF[0] - v.x, v.hz + OFF[1] - v.z) > 30;
    v.x += (v.hx + OFF[0] - v.x) * (far ? 1 : f); v.z += (v.hz + OFF[1] - v.z) * (far ? 1 : f);
    // its broadside to the nearest thing he fights: bow to the left or the right of it, whichever is the smaller turn
    let best = null, bd = 24;
    for (const e of world.enemies || []) { if (e.dead) continue; const d = Math.hypot(e.x - v.hx, e.z - v.hz) - (e.def && e.def.boss ? 10 : 0); if (d < bd) { bd = d; best = e; } }
    const to = best ? Math.atan2(best.z - v.z, best.x - v.x) : Math.PI / 2;
    const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
    const l = wrap(to - Math.PI / 2 - v.dir), r = wrap(to + Math.PI / 2 - v.dir);
    v.dir = wrap(v.dir + (Math.abs(l) <= Math.abs(r) ? l : r) * (1 - Math.exp(-dt * 1.6)));
    v.hot = Math.max(0, v.hot - dt * 5);
    if (!v.g) continue;
    const e = v.k * v.k * (3 - 2 * v.k);
    v.y = (R.vfx ? R.vfx.h(v.x, v.z) : 0) + 0.5 + Math.sin(v.t * 1.1) * 0.16 - (1 - e) * 1.2;
    v.g.position.set(v.x, v.y, v.z);
    v.g.rotation.set(Math.sin(v.t * 0.9) * 0.035 - v.hot * 0.03, -v.dir, Math.sin(v.t * 0.7 + 1) * 0.03, 'YXZ');
    v.uniforms.uK.value = e; v.uniforms.uTime.value = v.t; v.uniforms.uHot.value = v.hot;
  }
}

/** A ball leaves the next gun on the side that faces (tx, tz): the flash and smoke at its mouth, and the shot across. */
export function shipFires(R, id, tx, tz) {
  const v = R.ships && R.ships.get(id), V = R.vfx;
  if (!v || !V || v.k < 0.4) return false;
  const i = v.port++ % PORTS, c = Math.cos(v.dir), s = Math.sin(v.dir), side = (tx - v.x) * -s + (tz - v.z) * c >= 0 ? 1 : -1;
  const lx = (-2.2 + 0.85 * ((i * 5) % PORTS) - 1.1) * SCALE, lz = side * 1.75 * SCALE;
  const x = v.x + c * lx - s * lz, z = v.z + s * lx + c * lz, y = (v.y || 1) + 1.9 * SCALE, dir = Math.atan2(tz - z, tx - x);
  v.hot = 1;
  V.wake({ x0: x, z0: z, x1: tx, z1: tz, y: 1.3, width: 0.42, color: 0xf2fff8, color2: 0x3ad8b0, dur: 0.22, draw: 0.35, style: 'steel' });
  V.emit({ x, y, z, n: 5, frame: F.FLAME, color: 0xf4fff0, color2: 0x5affd0, size: 0.8, size1: 0.2, life: 0.2, speed: 7, dir, cone: 0.35 });
  V.emit({ x, y, z, n: Math.round(4 * Math.max(0.5, V.quality)), frame: F.SMOKE, smoke: true, color: 0xa8d8cc, alpha: 0.4, size: 0.6, size1: 1.7, life: 0.8, speed: 2.4, up: 0.8, dir, cone: 0.6, drag: 1.5 });
  return true;
}
