// (1.72) Follow-ups: every skill of a subclass has a twist of its own when it comes straight after one other skill of
// its kit.
//
// Ko Ko, 10 December 2026: "I still want more combination (or chain) skills in this game. Every skill in each subclass
// should feel well inter-twined and important with unique twists."
//
// Chain reactions (sim/chains.js) answer WHAT you strike: a primed enemy. Follow-ups answer WHAT YOU PRESSED BEFORE:
// a skill used within `FOLLOW.window` seconds of the skill named in its `after` gets its twist. In each kit the pairs
// run as one loop through every skill (the dash into the quick skill, the quick skill into the next, ... the ultimate
// back into the dash), so each skill sets one up and pays one off, and the order you press them in is the craft.
// The skill whose follow-up is open is lit on the bar, as the chain routes' next link is (ui/hud.js).
//
// What a twist may do (all of it read from the entry):
//   cast, at once:   back: [[slot, seconds], ...] off those cooldowns;  refund: seconds off its own;  cdAll: seconds
//                    off every other skill;  ready: a skill whose cooldown ends at once;  mend: a share of your health
//   its hits (each enemy once, for `FOLLOW.lasts` seconds after the cast):
//                    more: that much harder;  crit: they crit;  stun: seconds (never a boss);  slow: [by, seconds];
//                    prime: lays the kit's own primer (sim/chains.js) on them, so the next skill reacts;  pull: drags
//                    them to you;  push: metres away from you
//   once, on the first enemy struck:
//                    burst: { share, radius } on every other enemy round it;  leap: { share, most, reach } to the
//                    nearest others;  echo: it is struck again a beat later for that share
// Balance (test/bench-dps.mjs): the two kits far above the rest (the Berserker and the Shadowdancer) get no damage from
// their twists, only control and tempo; the ones below the middle (the Grovekeeper, the Corsair, the Frostbinder, the
// Ley Mage) get the most.
import { on, M_FOLLOWS } from './menderpaths.js';
import { dHypot } from './dmath.js';
import { REACTIONS, LEY_MARK } from './chains.js';

const dist = (ax, az, bx, bz) => dHypot(ax - bx, az - bz);

export const FOLLOW = { window: 3, lasts: 2.5 }; // window: how long after the first the second may come (`within` for a few that follow a long skill)

export const FOLLOWS = {
  berserker: {
    z: { after: 'e', name: 'Rake', echo: 0.35, text: 'the claws rake back a beat later: the first enemy they caught is struck again for 35%.' },
    q: { after: 'z', name: 'Open Vein', leap: { share: 0.3, most: 2, reach: 6 }, prime: 1, text: 'the blood leaps to the 2 nearest other enemies within 6 m (30% of the hit), and everything it strikes is Gashed.' },
    w: { after: 'q', name: 'Red Tide', pull: true, text: 'the spin opens by dragging everything it strikes right up to you.' },
    x: { after: 'w', name: 'Uppercut', stun: 0.6, text: 'out of the spin, the cut lifts them off their feet: stunned for 0.6 seconds (a boss keeps its feet).' },
    c: { after: 'x', name: 'Earthfall', prime: 1, slow: [0.6, 3], text: 'what was lifted is slammed down: everything it strikes is Gashed and slowed by 60% for 3 seconds.' },
    b1: { after: 'c', name: 'Stampede', refund: 3, mend: 0.04, text: 'the charge over broken ground comes back 3 seconds sooner and gives you 4% of your health.' },
    b3: { after: 'b1', name: 'Over the Edge', crit: true, burst: { share: 0.3, radius: 3.5 }, text: 'the kick at the end of a charge always crits, and bursts round the one it sends: everything within 3.5 m takes 30%.' },
    b2: { after: 'b3', name: 'Gleeful', mend: 0.05, ready: 'z', text: 'the frenzy wakes on a good kick: 5% of your health back, and Rend is ready at once.' },
    r: { after: 'b2', name: 'Oath of Blood', stun: 0.8, back: [['w', 3]], text: 'sworn in a frenzy, the roar stuns what it strikes for 0.8 seconds (a boss keeps its feet), and Whirlwind comes 3 seconds sooner.' },
    e: { after: 'r', name: 'Red Charge', refund: 4, prime: 1, text: 'the dash with the oath fresh comes back 4 seconds sooner and Gashes everything it cuts through.' },
  },
  bulwark: {
    z: { after: 'e', name: 'Shoulder Charge', stun: 0.5, text: 'out of the dash, the bash knocks them flat: stunned for half a second (a boss keeps its feet).' },
    b1: { after: 'z', name: 'Rebound', more: 0.2, refund: 3, text: 'the shield thrown off a bash flies 20% harder and comes back 3 seconds sooner.' },
    q: { after: 'b1', name: 'Follow Through', more: 0.15, slow: [0.3, 2], text: 'the cleave behind the shield hits 15% harder and slows what it strikes by 30% for 2 seconds.' },
    x: { after: 'q', name: 'Running Start', prime: 1, text: 'riding out of a cut, everything the shield rams must fight you for 3 seconds.' },
    c: { after: 'x', name: 'Off the Board', prime: 1, mend: 0.04, text: 'vaulting off the shield as it slides gives you 4% of your health, and everything you land on must fight you for 3 seconds.' },
    b2: { after: 'c', name: 'High Noon', prime: 1, back: [['r', 4]], text: 'called as you land, the light taunts everything it draws in, and Hold the Line comes 4 seconds sooner.' },
    w: { after: 'b2', name: 'Gathered In', more: 0.2, text: 'the stomp into what the light drew together hits 20% harder.' },
    b3: { after: 'w', name: 'Iron Stance', mend: 0.06, text: 'bracing out of the stomp: 6% of your health back.' },
    r: { after: 'b3', name: 'Unbroken', refund: 8, cdAll: 2, text: 'from behind the shield: Hold the Line comes back 8 seconds sooner, and every other skill 2 seconds sooner.' },
    e: { after: 'r', name: 'Vanguard', refund: 4, stun: 0.4, text: 'the dash out of the line comes back 4 seconds sooner and stuns what it cuts through for 0.4 seconds.' },
  },
  samurai: {
    q: { after: 'e', name: 'Flash Step', crit: true, text: 'out of Swift Step, the slash always crits.' },
    z: { after: 'q', name: 'Return Cut', echo: 0.4, text: 'drawn as you land, it cuts twice: the first enemy is cut again a beat later for 40%.' },
    w: { after: 'z', name: 'Waxing', prime: 1, text: 'every enemy the crescent cuts takes one more Open Wound.' },
    x: { after: 'w', name: 'Moonrise', stun: 0.5, text: 'the cut under the crescent lifts them: stunned for half a second (a boss keeps its feet).' },
    c: { after: 'x', name: 'Fallen Petals', prime: 1, slow: [0.4, 2], text: 'whatever this cuts takes one more Open Wound, and is slowed by 40% for 2 seconds.' },
    b1: { after: 'c', name: 'Patience', refund: 3, text: 'the blade thrown out of stillness comes back 3 seconds sooner.' },
    b2: { after: 'b1', name: 'Drawn Breath', more: 0.2, text: 'the cut from the waiting blade opens 20% deeper.' },
    b3: { after: 'b2', name: 'Still Water', back: [['z', 3]], text: 'sheathed as the wound opens: Hanging Cut comes 3 seconds sooner.' },
    r: { after: 'b3', name: 'Empty Mind', cdAll: 3, text: 'the Way taken from stillness: every other skill comes back 3 seconds sooner.' },
    e: { after: 'r', name: 'Wind Through Grass', refund: 3, prime: 1, text: 'the step comes back 3 seconds sooner and leaves an Open Wound on everything it cuts.' },
  },
  sharpshooter: {
    c: { after: 'e', name: 'Rolling Volley', more: 0.2, slow: [0.5, 2], text: 'loosed out of a roll, the arrow hits 20% harder and slows by 50% for 2 seconds.' },
    x: { after: 'c', name: 'Stake Down', stun: 0.6, text: 'the chained are pinned where they stand: stunned for 0.6 seconds (a boss keeps its feet).' },
    z: { after: 'x', name: 'Through the Pinned', crit: true, text: 'the dive onto what is chained always crits.' },
    q: { after: 'z', name: 'Wild Bounce', more: 0.2, prime: 1, text: 'the ricochet hits 20% harder, and your dragon turns to what it struck.' },
    b1: { after: 'q', name: 'Scent of Blood', refund: 3, text: 'sent after the ricochet, the dragon can be sent again 3 seconds sooner.' },
    b2: { after: 'b1', name: 'Wyrm Spotter', crit: true, text: 'with the dragon to show where, the arrow from the sky always crits.' },
    w: { after: 'b2', name: 'Held Breath', back: [['b3', 4]], text: 'breathing as the sky falls: Dragonback comes 4 seconds sooner.' },
    b3: { after: 'w', name: 'Full Draw', more: 0.25, text: 'mounted on a steady breath, its fire falls 25% harder still.' },
    r: { after: 'b3', name: 'Second Dragon', refund: 5, text: 'out of the saddle and into Dragonsight: it comes back 5 seconds sooner.' },
    e: { after: 'r', name: 'Victory Roll', refund: 4, mend: 0.04, text: 'the roll after Dragonsight wakes comes back 4 seconds sooner and gives you 4% of your health.' },
  },
  windrunner: {
    q: { after: 'e', name: 'Second Gust', more: 0.25, push: 2, text: 'out of a roll, the gust hits 25% harder and throws them 2 m further.' },
    z: { after: 'q', name: 'Tailgust', crit: true, text: 'the column called up behind the gust always crits.' },
    w: { after: 'z', name: 'Gale Volley', more: 0.2, text: 'the darts out of a fresh Updraft hit 20% harder.' },
    x: { after: 'w', name: 'Nail the Wind', stun: 0.5, text: 'the arrow after the darts pins them: stunned for half a second (a boss keeps its feet).' },
    c: { after: 'x', name: 'Long Way Home', prime: 1, slow: [0.4, 2], text: 'everything the arrow passes is Windswept and slowed by 40% for 2 seconds.' },
    b2: { after: 'c', name: 'Long Road', back: [['b3', 4]], text: 'the twister sent after a Homeward Arrow brings Turning Wind 4 seconds sooner.' },
    b3: { after: 'b2', name: 'Eye Wall', pull: true, text: 'the turning wind behind a twister drags what it strikes to you.' },
    b1: { after: 'b3', name: 'Riding the Gyre', ready: 'e', text: 'Evasive Roll is ready at once.' },
    e: { after: 'b1', name: 'Folded Wings', back: [['z', 3]], mend: 0.03, text: 'rolling out of the landing: Updraft comes 3 seconds sooner and you get 3% of your health.' },
  },
  grovekeeper: {
    z: { after: 'e', name: 'Quick Hedge', more: 0.3, prime: 1, text: 'out of the bound, the hedge strikes 30% harder and leaves everything it strikes Thorned.' },
    x: { after: 'z', name: 'Briar Pin', stun: 0.5, prime: 1, text: 'the Elder getting up behind the hedge pins them in briars: stunned for half a second (a boss keeps its feet) and Thorned.' },
    c: { after: 'x', name: 'Thorned Seed', more: 0.25, prime: 1, text: 'the pod is full of thorns: 25% harder, and everything it strikes is Thorned.' },
    q: { after: 'c', name: 'Quickroot', back: [['w', 3]], text: 'planted on sown ground: Spirit Song comes 3 seconds sooner.' },
    w: { after: 'q', name: 'Chorus', cdAll: 1, mend: 0.03, text: 'sung as a spirit takes root: every other skill 1 second sooner, and 3% of your health back.' },
    b1: { after: 'w', name: 'Old Heart', refund: 4, text: 'planted to the song, Heartwood comes back 4 seconds sooner.' },
    b3: { after: 'b1', name: 'Deep Roots Run', more: 0.3, stun: 0.4, text: 'the spirits leap from beside the sapling 30% harder and stun where they land for 0.4 seconds (a boss keeps its feet).' },
    b2: { after: 'b3', name: 'Spring Sap', mend: 0.05, prime: 1, text: 'the gift after the uprooting gives you 5% of your health, and the briars leave what they lash Thorned.' },
    r: { after: 'b2', name: 'Grove Wakes', cdAll: 3, text: 'the grove wakes to the gift: every other skill comes back 3 seconds sooner.' },
    e: { after: 'r', name: 'Falling Leaf', refund: 4, text: 'the bound from the grove comes back 4 seconds sooner.' },
  },
  assassin: {
    q: { after: 'e', name: 'From the Dark', crit: true, text: 'out of an Ambush, the stab always crits.' },
    z: { after: 'q', name: 'Pinned Shadow', stun: 0.6, prime: 1, text: 'the needle after the stab pins what it passes through: stunned for 0.6 seconds (a boss keeps its feet) and Exposed.' },
    x: { after: 'z', name: 'Reel In', pull: true, text: 'the whirl after a needle reels everything it cuts in to you.' },
    c: { after: 'x', name: 'Crossed Fangs', echo: 0.35, text: 'the dagger out of the whirl cuts twice: the first enemy is cut again a beat later for 35%.' },
    w: { after: 'c', name: 'Blooming', refund: 5, text: 'the lotus after the dagger comes back 5 seconds sooner.' },
    b1: { after: 'w', name: 'Hush Now', refund: 3, prime: 1, text: 'over the bloom, the dark comes back 3 seconds sooner, and what it falls on is Exposed.' },
    b2: { after: 'b1', name: 'Silent Return', back: [['z', 3]], text: 'the dash out of the dark brings Black Needle 3 seconds sooner.' },
    b3: { after: 'b2', name: 'Crossroads', more: 0.2, text: 'the cross laid where you came back falls 20% harder.' },
    r: { after: 'b3', name: 'Last Rites', refund: 6, mend: 0.05, text: 'the Requiem after the cross comes back 6 seconds sooner and gives you 5% of your health.' },
    e: { after: 'r', name: 'Vanish', within: 6, refund: 6, text: 'the Ambush out of a Requiem comes back 6 seconds sooner.' }, // (within 6: the Requiem itself takes a while)
  },
  shadowdancer: {
    q: { after: 'e', name: 'Star Step', prime: 1, text: 'out of Nightstep, the kunai leaves what it strikes Bladed.' },
    z: { after: 'q', name: 'Follow the Star', slow: [0.4, 2], text: 'the fangs after the kunai slow what they cut by 40% for 2 seconds.' },
    x: { after: 'z', name: 'Sleight of Fangs', pull: true, text: 'the slip after the fangs draws what it cuts in to you.' },
    c: { after: 'x', name: 'Crescent Cut', stun: 0.4, text: 'the dagger thrown out of the slip stuns what it cuts for 0.4 seconds (a boss keeps its feet).' },
    b1: { after: 'c', name: 'Ready Blades', refund: 3, text: 'the blades thrown after the dagger come back 3 seconds sooner.' },
    b2: { after: 'b1', name: 'Moonlit Path', stun: 0.4, prime: 1, text: 'the crescent along the hanging blades stuns what it cuts for 0.4 seconds (a boss keeps its feet) and leaves it Bladed.' },
    w: { after: 'b2', name: 'Long Shadow', refund: 3, text: 'the shadow thrown after the moon comes back 3 seconds sooner.' },
    b3: { after: 'w', name: 'Umbra', back: [['b1', 3]], text: 'trading places with a fresh shadow brings Hanging Blades 3 seconds sooner.' },
    r: { after: 'b3', name: 'Midnight', mend: 0.05, text: 'the Verdict after an Eclipse gives you 5% of your health.' },
    e: { after: 'r', name: 'Dawn Step', within: 6, refund: 3, text: 'Nightstep after the Verdict comes back 3 seconds sooner.' }, // (within 6: the Verdict lasts 3)
  },
  corsair: {
    x: { after: 'e', name: 'Boarding Spin', more: 0.3, text: 'landing off the grapple, the slip cuts 30% harder.' },
    c: { after: 'x', name: 'Gun Crew', more: 0.25, text: 'the gun set down straight after the slip fires 25% harder.' },
    z: { after: 'c', name: 'Loose Powder', crit: true, text: 'powder poured straight after the gun is set always crits.' },
    q: { after: 'z', name: 'Second Barrel', echo: 0.5, text: 'the shot that lights the powder is shot again a beat later for 50%.' },
    b1: { after: 'q', name: 'Quick Coin', refund: 3, text: 'the coin tossed through the smoke comes back 3 seconds sooner.' },
    b2: { after: 'b1', name: 'Bought and Bound', more: 0.3, stun: 0.5, text: 'the chain shot under a coin still in the air hits 30% harder and stuns what it binds for half a second (a boss keeps its feet).' },
    w: { after: 'b2', name: 'Hot Dice', back: [['b3', 5]], text: 'dice rolled with the chain still swinging: Double or Nothing comes 5 seconds sooner.' },
    b3: { after: 'w', name: 'Loaded Odds', refund: 6, text: 'the wager made on a fresh roll comes back 6 seconds sooner.' },
    r: { after: 'b3', name: 'Ghost Wager', cdAll: 3, text: 'the tide called on a wager: every other skill comes back 3 seconds sooner.' },
    e: { after: 'r', name: 'Swing Aboard', refund: 3, text: 'the grapple off the ghost ship comes back 3 seconds sooner.' },
  },
  pyromancer: {
    z: { after: 'e', name: 'Trailfire', prime: 1, text: 'the Fire Whirl out of a Flamestep sets 2 more burns on everything it reaches first.' },
    q: { after: 'z', name: 'Into the Whirl', more: 0.15, text: 'the Firebrand after the whirl hits 15% harder.' },
    x: { after: 'q', name: 'Open Hands', prime: 1, slow: [0.3, 2], text: 'the Torrent after a Firebrand sets 2 more burns on what it strikes and slows it by 30% for 2 seconds.' },
    c: { after: 'x', name: 'All at Once', stun: 0.4, prime: 1, text: 'Combustion after the Torrent stuns what it strikes for 0.4 seconds (a boss keeps its feet) and sets 2 more burns.' },
    w: { after: 'c', name: 'From the Ashes', refund: 2, text: 'the Volcano raised after a Combustion comes back 2 seconds sooner.' },
    b1: { after: 'w', name: 'Off the Rim', more: 0.2, refund: 2, text: 'the Blast Jump after a Volcano hits 20% harder and comes back 2 seconds sooner.' },
    b3: { after: 'b1', name: 'Sunrise', more: 0.25, text: 'the sun rolled after a Blast Jump burns 25% harder.' },
    b2: { after: 'b3', name: 'Inferno Draw', crit: true, text: 'the Backdraft after a Rolling Sun always crits.' },
    r: { after: 'b2', name: 'Rebirth', mend: 0.08, text: 'the Phoenix rising from the Backdraft gives you 8% of your health.' },
    e: { after: 'r', name: 'Phoenix Step', refund: 3, text: 'the Flamestep after the Phoenix comes back 3 seconds sooner.' },
  },
  frostbinder: {
    z: { after: 'e', name: 'Cold Shoulder', prime: 1, text: 'the Flash Freeze out of a Rimestep leaves 2 more Hoarfrost on everything it reaches.' },
    q: { after: 'z', name: 'Through the Glass', more: 0.2, text: 'the lance after a Flash Freeze strikes 20% harder.' },
    x: { after: 'q', name: 'Sharp Edges', crit: true, text: 'the Skate after a Frost Lance always crits.' },
    w: { after: 'x', name: 'Heavy Orb', more: 0.25, text: 'the orb called after a Skate cuts and shatters 25% harder.' },
    c: { after: 'w', name: 'Cold Snap', stun: 0.5, text: 'the icicle after the orb freezes them in their steps: stunned for half a second (a boss keeps its feet).' },
    b1: { after: 'c', name: 'Flash Frozen', refund: 3, text: 'Deep Freeze after the icicle comes back 3 seconds sooner.' },
    b2: { after: 'b1', name: 'Bite Down', more: 0.25, text: 'the Icejaw shut round the ice strikes 25% harder.' },
    b3: { after: 'b2', name: 'Calving', more: 0.2, stun: 0.4, text: 'the glacier after the Icejaw hits 20% harder and stuns for 0.4 seconds (a boss keeps its feet).' },
    r: { after: 'b3', name: 'Deep Winter', mend: 0.06, cdAll: 2, text: "Winter's Hands called from the glacier give you 6% of your health, and every other skill comes 2 seconds sooner." },
    e: { after: 'r', name: 'Ice Step', refund: 3, text: 'the Rimestep after the sword comes back 3 seconds sooner.' },
  },
  leymage: {
    z: { after: 'e', name: 'Stepping Mark', more: 0.2, text: 'the Well opened out of a Ley Step strikes 20% harder.' },
    q: { after: 'z', name: 'First Drink', more: 0.2, text: 'the first bolt after the Well strikes 20% harder.' },
    x: { after: 'q', name: 'Follow the Bolt', prime: 1, text: 'the stars thrown after a bolt leave everything they strike bearing your Ley Mark.' },
    c: { after: 'x', name: 'Sky and Ground', stun: 0.4, text: 'the Upfall after a Starfall stuns what it strikes for 0.4 seconds (a boss keeps its feet).' },
    w: { after: 'c', name: 'Inner Circle', refund: 3, text: 'the circle after an Upfall comes back 3 seconds sooner.' },
    b1: { after: 'w', name: 'Circles Meet', more: 0.25, text: 'the Wide Orbit begun inside your circle strikes 25% harder.' },
    b2: { after: 'b1', name: 'Taut Line', stun: 0.5, prime: 1, text: 'the tether after a Wide Orbit stuns what it ties for half a second more (a boss keeps its feet).' },
    b3: { after: 'b2', name: 'Undercurrent', more: 0.3, text: 'the Undertow after a tether breaks the ground 30% harder.' },
    r: { after: 'b3', name: 'Surfacing', crit: true, text: 'the Cataclysm called as you surface always crits.' },
    e: { after: 'r', name: 'Aftershock Step', refund: 3, text: 'the Ley Step after the Cataclysm comes back 3 seconds sooner.' },
  },
  ...on(M_FOLLOWS), // (the Mender: menderpaths.js, only while it is open)
};

/** This subclass's follow-up for a skill, or null. */
export const followOf = (spec, slot) => (FOLLOWS[spec] && FOLLOWS[spec][slot]) || null;
/** The skill a follow-up opens: what comes after `slot` in this kit's loop, or null. */
export const followInto = (spec, slot) => { const F = FOLLOWS[spec]; if (!F) return null; for (const k in F) if (F[k].after === slot) return k; return null; };

/** Lay this subclass's own primer on an enemy (what its chain reactions look for). */
export function primeOn(w, e, spec, pid) {
  if (!e || e.dead || e.def.dummy && spec === 'bulwark') return;
  const R = REACTIONS[spec], now = w.time;
  if (R && R.mark) { const fresh = !(e.cmT > now && e.cmSpec === spec && e.cmPid === pid); e.cmT = now + R.mark.lasts; e.cmPid = pid; e.cmSpec = spec; if (fresh && R.mark.show) w.emit('primed', { spec, name: R.primer, id: e.id, x: e.x, z: e.z, lasts: R.mark.lasts }); return; }
  switch (spec) {
    case 'bulwark': w.sigTaunt(e, 3); break;
    case 'samurai': e.woundN = Math.min(5, (e.woundT > 0 && e.woundPid === pid ? e.woundN || 0 : 0) + 1); e.woundT = 8; e.woundPid = pid; break;
    case 'assassin': e.exposedT = Math.max(e.exposedT || 0, 3); e.exposedPid = pid; break;
    case 'pyromancer': w.addBurn(e, 2); break;
    case 'frostbinder': w.addFrost(e, 2); break;
    case 'leymage': { const fresh = !(e.leyMarkT > now && e.leyMarkPid === pid); if (fresh) e.leySince = now; e.leyMarkT = now + LEY_MARK.lasts; e.leyMarkPid = pid; if (fresh) w.emit('leyMark', { id: e.id, x: e.x, z: e.z, lasts: LEY_MARK.lasts }); break; }
    case 'sharpshooter': { const h = w.heroByPid(pid); if (h) { h.player.lastHitId = e.id; h.player.lastHitAt = w.time; } break; } // the dragon turns to it
    default: break;
  }
}

const usable = (opts) => opts && opts.source && !opts.chainEcho && !opts.dot && !opts.sigPet && !opts.basic;

export const followMethods = {
  /** A skill went off (castAbility): if it follows the one its twist names, the twist begins. */
  followCast(slot) {
    const p = this.player, spec = p && p.spec;
    if (!spec || this.recasting || this.sigEchoing || this.trial || this.verdictCast) return; // (the Verdict's own throws are not yours)
    const prev = p.fuPrev, fu = followOf(spec, slot);
    p.fuPrev = { slot, at: this.time };
    if (!fu || !prev || prev.slot !== fu.after || this.time - prev.at > (fu.within || FOLLOW.window) || !this.abilityUnlocked(slot)) return;
    (p.fus || (p.fus = {}))[slot] = { until: this.time + FOLLOW.lasts, ids: [], once: false };
    if (p.cd) {
      if (fu.refund && p.cd[slot] > 0) this.cdShave(slot, fu.refund); // (1.74.35) a share of its cooldown, as written at its own pace (world.js cdShave)
      for (const [s, secs] of fu.back || []) if (p.cd[s] > 0) this.cdShave(s, secs);
      if (fu.cdAll) for (const s in p.cd) if (s !== slot && p.cd[s] > 0) this.cdShave(s, fu.cdAll);
      if (fu.ready && p.cd[fu.ready] > 0) p.cd[fu.ready] = 0;
    }
    if (fu.mend && !p.dead) this.healPlayer(p.stats.maxHp * fu.mend, true);
    this.emit('chain', { spec, slot, name: fu.name, follow: true, x: p.x, z: p.z, n: 1, radius: 1.6 });
  },
  /** Before a hit's damage is settled: a twist's own strength and its sure crit. */
  followBefore(e, opts) {
    const p = this.player, f = p.fus && usable(opts) && p.fus[opts.source];
    if (!f || this.time > f.until) return 1;
    const fu = followOf(p.spec, opts.source);
    if (!fu) return 1;
    if (fu.crit) opts.forceCrit = true;
    return 1 + (fu.more || 0);
  },
  /** After a hit: what a twist does to what it strikes. */
  followStruck(e, dmg, opts) {
    const p = this.player, f = p && p.fus && usable(opts) && p.fus[opts.source];
    if (!f || this.time > f.until || !(dmg > 0)) return;
    const fu = followOf(p.spec, opts.source);
    if (!fu || f.ids.includes(e.id)) return;
    f.ids.push(e.id);
    if (!e.dead) {
      const boss = e.def.boss || e.def.dummy;
      if (fu.stun && !boss) this.stun(e, fu.stun);
      if (fu.slow && !e.def.boss) { e.slowT = Math.max(e.slowT || 0, fu.slow[1]); e.slow = Math.max(e.slow || 0, fu.slow[0]); }
      if (fu.prime) primeOn(this, e, p.spec, this.cur.pid);
      if ((fu.pull || fu.push) && !boss) {
        const dd = Math.max(0.01, dist(e.x, e.z, p.x, p.z));
        const gap = fu.pull ? -Math.max(0, dd - (e.radius + 1.2)) : fu.push; // (knockback slows at 9/s)
        e.kx = ((e.x - p.x) / dd) * gap * 9; e.kz = ((e.z - p.z) / dd) * gap * 9;
      }
    }
    if (!f.once && (fu.burst || fu.leap || fu.echo)) { f.once = true; this.delayed.push({ t: fu.echo ? 0.3 : 0.08, kind: 'chain', follow: true, spec: p.spec, slot: opts.source, pid: this.cur.pid, id: e.id, x: e.x, z: e.z, dmg }); }
  },
  /** The once-a-twist blow: a burst round the first enemy, a leap to the nearest others, or the same enemy again. */
  followDelayed(d) {
    const fu = followOf(d.spec, d.slot);
    if (!fu) return;
    const e = this.enemyById(d.id), x = e ? e.x : d.x, z = e ? e.z : d.z, live = (o) => !o.dead && o.state !== 'spawn';
    const opts = { source: d.slot, chainEcho: true, canCrit: false };
    let n = 0, to;
    if (fu.echo && e && live(e)) { this.hitEnemy(e, d.dmg * fu.echo, { source: d.slot, chainEcho: true }); n = 1; }
    if (fu.burst) for (const o of this.enemies) { if (!live(o) || o.id === d.id || dist(o.x, o.z, x, z) > fu.burst.radius + o.radius) continue; this.hitEnemy(o, d.dmg * fu.burst.share, opts); n++; }
    if (fu.leap) {
      const others = this.enemies.filter((o) => live(o) && o.id !== d.id && dist(o.x, o.z, x, z) <= fu.leap.reach + o.radius).sort((a, b) => dist(a.x, a.z, x, z) - dist(b.x, b.z, x, z)).slice(0, fu.leap.most);
      for (const o of others) { this.hitEnemy(o, d.dmg * fu.leap.share, opts); if (fu.prime && !o.dead) primeOn(this, o, d.spec, d.pid); n++; }
      to = others.map((o) => [o.x, o.z]);
    }
    this.emit('chain', { spec: d.spec, slot: d.slot, name: fu.name, follow: true, again: true, x, z, n, ...(fu.burst ? { radius: fu.burst.radius } : {}), ...(to ? { to } : {}) });
  },
};
