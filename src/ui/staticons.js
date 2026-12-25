// (2.56.0) A small picture for each stat, in its own colour, the same wherever the stat is shown. Ko Ko, 25 December 2026: "stats could have icons for easier reading".
const P = {
  atk: ['#ffb37a', '<path d="M14 4h6v6L10 20l-2-2-3 3-2-2 3-3-2-2z"/><path d="M9 14l7-7"/>'],
  sp: ['#c79bff', '<path d="M5 20L15 10"/><path d="M17 3l1.2 3.8L22 8l-3.8 1.2L17 13l-1.2-3.8L12 8l3.8-1.2z"/>'],
  hp: ['#ff8a8a', '<path d="M12 20s-8-4.9-8-10.6A4.4 4.4 0 0 1 12 7a4.4 4.4 0 0 1 8 2.4C20 15.1 12 20 12 20z"/>'],
  mp: ['#7db8ff', '<path d="M12 3s6 6.7 6 11a6 6 0 0 1-12 0c0-4.300 6-11 6-11z"/>'],
  armor: ['#a9bdd6', '<path d="M12 3l7 2.600v5.400c0 4.600-3 8-7 10-4-2-7-5.400-7-10V5.600z"/>'],
  as: ['#ffe07a', '<path d="M13 3L5 14h6l-1 7 8-11h-6z"/>'],
  ms: ['#8fe0b0', '<path d="M8 4v9l-3 3v3h14v-2c0-2-1-3-3-3l-3-2V4z"/><path d="M8 8h3M8 11h3"/>'],
  haste: ['#8fd8e8', '<circle cx="12" cy="13" r="7"/><path d="M12 9v4l3 2M10 3h4"/>'],
  crit: ['#ff9ab8', '<circle cx="12" cy="12" r="7"/><path d="M12 2v5M12 17v5M2 12h5M17 12h5"/>'],
  critd: ['#ff7f9f', '<path d="M12 2l2.200 6.200L20 5l-2.600 5.600L23 12l-5.600 1.400L20 19l-5.800-3.200L12 22l-2.200-6.200L4 19l2.600-5.600L1 12l5.600-1.400L4 5l5.800 3.200z"/>'],
  level: ['#ffd877', '<path d="M5 19V9M12 19V4M19 19v-6"/>'],
  star: ['#ffd877', '<path d="M12 3l2.700 5.900 6.300.7-4.700 4.300 1.300 6.300L12 17l-5.600 3.200 1.300-6.300L3 9.600l6.300-.7z"/>'],
  boss: ['#ff9b6a', '<path d="M4 8l4 3 4-7 4 7 4-3-1.500 10h-13z"/>'],
  dmg: ['#ffc27a', '<path d="M12 3c1 4 5 5 5 10a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 2 1 2 1-2 0-5 2-8z"/>'],
  ied: ['#d0b0ff', '<path d="M12 3l7 2.600v5.400c0 4.600-3 8-7 10-4-2-7-5.400-7-10V5.600z"/><path d="M9 8l3 4-1 2 3 4"/>'],
  power: ['#e8cfa0', '<path d="M12 3l8 5v8l-8 5-8-5V8z"/><path d="M8.5 13l3.5-4 3.500 4M8.500 16l3.500-4 3.500 4"/>'],
  main: ['#ffe9b0', '<path d="M12 4v16M4 12h16M7 7l10 10M17 7L7 17"/>'],
  fel: ['#a8e0c0', '<circle cx="8" cy="9" r="3"/><circle cx="16" cy="9" r="3"/><path d="M3 19c0-3 2-5 5-5s5 2 5 5M13 15c1-.7 2-1 3-1 3 0 5 2 5 5"/>'],
};
const OF = { level: 'level', power: 'power', ad: 'atk', atk: 'atk', sp: 'sp', hp: 'hp', hpPct: 'hp', armor: 'armor', as: 'as', ms: 'ms', haste: 'haste', crit: 'crit', str: 'main', dex: 'main', int: 'main', luk: 'main', allStat: 'star', allPct: 'star', boss: 'boss', dmg: 'dmg', ied: 'ied', mp: 'mp', critd: 'critd', level: 'level', fel: 'fel' };
/** The picture for a stat's key ('' when it has none). */
export function statIcon(key) {
  const d = P[OF[key]];
  return d ? `<svg class="st-ico" viewBox="0 0 24 24" aria-hidden="true" style="--sc:${d[0]}">${d[1]}</svg>` : '';
}
