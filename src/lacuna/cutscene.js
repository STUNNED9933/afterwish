// Lacuna (Chapter 2): the cutscene player. A scene is a script (an async function) given `api`: cards, lines of
// dialogue, camera moves, actors, prompts the player answers (tap a key, press one in time), effects. Played in
// the land itself, with letterbox bars. Skipping fast-forwards: every step finishes at once (actors arrive where
// they were going, lines and prompts pass), so the scene ends in the same state either way.
import * as THREE from 'three';
import { heightAt, topAt } from './land.js';
import { Actor, CAST, separate, makeLook, lookAt, lookRest } from './actor.js';

const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);

export class Cutscene {
  /** ctx: { view, fx, beastMesh, $ (getElementById), hero: { group, anim }, me (the sim's player) } */
  constructor(ctx) {
    this.ctx = ctx;
    this.active = false;
    this.skipping = false;
    this.waits = []; // { left, resolve }
    this.cam = null; // { from: {at, look}, to: {at, look}, t, dur, resolve }
    this.camNow = { at: new THREE.Vector3(), look: new THREE.Vector3() };
    this.actors = new Map();
    this.leaving = new Set(); // (1.5.15) those running out of the frame after being sent off (updated until gone)
    this.line = null; // { text, shown, resolve }
    this.prompt = null; // { key, need, got, resolve }
    this.shakeT = 0;
    this.shakeAmt = 0;
    this.blur = { now: 0, to: 0, speed: 0 };
    this.talk = null; // { who, to }: who is speaking, to whom (they face them; the rest look at the speaker)
    this.talkCam = false; // frame each speaker over their listener's shoulder
    this.heroBusy = false; // the hero is in the middle of something (rolling, falling): do not turn them
    this.heroWatch = null; // someone the hero keeps facing while no one speaks (the wolves)
    this.heroLook = null;
  }

  /** Where someone in the scene stands: an actor's id, 'hero', or a point { x, z }. */
  where(t) {
    if (!t || t === 'hero') return { x: this.ctx.me.x, z: this.ctx.me.z };
    if (typeof t === 'string') { const a = this.actors.get(t); return a ? { x: a.x, z: a.z } : null; }
    return t;
  }

  /** Before the hero's clip poses them each frame: put back the turn of their head from the last frame. */
  beforePose() {
    lookRest(this.heroLook);
  }

  /** (1.5.15) Whether (x, z) is in the shot now (and the screen not faded out, nor the scene being skipped). */
  seen(x, z) {
    if (this.skipping) return false;
    const f = this.$ && this.$('fade');
    if (f && Number(f.style.opacity || 0) > 0.5) return false;
    const cam = this.ctx.view && this.ctx.view.camera;
    if (!cam) return false;
    const v = new THREE.Vector3(x, heightAt(x, z) + 1, z).project(cam);
    return v.z < 1 && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.1;
  }

  /** (1.5.15) A spot just out of the frame, to the nearer side of (x, z), on open ground. */
  offFrame(x, z) {
    const cam = this.ctx.view.camera, d = new THREE.Vector3();
    cam.getWorldDirection(d);
    const rx = -d.z, rz = d.x, rl = Math.hypot(rx, rz) || 1; // (the camera's right, on the ground)
    const toX = x - cam.position.x, toZ = z - cam.position.z, dist = Math.max(2, toX * d.x + toZ * d.z);
    const half = dist * Math.tan((cam.fov * Math.PI) / 360) * (cam.aspect || 1.6);
    const side = (toX * rx + toZ * rz) / rl >= 0 ? 1 : -1;
    for (const extra of [2.5, 4.5, 7]) {
      const ox = x + (rx / rl) * side * (half + extra), oz = z + (rz / rl) * side * (half + extra);
      if (!this.solidAt(ox, oz, 1)) return { x: ox, z: oz };
    }
    return { x: x + (rx / rl) * side * (half + 3), z: z + (rz / rl) * side * (half + 3) };
  }

  /** A camera over the listener's shoulder, onto the speaker (so their face is seen). */
  frameTalk(who, to) {
    const S = this.where(who);
    let L = this.where(to || 'hero');
    if (!S || !L) return null;
    let dx = S.x - L.x, dz = S.z - L.z;
    let d = Math.hypot(dx, dz) || 1;
    dx /= d; dz /= d;
    // (1.5.1) far apart (calling across a field): framed from a few metres in front of the speaker, not over a
    // shoulder twenty metres off (a tiny figure behind the training posts)
    const far = d > 7;
    if (far) { L = { x: S.x - dx * 3.2, z: S.z - dz * 3.2 }; d = 3.2; }
    // (0.99.23) over a grown-up's shoulder at their height; over the small hero's, low, looking up at whoever speaks
    const small = (to || 'hero') === 'hero' && !far;
    // (1.5.4) at the speaker's own height: a child (Pell, 1.08 m) was a tuft of hair at the foot of the frame
    const tall = who === 'hero' ? 1.0 : (CAST[who] && CAST[who].height) || 1.75;
    const look = [S.x - dx * 0.2, who === 'hero' ? 0.85 : Math.min(small ? 1.5 : 1.42, tall * (small ? 0.86 : 0.8)), S.z - dz * 0.2];
    // (1.4.2) everyone else in the scene: the camera must not stand inside one of them (it stood in Rowan as
    // Thessaly spoke), nor have one between it and the speaker. Try the other shoulder, further back and wider,
    // and take the clearest; anyone still too close is hidden for the shot
    const others = [];
    for (const [id, a] of this.actors) if (id !== who && id !== to && a.group && a.group.visible !== false) others.push({ a, x: a.x, z: a.z });
    if (who !== 'hero' && to && to !== 'hero') others.push({ a: null, x: this.ctx.me.x, z: this.ctx.me.z });
    // (1.5.1) the training posts and any beast nearby stand in the way just the same (Thessaly behind a post)
    for (const b of this.ctx.beasts ? this.ctx.beasts() : []) if (Math.hypot(b.x - S.x, b.z - S.z) < 24) others.push({ a: null, x: b.x, z: b.z });
    // (1.5.14) and things in the scene that are no part of the land (the Telling Glass, indoors: the camera stood in
    // it, and its grains of sand filled the frame like snowballs)
    for (const o of this.ctx.props ? this.ctx.props() : []) others.push({ a: null, x: o.x, z: o.z });
    const base = Math.max(1.6, Math.min(3.2, d * 0.55));
    let best = null;
    for (const [side, back, wide] of [[0.85, base, 0], [-0.85, base, 0], [1.4, base * 0.8, 0.4], [-1.4, base * 0.8, 0.4], [0.85, base + 1, 0.3], [-0.85, base + 1, 0.3], [2.2, base * 0.5, 0.6], [-2.2, base * 0.5, 0.6]]) {
      const cx = L.x - dx * back - dz * side, cz = L.z - dz * back + dx * side;
      let clear = 9;
      for (const o of others) {
        clear = Math.min(clear, Math.hypot(o.x - cx, o.z - cz));
        // between the camera and the speaker
        const sx = S.x - cx, sz = S.z - cz, len2 = sx * sx + sz * sz || 1;
        const t = ((o.x - cx) * sx + (o.z - cz) * sz) / len2;
        if (t > 0.05 && t < 0.9) clear = Math.min(clear, Math.hypot(o.x - (cx + sx * t), o.z - (cz + sz * t)) + 0.15);
      }
      // the listener's own shoulder belongs in the shot, but must not cover the speaker (none, framed from afar)
      if (!far) {
        const sx = S.x - cx, sz = S.z - cz, len2 = sx * sx + sz * sz || 1;
        const t = ((L.x - cx) * sx + (L.z - cz) * sz) / len2;
        if (t > 0.05 && t < 0.95) clear = Math.min(clear, Math.hypot(L.x - (cx + sx * t), L.z - (cz + sz * t)) * 2.2);
      }
      // (1.5) never from inside a house, a rock or a tree (below its top: over a low rock is fine)
      const camY = (small ? 1.3 : 1.78) + wide * 0.5; // (1.5.1) over the boy's head (at 1.05 his hair filled the frame)
      if (this.solidAt(cx, cz, camY)) clear -= 20;
      if (this.wallBetween([cx, camY + heightAt(cx, cz), cz], who)) clear -= 10; // (1.5.1) a tree, a rock or a wall across the line
      const score = Math.min(clear, 1.4) - wide * 0.3; // past 1.4 m clear, the plainer shot wins
      if (!best || score > best.score + 1e-3) best = { score, at: [cx, camY, cz] };
    }
    // still someone at the lens: hide them for this line
    for (const o of others) if (o.a) o.a.group.visible = Math.hypot(o.x - best.at[0], o.z - best.at[2]) > 0.75;
    this.hidHere = others.filter((o) => o.a && !o.a.group.visible).map((o) => o.a);
    return { at: best.at, look };
  }

  /** (1.5.1) Whether `who`'s head is out of a shot from `at` looking at `look` (Vector3s), or at its very edge. */
  offShot(at, look, who) {
    const h = this.headOf(who);
    const cam = this.ctx.view && this.ctx.view.camera;
    if (!h || !cam) return false;
    const c = this._probe || (this._probe = new THREE.PerspectiveCamera());
    c.fov = cam.fov; c.aspect = cam.aspect; c.near = 0.1; c.far = 500;
    c.position.copy(at);
    c.lookAt(look);
    c.updateMatrixWorld(true);
    c.updateProjectionMatrix();
    const v = new THREE.Vector3(...h).project(c);
    return v.z > 1 || Math.abs(v.x) > 0.92 || v.y > 0.95 || v.y < -0.6; // (the bottom of the frame is the line's box)
  }

  /** (1.5.1) The head of whoever speaks, where the camera must see it. */
  headOf(who) {
    const at = this.where(who) || (who === 'hero' ? { x: this.ctx.me.x, z: this.ctx.me.z } : null);
    if (!at) return null;
    return [at.x, heightAt(at.x, at.z) + (who === 'hero' ? 1.0 : Math.min(1.55, ((CAST[who] && CAST[who].height) || 1.75) * 0.9)), at.z];
  }

  /** (1.5.1) Something solid of the land (tree, rock, wall) across the line from `cam` [x, y, z] to `who`'s head. */
  wallBetween(cam, who) {
    const h = this.headOf(who);
    if (!h) return false;
    for (const t of [0.2, 0.35, 0.5, 0.65, 0.8]) {
      const x = cam[0] + (h[0] - cam[0]) * t, y = cam[1] + (h[1] - cam[1]) * t, z = cam[2] + (h[2] - cam[2]) * t;
      if (this.solidAt(x, z, y - heightAt(x, z), 0.05)) return true;
    }
    return false;
  }

  /**
   * (1.5.1) Whatever stands between the camera at `cam` [x, y, z] and `who`'s head: a person (not the speaker or
   * `to`), a post or a beast, or the land itself. Null if they can be seen.
   */
  blockedSight(cam, who, to = null) {
    const h = this.headOf(who);
    if (!h) return null;
    const dx = h[0] - cam[0], dz = h[2] - cam[2], L2 = dx * dx + dz * dz || 1;
    const bodies = [];
    // (1.5.1) as tall as they are now: someone lying on the ground does not stand in the way of a shot over them
    for (const [id, a] of this.actors) if (id !== who && id !== to && a.group && a.group.visible !== false) { const up = a.headUp ? a.headUp() : null; bodies.push({ id, x: a.x, z: a.z, r: up !== null && up < 0.9 ? 0.6 : 0.32, tall: up !== null ? up + 0.2 : 1.8 }); }
    if (who !== 'hero' && to !== 'hero') bodies.push({ id: 'hero', x: this.ctx.me.x, z: this.ctx.me.z, r: 0.25, tall: 1.05 });
    for (const b of this.ctx.beasts ? this.ctx.beasts() : []) bodies.push({ id: b.type || 'beast', x: b.x, z: b.z, r: b.type === 'dummy' ? 0.5 : (b.r || 0.6), tall: b.type === 'dummy' ? 2.0 : 1.4 });
    for (const o of bodies) {
      const t = ((o.x - cam[0]) * dx + (o.z - cam[2]) * dz) / L2;
      if (t < 0.04 || t > 0.94) continue;
      const d = Math.hypot(cam[0] + dx * t - o.x, cam[2] + dz * t - o.z);
      const y = cam[1] + (h[1] - cam[1]) * t - heightAt(o.x, o.z);
      if (d < o.r + 0.1 && y < o.tall) return o.id;
    }
    return this.wallBetween(cam, who) ? 'wall' : null;
  }

  /** (1.5) Whether a camera at (x, z), `y` above the ground, would be inside something solid (with a little room). */
  solidAt(x, z, y, pad = 0.45) {
    const land = this.ctx.land;
    if (!land || !land.near) return false;
    const list = land.near(x, z, pad + 6, []);
    for (const ob of list) {
      if (ob.kind === 'water' || ob.kind === 'crystal') continue;
      const t = topAt(ob, x, z);
      const top = t !== undefined ? t : ob.top !== undefined ? (ob.base || 0) + ob.top : Infinity;
      if (y + heightAt(x, z) >= top + 0.3) continue; // above it
      if (ob.shape === 'box') {
        const c = Math.cos(ob.rot || 0), s = Math.sin(ob.rot || 0), dx = x - ob.x, dz = z - ob.z;
        const lx = dx * c + dz * s, lz = -dx * s + dz * c;
        if (Math.abs(lx) < ob.hw + pad && Math.abs(lz) < ob.hd + pad) return true;
      } else if (Math.hypot(x - ob.x, z - ob.z) < (ob.r || 0) + pad) return true;
    }
    return false;
  }

  get $() {
    return this.ctx.$;
  }

  /** Play a scene. Resolves when it ends (played or skipped). */
  async run(script) {
    this.active = true;
    this.skipping = false;
    this.$('cs').classList.remove('hidden');
    this.$('cs').classList.add('bars');
    this.camNow.at.copy(this.ctx.view.camera.position);
    this.ctx.view.camera.getWorldDirection(this.camNow.look).multiplyScalar(10).add(this.camNow.at);
    try {
      await script(this.api());
    } finally {
      this.active = false;
      this.line = this.prompt = this.cam = this.talk = null;
      this.talkCam = this.heroBusy = false;
      this.heroWatch = null;
      for (const h of this.hidHere || []) h.group.visible = true;
      this.hidHere = null;
      lookRest(this.heroLook);
      this.blur.to = this.blur.now = 0;
      this.ctx.view.renderer.domElement.style.filter = '';
      for (const id of ['cs-box', 'cs-card', 'cs-prompt']) this.$(id).classList.add('hidden');
      for (const a of this.leaving) a.remove(); // (1.5.15) any still running off when the scene ends: gone
      this.leaving.clear();
      this.$('cs').classList.add('hidden');
      this.$('fade').style.opacity = '0';
    }
  }

  skip() {
    if (!this.active) return;
    this.skipping = true;
    for (const w of this.waits.splice(0)) w.resolve();
    if (this.cam) { const c = this.cam; this.cam = null; this.camNow.at.copy(c.to.at); this.camNow.look.copy(c.to.look); c.resolve(); }
    for (const a of this.actors.values()) if (a.path) { a.place(a.path.x, a.path.z); const r = a.path.resolve; a.path = null; a.loop('idle', 0); r(); }
    for (const a of this.actors.values()) if (a.once) { const o = a.once; a.once = null; o.resolve(); }
    if (this.heroPath) { const hp = this.heroPath; this.heroPath = null; this.ctx.me.x = hp.tx; this.ctx.me.z = hp.tz; this.ctx.snapHero && this.ctx.snapHero(); hp.resolve(); }
    if (this.line) this.endLine();
    if (this.prompt) this.endPrompt();
  }

  /** A key or click, while a scene plays. Returns true if the scene used it. */
  key(code) {
    if (!this.active) return false;
    if (code === 'Escape') { this.skip(); return true; }
    if (this.prompt) {
      if (code === this.prompt.key || (this.prompt.key === 'Space' && code === 'Click')) {
        this.prompt.got++;
        this.prompt.onTap && this.prompt.onTap(this.prompt.got);
        this.drawPrompt();
        if (this.prompt.got >= this.prompt.need) this.endPrompt();
      }
      return true;
    }
    if (this.line && (code === 'Space' || code === 'Enter' || code === 'KeyE' || code === 'Click')) {
      if (this.line.shown < this.line.text.length) this.line.shown = this.line.text.length;
      else this.endLine();
      return true;
    }
    return true; // during a scene, the game's own keys do nothing
  }

  endLine() {
    const l = this.line;
    this.line = null;
    this.$('cs-box').classList.add('hidden');
    l.resolve();
  }

  endPrompt() {
    const p = this.prompt;
    this.prompt = null;
    this.$('cs-prompt').classList.add('hidden');
    p.resolve();
  }

  drawPrompt() {
    const p = this.prompt;
    this.$('cs-prompt').innerHTML = `<kbd>${p.label}</kbd><span>${p.text}</span>${p.need > 1 ? `<i>${'●'.repeat(p.got)}${'○'.repeat(Math.max(0, p.need - p.got))}</i>` : ''}`;
  }

  wait(sec) {
    if (this.skipping || sec <= 0) return Promise.resolve();
    return new Promise((resolve) => this.waits.push({ left: sec, resolve }));
  }

  api() {
    const cs = this;
    // (1.5) a scene's heights are above the ground there (the scripts were written for flat land; on a hill the camera
    // would have stood inside it)
    const v = (p) => (p instanceof THREE.Vector3 ? p.clone() : new THREE.Vector3(p[0], p[1] + heightAt(p[0], p[2]), p[2]));
    return {
      get skipping() {
        return cs.skipping;
      },
      wait: (s) => cs.wait(s),
      /** A full-screen card of text (black), each line in turn. */
      async card(lines, { hold = 3.2 } = {}) {
        if (cs.skipping) return;
        const el = cs.$('cs-card');
        el.classList.remove('hidden');
        for (const t of lines) {
          if (cs.skipping) break;
          el.innerHTML = `<p>${t}</p>`;
          el.firstChild.style.opacity = '0';
          requestAnimationFrame(() => el.firstChild && (el.firstChild.style.opacity = '1'));
          await cs.wait(hold + t.length / 60);
        }
        el.classList.add('hidden');
      },
      /** A line of dialogue (who: a name from CAST, '' for the hero's own thoughts). Waits for Space or a click. */
      say(who, text, { auto = 0, to, cam } = {}) {
        if (cs.skipping) return Promise.resolve();
        if (who) cs.talk = { who, to: to || 'hero' };
        for (const h of cs.hidHere || []) h.group.visible = true; // (1.4.2) whoever the last shot hid
        cs.hidHere = null;
        const framed = who && (cam !== undefined ? cam : cs.talkCam);
        // (1.5.1) a set shot with someone (or a post, or a tree) in front of the one speaking: over a shoulder instead
        const shotAt = cs.cam ? cs.cam.to.at : cs.camNow.at;
        // (and a set shot that leaves the one speaking out of the frame: the bot found Rowan speaking off screen)
        const shotLook = cs.cam ? cs.cam.to.look : cs.camNow.look;
        const blocked = who && !framed && (cs.blockedSight([shotAt.x, shotAt.y, shotAt.z], who, to || 'hero') || cs.offShot(shotAt, shotLook, who));
        if (framed || blocked) {
          const f = cs.frameTalk(who, to || 'hero');
          if (f) cs.api().camera(f.at, f.look, cs.camNow.at.distanceTo(new THREE.Vector3(...f.at)) > 0.3 ? 0.55 : 0);
        }
        const c = CAST[who];
        // (0.99.28) the hero speaks too, now and then: as Sprout (what the Hounds call him)
        const name = c ? c.name : who === 'hero' ? 'Sprout' : who || '';
        cs.$('cs-box').classList.remove('hidden');
        cs.$('cs-box').classList.toggle('thought', !who);
        cs.$('cs-name').textContent = name;
        cs.$('cs-name').style.display = name ? '' : 'none';
        return new Promise((resolve) => {
          cs.line = { text, shown: 0, resolve, auto };
        });
      },
      /** Wait for the player: tap `key` `times` times. */
      prompt(key, text, { times = 1, label, onTap } = {}) {
        if (cs.skipping) return Promise.resolve();
        return new Promise((resolve) => {
          cs.prompt = { key, text, need: times, got: 0, resolve, label: label || (key === 'Space' ? 'Space' : key.replace('Key', '').replace('ShiftLeft', 'Shift')), onTap };
          cs.drawPrompt();
          cs.$('cs-prompt').classList.remove('hidden');
        });
      },
      /** Move the camera to look at `look` from `at` over `dur` seconds (0: at once). */
      camera(at, look, dur = 0) {
        const to = { at: v(at), look: v(look) };
        if (cs.skipping || dur <= 0) {
          cs.camNow.at.copy(to.at);
          cs.camNow.look.copy(to.look);
          return Promise.resolve();
        }
        return new Promise((resolve) => {
          cs.cam = { from: { at: cs.camNow.at.clone(), look: cs.camNow.look.clone() }, to, t: 0, dur, resolve };
        });
      },
      fade(to, dur = 0.8) {
        // (1.5.1) fading in: whoever is in the scene is there in body first (a moment at most, the first time)
        const go = () => {
          cs.$('fade').style.transition = cs.skipping ? 'none' : `opacity ${dur}s`;
          cs.$('fade').style.opacity = String(to);
          return cs.wait(dur);
        };
        if (to < 1 && !cs.skipping) {
          const wait = [...cs.actors.values()].map((x) => x.ready).filter(Boolean);
          if (wait.length) return Promise.race([Promise.all(wait), new Promise((r) => setTimeout(r, 3000))]).then(go);
        }
        return go();
      },
      blur(px, dur = 0) {
        cs.blur.to = px;
        cs.blur.speed = dur > 0 ? Math.abs(px - cs.blur.now) / dur : 1e9;
      },
      shake(amt = 0.15, dur = 0.3) {
        if (cs.skipping) return;
        cs.shakeAmt = amt;
        cs.shakeT = dur;
      },
      bars(on) {
        cs.$('cs').classList.toggle('bars', on);
      },
      /** Frame each speaker over their listener's shoulder (a conversation), or not. */
      talkCam(on) {
        cs.talkCam = on;
      },
      /** No one is speaking (people stop turning to the last speaker). */
      quiet() {
        cs.talk = null;
      },
      busy(on) {
        cs.heroBusy = on;
      },
      /** The hero keeps turning toward someone (an actor's id), while nobody is speaking to them. */
      watch(who) {
        cs.heroWatch = who || null;
      },
      /** Someone in the scene (made once; the same one if asked again). */
      actor(who, x, z, facing = 0) {
        let a = cs.actors.get(who);
        const fresh = !a;
        if (!a) cs.actors.set(who, (a = new Actor(cs.ctx.view.scene, who, { beastMesh: cs.ctx.beastMesh })));
        if (x !== undefined) {
          // (1.5.15) nobody appears out of thin air: arriving in plain sight, one of the land's people comes in at a run
          // from just out of the frame, and one who walks between worlds (Vesper) comes in a puff of dark smoke
          const entry = fresh && cs.seen(x, z) ? cs.offFrame(x, z) : null;
          if (entry && CAST[who] && CAST[who].magic) cs.ctx.fx && cs.ctx.fx.puff(x, z, 0x2a2438);
          if (entry && !(CAST[who] && CAST[who].magic) && !(CAST[who] && CAST[who].animal)) {
            a.place(entry.x, entry.z, Math.atan2(z - entry.z, x - entry.x));
            a.walkTo(x, z, { run: true, speed: 6.5 }).then(() => a.face(x + Math.cos(facing), z + Math.sin(facing)));
          } else a.place(x, z, facing);
        }
        return a;
      },
      walk(who, x, z, opts = {}) {
        const a = cs.actors.get(who);
        if (cs.skipping) { a.place(x, z); a.face(x + (x - a.x || 1), z + (z - a.z)); return Promise.resolve(); }
        return a.walkTo(x, z, opts);
      },
      anim(who, what, opts) {
        const a = cs.actors.get(who);
        if (cs.skipping) return Promise.resolve();
        return a.play(what, opts);
      },
      loop(who, what) {
        cs.actors.get(who).loop(what);
      },
      remove(who) {
        const a = cs.actors.get(who);
        if (!a) return;
        cs.actors.delete(who);
        // (1.5.15) and nobody vanishes in plain sight: they run off out of the frame (or go in a puff, Vesper)
        if (cs.seen(a.x, a.z) && a.alive) {
          if (CAST[who] && CAST[who].magic) { cs.ctx.fx && cs.ctx.fx.puff(a.x, a.z, 0x2a2438); a.remove(); return; }
          const out = cs.offFrame(a.x, a.z);
          a.walkTo(out.x, out.z, { run: true, speed: 6.5 }).then(() => a.remove());
          cs.leaving.add(a);
          return;
        }
        a.remove();
      },
      /** The hero: where they stand, which way they face, a move ('lie', 'rise', 'hop', 'land'). */
      hero(x, z, facing, move) {
        const me = cs.ctx.me;
        if (x !== undefined) { me.x = x; me.z = z; cs.ctx.snapHero && cs.ctx.snapHero(); }
        if (facing !== undefined) me.facing = facing;
        if (move === 'rise') cs.ctx.hero.anim.lie = false; // (0.99.34) up, and no longer held down
        if (move) cs.ctx.hero.anim.move = move;
      },
      /** (0.99.20) The hero walks to (x, z) over `dur` seconds (a scene's own walk: no input, no sim). */
      heroWalk(x, z, dur = 2) {
        const me = cs.ctx.me;
        if (cs.skipping) { me.x = x; me.z = z; cs.ctx.snapHero && cs.ctx.snapHero(); return Promise.resolve(); }
        return new Promise((resolve) => {
          cs.heroPath = { fx: me.x, fz: me.z, tx: x, tz: z, t: 0, dur, resolve };
        });
      },
      /** (0.99.25) A sword drawn (the hand to the hip and out), or put away. */
      draw(who, now = false) {
        const a = cs.actors.get(who);
        if (a) a.draw(now || cs.skipping);
      },
      sheathe(who, now = false) {
        const a = cs.actors.get(who);
        if (a) a.sheathe(now || cs.skipping);
      },
      /** (0.99.22) The white fog at the edge of the hero's sight: 0 none, 1 almost all. */
      fog(level, dur = 1) {
        if (cs.ctx.fog) cs.ctx.fog(level, cs.skipping ? 0 : dur);
      },
      /** (0.99.22) A memory surfacing through the fog: a white flash with a few words, then gone. */
      async flash(text, hold = 2.8) {
        if (cs.skipping || !cs.ctx.flash) return;
        cs.ctx.flash(text, hold);
        await cs.wait(hold + 0.9);
      },
      fx: cs.ctx.fx,
      get ctx() {
        return cs.ctx;
      },
    };
  }

  /** Every frame, while a scene plays. Returns the camera's place for this frame. */
  update(dt) {
    for (let i = this.waits.length - 1; i >= 0; i--) {
      const w = this.waits[i];
      w.left -= dt;
      if (w.left <= 0) { this.waits.splice(i, 1); w.resolve(); }
    }
    // the hero's scripted walk
    const hp = this.heroPath;
    this.ctx.hero.anim.sceneWalk = !!hp;
    if (hp) {
      const me = this.ctx.me;
      hp.t += dt;
      const k = Math.min(1, hp.t / hp.dur);
      me.x = hp.fx + (hp.tx - hp.fx) * k;
      me.z = hp.fz + (hp.tz - hp.fz) * k;
      me.facing = Math.atan2(hp.tz - hp.fz, hp.tx - hp.fx);
      this.ctx.snapHero && this.ctx.snapHero();
      if (k >= 1) { this.heroPath = null; hp.resolve(); }
    }
    // who looks at whom: the speaker at their listener (and turns to them), the rest at the speaker
    const me = this.ctx.me;
    const S = this.talk && this.talk.who !== 'hero' ? this.actors.get(this.talk.who) : null;
    const T = this.talk ? this.where(this.talk.to) : null;
    for (const a of this.actors.values()) {
      if (a.spec.beast || a.spec.animal) continue;
      if (a.dead) { a.lookTarget = null; continue; } // (0.99.26) she does not look up again
      if (a === S && T) {
        a.lookTarget = T;
        if (!a.path && !a.once && !a.stay) {
          const want = Math.atan2(T.z - a.z, T.x - a.x), d = Math.atan2(Math.sin(want - a.facing), Math.cos(want - a.facing));
          if (Math.abs(d) > 0.3) a.want = want;
        }
      } else a.lookTarget = S ? { x: S.x, z: S.z } : a.stay ? null : { x: me.x, z: me.z };
    }
    // the hero turns to whoever is speaking to them (not mid-roll or mid-fall)
    const W = !S && this.heroWatch ? this.actors.get(this.heroWatch) : null;
    const F = S || W;
    if (F && !this.heroBusy) {
      const want = Math.atan2(F.z - me.z, F.x - me.x), d = Math.atan2(Math.sin(want - me.facing), Math.cos(want - me.facing));
      if (Math.abs(d) > 0.25) me.facing += Math.sign(d) * Math.min(Math.abs(d), 4 * dt);
    }
    for (const a of this.actors.values()) a.update(dt);
    for (const a of this.leaving) { if (a.alive) a.update(dt); else this.leaving.delete(a); } // (1.5.15) on their way out
    separate([...this.actors.values()], { x: me.x, z: me.z }, 0.95, this.ctx.land); // people and wolves alike: nobody inside anybody
    // the hero's own head, toward the speaker
    const rig = this.ctx.hero.rig;
    if (rig && (!this.heroLook || this.heroLook.of !== rig)) { this.heroLook = makeLook(rig.group); if (this.heroLook) this.heroLook.of = rig; }
    if (this.heroLook) { this.ctx.hero.group.updateMatrixWorld(true); lookAt(this.heroLook, me.x, me.z, me.facing, S ? { x: S.x, z: S.z } : null, dt); }
    if (this.cam) {
      const c = this.cam;
      c.t += dt;
      const k = ease(Math.min(1, c.t / c.dur));
      this.camNow.at.lerpVectors(c.from.at, c.to.at, k);
      this.camNow.look.lerpVectors(c.from.look, c.to.look, k);
      if (c.t >= c.dur) { this.cam = null; c.resolve(); }
    }
    if (this.line) {
      const l = this.line;
      if (l.shown < l.text.length) {
        l.shown = Math.min(l.text.length, l.shown + dt * 48);
        this.$('cs-text').textContent = l.text.slice(0, Math.floor(l.shown));
        this.$('cs-more').style.visibility = 'hidden';
      } else {
        this.$('cs-text').textContent = l.text;
        this.$('cs-more').style.visibility = 'visible';
        if (l.auto && (l.auto -= dt) <= 0) this.endLine();
      }
    }
    if (this.blur.now !== this.blur.to) {
      const d = this.blur.to - this.blur.now, step = this.blur.speed * dt;
      this.blur.now = Math.abs(d) <= step ? this.blur.to : this.blur.now + Math.sign(d) * step;
      this.ctx.view.renderer.domElement.style.filter = this.blur.now > 0.05 ? `blur(${this.blur.now.toFixed(1)}px)` : '';
    }
    const cam = this.ctx.view.camera;
    cam.position.copy(this.camNow.at);
    if (this.shakeT > 0) {
      this.shakeT -= dt;
      const s = this.shakeAmt * (this.shakeT > 0 ? 1 : 0);
      cam.position.x += (Math.random() - 0.5) * s;
      cam.position.y += (Math.random() - 0.5) * s;
    }
    cam.lookAt(this.camNow.look);
  }

  /** Actors who stay after a scene (the Company, walking to town): handed over to the story. */
  /** (0.99.20) Actors already in the land (the Company in town) join the scene as they are, without a pop. */
  adopt(actors) {
    for (const [who, a] of Object.entries(actors)) if (a) this.actors.set(who, a);
  }

  keep(who) {
    const a = this.actors.get(who);
    this.actors.delete(who);
    return a;
  }

  clear() {
    for (const a of this.actors.values()) a.remove();
    this.actors.clear();
  }
}
