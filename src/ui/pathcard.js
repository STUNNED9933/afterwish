// (2.113.2) A path's card, where you choose one (main.js fillSpecPick) and where Find your main shows your match. Ko Ko, 1 January 2027, of the page: "could use icons and better UI (like the stats bar)".
// Every stat has its picture in its own colour, the same on every card, so two paths can be compared at a glance; its bar is five cut stones in the path's colour, and what a path is best at is lit. Beside the name stands the
// path's emblem (the icon of its great skill), under it where it fights and what it does for a party, and at the foot the skills it brings, by their painted icons.
export const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
/** The six ratings: key, name, colour, picture, and what it says (shown on hover). */
export const RATINGS = [
  ['dmg', 'Damage', '#ff8f6b', '<path d="M19.500 3.500L9 14M14.500 3.500h5v5"/><path d="M5.500 12.500l6 6M8.500 15.500L4 20"/>', 'Against one strong enemy, such as a boss.'],
  ['area', 'Area', '#ffc861', '<circle cx="12" cy="12" r="2.600"/><path d="M12 2.500v4M12 17.500v4M2.500 12h4M17.500 12h4M5.300 5.300l2.800 2.800M15.900 15.900l2.800 2.800M18.700 5.300l-2.800 2.800M8.100 15.900l-2.800 2.800"/>', 'Against a crowd.'],
  ['def', 'Defence', '#8fb9ff', '<path d="M12 3l7.500 2.700v5.600c0 4.700-3.200 8-7.500 10-4.300-2-7.500-5.300-7.500-10V5.700z"/><path d="M12 7v9M8.500 10.500h7"/>', 'How much it can stand: blocks, shields and mending.'],
  ['mob', 'Mobility', '#86e3b4', '<path d="M4 7h7M3 12h6M5 17h5"/><path d="M13 5l7 7-7 7"/>', 'How fast and how far it moves.'],
  ['ctl', 'Control', '#d3a4ff', '<path d="M9.500 14.500l5-5"/><path d="M11 7.500l2-2a4 4 0 0 1 5.500 5.500l-2 2M13 16.500l-2 2A4 4 0 0 1 5.500 13l2-2"/>', 'Slowing, holding, pulling, and shielding others.'],
  ['diff', 'Difficulty', '#d8cfbd', '<path d="M12 3l2.700 5.900 6.300.7-4.700 4.300 1.300 6.300L12 17l-5.600 3.200 1.300-6.300L3 9.600l6.300-.7z"/>', 'How much there is to master.'],
];
// Ko Ko, 1 January 2027: "please change up close with melee as it is clearer ... physical melee, magic range, physical ranged, magic melee". Measured, not guessed: the school of each path's blows and how far off they land.
const SWORD = '<path d="M20 4l-9.500 9.500"/><path d="M14.500 4H20v5.500"/><path d="M7 11l6 6M9.500 14.500L5 19"/>', BOW = '<path d="M6 3c9 1 14 6 15 15"/><path d="M6 3L21 18"/><path d="M3 21L15 9M3 21v-4M3 21h4"/>', STAFF = '<path d="M4 21L14 11"/><path d="M17 2.500l1.300 3.700L22 7.500l-3.700 1.300L17 12.500l-1.300-3.700L12 7.500l3.700-1.300z"/>', WING = '<path d="M5 20L16 9"/><path d="M12.500 5.500l6 6"/><path d="M19 2.500l.9 2.600 2.600.9-2.600.9L19 9.500l-.9-2.600-2.600-.9 2.600-.9z"/>';
/** The four ways of fighting: words, picture, colour. */
export const WAY = { pm: ['Physical melee', SWORD, '#ffb37a'], pr: ['Physical ranged', BOW, '#ffb37a'], pb: ['Physical, any range', SWORD, '#ffb37a'], mm: ['Magic melee', WING, '#c3a8ff'], mr: ['Magic ranged', STAFF, '#c3a8ff'] };
/** How each path fights, and what it is in a party. */
export const ROLE = {
  berserker: ['pm', 'Fighter'], bulwark: ['pm', 'Guardian'], samurai: ['pm', 'Duelist'], sharpshooter: ['pr', 'Marksman'], windrunner: ['pr', 'Skirmisher'], grovekeeper: ['pr', 'Summoner'],
  assassin: ['pm', 'Finisher'], shadowdancer: ['pm', 'Trickster'], corsair: ['pb', 'Gambler'], pyromancer: ['mr', 'Destroyer'], frostbinder: ['mr', 'Controller'], leymage: ['mr', 'Artillery'],
  whalesinger: ['mr', 'Healer'], soulstitcher: ['mr', 'Healer'], dawnwing: ['mm', 'Healer'],
};
/** How far down its painting each path's face is (of the whole height): the card's window is shallow, and a face stands in it whatever the window's height. */
export const FACE = { berserker: 0.32, bulwark: 0.2, samurai: 0.22, sharpshooter: 0.22, windrunner: 0.2, grovekeeper: 0.34, assassin: 0.22, shadowdancer: 0.2, corsair: 0.23, pyromancer: 0.22, frostbinder: 0.2, leymage: 0.24, whalesinger: 0.15, soulstitcher: 0.27, dawnwing: 0.41 };
const ico = (d, c) => `<svg viewBox="0 0 24 24" aria-hidden="true"${c ? ` style="--ic:${c}"` : ''}>${d}</svg>`;
const say = (n) => (Number.isInteger(n) ? String(n) : n.toFixed(1));
/** The six ratings `R` ({ dmg: 4.5, ... }) as rows. The best of the first five are lit. */
export function ratingsHtml(R) {
  const top = Math.max(...RATINGS.slice(0, 5).map(([k]) => R[k]));
  return `<div class="pc-rates">${RATINGS.map(([k, name, c, d, tip]) => `<div class="pc-row${k !== 'diff' && R[k] >= Math.max(4, top) ? ' best' : ''}${k === 'diff' ? ' diff' : ''}" title="${esc(`${name}: ${tip}`)}"><i class="pc-ic" style="--ic:${c}">${ico(d)}</i><span>${name}</span>`
    + `<div class="pc-bar" role="img" aria-label="${name} ${say(R[k])} out of 5">${[0, 1, 2, 3, 4].map((i) => `<u style="--f:${Math.max(0, Math.min(1, R[k] - i))}"></u>`).join('')}</div><b>${say(R[k])}</b></div>`).join('')}</div>`;
}
/** Where it fights and what it is, in two small marks. */
export function roleHtml(id) { const r = ROLE[id], w = r && WAY[r[0]]; return r ? `<div class="pc-role"><span class="pc-way" style="--wc:${w[2]}">${ico(w[1])}${w[0]}</span><span>${r[1]}</span></div>` : ''; }
/** The path's emblem: its great skill's icon, in a ring of its colour. */
export const emblemHtml = (sp) => { const g = (sp.kit || {}).r; return g ? `<div class="pc-emblem"><img src="icons/${g.icon}.webp" alt="" draggable="false"></div>` : ''; };
/** The trait shown on the card: the first whose picture is not one of the skills' beside it. */
export const traitOf = (sp, traits) => { const L = traits || [], used = ['q', 'w', 'r'].map((k) => (sp.kit[k] || {}).icon); return L.find((t) => !used.includes(t[0])) || L[0]; };
/** What it brings: its Q, its W, its great skill, and its trait (`traits`: ui/traitcards.js's cards). `key`: a slot's key as it is set now. */
export function skillsHtml(sp, traits, key = (s) => s.toUpperCase()) {
  const K = ['q', 'w', 'r'].map((s) => sp.kit[s] && [s, sp.kit[s]]).filter(Boolean), T = traitOf(sp, traits);
  return `<div class="pc-skills">${K.map(([s, d]) => `<button type="button" tabindex="-1" class="pc-sk" data-sk="${s}"><img src="icons/${d.icon}.webp" alt="" draggable="false"><kbd>${esc(key(s))}</kbd><span>${esc(d.name)}</span></button>`).join('')}${T ? `<button type="button" tabindex="-1" class="pc-sk trait" data-sk="trait"><img src="icons/${T[0]}.webp" alt="" draggable="false"><span>${esc(T[1])}</span></button>` : ''}</div>`;
}
