// (1.82) The Wishkin fights beside you. Ko Ko, 12 December 2026: "i would like the wishkin to do something rather than
// just cosmetic, maybe different modes where it can heal, deal damage or tank (like ffxiv chocobo) that can be leveled and
// geared". He chose: stances switched with one key, each acting on its own; its own levels (about 20, each noticeable, a
// choice in each stance every five); a collar, a charm and a bell of its own from bosses and elites; it fights everywhere.
//
//   Heal    every few seconds it mends whoever near you is hurt most (you, or a friend), and a big mend when you drop low
//   Attack  it strikes your target (or the nearest foe near you), every so often
//   Guard   it takes a share of every blow aimed at you into its Ward, until the Ward breaks and it catches its breath
//
// (1.83) Ko Ko: yes to foes really chasing it. In a fight, a Guarding Wishkin steps out between you and the nearest foe,
// and the ordinary foes within 7 m of it turn on it: they chase it, wind up at it and strike its Ward with their whole
// blow (softened by your armour), not you. You still stand in their swings if you stand where they land. When its
// Ward breaks it comes back to you and they come for you again. Bosses keep their eyes on you (their fights are built
// round you); against them Guard is the share it takes. kinBody is what a held foe aims at (world.js, stepEnemies).
//
// It acts only while it is out (a companion shape chosen, not looking plain) and you are in a fight. Its own EXP comes
// from the foes it sees you down. Nothing here can be bought.
import { RARITIES } from './items.js';
import { companionOf } from './companions.js';
import { dHypot, dExp, dLog2, dAtan2, dCos, dSin } from './dmath.js';
const dist = (ax, az, bx, bz) => dHypot(ax - bx, az - bz);

export const KIN = {
  maxLv: 20,
  xp: { kill: 1, elite: 5, rare: 12, boss: 40 },
  // (1.100) mana: a mend restores this share as much of the hero's mana as of its health (Ko Ko: "heal mana too
  // (make it feel way more valuable, but not restore too much)"); manaAt: with nobody hurt, it mends mana alone once
  // the hero's has fallen below this
  heal: { every: 3, base: 0.02, perLv: 0.0025, range: 8, low: 0.35, lowMult: 3, lowCd: 20, mana: 0.4, manaAt: 0.9 },
  attack: { every: 1.4, base: 0.25, perLv: 0.03, range: 9 },
  guard: { share: 0.15, perLv: 0.0075, ward: 0.5, wardPerLv: 0.05, regen: 0.05, broken: 10, toll: 6, tollR: 5,
    call: 7, hold: 1.2, step: 2.2, speed: 9, body: 0.45, reach: 9 }, // (1.83) it holds foes within `call` m of it
  // (1.84) where it goes in a fight: Attack runs to its foe and circles it (striking once it is within `bite` of its
  // edge), Heal flies to whoever it looks after and hovers on their far side from the foes; never more than `leash` m
  // from you. Out of a fight it is yours to wander round you (the picture: renderer.js syncPets).
  // (1.100) Ko Ko: "the pet stays too close to the player, maybe you can extend its leash range": the leash was 12 m
  // and Heal hovered 1.4 m from whoever it looks after
  move: { attack: 11, heal: 9, bite: 1.8, ring: 0.9, orbit: 0.7, beside: 2.6, leash: 18 },
  fight: 12, // a foe this near you (or a blow in the last 4 s) is a fight
  // (1.100) Ko Ko: "Make toggling between different companion modes (heal, dps, guard) only work 5 seconds out of
  // combat (prevent unfun metas of constant swaping)": seconds since the last blow given or taken
  swapRest: 5,
  bag: 12,
  drop: { boss: 0.25, rare: 0.15, elite: 0.04 },
};
/** EXP from one level to the next: about 14 000 in all to the top, a few evenings of play. */
export const kinXpTo = (lv) => Math.round(25 * dExp(1.45 * dLog2(lv) * 0.6931471805599453)); // 25 x lv^1.45 (deterministic maths)

// (1.84) Ko Ko: "can u add visual clearity to show what mode the wishkin is in? (dps, heal or tank)". Each stance has the
// colour players already know for its role (damage red, healer green, tank blue) and an icon drawn the same everywhere:
// on the Wishkin itself (a badge over it and an aura under it), on its chip, in its tab. `path` is a 24 x 24 SVG path.
export const STANCES = {
  heal: { name: 'Heal', role: 'healer', color: 0x5fe08e, css: '#5fe08e', path: 'M9.5 3h5v6.5H21v5h-6.5V21h-5v-6.5H3v-5h6.5z', icon: '✚', text: 'Mends whoever near you is hurt most every few seconds, and a big mend when you fall below a third.' },
  attack: { name: 'Attack', role: 'damage', color: 0xff6a55, css: '#ff6a55', path: 'M21 3v3.6L10.7 16.9l-3.6-3.6L17.4 3zM4.4 14.2l1.5-1.5 5.4 5.4-1.5 1.5zM6.4 16.2l1.5 1.5-3.6 3.6L2.8 19.8z', icon: '✦', text: 'Strikes your target (or the nearest foe near you) every so often.' },
  guard: { name: 'Guard', role: 'tank', color: 0x62a8ff, css: '#62a8ff', path: 'M12 2l8.5 3.2v6.3c0 5.3-3.6 9.4-8.5 10.9-4.9-1.5-8.5-5.6-8.5-10.9V5.2z', icon: '⛨', text: 'Steps out in front of you and draws the foes near it: they strike its Ward instead of you. Bosses keep their eyes on you, but it takes a share of their blows.' },
};
export const STANCE_IDS = Object.keys(STANCES);
export const KIN_TIERS = [5, 10, 15, 20];
/** One choice in each stance at levels 5, 10, 15 and 20: each sideways, never both. */
export const KIN_PICKS = {
  heal: {
    5: [{ id: 'quick', name: 'Quick Mend', text: 'Mends 30% more often, each a little smaller (-15%).' }, { id: 'deep', name: 'Deep Mend', text: 'Each mend is 40% bigger, 30% less often.' }],
    10: [{ id: 'shared', name: 'Shared Light', text: 'Each mend also heals everyone else within 6 m of the one mended, for half.' }, { id: 'cleanse', name: 'Cleansing', text: 'Each mend also clears slows and chill.' }],
    15: [{ id: 'breath', name: 'Second Breath', text: 'The big mend also gives a shield of 10% of your health.' }, { id: 'lifeline', name: 'Lifeline', text: 'The big mend comes back 40% sooner.' }],
    20: [{ id: 'well', name: 'Wishwell', text: 'Every fifth mend is three times as big.' }, { id: 'glow', name: 'Steady Glow', text: 'While it is mending, you heal 0.5% of your health every second too.' }],
  },
  attack: {
    5: [{ id: 'quick', name: 'Quick Paws', text: 'Strikes 30% more often, each a little lighter (-15%).' }, { id: 'heavy', name: 'Heavy Paws', text: 'Each strike is 40% harder, 30% less often.' }],
    10: [{ id: 'pounce', name: 'Pounce', text: 'Every fifth strike lands on everything within 3 m of its target.' }, { id: 'harry', name: 'Harry', text: 'Its strikes mark the foe: you deal 6% more to it for 4 seconds.' }],
    15: [{ id: 'keen', name: 'Keen Eye', text: 'Its strikes can crit, with your chance and your crit damage.' }, { id: 'rend', name: 'Rend', text: 'Its strikes leave a bleed of 30% of the strike over 3 seconds.' }],
    20: [{ id: 'frenzy', name: 'Answer', text: 'When you parry, it strikes three times at once.' }, { id: 'hunter', name: 'Hunter', text: 'It goes for the foe near you with the least health left.' }],
  },
  guard: {
    5: [{ id: 'fur', name: 'Thick Fur', text: 'Its Ward holds 40% more.' }, { id: 'quick', name: 'Quick to Rise', text: 'A broken Ward is back in 5 seconds, not 10.' }],
    10: [{ id: 'bell', name: 'Bell', text: 'Every 6 seconds in a fight it rings: foes within 5 m of you are slowed 30% for 2 seconds.' }, { id: 'thorns', name: 'Thorns', text: 'A foe whose blow it takes is struck back for 30% of what it took.' }],
    15: [{ id: 'firm', name: 'Stand Firm', text: 'It takes 8% more of every blow.' }, { id: 'rally', name: 'Rally', text: 'When its Ward breaks, you get a shield of 15% of your health.' }],
    20: [{ id: 'guardian', name: 'Guardian', text: 'It takes blows aimed at friends within 6 m of you too.' }, { id: 'last', name: 'Last Stand', text: 'Once a map, a blow that would fell you it takes whole.' }],
  },
};

// ---- its gear: a collar, a charm and a bell
export const KIN_SLOTS = ['collar', 'charm', 'bell'];
export const KIN_SLOT_NAMES = { collar: 'Collar', charm: 'Charm', bell: 'Bell' };
export const KIN_STATS = {
  power: { name: 'Bite', text: (v) => `+${v}% Attack stance damage` },
  mend: { name: 'Warmth', text: (v) => `+${v}% Heal stance mending` },
  ward: { name: 'Fur', text: (v) => `+${v}% Guard stance Ward` },
  haste: { name: 'Pace', text: (v) => `it acts ${v}% more often` },
  soak: { name: 'Shelter', text: (v) => `Guard takes +${v}% of each blow` },
};
const SLOT_STATS = { collar: ['power', 'ward'], charm: ['mend', 'haste'], bell: ['soak', 'haste', 'power', 'mend', 'ward'] };
const MAIN = [3, 5, 8, 11, 15, 20, 26]; // a piece's first line, by rarity (0 Common ... 6 Immortal)
const SOAK_K = 0.4; // Shelter is a smaller number (points of the share)
const NAMES = { collar: ['Ribbon', 'Collar', 'Band'], charm: ['Charm', 'Token', 'Trinket'], bell: ['Bell', 'Chime', 'Tinkle'] };
const ADJ = ['Plain', 'Sturdy', 'Starlit', 'Moonspun', 'Wishwoven', 'Old Light', 'Everbright'];

/** A piece of Wishkin gear, rolled: { slot, r (rarity), lv, stats, name, kin: true }. */
export function rollKinItem(rng, level, minRarity = 0) {
  const slot = KIN_SLOTS[Math.floor(rng() * KIN_SLOTS.length)];
  let r = 0;
  const roll = rng();
  if (roll < 0.02) r = 5; else if (roll < 0.08) r = 4; else if (roll < 0.2) r = 3; else if (roll < 0.42) r = 2; else if (roll < 0.7) r = 1;
  r = Math.max(r, minRarity);
  const pool = SLOT_STATS[slot].slice();
  const stats = {};
  const lines = r >= 4 ? 3 : r >= 2 ? 2 : 1;
  for (let i = 0; i < lines && pool.length; i++) {
    const k = i === 0 ? pool.splice(Math.floor(rng() * 2), 1)[0] : pool.splice(Math.floor(rng() * pool.length), 1)[0];
    const v = MAIN[r] * (i === 0 ? 1 : 0.5) * (k === 'soak' ? SOAK_K : 1) * (0.85 + rng() * 0.3);
    stats[k] = Math.max(1, Math.round(v));
  }
  const name = `${ADJ[r]} ${NAMES[slot][Math.floor(rng() * NAMES[slot].length)]}`;
  return { kin: true, slot, r, lv: Math.max(1, Math.round(level || 1)), stats, name };
}
const cleanItem = (it) => {
  if (!it || typeof it !== 'object' || !KIN_SLOTS.includes(it.slot)) return null;
  const stats = {};
  for (const k in it.stats || {}) if (KIN_STATS[k]) stats[k] = Math.max(0, Math.min(60, Math.round(Number(it.stats[k]) || 0)));
  return { kin: true, slot: it.slot, r: Math.max(0, Math.min(6, Math.floor(Number(it.r) || 0))), lv: Math.max(1, Math.min(200, Math.floor(Number(it.lv) || 1))), stats, name: String(it.name || 'Charm').slice(0, 40) };
};
/** The Wishkin's record from a save, cleaned. */
export function cleanKin(raw) {
  const out = { lv: 1, xp: 0, stance: null, picks: { heal: {}, attack: {}, guard: {} }, gear: {}, bag: [] };
  if (!raw || typeof raw !== 'object') return out;
  out.lv = Math.max(1, Math.min(KIN.maxLv, Math.floor(Number(raw.lv) || 1)));
  out.xp = Math.max(0, Math.floor(Number(raw.xp) || 0));
  out.stance = STANCES[raw.stance] ? raw.stance : null;
  for (const s of STANCE_IDS) for (const t of KIN_TIERS) { const v = raw.picks && raw.picks[s] && raw.picks[s][t]; if (v === 0 || v === 1) out.picks[s][t] = v; }
  for (const sl of KIN_SLOTS) { const it = cleanItem(raw.gear && raw.gear[sl]); if (it && it.slot === sl) out.gear[sl] = it; }
  if (Array.isArray(raw.bag)) out.bag = raw.bag.map(cleanItem).filter(Boolean).slice(0, KIN.bag);
  return out;
}
/** What its gear adds, summed: { power, mend, ward, haste, soak } (percent; soak in points of the share). */
export function kinGear(k) {
  const s = { power: 0, mend: 0, ward: 0, haste: 0, soak: 0 };
  for (const sl of KIN_SLOTS) { const it = k && k.gear && k.gear[sl]; if (it) for (const st in it.stats) s[st] = (s[st] || 0) + it.stats[st]; }
  return s;
}
/** The choice made in this stance at this tier (its id), if its level has reached it. */
export function kinPick(k, stance, tier) {
  if (!k || (k.lv || 1) < tier) return null;
  const v = k.picks && k.picks[stance] && k.picks[stance][tier];
  return v === 0 || v === 1 ? KIN_PICKS[stance][tier][v].id : null;
}
const has = (k, stance, id) => KIN_TIERS.some((t) => kinPick(k, stance, t) === id);

/** The numbers its stance works with now (for the sim and for its card). */
export function kinNumbers(k, maxHp = 1) {
  const g = kinGear(k), lv = (k && k.lv) || 1, haste = 1 + g.haste / 100;
  const H = KIN.heal, A = KIN.attack, G = KIN.guard;
  let healEvery = H.every, healPct = (H.base + H.perLv * lv) * (1 + g.mend / 100);
  if (has(k, 'heal', 'quick')) { healEvery /= 1.3; healPct *= 0.85; }
  if (has(k, 'heal', 'deep')) { healEvery *= 1.3; healPct *= 1.4; }
  let hitEvery = A.every, hitK = (A.base + A.perLv * lv) * (1 + g.power / 100);
  if (has(k, 'attack', 'quick')) { hitEvery /= 1.3; hitK *= 0.85; }
  if (has(k, 'attack', 'heavy')) { hitEvery *= 1.3; hitK *= 1.4; }
  const share = Math.min(0.6, G.share + G.perLv * lv + g.soak / 100 + (has(k, 'guard', 'firm') ? 0.08 : 0));
  const ward = maxHp * (G.ward + G.wardPerLv * lv) * (1 + g.ward / 100) * (has(k, 'guard', 'fur') ? 1.4 : 1);
  return {
    healEvery: healEvery / haste, healPct, lowCd: H.lowCd * (has(k, 'heal', 'lifeline') ? 0.6 : 1),
    hitEvery: hitEvery / haste, hitK, share, ward, broken: has(k, 'guard', 'quick') ? 5 : G.broken,
  };
}

export const kinMethods = {
  /** The Wishkin is out, met, and this is a place it can fight. */
  kinOut(p = this.player) {
    return !!(p && p.wishkin && p.kin && companionOf(p) && this.mode === 'explore' && !p.dead);
  },
  /** (killEnemy) a foe it saw you down: its EXP, and now and then a piece of its gear. */
  kinKill(e) {
    const p = this.player;
    if (!this.kinOut(p) || !e || e.tide || (e.def && e.def.summon)) return;
    const k = p.kin, X = KIN.xp;
    const got = e.def.boss ? X.boss : e.rare ? X.rare : e.elite ? X.elite : X.kill;
    if (k.lv < KIN.maxLv) {
      k.xp += got;
      while (k.lv < KIN.maxLv && k.xp >= kinXpTo(k.lv)) {
        k.xp -= kinXpTo(k.lv);
        k.lv++;
        const tier = KIN_TIERS.includes(k.lv) ? k.lv : null;
        this.emit('kinLevel', { lv: k.lv, tier, x: p.x, z: p.z });
      }
      if (k.lv >= KIN.maxLv) k.xp = 0;
    }
    const chance = e.def.boss ? KIN.drop.boss : e.rare ? KIN.drop.rare : e.elite ? KIN.drop.elite : 0;
    if (chance > 0 && this.rng() < chance) {
      const it = rollKinItem(() => this.rng(), e.level || p.level, e.def.boss ? 2 : e.rare ? 1 : 0);
      if (k.bag.length < KIN.bag) { k.bag.push(it); this.emit('kinDrop', { item: it, x: e.x, z: e.z }); }
      else this.emit('kinDrop', { item: it, full: true, x: e.x, z: e.z });
    }
  },
  /** Each step, for each hero: its stance at work. */
  kinStep(dt) {
    const p = this.player;
    if (!this.kinOut(p) || !p.kin.stance) { if (p.kinWard != null && !(p.kin && p.kin.stance === 'guard')) p.kinWard = null; if (p.kinX != null) this.kinLetGo(p); return; }
    const k = p.kin, N = kinNumbers(k, p.stats.maxHp);
    const near = this.enemies.some((e) => !e.dead && !e.ally && !(e.def && e.def.dummy && !this.practice) && dist(e.x, e.z, p.x, p.z) < KIN.fight);
    const fight = near || this.time - (p.combatAt ?? -99) < 4;
    if (p.kinLowCd > 0) p.kinLowCd -= dt;
    if (k.stance === 'guard') {
      if (p.kinWard == null) p.kinWard = N.ward;
      if (p.kinBroken > 0) { p.kinBroken -= dt; if (p.kinBroken <= 0) { p.kinBroken = 0; p.kinWard = N.ward; this.emit('kinAct', { kind: 'ward', pid: this.cur.pid, x: p.x, z: p.z }); } }
      else if (!fight) p.kinWard = Math.min(N.ward, p.kinWard + N.ward * KIN.guard.regen * dt);
      else p.kinWard = Math.min(N.ward, p.kinWard);
      if (fight && !(p.kinBroken > 0)) this.kinGuardMove(p, dt); // (1.83) out in front, drawing the foes near it
      else if (p.kinX != null) this.kinLetGo(p);
      if (fight && has(k, 'guard', 'bell')) {
        p.kinTollT = (p.kinTollT || 0) - dt;
        if (p.kinTollT <= 0) {
          p.kinTollT = KIN.guard.toll;
          let n = 0;
          for (const e of this.enemies) if (!e.dead && !e.ally && dist(e.x, e.z, p.x, p.z) < KIN.guard.tollR) { e.slowT = Math.max(e.slowT || 0, 2); e.slow = Math.max(e.slow || 0, 0.3); n++; }
          if (n) this.emit('kinAct', { kind: 'toll', pid: this.cur.pid, x: p.x, z: p.z, r: KIN.guard.tollR });
        }
      }
      return;
    }
    p.kinWard = null;
    if (!fight) { if (p.kinX != null) this.kinLetGo(p); p.kinT = Math.min(p.kinT || 0, 0.5); return; }
    p.kinT = (p.kinT || 0) - dt;
    if (k.stance === 'heal') {
      this.kinHealMove(p, dt); // (1.84) to whoever it looks after
      if (has(k, 'heal', 'glow')) this.healPlayer(p.stats.maxHp * 0.005 * dt, false);
      if (p.hp < p.stats.maxHp * KIN.heal.low && !(p.kinLowCd > 0)) {
        // the big mend
        p.kinLowCd = N.lowCd;
        this.kinMend(p, this.cur, N.healPct * KIN.heal.lowMult, true);
        if (has(k, 'heal', 'breath')) { p.j3shield = Math.max(p.j3shield || 0, p.stats.maxHp * 0.1); p.j3shieldT = Math.max(p.j3shieldT || 0, 6); }
        return;
      }
      if (p.kinT > 0) return;
      p.kinT = N.healEvery;
      // whoever near you is hurt most: you, or a friend
      let who = this.cur, low = p.hp / p.stats.maxHp;
      for (const h of this.heroes) {
        const q = h.player;
        if (h === this.cur || q.dead || dist(q.x, q.z, p.x, p.z) > KIN.heal.range) continue;
        if (q.hp / q.stats.maxHp < low - 0.02) { low = q.hp / q.stats.maxHp; who = h; }
      }
      if (low >= 0.999) {
        // nobody hurt: it waits, unless your mana has run down ((1.100) a mend for mana alone)
        if ((p.mp || 0) < (p.stats.maxMp || 0) * KIN.heal.manaAt) { this.kinMana(p, N.healPct); this.emit('kinAct', { kind: 'mend', mana: true, pid: this.cur.pid, x: p.x, z: p.z, tx: p.x, tz: p.z }); return; }
        p.kinT = 0.4;
        return;
      }
      p.kinMends = (p.kinMends || 0) + 1;
      const big = has(k, 'heal', 'well') && p.kinMends % 5 === 0;
      this.kinMend(p, who, N.healPct * (big ? 3 : 1), big);
      return;
    }
    if (k.stance === 'attack') {
      // (1.84) it runs to its foe and circles it, and strikes once it is there
      const tgt = this.kinTarget(p, has(k, 'attack', 'hunter'));
      if (!tgt) { if (p.kinX != null) this.kinLetGo(p); p.kinT = Math.max(p.kinT, 0.3); return; }
      const M = KIN.move, r = (tgt.radius || 0.6) + M.ring;
      const fx = p.kinX != null ? p.kinX : p.x, fz = p.kinX != null ? p.kinZ : p.z;
      const ang = dAtan2(fz - tgt.z, fx - tgt.x) + M.orbit * dt;
      this.kinGo(p, tgt.x + dCos(ang) * r, tgt.z + dSin(ang) * r, M.attack, dt, tgt);
      if (p.kinT > 0 || dist(p.kinX, p.kinZ, tgt.x, tgt.z) > (tgt.radius || 0.6) + M.bite) return;
      p.kinT = N.hitEvery;
      p.kinHits = (p.kinHits || 0) + 1;
      this.kinStrike(p, tgt, N.hitK, has(k, 'attack', 'pounce') && p.kinHits % 5 === 0);
    }
  },
  /** (1.84) It flies toward (tx, tz), never more than the leash from you, and looks at `face` (a foe or a friend). */
  kinGo(p, tx, tz, speed, dt, face = null) {
    const M = KIN.move;
    const lx = tx - p.x, lz = tz - p.z, ll = dHypot(lx, lz);
    if (ll > M.leash) { tx = p.x + (lx / ll) * M.leash; tz = p.z + (lz / ll) * M.leash; }
    const c = this.clampToArena(tx, tz, KIN.guard.body);
    if (p.kinX == null) { p.kinX = p.x; p.kinZ = p.z; }
    p.kinPX = p.kinX; p.kinPZ = p.kinZ;
    const dx = c.x - p.kinX, dz = c.z - p.kinZ, dd = dHypot(dx, dz), step = speed * dt;
    if (dd <= step || dd > 20) { p.kinX = c.x; p.kinZ = c.z; } else { p.kinX += (dx / dd) * step; p.kinZ += (dz / dd) * step; }
    if (face) { p.kinFX = Math.round(face.x * 10) / 10; p.kinFZ = Math.round(face.z * 10) / 10; } else p.kinFX = p.kinFZ = null;
  },
  /** (1.84) Heal: beside whoever near you is hurt most (you, if no one), on their far side from the nearest foe. */
  kinHealMove(p, dt) {
    const M = KIN.move;
    let who = p, low = p.hp / p.stats.maxHp;
    for (const h of this.heroes) {
      const q = h.player;
      if (h === this.cur || q.dead || dist(q.x, q.z, p.x, p.z) > KIN.heal.range) continue;
      if (q.hp / q.stats.maxHp < low - 0.02) { low = q.hp / q.stats.maxHp; who = q; }
    }
    let foe = null, fd = 14;
    for (const e of this.enemies) { if (e.dead || e.ally || e.hidden) continue; const d = dist(e.x, e.z, who.x, who.z); if (d < fd) { fd = d; foe = e; } }
    const sway = 0.6 * dSin(this.time * 0.8);
    const base = foe ? dAtan2(who.z - foe.z, who.x - foe.x) : this.time * M.orbit;
    const a = base + sway;
    this.kinGo(p, who.x + dCos(a) * M.beside, who.z + dSin(a) * M.beside, M.heal, dt, who === p ? (foe || null) : who);
  },
  /** A foe near you to strike: your own target if it is near, else the nearest (or, Hunter, the weakest). */
  kinTarget(p, weakest = false) {
    const R = KIN.attack.range;
    const mine = p.targetId != null ? this.enemies.find((e) => e.id === p.targetId && !e.dead && !e.ally) : null;
    if (mine && dist(mine.x, mine.z, p.x, p.z) < R && !weakest) return mine;
    let best = null, bv = Infinity;
    for (const e of this.enemies) {
      if (e.dead || e.ally || e.hp <= 0 || (e.def && e.def.dummy && !this.practice) || e.hidden) continue;
      const d = dist(e.x, e.z, p.x, p.z);
      if (d > R) continue;
      const v = weakest ? e.hp / e.maxHp : d;
      if (v < bv) { bv = v; best = e; }
    }
    return best;
  },
  /** A strike at `e`: a share of your attack damage (never a skill: no chain, no signature). */
  kinStrike(p, e, k, pounce = false) {
    const kin = p.kin;
    const crit = has(kin, 'attack', 'keen');
    const dmg = p.stats.ad * k;
    const hit = (o, mult) => {
      this.hitEnemy(o, dmg * mult, { source: 'kin', canCrit: crit, chainEcho: true, sigEcho: true, kin: true });
      if (has(kin, 'attack', 'harry') && !o.dead) { o.kinHarryT = 4; o.kinHarryPid = this.cur.pid; }
      if (has(kin, 'attack', 'rend') && !o.dead) { o.kinBleed = { pid: this.cur.pid, per: (dmg * mult * 0.3) / 3, t: 3, tick: 1 }; }
    };
    hit(e, 1);
    const pts = [];
    if (pounce) for (const o of this.enemies) if (o !== e && !o.dead && !o.ally && dist(o.x, o.z, e.x, e.z) < 3) { hit(o, 1); pts.push([Math.round(o.x * 10) / 10, Math.round(o.z * 10) / 10]); }
    this.emit('kinAct', { kind: pounce ? 'pounce' : 'strike', pid: this.cur.pid, x: p.x, z: p.z, tx: e.x, tz: e.z, pts });
  },
  /** A mend on hero `h` (a share of their health), with the picks that go with it. */
  kinMend(p, h, pct, big = false) {
    const kin = p.kin;
    const heal = (hh, k) => this.as(hh, () => { const q = this.player; this.healPlayer(q.stats.maxHp * pct * k, true); this.kinMana(q, pct * k); if (has(kin, 'heal', 'cleanse')) { q.slowT = 0; q.chillT = 0; } }); // (1.100) and mana
    heal(h, 1);
    const at = h.player;
    if (has(kin, 'heal', 'shared')) for (const o of this.heroes) if (o !== h && !o.player.dead && dist(o.player.x, o.player.z, at.x, at.z) < 6) heal(o, 0.5);
    this.emit('kinAct', { kind: big ? 'bigmend' : 'mend', pid: this.cur.pid, x: p.x, z: p.z, tx: at.x, tz: at.z });
  },
  /** (1.100) A mend's mana: KIN.heal.mana of the share of health it mends, of this hero's most mana. Returns what came back. */
  kinMana(q, pct) {
    const max = q.stats.maxMp || 0, was = q.mp || 0;
    if (!(max > 0) || was >= max || q.dead) return 0;
    q.mp = Math.min(max, was + max * pct * KIN.heal.mana);
    return q.mp - was;
  },
  /** (takeDamage) Guard: its share of a blow aimed at you, into its Ward. Returns what is left for you. */
  kinSoak(dmg, src, p = this.player, lethal = false) {
    if (!this.kinOut(p) || p.kin.stance !== 'guard' || !(dmg > 0) || p.kinBroken > 0) return dmg;
    const k = p.kin, N = kinNumbers(k, p.stats.maxHp);
    if (p.kinWard == null) p.kinWard = N.ward;
    if (lethal && has(k, 'guard', 'last') && !p.kinLast) {
      // Last Stand: once a map, the blow that would fell you, whole
      p.kinLast = true;
      this.emit('kinAct', { kind: 'last', pid: this.cur.pid, x: p.x, z: p.z });
      return 0;
    }
    const take = Math.min(p.kinWard, dmg * N.share);
    if (!(take > 0)) return dmg;
    this.kinWardTake(p, take, src, N);
    return dmg - take;
  },
  /** Into its Ward: Thorns, and the Ward breaking (it comes back to you, and the foes it held come for you). */
  kinWardTake(p, take, src, N = kinNumbers(p.kin, p.stats.maxHp)) {
    const k = p.kin;
    const at = p.kinX != null ? { x: p.kinX, z: p.kinZ } : p;
    p.kinWard -= take;
    if (has(k, 'guard', 'thorns') && src && !src.dead && this.enemies.includes(src)) this.hitEnemy(src, take * 0.3, { source: 'kin', canCrit: false, chainEcho: true, sigEcho: true, kin: true });
    if (p.kinWard <= 0.5) {
      p.kinWard = 0;
      p.kinBroken = N.broken;
      if (has(k, 'guard', 'rally')) { p.j3shield = Math.max(p.j3shield || 0, p.stats.maxHp * 0.15); p.j3shieldT = Math.max(p.j3shieldT || 0, 6); }
      this.emit('kinAct', { kind: 'broken', pid: this.cur.pid, x: at.x, z: at.z });
      if (p.kinX != null) this.kinLetGo(p);
    } else if (this.time - (p.kinSoakAt || -9) > 0.6) { p.kinSoakAt = this.time; this.emit('kinAct', { kind: 'soak', pid: this.cur.pid, x: at.x, z: at.z }); }
  },
  /** (1.83) Can a Guarding Wishkin hold this foe? Ordinary foes, elites and Storied ones in a fight; never a boss. */
  kinCanHold(e) {
    if (!e || e.dead || e.ally || !(e.hp > 0) || e.hidden || e.trial || e.tide || e.qThief || e.wyrmId || e.riftGuardian || e.remnant || e.offerT > 0) return false;
    const d = e.def || {};
    if (d.boss || d.dummy || d.thief || d.still) return false;
    if (e.state === 'spawn' || e.state === 'waiting' || e.returning) return false;
    return !!(e.aggro || !e.home);
  },
  /** (1.83) In a fight it steps out between you and the nearest foe it can hold, and calls the foes near it. */
  kinGuardMove(p, dt) {
    const G = KIN.guard, h = this.cur, pid = h.pid;
    let foe = null, fd = G.reach;
    for (const e of this.enemies) {
      if (!this.kinCanHold(e)) continue;
      const d = dist(e.x, e.z, p.x, p.z);
      if (d < fd) { fd = d; foe = e; }
    }
    if (!foe) { if (p.kinX != null) this.kinLetGo(p); return; }
    const u = fd || 1, out = Math.min(G.step, Math.max(0.8, fd - (foe.radius || 0.6) - 0.9));
    const c = this.clampToArena(p.x + ((foe.x - p.x) / u) * out, p.z + ((foe.z - p.z) / u) * out, G.body);
    if (p.kinX == null) { p.kinX = p.x; p.kinZ = p.z; }
    p.kinPX = p.kinX; p.kinPZ = p.kinZ;
    const dx = c.x - p.kinX, dz = c.z - p.kinZ, dd = dHypot(dx, dz), step = G.speed * dt;
    if (dd <= step || dd > 12) { p.kinX = c.x; p.kinZ = c.z; } else { p.kinX += (dx / dd) * step; p.kinZ += (dz / dd) * step; }
    p.kinFX = Math.round(foe.x * 10) / 10; p.kinFZ = Math.round(foe.z * 10) / 10; // (1.84) it faces the foe
    const b = h.kinBody || (h.kinBody = { kin: true, pid, radius: G.body, dead: false });
    b.pid = pid; b.x = p.kinX; b.z = p.kinZ; b.px = p.kinPX; b.pz = p.kinPZ;
    let got = 0;
    for (const e of this.enemies) {
      if (!this.kinCanHold(e) || (e.kinOn != null && e.kinOn !== pid)) continue;
      if (dist(e.x, e.z, p.kinX, p.kinZ) > G.call) continue;
      if (e.kinOn !== pid) got++;
      e.kinOn = pid;
      e.kinOnT = G.hold;
    }
    if (got && this.time - (p.kinCallAt ?? -9) > 1.5) { p.kinCallAt = this.time; this.emit('kinAct', { kind: 'call', pid, x: p.kinX, z: p.kinZ, r: G.call, n: got }); }
  },
  /** (1.83) It comes back to your side, and every foe it held is free. */
  kinLetGo(p) {
    const pid = this.cur.pid;
    for (const e of this.enemies) if (e.kinOn === pid) { e.kinOn = null; e.kinOnT = 0; }
    p.kinX = p.kinZ = p.kinPX = p.kinPZ = p.kinFX = p.kinFZ = null;
  },
  /** (1.83, stepEnemies) The hero whose Wishkin holds this foe, if it still does (else the foe is let go). */
  kinHolder(e) {
    const h = e.kinOn != null ? this.heroByPid(e.kinOn) : null;
    const q = h && h.player;
    if (!q || q.dead || q.kinX == null || q.kinBroken > 0 || !q.kin || q.kin.stance !== 'guard' || !(e.kinOnT > 0) || !h.kinBody || !this.kinCanHold(e)) {
      e.kinOn = null;
      e.kinOnT = 0;
      return null;
    }
    return h;
  },
  /** (1.83) A held foe's blow on the Wishkin itself (as its hero): the whole blow, softened by the hero's armour. */
  kinBlow(src, raw, dealt) {
    const p = this.player;
    if (!this.kinOut(p) || !p.kin || p.kin.stance !== 'guard' || p.kinBroken > 0 || !(raw > 0)) return;
    const N = kinNumbers(p.kin, p.stats.maxHp);
    if (p.kinWard == null) p.kinWard = N.ward;
    this.kinWardTake(p, Math.min(p.kinWard, dealt), src, N);
  },
  /** Guardian: a blow at a friend within 6 m of a Guarding Wishkin's hero, shared too. */
  kinGuardian(dmg, src) {
    const me = this.cur;
    for (const h of this.heroes) {
      if (h === me || !this.sameSide(h, me) || h.player.dead || !h.player.kin || h.player.kin.stance !== 'guard' || !has(h.player.kin, 'guard', 'guardian')) continue; // (1.87) a friend's: not a stranger's
      if (dist(h.player.x, h.player.z, this.player.x, this.player.z) > 6) continue;
      let left = dmg;
      this.as(h, () => { left = this.kinSoak(dmg, src); });
      return left;
    }
    return dmg;
  },
  /** (the parry) Answer: it strikes three times at once. */
  kinParry(src) {
    const p = this.player;
    if (!this.kinOut(p) || p.kin.stance !== 'attack' || !has(p.kin, 'attack', 'frenzy')) return;
    const e = src && !src.dead ? src : this.kinTarget(p);
    if (!e) return;
    const N = kinNumbers(p.kin, p.stats.maxHp);
    for (let i = 0; i < 3 && !e.dead; i++) this.kinStrike(p, e, N.hitK, false);
  },
  /** (each step, per foe) Rend's bleed, and Harry's mark running out. */
  kinFoeStep(e, dt) {
    if (e.kinHarryT > 0) e.kinHarryT -= dt;
    const b = e.kinBleed;
    if (!b) return;
    b.t -= dt;
    b.tick -= dt;
    if (b.tick <= 0 && !e.dead) {
      b.tick += 1;
      const h = this.heroByPid(b.pid);
      if (h) this.as(h, () => this.hitEnemy(e, b.per, { source: 'kin', dot: true, canCrit: false, chainEcho: true, sigEcho: true, kin: true }));
    }
    if (b.t <= 0) e.kinBleed = null;
  },
  /** Commands. */
  kinSetStance(stance) {
    const p = this.player;
    if (!p.wishkin || !p.kin) return;
    const next = stance === 'next' ? STANCE_IDS[(STANCE_IDS.indexOf(p.kin.stance) + 1) % (STANCE_IDS.length + 1)] || null : STANCES[stance] ? stance : null;
    if (p.kin.stance === next) return;
    // (1.100) not in a fight, nor for KIN.swapRest seconds after one (a town, the Practice Yard and its first stance: any time)
    const since = this.time - (p.combatAt ?? -1e9);
    if (since < KIN.swapRest && p.kin.stance && !this.practice && !this.inTown(p)) return void this.emit('kinBusy', { wait: Math.ceil(KIN.swapRest - since), x: p.x, z: p.z });
    if (p.kinX != null) this.kinLetGo(p);
    p.kin.stance = next;
    p.kinWard = null; p.kinBroken = 0; p.kinT = 0.5;
    this.emit('kinStance', { stance: next, x: p.x, z: p.z });
  },
  kinChoose(stance, tier, i) {
    const p = this.player, k = p.kin;
    if (!k || !KIN_PICKS[stance] || !KIN_PICKS[stance][tier] || !(i === 0 || i === 1)) return;
    if (k.lv < tier) return this.emit('kinNo', { why: `Your Wishkin chooses this at level ${tier}.` });
    if (this.time - (p.combatAt ?? -99) < 3) return this.emit('kinNo', { why: 'Not in a fight.' });
    k.picks[stance][tier] = i;
    p.kinWard = null;
    this.emit('kinPicked', { stance, tier, name: KIN_PICKS[stance][tier][i].name });
  },
  kinEquip(i) {
    const k = this.player.kin;
    const it = k && k.bag[i];
    if (!it) return;
    k.bag.splice(i, 1);
    if (k.gear[it.slot]) k.bag.push(k.gear[it.slot]);
    k.gear[it.slot] = it;
    this.player.kinWard = null;
    this.emit('kinGearOn', { slot: it.slot, name: it.name });
  },
  kinUnequip(slot) {
    const k = this.player.kin;
    if (!k || !k.gear[slot] || k.bag.length >= KIN.bag) return;
    k.bag.push(k.gear[slot]);
    delete k.gear[slot];
    this.player.kinWard = null;
  },
  kinDiscard(i) {
    const k = this.player.kin;
    if (!k || !k.bag[i]) return;
    const it = k.bag.splice(i, 1)[0];
    const dust = 1 + it.r * 2; // a little Wishdust for what it lets go
    this.player.dust = (this.player.dust || 0) + dust;
    this.emit('kinLetGo', { name: it.name, dust });
  },
};
export { RARITIES as KIN_RARITIES };
