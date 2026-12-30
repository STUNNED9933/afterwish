// (2.103.0) Mounts. Ko Ko, 30 December 2026, on the long walks: "perhaps the speed can be made up for with the mount system we can make"; "make sure there are proper mounting animations, and i would like
// mounts to start off with looking basic, so players will want to try to get cooler looking mounts"; "i would like the players to mount their rides convincingly".
// Every mount is as fast as every other: only the looks differ (no power for money, and nobody needs a rare one to keep up). It comes when it is called, the hero climbs on (UP seconds), and rides; what they do
// to fight takes them off at once and is not a moment later for it. Which there are, and how each is come by, is the table here; how it looks is render/mounts.js.
import { MAPS } from './maps.js';

export const RIDE = {
  speed: 1.6, // times the hero's own pace
  gallop: 1.35, gallopFor: 2.2, gallopCd: 6, // E: on top of that, for so long, once in so often
  come: 0.55, up: 0.95, down: 0.6, // seconds: it runs in; they climb on; they climb off
  calm: 3, // seconds since the last blow given or taken before one may be called
  throwAt: 0.05, // a blow of this share of full health throws them off
};
const WINS = 5; // times its boss is beaten, as the masked looks are (cosmetics.js)
const won = (p, b) => Math.min(WINS, (p.bossKills && p.bossKills[b]) || 0);
const from = (boss, name) => ({ boss, how: `Beat ${name} ${WINS} times`, ok: (p) => won(p, boss) >= WINS });
/** How far along: '2 of 5', or ''. */
export const mountCount = (p, id) => (MOUNTS[id].boss ? `${won(p, MOUNTS[id].boss)} of ${WINS}` : '');
/** In the order they are come by. `ok(p, w)`: whether this hero has it (nothing of it is saved but which is ridden). */
export const MOUNTS = {
  hog: { name: 'Turnip', what: 'A very large hog with a chewed rope round his neck', how: 'The quest Somebody\'s Hog, from Pip in Haven, at level 10', ok: (p) => !!(p.quests && p.quests.somebodyshog && p.quests.somebodyshog.s === 'done') },
  wolf: { name: 'Grey Wolf', what: 'With a saddle of his own', ...from('boss', 'The Warden') },
  icehog: { name: 'Frost Tusk', what: 'He was asleep under the ice for a long time and he is still cold', ...from('herald', 'The Herald') },
  ashwolf: { name: 'Ash Wolf', what: 'Black as a burnt log, and there are still embers in him', ...from('ashmother', 'The Ash Mother') },
  dawnwolf: { name: 'Dawn Wolf', what: 'Every road he runs down gets a little lighter', ...from('lookback', 'What Looks Back') },
};
export const MOUNT_IDS = Object.keys(MOUNTS);
export const cleanMount = (id) => (MOUNTS[id] ? id : undefined);
/** Those this hero has. */
export const mountsOf = (p) => MOUNT_IDS.filter((id) => { try { return MOUNTS[id].ok(p); } catch { return false; } });
/** The one they ride: the one they chose, or the last they came by. */
export const mountOf = (p) => { const L = mountsOf(p); return L.includes(p.mountId) ? p.mountId : L[L.length - 1] || null; };
/**
 * (2.104.0) From how far off it is worth it. Ko Ko, 30 December 2026: "they should always ride the mount as it is always faster (let me know if i am wrong)". Climbing on costs `up` seconds; riding with a gallop whenever there is one wins that back in
 * about 12 m, so the last leg of a walk is ridden from `last` m, and any leg with more road behind it from `leg` m.
 */
export const WORTH = { last: 14, leg: 7 };
/** How fast it is, this moment: 0 while they climb on or off. */
export const rideSpeed = (p, now) => { const m = p.mnt; return !m ? 1 : m.s === 'up' && now < m.until - RIDE.up ? 1 /* (2.104.0) it runs in beside them: they walk on till it is there */ : m.s !== 'on' ? 0 : RIDE.speed * (m.gal > now ? RIDE.gallop : 1); };

export const mountMethods = {
  /** Why one may not be called here and now, or ''. */
  mountNo() {
    const p = this.player, M = this.map && MAPS[this.map.id];
    if (!mountOf(p)) return 'none';
    if (this.mode !== 'explore' || this.trial || this.practice || !M || M.bossOnly || this.instanced() || this.delve || this.gRun) return 'place';
    if (p.dead || p.form || p.hold || p.casting || p.leap || p.dash || p.sigWalk || p.ride || p.sceneT > 0) return 'busy';
    if (this.time - (p.combatAt ?? -99) < RIDE.calm) return 'fight';
    return '';
  },
  /** (the command `mount`) { on } called or sent away; { pick } which one from now on. */
  mountCmd(c) {
    const p = this.player;
    if (c.pick) { if (mountsOf(p).includes(c.pick)) { p.mountId = c.pick; if (p.mnt) { p.mnt = null; this.emit('mount', { k: 'gone', x: p.x, z: p.z }); } } return; }
    if (c.gallop) { if (p.mnt) this.mountPress('e'); return; } // (2.104.0) Go gallops whenever it can
    const on = c.on == null ? !p.mnt : !!c.on;
    if (!on) { if (p.mnt && p.mnt.s === 'on') this.mountDown(); return; }
    if (p.mnt) return;
    const no = this.mountNo(); if (no) { if (!c.quiet) this.emit('mountNo', { why: no }); return; }
    p.targetId = null; p.attackMove = null; p.autoAcquire = false; p.atkWind = 0; p.emote = null;
    p.mnt = { id: mountOf(p), s: 'up', at: this.time, until: this.time + RIDE.come + RIDE.up }; this.emit('mount', { k: 'call', id: p.mnt.id, x: p.x, z: p.z });
  },
  /** Off, properly: a leg over, and down. */
  mountDown() { const p = this.player; p.mnt = { id: p.mnt.id, s: 'down', at: this.time, until: this.time + RIDE.down }; this.emit('mount', { k: 'down', x: p.x, z: p.z }); },
  /** Off at once: to strike, or thrown. */
  mountOff(why = 'fight') { const p = this.player; if (!p.mnt) return; const was = p.mnt; p.mnt = null; if (was.s !== 'down') this.emit('mount', { k: 'leap', why, x: p.x, z: p.z }); },
  /** A key pressed in the saddle. True: that was all of it (E is a gallop there). */
  mountPress(slot) {
    const p = this.player, m = p.mnt; if (!m) return false;
    if (slot !== 'e') { this.mountOff('fight'); return false; }
    if (m.s === 'on' && !(this.time < (m.galAt || 0))) { m.gal = this.time + RIDE.gallopFor; m.galAt = this.time + RIDE.gallopCd; this.emit('mount', { k: 'gallop', x: p.x, z: p.z, a: p.facing }); }
    return true;
  },
  /** Each step, for the hero of this turn. */
  mountStep() {
    const p = this.player, m = p.mnt; if (!m) return;
    if (p.dead || p.form || (m.s !== 'down' && this.mountGone())) { this.mountOff('place'); return; }
    if (m.s !== 'on' && this.time >= m.until) { if (m.s === 'down') { p.mnt = null; this.emit('mount', { k: 'gone', x: p.x, z: p.z }); } else { m.s = 'on'; m.at = this.time; } }
    if (p.mnt && p.atkWind > 0) this.mountOff('fight');
  },
  /** Somewhere it cannot follow (a boss's room, a run of any kind). */
  mountGone() { const M = this.map && MAPS[this.map.id]; return this.mode !== 'explore' || !!this.trial || !M || !!M.bossOnly || !!this.instanced() || !!this.delve || !!this.gRun; },
};
