// (1.74.15) Ko Ko, 11 December 2026: "can you also make a page where players can understand all the terms again if they
// forget or return to the game after a while? things like tempo and their class debuffs etc. Maybe also their class
// passives in a concise manner."
// The Glossary (pause menu, and the Help page): the game's own words in a line each, your own hero first, then every
// class and subclass. The passives, marks and reactions are read from the game's data (sim/classes, talents, skillbook,
// chains), so they stay true when a skill changes; the general words use the sim's own numbers (CONFIG).
// A line each by default; the full text opens under it. A filter box finds a word.
import { BIND } from '../sim/enlight.js'; // (2.63.0)
import { CLASSES } from '../sim/classes.js';
import { SPECS } from '../sim/talents.js';
import { BOOK, PASSIVE_SLOTS, PASSIVE_LEVELS } from '../sim/skillbook.js';
import { CLASS_SKILLS, SPEC_CLASS_SKILLS } from '../sim/classskills.js';
import { REACTIONS } from '../sim/chains.js';
import { CONFIG } from '../config.js';
import { SKILL_SHORT } from './skillshort.js';
import { slotKey } from './skillkeys.js';

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const pc = (x) => `${Math.round(x * 100)}%`;
const CLASS_ORDER = ['warrior', 'archer', 'rogue', 'mage', 'mender'];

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

/**
 * The general words. (2.56.0) Ko Ko, 25 December 2026: "You can remove all the unnecessary or outdated info from the glossary." Only what a player still meets and may forget; what the
 * game no longer has (Tempo, combo chains, Mind-Lock, Animus) is gone, and so are the words nobody needs to look up.
 */
function fightWords() {
  return [
    item('Parry', 'Press Space as an enemy flashes white: that attack does you no harm. Right on the flash is a perfect parry.', 'A parry wears down a boss\'s guard (the bar under its name); a perfect one twice as fast. With the guard broken, the boss is stunned.'),
    item('Animation cancel', 'Press a different skill the moment one goes off and it has no cast time: a slow skill hides inside a quick one. Only the timing counts, not whether you hit anyone. Attacks and skills cut into each other the same way.', 'Too early spoils it, and too late the skill casts as usual. The lesson is under Tutorials.'),
    item('E cuts it short', `Press ${slotKey('e') || 'E'} in the middle of any skill: it goes off at once and you are already moving. The first skill after it needs no wind-up.`, 'It also makes your next Q ready at once. The slower your skills, the more it saves.'),
    item('Red attack', 'Cannot be parried. Walk out of the red area, or dash through it.'),
    item('Amber attack', 'A Dominion, from the bosses of Caelum. Only a perfect parry turns it; a dash slips it.'),
    item('Killing blow', 'Black ground, from bosses on Hard, and in Caelum, the Deep and Lacuna. It takes 90% of your health whatever you wear. A gold one can be parried.'),
    item('Storage', 'Forty slots all your characters share, in the Inventory. Gear you find for another class goes there by itself.'),
    item('Stunned', `Cannot act, and takes ${pc(CONFIG.STUN_DAMAGE_BONUS - 1)} more damage from everything.`),
    item('Untouchable', 'While an X skill runs: no blow, shot, pool or stun reaches you, whatever its color.'),
    item('Bound', `Held where it stands by a C skill: a boss for ${BIND.boss} seconds. A boss held once can't be held again, by anyone, for ${BIND.free} seconds; the chain by its health counts down.`),
    item('Mark', 'What your subclass leaves on an enemy. Strike a marked enemy with your other skills and each sets off a burst of its own.', 'Which skill leaves your mark, and what each of the others does to it, is under Your hero.'),
    item('Dimension Step', 'V, in two modes; Shift + V changes them. Echo: your attacks set it off by themselves, striking wide every few seconds. Still: V sets a still point down where you aim, and it strikes all round it.'),
    item('Auto-aim', 'A skill goes at the enemy nearest your cursor. Dashes and things you put down go exactly where you point.', 'To aim everything by hand: Settings, "Aim skill-shots for me".'),
  ].join('');
}
/** What makes a hero stronger, in the order they meet it. */
function growWords() {
  return [
    item('Combat Power', 'One number for how strong you are: level, gear and skills together. Bosses and maps say what they ask for.'),
    item('Upgrade (+)', 'The Anvil raises a piece one step at a time. Up to +10 it can never break; past that an Anvil Ward saves it if it would.', 'A piece that does break leaves an Imprint of itself: press it, at the Anvil, onto another piece for the same slot, and that one takes its flames, Bonus Lines, + and stars.'),
    item('Echo Rift', 'A run ahead of the dark, from the crack in the west of Haven: four stretches, a guardian, and cards for how well you ran. It costs a Starglass Shard.', 'Elites and bosses carry the shards. An S gives yours back.'),
    item('Flames', 'Bonus stats on a piece of gear. Recasting Sand rolls them again; Starfire rolls them better.'),
    item('Bonus Lines', 'Up to three extra stats on a piece. Prisms roll them again.'),
    item('Immortal', 'The best flames a piece can have: six stars. The daily bosses give such pieces, and Crake, in Haven, trades them.'),
    item('Eternal', 'Gear worn from level 200 that grows. Crake, in Haven, trades it for the weekly bosses\' Eternal Fragments.'),
    item('Resonance', 'What the Deep and Caelum ask for. It comes from your Sigils: find each by walking in, and raise it with its daily mission. A Burning hero has some from the Ember Road too, for good.', 'Short of what a place asks, your blows land at a part of their strength; below half of it, every blow is 1.'),
    item('Starlight', 'What the Starlit maps ask for, from level 105. Every + on the gear you wear counts as one.', 'Short of what a map asks, your blows land softer and theirs harder. Meet it, and every enemy there pays half as much experience again. Your Starlight is at the top of the inventory; what each map asks is on its card.'),
  ].join('');
}
function enemyWords() {
  return [
    item('', 'Takes more damage from everything for a few seconds.', '', pill('SUNDERED', '#ff9a6a')),
    item('', 'The Assassin\'s: takes 15% more from him, and his Death\'s Cross finishes it sooner.', '', pill('EXPOSED', '#ff6a8a')),
    item('', `The Pyromancer's: burns stack (up to ${CONFIG.BURN ? CONFIG.BURN.cap : 10}).`, '', pill('BURNING ×3', '#ff8a3a')),
    item('', 'The Frostbinder\'s: at the last stack it Shatters and freezes solid.', '', pill('HOARFROST 4/6', '#9ad8ff')),
    item('', 'Just Shattered: takes more damage for a few seconds.', '', pill('BRITTLE', '#cfeeff')),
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
    <section class="gl-sec" data-sec><h3>Getting stronger</h3>${growWords()}</section>
    <section class="gl-sec" data-sec><h3>Words over an enemy's health bar</h3>${enemyWords()}</section>
    <section class="gl-sec" data-sec><h3>Every class</h3><p class="gl-note">For when you meet another: what each class and subclass has always on, and its mark.</p>${everyClass(world)}</section>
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
