// Lacuna (Chapter 2): someone in a scene (the Iron Hounds, the beasts of the opening). Not in the sim: the
// cutscene player and the story move them, in this browser only. A stand-in figure shows until the model loads.
//   a = new Actor(scene, 'l_rowan', { height: 1.86, weapon: 'warrior' })
//   a.place(x, z, facing); await a.walkTo(x, z, { run }); await a.play('ual_Fixing_Kneeling', { hold: true })
import * as THREE from 'three';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';
import { RIGGED, loadRigged, loadWeapon, fistOf } from '../render/rigged.js';
import { limbsOf, keepHandsOut, keepBladeOut, check as limbCheck, outside } from './limbs.js';
import { heightAt } from './land.js';

/** The Iron Hounds, the Guild's people and the opening's beasts: their models and how they look in the land. */
export const CAST = {
  rowan: { model: 'l_rowan', name: 'Rowan', height: 1.88, weapon: { cls: 'warrior', size: 1.15 }, colour: 0xc9783a },
  ilse: { model: 'l_ilse', name: 'Ilse', height: 1.7, colour: 0xf2e6c8 },
  juni: { model: 'l_juni', name: 'Juni', height: 1.66, colour: 0x4f7a3a, bow: true }, // (1.5.16) her bow in her left hand (she shot with none)
  sorrel: { model: 'l_sorrel', name: 'Sorrel', height: 1.92, colour: 0x2f5a3a, staff: true }, // (1.5.1) his staff is a tale's (Rowanwood)
  // (0.99.20) the Adventurers' Guild: the crystal-reader, and the Silver Sash pair (rivals to come)
  odile: { model: 'l_odile', name: 'Magistra Odile', height: 1.68, colour: 0x2a3f7a },
  dace: { model: 'l_dace', name: 'Dace', height: 1.84, colour: 0xc8ccd6 },
  wren: { model: 'l_wren', name: 'Wren', height: 1.68, colour: 0x5a3a7a },
  // (1.5.3) Hesta, Ilse's sister, at Brightwater (a tale's)
  hesta: { model: 'v_farmer_f', name: 'Hesta', height: 1.66, colour: 0x8a5a4a },
  // (1.5.1) Pell, a boy of Sunmere (a tale's): the main game's village child
  benno: { model: 'v_elder_m', name: 'Old Benno', height: 1.7, colour: 0x7a6a4a }, // (1.5.4) Duchess's owner, on the east road
  pell: { model: 'v_child', name: 'Pell', height: 1.08, colour: 0x8a6a3a },
  // (0.99.26) Vesper of the Unbound
  // (0.99.29) his own model now (he was the first Company's mage, darkened: he looked like Sorrel)
  vesper: { model: 'l_vesper', name: 'Vesper', height: 1.9, magic: true /* (1.5.15) comes and goes in a puff of smoke */, colour: 0x2a2a3a },
  // (0.99.27) Thessaly, of the Ninth Hand (the crown's hand that is in no ledger)
  thessaly: { model: 'l_thessaly', name: 'Thessaly', height: 1.72, colour: 0x3a3c44 },
  // (0.99.29) the main game's wolf (it has a walk and nothing else: standing, it barely moves)
  wolf: { model: 'e_wolf', name: 'Wolf', height: 1.05, colour: 0x6a6e74, animal: true },
};
for (const k in CAST) {
  const c = CAST[k];
  // (1.5.1) one who carries a sword has a sword hand: its fingers are closed round the grip when the model loads
  if (c.model && !RIGGED[c.model]) RIGGED[c.model] = { url: `models/${c.model}.glb`, height: 1, turn: -Math.PI / 2, recentre: '*', rootBones: ['Hip', 'Root', 'BoneRoot', 'Pelvis', 'Hips'], ...(c.weapon || c.staff ? { hand: 'R_Hand' } : {}), ...(c.bow ? { offhand: 'L_Hand' } : {}) };
}

/** Which clip plays each named thing, best first (Tripo's presets, the heroes' clips, the library's). */
const WORDS = {
  // (the library's idle, walk and jog first: Tripo's held the arms out, palms forward)
  idle: ['ual_idle_loop', 'standing_relax', 'idle'],
  walk: ['ual_walk_formal_loop', 'ual_walk_loop', 'walk', 'gait_walk'],
  stride: ['ual_walk_loop', 'ual_walk_formal_loop', 'walk'],
  run: ['ual_jog_fwd_loop', 'run', 'jog', 'sprint'],
  talk: ['ual_idle_talking_loop', 'standing_relax', 'idle'],
  kneel: ['ual_fixing_kneeling', 'ual_crouch_idle_loop'],
  crouch: ['ual_crouch_idle_loop', 'ual_fixing_kneeling'],
  arms: ['fold_arms', 'ual_idle_foldarms_loop', 'standing_relax'],
  wave: ['greet_02', 'greet_01', 'greet'],
  yes: ['ual_yes', 'agree'],
  no: ['ual_idle_no_loop'],
  look: ['look_around', 'ual_idle_loop', 'idle'],
  slash: ['ual_slasha', 'ual_sword_regular_a', 'ual_cleave', 'slash'],
  cast: ['cast_a_spell', 'ual_spell_simple_shoot', 'mag_bolt', 'mag_cast', 'cast'],
  shoot: ['arc_shot', 'shoot', 'fire'],
  jump: ['jump'],
  wait: ['wait', 'ual_idle_loop', 'standing_relax'],
  laugh: ['laugh_01', 'laugh_02', 'laugh'],
  clap: ['clap'],
  cheer: ['cheer', 'clap'],
  bow: ['bow'],
  sob: ['sob'],
  swagger: ['swagger'],
  die: ['ual_death01', 'death'],
  knock: ['ual_hit_knockback', 'ual_hit_chest'],
  flinch: ['ual_hit_chest'],
};
/** (1.5.14) Clips that go down, hold and come up: the part (as fractions of the clip) a loop stays in once down. */
const LOOP_RANGE = { ual_fixing_kneeling: [0.16, 0.84] };
function findClip(clips, what) {
  const names = Object.keys(clips);
  // (0.99.27) the chosen clips first (the library's walk before a model's own palms-forward 'walk'), then the name
  for (const w of WORDS[what] || []) {
    const hit = names.find((n) => n.toLowerCase().includes(w));
    if (hit) return clips[hit];
  }
  const exact = names.find((n) => n.toLowerCase() === String(what).toLowerCase());
  if (exact) return clips[exact];
  const part = names.find((n) => n.toLowerCase().includes(String(what).toLowerCase()));
  return part ? clips[part] : null;
}
const MOVING = new Set(['walk', 'run', 'stride']); // clips that are for moving, never for standing still in

const UP = new THREE.Vector3(0, 1, 0);
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const _q = new THREE.Quaternion(), _pq = new THREE.Quaternion(), _wq = new THREE.Quaternion(), _v = new THREE.Vector3();
const _p = new THREE.Vector3(), _s = new THREE.Vector3(), _d = new THREE.Vector3(), _z = new THREE.Vector3(0, 0, 1), _one = new THREE.Vector3(1, 1, 1), _gq = new THREE.Quaternion(), _id = new THREE.Quaternion(), _m = new THREE.Matrix4(), _m2 = new THREE.Matrix4();
const _zAxis = new THREE.Vector3(0, 0, 1); // (1.5.1) a held blade runs along its +Z
/** The neck and head of a rig, to turn toward someone (after the clip has posed them, each frame). */
export function makeLook(root) {
  const head = root && root.getObjectByName('Head');
  return head ? { head, neck: root.getObjectByName('NeckTwist01'), yaw: 0, rest: [] } : null;
}
/** Put back what the last look turned (a clip that does not move these bones would keep it). */
export function lookRest(look) {
  if (!look) return;
  for (const [b, q] of look.rest) b.quaternion.copy(q);
  look.rest.length = 0;
}
/** Turn the head (60%) and neck (40%) toward (tx, tz), from a body at (x, z) facing `facing`; not past ~65 degrees. */
export function lookAt(look, x, z, facing, target, dt) {
  if (!look) return;
  let want = 0;
  if (target) {
    const d = wrap(Math.atan2(target.z - z, target.x - x) - facing);
    want = Math.abs(d) > 2.3 ? 0 : Math.max(-1.15, Math.min(1.15, d)); // behind them: they turn the body instead
  }
  look.yaw += (want - look.yaw) * Math.min(1, dt * 5);
  if (Math.abs(look.yaw) < 0.002) return;
  for (const [bone, share] of [[look.neck, 0.4], [look.head, 0.6]]) {
    if (!bone) continue;
    look.rest.push([bone, bone.quaternion.clone()]);
    bone.updateWorldMatrix(true, false);
    bone.getWorldQuaternion(_wq);
    bone.parent.getWorldQuaternion(_pq);
    _q.setFromAxisAngle(UP, -look.yaw * share); // facing grows toward +z, which is a turn the other way about +y
    _wq.premultiply(_q);
    bone.quaternion.copy(_pq.invert().multiply(_wq));
    bone.updateMatrixWorld(true);
  }
}
/** Nobody stands inside anybody: people closer than `gap` are eased apart (the hero, `fixed`, is not moved). */
export function separate(people, fixed, gap = 0.95, land = null) {
  for (let i = 0; i < people.length; i++) {
    const a = people[i];
    if (a.dead) continue; // (0.99.26) where she fell
    for (let j = i + 1; j < people.length; j++) {
      const b = people[j];
      if (b.dead) continue;
      const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz);
      if (d >= gap) continue;
      const push = (gap - d) / 2, nx = d > 1e-4 ? dx / d : 1, nz = d > 1e-4 ? dz / d : 0;
      a.x -= nx * push; a.z -= nz * push;
      b.x += nx * push; b.z += nz * push;
    }
    if (fixed) {
      const dx = a.x - fixed.x, dz = a.z - fixed.z, d = Math.hypot(dx, dz);
      if (d < gap) { const nx = d > 1e-4 ? dx / d : 1, nz = d > 1e-4 ? dz / d : 0; a.x = fixed.x + nx * gap; a.z = fixed.z + nz * gap; }
    }
    if (land && !a.spec.beast) land.pushOut(a, 0.4);
    a.sync();
  }
}

export class Actor {
  /** (1.5.1) weapons given in the story, by who: { sorrel: { cls: 'mage', size, staff: true } } (set by the page) */
  static gifts = {};
  /** (1.5.2) where the camera is (the page sets it): bodies far from it cast no shadow */
  static eye = null;
  /** beastMesh(type) -> a mesh for a beast (the land's own creature shapes). */
  constructor(scene, who, { beastMesh } = {}) {
    this.scene = scene;
    this.who = who;
    this.spec = CAST[who] || CAST[String(who).replace(/\d+$/, '')] || { model: who, height: 1.75 }; // (wolf1, wolf2...: wolves)
    if (Actor.gifts[who]) this.spec = { ...this.spec, weapon: Actor.gifts[who] }; // (1.5.1) given later in the story
    this.group = new THREE.Group();
    this.body = new THREE.Group();
    this.group.add(this.body);
    scene.add(this.group);
    this.x = 0; this.z = 0; this.facing = 0;
    this.want = null; // a facing to turn to (smoothly), or null
    this.lookTarget = null; // { x, z }: who they look at (head and neck)
    this.path = null; // walking: { x, z, speed, resolve }
    this.mixer = null;
    this.current = null;
    this.once = null; // a clip playing once: { action, resolve, hold }
    this.alive = true;
    if (this.spec.beast) {
      this.body.add(beastMesh(this.spec.beast));
      this.ready = Promise.resolve();
      return;
    }
    const stand = new THREE.Mesh(new THREE.CapsuleGeometry(0.3, this.spec.height - 0.6, 4, 8).translate(0, this.spec.height / 2, 0), new THREE.MeshLambertMaterial({ color: this.spec.colour || 0xcccccc }));
    stand.castShadow = true;
    // (1.5.1) the stand-in is never seen while the model is on its way (a pill in a scene, a blink later a person);
    // only if it cannot load, or takes long
    stand.visible = false;
    this.body.add(stand);
    const slow = setTimeout(() => { if (!this.root) stand.visible = true; }, 4000);
    this.ready = loadRigged(this.spec.model).then((tpl) => {
      clearTimeout(slow);
      if (!tpl) stand.visible = true;
      if (!tpl || !this.alive) return;
      const root = SkeletonUtils.clone(tpl.scene);
      const tint = this.spec.tint;
      root.traverse((o) => {
        if (!o.isMesh) return;
        o.castShadow = true;
        o.material = o.material.clone();
        if (tint && o.material.color) o.material.color.multiplyScalar(tint.mul).lerp(new THREE.Color(tint.toward), tint.by); // (0.99.26) Vesper, darkened
      });
      const holder = new THREE.Group();
      holder.rotation.y = -Math.PI / 2;
      holder.scale.setScalar(tpl.scale * this.spec.height);
      holder.add(root);
      this.body.remove(stand);
      this.body.add(holder);
      this.holder = holder;
      this.root = root;
      this.clips = tpl.clips;
      this.mixer = new THREE.AnimationMixer(root);
      this.look = makeLook(root);
      // (0.99.22) the feet: where they rest in the model's own pose, so a clip that sinks them can be lifted back
      this.feet = ['L_Foot', 'R_Foot', 'L_ToeBase', 'R_ToeBase'].map((n) => root.getObjectByName(n)).filter(Boolean);
      this.limbs = limbsOf(root); // (1.5.1) hands kept out of the body, the blade out of the legs
      if (this.spec.bow) this.takeBow(root);
      this.group.updateMatrixWorld(true);
      // (1.5.1) measured from where the body stands (not from sea level: on the hills, the ground it loaded on was
      // not the ground it walked on, and everyone floated higher the further downhill they went)
      this.footRest = this.feet.length ? Math.min(...this.feet.map((f) => f.getWorldPosition(_v).y)) - this.group.position.y : null;
      this.lift = 0;
      this.loop(this.looping || 'idle', 0); // (0.99.27) whatever they were asked to do before the model arrived
      this.settle(0, 0);
      if (this.spec.weapon) this.arm(this.spec.weapon);
    });
  }

  /** (1.5.1) Take up a weapon (now, or as soon as the body has loaded): a sword at the hip, a staff in the hand. */
  arm(weapon) {
    this.spec = { ...this.spec, weapon };
    if (!this.root) return;
    if (this.blade) { this.holder.remove(this.blade.w); this.blade = null; }
    const root = this.root, holder = this.holder;
    loadWeapon(weapon.cls, 1).then((w) => {
      const hand = root.getObjectByName('R_Hand');
      if (!w || !hand || !this.alive) return;
      w.scale.setScalar(weapon.size / holder.scale.x);
      holder.add(w);
      this.blade = { w, hand, grip: new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 4), upper: root.getObjectByName('R_Upperarm'), fore: root.getObjectByName('R_Forearm'), pelvis: root.getObjectByName('Pelvis') || root.getObjectByName('Hip') };
      if (weapon.staff) { this.armed = true; this.swordT = 1; }
    });
  }

  /**
   * (0.99.25) The sword: at his left hip until he needs it. draw(): his right hand reaches across to the hilt and
   * brings it out; sheathe(): back it goes. Instantly when `now` (a scene starting with it drawn).
   */
  draw(now = false) {
    if (this.armed && !this.sheathing) return;
    this.armed = true;
    this.sheathing = false;
    this.swordT = now ? 1 : 0;
    if (this.asked === 'arms') this.loop('arms', 0.2); // arms unfold to draw
  }

  sheathe(now = false) {
    if (!this.armed) return;
    this.armed = false;
    this.sheathing = true;
    this.swordT = now ? 1 : 0;
  }

  place(x, z, facing = this.facing) {
    this.x = x; this.z = z; this.facing = facing;
    this.sync();
    return this;
  }

  /** Turn to face (x, z): at once (now) or over a moment, as a person turns. */
  face(x, z, now = true) {
    const f = Math.atan2(z - this.z, x - this.x);
    if (now) { this.facing = f; this.want = null; this.sync(); } else this.want = f;
    return this;
  }

  sync() {
    this.group.position.set(this.x, heightAt(this.x, this.z), this.z); // (1.5) on the hill where they stand
    this.group.rotation.y = Math.PI / 2 - this.facing;
  }

  action(what) {
    if (!this.mixer) return null;
    const c = findClip(this.clips, what);
    return c ? this.mixer.clipAction(c) : null;
  }

  /** (1.5.16) Held still at one moment of a clip (0 to 1 through it): a whirl turns a slash, frozen with the arm
   *  swept out, about him (there is no spin of his own). Lasts until they are asked for something else. */
  freeze(what, at, fade = 0.12) {
    const a = this.action(what);
    if (!a) return false;
    if (this.once) { const o = this.once; this.once = null; o.resolve(); }
    a.reset().play();
    a.time = a.getClip().duration * at;
    a.timeScale = 0;
    if (this.current && this.current !== a) a.crossFadeFrom(this.current, fade, false);
    this.current = a;
    this.held = true;
    return true;
  }

  fadeTo(a, fade = 0.25) {
    if (!a || a === this.current) return;
    a.reset().play();
    if (this.current) a.crossFadeFrom(this.current, fade, false);
    this.current = a;
  }

  /** A looping clip (idle, walk, talk, kneel...). */
  loop(what, fade = 0.25) {
    this.asked = what;
    // (0.99.28) a swordsman does not fold his arms: he stands easy, his hand resting on the hilt at his hip (placeBlade)
    if (what === 'arms' && this.spec.weapon) what = 'idle';
    this.looping = what;
    this.fade = fade;
    this.held = false; // a held pose (a kneel, a fall) lasts until they are asked for something else
    // the clip itself is chosen each frame (settle), from this and how fast they are really moving
  }

  /**
   * (0.99.27) Each frame: the clip that fits what they are really doing. Moving (however they were moved: a walk,
   * a scene, the hero's company), a walk or a run, its steps sped up or slowed to the ground covered; standing, the
   * clip they were asked for (never a walk on the spot). A clip once (a cut, a wave) is left to finish.
   */
  settle(dt, v) {
    if (!this.mixer || this.once || this.held) return;
    const rest = this.looping && !MOVING.has(this.looping) ? this.looping : 'idle';
    const base = v > 3.3 ? 'run' : v > 0.35 ? (this.looping === 'stride' ? 'stride' : 'walk') : rest;
    const a = this.action(base) || (MOVING.has(base) && this.action('walk')) || this.action('idle') || this.action('walk');
    if (!a) return;
    if (a !== this.current) {
      a.setLoop(THREE.LoopRepeat, Infinity);
      this.fadeTo(a, this.fade ?? 0.25);
    }
    const still = !MOVING.has(base) && !this.action(base) && !this.action('idle'); // (an animal with only a walk: breathing)
    a.timeScale = still ? 0.12 : this.spec.animal && MOVING.has(base) ? Math.max(0.6, Math.min(2.2, v / 3.5)) : base === 'run' ? Math.max(0.7, Math.min(1.5, v / 4.6)) : base === 'walk' || base === 'stride' ? Math.max(0.6, Math.min(1.6, v / 1.6)) : 1;
    // (1.5.14) a clip that goes down, stays and comes up again (kneeling): once down, it rocks back and forth in its
    // low part and never stands up on its own (Ilse stood up halfway through healing the boy, every five seconds)
    const R = a === this.current && LOOP_RANGE[a.getClip().name.toLowerCase()];
    if (R) {
      const d = a.getClip().duration;
      if (a.time >= R[1] * d) this.pong = -1;
      else if (a.time <= R[0] * d && this.pong === -1) this.pong = 1;
      a.timeScale *= this.pong || 1;
    } else this.pong = 1;
  }

  /** A clip once (a slash, a wave): resolves when it ends. hold: stay on its last pose. */
  play(what, { hold = false, speed = 1, fade = 0.15 } = {}) {
    if (what === 'slash' && this.spec.weapon && !this.armed) this.draw(true); // no cutting with a sheathed sword
    const a = this.action(what);
    if (!a) return new Promise((r) => setTimeout(r, 400));
    this.held = false;
    a.setLoop(THREE.LoopOnce, 1);
    a.clampWhenFinished = true;
    a.timeScale = speed;
    // (0.99.26) cross-fade from whatever was playing (it used to be left running underneath at full weight: every
    // wave, cut and fall came out half-blended with the idle)
    if (a === this.current) a.reset().play();
    else {
      const prev = this.current;
      a.reset().play();
      if (prev) a.crossFadeFrom(prev, fade, false);
      this.current = a;
    }
    return new Promise((resolve) => { this.once = { action: a, resolve, hold, left: a.getClip().duration / speed }; });
  }

  /** (0.99.25) Walk a route, point after point (round buildings rather than through them). */
  async walkPath(points, opts = {}) {
    for (const p of points) {
      if (!this.alive) return;
      await this.walkTo(p.x, p.z, opts);
    }
  }

  /** Walk (or run) to a spot; resolves on arrival. */
  walkTo(x, z, { run = false, speed } = {}) {
    // (1.5.14) a clip playing once (a cheer, a laugh) ends as they set off: until it did, they slid along in it, no
    // steps (Dace and Wren in the Guild hall)
    if (this.once) { const o = this.once; this.once = null; this.fade = 0.2; o.resolve(); }
    this.held = false;
    return new Promise((resolve) => {
      this.path = { x, z, speed: speed || (run ? 5.2 : 1.9), resolve, best: Infinity, still: 0 };
      this.loop(run ? 'run' : 'walk', 0.2);
    });
  }

  update(dt) {
    if (this.path) {
      const p = this.path, dx = p.x - this.x, dz = p.z - this.z, d = Math.hypot(dx, dz);
      // arrived, or as near as they can get (someone is standing there): not stuck walking on the spot
      if (d < p.best - 0.02) { p.best = d; p.still = 0; } else p.still += dt;
      // (0.99.27) or no nearer for most of a second, wherever they are (a wall, a house): they stop, not run on the spot
      if (d < 0.08 || (p.still > 0.5 && d < 1.5) || p.still > 0.9) {
        this.path = null;
        this.loop('idle', 0.3);
        p.resolve();
      } else {
        const step = Math.min(d, p.speed * dt);
        this.x += (dx / d) * step;
        this.z += (dz / d) * step;
        if (Actor.land && !this.spec.beast) Actor.land.pushOut(this, 0.35); // (0.99.25) never through a house
        this.facing = Math.atan2(dz, dx);
        if (this.spec.beast) this.body.position.y = Math.abs(Math.sin(performance.now() / 70)) * 0.08;
        this.sync();
      }
    }
    if (this.once) {
      this.once.left -= dt;
      if (this.once.left <= 0) {
        const o = this.once;
        this.once = null;
        if (o.hold) this.held = true; else this.fade = 0.25;
        o.resolve();
      }
    }
    if (!this.path && this.want !== null) {
      // turning on the spot, about a half turn a second
      const d = wrap(this.want - this.facing);
      const step = Math.sign(d) * Math.min(Math.abs(d), 5 * dt);
      this.facing += step;
      if (Math.abs(d) < 0.01) { this.facing = this.want; this.want = null; }
      this.sync();
    }
    // how fast they really went this frame (a jump in place, a scene setting them down, is not a run)
    if (this.lastX !== undefined && dt > 0) {
      const v = Math.hypot(this.x - this.lastX, this.z - this.lastZ) / dt;
      this.vel = v > 14 ? 0 : (this.vel || 0) + (v - (this.vel || 0)) * Math.min(1, dt * 10);
    }
    this.lastX = this.x; this.lastZ = this.z;
    this.settle(dt, this.vel || 0);
    lookRest(this.look);
    // (1.5.2) a shadow only near the one watching (a body costs over again in the shadows)
    if (Actor.eye && this.root) {
      const ex = this.x - Actor.eye.x, ez = this.z - Actor.eye.z, near = ex * ex + ez * ez < 22 * 22;
      if (this.shadowOn !== near) { this.shadowOn = near; this.group.traverse((o) => { if (o.isMesh) o.castShadow = near; }); }
    }
    if (this.mixer) this.mixer.update(dt);
    if (this.look) { this.group.updateMatrixWorld(true); lookAt(this.look, this.x, this.z, this.facing, this.lookTarget, dt); }
    if (this.footRest !== null && this.feet && this.feet.length) {
      // never through the ground: if the lowest foot has sunk below where it rests, the body comes up by as much
      this.holder.position.y = 0;
      this.holder.updateMatrixWorld(true);
      const low = Math.min(...this.feet.map((f) => f.getWorldPosition(_v).y)) - this.group.position.y;
      const want = Math.max(0, this.footRest - low);
      this.lift += (want - this.lift) * Math.min(1, dt * 12);
      this.holder.position.y = this.lift;
    }
    // (1.5.1) a hand inside the chest is reached out (not the sword arm while it draws or rests on the hilt)
    if (this.limbs && !this.spec.beast) keepHandsOut(this.limbs, dt, this.blade && (this.swordT < 1 || this.restW > 0.001) ? 'R' : null);
    if (this.blade) this.placeBlade(dt);
    if (this.bow) this.placeBow(dt);
    if (this.blade && this.limbs && this.armed && this.swordT >= 1 && !this.spec.weapon.staff) keepBladeOut(this.limbs, this.blade.w, this.spec.weapon.size * 0.95, _zAxis, dt);
  }

  /** (1.5.16) An archer's bow, made here: in metres, +X toward the target, +Y up the bow. Held in the left fist,
   *  leaning forward as she carries it; upright down the bow arm while she shoots. */
  takeBow(root) {
    const hand = root.getObjectByName('L_Hand'), shoulder = root.getObjectByName('L_Upperarm');
    if (!hand || !shoulder) return;
    const g = new THREE.Group(), L = 0.6;
    const pts = [[-0.17, L], [-0.07, L * 0.78], [-0.012, L * 0.42], [0, 0], [-0.012, -L * 0.42], [-0.07, -L * 0.78], [-0.17, -L]].map(([x, y]) => new THREE.Vector3(x, y, 0));
    const wood = new THREE.MeshStandardMaterial({ color: 0x6b4a2a, roughness: 0.75 });
    const leather = new THREE.MeshStandardMaterial({ color: 0x3a2618, roughness: 0.85 });
    const cord = new THREE.MeshStandardMaterial({ color: 0xe8e0cc, roughness: 0.6 });
    g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 28, 0.018, 6), wood));
    g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.17, 8), leather));
    const a = pts[0], b = pts[6], len = a.distanceTo(b);
    const str = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, len, 4), cord);
    str.position.set(a.x, 0, 0);
    g.add(str);
    g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
    g.matrixAutoUpdate = false;
    this.group.add(g);
    const palm = fistOf(RIGGED[this.spec.model].url, 'L_Hand');
    this.bow = { g, hand, shoulder, palm, w: 0 };
  }

  placeBow(dt) {
    const B = this.bow;
    const name = this.current && this.current.getClip().name;
    const aim = name && /arc_shot|shoot|fire/i.test(name) ? 1 : 0;
    B.w += (aim - B.w) * Math.min(1, dt * 12);
    this.group.updateMatrixWorld(true);
    const inv = _m2.copy(this.group.matrixWorld).invert();
    const hp = B.palm ? _p.copy(B.palm).applyMatrix4(B.hand.matrixWorld) : B.hand.getWorldPosition(_p);
    hp.applyMatrix4(inv); // the grip, in the body's own space (+Z ahead of them, +Y up)
    const sp = B.shoulder.getWorldPosition(_s).applyMatrix4(inv);
    // aimed: down the bow arm, upright; carried: ahead of her, leaning forward
    const X = _d.subVectors(hp, sp); X.y *= 0.3; if (X.lengthSq() < 1e-6) X.set(0, 0, 1); X.normalize();
    const C = _v.set(0, 0, 1);
    X.lerpVectors(C, X, B.w).normalize();
    const Y = new THREE.Vector3(0, 1, 0).addScaledVector(X, -X.y).normalize(), Z = new THREE.Vector3().crossVectors(X, Y);
    _q.setFromRotationMatrix(_m.makeBasis(X, Y, Z));
    _pq.setFromAxisAngle(_zAxis, -0.5 * (1 - B.w)); // (the lean, in the bow's own frame)
    _q.multiply(_pq);
    B.g.matrix.compose(hp, _q, _one);
    B.g.matrixWorldNeedsUpdate = true;
  }

  /** (1.5.1) How high their head is above their feet now (lying down, low): or null before the body loads. */
  headUp() {
    if (!this.root) return null;
    const h = this.headBone || (this.headBone = this.root.getObjectByName('Head') || null);
    if (!h) return null;
    this.group.updateMatrixWorld(true);
    return h.getWorldPosition(_v).y - this.group.position.y;
  }

  /** (1.5.1) What is still wrong with this body now (hands in the chest, a blade through it): for the story bot. */
  clipping() {
    if (!this.limbs) return [];
    return limbCheck(this.limbs, this.blade && this.armed && this.swordT >= 1 ? { w: this.blade.w, len: this.spec.weapon.size * 0.95, axis: _zAxis } : null);
  }

  /** Where the sword hangs (world space): his left hip, hilt forward and up, blade down and back. */
  hipPose(pos, quat) {
    const B = this.blade;
    this.group.updateMatrixWorld(true);
    B.pelvis.getWorldPosition(pos);
    this.group.worldToLocal(pos);
    // the group's own frame: +Z forward, +X to his left
    pos.x += 0.24; pos.z += 0.06; pos.y -= 0.02;
    this.group.localToWorld(pos);
    const dir = _d.set(0.12, -0.78, -0.62).normalize(); // down and back
    quat.setFromUnitVectors(_z, dir).premultiply(this.group.getWorldQuaternion(_gq));
  }

  /** Where the hand holds the hilt (world space). */
  handPose(pos, quat) {
    const B = this.blade;
    B.hand.updateWorldMatrix(true, false);
    // (1.5.1) the grip in the middle of his fist (it was at the wrist: the blade ran out through his knuckles)
    if (B.fist === undefined) B.fist = fistOf(RIGGED[this.spec.model].url, 'R_Hand');
    if (B.fist) pos.copy(B.fist).applyMatrix4(B.hand.matrixWorld);
    else B.hand.getWorldPosition(pos);
    B.hand.getWorldQuaternion(quat).multiply(B.grip);
  }

  /** Put the right arm's hand at `target` (world), weight w (two bones: upper arm and forearm). */
  reach(target, w) {
    const B = this.blade;
    if (!B.upper || !B.fore || w <= 0.001) return;
    this.holder.updateMatrixWorld(true);
    // (1.5.1) the hand travels a path (where it was, toward the hilt), kept round the body, not through it: the
    // arm's turn blended by weight took it straight through his belly on the way to his left hip
    if (this.limbs && w < 0.999) {
      const from = B.hand.getWorldPosition(new THREE.Vector3());
      target = outside(this.limbs, from.lerp(target, w), 1.45);
      w = 1;
    }
    const S = B.upper.getWorldPosition(new THREE.Vector3()), E = B.fore.getWorldPosition(new THREE.Vector3()), W = B.hand.getWorldPosition(new THREE.Vector3());
    const a = S.distanceTo(E), b = E.distanceTo(W);
    const toT = target.clone().sub(S);
    const d = Math.min(a + b - 0.001, Math.max(Math.abs(a - b) + 0.001, toT.length()));
    toT.normalize();
    // keep the elbow bending the way it already bends
    const pole = E.clone().sub(S).projectOnPlane(toT);
    if (pole.lengthSq() < 1e-8) pole.set(0, -1, 0).projectOnPlane(toT);
    pole.normalize();
    const cosA = (a * a + d * d - b * b) / (2 * a * d), sinA = Math.sqrt(Math.max(0, 1 - cosA * cosA));
    const E2 = S.clone().addScaledVector(toT, a * cosA).addScaledVector(pole, a * sinA);
    const turn = (bone, from, to) => {
      const q = new THREE.Quaternion().setFromUnitVectors(from.normalize(), to.normalize());
      q.slerp(_id, 1 - w);
      const wq = bone.getWorldQuaternion(new THREE.Quaternion()).premultiply(q);
      const pq = bone.parent.getWorldQuaternion(new THREE.Quaternion()).invert();
      bone.quaternion.copy(pq.multiply(wq));
      bone.updateMatrixWorld(true);
    };
    turn(B.upper, E.clone().sub(S), E2.clone().sub(S));
    const E3 = B.fore.getWorldPosition(new THREE.Vector3()), W3 = B.hand.getWorldPosition(new THREE.Vector3());
    turn(B.fore, W3.sub(E3), target.clone().sub(E3));
  }

  /** Each frame: the sword in his hand, at his hip, or on its way between (a reach, then the blade moves with the hand). */
  placeBlade(dt) {
    const B = this.blade;
    if (this.spec.weapon && this.spec.weapon.staff) {
      this.holder.updateMatrixWorld(true);
      this.handPose(_p, _q);
      const fwd = _d.set(Math.cos(this.facing), 0, Math.sin(this.facing));
      _q.setFromUnitVectors(_z, fwd.multiplyScalar(0.18).add(_v.set(0, 1, 0)).normalize());
      const m = _m.copy(this.holder.matrixWorld).invert().multiply(_m2.compose(_p, _q, _one));
      m.decompose(_p, _q, _s);
      B.w.position.copy(_p);
      B.w.quaternion.copy(_q);
      return;
    }
    if (this.armed === undefined) this.armed = !!this.spec.drawn;
    let inHand = this.armed;
    if (this.swordT < 1) {
      this.swordT = Math.min(1, this.swordT + dt / (this.swordDur || 0.6));
      const t = this.swordT;
      // the hand goes to the hip (t to 0.4), the blade changes hands there, the hand comes back (to 1)
      const w = t < 0.4 ? t / 0.4 : 1 - (t - 0.4) / 0.6;
      const ease = w * w * (3 - 2 * w);
      this.hipPose(_p, _q);
      this.reach(_p, ease);
      inHand = this.armed ? t >= 0.4 : t < 0.4;
      if (t >= 1) { this.sheathing = false; if (!this.armed && this.asked === 'arms') this.loop('arms', 0.35); } // put away: arms folded again
    }
    // (0.99.28) at ease (asked to fold his arms), sword sheathed: his right hand comes to rest on the hilt
    const rest = !inHand && this.swordT >= 1 && this.asked === 'arms' && !this.once && !this.held;
    this.restW = Math.max(0, Math.min(1, (this.restW || 0) + (rest ? dt : -dt) * 2.5));
    if (this.restW > 0.001) {
      this.hipPose(_p, _q);
      _p.add(_d.set(0, 0.04, 0));
      const e = this.restW * this.restW * (3 - 2 * this.restW);
      this.reach(_p, e * 0.92);
    }
    this.holder.updateMatrixWorld(true);
    if (inHand) this.handPose(_p, _q);
    else this.hipPose(_p, _q);
    // into the holder's space (it is scaled and turned)
    const m = _m.copy(this.holder.matrixWorld).invert().multiply(_m2.compose(_p, _q, _one));
    m.decompose(_p, _q, _s);
    B.w.position.copy(_p);
    B.w.quaternion.copy(_q);
  }

  remove() {
    this.alive = false;
    this.scene.remove(this.group);
    // (1.5) its skeleton is its own copy (the shapes and colours are shared): its bones' texture goes with it
    this.group.traverse((o) => { if (o.isSkinnedMesh && o.skeleton) o.skeleton.dispose(); });
  }
}
