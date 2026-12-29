// (1.76) Skill Awakenings. From the list Ko Ko agreed on (10 December 2026): "Skill Awakenings: each skill awakens
// after a tracked feat, changing what it does". Four for each subclass: Q, W and E, and the form (R) as it begins.
//
// A feat is counted as you play: Q and W by the enemies they strike, E by the times you use it, R by the times your
// form begins. When the count is reached the skill awakens for good (kept through rebirth, as every unlock is), and
// from then on it does something it did not: it leaps, pulls, leaves a trail, shields, opens enemies up, gives itself
// back on a kill... Until a skill awakens, its tooltip names the Awakening and the feat, not what it becomes.
// The Practice Yard switches them all on to try.
import { on, M_AWAKEN } from './menderpaths.js';
import { dHypot, dAtan2, dCos, dSin } from './dmath.js';

const dist = (ax, az, bx, bz) => dHypot(ax - bx, az - bz);
const r1 = (v) => Math.round(v * 10) / 10;
const segDist = (x, z, ax, az, bx, bz) => {
  const vx = bx - ax, vz = bz - az, L2 = vx * vx + vz * vz;
  const t = L2 > 1e-6 ? Math.max(0, Math.min(1, ((x - ax) * vx + (z - az) * vz) / L2)) : 0;
  return dHypot(x - (ax + vx * t), z - (az + vz * t));
};

/** What each slot's feat counts, and how many. */
export const FEAT = {
  q: { by: 'hits', n: 600, say: (n, name) => `strike ${n} enemies with ${name}` },
  w: { by: 'hits', n: 400, say: (n, name) => `strike ${n} enemies with ${name}` },
  e: { by: 'casts', n: 150, say: (n, name) => `use ${name} ${n} times` },
  r: { by: 'forms', n: 30, say: (n) => `take your form ${n} times` },
};
export const AW_SLOTS = ['q', 'w', 'e', 'r'];
/**
 * (2.13.4) Ko Ko, 20 December 2026: "not a big fan of the awakening system to be honest as it can be annoying to meet
 * the requirements". He chose to fold them into the job upgrades: no feats. Q's and W's Awakenings come with the 3rd Job
 * (level 60), E's and the form's with the 4th (level 100), like the job upgrades (sim/evolve.js). A hero who had already
 * earned one by its feat keeps it; the counts are kept in the save, no longer added to.
 */
export const AW_TAB = { q: 'j3', w: 'j3', e: 'j4', r: 'j4' };
export const AW_JOB = { q: '3rd Job', w: '3rd Job', e: '4th Job', r: '4th Job' };

/**
 * Each subclass's four. `kind` names the mechanic (awakenMethods); its numbers sit beside it. `text`: what the player
 * reads once it has awakened.
 */
export const AWAKEN = {
  berserker: {
    q: { name: 'Exsanguinate', kind: 'spread', most: 2, reach: 6, share: 0.4, prime: true, text: 'Bloodletter leaps on through the blood: up to 2 other enemies within 6 m take 40% of it and are Gashed.' },
    w: { name: 'Maelstrom', kind: 'pull', at: 'you', r: 6, text: 'Whirlwind drags everything within 6 m of you in as it starts (bosses hold their ground).' },
    e: { name: 'Bloodrush', kind: 'refund', share: 1, text: 'An enemy that falls to Breakthrough gives it back at once: run from one to the next.' },
    r: { name: 'Red Dawn', kind: 'formBurst', r: 6, src: 'q', mult: 1.5, prime: true, text: 'As the Crimson Fiend wakes, blood bursts round you (6 m, 150% of Bloodletter) and Gashes everything it strikes.' },
  },
  bulwark: {
    // (2.15.4) Ko Ko: "her q2 hitting behind her is not useful when fighting bosses and feels bad when it misses": the
    // cut comes back over the same ground in front of her (it went the other way)
    q: { name: 'Rebound', kind: 'echo', delay: 0.35, mult: 0.6, same: true, text: 'Cleave comes back a moment later over the same ground, for 60%.' },
    w: { name: 'Sanctuary', kind: 'guard', per: 0.05, most: 0.25, secs: 5, text: 'Shield Stomp shields you for 5% of your health for every enemy it strikes (up to 25%), for 5 seconds.' },
    e: { name: 'Shield Rush', kind: 'carry', text: 'Breakthrough carries the enemies it strikes with you to where you stop (bosses hold their ground).' },
    r: { name: 'Aegis Dawn', kind: 'formGuard', share: 0.2, r: 10, secs: 6, text: 'As the Aegis rises, you and every friend within 10 m are shielded for 20% of your health, for 6 seconds.' },
  },
  samurai: {
    q: { name: 'Flowing Draw', kind: 'refund', share: 0.6, text: 'An Iai Slash that fells an enemy gives back 60% of its cooldown.' },
    w: { name: 'Full Moon', kind: 'after', r: 4, mult: 0.7, delay: 0.6, text: 'Crescent Moon leaves a moon of light where it ends that cuts again a moment later (4 m, 70%).' },
    e: { name: 'Wind Step', kind: 'openPath', more: 0.4, secs: 4, text: 'Enemies Swift Step passes are opened: your next blow on each deals 40% more (within 4 seconds).' },
    r: { name: "Saint's Entrance", kind: 'formBurst', r: 8, src: 'q', mult: 1, wound: true, text: 'As the Sword Saint wakes, every enemy within 8 m takes a cut (100% of Iai Slash) and an Open Wound.' },
  },
  sharpshooter: {
    q: { name: 'Wyrmbound Arrow', kind: 'spread', most: 2, reach: 8, share: 0.6, text: 'Ricochet bounces to 2 more enemies within 8 m (60%).' },
    w: { name: "Hunter's Calm", kind: 'openAim', more: 0.6, secs: 6, text: 'Steady Breath opens the enemy nearest your aim: your next blow on it deals 60% more (within 6 seconds).' },
    e: { name: 'Caltrops', kind: 'field', r: 3, secs: 4, slow: 0.5, mult: 0.4, at: 'from', text: 'Evasive Roll leaves caltrops where you rolled from: enemies there are slowed 50% and struck (40%) each second, for 4 seconds.' },
    r: { name: "Wyrm's Welcome", kind: 'formBurst', r: 7, src: 'q', mult: 0.8, text: 'As Dragonsight wakes, the dragon breathes once round you (7 m, 80% of Wyrmfire).' },
  },
  windrunner: {
    q: { name: 'Gust Front', kind: 'after', r: 4, mult: 0.6, delay: 0.3, at: 'aim', text: 'Headwind ends in a gust that bursts where you aimed (4 m, 60%).' },
    w: { name: 'Arrow Rain', kind: 'after', r: 5, mult: 0.8, delay: 0.5, at: 'target', text: 'Four Winds is followed by a rain of arrows on its target a moment later (5 m, 80%).' },
    e: { name: 'Featherstep', kind: 'guard', flat: 0.08, secs: 3, text: 'Evasive Roll wraps you in wind: a shield of 8% of your health for 3 seconds.' },
    r: { name: 'The Eye Opens', kind: 'formBurst', r: 8, src: 'z', mult: 1, shove: 3, text: 'As the storm comes, a gale bursts round you (8 m, 100% of Updraft) and throws everything 3 m back (bosses hold their ground).' },
  },
  grovekeeper: {
    q: { name: 'Ironbark', kind: 'guard', flat: 0.04, secs: 8, text: 'Every spirit you call shields you for 4% of your health, for 8 seconds.' },
    w: { name: 'Chorus of Thorns', kind: 'spiritBurst', r: 3, mult: 0.5, text: 'Spirit Song makes every spirit of yours burst with thorns (3 m, 50% of Call Spirit).' },
    e: { name: 'Leafstorm', kind: 'trail', secs: 3, w: 2.4, mult: 0.25, slow: 0.3, text: 'Leaf on the Wind leaves a trail of whirling leaves for 3 seconds: enemies in it are slowed 30% and struck (25%) twice a second.' },
    r: { name: 'The Grove Wakes', kind: 'formBurst', r: 7, src: 'q', mult: 0.5, root: 1, text: 'As the Spirit of the Grove wakes, roots seize everything within 7 m for a second (50% of Call Spirit).' },
  },
  assassin: {
    q: { name: 'Executioner', kind: 'refund', share: 1, text: 'An enemy that falls to Shadowstrike gives it back at once.' },
    w: { name: 'Lotus Draw', kind: 'pull', at: 'you', r: 6, text: 'Death Lotus draws in everything within 6 m before it blooms (bosses hold their ground).' },
    e: { name: 'Shade Step', kind: 'openNear', more: 0.6, secs: 4, expose: true, text: "Ambush's target is Exposed and opened: your next blow on it deals 60% more (within 4 seconds)." },
    r: { name: "Reaper's Toll", kind: 'formBurst', r: 8, src: 'q', mult: 0.6, expose: true, text: 'As the Reaper wakes, every enemy within 8 m takes a cut (60% of Shadowstrike) and is Exposed.' },
  },
  shadowdancer: {
    q: { name: 'Ricochet Glass', kind: 'spread', most: 1, reach: 6, share: 0.6, text: 'Starglass Kunai glances off to 1 more enemy within 6 m (60%).' },
    w: { name: 'Deep Shadow', kind: 'field', r: 3.5, secs: 4, slow: 0.4, mult: 0, at: 'you', text: 'Where you cast a shadow the ground goes dark for 4 seconds: enemies in it are slowed 40%.' },
    e: { name: 'Night Cut', kind: 'pathCut', mult: 0.8, text: 'Nightstep leaves a line of shadow that cuts everything along its path a moment later (80% of Starglass Kunai).' },
    r: { name: 'Eclipse Rising', kind: 'formShadows', r: 3, src: 'q', mult: 1, text: 'As the Eclipse comes, every shadow of yours bursts in starglass (3 m, 100% of Starglass Kunai).' },
  },
  corsair: {
    q: { name: 'Scattershot', kind: 'spread', most: 2, reach: 5, share: 0.5, text: "Flintlock Shot's ball breaks and hits 2 more enemies within 5 m (50%)." },
    w: { name: 'Lucky Streak', kind: 'cask', text: 'Loaded Dice fires a shot at the enemy nearest you (50% of Flintlock Shot) that leaves a powder cask at its feet.' },
    e: { name: 'Boarding Party', kind: 'pull', at: 'land', r: 4, text: 'Grapple Hook drags the enemies within 4 m of where you land in to you (bosses hold their ground).' },
    r: { name: 'Ghost Broadside', kind: 'formBurst', r: 8, src: 'q', mult: 1.5, text: 'As the ghost ship comes, its cannons fire once round you (8 m, 150% of Flintlock Shot).' },
  },
  pyromancer: {
    q: { name: 'Flying Sparks', kind: 'spread', most: 2, reach: 7, share: 0.5, burn: 2, text: 'Firebrand throws sparks at 2 more enemies within 7 m (50%, and 2 burns).' },
    w: { name: 'Aftershock', kind: 'after', r: 4, mult: 0.8, delay: 0.5, at: 'aim', burn: 3, text: 'The ground where your Volcano came up goes off once more a moment later (4 m, 80%, 3 burns).' },
    e: { name: 'Ember Step', kind: 'trail', secs: 3, w: 2.4, mult: 0, burn: 1, text: 'Flamestep leaves a trail of fire for 3 seconds: enemies in it catch a burn twice a second.' },
    r: { name: 'Rebirth Flame', kind: 'formBurst', r: 7, src: 'q', mult: 0.5, burn: 4, guard: 0.15, text: 'As the Phoenix rises, a ring of fire (7 m, 4 burns) and a shield of 15% of your health.' },
  },
  frostbinder: {
    q: { name: 'Splinter', kind: 'spread', most: 2, reach: 6, share: 0.5, frost: 1, text: 'Frost Lance splinters into 2 more enemies within 6 m (50%, and a Hoarfrost).' },
    w: { name: 'First Frost', kind: 'after', r: 5, mult: 0.4, delay: 0.3, at: 'from', frost: 2, text: 'As Frozen Orb comes, the ground round you freezes over (5 m, 40%, 2 Hoarfrost).' },
    e: { name: 'Cold Snap', kind: 'after', r: 4, mult: 0.8, delay: 0.5, at: 'from', frost: 2, text: 'Where Rimestep took you from, a shard bomb bursts a moment later (4 m, 80%, 2 Hoarfrost).' },
    r: { name: 'Winter Wakes', kind: 'formBurst', r: 7, src: 'q', mult: 0.5, stun: 1, text: "As Winter's Edge comes, everything within 7 m is frozen for a second (bosses are slowed) and struck (50% of Frost Lance)." },
  },
  leymage: {
    q: { name: 'Arc Bolt', kind: 'spread', most: 2, reach: 7, share: 0.4, text: 'Ley Bolt arcs to 2 more enemies within 7 m (40%).' },
    w: { name: 'Circle of Binding', kind: 'pull', at: 'circle', r: 0, text: 'Ley Circle draws the enemies inside it to its middle as it is drawn (bosses hold their ground).' },
    e: { name: 'Phase Step', kind: 'after', r: 4, mult: 0.7, delay: 0.3, at: 'from', text: 'Where Ley Step took you from bursts a moment later (4 m, 70%).' },
    r: { name: 'Ascension', kind: 'formBurst', r: 8, src: 'q', mult: 1.5, ley: true, text: 'As the Ascendant wakes, a wave of ley rolls out (8 m, 150% of Ley Bolt) and Ley Marks everything it strikes.' },
  },
  ...on(M_AWAKEN), // (the Mender: menderpaths.js, only while it is open)
};

/** A save's Awakening counts, cleaned: { spec: { slot: count } } of known subclasses and slots only. */
export function cleanAwaken(a) {
  const out = {};
  if (!a || typeof a !== 'object') return out;
  for (const spec of Object.keys(AWAKEN)) {
    const S = a[spec];
    if (!S || typeof S !== 'object') continue;
    for (const k of AW_SLOTS) { const n = Math.floor(Number(S[k]) || 0); if (n > 0) (out[spec] || (out[spec] = {}))[k] = Math.min(FEAT[k].n, n); }
  }
  return out;
}
/** This hero's count toward a slot's Awakening (this subclass). */
export const awakenCount = (p, spec, slot) => ((p && p.awaken && p.awaken[spec] && p.awaken[spec][slot]) | 0);
/** Has it awakened? */
export const awakened = (p, spec, slot) => !!(AWAKEN[spec] && AWAKEN[spec][slot]) && awakenCount(p, spec, slot) >= FEAT[slot].n;

export const awakenMethods = {
  /** Is this slot's Awakening on now (earned, or the Practice Yard's switch)? Returns its entry or null. */
  awakenOn(slot) {
    const p = this.player, spec = p && p.spec, A = spec && AWAKEN[spec] && AWAKEN[spec][slot];
    if (!A || this.trial) return null;
    if (this.practice && this.practice.awaken) return A;
    return awakened(p, spec, slot) || this.tabOpen(AW_TAB[slot]) ? A : null; // (2.13.4) or its job reached
  },
  /** (2.13.4) Every Awakening this hero has now: [{ slot, name, skill, text }] (for the news when a job brings them). */
  awakeningsOn() {
    const out = [];
    for (const k of AW_SLOTS) { const A = this.awakenOn(k); if (A && !(this.practice && this.practice.awaken)) out.push({ slot: k, name: A.name, skill: this.kit[k] ? this.kit[k].name : k, text: A.text }); }
    return out;
  },
  /** A feat counts one more (and the skill may awaken). */
  awakenCount(slot, n = 1) {
    const p = this.player, spec = p && p.spec;
    if (!spec || !AWAKEN[spec] || !AWAKEN[spec][slot] || this.trial || this.practice) return;
    return; // (2.13.4) no feats any more: Awakenings come with the jobs (AW_TAB)
    const A = p.awaken || (p.awaken = {}), S = A[spec] || (A[spec] = {});
    const before = S[slot] | 0, need = FEAT[slot].n;
    if (before >= need) return;
    S[slot] = Math.min(need, before + n);
    if (S[slot] >= need) {
      const W = AWAKEN[spec][slot], def = this.kit[slot];
      this.emit('awakened', { slot, name: W.name, skill: def ? def.name : slot.toUpperCase(), text: W.text, x: p.x, z: p.z });
    }
  },
  awFx(kind, d = {}) { this.emit('awFx', Object.assign({ kind, hero: this.cur ? this.cur.pid : 0 }, d)); },

  /** (castAbility, after the skill went off) Q W E awakened: what they do now on the cast; E's feat counts. */
  awakenCast(slot, x, z, pre) {
    if (this.recasting || this.sigEchoing || this.verdictCast || this.awEchoing) return;
    if (slot === 'e') this.awakenCount('e');
    const A = this.awakenOn(slot);
    if (!A) return;
    const p = this.player, pid = this.cur.pid, d = (k) => this.job3Dmg(k);
    const at = A.at === 'from' ? { x: pre.x, z: pre.z } : A.at === 'aim' ? this.clampToArena(x, z, 0.5) : A.at === 'target' ? (this.job3Near(x, z, 6)[0] || this.clampToArena(x, z, 0.5)) : { x: p.x, z: p.z };
    switch (A.kind) {
      case 'pull': {
        let c = { x: p.x, z: p.z }, r = A.r;
        if (A.at === 'circle' && p.ley && p.ley.t > 0) { c = { x: p.ley.x, z: p.ley.z }; r = p.ley.r; }
        const n = this.awPull(c.x, c.z, r);
        this.awFx('pull', { x: c.x, z: c.z, r, n });
        break;
      }
      case 'echo':
        this.delayed.push({ t: A.delay, kind: 'jobAw', what: 'echo', pid, slot, x: A.same ? x : p.x - (x - p.x), z: A.same ? z : p.z - (z - p.z), mult: A.mult });
        break;
      case 'guard': {
        const amt = p.stats.maxHp * (A.flat || 0);
        // (Sanctuary: so much for every enemy the skill struck as it went off)
        const n = p.awStruck && p.awStruck.seq === this.castSeq && p.awStruck.slot === slot ? p.awStruck.n : 0;
        const give = amt > 0 ? amt : Math.min(A.most || 0, (A.per || 0) * n) * p.stats.maxHp;
        if (give > 0) { p.j3shield = Math.max(p.j3shield || 0, give); p.j3shieldT = Math.max(p.j3shieldT || 0, A.secs); this.awFx('guard', { x: p.x, z: p.z }); }
        break;
      }
      case 'carry': {
        if (!p.dash) break;
        for (const e of this.enemies) {
          if (e.dead || e.state === 'spawn' || e.def.boss || segDist(e.x, e.z, pre.x, pre.z, p.dash.ex, p.dash.ez) > 1.8 + e.radius) continue;
          const g = Math.max(0, dist(e.x, e.z, p.dash.ex, p.dash.ez) - 1.2), ga = dAtan2(p.dash.ez - e.z, p.dash.ex - e.x);
          e.kx = dCos(ga) * g * 9; e.kz = dSin(ga) * g * 9;
        }
        this.awFx('carry', { x: pre.x, z: pre.z, ex: p.dash.ex, ez: p.dash.ez });
        break;
      }
      case 'after':
        this.delayed.push({ t: A.delay, kind: 'jobAw', what: 'after', pid, slot, x: at.x, z: at.z, r: A.r, dmg: d(slot) * A.mult, burn: A.burn || 0, frost: A.frost || 0 });
        this.awFx('afterCall', { x: at.x, z: at.z, r: A.r, delay: A.delay });
        break;
      case 'openPath': {
        const ex = p.dash ? p.dash.ex : p.x, ez = p.dash ? p.dash.ez : p.z;
        for (const e of this.enemies) if (!e.dead && e.state !== 'spawn' && segDist(e.x, e.z, pre.x, pre.z, ex, ez) <= 2 + e.radius) this.awOpen(e, A.more, A.secs);
        break;
      }
      case 'openAim': { const t = this.job3Near(x, z, 6)[0]; if (t) this.awOpen(t, A.more, A.secs); break; }
      case 'openNear': {
        const t = this.job3Near(p.x, p.z, 5)[0];
        if (t) { this.awOpen(t, A.more, A.secs); if (A.expose) { t.exposedT = Math.max(t.exposedT || 0, A.secs); t.exposedPid = pid; } }
        break;
      }
      case 'field': {
        const L = A.at === 'land' ? p.leap || p.dash : null, c = A.at === 'from' ? { x: pre.x, z: pre.z } : L ? { x: L.ex, z: L.ez } /* (2.77.5) where it comes down, not where it went up */ : { x: p.x, z: p.z };
        this.awZone('field', { x: c.x, z: c.z, r: A.r, until: this.time + A.secs, slow: A.slow, dmg: d(slot === 'w' ? 'q' : slot) * (A.mult || 0) });
        this.awFx('field', { x: c.x, z: c.z, r: A.r, secs: A.secs, spec: p.spec });
        break;
      }
      case 'trail': {
        let sx = pre.x, sz = pre.z, ex = p.dash ? p.dash.ex : p.x, ez = p.dash ? p.dash.ez : p.z;
        if (A.at === 'orb') { const a = dAtan2(z - p.z, x - p.x); sx = p.x; sz = p.z; ex = p.x + dCos(a) * 14; ez = p.z + dSin(a) * 14; }
        if (dist(sx, sz, ex, ez) < 0.5) break;
        this.awZone('trail', { sx, sz, ex, ez, w: A.w, until: this.time + A.secs, slow: A.slow || 0, burn: A.burn || 0, frost: A.frost || 0, dmg: d('q') * (A.mult || 0) });
        this.awFx('trail', { x: sx, z: sz, ex, ez, w: A.w, secs: A.secs, spec: p.spec });
        break;
      }
      case 'pathCut': {
        const ex = p.dash ? p.dash.ex : p.x, ez = p.dash ? p.dash.ez : p.z;
        this.delayed.push({ t: 0.4, kind: 'jobAw', what: 'cut', pid, sx: pre.x, sz: pre.z, ex, ez, dmg: d('q') * A.mult }); // (the shadow line cuts a moment after)
        this.awFx('pathCut', { x: pre.x, z: pre.z, ex, ez });
        break;
      }
      case 'spiritBurst': {
        const pts = [];
        for (const t of this.turrets) if (t.pid === pid) { this.job3Blast(t.x, t.z, A.r, d('q') * A.mult, 'w'); pts.push([r1(t.x), r1(t.z)]); }
        if (pts.length) this.awFx('spiritBurst', { x: p.x, z: p.z, pts, r: A.r });
        break;
      }
      case 'cask': { // a shot at the enemy nearest, and the cask it leaves carries what the shot dealt
        const t = this.job3Near(p.x, p.z, 12)[0];
        if (!t) break;
        const h0 = t.hp;
        this.hitEnemy(t, d('q') * 0.5, { source: 'q', aw: true });
        if (!t.dead && this.job3Cask) this.job3Cask(t, Math.max(0, h0 - t.hp));
        this.awFx('spread', { x: p.x, z: p.z, pts: [[r1(t.x), r1(t.z)]], spec: p.spec });
        break;
      }
      default: break;
    }
  },

  /** (hitEnemy, after the blow) Q and W count their feats; the awakened leap, give back, shield, and are opened. */
  awakenHit(e, dmg, opts) {
    const src = opts.source, p = this.player;
    if (!src || opts.dot || opts.job || opts.enl || opts.aw || opts.chainEcho || opts.sigEcho) return;
    if (src === 'q' || src === 'w') { if (p.awHitSeq !== this.castSeq + ':' + e.id + src) { p.awHitSeq = this.castSeq + ':' + e.id + src; this.awakenCount(src); } }
    { const S = p.awStruck && p.awStruck.seq === this.castSeq && p.awStruck.slot === src ? p.awStruck : (p.awStruck = { seq: this.castSeq, slot: src, n: 0 }); S.n++; }
    const A = (src === 'q' || src === 'w' || src === 'e') && this.awakenOn(src);
    if (!A) return;
    const pid = this.cur.pid;
    if (A.kind === 'spread' && p.awSpread !== this.castSeq + src) {
      p.awSpread = this.castSeq + src;
      const near = this.job3Near(e.x, e.z, A.reach, e).slice(0, A.most);
      for (const o of near) {
        this.hitEnemy(o, dmg * A.share, { source: src, aw: true, sigEcho: true, raw: true, canCrit: false });
        if (o.dead) continue;
        if (A.prime) { o.cmT = this.time + 5; o.cmPid = pid; o.cmSpec = p.spec; }
        if (A.burn && this.addBurn) this.addBurn(o, A.burn);
        if (A.frost && this.addFrost) this.addFrost(o, A.frost);
      }
      if (near.length) this.awFx('spread', { x: e.x, z: e.z, pts: near.map((o) => [r1(o.x), r1(o.z)]), spec: p.spec });
    }
    if (A.kind === 'refund' && (e.dead || e.hp <= 0) && p.cd[src] > 0) { // (a killing blow: it falls just after this)
      this.cdShave(src, this.abilityCooldown(src) * A.share);
      this.awFx('refund', { x: e.x, z: e.z, slot: src });
    }
  },
  /** (hitEnemy, before the crit roll) An opened enemy takes the next blow harder. */
  awakenBefore(e, opts) {
    const O = e.awOpen;
    if (!O || opts.dot || opts.chainEcho || opts.aw || !opts.source || O.pid !== (this.cur ? this.cur.pid : 0)) return 1;
    e.awOpen = null;
    if (this.time > O.until) return 1;
    this.awFx('opened', { x: e.x, z: e.z });
    return 1 + O.more;
  },
  awOpen(e, more, secs) { e.awOpen = { pid: this.cur.pid, more, until: this.time + secs }; this.awFx('open', { x: e.x, z: e.z, id: e.id, secs }); },
  awPull(x, z, r) {
    let n = 0;
    for (const e of this.enemies) {
      if (e.dead || e.state === 'spawn' || e.def.boss || dist(e.x, e.z, x, z) > r + e.radius) continue;
      const g = Math.max(0, dist(e.x, e.z, x, z) - 1.4), ga = dAtan2(z - e.z, x - e.x);
      e.kx = dCos(ga) * g * 9; e.kz = dSin(ga) * g * 9; n++;
    }
    return n;
  },
  awZone(kind, o) { const Z = this.awZones || (this.awZones = []); Z.push(Object.assign({ kind, pid: this.cur ? this.cur.pid : 0, next: 0 }, o)); },

  /** (enterForm) R awakened: as the form begins. R's feat counts. */
  awakenForm(spec) {
    this.awakenCount('r');
    const A = this.awakenOn('r');
    if (!A) return;
    const p = this.player, pid = this.cur.pid, dmg = this.baseSkillDamage ? this.baseSkillDamage(A.src) || this.job3Dmg(A.src) : this.job3Dmg(A.src);
    if (A.kind === 'formGuard') {
      for (const h of this.heroes) { const o = h.player; if (!o || o.dead || dist(o.x, o.z, p.x, p.z) > A.r) continue; o.j3shield = Math.max(o.j3shield || 0, p.stats.maxHp * A.share); o.j3shieldT = A.secs; }
      this.awFx('formGuard', { x: p.x, z: p.z, r: A.r, spec });
      return;
    }
    if (A.kind === 'formShadows') {
      const pts = [];
      for (const s of this.shadows) if (s.pid === pid) { this.job3Blast(s.x, s.z, A.r, dmg * A.mult, 'r'); pts.push([r1(s.x), r1(s.z)]); }
      this.awFx('formShadows', { x: p.x, z: p.z, pts, r: A.r });
      return;
    }
    // formBurst
    for (const e of this.job3Near(p.x, p.z, A.r)) {
      this.hitEnemy(e, dmg * A.mult, { source: 'r', aw: true });
      if (e.dead) continue;
      if (A.prime) { e.cmT = this.time + 5; e.cmPid = pid; e.cmSpec = spec; }
      if (A.wound) this.job3Touch(e, { wound: true });
      if (A.expose) { e.exposedT = Math.max(e.exposedT || 0, 4); e.exposedPid = pid; }
      if (A.root) this.job3Touch(e, { root: A.root });
      if (A.stun) this.job3Touch(e, { stun: A.stun });
      if (A.burn && this.addBurn) this.addBurn(e, A.burn);
      if (A.ley) { e.leyMarkT = this.time + 8; e.leyMarkPid = pid; }
      if (A.shove && !e.def.boss) this.job3Touch(e, { shove: { x: p.x, z: p.z, d: A.shove } });
    }
    if (A.guard) { p.j3shield = Math.max(p.j3shield || 0, p.stats.maxHp * A.guard); p.j3shieldT = Math.max(p.j3shieldT || 0, 6); }
    this.awFx('formBurst', { x: p.x, z: p.z, r: A.r, spec });
  },

  /** Each step: the awakened patches on the ground. */
  awakenStep(dt) {
    const Z = this.awZones, pid = this.cur ? this.cur.pid : 0;
    if (!Z || !Z.length) return;
    for (let i = Z.length - 1; i >= 0; i--) {
      const z = Z[i];
      if (z.pid !== pid) continue;
      if (this.time > z.until) { Z.splice(i, 1); continue; }
      z.next -= dt;
      if (z.next > 0) continue;
      z.next = z.kind === 'field' ? 1 : 0.5;
      for (const e of this.enemies) {
        if (e.dead || e.state === 'spawn') continue;
        const inside = z.kind === 'field' ? dist(e.x, e.z, z.x, z.z) <= z.r + e.radius : segDist(e.x, e.z, z.sx, z.sz, z.ex, z.ez) <= z.w / 2 + e.radius;
        if (!inside) continue;
        if (z.slow) this.job3Touch(e, { slow: z.slow, slowT: z.kind === 'field' ? 1.2 : 0.7 });
        if (z.burn && this.addBurn) this.addBurn(e, z.burn);
        if (z.frost && this.addFrost) this.addFrost(e, z.frost);
        if (z.dmg > 0) this.hitEnemy(e, z.dmg, { source: 'aw', aw: true, sigEcho: true });
      }
    }
  },

  /** The Awakenings' delayed blows (runJobDelayed: kind 'jobAw'), as the hero who set them. */
  awakenDelayed(d) {
    const h = d.pid != null ? this.heroByPid(d.pid) : null;
    const go = () => {
      if (d.what === 'after') {
        this.job3Blast(d.x, d.z, d.r, d.dmg, d.slot, { burn: d.burn, frost: d.frost });
        this.awFx('after', { x: d.x, z: d.z, r: d.r, spec: this.player.spec });
      } else if (d.what === 'cut') {
        for (const e of this.enemies) if (!e.dead && e.state !== 'spawn' && segDist(e.x, e.z, d.sx, d.sz, d.ex, d.ez) <= 1.4 + e.radius) this.hitEnemy(e, d.dmg, { source: 'aw', aw: true, sigEcho: true }); // (sigEcho: it does not bring Hanging Blades down)
      } else if (d.what === 'echo') {
        const p = this.player;
        if (p.dead || !this.kit[d.slot]) return;
        const cd = p.cd[d.slot], lock = p.castLock, keep = this.recasting;
        p.cd[d.slot] = 0; p.castLock = 0; this.recasting = d.mult; this.awEchoing = true;
        // (2.13.4) Q's echo is the plain cut, never the string's step (a Falling Slam's leap echoed carried the Bulwark
        // off mid-fight: found when Awakenings came with the 3rd Job and every Bulwark had Rebound)
        const kq = this.kit[d.slot], plain = d.slot === 'q' && kq && kq.qStep && this.qBase ? this.qBase : null;
        if (plain) this.kit[d.slot] = plain;
        // (2.13.4) and it leaves the hero as it found them: facing, walking, and fighting what they were
        const keepP = { facing: p.facing, moveTarget: p.moveTarget, targetId: p.targetId, attackMove: p.attackMove, autoAcquire: p.autoAcquire, atkWind: p.atkWind, attackCd: p.attackCd };
        const D = this.kit[d.slot];
        if (D && D.type === 'cone' && D.range > 0) {
          // (2.13.4) a cut that comes back is a cut, not a cast: the cone is struck again and nothing else happens
          // (a cast counted twice for Tempo and the string, and turned the hero round: the Bulwark farmed a fifth slower)
          const a = dAtan2(d.z - p.z, d.x - p.x), half = (D.angle || 1.6) / 2, dmg = (this.abilityDamage ? this.abilityDamage(d.slot) : 0) * d.mult;
          for (const e of this.enemies) {
            if (e.dead || e.state === 'spawn') continue;
            const dd = dist(e.x, e.z, p.x, p.z);
            if (dd > D.range + e.radius) continue;
            let da = Math.abs(dAtan2(e.z - p.z, e.x - p.x) - a); if (da > Math.PI) da = 2 * Math.PI - da;
            if (da > half + dAtan2(e.radius, Math.max(0.5, dd))) continue;
            this.hitEnemy(e, dmg, { source: d.slot, echo: true });
          }
          this.emit('cast', { slot: d.slot, fx: 'cone', x: p.x, z: p.z, dir: a, range: D.range, angle: D.angle, echo: true });
          if (plain) this.kit[d.slot] = kq;
          this.recasting = keep; this.awEchoing = false; p.cd[d.slot] = cd; p.castLock = lock; Object.assign(p, keepP);
        } else {
          try { this.castAbility0(d.slot, d.x, d.z); } finally { if (plain) this.kit[d.slot] = kq; this.recasting = keep; this.awEchoing = false; p.cd[d.slot] = cd; p.castLock = lock; Object.assign(p, keepP); }
        }
        this.awFx('echo', { x: p.x, z: p.z });
      }
    };
    if (h && h !== this.cur) this.as(h, go);
    else go();
    return true;
  },
};
