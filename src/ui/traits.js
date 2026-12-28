// (1.104) Traits: everything that is always on for this hero, in one readable list. Ko Ko, 13 December 2026: "Add
// transparency (write them in a new passives skill slot, with good readability) for the mana shield passive (where mana
// is used to reduce damage) and other hidden passives afterwards on all sub classes (archer also has the block 1 hit
// dragon passive not clearly explained)."
//
// (2.81.0) Cards with a picture and one line each (traitcards.js); the numbers when asked for.
import { CLASSES } from '../sim/classes.js';
import { SPECS } from '../sim/talents.js';
import { JOBS } from '../sim/jobs.js';
import { job3Lines } from '../sim/jobs3.js';
import { mendsOf, mendText, GATE } from '../sim/mend.js';
import { MANA, shieldPer } from '../sim/mana.js';
import { CLASS_CARDS, SPEC_CARDS, cardsHtml } from './traitcards.js'; // (2.81.0)
import { OATH, BLOOD_PACT } from '../sim/borrowed.js';

const pc = (x) => `${Math.round(x * 100)}%`;
const KEEPS = 'What keeps you standing';
const num = (n) => Math.round(n).toLocaleString('en-US');

/** Every trait of the hero in this world: [{ group, cards }] (traitcards.js: picture, name, one line, the numbers). What keeps them standing comes first. */
export function traitsOf(w) {
  if (!w || !w.player) return [];
  const p = w.player, cls = w.cls, C = CLASSES[cls], spec = p.spec, S = spec && SPECS[spec], kit = w.kit || {}, out = [], add = (group, card) => { let G = out.find((x) => x.group === group); if (!G) out.push(G = { group, cards: [] }); G.cards.push(card); };
  const own = (list, group, name, desc) => { if (list) for (const c of list) add(c[4] === 'save' ? KEEPS : group, c); else if (desc) add(group, ['traits', name, desc]); };
  own(S && SPEC_CARDS[spec], S && S.name, S && S.perk && S.perk.name, S && S.perk && S.perk.desc);
  own(CLASS_CARDS[cls], C && C.name, C && C.passive && C.passive.name, C && C.passive && C.passive.desc);
  const advanced = !!spec && w.jobOn && w.jobOn() === spec;
  if (advanced && JOBS[spec]) for (const k of job3Lines(spec, JOBS[spec].perks || [])) if (k.key === 'passive' || k.key === 'Chain') add(JOBS[spec].name, [(kit.q && kit.q.icon) || 'traits', k.name, k.text]);
  if (w.manaShieldOn && w.manaShieldOn(p)) {
    const per = shieldPer(p.stats.maxMp || 0, p.stats.maxHp || 0);
    add(KEEPS, ['ley_sigil', 'Mana Shield', 'Your mana pays for part of every blow.', `${pc(MANA.shield.share)} of it, while you have any. A point of mana pays for ${num(per)} damage, and one blow takes no more than ${pc(MANA.shield.perBlow)} of your mana (${num((p.stats.maxMp || 0) * MANA.shield.perBlow)}). Doom is never softened.`, 'save']);
  }
  for (const m of mendsOf(cls, spec, advanced)) {
    const k = kit[m.key]; if (!k) continue;
    const plus = (w.mods && w.mods.mendPlus) || 0, shown = plus ? Object.assign({}, m, { chance: Math.min(0.6, m.chance + plus) }) : m, t = mendText(shown);
    add('Recovery', [k.icon, k.name, `When it lands: ${t}.`, `${m.job ? 'More, since you advanced. ' : ''}It rolls at most once every ${GATE} seconds.`]);
  }
  if (w.oathLeech && w.oathLeech(p)) {
    const pact = !(w.frenzyActive && w.frenzyActive(p)) && !(p.oathOn || p.oathT > 0);
    add('Recovery', ['oath', pact ? 'Blood Pact' : 'Oath', 'Your basic attacks give you health.', `${pc(pact ? BLOOD_PACT.drain : OATH.drain)} of what they deal, your skills a third of that, never above ${pc(OATH.hpCap)} of your health.`]);
  }
  return out.sort((a, b) => (b.group === KEEPS) - (a.group === KEEPS));
}

/** As HTML, grouped (for the tooltip and the panel). short: names and one line; full: the numbers too. */
export function traitsHtml(w, short = false, full = false) {
  const t = traitsOf(w);
  if (!t.length) return '<div>Nothing yet.</div>';
  return t.map((G) => `<div class="tr-group"><div class="tr-head">${G.group}</div>${cardsHtml(G.cards, { full, short, kit: w.kit, tag: false })}</div>`).join('');
}
