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
import { isNewSkill } from '../sim/pace.js'; // (2.112.0)
import { CONFIG } from '../config.js';
import { SPECS, ROW_NEED } from '../sim/talents.js';
import { BOOK, PASSIVE_SLOTS } from '../sim/skillbook.js';
import { JOBS, jobOf, JOB_LEVEL } from '../sim/jobs.js';
import { JOB3 } from '../sim/jobs3.js';
import { svg, abilityTooltip, classCombosHtml } from './hud.js';
import { slotKey, keyed } from './skillkeys.js';
import { TABS as JOB_TABS, TAB_LEVEL, TAB_SP, tabPointsAt } from '../sim/skilltree.js';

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
  if (slot === 'q' && !(world.kit.q && world.kit.q.ownWait)) c = Math.min(c, world.qPace()); // (2.15.4) Q is free for everyone, at its own pace (sim/weave.js)
  return c > 0 ? `Cooldown ${secs(c)} s` : '';
}

/**
 * Draw the page into `body`. `send(cmd)` runs a command and redraws; `tooltip` is the game's (hud.js Tooltip).
 * Returns the points line for the window's heading.
 */
export function renderSkillPage(world, body, { send, tooltip, links }) {
  const p = world.player, sp = SPECS[p.spec];
  if (tooltip) tooltip.hide(); // (14 Dec) the page is drawn again: a tooltip on what was there would stay behind
  if (world.tree()) return renderTreePage(world, body, { send, tooltip, links }); // (skills rework) MapleStory's page, by job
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
  note(J ? `${esc(sp.name)}, advanced. What the advancement gives:` : `At level ${JOB_LEVEL}, with the 5th Job, the Job Advancement gives a ${esc(sp.name)} these:`);
  const A = JOBS[p.spec], B = JOB3[p.spec];
  for (const pk of (A && A.perks) || []) list.appendChild(row({ icon: 'parry', name: pk.name, key: pk.key && pk.key.length === 1 ? slotKey(pk.key.toLowerCase()) || pk.key : pk.key, lv: J ? 'Learnt' : 'Locked', line: esc(pk.text), locked: !J }));
  if (B) for (const [k, label] of [['ult', 'Ultimate, awakened'], ['chain', 'Chain reaction'], ['rot', 'Combo']]) if (B[k]) list.appendChild(row({ icon: 'parry', name: `${B[k].name}`, lv: J ? label : 'Locked', line: esc(B[k].text), locked: !J }));
}

// ---- (skills rework, 14 December 2026) the page by job, MapleStory's way (sim/skilltree.js) ----------------------------
// Ko Ko: "please follow maplestory's UI for now with the new skill UI ... for the skill page". MapleStory's skill
// window: a framed window, a tab for each job advancement along the top, the job's skills in two columns (an icon, the
// name, "Lv. 3" and a + to the right of each), everything else in the tooltip; the job's own points left and its Auto
// Assign along the bottom. 1st Job at 10, 2nd at 30, 3rd at 60, 4th at 100, 5th at 200; each job's points its own.
let jtab = null, jtabOf = '';
/** (2.112.4) The page is being opened: on the tab with a new skill to choose, if one waits; else where it was left. */
export function skillPageOpens(world) {
  if (!world || !world.newSkills || !world.tabOpen || !world.newSkillsWaiting || !world.newSkillsWaiting()) return;
  const t = JOB_TABS.map(([id]) => id).find((id) => world.tabOpen(id) && world.newSkills(id).left > 0 && world.tabPoints(id) > 0);
  if (t) { jtab = t; jtabOf = heroOf(world); }
}
const heroOf = (world) => `${world.player.charName || ''}|${world.cls}|${world.player.spec || ''}`;
const JOB_WORD = { j1: '1st Job', j2: '2nd Job', j3: '3rd Job', j4: '4th Job', j5: '5th Job' };
const TAB_SHORT = { j1: '1st', j2: '2nd', j3: '3rd', j4: '4th', j5: '5th' };
function renderTreePage(world, body, { send, tooltip, links }) {
  const p = world.player, sp = SPECS[p.spec], tree = world.tree();
  const opens = JOB_TABS.filter(([id]) => world.tabOpen(id)).map(([id]) => id);
  if (jtabOf !== heroOf(world)) { jtabOf = heroOf(world); jtab = null; } // (2.112.4) another hero: a new one was shown the 3rd Job's tab, shut, because a stronger one had left it open
  // first open: the newest job with points to spend (else the newest job)
  if (!jtab || !JOB_TABS.some(([id]) => id === jtab)) jtab = opens.filter((id) => world.tabPoints(id) > 0).pop() || opens[opens.length - 1] || 'j1';
  const pts = world.tabPoints(jtab); // (14 Dec, 20:06) this job's own points
  body.classList.add('sk-page');
  const win = document.createElement('div');
  win.className = 'ms-win';
  body.appendChild(win);
  if (p.treeRefund) {
    const b = document.createElement('div');
    b.className = 'sk-refund';
    b.setAttribute('role', 'status');
    b.innerHTML = p.treeRefund === 'jobs' ? `<p><b>Each job's skill points are its own now.</b> You had spent more on one job than it has, so your points were spent again job by job, by Auto Assign. Your subclass is kept.</p>` : `<p><b>Your skill points are back.</b> Skills are learnt job by job now, and every point you had spent is yours to spend again, once, for free. Your subclass is kept.</p>`;
    const ok = document.createElement('button');
    ok.type = 'button';
    ok.className = 'ghost tiny';
    ok.textContent = 'Got it';
    ok.addEventListener('click', () => send({ type: 'treeSeen' }));
    b.appendChild(ok);
    win.appendChild(b);
  }
  // the job tabs
  const tabs = document.createElement('div');
  tabs.className = 'ms-tabs sk-tabs';
  tabs.setAttribute('role', 'tablist');
  for (const [id, label, lv] of JOB_TABS) {
    const open = world.tabOpen(id);
    const b = document.createElement('button');
    b.type = 'button';
    b.setAttribute('role', 'tab');
    b.setAttribute('aria-selected', String(jtab === id));
    b.setAttribute('aria-label', `${label}${open ? '' : `, opens at level ${lv}`}`);
    b.className = 'sk-tab' + (jtab === id ? ' on' : '') + (open ? '' : ' shut');
    b.title = open ? `${label} (level ${lv})` : `${label}: opens at level ${lv}`;
    const left = open ? world.tabPoints(id) : 0;
    b.innerHTML = `<span>${label}</span>${left > 0 ? `<i class="sk-badge" title="${left} point${left === 1 ? '' : 's'} to spend">${left}</i>` : ''}`;
    b.addEventListener('click', () => { jtab = id; send(null); });
    tabs.appendChild(b);
  }
  win.appendChild(tabs);
  // the job's name, as MapleStory heads its tab
  const jobName = jtab === 'j1' ? CLASS_NAME[world.cls] || '' : sp ? sp.name : '';
  const head = document.createElement('div');
  head.className = 'ms-head';
  head.innerHTML = `<b>${esc(jobName || JOB_WORD[jtab])}</b><span>${JOB_WORD[jtab]} · from level ${TAB_LEVEL[jtab]}</span>`;
  win.appendChild(head);
  const list = document.createElement('div');
  list.className = 'ms-list sk-list';
  win.appendChild(list);
  const note = (text) => { const n = document.createElement('p'); n.className = 'sk-note'; n.innerHTML = keyed(text); list.appendChild(n); };
  const open = world.tabOpen(jtab);
  if (!open && jtab !== 'j5') {
    note(jtab === 'j1' ? `Your 1st Job comes at level ${TAB_LEVEL.j1}, from your instructor by the well in Haven.${pts > 0 ? ` ${pts} point${pts === 1 ? ' waits' : 's wait'} for it.` : ''}`
      : jtab === 'j2' && !sp ? `Your 2nd Job is your subclass, from level ${CONFIG.SPEC_LEVEL}.`
      : `The ${JOB_WORD[jtab]} opens at level ${TAB_LEVEL[jtab]}. You are level ${p.level}. Its skills are here to plan for.`);
  }
  let entries = [];
  if (jtab === 'j5' && (!open || !sp)) note('The 5th Job comes at level 200: a skill that strikes the whole map at once, its own moment (once every six minutes).');
  else if (jtab === 'j1' || sp) entries = tree.filter((t) => t.tab === jtab);
  // actives first, then passives and techniques, as MapleStory lists them
  const order = (t) => (t.kind === 'active' ? 0 : t.kind === 'passive' || t.kind === 'rule' ? 1 : 2);
  const book = (sp && BOOK[p.spec]) || {};
  for (const t of entries.slice().sort((a, b) => order(a) - order(b))) list.appendChild(treeRow(world, t, { send, tooltip, book }));
  // (2.112.0) one new skill at a time (sim/pace.js): how many may be chosen now, and when the next comes
  if (open && world.newSkills && entries.length) { const N = world.newSkills(jtab), pick = Math.min(N.left, pts); if (N.left > 0 || N.next) { const b = document.createElement('div'); b.className = `ms-new${pick > 0 ? '' : ' wait'}`; b.setAttribute('role', 'status');
    b.innerHTML = pick > 0 ? `<span>Choose ${pick === 1 ? 'a new skill' : `${pick} new skills`}<small>Pick the one you want to play with. ${N.next ? `The next comes at level ${N.next}, and you can have them all in time.` : ''}</small></span>` : N.next ? `Your next new skill comes at level ${N.next}. Until then your points make the ones you have stronger.` : 'A new skill waits for a point.'; list.before(b); } }
  // the foot: points left, and Auto Assign
  const foot = document.createElement('div');
  foot.className = 'ms-foot sk-pool';
  const T = TAB_SP[jtab];
  const cost = world.tabCost ? world.tabCost(jtab) : null; // (2.5.1) exactly enough to fill the tab, none over
  foot.innerHTML = `<span class="ms-sp" title="${T ? `This job's own points: ${cost} in all, exactly enough for every skill here at its top, given from level ${T.from} to ${T.to}${T.bonus ? ` (${Math.min(T.bonus, cost)} with the job)` : ''}; ${tabPointsAt(jtab, p.level, cost)} so far.` : 'The 5th Job\'s skill comes with the job.'}">SP <b>${pts}</b></span>`;
  const auto = document.createElement('button');
  auto.type = 'button';
  auto.className = 'ms-auto';
  auto.textContent = 'Auto Assign';
  auto.disabled = pts <= 0 || !open; // (2.78.0) it looked ready, and did nothing
  auto.title = open ? `Spend this job's points, the least-filled skill first` : 'These points wait for the job';
  auto.addEventListener('click', () => send({ type: 'autoTalents', tab: jtab }));
  foot.appendChild(auto);
  if (links) { // (14 Dec) Link Skills: a pop-up of their own, from here (Mastery's place)
    const lk = document.createElement('button');
    lk.type = 'button';
    lk.className = 'ms-links';
    const n = world.linkSlotted().length, av = Object.keys(world.linksAvail()).length;
    lk.innerHTML = `Shared Skills <i>${n}</i>`;
    lk.title = av ? `${n} link${n === 1 ? '' : 's'} slotted, from your other heroes` : 'Links come from your other heroes: each subclass gives one from level 60';
    lk.addEventListener('click', () => links());
    foot.insertBefore(lk, foot.firstChild);
  }
  win.appendChild(foot);
  { // (2.31.0) the class's combos in one place, drawn as each skill's hover draws them
    const html = classCombosHtml(world);
    if (html) { const box = document.createElement('div'); box.className = 'ms-combos'; box.innerHTML = `<h3>Combos</h3><div class="ms-combo-list">${html}</div>`; win.appendChild(box); }
  }
}
const CLASS_NAME = { warrior: 'Warrior', archer: 'Archer', rogue: 'Rogue', mage: 'Mage', mender: 'Mender' };
/** One skill: icon, name, Lv., and its +. Everything else is in its tooltip (and in data-line, one line of it). */
function treeRow(world, t, { send, tooltip, book }) {
  const p = world.player, lv = world.treeLevel(t), max = world.treeMax(t), why = world.treeBlock(t);
  const locked = !world.tabOpen(t.tab) || (lv <= 0 && !!why && why !== 'no points');
  let name, icon, line, tip, passive = false, key = null;
  if (t.kind === 'active') {
    const def = world.kit[t.slot] || {}, onKey = def.treeId === t.id;
    name = t.name || def.name; icon = (onKey && def.icon) || t.icon || def.icon || t.slot; key = slotKey(t.slot);
    const lines = [];
    if (onKey && lv > 0) { let dm = 0; try { dm = world.abilityBreakdown(t.slot).final; } catch (e) { dm = 0; } if (dm > 0) lines.push(`${Math.round(dm).toLocaleString('en-US')} damage`); const c = cdLine(world, t.slot); if (c) lines.push(c); if (def.role) lines.push(esc(def.role)); } // (2.6.3) its damage on its row too
    else if (lv > 0) lines.push(`Replaced on its key by ${esc(def.name || 'a later version')}`);
    else lines.push(t.needEnl && why.startsWith('needs') ? esc(why[0].toUpperCase() + why.slice(1)) : 'Not learnt yet');
    if (t.more) lines.push(esc(t.more));
    line = lines.join(' · ');
    // (2.31.0) the hover's own head says the level now; and a skill not learnt yet, on its own key, shows the same hover
    // as a learnt one (its numbers at level 1), not a bare name
    tip = onKey && world.kit[t.slot] ? () => abilityTooltip(world, t.slot) : () => `<div class="tt-name">${esc(name)}</div><div class="tt-meta">Lv. ${lv} of ${max}${key ? ` · <kbd>${esc(key)}</kbd>` : ''}</div><div>${line}</div>`;
  } else if (t.kind === 'rule') {
    const d = book[t.id] || {};
    name = d.name || t.id; icon = d.icon || 'passive_might'; passive = true;
    line = lv > 0 ? esc(d.desc) : `Not learnt yet. At its top level: ${esc(d.desc)}`;
    tip = () => `<div class="tt-name">${esc(name)}</div><div class="tt-meta">Passive · Lv. ${lv} of ${max}</div><div>${esc(d.desc)}</div>`;
  } else if (t.kind === 'talent') {
    const T = (SPECS[p.spec].talents || []).find((x) => x.id === t.id) || { name: t.id, desc: () => '' };
    name = T.name; icon = 'passive_might'; passive = true;
    line = esc(lv > 0 ? T.desc(lv) : T.desc(1));
    tip = () => `<div class="tt-name">${esc(name)}</div><div class="tt-meta">Passive · Lv. ${lv} of ${max}</div><div>${esc(lv > 0 ? T.desc(lv) : T.desc(1))}</div>${lv > 0 && lv < max ? `<div class="tt-desc">Next level: ${esc(T.desc(lv + 1))}</div>` : ''}`;
  } else {
    name = t.name; icon = t.icon || 'passive_keen'; passive = true;
    line = lv > 0 ? esc(t.desc(lv)) : `Not learnt yet. At level 1: ${esc(t.desc(1))}`;
    tip = () => `<div class="tt-name">${esc(name)}</div><div class="tt-meta">Passive · Lv. ${lv} of ${max}</div><div>${esc(lv > 0 ? t.desc(lv) : t.desc(1))}</div>${lv < max ? `<div class="tt-desc">Next level: ${esc(t.desc(lv + 1))}</div>` : ''}`;
  }
  const el = document.createElement('div');
  el.className = 'ms-cell sk-row' + (locked ? ' locked' : '') + (lv >= max ? ' full' : '') + (passive ? ' passive' : '') + (lv <= 0 ? ' unlearnt' : '');
  el.dataset.line = line.replace(/<[^>]+>/g, '');
  const ic = document.createElement('div');
  ic.className = 'sk-icon';
  ic.innerHTML = svg(icon || 'parry');
  const text = document.createElement('div');
  text.className = 'sk-text';
  text.innerHTML = `<div class="sk-name">${esc(name)}</div><span class="sk-lv">Lv. ${lv}<small>/${max}</small></span>${key ? `<kbd>${esc(key)}</kbd>` : ''}`;
  for (const target of [el]) {
    target.addEventListener('mouseenter', () => tooltip && tooltip.show(tip, el));
    target.addEventListener('mouseleave', () => tooltip && tooltip.hide());
  }
  const fresh = lv <= 0 && !why && isNewSkill(t); if (fresh) el.classList.add('pick'); // (2.112.0)
  const btn = plus(why === 'no points' ? 'No skill points' : why.startsWith('opens with') ? 'Locked' : why, (n) => send({ type: 'talent', id: t.id, n }));
  if (fresh) { btn.textContent = 'Learn'; btn.title = `Learn ${name}`; }
  if (why && why !== 'max') btn.title = why;
  btn.setAttribute('aria-label', `Level up ${name}`);
  el.append(ic, text, btn);
  return el;
}
