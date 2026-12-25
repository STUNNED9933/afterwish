// (2.57.0) Starlight and the Starlit maps. Ko Ko, 25 December 2026: "optional star force like maps from level 100", with clear steps of less damage below what a map asks,
// and thicker packs and more EXP at or above it.
//
// Starlight is every upgrade on what you wear, added up (five pieces, so 0 to 100): it is made at the anvil and nowhere else. In each of the Far Lands one place lies where the
// star's light still falls. It asks for so much Starlight. With it, more enemies stand closer together there and each pays half again; short of it, blows land at a part of
// their weight, in plain steps. Never on the way to anything: no quest but its own leads there, and no region's log waits on it. Pure functions; the maps are in farlands.js.
const SLOTS = ['weapon', 'helm', 'chest', 'boots', 'ring'], MAX_PLUS = 20; // (items.js's own, held to them by test/starlit.test.mjs: farlands.js reads this file before items.js is made)

export const STARLIT = {
  exp: 1.5, // what each enemy pays there, with the Starlight asked
  spawns: 26, // (18 on the other lands)
  // have / ask -> what your blows do and what theirs do; the first line that fits. Shown as it is on the map's card
  steps: [
    { at: 1, dealt: 1, taken: 1 },
    { at: 0.9, dealt: 0.8, taken: 1.1 },
    { at: 0.75, dealt: 0.6, taken: 1.25 },
    { at: 0.5, dealt: 0.35, taken: 1.5 },
    { at: 0, dealt: 0.15, taken: 2 },
  ],
  over: { by: 10, dealt: 1.1 }, // ten more than asked: a tenth more damage
  max: SLOTS.length * MAX_PLUS,
};

/** Every upgrade on what the hero wears. */
export function starlightOf(p) {
  let n = 0;
  const eq = (p && p.equipped) || {};
  for (const s of SLOTS) if (eq[s]) n += Math.max(0, Math.min(MAX_PLUS, eq[s].plus || 0));
  return n;
}

/** What Starlight `have` does against `ask`: { dealt, taken, exp, met, next } (next: the Starlight the next step up needs, or 0). */
export function starlitScale(have, ask) {
  if (!(ask > 0)) return { dealt: 1, taken: 1, exp: 1, met: true, next: 0 };
  if (have >= ask) { const over = have >= ask + STARLIT.over.by; return { dealt: over ? STARLIT.over.dealt : 1, taken: 1, exp: STARLIT.exp, met: true, next: over ? 0 : ask + STARLIT.over.by }; }
  const f = have / ask, i = STARLIT.steps.findIndex((s) => f >= s.at), S = STARLIT.steps[i];
  return { dealt: S.dealt, taken: S.taken, exp: 1, met: false, next: Math.ceil(ask * STARLIT.steps[i - 1].at) };
}

/** Every step for a map's ask, for its card: [{ from, dealt, taken, exp }], the best first. */
export const starlitSteps = (ask) => [{ from: ask + STARLIT.over.by, dealt: STARLIT.over.dealt, taken: 1, exp: STARLIT.exp },
  ...STARLIT.steps.map((s, i) => ({ from: Math.ceil(ask * s.at), dealt: s.dealt, taken: s.taken, exp: i ? 1 : STARLIT.exp }))];
