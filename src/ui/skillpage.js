// (skills rework, 14 December 2026) The skill page: every skill a hero has, a tab for each advancement, MapleStory's way.
// Ko Ko: "I want the passive to be leveled rather than spawning in with it, same for every passive. Can we make a skill
// page UI for every class, just like maplestory?" (docs/design/skills-rotation.md)
//
//   Class        levels 1 to 29: the bar's own skills (Q W E R, and the class skills that grow with them)
//   Subclass     from 30: the trait, the signatures, the passives (from 0) and what were talents, on subclass points
//   Enlightened  X and C, once Enlightenment opens them
//   Job          level 100: what the Job Advancement adds
// Each row: the icon (its tooltip is the bar's), the name and key, its level of its most, where it sits in the rotation,
// and a + that spends a point. A level that cannot be bought says why.
import { CONFIG } from '../config.js';
import { SPECS, ROW_NEED } from '../sim/talents.js';
import { BOOK, PASSIVE_SLOTS } from '../sim/skillbook.js';
import { JOBS, jobOf, JOB_LEVEL } from '../sim/jobs.js';
import { JOB3 } from '../sim/jobs3.js';
import { svg, abilityTooltip } from './hud.js';
import { slotKey, keyed } from './skillkeys.js';
import { TABS as JOB_TABS, TAB_LEVEL, treePointsAt, SP_FROM, SP_TO } from '../sim/skilltree.js';

export const SKILL_TABS = [
  ['class', 'Class', 'Levels 1 to 29'],
  ['subclass', 'Subclass', `From level ${CONFIG.SPEC_LEVEL}`],
  ['enl', 'Enlightened', 'X and C'],
  ['job', 'Job', `Level ${JOB_LEVEL}`],
];
const CLASS_ROW = ['q', 'z', 'e', 'x', 'w', 'c', 'r'];
const SIG_ROW = ['b1', 'b2', 'b3'];
const ENL_ROW = ['en1', 'en2'];
let tab = 'class';
export const skillTab = () => tab;
export const setSkillTab = (t) => { if (SKILL_TABS.some(([id]) => id === t)) tab = t; };

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const secs = (n) => (n >= 10 ? Math.round(n) : Math.round(n * 10) / 10);

/** One row: icon, name and key, level, a line under it, and its button (or none). */
function row({ icon, name, key, lv, max, line, btn, locked, tip, tooltip, passive, wide }) {
  const el = document.createElement('div');
  el.className = 'sk-row' + (locked ? ' locked' : '') + (max && lv >= max ? ' full' : '') + (passive ? ' passive' : '') + (wide ? ' wide' : '');
  const ic = document.createElement('div');
  ic.className = 'sk-icon';
  ic.innerHTML = svg(icon || 'parry');
  if (tip && tooltip) {
    ic.addEventListener('mouseenter', () => tooltip.show(tip, ic));
    ic.addEventListener('mouseleave', () => tooltip.hide());
  }
  const text = document.createElement('div');
  text.className = 'sk-text';
  const lvText = max ? `<span class="sk-lv">Lv ${lv}<small>/${max}</small></span>` : lv != null ? `<span class="sk-lv">${esc(lv)}</span>` : '';
  // (the key is the player's own, already: only the descriptions, written with the old letters, go through keyed)
  text.innerHTML = `<div class="sk-name">${esc(name)}${key ? ` <kbd>${esc(key)}</kbd>` : ''}${passive ? ' <i class="sk-kind">passive</i>' : ''}</div>${lvText}${line ? `<div class="sk-line">${keyed(line)}</div>` : ''}`;
  el.append(ic, text);
  if (btn) el.appendChild(btn);
  return el;
}
/** A + button: `go(n)` spends n points; `why` is set when it cannot. */
function plus(why, go, hold = false) {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'sk-plus';
  b.textContent = why === 'max' ? 'Max' : '+';
  b.title = why && why !== 'max' ? why : 'Spend a point · Shift-click for as many as it takes';
  b.disabled = !!why;
  // (14 Dec) one press, one level; Shift-click for as many as it can take. (Holding to repeat, as the trainer does, ran
  // on to the most here: the page is drawn again after every level, the button with it, and the let-go was never seen.)
  if (!why) b.addEventListener('click', (e) => go(e.shiftKey ? 1000 : 1));
  void hold;
  return b;
}
/** What a skill's cooldown is now, said: "no cooldown" for a filler, "120 s" for a finisher. */
function cdLine(world, slot) {
  const def = world.kit[slot];
  if (!def || def.passive) return '';
  if (def.filler) return 'No cooldown';
  let c = 0;
  try { c = world.abilityCooldown(slot); } catch { c = def.cd || 0; }
  return c > 0 ? `Cooldown ${secs(c)} s` : '';
}

/**
 * Draw the page into `body`. `send(cmd)` runs a command and redraws; `tooltip` is the game's (hud.js Tooltip).
 * Returns the points line for the window's heading.
 */
export function renderSkillPage(world, body, { send, tooltip }) {
  const p = world.player, sp = SPECS[p.spec];
  if (tooltip) tooltip.hide(); // (14 Dec) the page is drawn again: a tooltip on what was there would stay behind
  if (world.tree()) return renderTreePage(world, body, { send, tooltip }); // (skills rework) MapleStory's page, by job
  body.classList.add('sk-page');
  const tabs = document.createElement('div');
  tabs.className = 'sk-tabs';
  tabs.setAttribute('role', 'tablist');
  for (const [id, label, sub] of SKILL_TABS) {
    const b = document.createElement('button');
    b.type = 'button';
    b.setAttribute('role', 'tab');
    b.setAttribute('aria-selected', String(tab === id));
    b.className = 'sk-tab' + (tab === id ? ' on' : '');
    const pts = id === 'class' ? p.skillPoints : (id === 'subclass' || id === 'enl') && sp ? world.talentPoints() : 0;
    b.innerHTML = `<span>${label}${pts > 0 ? ` <i class="sk-badge" title="${pts} point${pts === 1 ? '' : 's'} to spend">${pts}</i>` : ''}</span><small>${sub}</small>`;
    b.addEventListener('click', () => { tab = id; send(null); });
    tabs.appendChild(b);
  }
  body.appendChild(tabs);
  const list = document.createElement('div');
  list.className = 'sk-list';
  body.appendChild(list);
  const head = (text) => { const h = document.createElement('h3'); h.className = 'sk-head'; h.innerHTML = keyed(text); list.appendChild(h); };
  const note = (text) => { const n = document.createElement('p'); n.className = 'sk-note'; n.innerHTML = keyed(text); list.appendChild(n); };
  // (skills rework) every skill its own level: the Class tab's on skill points, the subclass's own on subclass points
  const kitRow = (slot, { sub = false } = {}) => {
    const def = world.kit[slot];
    if (!def) return;
    const open = world.abilityUnlocked(slot);
    const rank = p.ranks[slot] || 1;
    const lines = [cdLine(world, slot), def.role ? esc(def.role) : ''].filter(Boolean);
    let btn = null;
    if (open && !def.passive) {
      const beyondOk = !sub && 'qwer'.includes(slot);
      const why = rank >= CONFIG.MAX_RANK
        ? (beyondOk && (p.beyondPts || 0) > 0 && rank < CONFIG.MAX_RANK + CONFIG.BEYOND.ranks ? '' : 'max')
        : sub ? (world.talentPoints() <= 0 ? 'No subclass points' : '') : p.skillPoints <= 0 ? 'No skill points' : '';
      btn = plus(why, (n) => send({ type: 'rankUp', slot, n }), true);
    }
    list.appendChild(row({
      icon: def.icon || slot, name: def.name, key: slotKey(slot) || def.key, passive: !!def.passive,
      lv: open ? rank : null, max: open ? (rank > CONFIG.MAX_RANK ? CONFIG.MAX_RANK + CONFIG.BEYOND.ranks : CONFIG.MAX_RANK) : 0,
      line: open ? lines.join(' · ') : `Opens at level ${def.unlock ?? 1}`, locked: !open, btn,
      tip: () => abilityTooltip(world, slot), tooltip,
    }));
  };

  if (tab === 'class') {
    note(`Skill points: <b>${p.skillPoints}</b>. Each level to 29 gives one, enough for every skill here; past it, levels and bosses give shards (${p.skillShards || 0} of ${CONFIG.SKILL_SHARDS} toward the next point). A skill's level raises what it deals.`);
    for (const s of CLASS_ROW) kitRow(s);
    return;
  }

  if (tab === 'subclass') {
    if (!sp) { note(p.level < CONFIG.SPEC_LEVEL ? `Your subclass comes at level ${CONFIG.SPEC_LEVEL}. You are level ${p.level}.` : 'Choose your subclass first (above).'); return; }
    const pts = world.talentPoints();
    note(`Subclass points: <b>${pts}</b> to spend, one for each level from ${CONFIG.SPEC_LEVEL + 1}, for the signatures, X and C, the passives and the talents. Passives start at 0: each level gives a fifth of their strength. Talents' later rows open as points go into the tree.`);
    if (sp.perk) { head('Trait'); list.appendChild(row({ icon: 'parry', name: sp.perk.name, lv: 'Innate', line: esc(sp.perk.desc), passive: true, wide: true })); }
    head('Signature skills');
    for (const s of SIG_ROW) kitRow(s, { sub: true });
    head('Passives');
    const book = BOOK[p.spec] || {};
    for (const k of PASSIVE_SLOTS) {
      const d = book[k];
      if (!d) continue;
      const lv = p.talents[k] || 0, why = world.talentBlock(k);
      list.appendChild(row({
        icon: d.icon, name: d.name, passive: true, lv, max: 5, locked: p.level < d.unlock,
        line: p.level < d.unlock ? `Opens at level ${d.unlock}` : lv > 0 ? esc(d.desc) : `Not learnt yet. At its top level: ${esc(d.desc)}`,
        btn: plus(why === 'no points' ? 'No subclass points' : why, () => send({ type: 'talent', id: k })),
        tip: () => `<div class="tt-name">${esc(d.name)}</div><div class="tt-meta">Passive · level ${lv} of 5</div><div>${esc(d.desc)}</div>`, tooltip,
      }));
    }
    const spent = world.treeSpent();
    for (const [r, title] of [['minor', 'Foundations'], ['major', `Techniques · opens after ${ROW_NEED.major} points`], ['capstone', `Mastery · opens after ${ROW_NEED.capstone} points`]]) {
      head(title);
      for (const t of sp.talents.filter((x) => x.row === r)) {
        const lv = p.talents[t.id] || 0, why = world.talentBlock(t.id);
        list.appendChild(row({
          icon: 'passive_might', name: t.name, passive: true, lv, max: t.max, locked: spent < ROW_NEED[r],
          line: esc(lv > 0 ? t.desc(lv) : t.desc(1)) + (lv > 0 && lv < t.max ? ` <span class="sk-next">Next: ${esc(t.desc(lv + 1))}</span>` : ''),
          btn: plus(why === 'no points' ? 'No subclass points' : why, () => send({ type: 'talent', id: t.id })),
        }));
      }
    }
    if (pts > 0) {
      const auto = document.createElement('button');
      auto.type = 'button';
      auto.className = 'tal-auto';
      auto.textContent = `Auto-spend ${pts} point${pts === 1 ? '' : 's'}`;
      auto.addEventListener('click', () => send({ type: 'autoTalents' }));
      list.prepend(auto);
    }
    return;
  }

  if (tab === 'enl') {
    note(`Enlightenment opens these two: the First at level 40 with the Warden beaten, the Second at level 70 with the Mycelord. Their levels take subclass points (${world.talentPoints()} to spend).`);
    for (const s of ENL_ROW) kitRow(s, { sub: true });
    return;
  }

  // job
  const J = jobOf(p);
  if (!sp) { note(`The Job Advancement is for a subclass, at level ${JOB_LEVEL}.`); return; }
  note(J ? `${esc(sp.name)}, advanced. What the advancement gives:` : `At level ${JOB_LEVEL}, after its trial, the Job Advancement gives a ${esc(sp.name)} these:`);
  const A = JOBS[p.spec], B = JOB3[p.spec];
  for (const pk of (A && A.perks) || []) list.appendChild(row({ icon: 'parry', name: pk.name, key: pk.key && pk.key.length === 1 ? slotKey(pk.key.toLowerCase()) || pk.key : pk.key, lv: J ? 'Learnt' : 'Locked', line: esc(pk.text), locked: !J }));
  if (B) for (const [k, label] of [['ult', 'Ultimate, awakened'], ['chain', 'Chain reaction'], ['rot', 'Combo']]) if (B[k]) list.appendChild(row({ icon: 'parry', name: `${B[k].name}`, lv: J ? label : 'Locked', line: esc(B[k].text), locked: !J }));
}

// ---- (skills rework, 14 December 2026) the page by job, MapleStory's way (sim/skilltree.js) ----------------------------
// A tab for each job (1st at 10, 2nd at 30, 3rd at 60, 4th at 100, 5th at 200); in each, its skills and passives, every
// one from level 0 (the first three at 1) to its most. One pool of points, three a level from 10 to 149.
let jtab = null;
const JOB_WORD = { j1: '1st Job', j2: '2nd Job', j3: '3rd Job', j4: '4th Job', j5: '5th Job' };
function renderTreePage(world, body, { send, tooltip }) {
  const p = world.player, sp = SPECS[p.spec], tree = world.tree();
  const opens = JOB_TABS.filter(([id]) => world.tabOpen(id)).map(([id]) => id);
  if (!jtab || !JOB_TABS.some(([id]) => id === jtab)) jtab = opens[opens.length - 1] || 'j1';
  const pts = world.treePoints();
  body.classList.add('sk-page');
  if (p.treeRefund) {
    const b = document.createElement('div');
    b.className = 'sk-refund';
    b.setAttribute('role', 'status');
    b.innerHTML = `<p><b>Your skill points are back.</b> Skills are now learnt job by job, and every point you had spent has been given back to spend again, once, for free. Your subclass is kept.</p>`;
    const ok = document.createElement('button');
    ok.type = 'button';
    ok.className = 'ghost tiny';
    ok.textContent = 'Got it';
    ok.addEventListener('click', () => send({ type: 'treeSeen' }));
    b.appendChild(ok);
    body.appendChild(b);
  }
  const bar = document.createElement('div');
  bar.className = 'sk-pool';
  bar.innerHTML = `<span><b>${pts}</b> skill point${pts === 1 ? '' : 's'} to spend</span><small>Three each level from ${SP_FROM} to ${SP_TO}; ${treePointsAt(p.level)} so far. Spend them in any job you have reached.</small>`;
  if (pts > 0) {
    const auto = document.createElement('button');
    auto.type = 'button';
    auto.className = 'ghost tiny';
    auto.textContent = 'Auto-assign';
    auto.title = 'Spend every point, the least-filled skill first';
    auto.addEventListener('click', () => send({ type: 'autoTalents' }));
    bar.appendChild(auto);
  }
  body.appendChild(bar);
  const tabs = document.createElement('div');
  tabs.className = 'sk-tabs';
  tabs.setAttribute('role', 'tablist');
  for (const [id, label, lv] of JOB_TABS) {
    const open = world.tabOpen(id);
    const b = document.createElement('button');
    b.type = 'button';
    b.setAttribute('role', 'tab');
    b.setAttribute('aria-selected', String(jtab === id));
    b.className = 'sk-tab' + (jtab === id ? ' on' : '') + (open ? '' : ' shut');
    b.innerHTML = `<span>${label}</span><small>${open ? `Level ${lv}` : `Opens at ${lv}`}</small>`;
    b.addEventListener('click', () => { jtab = id; send(null); });
    tabs.appendChild(b);
  }
  body.appendChild(tabs);
  const list = document.createElement('div');
  list.className = 'sk-list';
  body.appendChild(list);
  const note = (text) => { const n = document.createElement('p'); n.className = 'sk-note'; n.innerHTML = keyed(text); list.appendChild(n); };
  const head = (text) => { const h = document.createElement('h3'); h.className = 'sk-head'; h.innerHTML = keyed(text); list.appendChild(h); };
  const open = world.tabOpen(jtab);
  if (!open && jtab !== 'j5') {
    note(jtab === 'j1' ? `Your 1st Job comes at level ${TAB_LEVEL.j1}, from your instructor by the well in Haven.`
      : jtab === 'j2' && !sp ? `Your 2nd Job is your subclass, from level ${CONFIG.SPEC_LEVEL}.`
      : `The ${JOB_WORD[jtab]} opens at level ${TAB_LEVEL[jtab]}. You are level ${p.level}. Its skills are here to plan for.`);
  }
  if (jtab === 'j5') {
    // (no spoilers: what the 5th Job is shows once it is the hero's)
    if (!open || !sp) { note('The 5th Job comes at level 200: a skill that strikes the whole map at once, its own moment (once every six minutes).'); return; }
    note('Your 5th Job: one skill, given with the job, on its own key. Every enemy on the map takes it.');
  }
  if (jtab !== 'j1' && !sp) return;
  const entries = tree.filter((t) => t.tab === jtab);
  const book = (sp && BOOK[p.spec]) || {};
  const groups = [['active', 'Skills'], ['passive', 'Passives'], ['talent', 'Techniques']];
  for (const [kind, title] of groups) {
    const mine = entries.filter((t) => (kind === 'passive' ? t.kind === 'passive' || t.kind === 'rule' : t.kind === kind));
    if (!mine.length) continue;
    head(title);
    for (const t of mine) list.appendChild(treeRow(world, t, { send, tooltip, book }));
  }
}
function treeRow(world, t, { send, tooltip, book }) {
  const p = world.player, lv = world.treeLevel(t), max = world.treeMax(t), why = world.treeBlock(t);
  const btn = plus(why === 'no points' ? 'No skill points' : why.startsWith('opens with') ? 'Locked' : why, (n) => send({ type: 'talent', id: t.id, n }));
  if (why && why !== 'max') btn.title = why;
  const locked = !world.tabOpen(t.tab) || (lv <= 0 && !!why && why !== 'no points');
  if (t.kind === 'active') {
    const def = world.kit[t.slot] || {};
    const onKey = def.treeId === t.id;
    const lines = [];
    if (onKey && lv > 0) { const c = cdLine(world, t.slot); if (c) lines.push(c); if (def.role) lines.push(esc(def.role)); }
    else if (lv > 0) lines.push(`Replaced on its key by ${esc(def.name || 'a later version')}`);
    else lines.push(t.needEnl && why.startsWith('needs') ? esc(why[0].toUpperCase() + why.slice(1)) : 'Not learnt yet');
    if (t.more) lines.push(esc(t.more));
    return row({
      icon: (onKey && def.icon) || t.icon || def.icon || t.slot, name: t.name || def.name, key: slotKey(t.slot), lv, max, line: lines.join(' · '), locked, btn,
      tip: onKey ? () => abilityTooltip(world, t.slot) : null, tooltip,
    });
  }
  if (t.kind === 'rule') {
    const d = book[t.id] || {};
    return row({
      icon: d.icon || 'passive_might', name: d.name || t.id, passive: true, lv, max, locked, btn,
      line: lv > 0 ? esc(d.desc) : `Not learnt yet. At its top level: ${esc(d.desc)}`,
      tip: () => `<div class="tt-name">${esc(d.name)}</div><div class="tt-meta">Passive · level ${lv} of ${max}</div><div>${esc(d.desc)}</div>`, tooltip,
    });
  }
  if (t.kind === 'talent') {
    const T = (SPECS[p.spec].talents || []).find((x) => x.id === t.id) || { name: t.id, desc: () => '' };
    return row({
      icon: 'passive_might', name: T.name, passive: true, lv, max, locked, btn,
      line: esc(lv > 0 ? T.desc(lv) : T.desc(1)) + (lv > 0 && lv < max ? ` <span class="sk-next">Next: ${esc(T.desc(lv + 1))}</span>` : ''),
    });
  }
  // a stat passive
  return row({
    icon: 'passive_keen', name: t.name, passive: true, lv, max, locked, btn,
    line: lv > 0 ? esc(t.desc(lv)) + (lv < max ? ` <span class="sk-next">Next: ${esc(t.desc(lv + 1))}</span>` : '') : `Not learnt yet. At level 1: ${esc(t.desc(1))}`,
  });
}
