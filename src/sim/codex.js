// (1.77) The Chain Codex. From the list Ko Ko agreed on (10 December 2026): "Chain Codex: hidden chain reactions
// between pairs of a subclass's own skills, with hint pages and a title for finding them all."
//
// Four hidden pairs for every subclass: one skill, then another within CODEX.window seconds, and something happens
// that neither does alone. None is written on a skill. The Journal's Codex page shows a hint for each one not yet
// found, and the whole entry once it has gone off. A pair found is the hero's for good (kept through rebirth, like
// every discovery). Finding all four of a subclass's gives a title; all forty-eight, another (sim/titles.js).
//
// The pairs are never a follow-up's (sim/follows.js) and never the job's combo, so each is something new to find:
// Q then E, W then Q, E then W, Z then E.
import { on, M_CODEX } from './menderpaths.js';
import { dHypot, dAtan2, dCos, dSin } from './dmath.js';

const dist = (ax, az, bx, bz) => dHypot(ax - bx, az - bz);
const r1 = (v) => Math.round(v * 10) / 10;
// (2.105.0) Off. Ko Ko, 30 December 2026: "hidden combos can make the game too complicated we should remove it"; "can remove from the journal too". What a hero had found stays in the save, and a title won with it is still theirs.
export const CODEX = { on: false, window: 2.5 };
export const CODEX_PAIRS = [['q', 'e'], ['w', 'q'], ['e', 'w'], ['z', 'e']];

/**
 * `id`: the key in the hero's save. `kind` and its numbers: what it does (codexMethods). `hint`: what the page says
 * before it is found; `text`: after.
 */
const P = (first, then, name, kind, o, hint, text) => ({ id: `${first}${then}`, first, then, name, kind, ...o, hint, text });
export const CODEX_ENTRIES = {
  berserker: [
    P('q', 'e', 'Opened Vein', 'burst', { r: 5, mult: 1.2, src: 'e', prime: true }, 'What Bloodletter opens, Breakthrough can run through.', 'Breakthrough within a moment of Bloodletter bursts the blood where it ends: everything within 5 m takes 120% of Breakthrough and is Gashed.'),
    P('w', 'q', 'Red Spiral', 'spread', { most: 3, reach: 7, share: 0.5 }, 'Spin, then let it out.', 'Bloodletter right after Whirlwind leaps on to 3 more enemies within 7 m (50%).'),
    P('e', 'w', 'Charging Storm', 'pull', { r: 7 }, 'Arrive, then turn.', 'Whirlwind straight after Breakthrough drags everything within 7 m in as it starts.'),
    P('z', 'e', 'Torn Path', 'nova', { r: 4, mult: 0.8, src: 'z', at: 'land' }, 'Rend first; where you land, more tears.', 'Breakthrough after Rend tears the ground where you land: everything within 4 m takes 80% of Rend.'),
  ],
  bulwark: [
    P('q', 'e', 'Shield Charge', 'burst', { r: 4, mult: 1, src: 'q', stun: 0.8 }, 'Cut them, then go through them.', 'Breakthrough within a moment of Cleave ends in a shield-blow: everything within 4 m takes 100% of Cleave and is stunned (bosses are slowed).'),
    P('w', 'q', 'Double Sweep', 'echo', { mult: 0.5 }, 'Stomp, then cut, and the cut remembers the ground.', 'Cleave right after Shield Stomp sweeps twice, the second for 50%.'),
    P('e', 'w', 'Bulwark Stance', 'guard', { share: 0.15, secs: 5 }, 'Charge in, then plant your feet.', 'Shield Stomp straight after Breakthrough shields you for 15% of your health, for 5 seconds.'),
    P('z', 'e', 'Broken Line', 'prime', { r: 6 }, 'Strike with the shield, then run the line.', 'Breakthrough after Shield Bash Taunts everything within 6 m of where you land.'),
  ],
  samurai: [
    P('q', 'e', 'Second Draw', 'nova', { r: 4, mult: 0.8, src: 'q', at: 'land' }, 'Draw, then step: the blade is out again as you land.', 'Swift Step within a moment of Iai Slash cuts a ring where you land (4 m, 80% of Iai Slash).'),
    P('w', 'q', 'Moonlit Draw', 'spread', { most: 3, reach: 8, share: 0.5, wound: true }, 'After the moon, a draw cuts wider.', 'Iai Slash right after Crescent Moon cuts on to 3 more enemies within 8 m (50%), wounding them.'),
    P('e', 'w', 'Wind and Moon', 'burst', { r: 5, mult: 1, src: 'w', wound: true }, 'Step, then the moon falls where you stand.', 'Crescent Moon straight after Swift Step falls round you: everything within 5 m takes 100% of it and an Open Wound.'),
    P('z', 'e', 'Flash Step', 'nova', { r: 4, mult: 1, src: 'z', at: 'land', wound: true }, 'Flash, then step: the flash follows.', 'Swift Step after Hanging Cut flashes again where you land (4 m, 100% of Hanging Cut, an Open Wound).'),
  ],
  sharpshooter: [
    P('q', 'e', 'Parting Volley', 'burst', { r: 4, mult: 1, src: 'q', at: 'target' }, 'Loose, then roll: the arrows follow you down.', 'Evasive Roll within a moment of Ricochet brings its arrows down on its target (4 m, 100% of Ricochet).'),
    P('w', 'q', 'Breath of the Wyrm', 'spread', { most: 3, reach: 9, share: 0.6 }, 'Breathe, then loose: the arrow finds more.', 'Ricochet right after Steady Breath bounces to 3 more enemies within 9 m (60%).'),
    P('e', 'w', 'Steady Ground', 'haste', { slots: ['e'], share: 0.5 }, 'Roll, then breathe.', 'Steady Breath straight after Evasive Roll brings Evasive Roll back 50% sooner.'),
    P('z', 'e', 'Pinned Retreat', 'prime', { r: 0, slow: 0.5, at: 'from', rr: 5 }, 'Flush, then roll away.', 'Evasive Roll after Flush leaves everything within 5 m of where you were slowed 50% for 2 seconds.'),
  ],
  windrunner: [
    P('q', 'e', 'Riding the Gust', 'nova', { r: 4, mult: 0.8, src: 'q', at: 'from' }, 'Let the wind out, then go with it.', 'Evasive Roll within a moment of Headwind leaves a burst of air where you were (4 m, 80% of Headwind).'),
    P('w', 'q', 'Following Wind', 'spread', { most: 4, reach: 9, share: 0.4, prime: true }, 'After the darts, the wind carries on.', 'Headwind right after Four Winds blows on to 4 more enemies within 9 m (40%), leaving them Windswept.'),
    P('e', 'w', 'Rolling Volley', 'burst', { r: 5, mult: 0.8, src: 'w', at: 'target' }, 'Roll, then go with the wind.', 'Four Winds straight after Evasive Roll bursts on its target (5 m, 80%).'),
    P('z', 'e', 'Gale Wake', 'nova', { r: 4, mult: 0.8, src: 'z', at: 'from' }, 'Call up the wind, then leave it behind.', 'Evasive Roll after Updraft leaves a burst of wind where you were (4 m, 80% of Updraft).'),
  ],
  grovekeeper: [
    P('q', 'e', 'Seed on the Wind', 'nova', { r: 4, mult: 0.8, src: 'q', at: 'land', root: 1 }, 'Lash, then ride the wind.', 'Leaf on the Wind within a moment of Briar Lash bursts in roots where you land (4 m, 80% of Briar Lash, rooted a second).'),
    P('w', 'q', 'Answering Grove', 'spiritVolley', { mult: 1 }, 'Call one up, then strike: they answer.', 'Briar Lash right after Sylvan Sentinel makes every Sentinel loose at once (100% of Briar Lash each).'),
    P('e', 'w', 'Grove Song', 'guard', { share: 0.12, secs: 6 }, 'Arrive, then call.', 'Sylvan Sentinel straight after Leaf on the Wind shields you for 12% of your health, for 6 seconds.'),
    P('z', 'e', 'Thorn Path', 'nova', { r: 4, mult: 1, src: 'z', at: 'from' }, 'Grow the hedge, then leave.', 'Leaf on the Wind after Briar Wall leaves thorns where you were (4 m, 100% of Briar Wall).'),
  ],
  assassin: [
    P('q', 'e', 'Vanishing Act', 'haste', { slots: ['e'], share: 0.4 }, 'Strike, then vanish.', 'Ambush within a moment of Shadowstrike comes back 40% sooner.'),
    P('w', 'q', 'Thorn of the Lotus', 'spread', { most: 2, reach: 7, share: 0.6, expose: true }, 'After the lotus, a strike finds a second opening.', 'Shadowstrike right after Death Lotus strikes 2 more enemies within 7 m (60%), Exposing them.'),
    P('e', 'w', 'Ambushed Bloom', 'burst', { r: 6, mult: 0.8, src: 'w' }, 'Appear, then bloom.', 'Death Lotus straight after Ambush blooms again (6 m, 80%).'),
    P('z', 'e', 'Needle and Shadow', 'prime', { r: 5, at: 'land' }, 'Needle, then the shadow.', 'Ambush after Black Needle Exposes everything within 5 m of where you land.'),
  ],
  shadowdancer: [
    P('q', 'e', 'Glass Step', 'nova', { r: 4, mult: 0.8, src: 'q', at: 'from' }, 'Throw, then step through the dark.', 'Nightstep within a moment of Starglass Kunai bursts in starglass where you were (4 m, 80% of the kunai).'),
    P('w', 'q', 'Shadow Throw', 'spread', { most: 2, reach: 6, share: 0.6 }, 'Cast a shadow, then throw: two throw.', 'Starglass Kunai right after Cast Shadow glances on to 2 more enemies within 6 m (60%).'),
    P('e', 'w', 'Twilight', 'haste', { slots: ['e'], share: 0.5 }, 'Step, then cast.', 'Cast Shadow straight after Nightstep brings Nightstep back 50% sooner.'),
    P('z', 'e', 'Fang Step', 'nova', { r: 4, mult: 1, src: 'z', at: 'land' }, 'Fangs, then the step.', 'Nightstep after Twin Fangs bites again where you land (4 m, 100% of Twin Fangs).'),
  ],
  corsair: [
    P('q', 'e', 'Swing Shot', 'burst', { r: 4, mult: 1, src: 'q', at: 'land' }, 'Shoot, then swing in.', 'Grapple Hook within a moment of Flintlock Shot fires where you land (4 m, 100% of Flintlock Shot).'),
    P('w', 'q', 'Called Shot', 'spread', { most: 2, reach: 6, share: 0.6 }, 'Roll the dice, then shoot.', 'Flintlock Shot right after Loaded Dice goes on through to 2 more enemies within 6 m (60%).'),
    P('e', 'w', 'Deck Swagger', 'haste', { slots: ['e'], share: 0.5 }, 'Land, then roll.', 'Loaded Dice straight after Grapple Hook brings Grapple Hook back 50% sooner.'),
    P('z', 'e', 'Hook and Powder', 'prime', { r: 5, at: 'land' }, 'Pour, then hook.', 'Grapple Hook after Powder Line leaves everything within 5 m of where you land Rigged.'),
  ],
  pyromancer: [
    P('q', 'e', 'Chain Step', 'nova', { r: 4, mult: 0.8, src: 'q', at: 'land', burn: 2 }, 'Throw, then step: the fire follows.', 'Flamestep within a moment of Firebrand bursts where you land (4 m, 80% of Firebrand, 2 burns).'),
    P('w', 'q', 'Fed by the Mountain', 'spread', { most: 3, reach: 8, share: 0.4, burn: 2 }, 'Raise the volcano, then throw.', 'Firebrand right after Volcano throws sparks at 3 more enemies within 8 m (40%, 2 burns).'),
    P('e', 'w', 'Stepping Stone', 'haste', { slots: ['e'], share: 0.5 }, 'Step, then raise it.', 'Volcano straight after Flamestep brings Flamestep back 50% sooner.'),
    P('z', 'e', 'Light and Leave', 'nova', { r: 4, mult: 1, src: 'z', at: 'from', burn: 2 }, 'Let the whirl go, then step away.', 'Flamestep after Fire Whirl leaves fire where you were (4 m, 100% of Fire Whirl, 2 burns).'),
  ],
  frostbinder: [
    P('q', 'e', 'Rime Step', 'nova', { r: 4, mult: 0.8, src: 'q', at: 'from', frost: 2 }, 'Lance, then step away.', 'Rimestep within a moment of Frost Lance shatters ice where you were (4 m, 80% of the lance, 2 Hoarfrost).'),
    P('w', 'q', 'Orb and Lance', 'spread', { most: 3, reach: 8, share: 0.4, frost: 1 }, 'After the orb, a lance splinters.', 'Frost Lance right after Frozen Orb splinters into 3 more enemies within 8 m (40%, a Hoarfrost).'),
    P('e', 'w', 'Cold Arrival', 'guard', { share: 0.12, secs: 5 }, 'Arrive, then call the orb.', 'Frozen Orb straight after Rimestep shields you in ice for 12% of your health, for 5 seconds.'),
    P('z', 'e', 'Rime Trail', 'nova', { r: 4, mult: 1, src: 'z', at: 'land', frost: 1 }, 'Freeze them, then step.', 'Rimestep after Flash Freeze bursts where you land (4 m, 100% of Flash Freeze, a Hoarfrost).'),
  ],
  leymage: [
    P('q', 'e', 'Bolt Step', 'nova', { r: 4, mult: 0.8, src: 'q', at: 'from' }, 'Bolt, then step.', 'Ley Step within a moment of Ley Bolt bursts where you were (4 m, 80% of the bolt).'),
    P('w', 'q', 'Charged Circle', 'spread', { most: 3, reach: 8, share: 0.4, ley: true }, 'The circle, then the bolt.', 'Ley Bolt right after Ley Circle arcs to 3 more enemies within 8 m (40%), Ley Marking them.'),
    P('e', 'w', 'Ley Shelter', 'guard', { share: 0.12, secs: 5 }, 'Step, then turn.', 'Ley Circle straight after Ley Step shields you for 12% of your health, for 5 seconds.'),
    P('z', 'e', 'Well Step', 'nova', { r: 4, mult: 1, src: 'z', at: 'land' }, 'Open the Well, then step.', 'Ley Step after Ley Well bursts where you land (4 m, 100% of Ley Well).'),
  ],
  ...on(M_CODEX), // (the Mender: menderpaths.js, only while it is open)
};
export const CODEX_ALL = Object.values(CODEX_ENTRIES).reduce((a, L) => a + L.length, 0);
/** How many of a subclass's this hero has found. */
export const codexFound = (p, spec) => (p && p.codex && p.codex[spec] ? Object.keys(p.codex[spec]).filter((k) => (CODEX_ENTRIES[spec] || []).some((E) => E.id === k)).length : 0);
export const codexTotal = (p) => Object.keys(CODEX_ENTRIES).reduce((a, s) => a + codexFound(p, s), 0);
/** A save's Codex, cleaned. */
export function cleanCodex(c) {
  const out = {};
  if (!c || typeof c !== 'object') return out;
  for (const [spec, L] of Object.entries(CODEX_ENTRIES)) for (const E of L) if (c[spec] && c[spec][E.id]) (out[spec] || (out[spec] = {}))[E.id] = 1;
  return out;
}

export const codexMethods = {
  /** (castAbility, after a skill went off) Was it the second of a pair? If so, it goes off (and is found). */
  codexCast(slot, x, z, pre) {
    if (!CODEX.on) return;
    const p = this.player, spec = p && p.spec, L = spec && CODEX_ENTRIES[spec];
    if (!L || this.recasting || this.sigEchoing || this.verdictCast || this.awEchoing || this.trial) return;
    const last = p.cxLast;
    p.cxLast = { slot, at: this.time };
    if (!last || this.time - last.at > CODEX.window) return;
    const E = L.find((en) => en.first === last.slot && en.then === slot);
    if (!E) return;
    this.codexFire(E, x, z, pre);
    if (!this.practice && !(p.codex && p.codex[spec] && p.codex[spec][E.id])) {
      (p.codex || (p.codex = {}))[spec] = Object.assign({}, p.codex[spec], { [E.id]: 1 });
      const n = codexFound(p, spec);
      this.emit('codexFound', { spec, id: E.id, name: E.name, text: E.text, n, of: L.length, x: p.x, z: p.z });
    }
  },

  /** What a pair does. */
  codexFire(E, x, z, pre) {
    const p = this.player, pid = this.cur.pid, spec = p.spec, d = (k) => this.job3Dmg(k);
    const land = { x: p.dash ? p.dash.ex : p.x, z: p.dash ? p.dash.ez : p.z };
    const at = E.at === 'from' ? { x: pre.x, z: pre.z } : E.at === 'land' ? land : E.at === 'target' ? (this.job3Near(x, z, 6)[0] || land) : { x: p.x, z: p.z };
    const touch = (e) => {
      if (e.dead) return;
      if (E.prime) this.enlPrime ? this.enlPrime(e, spec) : null;
      if (E.wound) this.job3Touch(e, { wound: true });
      if (E.expose) { e.exposedT = Math.max(e.exposedT || 0, 4); e.exposedPid = pid; }
      if (E.burn && this.addBurn) this.addBurn(e, E.burn);
      if (E.frost && this.addFrost) this.addFrost(e, E.frost);
      if (E.ley) { e.leyMarkT = this.time + 8; e.leyMarkPid = pid; }
      if (E.root) this.job3Touch(e, { root: E.root });
      if (E.stun) this.job3Touch(e, { stun: E.stun });
    };
    let fxAt = at;
    switch (E.kind) {
      case 'burst': case 'nova': {
        const c = E.kind === 'burst' && !E.at ? land : at;
        fxAt = c;
        for (const e of this.job3Near(c.x, c.z, E.r)) { this.hitEnemy(e, d(E.src) * E.mult, { source: 'cx', sigEcho: true }); touch(e); }
        break;
      }
      case 'spread': {
        const t = this.job3Near(x, z, 6)[0] || this.job3Near(p.x, p.z, 12)[0];
        if (!t) break;
        fxAt = t;
        const near = this.job3Near(t.x, t.z, E.reach, t).slice(0, E.most), dm = d(E.then) * E.share;
        for (const o of near) { this.hitEnemy(o, dm, { source: 'cx', sigEcho: true }); touch(o); }
        this.emit('codexFx', { kind: 'spread', x: t.x, z: t.z, pts: near.map((o) => [r1(o.x), r1(o.z)]), spec, hero: pid });
        break;
      }
      case 'pull': {
        for (const e of this.enemies) {
          if (e.dead || e.state === 'spawn' || e.def.boss || dist(e.x, e.z, p.x, p.z) > E.r + e.radius) continue;
          const g = Math.max(0, dist(e.x, e.z, p.x, p.z) - 1.4), ga = dAtan2(p.z - e.z, p.x - e.x);
          e.kx = dCos(ga) * g * 9; e.kz = dSin(ga) * g * 9;
        }
        break;
      }
      case 'guard': p.j3shield = Math.max(p.j3shield || 0, p.stats.maxHp * E.share); p.j3shieldT = Math.max(p.j3shieldT || 0, E.secs); break;
      case 'haste': for (const k of E.slots) if (p.cd[k] > 0) this.cdShave(k, this.abilityCooldown(k) * E.share); break;
      case 'prime': {
        const c = E.at === 'from' ? { x: pre.x, z: pre.z } : land, R = E.rr || E.r;
        fxAt = c;
        for (const e of this.job3Near(c.x, c.z, R)) { if (E.slow) this.job3Touch(e, { slow: E.slow, slowT: 2 }); else if (this.enlPrime) this.enlPrime(e, spec); }
        break;
      }
      case 'echo':
        this.delayed.push({ t: 0.3, kind: 'jobAw', what: 'echo', pid, slot: E.then, x: p.x - (x - p.x), z: p.z - (z - p.z), mult: E.mult });
        break;
      case 'spiritVolley': {
        const pts = [];
        for (const t of this.turrets) {
          if (t.pid !== pid) continue;
          const e = this.job3Near(t.x, t.z, 16)[0];
          if (e) { this.hitEnemy(e, d('q') * E.mult, { source: 'cx', sigEcho: true, turret: true }); pts.push([r1(t.x), r1(t.z), r1(e.x), r1(e.z)]); }
        }
        this.emit('codexFx', { kind: 'volley', x: p.x, z: p.z, pts, spec, hero: pid });
        break;
      }
      default: break;
    }
    this.emit('chain', { spec, slot: 'codex', name: E.name, x: fxAt.x, z: fxAt.z, n: 1, big: true }); // (its name over it, as every chain reaction's)
    this.emit('codexFx', { kind: E.kind, x: fxAt.x, z: fxAt.z, r: E.r || E.rr || 3, spec, hero: pid });
  },
};
