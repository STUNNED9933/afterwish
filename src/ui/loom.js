// (1.10) The Loom: a tab in the gear window (docs/design/chapter-2-act-ii.md). Lengthen Dimension Step with Skeins,
// weave Threads onto Q W E R, unravel the ones you won't use.
import { RARITIES } from '../sim/items.js';
import { STEP, stepCost, stepSecs, stepSecsText, THREADS, THREAD_BAG, UNRAVEL, threadValue, threadName, wovenSums, PATTERNS, patternCounts, MEND, mendTop } from '../sim/loom.js';

const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const SL = ['q', 'w', 'e', 'r'];

/** A thread's lines: each kind it carries, at its value. */
export function threadLines(t) {
  return (t.k2 ? [t.k, t.k2] : [t.k]).map((k) => `<b>${THREADS[k].name}</b>: ${THREADS[k].desc(threadValue(k, t.r, t.v))}`);
}


export function renderLoom(root, world, ui, send, tooltip) {
  const p = world.player, L = p.loom || {};
  if (!L.open) {
    root.innerHTML = '<p class="setting-desc">The Loom is in the Pale Keep, in Chapter 2\'s second act.</p>';
    return;
  }
  const lv = p.stepLv || 0, capped = lv >= L.cap, next = capped ? 0 : stepCost(lv + 1);
  const can = !capped && p.skein >= next;
  // how many levels the Skeins in hand would buy now
  let afford = 0, left = p.skein;
  for (let l = lv + 1; l <= L.cap && left >= stepCost(l); l++) { left -= stepCost(l); afford++; }
  const secs = stepSecs(lv), mult = secs / STEP.base;
  // (1.12.8) Simple: what you have, and the next one to reach; Detailed: every milestone, to 100
  const nextMs = STEP.milestones.find((m) => lv < m.at);
  const ms = STEP.milestones.map((m) => `<li class="${lv >= m.at ? 'got' : m.at > L.cap ? 'far' : ''}${lv >= m.at || m === nextMs ? '' : ' x-detail'}"><b>${m.at}</b> ${m.name}: ${m.desc}${m.at > L.cap ? ' <i>(later in the story)</i>' : ''}</li>`).join('');
  const sums = wovenSums(p);
  const byId = new Map((p.threads || []).map((t) => [t.id, t]));
  const woven = new Set(SL.flatMap((s) => (p.woven && p.woven[s]) || []));
  const pc = patternCounts(p); // (1.11) how many skills carry each kind
  const col = (s) => {
    const def = world.kit && world.kit[s];
    const ids = (p.woven && p.woven[s]) || [];
    let socks = '';
    for (let i = 0; i < Math.max(3, L.sockets || 0); i++) { // (Act IV) a fourth socket, once it opens
      const t = byId.get(ids[i]);
      if (t) socks += `<button type="button" class="lm-sock full r${t.r}" data-unweave="${t.id}" title="Take it off" style="--rc:${RARITIES[t.r].color}">${threadLines(t).join('<br>')}</button>`;
      else if (i < L.sockets) socks += `<div class="lm-sock empty" title="An empty socket: pick a thread below, then ${s.toUpperCase()}">Empty</div>`;
      else socks += `<div class="lm-sock shut">Opens later in the story</div>`;
    }
    const sum = sums[s] || {};
    const tot = Object.keys(sum).length ? Object.entries(sum).map(([k, v]) => `${THREADS[k].name} ${k === 'sever' ? v : `+${Math.round(v * 10) / 10}`}`).join(' · ') : 'nothing woven';
    return `<div class="lm-col"><div class="lm-skill"><kbd>${s.toUpperCase()}</kbd> ${esc(def ? def.name : '')}</div>${socks}<div class="lm-sum">${tot}</div></div>`;
  };
  // (1.11.4) would weaving this thread on that skill make a Pattern? ("Keen 2-pattern", or null)
  const kindsOn = (s) => {
    const ks = new Set();
    for (const id of (p.woven && p.woven[s]) || []) { const x = byId.get(id); if (x) { ks.add(x.k); if (x.k2) ks.add(x.k2); } }
    return ks;
  };
  const makesPattern = (t, s, on) => {
    if (on) return null;
    const have = kindsOn(s);
    for (const k of t.k2 ? [t.k, t.k2] : [t.k]) {
      if (have.has(k)) continue;
      const n = pc[k] || 0;
      if (n === 1) return `${THREADS[k].name} 2-pattern`;
      if (n === 3) return `${THREADS[k].name} 4-pattern`;
    }
    return null;
  };
  const mendBtn = (t, on) => {
    const qs2 = p.quests && p.quests.l3_patterns;
    if (!qs2 || !['active', 'ready', 'done'].includes(qs2.s) || t.r > mendTop(p.quests)) return ''; // (1.13.8) Immortals too, once Eternal Mending opens
    const picked = (ui.mend || []).includes(t.id);
    const first = (ui.mend || [])[0], other = first != null && byId.get(first) && byId.get(first).r !== t.r;
    return ` <button type="button" class="ghost tiny${picked ? ' picked' : ''}" data-mend="${t.id}"${on || t.lock || (other && !picked) ? ' disabled' : ''} title="Pick for Mending">${picked ? 'Picked' : 'Mend'}</button>`;
  };
  const sorted = (p.threads || []).slice().sort((a, b) => b.r - a.r || a.k.localeCompare(b.k) || b.v - a.v || a.id - b.id);
  const bag = sorted.map((t) => {
    const on = woven.has(t.id);
    return `<div class="lm-thread r${t.r}${on ? ' on' : ''}${ui.pick === t.id ? ' pick' : ''}" data-id="${t.id}" style="--rc:${RARITIES[t.r].color}">
      <div class="lm-tn" style="color:${RARITIES[t.r].color}">${esc(threadName(t, RARITIES[t.r].name))}${t.lock ? ' 🔒' : ''}</div>
      <div class="lm-tl">${threadLines(t).join('<br>')}</div>
      <div class="lm-tb">${SL.map((s) => { const mk = makesPattern(t, s, on); return `<button type="button" class="ghost tiny${mk ? ' lm-mk' : ''}" data-weave="${t.id}" data-slot="${s}"${L.sockets ? '' : ' disabled'}${mk ? ` title="Weave on ${s.toUpperCase()}: makes the ${mk}"` : ''}>${s.toUpperCase()}${mk ? ' ✦' : ''}</button>`; }).join('')}
        <button type="button" class="ghost tiny" data-lock="${t.id}" title="${t.lock ? 'Unlock' : 'Lock: never unravelled'}">${t.lock ? 'Unlock' : 'Lock'}</button>
        <button type="button" class="ghost tiny" data-unravel="${t.id}"${on || t.lock ? ' disabled' : ''} title="Unravel into Skeins">Unravel +${UNRAVEL[t.r]}</button>${mendBtn(t, on)}</div>
    </div>`;
  }).join('');
  // (1.11) Patterns: the same kind on 2 skills, and on all 4
  const pats = Object.keys(PATTERNS).map((k) => {
    const n = pc[k] || 0;
    return `<div class="lm-pat${n >= 2 ? ' on' : ''}"><div class="lm-pat-h"><b>${THREADS[k].name}</b> <span>${n}/4 skills</span></div>
      <div class="${n >= 2 ? 'got' : ''}"><i>2</i> ${PATTERNS[k].two}</div><div class="${n >= 4 ? 'got' : ''}"><i>4</i> ${PATTERNS[k].four}</div></div>`;
  }).join('');
  // (1.11) Mending: three spare threads of one rarity (to Ancient) and Skeins make one of the next
  const qs = p.quests && p.quests.l3_patterns;
  const mendOpen = !!qs && ['active', 'ready', 'done'].includes(qs.s);
  ui.mend = (ui.mend || []).filter((id) => byId.has(id) && !woven.has(id) && !byId.get(id).lock);
  const mr = ui.mend.length ? byId.get(ui.mend[0]).r : -1;
  const mendBar = !mendOpen ? '' : `<div class="lm-mend"><b>Mending</b> ${ui.mend.length ? `${ui.mend.length}/3 ${RARITIES[mr].name}` : (mendTop(p.quests) > 5 ? 'pick three spare threads of one rarity, up to Immortal: three Immortals make an <b>Eternal</b> (Mend, on each)' : 'pick three spare threads of one rarity (Mend, on each)')}
      ${ui.mend.length === 3 ? `<button type="button" class="${p.skein >= MEND[mr] ? 'primary' : 'ghost'} tiny" id="lm-mend"${p.skein >= MEND[mr] ? '' : ' disabled'}>Mend into ${RARITIES[mr + 1].name} (${MEND[mr].toLocaleString()} Skeins)</button>` : ''}
      ${ui.mend.length ? '<button type="button" class="ghost tiny" id="lm-mend-clear">Clear</button>' : ''}</div>`;
  const keepR = new Set(p.loomKeep || []); // (1.13.8) Never unravel
  const lowR = [0, 1, 2, 3, 4, 5].filter((r) => sorted.some((t) => t.r <= r && !woven.has(t.id) && !t.lock && !keepR.has(t.r)));
  root.innerHTML = `
    <div class="lm-top"><h3>The Loom</h3><span class="lm-skein"><b>${(p.skein || 0).toLocaleString()}</b> Skeins</span></div>
    <p class="setting-desc"><span class="x-detail">Technique remembered, not power given. </span>Weave Threads onto your skills, and spend Skeins to lengthen Dimension Step.<span class="x-detail"> Skeins come from the Pale Keep's foes, Act II's bosses, Nightmare bosses, and Threads you unravel.</span></p>
    <div class="lm-step">
      <div class="lm-step-h"><b>Dimension Step</b> <span class="lm-lv">Level ${lv} <small>of ${L.cap}${L.cap < STEP.max ? ` (${STEP.max} later)` : ''}</small></span></div>
      <div class="lm-step-n">Its still point fights for <b>${stepSecsText(lv)} seconds</b><span class="x-detail">${lv ? ` (${mult.toFixed(1)}× the first Step)` : ''}</span>.${capped ? '' : ` Next level: ${stepSecsText(lv + 1)} s, for <b>${next.toLocaleString()}</b> Skeins.`}</div>
      <div class="lm-step-b">
        <button type="button" class="${can ? 'primary' : 'ghost'}" data-step="1"${can ? '' : ' disabled'}>${capped ? (L.cap < STEP.max ? 'Longest the story allows, for now' : 'As long as it goes') : 'Lengthen the Step'}</button>
        ${afford > 1 ? `<button type="button" class="ghost" data-step="${afford}">Lengthen ${afford} levels</button>` : ''}
      </div>
      <ul class="lm-ms">${ms}</ul>
      <p class="setting-desc lm-note x-detail">Nightmare bosses are sized for the first Step, so a longer one ends fights sooner. It never changes the Eternity Essence a fight pays, or the leaderboard.</p>
    </div>
    <h4 class="lm-h">Woven <small>${L.sockets} socket${L.sockets === 1 ? '' : 's'} a skill: pick a thread below, then the skill's key</small></h4>
    <div class="lm-cols">${SL.map(col).join('')}</div>
    <h4 class="lm-h">Patterns <small>the same kind on 2 skills, and on all 4<span class="x-detail"> (an Eternal's second kind counts)</span></small></h4>
    <div class="lm-pats">${pats}</div>
    ${mendBar}
    <div class="lm-tools">
      <button type="button" class="primary tiny" id="lm-best"${L.sockets && (p.threads || []).length ? '' : ' disabled'} title="Fill every socket with your best threads (by rarity, then value), the same kinds spread across your skills so they make Patterns">Weave the best</button>
      <div class="keep-row"><span>Never unravel:</span><span class="lm-keep">${[0, 1, 2, 3, 4, 5, 6, 7].map((r) => `<button type="button" class="keep-chip" data-lkeep="${r}" aria-pressed="${keepR.has(r) ? 'true' : 'false'}" style="--rc:${RARITIES[r].color}">${RARITIES[r].name}</button>`).join('')}</span></div>
      <label class="keep-row" title="New threads of this rarity or lower turn straight into Skeins as they drop (never one ticked under Never unravel)"><span>Auto-unravel new threads:</span><select id="lm-auto"><option value="">Off</option>${[0, 1, 2, 3, 4, 5].map((r) => `<option value="${r}"${p.loomAutoAt === r ? ' selected' : ''}>${r ? `${RARITIES[r].name} and below` : 'Common only'}</option>`).join('')}</select></label>
    </div>
    <h4 class="lm-h">Threads <small>${(p.threads || []).length} of ${THREAD_BAG}</small>
      ${lowR.length ? `<span class="lm-bulk">Unravel every unlocked, unwoven thread up to <select id="lm-bulk-r">${lowR.map((r) => `<option value="${r}">${RARITIES[r].name}</option>`).join('')}</select> <button type="button" class="ghost tiny" id="lm-bulk">Unravel</button></span>` : ''}</h4>
    <div class="lm-bag">${bag || '<p class="setting-desc">No threads yet. The Unwoven drop them, and every boss in Act II.</p>'}</div>`;
  const auto = root.querySelector('#lm-auto');
  if (auto) auto.onchange = () => { p.loomAutoAt = auto.value === '' ? null : Number(auto.value); send({ type: 'loomAuto', at: auto.value === '' ? null : Number(auto.value) }); };
  root.onclick = (ev) => {
    const b = ev.target.closest('button');
    if (!b) return;
    if (b.id === 'lm-best') { send({ type: 'loomBest' }); return; } // (1.13.8)
    if (b.dataset.lkeep != null) {
      const r = Number(b.dataset.lkeep), k = new Set(p.loomKeep || []);
      if (k.has(r)) k.delete(r); else k.add(r);
      p.loomKeep = [...k]; // (shown at once; online the server agrees a moment later)
      send({ type: 'loomAuto', at: p.loomAutoAt == null ? null : p.loomAutoAt, keep: [...k] });
      renderLoom(root, world, ui, send, tooltip);
      return;
    }
    if (b.dataset.step) send({ type: 'loomStep', n: Number(b.dataset.step) });
    else if (b.dataset.weave) send({ type: 'loomWeave', id: Number(b.dataset.weave), slot: b.dataset.slot });
    else if (b.dataset.unweave) send({ type: 'loomUnweave', id: Number(b.dataset.unweave) });
    else if (b.dataset.lock) send({ type: 'loomLock', id: Number(b.dataset.lock) });
    else if (b.dataset.unravel) send({ type: 'loomUnravel', ids: [Number(b.dataset.unravel)] });
    else if (b.dataset.mend) {
      const id = Number(b.dataset.mend), i = ui.mend.indexOf(id);
      if (i >= 0) ui.mend.splice(i, 1);
      else if (ui.mend.length < 3) ui.mend.push(id);
      renderLoom(root, world, ui, send, tooltip);
    } else if (b.id === 'lm-mend') { send({ type: 'loomMend', ids: ui.mend.slice() }); ui.mend = []; }
    else if (b.id === 'lm-mend-clear') { ui.mend = []; renderLoom(root, world, ui, send, tooltip); }
    else if (b.id === 'lm-bulk') {
      const top = Number(root.querySelector('#lm-bulk-r').value);
      const ids = sorted.filter((t) => t.r <= top && !woven.has(t.id) && !t.lock && !keepR.has(t.r)).map((t) => t.id); // (1.13.8) never a rarity ticked under Never unravel
      if (ids.length) send({ type: 'loomUnravel', ids });
    }
  };
}
