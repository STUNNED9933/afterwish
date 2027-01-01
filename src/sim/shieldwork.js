// (2.80.0) The Bulwark, rebuilt round one idea: sword, then shield. Ko Ko, 29 December 2026: "i like what you did with the q w combo that causes a special attack when done in combination. its is like yasuo's
// e q combo to make the spin attack. we should have more combination skills for bulwark as it is a tank class, thus needs more fun inserted into this area"; "I want animation cancelling to be a core gameplay for
// bulwark so i think we need to rework her entire kit. she can keep just her r, e and "3" skill"; "her s skill seems to be similar to berserker but its just a downgrade as it does not allow her to reposition".
//
// One rule, and it is the whole of her: a skill pressed just after Q lands comes out AS SOMETHING MORE, at once, and Q is ready again behind it.
//   Q then W   Shield Bash   ->  Dawn Wheel      round she goes, sword and shield out: everything near is struck twice and drawn in
//   Q then A   Shield Stomp  ->  Dawnquake       the ring runs out twice as far and throws them up
//   Q then S   Vault         ->  Falling Dawn    twice as wide where she lands, and light bursts where she left
//   Q then D   Shield Toss   ->  Orbit           the shield circles her, and every Q flings it wide
//   Q then F   Dawn's Call   ->  Dawn's Grip     the light falls on her: everything round her is dragged to her feet
// Each raises her guard (a shield of her health), and spends her Reckoning: what they did to her comes back in it. That is the tank in it: she is safest while her hands are busiest.
// In the Aegis (her Limit Break) every one of them comes out so by itself. Q is three different blows now: a wide cut, a shield thrust that carries her in, a leap to where she points.
//
// How: the skill's combination is a definition laid over it for one cast (comboCast), so everything that reads a skill (mods, ranks, follow-ups, chains, the cooldown) reads it as the same skill.
import { FOLLOW_SECS } from './ledger.js';
import { PATH_COMBOS, MOMENTS } from './combowork.js'; // (2.104.0) every other path's
import { SPIN_COMBOS, MOON_COMBOS, WAR } from './warwork.js'; // (2.92.0)
import { dAtan2, dCos, dSin, dHypot } from './dmath.js';

const dist = (ax, az, bx, bz) => dHypot(ax - bx, az - bz), r2 = (v) => Math.round(v * 100) / 100;
export const COMBO = {
  window: 0.8, // seconds after Q lands in which the others come out as their combination (and the player's delay online, up to 0.15)
  guard: 0.05, guardMost: 0.2, guardSecs: 6, // the shield each one raises: a share of her health, the most it stands at, how long
  inForm: 0.7,
  q: 0.1, // Q is ready this soon after one
  wheel: { r: 6.5, gap: 0.2, pull: 2.4 }, quake: { r: 11, air: 0.8 }, fall: { r: 6.5, left: 4.5, leftShare: 0.5 },
  orbit: { secs: 5, r: 4.4, w: 1.5, spin: 6.2, every: 0.45, share: 0.24, wide: 8, wideShare: 0.35, first: 0.5 },
  grip: { r: 10, stun: 0.7, taunt: 4 },
  shove: { most: 3, gap: 0.28, r: [7.5, 8.5, 10], share: [0.4, 0.45, 0.75] }, // Q behind the raised shield
  wall: 0.22, toll: 0.1, // what Sunwall and Judgment Bell add to each one
};
const scale = (f, k) => (s, l) => f(s, l) * k;

/** Her own Q: three different blows (sim/qstring.js reads them from here). The shares are the string's own. */
export const BLADE = {
  names: { type: 'cone', names: ['Cut', 'Shield Thrust', 'Falling Slam'], says: ['a wide cut', 'your shield driven straight in, 9 m, and you with it', 'a leap to where you point, up to 8 m, and a slam that throws them into the air'] },
  steps: [
    { mult: 0.5 },
    { mult: 0.6, become: 'line', range: 9, width: 4.4, stride: 3.5, shove: 0.25, castFx: 'z_bash', icon: 'shield_thrust' },
    { mult: 1.58, become: 'leap', leapRange: 8, leapDur: 0.3, radius: 5.6, reachShare: 0.7, stun: 0.5, launch: 0.9, heavy: true, aim: true, fx2: 'shieldslam' },
  ],
};

/** Her A and S. (W, D, F and Z keep their own; their texts are where they always were.) */
export const STOMP = {
  type: 'nova', name: 'Shield Stomp', icon: 'shield_stomp', cd: 8, radius: 5.5, hold: undefined, charge: undefined, slow: 0,
  desc: 'Drive the rim of your shield into the ground: everything within 5.5 m is struck, dragged toward you, and must fight you for 3 seconds.',
};
export const VAULT = {
  name: 'Vault', type: 'leap', icon: 'vault', unlock: 18, cd: 8, range: 9, duration: 0.32, radius: 3.6, stun: 0.4, launch: 0, rankOf: 'w', vault: true, fx2: 'shieldslam',
  desc: 'Plant your shield and go over it, up to 9 m to where you aim: out of what is coming, or into the middle of them. Everything within 3.6 m of where you land is struck and stunned for a moment. Landing on something too heavy to throw, you lock shields with it: for 2.5 seconds its blows do half, and each one is a stack of Reckoning.',
};

/** Slot: what it becomes just after Q. `over`: laid over the skill for that cast. `more`: how much harder than the skill alone. */
export const COMBOS = {
  z: { name: 'Dawn Wheel', icon: 'dawn_wheel', more: 1.4, over: { type: 'sig', sig: 'sw_wheel', range: 0, radius: COMBO.wheel.r, stride: 0, launch: 0, castFx: undefined },
    text: 'Round you go, sword and shield out: everything within 6.5 m is struck twice and drawn in to you.' },
  w: { name: 'Dawnquake', icon: 'dawnquake', more: 1.5, over: { radius: COMBO.quake.r, launch: COMBO.quake.air },
    text: 'The ring runs out to 11 m, dragging them in, and throws them into the air.' },
  c: { name: 'Falling Dawn', icon: 'falling_dawn', more: 1.5, over: { radius: COMBO.fall.r, range: 11, stun: 0.8, launch: 0.7 },
    text: 'You go further (11 m) and land twice as wide (6.5 m), throwing them up; and light bursts where you left (4.5 m, half as hard).' },
  b1: { name: 'Orbit', icon: 'orbit_shield', more: 1.25, over: { sig: 'sw_orbit', range: 0, radius: COMBO.orbit.r },
    text: 'The shield circles you for 5 seconds, striking what it touches. Every Q flings it wide, out to 8 m.' },
  b2: { name: "Dawn's Grip", icon: 'dawns_grip', more: 1.3, over: { sig: 'sw_grip', range: 0, radius: COMBO.grip.r },
    text: 'The light falls on you: everything within 10 m is struck, dragged to your feet, and must fight you for 4 seconds.' },
};
for (const k of ['z', 'c']) COMBOS[k].of = { z: 'Shield Bash', c: 'Vault' }[k];
/** (2.92.0) Whose combinations are whose: each warrior's own, by the key it sits on, and the one rule that opens them. `src`: the key it starts from. */
export const COMBO_SETS = { bulwark: COMBOS, berserker: SPIN_COMBOS, samurai: MOON_COMBOS, ...PATH_COMBOS };
export const COMBO_RULE = {
  ...MOMENTS,
  bulwark: { src: 'q', line: 'Right after Q', head: 'The moment Q lands, press', win: COMBO.window },
  berserker: { src: 'w', line: 'While you spin', head: 'While you spin, press', win: 3, say: 'While you spin your other skills light up: press one and you come out of the spin with it, far harder, with all that was left of the spin in it. Whirlwind is ready again at once.' },
  samurai: { src: 'q', line: 'After your third draw', head: 'After the third draw, press', win: WAR.bare, say: 'After the third draw the blade is bare and your other skills light up, and stay lit until you press one: press one and it comes out as something more. Nothing can touch you for a moment, and this is ready again at once.' },
};
const isIt = (C, d) => !!C && !!d && (!C.of || String(d.name || '').startsWith(C.of));
export const SW_SIGS = new Set(['sw_wheel', 'sw_orbit', 'sw_grip']);
export const COMBO_LINE = (slot, spec = 'bulwark') => { const C = (COMBO_SETS[spec] || {})[slot]; return C ? `${COMBO_RULE[spec].line} it is ${C.name}. ${C.text}` : ''; };

/** Her kit with it said on each skill that has one. */
export function withCombos(kit, spec = 'bulwark') {
  const out = Object.assign({}, kit), set = COMBO_SETS[spec] || {};
  for (const k in set) if (out[k] && out[k].desc && isIt(set[k], out[k])) out[k] = Object.assign({}, out[k], { desc: `${out[k].desc} ${COMBO_LINE(k, spec)}` });
  const R = COMBO_RULE[spec], src = R && out[R.src]; if (R && R.say && !MOMENTS[spec] /* (theirs is on the card: ui/hud.js) */ && src && src.desc && !src.combo2) out[R.src] = Object.assign({}, src, { desc: `${src.desc} ${R.say}` }); // (2.92.0)
  return out;
}

export const shieldworkMethods = {
  /** The combination this slot would come out as just now, or null. */
  comboOf(slot) {
    const p = this.player, C = p && COMBO_SETS[p.spec] ? COMBO_SETS[p.spec][slot] : null;
    if (!C || !this.kit || !this.kit[slot] || p.dead || !isIt(C, this.kit[slot])) return null; // (the class's own still on the key: not learnt)
    if (MOMENTS[p.spec]) return this.cwAgain(slot) || !this.cwMoment() ? null : C; // (2.104.0) sim/combowork.js
    if (p.spec !== 'bulwark') return (p.sigRe && p.sigRe.slot === slot) || (p.rk && p.rk.slot === slot) || (p.rend && p.rend.slot === slot && this.time <= p.rend.until) ? null : this.warMoment() ? C : null; // (2.92.0) sim/warwork.js; a second press still to come is that, not this
    if (p.form && p.form.id === 'bulwark') return C;
    return p.swT > this.time && !(p.leap && p.leap.slot === 'q') ? C : null;
  },
  /** (a press of this skill has come) it is one: what is left of the Q's own swing, or its step in, is cut away. */
  comboReady(slot) {
    const p = this.player; const C = this.comboOf(slot); if (!C) return; if (p.cd[slot] > 0 && this.litFree()) p.cd[slot] = 0; /* (2.112.0) what is lit can be pressed: they lit up while their keys were on cooldown, and went out again */ if (p.cd[slot] > 0 || p.leap || p.casting || p.heldT > 0) return;
    p.castLock = 0; if (p.dash && p.dash.slot === 'recoil') p.dash = null;
  },
  /** (2.112.0) Do this path's lit keys go off whatever their cooldown says? All but the two whose light comes with every Q or every spin, a dozen times a minute as it is. */
  litFree() { const p = this.player; return !!MOMENTS[p.spec] || (p.spec === 'samurai' && !p.form); },
  /** (castAbility, once Q went off) the moment opens as the blow lands: a leap's, when she comes down. */
  comboOpen(n = 0) {
    const p = this.player; if (MOMENTS[p.spec]) return this.cwOpen('q', n); if (p.spec === 'samurai') { if (n === 3 && !(this.time < (p.swWait || 0))) p.swT = this.time + WAR.bare; return; /* (2.112.0) and it stays: a first draw put it out */ } if (p.spec !== 'bulwark') return;
    p.swT = this.time + COMBO.window + (p.leap ? p.leap.dur : 0) + Math.min(0.15, (this.cur && this.cur.lag) || 0);
    if (p.orbit) this.orbitWide();
  },
  /** (castAbility) this press is a combination: the skill goes off as its other self, with nothing left of the Q before it. True: it was dealt with. */
  comboCast(slot, go, x = null, z = null) {
    const C = this.comboOf(slot), p = this.player, base = C && this.kit[slot];
    if (!C || this.comboNow || p.cd[slot] > 0 || !this.abilityUnlocked(slot) || p.dash && p.dash.slot !== 'recoil' || p.leap || p.channel || p.heldT > 0) return false;
    if (p.dash) p.dash = null; // (the thrust's own step in)
    p.castLock = 0; p.atkWind = 0; p.casting = null;
    const reck = this.mods.reckoning && slot !== 'w' ? p.reck || 0 : 0, k = 1 + (this.reckonShare ? this.reckonShare() : 0) * reck; // (the stomp spends its own, as it always did: world.js nova)
    const more = p.form && p.spec !== 'bulwark' ? C.more * COMBO.inForm : C.more; // (2.92.0) in the Limit Break they cost no spin and no third draw: Vesper fell to a Berserker in 28 seconds of it, not 45 (test/vesper)
    const spin0 = p.spin, cdw0 = p.cd.w, spun = p.spec === 'berserker' ? this.spinSpend() : 0, left = spun > 0 ? spun / this.comboShare(slot, base) : 0; // (2.92.0) what the spin still had in it
    const def = Object.assign({}, base, C.over, C.beats ? {} /* (2.104.0) it is the skill itself, upgrades, name and all; what is new follows it */ : { name: C.name, icon: C.icon, combo2: true }, { dmg: left > 0 ? (s, l) => base.dmg(s, l) * more * k + left : scale(base.dmg, more * k) });
    const kit = this.kit, seq = this.castSeq || 0, at = { x: p.x, z: p.z }, fu0 = p.fu; p.fu = { slot, until: this.time + FOLLOW_SECS }; // (2.122.0) what it deals, and what follows it, is worth more (sim/ledger.js FOLLOW)
    this.kit = Object.assign({}, kit, { [slot]: def });
    this.comboNow = slot;
    try { go(); } finally { this.comboNow = null; if (this.kit && this.kit[slot] === def) this.kit = Object.assign({}, this.kit, { [slot]: base }); }
    if (!((this.castSeq || 0) > seq)) { p.fu = fu0; if (spin0) { p.spin = spin0; p.cd.w = cdw0; } return true; } // (it did not go off: no mana, nobody there. He spins on)
    if (reck > 0) { this.emit('reckoning', { x: p.x, z: p.z, stacks: reck }); p.reck = 0; p.reckAcc = 0; }
    if (C.beats) { this.cwAfter(slot, C, x ?? p.x, z ?? p.z, this.abilityDamage(slot)); this.emit('shieldwork', { slot, name: C.name, x: p.x, z: p.z, hero: this.cur ? this.cur.pid : 0 }); return true; } // (2.104.0)
    if (p.spec !== 'bulwark') { this.warAfter(slot); this.emit('shieldwork', { slot, name: C.name, x: p.x, z: p.z, hero: this.cur ? this.cur.pid : 0 }); return true; } // (2.92.0)
    p.swT = 0; p.combos = (p.combos || 0) + 1;
    p.cd.q = Math.min(p.cd.q || 0, COMBO.q); p.qAt = -9; // straight back to the sword
    this.guardUp(COMBO.guard, COMBO.guardMost, COMBO.guardSecs);
    this.emit('shieldwork', { slot, name: C.name, x: p.x, z: p.z, hero: this.cur ? this.cur.pid : 0 });
    if (slot === 'c') this.delayed.push({ t: 0.12, kind: 'sw', what: 'left', pid: this.cur.pid, slot, x: r2(at.x), z: r2(at.z), dmg: (p.leap ? p.leap.dmg : 0) * COMBO.fall.leftShare });
    this.comboEcho();
    if (this.troveOn && this.troveSting) this.troveSting(); // (the Crest Hall's herald is stung into striking)
    return true;
  },
  /** A guard of `share` of her health, on top of what stands, up to `most`. */
  guardUp(share, most, secs) {
    const p = this.player, H = p.stats.maxHp;
    p.j3shield = Math.max(p.j3shield || 0, Math.min(H * most, (p.j3shieldT > 0 ? p.j3shield || 0 : 0) + H * share)); p.j3shieldT = Math.max(p.j3shieldT || 0, secs);
  },
  /** What Sunwall and Judgment Bell do with each combination: the wall sends a wave, the bell tolls again, softly. */
  comboEcho() {
    const p = this.player, pid = this.cur.pid;
    if (this.enlMine) for (const W of this.enlMine('sunwall')) {
      const t = this.rkFoe(W.x, W.z, 12), a = t ? dAtan2(t.z - W.z, t.x - W.x) : p.facing, dmg = (W.dmg || 0) * 2 * COMBO.wall;
      for (const e of this.sigLaneFoes(W.x, W.z, a, 9, 6)) this.hitEnemy(e, dmg, { source: 'en1', chainEcho: true });
      this.enlFx('wallWave', { x: W.x, z: W.z, dir: a, len: 9 });
    }
    if (p.bellT > this.time && p.bellDmg > 0) {
      for (const e of this.sigRingFoes(p.x, p.z, 7)) this.hitEnemy(e, p.bellDmg * COMBO.toll, { source: 'en2', chainEcho: true });
      this.enlFx('bell', { x: p.x, z: p.z, r: 7, soft: true, pid });
    }
  },
  /** (castSig) her own three. */
  castShieldwork(slot, def, dmg, say) {
    const p = this.player, pid = this.cur.pid;
    p.castLock = 0.1;
    if (def.sig === 'sw_wheel') {
      const S = COMBO.wheel;
      this.swWheel({ slot, dmg: dmg * 0.5, n: 0 });
      this.delayed.push({ t: S.gap, kind: 'sw', what: 'wheel', pid, slot, dmg: dmg * 0.5, n: 1 });
      say('cast', { radius: S.r, secs: S.gap * 2 });
    } else if (def.sig === 'sw_orbit') {
      const S = COMBO.orbit;
      p.orbit = { slot, dmg, until: this.time + S.secs, ang: p.facing || 0, hit: {}, wide: 0 };
      for (const e of this.sigRingFoes(p.x, p.z, S.r)) { this.hitEnemy(e, dmg * S.first, { source: slot }); this.sigTaunt(e, 2); }
      say('cast', { radius: S.r, secs: S.secs });
    } else {
      const S = COMBO.grip; let n = 0;
      for (const e of this.sigRingFoes(p.x, p.z, S.r)) {
        this.hitEnemy(e, dmg, { source: slot }); this.sigTaunt(e, S.taunt); n++;
        if (e.dead || e.def.boss || e.def.heavy || e.def.dummy) continue;
        const a = dAtan2(e.z - p.z, e.x - p.x), L = p.radius + e.radius + 0.6 + (n % 3) * 0.4;
        this.stun(e, S.stun); e.kx = e.kz = 0;
        (this.sigPulled = this.sigPulled || []).push({ id: e.id, pid, slot, tx: p.x + dCos(a) * L, tz: p.z + dSin(a) * L, stop: 0.2 });
      }
      say('grip', { radius: S.r, n });
    }
  },
  swWheel(d) {
    const p = this.player, S = COMBO.wheel; if (p.dead) return;
    let n = 0;
    for (const e of this.sigRingFoes(p.x, p.z, S.r)) {
      this.hitEnemy(e, d.dmg, { source: d.slot, heavy: d.n === 1 }); n++;
      if (e.dead || e.def.boss || e.def.heavy || e.def.dummy) continue;
      const g = dist(e.x, e.z, p.x, p.z), k = Math.max(p.radius + e.radius + 0.5, g - S.pull);
      if (g > k) (this.sigPulled = this.sigPulled || []).push({ id: e.id, pid: this.cur.pid, slot: d.slot, tx: p.x + ((e.x - p.x) / g) * k, tz: p.z + ((e.z - p.z) / g) * k, stop: 0.2 });
    }
    this.emit('sig', { k: 'spin', slot: d.slot, sig: 'sw_wheel', x: p.x, z: p.z, radius: S.r, n: d.n, hits: n });
  },
  /** (the world's delayed blows) */
  swDelayed(d) {
    if (d.what === 'wheel') this.swWheel(d);
    else if (d.what === 'left') {
      for (const e of this.sigRingFoes(d.x, d.z, COMBO.fall.left)) { this.hitEnemy(e, d.dmg, { source: d.slot }); if (!e.dead && !e.def.boss && !e.def.dummy) this.stun(e, 0.4); }
      this.emit('sig', { k: 'left', slot: d.slot, sig: 'sw_wheel', x: d.x, z: d.z, radius: COMBO.fall.left });
    }
  },
  /** Each step: the shield goes round her. */
  orbitTick(dt) {
    const p = this.player, O = p && p.orbit; if (!O) return;
    const S = COMBO.orbit;
    if (p.dead || this.time >= O.until) { p.orbit = null; this.emit('sig', { k: 'catch', slot: O.slot, sig: 'bounce', x: p.x, z: p.z }); return; }
    O.ang += S.spin * dt; if (O.wide > 0) O.wide = Math.max(0, O.wide - dt * 2.4);
    const r = this.orbitR(O), x = p.x + dCos(O.ang) * r, z = p.z + dSin(O.ang) * r;
    for (const e of this.enemies) {
      if (e.dead || e.state === 'spawn' || e.ally || O.hit[e.id] > this.time || dist(e.x, e.z, x, z) > S.w + e.radius) continue;
      O.hit[e.id] = this.time + S.every; this.hitEnemy(e, O.dmg * S.share, { source: O.slot }); this.sigTaunt(e, 2);
      this.emit('sig', { k: 'hop', slot: O.slot, sig: 'bounce', x: e.x, z: e.z, soft: true });
    }
  },
  orbitR(O) { const S = COMBO.orbit; return S.r * 0.75 + (S.wide - S.r * 0.75) * (O.wide > 0 ? dSin(Math.min(1, O.wide) * Math.PI) : 0); },
  /** Q while it circles: out it goes, and everything within its reach is struck once. */
  orbitWide() {
    const p = this.player, O = p.orbit, S = COMBO.orbit; if (!O || O.wide > 0.3) return;
    O.wide = 1;
    for (const e of this.sigRingFoes(p.x, p.z, S.wide)) { this.hitEnemy(e, O.dmg * S.wideShare, { source: O.slot }); O.hit[e.id] = this.time + S.every; }
    this.emit('sig', { k: 'wide', slot: O.slot, sig: 'sw_orbit', x: p.x, z: p.z, radius: S.wide });
  },
  /** Q behind the raised shield (Brace): a shove, up to three, and the shield stays up between them; the third is the great one, and it comes down. */
  braceShove(x, z) {
    const p = this.player, B = p.sigBrace; if (!B || p.spec !== 'bulwark') return false;
    if (B.gap > this.time) return true;
    const S = COMBO.shove, n = B.n || 0, mult = 1 + 0.25 * B.stored, a = dist(x, z, p.x, p.z) > 0.1 ? dAtan2(z - p.z, x - p.x) : B.a, r = S.r[n];
    B.a = a; p.facing = a; B.n = n + 1; B.gap = this.time + S.gap; B.t = Math.max(B.t, 0.9);
    let hits = 0;
    for (const e of this.sigRingFoes(p.x, p.z, r)) {
      const d = dist(e.x, e.z, p.x, p.z), g = dAtan2(e.z - p.z, e.x - p.x) - a;
      if (d > e.radius + 0.9 && Math.abs(dAtan2(dSin(g), dCos(g))) > 1.15) continue;
      this.hitEnemy(e, B.dmg * mult * S.share[n], { source: B.slot, heavy: n === 2 }); this.sigTaunt(e, 3); hits++;
      if (e.dead || e.def.boss || e.def.heavy || e.def.dummy) continue;
      this.stun(e, n === 2 ? 0.9 : 0.4); e.kx = dCos(a) * (n === 2 ? 18 : 7); e.kz = dSin(a) * (n === 2 ? 18 : 7);
    }
    this.castSeq = (this.castSeq || 0) + 1; this.guardUp(COMBO.guard, COMBO.guardMost, COMBO.guardSecs);
    this.emit('sig', { k: 'strike', slot: B.slot, sig: 'brace', x: p.x, z: p.z, dir: a, arc: 2.3, radius: r, stored: B.stored, n: hits, shove: n + 1 });
    if (n === 2) { p.sigBrace = null; if (p.sigRe && p.sigRe.two === 'brace') p.sigRe = null; }
    return true;
  },
};
