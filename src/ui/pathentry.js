// (2.77.2) How each path comes onto the creation page: a scene two seconds long that says who they are. Ko Ko, 28 December 2026: "it looks fine but it is too repetitive and misses the opportunity
// [to] showcase the class's personality. I would love if the icons could have an effect before they pop up too, for example the assassin hides in the shadows and slashes suddenly, so it could have
// shadowy effect creep up and do the sudden slash before fading back into the shadow". So every one of them has three parts: something that builds, the blow, and where it goes back to.
//
// Everything seen is painted (his: "the drawn effects for all are really bad"): the path's own blow (art/fx/<path>.webp), the game's painted smoke, frost, embers and runes (fx/), and the hero's own
// painting, darkened, doubled or cut in two. Only the browser's own animations move them, so it costs the page nothing once it is over.
//
// { hit: when the blow lands in the path's sound (tools/sound/pathpicks.py); lead: how long the build is before that sound begins; stay: from the blow until all is gone; at: [x, y, width] of the blow on
// the page, in hundredths; push: how hard the hero is moved by it }.
export const ENTRY = {
  berserker: { lead: 0.62, hit: 0.40, stay: 1.1, at: [70, 46, 66], push: 13 },
  bulwark: { lead: 0.62, hit: 0.21, stay: 1.15, at: [69, 50, 74], push: 5 },
  samurai: { lead: 0.75, hit: 0.29, stay: 1.2, at: [69, 46, 78], push: 0 },
  sharpshooter: { lead: 0.62, hit: 0.24, stay: 1.0, at: [70, 45, 62], push: 5 },
  windrunner: { lead: 0.35, hit: 0.42, stay: 1.2, at: [69, 48, 74], push: 0 },
  grovekeeper: { lead: 0.5, hit: 0.46, stay: 1.4, at: [69, 47, 74], push: 0 },
  assassin: { lead: 0.72, hit: 0.37, stay: 1.2, at: [69, 45, 78], push: 9 },
  shadowdancer: { lead: 0.75, hit: 0.22, stay: 1.2, at: [66, 44, 76], push: 6 },
  corsair: { lead: 0.62, hit: 0.37, stay: 1.2, at: [62, 47, 64], push: 16 },
  pyromancer: { lead: 0.55, hit: 0.38, stay: 1.25, at: [69, 48, 74], push: 5 },
  frostbinder: { lead: 0.7, hit: 0.35, stay: 1.15, at: [69, 48, 76], push: 7 },
  leymage: { lead: 0.45, hit: 0.47, stay: 1.15, at: [69, 45, 72], push: 6 },
  whalesinger: { lead: 0.35, hit: 0.55, stay: 1.35, at: [66, 54, 82], push: 0 },
  soulstitcher: { lead: 0.55, hit: 0.44, stay: 1.1, at: [69, 46, 78], push: 8 },
  dawnwing: { lead: 0.6, hit: 0.43, stay: 1.25, at: [69, 46, 80], push: 6 },
};
export const fxOf = (spec) => `art/fx/${spec}.webp`;
const TEX = (n) => `fx/fx_${n}.webp`;
/** The game's own painted pieces each scene uses besides its blow. */
const USES = {
  berserker: ['crack', 'flame'], bulwark: ['rune_b', 'halo'], samurai: ['flare'], sharpshooter: ['starring', 'flame', 'spark'], windrunner: ['leaf', 'twirl_a'], grovekeeper: ['leaf', 'halo'], assassin: ['smoke', 'ink'],
  shadowdancer: ['smoke', 'sigil'], corsair: ['spark', 'smoke'], pyromancer: ['flame', 'feather', 'crack'], frostbinder: ['frost', 'halo'], leymage: ['rune_a', 'rune_b', 'spark'], whalesinger: ['halo'], soulstitcher: ['starring', 'spark'], dawnwing: ['halo', 'feather'],
};
const seen = new Map();
const fetchPic = (src) => { if (!seen.has(src)) { const im = new Image(); im.decoding = 'async'; im.src = src; seen.set(src, im); } return seen.get(src); };
/** Fetched ahead (not unpacked: that happens as it is shown). */
export function warmEntry(spec) { if (!ENTRY[spec]) return null; for (const n of USES[spec] || []) fetchPic(TEX(n)); return fetchPic(fxOf(spec)); }

const C = 'translate(-50%, -50%)';
const OUT = 'cubic-bezier(0.12, 0.8, 0.25, 1)', IN = 'cubic-bezier(0.6, 0, 0.9, 0.35)', SOFT = 'ease-in-out';

/** The stage a scene is played on: what it may put up, and how it moves it. All times in seconds from the click. */
function stageOf(root, spec, E, box, back, art) {
  const W = box.clientWidth || 1280, H = box.clientHeight || 720, T = E.lead + E.hit, src = fxOf(spec), face = art && art.querySelector('img');
  const used = new Map();
  const S = {
    T, W, H, E, art, X: E.at[0], Y: E.at[1], end: T + E.stay,
    /** A painted thing at (x, y), w wide, all hundredths of the page. behind: under the hero; dark: laid on as it is (smoke, ink), not as light. */
    pic(what, x, y, w, { behind = false, dark = false, css = '' } = {}) {
      const im = new Image(); im.alt = ''; im.decoding = 'async'; im.src = what ? TEX(what) : src; im.style.cssText = `left:${x}%;top:${y}%;width:${w}%;${dark ? 'mix-blend-mode:normal;' : ''}${css}`;
      (behind ? back : box).append(im); return im;
    },
    /** The hero's own painting once more. behind, or over the hero. */
    self({ behind = false, css = '' } = {}) { const d = document.createElement('div'); d.className = 'cm-fx-self'; if (face) { const im = new Image(); im.alt = ''; im.src = face.src; d.append(im); } d.style.cssText = css; (behind ? back : box).append(d); return d; },
    /** The country behind them. */
    land: root.querySelector('.cm-bg'),
    /** A sheet over the page to put things on, so that what is on it can be uncovered together. */
    sheet() { const d = document.createElement('div'); d.className = 'cm-fx-veil'; d.style.opacity = 1; d.style.mixBlendMode = 'screen'; box.append(d); return d; },
    /** A colour over the whole page (a gradient, no shapes). */
    veil(bg, { behind = false, blend = 'normal' } = {}) { const d = document.createElement('div'); d.className = 'cm-fx-veil'; d.style.background = bg; d.style.mixBlendMode = blend; (behind ? back : box).append(d); return d; },
    /** Moves it: frames, from `at` for `dur` seconds. The first frame holds before, the last after. */
    go(el, frames, at, dur, easing = OUT, more = {}) {
      if (!el) return null;
      // (a second movement of the same thing begins when it begins: held before that, its first frame would hide the first one)
      const had = used.get(el) || used.set(el, new Set()).get(el), props = new Set(frames.flatMap((f) => Object.keys(f)).filter((k) => k !== 'offset')), again = [...props].some((k) => had.has(k)); for (const k of props) had.add(k);
      return el.animate(frames, { delay: at * 1000, duration: Math.max(1, dur * 1000), easing, fill: again ? 'forwards' : 'both', ...more });
    },
    /** (dx, dy) in hundredths of the page, turned r degrees, k times the size. */
    tf: (dx = 0, dy = 0, r = 0, k = 1, ky = k) => `${C} translate(${(dx * W) / 100}px, ${(dy * H) / 100}px) rotate(${r}deg) scale(${k}, ${ky})`,
    /** The blow landing on the hero: a jolt, and its light on them; then as they were. */
    jolt(px = E.push, py = px * 0.5, light = 1.6) { S.go(art, [{ transform: 'none', filter: 'brightness(1)' }, { transform: `translate(${-px}px, ${py}px) scale(1.02)`, filter: `brightness(${light})`, offset: 0.12 }, { transform: `translate(${px * 0.45}px, 0) scale(1.01)`, filter: 'brightness(1.2)', offset: 0.34 }, { transform: 'none', filter: 'brightness(1)' }], T, 0.6); },
    /** The whole picture shaken, `n` times, dying away. */
    shake(px, at = T, n = 5) { const f = [{ translate: '0 0' }]; for (let i = 0; i < n; i++) { const k = 1 - i / n; f.push({ translate: `${(i % 2 ? 1 : -1) * px * k}px ${(i % 3 ? -0.6 : 0.6) * px * k}px` }); } f.push({ translate: '0 0' }); S.go(art, f, at, 0.07 * n + 0.08, 'linear'); S.go(back, f, at, 0.07 * n + 0.08, 'linear'); },
  };
  return S;
}

/** The scenes. Each is given its stage; S.T is the moment of the blow. */
const SCENES = {
  // Nothing there but the dark. It climbs, it closes, it is quite still. Two cuts, one across the other, light up who was standing in it, and the dark takes her back.
  assassin(S) {
    const { T, X, Y } = S, dim = S.veil('radial-gradient(ellipse 95% 120% at 69% 46%, rgba(5,3,12,0.985) 40%, rgba(7,4,16,0.9) 75%, rgba(8,4,18,0.75) 100%)');
    S.go(dim, [{ opacity: 0 }, { opacity: 1, offset: 0.42 }, { opacity: 1, offset: 0.5 }, { opacity: 0.1, offset: 0.53 }, { opacity: 0.55, offset: 0.78 }, { opacity: 0 }], 0, T * 2, 'linear');
    S.go(S.art, [{ filter: 'brightness(0.5)' }, { filter: 'brightness(0.3)', offset: 0.45 }, { filter: 'brightness(0.3)', offset: 0.98 }, { filter: 'brightness(2.4) contrast(1.2)' }], 0, T, 'linear');
    for (const [i, x, w, d] of [[0, 52, 34, 0], [1, 66, 40, 0.09], [2, 82, 36, 0.04], [3, 60, 44, 0.2], [4, 76, 42, 0.17], [5, 90, 30, 0.13], [6, 44, 30, 0.16]]) {
      const s = S.pic('smoke', x, 100, w, { dark: true, css: 'filter:brightness(0.5) sepia(1) hue-rotate(222deg) saturate(2.6) brightness(0.15) blur(3px);' }), up = -34 - (i % 3) * 13;
      S.go(s, [{ opacity: 0, transform: S.tf(0, 26, i * 40, 0.8) }, { opacity: 0.95, transform: S.tf((i % 2 ? 2 : -2), up, i * 40 + 22, 1.25), offset: 0.46 }, { opacity: 0.95, transform: S.tf((i % 2 ? 2 : -2), up - 3, i * 40 + 27, 1.3), offset: 0.5 },
        { opacity: 0.5, transform: S.tf((x - X) * 0.4, up + 8, i * 40 + 30, 1.45), offset: 0.56 }, { opacity: 0.8, transform: S.tf(0, up + 12, i * 40 + 44, 1.2), offset: 0.76 }, { opacity: 0, transform: S.tf(0, 24, i * 40 + 60, 0.9) }], d * 0.7, T * 2 - d * 0.7, SOFT);
    }
    // the two cuts: the painting's own, one arm of it at a time
    const arm = (clip, at, way) => {
      const sh = S.sheet(), c = S.pic('', X, Y, S.E.at[2], { css: `mask-image:linear-gradient(to ${clip}, transparent 27%, #000 43%, #000 57%, transparent 73%);mask-size:100% 100%;` }); sh.append(c);
      S.go(sh, [{ maskImage: `linear-gradient(${way}deg, #000 42%, transparent 58%)`, maskSize: '280% 280%', maskPosition: from(way)[0] }, { maskImage: `linear-gradient(${way}deg, #000 42%, transparent 58%)`, maskSize: '280% 280%', maskPosition: from(way)[1] }], at, 0.07, 'linear');
      S.go(c, [{ opacity: 0, transform: S.tf(0, 0, 0, 1.1), filter: 'brightness(3)' }, { opacity: 1, transform: S.tf(0, 0, 0, 1.02), filter: 'brightness(2)', offset: 0.04 }, { opacity: 1, transform: S.tf(), filter: 'brightness(1.1)', offset: 0.24 }, { opacity: 0.85, filter: 'brightness(0.8)', offset: 0.5 }, { opacity: 0, transform: S.tf(0, 1, 0, 0.93), filter: 'brightness(0.15) blur(5px)' }], at, 0.95, 'linear');
    };
    arm('top right', T, 128); arm('top left', T + 0.12, 232);
    S.go(S.art, [{ filter: 'brightness(2.4) contrast(1.2)', transform: 'none' }, { filter: 'brightness(0.7)', transform: 'translate(-7px, 3px)', offset: 0.09 }, { filter: 'brightness(2.2)', transform: 'translate(8px, 3px)', offset: 0.13 }, { filter: 'brightness(0.55)', transform: 'none', offset: 0.5 }, { filter: 'brightness(1)', transform: 'none' }], T, 1.15, 'linear');
  },
  // Two heartbeats, each redder than the last. Then it comes down through everything, and the ground stays split.
  berserker(S) {
    const { T, X, Y } = S, red = S.veil('radial-gradient(ellipse 48% 66% at 69% 46%, transparent 24%, rgba(150,8,4,0.6) 78%, rgba(60,0,0,0.85) 100%)');
    const b1 = T - 0.86, b2 = T - 0.42;
    S.go(red, [{ opacity: 0 }, { opacity: 0.55, offset: 0.12 }, { opacity: 0.2, offset: 0.4 }, { opacity: 0.95, offset: 0.55 }, { opacity: 0.6, offset: 0.98 }, { opacity: 0 }], b1, T - b1, 'linear');
    for (const [b, k] of [[b1, 1.022], [b2, 1.045]]) S.go(S.art, [{ transform: 'none', filter: 'none' }, { transform: `scale(${k})`, filter: `brightness(1.25) saturate(1.6) sepia(0.25) hue-rotate(-18deg)`, offset: 0.25 }, { transform: 'none', filter: 'none', offset: 0.55 }, { transform: `scale(${1 + (k - 1) * 0.6})`, filter: 'brightness(1.1) saturate(1.4)', offset: 0.7 }, { transform: 'none', filter: 'none' }], b, 0.36, 'linear', { fill: 'none' });
    for (let i = 0; i < 9; i++) { const f = S.pic('flame', 44 + i * 6.2, 92 + (i % 3) * 5, 5 + (i % 4) * 2.4, { behind: i % 2 === 0 }); S.go(f, [{ opacity: 0, transform: S.tf(0, 8, 0, 0.5) }, { opacity: 0.9, transform: S.tf((i % 2 ? 1 : -1), -6, 0, 1.1), offset: 0.4 }, { opacity: 0, transform: S.tf((i % 2 ? 3 : -3), -46 - (i % 4) * 9, 0, 0.3) }], b1 + (i % 5) * 0.12, 0.95, 'ease-out'); }
    const cut = S.pic('', X, Y, S.E.at[2]);
    S.go(cut, [{ maskImage: 'linear-gradient(135deg, #000 42%, transparent 58%)', maskSize: '280% 280%', maskPosition: from(135)[0] }, { maskImage: 'linear-gradient(135deg, #000 42%, transparent 58%)', maskSize: '280% 280%', maskPosition: from(135)[1] }], T, 0.1, 'linear');
    S.go(cut, [{ opacity: 0, transform: S.tf(-9, -14, -24, 1.4), filter: 'brightness(3)' }, { opacity: 1, transform: S.tf(0, 0, 0, 1.12), filter: 'brightness(2)', offset: 0.09 }, { opacity: 1, transform: S.tf(0, 1, 2, 1.08), filter: 'brightness(1.2)', offset: 0.4 }, { opacity: 0, transform: S.tf(1, 5, 5, 1.05), filter: 'brightness(0.7)' }], T, 0.85, 'linear');
    const split = S.pic('crack', X, 92, 54, { behind: true }); // the ground
    S.go(split, [{ opacity: 0, transform: S.tf(0, 0, 0, 0.2, 0.07) }, { opacity: 1, transform: S.tf(0, 0, 0, 1.15, 0.4), offset: 0.1 }, { opacity: 0.8, transform: S.tf(0, 0, 0, 1.2, 0.42), offset: 0.6 }, { opacity: 0, transform: S.tf(0, 0, 0, 1.2, 0.42) }], T + 0.03, S.E.stay, 'linear');
    S.shake(15, T + 0.02, 7); S.jolt();
  },
  // Broken pieces of light are drawn in from every side and stand still round him. Something is held. Then he gives it all back at once.
  bulwark(S) {
    const { T, X, Y } = S, w = S.E.at[2];
    for (const [k, r, d] of [[2.3, 40, 0], [1.9, -35, 0.12], [1.6, 70, 0.24]]) { const g = S.pic('', X, Y, w); S.go(g, [{ opacity: 0, transform: S.tf(0, 0, r, k) }, { opacity: 0.75, offset: 0.6 }, { opacity: 0, transform: S.tf(0, 0, 0, 0.16) }], T - 0.8 + d, 0.56, IN); }
    const wall = S.pic('rune_b', X, Y, 40, { behind: true, css: 'filter:sepia(0.6) saturate(2.6);' });
    S.go(wall, [{ opacity: 0, transform: S.tf(0, 0, -30, 0.5) }, { opacity: 0.9, transform: S.tf(0, 0, 0, 1), offset: 0.38 }, { opacity: 1, transform: S.tf(0, 0, 0, 1.02), offset: 0.52 }, { opacity: 0, transform: S.tf(0, 0, 0, 1.7) }], T - 0.6, 1.2, OUT);
    S.go(S.art, [{ filter: 'brightness(1)', transform: 'none' }, { filter: 'brightness(0.62) sepia(0.4)', transform: 'scale(0.982) translateY(6px)' }], T - 0.62, 0.6, SOFT);
    for (const [at, k, r] of [[0, 1.25, 0], [0.09, 1.75, 24]]) { const g = S.pic('', X, Y, w); S.go(g, [{ opacity: 0, transform: S.tf(0, 0, r, 0.12), filter: 'brightness(1.6)' }, { opacity: 1, transform: S.tf(0, 0, r + 4, k * 0.8), filter: 'brightness(1.25)', offset: 0.12 }, { opacity: 0.85, transform: S.tf(0, 0, r + 6, k), filter: 'brightness(1)', offset: 0.42 }, { opacity: 0, transform: S.tf(0, 2, r + 9, k * 1.12) }], T + at, 1.0, 'linear'); }
    const ring = S.pic('halo', X, 86, 40, { css: 'filter:sepia(1) saturate(3) hue-rotate(-14deg);' }); S.go(ring, [{ opacity: 1, transform: S.tf(0, 0, 0, 0.2, 0.06) }, { opacity: 0, transform: S.tf(0, 0, 0, 2.5, 0.7) }], T, 0.7);
    S.shake(9, T, 6); S.jolt(3, 8, 1.8);
  },
  // The colour goes out of the world. It is so quiet. One line, and everything it crossed is in two before it knows; then it is whole again.
  samurai(S) {
    const { T, X, Y } = S, grey = S.veil('rgba(12,16,28,0.55)', { behind: true });
    S.go(grey, [{ opacity: 0 }, { opacity: 1, offset: 0.4 }, { opacity: 1, offset: 0.62 }, { opacity: 0 }], 0, T + 0.75, 'linear');
    S.go(S.art, [{ filter: 'grayscale(0) brightness(1)' }, { filter: 'grayscale(1) brightness(0.95)', offset: 0.5 }, { filter: 'grayscale(1) brightness(0.9)' }], 0.05, T - 0.05, SOFT);
    S.go(S.land, [{ filter: 'grayscale(0)' }, { filter: 'grayscale(1) brightness(0.8)', offset: 0.35 }, { filter: 'grayscale(1) brightness(0.75)', offset: 0.62 }, { filter: 'grayscale(0)' }], 0, T + 0.75, 'linear');
    const glint = S.pic('flare', X - 14, Y + 17, 15); S.go(glint, [{ opacity: 0, transform: S.tf(0, 0, 0, 0.1) }, { opacity: 1, transform: S.tf(0, 0, 25, 1), offset: 0.5 }, { opacity: 0, transform: S.tf(0, 0, 50, 0.1) }], T - 0.3, 0.26, 'linear');
    // the hero in two, along the cut
    const A = S.self({ css: 'clip-path:polygon(-20% -10%, 120% -10%, 120% 26%, -20% 74%);' }), B = S.self({ css: 'clip-path:polygon(120% 26%, 120% 110%, -20% 110%, -20% 74%);' });
    const halves = (d) => [{ opacity: 1, transform: 'none', filter: 'grayscale(1) brightness(0.9)' }, { opacity: 1, transform: `translate(${-4.2 * d}%, ${1.9 * d}%)`, filter: 'grayscale(0.8) brightness(1.5)', offset: 0.1 }, { opacity: 1, transform: `translate(${-4.6 * d}%, ${2.1 * d}%)`, filter: 'grayscale(0.5) brightness(1)', offset: 0.55 }, { opacity: 1, transform: 'none', filter: 'none', offset: 0.8 }, { opacity: 0, transform: 'none', filter: 'none' }];
    S.go(A, [{ opacity: 0 }, { opacity: 0 }], 0, T, 'linear'); S.go(B, [{ opacity: 0 }, { opacity: 0 }], 0, T, 'linear');
    S.go(A, halves(1), T, 0.95, 'linear', { fill: 'forwards' }); S.go(B, halves(-1), T, 0.95, 'linear', { fill: 'forwards' });
    S.go(S.art, [{ opacity: 0 }, { opacity: 0, offset: 0.78 }, { opacity: 1, offset: 0.8 }, { opacity: 1 }], T, 0.95, 'linear', { fill: 'none' });
    S.go(S.art, [{ filter: 'none' }, { filter: 'none' }], T, 0.95, 'linear');
    const cut = S.pic('', X, Y, S.E.at[2]);
    S.go(cut, [{ maskImage: 'linear-gradient(80deg, #000 42%, transparent 58%)', maskSize: '280% 280%', maskPosition: from(80)[0] }, { maskImage: 'linear-gradient(80deg, #000 42%, transparent 58%)', maskSize: '280% 280%', maskPosition: from(80)[1] }], T, 0.06, 'linear');
    S.go(cut, [{ opacity: 0, transform: S.tf(-4, 4, 16, 1.2), filter: 'brightness(3)' }, { opacity: 1, transform: S.tf(0, 0, 18, 1.22), filter: 'brightness(1.8)', offset: 0.05 }, { opacity: 1, transform: S.tf(1, 0, 18, 1.24), filter: 'brightness(1.1)', offset: 0.32 }, { opacity: 0, transform: S.tf(3, -1, 18, 1.3), filter: 'brightness(0.8)' }], T, 0.8, 'linear');
  },
  // She sights. The world narrows to one circle and the breath is held. One shaft goes past, then the rest of them.
  sharpshooter(S) {
    const { T, X, Y } = S, iris = S.veil('radial-gradient(circle at 69% 42%, transparent 13%, rgba(8,5,4,0.93) 27%)');
    S.go(iris, [{ opacity: 0, transform: 'scale(3.2)' }, { opacity: 1, transform: 'scale(1.35)', offset: 0.45 }, { opacity: 1, transform: 'scale(1.02)', offset: 0.94 }, { opacity: 1, transform: 'scale(1)' }], 0.04, T - 0.04, OUT);
    S.go(iris, [{ opacity: 1, transform: 'scale(1)' }, { opacity: 0, transform: 'scale(4)' }], T, 0.4, OUT, { fill: 'forwards' });
    const sight = S.pic('starring', X, 42, 24, { css: 'filter:sepia(1) saturate(5) hue-rotate(-14deg);' });
    S.go(sight, [{ opacity: 0, transform: S.tf(-12, 12, -60, 2) }, { opacity: 0.8, transform: S.tf(4, -4, -14, 1.2), offset: 0.45 }, { opacity: 0.9, transform: S.tf(0, 0, 0, 0.86), offset: 0.85 }, { opacity: 1, transform: S.tf(0, 0, 0, 0.76), offset: 0.97 }, { opacity: 0, transform: S.tf(0, 0, 0, 1.5) }], 0.06, T - 0.02, SOFT);
    const tip = S.pic('spark', X - 40, Y + 40, 9); S.go(tip, [{ opacity: 0, transform: S.tf(0, 0, 0, 0.2) }, { opacity: 1, transform: S.tf(0, 0, 80, 1.5) }], T - 0.34, 0.34, IN, { fill: 'none' });
    // the volley: painted shafts along their own line (up and to the right)
    for (const [at, ox, oy, k, dur, behind] of [[0, 0, 0, 1.15, 0.34, false], [0.13, -9, -17, 0.55, 0.3, true], [0.2, 10, 15, 0.7, 0.3, false], [0.28, -2, -25, 0.42, 0.28, true], [0.34, 14, 1, 0.5, 0.3, true]]) {
      const a = S.pic('', X + ox, Y + oy, S.E.at[2], { behind });
      S.go(a, [{ opacity: 0, transform: S.tf(-62, 66, 0, k), filter: 'brightness(1.4)' }, { opacity: 1, offset: 0.12 }, { opacity: 1, transform: S.tf(0, 0, 0, k * 1.05), filter: 'brightness(1.9)', offset: 0.5 }, { opacity: 1, offset: 0.9 }, { opacity: 0, transform: S.tf(66, -70, 0, k), filter: 'brightness(1.2)' }], T - dur / 2 + at, dur, 'linear');
    }
    for (let i = 0; i < 7; i++) { const f = S.pic('flame', X - 22 + i * 7.4, Y + 24 - i * 8, 4 + (i % 3) * 2); S.go(f, [{ opacity: 0, transform: S.tf(0, 0, 45, 0.4) }, { opacity: 0.95, transform: S.tf(0, -1, 30, 1.2), offset: 0.2 }, { opacity: 0, transform: S.tf(2, -9, 0, 0.3) }], T + 0.02 + i * 0.018, 0.75, 'ease-out'); }
    S.jolt(5, 1, 1.7);
  },
  // A breath of air, one leaf, then ten. It turns, it takes hold, it lifts her off her feet, and it is gone over the hill.
  windrunner(S) {
    const { T, X, Y } = S;
    for (let i = 0; i < 13; i++) {
      const a = i * 0.62, R = 17 + (i % 4) * 5, l = S.pic('leaf', X, Y, 3.4 + (i % 3) * 1.5, { behind: i % 3 === 0 }), ring = (k, q) => S.tf(Math.cos(a + q) * R * k, Math.sin(a + q) * R * k * 0.9, (a + q) * 57 + i * 30, 1);
      S.go(l, [{ opacity: 0, transform: S.tf(-64, 26 - i * 4, i * 30, 1) }, { opacity: 1, transform: ring(1.5, -2.6), offset: 0.3 }, { opacity: 1, transform: ring(1.15, -1.1), offset: 0.42 }, { opacity: 1, transform: ring(1, 0.6), offset: 0.54 }, { opacity: 1, transform: ring(1.1, 2.4), offset: 0.66 }, { opacity: 0, transform: S.tf(62, -34 + i * 3, i * 30 + 500, 1) }], i * 0.022, T + 0.95, 'linear');
    }
    for (const [k, r0, behind, d] of [[1.05, -420, true, 0], [0.86, -260, false, 0.1]]) {
      const g = S.pic('', X, Y, S.E.at[2], { behind });
      S.go(g, [{ opacity: 0, transform: S.tf(-6, 4, r0, 0.2) }, { opacity: 0.35, transform: S.tf(-2, 2, r0 * 0.5, 0.55 * k), offset: 0.3 }, { opacity: behind ? 1 : 0.7, transform: S.tf(0, 0, 0, k), filter: 'brightness(1.5)', offset: 0.5 }, { opacity: behind ? 0.9 : 0.5, transform: S.tf(0, -1, 110, k * 1.06), filter: 'brightness(1)', offset: 0.68 }, { opacity: 0, transform: S.tf(44, -16, 330, k * 1.35) }], T - 0.72 + d, 1.44, 'linear');
    }
    S.go(S.art, [{ transform: 'none' }, { transform: 'translateX(-5px) rotate(-0.5deg)', offset: 0.24 }, { transform: 'translateY(-20px) rotate(0.5deg)', filter: 'brightness(1.3)', offset: 0.48 }, { transform: 'translateY(-23px) rotate(0.3deg)', offset: 0.66 }, { transform: 'none', filter: 'none' }], T - 0.62, 1.5, SOFT);
  },
  // A light under the ground. Roots find their way down, the stem comes up, and all at once it is in leaf. It does not stay longer than it is needed.
  grovekeeper(S) {
    const { T, X, Y } = S, seed = S.pic('halo', X, 90, 20, { behind: true, css: 'filter:sepia(1) saturate(6) hue-rotate(62deg) brightness(1.2);' });
    S.go(seed, [{ opacity: 0, transform: S.tf(0, 0, 0, 0.2, 0.08) }, { opacity: 1, transform: S.tf(0, 0, 0, 0.9, 0.3), offset: 0.3 }, { opacity: 0.6, transform: S.tf(0, 0, 0, 0.7, 0.24), offset: 0.5 }, { opacity: 1, transform: S.tf(0, 0, 0, 1.3, 0.44), offset: 0.7 }, { opacity: 0, transform: S.tf(0, 0, 0, 2.2, 0.7) }], 0.05, T + 0.5, SOFT);
    for (const [x, k, d, behind, flip] of [[X, 1.12, 0, true, 1], [X - 23, 0.6, 0.12, true, -1], [X + 22, 0.66, 0.18, true, 1], [X, 0.5, 0.3, false, -1]]) {
      const g = S.pic('', x, behind ? Y : Y + 27, S.E.at[2], { behind }), base = behind ? (1 - k) * 34 : 6, tf = (ky, up = 0) => `${C} translateY(${((base + up) * S.H) / 100}px) scale(${flip * k}, ${ky * k})`;
      S.go(g, [{ maskImage: 'linear-gradient(0deg, #000 46%, transparent 54%)', maskSize: '100% 220%', maskPosition: '50% -6%' }, { maskImage: 'linear-gradient(0deg, #000 46%, transparent 54%)', maskSize: '100% 220%', maskPosition: '50% 38%', offset: 0.55 }, { maskImage: 'linear-gradient(0deg, #000 46%, transparent 54%)', maskSize: '100% 220%', maskPosition: '50% 104%' }], T - 0.72 + d, 0.8, SOFT);
      S.go(g, [{ opacity: 1, transform: tf(0.94), filter: 'brightness(0.5) saturate(0.7)' }, { opacity: 1, transform: tf(1), filter: 'brightness(0.8)', offset: 0.31 }, { opacity: 1, transform: tf(1.04), filter: 'brightness(1.8)', offset: 0.36 }, { opacity: 1, transform: tf(1), filter: 'brightness(1.05)', offset: 0.62 }, { opacity: 0, transform: tf(0.86, 6), filter: 'brightness(0.4) saturate(0.6)' }], T - 0.72 + d, 0.72 + S.E.stay - d, 'linear');
    }
    for (let i = 0; i < 12; i++) { const a = i * 0.524, l = S.pic('leaf', X, Y - 6, 3.6 + (i % 3) * 1.6); S.go(l, [{ opacity: 0, transform: S.tf(0, 0, i * 40, 0.3) }, { opacity: 1, transform: S.tf(Math.cos(a) * 16, Math.sin(a) * 18, i * 40 + 90, 1), offset: 0.25 }, { opacity: 0, transform: S.tf(Math.cos(a) * 25, Math.sin(a) * 22 + 22, i * 40 + 320, 0.9) }], T, 1.25, 'ease-out'); }
    S.go(S.art, [{ filter: 'brightness(1)' }, { filter: 'brightness(1.45) saturate(1.2)', offset: 0.15 }, { filter: 'brightness(1)' }], T, 0.9, 'ease-out');
  },
  // There are three of her. They cross, they change places, and nobody can say which it was that opened the fan. It closes, and there is one.
  shadowdancer(S) {
    const { T, X, Y } = S, ghost = 'mix-blend-mode:screen;filter:grayscale(1) sepia(1) hue-rotate(222deg) saturate(3.6) brightness(1.15) contrast(1.15);'; // (the painting stands on the dark: laid on as light, only she is left of it)
    const night = S.veil('radial-gradient(ellipse at 69% 50%, rgba(22,8,44,0.25), rgba(14,5,30,0.82))', { behind: true }); S.go(night, [{ opacity: 0 }, { opacity: 1, offset: 0.4 }, { opacity: 0.8, offset: 0.7 }, { opacity: 0 }], 0, T + 1.0, 'linear');
    for (const [way, behind] of [[-1, true], [1, false]]) {
      const g = S.self({ behind, css: ghost });
      S.go(g, [{ opacity: 0, transform: 'none' }, { opacity: 0.9, transform: `translateX(${way * 19}%) scale(0.97)`, offset: 0.24 }, { opacity: 0.9, transform: `translateX(${way * 21}%) scale(0.97)`, offset: 0.38 }, { opacity: 0.75, transform: `translateX(${way * -17}%) scale(1.02)`, offset: 0.62 }, { opacity: 0.85, transform: `translateX(${way * -18}%) scale(1.02)`, offset: 0.78 }, { opacity: 0, transform: 'none' }], 0.06, T - 0.02, SOFT);
    }
    S.go(S.art, [{ filter: 'brightness(1)', transform: 'none' }, { filter: 'brightness(0.5) saturate(0.5)', transform: 'none', offset: 0.3 }, { filter: 'brightness(0.42) saturate(0.4)', transform: 'translateX(1.5%)', offset: 0.6 }, { filter: 'brightness(0.4) saturate(0.4)', transform: 'none', offset: 0.96 }, { filter: 'brightness(2.3)', transform: 'none' }], 0.04, T - 0.04, 'linear');
    // the fan, opened from its handle one blade at a time, then shut
    const fan = S.pic('', X, Y, S.E.at[2]), sweep = (a) => `conic-gradient(from 262deg at 92% 90%, #000 ${a}deg, transparent ${a + 4}deg)`;
    const open = [0, 10, 10, 26, 26, 44, 44, 58, 58, 78, 78, 108].map((a, i, A) => ({ maskImage: sweep(a), offset: i / (A.length - 1) * 0.2 }));
    S.go(fan, [...open, { maskImage: sweep(112), offset: 0.62 }, { maskImage: sweep(44), offset: 0.74 }, { maskImage: sweep(0), offset: 0.84 }, { maskImage: sweep(0) }], T, S.E.stay, 'linear');
    S.go(fan, [{ opacity: 0, transform: S.tf(3, 2, 6, 0.94), filter: 'brightness(2.6)' }, { opacity: 1, transform: S.tf(0, 0, 0, 1), filter: 'brightness(1.6)', offset: 0.2 }, { opacity: 1, transform: S.tf(-1, -1, -3, 1.03), filter: 'brightness(1.05)', offset: 0.6 }, { opacity: 0.9, transform: S.tf(3, 3, 8, 0.96), offset: 0.82 }, { opacity: 0, transform: S.tf(4, 4, 10, 0.9) }], T, S.E.stay, 'linear');
    const moon = S.pic('sigil', X, Y, 40, { behind: true }); S.go(moon, [{ opacity: 0, transform: S.tf(0, 0, -40, 0.7) }, { opacity: 0.75, transform: S.tf(0, 0, 0, 1), offset: 0.45 }, { opacity: 0, transform: S.tf(0, 0, 40, 1.25) }], T - 0.5, 1.5, SOFT);
    S.jolt(4, 1, 1.7);
  },
  // The match, the fuse, one eye shut. Then the only answer she has ever needed, and the smoke and the change from it.
  corsair(S) {
    const { T, X, Y } = S, bx = S.E.at[0], by = S.E.at[1], path = [[34, 32], [26, 38], [18, 28], [11, 33], [6, 20], [2, 8], [0, 0]];
    const fuse = S.pic('spark', bx, by, 9); S.go(fuse, path.map(([dx, dy], i) => ({ opacity: i ? 1 : 0, transform: S.tf(dx, dy, i * 130, i % 2 ? 1.25 : 0.8) })), 0.08, T - 0.12, 'linear', { fill: 'none' });
    path.slice(0, -1).forEach(([dx, dy], i) => { const s = S.pic('smoke', bx + dx, by + dy, 5, { dark: true, css: 'filter:brightness(0.75);' }); S.go(s, [{ opacity: 0, transform: S.tf(0, 0, i * 50, 0.4) }, { opacity: 0.6, transform: S.tf(0, -3, i * 50 + 20, 1), offset: 0.3 }, { opacity: 0, transform: S.tf(1, -13, i * 50 + 50, 1.9) }], 0.1 + (i / path.length) * (T - 0.12), 0.8, 'ease-out'); });
    S.go(S.art, [{ transform: 'none', filter: 'brightness(1)' }, { transform: 'translate(5px, 2px) scale(1.01)', filter: 'brightness(0.72)' }], 0.06, T - 0.08, SOFT);
    const flash = S.veil('radial-gradient(circle at 62% 47%, #fff6dc 0%, rgba(255,190,90,0.75) 22%, transparent 60%)', { blend: 'screen' }); S.go(flash, [{ opacity: 0 }, { opacity: 1, offset: 0.02 }, { opacity: 0 }], T, 0.34, 'linear');
    for (const [at, k, r] of [[0, 1.3, 0], [0.07, 0.8, 70]]) { const g = S.pic('', bx, by, S.E.at[2]); S.go(g, [{ opacity: 0, transform: S.tf(0, 0, r, 0.1), filter: 'brightness(3)' }, { opacity: 1, transform: S.tf(0, 0, r + 3, k), filter: 'brightness(1.5)', offset: 0.09 }, { opacity: 0.8, transform: S.tf(0, 1, r + 5, k * 1.1), filter: 'brightness(1)', offset: 0.36 }, { opacity: 0, transform: S.tf(0, 5, r + 8, k * 1.16) }], T + at, 0.95, 'linear'); }
    for (let i = 0; i < 6; i++) { const a = i * 1.05 + 0.4, s = S.pic('smoke', bx, by, 17 + (i % 3) * 5, { dark: true, css: 'filter:brightness(0.8) saturate(0.7);' }); S.go(s, [{ opacity: 0, transform: S.tf(0, 0, i * 60, 0.3) }, { opacity: 0.7, transform: S.tf(Math.cos(a) * 10, Math.sin(a) * 9, i * 60 + 20, 1), offset: 0.3 }, { opacity: 0, transform: S.tf(Math.cos(a) * 15, Math.sin(a) * 9 - 17, i * 60 + 70, 1.7) }], T + 0.04, 1.15, 'ease-out'); }
    S.go(S.art, [{ transform: 'translate(5px, 2px) scale(1.01)', filter: 'brightness(0.72)' }, { transform: `translate(${S.E.push * 1.5}px, -5px) rotate(1.4deg) scale(1.01)`, filter: 'brightness(2)', offset: 0.07 }, { transform: `translate(${S.E.push * 0.7}px, 0) rotate(0.5deg)`, filter: 'brightness(1.15)', offset: 0.3 }, { transform: 'translate(-3px, 0)', filter: 'brightness(1)', offset: 0.62 }, { transform: 'none', filter: 'brightness(1)' }], T, 0.85, 'linear');
  },
  // Every spark in the room goes to one place and lies there, small, and breathes. Then it stands up, and it has wings, and it leaves by the top of the page.
  pyromancer(S) {
    const { T, X, Y } = S, ey = 80;
    for (let i = 0; i < 12; i++) { const a = i * 0.524 + 0.2, f = S.pic(i % 4 ? 'flame' : 'feather', X, ey, 4 + (i % 3) * 1.6); S.go(f, [{ opacity: 0, transform: S.tf(Math.cos(a) * 34, Math.sin(a) * 40, i * 30, 1.2) }, { opacity: 0.95, transform: S.tf(Math.cos(a + 0.6) * 18, Math.sin(a + 0.6) * 20, i * 30, 1), offset: 0.55 }, { opacity: 0.2, transform: S.tf(0, 0, i * 30, 0.3) }], (i % 4) * 0.05, T - 0.34, IN, { fill: 'none' }); }
    const egg = S.pic('crack', X, ey, 21, { css: 'mask-image:radial-gradient(ellipse 34% 44%, #000 55%, transparent 100%);' });
    S.go(egg, [{ opacity: 0, transform: S.tf(0, 0, 0, 0.1) }, { opacity: 0.8, transform: S.tf(0, 0, 0, 0.7), offset: 0.45 }, { opacity: 0.6, transform: S.tf(0, 0, 0, 0.55), offset: 0.62 }, { opacity: 1, transform: S.tf(0, 0, 0, 1), offset: 0.86 }, { opacity: 0, transform: S.tf(0, -4, 0, 2.6) }], T - 0.8, 0.98, SOFT);
    S.go(S.art, [{ filter: 'brightness(1)' }, { filter: 'brightness(0.45) sepia(0.4)' }], 0.05, T - 0.12, SOFT);
    for (const [k, d, behind, o] of [[1.05, 0, true, 1], [1.02, 0.03, false, 0.5]]) {
      const g = S.pic('', X, Y, S.E.at[2], { behind });
      S.go(g, [{ opacity: 0, transform: S.tf(0, 38, 0, 0.12 * k, 0.2 * k), filter: 'brightness(2.4)' }, { opacity: o, transform: S.tf(0, 20, 0, 0.36 * k, 0.85 * k), filter: 'brightness(2)', offset: 0.13 }, { opacity: o, transform: S.tf(0, 0, 0, 1.1 * k, 1.04 * k), filter: 'brightness(1.5)', offset: 0.26 }, { opacity: o, transform: S.tf(0, -2, 0, 1 * k, 1.06 * k), filter: 'brightness(1.05)', offset: 0.4 }, { opacity: o, transform: S.tf(0, -5, 0, 1.12 * k, 0.97 * k), offset: 0.56 }, { opacity: o * 0.8, transform: S.tf(1, -34, 0, 0.8 * k, 1.12 * k), offset: 0.78 }, { opacity: 0, transform: S.tf(3, -98, 0, 0.62 * k, 1.2 * k) }], T - 0.16 + d, S.E.stay + 0.12, 'linear');
    }
    for (let i = 0; i < 9; i++) { const f = S.pic('feather', X - 25 + i * 6.3, 16, 3 + (i % 3) * 1.4); S.go(f, [{ opacity: 0, transform: S.tf(0, 0, i * 45, 0.8) }, { opacity: 1, transform: S.tf(i % 2 ? 3 : -3, 18, i * 45 + 70, 1), offset: 0.3 }, { opacity: 0, transform: S.tf(i % 2 ? -3 : 3, 66, i * 45 + 200, 0.7) }], T + 0.24 + (i % 3) * 0.06, 0.9, 'ease-in'); }
    S.go(S.art, [{ filter: 'brightness(0.45) sepia(0.4)' }, { filter: 'brightness(1.9) sepia(0.2)', offset: 0.14 }, { filter: 'brightness(1)' }], T - 0.02, 0.95, 'ease-out');
  },
  // It gets into the corners first. Then the hands, then the breath: everything stops. One crack, and all of it goes at once.
  frostbinder(S) {
    const { T, X, Y } = S, cold = S.veil('radial-gradient(ellipse 45% 62% at 69% 46%, transparent 30%, rgba(120,175,230,0.16) 80%, rgba(190,222,255,0.34) 100%)', { blend: 'screen' });
    S.go(cold, [{ opacity: 0 }, { opacity: 1 }], 0.04, T - 0.06, SOFT); S.go(cold, [{ opacity: 1 }, { opacity: 0 }], T, 0.35, OUT, { fill: 'forwards' });
    for (const [x, y, w, r, d] of [[42, 98, 40, 0, 0], [98, 96, 44, 30, 0.05], [97, 6, 38, 60, 0.12], [46, 2, 32, 20, 0.16], [X, 104, 48, 45, 0.2], [X - 13, 62, 17, 10, 0.42], [X + 14, 40, 15, 50, 0.5]]) {
      const f = S.pic('frost', x, y, w);
      S.go(f, [{ opacity: 0, transform: S.tf(0, 0, r, 0.15) }, { opacity: 0.95, transform: S.tf(0, 0, r + 8, 1), offset: 0.75 }, { opacity: 1, transform: S.tf(0, 0, r + 9, 1.03) }], d, Math.max(0.2, T - d - 0.03), 'cubic-bezier(0.2, 0.7, 0.3, 1)');
      S.go(f, [{ opacity: 1, transform: S.tf(0, 0, r + 9, 1.03), filter: 'brightness(2.2)' }, { opacity: 0, transform: S.tf((x - X) * 0.35, (y - Y) * 0.4 + 6, r + 40, 1.3), filter: 'brightness(1)' }], T, 0.5, OUT, { fill: 'forwards' });
    }
    S.go(S.art, [{ filter: 'brightness(1)' }, { filter: 'brightness(0.86) saturate(0.45) hue-rotate(-12deg)', offset: 0.55 }, { filter: 'brightness(1.15) saturate(0.12) contrast(0.88)' }], 0.05, T - 0.06, 'linear');
    for (const [at, k, r, o] of [[0, 1.15, 0, 1], [0.06, 1.7, 40, 0.5]]) { const g = S.pic('', X, Y, S.E.at[2]); S.go(g, [{ opacity: 0, transform: S.tf(0, 0, r - 8, 0.25), filter: 'brightness(3)' }, { opacity: o, transform: S.tf(0, 0, r, k * 0.92), filter: 'brightness(1.4)', offset: 0.08 }, { opacity: o * 0.9, transform: S.tf(0, 0, r + 1, k), filter: 'brightness(0.95)', offset: 0.3 }, { opacity: o * 0.7, transform: S.tf(0, 2, r + 1, k * 1.02), filter: 'brightness(0.85)', offset: 0.6 }, { opacity: 0, transform: S.tf(0, 7, r + 3, k * 1.05), filter: 'brightness(0.9)' }], T + at, 1.05, 'linear'); }
    S.shake(8, T, 4); S.jolt(6, 2, 1.7);
  },
  // Circles, one inside the other, turning against each other until the marks line up. It answers. Then it has to be let go of, all the way down to a point.
  leymage(S) {
    const { T, X, Y } = S, vio = 'filter:sepia(1) saturate(6) hue-rotate(215deg) brightness(0.95);';
    for (const [n, w, r, behind, d] of [['rune_a', 54, 150, true, 0], ['rune_b', 34, -210, true, 0.1], ['rune_a', 17, 320, false, 0.2]]) {
      const c = S.pic(n, X, Y, w, { behind, css: vio });
      S.go(c, [{ opacity: 0, transform: S.tf(0, 0, -r, 1.5) }, { opacity: 0.85, transform: S.tf(0, 0, -r * 0.4, 1), offset: 0.4 }, { opacity: 1, transform: S.tf(0, 0, 0, 1), offset: 0.52 }, { opacity: 1, transform: S.tf(0, 0, 4, 1.08), offset: 0.6 }, { opacity: 0.6, transform: S.tf(0, 0, 60, 0.7), offset: 0.84 }, { opacity: 0, transform: S.tf(0, 0, 160, 0.02) }], d, T + 1.0 - d, SOFT);
    }
    // the lightning answers three times, somewhere else each time
    for (const [at, r, k, o, dur] of [[-0.46, 70, 0.55, 0.7, 0.1], [-0.26, -50, 0.75, 0.8, 0.11], [0, 0, 1.18, 1, 0.8], [0.13, 130, 1.0, 0.8, 0.2], [0.3, 215, 0.8, 0.6, 0.16]]) {
      const g = S.pic('', X, Y, S.E.at[2]);
      S.go(g, [{ opacity: 0, transform: S.tf(0, 0, r, k * 0.94), filter: 'brightness(3)' }, { opacity: o, transform: S.tf(0, 0, r, k), filter: 'brightness(2.2)', offset: 0.06 }, { opacity: o * 0.35, offset: 0.16 }, { opacity: o, filter: 'brightness(1.3)', offset: 0.24 }, { opacity: o * 0.9, transform: S.tf(0, 0, r, k * 1.03), filter: 'brightness(1)', offset: 0.55 }, { opacity: 0, transform: S.tf(0, 0, r + 14, k * (dur > 0.5 ? 0.12 : 1.04)), filter: 'brightness(2)' }], T + at, dur, 'linear');
    }
    const last = S.pic('spark', X, Y, 12, { css: vio }); S.go(last, [{ opacity: 0, transform: S.tf(0, 0, 0, 0.1) }, { opacity: 1, transform: S.tf(0, 0, 45, 1.6), offset: 0.3 }, { opacity: 0, transform: S.tf(0, 0, 90, 0.05) }], T + 0.82, 0.32, 'linear', { fill: 'none' });
    for (const at of [-0.46, -0.26]) S.go(S.art, [{ filter: 'brightness(0.75)' }, { filter: 'brightness(1.5) hue-rotate(12deg)', offset: 0.2 }, { filter: 'brightness(0.75)' }], T + at, 0.16, 'linear', { fill: 'none' });
    S.jolt(5, 2, 1.9);
  },
  // She hums. A long way out, something hums back. The water stands up behind it, comes in over everything, and goes home.
  whalesinger(S) {
    const { T, X, Y } = S;
    for (let i = 0; i < 4; i++) { const h = S.pic('halo', X, Y - 4, 22, { behind: i % 2 === 0, css: 'filter:sepia(1) saturate(4) hue-rotate(150deg);' }); S.go(h, [{ opacity: 0, transform: S.tf(0, 0, 0, 0.2) }, { opacity: 0.6, offset: 0.25 }, { opacity: 0, transform: S.tf(0, 0, 0, 2.6) }], i * 0.17, 0.85, 'ease-out'); }
    for (const [k, d, behind, o, dx] of [[1.35, -0.1, true, 0.9, 0], [1.05, 0, false, 1, 0]]) {
      const g = S.pic('', X + dx, Y, S.E.at[2], { behind });
      S.go(g, [{ opacity: 0, transform: S.tf(-52, 40, -26, k * 0.7), filter: 'brightness(0.7)' }, { opacity: o, transform: S.tf(-24, 20, -14, k * 0.88), filter: 'brightness(0.9)', offset: 0.24 }, { opacity: o, transform: S.tf(0, 0, 0, k), filter: 'brightness(1.5)', offset: 0.44 }, { opacity: o, transform: S.tf(4, 2, 5, k * 1.04), filter: 'brightness(1.05)', offset: 0.58 }, { opacity: o * 0.85, transform: S.tf(-8, 18, -4, k), offset: 0.78 }, { opacity: 0, transform: S.tf(-34, 52, -14, k * 0.85), filter: 'brightness(0.7)' }], T - 0.68 + d, 0.68 + S.E.stay - d, SOFT);
    }
    S.go(S.art, [{ transform: 'none', filter: 'none' }, { transform: 'translateY(5px)', filter: 'brightness(0.85) hue-rotate(-8deg)', offset: 0.3 }, { transform: 'translateY(-9px)', filter: 'brightness(1.35)', offset: 0.52 }, { transform: 'translateY(3px)', filter: 'none', offset: 0.78 }, { transform: 'none', filter: 'none' }], T - 0.7, 1.9, SOFT);
  },
  // In, and through, and in again. She takes her time over it. Then she pulls.
  soulstitcher(S) {
    const { T, X, Y } = S, w = S.E.at[2], n = 5;
    for (let i = 0; i < n; i++) {
      const at = T - 0.86 + i * 0.15, way = i * 72 + 20, g = S.pic('', X, Y, w);
      S.go(g, [{ maskImage: `linear-gradient(${way}deg, transparent 40%, #000 46%, #000 54%, transparent 60%)`, maskSize: '260% 260%', maskPosition: from(way)[0] }, { maskImage: `linear-gradient(${way}deg, transparent 40%, #000 46%, #000 54%, transparent 60%)`, maskSize: '260% 260%', maskPosition: from(way)[1] }], at, 0.2, 'linear');
      S.go(g, [{ opacity: 1, transform: S.tf(0, 0, i * 13, 1.12) }, { opacity: 1, transform: S.tf(0, 0, i * 13, 1.12) }], at, 0.2, 'linear', { fill: 'none' }); S.go(g, [{ opacity: 0 }, { opacity: 0 }], 0, 0.01);
      const r = (way * Math.PI) / 180, needle = S.pic('spark', X, Y, 6, { css: 'filter:sepia(1) saturate(8) hue-rotate(-50deg);' }), dx = Math.sin(r) * 27, dy = -Math.cos(r) * 42;
      S.go(needle, [{ opacity: 1, transform: S.tf(-dx, -dy, way, 0.35, 1.5) }, { opacity: 1, transform: S.tf(dx, dy, way, 0.35, 1.9) }], at, 0.17, 'linear', { fill: 'none' }); S.go(needle, [{ opacity: 0 }, { opacity: 0 }], 0, 0.01);
      S.go(S.art, [{ transform: 'none' }, { transform: `translate(${dx * 0.22}px, ${dy * 0.14}px)`, offset: 0.35 }, { transform: 'none' }], at + 0.08, 0.14, 'linear', { fill: 'none' });
    }
    const slack = S.pic('', X, Y, w); // the whole web, slack; then drawn tight into one knot
    S.go(slack, [{ opacity: 0, transform: S.tf(0, 0, -12, 1.3), filter: 'brightness(0.6)' }, { opacity: 0.6, transform: S.tf(0, 0, -4, 1.22), filter: 'brightness(0.8)', offset: 0.42 }, { opacity: 1, transform: S.tf(0, 0, 0, 1.2), filter: 'brightness(1.4)', offset: 0.46 }, { opacity: 1, transform: S.tf(0, 0, 14, 0.62), filter: 'brightness(2.2)', offset: 0.54 }, { opacity: 1, transform: S.tf(0, 0, 18, 0.78), filter: 'brightness(1.3)', offset: 0.64 }, { opacity: 0, transform: S.tf(0, 0, 40, 0.03), filter: 'brightness(2.6)' }], T - 0.82, 0.82 + S.E.stay, 'linear');
    const knot = S.pic('starring', X, Y, 22, { css: 'filter:sepia(1) saturate(9) hue-rotate(-50deg);' }); S.go(knot, [{ opacity: 0, transform: S.tf(0, 0, 0, 2) }, { opacity: 0.9, transform: S.tf(0, 0, 45, 0.5), offset: 0.3 }, { opacity: 0, transform: S.tf(0, 0, 90, 0.1) }], T + 0.05, 0.6, 'linear');
    S.go(S.art, [{ transform: 'none', filter: 'brightness(1)' }, { transform: 'scale(0.965)', filter: 'brightness(1.7) saturate(1.3)', offset: 0.14 }, { transform: 'scale(1.012)', filter: 'brightness(1.2)', offset: 0.4 }, { transform: 'none', filter: 'brightness(1)' }], T + 0.02, 0.6);
  },
  // Before morning. One feather. Then the edge of the world goes gold and she is already in the air.
  dawnwing(S) {
    const { T, X, Y } = S, night = S.veil('linear-gradient(0deg, rgba(34,20,48,0.55), rgba(7,10,28,0.88))');
    S.go(night, [{ opacity: 0 }, { opacity: 1, offset: 0.3 }, { opacity: 0.9, offset: 0.68 }, { opacity: 0 }], 0, T + 0.22, 'linear');
    const edge = S.pic('halo', X, 99, 60, { behind: true, css: 'filter:sepia(1) saturate(5) hue-rotate(-10deg) brightness(1.2);' }); S.go(edge, [{ opacity: 0, transform: S.tf(0, 4, 0, 0.6, 0.02) }, { opacity: 1, transform: S.tf(0, 1, 0, 1.1, 0.07), offset: 0.45 }, { opacity: 0, transform: S.tf(0, -6, 0, 1.7, 0.9) }], T - 0.55, 1.1, IN);
    const one = S.pic('feather', X, Y, 9, { css: 'filter:grayscale(1) brightness(1.5);' }); S.go(one, [{ opacity: 0, transform: S.tf(3, -46, -60, 1) }, { opacity: 1, transform: S.tf(-5, -22, 10, 1), offset: 0.35 }, { opacity: 1, transform: S.tf(4, 6, -70, 1), offset: 0.7 }, { opacity: 0, transform: S.tf(0, 40, -20, 0.8) }], 0.06, T - 0.04, SOFT);
    for (const [k, d, behind, o] of [[1.3, 0, true, 1], [1, 0.05, false, 0.75]]) {
      const g = S.pic('', X, Y, S.E.at[2], { behind });
      S.go(g, [{ opacity: 0, transform: S.tf(0, 36, 0, 0.5 * k, 0.05), filter: 'brightness(1.8)' }, { opacity: o, transform: S.tf(0, 5, 0, 0.95 * k, 0.95 * k), filter: 'brightness(1.4)', offset: 0.13 }, { opacity: o, transform: S.tf(0, 0, 0, k), filter: 'brightness(1.1)', offset: 0.38 }, { opacity: o * 0.7, transform: S.tf(0, -7, 0, 1.05 * k), offset: 0.7 }, { opacity: 0, transform: S.tf(0, -22, 0, 1.12 * k) }], T - 0.05 + d, S.E.stay, 'linear');
    }
    S.go(S.art, [{ transform: 'translateY(14px)', filter: 'brightness(0.5)' }, { transform: 'translateY(16px)', filter: 'brightness(0.4)', offset: 0.55 }, { transform: 'translateY(-24px)', filter: 'brightness(1.8)', offset: 0.66 }, { transform: 'translateY(-26px)', filter: 'brightness(1.25)', offset: 0.78 }, { transform: 'none', filter: 'brightness(1)' }], 0.1, T * 1.65, SOFT);
  },
};
export const ENTRY_SCENES = Object.keys(SCENES);

/** Play it in `root` (the creation page). Whatever was playing is taken off. Returns a stop; stop.at: when the blow lands, in seconds. */
export function playEntry(root, spec) {
  const E = ENTRY[spec], box = root.querySelector('.cm-fx'), art = root.querySelector('.cm-art:not(.out)');
  if (root.cmEntryStop) root.cmEntryStop();
  if (!E || !box || typeof box.animate !== 'function') return () => {};
  let back = root.querySelector('.cm-fx-back'); if (!back) { back = document.createElement('div'); back.className = 'cm-fx cm-fx-back'; back.setAttribute('aria-hidden', 'true'); }
  if (art && back.nextElementSibling !== art) art.before(back);
  box.textContent = ''; back.textContent = '';
  const S = stageOf(root, spec, E, box, back, art);
  const moved = []; const go = S.go; S.go = (...a) => { const m = go(...a); if (m) moved.push(m); return m; };
  try { SCENES[spec](S); } catch (e) { console.error('entry', spec, e); }
  let t = 0;
  const stop = () => { clearTimeout(t); for (const m of moved) { try { m.cancel(); } catch { /* gone */ } } moved.length = 0; box.textContent = ''; back.textContent = ''; if (root.cmEntryStop === stop) root.cmEntryStop = null; };
  t = setTimeout(stop, (S.end + 0.25) * 1000);
  root.cmEntryStop = stop; stop.at = S.T; return stop;
}
const from = (deg) => { const r = deg * Math.PI / 180, dx = Math.sin(r), dy = -Math.cos(r), p = (v, k) => `${Math.round(50 + 50 * v * k)}%`; return [`${p(dx, 1)} ${p(dy, 1)}`, `${p(dx, -1)} ${p(dy, -1)}`]; };
