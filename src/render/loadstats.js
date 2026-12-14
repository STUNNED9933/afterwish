// (1.106) Every model and picture the scenery waits on, counted in one place, so the loading screen holds until they are
// all in. Ko Ko, 14 December 2026: "players logging in (in high graphics) could see the drawn versions of everything
// before the actual buildings and fields model are loaded". Only the people's models (rigged.js) were counted; the
// buildings, props, nature kit and weapons were not, so the screen lifted while they were still on their way and their
// drawn stand-ins showed.
export const loadStats = { started: 0, done: 0, pending: new Set() };
/** Count a load: the loading screen waits for it. Returns the same promise. `what` names it (the checks list them). */
export function trackLoad(p, what = '?') {
  loadStats.started++;
  const tag = `${what}#${loadStats.started}`;
  loadStats.pending.add(tag);
  return Promise.resolve(p).finally(() => { loadStats.done++; loadStats.pending.delete(tag); });
}
