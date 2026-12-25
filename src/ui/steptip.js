// (2.62.0) V: what Dimension Step says under the mouse, in the same card as every other skill: a line of what it does, and under Shift every number it has. Ko Ko, 25 December 2026:
// "the simple description of dimension step is way too complex, and it does not have a full explanation when holding shift, even the damage it does".
import { STILL, stillReach } from '../sim/stillpoint.js';
import { STEP, stepSecs, stepHas } from '../sim/loom.js';
import { EVENTS } from '../sim/surprises.js';

const pct = (x) => `${Math.round(x * 100)}%`, one = (x) => String(Math.round(x * 10) / 10);
const short = (n) => (n >= 1e12 ? `${(n / 1e12).toFixed(2)}T` : n >= 1e9 ? `${(n / 1e9).toFixed(2)}B` : n >= 1e6 ? `${(n / 1e6).toFixed(1)}M` : n >= 1e3 ? `${(n / 1e3).toFixed(1)}K` : Math.round(n).toLocaleString());
const row = (k, v) => `<div class="cr"><span>${k}</span><b>${v}</b></div>`;
const head = (svg, icon, name, meta, key) => `<i class="tt-wide"></i><div class="tt-shead"><span class="tt-sicon">${svg(icon)}</span><div class="tt-stitle"><div class="tt-name">${name}</div><div class="tt-meta">${meta}</div></div><kbd class="tt-skey">${key}</kbd></div>`;
const stats = (list) => `<div class="tt-stats">${list.map(([k, v]) => `<div><span>${k}</span><b>${v}</b></div>`).join('')}</div>`;
const hint = '<div class="tt-hint"><kbd>Shift</kbd> every number</div>';

export function stepTip(world, svg, detail) {
  const p = world.player, lv = p.stepLv || 0, four = !!(world.mods && world.mods.patterns && world.mods.patterns.kindle === 4), secs = stepSecs(lv) * (four ? 1.25 : 1), cd = world.stepCd();
  const A = stillReach(lv, false), B = stillReach(lv, true), rate = Math.max(p.bossDps || 0, p.dps || 0), twice = stepHas(lv, 'twice') ? 1 + STILL.twice : 1;
  let h = head(svg, 'dimension_step', 'Dimension Step', lv ? `Level ${lv} of ${STEP.max}, from the Loom` : 'Clears the land', 'V')
    + stats([['Strike', `${pct(STILL.mob * twice)} HP`], ['Lasts', `${one(secs)} s`], ['Cooldown', `${one(cd)} s`]])
    + `<div class="tt-sdesc">Leave a still point that fights by itself. It follows you. Press again to set it down where you aim.</div>`;
  if (!detail) return h + hint;
  h += `<div class="tt-calc"><b>Damage, every ${STILL.every} s</b>${row('An ordinary enemy', `${pct(STILL.mob * twice)} of its health`)}${row('An elite or a Storied one', `${pct(STILL.elite * twice)} of its health`)}${row('A boss', rate > 0 ? `about ${short(rate * STILL.boss * twice)}` : `${one(STILL.boss * twice * 100)}% of your damage a second`)}<div class="note">No crits, and it does not grow with your gear, except on a boss.</div></div>`
    + `<div class="tt-calc"><b>Reach</b>${row('Following you', `the ${A.n} nearest within ${A.r} m`)}${row('Set down', `up to ${B.n} within ${B.r} m of it`)}${row('How far off you can set it', `${STILL.hold.reach} m`)}</div>`
    + `<div class="tt-calc"><b>Cooldown</b><div>${one(cd)} s, counted from when it goes out. It comes along from map to map, and its time stands still in a town.</div></div>`;
  const has = STEP.milestones.filter((m) => m.at <= lv), next = STEP.milestones.find((m) => m.at > lv);
  if (has.length) h += `<div class="tt-diff"><b>From the Loom</b>${has.map((m) => `<div class="plus">${m.name}: ${m.desc}</div>`).join('')}</div>`;
  if (next && p.loom && p.loom.cap) h += `<div class="tt-desc">Loom level ${next.at}: ${next.desc}.</div>`;
  return h;
}

export function surgeTip(world, svg, detail) {
  const p = world.player, Q = EVENTS.quick, rate = Math.max(p.bossDps || 0, p.dps || 0);
  let h = head(svg, 'surge', 'Surge', 'While a world event is on', 'V')
    + stats([['Hits', `${Q.surgeMax}`], ['Reach', `${Q.surgeR} m`], ['Ready', `${Math.floor(Math.max(0, Math.min(1, p.surgeFill ?? 1)) * 100)}%`]])
    + '<div class="tt-sdesc">Fells what is near at once. Your damage fills it again.</div>';
  if (!detail) return h + hint;
  h += `<div class="tt-calc"><b>Damage</b>${row('Anything but a boss', 'falls')}${row('A boss', rate > 0 ? `about ${short(rate * Q.surgeBoss)}` : `${Q.surgeBoss} s of your damage`)}</div><div class="tt-calc"><b>Filling</b><div>One enemy's whole health of your damage fills it. You can hold V.</div></div><div class="tt-desc">Dimension Step waits until the event is over.</div>`;
  return h;
}
