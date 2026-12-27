// (2.77.4) The settings, dressed. Ko Ko, 28 December 2026: "the settings UI needs to be improved greatly. The dropdown menus are hard to spot (especially the button for the graphics dropdown menu), the readability
// could be much better (could use icons together with the titles)". Each setting is a row: its picture, its name, one short line, and its control at the right. Two to four choices are buttons side by side, all of them in
// sight; more than that open a list from a button that looks like one. What a setting does in full is behind "More". The page's own <select>s and boxes stay underneath, so nothing that reads or writes them changed.
const P = {
  graphics: '<rect x="3" y="4.500" width="18" height="12.500" rx="2"/><path d="M9 20.500h6M12 17v3.500M7 13l3-3.500 2.500 2.500 2-2 2.500 3"/>', hills: '<path d="M2.500 18.500 9 8l4 6 2.500-3.500 6 8z"/>', 'boss-cine': '<path d="M4 9.500h16v9H4zM4 9.500l1-4 15.500 2.500M9 5.900l2 3M14 6.700l2 2.800"/>',
  'boss-fade': '<circle cx="12" cy="12" r="8.500"/><path d="M12 3.500v17a8.500 8.500 0 0 0 0-17z" fill="currentColor"/>', volume: '<path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500zM15.500 9a4 4 0 0 1 0 6M18 6.500a7.500 7.500 0 0 1 0 11"/>', 'music-volume': '<circle cx="7" cy="17.500" r="2.500"/><circle cx="17" cy="15.500" r="2.500"/><path d="M9.500 17.500v-11l10-2v11"/>',
  'hit-volume': '<path d="M12 2.500l2 6 6-2-3.500 5.500L22 15l-6 .5.5 6-4.500-4-4.500 4 .5-6L2 15l5.500-3L4 6.500l6 2z"/>', 'ping-volume': '<circle cx="12" cy="12" r="2.500"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="9.500"/>', 'mute-all': '<path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500zM16 9.500l5 5M21 9.500l-5 5"/>',
  'ui-size': '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M8 16l8-8M11 8h5v5M8 11.500V16h4.500"/>', 'text-size': '<path d="M2.500 18.500 8 5.500l5.500 13M4.500 14h7M15 18.500l3.200-8 3.300 8M16 15.500h4.500"/>', 'name-tags': '<rect x="3" y="7" width="18" height="10" rx="2"/><path d="M7 10.500h10M7 13.500h6"/>',
  'detail-level': '<path d="M5 4h14v16H5zM8 8h8M8 12h8M8 16h5"/>', 'dmg-numbers': '<path d="M5 8l3-2.500V18M12.500 8.500a3 3 0 1 1 5 2.500L12 18h7"/>', 'cursor-style': '<path d="M6 3.500l12 9-5.500 1 3 6-2.500 1.200-3-6L6 18.500z"/>', 'tut-skip-seen': '<path d="M3 7.500 12 4l9 3.500-9 3.500zM7 9.500v5c2.500 2.500 7.500 2.500 10 0v-5M21 8v6"/>',
  'cancel-timing': '<path d="M3 15h18M3 11.500h18v7H3zM13 11.500v7M12 4l2 3h-4z"/>', 'quest-trail': '<path d="M5 20c0-6 14-3 14-9 0-4-6-4-9-2" stroke-dasharray="2.500 3"/><path d="M12.500 5.500 9 9l4 2.500"/>', 'rare-kinds': '<path d="M12 3l2.600 5.700 6.200.7-4.600 4.200 1.300 6.100L12 16.600l-5.500 3.100 1.300-6.100L3.200 9.400l6.200-.7z"/>',
  'auto-attack': '<path d="M19.500 4.500 9 15M19.500 4.500h-4L7 13l4 4 8.500-8.500zM6 14.500l3.500 3.500M4.500 19.500l3-3"/>', 'am-near': '<circle cx="12" cy="12" r="7"/><path d="M12 2.500v5M12 16.500v5M2.500 12h5M16.500 12h5"/>', 'skill-keys': '<rect x="2.500" y="6.500" width="19" height="11" rx="2"/><path d="M6 10h.01M9.500 10h.01M13 10h.01M16.500 10h.01M7.500 14h9"/>',
  indicators: '<path d="M4 20 20 9M4 20l5.500-15"/><path d="M9.500 5c4-1 8.500 1 10.500 4"/>', 'auto-aim': '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/><path d="M12 1.500v4M12 18.500v4M1.500 12h4M18.500 12h4"/>', 'held-aim': '<path d="M3 12h13M12 7.500 16.500 12 12 16.500"/><circle cx="19.500" cy="12" r="1.500"/>', 'show-pings': '<path d="M12 21s7-6.500 7-11.500a7 7 0 0 0-14 0C5 14.500 12 21 12 21z"/><circle cx="12" cy="9.500" r="2.500"/>',
  'view-south': '<path d="M12 4v13M7 12.500 12 17.500l5-5M5 21h14"/>', 'show-combo': '<path d="M13 2.500 5 13.500h6l-1 8 8-11h-6z"/>',
};
const TAB = { Graphics: P.graphics, Sound: P.volume, Display: P['ui-size'], Combat: P['auto-attack'], Keys: P['skill-keys'] };
/** One short line each: what it changes. The rest is the page's own text, behind "More". */
const SAYS = {
  graphics: 'Lower is faster. Auto finds the best your computer runs smoothly.', hills: 'How much the land rises and falls. Only the picture.', 'boss-cine': 'Cinematic moves the view for its big moments. Calm keeps it still.', 'boss-fade': 'How strongly your skills show while a boss winds up.',
  'hit-volume': 'Your blows landing, and monsters falling.', 'mute-all': 'All sound and music at once.', 'ui-size': 'The skill bar, health, buttons, map and quest list.', 'text-size': 'Talk, windows, tooltips and name tags.', 'name-tags': 'Over other players.', 'detail-level': 'Detailed adds every number and rule.',
  'dmg-numbers': 'The numbers that fly off what you hit.', 'cursor-style': 'The pointer: its shape, size and colour.', 'tut-skip-seen': 'One you have finished on any character is not shown again.', 'cancel-timing': 'The bar under your hero that shows when to press. Switch it off here any time.', 'quest-trail': 'Lights on the ground to your quest.', 'rare-kinds': 'Which finds get the gold banner.',
  'auto-attack': 'Off: you only attack what you click.', 'auto-aim': 'Thrown and swung skills go for the enemy by your cursor.', 'held-aim': 'Hold to see the shot, let go to fire.', 'show-pings': 'What your party points out.', 'view-south': 'How far below your hero the view is centred.', 'show-combo': 'Your hits in a row, big at the right.',
  'skill-keys': 'Click one, then press the key you want.', indicators: 'Where a skill will land, while you hold its key.', 'am-near': 'Shift + click walks there and fights on the way.',
};
const pic = (id) => `<span class="ps-ic" aria-hidden="true"><svg viewBox="0 0 24 24">${P[id] || P.graphics}</svg></span>`;
const fire = (el) => { el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); };

export function dressSettings(card) {
  if (!card) return () => {};
  const again = [], esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  let shut = null; // the list that is open
  /** A choice: buttons side by side when they all fit, else a button that opens a list. */
  const pick = (sel, small) => {
    const box = document.createElement('div'); let was = '';
    const draw = () => {
      const O = [...sel.options], key = O.map((o) => o.value + o.text).join('|') + '=' + sel.value + (sel.disabled ? '-' : ''); if (key === was) return; was = key;
      const chars = O.reduce((n, o) => n + o.text.length, 0), side = !small && O.length > 1 && O.length <= 4 && chars <= 34, now = O[sel.selectedIndex] || O[0];
      box.className = side ? 'ps-seg' : 'ps-drop'; box.setAttribute('role', side ? 'radiogroup' : 'group'); box.setAttribute('aria-label', sel.getAttribute('aria-label') || '');
      box.innerHTML = side ? O.map((o) => `<button type="button" role="radio" data-v="${esc(o.value)}" aria-checked="${o === now}">${esc(o.text)}</button>`).join('')
        : `<button type="button" class="ps-open" aria-haspopup="listbox" aria-expanded="false"><span>${esc(now ? now.text : '')}</span><i aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M6 9.500l6 6 6-6"/></svg></i></button><div class="ps-list" role="listbox" hidden>${O.map((o) => `<button type="button" role="option" data-v="${esc(o.value)}" aria-selected="${o === now}">${esc(o.text)}</button>`).join('')}</div>`;
    };
    box.addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.classList.contains('ps-open')) { const L = box.querySelector('.ps-list'), open = L.hidden; if (shut) shut(); if (open) { L.hidden = false; b.setAttribute('aria-expanded', 'true'); const r = L.getBoundingClientRect(), c = card.getBoundingClientRect(); L.classList.toggle('up', r.bottom > Math.min(c.bottom, innerHeight) - 6 && r.top - r.height > c.top + 60); shut = () => { L.hidden = true; b.setAttribute('aria-expanded', 'false'); shut = null; }; } return; }
      if (shut) shut(); if (b.dataset.v !== undefined && b.dataset.v !== sel.value) { sel.value = b.dataset.v; fire(sel); } was = ''; draw();
    });
    sel.classList.add('ps-under'); sel.tabIndex = -1; sel.setAttribute('aria-hidden', 'true'); sel.after(box); sel.addEventListener('change', draw); again.push(draw); draw();
  };
  document.addEventListener('pointerdown', (e) => { if (shut && !e.target.closest('.ps-drop')) shut(); }, true);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && shut) { shut(); e.stopPropagation(); e.preventDefault(); } }, true);
  for (const row of card.querySelectorAll('.setting')) {
    const lab = row.querySelector('.setting-label'), one = lab && lab.getAttribute('for'), id = one || ['rare-kinds', 'am-near', 'skill-keys', 'indicators'].find((k) => row.querySelector('#' + k)); if (!lab || !id || row.id) continue;
    const head = document.createElement('div'); head.className = 'ps-name'; head.innerHTML = pic(id); const words = document.createElement('div'); lab.replaceWith(head); words.appendChild(lab); head.appendChild(words);
    if (SAYS[id]) { const s = document.createElement('p'); s.className = 'ps-says'; s.textContent = SAYS[id]; words.appendChild(s); }
    // the page's own words, behind More
    const long = [...row.children].filter((e) => e.classList.contains('setting-desc') && e.textContent.trim() && !e.id.endsWith('-msg') && e.id !== 'graphics-chip');
    if (long.length && SAYS[id]) { const m = document.createElement('button'); m.type = 'button'; m.className = 'ps-more'; m.textContent = 'More'; m.setAttribute('aria-expanded', 'false'); for (const e of long) e.hidden = true; m.addEventListener('click', () => { const on = m.getAttribute('aria-expanded') !== 'true'; m.setAttribute('aria-expanded', String(on)); m.textContent = on ? 'Less' : 'More'; for (const e of long) e.hidden = !on; }); words.querySelector('.ps-says').append(' ', m); }
    const links = long.flatMap((e) => [...e.querySelectorAll('.link-btn')]); if (links.length) { const L = document.createElement('div'); L.className = 'ps-links'; L.append(...links); words.appendChild(L); } // (what can be pressed is never behind More)
    row.classList.add('ps-row'); row.dataset.for = id;
    for (const s of row.querySelectorAll('select')) pick(s, id === 'indicators' || id === 'cursor-style');
    const range = row.querySelector('input[type="range"]');
    if (range) { const wrap = document.createElement('span'); wrap.className = 'ps-slide'; range.replaceWith(wrap); const n = document.createElement('b'); wrap.append(range, n); const draw = () => { const lo = +range.min || 0, hi = +range.max || 100, v = +range.value; range.style.setProperty('--k', `${((v - lo) / (hi - lo || 1)) * 100}%`); n.textContent = id === 'view-south' ? `${v} m` : `${v}%`; }; range.addEventListener('input', draw); again.push(draw); draw(); }
  }
  for (const b of card.querySelectorAll('.ps-tabs button')) if (TAB[b.textContent.trim()]) b.insertAdjacentHTML('afterbegin', `<svg viewBox="0 0 24 24" aria-hidden="true">${TAB[b.textContent.trim()]}</svg>`);
  const keys = card.querySelector('details.pause-controls'); if (keys) keys.open = true; // (it is the whole of its tab)
  return () => { if (shut) shut(); for (const f of again) f(); }; // as the window opens: what the game set since shows
}
