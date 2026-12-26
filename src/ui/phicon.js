// A stand-in for a skill's picture until it is painted (Ko Ko, 26 December 2026, of the Mender: "just placeholder icons first? Later we can generate the icons"): a tile in the path's colour with the
// skill's initials, so that no two look alike and none could be taken for finished. A skill asks for one by calling its icon `ph_<name>`; painted, it is given the picture's name instead.
import { M_CLASS_SKILLS, M_SPECS, M_FORMS, M_BOOK, M_PASSIVES, M_ENL, M_FIFTH } from '../sim/menderpaths.js';
const TONE = { whalesinger: ['#1d5f86', '#0b2a42', '#c8f4ff'], soulstitcher: ['#8a2440', '#3a0c1c', '#ffd4dc'], dawnwing: ['#b0761a', '#4a2a08', '#fff2c4'], mender: ['#2f7a70', '#10332f', '#fdf0c8'] };
const OF = {};
for (const spec of Object.keys(M_SPECS)) for (const T of [M_CLASS_SKILLS[spec], M_SPECS[spec].kit, M_FORMS[spec].kit, M_BOOK[spec], M_PASSIVES[spec], M_ENL[spec], { f: M_FIFTH[spec] }]) for (const d of Object.values(T)) if (!OF[d.icon]) OF[d.icon] = spec;
export const isPlace = (name) => typeof name === 'string' && name.startsWith('ph_');
const words = (n) => n.replace(/^ph_/, '').replace(/ [23]$/, '').replace(/^(The|A) /, '').split(/[ -]/).filter((w) => !/^(of|the)$/i.test(w));
/** One or two letters a word: Pull Tight PT, Fluke Fl, Song of the Deep SD. */
export const initials = (n) => { const w = words(n); return w.length > 1 ? (w[0][0] + w[1][0]).toUpperCase() : w[0].slice(0, 2); };
export function placeInner(name) {
  const step = (/ ([23])$/.exec(name) || [])[1], [a, b, c] = TONE[OF[name.replace(/ [23]$/, '')] || 'mender'], id = 'ph' + Object.keys(TONE).findIndex((k) => TONE[k][0] === a);
  return `<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><rect x="0" y="0" width="24" height="24" fill="url(#${id})" stroke="none"/><text x="12" y="15.8" text-anchor="middle" font-size="11" font-weight="700" fill="${c}" stroke="none" style="font-family:Georgia,serif">${initials(name)}</text>${step ? Array.from({ length: +step }, (_, i) => `<circle cx="${12 + (i - (step - 1) / 2) * 4}" cy="20.5" r="1.1" fill="${c}" stroke="none"/>`).join('') : ''}`;
}
/** For an <img>: the same, as an address. */
export const iconSrc = (name) => (isPlace(name) ? 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="96" height="96">${placeInner(name)}</svg>`) : `icons/${name}.webp`);
