// (2.81.0) What is always on for a hero, in short lines with a picture each. Ko Ko, 28 December 2026: "even after clicking the traits icon from the skills ui, the pop up text is way too long with no images or icons so i don't really
// want to read it. as a rule from now on all long texts should have icons to support the context, even in detailed mode"; "the warrior hidden class passive on surviving a fatal hit 1 time is quite strong. should let the players know
// that it exists clearer, i think many will not even be aware including non warrior classes".
//
// [picture, name, one line, the numbers]. The first line is read at a glance; "Show the numbers" adds the second. The rules themselves: sim/classes.js passive, sim/talents.js perk.
// `save`: it stands between this hero and being knocked out. Those come first in the window, and have a mark of their own beside the health bar (saveOf, below).
import { STAND, STAND_HP } from '../sim/skilltree.js'; // (2.111.2)
import { CLOSE_CALL } from '../sim/closecall.js';
import { DRAGON_GUARD } from '../sim/forms.js';
import { CONFIG } from '../config.js';

export const CLASS_CARDS = {
  warrior: [
    ['passive_swift', 'Battle Rhythm', 'The more you hit at once, the sooner your skills come back.', 'Each enemy {q} or {w} hits takes 0.3 s off your other cooldowns, up to 1.5 s a swing.'],
    ['groundbreaker', 'Momentum', 'Swing into a crowd: every one of them makes the blow harder.', '{q} and {w} deal 6% more for each enemy after the first, up to 48%.'],
  ],
  archer: [['passive_keen', 'Steady Aim', 'Every third arrow is a critical hit.', '+100% crit chance on it; whatever is over 100% is extra crit damage.']],
  rogue: [
    ['passive_keen', 'Opportunist', 'You strike where it hurts.', '+15% crit chance.'],
    ['loaded_dice', 'Treasure Sense', 'Your whole party finds more gear.', '35% more often. Several Rogues do not add up.'],
  ],
  mage: [
    ['passive_flurry', 'Attunement', 'Now and then a skill costs no wait at all.', '2.5% chance that a skill has no cooldown.'],
    ['frost_ring', 'Arcane Ward', 'A barrier takes damage before you do.', 'Worth 15% of your health. Back 5 s after you were last hurt.', 'save'],
  ],
  mender: [ // (2.102.0) sim/mender.js
    ['md_kindly_light', 'Every blow mends', 'What you strike heals whoever near is hurt most, you too.', 'Nothing has to be aimed at a friend. The same mend lands on one hero at most twice a second.'],
    ['md_lantern_seed', 'Grace', 'What you heal past full health is kept, and your third Q spends it as damage.', 'Up to 30% of your health; it fades 10 s after your last mend. The gold ring on {q} is how much you have.'],
  ],
};
export const SPEC_CARDS = {
  // (2.102.0) the Mender's three: sim/menderpaths.js
  whalesinger: [
    ['md_whalesong', 'The Whale', 'Your whale fights what you fight and mends who is hurt.', 'A blow every 2 seconds. It goes where {q} points and stays there 6 s.'],
    ['md_harmony', 'The Echo', 'Stand so the enemy is between you and your whale: they are struck twice.', 'Every skill that strikes also strikes what is between you. The thread of light on the ground shows where.'],
  ],
  soulstitcher: [
    ['md_needlework', 'The Seam', 'What your needle touches is sewn together: strike one, and all of them feel it.', 'Up to 6 enemies, for some seconds. A fifth of each blow.'],
    ['md_mending_stitch', 'Sewn to a friend', 'A mend goes down the thread as well.', 'A friend near you feels a share of every one.'],
  ],
  dawnwing: [
    ['md_wingbeat', 'Lift', 'Every skill you land up close opens your wings a step, up to three.', 'You see it on your back. There is no hurry and nothing to count.'],
    ['md_alight', 'Coming down', 'Alight, Snatch and Noonfall spend it: harder, wider, and a shield for all near.', 'The more steps, the more of each.'],
  ],
  berserker: [
    ['passive_heart', 'Last Breath', 'A blow that would kill you leaves you standing at 1 health.', 'While you are Enraged. Once every 30 s.', 'save'],
    ['pv_berserker_p1', 'Rage', 'The longer you keep hitting, the harder and faster you hit.', 'Full in about 13 s: +15% damage, +20% attack speed, 15% less damage taken. It fades 5 s after your last blow.'],
    ['red_horizon', 'Crimson Reach', 'While Enraged (5 Rage or more), your swings fly on as red crescents.', 'Up to 6 m. {q} reaches 35% further and 20% wider, Whirlwind spins 35% wider.'],
    ['pv_berserker_p2', 'Red Embrace', 'While Enraged, get close: {q} and Whirlwind hit harder there.', '30% more from basic attacks, {q} and Whirlwind to enemies within 3 m.'],
    ['red_whirl', 'Red Tempo', 'Whirlwind keeps time with your hands: attack faster, spin faster.', 'One beat for each basic attack you could make, 2 to 10 a second. {q} feeds it.'],
    ['fx_blood_sigil', 'Oath of red', 'Your Limit Break fills your Rage at once and keeps it full.', 'It costs no health.'],
  ],
  bulwark: [
    ['shield_bash', 'Sword, then shield', 'A skill pressed just after Q comes out as something more, at once.', 'The keys light up for as long as it is open.'],
    ['wall', 'Raised guard', 'Every combination puts a shield over your health.', '5% of your health each, up to 20%.', 'save'],
    ['parry', 'Iron Answer', 'You can parry red attacks. Nobody else can.', 'It does no harm, and whoever threw it is stunned 1.5 s (a boss: two posture hits) and takes 20% more for 4 s.'],
    ['passive_might', 'Reckoning', 'What they do to you, your next combination gives back.', 'A stack for every parry or block and every 10% of your health lost, up to 5: 25% more for each.'],
    ['bastion', 'Weight of Iron', 'Armour makes you hit harder too.', '70% of your armour counts as attack damage for your skills.'],
  ],
  samurai: [
    ['iai_2', 'Nobody there', 'Nothing can touch you while Q carries you through them.', 'The first two draws of {q}, and a moment after. Moon on Water is for the blow you see coming.'],
    ['iai', 'Iaijutsu', 'Critical hits cut deeper, and Q brings your step back sooner.', '20% more from critical hits. Each {q} that lands takes 0.4 s off Swift Step.'],
  ],
  sharpshooter: [
    ['dragon_gaze', 'Dragon Guard', 'Your dragon takes the blow that would have felled you.', `Any blow that would knock you out or take ${Math.round(DRAGON_GUARD.big * 100)}% of your health. Back ${DRAGON_GUARD.regen} s after you were last hit.`, 'save'],
    ['deadeye', 'Long Watch', 'The further away you stand, the harder you hit.', '4% more for each metre past the first 2, up to 40%.'],
    ['dragonfire', 'Your Dragon', 'It bites what you shoot, and marked enemies harder.', 'Everything it strikes fills its Hunger. Full, your Limit Break is ready.'],
  ],
  windrunner: [
    ['gale_arrow', 'Skirmisher', 'Your arrows are gusts: they blow through everything in their path.', '30% more, and Reflective enemies cannot turn them back.'],
    ['swift_step', 'Tailwind', 'After your roll, every arrow hits harder and brings the roll back sooner.', '30% attack damage more a hit, and 0.3 s off the roll.'],
    ['split_arrow', 'Crosswind', 'Attack faster and extra arrows go with every shot.', 'Half an arrow more at 4 attacks a second, 2 at 8, 4 and a half at 12. 65% damage each.'],
    ['storm', 'Gale Force', 'Attack speed makes each arrow harder too.', '6% for each attack a second, up to 120%.'],
    ['hurricane', 'The Gale', 'Every arrow that lands fills it. Full, your Limit Break is ready.', '12 s as the Stormborne.'],
  ],
  grovekeeper: [
    ['call_spirit', 'Living Grove', 'Two giant thorn-spitters strike when you do.', 'Each looses a great thorn with every third Q, and one every 3 seconds by itself.'],
    ['briar_ring', 'Last thorns', 'A spirit that is banished bursts into thorns.', 'Each has 60% of your health and your armour.'],
  ],
  assassin: [
    ['shadowstrike', 'Clean Kill', 'A kill makes your skills ready again.', 'Shadowstrike, Death Lotus and Ambush. Not your Limit Break.'],
    ['final_harvest', 'Culling Edge', 'Every skill also takes a share of what they have.', '6% of their maximum health at your level, 10% on weaker ones, 2% on stronger. Bosses: no more than 3 times your attack damage a hit.'],
  ],
  shadowdancer: [
    ['shadow_cut', 'Not where you struck', 'A blow that would have felled you cuts one of your shadows instead.', `Or one that takes ${Math.round(CLOSE_CALL.shade * 100)}% of your health. Needs a shadow standing. Once every ${CLOSE_CALL.every} s.`, 'save'],
    ['shadow_puppet', 'Afterimage', 'Every step leaves a shadow that fights beside you.', 'Up to three. They throw your kunai, and copy your basic attacks for half.'],
    ['eclipse', 'Called in', 'Eclipse brings them all home at once.', 'A step leaves one for 9 s, Cast Shadow for 15 s. Nightstep, Curtain Call and Pirouette are steps.'],
  ],
  pyromancer: [
    ['smoulder', 'Everything Burns', 'Your fires stack, and the higher the stack the hotter it burns.', '2 stacks a hit, up to 50, for 4 s. Full, every stack burns twice as hot.'],
    ['searing_chain', 'It spreads', 'When something burning dies, the whole fire jumps to the next.', 'The nearest enemy within 5 m, every stack of it.'],
    ['flare', 'Searing', 'Your burns can be critical hits.', 'And an enemy can carry more of them from level 75, and again from 100.'],
  ],
  frostbinder: [
    ['frost_ring', 'Hoarfrost', 'Six touches of frost and they shatter.', 'Heavy damage, frozen for 1 s (heavy ones 0.4 s). A boss turns Brittle: 15% more damage for 4 s.'],
    ['icicle_volley', 'Shards', 'What breaks passes its frost on.', '2 Hoarfrost to everything within 3 m.'],
    ['long_winter', 'Deep Winter', 'They can be frozen over again sooner than anybody else would.', '0.6 s after a Shatter, not 1.5. Frozen Orb comes back 20% sooner.'],
  ],
  leymage: [
    ['orrery', 'Falling Stars', 'Every skill you land puts a star round you. They strike what they touch.', 'Up to 5. Starfall (R) throws them all.'],
    ['ley_circle', 'Ley Circle', 'It goes where you go. While it turns, every skill you land is answered.', 'Three lances out of its edge at whoever you hit. As the Ley Ascendant, always.'],
  ],
  corsair: [
    ['loaded_dice', 'Close Call', 'Bad luck looks after you: a low roll, and the next blow glances off.', `A one, two or three. Half the blow. ${CLOSE_CALL.most} can wait.`, 'save'],
    ['trine', 'Jackpot', 'Every skill rolls a die. On a six it is twice the skill.', 'Twice the damage, ready again at once, and 2.5% of your health back.'],
  ],
};

const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;');
/** Cards as HTML. `full`: with the numbers. `kit`: names the skills by what this hero calls them. */
export function cardsHtml(cards, { full = false, kit = null, short = false, tag = true } = {}) {
  const say = (t) => esc(t).replace(/\{(\w+)\}/g, (m, k) => (kit && kit[k] ? kit[k].name.replace(/ [IVX]+$/, '') : { q: 'Q', w: 'your spin' }[k] || m));
  return cards.map(([icon, name, line, more, kind]) => `<div class="tc${kind === 'save' ? ' save' : ''}"><img src="icons/${icon}.webp" alt="" draggable="false"><div><b>${esc(name)}</b>${kind === 'save' && tag && !short ? '<em>keeps you standing</em>' : ''}<span>${say(line)}</span>${full && more ? `<small>${say(more)}</small>` : ''}</div></div>`).join('');
}

/**
 * What stands between this hero and being knocked out, as it is now: { id, icon, name, line, ready, left, total, n } or null. `left`, `total`: seconds until it is ready again. (hud.js draws it beside the health bar.)
 */
export function saveOf(w) {
  const p = w && w.player; if (!p) return null;
  if (w.mods && w.mods.stand > 0 && STAND[p.spec]) { const [name, every, line] = STAND[p.spec], left = Math.max(0, (p.standAt || 0) - w.time); return { id: 'stand', icon: 'md_second_wind', name, line: `${line}.`, more: `A blow that would knock you out leaves you ${Math.round(STAND_HP * 100)}% of your health instead, once in ${every} seconds.`, ready: !left, left, total: every, n: 0 }; } // (2.111.2)
  const of = (list) => (list || []).find((c) => c[4] === 'save'), C = of(SPEC_CARDS[p.spec]) || of(CLASS_CARDS[w.cls]); if (!C) return null;
  const S = { id: p.spec && of(SPEC_CARDS[p.spec]) ? p.spec : w.cls, icon: C[0], name: C[1], line: C[2], more: C[3], ready: true, left: 0, total: 1, n: 0 };
  if (S.id === 'berserker') { S.left = Math.max(0, p.bloodSaveT || 0); S.total = 30; S.ready = !S.left && !!p.bloodied; S.now = S.ready && p.hp < p.stats.maxHp * 0.5; }
  else if (S.id === 'sharpshooter') { S.ready = p.dguard !== false; S.left = S.ready ? 0 : Math.max(0, p.dguardT || 0); S.total = DRAGON_GUARD.regen; }
  else if (S.id === 'shadowdancer') { const t = (p.shadeAt || 0) - w.time, mine = (w.shadows || []).some((s) => s.pid === w.cur.pid); S.left = Math.max(0, t); S.total = CLOSE_CALL.every; S.ready = !S.left && mine; S.need = !S.left && !mine; }
  else if (S.id === 'corsair') { S.n = p.closeN || 0; S.ready = S.n > 0; S.need = !S.ready; }
  else if (S.id === 'bulwark') { S.ready = (p.j3shield || 0) > 0; S.need = !S.ready; }
  else if (S.id === 'mage') { S.ready = p.ward > 0; S.left = S.ready ? 0 : Math.max(0, p.wardT || 0); S.total = CONFIG.WARD_DELAY || 5; }
  return S;
}
