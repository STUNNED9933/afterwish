// (2.93.0) The Grovekeeper, reworked. Ko Ko, 29 December 2026: "i realized groove keeper's q is just a summon, should have her own attacks and not purely reliant on her summons. also the small plants seem to do very little
// dmg during my boss fight, and attack so fast that the sounds get annoying. I think this class needs a rework on almost all of her skills."
//
// She strikes with the wood herself, and what she grows is large, and few, and strikes when she does:
//   Q  Briar Lash    three blows of her own: vines across everything before her, a row of thorns along the ground, one great root up from under them
//   A  Sentinel      an old tree-archer as tall as a house comes up where she aims (two stand at most). It looses one thorn as long as a spear, with every great root of hers; left alone, one now and then
//   E  Leaf on the Wind   and for three seconds the Sentinels loose with every Q, not only the third
//   S  Seed Pod      it drinks from her own blows now, and from every thorn her Sentinels loose
//   F  Snapjaw       a great leafy maw comes up under them and shuts; again, and it spits them where she points
//   Z  Uproot        both Sentinels leap to where she aims (and come up there, if they were not standing)
// W (Briar Wall), R (Wake the Elder), D (Heartwood), X, C and 3 stay. In her Limit Break the thorns that flew by themselves five times a second fly once a second, five times as hard.
import { dAtan2, dCos, dSin, dHypot } from './dmath.js';
import { unliftable } from './juggle.js';
import { GROVE } from './skywork.js';
const dist = (ax, az, bx, bz) => dHypot(ax - bx, az - bz), r2 = (v) => Math.round(v * 100) / 100;
export const WOOD = {
  sentinel: { max: 2, hp: 1.2, reach: 22, own: 3, after: 0.13, speed: 46, len: 24, width: 2, rise: 0.55, r: 3.8, mend: 0.4, alone: 0.7 },
  pod: { each: 3, great: 5, thorn: 2 }, // how much a Q, a great root and a Sentinel's thorn swell the pod
  maw: { reach: 12, r: 3.8, at: 0.2, bite: 0.55, hold: 1.7, most: 6, chew: 0.12, spit: 14, width: 3.4, out: 0.75, air: 0.8, speed: 26 },
  leap: { r: 4.6 },
};
export const LASH = {
  names: { type: 'cone', names: ['Briar Lash', 'Thorn Row', 'Great Root'], says: ['two vines, across everything before you', 'thorns break out along the ground, 14 m', 'one great root comes up under them, where you point'] },
  steps: [
    { mult: 0.5, castFx: 'vinelash' },
    { mult: 0.6, become: 'line', range: 14, width: 3.6, castFx: 'thornrow', icon: 'thorn_row' },
    { mult: 1.72, become: 'meteor', range: 15, radius: 5.4, delay: 0.24, stun: 0.5, fx2: 'greatroot', heavy: true, icon: 'antlers' },
  ],
};
export const groveworkMethods = {
  sentinels() { const pid = this.cur.pid; return (this.turrets || []).filter((t) => t.pid === pid && !t.dead); },
  /** What one thorn of a Sentinel's is worth: her A, at its level (in her Limit Break too, where the key is another). */
  thornDmg() { const p = this.player, d = (this.baseSkillDamage && this.baseSkillDamage('w')) || this.job3Dmg('w'); return d * (this.mods.turretDmg || 1) * (p.turretBuffT > 0 ? 1 + (p.turretBuffD || 0) : 1); },
  /** A: one comes up where she aims. A third sends the oldest home. */
  callSentinel(slot, x, z, at, dmg) {
    const p = this.player, S = WOOD.sentinel; p.castLock = 0.15; for (const t of this.sentinels()) t.hp = Math.min(t.maxHp, t.hp + t.maxHp * S.mend);
    this.placeTurret(at.x, at.z); let n = 0; for (const e of this.sigRingFoes(at.x, at.z, S.r)) { n++; this.hitEnemy(e, dmg * S.rise, { source: slot }); if (!e.dead && !unliftable(e)) this.launch(e, 0.7); }
    this.emit('cast', { slot, fx: 'turret', x: at.x, z: at.z, noMove: true, n });
  },
  /** (castAbility, once a Q went off) the grove strikes with her: at every great root, and with every blow while the leaves are still in the air. */
  groveQ(n, x, z) {
    const p = this.player, S = WOOD.sentinel; if (p.pod && this.time >= p.pod.from - 0.3) this.podFeed(n === 3 ? WOOD.pod.great : WOOD.pod.each, [[r2(p.x), r2(p.z)]]);
    if (n !== 3 && !(p.turretBuffT > 0)) return; const L = this.sentinels(); L.forEach((t, i) => this.delayed.push({ t: S.after + i * 0.07, kind: 'grove', k: 'loose', pid: this.cur.pid, id: t.id, x: r2(x), z: r2(z) }));
  },
  /** One great thorn, through everything between it and somewhere past its mark. */
  loose(t, x, z, share = 1) {
    const S = WOOD.sentinel; let best = null, bd = 1e9; for (const e of this.enemies) { if (e.dead || e.state === 'spawn' || e.ally) continue; if (dist(e.x, e.z, t.x, t.z) - e.radius > S.reach) continue; const d = dist(e.x, e.z, x, z) - e.radius - (e.def.boss ? 4 : 0); if (d < bd) { bd = d; best = e; } }
    if (!best) return false; const a = dAtan2(best.z - t.z, best.x - t.x), L = Math.min(S.len, dist(best.x, best.z, t.x, t.z) + 5), d = this.thornDmg() * share, twin = this.mods.turretTwin ? 1.35 : 1; t.facing = a; t.shotT = 0.3; t.next = S.own;
    const hits = this.sigLaneFoes(t.x, t.z, a, L, S.width * (this.mods.turretTwin ? 1.4 : 1)).map((e) => [e.id, dist(e.x, e.z, t.x, t.z) / S.speed]); for (const [id, w] of hits) this.delayed.push({ t: w, kind: 'grove', k: 'thorn', pid: this.cur.pid, id, dmg: d * twin });
    if (this.player.pod && dist(this.player.pod.x, this.player.pod.z, t.x, t.z) <= GROVE.pod.reachS) this.podFeed(WOOD.pod.thorn, [[t.x, t.z]]);
    this.emit('turretShot', { id: t.id, x: r2(t.x), z: r2(t.z), tx: r2(t.x + dCos(a) * L), tz: r2(t.z + dSin(a) * L), secs: r2(L / S.speed), twin: !!this.mods.turretTwin }); return true;
  },
  groveDelayed(d) {
    const p = this.player; if (p.dead) return;
    if (d.k === 'loose') { const t = this.turrets.find((o) => o.id === d.id); if (t && !t.dead) this.loose(t, d.x, d.z); }
    else if (d.k === 'thorn') { const e = this.enemyById(d.id); if (e && !e.dead) this.hitEnemy(e, d.dmg, { source: 'w', turret: true, heavy: true }); }
    else if (d.k === 'bite') this.mawBite(d);
    else if (d.k === 'land') { for (const id of d.ids) { const e = this.enemyById(id); if (e && !e.dead) { this.hitEnemy(e, d.dmg, { source: d.slot, heavy: true }); if (!e.dead && !unliftable(e)) this.launch(e, WOOD.maw.air); } } }
  },
  /** (newkits.js stepKits3) They stand and watch; left to themselves, a thorn every three seconds at the nearest, bosses first. */
  stepSentinels(dt) {
    const S = WOOD.sentinel; for (const t of this.sentinels()) { t.moving = false; if (t.fast > 0) t.fast = Math.max(0, t.fast - dt); if (t.hurtT > 0) t.hurtT -= dt; if (t.shotT > 0) t.shotT -= dt; t.next -= dt * (t.fast > 0 ? 1.6 : 1); if (t.next <= 0 && !this.loose(t, t.x, t.z, S.alone)) t.next = 0.25; }
  },
  // ---- S: the pod
  podFeed(n, from) { const p = this.player, P = p.pod, S = GROVE.pod; if (!P) return; P.n = Math.min(S.most, P.n + n); this.emit('sig', { k: 'feed', slot: P.slot, sig: 'pod', x: P.x, z: P.z, n: P.n, most: S.most, from: from || [] }); },
  // ---- F: Snapjaw
  castMaw(slot, x, z, a, dmg, say) {
    const p = this.player, S = WOOD.maw, d = Math.min(S.reach, dist(x, z, p.x, p.z)), at = this.clampToArena(p.x + dCos(a) * d, p.z + dSin(a) * d, 0.8); if (p.maw) this.mawSpit(null); p.facing = a; p.castLock = 0.14;
    this.delayed.push({ t: S.at, kind: 'grove', k: 'bite', pid: this.cur.pid, slot, x: r2(at.x), z: r2(at.z), dmg }); say('cast', { tx: r2(at.x), tz: r2(at.z), radius: S.r, at: S.at });
  },
  mawBite(d) {
    const p = this.player, S = WOOD.maw, ids = [], big = []; let n = 0; for (const e of this.sigRingFoes(d.x, d.z, S.r)) { n++; this.hitEnemy(e, d.dmg * S.bite, { source: d.slot, heavy: true }); if (e.dead) continue; if (unliftable(e)) big.push(e.id); else if (ids.length < S.most) ids.push(e.id); }
    this.emit('sig', { k: 'bite', slot: d.slot, sig: 'maw', x: d.x, z: d.z, radius: S.r, n, held: ids.length, secs: ids.length || big.length ? S.hold : 0 }); if (!ids.length && !big.length) return;
    p.maw = { slot: d.slot, dmg: d.dmg, x: d.x, z: d.z, ids, big, until: this.time + S.hold, next: this.time + 0.4 }; p.sigRe = { slot: d.slot, until: p.maw.until, maw: true }; this.mawHold();
  },
  mawHold() { const M = this.player.maw; M.ids.forEach((id, i) => { const e = this.enemyById(id); if (!e || e.dead) return; const b = i * 2.4, r = M.ids.length > 1 ? 0.5 : 0; e.x = e.px = M.x + dCos(b) * r; e.z = e.pz = M.z + dSin(b) * r; e.kx = e.kz = 0; e.stunT = Math.max(e.stunT || 0, 0.25); this.stun(e, 0.25); }); },
  /** (world.js, each step) it chews; and it does not wait for ever. What is too large to swallow is bitten where it stands. */
  mawStep() {
    const p = this.player, M = p.maw, S = WOOD.maw; if (!M) return; if (p.dead) { p.maw = null; return; } if (this.time >= M.until) { this.mawSpit(null); return; } this.mawHold(); if (this.time < M.next) return; M.next += 0.4;
    for (const id of [...M.ids, ...M.big]) { const e = this.enemyById(id); if (e && !e.dead && dist(e.x, e.z, M.x, M.z) <= S.r + 2 + e.radius) this.hitEnemy(e, M.dmg * S.chew, { source: M.slot }); } this.emit('sig', { k: 'chew', slot: M.slot, sig: 'maw', x: M.x, z: M.z });
  },
  /** Again: out they go, where she points, into whoever is there. */
  mawSpit(at) {
    const p = this.player, M = p.maw, S = WOOD.maw; if (!M) return false; p.maw = null; if (p.sigRe && p.sigRe.maw) p.sigRe = null; const t = at || this.rkFoe(M.x, M.z, 14) || { x: M.x + dCos(p.facing), z: M.z + dSin(p.facing) }, a = dist(t.x, t.z, M.x, M.z) > 0.3 ? dAtan2(t.z - M.z, t.x - M.x) : p.facing;
    const L = M.ids.map((id) => this.enemyById(id)).filter((e) => e && !e.dead), far = this.sigLaneFoes(M.x, M.z, a, S.spit, S.width).map((e) => e.id), end = this.clampToArena(M.x + dCos(a) * S.spit, M.z + dSin(a) * S.spit, 0.8), secs = S.spit / S.speed;
    for (const [i, e] of L.entries()) { e.stunT = Math.min(e.stunT || 0, 0.3); this.stun(e, secs + 0.3); const b = i * 2.4; (this.sigPulled = this.sigPulled || []).push({ id: e.id, pid: this.cur.pid, slot: M.slot, tx: end.x + dCos(b) * 0.9, tz: end.z + dSin(b) * 0.9, stop: 0.3, speed: S.speed }); }
    if (L.length || far.length) this.delayed.push({ t: secs * 0.75, kind: 'grove', k: 'land', pid: this.cur.pid, slot: M.slot, ids: [...new Set([...L.map((e) => e.id), ...far, ...M.big])], dmg: M.dmg * S.out * (1 + 0.08 * L.length) });
    this.emit('sig', { k: 'spit', slot: M.slot, sig: 'maw', x: M.x, z: M.z, dir: r2(a), len: S.spit, secs: r2(secs), n: L.length }); return true;
  },
  /** (world.js castPress) */
  groveAgain(slot, x, z) { const M = this.player.maw; return !!(M && M.slot === slot) && this.mawSpit({ x, z }); },
  /** Z: with fewer than two standing, the rest come up beside her first, and leap with the others. */
  sentinelsUp() { const p = this.player, max = Math.min(2, this.mods.turretMax || WOOD.sentinel.max); let n = this.sentinels().length; for (; n < max; n++) this.placeTurret(p.x + (n ? 1.6 : -1.6), p.z + 0.6); },
};
