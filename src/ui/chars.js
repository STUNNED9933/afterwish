import { flameStep } from './emberroad.js'; // (2.38.0)
import { turntable } from './turntable.js';
// (15 December 2026) Character select and creation, as MapleStory's. Ko Ko: "we don't have the typical character selection
// screen like maplestory. I think it will be very benefitial to have 1"; "players should choose their subclass before
// entering the game (just like maple), with a dedicated characters page with some animation (breathing but still
// posing)"; "as much as possible please just follow maple".
//
// Select: portrait roster, equipped hero on stage, level, job and stats alongside Start.
// Create: the twelve subclasses along the bottom, the chosen one large and breathing, a card with what it is and how it
// plays, and Create Character, which asks for its name (fixed once made).
import { CLASSES } from '../sim/classes.js';
import { SPECS } from '../sim/talents.js';
import { CHAR_SLOTS, NAME_RX, isClassName } from '../sim/chars.js';

const esc = (t) => String(t ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const CLASS_ORDER = ['warrior', 'archer', 'rogue', 'mage'];
const SPEC_ORDER = CLASS_ORDER.flatMap((c) => Object.keys(SPECS).filter((s) => SPECS[s].cls === c));
const AP_NAMES = { str: 'STR', dex: 'DEX', int: 'INT', luk: 'LUK' };

// (19 Dec) One shared stage, one hero at a time. Keep the list mounted while
// selecting so scroll, keyboard focus and double-click all survive a change.
const statPaths = {
  str: 'M4 20l5-5m-3-3 6 6M8 14 17 3l4-1-1 5-10 9M3 18l3 3',
  dex: 'M3 21 21 3m-6 0h6v6M4 5q13 2 15 15L4 5Zm0 0L2 3m17 17 2 2',
  int: 'M12 2 4 10l8 12 8-12-8-8Zm0 0-3 8 3 12 3-12-3-8ZM4 10h16',
  luk: 'M12 12C-1 12 2 1 8 5c-3-6 7-6 4 7Zm0 0c0-13 11-10 7-4 6-3 6 7-7 4Zm0 0c13 0 10 11 4 7 3 6-7 6-4-7Zm0 0C12 25 1 22 5 16c-6 3-6-7 7-4Z',
};
const icon = path => `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linejoin="round" stroke-linecap="round"><path d="${path}"/></svg>`;
export function renderSelect(root, chars, opts) {
  const slots = opts.slots || CHAR_SLOTS;
  let selected = chars.find(c => c.key === opts.selected) || chars[0];
  const name = c => esc(c.name || CLASSES[c.cls].name);
  const job = c => esc(SPECS[c.spec]?.name || CLASSES[c.cls].name);
  const portrait = c => `portraits/class/${esc(c.spec || c.path || c.cls)}.webp`;
  const rows = chars.map(c => `<button type="button" class="ch-stand${c.burning && c.level < 150 ? ' burns' : ''}" data-key="${esc(c.key)}">
    <img src="${portrait(c)}" alt="" draggable="false">
    <span class="ch-tag"><strong>${name(c)}</strong><small>${job(c)}</small></span>
    <span class="ch-lv">Lv. ${Number(c.level) || 1}</span>
  </button>`).join('');
  const full = chars.length >= slots;
  root.innerHTML = `<div class="ch-bg" aria-hidden="true"></div>
    <header class="ch-head">
      <button class="ch-back" type="button">${icon('M20 12H4m7-7-7 7 7 7')}Back</button>
      <h2>Select a character</h2>
      <span class="ch-world">${icon('M12 22S4 14 4 9a8 8 0 1 1 16 0c0 5-8 13-8 13ZM9 9a3 3 0 1 0 6 0 3 3 0 1 0-6 0')}${esc(opts.world)}</span>
    </header>
    <div class="ch-layout">
      <nav class="ch-roster" aria-label="Characters">
        <div class="ch-roster-head">Characters <span class="ch-slots" aria-label="Character slots"><b>${chars.length}</b> / ${slots}</span></div>
        <div class="ch-list">${rows}</div>
        <button type="button" class="ch-create"${full ? ' disabled' : ''}>${full ? 'All slots filled' : icon('M12 4v16M4 12h16') + 'Create character'}</button>
      </nav>
      <div class="ch-stage">
        <div class="ch-plinth" aria-hidden="true"><i></i></div>
        <div class="ch-fig"></div>
        <span class="ch-turn">Drag to rotate</span>
      </div>
      <aside class="ch-panel">
        <div class="ch-details" aria-live="polite"></div>
        <button class="ch-start" type="button">Start ${icon('M4 12h16m-7-7 7 7-7 7')}</button>
        ${opts.hint ? `<p class="ch-hint">${esc(opts.hint)}</p>` : ''}
        ${opts.mode === 'offline' ? '<button type="button" class="ch-delete">Delete character</button>' : ''}
      </aside>
    </div>`;
  const stage = root.querySelector('.ch-stage'), list = root.querySelector('.ch-list');
  const buttons = [...list.querySelectorAll('button')];
  let turn = -.26;
  function show() {
    if (selected) opts.onShow(selected, stage, turn);
  }
  const resetTurn = turntable(stage,turn,value=>{ turn=value; show(); });
  function choose(c, initial = false) {
    selected = c;
    root.querySelector('.ch-panel').hidden = !c;
    stage.hidden = !c;
    if (!c) return;
    turn = -.26;
    resetTurn();
    for (const b of buttons) {
      const active = b.dataset.key === c.key;
      b.classList.toggle('on', active);
      b.setAttribute('aria-pressed', String(active));
      if (active) b.scrollIntoView({ block: 'nearest' });
    }
    const path = !c.spec && SPECS[c.path] ? `<p class="ch-path">${esc(SPECS[c.path].name)} path</p>` : '';
    const stats = c.ap ? Object.keys(AP_NAMES).map(k => `<div><dt>${icon(statPaths[k])}${AP_NAMES[k]}</dt><dd>${Number(c.ap[k] || 0).toLocaleString()}</dd></div>`).join('') : '';
    root.querySelector('.ch-details').innerHTML = `<div class="ch-level">Level ${Number(c.level) || 1}</div>
      <h3>${name(c)}</h3><div class="ch-job">${job(c)}</div>${path}
      ${stats ? `<dl class="ch-stats">${stats}</dl>` : ''}`;
    // A twelve-letter name can be much wider in capitals. Fit the actual
    // lettering to the panel while keeping the short names large.
    const title = root.querySelector('.ch-details h3');
    if (title.scrollWidth > title.clientWidth) {
      title.style.fontSize = Math.floor(parseFloat(getComputedStyle(title).fontSize) * title.clientWidth / title.scrollWidth) + 'px';
    }
    stage.querySelector('.ch-fig').innerHTML = `<img src="${portrait(c)}" alt="" draggable="false">`;
    if (!initial) opts.onPick(c.key);
    show();
  }
  buttons.forEach((b, i) => {
    b.onclick = () => choose(chars[i]);
    b.ondblclick = () => opts.onStart(chars[i].key);
    b.onkeydown = e => {
      const next = i + (e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : 0);
      if (next === i || !buttons[next]) return;
      e.preventDefault();
      buttons[next].focus();
      choose(chars[next]);
    };
  });
  root.querySelector('.ch-start').onclick = () => selected && opts.onStart(selected.key);
  root.querySelector('.ch-create').onclick = opts.onCreate;
  const del = root.querySelector('.ch-delete');
  if (del) del.onclick = () => selected && opts.onDelete(selected.key);
  root.querySelector('.ch-back').onclick = opts.onBack;
  choose(selected, true);
}

/**
 * The creation page. opts: { taken: Set of subclasses already made, pick, ratings, accents, onPick(spec), onMake(spec, name),
 * onBack() }.
 */
export function renderMake(root, opts) {
  const pick = SPECS[opts.pick] ? opts.pick : SPEC_ORDER.find((s) => !opts.taken.has(s)) || SPEC_ORDER[0];
  const S = SPECS[pick], R = opts.ratings[pick], acc = opts.accents[pick] || '#e0b040', taken = opts.taken.has(pick);
  // (2.20.4) Ko Ko, 22 December 2026: "the character creation UI could look much better rather than it is currently"
  // (with MapleStory's class pages beside it). The painting fills the right of the page and melts into it (it was a
  // hard-edged rectangle), the card says what the path is in a ribbon, a name, five ratings as pips and its first three
  // skills, the twelve stand along the whole foot of the page, and everything is sized from the window (on a wide
  // monitor the page was a small card in a corner). The left and right keys step through the twelve.
  const RATES = [['dmg', 'Damage'], ['area', 'Area'], ['def', 'Defence'], ['mob', 'Mobility'], ['diff', 'Difficulty']];
  const bars = R ? RATES.filter(([k]) => R[k] != null).map(([k, l]) => `<div class="cm-rate"><span>${l}</span><i style="--v:${R[k]}" role="img" aria-label="${R[k]} of 5"></i></div>`).join('') : '';
  const kit = S.kit ? ['q', 'w', 'r'].map((k) => S.kit[k]).filter((a) => a && a.name && a.icon) : [];
  const skills = kit.length ? `<div class="cm-skills"><h3>First skills</h3><div>${kit.map((a) => `<figure title="${esc(a.desc || '')}"><img src="icons/${esc(a.icon)}.webp" alt="" draggable="false"><figcaption>${esc(a.name)}</figcaption></figure>`).join('')}</div></div>` : '';
  const strip = CLASS_ORDER.map((c) => `<div class="cm-group${S.cls === c ? ' on' : ''}"><small>${esc(CLASSES[c].name)}</small>${SPEC_ORDER.filter((s) => SPECS[s].cls === c).map((s) => `<button type="button" class="cm-thumb${s === pick ? ' on' : ''}${opts.taken.has(s) ? ' made' : ''}" data-spec="${s}" data-sfx="none" aria-pressed="${s === pick}" style="--sc:${opts.accents[s] || '#e0b040'}"><img src="portraits/class/${s}.webp" alt="" draggable="false"><b>${esc(SPECS[s].name)}</b>${opts.taken.has(s) ? '<em>Made</em>' : ''}</button>`).join('')}</div>`).join('');
  root.style.setProperty('--sc', acc);
  root.innerHTML = `<div class="ch-bg cm-bg" aria-hidden="true"></div>
    <div class="cm-art" aria-hidden="true"><img src="portraits/class/large/${pick}.webp" alt="" draggable="false"></div>
    <header class="cm-head">
      <button type="button" class="cm-back">${icon('M20 12H4m7-7-7 7 7 7')}Back</button>
      <h1>${opts.onGuest ? 'Pick a path to try' : 'Create a character'}</h1>
      <ol class="cm-steps${opts.onGuest ? ' hidden' : ''}" aria-label="The steps"><li class="on" aria-current="step">Path</li><li>Look</li><li>Name</li>${opts.flame ? '<li>Burning</li>' : ''}</ol>
      ${opts.onFind ? '<button type="button" class="cm-find">Not sure? Find your main</button>' : ''}
    </header>
    <article class="cm-card">
      <span class="cm-cls">${esc(CLASSES[S.cls].name)}</span>
      <h2>${esc(S.name)}</h2>
      <p class="cm-role">${esc(CLASSES[S.cls].role || '')}</p>
      <p class="cm-blurb">${esc(S.blurb || '')}</p>
      <div class="cm-rates">${bars}</div>
      ${skills}
      <p class="cm-note">${/^[aeiou]/i.test(CLASSES[S.cls].name) ? 'An' : 'A'} ${esc(CLASSES[S.cls].name)} until level 30, then your instructor's trial makes you a ${esc(S.name)}.</p>
      ${opts.onGuest ? '<p class="cm-note">Nothing is final: you can pick again when you sign in.</p>' : ''}
      ${opts.burning && !opts.onGuest ? `<p class="cm-burn" title="${esc(opts.burning)}">${esc(opts.burnShort || opts.burning)}</p>` : ''}
      <button type="button" class="cm-make"${taken ? ' disabled' : ''}>${taken ? 'Already made' : (opts.onGuest ? 'Play as ' : 'Choose ') + esc(S.name)}</button>
    </article>
    <nav class="cm-strip" aria-label="The twelve paths">${strip}</nav>
    <form class="cm-name hidden"><p>Name your ${esc(S.name)}. It cannot be changed later.</p><input maxlength="12" autocomplete="off" spellcheck="false" placeholder="Name" /><small>2 to 12 letters or numbers, _ between if you like (no spaces).</small><div><button type="button" class="ghost cm-cancel">Back</button><button type="submit" class="cm-ok">Create</button></div></form>`;
  // the keys: left and right step through the twelve (the one chosen keeps the focus, so they work at once)
  const nav = root.querySelector('.cm-strip');
  nav.addEventListener('keydown', (e) => {
    const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    if (!d) return;
    e.preventDefault();
    opts.onPick(SPEC_ORDER[(SPEC_ORDER.indexOf(pick) + d + SPEC_ORDER.length) % SPEC_ORDER.length]);
  });
  const at = document.activeElement;
  if (!at || at === document.body || root.contains(at) || !at.isConnected) { const on = nav.querySelector('.cm-thumb.on'); if (on) on.focus({ preventScroll: true }); }
  for (const b of root.querySelectorAll('.cm-thumb')) b.addEventListener('click', () => opts.onPick(b.dataset.spec));
  root.querySelector('.cm-back').addEventListener('click', () => opts.onBack());
  const find = root.querySelector('.cm-find'); if (find) find.addEventListener('click', () => opts.onFind()); // (2.16.8) Find your main
  const form = root.querySelector('.cm-name'), input = form.querySelector('input');
  // (2.38.0) a visitor with no account: the path alone, then straight into play; the look, the name and the rest once they stay
  root.querySelector('.cm-make').addEventListener('click', () => (opts.onGuest ? opts.onGuest(pick) : opts.onCustomize(S.cls, S.name, form)));
  // (15 Dec) every character's name its own: the server says whether a name is free (as it is typed, and again on
  // Create), and the page says so when it is taken
  const hint = form.querySelector('small'), plain = hint.textContent;
  const say = (text, bad) => { hint.textContent = text || plain; form.classList.toggle('bad', !!bad); form.classList.toggle('taken', !!bad && !!text); };
  const ask = async (name) => {
    if (isClassName(name)) return { free: false, reason: `"${name}" can't be used as a name. Choose another.` };
    return opts.check ? opts.check(name) : { free: true };
  };
  let typed = 0;
  input.addEventListener('input', () => {
    const name = input.value.trim().replace(/\s+/g, ' '), n = ++typed;
    say('', false);
    if (!NAME_RX.test(name)) return;
    setTimeout(async () => { if (n !== typed) return; const r = await ask(name); if (n === typed && !r.free) say(r.reason, true); }, 350);
  });
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = input.value.trim().replace(/\s+/g, ' ');
    if (!NAME_RX.test(name)) { say('', true); input.focus(); return; }
    const go = form.querySelector('button[type="submit"]');
    go.disabled = true;
    const r = await ask(name);
    go.disabled = false;
    if (!r.free) { say(r.reason, true); input.focus(); return; }
    if (!(form.isConnected && !form.classList.contains('hidden') && name === input.value.trim())) return;
    if (!opts.flame) return opts.onMake(pick, name);
    // (2.38.0) while a Burning is on, one more step: whether this one burns
    form.classList.add('hidden');
    flameStep(form.parentElement, opts.flame, name, (burn) => { form.classList.remove('hidden'); opts.onMake(pick, name, burn); }, () => { form.classList.remove('hidden'); input.focus(); });
  });
  return S.cls;
}
