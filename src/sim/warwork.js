// (2.92.0) The Berserker's and the Samurai's own combinations. Ko Ko, 29 December 2026: "just like bulwark, i want all warrior classes to have special combinations to make combat feel more varied."
//
// Each has one rule, and no two are played alike:
//   Bulwark    a skill just after ANY Q (sim/shieldwork.js): quick, sword then shield, sword then shield
//   Berserker  a skill WHILE HE SPINS: he comes out of the Whirlwind with it, and all that was left of the spin goes into the blow. Whirlwind is ready again at once, so: spin, feed it, let go, spin
//   Samurai    a skill after the THIRD draw: the blade is bare for three seconds, and the next cut is a moon. Three draws, one moon
//
//   Berserker  W Rend          -> Red Cyclone     the claws go out all round him, and drag everybody in as they come back
//              R Chain Axe     -> Axe Storm       the axe goes round on its chain, 7.5 m, wherever he walks
//              S Flail Swing   -> Hammer Throw    everybody within reach is seized, and all of them land where he points
//              D Red Comet     -> Blood Meteor    he comes down wider, and the crater goes up under them by itself
//              F Blood Frenzy  -> Blood Storm     the roar reaches twice as far, and the frenzy starts half full
//   Samurai    W Hanging Cut   -> Crossed Moons   two cuts, crossed where they catch the most; they fall by themselves
//              R One Breath    -> No Breath       the perfect cut, at once, and 16 m long
//              A Crescent Moon -> Full Moon       a whole ring of steel, out 9 m and home again
//              S Moon on Water -> Moonrise        no waiting for a blow: he is behind the one he points at
//              D Waiting Blade -> There and Back  through them to the blade and home, before it lands
//              F Quiet Sheath  -> Second Silence  every wound opens, and then opens again
// In their Limit Breaks all of them come out so by themselves, as the Bulwark's do.
import { dAtan2, dCos, dSin, dHypot } from './dmath.js';
import { SIG2 } from './signature2.js';
import { RKEY } from './rkeys.js';
const dist = (ax, az, bx, bz) => dHypot(ax - bx, az - bz), r2 = (v) => Math.round(v * 100) / 100;
const heavy = (e) => !!(e.def.boss || e.def.heavy || e.def.dummy);
export const WAR = {
  bare: 10, wait: 3, // (s) how long the third draw leaves the blade bare; and after a moon, how long till the next (2.112.0: it was 3 seconds, and every kill put it out)
  left: 0.55, leftMost: 12, // of each beat the spin still had in it, this much goes into the blow (at most so many beats)
  mend: 0.04, // the Berserker: a share of his health, when one of them finds somebody
  free: 0.3, // (s) the Samurai cannot be touched as one goes off
  cyclone: { r: 8.5, back: 0.34, share: 0.55, drag: 6.2 },
  storm: { r: 7.5, secs: 2.7, every: 0.3, share: 0.15, step: 0.5 },
  hammer: { grab: 5.5, most: 10, first: 0.3, reach: 11, fly: 0.3, r: 5.5, air: 0.8 },
  meteor: { r: 7.6, after: 0.22 },
  roar: { r: 9, share: 0.5, stacks: 6 },
  cross: { len: 13, wait: 0.5 },
  breath: { len: 16 },
  full: { r: 9, out: 0.1, back: 0.36, share: 0.6, drag: 2.5 },
  rise: { reach: 14 },
  there: { len: 16, width: 3.4, back: 0.26, share: 0.55, r: 4.6, end: 0.6 },
  silence: { again: 0.45, share: 0.6, seed: 1 },
};
/** Slot: what it becomes. `of`: the skill it must be. `over`: laid over it for that cast. `more`: how much harder than the skill alone. */
export const SPIN_COMBOS = {
  z: { of: 'Rend', name: 'Red Cyclone', icon: 'red_cyclone', more: 1.2, over: { sig: 'ww_cyclone', range: 0, radius: WAR.cyclone.r }, text: 'The claws go out all round you, 8.5 m, and tear their way back: struck twice, and everything is dragged to your feet.' },
  x: { of: 'Chain Axe', name: 'Axe Storm', icon: 'axe_storm', more: 1.2, over: { sig: 'ww_storm', range: 0, radius: WAR.storm.r }, text: 'The axe goes round you on its chain for 2.7 seconds, out to 7.5 m, wherever you walk.' },
  c: { of: 'Flail Swing', name: 'Hammer Throw', icon: 'hammer_throw', more: 1.3, over: { sig: 'ww_hammer', range: WAR.hammer.reach, radius: WAR.hammer.r }, text: 'Everything within 5.5 m of you is seized at once and thrown where you point, up to 11 m off. They all land together, on whoever is there.' },
  b1: { of: 'Red Comet', name: 'Blood Meteor', icon: 'blood_meteor', more: 1.15, over: { radius: WAR.meteor.r }, text: 'You come down wider, 7.6 m, and the crater erupts under them by itself.' },
  b2: { of: 'Blood Frenzy', name: 'Blood Storm', icon: 'blood_storm', more: 1.1, over: {}, text: 'The roar reaches 9 m, and the frenzy starts with six stacks.' },
};
export const MOON_COMBOS = {
  z: { of: 'Hanging Cut', name: 'Crossed Moons', icon: 'crossed_moons', more: 1.05, over: { sig: 'mm_cross' }, text: 'Two cuts, crossed by themselves wherever they catch the most enemies, up to 14 m off. No aiming. Half a second later both fall; dash through and they fall at once.' },
  x: { of: 'One Breath', name: 'No Breath', icon: 'no_breath', more: 1.1, over: { sig: 'mm_breath' }, text: 'No waiting for the ring: the perfect cut, at once, and 16 m long.' },
  w: { of: 'Crescent Moon', name: 'Full Moon', icon: 'full_moon_ring', more: 1.25, over: { type: 'sig', sig: 'mm_full', range: 0, radius: WAR.full.r }, text: 'A whole ring of steel goes out 9 m and comes home again, bringing them with it. Your next Iai Slash still cuts twice.' },
  c: { of: 'Moon on Water', name: 'Moonrise', icon: 'moonrise', more: 1.1, over: { sig: 'mm_rise' }, text: 'You wait for no blow: you are behind the one you point at, up to 14 m off, and the cut is already made.' },
  b1: { of: 'Waiting Blade', name: 'There and Home', icon: 'there_and_home', more: 1.1, over: { sig: 'mm_there' }, text: 'Through everything to the blade, 16 m off, and home again before anybody has turned round.' },
  b2: { of: 'Quiet Sheath', name: 'Second Silence', icon: 'second_silence', more: 1, over: { sig: 'mm_silence' }, text: 'Everybody within 20 m is wounded once more, every wound opens, and then they open again.' },
};
export const WAR_SIGS = new Set(['ww_cyclone', 'ww_storm', 'ww_hammer', 'mm_cross', 'mm_breath', 'mm_full', 'mm_rise', 'mm_there', 'mm_silence']);
const ring = (w, x, z, r, fn) => { let n = 0; for (const e of w.sigRingFoes(x, z, r)) { n++; fn(e, n); } return n; };
export const warworkMethods = {
  // ---- the moment
  /** (comboOf) is it his moment? */
  warMoment() { const p = this.player; if (p.form && p.form.id === p.spec) return true; return p.spec === 'berserker' ? !!p.spin : p.spec === 'samurai' ? p.swT > this.time && !(p.leap && p.leap.slot === 'q') : false; },
  /** (comboCast) what was left of the spin, as damage; and the spin is over, its key ready. */
  spinSpend() { const p = this.player, S = p.spin; if (!S) return 0; const k = Math.min(WAR.leftMost, Math.max(0, S.left)) * S.dmg * WAR.left; p.spin = null; if (p.cd.w > 0.25) p.cd.w = 0.25; return k; },
  /** (comboCast, once it went off) */
  warAfter(slot) {
    const p = this.player; p.swT = 0; p.combos = (p.combos || 0) + 1;
    if (p.spec === 'samurai') { p.swWait = this.time + WAR.wait; p.cd.q = Math.min(p.cd.q || 0, 0.1); p.qAt = -9; p.hideT = Math.max(p.hideT || 0, WAR.free); }
    else if (this.sigRingFoes(p.x, p.z, 14).length) this.healPlayer(p.stats.maxHp * WAR.mend, true);
    if (slot === 'b1' && p.leap && p.spec === 'berserker') p.leap.meteor = true;
    if (slot === 'b2' && p.sigTrance && p.spec === 'berserker') { const V = p.sigTrance, S = WAR.roar; V.stacks = Math.min(SIG2.trance.max, S.stacks); ring(this, p.x, p.z, S.r, (e) => { if (dist(e.x, e.z, p.x, p.z) - e.radius > SIG2.trance.roar) this.hitEnemy(e, V.dmg * S.share, { source: slot }); }); this.emit('sig', { k: 'roar', slot, sig: 'ww', x: p.x, z: p.z, radius: S.r }); this.emit('sig', { k: 'beat', slot, sig: 'trance', x: p.x, z: p.z, n: V.stacks, max: SIG2.trance.max }); }
  },
  /** (redwork.js cometLand) the crater does not wait to be asked. */
  meteorLand(lp) { const p = this.player; this.delayed.push({ t: WAR.meteor.after, kind: 'war', what: 'erupt', pid: this.cur.pid, slot: lp.slot, x: r2(p.x), z: r2(p.z), dmg: lp.comet }); },
  /** What abilityDamage will make of one point of a skill's own damage (its level, his mods), so that what is added raw comes out as it was. */
  comboShare(slot, base) { const raw = base.dmg(this.player.stats, this.player.level) || 1, out = this.abilityDamage(slot); return Math.max(0.05, out / raw); },
  // ---- the casts (castSig)
  castWarwork(slot, def, x, z, a, dmg, say) {
    const p = this.player, pid = this.cur.pid, later = (t, what, o) => this.delayed.push({ t, kind: 'war', what, pid, slot, dmg, ...o });
    p.castLock = 0.1; p.facing = a;
    switch (def.sig) {
      case 'ww_cyclone': { const S = WAR.cyclone; ring(this, p.x, p.z, S.r, (e) => this.hitEnemy(e, dmg * (1 - S.share), { source: slot })); later(S.back, 'cyclone'); say('cast', { radius: S.r, secs: S.back }); break; }
      case 'ww_storm': { const S = WAR.storm; p.axeStorm = { slot, dmg, until: this.time + S.secs, next: this.time }; say('cast', { radius: S.r, secs: S.secs }); break; }
      case 'ww_hammer': {
        const S = WAR.hammer, d = Math.min(S.reach, Math.max(3, dist(x, z, p.x, p.z))), at = this.clampToArena(p.x + dCos(a) * d, p.z + dSin(a) * d, 0.8), pts = []; let n = 0;
        ring(this, p.x, p.z, S.grab, (e) => { this.hitEnemy(e, dmg * S.first, { source: slot }); if (e.dead || heavy(e) || n >= S.most) return; const b = n * 2.4, r = n ? 0.8 + (n % 3) * 0.5 : 0; n++; pts.push([r2(e.x), r2(e.z)]); this.stun(e, S.fly + 0.5); e.kx = e.kz = 0; (this.sigPulled = this.sigPulled || []).push({ id: e.id, pid, slot, tx: at.x + dCos(b) * r, tz: at.z + dSin(b) * r, stop: 0.3, speed: dist(e.x, e.z, at.x, at.z) / S.fly }); });
        later(S.fly, 'hammer', { x: r2(at.x), z: r2(at.z), n }); say('cast', { tx: r2(at.x), tz: r2(at.z), radius: S.r, secs: S.fly, pts: pts.slice(0, 10), n }); break; }
      case 'mm_cross': {
        const S = WAR.cross, d = Math.min(def.range || 14, dist(x, z, p.x, p.z)), best = this.crossSpot(x, z, def.range || 14), cx = best ? best.x : p.x + dCos(a) * d, cz = best ? best.z : p.z + dSin(a) * d, turn = best ? best.a : a, L = [];
        if (best) p.facing = dAtan2(cz - p.z, cx - p.x) || a;
        for (const s of [-1, 1]) { const b = turn + s * Math.PI / 4; L.push({ id: this.nextId++, x: r2(cx - dCos(b) * S.len / 2), z: r2(cz - dSin(b) * S.len / 2), a: b, len: S.len, until: this.time + S.wait + 0.2, born: this.time, slot, dmg: dmg * 0.62 }); }
        const hit = new Set(); for (const l of L) for (const e of this.sigLaneFoes(l.x, l.z, l.a, l.len, 1.6)) if (!hit.has(e.id)) { hit.add(e.id); this.hitEnemy(e, dmg * 0.45, { source: slot }); }
        p.hang = [...(p.hang || []).filter((h) => h.until > this.time), ...L]; later(S.wait, 'cross', { ids: L.map((l) => l.id) });
        for (const l of L) this.emit('sig', { k: 'cast', slot, sig: 'hang', x: l.x, z: l.z, dir: r2(l.a), len: l.len, width: 1.6, id: l.id, secs: S.wait + 0.2, cross: true }); break; }
      case 'mm_breath': {
        const S = WAR.breath, R = RKEY.breath; let n = 0; for (const e of this.sigLaneFoes(p.x, p.z, a, S.len, R.width)) { n++; this.hitEnemy(e, dmg * R.perfect, { source: slot, heavy: true, forceCrit: true }); if (!e.dead) this.openWounds(e, R.wounds); }
        const ox = p.x, oz = p.z; let L = S.len; const big = this.sigLaneFoes(p.x, p.z, a, S.len, 1.2).filter((e) => heavy(e) && !e.def.dummy)[0]; if (big) L = Math.max(0, dist(big.x, big.z, p.x, p.z) - big.radius - p.radius - 0.4);
        const end = this.clampToArena(p.x + dCos(a) * L, p.z + dSin(a) * L, p.radius); p.moveTarget = null; if (L > 0.6) p.dash = { t: 0, dur: 0.12, sx: p.x, sz: p.z, ex: end.x, ez: end.z, hit: new Set(), dmg: 0, refunded: true, slot, frost: 0, deflect: false, width: 0, empower: null };
        this.emit('sig', { k: 'perfect', slot, sig: 'breath', x: ox, z: oz, dir: a, len: S.len, width: R.width + 0.8, n }); break; }
      case 'mm_full': { const S = WAR.full; p.iaiPrime = def.prime || 5; later(S.out, 'full', { back: false }); later(S.back, 'full', { back: true }); say('cast', { radius: S.r, secs: S.back, out: S.out }); break; }
      case 'mm_rise': { const t = this.rkFoe(x, z, 5) || this.rkFoe(p.x, p.z, WAR.rise.reach); p.moon = { slot, a, dmg, until: this.time + 1 }; this.moonAnswer(t && dist(t.x, t.z, p.x, p.z) - t.radius <= WAR.rise.reach ? t : null, true); break; }
      case 'mm_there': {
        const S = WAR.there, d = Math.min(S.len, Math.max(4, dist(x, z, p.x, p.z))), at = this.clampToArena(p.x + dCos(a) * d, p.z + dSin(a) * d, 0.5), L = dist(at.x, at.z, p.x, p.z); p.hideT = Math.max(p.hideT || 0, S.back + 0.15); p.moveTarget = null; p.castLock = S.back;
        for (const e of this.sigLaneFoes(p.x, p.z, a, L, S.width)) { this.hitEnemy(e, dmg, { source: slot, heavy: true }); if (!e.dead) this.openWounds(e, 1); } later(S.back * 0.5, 'end', { x: r2(at.x), z: r2(at.z) }); later(S.back, 'home', { x: r2(at.x), z: r2(at.z), a: r2(a + Math.PI), len: r2(L) });
        say('cast', { dir: r2(a), tx: r2(at.x), tz: r2(at.z), len: r2(L), width: S.width, secs: S.back }); break; }
      default: { // mm_silence
        const S = WAR.silence; for (const e of this.sigRingFoes(p.x, p.z, SIG2.wounds.reach)) this.openWounds(e, S.seed); p.castLock = SIG2.wounds.delay * 0.6;
        const marks = this.enemies.filter((e) => !e.dead && e.woundT > 0 && e.woundN > 0 && e.woundPid === pid && dist(e.x, e.z, p.x, p.z) <= SIG2.wounds.reach).map((e) => [e.id, e.woundN]); if (!marks.length) { p.cd[slot] = 0.3; this.emit('noTarget', { slot, x: p.x, z: p.z, why: 'wounds' }); break; }
        this.delayed.push({ t: SIG2.wounds.delay * 0.6, kind: 'sig', sig: 'wounds', slot, dmg, pid }); later(SIG2.wounds.delay * 0.6 + S.again, 'silence', { marks }); this.emit('sig', { k: 'cast', slot, sig: 'wounds', x: p.x, z: p.z, delay: SIG2.wounds.delay * 0.6 });
      }
    }
  },
  /**
   * (2.104.0) Where Crossed Moons falls on the most of them. Ko Ko, 30 December 2026: "for samurai q3 -> w skill, the cross should be auto aim to hit the largest number of enemies, should not be aimed". Every enemy within reach is tried as
   * its middle, turned four ways; the most caught wins, a boss counting for three, and of two that catch as many the one nearer where he points. null: nobody within reach (it goes where he points).
   */
  crossSpot(x, z, reach) {
    const p = this.player, S = WAR.cross, w = 1.9, half = S.len / 2, foes = this.enemies.filter((e) => !e.dead && e.state !== 'spawn' && !e.ally && dist(e.x, e.z, p.x, p.z) - e.radius < reach + half).slice(0, 60); let best = null;
    for (const c of foes) { if (dist(c.x, c.z, p.x, p.z) - c.radius > reach) continue;
      for (let i = 0; i < 4; i++) { const t = (i * Math.PI) / 8, u = [dCos(t + Math.PI / 4), dSin(t + Math.PI / 4)]; let n = 0;
        for (const e of foes) { const ex = e.x - c.x, ez = e.z - c.z, s = Math.abs(ex * u[0] + ez * u[1]), q = Math.abs(ez * u[0] - ex * u[1]), m = e.radius; if ((s < half + m && q < w + m) || (q < half + m && s < w + m)) n += e.def.boss ? 3 : 1; }
        const g = dist(c.x, c.z, x, z); if (!best || n > best.n || (n === best.n && g < best.g - 0.01)) best = { x: c.x, z: c.z, a: t, n, g }; } }
    return best;
  },
  // ---- what comes a moment later
  warDelayed(d) {
    const p = this.player; if (p.dead) return; const say = (k, sig, o) => this.emit('sig', { k, slot: d.slot, sig, x: r2(p.x), z: r2(p.z), ...o });
    if (d.what === 'cyclone') { const S = WAR.cyclone, n = ring(this, p.x, p.z, S.r + 1.5, (e, i) => { this.hitEnemy(e, d.dmg * S.share * (heavy(e) ? 1.15 : 1), { source: d.slot, heavy: true }); if (e.dead || heavy(e)) return; const g = dist(e.x, e.z, p.x, p.z), to = Math.max(p.radius + e.radius + 0.5 + (i % 3) * 0.4, g - S.drag); e.kx = e.kz = 0; if (g > to) (this.sigPulled = this.sigPulled || []).push({ id: e.id, pid: this.cur.pid, slot: d.slot, tx: p.x + ((e.x - p.x) / g) * to, tz: p.z + ((e.z - p.z) / g) * to, stop: 0.2 }); this.stun(e, 0.4); }); say('back', 'ww_cyclone', { radius: S.r, n }); }
    else if (d.what === 'hammer') { const S = WAR.hammer, n = ring(this, d.x, d.z, S.r, (e) => { this.hitEnemy(e, d.dmg * (1 - S.first) * (1 + 0.06 * Math.min(6, d.n)), { source: d.slot, heavy: true }); if (!e.dead && !heavy(e)) this.launch(e, S.air); }); say('land', 'ww_hammer', { x: d.x, z: d.z, radius: S.r, n }); }
    else if (d.what === 'erupt') { if (p.sigRe && p.sigRe.comet) p.sigRe = null; this.cometErupt({ slot: d.slot, comet: { x: d.x, z: d.z, dmg: d.dmg } }); p.castLock = 0; }
    else if (d.what === 'cross') { const L = (p.hang || []).filter((h) => d.ids.includes(h.id)); if (!L.length) return; p.hang = p.hang.filter((h) => !d.ids.includes(h.id)); if (!p.hang.length) p.hang = null; for (const l of L) this.hangFall(l, true); }
    else if (d.what === 'full') { const S = WAR.full, n = ring(this, p.x, p.z, S.r, (e) => { this.hitEnemy(e, d.dmg * (d.back ? S.share : 1 - S.share), { source: d.slot, heavy: d.back }); if (e.dead) return; if (d.back) this.openWounds(e, 1); if (d.back && !heavy(e)) { const g = Math.max(0.1, dist(e.x, e.z, p.x, p.z)); if (g > 2) { e.kx = ((p.x - e.x) / g) * S.drag * 9; e.kz = ((p.z - e.z) / g) * S.drag * 9; } } }); say(d.back ? 'home' : 'out', 'mm_full', { radius: S.r, n }); }
    else if (d.what === 'end') { const S = WAR.there; ring(this, d.x, d.z, S.r, (e) => { this.hitEnemy(e, d.dmg * S.end, { source: d.slot }); if (!e.dead) this.openWounds(e, 1); }); say('end', 'mm_there', { x: d.x, z: d.z, radius: S.r }); }
    else if (d.what === 'home') { const S = WAR.there; for (const e of this.sigLaneFoes(d.x, d.z, d.a, d.len, S.width)) { this.hitEnemy(e, d.dmg * S.share, { source: d.slot }); if (!e.dead && !heavy(e)) this.stun(e, 0.5); } say('home', 'mm_there', { x: d.x, z: d.z, dir: d.a, len: d.len, width: S.width }); }
    else if (d.what === 'silence') { for (const [id, n] of d.marks) { const e = this.enemyById(id); if (e && !e.dead) this.openWounds(e, n); } this.delayed.push({ t: 0, kind: 'sig', sig: 'wounds', slot: d.slot, dmg: d.dmg * WAR.silence.share, pid: d.pid }); }
  },
  /** (world.js, each step) the axe on its chain. */
  axeStormStep() {
    const p = this.player, A = p.axeStorm, S = WAR.storm; if (!A) return; if (p.dead || this.time >= A.until) { p.axeStorm = null; this.emit('sig', { k: 'end', slot: A.slot, sig: 'ww_storm', x: r2(p.x), z: r2(p.z) }); return; } if (this.time < A.next) return; A.next += S.every;
    const n = ring(this, p.x, p.z, S.r, (e) => { this.hitEnemy(e, A.dmg * S.share, { source: A.slot }); if (e.dead || heavy(e)) return; const g = dist(e.x, e.z, p.x, p.z); if (g > 3) { e.kx = ((p.x - e.x) / g) * S.step * 9; e.kz = ((p.z - e.z) / g) * S.step * 9; } }); this.emit('sig', { k: 'beat', slot: A.slot, sig: 'ww_storm', x: r2(p.x), z: r2(p.z), radius: S.r, n });
  },
};
