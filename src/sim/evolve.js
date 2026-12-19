// (2.8.0) Evolutions (docs/design/kits-8-strings-evolve.md, section 4). Ko Ko, 19 December 2026: "Job advancements should
// lead to better skills and skill evolutions ... must have diversity in skills that lets players experience new things";
// and "some skills should be able to cause unique effects" (not more damage, not faster). Lost Ark's tiers, as he chose:
// each skill has a tier that opens with each Job Advancement (I with the 2nd Job, II with the 3rd, III with the 4th); in
// each tier you pick one of two, and change your picks freely outside a fight. Every option changes what the skill does
// (test/kits8.test.mjs fails one that only changes numbers); the two of a tier are sideways, each better somewhere.
//
// A hero's picks: player.evo = { slot: [tier I id, tier II id, tier III id] } (saved; an old save has none). An option
// works only while its tier is open and the skill is the one it was made for (`skill`: a subclass's own skill on that
// key has its own evolutions, or none yet).
//
// The Archer's are first (her Tripline and Bank Shot: sim/archerkit.js reads them with `this.evoOn(slot, id)`).

export const EVO_TABS = ['j2', 'j3', 'j4'];
export const EVO_TIER_NAME = ['I', 'II', 'III'];
export const EVO_TIER_JOB = ['2nd Job', '3rd Job', '4th Job'];
/** How long after the last blow, cast or hurt a hero is out of the fight and may change a pick. */
export const EVO_CALM = 5;

/** Each class's evolutions, by key slot: the skill they belong to (by name), and a list of options per tier. */
export const EVOLVE = {
  archer: {
    x: {
      skill: 'Tripline',
      tiers: [
        [
          { id: 'stakes', name: 'Two Stakes', text: 'Press again while the rope is out to loose a second arrow: the rope is strung between the two arrows instead, a trap line that stands for 6 seconds and trips any enemy that crosses it (each once every 1.5 seconds). No snap back.', behaviour: ['second arrow', 'standing trap line'] },
          { id: 'through', name: 'Through and Into', text: 'The arrow goes through every enemy on its line, tripping each as it passes, and sticks only in wood or stone (or the ground at 20 m). The snap back always pulls you to it.', behaviour: ['pierces', 'sticks only in terrain'] },
        ],
        [
          { id: 'drag', name: 'Drag Line', text: 'The snap back drags every enemy the rope tripped to your feet as well (a boss holds its ground).', behaviour: ['drags the tripped'] },
          { id: 'volley', name: 'Snap Volley', text: 'As the rope snaps back, an arrow flies at every enemy it tripped that still stands within 20 m, for 60% of Tripline.', behaviour: ['arrow at each tripped'] },
        ],
      ],
    },
    c: {
      skill: 'Bank Shot',
      tiers: [
        [
          { id: 'splinter', name: 'Splinters', text: 'Wood and stone it strikes burst into splinters: everything within 3 m of each rebound is struck for half (the map\'s edge does not splinter).', behaviour: ['bursts at each rebound'] },
          { id: 'home', name: 'Homecoming', text: 'At the end of its path the arrow flies home to you in a straight line, through everything between, as hard as its last leg. Catching it gives 2.5 seconds back.', behaviour: ['returns to you'] },
        ],
        [
          { id: 'armour', name: 'Off the Armour', text: 'It rebounds off bosses and heavy enemies as off a wall (striking them as it turns): in a big fight there is always something to bank off.', behaviour: ['rebounds off big enemies'] },
          { id: 'echo', name: 'Echo Path', text: 'A moment later a second arrow runs the whole path backwards, from its end to you, for half: what stepped into it since is caught too.', behaviour: ['retraces in reverse'] },
        ],
      ],
    },
  },
};

/** This hero's evolutions for `slot` (its class's, for the skill on that key now), or null. */
export function evoFor(cls, slot, def) {
  const E = EVOLVE[cls] && EVOLVE[cls][slot];
  return E && def && def.name === E.skill ? E : null;
}
/** An option by id in a slot's evolutions: { tier, opt }. */
export function evoOption(E, id) {
  if (!E) return null;
  for (let t = 0; t < E.tiers.length; t++) { const o = E.tiers[t].find((x) => x.id === id); if (o) return { tier: t, opt: o }; }
  return null;
}
/** A save's picks, cleaned: only known options, in their own tier. */
export function cleanEvo(cls, evo) {
  const out = {};
  if (!evo || typeof evo !== 'object') return out;
  for (const [slot, picks] of Object.entries(evo)) {
    const E = EVOLVE[cls] && EVOLVE[cls][slot];
    if (!E || !Array.isArray(picks)) continue;
    const row = E.tiers.map((opts, t) => (opts.some((o) => o.id === picks[t]) ? picks[t] : null));
    if (row.some(Boolean)) out[slot] = row;
  }
  return out;
}

export const evolveMethods = {
  /** Is tier `t` (0, 1, 2) open: its Job Advancement taken? */
  evoTierOpen(t) { return !!EVO_TABS[t] && this.tabOpen(EVO_TABS[t]); },
  /** Is option `id` picked for `slot`, its tier open, and the skill on the key the one it belongs to? */
  evoOn(slot, id) {
    const p = this.player, row = p && p.evo && p.evo[slot];
    if (!row) return false;
    const E = evoFor(this.cls, slot, this.kit && this.kit[slot]), o = evoOption(E, id);
    return !!(o && row[o.tier] === id && this.evoTierOpen(o.tier));
  },
  /** Out of the fight (nothing cast, struck or suffered for a few seconds): picks may change. */
  evoCalm() {
    const p = this.player;
    return !p.combatAt || this.time - p.combatAt >= EVO_CALM;
  },
  /** Command: pick (or, with id null, clear) a tier's option for a slot. */
  evolve(slot, tier, id) {
    const p = this.player, def = this.kit && this.kit[slot], E = evoFor(this.cls, slot, def);
    const t = tier | 0;
    if (!E || t < 0 || t >= E.tiers.length) return this.emit('evoNo', { why: 'none' });
    if (!this.evoTierOpen(t)) return this.emit('evoNo', { why: 'locked', tier: t });
    if (id != null && !E.tiers[t].some((o) => o.id === id)) return this.emit('evoNo', { why: 'none' });
    const row = (p.evo && p.evo[slot]) || [];
    if ((row[t] || null) === (id || null)) return;
    if (row[t] && !this.evoCalm()) return this.emit('evoNo', { why: 'fight' }); // the first pick of a tier may be made anywhere; a change, out of the fight
    const next = E.tiers.map((_, k) => (k === t ? id || null : row[k] || null));
    p.evo = Object.assign({}, p.evo, { [slot]: next });
    if (!next.some(Boolean)) { const { [slot]: _gone, ...rest } = p.evo; p.evo = rest; }
    this.emit('evolved', { slot, tier: t, id: id || null, name: id ? evoOption(E, id).opt.name : null, skill: E.skill });
  },
  /** How many open tiers have no pick yet (for the skill page's badge and the nudge). */
  evoToPick() {
    const p = this.player, out = [];
    const E0 = EVOLVE[this.cls] || {};
    for (const slot of Object.keys(E0)) {
      const E = evoFor(this.cls, slot, this.kit && this.kit[slot]);
      if (!E) continue;
      E.tiers.forEach((_, t) => { if (this.evoTierOpen(t) && !(p.evo && p.evo[slot] && p.evo[slot][t])) out.push({ slot, tier: t }); });
    }
    return out;
  },
};
