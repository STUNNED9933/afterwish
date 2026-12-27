// (2.62.0) Facts side by side are read one at a time. Ko Ko, 26 December 2026: "the way the game likes to squish into 1 line with all the terms side by side with a dot
// separating ... better to have icons and text", and "make all the upgrade materials have their own icons and text, rather than these squished words".
// Some five hundred lines in the game are written "this · that · 300 Faith and 20 Wishstone". Here each part of such a line becomes a small piece of its own, and a price
// gets its picture, wherever the line is shown: one watcher over the page, so a line written tomorrow is treated the same. The words stay in the page as they were written
// (the dots are only not drawn), so whatever reads a line back reads what it wrote.
import { goodOf } from './goods.js';

const SEP = ' · ';
const NAMES = 'gold|faith|wishstone|(?:ascension )?sigils?|starglass shards?|shards?|(?:anvil )?scrap|skeins?|wishdust|night-glass|tearglass|moonleaf|(?:hearth )?iron|recasting sand|starfire|starseals?|seals?|dull prisms?|gilded prisms?|sealed prisms?|wishglass|lucky stars?|(?:immortal|eternal) fragments?|fragments?|wish tokens?|warden keys?|boss coins?|(?:frostlight )?lanterns?|unwishing glass|remnant sigils?|exp|(?:wardensteel )?ore|potions?|anvil wards?|wards?|tokens?';
const COST = new RegExp(`^[+−-]?[\\d][\\d,.]*[KMBT]?(?: / [\\d,.]+[KMBT]?)? (?:${NAMES})$`, 'i');
const ONE = /^(?:an? )(?:anvil ward|lucky star|unwishing glass|warden key|bag expansion token|skill shard|starglass shard|boss coin|starfire|sealed prism|gilded prism|dull prism|thread)$/i;
const COSTS = new RegExp(`(?:[+−-]?\\d[\\d,.]*[KMBT]? (?:${NAMES}))(?:(?:, | and |, and )[+−-]?\\d[\\d,.]*[KMBT]? (?:${NAMES}))+`, 'gi');
const HAS = new RegExp(`\\d (?:${NAMES})(?:,| and )`, 'i');
const SKIP = new Set(['SCRIPT', 'STYLE', 'TEXTAREA', 'INPUT', 'OPTION', 'SELECT', 'TITLE', 'KBD', 'U-BIT', 'U-DOT']);
const AWAY = '#world-ui, #chat, #chat-log, .chat, [contenteditable], [data-asis], svg, #boot';

/** The picture for a piece that is an amount of something ('' for any other). */
export function bitIcon(t) {
  const s = t.trim();
  if (ONE.test(s)) return goodOf('', s); // (2.77.2) "an Anvil Ward", "a Lucky Star": one of a thing has its picture too
  if (!COST.test(s)) return '';
  if (/\b(?:ascension )?sigils?$/i.test(s) && !/remnant/i.test(s)) return 'keepSigil';
  if (/shards?$/i.test(s) && !/skill/i.test(s)) return 'tickets';
  if (/iron$/i.test(s)) return 'ingot';
  if (/fragments?$/i.test(s) && !/eternal/i.test(s)) return 'fragment';
  return goodOf('', s);
}
/** "12 Faith and 3 Wishstone, 4 Sigils": [['12 Faith', ' and '], ['3 Wishstone', ', '], ['4 Sigils', '']]. */
function prices(run) {
  const out = []; let rest = run;
  for (;;) { const m = /(?:, and |, | and )(?=[+−-]?\d)/.exec(rest); if (!m) { out.push([rest, '']); return out; } out.push([rest.slice(0, m.index), m[0]]); rest = rest.slice(m.index + m[0].length); }
}
/** The line's pieces: [{ t: words, dot: what stood after it, plain: not a piece of its own }]. Joined, they are the line again. */
export function bitsOf(text) {
  const parts = text.split(SEP), many = parts.length > 1, out = [];
  parts.forEach((part, i) => {
    const dot = i < parts.length - 1 ? SEP : '';
    let at = 0, last = null;
    for (const m of part.matchAll(COSTS)) {
      if (m.index > at) out.push(last = { t: part.slice(at, m.index), dot: '', plain: true });
      for (const [t, d] of prices(m[0])) out.push(last = { t, dot: d });
      at = m.index + m[0].length;
    }
    if (at < part.length || !last) {
      let t = part.slice(at), cut = many && at === 0 && i === 0 ? t.lastIndexOf('. ') : -1; // (a sentence, then the first of the pieces)
      if (cut > 0) { out.push({ t: t.slice(0, cut + 2), dot: '', plain: true }); t = t.slice(cut + 2); }
      const swap = /^(.+?)( → .+)$/.exec(t); // ("120 Faith → 2.4 Wishstone an hour")
      if (swap && COST.test(swap[1].trim())) { out.push({ t: swap[1], dot: '' }); out.push(last = { t: swap[2], dot: '', plain: true }); last.dot += dot; return; }
      const lead = /^(.{1,30}: )(?=[+−-]?\d)/.exec(t); // ("Reward: 300 EXP": the price is the piece)
      if (lead && COST.test(t.slice(lead[0].length).trim())) { out.push({ t: lead[0], dot: '', plain: true }); t = t.slice(lead[0].length); }
      out.push(last = { t, dot: '', plain: at > 0 || t.length > 64 || !t.trim() });
    }
    last.dot += dot;
  });
  return out;
}
function dress(node) {
  const text = node.nodeValue, el = node.parentElement;
  if (!text || !el || SKIP.has(el.tagName) || !(text.includes(SEP) || HAS.test(text)) || el.closest(AWAY)) return;
  const bits = bitsOf(text);
  if (bits.length < 2 && !(bits[0] && bits[0].dot)) return;
  const box = document.createElement('u-bits');
  for (const b of bits) {
    if (b.t) {
      if (b.plain) box.append(b.t); else {
        const u = document.createElement('u-bit'), g = bitIcon(b.t); u.textContent = b.t;
        if (g) { const im = new Image(); im.src = `icons/items/${g}.webp`; im.alt = ''; im.className = 'good tiny'; im.draggable = false; u.prepend(im); u.className = 'cost'; }
        box.append(u);
      }
    }
    if (b.dot) { const d = document.createElement('u-dot'); d.textContent = b.dot; box.append(d); }
  }
  node.replaceWith(box);
}
function look(n) {
  if (n.nodeType === 3) return dress(n);
  if (n.nodeType !== 1 || SKIP.has(n.tagName) || n.tagName === 'U-BITS') return undefined;
  const w = document.createTreeWalker(n, NodeFilter.SHOW_TEXT), list = [];
  while (w.nextNode()) { const v = w.currentNode.nodeValue; if (v.length > 3 && (v.includes(SEP) || HAS.test(v))) list.push(w.currentNode); }
  for (const t of list) dress(t);
  return undefined;
}
/** Watch the page (main.js, once). */
export function watchBits(root = document.body) {
  look(root);
  new MutationObserver((recs) => { for (const r of recs) if (r.type === 'characterData') dress(r.target); else for (const n of r.addedNodes) if (n.isConnected) look(n); }).observe(root, { childList: true, characterData: true, subtree: true });
}
