// (1.105) The tester's panel: offline only. Ko Ko, 13 December 2026: "I would like to make a better testing environment
// for myself and maybe testers for this game. Currently i keep deleting offline characters and starting over from
// fresh to view the opening. I also need to do every quest many times which i feel is time inefficient." He chose: just
// him, offline; replay the opening, jump through quests, set the hero, snapshots.
//
// F8 opens it in offline play (never online, never in a Weekly Echo, the Practice Yard or a party). Anything it changes
// marks the hero `testHero` (shown in the panel; the server refuses such a save), so a hero made here never passes for a
// real one. The opening replay is a preview: nothing of it is kept, and you come back to the hero you left.
//
// `ctx` comes from main.js: world(), allowed(), persist(), restart({ save, cls, account }), previewOpening(),
// account(), storeAccount(a), toast(text).
import { QUESTS, NPCS } from '../sim/story.js';
import { CLASSES, CLASS_IDS } from '../sim/classes.js';
import { SPECS } from '../sim/talents.js';
import { rollItem, RARITIES, SLOTS } from '../sim/items.js';
import { expToNext } from '../sim/defs.js';
import { CONFIG } from '../config.js';
import { expMult } from '../sim/rebirth.js';

const SNAP_KEY = 'afterwish-tester-snaps-v1';
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

/** Snapshots in this browser: { name: { cls, at, save, account } }. */
export function loadSnaps() {
  try { const o = JSON.parse(localStorage.getItem(SNAP_KEY) || '{}'); return o && typeof o === 'object' ? o : {}; } catch { return {}; }
}
function storeSnaps(o) {
  try { localStorage.setItem(SNAP_KEY, JSON.stringify(o)); return true; } catch { return false; }
}

/** The story's quests (main, and the chapters' own), in order: each after the one it follows, the roots by level. */
export function mainChain() {
  const ids = Object.keys(QUESTS).filter((id) => QUESTS[id].cat === 'main' || QUESTS[id].cat === 'story');
  const set = new Set(ids), kids = {};
  for (const id of ids) { const a = QUESTS[id].after; if (a && set.has(a)) (kids[a] = kids[a] || []).push(id); }
  const roots = ids.filter((id) => !(QUESTS[id].after && set.has(QUESTS[id].after))).sort((a, b) => (QUESTS[a].level || 0) - (QUESTS[b].level || 0));
  const out = [], seen = new Set();
  const walk = (id) => { if (seen.has(id)) return; seen.add(id); out.push(id); for (const k of (kids[id] || []).sort((a, b) => (QUESTS[a].level || 0) - (QUESTS[b].level || 0))) walk(k); };
  for (const r of roots) walk(r);
  return out;
}

/** The quest tools, on a world (pure enough to test). */
export const questTools = {
  /** Not taken: as if never offered. */
  reset(w, id) { delete w.player.quests[id]; },
  /** Taken, nothing done. */
  start(w, id) { w.player.quests[id] = { s: 'active', n: 0, t: 0 }; },
  /** Its conditions met: hand it in at its giver as usual (rewards and all). */
  ready(w, id) { const need = w.questNeed(QUESTS[id]); w.player.quests[id] = { s: 'ready', n: need, t: 99 }; },
  /** Done, without its reward. */
  done(w, id) { w.player.quests[id] = { s: 'done', n: 1 }; },
  /** The story up to this quest done (no rewards), this one not yet taken. */
  storyTo(w, id) {
    const chain = mainChain(), at = chain.indexOf(id);
    if (at < 0) return 0;
    for (let i = 0; i < chain.length; i++) {
      if (i < at) w.player.quests[chain[i]] = { s: 'done', n: 1 };
      else delete w.player.quests[chain[i]];
    }
    return at;
  },
};

/** The hero tools. */
export const heroTools = {
  /** To this level: up through the EXP as earned (milestones and all); down, set straight. */
  level(w, L) {
    const p = w.player;
    L = Math.max(1, Math.min(CONFIG.MAX_LEVEL, Math.floor(L) || 1));
    if (L < p.level) { p.level = L; p.exp = 0; w.recalcStats(); p.hp = p.stats.maxHp; return p.level; }
    let guard = 0;
    const mult = expMult(p.rebirth, p.acctRebirths) * (1 + (w.masteryExp ? w.masteryExp() : 0)); // gainExp's own multipliers, taken back out
    while (p.level < L && guard++ < 400) w.gainExp((Math.max(1, expToNext(p.level) - (p.exp || 0)) + 1) / mult);
    p.hp = p.stats.maxHp;
    return p.level;
  },
  /** A full set of gear at the hero's level, of this rarity (worn; what was worn goes to the bag if there is room). */
  gear(w, rarity) {
    const p = w.player;
    let s = (Date.now() & 0xffff) + 7;
    const rng = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
    for (const slot of SLOTS) {
      // (2.14.1) a piece's rarity is read from its flames, and about one roll in forty comes out a step under: rolled again
      // (the deploy's tests failed on it now and then)
      let it = null;
      for (let k = 0; k < 30 && !(it && it.rarity === rarity); k++) it = rollItem(rng, p.level, { minRarity: rarity, weights: RARITIES.map((_, i) => (i === rarity ? 1 : 0)), slot, cls: w.cls });
      p.equipped[slot] = it;
    }
    w.recalcStats();
    p.hp = p.stats.maxHp;
  },
  gold(w, n) { w.player.gold = Math.max(0, (w.player.gold || 0) + n); },
  potions(w) { w.giveUse && (w.giveUse(w.player.level >= 70 ? 'hp4' : w.player.level >= 45 ? 'hp3' : w.player.level >= 20 ? 'hp2' : 'hp1', 50), w.giveUse(w.player.level >= 70 ? 'mp4' : w.player.level >= 45 ? 'mp3' : w.player.level >= 20 ? 'mp2' : 'mp1', 50)); },
  /** The jobs a hero of this level has, all passed (the First at 10, the Second and a subclass at 30, the Third at 60). */
  jobs(w, spec) {
    const p = w.player;
    if (p.level >= 10) p.job1 = true;
    if (p.level >= CONFIG.SPEC_LEVEL) {
      p.job2 = true;
      if (spec && SPECS[spec] && SPECS[spec].cls === w.cls && p.spec !== spec) { w.command({ type: 'chooseSpec', id: spec }); w.runCommands(); }
    }
    if (p.level >= 60) p.job3 = true;
    w.recalcStats();
  },
  /** Every skill rank the hero's points allow. */
  ranks(w) { for (let i = 0; i < 400; i++) for (const k of ['q', 'w', 'e', 'r', 'z', 'x', 'c']) if (w.player.skillPoints > 0) { w.command({ type: 'rankUp', slot: k }); w.runCommands(); } },
  heal(w) { const p = w.player; p.hp = p.stats.maxHp; p.mp = p.stats.maxMp || 0; for (const k in p.cd) p.cd[k] = 0; },
};

/** Build the panel once; open() fills it from the world as it is. */
export function createTester(ctx) {
  let box = null, tab = 'story';
  const mark = () => { const w = ctx.world(); if (w && w.player) w.player.testHero = true; };
  const act = (fn, msg) => { const w = ctx.world(); if (!w || !ctx.allowed()) return; mark(); fn(w); ctx.persist(); if (msg) ctx.toast(msg); render(); };

  function build() {
    box = document.createElement('div');
    box.id = 'tester';
    box.className = 'hidden';
    box.dataset.esc = '1';
    box.innerHTML = `<div class="ts-card" role="dialog" aria-labelledby="ts-title">
      <button type="button" class="ts-x" aria-label="Close">&times;</button>
      <h2 id="ts-title">Tester tools</h2>
      <p class="ts-sub">Offline only. Anything here marks this hero as a test hero, which the server will not take.</p>
      <div class="ts-tabs" role="tablist">
        <button type="button" data-tab="story" role="tab">Story &amp; quests</button>
        <button type="button" data-tab="hero" role="tab">Hero</button>
        <button type="button" data-tab="snaps" role="tab">Snapshots</button>
      </div>
      <div class="ts-body"></div>
    </div>`;
    box.addEventListener('mousedown', (e) => { if (e.target === box) close(); });
    box.querySelector('.ts-x').addEventListener('click', close);
    for (const b of box.querySelectorAll('.ts-tabs button')) b.addEventListener('click', () => { tab = b.dataset.tab; render(); });
    box.addEventListener('keydown', (e) => e.stopPropagation()); // typing in a field never moves the hero
    document.body.appendChild(box);
  }

  function render() {
    if (!box) return;
    const w = ctx.world(), p = w && w.player;
    for (const b of box.querySelectorAll('.ts-tabs button')) b.setAttribute('aria-selected', String(b.dataset.tab === tab));
    const body = box.querySelector('.ts-body');
    if (!p || !ctx.allowed()) { body.innerHTML = '<p>Only in offline play, out in the world (not online, not in a Weekly Echo, the Practice Yard or a party).</p>'; return; }
    if (tab === 'story') renderStory(body, w);
    else if (tab === 'hero') renderHero(body, w);
    else renderSnaps(body, w);
  }

  function renderStory(body, w) {
    const p = w.player, chain = mainChain();
    const stateOf = (id) => (p.quests[id] ? p.quests[id].s : 'not taken');
    body.innerHTML = `
      <section><h3>The opening</h3><p>Play it again as a new player sees it. Nothing of it is kept: when it ends (or you leave), you are back with this hero.</p>
        <button type="button" class="ts-btn" data-do="opening">Replay the opening</button></section>
      <section><h3>Jump in the main story</h3><p>Every main quest before the one you pick is marked done (no rewards); that one and every one after it are not taken yet.</p>
        <div class="ts-row"><select id="ts-story">${chain.map((id, i) => `<option value="${id}">${i + 1}. ${esc(QUESTS[id].name)}</option>`).join('')}</select>
        <button type="button" class="ts-btn" data-do="storyTo">Jump here</button></div></section>
      <section><h3>Any quest</h3>
        <div class="ts-row"><input id="ts-qfind" type="search" placeholder="Find a quest by name or giver" autocomplete="off"></div>
        <ul class="ts-quests" id="ts-qlist"></ul></section>`;
    const list = body.querySelector('#ts-qlist'), find = body.querySelector('#ts-qfind');
    const fill = () => {
      const q = find.value.trim().toLowerCase();
      const ids = Object.keys(QUESTS).filter((id) => !q || QUESTS[id].name.toLowerCase().includes(q) || (NPCS[QUESTS[id].giver] && NPCS[QUESTS[id].giver].name.toLowerCase().includes(q))).slice(0, 60);
      list.innerHTML = ids.map((id) => `<li><span class="ts-qname">${esc(QUESTS[id].name)}<small>${esc(NPCS[QUESTS[id].giver] ? NPCS[QUESTS[id].giver].name : '')} &middot; ${esc(QUESTS[id].cat || 'side')} &middot; <b>${esc(stateOf(id))}</b></small></span>
        <span class="ts-qbtns"><button type="button" data-q="start" data-id="${id}">Take</button><button type="button" data-q="ready" data-id="${id}" title="Conditions met: hand it in at its giver for the reward">Ready</button><button type="button" data-q="done" data-id="${id}" title="Done, without its reward">Done</button><button type="button" data-q="reset" data-id="${id}" title="As if never offered">Reset</button></span></li>`).join('') || '<li>No quest by that name.</li>';
    };
    find.addEventListener('input', fill);
    fill();
    list.addEventListener('click', (e) => {
      const b = e.target.closest('button[data-q]');
      if (!b) return;
      act((w2) => questTools[b.dataset.q](w2, b.dataset.id), `${QUESTS[b.dataset.id].name}: ${b.textContent.toLowerCase()}`);
    });
    body.querySelector('[data-do="opening"]').addEventListener('click', () => { close(); ctx.previewOpening(); });
    body.querySelector('[data-do="storyTo"]').addEventListener('click', () => { const id = body.querySelector('#ts-story').value; act((w2) => questTools.storyTo(w2, id), `The story is at ${QUESTS[id].name}.`); });
  }

  function renderHero(body, w) {
    const p = w.player, specs = Object.keys(SPECS).filter((s) => SPECS[s].cls === w.cls);
    body.innerHTML = `
      <p class="ts-now">${esc(CLASSES[w.cls].name)}${p.spec ? ' &middot; ' + esc(SPECS[p.spec].name) : ''} &middot; level ${p.level} &middot; ${Math.round(p.gold || 0).toLocaleString('en-US')} gold${p.testHero ? ' &middot; <b class="ts-mark">test hero</b>' : ''}</p>
      <section><h3>Level</h3><div class="ts-row"><input id="ts-level" type="number" min="1" max="${CONFIG.MAX_LEVEL}" value="${p.level}"><button type="button" class="ts-btn" data-do="level">Set level</button></div>
        <p class="ts-note">Going up earns the EXP, so milestones and skill points come as they would. Going down only sets the number.</p></section>
      <section><h3>Jobs and subclass</h3><div class="ts-row"><select id="ts-spec"><option value="">Keep as is</option>${specs.map((s) => `<option value="${s}"${p.spec === s ? ' selected' : ''}>${esc(SPECS[s].name)}</option>`).join('')}</select>
        <button type="button" class="ts-btn" data-do="jobs">Pass the jobs for this level</button></div></section>
      <section><h3>Gear and things</h3><div class="ts-row"><select id="ts-rar">${RARITIES.map((r, i) => `<option value="${i}"${i === 3 ? ' selected' : ''}>${esc(r.name)}</option>`).join('')}</select>
        <button type="button" class="ts-btn" data-do="gear">A full set at this level</button></div>
        <div class="ts-row"><button type="button" class="ts-btn" data-do="gold">+100,000 gold</button><button type="button" class="ts-btn" data-do="potions">+50 health and mana potions</button><button type="button" class="ts-btn" data-do="ranks">Spend skill points</button><button type="button" class="ts-btn" data-do="heal">Full health, mana, cooldowns</button></div></section>`;
    const on = (k, fn, msg) => body.querySelector(`[data-do="${k}"]`).addEventListener('click', () => act(fn, msg));
    on('level', (w2) => heroTools.level(w2, Number(body.querySelector('#ts-level').value)), 'Level set.');
    on('jobs', (w2) => heroTools.jobs(w2, body.querySelector('#ts-spec').value), 'Jobs passed.');
    on('gear', (w2) => heroTools.gear(w2, Number(body.querySelector('#ts-rar').value)), 'A new set is on.');
    on('gold', (w2) => heroTools.gold(w2, 100000), '+100,000 gold.');
    on('potions', (w2) => heroTools.potions(w2), 'Potions in the Use tab.');
    on('ranks', (w2) => heroTools.ranks(w2), 'Skill points spent.');
    on('heal', (w2) => heroTools.heal(w2), 'Full again.');
  }

  function renderSnaps(body, w) {
    const snaps = loadSnaps(), names = Object.keys(snaps).sort((a, b) => snaps[b].at - snaps[a].at);
    body.innerHTML = `
      <section><h3>Save this moment</h3><p>The hero as it is now, and the account's gold and Wishkeep with it. Restore it to try the same thing again.</p>
        <div class="ts-row"><input id="ts-sname" type="text" maxlength="40" placeholder="A name, like Before Vesper"><button type="button" class="ts-btn" data-do="snap">Save snapshot</button></div></section>
      <section><h3>Snapshots in this browser</h3><ul class="ts-snaps">${names.map((n) => { const s = snaps[n]; return `<li><span>${esc(n)}<small>${esc(CLASSES[s.cls] ? CLASSES[s.cls].name : s.cls)} &middot; level ${s.save && s.save.level} &middot; ${new Date(s.at).toLocaleString()}</small></span><span class="ts-qbtns"><button type="button" data-s="load" data-n="${esc(n)}">Restore</button><button type="button" data-s="copy" data-n="${esc(n)}">Copy code</button><button type="button" data-s="del" data-n="${esc(n)}">Delete</button></span></li>`; }).join('') || '<li>None yet.</li>'}</ul></section>
      <section><h3>From a code</h3><div class="ts-row"><input id="ts-code" type="text" placeholder="Paste a snapshot code"><button type="button" class="ts-btn" data-do="paste">Restore from code</button></div></section>`;
    body.querySelector('[data-do="snap"]').addEventListener('click', () => {
      const name = body.querySelector('#ts-sname').value.trim() || `Level ${w.player.level} ${new Date().toLocaleTimeString()}`;
      ctx.persist();
      const all = loadSnaps();
      all[name] = { cls: w.cls, at: Date.now(), save: w.toSave(), account: JSON.parse(JSON.stringify(ctx.account())) };
      ctx.toast(storeSnaps(all) ? `Saved: ${name}.` : 'This browser would not keep it (it is full, or a private window).');
      render();
    });
    const restore = (s) => {
      if (!s || !s.save || !CLASSES[s.cls]) return ctx.toast('That snapshot could not be read.');
      close();
      ctx.restart({ save: Object.assign({}, s.save, { testHero: true }), cls: s.cls, account: s.account });
      ctx.toast('Snapshot restored.');
    };
    body.querySelector('.ts-snaps').addEventListener('click', (e) => {
      const b = e.target.closest('button[data-s]');
      if (!b) return;
      const all = loadSnaps(), s = all[b.dataset.n];
      if (b.dataset.s === 'load') restore(s);
      else if (b.dataset.s === 'del') { delete all[b.dataset.n]; storeSnaps(all); render(); }
      else if (b.dataset.s === 'copy') { const code = btoa(unescape(encodeURIComponent(JSON.stringify(s)))); navigator.clipboard && navigator.clipboard.writeText(code).then(() => ctx.toast('Code copied.'), () => ctx.toast('Could not copy here.')); }
    });
    body.querySelector('[data-do="paste"]').addEventListener('click', () => {
      try { restore(JSON.parse(decodeURIComponent(escape(atob(body.querySelector('#ts-code').value.trim()))))); } catch { ctx.toast('That code could not be read.'); }
    });
  }

  function open() { if (!box) build(); box.classList.remove('hidden'); render(); }
  function close() { if (box) box.classList.add('hidden'); }
  function toggle() { if (box && !box.classList.contains('hidden')) close(); else open(); }
  return { open, close, toggle, render };
}

export { CLASS_IDS };
