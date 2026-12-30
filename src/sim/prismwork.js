// (2.83.0) The Frostbinder, reworked (docs/design/berserker-and-bosses.md, 29 December 2026). One idea: ice that stands, and what is thrown through it.
//
//   Q  Frost Lance  a lance; two side by side, parting; and the Glacier Spear, wide and long (it was the same lance, over and over)
//   W  Prism        a pillar of ice where she aims, three at once: a lance that meets one goes on from it as three, each at an enemy of its own; the Glacier Spear breaks it, and the pieces fly (it was a second, thinner lance)
import { dAtan2, dCos, dSin, dHypot } from './dmath.js';
const dist = (ax, az, bx, bz) => dHypot(ax - bx, az - bz), r2 = (v) => Math.round(v * 100) / 100;
export const PRISM = { reach: 13, most: 1, secs: 10, r: 3.2, rise: 0.9, near: 1, split: 14, width: 1.8, share: 0.4, frost: 1, beat: 0.09, burst: 4.4, breaks: 0.9, twin: 0.1, twinShare: 0.55 };
export const LANCES = {
  names: { type: 'lance', names: ['Frost Lance', 'Parting Lances', 'Glacier Spear'], says: ['a lance of ice', 'two side by side, parting as they fly', 'a spear of ice half as wide again and 34 m long, that breaks every Prism on its way'] },
  steps: [{ mult: 0.5 }, { mult: 0.56, twin: true }, { mult: 1.58, spear: true, rangeMult: 1.3, widthMult: 1.6, heavy: true }],
};
export const prismworkMethods = {
  /** One lance of ice from (x, z) the way `a`: everything on it struck. */
  iceLance(slot, x, z, a, len, w, dmg, def) {
    const cs = dCos(a), sn = dSin(a); let n = 0;
    for (const e of this.enemies) { if (e.dead || e.state === 'spawn' || e.ally) continue; const rx = e.x - x, rz = e.z - z, u = rx * cs + rz * sn; if (u < -e.radius || u > len + e.radius || Math.abs(rz * cs - rx * sn) > w / 2 + e.radius) continue; n++; this.applyHit2(e, dmg, slot, def, x, z); }
    return n;
  },
  // ---- Q
  /** (forms.js 'lance', once it is measured) Her Q as a string, and what her Prisms make of it. True: done. */
  lanceStep(slot, def, a, len, w, dmg, ldef) {
    const p = this.player; if (slot !== 'q' || !def.qStep || p.spec !== 'frostbinder') return false; const turns = def.twin ? [-PRISM.twin, PRISM.twin] : [0], met = new Set(), idef = def.twin ? Object.assign({}, ldef, { frost: Math.max(1, Math.ceil((ldef.frost || 0) / 2)) }) : ldef; // (whoever both strike has as much Hoarfrost as from one)
    for (const t of turns) { this.iceLance(slot, p.x, p.z, a + t, len, w, dmg * (def.twin ? PRISM.twinShare : 1), idef); this.emit('cast', { slot, fx: 'frostlance', x: p.x, z: p.z, dir: a + t, range: len, width: w, big: !!def.spear, twin: t ? 1 : undefined }); if (def.spear) for (const e of [...this.enemies]) if (this.isBlock(e)) { const rx = e.x - p.x, rz = e.z - p.z, u = rx * dCos(a) + rz * dSin(a); if (u > 0 && u < len && Math.abs(rz * dCos(a) - rx * dSin(a)) < w / 2 + e.radius) this.blockSend({ id: e.id, x: e.x, z: e.z, a, len: 9, dmg: dmg * 0.5, slot }); } /* (2.89.0) sim/rimework.js: it sends on what is frozen */ this.prismMeet(slot, p.x, p.z, a + t, len, w, dmg * (def.twin ? PRISM.twinShare : 1), ldef, met, !!def.spear, 0); }
    return true;
  },
  /** What a lance does at the Prisms on its way: they split it, or (the Glacier Spear) it breaks them. */
  prismMeet(slot, x, z, a, len, w, dmg, def, met, spear, depth) {
    const p = this.player, L = p.prisms; if (!L || !L.length) return; const cs = dCos(a), sn = dSin(a);
    for (const P of [...L]) {
      const rx = P.x - x, rz = P.z - z, u = rx * cs + rz * sn; if (met.has(P.id) || u < 0.2 || u > len + 0.5 || Math.abs(rz * cs - rx * sn) > w / 2 + PRISM.near) continue; met.add(P.id);
      if (spear) this.prismBreak(P, slot, dmg); else this.delayed.push({ t: PRISM.beat, kind: 'prismSplit', pid: this.cur.pid, slot, x: P.x, z: P.z, a, dmg, def, met, depth });
    }
  },
  prismSplit(d) {
    const near = this.enemies.filter((e) => !e.dead && e.state !== 'spawn' && !e.ally && dist(e.x, e.z, d.x, d.z) <= PRISM.split).sort((u, v) => dist(u.x, u.z, d.x, d.z) - dist(v.x, v.z, d.x, d.z)), ways = [];
    for (const e of near) { if (ways.length === 3) break; const a = dAtan2(e.z - d.z, e.x - d.x); if (ways.every((b) => { let q = a - b; while (q > Math.PI) q -= 2 * Math.PI; while (q < -Math.PI) q += 2 * Math.PI; return Math.abs(q) > 0.3; })) ways.push(a); }
    for (const o of [0.5, -0.5, 0]) if (ways.length < 3) ways.push(d.a + o);
    const def = Object.assign({}, d.def, { frost: PRISM.frost }), hit = new Set(); // (whoever two of the three would strike is struck by one)
    for (const a of ways) {
      const cs = dCos(a), sn = dSin(a); for (const e of near) { if (hit.has(e.id) || e.dead) continue; const rx = e.x - d.x, rz = e.z - d.z, u = rx * cs + rz * sn; if (u < -e.radius || Math.abs(rz * cs - rx * sn) > PRISM.width / 2 + e.radius) continue; hit.add(e.id); this.applyHit2(e, d.dmg * PRISM.share, d.slot, def, d.x, d.z); }
      if (d.depth < 2) this.prismMeet(d.slot, d.x, d.z, a, PRISM.split, PRISM.width, d.dmg, d.def, d.met, false, d.depth + 1);
    }
    this.emit('sig', { k: 'split', slot: 'c', sig: 'prism', x: d.x, z: d.z, ways: ways.map(r2), len: PRISM.split });
  },
  // ---- W
  castPrism(slot, x, z, a, dmg, say) {
    const p = this.player, d = Math.min(PRISM.reach, Math.max(1.5, dist(x, z, p.x, p.z))), to = this.clampToArena(p.x + dCos(a) * d, p.z + dSin(a) * d, 0.8), P = { id: this.nextId++, slot, dmg, x: r2(to.x), z: r2(to.z), until: this.time + PRISM.secs }; p.facing = a; p.castLock = 0.12;
    if (p.prisms && p.prisms.length >= PRISM.most) this.prismBreak(p.prisms[0], slot, 0); (p.prisms || (p.prisms = [])).push(P); p.sigRe = { slot, until: P.until, prism: true };
    for (const e of this.sigRingFoes(P.x, P.z, PRISM.r)) { this.hitEnemy(e, dmg * PRISM.rise, { source: slot }); if (!e.dead) { this.addFrost(e, 1); this.stun(e, 0.5); if (this.evoOn(slot, 'binding')) this.iceBlock(e, 1.5, slot); } }
    say('cast', { dir: a, id: P.id, tx: P.x, tz: P.z, secs: PRISM.secs, radius: PRISM.r });
  },
  /** It breaks: `dmg` 0, only its own. */
  prismBreak(P, slot, dmg) {
    const p = this.player; p.prisms = (p.prisms || []).filter((q) => q !== P); if (p.sigRe && p.sigRe.prism) p.sigRe = null; const at = [r2(P.x), r2(P.z)];
    for (const e of this.sigRingFoes(at[0], at[1], PRISM.burst)) { this.hitEnemy(e, Math.max(P.dmg * 0.6, dmg * PRISM.breaks), { source: dmg ? slot : P.slot, sigEcho: true, heavy: true }); if (!e.dead) this.addFrost(e, 2); }
    this.cwLight('shatter'); this.emit('sig', { k: 'break', slot: P.slot, sig: 'prism', id: P.id, x: at[0], z: at[1], radius: PRISM.burst });
  },
  prismStep() {
    const p = this.player; if (p.dead) { p.prisms = null; return; } for (const P of [...p.prisms]) if (this.time >= P.until) this.prismBreak(P, P.slot, 0); if (!p.prisms.length) p.prisms = null;
  },
};
