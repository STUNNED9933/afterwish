// (1.74.15) Ko Ko, 11 December 2026: "can you also make a page where players can understand all the terms again if they
// forget or return to the game after a while? things like tempo and their class debuffs etc. Maybe also their class
// passives in a concise manner."
// The Glossary (pause menu, and the Help page): the game's own words in a line each, your own hero first, then every
// class and subclass. The passives, marks and reactions are read from the game's data (sim/classes, talents, skillbook,
// chains), so they stay true when a skill changes; the general words use the sim's own numbers (FLOW, CHAIN, CONFIG).
// A line each by default; the full text opens under it. A filter box finds a word.
import { CLASSES } from '../sim/classes.js';
import { SPECS } from '../sim/talents.js';
import { BOOK, PASSIVE_SLOTS, PASSIVE_LEVELS } from '../sim/skillbook.js';
import { CLASS_SKILLS, SPEC_CLASS_SKILLS } from '../sim/classskills.js';
import { REACTIONS, CHAIN } from '../sim/chains.js';
import { FLOW } from '../sim/signature.js';
import { CONFIG } from '../config.js';
import { SKILL_SHORT } from './skillshort.js';

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const pc = (x) => `${Math.round(x * 100)}%`;
const CLASS_ORDER = ['warrior', 'archer', 'rogue', 'mage'];

/** The first sentence of a description (a line, for the list). */
export function firstLine(t) {
  const s = String(t || '').replace(/\s+/g, ' ').trim();
  const m = s.match(/^.+?[.!?](?=\s+[A-Z(+]|$)/);
  if (!m) return s;
  if (m[0].length >= 45) return m[0];
  const m2 = s.slice(m[0].length).match(/^\s*.+?[.!?](?=\s+[A-Z(+]|$)/); // a very short first sentence takes the next with it
  return m2 ? m[0] + m2[0] : m[0];
}
const cap = (s) => (s ? s[0].toUpperCase() + s.slice(1) : s);
/** A passive's line: its short line where the game has one, else the first sentence of its description. */
function lineOf(name, desc) {
  const short = SKILL_SHORT[name];
  return cap(short ? short.replace(/^Passive:\s*/, '') : firstLine(desc));
}
/** The name of a subclass's skill in a slot, wherever it lives (its own kit, its class skills, its book, the class's). */
export function skillName(spec, slot) {
  const S = SPECS[spec], cls = S && S.cls;
  const d = (S && S.kit && S.kit[slot]) || (SPEC_CLASS_SKILLS[spec] && SPEC_CLASS_SKILLS[spec][slot]) || (BOOK[spec] && BOOK[spec][slot])
    || (CLASS_SKILLS[cls] && CLASS_SKILLS[cls][slot]) || (CLASSES[cls] && CLASSES[cls].abilities && CLASSES[cls].abilities[slot]);
  return (d && d.name) || slot.toUpperCase();
}

/** One entry: a word, its line, and (optionally) the whole of it under a fold. */
function item(term, line, more = '', tag = '') {
  const t = `<span class="gl-term">${tag}${esc(term)}</span><span class="gl-line">${esc(line)}</span>`.replace('<span class="gl-term"></span>', '');
  const full = more && more.replace(/\s+/g, ' ').trim() !== line.trim() ? more : '';
  return full
    ? `<details class="gl-item"><summary>${t}</summary><p class="gl-more">${esc(full)}</p></details>`
    : `<div class="gl-item">${t}</div>`;
}
const pill = (word, color) => `<i class="gl-pill" style="--c:${color}">${esc(word)}</i>`;

/** The general words: in a fight, and on an enemy's health bar. */
function fightWords() {
  const tempoMax = FLOW.tempoMax, per = FLOW.tempoPer;
  return [
    item('Tempo', `Use different skills one after another, each within ${FLOW.tempoFor} seconds of the last: every new one adds a beat (up to ${tempoMax}), and each beat makes your skills ${pc(per)} stronger (up to +${pc(per * tempoMax)}).`,
      `The diamonds over your skill bar in a fight. The same skill twice in a row keeps the beat but adds none; ${FLOW.tempoFor} seconds without a skill and it falls away.`),
    item('Combo chain', `A skill pressed within ${FLOW.window} seconds of the skill that leads into it comes back ${pc(1 - FLOW.chainCd)} sooner.`,
      'The route through every kit: E (your move) leads into Q, Q into your skill book\'s first skill, W into its second; the book\'s own skills lead on from there (their tooltips say).'),
    item('Cancel', `Cut a heavy skill's recovery short with another skill, and that skill hits ${pc(FLOW.cancel - 1)} harder.`),
    item('Feint', `Dash during a heavy skill's wind-up to call it off: only ${pc(FLOW.feint)} of its cooldown is left.`),
    item('Mark and chain reaction', `Every subclass leaves its own mark on enemies. Hit a marked enemy with another of your skills and that skill sets off its own chain reaction (each skill once a ${CHAIN.icd === 1 ? 'second' : CHAIN.icd + ' seconds'}).`,
      'A reaction\'s damage is a share of the hit that set it off. What a reaction strikes cannot set off another. Your own mark and reactions are under Your hero; every subclass\'s mark is under Every class.'),
    item('Parry', 'Press Space as an enemy flashes white (a pale gold attack): that attack does you no harm.',
      'Each parry wears down a boss\'s guard (the bar under its name). Right on the flash is a perfect parry: it wears the guard twice as fast and fills Dimension Step faster.'),
    item('Red attack', 'Cannot be parried. Walk out of the red area, or dash through it.'),
    item('Stunned', `Cannot act, and takes ${pc(CONFIG.STUN_DAMAGE_BONUS - 1)} more damage from everything.`),
    item('Recoil', 'Some skills throw you back as you attack. Aim one away from the enemy and it carries you that way instead: a way to move.'),
    item('Auto-aim', 'A skill-shot goes at the enemy nearest your cursor; only with no enemy near your cursor does it go at the one nearest you.',
      'Moves, things you put down and gifts for allies go exactly where you point. Settings: "Aim skill-shots for me" off aims everything by hand.'),
    item('Cast bar', 'Some skills take a moment to cast. Being stunned or falling breaks it, and the skill is not spent (no cooldown).'),
    item('Dimension Step', 'V. It fills as you fight, and faster when you parry. It leaves a still point that fights by itself: V again sets it down where you aim, or takes it along.'),
    item('Mind-Locked', 'Some enemies\' attacks lock your mind for a moment: parry when the ring cracks to break free.',
      'Animus (from Mastery) protects you: where a map asks for as much Animus as you have or less, nothing can Mind-Lock you.'),
  ].join('');
}
function enemyWords() {
  return [
    item('', `Cannot act; takes ${pc(CONFIG.STUN_DAMAGE_BONUS - 1)} more damage.`, '', pill('STUNNED', '#ffd36a')),
    item('', 'Frozen solid (a Frostbinder\'s Shatter or Deep Freeze): stunned, so it takes more damage too.', '', pill('FROZEN', '#bfe8ff')),
    item('', 'Takes more damage from everything for a few seconds (how much depends on the skill; often 20%).', '', pill('SUNDERED', '#ff9a6a')),
    item('', 'Just Shattered by a Frostbinder: takes more damage from everything for a few seconds.', '', pill('BRITTLE', '#cfeeff')),
    item('', 'Takes 15% more from the Assassin who exposed it, and his Death\'s Cross finishes it from higher health.', '', pill('EXPOSED', '#ff6a8a')),
    item('', `Burns stack (up to ${CONFIG.BURN ? CONFIG.BURN.cap : 10}); each one burns it a little every moment. The Pyromancer's.`, '', pill('BURNING ×3', '#ff8a3a')),
    item('', 'The Frostbinder\'s frost, in stacks. At the last one it Shatters: heavy damage, and it freezes solid.', '', pill('HOARFROST 4/6', '#9ad8ff')),
    item('', 'Loses health over time.', '', pill('BLEEDING', '#e04a4a')),
    item('', 'Moves slower for a while.', '', pill('SLOWED', '#a8b8d0')),
  ].join('');
}

/** A subclass's mark, in a line: what it is and which skill leaves it. */
function markLine(spec) {
  const R = REACTIONS[spec];
  if (!R) return '';
  return item(R.primer, markText(R, skillName(spec, R.primerSlot)), '', '<i class="gl-kind">mark</i>');
}
/** What a mark is, and the skill that leaves it when its own words do not name it. */
function markText(R, skill) {
  return `${cap(R.when)}.${R.when.toLowerCase().includes(String(skill).toLowerCase()) ? "" : ` Its skill: ${skill}.`}`;
}
/** A subclass's passives: its own, and its skill book's three (with the level each comes at). */
function specPassives(spec, open = false) {
  const S = SPECS[spec], out = [];
  if (S.perk) out.push(item(S.perk.name, lineOf(S.perk.name, S.perk.desc), S.perk.desc, '<i class="gl-kind">passive</i>'));
  for (const k of PASSIVE_SLOTS) {
    const P = BOOK[spec] && BOOK[spec][k];
    if (P) out.push(item(P.name, lineOf(P.name, P.desc), P.desc, `<i class="gl-kind">level ${PASSIVE_LEVELS[k]}</i>`));
  }
  return out.join('') + (open ? '' : markLine(spec));
}

/** Your own hero: class and subclass passives, your mark, and what each of your skills sets off on it. */
function yourHero(world) {
  const p = world && world.player, cls = world && (world.cls || (p && p.cls)); // (the class is the world's: world.cls)
  if (!p || !CLASSES[cls]) return '';
  const C = CLASSES[cls], S = p.spec && SPECS[p.spec], R = p.spec && REACTIONS[p.spec];
  let h = `<section class="gl-sec gl-you" data-sec><h3>Your hero <small>${esc(C.name)}${S ? ` · ${esc(S.name)}` : ''}</small></h3>`;
  h += item(C.passive.name, lineOf(C.passive.name, C.passive.desc), C.passive.desc, '<i class="gl-kind">class passive</i>');
  if (!S) return h + `<p class="gl-note">Choose your subclass at level ${CONFIG.SPEC_LEVEL}: it brings its own passives and a mark of its own.</p></section>`;
  h += specPassives(p.spec, true);
  if (R) {
    const kit = world.kit || {};
    const name = (slot) => (kit[slot] && kit[slot].name) || skillName(p.spec, slot);
    const rx = Object.entries(R.by || {}).map(([slot, x]) => `<li><b>${esc(name(slot))}</b> sets off <b>${esc(x.name)}</b>: ${esc(x.text)}</li>`).join('');
    h += `<details class="gl-item"><summary><span class="gl-term"><i class="gl-kind">your mark</i>${esc(R.primer)}</span><span class="gl-line">${esc(markText(R, name(R.primerSlot)))} Your other skills striking it set off a chain reaction each (open to see them).</span></summary><ul class="gl-more gl-rx">${rx}</ul></details>`;
  }
  return h + '</section>';
}

/** Every class: its passive, and each subclass's passives and mark, folded by class. */
function everyClass(world) {
  const mine = world && world.cls;
  return CLASS_ORDER.filter((c) => CLASSES[c]).map((c) => {
    const C = CLASSES[c];
    const specs = Object.keys(SPECS).filter((s) => SPECS[s].cls === c);
    const body = item(C.passive.name, lineOf(C.passive.name, C.passive.desc), C.passive.desc, '<i class="gl-kind">class passive</i>')
      + specs.map((s) => `<h4>${esc(SPECS[s].name)}</h4>${specPassives(s)}`).join('');
    return `<details class="gl-class${c === mine ? ' mine' : ''}" data-sec><summary><b>${esc(C.name)}</b><small>${specs.map((s) => esc(SPECS[s].name)).join(' · ')}</small></summary>${body}</details>`;
  }).join('');
}

/** The whole page (inside #glossary-body). */
export function glossaryPage(world) {
  return `${yourHero(world)}
    <section class="gl-sec" data-sec><h3>In a fight</h3>${fightWords()}</section>
    <section class="gl-sec" data-sec><h3>Words over an enemy's health bar</h3>${enemyWords()}</section>
    <section class="gl-sec" data-sec><h3>Every class</h3><p class="gl-note">Each class's passive, and each subclass's passives (its own, then its skill book's at levels ${PASSIVE_SLOTS.map((k) => PASSIVE_LEVELS[k]).join(', ')}) and the mark it leaves on enemies.</p>${everyClass(world)}</section>
    <p class="gl-empty hidden">No word matches.</p>`;
}

/** Filter: show only entries whose words contain the text (classes that hold one open up). */
export function filterGlossary(root, text) {
  const q = String(text || '').trim().toLowerCase();
  let any = false;
  for (const it of root.querySelectorAll('.gl-item')) {
    const hit = !q || it.textContent.toLowerCase().includes(q);
    it.classList.toggle('hidden', !hit);
    if (hit) any = true;
  }
  for (const h of root.querySelectorAll('.gl-class h4')) {
    let n = h.nextElementSibling, show = false;
    while (n && n.tagName !== 'H4') { if (n.classList.contains('gl-item') && !n.classList.contains('hidden')) show = true; n = n.nextElementSibling; }
    h.classList.toggle('hidden', !show);
  }
  for (const s of root.querySelectorAll('[data-sec]')) {
    const has = !!s.querySelector('.gl-item:not(.hidden)');
    s.classList.toggle('hidden', !has);
    if (s.tagName === 'DETAILS') s.open = !!q && has;
  }
  const empty = root.querySelector('.gl-empty');
  if (empty) empty.classList.toggle('hidden', any);
}
