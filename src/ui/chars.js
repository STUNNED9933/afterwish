// (15 December 2026) Character select and creation, as MapleStory's. Ko Ko: "we don't have the typical character selection
// screen like maplestory. I think it will be very benefitial to have 1"; "players should choose their subclass before
// entering the game (just like maple), with a dedicated characters page with some animation (breathing but still
// posing)"; "as much as possible please just follow maple".
//
// Select: the account's characters standing in two rows (their own picture, breathing), empty slots as outlines, the
// chosen one's level, name, job and stats on a panel with Start; Create Character and Delete Character under them.
// Create: the twelve subclasses along the bottom, the chosen one large and breathing, a card with what it is and how it
// plays, and Create Character, which asks for its name (fixed once made).
import { CLASSES } from '../sim/classes.js';
import { SPECS } from '../sim/talents.js';
import { CHAR_SLOTS, NAME_RX, isClassName } from '../sim/chars.js';
import { HAIR_COLOURS, SKIN_COLOURS, OUTFIT_COLOURS } from '../sim/character-colours.js';

const esc = (t) => String(t ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const CLASS_ORDER = ['warrior', 'archer', 'rogue', 'mage'];
const SPEC_ORDER = CLASS_ORDER.flatMap((c) => Object.keys(SPECS).filter((s) => SPECS[s].cls === c));
const AP_NAMES = { str: 'STR', dex: 'DEX', int: 'INT', luk: 'LUK' };

/**
 * The select screen. chars: [{ key, cls, spec, path, name, level, ap }]; opts: { selected, slots, mode ('offline' or
 * 'online'), world (its name, shown by the heading), hint (under Start), onPick(key), onStart(key), onCreate(),
 * onDelete(key), onBack() }. (2.3) The models stand on the slots' stones (render/charstage.js), drawn by the caller.
 */
export function renderSelect(root, chars, opts) {
  const slots = opts.slots || CHAR_SLOTS;
  const sel = chars.find((c) => c.key === opts.selected) || chars[0] || null;
  const face = (c) => c.spec || c.path || c.cls;
  const jobOf = (c) => (c.spec ? SPECS[c.spec].name : c.path ? `${CLASSES[c.cls].name} · ${SPECS[c.path].name} path` : CLASSES[c.cls].name);
  const stands = [];
  for (let i = 0; i < slots; i++) {
    const c = chars[i];
    // (2.3) an empty slot is a way to make one (the first empty one only: the rest wait their turn)
    if (!c) { stands.push(i === chars.length ? `<button type="button" class="ch-stand empty ch-new"><i class="ch-stone"></i><div class="ch-fig"></div><span class="ch-tag">+ New character</span></button>` : `<div class="ch-stand empty locked" aria-hidden="true"><i class="ch-stone"></i><div class="ch-fig"></div><span class="ch-tag">&nbsp;</span></div>`); continue; }
    stands.push(`<button type="button" class="ch-stand${sel && c.key === sel.key ? ' on' : ''}" data-key="${esc(c.key)}" style="--d:${(i % 5) * 0.37}s" aria-pressed="${sel && c.key === sel.key}">
      <i class="ch-stone"></i><div class="ch-fig"><img src="portraits/class/${esc(face(c))}.webp" alt="" draggable="false"></div>
      <span class="ch-tag">${esc(c.name || CLASSES[c.cls].name)}<small>Lv. ${c.level || 1}</small></span></button>`);
  }
  const panel = sel ? `<div class="ch-lv">Level<b>${sel.level || 1}</b></div><div class="ch-name">${esc(sel.name || CLASSES[sel.cls].name)}</div>
      <dl class="ch-stats"><dt>Job</dt><dd>${esc(jobOf(sel))}</dd>${sel.ap ? Object.keys(AP_NAMES).map((k) => `<dt>${AP_NAMES[k]}</dt><dd>${(sel.ap[k] || 0).toLocaleString()}</dd>`).join('') : ''}</dl>
      <button type="button" class="ch-start">Start</button>${opts.hint ? `<p class="ch-hint">${esc(opts.hint)}</p>` : ''}` : `<p class="ch-none">No characters yet. Create one to begin.</p>`;
  root.innerHTML = `<div class="ch-bg" aria-hidden="true"></div>
    <header class="ch-head"><h2>Select a character${opts.world ? `<span class="ch-world">${esc(opts.world)}</span>` : ''}</h2><span class="ch-slots">Character slots <b>${chars.length}</b> / ${slots}</span></header>
    <div class="ch-stage">${stands.join('')}</div>
    <aside class="ch-panel">${panel}</aside>
    <footer class="ch-foot"><button type="button" class="ghost ch-back">Back</button><button type="button" class="ch-create"${chars.length >= slots ? ' disabled title="Every slot is in use"' : ''}>Create Character</button><button type="button" class="ghost ch-delete"${sel ? '' : ' disabled'}>Delete Character</button></footer>`;
  for (const b of root.querySelectorAll('.ch-stand[data-key]')) {
    b.addEventListener('click', () => opts.onPick(b.dataset.key));
    b.addEventListener('dblclick', () => opts.onStart(b.dataset.key));
  }
  const start = root.querySelector('.ch-start');
  if (start) start.addEventListener('click', () => opts.onStart(sel.key));
  root.querySelector('.ch-create').addEventListener('click', () => opts.onCreate());
  const fresh = root.querySelector('.ch-new');
  if (fresh) fresh.addEventListener('click', () => opts.onCreate());
  root.querySelector('.ch-delete').addEventListener('click', () => sel && opts.onDelete(sel.key));
  root.querySelector('.ch-back').addEventListener('click', () => opts.onBack());
}

/**
 * The creation page. opts: { taken: Set of subclasses already made, pick, ratings, accents, onPick(spec), onMake(spec, name),
 * onBack() }.
 */
export function renderMake(root, opts) {
  const pick = SPECS[opts.pick] ? opts.pick : SPEC_ORDER.find((s) => !opts.taken.has(s)) || SPEC_ORDER[0];
  const S = SPECS[pick], R = opts.ratings[pick], acc = opts.accents[pick] || '#e0b040', taken = opts.taken.has(pick);
  const bars = R ? [['dmg', 'Damage'], ['def', 'Defence'], ['mob', 'Mobility'], ['diff', 'Difficulty']].map(([k, l]) => `<div class="cm-rate"><span>${l}</span><i style="--v:${R[k]}"></i></div>`).join('') : '';
  const strip = CLASS_ORDER.map((c) => `<div class="cm-group"><small>${esc(CLASSES[c].name)}</small>${SPEC_ORDER.filter((s) => SPECS[s].cls === c).map((s) => `<button type="button" class="cm-thumb${s === pick ? ' on' : ''}${opts.taken.has(s) ? ' made' : ''}" data-spec="${s}" style="--sc:${opts.accents[s] || '#e0b040'}"><img src="portraits/class/${s}.webp" alt="" draggable="false"><b>${esc(SPECS[s].name)}</b>${opts.taken.has(s) ? '<em>Made</em>' : ''}</button>`).join('')}</div>`).join('');
  const colours = opts.colours || { hair: 0, skin: 0, outfit: 0 };
  const colourRow = (key, label, palette, names) => `<div class="cm-colour-row"><span>${label}</span><div role="group" aria-label="${label}">${palette.map((colour, i) => `<button type="button" class="cm-colour${colours[key] === i ? ' on' : ''}" data-colour="${key}" data-index="${i}" aria-label="${label}: ${names[i]}" aria-pressed="${colours[key] === i}" title="${names[i]}"${colour ? ` style="--swatch:${colour}"` : ' data-original="true"'}></button>`).join('')}</div></div>`;
  const colourControls = opts.coloursEnabled && S.cls === 'warrior' ? `<div class="cm-colours">${colourRow('hair', 'Hair', HAIR_COLOURS, ['Original', 'Black', 'Brown', 'Auburn', 'Blond', 'Silver', 'Red', 'Blue'])}${colourRow('skin', 'Skin', SKIN_COLOURS, ['Original', 'Light', 'Light medium', 'Medium', 'Deep', 'Dark'])}${colourRow('outfit', 'Outfit', OUTFIT_COLOURS, ['Original', 'Navy', 'Red', 'Green', 'Purple', 'Gold', 'White', 'Charcoal'])}</div>` : '';
  root.innerHTML = `<div class="ch-bg cm-bg" aria-hidden="true" style="--sc:${acc}"></div>
    <div class="cm-art" aria-hidden="true"><img src="portraits/class/large/${pick}.webp" alt="" draggable="false"></div>
    <article class="cm-card" style="--sc:${acc}">
      <small class="cm-cls">${esc(CLASSES[S.cls].name)}</small>
      <h2>${esc(S.name)}</h2>
      <p class="cm-blurb">${esc(S.blurb || '')}</p>
      <div class="cm-rates">${bars}</div>
      <p class="cm-note">Your path from the start: at level 30 your instructor's trial makes you a ${esc(S.name)}.</p>
      ${colourControls}
      <button type="button" class="cm-make"${taken ? ' disabled' : ''}>${taken ? 'Already made' : 'Create Character'}</button>
    </article>
    <nav class="cm-strip" aria-label="Subclasses">${strip}</nav>
    <button type="button" class="ghost cm-back">Back</button>
    <form class="cm-name hidden"><p>Name your ${esc(S.name)}. It cannot be changed later.</p><input maxlength="12" autocomplete="off" spellcheck="false" placeholder="Name" /><small>2 to 12 letters or numbers (spaces between).</small><div><button type="button" class="ghost cm-cancel">Cancel</button><button type="submit" class="cm-ok">Create</button></div></form>`;
  for (const b of root.querySelectorAll('.cm-thumb')) b.addEventListener('click', () => opts.onPick(b.dataset.spec));
  for (const b of root.querySelectorAll('.cm-colour')) b.addEventListener('click', () => opts.onColour(b.dataset.colour, Number(b.dataset.index)));
  root.querySelector('.cm-back').addEventListener('click', () => opts.onBack());
  const form = root.querySelector('.cm-name'), input = form.querySelector('input');
  root.querySelector('.cm-make').addEventListener('click', () => { form.classList.remove('hidden'); setTimeout(() => input.focus(), 30); });
  form.querySelector('.cm-cancel').addEventListener('click', () => form.classList.add('hidden'));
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
    opts.onMake(pick, name, opts.coloursEnabled && S.cls === 'warrior' ? colours : null);
  });
}
