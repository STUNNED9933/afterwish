// (2.62.0) V: what Dimension Step says under the mouse, in the same card as every other skill: a line of what it does, and under Shift every number it has. Ko Ko, 25 December 2026:
// "the simple description of dimension step is way too complex, and it does not have a full explanation when holding shift, even the damage it does".
import { STILL, stillReach, stepModeOf } from '../sim/stillpoint.js';
import { STEP, stepSecs, stepHas, echoSecs } from '../sim/loom.js';
import { EVENTS } from '../sim/surprises.js';

const pct = (x) => `${Math.round(x * 100)}%`, one = (x) => String(Math.round(x * 10) / 10);
const short = (n) => (n >= 1e12 ? `${(n / 1e12).toFixed(2)}T` : n >= 1e9 ? `${(n / 1e9).toFixed(2)}B` : n >= 1e6 ? `${(n / 1e6).toFixed(1)}M` : n >= 1e3 ? `${(n / 1e3).toFixed(1)}K` : Math.round(n).toLocaleString());
const row = (k, v) => `<div class="cr"><span>${k}</span><b>${v}</b></div>`;
const head = (svg, icon, name, meta, key) => `<i class="tt-wide"></i><div class="tt-shead"><span class="tt-sicon">${svg(icon)}</span><div class="tt-stitle"><div class="tt-name">${name}</div><div class="tt-meta">${meta}</div></div><kbd class="tt-skey">${key}</kbd></div>`;
const stats = (list) => `<div class="tt-stats">${list.map(([k, v]) => `<div><span>${k}</span><b>${v}</b></div>`).join('')}</div>`;
const hint = '<div class="tt-hint"><kbd>Shift</kbd> every number</div>';

export function stepTip(world, svg, detail) {
  const p = world.player, lv = p.stepLv || 0, still = stepModeOf(p) === 'still', four = world.mods && world.mods.patterns && world.mods.patterns.kindle === 4 ? 1.25 : 1, secs = stepSecs(lv) * four, cd = world.stepCd(), every = echoSecs(lv);
  const E = stillReach(lv, false), S = stillReach(lv, true), rate = Math.max(p.bossDps || 0, p.dps || 0, world.nmDpsGuess ? world.nmDpsGuess(p) : 0), twice = stepHas(lv, 'twice') ? 1 + STILL.twice : 1, K = still ? STILL.set : STILL.echo, k = twice * (still ? 1 : four), W = still ? S : E;
  let h = head(svg, 'dimension_step', 'Dimension Step', `<b class="tt-mode">${still ? 'Still' : 'Echo'}</b>${lv ? ` Level ${lv}` : ''}`, 'V')
    + stats(still ? [['Strike', short(rate * K.foe * k)], ['Lasts', `${one(secs)} s`], ['Cooldown', `${one(cd)} s`]] : [['Strike', short(rate * K.foe * k)], ['Every', `${one(every)} s`], ['Reach', `${W.r} m`]])
    + `<div class="tt-sdesc">${still ? 'Set it down where you aim. It strikes everything round it, and finishes what is nearly down. Good on a boss.' : 'Goes off by itself when an attack of yours lands, round the enemy you hit. Good on a crowd.'}</div>`
    + `<div class="tt-modes"><kbd>Shift</kbd> + <kbd>V</kbd> or a click: change to ${still ? '<b>Echo</b>, set off by your attacks' : '<b>Still</b>, set down where you aim'}</div>`;
  if (!detail) return h + hint;
  h += `<div class="tt-calc"><b>Damage, ${still ? `every ${one(STILL.set.every)} s` : `at most every ${one(every)} s`}</b>${row('Each enemy', `about ${short(rate * K.foe * k)}, ${one(K.foe * k)} s of your damage`)}${still ? row('An ordinary enemy under ' + pct(K.finish), 'falls') : ''}${row('A boss', rate > 0 ? `about ${short(rate * K.boss * k)}` : `${one(K.boss * k * 100)}% of your damage a second`)}<div class="note">No crits, and it does not grow with your gear, except on a boss.</div></div>`
    + `<div class="tt-calc"><b>Reach</b>${row(still ? 'Round the still point' : 'Round the enemy you hit', `up to ${W.n} within ${W.r} m`)}${still ? row('How far off you can set it', `${STILL.set.reach} m`) : ''}</div>`
    + (still ? `<div class="tt-calc"><b>Cooldown</b><div>${one(cd)} s, counted from the press. It stays on the map you set it on.</div></div>` : '<div class="tt-calc"><b>What sets it off</b><div>Your basic attacks and skills. Not your Wishkin, burns, bleeds or turrets.</div></div>');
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
