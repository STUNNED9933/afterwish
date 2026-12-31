import { an } from '../sim/an.js';
import { flameStep } from './emberroad.js'; // (2.38.0)
import { playEntry, warmEntry } from './pathentry.js';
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
const CLASS_ORDER = ['warrior', 'archer', 'rogue', 'mage', 'mender'].filter((c) => CLASSES[c]);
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
        <button type="button" class="ch-delete">${icon('M4 7h16M9.5 7V4.5h5V7M6 7l1 13h10l1-13M10 11v5.5M14 11v5.5')}Delete character</button>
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
 * The creation page. opts: { taken: Set of paths with as many characters as there may be (sim/chars.js PATH_MOST), have: { path: 'Name, level 12' } of those with one, pick, ratings, accents, onPick(spec), onMake(spec, name),
 * onBack() }.
 */
export function renderMake(root, opts) {
  const pick = SPECS[opts.pick] ? opts.pick : SPEC_ORDER.find((s) => !opts.taken.has(s) && !(opts.have && opts.have[s])) || SPEC_ORDER.find((s) => !opts.taken.has(s)) || SPEC_ORDER[0];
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
  const strip = CLASS_ORDER.map((c) => `<div class="cm-group${S.cls === c ? ' on' : ''}"><small>${esc(CLASSES[c].name)}</small>${SPEC_ORDER.filter((s) => SPECS[s].cls === c).map((s) => `<button type="button" class="cm-thumb${s === pick ? ' on' : ''}${opts.taken.has(s) ? ' made' : ''}" data-spec="${s}" data-sfx="none" aria-pressed="${s === pick}" style="--sc:${opts.accents[s] || '#e0b040'}"><img src="portraits/class/${s}.webp" alt="" draggable="false"><b>${esc(SPECS[s].name)}</b>${opts.have && opts.have[s] ? `<em class="${opts.taken.has(s) ? 'full' : 'one'}" title="${opts.taken.has(s) ? 'You have two of these' : 'You have one of these'}">${opts.taken.has(s) ? '2 of 2' : 'Yours'}</em>` : ''}</button>`).join('')}</div>`).join('');
  root.style.setProperty('--sc', acc);
  // (2.50.0) Ko Ko: "the character creation selection is not satisfying to click". A click threw the whole page away and drew it again, so nothing could answer it:
  // now the page stays, the thumb sinks and springs up lit, the old painting is cut off and the new one lands, its name behind it, the ratings run up, and the
  // air is the path's own (embers, petals, snow: cmMotes). The way in is a moment too (cm-go).
  const html = `<div class="ch-bg cm-bg" aria-hidden="true"><i${HOME.has(pick) ? ' class="whole"' : ''} style="background-image:url(art/${HOME.has(pick) ? `home_${pick}` : `land_${LAND[pick]}`}.webp)"></i></div>
    <canvas class="cm-motes" aria-hidden="true"></canvas>
    <div class="cm-art${HOME.has(pick) ? ' whole' : ''}" aria-hidden="true"><img src="portraits/class/large/${pick}.webp" alt="" draggable="false"></div>
    <div class="cm-fx" aria-hidden="true"></div>
    <button type="button" class="cm-play" aria-label="${esc(S.name)}, played. Click to see it larger"><video src="art/clip_${pick}.mp4" autoplay muted loop playsinline></video><span>In play</span></button>
    <header class="cm-head">
      <button type="button" class="cm-back">${icon('M20 12H4m7-7-7 7 7 7')}Back</button>
      <h1>${opts.onGuest ? 'Pick a path to try' : 'Create a character'}</h1>
      <ol class="cm-steps${opts.onGuest ? ' hidden' : ''}" aria-label="The steps"><li class="on" aria-current="step">Path</li><li>Look</li><li>Name</li>${opts.flame ? '<li>Burning</li>' : ''}</ol>
      ${opts.onFind ? '<button type="button" class="cm-find">Not sure? Find your main</button>' : ''}
    </header>
    <article class="cm-card">
      <span class="cm-cls">${esc(CLASSES[S.cls].name)}</span>
      <h2>${esc(S.name)}</h2>
      <p class="cm-role">${esc(pick === 'dawnwing' ? 'Melee · mends as it fights' : CLASSES[S.cls].role || '')}</p>
      <p class="cm-blurb">${esc(S.blurb || '')}</p>
      <div class="cm-rates">${bars}</div>
      ${skills}
      <p class="cm-note">${/^[aeiou]/i.test(CLASSES[S.cls].name) ? 'An' : 'A'} ${esc(CLASSES[S.cls].name)} until level 30, then your instructor's trial makes you ${an(esc(S.name))}.</p>
      ${opts.have && opts.have[pick] && !opts.onGuest ? `<p class="cm-note"><b>You have ${taken ? 'two' : 'one'}:</b> ${esc(opts.have[pick])}.${taken ? '' : ' You can make one more. Its Shared Skill is the same one.'}</p>` : ''}
      ${opts.onGuest ? '<p class="cm-note">Nothing is final: you can pick again when you sign in.</p>' : ''}
      ${opts.burning && !opts.onGuest ? `<p class="cm-burn" title="${esc(opts.burning)}">${esc(opts.burnShort || opts.burning)}</p>` : ''}
      <button type="button" class="cm-make"${taken ? ' disabled' : ''}>${taken ? 'Two already made' : (opts.onGuest ? 'Play as ' : 'Choose ') + esc(S.name)}</button>${opts.onGuest && opts.onGuestLook ? '\n      <button type="button" class="cm-look">Choose a look first</button>' : ''}
    </article>
    <nav class="cm-strip" aria-label="The fifteen paths">${strip}</nav>
    <form class="cm-name hidden"><p>Name your ${esc(S.name)}. It cannot be changed later.</p><input maxlength="12" autocomplete="off" spellcheck="false" placeholder="Name" /><small>2 to 12 letters or numbers, _ between if you like (no spaces).</small><div><button type="button" class="ghost cm-cancel">Back</button><button type="submit" class="cm-ok">Create</button></div></form>`;
  const sig = [opts.onGuest ? 'g' : 'm', !!opts.flame, !!opts.onFind, [...opts.taken].join(), opts.have ? Object.keys(opts.have).join() : ''].join('|'), same = root.dataset.sig === sig && root.querySelector('.cm-strip');
  let nav;
  if (!same) {
    root.innerHTML = html;
    root.dataset.sig = sig;
    nav = root.querySelector('.cm-strip');
    for (const t of nav.querySelectorAll('.cm-thumb')) {
      t.addEventListener('click', () => { if (root.dataset.pick !== t.dataset.spec && !root.classList.contains('cm-go')) root.cmPick(t.dataset.spec); });
      t.addEventListener('pointerenter', () => warmEntry(t.dataset.spec)); t.addEventListener('pointerenter', () => opts.onHover && opts.onHover(SPEC_ORDER.indexOf(t.dataset.spec), t.dataset.spec));
    }
    // the keys: left and right step through the twelve (the one chosen keeps the focus, so they work at once)
    nav.addEventListener('keydown', (e) => {
      const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (!d) return;
      e.preventDefault();
      root.cmPick(SPEC_ORDER[(SPEC_ORDER.indexOf(root.dataset.pick) + d + SPEC_ORDER.length) % SPEC_ORDER.length]);
    });
    cmMotes(root);
  } else if (root.dataset.pick !== pick) {
    const T = document.createElement('div'); T.innerHTML = html;
    nav = root.querySelector('.cm-strip');
    const back = SPEC_ORDER.indexOf(pick) < SPEC_ORDER.indexOf(root.dataset.pick);
    root.style.setProperty('--way', back ? -1 : 1);
    for (const o of root.querySelectorAll('.cm-art.out')) o.remove();
    const old = root.querySelector('.cm-art'), art = T.querySelector('.cm-art');
    old.classList.add('out'); setTimeout(() => old.remove(), 420);
    old.after(art); art.classList.add('in');
    { const bg = root.querySelector('.cm-bg'), was = bg.lastElementChild, now = T.querySelector('.cm-bg i'); now.classList.add('in'); bg.append(now); setTimeout(() => { while (bg.firstElementChild !== now && bg.firstElementChild) { const gone = bg.firstElementChild; gone.remove(); if (gone === was) break; } }, 750); } // the land behind goes with the path
    for (const k of ['.cm-play', '.cm-card', '.cm-name']) root.querySelector(k).replaceWith(T.querySelector(k));
    for (const k of ['.cm-card']) root.querySelector(k).classList.add('in');
    nav.querySelectorAll('.cm-group').forEach((g) => g.classList.toggle('on', !!g.querySelector(`[data-spec="${pick}"]`)));
    for (const t of nav.querySelectorAll('.cm-thumb')) { const on = t.dataset.spec === pick; t.classList.toggle('on', on); t.setAttribute('aria-pressed', on); if (on) t.focus({ preventScroll: true }); }
  } else {
    nav = root.querySelector('.cm-strip');
    const T = document.createElement('div'); T.innerHTML = html;
    for (const k of ['.cm-card', '.cm-name']) root.querySelector(k).replaceWith(T.querySelector(k));
  }
  root.classList.remove('cm-go');
  if (root.cmBurst && root.dataset.pick !== pick) root.cmBurst(pick, acc, same);
  root.dataset.pick = pick;
  { const on = root.querySelector('.cm-strip .cm-thumb.on'), st = on && on.closest('.cm-strip'); if (st && st.scrollWidth > st.clientWidth + 2) { const a = on.getBoundingClientRect(), z = st.getBoundingClientRect(); if (a.left < z.left || a.right > z.right) st.scrollLeft += (a.left + a.right) / 2 - (z.left + z.right) / 2; } } // (2.73.0) a narrow window: the picked one is never off the edge
  root.cmPick = (sp) => opts.onPick(sp);
  const at = document.activeElement;
  if (!at || at === document.body || root.contains(at) || !at.isConnected) { const on = nav.querySelector('.cm-thumb.on'); if (on) on.focus({ preventScroll: true }); }
  root.querySelector('.cm-back').onclick = () => opts.onBack();
  { // (2.51.0) the path, played: a few seconds of its first jobs (assets/art/clip_*.mp4), small in the corner; a click makes it large and back
    const c = root.querySelector('.cm-play'), v = c.querySelector('video');
    v.onerror = () => c.classList.add('gone'); if (matchMedia('(prefers-reduced-motion: reduce)').matches) { v.autoplay = false; v.controls = false; v.pause(); }
    c.onclick = () => { c.classList.toggle('big'); v.play().catch(() => {}); };
  }
  const find = root.querySelector('.cm-find'); if (find) find.onclick = () => opts.onFind(); // (2.16.8) Find your main
  const form = root.querySelector('.cm-name'), input = form.querySelector('input');
  // (2.38.0) a visitor with no account: the path alone, then straight into play; the look, the name and the rest once they stay
  root.querySelector('.cm-make').addEventListener('click', () => {
    if (!opts.onGuest) return opts.onCustomize(S.cls, S.name, form);
    if (root.classList.contains('cm-go')) return;
    root.classList.add('cm-go'); // (2.50.0) the painting comes at you, and the page goes white in its colour
    if (root.cmBurst) root.cmBurst(pick, acc, true, 2);
    if (opts.onGo) opts.onGo(pick);
    setTimeout(() => opts.onGuest(pick), matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 720);
  });
  const look = root.querySelector('.cm-look'); if (look) look.addEventListener('click', () => { if (!root.classList.contains('cm-go')) opts.onGuestLook(S.cls, S.name, () => root.querySelector('.cm-make').click()); }); // (2.69.0)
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

// (2.50.1) Ko Ko, of the path's name written large behind it: "background words also do not look great, but i see the potential with something else there instead maybe a class
// specific wallpaper". Each path stands in the country that suits it, from the game's own paintings.
/** (2.78.3) Paths painted whole, standing in the place they come from. Ko Ko, 28 December 2026: "make a full proper background with their regions for each character portraits". The rest stand before a land of the game (LAND). */
const HOME = new Set([]); // (2.103.2) nobody now: a painting 1536 wide drawn over a whole screen was soft beside the twelve, whose tall portraits are drawn smaller than they were painted. Ko Ko, 30 December 2026: "the whalesinger and dawn wing portraits look low resolution compared to the rest, and dawn wing is not properly in the center"
const LAND = { berserker: 'maw', bulwark: 'keep', samurai: 'watchtower', sharpshooter: 'ridge', windrunner: 'skyroad', grovekeeper: 'undergrowth', assassin: 'drowned', shadowdancer: 'palekeep', corsair: 'spire', pyromancer: 'deep_ash', frostbinder: 'frost', whalesinger: 'lanternrock', soulstitcher: 'hollow', dawnwing: 'dawntemple', leymage: 'sanctum' };
// (2.50.0) What drifts in each path's air on the creation page: [how it moves, a second colour]. (2.74.0) Soft points of light, near and far, and nothing drawn: the stars, petals and streaks of it were
// shapes made with a pen, over a painting. Ko Ko: "the drawn effects for all are really bad".
const AIR = {
  berserker: ['rise', '#ffb070'], bulwark: ['rise', '#fff3c8'], samurai: ['fall', '#dfe8ff'], sharpshooter: ['rise', '#ffd8a0'], windrunner: ['blow', '#e8fff8'], grovekeeper: ['rise', '#d8ffa8'],
  assassin: ['blow', '#8a62d8'], shadowdancer: ['fall', '#cbb4ff'], corsair: ['blow', '#ffd9a0'], pyromancer: ['rise', '#ffe08a'], frostbinder: ['fall', '#ffffff'], leymage: ['rise', '#e8d8ff'],
  whalesinger: ['rise', '#d8f8ff'], soulstitcher: ['blow', '#ff9ab0'], dawnwing: ['rise', '#fff0b8'],
};
/** The motes: a canvas of its own behind the card; it runs only while the page is up, and sits still for those who ask for less motion. */
function cmMotes(root) {
  const cv = root.querySelector('.cm-motes'), g = cv.getContext('2d'), M = [], dots = new Map();
  let air = AIR.samurai, col = '#fff', last = performance.now(), stop = null;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const size = () => { cv.width = Math.min(1600, root.clientWidth || 1280); cv.height = Math.round(cv.width * (root.clientHeight || 720) / (root.clientWidth || 1280)); };
  /** One soft point of a colour: `far` ones are wide and dim (out of focus), near ones small and hot in the middle. */
  const dot = (c, far) => {
    const k = c + far; if (dots.has(k)) return dots.get(k);
    const d = document.createElement('canvas'); d.width = d.height = 64; const q = d.getContext('2d'), G = q.createRadialGradient(32, 32, 0, 32, 32, 32);
    if (far) { G.addColorStop(0, c); G.addColorStop(0.55, c); G.addColorStop(1, 'transparent'); q.globalAlpha = 0.5; } else { G.addColorStop(0, '#fff'); G.addColorStop(0.12, c); G.addColorStop(0.32, c + '50'); G.addColorStop(1, 'transparent'); }
    q.fillStyle = G; q.fillRect(0, 0, 64, 64); dots.set(k, d); return d;
  };
  const add = (burst, k = 1) => {
    const W = cv.width, H = cv.height, [how, c2] = air, a = Math.random() * 6.283, v = (160 + Math.random() * 900) * k, far = !burst && Math.random() < 0.3;
    const m = { s: (far ? 9 + Math.random() * 16 : burst ? 3 + Math.random() * 7 : 3 + Math.random() * 8) * W / 1280, c: Math.random() < 0.5 ? c2 : col, far, r: Math.random() * 6.283, t: 0, burst };
    if (burst) Object.assign(m, { x: W * 0.69, y: H * 0.46, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.8, life: 0.5 + Math.random() * 1.1 });
    else if (how === 'rise') Object.assign(m, { x: W * (0.35 + Math.random() * 0.65), y: H * (0.6 + Math.random() * 0.45), vx: (Math.random() - 0.5) * 26, vy: -26 - Math.random() * 60, life: 3 + Math.random() * 3 });
    else if (how === 'fall') Object.assign(m, { x: W * (0.35 + Math.random() * 0.75), y: -20 + Math.random() * H * 0.5, vx: -16 - Math.random() * 30, vy: 22 + Math.random() * 40, life: 4 + Math.random() * 3 });
    else Object.assign(m, { x: W * (0.3 + Math.random() * 0.4), y: Math.random() * H, vx: 90 + Math.random() * 180, vy: (Math.random() - 0.5) * 20, life: 2 + Math.random() * 1.8 });
    M.push(m);
  };
  root.cmBurst = (sp, c, strong, k = 1) => {
    air = AIR[sp] || AIR.samurai; col = c; if (!cv.isConnected) return; size(); if (stop) stop(); stop = null; if (calm) return;
    if (!strong) M.length = 0; else for (const m of M) m.life = Math.min(m.life, m.t + 0.35);
    stop = playEntry(root, sp); const mine = (root.cmTurn = (root.cmTurn || 0) + 1); setTimeout(() => { if (root.cmTurn === mine && cv.isConnected) for (let i = 0; i < 46; i++) add(true, k); }, (stop.at || 0.3) * 1000);
  };
  if (calm) return;
  const step = (now) => {
    if (!cv.isConnected) return;
    requestAnimationFrame(step);
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (!root.offsetParent && getComputedStyle(root).display === 'none') return;
    if (M.length < 44 && Math.random() < dt * 11) add(false);
    g.clearRect(0, 0, cv.width, cv.height); g.globalCompositeOperation = 'lighter';
    for (let i = M.length - 1; i >= 0; i--) {
      const m = M[i]; m.t += dt;
      if (m.t > m.life) { M.splice(i, 1); continue; }
      if (m.burst) { m.vx *= 1 - 2.8 * dt; m.vy = m.vy * (1 - 2.8 * dt) + 60 * dt; }
      m.x += (m.vx + Math.sin(m.t * 1.7 + m.r) * 14) * dt; m.y += m.vy * dt;
      const k = m.t / m.life, tw = m.far ? 1 : 0.72 + 0.28 * Math.sin(m.t * 5 + m.r * 7), al = Math.min(1, k * 6) * (1 - k) * tw, w = m.s * (m.burst ? 1.4 - k * 0.7 : 1) * 2;
      g.globalAlpha = al * (m.far ? 0.22 : 0.9); g.drawImage(dot(m.c, m.far), m.x - w / 2, m.y - w / 2, w, w);
    }
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  };
  requestAnimationFrame(step);
}
