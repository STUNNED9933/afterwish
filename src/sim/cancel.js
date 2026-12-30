// (2.72.0) Animation cancelling, timed. Ko Ko, 27 December 2026: "this is not quite the animation cancel i was going for, i want the timing to be precise, just like in league": "a technique used to
// cut short the unnecessary 'wind-down' frames of an attack or ability after its damage or effect has already registered. By issuing a move command, a basic attack, or another ability at the exact
// right moment, you save fractions of a second".
//
// Every blow has three parts: the wind-up, the moment it LANDS, and the wind-down. What League does, and what is true here now:
//   Too early     A skill pressed while an attack is still winding up throws the attack away (it always did here). A press during the wind-up also spoils the cancel after it: that is what makes it
//                 a matter of timing and not of mashing.
//   On the beat   A DIFFERENT action in the first moments after the blow lands (WINDOW, and the player's own delay online) cuts the wind-down away:
//                   attack, then Q     Q is ready without waiting out its rhythm
//                   Q, then attack     the next attack starts at once (League's attack reset)
//                   skill, then skill  the second goes off with nothing left of the first
//                   anything, then move   you walk at once
//   Late          Nothing is lost, and nothing is saved: the next action comes when it would have.
// So the strongest string is the one Riven players know: attack, Q, attack, Q, each pressed as the last one lands. Q can never follow Q sooner than Q_FLOOR of its rhythm, nor an attack an attack sooner
// than AA_FLOOR of its own, however fast the hands (the bench: test/cancel.test.mjs says what a perfect player gains). E still cuts anything, at any moment, for the price of its cooldown (weave.js).
//
// (2.76.0) Ko Ko, the same evening, having tried it: it gave the same as mashing Q, "the key idea was for skills with long casting times"; "animation cancelling should apply to all skills, and should be a way to
// dodge cast time ... usually it is done with 2 separate skills used closely together like riven e q, or riven e r"; "in our case we have way more skills so we need to have more than just the e". He is right
// about what it is: Riven's E is quick, and W or R is cast INSIDE it, so nobody waits for them. Measured, a skill's wind-down here is an eighth of a second, and its cast up to six tenths: the wait worth
// dodging is the next skill's cast. So: a skill pressed on the beat of a different one (or of an attack) has no cast time at all (`fold`, read by castBegin). A slow skill hides inside a quick one, and three or
// four in a row come out as one. No number is raised for it: what is saved is time.
import { Q_LEAST } from './weave.js'; // (2.105.0)
export const CANCEL = { fold: 0.5, window: 0.2, spoil: 0.25, down: 0.35, qFloor: 0.75, aaFloor: 0.5, lag: 0.15 };

const r3 = (v) => Math.round(v * 1000) / 1000;
export const cancelMethods = {
  /** How long after a blow a press is on the beat: online, the player's own delay is added (up to `lag`), for they see the blow that much later. */
  cancelWindow() { return CANCEL.window + ((this.practice && this.practice.easy) || 0) + // (2.75.0: the yard's lesson, ui/cancellesson.js)
    Math.min(CANCEL.lag, (this.cur && this.cur.lag) || 0); },
  /** A blow of the player's own has landed: 'aa' or a skill's key; `down`: how long its wind-down is. */
  blowLanded(k, down) {
    const p = this.player;
    p.down = { k, at: this.time, dur: Math.max(0.05, down), spoiled: p.earlyAt != null && this.time - p.earlyAt < CANCEL.spoil, used: false };
    if (k === 'aa') p.aaAt = this.time;
    if (p.cancelWatch) this.emit('blow', { k, dur: r3(p.down.dur), win: r3(this.cancelWindow()), hero: this.cur ? this.cur.pid : 0 });
  },
  /** Whether a press of this skill could come to anything (one still far from ready is no cancel, and spoils none). */
  cancelFit(slot) {
    const p = this.player, def = this.kit && this.kit[slot];
    return !!def && !def.passive && this.abilityUnlocked(slot) && !((p.cd[slot] || 0) > (slot === 'q' ? this.qPace() : 0.4)) && !((p.mp || 0) < this.manaCost(slot));
  },
  /** (castBegin, 2.76.0) This skill was pressed on the beat of another: it is cast inside it, with no cast time of its own. Once. */
  foldOut(slot) {
    const p = this.player, F = p.fold;
    if (!F || F.slot !== slot) return false;
    p.fold = null;
    return F.until >= this.time;
  },
  /** The player asks for something (`to`: a skill's key, 'aa' or 'move'), before it happens. True: it cut a wind-down. */
  cancelTry(to) {
    const p = this.player;
    if (p.dead || p.heldT > 0 || to === 'e') return false; // (E has its own way: weave.js)
    const tell = (grade, from, ms, saved = 0) => { if (grade === 'clean' || p.cancelWatch) this.emit('cancel', { grade, from, to, ms: Math.round(ms), saved: r3(saved), x: p.x, z: p.z, hero: this.cur ? this.cur.pid : 0 }); };
    if (p.atkWind > 0 || p.casting) {
      if (to === 'aa' && p.atkWind > 0) return false; // (another click on the same enemy: the swing goes on)
      if (p.casting || to === 'move' || p.cd[to] > 0) p.earlyAt = this.time; // (a skill that was ready goes off now: the attack it threw away is price enough)
      tell('early', p.casting ? p.casting.slot : 'aa', -1000 * (p.casting ? p.casting.t : p.atkWind));
      return false;
    }
    const D = p.down;
    if (!D || D.used || D.k === to) return false;
    const after = this.time - D.at;
    if (after > D.dur) return false;
    if (D.spoiled) { tell('early', D.k, after * 1000); return false; }
    if (after > this.cancelWindow()) { D.used = true; tell('late', D.k, after * 1000); return false; }
    D.used = true;
    let saved = 0;
    if (p.castLock > 0 && this.weaveFree()) { saved = p.castLock; p.castLock = 0; }
    if (to === 'q' && p.cd.q > 0 && p.cd.q <= this.qPace()) {
      const wait = Math.max(0, Math.max(Q_LEAST, this.qPace() * CANCEL.qFloor) - (this.time - (p.qAt ?? -9)));
      if (wait < p.cd.q) { saved = Math.max(saved, p.cd.q - wait); p.cd.q = wait; }
    }
    if (to === 'aa' && p.attackCd > 0) {
      const wait = Math.max(0, (1 / p.stats.as) * CANCEL.aaFloor - (this.time - (p.aaAt ?? -9)));
      if (wait < p.attackCd) { saved = Math.max(saved, p.attackCd - wait); p.attackCd = wait; }
    }
    if (to !== 'aa' && to !== 'move') {
      const cast = this.castTimes ? this.castTimeOf(to) : 0;
      if (cast > 0) { p.fold = { slot: to, until: this.time + CANCEL.fold + (p.dash ? p.dash.dur : p.leap ? p.leap.dur : 0) }; saved += cast; } // (2.76.0)
    }
    tell('clean', D.k, after * 1000, saved);
    return true;
  },
};
