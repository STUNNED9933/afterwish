import { bandOf } from '../sim/battles.js'; // (2.114.0)
import { BOSS_DIFF } from '../sim/bossdiff.js'; // (2.107.0)
import { CALM, nameShown } from './calm.js'; // (2.111.0)
import { drawRooms } from './floors.js'; // (2.107.0)
import { RUNES } from '../sim/runes.js'; // (2.77.4)
import { MENDER } from '../sim/mender.js';
import { featLine } from './featcard.js'; // (2.64.0)
import { stillPoints, stepModeOf } from '../sim/stillpoint.js'; // (2.54.0)
import { stepTip, surgeTip } from './steptip.js'; // (2.62.0)
import { goodImg } from './goods.js'; // (2.52.0)
import { STICKER_BY_ID } from '../sim/emotes.js';
import { QSTR } from '../sim/qstring.js'; // (2.68.0)
import { LUNGE } from '../sim/lunge.js'; // (2.15.5)
import { TROVE_COLOR } from '../sim/troves.js'; // (1.74)
import { upgradesFor, EVO_TIER_JOB } from '../sim/evolve.js'; // (2.12.3) job upgrades
import { LEVELS_200 } from '../sim/levels200.js'; // (level 200)
import { aimsItself } from '../sim/aim.js';
import { popFresh } from './popguard.js';
import { HALLS as KEEP_HALLS } from '../sim/wishkeep.js'; // (1.71.3)
// (1.0) a quest's kind, as its icon in the tracker (the colours as in the journal)
const NIGHTMARE_TIER_HUD = 6; // (1.12.10) World Tier VI, Nightmare (as in sim/tiers)
import { JOBS, JOB_LEVEL } from '../sim/jobs.js'; // (1.24)
import { JOB3, ROT } from '../sim/jobs3.js'; // (1.74.38) the combos
import { ENL_SLOTS, ENLIGHTEN, enlightOf, enlightWhy } from '../sim/enlight.js'; // (1.75) X and C
import { AWAKEN, FEAT, awakenCount, AW_JOB } from '../sim/awaken.js'; // (1.76) Skill Awakenings
import { nextGoal } from './goals.js'; // (1.74.25)
import { gateLack } from '../sim/gates.js'; // (1.47)
import { masteryAutoKind } from '../sim/world.js'; // (1.35)
import { rankOf, rankIndex, rankCss } from '../sim/ranks.js'; // (1.21)
import { CLASSES } from '../sim/classes.js';
import { titleOf } from '../sim/titles.js';
import { echoSecs } from '../sim/loom.js'; // (1.10)
import { QUEST_CATS } from '../sim/story.js';
import { notReadyWhy, goBlock, unlockFirst, nextMain, idlePick, trainMap, isJobQuest, jobQuest } from './guide.js';
import { TABS as JOB_TABS } from '../sim/skilltree.js'; // (2.6.7) the job ladder, for the tracker's Next job row
import { LEY } from '../sim/newkits.js'; // (1.31) // (1.26.1); (1.29) the wait for the next main quest
const qIcon = (q) => `<i class="qcat-${q.cat || 'side'}" title="${(QUEST_CATS[q.cat] || QUEST_CATS.side).name}">${(QUEST_CATS[q.cat] || QUEST_CATS.side).icon}</i> `;
import { holdToRank } from '../input.js'; // (0.91.1)
// The heads-up display: health and EXP bars, ability bar with ranks, wave and
// boss status, enemy health bars, floating combat text, banners and hints.
// Plain DOM on top of the 3D canvas.
import { itemIconInner, paintedIcon } from './itemicons.js';
import { steadyRatings, signed } from '../power.js';
import { AFFIXES } from '../sim/endgame.js';
import { nightmareRank } from './nmrank.js';
import { remnantName } from '../sim/surprises.js';
import { CONFIG } from '../config.js';
import { burnLit, onRoad, roadReady, EMBER_CHEST } from '../sim/emberroad.js'; // (2.38.0)
import { USE, slotKind, useCount, useSays } from '../sim/consumables.js'; // (1.100) the potion slots
import { MANA } from '../sim/mana.js';
import { EVENTS } from '../sim/surprises.js';
import { ABILITIES, ABILITY_SLOTS, expToNext, savedLevels, rankBuff } from '../sim/defs.js';
import { BORROW_SLOTS, OATH } from '../sim/borrowed.js';
import { CLASS_SLOTS as CLASS_ONLY, JOB1 } from '../sim/classskills.js'; // (1.32) the class skills
import { BOOK_SLOTS, PASSIVE_SLOTS, BOOK_LEVELS, PASSIVE_LEVELS } from '../sim/skillbook.js';
import { PAIRS, pairRole } from '../sim/pairs.js'; // (2.15.2)
import { traitsHtml } from './traits.js'; // (1.104)
import { saveOf } from './traitcards.js'; // (2.81.0)
import { REACTIONS } from '../sim/chains.js'; // (1.55)
import { followOf, followInto, FOLLOW } from '../sim/follows.js'; // (1.72) follow-ups
import { WYRM_BY_ID, WYRM_COLOR } from '../sim/wyrms.js'; // (1.63.1)

/**
 * (1.56) Ko Ko: "leave some line breaks to seperate the chain effects for readability." The full description, set out:
 * what the skill does; then each chain sentence ("Chains into ...", "Chain: within 3 seconds of ...") on a line of its
 * own, apart from the rest.
 */
export function fullDesc(text) {
  const parts = String(text || '').split(/\s+(?=Chains into |Chain: )/);
  const body = parts.shift();
  return descBlocks(body) + (parts.length ? `<div class="tt-route">${parts.map((x) => `<div>${x}</div>`).join('')}</div>` : '');
}

/**
 * (1.71.2) Ko Ko: "there is very poor readability in skill descriptions ... make sure there is proper spacing and format".
 * The full description, laid out: its first sentence as the lead; each sentence after it a point of its own; a sentence
 * that opens with a name and a colon ("Iaijutsu: ...", "The wall: ...", "Passive while slotted: ...") a named point, the
 * name in bold; a sentence that is only an aside in brackets, a quiet note.
 */
export function descBlocks(text) {
  const t = String(text || '').trim();
  if (!t) return '';
  const sents = t.split(/(?<=[.!?)])\s+(?=[A-Z(])/);
  const lead = sents.shift();
  if (!sents.length) return `<div class="tt-lead">${lead}</div>`;
  const pts = sents.map((x) => {
    const m = /^((?:[A-Z][\w'’-]*)(?:\s[\w'’-]+){0,3}):\s+(.+)$/.exec(x);
    if (m && m[1].length <= 28) return `<li class="tt-named"><b>${m[1]}</b>${m[2].charAt(0).toUpperCase() + m[2].slice(1)}</li>`;
    if (/^\(.*\)\.?$/.test(x)) return `<li class="tt-aside">${x.replace(/^\((.*)\)\.?$/, '$1')}</li>`;
    return `<li>${x}</li>`;
  });
  return `<div class="tt-lead">${lead}</div><ul class="tt-points">${pts.join('')}</ul>`;
}

/**
 * (1.71.12) Words a kit leans on, said plainly once wherever a skill's text uses them. Ko Ko: "assassin's exposed debuff is
 * also hard to understand. My current understanding is that it is a debuff that applys damage but just delayed". It is not:
 * the delayed blow is his Debt. Each is said here as what it does, and what it does not.
 */
export const TERMS = {
  Exposed: [/\bExposed\b/, 'an opening for a few seconds. It takes 15% more damage from you, every side of it counts as its back (Shadowstrike strikes as if from behind), and your other skills set off their chain reactions on it. It deals no damage of its own and nothing is delayed. A boss keeps its guard: only the 15%.'],
  Debt: [/(?<!Blood )\bDebt\b/, 'a fifth of everything you deal to an enemy over 3 seconds is written down, then dealt to it again in one blow when the 3 seconds are up. This is the delayed damage.'], // (not the Berserker's Blood Debt)
};
/** The terms a text uses, each as a short note. */
export function termNotes(text) {
  const t = String(text || '');
  return Object.entries(TERMS).filter(([, [re]]) => re.test(t)).map(([k, [, v]]) => `<div class="tt-term"><b>${k}:</b> ${v}</div>`).join('');
}
/** (1.71.2) A skill's text: the plain line by default; Shift, the full one laid out point by point. */
export function skillText(a, detail, extra = '') {
  // (1.71.12) and, under either, a note on each term it uses (Exposed, Debt)
  if (detail) { const full = String(a.desc || '') + extra; return fullDesc(full) + termNotes(full + ' ' + (a.rule || '')); }
  const short = shortDesc(a);
  return `<div class="tt-simple">${short}</div>` + termNotes(short + ' ' + (a.rule || ''));
}

/** (1.55) A skill's description in short: its own `short`, or its first sentence (the rest is under Shift). */
export function shortDesc(a) {
  if (!a) return '';
  if (a.short) return a.short;
  if (SKILL_SHORT[a.name]) return SKILL_SHORT[a.name]; // (1.71.2) the plain line written for every skill (ui/skillshort.js)
  const d = String(a.desc || '');
  if (d.length <= 150) return d;
  const cut = d.split(/(?<=[.!?])\s+(?=[A-Z(])/);
  let out = cut[0];
  if (out.length < 60 && cut[1] && (out + ' ' + cut[1]).length <= 170) out += ' ' + cut[1];
  return out;
} // (1.34) and the subclass's book: drawn and kept the same way; (1.35) and its passives
const BAR_ROWS = [['q', 'z', 'e', 'x'], ['w', 'c', 'b1', 'b2'], ['b3', 'en1', 'en2', 'step']]; // (2.69.2) the bar as the keyboard lies: Q W E R, A S D F, Z X C V
const BAR_ALL = [...BAR_ROWS.flat(), 'r', ...PASSIVE_SLOTS];
const CLASS_SLOTS = [...CLASS_ONLY, ...BOOK_SLOTS, ...PASSIVE_SLOTS, ...ENL_SLOTS]; // (1.75) and the X and C of Enlightenment
import { replay } from './replay.js';
import { SKILL_SHORT } from './skillshort.js'; // (1.71.2)
import { skillStats, combosOf } from './skillcard.js'; // (2.31.0)
import { DEFAULT_SKILL_KEYS, keyName, keyed, KEYED, slotKey, currentKeys } from './skillkeys.js'; // (1.33) which key each skill is on
import { SPECS } from '../sim/talents.js';
import { RARITIES, itemName, EFFECTS } from '../sim/items.js';
import { AUGMENTS } from '../sim/augments.js';
import { GLYPHS, CLASS_HUE } from './skillglyphs.js';
import { COMBO_SETS, COMBO_RULE } from '../sim/shieldwork.js'; // (2.80.0)
import { FORMS, FORM, FINALE } from '../sim/forms.js'; // (1.14)
import { DRAGON } from '../sim/dragonkit.js'; // (28 Dec)

import { QUESTS, NPCS, SIGNS, questOpensAt } from '../sim/story.js';
import { ENEMIES } from '../sim/defs.js';
import { MAPS, waygateName, mapTier } from '../sim/maps.js';
import { LIVES, PHASES, barOf } from '../sim/bossing.js'; // (2.16.0) lives in a boss's room; (2.16.8) phase bars
import { BOONS } from '../sim/gauntlet.js'; // (2.16.0)
import { TIERS, CAELUM, emberScale, emberOf, tierLabel } from '../sim/endgame.js';
import { ringWhole, ringText } from '../sim/ring.js';
import { wishWhere } from '../sim/wishwhere.js'; // (0.81.2)
import { WYRM_RARITY, WYRM } from '../sim/wyrms.js'; // (1.65) the hunt, in the tracker
import { WATER_NAME } from '../sim/fishing.js'; // (1.66)
import { SETTLERS, HALLS, wishGoal, MIRACLES, MIRACLE_IDS } from '../sim/wishkeep.js';
import { PARRY2, TECH_TIERS, TECH_BY_ID, hasTech } from '../sim/technique.js'; // (1.78)
import { twistText, twistDone, twistStep } from '../sim/questtwist.js'; // (1.80) quest twists; (1.104) as steps
import { STANCES, kinNumbers } from '../sim/kin.js'; // (1.82)

const escT = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
/** (0.87) What each of the god's cards does, for its tooltip. */
const MIRACLE_TIPS = {
  ...Object.fromEntries(Object.entries(MIRACLES).map(([id, M]) => [id, `<div class="tt-name">${M.name}</div><div class="tt-meta">${M.key.toUpperCase()} · ${M.faith} Faith · ${M.cd}s cooldown · aimed, ${M.radius} m</div><div>${M.desc}</div><div class="tt-desc">${{ judge: 'Use it to say what matters: a Veilbearer, a thief with Faith, the Tidecaller.', bless: 'Use it where the fighting is thickest, or where a hero has fallen.', hallow: 'Lay it on the hall the Unmade are battering, or where you want your heroes to hold.' }[id] || ''}</div>`])),
};

/** (0.80.1) Which groups of the tracker are folded, kept in this browser. */
const TRACK_KEY = 'stunned-track-folded';
const trackFolded = (() => {
  try {
    return new Set(JSON.parse(localStorage.getItem(TRACK_KEY) || '[]'));
  } catch {
    return new Set();
  }
})();

/** (1.9.48) What's pinned to the tracker's Focus tab, and which tab is showing: kept in this browser. */
const PIN_KEY = 'stunned-track-pins', TAB_KEY = 'stunned-track-tab';
const trackPins = (() => {
  try {
    return new Set(JSON.parse(localStorage.getItem(PIN_KEY) || '[]'));
  } catch {
    return new Set();
  }
})();
let trackTab = (() => {
  try {
    return localStorage.getItem(TAB_KEY) === 'all' ? 'all' : 'focus';
  } catch {
    return 'focus';
  }
})();
// (1.26) the quest the trail follows, if you've chosen one (click it in the tracker); else the first in Focus
const FOLLOW_KEY = 'stunned-trail-follow';
let trailFollow = (() => {
  try {
    return localStorage.getItem(FOLLOW_KEY) || null;
  } catch {
    return null;
  }
})();
// (1.13.8) quests hidden from the tracker (from the Journal): still in the Journal, just not on screen
const HIDE_KEY = 'stunned-track-hidden';
const trackHidden = (() => {
  try {
    return new Set(JSON.parse(localStorage.getItem(HIDE_KEY) || '[]'));
  } catch {
    return new Set();
  }
})();
/**
 * (1.29) While the next main quest waits on a level: a side quest pinned for you (or, with none left, a map to grow
 * stronger on), until the level comes. { main, at, pick: 'q:<id>' | 'train:<map>', skip: [keys unpinned by you] }.
 * Kept apart from your own pins, so Focus stays as you left it.
 */
const AUTO_KEY = 'stunned-track-auto';
let trackAuto = {};
/** (1.13.8) Pinning and hiding, for the Journal (the tracker's ☆ uses the same pins). */
export const questPins = {
  /** (2.5.1) The Guide page's Follow: pin this quest and put the trail on it. */
  follow(key) {
    trackPins.add(key); trackHidden.delete(key); trailFollow = key;
    try { localStorage.setItem(scoped(FOLLOW_KEY), key); } catch {}
    saveTrack();
  },
  pinned: (key) => trackPins.has(key),
  hidden: (key) => trackHidden.has(key),
  pin(key) {
    if (trackPins.has(key)) trackPins.delete(key);
    else { trackPins.add(key); trackHidden.delete(key); }
    saveTrack();
  },
  hide(key) {
    if (trackHidden.has(key)) trackHidden.delete(key);
    else { trackHidden.add(key); trackPins.delete(key); }
    saveTrack();
  },
};
/**
 * (1.27.3) Pins, hides and the followed quest belong to one hero, not the browser: "off:<class>" for an offline
 * character, "on:<class>" online (keys suffixed ":<scope>"). They were one set for every hero in the browser, so a
 * deleted character's pins (Red Scarf, not taken) turned up on the next one as quests "not taken yet".
 */
let trackScope = null;
const scoped = (k) => (trackScope ? `${k}:${trackScope}` : k);
const readJson = (k, d) => {
  try {
    const v = localStorage.getItem(k);
    return v == null ? d : JSON.parse(v);
  } catch {
    return d;
  }
};
export function setTrackScope(scope, world) {
  if (!scope || scope === trackScope) return;
  trackScope = scope;
  let pins = readJson(scoped(PIN_KEY), null), hid = readJson(scoped(HIDE_KEY), null), fol = null;
  try { fol = localStorage.getItem(scoped(FOLLOW_KEY)); } catch {}
  if (pins == null && hid == null) {
    // first time for this hero: what was pinned before pins were per hero, but only quests this hero has in hand
    const qs = (world && world.player && world.player.quests) || {};
    const has = (k) => !k.startsWith('q:') || (qs[k.slice(2)] && qs[k.slice(2)].s !== 'done');
    pins = readJson(PIN_KEY, []).filter(has);
    hid = readJson(HIDE_KEY, []).filter(has);
    fol = null;
  }
  trackPins.clear();
  for (const k of pins || []) trackPins.add(k);
  trackHidden.clear();
  for (const k of hid || []) trackHidden.add(k);
  trailFollow = fol || null;
  trackAuto = readJson(scoped(AUTO_KEY), null) || {};
  saveTrack();
}
/** (1.27.3) A character deleted (or every offline one): its pins go with it. */
export function clearTrackScope(prefix) {
  try {
    const gone = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && [PIN_KEY, HIDE_KEY, FOLLOW_KEY, AUTO_KEY].some((b) => k.startsWith(`${b}:${prefix}`))) gone.push(k);
    }
    for (const k of gone) localStorage.removeItem(k);
  } catch {}
  if (trackScope && trackScope.startsWith(prefix)) {
    trackScope = null; // read afresh (empty) at the next draw
    trackPins.clear();
    trackHidden.clear();
    trailFollow = null;
    trackAuto = {};
  }
}
const saveTrack = () => {
  try { localStorage.setItem(scoped(HIDE_KEY), JSON.stringify([...trackHidden])); } catch {}
  try {
    localStorage.setItem(scoped(PIN_KEY), JSON.stringify([...trackPins]));
    localStorage.setItem(scoped(AUTO_KEY), JSON.stringify(trackAuto));
    localStorage.setItem(TAB_KEY, trackTab);
  } catch {}
};

/** A quest's goal in a few words: "Defeat 12 Husks on the Greenwood Trail". */
/** (1.8) A skill's rank pips: twenty in gold, and past 20 the Beyond ranks in violet. */
export function rankPips(rank) {
  let html = '';
  if (rank <= CONFIG.MAX_RANK) for (let i = 0; i < CONFIG.MAX_RANK; i++) html += `<i class="${i < rank ? 'on' : ''}"></i>`;
  else for (let i = 0; i < CONFIG.BEYOND.ranks; i++) html += `<i class="${i < rank - CONFIG.MAX_RANK ? 'on b' : 'b'}"></i>`;
  return html;
}

/**
 * (1.104) A quest's conditions, each its own step: its goal, then its twist. `{ text, n, need, done, note }`, the same
 * shape for every one, so they all read the same way (what to do; how far along at the right; a note under it).
 */
export function questSteps(world, id, q, st) {
  const need = world.questNeed(q), n = Math.min(need, (st && st.n) || 0);
  const steps = [{ text: goalWords(q), n, need, done: !!st && (st.s === 'ready' || n >= need) }];
  const tw = q.twist && twistStep(world, id, q, st || { t: 0, n: 0 });
  if (tw) steps.push(tw);
  return steps;
}
/** The steps as a list: a box (ticked when done), the words, and "3 / 6" where there is more than one to do. */
export function questStepsHtml(steps, esc = (x) => x) {
  if (!steps.length) return '';
  const one = steps.length === 1;
  return `<ul class="qsteps${one ? ' one' : ''}">${steps.map((S) => `<li class="${S.done ? 'done' : ''}${S.bonus ? ' bonus' : ''}"><i class="qs-box" aria-hidden="true"></i><span class="qs-text">${esc(S.text)}${S.note ? `<small>${esc(S.note)}</small>` : ''}</span>${S.need > 1 && !S.bonus ? `<span class="qs-n">${S.n} / ${S.need}</span>` : ''}<span class="sr-only">${S.done ? ' (done)' : ''}</span></li>`).join('')}</ul>`;
}
/** ...and as one line of plain words, for a map's marks: "Defeat 6 Husks (3/6); Parry their blows (1/2)". */
export const questStepsLine = (steps) => steps.map((S) => `${S.text}${S.need > 1 ? ` (${S.n}/${S.need})` : S.done ? ' (done)' : ''}`).join('; ');

/**
 * (2.6.7) Ko Ko: "job advancement quest requirements should be displayed on the right side like all quests". A job
 * advancement not taken yet says in the tracker what its trial asks, as a taken quest does: Wren's call by the well (and
 * the instructor's own) shows the instructor's trial. Lines of plain words, or [].
 */
export function jobTrialLines(world, id) {
  const q = QUESTS[id];
  if (!q || !isJobQuest(q)) return [];
  const trial = q.goal && (q.goal.job || q.goal.spec) ? QUESTS[`job${q.goal.job ? 1 : 2}_${world.cls}`] : q;
  if (!trial || !trial.goal || trial.goal.job || trial.goal.spec) return [];
  const out = [`Trial: ${goalWords(trial)}`];
  const t = trial.twist;
  if (t) { const S = twistStep(world, trial.id || '', trial, { t: 0 }); if (S) out.push(S.need > 1 ? `${S.text} (${S.need})` : S.text); }
  return out;
}
export function goalText(q, tier = 0) {
  void tier; // (1.89) once per World Tier it said which; there are none to say now
  return goalWords(q);
}
function goalWords(q) {
  const g = q.goal;
  if (g.reach) return `Travel to ${MAPS[g.reach].name}`;
  if (g.read) return `Find ${g.read} glimmers (on any map)`;
  if (g.sign) return `Find the glimmer: ${SIGNS[g.sign].title} (${MAPS[SIGNS[g.sign].map].name})`;
  if (g.signs) {
    const maps = [...new Set(g.signs.map((sid) => MAPS[SIGNS[sid].map].name))]; // (1.7) one map, or several
    return `${g.what || `Read the ${g.signs.length} glimmers`} in ${maps.length > 1 ? maps.slice(0, -1).join(', ') + ' and ' + maps[maps.length - 1] : maps[0]}`; // (2.59.0) it read "Find the 2 glimmers of the Fen's glimmers read in Spitter Fen"
  }
  if (g.find) return g.find.length === 1 && NPCS[g.find[0]].findLabel ? `${NPCS[g.find[0]].findLabel.replace(/^Give her/, 'Give ' + NPCS[g.find[0]].name)} (${MAPS[NPCS[g.find[0]].where].name})` : `Find ${g.find.map((who) => NPCS[who].name).join(' and ')} (${[...new Set(g.find.map((who) => MAPS[NPCS[who].where].name))].join(', ')}) and walk them home`; // (1.7)
  if (g.wave) return `Clear wave ${g.wave} in the Echo Ring`;
  if (g.spec) return "Choose your subclass: see your instructor by the well in Haven (or press L)"; // (1.31.2)
  if (g.job) return "Take your First Job: see your instructor by the well in Haven, and pass their test"; // (1.91)
  if (g.upgrade) return "Upgrade a piece of gear at Bram's anvil (in Haven)"; // (1.28)
  if (g.expedition) return 'Open the Expedition (the HUD button) and collect its Seals'; // (2.6.2)
  if (g.battle) return 'Press Go: it takes you there. Hold it beside the locals'; // (2.114.0)
  if (g.spirit) return 'Draw the Sleeping Blade (More, then Blade) and clear a floor'; // (2.21.0)
  if (g.fish) return g.fish > 1 ? `Catch ${g.fish} fish (any pool)` : 'Catch a fish (any pool)'; // (2.4.2) the angler's
  if (g.gather) return `Bring ${g.gather} ${g.item ? (g.gather > 1 && !/(s|glass)$/.test(g.item) ? g.item.replace(/^(\S+)( of .*)$|^(.*)$/, (_, a, b, c) => (a ? `${a}s${b}` : `${c}s`)) : g.item).toLowerCase() : 'of them'}, from ${g.enemy ? plural(ENEMIES[g.enemy].name) : 'enemies'}${g.map ? ' in ' + MAPS[g.map].name : ''}`; // (2.4.2) a road quest's "bring me these"
  if (g.nmTrial) return `Beat a Nightmare boss with ${g.nmTrial} or more ranks wagered (the Nightmare board), as ${q.job && SPECS[q.job] ? SPECS[q.job].name : 'your subclass'}`; // (1.24)
  if (g.ending) return 'Press the Unwishing Glass into the Starwell, and choose';
  if (g.weave) return 'Weave a thread onto a skill (the Loom tab, in your Inventory)'; // (1.10)
  if (g.pattern === 4) return 'Make a 4-pattern: the same kind of thread on all four skills (the Loom)'; // (Act IV)
  if (g.pattern) return 'Make a Pattern: the same kind of thread on two skills (the Loom)'; // (1.11)
  if (g.mend) return 'Mend three spare threads into one (the Loom)'; // (1.11)
  if (g.choose === 'scarf') return 'Find Tomas on the Greenwood road at dusk, and choose';
  if (g.meet === 'odile') return "Reach Odile at the heart of Gloomcap Hollow's garden";
  if (g.stories) { const L = QUESTS[g.story]; return L ? `Help ${NPCS[L.giver].name.replace('Sister ', '')}: "${L.name}"` : 'Finish their side stories'; } // (2.77.2)
  if (g.enemy === 'edric') return 'Find Edric of the Blue Trim in the Warden\'s Keep';
  if (g.starlit) return `Defeat ${g.kill} enemies on a Starlit map, with the Starlight it asks`; // (2.57.0)
  if (g.boss) return `Defeat ${ENEMIES[g.boss].name}${whereIs(g.boss, 'in')}`;
  const who = g.enemy ? (g.kill > 1 ? plural(ENEMIES[g.enemy].name) : ENEMIES[g.enemy].name) : 'enemies';
  return `Defeat ${g.kill} ${who}${g.map ? ' in ' + MAPS[g.map].name : g.enemy ? whereIs(g.enemy, 'in') : ' (on any map)'}`;
}

/**
 * (1.13.8) The maps a quest sends you to (as its goal's words name them): for the Waygate's and waystones' markers.
 */
export function questMaps(q) {
  const g = (q && q.goal) || {}, out = new Set();
  const enemyMaps = (type) => Object.entries(MAPS).filter(([, m]) => !m.safe && (m.boss === type || (m.roster && m.roster[type]))).sort(([, a], [, b]) => (a.boss === type ? -1 : 0) - (b.boss === type ? -1 : 0) || (a.level || 0) - (b.level || 0)).slice(0, 2).map(([id]) => id);
  if (g.reach) out.add(g.reach);
  if (g.map) out.add(g.map);
  if (g.sign && SIGNS[g.sign]) out.add(SIGNS[g.sign].map);
  if (g.signs) for (const sid of g.signs) if (SIGNS[sid]) out.add(SIGNS[sid].map);
  if (g.find) for (const who of g.find) if (NPCS[who] && NPCS[who].where) out.add(NPCS[who].where);
  if (g.meet === 'odile') out.add('hollow');
  if (g.choose === 'scarf') out.add('greenwood');
  if (g.boss) for (const id of enemyMaps(g.boss)) out.add(id);
  else if (g.enemy && !g.map) for (const id of enemyMaps(g.enemy)) out.add(id);
  return [...out].filter((id) => MAPS[id]);
}

/** (1.7) The town someone waits in: Haven, or Sunmere for Chapter 2's people. */
export const townOf = (who) => (NPCS[who] && NPCS[who].map && MAPS[NPCS[who].map] ? MAPS[NPCS[who].map].name : 'Haven');

// (Act IV) names that are their own plural (the Remembered, the Uncalled)
/** More than one of an enemy, in words. (2.59.0) "Barkmans", "Tidewifes" and "The Veileds" were in the quests. */
export const plural = (n) => (/^The (Unnamed|Answered|Veiled)$/.test(n) ? `of ${n.replace('The', 'the')}`
  : /(Remembered|Uncalled|Unwoven|born|bound)$/.test(n) ? n : /man$/.test(n) ? n.slice(0, -2) + 'en' : /fe$/.test(n) ? n.slice(0, -2) + 'ves'
    : /us$/.test(n) ? n.slice(0, -2) + 'i' : /f$/.test(n) ? n.slice(0, -1) + 'ves' : /(s|sh|ch)$/.test(n) ? n + 'es' : n + 's');

/** (0.54.7) Where on the road an enemy or boss lives, for the quest text: " in Ashen Ridge or Spitter Fen". */
function whereIs(type, word) {
  const maps = Object.values(MAPS).filter((m) => !m.safe && (m.boss === type || (m.roster && m.roster[type])));
  maps.sort((a, b) => (a.boss === type ? -1 : 0) - (b.boss === type ? -1 : 0) || (a.level || 0) - (b.level || 0));
  if (!maps.length) return '';
  return ` ${word} ${maps.slice(0, 2).map((m) => m.name).join(' or ')}`;
}

const $ = (id) => document.getElementById(id);

export const ICONS = {
  borrow: '<circle cx="12" cy="12" r="8" stroke-dasharray="3 2"/><path d="M12 8v8M8 12h8"/>', // (0.70) an empty borrowed slot
  traits: '<circle cx="12" cy="12" r="9"/><path d="M12 6.5l1.6 3.4 3.7.5-2.7 2.6.7 3.7-3.3-1.8-3.3 1.8.7-3.7-2.7-2.6 3.7-.5z"/>', // (1.104) the Traits: what is always on
  parry: '<path d="M12 3l7 3v5c0 5-3.5 8-7 10-3.5-2-7-5-7-10V6z"/><path d="M9 12l2 2 4-4"/>',
  limit: '<path d="M4 6l16 12M4 18L20 6M12 3v18"/><circle cx="12" cy="12" r="2.5"/>', // (1.8) Dimension Step: strings through a still point
  q: '<path d="M4 19C5 10 11 5 20 4"/><path d="M8 20c1-6 5-10 11-11"/>',
  w: '<path d="M12 12a1.5 1.5 0 1 0 3 0 4.5 4.5 0 1 0-9 0 7.5 7.5 0 1 0 15 0"/>',
  e: '<path d="M3 12h14"/><path d="M12 6l6 6-6 6"/><path d="M3 7h5M3 17h5"/>',
  r: '<path d="M12 2v12"/><path d="M7 9l5 5 5-5"/><path d="M4 20l3-2M20 20l-3-2M12 22v-3"/>',
  hero: '<circle cx="12" cy="7" r="3.5"/><path d="M5 21c0-4.5 3-7.5 7-7.5s7 3 7 7.5"/>',
  potion: '<path d="M9 3h6"/><path d="M10 3v5l-4 8a3 3 0 0 0 3 5h6a3 3 0 0 0 3-5l-4-8V3"/><path d="M7.5 15h9"/>',
  weapon: '<path d="M20 4l-10 10"/><path d="M20 4v3L11 16l-3-3 9-9z"/><path d="M6 14l4 4"/><path d="M4 20l3-3"/>',
  helm: '<path d="M5 18v-5a7 7 0 0 1 14 0v5z"/><path d="M12 6v12"/><path d="M5 14h14"/>',
  chest: '<path d="M7 4l5 2 5-2 3 4-3 2v10H7V10L4 8z"/>',
  boots: '<path d="M8 4h5v9l6 3v4H8z"/><path d="M8 16h11"/>',
  ring: '<circle cx="12" cy="14.5" r="5.5"/><path d="M9.5 6l2.5-3 2.5 3-2.5 3z"/>',
  barrage: '<path d="M3 15l9-9M6 19l9-9M10 22l9-9"/><path d="M8 6h4v4M11 10h4v4M15 13h4v4"/>',
  // class ability icons
  line: '<path d="M3 12h17"/><path d="M16 8l4 4-4 4"/><path d="M6 9l-3 3 3 3"/>',
  zone: '<circle cx="12" cy="16" r="5.5"/><path d="M8 3v6M12 2v8M16 3v6"/>',
  strike: '<path d="M21 3l-1 6-8 8-5-5 8-8z"/><path d="M6 13l5 5"/><path d="M3 21l4-4"/>',
  smoulder: '<path d="M12 21c-4 0-7-3-7-6.5C5 10 9 9 9 4c3 2 4 4 4 6 1-1 1.5-2.5 1.5-4C18 8 19 11 19 14.5 19 18 16 21 12 21z"/><path d="M12 21c-1.7 0-3-1.3-3-3 0-2 2-2.5 2-4.5 2 1 4 2.6 4 4.5 0 1.7-1.3 3-3 3z"/>',
  wall: '<path d="M3 20h18M4 20V10l3-3 3 3v10M10 20V8l2-3 2 3v12M14 20V10l3-3 3 3v10"/>',
  kunai: '<path d="M20 4l-9 4-3 3 5 5 3-3 4-9z"/><path d="M8 11l-1.5 1.5M13 16l-1.5 1.5M9.5 14.5L4 20"/><circle cx="3.5" cy="20.5" r="1.5"/>',
  orb: '<circle cx="12" cy="12" r="5"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4M5 5l3 3M16 16l3 3M19 5l-3 3M8 16l-3 3"/>',
  bolt: '<path d="M12 3c4 4 6 7 6 11a6 6 0 0 1-12 0c0-2 1-4 2-5 0 2 1 3 2 3 0-3 0-6 2-9z"/>',
  hurricane: '<path d="M4 8c4-3 12-3 16 0"/><path d="M6 12c3-2 9-2 12 0"/><path d="M8 16c2-1.4 6-1.4 8 0"/><path d="M10 20h4"/>',
  dragonfire: '<path d="M3 15c3-1 5-4 8-4 2 0 3 2 5 2 2 0 3-2 5-4-1 4-3 7-6 7-2 0-3-1-5-1-3 0-4 2-7 0z"/><path d="M7 9c1-2 3-3 5-3M16 6l2-3M19 9l3-1"/><circle cx="17" cy="10" r="0.8"/>', // (1.14.2) the dragon, held
  deadeye: '<circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2.5"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4"/>',
  frenzy: '<path d="M12 3c3 4 6 7 6 11a6 6 0 0 1-12 0c0-4 3-7 6-11z"/><path d="M9 14l2 2 4-5"/>',
  bastion: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M8 12h8M12 8v8"/>',
  veil: '<path d="M5 19c2-7 5-11 9-13"/><path d="M10 20c1.5-5 4-8 8-10" opacity="0.55"/><circle cx="16" cy="6" r="2"/><path d="M3 12h4M4 16h3" opacity="0.55"/>',
  icebolt: '<path d="M12 2l3 7-3 13-3-13z"/><path d="M5 7l3 3M19 7l-3 3M4 14h4M20 14h-4"/>',
};
// Gear icons, one set per class, so a bow looks like a bow and a mage's hat like a hat.
// Line art on a 24x24 grid, drawn with the same stroke style as the ability icons.
const GEAR_ICONS = {
  warrior: {
    weapon: ICONS.weapon, // sword
    helm: '<path d="M5 19v-6a7 7 0 0 1 14 0v6z"/><path d="M5 13h14"/><path d="M9 13v3M12 13v3M15 13v3"/><path d="M12 6V3"/>', // visored great helm
    chest: '<path d="M6 5l6 2 6-2 2 4-2 1v10H6V10L4 9z"/><path d="M6 12h12"/><path d="M12 7v13"/>', // plate cuirass
    boots: '<path d="M8 3h5v10l6 2v5H8z"/><path d="M8 9h5"/><path d="M8 17h11"/>', // armoured sabatons
    ring: '<circle cx="12" cy="15" r="5.5"/><rect x="9" y="3.5" width="6" height="5" rx="1"/>', // signet
  },
  archer: {
    weapon: '<path d="M7 3c7 3 7 15 0 18"/><path d="M7 3v18"/><path d="M4 12h15"/><path d="M16 9l3 3-3 3"/>', // bow with nocked arrow
    helm: '<path d="M4 20c0-9 3-16 8-16s8 7 8 16"/><path d="M8 20c0-5 2-8 4-8s4 3 4 8"/>', // hood
    chest: '<path d="M7 5l5 2 5-2 2 4-2 1v10H7V10L5 9z"/><path d="M8 9l8 9"/><path d="M17 3l3 3M18.5 2.5l-1 4"/>', // leather jerkin, quiver strap and fletching
    boots: '<path d="M9 5h5v9l6 2v4H9z"/><path d="M8 5h7"/><path d="M10 8l3 3M13 8l-3 3"/>', // cuffed, cross-laced boots
    ring: '<circle cx="12" cy="15" r="5.5"/><path d="M12 9.5c-3-1-4-4-2-6.5 3 1 4 4 2 6.5z"/>', // leaf ring
  },
  rogue: {
    weapon: '<path d="M4 20l9-9"/><path d="M13 11l4-6 1 1-5 5"/><path d="M20 20l-9-9"/><path d="M11 11L7 5 6 6l5 5"/><path d="M3 17l4 4M21 17l-4 4"/>', // crossed daggers
    helm: '<path d="M4 9c3-2 13-2 16 0-1 6-5 9-8 9s-7-3-8-9z"/><path d="M8 11h3M13 11h3"/>', // mask
    chest: '<path d="M12 3l7 4-2 14H7L5 7z"/><path d="M12 3v18"/><path d="M5 7c3 2 11 2 14 0"/>', // cloak
    boots: '<path d="M10 3h4v10c2 1 5 3 8 7H10z"/><path d="M10 8h4"/>', // soft boots with a pointed toe
    ring: '<circle cx="12" cy="15" r="5.5"/><path d="M14 3a3.3 3.3 0 1 0 0 6 2.6 2.6 0 0 1 0-6z"/>', // crescent-moon ring
  },
  mage: {
    weapon: '<path d="M5 22l9-12"/><path d="M12 11l-2.5-1M13 13l1 2.5"/><circle cx="16.5" cy="6.5" r="3.5"/><path d="M21 2l-1 1M22 6h-1.5M17 1v1.2"/>', // staff with a glowing orb
    helm: '<path d="M4 18h16"/><path d="M7 18l5-15 3 8 3 7"/><path d="M15 11l3-2"/>', // pointed hat
    chest: '<path d="M9 3h6l2 5-1 13H8L7 8z"/><path d="M12 3v18"/><path d="M8 13h8"/>', // robe
    boots: '<path d="M8 6c0-2 5-2 5 0v8c3 0 7 1 7 5H8z"/><path d="M20 19l1-2"/>', // curled slippers
    ring: '<circle cx="12" cy="15" r="5.5"/><path d="M12 3l3 3-3 3-3-3z"/>', // ring with a gem
  },
};
let gearClass = 'warrior';
/** Which class's gear icons to show (the character being played). */
export function setGearClass(cls) {
  if (GEAR_ICONS[cls]) gearClass = cls;
}
/** The icon for a gear slot, or for an item (its own class if it has one, else the player's). */
export function gearIcon(slotOrItem) {
  const item = typeof slotOrItem === 'object' && slotOrItem ? slotOrItem : null;
  const slot = item ? item.slot : slotOrItem;
  const painted = item && paintedIcon(item, item.effect && EFFECTS[item.effect] && !EFFECTS[item.effect].unique ? gearSpec : null); // (1.7) painted: tile, frame, a lit object (League-style)
  if (painted) return painted;
  const own = item && itemIconInner(item); // (0.61.2) every named item has its own picture
  if (own) return `<svg viewBox="0 0 24 24" aria-hidden="true">${own}</svg>`;
  const set = GEAR_ICONS[(item && item.cls) || gearClass] || GEAR_ICONS.warrior;
  return `<svg viewBox="0 0 24 24" aria-hidden="true">${set[slot] || ICONS[slot] || ICONS.hero}</svg>`;
}
// Quest markers over people's heads.
export const MARKS = {
  available: '<b class="mark avail" title="A quest to take">!</b>',
  progress: '<b class="mark progress" title="Quest in progress">?</b>',
  ready: '<b class="mark ready" title="Quest ready to hand in"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 5c3-1 6-1 9 1v14c-3-2-6-2-9-1z"/><path d="M21 5c-3-1-6-1-9 1v14c3-2 6-2 9-1z"/></svg></b>',
};

/** The class whose gear is being shown (armor effects depend on who wears them). */
export const gearClassNow = () => gearClass;
let gearSpec = null;
/** The subclass being played, for Immortal tooltips (0.32: an Immortal's effect follows it). */
export const gearSpecNow = () => gearSpec;
// (1.3) the skill icons shared with Lacuna (src/ui/skillglyphs.js) over the older line art
Object.assign(ICONS, GLYPHS);
ICONS.use = '<path d="M8 11V5.5a1.5 1.5 0 013 0V10m0-3.5a1.5 1.5 0 013 0V10m0-2a1.5 1.5 0 013 0v5.5c0 4-2.5 6.5-6 6.5-2.6 0-4-1-5.4-3.2L4 13.5c-.7-1.2 1-2.3 2-1.2l2 2.2"/>'; // (1.36.1) a hand: F, use
ICONS.open = '<path d="M12 6v12M6 12h12"/>'; // (1.36.1) a place kept
// (1.74.28) Ko Ko: "the gray icons of skill that are only unlocked after selecting a subclass should have a proper placeholder
// icon, without using random icons": D, F and Z before a subclass is chosen. A road that forks: a path still to choose.
ICONS.subclass = '<path d="M12 21v-6"/><path d="M12 15c0-3.5-5-4.5-5-9"/><path d="M12 15c0-3.5 5-4.5 5-9"/><path d="M4.8 7.6 7 5.2l2.2 2.4M14.8 7.6 17 5.2l2.2 2.4"/>';
// (1.14) the new kits' skills: their own glyph where one fits, until their painted icons come (PAINTED)
const ALIAS = {
  shadowstrike: 'strike', lotus: 'w', ambush: 'e', // (1.15) named for their painted icons
  bloodletter: 'cleave', red_whirl: 'whirl', hellcleave: 'cleave', inferno: 'whirl', demon_leap: 'plunge', shield_bash: 'counter', aegis_charge: 'breakthrough', judgment: 'skyfall',
  wyrmfang: 'charged', wyrmstep: 'blink', gale_hop: 'roll', tempest: 'fan', cyclone: 'hurricane', requiem: 'rites', reap: 'cleave', scythe_throw: 'whirl',
  death_stride: 'phase', final_harvest: 'whirl', cast_shadow: 'veil', verdict: 'rites', kunai_storm: 'kunai', eclipse: 'knives', searing_chain: 'ricochet', fire_line: 'smoulder',
  flamestep: 'starwake', phoenix: 'firebolt', sunfeathers: 'fan', phoenix_dive: 'meteor', wingbeat: 'fan', rebirth_nova: 'meteor', frost_lance: 'icebolt', rimestep: 'blink',
  winters_edge: 'cleave', rime_slash: 'cleave', snow_waltz: 'whirl', riposte: 'counter', absolute_zero: 'heavy',
  // (1.32) the class skills, until their paintings come
  lunge: 'breakthrough', groundbreaker: 'skyfall', snap_shot: 'charged', scatter_shot: 'fan', flying_dagger: 'kunai', twin_fangs: 'cleave', spark_lance: 'icebolt', frost_ring: 'whirl',
  rising_cut: 'cleave', pinning_shot: 'charged', whirl_of_blades: 'whirl', flame_fan: 'fan', // (1.33) the third class skill, until its painting comes
  passive_might: 'cleave', passive_keen: 'charged', passive_swift: 'hurricane', passive_flurry: 'fan', passive_heart: 'skyfall', // (1.35) the book's passives, until their paintings come
  // (1.34) the skill book, until its paintings come
  blood_cross: 'cleave', butchers_wheel: 'whirl', red_comet: 'skyfall', shield_line: 'breakthrough', dawn_ring: 'whirl', pillars_of_dawn: 'skyfall', paired_crescents: 'cleave', thread_the_needle: 'breakthrough', falling_petals: 'whirl',
  split_arrow: 'fan', flare: 'charged', dragons_tooth: 'charged', feather_fan: 'fan', crosswind: 'charged', eye_of_the_storm: 'hurricane', thornline: 'charged', briar_ring: 'hurricane', antlers: 'fan',
  scissor: 'cleave', there_and_back: 'kunai', black_blossom: 'whirl', kunai_fan: 'kunai', moon_arc: 'cleave', eight_directions: 'kunai', broadside: 'kunai', powder_keg: 'meteor', grapeshot: 'fan',
  flame_pillars: 'meteor', cinder_bloom: 'meteor', sun_wheel: 'fan', icicle_volley: 'icebolt', frozen_cross: 'icebolt', glacier_wall: 'icebolt', ley_lance: 'icebolt', trine: 'starwake', convergence: 'starwake',
};
/** (1.14) Skills with a painted icon (assets/icons/<id>.webp, tools/art/icons.json), filled in as they are made. */
// (1.15) the painted icons (tools/art/icons.json, Tripo images, assets/icons): a skill whose icon is here shows the painting
export const PAINTED = new Set([
  'cw_dragonfall', 'cw_no_wall', 'cw_star_each', 'cw_storm_eye', 'cw_flock', 'cw_three_winds', 'cw_thorn_ring', 'cw_seedfall', 'cw_four_ways', 'cw_six_fangs', 'cw_whole_stage', 'cw_two_moons', 'cw_magazine', 'cw_broadside', 'cw_anchor_chain', 'cw_firestorm', 'cw_chain_fire', 'cw_all_of_it', 'cw_whiteout', 'cw_icefall', 'cw_winters_teeth', 'cw_deep_well', 'cw_sky_underfoot', 'cw_star_string', 'cw_seven_spouts', 'cw_stormsong', 'cw_bubble_shoal', 'cw_pincushion', 'cw_red_web', 'cw_high_noon', 'cw_every_feather', 'cw_needle_rain', 'cw_everywhere', 'cw_old_mouth', 'cw_three_suns', 'cw_double_seam', // (2.104.0) sim/combowork.js
  'last_bell', 'snapjaw', 'thorn_row', 'uprooted', 'red_cyclone', 'axe_storm', 'hammer_throw', 'blood_meteor', 'blood_storm', 'crossed_moons', 'no_breath', 'full_moon_ring', 'moonrise', 'there_and_home', 'second_silence', 'cold_grasp', 'palm_ride', 'sunfeathers_2', 'sunfeathers_3', 'upfall', 'fire_whirl', 'fire_torrent', 'volcano', 'blast_jump', 'living_flame', 'firebrand', 'firebrand_2', 'firebrand_3', 'four_winds', 'slipstream', 'elder', 'wyrm_flush', 'dragonline', 'dragonback', 'dragonsight', 'kunai_2', 'kunai_3', 'updraft', 'homeward_arrow', 'briar_wall', 'seed_pod', 'ricochet_2', 'ricochet_3', 'rime_prism', 'frost_lance_2', 'frost_lance_3', 'ley_well', 'searing_chain_2', 'searing_chain_3', 'firefly', 'flintlock_2', 'flintlock_3', 'powder_line', 'deck_gun', 'coin_toss', 'double_nothing', 'pirouette', 'iai_2', 'iai_3', 'shield_stomp', 'blood_tether', 'hellrush', 'vault', 'shield_thrust', 'dawn_wheel', 'dawnquake', 'falling_dawn', 'dawns_grip', 'orbit_shield', 'dimension_step', 'orrery', 'skate', 'shield_ride', 'surge', 'turning_wind', 'gale_arrow', 'downburst', 'storm_eye', 'gale_rush', 'stormborne', 'gale_crossing', 'red_horizon', 'hold_line', 'dawnbreaker', 'dragon_gaze', 'wyrm_snare', 'shadow_swap', 'blackbrand', 'shadow_waltz', 'gathering_dark', 'fire_seed', 'sunfall', 'absolute_cold', 'long_winter', 'horizon_cut', 'thorn_lash', 'rootwake', 'second_circle', 'ley_meeting', 'ley_collapse', 'quick_draw', 'boarding_hook', 'last_broadside' /* (2.51.3) tools/art/iconvariants.py */, 'frenzy', 'hs_att', 'hs_boss', 'hs_crit', 'hs_critdmg', 'hs_dmg', 'hs_exp', 'hs_guard', 'hs_haste', 'hs_ied', 'hs_hp', 'hs_mp', 'line', 'pv_assassin_p1', 'pv_assassin_p2', 'pv_assassin_p3', 'pv_berserker_p1', 'pv_berserker_p2', 'pv_berserker_p3', 'pv_bulwark_p1', 'pv_bulwark_p2', 'pv_bulwark_p3', 'pv_corsair_p1', 'pv_corsair_p2', 'pv_corsair_p3', 'pv_frostbinder_p1', 'pv_frostbinder_p2', 'pv_frostbinder_p3', 'pv_grovekeeper_p1', 'pv_grovekeeper_p2', 'pv_grovekeeper_p3', 'pv_leymage_p1', 'pv_leymage_p2', 'pv_leymage_p3', 'pv_pyromancer_p1', 'pv_pyromancer_p2', 'pv_pyromancer_p3', 'pv_samurai_p1', 'pv_samurai_p2', 'pv_samurai_p3', 'pv_shadowdancer_p1', 'pv_shadowdancer_p2', 'pv_shadowdancer_p3', 'pv_sharpshooter_p1', 'pv_sharpshooter_p2', 'pv_sharpshooter_p3', 'pv_windrunner_p1', 'pv_windrunner_p2', 'pv_windrunner_p3', 'strike', 'traits', 'veil', /* (1.106) the passives' own, Summit Stats, Traits, the borrowed four */ 'passive_might', 'passive_heart', 'passive_keen', 'passive_swift', 'passive_flurry', 'antlers', 'black_blossom', 'blood_cross', 'briar_ring', 'broadside', 'butchers_wheel', 'cinder_bloom', 'convergence', 'crosswind', 'dawn_ring', 'dragons_tooth', 'eight_directions', 'eye_of_the_storm', 'falling_petals', 'feather_fan', 'flame_pillars', 'flare', 'frozen_cross', 'glacier_wall', 'grapeshot', 'icicle_volley', 'kunai_fan', 'ley_lance', 'moon_arc', 'paired_crescents', 'pillars_of_dawn', 'powder_keg', 'red_comet', 'scissor', 'shield_line', 'split_arrow', 'sun_wheel', 'there_and_back', 'thornline', 'thread_the_needle', 'trine', /* (1.34) the skill book */ 'rising_cut', 'pinning_shot', 'whirl_of_blades', 'flame_fan', /* (1.33) the third class skill */ 'lunge', 'groundbreaker', 'snap_shot', 'scatter_shot', 'flying_dagger', 'twin_fangs', 'spark_lance', 'frost_ring', /* (1.32) the class skills */ 'absolute_zero', 'aegis_charge', 'ambush', 'barrage', 'bastion', 'blink', 'blood_pact', 'bloodletter', 'breakthrough', 'cast_shadow', 'cinderfall', 'cleave', 'cyclone', 'deadeye', 'death_stride', 'demon_leap', 'dragonfire', 'eclipse', 'final_harvest', 'fire_line', 'firebolt', 'flamestep', 'focus', 'frost_lance', 'frostorb', 'gale_hop', 'hellcleave', 'hurricane', 'icebolt', 'inferno', 'judgment', 'knives', 'kunai', 'kunai_storm', 'lotus', 'meteor', 'nightstep', 'oath', 'parry', 'phoenix', 'phoenix_dive', 'pierce', 'reap', 'rebirth_nova', 'red_whirl', 'requiem', 'ricochet', 'rime_slash', 'rimestep', 'riposte', 'rites', 'roll', 'scythe_throw', 'searing_chain', 'shadowstrike', 'shield_bash', 'skirmish', 'skyfall', 'smoulder', 'snow_waltz', 'stab', 'starwake', 'storm', 'sunfeathers', 'tempest', 'verdict', 'wall', 'whirl', 'whiteout', 'wingbeat', 'winters_edge', 'wyrmfang', 'wyrmstep', 'iai', 'iai_whirl', 'swift_step', 'way_sword', 'thousand_cuts', 'field_blades', 'heaven_splitter', 'call_spirit', 'spirit_song', 'leaf_wind', 'heart_grove', 'thorn_volley', 'spring_rain', 'root_stride', 'strangling_roots', 'ley_bolt', 'ley_circle', 'ley_step', 'cataclysm', 'ley_fracture', 'annihilation', 'flintlock', 'loaded_dice', 'grapple', 'ghost_tide', 'fan_hammer', 'all_cannons', 'black_needle', 'cinder_sigil', 'ember_lance', 'icicle_fan', 'kraken_call', 'ley_fan', 'ley_sigil', 'leyline_lance', 'rime_lance', 'shadow_puppet', 'ten_thousand', 'threefold_sigil', 'world_gale', 'chain_shot', 'flash_draw', 'one_breath', 'hundred_blossoms', 'unending_edge', 'judgment_bell', 'last_light_volley', 'zipline', 'sky_lance', 'eye_of_heaven', 'endless_night', 'night_without_stars', 'reaping_arc', 'curtain_call', 'shadow_cut', 'undying_star', 'falling_sun', 'slingvine', 'cleave_2', 'cleave_3', 'pierce_2', 'pierce_3', 'stab_2', 'stab_3', 'firebolt_2', 'firebolt_3', 'skirmish_2', 'skirmish_3', 'shadowstrike_2', 'shadowstrike_3', 'ley_bolt_2', 'ley_bolt_3',
  // (27 Dec) the Mender's, only while she is open
  ...(CONFIG.MENDER ? 'rainsong red_string under_my_wing alight backstitch breach bubble cats_cradle cocoon dawn_lance dawn_lance_2 dawn_lance_3 deep_call draw_in evensong farbell first_light fluke fluke_2 fluke_3 folded_wings great_fluke great_loom harmony held_breath high_morning hundred_needles kindly_light lantern_seed larks_rise leviathan lift loose_ends lullaby mending_stitch needlework needlework_2 needlework_3 noonfall old_friend patchwork peal peal_2 peal_3 pillar_of_noon pin pull_tight red_thread seam_ripper second_wind slip_stitch slipstream snatch song_of_the_deep spout sunspear sunthread sunwheel swell tension thousand_mornings tight_knot undersong unravel updraft warm_light whale_ride whalefall whalesong wingbeat zenith'.split(' ').map((n) => `md_${n}`) : [])]); // (1.31.1) and the four new subclasses' (they were left off, so their skills showed a blank glyph)
export const svg = (name) => (PAINTED.has(name) ? `<img class="skill-art" src="icons/${name}.webp" alt="" aria-hidden="true" draggable="false">` : `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[name] || ICONS[ALIAS[name]] || ICONS.hero}</svg>`);
/** (1.14) Put a skill's icon in a button (whatever icon it showed before). */
const COMBO_SLOTS = [...new Set(Object.values(COMBO_SETS).flatMap((S) => Object.keys(S)))]; // (2.92.0) every warrior's
const comboSet = (p) => COMBO_SETS[p && p.spec] || {};
export function setIcon(el, name) {
  const old = el.querySelector('svg, img.skill-art');
  if (!old) return;
  const t = document.createElement('template');
  t.innerHTML = svg(name);
  const now = t.content.firstChild;
  if (now.tagName === 'IMG') { const have = KEPT.get(name); if (have) now.src = have; else keepIcon(name); now.dataset.icon = name; }
  old.replaceWith(now);
}
/**
 * (2.106.0) The pictures on the keys, kept in memory once seen. Ko Ko: "Sometimes the skill icons do not load after returning from bossing form". Every change of the keys (a Limit Break, a follow-up, a third press) made
 * new pictures and asked the browser for each again; one answer lost on the way (a slow line, a full cache) and that key stayed blank until the next change. Now a picture seen once is never asked for again, and one that
 * fails is asked for four times more.
 */
const KEPT = new Map(), asked = new Set();
export function keepIcon(name) {
  if (!PAINTED.has(name) || KEPT.has(name) || asked.has(name) || typeof fetch !== 'function') return;
  asked.add(name);
  fetch(`icons/${name}.webp`).then((r) => (r.ok ? r.blob() : Promise.reject(new Error(r.status)))).then((b) => { if (b.size > 0 && /^image/.test(b.type || 'image')) KEPT.set(name, URL.createObjectURL(b)); }).catch(() => { asked.delete(name); });
}
if (typeof document !== 'undefined' && document.addEventListener) document.addEventListener('error', (e) => {
  const im = e.target; if (!im || im.tagName !== 'IMG' || !im.classList.contains('skill-art')) return;
  const n = Number(im.dataset.tries || 0), name = im.dataset.icon || (/icons\/([\w-]+)\.webp/.exec(im.getAttribute('src') || '') || [])[1]; if (n >= 4 || !name) return;
  im.dataset.tries = n + 1; setTimeout(() => { if (im.isConnected) im.src = KEPT.get(name) || `icons/${name}.webp?again=${n + 1}`; }, 300 * 2 ** n);
}, true); // (a picture's failure does not bubble: it is caught on the way down)

const fmtN = (n) => Math.round(n).toLocaleString('en-US');
const pctN = (x) => `${Math.round(x * 100)}%`;
const numN = (x) => (Math.abs(x - Math.round(x)) < 1e-9 ? String(Math.round(x)) : x.toFixed(2).replace(/0$/, ''));

/** What one number of a skill's damage is: per arrow, over the storm, to each enemy hit... (0.52) */
function damageUnit(world, def) {
  const m = world.mods;
  switch (def.type) {
    case 'barrage': return `per arrow, ${def.count + (m.wExtra || 0)} arrows`;
    case 'zone': return `over ${numN(def.duration + (m.rDuration || 0))} s, to everything inside`;
    case 'ricochet': return `to each of up to ${def.bounces + 1} enemies`;
    case 'kunai': return 'per kunai';
    case 'deadeye': return 'to the first enemy (70%, 50%, 35% to the next three)';
    case 'dash': return def.motes ? `per mote, ${def.motes.count} motes` : def.width > 0 ? 'to each enemy passed through' : '';
    case 'strike': case 'bolt': return '';
    default: return 'to each enemy hit';
  }
}

/** A skill that deals no damage itself: what it gives instead, Overflow included (0.52). */
function buffLines(world, def, slot, b) {
  const m = world.mods, out = [];
  const rk = rankBuff(world.player.ranks && world.player.ranks[slot]); // (1.13.8) its ranks make it stronger
  b = Object.assign({}, b, { over: (b.over || 1) * rk });
  if (def.rush) out.push(`+${pctN((def.rush.as + (m.eRush || 0)) * b.over)} attack speed for ${numN(def.rush.time + (m.eRushTime || 0))} s`);
  if (def.empower) out.push(`your next ability within ${numN(def.empower.time)} s deals +${pctN((def.empower.mult - 1 + (m[slot + 'Empower'] || 0)) * b.over)}`);
  if (def.quick) out.push(`your next ${def.quick.shots} shots leave the string at once, +${pctN((def.quick.mult - 1) * b.over)} damage`);
  if (def.type === 'focus') out.push(`your next ability within ${numN(def.time)} s deals +${pctN(def.mult - 1)} and always crits`);
  return out;
}

/**
 * Tooltip text for an ability (0.52, after LoL's): the damage it deals now, worked out with every
 * multiplier (rank, talents and augments, Overflow, class power), and with Shift held the calculation
 * itself: the flat part, the per-level part and the attack-damage ratio, then each multiplier, and how
 * the cooldown comes out.
 */
/** (1.74.26) The slots a subclass's Job Advancement remakes (its perks name Q, W, E or R). */
/** (1.74.38) The combo's next key, once it has begun and while its window is open (null otherwise). */
export function comboNext(world, p) {
  const spec = world.jobOn ? world.jobOn() : null, R = spec && JOB3[spec] && JOB3[spec].rot;
  if (!R || !p.j3rot || !(p.j3rot.i > 0) || world.time - p.j3rot.at > ROT.window) return null;
  return R.seq[p.j3rot.i] || null;
}
export function jobPerkSlots(spec) {
  const J = JOBS[spec];
  return new Set(J ? J.perks.filter((k) => k.key && k.key !== 'passive').map((k) => k.key.toLowerCase()) : []);
}
/**
 * (2.12.3) A skill's job upgrades (sim/evolve.js): each one earned, named with what it does; the next only as "a new
 * trick at the 3rd Job" (no spoilers before the advancement, as Ko Ko asked for Job Advancement's own changes).
 */
/** (2.42.0) What this hero's path makes of its class's own skill (sim/pathkit.js): one line, in the path's name. */
export function pathTip(world, slot) {
  const P = world.pathOf && world.pathOf(slot), S = P && SPECS[world.player.spec];
  return P ? `<div class="tt-job on" style="--job:#ffd890"><b>${escT(S ? S.name : '')} · ${escT(P.name)}</b>${escT(P.text)}</div>` : '';
}
export function jobUpgradeTip(world, slot) {
  const p = world.player, U = p && upgradesFor(world.cls, slot, world.kit && world.kit[slot]);
  if (!U) return '';
  let html = '';
  let next = -1;
  U.steps.forEach((o, t) => {
    if (!o) return;
    if (world.evoTierOpen(t)) html += `<div class="tt-job on" style="--job:#9fd8ff"><b>${EVO_TIER_JOB[t]} · ${escT(o.name)}</b>${escT(o.text)}</div>`;
    else if (next < 0) next = t;
  });
  if (next >= 0) html += `<div class="tt-job" style="--job:#9fd8ff"><b>At the ${EVO_TIER_JOB[next]}</b>This skill learns a new trick.</div>`;
  return html;
}
/** (1.74.26) What Job Advancement does to this skill: on now, or to come (with the job's name), in the job's colour. */
export function jobPerkTip(world, slot) {
  const p = world.player, J = p && p.spec && JOBS[p.spec];
  if (!J) return '';
  const perks = J.perks.filter((k) => k.key && k.key !== 'passive' && k.key.toLowerCase() === slot);
  if (!perks.length) return '';
  const on = !!(world.jobOn && world.jobOn()), col = '#' + J.color.toString(16).padStart(6, '0');
  // (1.74.31) Ko Ko: "keep the job advancement effect hidden to prevent spoilers on the skill pre-job advancement": a
  // skill shows what its job does to it only once the hero has advanced (the Practice Yard's switch counts)
  if (!on) return '';
  return perks.map((k) => `<div class="tt-job${on ? ' on' : ''}" style="--job:${col}"><b>${on ? `${escT(J.name)} (Job Advancement)` : `At Job Advancement (${escT(J.name)})`} · ${escT(k.name)}</b>${escT(k.text)}</div>`).join('');
}
/**
 * (2.6.3) A skill's damage in one line, always shown under the number: what it is made of, and what multiplies it.
 * Ko Ko: "all skills should have dmg calculations shown. Make the calculation easier to read also."
 */
function dmgFormula(b, adName) {
  const parts = [];
  if (b.exact) {
    if (b.adRatio) parts.push(`${pctN(b.adRatio)} of ${adName}`);
    if (b.flat) parts.push(fmtN(b.flat));
    if (b.perLevel) parts.push(`${numN(b.perLevel)} a level`);
  }
  let out = parts.length ? parts.join(' + ') + (b.asScales ? ', &times; attacks a second' : '') : `${fmtN(b.formula)} from the skill`;
  const m = (b.rank || 1) * (b.mods || 1) * (b.over || 1) * (b.cast || 1) * (b.pace || 1);
  if (Math.abs(m - 1) > 1e-6) out += ` &middot; &times;${m.toFixed(2)} skill level and talents`;
  if (Math.abs((b.power || 1) - 1) > 1e-6) out += ` &middot; &times;${b.power.toFixed(2)} class power`;
  return `= ${out}`;
}
/**
 * (2.31.0) A skill's combos, each drawn one way: key and icon, an arrow, key and icon, what you get (the skill being
 * read ringed). Simple: the three that matter most, in a few words; Shift: all of them, in each rule's own words.
 */
const comboChip = (world, k, me) => { const d = world.kit[k], key = slotKey(k) || (d.key ? keyName(d.key) : ''); return `<span class="tt-ck${me ? ' me' : ''}" title="${escT(d.name)}">${svg(d.icon || k)}${key ? `<kbd>${escT(key)}</kbd>` : ''}</span>`; };
/**
 * (2.31.0) The class's combos in one place, for the foot of the Skills page: each pair of skills once, the ones that
 * hit harder first, at most `most` of them.
 */
export function classCombosHtml(world, most = 6) {
  const seen = new Map();
  for (const slot of Object.keys(world.kit)) for (const c of combosOf(world, slot)) {
    if (!c.b || c.kind === 'route' || !world.abilityUnlocked(c.a) || !world.abilityUnlocked(c.b)) continue;
    const id = `${c.a}>${c.b}`;
    if (!seen.has(id)) seen.set(id, c);
  }
  const rank = (c) => (c.kind === 'pair' ? 0 : c.kind === 'follow' ? 1 : 2);
  const list = [...seen.values()].sort((x, y) => rank(x) - rank(y)).slice(0, most);
  if (!list.length) return '';
  return list.map((c) => `<div class="tt-combo"><span class="tt-cseq">${comboChip(world, c.a, false)}<i>&rarr;</i>${comboChip(world, c.b, false)}</span><span class="tt-ceff">${escT(c.short)}</span></div>`).join('');
}
function combosHtml(world, slot, detail) {
  const C = combosOf(world, slot);
  if (!C.length) return '';
  const chip = (k, me) => comboChip(world, k, me);
  const shown = detail ? C : C.slice(0, 3);
  const rows = shown.map((c) => `<div class="tt-combo${detail ? ' long' : ''}"><span class="tt-cseq">${chip(c.a, c.me === 'a')}<i>&rarr;</i>${c.b ? chip(c.b, c.me === 'b') : '<span class="tt-any">any skill</span>'}</span><span class="tt-ceff">${escT(detail ? c.long : c.short)}</span></div>`).join('');
  return `<div class="tt-combos"><b>Combos</b>${rows}${!detail && C.length > shown.length ? `<div class="tt-cmore">+${C.length - shown.length} more</div>` : ''}</div>`;
}
/** (2.80.0) The Bulwark: what a skill comes out as just after Q; on Q, all five of them. */
function shieldworkHtml(world, slot) {
  const set = comboSet(world.player), R = COMBO_RULE[world.player.spec], src = R.src; // (2.92.0) each warrior's own rule: after Q, in the spin, after the third draw
  // (2.104.0) Ko Ko: "can you improve the UI for follow up skill description?": the words were squeezed into a column of three beside the pictures. What it turns into is the head of a card of its own now, large, and its words have the whole width
  const words = (t) => escT(t).replace(/\b(\d+(?:\.\d+)?(?:%| m\b| seconds?\b| times\b)|twice|three times)/g, '<em>$1</em>');
  const card = (k) => { const C = set[k]; return `<div class="tt-fu"><div class="tt-fuh top"><small>${escT(R.line)}</small><span class="tt-cseq">${comboChip(world, src, slot === src)}<i>&rarr;</i>${comboChip(world, k, slot === k)}</span></div><div class="tt-fuh"><span class="tt-fuic">${svg(C.icon)}</span><b>${escT(C.name)}</b></div><p>${words(C.text)}</p></div>`; };
  const row = (k) => { const C = set[k]; return `<div class="tt-fur">${comboChip(world, k, slot === k)}<i>&rarr;</i><span class="tt-fuic">${svg(C.icon)}</span><b>${escT(C.name)}</b></div>`; };
  const on = (k) => set[k] && world.kit[k] && world.abilityUnlocked(k) && !(set[k].of && !String(world.kit[k].name || '').startsWith(set[k].of));
  const L = slot === src || (slot === 'q' && !set.q) ? COMBO_SLOTS.filter(on) : on(slot) ? [slot] : [];
  return !L.length ? '' : slot !== src && L.length === 1 ? card(L[0]) : `<div class="tt-combos swk"><b>${R.head}</b>${L.map(row).join('')}${R.say && set[L[0]].beats && Tooltip.shift ? `<p class="tt-say">${words(R.say)}</p>` : ''}</div>`;
}
export function abilityTooltip(world, slot, detail = Tooltip.shift) {
  const a = world.kit[slot];
  const p = world.player;
  // (1.35) a passive of the subclass's book: what it gives, and from when
  if (a.bookPassive) return `<div class="tt-name">${a.name}</div><div class="tt-meta">Passive &middot; ${world.abilityUnlocked(slot) ? 'always on' : `<b class="tt-lock">Locked: reach level ${a.unlock}</b> (you are level ${world.player.level})`}</div>${skillText(a, detail)}${detail ? '' : '<div class="tt-hint">Hold <kbd>Shift</kbd> for the full description</div>'}`;
  const rank = p.ranks[slot] || 1; // (skills rework) every skill its own level
  const unlocked = world.abilityUnlocked(slot);
  const b = world.abilityBreakdown(slot);
  const unit = damageUnit(world, a);
  const adName = world.cls === 'mage' || world.cls === 'mender' ? 'spell power' : 'attack damage';
  const augs = world.augments.filter((id) => AUGMENTS[id] && AUGMENTS[id].slot === slot).map((id) => `<div class="plus">${AUGMENTS[id].name}: ${AUGMENTS[id].desc}</div>`);
  // (2.31.0) The hover, in MapleStory's manner: icon, name and key; one row of numbers, the same boxes in the same order
  // on every skill (none blank); a line of what it does; then its combos, each written one way (ui/skillcard.js).
  // Ko Ko, 24 Dec: "dmg calculation in skill descriptions especially are hard to read and inconsistent as some skills do
  // not even show", "the chain effects and etc take up too much space", and "keep the language not too hand-hold-y".
  // It was: the damage as a number with a formula under it, then a paragraph each for the skill pair, the chain
  // reaction, the follow-up and the awakening. Simple now says what to press and what it gives; Shift has every word.
  const job1 = JOB1.slots.includes(slot) && !world.player.job1 && !world.trial; // (1.91) R, A, S and T come with the First Job
  const lvText = a.treeMax ? (a.treeLv > 0 ? `Level ${a.treeLv} of ${a.treeMax}` : `Not learnt yet (up to level ${a.treeMax})`) : a.fifth ? '5th Job' : rank > CONFIG.MAX_RANK ? `Beyond rank ${rank - CONFIG.MAX_RANK} of ${CONFIG.BEYOND.ranks}` : `Level ${Math.round(rank)} of ${CONFIG.MAX_RANK}`;
  const lock = unlocked ? '' : job1 ? `<b class="tt-lock">Locked: your First Job</b> (level ${JOB1.level})` : `<b class="tt-lock">Locked: level ${a.unlock}</b>`;
  const capKey = slotKey(slot) || (a.key ? keyName(a.key) : '');
  let html = `<i class="tt-wide"></i><div class="tt-shead"><span class="tt-sicon">${svg(a.icon || slot)}</span><div class="tt-stitle"><div class="tt-name">${a.name}</div><div class="tt-meta">${lvText}${lock ? `<br>${lock}` : ''}</div></div>${capKey ? `<kbd class="tt-skey">${escT(capKey)}</kbd>` : ''}</div>`;
  { const S = skillStats(world, slot, b); html += `<div class="tt-stats${S.length > 4 ? ' two' : ''}">${S.map((x) => `<div class="${x.hot ? 'hot' : x.mana ? 'mana' : ''}"><span>${x.k}</span><b>${x.v}</b></div>`).join('')}</div>`; } // (2.64.0) two rows of three once there are more than four: 'Untouchabl' and 'Cooldowr' were cut off
  for (const line of buffLines(world, a, slot, b)) html += `<div class="tt-dmg"><span>${line[0].toUpperCase() + line.slice(1)}</span></div>`;
  html += detail ? fullDesc(a.desc) : `<div class="tt-sdesc">${shortDesc(a)}</div>`;
  if (COMBO_SETS[p.spec]) html += shieldworkHtml(world, slot); // (2.80.0)
  html += combosHtml(world, slot, detail);
  // (1.73) skill-shots aim themselves (sim/aim.js); one that does not says so, with the rest of the detail
  if (detail && a.range > 0 && !a.passive && !aimsItself(a)) html += `<div class="tt-desc tt-aim">Goes where you point (it does not aim itself).</div>`;
  // (1.14.2) after a form, R rests a while (haste shortens it, to 8 s at the least): say so, or the cooldown looks broken
  if (slot === 'r' && world.player.formRestT > 0 && !world.player.form) html += `<div class="tt-desc">Resting after your form: ${Math.ceil(world.player.formRestT)} s more.</div>`;
  if (detail) {
    if (b.final > 0) {
      // (2.6.3) Ko Ko: "Make the calculation easier to read". A table: each part of the skill's own formula with its
      // number, its total, then each multiplier with what it is, and the damage a hit
      const R = (label, val, cls = '') => `<div class="cr${cls ? ' ' + cls : ''}"><span>${label}</span><b>${val}</b></div>`;
      const rows = [];
      if (b.exact) {
        if (b.adRatio) rows.push(R(`<span class="r-ad">${pctN(b.adRatio)}</span> of ${adName} <i>(${fmtN(b.ad)}${b.iron ? `, ${fmtN(b.iron)} from armor` : ''})</i>`, fmtN(b.adRatio * b.ad)));
        if (b.flat) rows.push(R('Base', fmtN(b.flat)));
        if (b.perLevel) rows.push(R(`${numN(b.perLevel)} for each of your ${b.level} levels`, fmtN(b.perLevel * b.level)));
        if (b.asScales) rows.push(R(`&times; your attacks a second <i>(${b.as.toFixed(2)})</i>`, ''));
        rows.push(R('The skill', fmtN(b.formula), 'sum'));
      } else rows.push(R('The skill', fmtN(b.formula), 'sum'));
      const mul = (x, what) => { if (Math.abs(x - 1) > 1e-6) rows.push(R(`&times; ${x.toFixed(2)} <i>${what}</i>`, '')); };
      mul(b.rank, a.treeMax ? `skill level ${a.treeLv}` : a.fifth ? 'the 5th Job' : `level ${Math.round(rank)}`);
      mul(b.mods, 'talents and augments');
      mul(b.over, 'Overflow: haste past the cooldown floor');
      mul(b.power, 'class power (grows with your level and gear)');
      mul(b.cast || 1, 'cast time');
      mul(b.pace || 1, 'the rhythm of Q');
      rows.push(R(`Damage${unit ? ' ' + unit : ' a hit'}`, fmtN(b.final), 'sum total'));
      rows.push(`<div class="note">Crits: ${Math.round(b.crit)}% chance, for ${pctN(b.critMult)} damage. Enemies above your level take less, below it more.</div>`);
      html += `<div class="tt-calc"><b>Damage</b>${rows.join('')}</div>`;
    }
    const c = b.cd;
    let cd = `${numN(c.base)} s`;
    if (Math.abs(c.mods - 1) > 1e-6) cd += ` &times; ${c.mods.toFixed(2)} <i>talents</i>`;
    if (Math.abs(c.rank - 1) > 1e-6) cd += ` &times; ${c.rank.toFixed(2)} <i>rank</i>`;
    if (c.haste) cd += ` &divide; <span class="r-haste">${numN(1 + c.haste / 100)}</span> <i>(${fmtN(c.haste)} haste)</i>`;
    if (c.haste || Math.abs(c.mods - 1) > 1e-6 || Math.abs(c.rank - 1) > 1e-6) cd += ` = ${c.raw.toFixed(2)} s`;
    if (world.player.stats.cdReset > 0 && !a.ult) cd += `, and a ${Math.round(world.player.stats.cdReset * 10) / 10}% chance of none`;
    if (c.raw < c.floor && c.base > c.floor) cd += `, held at the ${numN(c.floor)} s floor`;
    html += `<div class="tt-calc"><b>Cooldown</b><div>${cd}</div></div>`;
  }
  if (augs.length) html += `<div class="tt-diff"><b>Augments</b>${augs.join('')}</div>`;
  // (1.13.8) a skill that deals no damage grows its effect instead (Evasive Roll's attack speed, Nightstep's next hit)
  const buffOnly = !!(a.rush || a.empower || a.quick) && !(a.dmg && a.dmg(world.player.stats, world.player.level) > 0);
  { // (2.6.3) the next level, worked out for this skill at its level (world.skillNextGain); the old ranks' steps otherwise
    const g = world.skillNextGain ? world.skillNextGain(slot) : null;
    if (g && g.learn) html += `<div class="tt-desc">Not learnt yet: a skill point on the skill page (L) learns it.</div>`;
    else if (g) {
      const bits = [];
      if (g.dmg > 1.0005) bits.push(buffOnly ? `+${((g.dmg - 1) * 100).toFixed(1)}% to its effect` : `${b.final > 0 ? `${fmtN(b.final * g.dmg)} damage (` : ''}+${((g.dmg - 1) * 100).toFixed(1)}%${b.final > 0 ? ')' : ' damage'}`);
      if (g.cd < 0.9995) bits.push(`${((1 - g.cd) * 100).toFixed(1)}% shorter cooldown`);
      if (bits.length) html += `<div class="tt-desc">Next level${g.book ? ' (Skill Tome)' : ''}: ${bits.join(', ')}.</div>`;
    } else if (!a.treeMax && !a.fifth) {
      const gain = buffOnly ? `+${Math.round(CONFIG.RANK_BUFF * 100)}% to its effect` : `+${Math.round(CONFIG.RANK_DAMAGE * 100)}% damage`;
      if (rank < CONFIG.MAX_RANK) html += `<div class="tt-desc">Next level: ${gain}${a.realCd ? '' : `, ${Math.round(CONFIG.RANK_COOLDOWN * 100)}% shorter cooldown`}.</div>`;
      else if (!(world.tree && world.tree()) && 'qwer'.includes(slot) && rank < CONFIG.MAX_RANK + CONFIG.BEYOND.ranks) html += `<div class="tt-desc">Next Beyond rank (a Beyond point, from levels past 100): ${gain}.</div>`;
    }
  }
  { // (1.76) its Awakening: named, with its feat, until earned; then what it does
    const W = p.spec && AWAKEN[p.spec] && AWAKEN[p.spec][slot];
    if (W && detail) { // (2.31.0) under Shift
      const on = !!(world.awakenOn && world.awakenOn(slot)); // (2.13.4) with its job, no feat
      html += on ? `<div class="tt-chain awaken"><b>Awakened · ${W.name}</b>${W.text}</div>`
        : `<div class="tt-chain awaken locked"><b>Awakening</b>Awakens with the ${AW_JOB[slot]}. What it becomes, you will see.</div>`;
    }
  }
  html = keyed(html); // (1.33) a skill named by its old letter reads as the key it is on now
  // (1.74.36) a form's R is its finale: say so, and what it does
  { const fp = world.player; if (slot === 'r' && fp && fp.form && a && (a.finale || fp.form.id === 'windrunner')) html += `<div class="tt-job on" style="--job:#ffd27a"><b>Finale</b>Ends the form: it strikes ${a.finaleMult ? `${a.finaleMult} times` : 'harder than'} as hard (up to half as much again by the form's last moment), and every enemy it strikes (not a boss) loses ${Math.round(FINALE.missing * 100)}% of the health it is missing besides. It goes off by itself at the nearest enemy when the form runs out. Hold the key to let it go sooner.</div>`; }
  { // (2.31.0) what its jobs have made of it: every word under Shift; in Simple, their names on one line
    const jobs = keyed(jobPerkTip(world, slot) + jobUpgradeTip(world, slot));
    if (detail) html += jobs;
    else { const names = [...jobs.matchAll(/<div class="tt-job on"[^>]*><b>([^<]+)<\/b>/g)].map((m) => m[1]); if (names.length) html += `<div class="tt-later">${names.join(' &middot; ')}</div>`; }
  }
  if (!detail) html += `<div class="tt-hint"><kbd>Shift</kbd> every number</div>`;
  return html + KEYED; // (2.37.0) its keys are today's: not translated a second time
}

/** (0.70) A borrowed skill on D or F: what it is, where it came from, and what it does. */
export function borrowedTooltip(world, slot, detail = Tooltip.shift) {
  const a = world.kit[slot];
  const key = keyName(slotKey(slot)); // (1.35) G and H by default
  if (!a) {
    return `<div class="tt-name">Mastery (${key})</div><div>Beat the Quiet with another class and every class on your account may borrow a skill from each of its subclasses.</div><div class="tt-desc">Choose them in Talents, under Mastery.</div>`;
  }
  const from = SPECS[a.borrowed] ? SPECS[a.borrowed].name : a.borrowed;
  let html = `<div class="tt-name">${a.name}</div><div class="tt-meta">Borrowed from the ${from}${a.passive ? ' &middot; passive' : ` &middot; ${world.abilityCooldown(slot).toFixed(1)} s cooldown`}${a.range ? ` &middot; ${a.range} m` : ''}</div>`;
  if (!a.passive) {
    const d = world.abilityDamage(slot);
    if (d > 0) html += `<div class="tt-dmg"><b>${Math.round(d)}</b> damage</div>`;
  }
  html += skillText(a, detail); // (1.71.2)
  if (slot === 'q' && LUNGE.types.has(a.type) && world.basicRange() < 5 && (a.range || a.radius || 4) < LUNGE.longReach) html += `<div class="plus">Pressed at an enemy up to ${LUNGE.max} m beyond its reach: you lunge in first.</div>`; // (2.15.5) sim/lunge.js
  if (a.type === 'bloodoath') {
    const o = OATH[world.player.spec] || OATH.none;
    html += `<div class="tt-desc">${o.text}</div>`;
  }
  // (1.35) a mastery is not for pressing: say how this one works
  if (masteryAutoKind(a)) html += `<div class="tt-desc">${world.player.masteryAuto && world.player.masteryAuto[slot] === false ? `Waiting: ${key} lets it cast itself again.` : `Casts itself at the nearest enemy in reach whenever it is ready. ${key} switches that off and on.`}</div>`;
  else if (a.passive) html += `<div class="tt-desc">${a.off ? `<b class="tt-lock">Switched off.</b> ${key} switches it on again.` : `Always on. ${key} switches it off and on.`}</div>`; // (1.54)
  else if (a.type !== 'bloodoath') html += `<div class="tt-desc">It moves you, so it is yours to cast: ${key}, at your cursor.</div>`;
  return html;
}

const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

/** (2.66.0) A tip in two: its line, and the rest. */
export function hintParts(text) {
  const m = String(text).match(/^(.{6,}?[.!?:])\s+([A-Z0-9"“].*)$/s);
  if (!m) return { lead: String(text).trim(), rest: '' };
  if (m[1].length + m[2].length < 58) return { lead: `${m[1]} ${m[2]}`, rest: '' }; // short enough whole
  return { lead: m[1].replace(/[.:]$/, ''), rest: m[2] };
}

export class Hud {
  /**
   * @param {object} tooltip  shared Tooltip
   * @param {function} send   send(command) -> queues a command on the world
   */
  constructor(tooltip, send) {
    this.tooltip = tooltip;
    this.send = send;
    this.world = null;
    this.worldUi = $('world-ui');
    this.bars = new Map();
    this.floatCount = 0;
    this.hintTimer = 0;
    this.augmentKey = '';
    this.buildAbilityBar();
  }

  /** (1.33) The keys changed (the menu): the key caps on the bar follow. */
  refreshKeys() {
    for (const s of Object.keys(DEFAULT_SKILL_KEYS)) {
      const slot = this.slots && this.slots[s];
      const kbd = slot && slot.el.querySelector('kbd');
      if (kbd) kbd.textContent = slotKey(s);
    }
  }

  /** (2.81.0) What stands between this hero and being knocked out (Last Breath, the dragon's guard ...), beside the health bar: lit when it is ready, counting when it is not. Click: the Traits. */
  saveChip(world, p) {
    let el = this.saveEl;
    if (!el) {
      el = this.saveEl = document.createElement('button'); el.type = 'button'; el.id = 'save-chip'; el.className = 'hidden'; el.innerHTML = '<img alt="" draggable="false"><i></i><b></b>';
      el.addEventListener('click', () => { this.tooltip.hide(); this.openTraits(); }); el.addEventListener('mouseleave', () => this.tooltip.hide());
      el.addEventListener('mouseenter', () => this.tooltip.show(() => { const S = saveOf(this.world); return S ? `<div class="tt-name">${S.name}</div><div class="tt-meta">${S.ready ? 'Ready' : S.left ? `Ready again in ${Math.ceil(S.left)} s` : 'Not up now'} &middot; click for your traits</div><div>${S.line} ${S.more}</div>` : ''; }, el));
      $('hero-box').insertBefore(el, $('bars'));
    }
    const S = p.dead ? null : saveOf(world), key = S ? `${S.id}|${S.ready}|${Math.ceil(S.left)}|${S.n}|${!!S.now}` : ''; if (key === this.saveKey) return;
    const was = this.saveReady; this.saveKey = key; this.saveReady = !!(S && S.ready); el.classList.toggle('hidden', !S); if (!S) return;
    const img = el.firstElementChild, src = `icons/${S.icon}.webp`; if (img.getAttribute('src') !== src) img.src = src;
    el.classList.toggle('ready', S.ready); el.classList.toggle('now', !!S.now); el.setAttribute('aria-label', `${S.name}: ${S.ready ? 'ready' : 'not ready'}`);
    el.children[1].style.setProperty('--k', S.ready ? 0 : S.left ? S.left / S.total : 1); el.children[2].textContent = S.ready ? (S.n > 1 ? S.n : '') : S.left ? Math.ceil(S.left) : '';
    if (S.ready && was === false) { el.classList.remove('back'); void el.offsetWidth; el.classList.add('back'); }
  }

  /** (1.104) The Traits window: everything always on for this hero, in full. Esc, the cross or a click outside closes it. */
  openTraits() {
    let box = document.getElementById('traits-panel');
    if (!box) {
      box = document.createElement('div');
      box.id = 'traits-panel';
      box.className = 'hidden';
      box.dataset.esc = '1';
      box.innerHTML = '<div class="tp-card" role="dialog" aria-labelledby="traits-title"><button type="button" class="tp-x" aria-label="Close">&times;</button><h2 id="traits-title">Traits</h2><p class="tp-sub">Always on. Nothing to press.</p><button type="button" class="tp-num">Show the numbers</button><div class="tp-body"></div></div>';
      box.addEventListener('mousedown', (e) => { if (e.target === box) box.classList.add('hidden'); });
      box.querySelector('.tp-x').addEventListener('click', () => box.classList.add('hidden'));
      box.querySelector('.tp-num').addEventListener('click', (e) => { try { localStorage.setItem('aw-traits-full', e.currentTarget.getAttribute('aria-pressed') === 'true' ? '0' : '1'); } catch { /* (no store: it stays as it is) */ } this.openTraits(); });
      document.body.appendChild(box);
    }
    const full = (() => { try { return localStorage.getItem('aw-traits-full') === '1'; } catch { return false; } })(), sw = box.querySelector('.tp-num'); sw.setAttribute('aria-pressed', String(full)); sw.textContent = full ? 'Hide the numbers' : 'Show the numbers';
    box.querySelector('.tp-body').innerHTML = keyed(traitsHtml(this.world, false, full));
    box.classList.remove('hidden');
  }

  buildAbilityBar() {
    const root = $('abilities');
    this.slots = {};
    // (1.33) the skills in two rows, as the keys lie under the hand: the quick ones on Q W E R, the stronger ones on
    // A S D F below them (set a little to the right, as on a keyboard), and the ultimate, big, beside them
    const grid = document.createElement('div');
    grid.id = 'skill-grid';
    this.barTrays = BAR_ROWS.map(() => { const t = document.createElement('i'); t.className = 'bar-tray'; grid.appendChild(t); return t; }); // (2.69.2)
    const add = (key, cls, label, icon, tipHtml, parent = root) => {
      const el = document.createElement('div');
      el.className = 'slot ' + cls;
      el.dataset.slot = key; // (1.16.14) so the big one can be found by name, not by place
      if (DEFAULT_SKILL_KEYS[key]) label = keyName(currentKeys()[key] || '');
      el.innerHTML = `${svg(icon)}<div class="cd"></div><div class="num"></div><div class="lock"></div><i class="lb-gem"></i><kbd>${label}</kbd>`;
      // (1.52) Ko Ko: "gray-ed skills hovered gives no description (players want to know ... how to unlock)". A cell with
      // no skill in it yet (no subclass chosen) says what will stand there and when.
      const emptyTip = () => (BOOK_LEVELS[key] ? `<div class="tt-name">Locked</div><div class="tt-meta">A skill of your subclass</div><div><b class="tt-lock">Opens at level ${BOOK_LEVELS[key]}, once you have a subclass.</b> You choose your subclass at level ${CONFIG.SPEC_LEVEL} from your instructor in Haven${this.world && this.world.player ? ` (you are level ${this.world.player.level})` : ''}. Each subclass has its own three skills for these keys.</div>` : PASSIVE_LEVELS[key] ? `<div class="tt-name">Locked</div><div class="tt-meta">A passive of your subclass</div><div><b class="tt-lock">Opens at level ${PASSIVE_LEVELS[key]}, once you have a subclass.</b></div>` : '<div class="tt-name">Nothing here yet</div>');
      el.addEventListener('mouseenter', () => this.tooltip.show(() => { let h = ''; try { h = typeof tipHtml === 'function' ? tipHtml() : tipHtml; } catch { h = ''; } return h || emptyTip(); }, el)); // (0.52: a function, so Shift can rebuild it)
      el.addEventListener('mouseleave', () => this.tooltip.hide());
      parent.appendChild(el);
      this.slots[key] = { el, cd: el.querySelector('.cd'), num: el.querySelector('.num'), lock: el.querySelector('.lock'), last: '' };
      return el;
    };
    add('parry', 'parry', 'Space', 'parry', () => {
      const w = this.world;
      const pr = CONFIG.PARRY_PRESETS[(w && w.parryPreset) || CONFIG.DEFAULT_PARRY_PRESET];
      const win = Math.round(pr.window * (w ? w.mods.parryWindow : 1) * 1000);
      const augs = w ? w.augments.filter((id) => AUGMENTS[id] && AUGMENTS[id].slot === 'parry').map((id) => `<div class="plus">${AUGMENTS[id].name}: ${AUGMENTS[id].desc}</div>`) : [];
      return `<div class="tt-name">Parry</div><div class="tt-meta">${win} ms window &middot; ${pr.label} timing</div>
        <div>Press when an enemy flashes white. A parried enemy is stunned and takes 50% more damage. Parried bolts fly back at the shooter.</div>
        <div class="tt-desc">A perfect parry also slows every enemy for ${CONFIG.PERFECT_SLOW}s. Red attacks cannot be parried.</div>
        <div class="tt-desc"><b>Riposte:</b> every parry strikes back at whoever struck: 150% of your Q, or 250% and a sure crit on a perfect one. <b>Momentum:</b> each parry gives a stack (a perfect one, two): +${Math.round(PARRY2.momentumPer * 100)}% to your skills for each, up to ${w && w.player && hasTech(w.player, 'mastery') ? 5 : PARRY2.momentumMax}, for ${w && w.player && hasTech(w.player, 'long') ? 12 : PARRY2.momentumSecs} s.${w && w.player && w.player.momentumT > 0 && w.player.momentum ? ` Now: ${w.player.momentum}.` : ''}</div>
        ${w && w.player && w.player.tech ? `<div class="tt-diff"><b>Techniques</b>${TECH_TIERS.map((T, i) => w.player.tech[i] && hasTech(w.player, w.player.tech[i]) ? `<div class="plus">${TECH_BY_ID[w.player.tech[i]].name}: ${TECH_BY_ID[w.player.tech[i]].text}</div>` : '').join('')}</div>` : ''}
        ${augs.length ? `<div class="tt-diff"><b>Augments</b>${augs.join('')}</div>` : ''}`;
    });
    root.appendChild(grid);
    for (const s of ABILITY_SLOTS) {
      const el = add(s, '', ABILITIES[s].key, s, () => (this.world ? abilityTooltip(this.world, s) : ''), s === 'r' ? root : grid);
      const pips = document.createElement('div');
      pips.className = 'pips';
      const up = document.createElement('button');
      up.type = 'button';
      up.className = 'rankup hidden';
      up.textContent = '+';
      up.setAttribute('aria-label', `Rank up ${ABILITIES[s].name}`);
      // (0.91.1) hold to keep ranking; Shift-click for all it can take
      holdToRank(up, (n) => this.send({ type: 'rankUp', slot: s, n }));
      up.title = 'Click to rank up · hold to keep going · Shift-click for as many as you can';
      el.append(pips, up);
      this.slots[s].pips = pips;
      this.slots[s].up = up;
      this.slots[s].rank = -1;
    }
    // (skills rework) the 5th Job's skill (level 200): beside the T, big, and not shown at all until it is yours (no spoilers)
    add('fifth', 'fifth-skill hidden', '', 'open', () => (this.world && this.world.kit.fifth && this.world.abilityUnlocked('fifth') ? abilityTooltip(this.world, 'fifth') : ''), root);
    add('lib', 'fifth-skill lib-skill hidden', '', 'open', () => (this.world && this.world.kit.lib ? abilityTooltip(this.world, 'lib') : ''), root); // (gear rework, stage 7) a woken Eternal weapon's
    for (const s of CLASS_SLOTS) if (!ENL_SLOTS.includes(s)) add(s, 'class-skill', '', s === 'c' ? 'skyfall' : 'breakthrough', () => (this.world && this.world.kit[s] ? abilityTooltip(this.world, s) : ''), grid); // (1.32) the class skills
    // (1.36.1) The bar reads as the keyboard does: Q W E R, A S D F, Z X C V, each row set a little to the right of the
    // one above it, as the keys are. Ko Ko, 9 December 2026: "qwer asdf zxcv gh t should be grouped together and make it
    // easy for players to remember". So every one of those twelve keys has its place: F is "use" (it lights when
    // someone or something is in reach), V is Dimension Step (it lights when it is ready), and C is a place kept for
    // the subclass's next skill. The passives (nothing to press) stand in a strip of their own.
    // (1.49) Ko Ko: "v skill should be hidden until unlocked as well to prevent spoilers": until it is yours the cell is a
    // kept place like X and C: no picture, no name
    add('step', 'step-cell', 'V', 'dimension_step', () => (this.stepCell.classList.contains('secret') ? '<div class="tt-name">Locked</div><div class="tt-meta">V</div><div><b class="tt-lock">Opens in the story:</b> in Chapter 2, on the far side of the crack on the Verge (level 100). What it is, you will see there.</div>' : this.world ? (this.world.surgeOn && this.world.surgeOn() ? surgeTip : stepTip)(this.world, svg, Tooltip.shift) : ''), grid); // (2.62.0) a skill like the others
    this.stepCell = this.slots.step.el;
    this.stepCell.addEventListener('click', () => { if (this.world && this.world.limitOpen && this.world.limitOpen()) { this.send({ type: 'stepMode' }); setTimeout(() => { if (this.stepCell.matches(':hover')) { this.tooltip.hide(); this.stepCell.dispatchEvent(new MouseEvent('mouseenter')); } }, 120); } }); // (2.62.0) its other mode, and its card with it
    // (1.49) Ko Ko: "Skills that are locked should say their unlock condition (job advancement, level, quest etc) ... x and c and v skill especially"
    // (1.75) X and C: the skills of Enlightenment. Until earned, a kept place that names what opens it and nothing of
    // what stands there (Ko Ko: locked skills say their unlock condition; no spoilers)
    for (const [s, n] of [['en1', 1], ['en2', 2]]) add(s, 'class-skill enl-skill', '', 'open', () => {
      const w = this.world, E = ENLIGHTEN[n - 1];
      if (!w) return '';
      if (w.kit[s] && (enlightOf(w.player) >= n || w.practice)) return abilityTooltip(w, s) + (CONFIG.ENLIGHTEN_ON ? `<div class="tt-desc">${E.name}: yours for good, through rebirth.</div>` : '');
      return `<div class="tt-name">Locked</div><div class="tt-meta">${slotKey(s) || E.key} &middot; ${E.name}</div><div><b class="tt-lock">Opens with ${E.name}:</b> ${enlightWhy(w.player, n).replace(/^[^:]*: /, '')} One of your subclass's own skills stands here, and it is yours for good, through rebirth.</div>`;
    }, grid);
    const passiveBox = document.createElement('div');
    passiveBox.id = 'passive-strip';
    passiveBox.innerHTML = '<span class="mb-cap">Passive</span>';
    // (1.104) the Traits: always here, first in the strip. Hover for the names, click for every one in full
    {
      const el = document.createElement('div');
      el.className = 'slot traits-cell';
      el.dataset.slot = 'traits';
      el.tabIndex = 0;
      el.setAttribute('role', 'button');
      el.setAttribute('aria-label', 'Traits: what is always on for you');
      el.innerHTML = svg('traits');
      el.addEventListener('mouseenter', () => this.tooltip.show(() => `<div class="tt-name">Traits</div><div class="tt-meta">Always on &middot; click for the details</div>${traitsHtml(this.world, true)}`, el));
      el.addEventListener('mouseleave', () => this.tooltip.hide());
      const open = () => { this.tooltip.hide(); this.openTraits(); };
      el.addEventListener('click', open);
      el.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } });
      passiveBox.appendChild(el);
    }
    for (const s of PASSIVE_SLOTS) passiveBox.appendChild(this.slots[s].el);
    this.passiveBox = passiveBox;
    // (1.35) the masteries stand apart from your own skills, in a box of their own with its name over it (Ko Ko: "make
    // sure the mastery skills are separate from the normal skills")
    const masteryBox = document.createElement('div');
    masteryBox.id = 'mastery-box';
    masteryBox.innerHTML = '<span class="mb-cap">Mastery</span>';
    const side = document.createElement('div'); // (1.36.1) beside the keys: what is always on, and what minds itself
    side.id = 'bar-side';
    side.append(this.passiveBox, masteryBox);
    root.appendChild(side);
    for (const s of BORROW_SLOTS) add(s, 'borrowed', s.toUpperCase(), 'borrow', () => (this.world ? borrowedTooltip(this.world, s) : ''), masteryBox); // (0.70)
    // (1.100) two potion slots, each with one number: how many of its kind you carry (out in the world they are drunk
    // from the Use tab; in the Ring and a Weekly Echo run there are three draughts and no Mana Potion)
    const potTip = (kind) => () => {
      const w = this.world, p = w && w.player;
      if (!p) return '';
      if (w.draughtMode()) return `<div class="tt-name">Draught</div><div class="tt-meta">${CONFIG.POTION_COOLDOWN}s cooldown</div><div>Restores ${Math.round(CONFIG.POTION_HEAL * 100)}% of your health and ${Math.round(MANA.draught * 100)}% of your mana. You have ${p.potions}, and get one back for every wave you clear.</div>`;
      const id = slotKind(p, kind), U = id && USE[id], what = kind === 'mp' ? 'mana' : 'health';
      const wait = `${CONFIG.POTION_COOLDOWN}s cooldown (${CONFIG.POTION_COOLDOWN_BOSS}s with a boss awake)`;
      if (!U) return `<div class="tt-name">${kind === 'mp' ? 'Mana Potion' : 'Health Potion'}</div><div class="tt-meta">${wait}</div><div>You carry nothing that restores ${what}. The potion shop in any town sells them, and enemies carry them.</div>`;
      return `<div class="tt-name" style="color:${U.color}">${U.name}</div><div class="tt-meta">${wait}</div><div>${useSays(id)} You carry <b>${useCount(p, id)}</b>.</div><div class="tt-desc">To drink a different kind with this key, click it in your bag's Use tab${kind === 'mp' ? ' (right-click an elixir)' : ''}.</div>`;
    };
    const pair = document.createElement('div'); // (the two side by side; one over the other on a narrow window)
    pair.className = 'pot-pair';
    root.appendChild(pair);
    for (const [key, cls, label, kind] of [['potion', 'potion', '1', 'hp'], ['mana', 'potion mana', '2', 'mp']]) {
      const el = add(key, cls, label, 'potion', potTip(kind), pair);
      const count = document.createElement('span');
      count.className = 'count';
      el.appendChild(count);
      this.slots[key].count = count;
    }
  }

  setCooldown(slot, remaining, total) {
    const frac = total > 0 ? Math.min(1, remaining / total) : 0;
    slot.cd.style.setProperty('--cd', frac.toFixed(3));
    const text = remaining > 0.05 ? (remaining >= 1 ? Math.ceil(remaining) : remaining.toFixed(1)) : '';
    if (text !== slot.last) {
      slot.num.textContent = text;
      slot.last = text;
    }
    slot.el.classList.toggle('cooling', remaining > 0.05);
  }

  /** (1.74.29) The id of the person or glimmer whose name tag is under this screen point (a tag is part of what it
   *  names, for a right-click: renderer.pickInteractable), or null. */
  labelAt(x, y) {
    for (const l of this.portalLabels || []) {
      if ((l.story !== 'npc' && l.story !== 'sign') || !l.el || !l.el.textContent || l.el.classList.contains('hidden')) continue;
      // Ko Ko (14 Dec): clicks on the Wishkeep's north side walked him to Old Ysolde. A tag hidden because its person is
      // behind the camera (or indoors at night) still sat somewhere on the screen and took the click.
      if (l.el.style.visibility === 'hidden') continue;
      const r = l.el.getBoundingClientRect();
      if (!r.width || r.bottom < 0 || r.top > window.innerHeight) continue;
      if (x >= r.left - 3 && x <= r.right + 3 && y >= r.top - 3 && y <= r.bottom + 3) return l.gate.id;
    }
    return null;
  }

  /** (1.100) Not enough mana for this skill: its slot and the mana bar flash blue. */
  noMana(key) {
    for (const el of [this.slots[key] && this.slots[key].el, $('mp-bar')]) {
      replay(el, 'nomana');
    }
  }

  /** (1.100) The mages' shield took part of a blow: the mana bar flashes. */
  manaHit() {
    const el = $('mp-bar');
    replay(el, 'hit');
  }

  flashSlot(key) {
    const el = this.slots[key]?.el;
    replay(el, 'flash');
  }

  /**
   * (2.69.0) Ko Ko: "the skill UI is bugged when i was testing"; (2.69.2) "please don't leave empty slots in the skill UI box ... prefer shrinking and expanding as more
   * skills unlocked". A skill is on the bar once it can be pressed (or learnt, with a point in hand), and its row's tray is as long as what lies in it. What comes next, and
   * at what level, is in the Skills window. Each row closes up: with no C yet, V lies beside X.
   */
  /** (2.112.0) Could this skill be learnt this moment: its job taken, a point of that job's in hand, and its turn come (world.js treeBlock)? Looked up twice a second. */
  canLearn(world, d) {
    if (!d.treeLocked || !d.treeId || !(world.player.skillPoints > 0)) return false; const now = performance.now(), M = this.learnMemo && this.learnMemo.of === world && now - this.learnMemo.at < 500 ? this.learnMemo : (this.learnMemo = { of: world, at: now, k: {} });
    if (!(d.treeId in M.k)) { const t = (world.tree() || []).find((x) => x.id === d.treeId); M.k[d.treeId] = !!t && !world.treeBlock(t); } return M.k[d.treeId];
  }
  barRows(world, p) {
    const has = (s) => {
      if (s === 'step') return !this.stepCell.classList.contains('secret');
      if (ENL_SLOTS.includes(s) && !(enlightOf(p) >= (s === 'en1' ? 1 : 2) || world.practice)) return false;
      const d = world.kit[s];
      return !!d && (world.abilityUnlocked(s) || this.canLearn(world, d)); // (2.112.0) it asked only for a level and a point of any job: Z and X stood on the bar with a plus before the 3rd Job (Ko Ko, 31 Dec), and nothing could be learnt there
    };
    if (p.form && this.barKey) return; // (a form lends its own keys for a few seconds: nothing moves under the fingers in a fight)
    const on = BAR_ALL.filter((s) => this.slots[s] && has(s)), key = on.join();
    if (key === this.barKey) return;
    const before = this.barKey === undefined || this.barOf !== world ? null : this.barKey.split(',');
    this.barKey = key;
    this.barOf = world;
    BAR_ROWS.forEach((row, i) => {
      const here = row.filter((s) => on.includes(s));
      here.forEach((s, n) => { this.slots[s].el.style.gridColumn = String(n + 1); });
      const t = this.barTrays[i];
      t.hidden = !here.length;
      t.style.gridArea = `${i + 1} / 1 / ${i + 2} / ${here.length + 1}`;
    });
    for (const s of BAR_ALL) if (this.slots[s]) this.slots[s].el.classList.toggle('row-off', !on.includes(s));
    if (before) { const fresh = on.filter((s) => !before.includes(s)); if (fresh.length && fresh.length < 5) for (const s of fresh) replay(this.slots[s].el, 'just-in'); } // a new skill arrives; a whole new bar does not
  }

  /** Called every frame. */
  update(world, renderer, dt) {
    this.world = world;
    this.updateBubbles(dt || 0.016); // (0.99)
    this.drawAimMarker(world, renderer);
    const p = world.player;
    const comboNow = comboNext(world, p); // (1.74.38) the combo's next key, lit on the bar
    if (this.slots.parry) { // (1.78) Momentum, beside the parry key
      const mo = p.momentumT > 0 ? p.momentum || 0 : 0;
      const t = mo > 0 ? '\u00d7' + mo : '';
      const ps = this.slots.parry;
      if (!ps.mo) { ps.mo = document.createElement('span'); ps.mo.className = 'mo'; ps.el.appendChild(ps.mo); }
      if (ps.moText !== t) { ps.moText = t; ps.mo.textContent = t; ps.el.classList.toggle('momentum', mo > 0); }
    }
    gearSpec = world.trial ? null : p.spec || null;

    // Health / EXP / gold
    const hpFrac = Math.max(0, p.hp / p.stats.maxHp);
    $('hp-fill').style.transform = `scaleX(${hpFrac})`;
    { // (1.82) the Wishkin's stance, beside your health (and its Ward while it Guards)
      const chip = $('kin-chip'), k = p.kin, on = !!(p.wishkin && k && world.mode === 'explore');
      chip.classList.toggle('hidden', !on);
      if (on) {
        const s = k.stance || 'off';
        if (chip.dataset.s !== s) {
          // (1.84) its stance in its role's colour and icon (Attack red, Heal green, Guard blue), as on the Wishkin itself
          chip.dataset.s = s;
          chip.querySelector('.kc-ic').innerHTML = s === 'off' ? '◌' : `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${STANCES[s].path}"/></svg>`;
          chip.style.setProperty('--kc', s === 'off' ? '#ffd6ec' : STANCES[s].css);
          chip.title = `Your Wishkin: ${s === 'off' ? 'resting' : `${STANCES[s].name} (${STANCES[s].role})`} (U to change)`;
        }
        const g = s === 'guard' && p.kinWard != null ? kinNumbers(k, p.stats.maxHp).ward : 0;
        const f = g > 0 ? Math.max(0, Math.min(1, p.kinWard / g)) : 0;
        const fs = f.toFixed(2);
        if (chip.dataset.f !== fs) { chip.dataset.f = fs; chip.querySelector('.kc-ward i').style.width = `${f * 100}%`; }
        chip.classList.toggle('broken', s === 'guard' && p.kinBroken > 0);
      }
    }
    $('hp-text').textContent = `${Math.ceil(p.hp)} / ${p.stats.maxHp}`;
    { const bare = !!(p.equipped && !p.equipped.weapon && !p.form); if (this.bareHid !== bare) { this.bareHid = bare; document.body.classList.toggle('no-weapon', bare); } } // (1.105.2) skills wait for a weapon
    { // (1.100) mana
      const max = p.stats.maxMp || 0, mp = Math.max(0, Math.min(max, p.mp || 0)), bar = $('mp-bar');
      const free = !(max > 0) || world.manaFree();
      if (this.mpHid !== free) { this.mpHid = free; bar.classList.toggle('hidden', free); }
      if (!free) {
        const f = (mp / max).toFixed(3), t = `${Math.floor(mp)} / ${max}`;
        if (this.mpF !== f) { this.mpF = f; $('mp-fill').style.transform = `scaleX(${f})`; bar.classList.toggle('low', mp < max * 0.15); }
        if (this.mpT !== t) { this.mpT = t; $('mp-text').textContent = t; }
        const sh = world.manaShieldOn(p);
        if (this.mpSh !== sh) { this.mpSh = sh; bar.classList.toggle('shield', sh); bar.title = sh ? 'Mana. Your Mana Shield pays half of every blow from it, never more than a tenth of it a blow (see Traits, by the skill bar). Every skill costs some.' : 'Mana: every skill costs some. It comes back slowly in a fight, quickly out of one.'; }
      }
    }
    // Arcane Ward (Mage): drawn over the start of the bar, as a share of max health.
    const wardFrac = Math.min(1, (p.ward || 0) / p.stats.maxHp);
    if (wardFrac !== this.lastWard) {
      this.lastWard = wardFrac;
      $('ward-fill').style.transform = `scaleX(${wardFrac})`;
    }
    this.saveChip(world, p); // (2.81.0)
    // (2.85.0) a Berserker's Rage (sim/bloodrage.js): a thin red bar over his health, its middle where he is Enraged, burning when it is full
    const zerk = p.spec === 'berserker' && !p.dead, rb = $('rage-bar'), rg = zerk ? Math.min(1, (p.rage || 0) / 10) : -1;
    if (rb && this.lastRage !== rg) {
      this.lastRage = rg; rb.classList.toggle('hidden', rg < 0); rb.classList.toggle('hot', rg >= 0.5); rb.classList.toggle('full', rg >= 1);
      if (rg >= 0) { rb.firstElementChild.style.transform = `scaleX(${rg.toFixed(3)})`; rb.title = `Rage: ${Math.floor(rg * 10)} of 10. It climbs while your blows keep landing. From 5 you are Enraged.`; }
    }
    const need = expToNext(p.level);
    const maxed = p.level >= CONFIG.MAX_LEVEL;
    {
      const sv = maxed ? savedLevels(p.expBank, CONFIG.MAX_LEVEL) : null; // (2.77.3) at the top it goes on filling, and is kept
      $('xp-fill').style.transform = `scaleX(${maxed ? sv.share : p.exp / need})`; // (level 200) the bar is the level's, to 200
      $('xp-text').textContent = maxed ? `Level ${CONFIG.MAX_LEVEL}, the top for now. Saved for when it goes higher: ${sv.n ? `${sv.n} level${sv.n > 1 ? 's' : ''} and ` : ''}${Math.floor(sv.have).toLocaleString()} / ${sv.need.toLocaleString()} EXP  (${(sv.share * 100).toFixed(2)}%)` : `${p.exp.toLocaleString()} / ${need.toLocaleString()} EXP  (${need > 0 ? ((p.exp / need) * 100).toFixed(2) : '0.00'}%)`; // (2.14.16) and the share, as MapleStory's bar
      $('level-badge').textContent = world.shownLevel ? world.shownLevel(p) : p.level; // (1.8) 100 + Beyond
      const burn = burnLit(p) && p.level < CONFIG.BURNING.until; // (2.6.0) Burning: the badge glows, and says so
      $('level-badge').classList.toggle('burning', burn);
      this.emberBtn(p, world); // (2.38.0)
      $('level-badge').title = burn ? `Burning: ${CONFIG.BURNING.extra + 1} levels at a time until level ${CONFIG.BURNING.until}` : '';
    }
    document.body.classList.toggle('beyond', (p.beyond || 0) > 0 && p.level >= CONFIG.ENDGAME_LEVEL); // (1.8)
    if (p.gold !== this.lastGold || p.tickets !== this.lastTickets) {
      this.lastGold = p.gold;
      this.lastTickets = p.tickets;
      $('hud-gold').textContent = Math.floor(p.gold || 0).toLocaleString('en-US');
      { const T = $('hud-tickets').parentElement; if (p.tickets > 0) T.classList.remove('hidden'); else if ((p.level || 1) < CALM.advice) T.classList.add('hidden'); } // (2.111.0) shards show with the first one
      $('hud-tickets').textContent = Math.floor(p.tickets || 0).toLocaleString('en-US');
    }
    if ((p.streak || 0) !== this.lastStreak) {
      this.lastStreak = p.streak || 0;
      $('hud-streak').classList.toggle('hidden', !this.lastStreak);
      $('hud-streak-n').textContent = `+${Math.round(this.lastStreak * CONFIG.STREAK_LOOT * 100)}%`;
    }
    // (1.8) in Lacuna: how much of your strength the crossing has left you
    const might = world.lacunaMight ? world.lacunaMight() : 1;
    if (might !== this.lastMight) {
      this.lastMight = might;
      const el = $('might-tag');
      el.classList.toggle('hidden', might >= 1);
      if (might < 1) el.innerHTML = `Your strength ${Math.round(might * 100)}%<i><b style="width:${Math.round(might * 100)}%"></b></i>`;
    }
    this.updatePower(world);
    this.drawMinimap(world);
    $('vignette').style.opacity = p.dead ? 0.9 : p.hurtT > 0 ? 0.8 : hpFrac < 0.3 ? 0.35 + Math.sin(performance.now() / 180) * 0.12 : p.frenzyOn ? 0.3 + 0.14 * Math.pow(Math.max(0, Math.sin(performance.now() / 183)), 3) : 0; // (2.51.3) a heartbeat while Crimson Oath holds
    document.body.classList.toggle('slowmo', world.slowT > 0);
    document.body.classList.toggle('has-book', !!(world.kit && world.kit.b1)); // (1.34) a third row of skills: what floats over the bar sits higher

    // Abilities
    const kitKey = world.cls + ABILITY_SLOTS.concat(CLASS_SLOTS, BORROW_SLOTS).map((s) => (world.kit[s] ? world.kit[s].name : '-')).join('|');
    if (kitKey !== this.kitKey) {
      // A different class (or a subclass that swaps an ability) is being played: swap the ability icons.
      this.kitKey = kitKey;
      this.cls = world.cls;
      $('abilities').style.setProperty('--hue', CLASS_HUE[world.cls] || CLASS_HUE.warrior); // (1.3) the class's colour on its skills
      for (const s of ABILITY_SLOTS) {
        setIcon(this.slots[s].el, world.kit[s].icon || s);
        this.slots[s].up.setAttribute('aria-label', `Rank up ${world.kit[s].name}`);
      }
      for (const s of BORROW_SLOTS) setIcon(this.slots[s].el, (world.kit[s] && world.kit[s].icon) || 'borrow');
      for (const s of CLASS_SLOTS) if (world.kit[s] && !ENL_SLOTS.includes(s)) setIcon(this.slots[s].el, world.kit[s].icon || 'hero'); // (1.32); (2.69.0) X and C see to their own, below
    }
    this.updateDrawMeter(world); // (1.16.24) Wyrmshot's timing
    {
      // (1.14) a bossing form: its name and how long it has left over the bar; the Gale (Windrunner) on R
      const F = p.form;
      const bar = $('form-bar') || (() => {
        // (1.23) a crest, not a thin bar: a dial in the form's colour that drains round, the seconds left big in its middle,
        // the form's name beside it; the last three seconds it beats
        const b = document.createElement('div'); b.id = 'form-bar'; b.innerHTML = '<div class="fc-dial"></div><em></em><b></b>'; $('abilities').prepend(b);
        // (1.16) hover the form's name: what the form is and what each of its skills does
        b.addEventListener('mouseenter', () => {
          const f = this.lastWorld && this.lastWorld.player.form && FORMS[this.lastWorld.player.form.id];
          if (!f) return;
          const rows = Object.entries(f.kit).map(([k, d]) => `<div class="plus"><b><kbd>${slotKey(k) || d.key}</kbd> ${d.name}</b>: ${d.desc}</div>`).join('');
          this.tooltip.show(`<div class="tt-name">${f.name}</div><div>${f.blurb || ''}</div>${rows}`, b);
        });
        b.addEventListener('mouseleave', () => this.tooltip.hide());
        return b;
      })();
      this.lastWorld = world;
      bar.classList.toggle('hidden', !F);
      $('abilities').classList.toggle('formed', !!F);
      document.body.classList.toggle('form-on', !!F); // (2.51.2) the tips step up over the form's name: they were written across each other
      $('abilities').dataset.form = F ? F.id : '';
      if (F) {
        const name = (FORMS[F.id] && FORMS[F.id].name) || '';
        const fin = F.dur === Infinity || !(F.dur > 0);
        bar.querySelector('b').textContent = fin ? name : F.id === 'grovekeeper' && F.mech ? `${name} · bark ${Math.max(0, Math.round((100 * F.mech.hp) / Math.max(1, F.mech.max)))}%` : name; // (1.31) the Elder Treant's bark
        bar.querySelector('em').textContent = fin ? '∞' : `${Math.ceil(Math.max(0, F.t))}`;
        bar.style.setProperty('--k', fin ? 1 : Math.max(0, Math.min(1, F.t / F.dur)).toFixed(3));
        bar.classList.toggle('ending', !fin && F.t < 3);
      }
      this.barRows(world, p);
      if (world.cls === 'mender' || this.graceEl) { // a Mender's Grace (sim/mender.js): a gold ring filling round Q, bright when full
        const q = this.slots.q.el, g = this.graceEl || (this.graceEl = q.appendChild(Object.assign(document.createElement('i'), { className: 'grace-ring' }))), k = world.cls === 'mender' ? Math.min(1, (p.grace || 0) / MENDER.grace.max) : 0, v = k.toFixed(2);
        if (g.dataset.k !== v) { g.dataset.k = v; g.style.setProperty('--g', v); g.classList.toggle('on', k > 0.01); g.classList.toggle('full', k >= 0.995); }
      }
      const r = this.slots.r && this.slots.r.el;
      if (r) {
        const reso = 0; // (2.90.0: the Ley Mage's stars circle her; nothing fills Cataclysm)
        { const xs = this.slots.x && this.slots.x.el, n = p.spec === 'leymage' ? p.reso || 0 : -1; if (xs && this.starN !== n) { this.starN = n; xs.dataset.stars = n > 0 ? n : ''; xs.classList.toggle('stars-full', n >= LEY.max); } } // (2.90.0) how many Starfall would throw
        const gale = p.spec === 'windrunner' && !F ? Math.min(1, (p.gale || 0) / FORM.galeMax) : reso; // (28 Dec) and her dragon's Hunger, in ember
        r.style.setProperty('--gale', gale);
        r.classList.toggle('gale', gale > 0 || (p.spec === 'windrunner' && !F));
        r.classList.toggle('gale-full', gale >= 1);
        r.classList.toggle('frosty', false);
        { // (2.87.0) Ko Ko: "also make the gauge fill up more satifying": the Windrunner's turns as it fills, its four quarters light one by one, each with a note higher than the last, and it goes off when it is full
          const wind = p.spec === 'windrunner' && !F, q = wind ? Math.floor(gale * 4 + 1e-6) : 0; r.classList.toggle('windy', wind); r.dataset.gq = wind ? q : '';
          if (wind && this.galeQ != null && q > this.galeQ) { r.classList.remove('gale-pop'); void r.offsetWidth; r.classList.add('gale-pop'); if (this.onGale) this.onGale(q); } this.galeQ = wind ? q : null;
        }
        { const b = this.slots.b1 && this.slots.b1.el, hg = p.spec === 'sharpshooter' && !F ? Math.min(1, (p.hunger || 0) / DRAGON.hunger.max) : 0; if (b && this.hungerN !== hg) { this.hungerN = hg; b.style.setProperty('--gale', hg); b.classList.toggle('gale', hg > 0); b.classList.toggle('ember', hg > 0); b.classList.toggle('gale-full', hg >= 1); } } // (2.86.0) her dragon's Hunger is D's now
      }
    }
    for (const s of BORROW_SLOTS) {
      // (0.70) the borrowed skills: hidden until there is something to borrow
      const slot = this.slots[s];
      const def = world.kit[s];
      const may = world.borrowable ? world.borrowable().length > 0 : false;
      slot.el.classList.toggle('hidden', !may && !def);
      slot.el.classList.toggle('empty', !def);
      slot.el.classList.toggle('passive', !!(def && def.passive));
      slot.el.classList.toggle('empowered', !!(def && def.type === 'bloodoath' && (p.oathOn || p.oathT > 0)));
      this.setCooldown(slot, def && !def.passive ? p.cd[s] || 0 : 0, def && !def.passive ? world.abilityCooldown(s) : 0);
      slot.el.classList.toggle('auto', !!def && masteryAutoKind(def) && !(p.masteryAuto && p.masteryAuto[s] === false)); // (1.35) it casts itself
      slot.el.classList.toggle('switched-off', !!def && (def.passive || masteryAutoKind(def)) && !!(p.masteryAuto && p.masteryAuto[s] === false)); // (1.54) switched off by its key: plainly so
    }
    const enlLink = world.enlLinkReady ? world.enlLinkReady() : false; // (1.75) C's "with X" is ready
    for (const s of CLASS_SLOTS) {
      // (1.32) the class skills: on the bar from level 1, locked, so the next skill is always in sight
      const slot = this.slots[s];
      const def = world.kit[s];
      if (ENL_SLOTS.includes(s)) {
        // (1.75) X and C: a kept place until its Enlightenment is earned
        const n = s === 'en1' ? 1 : 2, open = !!def && (enlightOf(p) >= n || !!world.practice), ic = open ? def.icon || 'hero' : 'subclass';
        if (slot.enlIcon !== ic) { slot.enlIcon = ic; setIcon(slot.el, ic); }
        slot.el.classList.toggle('hidden', false);
        slot.el.classList.toggle('vacant', !open);
        slot.el.classList.toggle('empty', !open);
        slot.el.classList.toggle('combo', open && s === 'en2' && enlLink && !(p.cd[s] > 0));
        if (s === 'en1') { const g = p.xGuardT > 0 ? p.xGuardT : 0; if (g > (slot.guardN || 0)) slot.guardOf = g; if (g !== (slot.guardN || 0)) { slot.guardN = g; slot.el.classList.toggle('guarding', g > 0); slot.el.style.setProperty('--guard', g > 0 ? (g / slot.guardOf).toFixed(3) : 0); } } // (2.63.0) untouchable, and for how long. (2.84.5) a ring of light running out round the picture: the big number over it was "ugly" (Ko Ko)
        if (!open) { slot.el.classList.add('locked'); slot.lock.textContent = p.level < ENLIGHTEN[n - 1].level ? 'Lv ' + ENLIGHTEN[n - 1].level : ENLIGHTEN[n - 1].numeral; this.setCooldown(slot, 0, 1); continue; }
      }
      slot.el.classList.toggle('hidden', !def);
      // (1.74.28) a subclass skill's cell before there is a subclass: a kept place with its own mark, not a borrowed picture
      if (BOOK_SLOTS.includes(s)) {
        const vac = !def;
        if (vac !== !!slot.vacant) { slot.vacant = vac; setIcon(slot.el, vac ? 'subclass' : (def.icon || 'hero')); }
        slot.el.classList.toggle('vacant', vac);
        if (vac) slot.lock.textContent = BOOK_LEVELS[s] ? 'Lv ' + BOOK_LEVELS[s] : '';
      }
      if (!def) continue;
      slot.el.classList.toggle('passive', !!def.passive);
      { const kd = world.kit && world.kit[s]; slot.el.classList.toggle('recast', !!((p.sigRe && p.sigRe.slot === s) || (p.gun && p.gun.slot === s) || (p.powder && p.powder.slot === s) || (p.fly && p.fly.slot === s) || (p.well && p.well.slot === s) || (p.briar && p.briar.slot === s) || (p.pod && p.pod.slot === s) || (p.flush && p.flush.slot === s && world.time < p.flush.until) || (p.dline && p.dline.slot === s && world.time < p.dline.until) || (p.reroll && p.reroll.slot === s && world.time <= p.reroll.until))); }
      { const fu = p.spec && followOf(p.spec, s); slot.el.classList.toggle('follow', !!(fu && p.fuPrev && p.fuPrev.slot === fu.after && world.time - p.fuPrev.at <= (fu.within || FOLLOW.window) && !(p.cd[s] > 0))); } // (1.72) its follow-up is open: press it now // (1.44) or the next link of a chain is open // (1.36) press again: the wheel bursts, the walker surfaces
      if (!ENL_SLOTS.includes(s)) slot.el.classList.toggle('combo', comboNow === s); // (1.74.38) the combo's next key
      const locked = !world.abilityUnlocked(s);
      slot.el.classList.toggle('locked', locked);
      { const can = locked && this.canLearn(world, def); slot.el.classList.toggle('unlearnt', locked && !!def.treeLocked); slot.el.classList.toggle('can-learn', can); } // (2.57.1) "LEARN LEARN LEARN" ran together along the bar: a gold plus while there is a point for it, else its picture, dimmed
      if (locked) slot.lock.textContent = def.treeLocked ? (p.level < (def.unlock || 0) ? 'Lv ' + def.unlock : this.canLearn(world, def) ? '+' : '') : JOB1.slots.includes(s) && !p.job1 && p.level >= JOB1.level ? 'Job' : 'Lv ' + def.unlock; // (1.91) at the level, it waits on the First Job
      this.setCooldown(slot, locked ? 0 : p.cd[s] || 0, world.abilityCooldown(s));
    }
    for (const sk of ['fifth', 'lib']) { // (skills rework) the 5th Job's skill; (stage 7) the Eternal weapon's
      const slot = this.slots[sk], def = world.kit[sk], open = !!def && world.abilityUnlocked(sk);
      slot.el.classList.toggle('hidden', !open);
      if (open) {
        if (slot.icon !== def.icon) { slot.icon = def.icon; setIcon(slot.el, def.icon || 'hero'); slot.el.style.setProperty('--fifth', '#' + (def.color || 0xffd24a).toString(16).padStart(6, '0')); }
        this.setCooldown(slot, p.cd[sk] || 0, world.abilityCooldown(sk));
        slot.el.classList.toggle('ready', !(p.cd[sk] > 0));
      }
    }
    // (2.80.0) the Bulwark, just after Q: the key wears what it would come out as, its name over it, and a bar that runs down with the moment (sim/shieldwork.js). Nothing to remember: press what is lit
    if (world.comboOf) for (const s of COMBO_SLOTS) {
      const slot = this.slots[s]; if (!slot) continue;
      const free = world.litFree(), C = world.kit[s] && world.abilityUnlocked(s) && (free || !(p.cd[s] > 0)) ? world.comboOf(s) : null; if (C && free && p.cd[s] > 0) this.setCooldown(slot, 0, 1); // (2.112.0) lit is ready
      if (C !== (slot.sw || null) || (C && slot.swKit !== world.kit)) { // (the kit made again, as a Limit Break does, puts the plain picture back)
        slot.sw = C; slot.swKit = world.kit; setIcon(slot.el, C ? C.icon : world.kit[s] ? world.kit[s].icon || 'hero' : 'hero'); slot.el.classList.toggle('swk', !!C);
        if (C) slot.el.dataset.sw = C.name; else delete slot.el.dataset.sw;
        if (C && C.beats && this.onLit) this.onLit(p.spec, s); // (2.104.0) the first time, its lesson (main.js)
      }
      if (C) slot.el.style.setProperty('--sw', (p.spec === 'berserker' && p.spin ? Math.min(1, (p.spin.left * p.spin.tick) / COMBO_RULE.berserker.win) : C.beats ? Math.max(0, Math.min(1, ((p.cwT || 0) - world.time) / COMBO_RULE[p.spec].win)) : p.spec !== 'berserker' && p.swT > world.time ? Math.min(1, (p.swT - world.time) / COMBO_RULE[p.spec].win) : 1).toFixed(2));
    }
    // (2.80.0) Ko Ko: "in limit break the skills that are changed should have a glow on the skill icons": for every path, the keys its Limit Break has changed
    if (this.keptFor !== p.spec) { this.keptFor = p.spec; const K = p.spec && FORMS[p.spec] && FORMS[p.spec].kit; for (const k in K || {}) if (K[k] && K[k].icon) keepIcon(K[k].icon); } // (2.106.0) the Limit Break's own keys, ready before it is
    { const F = p.form && FORMS[p.form.id], own = F && F.kit; for (const s in this.slots) { const slot = this.slots[s], on = !!(own && own[s] && world.kit[s]) || !!(p.form && p.form.id === p.spec && comboSet(p)[s]); if (slot && slot.el && !!slot.lb !== on) { slot.lb = on; slot.el.classList.toggle('lb', on); } } }
    let canRank = false;
    // (1.74.26) Ko Ko: "skills affected by job advancements should also be differentiated (With relevant info in the
    // description)": a skill the hero's Job Advancement remakes wears the job's colour on the bar (when it is on)
    const jobNow = world.jobOn ? world.jobOn() : null, jobSlots = jobNow ? jobPerkSlots(jobNow) : null;
    for (const s of ABILITY_SLOTS) {
      const slot = this.slots[s];
      const def = world.kit[s];
      const locked = !world.abilityUnlocked(s);
      slot.el.classList.toggle('locked', locked);
      { const jb = !!(jobSlots && jobSlots.has(s)); slot.el.classList.toggle('job', jb); if (jb) slot.el.style.setProperty('--job', '#' + JOBS[jobNow].color.toString(16).padStart(6, '0')); }
      slot.el.classList.toggle('passive', !!def.passive && !locked && !(def.name === 'Hurricane' && world.player.spec === 'windrunner') /* (2.87.0) his storm is pressed, when the Gale is full */); // (0.60.2) always on: nothing to press
      { const can = !!(locked && def.treeLocked && p.skillPoints > 0); slot.el.classList.toggle('unlearnt', locked && !!def.treeLocked); slot.el.classList.toggle('can-learn', can); } // (2.57.1) "LEARN LEARN LEARN" ran together along the bar: a gold plus while there is a point for it, else its picture, dimmed
      if (locked) slot.lock.textContent = def.treeLocked ? (p.level < (def.unlock || 0) ? 'Lv ' + def.unlock : p.skillPoints > 0 ? '+' : '') : JOB1.slots.includes(s) && !p.job1 && p.level >= JOB1.level ? 'Job' : 'Lv ' + def.unlock; // (1.91) at the level, it waits on the First Job
      this.setCooldown(slot, locked ? 0 : p.cd[s], world.abilityCooldown(s));
      if (s === 'q') { // (2.7.0) Q's string (sim/qstring.js). (2.68.0) Ko Ko: "the q icons do not correctly indicate what version of the skill is going to be thrown next": the key wears the picture of the blow that comes next, and three bars across its top say which it is, the next one running down as its window does
        const fs = !!(p.form && def.steps && def.steps.length === 3), fn = fs && p.combo && p.combo.slot === 'q' ? p.combo.n : 0; // (2.91.0) a form's own three blows (the Phoenix, the Frostblade)
        const on = !locked && (fs || !!def.qStep), step = on ? (fs ? fn + 1 : def.qStep) : 0;
        let pips = slot.qpips;
        if (!pips && on) { pips = slot.qpips = document.createElement('span'); pips.className = 'qpips'; pips.innerHTML = '<i></i><i></i><i></i>'; slot.el.appendChild(pips); }
        if (pips) {
          const left = fs ? (fn ? Math.max(0, Math.min(1, (p.combo.until - world.time) / (def.reset || 2.5))) : 1) : p.qs ? Math.max(0, Math.min(1, (p.qs.until - world.time) / QSTR.window)) : 1, k = `${step}:${Math.round(left * 24)}`;
          if (pips.dataset.k !== k) {
            pips.dataset.k = k;
            if (pips.dataset.step !== String(step)) { pips.dataset.step = String(step); pips.hidden = !on; [...pips.children].forEach((c, i) => { c.className = i < step - 1 ? 'done' : i === step - 1 ? (step === 3 ? 'next fin' : 'next') : ''; }); slot.el.classList.toggle('qs-fin', step === 3); if (step > 1) { replay(slot.el, 'qs-turn'); } }
            pips.style.setProperty('--left', left.toFixed(3));
          }
        }
        const ic = (fs && def.steps[fn].icon) || def.icon || 'hero'; if (on || slot.qIcon) { if (slot.qIcon !== ic) { slot.qIcon = ic; setIcon(slot.el, ic); } if (!on) slot.qIcon = null; }
      }
      { // (1.76) its Awakening: a thin bar filling with the feat, then the skill is marked awakened for good
        const W = p.spec && AWAKEN[p.spec] && AWAKEN[p.spec][s], need = FEAT[s] ? FEAT[s].n : 0, n = W ? awakenCount(p, p.spec, s) : 0;
        const on = !!W && !!(world.awakenOn && world.awakenOn(s)), k = 0; void n; void need; // (2.13.4) no feat bar: it comes with its job
        if (!slot.awk) { slot.awk = document.createElement('div'); slot.awk.className = 'awk'; slot.awk.appendChild(document.createElement('i')); slot.el.appendChild(slot.awk); }
        const key = W ? (on ? 'on' : (k * 100).toFixed(1)) : '';
        if (slot.awkKey !== key) { slot.awkKey = key; slot.awk.style.display = W && !on && n > 0 ? '' : 'none'; slot.awk.firstChild.style.width = `${(k * 100).toFixed(1)}%`; slot.el.classList.toggle('awakened', on); }
      }
      // Glows while pressing the key again does something (swap with a Shadow, shatter the orb).
      const me = p.id || 0;
      const again = (s === 'e' && world.mods.shadowStep && (world.shadows || []).some((x) => x.pid === me && x.src === 'e' && !x.swapped))
        || (def.type === 'orb' && world.projectiles.some((pr) => pr.kind === 'orb' && (pr.pid ?? 0) === me));
      // (1.14.2) Cast Shadow: while your shadow stands, W trades places with it; the slot says so
      const swapNow = def.type === 'shadowcast' && (world.shadows || []).some((x) => x.pid === (world.selfPid != null ? world.selfPid : me) && x.src === 'cast' && x.swappable);
      slot.el.classList.toggle('recast', !!again || swapNow);
      slot.el.classList.toggle('swap-now', swapNow);
      { const fu = p.spec && followOf(p.spec, s); slot.el.classList.toggle('follow', !!(fu && !locked && p.fuPrev && p.fuPrev.slot === fu.after && world.time - p.fuPrev.at <= (fu.within || FOLLOW.window) && !(p.cd[s] > 0))); } // (1.72) its follow-up is open: press it now
      slot.el.classList.toggle('combo', comboNow === s && !locked); // (1.74.38) the combo's next key
      slot.el.classList.toggle('form-rest', s === 'r' && p.formRestT > 0 && !p.form); // (1.14.2)
      slot.el.classList.toggle('sealed', p.sealT > 0 && p.sealSlot === s); // (0.54) a Primordial took it for a while
      slot.el.classList.toggle('empowered', (p.empowerT > 0 && s !== 'e' && !locked) || (s === 'r' && !!p.frenzyOn)); // Nightstep: the next ability hits harder; (0.71.2) Crimson Oath on
      // Reckoning (Bulwark): stacks for the next Whirlwind, shown on W.
      // (2.42.0) Eclipse (Shadowdancer): how many shadows are standing to be called in; it lights at three.
      const shades = def.sig === 'eclipse' ? (world.shadows || []).filter((x) => x.pid === (world.selfPid != null ? world.selfPid : me) && !String(x.src).startsWith('umbral')).length : 0;
      if (def.sig === 'eclipse') slot.el.classList.toggle('empowered', shades >= 3 && !locked && !(p.cd[s] > 0));
      const stacks = s === 'w' && p.reck > 0 ? String(p.reck) : shades > 0 ? String(shades) : '';
      if ((slot.el.dataset.stacks || '') !== stacks) {
        if (stacks) slot.el.dataset.stacks = stacks;
        else delete slot.el.dataset.stacks;
      }
      const rank = p.ranks[s];
      if (rank !== slot.rank) {
        slot.rank = rank;
        slot.pips.innerHTML = rankPips(rank);
        slot.el.classList.toggle('beyond-rank', rank > CONFIG.MAX_RANK); // (1.8)
      }
      const beyondUp = !(world.tree && world.tree()) /* (2.56.0) the skill page has no Beyond ranks: every hero past 100 was told of points with nowhere to go */ && 'qwer'.includes(s) && rank >= CONFIG.MAX_RANK && rank < CONFIG.MAX_RANK + CONFIG.BEYOND.ranks && (p.beyondPts || 0) > 0; // (1.8)
      const show = ((p.skillPoints > 0 && rank < CONFIG.MAX_RANK) || beyondUp) && !locked; // (0.92) the Seraph is not ranked
      slot.up.classList.toggle('hidden', !show);
      canRank = canRank || show;
    }
    const pts = p.skillPoints > 0 && Object.keys(p.ranks).some((k) => p.ranks[k] < CONFIG.MAX_RANK) ? `${p.skillPoints} skill point${p.skillPoints === 1 ? '' : 's'}` : `${p.beyondPts} Beyond point${p.beyondPts === 1 ? '' : 's'}`; // (1.8)
    const note = canRank && !(this.calm && world.newSkillsWaiting && world.newSkillsWaiting()) /* (2.113.1) the thought over their head says it */ ? (world.tree && world.tree() ? `${pts}: open Skills (L)` /* (skills rework) */ : `${pts} · Shift or Alt + ${ABILITY_SLOTS.map((k) => slotKey(k)).join(' ')}`) : '';
    if (note !== this.lastNote) {
      this.lastNote = note;
      $('sp-note').textContent = note;
      $('sp-note').classList.toggle('hidden', !note);
    }
    document.body.classList.toggle('timestop', (world.stopT || 0) > 0); // (1.8) the world holds still
    { // (2.62.0) V: Dimension Step, its cooldown on its own picture as any skill's (it was a long bar over the skills), or an event's Surge
      const v = this.slots.step, surge = !!(world.surgeOn && world.surgeOn()), open = world.limitOpen ? world.limitOpen() : false, icon = surge ? 'surge' : 'dimension_step';
      if (v.iconNow !== icon) { v.iconNow = icon; setIcon(v.el, icon); }
      v.el.classList.toggle('empty', !open && !surge);
      v.el.classList.toggle('secret', !open && !surge);
      v.el.classList.toggle('surge', surge);
      const S = open && !surge ? stillPoints(world).find((q) => q.pid === (world.selfPid ?? (world.cur && world.cur.pid) ?? 0)) : null, echo = open && !surge && stepModeOf(p) === 'echo';
      const k = surge ? Math.max(0, Math.min(1, p.surgeFill ?? 1)) * ((p.surgeAt || 0) > (world.time || 0) ? 0 : 1) : 0;
      v.el.classList.toggle('active', !!S);
      v.el.classList.toggle('echo', echo);
      v.el.classList.toggle('ready', surge ? k >= 1 : !echo && open && !S && (p.limit || 0) >= 100);
      if (surge) { this.setCooldown(v, 0, 1); v.cd.style.setProperty('--cd', (1 - k).toFixed(3)); const t = k >= 1 ? '' : `${Math.floor(k * 100)}%`; if (v.last !== t) { v.num.textContent = t; v.last = t; } v.el.classList.toggle('cooling', k < 1); }
      else if (echo) { this.setCooldown(v, 0, 1); v.cd.style.setProperty('--cd', Math.min(1, (p.echoT || 0) / echoSecs(p.stepLv)).toFixed(3)); } // (its few seconds, without a number: there is nothing to wait for)
      else this.setCooldown(v, open && world.stepLeft ? world.stepLeft(p) : 0, world.stepCd ? world.stepCd() : 1);
      const word = !open || surge ? '' : echo ? 'Echo' : 'Still'; if (v.word !== word) { v.word = word; v.el.dataset.mode = word; }
    }
    const ps = this.slots.parry;
    // (1.74.28) Ko Ko: "why is my parry skill flashing faintly and rapidly": with no form, guardF was undefined, so this
    // was toggle('active', undefined), which flips the class every frame instead of setting it. Always a true or false now.
    ps.el.classList.toggle('active', p.parryT > 0);
    this.setCooldown(ps, p.parryT > 0 ? 0 : p.parryCd, world.parry.cooldown);
    { // (1.100) the potion slots: one number each, the potions of that key's kind you carry
      const draught = world.draughtMode();
      for (const [key, kind, cdKey] of [['potion', 'hp', 'potionCd'], ['mana', 'mp', 'manaCd']]) {
        const pot = this.slots[key];
        const hide = draught && kind === 'mp';
        if (pot.hid !== hide) { pot.hid = hide; pot.el.classList.toggle('hidden', hide); }
        if (hide) continue;
        const id = draught ? null : slotKind(p, kind), n = draught ? p.potions : id ? useCount(p, id) : 0;
        if (pot.n !== n) { pot.n = n; pot.count.textContent = n; }
        const hue = id ? USE[id].color : '';
        if (pot.hue !== hue) { pot.hue = hue; if (hue) pot.el.style.setProperty('--hue', hue); else pot.el.style.removeProperty('--hue'); }
        const cd = p[cdKey] || 0;
        this.setCooldown(pot, n > 0 ? cd : 0, cd > CONFIG.POTION_COOLDOWN ? CONFIG.POTION_COOLDOWN_BOSS : CONFIG.POTION_COOLDOWN);
        pot.el.style.opacity = n > 0 ? 1 : 0.4;
      }
    }

    // Augments taken this run
    const key = world.augments.join(',');
    if (key !== this.augmentKey) {
      this.augmentKey = key;
      const list = $('augment-list');
      list.innerHTML = '';
      for (const id of world.augments) {
        const a = AUGMENTS[id];
        if (!a) continue; // (0.61.1) one since retired
        const chip = document.createElement('div');
        chip.className = 'aug-chip' + (a.tier === 2 ? ' strong' : '');
        chip.innerHTML = `${svg(world.kit[a.slot]?.icon || a.slot)}<span>${a.name}</span>`;
        chip.addEventListener('mouseenter', () => this.tooltip.show(`<div class="tt-name">${a.name}</div><div>${a.desc}</div>`, chip));
        chip.addEventListener('mouseleave', () => this.tooltip.hide());
        list.appendChild(chip);
      }
    }

    // Wave status
    const w = world.wave;
    let sub = '';
    const zone = world.mode === 'explore' ? world.zone() : null;
    const label = zone ? zone.name : `Wave ${w.phase === 'intermission' ? w.n + 1 : w.n}`;
    if (label !== this.lastLabel) {
      $('wave-label').textContent = label;
      this.lastLabel = label;
    }
    if (zone) {
      sub = p.dead ? 'knocked out' : zone.sub;
    } else if (w.phase === 'intermission') {
      const nk = this.nextWaveKeyName || 'Enter'; // (0.62.2) the key chosen in the menu
      sub = world.offer ? 'choose an augment' : world.ring && world.ring.hold ? `H to take your spoils home, ${nk} to push on` : `starts in ${Math.max(0, Math.ceil(w.timer))}s · press ${nk} to skip the wait`;
    } else {
      const left = world.remaining;
      sub = `${left} ${left === 1 ? 'enemy' : 'enemies'} left`;
    }
    if (!zone && world.ring && world.mode === 'arena') {
      // (0.59) the run's spoils, and how much of them is safe
      const r = world.ring;
      sub += ` · spoils ${ringText(r, ringWhole(r.pot))}`; // (0.61.1) all of it comes home, however the run ends
    }
    if (sub !== this.lastSub) {
      $('wave-sub').textContent = sub;
      this.lastSub = sub;
    }

    // World events (0.31): what is going on and how long is left.
    const hv = world.mode === 'explore' ? world.happening : null;
    let et = '';
    // (1.11.5) "hold V" only where the surge reaches; further off, how far to go
    const holdV = !hv || !world.surgeOn || world.surgeOn() ? 'hold V' : `get closer (${Math.max(0, Math.round(Math.hypot(world.player.x - hv.x, world.player.z - hv.z) - (hv.r || 8) - 30))} m), then hold V`;
    let warnEv = false;
    if (hv && hv.kind === 'breach') {
      // (1.9.1) an Unbound Breach: waiting, or how much of it has fallen and how long is left; (1.9.47) fifteen seconds
      if (hv.state === 'waiting') et = `An Unbound Breach (level ${hv.lv}): stand at it to start (${Math.ceil(hv.t)} s)`;
      else {
        warnEv = hv.t < 5;
        et = `Breach level ${hv.lv}: ${Math.floor((hv.seal || 0) * 100)}% cut down${hv.captain === 1 ? (hv.lv % 10 === 0 ? ' · the Warlord' : ' · the Captain') : ''} · ${Math.ceil(hv.t)} s · ${holdV}`;
      }
    } else if (hv && hv.kind === 'rune') { et = ''; } // (2.84.2) its own card: runeCard
    else if (hv && hv.kind === 'hunt') {
      if (hv.state === 'waiting') et = `A Bounty Hunt portal: step into it to start (${Math.ceil(hv.t)} s)`;
      else { warnEv = hv.t < 5; et = `Bounty Hunt: ${Math.floor((hv.seal || 0) * 100)}% cut down · ${Math.ceil(hv.t)} s · ${holdV}`; }
    } else if (hv && hv.kind === 'meteor') et = hv.state === 'falling' ? 'A meteor is falling: be there when it lands' : `Meteor: ${Math.floor((hv.seal || 0) * 100)}% cut down · ${Math.ceil(hv.t)} s · ${holdV}`;
    else if (hv && hv.kind === 'shrine') {
      if (hv.state === 'waiting') et = `A shrine has woken: stand in its ring to start (${Math.ceil(hv.t)} s)`;
      else {
        warnEv = hv.t < 5;
        et = `Shrine: ${Math.floor((hv.seal || 0) * 100)}% cut down · ${Math.ceil(hv.t)} s · ${holdV}`;
      }
    }
    if (world.mode === 'explore' && !et && !(world.player.runeLeft > 0) && !(world.player.emberLeft > 0) && world.player.luckLeft > 0) et = `Lucky Star: half again as many drops, ${Math.floor(world.player.luckLeft / 60)}:${String(Math.floor(world.player.luckLeft % 60)).padStart(2, '0')}`; // (2.53.0)
    if (world.mode === 'explore' && !et && !(world.player.runeLeft > 0) && world.player.emberLeft > 0) et = `Ember Draught: 50% more EXP, ${Math.floor(world.player.emberLeft / 60)}:${String(Math.floor(world.player.emberLeft % 60)).padStart(2, '0')}`; // (2.38.0)
    this.runeCard(world, hv);
    if (world.mode === 'explore' && world.merchant && !et) et = `A travelling merchant is here for ${Math.ceil(world.merchant.left / 60)} more minute${world.merchant.left > 60 ? 's' : ''}`;
    // (2.21.0) a Spirit Realm run: its clock, in the line everyone in the run reads (and red in its last minute)
    const realmRun = world.mode === 'explore' && world.delve && world.delve.realm && world.map && world.map.id === 'delve' ? world.delve : null;
    if (realmRun && realmRun.floor) { // (2.107.0) a floor has a clock and a gauge of its own (ui/floors.js)
      et = '';
    } else if (realmRun) {
      const left = Math.max(0, Math.ceil((realmRun.limit || 300) - (realmRun.clock || 0)));
      et = realmRun.state === 'done' ? ((realmRun.clock || 0) < (realmRun.limit || 300) ? 'The Spirit Realm · cleared. The tear leads back.' : 'The Spirit Realm · the blade sleeps. The tear leads back.') : `The Spirit Realm · depth ${realmRun.tier} · hall ${Math.min(realmRun.rooms, realmRun.room + 1)} of ${realmRun.rooms} · ${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;
      warnEv = realmRun.state !== 'done' && left <= 60;
    }
    if (et !== this.lastEvText) {
      this.lastEvText = et;
      $('event-text').textContent = et;
      $('event-box').classList.toggle('hidden', !et);
    }
    $('event-box').classList.toggle('warn', warnEv);

    // the Spirit Realm's clock
    $('rift-box').classList.toggle('hidden', !realmRun || !!realmRun.floor);
    if (realmRun) { // (2.21.0) a bar emptying with the clock
      $('rift-fill').style.transform = `scaleX(${realmRun.state === 'done' ? 0 : Math.max(0, 1 - (realmRun.clock || 0) / Math.max(1, realmRun.limit || 300))})`;
      $('rift-box').classList.toggle('late', realmRun.state !== 'done' && (realmRun.limit || 300) - (realmRun.clock || 0) <= 60);
    }

    // Boss bar
    // (2.15.4) Ko Ko: "enemies with much larger hp pool or important rare spawns should have a boss fight hp bar to make small
    // drops in hp look more significant": a collection's foe with a great health pool, a Rare or an elite, near and fought
    const P0 = world.player, nearFought = (e) => !e.dead && (e.aggro || e.hp < e.maxHp) && Math.hypot(e.x - P0.x, e.z - P0.z) < 26;
    const boss = world.enemies.find((e) => e.def.boss && !e.dead) || world.enemies.find((e) => e.wyrmId && !e.dead) || world.enemies.find((e) => e.def.dummy && !e.dead && e.meter)
      || world.enemies.find((e) => e.bigBar && nearFought(e)) || world.enemies.find((e) => (e.rare || e.elite) && !e.ally && nearFought(e)); // (1.15) the training dummy, while you hit it; (1.65) a wild wyrm is a boss's size and has a boss's bar
    $('boss-box').classList.toggle('hidden', !boss);
    if (!boss) document.body.classList.remove('boss-shift'); // (2.16.8)
    $('boss-box').classList.toggle('nightmare', !!(boss && boss.nightmare)); // (1.9)
    { // (2.39.0) the dance it is in the middle of, by its name (sim/dance.js), and what it asks of you if that cannot be seen
      const D = this.danceNow, on = !!(D && boss && D.id === boss.id && performance.now() < D.until), key = on ? D.n : 0;
      if (key !== this.lastDanceKey) { this.lastDanceKey = key; const el = $('boss-dance'); el.classList.toggle('hidden', !on); if (on) { el.textContent = D.title; el.style.animation = 'none'; void el.offsetWidth; el.style.animation = ''; } }
    }
    if (boss) {
      const fin = !!boss.def.final;
      const phase = boss.phase || 1;
      const fk = fin + ':' + phase;
      if (fk !== this.lastFinal) {
        this.lastFinal = fk;
        const box = $('boss-box');
        box.classList.toggle('final', fin);
        box.classList.toggle('phase-2', fin && phase === 2);
        box.classList.toggle('phase-3', fin && phase === 3);
        $('boss-title').textContent = fin ? boss.def.title || '' : '';
        $('boss-phase').textContent = fin ? ['', 'Phase one', 'Phase two · stars fall', 'Phase three · it pulls you in'][phase] : '';
      }
      // (0.71) a Granted in Caelum: a hundred bars, counting down (x100 ... x1)
      const bars = boss.bars || boss.hpBars || boss.bigBar || (boss.def.granted && world.map && CAELUM.maps[world.map.id] ? CAELUM.bossBars : 0); // (1.9.29) Nightmare's hundred too; (2.15.4) a collection's great foe
      let frac = Math.max(0, boss.hp / boss.maxHp);
      const box = $('boss-box');
      if (bars > 1) {
        const per = boss.maxHp / bars;
        const n = Math.max(1, Math.ceil(boss.hp / per - 1e-9));
        frac = Math.max(0, Math.min(1, (boss.hp - (n - 1) * per) / per));
        if (n !== this.lastBars) {
          this.lastBars = n;
          $('boss-bars').textContent = `×${n}`;
          box.dataset.bar = String(n % 4); // the colour turns each bar
        }
      } else if (this.lastBars) {
        this.lastBars = 0;
        $('boss-bars').textContent = '';
        delete box.dataset.bar;
      }
      box.classList.toggle('stacked', bars > 1);
      // (1.9.30) short of a Depth's Ember, every blow is 1: say it here, where the bar won't move
      if (boss.ember && !boss.def.final) {
        const sc = emberScale(world.ember ? world.ember() : emberOf(world.player.rebirth), boss.ember);
        const msg = sc.one ? `Your Resonance is too low here (${boss.ember} asked): every blow lands as 1` : '';
        if (msg !== this.lastEmberMsg) { this.lastEmberMsg = msg; $('boss-phase').textContent = msg; }
      } else if (this.lastEmberMsg) { this.lastEmberMsg = ''; $('boss-phase').textContent = ''; }
      // (2.16.8) phase bars: a bar a phase (sim/bossing.js); the bar in play is the one drawn, its phases as pills under it
      const pb = bars > 1 ? 1 : boss.pb || 1;
      let ph = 1;
      if (pb > 1) {
        ph = Math.max(1, Math.min(pb, boss.ph || barOf(boss.hp, boss.maxHp, pb)));
        const per = boss.maxHp / pb, lo = (pb - ph) * per;
        frac = Math.max(0, Math.min(1, (boss.hp - lo) / per));
        const sk = `${boss.id}:${pb}:${ph}`;
        if (sk !== this.lastPh) {
          this.lastPh = sk;
          let h = '';
          for (let i = 1; i <= pb; i++) h += `<i class="${i < ph ? (this.skipped && this.skipped.has(`${boss.id}:${i}`) ? 'skip' : 'gone') : i === ph ? 'now' : 'full'}"><b></b></i>`;
          $('boss-pbars').innerHTML = h;
          box.dataset.ph = String(ph);
        }
        const nowPill = $('boss-pbars').querySelector('i.now b');
        if (nowPill) nowPill.style.transform = `scaleX(${frac})`;
      } else if (this.lastPh) { this.lastPh = ''; delete box.dataset.ph; }
      $('boss-pbars').classList.toggle('hidden', pb < 2);
      $('boss-shiftmark').classList.toggle('hidden', !(pb > 1 && ph < pb));
      const shifting = boss.shiftT > 0;
      box.classList.toggle('shifting', shifting);
      document.body.classList.toggle('boss-shift', shifting);
      $('boss-shift').classList.toggle('hidden', !shifting);
      if (shifting) {
        $('boss-shift-fill').style.transform = `scaleX(${Math.max(0, Math.min(1, 1 - boss.shiftT / PHASES.dur))})`;
        const tx = `Changing to phase ${boss.shiftTo}: break its next bar before it's done and that phase is skipped`;
        if (tx !== this.lastShiftTx) { this.lastShiftTx = tx; $('boss-shift-t').textContent = tx; }
      }
      // (2.16.8) satisfying to watch: a chunk of what you just took trails behind the fill and drains after it; a big
      // blow flashes the bar; how much is left, in numbers
      const gk = `${boss.id}:${bars > 1 ? this.lastBars : ph}`, now = performance.now();
      const G = this.ghost && this.ghost.k === gk ? this.ghost : (this.ghost = { k: gk, v: frac, at: 0, last: frac, f: now });
      if (frac < G.last - 0.012) {
        const bar = $('boss-bar');
        replay(bar, 'hit');
        clearTimeout(this.hitT); this.hitT = setTimeout(() => bar.classList.remove('hit'), 160);
      }
      // (2.77.4) Ko Ko: "the gold bar ... does not catch up to it's hp fast enough, and just hangs there for too long": it waited while blows kept coming, and they never stop.
      // Now a chunk shows for an eighth of a second and then runs down, blows or none, by the clock and not by the frame.
      const gdt = Math.min(0.1, (now - G.f) / 1000); G.f = now;
      if (frac >= G.v - 0.001) { G.v = frac; G.at = 0; } else { if (!G.at) G.at = now; if (now - G.at > 125) G.v = Math.max(frac, G.v - Math.max(gdt * 0.12, (G.v - frac) * (1 - Math.exp(-gdt * 11)))); }
      G.last = frac;
      $('boss-ghost').style.transform = `scaleX(${G.v})`;
      const pct = `${Math.max(0, Math.ceil(frac * 100 - 1e-9))}%`;
      if (pct !== this.lastPct) { this.lastPct = pct; $('boss-pct').textContent = pct; }
      $('boss-fill').style.transform = `scaleX(${frac})`;
      { // (skills rework) a Boss Hall fight's thirty minutes, running down (sim/bosshall.js BOSS_TIME)
        const M = world.map && MAPS[world.map.id], own = M && !M.hall ? world.player.roomRun : null /* (2.77.4) any boss's own room */, run = own || world.player.hallRun, on = !!(run && run.until > 0 && M && (own ? own.map === world.map.id : M.hall === run.id));
        const left = on ? Math.max(0, Math.ceil(run.until - world.time)) : 0, txt = on ? `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}` : '';
        if (txt !== this.lastClock) {
          this.lastClock = txt;
          const c = $('boss-clock');
          c.classList.toggle('hidden', !on);
          if (on) { $('boss-clock-t').textContent = txt; c.classList.toggle('low', left <= 300); c.classList.toggle('last', left <= 60); c.setAttribute('aria-label', `${Math.floor(left / 60)} minutes ${left % 60} seconds left`); }
        }
      }
      const pk = boss.id + ':' + boss.posture + ':' + boss.state + ':' + (boss.lairDiff || boss.hallDiff || ''); // (2.15.4) and which one (a Rare's bar after a boss's)
      if (pk !== this.lastPosture) {
        this.lastPosture = pk;
        let html = '';
        for (let i = 0; i < (boss.def.dummy ? 0 : Math.min(12, boss.def.poise || 0)); i++) html += `<i class="${i < boss.posture || boss.state === 'stunned' ? 'on' : ''}"></i>`; // (1.16.2) none on the dummy, and never more than fit
        $('boss-posture').innerHTML = html;
        const wy = boss.wyrmId && WYRM_BY_ID[boss.wyrmId];
        const bname = wy ? `Wild ${wy.name} · ${WYRM_RARITY[wy.rarity]} wyrm` : boss.remnant ? remnantName(boss.def) : boss.name || (boss.rare && boss.troveSize ? boss.rare /* (2.107.2) one with a name of its own: a field boss, whoever waits on a floor */ : boss.rare ? `Rare ${boss.def.name}` : boss.elite ? `Elite ${boss.def.name}` : boss.def.name); // a Remnant (0.29); (2.15.4) a collection foe's own name, a Rare's or an elite's
        const dif = boss.lairDiff || boss.hallDiff, dn = $('boss-diff'); if (dn) { const D = dif && dif !== 'normal' && BOSS_DIFF[dif]; dn.textContent = D ? D.name : ''; dn.style.background = D ? D.colour : ''; } // (2.107.0)
        $('boss-name').textContent = boss.state === 'stunned' ? (wy ? `${bname} · spent: catch it now` : `${bname} — guard broken`) : bname;
      }
    }

    this.updateBossing(world, boss); // (2.16.0)
    this.updateGauntlet(world); // (2.16.0)
    this.updateBossMeter(world, boss);
    this.updateEnemyBars(world, renderer);
    this.updateAllies(world, renderer);
    this.updatePortalLabels(world, renderer);
    this.updateMiracles(world);

    if (this.hintTimer > 0) {
      this.hintTimer -= dt;
      if (this.hintTimer <= 0) $('hint').classList.add('hidden');
    }
  }

  /**
   * (2.16.0) Bossing 2.0 in the boss's frame (sim/bossing.js): the Break gauge (Broken: it glows), the lives left in a
   * boss's room, and a signature mechanic as it happens (what it is, what to do, how far along).
   */
  updateBossing(world, boss) {
    const real = boss && boss.def.boss && !boss.def.dummy;
    const brk = real ? (boss.brokenT > 0 ? 'B' : Math.round((boss.brk || 0) * 40)) : null;
    if (brk !== this.lastBrk) {
      this.lastBrk = brk;
      $('boss-break').classList.toggle('hidden', brk == null);
      if (brk != null) {
        $('boss-break').classList.toggle('broken', brk === 'B');
        $('boss-break-fill').style.transform = `scaleX(${brk === 'B' ? 1 : brk / 40})`;
        $('boss-break').querySelector('.bk-label').textContent = brk === 'B' ? 'Broken!' : 'Break';
      }
    }
    { // (2.63.0) C's hold on it, then how long until it can be held again
      const held = real ? (boss.bindTill || 0) - world.time : 0, wait = real ? (boss.bindFree || 0) - world.time : 0;
      const bk = held > 0 ? `H${Math.ceil(held)}` : wait > 0 ? `W${Math.ceil(wait)}` : '';
      if (bk !== this.lastBind) {
        this.lastBind = bk;
        const el = $('boss-bind');
        el.classList.toggle('hidden', !bk);
        el.classList.toggle('held', bk[0] === 'H');
        el.querySelector('b').textContent = bk[0] === 'H' ? `Bound ${bk.slice(1)}` : bk.slice(1);
      }
    }
    const P = world.player, M = world.map && MAPS[world.map.id];
    const lives = real && M && M.bossOnly ? (P.livesMap === world.map.id ? P.bossLives : LIVES.n) : null;
    if (lives !== this.lastLives) {
      this.lastLives = lives;
      $('boss-lives').classList.toggle('hidden', lives == null);
      if (lives != null) { let h = ''; for (let i = 0; i < LIVES.n; i++) h += `<i class="${i < lives ? '' : 'gone'}">♥</i>`; $('boss-lives').innerHTML = h; $('boss-lives').setAttribute('aria-label', `${lives} of ${LIVES.n} lives left`); }
    }
    const mk = real && boss.mk ? boss.mk : null;
    const mkey = mk ? `${mk.k}:${mk.n}:${Math.round((mk.p || 0) * 20)}:${Math.ceil(mk.t || 0)}` : '';
    if (mkey !== this.lastMech) {
      this.lastMech = mkey;
      const el = $('boss-mech');
      el.classList.toggle('hidden', !mk);
      if (mk) {
        el.className = mk.k;
        $('boss-mech-name').textContent = mk.n || '';
        const t = mk.t > 0 ? ` (${Math.ceil(mk.t)} s)` : '';
        $('boss-mech-do').textContent = mk.k === 'channel' ? `Hurt it before it finishes, or the blow lands on everyone${t}` : mk.k === 'haven' ? `Get into the circle of light${t}` : `Break its ${mk.p} ward${mk.p === 1 ? '' : 's'}: it takes far less while one stands`;
        $('boss-mech-fill').style.transform = `scaleX(${mk.k === 'channel' ? mk.p || 0 : mk.k === 'haven' ? Math.max(0, 1 - (mk.t || 0) / 5.5) : 0})`;
      }
    }
  }

  /** (2.16.0) A boss's name and title as its room opens (and your best against it, if any), a few seconds. */
  bossCard(name, title, best, bounty = false) {
    let el = document.getElementById('boss-card');
    if (!el) { el = document.createElement('div'); el.id = 'boss-card'; el.setAttribute('role', 'status'); document.body.appendChild(el); }
    const mm = (s) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`;
    el.innerHTML = `<div class="bc-title">${escT(title)}</div><div class="bc-name">${escT(name)}</div>${best ? `<div class="bc-best">Your best ${mm(best.t)} · grade ${escT(best.g)}</div>` : ''}${bounty ? '<div class="bc-bounty">Today\'s Boss Bounty: grade A or better pays</div>' : ''}`;
    replay(el, 'show');
    clearTimeout(this.bossCardT);
    this.bossCardT = setTimeout(() => el.classList.remove('show'), 3600);
  }

  /** (2.16.0) In the Echo Gauntlet: the floor, the run's clock, the boons held (top left, small). */
  updateGauntlet(world) {
    const P = world.player, G = world.map && world.map.id === 'gauntlet' ? P.gHud : null;
    const key = G ? `${G.d}:${G.f}:${G.of}:${G.left}:${G.ph}:${G.next}:${G.wb}:${(P.gBoons || []).join(',')}` : '';
    if (key === this.lastG) return;
    this.lastG = key;
    let el = document.getElementById('g-hud');
    if (!el) { el = document.createElement('div'); el.id = 'g-hud'; el.setAttribute('role', 'status'); document.body.appendChild(el); }
    el.classList.toggle('hidden', !G);
    if (!G) return;
    const mm = (t) => `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;
    const boons = (P.gBoons || []).map((b) => (BOONS[b] ? BOONS[b].name : b));
    // (2.20.0) a strike at the World Boss: the clock and the points so far
    if (G.wb != null) { el.innerHTML = `<b>World Boss</b> · ${mm(G.left)} left${G.ph === 'rest' && G.next ? ` · it stands up in ${G.next} s` : ''}<br><small><b class="g-wb">${G.wb.toLocaleString('en-US')}</b> points this strike (100 for every bar you break)</small>`; return; }
    el.innerHTML = `<b>Echo Gauntlet</b>${G.d > 1 ? ` · Depth ${G.d}` : ''} · Floor ${Math.max(1, G.f)} of ${G.of} · ${mm(G.left)} left${G.ph === 'rest' && G.next ? ` · next in ${G.next} s` : G.ph === 'pick' ? ' · choose a boon' : ''}${boons.length ? `<br><small>Boons: ${boons.map(escT).join(', ')}</small>` : ''}`;
  }

  /** (2.16.0) A boss fallen: the result card (its grade, the time and the best, how it went, your skills' shares). */
  bossResult(ev, nameOf) {
    const el = $('boss-result');
    el.dataset.g = ev.grade;
    $('br-grade').textContent = ev.grade;
    $('br-name').textContent = `${ev.name}${ev.diff && ev.diff !== 'normal' ? ` (${ev.diff[0].toUpperCase() + ev.diff.slice(1)})` : ''}`;
    const mm = (s) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`;
    $('br-time').innerHTML = `${mm(ev.secs)}${ev.first ? '<span class="nb">first clear</span>' : ev.newBest ? '<span class="nb">new best</span>' : ` <span style="opacity:.7">(best ${mm(ev.best)})</span>`}`;
    $('br-stats').textContent = `${ev.room ? `Lives used ${ev.downs} of ${ev.lives} · ` : ''}Breaks ${ev.breaks} · Parries ${ev.parries} · Heavy blows taken ${ev.heavy}${ev.bounty ? ` · Boss Bounty: ${ev.bounty.shards} shards, ${ev.bounty.gold.toLocaleString()} gold` : ''}`;
    { const line = featLine(ev.feat); $('br-feat').textContent = line; $('br-feat').classList.toggle('hidden', !line); } // (2.64.0)
    $('br-parts').innerHTML = ev.parts.map(([k, v]) => `<span>${escT(nameOf(k))} ${v}%</span>`).join('');
    el.classList.remove('hidden');
    clearTimeout(this.brT);
    this.brT = setTimeout(() => el.classList.add('hidden'), 14000);
  }

  /** (2.16.0) A knock-out in a boss's room: the blows of its last seconds, and a word on reading them. */
  koRecap(R) {
    const el = $('ko-recap');
    if (!el || !R || !R.blows || !R.blows.length) return;
    const tips = { red: 'Red wind-ups cannot be parried: roll out of them (Space).', parry: 'A parryable wind-up: parry it as it lands, and it fills the Break.', mech: 'Its mechanic: read the line under its health as it starts.' };
    el.innerHTML = `<div class="kr-head">What knocked you out</div>${R.blows.map((b) => `<div class="kr-row"><span>${escT(b.who || 'A blow')}${b.look ? `: ${escT(b.look)}` : ''}</span><b>${b.dmg.toLocaleString()} (${b.pct}%)</b></div>`).join('')}${tips[R.tip] ? `<div class="kr-tip">${tips[R.tip]}</div>` : ''}`;
    el.classList.remove('hidden');
    clearTimeout(this.krT);
    this.krT = setTimeout(() => el.classList.add('hidden'), 7000);
  }

  /** (2.16.8) A phase burst through while its boss changed: its pill shows it skipped. */
  phaseSkipped(id, from, to) {
    if (!this.skipped) this.skipped = new Set();
    for (let i = from; i < to; i++) this.skipped.add(`${id}:${i}`);
    this.lastPh = '';
  }

  /** (2.16.0) The Echo Gauntlet's end card: floors cleared, each boss's time, the boons taken (on the boss result card). */
  gauntletResult(ev) {
    const el = $('boss-result');
    const mm = (s) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`;
    el.dataset.g = ev.won ? 'S' : ev.floors >= 4 ? 'A' : ev.floors >= 2 ? 'B' : 'C';
    $('br-grade').textContent = `${ev.floors}/${ev.of}`;
    $('br-name').textContent = (ev.depth > 1 ? `Depth ${ev.depth}: ` : '') + (ev.won ? 'The Echo Gauntlet: all six' : `The Echo Gauntlet${ev.why === 'time' ? ': out of time' : ev.why === 'lives' ? ': out of lives' : ev.why === 'left' ? ': left the run' : ''}`);
    $('br-time').innerHTML = `${mm(ev.secs)}${ev.best ? '<span class="nb">best ever</span>' : ev.weekBest ? '<span class="nb">best this week</span>' : ''}`;
    $('br-stats').textContent = `${ev.shards ? `${ev.shards} starglass shard${ev.shards === 1 ? '' : 's'}` : 'No shards: clear a floor for some'}${ev.boons && ev.boons.length ? ` · Boons: ${ev.boons.join(', ')}` : ''}${ev.opened ? ` · Depth ${ev.opened} is open` : ''}`;
    const bosses = ev.bosses || [];
    $('br-parts').innerHTML = bosses.map((n, i) => `<span class="${i < ev.splits.length ? 'g-done' : i === ev.splits.length && !ev.won ? 'g-fell' : 'g-left'}">${i + 1}. ${escT(n)}${i < ev.splits.length ? ` ${mm(ev.splits[i])}` : ''}</span>`).join('');
    el.classList.remove('hidden');
    clearTimeout(this.brT);
    this.brT = setTimeout(() => el.classList.add('hidden'), 20000);
  }

  /**
   * (1.9.34) During a boss fight: who has done how much to it (name, damage, share), you highlighted; and on
   * Nightmare, how hard this one is (its health over its tier V self, as a power of ten), once it has your measure.
   */
  updateBossMeter(world, boss) {
    const rows = boss && boss.meter && boss.meter.length ? boss.meter : null;
    { const head = document.querySelector('#boss-meter .bm-head'); const want = boss && boss.def.dummy ? 'Damage to the dummy' : 'Damage to the boss'; if (head && head.textContent !== want) head.textContent = want; } // (1.15)
    const me = world.selfPid != null ? world.selfPid : world.cur ? world.cur.pid : 0;
    const short = (n) => (n >= 1e15 ? (n / 1e15).toFixed(2) + 'Q' : n >= 1e12 ? (n / 1e12).toFixed(2) + 'T' : n >= 1e9 ? (n / 1e9).toFixed(2) + 'B' : n >= 1e6 ? (n / 1e6).toFixed(1) + 'M' : n >= 1e3 ? (n / 1e3).toFixed(1) + 'K' : String(Math.round(n)));
    // your damage a minute over the last ten seconds, from the meter's own numbers (to try a rotation and see at once)
    const mine = rows && rows.find((r) => r[2] === me);
    if (!boss || (this.dpmBoss !== boss.id)) {
      this.dpmBoss = boss ? boss.id : null;
      this.dpmSamples = [];
    }
    const now = performance.now() / 1000;
    if (mine && (!this.dpmSamples.length || this.dpmSamples[this.dpmSamples.length - 1][1] !== mine[1])) this.dpmSamples.push([now, mine[1]]);
    while (this.dpmSamples.length > 2 && now - this.dpmSamples[1][0] > 10) this.dpmSamples.shift();
    let recent = null;
    if (this.dpmSamples.length >= 2) {
      const a = this.dpmSamples[0], span = Math.max(3, now - a[0]);
      recent = ((this.dpmSamples[this.dpmSamples.length - 1][1] - a[1]) * 60) / span;
    }
    const key = rows ? JSON.stringify(rows) + ':' + (recent == null ? '' : Math.round(recent / 1e3)) : '';
    if (key !== this.lastMeter) {
      this.lastMeter = key;
      $('boss-meter').classList.toggle('hidden', !rows);
      if (rows) {
        const total = rows.reduce((a, r) => a + r[1], 0) || 1;
        $('boss-meter-rows').innerHTML = `<li class="bm-cols"><span>Hero</span><span>Damage · share</span><span title="Damage a minute since their first hit">DPM</span></li>` + rows.map((r) => {
          const pct = (100 * r[1]) / total, isMe = r[2] === me;
          const name = r[0] || (isMe ? 'You' : 'Hero');
          return `<li class="${isMe ? 'me' : ''}"><i style="width:${pct.toFixed(1)}%"></i><span class="bm-name">${esc(name)}${isMe && r[0] ? ' (you)' : ''}</span><span class="bm-num">${short(r[1])} · ${pct.toFixed(pct < 10 ? 1 : 0)}%</span><span class="bm-dpm">${r[3] ? short(r[3]) : '–'}</span></li>`;
        }).join('');
        $('boss-meter-now').innerHTML = recent != null ? `Your last 10 s: <b>${short(recent)}</b> a minute${mine && mine[3] ? ` <span class="${recent >= mine[3] ? 'up' : 'down'}">${recent >= mine[3] ? '▲' : '▼'} vs your fight average</span>` : ''}` : '';
      }
    }
    // Nightmare's crest: its rank (ten times the power of ten of its health over its tier V self) and band
    const crest = boss && boss.nightmare ? (boss.nmMeasuring ? 'measuring' : boss.nmMult > 0 ? String(nightmareRank(boss.nmMult).rank) + (boss.nmWager > 0 ? '+' + boss.nmWager : '') : '') : '';
    if (crest !== this.lastMight) {
      const was = this.lastMight;
      this.lastMight = crest;
      const el = $('boss-might');
      el.classList.toggle('hidden', !crest);
      el.classList.toggle('measuring', crest === 'measuring');
      if (crest === 'measuring') {
        el.style.removeProperty('--nm-c');
        el.style.removeProperty('--nm-g');
        el.innerHTML = `<div class="nm-crest"><span class="nm-q">?</span></div><div class="nm-crest-text"><b>Taking your measure</b><small>It watches how hard you hit for 30 seconds, then rises to match.</small></div>`;
        el.title = '';
      } else if (crest) {
        const R = nightmareRank(boss.nmMult);
        const inBand = R.next ? Math.min(1, (R.rank - R.band.at) / (R.next.at - R.band.at)) : 1;
        el.style.setProperty('--nm-c', R.band.color);
        el.style.setProperty('--nm-g', R.band.glow);
        let pips = '';
        for (let i = 0; i < 5; i++) pips += `<i class="${i < Math.round(inBand * 5) ? 'on' : ''}"></i>`;
        el.innerHTML = `<div class="nm-crest"><span class="nm-num">${R.rank}</span></div><div class="nm-crest-text"><b>${R.band.name}</b><small>${boss.nmWager > 0 && boss.nmMeasured > 0 ? `Measured rank ${nightmareRank(boss.nmMeasured).rank} · fighting at ${R.rank} (wagered +${boss.nmWager})` : `Nightmare rank ${R.rank} · ×${Math.round(boss.nmMult).toLocaleString()} its tier V health`}</small><span class="nm-pips">${pips}</span></div>`;
        el.title = `Rank ${R.rank}: this one has about ${Math.round(boss.nmMult).toLocaleString()} times the health it has at Peril V (Caelum's and the Deep's), sized to how hard you hit bosses. Every ten ranks is ten times the health, and ten times the Essence for the whole fight.${boss.nmWager > 0 ? ` You wagered ${boss.nmWager} ranks above your measure: it hits ${Math.round(boss.nmWager * 3)}% harder, and pays Wishglass when it falls.` : ''}${R.next ? ` ${R.next.name} starts at rank ${R.next.at}.` : ''}`;
        if (was === 'measuring' || was === '' || was == null) {
          el.classList.remove('reveal');
          void el.offsetWidth; // (restart the animation)
          el.classList.add('reveal');
          if (was === 'measuring') this.banner(`${R.band.name} ${R.rank}`, `${boss.def.name} rises to meet you.`);
        }
      }
    }
  }

  /**
   * (1.26.3) Which enemies here an active quest wants killed: { type or name: [quest names with progress] }. Only
   * quests after particular enemies (a kind, a named one, a boss): "any enemy in the Fen" would mark them all. The
   * same rules the kill is counted by (the map, the world tier it was taken on, the story's bosses out in the world).
   */
  questKillTargets(world) {
    const p = world.player;
    const key = `${world.questStamp}|${world.map && world.map.id}|${world.worldTier ? world.worldTier() : 0}|${world.mode}`;
    if (this.qkKey === key) return this.qk;
    const out = {};
    for (const id in p.quests || {}) {
      const st = p.quests[id], q = QUESTS[id];
      if (!q || st.s !== 'active' || !q.goal || !q.goal.kill) continue;
      const g = q.goal;
      const want = g.boss || g.enemy;
      if (!want) continue;
      if (g.map && !(world.map && world.map.id === g.map)) continue;
      if (g.boss && world.mode !== 'explore') continue;
      const need = world.questNeed(q);
      (out[want] = out[want] || []).push(`${q.name}${need > 1 ? `: ${st.n}/${need}` : ''}`);
    }
    this.qkKey = key;
    this.qk = out;
    return out;
  }

  updateEnemyBars(world, renderer) {
    const seen = new Set();
    const qk = this.questKillTargets(world); // (1.26.3)
    // (2.78.2) the place's name and the boss's bar at the top: what an enemy up there has over its head goes under them, not through them (measured twice a second)
    const tn0 = performance.now(); if (!this.topAt || tn0 - this.topAt > 500) {
      this.topAt = tn0; const R = ['wave-box', 'rift-box', 'fl-hud', 'event-box', 'boss-box'].map((id) => { const el = $(id); return el && !el.classList.contains('hidden') ? el.getBoundingClientRect() : null; }).filter((r) => r && r.width > 0 && r.height > 0);
      this.topRow = R.length ? { l: Math.min(...R.map((r) => r.left)), r: Math.max(...R.map((r) => r.right)), b: Math.max(...R.map((r) => r.bottom)) } : null;
    }
    const top = this.topRow;
    for (const e of world.enemies) {
      if (e.dead || e.state === 'spawn') continue;
      const view = renderer.views.get(e.id);
      if (!view) continue;
      seen.add(e.id);
      let bar = this.bars.get(e.id);
      if (!bar) {
        const el = document.createElement('div');
        el.className = 'ebar';
        const width = e.def.boss ? 110 : Math.round(44 + e.radius * 30); // (1.12.10) wider, to read at a glance
        el.style.width = width + 'px';
        // (1.12.10) a white trail behind the fill shows the damage just done, draining a moment later; quarter marks;
        // and for elites, rares, bosses and anything on Nightmare, how much is left as a number
        el.innerHTML = '<div class="fill"></div><div class="tag"></div><div class="lvl"></div><div class="patience"><i></i></div><div class="shieldfill"></div><div class="affix"></div><div class="trail"></div><div class="ticks"></div><div class="pct"></div>';
        this.worldUi.appendChild(el);
        bar = { el, fill: el.firstChild, tag: el.children[1], lvl: el.children[2], pat: el.children[3], shieldEl: el.children[4], affix: el.children[5], trail: el.children[6], pctEl: el.children[8], width, hp: -1, status: null, gap: null, patience: 1, shield: -1, pct: '' };
        el.classList.toggle('boss', !!e.def.boss);
        // Elites: a gold frame and their modifiers by name.
        el.classList.toggle('elite', !!e.elite || !!e.banner);
        bar.affix.textContent = e.banner ? 'Bannerman' : e.elite ? e.elite.map((a) => AFFIXES[a].name).join(' · ') : '';
        // Exploration surprises (0.29): a Rare's name above its bar; the Wishthief glitters.
        if (e.rare) {
          el.classList.add('rare');
          const nm = document.createElement('div');
          nm.className = 'rarename';
          nm.textContent = e.rare;
          el.appendChild(nm);
        }
        if (e.def.thief) {
          el.classList.add('thief');
          bar.affix.textContent = 'Wishthief';
        } else if ((e.qThief || e.thiefK != null) && e.rare) {
          el.classList.add('thief'); // (1.85) a quest's thief says so: it runs because it is one
          bar.affix.textContent = 'Thief · catch it';
        }
        // (1.63.1) a wild wyrm: its name over its bar, in its rarity's colour (it had a level and nothing else)
        if (e.wyrmId && WYRM_BY_ID[e.wyrmId]) {
          const W = WYRM_BY_ID[e.wyrmId], nm = document.createElement('div');
          nm.className = 'rarename';
          nm.textContent = `Wild ${W.name}`;
          nm.style.color = WYRM_COLOR[W.rarity];
          el.appendChild(nm);
          el.style.borderColor = WYRM_COLOR[W.rarity];
        }
        bar.affix.title = e.elite ? e.elite.map((a) => `${AFFIXES[a].name}: ${AFFIXES[a].desc}`).join('\n') : '';
        this.bars.set(e.id, bar);
      }
      // (1.26.3) a quest wants this one: a small gold mark beside its bar (and what for, on hover)
      const qw = (e.named && qk[e.named]) || qk[e.type] || null;
      const qt = qw ? qw.join('\n') : '';
      if (bar.quest !== qt) {
        bar.quest = qt;
        let m = bar.qmark;
        if (!m && qt) {
          m = bar.qmark = document.createElement('div');
          m.className = 'qmark';
          m.textContent = '!';
          bar.el.appendChild(m);
        }
        if (m) {
          m.style.display = qt ? '' : 'none';
          m.title = qt;
        }
        bar.el.classList.toggle('quarry', !!qt);
      }
      const pos = view.model.group.position;
      const s = renderer.project(pos.x, e.def.height + 0.55, pos.z);
      bar.el.style.visibility = s.visible ? '' : 'hidden'; // (0.85)
      bar.el.style.transform = `translate(${Math.round(s.x - bar.width / 2)}px, ${Math.round(top && s.y > 0 && s.x > top.l - 50 && s.x < top.r + 50 ? Math.max(s.y, top.b + (e.rare || e.wyrmId ? 44 : 26)) : s.y)}px)`;
      if (bar.hp !== e.hp) {
        const k = Math.max(0, e.hp / e.maxHp);
        bar.fill.style.transform = `scaleX(${k})`;
        if (!(bar.tv > k)) { bar.tv = k; bar.tAt = 0; bar.trail.style.transform = `scaleX(${k})`; } // at once when healed; when hurt, after a beat (below)
        bar.k = k; if (bar.whole !== (k >= 1)) { bar.whole = k >= 1; bar.el.classList.toggle('whole', bar.whole); } // (2.117.0) untouched: in a battle of thirty only those somebody is at show how they are doing
        bar.hp = e.hp;
        const showPct = e.elite || e.rare || e.def.boss || (world.worldTier && world.worldTier() === NIGHTMARE_TIER_HUD);
        const pct = showPct ? `${k >= 0.995 ? 100 : k > 0 && k < 0.01 ? '<1' : Math.floor(k * 100)}%` : '';
        if (pct !== bar.pct) {
          bar.pct = pct;
          bar.pctEl.textContent = pct;
        }
      }
      if (bar.tv > bar.k) { // (2.77.4) by the clock: as a CSS transition with a delay, every new blow began the delay again and the trail hung there
        const tn = performance.now(); if (!bar.tAt) { bar.tAt = bar.tF = tn; }
        const td = Math.min(0.1, (tn - bar.tF) / 1000); bar.tF = tn;
        if (tn - bar.tAt > 125) { bar.tv = Math.max(bar.k, bar.tv - Math.max(td * 0.15, (bar.tv - bar.k) * (1 - Math.exp(-td * 11)))); bar.trail.style.transform = `scaleX(${bar.tv})`; if (bar.tv <= bar.k) bar.tAt = 0; }
      }
      const sh = e.shield > 0 && e.maxShield ? e.shield / e.maxShield : 0;
      if (sh !== bar.shield) {
        bar.shield = sh;
        bar.shieldEl.style.transform = `scaleX(${sh})`;
        bar.shieldEl.style.display = sh > 0 ? 'block' : 'none';
      }
      // Patience: shown only while it is running out (and while it walks home to heal).
      const pat = e.returning ? 0 : e.patience ?? 1;
      if (Math.abs(bar.patience - pat) > 0.005 || (pat >= 1) !== (bar.patience >= 1)) {
        bar.patience = pat;
        bar.el.classList.toggle('impatient', pat < 0.999);
        bar.el.classList.toggle('leashed', !!e.returning);
        bar.pat.firstChild.style.transform = `scaleX(${pat})`;
      }
      // The level, coloured by how dangerous the gap is.
      const gap = (e.level || world.player.level) - world.player.level;
      const short = e.ember > 0 && world.ember() < e.ember ? e.ember : 0; // (0.54) the Deep: its Ember requirement, in red, when you are short of it
      if (bar.gap !== gap || bar.short !== short) {
        bar.gap = gap;
        bar.short = short;
        bar.lvl.textContent = short ? `◆${short}` : e.level || '';
        bar.lvl.title = short ? `Ember ${short} needed (you have ${world.ember()})` : '';
        bar.lvl.className = 'lvl ' + (short ? 'skull' : gap >= 10 ? 'skull' : gap >= 5 ? 'red' : gap >= 2 ? 'orange' : gap <= -10 ? 'grey' : gap <= -3 ? 'green' : '');
      }
      // One status word above the bar: the most important one wins.
      // Burns and Hoarfrost show their stacks; a mage's Ignite is a burn, not a bleed.
      const burning = e.burnT > 0 || (e.bleedT > 0 && e.bleedFire);
      const frostMax = world.mods.frostMax || 6;
      const status = e.state === 'stunned' ? (e.frostLock > 0.3 ? 'frozen' : e.airT > 0 ? 'airborne' : 'stunned') // (2.13.0) launched (sim/juggle.js)
        : e.vulnT > 0 ? (e.brittle ? 'brittle' : 'sundered')
        : e.exposedT > 0 ? 'exposed'
        : burning ? 'burning'
        : e.frostT > 0 && e.frostStacks > 0 ? 'hoarfrost'
        : e.bleedT > 0 ? 'bleeding'
        : e.slowT > 0 ? 'slowed' : '';
      const label = status === 'airborne' ? 'in the air' : status === 'burning' && e.burnStacks > 1 ? `burning ×${e.burnStacks}` : status === 'hoarfrost' ? `hoarfrost ${e.frostStacks}/${frostMax}` : status;
      if (bar.status !== status) {
        bar.el.classList.remove('airborne', 'stunned', 'sundered', 'bleeding', 'slowed', 'burning', 'hoarfrost', 'brittle', 'frozen', 'exposed');
        if (status) bar.el.classList.add(status);
        bar.status = status;
      }
      if (bar.label !== label) {
        bar.tag.textContent = label.toUpperCase();
        bar.label = label;
      }
    }
    for (const [id, bar] of this.bars) {
      if (!seen.has(id)) {
        bar.el.remove();
        this.bars.delete(id);
      }
    }
  }

  /** Exploration only: a small map of where you are, with enemies and portals. */
  /** Combat Power in the purse line, with a little "+123" when it goes up. */
  updatePower(world) {
    { const P = $('hud-cp').parentElement, no = (this.top || world.player.level) < CALM.power; if (P.classList.contains('hidden') !== no) P.classList.toggle('hidden', no); } // (2.111.0)
    this.cpFrame = (this.cpFrame || 0) + 1;
    if (this.cpFrame % 20 !== 1 && this.cpWorld === world) return;
    const r = steadyRatings(world);
    if (this.cpWorld === world && this.cpShown != null && r.cp > this.cpShown && !world.trial) {
      const pop = $('cp-pop');
      pop.classList.add('hidden');
      void pop.offsetWidth; // restart the animation
      pop.textContent = `Power ${signed(r.cp - this.cpShown)}`;
      pop.classList.remove('hidden');
      clearTimeout(this.cpPopT);
      this.cpPopT = setTimeout(() => pop.classList.add('hidden'), 1900);
    }
    if (r.cp !== this.cpShown) $('hud-cp').textContent = r.cp.toLocaleString();
    this.cpShown = r.cp;
    this.cpWorld = world;
  }

  /**
   * (1.13.8) The glimmers your active quests want read: their ids, plus '@<map>' (or '@*') for a quest that wants any
   * glimmers read on a map. Worked out again only when a quest or a glimmer changes.
   */
  soughtSigns(world) {
    const p = world.player;
    const key = `${world.questStamp}|${p.signs.length}`;
    if (this.soughtKey === key && this.sought) return this.sought;
    const out = new Set();
    for (const id in p.quests || {}) {
      const st = p.quests[id], q = QUESTS[id];
      if (!q || !st || st.s !== 'active') continue;
      const gl = q.goal || {};
      if (gl.sign && !p.signs.includes(gl.sign)) out.add(gl.sign);
      if (gl.signs) for (const sg of gl.signs) if (!p.signs.includes(sg)) out.add(sg);
      if (gl.read && (st.n || 0) < gl.read) out.add('@' + (gl.map || '*'));
    }
    this.soughtKey = key;
    return (this.sought = out);
  }

  drawMinimap(world) {
    const cv = $('minimap');
    const on = world.mode === 'explore';
    if (on !== this.mapOn) {
      this.mapOn = on;
      cv.classList.toggle('hidden', !on);
    }
    if (!on || ((this.mapTick = (this.mapTick || 0) + 1) % 4 && !this.aim && !this.aimWas)) return; // every frame while aiming
    this.aimWas = !!this.aim;
    const g = cv.getContext('2d');
    const S = cv.width;
    const k = (S / 2 - 6) / world.radius;
    const X = (x) => S / 2 + x * k;
    const Y = (z) => S / 2 + z * k;
    const dot = (x, z, r, color) => {
      g.fillStyle = color;
      g.beginPath();
      g.arc(X(x), Y(z), r, 0, 7);
      g.fill();
    };
    g.clearRect(0, 0, S, S);
    dot(0, 0, S / 2 - 2, 'rgba(10,13,22,0.85)');
    g.strokeStyle = '#363d53';
    g.stroke();
    if (world.map.dun && world.delve) drawRooms(g, world.map.dun, world.delve.seen, X, Y, k); // (2.107.0) a floor's rooms
    for (const ob of world.map.obstacles) {
      if (ob.kind === 'house') dot(ob.x, ob.z, 4, '#b9a98c');
      else if (ob.kind === 'tree') dot(ob.x, ob.z, 1.3, 'rgba(88,201,139,0.45)');
      else if (ob.kind === 'rock') dot(ob.x, ob.z, 1.3, 'rgba(154,162,182,0.5)');
    }
    const sought = this.soughtSigns(world);
    const pulse = 0.5 + 0.5 * Math.sin(performance.now() / 260);
    for (const ob of world.map.obstacles) {
      if (ob.kind === 'npc') dot(ob.x, ob.z, 2.6, '#ffd27a');
      else if (ob.kind === 'sign' && !world.player.signs.includes(ob.id)) {
        if (sought.has(ob.id) || sought.has('@' + world.map.id) || sought.has('@*')) {
          // (1.13.8) a glimmer one of your quests wants: a beacon, pulsing, so it is easy to find
          g.save();
          g.strokeStyle = `rgba(255, 214, 110, ${0.35 + 0.5 * pulse})`;
          g.lineWidth = 2;
          g.beginPath(); g.arc(X(ob.x), Y(ob.z), 6 + 4 * pulse, 0, 7); g.stroke();
          g.fillStyle = '#ffd36a';
          g.beginPath(); // a diamond, like the quest marks elsewhere
          g.moveTo(X(ob.x), Y(ob.z) - 5); g.lineTo(X(ob.x) + 4, Y(ob.z)); g.lineTo(X(ob.x), Y(ob.z) + 5); g.lineTo(X(ob.x) - 4, Y(ob.z)); g.closePath();
          g.fill();
          g.strokeStyle = '#2a1d08'; g.lineWidth = 1; g.stroke();
          g.restore();
        } else if (!(SIGNS[ob.id] && SIGNS[ob.id].rabbit)) dot(ob.x, ob.z, 2.2, '#ffe2a0'); // an unread glimmer (0.56.4); (2.42.0) never a snow rabbit
      }
    }
    for (const gate of world.map.portals) {
      dot(gate.x, gate.z, 5, '#6fb4ff');
      dot(gate.x, gate.z, 2.5, '#0a0d16');
    }
    if (world.map.waygate) dot(world.map.waygate.x, world.map.waygate.z, 4, '#ffd27a');
    for (const c of world.map.crossings || []) dot(c.x, c.z, 4, c.kind === 'deep' ? '#9a6cff' : '#fff2c4'); // (1.0)
    for (const ob of world.map.obstacles) if (ob.kind === 'ring') dot(ob.x, ob.z, 4, '#9fe7ff'); // (0.61) the Echo Ring
    for (const ws of world.map.waystones || []) dot(ws.x, ws.z, 3.5, '#9fe6ff');
    if (world.pools) for (const q of world.pools()) dot(q.x, q.z, 3, '#4aa8ff'); // (1.66) fishing pools
    for (const c of world.chests || []) dot(c.x, c.z, c.tier === 'radiant' ? 3.2 : 2.4, c.tier === 'radiant' ? '#7ff5e1' : c.tier === 'gilded' ? '#f0c45a' : '#c08a4e');
    if (world.merchant) dot(world.merchant.x, world.merchant.z, 4, '#c8a26a');
    if (world.glassChest) dot(world.glassChest.x, world.glassChest.z, 5, '#c79bff'); // (1.17) the cursed Wishglass chest
    for (const e of world.enemies) if (!e.dead) dot(e.x, e.z, e.def.boss ? 4.5 : e.rare || e.def.thief ? 3.5 : 2, e.rare || e.def.thief ? '#ffd27a' : e.aggro ? '#ff4d5a' : '#b0525c');
    const p = world.player;
    if (world.allies) for (const a of world.allies()) dot(a.x, a.z, 3, a.dead ? '#8a8f9c' : '#7fd0ff');
    for (const tr of world.troops || []) {
      // (0.98) the keep's heroes: green, gold or red by how hurt they are
      const f = tr.hp / Math.max(1, tr.maxHp);
      dot(tr.x, tr.z, 3, tr.dead ? '#8a8f9c' : f < 0.35 ? '#ff5a5a' : f < 0.7 ? '#ffd27a' : '#7fe0a0');
    }
    if (this.aim) {
      // (0.61.2) a held Deadeye: the whole shot, far past the edge of the screen, and what it would hit
      const A = this.aim;
      const ex = A.x + Math.cos(A.dir) * A.range, ez = A.z + Math.sin(A.dir) * A.range;
      g.save();
      g.lineCap = 'round';
      const on = A.hits.length > 0; // (0.62) red when an enemy is on the line, as on the ground
      g.strokeStyle = on ? 'rgba(255, 70, 60, 0.4)' : 'rgba(255, 200, 96, 0.35)';
      g.lineWidth = Math.max(3, A.width * k);
      g.beginPath(); g.moveTo(X(A.x), Y(A.z)); g.lineTo(X(ex), Y(ez)); g.stroke();
      g.strokeStyle = on ? '#ff8070' : '#ffe2a0';
      g.lineWidth = 1.5;
      g.stroke();
      g.beginPath(); g.arc(X(ex), Y(ez), 3, 0, 7); g.stroke();
      A.hits.forEach((h, i) => {
        g.strokeStyle = i === 0 ? '#ff5a4a' : 'rgba(255, 130, 110, 0.85)';
        g.lineWidth = i === 0 ? 2 : 1.3;
        g.beginPath(); g.arc(X(h.e.x), Y(h.e.z), i === 0 ? 5.5 : 4, 0, 7); g.stroke();
      });
      g.restore();
    }
    if (world.happening) {
      // (1.74.29) Ko Ko: "world events that spawn can be hard to find in big maps. Should show on the mini map": it was a
      // 5 px dot under the enemies' dots. Now a beacon over everything: a ring that pulses out, a four-pointed star in the
      // event's colour, and a thin line from you to it
      const H = world.happening, col = H.kind === 'shrine' ? '255,210,122' : H.kind === 'breach' ? '255,70,52' : H.kind === 'rune' ? '125,255,176' : H.kind === 'hunt' ? '106,180,255' : '255,138,58'; // (stage 5) a rune green, a Bounty Hunt blue
      const hx = X(H.x), hz = Y(H.z), wave = (performance.now() / 1400) % 1;
      g.save();
      g.strokeStyle = `rgba(${col},0.35)`; g.lineWidth = 1; g.setLineDash([3, 3]);
      g.beginPath(); g.moveTo(X(p.x), Y(p.z)); g.lineTo(hx, hz); g.stroke(); g.setLineDash([]);
      g.strokeStyle = `rgba(${col},${0.85 * (1 - wave)})`; g.lineWidth = 2;
      g.beginPath(); g.arc(hx, hz, 6 + 12 * wave, 0, 7); g.stroke();
      g.fillStyle = `rgb(${col})`; g.strokeStyle = '#1a0d06'; g.lineWidth = 1.2;
      g.beginPath();
      for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4 - Math.PI / 2, r = i % 2 ? 2.6 : 7; g.lineTo(hx + Math.cos(a) * r, hz + Math.sin(a) * r); }
      g.closePath(); g.fill(); g.stroke();
      g.restore();
    }
    dot(p.x, p.z, 3.5, '#ffffff');
    if (this.pings) this.pings.drawMap(g, X, Y); // (2.65.0)
  }

  /**
   * (0.61.2) While Deadeye is held: a marker on the edge of the screen pointing at the nearest enemy on the
   * line that is past the edge, with how far away it is. If nothing is on the line, it points down it.
   */
  drawAimMarker(world, renderer) {
    let el = this.aimEl;
    if (!this.aim) {
      if (el) el.classList.add('hidden');
      return;
    }
    if (!el) {
      el = this.aimEl = document.createElement('div');
      el.className = 'aim-edge hidden';
      el.innerHTML = '<span class="aim-arrow">&#10148;</span><span class="aim-dist"></span>';
      this.worldUi.appendChild(el);
    }
    const A = this.aim;
    const W = renderer.width, H = renderer.height, M = 46;
    const off = (x, z) => {
      const q = renderer.project(x, 1, z);
      return !(q.visible && q.x > M && q.x < W - M && q.y > M && q.y < H - M);
    };
    // the nearest enemy on the line that is past the edge of the screen; with none on the line at all,
    // the end of the shot; with every one of them on screen, nothing
    const idx = A.hits.findIndex((h) => off(h.e.x, h.e.z));
    const first = idx >= 0 ? A.hits[idx] : null;
    const tx = first ? first.e.x : A.x + Math.cos(A.dir) * A.range;
    const tz = first ? first.e.z : A.z + Math.sin(A.dir) * A.range;
    if ((!first && A.hits.length) || !off(tx, tz)) {
      el.classList.add('hidden');
      return;
    }
    const s = renderer.project(tx, 1, tz);
    // clamp the point onto a box just inside the screen, along the line from the hero
    const h = renderer.project(A.x, 1, A.z);
    let dx = s.x - h.x, dy = s.y - h.y;
    if (!s.visible) { dx = -dx; dy = -dy; }
    const kx = dx > 0 ? (W - M - h.x) / dx : dx < 0 ? (M - h.x) / dx : Infinity;
    const ky = dy > 0 ? (H - M - h.y) / dy : dy < 0 ? (M - h.y) / dy : Infinity;
    const t = Math.max(0, Math.min(kx, ky));
    const x = h.x + dx * t, y = h.y + dy * t;
    el.classList.remove('hidden');
    el.classList.toggle('target', !!first);
    el.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px) translate(-50%, -50%)`;
    el.firstChild.style.transform = `rotate(${Math.atan2(dy, dx)}rad)`;
    el.lastChild.textContent = first ? `${Math.round(first.along)} m${idx > 0 ? ` · hit ${idx + 1} of ${A.hits.length}` : A.hits.length > 1 ? ` · ${A.hits.length} hit` : ''}` : `${Math.round(A.range)} m`;
  }

  /** Exploration only: a name floating over each portal. */
  updatePortalLabels(world, renderer) {
    const id = world.mode === 'explore' ? world.map.id : null;
    if (id !== this.labelMap) {
      this.labelMap = id;
      for (const l of this.portalLabels || []) l.el.remove();
      this.portalLabels = [];
      this.storyStamp = null; // (1.16.16) a new map's labels: look at the story for them at once
      if (id) {
        for (const gate of world.map.portals) {
          const el = document.createElement('div');
          el.className = 'plabel';
          const to = world.homeOf ? world.homeOf(gate.to) : gate.to; // (1.0) home from the Deep or Caelum: the Verge, for a keep's owner
          el.textContent = 'To ' + (to !== gate.to && MAPS[to] ? MAPS[to].name : gate.name);
          // (1.88) a web of maps: each way out says what levels it leads to; a danger map's is marked as one
          const M = MAPS[to];
          let lv = null;
          const onClimb = M && LEVELS_200[to] != null; // (level 200) the Deep, Caelum and Lacuna have levels of their own now
          if (M && !M.safe && !M.bossOnly && (onClimb || (!M.deep && !M.lacuna && !M.fromTier && M.levelSpan > 0 && !(world.worldTier && world.worldTier() > 1)))) {
            lv = document.createElement('small');
            lv.textContent = `${M.danger ? 'Danger · ' : ''}Lv ${M.level} to ${M.level + M.levelSpan}`;
            el.appendChild(lv);
            if (M.danger) el.classList.add('danger');
          } else if (M && M.fromTier && !M.safe && !(world.worldTier && world.worldTier() === NIGHTMARE_TIER_HUD)) {
            // (1.89) a place past The Unmade: level 100, and how perilous (its own strength, the same for everyone)
            lv = document.createElement('small');
            lv.textContent = `Lv ${CONFIG.ENDGAME_LEVEL} · ${tierLabel(mapTier(to))}`;
            el.appendChild(lv);
          }
          this.worldUi.appendChild(el);
          this.portalLabels.push({ el, gate, to, sealed: null, lv });
        }
        for (const c of world.map.crossings || []) {
          // (1.0) the Verge's crossings
          const el = document.createElement('div');
          el.className = 'plabel way cross-' + c.kind;
          el.textContent = c.name;
          this.worldUi.appendChild(el);
          this.portalLabels.push({ el, gate: c });
        }
        if (world.map.waygate) {
          const el = document.createElement('div');
          el.className = 'plabel way';
          el.textContent = waygateName(world.map.id); // (1.12.6) Haven's, Lacuna's
          this.worldUi.appendChild(el);
          this.portalLabels.push({ el, gate: world.map.waygate });
        }
        for (const ws of world.map.waystones || []) {
          const el = document.createElement('div');
          el.className = 'plabel way stone';
          el.textContent = 'Waystone';
          this.worldUi.appendChild(el);
          this.portalLabels.push({ el, gate: ws, stone: true });
        }
        for (const ob of world.map.obstacles) {
          if (ob.id === 'echorift') { // (2.68.0)
            const el = document.createElement('div'); el.className = 'plabel way ring rift'; el.textContent = 'The Sleeping Blade'; // (2.107.0)
            this.worldUi.appendChild(el); this.portalLabels.push({ el, gate: ob, h: 4.6, calm: 'blade' });
          }
          if (ob.kind !== 'ring') continue;
          // (0.61) the Echo Ring's stones: say what they are and how to wake them
          const el = document.createElement('div');
          el.className = 'plabel way ring';
          el.innerHTML = 'The Echo Ring <kbd>Right-click</kbd>';
          this.worldUi.appendChild(el);
          this.portalLabels.push({ el, gate: ob });
        }
        // (1.71.3) Ko Ko: "Make it easier to recognize that players can click on the 5 structures (lodge, hearth etc) in a
        // different way": a gold label over each of the Wishkeep's halls and the Hearth, its name and the click to open it
        if (id === 'wishkeep') {
          for (const ob of world.map.obstacles) {
            if (ob.kind !== 'hall' && ob.kind !== 'keepaltar') continue;
            const name = ob.kind === 'keepaltar' ? 'The Hearth' : (KEEP_HALLS[ob.cls] && KEEP_HALLS[ob.cls].name) || 'Hall';
            const el = document.createElement('div');
            el.className = 'plabel structure';
            // (1.71.4) Ko Ko: "should had a fitting icon rather than a click icon ... not drawn": each its own painted icon
            const ico = ob.kind === 'keepaltar' ? 'cinder_bloom' : { warrior: 'bastion', archer: 'snap_shot', mage: 'starwake', rogue: 'loaded_dice' }[ob.cls] || 'bastion';
            el.innerHTML = `<img class="s-ico" src="icons/${ico}.webp" alt="" draggable="false">${name} <kbd>Click</kbd>`;
            this.worldUi.appendChild(el);
            const at = ob.kind === 'hall' ? { x: ob.x * (17 / 12.4), z: ob.z * (17 / 12.4) } : { x: ob.x, z: ob.z };
            this.portalLabels.push({ el, gate: at, h: ob.kind === 'hall' ? 6.2 : 3.4 });
          }
        }
        // People (with a quest marker) and signs you have not read yet.
        for (const ob of world.map.obstacles) {
          if (ob.kind !== 'npc' && ob.kind !== 'sign') continue;
          const el = document.createElement('div');
          el.className = 'plabel ' + ob.kind;
          this.worldUi.appendChild(el);
          this.portalLabels.push({ el, gate: ob, story: ob.kind });
        }
        this.storyStamp = -1;
      }
    }
    // (1.9.23) and the Wishkeep's wishes: a wish answered at the board left its settler's book up (they change
    // without any quest changing), so the settlers' marks are redrawn when the wishes do
    const kw = id && world.map && world.map.id === 'wishkeep' && world.player.keep ? world.player.keep.wishes.map((w) => w.who + (w.done ? '+' : '-')).join() : '';
    // (1.71.5) Ko Ko: a portal still said "sealed" once its map had opened. A quest finished on the server reaches this
    // window without the quest stamp moving, so the stamp also carries what each portal's own unlock stands at now
    const seals = id && world.map ? (world.map.portals || []).map((g) => { const to = world.homeOf ? world.homeOf(g.to) : g.to, M = MAPS[to]; return M && M.unlock ? String(world.questState(M.unlock)) : ''; }).join() : '';
    const stamp = world.questStamp + '|' + kw + '|' + seals;
    if (id && this.storyStamp !== stamp) {
      this.storyStamp = stamp;
      for (const l of this.portalLabels) {
        if (l.to && !l.story) {
          // (1.16.16) a portal the story hasn't opened yet says so on its label (the Pale Keep, before its quest)
          const M = MAPS[l.to];
          const sealed = !!(M && M.unlock && QUESTS[M.unlock] && world.questState(M.unlock) !== 'done');
          if (sealed !== l.sealed) {
            l.sealed = sealed;
            l.el.classList.toggle('sealed', sealed);
            l.el.textContent = (sealed ? '🔒 ' : 'To ') + (l.to !== l.gate.to && M ? M.name : l.gate.name) + (sealed ? ' · sealed' : '');
            l.el.title = sealed ? `Opens with "${QUESTS[M.unlock].name}"` : '';
            if (l.lv && !sealed) l.el.appendChild(l.lv); // (1.88) the levels it leads to, under its name
          }
        }
        if (l.story === 'npc') {
          const N = NPCS[l.gate.id], shop = N && (N.storage || N.provisioner || N.bookseller || N.trader) ? N.role.split(' · ').pop() : ''; // (2.77.2) what they keep, under their name: nobody could find the storage
          l.marked = !!MARKS[world.npcMarker(l.gate.id)]; l.el.innerHTML = (MARKS[world.npcMarker(l.gate.id)] || '') + l.gate.name + (shop ? `<small>${shop}</small>` : '');
        } else if (l.story === 'sign') {
          const unread = !world.player.signs.includes(l.gate.id);
          const want = unread && (() => { const S = this.soughtSigns(world); return S.has(l.gate.id) || S.has('@' + world.map.id) || S.has('@*'); })();
          const rb = SIGNS[l.gate.id] && SIGNS[l.gate.id].rabbit; // (2.42.0) a snow rabbit is only named for whoever is looking for it
          l.el.textContent = !unread ? '' : rb ? (want ? '◆ A snow rabbit' : '') : want ? '◆ A glimmer' : 'A glimmer'; // (1.13.8) the one a quest wants, marked
          l.el.classList.toggle('quest', !!want); l.marked = !!want;
          l.el.classList.toggle('hidden', !unread);
        }
      }
      this.drawQuestTracker(world);
    }
    // (0.80.1) bounty jobs and wishes change without a quest changing: look again a few times a second
    const now = performance.now();
    if ((!id && this.trackOn) || (id && now - (this.trackAt || 0) > 400)) {
      this.trackAt = now;
      this.drawQuestTracker(world);
    }
    this.updatePrompt(world);
    this.updateCast(world); // (1.69)
    const night = !!(world.tide && world.tide.state === 'on');
    for (const l of this.portalLabels || []) {
      const s = renderer.project(l.gate.x, l.h ?? (l.story ? 2.5 : l.gate === world.map.waygate || l.stone ? 2.8 : 4.4), l.gate.z);
      // (0.85) not behind the camera; and in the keep's night its people are indoors, their marks with them
      const calm = !(l.story || l.calm) || !world.player || nameShown(this.top || world.player.level, l.story || l.calm, l.marked, (l.gate.x - world.player.x) ** 2 + (l.gate.z - world.player.z) ** 2); // (2.111.0) ui/calm.js
      l.el.style.visibility = s.visible && calm && !(night && l.el.classList.contains('npc')) ? '' : 'hidden';
      l.el.style.transform = `translate(${Math.round(s.x)}px, ${Math.round(s.y)}px) translate(-50%, -50%)`;
    }
  }

  /**
   * (1.69) Ko Ko: "could add channel time and a channel bar [to] all skills (like league and WOW)". A bar over the
   * skill bar for whatever the hero is committed to: a heavy skill's wind-up (it fills), a channel (it empties: Battle
   * Trance, Brace, Long Draw, a Whirlwind), or the moment a skill holds you (its cast lock, when it is long enough
   * to see). Quick skills that cancel into each other show nothing: they hold you for too short a time.
   */
  updateCast(world) {
    const p = world.player;
    let el = this.castEl;
    let show = null;
    if (p && !p.dead) {
      const nameOf = (slot) => (world.kit && world.kit[slot] && world.kit[slot].name) || '';
      const M = this.castMemo || (this.castMemo = {});
      const fill = (key, left, slot, label, drain) => { if (M.key !== key || left > M.total) { M.key = key; M.total = left; } show = { name: nameOf(slot) || label, k: drain ? left / Math.max(0.01, M.total) : 1 - left / Math.max(0.01, M.total), left, drain }; };
      if (p.casting) { M.key = 'cast' + p.casting.slot; M.total = p.casting.total; show = { name: nameOf(p.casting.slot), k: 1 - p.casting.t / Math.max(0.01, p.casting.total), left: p.casting.t, drain: false }; } // (1.70) a skill being cast
      else if (p.sigHeavy && p.sigHeavy.phase === 'wind') fill('wind' + p.sigHeavy.slot, p.sigHeavy.t, p.sigHeavy.slot, 'Winding up', false);
      else if (p.sigTrance) fill('trance', p.sigTrance.t, p.sigTrance.slot, 'Blood Frenzy', true);
      else if (p.sigBrace) fill('brace', p.sigBrace.t, p.sigBrace.slot, 'Brace', true);
      else if (p.sigDraw) { M.key = 'draw'; show = { name: nameOf(p.sigDraw.slot) || 'Long Draw', k: Math.min(1, p.sigDraw.t / 3), left: 0, drain: false, charge: true }; }
      else if (p.spin && p.spin.left > 0) fill('spin', p.spin.left * (p.spin.tick || 0.5), p.spin.slot, 'Whirlwind', true);
      else if (p.castLock > 0.3 || (M.key === 'lock' && p.castLock > 0.02)) fill('lock', p.castLock, null, 'Casting', false);
      else M.key = null;
    }
    if (!show) { if (el && this.castOn) { el.classList.remove('on'); this.castOn = false; } return; }
    if (!el) { el = this.castEl = document.createElement('div'); el.id = 'cast-bar'; el.setAttribute('aria-hidden', 'true'); el.innerHTML = '<span></span><i><u></u></i><small></small>'; document.body.appendChild(el); }
    if (!this.castOn) {
      el.classList.add('on'); this.castOn = true;
      // (1.74.21) Ko Ko: "the channeling tip overlaps the dimension step resource bar (harms visibility)". It sits
      // clear above the Dimension Step line and its number, wherever the skill bar has put them.
      const lb = document.getElementById('skill-grid'), r = lb && lb.offsetParent ? lb.getBoundingClientRect() : null;
      let top = r && r.height ? r.top - 24 : null;
      // and above a tip, when one is showing (as Tempo lifts above it), so neither covers the other
      const hn = document.getElementById('hint'), hr = hn && !hn.classList.contains('hidden') && hn.textContent.trim() ? hn.getBoundingClientRect() : null; // (the way Tempo asks: #hint is fixed, so it has no offsetParent)
      if (hr && hr.height && hr.bottom > (top ?? window.innerHeight - 196) - 50) top = Math.min(top ?? Infinity, hr.top - 8);
      el.style.bottom = top != null ? `${Math.max(196, Math.round(window.innerHeight - top))}px` : '';
    }
    if (this.castName !== show.name) { this.castName = show.name; el.firstChild.textContent = show.name; }
    el.classList.toggle('drain', !!show.drain);
    el.querySelector('u').style.transform = `scaleX(${Math.max(0, Math.min(1, show.k)).toFixed(3)})`;
    el.lastChild.textContent = show.charge ? '' : `${show.left.toFixed(1)}s`;
  }

  /** (2.68.0) Woven (sim/weave.js): the cast bar snaps to its end, and the two keys flash. */
  weave(slot, one = false) { // (2.72.0) one: the key that cut, alone
    const el = this.castEl;
    if (el && this.castOn) { replay(el, 'woven'); }
    for (const k of one ? [slot] : [slot, 'e']) { const s = this.slots[k]; if (!s || !s.el) continue; replay(s.el, 'wove'); }
  }

  /** "G  Talk to Elder Wren" while someone or something is in reach. */
  updatePrompt(world) {
    const near = world.interactable();
    const fishing = near && near.kind === 'pool' && world.player && world.player.fishing ? world.player.fishing.state : '';
    const hid = !!(world.player && world.player.hidden); // (2.4.2) the hidden status's chip (in the brush)
    if (hid !== this.hidShown) { this.hidShown = hid; document.body.classList.toggle('is-hidden', hid); }
    const key = near ? near.id + fishing : '';
    if (key === this.promptKey) return;
    this.promptKey = key;
    const el = $('prompt');
    el.classList.toggle('hidden', !near || !!fishing); // (1.69) while fishing the bite bar speaks for the pool
    el.classList.toggle('locked', !!(near && near.id === 'crack' && world.lacunaOpen && world.lacunaOpen() && gateLack(world, 'lacuna'))); // (1.47) a door this hero cannot take yet: the prompt is grey and says so
    if (near && el.classList.contains('locked')) { const L = gateLack(world, 'lacuna'); el.innerHTML = `<kbd>Right-click</kbd> A crack in the air · <b>not yet</b>: ${[L.level ? `level ${L.level}` : '', L.cp ? `Combat Power ${L.cp.toLocaleString()} (you have ${Math.round(L.have).toLocaleString()})` : ''].filter(Boolean).join(' and ')}`; }
    else if (near && near.kind === 'pool') { el.classList.toggle('bite', fishing === 'bite' || fishing === 'fight'); el.innerHTML = fishing === 'bite' || fishing === 'fight' ? '<kbd>Right-click</kbd> <b>Hook it!</b> The later, the better the fish' : fishing ? '<kbd>Right-click</kbd> Waiting for a bite · reel in' : `<kbd>Right-click</kbd> Fish here · ${escT(WATER_NAME[near.water] || 'a pool')}`; } // (1.66)
    else if (near) el.innerHTML = `<kbd>Right-click</kbd> ${near.kind === 'npc' ? 'Talk to ' + near.name : near.kind === 'merchant' ? 'Trade with the ' + near.name : near.kind === 'board' ? (near.id === 'anvil' ? 'Work at the anvil' : near.id === 'watchboard' ? "Read the watch's board" : near.id === 'wishes' ? 'Read the Wishes' : near.id === 'nightmares' ? 'Read the Nightmare Board' : 'Read the Bounty Board') : near.kind === 'keepaltar' ? 'Tend the Hearth' : near.kind === 'statue' ? 'Look at ' + near.name : near.kind === 'works' ? 'See to ' + near.name : near.kind === 'hall' ? 'Visit ' + ((HALLS[near.cls] && HALLS[near.cls].name) || 'the hall') : near.kind === 'altar' ? 'Approach ' + near.name : near.kind === 'delve' ? 'Go down ' + near.name : near.id === 'echorift' ? 'The Echo Rift' : near.kind === 'glasschest' ? 'Take the Cursed Wishglass Chest (carry it to a Waystone; a blow knocks it from your hands)' : 'Touch the glimmer: ' + near.name}`;
  }


  /**
   * (1.37) What a boss says, under the top of the screen where its health is: who, and the line, for a few seconds.
   * `name` null: it is told, not spoken (the boss does not talk).
   */
/** (2.39.0) A boss begins one of its dances, or is done with it. */
  /** (2.67.0) A boss here has a killing blow: the health it takes, marked on the bar while the fight goes on. */
  deadly() {
    const el = document.getElementById('hp-bar');
    if (!el) return;
    el.classList.add('deadly');
    clearTimeout(this.deadlyT);
    this.deadlyT = setTimeout(() => el.classList.remove('deadly'), 60000);
  }
  bossDance(ev, over = false) {
    if (over) { if (this.danceNow && this.danceNow.id === ev.id) this.danceNow.until = Math.min(this.danceNow.until, performance.now() + 500); return; }
    if (ev.do) { // (what it asks, with what it says)
      const el = document.getElementById('boss-say'), now = performance.now();
      if (el && el.classList.contains('show') && now - (this.saidAt || 0) < 120) el.insertAdjacentHTML('beforeend', `<em>${escT(ev.do)}</em>`);
      else { this.bossSay(null, ev.do, 4); if (el) el.innerHTML = `<em>${escT(ev.do)}</em>`; }
    }
    if (ev.title) this.danceNow = { id: ev.id, title: ev.title, do: ev.do, until: performance.now() + 12000, n: (this.danceN = (this.danceN || 0) + 1) };
  }
  /** (2.113.2) A boss's words stand under its bar, its break and its clock: in a window 720 high they lay over all three. */
  placeSay(dialog) {
    const el = $('boss-say'), B = $('boss-box'); if (!el) return;
    const r = !dialog && B && !B.classList.contains('hidden') ? B.getBoundingClientRect() : null, z = parseFloat(getComputedStyle(el).zoom) || 1;
    el.style.top = r && r.height > 20 && r.bottom + 8 > window.innerHeight * 0.23 ? `${Math.round((r.bottom + 8) / z)}px` : '';
  }
  bossSay(name, text, secs = 4.5, dialog = false) {
    const el = document.getElementById('boss-say');
    if (!el) return this.hint(name ? `${name}: "${text}"` : text, secs);
    this.saidAt = performance.now();
    el.innerHTML = name ? `<b>${escT(name)}</b><span>\u201c${escT(text)}\u201d</span>` : `<span class="told">${escT(text)}</span>`;
    this.placeSay(dialog); clearInterval(this.sayAgain); { let n = 0; this.sayAgain = setInterval(() => { this.placeSay(dialog); if (++n > 9) clearInterval(this.sayAgain); }, 300); } // (the bar may come in with the words)
    el.classList.toggle('dialog', !!dialog); // (2.16.8) between phases: larger, low on the screen, the letters coming in
    clearInterval(this.typeT);
    if (dialog && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const sp = el.querySelector('span'), full = sp ? sp.textContent : '';
      let i = 0;
      if (sp) { sp.textContent = ''; this.typeT = setInterval(() => { i += 2; sp.textContent = full.slice(0, i); if (i >= full.length) clearInterval(this.typeT); }, 30); }
    }
    el.classList.remove('hidden', 'show'); void el.offsetWidth; el.classList.add('show'); popFresh(el); // (1.73)
    clearTimeout(this.bossSayT);
    this.bossSayT = setTimeout(() => el.classList.remove('show'), secs * 1000);
  }
  /**
   * The list of what you are on, under the minimap: quests, then (0.80.1) the Bounty Board's jobs and the
   * Wishkeep's wishes. Each group can be folded by clicking its heading (kept in this browser).
   */
  drawQuestTracker(world) {
    if (this.scopeOf && world && world.player) setTrackScope(this.scopeOf(world), world); // (1.27.3) this hero's pins
    const el = $('quest-track');
    // (0.81.1) always just under the server/room badge, however many lines it wraps to
    const badge = $('room-badge');
    const rect = badge && !badge.classList.contains('hidden') ? badge.getBoundingClientRect() : null;
    const below = rect && rect.height > 0 ? rect.bottom : 0; // (fixed, so no offsetParent: hidden means no size)
    const top = below > 0 ? Math.round(below + 8) : 0;
    if (top !== this.trackTop) {
      this.trackTop = top;
      el.style.top = top ? `${top}px` : '';
      el.style.maxHeight = top ? `calc(100vh - ${top}px - 190px)` : '';
    }
    // (1.9.48) every row is { key, html, ready, cat }; the All tab shows them in groups by kind (each folds), the Focus
    // tab only what's pinned (☆ on any row), or until anything is, the main story and whatever's ready to hand in
    const groups = [];
    const p = world.player;
    const pin = (key) => `<button type="button" class="qt-pin${trackPins.has(key) ? ' on' : ''}" data-pin="${escT(key)}" title="${trackPins.has(key) ? 'Unpin from Focus' : 'Pin to Focus'}">${trackPins.has(key) ? '★' : '☆'}</button>`;
    if (world.mode === 'explore' && !world.trial) {
      const byCat = {};
      for (const id in p.quests) {
        const st = p.quests[id];
        const q = QUESTS[id];
        if (!q || st.s === 'done') continue;
        const key = 'q:' + id, ready = st.s === 'ready';
        const html = ready
          ? `<div class="qt ready">${pin(key)}<b>${qIcon(q)}${q.name}</b><span>Return to ${NPCS[world.questTaker(q.giver)].name} in ${townOf(world.questTaker(q.giver))}</span></div>`
          : `<div class="qt">${pin(key)}<b>${qIcon(q)}${q.name}</b>${questStepsHtml(questSteps(world, id, q, st), escT)}${(() => { const why = notReadyWhy(world, id); return why ? `<span class="qt-wait">${escT(why)}</span>` : ''; })()}</div>`; // (1.26.1) why the trail waits
        const cat = QUEST_CATS[q.cat] ? q.cat : 'side';
        (byCat[cat] = byCat[cat] || []).push({ key, html, ready, cat });
      }
      // (1.27.2) a quest pinned before it's taken (from the Journal: the next main quest, say): where to get it, or what
      // it waits for; drawn apart (a dashed violet edge, its name in italics) so it isn't mistaken for one in hand
      for (const key of trackPins) {
        if (!key.startsWith('q:')) continue;
        const id = key.slice(2), q = QUESTS[id], st = p.quests[id];
        if (!q || (st && !(q.repeat && st.s === 'done'))) continue;
        const giver = world.questTaker(q.giver), who = NPCS[giver] ? `${NPCS[giver].name} in ${townOf(giver)}` : 'its giver';
        const open = world.questOpen(id);
        const why = open ? `Not taken yet · ${who} has it for you`
          : q.after && world.questState(q.after) !== 'done' ? `Opens after “${QUESTS[q.after] ? QUESTS[q.after].name : q.after}” · then ${who}`
          : p.level < questOpensAt(q) ? `Opens at level ${questOpensAt(q)} (you are ${p.level}) · then ${who}`
          : `Not open to you yet · ${who}`;
        const cat = QUEST_CATS[q.cat] ? q.cat : 'side';
        const req = jobTrialLines(world, q.id || key.slice(2)).map((l) => `<span class="qt-req">${escT(l)}</span>`).join(''); // (2.6.7)
        (byCat[cat] = byCat[cat] || []).push({ key, ahead: true, cat, html: `<div class="qt ahead${open ? '' : ' locked'}">${pin(key)}<b>${qIcon(q)}${q.name}</b><span>${escT(why)}</span>${req}</div>` });
      }
      // (1.29) the next main quest when none is in hand (open now, or the level it opens at); and while it waits on a
      // level, a side quest pinned for you (or a map to grow on), marked so it isn't taken for one of your own pins
      const auto = this.idleStep(world);
      this.autoMain = this.autoPick = this.trainTo = null; this.jobAhead = false;
      if (auto.main && QUESTS[auto.main]) {
        const key = 'q:' + auto.main, q = QUESTS[auto.main];
        const giver = world.questTaker(q.giver), who = NPCS[giver] ? `${NPCS[giver].name} in ${townOf(giver)}` : 'its giver';
        if (!trackPins.has(key) && !(p.quests && p.quests[auto.main]) && !(auto.at - p.level > CALM.soon && (this.top || p.level) < CALM.second) /* (2.111.2) ui/calm.js */) { // (pinned, or in hand (2.6.2: a job advancement's): its own row says the same)
          const why = auto.at ? `Opens at level ${auto.at} (you are ${p.level}) · then ${who}` : `New quest · talk to ${who} to take it`;
          if (auto.at && isJobQuest(q)) this.jobAhead = true;
          const req = (auto.at && this.calm ? [] : jobTrialLines(world, auto.main)).map((l) => `<span class="qt-req">${escT(l)}</span>`).join(''); // (2.6.7)
          (byCat.main = byCat.main || []).push({ key, ahead: true, cat: 'main', waits: !!auto.at, html: `<div class="qt ahead auto-main${auto.at ? ' locked' : ''}">${pin(key)}<b>${qIcon(q)}${q.name}</b><span>${escT(why)}</span>${req}</div>` });
        }
        this.autoMain = key;
      }
      if (auto.pick) {
        const until = `<span class="qt-auto">${auto.at ? `Pinned for you until level ${auto.at}` : 'Pinned for you · finish it, or go on with the story'}</span>`;
        const unpin = `<button type="button" class="qt-pin auto" data-unauto="${escT(auto.pick)}" title="Unpin this (another is picked for you)">★</button>`;
        if (auto.pick.startsWith('q:')) {
          const id = auto.pick.slice(2), q = QUESTS[id], cat = QUEST_CATS[q.cat] ? q.cat : 'side';
          const row = (byCat[cat] || []).find((r) => r.key === auto.pick);
          if (row) {
            if (!trackPins.has(auto.pick)) row.html = row.html.replace('<div class="qt', '<div class="qt auto').replace(pin(auto.pick), unpin).replace(/<\/div>$/, `${until}</div>`);
          } else {
            const giver = world.questTaker(q.giver), who = NPCS[giver] ? `${NPCS[giver].name} in ${townOf(giver)}` : 'its giver';
            (byCat[cat] = byCat[cat] || []).push({ key: auto.pick, ahead: true, cat, html: `<div class="qt ahead auto">${unpin}<b>${qIcon(q)}${q.name}</b><span>${escT(`Not taken yet · ${who} has it for you`)}</span>${until}</div>` });
          }
          this.autoPick = auto.pick;
        } else {
          // none left: grow stronger on the road map that suits the level
          const m = auto.pick.slice(6);
          this.trainTo = m;
          this.trainRow = { key: auto.pick, cat: 'auto', html: `<div class="qt auto train${this.trailOn === 'train' ? ' trail' : ''}">${unpin}<b><i class="qcat-side">⚔</i> Grow stronger</b><span>${escT(`${MAPS[m] ? MAPS[m].name : m} suits your level`)}</span>${until}</div>` };
        }
      }
      for (const cat of Object.keys(QUEST_CATS)) if (byCat[cat]) groups.push({ id: 'cat_' + cat, name: QUEST_CATS[cat].name, rows: byCat[cat] });
      const jobs = (p.bounties || []).filter(Boolean).map((b) => {
        const key = 'b:' + b.text;
        return { key, ready: !!b.done, cat: 'bounty', html: b.done
          ? `<div class="qt ready bounty">${pin(key)}<b>${escT(b.text)}</b><span>Done · claim it at the Bounty Board in Haven</span></div>`
          : `<div class="qt bounty">${pin(key)}<b>${escT(b.text)}</b><span>${b.need > 1 ? `${b.n}/${b.need}` : 'Not yet'}</span></div>` };
      });
      if (jobs.length && CONFIG.BOUNTIES_ON) groups.push({ id: 'bounties', name: 'Bounty Board', rows: jobs }); // (2.6.1) gone with the board
      const k = p.keep;
      if (k && k.wishes.length) {
        const wishes = k.wishes.map((w) => {
          const who = SETTLERS[w.who] ? SETTLERS[w.who].name : '';
          const key = 'w:' + w.id;
          if (w.done) return { key, ready: true, cat: 'keep', html: `<div class="qt ready keep">${pin(key)}<b>${escT(who)}'s wish</b><span>Answered · tell the Wishes board in the Wishkeep</span></div>` };
          let how = '';
          if (w.kind === 'kill') how = `${w.n}/${w.need}`;
          else if (w.kind === 'offer') {
            const have = w.what === 'fragment' ? (p.misc && p.misc.fragment) || 0 : p[w.what] || 0;
            how = have >= w.need ? 'You have it: give it at the board' : `you have ${have.toLocaleString()}`;
          } else if (w.kind === 'tide') how = 'Call the night at the Hearth';
          else if (w.kind === 'tell') how = 'at the Wishes board';
          // (0.81.2) where to go, then how far along, then whose wish it is (a name, not a place)
          const where = wishWhere(w, true);
          return { key, ready: false, cat: 'keep', html: `<div class="qt keep">${pin(key)}<b>${escT(w.kind === 'kill' ? `Defeat ${w.need} enemies` : wishGoal(w))}</b><span>${where ? `${escT(where)} · ` : ''}${how ? `${escT(how)} · ` : ''}for ${escT(who)}</span></div>` };
        });
        // (0.81.1) the keep's hurts at the top, with what to do about them
        const hurt = Object.keys(k.builds || {}).length;
        if (hurt) {
          const dark = k.builds.hearth != null && k.builds.hearth <= 0;
          const cost = world.keepRepairCost ? world.keepRepairCost() : 0;
          wishes.unshift({ key: 'keep:mend', ready: false, cat: 'keep', urgent: dark, // (2.5.1) in Focus only when the Hearth is dark
           html: `<div class="qt keep${dark ? ' urgent' : ''}">${pin('keep:mend')}<b>${dark ? 'The Hearth is dark' : 'Mend the keep'}</b><span>${dark ? 'No night until it is mended · ' : ''}${cost} Wishstone at the Hearth (you have ${k.stone})</span></div>` });
        }
        groups.push({ id: 'keep', name: 'The Wishkeep', rows: wishes });
      }
    }
    // (1.74) Ko Ko: "When tracking a collection item, it should be pinned into the focus tab like any quest (showing
    // players what the dotted guide is bringing them and to be certain what they are following). It should also be robust
    // and handle cases like if players switch sub-class half way (drop the pin on focus)". The subclass's collection (the
    // Roost's wyrms for a Sharpshooter) has its row in All; tracked (★), it is pinned in Focus too. Its key carries the
    // subclass, so another subclass's pin and trail simply fall away.
    let collectRow = null;
    { const hp = world.player;
      if (world.mode === 'explore' && !world.trial && hp && hp.spec) {
        let H = null, name = '', col = '#ffd98a', pinned = false, item = '';
        if (hp.spec === 'sharpshooter' && world.wyrmHunt) { const W = world.wyrmHunt(hp); if (W) { H = W; name = 'Wyrm hunt'; item = W.W.name; col = WYRM_COLOR[W.W.rarity]; pinned = world.wyrmState(hp).track === W.W.id; } }
        else if (world.troveHunt) { const T = world.troveHunt(hp); if (T) { H = T; name = T.T.name; item = T.I.name; col = TROVE_COLOR[T.I.rarity]; pinned = T.pinned; } }
        if (H) {
          const key = 'c:' + hp.spec, pc = Math.floor(H.sign * 100), here = H.rate > 1, names = H.home.map((m) => (MAPS[m] ? MAPS[m].name : m)).join(' or ');
          const note = world.map && world.map.safe ? `5× in ${names}` : here ? '5× here: its own map' : `5× in ${names}`;
          const on = world.troveOn && world.troveOn.spec === hp.spec;
          const star = `<button type="button" class="qt-pin${pinned ? ' on' : ''}" data-collect-pin="${pinned ? 0 : 1}" title="${pinned ? 'Unpin: stop tracking it' : 'Pin to Focus: track it'}">${pinned ? '★' : '☆'}</button>`;
          collectRow = { key, cat: 'collect', pinned, html: `<div class="qt job hunt collect${this.trailOn === 'collect' ? ' trail' : ''}" data-follow="${key}" title="Click: follow its trail (the guide shows what it is bringing you to)" style="--job:${col}">${star}<b>${escT(name)}: ${escT(item)}</b><span>${on ? 'Here now!' : `Sign ${pc}% · ${escT(note)}`}</span><i style="width:${pc}%"></i></div>` };
          const at = groups.findIndex((g) => g.id === 'cat_main'); // right after the main story, never below the fold
          groups.splice(at >= 0 ? at + 1 : 0, 0, { id: 'collect', name: hp.spec === 'sharpshooter' ? 'The Roost' : 'Collection', rows: [collectRow] });
        }
      } }
    for (const g of groups) g.rows = g.rows.filter((r) => !trackHidden.has(r.key)); // (1.13.8) hidden in the Journal
    for (let i = groups.length - 1; i >= 0; i--) if (!groups[i].rows.length) groups.splice(i, 1);
    const all = groups.flatMap((g) => g.rows);
    const pinned = all.filter((r) => this.isTracked(r.key));
    // the Focus tab: what's pinned (Bounty Board jobs only that way, or all of them if you track every job); or, before
    // anything is, the main story, what's ready to hand in, and a dark Hearth
    const suggested = !all.some((r) => trackPins.has(r.key));
    // (2.5.1) Ko Ko: "quests too messy now. simplify". Suggested Focus is the one next step (below), what is ready to
    // hand in and a dark Hearth: not every main quest in hand (the rest are in All, and on the Guide page, H)
    let focus = suggested ? all.filter((r) => (r.ready || r.urgent) && r.cat !== 'bounty').concat(pinned.filter((r) => r.cat === 'bounty')) : pinned;
    // (1.29) the next main quest at the top; what's pinned for you while it waits next (after your own pins, if any)
    const mainRow = this.autoMain && all.find((r) => r.key === this.autoMain);
    const pickRow = this.autoPick ? all.find((r) => r.key === this.autoPick) : this.trainTo ? this.trainRow : null;
    focus = focus.filter((r) => r !== mainRow && r !== pickRow);
    // (2.6.3) with the story's quest (or a job's trial) in hand, there is no "next main quest" row: Focus showed nothing at
    // all ("Focus 0") right after taking The Road Out. The one in hand is the next step: it heads Focus
    // (2.77.2) and with quests of your own pinned too: Ko Ko took The Locked Gate, and Focus had only his pin ("it did not auto pin the quest for me")
    const heldRow = !mainRow && !suggested ? all.find((r) => r.key.startsWith('q:') && !r.ahead && r.cat === 'main') : !mainRow && suggested ? all.find((r) => r.key.startsWith('q:') && !r.ahead && (r.cat === 'main' || r.cat === 'job')) || all.find((r) => r.key === trailFollow) : null;
    focus = [mainRow || heldRow, ...(suggested ? [pickRow, ...focus.filter((r) => r !== heldRow)] : [...focus.filter((r) => r !== heldRow), pickRow])].filter(Boolean);
    // (2.6.8) Ko Ko: "the players can't see the trial requirements on the right side of the screen. usually people would
    // look there to track their quest progress". A job's trial in hand heads Focus, pinned or not: "A Path of Your Own"
    // (the instructor's call) was found first and the trial itself (8 in the Keep, then its leader) was only in All
    const trialRow = all.find((r) => r.key.startsWith('q:') && !r.ahead && QUESTS[r.key.slice(2)] && (QUESTS[r.key.slice(2)].first || QUESTS[r.key.slice(2)].second || QUESTS[r.key.slice(2)].third));
    if (trialRow) {
      const call = (r) => r.key.startsWith('q:') && QUESTS[r.key.slice(2)] && QUESTS[r.key.slice(2)].goal && (QUESTS[r.key.slice(2)].goal.job || QUESTS[r.key.slice(2)].goal.spec);
      focus = [trialRow, ...focus.filter((r) => r !== trialRow && !(call(r) && !r.ready))]; // the call says only "see your instructor": the trial says what to do ((2.112.4) and pinned too: the two stood side by side, and the arrows followed the call)
      if (trailFollow && trailFollow !== trialRow.key) { const f = all.find((r) => r.key === trailFollow); if (f && call(f) && !f.ready) trailFollow = trialRow.key; }
    }
    if (collectRow && collectRow.pinned && !focus.includes(collectRow)) focus.splice(mainRow ? 1 : 0, 0, collectRow); // (1.74) a tracked collection thing, pinned like a quest
    // (2.96.0) the story's next quest that only waits for a level goes under what can be done now: on a small screen it was the one row that fitted, with a Go that goes nowhere, and the quest being tracked was "4 more below"
    if (focus[0] && focus[0].waits) { const n = focus.findIndex((r) => !r.waits); if (n > 0) { const [w] = focus.splice(0, 1); focus.splice(Math.max(n, Math.min(focus.length, 3)), 0, w); } }
    // (1.26) the quest trail: the quest you chose to follow (while it's in the list), then Focus's quests in order,
    // then the main story's (main.js takes the first of these it can show a way to)
    if (trailFollow && !all.some((r) => r.key === trailFollow)) trailFollow = null;
    const qid = (r) => r.key.slice(2);
    this.trailQuests = [...new Set([...(trailFollow && trailFollow.startsWith('q:') ? [trailFollow.slice(2)] : []), ...focus.filter((r) => r.key.startsWith('q:')).map(qid), ...all.filter((r) => r.cat === 'main').map(qid)])];
    this.trailChosen = trailFollow && trailFollow.startsWith('q:') ? trailFollow.slice(2) : null;
    this.trailCollect = collectRow ? { key: collectRow.key, followed: trailFollow === collectRow.key, pinned: collectRow.pinned } : null; // (1.74) main.js: the collection's own trail
    this.trailTrain = this.trainTo; // (1.29) with no quest to follow: the map to grow on
    const mark = (r) => {
      // every quest row says it can be clicked to follow; the one the trail is on now is marked
      if (r === this.trainRow && this.trainTo) return r.html.replace('<b>', `<button type="button" class="qt-go" data-go-map="${escT(this.trainTo)}" title="Take me there: walks the whole way, Waygates and all. Esc stops it.">Go</button><b>`); // (2.68.0)
      if (!r.key.startsWith('q:')) return r.html;
      const on = this.trailOn === qid(r) || this.trailOn2 === qid(r); // (1.29) either of the two trails
      // (2.52.0) and a button that takes you there
      const no = goBlock(world, qid(r)), first = no && unlockFirst(world, qid(r)), go = first ? `<button type="button" class="qt-go first" data-go-quest="${escT(qid(r))}" title="${escT(`Not yet. ${no}. This takes you to "${QUESTS[first.id].name}", which comes first.`)}">Unlock</button>` : `<button type="button" class="qt-go${no ? ' no' : ''}" data-go-quest="${escT(qid(r))}"${no ? ' aria-disabled="true"' : ''} title="${no ? escT(`Not yet. ${no}`) : 'Take me there: walks the whole way, Waygates and all. Esc stops it.'}">Go</button>`; // (2.68.0) grey while its place is not for you yet
      return r.html.replace('<b>', `${go}<b>`).replace('<div class="qt', `<div data-follow="${escT(r.key)}" title="${trailFollow === r.key ? 'Click: stop following this' : 'Click: follow this quest\'s trail'}" class="qt follow${on ? ' trail' : ''}`);
    };
    document.body.classList.toggle('one-quest', (this.top || (world && world.player && world.player.level) || 99) < CALM.advice && all.length < 2); // (2.111.1) one quest is said once, not twice
    const tabs = (this.top || (world && world.player && world.player.level) || 99) < CALM.advice && all.length < 3 ? '' : `<div class="qt-tabs"><button type="button" data-tab="focus" class="${trackTab === 'focus' ? 'on' : ''}" title="What you've pinned (☆), or before you pin anything, what is suggested">Focus <i>${focus.length}</i></button><button type="button" data-tab="all" class="${trackTab === 'all' ? 'on' : ''}" title="Everything, by kind">All <i>${all.length}</i></button></div>`;
    let body;
    if (trackTab === 'focus') {
      body = focus.slice(0, 5).map(mark).join('') + (focus.length > 5 ? `<div class="qt more">and ${focus.length - 5} more · <kbd>J</kbd></div>` : ''); // (2.5.1) five at most
      // (2.6.9) Ko Ko: "a huge readability issue with the guides". The "Suggested. Pin what you want..." line sat over
      // every quest; it is the Focus tab's tooltip now, and only an empty Focus says how to fill it
      if (suggested && !focus.length) body = `<div class="qt-note">Nothing pinned. Pin quests, jobs and wishes with ☆ in the All tab.</div>` + body;
    } else {
      body = groups.map((g) => {
        const folded = trackFolded.has(g.id);
        const ready = g.rows.filter((r) => r.ready).length;
        const head = `<div class="qt-head${folded ? ' folded' : ''}" data-group="${g.id}" title="${folded ? 'Show' : 'Hide'} these">${g.name}${ready ? ` <i>${ready} done</i>` : ''}<span>${folded ? g.rows.length : '−'}</span></div>`;
        if (folded) return head;
        return head + g.rows.slice(0, 6).map(mark).join('') + (g.rows.length > 6 ? `<div class="qt more">and ${g.rows.length - 6} more · <kbd>J</kbd></div>` : '');
      }).join('');
    }
    // (1.51) Ko Ko: "job advancement ... Nor is it very visible. Job advancements are one of the cores of this game".
    // From the day a subclass is chosen, the tracker ends with what it advances into and how far off that is; a
    // click shows what changes.
    let jobRow = '';
    { const hp = world && world.player, J = hp && hp.spec && JOBS[hp.spec];
      if (J && !(hp.job && hp.job[hp.spec]) && !world.trial) {
        const col = '#' + J.color.toString(16).padStart(6, '0');
        const where = `With the 5th Job, at level ${JOB_LEVEL} (you are ${hp.level})`; // (2.5.0) no trial
        jobRow = `<div class="qt job" data-job-peek role="button" tabindex="0" style="--job:${col}"><b>Job Advancement: ${escT(J.name)}</b><span>${where} · click to see what changes</span><i style="width:${Math.min(100, (hp.level / JOB_LEVEL) * 100).toFixed(1)}%"></i></div>`;
      } }
    // (1.74.25) the next goal (ui/goals.js): the one pinned in the Journal's Goals, else from level 100 the ladder's
    // first (Job Advancement shows as its own row above). Worked out once a second, not every frame. A click opens Goals.
    let goalRow = '';
    { const hp = world && world.player;
      if (hp && !world.trial && world.mode === 'explore' && !world.practice) {
        const pin = [...trackPins].find((k) => k.startsWith('g:')), now = performance.now();
        if (!this.goalCache || now - this.goalCache.t > 1000 || this.goalCache.pin !== pin || this.goalCache.hp !== hp) this.goalCache = { t: now, pin, hp, g: nextGoal(world, pin ? pin.slice(2) : null) };
        const g = this.goalCache.g;
        if (g && !(g.id === 'job' && jobRow)) {
          const pc = Math.max(0, Math.min(100, (g.have / Math.max(1, g.need)) * 100)).toFixed(1);
          goalRow = `<div class="qt job goal" data-goals role="button" tabindex="0" title="Click: all your goals (Journal)" style="--job:#ffd98a"><b>${pin === 'g:' + g.id ? '★ ' : ''}Next goal: ${escT(g.name)} <em>${g.have.toLocaleString()} of ${g.need.toLocaleString()}</em></b><span>${escT(g.next)}</span><i style="width:${pc}%"></i></div>`;
        }
      } }
    // (1.65) Ko Ko: "Add ways to track dragons". A Sharpshooter's tracker ends with the wyrm she is tracking: how much
    // sign she has of it, and whether this map is one of its own (five times the rate). A click opens the Roost.
    let huntRow = '';
    { const hp = world && world.player, H = hp && hp.spec === 'sharpshooter' && world.mode === 'explore' && !world.trial && world.wyrmHunt ? world.wyrmHunt(hp) : null;
      if (H) {
        const pct = Math.floor(H.sign * 100), here = H.rate > 1, names = H.home.map((m) => (MAPS[m] ? MAPS[m].name : m)).join(' or ');
        const note = world.map && world.map.safe ? `${WYRM.home}× in ${names}` : here ? `${WYRM.home}× here: its own map` : `base rate here · ${WYRM.home}× in ${names}`;
        huntRow = `<div class="qt job hunt" data-roost role="button" tabindex="0" style="--job:${WYRM_COLOR[H.W.rarity]}"><b>Wyrm hunt: ${escT(H.W.name)}</b><span>Sign ${pct}% · ${escT(note)}</span><i style="width:${pct}%"></i></div>`;
      } }
    // (2.5.1) the job and the next goal live on the Guide page (H) now: one row here opens it
    const early = world && (this.top || world.player.level) < CALM.advice; // (2.111.0) ui/calm.js
    const guideRow = !early && world && (this.top || world.player.level) >= CALM.second && world.mode === 'explore' && !world.trial && !world.practice ? `<div class="qt job goal" data-guide role="button" tabindex="0" title="Click: the Guide (H): where to level, your next job, bosses to beat" style="--job:#ffd98a"><b>Guide <kbd>H</kbd> <small>${world.player.level >= CONFIG.MAX_LEVEL ? 'what to do at the top' : 'where to level, your next job'}</small></b></div>` : '';
    // (2.78.1) at the top level, with nothing in Focus, the next goal stands in the list again: a hero of 200 saw "Nothing pinned" and a Guide to "where to level"
    const top200 = world && world.player && world.player.level >= CONFIG.MAX_LEVEL;
    jobRow = ''; if (!(top200 && !focus.length)) goalRow = '';
    // (2.6.7) Ko Ko: job advancement "should be displayed on the right side like all quests". With no job advancement's
    // quest in hand or open to take, the next job waits on levels: a row says which, at what level, and how far along
    // (a click opens the Guide). Once its quest opens, that quest's own row (with its trial) takes over.
    { const hp = world && world.player;
      if (hp && !early && !this.jobAhead && world.mode === 'explore' && !world.trial && !world.practice && !jobQuest(world)) { // (2.112.4) nor when the job's own quest stands above with its level
        const lv = hp.level || 1, next = JOB_TABS.find(([, , at]) => lv < at);
        if (next) {
          const [, name, at] = next, from = (JOB_TABS.filter(([, , a]) => a <= lv).pop() || [0, '', 1])[2];
          const pc = Math.max(0, Math.min(100, ((lv - from) / Math.max(1, at - from)) * 100)).toFixed(1);
          jobRow = `<div class="qt job next-job" data-guide role="button" tabindex="0" title="Click: the Guide (H)" style="--job:#d8b8ff"><b>Next job: ${escT(name)}</b><span>Reach level ${at} (you are ${lv})</span><i style="width:${pc}%"></i></div>`;
        }
      } }
    const html = (groups.length ? tabs + body : '') + jobRow + goalRow + guideRow; // (1.74) the wyrm hunt is the collection row now (All, and Focus when pinned)
    this.trackOn = groups.length > 0 || !!guideRow;
    const fitKey = `${top}|${window.innerHeight}`;
    if (html === this.trackHtml) {
      // (0.80.1) only when something changed: it runs every frame while there is anything to show
      // (2.78.0) and looked at again now and then: the letters or the size of everything can come after it was measured, and the last card was cut in half
      const now = performance.now();
      if (now - (this.feedFitAt || 0) > 250) { this.feedFitAt = now; this.feedFit(); } // (2.112.4) a row grows after it is drawn too (its Go button, the letters)
      if (fitKey !== this.trackFitKey || (now - (this.trackFitAt || 0) > 800 && ((this.trackFitAt = now), el.scrollHeight > el.clientHeight + 1))) this.fitQuestTracker(el, fitKey);
      return;
    }
    this.trackHtml = html;
    el.classList.toggle('hidden', !html);
    el.innerHTML = html;
    this.fitQuestTracker(el, fitKey);
    this.feedFit(); // (2.112.4)
    if (!el.dataset.wired) {
      el.dataset.wired = '1';
      el.addEventListener('click', (e) => {
        if (e.target.closest('[data-job-peek]')) { document.dispatchEvent(new CustomEvent('job-peek')); return; } // (1.51)
        if (e.target.closest('[data-roost]')) { document.dispatchEvent(new CustomEvent('roost-open')); return; } // (1.65)
        if (e.target.closest('[data-guide]')) { document.dispatchEvent(new CustomEvent('guide-open')); return; } // (2.5.1)
        if (e.target.closest('[data-goals]')) { document.dispatchEvent(new CustomEvent('goals-open')); return; } // (1.74.25)
        const unauto = e.target.closest('[data-unauto]');
        if (unauto) {
          // (1.29) unpinning what was pinned for you: not that one again while this wait lasts; the next one instead
          if (trackAuto.kept) delete trackAuto.kept;
          else { trackAuto.skip = [...(trackAuto.skip || []), unauto.dataset.unauto]; trackAuto.pick = null; }
          this.autoSig = null;
          saveTrack();
          this.trackHtml = null;
          this.drawQuestTracker(this.world || world);
          if (this.onTrail) this.onTrail();
          return;
        }
        const goq = e.target.closest('[data-go-quest]');
        const gom = e.target.closest('[data-go-map]'); if (gom) { gom.blur(); document.dispatchEvent(new CustomEvent('go-map', { detail: { id: gom.dataset.goMap } })); return; }
        if (goq) { goq.blur(); document.dispatchEvent(new CustomEvent('go-quest', { detail: { id: goq.dataset.goQuest } })); return; } // (2.52.0)
        const pinBtn = e.target.closest('.qt-pin');
        const tab = e.target.closest('.qt-tabs button');
        const h = e.target.closest('.qt-head');
        const cpin = e.target.closest('[data-collect-pin]');
        if (cpin) { document.dispatchEvent(new CustomEvent('trove-pin', { detail: { on: cpin.dataset.collectPin === '1' } })); this.trackHtml = null; return; } // (1.74)
        if (pinBtn) {
          const k = pinBtn.dataset.pin;
          if (trackPins.has(k)) trackPins.delete(k);
          else trackPins.add(k);
        } else if (tab) trackTab = tab.dataset.tab;
        else if (e.target.closest('[data-follow]')) {
          // (1.26) follow this quest's trail (again: back to the first in Focus)
          const k = e.target.closest('[data-follow]').dataset.follow;
          if (k.startsWith('q:') && trailFollow !== k && goBlock(this.world || world, k.slice(2))) { document.dispatchEvent(new CustomEvent('go-quest', { detail: { id: k.slice(2), look: true } })); return; } // (28 Dec) not open yet: what comes first is followed, and said
          trailFollow = trailFollow === k ? null : k;
          try {
            if (trailFollow) localStorage.setItem(scoped(FOLLOW_KEY), trailFollow);
            else localStorage.removeItem(scoped(FOLLOW_KEY));
          } catch {}
          this.trackHtml = null;
          this.drawQuestTracker(this.world || world);
          if (this.onTrail) this.onTrail();
          return;
        }
        else if (e.target.closest('.qt-overflow')) {
          // (1.12.6) the rows that didn't fit are all in the journal
          const jb = document.getElementById('btn-journal');
          if (jb) jb.click();
          return;
        }
        else if (h) {
          const g = h.dataset.group;
          if (trackFolded.has(g)) trackFolded.delete(g);
          else trackFolded.add(g);
          try {
            localStorage.setItem(TRACK_KEY, JSON.stringify([...trackFolded]));
          } catch {}
        } else return;
        saveTrack();
        this.trackHtml = null;
        this.drawQuestTracker(this.world || world);
      });
    }
  }

  /**
   * (1.12.6) Show only the rows that fit whole, then "N more": the list used to fade out its last 28 px, which cut
   * whatever sat there in half. A heading left with none of its rows under it goes too.
   */
  fitQuestTracker(el, fitKey) {
    this.trackFitKey = fitKey;
    const old = el.querySelector('.qt-overflow');
    if (old) old.remove();
    const kids = [...el.children];
    for (const c of kids) c.style.display = '';
    if (el.scrollHeight <= el.clientHeight + 1) return;
    const room = el.clientHeight - 30; // (the "more" line, and the gap above it)
    let cut = kids.findIndex((c) => c.offsetTop + c.offsetHeight > room);
    if (cut < 0) return;
    while (cut > 0 && kids[cut - 1].classList.contains('qt-head')) cut--; // never a heading on its own at the bottom
    let hidden = 0;
    for (let i = cut; i < kids.length; i++) {
      const c = kids[i];
      c.style.display = 'none';
      if (c.classList.contains('qt') && !c.classList.contains('more')) hidden++;
      else if (c.classList.contains('qt-head') && c.classList.contains('folded')) hidden += Number(c.querySelector('span') && c.querySelector('span').textContent) || 0;
      else if (c.classList.contains('more')) hidden += Number((c.textContent.match(/\d+/) || [0])[0]);
    }
    if (!hidden) return;
    const more = document.createElement('div');
    more.className = 'qt more qt-overflow';
    more.title = 'Open the journal to see everything';
    more.innerHTML = `${hidden} more below · <kbd>J</kbd>`;
    el.appendChild(more);
  }

  /**
   * (1.29) The wait for the next main quest, worked out when the level or a quest changes (or every second and a
   * half): { main, at, pick }. When a wait ends because the level came, onMainOpen(id) says so (main.js: a banner).
   */
  idleStep(world) {
    const p = world.player, now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    let n = 0, d = 0;
    for (const id in p.quests) { n++; const st = p.quests[id].s; if (st === 'done') d++; else if (st === 'ready') d += 1000; }
    const sig = `${p.level}|${n}:${d}`;
    if (sig === this.autoSig && now - (this.autoAt || 0) < 1500 && this.autoNow) return this.autoNow;
    this.autoSig = sig;
    this.autoAt = now;
    const nm = nextMain(world);
    let changed = false;
    if (trackAuto.main && (!nm || nm.id !== trackAuto.main || !nm.at)) {
      // the wait is over: the level came (say so), or the story moved on some other way
      if (trackAuto.at && nm && nm.id === trackAuto.main && !nm.at && this.onMainOpen) this.onMainOpen(nm.id);
      // one you'd started stays pinned (finish it, or go on with the story: yours to choose); one not taken goes
      const was = trackAuto.pick, st = was && was.startsWith('q:') && p.quests[was.slice(2)];
      trackAuto = st && st.s !== 'done' ? { kept: was } : {};
      changed = true;
    }
    if (trackAuto.kept) {
      const st = p.quests[trackAuto.kept.slice(2)];
      if (!st || st.s === 'done' || trackHidden.has(trackAuto.kept)) { delete trackAuto.kept; changed = true; }
    }
    if (nm && nm.at) {
      if (trackAuto.main !== nm.id || trackAuto.at !== nm.at) { const same = trackAuto.main === nm.id; trackAuto = { main: nm.id, at: nm.at, skip: same ? trackAuto.skip || [] : [], pick: same ? trackAuto.pick : trackAuto.kept || null }; changed = true; }
      const skip = [...(trackAuto.skip || []), ...trackHidden];
      const cur = trackAuto.pick || null;
      let keep = false;
      if (cur && cur.startsWith('q:') && !skip.includes(cur)) {
        const st = p.quests[cur.slice(2)];
        keep = st ? st.s !== 'done' : world.questOpen(cur.slice(2)); // (taken or not: until it's done)
      }
      if (!keep) {
        const id = idlePick(world, skip);
        const m = id ? null : trainMap(world);
        const pick = id ? 'q:' + id : m && !skip.includes('train:' + m) ? 'train:' + m : null;
        if (pick !== cur) { trackAuto.pick = pick; changed = true; }
      }
    }
    if (changed) saveTrack();
    this.autoNow = { main: nm ? nm.id : null, at: nm ? nm.at : 0, pick: nm && nm.at ? trackAuto.pick || null : trackAuto.kept || null };
    return this.autoNow;
  }

  /** (1.9.48) Is this tracker row pinned to Focus (or, for a Bounty Board job, are all jobs being tracked)? */
  isTracked(key) {
    return trackPins.has(key) || (key.startsWith('b:') && trackPins.has('b:*'));
  }
  setTrackAllBounties(on) {
    if (on) trackPins.add('b:*');
    else trackPins.delete('b:*');
    saveTrack();
    this.trackHtml = null;
  }
  /**
   * (1.9.48) A quest's progress as it happens, near the top of the screen ("Husks · 2/15"), so nobody has to open the
   * journal to see it. One line per quest, updated in place, gone a few seconds after it last moved.
   */
  /** (2.112.4) The strip of a quest that has just been done goes: the banner says so. */
  progressEnd(key) { const it = this.pops && this.pops.get(key); if (it) { clearTimeout(it.timer); it.el.remove(); this.pops.delete(key); } }
  /** (2.112.4) Is this player new enough that nothing should be told twice? ui/calm.js */
  get calm() { return (this.top || 99) < CALM.second; }
  progress(key, label, n, need, ready = false) {
    let box = $('progress-pops');
    if (!box) {
      box = document.createElement('div');
      box.id = 'progress-pops';
      document.body.appendChild(box);
    }
    this.pops = this.pops || new Map();
    let it = this.pops.get(key);
    if (!it) {
      const el = document.createElement('div');
      el.className = 'ppop';
      el.innerHTML = '<b></b><span></span><i><u></u></i>';
      box.appendChild(el);
      it = { el };
      this.pops.set(key, it);
      while (box.children.length > 4) {
        const first = box.firstElementChild;
        for (const [k, v] of this.pops) if (v.el === first) this.pops.delete(k);
        first.remove();
      }
    }
    it.el.classList.toggle('ready', ready);
    it.el.children[0].textContent = label;
    it.el.children[1].textContent = ready ? 'Done! Hand it in' : `${n}/${need}`;
    it.el.querySelector('u').style.transform = `scaleX(${Math.min(1, n / Math.max(1, need))})`;
    it.el.classList.remove('bump');
    void it.el.offsetWidth;
    it.el.classList.add('bump');
    clearTimeout(it.timer);
    it.timer = setTimeout(() => {
      it.el.remove();
      if (this.pops.get(key) === it) this.pops.delete(key);
    }, ready ? 4500 : 3000);
  }

  /**
   * (2.38.0) The Ember Road, with how many of its stops wait to be claimed. (2.66.0) Ko Ko, 26 Dec 2026: "i could not find the burning guide, which was very easy to for players to see
   * and interact with in maple": it was a small ember by the level; it stands in the dock now, with its name, for as long as a Burning is on, whether this hero burns or not (`burnEvent`).
   */
  emberBtn(p, world) {
    const b = $('ember-btn'), on = onRoad(p) && world.mode === 'explore' && !world.trial && !world.realm && !!p.kindledGiven && (p.burning || roadReady(p).length > 0);
    const ev = !on && !!this.burnEvent && world.mode === 'explore' && !world.trial && !world.realm;
    const n = on ? roadReady(p).length : 0, key = `${on}|${n}|${ev}`;
    if (this.emberKey === key) return;
    this.emberKey = key;
    // (2.78.2) said when a stop with gear is reached, not only shown as a number: a rogue who passed three of them fell twelve times by level 34, one who claimed them twice
    if (on && (p.level || 1) < CALM.chest) return void (this.emberKey = '', b.classList.add('hidden')); // (2.111.0) the first chest is told of once the first steps are taken
    if (on && n > this.emberN && roadReady(p).some((R) => R.gives.some(([id]) => EMBER_CHEST[id]))) this.feedText('The Ember Road has a chest of gear for you: click Burning.');
    this.emberN = n;
    b.classList.toggle('hidden', !on && !ev);
    b.classList.toggle('ready', n > 0);
    b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2c1 4 6 6 6 12a6 6 0 0 1-12 0c0-3 2-4 2.500-7C10 8 11 9 11 10.500 12.500 8 12.500 5 12 2z" fill="#ff8a2a"/><path d="M12 11c.5 2 3 3 3 5.500a3 3 0 0 1-6 0C9 14.500 11 14 12 11z" fill="#ffe59a"/></svg><i>Burning</i>' + (n ? `<b>${n}</b>` : '');
    b.title = n ? `The Ember Road: ${n} gift${n === 1 ? '' : 's'} to claim` : ev ? 'A Burning is on: a new character levels faster' : 'The Ember Road';
    b.setAttribute('aria-label', b.title);
  }

  /** Text that pops up at a world position and drifts upward. */
  float(renderer, x, y, z, text, cls = '', stack = null) {
    if (this.floatCount > 40) return;
    const s = renderer.project(x, y, z);
    if (!s.visible) return; // (0.85) behind the camera, over the shoulder
    // (2.12.4) hits on one enemy in quick succession stack upward, one over the last (as MapleStory's do), so a flurry
    // reads as a column of numbers rather than a pile
    let lift = 0;
    if (stack != null) {
      if (!this.stacks) this.stacks = new Map();
      const now = performance.now(), st = this.stacks.get(stack);
      const n = st && now - st.t < 650 ? Math.min(7, st.n + 1) : 0;
      this.stacks.set(stack, { n, t: now });
      if (this.stacks.size > 200) this.stacks.clear();
      lift = n * 21;
    }
    if (stack == null && cls.includes('word') && !cls.includes('speech')) {
      // (2.112.4) words over the same heads at the same moment stand one above the other ("Stunned", "Launched" and "Dodged" lay in one heap); the same word twice in one place is said once
      const now = performance.now(), W = this.words = (this.words || []).filter((w) => now - w.t < 700), near = (y1) => W.find((w) => Math.abs(w.x - s.x) < 110 && Math.abs(w.y - y1) < 25);
      if (W.some((w) => w.text === text && Math.abs(w.x - s.x) < 60 && Math.abs(w.y - s.y) < 40) || W.filter((w) => w.text === text).length >= 2) return; // (2.121.0) and no word more than twice at once: "Launched" over ten heads says it no better
      for (let k = 0; k < 4 && near(s.y - lift); k++) lift += 27;
      W.push({ x: s.x, y: s.y - lift, t: now, text });
    }
    const el = document.createElement('div');
    el.className = 'float ' + cls;
    // (0.72.1) the text in its own span: a crit's pop scales the span, never the placed box (scaling the
    // box scaled its position too, so crits flew in from the right)
    const inner = document.createElement('span');
    // (2.13.1) a hit's number drawn (ui/dmgnum.js), when the faces are loaded; the text stands in until then
    const art = this.numberArt && cls.includes(' dmg') ? this.numberArt(text, cls) : null;
    if (art) { inner.appendChild(art); el.classList.add('drawn'); } else inner.textContent = text;
    el.appendChild(inner);
    const jitter = cls.includes('word') ? 0 : stack != null ? (Math.random() - 0.5) * 10 : (Math.random() - 0.5) * 36;
    el.style.transform = `translate(${Math.round(s.x + jitter)}px, ${Math.round(s.y - lift)}px) translate(-50%, -50%)`;
    this.worldUi.appendChild(el);
    this.floatCount++;
    el.addEventListener('animationend', (e) => {
      if (e.target !== el) return; // (0.72.1) the crit's own pop ends first; only the float's rise removes it
      el.remove();
      this.floatCount--;
    });
  }

  /**
   * (2.78.2) What a hero loses and gets back, each on its own side of them (lost on the left, health back on the right, mana above that), and what comes within half a second of the last added to it: one number that
   * grows, where five lay on top of each other. `key`: whose, and which kind; `say(sum)`: the words for it.
   */
  tally(renderer, key, amount, x, y, z, cls, side, say) {
    if (!(amount > 0)) return;
    const s = renderer.project(x, y, z); if (!s.visible) return;
    const T = this.tallies || (this.tallies = new Map()), now = performance.now(), was = T.get(key), place = (el) => { el.style.transform = `translate(${Math.round(s.x + side * 60)}px, ${Math.round(s.y - (cls.includes('mana') ? 24 : 0))}px) translate(-50%, -50%)`; };
    if (was && was.el.isConnected && now - was.at < 550 && now - was.from < 3000) {
      was.sum += amount; was.at = now; was.el.firstChild.textContent = say(was.sum); place(was.el);
      const a = was.el.getAnimations()[0]; if (a) a.currentTime = 110; // (back to where it stands full, not faded in again)
      return;
    }
    if (this.floatCount > 40) return;
    const el = document.createElement('div'), inner = document.createElement('span'); el.className = 'float ' + cls; inner.textContent = say(amount); el.appendChild(inner); place(el);
    this.worldUi.appendChild(el); this.floatCount++; T.set(key, { el, sum: amount, at: now, from: now }); if (T.size > 40) T.clear();
    el.addEventListener('animationend', (e) => { if (e.target !== el) return; el.remove(); this.floatCount--; });
  }

  /**
   * (0.99) A speech bubble over someone (who: their name; at: () => their spot, or a fixed { x, y, z }) for
   * `dur` seconds, following them. Off screen, it waits at the edge it would be beyond.
   */
  say(renderer, at, who, text, dur = 3) {
    if (!this.bubbles) this.bubbles = [];
    for (const b of this.bubbles.filter((o) => o.who === who)) b.left = 0; // one at a time each
    const el = document.createElement('div');
    el.className = 'say-bubble';
    el.innerHTML = '<b></b><span></span>';
    el.firstChild.textContent = who;
    el.lastChild.textContent = text;
    this.worldUi.appendChild(el);
    this.bubbles.push({ el, at, who, left: Math.max(2.2, dur + 0.8), renderer });
  }
  /** (0.99.4) Take down speech bubbles (all, or those whose speaker's name passes `keep(name) === false`). */
  clearBubbles(keep = () => false) {
    for (const b of this.bubbles || []) if (!keep(b.who)) b.left = 0;
  }
  updateBubbles(dt) {
    if (!this.bubbles || !this.bubbles.length) return;
    for (const b of this.bubbles) {
      b.left -= dt;
      const p = typeof b.at === 'function' ? b.at() : b.at;
      if (b.left <= 0 || !p) {
        b.el.remove();
        b.done = true;
        continue;
      }
      const s = b.renderer.project(p.x, p.y || 2.6, p.z);
      const W = window.innerWidth, H = window.innerHeight;
      // (0.99.2) a speaker out of sight: low in the middle, over the prompts (not on the compass), without a tail
      const x = Math.max(110, Math.min(W - 110, s.visible ? s.x : W / 2)), y = s.visible ? Math.max(110, Math.min(H - 160, s.y)) : H - 190;
      b.el.classList.toggle('off', !s.visible);
      b.el.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px) translate(-50%, -100%)`;
      b.el.style.opacity = b.left < 0.4 ? b.left / 0.4 : 1;
    }
    this.bubbles = this.bubbles.filter((b) => !b.done);
  }

  /**
   * (1.48) A rare thing happened: the banner in a gold frame, and it stays 7 seconds. Ko Ko: "wish struck notifications
   * and other rare events should linger longer for players to appreciate, with special borders".
   */
  rare(title, sub = '', kind = null) {
    // (1.65) Ko Ko: "Players should be able to control when the rare event notification pops up": a kind unticked in
    // Settings is still told, as a line in the feed, and keeps the middle of the screen clear.
    if (kind && this.rareOff && this.rareOff[kind]) return this.feedText(sub ? `${title}: ${sub}` : title);
    if (document.body.classList.contains('in-battle')) { // (2.124.1) beside the locals the head of the page is the battle's: what has happened is told once it is over, the last of it big and the rest as lines
      (this.afterBattle = this.afterBattle || []).push([title, sub]); if (this.afterT) return;
      this.afterT = setInterval(() => { if (document.body.classList.contains('in-battle')) return; clearInterval(this.afterT); this.afterT = null; const L = this.afterBattle.splice(0), last = L.pop(); for (const [t, s] of L.slice(-3)) this.feedText(s ? `${t}: ${s}` : t); if (last) this.banner(last[0], last[1], true); }, 1500); return;
    }
    this.banner(title, sub, true);
  }
  /**
   * (2.84.2) Ko Ko: a rune's "explanation disappears too fast, and do not have unique icons to identify, and the text may be too long". One small card at the top for as long as there is a rune to know
   * about: its own picture, its name, what it does in a few words, and the time it has. Standing on the map, being taken, its power on, and then the EXP alone.
   */
  runeCard(world, hv) {
    const el = $('rune-card'); if (!el) return; const p = world.player, ex = world.mode === 'explore' && p, U = ex && p.rune && RUNES[p.rune.k] ? p.rune : null, H = !U && ex && hv && hv.kind === 'rune' ? hv : null, D = U ? RUNES[U.k] : H ? RUNES[H.rune] : null, clock = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
    const exp = ex && p.runeLeft > 0 ? clock(p.runeLeft) : '', wait = H && p.runeWait > 0 ? Math.ceil(p.runeWait / 60) : 0;
    if (!D && !exp) { if (this.runeKey) { this.runeKey = ''; el.className = 'hidden'; } return; }
    const key = `${U ? 'on' : H ? 'up' : 'exp'}|${U ? U.k : H ? H.rune : ''}|${wait}|${exp ? 1 : 0}`;
    if (key !== this.runeKey) {
      this.runeKey = key; el.className = U ? 'on' : H ? 'up' : 'exp'; el.style.setProperty('--rc', D ? `#${D.color.toString(16).padStart(6, '0')}` : '#ffe29a');
      el.innerHTML = D ? `<img src="icons/${D.icon}.webp" alt="" draggable="false"><div><b>${D.name}</b><span>${D.short}</span>${U ? '' : wait ? `<small>You took one just now. The next in ${wait} min</small>` : `<small class="rc-do">Step into its ring: 1 min of this, ${Math.round(EVENTS.rune.secs / 60)} min of double EXP</small>`}</div><i class="rc-t"></i>${exp ? '<em><img src="icons/hs_exp.webp" alt="" draggable="false"><span>EXP x2</span><u></u></em>' : ''}<s></s>` : '<em><img src="icons/hs_exp.webp" alt="" draggable="false">Twice the EXP <u></u></em>';
    }
    const t = el.querySelector('.rc-t'), x = el.querySelector('u'), b = el.querySelector('s'), left = U ? clock(Math.ceil(U.t)) : H ? clock(Math.max(0, H.t)) : '';
    if (t && t.textContent !== left) t.textContent = left; if (x && x.textContent !== exp) x.textContent = exp;
    if (b) b.style.transform = `scaleX(${(U ? U.t / 60 : H ? Math.max(0, H.t) / EVENTS.rune.life : 0).toFixed(3)})`;
  }

  banner(title, sub = '', rare = false) {
    const el = $('banner');
    clearTimeout(this.bannerLater);
    { const mk = $('multi-kill'); if (mk && mk.classList.contains('on')) { this.bannerLater = setTimeout(() => this.banner(title, sub, rare), 500); return; } } // (2.113.1) every banner waits for a Multi Kill to clear: the Festival's and a level's lay under it
    if (!rare && el.classList.contains('rare') && this.rareUntil > performance.now()) return; // an ordinary banner does not push a rare one off the screen
    el.classList.toggle('rare', !!rare);
    if (rare) this.rareUntil = performance.now() + 5500; // (1.103.1) five and a half seconds (it was seven)
    else if (el.classList.contains('rare') === false) el.style.top = ''; // (an ordinary banner keeps its own place)
    $('banner-title').textContent = title;
    $('banner-sub').textContent = sub;
    el.classList.remove('show');
    void el.offsetWidth;
    el.classList.add('show');
    popFresh(el); // (1.73) Ko Ko: big pop-ups cannot be clicked away in their first second (ui/popguard.js)
    // (1.105.2) gone when it has faded: a banner left 'show' at no opacity caught every click over it (its words are
    // clickable while shown) until the next banner, which ate right-clicks meant as moves
    if (!el.dataset.endsOn) { el.dataset.endsOn = '1'; el.addEventListener('animationend', (ev) => { if (ev.target === el && !ev.pseudoElement && (ev.animationName === 'banner' || ev.animationName === 'bannerRare')) el.classList.remove('show'); }); }
  }

  /**
   * A tip over the skills. (2.66.0) Ko Ko, 26 Dec 2026: "this specific rectangle tip with a color strip in the left does not look good to me ... often it is too long and obstructs the
   * player which can be annoying. try to keep the tips short but concise, with the option to expand if needed (maybe a button)". One short line on a soft shade, no box; if there is
   * more to say, a small More opens it. The line is the text up to its first full stop (test/hints.test.mjs keeps every one short).
   */
  hint(text, seconds = 6) {
    const el = $('hint'), cut = hintParts(text);
    el.textContent = '';
    const b = document.createElement('b');
    b.textContent = cut.lead;
    el.appendChild(b);
    if (cut.rest) {
      const m = document.createElement('button');
      m.type = 'button'; m.className = 'hint-more'; m.textContent = 'More';
      const rest = document.createElement('span');
      rest.textContent = cut.rest;
      el.append(m, rest);
    }
    el.classList.remove('hidden', 'open', 'in');
    void el.offsetWidth; el.classList.add('in');
    this.hintTimer = Math.min(seconds, cut.rest ? 7 : 5);
  }
  /** More, pressed: the rest of the tip, for as long as it takes to read. */
  hintOpen() {
    const el = $('hint'), rest = el.querySelector('span');
    if (!rest) return;
    el.classList.add('open');
    this.hintTimer = 5 + rest.textContent.length / 14;
  }

  /**
   * (1.16.24) While a Wyrmshot is drawn: a timing bar over the skill bar. Five stages, a second each; the gold notch
   * just after each stage is the Perfect moment (let go while the needle is in it). The stages reached light up.
   */
  updateDrawMeter(world) {
    const p = world.player, h = p && p.hold;
    const def = h && world.kit && world.kit[h.slot];
    const on = !!(def && def.type === 'wyrmshot' && h.type === 'charge' && !p.dead);
    let el = $('draw-meter');
    if (!on) { if (el && !el.classList.contains('hidden') && !el.classList.contains('result')) el.classList.add('hidden'); return; }
    const C = def.charge, step = C.step || C.maxT, n = C.stages || 1, span = n * step + C.perfect + 0.35;
    if (!el) {
      el = document.createElement('div');
      el.id = 'draw-meter';
      document.body.appendChild(el);
    }
    if (el.dataset.built !== String(n)) {
      el.dataset.built = String(n);
      let zones = '';
      for (let i = 1; i <= n; i++) zones += `<i class="dm-perfect" style="left:${((i * step) / span) * 100}%;width:${(C.perfect / span) * 100}%"></i><b class="dm-stage" style="left:${((i * step) / span) * 100}%">${i}</b>`;
      el.innerHTML = `<div class="dm-title">Wyrmshot · let go in the gold for a Perfect shot</div><div class="dm-track"><span class="dm-fill"></span>${zones}<span class="dm-needle"></span></div><div class="dm-result"></div>`;
    }
    el.classList.remove('hidden', 'result', 'hit', 'miss');
    const t = Math.min(span, h.t || 0);
    const stage = Math.min(n, Math.floor(t / step + 1e-6));
    const inGold = stage >= 1 && t - stage * step <= C.perfect;
    el.querySelector('.dm-fill').style.width = `${(t / span) * 100}%`;
    el.querySelector('.dm-needle').style.left = `${(t / span) * 100}%`;
    el.classList.toggle('gold', inGold);
    el.querySelectorAll('.dm-stage').forEach((b, i) => b.classList.toggle('lit', i < stage));
  }
  /** (1.16.24) A Wyrmshot let go: the meter shows how it went for a moment (Perfect, or how early or late). */
  drawResult(ev) {
    const el = $('draw-meter');
    if (!el) return;
    el.classList.remove('hidden', 'gold');
    el.classList.add('result', ev.timing === 'perfect' ? 'hit' : 'miss');
    const r = el.querySelector('.dm-result');
    if (r) r.textContent = ev.timing === 'perfect' ? `PERFECT · stage ${ev.stage}` : ev.timing === 'early' ? `${ev.off.toFixed(2)} s too early for stage ${ev.stage + 1} · stage ${ev.stage}` : ev.timing === 'late' ? `${ev.off.toFixed(2)} s late · stage ${ev.stage}` : 'A tap: hold to draw';
    clearTimeout(this.drawResultT);
    this.drawResultT = setTimeout(() => { el.classList.remove('result', 'hit', 'miss'); el.classList.add('hidden'); }, 1400);
  }

  screenFlash(strength) {
    const el = $('flash');
    el.style.transition = 'none';
    el.style.opacity = strength;
    void el.offsetWidth;
    el.style.transition = 'opacity 0.35s ease-out';
    el.style.opacity = 0;
  }

  feedItem(item, { equipped, upgrade }) {
    const el = document.createElement('div');
    el.className = 'feed-item';
    el.style.color = RARITIES[item.rarity].color;
    el.style.borderRightColor = RARITIES[item.rarity].color; // (1.102) the rim in the piece's own colour
    el.textContent = itemName(item);
    if (item.rv === 5 && !item.starter && !item.eternal) { const lv = document.createElement('b'); lv.className = 'fi-lv'; lv.textContent = `Lv ${item.tier}`; el.prepend(lv); } // (2.108.0)
    if (equipped || upgrade) {
      const up = document.createElement('span');
      up.className = 'up';
      up.textContent = equipped ? 'equipped' : '▲ upgrade';
      el.appendChild(up);
    }
    this.feedPush(el);
  }
  feedText(text) {
    // (2.51.2) the same line again while the last one still shows: one line that counts, not a pile of them
    const last = $('feed').lastElementChild;
    if (last && last._line === text) {
      last._n++;
      let c = last.querySelector('.feed-n');
      if (!c) { c = document.createElement('span'); c.className = 'feed-n'; last.appendChild(c); }
      c.textContent = ` ×${last._n}`;
      last.style.animation = 'none'; void last.offsetWidth; last.style.animation = 'feed 8s -0.4s forwards';
      return;
    }
    const el = document.createElement('div');
    el._line = text; el._n = 1;
    el.className = 'feed-item';
    if (/^(Found|Bought|Crafted|Put in storage|Taken from storage)\b|^\+/.test(text)) { const g = goodImg(String(text).replace(/<[^>]+>/g, ''), 'small'); if (g) el.insertAdjacentHTML('beforeend', g); } // (2.52.0) what was found, seen
    // (1.11) plain text, except a key in <kbd>…</kbd> (built as an element, never parsed as HTML)
    String(text).split(/(<kbd>[^<]{1,12}<\/kbd>)/).forEach((part) => {
      const k = /^<kbd>([^<]{1,12})<\/kbd>$/.exec(part);
      if (k) { const kb = document.createElement('kbd'); kb.textContent = k[1]; el.appendChild(kb); }
      else if (part) el.appendChild(document.createTextNode(part));
    });
    this.feedPush(el);
  }
  /** (1.11.2) A feed line that starts with a name in its colour (a rarity), then plain text. */
  feedColored(name, color, rest = '') {
    const el = document.createElement('div');
    el.className = 'feed-item';
    const b = document.createElement('span');
    b.style.color = color;
    b.textContent = name;
    el.append(b, document.createTextNode(rest));
    this.feedPush(el);
  }
  feedPush(el) {
    const feed = $('feed');
    feed.appendChild(el);
    while (feed.children.length > 5) feed.firstChild.remove();
    this.feedFit();
    el.addEventListener('animationend', () => el.remove());
  }
  /** (2.61.1) Only as many lines as fit under the quest list: a good kill's lines climbed over it. (2.112.4) Looked at when the list grows too: a new quest's row came down over them. */
  feedFit() {
    const feed = $('feed'); if (!feed.firstElementChild) return;
    const q = $('quest-track'), r = q && q.offsetParent !== null ? q.getBoundingClientRect() : null;
    if (r && r.height) while (feed.children.length > 1 && feed.getBoundingClientRect().top < r.bottom + 4) feed.firstChild.remove();
  }

  setGearBadge(n) {
    for (const id of ['gear-badge', 'town-gear-badge']) {
      const b = $(id);
      b.textContent = n > 99 ? '99+' : n;
      b.classList.toggle('hidden', n <= 0);
    }
  }

  /**
   * Name, level and health over each party member. (1.12.10) And over you, your name and title (no bar: yours is
   * below). Name tags: 'all' (names and titles), 'names', or 'off' (just the health bars), from Settings or the
   * Names chip in the server bar; near a living boss they shrink and fade, and the titles go, so the fight reads.
   */
  updateAllies(world, renderer) {
    if (!this.allyTags) this.allyTags = new Map();
    const list = world.mode === 'explore' && world.allies ? world.allies().slice() : [];
    const tagMode = this.nameTags || 'all';
    document.body.dataset.tags = tagMode;
    const me = world.player;
    if (world.mode === 'explore' && tagMode !== 'off' && !me.dead && renderer.heroGroup) {
      // (1.12.10) your own, so you see what others see over you; (1.21) always now: your rank is worth seeing
      const g = renderer.heroGroup();
      if (g) list.push({ pid: 'me', name: this.myName || 'You', level: world.shownLevel ? world.shownLevel(me) : me.level, title: titleOf(me) || undefined, job: me.spec && me.job && me.job[me.spec] && !world.trial ? me.spec : undefined, x: g.x, z: g.z, mine: true, hp: 1, maxHp: 1, cls: world.cls, sticker: me.sticker ? me.sticker.id : null });
    }
    // (1.87) echoes: this map, another channel or tier (faint, and named so you can find them)
    if (world.mode === 'explore' && world.map && renderer.echoMap === world.map.id) for (const e of renderer.echoList || []) list.push({ pid: 'echo:' + e.pid, epid: e.pid, name: e.name, level: e.ch ? `channel ${e.ch}` : 'elsewhere', echo: true, x: e.x, z: e.z, hp: 1, maxHp: 1, cls: e.cls });
    const bossNear = list.length > 0 && world.enemies.some((e) => e.def.boss && !e.dead && Math.hypot(e.x - me.x, e.z - me.z) < 30);
    document.body.classList.toggle('tags-bossing', bossNear);
    // (1.21) in a fight, the tags step back (fainter) so the fight reads; near a boss they shrink as well (above)
    const fighting = !bossNear && list.length > 0 && world.enemies.some((e) => !e.dead && !e.def.boss && Math.hypot(e.x - me.x, e.z - me.z) < 12);
    document.body.classList.toggle('tags-fighting', fighting);
    // (0.81) the Wishkeep's heroes, and (when hurt or in a Tide) its buildings, with the same plates
    for (const tr of world.troops || []) list.push({ pid: 'troop:' + tr.id, name: tr.name, level: `level ${tr.lvl}`, dead: !!tr.dead, hurt: !!tr.dead, hp: tr.hp, maxHp: tr.maxHp, x: tr.x, z: tr.z, troop: true, color: tr.rar ? RARITIES[tr.rar].color : null }); // (0.82) in their rarity's colour
    for (const f of bandOf(world)) list.push({ pid: 'troop:b_' + f.id, name: f.name, level: '', dead: !!f.down, hurt: !!f.down, hp: f.hp, maxHp: f.maxHp, x: f.x, z: f.z, troop: true, color: null }); // (2.114.0)
    const night = world.tide && world.tide.state === 'on';
    for (const b of world.keepBuilds || []) {
      if (!night && b.hp >= b.max) continue;
      list.push({ pid: 'build:' + b.id, name: b.id === 'hearth' ? 'The Hearth' : (HALLS[b.id] && HALLS[b.id].name) || b.id, level: b.hp <= 0 ? 'wrecked' : b.wardT > 0 ? 'warded' : `${Math.ceil((b.hp / b.max) * 100)}%`, dead: b.hp <= 0, hp: b.hp, maxHp: b.max, x: b.x, z: b.z, build: true, y: b.id === 'hearth' ? 4.2 : 5.6 });
    }
    const seen = new Set();
    for (const a of list) {
      let t = this.allyTags.get(a.pid);
      if (!t) {
        const el = document.createElement('div');
        el.className = 'ally-tag';
        el.innerHTML = '<u class="alfg"></u><s class="arank"></s><i></i><b></b><div class="abar"><div class="afill"></div></div>'; // (1.21) the rank over the name; (1.87) a party search over that
        if (a.troop) el.classList.add('troop');
        if (a.mine) el.classList.add('mine');
        if (a.build) el.classList.add('build');
        if (a.echo) el.classList.add('echo');
        this.worldUi.appendChild(el);
        t = { el, name: el.querySelector('b'), title: el.querySelector('i'), rank: el.querySelector('.arank'), lfg: el.querySelector('.alfg'), fill: el.querySelector('.afill'), key: '', tkey: null, rkey: null, lkey: null };
        this.allyTags.set(a.pid, t);
      }
      seen.add(a.pid);
      t.el.classList.toggle('stranger', !a.mine && !a.troop && !a.build && !a.mate); // (1.87) not of your party: no health bar
      const L = !a.mine && !a.troop && !a.build && this.lfgFor ? this.lfgFor(a.echo ? a.epid : a.pid) : null; // (1.87) looking for a party
      const lkey = L ? `${L.why}|${L.map}` : '';
      if (t.lkey !== lkey) {
        t.lkey = lkey;
        t.lfg.textContent = L ? `Looking for a party${L.why && L.why !== 'any' ? `: ${({ level: 'levelling', quests: 'quests', breach: 'a Breach', wyrm: 'a wild dragon', boss: 'a boss' })[L.why] || ''}` : ''}` : '';
        t.lfg.style.display = L ? '' : 'none';
      }
      const key = `${a.name}${a.level ? ` · ${a.level}` : ''}${a.hurt ? ' · hurt' : a.dead && !a.build ? ' · down' : ''}`;
      // (1.21) a player's rank: their account's best, in its colour, their name in it too; and on a class weaker than
      // their best, that class's rank beside it (so no one is carried on a rank that isn't theirs here)
      const rk = !a.troop && !a.build && !a.echo && this.rankFor ? this.rankFor(a.pid) : null;
      const R = rk && (CONFIG.NIGHTMARE_ON || rk.ess > 0) ? rankOf(rk.ess) : null; // (2.56.0) no lowest rank over everyone while there is no way to raise it
      const low = !!(rk && rk.cls && a.cls && rk.cls !== a.cls && rankIndex(rk.here) < R.i);
      const rkey = R ? `${R.id}|${low ? rankOf(rk.here).id : ''}|${a.cls || ''}` : '';
      if (t.rkey !== rkey) {
        t.rkey = rkey;
        t.rank.style.display = R ? '' : 'none';
        if (R) {
          t.rank.innerHTML = `${R.name}${low ? ` <em>${CLASSES[a.cls] ? CLASSES[a.cls].name : a.cls}: ${rankOf(rk.here).name.split(' ')[0]}</em>` : ''}`;
          t.rank.style.setProperty('--rc', rankCss(R));
          t.el.dataset.rank = R.id;
          t.el.classList.toggle('rglow', !!R.glow);
        }
        t.key = '';
      }
      if (t.key !== key) {
        t.key = key;
        t.name.textContent = key;
        t.name.style.color = a.color || (R && !a.dead ? rankCss(R) : '');
        t.el.classList.toggle('down', !!a.dead); // (1.74.28) a true or false: undefined flips it every frame
      }
      const jobName = a.job && JOBS[a.job] ? JOBS[a.job].name : '';
      if (t.tkey !== (a.title || '') + '|' + jobName) {
        // (1.9.3) the title they wear; (1.24) and what they advanced into, in its colour
        t.tkey = (a.title || '') + '|' + jobName;
        t.title.innerHTML = (jobName ? `<span class="tag-job" style="--job:#${JOBS[a.job].color.toString(16).padStart(6, '0')}">${jobName}</span>` : '') + (jobName && a.title ? ' · ' : '') + (a.title ? String(a.title).replace(/[<>&]/g, '') : '');
        t.title.style.display = a.title || jobName ? '' : 'none';
      }
      t.fill.style.transform = `scaleX(${Math.max(0, Math.min(1, a.hp / a.maxHp))})`;
      // (0.82.6) over the model as it is drawn (it glides between updates), not where it is headed
      const v = a.echo ? renderer.echoViews && renderer.echoViews.get(a.epid) : !a.build && !a.mine && renderer.allyViews && renderer.allyViews.get(a.pid);
      const at = v && v.model.group.visible ? v.model.group.position : a;
      // (23 Dec) a sticker stands between the head and the name: the name was written across its face
      const lift = a.sticker && !a.dead ? (STICKER_BY_ID[a.sticker] && STICKER_BY_ID[a.sticker].chibi ? 2.45 : 1.5) : 0;
      t.lift = Math.abs(lift - (t.lift || 0)) < 0.02 ? lift : (t.lift || 0) + (lift - (t.lift || 0)) * 0.3;
      const s = renderer.project(at.x, (a.y || 2.9) + t.lift, at.z);
      t.el.style.visibility = s.visible ? '' : 'hidden'; // (0.85) nothing behind the camera, over the shoulder
      t.el.style.transform = `translate(${Math.round(s.x)}px, ${Math.round(s.y)}px) translate(-50%, -100%)`;
    }
    for (const [pid, t] of this.allyTags) {
      if (seen.has(pid)) continue;
      t.el.remove();
      this.allyTags.delete(pid);
    }
  }

  /** (0.81) In a Tide, the keeper's words over the hero's skills: what each costs, and when it is ready. */
  updateMiracles(world) {
    const el = $('miracles');
    const t = world.tide;
    const on = !!(t && t.state === 'on' && world.map && world.map.id === 'wishkeep' && !world.keepVisit); // (0.82.2) the miracles are the keeper's
    document.body.classList.toggle('keep-guest', !!(world.keepVisit && world.map && world.map.id === 'wishkeep')); // (0.82.5) a visitor's skills are greyed: they do nothing here
    el.classList.toggle('hidden', !on);
    document.body.classList.toggle('god', on); // (0.81.1) the hero's own skill bar dims: they do not fight here
    if (!on) return (this.mirKey = null);
    const faith = world.player.keep ? world.player.keep.faith : 0;
    const key = MIRACLE_IDS.map((m) => `${Math.ceil((t.mcd && t.mcd[m]) || 0)}`).join('|') + '|' + faith;
    if (key === this.mirKey) return;
    this.mirKey = key;
    if (!el.dataset.tips) {
      // (0.87) hover a card: what it does, as the skill bar's tooltips do
      el.dataset.tips = '1';
      el.addEventListener('mouseover', (ev) => {
        const c = ev.target.closest && ev.target.closest('.mir');
        if (c && c.dataset.tip) this.tooltip.show(() => MIRACLE_TIPS[c.dataset.tip] || '', c);
      });
      el.addEventListener('mouseout', (ev) => {
        if (!ev.relatedTarget || !el.contains(ev.relatedTarget)) this.tooltip.hide();
      });
    }
    const tipId = (k) => MIRACLE_IDS.find((m) => MIRACLES[m].key === k);
    const card = (k, name, cost, cd, max, desc, extra = '') => `<div class="mir${cd > 0 ? ' cool' : ''}${faith < cost ? ' poor' : ''}${extra}" data-tip="${tipId(k)}"><kbd>${k.toUpperCase()}</kbd> <b>${name}</b>${cost} Faith${cd > 0 ? ` · ${Math.ceil(cd)}s` : ''}<i style="width:${cd > 0 ? Math.round((1 - cd / max) * 100) : 100}%"></i></div>`;
    el.innerHTML = MIRACLE_IDS.map((m) => card(MIRACLES[m].key, MIRACLES[m].name, MIRACLES[m].faith, (t.mcd && t.mcd[m]) || 0, MIRACLES[m].cd, MIRACLES[m].desc)).join('');
  }

  /** "Room K7QXM · 3 players", top of the screen, while in a room. */
  setRoom(info) {
    this.roomInfo = info;
    const el = $('room-badge');
    el.classList.toggle('hidden', !info);
    document.body.classList.toggle('in-room', !!info);
    if (!info) return;
    const ping = info.ping ? ` · <span class="ping ${info.ping > 120 ? 'bad' : info.ping > 50 ? 'meh' : 'good'}" title="Round trip to ${info.host ? 'your slowest friend' : 'the host'}${info.relay ? ', through a relay server (a direct connection could not be made)' : ''}">${info.ping} ms${info.relay ? ' · relay' : ''}</span>` : '';
    const html = info.alone
      ? `Playing alone · <b>online</b>${ping}` // (0.57.1) your online character, a Haven of your own
      : info.server
      ? `Server world <b>${info.code}</b> · ${info.players} online${ping} · <span class="rb-players" title="Everyone on this world (press O)"><kbd>O</kbd> players</span> · <kbd>Enter</kbd> chat · <button type="button" class="rb-names" title="Name tags over other players: click to change">Names: ${{ all: 'on', names: 'no titles', off: 'off' }[this.nameTags || 'all']}</button>`
      : `Room <b>${info.code}</b> · ${info.players} player${info.players === 1 ? '' : 's'}${info.host ? ' · hosting' : ''}${ping}`;
    if (el.innerHTML !== html) el.innerHTML = html;
  }

  reset() {
    for (const bar of this.bars.values()) bar.el.remove();
    this.bars.clear();
    this.worldUi.querySelectorAll('.float').forEach((el) => el.remove());
    this.floatCount = 0;
    $('feed').innerHTML = '';
    $('hint').classList.add('hidden');
    this.lastPosture = null;
    document.body.classList.remove('slowmo');
  }
}

/** One shared tooltip element that follows whatever is hovered. */
export class Tooltip {
  /** Shift held: ability tooltips show their calculation (0.52). */
  static shift = false;
  constructor() {
    this.el = $('tooltip');
    this.last = null;
    const flip = (on) => {
      if (Tooltip.shift === on) return;
      Tooltip.shift = on;
      document.body.classList.toggle('detail-peek', on); // (1.12.8) the detailed wording, everywhere (set here first, so the size below is the new one)
      // a tooltip is built again (and placed again: the detail makes it taller), so it shows or hides the details at once
      if (this.last && !this.el.classList.contains('hidden')) this.show(...this.last);
    };
    window.addEventListener('keydown', (e) => e.key === 'Shift' && flip(true));
    window.addEventListener('keyup', (e) => e.key === 'Shift' && flip(false));
    window.addEventListener('blur', () => flip(false));
  }
  show(content, anchor, rarityColor, immortal = false) {
    this.last = [content, anchor, rarityColor, immortal];
    const html = typeof content === 'function' ? content() : content;
    if (!html) return;
    this.el.innerHTML = keyed(html); // (1.33) a skill named by its old letter reads as the key it is on now
    this.el.style.setProperty('--rarity', rarityColor || '');
    this.el.classList.toggle('immortal', immortal === true);
    this.el.classList.toggle('eternal', immortal === 'eternal'); // (0.71)
    this.el.classList.remove('hidden');
    this.anchor = anchor; this.place();
    // (2.77.4) placed again when it turns out taller than it was (a picture in, a font in): what grew ran under the bottom of the screen
    if (!this.grown && typeof ResizeObserver !== 'undefined') { this.grown = new ResizeObserver(() => { if (!this.el.classList.contains('hidden')) this.place(); }); this.grown.observe(this.el); }
  }
  /**
   * (2.77.4) Ko Ko, 28 Dec 2026: "I would rather that nothing is hidden below the task bar, but also without harming the readability. I think perhaps if players hold shift mode should center the item from the
   * screen and leave a gap from the taskbar so the player knows they are reading the full description". Always a gap of GAP all round; with Shift held a piece of gear is in the middle of the screen; too tall for
   * it, it is laid out in two columns, and only then made smaller.
   */
  place() {
    const anchor = this.anchor, GAP = 18, el = this.el; if (!anchor || this.placing) return;
    this.placing = true; el.classList.remove('two'); el.style.zoom = '';
    const long = Tooltip.shift && !!el.querySelector('.tt-stat, .tt-facts'), tall = () => el.getBoundingClientRect().height > window.innerHeight - GAP * 2;
    if (tall()) el.classList.add('two');
    if (tall()) { const was = parseFloat(getComputedStyle(el).zoom) || 1; el.style.zoom = String(Math.max(0.6, was * (window.innerHeight - GAP * 2) / el.getBoundingClientRect().height)); }
    const r = anchor.getBoundingClientRect();
    // (1.74.29) Text size (Settings) zooms the tooltip: measured as drawn, and placed in its own zoomed pixels
    const z = parseFloat(getComputedStyle(this.el).zoom) || 1;
    const own = this.el.getBoundingClientRect();
    const tw = own.width || this.el.offsetWidth;
    const th = own.height || this.el.offsetHeight;
    let x = r.left + r.width / 2 - tw / 2;
    let y = r.top - th - 10;
    if (y < 8) y = r.bottom + 10;
    if (long) { x = (window.innerWidth - tw) / 2; y = (window.innerHeight - th) / 2; }
    x = Math.max(8, Math.min(window.innerWidth - tw - 8, x));
    y = Math.max(GAP, Math.min(window.innerHeight - th - GAP, y));
    // (2.108.0) too tall to stand above or below what it is about: beside it, not over it
    if (!long && y < r.bottom && y + th > r.top && x < r.right && x + tw > r.left) { if (r.right + 12 + tw < window.innerWidth - 8) x = r.right + 12; else if (r.left - 12 - tw > 8) x = r.left - 12 - tw; }
    this.el.style.left = x / z + 'px';
    this.el.style.top = y / z + 'px';
    this.placing = false;
  }
  hide() {
    this.el.classList.add('hidden');
  }
}
