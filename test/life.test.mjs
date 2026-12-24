// (24 Dec) The heroes are alive (render/life.js): lids shut and open at uneven times, no two heroes in step, the chest
// moves, nothing piles up from frame to frame, moves are left alone, and a player who asks for less motion gets stillness.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { Bone, BufferGeometry, Matrix4, Quaternion, Skeleton, SkinnedMesh } from 'three';
import { makeLife, calm, BLINK } from '../src/render/life.js';
import { animateFace } from '../src/render/articulation.js';

const NAMES = ['Hip', 'Waist', 'Spine01', 'Spine02', 'NeckTwist01', 'Head', 'L_Clavicle', 'R_Clavicle'];
function hero() {
  const bones = NAMES.map((name, i) => { const b = new Bone(); b.name = name; b.position.y = 0.1; b.rotation.set(0.3 * i, 0.1, 0.2); return b; });
  bones.forEach((b, i) => i && bones[name(i)].add(b));
  bones[0].updateMatrixWorld(true);
  const body = new SkinnedMesh(new BufferGeometry());
  body.bind(new Skeleton(bones), new Matrix4());
  body.morphTargetInfluences = [0, 0, 0, 0];
  return { body, life: makeLife(body), rest: bones.map((b) => b.quaternion.clone()), undo: [] };
}
function name(i) { return i < 6 ? i - 1 : 3; }
const dt = 1 / 60, moved = (h) => Math.max(...h.body.skeleton.bones.map((b, i) => b.quaternion.angleTo(h.rest[i])));
function step(h, s = {}) {
  for (let i = h.undo.length - 1; i >= 0; i--) h.undo[i][0].quaternion.copy(h.undo[i][1]);
  h.undo.length = 0;
  h.life.update(dt, s, h.undo);
  animateFace(h.body, dt, 0, '', false, !!s.dead, h.life.lid);
}
const crew = Array.from({ length: 30 }, hero), starts = crew.map(() => []), shut = crew.map(() => 0);
let turned = 0, together = 0;
for (let f = 0; f < 60 * 120; f++) {
  crew.forEach((h, i) => {
    const was = shut[i];
    step(h);
    shut[i] = h.body.morphTargetInfluences[0];
    if (shut[i] > 0 && !was) starts[i].push(f * dt);
    turned = Math.max(turned, moved(h));
  });
  if (shut[0] > 0 && shut[1] > 0) together++;
}
for (const s of starts) {
  assert.ok(s.length >= 20 && s.length <= 50, 'blinks in two minutes: ' + s.length);
  const gaps = s.slice(1).map((t, i) => t - s[i]);
  for (const g of gaps) assert.ok(g < 0.3 || (g > 2.9 && g < 6.3), 'a gap of ' + g);
  assert.ok(new Set(gaps.map((g) => g.toFixed(1))).size > 6, 'uneven');
}
assert.ok(starts.some((s) => s.some((t, i) => i && t - s[i - 1] < 0.3)), 'now and then a double blink');
assert.ok(together < 60 * 120 * 0.01, 'two heroes do not blink together: ' + together + ' frames');
assert.ok(turned > 0.01 && turned < 0.2, 'they breathe and look about, a little: ' + turned);
// a blink is short, and shuts the eye
{ const h = hero(); let top = 0, open = 0, n = 0; while (!open && n++ < 1000) { step(h); const v = h.body.morphTargetInfluences[0]; if (v) { top = Math.max(top, v); shut.n = (shut.n || 0) + 1; } else if (top) open = 1; } assert.ok(top > 0.95, 'shut: ' + top); assert.ok(shut.n * dt <= BLINK + dt * 1.01, 'quick'); }
// a move is left alone within a moment, and what is laid on is taken off again
{ const h = hero(); for (let f = 0; f < 200; f++) step(h); for (let f = 0; f < 30; f++) step(h, { busy: true }); assert.ok(moved(h) < 0.001, 'moves are not bent: ' + moved(h)); assert.equal(h.undo.length, 0); }
// the pointer
{ const h = hero(), q = new Quaternion(); for (let f = 0; f < 200; f++) step(h, { look: { yaw: 0.3, pitch: 0 } }); assert.ok(h.body.skeleton.bones[5].quaternion.angleTo(h.rest[5]) > 0.12, 'the head turns to it'); void q; }
// less motion
calm.still = true;
{ const h = hero(); for (let f = 0; f < 1200; f++) { step(h, { look: { yaw: 0.3, pitch: 0.1 } }); assert.ok(moved(h) < 1e-6); assert.equal(h.undo.length, 0); assert.equal(h.body.morphTargetInfluences[0], 0); } }
calm.still = false;
// every head can shut its eyes: by moving lids, or (2.36.0) painted, with a place, a size and the mark that a lid is to be drawn (surface.js awLids)
{ const read = (p, k) => { const b = fs.readFileSync(new URL('../assets/models/' + p, import.meta.url)); return JSON.parse(b.subarray(4, 4 + b.readUInt32LE(0)))[k]; };
  const all = [['avatars.bin', 'VisageF'], ['avatars.bin', 'VisageM'], ...['f', 'm'].flatMap((b) => [1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => [`heads/${b}${i}.bin`, 'head']))];
  for (const [p, k] of all) { const h = read(p, k); assert.ok(h.keys.blink?.[1] > 200 || (h.eye?.[3] === 1 && h.eye[2] > 5 && h.eye[2] < 11 && h.eye[0] > 28 && h.eye[0] < 45), p + ' ' + k); } }
const t = performance.now(); for (let f = 0; f < 600; f++) for (const h of crew) step(h);
const ms = (performance.now() - t) / 600;
assert.ok(ms < 1, 'thirty heroes a frame: ' + ms.toFixed(3) + ' ms');
console.log('life: ' + starts.flat().length + ' blinks, thirty heroes in ' + ms.toFixed(3) + ' ms a frame, passed.');
