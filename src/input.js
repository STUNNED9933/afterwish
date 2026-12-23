// Mouse and keyboard -> commands. This is the only place that knows about
// input devices. For multiplayer, the same commands would also be sent to
// the server instead of only to the local World.
import { canAim, canPreview } from './ui/aim.js';

import { DEFAULT_SKILL_KEYS, keyToSlot } from './ui/skillkeys.js'; // (1.33) which key casts which skill
import { CLASS_SLOTS } from './sim/classskills.js';
import { BOOK_SLOTS } from './sim/skillbook.js'; // (1.34) the subclass's book
import { BORROW_SLOTS } from './sim/borrowed.js';
import { masterySwitchKind } from './sim/world.js';

const DEFAULT_KEYMAP = keyToSlot(DEFAULT_SKILL_KEYS);
/** (0.70) Is there a borrowed skill to cast on D or F? (A passive has nothing to press.) */
/** (1.32) Is there a class skill in this slot to press (from level 10 and 30; none in the Seraph)? */
function classSkillActive(world, key) {
  const def = world && world.kit && world.kit[key];
  return !!def && !def.passive && !(world.player && world.player.possess) && world.abilityUnlocked(key);
}
function borrowedActive(world, key) {
  const def = world && world.kit && world.kit[key];
  return !!(def && !def.passive);
}

/**
 * (0.91.1) How many ranks a held rank-up asks for each 70 ms, after `held` seconds: one at first, then
 * faster (about 100 ranks in under three seconds).
 */
export const rankBurst = (held) => Math.max(1, Math.min(25, Math.floor(1 + held * held * 3)));

/**
 * (0.91.1) Hold a rank-up button to keep ranking (faster the longer it is held); Shift-click spends all
 * the points the skill can take.
 */
export function holdToRank(btn, send) {
  let timer = null, at = 0;
  const stop = () => {
    clearTimeout(timer);
    timer = null;
  };
  const tick = () => {
    send(rankBurst((performance.now() - at) / 1000));
    timer = setTimeout(tick, 70);
  };
  btn.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    e.preventDefault();
    if (e.shiftKey) return send(1000);
    send(1);
    at = performance.now();
    stop();
    timer = setTimeout(tick, 320);
    // (14 Dec) the let-go is heard anywhere: a panel drawn again after a rank replaces this button, and a release on the
    // new one never reached it (Ko Ko: "trying to level a skill once levels it all the way to the max")
    for (const ev of ['pointerup', 'pointercancel', 'blur']) window.addEventListener(ev, stop, { once: true });
  });
  for (const ev of ['pointerup', 'pointerleave', 'pointercancel', 'blur']) btn.addEventListener(ev, stop);
}

const NIGHT_HOLD = 1200; // (0.94) ms N must be held to call the night over the shoulder
const NIGHT_MAX = 50;

export class Input {
  /**
   * @param {object} o
   * @param {HTMLCanvasElement} o.canvas
   * @param {object} o.renderer
   * @param {function} o.getWorld   () => World
   * @param {function} o.isPlaying  () => boolean (false while a menu is open)
   * @param {object} o.actions      { toggleInventory, togglePause, toggleMute }
   */
  constructor({ canvas, renderer, getWorld, isPlaying, actions }) {
    this.canvas = canvas;
    this.renderer = renderer;
    this.getWorld = getWorld;
    this.isPlaying = isPlaying;
    this.actions = actions;
    this.mouse = { x: window.innerWidth / 2, y: window.innerHeight / 2, right: false };
    this.lastMoveSent = 0;
    this.held = null; // (0.61.2) a skill shot being aimed: { slot } while its key is down
    this.sinkHold = null; // (2.34.0) Undertow's key, while it is down
    this.keys = new Set(); // (0.85) movement keys held, over the shoulder
    this.walking = false;
    // (0.89) action combat over the shoulder: the enemy soft-locked in front of you, the left button held
    this.softId = null;
    this.lmb = false;
    this.forceId = null; // (0.89) the target picked with Tab
    this.lastAtk = 0;
    this.sens = 1; // look sensitivity (a setting)

    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    canvas.addEventListener('mousedown', (e) => this.onMouseDown(e));
    window.addEventListener('mouseup', (e) => {
      if (e.button === 2) this.mouse.right = false;
      if (e.button === 0) {
        // (0.89) (0.90) let go, and over the shoulder the strikes stop, as in action games
        if (this.lmb && this.shoulderOn() && this.isPlaying()) {
          const world = this.getWorld();
          if (world.player && world.player.targetId != null) world.command({ type: 'stop' });
        }
        this.lmb = false;
      }
    });
    window.addEventListener('mousemove', (e) => {
      // (0.85) over the shoulder, with the mouse caught: it turns the view instead of moving a cursor
      // (0.95) and if the browser let go of it (Esc does, always), it still turns the view while it is over
      // the game, until any key or click catches it again: only Alt frees the mouse for the screen
      const looseLook = !this.locked() && !this.altFree && this.shoulderOn() && this.isPlaying() && e.target === this.canvas;
      if (this.locked() || looseLook) {
        const S = this.renderer.shoulder;
        // (0.89) clamped (a browser can report a huge jump when the mouse is caught), scaled by the setting
        const mx = Math.max(-120, Math.min(120, e.movementX || 0)), my = Math.max(-120, Math.min(120, e.movementY || 0));
        S.yaw += mx * 0.0022 * this.sens;
        S.pitch = Math.max(0.04, Math.min(0.95, S.pitch + my * 0.0018 * this.sens));
        return;
      }
      this.mouse.x = e.clientX;
      this.mouse.y = e.clientY;
    });
    canvas.addEventListener(
      'wheel',
      (e) => {
        e.preventDefault();
        if (this.shoulderOn()) {
          // (1.9.42) over the shoulder: from close up to far out (a night's enemies, from the Seraph)
          const S = renderer.shoulder;
          S.dist = Math.max(0.35, Math.min(4, (S.dist || 1) * (e.deltaY > 0 ? 1.12 : 1 / 1.12)));
          return;
        }
        renderer.zoom = Math.max(0.7, Math.min(1.3, renderer.zoom + Math.sign(e.deltaY) * 0.06));
      },
      { passive: false }
    );
    window.addEventListener('keydown', (e) => this.onKeyDown(e));
    window.addEventListener('keyup', (e) => {
      this.keys.delete((e.key || '').toLowerCase());
      const kk = (e.key || '').toLowerCase();
      if (kk === 'alt' && this.altFree) {
        // (0.94) let go of Alt: the mouse is caught again for looking
        e.preventDefault();
        this.altFree = false;
        if (this.shoulderOn() && this.isPlaying()) this.lock();
      }
      if (kk === 'n') this.nightHold = null; // (0.94) let go before it filled: no night
      if (kk === 'capslock' && /Mac/.test((typeof navigator !== 'undefined' && navigator.platform) || '') && this.isPlaying() && !(e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA'))) {
        // (0.95) a Mac sends Caps Lock's keydown only as it turns on, its keyup only as it turns off: each press is one
        const w = this.getWorld();
        w.command({ type: 'walkPace', on: !(w.player && w.player.walkPace) });
      }
      // (0.91.1) letting go of the skill's key, or of every modifier, ends a held rank-up
      if (this.rankHold && (e.code === this.rankHold.code || (!e.ctrlKey && !e.altKey && !e.shiftKey))) this.rankHold = null;
      if (e.key === ' ' && this.isPlaying()) e.preventDefault();
      if (this.held && (e.key || '').toLowerCase() === (this.held.key || this.held.slot)) this.release(true);
      if (this.holdCast && kk === (this.holdCast.key || this.holdCast.slot)) this.letGoHold();
      // (2.34.0) Undertow: held, it stays under until the key comes up (the game ignores a release in the first quarter
      // second, so a quick tap still sinks for the whole time and a second press surfaces, as before)
      if (this.sinkHold && kk === this.sinkHold.key) { const h = this.sinkHold; this.sinkHold = null; if (this.isPlaying()) this.getWorld().command({ type: 'castUp', slot: h.slot }); }
    });
    window.addEventListener('blur', () => {
      this.keys.clear();
      this.altFree = false;
      this.ctrlTap = null;
      this.nightHold = null;
      this.rankHold = null;
      this.sinkHold = null; // (the window lost the keyboard: she stays under her time, or a second press surfaces)
      this.lmb = false;
      this.mouse.right = false;
      this.release(false); // tabbing away puts the bow down
      this.letGoHold();
    });
  }
  /** (1.74.29) What a right-click here would use: the plain pick, or while steering the tight one, unless the pointer has
   *  rested on this same thing for a quarter of a second (it is meant, then). */
  pickThing(x, y, world, steering, now) {
    const loose = this.renderer.pickInteractable(x, y, world, false);
    if (loose !== this.restThing) { this.restThing = loose; this.restSince = now; }
    if (!steering || !loose || now - (this.restSince || now) >= 250) return loose;
    return this.renderer.pickInteractable(x, y, world, true);
  }

  /** (1.14) Let go of a held skill: it stops (Dragonfire) or burns (Line of Fire). */
  letGoHold() {
    const h = this.holdCast;
    if (!h) return;
    this.holdCast = null;
    const world = this.getWorld();
    const g = this.ground() || { x: world.player.x, z: world.player.z };
    world.command({ type: 'castUp', slot: h.slot, x: g.x, z: g.z });
  }

  ground() {
    if (this.shoulderOn()) return this.renderer.screenToGround(window.innerWidth / 2, window.innerHeight / 2); // (0.85) the crosshair
    return this.renderer.screenToGround(this.mouse.x, this.mouse.y);
  }

  /** (0.91) Walk the keep over your shoulder, or go back above. */
  toggleWalk() {
    const w = this.getWorld();
    const on = !(w.player && w.player.keepWalk);
    w.command({ type: 'keepWalk', on });
    if (on) this.lock(); // (a key press or a click allows it now)
    else this.unlock();
  }
  /** (0.92) Into the Seraph, or back out of it (anywhere in your own keep). */
  togglePossess() {
    const w = this.getWorld();
    const on = !(w.player && w.player.possess);
    w.command({ type: 'keepPossess', on });
    if (on) this.lock(); // (a key press or a click allows it now)
    else if (!(w.player && w.player.possess && w.player.possess.walk)) this.unlock();
  }
  /** (0.85) Over the shoulder (incarnate in your keep's night)? */
  /**
   * (1.33) The skill this key casts in the click-to-move way of playing, if it has one to cast now (a class skill not
   * yet unlocked and a borrowed slot with nothing in it leave the key to whatever else uses it).
   */
  skillSlot(world, key) {
    const map = (this.actions.skillKeys && this.actions.skillKeys()) || DEFAULT_KEYMAP;
    const slot = map[key];
    if (!slot) return null;
    if (slot === 'fifth' || slot === 'lib') return world.kit && world.kit[slot] && world.abilityUnlocked(slot) ? slot : null; // (skills rework) the 5th Job's, (stage 7) the Eternal weapon's: the key is free until it is yours
    if (CLASS_SLOTS.includes(slot) || BOOK_SLOTS.includes(slot)) return classSkillActive(world, slot) ? slot : null;
    if (BORROW_SLOTS.includes(slot)) return borrowedActive(world, slot) ? slot : null;
    return slot;
  }
  shoulderOn() {
    return !!(this.renderer.shoulder && this.renderer.shoulder.on);
  }
  /** (0.85) Is the mouse caught (pointer lock) for looking around? */
  locked() {
    return typeof document !== 'undefined' && document.pointerLockElement === this.canvas;
  }
  /** (0.85) Catch the mouse for looking around (needs a key press or click to be allowed). */
  lock() {
    this.lockAt = performance.now(); // (0.94) asked for just now: a frame's lag in the world must not let it go again
    if (this.locked() || this.altFree || !this.canvas.requestPointerLock) return;
    try {
      const r = this.canvas.requestPointerLock();
      if (r && r.catch) r.catch(() => {});
    } catch {
      /* not allowed now: a click will ask again */
    }
  }
  unlock() {
    if (this.locked() && document.exitPointerLock) document.exitPointerLock();
  }

  /** Let go of a held skill shot: loose it at the cursor (fire), or put it down (not fire). */
  release(fire) {
    const h = this.held;
    if (!h) return;
    this.held = null;
    if (!fire || !this.isPlaying()) return;
    const world = this.getWorld();
    const g = h.shoulder ? this.shoulderAim(h.slot, world) : this.ground() || { x: world.player.x, z: world.player.z };
    world.command({ type: 'cast', slot: h.slot, x: g.x, z: g.z, free: !h.preview || this.freeAim(h.slot) || undefined }); // (1.73) a shot aimed while held goes where it was aimed
  }
  /** (1.73) Does the player aim every skill by hand (Settings: "Aim skill-shots for me" off)? */
  freeAim(slot) {
    return !!(this.actions && this.actions.freeAim && this.actions.freeAim(slot)); // (1.74.29) per skill
  }
  /** (0.99.4) Is a skill held to preview it (let go to cast), and is that wanted? */
  previewOn(world, slot) {
    return canPreview(world, slot) && (!this.actions.skillPreview || this.actions.skillPreview(slot, world)); // (1.8) slot by slot
  }

  onMouseDown(e) {
    if (!this.isPlaying()) return;
    const world = this.getWorld();
    // (1.4.1) a held skill's indicator first, in every view: left click casts it, right click puts it down. Over the
    // shoulder (the Seraph, an incarnation) it used to go on to strike and walk instead, so nothing put it down
    if (this.held && (e.button === 0 || e.button === 2)) {
      e.preventDefault();
      this.release(e.button === 0);
      return;
    }
    if (this.shoulderOn()) {
      // (0.89) over the shoulder, as action games do: click to catch the mouse; then hold the left button to
      // strike the enemy locked in front of you. The right button does not walk (W A S D do).
      e.preventDefault();
      if (!this.locked()) {
        if (this.altFree) return; // (0.94) Alt held: the mouse is free for the screen
        this.lock(); // (0.95) caught again, and the click still counts (a strike), not a wasted one
      }
      if (e.button === 0) {
        const S = this.renderer.shoulder;
        if (S.front) { S.front = false; if (S.backYaw != null) { S.yaw = S.backYaw; S.pitch = S.backPitch; } } // (1.9.42) a strike: back behind them
        this.lmb = true;
        const under = this.renderer.pickEnemy(window.innerWidth / 2, window.innerHeight / 2, world);
        if (under && !under.dead) this.forceId = this.softId = under.id; // (0.89) clicked on: this one
        if (this.softId != null) this.strike(world, performance.now(), true);
        else this.freeStrike(world, performance.now()); // (0.90) nothing locked: strike where you aim
      } else if (e.button === 2 && this.actions.shoulderTip) this.actions.shoulderTip('Move with W A S D. Hold the left button to strike; Shift dashes. The wheel zooms in and out; F turns round to look at your hero.');
      return;
    }
    this.mouse.x = e.clientX;
    this.mouse.y = e.clientY;
    if ((e.button === 2 || e.button === 0) && e.shiftKey) {
      // Shift + right-click (or Shift + left-click): attack-move. Firefox always opens its own menu on
      // Shift + right-click, whatever the page asks, so Shift + left-click and the A key do the same (0.43).
      e.preventDefault();
      this.attackMove();
      this.mouse.right = false;
      return;
    }
    const enemy = this.renderer.pickEnemy(e.clientX, e.clientY, world);
    if (e.button === 2) {
      e.preventDefault();
      this.mouse.right = true;

      // (1.74.26) Ko Ko: "sometimes when i am trying to input movement commands, it opens up the npc dialogs or interact
      // with objects accidentally". While you are steering (a move sent in the last 0.8 s, or the button held), a click
      // only talks or uses something if it lands squarely on it (pickInteractable's tight pick); otherwise it is a move.
      const steering = performance.now() - (this.lastMoveSent || -1e9) < 800;
      // (1.74.29) ...but a thing the pointer has rested on (a quarter of a second, as the cursor showed it) is meant,
      // steering or not: the same test the cursor makes, so the cursor never promises what the click won't do
      const prop = enemy ? null : this.pickThing(e.clientX, e.clientY, world, steering, performance.now());
      // (1.74.30) Ko Ko: "companion sometimes get in the way of interactable like NPCs, which makes players accidentally click on
      // them instead": a person or a thing under the pointer wins; the companion is patted only when nothing else is there
      // (1.85) and never while steering: a Wishkin that wanders about you (1.84) was patted by clicks meant as moves
      const pet = enemy || prop || steering || !this.renderer.pickPet ? null : this.renderer.pickPet(e.clientX, e.clientY);
      // (1.87) another player's hero, clicked squarely (never while steering): who they are, a wave, a party invite
      const ally = enemy || prop || pet || steering || !this.renderer.pickAlly || !this.actions.heroCard ? null : this.renderer.pickAlly(e.clientX, e.clientY);
      if (ally) {
        if (this.actions.cancelInteract) this.actions.cancelInteract();
        this.actions.heroCard(ally, e.clientX, e.clientY);
        this.mouse.right = false;
      } else if (pet && this.actions.patPet) {
        // (1.18) right-click your companion: a pat
        this.actions.patPet(pet);
        if (this.actions.cancelInteract) this.actions.cancelInteract(); // (1.74.26) any other order drops a walk-to-talk
        this.mouse.right = false;
      } else if (prop && this.actions.walkToInteract) {
        // Right-click a person or a sign: walk over and talk to them / read it.
        this.actions.walkToInteract(prop);
        this.renderer.moveMarker(prop.x, prop.z, false);
        this.mouse.right = false;
      } else if (enemy) {
        if (this.actions.cancelInteract) this.actions.cancelInteract(); // (1.74.26)
        world.command({ type: 'attack', id: enemy.id });
        this.renderer.moveMarker(enemy.x, enemy.z, true);
        this.mouse.right = false; // do not turn the attack into a move while held
      } else {
        if (this.actions.cancelInteract) this.actions.cancelInteract();
        const g = this.ground();
        if (g) {
          world.command({ type: 'move', x: g.x, z: g.z });
          this.renderer.moveMarker(g.x, g.z, false);
          this.lastMoveSent = performance.now(); // (1.74.26) steering: see the tight pick above
        }
      }
    } else if (e.button === 0 && enemy) {
      // Left-click on an enemy also attacks, which is friendlier on a trackpad.
      if (this.actions.cancelInteract) this.actions.cancelInteract(); // (1.74.26)
      world.command({ type: 'attack', id: enemy.id });
      this.renderer.moveMarker(enemy.x, enemy.z, true);
    }
  }

  /** Attack-move at the cursor (nearest to you or to the cursor: a pause-menu setting). */
  attackMove() {
    const g = this.ground();
    if (!g) return;
    if (this.actions.cancelInteract) this.actions.cancelInteract();
    this.getWorld().command({ type: 'attackMove', x: g.x, z: g.z, near: this.actions.attackMoveNear ? this.actions.attackMoveNear() : 'cursor' });
    this.renderer.moveMarker(g.x, g.z, true);
  }

  onKeyDown(e) {
    const key = (e.key || '').toLowerCase();
    const typing = e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA');
    // (0.95) Ctrl (a tap) or Caps Lock: walk or run, anywhere you play (Caps Lock never closes a tab, whatever is held with it)
    // (0.96) Ctrl walks or runs the moment it is pressed (it no longer ranks skills: Shift or Alt + Q W E R does)
    if ((key === 'capslock' || key === 'control') && !e.repeat && this.isPlaying() && !typing) {
      e.preventDefault();
      const w = this.getWorld();
      w.command({ type: 'walkPace', on: !(w.player && w.player.walkPace) });
      return;
    }
    // (0.99.4) [ and ]: the next Night's level, from anywhere in your keep (over the shoulder too)
    if ((key === '[' || key === ']') && !typing && this.isPlaying()) {
      const w = this.getWorld(), k = w.player && w.player.keep;
      if (k && w.map && w.map.id === 'wishkeep' && !w.keepVisit) {
        e.preventDefault();
        const top = Math.min(NIGHT_MAX, (k.nightMax || 0) + 1);
        const cur = Math.max(1, Math.min(top, k.night || top));
        w.command({ type: 'keepNightPick', level: Math.max(1, Math.min(top, cur + (key === ']' ? 1 : -1))) });
        return;
      }
    }
    if (this.shoulderOn() && this.isPlaying() && !typing) {
      // (0.95) the mouse was let go (Esc): any key catches it again
      if (!this.locked() && !this.altFree && key !== 'alt' && key !== 'escape') this.lock();
      // (0.94) over the shoulder: hold Alt to see and use the mouse (as action MMOs do); tap Ctrl to walk or run
      if (key === 'alt') {
        e.preventDefault();
        if (!e.repeat) {
          this.altFree = true;
          this.unlock();
        }
        return;
      }
      // (0.94) hold N to call the night from here (a hold, so a stray press never calls one)
      if (key === 'n' && !e.repeat) {
        const w = this.getWorld();
        if (w.map && w.map.id === 'wishkeep' && !w.keepVisit && w.player && w.player.keep && !(w.tide && w.tide.state === 'on')) {
          e.preventDefault();
          this.nightHold = { at: performance.now() };
          return;
        }
      }
    }

    // (1.74.26) N in the Practice Yard: a training dummy where the cursor is (N is kept free of skills: RESERVED_KEYS)
    if (key === 'n' && !typing && this.isPlaying() && !e.repeat && this.actions.practiceDummy) {
      const w = this.getWorld();
      if (w && w.practice) { e.preventDefault(); this.actions.practiceDummy(); return; }
    }
    // (0.91) walk a keep over your shoulder between nights (and back above): (1.16.2) K, so V stays Dimension Step there
    // (on the training dummy too)
    if (key === 'k' && !typing && this.isPlaying() && !e.repeat) {
      const w = this.getWorld();
      if (w.map && w.map.id === 'wishkeep' && !(w.tide && w.tide.state === 'on') && !(w.player && w.player.possess)) {
        e.preventDefault();
        this.toggleWalk();
        return;
      }
    }
    // (0.92) Y: into the keep's Seraph, or back out (anywhere in your own keep, a night included)
    // (1.82) U: the Wishkin's next stance (Resting, Heal, Attack, Guard, round again)
    if (key === 'u' && !typing && this.isPlaying() && !e.repeat) {
      const w = this.getWorld();
      if (w && w.player && w.player.wishkin && w.mode === 'explore') { e.preventDefault(); w.command({ type: 'kinStance', stance: 'next' }); return; }
    }
    if (key === 'y' && !typing && this.isPlaying() && !e.repeat) {
      const w = this.getWorld();
      if (w.map && w.map.id === 'wishkeep' && !w.keepVisit && w.player && w.player.keep && w.player.keep.statue) {
        e.preventDefault();
        this.togglePossess();
        return;
      }
    }
    // (0.89) over the shoulder, Tab picks the next enemy (the bag is still on I and C)
    const kw = this.getWorld();
    const walkingKeep = !!(kw && kw.player && kw.player.keepWalk && !kw.player.possess && !(kw.tide && kw.tide.state === 'on')); // (1.13.8) walking the keep, between nights: nothing to target
    if (key === 'tab' && this.shoulderOn() && this.isPlaying() && !typing && !walkingKeep) {
      e.preventDefault();
      if (!e.repeat) this.cycleTarget(this.getWorld());
      return;
    }
    // (1.20) typing in a box (a companion's name, a search): every key is a letter, not a menu (only Escape leaves it)
    if ((typing || (e.target && e.target.isContentEditable)) && key !== 'escape') return;
    // Menu keys work whether or not the fight is running.
    if (key === 'tab' || key === 'i') { // (1.74.15) Ko Ko: "unbind c to open inventory": C is a skill's key (Z X C V), never a menu; Tab and I open the inventory
      e.preventDefault();
      this.actions.toggleInventory();
      return;
    }
    if (key === 'escape' && this.held) {
      e.preventDefault();
      this.release(false); // Escape puts an aimed shot down before it opens the menu
      return;
    }
    if (key === 'escape' || key === 'p') {
      e.preventDefault();
      this.release(false);
      this.actions.togglePause();
      return;
    }
    if (!typing && !e.repeat && key === '?' && this.actions.help) {
      this.actions.help(); // (1.9.23) every key, in one place
      return;
    }
    if (!typing && !e.repeat && key === 'x' && e.shiftKey && this.actions.emoteWheel) {
      this.actions.emoteWheel(); // (1.9) emotes and stickers; (1.27.1) on Shift+X, so X is free to push on in the Echo Ring
      return;
    }
    // (1.33) Talents on L: T is the ultimate's key by default (T still opens them for whoever moves the skill off it)
    const skillHere = !typing && this.isPlaying() && !this.shoulderOn() && !!this.skillSlot(this.getWorld(), key);
    if (!typing && !e.repeat && !skillHere && key === 'h' && !this.shoulderOn() && this.actions.toggleGuide) { this.actions.toggleGuide(); return; } // (2.5.1) the Guide
    if (!typing && !e.repeat && !skillHere && (key === 'j' || key === 't' || key === 'l' || key === 'f' || key === 'g' || key === 'b')) { // (1.35) F uses what is nearby (G does too, for whoever takes the mastery off it)
      if (key === 'j') this.actions.toggleJournal();
      else if (key === 'b') this.actions.toggleCasebook();
      else if (key === 't' || key === 'l') this.actions.toggleTalents();
      else this.actions.interact();
      return;
    }
    if (key === 'm' && !typing && !e.repeat) { // (1.102) M is the map (mute is a button in Settings)
      this.actions.toggleMap();
      return;
    }
    if (!typing && this.actions.menuKey && this.actions.menuKey(key)) {
      e.preventDefault();
      return;
    }
    if (!this.isPlaying() || typing) return;
    // Ctrl, Shift or Alt + ability key spends a skill point, as in League. (0.62) Alt for Firefox, where
    // Ctrl+Q and the like are the browser's own; read by the key's place (e.code), so Alt on a Mac, which
    // types a symbol instead of a letter, works as well.
    // (1.33) the skill on the key pressed, wherever the menu put it (only the kit's four take points)
    const rankKey = /^Key[A-Z]$/.test(e.code || '') ? e.code.slice(3).toLowerCase() : key;
    const rankOn = this.shoulderOn() ? { q: 'q', w: 'w', e: 'e', r: 'r' }[rankKey] : ((this.actions.skillKeys && this.actions.skillKeys()) || DEFAULT_KEYMAP)[rankKey];
    const rankSlot = ['q', 'w', 'e', 'r'].includes(rankOn) ? rankOn : null;
    if (rankSlot && !e.metaKey && !e.ctrlKey && (e.altKey || e.shiftKey)) { // (0.96: not Ctrl, which walks)
      e.preventDefault();
      if (!e.repeat) {
        // (0.91.1) one rank now; held, more and more of them (see update)
        this.getWorld().command({ type: 'rankUp', slot: rankSlot, n: 1 });
        this.rankHold = { slot: rankSlot, code: e.code, at: performance.now(), next: performance.now() + 320 };
      }
      return;
    }
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const world = this.getWorld();
    if (this.shoulderOn() && this.shoulderKey(e, key, world)) return;

    const sk = this.skillSlot(world, key);
    // (1.54) Ko Ko: "echo next page key: make sure to say that the binded key can take prio when option to start next
    // wave in available (e.g if there is a skill binded to x already when x is set as the next wave key)". A skill on
    // the same key used to win always, so the next-wave key did nothing. While a wave is waiting to start (or the Ring
    // is asking whether to push on), the key starts it; the rest of the time it is the skill's.
    if (sk && this.actions.nextWaveKey && key === this.actions.nextWaveKey() && world && world.mode === 'arena' && world.wave && !world.offer && (world.wave.phase === 'intermission' || (world.ring && world.ring.hold))) {
      e.preventDefault();
      if (!e.repeat) world.command({ type: 'nextWave' });
      return;
    }
    if (key === ' ') {
      e.preventDefault();
      if (!e.repeat) world.command({ type: 'parry' });
    } else if (sk) {
      // (1.33) the key's skill, by the player's own keys (src/ui/skillkeys.js)
      // (1.35) a mastery casts itself: its key switches that off and on (one that moves you is still cast by hand)
      if (BORROW_SLOTS.includes(sk) && masterySwitchKind(world.kit && world.kit[sk])) { e.preventDefault(); if (!e.repeat) world.command({ type: 'masteryAuto', slot: sk }); return; }
      // (0.70) D and F are the borrowed skills (passives have nothing to press)
      e.preventDefault();
      if (e.repeat) return;
      if (this.held && this.held.slot === sk) return; // other abilities still work while aiming (roll, then loose)
      if (this.held && this.held.preview) this.release(true); // (0.99.4) another skill while one is held: the held one goes first
      const kdef = world.kit && world.kit[sk];
      if (kdef && kdef.sig === 'leywalk' && !(world.player && world.player.sigWalk)) {
        // (2.34.0) Undertow: she sinks as the key goes down (it has nothing to aim; it used to wait for the key to come
        // up, as an aimed skill does), and the key coming up surfaces her
        world.command({ type: 'cast', slot: sk, x: world.player.x, z: world.player.z, free: true });
        this.sinkHold = { slot: sk, key };
        return;
      }
      if (kdef && kdef.hold && !kdef.passive) {
        // (1.14) a held skill (Dragonfire, Line of Fire): it starts now, follows the mouse, and stops when the key comes up
        const g0 = this.ground() || { x: world.player.x, z: world.player.z };
        world.command({ type: 'cast', slot: sk, x: g0.x, z: g0.z, hold: true, free: true }); // (1.73) it follows the mouse: by hand
        this.holdCast = { slot: sk, key, next: 0 };
        return;
      }
      if (canAim(world, sk) && (!this.actions.heldAim || this.actions.heldAim())) {
        this.held = { slot: sk, key }; // (0.61.2) held: aim now, loose it when the key comes up
        return;
      }
      if (this.previewOn(world, sk)) {
        this.held = { slot: sk, key, preview: true }; // (0.99.4) held: its area shows; let go to cast
        return;
      }
      const g = this.ground() || { x: world.player.x, z: world.player.z };
      world.command({ type: 'cast', slot: sk, x: g.x, z: g.z, free: this.freeAim(sk) || undefined }); // (1.73) else it aims itself (sim/aim.js)
      // (0.85) R in your keep's night begins the channel: catch the mouse now (a key press allows it), so
      // the view can turn as soon as you land
      if (sk === 'r' && world.tide && world.tide.state === 'on' && !(world.tide.inc > 0) && world.keepOwns && world.keepOwns()) this.lock();
    } else if (key === 'v') {
      if (!e.repeat || (world.surgeOn && world.surgeOn())) world.command({ type: 'limit' }); // (1.8) Dimension Step, with a full gauge; (1.9.47) in an event, hold it: the surge
    } else if (key === '1') {
      if (!e.repeat) world.command({ type: 'potion' });
    } else if (key === '2') {
      if (!e.repeat) world.command({ type: 'manaPotion' }); // (1.100) the Mana Potion
    } else if (key === 'a') {
      if (!e.repeat) this.attackMove(); // as in League: A attack-moves to the cursor
    } else if (key === 's' || key === '`') {
      world.command({ type: 'stop' }); // (1.33) on ` as well: S is a skill's key by default now
    } else if (key === 'enter' || (this.actions.nextWaveKey && key === this.actions.nextWaveKey())) {
      world.command({ type: 'nextWave' }); // (0.62) Enter, or the key chosen in the menu (X by default)
    }
  }

  /**
   * (0.85) Keys over the shoulder: W A S D walk (twice quickly: a roll that way); (0.90) Q and R as ever, the
   * W skill on E, the class's dash (its E) on Shift; the borrowed ones on Z and X; 1 a potion and Space a
   * parry as ever. True if the key was taken.
   */
  shoulderKey(e, key, world) {
    if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(key)) {
      e.preventDefault();
      if (!e.repeat) {
        // (0.90) a direction tapped twice quickly: the roll, that way
        const now = performance.now();
        if (this.lastTap && this.lastTap.key === key && now - this.lastTap.at < 260) {
          const S = this.renderer.shoulder, fx = Math.cos(S.yaw), fz = Math.sin(S.yaw);
          const [ux, uz] = { w: [fx, fz], arrowup: [fx, fz], s: [-fx, -fz], arrowdown: [-fx, -fz], d: [-fz, fx], arrowright: [-fz, fx], a: [fz, -fx], arrowleft: [fz, -fx] }[key];
          const p = world.player;
          world.command({ type: 'dodge', x: p.x + ux * 3, z: p.z + uz * 3 });
          this.lastTap = null;
        } else this.lastTap = { key, at: now };
      }
      this.keys.add(key);
      return true;
    }
    if (key === 'f') {
      // (1.9.42) F: turn round and look at your hero (its face: it stops turning away from you), and back
      e.preventDefault();
      if (e.repeat) return true;
      const S = this.renderer.shoulder;
      S.front = !S.front;
      if (S.front) {
        S.backYaw = S.yaw;
        S.backPitch = S.pitch;
        S.yaw = (world.player.facing || 0) + Math.PI;
        S.pitch = 0.22;
      } else if (S.backYaw != null) {
        S.yaw = S.backYaw;
        S.pitch = S.backPitch;
      }
      if (this.actions.shoulderTip && S.front) this.actions.shoulderTip('Looking at your hero. Move the mouse to turn round them, the wheel to come closer; F again (or a strike) to go back.');
      return true;
    }
    if (key === 'shift') {
      // (0.90) the class's dash (its E): the way you are moving, or the way you look if you are not
      e.preventDefault();
      if (e.repeat) return true;
      const [dx, dz] = this.moveDir();
      const S = this.renderer.shoulder;
      const n = Math.hypot(dx, dz);
      const [ux, uz] = n > 0.01 ? [dx / n, dz / n] : [Math.cos(S.yaw), Math.sin(S.yaw)];
      const p = world.player;
      world.command({ type: 'cast', slot: 'e', x: p.x + ux * 8, z: p.z + uz * 8 });
      return true;
    }
    const slot = { q: 'q', e: 'w', r: 'r', z: 'd', x: 'f', 2: 'z', 3: 'c', 4: 'x', 5: 'b1', 6: 'b2', 7: 'b3', 8: 'en1', 9: 'en2', 0: 'fifth', '-': 'lib' }[key]; // (1.75) X and C on 8 and 9 // (1.35.3) and the book on 5, 6 and 7 // (1.32) the class skills on 2 and 3; (1.33) the third on 4
    if (slot) {
      if ((slot === 'fifth' || slot === 'lib') && !(world.kit && world.kit[slot] && world.abilityUnlocked(slot))) return false; // (skills rework)
      if ((CLASS_SLOTS.includes(slot) || BOOK_SLOTS.includes(slot)) && !classSkillActive(world, slot)) return false; // (2 to 7 are free for the menus that use them)
      e.preventDefault();
      if (e.repeat) return true;
      if ((slot === 'd' || slot === 'f') && !borrowedActive(world, slot)) return true;
      if ((slot === 'd' || slot === 'f') && masterySwitchKind(world.kit && world.kit[slot])) { world.command({ type: 'masteryAuto', slot }); return true; } // (1.35) it casts itself: the key switches that
      if (this.held && this.held.slot === slot) return true;
      if (this.held && this.held.preview) this.release(true); // (0.99.4) the held one goes first
      if (this.previewOn(world, slot)) {
        this.held = { slot, key, preview: true, shoulder: true }; // (0.99.4) held: its area shows where it will land; let go to cast
        return true;
      }
      const g = this.shoulderAim(slot, world);
      world.command({ type: 'cast', slot, x: g.x, z: g.z, free: this.freeAim(slot) || undefined }); // (1.73)
      return true;
    }
    return false;
  }

  /**
   * (0.89) Where a skill goes over the shoulder: at the enemy you have locked, if any; else where you look.
   * (0.94) A skill that lands on the ground (a leap, a blast from the sky) goes where you look, never sideways
   * to a locked foe. (0.99.4: one place for it, so a held skill lands where its preview showed.)
   */
  shoulderAim(slot, world) {
    const def = world.kit && world.kit[slot];
    const onGround = !!def && ['leap', 'meteor', 'zone', 'seraphRain'].includes(def.type);
    const lockOn = !onGround && this.softId != null && world.enemies.find((o) => o.id === this.softId && !o.dead);
    const S = this.renderer.shoulder, p = world.player;
    const ahead = { x: p.x + Math.cos(S.yaw) * ((def && (def.range || def.blink)) || 8), z: p.z + Math.sin(S.yaw) * ((def && (def.range || def.blink)) || 8) };
    const look = this.ground();
    return lockOn ? { x: lockOn.x, z: lockOn.z } : look && (!onGround || Math.hypot(look.x - p.x, look.z - p.z) > 1.5) ? look : ahead;
  }

  /**
   * (0.89) The soft lock, as action MMOs have it: the enemy under the crosshair if there is one; else, in a
   * cone before you (wider the closer they are) and within reach of your strike (a little more for a
   * blade), the one nearest where you look.
   */
  softLock(world) {
    const p = world.player;
    if (!p || p.dead) return null;
    if (this.forceId != null) {
      // (0.89) the one picked with Tab (or clicked on) holds until it falls or is left far behind
      const f = world.enemies.find((o) => o.id === this.forceId && !o.dead);
      if (f && Math.hypot(f.x - p.x, f.z - p.z) < 22) return f.id;
      this.forceId = null;
    }
    const cx = window.innerWidth / 2, cy = window.innerHeight / 2;
    const under = this.renderer.pickEnemy(cx, cy, world);
    if (under && !under.dead) return under.id;
    const S = this.renderer.shoulder;
    const reach = (world.basic && world.basic.range) || 2;
    const far = reach > 4 ? reach + 2 : reach + 4.5;
    let best = null, bs = 1e9;
    for (const e of world.enemies) {
      if (e.dead || e.state === 'spawn') continue;
      const dx = e.x - p.x, dz = e.z - p.z, d = Math.hypot(dx, dz) - (e.radius || 0.5);
      if (d > far) continue;
      let da = Math.atan2(dz, dx) - S.yaw;
      da = Math.abs(Math.atan2(Math.sin(da), Math.cos(da)));
      const cone = 0.55 + Math.max(0, 2.5 - d) * 0.5;
      if (da > cone) continue;
      const sc = da * 6 + d * 0.3 - (e.id === this.softId ? 0.8 : 0); // (it holds a little, so it does not flicker)
      if (sc < bs) [best, bs] = [e, sc];
    }
    return best ? best.id : null;
  }
  /** (0.85) Which way W A S D point, against the way you face (not normalised). */
  moveDir() {
    const S = this.renderer.shoulder;
    const fx = Math.cos(S.yaw), fz = Math.sin(S.yaw);
    let dx = 0, dz = 0;
    const k = this.keys;
    if (k.has('w') || k.has('arrowup')) [dx, dz] = [dx + fx, dz + fz];
    if (k.has('s') || k.has('arrowdown')) [dx, dz] = [dx - fx, dz - fz];
    if (k.has('d') || k.has('arrowright')) [dx, dz] = [dx - fz, dz + fx];
    if (k.has('a') || k.has('arrowleft')) [dx, dz] = [dx + fz, dz - fx];
    return [dx, dz];
  }
  /**
   * (0.89) Tab: the next enemy before you, nearest first and each once before starting round again (it
   * stays your target until it falls or is left far behind).
   */
  cycleTarget(world) {
    const p = world.player;
    if (!p) return;
    const S = this.renderer.shoulder;
    const reach = (world.basic && world.basic.range) || 2;
    const list = [];
    for (const e of world.enemies) {
      if (e.dead || e.state === 'spawn') continue;
      const d = Math.hypot(e.x - p.x, e.z - p.z);
      if (d > Math.max(14, reach + 6)) continue;
      let da = Math.atan2(e.z - p.z, e.x - p.x) - S.yaw;
      da = Math.atan2(Math.sin(da), Math.cos(da));
      if (Math.abs(da) > 1.4) continue;
      list.push({ id: e.id, da, d });
    }
    if (!list.length) return (this.forceId = null);
    // nearest first, each one once, then round again (the order does not shuffle as they move)
    this.tabSeen = this.tabSeen || new Set();
    if (this.softId != null) this.tabSeen.add(this.softId);
    let fresh = list.filter((o) => !this.tabSeen.has(o.id));
    if (!fresh.length) {
      this.tabSeen = new Set(this.softId != null ? [this.softId] : []);
      fresh = list.filter((o) => !this.tabSeen.has(o.id));
      if (!fresh.length) fresh = list;
    }
    fresh.sort((a, b) => a.d - b.d);
    this.forceId = fresh[0].id;
    this.softId = this.forceId;
    this.tabSeen.add(this.forceId);
  }

  /** (0.90) With nothing locked, strike at the air where you aim (the game paces it to your attack speed). */
  freeStrike(world, now) {
    if (now - (this.lastSwing || 0) < 100) return;
    this.lastSwing = now;
    const g = this.ground();
    const p = world.player;
    const S = this.renderer.shoulder;
    const at = g && Math.hypot(g.x - p.x, g.z - p.z) > 0.5 ? g : { x: p.x + Math.cos(S.yaw) * 4, z: p.z + Math.sin(S.yaw) * 4 };
    world.command({ type: 'swing', x: at.x, z: at.z });
  }

  /** (0.89) Strike the locked enemy (again, if the last one fell or the lock moved on). */
  strike(world, now, fresh) {
    if (this.softId == null) return;
    const p = world.player;
    if (!fresh && p.targetId === this.softId && now - this.lastAtk < 400) return;
    if (now - this.lastAtk < 90) return;
    world.command({ type: 'attack', id: this.softId });
    this.lastAtk = now;
  }

  /** Called every frame: hover highlight, and hold-right-click to keep moving. */
  /** (0.94) How far a held N has come (0 to 1), or null. */
  nightHoldK(now = performance.now()) {
    return this.nightHold ? Math.min(1, (now - this.nightHold.at) / NIGHT_HOLD) : null;
  }
  update(now) {
    if (this.nightHold && now - this.nightHold.at >= NIGHT_HOLD) {
      // (0.94) held long enough: the night is called, at the level last chosen at the Hearth
      this.nightHold = null;
      const w = this.getWorld(), k = w.player && w.player.keep;
      if (k && !(w.tide && w.tide.state === 'on')) w.command({ type: 'keepTide', level: k.night || Math.min(NIGHT_MAX, (k.nightMax || 0) + 1) });
    }
    const world = this.getWorld();
    if (world && world.player && world.player.sigDraw && now >= (this.drawAimAt || 0) && this.isPlaying()) {
      // (2.15.0) Long Draw follows the cursor while it is drawn: where it points, 15 times a second
      this.drawAimAt = now + 66;
      const g = this.ground();
      if (g) world.command({ type: 'aim', x: g.x, z: g.z });
    }
    if (this.holdCast && now >= this.holdCast.next) {
      // (1.14) a held skill follows the mouse: where it points, 15 times a second
      this.holdCast.next = now + 66;
      const g = this.ground();
      if (g) world.command({ type: 'aim', x: g.x, z: g.z });
      if (now - (this.holdCast.at || (this.holdCast.at = now)) > 30000) this.letGoHold(); // (never held for ever)
    }
    if (this.rankHold && now >= this.rankHold.next) {
      // (0.91.1) a held rank-up: every 70 ms, more each time the longer it is held
      const held = (now - this.rankHold.at) / 1000;
      world.command({ type: 'rankUp', slot: this.rankHold.slot, n: rankBurst(held) });
      this.rankHold.next = now + 70;
    }
    if (!this.isPlaying()) {
      this.held = null; // a menu opened while aiming: the shot is put down
      this.renderer.hoverId = null;
      this.canvas.style.cursor = 'default'; this.cursorKind = null;
      return;
    }
    if (this.shoulderOn()) {
      // (0.89) the soft lock: the enemy in front of you nearest your crosshair, highlighted
      this.softId = this.softLock(world);
      this.renderer.hoverId = this.softId;
      if (this.lmb) {
        if (this.softId != null) this.strike(world, now, false);
        else this.freeStrike(world, now);
      }
      // (0.85) walking over the shoulder: W A S D against the way you face, a step ahead at a time;
      // (0.89) but while you hold the strike on a foe, you stand and fight
      const [dx, dz] = this.moveDir();
      let n = Math.hypot(dx, dz);
      if (this.lmb && this.softId != null) n = 0;
      if (n > 0.01 && now - this.lastMoveSent > 80) {
        const p = world.player;
        world.command({ type: 'move', x: p.x + (dx / n) * 2.5, z: p.z + (dz / n) * 2.5 });
        this.lastMoveSent = now;
        this.walking = true;
      } else if (n <= 0.01 && this.walking) {
        world.command({ type: 'stop' });
        this.walking = false;
      }
      this.canvas.style.cursor = this.locked() ? 'none' : 'var(--cur-point, default)'; this.cursorKind = null;
      return;
    }
    this.softId = null;
    this.forceId = null;
    this.lmb = false;
    if (this.walking) {
      this.walking = false;
      this.keys.clear();
    }
    const enemy = this.renderer.pickEnemy(this.mouse.x, this.mouse.y, world);
    this.renderer.hoverId = enemy ? enemy.id : null;
    // (1.47) the cursor says what a click will do (ui/cursor.js): the scope while a skill is aimed, a sword over an enemy,
    // a speech bubble over someone to talk to, an eye that blinks over a thing to look at, the pointer otherwise
    let cur = 'point';
    if (this.held) cur = 'aim';
    else if (enemy) cur = 'foe';
    else {
      if (now - (this.thingAt || 0) > 90) { this.thingAt = now; this.thing = this.renderer.pickInteractable ? this.pickThing(this.mouse.x, this.mouse.y, world, now - (this.lastMoveSent || -1e9) < 800, now) : null; } // (1.74.26) the cursor says what a click would do, steering too
      if (this.thing) cur = this.thing.kind === 'npc' || this.thing.kind === 'merchant' ? 'talk' : this.thing.kind === 'pool' ? 'fish' : now % 2200 < 180 ? 'look2' : 'look'; // (1.69) a hook over a fishing pool
      // (1.56) a way somewhere: a portal's circle, a waystone, the Waygate, a crossing
      if (now - (this.wayAt || 0) > 90) {
        this.wayAt = now;
        const g = this.ground(), M = world && world.mode === 'explore' ? world.map : null;
        this.overWay = !!(g && M && [...(M.portals || []), ...(M.waystones || []), ...(M.crossings || []), ...(M.waygate ? [M.waygate] : [])].some((o) => o && Math.hypot(o.x - g.x, o.z - g.z) <= (o.r || 2) + 0.5));
      }
      if (this.overWay && (!this.thing || this.thing.kind !== 'npc')) cur = 'way';
    }
    if (cur !== this.cursorKind) { this.cursorKind = cur; this.canvas.style.cursor = `var(--cur-${cur}, ${{ point: 'default', aim: 'crosshair', foe: 'pointer', talk: 'pointer', look: 'help', look2: 'help', way: 'pointer', fish: 'pointer' }[cur]})`; }
    if (this.mouse.right && now - this.lastMoveSent > 90) {
      const g = this.ground();
      if (g) {
        world.command({ type: 'move', x: g.x, z: g.z });
        this.lastMoveSent = now;
      }
    }
  }
}
