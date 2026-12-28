import assert from 'node:assert/strict';
import { World } from '../src/sim/world.js';
import { newCharSave } from '../src/sim/chars.js';
import { appearanceOf, gearLook, pieceLook , HEADS_OPEN } from '../src/sim/appearance.js';
import { rebirthSave } from '../src/sim/rebirth.js';
import { FRIEND_CMDS } from '../src/net/cmds.js';
import { makeSnapshot } from '../src/net/sync.js';
import { makePiece } from '../src/sim/gear.js';
import { cleanSave } from '../game-server/api.mjs';
import { AccountStore } from '../game-server/accounts.mjs';
import { useAdd, useCount, useTake } from '../src/sim/consumables.js';
import { heroLook, RIGGED } from '../src/render/rigged.js';
import { sculptHero, readAvatars, readHead } from '../src/render/sculpt.js';
import { PRESETS, SLIDERS } from '../src/sim/appearance.js';
import { makeWearables } from '../src/render/wearables.js';
import fs from 'node:fs';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { AnimationMixer, Matrix4, Vector3 } from 'three';
const turnOnly = (m) => new Matrix4().extractRotation(m);

const hero = save => new World({ seed: 21, cls: 'archer', mode: 'explore', save });
const choices = { body: 'f', hair: 4, skin: 3, cloth: 6, hideHelm: true };
assert.equal(appearanceOf({ body: 'form_assassin', hair: 9, skin: -1, cloth: '1', hideArmor: 1 }), null);
assert.equal(hero({ v: 2, level: 7 }).player.appearance, null);
const initial = newCharSave('sharpshooter', 'Willow', 'Winter Burning', { ...choices, attack: 999 });
const w = hero(initial), p = w.player;
assert.deepEqual(p.appearance, choices);
assert.equal(w.toSave().burning, 'Winter Burning');
assert.deepEqual(hero(w.toSave()).player.appearance, choices);
assert.deepEqual(rebirthSave(w.toSave(), () => p.equipped.weapon).appearance, choices);
assert.ok(FRIEND_CMDS.has('appearance'));
const act = c => { w.command(c); w.runCommands(); };
const stats = JSON.stringify(p.stats);
// (19 Dec) The first look is free. Only the server's inventory can fund later edits.
const change = { type: 'appearance', value: { body: 'm', skin: 6, hideArmor: true } };
const count = () => useCount(p, 'appearanceVoucher');
// (2.69.0) a new hero has one from its making (chars.js lookGift), given once: spent here first, so what follows starts from none
assert.equal(count(), 1);
assert.equal(w.toSave().lookGift, undefined);
assert.ok(useTake(p, 'appearanceVoucher', 1) === 1);
act({ ...change, creating: true, vouchers: 1 });
act({ type: 'appearance', value: null });
act({ type: 'useBuy', id: 'appearanceVoucher', n: 1 });
assert.equal(count(), 0);
assert.deepEqual(p.appearance, choices);
useAdd(p, 'appearanceVoucher', 2);
assert.equal(useCount(hero(w.toSave()).player, 'appearanceVoucher'), 2);
assert.equal(useCount(cleanSave('sharpshooter', w.toSave()), 'appearanceVoucher'), 0);
// An imported browser save can't overwrite an existing look or add to the server balance.
const mine = { sharpshooter: w.toSave() };
const store = Object.assign(Object.create(AccountStore.prototype), {
  accounts: { owner: {} }, charsOf: () => mine, now: () => 1, touch() {}, setWallet() {},
});
const imported = { ...w.toSave(), appearance: { body: 'm' }, use: [{ id: 'appearanceVoucher', n: 99 }] };
assert.ok(store.importOnce('owner', { sharpshooter: imported }, {}, cleanSave).ok);
assert.equal(useCount(mine.sharpshooter, 'appearanceVoucher'), 2);
assert.deepEqual(mine.sharpshooter.appearance, choices);
act({ type: 'useDrop', index: p.use.findIndex(s => s.id === 'appearanceVoucher') });
for (const value of [choices, undefined, {}, [], { cloth: 80 }, { jaw: -1 }, { waist: 101 }, { style: 99 }, { ears: 0.5 }, { body: 'f', stats: { ad: 9000 } }]) act({ type: 'appearance', value });
assert.equal(count(), 2);
assert.deepEqual(p.appearance, choices);
act(change);
act(change);
assert.equal(count(), 1);
assert.deepEqual(w.toSave().appearance, { body: 'm', skin: 6, hideArmor: true });
assert.equal(JSON.stringify(p.stats), stats);
assert.equal(heroLook('archer', 'windrunner', false, p.appearance.body), 'keep_archer_m');
assert.equal(heroLook('archer', 'windrunner', false, p.appearance.body, 'windrunner'), 'form_windrunner');
w.addHero(2, { cls: 'mage', name: 'Friend' });
const ally = () => makeSnapshot(w, 2, {}).allies.find(a => a.pid === w.cur.pid);
assert.deepEqual(ally().appearance, p.appearance);
const helm = makePiece(() => .25, { slot: 'helm', tier: 1, id: 'private-item-id' });
p.bag.push(helm);
act({ type: 'equip', index: p.bag.indexOf(helm) });
assert.equal(ally().gear[0], pieceLook(helm));
assert.deepEqual(ally().gear, gearLook(p.equipped));
assert.ok(!JSON.stringify(ally()).includes(helm.id));
for (const change of [{ tier: 30 }, { rarity: 6 }, { boss: true }]) {
  assert.notEqual(pieceLook(helm), pieceLook({ ...helm, ...change }));
}
act({ type: 'lookPlain', on: true });
assert.ok(ally().plain && !ally().appearance && !ally().outfit);
act({ type: 'lookPlain', on: false });
assert.deepEqual(ally().appearance, w.toSave().appearance);
act({ type: 'unequip', slot: 'helm' });
assert.equal(ally().gear[0], 0);
act({ type: 'appearance', value: null });
assert.equal(w.toSave().appearance, undefined);
assert.equal(count(), 0);
act(change);
assert.equal(w.toSave().appearance, undefined);
console.log('Appearance, save migration, rebirth, stat isolation and party equipment passed.');

// Exercise the actual rigs in Node. Skip GPU-only maps in an in-memory copy
// of each GLB, retaining the original positions, skins and animations.
readAvatars(Uint8Array.from(fs.readFileSync(new URL('../assets/models/avatars.bin', import.meta.url))).buffer);
const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
// (24 Dec, 2.36.0) nine heads for each body, a face and its hair in one, each in a file of its own
for (const b of ['f', 'm']) for (const i of HEADS_OPEN[b]) { const f = fs.readFileSync(new URL(`../assets/models/heads/${b}${i}.bin`, import.meta.url)); assert.ok(f.length < 1100e3 /* (2.77.2) heads made as heads, with their own fine picture: about a megabyte, fetched only when somebody near wears it */, `head ${b}${i} is ${f.length} bytes`); readHead(b + i, Uint8Array.from(f).buffer); assert.ok(fs.existsSync(new URL(`../assets/portraits/head-${b}${i}.webp`, import.meta.url))); }
assert.ok(/dist\/models\/heads/.test(fs.readFileSync(new URL('../build.mjs', import.meta.url), 'utf8')), 'the build carries the heads');
const rigs = Object.keys(RIGGED).filter(id => /^hero_(warrior$|rogue$|archer$|mage$|keep_|spec_)/.test(id));
assert.ok(rigs.length >= 24);
let poses = 0;
for (const id of rigs) {
  const spec = RIGGED[id];
  const bytes = fs.readFileSync(new URL('../assets/' + spec.url, import.meta.url));
  const end = 20 + bytes.readUInt32LE(12);
  const header = JSON.parse(bytes.subarray(20, end));
  header.materials = header.materials.map(() => ({}));
  header.images = header.textures = [];
  const json = JSON.stringify(header);
  assert.ok(Buffer.byteLength(json) <= end - 20);
  bytes.fill(32, 20, end);
  bytes.write(json, 20);
  const { scene, animations } = await loader.parseAsync(Uint8Array.from(bytes).buffer, '');
  let body;
  scene.traverse(o => { if (o.isSkinnedMesh) body = o; });
  assert.ok(body, id);
  const preset = PRESETS[rigs.indexOf(id) % PRESETS.length][1];
  body.geometry = sculptHero(body,preset);
  if (!poses) {
    for (const frame of ['f','m']) {
      const look = { ...preset, body:frame };
      for (const k of SLIDERS.filter(k => k !== 'height')) {
        const low = sculptHero(body,{ ...look,[k]:0 });
        const high = sculptHero(body,{ ...look,[k]:100 });
        assert.notDeepEqual(low.attributes.position.array, high.attributes.position.array,frame+' '+k);
        low.dispose();
        high.dispose();
      }
      for (const style of HEADS_OPEN[frame]) { // (2.77.2) the heads there are: the others are drawn as the nearest of these
        const g = sculptHero(body,{ ...look,style });
        const n = g.attributes.position.count;
        assert.ok(n<65536 && g.index.array.every(i=>i<n));
        assert.ok(g.attributes.position.array.every(Number.isFinite));
        assert.equal(g.attributes.awSurface.count,n);
        assert.equal(g.attributes.awRest.count,n);
        assert.ok(g.attributes.awRest.array.some(x=>x!==0));
        // (23 Dec) the head and hair face outwards (made inside out they are lit from behind, and shade themselves)
        { const P=g.attributes.position, N=g.attributes.normal, from=g.userData.headFrom; let x=0,y=0,z=0,out=0;
          for (let i=from;i<n;i++) { x+=P.getX(i)/(n-from); y+=P.getY(i)/(n-from); z+=P.getZ(i)/(n-from); }
          for (let i=from;i<n;i++) if ((P.getX(i)-x)*N.getX(i)+(P.getY(i)-y)*N.getY(i)+(P.getZ(i)-z)*N.getZ(i)>0) out++;
          assert.ok(out>(n-from)*.55, frame+' style '+style+' faces outwards: '+out+' of '+(n-from)); }
        if (style!==preset.style || frame!==preset.body)
          assert.notDeepEqual(g.attributes.position.array,body.geometry.attributes.position.array);
        g.dispose();
      }
    }
  }
  const mixer = new AnimationMixer(scene), v = new Vector3();
  const pieces = [0, 1, 2, 3].map(slot => {
    const mesh = makeWearables(body, [0, 1, 2, 3].map(i => i === slot ? 6406 : 0));
    assert.ok(mesh?.isSkinnedMesh, id + ' slot ' + slot);
    assert.equal(mesh.skeleton, body.skeleton);
    body.parent.add(mesh);
    return mesh;
  });
  for (const name of [spec.run, spec.attacks?.[0]?.clip || spec.attack?.clip, spec.moves?.hop?.clip]) {
    if (!name) continue;
    const clip = animations.find(c => c.name === name);
    if (!clip) continue;
    mixer.stopAllAction();
    mixer.clipAction(clip).play();
    mixer.setTime(clip.duration * .4);
    scene.updateMatrixWorld(true);
    for (const mesh of [body,...pieces]) {
      for (let i = 0; i < mesh.geometry.attributes.position.count; i++) {
        mesh.getVertexPosition(i, v);
        assert.ok(Number.isFinite(v.lengthSq()) && v.lengthSq() < 25, id + ' ' + name);
      }
    }
    poses++;
  }
}
assert.ok(poses >= 2 * rigs.length);
// (23 Dec) The modelled armour (render/armour.js): every tier that has a family has pieces for every class on both bodies,
// more of them at the higher tiers; they hang from the hero's own bones, close to the body, whatever the sliders; and
// hair is drawn in under a helm and let out again.
{
  const { FAMILIES, readFamily, makeArmour, pinSkin, tuckHair } = await import('../src/render/armour.js');
  const { inflateRawSync } = await import('node:zlib');
  FAMILIES.forEach((F, i) => {
    const file = fs.readFileSync(new URL('../assets/' + F.url.split('?')[0], import.meta.url));
    assert.ok(file.length < 700 * 1024, F.url + ' stays small to load: ' + file.length);
    readFamily(i, Uint8Array.from(inflateRawSync(file)).buffer);
  });
  let worn = 0;
  for (const cls of ['warrior', 'archer', 'rogue', 'mage']) {
    const spec = RIGGED['hero_' + cls], bytes = fs.readFileSync(new URL('../assets/' + spec.url, import.meta.url)), end = 20 + bytes.readUInt32LE(12), header = JSON.parse(bytes.subarray(20, end));
    header.materials = header.materials.map(() => ({})); header.images = header.textures = [];
    const json = JSON.stringify(header); bytes.fill(32, 20, end); bytes.write(json, 20);
    const { scene } = await loader.parseAsync(Uint8Array.from(bytes).buffer, '');
    let body; scene.traverse((o) => { if (o.isSkinnedMesh) body = o; });
    for (const frame of ['m', 'f']) for (const edge of [0, 50, 100]) {
      const look = { ...PRESETS[0][1], body: frame, build: edge, waist: 100 - edge };
      body.geometry = sculptHero(body, look);
      for (const F of FAMILIES) for (let last = 0, ts = Object.keys(F.tiers).map(Number), i = 0; i < ts.length; i++) {
        const tier = ts[i], suit = tier > 200 ? ['whalesinger', 'soulstitcher', 'dawnwing'][tier - 201] : null; // (28 Dec) family 5 is no gear: the Mender's three forms, each worn under its own name, one at a time, with a coat or a gown that stands well out from the body
        if (suit) last = 0;
        const codes = [0, 1, 2].map(() => tier * 32 + 3).concat(0), mesh = makeArmour(body, codes, suit || cls, look);
        assert.ok(mesh?.isSkinnedMesh && mesh.skeleton === body.skeleton, `${cls} ${frame} tier ${tier}`);
        const n = mesh.geometry.index.count / 3;
        assert.ok(n > last, `${cls} ${frame}: more on it at tier ${tier}`); last = n;
        assert.ok(n < (suit ? 18000 : 16000), `${cls} ${frame} tier ${tier}: ${n} triangles`);
        mesh.geometry.computeBoundingBox(); body.geometry.computeBoundingBox();
        const a = mesh.geometry.boundingBox, b = body.geometry.boundingBox.clone().applyMatrix4(body.bindMatrix).expandByScalar(suit ? 0.6 : 0.24);
        assert.ok(b.containsBox(a), `${cls} ${frame} tier ${tier}: close to the body`);
        assert.ok(mesh.geometry.attributes.position.array.every(Number.isFinite));
        for (const slot of [0, 1, 2]) assert.ok(makeArmour(body, codes.map((c, k) => (k === slot ? c : 0)), suit || cls, look), `${cls} ${frame} slot ${slot}`);
        worn++;
      }
      // (23 Dec) the skin under the plates moves with them, sums to one, belongs to real bones, and is itself again when they come off
      {
        const f = { body, sculpt: body.geometry }, S = body.geometry.attributes.skinIndex.array, W = body.geometry.attributes.skinWeight.array, s0 = S.slice(), w0 = W.slice();
        for (const F of FAMILIES) {
          const code = Number(Object.keys(F.tiers)[0]) * 32;
          pinSkin(f, [code, code, code], code >> 5 > 200 ? 'whalesinger' : cls, frame);
          let moved = 0;
          for (let i = 0; i < W.length; i += 4) {
            if (W[i] !== w0[i] || S[i] !== s0[i]) moved++;
            assert.ok(Math.abs(W[i] + W[i + 1] + W[i + 2] + W[i + 3] - 1) < 1e-3, `${cls} ${frame} weights at ${i / 4}`);
            for (let h = 0; h < 4; h++) assert.ok(S[i + h] < body.skeleton.bones.length);
          }
          assert.ok(moved > 200 && moved < f.sculpt.userData.headFrom, `${cls} ${frame}: ${moved} points under the plates`);
        }
        pinSkin(f, [0, 0, 0], cls, frame);
        assert.deepEqual(S, s0, cls + ' skin put back'); assert.deepEqual(W, w0, cls + ' skin weights put back');
      }
      { // (24 Dec, 2.35.0) an expression moves the face where it was drawn to, front as front and side as side: a smile lifts both corners of the mouth and draws them apart
        // (2.36.0: it was the lids that showed it; a painted head's lids are drawn in surface.js, so the mouth shows it now)
        const g = body.geometry, d = g.morphAttributes.position.find((k) => k.name === 'smile'), turn = turnOnly(body.bindMatrix), sum = [[0, 0, 0, 0], [0, 0, 0, 0]], on = [];
        for (let i = 0; i < d.count; i++) { const v = new Vector3().fromBufferAttribute(d, i).applyMatrix4(turn); if (v.lengthSq() > 1e-10) on.push([new Vector3().fromBufferAttribute(g.attributes.position, i).applyMatrix4(body.bindMatrix).z, v]); }
        const mid = (Math.min(...on.map((o) => o[0])) + Math.max(...on.map((o) => o[0]))) / 2;
        for (const [z, v] of on) { const q = sum[z > mid ? 1 : 0]; v.toArray().forEach((n, a) => { q[a] += n; }); q[3]++; }
        for (const [k, [, y, z, n]] of sum.entries()) assert.ok(n > 20 && y > 0 && (k ? z > 0 : z < 0), `${cls} ${frame} smile ${[k, y, z, n]}`);
      }
      const f = { body, sculpt: body.geometry }, was = body.geometry.attributes.position.array.slice();
      tuckHair(f, 50 * 32, cls, frame);
      assert.notDeepEqual(body.geometry.attributes.position.array, was, cls + ' hair under the helm');
      tuckHair(f, 0, cls, frame);
      assert.deepEqual(body.geometry.attributes.position.array, was, cls + ' hair let out again');
    }
  }
  console.log('armour, ' + FAMILIES.length + ' families: ' + worn + ' suits passed.');
}
console.log(rigs.length + ' rigs, four slots each, ' + poses + ' sampled poses passed.');
