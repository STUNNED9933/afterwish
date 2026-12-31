// (skills rework, 14 December 2026) The 5th Job: one skill each subclass gets at level 200.
//
// Ko Ko: "only at lv 100 should all skills be unlocked, with 200 being the 5th job skills" "with map wide effect and
// high burst". He chose a 360-second cooldown: its own moment, not part of every 2-minute burst (as MapleStory's 6th Job
// Sandstorm is to Khali's Oblivion). Every enemy on the map takes it, wherever it stands, in a few waves.
//
// A 5th Job skill: `waves` blows `gap` seconds apart, each to every enemy on the map, together `K` of the hero's attack
// (s.ad) times `share` (each subclass's own, set on the bench so it is about the same part of every subclass's damage in
// a long fight). `status` is what each blow leaves: 'mark' (more damage from everyone), 'burn', 'frost', 'stun' or none.
// The names are Afterwish's own.

import { on, M_FIFTH, M_FIFTH_K } from './menderpaths.js';
/** What each blow of a 5th Job skill deals, as a share of attack, before `share` (set on the bench: test/bench-dps.mjs). */
export const FIFTH_K = 220;
export const FIFTH_CD = 360;
export const FIFTH_LEVEL = 200;

export const FIFTH = {
  berserker: { name: 'Red Horizon', icon: 'red_horizon', color: 0xff4a36, waves: 3, gap: 0.5, status: 'stun', text: 'The sky splits red, and three crimson cleaves fall on every enemy on the map.' },
  bulwark: { name: 'Bastion Unbroken', icon: 'bastion', color: 0xffd870, waves: 2, gap: 0.8, status: 'stun', text: 'Your oath rings out: two walls of gold light crash over every enemy on the map, stunning them.' },
  sharpshooter: { name: 'Ten Thousand Arrows', icon: 'ten_thousand', color: 0xffc23a, waves: 5, gap: 0.3, status: 'mark', text: 'You loose at the sky, and five volleys come down on every enemy on the map, Marking them.' },
  windrunner: { name: 'World Gale', icon: 'gale_crossing', color: 0x9affd8, waves: 5, gap: 0.3, status: null, text: 'A gale crosses the whole map, cutting every enemy five times as it goes.' },
  assassin: { name: 'Night Without Stars', icon: 'night_without_stars', color: 0xd080ff, waves: 3, gap: 0.4, status: 'mark', text: 'The light goes out. Three cuts find every enemy on the map in the dark, Marking them.' },
  shadowdancer: { name: 'Thousand Shadows', icon: 'kunai_storm', color: 0xff5a6a, waves: 4, gap: 0.35, status: 'mark', text: 'Your shadow splits into a thousand. Four throws of starglass reach every enemy on the map, Marking them.' },
  pyromancer: { name: 'Sunfall', icon: 'sunfall', color: 0xffa030, waves: 3, gap: 0.5, status: 'burn', text: 'You call down the sun: three waves of fire fall on every enemy on the map and leave them burning.' },
  frostbinder: { name: 'Long Winter', icon: 'long_winter', color: 0x9fdcff, waves: 3, gap: 0.5, status: 'frost', text: 'Winter falls on the whole map at once: three waves of ice on every enemy, freezing them deeper.' },
  samurai: { name: 'Horizon Cut', icon: 'horizon_cut', color: 0xe8e8f4, waves: 2, gap: 0.7, status: null, text: 'One draw, one line to the horizon: two cuts land on every enemy on the map.' },
  grovekeeper: { name: 'Rootwake', icon: 'rootwake', color: 0x7ad860, waves: 3, gap: 0.5, status: 'stun', text: 'The old roots wake under the whole map and strike every enemy three times, holding them.' },
  leymage: { name: 'Ley Collapse', icon: 'ley_collapse', color: 0xa898ff, waves: 4, gap: 0.35, status: null, text: 'Every ley line on the map breaks at once: four surges through every enemy on it.' },
  corsair: { name: 'Last Broadside', icon: 'last_broadside', color: 0x5ad8b0, waves: 4, gap: 0.35, status: null, text: 'Every gun you have ever fired answers from the sea: four broadsides on every enemy on the map.' },
  ...on(M_FIFTH), // (the Mender: menderpaths.js, only while it is open)
};

/**
 * Each subclass's share, set on the bench (level 200, Immortal +10, four minutes against a boss: test/bench-dps.mjs) so
 * that the 5th Job skill adds about the same to every subclass's damage in a long fight.
 */
export const FIFTH_SHARE = {
  // (14 December 2026: about 8% of a six-minute fight's damage each, level 200, Immortal +10, an average player)
  // (2.18.0) set again, to the same share for all twelve: 14.0% of two minutes on the ledger's bench (level 200,
  // Immortal +10, an average player). The kits had moved under the old numbers: it had become 37% of a Sharpshooter's
  // two minutes, 25% of a Frostbinder's and 22% of a Corsair's, and 4% of a Windrunner's and 6% of an Assassin's. With
  // their burst beside it, the Frostbinder and the Corsair ended each of the Granted in four to seven seconds. And as
  // the ledger's level-200 factor counts the 5th Job, a subclass with a large one was weak from 151 to 199, before it
  // has the skill (the Sharpshooter on Lacuna's bosses), and one with a small one strong.
  berserker: 5.45, bulwark: 1.52, sharpshooter: 14.14, windrunner: 11.85, assassin: 20.24, shadowdancer: 21.01,
  pyromancer: 6.32, frostbinder: 7.64, samurai: 3.39, grovekeeper: 18.2, leymage: 7.82, corsair: 3.39,
  ...on(M_FIFTH_K), // (the Mender: menderpaths.js, only while it is open)
};

/** The kit entry for a subclass's 5th Job skill (slot `fifth`, on 3). */
export function fifthDef(spec) {
  const F = FIFTH[spec];
  if (!F) return null;
  const share = FIFTH_SHARE[spec] ?? 1, per = (FIFTH_K * share) / F.waves;
  return {
    key: '3', name: F.name, icon: F.icon, type: 'fifth', cd: FIFTH_CD, realCd: true, unlock: FIFTH_LEVEL, range: 999, fifth: true,
    waves: F.waves, gap: F.gap, status: F.status, color: F.color,
    dmg: (s) => s.ad * per,
    desc: `${F.text} ${F.waves} blows, each ${per >= 10 ? `${Math.round(per)} times` : `${Math.round(per * 100)}% of`} your attack damage, to every enemy on the map. The 5th Job: once every ${FIFTH_CD / 60} minutes, its own moment.`,
    role: 'The 5th Job, every 6 minutes: every enemy on the map at once.',
  };
}
