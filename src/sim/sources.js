// Where things come from (0.67): worked out from the game's own tables, never written out by hand, so a
// tooltip's "Where to find more" stays true when a number changes or a new source is added. Each source
// below reads the table that actually pays out (the same one world.js uses); quests, the merchant's stock
// and wares, chests and boss hoards are scanned, so a new quest or ware that pays something shows up here
// by itself.
import { CONFIG } from '../config.js';
import { QUESTS, BOSS_LOOT } from './story.js';
import { ENEMIES } from './defs.js';
import { MERCHANT, GLASS, SIGIL, THIEF, RARE, REMNANT, EVENT_PAY, ELITE_SPOILS } from './surprises.js';
import { ODDS, ODD_BY_ID, ODD_CUR } from './oddments.js'; // (2.60.0)
import { CACHES, RARITIES } from './items.js';
import { WEEKLY_REWARD } from './trial.js';

const pct = (x) => `${+(x * 100).toFixed(x < 0.01 ? 2 : x < 0.1 ? 1 : 0)}%`;
const range = (a, b) => (a === b ? `${a}` : `${a} to ${b}`);
const list = (names, n = 4) => (names.length <= n ? names.join(', ') : `${names.slice(0, n).join(', ')} and ${names.length - n} more`);

/** The quests that pay `key` (reading every tier's reward), as one line each: "Come Home (20 to 80, once on each world tier)". */
function questLines(key) {
  const out = [];
  for (const q of Object.values(QUESTS)) {
    const rewards = q.tiers ? Object.values(q.tiers) : [q.reward || {}];
    const give = q.give || {};
    const ns = rewards.map((r) => r[key] || 0).concat(give[key] ? [give[key]] : []).filter((n) => n > 0);
    if (!ns.length) continue;
    const when = q.perTier ? ', once at each step past The Unmade' : q.repeat ? ', again and again' : q.act3 ? ', once a hero' : '';
    out.push({ name: q.name, n: range(Math.min(...ns), Math.max(...ns)), when });
  }
  if (!out.length) return [];
  const show = (o) => `${o.name} (${o.n}${o.when})`;
  if (out.length <= 3) return [`${out.length === 1 ? 'The quest' : 'Quests:'} ${out.map(show).join(', ')}`];
  // many: name the ones you can do again, and count the rest
  const again = out.filter((o) => o.when.includes('again') || o.when.includes('each step past'));
  const rest = out.length - again.length;
  return [...again.map((o) => `The quest ${show(o)}`), ...(rest ? [`${rest} ${again.length ? 'other ' : ''}quests along the story`] : [])];
}

/** What the travelling merchant sells of `kind` (his usual stock and the wares he brings some days). */
function merchantLines(kind, unit) {
  const out = [];
  for (const s of MERCHANT.stock) if (s.kind === kind) out.push(`${s.n ? `${s.n} ` : ''}for ${s.gold ? 'gold' : `${s.tickets} shards`}${s.chance ? ` (on ${pct(s.chance)} of his visits)` : ''}`);
  const total = MERCHANT.wares.reduce((a, w) => a + w.weight, 0);
  for (const w of MERCHANT.wares) {
    if (w.kind !== kind) continue;
    let none = 1;
    for (let i = 0; i < MERCHANT.wareSlots; i++) none *= 1 - w.weight / total;
    const each = 1 - none; // at least one slot of it
    out.push(`${w.n ? `${range(w.n[0], w.n[1])} ${unit} a pack` : 'one'} for ${w.goldEach ? 'gold' : `${w.tickets} shards`}, on ${pct(each)} of his visits`);
  }
  return out.length ? [`The travelling merchant: ${out.join('; ')}`] : [];
}

/** Boss hoards that pay `key` (keys or tickets), as a range. */
function bossLines(key, label) {
  const ns = Object.entries(BOSS_LOOT).filter(([, L]) => L[key] > 0);
  if (!ns.length) return [];
  const vals = ns.map(([, L]) => L[key]);
  return [`${label} (${range(Math.min(...vals), Math.max(...vals))} from each: ${list(ns.map(([id]) => ENEMIES[id] ? ENEMIES[id].name : id), 3)})`];
}

/** What Crake gives for shards or Wishdust, in words, and one thing's line. */
const oddNames = (cur) => ODDS.filter((o) => o.cur === cur).map((o) => o.name.replace(/^\d+ /, '').replace(/, a weapon glow$/, ' (a weapon glow)')).join(', ');
const oddLine = (id) => { const o = ODD_BY_ID[id]; return `Crake, in Haven, for ${o.cost} ${ODD_CUR[o.cur] === 'Shards' ? 'shards' : ODD_CUR[o.cur]} (${o.week} a week)`; };

/** Every place `key` comes from: 'fragment', 'glass', 'sigil', 'keys', 'tickets', 'dust', 'gold', 'scrap', 'essence'. */
export function sourcesOf(key) {
  const L = [];
  const add = (...lines) => L.push(...lines.filter(Boolean));
  if (key === 'fragment') {
    add('The daily bosses in the Boss Hall (from level 100)', 'The weekly bosses there', 'The Expedition Store, for Seals', 'The festival stall, while one is on', ...questLines('fragments'));
  } else if (key === 'glass') {
    add(...merchantLines('glass'), `Remnants (${pct(GLASS.remnant)})`, `Wishthieves (${pct(GLASS.thief)})`, `Storied enemies (${pct(GLASS.storied)})`);
    add('The palace stair under Asterfell, the first clear of each Peril', ...questLines('glass'));
  } else if (key === 'sigil') {
    add(`World events (${pct(SIGIL.event)})`, `Storied enemies (${pct(SIGIL.storied)})`, 'The palace stair under Asterfell, the first clear of each Peril', 'Mira, in the Wishkeep (Glasswork)', oddLine('sigil'));
  } else if (key === 'keys') {
    add(...bossLines('keys', 'Bosses'), ...questLines('keys'), ...merchantLines('keys', 'keys'));
  } else if (key === 'tickets') {
    add('The Echo Gauntlet and the World Boss, on the west side of Haven', `World events (${EVENT_PAY[1].tickets} to ${EVENT_PAY[5].tickets}) and Wishthieves (${THIEF.tickets})`);
    add(...bossLines('tickets', 'Bosses'), ...questLines('tickets'), `The Weekly Echo (${WEEKLY_REWARD.tickets} for each week you place)`, `Now and then, any enemy (${pct(CONFIG.TICKET_CHANCE)}; a big one ${pct(CONFIG.TICKET_HEAVY)})`);
  } else if (key === 'dust') {
    add(`Elites (${range(ELITE_SPOILS.dust[0], ELITE_SPOILS.dust[1])}), Storied enemies (${range(RARE.dust[0], RARE.dust[1])}), Remnants (${REMNANT.dust}) and Wishthieves (${THIEF.dust})`);
    add('Scrapping Mythic and better gear', 'World events and radiant chests', ...questLines('dust'), ...merchantLines('dust', 'Wishdust'), `The Weekly Echo (${WEEKLY_REWARD.dust} for each week you place)`);
  } else if (key === 'gold') {
    add('Every enemy, chest and boss', 'Most quests', 'Fish');
  } else if (key === 'scrap') {
    add('Scrapping gear you do not need (Shift+click it, or the scrap button)', ...questLines('scrap'));
  }
  return L;
}

/** What a resource is spent on, from the same tables (the wallet's "What it is for"). */
export function usesOf(key) {
  const warden = CACHES.warden;
  const best = warden.odds.map((w, r) => [w, r]).filter(([w]) => w > 0);
  const lo = best[0][1], imm = warden.odds[6];
  switch (key) {
    case 'gold': return ['The Anvil, and gear made from Ore', 'Potions, Mastery Books and Job Change Tokens', `Opening ${list(Object.values(CACHES).filter((c) => c.cost.gold).map((c) => c.name))} at Bram's forge`, 'Resetting stat points, skills and Hyper Stats', 'The travelling merchant'];
    case 'tickets': return ['Echo Rifts at a Waygate (1 each)', `Crake, in Haven: ${oddNames('tickets')}`, 'The travelling merchant'];
    case 'scrap': return ['The Anvil: every pass costs some'];
    case 'dust': return [`Crake, in Haven: ${oddNames('dust')}`];
    case 'keys': return [`Opening ${warden.name}s at Bram's forge in Haven (${RARITIES[lo].name} or better${imm ? `, ${imm}% Immortal` : ''}); Shift+click opens 10`];
    default: return [];
  }
}
