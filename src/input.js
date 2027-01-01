// Mouse and keyboard -> commands. This is the only place that knows about
// input devices. For multiplayer, the same commands would also be sent to
// the server instead of only to the local World.
import { canAim, canPreview, previewKind } from './ui/aim.js';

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
  return !!def && !def.passive && world.abilityUnlocked(key);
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
  constructor({ canvas, renderer, getWorld, isPlaying, actions, walkDash }) {
    this.walkDash = walkDash || null; // (2.55.0) a dash while a guided walk has the hero
    this.canvas = canvas;
    this.renderer = renderer;
    this.getWorld = getWorld;
    this.isPlaying = isPlaying;
    this.actions = actions;
    this.mouse = { x: window.innerWidth / 2, y: window.innerHeight / 2, right: false };
    this.lastMoveSent = 0;
    this.held = null; // (0.61.2) a skill shot being aimed: { slot } while its key is down
    this.sinkHold = null; // (2.34.0) Undertow's key, while it is down

    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    canvas.addEventListener('mousedown', (e) => this.onMouseDown(e));
    window.addEventListener('mouseup', (e) => {
      if (e.button === 2) this.mouse.right = false;
      if (e.button === 0 && this.holdCast && this.holdCast.key === 'mouse') this.letGoHold(); // (2.77.2)
    });
    // (2.77.2) a right click anywhere (over the bar, say) puts down a skill picked with the mouse
    window.addEventListener('mousedown', (e) => { if (e.button === 2 && this.held && this.held.mouse && e.target !== canvas) { e.preventDefault(); this.release(false); } });
    window.addEventListener('contextmenu', (e) => { if (e.target && e.target.closest && e.target.closest('#abilities')) e.preventDefault(); });
    window.addEventListener('mousemove', (e) => {
      this.mouse.x = e.clientX;
      this.mouse.y = e.clientY;
    });
    canvas.addEventListener(
      'wheel',
      (e) => {
        e.preventDefault();
        renderer.zoom = Math.max(0.7, Math.min(1.3, renderer.zoom + Math.sign(e.deltaY) * 0.06));
      },
      { passive: false }
    );
    window.addEventListener('keydown', (e) => this.onKeyDown(e));
    window.addEventListener('keyup', (e) => {
      const kk = (e.key || '').toLowerCase();
      if (kk === 'alt' && this.isPlaying()) e.preventDefault(); // (2.65.0) or the browser's own menu takes the keyboard after a ping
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
      if (this.rDown && kk === this.rDown.key) this.rDown = null;
      if (this.sinkHold && kk === this.sinkHold.key) { const h = this.sinkHold; this.sinkHold = null; if (this.isPlaying()) this.getWorld().command({ type: 'castUp', slot: h.slot }); }
    });
    window.addEventListener('blur', () => {
      this.rankHold = null;
      this.sinkHold = null; // (the window lost the keyboard: she stays under her time, or a second press surfaces)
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
  /** (2.122.0) R held for more than a tap: the finisher is meant now. */
  longR(slot) { return slot === 'r' && this.rDown && performance.now() - this.rDown.at > 350 ? { sure: true } : {}; }
  letGoHold() {
    const h = this.holdCast;
    if (!h) return;
    this.holdCast = null;
    const world = this.getWorld();
    const g = this.ground() || { x: world.player.x, z: world.player.z };
    world.command({ type: 'castUp', slot: h.slot, x: g.x, z: g.z });
  }

  ground() {
    return this.renderer.screenToGround(this.mouse.x, this.mouse.y);
  }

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

  /** Let go of a held skill shot: loose it at the cursor (fire), or put it down (not fire). */
  release(fire) {
    const h = this.held;
    if (!h) return;
    this.held = null;
    if (!fire || !this.isPlaying()) return;
    const world = this.getWorld();
    const g = this.ground() || { x: world.player.x, z: world.player.z };
    if (h.mouse) { // (2.77.2) picked on the bar and aimed by hand: it goes where the click was. One that is held burns for as long as the button is
      world.command({ type: 'cast', slot: h.slot, x: g.x, z: g.z, free: true, ...(h.hold ? { hold: true } : {}), ...this.longR(h.slot) });
      if (h.hold) this.holdCast = { slot: h.slot, key: 'mouse', next: 0 };
      return;
    }
    world.command({ type: 'cast', slot: h.slot, x: g.x, z: g.z, free: !h.preview || this.freeAim(h.slot) || undefined, ...this.longR(h.slot) }); // (1.73) a shot aimed while held goes where it was aimed
  }
  /** (1.73) Does the player aim every skill by hand (Settings: "Aim skill-shots for me" off)? */
  freeAim(slot) {
    return !!(this.actions && this.actions.freeAim && this.actions.freeAim(slot)); // (1.74.29) per skill
  }
  /** (0.99.4) Is a skill held to preview it (let go to cast), and is that wanted? */
  previewOn(world, slot) {
    return canPreview(world, slot) && (!this.actions.skillPreview || this.actions.skillPreview(slot, world)); // (1.8) slot by slot
  }

  /**
   * (2.77.2) A skill picked on the bar with the mouse. Ko Ko: "i would love the spell to be castable by clicking on them with just the mouse. The indicators will work just like in league (click
   * once with left click to start aiming with indicator, the 2nd left click fires, if the 2nd click is right click it cancels)". What has nothing to aim goes at once.
   */
  pickSkill(slot) {
    if (!this.isPlaying()) return false;
    const world = this.getWorld(), p = world.player;
    if (slot === 'parry') { this.release(false); world.command({ type: 'parry' }); return true; }
    if (slot === 'potion' || slot === 'mana') { world.command({ type: slot === 'mana' ? 'manaPotion' : 'potion' }); return true; }
    const def = world.kit && world.kit[slot];
    if (!def || def.passive || (world.abilityUnlocked && !world.abilityUnlocked(slot))) return false;
    if (BORROW_SLOTS.includes(slot) && masterySwitchKind(def)) { world.command({ type: 'masteryAuto', slot }); return true; }
    const again = this.held && this.held.slot === slot;
    this.release(false);
    if (again) return true; // clicked again: put down
    // (still cooling counts: it is picked up all the same and its indicator comes when it is ready. Cast at once, it flew at the bar.)
    const hold = !!def.hold, kind = previewKind(world, slot);
    if (!p.dead && (hold || canAim(world, slot) || (kind && kind !== 'self')) && def.sig !== 'leywalk') {
      this.held = { slot, key: 'mouse', mouse: true, get preview() { return !canAim(world, slot); }, hold };
      return true;
    }
    const g = this.ground() || p;
    world.command({ type: 'cast', slot, x: kind === 'self' ? p.x : g.x, z: kind === 'self' ? p.z : g.z });
    return true;
  }

  onMouseDown(e) {
    if (!this.isPlaying()) return;
    const world = this.getWorld();
    // (2.65.0) Alt + click, or the wheel button: a ping
    if (this.actions.ping && (e.button === 1 || (e.button === 0 && e.altKey))) { e.preventDefault(); this.altUsed = true; this.actions.ping(e.clientX, e.clientY, e.button); return; }
    // (1.4.1) a held skill's indicator first, in every view: left click casts it, right click puts it down.
    if (this.held && (e.button === 0 || e.button === 2)) {
      e.preventDefault();
      this.release(e.button === 0);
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
    // (0.99.4) [ and ]: the next Night's level, from anywhere in your keep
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

    // (1.74.26) N in the Practice Yard: a training dummy where the cursor is (N is kept free of skills: RESERVED_KEYS)
    if (key === 'y' && e.shiftKey && !typing && !e.repeat && this.actions.mounts) { e.preventDefault(); this.actions.mounts(); return; } // (2.104.0) the Mounts window
    if (key === 'y' && !e.shiftKey && !typing && !e.repeat && (this.isPlaying() || (this.actions.walkOn && this.actions.walkOn()))) { e.preventDefault(); this.getWorld().command({ type: 'mount' }); return; } // (2.103.0) on, and off
    if (key === 'n' && !typing && this.isPlaying() && !e.repeat && this.actions.practiceDummy) {
      const w = this.getWorld();
      if (w && w.practice) { e.preventDefault(); this.actions.practiceDummy(); return; }
    }
    // (1.82) U: the Wishkin's next stance (Resting, Heal, Attack, Guard, round again)
    if (key === 'u' && !e.shiftKey && !typing && this.isPlaying() && !e.repeat) {
      const w = this.getWorld();
      if (w && w.player && w.player.wishkin && w.mode === 'explore') { e.preventDefault(); w.command({ type: 'kinStance', stance: 'next' }); return; }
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
    const skillHere = !typing && this.isPlaying() && !!this.skillSlot(this.getWorld(), key);
    if (!typing && !e.repeat && !skillHere && key === 'h' && this.actions.toggleGuide) { this.actions.toggleGuide(); return; } // (2.5.1) the Guide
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
    if (!typing && !this.isPlaying() && !e.ctrlKey && !e.metaKey && !e.altKey) { const ds = this.skillSlot(this.getWorld(), key); if (ds && this.walkDash && this.walkDash(ds)) { e.preventDefault(); return; } } // (2.55.0) a dash on a guided walk
    if (!this.isPlaying() || typing) return;
    // Ctrl, Shift or Alt + ability key spends a skill point, as in League. (0.62) Alt for Firefox, where
    // Ctrl+Q and the like are the browser's own; read by the key's place (e.code), so Alt on a Mac, which
    // types a symbol instead of a letter, works as well.
    // (1.33) the skill on the key pressed, wherever the menu put it (only the kit's four take points)
    const rankKey = /^Key[A-Z]$/.test(e.code || '') ? e.code.slice(3).toLowerCase() : key;
    const rankOn = ((this.actions.skillKeys && this.actions.skillKeys()) || DEFAULT_KEYMAP)[rankKey];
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
      if (sk === 'r') this.rDown = { at: performance.now(), key }; // (2.122.0) a Limit Break's finisher: a tap waits for the end of it, held it goes now (sim/forms.js finaleHeld)
      if (this.held && this.held.mouse && this.held.slot === sk) { this.held.mouse = false; this.held.key = key; return; } // (2.77.2) picked with the mouse, then its key pressed: the key has it now
      if (this.held && this.held.mouse) this.release(false);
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
      if (sk === 'r' && world.player && world.player.form) { const D = this.rDown; setTimeout(() => { if (this.rDown === D && this.isPlaying()) { const a = this.ground() || world.player; this.getWorld().command({ type: 'cast', slot: 'r', x: a.x, z: a.z, free: this.freeAim('r') || undefined, sure: true }); } }, 380); }
    } else if (key === 'v' && e.shiftKey) { // (2.62.0) Dimension Step: its other mode
      if (!e.repeat) world.command({ type: 'stepMode' });
    } else if (key === 'v') {
      if (!e.repeat || (world.surgeOn && world.surgeOn())) { const g = this.ground() || world.player; world.command({ type: 'limit', x: g.x, z: g.z }); } // (1.8) Dimension Step, with a full gauge; (2.54.0) its still point is set down where you aim; (1.9.47) in an event, hold it: the surge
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






  update(now) {
    const world = this.getWorld();
    if (world && world.player && (world.player.sigDraw || world.player.ride /* (2.68.0) steering: sim/rkeys.js */ || world.player.whirl || world.player.torrent /* (2.88.0) */) && now >= (this.drawAimAt || 0) && this.isPlaying()) {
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
