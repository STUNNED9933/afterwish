// (1.45) The game's own cursor. Ko Ko, 9 December 2026: "would like a better in game cursor, default hard to see. allow
// cursor customizations". The system's crosshair is one thin line that vanishes over grass and spell effects; this one
// is drawn with a bright body and a dark edge, so it shows on any ground, and its shape, size and colour are settings.
// It is an SVG in a data address, so there is no file to load and nothing drawn each frame (no cost to the frame rate).
export const CURSOR_STYLES = { arrow: 'Arrow', blade: 'Blade', ring: 'Ring', cross: 'Crosshair', system: 'Plain (the old one)' };
export const CURSOR_SIZES = { small: ['Small', 24], medium: ['Medium', 32], large: ['Large', 44], huge: ['Huge', 56] };
export const CURSOR_COLORS = { gold: ['Gold', '#ffd25a'], white: ['White', '#ffffff'], cyan: ['Cyan', '#5ae6ff'], green: ['Green', '#7dff8a'], pink: ['Pink', '#ff7ad0'], red: ['Red', '#ff5a4a'], violet: ['Violet', '#b48cff'] };
export const CURSOR_DEFAULT = { style: 'arrow', size: 'medium', color: 'gold' }; // (1.47) an arrow by default

// (1.47) The cursor says what a click will do. Ko Ko: "i would like the cursor to change as it hovers different things,
// like an special arrow as default, talk icon when over NPC, blinking eyes icon when over signs, bounty board, glimmer,
// special attack cursor when over enemies, current scope cursor when aiming skills (with the indicator)."
//   point: the pointer (the shape chosen in Settings; an arrow unless changed)   aim: the scope, while a skill is aimed
//   foe: a sword, over an enemy   talk: a speech bubble, over someone to talk to
//   look / look2: an eye, open and shut (it blinks), over a sign, a board, a glimmer: something to look at
export const CURSOR_KINDS = ['point', 'aim', 'foe', 'talk', 'look', 'look2', 'way', 'fish']; // (1.56) way: over a portal, a waystone or the Waygate
// (1.74.27) and the hook: without it the fishing cursor's CSS ended in ", undefined", which the browser throws away whole,
// so over the water you only ever saw the plain arrow (Ko Ko: "the fishing hovering cursor still isn't in the game")
const FALLBACK = { point: 'default', aim: 'crosshair', foe: 'pointer', talk: 'pointer', look: 'help', look2: 'help', way: 'pointer', fish: 'pointer' };

/** The cursor's picture as SVG text, and where its point is (as a share of its size). `kind`: one of CURSOR_KINDS. */
export function cursorSvg({ style = 'arrow', size = 'medium', color = 'gold' } = {}, kind = 'point') {
  if (kind === true) kind = 'foe'; else if (!kind) kind = 'point';
  const px = (CURSOR_SIZES[size] || CURSOR_SIZES.medium)[1], k = '#0b0d12';
  const c = kind === 'foe' ? '#ff4a3a' : CURSOR_COLORS[color] ? CURSOR_COLORS[color][1] : /^#[0-9a-f]{6}$/i.test(color) ? color : CURSOR_COLORS.gold[1]; // (1.46) or a colour won in the Wishing Shop, by its own code
  let body, hot = [0.5, 0.5];
  // every shape is drawn twice: a wide dark stroke under a bright one
  const twice = (d, w, extra = '') => `<path d="${d}" fill="none" stroke="${k}" stroke-width="${w + 2.4}" stroke-linecap="round" stroke-linejoin="round" ${extra}/><path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`;
  const shape = kind === 'aim' ? (style === 'cross' ? 'cross' : 'ring') : kind === 'point' ? (style === 'ring' || style === 'cross' ? style : style === 'blade' ? 'blade' : 'arrow') : kind;
  if (shape === 'cross') {
    body = twice('M16 2v9M16 21v9M2 16h9M21 16h9', 2.6) + `<circle cx="16" cy="16" r="2" fill="${c}" stroke="${k}" stroke-width="1.2"/>`;
  } else if (shape === 'arrow') {
    // the special arrow: a broad head with a notch, and a bright spark at its point
    body = `<path d="M3 2L3 25L9.5 19.5L14 29L18.5 27L14 17.5L23 17Z" fill="${c}" stroke="${k}" stroke-width="2.2" stroke-linejoin="round"/><path d="M6.2 8.5L6.2 18.5L9.4 15.8" fill="none" stroke="#ffffff" stroke-opacity="0.75" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/>`;
    hot = [3 / 32, 2 / 32];
  } else if (shape === 'blade') {
    body = `<path d="M2 2L8 18L12 14L26 28L29 25L15 11L18 7Z" fill="${c}" stroke="${k}" stroke-width="2" stroke-linejoin="round"/><path d="M21 27l6 -6" stroke="${k}" stroke-width="5" stroke-linecap="round"/><path d="M21 27l6 -6" stroke="#e8e2d0" stroke-width="2.4" stroke-linecap="round"/>`;
    hot = [2 / 32, 2 / 32];
  } else if (shape === 'foe') {
    // a sword, point up and to the left (where it clicks), with its guard and grip
    body = `<path d="M2 2L5 13L19 27L27 19L13 5Z" fill="${c}" stroke="${k}" stroke-width="2" stroke-linejoin="round"/><path d="M6.5 6.5L21 21" stroke="#ffffff" stroke-opacity="0.7" stroke-width="1.3" stroke-linecap="round"/><path d="M15 29L29 15" stroke="${k}" stroke-width="6.4" stroke-linecap="round"/><path d="M15 29L29 15" stroke="#e8e2d0" stroke-width="3.6" stroke-linecap="round"/><path d="M24 24L29.5 29.5" stroke="${k}" stroke-width="6" stroke-linecap="round"/><path d="M24 24L29.5 29.5" stroke="#8a5a2a" stroke-width="3.2" stroke-linecap="round"/>`;
    hot = [2 / 32, 2 / 32];
  } else if (shape === 'talk') {
    // a speech bubble with its tail at the click, three dots inside
    body = `<path d="M3 29L8 21.5C5 19.5 4 17 4 14C4 8 9.5 4 17 4C24.5 4 30 8 30 14C30 20 24.5 24 17 24C15 24 13.5 23.8 12 23.2Z" fill="${c}" stroke="${k}" stroke-width="2.2" stroke-linejoin="round"/>${[11, 17, 23].map((x) => `<circle cx="${x}" cy="14" r="2" fill="${k}"/>`).join('')}`;
    hot = [3 / 32, 29 / 32];
  } else if (shape === 'way') {
    // (1.56) Ko Ko: "new cursor hover design when hovering teleport circle and waystone/ waygate". A gate turning: two
    // arcs chasing each other round a star (where the click lands).
    body = twice('M5 17A11 11 0 0 1 21.5 6.5', 2.8) + twice('M27 15A11 11 0 0 1 10.5 25.5', 2.8) + twice('M17.5 3.5L22 6.5L18.5 10.5', 2.4) + twice('M14.5 28.5L10 25.5L13.5 21.5', 2.4)
      + `<path d="M16 9.5L18 14L22.5 16L18 18L16 22.5L14 18L9.5 16L14 14Z" fill="${c}" stroke="${k}" stroke-width="1.6" stroke-linejoin="round"/>`;
    hot = [0.5, 0.5];
  } else if (shape === 'fish') {
    // (1.69) Ko Ko: "Custom cursor for fishing hover". A line coming down to a barbed hook, and the float above it;
    // the click lands on the hook's point.
    // (1.71.3) Ko Ko: "its own unique fishing icon": a fish leaping at a hook, unlike any other cursor; the click is the
    // hook's point (top left)
    body = twice('M4 3.5c0 4 1.5 6.5 4.5 6.5S12 8 12 5.5', 2.4) + twice('M4 3.5l-1.6 2.2M4 3.5l2.4 1', 2)
      + `<path d="M11.5 21.5c3-6.5 9-9.5 15-7.5c-1.2 1.5-1.4 3-1 4.2c-0.7 1.4-1.9 2.7-3.6 3.6c-3.5 1.9-7.2 1.3-10.4-0.3z" fill="#4fc8d8" stroke="${k}" stroke-width="1.8" stroke-linejoin="round"/>`
      + `<path d="M11.5 21.5l-4.5-2.2l1.6 4.4l-3 3.3l5.2-0.6z" fill="#2f9fb0" stroke="${k}" stroke-width="1.6" stroke-linejoin="round"/>`
      + `<circle cx="22" cy="16.6" r="1.3" fill="${k}"/><path d="M15 20.5c2.5-2.6 5-3.6 7.5-3.6" stroke="#dff8fb" stroke-width="1.3" fill="none" stroke-linecap="round"/>`
      + twice('M12 5.5l2.5 9', 1.4);
    hot = [4 / 32, 3.5 / 32];
  } else if (shape === 'look' || shape === 'look2') {
    // an eye: open, or shut for the blink
    body = shape === 'look'
      ? `<path d="M2 16C6 8.5 11 6 16 6C21 6 26 8.5 30 16C26 23.5 21 26 16 26C11 26 6 23.5 2 16Z" fill="#fdfbf2" stroke="${k}" stroke-width="2.2" stroke-linejoin="round"/><circle cx="16" cy="16" r="6.2" fill="${c}" stroke="${k}" stroke-width="1.6"/><circle cx="16" cy="16" r="2.6" fill="${k}"/><circle cx="18.2" cy="13.6" r="1.3" fill="#ffffff"/>`
      : twice('M2.5 15C7 21 11.5 22.5 16 22.5C20.5 22.5 25 21 29.5 15', 2.6) + twice('M8 22l-2 3.5M16 23.5v4M24 22l2 3.5', 2);
  } else {
    body = twice('M16 16m-9 0a9 9 0 1 0 18 0a9 9 0 1 0 -18 0', 2.4) + twice('M16 1.5v5M16 25.5v5M1.5 16h5M25.5 16h5', 2.2) + `<circle cx="16" cy="16" r="1.9" fill="${c}" stroke="${k}" stroke-width="1.1"/>`;
  }
  return { svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${px}" height="${px}" viewBox="0 0 32 32">${body}</svg>`, px, hot };
}

/** A CSS `cursor` value for these choices ('system' is the browser's own). */
export function cursorCss(opts = {}, kind = 'point') {
  if (kind === true) kind = 'foe'; else if (!kind) kind = 'point';
  if (opts.style === 'system') return kind === 'point' ? 'crosshair' : FALLBACK[kind];
  const { svg, px, hot } = cursorSvg(opts, kind);
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}") ${Math.round(hot[0] * px)} ${Math.round(hot[1] * px)}, ${FALLBACK[kind]}`;
}

/** Put the chosen cursors on the page: the game's canvas reads --cur-point, --cur-aim, --cur-foe, --cur-talk, --cur-look and --cur-look2 (style.css, input.js). */
export function applyCursor(opts = {}, root = document.documentElement) {
  const o = { ...CURSOR_DEFAULT, ...opts };
  for (const kind of CURSOR_KINDS) root.style.setProperty('--cur-' + kind, cursorCss(o, kind));
  // (1.52) the menus too: the title, the pause page, every window (style.css). The plain choice leaves them the browser's.
  if (o.style === 'system') root.style.removeProperty('--cur-ui'); else root.style.setProperty('--cur-ui', cursorCss(o, 'point'));
  if (root.classList) root.classList.toggle('game-cursor', o.style !== 'system');
  return o;
}
