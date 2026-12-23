// The progression observatory: one hero played from level 1 by the journey bot (test/contract/journey.mjs: it follows
// the quest trail, fights, drinks, auto-equips and spends its points, knowing only what the screen says), with
// everything that bears on "how does growing stronger feel" written down as it happens.
//
// Ko Ko, 23 December 2026: "the highly dark area such as game progression (gear acquired at what time, lucky drops
// that feel good but not make the game trivial, sparking curiosity and wanting to learn the game) which i have not
// figured out how to test (it is the most important part of these types of games)".
//
//   node tools/progress/observe.mjs <cls> <spec> <seed> <hours> <out.json> [skill 0..1]
//
// What it records (seconds of play throughout):
//   samples   every 30 s: level, Combat Power (power.js), gold, map, deaths so far
//   upgrades  each time what is worn changes: slot, the piece, Combat Power before and after, where it came from
//             (a drop picked up, a quest's reward, bought, made) as far as the events say
//   drops     each piece of gear that fell: rarity, whether it was an upgrade when picked up
//   fresh     each "something new": a level with a skill or system unlocked, a job advanced, a tier opened, a map
//             first entered, a quest first taken or handed in, a boss first felled, a rarity first seen
//   fights    how long ordinary enemies took to fell (first blow to death), in five-minute buckets with the hero's
//             level, so the minutes before and after a big upgrade can be compared
//   deaths    when and where
// tools/progress/report.py turns two folders of these (heroes who trust "Equip every upgrade", and heroes run with
// INFORMED=1) into the small tables the observatory's charts page reads.
import { writeFileSync } from 'node:fs';
import { journey } from '../../test/contract/journey.mjs';
import { steadyRatings } from '../../src/power.js';
import { GEAR_SLOTS } from '../../src/sim/gear.js';
import { ORE_TIERS, oreId, CRAFT, SHOP_GEAR } from '../../src/sim/gearsources.js';
import { plusCap } from '../../src/sim/items.js';
const ratings = (w) => steadyRatings(w); // nothing temporary counted: the number moves only when the hero really grows

const [cls = 'warrior', spec = 'berserker', seedS = '1', hoursS = '2', out = '/tmp/observe.json', skillS = '0.4'] = process.argv.slice(2);
const seed = +seedS, hours = +hoursS, skill = +skillS;

const O = { cls, spec, seed, hours, skill, samples: [], upgrades: [], drops: [], fresh: [], fights: [], deaths: [], wall: 0 };
const RARITY = ['common', 'fine', 'rare', 'ancient', 'immortal', 'eternal'];
let hooked = false, lastSample = -1e9, lastWorn = null, lastItems = {}, lastLevel = 0, lastMap = null, lastQuestDone = -1e9;
let cpPrev = 0, cpPrevLv = 0;
const cameFrom = new WeakMap(); // a piece -> how it was come by, where an event says
const seenMaps = new Set(), seenRarity = new Set(), seenBoss = new Set(), seenQuestTake = new Set(), seenQuestDone = new Set();
const firstHit = new Map(); // enemy id -> seconds of the first blow on it
let bucket = null; // { t0, n, sum, max, level }
const T = (w) => w.ticks / 60;
const wornSig = (p) => { const o = {}; for (const s in p.equipped) { const it = p.equipped[s]; o[s] = it ? `${it.uid || it.id || it.name}|${it.plus || 0}|${it.rarity || 0}|${it.flame ? JSON.stringify(it.flame).length : 0}|${it.pot ? JSON.stringify(it.pot).length : 0}` : ''; } return o; };
const brief = (it) => it ? { name: it.name, rarity: it.rarity, lvl: it.level || it.lvl || it.req || null, plus: it.plus || 0, set: it.set || null } : null;
const fresh = (w, kind, what) => O.fresh.push({ t: Math.round(T(w)), lv: w.player.level, kind, what });

const known = new WeakSet(); let lastGive = { t: -1e9, how: '' };
/** Every piece newly in the bag or worn: how it was come by, if nothing has said yet (a quest handed in or a cache opened just now). */
function newPieces(w, t) {
  const p = w.player;
  for (const it of [...Object.values(p.equipped || {}), ...(p.bag || [])]) {
    if (!it || typeof it !== 'object' || known.has(it)) continue;
    known.add(it);
    if (!cameFrom.has(it)) cameFrom.set(it, t - lastGive.t < 1.5 ? lastGive.how : t < 1 ? 'start' : 'other');
  }
}
/**
 * What the journey bot does not do and a player does: gear is made at the Anvil (gearsources.js: a piece of any tier
 * whose boss has fallen to you, for 12 of its Ore and gold) and bought for Boss Coins (the 160 and 180 sets). Every
 * ten seconds: for the best tier open to this hero that they are of a level to wear, a piece for the first slot
 * still in an older tier, if they can pay. One piece at a time, as a player would press it. CRAFT=0 turns it off
 * (the bot as it was: quests, drops and caches only).
 */
const CRAFTS = process.env.CRAFT !== '0';
O.crafts = CRAFTS;
// INFORMED=1: the hero follows the amber arrow (journey's `anvilwise`): wears a higher level's piece the Anvil would
// make the better one and works it. Without it: a player who trusts "Wear upgrades" alone.
const INFORMED = process.env.INFORMED === '1';
O.informed = INFORMED;
function shopping(w) {
  const p = w.player;
  if (!CRAFTS || p.dead || !p.misc) return;
  const room = !p.bag || !w.bagSize || p.bag.length < w.bagSize(p);
  if (!room) return;
  const wornTier = (slot) => (p.equipped[slot] && p.equipped[slot].tier) || 0;
  for (const tier of [180, 160]) {
    if (!SHOP_GEAR[tier] || p.level < tier || (p.misc.coin || 0) < SHOP_GEAR[tier]) continue;
    const slot = GEAR_SLOTS.find((sl) => wornTier(sl) < tier && !(p.bag || []).some((it) => it && it.slot === sl && (it.tier || 0) >= tier));
    if (slot) { w.command({ type: 'buyGear', tier, slot }); return; }
  }
  for (const tier of [...ORE_TIERS].reverse()) {
    if (!(p.tiersOpen && p.tiersOpen[tier]) || tier > p.level) continue;
    if ((p.misc[oreId(tier)] || 0) < CRAFT.ore || (p.gold || 0) < CRAFT.gold(tier)) break; // the best tier they can wear: wait for it, do not spend on an older one
    const slot = GEAR_SLOTS.find((sl) => wornTier(sl) < tier && !(p.bag || []).some((it) => it && it.slot === sl && (it.tier || 0) >= tier));
    if (slot) w.command({ type: 'craftGear', tier, slot });
    break;
  }
}
// WHATIF=transfer: a rule the game does NOT have, tried here to see what it would do. When a higher level's piece
// in the bag is the one to work on (World.anvilPicks), the hero changes to it and the old piece's + passes to it,
// one less, as MapleStory's Transfer Hammer does (never past the new piece's own limit, nor past +10); the old piece
// is used up. Nothing is paid. This is the one place the observatory changes the run, and only when asked to.
const WHATIF = process.env.WHATIF || '';
O.whatif = WHATIF;
function whatIf(w) {
  const p = w.player;
  if (WHATIF !== 'transfer' || p.dead || !w.anvilPicks) return;
  const picks = w.anvilPicks();
  for (const slot in picks) {
    const i = picks[slot], it = p.bag[i], old = p.equipped[slot];
    if (!it || !old) continue;
    it.plus = Math.max(it.plus || 0, Math.min((old.plus || 0) - 1, plusCap(it), 10));
    p.equipped[slot] = it; p.bag.splice(i, 1);
    w.recalcStats(); O.transfers = (O.transfers || 0) + 1;
    break;
  }
}
function hook(w) {
  hooked = true;
  const command = w.command.bind(w);
  w.command = (c) => { if (c && (c.type === 'claimQuest' || c.type === 'openCache')) lastGive = { t: T(w), how: c.type === 'claimQuest' ? 'quest' : 'cache' }; return command(c); };
  const emit = w.emit.bind(w);
  w.emit = (type, ev) => {
    try {
      const t = T(w), p = w.player;
      if (type === 'damage' && ev && ev.who === 'enemy' && ev.id != null && !firstHit.has(ev.id)) firstHit.set(ev.id, t);
      else if (type === 'death' && ev) {
        const t0 = firstHit.get(ev.id);
        firstHit.delete(ev.id);
        if (ev.boss) { if (!seenBoss.has(ev.enemyType)) { seenBoss.add(ev.enemyType); fresh(w, 'boss', ev.enemyType); } }
        else if (t0 != null && !ev.elite) {
          const k = Math.floor(t / 300);
          if (!bucket || bucket.k !== k) { if (bucket) O.fights.push(bucket); bucket = { k, t: k * 300, n: 0, sum: 0, max: 0, lv: p.level }; }
          const d = t - t0; bucket.n++; bucket.sum += d; if (d > bucket.max) bucket.max = d;
        }
        if (firstHit.size > 400) firstHit.clear();
      } else if (type === 'lootDrop' && ev) {
        O.drops.push({ t: Math.round(t), lv: p.level, rarity: ev.rarity, set: ev.set || null });
        if (!seenRarity.has(ev.rarity)) { seenRarity.add(ev.rarity); fresh(w, 'rarity', RARITY[ev.rarity] || String(ev.rarity)); }
      } else if (type === 'pickup' && ev && ev.item && ev.item.slot) cameFrom.set(ev.item, 'drop');
      else if (type === 'levelUp' && ev) { if (ev.unlocked && (Array.isArray(ev.unlocked) ? ev.unlocked.length : true)) fresh(w, 'unlock', Array.isArray(ev.unlocked) ? ev.unlocked.map((u) => (u && (u.name || u.id || u.slot)) || String(u)).join(', ') : String(ev.unlocked)); }
      else if (type === 'gearCrafted' && ev) { lastGive = { t, how: ev.shop ? 'shop' : 'craft' }; O.made = (O.made || 0) + 1; (O.madeList = O.madeList || []).push({ t: Math.round(t), lv: p.level, tier: ev.tier, slot: ev.slot, rarity: ev.rarity, shop: !!ev.shop }); }
      else if (type === 'craftOpened' && ev) fresh(w, 'craftTier', ev.tier);
      else if (type === 'jobAdvanced') fresh(w, 'job', (ev && (ev.spec || ev.tier || ev.name)) || 'advanced');
      else if (type === 'tierUnlocked') fresh(w, 'tier', (ev && (ev.tier || ev.name)) || 'tier');
      else if (type === 'playerDeath') O.deaths.push({ t: Math.round(t), lv: p.level, map: w.map && w.map.id });
    } catch (e) { /* the observatory must never change the run */ }
    return emit(type, ev);
  };
}

function peek(w) {
  if (!hooked) hook(w);
  const p = w.player, t = T(w);
  if (w.ticks % 6 === 0) newPieces(w, t);
  if (w.ticks % 600 === 0) shopping(w);
  if (WHATIF && w.ticks % 120 === 60) whatIf(w);
  if (w.ticks % 30 !== 0) return;
  // what is worn: for each slot that changed, the hero's Combat Power with the old piece and with the new, at this
  // same moment (so a level gained meanwhile is not counted as the piece's doing)
  const sig = wornSig(p);
  const cpHere = ratings(w).cp; // (every half second of play: what the anvil added is read against the moment before)
  if (lastWorn) {
    for (const s in sig) {
      if (sig[s] === lastWorn[s] || !sig[s]) continue;
      const now = p.equipped[s], was = lastItems[s] || null;
      let cp0 = 0, cp1 = 0;
      try { cp1 = ratings(w).cp; p.equipped[s] = was; cp0 = ratings(w).cp; } finally { p.equipped[s] = now; }
      const same = was && now && (was === now || (was.uid != null && was.uid === now.uid));
      const from = same ? ((now.plus || 0) !== (lastWorn[s].split('|')[1] | 0) ? 'anvil' : 'reworked') : cameFrom.get(now) || 'other';
      if (same && p.level === cpPrevLv && cpPrev > 0) cp0 = cpPrev; // the same piece, worked on: against the hero half a second ago
      O.upgrades.push({ t: Math.round(t), lv: p.level, slot: s, item: brief(now), was: brief(was), cp0, cp1, gain: cp0 > 0 ? +(cp1 / cp0 - 1).toFixed(4) : null, from });
    }
  }
  lastWorn = sig; lastItems = { ...p.equipped };
  cpPrev = cpHere; cpPrevLv = p.level;
  if (w.map && w.map.id !== lastMap) { lastMap = w.map.id; if (!seenMaps.has(lastMap)) { seenMaps.add(lastMap); fresh(w, 'map', lastMap); } }
  for (const id in p.quests) {
    const st = p.quests[id].s;
    if (!seenQuestTake.has(id)) { seenQuestTake.add(id); fresh(w, 'questTaken', id); }
    if (st === 'done' && !seenQuestDone.has(id)) { seenQuestDone.add(id); fresh(w, 'questDone', id); lastQuestDone = t; }
  }
  if (p.level !== lastLevel) { lastLevel = p.level; O.fresh.push({ t: Math.round(t), lv: p.level, kind: 'level', what: p.level }); }
  if (t - lastSample >= 30) {
    lastSample = t;
    const r = ratings(w);
    O.samples.push({ t: Math.round(t), lv: p.level, cp: r.cp, might: r.might, resolve: r.resolve, gold: Math.round(p.gold || 0), map: w.map && w.map.id, dead: O.deaths.length });
  }
}

const t0 = Date.now();
const R = journey({ cls, spec, seed, skill, hours, until: '__never__', peek, anvilwise: INFORMED });
if (bucket) O.fights.push(bucket);
if ((R.deaths || []).length) O.deaths = R.deaths.map((d) => ({ t: d.t, lv: d.lv, map: d.map, foe: d.foe || null, doing: d.doing || null }));
O.wall = Math.round((Date.now() - t0) / 1000);
O.end = { seconds: Math.round(R.seconds || 0), level: R.level, ok: R.ok, why: R.end, time: R.time, from: R.from, stuck: (R.stuck || []).length, silent: (R.silent || []).length, silentList: (R.silent || []).slice(0, 40), stuckList: (R.stuck || []).slice(0, 40), why: R.why || {}, bossTries: R.bossTries || {}, maps: R.maps || {}, errors: (R.errors || []).slice(0, 5) };
writeFileSync(out, JSON.stringify(O));
console.log(`${cls}/${spec} seed ${seed}: ${hours} h asked, ${(O.end.seconds / 3600).toFixed(2)} h played, level ${O.end.level}, ${O.upgrades.length} gear changes, ${O.drops.length} drops, ${O.deaths.length} deaths, ${O.fresh.length} new things, ${O.wall}s of machine time`);
