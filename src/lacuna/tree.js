// (0.99.37) The talent web: one great web of passive talents shared by both paths (after Path of Exile's passive
// tree), the Berserker starting on its west side, the Sharpshooter on its east. Small nodes are a little of
// something; notables (named) are more, or change a skill; keystones (at the edge) change the rules. A node can be
// taken when it touches one you have; one point each, a point a level. The web is generated here, the same for
// everyone (no randomness but a fixed seed), and `compile` turns a set of nodes into the numbers the sim uses: the
// browser and the server both call it, and the server checks a set is honest (`valid`).
import { makeRng } from '../sim/rng.js';
import { pointsAt } from './levels.js';

/**
 * What a talent can give (the sim reads these; all additive, 0.1 = 10%):
 *   hp mana regen life dmg melee proj area crit critMult aspd cdr leech armour move jump air hopCap kicks
 *   cleaveArc skyStun whirlCost oathLeech fork bounce rollFar pour markLen pierce stillDmg bloodDmg
 * and keystones' flags: key.<name>
 */
export const STAT_TEXT = {
  hp: (v) => `${pct(v)} maximum health`,
  mana: (v) => `${pct(v)} maximum mana`,
  regen: (v) => `${pct(v)} mana regeneration`,
  life: (v) => `${pct(v)} health regained while out of combat`,
  dmg: (v) => `${pct(v)} damage`,
  melee: (v) => `${pct(v)} damage with sword and fists (Cleave, Skyfall, Whirlwind)`,
  proj: (v) => `${pct(v)} damage with arrows`,
  area: (v) => `${pct(v)} area of Cleave, Skyfall and Whirlwind`,
  crit: (v) => `${pct(v)} chance to strike critically (x1.5)`,
  critMult: (v) => `${pct(v)} critical damage`,
  aspd: (v) => `${pct(v)} attack speed`,
  cdr: (v) => `${pct(v)} ability haste (faster cooldowns)`,
  leech: (v) => `${pct(v)} of damage dealt regained as health`,
  armour: (v) => `${pct(v)} less damage taken`,
  move: (v) => `${pct(v)} movement speed`,
  jump: (v) => `${pct(v)} jump height`,
  air: (v) => `${pct(v)} damage while in the air`,
  hopCap: (v) => `bunny hops build to ${pct(v)} more speed`,
  kicks: (v) => `+${v} wall kick before landing`,
  cleaveArc: (v) => `Cleave sweeps ${pct(v)} wider`,
  skyStun: (v) => `Skyfall stuns ${pct(v)} longer`,
  whirlCost: (v) => `Whirlwind's beats cost ${pct(v)} less`,
  oathLeech: (v) => `Crimson Oath heals ${pct(v)} more of its damage`,
  fork: (v) => `your Shots split: +${v} arrow${v > 1 ? 's' : ''} either side (each a third as strong)`,
  bounce: (v) => `Ricochet glances +${v} more time${v > 1 ? 's' : ''}`,
  rollFar: (v) => `Evasive Roll goes ${pct(v)} further`,
  pour: (v) => `Deadeye takes in mana ${pct(v)} faster`,
  markLen: (v) => `Deadeye's Mark lasts ${pct(v)} longer`,
  pierce: (v) => `${pct(v)} chance for an arrow to fly on through what it hits`,
  stillDmg: (v) => `${pct(v)} damage when you have stood still a moment`,
  bloodDmg: (v) => `${pct(v)} damage while Bloodied`,
};
const pct = (v) => `${v > 0 ? '+' : ''}${Math.round(v * 100)}%`;

/** The keystones: rules that change how you play. */
// (1.4.3) every keystone leads with offence (crit, critical damage, ability haste, attack speed, damage); what it
// used to be about (a third jump, Blood Magic, Dervish...) stays, as its bonus; the drawbacks are smaller
export const KEYSTONES = {
  // (1.5.15) no keystone takes anything away now: each is a strong offence, and a rule that is only good
  featherfall: { name: 'Featherfall', text: ['+15% chance to strike critically', '+40% critical damage', 'Bonus: a third jump in the air'], mods: { crit: 0.15, critMult: 0.4 } },
  momentum: { name: 'Momentum', text: ['+20% attack speed', '+1% damage for every 2% you move faster than a run (up to +40%)', 'Bonus: bunny hops lose their speed half as fast'], mods: { aspd: 0.2 } },
  skyborn: { name: 'Skyborn', text: ['+45% damage while in the air', '+50% critical damage', '+10% damage'], mods: { critMult: 0.5, dmg: 0.1 } },
  glass: { name: 'Keen Edge', text: ['+40% damage', '+12% chance to strike critically', '+30% critical damage'], mods: { dmg: 0.4, crit: 0.12, critMult: 0.3 } },
  unbreakable: { name: 'Unbreakable', text: ['+25% damage', '+12% ability haste', 'Bonus: 15% less damage taken'], mods: { dmg: 0.25, cdr: 0.12, armour: 0.15 } },
  bloodMagic: { name: 'Blood Magic', text: ['+30% ability haste', '+20% damage', 'Bonus: short of mana, a skill takes the rest from your health (never below a tenth)'], mods: { cdr: 0.3, dmg: 0.2 } },
  vampire: { name: 'Vampiric', text: ['+45% critical damage', '+10% chance to strike critically', 'Bonus: regain 5% of all damage dealt as health'], mods: { critMult: 0.45, crit: 0.1, leech: 0.05 } },
  eagleEye: { name: 'Eagle Eye', text: ['+15% chance to strike critically', '+15% damage with arrows', 'Arrows fly 50% further', 'Long Watch twice as strong'], mods: { crit: 0.15, proj: 0.15 } },
  dervish: { name: 'Dervish', text: ['+25% attack speed', '+15% area', 'Bonus: Whirlwind\'s first second is free, and you can jump and slide while whirling'], mods: { aspd: 0.25, area: 0.15 } },
  patience: { name: 'Patience', text: ['+70% critical damage', 'Bonus: besides every third Shot, any Shot after a second of not shooting is a crit'], mods: { critMult: 0.7 } },
};

// ---- themes: what a region's small nodes give, and its notables (name: mods)
const THEMES = {
  // (1.5.15) about half again as strong; the notables (the named ones, the ones to aim for) more so, and those whose
  // gift is not damage (health, mana, speed) bring some damage with them too
  // Berserker (west)
  blood: { side: 'w', small: [['hp', 0.06], ['leech', 0.006], ['bloodDmg', 0.07]], notables: { 'Open Veins': { bloodDmg: 0.25, leech: 0.015, melee: 0.06 }, 'Red Tide': { hp: 0.12, oathLeech: 0.4, melee: 0.08 }, 'Taste of Iron': { leech: 0.02, melee: 0.12 } } },
  fury: { side: 'w', small: [['melee', 0.07], ['aspd', 0.045]], notables: { 'Rage Unbound': { melee: 0.22, aspd: 0.06 }, 'Wide Arc': { cleaveArc: 0.5, melee: 0.1 }, 'Relentless': { aspd: 0.15, melee: 0.06 } } },
  quake: { side: 'w', small: [['area', 0.07], ['melee', 0.05]], notables: { 'Earthshaker': { area: 0.2, skyStun: 0.5, melee: 0.08 }, 'Falling Star': { cdr: 0.12, area: 0.08, melee: 0.08 }, 'Cratermaker': { melee: 0.16, area: 0.1 } } },
  tempest: { side: 'w', small: [['area', 0.06], ['aspd', 0.045], ['whirlCost', 0.07]], notables: { 'Eye of the Storm': { whirlCost: 0.35, area: 0.08, melee: 0.08 }, 'Spinning Steel': { melee: 0.15, whirlCost: 0.12 } } },
  iron: { side: 'w', small: [['armour', 0.03], ['hp', 0.06]], notables: { 'Iron Skin': { armour: 0.1, hp: 0.08, dmg: 0.08 }, 'Stand Fast': { armour: 0.07, life: 0.4, dmg: 0.08 } } },
  // Sharpshooter (east)
  precision: { side: 'e', small: [['crit', 0.03], ['critMult', 0.09]], notables: { 'Dead Centre': { crit: 0.08, critMult: 0.22 }, 'Killing Blow': { critMult: 0.45, crit: 0.03 }, 'Calm Hands': { crit: 0.06, stillDmg: 0.15 } } },
  fletching: { side: 'e', small: [['proj', 0.07], ['pierce', 0.05]], notables: { 'Split Shaft': { fork: 1, proj: 0.06 }, 'Barbed Heads': { proj: 0.2, pierce: 0.1 }, 'Long Shafts': { proj: 0.12, pierce: 0.15 } } },
  windrunner: { side: 'e', small: [['move', 0.03], ['aspd', 0.045]], notables: { 'Light Feet': { move: 0.08, rollFar: 0.4, dmg: 0.08 }, 'Quickdraw': { aspd: 0.16, proj: 0.06 } } },
  hunt: { side: 'e', small: [['proj', 0.06], ['pour', 0.09]], notables: { 'Hunter\'s Mark': { markLen: 0.6, proj: 0.1 }, 'Deep Breath': { pour: 0.4, mana: 0.08, proj: 0.08 }, 'Bank Shot': { bounce: 1, proj: 0.06 } } },
  stillness: { side: 'e', small: [['regen', 0.09], ['stillDmg', 0.06]], notables: { 'Patient Hunter': { stillDmg: 0.22, regen: 0.12 }, 'Settle': { regen: 0.25, mana: 0.08, stillDmg: 0.1 } } },
  // shared
  acrobat: { side: 'n', small: [['jump', 0.045], ['air', 0.06], ['move', 0.03]], notables: { 'Wall Runner': { kicks: 1, jump: 0.05, air: 0.12 }, 'Slipstream': { hopCap: 0.2, move: 0.04, dmg: 0.08 }, 'Death from Above': { air: 0.25, dmg: 0.05 }, 'Spring Heels': { jump: 0.15, air: 0.12 } } },
  vitality: { side: 's', small: [['hp', 0.07], ['life', 0.15]], notables: { 'Hale': { hp: 0.15, dmg: 0.08 }, 'Second Wind': { life: 0.8, hp: 0.06, dmg: 0.08 } } },
  mind: { side: 's', small: [['mana', 0.07], ['regen', 0.08], ['cdr', 0.035]], notables: { 'Clear Mind': { cdr: 0.12, regen: 0.12, dmg: 0.05 }, 'Deep Well': { mana: 0.2, dmg: 0.08 } } },
  ferocity: { side: 'c', small: [['dmg', 0.05]], notables: { 'Ferocity': { dmg: 0.15 }, 'Bloodlust': { dmg: 0.1, leech: 0.01 } } },
  focus: { side: 'c', small: [['cdr', 0.035], ['dmg', 0.03]], notables: { 'Focus': { cdr: 0.14, dmg: 0.06 } } },
};
/** (1.5.15) What a small node gives that is not damage (health, mana, speed, a jump...): +2% damage with it, so no point feels wasted. */
const UTILITY = new Set(['hp', 'mana', 'regen', 'life', 'armour', 'move', 'jump', 'leech', 'pour', 'whirlCost', 'pierce']);


/** Which themes sit where: by the angle of a region round the middle (west the Berserker's, east the Sharpshooter's). */
function themeAt(angle, ring) {
  // angle: 0 east, PI/2 south (screen y down), PI west, -PI/2 north
  const a = Math.atan2(Math.sin(angle), Math.cos(angle));
  const deg = (a * 180) / Math.PI;
  const w = ['blood', 'fury', 'quake', 'tempest', 'iron'], e = ['precision', 'fletching', 'windrunner', 'hunt', 'stillness'];
  if (deg > -55 && deg < 55) return e[(ring * 2 + Math.round((deg + 55) / 22)) % e.length];
  if (deg > 125 || deg < -125) return w[(ring * 2 + Math.round(((deg + 360) % 360 - 125) / 22)) % w.length];
  if (deg <= -55 && deg >= -125) return ring === 1 ? 'ferocity' : ring === 2 ? 'acrobat' : (deg < -90 ? 'acrobat' : 'focus');
  return ring === 1 ? 'focus' : ring === 2 ? 'vitality' : (deg > 90 ? 'mind' : 'vitality');
}

/** The web: nodes { id, x, y, kind, name, mods, key, side, theme, links:Set } and starts { warrior, archer }. */
function build() {
  const rng = makeRng(0x7a1e57);
  const nodes = [];
  const add = (n) => { n.id = nodes.length; n.links = new Set(); nodes.push(n); return n; };
  const link = (a, b) => { if (a !== b) { a.links.add(b.id); b.links.add(a.id); } };
  const smallOf = (theme) => {
    const t = THEMES[theme], [k, v] = t.small[Math.floor(rng() * t.small.length)];
    return { kind: 'small', mods: UTILITY.has(k) ? { [k]: v, dmg: 0.02 } : { [k]: v }, theme, side: t.side };
  };
  // the starts
  const sW = add({ kind: 'start', x: -3.4, y: 0, name: 'The Berserker', mods: {}, side: 'w', cls: 'warrior' });
  const sE = add({ kind: 'start', x: 3.4, y: 0, name: 'The Sharpshooter', mods: {}, side: 'e', cls: 'archer' });
  // regions on three rings round the middle
  const RINGS = [{ r: 8.6, n: 8 }, { r: 15.4, n: 14 }, { r: 22.4, n: 18 }];
  const regions = [];
  RINGS.forEach((R, ri) => {
    for (let i = 0; i < R.n; i++) {
      const ang = (i / R.n) * Math.PI * 2 + (ri % 2 ? Math.PI / R.n : 0);
      const cx = Math.cos(ang) * R.r, cy = Math.sin(ang) * R.r * 0.86;
      const theme = themeAt(ang, ri + 1);
      const T = THEMES[theme];
      const size = 6 + Math.floor(rng() * 3) + (ri === 2 ? 1 : 0);
      const ring = [];
      const rad = 1.55 + size * 0.08;
      for (let k = 0; k < size; k++) {
        const a = (k / size) * Math.PI * 2 + rng() * 0.3;
        ring.push(add({ ...smallOf(theme), x: cx + Math.cos(a) * rad, y: cy + Math.sin(a) * rad }));
      }
      for (let k = 0; k < size; k++) if (k < size - 1 || size > 6) link(ring[k], ring[(k + 1) % size]);
      // its notable(s): in the middle, reached from two sides
      const names = Object.keys(T.notables);
      const which = names[(i + ri) % names.length];
      const nb = add({ kind: 'notable', x: cx, y: cy, name: which, mods: T.notables[which], theme, side: T.side });
      link(nb, ring[0]); link(nb, ring[Math.floor(size / 2)]);
      if (ri > 0 && names.length > 1 && rng() < 0.55) {
        const other = names[(i + ri + 1) % names.length];
        const a = Math.atan2(cy, cx);
        const nb2 = add({ kind: 'notable', x: cx + Math.cos(a) * (rad + 1.1), y: cy + Math.sin(a) * (rad + 1.1), name: other, mods: T.notables[other], theme, side: T.side });
        const out = ring.reduce((p, q) => (Math.hypot(q.x - nb2.x, q.y - nb2.y) < Math.hypot(p.x - nb2.x, p.y - nb2.y) ? q : p));
        link(nb2, out);
      }
      regions.push({ ri, i, ang, cx, cy, ring, theme });
    }
  });
  // paths between regions: neighbours on a ring, and each to the nearest on the next ring in (through a node or two)
  const bridge = (A, B) => {
    let best = null, bd = Infinity;
    for (const a of A.ring) for (const b of B.ring) { const d = Math.hypot(a.x - b.x, a.y - b.y); if (d < bd) { bd = d; best = [a, b]; } }
    const [a, b] = best;
    const steps = Math.max(1, Math.min(3, Math.round(bd / 1.9) - 1));
    let prev = a;
    for (let k = 1; k <= steps; k++) {
      const t = k / (steps + 1);
      const theme = rng() < 0.5 ? A.theme : B.theme;
      const n = add({ ...smallOf(theme), kind: 'small', x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
      link(prev, n);
      prev = n;
    }
    link(prev, b);
  };
  for (let ri = 0; ri < RINGS.length; ri++) {
    const here = regions.filter((g) => g.ri === ri);
    for (let k = 0; k < here.length; k++) bridge(here[k], here[(k + 1) % here.length]);
    if (ri > 0) {
      const inner = regions.filter((g) => g.ri === ri - 1);
      for (const g of here) {
        const near = inner.reduce((p, q) => (Math.abs(Math.atan2(Math.sin(q.ang - g.ang), Math.cos(q.ang - g.ang))) < Math.abs(Math.atan2(Math.sin(p.ang - g.ang), Math.cos(p.ang - g.ang))) ? q : p));
        bridge(near, g);
      }
    }
  }
  // the starts reach into the first ring: the two regions on their side
  for (const [s, side] of [[sW, Math.PI], [sE, 0]]) {
    const first = regions.filter((g) => g.ri === 0).sort((p, q) => Math.abs(Math.atan2(Math.sin(p.ang - side), Math.cos(p.ang - side))) - Math.abs(Math.atan2(Math.sin(q.ang - side), Math.cos(q.ang - side)))).slice(0, 3);
    for (const g of first) {
      const b = g.ring.reduce((p, q) => (Math.hypot(q.x - s.x, q.y - s.y) < Math.hypot(p.x - s.x, p.y - s.y) ? q : p));
      const mid = add({ ...smallOf(g.theme), x: (s.x + b.x) / 2, y: (s.y + b.y) / 2 });
      link(s, mid); link(mid, b);
    }
  }
  // keystones: past the outer ring, each off one region
  const KEYS = [['featherfall', -Math.PI / 2], ['skyborn', -Math.PI / 2 - 0.55], ['momentum', -Math.PI / 2 + 0.55], ['glass', Math.PI / 2 - 0.4], ['unbreakable', Math.PI / 2 + 0.4], ['bloodMagic', Math.PI - 0.45], ['dervish', Math.PI + 0.45], ['vampire', Math.PI], ['eagleEye', 0.45], ['patience', -0.45]];
  for (const [key, ang] of KEYS) {
    const outer = regions.filter((g) => g.ri === 2).reduce((p, q) => (Math.abs(Math.atan2(Math.sin(q.ang - ang), Math.cos(q.ang - ang))) < Math.abs(Math.atan2(Math.sin(p.ang - ang), Math.cos(p.ang - ang))) ? q : p));
    const K = KEYSTONES[key];
    const kx = Math.cos(ang) * 27.6, ky = Math.sin(ang) * 27.6 * 0.86;
    const kn = add({ kind: 'keystone', x: kx, y: ky, name: K.name, key, mods: { ...(K.mods || {}) }, side: 'k' });
    const from = outer.ring.reduce((p, q) => (Math.hypot(q.x - kx, q.y - ky) < Math.hypot(p.x - kx, p.y - ky) ? q : p));
    const mid = add({ ...smallOf(outer.theme), x: (from.x + kx) / 2, y: (from.y + ky) / 2 });
    link(from, mid); link(mid, kn);
  }
  // nothing on top of anything else: nudge apart any two too close (a few passes)
  const room = (n) => (n.kind === 'small' ? 0.36 : n.kind === 'notable' ? 0.62 : 0.85);
  for (let pass = 0; pass < 12; pass++) {
    let moved = false;
    for (let i = 0; i < nodes.length; i++) for (let j = i + 1; j < nodes.length; j++) {
      const a = nodes[i], b = nodes[j], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1e-3, want = room(a) + room(b);
      if (d >= want) continue;
      const push = (want - d) / 2, ux = dx / d, uy = dy / d;
      const fa = a.kind === 'start' ? 0 : 1, fb = b.kind === 'start' ? 0 : 1;
      a.x -= ux * push * fa * (fb ? 1 : 2); a.y -= uy * push * fa * (fb ? 1 : 2);
      b.x += ux * push * fb * (fa ? 1 : 2); b.y += uy * push * fb * (fa ? 1 : 2);
      moved = true;
    }
    if (!moved) break;
  }
  return { nodes, starts: { warrior: sW.id, archer: sE.id } };
}

export const WEB = build();

/** Everything a node gives, written out (for its tooltip). */
export function describe(n) {
  if (n.kind === 'keystone') return KEYSTONES[n.key].text;
  if (n.kind === 'start') return [n.cls === 'warrior' ? 'Where the Berserker begins' : 'Where the Sharpshooter begins'];
  return Object.entries(n.mods).map(([k, v]) => (STAT_TEXT[k] ? STAT_TEXT[k](v) : `${k} ${v}`));
}

/** Can `ids` (allocated, without the start) be a hero's at `level` on `cls`'s start: few enough, and all joined up? */
export function valid(ids, cls, level) {
  const start = WEB.starts[cls];
  if (start === undefined) return ids.length === 0;
  if (ids.length > pointsAt(level)) return false;
  const have = new Set(ids);
  if (have.has(start) || ids.some((i) => !WEB.nodes[i] || WEB.nodes[i].kind === 'start')) return false;
  const seen = new Set([start]), todo = [start];
  while (todo.length) for (const l of WEB.nodes[todo.pop()].links) if (have.has(l) && !seen.has(l)) { seen.add(l); todo.push(l); }
  return seen.size === have.size + 1;
}

/** The sum of what `ids` give: { mods, keys: Set }. */
export function compile(ids) {
  const mods = {}, keys = new Set();
  for (const i of ids) {
    const n = WEB.nodes[i];
    if (!n) continue;
    if (n.key) keys.add(n.key);
    for (const [k, v] of Object.entries(n.mods)) mods[k] = (mods[k] || 0) + v;
  }
  return { mods, keys };
}

/** The shortest way from what you have to node `to` (the nodes you would need to take), or null. */
export function pathTo(have, cls, to) {
  const start = WEB.starts[cls];
  const owned = new Set([start, ...have]);
  if (owned.has(to)) return [];
  const from = new Map(), todo = [...owned];
  const seen = new Set(owned);
  while (todo.length) {
    const c = todo.shift();
    for (const l of WEB.nodes[c].links) {
      if (seen.has(l) || WEB.nodes[l].kind === 'start') continue;
      seen.add(l);
      from.set(l, c);
      if (l === to) {
        const path = [];
        for (let x = to; !owned.has(x); x = from.get(x)) path.unshift(x);
        return path;
      }
      todo.push(l);
    }
  }
  return null;
}

/**
 * (1.4.2) Give back `id` and everything that hangs from it (what would no longer be joined to the start without it):
 * right-click any node you hold, not only the outermost, to cut the web back to there. What is left, and how many
 * went with it.
 */
export function refundFrom(have, cls, id) {
  const start = WEB.starts[cls];
  if (!have.includes(id) || id === start) return null;
  const keep = new Set(have.filter((i) => i !== id));
  const seen = new Set([start]), todo = [start];
  while (todo.length) for (const l of WEB.nodes[todo.pop()].links) if (keep.has(l) && !seen.has(l)) { seen.add(l); todo.push(l); }
  const left = have.filter((i) => seen.has(i));
  return { left, gone: have.length - left.length };
}

/** Whether `id` can be given back: what is left must still be joined to the start. */
export function canRefund(have, cls, id) {
  const rest = have.filter((i) => i !== id);
  return valid(rest, cls, 999);
}
