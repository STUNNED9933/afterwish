// (2.110.2) What a hero's save still holds of the two dungeons that came before the Sleeping Blade's floors (2.107.0): the Echo Rift's runs and the Spirit Realm's halls. Neither can be entered any more. Their records are
// kept as they were, read and written back: nothing a player has is ever dropped from a save (AGENTS.md rule 2). The rest of them is in the history (2.110.1).
/** The Echo Rift. A hero's record, cleaned: { v, runs, best: { tier: { g, m (marks), t (seconds) } }, cards: { left, turned } or null }. */
export function cleanRun(raw) {
  const out = { v: 1, runs: 0, best: {}, cards: null };
  if (!raw || typeof raw !== 'object') return out;
  const n = (v, lo, hi) => Math.max(lo, Math.min(hi, Math.floor(Number(v) || 0)));
  out.runs = n(raw.runs, 0, 1e9);
  if (raw.best && typeof raw.best === 'object') for (const [k, b] of Object.entries(raw.best).slice(0, 400)) { const t = Number(k); if (Number.isInteger(t) && t > 0 && b && 'SABC'.includes(b.g) && b.g) out.best[t] = { g: b.g, m: n(b.m, 0, 100), t: n(b.t, 1, 36000) }; }
  const C = raw.cards;
  if (C && typeof C === 'object' && Array.isArray(C.all) && C.all.length === 6 && C.left > 0) out.cards = { tier: n(C.tier, 1, 999), left: n(C.left, 0, 6), all: C.all.map((c) => ({ k: String((c && c.k) || 'gold'), n: n(c && c.n, 1, 1e9), up: !!(c && c.up), ...(c && c.item && typeof c.item === 'object' ? { item: c.item } : {}) })) };
  return out;
}
/** The Spirit Realm. A hero's record, cleaned (old saves have none: every field has its default). */
export function cleanSpirit(raw) {
  const out = { v: 2, top: 0, open: 1, day: 0, runs: 0, clears: 0, best: {} };
  if (!raw || typeof raw !== 'object') return out;
  // (2.56.0) depths have levels of their own now: what was opened and timed at the hero's own level says nothing of them. It is kept as it was (`was`), and the count begins again
  if (raw.v !== 2) { if (raw.top > 0 || raw.was) out.was = raw.was || { top: raw.top, open: raw.open, best: raw.best }; out.day = Math.max(0, Math.floor(Number(raw.day) || 0)); out.runs = Math.max(0, Math.floor(Number(raw.runs) || 0)); out.clears = Math.max(0, Math.floor(Number(raw.clears) || 0)); return out; }
  if (raw.was && typeof raw.was === 'object') out.was = raw.was;
  const n = (v, lo, hi) => Math.max(lo, Math.min(hi, Math.floor(Number(v) || 0)));
  out.top = n(raw.top, 0, 20); out.open = Math.max(1, n(raw.open, 1, 20));
  out.day = n(raw.day, 0, 1e7); out.runs = n(raw.runs, 0, 1e6); out.clears = n(raw.clears, 0, 1e9);
  if (raw.best && typeof raw.best === 'object') for (const [k, v] of Object.entries(raw.best)) { const t = Number(k), s = Math.round(Number(v) * 10) / 10; if (Number.isInteger(t) && t >= 1 && t <= 20 && s > 0 && s <= 300) out.best[t] = s; }
  return out;
}
