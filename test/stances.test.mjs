// (24 Dec) How the heroes stand on the select screen (render/stances.js) and what their hands do (render/articulation.js), on each path's own skeleton:
// feet on the ground and never sliding, no arm held level away from the body, wrists turned no further than wrists turn, what is held in the fist,
// fingers bent within what fingers do, small things done now and then and never two the same running, and stillness for who asks for it.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { Vector3 } from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { RIGGED } from '../src/render/rigged.js';
import { makePoser } from '../src/render/bodypose.js';
import { STANCES, ACTS, makeStander, standPose, stanceOf } from '../src/render/stances.js';
import { SHAPES, gripShape, gripPoint, solesOf } from '../src/render/articulation.js';

const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder), v = new Vector3(), w = new Vector3();
const HEROES = [['warrior', null], ['archer', null], ['rogue', null], ['mage', null], ['warrior', 'berserker'], ['warrior', 'bulwark'], ['warrior', 'samurai'], ['archer', 'sharpshooter'], ['archer', 'windrunner'], ['archer', 'grovekeeper'],
  ['rogue', 'assassin'], ['rogue', 'shadowdancer'], ['rogue', 'corsair'], ['mage', 'pyromancer'], ['mage', 'frostbinder'], ['mage', 'leymage']];
const ENDS = { warrior: [-0.17, 1.0], rogue: [-0.12, 0.45], mage: [-0.69, 1.03], archer: [-0.6, 0.6] }; // a sword, a dagger, a staff, a bow: metres from the grip
let looked = 0;
for (const [cls, spec] of HEROES) for (const armed of [true, false]) {
  const id = spec ? `hero_spec_${spec}` : `hero_${cls}`, R = RIGGED[id], who = `${spec || cls}${armed ? '' : ', empty-handed'}`;
  const bytes = fs.readFileSync(new URL('../assets/' + R.url, import.meta.url)), end = 20 + bytes.readUInt32LE(12), header = JSON.parse(bytes.subarray(20, end));
  header.materials = header.materials.map(() => ({})); header.images = header.textures = [];
  const json = JSON.stringify(header); bytes.fill(32, 20, end); bytes.write(json, 20);
  const { scene } = await loader.parseAsync(Uint8Array.from(bytes).buffer, '');
  let body; scene.traverse((o) => { if (o.isSkinnedMesh) body = o; });
  scene.updateMatrixWorld(true);
  const P = makePoser(scene, []), scale = (R.height || 2) / P.H, S = stanceOf(cls, spec, armed, R.gender || 'f'), [z0, z1] = ENDS[cls].map((x) => x / scale);
  P.soles = solesOf(body); assert.ok(P.soles, who + ' has soles');
  if (armed && spec) assert.equal(S, STANCES[spec], who + ' stands their own way');
  const main = R.bow ? 'L' : 'R', palms = { L: gripPoint(body.skeleton, 'L_Hand', 0.014), R: gripPoint(body.skeleton, 'R_Hand', 0.014) };
  const hold = { main: armed && S.main && !S.main.sheathed ? { side: main, kind: R.bow ? 'bow' : cls === 'mage' ? 'staff' : 'blade', unit: scale, z0, z1 } : null, off: armed && S.off ? { side: 'L', kind: 'blade', unit: scale, z0, z1 } : null };
  const out = { main: {}, off: {}, unit: scale }, st = makeStander(S, 5), feet = {}, H = P.H;
  const check = (when) => {
    for (const k of ['L', 'R']) {
      const s = P.pos(`${k}_Upperarm`, new Vector3()), h = P.pos(`${k}_Hand`, new Vector3()), e = P.pos(`${k}_Forearm`, new Vector3()), flat = Math.hypot(h.x - s.x, h.z - s.z) / H;
      assert.ok(!(Math.abs(h.y - s.y) / H < 0.07 && Math.abs(e.y - s.y) / H < 0.075 && flat > 0.17), // (a bent arm with a blade on the shoulder has its elbow down)
        `${who} ${when}: the ${k} arm is held out level`);
      assert.ok(flat < 0.27, `${who} ${when}: the ${k} hand is far out: ${flat.toFixed(2)}`);
      // the wrist: the hand's own line against the forearm's
      const along = v.set(0, 0, k === 'L' ? -1 : 1).applyQuaternion(P.turn(`${k}_Hand`)), cock = along.angleTo(w.subVectors(h, e)) * 57.3;
      assert.ok(cock < 88, `${who} ${when}: the ${k} wrist is bent ${cock.toFixed(0)} degrees`);
      const f = P.pos(`${k}_ToeBase`, new Vector3());
      if (feet[k]) assert.ok(f.distanceTo(feet[k]) / H < 0.004, `${who} ${when}: the ${k} foot slides`);
      else feet[k] = f;
      // (2.37.0) the sole itself, not the ankle bone (it was held at the file's own height, which stood soles up to 7 cm off the floor): its
      // heel and both sides of its ball are on the floor
      for (const q of P.soles[k]) { const y = (v.copy(q).applyMatrix4(P.bone(`${k}_Foot`).matrixWorld).y - P.ground0) / H; assert.ok(Math.abs(y) < 0.005, `${who} ${when}: the ${k} sole is ${(y * 100).toFixed(1)}% of their height off the floor`); }
    }
    if (when === 'at rest') { // Ko Ko, 24 Dec: "center of balance is off": the hips over the instep of the foot they stand on, the head over the hips
      const hip = P.pos('Hip', new Vector3()), head = (P.pos('Head', v).x - hip.x) / H, on = st.out.p.hip[2] > 0 ? 'R' : 'L', fore = (hip.x - P.pos(`${on}_Foot`, w).x) / H;
      assert.ok(head > -0.015 && head < 0.05, `${who}: the head is ${(head * 100).toFixed(1)}% of their height ahead of the hips`);
      assert.ok(fore > 0.005 && fore < 0.05, `${who}: the hips are ${(fore * 100).toFixed(1)}% ahead of the ankle they stand on`);
    }
    for (const key of ['main', 'off']) if (hold[key]) {
      const r = out[key]; assert.ok(r.on, `${who}: holds it`);
      const hole = v.set(1, 0, 0).applyQuaternion(P.turn(`${r.side}_Hand`)), dir = w.copy(r.dir).multiplyScalar(r.flip ? -1 : 1);
      assert.ok(hole.angleTo(dir) * 57.3 < (when === 'coming in' ? 45 : 34), `${who} ${when}: the ${key} weapon runs through the fist: ${(hole.angleTo(dir) * 57.3).toFixed(0)}`);
      if (r.tip) { const fist = new Vector3().copy(palms[r.side]).applyMatrix4(P.bone(`${r.side}_Hand`).matrixWorld), at = new Vector3().copy(r.tip).addScaledVector(r.dir, r.along - r.foot); assert.ok(fist.distanceTo(at) / H < 0.03, `${who} ${when}: the hand is on what stands beside them: ${(fist.distanceTo(at) / H).toFixed(3)}`); }
    }
  };
  const run = (secs, opts = {}) => { for (let t = 0; t < secs; t += 1 / 30) { st.step(1 / 30, opts); } standPose(P, S, st.out, hold, palms, out); };
  run(0.05); check('coming in'); run(2); check('at rest');
  run(1, { look: { yaw: 0.52, pitch: 0.2 } }); check('looking left'); run(1, { look: { yaw: -0.52, pitch: -0.2 } }); check('looking right'); run(1.5);
  for (const a of S.acts) { assert.ok(ACTS[a], a); st.play(a); for (const u of [0.25, 0.5, 0.75]) { run(ACTS[a].secs * 0.25); check(`${a} at ${u}`); } run(ACTS[a].secs); }
  looked++;
}
// now and then: 8 to 15 seconds after the last, never the same twice running; and still for who asks
{
  const st = makeStander(STANCES.berserker, 3), done = []; let was = null;
  for (let t = 0; t < 400; t += 1 / 30) { const o = st.step(1 / 30); if (o.act && !was) done.push([t, o.act]); was = o.act; }
  assert.ok(done.length > 20 && done.length < 50, 'small things in 400 s: ' + done.length);
  for (let i = 1; i < done.length; i++) { const gap = done[i][0] - done[i - 1][0]; assert.ok(gap > 8 && gap < 20, 'a gap of ' + gap); assert.notEqual(done[i][1], done[i - 1][1]); }
  const a = makeStander(STANCES.mage, 3), one = JSON.stringify(a.step(0.5, { still: true }).p);
  for (let i = 0; i < 200; i++) assert.equal(JSON.stringify(a.step(0.1, { still: true, look: { yaw: 0.3, pitch: 0 } }).p), one, 'less motion: still');
}
// fingers
const shapes = { ...SHAPES }; for (const r of [0.006, 0.012, 0.018, 0.03]) shapes['round ' + r] = gripShape(r);
for (const [name, S] of Object.entries(shapes)) {
  S.fingers.forEach((f, i) => { f.forEach((b, j) => assert.ok(b >= -6 && b <= [92, 100, 66][j], `${name}: finger ${i + 1} joint ${j + 1} at ${b}`)); assert.ok(f[2] <= f[1] * 0.75, `${name}: the last joint follows the middle one`); });
  for (const d of S.thumb) assert.ok(Math.abs(Math.hypot(...d) - 1) < 0.15, `${name}: a thumb's direction`);
}
for (const n of ['relaxed', 'soft']) { const m = SHAPES[n].fingers.map((f) => f[0]); assert.ok(m.every((x, i) => !i || x > m[i - 1]) && m[0] > 5, n + ': each finger a little more bent than the one before'); }
for (const r of [0.008, 0.012, 0.016, 0.022]) for (const [k, f] of gripShape(r).fingers.entries()) {
  // along the finger: does its end come round to the far side of the handle, and near it
  let x = 0.077, y = -0.003, a = 0; for (const [j, L] of [0.033, 0.024, 0.017].entries()) { a += (f[j] * Math.PI) / 180; x += L * Math.cos(a); y -= L * Math.sin(a); }
  assert.ok(f[0] + f[1] + f[2] > 130, 'closed'); const cy = -(0.0135 + r), cx = 0.064 + 0.35 * (r - 0.009), d = Math.hypot(x - cx, y - cy);
  assert.ok(d < r + 0.024 && y < cy + 0.004, `finger ${k + 1} goes round a handle of ${r}: ${d.toFixed(3)}`);
}
console.log(`stances: ${looked} stood, ${Object.keys(shapes).length} hand shapes, passed.`);
