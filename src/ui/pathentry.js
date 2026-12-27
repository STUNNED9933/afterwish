// (2.74.0) How each path comes onto the creation page: a painting of its own blow, laid over the hero as light. Ko Ko, 27 Dec 2026: "the drawn effects for all are really bad" (of the leaves, rings and
// darts drawn on a canvas since 2.68.0: they are gone, and so are the drawn stars and petals in the air).
// Each picture (art/fx/<path>.webp, painted on Ko Ko's own PC: ASSETS.md) is light on nothing. It is uncovered along the way the blow travels in a tenth of a second or so, at the moment the path's sound
// lands (tools/sound/pathpicks.py), burns, and goes. { hit: when, in seconds from the click; way: the angle it is uncovered along, or 'out' from the middle; over: how long that takes; stay: until it is gone;
// at: [x, y, width] on the page, in hundredths of its width and height; push: how the hero is moved by it }.
export const ENTRY = {
  berserker: { hit: 0.40, way: 135, over: 0.16, stay: 1.0, at: [70, 46, 66], push: 10 },
  bulwark: { hit: 0.21, way: 'out', over: 0.22, stay: 1.05, at: [69, 52, 72], push: 7 },
  samurai: { hit: 0.29, way: 100, over: 0.09, stay: 1.1, at: [69, 46, 74], push: 5 },
  sharpshooter: { hit: 0.24, way: 60, over: 0.2, stay: 0.95, at: [70, 45, 70], push: 6 },
  windrunner: { hit: 0.42, way: 80, over: 0.26, stay: 1.0, at: [69, 47, 70], push: 4 },
  grovekeeper: { hit: 0.46, way: 0, over: 0.34, stay: 1.15, at: [69, 48, 68], push: 4 },
  assassin: { hit: 0.37, way: 115, over: 0.13, stay: 0.85, at: [69, 45, 72], push: 9 },
  shadowdancer: { hit: 0.22, way: 'out', over: 0.24, stay: 1.0, at: [69, 46, 74], push: 8 },
  corsair: { hit: 0.37, way: 'out', over: 0.08, stay: 1.0, at: [66, 47, 66], push: 9 },
  pyromancer: { hit: 0.38, way: 0, over: 0.24, stay: 1.1, at: [69, 46, 72], push: 6 },
  frostbinder: { hit: 0.35, way: 'out', over: 0.12, stay: 1.1, at: [69, 48, 70], push: 7 },
  leymage: { hit: 0.47, way: 'out', over: 0.18, stay: 1.05, at: [69, 45, 68], push: 6 },
  whalesinger: { hit: 0.55, way: 70, over: 0.3, stay: 1.2, at: [69, 52, 74], push: 5 },
  soulstitcher: { hit: 0.44, way: 'out', over: 0.1, stay: 1.0, at: [69, 46, 74], push: 7 },
  dawnwing: { hit: 0.43, way: 'out', over: 0.16, stay: 1.1, at: [69, 44, 74], push: 7 },
};
export const fxOf = (spec) => `art/fx/${spec}.webp`;
const seen = new Map();
/** Fetched ahead (not unpacked: that happens as it is shown). */
export function warmEntry(spec) { if (!ENTRY[spec] || seen.has(spec)) return seen.get(spec); const im = new Image(); im.decoding = 'async'; im.src = fxOf(spec); seen.set(spec, im); return im; }
/** Play it in `root` (the creation page). Whatever was playing is taken off. Returns a stop. */
export function playEntry(root, spec) {
  const E = ENTRY[spec], box = root.querySelector('.cm-fx'), art = root.querySelector('.cm-art:not(.out)'); if (!E || !box || typeof box.animate !== 'function') return () => {};
  for (const a of box.getAnimations({ subtree: true })) a.cancel(); box.textContent = '';
  const [x, y, w] = E.at, wait = E.hit * 1000, over = E.over * 1000, stay = E.stay * 1000, all = over + stay, mk = (cls) => { const im = new Image(); im.alt = ''; im.className = cls; im.src = fxOf(spec); im.style.cssText = `left:${x}%;top:${y}%;width:${w}%`; box.append(im); return im; };
  const glow = mk('cm-fx-glow'), core = mk('cm-fx-core'), T = 'translate(-50%, -50%)';
  const mask = E.way === 'out' ? [{ maskImage: 'radial-gradient(circle, #000 60%, transparent 72%)', maskSize: '20% 20%' }, { maskImage: 'radial-gradient(circle, #000 60%, transparent 72%)', maskSize: '320% 320%' }]
    : [{ maskImage: `linear-gradient(${E.way}deg, #000 44%, transparent 56%)`, maskSize: '260% 260%', maskPosition: from(E.way)[0] }, { maskImage: `linear-gradient(${E.way}deg, #000 44%, transparent 56%)`, maskSize: '260% 260%', maskPosition: from(E.way)[1] }];
  const how = { delay: wait, fill: 'both' };
  core.animate(mask, { ...how, duration: over, easing: 'cubic-bezier(0.2, 0.6, 0.3, 1)' });
  core.animate([{ opacity: 0, transform: `${T} scale(1.12)`, filter: 'brightness(2.6)' }, { opacity: 1, offset: 0.02 }, { opacity: 1, transform: `${T} scale(1)`, filter: 'brightness(1.25)', offset: over / all }, { opacity: 0.95, filter: 'brightness(1)', offset: Math.min(0.9, over / all + 0.18) }, { opacity: 0, transform: `${T} scale(1.05)`, filter: 'brightness(0.8) blur(3px)' }], { ...how, duration: all, easing: 'ease-out' });
  glow.animate([{ opacity: 0, transform: `${T} scale(0.9)` }, { opacity: 0.85, offset: over / all * 0.8 }, { opacity: 0, transform: `${T} scale(1.3)` }], { ...how, duration: all * 0.8, easing: 'ease-out' });
  // the hero takes it: a jolt, and the light of it on them
  if (art) art.animate([{ transform: 'none', filter: 'brightness(1)' }, { transform: `translate(${-E.push}px, ${E.push * 0.5}px) scale(1.018)`, filter: 'brightness(1.55)', offset: 0.12 }, { transform: `translate(${E.push * 0.5}px, 0) scale(1.01)`, filter: 'brightness(1.2)', offset: 0.32 }, { transform: 'none', filter: 'brightness(1)' }], { delay: wait + over * 0.4, duration: 520, easing: 'ease-out' });
  const t = setTimeout(() => { box.textContent = ''; }, wait + all + 60);
  const stop = () => { clearTimeout(t); box.textContent = ''; }; stop.at = E.hit; return stop;
}
const from = (deg) => { const r = deg * Math.PI / 180, dx = Math.sin(r), dy = -Math.cos(r), p = (v, k) => `${Math.round(50 + 50 * v * k)}%`; return [`${p(dx, 1)} ${p(dy, 1)}`, `${p(dx, -1)} ${p(dy, -1)}`]; };
