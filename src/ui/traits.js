// (1.104) Traits: everything that is always on for this hero, in one readable list. Ko Ko, 13 December 2026: "Add
// transparency (write them in a new passives skill slot, with good readability) for the mana shield passive (where mana
// is used to reduce damage) and other hidden passives afterwards on all sub classes (archer also has the block 1 hit
// dragon passive not clearly explained)."
//
// Each line: { group, name, text }. Groups, in the order shown: your class, your subclass, your advancement, recovery
// (the mana shield, the mends). Only what this hero has now.
import { CLASSES } from '../sim/classes.js';
import { SPECS } from '../sim/talents.js';
import { JOBS } from '../sim/jobs.js';
import { job3Lines } from '../sim/jobs3.js';
import { mendsOf, mendText, GATE } from '../sim/mend.js';
import { MANA, shieldPer } from '../sim/mana.js';
import { DRAGON_GUARD } from '../sim/forms.js';
import { OATH, BLOOD_PACT } from '../sim/borrowed.js';

const pc = (x) => `${Math.round(x * 100)}%`;
const num = (n) => Math.round(n).toLocaleString('en-US');

/** Every trait of the hero in this world. */
export function traitsOf(w) {
  if (!w || !w.player) return [];
  const p = w.player, cls = w.cls, C = CLASSES[cls], spec = p.spec, S = spec && SPECS[spec];
  const out = [];
  if (C && C.passive) out.push({ group: C.name, name: C.passive.name, text: C.passive.desc });
  if (S && S.perk) out.push({ group: S.name, name: S.perk.name, text: S.perk.desc });
  if (spec === 'sharpshooter') {
    const up = p.dguard !== false;
    out.push({
      group: S.name, name: 'Your Dragon',
      text: 'It goes for whatever you shoot and bites everything around it. All it strikes feeds its Hunger, the ring around R. When the ring is full, press R and it grows to its full size.',
    });
    out.push({
      group: S.name, name: 'Dragon Guard',
      text: `Your dragon watches over you. A blow that would knock you out, or take ${pc(DRAGON_GUARD.big)} or more of your health at once, it takes instead, whole, and bites whoever struck (${pc(DRAGON_GUARD.bite)} of your attack damage, and a Wyrmmark). Then it can't do it again until ${DRAGON_GUARD.regen} seconds pass without a blow landing on you. ${up ? 'It is ready now.' : 'It is not ready yet.'}`,
    });
  }
  const advanced = !!spec && w.jobOn && w.jobOn() === spec;
  if (advanced && JOBS[spec]) {
    for (const k of job3Lines(spec, JOBS[spec].perks || [])) if (k.key === 'passive' || k.key === 'Chain') out.push({ group: JOBS[spec].name, name: k.name, text: k.text });
  }
  // recovery
  if (w.manaShieldOn && w.manaShieldOn(p)) {
    const per = shieldPer(p.stats.maxMp || 0, p.stats.maxHp || 0);
    out.push({
      group: 'Recovery', name: 'Mana Shield',
      text: `${pc(MANA.shield.share)} of every blow is paid from your mana instead of your health, while you have any. Each point of mana pays for ${num(per)} damage (1% of your mana for ${MANA.shield.hpPerMp}% of your health), and one blow can take no more than ${pc(MANA.shield.perBlow)} of your mana (${num((p.stats.maxMp || 0) * MANA.shield.perBlow)}). Doom is never softened.`,
    });
  }
  const kit = w.kit || {};
  for (const m of mendsOf(cls, spec, advanced)) {
    const k = kit[m.key];
    if (!k) continue;
    const plus = (w.mods && w.mods.mendPlus) || 0;
    const shown = plus ? Object.assign({}, m, { chance: Math.min(0.6, m.chance + plus) }) : m;
    out.push({ group: 'Recovery', name: `${k.name} (${m.key.toUpperCase()})`, text: `When it lands, ${mendText(shown)}${m.job ? ' (more, since you advanced)' : ''}. It rolls at most once every ${GATE} seconds.` });
  }
  if (w.oathLeech && w.oathLeech(p)) {
    const pact = !(w.frenzyActive && w.frenzyActive(p)) && !(p.oathOn || p.oathT > 0);
    out.push({ group: 'Recovery', name: pact ? 'Blood Pact' : 'Oath', text: `Your basic attacks heal you for ${pc(pact ? BLOOD_PACT.drain : OATH.drain)} of what they deal, your abilities a third of that, never above ${pc(OATH.hpCap)} of your health.` });
  }
  return out;
}

/** The list as HTML, grouped (for the tooltip and the panel). */
export function traitsHtml(w, short = false) {
  const t = traitsOf(w);
  if (!t.length) return '<div>Nothing yet.</div>';
  const groups = [...new Set(t.map((x) => x.group))];
  return groups.map((g) => `<div class="tr-group"><div class="tr-head">${g}</div>${t.filter((x) => x.group === g).map((x) => `<div class="tr-line"><b>${x.name}</b>${short ? '' : `<span>${x.text}</span>`}</div>`).join('')}</div>`).join('');
}
