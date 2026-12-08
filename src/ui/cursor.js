// (1.45) The game's own cursor. Ko Ko, 9 December 2026: "would like a better in game cursor, default hard to see. allow
// cursor customizations". The system's crosshair is one thin line that vanishes over grass and spell effects; this one
// is drawn with a bright body and a dark edge, so it shows on any ground, and its shape, size and colour are settings.
// It is an SVG in a data address, so there is no file to load and nothing drawn each frame (no cost to the frame rate).
export const CURSOR_STYLES = { ring: 'Ring', cross: 'Crosshair', arrow: 'Arrow', blade: 'Blade', system: 'Plain (the old one)' };
export const CURSOR_SIZES = { small: ['Small', 24], medium: ['Medium', 32], large: ['Large', 44], huge: ['Huge', 56] };
export const CURSOR_COLORS = { gold: ['Gold', '#ffd25a'], white: ['White', '#ffffff'], cyan: ['Cyan', '#5ae6ff'], green: ['Green', '#7dff8a'], pink: ['Pink', '#ff7ad0'], red: ['Red', '#ff5a4a'], violet: ['Violet', '#b48cff'] };
export const CURSOR_DEFAULT = { style: 'ring', size: 'medium', color: 'gold' };

/** The cursor's picture as SVG text, and where its point is (as a share of its size). `foe`: over an enemy. */
export function cursorSvg({ style = 'ring', size = 'medium', color = 'gold' } = {}, foe = false) {
  const px = (CURSOR_SIZES[size] || CURSOR_SIZES.medium)[1], c = foe ? '#ff4a3a' : CURSOR_COLORS[color] ? CURSOR_COLORS[color][1] : /^#[0-9a-f]{6}$/i.test(color) ? color : CURSOR_COLORS.gold[1], k = '#0b0d12'; // (1.46) or a colour won in the Wishing Shop, by its own code
  let body, hot = [0.5, 0.5];
  // every shape is drawn twice: a wide dark stroke under a bright one
  const twice = (d, w, extra = '') => `<path d="${d}" fill="none" stroke="${k}" stroke-width="${w + 2.4}" stroke-linecap="round" stroke-linejoin="round" ${extra}/><path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`;
  if (style === 'cross') {
    body = twice('M16 2v9M16 21v9M2 16h9M21 16h9', 2.6) + `<circle cx="16" cy="16" r="2" fill="${c}" stroke="${k}" stroke-width="1.2"/>`;
    if (foe) body += twice('M16 16m-8 0a8 8 0 1 0 16 0a8 8 0 1 0 -16 0', 1.6);
  } else if (style === 'arrow') {
    body = `<path d="M3 2L3 25L9.5 19.5L14 29L18.5 27L14 17.5L23 17Z" fill="${c}" stroke="${k}" stroke-width="2.2" stroke-linejoin="round"/>`;
    hot = [3 / 32, 2 / 32];
  } else if (style === 'blade') {
    body = `<path d="M2 2L8 18L12 14L26 28L29 25L15 11L18 7Z" fill="${c}" stroke="${k}" stroke-width="2" stroke-linejoin="round"/><path d="M21 27l6 -6" stroke="${k}" stroke-width="5" stroke-linecap="round"/><path d="M21 27l6 -6" stroke="#e8e2d0" stroke-width="2.4" stroke-linecap="round"/>`;
    hot = [2 / 32, 2 / 32];
  } else {
    body = twice('M16 16m-9 0a9 9 0 1 0 18 0a9 9 0 1 0 -18 0', 2.4) + twice('M16 1.5v5M16 25.5v5M1.5 16h5M25.5 16h5', 2.2) + `<circle cx="16" cy="16" r="1.9" fill="${c}" stroke="${k}" stroke-width="1.1"/>`;
    if (foe) body += twice('M10.5 10.5l11 11M21.5 10.5l-11 11', 1.5);
  }
  return { svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${px}" height="${px}" viewBox="0 0 32 32">${body}</svg>`, px, hot };
}

/** A CSS `cursor` value for these choices ('system' is the browser's own). */
export function cursorCss(opts = {}, foe = false) {
  if (opts.style === 'system') return foe ? 'pointer' : 'crosshair';
  const { svg, px, hot } = cursorSvg(opts, foe);
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}") ${Math.round(hot[0] * px)} ${Math.round(hot[1] * px)}, ${foe ? 'pointer' : 'crosshair'}`;
}

/** Put the chosen cursor on the page: the game's canvas reads --cur-aim and --cur-foe (style.css, input.js). */
export function applyCursor(opts = {}, root = document.documentElement) {
  const o = { ...CURSOR_DEFAULT, ...opts };
  root.style.setProperty('--cur-aim', cursorCss(o, false));
  root.style.setProperty('--cur-foe', cursorCss(o, true));
  return o;
}
